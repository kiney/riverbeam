import { type Decor, type Point } from '../core/model'
import { Shape, mix, random, TAU, tint, vec, type Ink } from './geometry'
import type { Palette } from './sky'

export type Rand = ReturnType<typeof random>
export function cypress(s: Shape, r: Rand, x: number, y: number, z: number, h: number, pal: Palette) {
  const width = h * r(0.06, 0.1)
  const green = tint(pal.pine, r(0.68, 1.24))
  const crown = mix(green, pal.birch, 0.34)
  const base = vec(x, y + h * 0.13, z)
  const waist = vec(x, y + h * 0.32, z)
  const neck = vec(x + r(-0.15, 0.15), y + h * 0.75, z)
  const angle = r(0, TAU)
  s.cylinder(x, y + h * 0.1, z, h * 0.016, h * 0.2, 0x61422c, 5)
  s.tube(base, waist, 0, width, tint(green, 0.46), 7, false, green, angle)
  s.tube(waist, neck, width, width * 0.65, green, 7, false, green, angle)
  s.tube(neck, vec(x, y + h, z), width * 0.65, 0, green, 7, false, crown, angle)
}

export function pine(
  s: Shape,
  r: Rand,
  x: number,
  y: number,
  z: number,
  h: number,
  pal: Palette,
  detail = 1,
  snow = false,
) {
  const a = r(0, TAU),
    w = h * r(0.15, 0.23)
  const color = mix(pal.pine, 0x122532, r(0.03, 0.46))
  const tip = mix(color, 0x9ca74e, r(0.01, 0.22))
  if (detail === 0) {
    s.tube(vec(x, y, z), vec(x, y + h * 0.71, z), w, 0, tint(color, 0.67), 5, false, color, a)
    s.tube(
      vec(x, y + h * 0.34, z),
      vec(x, y + h, z),
      w * 0.84,
      0,
      color,
      5,
      false,
      snow ? pal.snow : tip,
      a + 0.52,
    )
    return
  }
  s.cylinder(x, y + h * 0.2, z, h * 0.029, h * 0.44, 0x624337, 5, h * 0.017)
  const tiers = detail === 1 ? 3 : 5
  for (let i = 0; i < tiers; i++) {
    const u = i / (tiers - 1)
    const bottom = y + h * (0.12 + u * 0.53),
      top = y + h * (0.63 + u * 0.37)
    const width = w * (1 - u * 0.48)
    const n = detail === 1 ? 7 : 10
    const base = vec(x, bottom, z),
      crown = vec(x, top, z)
    const ring = []
    for (let k = 0; k < n; k++) {
      const b = a + (TAU * k) / n + i * 0.5,
        d = width * r(0.78, 1.15)
      ring.push(vec(x + Math.sin(b) * d, bottom + h * r(-0.045, 0.04), z - Math.cos(b) * d))
    }
    const shade = tint(color, 0.65 + 0.44 * u)
    for (let k = 0; k < n; k++) {
      const f = ring[k],
        g = ring[(k + 1) % n]
      const hue = tint(shade, 0.88 + 0.15 * Math.sin(a + k * 2.35))
      s.tri(f, crown, g, hue, tip, hue)
      if (detail === 2) {
        s.tri(f, g, base, tint(shade, 0.61))
        // Drooping boughs break up the concentric crown, with a bright
        // upper ridge tapering to a fork of shaded needles.
        const outer = f.clone().lerp(g, 0.5).sub(base).multiplyScalar(r(1.25, 1.58)).add(base)
        outer.y = bottom - h * r(0.002, 0.06)
        const root = base.clone().lerp(crown, 0.47)
        const mid = outer.clone().lerp(root, 0.38)
        mid.y += h * 0.043
        const edge = mix(hue, tip, r(0.24, 0.85))
        const light = snow ? mix(pal.snow, 0xaed3ea, 0.49) : tip
        s.tri(f, mid, outer, shade, light, edge)
        s.tri(mid, g, outer, light, hue, edge)
        s.tri(root, mid, f, hue, light, shade)
        s.tri(g, mid, root, hue, light, shade)
        s.tri(f, outer, g, tint(shade, 0.49))
      }
      if (snow) {
        const p = f.clone().lerp(crown, r(0.08, 0.31)),
          q = g.clone().lerp(crown, r(0.08, 0.31))
        p.y += h * 0.018
        q.y += h * 0.018
        s.tri(p, crown.clone().add(vec(0, h * 0.02, 0)), q, 0xe2eff5)
      }
    }
  }
}

