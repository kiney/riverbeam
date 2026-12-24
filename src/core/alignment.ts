import { clamp, lerp, point, type Group, type Level, type Point, type Waypoint } from './model'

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
