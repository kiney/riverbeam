import { Box3, Vector3 as V } from 'three'
import { departure } from '../core/alignment'
import {
  byId,
  clamp,
  rail,
  vehicleSpecs,
  type Design,
  type Edge,
  type Level,
  type Point,
} from '../core/model'
import { memberSections, profiles, routeOffset, type LandVehicle } from '../core/profiles'
import { SegmentQuery } from '../core/segment'
import type { Simulation } from '../physics/simulation'

const ride = (type: LandVehicle) => (rail(type) ? 0.27 : 0)

export interface Conflict {
  edge: Edge
  path: Passage
  vehicle: LandVehicle
  at: V
  from: V
  to: V
  radius: number
  observed?: { tick: number; point: V }
}

// End-on outline shared by the cross section, the snapshot of an actual
// strike, and the portals in the angled view. Merge adjoining equal widths.
function envelope(boxes: Box3[], lift = 0) {
  const heights = [...new Set(boxes.flatMap(({ min, max }) => [min.y, max.y]))].sort((a, b) => a - b)
  const right: { y: number; z: number }[] = []
  for (let i = 1; i < heights.length; i++) {
    const lo = heights[i - 1],
      hi = heights[i]
    const z = Math.max(...boxes.filter((b) => b.min.y <= lo && b.max.y >= hi).map((b) => b.max.z))
    if (right.at(-1)?.z === z) right.pop()
    else right.push({ y: lo + lift, z })
    right.push({ y: hi + lift, z })
  }
  return {
    outline: [
      ...right,
      ...right
        .slice()
        .reverse()
        .map(({ y, z }) => ({ y, z: -z })),
    ],
    top: heights.at(-1)! + lift,
    halfWidth: Math.max(...right.map((p) => p.z)),
  }
}

