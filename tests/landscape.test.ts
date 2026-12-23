import { strict as assert } from 'node:assert'
import { test } from 'node:test'
import { Group, Mesh, Raycaster, Vector3 } from 'three'
import { exportLevel, readLevel, useTemplate } from '../src/core/author'
import { campaign } from '../src/core/levels'
import type { Level } from '../src/core/model'
import { Simulation } from '../src/physics/simulation'
import { Landscape } from '../src/view/landscape'
import { bankX, pylon } from '../src/view/banks'
import { disposeTree, Shape } from '../src/view/geometry'
import { VehicleModel } from '../src/view/vehicles'
import { rig } from './fixtures'

test('the title train has a single painted surface at both ends of each carriage', () => {
  for (const type of ['coach', 'tender'] as const) {
    const { group } = new VehicleModel(type)
    group.updateMatrixWorld()
    // Sample both sides of the sill and paint seam, off the triangle
    // diagonals. Two end faces at the same depth flicker during motion.
    for (const end of [-1, 1]) {
      for (const y of [1.08, 1.36, 1.46, 1.48, 2.48, 2.49, 2.65, 2.8, 2.91, 3.02]) {
        const ray = new Raycaster(new Vector3(6 * end, y, 0.73), new Vector3(-end, 0, 0), 0, 1.01)
        const hits = ray.intersectObject(group)
        assert.equal(hits.length, 1, `${type} at end ${end}, height ${y}`)
        const { object, face, distance } = hits[0]
        assert.ok(object instanceof Mesh && face && Math.abs(distance - 1) < 1e-5)
        if (type === 'coach' && y > 1.47) {
          const color = object.geometry.getAttribute('color')
          assert.equal(color.getX(face.a) > color.getZ(face.a), y > 2.485)
        }
      }
    }
    disposeTree(group)
  }
})

test('both cliff meshes leave space behind the folded road deck and rail sleepers', () => {
  for (const [index, section] of [
    [0, 10],
    [1, 20],
    [4, 15],
    [12, 15],
  ]) {
    const level = structuredClone(campaign[index])
    const { road, b } = rig(level)
    road(section)
    const s = new Simulation(level, b.value)
    for (let i = 0; i < 600; i++) s.step()
    const before = JSON.stringify(level)
    const root = new Group()
    const landscape = new Landscape(root, level)
    root.updateMatrixWorld()
    assert.equal(JSON.stringify(level), before)
    const ray = new Raycaster()
    for (const side of [-1, 1]) {
      const deck = side === -1 ? s.bridge.decks[0] : s.bridge.decks.at(-1)!
      assert.ok(deck.active)
      const [a, b, c, d] = deck.points
      assert.ok(Math.min(a.y, b.y) < -section * 0.95)
      for (const v of [0.005, 0.16, 0.28, 0.5, 0.75, 0.9, 0.995]) {
        for (const depth of [1.25, 2, 4, 6, 8, section - 0.1]) {
          const u = (-depth - a.y) / (b.y - a.y)
          const panel = new Vector3().lerpVectors(a, b, u).lerp(new Vector3().lerpVectors(d, c, u), v)
          // Start just beyond the first terrain cell to exclude midstream piers.
          const origin = new Vector3(side < 0 ? 6 : level.span - 6, panel.y, panel.z)
          ray.set(origin, new Vector3(side, 0, 0))
          const hit = ray.intersectObject(root).find((h) => h.object.parent !== landscape.section)
          assert.ok(hit)
          const gap = side * (hit.point.x - panel.x)
          assert.ok(gap > 0.75, level.name + ' gap ' + gap + ' at ' + panel.toArray())
        }
      }
    }
    disposeTree(root)
  }
})
test('the visual cutback applies to the default ravine and preserves hand-shaped approaches', () => {
  const level = structuredClone(campaign[0])
  assert.ok(bankX(level, 0, 0) < 0)
  assert.ok(bankX(level, level.span, 0) > level.span)
  level.heights['5,0'] = -3
  level.heights[level.span + ',0'] = 2
  assert.equal(bankX(level, 0, 0), 0)
  assert.equal(bankX(level, level.span, 0), level.span)
})

