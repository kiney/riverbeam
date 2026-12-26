import { test, expect, type Page } from '@playwright/test'
import type { Game } from '../src/game/game'
import { campaign, chapters, chapterSize } from '../src/core/levels'
import { bill, materials } from '../src/core/model'
import { trackCenter } from '../src/game/tracks'
import { lockKeeperLift, reference } from '../tests/fixtures'
declare global {
  interface Window {
    riverbeam: Game
  }
}
const cmd = (p: Page, action: string) =>
  p
    .locator(':is(#modal,#ui:not([inert])) [data-action="' + action + '"]')
    .first()
    .click()
const press = (p: Page, key: string) => p.keyboard.press(key)
async function click(p: Page, x: number, y: number, button: 'left' | 'right' = 'left') {
  const pos = await p.evaluate(
    ({ x, y }) => window.riverbeam.lens.project({ x, y, z: window.riverbeam.builder.z }),
    { x, y },
  )
  await p.mouse.click(pos.x, pos.y, { button })
}
test.beforeEach(async ({ page }) => {
  page.on('pageerror', (e) => {
    throw e
  })
  await page.goto('/')
  await expect(page.locator('.logo')).toBeVisible()
  await page.evaluate(() => {
    const g = window.riverbeam
    g.settingsData.quality = 'low'
    g.settingsData.motion = false
    g.settings()
    g.library.save()
  })
})
test('a lost graphics context suspends a run until WebGL is restored', async ({ page }) => {
  await cmd(page, 'continue')
  await cmd(page, 'test')
  const ext = await page.evaluateHandle(
    () =>
      document
        .querySelector<HTMLCanvasElement>('#world')!
        .getContext('webgl2')!
        .getExtension('WEBGL_lose_context')!,
  )
  await ext.evaluate((e) => e.loseContext())
  await expect(page.locator('#graphics-recovery')).toBeVisible()
  const tick = () => page.evaluate(() => window.riverbeam.sim!.tick)
  const suspended = await tick()
  await page.evaluate(
    () =>
      new Promise<void>((resolve) => {
        let remaining = 12
        const frame = () => {
          if (--remaining) requestAnimationFrame(frame)
          else resolve()
        }
        requestAnimationFrame(frame)
      }),
  )
  expect(await tick()).toBe(suspended)
  await ext.evaluate((e) => e.restoreContext())
  await expect(page.locator('#graphics-recovery')).toBeHidden()
  await expect.poll(tick).toBeGreaterThan(suspended)
  await press(page, 'Escape')
  await expect(page.locator('.lesson')).toContainText('left anchor')
})
test('a browser denying storage and audio still allows building, testing and temporary designs', async ({
  page,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', {
      get() {
        throw new DOMException('Storage disabled', 'SecurityError')
      },
    })
    Object.defineProperty(window, 'AudioContext', {
      value: class {
        constructor() {
          throw new DOMException('No audio device', 'NotSupportedError')
        }
      },
    })
  })
  await page.reload()
  await cmd(page, 'continue')
  await chain(page, [
    [0, 0],
    [10, 0],
    [20, 0],
    [30, 0],
  ])
  await cmd(page, 'files')
  await expect(page.locator('.dialog')).toContainText('this tab only')
  await cmd(page, 'variant')
  await expect(page.locator('.versions')).toContainText('$900')
  await cmd(page, 'close')
  await cmd(page, 'test')
  await expect(page.locator('.failure')).toContainText('0.46 s')
  await press(page, 'Escape')
  await expect(page.locator('.money')).toContainText('$900')
})
test('a full browser store reports an unsaved draft and recovers when space is available', async ({
  page,
}) => {
  await cmd(page, 'continue')
  await page.evaluate(() => {
    Storage.prototype.setItem = () => {
      throw new DOMException('No space', 'QuotaExceededError')
    }
  })
  await chain(page, [
    [0, 0],
    [10, 0],
  ])
  await expect(page.locator('#toast')).toContainText('Storage is full')
  await page.reload()
  await cmd(page, 'continue')
  await expect(page.locator('.money')).toContainText('$0')
  await chain(page, [
    [0, 0],
    [10, 0],
  ])
  await page.reload()
  await cmd(page, 'continue')
  await expect(page.locator('.money')).toContainText('$300')
})
test('new player follows the tutorial, sees a crack, repairs, passes and reloads a best design', async ({
  page,
}) => {
  await cmd(page, 'continue')
  await expect(page.locator('.lesson')).toContainText('left anchor')
  for (const x of [0, 10, 20, 30]) await click(page, x, 0)
  await expect(page.locator('.money')).toContainText('$900')
  await expect(page.locator('.lesson')).toContainText('empty bridge')
  await cmd(page, 'test')
  await expect(page.locator('.failure')).toContainText('0.46 s')
  expect(await page.evaluate(() => window.riverbeam.damage?.part)).toBe('Road deck')
  await cmd(page, 'rewind')
  await expect(page.locator('.failure')).toContainText('0.46 s')
  await press(page, 'Escape')
  expect(await page.evaluate(() => window.riverbeam.damage?.tick)).toBe(23)
  await press(page, 'u')
  expect(await page.evaluate(() => window.riverbeam.damage)).toBeUndefined()
  await expect(page.locator('.money')).toContainText('$600')
  await press(page, 'o')
  await expect(page.locator('.money')).toContainText('$900')
  for (let i = 0; i < 16; i++) {
    const target = await page.evaluate(() => window.riverbeam.lesson?.target)
    if (!target) break
    if (
      await page
        .locator('.lesson')
        .innerText()
        .then((s) => s.includes('Right-click'))
    )
      await click(page, 15, -5, 'right')
    await click(page, target.x, target.y)
  }
  await expect(page.locator('.money')).toContainText('$2,770')
  await cmd(page, 'test')
  await cmd(page, 'traffic')
  await cmd(page, 'fast')
  await expect(page.locator('.won')).toContainText('Crossing complete')
  await expect(page.locator('.won')).toContainText('50.1%')
  const peakTick = await page.evaluate(() => window.riverbeam.sim!.bridge.peakLink!.peakTick)
  await cmd(page, 'review')
  await expect(page.locator('[data-action="result"]')).toBeVisible()
  expect(await page.evaluate(() => window.riverbeam.sim!.tick)).toBe(peakTick)
  expect(await page.evaluate(() => window.riverbeam.load)).toBe('peak')
  await cmd(page, 'result')
  await expect(page.locator('.won')).toContainText('Personal best')
  await cmd(page, 'build')
  await cmd(page, 'clear')
  await cmd(page, 'confirm')
  await page.reload()
  await cmd(page, 'continue')
  await expect(page.locator('.money')).toContainText('$0')
  await expect(page.locator('.lesson')).toHaveCount(0)
  await cmd(page, 'hint')
  await expect(page.locator('.lesson')).toContainText('Hint 1')
  await cmd(page, 'dismiss')
  await cmd(page, 'files')
  const tick = await page.evaluate(() => window.riverbeam.record.best?.tick)
  await cmd(page, 'replay-best')
  await cmd(page, 'fast')
  await expect(page.locator('.won')).toContainText('Replay complete')
  expect(await page.evaluate(() => window.riverbeam.sim?.won)).toBe(tick)
  await cmd(page, 'build')
  await expect(page.locator('.money')).toContainText('$0')
  await cmd(page, 'files')
  await cmd(page, 'restore')
  await expect(page.locator('.money')).toContainText('$2,770')
  await press(page, 'Escape')
  await cmd(page, 'return')
  await expect(page.locator('[data-action="level:1"]')).toBeEnabled()
  await expect(page.locator('[data-action="level:2"]')).toBeDisabled()
})
test('sandbox opens locked levels and draws a complete suspension bridge', async ({ page }) => {
  await cmd(page, 'sandbox')
  await cmd(page, 'level:5')
  await cmd(page, 'dismiss')
  for (let x = 0; x <= 120; x += 20) await click(page, x, 0)
  await click(page, 15, -5, 'right')
  await cmd(page, 'mat:3')
  await click(page, 0, 30)
  await click(page, 120, 30)
  await click(page, 60, 0)
  await cmd(page, 'mat:2')
  for (let x = 20; x < 120; x += 20) {
    await click(page, x, 0)
    await click(page, x, 30 - 60 * (x / 120) * (1 - x / 120))
    await click(page, 15, -5, 'right')
  }
  await expect(page.locator('.money')).toContainText('$8,077')
  await press(page, 'Shift+t')
  await press(page, 'f')
  await expect(page.locator('.won')).toContainText('Crossing complete')
  expect(await page.evaluate(() => window.riverbeam.library.count)).toBe(0)
})

