import { campaign } from '../src/core/levels'
import { bill } from '../src/core/model'
import { Simulation } from '../src/physics/simulation'
import { rig } from './fixtures'
import { strict as assert } from 'node:assert'

// Recreate the 48 variations in chapter 05 with real construction strokes.
// Each height creates an iron transverse member before the top run is drawn.
const level = campaign[1]
const results: {
  outer: number
  inner: number
  steel: number
  cost: number
  reliable: boolean
  peak: number
}[] = []
for (const outer of [10, 12.5, 15, 17.5])
  for (const inner of [12.5, 15, 17.5, 20])
    for (const steel of [0, 1, 3]) {
      const { pen, line, road, b } = rig(level)
      road(15)
      const heights = [outer, inner, inner, outer]
      heights.forEach((y, i) => {
        const x = i * 15
        line(x, 0, x + 7.5, y)
        line(x + 7.5, y, x + 15, 0)
      })
      for (let i = 0; i < 3; i++) {
        pen.mat = steel === 3 || (steel === 1 && i === 1) ? 'steel' : 'iron'
        const x = i * 15 + 7.5
        line(x, heights[i], x + 15, heights[i + 1])
      }
      let peak = 0,
        reliable = true
      for (const start of [0, 100, 250]) {
        const s = new Simulation(level, b.value)
        for (let i = 0; i < 1600 && !s.won && !s.firstBreak; i++) {
          if (i === start) s.request()
          s.step()
        }
        peak = Math.max(peak, s.bridge.peak)
        if (!s.won || s.breaks) reliable = false
      }
      results.push({ outer, inner, steel, cost: bill(b.value).cost, reliable, peak })
    }
const expected = [
  [5300, 7, 0, 0],
  [5400, 12, 1, 0],
  [5500, 17, 3, 1],
  [5700, 24, 9, 5],
  [6000, 34, 18, 14],
  [6200, 39, 23, 18],
  [6800, 48, 32, 26],
]
const counts = expected.map(([budget]) => {
  const affordable = results.filter((item) => item.cost <= budget)
  const reliable = affordable.filter((item) => item.reliable)
  return [budget, affordable.length, reliable.length, reliable.filter((item) => item.peak < 0.9).length]
})
console.table(
  counts.map(([budget, affordable, reliable, reserve]) => ({ budget, affordable, reliable, reserve })),
)
const cheapest = results.filter((r) => r.reliable).sort((a, b) => a.cost - b.cost)[0]
console.log('Cheapest reliable sample', cheapest)
assert.equal(results.length, 48)
assert.equal(cheapest.cost, 5352)
assert.deepEqual(counts, expected)
