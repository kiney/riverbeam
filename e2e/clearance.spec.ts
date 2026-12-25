import { test, expect, type Page } from '@playwright/test'
import { campaign, chapters } from '../src/core/levels'
import { reference } from '../tests/fixtures'

const click = (p: Page, action: string) =>
  p.locator(`:is(#modal,#ui:not([inert])) [data-action="${action}"]`).first().click()
const enable = async (p: Page) => {
  await click(p, 'clearance')
  await expect(p.getByRole('dialog')).toContainText('Optional challenge')
  await click(p, 'enable-clearance')
}
const draft = async (p: Page, i: number, variant = '') => {
  await p.evaluate((design) => {
    const g = window.riverbeam
    g.builder.commit(design)
    g.changed()
  }, reference(i, variant).d)
}
const quick = async (p: Page) => {
  await p.keyboard.press('Shift+t')
  await p.evaluate(() => {
    window.riverbeam.clock.rate = 32
  })
}
test.beforeEach(async ({ page }) => {
  page.on('pageerror', (e) => {
    throw e
  })
  await page.setViewportSize({ width: 1024, height: 640 })
  await page.goto('/')
  await expect(page.locator('.mode-button')).toContainText('Off')
  await page.evaluate(() => {
    const g = window.riverbeam
    g.settingsData.quality = 'low'
    g.settingsData.motion = false
    g.settings()
    g.library.save()
  })
})

test('the collision challenge requires a deliberate opt-in and keeps drafts, undo, records and replays separate', async ({
  page,
}) => {
  await click(page, 'clearance')
  await page.keyboard.press('Escape')
  await expect(page.locator('.mode-button')).toContainText('Off')
  await click(page, 'continue')
  await click(page, 'skip-guide')
  await draft(page, 0, 'fan')
  await quick(page)
  await expect(page.locator('.won')).toContainText('Personal best')
  await click(page, 'build')
  await enable(page)
  await expect(page.locator('.profile-head')).toContainText('4 risks')
  await expect(page.locator('.money')).toContainText('$1,859')
  const original = await page.evaluate(() =>
    window.riverbeam.library.alternate(window.riverbeam.level, 'campaign'),
  )
  expect(original?.best?.solver).toBe(1)
  await quick(page)
  await expect(page.locator('.failure')).toContainText('Test failed')
  await expect(page.locator('.failure')).toContainText('Rally car hit the cross brace at 6.88 s')
  expect(await page.evaluate(() => window.riverbeam.record.best)).toBeUndefined()
  await click(page, 'build')
  await draft(page, 0, 'clearance')
  await expect(page.locator('.profile-head')).toContainText('On')
  await quick(page)
  await expect(page.locator('.won')).toContainText('Clearance · Personal best')
  await click(page, 'build')
  const score = await page.evaluate(() => window.riverbeam.record.best)
  expect(score?.solver).toBe(2)
  expect(score?.design).toEqual(reference(0, 'clearance').d)
  await click(page, 'files')
  await click(page, 'copy-other')
  await expect(page.locator('.profile-head')).toContainText('4 risks')
  await click(page, 'files')
  await click(page, 'replay-best')
  await page.evaluate(() => {
    window.riverbeam.clock.rate = 32
  })
  await expect(page.locator('.won')).toContainText('Replay complete')
  expect(await page.evaluate(() => window.riverbeam.sim!.won)).toBe(score!.tick)
  await click(page, 'build')
  await expect(page.locator('.profile-head')).toContainText('4 risks')
  await click(page, 'undo')
  await expect(page.locator('.profile-head')).toContainText('On')
  await click(page, 'profile')
  await click(page, 'clearance')
  await click(page, 'use-classic')
  await expect(page.locator('.mode-button')).toContainText('Off')
  expect(await page.evaluate(() => window.riverbeam.record)).toEqual(original)
  await click(page, 'undo')
  await expect(page.locator('.money')).toContainText('$0')
  await click(page, 'redo')
  await enable(page)
  expect(await page.evaluate(() => window.riverbeam.builder.value)).toEqual(reference(0, 'clearance').d)
  await page.reload()
  await expect(page.locator('.mode-button')).toContainText('Off')
  await click(page, 'continue')
  expect(await page.evaluate(() => window.riverbeam.builder.value)).toEqual(reference(0, 'fan').d)
  await click(page, 'files')
  await click(page, 'replay-best')
  await page.evaluate(() => {
    window.riverbeam.clock.rate = 32
  })
  await expect(page.locator('.won')).toContainText('Replay complete')
  expect(await page.evaluate(() => window.riverbeam.sim!.ruleset)).toBe('classic')
  expect(await page.evaluate(() => window.riverbeam.sim!.won)).toBe(original!.best!.tick)
})