// Exercise the actual projection, snapping, material rules and paired
// controls. Fixtures describe the intended gestures and final blueprint.
async function buildReference(page: Page, fixture: ReturnType<typeof reference>) {
  const { l, d, strokes } = fixture
  const middle = trackCenter(l)
  let lane = 'both',
    material = '',
    cross = true,
    push = true
  await cmd(page, 'fine')
  for (const stroke of strokes) {
    if ('remove' in stroke) {
      await click(page, stroke.remove.x, stroke.remove.y, 'right')
      continue
    }
    if ('split' in stroke) {
      await cmd(page, 'split')
      if (stroke.arm) await page.keyboard.down('Shift')
      await click(page, stroke.split.x, stroke.split.y)
      if (stroke.arm) {
        await page.keyboard.up('Shift')
        await cmd(page, 'split-side:0:' + stroke.arm)
        await cmd(page, 'detail')
      } else await cmd(page, 'split')
      continue
    }
    const { from, to, control, pen } = stroke
    if (middle !== undefined) {
      const current = pen.both ? 'both' : pen.front === middle ? 'back' : 'front'
      if (lane !== current) await cmd(page, 'lane-' + current)
      lane = current
    }
    const tool = 'mat:' + materials.indexOf(pen.mat)
    if (material !== pen.mat) await cmd(page, tool)
    material = pen.mat
    if (pen.cross !== cross) {
      await press(page, 'b')
      cross = pen.cross
    }
    if (pen.mat === 'hydraulic' && push !== pen.push) {
      await cmd(page, tool)
      push = pen.push
    }
    await click(page, from.x, from.y)
    await click(page, to.x, to.y)
    if (control) await click(page, control.x, control.y)
    else await click(page, from.x, from.y, 'right')
  }
  expect(await page.evaluate(() => window.riverbeam.builder.value), l.name).toEqual(d)
}

