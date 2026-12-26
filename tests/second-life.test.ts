import { test } from 'node:test'
import assert from 'node:assert/strict'
import { exportLevel, readLevel, useTemplate } from '../src/core/author'
import { copy, draw, erase, findNode, paste, toggleSplit } from '../src/core/build'
import { land } from '../src/core/site'
import { bill, materials, point, startingDesign, type Level } from '../src/core/model'
import { secondLife } from '../src/core/second-life'
import { Simulation } from '../src/physics/simulation'
import { Lens } from '../src/view/camera'
import { reference, rig } from './fixtures'

const [mill, , arch, extension, passage, finale] = secondLife

test('each repair starts with an independent, fully paid structure', () => {
  for (const l of secondLife) {
    const d = startingDesign(l)
    assert.deepEqual(d, l.original)
    assert.notEqual(d.edges[0], l.original!.edges[0])
    assert.ok(d.edges.length && d.edges.every((e) => e.origin))
    assert.equal(bill(d).cost, 0)
    for (const mat of materials) {
      const installed = d.edges.filter((e) => e.mat === mat && e.origin === 'salvage').length
      assert.equal(bill(d).used[mat] ?? 0, installed)
      assert.ok(installed <= (l.stock[mat] ?? 0))
    }
  }
})

test('repair briefings and tools leave all existing joints and ship lanes accessible', () => {
  const lens = new Lens()
  for (const [width, height] of [
    [1024, 640],
    [1280, 720],
    [1920, 900],
  ]) {
    lens.width = width
    lens.height = height
    for (const l of secondLife)
      for (const mode of [false, true]) {
        lens.go(lens.setup(l, 'build', mode))
        const points = [
          ...l.original!.nodes,
          ...l.groups.filter((g) => g.type === 'ship').map((g) => point(g.points[0].x, l.water - 6)),
        ]
        for (const n of points) {
          const p = lens.project(n)
          const top = l === extension && p.x < 200 ? 258 : 195
          assert.ok(p.visible && p.y > top && p.y < height - 130, l.name)
        }
      }
  }
})

test('protected joints, deck faces and main cables survive selection, split and free build tools', () => {
  const { b, pen } = rig(arch)
  const joint = findNode(b.value, point(30, 25, 5))!
  const rules = { allTools: true, freeBudget: true }
  for (const edit of [
    erase(arch, b.value, [joint.id], [], [b.value.decks[0].id], rules),
    toggleSplit(arch, b.value, joint.id, pen, rules),
  ]) {
    assert.match(edit.error, /Protected/)
    assert.equal(b.apply(edit), false)
    assert.deepEqual(b.value, arch.original)
    assert.equal(b.canUndo, false)
  }
  const twin = reference(63).d
  const front = extension.original!.decks[0]
  assert.match(erase(extension, twin, [], [], [front.id]).error, /Protected/)
  const back = twin.decks.find((f) => f.id >= extension.original!.next)!
  const cut = erase(extension, twin, [], [], [back.id])
  assert.ok(cut.ok)
  assert.ok(cut.draft.decks.includes(twin.decks[0]))
  assert.equal(cut.used.iron, 5)
  const main = finale.original!.edges.find((e) => e.mat === 'main')!
  assert.match(erase(finale, finale.original!, [], [main.id]).error, /Protected/)
})

test('copying a paid panel into a gap uses new stock and costs the normal price', () => {
  const d = startingDesign(arch)
  const clip = copy(d, d.decks[0].corners, 5)!
  const edit = paste(arch, d, clip, point(40, 0, 5), false)
  assert.ok(edit.ok, edit.error)
  assert.ok(edit.price > 0)
  assert.equal(edit.used.iron, 2)
  assert.ok(edit.added.every((e) => !e.origin))
})

test('recovering iron returns stock only, reinstalling it costs money and both steps undo', () => {
  const { b, pen, remove, line } = rig(passage)
  const start = findNode(b.value, point(55, -10, 5))!
  const blocked = draw(passage, b.value, start.id, point(70, 0, 5), pen)
  assert.match(blocked.error, /Iron limit/)
  remove(70, -10)
  const cleared = b.value
  assert.deepEqual(bill(cleared), { cost: 0, used: {} })
  line(55, -10, 70, 0)
  assert.ok(bill(b.value).cost > 0)
  b.undo()
  assert.equal(b.value, cleared)
  b.undo()
  assert.deepEqual(b.value, passage.original)
  b.redo()
  b.commit(startingDesign(passage))
  assert.equal(bill(b.value).used.iron, passage.stock.iron)
  b.undo()
  assert.equal(b.value, cleared)
})

test('repair templates fund a clean rebuild and imports cannot supply arbitrary paid parts', () => {
  for (const l of secondLife) {
    const remix = useTemplate(l)
    const full = bill({ ...l.original!, edges: l.original!.edges.map(({ origin, ...e }) => e) })
    assert.equal(remix.original, undefined)
    assert.ok(remix.budget >= l.budget + full.cost)
    for (const m of materials) assert.ok((remix.stock[m] ?? 0) >= (full.used[m] ?? 0))
    assert.equal(readLevel(exportLevel(l)).original, undefined)
    assert.throws(() => readLevel(JSON.stringify({ format: 'riverbeam-1', level: l })))
  }
})

function testOriginal(l: Level, mode: 'classic' | 'clearance' = 'clearance') {
  const s = new Simulation(l, startingDesign(l), mode)
  s.request()
  while (!s.won && !s.collision && !s.stalled && s.tick < 4000) s.step()
  return s
}
test('none of the inherited bridges can complete the scheduled crossing without repairs', () => {
  for (const l of secondLife)
    for (const mode of ['classic', 'clearance'] as const) {
      const s = testOriginal(l, mode)
      assert.ok(!s.won && (s.collision || s.stalled), l.name)
    }
})
test('the mill truss still carries a truck but breaks under freight before the two-stroke repair', () => {
  assert.ok(testOriginal({ ...mill, groups: [land('truck', -45, 185)] }).won)
  const heavy = testOriginal(mill)
  assert.equal(heavy.firstBreak?.phase, 1)
  assert.equal(heavy.firstBreak?.link?.kind, 'iron')
  assert.equal(reference(60).strokes.length, 2)
})
test('the old road at New Passage survives traffic but blocks the ship', () => {
  const old = testOriginal(passage)
  assert.equal(old.collision?.phase, 3)
  assert.ok(!old.firstBreak)
})
