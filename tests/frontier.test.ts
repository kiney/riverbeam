import { test } from 'node:test'
import assert from 'node:assert/strict'
import { departure, followsRoad, roadGuides } from '../src/core/alignment'
import { exportLevel, inspect, readLevel, setBank, Workshop } from '../src/core/author'
import { campaign, traffic } from '../src/core/levels'
import { point } from '../src/core/model'
import { elevation } from '../src/core/terrain'
import { ClearancePlan } from '../src/game/clearance'
import { Simulation } from '../src/physics/simulation'
import { reference } from './fixtures'

const site = (id: string) =>
  reference(
    campaign.findIndex((l) => l.id === id),
    'clearance',
  )

test('graded roads follow their route in both directions and on both tracks', () => {
  const { l, d } = site('incline')
  assert.equal(d.decks.length, 8)
  for (const z of [0, 10]) {
    const mid = point(20, 2.5, z)
    assert.ok(followsRoad(l, point(0, 0, z), mid))
    assert.ok(followsRoad(l, point(40, 5, z), mid))
    assert.ok(!followsRoad(l, mid, point(40, 0, z)))
  }
  assert.equal(elevation(l, -1, 5), 0)
  assert.equal(elevation(l, l.span + 1, -5), 10)
  const { l: lift } = site('skyhook')
  const [approach, exit] = roadGuides(lift)
  assert.equal(approach.b.y, 0)
  assert.equal(exit.a.y, 10)
  assert.deepEqual(exit.a, departure(lift.groups[0].points[1]))
  assert.ok(!followsRoad(lift, point(0, 0, 5), point(20, 10, 5)))
})

test('the original van rides the deck, replays in mid-air and leaves only after landing', () => {
  const { l, d } = site('skyhook')
  const s = new Simulation(l, d, 'clearance')
  s.request()
  while (!s.lift && s.tick < 800) s.step()
  assert.ok(s.lift)
  const c = s.lift.convoy
  assert.ok(c.onPlatform(0))
  const van = c.lead
  while (c.floor < 5 && s.tick < 1000) s.step()
  assert.ok(c.parked && c.floor < 5.1)
  assert.equal(van.deckContacts, 4)
  const replay = s.replay(s.tick)
  assert.ok(replay.lift?.convoy.parked)
  assert.equal(replay.lift.convoy.floor, c.floor)
  while (s.lift && s.tick < 1300) s.step()
  assert.equal(c.lead, van)
  assert.ok(!c.parked && c.index === 2)
  assert.ok(Math.abs(c.floor - 10) < 0.2)
  assert.equal(van.deckContacts, 4)
  while (!s.won && s.tick < 1800) s.step()
  while (!replay.won && replay.tick < 1800) replay.step()
  assert.ok(s.won)
  assert.equal(replay.won, s.won)
  assert.deepEqual(replay.events, s.events)
})

test('a stationary deck, missed stop or short stroke cannot complete a vehicle lift', () => {
  for (const fault of ['stationary', 'entry', 'exit']) {
    const { l, d } = site('skyhook')
    const stop = l.groups[0].points[1]
    assert.ok(stop.event?.type === 'lift')
    if (fault === 'stationary')
      for (const e of d.edges) {
        if (e.mat === 'hydraulic') e.mat = 'steel'
      }
    if (fault === 'entry') stop.y = 5
    if (fault === 'exit') stop.event.to = 15
    const s = new Simulation(l, d)
    s.request()
    while (!s.won && !s.stalled && s.tick < 1600) s.step()
    assert.equal(s.won, 0, fault)
    assert.equal(
      s.events.some((e) => e.kind === 'board'),
      fault !== 'entry',
      fault,
    )
    assert.ok(!s.events.some((e) => e.kind === 'depart'), fault)
    if (fault !== 'entry') {
      assert.ok(s.stalled && s.lift)
      assert.equal(s.lift.powered, fault === 'exit')
    }
  }
})

