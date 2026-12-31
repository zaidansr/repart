import { expect, test, type Page } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import { projects } from '../src/catalog'
import credits from '../src/credits.json' with { type: 'json' }

test.use({ timezoneId: 'America/New_York', reducedMotion: 'reduce' })

const location = (page: Page) => page.locator('.top .location-button')
const price = (page: Page) => page.locator('.budget-head strong')
const part = (page: Page, key: string) => page.locator('#part-' + key)

async function changeCountry(page: Page, code: string) {
  await location(page).click()
  await page.locator('.region-form select').selectOption(code)
  await page.getByRole('button', { name: 'Apply location' }).click()
  await expect(page.locator('.region-form')).toHaveCount(0)
}

test('automatic country, storefronts, manual override, light default and mobile navigation', async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 812 })
  await page.emulateMedia({ colorScheme: 'dark' })
  await page.route('**/v2/region', (route) =>
    route.fulfill({ json: { country: 'JP' }, headers: { 'Access-Control-Allow-Origin': '*' } }),
  )
  await page.goto('/plan/arm')
  await expect(location(page)).toHaveAttribute('title', 'Japan · JPY')
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light')
  await page.locator('.theme-switch').click()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
  await page.emulateMedia({ colorScheme: 'light' })
  await part(page, 'uno').locator('[aria-expanded]').click()
  await expect(page.locator('.sources-shops a[href*="amazon.co.jp"]')).toHaveCount(1)
  await changeCountry(page, 'IN')
  await expect(price(page)).toContainText('₹')
  await expect(page.locator('.sources-shops a[href*="flipkart.com"]')).toHaveCount(1)
  await page.reload()
  await expect(location(page)).toHaveAttribute('title', 'India · INR')
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
  await page.locator('.theme-switch').click()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light')
  await page.locator('.menu-button').click()
  await page.locator('.mobile-links a[href="/exchange"]').click()
  await expect(page.getByLabel('Region', { exact: true })).toHaveValue('')
  await expect(page.locator('.market-intro')).toContainText('India')
  await changeCountry(page, 'world')
  await expect(location(page)).toHaveAttribute('title', 'Worldwide · USD')
  await changeCountry(page, 'auto')
  await expect(location(page)).toHaveAttribute('title', 'Japan · JPY')
  await page.locator('header a[href="/give"]').click()
  await expect(page.locator('select[name=country]')).toHaveValue('JP')
  await page.locator('input[name=area]').fill('神戸市')
  await page.locator('select[name=country]').selectOption('SG')
  await expect(page.locator('select[name=area]')).toHaveValue('')
})

