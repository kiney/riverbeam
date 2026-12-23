import type { Level } from '../core/model'
import { clamp } from '../core/model'
import { sample } from '../core/terrain'
import { mix, random, Shape, tint, vec } from './geometry'
import type { Palette } from './sky'

// The solver moves the centre plane of a panel against the triangular
// riverbank. A visible panel also has a web, sleepers and cross members.
// Set the lip back on generated cliffs, tapering to zero at the riverbed.
// Never offset an author's sloping approach or change the height samples.
export const bankSetback = 1.65
export function bankX(l: Level, x: number, z: number) {
  if (x !== 0 && x !== l.span) return x
  const side = x === 0 ? -1 : 1
  if (sample(l, x, z) !== 0 || sample(l, x - 5 * side, z) !== -60) return x
  return x + side * bankSetback
}

export function escarpment(
  l: Level,
  pal: Palette,
  x: number,
  side: number,
  z: number,
  width: number,
  s: Shape,
) {
  if (bankX(l, x, z) === x || bankX(l, x, z + 5) === x) return
  const r = random(731 + x * 1403 + z * 397)
  // Shared boundary samples keep adjacent strips watertight. All points
  // inside the bridge corridor stay behind the contact slope by at least
  // 0.9 m through the first 23 m (the longest possible deck is 22.5 m).
  const layers = [
    0, 0.36, 0.74, 1.2, 2.4, 2.65, 4.7, 6.3, 6.7, 9.3, 12.5, 12.9, 17, 20, 20.45, 24, 29, 30, 36, 43, 51,
    60,
  ]
  const detail = Math.abs(z) < 40 ? 4 : 2
  let prev: ReturnType<typeof vec>[] = []
  for (let col = 0; col <= detail; col++) {
    const t = z + (5 * col) / detail
    const noise = random(89123 + x * 35 + t * 340)
    const outer = clamp((Math.abs(t) - width - 1) / 6, 0, 1)
    const row = layers.map((d, i) => {
      const factor = Math.min(d * 0.35, 1, (60 - d) * 0.06)
      const cut = [1, 5, 8, 11, 14, 17].includes(i)
      const depth =
        d + factor * (0.46 * Math.sin(t * 0.28 + d * 0.17) + 0.28 * Math.cos(t * 0.69) + noise(-0.09, 0.09))
      const face = (1 - depth / 60) * bankSetback
      const relief = d ? (cut ? 0.04 : noise(0.065, 0.17)) * (1 - depth / 60) : 0
      const ledge =
        factor * outer * (0.83 + Math.sin(d * 0.73 + t * 0.25) * 0.37 + noise(0, cut ? 0.18 : 1.04))
      const zz = t + (col && col < detail ? noise(-0.25, 0.25) * factor : 0)
      return vec(x + side * (face - depth / 12 - relief - ledge), -depth, zz)
    })
    for (let i = 1; i < row.length && prev.length; i++) {
      const depth = layers[i]
      const seam = [2, 6, 9, 12, 15, 18].includes(i)
      const base =
        depth <= 0.36
          ? pal.grass
          : depth <= 1.2
            ? mix(pal.stone, 0x513b2c, 0.52)
            : mix(pal.rock, pal.stone, clamp(depth / 34 + 0.12 * Math.sin(depth * 2.7), 0.12, 0.91))
      const shade = tint(base, (seam ? 0.58 : 1) * r(0.78, 1.08) * (depth > -l.water ? 0.64 : 1))
      s.quad(
        side === 1 ? prev[i - 1] : row[i - 1],
        side === 1 ? prev[i] : row[i],
        side === 1 ? row[i] : prev[i],
        side === 1 ? row[i - 1] : prev[i - 1],
        shade,
        tint(shade, 0.87),
        tint(shade, r(0.72, 1.04)),
        shade,
      )
    }
    prev = row
  }
  if (Math.abs(z + 2.5) <= width + 5) return
  // Scattered outcrops break up the bands beyond the shoulders.
  for (let d = r(2.5, 6); d < Math.min(55, -l.water + 4); d += r(5, 11)) {
    const xx = x + side * (0.8 - d / 12)
    s.rock(
      xx,
      -d,
      z + 2.5,
      r(3.2, 6.6),
      Math.min(d * 1.4, r(6, 15)),
      r(4.5, 8),
      tint(mix(pal.rock, pal.stone, clamp(d / 30, 0.15, 0.93)), r(0.62, 0.95)),
      r,
      8,
    )
  }
  // Loose boulders belong to the shoreline outside the fall path.
  for (let i = 0; i < 4; i++) {
    const xx = x - side * (Math.max(0, -l.water) / 12 + r(1, 3.8))
    s.rock(
      xx,
      l.water - 0.6,
      z + r(0, 5),
      r(0.65, 4.2),
      r(1, 3.4),
      r(1, 5),
      tint(pal.stone, r(0.6, 0.95)),
      r,
      7,
    )
  }
}

// A long shared headwall supports neighbouring tracks. Keep its face
// behind the bearings even when a panel turns all the way down.
export function abutment(s: Shape, bank: number, side: number, from: number, to: number) {
  const x = (u: number) => bank + side * u
  const mid = (from + to) / 2,
    w = to - from
  const r = random(173 + bank * 3 + mid * 25)
  s.box(x(2.16), -2.96, mid, 2.25, 4.94, w + 2.7, 0x645f55)
  for (let row = 0; row < 7; row++) {
    let edge = from - 1.3
    for (let col = 0; edge < to + 1.29; col++) {
      const length = Math.min(to + 1.3 - edge, col === 0 && row % 2 ? 1.12 : 2.45)
      s.box(
        x(1.05 + r(-0.03, 0.03)),
        -0.92 - row * 0.68,
        edge + length / 2,
        0.27,
        0.635,
        length - 0.045,
        tint(0xa89b86, r(0.82, 1.09)),
      )
      edge += length
    }
  }
  for (const z of [from - 0.97, to + 0.97]) {
    s.box(x(1.23), -2.85, z, 1.52, 5.31, 0.86, 0x918675)
    s.box(x(1.29), -0.43, z, 1.75, 0.41, 1.04, 0xd4c9ac)
  }
  s.box(x(1.84), -0.37, mid, 2.06, 0.54, w + 1.2, 0xcac1ae)
  s.box(x(0.31), -0.27, mid, 0.61, 0.51, w, 0x414951)
  s.box(x(0.31), 0.018, mid, 0.55, 0.06, w, 0x6a7074)
  for (const u of [0.11, 0.24, 0.37, 0.5]) s.box(x(u), 0.051, mid, 0.06, 0.02, w, 0x363c42)
  for (let z = from; z <= to; z += 10) {
    s.box(x(0.68), -0.41, z, 1.66, 0.44, 1.52, 0x535961)
    s.box(x(0.51), -0.15, z, 1.09, 0.19, 1.28, 0x282e36)
    for (const n of [-1, 1]) s.cylinder(x(0.93), -0.11, z + n * 0.53, 0.095, 0.33, 0xc9baa1, 6)
  }
}
