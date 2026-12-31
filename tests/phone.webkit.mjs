import assert from 'node:assert/strict'
import { webkit, devices } from 'playwright'

const BASE_URL = 'http://127.0.0.1:5190/'
const runId = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`

async function assertNoOverflow(page, label) {
  const { innerWidth, docScrollWidth, bodyScrollWidth } = await page.evaluate(() => ({
    innerWidth: window.innerWidth,
    docScrollWidth: document.documentElement.scrollWidth,
    bodyScrollWidth: document.body.scrollWidth,
  }))
  assert.ok(
    docScrollWidth <= innerWidth + 1,
    `Horizontal overflow on ${label}: docScrollWidth=${docScrollWidth} > innerWidth=${innerWidth}`,
  )
  assert.ok(
    bodyScrollWidth <= innerWidth + 1,
    `Body horizontal overflow on ${label}: bodyScrollWidth=${bodyScrollWidth} > innerWidth=${innerWidth}`,
  )
}

async function run() {
  const iPhone = devices['iPhone 13']
  const browser = await webkit.launch({ headless: true })
  const context = await browser.newContext({
    ...iPhone,
    timezoneId: 'Asia/Singapore',
    hasTouch: true,
    isMobile: true,
  })
  const page = await context.newPage()

  const pageErrors = []
  const consoleErrors = []
  const externalNavigations = []

  page.on('pageerror', (err) => pageErrors.push(err.message))
  page.on('console', (msg) => {
    if (msg.type() === 'error') consoleErrors.push(msg.text())
  })
  await page.route('**/*', (route) => {
    const url = route.request().url()
    if (
      url.startsWith('http://127.0.0.1:5190/') ||
      url.startsWith('http://127.0.0.1:8791/') ||
      url.startsWith('data:') ||
      url.startsWith('blob:')
    ) {
      return route.continue()
    }
    externalNavigations.push(url)
    return route.abort()
  })

  try {
    // 1. Load home on touch WebKit iPhone viewport
    await page.goto(BASE_URL, { waitUntil: 'networkidle' })
    await page.getByRole('heading', { name: 'What do you want to build?' }).waitFor({ state: 'visible' })
    await assertNoOverflow(page, 'home')

    // 2. Search
    const searchInput = page.locator('input[aria-label="Search projects and parts"]')
    await searchInput.tap()
    await searchInput.fill('Robotic arm')
    await page.getByRole('heading', { name: /matching project/i }).waitFor({ state: 'visible' })
    const resultCard = page.locator('.grid .card', { hasText: 'Robotic arm' }).first()
    await resultCard.waitFor({ state: 'visible' })
    await assertNoOverflow(page, 'search-results')

    // 3. Saved state (save, verify on #/saved, reload to confirm persistence)
    const saveBtn = resultCard.locator('button[aria-label^="Save Robotic arm"]')
    await saveBtn.tap()
    await resultCard.locator('button[aria-label="Unsave Robotic arm"]').waitFor({ state: 'visible' })

    await page.locator('a[aria-label="Saved projects"]').tap()
    await page.waitForURL(/\/saved/, { waitUntil: 'commit' })
    await page.getByRole('heading', { name: 'Saved projects' }).waitFor({ state: 'visible' })
    const savedCard = page.locator('.grid .card', { hasText: 'Robotic arm' }).first()
    await savedCard.waitFor({ state: 'visible' })
    await page.reload({ waitUntil: 'networkidle' })
    await savedCard.waitFor({ state: 'visible' })
    await assertNoOverflow(page, 'saved')

    // 4. Open planner & choose parts
    await savedCard.locator('a').first().tap()
    await page.waitForURL(/\/plan\//, { waitUntil: 'commit' })
    await page.getByRole('heading', { name: 'Parts list' }).waitFor({ state: 'visible' })
    await assertNoOverflow(page, 'planner')

    const checkboxes = page.locator('.part input[type="checkbox"]')
    const totalParts = await checkboxes.count()
    assert.ok(totalParts >= 3, `Expected at least 3 parts, found ${totalParts}`)

    const ownedNames = []
    for (let i = 0; i < 2; i++) {
      const cb = checkboxes.nth(i)
      const aria = (await cb.getAttribute('aria-label')) || ''
      const name = aria.replace(/^Mark\s+/, '').replace(/\s+as (?:not )?collected$/, '')
      ownedNames.push(name)
      await cb.tap()
      assert.equal(await cb.isChecked(), true, `Checkbox ${i} should be checked`)
    }

    // 5. Expand a missing part and increase qty
    const missingLine = page.locator('.line').nth(2)
    const toggleBtn = missingLine.locator('.part button[aria-expanded]')
    await toggleBtn.tap()
    assert.equal(
      await toggleBtn.getAttribute('aria-expanded'),
      'true',
      'Part source panel should expand',
    )

    const neededInput = missingLine.locator('input[aria-label^="Need for "]')
    const initialQty = Number(await neededInput.inputValue())
    const incBtn = missingLine.locator('button[aria-label^="Increase need for "]')
    await incBtn.tap()
    await page.waitForFunction(
      ([sel, expected]) => {
        const el = document.querySelector(sel)
        return el && el.value === String(expected)
      },
      ['.line:nth-of-type(3) input[aria-label^="Need for "]', initialQty + 1],
      { timeout: 3000 }
    ).catch(() => {})
    const updatedQty = Number(await neededInput.inputValue())
    assert.equal(updatedQty, initialQty + 1, `Expected qty ${initialQty + 1}, got ${updatedQty}`)
    await assertNoOverflow(page, 'planner-expanded')

    // 6. Verify 4 shop search links without external navigation
    const shopLinks = missingLine.locator('.sources-shops a.sources-shop')
    assert.equal(await shopLinks.count(), 4, 'Expected 4 shop search links')
    const expectedShops = [
      { label: /Carousell/i, host: /^https:\/\/.*carousell\.sg/i },
      { label: /Facebook Marketplace/i, host: /^https:\/\/.*facebook\.com/i },
      { label: /Shopee SG/i, host: /^https:\/\/.*shopee\.sg/i },
      { label: /Amazon\.sg/i, host: /^https:\/\/.*amazon\.sg/i },
    ]
    for (let i = 0; i < expectedShops.length; i++) {
      const link = shopLinks.nth(i)
      assert.equal(await link.isVisible(), true, `Shop link ${i} should be visible`)
      const text = (await link.textContent())?.trim() || ''
      const href = (await link.getAttribute('href')) || ''
      const target = await link.getAttribute('target')
      assert.match(text, expectedShops[i].label, `Shop ${i} label mismatch: ${text}`)
      assert.match(href, expectedShops[i].host, `Shop ${i} href mismatch: ${href}`)
      assert.equal(target, '_blank', `Shop ${i} should open in new tab`)
    }

    // 7. Compare a Shopee SG listing URL and price
    await missingLine.getByRole('button', { name: 'Compare a listing' }).tap()
    const shopeeUrl = `https://shopee.sg/repart-webkit-test-${runId}-i.1001.2002`
    const quoteLabel = `Shopee SG Test ${runId}`
    const unitPrice = 12.5
    await missingLine.getByLabel('Listing link').fill(shopeeUrl)
    await missingLine.getByLabel('Listing name').fill(quoteLabel)
    await missingLine.getByLabel('Price per unit (SGD)').fill(unitPrice.toFixed(2))
    await missingLine.getByRole('button', { name: 'Save listing' }).tap()

    const quoteRow = missingLine.locator('.quote', { hasText: quoteLabel })
    await quoteRow.waitFor({ state: 'visible' })
    const expectedTotal = (unitPrice * updatedQty).toFixed(2)
    const estimateText = (await missingLine.locator('.part-price').textContent()) || ''
    assert.ok(
      estimateText.includes(`${Number(expectedTotal)}`),
      `Expected estimate to include $${expectedTotal}, got: ${estimateText}`,
    )

    // 8. Share wishlist, verify shared link, and close test wishlist
    await page.getByRole('button', { name: /Share wishlist|Update wishlist/i }).tap()
    const dialog = page.getByRole('dialog')
    await dialog.waitFor({ state: 'visible' })

    const dialogText = (await dialog.textContent()) || ''
    for (const owned of ownedNames) {
      assert.ok(!dialogText.includes(owned), `Owned part "${owned}" should not be in wishlist dialog`)
    }

    await dialog.getByRole('checkbox', { name: /I agree to FindHardware/ }).tap()
    await dialog.getByRole('button', { name: /Publish and get link|Update wishlist/i }).tap()
    await page.getByRole('heading', { name: 'Wishlist published' }).waitFor({ state: 'visible' })

    const viewLink = page.getByRole('link', { name: /View wishlist/i })
    const listingPath = (await viewLink.getAttribute('href')) || ''
    assert.match(listingPath, /^\/listing\/.+/, `Unexpected wishlist link: ${listingPath}`)

    await viewLink.tap()
    await page.waitForURL(new RegExp(listingPath.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')), { waitUntil: 'commit' })
    await page.locator('.listing-side').waitFor({ state: 'visible' })
    const sideText = (await page.locator('.listing-side').textContent()) || ''
    for (const owned of ownedNames) {
      assert.ok(!sideText.includes(owned), `Owned part "${owned}" should not be on shared listing`)
    }
    await assertNoOverflow(page, 'shared-listing')

    // Close the test wishlist
    await page.getByRole('button', { name: 'Close listing' }).tap()
    await page.getByRole('heading', { name: 'Close this listing?' }).waitFor({ state: 'visible' })
    await page.getByRole('button', { name: 'Pickup completed' }).tap()
    await page.waitForURL(/\/inbox/, { waitUntil: 'commit' })

    // Verify closed state on shared link
    await page.goto(new URL(listingPath, BASE_URL).href, { waitUntil: 'commit' })
    await page.reload({ waitUntil: 'networkidle' })
    await page.getByText('This listing has closed.').waitFor({ state: 'visible' })

    assert.equal(
      externalNavigations.length,
      0,
      `Unexpected external requests: ${externalNavigations.join(', ')}`,
    )
    assert.equal(pageErrors.length, 0, `Page errors: ${pageErrors.join('; ')}`)
    assert.equal(consoleErrors.length, 0, `Console errors: ${consoleErrors.join('; ')}`)

    console.log(
      JSON.stringify({
        status: 'PASS',
        browser: 'webkit',
        device: 'iPhone 13 (390x844, touch)',
        runId,
        checks: [
          'search',
          'saved-state-persisted',
          'choose-parts',
          'increase-qty',
          '4-shop-links-no-external-nav',
          'compare-shopee-sg-url-and-price',
          'share-wishlist-and-close',
        ],
      }),
    )
  } finally {
    await context.close()
    await browser.close()
  }
}

run().catch((err) => {
  console.error('FAIL:', err.message)
  process.exitCode = 1
})
