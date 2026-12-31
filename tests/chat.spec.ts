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

  await b.getByRole('button', { name: 'Change name' }).click()
  await b.getByLabel('Display name').fill('Priya')
  await b.getByRole('button', { name: 'Save' }).click()
  await expect(b.locator('.chat-identity')).toContainText('Priya')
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
