import { strict as assert } from 'node:assert'
import { test } from 'node:test'
import { Group, Raycaster, Vector3 } from 'three'
import { campaign } from '../src/core/levels'
import { Simulation } from '../src/physics/simulation'
import { Landscape } from '../src/view/landscape'
import { bankX } from '../src/view/banks'
import { disposeTree } from '../src/view/geometry'
import { rig } from './fixtures'

test('both cliff meshes leave space behind the folded road deck and rail sleepers', () => {
  for (const [index, section] of [
    [0, 10],
    [1, 20],
    [4, 15],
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
          const origin = new Vector3(level.span / 2, panel.y, panel.z)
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