test('clearance forecasts a beam across the lift shaft and detects it during the stroke', () => {
  const { l, d } = site('skyhook')
  const a = d.next++,
    b = d.next++,
    id = d.next++
  d.nodes.push({ id: a, fixed: true, ...point(10, 6, 5) }, { id: b, fixed: true, ...point(10, 6, -5) })
  d.edges.push({ id, mat: 'steel', a, b })
  const plan = new ClearancePlan(l)
  const hits = plan.inspect(d)
  assert.equal(hits.length, 1)
  assert.equal(hits[0].edge.id, id)
  assert.equal(hits[0].path.length, 0)
  const s = new Simulation(l, d, 'clearance')
  s.request()
  while (!s.blocked && s.tick < 1000) s.step()
  assert.ok(s.blocked && s.lift?.powered)
  assert.ok(s.lift.convoy.floor > 1 && s.lift.convoy.floor < 6)
  assert.equal(s.collision?.link.edge, id)
  assert.equal(s.collision?.vehicle, 'van')
  const repair = plan.observe(s)!
  assert.equal(repair.risks[repair.index].path.liftHeight, 10)
  for (let i = 0; i < 600; i++) s.step()
  assert.equal(s.won, 0)
  assert.ok(!s.events.some((e) => e.kind === 'depart'))
})

test('the return trip closes the split before the truck leaves the lift', () => {
  const { l, d } = site('nightshift')
  const s = new Simulation(l, d, 'clearance')
  s.request()
  while (!s.won && s.tick < 4000) s.step()
  assert.ok(s.won)
  assert.deepEqual(
    s.events
      .filter((e) => ['board', 'depart', 'split', 'lock'].includes(e.kind))
      .map((e) => [e.phase, e.kind]),
    [
      [1, 'board'],
      [1, 'split'],
      [1, 'depart'],
      [2, 'board'],
      [2, 'lock'],
      [2, 'depart'],
    ],
  )
  assert.equal(s.bridge.splits.length, 0)
})

test('faults fire under the passing engines in both directions', () => {
  const { l, d } = site('epicenter')
  const s = new Simulation(l, d)
  s.request()
  const strengths: number[] = []
  while (!s.won && s.tick < 2000) {
    s.step()
    if (s.quake?.start === s.tick) {
      assert.equal(s.current?.type, 'traffic')
      const c = s.traffic[0]
      assert.ok(Math.abs(c.lead.center.x - 30) < 1)
      assert.ok(c.lead.deckContacts > 0)
      strengths.push(s.quake.strength)
    }
  }
  assert.deepEqual(strengths, [2, 3])
  assert.ok(s.won)
})

test('both trains occupy Long Haul together and keep their wagons and separation', () => {
  const { l, d } = site('longhaul')
  const s = new Simulation(l, d, 'clearance')
  s.request()
  let overlap = 0
  while (!s.won && s.tick < 2800) {
    s.step()
    const [first, second] = s.traffic
    if (!second) continue
    const tail = first.bodies.at(-1)!
    assert.ok(tail.center.x - second.lead.center.x > (tail.specs.length + second.lead.specs.length) / 2)
    if (tail.center.x < l.span && second.lead.center.x > 0) overlap++
  }
  assert.ok(s.won && overlap > 500)
  assert.ok(!s.events.some((e) => e.kind === 'coupler'))
})

test('bank edits move land approaches, preserve towers and water routes, and undo', () => {
  const { l } = site('crown')
  const editor = new Workshop(l)
  editor.update((level) => setBank(level, 1, 7.5))
  const changed = editor.value
  assert.equal(elevation(changed, 130, 0), 7.5)
  assert.equal(changed.groups[0].points.at(-1)!.y, 7.5)
  assert.equal(changed.groups[2].points[0].y, 7.5)
  assert.deepEqual(changed.groups[1], l.groups[1])
  assert.equal(changed.anchors.find((a) => a.x === 120)!.y, 7.5)
  assert.deepEqual(
    changed.anchors.filter((a) => a.y === 35),
    l.anchors.filter((a) => a.y === 35),
  )
  assert.deepEqual(readLevel(exportLevel(changed)).banks, [0, 7.5])
  editor.undo()
  assert.deepEqual(editor.value, l)
})

test('the workshop rejects invalid heights, events without an exit and competing lift drivers', () => {
  const { l } = site('skyhook')
  const reject = () => assert.throws(() => readLevel(exportLevel(l)))
  l.banks = [0, 125]
  reject()
  l.banks = [0, 10]
  const stop = l.groups[0].points[1]
  assert.ok(stop.event?.type === 'lift')
  stop.event.to = 0
  reject()
  stop.event.to = 200
  reject()
  stop.event.to = 10
  l.groups[0].points.pop()
  reject()
  l.groups[0].points.push(point(100, 10))
  l.groups.push(structuredClone(l.groups[0]))
  l.phases = [traffic(0, 1)]
  assert.match(inspect(l).errors.join(' '), /separate traffic phases/)
  reject()
})
