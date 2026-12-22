import { PerspectiveCamera, Vector3 as V } from 'three'
import { clamp, lerp, type Level, type Point } from '../core/model'
import { terrainHit } from '../core/terrain'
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

export class Lens {
  camera = new PerspectiveCamera(46, 1, 0.1, 1400)
  width = 1
  height = 1
  view: View = { focus: vec(), height: 75, pitch: 0, yaw: 0, perspective: 0 }
  slide?: { start: View; end: View; t: number }
  follow = -1
  inside = false
  offset = 0
  get scale() {
    return this.height / this.view.height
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
  setup(l: Level, mode: 'build' | 'test' | 'edit'): View {
    const top = Math.max(0, ...l.anchors.map((a) => a.y))
    const bottom = Math.min(0, ...l.anchors.map((a) => Math.max(a.y, -70)))
    const width = Math.max(l.span + 34, l.span * 1.35)
    const h = Math.max(40, (top - bottom + 24) * 1.25, width / this.aspect)
    const center = vec(l.span / 2, Math.max(3, top / 2) + bottom * 0.45, 0)
    if (mode === 'test')
      return {
        focus: center,
        height: Math.max(h, (l.span + 57) / this.aspect),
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
    return { focus: center, height: h, pitch: 0, yaw: 0, perspective: 0 }
  }
  go(target: View, animate = false) {
    this.follow = -1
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
    const near = c.near,
      far = c.far
    const z = -(2 * w + k * (near + far)) / (far - near),
      b = near * z - w - k * near
    c.projectionMatrix.set(
      2 / (v.height * this.aspect),
      0,
      -k * this.offset,
      w * this.offset,
      0,
      2 / v.height,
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
    this.follow = -1
    const right = vec(1, 0, 0).applyQuaternion(this.camera.quaternion)
    const up = vec(0, 1, 0).applyQuaternion(this.camera.quaternion)
    this.view.focus.addScaledVector(right, -dx / this.scale).addScaledVector(up, dy / this.scale)
    this.sync()
  }
  orbit(dx: number, dy: number) {
    this.follow = -1
    this.slide = undefined
    this.view.yaw = clamp(this.view.yaw + dx, -1.47, 1.47)
    this.view.pitch = clamp(this.view.pitch + dy, -0.7, 1.56)
    this.sync()
  }
  zoom(amount: number, x = this.width / 2, y = this.height / 2, anchor?: V) {
    this.slide = undefined
    this.follow = -1
    const v = this.view,
      old = v.height
    v.height = clamp(v.height * Math.exp(amount), 9, 650)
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
