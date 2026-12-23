import { assignKey, defaultKeys, restoreKeys } from '../src/game/keys'
import { Blueprint } from '../src/game/blueprint'
import { diagnose, splitPreview } from '../src/game/diagnosis'
import { Simulation } from '../src/physics/simulation'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Vector3 } from 'three'
import {
  newLevel,
  readLevel,
  exportLevel,
  resizeLevel,
  inspect,
  addRoute,
  removeRoute,
  setAnchors,
  Workshop,
} from '../src/core/author'
import { campaign } from '../src/core/levels'
import { point } from '../src/core/model'
import { elevation, sculpt, terrainHit } from '../src/core/terrain'
import { Library } from '../src/game/storage'
import { Lens } from '../src/view/camera'
import { reference } from './fixtures'

test('upgrading a shortcut profile preserves the tool previously assigned to N', () => {
  const old = restoreKeys({ copy: 'n', fine: 'c' })
  assert.equal(old.copy, 'n')
  assert.equal(old.fine, 'c')
  assert.equal(old.tracks, 'g')
  assert.deepEqual(restoreKeys(old), old)
  // Simulation controls can share keys with build tools.
  assert.equal(restoreKeys({ speed: 'n' }).tracks, 'n')
  assert.equal(restoreKeys({ tracks: 'y' }).tracks, 'y')
})

