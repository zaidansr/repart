import { test, expect, type Page } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'

const MOBILE_VIEWPORTS = [
  { name: 'phone-320', width: 320, height: 640 },
  { name: 'phone-375', width: 375, height: 667 },
  { name: 'phone-390', width: 390, height: 844 },
] as const

const uniqueId = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`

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

async function openWelcomeModal(page: Page) {
  await page.goto('./#/welcome')
  const dialog = page.getByRole('dialog')
  await expect(dialog).toBeVisible()
  await expect(dialog.getByRole('heading', { name: 'Welcome to FindHardware' })).toBeVisible()
  return dialog
}

test.describe('Onboarding, Quick tour, Trust, Support, and Guest deletion', () => {
  test('#/welcome 3 role paths navigate to expected destinations', async ({ page }) => {
    // Role 1: Build a project -> Open robotic arm plan
    let dialog = await openWelcomeModal(page)
    await dialog.getByRole('button', { name: /Build a project/i }).click()
    await expect(dialog.getByRole('heading', { name: 'Plan your first build' })).toBeVisible()
    await dialog.getByRole('button', { name: /Open robotic arm plan/i }).click()
    await expect(dialog).toBeHidden()
    await expect(page).toHaveURL(/#\/plan\/arm$/)
    await expect(page.getByRole('heading', { name: 'Robotic arm' })).toBeVisible()

    // Role 2: Give spare hardware -> Post spare hardware
    dialog = await openWelcomeModal(page)
    await dialog.getByRole('button', { name: /Give spare hardware/i }).click()
    await expect(dialog.getByRole('heading', { name: 'Give spare hardware locally' })).toBeVisible()
    await dialog.getByRole('button', { name: /Post spare hardware/i }).click()
    await expect(dialog).toBeHidden()
    await expect(page).toHaveURL(/#\/give$/)
    await expect(page.getByRole('heading', { name: 'Give hardware' })).toBeVisible()

    // Role 3: Identify parts in a device -> Open Salvage guide
    dialog = await openWelcomeModal(page)
    await dialog.getByRole('button', { name: /Identify parts in a device/i }).click()
    await expect(dialog.getByRole('heading', { name: 'Find parts inside old gear' })).toBeVisible()
    await dialog.getByRole('button', { name: /Open Salvage guide/i }).click()
    await expect(dialog).toBeHidden()
    await expect(page).toHaveURL(/#\/guides$/)
    await expect(page.locator('#main')).toBeVisible()
  })

  test('dismiss/skip is remembered and footer Quick tour re-opens onboarding', async ({ page }) => {
    await page.goto('./')
    const strip = page.locator('section[aria-label="Welcome to FindHardware"]')
    await expect(strip).toBeVisible()

    // Open from strip and click Skip for now
    await strip.getByRole('button', { name: 'Get started' }).click()
    const dialog = page.getByRole('dialog')
    await expect(dialog).toBeVisible()
    await dialog.getByRole('button', { name: 'Skip for now' }).click()
    await expect(dialog).toBeHidden()
    await expect(strip).toBeHidden()

    // Reload and confirm dismissal is remembered
    await page.reload()
    await expect(page.getByRole('heading', { name: 'What do you want to build?' })).toBeVisible()
    await expect(strip).toBeHidden()
    const dismissedFlag = await page.evaluate(() => localStorage.getItem('repart-onboard-dismissed'))
    expect(dismissedFlag).toBe('1')

    // Re-open via footer 'Quick tour' from home
    const quickTourBtn = page.locator('footer').getByRole('button', { name: /Quick tour/i })
    await expect(quickTourBtn).toBeVisible()
    await quickTourBtn.click()
    await expect(dialog).toBeVisible()
    await expect(dialog.getByRole('heading', { name: 'Welcome to FindHardware' })).toBeVisible()
    await dialog.getByRole('button', { name: 'Skip for now' }).click()
    await expect(dialog).toBeHidden()

    // Re-open via footer 'Quick tour' from another route
    await page.goto('./#/guides')
    await expect(quickTourBtn).toBeVisible()
    await quickTourBtn.click()
    await expect(dialog).toBeVisible()
    await expect(dialog.getByRole('heading', { name: 'Welcome to FindHardware' })).toBeVisible()
  })

  test('start custom project from onboarding Build role', async ({ page }) => {
    const projectName = `Custom Rover ${uniqueId()}`
    const dialog = await openWelcomeModal(page)
    await dialog.getByRole('button', { name: /Build a project/i }).click()
    await dialog.getByRole('button', { name: /Start custom project/i }).click()

    const createDialog = page.getByRole('dialog')
    await expect(createDialog).toBeVisible()
    await expect(createDialog.getByRole('heading', { name: 'Start a project' })).toBeVisible()

    await createDialog.getByLabel('Project name').fill(projectName)
    await createDialog.getByRole('button', { name: /Create parts list/i }).click()

    await expect(createDialog).toBeHidden()
    await expect(page).toHaveURL(/#\/plan\/.+/)
    await expect(page.getByRole('heading', { name: projectName })).toBeVisible()
  })

  test('support ticket form validates and submits to local worker', async ({ page }) => {
    const runId = uniqueId()
    await page.goto('./#/support')
    await expect(page.getByRole('heading', { name: 'Support' })).toBeVisible()

    const submitBtn = page.getByRole('button', { name: /Send support message/i })
    await expect(submitBtn).toBeDisabled()

    await page.getByLabel(/How can we help\?/i).fill(`Automated support smoke test ${runId}`)
    await expect(submitBtn).toBeEnabled()
    await page.getByLabel(/Email \(optional\)/i).fill('maker@example.com')
    await submitBtn.click()

    const statusCard = page.locator('.trust-card[role="status"]')
    await expect(statusCard).toBeVisible()
    await expect(statusCard).toContainText('Support message received')
    const refText = (await statusCard.locator('code.trust-ref').textContent())?.trim() || ''
    expect(refText.length).toBeGreaterThan(0)
  })

  test('guest deletion via #/delete requires DELETE confirmation and resets to fresh guest', async ({
    page,
  }) => {
    await page.goto('./')
    await expect(page.getByRole('heading', { name: 'What do you want to build?' })).toBeVisible()

    // Save a project so local guest data exists
    const firstCard = page.locator('.grid .card').first()
    const projectTitle = (await firstCard.locator('h3').textContent())?.trim() || ''
    expect(projectTitle.length).toBeGreaterThan(0)
    await firstCard
      .getByRole('button', { name: new RegExp(`Save ${projectTitle}|Remove ${projectTitle}`, 'i') })
      .click()

    const originalGuestKey = await page.evaluate(() => localStorage.getItem('repart-guest-v2') || '')
    expect(originalGuestKey.length).toBeGreaterThan(0)

    await page.goto('./#/delete')
    await expect(page.getByRole('heading', { name: 'Delete guest data' })).toBeVisible()

    const confirmInput = page.getByLabel('Type DELETE to confirm')
    const deleteBtn = page.getByRole('button', { name: /Delete my guest data/i })

    await expect(deleteBtn).toBeDisabled()
    await confirmInput.fill('delete')
    await expect(deleteBtn).toBeDisabled()

    await confirmInput.fill('DELETE')
    await expect(deleteBtn).toBeEnabled()

    await Promise.all([
      page.waitForNavigation({ waitUntil: 'load' }),
      deleteBtn.click(),
    ])

    await expect(page).toHaveURL(/#\/?$/)
    await expect(page.getByRole('heading', { name: 'What do you want to build?' })).toBeVisible()

    const newGuestKey = await page.evaluate(() => localStorage.getItem('repart-guest-v2') || '')
    expect(newGuestKey.length).toBeGreaterThan(0)
    expect(newGuestKey).not.toBe(originalGuestKey)

    // Saved projects should be empty for the fresh guest
    await page.goto('./#/saved')
    await expect(page.getByRole('heading', { name: 'No saved projects yet' })).toBeVisible()
  })

  for (const vp of MOBILE_VIEWPORTS) {
    test(`no horizontal overflow on onboarding, trust, and support at ${vp.name} (${vp.width}px)`, async ({
      page,
    }) => {
      await page.setViewportSize({ width: vp.width, height: vp.height })

      // Home onboarding strip
      await page.goto('./')
      await expect(page.locator('section[aria-label="Welcome to FindHardware"]')).toBeVisible()
      await expectNoOverflow(page, `onboarding-strip@${vp.name}`)

      // Onboarding modal step 1 and step 2
      const dialog = await openWelcomeModal(page)
      await expectNoOverflow(page, `onboarding-step1@${vp.name}`)
      await dialog.getByRole('button', { name: /Build a project/i }).click()
      await expect(dialog.getByRole('heading', { name: 'Plan your first build' })).toBeVisible()
      await expectNoOverflow(page, `onboarding-step2@${vp.name}`)
      await dialog.locator('button.onboard-skip').click()

      // Trust screens
      await page.goto('./#/privacy')
      await expect(page.getByRole('heading', { name: 'Privacy notice' })).toBeVisible()
      await expectNoOverflow(page, `privacy@${vp.name}`)

      await page.goto('./#/terms')
      await expect(page.getByRole('heading', { name: /Terms & community rules/i })).toBeVisible()
      await expectNoOverflow(page, `terms@${vp.name}`)

      await page.goto('./#/support')
      await expect(page.getByRole('heading', { name: 'Support' })).toBeVisible()
      await expectNoOverflow(page, `support@${vp.name}`)

      await page.goto('./#/delete')
      await expect(page.getByRole('heading', { name: 'Delete guest data' })).toBeVisible()
      await expectNoOverflow(page, `delete@${vp.name}`)
    })
  }

  for (const vp of [
    { name: 'mobile-375', width: 375, height: 812 },
    { name: 'desktop-1440', width: 1440, height: 900 },
  ]) {
    test(`axe-core serious+critical smoke on onboarding and trust routes at ${vp.name}`, async ({
      page,
    }) => {
      await page.setViewportSize({ width: vp.width, height: vp.height })

      await openWelcomeModal(page)
      await expectNoSeriousOrCriticalA11y(page, `onboarding@${vp.name}`)

      await page.goto('./#/privacy')
      await expect(page.getByRole('heading', { name: 'Privacy notice' })).toBeVisible()
      await expectNoSeriousOrCriticalA11y(page, `privacy@${vp.name}`)

      await page.goto('./#/terms')
      await expect(page.getByRole('heading', { name: /Terms & community rules/i })).toBeVisible()
      await expectNoSeriousOrCriticalA11y(page, `terms@${vp.name}`)

      await page.goto('./#/support')
      await expect(page.getByRole('heading', { name: 'Support' })).toBeVisible()
      await expectNoSeriousOrCriticalA11y(page, `support@${vp.name}`)

      await page.goto('./#/delete')
      await expect(page.getByRole('heading', { name: 'Delete guest data' })).toBeVisible()
      await expectNoSeriousOrCriticalA11y(page, `delete@${vp.name}`)
    })
  }
})
