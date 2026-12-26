import {
  type Bill,
  type Deck,
  type Design,
  type Edge,
  type Joint,
  type Level,
  type Material,
  type Point,
  type Quad,
  type SplitSide,
  bill,
  byId,
  clamp,
  dist,
  dist2,
  startingDesign,
  key,
  lerp,
  metal,
  point,
  properties,
  round,
  unlimited,
} from './model'
import { buried } from './terrain'
import { followsRoad } from './alignment'

export interface Pen {
  mat: Material
  front: number
  back: number
  mirror: boolean
  both?: boolean
  cross: boolean
  thin: boolean
  push: boolean
  road: 'auto' | 'on' | 'off'
}
export function defaultPen(l: Level): Pen {
  const z = Math.max(...l.anchors.map((a) => a.z), -1000)
  const front = z === -1000 ? 5 : z
  return {
    mat: 'iron',
    front,
    back: front - 10,
    mirror: true,
    cross: true,
    thin: false,
    push: true,
    road: 'auto',
  }
}
export interface Rules {
  freeBudget?: boolean
  freeStock?: boolean
  allTools?: boolean
}
export const allowance = (l: Level, m: Material, r: Rules = {}) =>
  r.allTools ? unlimited : l.stock[m] && r.freeStock ? unlimited : (l.stock[m] ?? 0)
export type Edit = {
  ok: boolean
  error: string
  draft: Design
  cost: number
  used: Bill['used']
  price: number
  added: Edge[]
  removed: Edge[]
  end?: Joint
}
export function findNode(d: Design, p: Point, curve = false) {
  return d.nodes.find((n) => dist2(p, n) < (curve && n.curve ? 1.25 ** 2 : 25))
}

export const hasEndpoints = (e: Edge, ids: number[]) => ids.includes(e.a) && ids.includes(e.b)
export function sides(deck: Deck) {
  const [a, b, c, d] = deck.corners
  return [key(a, b), key(c, d)]
}

