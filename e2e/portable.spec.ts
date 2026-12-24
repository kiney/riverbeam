import { test, expect, type Page } from '@playwright/test'
import { existsSync, readFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { pathToFileURL } from 'node:url'
import { preview } from 'vite'

const portable = pathToFileURL('dist/Riverbeam.html')
const index = pathToFileURL('dist/index.html')
const version = JSON.parse(readFileSync('package.json', 'utf8')).version

test.beforeAll(() => {
  if (!existsSync(index) || !existsSync(portable)) execFileSync('npm', ['run', 'build'])
})

function watchLaunch(page: Page) {
  const requests: string[] = []
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  page.on('request', (req) => {
    if (!req.url().startsWith('data:')) requests.push(req.url())
  })
  return { requests, errors }
}

test('opening index.html from disk uses the portable save location without fetching web bundles', async ({
  page,
  context,
}) => {
  await context.setOffline(true)
  await page.goto(portable.href)
  await expect(page.locator('.home-foot')).toContainText('v' + version)
  await page.getByRole('button', { name: 'Settings' }).click()
  await page.getByRole('switch', { name: 'FPS counter' }).click()
  const { requests, errors } = watchLaunch(page)
  await page.goto(index.href, { waitUntil: 'commit' })
  await expect(page).toHaveURL(portable.href)
  await page.getByRole('button', { name: 'Settings' }).click()
  await expect(page.getByRole('switch', { name: 'FPS counter' })).toHaveAttribute('aria-checked', 'false')
  expect(requests.some((url) => url.includes('/assets/'))).toBe(false)
  expect(errors).toEqual([])
})

test('the hosted index loads the web bundles under a subdirectory', async ({ page }) => {
  const server = await preview({
    configFile: false,
    base: '/games/riverbeam/',
    preview: { host: '127.0.0.1', port: 0 },
  })
  try {
    const { requests, errors } = watchLaunch(page)
    const url = server.resolvedUrls!.local[0]
    await page.goto(url)
    await expect(page.locator('.home-foot')).toContainText('v' + version)
    await page.getByRole('button', { name: 'Start campaign' }).click()
    await expect(page.locator('.mission')).toContainText('Short Gorge')
    await expect(page).toHaveURL(url)
    expect(requests.some((file) => file.endsWith('Riverbeam.html'))).toBe(false)
    for (const ext of ['.js', '.css', '.woff2'])
      expect(requests.some((file) => file.startsWith(url + 'assets/') && file.endsWith(ext))).toBe(true)
    expect(errors).toEqual([])
  } finally {
    await server.close()
  }
})

test('portable file plays through the first crossing offline with no server or developer hooks', async ({
  page,
  context,
}) => {
  const { requests, errors } = watchLaunch(page)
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
  await page.goto(portable.href)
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
  expect(requests).toEqual([portable.href])
  expect(errors).toEqual([])
})
