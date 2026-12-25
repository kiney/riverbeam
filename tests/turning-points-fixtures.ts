import { point, type Level } from '../src/core/model'
import type { rig } from './fixtures'

export function turningPointsDesign(l: Level, tools: ReturnType<typeof rig>) {
  const { b, pen, line, road, split, attachArm } = tools
  switch (l.id) {
    case 'inverted':
      pen.mat = 'cable'
      for (const x of [20, 60, 100]) for (const dx of [-20, 0, 20]) line(x, x === 60 ? 35 : 25, x + dx, 0)
      road(20)
      break
    case 'foundry':
      road(20)
      pen.mat = 'heavy'
      for (const x of [40, 120]) {
        for (const v of [-20, 0, 20]) line(x, -35, x + v, 0)
      }
      line(60, 0, 80, -30)
      line(80, -30, 100, 0)
      line(80, -30, 80, 0)
      line(40, -35, 80, -30)
      line(120, -35, 80, -30)
      break
    case 'twotides':
      for (let x = 0; x < 60; x += 20) line(x, 10, x + 20, 10)
      line(60, 10, 80, 5)
      line(80, 5, 100, 0)
      for (let x = 100; x < 160; x += 15) line(x, 0, x + 15, 0)
      split(130)
      for (const x of [115, 145]) {
        for (const a of [-15, 0, 15]) line(x + a, 0, x, -10)
        pen.mat = 'hydraulic'
        line(x < 130 ? 105 : 155, -25, x, -10)
        pen.mat = 'iron'
      }
      pen.mat = 'stone'
      line(80, -10, 80, 5)
      pen.mat = 'cable'
      for (const x of [20, 40]) line(0, 40, x, 10)
      break
    case 'switchyard': {
      road(20)
      for (const [x, dir] of [
        [0, 1],
        [100, -1],
      ]) {
        pen.mat = 'iron'
        line(x, 10, x + dir * 20, 10)
        line(x + dir * 20, 10, x + dir * 40, 10)
        pen.mat = 'steel'
        for (const d of [20, 40]) line(x + dir * 30, -15, x + dir * d, 0)
        pen.cross = false
        line(x + dir * 20, 0, x + dir * 20, 10)
        line(x, 0, x + dir * 20, 10)
        pen.cross = true
      }
      pen.mat = 'hydraulic'
      pen.push = false
      for (const x of [40, 60]) {
        line(x, 20, x, 0)
        split(x)
      }
      attachArm(40, 'right')
      break
    }
    case 'slipstream':
      pen.both = true
      pen.mat = 'cable'
      for (const [bank, tower] of [
        [0, 40],
        [160, 120],
      ]) {
        line(bank, 35, bank, 0)
        line(tower, 35, (bank + tower) / 2, 0)
        line(tower, 35, tower, 0)
      }
      road(20)
      pen.mat = 'heavy'
      for (const x of [60, 80, 100]) line(80, -20, x, 0)
      break
    case 'citadel':
      pen.mat = 'stone'
      for (const x of [40, 160]) {
        for (const dx of [-10, 10]) {
          line(x + dx, -15, x, 0)
          line(x + dx, -15, x + 2 * dx, 0)
          line(x, 0, x + dx, 15)
          line(x + dx, 15, x, 30)
          line(x + dx, 15, x + 2 * dx, 0)
        }
        line(x, 0, x, 15)
        line(x, 15, x, 30)
      }
      road(20)
      pen.mat = 'main'
      line(40, 30, 160, 30, point(100, 0, 5))
      for (const x of [40, 160]) line(x, 30, x === 40 ? 0 : 200, 0, point(x === 40 ? 20 : 180, 10, 5))
      pen.mat = 'cable'
      for (let x = 60; x <= 140; x += 20) {
        const n = b.value.nodes.find((n) => n.z === 5 && n.curve && n.x === x)!
        line(x, 0, x, n.y)
      }
      break
    default:
      throw new Error('Missing reference for ' + l.id)
  }
}
