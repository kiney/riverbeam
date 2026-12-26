import {
  biomes,
  bill,
  clamp,
  decorTypes,
  dist,
  materials,
  unlimited,
  point,
  rail,
  round,
  vehicleSpecs,
  type Level,
  type Point,
  type Waypoint,
} from './model'
import { baseLevel, land, pair, traffic } from './levels'
import { bankHeight, elevation } from './terrain'
import { hasLift, upperRoad } from './alignment'
import { History } from './build'

export function newLevel(span = 60) {
  const l = baseLevel(span)
  // Local file identity also works on plain HTTP on a LAN.
  l.id =
    'local-' +
    Array.from(crypto.getRandomValues(new Uint32Array(4)), (x) => x.toString(16).padStart(8, '0')).join('')
  l.budget = 9000
  l.water = -15
  l.stock = Object.fromEntries(materials.map((m) => [m, unlimited]))
  return l
}
export function resizeLevel(l: Level, span: number) {
  const diff = span - l.span
  for (const a of l.anchors) if (a.x >= l.span) a.x += diff
  for (const g of l.groups)
    for (const p of g.points) {
      if (p.x >= l.span) p.x += diff
      else if (g.type === 'ship') p.x = round((p.x * span) / l.span, 2.5)
    }
  l.span = span
}
export function addRoute(l: Level) {
  const g = land('train', -45, l.span + 45)
  for (const p of g.points) p.y = bankHeight(l, p.x)
  l.groups.push(g)
  const phase = l.phases.find((p) => p.type === 'traffic')
  if (phase?.type === 'traffic') phase.groups.push(l.groups.length - 1)
  else if (l.phases.length < 32) l.phases.push(traffic(l.groups.length - 1))
}
export function setBank(l: Level, side: 0 | 1, height: number) {
  const banks = (l.banks ??= [0, 0])
  const old = banks[side]
  for (const p of [...l.anchors, ...l.groups.filter((g) => g.type !== 'ship').flatMap((g) => g.points)]) {
    if ((side ? p.x >= l.span : p.x <= 0) && p.y === old) p.y = height
  }
  banks[side] = height
}
export function removeRoute(l: Level, index: number) {
  l.groups.splice(index, 1)
  for (const p of l.phases)
    if (p.type === 'traffic')
      p.groups = p.groups.filter((i) => i !== index).map((i) => (i > index ? i - 1 : i))
}
export function setAnchors(l: Level, p: Point, mirror: boolean, remove: boolean) {
  for (const z of mirror ? [p.z, p.z - 10] : [p.z]) {
    const pos = point(p.x, p.y, z)
    const idx = l.anchors.findIndex((a) => dist(a, pos) < 5)
    if (remove && idx >= 0) l.anchors.splice(idx, 1)
    else if (!remove && idx < 0 && l.anchors.length < 240 && z >= -500 && z <= 500) l.anchors.push(pos)
  }
}
// Workshop sites have editable anchors. Give a clean remix the materials
// and funding to build the inherited spans anywhere in the new valley.
function constructionSite(source: Level) {
  if (!source.original) return source
  const { original, ...level } = source
  const replacement = bill({ ...original, edges: original.edges.map(({ origin, ...e }) => e) })
  const installed = bill(original).used
  const stock = { ...level.stock }
  for (const m of materials)
    if (replacement.used[m])
      stock[m] = Math.min(unlimited, (stock[m] ?? 0) + replacement.used[m]! - (installed[m] ?? 0))
  return {
    ...level,
    stock,
    budget: Math.ceil((level.budget + replacement.cost + 1) / 100) * 100,
    target: undefined,
    tips: [],
    brief: 'Build a new crossing for the scheduled traffic.',
  }
}
export function useTemplate(source: Level) {
  const l = structuredClone(constructionSite(source))
  l.name = source.name + ' remix'
  l.id = newLevel().id
  l.author = ''
  l.version = 1
  l.tips = []
  l.target = undefined
  return l
}