test('estimated prices, sort, maximum spend, reuse filter and a manual price survive navigation', async ({
  page,
}) => {
  await page.goto('/')
  await expect(location(page)).toHaveAttribute('title', 'United States · USD')
  const cards = page.locator('.grid .card')
  await expect(cards.locator('.project-cost strong')).toHaveCount(projects.length)
  const photos = projects.filter((p) => Object.hasOwn(credits, p.id))
  await expect(cards.locator('.picture img')).toHaveCount(photos.length)
  await expect(cards.locator('.build-invite')).toHaveCount(projects.length - photos.length)
  await expect(cards.locator('a[href="/plan/arm"] strong')).toHaveText('$68')
  await page.getByRole('button', { name: 'Lowest cost', exact: true }).click()
  await page.getByRole('button', { name: /Filters & budget/ }).click()
  await page.getByLabel('Maximum cost (USD)').fill('35')
  await page.getByLabel('Has a salvage guide').check()
  await page.getByRole('button', { name: /Show \d+ projects/ }).click()
  const prices = (await cards.locator('.project-cost strong').allTextContents()).map((x) =>
    Number(x.replace('$', '')),
  )
  expect(prices.length).toBeGreaterThan(3)
  expect(prices.every((x) => x <= 35)).toBeTruthy()
  expect(prices).toEqual([...prices].sort((a, b) => a - b))
  await expect(cards.locator('.reuse-label')).toHaveCount(prices.length)
  await changeCountry(page, 'GB')
  await expect(page.locator('.budget-chip')).toHaveCount(0)
  await changeCountry(page, 'US')
  await page.goto('/plan/arm')
  await expect(price(page)).toHaveText('$68')
  await page.locator('.reuse-tip').click()
  const servo = part(page, 'servo')
  await expect(servo.locator('[aria-expanded]')).toHaveAttribute('aria-expanded', 'true')
  await expect(servo.getByRole('link', { name: /Remote control car/i })).toBeVisible()
  await servo.getByRole('button', { name: /Increase have/i }).click()
  await expect(price(page)).toHaveText('$63')
  await servo.getByRole('button', { name: 'Compare a listing' }).click()
  await servo.getByLabel('Price per unit (USD)').fill('2.5')
  await servo.getByRole('button', { name: 'Save listing' }).click()
  await expect(price(page)).toHaveText('$55.50')
  await changeCountry(page, 'GB')
  await expect(servo.locator('.quote')).toContainText('Originally 2.5 USD')
  await expect(price(page)).toContainText('£')
  await changeCountry(page, 'US')
  await page.reload()
  await expect(price(page)).toHaveText('$55.50')
  await page.locator('header a[href="/"]').first().click()
  await expect(cards.locator('a[href="/plan/arm"] strong')).toHaveText('$55.50')
})

test('reclaimed quantities transfer into a plan without marking an entire set as owned', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 710 })
  await page.goto('/build')
  await page.getByRole('button', { name: 'Servo motor', exact: true }).click()
  const arm = page.locator('.match-card').filter({ hasText: 'Robotic arm' })
  await expect(arm.locator('.project-cost strong')).toHaveText('$63')
  await page.getByRole('button', { name: 'Increase Servo motor' }).click()
  await expect(arm.locator('.project-cost strong')).toHaveText('$58')
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)
  expect(
    await page
      .locator('.match-card, .match-card-foot button')
      .evaluateAll((elements) => elements.every((el) => el.scrollWidth <= el.clientWidth + 1)),
  ).toBeTruthy()
  await arm.getByRole('button', { name: 'Open plan with my parts' }).click()
  await expect(price(page)).toHaveText('$58')
  await expect(part(page, 'servo')).toContainText('2 / 4')
  await expect(page.locator('.reuse-value')).toContainText('$10')
})

test('unpictured projects invite a reviewed photo submission and do not put it on the public board', async ({
  page,
}) => {
  await page.goto('/plan/synth')
  await expect(page.locator('.build-invite')).toContainText('Your build could go here')
  await page.getByRole('link', { name: 'Share a photo' }).click()
  await expect(page).toHaveURL(/\/support\?project=synth$/)
  await expect(page.locator('h1')).toHaveText('Share your build')
  await expect(page.locator('.trust-lead')).toContainText('pocket synthesizer')
  await page.locator('input[type=url]').fill('http://example.org/photo.jpg')
  await page.getByRole('button', { name: 'Submit photo link' }).click()
  await expect(page.getByText(/Use an HTTPS link/)).toBeVisible()
  const ticket = page.waitForRequest(
    (r) =>
      r.url().endsWith('/v2') && r.method() === 'POST' && r.postDataJSON().action === 'support',
  )
  await page.locator('input[type=url]').fill('https://example.org/photo.jpg')
  await page.getByRole('button', { name: 'Submit photo link' }).click()
  expect((await ticket).postDataJSON().message).toContain('Build photo for Pocket synthesizer')
  await expect(page.getByText('Build photo submitted for review')).toBeVisible()
  await page.locator('.trust-nav a[href="/support"]').click()
  await expect(page.locator('h1')).toHaveText('Support')
  await expect(page.locator('input[type=url]')).toHaveCount(0)
})