test('all campaign-like level files round trip with distinct identities', () => {
  for (const l of campaign) {
    const imported = readLevel(exportLevel(l))
    assert.ok(imported.id.startsWith('local-'))
    assert.deepEqual(inspect(imported).errors, [])
    assert.deepEqual(imported.groups, l.groups)
    assert.deepEqual(imported.anchors, l.anchors)
  }
  assert.throws(() => readLevel('not json'))
  assert.throws(() =>
    readLevel(exportLevel({ ...campaign[0], phases: [{ type: 'traffic', groups: [2] }] })),
  )
  assert.throws(() => readLevel(exportLevel({ ...campaign[0], anchors: [point(NaN)] })))
  assert.throws(() => readLevel(exportLevel({ ...campaign[0], budget: -15 })))
})
test('level changes are reversible transactions and phase references are remapped', () => {
  const w = new Workshop(newLevel())
  const original = w.value
  w.update((l) => resizeLevel(l, 115))
  assert.equal(w.value.anchors[2].x, 115)
  w.update((l) => setAnchors(l, point(10, -10, 5), true, false))
  assert.equal(w.value.anchors.length, 6)
  w.update((l) => addRoute(l))
  w.update((l) => removeRoute(l, 0))
  assert.deepEqual(w.value.phases, [{ type: 'traffic', groups: [0] }])
  assert.equal(w.value.groups[0].type, 'train')
  for (let i = 0; i < 4; i++) w.undo()
  assert.equal(w.value, original)
  w.redo()
  assert.equal(w.value.span, 115)
  w.update((l) => l.groups[0].points.pop())
  assert.ok(inspect(w.value).errors.length > 0)
  assert.ok(!w.canRedo)
})
test('the terrain brush and ray test share a triangulation', () => {
  const l = newLevel()
  sculpt(l, point(-10), 'raise', 10, 0, 10)
  assert.equal(elevation(l, -10, 0), 10)
  assert.equal(elevation(l, -5, 0), 5)
  assert.equal(elevation(l, -7.5, 0), 7.5)
  const n = new Vector3()
  const t = terrainHit(l, point(-7.5, 20, 0), point(0, -25, 0), n)
  assert.equal(t, 0.5)
  assert.ok(n.y > 0)
  sculpt(l, point(-10), 'reset', 10, 0, 1)
  assert.equal(elevation(l, -10, 0), 0)
})
test('personal records survive edits and are separate from practice', () => {
  const l = campaign[0],
    a = reference(0).d,
    b = reference(0, 'fan').d
  const lib = new Library()
  assert.ok(!lib.win(l, a, 'sandbox', 0.4, 650))
  assert.ok(!lib.unlocked(1))
  assert.ok(lib.win(l, b, 'campaign', 0.3, 630))
  assert.ok(lib.unlocked(1))
  assert.ok(!lib.win(l, a, 'campaign', 0.5, 635))
  lib.record(l, 'campaign').draft = a
  assert.equal(lib.record(l, 'campaign').best?.cost, 1859)
  assert.equal(lib.draft(l, 'campaign'), a)
  assert.equal(lib.draft(l, 'sandbox').edges.length, 0)
})
test('clearance starts from a copy, with separate records, bookmarks, tutorial and sandbox limits', () => {
  const lib = new Library()
  const l = campaign[0]
  const { d } = reference(0, 'fan')
  const second = reference(1)
  const classic = lib.record(l, 'campaign')
  assert.equal(lib.bookmark('classic'), undefined)
  classic.draft = d
  assert.equal(lib.bookmark('classic'), 0)
  assert.equal(lib.bookmark('clearance'), undefined)
  classic.variants = [{ name: 'Upper truss', design: d }]
  lib.record(l, 'sandbox').draft = d
  lib.record(l, 'sandbox').rules = { freeBudget: true }
  lib.win(l, d, 'campaign', 0.4, 540, 0)
  lib.last = 1
  assert.equal(lib.ruleset, 'classic')
  assert.equal(classic.best?.solver, 1)
  const snapshot = JSON.stringify(lib.data.records)
  lib.ruleset = 'clearance'
  assert.equal(lib.last, 0)
  assert.equal(lib.count, 1)
  assert.equal(lib.completed(0, 'clearance'), false)
  assert.equal(lib.unlocked(1), true)
  assert.equal(lib.unlocked(2), false)
  const copy = lib.draft(l, 'campaign')
  assert.deepEqual(copy, d)
  assert.notEqual(copy.nodes, d.nodes)
  assert.equal(lib.record(l, 'campaign').variants, undefined)
  assert.notEqual(lib.draft(l, 'sandbox'), d)
  lib.record(l, 'sandbox').rules!.freeBudget = false
  assert.equal(lib.alternate(l, 'sandbox')?.rules?.freeBudget, true)
  const repaired = reference(0, 'clearance').d
  lib.record(l, 'campaign').draft = repaired
  assert.equal(lib.draft(l, 'campaign'), repaired)
  lib.win(l, repaired, 'campaign', 0.41, 535, 0)
  lib.win(second.l, second.d, 'campaign', 0.63, 675, 100)
  assert.equal(lib.record(l, 'campaign').best?.solver, 2)
  assert.equal(lib.unlocked(2), true)
  lib.last = 2
  lib.tutorial = true
  assert.equal(lib.count, 2)
  const reloaded = new Library()
  reloaded.data = JSON.parse(JSON.stringify(lib.data))
  assert.equal(reloaded.ruleset, 'classic')
  assert.equal(reloaded.bookmark('clearance'), 2)
  assert.equal(reloaded.count, 2)
  assert.equal(reloaded.last, 1)
  assert.equal(reloaded.tutorial, false)
  assert.equal(reloaded.unlocked(2), true)
  assert.equal(reloaded.completed(1, 'classic'), false)
  for (const [k, v] of Object.entries(JSON.parse(snapshot))) assert.deepEqual(reloaded.data.records[k], v)
  reloaded.ruleset = 'clearance'
  assert.equal(reloaded.count, 2)
  assert.equal(reloaded.last, 2)
  assert.equal(reloaded.tutorial, true)
  assert.deepEqual(reloaded.draft(l, 'campaign'), repaired)
})
test('campaign wins unlock both modes and only the draft crosses over on first visit', () => {
  const lib = new Library()
  lib.ruleset = 'clearance'
  const { l, d } = reference(0, 'clearance')
  lib.record(l, 'campaign').draft = d
  lib.win(l, d, 'campaign', 0.6, 600)
  lib.ruleset = 'classic'
  assert.ok(lib.unlocked(1))
  assert.ok(!lib.unlocked(2))
  const classic = lib.draft(l, 'campaign')
  assert.deepEqual(classic, d)
  assert.notEqual(classic.nodes, d.nodes)
  assert.equal(lib.record(l, 'campaign').best, undefined)
  lib.win(l, classic, 'campaign', 0.4, 600)
  assert.equal(lib.count, 1)
  assert.equal(lib.alternate(l, 'campaign')?.best?.solver, 2)
})

