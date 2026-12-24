import { point, type Level } from '../src/core/model'
import type { rig } from './fixtures'
import { tensionDesign } from './tension-fixtures'

export function frontierDesign(l: Level, tools: ReturnType<typeof rig>, clearance: boolean) {
  const { b, pen, line, road, split } = tools
  function platform(start: number) {
    pen.mat = 'hydraulic'
    pen.push = false
    for (const x of [start, start + 20]) line(x, 20, x, 0)
    pen.mat = 'iron'
    line(start, 0, start + 20, 0)
  }
  function viaduct(from: number, to: number, y = 10) {
    pen.mat = 'iron'
    for (let x = from; x < to; x += 20) line(x, y, x + 20, y)
  }
  function suspend(start: number, end: number, h: number, control: number, y = 0) {
    pen.mat = 'main'
    line(start, h, end, h, point((start + end) / 2, control, pen.front))
    pen.mat = 'cable'
    for (let x = start + 20; x < end; x += 20) {
      const n = b.value.nodes.find((n) => n.z === pen.front && n.x === x && n.curve)!
      line(x, y, x, n.y)
    }
  }
  switch (l.id) {
    case 'cliffroad':
    case 'incline':
      pen.both = l.id === 'incline'
      for (let x = 0; x < 80; x += 20) line(x, x / 8, x + 20, (x + 20) / 8)
      if (pen.both) pen.mat = 'steel'
      line(40, pen.both ? -10 : -5, 40, 5)
      pen.mat = 'cable'
      if (pen.both) line(0, 30, 20, 2.5)
      else line(80, 35, 20, 2.5)
      line(80, pen.both ? 40 : 35, 60, 7.5)
      break
    case 'skyhook':
      platform(0)
      viaduct(20, 60)
      line(40, -5, 40, 10)
      break
    case 'crown':
      for (const x of [0, 120]) {
        const mid = x === 0 ? 20 : 100
        line(x, 0, mid, 5)
        line(mid, 5, x === 0 ? 40 : 80, 10)
        line(mid, -10, mid, 5)
      }
      viaduct(40, 80)
      pen.mat = 'cable'
      for (const x of [40, 80]) line(x, 35, 60, 10)
      break
    case 'epicenter':
      road(15)
      pen.mat = 'steel'
      for (const x of [15, 30, 45]) line(30, -15, x, 0)
      break
    case 'bascule':
      road(15)
      split(30)
      for (const x of [0, 15, 30]) line(x, 0, 15, clearance ? -7.5 : 10)
      for (const x of [30, 45]) line(45, -15, x, 0)
      pen.mat = 'hydraulic'
      line(5, -15, 15, 0)
      break
    case 'nightshift':
      platform(40)
      viaduct(0, 40)
      viaduct(60, 100, 0)
      split(60)
      for (const x of [60, 80]) line(70, -15, x, 0)
      pen.mat = 'cable'
      line(0, 35, 20, 10)
      break
    case 'mast':
      pen.mat = 'cable'
      for (let x = 0; x <= 80; x += 20) line(40, 40, x, 0)
      road(20)
      for (const x of [20, 60]) line(40, -10, x, 0)
      break
    case 'orehoist':
      platform(0)
      viaduct(20, 80)
      pen.cross = false
      for (const x of [0, 20]) line(x + 15, 5, x, 0)
      pen.mat = 'cable'
      for (const x of [40, 60]) line(80, 40, x, 10)
      break
    case 'lockkeeper':
      for (let x = 0; x < 30; x += 15) line(x, 0, x + 15, 0)
      line(30, 0, 40, 0)
      line(40, 0, 60, 0)
      line(60, 0, 70, 0)
      for (let x = 70; x < 100; x += 15) line(x, 0, x + 15, 0)
      for (const x of [30, 70]) split(x)
      for (const x of [15, 85]) {
        line(x, -15, x, 0)
        line(x, -15, x === 15 ? 30 : 70, 0)
      }
      const height = clearance ? -5 : 7.5
      for (const [x, y] of [
        [30, 40],
        [40, 60],
        [60, 70],
      ]) {
        const mid = (x + y) / 2
        line(x, 0, mid, height)
        line(mid, height, y, 0)
        if (x > 30) line(mid - 15, height, mid, height)
      }
      pen.mat = 'hydraulic'
      pen.push = false
      for (const x of [40, 60]) line(x, 20, x, 0)
      break
    case 'longhaul':
      road(20)
      suspend(0, 100, 35, 20)
      suspend(100, 240, 35, 0)
      pen.mat = 'steel'
      for (const x of [140, 200]) line(x, -15, x, 0)
      break
    case 'skyway':
      for (const x of [0, 120]) platform(x)
      viaduct(20, 120)
      suspend(20, 120, 45, 30, 10)
      break
    default:
      tensionDesign(l, tools)
  }
}