export function birch(s: Shape, r: Rand, x: number, y: number, z: number, h: number, pal: Palette) {
  s.cylinder(x, y + h * 0.35, z, h * 0.032, h * 0.75, 0xac9775, 6, h * 0.021)
  const leaf = mix(pal.birch, 0xffcb45, r(0, 0.27))
  for (let i = 0; i < 4; i++) {
    const off = i === 3 ? 0 : h * 0.165,
      theta = i * 2.1
    if (i < 3) {
      s.tube(
        vec(x, y + h * (0.2 + 0.085 * i), z),
        vec(x + Math.cos(theta) * off, y + h * (0.48 + i * 0.09), z + Math.sin(theta) * off),
        h * 0.022,
        h * 0.009,
        0x765741,
        5,
        false,
      )
      s.rock(
        x + Math.cos(theta + 0.65) * h * 0.19,
        y + h * (0.56 + i * 0.082),
        z + Math.sin(theta + 0.65) * h * 0.19,
        h * 0.3,
        h * 0.31,
        h * 0.32,
        tint(leaf, r(0.85, 1.23)),
        r,
        5,
      )
    }
    s.rock(
      x + Math.cos(theta) * off,
      y + h * (0.48 + i * 0.09),
      z + Math.sin(theta) * off,
      h * 0.36,
      h * 0.45,
      h * 0.39,
      tint(leaf, 0.68 + i * 0.14),
      r,
      6,
    )
  }
}
function building(s: Shape, p: Point, scale: number, angle: number, snow: boolean) {
  const c = Math.cos(angle),
    t = Math.sin(angle)
  const local = (u: number, v: number, w: number) =>
    vec(p.x + (u * c + w * t) * scale, p.y + v * scale, p.z + (w * c - u * t) * scale)
  const block = (u: number, v: number, w: number, x: number, y: number, z: number, color: Ink) => {
    const a = local(u, v, w)
    s.box(a.x, a.y, a.z, x * scale, y * scale, z * scale, color, angle)
  }
  block(0, 1.6, 0, 6, 3.8, 4, 0xe4c99b)
  block(0, 0.35, 0, 6.2, 0.7, 4.2, 0x6a5751)
  const tile = snow ? 0xe9f1fb : 0x9e4735
  for (const sign of [-1, 1]) {
    s.tri(local(3 * sign, 3.5, -2), local(3 * sign, 3.5, 2), local(3 * sign, 5.1, 0), 0xe6ca96)
    s.quad(
      local(-3.45, 3.1, sign * 2.6),
      local(-3.45, 5.2, 0),
      local(3.45, 5.2, 0),
      local(3.45, 3.1, sign * 2.6),
      tile,
    )
    for (let i = 1; i <= 7; i++) {
      const step = i / 7
      block(0, 5.21 - 2.1 * step, sign * 2.6 * step, 6.99, 0.076, 0.132, tint(tile, 0.76))
      block(0, 0.682 + i * 0.36, sign * 2.003, 6.05, 0.03, 0.025, 0xb38c67)
    }
    block(0, 3.11, sign * 2.57, 7, 0.19, 0.14, 0x684938)
    block(sign * 2.955, 1.9, 0, 0.16, 3.07, 4.14, 0xd4b383)
    block(sign * 3.068, 2.13, 0, 0.18, 1.38, 1.34, 0x493832)
    block(sign * 3.185, 2.13, 0, 0.081, 1.13, 1.11, 0xf5c678)
    block(sign * 3.228, 2.13, 0, 0.055, 1.2, 0.08, 0x48392f)
    block(sign * 3.228, 2.13, 0, 0.055, 0.075, 1.15, 0x48392f)
    block(sign * 3.087, 3.84, 0, 0.093, 0.46, 0.77, 0x412f29)
    for (const side of [-1, 1]) {
      block(sign * 2.94, 1.96, side * 2.052, 0.19, 3.09, 0.18, 0x674432)
      s.beam(
        local(sign * 3.47, 3.1, side * 2.65),
        local(sign * 3.47, 5.24, 0),
        0.17 * scale,
        0.16 * scale,
        0x6c4231,
      )
    }
    for (const x of [-2, 2]) {
      block(x, 1.95, 2.025 * sign, 1.2, 1.35, 0.08, 0x4a3733)
      block(x, 1.95, 2.08 * sign, 0.95, 1.08, 0.06, 0xffc475)
      block(x, 1.95, 2.12 * sign, 0.09, 1.16, 0.05, 0x51352d)
      block(x, 1.97, 2.12 * sign, 1, 0.089, 0.048, 0x51352d)
      block(x, 1.22, 2.14 * sign, 1.36, 0.13, 0.39, 0x84543a)
      for (const edge of [-1, 1]) block(x + edge * 0.762, 1.95, 2.056 * sign, 0.27, 1.34, 0.091, 0x3e6561)
    }
  }
  block(0, 1.35, 2.06, 1.1, 2.7, 0.12, 0x395e5d)
  for (const x of [-0.62, 0.62]) block(x, 1.59, 2.109, 0.146, 2.52, 0.22, 0x5c4235)
  block(0, 2.78, 2.13, 1.47, 0.19, 0.27, 0x5c4235)
  block(0.39, 1.46, 2.16, 0.11, 0.13, 0.13, 0xfbb65b)
  block(0, 2.09, 2.14, 0.58, 0.55, 0.062, 0xffd288)
  block(0, 0.19, 2.39, 1.73, 0.38, 1.03, 0x80786c)
  block(0, 0.08, 3.15, 1.71, 0.17, 0.55, 0x96897b)
  block(0, 5.21, 0, 7.19, 0.21, 0.28, snow ? 0xe3ebf2 : 0x75392e)
  block(1.7, 4.95, -0.55, 0.65, 2, 0.75, 0x70423a)
  block(1.7, 5.95, -0.55, 0.89, 0.23, 1.03, 0x543d35)
  block(1.7, 6.09, -0.55, 0.53, 0.15, 0.59, 0x343238)
}
export function prop(shape: Shape, r: Rand, decor: Decor, pal: Palette, snow = false) {
  const { kind, x, y, z, size: k, angle } = decor
  switch (kind) {
    case 'Pine':
      pine(shape, r, x, y, z, 10 * k, pal, 2, snow)
      break
    case 'Birch':
      birch(shape, r, x, y, z, 8 * k, pal)
      break
    case 'Rock':
    case 'Boulder': {
      const dim = k * (kind === 'Rock' ? 2 : 8)
      shape.rock(x, y, z, dim, dim * 0.9, dim * 0.8, pal.rock, r)
      break
    }
    case 'Cabin':
      building(shape, decor, k, angle, snow)
      break
    case 'Lighthouse': {
      for (let i = 0; i < 4; i++)
        shape.cylinder(
          x,
          y + k * (1.9 + i * 3.8),
          z,
          k * (2.5 - i * 0.25),
          3.8 * k,
          i % 2 ? 0xc04532 : 0xf8edd1,
          12,
          k * (2.25 - i * 0.25),
        )
      shape.cylinder(x, y + k * 15.25, z, k * 2, 0.4 * k, 0x314453, 12)
      shape.cylinder(x, y + k * 16.5, z, k * 1.3, 2.3 * k, 0xffcd6c, 10)
      shape.cylinder(x, y + k * 18.3, z, k * 1.85, 1.55 * k, 0x9d3425, 12, 0)
      shape.cylinder(x, y + k * 0.36, z, 2.92 * k, k * 0.84, 0x5c5753, 12)
      shape.cylinder(x, y + k * 14.77, z, 1.64 * k, k * 0.73, 0xf7e4c9, 12, 2.13 * k)
      shape.cylinder(x, y + k * 19.45, z, k * 0.091, k * 1.36, 0x4a4644, 7)
      shape.box(x, y + 1.79 * k, z + 2.42 * k, 1.52 * k, 2.48 * k, 0.25 * k, 0x233d48)
      shape.box(x, y + 1.91 * k, z + 2.59 * k, 1.23 * k, 2.19 * k, 0.12 * k, 0x6b4439)
      for (let i = 0; i < 12; i++) {
        const pt = (j: number, h: number) =>
          vec(x + 1.95 * k * Math.sin((j * TAU) / 12), y + h * k, z + 1.95 * k * Math.cos((j * TAU) / 12))
        shape.beam(pt(i, 15.37), pt(i, 16.45), 0.075 * k, 0.075 * k, 0x314453)
        shape.beam(pt(i, 16.43), pt(i + 1, 16.43), 0.077 * k, 0.077 * k, 0x314453)
      }
      for (const i of [1, 2, 3]) {
        shape.box(
          x,
          y + (1.9 + i * 3.8) * k,
          z + (2.39 - i * 0.25) * k,
          0.89 * k,
          1.37 * k,
          0.21 * k,
          0x3c4147,
        )
        shape.box(
          x,
          y + (1.9 + i * 3.8) * k,
          z + (2.49 - i * 0.25) * k,
          0.62 * k,
          1.05 * k,
          0.096 * k,
          0xffc867,
        )
      }
      for (let i = 0; i < 8; i++)
        shape.cylinder(
          x + k * 1.32 * Math.cos((i * TAU) / 8),
          y + 16.5 * k,
          z + k * 1.32 * Math.sin((i * TAU) / 8),
          0.07 * k,
          2.3 * k,
          0x314453,
          5,
        )
      break
    }
    case 'Windmill': {
      shape.cylinder(x, y + 5 * k, z, 2.9 * k, 10 * k, 0xf5ebca, 8, 2 * k)
      shape.cylinder(x, y + 11 * k, z, 2.6 * k, 2.6 * k, 0xa74930, 8, 0)
      const mid = vec(x, y + 9 * k, z + 2.6 * k)
      shape.cylinder(x, y + k * 0.46, z, 3.11 * k, k * 0.91, 0x736357, 10)
      shape.box(x, y + 1.63 * k, z + 2.69 * k, 1.56 * k, 2.43 * k, 0.28 * k, 0x5a4135)
      shape.tube(mid, mid.clone().add(vec(0, 0, 0.51 * k)), 0.61 * k, 0.4 * k, 0xe3973c, 10)
      for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) / 2 + angle + 0.3
        const v = (u: number, t: number) =>
          mid
            .clone()
            .add(vec(k * (u * Math.cos(a) - t * Math.sin(a)), k * (u * Math.sin(a) + t * Math.cos(a)), 0))
        shape.quad(v(2, 0), v(7, 0), v(7, 1.33), v(2, 0.78), 0xffedc3)
        shape.beam(v(2, 0.79), v(7, 1.33), k * 0.09, k * 0.12, 0x85513a)
        for (let j = 2; j <= 7; j++)
          shape.beam(v(j, 0), v(j, 0.56 + j * 0.11), 0.09 * k, 0.11 * k, 0x674832)
        shape.beam(
          mid,
          mid.clone().add(vec(k * 7 * Math.cos(a), k * 7 * Math.sin(a), 0)),
          k * 0.58,
          k * 0.3,
          0x86523c,
        )
      }
      break
    }
    case 'Signal': {
      shape.cylinder(x, y + 2.7 * k, z, k * 0.13, k * 5.4, 0x4e5e5e)
      shape.box(x, y + 5.4 * k, z, k * 1.3, k * 1.9, k * 0.5, 0x303a3e, angle)
      shape.cylinder(x, y + 6.6 * k, z, k * 0.37, k * 0.6, 0xffad29)
      break
    }
  }
}

