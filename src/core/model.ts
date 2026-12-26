export type Point = { x: number; y: number; z: number }
export const point = (x: number, y = 0, z = 0): Point => ({ x, y, z })
export const dist2 = (a: Point, b: Point) => (a.x - b.x) ** 2 + (a.y - b.y) ** 2 + (a.z - b.z) ** 2
export const dist = (a: Point, b: Point) => Math.sqrt(dist2(a, b))
export const cableParticles = (length: number) => Math.max(3, Math.floor(length / 10))
export type SplitSide = 'left' | 'right'
export const movesRight = (joint: Point, neighbor: Point, side?: SplitSide) =>
  side ? side === 'right' : neighbor.x > joint.x + 1
export const clamp = (x: number, lo: number, hi: number) => Math.max(lo, Math.min(x, hi))
export const round = (x: number, step: number) => Math.floor(x / step + 0.5) * step
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t

export const materials = ['iron', 'steel', 'cable', 'main', 'heavy', 'hydraulic', 'stone'] as const
export type Material = (typeof materials)[number]
export type Inventory = Partial<Record<Material, number>>
export const metal = (m: Material) => m === 'iron' || m === 'heavy' || m === 'steel'
export const stoneWidth = 1.8
export const properties = {
  iron: {
    name: 'Iron',
    cost: 5,
    mass: 600,
    limit: 22.5,
    period: 8,
    tolerance: 0.06,
    drag: 0.4,
    color: 0xd67435,
  },
  steel: {
    name: 'Steel',
    cost: 10,
    mass: 640,
    limit: 22.5,
    period: 4,
    tolerance: 0.05,
    drag: 0.4,
    color: 0x729abb,
  },
  cable: {
    name: 'Cable',
    cost: 4,
    mass: 392.6991,
    limit: 1600,
    period: 1,
    tolerance: 0.12,
    drag: 0.25,
    color: 0x293d53,
  },
  main: {
    name: 'Main cable',
    cost: 15,
    mass: 6283.1855,
    limit: 1600,
    period: 1,
    tolerance: 0.16,
    drag: 0.5,
    color: 0x294763,
  },
  heavy: {
    name: 'Heavy steel',
    cost: 20,
    mass: 1960,
    limit: 45,
    period: 4,
    tolerance: 0.06,
    drag: 0.6,
    color: 0x52596c,
  },
  stone: {
    name: 'Stone',
    cost: 3,
    mass: 5500,
    limit: 22.5,
    period: 4,
    tolerance: 0.045,
    drag: stoneWidth,
    color: 0xe7cd9f,
  },
  hydraulic: {
    name: 'Hydraulic',
    cost: 20,
    mass: 640,
    limit: 22.5,
    period: 4,
    tolerance: 0.08,
    drag: 0.4,
    color: 0xfab824,
  },
}
export type Joint = Point & { id: number; fixed?: boolean; split?: boolean; curve?: boolean }
export type Edge = {
  id: number
  a: number
  b: number
  mat: Material
  thin?: boolean
  deck?: boolean
  push?: boolean
  // Only the members supplied with a repair job have an origin. Copies are new work.
  origin?: 'existing' | 'protected' | 'salvage'
  // An absent side keeps the geometric rule at that end of the member.
  sideA?: SplitSide
  sideB?: SplitSide
}
export const assignedSide = (edge: Edge, joint: number) =>
  edge.a === joint ? edge.sideA : edge.b === joint ? edge.sideB : undefined
export type Quad = [number, number, number, number]
// Cyclic winding. Sides 0–1 and 3–2 are the paid deck edges.
export type Deck = { id: number; corners: Quad; mat: Material }
export interface Design {
  next: number
  nodes: Joint[]
  edges: Edge[]
  decks: Deck[]
}

