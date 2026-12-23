import { Group, Matrix4, Mesh, PlaneGeometry, ShaderMaterial, Vector3 as V } from 'three'
import { rail, type VehicleType } from '../core/model'
import { modelOffset } from '../core/profiles'
import { Wake } from './wake'
import type { Vehicle } from '../physics/vehicles'
import { Shape, random, tint, vec, TAU } from './geometry'

const rubber = 0x20232b,
  glass = 0x244453,
  chrome = 0xc5c9c5,
  cream = 0xffecc0,
  white = 0xf5f3df
type Type = VehicleType | 'wagon' | 'steam' | 'coach' | 'tender'

// Cross sections run from the rear to the nose. A narrow shoulder and a
// bevel above the doors catch the light without rounding the whole model.
type Section = [x: number, top: number, halfWidth: number]
function shell(s: Shape, bottom: number, sections: Section[], paint: number, bevel = 0.105) {
  const rings = sections.map(([x, roof, w]) => [
    vec(x, bottom, -w + bevel),
    vec(x, bottom + bevel, -w),
    vec(x, roof - bevel, -w),
    vec(x, roof, -w + bevel),
    vec(x, roof, w - bevel),
    vec(x, roof - bevel, w),
    vec(x, bottom + bevel, w),
    vec(x, bottom, w - bevel),
  ])
  const shades = [0.6, 1, 1.15, 0.98, 1.15, 1, 0.6, 0.52].map((k) => tint(paint, k))
  for (let i = 1; i < rings.length; i++) {
    const a = rings[i - 1],
      b = rings[i]
    for (let j = 0; j < a.length; j++) {
      const k = (j + 1) % a.length
      s.quad(a[j], a[k], b[k], b[j], shades[j])
    }
  }
  for (const end of [rings[0], rings.at(-1)!]) {
    for (let j = 2; j < end.length; j++) s.tri(end[0], end[j - 1], end[j], paint)
  }
}