// Each transaction owns its arrays. Existing nodes and edges are never mutated.
// Invalid previews can be inspected but cannot enter the undo history.
class Transaction {
  draft: Design
  nodes: Map<number, Joint>
  pairs: Map<string, Edge>
  error = ''
  end?: Joint
  constructor(
    readonly level: Level,
    readonly original: Design,
  ) {
    this.draft = {
      next: original.next,
      nodes: original.nodes.slice(),
      edges: original.edges.slice(),
      decks: original.decks.slice(),
    }
    this.nodes = byId(this.draft.nodes)
    this.pairs = new Map(original.edges.map((e) => [key(e.a, e.b), e]))
  }
  fail(message: string): never {
    throw new Refusal(message)
  }
  node(p: Point, curve = false) {
    const found = findNode(this.draft, p, curve)
    if (found) return found
    if (buried(this.level, p)) this.fail('That joint is below ground')
    const n: Joint = { id: this.draft.next++, x: p.x, y: p.y, z: p.z, curve }
    this.draft.nodes.push(n)
    this.nodes.set(n.id, n)
    return n
  }
  // Opposite deck lanes may share one longitudinal edge.
  edge(a: Joint, b: Joint, m: Material, thin = false, push = false, deck = false, required = false) {
    const k = key(a.id, b.id),
      length = dist(a, b)
    if (a === b || length < 1e-6) this.fail('Move at least 5 m from the start')
    if (!deck && a.fixed && b.fixed) {
      if (required) this.fail('Both ends are fixed')
      return
    }
    const existing = this.pairs.get(k)
    if (existing) {
      if (deck && (!existing.deck || existing.mat !== m)) this.fail('Match the material of the shared road')
      if (required && existing.mat !== m) this.fail('Remove the existing beam first')
      return
    }
    const limit = properties[m].limit * (thin && !required ? 10 / 9 : 1)
    if (length >= limit)
      this.fail((thin && !required ? 'Brace' : properties[m].name) + ' too long · under ' + limit + ' m')
    if (!deck && (metal(m) || m === 'stone') && this.overlaps(a, b)) {
      if (required) this.fail('The road already braces this joint')
      return
    }
    const e: Edge = {
      id: this.draft.next++,
      a: a.id,
      b: b.id,
      mat: m,
      thin,
      push: push && m === 'hydraulic',
      deck,
    }
    this.draft.edges.push(e)
    this.pairs.set(k, e)
    return e
  }
  overlaps(a: Joint, b: Joint) {
    const dx = b.x - a.x,
      dy = b.y - a.y,
      len = Math.hypot(dx, dy)
    const overlapsAt = (id: number) =>
      this.draft.edges.some((e) => {
        if (!e.deck || (e.a !== id && e.b !== id)) return false
        const u = this.nodes.get(e.a)!,
          v = this.nodes.get(e.b)!
        return (
          len < 1e-6 ||
          Math.abs(dx * (u.x - v.x) + dy * (u.y - v.y)) > 0.9 * len * Math.hypot(u.x - v.x, u.y - v.y)
        )
      })
    return overlapsAt(a.id) && overlapsAt(b.id)
  }
  road(a: Joint, b: Joint, c: Joint, d: Joint, m: Material) {
    const ends = [a, b, c, d]
    const corners = ends.map((n) => n.id) as Quad
    if (new Set(corners).size !== 4) this.fail('The road needs four distinct corners')
    if (ends.every((n) => n.fixed)) this.fail('At least one corner must be free')
    if (ends.some((n) => n.curve)) this.fail('Use a hanger to reach the main cable')
    if (dist(a, c) >= 25 || dist(b, d) >= 25) this.fail('Road diagonal too long · under 25 m')
    if (this.draft.decks.some((f) => f.corners.every((id) => corners.includes(id)))) return
    this.draft.edges = this.draft.edges.filter((e) => {
      if (e.deck || !hasEndpoints(e, corners)) return true
      this.pairs.delete(key(e.a, e.b))
      return false
    })
    this.edge(a, b, m, false, false, true)
    this.edge(d, c, m, false, false, true)
    this.draft.decks.push({ id: this.draft.next++, corners, mat: m })
  }
  cable(start: Joint, end: Joint, control: Point) {
    const [a, b] = start.x < end.x ? [start, end] : [end, start]
    if (a.x === b.x) this.fail('Choose anchors with different horizontal positions')
    const cx = clamp(control.x, a.x, b.x)
    const bez = (x: number, y: number, z: number, t: number) => lerp(lerp(x, y, t), lerp(y, z, t), t)
    let prev = a
    for (let x = round(a.x, 10) + 10; x <= b.x - 10; x += 10) {
      let lo = 0,
        hi = 1
      for (let i = 0; i < 48; i++) {
        const mid = (lo + hi) / 2
        if (bez(a.x, cx, b.x, mid) < x) lo = mid
        else hi = mid
      }
      const t = (lo + hi) / 2
      const p = this.node(point(x, bez(a.y, control.y, b.y, t), bez(a.z, control.z, b.z, t)), true)
      this.edge(prev, p, 'main', false, false, false, true)
      prev = p
    }
    this.edge(prev, b, 'main', false, false, false, true)
  }
  draw(startId: number, target: Point, pen: Pen, control?: Point) {
    const a = this.nodes.get(startId)
    if (!a) this.fail('Start on an existing joint')
    const b = this.node(target),
      m = pen.mat
    this.end = b
    if (a === b) this.fail('Move at least 5 m from the start')
    const road =
      (m === 'iron' || m === 'steel') &&
      (pen.road === 'on' || (pen.road === 'auto' && pen.mirror && followsRoad(this.level, a, b)))
    const mirror = pen.mirror && pen.back !== pen.front
    if (road && (!mirror || pen.front - pen.back !== 10 || a.z !== pen.front || b.z !== pen.front))
      this.fail('Roads need a mirrored 10 m lane')
    const d = mirror ? this.node({ ...a, z: pen.back }) : null,
      c = mirror ? this.node({ ...b, z: pen.back }) : null
    if (road && d && c) this.road(a, b, c, d, m)
    else if (m === 'main') {
      if (!control) this.fail('Click once more to shape the curve')
      this.cable(a, b, control)
      if (d && c) this.cable(d, c, { ...control, z: pen.back })
    } else {
      const thin = pen.thin && metal(m)
      this.edge(a, b, m, thin, pen.push, false, true)
      if (c && d) {
        this.edge(d, c, m, thin, pen.push, false, true)
        if (metal(m)) {
          this.edge(a, d, m, true)
          this.edge(b, c, m, true)
          if (pen.cross) {
            this.edge(a, c, m, true)
            this.edge(d, b, m, true)
          }
        }
      }
    }
  }
  remove(nodes: Set<number>, edges: Set<number>, faces: Set<number>) {
    const gone = new Set(this.draft.nodes.filter((n) => !n.fixed && nodes.has(n.id)).map((n) => n.id))
    const cut = new Set(this.draft.edges.filter((e) => edges.has(e.id) && e.deck).map((e) => key(e.a, e.b)))
    this.draft.decks = this.draft.decks.filter(
      (f) => !faces.has(f.id) && !f.corners.some((id) => gone.has(id)) && !sides(f).some((k) => cut.has(k)),
    )
    const kept = new Set(this.draft.decks.flatMap(sides))
    this.draft.edges = this.draft.edges.filter((e) =>
      e.deck ? kept.has(key(e.a, e.b)) : !edges.has(e.id) && !gone.has(e.a) && !gone.has(e.b),
    )
  }
  private removesProtectedDeck() {
    const original = this.level.original
    if (!original) return false
    const kept = new Set(this.draft.decks.map((f) => f.id))
    const protectedSides = new Set(
      original.edges.filter((e) => e.deck && e.origin === 'protected').map((e) => key(e.a, e.b)),
    )
    return original.decks.some((f) => !kept.has(f.id) && sides(f).some((side) => protectedSides.has(side)))
  }
  finish(rules: Rules): Edit {
    const d = this.draft,
      prev = this.original
    const referenced = new Set(d.edges.flatMap((e) => [e.a, e.b]))
    d.nodes = d.nodes.filter((n) => n.fixed || referenced.has(n.id))
    const old = byId(prev.edges),
      now = byId(d.edges)
    const added = d.edges.filter((e) => !old.has(e.id)),
      removed = prev.edges.filter((e) => !now.has(e.id))
    const { cost, used } = bill(d)
    if (!this.error) {
      if (
        !added.length &&
        !removed.length &&
        d.edges.every((e, i) => e === prev.edges[i]) &&
        d.decks.length === prev.decks.length &&
        d.nodes.length === prev.nodes.length &&
        d.nodes.every((n, i) => n === prev.nodes[i])
      )
        this.error = 'Nothing to change here'
      else if (removed.some((e) => e.origin === 'protected') || this.removesProtectedDeck())
        this.error = 'Protected · keep the original structure'
      else if (!rules.freeBudget && cost > this.level.budget)
        this.error = 'Over budget by ' + (cost - this.level.budget)
      else
        for (const m of Object.keys(used) as Material[]) {
          const limit = allowance(this.level, m, rules)
          if (used[m]! > limit) {
            this.error = properties[m].name + ' limit exceeded · ' + limit + ' available'
            break
          }
        }
    }
    return {
      ok: !this.error,
      error: this.error,
      draft: d,
      cost,
      used,
      price: cost - bill(prev).cost,
      added,
      removed,
      end: this.end,
    }
  }
}
class Refusal extends Error {}
function change(l: Level, d: Design, rules: Rules, fn: (t: Transaction) => void) {
  const t = new Transaction(l, d)
  try {
    fn(t)
  } catch (e) {
    if (!(e instanceof Refusal)) throw e
    t.error = e.message
  }
  return t.finish(rules)
}
export const draw = (
  l: Level,
  d: Design,
  start: number,
  p: Point,
  pen: Pen,
  rules: Rules = {},
  control?: Point,
) =>
  change(l, d, rules, (t) => {
    t.draw(start, p, pen, control)
    if (!pen.both) return
    // Use one transaction for the two adjacent 10 m frames. The second
    // stroke picks up the centre joints, beam and deck edge of the first.
    const end = t.end!
    const middle = findNode(t.draft, { ...t.nodes.get(start)!, z: pen.back })
    if (!middle || !pen.mirror || pen.front - pen.back !== 10)
      return t.fail('Select both tracks to link the lanes')
    t.draw(
      middle.id,
      { ...end, z: pen.back },
      { ...pen, front: pen.back, back: pen.back - 10 },
      control && { ...control, z: pen.back },
    )
    t.end = end
  })
