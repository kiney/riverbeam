import { Group, Matrix4, Vector3 as V } from 'three'
import { rail, vehicleSpecs, type VehicleType } from '../core/model'
import { Wake } from './wake'
import type { Vehicle } from '../physics/vehicles'
import { Shape, random, tint, vec, TAU } from './geometry'

const rubber = 0x20232b,
  glass = 0x244453,
  chrome = 0xc5c9c5,
  cream = 0xffecc0,
  white = 0xf5f3df
type Type = VehicleType | 'wagon' | 'steam' | 'coach' | 'tender'
function auto(s: Shape, type: Type) {
  const orange = 0xff8a19
  const paint = type === 'sport' ? orange : type === 'suv' ? 0x399c8b : type === 'van' ? 0xee6f49 : 0x5886bc
  const h = type === 'sport' ? 0.58 : 0.83
  s.box(0, 0.66, 0, 4.94, 0.69, 1.94, paint)
  s.box(0, 0.38, 0, 5.08, 0.22, 1.99, rubber)
  s.box(0, 1.01, 0, 4.6, 0.18, 1.8, paint)
  const front = type === 'van' ? 1.76 : 1.04
  const rear = type === 'sport' ? -1.41 : -1.97
  s.box((front + rear) / 2, 1.04 + h / 2, 0, front - rear, h, 1.7, glass)
  for (const z of [-0.855, 0.855]) {
    s.box(-0.38, 1.04 + h / 2, z, 0.135, h, 0.07, paint)
    s.box(rear, 1.04 + h / 2, z, 0.165, h, 0.09, paint)
    s.box(0.96, 1.15, z * 1.24, 0.31, 0.16, 0.17, paint)
    s.box(0.33, 0.9, z * 1.15, 0.28, 0.05, 0.05, rubber)
    if (type === 'sport') s.box(0, 0.66, z * 1.15, 3, 0.14, 0.08, 0xffefd6)
    s.tri(vec(front + 0.61, 1.05, z), vec(front, 1.05 + h, z), vec(front, 1.05, z), glass)
    s.beam(vec(front + 0.62, 1.05, z), vec(front, 1.05 + h, z), 0.075, 0.075, paint)
    s.box(2.49, 0.79, z * 0.83, 0.09, 0.26, 0.4, 0xfff8b5)
    s.box(-2.49, 0.79, z * 0.83, 0.09, 0.24, 0.46, 0xff4930)
  }
  s.quad(
    vec(front + 0.61, 1.05, 0.85),
    vec(front, 1.05 + h, 0.85),
    vec(front, 1.05 + h, -0.85),
    vec(front + 0.61, 1.05, -0.85),
    glass,
  )
  s.box((front + rear) / 2, 1.08 + h, 0, front - rear + 0.15, 0.14, 1.8, paint)
  s.box(2.48, 0.67, 0, 0.13, 0.36, 0.95, rubber)
  if (type === 'sport') {
    for (const z of [-0.17, 0.17]) {
      s.box(1.95, 1.11, z, 0.77, 0.03, 0.21, cream)
      s.box(-0.2, 1.75, z, 2.4, 0.03, 0.21, cream)
    }
    s.box(-2.25, 1.2, 0, 0.3, 0.15, 2, rubber)
  }
}
function truck(s: Shape) {
  s.box(0, 0.68, 0, 9.95, 0.58, 2.24, 0x293744)
  s.box(-1.75, 2.06, 0, 6.45, 2.34, 2.35, 0xd1d2c7)
  s.box(3.21, 1.28, 0, 3.4, 1.23, 2.36, 0xc04538)
  s.box(2.95, 2.19, 0, 2.82, 1, 2.32, glass)
  s.box(2.94, 2.74, 0, 3, 0.22, 2.42, 0xc04538)
  s.box(4.95, 1.24, 0, 0.12, 0.58, 1.32, chrome)
  for (const z of [-1.18, 1.18]) {
    s.box(1.92, 2.2, z, 0.73, 1, 0.1, 0xc04538)
    s.box(-1.75, 1.64, z, 6.37, 0.38, 0.08, 0x259c95)
    s.box(4.9, 0.92, z * 0.8, 0.15, 0.35, 0.4, cream)
    for (let i = 0; i < 8; i++) s.box(-4.4 + i * 0.77, 2.06, z, 0.06, 2.34, 0.04, 0xa9aea9)
  }
}
function train(s: Shape, type: Type, index: number) {
  const isCoach = type === 'coach',
    isWagon = type === 'wagon' || isCoach || type === 'tender'
  const color = type === 'express' ? 0x178e9b : type === 'freight' ? 0xb54635 : 0xef9127
  const l = isWagon ? 10 : 11
  s.box(0, 0.86, 0, 12, 0.49, 2.95, 0x35343a)
  s.box(0, 1.26, 0, l, 0.42, 4, 0x233640)
  if (!isWagon) {
    s.box(0, 2, 0, 10.8, 1.4, 3.96, color)
    s.box(-1.5, 2.98, 0, 7.8, 1.46, 3.94, color)
    s.box(3.59, 3.04, 0, 2.65, 1.2, 3.89, glass)
    s.box(0.1, 3.81, 0, 11, 0.36, 4.07, 0x26373e)
    for (const sign of [-1, 1]) {
      s.box(0, 1.98, sign * 1.991, 10.98, 0.37, 0.09, white)
      s.box(4.7, 3.07, sign * 1.93, 0.19, 1.18, 0.09, color)
      s.box(5.43, 2.04, sign * 1.38, 0.21, 0.56, 0.67, 0xffedb5)
      for (let i = 0; i < 13; i++) s.box(-5 + i * 0.38, 3, sign * 2, 0.24, 0.76, 0.08, 0x3e4543)
      s.box(1.36, 2.94, sign * 2, 0.97, 1.17, 0.11, glass)
    }
    s.box(-2.2, 4.17, 0, 1, 0.72, 1.2, rubber)
  } else if (isCoach) {
    s.box(0, 2.14, 0, 10, 1.55, 3.98, 0x175c5d)
    s.box(0, 3.36, 0, 10, 1.75, 4, cream)
    for (const z of [-2, 2]) {
      for (let x = -4; x < 4.2; x += 1.36) s.box(x, 3.3, z, 0.94, 1.13, 0.09, glass)
      s.box(0, 2.17, z, 9.98, 0.14, 0.1, 0xe9a957)
    }
    s.box(0, 4.3, 0, 10.36, 0.42, 4.35, rubber)
    s.box(0, 4.52, 0, 9.9, 0.25, 3.2, 0x434949)
  } else if (type === 'tender') {
    s.box(0, 2.27, 0, 10, 2, 4, 0x242c32)
    const r = random(65)
    for (let i = 0; i < 24; i++) s.rock(r(-4, 4), 3.12, r(-1.5, 1.5), 1.6, r(0.72, 2), 1.5, 0x262933, r, 5)
    for (const z of [-2, 2]) s.box(0, 2.25, z, 9, 0.09, 0.06, 0xf2bc62)
  } else {
    const paint = [0x903d2b, 0x406c7b, 0x827152][index % 3]
    s.box(0, 2.7, 0, 9.77, 2.73, 3.7, paint)
    for (const z of [-1.88, 1.88]) {
      for (let i = -4; i <= 4; i++) s.box(i * 1.12, 2.65, z, 0.22, 2.89, 0.12, paint)
      s.box(3, 2.83, z * 1.04, 1.45, 0.64, 0.04, cream)
    }
    s.box(0, 4.1, 0, 10, 0.16, 3.87, 0x383c3c)
  }
}
function steam(s: Shape) {
  const black = 0x192a33,
    gold = 0xf4af49,
    red = 0xd04125
  s.box(0, 1.25, 0, 12, 0.52, 3.85, red)
  s.box(-4, 2.9, 0, 3.55, 3.48, 4.15, 0x173b40)
  s.box(-4, 4.81, 0, 4.44, 0.38, 4.7, black)
  s.tube(vec(-2.5, 2.83, 0), vec(5.44, 2.83, 0), 1.65, 1.65, black, 14)
  for (const x of [-1.73, 0.4, 2.1, 4.86])
    s.tube(vec(x, 2.83, 0), vec(x + 0.12, 2.83, 0), 1.7, 1.7, gold, 14)
  s.tube(vec(5.35, 2.83, 0), vec(5.65, 2.83, 0), 1.48, 1.39, 0x223638, 14)
  s.cylinder(3.9, 4.99, 0, 0.55, 2.18, black, 12, 0.87)
  s.cylinder(3.9, 6.02, 0, 0.97, 0.22, gold, 12)
  s.cylinder(0.14, 4.39, 0, 0.74, 1.05, red, 10)
  s.cylinder(0.14, 4.98, 0, 0.76, 0.16, gold, 10)
  for (const z of [-2.1, 2.1]) {
    s.box(-4, 3.48, z, 2.4, 1.54, 0.07, gold)
    s.box(-4, 3.48, z * 1.02, 2.17, 1.33, 0.07, glass)
    s.box(-4, 3.48, z * 1.04, 0.12, 1.33, 0.05, gold)
    s.box(-4, 2.23, z, 3.37, 0.13, 0.08, gold)
    s.box(0.97, 1.7, z, 9.44, 0.13, 0.13, black)
    s.box(5.8, 1.1, z * 0.73, 0.7, 0.75, 0.75, cream)
  }
}
function hull(s: Shape) {
  const red = 0xad3f32,
    teal = 0x19404a
  for (const side of [-1, 1]) {
    const p = (x: number, y: number, w: number) => vec(x, y, w * side)
    for (const [low, high, w1, w2, color] of [
      [0, 3, 5, 7.4, red],
      [3, 7, 7.4, 8, teal],
      [7, 7.8, 8, 8, 0xe5a34d],
    ]) {
      s.quad(p(-28, low, w1), p(17, low, w1), p(17, high, w2), p(-28, high, w2), color)
      s.quad(
        p(17, low, w1),
        p(25 + low * 0.37, low, 0),
        p(25 + high * 0.37, high, 0),
        p(17, high, w2),
        color,
      )
      s.quad(p(-28, low, w1), p(-28, high, w2), p(-28, high, 0), p(-28, low, 0), color)
    }
    s.tri(p(17, 7.8, 0), p(28, 7.8, 0), p(17, 7.8, 8), 0x6d716a)
    for (let i = 0; i < 6; i++) s.tube(p(-23 + i * 7, 6, 8), p(-23 + i * 7, 6, 8.35), 1, 1, rubber)
  }
  s.box(-5.5, 7.73, 0, 45, 0.29, 15.9, 0x737572)
  s.box(-17, 9.47, 0, 12, 3.4, 12, white)
  s.box(-15.8, 12, 0, 7.6, 2.1, 11, glass)
  s.box(-15.8, 13.21, 0, 8.7, 0.54, 12, white)
  // The aft wheelhouse sits above a service deck. Keep the stack and
  // navigation lights within the same 14 m profile as the collision hull.
  s.cylinder(-22, 11.6, 0, 1.25, 4.1, red)
  s.cylinder(-22, 13.55, 0, 1.29, 0.55, rubber)
  s.cylinder(-22, 12.74, 0, 1.28, 0.47, cream)
  s.box(-17, 11.06, 0, 12.55, 0.18, 12.8, teal)
  for (const z of [-5.4, -3.6, -1.8, 0, 1.8, 3.6, 5.4]) {
    for (const x of [-19.6, -12]) s.box(x, 12.09, z, 0.21, 1.82, 0.14, white)
    s.box(-23, 9.78, z, 0.14, 1.05, 1.19, glass)
  }
  for (const side of [-1, 1]) {
    s.box(-15.9, 13.52, 5.6 * side, 0.5, 0.32, 0.4, side === 1 ? 0x41b582 : red)
    for (let i = 0; i < 5; i++) {
      s.box(-19.42 + i * 1.78, 12.08, side * 5.5, 0.15, 1.8, 0.17, white)
      s.box(-21.75 + i * 2.39, 9.76, side * 6, 0.99, 1.14, 0.11, glass)
    }
    for (let i = 0; i < 15; i++) s.box(-27 + i * 3.1, 8.35, 7.63 * side, 0.09, 1, 0.09, cream)
    for (const y of [8.36, 8.84]) s.box(-5.4, y, 7.63 * side, 43.25, 0.085, 0.085, cream)
    for (const x of [-26, 17.4]) {
      s.cylinder(x, 8.44, side * 5.53, 0.39, 1.08, rubber)
      s.cylinder(x, 8.98, side * 5.53, 0.51, 0.28, teal)
    }
    s.box(-27.82, 8.66, side * 4, 0.11, 0.11, 7.7, cream)
  }
  s.cylinder(21, 8.18, 0, 1.21, 0.86, teal)
  for (let i = 0; i < 3; i++)
    for (let j = 0; j < 2; j++) {
      const x = -6 + i * 9.18,
        z = -3.15 + j * 6.28
      const base = [0xba5936, 0xc69848, 0x2c727b][(j + i) % 3]
      s.box(x, 9.44, z, 8.8, 3.24, 5.74, base)
      const edge = tint(base, 0.72)
      for (const k of [-1, 1]) {
        s.box(x, 11.09, z + 2.8 * k, 8.75, 0.11, 0.14, edge)
        s.box(x + 4.33 * k, 11.09, z, 0.15, 0.11, 5.71, edge)
        for (let n = 0; n < 11; n++) s.box(x - 3.85 + 0.77 * n, 9.45, z + 2.88 * k, 0.15, 3, 0.08, edge)
        for (let n = 0; n < 7; n++) s.box(x + 4.4 * k, 9.45, z - 2.37 + 0.79 * n, 0.08, 3, 0.12, edge)
      }
      for (let n = 0; n < 8; n++) s.box(x - 3.5 + n, 11.07, z, 0.17, 0.06, 5.1, tint(base, 1.13))
    }
}

