// Read-only checks. Stop any attempted guest, support or moderation writes.
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { readFile } from 'node:fs/promises'
import { projects } from '../src/catalog.ts'
import credits from '../src/credits.json' with { type: 'json' }
import { marketplace } from '../shared/shops.mjs'

const base = 'https://findhardware.xyz/'
const api = 'https://repart-board.osmo-acks.workers.dev/v2'
const expected = (await readFile('docs/index.html', 'utf8')).match(/assets\/index-[\w-]+\.js/)[0]
const browser = await chromium.launch({ channel: 'msedge' })
try {
  for (const width of [390, 1366]) {
    const page = await browser.newPage({ viewport: { width, height: width === 390 ? 844 : 850 } })
    const errors = []
    const fallbackDocuments = new Set()
    page.on('console', (msg) => {
      if (msg.type() !== 'error') return
      // GitHub Pages serves the SPA shell as 404.html on direct deep links.
      if (
        fallbackDocuments.has(msg.location().url) &&
        /^Failed to load resource: .*404/.test(msg.text())
      )
        return
      errors.push(msg.text())
    })
    page.on('pageerror', (err) => errors.push(err.message))
    page.on('response', (res) => {
      if (
        res.status() === 404 &&
        res.request().resourceType() === 'document' &&
        !new URL(res.url()).pathname.startsWith('/plan/')
      ) {
        fallbackDocuments.add(res.url())
      } else if (res.status() >= 400)
        errors.push(String(res.status()) + ' ' + new URL(res.url()).pathname)
    })
    await page.route('**/*', (route) => {
      const r = route.request()
      if (
        r.method() === 'POST' &&
        (r.url() !== api ||
          !['inbox', 'browse', 'me', 'chatTicket'].includes(r.postDataJSON().action))
      ) {
        errors.push('Blocked unexpected write')
        return route.abort()
      }
      return route.continue()
    })
    page.setDefaultTimeout(16000)
    const check = async () => {
      await page.evaluate(() => document.fonts.ready)
      assert.equal(
        await page.evaluate(
          () =>
            Math.max(document.documentElement.scrollWidth, document.body.scrollWidth) <= innerWidth,
        ),
        true,
        'Overflow on ' + new URL(page.url()).pathname,
      )
      assert.equal(await page.locator('[role=alert]').count(), 0)
    }
    const response = await page.goto(base + '?build=' + expected.split('/')[1])
    assert.equal(response.status(), 200)
    assert.ok(
      (await response.text()).includes(expected),
      'Waiting for GitHub Pages release ' + expected,
    )
    await page.locator('.hero-mascot .mascot3d').waitFor()
    assert.equal(await page.locator('html').getAttribute('data-theme'), 'light')
    await page.locator('.rover-badge').waitFor()
    assert.ok((await page.locator('.rover').count()) >= 1)
    await check()
    await page.getByRole('button', { name: 'Get started', exact: true }).click()
    const modal = page.getByRole('dialog')
    await modal.getByRole('button', { name: /Build a project/ }).click()
    const planBrowse = page.waitForResponse(
      (r) =>
        r.url() === api &&
        r.request().method() === 'POST' &&
        r.request().postDataJSON().action === 'browse',
    )
    await modal.getByRole('button', { name: /Open robotic arm plan/i }).click()
    await page.waitForURL(base + 'plan/arm')
    assert.equal((await planBrowse).status(), 200)
    const guide = page.getByRole('region', { name: 'Build instructions' })
    for (const name of ['What you need', 'Tools', 'How to build', 'Safety precautions']) {
      await guide.getByRole('heading', { name, exact: true }).waitFor()
    }
    assert.ok((await guide.locator('ol > li').count()) >= 6)
    await check()
    await page.locator('.part button[aria-expanded]').first().click()
    await page.locator('.sources-shops').waitFor()
    const stores = await page
      .locator('.sources-shop')
      .evaluateAll((links) => links.map((a) => new URL(a.href).hostname))
    const label = await page.locator('.top .location-button').getAttribute('title')
    const country = await page.evaluate(() => document.querySelector('.country-code').textContent.split(' ')[0])
    assert.deepEqual(stores, Object.values(marketplace('Arduino', country)).map((href) => new URL(href).hostname))
    await check()
    assert.deepEqual(errors, [], 'Errors through /plan/arm: ' + errors.join(', '))
    await page.locator('header .brand').click()
    await page.locator('.grid .card img').first().waitFor()
    const photos = projects.filter((p) => credits[p.id]).length
    assert.equal(await page.locator('.grid .card img').count(), photos)
    assert.equal(await page.locator('.grid .card .build-invite').count(), projects.length - photos)
    assert.equal(await page.locator('.grid .card .project-cost strong').count(), projects.length)
    await page.locator('.grid .card img').evaluateAll((els) =>
      Promise.all(
        els.map((img) => {
          img.loading = 'eager'
          return img.decode()
        }),
      ),
    )
    await check()
    await page.getByRole('button', { name: /^Filters/ }).click()
    await modal.waitFor()
    await page.keyboard.press('Escape')
    const got = page.waitForResponse(
      (r) =>
        r.url() === api &&
        r.request().method() === 'POST' &&
        r.request().postDataJSON().action === 'browse',
    )
    await page.locator('.hero-shortcuts a[href="/exchange"]').click()
    assert.equal((await got).status(), 200)
    await check()
    for (const path of [
      'welcome',
      'build',
      'chat',
      'tutorials',
      'give',
      'guides',
      'terms',
      'support',
      'privacy',
      'delete',
      'photos',
      'inbox',
      'login',
      'signup',
      'account',
    ]) {
      const doc = await page.goto(base + path + '?build=' + expected.split('/')[1])
      assert.ok((await doc.text()).includes(expected), 'Stale or missing release on /' + path)
      if (path === 'welcome') {
        await modal.waitFor()
        await check()
        continue
      }
      await page.waitForFunction((path) => location.pathname === '/' + path, path)
      await page.locator('main h1').first().waitFor()
      assert.ok((await page.title()).includes('FindHardware'))
      await check()
      if (path === 'guides') {
        await page.locator('a[href="/guides/laptop"]').first().click()
        await page.locator('.recycling-link').waitFor()
        await page.getByRole('link', { name: 'Offer this device' }).click()
        assert.equal(await page.locator('input[name="title"]').inputValue(), 'Old laptop')
        assert.equal(await page.locator('select[name="category"]').inputValue(), 'Whole devices')
        assert.equal(await page.locator('select[name="condition"]').inputValue(), '')
        await check()
      }
    }
    // Crawlers get real pages with a 200 status, structured data and discovery files.
    for (const [path, needle] of [
      ['plan/arm', '"@type":"HowTo"'],
      ['guides/laptop', '"@type":"BreadcrumbList"'],
      ['help', '"@type":"FAQPage"'],
      ['robots.txt', 'Sitemap: https://findhardware.xyz/sitemap.xml'],
      ['sitemap.xml', '<loc>https://findhardware.xyz/plan/infinity-mirror</loc>'],
      ['llms.txt', '# FindHardware'],
    ]) {
      const res = await fetch(base + path)
      assert.equal(res.status, 200, '/' + path + ' should return 200')
      assert.ok((await res.text()).includes(needle), '/' + path + ' is missing ' + needle)
    }
    assert.equal((await fetch(base + 'inbox')).status, 404)
    assert.deepEqual(errors, [])
    console.log(
      width + 'px',
      expected,
      'OK. /plan/arm 4 sections, zero overflow or console/page/HTTP errors.', photos, 'photos,', projects.length, 'estimates, tour, exchange and shops for', label,
      stores.join(', '),
      'and trust routes',
    )
    await page.close()
  }
} finally {
  await browser.close()
}