test('reload offers both campaign bookmarks even after clearing the Clearance bridge', async ({ page }) => {
  await click(page, 'continue')
  await click(page, 'skip-guide')
  await draft(page, 0, 'fan')
  await enable(page)
  await page.evaluate(
    (wins) => {
      const { library } = window.riverbeam
      for (const { level, design } of wins) library.win(level, design, 'campaign', 0.6, 600)
    },
    campaign.slice(0, 3).map((level, i) => ({ level, design: reference(i, 'clearance').d })),
  )
  await click(page, 'pause-menu')
  await click(page, 'return')
  await click(page, 'level:3')
  await click(page, 'dismiss')
  await draft(page, 3, 'clearance')
  await click(page, 'clear')
  await click(page, 'confirm')

  await page.reload()
  await expect(page.locator('.mode-button')).toContainText('Off')
  const classic = page.getByRole('button', { name: /Resume Classic.*01 · Short Gorge/ })
  const clearance = page.getByRole('button', { name: /Resume Clearance.*04 · Tidal Window/ })
  await expect(classic).toBeVisible()
  await clearance.click()
  await expect(page.locator('.title-button')).toContainText('Tidal Window')
  await expect(page.locator('.profile-head')).toContainText('On')
  await expect(page.locator('.money')).toContainText('$0')
  expect(await page.evaluate(() => window.riverbeam.library.count)).toBe(3)

  await page.reload()
  await classic.click()
  await expect(page.locator('.mode-button')).toContainText('Off')
  expect(await page.evaluate(() => window.riverbeam.builder.value)).toEqual(reference(0, 'fan').d)
})

test('a Clearance player can keep the bridge on Crossing 07 and unlock 08 in Classic', async ({ page }) => {
  await enable(page)
  await page.evaluate(
    (wins) => {
      const { library } = window.riverbeam
      for (const { level, design } of wins) library.win(level, design, 'campaign', 0.6, 600)
    },
    campaign.slice(0, 6).map((level, i) => ({ level, design: reference(i, 'clearance').d })),
  )
  await click(page, 'campaign')
  await click(page, 'chapter:1')
  await click(page, 'level:6')
  await click(page, 'dismiss')
  await draft(page, 6)
  const switchMode = page.getByRole('button', { name: 'Switch to Classic' })
  await switchMode.click()
  await expect(page.getByRole('dialog')).toContainText('Needle Run')
  await click(page, 'use-classic')
  await expect(page.locator('.title-button')).toContainText('Needle Run')
  await expect(page.locator('.mode-button')).toContainText('Off')
  expect(await page.evaluate(() => window.riverbeam.builder.value)).toEqual(reference(6).d)
  await quick(page)
  await expect(page.locator('.won')).toContainText('Personal best')
  await click(page, 'next')
  await expect(page.locator('.title-button')).toContainText(campaign[7].name)
  await page.reload()
  await click(page, 'campaign')
  await expect(page.locator('.level-intro')).toContainText('7 / ' + campaign.length + ' complete')
  await expect(page.locator('[data-action="level:7"]')).toBeEnabled()
  await expect(page.locator('[data-action="level:8"]')).toBeDisabled()
  await enable(page)
  await expect(page.locator('[data-action="level:7"]')).toBeEnabled()
  await click(page, 'level:6')
  expect(await page.evaluate(() => window.riverbeam.record.best)).toBeUndefined()
  await draft(page, 6, 'clearance')
  await switchMode.click()
  await page.getByRole('button', { name: 'Keep this bridge' }).click()
  expect(await page.evaluate(() => window.riverbeam.builder.value)).toEqual(reference(6, 'clearance').d)
  await click(page, 'undo')
  expect(await page.evaluate(() => window.riverbeam.builder.value)).toEqual(reference(6).d)
  await page.reload()
  await click(page, 'continue')
  expect(await page.evaluate(() => window.riverbeam.record.variants?.[0].design)).toEqual(reference(6).d)
  await enable(page)
  expect(await page.evaluate(() => window.riverbeam.builder.value)).toEqual(reference(6, 'clearance').d)
})

