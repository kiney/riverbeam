import { assignSplitSide, findNode } from '../src/core/build'
import { point, type Level } from '../src/core/model'
import { splitEditor } from '../src/game/splits'
import type { rig } from './fixtures'

export function crossroadsDesign(l: Level, tools: ReturnType<typeof rig>) {
  const { b, pen, line, road, split, strokes } = tools
  switch (l.id) {
    case 'dip':
      for (const [x, y, next] of [
        [0, 10, 5],
        [20, 5, 0],
        [40, 0, 0],
        [60, 0, 0],
        [80, 0, 5],
        [100, 5, 10],
      ])
        line(x, y, x + 20, next)
      pen.mat = 'stone'
      for (const x of [30, 90]) {
        line(x, -10, x < 60 ? 20 : 100, 5)
        line(x, -10, x < 60 ? 40 : 80, 0)
      }
      pen.mat = 'cable'
      line(0, 40, 60, 0)
      break
    case 'faultline':
      road(20)
      pen.mat = 'heavy'
      for (const x of [40, 60, 80]) line(60, -35, x, 0)
      pen.mat = 'cable'
      line(0, 35, 20, 0)
      line(120, 35, 100, 0)
      break
    case 'portcullis': {
      road(20)
      for (const x of [40, 100]) {
        pen.mat = 'stone'
        line(x, -10, x === 40 ? 20 : 120, 0)
        line(x, -10, x, 0)
        pen.mat = 'steel'
        line(x, -10, x === 40 ? 60 : 80, 0)
      }
      pen.mat = 'hydraulic'
      pen.push = false
      for (const x of [60, 80]) {
        line(x, 20, x, 0)
        split(x)
      }
      const p = point(60, 0, pen.front)
      const row = splitEditor(b.value, pen, findNode(b.value, p)!.id)!.members[0]
      const edit = assignSplitSide(l, b.value, row.ends, 'right')
      if (!b.apply(edit)) throw new Error(edit.error)
      strokes.push({ split: p, arm: 'right' })
      break
    }
    case 'tradewinds':
      pen.both = true
      road(20)
      pen.mat = 'cable'
      for (const x of [80, 100, 120]) line(120, 35, x, 0)
      pen.mat = 'iron'
      for (const x of [0, 20, 40]) {
        line(x, 0, x + 10, -15)
        line(x + 10, -15, x + 20, 0)
        if (x) line(x - 10, -15, x + 10, -15)
      }
      break
    case 'descent':
      line(0, 0, 20, 0)
      line(20, 0, 40, 0)
      pen.mat = 'steel'
      line(20, -15, 20, 0)
      pen.mat = 'iron'
      for (let x = 160; x > 40; x -= 20) line(x, 10, x - 20, 10)
      split(60, 10)
      pen.mat = 'hydraulic'
      for (const x of [40, 60]) line(x, 30, x, 10)
      pen.mat = 'main'
      line(60, 30, 160, 30, point(110, 10, pen.front))
      pen.mat = 'cable'
      for (const x of [60, 80, 100, 120, 140]) {
        const joint = b.value.nodes.find((n) => n.curve && n.z === pen.front && n.x === Math.max(x, 70))!
        line(x, 10, joint.x, joint.y)
      }
      break
    case 'doubledecker':
      road(20)
      line(0, 15, 10, 15)
      for (let x = 10; x < 90; x += 20) line(x, 15, x + 20, 15)
      line(90, 15, 100, 15)
      pen.mat = 'steel'
      pen.cross = false
      for (let x = 0; x < 100; x += 20) {
        line(x, 0, x + 10, 15)
        line(x + 10, 15, x + 20, 0)
      }
      break
    default:
      throw new Error('Missing reference for ' + l.id)
  }
}