for (const rules of ['classic', 'clearance'] as const)
  test(
    rules + ' · all campaign transitions unlock in order and the full cost record survives reload',
    async ({ page }) => {
      test.setTimeout(630_000)
      await page.setViewportSize({ width: 1024, height: 640 })
      if (rules === 'clearance') {
        await cmd(page, 'clearance')
        await cmd(page, 'enable-clearance')
      }
      await cmd(page, 'continue')
      const drafts = campaign.map((_, i) => reference(i, rules))
      const prices = drafts.map(({ d }) => '$' + bill(d).cost.toLocaleString('en-US'))
      for (let i = 0; i < prices.length; i++) {
        await expect(page.locator('.title-button')).toContainText(campaign[i].name)
        await cmd(page, i ? 'dismiss' : 'skip-guide')
        await test.step('Build ' + campaign[i].name, () => buildReference(page, drafts[i]))
        if (rules === 'clearance') await expect(page.locator('.profile-head span')).toHaveText('On')
        await expect(page.locator('.money')).toContainText(prices[i])
        await press(page, 'Shift+t')
        await page.evaluate(() => {
          window.riverbeam.clock.rate = 64
        })
        await expect(page.locator('.won')).toContainText('Personal best')
        if (rules === 'clearance') await expect(page.locator('.won')).toContainText('Savings goal met')
        if ((i + 1) % chapterSize === 0 && i !== prices.length - 1)
          await expect(page.locator('.won [data-action=next]')).toHaveText('Next chapter')
        expect(await page.evaluate(() => window.riverbeam.library.count)).toBe(i + 1)
        await cmd(page, 'next')
      }
      await expect(page.locator('.finish')).toContainText('All ' + campaign.length + ' crossings')
      await expect(page.locator('.chapter-results details')).toHaveCount(chapters.length)
      await page.locator('.chapter-results summary').first().click()
      await expect(page.locator('.chapter-results .versions').first()).toBeVisible()
      for (const price of prices) await expect(page.locator('.finish')).toContainText(price)
      await page.reload()
      await expect(page.locator('.mode-button')).toContainText('Off')
      if (rules === 'clearance') {
        expect(await page.evaluate(() => window.riverbeam.library.count)).toBe(campaign.length)
        expect(await page.evaluate(() => window.riverbeam.library.completed(0, 'classic'))).toBe(false)
        await cmd(page, 'clearance')
        await cmd(page, 'enable-clearance')
      }
      await cmd(page, 'campaign')
      await expect(page.locator('.level-intro')).toContainText(
        campaign.length + ' / ' + campaign.length + ' complete',
      )
      await expect(page.locator('.chapters [aria-current]')).toContainText(chapters.at(-1)!)
      await expect(page.locator('.level-grid .passed')).toHaveCount(6)
      await cmd(page, 'sandbox')
      await expect(page.locator('.level-grid .passed')).toHaveCount(0)
      await cmd(page, 'chapter:0')
      await cmd(page, 'level:5')
      await expect(page.locator('.money')).toContainText('$0')
    },
  )
