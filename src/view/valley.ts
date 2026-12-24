import { clamp, type Level } from '../core/model'
import { bankHeight } from '../core/terrain'
import { mix, random, Shape, tint, vec } from './geometry'
import { cypress, pine } from './props'
import { arid, palettes } from './sky'

// Start beyond the last height sample and traffic waypoint. Two continuous
// banks follow the same meander, joining the fixed ravine at the near end.
export function distantValley(l: Level, zStart: number, menu: boolean, initialBend: number) {
  const shape = new Shape(),
    pal = palettes[l.biome]
  const dry = arid(l.biome),
    alpine = l.biome === 'Alpine'
  const relief = menu
    ? 0.34
    : dry || l.biome === 'Fjord'
      ? 1.25
      : l.biome === 'Estuary' || l.biome === 'Tuscany'
        ? 0.59
        : 1
  const r = random(937 + l.span),
    forest = random(745),
    rocks = random(14313)
  const offsets = [950, 500, 350, 240, 200, 172, 140, 110, 87, 68, 51, 38, 27, 17, 10, 5, 0]
  const layers = [0.6, 2.1, 3.8, 5.1, 8.2, 12.4, 13.2, 17.1, 21.5, 26, 27, 33, 39, 48, 57, 65, 84, 108, 140]
  for (const sign of [-1, 1]) {
    let last: ReturnType<typeof vec>[] = []
    for (let d = 0; d <= 570; d += 7) {
      const t = clamp(d / 132, 0, 1),
        blend = t * t * (3 - 2 * t)
      const curve =
        initialBend + blend * (Math.min(96, l.span * 0.68 + 27) * Math.sin(d / 59) + 12 * Math.cos(d / 37))
      const half = (l.span / 2) * (1 - 0.64 * blend) + blend * (9 + Math.sin(d * 0.046) * 4)
      const center = l.span / 2 + curve
      const edge = center + sign * half
      const z = zStart - d
      const row = []
      for (const depth of offsets) {
        const x = edge + sign * depth
        const local = 0.73 + Math.sin(x * 0.054 + d * 0.018) * 0.27 + Math.sin(d * 0.043 + x * 0.022) * 0.21
        const shoulder =
          blend *
          (1 - 0.85 * clamp((d - 133) / 218, 0, 1)) *
          (Math.min(89, depth * 0.63) * local + 3 + r(-1.6, 2.6)) *
          relief
        const approach = menu
          ? Math.max(0, -zStart - 10) *
            0.16 *
            (0.55 + 0.45 * Math.sin((x - initialBend) * 0.06 + zStart * 0.09))
          : bankHeight(l, sign === 1 ? l.span : 0)
        row.push(vec(x, shoulder + approach * (1 - blend), z + (d ? r(-1.2, 1.2) : 0)))
      }
      const rim = row.at(-1)!
      for (const depth of layers) {
        const wave = 0.9 * Math.sin(d * 0.13 + depth * 0.08) + 0.4 * Math.cos(d * 0.035 - depth * 0.37)
        const rough = Math.min(1, d * 0.25, depth * 0.37)
        const cut = depth / 12 + rough * (r(0.1, 1.75) + wave)
        row.push(
          vec(edge - sign * cut, rim.y - depth + rough * (wave + r(-0.49, 0.49)), rim.z + rough * r(-1, 1)),
        )
      }
      row.push(vec(center, -140, z))
      for (let j = 1; j < row.length && last.length; j++) {
        const a = last[j - 1],
          b = last[j],
          c = row[j],
          h = row[j - 1]
        if (j >= offsets.length) {
          const index = j - offsets.length
          const color =
            index === 0 ? pal.grass : mix(pal.rock, pal.stone, clamp(index / 13 + 0.14 * r(-1, 1), 0, 1))
          const shade = tint(color, (index === 4 || index === 7 || index === 11 ? 0.76 : 1) * r(0.81, 1.08))
          shape.quad(a, b, c, h, shade, tint(shade, 0.85), tint(shade, 0.74), shade)
          if (d < 254 && index > 0 && c.y >= l.water - 2 && rocks() < 0.17) {
            const v = vec().lerpVectors(b, c, rocks(0.07, 0.96))
            shape.rock(
              v.x,
              v.y,
              v.z,
              rocks(3, 8),
              rocks(3, 8),
              rocks(4, 11),
              tint(color, rocks(0.72, 1.1)),
              rocks,
              6,
            )
          }
          continue
        }
        const color = mix(pal.grass, pal.forest, blend * (dry ? 0.48 : 0.83))
        const shade = tint(color, r(0.75, 1.06))
        shape.quad(a, b, c, h, shade, color, shade, color)
        if (j < 5 || d > 300) continue
        const count = forest(0.3, 4) * (dry ? 0.67 : 1)
        for (let i = 0; i < count; i++) {
          // Barycentric placement avoids trees floating over a steep slope.
          let u = forest(),
            v = forest()
          if (u + v > 1) {
            u = 1 - u
            v = 1 - v
          }
          const p = vec()
            .copy(a)
            .multiplyScalar(1 - u - v)
            .addScaledVector(c, v)
            .addScaledVector(forest() < 0.5 ? b : h, u)
          if (l.biome === 'Tuscany') cypress(shape, forest, p.x, p.y - 0.38, p.z, forest(5, 14), pal)
          else
            pine(
              shape,
              forest,
              p.x,
              p.y - 0.38,
              p.z,
              forest(4, 17) * relief * (dry ? 0.5 : 1),
              pal,
              0,
              alpine,
            )
        }
      }
      last = row
    }
  }
  return shape
}
