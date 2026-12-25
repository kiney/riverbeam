import type { Level } from '../core/model'
import { bankHeight, elevation } from '../core/terrain'
import { Shape, mix, random, tint, vec } from './geometry'
import { pine, tracks, type Rand } from './props'
import { arid, type Palette } from './sky'

// The lamp lenses face along the track, keeping the signal legible
// from the train as well as an oblique construction camera.
export function signal(s: Shape, x: number, y: number, z: number, dir: number, scale = 1) {
  const block = (u: number, v: number, t: number, w: number, h: number, d: number, col: number) =>
    s.box(x + dir * u * scale, y + v * scale, z + t * scale, w * scale, h * scale, d * scale, col)
  block(0, 0.22, 0, 1.08, 0.54, 1.12, 0x737572)
  block(0, 2.52, 0, 0.22, 4.76, 0.26, 0x445861)
  block(0, 3.8, 0, 0.87, 0.13, 1.72, 0x37434b)
  block(0, 5.04, 0, 0.36, 2.46, 1.25, 0x22313a)
  for (const sign of [-1, 1]) block(-0.15, 5.04, 0.62 * sign, 0.065, 2.45, 0.09, 0xb6b6a8)
  for (let i = 0; i < 3; i++) {
    const p = (u: number) => vec(x + dir * u * scale, y + (5.78 - i * 0.73) * scale, z)
    s.tube(p(0.13), p(0.38), 0.345 * scale, 0.295 * scale, 0x161f25, 10)
    s.tube(p(0.375), p(0.404), 0.218 * scale, 0.2 * scale, [0x762928, 0x8a5922, 0x82ffb1][i], 10)
    block(0.42, 6.1 - i * 0.73, 0, 0.5, 0.076, 0.65, 0x19262c)
  }
  for (const t of [-0.29, 0.29]) block(-0.33, 2.1, t, 0.07, 3.68, 0.063, 0x313e45)
  for (let i = 0; i < 8; i++) block(-0.33, 0.74 + i * 0.4, 0, 0.07, 0.071, 0.64, 0x657077)
}

// Keep all roadside details strictly outside the active 10 m lanes.
export function verge(
  s: Shape,
  l: Level,
  x: number,
  dir: number,
  z: number,
  side: number,
  rail: boolean,
  pal: Palette,
) {
  const r = random(x * 719 + z * 7919 + 1911)
  const railColor = 0x9ca7a9
  const y = bankHeight(l, x)
  for (let offset = 4; offset < 68; offset += 5) {
    const px = x + dir * offset,
      pz = z + side * 5.52
    if (elevation(l, px, pz) !== y) continue
    if (rail) {
      // Timber trackside marker with a diagonal high-visibility band.
      if (offset % 10 === 4) {
        s.box(px, 0.51, pz, 0.23, 1.14, 0.25, 0xb5aba0)
        s.box(px, 0.83, pz, 0.25, 0.32, 0.28, 0x363b3e)
        s.box(px, 1.066, pz, 0.28, 0.13, 0.29, 0xf5c15d)
      }
    } else {
      s.box(px, 0.64, pz, 0.18, 1.24, 0.23, 0xe4ddca)
      s.box(px, 1.02, pz, 0.215, 0.31, 0.25, 0x393d3d)
      s.box(px, 1.07, pz, 0.24, 0.09, 0.2, 0xff963b)
      s.box(px, 0.1, pz, 0.27, 0.24, 0.32, 0x5d635f)
      if (offset < 24 && elevation(l, px + 5 * dir, pz) === y) {
        s.box(px + dir * 2.5, 0.64, pz - side * 0.125, 5, 0.284, 0.095, railColor)
        for (const y of [0.52, 0.76]) s.box(px + dir * 2.5, y, pz - side * 0.183, 5, 0.054, 0.072, 0x78838b)
      }
    }
    for (let j = 0; j < 13; j++) {
      const dx = px + r(-2.28, 2.28),
        dz = z + side * r(5.03, 5.9)
      if (elevation(l, dx, dz) !== y) continue
      const w = r(0.045, 0.24)
      s.tri(
        vec(dx - w, 0.022, dz),
        vec(dx, 0.029, dz - w * 0.7),
        vec(dx + w, 0.018, dz + w),
        mix(pal.rock, pal.stone, r()),
      )
    }
  }
  if (rail && side < 0 && elevation(l, x + dir * 8, z - 6.8) === y) signal(s, x + dir * 8, 0, z - 6.8, dir)
}

// Continue a simplified road or track to the fog horizon. The extension
// begins outside every authored sample, traffic route and building.
export function approach(s: Shape, edge: number, sign: number, z: number, train: boolean) {
  const mid = edge + sign * 225
  s.box(mid, -0.25, z, 450, 0.57, 9.98, train ? 0x817871 : 0x495660)
  for (const side of [-1, 1])
    s.box(mid, 0.091, z + side * (train ? 2 : 4.3), 450, 0.09, 0.21, train ? 0x545458 : 0xe9ddb8)
  for (let i = 3; i < 270; i += train ? 2 : 6)
    s.box(
      edge + sign * i,
      0.06,
      z,
      train ? 0.57 : 3,
      0.062,
      train ? 5.5 : 0.16,
      train ? 0x4a3733 : 0xffcd6b,
    )
}