function checkLandings(make: (source: Level) => Level) {
  for (const [site, length, tick, tracks] of [
    ['continental', 15, 235, 2],
    ['summits', 20, 275, 1],
  ] as const) {
    const level = make(campaign.find((l) => l.id === site)!)
    const { road, pen, b } = rig(level)
    pen.both = tracks === 2
    road(length)
    const sim = new Simulation(level, b.value)
    while (sim.tick < tick) sim.step()
    const centre = level.span / 2
    const root = new Group()
    const landscape = new Landscape(root, level)
    root.updateMatrixWorld()
    const ray = new Raycaster()
    ray.far = 22
    let tested = 0
    for (const deck of sim.bridge.decks) {
      const [a, b, c, d] = deck.points
      if (!deck.active || !((a.fixed && a.x === centre) || (b.fixed && b.x === centre))) continue
      const side = a.fixed ? 1 : -1
      assert.ok(Math.min(a.y, b.y) < -0.9 * length)
      tested++
      let outcrop = false
      for (const v of [0.01, 0.25, 0.5, 0.75, 0.99]) {
        for (const fraction of [0.06, 0.25, 0.6, 0.8, 0.85, 0.9, 0.995]) {
          const u = a.fixed ? fraction : 1 - fraction
          const p = new Vector3().lerpVectors(a, b, u).lerp(new Vector3().lerpVectors(d, c, u), v)
          ray.set(new Vector3(centre + side * 22, p.y, p.z), new Vector3(-side, 0, 0))
          const hit = ray.intersectObject(root).find((h) => h.object.parent !== landscape.section)
          if (!hit) continue
          outcrop = true
          const gap = side * (p.x - hit.point.x)
          assert.ok(gap > 0.75, site + ' gap ' + gap + ' at ' + p.toArray())
        }
      }
      assert.ok(outcrop)
    }
    assert.equal(tested, 2 * tracks)
    disposeTree(root)
  }
}

test('fallen panels on both sides of a landing clear its rock shelf and pier caps', () => {
  checkLandings((level) => level)
})

test('island clearance survives editor templates and file transfers, respecting sculpted slopes', () => {
  checkLandings((level) => readLevel(exportLevel(useTemplate(level))))
  const level = useTemplate(campaign.find((l) => l.id === 'continental')!)
  const flank = level.span / 2 + 5
  assert.ok(bankX(level, flank, 5) < flank)
  level.heights[flank + ',5'] += 2
  assert.equal(bankX(level, flank, 5), flank)
  assert.ok(bankX(level, flank, -5) < flank)
})

test('high portals clear both tracks, including the shared hinge line', () => {
  for (const id of ['kingfisher', 'tandem', 'summits']) {
    const level = campaign.find((l) => l.id === id)!
    const root = new Group()
    const concrete = new Shape()
    for (const anchor of level.anchors) pylon(concrete, level, anchor)
    concrete.mesh(root)
    root.updateMatrixWorld()
    const ray = new Raycaster()
    const width = id === 'tandem' ? 10 : 5
    for (const y of [0.1, 0.9, 3.5, 6])
      for (let z = -width; z <= width; z += 0.5) {
        ray.set(new Vector3(-5, y, z), new Vector3(1, 0, 0))
        assert.equal(ray.intersectObject(root).length, 0, id + ' at ' + [y, z])
      }
    // The top saddle is still directly under each fixed point.
    for (const anchor of level.anchors.filter((a) => a.y > 0)) {
      ray.set(new Vector3(anchor.x, anchor.y + 2, anchor.z), new Vector3(0, -1, 0))
      assert.equal(ray.intersectObject(root)[0].distance, 2)
    }
    disposeTree(root)
  }
})
