import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Vector3 } from 'three'
import { upperRoad } from '../src/core/alignment'
import { exportLevel, inspect, readLevel, useTemplate } from '../src/core/author'
import { campaign } from '../src/core/levels'
import { emptyDesign } from '../src/core/model'
import { ClearancePlan } from '../src/game/clearance'
import { trackCenter } from '../src/game/tracks'
import { intersect } from '../src/physics/contacts'
import { Simulation } from '../src/physics/simulation'
import { Lens } from '../src/view/camera'
import { reference } from './fixtures'

const site = (id: string) => reference(campaign.findIndex((l) => l.id === id))

test('Trade Winds leaves room for the lower truss above the toolbar', () => {
  const { l, d } = site('tradewinds')
  const lens = new Lens()
  for (const [width, height] of [
    [1024, 640],
    [1366, 768],
    [1920, 800],
  ]) {
    lens.width = width
    lens.height = height
    for (const clearance of [false, true]) {
      lens.go(lens.setup(l, 'build', clearance))
      for (const n of d.nodes) {
        const p = lens.project(n)
        assert.ok(p.visible && p.y < height - 130, JSON.stringify({ width, height, clearance, n }))
      }
    }
  }
})

test('an elevated end support keeps Both available on Trade Winds, Double Decker uses one drawing plane', () => {
  const { l: twin } = site('tradewinds')
  assert.equal(trackCenter(twin), 0)
  assert.equal(trackCenter(site('doubledecker').l), undefined)
  assert.deepEqual(
    campaign.filter(upperRoad).map((l) => l.id),
    ['doubledecker', 'switchyard'],
  )
  const { l } = site('doubledecker')
  for (const map of [useTemplate(l), readLevel(exportLevel(l))]) {
    map.groups.reverse()
    assert.equal(upperRoad(map)?.y, 15)
    assert.deepEqual(inspect(map), { errors: [], warnings: [] })
    map.anchors.pop()
    assert.equal(upperRoad(map), undefined)
    assert.ok(inspect(map).warnings.some((w) => w.includes('away from the ground')))
  }
})

test('fixed approach surfaces end at both banks and leave the full gap to the builder', () => {
  const { l } = site('doubledecker')
  const s = new Simulation(l, emptyDesign(l))
  assert.equal(s.bridge.decks.length, 0)
  const surfaces = s.bridge.drivingSurfaces
  const down = new Vector3(0, -2, 0)
  const n = new Vector3()
  const supported = (x: number, z = 0) =>
    surfaces.some((face) => intersect(face, new Vector3(x, 16, z), down, n) < 1)
  for (const x of [-55, -0.01, 100.01, 165]) {
    assert.ok(supported(x, -4.9) && supported(x, 4.9))
    assert.ok(!supported(x, 5.01))
  }
  for (const x of [0.01, 50, 99.99]) assert.ok(!supported(x))
  s.request()
  while (s.tick < 600) s.step()
  assert.equal(s.traffic.length, 2)
  assert.ok(s.traffic.every((c) => c.floor < -5))
})

test('the truck must reach the upper exit even when the rails reach the same X and Z', () => {
  const { l, d } = site('doubledecker')
  const s = new Simulation(l, d)
  s.advance()
  const truck = s.traffic[1]
  truck.index = 1
  const offset = new Vector3().subVectors(truck.targets[1], truck.targets[0])
  offset.y = -15
  for (const p of truck.particles) p.add(offset)
  truck.lead.frame()
  truck.respond(l, s.bridge)
  assert.equal(truck.remaining, 0)
  assert.equal(truck.finished, false)
  for (const p of truck.particles) p.y += 15
  truck.lead.frame()
  truck.respond(l, s.bridge)
  assert.equal(truck.finished, true)
})

test('one continuous truss carries both vehicles at midspan and preserves the meeting in replay', () => {
  const { l, d } = site('doubledecker')
  const plan = new ClearancePlan(l)
  assert.deepEqual(
    plan.paths.map((p) => p.origin.y),
    [0, 15],
  )
  const s = new Simulation(l, d, 'clearance')
  s.request()
  while (s.tick < 800) {
    s.step()
    if (s.traffic.length && s.traffic[0].lead.center.x >= s.traffic[1].lead.center.x) break
  }
  assert.ok(s.tick < 800 && !s.collision && !s.breaks)
  const replay = s.replay(s.tick)
  for (const [i, c] of s.traffic.entries()) {
    assert.ok(Math.abs(c.lead.center.x - 50) < 2)
    assert.ok(Math.abs(c.floor - i * 15) < 0.6)
    assert.equal(c.lead.deckContacts, 4)
    assert.ok(replay.traffic[i].lead.center.equals(c.lead.center))
  }
  const disconnected = new Simulation(l, { ...d, edges: d.edges.filter((e) => e.deck) })
  while (!disconnected.firstBreak && disconnected.tick < 250) disconnected.step()
  assert.ok(disconnected.firstBreak || disconnected.bridge.particles.some((p) => p.y < -5))
})