export function inspect(l: Level) {
  const errors: string[] = [],
    warnings: string[] = []
  if (l.anchors.length > 240 || l.groups.length > 16 || l.phases.length > 32 || l.decor.length > 500)
    errors.push('There are too many objects in the level.')
  if (l.tips.some((t) => !t.trim())) errors.push('Fill in or remove empty hints.')
  if (!l.name.trim()) errors.push('Give this crossing a name.')
  if (!materials.some((m) => l.stock[m])) errors.push('Enable at least one material.')
  if (l.anchors.length < 2) warnings.push('Add fixed anchors to start building.')
  if (!l.phases.some((p) => p.type === 'traffic' && p.groups.length > 0))
    errors.push('Assign a vehicle to a traffic phase.')
  if (l.anchors.some((a, i) => l.anchors.some((b, j) => j < i && dist(a, b) < 5)))
    errors.push('Separate anchors by at least 5 m.')
  if (l.anchors.some((a) => a.z % 5 !== 0)) errors.push('Anchor depth must be on the 5 m grid.')
  if (
    l.decor.some((a) => !position(a)) ||
    l.anchors.some((a) => !position(a)) ||
    l.groups.some((g) => g.points.some((p) => !waypoint(p)))
  )
    errors.push('Move the affected route or anchor back within the map.')
  if (Object.keys(l.heights).length > 30000) errors.push('Limit terrain changes to 30,000 grid points.')
  let open = false
  l.phases.forEach((p, i) => {
    if (p.type === 'traffic' && !p.groups.length)
      warnings.push('Phase ' + (i + 1) + ' has no vehicles and will be skipped.')
    if (p.type === 'traffic') {
      const used = p.groups.map((k) => l.groups[k])
      const lifts = used.filter((g) => g && hasLift(g))
      if (lifts.length > 1) errors.push('Put routes with lift stops in separate traffic phases.')
      for (const g of lifts)
        for (const { event } of g.points) {
          if (event?.type !== 'lift') continue
          if (open === (event.drive === 'open'))
            warnings.push('Phase ' + (i + 1) + ' asks the lift to ' + event.drive + ' again.')
          open = event.drive === 'open'
        }
      if (
        used.some((g, j) =>
          used.some((v, k) => k < j && v?.points[0] && g?.points[0] && dist(v.points[0], g.points[0]) < 4),
        )
      )
        warnings.push('Two routes in phase ' + (i + 1) + ' start in the same place.')
    }
    if (p.type === 'open') {
      if (open) warnings.push('The bridge is already open at phase ' + (i + 1) + '.')
      open = true
    }
    if (p.type === 'close') {
      if (!open) warnings.push('Phase ' + (i + 1) + ' closes a bridge that has not opened.')
      open = false
    }
  })
  const upper = upperRoad(l)
  const onApproach = (p: Point, x: number) =>
    upper &&
    p.y === upper.y &&
    p.z === upper.z &&
    ((x >= -upper.reach && x <= 0) || (x >= l.span && x <= l.span + upper.reach))
  for (const [i, g] of l.groups.entries()) {
    const name = vehicleSpecs[g.type].name + ' ' + (i + 1)
    if (g.points.some((p, j) => p.event && (j === 0 || j === g.points.length - 1 || g.type === 'ship')))
      errors.push('Choose an intermediate land waypoint for a lift or tremor.')
    for (const [j, p] of g.points.entries()) {
      if (p.event?.type !== 'lift') continue
      if (Math.abs(p.event.to - p.y) < 2.5) errors.push('Separate lift stops by at least 2.5 m vertically.')
      const prev = g.points[j - 1]
      if (prev && Math.hypot(p.x - prev.x, p.z - prev.z) < 5)
        errors.push('Leave at least 5 m to approach the lift.')
      if (!l.stock.hydraulic) warnings.push('Enable hydraulics to operate the lift.')
    }
    if (!l.phases.some((p) => p.type === 'traffic' && p.groups.includes(i)))
      warnings.push(name + ' has no phase.')
    const [a, b] = g.points
    if (!a || !b || g.points.every((p) => Math.hypot(p.x - a.x, p.z - a.z) < 5))
      errors.push(name + ' needs a distinct destination.')
    else {
      const dx = Math.round(Math.cos(g.heading * Math.PI * 0.5)),
        dz = Math.round(Math.sin(g.heading * Math.PI * 0.5))
      if ((b.x - a.x) * dx + (b.z - a.z) * dz <= 0)
        warnings.push(name + ' is facing away from the next waypoint.')
      if (g.type === 'ship') {
        if (Math.abs(a.y - l.water) > 0.5 || elevation(l, a.x, a.z) > l.water - 6)
          warnings.push(name + ' needs a deeper launch on the waterline.')
      } else {
        const tail = 12 * g.wagons.length
        if (!onApproach(a, a.x) && Math.abs(a.y - elevation(l, a.x, a.z)) > 0.5)
          warnings.push(name + ' starts away from the ground.')
        if (
          tail &&
          !onApproach(a, a.x - dx * tail) &&
          Math.abs(a.y - elevation(l, a.x - dx * tail, a.z - dz * tail)) > 0.5
        )
          warnings.push(name + ' has too little space for its wagons.')
        const end = g.points.at(-1)!
        if (
          tail &&
          !onApproach(end, end.x - dx * (tail + 10)) &&
          Math.abs(end.y - elevation(l, end.x - dx * (tail + 10), end.z - dz * (tail + 10))) > 0.5
        )
          warnings.push(name + ' may finish with wagons still on the bridge.')
      }
    }
  }
  return { errors, warnings }
}