export class VehicleModel {
  group = new Group()
  wheels = new Group()
  radius: number
  wake?: Wake
  private matrix = new Matrix4()
  constructor(
    public type: Type,
    index = 0,
  ) {
    const s = new Shape()
    if (type === 'steam') steam(s)
    else if (type === 'tender' || type === 'coach' || rail(type)) train(s, type, index)
    else if (type === 'ship') hull(s)
    else if (type === 'truck') truck(s)
    else auto(s, type)
    s.mesh(this.group)
    const isRail = type === 'steam' || type === 'coach' || type === 'tender' || rail(type)
    this.radius = isRail ? 0.74 : type === 'truck' ? 0.49 : 0.41
    if (type === 'ship') {
      this.wake = new Wake()
      this.group.add(this.wake)
      return
    }
    const wheels =
      type === 'steam'
        ? [-4.5, -2.5, -0.4, 1.7, 4.2]
        : isRail
          ? [-4, -2.4, 2.4, 4]
          : type === 'truck'
            ? [-3.5, -2.32, 4]
            : [-1.59, 1.59]
    const axis = isRail ? 1.93 : type === 'truck' ? 1.06 : 0.91
    const r = this.radius
    for (const x of wheels) {
      const shape = new Shape()
      for (const sign of [-1, 1]) {
        const v = (d: number) => vec(0, 0, (axis + d) * sign)
        shape.tube(v(-0.18), v(0.18), r, r, type === 'steam' ? 0xc6492a : rubber, 12)
        shape.tube(v(0.18), v(0.23), r * 0.57, r * 0.57, chrome, 10)
        shape.box(0, 0, (axis + 0.24) * sign, r * 0.89, r * 0.15, 0.06, rubber)
      }
      const mesh = shape.mesh(this.wheels)
      mesh.position.set(x, r, 0)
    }
    this.group.add(this.wheels)
  }
  spin(distance: number) {
    for (const mesh of this.wheels.children) mesh.rotation.z = -(distance / this.radius) % TAU
  }
  pose(body: Vehicle, alpha: number) {
    const pos = this.group.position.set(0, 0, 0)
    for (const p of body.points) pos.addScaledVector(p.prev, (1 - alpha) / 8).addScaledVector(p, alpha / 8)
    pos.addScaledVector(body.up, -vehicleSpecs[body.type].height / 2 - (body.onRail ? -0.08 : 0.15))
    this.matrix.makeBasis(new V().copy(body.rear).negate(), body.up, body.side)
    this.group.quaternion.setFromRotationMatrix(this.matrix)
    this.spin(body.travel)
  }
}
