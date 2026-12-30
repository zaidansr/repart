import { test, expect } from '@playwright/test'

test('signup, library sync across browsers, profile update, password change, and account deletion', async ({
  browser,
}) => {
  const unique = 'maker_' + Math.random().toString(36).slice(2, 8)
  const email = `${unique}@example.com`
  const pass1 = 'StrongPass!123'
  const pass2 = 'UpdatedPass!456'

  const ctx1 = await browser.newContext({ viewport: { width: 1280, height: 800 } })
  const page1 = await ctx1.newPage()
  await page1.addInitScript(() => {
    localStorage.setItem('repart-onboarded-v1', '1')
  })

  // Bookmark a project as a guest first
  await page1.goto('/repart/')
  await page1.locator('.grid .card').first().locator('button.bookmark').click()

  // Navigate to Sign in -> Create account
  await page1.locator('header a.account-btn').click()
  await expect(page1.getByRole('heading', { name: 'Welcome back' })).toBeVisible()
  await page1.locator('.auth-tabs a[href="#/signup"]').click()
  await expect(page1.getByRole('heading', { name: 'Create your RePart account' })).toBeVisible()

  // Fill signup form
  await page1.getByLabel('Username').fill(unique)
  await page1.getByLabel('Display name (optional)').fill('Test Maker')
  await page1.getByLabel('Email (optional, private)').fill(email)
  await page1.getByLabel('Password', { exact: true }).fill(pass1)
  await page1.getByLabel('Confirm password').fill(pass1)
  await page1.locator('label.agree-rules input[type="checkbox"]').check()
  await page1.getByRole('button', { name: 'Create account' }).click()

  // Lands on account page signed in
  await expect(page1.getByRole('heading', { name: 'Test Maker' })).toBeVisible()
  await expect(page1.getByText('@' + unique)).toBeVisible()

  // Verify saved project synced to a completely separate browser context after login
  const ctx2 = await browser.newContext({ viewport: { width: 390, height: 844 } })
  const page2 = await ctx2.newPage()
  await page2.addInitScript(() => {
    localStorage.setItem('repart-onboarded-v1', '1')
  })
  await page2.goto('/repart/#/login')
  await page2.getByLabel('Username or email').fill(email)
  await page2.getByLabel('Password', { exact: true }).fill(pass1)
  await page2.getByRole('button', { name: 'Sign in' }).click()
  await expect(page2.getByRole('heading', { name: 'Inbox' })).toBeVisible()
  await expect(page2.getByRole('link', { name: 'Signed in as @' + unique })).toBeVisible()

  // Check mobile viewport has no horizontal overflow
  const overflow = await page2.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1)
  expect(overflow).toBe(false)

  // Saved project is present in ctx2
  await page2.goto('/repart/#/saved')
  await expect(page2.locator('.grid .card')).toHaveCount(1)

  // Update profile & password in ctx1
  await page1.getByLabel('Display name').fill('Renamed Maker')
  await page1.getByRole('button', { name: 'Save profile' }).click()
  await expect(page1.getByText('Profile updated.')).toBeVisible()

  await page1.getByLabel('Current password').fill(pass1)
  await page1.getByLabel('New password', { exact: true }).fill(pass2)
  await page1.getByLabel('Confirm new password').fill(pass2)
  await page1.getByRole('button', { name: 'Update password' }).click()
  await expect(page1.getByText('Password updated.')).toBeVisible()

  // Delete account cleanly
  await page1.goto('/repart/#/delete')
  await expect(page1.getByRole('heading', { name: 'Delete account & data' })).toBeVisible()
  await page1.getByLabel('Password').fill(pass2)
  await page1.getByLabel('Type DELETE to confirm').fill('DELETE')
  await page1.getByRole('button', { name: 'Delete my account & data' }).click()
  await expect(page1.locator('header a.account-btn')).toHaveAttribute('href', '#/login')

  await ctx1.close()
  await ctx2.close()
})