export function tracks(shape: Shape, x0: number, x1: number, y: number, z: number, train: boolean) {
  const length = x1 - x0,
    mid = (x0 + x1) / 2
  if (train) {
    const n = Math.max(1, Math.round(length / 1.48))
    for (let j = 0; j < n; j++) {
      const x = x0 + ((j + 0.5) * length) / n
      shape.box(x, y + 0.045, z, 0.5, 0.12, 5.6, [0x614338, 0x523b34, 0x714e3d][j % 3])
      for (const sign of [-1, 1]) {
        shape.box(x, y + 0.126, z + sign * 2, 0.38, 0.055, 0.72, 0x2d353a)
        shape.box(x, y + 0.182, z + sign * 2.26, 0.135, 0.085, 0.12, 0x838486)
      }
    }
    for (const i of [-2, 2]) {
      shape.box(mid, y + 0.15, z + i, length, 0.06, 0.35, 0x443832)
      shape.box(mid, y + 0.195, z + i, length, 0.12, 0.14, 0x69554b)
      shape.box(mid, y + 0.26, z + i, length, 0.075, 0.27, 0xc0beb2)
    }
  } else {
    for (const i of [-4.3, 4.3]) shape.box(mid, y + 0.018, z + i, length, 0.03, 0.18, 0xf6ebc9)
    const n = Math.max(1, Math.round(length / 6))
    for (let i = 0; i < n; i++) {
      const x = x0 + ((i + 0.5) * length) / n
      shape.box(x, y + 0.02, z, Math.min(3, (length / n) * 0.52), 0.04, 0.16, 0xffcd6b)
      for (const sign of [-1, 1]) {
        shape.box(x, y + 0.022, z + sign * 4.51, 0.21, 0.06, 0.11, 0xf4ca6b)
      }
    }
  }
}
