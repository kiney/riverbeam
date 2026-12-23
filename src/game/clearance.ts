import { Box3, Vector3 as V } from 'three'
import { byId, clamp, rail, type Design, type Edge, type Level, type Point } from '../core/model'
import { memberSections, profiles, routeOffset, type LandVehicle } from '../core/profiles'
import { SegmentQuery } from '../core/segment'

export interface Conflict {
  edge: Edge
  path: Passage
  vehicle: LandVehicle
  at: V
  from: V
  to: V
  radius: number
}

// An oriented sweep along one waypoint interval. Targets have the same
// lateral translation as Convoy. The builder assumes a rigid deck and
// nominal ride height. The live test uses the actual moving bodies.
export class Passage {
  forward = new V()
  up = new V()
  side = new V()
  length: number
  sections: { box: Box3; vehicle: LandVehicle }[] = []
  top = 0
  halfWidth = 0
  start = 0
  end: number

  constructor(
    public group: number,
    public type: LandVehicle,
    public origin: V,
    target: V,
    wagons: number,
    span: number,
  ) {
    this.length = this.end = this.forward.subVectors(target, origin).length()
    this.forward.normalize()
    this.side.set(-this.forward.z, 0, this.forward.x).normalize()
    this.up.crossVectors(this.side, this.forward).normalize()
    // Limit the drawing to the bridge on straight through routes. The
    // intersection test still covers the approaches and trailing wagons.
    if (Math.abs(this.forward.x) > 1e-6) {
      const a = -origin.x / this.forward.x
      const b = (span - origin.x) / this.forward.x
      const lo = clamp(Math.min(a, b), 0, this.length)
      const hi = clamp(Math.max(a, b), 0, this.length)
      if (hi > lo) {
        this.start = lo
        this.end = hi
      }
    }
    const add = (vehicle: LandVehicle, first: number, last: number) => {
      for (const shape of profiles[vehicle]) {
        const box = shape.clone()
        box.min.x += first
        box.max.x += last
        if (rail(vehicle)) box.translate(new V(0, 0.27, 0))
        this.top = Math.max(this.top, box.max.y)
        this.halfWidth = Math.max(this.halfWidth, box.max.z)
        this.sections.push({ box, vehicle })
      }
    }
    add(type, 0, this.length)
    if (wagons) add('wagon', -12 * wagons, this.length - 12)
  }
  local(p: Point) {
    const delta = new V().subVectors(p, this.origin)
    return new V(delta.dot(this.forward), delta.dot(this.up), delta.dot(this.side))
  }
  world(x: number, y: number, z: number) {
    return this.origin
      .clone()
      .addScaledVector(this.forward, x)
      .addScaledVector(this.up, y)
      .addScaledVector(this.side, z)
  }

  conflict(edge: Edge, a: Point, b: Point, query: SegmentQuery): Conflict | undefined {
    const from = this.local(a),
      to = this.local(b)
    if (
      Math.min(from.y, to.y) > this.top + 1 ||
      Math.max(from.y, to.y) < -1 ||
      Math.min(from.z, to.z) > this.halfWidth + 1 ||
      Math.max(from.z, to.z) < -this.halfWidth - 1
    )
      return
    for (const { start, end, radius } of memberSections(edge.mat, edge.thin)) {
      const p = new V().lerpVectors(from, to, start),
        q = new V().lerpVectors(from, to, end)
      for (const { box, vehicle } of this.sections) {
        if (query.closest(p, q, box) > radius + 1e-6) continue
        return {
          edge,
          path: this,
          vehicle,
          at: new V().lerpVectors(a, b, start + (end - start) * query.along),
          from: p,
          to: q,
          radius,
        }
      }
    }
  }
}

export class ClearancePlan {
  paths: Passage[] = []
  private cache = new WeakMap<Design, Conflict[]>()
  private query = new SegmentQuery()
  constructor(level: Level) {
    const scheduled = new Set(level.phases.flatMap((p) => (p.type === 'traffic' ? p.groups : [])))
    for (const i of scheduled) {
      const g = level.groups[i]
      if (!g || g.type === 'ship') continue
      const offset = routeOffset(g)
      const points = g.points.map((p) => new V().copy(p).add(offset))
      for (let j = 1; j < points.length; j++) {
        const a = points[j - 1],
          b = points[j]
        if (Math.hypot(a.x - b.x, a.z - b.z) < 1e-6) continue
        this.paths.push(new Passage(i, g.type, a, b, g.wagons.length, level.span))
      }
    }
  }
  // Drafts and previews are immutable construction transactions. Count
  // an obstructing member once, even when several vehicles would hit it.
  inspect(d: Design) {
    const existing = this.cache.get(d)
    if (existing) return existing
    const hits: Conflict[] = []
    const nodes = byId(d.nodes)
    for (const edge of d.edges) {
      if (edge.deck) continue
      for (const passage of this.paths) {
        const hit = passage.conflict(edge, nodes.get(edge.a)!, nodes.get(edge.b)!, this.query)
        if (!hit) continue
        hits.push(hit)
        break
      }
    }
    this.cache.set(d, hits)
    return hits
  }
}
