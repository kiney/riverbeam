import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { baseLevel, land, pair } from '../src/core/levels'
import { bill, emptyDesign, point, type Design, type Level, type Material } from '../src/core/model'
import { Simulation, Timeline } from '../src/physics/simulation'
import { Link, Network, Particle, Structure } from '../src/physics/network'
import { Convoy, vehicleStep } from '../src/physics/vehicles'
import { reference, rig, trussCase } from './fixtures'

const near = (x: number, y: number, tolerance: number) =>
  assert.ok(Math.abs(x - y) <= tolerance, x + ' outside ' + y + ' ± ' + tolerance)

test('axial projection, thin tolerances, rope slack, pressure and hydraulic travel', () => {
  for (const [mat, thin, stress] of [
    ['iron', false, 0.6827],
    ['iron', true, 0.9102],
    ['steel', false, 0.3355],
    ['steel', true, 0.4474],
    ['heavy', false, 0.2796],
    ['hydraulic', false, 0.2097],
  ] as const) {
    const net = new Network()
    const a = new Particle(point(0), 100, true),
      b = new Particle(point(20), 100)
    net.particles = [a, b]
    const link = net.add(new Link(a, b, mat, thin))
    b.v.x = 0.1
    net.solve(1)
    near(b.v.x, mat === 'iron' ? 0.04096 : 0.016777, 0.000001)
    near(link.stress, stress, 0.0001)
    if (mat === 'iron') {
      b.v.x = 0.15
      assert.equal(net.solve(2).length, 1)
    }
  }
  const a = new Particle(point(0)),
    b = new Particle(point(20))
  const cable = new Link(a, b, 'cable')
  b.v.x = -0.5
  cable.check(1, 0)
  assert.equal(cable.stress, 0)
  for (const push of [true, false]) {
    const link = new Link(a, b, 'hydraulic', false, 0, push)
    let step = 1
    while (link.drive(true)) step++
    assert.equal(step, 501)
    near(link.rest, push ? 29.9889 : 10.0111, 0.0001)
    for (let i = 0; i < 501; i++) link.drive(false)
    assert.equal(link.rest, 20)
  }
})

test('free cantilever swings back, with the specified deck mass', () => {
  const l = baseLevel(100)
  l.wind = 0
  l.water = -60
  l.anchors = pair(0)
  const { b, line } = rig(l)
  line(0, 0, 20, 0)
  const s = new Structure(b.value)
  assert.equal(s.links.length, 6)
  for (const p of s.particles) near(p.mass, 18000.01, 0.001)
  for (let x = -30; x <= 30; x += 5) for (const z of [-5, 0, 5]) l.heights[x + ',' + z] = -70
  const p = s.particles[2]
  const ys: Record<number, number> = {
    1: 319.9961,
    20: 319.1774,
    60: 313.0331,
    100: 303.758,
    140: 300.1338,
    200: 310.2323,
  }
  for (let i = 1; i <= 200; i++) {
    assert.equal(s.step(l, i, 0).length, 0)
    if (i in ys) near(p.y + 320, ys[i], 0.01)
  }
})

