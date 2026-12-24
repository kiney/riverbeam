import { Vector3 as V } from 'three'
import {
  assignedSide,
  clamp,
  cableParticles,
  dist,
  key,
  movesRight,
  properties,
  type Design,
  type Edge,
  type Level,
  type Material,
  type Point,
} from '../core/model'
import { terrainHit } from '../core/terrain'
import { upperRoad } from '../core/alignment'

export const STEP = 0.02
export const GRAVITY = 0.00392
export class Particle extends V {
  prev = new V()
  v = new V()
  // Velocity snapshot shared by all constraints in one Jacobi round.
  q = new V()
  constructor(
    p: Point,
    public mass = 0.01,
    public fixed = false,
    public node = 0,
  ) {
    super(p.x, p.y, p.z)
    this.prev.copy(this)
  }
}
type Kind = Material | 'body' | 'coupler'
export class Link {
  rest: number
  length0: number
  period: number
  k: number
  limit: number
  width: number
  rope: boolean
  private readonly bed?: V
  stoneBreak?: { a: V; b: V; velocity: V }
  broken = 0
  stress = 0
  peak = 0
  peakTick = 0
  peakPhase = 0
  faces: Surface[] = []
  constructor(
    public a: Particle,
    public b: Particle,
    public kind: Kind,
    public thin = false,
    public edge = 0,
    public push = false,
  ) {
    this.rest = this.length0 = dist(a, b)
    const p = kind === 'body' || kind === 'coupler' ? properties.steel : properties[kind]
    this.period = p.period
    this.rope = kind === 'main' || kind === 'cable'
    if (kind === 'stone') this.bed = new V().subVectors(b, a)
    this.k = this.rope ? 0.5 : this.bed ? 0.15 : 0.2
    this.limit = kind === 'body' ? 1e6 : kind === 'coupler' ? 0.4 : p.tolerance * (thin ? 0.75 : 1)
    this.width = p.drag - (thin ? 0.15 : 0)
  }
  correct() {
    const a = this.a,
      b = this.b
    if (a.fixed && b.fixed) return
    const x = b.x - a.x + (b.q.x - a.q.x),
      y = b.y - a.y + (b.q.y - a.q.y),
      z = b.z - a.z + (b.q.z - a.q.z)
    const length = Math.sqrt(x * x + y * y + z * z)
    if (!length || (this.rope && length <= this.rest) || (this.bed && length >= this.rest)) return
    const f = (this.k * (length - this.rest)) / length
    const fa = a.fixed ? 0 : b.fixed ? f : (f * b.mass) / (a.mass + b.mass),
      fb = f - fa
    a.v.x += x * fa
    a.v.y += y * fa
    a.v.z += z * fa
    b.v.x -= x * fb
    b.v.y -= y * fb
    b.v.z -= z * fb
    if (this.bed) {
      // A seated block resists sliding across its bed. Project the offset
      // from its laid position onto the current cross section. Cap static
      // friction by the compressive reaction so a gap transmits no force.
      normal.set(x, y, z).multiplyScalar(1 / length)
      tangent.copy(this.bed).addScaledVector(normal, -normal.dot(this.bed))
      tangent.multiplyScalar(this.k).clampLength(0, -0.3 * f * length)
      a.v.addScaledVector(tangent, -fa / f)
      b.v.addScaledVector(tangent, fb / f)
    }
  }
  check(tick: number, phase: number) {
    const a = this.a,
      b = this.b
    const x = b.x - a.x + (b.v.x - a.v.x),
      y = b.y - a.y + (b.v.y - a.v.y),
      z = b.z - a.z + (b.v.z - a.v.z)
    const e = Math.sqrt(x * x + y * y + z * z) - this.rest
    this.stress = clamp(e / this.limit, this.rope ? 0 : -1, this.bed ? 0 : 1)
    if (Math.abs(this.stress) > Math.abs(this.peak)) {
      this.peak = this.stress
      this.peakTick = tick
      this.peakPhase = phase
    }
    // A small opening can close again. After 10 cm the stone falls out.
    return e > (this.bed ? 0.1 : this.limit) || (!this.rope && e < -this.limit)
  }
  drive(open: boolean) {
    const ratio = this.rest / this.length0
    const delta = 0.1 * (0.35 - Math.abs(ratio - (this.push ? 1.25 : 0.75)))
    if (open) {
      if (this.push ? ratio >= 1.499 : ratio <= 0.501) return false
      this.rest = this.push
        ? Math.min(this.length0 * 1.5, this.rest + delta)
        : Math.max(this.length0 * 0.5, this.rest - delta)
    } else {
      if (this.rest === this.length0) return false
      this.rest = this.push
        ? Math.max(this.length0, this.rest - delta)
        : Math.min(this.length0, this.rest + delta)
    }
    return true
  }
}

