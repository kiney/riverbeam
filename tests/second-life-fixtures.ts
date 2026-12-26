import { point, type Level } from '../src/core/model'
import type { rig } from './fixtures'

export function repairDesign(l: Level, { b, pen, line, remove, split }: ReturnType<typeof rig>) {
  switch (l.id) {
    case 'oldmill':
      pen.mat = 'cable'
      line(0, 25, 20, 0)
      line(80, 25, 60, 0)
      break
    case 'missinglink':
      line(60, 0, 80, 0)
      pen.mat = 'steel'
      for (const [x, s] of [
        [30, 1],
        [110, -1],
      ]) {
        line(x, -15, x + 20 * s, -15)
        for (const i of [10, 30]) line(x + 20 * s, -15, x + i * s, 0)
      }
      pen.mat = 'heavy'
      line(50, -15, 90, -15)
      break
    case 'heritage':
      line(30, 0, 50, 0)
      line(50, 0, 70, 0)
      pen.mat = 'steel'
      for (const x of [30, 70]) line(50, 15, x, 25)
      pen.mat = 'cable'
      for (const x of [15, 30, 50, 70, 85]) line(x, 15, x, 0)
      break
    case 'extension':
      pen.front = 0
      pen.back = -10
      for (let x = 0; x < 120; x += 20) line(x, 0, x + 20, 0)
      pen.mat = 'main'
      line(0, 30, 120, 30, point(60, 0, 0))
      pen.mat = 'cable'
      for (let x = 20; x < 120; x += 20) line(x, 0, x, b.value.nodes.find((n) => n.curve && n.x === x)!.y)
      break
    case 'newpassage':
      remove(70, -10)
      split(70)
      for (const x of [55, 85]) line(x, -10, 70, 0)
      pen.mat = 'hydraulic'
      for (const x of [55, 85]) line(x < 70 ? 45 : 95, -25, x, -10)
      break
    case 'lasttrain':
      for (const x of [20, 180]) remove(x, 6.25)
      for (const x of [80, 100]) line(x, 0, x + 20, 0)
      pen.mat = 'stone'
      for (const [x, dx] of [
        [40, 10],
        [160, -10],
      ]) {
        line(x, 0, x + dx, 15)
        line(x + dx, 15, x, 30)
        line(x + dx, 15, x + 2 * dx, 0)
      }
      pen.mat = 'cable'
      for (const x of [80, 100, 120]) line(x, 0, x, b.value.nodes.find((n) => n.curve && n.x === x)!.y)
      break
    default:
      throw new Error(l.id)
  }
}
