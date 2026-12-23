import { type Box3, Vector3 as V } from 'three'
import { clamp } from './model'

const axes = ['x', 'y', 'z'] as const

// Closest points on a finite member and an axis-aligned box, in the
// vehicle's frame. Reuse the scratch space across a whole simulation.
export class SegmentQuery {
  along = 0
  time = 0
  distance = 0
  point = new V()
  normal = new V()
  private a = new V()
  private b = new V()
  private delta = new V()
  private startSpeed = new V()
  private endSpeed = new V()
  private cuts: number[] = []

  closest(a: V, b: V, box: Box3) {
    // At crossings of a box plane the distance function changes. Inside
    // each interval its square is quadratic, including at a corner.
    const { min, max } = box
    const d = this.delta.subVectors(b, a)
    const cuts = this.cuts
    cuts.length = 0
    cuts.push(0, 1)
    for (const axis of axes) {
      if (Math.abs(d[axis]) < 1e-12) continue
      for (const limit of [min, max]) {
        const t = (limit[axis] - a[axis]) / d[axis]
        if (t > 0 && t < 1) cuts.push(t)
      }
    }
    cuts.sort((x, y) => x - y)
    let best = Infinity
    for (let i = 1; i < cuts.length; i++) {
      const lo = cuts[i - 1],
        hi = cuts[i]
      if (lo === hi) continue
      const mid = (lo + hi) / 2
      let slope = 0,
        rate = 0
      for (const axis of axes) {
        const s = a[axis] + mid * d[axis]
        if (s >= min[axis] && s <= max[axis]) continue
        slope += (a[axis] - (s < min[axis] ? min[axis] : max[axis])) * d[axis]
        rate += d[axis] ** 2
      }
      const t = rate ? clamp(-slope / rate, lo, hi) : mid
      const onLine = this.normal.copy(a).addScaledVector(d, t)
      const gap = this.point.copy(onLine).clamp(min, max).distanceToSquared(onLine)
      if (gap < best || (gap === best && Math.abs(t - 0.5) < Math.abs(this.along - 0.5))) {
        this.along = t
        best = gap
      }
    }
    const n = this.normal.copy(a).addScaledVector(d, this.along)
    const p = this.point.copy(n).clamp(min, max)
    this.distance = Math.sqrt(best)
    if (this.distance > 1e-10) {
      n.sub(p).multiplyScalar(1 / this.distance)
    } else {
      // A member already inside at spawn needs an outward direction.
      // Choose the least translation to remove the entire segment.
      let depth = Infinity
      for (const axis of axes) {
        const low = Math.max(a[axis], b[axis]) - min[axis]
        const high = max[axis] - Math.min(a[axis], b[axis])
        if (Math.min(low, high) >= depth) continue
        depth = Math.min(low, high)
        n.set(0, 0, 0)[axis] = low < high ? -1 : 1
        p.copy(a).lerp(b, this.along).clamp(min, max)
        p[axis] = low < high ? min[axis] : max[axis]
      }
    }
    return this.distance
  }

  // Conservative advancement. A fast member can enter and leave during
  // one tick. The separating plane through the nearest point of the
  // expanded box stays clear until at least one endpoint reaches it.
  sweep(a0: V, b0: V, a1: V, b1: V, box: Box3, radius: number) {
    for (const k of axes) {
      if (
        Math.max(a0[k], b0[k], a1[k], b1[k]) < box.min[k] - radius ||
        Math.min(a0[k], b0[k], a1[k], b1[k]) > box.max[k] + radius
      )
        return false
    }
    const da = this.startSpeed.subVectors(a1, a0),
      db = this.endSpeed.subVectors(b1, b0)
    this.time = 0
    for (let i = 0; i < 24; i++) {
      this.a.lerpVectors(a0, a1, this.time)
      this.b.lerpVectors(b0, b1, this.time)
      const gap = this.closest(this.a, this.b, box) - radius
      if (gap <= 1e-6) return true
      const n = this.normal
      const va = -da.dot(n),
        vb = -db.dot(n)
      const plane = this.point.dot(n) + radius
      this.time += Math.min(
        va > 0 ? (this.a.dot(n) - plane) / va : Infinity,
        vb > 0 ? (this.b.dot(n) - plane) / vb : Infinity,
      )
      if (this.time > 1 + 1e-9) return false
      this.time = Math.min(1, this.time)
    }
    // Near a pivot, progress can be tiny even as the far end sweeps
    // across the vehicle. Check the remaining interval, earliest first.
    const speed = Math.max(da.length(), db.length())
    return this.refine(a0, b0, a1, b1, box, radius, speed, this.time, 1)
  }

  private refine(
    a0: V,
    b0: V,
    a1: V,
    b1: V,
    box: Box3,
    radius: number,
    speed: number,
    lo: number,
    hi: number,
  ): boolean {
    const t = (lo + hi) / 2
    this.a.lerpVectors(a0, a1, t)
    this.b.lerpVectors(b0, b1, t)
    const gap = this.closest(this.a, this.b, box) - radius
    // Distance cannot change faster than the faster endpoint. If even
    // that travel cannot close the gap, the entire interval is clear.
    const reach = (speed * (hi - lo)) / 2
    if (gap > reach + 1e-10) return false
    if (reach <= 1e-6 || t === lo || t === hi) {
      this.time = t
      return true
    }
    return (
      this.refine(a0, b0, a1, b1, box, radius, speed, lo, t) ||
      this.refine(a0, b0, a1, b1, box, radius, speed, t, hi)
    )
  }
}