export function bodyEnvelope(type: LandVehicle) {
  return envelope(profiles[type], ride(type))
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
  profile: ReturnType<typeof envelope>
  start = 0
  end: number

  constructor(
    public group: number,
    public type: LandVehicle,
    public origin: V,
    target: V,
    wagons: number,
    span: number,
    public liftHeight = 0,
  ) {
    this.length = this.end = this.forward.subVectors(target, origin).length()
    this.forward.normalize()
    this.side.set(-this.forward.z, 0, this.forward.x).normalize()
    this.up.crossVectors(this.side, this.forward).normalize()
    // Limit the drawing to the bridge on straight through routes. The
    // intersection test still covers the approaches and trailing wagons.
    if (liftHeight) {
      // During a stop the same vehicle moves vertically. Keep its heading
      // and sweep each body section between the two stopping heights.
      this.length = 0
      this.start = -vehicleSpecs[type].length / 2 - 12 * wagons
      this.end = vehicleSpecs[type].length / 2
    } else if (Math.abs(this.forward.x) > 1e-6) {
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
        box.max.y += liftHeight
        box.min.x += first
        box.max.x += last
        if (rail(vehicle)) box.translate(new V(0, ride(vehicle), 0))
        this.sections.push({ box, vehicle })
      }
    }
    add(type, 0, this.length)
    if (wagons) add('wagon', -12 * wagons, this.length - 12)

    this.profile = envelope(this.sections.map((s) => s.box))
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
    const sections = memberSections(edge.mat, edge.thin)
    const margin = sections.reduce((r, s) => Math.max(r, s.radius), 1)
    if (
      Math.min(from.y, to.y) > this.profile.top + margin ||
      Math.max(from.y, to.y) < -margin ||
      Math.min(from.z, to.z) > this.profile.halfWidth + margin ||
      Math.max(from.z, to.z) < -this.profile.halfWidth - margin
    )
      return
    for (const { start, end, radius } of sections) {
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
  private cache = new WeakMap<Design | Edge[], Conflict[]>()
  private query = new SegmentQuery()
  constructor(level: Level) {
    const scheduled = new Set(level.phases.flatMap((p) => (p.type === 'traffic' ? p.groups : [])))
    for (const i of scheduled) {
      const g = level.groups[i]
      if (!g || g.type === 'ship') continue
      const offset = routeOffset(g)
      for (let j = 1; j < g.points.length; j++) {
        const target = g.points[j]
        const a = new V().copy(departure(g.points[j - 1])).add(offset),
          b = new V().copy(target).add(offset)
        if (Math.hypot(a.x - b.x, a.z - b.z) < 1e-6) continue
        this.paths.push(new Passage(i, g.type, a, b, g.wagons.length, level.span))
        if (target.event?.type === 'lift') {
          const low = b.clone()
          low.y = Math.min(target.y, target.event.to)
          const facing = new V(b.x - a.x, 0, b.z - a.z).add(low)
          this.paths.push(
            new Passage(
              i,
              g.type,
              low,
              facing,
              g.wagons.length,
              level.span,
              Math.abs(target.event.to - target.y),
            ),
          )
        }
      }
    }
  }
  // Drafts and previews are immutable construction transactions. Count
  // an obstructing member once, even when several vehicles would hit it.
  inspect(d: Design, added?: Edge[]) {
    // A stroke preview changes with the mouse. Only scan the members
    // it adds, and leave the full draft's forecast available separately.
    const key = added ?? d
    const existing = this.cache.get(key)
    if (existing) return existing
    const hits: Conflict[] = []
    const nodes = byId(d.nodes)
    for (const edge of added ?? d.edges) {
      if (edge.deck) continue
      for (const passage of this.paths) {
        const hit = passage.conflict(edge, nodes.get(edge.a)!, nodes.get(edge.b)!, this.query)
        if (!hit) continue
        hits.push(hit)
        break
      }
    }
    this.cache.set(key, hits)
    return hits
  }

  // The actual strike can be on a different vehicle, or on a member that
  // was clear at rest. Preserve the measured cross section, leaving the
  // cached static warnings unmodified for future edits and undo.
  observe(sim: Simulation) {
    const impact = sim.collision
    if (!impact?.contact || !impact.vehicle) return
    const { vehicle, contact, link, tick } = impact
    const phase = sim.level.phases[impact.phase - 1]
    const d = sim.design,
      edge = d.edges.find((e) => e.id === link.edge)
    if (!edge || phase?.type !== 'traffic') return
    const group = phase.groups.flatMap((i) => [i, ...sim.level.groups[i].wagons.map(() => i)])[
      contact.bodyIndex
    ]
    const distance = (path: Passage) => {
      const { x, y, z } = path.local(impact.point)
      if (path.liftHeight)
        return Math.hypot(x - clamp(x, path.start, path.end), y - clamp(y, 0, path.liftHeight), z)
      return Math.hypot(x - clamp(x, 0, path.length), y, z)
    }
    const path = this.paths.filter((p) => p.group === group).sort((a, b) => distance(a) - distance(b))[0]
    if (!path) return
    // A long cable is a chain of links. Map its contact back to the
    // corresponding fraction of the original, straight construction edge.
    const chain = sim.bridge.links.filter((l) => l.edge === edge.id)
    const u = (chain.indexOf(link) + contact.along) / chain.length
    const nodes = byId(d.nodes)
    const point = new V().lerpVectors(nodes.get(edge.a)!, nodes.get(edge.b)!, u)
    const lift = new V(0, ride(vehicle), 0)
    const risks = this.inspect(d).slice()
    let index = risks.findIndex((r) => r.edge.id === edge.id)
    if (index < 0) index = risks.length
    risks[index] = {
      edge,
      path,
      vehicle,
      at: point,
      radius: contact.radius,
      from: contact.from.clone().add(lift),
      to: contact.to.clone().add(lift),
      observed: { tick, point: contact.point.clone().add(lift) },
    }
    return { point, tick, edge: edge.id, vehicle, risks, index }
  }
}
