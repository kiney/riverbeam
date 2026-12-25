import { clamp, lerp, point, rail, type Group, type Level, type Point, type Waypoint } from './model'
import { bankHeight } from './terrain'

// Two straight routes sharing the same corridor, with a second pair of
// bearings at either end. Remixes keep the approaches through export/import.
export function upperRoad(l: Level) {
  const ground = bankHeight(l, 0)
  if (ground !== bankHeight(l, l.span)) return
  const through = l.groups.filter(
    ({ heading, type, points }) =>
      type !== 'ship' &&
      heading % 2 === 0 &&
      points.length >= 2 &&
      Math.min(points[0].x, points.at(-1)!.x) <= 0 &&
      Math.max(points[0].x, points.at(-1)!.x) >= l.span &&
      points.every((p) => p.z === points[0].z && p.y === points[0].y && p.event?.type !== 'lift'),
  )
  for (const g of through) {
    const { y, z } = g.points[0]
    if (y < ground + 10) continue
    const train = through.find((t) => rail(t.type) && t.points[0].y === ground && t.points[0].z === z)
    if (!train) continue
    if (
      [0, l.span].every((x) =>
        [z - 5, z + 5].every((depth) => l.anchors.some((a) => a.x === x && a.z === depth && a.y === y)),
      )
    ) {
      const reach = Math.max(
        150,
        ...l.groups.flatMap((t) =>
          t.points.map((p, i) => Math.max(-p.x, p.x - l.span) + 50 + (i === 0 ? 12 * t.wagons.length : 0)),
        ),
      )
      return { y, z, reach, high: g, low: train, rail: rail(g.type) }
    }
  }
}

export function deckLabel(upper: NonNullable<ReturnType<typeof upperRoad>>, y: number) {
  if (upper.rail) return y === upper.y ? 'Upper' : 'Lower'
  return y === upper.y ? 'Road' : 'Rail'
}

// A lift stop has an inbound and an outbound road at the same X and Z.
// The vehicle has to travel between them on a real piece of deck.
export function departure(p: Waypoint): Point {
  return p.event?.type === 'lift' ? point(p.x, p.event.to, p.z) : p
}

export function roadGuides(l: Level) {
  const segments: { a: Point; b: Point }[] = []
  for (const g of l.groups) {
    if (g.type === 'ship' || g.heading % 2) continue
    for (let i = 1; i < g.points.length; i++) {
      const start = departure(g.points[i - 1]),
        end = g.points[i]
      const [left, right] = start.x <= end.x ? [start, end] : [end, start]
      if (left.x >= right.x || left.x >= l.span || right.x <= 0) continue
      const at = (p: Point) => {
        const x = clamp(p.x, 0, l.span),
          u = (x - left.x) / (right.x - left.x)
        return point(x, lerp(left.y, right.y, u), lerp(left.z, right.z, u))
      }
      segments.push({ a: at(left), b: at(right) })
    }
  }
  return segments
}

export function followsRoad(l: Level, a: Point, b: Point) {
  if (Math.abs(a.y) < 1 && Math.abs(b.y) < 1) return true
  if (a.x === b.x) return false
  return roadGuides(l).some(({ a: left, b: right }) => {
    if (left.z !== right.z || left.z !== a.z - 5) return false
    // Allow a level platform to extend past the stop at its centre.
    if (left.y === right.y)
      return (
        a.y === left.y && b.y === left.y && Math.max(a.x, b.x) >= left.x && Math.min(a.x, b.x) <= right.x
      )
    return [a, b].every((p) => {
      const u = (p.x - left.x) / (right.x - left.x)
      return u >= 0 && u <= 1 && Math.abs(lerp(left.y, right.y, u) - p.y) < 1e-5
    })
  })
}

export const hasLift = (g: Group) => g.points.some((p) => p.event?.type === 'lift')
