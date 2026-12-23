import { Line3, Quaternion, Raycaster, Vector3 } from 'three'
import { campaign } from '../src/core/levels'
import { bill, byId, metal } from '../src/core/model'
import { intersect } from '../src/physics/contacts'
import { Simulation } from '../src/physics/simulation'
import type { Vehicle } from '../src/physics/vehicles'
import { Lens } from '../src/view/camera'
import { disposeTree } from '../src/view/geometry'
import { VehicleModel } from '../src/view/vehicles'
import { reference } from '../tests/fixtures'

// Offline observations only. Sample the centreline and four flange edges
// of the thin I-beams created by mirrored truss strokes. The dimensions
// and rotation follow girder(), Batch.line() and member() in view/bridge.
const axis = new Vector3(1, 0, 0)
const offsets = [-0.5, 0.5].flatMap((y) => [-0.455, 0.455].map((z) => new Vector3(0, y, z)))
function survey(index: number, variant = '') {
  const { l, d } = reference(index, variant)
  const nodes = byId(d.nodes)
  const diagonals = new Set(
    d.edges
      .filter((edge) => {
        const a = nodes.get(edge.a)!,
          b = nodes.get(edge.b)!
        return !edge.deck && metal(edge.mat) && a.z !== b.z && (a.x !== b.x || a.y !== b.y)
      })
      .map((e) => e.id),
  )
  if (!diagonals.size) return []
  const s = new Simulation(l, d)
  const links = s.bridge.links.filter((link) => diagonals.has(link.edge))
  const visual = new Set<number>(),
    hull = new Set<number>(),
    profile = new Set<number>()
  const models = new Map<Vehicle, VehicleModel>()
  const ray = new Raycaster(),
    delta = new Vector3(),
    normal = new Vector3(),
    nearest = new Vector3(),
    segment = new Line3(),
    rotation = new Quaternion()
  const lens = new Lens()
  lens.inside = true
  lens.follow = 0
  let clearance = Infinity
  let first = ''
  let surface = ''
  s.request()
  while (!s.won && s.tick < 6000) {
    s.step()
    let order = 0
    for (const convoy of s.traffic)
      for (const body of convoy.bodies) {
        const slot = order++
        if (body.type === 'ship') continue
        lens.update(0, body)
        let model = models.get(body)
        if (!model) {
          model = new VehicleModel(body.type, slot)
          models.set(body, model)
        }
        model.pose(body, 1)
        model.group.updateMatrixWorld(true)
        const contact = () => {
          const hit = ray.intersectObject(model!.group, true)[0]
          if (!hit) return false
          if (!surface) {
            const p = model!.group.worldToLocal(hit.point)
            surface =
              body.type +
              ' @ ' +
              s.tick +
              ' (' +
              p
                .toArray()
                .map((n) => n.toFixed(2))
                .join(', ') +
              ')'
          }
          return true
        }
        for (const link of links) {
          const { a, b, edge } = link
          if (link.broken) continue
          segment.set(a, b)
          const eye = lens.camera.position
          segment.closestPointToPoint(eye, true, nearest)
          clearance = Math.min(clearance, nearest.distanceTo(eye))
          if (visual.has(edge) && hull.has(edge)) continue
          segment.closestPointToPoint(body.center, true, nearest)
          if (nearest.distanceToSquared(body.center) > 8 * 8) continue
          delta.subVectors(b, a)
          if (!hull.has(edge) && body.hull.some((face) => intersect(face, a, delta, normal) < 1))
            hull.add(edge)
          if (!visual.has(edge)) {
            ray.far = delta.length()
            ray.set(a, delta.normalize())
            if (contact()) {
              visual.add(edge)
              profile.add(edge)
              if (!first) first = body.type + ' @ ' + s.tick
            } else if (!profile.has(edge)) {
              const width = (link.thin ? 0.38 : 0.63) * (link.kind === 'heavy' ? 1.5 : 1)
              rotation.setFromUnitVectors(axis, delta)
              for (const p of offsets) {
                nearest.copy(p).multiplyScalar(width).applyQuaternion(rotation).add(a)
                ray.set(nearest, delta)
                if (contact()) {
                  profile.add(edge)
                  break
                }
              }
            }
          }
        }
      }
  }
  for (const model of models.values()) disposeTree(model.group)
  if (!s.won || s.breaks) throw new Error('Invalid baseline for ' + l.name)
  // Compare separate drafts using the same unmodified solver. Group each
  // X by the midpoint of the two opposite diagonals of its truss panel.
  const midpoints = new Map<number, string>()
  for (const e of d.edges) {
    if (!diagonals.has(e.id)) continue
    const a = nodes.get(e.a)!,
      b = nodes.get(e.b)!
    midpoints.set(e.id, [a.x + b.x, a.y + b.y, a.z + b.z].join(','))
  }
  const panels = new Set([...profile].map((id) => midpoints.get(id)!))
  const paired = new Set([...diagonals].filter((id) => panels.has(midpoints.get(id)!)))
  function compare(omit: Set<number>) {
    const alt = { ...d, edges: d.edges.filter((e) => !omit.has(e.id)) }
    const unbraced = new Simulation(l, alt)
    unbraced.request()
    while (!unbraced.won && unbraced.tick < 6000) unbraced.step()
    return { cost: bill(alt).cost, breaks: unbraced.breaks, status: unbraced.won ? 'pass' : 'unfinished' }
  }
  const all = compare(diagonals)
  const selective = paired.size === diagonals.size ? all : paired.size ? compare(paired) : undefined
  return [
    {
      site: l.name + (variant ? ' (' + variant + ')' : ''),
      braces: diagonals.size,
      hull: hull.size,
      mesh: visual.size,
      profile: profile.size,
      first,
      surface,
      eye: +clearance.toFixed(2),
      cost: bill(d).cost,
      peak: (s.bridge.peak * 100).toFixed(2) + '%',
      arrival: s.won,
      withoutX: all.cost,
      cracks: all.breaks,
      result: all.status,
      omitted: paired.size,
      selective: selective?.status ?? '',
      breaks: selective?.breaks ?? '',
    },
  ]
}
const rows = campaign.flatMap((_, i) => survey(i))
console.table(rows)
console.log('Alternate designs, excluded from the campaign totals')
console.table([...survey(0, 'fan'), ...survey(4, 'tall')])
