import {
  Builder,
  copy,
  defaultPen,
  draw,
  findNode,
  paste,
  toggleSplit,
  type Clipboard,
  type Edit,
  type Pen,
  type Rules,
} from '../core/build'
import {
  byId,
  clamp,
  dist2,
  point,
  round,
  type Design,
  type Joint,
  type Level,
  type Point,
} from '../core/model'
import type { Lens, Pixel } from '../view/camera'
import { splitEditor, type SplitEditor } from './splits'
import { removeInTrack, trackCenter, trackInfo, type Track } from './tracks'

export function lineDistance(mouse: Pixel, a: Pixel, b: Pixel) {
  const u = b.x - a.x,
    v = b.y - a.y
  const t = clamp(((mouse.x - a.x) * u + (mouse.y - a.y) * v) / (u * u + v * v || 1), 0, 1)
  return Math.hypot(a.x + u * t - mouse.x, a.y + v * t - mouse.y)
}

export class Blueprint extends Builder {
  pen: Pen
  readonly middle?: number
  rules: Rules = {}
  repairView = true
  advanced = false
  fine = false
  grid = true
  backGrid = false
  split = false
  sides?: SplitEditor
  start?: Joint
  curveEnd?: Point
  cursor?: Pixel
  snap?: Point
  hover?: Joint
  selection: number[] = []
  rect?: Pixel
  preview?: Edit
  removing?: Edit
  clip?: Clipboard
  flipping = false
  pasting = false
  constructor(l: Level, d: Design) {
    super(l, d)
    this.pen = defaultPen(l)
    this.middle = trackCenter(l)
    if (this.middle !== undefined) {
      const { front, back } = trackInfo(d, this.middle, l.span)
      const extend = l.original && !back.used && front.used
      this.trackMode(extend ? 'back' : front.used === back.used ? 'both' : front.used ? 'front' : 'back')
    }
  }
  get track(): Track | undefined {
    const p = this.pen
    if (this.middle === undefined || !p.mirror || p.front - p.back !== 10) return
    if (p.both) return 'both'
    if (p.back === this.middle) return 'front'
    if (p.front === this.middle) return 'back'
  }
  trackMode(mode: Track) {
    if (this.middle === undefined) return
    this.clear()
    this.pen.mirror = true
    this.pen.both = mode === 'both'
    this.pen.front = this.middle + (mode === 'back' ? 0 : 10)
    this.pen.back = this.pen.front - 10
  }
  private removal(ids: number[], edges?: number[], faces?: number[]) {
    return removeInTrack(
      this.level,
      this.value,
      this.middle ?? 0,
      this.track,
      this.rules,
      ids,
      edges,
      faces,
    )
  }
  clear() {
    if (this.sides) {
      this.advanced = false
      this.sides = undefined
    }
    this.start = undefined
    this.curveEnd = undefined
    this.pasting = false
    this.selection = []
    this.rect = undefined
    this.preview = undefined
    this.removing = undefined
    this.hover = undefined
  }
  get active() {
    return !!(this.sides || this.start || this.pasting || this.curveEnd || this.selection.length)
  }
  editSides(joint?: number, linked = this.pen.mirror) {
    this.clear()
    this.split = false
    this.sides = splitEditor(this.value, this.pen, joint, linked)
    this.advanced = !!this.sides
  }
  get gridSize() {
    return this.fine ? 2.5 : 5
  }
  get z() {
    return this.pen.front
  }
  private inDepth(p: Point) {
    const { front, mirror } = this.pen,
      back = this.pen.back - (this.pen.both ? 10 : 0)
    return mirror ? (p.z - front) * (p.z - back) < 0.1 : Math.abs(p.z - front) < 0.1
  }
  private projectedHits(lens: Lens, mouse: Pixel) {
    const d = this.value,
      map = byId(d.nodes)
    const keys: number[] = [],
      faces: number[] = []
    const { front, back } = this.pen
    const radius = clamp(lens.scale * 0.64, 7, 12)
    for (const e of d.edges) {
      const a = map.get(e.a)!,
        b = map.get(e.b)!
      const cross = !this.pen.mirror && !lens.side && (this.inDepth(a) || this.inDepth(b))
      if ((!cross && (!this.inDepth(a) || !this.inDepth(b))) || e.deck) continue
      if (lineDistance(mouse, lens.project(a), lens.project(b)) <= radius) keys.push(e.id)
    }
    for (const f of d.decks) {
      const [a, b, c, h] = f.corners.map((id) => map.get(id)!)
      if (
        this.pen.both
          ? !this.inDepth(a) || !this.inDepth(h)
          : ![a.z, h.z].includes(front) || (this.pen.mirror && ![a.z, h.z].includes(back))
      )
        continue
      if (
        [
          [a, b],
          [c, h],
        ].some(([x, y]) => lineDistance(mouse, lens.project(x), lens.project(y)) <= radius)
      )
        faces.push(f.id)
    }
    return { keys, faces }
  }
  pointAt(mouse: Pixel, lens: Lens) {
    const pos = lens.plane(mouse.x, mouse.y, this.z)
    const snap = point(round(pos.x, this.gridSize), round(pos.y, this.gridSize), this.z)
    // Keep fine-grid input precise. A nearby off-grid cable point can still be clicked directly.
    const direct = this.value.nodes
      .filter((n) => n.z === this.z)
      .find((n) => {
        const hit = lens.project(n)
        return Math.hypot(hit.x - mouse.x, hit.y - mouse.y) <= clamp(lens.scale * 1.55, 7, 18)
      })
    return { snap, hover: direct ?? findNode(this.value, snap) }
  }
  move(mouse: Pixel | undefined, lens: Lens) {
    this.cursor = mouse
    this.preview = undefined
    this.removing = undefined
    this.hover = undefined
    this.snap = undefined
    if (!mouse) return
    if (this.sides) {
      // Allow picking the marked joint even when the pen is on another plane.
      // In side view the arrows in the panel can reach each coincident joint.
      let radius = clamp(lens.scale * 1.55, 12, 18)
      for (const site of this.sides.sites) {
        for (const joint of site) {
          const hit = lens.project(joint)
          const distance = Math.hypot(hit.x - mouse.x, hit.y - mouse.y)
          if (!hit.visible || distance >= radius) continue
          radius = distance
          this.hover = this.snap = joint
        }
      }
      return
    }
    const { snap, hover } = this.pointAt(mouse, lens)
    // Near edge-on views can put the ray/plane intersection behind the eye.
    if (!lens.project(snap).visible || !Number.isFinite(snap.x + snap.y)) return
    this.snap = this.curveEnd ? snap : (hover ?? snap)
    this.hover = hover
    const d = this.value,
      l = this.level
    if (this.rect) {
      const p = lens.plane(this.rect.x, this.rect.y, this.z)
      const q = lens.plane(mouse.x, mouse.y, this.z)
      this.selection =
        p.distanceTo(q) < 5
          ? []
          : d.nodes
              .filter(
                (n) => this.inDepth(n) && (n.x - p.x) * (n.x - q.x) <= 0 && (n.y - p.y) * (n.y - q.y) <= 0,
              )
              .map((n) => n.id)
    }
    if (this.pasting && this.clip) {
      this.preview = paste(l, d, this.clip, this.snap, this.flipping, this.rules)
    } else if (this.start) {
      if (this.curveEnd || this.pen.mat !== 'main') {
        this.preview = draw(
          l,
          d,
          this.start.id,
          this.curveEnd ?? this.snap,
          this.pen,
          this.rules,
          this.curveEnd ? this.snap : undefined,
        )
      }
    } else if (this.selection.length) {
      this.removing = this.removal(this.selection)
    } else if (hover) {
      if (this.split) this.preview = toggleSplit(l, d, hover.id, this.pen, this.rules)
      else if (!hover.fixed) {
        const ids = this.pen.mirror
          ? d.nodes
              .filter((n) => this.inDepth(n) && Math.hypot(n.x - hover.x, n.y - hover.y) < 0.01)
              .map((n) => n.id)
          : [hover.id]
        this.removing = this.removal(ids)
      }
    } else if (!this.split) {
      const { keys, faces } = this.projectedHits(lens, mouse)
      if (keys.length + faces.length) this.removing = this.removal([], keys, faces)
    }
  }
  select(shift: boolean): string {
    if (!this.snap) return ''
    if (this.pasting || this.split || this.start) {
      if (this.start && this.pen.mat === 'main' && !this.curveEnd) {
        if (this.start.x === this.snap.x) return 'Pick a different position along the riverbank'
        this.curveEnd = this.snap
        return ''
      }
      if (!this.preview) return 'Choose a free joint'
      if (!this.apply(this.preview)) return this.preview.error
      if (!this.pasting && !this.split && !shift)
        this.start = this.pen.mat === 'main' ? undefined : this.preview.end
      this.curveEnd = undefined
    } else {
      this.selection = []
      if (this.hover) this.start = this.hover
      else return 'Click an anchor or joint to start'
    }
    return ''
  }
  duplicate() {
    if (!this.selection.length) return 'Drag a box around the parts to copy'
    const result = copy(this.value, this.selection, this.z)
    if (!result) return 'Include both ends of a beam or all four road corners'
    this.clip = result
    this.clear()
    this.flipping = false
    this.pasting = true
    this.split = false
    return ''
  }
  planes(front: number, back: number) {
    const from = this.start
    this.pen.both = false
    this.pen.front = clamp(front, -500, 500)
    this.pen.back = clamp(back, -500, 500)
    // With mirroring turned off, retain the first joint in its actual
    // plane. The next click may be on a different layer.
    if (!this.pasting) {
      this.clear()
      if (from) {
        this.start = this.pen.mirror ? findNode(this.value, point(from.x, from.y, this.z)) : from
      }
    }
  }
  lane(delta: number) {
    this.planes(this.pen.front + delta, this.pen.back + delta)
  }
}

