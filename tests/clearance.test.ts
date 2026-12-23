import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Box3, Mesh, Vector3 as V } from 'three'
import { baseLevel, campaign, land, traffic } from '../src/core/levels'
import { bill, emptyDesign, point } from '../src/core/model'
import { SegmentQuery } from '../src/core/segment'
import { profiles, type LandVehicle } from '../src/core/profiles'
import { ClearancePlan } from '../src/game/clearance'
import { MemberContacts } from '../src/physics/clearance'
import { Link, Particle, Structure } from '../src/physics/network'
import { Simulation } from '../src/physics/simulation'
import { Convoy } from '../src/physics/vehicles'
import { VehicleModel } from '../src/view/vehicles'
import { disposeTree } from '../src/view/geometry'
import { reference } from './fixtures'

test('clearance shapes cover the visible vehicle body, angled windows, roof fittings and wheels', () => {
  const a = new V(),
    b = new V(),
    sample = new V()
  for (const type of Object.keys(profiles) as LandVehicle[]) {
    const model = new VehicleModel(type)
    model.group.updateMatrixWorld(true)
    let worst = 0,
      count = 0
    model.group.traverse((obj) => {
      // The soft shadow below each axle is transparent.
      if (!(obj instanceof Mesh) || obj.material.transparent) return
      const positions = obj.geometry.getAttribute('position')
      for (let i = 0; i < positions.count; i++) {
        a.fromBufferAttribute(positions, i).applyMatrix4(obj.matrixWorld)
        b.fromBufferAttribute(positions, i % 3 === 2 ? i - 2 : i + 1).applyMatrix4(obj.matrixWorld)
        for (let j = 0; j < 10; j++) {
          sample.lerpVectors(a, b, j / 10)
          let distance = Infinity
          for (const shape of profiles[type]) {
            distance = Math.min(distance, shape.distanceToPoint(sample))
            if (!distance) break
          }
          worst = Math.max(worst, distance)
          count++
        }
      }
    })
    disposeTree(model.group)
    assert.ok(count > 0 && worst < 0.001, type + ' protrudes by ' + worst + ' m')
  }
})

test('the tutorial truss stays clear, the low fan hits the car and a lower fan clears it', () => {
  const { l, d } = reference(0)
  const plan = new ClearancePlan(l)
  assert.equal(plan.inspect(d).length, 0)
  for (const [variant, risks] of [
    ['', 0],
    ['fan', 4],
    ['clearance', 0],
  ] as const) {
    const design = reference(0, variant).d
    assert.equal(plan.inspect(design).length, risks)
    const s = new Simulation(l, design, 'clearance')
    s.request()
    while (!s.won && !s.blocked && s.tick < 650) s.step()
    assert.equal(s.collision?.vehicle, risks ? 'sport' : undefined)
    assert.equal(s.won, risks ? 0 : 535)
    if (risks) {
      assert.equal(s.collision?.tick, 344)
      s.advance()
      assert.ok(s.blocked && !s.won)
      s.advance(true)
      assert.ok(s.skipped && s.won)
      assert.equal(
        s.events.some((e) => e.kind === 'pass'),
        false,
      )
    }
  }
})

test('the rounded profile detects a flange and a fast sweep, without square-corner false positives', () => {
  const box = new Box3(new V(-1, -1, -1), new V(1, 1, 1))
  const q = new SegmentQuery()
  const a = new V(-2, 1.2, 1.2),
    b = new V(2, 1.2, 1.2)
  assert.ok(Math.abs(q.closest(a, b, box) - Math.hypot(0.2, 0.2)) < 1e-8)
  assert.equal(q.sweep(a, b, a, b, box, 0.25), false)
  assert.equal(q.sweep(a, b, a, b, box, 0.3), true)
  assert.equal(
    q.sweep(new V(-10, 0, -2), new V(-10, 0, 2), new V(10, 0, -2), new V(10, 0, 2), box, 0.2),
    true,
  )
  assert.ok(Math.abs(q.time - 0.44) < 1e-7)
  assert.ok(q.normal.distanceTo(new V(-1, 0, 0)) < 1e-7)
  assert.equal(q.sweep(new V(3, 0, -2), new V(3, 0, 2), new V(2, 0, -2), new V(2, 0, 2), box, 0.2), false)
})

