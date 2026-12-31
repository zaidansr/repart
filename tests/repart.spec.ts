import { test, expect, type Page } from '@playwright/test'
import sharp from 'sharp'

// Verify the Singapore storefronts and the original area picker deterministically.
test.use({ timezoneId: 'Asia/Singapore' })

const uniqueId = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`

async function createJpegFixture(): Promise<Buffer> {
  return sharp({
    create: {
      width: 160,
      height: 120,
      channels: 3,
      background: { r: 34, g: 139, b: 230 },
    },
  })
    .jpeg({ quality: 82 })
    .toBuffer()
}

async function closeListingFromPage(page: Page) {
  const closeBtn = page.getByRole('button', { name: 'Close listing' })
  await expect(closeBtn).toBeVisible()
  await closeBtn.click()
  await expect(page.getByRole('heading', { name: 'Close this listing?' })).toBeVisible()
  await page.getByRole('button', { name: 'Pickup completed' }).click()
  await expect(page).toHaveURL(/\/inbox$/)
}

test.describe('RePart local UI flows', () => {
  test('robotic arm wishlist: mark owned, publish missing-only, offer part, reply and close', async ({
    browser,
  }) => {
    const runId = uniqueId()
    const plannerCtx = await browser.newContext()
    const helperCtx = await browser.newContext()
    const planner = await plannerCtx.newPage()
    const helper = await helperCtx.newPage()

    try {
      await planner.goto('./')
      await planner
        .getByRole('link', { name: /Robotic arm/i })
        .first()
        .click()
      await expect(planner.getByRole('heading', { name: 'Robotic arm' })).toBeVisible()

      const partCheckboxes = planner.locator('.part input[type="checkbox"]')
      const totalParts = await partCheckboxes.count()
      expect(totalParts).toBeGreaterThanOrEqual(3)

      const ownedNames: string[] = []
      const missingNames: string[] = []

      for (let i = 0; i < totalParts; i++) {
        const cb = partCheckboxes.nth(i)
        const aria = (await cb.getAttribute('aria-label')) || ''
        const partName = aria
          .replace(/^Have\s+/, '')
          .replace(/^Mark\s+/, '')
          .replace(/\s+as (?:not )?collected$/, '')
        if (i < 2) {
          await cb.check()
          ownedNames.push(partName)
        } else {
          missingNames.push(partName)
        }
      }

      await planner.getByRole('button', { name: /Share wishlist|Update wishlist/i }).click()
      const dialog = planner.getByRole('dialog')
      await expect(dialog).toBeVisible()

      for (const name of ownedNames) {
        await expect(dialog).not.toContainText(name)
      }
      for (const name of missingNames) {
        await expect(dialog).toContainText(name)
      }

      await dialog.getByRole('checkbox', { name: /I agree to FindHardware/ }).check()
      await dialog.getByRole('button', { name: /Publish and get link|Update wishlist/i }).click()
      await expect(planner.getByRole('heading', { name: 'Wishlist published' })).toBeVisible()

      const viewLink = planner.getByRole('link', { name: /View wishlist/i })
      const href = await viewLink.getAttribute('href')
      expect(href).toMatch(/^\/listing\//)
      const listingPath = href!

      await viewLink.click()
      await expect(planner).toHaveURL(new RegExp(listingPath.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')))
      for (const name of ownedNames) {
        await expect(planner.locator('.listing-side')).not.toContainText(name)
      }
      for (const name of missingNames) {
        await expect(planner.locator('.listing-side')).toContainText(name)
      }

      // Separate guest offers a missing part
      await helper.goto(listingPath)
      await expect(helper.getByRole('heading', { name: 'Robotic arm' })).toBeVisible()
      for (const name of ownedNames) {
        await expect(helper.locator('.listing-side')).not.toContainText(name)
      }

      const firstOfferCheckbox = helper.locator('.wishPart input[type="checkbox"]').first()
      await firstOfferCheckbox.check()

      const offerMsg = `Spare part ready for pickup (${runId})`
      await helper.getByLabel('Private message').fill(offerMsg)
      await helper.getByRole('checkbox', { name: /I agree to FindHardware/ }).check()
      await helper.getByRole('button', { name: 'Offer selected parts' }).click()

      await expect(helper).toHaveURL(/\/inbox\/.+/)
      await expect(helper.getByRole('log', { name: 'Messages' })).toContainText(offerMsg)

      // Planner receives message in inbox, replies, and closes listing
      await planner.goto('./inbox')
      const threadLink = planner.locator('.thread-row', { hasText: offerMsg }).first()
      await expect(threadLink).toBeVisible()
      await threadLink.click()

      await expect(planner.getByRole('log', { name: 'Messages' })).toContainText(offerMsg)

      const replyMsg = `Thanks, let us meet at the library (${runId})`
      await planner.getByRole('textbox', { name: 'Message' }).fill(replyMsg)
      await planner.getByRole('button', { name: 'Send' }).click()
      await expect(planner.getByRole('log', { name: 'Messages' })).toContainText(replyMsg)

      // Helper sees reply
      await helper.reload()
      await expect(helper.getByRole('log', { name: 'Messages' })).toContainText(replyMsg)

      // Planner closes listing
      await closeListingFromPage(planner)
      await planner.goto(listingPath)
      await expect(planner.getByText('This listing has closed.')).toBeVisible()
    } finally {
      await plannerCtx.close()
      await helperCtx.close()
    }
  })

  test('hardware offer: upload sharp JPEG, publish, reserve between two users, and close', async ({
    browser,
  }) => {
    const runId = uniqueId()
    const offerTitle = `E2E Servo Kit ${runId}`
    const jpegBuffer = await createJpegFixture()

    const donorCtx = await browser.newContext()
    const guest1Ctx = await browser.newContext()
    const guest2Ctx = await browser.newContext()

    const donor = await donorCtx.newPage()
    const guest1 = await guest1Ctx.newPage()
    const guest2 = await guest2Ctx.newPage()

    try {
      await donor.goto('./give')
      await expect(donor.getByRole('heading', { name: 'Give hardware' })).toBeVisible()

      await donor.getByLabel('What are you giving away?').fill(offerTitle)
      await donor.getByLabel('Category').selectOption({ index: 1 })
      await donor.getByLabel('Condition').selectOption({ index: 1 })
      await donor.getByLabel('Pickup area').selectOption({ index: 1 })
      await donor.getByLabel('Units in this offer').fill('2')
      await donor.getByLabel('Details').fill(`Tested kit for automated UI test ${runId}`)

      await donor.locator('input[type="file"]').setInputFiles({
        name: `fixture-${runId}.jpg`,
        mimeType: 'image/jpeg',
        buffer: jpegBuffer,
      })
      await expect(donor.getByAltText('Upload preview')).toBeVisible()

      await donor.getByRole('checkbox', { name: /I agree to FindHardware/ }).check()
      await donor.getByRole('button', { name: 'Post free offer' }).click()
      await expect(donor).toHaveURL(/\/listing\/.+/)
      await expect(donor.getByRole('heading', { name: offerTitle })).toBeVisible()
      await expect(donor.getByAltText(offerTitle)).toBeVisible()

      const listingPath = new URL(donor.url()).pathname
      expect(listingPath).toMatch(/^\/listing\//)

      // Guest 1 sends message
      await guest1.goto(listingPath)
      await expect(guest1.getByRole('heading', { name: offerTitle })).toBeVisible()
      const msg1 = `Guest 1 can collect today (${runId})`
      await guest1.getByLabel('Private message').fill(msg1)
      await guest1.getByRole('checkbox', { name: /I agree to FindHardware/ }).check()
      await guest1.getByRole('button', { name: 'Send message' }).click()
      await expect(guest1).toHaveURL(/\/inbox\/.+/)
      await expect(guest1.getByRole('log', { name: 'Messages' })).toContainText(msg1)

      // Guest 2 sends message
      await guest2.goto(listingPath)
      await expect(guest2.getByRole('heading', { name: offerTitle })).toBeVisible()
      const msg2 = `Guest 2 interested as backup (${runId})`
      await guest2.getByLabel('Private message').fill(msg2)
      await guest2.getByRole('checkbox', { name: /I agree to FindHardware/ }).check()
      await guest2.getByRole('button', { name: 'Send message' }).click()
      await expect(guest2).toHaveURL(/\/inbox\/.+/)
      await expect(guest2.getByRole('log', { name: 'Messages' })).toContainText(msg2)

      // Donor reserves for Guest 1
      await donor.goto('./inbox')
      const guest1Thread = donor.locator('.thread-row', { hasText: msg1 }).first()
      await expect(guest1Thread).toBeVisible()
      await guest1Thread.click()

      await donor.getByRole('button', { name: 'Reserve for this guest' }).click()
      await expect(donor.getByText('Reserved for this guest')).toBeVisible()
      await expect(donor.getByRole('button', { name: 'Release reservation' })).toBeVisible()

      // Guest 1 sees reserved for you
      await guest1.reload()
      await expect(guest1.getByText('Reserved for you')).toBeVisible()

      // Guest 2 sees reserved in another conversation and reserved on listing
      await guest2.reload()
      await expect(guest2.getByText('Reserved in another conversation')).toBeVisible()
      await guest2.goto(listingPath)
      await expect(guest2.getByText('This item is reserved for pickup.')).toBeVisible()

      // Donor closes listing
      await closeListingFromPage(donor)
      await donor.goto(listingPath)
      await expect(donor.getByText('This listing has closed.')).toBeVisible()
    } finally {
      await donorCtx.close()
      await guest1Ctx.close()
      await guest2Ctx.close()
    }
  })
})