export const vehicleSpecs = {
  car: { name: 'Car', mass: 3000, width: 2, height: 2, length: 5, A: 30, V: 100, track: 2, base: 4 },
  sport: {
    name: 'Rally car',
    mass: 3000,
    width: 2,
    height: 2,
    length: 5,
    A: 40,
    V: 120,
    track: 2,
    base: 4,
  },
  suv: { name: 'SUV', mass: 3500, width: 2, height: 2, length: 5, A: 25, V: 100, track: 2, base: 4 },
  van: { name: 'Van', mass: 3000, width: 2, height: 2, length: 5, A: 35, V: 120, track: 2, base: 4 },
  truck: { name: 'Truck', mass: 5000, width: 2, height: 3, length: 10, A: 20, V: 70, track: 2, base: 7.5 },
  train: {
    name: 'Locomotive',
    mass: 500000,
    width: 4,
    height: 4,
    length: 11,
    A: 60,
    V: 50,
    track: 4,
    base: 8,
  },
  freight: {
    name: 'Heavy locomotive',
    mass: 700000,
    width: 4,
    height: 4,
    length: 11,
    A: 60,
    V: 50,
    track: 4,
    base: 8,
  },
  express: {
    name: 'Express',
    mass: 500000,
    width: 4,
    height: 4,
    length: 11,
    A: 100,
    V: 100,
    track: 4,
    base: 8,
  },
  ship: { name: 'Ship', mass: 70000, width: 16, height: 14, length: 56, A: 40, V: 30, track: 0, base: 0 },
  wagon: { name: 'Wagon', mass: 250000, width: 4, height: 4, length: 10, A: 0, V: 0, track: 3, base: 8 },
}
export type VehicleType = Exclude<keyof typeof vehicleSpecs, 'wagon'>
export const rail = (t: VehicleType | 'wagon') => ['train', 'freight', 'express', 'wagon'].includes(t)
export type Waypoint = Point & {
  event?: { type: 'lift'; drive: 'open' | 'close'; to: number } | { type: 'quake'; strength: number }
}
export interface Group {
  type: VehicleType
  points: Waypoint[]
  wagons: number[]
  // Horizontal rotation in quarter turns, clockwise from +X towards +Z.
  heading: number
}
export type Phase =
  | { type: 'traffic'; groups: number[] }
  | { type: 'open' | 'close' }
  | { type: 'quake'; strength: number }
export const biomes = [
  'Evergreen',
  'Canyon',
  'Alpine',
  'Estuary',
  'Autumn',
  'Highlands',
  'Redwoods',
  'Fjord',
  'Badlands',
  'Dusk',
  'Tuscany',
] as const
export type Biome = (typeof biomes)[number]
export const decorTypes = [
  'Pine',
  'Birch',
  'Rock',
  'Cabin',
  'Lighthouse',
  'Windmill',
  'Signal',
  'Boulder',
] as const
export type Decor = Point & { kind: (typeof decorTypes)[number]; angle: number; size: number }
export interface Level {
  id: string
  version: number
  name: string
  author: string
  biome: Biome
  span: number
  water: number
  wind: number
  current: number
  budget: number
  stock: Inventory
  anchors: Point[]
  groups: Group[]
  phases: Phase[]
  // Default ground elevation on the west and east approaches.
  banks?: [number, number]
  // Sparse world-space samples at multiples of 5 m. Unmodified terrain is a gorge.
  heights: Record<string, number>
  bands?: [number, number, number, number]
  decor: Decor[]
  brief: string
  tips: string[]
  target?: number
  original?: Design
}

export function emptyDesign(level: Level): Design {
  return {
    next: level.anchors.length + 1,
    nodes: level.anchors.map(({ x, y, z }, i) => ({ x, y, z, id: i + 1, fixed: true })),
    edges: [],
    decks: [],
  }
}
export function startingDesign(level: Level): Design {
  return level.original ? structuredClone(level.original) : emptyDesign(level)
}
export const key = (a: number, b: number) => (a < b ? a + ':' + b : b + ':' + a)
export const byId = <T extends { id: number }>(xs: T[]) => new Map(xs.map((x) => [x.id, x]))

export function bill(d: Design) {
  const nodes = byId(d.nodes),
    used: Inventory = {}
  let cost = 0
  for (const e of d.edges) {
    // Recoverable pieces occupy stock until removed. All inherited work is paid for.
    if (e.origin && e.origin !== 'salvage') continue
    used[e.mat] = (used[e.mat] ?? 0) + 1
    if (e.origin) continue
    cost +=
      dist(nodes.get(e.a)!, nodes.get(e.b)!) *
      properties[e.mat].cost *
      (e.thin ? 0.75 : 1) *
      (e.deck ? 3 : 1)
  }
  return { cost: Math.floor(cost), used }
}
export type Bill = ReturnType<typeof bill>
export const unlimited = 10000