test('road and rail acceleration on the level, including trailing brakes', () => {
  const l = baseLevel(0)
  l.wind = 0
  const road = new Structure(emptyDesign(l))
  const cases = [
    ['sport', 821, [1.42, 5.59, 21.6, 46.98, 80.75, 121.98]],
    ['truck', 954, [1.2, 5, 19.86, 43.2, 72.72, 106.89]],
    ['train', 604, [3.35, 13.14, 49.89, 101.37, 161.08, 225.43]],
    ['freight', 604, [3.35, 13.15, 49.89, 101.38, 161.09, 225.46]],
    ['express', 504, [3.35, 13.15, 50.89, 111.15, 192.01, 291.58]],
    [1, 1176, [2.55, 8.41, 27.24, 51.24, 77.47, 104.78]],
    [2, 1292, [2.51, 6.86, 22.44, 43.14, 66.35, 90.78]],
    [3, 1397, [2.51, 6.3, 19.71, 37.71, 58.55, 80.89]],
    [4, 1487, [2.51, 6.23, 17.6, 33.24, 52.3, 72.99]],
    [6, 1652, [2.51, 6.23, 14.13, 28.22, 43.14, 61.1]],
  ] as const
  for (const [kind, ticks, values] of cases) {
    const wagons = typeof kind === 'number' ? Array(kind).fill(250000) : []
    const convoy = new Convoy(land(typeof kind === 'number' ? 'train' : kind, 0, 300, 0, wagons))
    if (kind === 2) assert.deepEqual([convoy.particles.length, convoy.links.length], [26, 100])
    let t = 0
    while (!convoy.finished && t < 1800) {
      vehicleStep(l, road, [convoy], ++t, 1)
      const idx = [50, 100, 200, 300, 400, 500].indexOf(t)
      if (idx >= 0) near(convoy.lead.center.x, values[idx], 0.04)
    }
    near(t, ticks, 1)
  }
})

function run({ l, d }: { l: Level; d: Design }, start = 100, stopOnBreak = true) {
  const sim = new Simulation(l, d)
  const mid = sim.bridge.particles.find(
    (p) => p.x === Math.ceil(l.span / 30) * 15 && p.y === 0 && p.z === 5,
  )
  let peak = 0,
    drop = 0
  while (!sim.won && sim.tick < 5000) {
    if (sim.tick === start) sim.request()
    sim.step()
    if (mid && !sim.firstBreak) drop = Math.max(drop, -mid.y)
    if (stopOnBreak && sim.firstBreak) break
    peak = sim.bridge.peak
  }
  return { sim, peak, drop }
}

test('all numerical bridge cases in chapter 06, including the machine-readable set', () => {
  const spec = readFileSync(new URL('../docs/spezifikation/06-abnahme.md', import.meta.url), 'utf8')
  const json = JSON.parse(spec.split('```json')[1].split('```')[0])
  const rows = spec
    .split('Senkung in m | Ereignis und Tick')[1]
    .split('**Wind-')[0]
    .split('\n')
    .filter((line) => /^\| \d/.test(line))
  assert.equal(rows.length, 15)
  for (const line of rows) {
    const [length, height, material, traffic, cost, stress, sag, event] = line
      .split('|')
      .slice(1)
      .map((s) => s.trim().replace(',', '.'))
    const n = +length / 15,
      top = material === 'Stahl' ? 'steel' : 'iron'
    const wagons = traffic === 'Pkw' ? -1 : traffic === 'Lok' ? 0 : 2
    const fixture = trussCase(n, +height, top, wagons)
    assert.equal(bill(fixture.d).cost, +cost)
    const { sim, peak, drop } = run(fixture)
    const tick = Number(event.split(' ')[1])
    if (event.startsWith('Riss')) {
      near(sim.firstBreak!.tick, tick, 1)
      if (tick === 562 || tick === 641) {
        const { a, b, stress } = sim.firstBreak!.link!
        assert.ok(stress < 0)
        assert.deepEqual(
          [a, b].map((p) => fixture.d.nodes.find((n) => n.id === p.node)!.x).sort((a, b) => a - b),
          tick === 562 ? [7.5, 22.5] : [22.5, 37.5],
        )
      }
    } else {
      assert.ok(!sim.firstBreak)
      near(sim.won, tick, 2)
    }
    near(peak * 100, parseFloat(stress), 2)
    near(drop, +sag, Math.max(0.01, +sag * 0.1))
  }
  for (const c of json.cases) {
    const f = trussCase(c.panels, c.height, (c.top || 'iron') as Material, c.wagons)
    const { sim } = run(f, json.startAfterTicks)
    assert.equal(bill(f.d).cost, c.cost)
    near(c.event === 'break' ? sim.firstBreak!.tick : sim.won, c.tick, 1)
  }
})