test('a usable device can go from a salvage guide to a local offer', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 720 })
  await page.goto('/guides/laptop')
  await expect(page.locator('.recycling-link')).toHaveAttribute(
    'href',
    /^https:\/\/www\.epa\.gov\//,
  )
  await changeCountry(page, 'BR')
  await expect(page.locator('.recycling-link')).toHaveAttribute('href', /query=.*Brazil/)
  await page.getByRole('link', { name: 'Offer this device' }).click()
  await expect(page.getByLabel('What are you giving away?')).toHaveValue('Old laptop')
  await expect(page.getByLabel('Category')).toHaveValue('Whole devices')
  await expect(page.getByRole('combobox', { name: 'Condition', exact: true })).toHaveValue('')
  await expect(page.locator('select[name=country]')).toHaveValue('BR')
  await page.getByRole('combobox', { name: 'Condition', exact: true }).selectOption('Working')
  await page.getByLabel('Pickup area').fill('São Paulo')
  await page.getByLabel('Details').fill('Local integration test. Laptop with a wiped drive.')
  await page.getByRole('checkbox', { name: /I agree to FindHardware/ }).check()
  await page.getByRole('button', { name: 'Post free offer' }).click()
  await expect(page.locator('main h1')).toHaveText('Old laptop')
  await expect(page.locator('main')).toContainText('São Paulo, Brazil')
  await page.getByRole('button', { name: 'Close listing' }).click()
  await page.getByRole('button', { name: 'Pickup completed' }).click()
  await expect(page).toHaveURL(/\/inbox$/)
})

for (const width of [375, 1366]) {
  test(
    'dark mode accessible at ' + width + 'px including the location picker',
    async ({ page }) => {
      await page.setViewportSize({ width, height: 850 })
      await page.addInitScript(() => localStorage.setItem('fh-theme', 'dark'))
      for (const path of ['/', '/plan/arm', '/build', '/give', '/exchange', '/guides/laptop']) {
        await page.goto(path)
        await page.locator('main h1').waitFor()
        if (path === '/plan/arm') await part(page, 'servo').locator('[aria-expanded]').click()
        if (path === '/build')
          await page.getByRole('button', { name: 'Servo motor', exact: true }).click()
        await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
          width,
        )
        const check = async () => {
          const results = await new AxeBuilder({ page }).analyze()
          const issues = results.violations
            .filter((v) => ['critical', 'serious'].includes(v.impact || ''))
            .map((v) => ({ id: v.id, targets: v.nodes.slice(0, 3).map((n) => n.target) }))
          expect(issues, path).toEqual([])
        }
        await check()
        if (path === '/') {
          await location(page).click()
          await check()
        }
      }
    },
  )
}

test('live visitor tracker adds one 2D rover per active person and deduplicates tabs', async ({
  browser,
}) => {
  const first = await browser.newContext({ viewport: { width: 1366, height: 850 } })
  const second = await browser.newContext({ viewport: { width: 390, height: 844 } })
  try {
    const page1 = await first.newPage()
    await page1.goto('/')
    await expect(page1.locator('.rover-badge')).toContainText('1 person online')
    await expect(page1.locator('.rover')).toHaveCount(1)

    const duplicateTab = await first.newPage()
    await duplicateTab.goto('/')
    await expect(duplicateTab.locator('.rover-badge')).toContainText('1 person online')
    await expect(page1.locator('.rover')).toHaveCount(1)

    const page2 = await second.newPage()
    await page2.goto('/')
    await expect(page1.locator('.rover-badge')).toContainText('2 people online')
    await expect(page1.locator('.rover')).toHaveCount(2)
    await expect(page2.locator('.rover')).toHaveCount(2)

    await second.close()
    await expect(page1.locator('.rover-badge')).toContainText('1 person online')
    await expect(page1.locator('.rover')).toHaveCount(1)
  } finally {
    await first.close().catch(() => {})
    await second.close().catch(() => {})
  }
})