test('custom revisions carry both drafts but verify, branch and delete in the correct namespace', () => {
  const lib = new Library(),
    l = newLevel(30)
  const w = new Workshop(l)
  const classic = reference(0).d,
    other = reference(0, 'clearance').d
  lib.store(l)
  lib.record(l, 'custom').draft = classic
  lib.ruleset = 'clearance'
  lib.record(l, 'custom').draft = other
  lib.win(l, other, 'custom', 0.45, 535, 0)
  assert.ok(lib.verified(l))
  lib.ruleset = 'classic'
  assert.ok(!lib.verified(l))
  w.update((draft) => (draft.wind = 15))
  lib.store(w.value)
  assert.equal(lib.draft(w.value, 'custom'), classic)
  lib.ruleset = 'clearance'
  assert.ok(!lib.verified(w.value))
  assert.equal(lib.draft(w.value, 'custom'), other)
  lib.record({ ...l, version: 80 }, 'custom')
  assert.equal(lib.nextVersion(l), 81)
  lib.remove(l)
  assert.equal(lib.levels.length, 0)
  assert.equal(Object.keys(lib.data.records).length, 0)
})
test('long picking rays traverse multiple grid diagonals in either direction', () => {
  const l = newLevel()
  for (const sign of [-1, 1]) {
    const n = new Vector3()
    const t = terrainHit(l, point(-400, 900, 600 * sign), point(100, -1000, -800 * sign), n)
    assert.ok(Math.abs(t - 0.9) < 1e-8)
    assert.equal(n.y, 1)
  }
})
test('an offset lane and its anchors fit the drafting and test cameras at custom depths', () => {
  const l = newLevel()
  for (const a of l.anchors) a.z += 415
  l.anchors.push(point(-40, 35, 420), point(80, 35, 420))
  const lens = new Lens()
  lens.width = 1280
  lens.height = 720
  for (const mode of ['build', 'test'] as const) {
    lens.go(lens.setup(l, mode))
    for (const a of l.anchors) {
      const p = lens.project(a)
      assert.ok(p.visible && p.x > 0 && p.x < lens.width && p.y > 0 && p.y < lens.height)
      assert.ok(lens.plane(p.x, p.y, a.z).distanceTo(a) < 1e-5)
    }
  }
  lens.go(lens.setup(l, 'build'))
  lens.zoom(-3)
  assert.ok(lens.project(point(30, 0, 500)).visible)
})
test('screen picking inverts side and orbit projection and zoom keeps the cursor fixed', () => {
  const l = new Lens()
  l.width = 1280
  l.height = 800
  for (const mode of ['test', 'build'] as const) {
    l.go(l.setup(campaign[0], mode))
    const pt = point(12.5, 10, 5),
      pixel = l.project(pt)
    assert.ok(l.plane(pixel.x, pixel.y, pt.z).distanceTo(pt) < 0.00001)
    if (mode === 'build') {
      l.zoom(-0.25, pixel.x, pixel.y)
      assert.ok(l.plane(pixel.x, pixel.y, pt.z).distanceTo(pt) < 0.00001)
    }
  }
})

test('a broken internal deck diagonal maps to both paid edges in the intact drawing', () => {
  const { d, l } = reference(0, 'bare')
  const s = new Simulation(l, d)
  const link = s.bridge.links.find((k) => !k.edge && k.faces.length === 1)!
  link.stress = -1
  const damage = diagnose(d, { tick: 9, phase: 0, kind: 'break', link })
  assert.equal(damage?.load, 'compression')
  assert.equal(damage?.part, 'Road deck')
  assert.equal(damage?.edges.length, 2)
  assert.ok(damage?.edges.every((e) => d.edges.includes(e) && e.deck))
})

test('the split preview matches the connections on each wing of the physical bridge', () => {
  const { l, d } = reference(3)
  const bridge = new Simulation(l, d).bridge
  bridge.split()
  for (const pair of bridge.splits) {
    const joint = d.nodes.find((n) => n.id === pair.left.node)!
    const preview = splitPreview(d, joint)
    for (const side of ['left', 'right'] as const) {
      const actual = bridge.links
        .filter((k) => k.edge && (k.a === pair[side] || k.b === pair[side]))
        .map((k) => k.edge)
      assert.deepEqual(
        preview[side].map((e) => e.id),
        actual,
      )
    }
  }
})