test('paired rail inspection isolates one brace and hiding the guide leaves physical impacts enabled', async ({
  page,
}) => {
  await click(page, 'sandbox')
  await enable(page)
  await click(page, 'level:4')
  await click(page, 'dismiss')
  await draft(page, 4)
  const head = page.locator('.profile-head')
  await expect(head).toContainText('24 risks')
  // Four diamonds overlap in side view. The camera refits after the first click.
  for (const expected of [1, 2, 13, 14, 1]) {
    const p = await page.evaluate(() => {
      const g = window.riverbeam
      return g.lens.project(g.conflicts[0].at)
    })
    await page.mouse.click(p.x, p.y)
    const side = expected <= 12 ? 'Front' : 'Back'
    await expect(page.locator('.profile-pager')).toContainText(side + ' · Risk ' + expected + ' / 24')
  }
  expect(await page.evaluate(() => window.riverbeam.builder.value)).toEqual(reference(4).d)
  await expect(page.locator('.profile-section')).toBeVisible()
  await expect(page.locator('.profile-size')).toContainText('4.74 m high')
  await click(page, 'profile:-1')
  await expect(page.locator('.profile-pager')).toContainText('Back · Risk 24 / 24')
  await click(page, 'orbit')
  await click(page, 'detail')
  const visible = await page.evaluate(() => {
    const bounds = (selector: string) => document.querySelector(selector)!.getBoundingClientRect()
    const pane = document.querySelector('.profile-tools')!
    return {
      fits: pane.scrollHeight <= pane.clientHeight + 1,
      separate:
        bounds('.profile-tools').bottom < bounds('.camera').top &&
        bounds('.camera').bottom < bounds('.build-tools').top,
      clear: window.riverbeam.level.anchors.every((a) => {
        const p = window.riverbeam.lens.project(a)
        return p.x > bounds('.build-side').right && p.x < bounds('.profile-tools').left
      }),
    }
  })
  expect(visible).toEqual({ fits: true, separate: true, clear: true })
  const removed = await page.evaluate(() => window.riverbeam.conflicts.at(-1)!.edge.id)
  await page.locator('[data-action^="remove-risk:"]').click()
  await expect(head).toContainText('23 risks')
  const expected = reference(4).d
  expected.edges = expected.edges.filter((e) => e.id !== removed)
  expect(await page.evaluate(() => window.riverbeam.builder.value)).toEqual(expected)
  await click(page, 'undo')
  await expect(head).toContainText('24 risks')
  await click(page, 'profile-visible')
  await expect(page.locator('.profile-section')).toHaveCount(0)
  expect(await page.evaluate(() => window.riverbeam.showProfile)).toBe(false)
  await quick(page)
  await expect(page.locator('.mode-flag')).toHaveText('Clearance')
  await expect(page.locator('.failure')).toContainText('Express hit the cross brace at 6.48 s')
  await expect(page.locator('#distance')).toHaveText(/^\d+ breaks?$/)
  await expect(page.locator('.time-control')).toContainText('Paused')
  expect(await page.evaluate(() => window.riverbeam.sim!.tick)).toBe(349)
  await click(page, 'pause-menu')
  await expect(page.locator('.dialog [data-action="clearance"]')).toHaveCount(0)
  await click(page, 'close')
  await click(page, 'rewind')
  // While seeking, the old paused run still shows both failure messages.
  await expect(page.locator('.time-control')).toContainText('¼×')
  await expect(page.locator('.failure')).toContainText('First crack at 6.50 s')
  await expect(page.locator('.time-control')).toContainText('Paused')
  expect(await page.evaluate(() => window.riverbeam.sim!.tick)).toBe(325)
  await click(page, 'impact')
  await expect(page.locator('.time-control')).toContainText('¼×')
  await expect(page.locator('.failure')).toContainText('6.48 s')
  await expect(page.locator('.time-control')).toContainText('Paused')
  expect(
    await page.evaluate(() => {
      const g = window.riverbeam
      return [g.clock.rate, g.sim!.tick, g.sim!.blocked, g.record.failed]
    }),
  ).toEqual([0.25, 324, true, 1])
  await click(page, 'build')
  await click(page, 'profile')
  await expect(page.locator('.profile-pager')).toContainText('Back')
  await expect(page.locator('.profile-body')).toContainText('Express')
  await expect(page.locator('.profile-body')).toContainText('End view at impact · 6.48 s')
  expect(
    await page.evaluate(() => {
      const g = window.riverbeam
      return g.conflicts[g.profileIndex].edge.id === g.strike?.edge
    }),
  ).toBe(true)
  await draft(page, 4, 'tall')
  await expect(page.locator('.profile-body')).toContainText('No static obstructions')
  await expect(page.locator('.profile-body')).toContainText('End view at rest')
  await quick(page)
  await expect(page.locator('.won')).toContainText('Clearance · Sandbox')
  expect(await page.evaluate(() => window.riverbeam.sim!.won)).toBe(821)
  expect(await page.evaluate(() => window.riverbeam.library.count)).toBe(0)
})

