import { test } from 'node:test'
import assert from 'node:assert/strict'
import { upperRoad } from '../src/core/alignment'
import { exportLevel, inspect, readLevel, useTemplate } from '../src/core/author'
import { campaign } from '../src/core/levels'
import { bill } from '../src/core/model'
import { rockArch } from '../src/core/site'
import { Simulation } from '../src/physics/simulation'
import { reference } from './fixtures'

const site = (id: string) => reference(campaign.findIndex((l) => l.id === id))

test('Inverted hangs entirely from the roof, including in an exported remix', () => {
  const { l, d } = site('inverted')
  const map = readLevel(exportLevel(useTemplate(l)))
  assert.ok(rockArch(map))
  assert.ok(map.anchors.every((a) => a.y > 0 && a.x > 0 && a.x < l.span))
  assert.ok(d.nodes.every((n) => !n.fixed || n.y > 0))
  map.anchors.pop()
  assert.ok(!rockArch(map))
})

test('the Switchyard keeps both train approaches and checks the length of the upper siding', () => {
  const { l } = site('switchyard')
  const map = readLevel(exportLevel(useTemplate(l)))
  map.groups.reverse()
  const upper = upperRoad(map)!
  assert.ok(upper.rail)
  assert.equal(upper.y, 10)
  assert.deepEqual(inspect(map), { errors: [], warnings: [] })
  upper.high.points.at(-1)!.x = -10
  assert.ok(inspect(map).warnings.some((w) => w.includes('wagons still on the bridge')))
})

test('one Switchyard panel transfers the engine and serves both through trains', () => {
  const { l, d } = site('switchyard')
  const s = new Simulation(l, d, 'clearance')
  const panel = s.bridge.decks.find((f) => f.points.every((p) => p.x >= 40 && p.x <= 60))!
  assert.ok(panel.points.every((p) => p.y === 0))
  s.request()
  const phases = new Set<number>()
  while (!s.won && s.tick < 4200) {
    s.step()
    const c = s.traffic[0]
    if (!c || Math.abs(c.lead.center.x - 50) > 1) continue
    if (s.phase === 1) {
      if (!c.parked || c.floor < 4 || c.floor > 6) continue
      assert.equal(c.lead.deckContacts, 4)
    } else {
      assert.equal(c.bodies.length, 3)
      assert.ok(Math.abs(c.floor - (s.phase === 2 ? 10 : 0)) < 1)
    }
    assert.ok(panel.points.every((p) => Math.abs(p.y - c.floor) < 1))
    phases.add(s.phase)
  }
  assert.deepEqual([...phases], [1, 2, 4])
  assert.ok(s.won && !s.breaks && !s.collision)
  assert.equal(s.bridge.splits.length, 0)
})

test('The Foundry needs long girders and Citadel carries the main cables on built stone towers', () => {
  const foundry = site('foundry')
  assert.ok(bill(foundry.d).used.heavy! >= 40)
  const { l, d } = site('citadel')
  assert.ok(l.anchors.every((a) => a.y <= 0))
  assert.ok(bill(d).used.stone! >= 40)
  const tops = d.nodes.filter((n) => n.y === 30)
  assert.equal(tops.length, 4)
  for (const n of tops) {
    const edges = d.edges.filter((e) => e.a === n.id || e.b === n.id)
    assert.equal(edges.filter((e) => e.mat === 'main').length, 2)
    assert.ok(edges.some((e) => e.mat === 'stone'))
  }
  const s = new Simulation(l, d)
  s.request()
  while (s.tick < 750) s.step()
  assert.ok(Math.abs(s.traffic[0].lead.center.x - 100) < 10)
  assert.ok(tops.every((n) => s.bridge.nodes.get(n.id)!.y > 29))
  assert.ok(s.bridge.links.some((e) => e.kind === 'main' && e.stress > 0))
  assert.ok(s.bridge.links.some((e) => e.kind === 'stone' && e.stress < 0))
})
