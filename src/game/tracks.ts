import { copy, erase, paste, type Rules } from '../core/build'
import { byId, clamp, key, type Design, type Level } from '../core/model'
import { bankHeight } from '../core/terrain'

export type Track = 'both' | 'front' | 'back'

export function trackLabel(z: number, middle?: number) {
  if (middle === undefined || Math.abs(z - middle) > 10 || z === middle) return ''
  return z > middle ? 'Front · ' : 'Back · '
}

// Look for two routes with matching bank anchors. Custom valleys can
// shift the pair along Z. A bank may have only a tower above the lanes.
export function trackCenter(l: Level) {
  const lanes = l.groups.filter((g) => g.type !== 'ship' && g.heading % 2 === 0).map((g) => g.points[0]?.z)
  for (const z of lanes) {
    if (!lanes.includes(z - 10)) continue
    const c = z - 5
    if (
      [0, l.span].every((x) =>
        l.anchors.some(
          (a) =>
            a.x === x &&
            a.z === c &&
            a.y >= bankHeight(l, x) &&
            [c - 10, c + 10].every((depth) =>
              l.anchors.some((n) => n.z === depth && n.x === x && n.y === a.y),
            ),
        ),
      )
    )
      return c
  }
}

// A cheaper partial draft can contain just one lane. Keep progress tied
// to real deck faces, never to the shared beam that projects on both.
export function trackInfo(d: Design, middle: number, span: number) {
  const nodes = byId(d.nodes)
  function info(z: number) {
    const ratio = (x: number) => clamp(x / span, 0, 1)
    const decks = d.decks.flatMap(({ corners }) => {
      const [a, b, , c] = corners.map((id) => nodes.get(id)!)
      if ((a.z + c.z) / 2 !== z) return []
      return [[ratio(Math.min(a.x, b.x)), ratio(Math.max(a.x, b.x))]]
    })
    const outer = z > middle ? middle + 10 : middle - 10
    const used = d.edges.some((e) => nodes.get(e.a)!.z === outer || nodes.get(e.b)!.z === outer)
    return { used, decks }
  }
  return { front: info(middle + 5), back: info(middle - 5) }
}

export function matchTrack(l: Level, d: Design, middle: number, rules: Rules) {
  const { front, back } = trackInfo(d, middle, l.span)
  if (front.used === back.used) return
  const top = front.used ? middle + 10 : middle
  const ids = d.nodes.filter((n) => n.z === top || n.z === top - 10).map((n) => n.id)
  const clip = copy(d, ids, top)
  if (!clip) return
  const edit = paste(l, d, clip, { ...clip.origin, z: front.used ? middle : middle + 10 }, false, rules)
  return { edit, target: front.used ? 'back' : 'front' }
}

export function removeInTrack(
  l: Level,
  d: Design,
  middle: number,
  track: Track | undefined,
  rules: Rules,
  ids: number[],
  edges: number[] = [],
  faces: number[] = [],
) {
  if (!track || track === 'both') return erase(l, d, ids, edges, faces, rules)
  // A single-lane deletion must not tear a hole in the matching truss
  // on the other side. Single-plane editing can still cut shared steel.
  const map = byId(d.nodes)
  const other = middle + (track === 'front' ? -10 : 10)
  const outer = d.nodes.filter((n) => n.z === other)
  const opposite = new Map<number, number>()
  for (const n of d.nodes)
    if (n.z === middle) {
      const paired = outer.find((o) => Math.abs(n.x - o.x) < 0.001 && Math.abs(n.y - o.y) < 0.001)
      if (paired) opposite.set(n.id, paired.id)
    }
  const preserve = new Set(opposite.keys())
  const pairs = new Set(d.edges.map((e) => key(e.a, e.b)))
  const protectedEdges = new Set<number>()
  for (const e of d.edges) {
    const a = map.get(e.a)!,
      b = map.get(e.b)!
    if (a.z === middle && b.z === other) preserve.add(e.a)
    if (b.z === middle && a.z === other) preserve.add(e.b)
    if (opposite.has(e.a) && opposite.has(e.b) && pairs.has(key(opposite.get(e.a)!, opposite.get(e.b)!)))
      protectedEdges.add(e.id)
  }
  return erase(
    l,
    d,
    ids.filter((id) => !preserve.has(id)),
    edges.filter((id) => !protectedEdges.has(id)),
    faces,
    rules,
  )
}