const num = (v: unknown, lo: number, hi: number) =>
  typeof v === 'number' && Number.isFinite(v) && v >= lo && v <= hi
const int = (v: unknown, lo: number, hi: number) => Number.isInteger(v) && num(v, lo, hi)
const position = (p: Point) => p && num(p.x, -800, 1200) && num(p.y, -120, 180) && num(p.z, -500, 500)
function waypoint(p: Waypoint) {
  if (!position(p)) return false
  const e = p.event
  return (
    e === undefined ||
    (e?.type === 'quake' && int(e.strength, 0, 7)) ||
    (e?.type === 'lift' && (e.drive === 'open' || e.drive === 'close') && num(e.to, -120, 180))
  )
}
const str = (v: unknown, max: number) => typeof v === 'string' && v.length <= max
const list = <T>(a: T[], n: number, test: (v: T) => boolean) =>
  Array.isArray(a) && a.length <= n && a.every(test)
// JSON files contain authored levels only. They never supply scores, executable content or saved drafts.
export function readLevel(raw: string): Level {
  const invalid = new Error('Choose a valid Riverbeam level file.')
  if (raw.length > 1500000) throw invalid
  try {
    const item = JSON.parse(raw)
    if (item.format !== 'riverbeam-1') throw invalid
    const l: Level = item.level
    const ok =
      str(l.name, 60) &&
      str(l.author, 60) &&
      str(l.brief, 350) &&
      (l.target === undefined || int(l.target, 1, l.budget)) &&
      (l.bands === undefined || (list(l.bands, 4, (v) => int(v, 0, 0xffffff)) && l.bands.length === 4)) &&
      list(l.tips, 8, (t) => str(t, 350)) &&
      biomes.includes(l.biome) &&
      int(l.span, 10, 400) &&
      l.span % 5 === 0 &&
      (l.banks === undefined || (list(l.banks, 2, (v) => num(v, -40, 120)) && l.banks.length === 2)) &&
      int(l.budget, 0, 1000000) &&
      num(l.water, -100, 60) &&
      num(l.wind, -30, 30) &&
      num(l.current, -20, 20) &&
      l.stock &&
      typeof l.stock === 'object' &&
      !Array.isArray(l.stock) &&
      Object.entries(l.stock).every(([k, v]) => materials.some((m) => k === m) && int(v, 0, 10000)) &&
      list(l.anchors, 240, position) &&
      list(
        l.decor,
        500,
        (p) => position(p) && decorTypes.includes(p.kind) && num(p.size, 0.1, 8) && num(p.angle, -100, 100),
      ) &&
      list(
        l.groups,
        16,
        (g) =>
          typeof g.type === 'string' &&
          String(g.type) !== 'wagon' &&
          Object.hasOwn(vehicleSpecs, g.type) &&
          int(g.heading, 0, 3) &&
          list(g.wagons, 12, (v) => rail(g.type) && int(v, 10000, 500000)) &&
          list(g.points, 80, waypoint) &&
          g.points.length >= 2,
      ) &&
      list(
        l.phases,
        32,
        (p) =>
          p.type === 'open' ||
          p.type === 'close' ||
          (p.type === 'quake' && int(p.strength, 0, 7)) ||
          (p.type === 'traffic' &&
            list(p.groups, 16, (i) => int(i, 0, l.groups.length - 1)) &&
            new Set(p.groups).size === p.groups.length),
      ) &&
      typeof l.heights === 'object' &&
      !Array.isArray(l.heights) &&
      Object.keys(l.heights).length <= 30000 &&
      Object.entries(l.heights).every(([k, y]) => {
        const [x, z] = k.split(',').map(Number)
        return (
          k === x + ',' + z &&
          x % 5 === 0 &&
          z % 5 === 0 &&
          num(x, -850, 1250) &&
          num(z, -550, 550) &&
          num(y, -120, 120)
        )
      })
    if (!ok || l.original !== undefined || inspect(l).errors.length) throw invalid
    return { ...l, id: newLevel().id, version: 1 }
  } catch {
    throw invalid
  }
}
export const exportLevel = (level: Level) =>
  JSON.stringify({ format: 'riverbeam-1', level: constructionSite(level) }, null, 2)