test('Double Decker identifies both traffic profiles on the same drawing plane', async ({ page }) => {
  await enable(page)
  await click(page, 'sandbox')
  await click(page, 'chapter:8')
  await click(page, 'level:53')
  await click(page, 'dismiss')
  await click(page, 'profile')
  const panel = page.locator('.profile-body')
  await expect(panel).toContainText('Rail · Route 1 / 2')
  await expect(panel).toContainText('Y 0 m')
  await click(page, 'profile:1')
  await expect(panel).toContainText('Road · Route 2 / 2')
  await expect(panel).toContainText('Y 15 m')
})

test('The Switchyard distinguishes the lift from both railway levels', async ({ page }) => {
  await enable(page)
  await click(page, 'sandbox')
  await click(page, 'chapter:9')
  await click(page, 'level:57')
  await click(page, 'dismiss')
  await click(page, 'profile')
  const panel = page.locator('.profile-body')
  await expect(panel).toContainText('Lower · Route 1 / 5')
  await click(page, 'profile:1')
  await expect(panel).toContainText('Lift · Route 2 / 5')
  await expect(panel).toContainText('10 m of vertical travel')
  await click(page, 'profile:1')
  await expect(panel).toContainText('Upper · Route 3 / 5')
  await expect(panel).toContainText('Y 10 m')
})

test('the live preview warns before placing the stroke and leaves the builder in control', async ({
  page,
}) => {
  await enable(page)
  await click(page, 'continue')
  await expect(page.locator('.lesson')).toContainText('left anchor')
  await click(page, 'skip-guide')
  await draft(page, 0, 'bare')
  const at = (x: number, y: number) =>
    page.evaluate(({ x, y }) => window.riverbeam.lens.project({ x, y, z: 5 }), { x, y })
  const a = await at(0, 0),
    b = await at(15, 5)
  await page.mouse.click(a.x, a.y)
  await page.mouse.move(b.x, b.y)
  const pending = await page.evaluate(() => {
    const g = window.riverbeam
    const preview = g.builder.preview!
    return [preview.ok, g.plan!.inspect(preview.draft).length, g.conflicts.length]
  })
  expect(pending).toEqual([true, 1, 0])
  await page.mouse.click(b.x, b.y)
  await expect(page.locator('.profile-head')).toContainText('1 risk')
  await click(page, 'undo')
  await expect(page.locator('.profile-head')).toContainText('On')
  expect(await page.evaluate(() => window.riverbeam.builder.value)).toEqual(reference(0, 'bare').d)
})

