import { crossroadsDesign } from './crossroads-fixtures'
import type { Level } from '../src/core/model'
import type { rig } from './fixtures'

export function keystoneDesign(l: Level, tools: ReturnType<typeof rig>) {
  const { pen, line, road } = tools
  function panels(...xs: number[]) {
    let a = 0
    for (const x of xs) {
      line(a, 0, x, 0)
      a = x
    }
    pen.mat = 'stone'
  }
  switch (l.id) {
    case 'roman':
      road(15)
      pen.mat = 'stone'
      for (const [x, m] of [
        [5, 15],
        [55, 45],
      ]) {
        line(x, -20, m, -5)
        line(m, -5, 30, 0)
        line(m, -5, m, 0)
      }
      break
    case 'aqueduct':
      road(20)
      pen.mat = 'stone'
      for (const x of [40, 80]) {
        line(x, -30, x, -10)
        line(x, -10, x, 0)
        line(x, -10, x - 20, 0)
        line(x, -10, x + 20, 0)
      }
      line(5, -10, 20, 0)
      line(115, -10, 100, 0)
      break
    case 'buttress':
      panels(20, 35, 50, 65, 80, 100)
      line(20, -35, 20, -15)
      line(5, -25, 20, -15)
      for (const [x, m] of [
        [20, 35],
        [80, 65],
      ]) {
        line(x, -15, x, 0)
        line(x, -15, m, -5)
        line(m, -5, 50, 0)
        line(m, -5, m, 0)
      }
      break
    case 'devils':
      panels(15, 30, 50, 70, 85, 100)
      for (const [x, m, j] of [
        [5, 15, 30],
        [95, 85, 70],
      ]) {
        line(x, -40, m, -20)
        line(m, -20, j, -5)
        line(m, -20, m, 0)
        line(j, -5, j, 0)
        line(j, -5, 50, 0)
      }
      break
    case 'bowstring':
      panels(20, 35, 50, 65, 80, 100)
      for (const [x, m] of [
        [20, 35],
        [80, 65],
      ]) {
        line(x, -10, x, 0)
        line(x, 0, x, 10)
        line(x, 10, m, 25)
        line(m, 25, 50, 30)
      }
      pen.mat = 'cable'
      for (const x of [35, 50, 65]) line(x, x === 50 ? 30 : 25, x, 0)
      line(20, 10, 80, 10)
      break
    case 'cathedral':
      road(15)
      pen.mat = 'stone'
      for (const [west, mid, east] of [
        [10, 30, 60],
        [60, 90, 110],
      ]) {
        line(west, -40, mid - 15, -25)
        line(mid - 15, -25, mid, -10)
        line(mid, -10, mid + 15, -25)
        line(mid + 15, -25, east, -40)
        line(mid, -10, mid, 0)
      }
      line(60, -40, 60, -25)
      line(60, -25, 60, -10)
      line(60, -10, 60, 0)
      for (const [left, crown, right] of [
        [5, 15, 30],
        [30, 45, 60],
        [60, 75, 90],
        [90, 105, 115],
      ]) {
        line(left, -10, crown, 0)
        line(right, -10, crown, 0)
      }
      break
    default:
      crossroadsDesign(l, tools)
  }
}
