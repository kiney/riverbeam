import {
  point,
  type Group,
  type Level,
  type Phase,
  type VehicleType,
  type Waypoint,
  unlimited,
} from './model'

export const pair = (x: number, y = 0) => [point(x, y, 5), point(x, y, -5)]
export function land(type: VehicleType, start: number, end: number, z = 0, wagons: number[] = []): Group {
  return { type, points: [point(start, 0, z), point(end, 0, z)], wagons, heading: start < end ? 0 : 2 }
}
export function route(type: VehicleType, points: Waypoint[], wagons: number[] = []): Group {
  return { type, points, wagons, heading: points[0].x < points.at(-1)!.x ? 0 : 2 }
}
export const lift = (x: number, y: number, to: number, drive: 'open' | 'close'): Waypoint => ({
  ...point(x, y),
  event: { type: 'lift', to, drive },
})
export const fault = (x: number, strength: number, y = 0, z = 0): Waypoint => ({
  ...point(x, y, z),
  event: { type: 'quake', strength },
})
export const traffic = (...groups: number[]): Phase => ({ type: 'traffic', groups })
export const freight = (a: number, b: number, z = 0) => land('train', a, b, z, [250000, 250000])
export const twin = (x: number, y = 0) => [10, 0, -10].map((z) => point(x, y, z))
export const quake = (strength: number): Phase => ({ type: 'quake', strength })
export const sail = (x: number, z = 70, water = -6): Group => ({
  type: 'ship',
  points: [point(x, water, z), point(x, water, -z)],
  heading: z > 0 ? 3 : 1,
  wagons: [],
})
export const passage = (...groups: number[]): Phase[] => [
  { type: 'open' },
  traffic(...groups),
  { type: 'close' },
]

// Rounded rock shelf below an island pier. The renderer uses the same
// profile to distinguish an original flank from a sculpted grid point.
export function shelfHeight(top: number, dx: number, z: number, width: number) {
  const r = Math.hypot(dx, Math.max(Math.abs(z) - width, 0))
  if (r <= 10) return top - r * (1.8 + r * 0.13)
}
export function shelf(cx: number, top: number, width = 5) {
  const heights: Level['heights'] = {}
  for (let x = -10; x <= 10; x += 5)
    for (let z = -width - 10; z <= width + 10; z += 5) {
      const y = shelfHeight(top, x, z, width)
      if (y !== undefined) heights[cx + x + ',' + z] = y
    }
  return heights
}

export function baseLevel(span: number): Level {
  return {
    id: 'custom',
    version: 1,
    name: 'New crossing',
    author: '',
    span,
    biome: 'Evergreen',
    water: -44,
    wind: 5,
    current: 2,
    budget: 4200,
    stock: { iron: unlimited },
    anchors: [...pair(0), ...pair(span)],
    groups: [land('sport', -45, span + 45)],
    phases: [traffic(0)],
    heights: {},
    decor: [],
    brief: 'Get every vehicle to its destination.',
    tips: [],
  }
}

// The rock arch is scenery around these sockets, like a pylon around a
// tower anchor. Keep it on remixes while the original sockets still fit.
export const archSockets = () => [...pair(20, 25), ...pair(60, 35), ...pair(100, 25)]
export function rockArch(l: Level) {
  return (
    l.span === 120 &&
    !l.banks?.some(Boolean) &&
    l.anchors.length === 6 &&
    archSockets().every((p) => l.anchors.some((a) => a.x === p.x && a.y === p.y && a.z === p.z))
  )
}
