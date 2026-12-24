import type { Pen, SplitEnd } from '../core/build'
import { assignedSide, byId, type Design, type Edge, type Joint, type SplitSide } from '../core/model'
import { splitPreview } from './diagnosis'

export interface SplitRow {
  ends: SplitEnd[]
  target: Joint
  choice: SplitSide | 'auto' | 'mixed'
  side: SplitSide | 'mixed'
}
export type SplitEditor = NonNullable<ReturnType<typeof splitEditor>>

// Only group counterparts on the current drawing planes. In particular a diagonal
// to the rear plane and a beam along the front plane can share a 2D projection.
export function splitEditor(d: Design, pen: Pen, selected?: number, linked = pen.mirror) {
  const planes = new Set([pen.front, pen.back])
  if (pen.both) planes.add(pen.back - 10)
  const marks = d.nodes.filter((n) => n.split).sort((a, b) => a.x - b.x || b.y - a.y || b.z - a.z)
  if (!marks.length) return
  const groups = new Map<string, Joint[]>()
  for (const n of marks) {
    const key = linked && planes.has(n.z) ? [n.x, n.y].join('/') : String(n.id)
    if (!groups.has(key)) groups.set(key, [])
    groups.get(key)!.push(n)
  }
  const sites = [...groups.values()]
  const current = marks.find((n) => n.id === selected) ?? marks.find((n) => n.z === pen.front) ?? marks[0]
  const index = sites.findIndex((site) => site.includes(current))
  const joints = sites[index]
  const nodes = byId(d.nodes)
  const rows = new Map<string, SplitRow>()
  const wings = { left: new Set<Edge>(), right: new Set<Edge>() }
  for (const joint of joints) {
    const preview = splitPreview(d, joint)
    for (const side of ['left', 'right'] as const) {
      for (const edge of preview[side]) {
        wings[side].add(edge)
        // The deck and its internal bracing determine the two halves.
        if (edge.deck) continue
        const target = nodes.get(edge.a === joint.id ? edge.b : edge.a)!
        const key =
          joints.length > 1 && planes.has(target.z)
            ? [edge.mat, !!edge.push, !!edge.thin, target.x, target.y, Math.abs(target.z - joint.z)].join(
                '/',
              )
            : String(edge.id)
        const choice = assignedSide(edge, joint.id) ?? 'auto'
        const row: SplitRow = rows.get(key) ?? { ends: [], target, choice, side }
        row.ends.push({ joint, edge })
        if (choice !== row.choice) row.choice = 'mixed'
        if (side !== row.side) row.side = 'mixed'
        rows.set(key, row)
      }
    }
  }
  // Keep the position of each control stable when the chosen side changes.
  const members = [...rows.values()].sort((a, b) => {
    const x = a.ends[0].edge,
      y = b.ends[0].edge
    return Number(y.mat === 'hydraulic') - Number(x.mat === 'hydraulic') || x.id - y.id
  })
  return {
    current,
    index,
    sites,
    joints,
    linked,
    members,
    left: [...wings.left],
    right: [...wings.right],
    canLink:
      planes.has(current.z) &&
      marks.some((n) => n !== current && planes.has(n.z) && n.x === current.x && n.y === current.y),
    highlight: undefined as number | undefined,
  }
}
