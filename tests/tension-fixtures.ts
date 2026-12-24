import { keystoneDesign } from './keystone-fixtures'
import { point, type Level } from '../src/core/model'
import type { rig } from './fixtures'

export function tensionDesign(l: Level, tools: ReturnType<typeof rig>) {
  const { b, pen, line, road, split } = tools
  function curve(x: number) {
    return b.value.nodes.find((n) => n.curve && n.x === x && n.z === pen.front)!.y
  }
  switch (l.id) {
    case 'backstay':
      road(20)
      pen.mat = 'steel'
      line(40, 0, 40, 20)
      pen.mat = 'cable'
      for (const x of [0, 20, 60, 80, 100]) line(40, 20, x, 0)
      break
    case 'hammock':
      road(20)
      pen.mat = 'main'
      line(0, 0, 100, 0, point(50, -20, 5))
      pen.mat = 'steel'
      for (const x of [20, 40, 60, 80]) line(x, 0, x, curve(x))
      break
    case 'drawstrings':
      road(15)
      split(30)
      for (const bank of [0, 60]) {
        const x = bank === 0 ? 15 : 45
        pen.mat = 'steel'
        line(bank, 0, x, -10)
        line(x, -10, 30, 0)
        pen.mat = 'cable'
        line(x, 0, x, -10)
        pen.mat = 'hydraulic'
        pen.push = false
        line(bank, 15, x, 0)
      }
      break
    case 'skycrane':
      pen.mat = 'main'
      line(0, 40, 120, 40, point(60, 10, 5))
      for (const x of [0, 20]) {
        pen.mat = 'cable'
        line(x, x ? curve(x) : 40, x, 20)
        pen.mat = 'hydraulic'
        pen.push = false
        line(x, 20, x, 0)
      }
      pen.mat = 'iron'
      line(0, 0, 20, 0)
      for (let x = 120; x > 20; x -= 20) line(x, 10, x - 20, 10)
      pen.mat = 'cable'
      for (const x of [40, 60, 80, 100]) line(x, curve(x), x, 10)
      line(30, curve(30), 20, 10)
      break
    case 'weave':
      pen.both = true
      road(20)
      pen.mat = 'main'
      line(0, 0, 100, 0, point(50, -30, 10))
      line(100, 35, 200, 35, point(150, 10, 10))
      for (const x of [20, 40, 60, 80, 120, 140, 160, 180]) {
        pen.mat = x < 100 ? 'steel' : 'cable'
        line(x, 0, x, curve(x))
      }
      break
    case 'spires':
      pen.mat = 'cable'
      line(0, 20, 0, 0)
      road(20)
      pen.mat = 'cable'
      line(80, 20, 80, 0)
      for (const bank of [0, 80]) {
        const x = bank === 0 ? 25 : 55
        line(bank, 20, x, 10)
        pen.mat = 'steel'
        line(x, 10, x, 30)
        pen.mat = 'cable'
        line(bank, 20, x, 30)
        line(bank, 0, x, 10)
        line(x, 30, bank === 0 ? 20 : 60, 0)
        line(x, 30, 40, 0)
      }
      for (const y of [10, 30]) line(25, y, 55, y)
      break
    default:
      keystoneDesign(l, tools)
  }
}