test('the six original campaign solutions pass at all three start times, independent of edge winding', () => {
  const goals = [
    [535, 635, 785],
    [822, 922, 1072],
    [2156, 2256, 2406],
    [2717, 2817, 2967],
    [822, 922, 1072],
    [557, 657, 808],
  ]
  const peaks = [50.1, 85.5, 39.1, 52.7, 57.2, 79.3]
  const sizes = [
    [14, 51],
    [18, 69],
    [32, 50],
    [18, 51],
    [21, 91],
    [50, 75],
  ]
  for (let i = 0; i < 6; i++) {
    const f = reference(i),
      snapshot = JSON.stringify(f)
    const net = new Structure(f.d)
    assert.deepEqual([net.particles.length, net.links.length], sizes[i])
    let normal = 0
    for (const [j, start] of [0, 100, 250].entries()) {
      const { sim, peak } = run(f, start)
      assert.equal(sim.breaks, 0)
      near(sim.won, goals[i][j], 3)
      if (start === 100) {
        normal = sim.won
        near(peak * 100, peaks[i], i === 3 ? 5 : 2)
        if (i === 3)
          assert.deepEqual(
            sim.events.filter((e) => e.kind === 'phase').map((e) => e.tick),
            [150, 700, 1151, 1857, 2309, 2817],
          )
      }
    }
    assert.equal(JSON.stringify(f), snapshot)
    for (const e of f.d.edges) if (e.deck) [e.a, e.b] = [e.b, e.a]
    for (const face of f.d.decks) {
      const [a, b, c, d] = face.corners
      face.corners = [b, a, d, c]
    }
    const reversed = run(f).sim
    near(reversed.won, normal, 2)
    assert.equal(reversed.breaks, 0)
  }
})

test('a closing joint locks below 5 cm, attracts up to 2 m and stays open beyond that', () => {
  for (const gap of [0.04, 0.06, 2.01]) {
    const net = new Structure(reference(3).d)
    const mass = net.joints[0].mass
    net.split()
    const { left, right } = net.splits[0]
    for (const s of net.splits) s.right.x += gap
    assert.equal(net.lock(), gap < 0.05 ? 2 : 0)
    if (gap < 0.05) {
      assert.equal(net.splits.length, 0)
      assert.equal(left.mass, mass)
      assert.ok(!net.particles.includes(right))
      assert.ok(net.links.every((l) => l.a !== right && l.b !== right))
      assert.ok(net.decks.every((d) => !d.points.includes(right)))
    } else {
      assert.equal(net.splits.length, 2)
      near(left.v.x, gap < 2 ? 0.01 : 0, 1e-8)
      near(right.v.x, -left.v.x, 1e-8)
    }
  }
})

test('a ship hitting a closed span leaves a stable snapshot of the contact and the hull', () => {
  const { l, d } = reference(3, 'solid')
  l.phases = [l.phases[2]]
  const sim = new Simulation(l, d)
  sim.request()
  while (sim.tick < 650 && !sim.collision) sim.step()
  const hit = sim.collision!
  assert.ok(hit)
  assert.equal(hit.hull.length, 8)
  const [a, b] = hit.segment
  near(a.distanceTo(hit.point) + b.distanceTo(hit.point), a.distanceTo(b), 1e-6)
  const frozen = JSON.stringify([hit.point, hit.hull, hit.segment])
  for (let i = 0; i < 100; i++) sim.step()
  assert.equal(JSON.stringify([hit.point, hit.hull, hit.segment]), frozen)
  assert.equal(sim.events.filter((e) => e.kind === 'collision').length, 1)
})

test('both hydraulic directions, re-lock mass conservation and repeated cycles', () => {
  for (const start of [0, 100, 250]) near(run(reference(3, 'pull'), start).sim.won, 2717 + start, 1)
  const setup = reference(3)
  setup.l.phases = [
    setup.l.phases[0],
    ...Array.from({ length: 3 }, () => [{ type: 'open' as const }, { type: 'close' as const }]).flat(),
    setup.l.phases[4],
  ]
  const initial = new Structure(setup.d).joints[0].mass
  const { sim } = run(setup)
  assert.equal(sim.events.filter((e) => e.kind === 'lock').length, 3)
  assert.equal(sim.bridge.joints[0].mass, initial)
  assert.equal(sim.bridge.splits.length, 0)
  near(sim.won, 3917, 1)
  near(sim.bridge.peak, 0.77214, 0.0001)
})

