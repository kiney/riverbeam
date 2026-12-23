import { findNode, toggleSplit } from '../src/core/build'
import { point, type Level, type Material } from '../src/core/model'
import type { rig } from './fixtures'

// Each reference uses the same paid, mirrored strokes as a player. These
// blueprints help to tune the contracts and are excluded from the game.
export function routeDesign(l: Level, tools: ReturnType<typeof rig>) {
  const { b, pen, line, road, truss } = tools
  function fan(mid: number, width: number, height: number) {
    pen.mat = 'iron'
    for (const x of [mid - width, mid, mid + width]) line(x, 0, mid, height)
  }
  function bays(start: number, end: number, width: number, h: number, mat: Material = 'iron') {
    pen.mat = mat
    for (let x = start; x < end; x += width) {
      const mid = x + width / 2
      line(x, 0, mid, h)
      line(mid, h, x + width, 0)
      if (x > start) line(mid - width, h, mid, h)
    }
  }
  function deck(start: number, end: number, width: number, mat: Material = 'iron') {
    pen.mat = mat
    for (let x = start; x < end; x += width) line(x, 0, x + width, 0)
  }
  function stays(x: number, y: number, joints: number[]) {
    pen.mat = 'cable'
    for (const j of joints) line(x, y, j, 0)
  }
  function split(x: number) {
    const n = findNode(b.value, point(x, 0, 5))!
    const edit = toggleSplit(l, b.value, n.id, pen)
    if (!b.apply(edit)) throw new Error(edit.error)
  }
  function suspend(start: number, end: number, h: number, sag: number) {
    pen.mat = 'main'
    line(start, h, end, h, point((start + end) / 2, sag, pen.front))
    pen.mat = 'cable'
    for (let x = start + 20; x < end; x += 20) {
      const n = b.value.nodes.find((n) => n.z === pen.front && n.x === x && n.curve)!
      line(x, 0, x, n.y)
    }
  }
  function gate(start: number) {
    split(start + 30)
    for (const x of [start + 15, start + 45]) fan(x, 15, 10)
    pen.mat = 'hydraulic'
    line(start + 5, -15, start + 15, 0)
    line(start + 55, -15, start + 45, 0)
  }
  switch (l.id) {
    case 'needle':
      road(20)
      fan(20, 20, 10)
      break
    case 'millstone':
      deck(0, 30, 15)
      deck(30, 70, 20)
      bays(0, 30, 15, 15)
      bays(30, 70, 20, 15)
      break
    case 'downwind':
      deck(0, 45, 15, 'steel')
      truss(15, 15, 'steel')
      break
    case 'kingfisher':
      road(20)
      stays(40, 30, [20, 40, 60])
      break
    case 'slipway':
      road(15)
      split(30)
      fan(15, 15, 10)
      pen.mat = 'hydraulic'
      line(5, -15, 15, 0)
      line(40, -15, 30, 0)
      break
    case 'junction':
      pen.both = true
      road(15)
      truss(15, 17.5)
      break
    case 'shale':
      road(15)
      for (const x of [15, 45]) {
        line(x, -15, x, 0)
        line(x, -15, 30, 0)
      }
      break
    case 'wire':
      road(20)
      stays(0, 40, [20, 40])
      stays(100, 20, [60, 80])
      break
    case 'box':
      road(15)
      pen.mat = 'heavy'
      for (const x of [0, 15, 30]) {
        line(x, 0, 20, 15)
        line(75 - x, 0, 55, 15)
      }
      line(20, 15, 37.5, 15)
      line(37.5, 15, 55, 15)
      line(30, 0, 37.5, 15)
      line(45, 0, 37.5, 15)
      break
    case 'beacon':
      road(15)
      split(30)
      fan(15, 15, 10)
      fan(45, 15, 10)
      pen.mat = 'hydraulic'
      pen.push = false
      line(5, 15, 15, 0)
      line(55, 15, 45, 0)
      break
    case 'tandem':
      pen.both = true
      road(20)
      stays(0, 25, [20, 40])
      stays(80, 25, [60])
      break
    case 'pass':
      road(20)
      suspend(0, 140, 35, 0)
      pen.mat = 'steel'
      for (const x of [40, 100]) line(x, -15, x, 0)
      break
    case 'ledger':
      road(15)
      for (let x = 0; x < 75; x += 15) {
        const mid = x + 7.5
        pen.mat = x === 60 ? 'steel' : 'iron'
        line(x, 0, mid, 20)
        pen.mat = x === 0 ? 'steel' : 'iron'
        line(mid, 20, x + 15, 0)
        pen.mat = 'steel'
        if (x) line(mid - 15, 20, mid, 20)
      }
      break
    case 'locks':
      road(15)
      gate(0)
      gate(60)
      break
    case 'outrigger':
      road(20)
      stays(20, 35, [20, 40, 60])
      pen.mat = 'heavy'
      for (const x of [80, 100]) line(90, -30, x, 0)
      break
    case 'continental':
      pen.both = true
      road(15)
      bays(0, 45, 15, 17.5)
      bays(45, 90, 15, 17.5)
      break
    case 'summits':
      road(20)
      suspend(0, 100, 35, 20)
      suspend(100, 200, 35, 20)
      break
    case 'lastlight':
      deck(0, 40, 20)
      deck(40, 100, 15)
      deck(100, 140, 20)
      stays(0, 25, [20])
      stays(140, 25, [120])
      gate(40)
      break
    default:
      throw new Error('Missing reference for ' + l.id)
  }
}
