import { byId, properties, type Design, type Edge } from '../core/model'
import type { SimEvent } from '../physics/simulation'

// Keep only design IDs here. Holding a broken link would retain all of the
// particles and contact surfaces from the previous test.
export interface Diagnosis {
  edges: Edge[]
  part: string
  load: 'compression' | 'tension'
  tick: number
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
  const map = byId(design.nodes)
  let part = 'Road deck'
  if (edge && !edge.deck) {
    const material = properties[edge.mat].name
    const a = map.get(edge.a)!,
      b = map.get(edge.b)!
    if (a.z !== b.z) part = 'Cross brace'
    else if (edge.mat === 'main' || edge.mat === 'cable' || edge.mat === 'hydraulic') part = material
    else part = material + ' beam'
  }
  return { edges, part, load: link.stress < 0 ? 'compression' : 'tension', tick: event.tick }
}
