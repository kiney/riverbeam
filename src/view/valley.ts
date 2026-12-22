import { clamp, type Level } from '../core/model'
import { mix, random, Shape, tint, vec } from './geometry'
import { pine } from './props'
import { palettes } from './sky'

// The river is straight throughout the task, including approaches and
// the whole ship route. Beyond the last authored sample it bends out of
// sight between two wooded ridges. No collision geometry is added.
export function distantValley(l: Level, zStart: number, menu: boolean, initialBend: number) {
  const shape = new Shape(),
    pal = palettes[l.biome],
    r = random(937 + l.span)
  const relief = menu ? 0.34 : l.biome === 'Canyon' ? 1.25 : l.biome === 'Estuary' ? 0.59 : 1
  const rocks = random(14313)
  const offsets = [-860, -510, -380, -300, -230, -175, -130, -96, -70, -50, -32, -20, -12, -6, 0]
  for (const sign of [-1, 1]) {
    let last: ReturnType<typeof vec>[] = []
    for (let i = 0; i < 34; i++) {
      const d = i * 11,
        t = clamp(d / 115, 0, 1),
        blend = t * t * (3 - 2 * t)
      const curve = initialBend + blend * (l.span * 0.7 + 36) * Math.sin(d / 54)
      const span = l.span * (1 - 0.65 * blend) + 11 * blend
      const center = l.span / 2 + curve
      const edge = center + (sign * span) / 2
      const lip = 5 * (1 - blend) + blend * 9
      const row = []
      for (const depth of offsets) {
        const x = edge - sign * depth
        const local = Math.sin(x * 0.073 + d * 0.018) * 0.3 + Math.sin(d * 0.067 + x * 0.022) * 0.2 + 0.65
        const height = blend * (4 + Math.min(-depth * 0.59, 85) * local) * relief
        const z = zStart - d
        const orig = menu
          ? Math.max(0, -zStart - 10) *
            0.16 *
            (0.55 + 0.45 * Math.sin((x - initialBend) * 0.06 + zStart * 0.09))
          : 0
        row.push(vec(x, height + orig * (1 - blend) + blend * r(-3, 4), z + (i === 0 ? 0 : r(-2, 2))))
      }
      const rim = row.at(-1)!
      if (d < 222) {
        for (let y = rim.y - 3; y > l.water - 6; y -= 7) {
          shape.rock(
            rim.x + sign * (rocks(1, 3) - (rim.y - y) * 0.12),
            y,
            rim.z,
            rocks(9, 15),
            rocks(8, 13),
            rocks(11, 19),
            tint(pal.rock, rocks(0.63, 1.08)),
            rocks,
            5,
          )
        }
        shape.rock(
          rim.x + sign * 5,
          rim.y - 2,
          rim.z,
          12,
          4,
          14,
          tint(pal.grass, rocks(0.68, 1.16)),
          rocks,
          5,
        )
        shape.rock(
          rim.x - sign * (3 + (rim.y - l.water) * 0.15),
          l.water - 0.6,
          rim.z,
          rocks(3, 8),
          rocks(2, 7),
          rocks(5, 13),
          pal.stone,
          rocks,
          6,
        )
      }
      row.push(vec(edge - sign * lip, -60, zStart - d))
      row.push(vec(center, -60, zStart - d))
      for (let j = 1; j < row.length && last.length; j++) {
        const a = last[j - 1],
          b = last[j],
          c = row[j],
          h = row[j - 1]
        const base = j >= offsets.length ? pal.stone : pal.grass
        const color = mix(base, pal.forest, 0.83 * blend),
          shade = tint(color, r(0.83, 1.05))
        shape.quad(a, b, c, h, shade, color, shade, color)
        if (j >= 5 && j < offsets.length && d < 255)
          for (let k = 0; k < 2; k++) {
            const u = r(),
              v = r()
            const p = vec()
              .lerpVectors(a, b, u)
              .lerp(vec().lerpVectors(h, c, u), v)
            pine(shape, r, p.x, p.y - 0.72, p.z, r(4, 16) * relief, pal, 0, l.biome === 'Alpine')
          }
      }
      last = row
    }
  }
  // An uneven headland closes the line of sight before the water plane ends.
  for (let i = 0; i < 23; i++) {
    const x = l.span / 2 - 520 + i * 47
    const z = zStart - 235 + Math.sin(i * 1.6) * 24
    shape.rock(x, 2, z, 130, r(46, 114) * relief, 124, mix(pal.forest, pal.stone, r(0.16, 0.55)), r, 8)
  }
  return shape
}
