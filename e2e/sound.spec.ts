import { expect, test } from '@playwright/test'

test('sound mixes are exclusive, stay audible in Settings and remember the choice behind mute', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1024, height: 640 })
  await page.goto('/')
  const settings = page.getByRole('button', { name: 'Settings' })
  const mode = (name: string) => page.getByRole('radio', { name })
  await settings.click()
  await expect(mode('Game + river')).toBeChecked()
  await expect(page.getByRole('button', { name: 'Done' })).toBeInViewport({ ratio: 1 })

  // Sample the actual output after the master fader, including the music's room tail.
  const meter = await page.evaluateHandle(() => {
    const { context, master } = window.riverbeam.sound
    const meter = context!.createAnalyser()
    master!.connect(meter)
    return meter
  })
  const level = () =>
    meter.evaluate((meter) => {
      const samples = new Float32Array(meter.fftSize)
      meter.getFloatTimeDomainData(samples)
      return Math.max(...samples.map(Math.abs))
    })
  const river = () => page.evaluate(() => window.riverbeam.sound.ambience!.gain.value)
  await expect.poll(river).toBeGreaterThan(0.08)
  await expect.poll(level).toBeGreaterThan(0.001)
  await mode('Game + music').check()
  await expect.poll(river).toBeLessThan(0.00001)
  await expect.poll(level).toBeGreaterThan(0.001)
  await mode('Game only').check()
  await expect.poll(level).toBeLessThan(0.00001)
  await page.evaluate(() => window.riverbeam.sound.cue('win'))
  await expect.poll(level).toBeGreaterThan(0.005)

  await mode('Game + music').check()
  await mode('Mute').check()
  await expect.poll(level).toBeLessThan(0.00001)
  await page.keyboard.press('Escape')
  await expect(page.getByRole('button', { name: 'Turn sound on' })).toBeVisible()
  await page.reload()
  await page.getByRole('button', { name: 'Turn sound on' }).click()
  await settings.click()
  await expect(mode('Game + music')).toBeChecked()
  await mode('Game + music').press('ArrowRight')
  await expect(mode('Game only')).toBeChecked()
  await page.reload()
  await settings.click()
  await expect(mode('Game only')).toBeChecked()
})

test('old saves keep the river switch and independent mute state', async ({ page }) => {
  await page.goto('/')
  await page.waitForFunction(() => window.riverbeam)
  await page.evaluate(() => {
    const { data } = window.riverbeam.library
    const old = { ...data.settings, background: undefined, ambient: false, muted: true, volume: 0.31 }
    localStorage.setItem('riverbeam:1', JSON.stringify({ ...data, settings: old }))
  })
  await page.reload()
  await page.getByRole('button', { name: 'Turn sound on' }).click()
  await page.getByRole('button', { name: 'Settings' }).click()
  await expect(page.getByRole('radio', { name: 'Game only' })).toBeChecked()
  await expect(page.getByRole('slider', { name: 'Volume' })).toHaveValue('0.31')
})