test('a custom wind load can turn a clear forecast into an inspectable strike', async ({ page }) => {
  await click(page, 'library')
  await click(page, 'new')
  await page.locator('[data-field=template]').selectOption('0')
  await page.locator('[data-field=new-name]').fill('Wind Gap')
  await click(page, 'create')
  const wind = page.locator('[data-field=wind]')
  await wind.fill('25')
  await enable(page)
  await expect(wind).toHaveValue('25')
  await click(page, 'trial')
  await click(page, 'dismiss')
  await draft(page, 0)
  await click(page, 'profile')
  await expect(page.locator('.profile-body')).toContainText('No static obstructions')
  await quick(page)
  await expect(page.locator('.failure')).toContainText('Rally car hit the cross brace at 6.74 s')
  await click(page, 'build')
  await expect(page.locator('.profile-head')).toContainText('1 risk')
  await click(page, 'profile')
  await expect(page.locator('.profile-body')).toContainText('End view at impact · 6.74 s')
  const struck = await page.evaluate(() => window.riverbeam.conflicts[0].edge.id)
  await click(page, 'remove-risk:' + struck)
  await expect(page.locator('.profile-body')).toContainText('No static obstructions')
  await click(page, 'undo')
  await expect(page.locator('.profile-body')).toContainText('No static obstructions')
  await click(page, 'return')
  await expect(page.locator('[data-action=export]')).toBeDisabled()
  await wind.fill(String(campaign[0].wind))
  await click(page, 'trial')
  await click(page, 'dismiss')
  await draft(page, 0)
  await quick(page)
  await expect(page.locator('.won')).toContainText('Clearance')
  await click(page, 'return')
  await expect(page.locator('[data-action=export]')).toBeEnabled()
  await click(page, 'clearance')
  await click(page, 'use-classic')
  await expect(page.locator('[data-action=export]')).toBeDisabled()
  await enable(page)
  await expect(page.locator('[data-action=export]')).toBeEnabled()
})

test('mixed campaign results count each crossing once and show the source of each score', async ({
  page,
}) => {
  await page.evaluate(
    (wins) => {
      const { library } = window.riverbeam
      for (const { level, design, clearance } of wins) {
        library.ruleset = clearance ? 'clearance' : 'classic'
        library.win(level, design, 'campaign', 0.6, 600)
      }
      library.ruleset = 'classic'
    },
    campaign.slice(1).map((level, i) => ({
      level,
      clearance: i % 2 === 0,
      design: reference(i + 1, i % 2 === 0 ? 'clearance' : 'classic').d,
    })),
  )
  await click(page, 'continue')
  await click(page, 'skip-guide')
  await draft(page, 0, 'fan')
  await quick(page)
  await expect(page.locator('.won [data-action="next"]')).toHaveText('Finish campaign')
  await click(page, 'next')
  await expect(page.locator('.finish')).toContainText('All ' + campaign.length + ' crossings')
  await expect(page.locator('.chapter-results .versions .row')).toHaveCount(campaign.length)
  await expect(page.locator('.chapter-results')).toContainText('Short Gorge · Classic')
  await expect(page.locator('.chapter-results')).toContainText('Extra Freight · Clearance')
  await expect(page.locator('.chapter-results')).not.toContainText('$0')
})

test('open Classic crossings allow out-of-order challenges without an early campaign finish', async ({
  page,
}) => {
  const last = campaign.length - 1
  await page.evaluate(
    ({ design, index }) => {
      const g = window.riverbeam
      g.ui.action('sandbox')
      g.ui.action('level:' + index)
      g.library.win(g.level, design, 'campaign', 0.5, 1600, 0)
      g.home()
    },
    { design: reference(last).d, index: last },
  )
  await enable(page)
  await click(page, 'campaign')
  await click(page, 'chapter:' + (chapters.length - 1))
  await expect(page.locator('.level-grid .passed')).toHaveCount(1)
  await expect(page.locator('.level-card').last()).toContainText('Classic')
  await click(page, 'level:' + last)
  await draft(page, last, 'clearance')
  await quick(page)
  await expect(page.locator('.won [data-action="next"]')).toHaveText('Campaign map')
  await click(page, 'next')
  await expect(page.locator('.level-intro')).toContainText('1 / ' + campaign.length + ' complete')
  await expect(page.locator('.finish')).toHaveCount(0)
})