// Fixed road or railway above the track. The bank portal supports the first bay.
// Each subsequent bent straddles the railway, leaving the signals clear.
export function flyover(
  s: Shape,
  l: Level,
  bank: number,
  dir: number,
  z: number,
  y: number,
  reach: number,
  train: boolean,
) {
  const end = bank + dir * reach
  const mid = (bank + end) / 2
  const ground = bankHeight(l, bank)
  s.box(mid, y - 0.25, z, reach, 0.55, 9.98, train ? 0x7d7771 : 0x495660)
  tracks(s, Math.min(bank, end), Math.max(bank, end), y + 0.03, z, train)
  for (const sign of [-1, 1]) {
    const edge = z + sign * 4.93
    s.box(mid, y - 0.21, edge, reach, 0.76, 0.36, 0xb9b2a1)
    s.box(mid, y + 0.68, edge, reach, 0.19, 0.16, 0x8d999e)
    for (let d = 1; d < reach; d += 3) {
      s.box(bank + d * dir, y + 0.38, edge, 0.16, 0.74, 0.15, 0x4c575c)
      s.box(bank + d * dir, y + 0.82, edge, 0.18, 0.1, 0.19, 0xffc364)
    }
    const beam = z + sign * 3.8
    s.box(mid, y - 1.05, beam, reach, 1.16, 0.41, 0x485864)
    s.box(mid, y - 1.62, beam, reach, 0.16, 0.86, 0x344351)
    for (let d = 4; d < reach; d += 4) s.box(bank + dir * d, y - 1.04, beam, 0.14, 1.06, 0.68, 0x77868c)
  }
  for (let d = 20; d < reach; d += 20) {
    const x = bank + d * dir
    s.box(x, y - 2.22, z, 2.1, 1.1, 15, 0xa59f94)
    s.box(x, y - 1.85, z, 2.32, 0.24, 15.4, 0xd4cabb)
    for (const sign of [-1, 1]) {
      const side = z + sign * 6.8
      s.box(x, (y + ground - 3) / 2, side, 1.84, y - ground - 2, 1.54, 0x99978f)
      s.box(x, ground + 0.54, side, 2.34, 1.46, 1.96, 0x646665)
      s.beam(vec(x, y - 5, side), vec(x, y - 2.7, z + sign * 3.1), 0.88, 1.22, 0xbcb7aa)
    }
  }
}

export function foothills(s: Shape, l: Level, pal: Palette, extent: number, width: number) {
  const r = random(193 + l.span)
  const dry = arid(l.biome)
  const snow = l.biome === 'Alpine'
  for (const sign of [-1, 1]) {
    const bank = sign === 1 ? l.span : 0
    const level = bankHeight(l, bank)
    for (const side of [-1, 1]) {
      const hill = (d: number, t: number) => {
        const lift = Math.min(1, Math.max(0, (d - extent) / 57)) * Math.min(1, Math.max(0, (t - 5) / 46))
        return lift * (25 + Math.sin(d * 0.074 + t * 0.017) * 11 + Math.sin(t * 0.16 - d * 0.033) * 7)
      }
      // Plant each distant tree on the actual triangle of the coarse hillside.
      const soil = (d: number, t: number) => {
        if (d <= extent) return 0
        const x = extent + 14 * Math.floor((d - extent) / 14),
          z = 13 * Math.floor(t / 13),
          u = (d - x) / 14,
          v = (t - z) / 13
        return (
          hill(x, z) * (1 - Math.max(u, v)) +
          hill(x + 14, z + 13) * Math.min(u, v) +
          (u > v ? hill(x + 14, z) : hill(x, z + 13)) * Math.abs(u - v)
        )
      }
      let last: ReturnType<typeof vec>[] = []
      for (let d = extent; d <= extent + 340; d += 14) {
        const row = []
        for (let i = 0; i <= 12; i++) {
          const t = i * 13
          const v = vec(bank + sign * d, level + hill(d, t) - 0.25, (t + width) * side)
          row.push(v)
          if (i && last.length) {
            const base = tint(mix(pal.grass, dry ? pal.rock : pal.forest, 0.55), r(0.76, 1.06))
            s.quad(last[i - 1], last[i], v, row[i - 1], base, tint(base, 0.87), base, base)
          }
        }
        last = row
      }
      for (let i = 0; i < 220; i++) {
        const d = r(55, extent + 210),
          t = r(2, 80)
        const x = bank + sign * d,
          z = side * (width + t)
        const base = level + soil(d, t) - 0.6
        if (d > extent || elevation(l, x, z) === level)
          pine(s, r, x, base, z, r(6, 23) * (dry ? 0.46 : 1), pal, 0, snow)
      }
    }
  }
}

export function cactus(s: Shape, r: Rand, x: number, y: number, z: number, h: number) {
  const k = h * 0.17,
    color = tint(0x608151, r(0.8, 1.09))
  s.cylinder(x, y + k * 2.85, z, k * 0.36, k * 5.7, color, 8, k * 0.29)
  s.cylinder(x, y + k * 5.8, z, k * 0.29, k * 0.22, color, 8, k * 0.15)
  for (const side of [-1, 1]) {
    const a = vec(x, y + k * (side < 0 ? 1.8 : 2.7), z)
    const b = a.clone().add(vec(side * 1.24 * k, k * 0.36, k * 0.22))
    const c = b.clone().add(vec(0, r(0.9, 2.31) * k, 0))
    s.tube(a, b, k * 0.26, k * 0.29, color, 6)
    s.tube(b, c, k * 0.28, k * 0.21, color, 7)
    s.cylinder(c.x, c.y + k * 0.081, c.z, k * 0.13, k * 0.28, 0xf17743, 6)
  }
}
