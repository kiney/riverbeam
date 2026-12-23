import { type Box3, Matrix4, Quaternion, Vector3 as V } from 'three'
import { clamp, type Design } from '../core/model'
import { memberSections, modelOffset, profiles, type LandVehicle } from '../core/profiles'
import { SegmentQuery } from '../core/segment'
import type { Link, Structure } from './network'
import type { Impact, Vehicle } from './vehicles'

// Follow the same forward/up/side basis as Vehicle.frame and VehicleModel.
// A pose is taken at each end of a tick, before applying member reactions.
class Pose {
  center = new V()
  rotation = new Quaternion()
  inverse = new Quaternion()
  private basis = new Matrix4()
  private x = new V()
  private y = new V()
  private z = new V()
  set(body: Vehicle, previous: boolean) {
    const p = (i: number) => (previous ? body.points[i].prev : body.points[i])
    this.center.set(0, 0, 0)
    for (let i = 0; i < 8; i++) this.center.add(p(i))
    this.center.multiplyScalar(1 / 8)
    this.x
      .subVectors(p(0), p(1))
      .add(this.z.subVectors(p(4), p(5)))
      .normalize()
    this.y.crossVectors(this.z.subVectors(p(4), p(0)), this.x).normalize()
    this.z.crossVectors(this.x, this.y).normalize()
    this.rotation.setFromRotationMatrix(this.basis.makeBasis(this.x, this.y, this.z))
    this.inverse.copy(this.rotation).invert()
  }
  between(a: Pose, b: Pose, t: number) {
    this.center.lerpVectors(a.center, b.center, t)
    this.rotation.slerpQuaternions(a.rotation, b.rotation, t)
    this.inverse.copy(this.rotation).invert()
  }
  local(world: V, out: V, lift: number) {
    out.copy(world).sub(this.center).applyQuaternion(this.inverse)
    out.y -= lift
  }
  world(local: V, lift: number) {
    const out = local.clone()
    out.y += lift
    return out.applyQuaternion(this.rotation).add(this.center)
  }
}

interface Strike {
  body: Vehicle
  link: Link
  start: number
  end: number
  along: number
  time: number
  radius: number
  box: Box3
  local: V
  normal: V
  weights: number[]
  vehicle: LandVehicle
}

// Share the reaction over the eight body masses. The trilinear weights
// sum to one, and their moment follows the contact rather than the centre.
function weights(body: Vehicle, p: V, lift: number) {
  const x = clamp(0.5 - p.x / body.specs.length, 0, 1)
  const y = clamp(0.5 + (p.y + lift) / body.specs.height, 0, 1)
  const z = clamp(0.5 + p.z / body.specs.width, 0, 1)
  return body.points.map((_, i) => (i & 1 ? x : 1 - x) * (i & 2 ? y : 1 - y) * (i & 4 ? z : 1 - z))
}

function react(hit: Strike) {
  const {
    body,
    link: { a, b },
    along: u,
    normal: n,
    local,
    weights: w,
  } = hit
  const wa = 1 - u,
    wb = u
  const ia = a.fixed ? 0 : wa / a.mass,
    ib = b.fixed ? 0 : wb / b.mass
  const memberMassInv = wa * ia + wb * ib
  const rel = new V().addScaledVector(a.v, -wa).addScaledVector(b.v, -wb)
  let inv = memberMassInv
  for (const [i, p] of body.points.entries()) {
    rel.addScaledVector(p.v, w[i])
    inv += w[i] ** 2 / p.mass
  }
  // n points from the vehicle to the beam. Apply a small rebound and
  // Coulomb-limited sliding friction once, even at a corner of two boxes.
  const closing = rel.dot(n)
  if (closing > 0) {
    const impulse = rel
      .addScaledVector(n, -closing)
      .clampLength(0, 0.24 * closing)
      .addScaledVector(n, 1.08 * closing)
      .multiplyScalar(1 / inv)
    for (const [i, p] of body.points.entries()) p.v.addScaledVector(impulse, -w[i] / p.mass)
    a.v.addScaledVector(impulse, ia)
    b.v.addScaledVector(impulse, ib)
  }
  // The integrator has already moved to the end of the tick. Undo the
  // relative travel beyond the first contact, preserving fixed supports.
  // Translate the body as a unit so the eight masses stay coherent.
  const end = body.center
    .clone()
    .addScaledVector(body.rear, -local.x)
    .addScaledVector(body.up, local.y + modelOffset(hit.vehicle))
    .addScaledVector(body.side, local.z)
  const depth = hit.radius - new V().lerpVectors(a, b, u).sub(end).dot(n)
  if (depth <= 0) return
  const correction = (depth + 0.0001) / (memberMassInv + 1 / body.specs.mass)
  for (const p of body.points) p.addScaledVector(n, -correction / body.specs.mass)
  body.center.addScaledVector(n, -correction / body.specs.mass)
  if (ia) a.addScaledVector(n, correction * ia)
  if (ib) b.addScaledVector(n, correction * ib)
}

