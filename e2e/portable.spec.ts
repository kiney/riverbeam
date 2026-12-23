import { test, expect } from '@playwright/test'
import { existsSync, readFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { pathToFileURL } from 'node:url'

test('portable file plays through the first crossing offline with no server or developer hooks', async ({
  page,
  context,
}) => {
  const file = 'dist/Riverbeam.html'
  if (!existsSync(file)) execFileSync(process.execPath, ['scripts/portable.mjs'])
  const requests: string[] = [],
    errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('request', (req) => {
    if (!req.url().startsWith('data:')) requests.push(req.url())
  })
  await context.setOffline(true)
  await page.addInitScript(() => {
    window.addEventListener(
      'webglcontextlost',
      () => {
        document.documentElement.dataset.glLost = '1'
      },
      true,
    )
  })
  await page.goto(pathToFileURL(file).href)
  await expect(page.locator('.logo')).toBeVisible()
  expect(await page.evaluate(() => typeof window.riverbeam)).toBe('undefined')
  const license = readFileSync('LICENSE', 'utf8')
  expect(readFileSync('dist/LICENSE', 'utf8')).toBe(license)
  const notices = await page
    .locator('#third-party-notices')
    .evaluate((element) => (element as HTMLTemplateElement).content.textContent)
  expect(notices).toContain(license)
  expect(notices).toContain(readFileSync('public/THIRD_PARTY_NOTICES.txt', 'utf8'))
  expect(
    await page.evaluate(() =>
      document.fonts.ready.then(() => document.fonts.check('italic 800 72px "Barlow Condensed"')),
    ),
  ).toBe(true)
  await page.getByRole('button', { name: 'Start campaign' }).click()
  const { width, height } = page.viewportSize()!
  const scale = height / Math.max(40, (64 / width) * height)
  const chain = async (points: number[][]) => {
    for (const [x, y] of points)
      await page.mouse.click(width / 2 + (x - 15) * scale, height / 2 + (3 - y) * scale)
    await page.mouse.click(width / 2, height * 0.65, { button: 'right' })
  }
  await chain([
    [0, 0],
    [10, 0],
    [20, 0],
    [30, 0],
  ])
  await chain([
    [0, 0],
    [5, 10],
    [10, 0],
    [15, 10],
    [20, 0],
    [25, 10],
    [30, 0],
  ])
  await chain([
    [5, 10],
    [15, 10],
    [25, 10],
  ])
  await expect(page.locator('.money')).toContainText('$2,770')
  await page.keyboard.press('Shift+t')
  await page.keyboard.press('f')
  await expect(page.locator('.won')).toContainText('Crossing complete')
  await page.getByRole('button', { name: 'Build cheaper' }).click()
  await page.locator('.mode-button').click()
  await page.getByRole('button', { name: 'Enable clearance' }).click()
  await expect(page.locator('.money')).toContainText('$2,770')
  await page.locator('[data-action="profile"]').click()
  await expect(page.locator('.profile-body')).toContainText('No static obstructions')
  await expect(page.locator('#fps')).toHaveText(/^[1-9]\d* FPS$/)
  await page.keyboard.press('Shift+t')
  await page.keyboard.press('f')
  await expect(page.locator('.won')).toContainText('Clearance · Personal best')
  expect(
    await page.evaluate(() => {
      const gl = document.querySelector<HTMLCanvasElement>('#world')!.getContext('webgl2')
      return !!gl && !gl.isContextLost() && !document.documentElement.dataset.glLost
    }),
  ).toBe(true)
  expect(requests).toEqual([pathToFileURL(file).href])
  expect(errors).toEqual([])
})