test('a long member pivoting past a roof edge catches a glancing strike close to its fixed end', () => {
  const box = new Box3(new V(-1, -1, -1), new V(1, 1, 1))
  const pivot = new V(0, 1.3, 0)
  const far = new V(40, 1.3, 0)
  // At half travel the cross section touches the corner at (1, 1).
  const radius = (0.3 - 0.5 / 40) / Math.hypot(1, 0.5 / 40)
  const q = new SegmentQuery()
  assert.equal(q.sweep(pivot, far, pivot, new V(40, 0.3, 0), box, radius), true)
  assert.ok(Math.abs(q.time - 0.5) < 1e-4)
  assert.ok(q.along < 0.03)
  assert.equal(q.sweep(pivot, far, pivot, new V(40, 0.81, 0), box, radius), false)
})

function obstruction(fixed = false) {
  const convoy = new Convoy(land('sport', -7, 45))
  const road = new Structure(emptyDesign(baseLevel(45)))
  const a = new Particle(point(0, 0.91, -5), 2000, fixed)
  const b = new Particle(point(0, 0.91, 5), 2000, fixed)
  const link = road.add(new Link(a, b, 'steel', true, 201))
  road.particles.push(a, b)
  for (const p of convoy.particles) {
    p.x += 14
    p.v.x = 14
  }
  convoy.lead.frame()
  return { convoy, road, a, b, link }
}

test('a member exchanges momentum with the moving vehicle even when the hit is not being recorded', () => {
  const { convoy, road, a, b } = obstruction()
  const sum = () =>
    [...convoy.particles, ...road.particles].reduce((v, p) => v.addScaledVector(p.v, p.mass), new V())
  const before = sum()
  assert.equal(new MemberContacts().resolve(convoy.bodies, road, false), undefined)
  assert.ok(sum().distanceTo(before) < 1e-6)
  assert.ok(a.v.x > 0 && b.v.x > a.v.x)
  assert.ok(convoy.lead.points.some((p) => p.v.x < 14))
})

test('fixed anchors remain fixed, a fast car stops on the near side and fractured members drop out', () => {
  for (const skip of ['fixed', 'broken', 'internal']) {
    const { convoy, road, a, b, link } = obstruction(true)
    if (skip === 'broken') link.broken = 1
    if (skip === 'internal') link.edge = 0
    const impact = new MemberContacts().resolve(convoy.bodies, road)
    if (skip === 'fixed') {
      assert.equal(impact?.link, link)
      assert.equal(impact?.vehicle, 'sport')
      assert.equal(impact?.hull.length, 8)
      assert.ok(convoy.lead.center.x < -2.5)
      assert.ok(convoy.lead.points.some((p) => p.v.x < 0))
    } else {
      assert.equal(impact, undefined)
      assert.equal(convoy.lead.center.x, 7)
    }
    for (const p of [a, b]) {
      assert.ok(p.equals(p.prev))
      assert.equal(p.v.lengthSq(), 0)
    }
  }
})

test('a wagon and moving cable can meet after the locomotive has passed', () => {
  const convoy = new Convoy(land('train', 20, 90, 0, [180000]))
  const bridge = new Structure(emptyDesign(baseLevel(70)))
  const a = new Particle(point(8, -1, -4), 2000)
  const b = new Particle(point(8, -1, 4), 2000)
  for (const p of [a, b]) {
    p.prev.y = 7
    p.v.y = -8
  }
  bridge.add(new Link(a, b, 'cable', false, 2))
  const impact = new MemberContacts().resolve(convoy.bodies, bridge)
  assert.equal(impact?.vehicle, 'wagon')
  assert.ok(impact.point.y > 4)
  assert.ok(a.v.y > -8 && b.v.y > -8)
  assert.ok(convoy.bodies[1].points.some((p) => p.v.y < 0))
  assert.ok(convoy.lead.points.every((p) => p.v.lengthSq() === 0))
})

test('clearance planning uses the traffic schedule, lane offsets, direction and route height', () => {
  const l = baseLevel(60)
  l.groups = [
    land('truck', -10, 70),
    land('truck', 70, -10),
    land('freight', 70, -10),
    { type: 'van', wagons: [], heading: 1, points: [point(5, 2, -20), point(5, 3, 10), point(12, 4, 20)] },
  ]
  l.phases = [traffic(0, 1), traffic(3), traffic(1)]
  const { paths } = new ClearancePlan(l)
  assert.equal(paths.length, 4)
  assert.equal(paths[0].origin.z, 2)
  assert.equal(paths[1].origin.z, -2)
  assert.equal(paths[2].origin.x, 3)
  assert.equal(paths[2].origin.y, 2)
  for (const path of paths) {
    const p = path.world(path.length / 2, 1.4, -1)
    assert.ok(path.local(p).distanceTo(new V(path.length / 2, 1.4, -1)) < 1e-6)
  }
  const sea = new ClearancePlan(campaign[3])
  assert.deepEqual(
    sea.paths.map((p) => p.type),
    ['truck', 'suv'],
  )
})