function auto(s: Shape, type: Type) {
  const sport = type === 'sport',
    van = type === 'van'
  const paint = sport ? 0xff8418 : type === 'suv' ? 0x399c8b : van ? 0xe75d40 : 0x5184bf
  const roof = sport ? 1.69 : 1.9
  const front = van ? 1.39 : 0.87,
    rear = sport ? -1.31 : -1.96
  shell(
    s,
    0.36,
    [
      [-2.48, 1.04, 0.83],
      [-2.21, 1.15, 0.99],
      [1.5, 1.13, 0.99],
      [2.25, 1.01, 0.97],
      [2.5, 0.91, 0.83],
    ],
    paint,
  )
  shell(
    s,
    0.285,
    [
      [-2.5, 0.5, 0.93],
      [-2.22, 0.5, 1.005],
      [2.1, 0.5, 1.005],
      [2.51, 0.5, 0.88],
    ],
    rubber,
    0.065,
  )
  const glassTop = 0x508090
  for (const sign of [-1, 1]) {
    const p = (x: number, y: number, w: number) => vec(x, y, sign * w)
    const a = p(rear - (sport ? 0.57 : 0.15), 1.1, 0.91)
    const b = p(rear, roof, 0.79)
    const c = p(front, roof, 0.79)
    const d = p(front + 0.69, 1.1, 0.91)
    s.quad(a, b, c, d, glass, glassTop, glassTop, glass)
    s.beam(a, b, 0.15, 0.1, paint)
    s.beam(c, d, 0.09, 0.09, paint)
    s.beam(p(-0.4, 1.12, 0.93), p(-0.49, roof, 0.82), 0.11, 0.08, rubber)
    if (van) s.beam(p(-1.22, 1.12, 0.93), p(-1.22, roof, 0.82), 0.09, 0.075, paint)
    s.box((front + rear) / 2, roof - 0.01, sign * 0.815, front - rear, 0.06, 0.07, paint)
    s.box(-0.34, 0.99, sign * 0.999, 0.27, 0.054, 0.052, chrome)
    s.box(0, 0.72, sign * 0.993, 2.38, 0.095, 0.038, sport ? cream : tint(paint, 0.67))
    s.box(0.94, 1.18, sign * 1.03, 0.22, 0.15, 0.28, paint)
    s.box(0.816, 1.18, sign * 1.06, 0.043, 0.1, 0.19, chrome)
    for (const x of [-1.59, 1.59]) {
      // Wheel arch trim follows the upper half of the tire.
      for (let j = 0; j < 7; j++) {
        const f = (t: number) => p(x + 0.465 * Math.cos(t), 0.414 + 0.465 * Math.sin(t), 0.999)
        s.beam(f((Math.PI * j) / 7), f((Math.PI * (j + 1)) / 7), 0.084, 0.068, rubber)
      }
    }
    s.box(2.49, 0.78, sign * 0.64, 0.091, 0.245, 0.45, 0x53504a)
    s.box(2.54, 0.78, sign * 0.606, 0.04, 0.169, 0.317, 0xfff8cf)
    s.box(2.54, 0.78, sign * 0.813, 0.037, 0.157, 0.09, 0xffae35)
    s.box(2.53, 0.43, sign * 0.723, 0.04, 0.09, 0.14, cream)
    s.box(-2.51, 0.82, sign * 0.62, 0.1, 0.22, 0.47, 0xce2c24)
    s.box(-2.565, 0.79, sign * 0.67, 0.016, 0.051, 0.34, 0xff8e64)
  }
  for (const [bottom, top] of [
    [front + 0.69, front],
    [rear - (sport ? 0.57 : 0.15), rear],
  ]) {
    s.quad(
      vec(bottom, 1.1, 0.91),
      vec(top, roof, 0.79),
      vec(top, roof, -0.79),
      vec(bottom, 1.1, -0.91),
      glass,
      glassTop,
      glassTop,
      glass,
    )
  }
  shell(
    s,
    roof - 0.04,
    [
      [rear - 0.075, roof + 0.056, 0.847],
      [front + 0.05, roof + 0.056, 0.847],
    ],
    paint,
    0.036,
  )
  s.box(2.5, 0.68, 0, 0.07, 0.39, 0.79, rubber)
  for (const h of [0.575, 0.665, 0.755]) s.box(2.546, h, 0, 0.04, 0.023, 0.68, 0x797e80)
  s.box(2.56, 0.73, 0, 0.04, 0.127, 0.127, chrome)
  s.box(-2.51, 0.673, 0, 0.045, 0.193, 0.53, cream)
  s.box(-2.49, 0.39, 0.53, 0.21, 0.12, 0.21, chrome)
  if (sport) {
    for (const z of [-0.17, 0.17]) {
      s.quad(
        vec(1.54, 1.136, z - 0.097),
        vec(2.27, 1.015, z - 0.097),
        vec(2.27, 1.015, z + 0.097),
        vec(1.54, 1.136, z + 0.097),
        cream,
      )
      s.box((front + rear) / 2, roof + 0.061, z, front - rear, 0.018, 0.194, cream)
    }
    for (const z of [-0.68, 0.68]) s.box(-2.21, 1.22, z, 0.099, 0.29, 0.072, rubber)
    s.box(-2.23, 1.37, 0, 0.35, 0.095, 2.09, rubber)
  }
}