test('personal-best playback repeats the original dispatch boundary without replacing a newer draft', () => {
  const { d, l } = reference(0)
  const s = new Simulation(l, d)
  for (let i = 0; i < 100; i++) s.step()
  s.request()
  while (!s.won && s.tick < 700) s.step()
  const lib = new Library()
  assert.ok(lib.win(l, d, 'campaign', s.bridge.peak, s.won, s.requestTick))
  const record = lib.record(l, 'campaign')
  record.draft = reference(0, 'bare').d
  const best = record.best!
  const repeat = new Simulation(l, best.design)
  repeat.requestTick = best.requestTick!
  while (!repeat.won && repeat.tick < 700) repeat.step()
  assert.equal(repeat.won, 635)
  assert.equal(repeat.bridge.peak, best.peak)
  assert.notDeepEqual(record.draft, repeat.design)
})
test('a single cross-plane member retains its first end and perspective zoom retains the picked joint', () => {
  const b = new Blueprint(campaign[0], new Library().draft(campaign[0], 'campaign'))
  const lens = new Lens()
  lens.width = 1536
  lens.height = 800
  lens.go(lens.setup(campaign[0], 'test'))
  b.pen.mirror = false
  b.move(lens.project(point(0, 0, 5)), lens)
  assert.equal(b.select(false), '')
  b.planes(-5, -5)
  assert.equal(b.start?.z, 5)
  const target = point(10, 0, -5),
    mouse = lens.project(target)
  lens.zoom(-0.25, mouse.x, mouse.y, lens.plane(mouse.x, mouse.y, -5))
  assert.ok(lens.plane(mouse.x, mouse.y, -5).distanceTo(target) < 1e-6)
  b.move(mouse, lens)
  assert.equal(b.select(false), '')
  assert.equal(b.value.decks.length, 0)
  assert.equal(b.value.edges.length, 1)
  assert.equal(b.value.nodes.at(-1)?.z, -5)
})

test('key conflicts are scoped and impossible exchanges are rejected unchanged', () => {
  const keys = defaultKeys()
  assert.equal(assignKey(keys, 'fine', 'j'), '')
  assert.equal(keys.fine, 'j')
  assert.equal(keys.split, 'g')
  assert.equal(assignKey(keys, 'slow', 'j'), '')
  assert.ok(assignKey(keys, 'test', 'j'))
  assert.equal(keys.test, 't')
  assert.ok(assignKey(keys, 'left', 'ArrowLeft'))
  assert.equal(keys.left, 'a')
})

test('editor revisions preserve cosmetic edits, carry legal drafts and never reuse a verified branch', () => {
  const { d } = reference(0)
  const l = newLevel(30),
    w = new Workshop(l),
    lib = new Library()
  lib.store(l)
  lib.record(l, 'custom').draft = d
  lib.win(l, d, 'custom', 0.51, 640, 100)
  w.update((draft) => {
    draft.name = 'Rose bridge'
    draft.decor.push({ x: 1, y: 0, z: 30, kind: 'Pine', size: 1, angle: 0 })
  })
  lib.store(w.value)
  assert.ok(lib.verified(w.value))
  w.update((draft) => (draft.wind = 15))
  lib.store(w.value)
  assert.ok(!lib.verified(w.value))
  assert.equal(lib.draft(w.value, 'custom'), d)
  const changed = w.value.version
  lib.win(w.value, d, 'custom', 0.51, 640, 100)
  w.undo()
  lib.store(w.value)
  const again = new Workshop(w.value, lib.nextVersion(w.value))
  again.update((draft) => (draft.budget = 100))
  lib.store(again.value)
  assert.ok(again.value.version > changed)
  assert.equal(lib.draft(again.value, 'custom').edges.length, 0)
  assert.ok(!lib.verified(again.value))
})

test('route framing shows every campaign waypoint clear of the tool panel', () => {
  for (const size of [
    [1024, 720],
    [1280, 720],
    [1920, 1080],
  ]) {
    const lens = new Lens()
    ;[lens.width, lens.height] = size
    lens.offset = 346 / lens.width
    for (const l of campaign) {
      lens.go(lens.editorView(l, 'vehicles'))
      for (const p of l.groups.flatMap((g) => g.points)) {
        const pixel = lens.project(p)
        assert.ok(
          pixel.visible &&
            pixel.x > 346 &&
            pixel.x < lens.width - 64 &&
            pixel.y > 75 &&
            pixel.y < lens.height - 44,
          JSON.stringify({ l: l.name, size, pixel }),
        )
      }
    }
  }
})