// Visual and editorial changes don't invalidate a solved crossing.
function playableData(l: Level) {
  return JSON.stringify([
    l.span,
    l.anchors,
    l.water,
    l.current,
    l.wind,
    l.banks,
    l.heights,
    l.stock,
    l.budget,
    l.groups,
    l.phases,
  ])
}
export type Section = 'basics' | 'terrain' | 'anchors' | 'vehicles' | 'phases' | 'scenery'
export class Workshop extends History<Level> {
  section: Section = 'basics'
  vehicle = 0
  waypoint = 0
  anchor = 0
  decor = -1
  mirror = true
  mirrorZ = 5
  floor = 0
  radius = 10
  power = 3
  brush: 'raise' | 'lower' | 'flatten' | 'reset' = 'raise'
  decorKind: Level['decor'][number]['kind'] = 'Pine'
  decorSize = 1
  decorAngle = 0
  sampling = false
  nextVersion: number
  constructor(l: Level, nextVersion = l.version + 1) {
    super(l)
    this.nextVersion = Math.max(l.version + 1, nextVersion)
  }
  update(edit: (l: Level) => void) {
    const l = structuredClone(this.value)
    edit(l)
    this.save(l)
  }
  save(l: Level) {
    if (JSON.stringify(l) === JSON.stringify(this.value)) {
      this.normalize()
      return
    }
    if (playableData(l) !== playableData(this.value)) l.version = this.nextVersion++
    this.commit(l)
    this.normalize()
  }
  normalize() {
    this.vehicle = clamp(this.vehicle, 0, Math.max(0, this.value.groups.length - 1))
    this.waypoint = clamp(this.waypoint, 0, (this.value.groups[this.vehicle]?.points.length ?? 1) - 1)
    this.anchor = clamp(this.anchor, 0, Math.max(0, this.value.anchors.length - 1))
    this.decor = Math.min(this.decor, this.value.decor.length - 1)
  }
}
export const resetAnchors = (l: Level) =>
  (l.anchors = [...pair(0, bankHeight(l, 0)), ...pair(l.span, bankHeight(l, l.span))])