test('a completed six-site profile continues in Branch Lines and retains all original records', async ({
  page,
}) => {
  const records = Object.fromEntries(
    campaign.slice(0, 6).map((level, i) => {
      const design = reference(i).d
      return [
        'campaign/' + level.id + '/1',
        { draft: design, best: { design, cost: bill(design).cost, solver: 1, peak: 0.6, tick: 600 } },
      ]
    }),
  )
  await page.evaluate((records) => {
    const data = window.riverbeam.library.data
    const shortcuts: Partial<typeof data.settings.shortcuts> = { ...data.settings.shortcuts, copy: 'n' }
    delete shortcuts.tracks
    const settings = { ...data.settings, shortcuts }
    localStorage.setItem(
      'riverbeam:1',
      JSON.stringify({ ...data, settings, records, last: 5, tutorial: false }),
    )
  }, records)
  await page.reload()
  await cmd(page, 'continue')
  await expect(page.locator('.title-button')).toContainText('Needle Run')
  expect(await page.evaluate(() => window.riverbeam.settingsData.shortcuts)).toMatchObject({
    copy: 'n',
    tracks: 'c',
  })
  await cmd(page, 'pause-menu')
  await cmd(page, 'return')
  await expect(page.locator('.level-intro')).toContainText('6 / ' + campaign.length + ' complete')
  await expect(page.locator('[data-action="level:7"]')).toBeDisabled()
  await cmd(page, 'chapter:0')
  await expect(page.locator('.level-grid .passed')).toHaveCount(6)
  await cmd(page, 'level:5')
  await expect(page.locator('.money')).toContainText('$8,077')
  await page.reload()
  await cmd(page, 'continue')
  await expect(page.locator('.title-button')).toContainText('The Catenary')
})
for (const size of [24, 36, 42, 48, 54, 60]) {
  test(`an original ${size}-site campaign resumes in the expansion and retains the other bookmark`, async ({
    page,
  }) => {
    const records = Object.fromEntries(
      campaign.slice(0, size).map((level, i) => {
        const design = reference(i).d
        return [
          'campaign/' + level.id + '/' + level.version,
          { draft: design, best: { design, cost: bill(design).cost, solver: 1, peak: 0.6, tick: 600 } },
        ]
      }),
    )
    const last = size - 1
    const saved = reference(last).d
    await page.evaluate(
      ({ records, last }) => {
        const data = window.riverbeam.library.data
        localStorage.setItem(
          'riverbeam:1',
          JSON.stringify({ ...data, records, last, clearanceLast: 6, tutorial: false }),
        )
      },
      { records, last },
    )
    await page.reload()
    await expect(page.locator('.start.classic')).toContainText(size + 1 + ' · ' + campaign[size].name)
    await expect(page.locator('.start.clearance')).toContainText('07 · Needle Run')
    await cmd(page, 'continue')
    await expect(page.locator('.title-button')).toContainText(campaign[size].name)
    await cmd(page, 'pause-menu')
    await cmd(page, 'return')
    await expect(page.locator('.level-intro')).toContainText(size + ' / ' + campaign.length + ' complete')
    await expect(page.locator(`[data-action="level:${size + 1}"]`)).toBeDisabled()
    await cmd(page, 'chapter:' + (size / chapterSize - 1))
    await cmd(page, 'level:' + last)
    expect(await page.evaluate(() => window.riverbeam.builder.value)).toEqual(saved)
    await page.reload()
    await expect(page.locator('.start.classic')).toContainText(size + ' · ' + campaign[last].name)
  })
}
test('all chapters are browsable and the sandbox opens the finale directly on a compact desktop', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1024, height: 640 })
  await cmd(page, 'campaign')
  await cmd(page, 'chapter:' + (chapters.length - 1))
  await expect(page.locator('.level-card:disabled')).toHaveCount(6)
  await cmd(page, 'sandbox')
  await expect(page.locator('.level-card:enabled')).toHaveCount(6)
  await expect(page.locator('.level-grid')).toBeInViewport({ ratio: 1 })
  expect(
    await page
      .locator('.chapters button')
      .evaluateAll((buttons) => buttons.every((b) => b.scrollWidth <= b.clientWidth)),
  ).toBe(true)
  await cmd(page, 'level:' + (campaign.length - 1))
  await expect(page.locator('.title-button')).toContainText('The Last Train')
  await cmd(page, 'overview')
  await expect(page.locator('.dialog')).toContainText('evacuation train')
  await cmd(page, 'return')
  await cmd(page, 'chapter:9')
  await cmd(page, 'level:59')
  await expect(page.locator('.title-button')).toContainText('Citadel')
  await cmd(page, 'overview')
  await expect(page.locator('.dialog')).toContainText('two suspension towers')
  await cmd(page, 'return')
  await cmd(page, 'chapter:8')
  await cmd(page, 'level:53')
  await expect(page.locator('.title-button')).toContainText('Double Decker')
  await cmd(page, 'overview')
  await expect(page.locator('.dialog')).toContainText('road 15 m above a railway')
  await cmd(page, 'return')
  await cmd(page, 'chapter:7')
  await cmd(page, 'level:47')
  await expect(page.locator('.title-button')).toContainText('Cathedral')
  await cmd(page, 'overview')
  await expect(page.locator('.dialog')).toContainText('two-tier stone viaduct')
  await cmd(page, 'return')
  await cmd(page, 'chapter:6')
  await cmd(page, 'level:41')
  await expect(page.locator('.title-button')).toContainText('Floating Spires')
  await cmd(page, 'overview')
  await expect(page.locator('.dialog')).toContainText('tensegrity')
  await cmd(page, 'return')
  await cmd(page, 'chapter:5')
  await cmd(page, 'level:35')
  await expect(page.locator('.title-button')).toContainText('The Skyway')
  await cmd(page, 'overview')
  await expect(page.locator('.dialog')).toContainText('Open · Y 0 → 10 m')
  await expect(page.locator('.dialog')).toContainText('Close · Y 10 → 0 m')
  expect(await page.evaluate(() => window.riverbeam.library.count)).toBe(0)
})
test('Second Life protects the arch and restores salvage, undo and saved repairs', async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 640 })
  await cmd(page, 'sandbox')
  await cmd(page, 'chapter:10')
  await cmd(page, 'level:62')
  await cmd(page, 'dismiss')
  await expect(page.locator('.repair-key')).toContainText('Protected')
  await cmd(page, 'repair-view')
  await expect(page.locator('[data-action="repair-view"]')).toHaveAttribute('aria-pressed', 'false')
  await click(page, 30, 25, 'right')
  await expect(page.locator('#toast')).toContainText('Protected')
  expect(await page.evaluate(() => window.riverbeam.builder.value)).toEqual(campaign[62].original)
  await cmd(page, 'overview')
  await cmd(page, 'return')
  await cmd(page, 'level:64')
  await cmd(page, 'dismiss')
  const iron = page.locator('.material[aria-label="Iron"]')
  await expect(iron).toContainText('Iron · 0')
  await click(page, 70, -10, 'right')
  await expect(iron).toContainText('Iron · 21')
  await expect(page.locator('.money strong')).toHaveText('$0')
  await cmd(page, 'clear')
  await expect(page.locator('.dialog')).toContainText('Restore the original bridge')
  await cmd(page, 'confirm')
  await expect(iron).toContainText('Iron · 0')
  await cmd(page, 'undo')
  await expect(iron).toContainText('Iron · 21')
  await page.reload()
  await cmd(page, 'sandbox')
  await cmd(page, 'chapter:10')
  await cmd(page, 'level:64')
  await expect(iron).toContainText('Iron · 21')
})
test('stone shortcut, open joint diagnosis and draft survive a round trip through repair', async ({
  page,
}) => {
  await cmd(page, 'sandbox')
  await cmd(page, 'chapter:7')
  await cmd(page, 'level:42')
  await cmd(page, 'dismiss')
  await press(page, '7')
  await expect(page.getByRole('button', { name: 'Stone', exact: true })).toHaveClass(/chosen/)
  await chain(page, [
    [0, 0],
    [5, -10],
  ])
  await expect(page.locator('.money')).toContainText('$67')
  await cmd(page, 'test')
  await expect(page.locator('.failure')).toContainText('Stone joint pulled apart')
  await cmd(page, 'build')
  expect(await page.evaluate(() => window.riverbeam.damage?.load)).toBe('open joint')
  await cmd(page, 'undo')
  await expect(page.locator('.money')).toContainText('$0')
  await cmd(page, 'redo')
  await expect(page.locator('.money')).toContainText('$67')
})
test('Skyhook shows the lift envelope, approach and live height during a lift', async ({ page }) => {
  await cmd(page, 'clearance')
  await cmd(page, 'enable-clearance')
  await cmd(page, 'sandbox')
  await cmd(page, 'chapter:4')
  await cmd(page, 'level:25')
  await cmd(page, 'dismiss')
  await cmd(page, 'profile')
  await cmd(page, 'profile:1')
  await expect(page.locator('.profile-body')).toContainText('10 m of vertical travel')
  await cmd(page, 'profile')
  await buildReference(page, reference(25, 'clearance'))
  await page.evaluate(() => {
    const g = window.riverbeam
    g.run(true)
    g.clock.paused = true
    while (g.sim!.tick < 300) g.sim!.step()
    g.ui.render()
  })
  await expect(page.locator('#distance')).toContainText('to lift')
  await page.evaluate(() => {
    const g = window.riverbeam
    while (g.sim!.tick < 700) g.sim!.step()
    g.ui.render()
  })
  await expect(page.locator('#phase-name')).toHaveText('Lifting vehicle')
  await expect(page.locator('#distance')).toHaveText(/Y [4-6]\.\d → 10 m/)
  await cmd(page, 'build')
  await expect(page.locator('.money')).toContainText('$3,685')
})
test('the editor can reverse a lift and convert a stop into a traffic-triggered quake', async ({
  page,
}) => {
  const field = (name: string) => page.locator('[data-field="' + name + '"]')
  await cmd(page, 'library')
  await cmd(page, 'new')
  await field('template').selectOption('25')
  await field('new-name').fill('Shifting Banks')
  await cmd(page, 'create')
  await cmd(page, 'section:terrain')
  await expect(field('bank.1')).toHaveValue('10')
  await cmd(page, 'section:vehicles')
  await field('w.waypoint').selectOption('1')
  await expect(field('event')).toHaveValue('lift')
  await expect(field('landing')).toHaveValue('10')
  await cmd(page, 'clone-route')
  await cmd(page, 'reverse-route')
  await field('w.waypoint').selectOption('1')
  await expect(field('landing')).toHaveValue('0')
  await expect(field('point.y')).toHaveValue('10')
  await expect(field('drive')).toHaveValue('close')
  await field('event').selectOption('quake')
  await field('shock').fill('4')
  await field('shock').blur()
  await page.reload()
  await cmd(page, 'library')
  await cmd(page, 'edit:0')
  expect(await page.evaluate(() => window.riverbeam.level.groups.map((g) => g.points[1].event))).toEqual([
    { type: 'lift', drive: 'open', to: 10 },
    { type: 'quake', strength: 3 },
  ])
})
test('editor persists terrain, traffic, phase order and a custom draft', async ({ page }) => {
  await cmd(page, 'library')
  await cmd(page, 'new')
  await page.locator('[data-field=new-name]').fill('Oak Pass')
  await cmd(page, 'create')
  await cmd(page, 'section:terrain')
  await page.mouse.click(812, 480)
  expect(await page.evaluate(() => Object.keys(window.riverbeam.level.heights).length)).toBeGreaterThan(0)
  await cmd(page, 'undo')
  expect(await page.evaluate(() => Object.keys(window.riverbeam.level.heights).length)).toBe(0)
  await cmd(page, 'section:vehicles')
  await cmd(page, 'add-route')
  await cmd(page, 'wagon+')
  await cmd(page, 'section:phases')
  await cmd(page, 'phase+')
  await page.locator('[data-field="phase.1"]').selectOption('quake')
  await cmd(page, 'phase-up:1')
  await cmd(page, 'trial')
  await expect(page.locator('.mission')).toContainText('Oak Pass')
  await cmd(page, 'return')
  await page.reload()
  await cmd(page, 'library')
  await cmd(page, 'edit:0')
  expect(await page.evaluate(() => window.riverbeam.level.phases[0].type)).toBe('quake')
  expect(await page.evaluate(() => window.riverbeam.level.groups[1].wagons.length)).toBe(1)
})
async function sandbox(page: Page, i: number) {
  await cmd(page, 'sandbox')
  await cmd(page, 'level:' + i)
  await cmd(page, 'dismiss')
}
test('compact desktops keep both tracks and the left anchor usable with build planes open', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1024, height: 640 })
  await sandbox(page, 4)
  const anchorX = () => page.evaluate(() => window.riverbeam.lens.project({ x: 0, y: 0, z: 10 }).x)
  const initial = await anchorX()
  await cmd(page, 'rules')
  await cmd(page, 'rule:allTools')
  await cmd(page, 'close')
  await cmd(page, 'detail')
  await cmd(page, 'lane-back')
  await chain(page, [
    [0, 0],
    [15, 0],
  ])
  await expect(page.locator('.money')).toContainText('$450')
  await cmd(page, 'lane-front')
  await chain(page, [
    [0, 0],
    [15, 0],
  ])
  await expect(page.locator('.money')).toContainText('$675')
  await page.locator('.advanced [data-action="detail"]').click()
  await expect(page.locator('.advanced')).toHaveCount(0)
  expect(await anchorX()).toBeCloseTo(initial)
})
test('sandbox rules, paused single ticks and manual phase changes stay outside the campaign', async ({
  page,
}) => {
  await sandbox(page, 0)
  await cmd(page, 'rules')
  await cmd(page, 'rule:allTools')
  await cmd(page, 'rule:freeBudget')
  await cmd(page, 'close')
  await cmd(page, 'mat:4')
  await chain(page, [
    [0, 0],
    [10, 10],
  ])
  await cmd(page, 'rules')
  await cmd(page, 'rule:allTools')
  await expect(page.locator('[data-action="rule:allTools"]')).toHaveAttribute('aria-checked', 'true')
  await cmd(page, 'close')
  await cmd(page, 'test')
  await cmd(page, 'pause')
  const tick = () => page.evaluate(() => window.riverbeam.sim!.tick)
  const initial = await tick()
  await cmd(page, 'step')
  await press(page, '.')
  expect(await tick()).toBe(initial + 2)
  await cmd(page, 'lab')
  await cmd(page, 'quake')
  await cmd(page, 'manual')
  await cmd(page, 'driver')
  await cmd(page, 'skip')
  await expect(page.locator('.stats')).toContainText('Phases held')
  await expect(page.locator('.stats')).toContainText('Rally car')
  await expect(page.locator('#traffic-quake')).toBeVisible()
  await cmd(page, 'skip')
  await expect(page.locator('.won')).toContainText('Run ended')
  expect(await tick()).toBe(initial + 2)
  await cmd(page, 'build')
  expect(await page.evaluate(() => window.riverbeam.library.count)).toBe(0)
  await expect(page.locator('.money')).toContainText('∞')
})
async function chain(p: Page, points: number[][]) {
  for (const [x, y] of points) await click(p, x, y)
  await click(p, 0, -5, 'right')
}
async function truss(p: Page, n: number, h: number) {
  await chain(
    p,
    Array.from({ length: n + 1 }, (_, i) => [i * 15, 0]),
  )
  await chain(
    p,
    Array.from({ length: 2 * n + 1 }, (_, i) => [i * 7.5, i % 2 ? h : 0]),
  )
  await chain(
    p,
    Array.from({ length: n }, (_, i) => [i * 15 + 7.5, h]),
  )
}
test('driver view can be entered again after returning to the overview or moving the camera', async ({
  page,
}) => {
  await sandbox(page, 1)
  await press(page, 'Shift+t')
  const inside = page.locator('.camera [data-action="inside"]')
  await expect(inside).toBeVisible()
  await cmd(page, 'pause')
  await press(page, 'x')
  await expect(inside).toHaveClass(/active/)
  await press(page, '1')
  await expect(inside).not.toHaveClass(/active/)
  await inside.click()
  await expect(inside).toHaveClass(/active/)
  await press(page, '3')
  expect(await page.evaluate(() => window.riverbeam.lens.follow)).toBe(1)
  await expect(inside).toHaveClass(/active/)
  await cmd(page, 'zoom-in')
  await expect(inside).not.toHaveClass(/active/)
  await press(page, '2')
  await expect(inside).not.toHaveClass(/active/)
  await press(page, 'x')
  await expect(inside).toHaveClass(/active/)
})
test('fine grid and train load distinguish a weak upper chord', async ({ page }) => {
  await sandbox(page, 1)
  await cmd(page, 'fine')
  await truss(page, 4, 15)
  await expect(page.locator('.money')).toContainText('$5,318')
  await press(page, 'Shift+t')
  await press(page, 'f')
  await expect(page.locator('.failure')).toContainText('compression')
  await press(page, 'Escape')
  await click(page, 30, 15, 'right')
  await press(page, '2')
  await chain(page, [
    [22.5, 15],
    [37.5, 15],
  ])
  await expect(page.locator('.money')).toContainText('$5,604')
  await press(page, 'Shift+t')
  await press(page, 'f')
  await expect(page.locator('.won')).toContainText('Crossing complete')
})
test('simple cables carry trains both ways', async ({ page }) => {
  await sandbox(page, 2)
  await chain(page, [
    [0, 0],
    [20, 0],
    [40, 0],
    [60, 0],
    [80, 0],
    [100, 0],
  ])
  await cmd(page, 'mat:2')
  await chain(page, [
    [20, 0],
    [0, 30],
    [40, 0],
  ])
  await chain(page, [
    [60, 0],
    [100, 30],
    [80, 0],
  ])
  await expect(page.locator('.money')).toContainText('$4,376')
  await press(page, 'Shift+t')
  await press(page, 'f')
  await expect(page.locator('.won')).toContainText('Crossing complete', { timeout: 45000 })
})
test('Tidal Window keeps its ship guide after simulation and clearing the bridge', async ({ page }) => {
  const shipLabels = () =>
    page.evaluate(() => {
      // Read the labels drawn in this frame, including after clearing the canvas.
      const { overlay } = window.riverbeam
      const { ctx } = overlay
      const draw = ctx.fillText
      let count = 0
      ctx.fillText = function (text, ...args) {
        if (text === 'Ship clearance') count++
        draw.call(this, text, ...args)
      }
      try {
        overlay.render(performance.now())
      } finally {
        ctx.fillText = draw
      }
      return count
    })
  await sandbox(page, 3)
  expect(await shipLabels()).toBe(1)
  for (const view of ['orbit', 'side']) {
    if (view === 'side') {
      await cmd(page, 'clearance')
      await cmd(page, 'enable-clearance')
      await cmd(page, 'profile-visible')
    }
    await page.evaluate((design) => {
      const g = window.riverbeam
      g.builder.commit(design)
      g.changed()
    }, reference(3, 'clearance').d)
    await cmd(page, view)
    await press(page, 'Shift+t')
    await press(page, 'f')
    await expect(page.locator('.stats')).toContainText('Ship', { timeout: 35000 })
    await cmd(page, 'build')
    await cmd(page, 'clear')
    await cmd(page, 'confirm')
    expect(await page.evaluate(() => window.riverbeam.lens.side)).toBe(view === 'side')
    expect(await shipLabels()).toBe(1)
    await cmd(page, 'undo')
    expect(await shipLabels()).toBe(1)
  }
})
test('Lock Keeper lets the player route a mirrored pair of vertical arms and saves the attachments', async ({
  page,
}) => {
  const open = async () => {
    await cmd(page, 'clearance')
    await cmd(page, 'enable-clearance')
    await cmd(page, 'sandbox')
    await cmd(page, 'chapter:5')
    await cmd(page, 'level:33')
  }
  await open()
  await cmd(page, 'dismiss')
  await buildReference(page, lockKeeperLift())
  await page.setViewportSize({ width: 960, height: 600 })
  const panel = page.locator('.split-panel')
  const arm = panel.locator('[data-split-row]').filter({ hasText: 'Pull arm' })
  const selected = arm.locator('[aria-pressed=true]')
  await press(page, 'F2')
  await cmd(page, 'split-sides')
  await expect(panel).toBeInViewport({ ratio: 1 })
  await expect(arm).toContainText('Pull arm ×2')
  await expect(selected).toHaveText('Auto')
  await expect(arm.locator('.split-result')).toContainText('Left')
  await cmd(page, 'split-side:0:right')
  await expect(selected).toHaveText('Right')
  await press(page, 'u')
  await expect(selected).toHaveText('Auto')
  await press(page, 'o')
  await expect(selected).toHaveText('Right')
  await cmd(page, 'split-link')
  await expect(arm).not.toContainText('×2')
  await cmd(page, 'split-site:1')
  await expect(page.locator('.mode-info')).toContainText('Single · Z -5 m')
  await cmd(page, 'split-side:0:left')
  await cmd(page, 'split-link')
  await expect(page.locator('.mode-info')).toContainText('Linked · Z 5 / -5 m')
  await expect(arm.locator('.split-result')).toHaveText('Mixed')
  await cmd(page, 'split-side:0:right')
  await click(page, 60, 0)
  await expect(panel).toContainText('X 60')
  await cmd(page, 'split-side:0:left')
  await cmd(page, 'split-reset')
  await expect(selected).toHaveText('Auto')
  await cmd(page, 'split-site:-1')
  await expect(selected).toHaveText('Right')
  await press(page, 'Escape')
  await expect(panel).toHaveCount(0)
  await page.reload()
  await open()
  await press(page, 'j')
  await page.keyboard.down('Shift')
  await click(page, 40, 0)
  await page.keyboard.up('Shift')
  await expect(selected).toHaveText('Right')
  await expect(page.locator('.money')).toContainText('$6,903')
  await click(page, 40, 0, 'right')
  await expect(panel).toHaveCount(0)
  const result = await page.evaluate(() => {
    const g = window.riverbeam
    g.run(true)
    g.clock.paused = true
    const s = g.sim!
    while (!s.won && !s.firstBreak && !s.collision && s.tick < 4000) s.step()
    return { won: !!s.won, breaks: s.breaks, collision: !!s.collision }
  })
  expect(result).toEqual({ won: true, breaks: 0, collision: false })
})
test('split wings, ship and returning traffic', async ({ page }) => {
  await sandbox(page, 3)
  await chain(page, [
    [0, 0],
    [15, 0],
    [30, 0],
    [45, 0],
    [60, 0],
  ])
  await cmd(page, 'split')
  await click(page, 30, 0)
  await cmd(page, 'split')
  for (const x of [15, 45]) {
    await chain(page, [
      [x - 15, 0],
      [x, 10],
      [x + 15, 0],
    ])
    await chain(page, [
      [x, 0],
      [x, 10],
    ])
  }
  await cmd(page, 'mat:5')
  await chain(page, [
    [5, -15],
    [15, 0],
  ])
  await chain(page, [
    [55, -15],
    [45, 0],
  ])
  await expect(page.locator('.money')).toContainText('$5,068')
  await press(page, 'Shift+t')
  await press(page, 'f')
  await expect(page.locator('.stats')).toContainText('Ship', { timeout: 35000 })
  await expect(page.locator('.won')).toContainText('Crossing complete', { timeout: 45000 })
  await cmd(page, 'build')
  // Dispatch the same vessel into the same, now closed, span.
  await page.evaluate(() => {
    const g = window.riverbeam
    g.play({ ...g.level, phases: [g.level.phases[2]] }, 'sandbox')
  })
  await press(page, 'Shift+t')
  await press(page, 'f')
  await expect(page.locator('.failure')).toContainText('Hull impact')
  const impact = await page.evaluate(() => window.riverbeam.sim!.collision!.tick)
  await cmd(page, 'impact')
  await expect(page.locator('.time-control')).toContainText('¼×')
  await expect(page.locator('.failure')).toContainText('Hull impact')
  expect(await page.evaluate(() => window.riverbeam.sim!.collision!.tick)).toBe(impact)
  expect(await page.evaluate(() => window.riverbeam.clock.rate)).toBe(0.25)
})
test('one chain builds both railway tracks, with a shared edge and two passing trains', async ({
  page,
}) => {
  await sandbox(page, 4)
  await expect(page.locator('[data-action="lane-both"]')).toHaveAttribute('aria-pressed', 'true')
  await cmd(page, 'fine')
  await truss(page, 3, 15)
  await expect(page.locator('.track-strip i')).toHaveCount(6)
  await expect(page.locator('.money')).toContainText('$6,507')
  await press(page, 'Shift+t')
  await press(page, 'f')
  await expect(page.locator('.won')).toContainText('Crossing complete')
})

