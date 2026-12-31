import { test, expect, type Page } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'

// Verify the Singapore storefronts and the original area picker deterministically.
test.use({ timezoneId: 'Asia/Singapore' })

const VIEWPORTS = [
  { name: 'phone-320', width: 320, height: 640 },
  { name: 'phone-375', width: 375, height: 667 },
  { name: 'phone-390', width: 390, height: 844 },
  { name: 'tablet-768', width: 768, height: 1024 },
  { name: 'desktop-1440', width: 1440, height: 900 },
] as const

async function expectNoOverflow(page: Page, label: string) {
  const metrics = await page.evaluate(() => ({
    innerWidth: window.innerWidth,
    docScrollWidth: document.documentElement.scrollWidth,
    bodyScrollWidth: document.body.scrollWidth,
  }))
  expect(
    metrics.docScrollWidth,
    `Horizontal overflow on ${label}: docScrollWidth=${metrics.docScrollWidth} > innerWidth=${metrics.innerWidth}`,
  ).toBeLessThanOrEqual(metrics.innerWidth + 1)
  expect(
    metrics.bodyScrollWidth,
    `Body horizontal overflow on ${label}: bodyScrollWidth=${metrics.bodyScrollWidth} > innerWidth=${metrics.innerWidth}`,
  ).toBeLessThanOrEqual(metrics.innerWidth + 1)
}