function truck(s: Shape) {
  const red = 0xc04538
  s.box(0, 0.68, 0, 9.95, 0.58, 2.24, 0x293744)
  s.box(-1.75, 2.06, 0, 6.45, 2.34, 2.35, 0xd1d2c7)
  shell(
    s,
    0.62,
    [
      [1.53, 1.9, 1.1],
      [1.68, 1.9, 1.18],
      [4.63, 1.88, 1.18],
      [4.96, 1.8, 1.05],
    ],
    red,
  )
  s.box(2.95, 2.19, 0, 2.82, 1, 2.32, glass)
  shell(
    s,
    2.62,
    [
      [1.48, 2.87, 1.15],
      [4.48, 2.87, 1.15],
    ],
    red,
    0.09,
  )
  s.box(4.96, 1.29, 0, 0.09, 0.79, 1.36, rubber)
  s.box(4.96, 0.61, 0, 0.21, 0.21, 2.3, chrome)
  for (let i = 0; i < 5; i++) s.box(5.022, 1.002 + i * 0.143, 0, 0.066, 0.054, 1.26, chrome)
  s.box(5.07, 1.34, 0, 0.065, 0.201, 0.21, red)
  s.box(4.39, 2.23, 0, 0.085, 0.83, 0.11, red)
  s.box(-4.99, 2.04, 0, 0.05, 2.17, 0.08, 0x646669)
  for (const z of [-0.8, -0.4, 0, 0.4, 0.8]) s.box(4.43, 2.83, z, 0.12, 0.114, 0.16, 0xffbb4e)
  for (const z of [-1.18, 1.18]) {
    const side = Math.sign(z)
    s.box(4.3, 2.24, z, 0.11, 0.9, 0.08, red)
    s.box(4.14, 2.24, z * 1.115, 0.09, 0.45, 0.22, rubber)
    s.box(4.26, 2.49, z * 1.09, 0.3, 0.066, 0.29, chrome)
    s.box(2.59, 1.58, z, 0.29, 0.062, 0.07, chrome)
    s.box(2.98, 0.69, z, 0.91, 0.16, 0.16, chrome)
    s.box(-1.72, 3.151, z, 6.51, 0.116, 0.082, chrome)
    s.box(-5.011, 2.04, side * 0.42, 0.072, 2.11, 0.084, 0x67696a)
    s.box(-5.05, 1.85, side * 0.306, 0.08, 0.086, 0.26, 0x777a7b)
    s.box(-5.02, 0.84, side * 0.87, 0.11, 0.22, 0.42, 0xec452c)
    s.box(1.92, 2.2, z, 0.73, 1, 0.1, 0xc04538)
    s.box(-1.75, 1.64, z, 6.37, 0.38, 0.08, 0x259c95)
    s.box(4.94, 0.92, z * 0.8, 0.15, 0.29, 0.4, cream)
    for (let i = 0; i < 8; i++) s.box(-4.4 + i * 0.77, 2.06, z, 0.06, 2.34, 0.04, 0xa9aea9)
  }
}
// The title train has two-tone coaches. Join the paint bands along a
// shared row of vertices so the end walls have only one surface at any
// height, even when viewed nearly edge-on between the moving cars.
function carriageBody(s: Shape, length: number, coach: boolean) {
  const x = length / 2
  const ring = (y: number) => [vec(-x, y, -2), vec(x, y, -2), vec(x, y, 2), vec(-x, y, 2)]
  let base = ring(1.05)
  s.quad(base[0], base[1], base[2], base[3], 0x233640)
  const band = (top: number, color: number) => {
    const rim = ring(top)
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4
      s.quad(base[i], rim[i], rim[j], base[j], color)
    }
    base = rim
  }
  band(1.47, 0x233640)
  if (coach) band(2.485, 0x175c5d)
  const paint = coach ? cream : 0x242c32
  band(coach ? 4.235 : 3.27, paint)
  s.quad(base[0], base[3], base[2], base[1], paint)
}