test('copying a single track shows its net price and protects the opposite deck during removal', async ({
  page,
}) => {
  await sandbox(page, 4)
  await press(page, 'n')
  await expect(page.locator('[data-action="lane-front"]')).toHaveAttribute('aria-pressed', 'true')
  await cmd(page, 'fine')
  await truss(page, 3, 15)
  await expect(page.locator('.money')).toContainText('$3,917')
  await expect(page.locator('[data-action="match-track"]')).toContainText('Copy to back · +$2,590')
  await cmd(page, 'match-track')
  await expect(page.locator('.money')).toContainText('$6,507')
  await cmd(page, 'undo')
  await expect(page.locator('.track-strip i')).toHaveCount(3)
  await cmd(page, 'redo')
  await cmd(page, 'lane-back')
  await click(page, 15, 0, 'right')
  await expect(page.locator('[data-action="lane-front"] i')).toHaveCount(3)
  await expect(page.locator('[data-action="lane-back"] i')).toHaveCount(1)
  await cmd(page, 'undo')
  await expect(page.locator('.money')).toContainText('$6,507')
})

test('custom hotkeys persist and a diagonal between build planes can be undone intact', async ({
  page,
}) => {
  await cmd(page, 'settings')
  await page.locator('#key-list summary').click()
  await cmd(page, 'rebind:fine')
  await press(page, 'n')
  await expect(page.locator('[data-action="rebind:fine"]')).toHaveText('N')
  await page.reload()
  await sandbox(page, 0)
  await press(page, 'n')
  await expect(page.locator('[data-action="fine"]')).toContainText('2.5 m')
  await cmd(page, 'orbit')
  await cmd(page, 'detail')
  await cmd(page, 'mirror')
  await click(page, 0, 0)
  await cmd(page, 'plane:-5')
  await click(page, 10, 0)
  await expect(page.locator('.money')).toContainText('$70')
  await press(page, 'Control+z')
  await expect(page.locator('.money')).toContainText('$0')
  await press(page, 'Control+y')
  await expect(page.locator('.money')).toContainText('$70')
  expect(await page.evaluate(() => window.riverbeam.builder.value.edges.length)).toBe(1)
})
test('the editor keeps focus through autosave, samples terrain and preserves route direction', async ({
  page,
}) => {
  await cmd(page, 'library')
  await cmd(page, 'new')
  await cmd(page, 'create')
  const field = (k: string) => page.locator('[data-field="' + k + '"]')
  await field('name').fill('Evening Run')
  await field('author').click()
  await expect(field('author')).toBeFocused()
  await field('author').fill('Alex')
  await cmd(page, 'section:terrain')
  await cmd(page, 'sample')
  await page.mouse.click(815, 442)
  await expect(field('w.brush')).toHaveValue('flatten')
  await expect(field('w.floor')).toHaveValue('-60')
  await cmd(page, 'section:vehicles')
  await field('vehicle').selectOption('ship')
  await cmd(page, 'point+')
  await expect(field('point.z')).toHaveValue('0')
  await expect(field('point.x')).toHaveValue('30')
  await cmd(page, 'undo')
  await expect(field('w.waypoint').locator('option')).toHaveCount(2)
  await cmd(page, 'library')
  await expect(page.locator('.local')).toContainText('Evening Run')
  await expect(page.locator('.local')).toContainText('Alex')
})

