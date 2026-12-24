import {
  assignedSide,
  byId,
  cableParticles,
  dist,
  metal,
  movesRight,
  properties,
  type Design,
  type Edge,
  type Joint,
} from '../core/model'
import type { SimEvent } from '../physics/simulation'

// Preview the split in the undeformed design. Cables are chains and only
// the first segment determines which side gets the attachment.
export function splitPreview(design: Design, joint: Joint) {
  const left: Edge[] = [],
    right: Edge[] = []
  const map = byId(design.nodes)
  for (const edge of design.edges) {
    if (edge.a !== joint.id && edge.b !== joint.id) continue
    const neighbor = map.get(edge.a === joint.id ? edge.b : edge.a)!
    const first =
      edge.mat === 'cable'
        ? { ...neighbor, x: joint.x + (neighbor.x - joint.x) / (cableParticles(dist(neighbor, joint)) - 1) }
        : neighbor
    if (movesRight(joint, first, assignedSide(edge, joint.id))) right.push(edge)
    else left.push(edge)
  }
  return { left, right }
}

// Keep only design IDs here. Holding a broken link would retain all of the
// particles and contact surfaces from the previous test.
export interface Diagnosis {
  edges: Edge[]
  part: string
  load: 'compression' | 'tension' | 'open joint'
  tick: number
}
export function partName(design: Design, edge: Edge) {
  if (edge.deck) return 'Road deck'
  const material = properties[edge.mat].name
  if (!metal(edge.mat)) return material
  const map = byId(design.nodes)
  return map.get(edge.a)!.z !== map.get(edge.b)!.z ? 'Cross brace' : material + ' beam'
}
export function diagnose(design: Design, event?: SimEvent): Diagnosis | undefined {
  const link = event?.link
  if (!link || !event) return
  const edge = design.edges.find((e) => e.id === link.edge)
  const ids = new Set(link.faces.map((f) => f.deck))
  const decks = design.decks.filter((d) => ids.has(d.id))
  const edges = edge
    ? [edge]
    : design.edges.filter(
        (e) => e.deck && decks.some((d) => d.corners.includes(e.a) && d.corners.includes(e.b)),
      )
  if (!edges.length) return
  const part = edge ? partName(design, edge) : 'Road deck'
  const load = link.stress < 0 ? 'compression' : link.kind === 'stone' ? 'open joint' : 'tension'
  return { edges, part, load, tick: event.tick }
}
