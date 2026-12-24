import { Vector3 } from 'three'
import { clamp, round, type Level, type Point } from './model'

// Render mesh, ray contacts, builder and sculpting tools share the same triangular height field.
export const cellSize = 5
export const bankHeight = (l: Level, x: number) => l.banks?.[x <= 0 ? 0 : 1] ?? 0
export const sample = (l: Level, x: number, z: number) =>
  l.heights[x + ',' + z] ?? (x > 0 && x < l.span ? -60 : bankHeight(l, x))
export function elevation(l: Level, x: number, z: number, normal?: Vector3) {
  const x0 = Math.floor(x / 5) * 5,
    z0 = Math.floor(z / 5) * 5,
    s = (x - x0) / 5,
    t = (z - z0) / 5
  const a = sample(l, x0, z0),
    b = sample(l, x0 + 5, z0 + 5)
  const c = s > t ? sample(l, x0 + 5, z0) : sample(l, x0, z0 + 5)
  const dx = s > t ? c - a : b - c,
    dz = s > t ? b - c : c - a
  normal?.set(-dx, 5, -dz).normalize()
  return a + dx * s + dz * t
}

export function buried(l: Level, p: Point) {
  return [
    [0.1, 0],
    [-0.1, 0],
    [0, 0.1],
    [0, -0.1],
  ].some(([x, z]) => elevation(l, p.x + x, p.z + z) > p.y + 1e-6)
}

// The height is linear up to the next grid line or cell diagonal (x-z = 5k).
// Subdivide a sweep at those boundaries and solve the first entry exactly.
function boundary(a: number, v: number) {
  if (Math.abs(v) < 1e-12) return Infinity
  return ((v > 0 ? Math.floor(a / 5) + 1 : Math.ceil(a / 5) - 1) * 5 - a) / v
}
export function terrainHit(l: Level, start: Point, delta: Point, n: Vector3) {
  let t = 0,
    h = start.y - elevation(l, start.x, start.z)
  if (h < -1e-6) return Infinity
  let tx = boundary(start.x, delta.x),
    tz = boundary(start.z, delta.z),
    td = boundary(start.x - start.z, delta.x - delta.z)
  // Editor picking rays may cross hundreds of grid cells. For each family
  // of lines the number of crossings is bounded by the projected length.
  const crossings = 4 + (Math.abs(delta.x) + Math.abs(delta.z) + Math.abs(delta.x - delta.z)) / cellSize
  const limit = Math.min(8192, crossings)
  for (let i = 0; i < limit; i++) {
    const end = Math.min(1, tx, tz, td)
    const b = start.y + end * delta.y - elevation(l, start.x + end * delta.x, start.z + end * delta.z)
    if (b <= 0 && b < h) {
      const m = (t + end) * 0.5
      elevation(l, start.x + m * delta.x, start.z + m * delta.z, n)
      return Math.max(0, t + ((end - t) * h) / (h - b))
    }
    if (end === 1) break
    if (tx === end) tx += 5 / Math.abs(delta.x)
    if (tz === end) tz += 5 / Math.abs(delta.z)
    if (td === end) td += 5 / Math.abs(delta.x - delta.z)
    t = end
    h = b
  }
  return Infinity
}

export type Brush = 'raise' | 'lower' | 'flatten' | 'reset'
export function sculpt(l: Level, p: Point, mode: Brush, radius: number, height: number, strength: number) {
  const r = Math.ceil(radius / 5) * 5,
    cx = round(p.x, 5),
    cz = round(p.z, 5)
  for (let x = cx - r; x <= cx + r; x += 5) {
    for (let z = cz - r; z <= cz + r; z += 5) {
      const distance = Math.hypot(x - cx, z - cz)
      if (distance > radius) continue
      const factor = (1 + Math.cos((Math.PI * distance) / radius)) / 2
      const k = x + ',' + z
      if (mode === 'reset') delete l.heights[k]
      else
        l.heights[k] = clamp(
          mode === 'flatten' ? height : sample(l, x, z) + factor * strength * (mode === 'lower' ? -1 : 1),
          -120,
          120,
        )
    }
  }
}
