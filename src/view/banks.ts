import type { Level, Point } from '../core/model'
import { clamp } from '../core/model'
import { shelfHeight } from '../core/site'
import { bankHeight, elevation, sample } from '../core/terrain'
import { mix, random, Shape, tint, vec } from './geometry'
import type { Palette } from './sky'

// The solver moves the centre plane of a panel against the triangular
// riverbank. A visible panel also has a web, sleepers and cross members.
// Set the lip back on generated cliffs, tapering to zero at the riverbed.
// Never offset an author's sloping approach or change the height samples.
export const bankSetback = 1.65
const shelfSetback = 1.25
// A raised island with a fixed deck joint can have a panel fold down
// on either side. Narrow only the flanks of the generated rock shelf.
function pierWidth(l: Level, x: number, deckOnly = true) {
  if (x <= 0 || x >= l.span) return 0
  const top = sample(l, x, 0)
  if (top >= 0 || top <= -60) return 0
  let width = 0
  for (const a of l.anchors)
    if (a.x === x && (!deckOnly || a.y === 0)) width = Math.max(width, Math.abs(a.z))
  return width
}
// A template or imported level has its own ID. Only move points that
// still match the generated profile after an editor stroke.
function shelfSide(l: Level, x: number, z: number, deckOnly: boolean) {
  const y = sample(l, x, z)
  if (y <= -60 || y >= 0) return 0
  for (const distance of [-5, 5, -10, 10]) {
    const centre = x - distance
    if (sample(l, centre, z) <= y) continue
    const width = pierWidth(l, centre, deckOnly)
    if (!width) continue
    const flank = shelfHeight(sample(l, centre, 0), distance, z, width)
    if (flank !== undefined && Math.abs(y - flank) < 1e-6) return Math.sign(distance)
  }
  return 0
}
export function bankX(l: Level, x: number, z: number) {
  if (x < 0 || x > l.span) return x
  if (x > 0 && x < l.span) return x - shelfSide(l, x, z, true) * shelfSetback
  if (sample(l, x, z) !== bankHeight(l, x)) return x
  const side = x === 0 ? -1 : 1
  const toe = x - 5 * side
  // On Shale Shelf the first cell ends at the foot of a submerged pier.
  const bed = sample(l, toe, z)
  if (bed !== -60 && (bed > -40 || !shelfSide(l, toe, z, false))) return x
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
  // Shared boundary samples keep adjacent strips watertight. Use the
  // actual slope when a submerged shelf meets the foot of the cliff.
  const toe = x - 5 * side
  const raised = sample(l, toe, z) !== -60 || sample(l, toe, z + 5) !== -60
  const rim = bankHeight(l, x)
  const scale = (60 + rim) / 60
  const waterDepth = (rim - l.water) / scale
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
      const y = raised ? elevation(l, x - (side * depth) / 12, zz) : rim - depth * scale
      return vec(x + side * (face - depth / 12 - relief - ledge), y, zz)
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
      const shade = tint(base, (seam ? 0.58 : 1) * r(0.78, 1.08) * (depth > waterDepth ? 0.64 : 1))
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
  for (let d = r(2.5, 6); d < Math.min(55, waterDepth + 4); d += r(5, 11)) {
    const xx = x + side * (0.8 - d / 12)
    s.rock(
      xx,
      rim - d * scale,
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
    const xx = x - side * (Math.max(0, waterDepth) / 12 + r(1, 3.8))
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
// The saddle coincides with the fixed point. Keep the legs of a tall
// portal outside the lanes, even when two tracks share a central anchor.
export function pylon(s: Shape, l: Level, a: Point) {
  const { x, y } = a
  const joins = (dz: number) => l.anchors.some((p) => p.x === x && p.y === y && p.z === a.z + dz)
  const left = joins(-10),
    right = joins(10)
  const higher = l.anchors.some((p) => p.x === x && p.z === a.z && p.y > y)
  const bracket = y > 0 && (higher || (!!l.stock.hydraulic && y < 12)) && (left || right)
  const portal = !bracket && y >= 12 && (left || right)
  const pier = y === 0 && (left || right) && pierWidth(l, x) > 0
  const side = portal || pier || bracket ? Number(left) - Number(right) : 0
  const z = a.z + side * 2.1
  const foot = elevation(l, x, z),
    h = y - foot,
    w = h > 18 ? 2.45 : 1.75
  if (h <= 0) return
  const gray = 0x9b9891,
    pale = 0xc3bcae,
    dark = 0x53595c
  if (bracket) {
    // A landing or a guide pivot shares the outboard tower. Leave the
    // vertical path underneath the bearing free for the travelling deck.
    if (!side) return
    s.box(x, y - 0.18, z - side * 0.76, 1.52, 0.73, 2.1, dark)
    s.tube(vec(x, y, a.z), vec(x, y, z), 0.38, 0.38, 0xe59032, 12)
    s.box(x, y - 0.2, z, 2.65, 0.72, 2.66, 0xe59032)
    if (higher) return
  } else if (pier) {
    // Let both spans rotate about a narrow axle. A broad cap under the
    // rails would cut through the first sleepers when the span falls.
    if (left) s.tube(vec(x, -0.23, a.z - 10), vec(x, -0.23, a.z), 0.16, 0.16, dark, 10)
    if (!side) return
    const tip = a.z + side * 1.05
    s.box(x, -0.34, tip, 1.84, 0.33, 1.47, dark)
    s.box(x, -0.12, tip, 1.64, 0.24, 1.21, 0x343b3e)
    if (higher) return
  } else {
    s.box(x, y - 0.34, a.z, 1.84, 0.33, 1.84, dark)
    s.box(x, y - 0.12, a.z, 1.64, 0.24, 1.62, 0x343b3e)
  }
  if (portal) {
    if (left) {
      s.box(x, y - 1.37, a.z - 5, 1.82, 1.42, 10, gray)
      s.box(x, y - 0.62, a.z - 5, 2.16, 0.25, 10, pale)
    }
    if (!side) return
    s.beam(vec(x, y - 4.25, z), vec(x, y - 1.83, z - side * 4.15), 0.77, 1.14, pale)
    s.box(x, y - 1.37, a.z + side, 1.84, 1.42, 2.2, gray)
    if (l.stock.hydraulic && y >= 20) {
      // Outboard hoist housings and warning stripes sit clear of the arms.
      s.box(x, y + 0.35, z, 2.72, 1.3, 2.82, 0x354854)
      s.box(x, y + 1, z, 2.86, 0.21, 2.98, 0xe99a36)
      s.cylinder(x, y + 1.31, z, 0.31, 0.47, 0xffd469, 8)
      for (const dir of [-1, 1]) {
        const face = z + 1.42 * dir
        for (let i = -1; i <= 1; i++)
          s.beam(
            vec(x + i * 0.76 - 0.22, y - 0.08, face),
            vec(x + i * 0.76 + 0.22, y + 0.79, face),
            0.34,
            0.05,
            0xffbc47,
          )
      }
    }
  }
  // Embed the entire footing in the sloping island. Taking only the
  // elevation at the centre leaves the corners suspended over the rock.
  const size = w + 0.6
  if (x > 0 && x < l.span && foot > -60) {
    let bottom = foot
    for (const dx of [-size / 2, 0, size / 2])
      for (const dz of [-size / 2, 0, size / 2]) bottom = Math.min(bottom, elevation(l, x + dx, z + dz))
    const depth = foot - bottom + 0.6 + (pierWidth(l, x) ? shelfSetback : 0)
    s.box(x, foot - depth / 2, z, size, depth + 0.21, size, 0x746e64)
  } else if (portal && bankX(l, x, z) !== x) {
    const dir = x === 0 ? -1 : 1
    s.box(x + dir * 1.02, foot - 2.13, z, 4.36, 4.7, size, 0x837b6e)
  }
  if (h <= 1.2) {
    s.box(x, y - 0.89, z, size, 0.82, size, pale)
    return
  }
  const sole = foot - 0.31
  const shaft = h - 0.69
  s.box(x, sole + shaft / 2, z, w, shaft, w, gray)
  s.box(x, y - 1.08, z, w + 0.38, 0.64, w + 0.38, 0x776e61)
  const reach = portal ? side * 0.7 : 0
  s.box(x, y - 0.78, z - reach, w + 0.85, 0.56, w + 0.85 + Math.abs(reach) * 2, pale)
  const wet = foot < l.water && y > l.water + 1.6
  if (wet) {
    // The waterline picks up a darker band of stone.
    s.box(x, l.water - 0.29, z, w + 0.31, 1.74, w + 0.31, 0x525b57)
    s.box(x, l.water + 0.66, z, w + 0.39, 0.18, w + 0.39, 0x89857d)
  }
  if (h > 4) {
    s.box(x, foot + 0.21, z, w + 0.87, 1.54, w + 0.87, 0x746e64)
    // Recessed faces leave the corner ribs in the light.
    for (const dir of [-1, 1]) {
      s.box(x + w * 0.498 * dir, foot + shaft * 0.5, z, 0.07, shaft - 0.99, w * 0.55, 0x807e76)
      s.box(x, foot + shaft * 0.5, z + w * 0.498 * dir, w * 0.55, shaft - 0.99, 0.07, 0x807e76)
    }
    for (let i = 4; i < h - 0.5; i += 4) s.box(x, y - i, z, w + 0.072, 0.085, w + 0.072, 0x645f5a)
  }
  if (y <= 0) {
    // A cap beam spans adjacent pier legs beneath a fixed deck.
    if (left && !pier) s.box(x, y - 1.16, z - 5, w, 0.88, 10, pale)
  } else if (h > 12) {
    for (const v of [3.15, 4.52]) {
      s.box(x, y - v, z, w + 0.133, 0.74, w + 0.133, 0xe27039)
      s.box(x, y - v + 0.38, z, w + 0.15, 0.092, w + 0.15, 0xffd692)
    }
  }
}

// Sandstone strata wrap over the railway. Keep the low buttresses out
// of the train corridor and cut away the near pair in the side view.
export function sandstoneArch(l: Level, pal: Palette, near: Shape, far: Shape) {
  const r = random(612)
  const roof = new Shape()
  for (const bank of [-15, l.span + 15]) {
    for (const dir of [-1, 1]) {
      const wall = dir > 0 ? near : far
      for (let i = 0; i < 8; i++) {
        const x = bank + r(-10, 10)
        const h = r(22, 39)
        wall.rock(
          x,
          h * 0.44,
          dir * r(16, 21),
          r(13, 23),
          h,
          r(13, 16),
          mix(pal.stone, pal.rock, r()),
          r,
          8,
        )
      }
    }
  }
  // Sweep a closed, faceted cross-section along the arch. The inner
  // curve passes just above the three pairs of anchor shoes.
  const cuts = [
    [-7, 0],
    [-10, 3],
    [-11, 7],
    [-10, 8],
    [-11, 12],
    [-8, 16],
    [7, 16],
    [11, 12],
    [10, 8],
    [11, 7],
    [10, 3],
    [7, 0],
  ]
  const shades = [0.55, 0.79, 0.42, 0.94, 1.08, 1.22, 1.08, 0.94, 0.42, 0.79, 0.55, 0.35]
  let prev: ReturnType<typeof vec>[] = []
  for (let x = -25; x <= l.span + 25; x += 5) {
    const t = (x - l.span / 2) / 40
    const base = Math.max(12, 37.5 - 10 * t * t)
    const cap = 1 + 0.38 * t * t
    const slice = cuts.map(([z, h]) =>
      vec(x + r(-1.3, 1.3), base + h * cap + r(-0.65, 0.65), z * (1 + 0.2 * t * t) + r(-1, 1)),
    )
    for (const [i, p] of slice.entries()) {
      const j = (i + 1) % slice.length
      if (prev.length) roof.quad(prev[i], p, slice[j], prev[j], tint(pal.rock, shades[i] * r(0.85, 1.09)))
      if (!prev.length || x === l.span + 25) roof.tri(p, slice[j], vec(x, base + 8 * cap, 0), pal.stone)
    }
    prev = slice
    if (r() < 0.7)
      roof.rock(
        x,
        base + 15 * cap,
        r(-4, 4),
        r(7, 15),
        r(3, 10),
        r(8, 15),
        mix(pal.rock, pal.stone, r(0, 0.5)),
        r,
      )
  }
  for (const { x, y, z } of l.anchors) {
    roof.cylinder(x, y + 2.6, z, 0.6, 5.2, 0x444349, 10)
    roof.box(x, y + 1.15, z, 3.8, 0.7, 3.4, 0x53595c)
    roof.box(x, y + 0.72, z, 3, 0.22, 2.7, 0xe89b37)
    for (const dx of [-1.4, 1.4]) roof.cylinder(x + dx, y + 0.68, z, 0.21, 0.6, 0xcac6af, 6)
  }
  return roof
}