export type Corners = [Particle, Particle, Particle, Particle]
export class Surface {
  active = true
  normal = new V()
  area = 0
  constructor(
    public points: Corners,
    public deck = 0,
  ) {}
  update() {
    const [a, b, c, d] = this.points
    this.normal.crossVectors(diff.subVectors(b, a), diag.subVectors(c, a))
    this.area = (this.normal.length() + temp.crossVectors(diag, diff.subVectors(d, a)).length()) * 0.5
    this.normal.normalize()
  }
}
const diff = new V(),
  diag = new V(),
  temp = new V(),
  normal = new V(),
  delta = new V(),
  tangent = new V(),
  relative = new V()
export function integrate(p: Particle, l: Level, gravity = GRAVITY, quake = 0) {
  if (p.fixed) {
    p.v.set(0, 0, 0)
    return
  }
  p.v.x += quake
  p.v.z += quake
  p.v.y -= gravity
  p.v.multiplyScalar(0.99999)
  p.prev.copy(p)
  let remain = 1
  for (let i = 0; i < 10; i++) {
    delta.copy(p.v).multiplyScalar(remain)
    if (p.y > 120 + Math.abs(delta.y)) {
      p.add(delta)
      return
    }
    const t = terrainHit(l, p, delta, normal)
    if (t > 1) {
      p.add(delta)
      return
    }
    p.addScaledVector(delta, t).addScaledVector(normal, 0.01)
    const vn = p.v.dot(normal)
    if (vn >= 0) break
    tangent.copy(p.v).addScaledVector(normal, -vn)
    const friction = Math.min(1, (-0.4 * vn) / (tangent.length() || 1))
    p.v.addScaledVector(normal, -1.2 * vn).addScaledVector(tangent, -friction)
    remain *= 1 - t
  }
}
export function submerged(a: number, b: number, water: number) {
  if (a < water) return b < water ? 1 : (water - a) / (b - a)
  return b >= water ? 0 : (water - b) / (a - b)
}

export function surfaceDrag(s: Surface, l: Level, body = false) {
  s.update()
  const n = s.normal
  for (let i = 0; i < 4; i++) {
    const p = s.points[i]
    if (p.fixed) continue
    const f =
      submerged(p.y, s.points[(i + 1) % 4].y, l.water) * submerged(p.y, s.points[(i + 3) % 4].y, l.water)
    const density = 1.29 + 998.71 * f
    const b = p.v.dot(n) + n.z * STEP * (p.y <= l.water ? l.current : l.wind)
    if (body && b <= 0) continue
    p.v.addScaledVector(
      n,
      -Math.sign(b) * Math.min(Math.abs(b), (s.area * density * b * b) / (16 * p.mass)),
    )
  }
}
function endpointDrag(p: Particle, link: Link, l: Level) {
  if (p.fixed) return
  relative.copy(p.q)
  relative.z += STEP * (p.y <= l.water ? l.current : l.wind)
  const speed = relative.length()
  if (!speed) return
  const area = 2 * link.rest * link.width
  const rho = p.y < l.water ? 1000 : 1.29
  const drag = (area * rho * temp.crossVectors(tangent, relative).lengthSq()) / (8 * p.mass)
  p.v.addScaledVector(relative, -drag / speed)
}