export function erase(
  l: Level,
  d: Design,
  nodes: number[],
  edges: number[] = [],
  faces: number[] = [],
  rules: Rules = {},
) {
  return change(l, d, rules, (t) => t.remove(new Set(nodes), new Set(edges), new Set(faces)))
}
export function toggleSplit(l: Level, d: Design, id: number, pen: Pen, rules: Rules = {}) {
  return change(l, d, rules, (t) => {
    const a = t.nodes.get(id)
    if (!a || a.fixed || a.curve) return t.fail('Choose a free road or beam joint')
    if (!allowance(l, 'hydraulic', rules)) t.fail('Hydraulics unavailable')
    const b = pen.mirror ? findNode(d, { ...a, z: pen.back }) : null
    const c = pen.both ? findNode(d, { ...a, z: pen.back - 10 }) : null
    const changed = new Set(
      d.nodes.filter((n) => (n === a || n === b || n === c) && !n.fixed && !n.curve).map((n) => n.id),
    )
    if (d.edges.some((e) => e.origin === 'protected' && (changed.has(e.a) || changed.has(e.b))))
      return t.fail('Protected · keep this joint intact')
    t.draft.nodes = d.nodes.map((n) => (changed.has(n.id) ? { ...n, split: !a.split } : n))
    if (a.split) {
      // Joining removes only the assignments at the ends being joined.
      t.draft.edges = d.edges.map((e) => {
        if (changed.has(e.a)) e = withSide(e, 'sideA', 'auto')
        if (changed.has(e.b)) e = withSide(e, 'sideB', 'auto')
        return e
      })
    }
  })
}