// Only constructed members participate. The invisible restraints inside
// deck faces are already represented by the driving surface.
export class MemberContacts {
  private deckEdges: Set<number>
  private start = new Pose()
  private end = new Pose()
  private pose = new Pose()
  private a0 = new V()
  private a1 = new V()
  private b0 = new V()
  private b1 = new V()
  private from = new V()
  private to = new V()
  private temp = new V()
  private query = new SegmentQuery()
  private bounds0 = new V()
  private bounds1 = new V()

  constructor(design?: Design) {
    // A user-added ram may share both endpoints with a deck constraint.
    // Only the longitudinal road beams themselves belong to the deck.
    this.deckEdges = new Set(design?.edges.filter((e) => e.deck).map((e) => e.id))
  }

  private endpoints(link: Link, t: number, start: number, end: number, lift: number, a: V, b: V) {
    this.pose.between(this.start, this.end, t)
    this.from.lerpVectors(link.a.prev, link.a, t)
    this.to.lerpVectors(link.b.prev, link.b, t)
    this.pose.local(this.temp.lerpVectors(this.from, this.to, start), a, lift)
    this.pose.local(this.temp.lerpVectors(this.from, this.to, end), b, lift)
  }

  private cast(body: Vehicle, vehicle: LandVehicle, link: Link, steps: number) {
    if (
      !link.edge ||
      link.broken ||
      this.deckEdges.has(link.edge) ||
      link.kind === 'body' ||
      link.kind === 'coupler'
    )
      return
    const { a, b } = link
    for (const k of ['x', 'y', 'z'] as const) {
      if (
        Math.min(a.prev[k], b.prev[k], a[k], b[k]) > this.bounds1[k] ||
        Math.max(a.prev[k], b.prev[k], a[k], b[k]) < this.bounds0[k]
      )
        return
    }
    const lift = modelOffset(vehicle)
    const sections = memberSections(link.kind, link.thin)
    for (let i = 0; i < steps; i++) {
      const t0 = i / steps,
        t1 = (i + 1) / steps
      let first: Strike | undefined
      for (const { start, end, radius } of sections) {
        this.endpoints(link, t0, start, end, lift, this.a0, this.b0)
        this.endpoints(link, t1, start, end, lift, this.a1, this.b1)
        for (const box of profiles[vehicle]) {
          const q = this.query
          if (!q.sweep(this.a0, this.b0, this.a1, this.b1, box, radius)) continue
          const time = (i + q.time) / steps
          if (first && first.time <= time) continue
          this.pose.between(this.start, this.end, time)
          first = {
            body,
            vehicle,
            link,
            start,
            end,
            radius,
            time,
            box,
            along: start + (end - start) * q.along,
            local: q.point.clone(),
            normal: q.normal.clone().applyQuaternion(this.pose.rotation),
            weights: weights(body, q.point, lift),
          }
        }
      }
      if (first) return first
    }
  }

  private freeze(hit: Strike, bodyIndex: number): Impact {
    const {
      link,
      vehicle,
      time,
      local,
      box: { min, max },
    } = hit
    const lift = modelOffset(vehicle)
    const from = new V(),
      to = new V()
    this.endpoints(link, time, hit.start, hit.end, lift, from, to)
    const hull = Array.from({ length: 8 }, (_, i) =>
      this.pose.world(new V(i & 1 ? min.x : max.x, i & 2 ? max.y : min.y, i & 4 ? max.z : min.z), lift),
    )
    return {
      link,
      vehicle,
      contact: { bodyIndex, from, to, point: local, radius: hit.radius, along: hit.along },
      point: this.pose.world(local, lift),
      hull,
      segment: [
        new V().lerpVectors(link.a.prev, link.a, time),
        new V().lerpVectors(link.b.prev, link.b, time),
      ],
    }
  }

  resolve(bodies: Vehicle[], bridge: Structure, capture = true) {
    const hits: Strike[] = []
    let impact: Impact | undefined
    let time = Infinity
    for (const [bodyIndex, body] of bodies.entries()) {
      if (body.type === 'ship') continue
      this.start.set(body, true)
      this.end.set(body, false)
      const reach = body.specs.length / 2 + 2.5
      this.bounds0.copy(this.start.center).min(this.end.center).addScalar(-reach)
      this.bounds1.copy(this.start.center).max(this.end.center).addScalar(reach)
      // Split rotations into short arcs before sweeping the endpoint chords.
      const steps = Math.max(1, Math.ceil(this.start.rotation.angleTo(this.end.rotation) / 0.035))
      for (const link of bridge.links) {
        const hit = this.cast(body, body.type, link, steps)
        if (!hit) continue
        hits.push(hit)
        if (capture && hit.time < time) {
          impact = this.freeze(hit, bodyIndex)
          time = hit.time
        }
      }
    }
    hits.sort((a, b) => a.time - b.time)
    for (const hit of hits) react(hit)
    return impact
  }
}