async function openFirstPlanner(page: Page) {
  await page.goto('./')
  const firstProject = page.locator('.grid .card a').first()
  await expect(firstProject).toBeVisible()
  await firstProject.click()
  await expect(page).toHaveURL(/\/plan\//)
  await expect(page.getByRole('heading', { name: 'Parts list' })).toBeVisible()
}

async function expandFirstSourcePanel(page: Page) {
  const toggleBtn = page.locator('.part button[aria-expanded]').first()
  await expect(toggleBtn).toBeVisible()
  if ((await toggleBtn.getAttribute('aria-expanded')) !== 'true') {
    await toggleBtn.click()
  }
  await expect(toggleBtn).toHaveAttribute('aria-expanded', 'true')
  await expect(page.locator('.sources-shops')).toBeVisible()
}

async function expectNoSeriousOrCriticalA11y(page: Page, routeLabel: string) {
  const results = await new AxeBuilder({ page }).analyze()
  const seriousOrCritical = results.violations.filter(
    (v) => v.impact === 'serious' || v.impact === 'critical',
  )
  const summary = seriousOrCritical.map((v) => ({
    route: routeLabel,
    id: v.id,
    impact: v.impact,
    targets: v.nodes.slice(0, 3).map((n) => n.target.join(' ')),
  }))
  expect(
    seriousOrCritical,
    `Axe serious/critical violations on ${routeLabel}: ${JSON.stringify(summary)}`,
  ).toEqual([])
}

test.describe('Responsive layout, shopping links, filters, saved projects, and a11y', () => {
  for (const vp of VIEWPORTS) {
    test(`no horizontal overflow across routes at ${vp.name} (${vp.width}px)`, async ({ page }) => {
      await page.setViewportSize({ width: vp.width, height: vp.height })

      // Home
      await page.goto('./')
      await expect(page.getByRole('heading', { name: 'What do you want to build?' })).toBeVisible()
      await expectNoOverflow(page, `home@${vp.name}`)

      // Planner
      await openFirstPlanner(page)
      await expectNoOverflow(page, `planner@${vp.name}`)

      // Expanded source panel + 4 shopping grid links
      await expandFirstSourcePanel(page)
      await expectNoOverflow(page, `expanded-source-panel@${vp.name}`)

      const shopLinks = page.locator('.sources-shops a.sources-shop')
      await expect(shopLinks).toHaveCount(4)
      const expectedShops = [
        { label: /Carousell/i, host: /carousell\.sg/i },
        { label: /Facebook Marketplace/i, host: /facebook\.com/i },
        { label: /Shopee SG/i, host: /shopee\.sg/i },
        { label: /Amazon\.sg/i, host: /amazon\.sg/i },
      ]
      for (let i = 0; i < expectedShops.length; i++) {
        const link = shopLinks.nth(i)
        await expect(link).toBeVisible()
        await expect(link).toContainText(expectedShops[i].label)
        const href = await link.getAttribute('href')
        expect(href, `Missing href for shop ${i} at ${vp.name}`).toBeTruthy()
        expect(href!).toMatch(/^https:\/\//)
        expect(href!).toMatch(expectedShops[i].host)
      }

      // Inbox
      await page.goto('./inbox')
      await expect(page.locator('#main')).toBeVisible()
      await expectNoOverflow(page, `inbox@${vp.name}`)

      // Guides
      await page.goto('./guides')
      await expect(page.locator('#main')).toBeVisible()
      await expectNoOverflow(page, `guides@${vp.name}`)

      // Exchange
      await page.goto('./exchange')
      await expect(page.getByRole('heading', { name: 'Community exchange' })).toBeVisible()
      await expectNoOverflow(page, `exchange@${vp.name}`)

      // Give
      await page.goto('./give')
      await expect(page.getByRole('heading', { name: 'Give hardware' })).toBeVisible()
      await expectNoOverflow(page, `give@${vp.name}`)
    })
  }

  test('browse mobile filters and saved projects at 375px', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 })
    await page.goto('./')

    // Mobile category select
    const categorySelect = page.getByLabel('Project category')
    await expect(categorySelect).toBeVisible()
    await categorySelect.selectOption({ index: 1 })
    await expectNoOverflow(page, 'home-category-filtered@375')
    await categorySelect.selectOption({ index: 0 })

    // Filter modal
    await page.getByRole('button', { name: /Filters/i }).click()
    const dialog = page.getByRole('dialog')
    await expect(dialog).toBeVisible()
    await expect(dialog.getByRole('heading', { name: 'Filter projects' })).toBeVisible()
    await expectNoOverflow(page, 'home-filter-modal@375')

    await dialog.getByLabel('Difficulty').selectOption({ index: 1 })
    await dialog.getByLabel('Sort by').selectOption('parts')
    await dialog.getByLabel('Six parts or fewer').check()
    await dialog.getByRole('button', { name: /Show \d+ projects/i }).click()
    await expect(dialog).toBeHidden()
    await expect(page.getByRole('button', { name: /Filters & budget \(3\)/i })).toBeVisible()
    await expectNoOverflow(page, 'home-filtered@375')

    // Clear filters
    await page.getByRole('button', { name: /Filters & budget \(3\)/i }).click()
    await page.getByRole('dialog').getByRole('button', { name: 'Clear filters' }).click()
    await page
      .getByRole('dialog')
      .getByRole('button', { name: /Show \d+ projects/i })
      .click()

    // Save a project (localStorage only) and browse Saved projects
    const firstCard = page.locator('.grid .card').first()
    const projectTitle = (await firstCard.locator('h3').textContent())?.trim() || ''
    expect(projectTitle.length).toBeGreaterThan(0)
    await firstCard
      .getByRole('button', { name: new RegExp(`Save ${projectTitle}|Remove ${projectTitle}`, 'i') })
      .click()

    await page.getByRole('link', { name: 'Saved projects' }).click()
    await expect(page).toHaveURL(/\/saved/)
    await expect(page.getByRole('heading', { name: 'Saved projects' })).toBeVisible()
    await expect(page.locator('.grid .card h3', { hasText: projectTitle })).toBeVisible()
    await expectNoOverflow(page, 'saved@375')
  })

  for (const vp of [
    { name: 'mobile-375', width: 375, height: 812 },
    { name: 'desktop-1440', width: 1440, height: 900 },
  ]) {
    test(`axe serious+critical accessibility checks at ${vp.name}`, async ({ page }) => {
      await page.setViewportSize({ width: vp.width, height: vp.height })

      await page.goto('./')
      await expect(page.getByRole('heading', { name: 'What do you want to build?' })).toBeVisible()
      await expectNoSeriousOrCriticalA11y(page, `home@${vp.name}`)

      await openFirstPlanner(page)
      await expectNoSeriousOrCriticalA11y(page, `planner@${vp.name}`)

      await expandFirstSourcePanel(page)
      await expectNoSeriousOrCriticalA11y(page, `expanded-source-panel@${vp.name}`)

      await page.goto('./saved')
      await expect(page.getByRole('heading', { name: 'Saved projects', exact: true })).toBeVisible()
      await expectNoSeriousOrCriticalA11y(page, `saved@${vp.name}`)

      await page.goto('./inbox')
      await expect(page.locator('#main')).toBeVisible()
      await expectNoSeriousOrCriticalA11y(page, `inbox@${vp.name}`)

      await page.goto('./guides')
      await expect(page.locator('#main')).toBeVisible()
      await expectNoSeriousOrCriticalA11y(page, `guides@${vp.name}`)

      await page.goto('./exchange')
      await expect(page.getByRole('heading', { name: 'Community exchange' })).toBeVisible()
      await expectNoSeriousOrCriticalA11y(page, `exchange@${vp.name}`)

      await page.goto('./give')
      await expect(page.getByRole('heading', { name: 'Give hardware' })).toBeVisible()
      await expectNoSeriousOrCriticalA11y(page, `give@${vp.name}`)
    })
  }
})
