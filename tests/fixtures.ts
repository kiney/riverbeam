import { repairDesign } from './second-life-fixtures'
import { routeDesign } from './route-fixtures'
import { splitEditor } from '../src/game/splits'
import {
  assignSplitSide,
  Builder,
  defaultPen,
  draw,
  erase,
  findNode,
  toggleSplit,
  type Pen,
} from '../src/core/build'
import { baseLevel, campaign, land } from '../src/core/levels'
import { byId, point, unlimited, type Level, type Material, type Point } from '../src/core/model'

export type Stroke =
  | { remove: Point }
  | { from: Point; to: Point; control?: Point; pen: Pen }
  | { split: Point; arm?: 'left' | 'right' }

export function rig(l: Level) {
  const strokes: Stroke[] = []
  const b = new Builder(l),
    pen = defaultPen(l)
  function stroke(a: Point, p: Point, control?: Point) {
    const start = findNode(b.value, a)
    if (!start) throw new Error('Missing start ' + JSON.stringify(a))
    const result = draw(l, b.value, start.id, p, pen, {}, control)
    if (!b.apply(result)) throw new Error(JSON.stringify([a, p]) + result.error)
    strokes.push({ from: a, to: p, control, pen: { ...pen } })
  }
  function remove(x: number, y: number) {
    const p = point(x, y, pen.front)
    const nodes = b.value.nodes.filter((n) => n.x === x && n.y === y)
    const joints = byId(b.value.nodes)
    const edges = b.value.edges.filter((e) => {
      const a = joints.get(e.a)!,
        c = joints.get(e.b)!
      return (a.x + c.x) / 2 === x && Math.abs((a.y + c.y) / 2 - y) < 1e-6
    })
    const edit = erase(
      l,
      b.value,
      nodes.map((n) => n.id),
      nodes.length ? [] : edges.map((e) => e.id),
    )
    if (!b.apply(edit)) throw new Error(edit.error)
    strokes.push({ remove: p })
  }
  function split(x: number, y = 0) {
    const p = point(x, y, pen.front)
    const n = findNode(b.value, p)!
    const edit = toggleSplit(l, b.value, n.id, pen)
    if (!b.apply(edit)) throw new Error(edit.error)
    strokes.push({ split: p })
  }
  function attachArm(x: number, side: 'left' | 'right') {
    const p = point(x, 0, pen.front)
    const row = splitEditor(b.value, pen, findNode(b.value, p)!.id)!.members[0]
    const edit = assignSplitSide(l, b.value, row.ends, side)
    if (!b.apply(edit)) throw new Error(edit.error)
    strokes.push({ split: p, arm: side })
  }
  function line(x: number, y: number, x1: number, y1: number, c?: Point) {
    stroke(point(x, y, pen.front), point(x1, y1, pen.front), c)
  }
  function road(width: number) {
    pen.mat = 'iron'
    for (let i = 0; i < l.span; i += width) line(i, 0, i + width, 0)
  }
  function truss(width: number, h: number, m: Material = 'iron') {
    pen.mat = m
    for (let x = 0; x < l.span; x += width) {
      const mid = x + width / 2
      line(x, 0, mid, h)
      line(mid, h, x + width, 0)
      if (x) line(mid - width, h, mid, h)
    }
  }
  return { b, pen, line, road, truss, split, attachArm, strokes, remove }
}

// The arms on this short lift meet the splits directly at the two towers.
export function lockKeeperLift() {
  const l = campaign[33]
  const { b, pen, line, road, split, strokes } = rig(l)
  road(20)
  split(40)
  split(60)
  for (const [pier, x] of [
    [15, 20],
    [85, 80],
  ]) {
    for (const start of [x - 20, x, x + 20]) line(start, 0, x, -5)
    line(pier, -15, x, -5)
  }
  pen.mat = 'hydraulic'
  pen.push = false
  for (const x of [40, 60]) line(x, 20, x, 0)
  return { l, d: b.value, strokes }
}

export function reference(i: number, variation = '') {
  const l = structuredClone(campaign[i])
  const clearance = variation === 'clearance'
  if (i === 5 && variation === 'broken') for (const a of l.anchors) if (a.y === 30) a.y = 35
  const tools = rig(l)
  const { b, pen, line, road, truss } = tools
  if (l.original) repairDesign(l, tools)
  else if (i >= 6) routeDesign(l, tools, clearance)
  switch (i) {
    case 0:
      road(10)
      if (variation === 'fan' || clearance) {
        for (let x = 0; x <= 30; x += 10) line(x, 0, 15, clearance ? -5 : 5)
      } else if (variation !== 'bare') truss(10, variation === 'low' ? 5 : 10)
      break
    case 1:
      road(15)
      truss(15, variation === 'low' ? 15 : 17.5)
      break
    case 2:
      road(20)
      pen.mat = 'cable'
      for (const x of [20, 40, 60, 80]) line(x < 50 ? 0 : 100, 30, x, 0)
      break
    case 3:
      road(15)
      if (variation !== 'solid') tools.split(30)
      for (const x of [15, 45])
        for (const offset of [-15, 0, 15]) line(x + offset, 0, x, clearance ? -10 : 10)
      if (variation !== 'no drive') {
        pen.mat = 'hydraulic'
        pen.push = variation !== 'pull'
        line(5, -15, 15, 0)
        line(55, -15, 45, 0)
      }
      break
    case 4: {
      if (clearance) {
        pen.both = true
        road(15)
        truss(15, -12.5)
        break
      }
      const height = variation === 'tall' ? 17.5 : 15
      road(15)
      truss(15, height)
      pen.front = 0
      pen.back = -10
      road(15)
      if (variation !== 'bare') truss(15, height)
      break
    }
    case 5: {
      road(20)
      const h = l.anchors.at(-1)!.y
      pen.mat = 'main'
      line(0, h, 120, h, point(60, 30 - h, 5))
      pen.mat = 'cable'
      for (let x = 20; x < 120; x += 20) {
        const n = b.value.nodes.find((n) => n.z === 5 && n.x === x && n.curve)!
        line(x, 0, x, n.y)
      }
    }
  }
  return { l, d: b.value, strokes: tools.strokes }
}

export function trussCase(
  n: number,
  h: number,
  top: Material = 'iron',
  wagons = 2,
  cross = true,
  wind = 5,
) {
  const span = n * 15,
    l = baseLevel(span)
  l.budget = 100000
  l.stock.steel = unlimited
  l.wind = wind
  l.groups = [
    land(wagons < 0 ? 'sport' : 'train', -45, span + 45, 0, Array(Math.max(0, wagons)).fill(250000)),
  ]
  const { b, pen, truss, road } = rig(l)
  road(15)
  pen.cross = cross
  if (h) truss(15, h, top)
  return { l, d: b.value }
}
