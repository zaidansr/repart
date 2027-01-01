import { expect, test } from '@playwright/test'

test('live chat delivers between visitors, blocks contact details and supports deletion', async ({ browser }) => {
  const a = await (await browser.newContext()).newPage()
  const b = await (await browser.newContext()).newPage()
  const room = '/chat/show'
  const text = 'Finished my pen plotter with salvaged steppers, run ' + Date.now().toString(36).replace(/[0-9]/g, 'x')

  await a.goto('/forum')
  await expect(a).toHaveURL(/\/chat$/)
  await a.goto(room)
  await b.goto(room)
  for (const page of [a, b]) await expect(page.locator('.chat-status.live')).toBeVisible()

  const names = []
  for (const page of [a, b]) {
    await expect(page.locator('.chat-identity strong')).toHaveText(/^Maker\d+$/)
    names.push(await page.locator('.chat-identity strong').textContent())
  }
  expect(names[0]).not.toBe(names[1])

  await b.getByRole('button', { name: 'Change name' }).click()
  await b.getByLabel('Display name').fill('Priya')
  await b.getByRole('button', { name: 'Save' }).click()
  await expect(b.locator('.chat-identity')).toContainText(/Priya\d*/)
  await expect(b.locator('.chat-status.live')).toBeVisible()

  await a.getByLabel('Message #Show & tell').fill(text)
  await a.keyboard.press('Enter')
  await expect(a.locator('.chat-msg p', { hasText: text })).toBeVisible()
  await expect(b.locator('.chat-msg p', { hasText: text })).toBeVisible()

  await b.getByLabel('Message #Show & tell').fill('Email me at priya@example.com')
  await b.getByRole('button', { name: 'Send message' }).click()
  await expect(b.locator('.chat-compose .error')).toContainText('Remove phone numbers')
  await expect(b.getByLabel('Message #Show & tell')).toHaveValue('Email me at priya@example.com')
  await expect(a.locator('.chat-msg p', { hasText: 'priya@example.com' })).toHaveCount(0)

  const mine = a.locator('.chat-msg', { hasText: text })
  await mine.hover()
  await mine.getByRole('button', { name: /Delete your message/ }).click()
  await mine.getByRole('button', { name: 'Delete', exact: true }).click()
  await expect(b.locator('.chat-msg p', { hasText: text })).toHaveCount(0)
  await expect(a.locator('.chat-msg p', { hasText: text })).toHaveCount(0)
})

test('chat messages pop up bottom right on other pages with a countdown', async ({ browser }) => {
  const sender = await (await browser.newContext()).newPage()
  const viewer = await (await browser.newContext()).newPage()
  const sameRoom = await (await browser.newContext()).newPage()
  const text = 'Anyone have a spare TP4056 board ' + Date.now().toString(36).replace(/[0-9]/g, 'q')

  await sender.goto('/chat/wiring')
  await sameRoom.goto('/chat/wiring')
  await viewer.goto('/guides')
  for (const page of [sender, sameRoom]) await expect(page.locator('.chat-status.live')).toBeVisible()
  await viewer.waitForTimeout(1500)

  await sender.getByLabel('Message #Wiring & power').fill(text)
  await sender.keyboard.press('Enter')
  const toast = viewer.locator('.chat-toast', { hasText: text })
  await expect(toast).toBeVisible()
  await expect(toast.locator('.chat-toast-room')).toHaveText('#wiring')
  const box = (await toast.boundingBox())!
  const view = viewer.viewportSize()!
  expect(view.width - (box.x + box.width)).toBeLessThan(40)
  expect(view.height - (box.y + box.height)).toBeLessThan(40)
  // Neither the sender nor someone already in the room gets a popup.
  await expect(sameRoom.locator('.chat-msg p', { hasText: text })).toBeVisible()
  await expect(sender.locator('.chat-toast')).toHaveCount(0)
  await expect(sameRoom.locator('.chat-toast')).toHaveCount(0)

  // Hovering pauses the countdown; leaving lets it run out.
  await toast.hover()
  await viewer.waitForTimeout(6500)
  await expect(toast).toBeVisible()
  await viewer.mouse.move(5, 5)
  await expect(toast).toHaveCount(0, { timeout: 9000 })

  // Clicking a popup opens its room.
  await sender.getByLabel('Message #Wiring & power').fill(text + ' again')
  await sender.keyboard.press('Enter')
  await viewer.locator('.chat-toast-link', { hasText: 'again' }).click()
  await expect(viewer).toHaveURL(/\/chat\/wiring$/)
  await expect(viewer.locator('.chat-toast')).toHaveCount(0)
})
