import { test } from 'node:test'
import assert from 'node:assert/strict'
import { defaultPen, draw } from '../src/core/build'
import { newLevel } from '../src/core/author'
import { campaign } from '../src/core/levels'
import { byId, emptyDesign, materials, point, unlimited } from '../src/core/model'
import { SegmentQuery } from '../src/core/segment'
import { baseLevel, land } from '../src/core/site'
import { ClearancePlan } from '../src/game/clearance'
import { diagnose } from '../src/game/diagnosis'
import { MemberContacts } from '../src/physics/clearance'
import { Link, Particle, Structure } from '../src/physics/network'
import { Simulation } from '../src/physics/simulation'
import { Convoy } from '../src/physics/vehicles'
import { Lens } from '../src/view/camera'
import { reference, rig } from './fixtures'

const site = (id: string) => reference(campaign.findIndex((l) => l.id === id))

test('stone uses the seventh slot, builds two solid ribs and respects length and stock', () => {
  assert.equal(materials[6], 'stone')
  assert.equal(newLevel().stock.stone, unlimited)
  const l = baseLevel(60)
  const pen = defaultPen(l)
  pen.mat = 'stone'
  pen.thin = true
  pen.road = 'on'
  const d = emptyDesign(l)
  const stroke = (len: number, allTools = false) => draw(l, d, 1, point(len, 0, 5), pen, { allTools })
  assert.ok(!stroke(20).ok)
  assert.ok(stroke(20, true).ok)
  l.stock.stone = 1
  assert.ok(!stroke(20).ok)
  l.stock.stone = 2
  assert.ok(!stroke(22.5).ok)
  const edit = stroke(20)
  assert.ok(edit.ok)
  assert.equal(edit.price, 120)
  assert.deepEqual(edit.used, { stone: 2 })
  assert.equal(edit.draft.decks.length, 0)
  assert.ok(edit.added.every((e) => !e.deck && !e.thin))
})

test('unloaded stone transmits no tension or shear, can reseat and can crush', () => {
  const a = new Particle(point(0), 100)
  const b = new Particle(point(10), 300)
  const k = new Link(a, b, 'stone')
  b.set(10.03, 0.2, 0)
  k.correct()
  assert.equal(a.v.lengthSq() + b.v.lengthSq(), 0)
  assert.ok(!k.check(1, 0))
  assert.equal(k.stress, 0)
  b.set(9.98, 0.1, 0)
  k.correct()
  assert.ok(b.v.x > 0 && b.v.y < 0)
  assert.ok(a.v.clone().multiplyScalar(a.mass).addScaledVector(b.v, b.mass).length() < 1e-10)
  assert.ok(!k.check(2, 0))
  assert.ok(k.peak < 0 && k.peakTick === 2)
  b.set(9.9, 0, 0)
  assert.ok(k.check(3, 0))
  assert.equal(k.stress, -1)
})

test('hanging stone separates under gravity and identifies the open joint in repair and replay', () => {
  const { l } = site('roman')
  const pen = defaultPen(l)
  pen.mat = 'stone'
  const e = draw(l, emptyDesign(l), 1, point(5, -10, 5), pen)
  assert.ok(e.ok)
  const s = new Simulation(l, e.draft)
  while (!s.firstBreak && s.tick < 50) s.step()
  assert.equal(s.breaks, 2)
  const damage = diagnose(e.draft, s.firstBreak)
  assert.equal(damage?.load, 'open joint')
  assert.equal(damage?.part, 'Stone')
  assert.equal(s.bridge.peak, 0)
  const fall = s.firstBreak?.link?.stoneBreak
  assert.ok(fall && fall.velocity.y < 0 && fall.b.y < -10)
  const replay = s.replay(s.tick)
  assert.deepEqual(diagnose(e.draft, replay.firstBreak), damage)
  assert.deepEqual(replay.firstBreak?.link?.stoneBreak, fall)
})

test('the full width of a stone crosspiece counts in the clearance guide and live impact', () => {
  const l = baseLevel(40)
  l.groups = [land('sport', 0, 60)]
  const d = emptyDesign(l)
  const path = new ClearancePlan(l).paths[0]
  const edge = { id: 101, mat: 'stone' as const, a: 1, b: 2 }
  const a = point(0, path.profile.top + 1.05, -5)
  const b = point(0, a.y, 5)
  assert.equal(path.conflict(edge, a, b, new SegmentQuery())?.edge, edge)
  assert.equal(path.conflict({ ...edge, mat: 'iron' }, a, b, new SegmentQuery()), undefined)
  const structure = new Structure(d)
  const link = structure.add(
    new Link(new Particle(a, 100, true), new Particle(b, 100, true), 'stone', false, 101),
  )
  const car = new Convoy(l.groups[0])
  assert.equal(new MemberContacts().resolve(car.bodies, structure)?.link, link)
})

test('the stone buttress and the horizontal cable tie both arrest outward thrust', () => {
  for (const id of ['buttress', 'bowstring']) {
    const { l, d } = site(id)
    const nodes = byId(d.nodes)
    const restraint = d.edges.filter((e) => {
      const a = nodes.get(e.a)!,
        b = nodes.get(e.b)!
      return id === 'bowstring'
        ? e.mat === 'cable' && a.y === b.y
        : e.mat === 'stone' && Math.min(a.x, b.x) === 5
    })
    assert.equal(restraint.length, 2)
    const cut = new Simulation(l, { ...d, edges: d.edges.filter((e) => !restraint.includes(e)) })
    while (!cut.firstBreak && cut.tick < 200) cut.step()
    assert.ok(cut.firstBreak, l.name)
    const bridge = new Simulation(l, d)
    for (let i = 0; i < 200; i++) bridge.step()
    assert.ok(!bridge.firstBreak)
    const supports = bridge.bridge.links.filter((k) => restraint.some((e) => k.edge === e.id))
    assert.ok(supports.length && supports.every((k) => (id === 'bowstring' ? k.peak > 0 : k.peak < 0)))
  }
})

test('the ship in Bowstring needs the space taken up by a shallow arch under the track', () => {
  const { l } = site('bowstring')
  const { pen, line, b } = rig(l)
  let last = 0
  for (const x of [20, 35, 50, 65, 80, 100]) {
    line(last, 0, x, 0)
    last = x
  }
  pen.mat = 'stone'
  for (const [x, m] of [
    [20, 35],
    [80, 65],
  ]) {
    line(x, -10, x, 0)
    line(x, -10, m, -5)
    line(m, -5, 50, 0)
    line(m, -5, m, 0)
  }
  const s = new Simulation(l, b.value, 'clearance')
  s.request()
  while (!s.collision && s.tick < 500) s.step()
  assert.ok(s.collision && !s.collision.vehicle)
  assert.equal(s.collision.link.kind, 'stone')
  assert.equal(s.won, 0)
})

test('the stone bridges fit between the toolbars, including the raised bowstring and both tiers', () => {
  const lens = new Lens()
  for (const [width, height] of [
    [1024, 640],
    [1280, 720],
    [1920, 800],
  ]) {
    lens.width = width
    lens.height = height
    for (const l of campaign.filter((l) => l.stock.stone))
      for (const mode of [false, true]) {
        lens.go(lens.setup(l, 'build', mode))
        for (const n of site(l.id).d.nodes) {
          const p = lens.project(n)
          assert.ok(p.visible && p.y > 80 && p.y < height - 130, l.name)
        }
      }
  }
})