test('verified levels travel as tasks without records or bridge solutions', async ({ page }) => {
  await cmd(page, 'library')
  await cmd(page, 'new')
  await page.locator('[data-field=template]').selectOption('0')
  await page.locator('[data-field=new-name]').fill('Willow Bend')
  await cmd(page, 'create')
  await expect(page.locator('[data-action=export]')).toBeDisabled()
  await page.locator('[data-field=target]').fill('3000')
  await cmd(page, 'tip+')
  await page.locator('[data-field="tip.0"]').fill('Think in triangles.')
  await cmd(page, 'section:terrain')
  await cmd(page, 'bands')
  await cmd(page, 'trial')
  await cmd(page, 'dismiss')
  await chain(page, [
    [0, 0],
    [10, 0],
    [20, 0],
    [30, 0],
  ])
  await chain(page, [
    [0, 0],
    [5, 10],
    [10, 0],
    [15, 10],
    [20, 0],
    [25, 10],
    [30, 0],
  ])
  await chain(page, [
    [5, 10],
    [15, 10],
    [25, 10],
  ])
  await press(page, 'Shift+t')
  await press(page, 'f')
  await expect(page.locator('.won')).toContainText('Savings goal met')
  await cmd(page, 'return')
  await expect(page.locator('[data-action=export]')).toBeEnabled()
  const download = page.waitForEvent('download')
  await cmd(page, 'export')
  const file = await download
  expect(file.suggestedFilename()).toBe('Willow-Bend.riverbeam.json')
  const contents = await (await import('node:fs/promises')).readFile(await file.path(), 'utf8')
  const data = JSON.parse(contents)
  expect(data.level.bands).toHaveLength(4)
  expect(data.level.tips).toEqual(['Think in triangles.'])
  expect(data.level.target).toBe(3000)
  expect(contents).not.toContain('"edges"')
  expect(contents).not.toContain('"best"')
  await cmd(page, 'library')
  const open = page.waitForEvent('filechooser')
  await cmd(page, 'import')
  await (
    await open
  ).setFiles({
    name: file.suggestedFilename(),
    mimeType: 'application/json',
    buffer: Buffer.from(contents),
  })
  await expect(page.locator('.mission')).toContainText('Willow Bend')
  await expect(page.locator('[data-action=export]')).toBeDisabled()
  await cmd(page, 'trial')
  await expect(page.locator('.money')).toContainText('$0')
  await cmd(page, 'hint')
  await expect(page.locator('.lesson')).toContainText('Think in triangles.')
})

test('the tutorial recovers from changed tools, reverse construction and a nonstandard road', async ({
  page,
}) => {
  await cmd(page, 'continue')
  await press(page, 'm')
  await expect(page.locator('.lesson')).toContainText('Reset tools')
  await cmd(page, 'reset')
  await click(page, 30, 0)
  expect(await page.evaluate(() => window.riverbeam.lesson?.target?.x)).toBe(20)
  await click(page, 10, 0)
  await expect(page.locator('.lesson')).toContainText('own route')
  await cmd(page, 'restart-guide')
  await cmd(page, 'confirm')
  await expect(page.locator('.money')).toContainText('$0')
  await expect(page.locator('.lesson')).toContainText('left anchor')
  await cmd(page, 'undo')
  await expect(page.locator('.money')).toContainText('$600')
  await cmd(page, 'skip-guide')
  await expect(page.locator('.lesson')).toHaveCount(0)
})