test('checking a new stroke leaves the full draft forecast independent', () => {
  const { l, d } = reference(4)
  const plan = new ClearancePlan(l)
  const conflicts = new ClearancePlan(l).inspect(d)
  const added = conflicts.slice(2, 4).map((hit) => hit.edge)
  const ids = (edges: typeof added) => edges.map((e) => e.id)
  assert.deepEqual(ids(plan.inspect(d, added).map((hit) => hit.edge)), ids(added))
  assert.equal(plan.inspect(d).length, 24)
  assert.deepEqual(plan.inspect(d, []), [])
  assert.equal(plan.inspect(d, added).length, 2)
})

test('repair records a wind-driven impact even if the empty route was clear', () => {
  const { l, d } = reference(0)
  l.wind = 25
  const plan = new ClearancePlan(l)
  assert.equal(plan.inspect(d).length, 0)
  const s = new Simulation(l, d, 'clearance')
  s.request()
  while (!s.blocked && s.tick < 650) s.step()
  const strike = plan.observe(s)!
  assert.equal(strike.tick, 337)
  assert.equal(strike.vehicle, 'sport')
  assert.equal(strike.risks.length, 1)
  assert.equal(strike.risks[0].observed?.tick, strike.tick)
  assert.equal(strike.risks[0].edge.id, s.collision!.link.edge)
  assert.equal(plan.inspect(d).length, 0)
  const frame = JSON.stringify(strike)
  for (let i = 0; i < 100; i++) s.step()
  assert.equal(JSON.stringify(strike), frame)
})

test('the first express obstruction is real, stops the win and survives slow replay', () => {
  const { l, d } = reference(4)
  const plan = new ClearancePlan(l)
  const hits = plan.inspect(d)
  assert.equal(hits.length, 24)
  assert.equal(new Set(hits.map((h) => h.edge.id)).size, hits.length)
  const classic = new Simulation(l, d),
    s = new Simulation(l, d, 'clearance')
  s.request()
  classic.request()
  while (!s.blocked && s.tick < 900) {
    s.step()
    classic.step()
  }
  const impact = s.collision!
  assert.equal(impact.vehicle, 'express')
  assert.equal(impact.tick, 324)
  assert.ok(impact.contact!.point.y > 3.9)
  assert.ok(hits.some((h) => h.edge.id === impact.link.edge))
  assert.ok(s.traffic[1].lead.points.some((p, i) => !p.v.equals(classic.traffic[1].lead.points[i].v)))
  const first = impact.point.clone()
  const replay = s.replay(s.tick)
  assert.equal(replay.ruleset, 'clearance')
  assert.equal(replay.collision?.tick, impact.tick)
  assert.equal(replay.collision?.link.edge, impact.link.edge)
  assert.ok(replay.collision?.point.equals(first))
  while (s.tick < 1100) {
    s.step()
    classic.step()
  }
  assert.equal(s.won, 0)
  assert.equal(s.firstBreak?.tick, 325)
  assert.ok(s.blocked)
  assert.ok(s.bridge.particles.every((p) => Number.isFinite(p.lengthSq())))
  assert.ok(impact.point.equals(first))
  assert.equal(s.events.filter((e) => e.kind === 'collision').length, 1)
  assert.equal(classic.collision, undefined)
  assert.equal(classic.won, 822)
  assert.equal(plan.inspect(reference(4, 'tall').d).length, 0)
  const high = new Simulation(l, reference(4, 'tall').d, 'clearance')
  high.request()
  while (!high.won && high.tick < 1000) high.step()
  assert.equal(high.won, 821)
  assert.equal(high.collision, undefined)
})

test('all 24 clearance designs meet their savings target and clear traffic at three dispatch times', () => {
  for (const i of campaign.keys()) {
    const { l, d } = reference(i, 'clearance')
    assert.ok(bill(d).cost <= l.target!, l.name)
    const plan = new ClearancePlan(l)
    assert.equal(plan.inspect(d).length, 0, l.name)
    for (const start of [0, 100, 250]) {
      const sim = new Simulation(l, d, 'clearance')
      while (!sim.won && !sim.firstBreak && !sim.collision && sim.tick < 5000) {
        if (sim.tick === start) sim.request()
        sim.step()
      }
      assert.ok(sim.won && !sim.breaks && !sim.collision && !sim.skipped, l.name + ' at ' + start)
    }
  }
})