function withSide(e: Edge, end: 'sideA' | 'sideB', side: SplitSide | 'auto') {
  if ((e[end] ?? 'auto') === side) return e
  const next = { ...e }
  if (side === 'auto') delete next[end]
  else next[end] = side
  return next
}

export type SplitEnd = { joint: Joint; edge: Edge }

export function assignSplitSide(
  l: Level,
  d: Design,
  ends: readonly SplitEnd[],
  side: SplitSide | 'auto',
  rules: Rules = {},
) {
  return change(l, d, rules, (t) => {
    if (!allowance(l, 'hydraulic', rules)) t.fail('Hydraulics unavailable')
    const indices = new Map(d.edges.map((edge, i) => [edge.id, i]))
    for (const { joint, edge } of ends) {
      const i = indices.get(edge.id)
      if (i === undefined || !t.nodes.get(joint.id)?.split) return t.fail('Choose a split joint')
      const e = t.draft.edges[i]
      if (e.deck || (e.a !== joint.id && e.b !== joint.id)) return t.fail('Choose an attached member')
      t.draft.edges[i] = withSide(e, e.a === joint.id ? 'sideA' : 'sideB', side)
    }
  })
}

export interface Clipboard {
  origin: Point
  nodes: Joint[]
  edges: Edge[]
  decks: Deck[]
}
export function copy(d: Design, ids: number[], front: number): Clipboard | null {
  const decks = d.decks.filter((f) => f.corners.every((id) => ids.includes(id)))
  const shared = new Set(decks.flatMap(sides))
  const edges = d.edges.filter((e) => hasEndpoints(e, ids) && (!e.deck || shared.has(key(e.a, e.b))))
  if (!edges.length) return null
  const map = byId(d.nodes),
    ends = edges.flatMap((e) => [map.get(e.a)!, map.get(e.b)!])
  const mean = (k: 'x' | 'y') => round(ends.reduce((v, n) => v + n[k], 0) / ends.length, 5)
  const x = mean('x'),
    y = mean('y')
  return {
    origin: point(x, y, front),
    nodes: [...new Set(ends)].map((n) => ({ ...n, x: n.x - x, y: n.y - y, z: n.z - front, fixed: false })),
    edges,
    decks,
  }
}
export function paste(l: Level, d: Design, clip: Clipboard, p: Point, flip: boolean, rules: Rules = {}) {
  return change(l, d, rules, (t) => {
    const nodes = new Map<number, Joint>()
    for (const n of clip.nodes) {
      const a = t.node(point(round(p.x, 5) + (flip ? -n.x : n.x), round(p.y, 5) + n.y, p.z + n.z), n.curve)
      if (n.split && !a.fixed && a.id >= d.next) a.split = true
      nodes.set(n.id, a)
    }
    for (const f of clip.decks) {
      const [a, b, c, e] = f.corners.map((id) => nodes.get(id)!)
      t.road(a, b, c, e, f.mat)
    }
    const side = (s: SplitSide) => (flip ? (s === 'left' ? 'right' : 'left') : s)
    for (const e of clip.edges) {
      if (e.deck) continue
      const a = nodes.get(e.a)!,
        b = nodes.get(e.b)!
      const added = t.edge(a, b, e.mat, e.thin, e.push)
      if (!added) continue
      if (a.split && e.sideA) added.sideA = side(e.sideA)
      if (b.split && e.sideB) added.sideB = side(e.sideB)
    }
  })
}

export class History<T> {
  private before: T[] = []
  private after: T[] = []
  constructor(public value: T) {}
  get canUndo() {
    return this.before.length > 0
  }
  get canRedo() {
    return this.after.length > 0
  }
  commit(next: T) {
    if (this.value === next) return
    this.before.push(this.value)
    if (this.before.length > 200) this.before.shift()
    this.value = next
    this.after = []
  }
  undo() {
    if (this.canUndo) {
      this.after.push(this.value)
      this.value = this.before.pop()!
    }
  }
  redo() {
    if (this.canRedo) {
      this.before.push(this.value)
      this.value = this.after.pop()!
    }
  }
}
export class Builder extends History<Design> {
  constructor(
    readonly level: Level,
    design = startingDesign(level),
  ) {
    super(design)
  }
  apply(edit: Edit) {
    if (edit.ok) this.commit(edit.draft)
    return edit.ok
  }
}