function train(s: Shape, type: Type, index: number) {
  const isCoach = type === 'coach',
    titleCar = isCoach || type === 'tender',
    isWagon = type === 'wagon' || titleCar
  const color = type === 'express' ? 0x178e9b : type === 'freight' ? 0xb54635 : 0xef9127
  const l = isWagon ? 10 : 11
  s.box(0, 0.86, 0, titleCar ? l - 0.2 : l, 0.49, 2.95, 0x35343a)
  if (titleCar) carriageBody(s, l, isCoach)
  else s.box(0, 1.26, 0, l, 0.42, 4, 0x233640)
  // Couplers, buffers and two axles per bogie.
  for (const end of [-1, 1]) {
    s.box(end * (l / 2 + 0.12), 0.92, 0, 0.66, 0.5, 0.61, 0x141d25)
    for (const side of [-1, 1]) {
      s.box(end * 3.2, 0.8, side * 1.94, 2.1, 0.52, 0.47, 0x202c32)
      s.box(end * 3.2, 0.65, side * 2.15, 0.58, 0.45, 0.11, 0x4c555a)
      s.tube(
        vec((end * l) / 2, 1.3, side * 1.37),
        vec(end * (l / 2 + 0.31), 1.3, side * 1.37),
        0.155,
        0.28,
        0x303b40,
      )
    }
  }
  if (!isWagon) {
    const express = type === 'express'
    shell(
      s,
      1.41,
      [
        [-5.48, 2.49, 1.77],
        [-5.15, 2.59, 1.98],
        [4.92, 2.59, 1.98],
        [5.49, 2.41, 1.68],
      ],
      color,
      0.14,
    )
    shell(
      s,
      2.26,
      [
        [-5.42, 3.8, 1.73],
        [-5.15, 3.91, 1.96],
        [2.43, 3.91, 1.96],
      ],
      color,
      0.24,
    )
    s.box(3.17, 3.08, 0, 1.72, 1.18, 3.83, glass)
    const nose = express ? 4.13 : 4.71
    const upper = 0x5b8590
    s.quad(
      vec(5.24, 2.52, 1.73),
      vec(nose, 3.68, 1.77),
      vec(nose, 3.68, -1.77),
      vec(5.24, 2.52, -1.73),
      glass,
      upper,
      upper,
      glass,
    )
    s.beam(vec(5.25, 2.52, 0), vec(nose, 3.7, 0), 0.1, 0.135, color)
    shell(
      s,
      3.64,
      [
        [-5.47, 4, 1.85],
        [-5.18, 4, 2.025],
        [nose, 4, 2.025],
        [nose + 0.21, 3.93, 1.8],
      ],
      0x313e43,
      0.117,
    )
    for (const sign of [-1, 1]) {
      const z = sign * 1.99
      s.box(-0.1, 1.955, z, 10.11, 0.275, 0.052, white)
      s.box(-0.1, 1.657, z, 10.11, 0.066, 0.05, white)
      s.quad(
        vec(4.03, 2.49, sign * 1.916),
        vec(4.03, 3.68, sign * 1.916),
        vec(nose, 3.68, sign * 1.77),
        vec(5.24, 2.52, sign * 1.73),
        glass,
        upper,
        upper,
        glass,
      )
      s.beam(vec(nose, 3.67, sign * 1.77), vec(5.24, 2.48, sign * 1.73), 0.17, 0.21, color)
      s.beam(
        vec(5.25 - (5.24 - nose) * 0.11, 2.65, sign * 0.48),
        vec(nose + (5.24 - nose) * 0.29, 3.37, sign * 1.15),
        0.048,
        0.059,
        rubber,
      )
      s.box(2.42, 3, sign * 1.93, 0.229, 1.29, 0.12, color)
      s.box(5.476, 2.002, sign * 1.25, 0.08, 0.48, 0.8, rubber)
      for (const dz of [-0.18, 0.18]) {
        const lamp = (x: number) => vec(x, 2, sign * 1.25 + dz)
        s.tube(lamp(5.52), lamp(5.571), 0.177, 0.173, chrome, 10)
        s.tube(lamp(5.57), lamp(5.6), 0.135, 0.11, 0xfff1b3, 10)
      }
      s.box(-2.39, 3.021, z, 5.27, 0.95, 0.084, 0x22343a)
      for (let i = 0; i < 16; i++)
        s.box(-4.84 + i * 0.329, 3.02, sign * 2.053, 0.108, 0.83, 0.082, 0x556163)
      s.box(1.32, 2.52, z, 1.36, 2.09, 0.097, tint(color, 0.78))
      s.box(1.32, 3.1, sign * 2.05, 0.99, 0.8, 0.085, glass)
      for (const x of [0.59, 2.06]) {
        s.box(x, 2.21, sign * 2.109, 0.054, 1.42, 0.057, cream)
      }
      for (const y of [0.79, 1.06, 1.33]) s.box(1.33, y, sign * 2, 1.165, 0.068, 0.245, 0x899093)
      s.box(5.59, 0.82, sign * 1.36, 0.31, 0.5, 1.21, 0x233036)
      for (let j = 0; j < 3; j++)
        s.beam(
          vec(5.76, 0.655, sign * (0.85 + 0.34 * j)),
          vec(5.76, 0.999, sign * (1.12 + 0.34 * j)),
          0.13,
          0.05,
          0xfabb55,
        )
      for (const x of [-4.6, -3.3, -2, -0.7]) s.box(x, 2.29, z, 0.059, 0.34, 0.053, tint(color, 0.64))
    }
    for (let i = 0; i < 4; i++) s.box(5.501, 1.746 + i * 0.162, 0, 0.04, 0.062, 1.16, 0x454947)
    s.box(-2.2, 4.13, 0, 1.16, 0.41, 1.32, rubber)
    for (const z of [-0.37, 0.37]) s.cylinder(-2.2, 4.355, z, 0.21, 0.22, 0x475157)
    for (const x of [-4.01, 0.45]) {
      s.cylinder(x, 4.02, 0, 0.87, 0.15, 0x222e32, 14)
      for (const a of [-0.785, 0, 0.785, 1.57]) s.box(x, 4.11, 0, 1.55, 0.033, 0.098, 0x586165, a)
    }
    s.box(3.35, 4.06, 0, 0.7, 0.145, 2.11, 0x596568)
  } else if (isCoach) {
    for (const z of [-2, 2]) {
      for (let x = -4; x < 4.2; x += 1.36) {
        s.box(x, 3.3, z, 1.09, 1.26, 0.1, 0x4e3e39)
        s.box(x, 3.3, z * 1.024, 0.94, 1.13, 0.073, glass)
        s.box(x, 3.61, z * 1.044, 0.94, 0.047, 0.038, cream)
      }
      s.box(0, 2.17, z, 9.98, 0.14, 0.1, 0xe9a957)
      s.box(0, 1.63, z, 9.98, 0.06, 0.09, 0xefb85f)
      // Bring the door panel clear of the two brass stripes.
      s.box(4.01, 2, z * 1.02, 1.03, 0.72, 0.11, 0x143a42)
    }
    s.box(0, 4.3, 0, 10.36, 0.42, 4.35, rubber)
    s.box(0, 4.52, 0, 9.9, 0.25, 3.2, 0x434949)
    for (const x of [-3.6, 0, 3.6]) s.box(x, 4.71, 0, 0.51, 0.19, 1.53, 0x485459)
  } else if (type === 'tender') {
    const r = random(65)
    for (let i = 0; i < 24; i++) s.rock(r(-4, 4), 3.12, r(-1.5, 1.5), 1.6, r(0.72, 2), 1.5, 0x262933, r, 5)
    for (const z of [-2, 2]) s.box(0, 2.25, z, 9, 0.09, 0.06, 0xf2bc62)
  } else {
    const paint = [0x903d2b, 0x406c7b, 0x827152][index % 3]
    s.box(0, 2.7, 0, 9.77, 2.73, 3.7, paint)
    for (const z of [-1.88, 1.88]) {
      for (let i = -4; i <= 4; i++) s.box(i * 1.12, 2.65, z, 0.16, 2.89, 0.12, tint(paint, 1.22))
      for (const x of [-1.32, 1.32]) s.box(x, 2.77, z * 1.042, 0.097, 2.48, 0.09, 0x364247)
      s.box(0, 2.76, z * 1.04, 2.55, 2.48, 0.085, tint(paint, 0.74))
      s.box(0, 2.76, z * 1.078, 0.11, 2.48, 0.089, 0x364247)
      for (const h of [1.55, 3.89]) s.box(0, h, z * 1.07, 9.81, 0.09, 0.06, 0x273b42)
      s.box(3, 2.83, z * 1.04, 1.45, 0.64, 0.04, cream)
      s.box(3, 2.83, z * 1.055, 0.96, 0.117, 0.03, paint)
      s.box(-3.9, 1.8, z * 1.045, 0.73, 0.15, 0.054, 0xf5c862)
      const end = Math.sign(z)
      for (let j = 0; j < 7; j++) s.box(4.929 * end, 1.74 + 0.32 * j, 1.23, 0.09, 0.06, 0.81, 0x233640)
      for (const u of [0.81, 1.65]) s.box(4.925 * end, 2.72, u, 0.09, 2.45, 0.08, chrome)
    }
    s.box(0, 4.1, 0, 10, 0.16, 3.87, 0x383c3c)
    for (let i = -4; i <= 4; i++) s.box(i * 1.1, 4.19, 0, 0.12, 0.085, 3.73, 0x555f63)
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

// A soft contact patch underneath the axles also grounds the car when
// the background is cached and its shadow map only contains scenery.
function axleShade(length: number, width: number, y: number) {
  const patch = new Mesh(
    new PlaneGeometry(length + 1.6, width + 1.15),
    new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      vertexShader: `
        varying vec2 offset;
        void main(){
          offset=uv*2.-1.;
          gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        }`,
      fragmentShader: `
        varying vec2 offset;
        void main(){
          vec2 falloff=1.-smoothstep(vec2(.6,.47),vec2(1.),abs(offset));
          gl_FragColor=vec4(.014,.019,.027,.41*falloff.x*falloff.y);
          #include <colorspace_fragment>
        }`,
    }),
  )
  patch.rotation.x = -Math.PI / 2
  patch.position.y = y
  patch.raycast = () => {}
  return patch
}

