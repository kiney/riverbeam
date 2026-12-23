import { point, type Group, type Level, type Phase, type VehicleType, unlimited } from './model'

export const pair = (x: number, y = 0) => [point(x, y, 5), point(x, y, -5)]
export function land(type: VehicleType, start: number, end: number, z = 0, wagons: number[] = []): Group {
  return { type, points: [point(start, 0, z), point(end, 0, z)], wagons, heading: start < end ? 0 : 2 }
}
export const traffic = (...groups: number[]): Phase => ({ type: 'traffic', groups })
export const freight = (a: number, b: number, z = 0) => land('train', a, b, z, [250000, 250000])
// Rounded rock shelf below an island pier. The renderer uses the same
// profile to distinguish an original flank from a sculpted grid point.
export function shelfHeight(top: number, dx: number, z: number, width: number) {
  const r = Math.hypot(dx, Math.max(Math.abs(z) - width, 0))
  if (r <= 10) return top - r * (1.8 + r * 0.13)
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