test('preserving the mass of a rejoined wing changes peak load but keeps the crossing time', () => {
  const { l, d } = reference(3)
  for (const keep of [false, true]) {
    const sim = new Simulation(l, d)
    while (!sim.won && sim.tick < 3000) {
      if (sim.tick === 100) sim.request()
      const count = sim.bridge.splits.length
      sim.step()
      // Reproduce the older mass-loss behavior as a control, outside the
      // game solver. Both pairs rejoin in the same step on this crossing.
      if (!keep && count && !sim.bridge.splits.length) {
        for (const joint of sim.bridge.joints) joint.mass /= 2
      }
    }
    assert.equal(sim.won, 2817)
    near(sim.bridge.peak, keep ? 0.56338 : 0.52664, 0.0001)
    assert.equal(sim.bridge.peakLink?.peakTick, keep ? 2313 : 707)
  }
})

test('wind on an unbraced steel truss detects the sensitivity to world-coordinate precision', () => {
  const fixture = trussCase(3, 15, 'steel', 2, false, 5)
  assert.equal(bill(fixture.d).cost, 4187)
  near(run(trussCase(3, 15, 'steel', 2, false, 0)).sim.won, 861, 2)
  const local = run(fixture).sim
  assert.equal(local.firstBreak?.tick, 258)
  // Only for this comparison, round positions to single precision at the
  // documented world offset after every step. Leave velocities, material
  // parameters, wind, vehicle dispatch and all solver rounds unchanged.
  const shifted = new Simulation(fixture.l, fixture.d)
  while (shifted.tick < 300 && !shifted.firstBreak) {
    if (shifted.tick === 100) shifted.request()
    shifted.step()
    for (const p of shifted.bridge.particles) {
      p.x = Math.fround(p.x + 1200) - 1200
      p.y = Math.fround(p.y + 320) - 320
      p.z = Math.fround(p.z + 1280) - 1280
    }
  }
  assert.equal(shifted.firstBreak?.tick, 252)
  assert.equal(shifted.firstBreak?.link?.edge, local.firstBreak?.link?.edge)
})

test('counterexamples detect missing braces, opening failure and damage before successful arrival', () => {
  assert.equal(run(reference(0, 'bare')).sim.firstBreak?.tick, 23)
  assert.equal(run(reference(0, 'low')).sim.firstBreak?.tick, 14)
  assert.equal(run(reference(3, 'no drive')).sim.firstBreak?.tick, 31)
  assert.equal(run(reference(3, 'solid')).sim.firstBreak?.tick, 784)
  assert.equal(run(reference(4, 'bare')).sim.firstBreak?.tick, 29)
  const broken = run(reference(5, 'broken'), 100, false).sim
  near(broken.firstBreak!.tick, 543, 3)
  assert.ok(broken.won > broken.firstBreak!.tick)
})

test('clock, pause and replay preserve event ticks at different render rates', () => {
  const { l, d } = reference(1, 'low')
  const events = new Set<string>()
  for (const fps of [30, 60, 144]) {
    for (const rate of [0.25, 1, 4]) {
      const clock = new Timeline(),
        s = new Simulation(l, d)
      clock.rate = rate
      clock.paused = true
      clock.update(1, () => s.step())
      assert.equal(s.tick, 0)
      clock.paused = false
      for (let i = 0; i < (fps * 14) / rate; i++)
        clock.update(1 / fps, () => {
          if (s.tick === 100) s.request()
          s.step()
        })
      assert.equal(s.tick, 700)
      assert.equal(s.firstBreak?.tick, 641)
      events.add(JSON.stringify(s.events.map((e) => [e.tick, e.kind, e.link?.edge])))
      assert.equal(s.replay(641).firstBreak?.tick, 641)
    }
  }
  assert.equal(events.size, 1)
})