export class Network {
  particles: Particle[] = []
  links: Link[] = []
  rounds: Link[][] = Array.from({ length: 32 }, () => [])
  active: number[] = []
  add(link: Link) {
    this.links.push(link)
    for (let i = 0; i < 32; i += link.period) this.rounds[i].push(link)
    this.active = this.rounds.flatMap((ls, i) => (ls.length ? [i] : []))
    return link
  }
  snapshot() {
    for (const p of this.particles) p.q.copy(p.v)
  }
  solve(tick: number, phase = 0) {
    for (const i of this.active) {
      this.snapshot()
      for (const link of this.rounds[i]) if (!link.broken) link.correct()
    }
    const breaks: Link[] = []
    for (const link of this.links) {
      if (!link.broken && link.check(tick, phase)) breaks.push(link)
    }
    for (const link of breaks) {
      link.broken = tick
      // Capture the displaced rib for falling blocks, including in replays
      // that skip over the instant of separation.
      if (link.kind === 'stone')
        link.stoneBreak = {
          a: new V().copy(link.a),
          b: new V().copy(link.b),
          velocity: new V().lerpVectors(link.a.v, link.b.v, 0.5).multiplyScalar(1 / STEP),
        }
      for (const face of link.faces) face.active = false
    }
    return breaks
  }
}
export interface Split {
  left: Particle
  right: Particle
  distance: number
}
export class Structure extends Network {
  private readonly assigned = new Map<number, Edge>()
  nodes = new Map<number, Particle>()
  decks: Surface[] = []
  readonly drivingSurfaces: Surface[]
  readonly upper?: ReturnType<typeof upperRoad>
  joints: Particle[] = []
  splits: Split[] = []
  peak = 0
  peakLink?: Link
  constructor(d: Design, level?: Level) {
    super()
    for (const n of d.nodes) {
      const p = new Particle(n, 0.01, n.fixed, n.id)
      this.particles.push(p)
      this.nodes.set(n.id, p)
      if (n.split) this.joints.push(p)
    }
    const byPair = new Map<string, Link>()
    for (const e of d.edges) {
      if (!e.deck && (e.sideA || e.sideB)) this.assigned.set(e.id, e)
      const a = this.nodes.get(e.a)!,
        b = this.nodes.get(e.b)!
      const mu = properties[e.mat].mass * (e.thin ? 0.75 : 1),
        length = dist(a, b)
      if (e.mat === 'cable') {
        const count = cableParticles(length),
          mass = (mu * length) / count
        let last = a
        for (let i = 1; i < count - 1; i++) {
          const p = new Particle(temp.lerpVectors(a, b, i / (count - 1)), mass)
          this.particles.push(p)
          this.add(new Link(last, p, 'cable', false, e.id))
          last = p
        }
        this.add(new Link(last, b, 'cable', false, e.id))
        a.mass += mass / 2
        b.mass += mass / 2
      } else {
        const link = this.add(new Link(a, b, e.mat, e.thin, e.id, e.push))
        a.mass += (mu * length) / 2
        b.mass += (mu * length) / 2
        byPair.set(key(e.a, e.b), link)
      }
    }
    for (const f of d.decks) {
      const pts = f.corners.map((id) => this.nodes.get(id)!) as Corners
      const surface = new Surface(pts, f.id)
      this.decks.push(surface)
      for (let i = 0; i < 4; i++) {
        const a = pts[i]
        a.mass += properties[f.mat].mass * dist(a, pts[i ^ 1])
        for (let j = i + 1; j < 4; j++) {
          const b = pts[j],
            k = key(a.node, b.node)
          let link = byPair.get(k)
          if (!link) {
            link = this.add(new Link(a, b, f.mat))
            byPair.set(k, link)
          }
          link.faces.push(surface)
        }
      }
    }
    // The flyovers end exactly at the banks. Only the player's decks can
    // support traffic in the gap. Static surfaces never enter the link solve.
    this.drivingSurfaces = this.decks
    this.upper = level && upperRoad(level)
    if (level && this.upper) {
      const { y, z, reach } = this.upper
      const corner = (x: number, offset: number) => new Particle({ x, y, z: z + offset }, Infinity, true)
      const approach = (a: number, b: number) =>
        new Surface([corner(a, 5), corner(b, 5), corner(b, -5), corner(a, -5)])
      this.drivingSurfaces = [...this.decks, approach(-reach, 0), approach(level.span, level.span + reach)]
    }
  }
  step(l: Level, tick: number, phase: number, quake = 0, gravity = GRAVITY) {
    for (const p of this.particles) integrate(p, l, gravity, quake)
    for (const deck of this.decks) if (deck.active) surfaceDrag(deck, l)
    this.snapshot()
    for (const link of this.links) {
      if (link.broken || (!link.edge && link.faces.some((f) => f.active))) continue
      tangent.subVectors(link.b, link.a).normalize()
      endpointDrag(link.a, link, l)
      endpointDrag(link.b, link, l)
    }
    const breaks = this.solve(tick, phase)
    for (const link of this.links) {
      if (Math.abs(link.peak) > this.peak) {
        this.peak = Math.abs(link.peak)
        this.peakLink = link
      }
    }
    return breaks
  }
  split() {
    for (const p of this.joints) {
      if (this.splits.some((s) => s.left === p)) continue
      p.mass /= 2
      const right = new Particle(p, p.mass, false, p.node)
      right.v.copy(p.v)
      right.prev.copy(p.prev)
      this.particles.push(right)
      this.splits.push({ left: p, right, distance: 0 })
      for (const link of this.links) {
        if (link.a !== p && link.b !== p) continue
        // All links of a cable share one edge ID. Resolve only the end at this joint.
        const edge = this.assigned.get(link.edge)
        const side = edge && assignedSide(edge, p.node)
        if (link.a === p && movesRight(p, link.b, side)) link.a = right
        if (link.b === p && movesRight(p, link.a, side)) link.b = right
      }
      for (const face of this.decks) {
        const i = face.points.indexOf(p)
        if (i !== -1 && movesRight(p, face.points[i ^ 1])) face.points[i] = right
      }
    }
  }
  lock() {
    let count = 0
    this.splits = this.splits.filter((s) => {
      const a = s.left,
        b = s.right
      diff.subVectors(b, a).add(b.v).sub(a.v)
      s.distance = diff.length()
      if (s.distance >= 0.05) {
        if (s.distance < 2) {
          diff.normalize()
          a.v.addScaledVector(diff, 0.01)
          b.v.addScaledVector(diff, -0.01)
        }
        return true
      }
      a.lerp(b, b.mass / (a.mass + b.mass))
      a.v.lerp(b.v, b.mass / (a.mass + b.mass))
      a.mass += b.mass
      for (const link of this.links) {
        if (link.a === b) link.a = a
        if (link.b === b) link.b = a
      }
      for (const face of this.decks) {
        const i = face.points.indexOf(b)
        if (i !== -1) face.points[i] = a
      }
      this.particles.splice(this.particles.indexOf(b), 1)
      count++
      return false
    })
    return count
  }
}
