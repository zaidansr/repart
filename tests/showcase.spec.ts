import { expect, test } from '@playwright/test'

test('parts showcase renders every 3D model with its facts and can be paused', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto('/')
  const showcase = page.getByRole('region', { name: 'Get to know the parts' })
  const stage = showcase.getByRole('img')
  await expect(stage.locator('canvas')).toBeVisible()
  await showcase.getByRole('button', { name: 'Pause parts' }).click()
  await expect(showcase.getByRole('button', { name: 'Play parts' })).toBeVisible()
  const height = (await showcase.boundingBox())!.height
  const seen = new Set<string>()
  for (let i = 0; i < 7; i++) {
    const name = await showcase.locator('strong:visible').innerText()
    seen.add(name)
    await expect(showcase.locator('li:visible')).toHaveCount(3)
    await expect(stage).toHaveAccessibleName(`3D model of a ${name}`)
    await page.waitForTimeout(500)
    expect((await showcase.boundingBox())!.height).toBe(height)
    await showcase.getByRole('button', { name: 'Next part' }).click()
  }
  expect(seen.size).toBe(7)
  await expect(stage.locator('canvas')).toBeVisible()
  expect(errors).toEqual([])
})

test('parts showcase keeps its facts without WebGL and holds still for reduced motion', async ({ browser }) => {
  const page = await (await browser.newContext({ reducedMotion: 'reduce' })).newPage()
  await page.addInitScript(() => {
    HTMLCanvasElement.prototype.getContext = () => null
  })
  await page.goto('/')
  const showcase = page.getByRole('region', { name: 'Get to know the parts' })
  await expect(showcase.locator('.showcase-blank')).toBeVisible()
  await expect(showcase.locator('strong:visible')).toHaveText('Raspberry Pi 4')
  await expect(showcase.getByRole('button', { name: 'Play parts' })).toBeVisible()
})
