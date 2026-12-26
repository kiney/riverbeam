import { PerspectiveCamera, Vector3 as V } from 'three'
import { clamp, lerp, type Level, type Point } from '../core/model'
import { departure, roadGuides, upperRoad } from '../core/alignment'
import type { Section } from '../core/author'
import { bankHeight, terrainHit } from '../core/terrain'
import type { Vehicle } from '../physics/vehicles'
import { vec } from './geometry'

export interface View {
  focus: V
  height: number
  pitch: number
  yaw: number
  perspective: number
}
function copyView(v: View): View {
  return { ...v, focus: v.focus.clone() }
}
export type Pixel = { x: number; y: number }

// Keep the full shipping lane visible below an inherited bridge.
export const channelFloor = (l: Level) => (l.groups.some((g) => g.type === 'ship') ? l.water - 6 : 0)

export class Lens {
  camera = new PerspectiveCamera(46, 1, 0.1, 1400)
  width = 1
  height = 1
  view: View = { focus: vec(), height: 75, pitch: 0, yaw: 0, perspective: 0 }
  slide?: { start: View; end: View; t: number }
  follow = -1
  inside = false
  offset = 0
  drawingInset = 0
  get scale() {
    return (this.height * (1 - this.drawingInset)) / this.view.height
  }
  get side() {
    return this.view.pitch === 0 && this.view.yaw === 0
  }
  get aspect() {
    return this.width / this.height
  }
  snapshot() {
    return copyView(this.view)
  }
  setup(l: Level, mode: 'build' | 'test' | 'edit', reserveBelow = false): View {
    const heights = [
      ...(l.banks ?? [0, 0]),
      ...l.anchors.map((a) => a.y),
      ...(l.original?.nodes.map((n) => n.y) ?? []),
      ...roadGuides(l).flatMap(({ a, b }) => [a.y, b.y]),
    ]
    // A tied arch needs headroom even when all bearings are below the road.
    if (l.stock.stone && l.stock.cable) heights.push(Math.min(35, l.span / 3))
    const top = Math.max(...heights)
    const bottom = Math.min(...heights)
    const left = Math.min(0, ...l.anchors.map((a) => a.x))
    const right = Math.max(l.span, ...l.anchors.map((a) => a.x))
    const near = l.anchors.length ? Math.max(...l.anchors.map((a) => a.z)) : 5
    const far = l.anchors.length ? Math.min(...l.anchors.map((a) => a.z)) : -5
    const depth = near - far
    const width = Math.max(
      right - left + 34,
      (right - left) * (mode === 'build' && upperRoad(l) ? 1.54 : 1.35),
    )
    let h = Math.max(40, (top - bottom + 24) * 1.25, width / this.aspect)
    const center = vec((left + right) / 2, Math.max(3, top / 2) + bottom * 0.45, (near + far) / 2)
    const lift = l.phases.some((p) => p.type === 'open')
    if (mode === 'test' && lift) center.y = Math.max(center.y, l.span * 0.089)
    if (mode === 'test')
      return {
        focus: center,
        height:
          Math.max(h, (right - left + 57) / this.aspect, lift ? l.span * 1.24 : 0) +
          Math.max(0, depth - 20) * 0.84,
        pitch: 0.33,
        yaw: 0.38,
        perspective: 1,
      }
    if (mode === 'edit')
      return {
        focus: vec(l.span / 2, -5, 0),
        height: Math.max(82, (width + 75) / this.aspect),
        pitch: 0.84,
        yaw: 0.26,
        perspective: 0.35,
      }
    // Keep the anchors between the toolbars. A twin track hanging from a
    // tower can also need a lower chord on the other side of the valley.
    const upper = reserveBelow ? Math.max(top, Math.min(20, l.span / 2)) : top
    const suspendedEnd =
      depth >= 20 &&
      [0, l.span].some(
        (x) =>
          l.anchors.some((a) => a.x === x && a.y > bankHeight(l, x)) &&
          !l.anchors.some((a) => a.x === x && a.y === bankHeight(l, x)),
      )
    let lower = reserveBelow || suspendedEnd ? Math.min(bottom, -Math.min(15, l.span / 3)) : bottom
    if (l.original) lower = Math.min(lower, channelFloor(l))
    // At a bank without a tower the control point for a cable under
    // the road sits twice as deep as the centre of the curve.
    if (l.stock.main) {
      for (const x of [0, l.span]) {
        const bank = bankHeight(l, x)
        if (!l.anchors.some((a) => a.x === x && a.y > bank))
          lower = Math.min(lower, bank - Math.min(30, l.span / 4))
      }
    }
    const compact = this.height <= 740
    // Leave the ruler below the inherited truss, even in a short window.
    const footer = (compact ? 144 : 160) + (l.original && depth < 20 ? 30 : 0)
    const fit = (header: number) => {
      const free = Math.max(l.original ? 0.35 : 0.45, 1 - (header + footer) / this.height)
      h = Math.max(h, (upper - lower) / free)
      center.y = clamp(
        center.y,
        upper - (0.5 - header / this.height) * h,
        lower + (0.5 - footer / this.height) * h,
      )
    }
    // The highest point of a repair can be a free joint under the briefing.
    fit(l.original ? (compact ? 205 : 224) : compact ? 82 : 94)
    const scale = this.height / h
    let header = 0
    for (const a of l.anchors) {
      const x = this.width / 2 + (a.x - center.x) * scale
      const side = x > this.width - (reserveBelow ? 242 : 196)
      const tracks = x < 280 && depth >= 20
      if (!side && !tracks) continue
      const legend = tracks && l.original ? 120 : 0
      const space = (compact ? 136 : 154) + (reserveBelow && side ? 30 : tracks ? 16 : 0) + legend
      header = Math.max(header, space - (upper - a.y) * scale)
    }
    if (header > 0) fit(header)
    return { focus: center, height: h, pitch: 0, yaw: 0, perspective: 0 }
  }
  editorView(l: Level, section: Section) {
    const target = this.setup(l, section === 'anchors' ? 'build' : 'edit')
    // Leave room for the tool panel on the left and the view buttons on
    // the right. Fit starts, destinations and trailing cars in route view.
    const aspect = Math.max(0.35, this.aspect * (1 - this.offset) - 140 / this.height)
    if (section === 'anchors') {
      const xa = Math.min(0, ...l.anchors.map((a) => a.x)),
        xb = Math.max(l.span, ...l.anchors.map((a) => a.x))
      const heights = [...(l.banks ?? [0, 0]), ...l.anchors.map((a) => a.y)]
      const ya = Math.min(...heights),
        yb = Math.max(...heights)
      target.focus.set((xa + xb) / 2, (ya + yb) / 2, target.focus.z)
      target.height = Math.max(65, (yb - ya + 20) * 1.44, (xb - xa + 26) / aspect)
    } else if (section === 'vehicles' || section === 'phases') {
      const positions = l.groups.flatMap((g) => {
        const angle = g.heading * Math.PI * 0.5,
          tail = 12 * g.wagons.length + (g.type === 'ship' ? 30 : 7)
        const start = g.points[0]
        if (!start) return []
        return [
          ...g.points.flatMap((p) => [p, departure(p)]),
          vec()
            .copy(start)
            .addScaledVector(vec(Math.cos(angle), 0, Math.sin(angle)), -tail),
        ]
      })
      const xa = Math.min(0, ...positions.map((p) => p.x)),
        xb = Math.max(l.span, ...positions.map((p) => p.x))
      const za = Math.min(-15, ...positions.map((p) => p.z)),
        zb = Math.max(15, ...positions.map((p) => p.z))
      const ya = Math.min(0, ...positions.map((p) => p.y)),
        yb = Math.max(0, ...positions.map((p) => p.y))
      const h = Math.max(95, (xb - xa + 24) / aspect, (zb - za + (yb - ya) * 0.55 + 22) * 1.2)
      target.focus.set((xa + xb) / 2, (ya + yb) / 2 + 4, (za + zb) / 2)
      target.height = h
      target.pitch = 1.09
      target.yaw = 0
      target.perspective = 0.13
    } else target.height = Math.max(target.height, (l.span + 42) / aspect)
    return target
  }
  stopFollowing() {
    this.follow = -1
    this.inside = false
  }
  go(target: View, animate = false) {
    this.stopFollowing()
    this.slide = animate ? { start: this.snapshot(), end: copyView(target), t: 0 } : undefined
    if (!this.slide) this.view = copyView(target)
    this.sync()
  }
  update(dt: number, vehicle?: Vehicle) {
    if (vehicle && this.follow >= 0) {
      const offset = this.inside ? 1.9 : 0
      this.view.focus.copy(vehicle.center).addScaledVector(vehicle.up, offset)
      this.view.height = this.inside ? 7 : vehicle.type === 'ship' ? 70 : 32
      this.view.yaw = Math.atan2(vehicle.rear.x, vehicle.rear.z) + (this.inside ? 0 : -0.91)
      this.view.pitch = this.inside ? -0.015 : 0.29
      this.view.perspective = 1
      if (this.inside) {
        this.view.focus.addScaledVector(vehicle.rear, -(vehicle.specs.length * 0.5 + 9))
        this.view.focus.addScaledVector(vehicle.up, vehicle.specs.height * 0.25)
      }
    }
    const slide = this.slide
    if (slide) {
      slide.t = clamp(slide.t + dt * 1.7, 0, 1)
      const t = slide.t ** 2 * (3 - 2 * slide.t)
      for (const field of ['pitch', 'yaw', 'height', 'perspective'] as const)
        this.view[field] = lerp(slide.start[field], slide.end[field], t)
      this.view.focus.lerpVectors(slide.start.focus, slide.end.focus, t)
      if (t === 1) this.slide = undefined
    }
    this.sync()
  }
  sync() {
    const { view: v, camera: c } = this
    const radius = v.height / (2 * Math.tan((c.fov * Math.PI) / 360))
    c.aspect = this.aspect
    const direction = vec(
      Math.sin(v.yaw) * Math.cos(v.pitch),
      Math.sin(v.pitch),
      Math.cos(v.yaw) * Math.cos(v.pitch),
    )
    c.position.copy(v.focus).addScaledVector(direction, radius)
    c.lookAt(v.focus)
    c.updateMatrixWorld()
    // Set w=1 in side view, w=-z/radius in perspective. Blending w keeps
    // the scale of the focus plane unchanged during the camera transition.
    const blend = v.perspective
    const w = 1 - blend,
      k = blend / radius
    c.far = Math.max(1400, radius * 2.7)
    // The side drafting plane can pass behind the nominal camera when
    // zooming in on a deep level. Orthographic rays have no eye singularity.
    const near = !blend && this.side ? -1050 : c.near,
      far = c.far
    const z = -(2 * w + k * (near + far)) / (far - near),
      b = near * z - w - k * near
    c.projectionMatrix.set(
      (2 * (1 - this.drawingInset)) / (v.height * this.aspect),
      0,
      -k * this.offset,
      w * this.offset,
      0,
      (2 * (1 - this.drawingInset)) / v.height,
      0,
      0,
      0,
      0,
      z,
      b,
      0,
      0,
      -k,
      w,
    )
    c.projectionMatrixInverse.copy(c.projectionMatrix).invert()
  }
  project(p: Point) {
    const v = vec().copy(p).project(this.camera)
    return {
      x: ((1 + v.x) * this.width) / 2,
      y: ((1 - v.y) * this.height) / 2,
      visible: v.z >= -1 && v.z <= 1,
    }
  }
  ray(x: number, y: number) {
    const start = vec((x * 2) / this.width - 1, 1 - (y * 2) / this.height, -1)
    const end = start.clone()
    end.z = 1
    start.unproject(this.camera)
    end.unproject(this.camera)
    return { start, delta: end.sub(start) }
  }
  plane(x: number, y: number, value: number, axis: 'y' | 'z' = 'z') {
    const { start, delta } = this.ray(x, y)
    return start.addScaledVector(delta, (value - start[axis]) / (delta[axis] || 1e-8))
  }
  ground(l: Level, x: number, y: number) {
    const { start, delta } = this.ray(x, y)
    const t = terrainHit(l, start, delta, vec())
    return t < 1 ? start.addScaledVector(delta, t) : this.plane(x, y, 0, 'y')
  }
  pan(dx: number, dy: number) {
    this.slide = undefined
    this.stopFollowing()
    const right = vec(1, 0, 0).applyQuaternion(this.camera.quaternion)
    const up = vec(0, 1, 0).applyQuaternion(this.camera.quaternion)
    this.view.focus.addScaledVector(right, -dx / this.scale).addScaledVector(up, dy / this.scale)
    this.sync()
  }
  orbit(dx: number, dy: number) {
    this.stopFollowing()
    this.slide = undefined
    this.view.yaw = clamp(this.view.yaw + dx, -1.47, 1.47)
    this.view.pitch = clamp(this.view.pitch + dy, -0.7, 1.56)
    this.sync()
  }
  zoom(amount: number, x = this.width / 2, y = this.height / 2, anchor?: V) {
    this.slide = undefined
    this.stopFollowing()
    const v = this.view,
      old = v.height
    v.height = clamp(v.height * Math.exp(amount), 9, Math.max(1000, old))
    if (
      anchor &&
      v.perspective > 0 &&
      this.project(anchor).visible &&
      anchor.distanceTo(v.focus) < old * 3
    ) {
      // A homothety about the picked joint preserves both its perspective
      // projection and the cursor position, including in an oblique view.
      v.focus
        .sub(anchor)
        .multiplyScalar(v.height / old)
        .add(anchor)
      this.sync()
      return
    }
    this.pan(
      (x - ((1 + this.offset) * this.width) / 2) * (1 - old / v.height),
      (y - this.height / 2) * (1 - old / v.height),
    )
  }
}