export function deckConnected(d: Design) {
  const start = d.nodes.find((n) => n.fixed && n.x === 0 && n.y === 0 && n.z === 5)
  if (!start) return false
  const path = new Set([start.id])
  let changed = true
  while (changed) {
    changed = false
    for (const e of d.edges)
      if (e.deck && path.has(e.a) !== path.has(e.b)) {
        path.add(e.a)
        path.add(e.b)
        changed = true
      }
  }
  return d.nodes.some((n) => n.fixed && n.x === 30 && n.y === 0 && n.z === 5 && path.has(n.id))
}
export type Lesson = {
  step: number
  title: string
  body: string
  target?: Point
  focus?: string
  restore?: boolean
  restart?: boolean
}
export function guide(b: Blueprint, failed: boolean): Lesson {
  const d = b.value,
    connected = deckConnected(d)
  const p = (x: number, y = 0) => point(x, y, 5)
  const pen = b.pen
  if (
    !pen.mirror ||
    pen.front !== 5 ||
    pen.back !== -5 ||
    pen.road !== 'auto' ||
    pen.thin ||
    !pen.cross ||
    !b.grid
  )
    return {
      step: connected ? 4 : 2,
      title: 'Return to the tutorial tools',
      body: 'The guide uses mirrored iron beams on a 10 m lane. Reset the tools to keep following the rings. Your bridge stays in place.',
      restore: true,
    }
  const front = byId(d.nodes)
  const customRoad = d.edges.some((e) => {
    if (!e.deck) return false
    const a = front.get(e.a)!,
      c = front.get(e.b)!
    return a.y !== 0 || c.y !== 0 || a.x % 10 !== 0 || Math.abs(c.x - a.x) !== 10
  })
  if (!connected) {
    if (customRoad)
      return {
        step: 2,
        title: 'Build your own route',
        body: 'Join the anchors with road. You can try your own layout, or undo to return to the three guided sections.',
        focus: 'undo',
        restart: true,
      }
    const missing = [0, 10, 20].filter((x) => !hasEdge(d, p(x), p(x + 10), true))
    const segment =
      missing.find((x) => b.start && b.start.y === 0 && (b.start.x === x || b.start.x === x + 10)) ??
      missing[0]
    const reverse = b.start?.x === segment + 10
    const a = p(reverse ? segment + 10 : segment),
      c = p(reverse ? segment : segment + 10)
    if (!d.edges.length && !b.start)
      return {
        step: 1,
        title: 'Start at the left anchor',
        body: 'Click the glowing square. Each stroke builds both sides of your bridge.',
        target: p(0),
      }
    if (b.start && dist2(b.start, a) < 0.01)
      return {
        step: 2,
        title: 'Build the road',
        body: 'Click the next ring, 10 m along. Level iron beams become road automatically.',
        target: c,
      }
    return {
      step: 2,
      title: 'Continue the road',
      body: b.start
        ? 'Right-click to finish this chain. Click the marked joint to continue the road.'
        : 'Click the ring to start the next section. Aim for three 10 m sections.',
      target: a,
    }
  }
  if (!failed && !d.edges.some((e) => !e.deck))
    return {
      step: 3,
      title: 'Test the empty bridge',
      body: 'Choose Simulate. Watch the road joints before you send the car. A collapse is part of the lesson.',
      focus: 'test',
    }
  if (customRoad && failed && !d.edges.some((e) => !e.deck))
    return {
      step: 4,
      title: 'Support the moving joints',
      body: 'Connect the ends of each road section to a point above them. Link the tops, then simulate again. You can also restart with the guided layout.',
      restart: true,
    }
  const pieces: [[number, number], [number, number]][] = []
  for (const x of [0, 10, 20]) {
    pieces.push(
      [
        [x, 0],
        [x + 5, 10],
      ],
      [
        [x + 5, 10],
        [x + 10, 0],
      ],
    )
  }
  pieces.push(
    [
      [25, 10],
      [15, 10],
    ],
    [
      [15, 10],
      [5, 10],
    ],
  )
  const standard = [0, 10, 20].every((x) => hasEdge(d, p(x), p(x + 10)))
  if (standard)
    for (const [i, piece] of pieces.entries()) {
      let a = p(...piece[0]),
        c = p(...piece[1])
      if (hasEdge(d, a, c)) continue
      if ((!findNode(d, a) && findNode(d, c)) || (b.start && dist2(b.start, c) < 0.01)) [a, c] = [c, a]
      const end = b.start && dist2(b.start, a) < 0.01
      const cancel = b.start && !end
      return {
        step: 4,
        title: i < 6 ? 'Brace the joints' : 'Tie the tops together',
        body: cancel
          ? 'Right-click to finish this chain. Start the next beam at the marked joint.'
          : i < 6
            ? 'Follow the rings to make three triangles. A triangle keeps its shape when the road pulls down.'
            : 'Connect the three peaks with two horizontal beams. The triangles can now share the load.',
        target: end ? c : a,
      }
    }
  return {
    step: 5,
    title: 'Try the load test',
    body: 'Choose Simulate to see if the bridge supports itself. If it holds, send the car across.',
    focus: 'test',
  }
}
function hasEdge(d: Design, a: Point, b: Point, deck = false) {
  const x = findNode(d, a)?.id,
    y = findNode(d, b)?.id
  return d.edges.some((e) => (!deck || e.deck) && ((e.a === x && e.b === y) || (e.b === x && e.a === y)))
}
