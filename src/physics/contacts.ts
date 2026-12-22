import { Vector3 as V } from 'three'
import { clamp } from '../core/model'
import type { Particle, Surface } from './network'

const edge1 = new V(),
  edge2 = new V(),
  h = new V(),
  s = new V(),
  q = new V(),
  triNormal = new V()
// Two-sided segment/triangle test. The segment direction includes the maximum reach.
function triangle(origin: V, ray: V, a: Particle, b: Particle, c: Particle) {
  edge1.subVectors(b, a)
  edge2.subVectors(c, a)
  h.crossVectors(ray, edge2)
  const det = edge1.dot(h)
  if (Math.abs(det) < 1e-10) return Infinity
  s.subVectors(origin, a)
  const u = s.dot(h) / det
  if (u < 0 || u > 1) return Infinity
  q.crossVectors(s, edge1)
  const v = ray.dot(q) / det
  if (v < 0 || u + v > 1) return Infinity
  const t = edge2.dot(q) / det
  if (t < 0 || t >= 1) return Infinity
  triNormal.crossVectors(edge1, edge2).normalize()
  if (triNormal.dot(ray) > 0) triNormal.negate()
  return t
}

export function intersect(surface: Surface, origin: V, ray: V, n: V) {
  let nearest = Infinity
  const p = surface.points
  for (let i = 0; i < 4; i++) {
    const t = triangle(origin, ray, p[i], p[(i + 1) % 4], p[(i + 2) % 4])
    if (t < nearest) {
      nearest = t
      n.copy(triNormal)
    }
  }
  return nearest
}

export class Contact {
  weights: number[] = []
  velocity = new V()
  total = 0
  points: Particle[] = []
  sample(points: Particle[], pos: V) {
    let sum = 0,
      exact = -1
    this.points = points
    this.total = 0
    this.velocity.set(0, 0, 0)
    for (let i = 0; i < points.length; i++) {
      const p = points[i],
        d = p.distanceTo(pos)
      if (d < 1e-8) exact = i
      this.total += p.mass
      this.weights[i] = 1 / d
      sum += this.weights[i]
    }
    for (let i = 0; i < points.length; i++) {
      this.weights[i] = exact < 0 ? this.weights[i] / sum : i === exact ? 1 : 0
      this.velocity.addScaledVector(points[i].q, this.weights[i])
    }
    return this
  }
  impulse(v: V, amount: number) {
    for (let i = 0; i < this.points.length; i++) {
      const p = this.points[i]
      if (!p.fixed) p.v.addScaledVector(v, amount * this.weights[i])
    }
  }
}

const hit = new V(),
  n = new V(),
  ray = new V(),
  rel = new V(),
  side = new V(),
  velocity = new V()
const c1 = new Contact(),
  c2 = new Contact()
export function bodyContact(pos: V, body: Particle[], surfaces: Surface[], other?: Particle[]) {
  for (const p of body) {
    ray.subVectors(p, pos)
    for (const surface of surfaces) {
      if (!surface.active) continue
      const t = intersect(surface, pos, ray, n)
      if (t === Infinity) continue
      hit.copy(pos).addScaledVector(ray, t)
      c1.sample(body, p)
      c2.sample(other ?? surface.points, hit)
      rel.subVectors(c1.velocity, c2.velocity)
      const vn = rel.dot(n)
      if (vn >= 0) continue
      const f = c1.total / (c1.total + c2.total)
      velocity.copy(n).multiplyScalar((other ? -1.2 : -2) * vn)
      if (!other) {
        side.copy(rel).addScaledVector(n, -vn)
        velocity.addScaledVector(side, -clamp((-0.3 * vn) / (side.length() || 1), 0, 1))
      }
      // A bottomed-out hull strikes at one corner. Compensate for the other
      // seven masses sharing its correction in the next solve. Cap rebound
      // for light bodies. The road still receives the full mass-weighted hit.
      p.v.addScaledVector(velocity, other ? 1 - f : Math.min(1, 2.5 * (1 - f)))
      c2.impulse(velocity, -f)
    }
  }
}