export class VehicleModel {
  group = new Group()
  wheels = new Group()
  radius: number
  wake?: Wake
  private shade?: Mesh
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
    const length = isRail
      ? type === 'wagon' || type === 'coach' || type === 'tender'
        ? 10
        : 11
      : type === 'truck'
        ? 10
        : 5
    this.shade = axleShade(length, isRail ? 4 : 2.1, isRail ? -0.13 : 0.06)
    this.group.add(this.shade)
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
    const shape = new Shape()
    for (const sign of [-1, 1]) {
      const v = (d: number) => vec(0, 0, (axis + d) * sign)
      const red = type === 'steam'
      shape.tube(v(-0.18), v(0.15), r, r, isRail ? 0x475159 : rubber, 16)
      shape.tube(v(0.15), v(0.19), r, r * 0.92, red ? 0xe3663e : 0x31343b, 16)
      shape.tube(v(0.19), v(0.21), r * 0.75, r * 0.7, red ? 0xb4371f : chrome, 12)
      shape.tube(v(0.21), v(0.223), r * 0.57, r * 0.57, rubber, 12)
      shape.tube(v(0.224), v(0.245), r * 0.24, r * 0.2, chrome, 8)
      for (let j = 0; j < 6; j++) {
        const a = (j * TAU) / 6
        const spoke = (radius: number) =>
          vec(Math.cos(a) * radius * r, Math.sin(a) * radius * r, sign * (axis + 0.228))
        shape.beam(spoke(0.15), spoke(0.61), r * 0.108, r * 0.1, red ? 0xe3623f : chrome)
      }
    }
    const axle = shape.mesh()
    for (const x of wheels) {
      const mesh = x === wheels[0] ? axle : axle.clone()
      this.wheels.add(mesh)
      mesh.position.set(x, r, 0)
    }
    this.group.add(this.wheels)
  }
  spin(distance: number) {
    for (const mesh of this.wheels.children) mesh.rotation.z = -(distance / this.radius) % TAU
  }
  pose(body: Vehicle, alpha: number) {
    if (this.shade) this.shade.visible = body.contacts >= 2 && body.up.y > 0.72
    const pos = this.group.position.set(0, 0, 0)
    for (const p of body.points) pos.addScaledVector(p.prev, (1 - alpha) / 8).addScaledVector(p, alpha / 8)
    pos.addScaledVector(body.up, modelOffset(body.type))
    this.matrix.makeBasis(new V().copy(body.rear).negate(), body.up, body.side)
    this.group.quaternion.setFromRotationMatrix(this.matrix)
    this.spin(body.travel)
  }
}
