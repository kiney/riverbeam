import {
  Color,
  DoubleSide,
  DynamicDrawUsage,
  Group,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshLambertMaterial,
  Quaternion,
  Vector3 as V,
  type BufferGeometry,
} from 'three'
import {
  byId,
  clamp,
  properties,
  rail,
  stoneWidth,
  type Design,
  type Level,
  type Material,
  type Point,
} from '../core/model'
import { STEP, type Link, type Structure } from '../physics/network'
import { girderWidth } from '../core/profiles'
import { upperRoad } from '../core/alignment'
import { bankHeight } from '../core/terrain'
import type { Simulation } from '../physics/simulation'
import { disposeTree, group, Shape, vec } from './geometry'
import { tracks } from './props'
import { VehicleModel } from './vehicles'

export type LoadView = 'off' | 'live' | 'peak'
export function stressColor(stress: number) {
  return new Color(0x33d586).lerp(new Color(stress < 0 ? 0xff3020 : 0x1966ff), Math.abs(stress))
}

const xAxis = vec(1, 0, 0),
  q = new Quaternion(),
  size = vec(),
  mid = vec(),
  transform = new Matrix4()
class Batch {
  mesh: InstancedMesh
  constructor(parent: Group, geometry: BufferGeometry, capacity: number) {
    this.mesh = new InstancedMesh(
      geometry,
      new MeshLambertMaterial({ vertexColors: true, side: DoubleSide }),
      capacity,
    )
    this.mesh.castShadow = true
    this.mesh.receiveShadow = true
    this.mesh.instanceMatrix.setUsage(DynamicDrawUsage)
    this.mesh.frustumCulled = false
    this.mesh.count = 0
    parent.add(this.mesh)
  }
  instance(p: V, rotation: Quaternion, scale: V, color: Color) {
    const i = this.mesh.count++
    this.mesh.setMatrixAt(i, transform.compose(p, rotation, scale))
    this.mesh.setColorAt(i, color)
  }
  line(a: V, b: V, width: number, c: Color) {
    const len = a.distanceTo(b)
    if (len < 0.001) return
    q.setFromUnitVectors(xAxis, mid.subVectors(b, a).normalize())
    this.instance(mid.lerpVectors(a, b, 0.5), q, size.set(len, width, width), c)
  }
  update() {
    this.mesh.instanceMatrix.needsUpdate = true
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true
  }
}

function girder() {
  const s = new Shape()
  // The batch stretches along X. Keep the flange profile constant and
  // distribute the web stiffeners as fractions of the member length.
  s.box(0, 0, 0, 0.996, 0.82, 0.36, 0xc3baba)
  for (const sign of [-1, 1]) {
    s.box(0, sign * 0.42, 0, 1, 0.16, 0.91, 0xffffff)
    s.box(0, sign * 0.32, 0, 0.997, 0.065, 0.53, 0xa39c9b)
    s.box(sign * 0.428, 0, 0, 0.076, 0.72, 0.53, 0xe3dede)
    s.box(sign * 0.39, 0, 0, 0.008, 0.72, 0.85, 0xf5ebdf)
    s.box(sign * 0.18, 0, 0, 0.007, 0.72, 0.75, 0xece7e1)
  }
  return s.build()
}
function pivot() {
  const s = new Shape()
  const disc = (from: number, to: number, r1: number, r2: number, c: number, sides = 16) =>
    s.tube(vec(0, 0, from), vec(0, 0, to), r1, r2, c, sides)
  disc(-0.82, 0.82, 0.94, 0.94, 0x263641)
  for (const sign of [-1, 1]) {
    disc(0.74 * sign, 0.9 * sign, 1, 1, 0x40525c)
    disc(0.9 * sign, 0.99 * sign, 1, 0.9, 0x899397)
    disc(0.99 * sign, 1.02 * sign, 0.9, 0.9, 0x233440)
    disc(1.02 * sign, 1.08 * sign, 0.63, 0.58, 0xb4a690, 12)
    disc(1.08 * sign, 1.2 * sign, 0.43, 0.43, 0x54636d, 6)
    disc(1.2 * sign, 1.27 * sign, 0.43, 0.36, 0xd1d3c7, 6)
  }
  return s.build()
}
function cord() {
  const s = new Shape()
  s.tube(vec(-0.5, 0, 0), vec(0.5, 0, 0), 0.5, 0.5, 0xffffff, 12)
  return s.build()
}

// Chamfered ashlar with a recessed mortar bed at each end. One instance
// per course lets the blocks separate individually when a joint opens.
function ashlar() {
  const s = new Shape()
  const ring = (x: number, r: number) => [vec(x, -r, -r), vec(x, r, -r), vec(x, r, r), vec(x, -r, r)]
  const rings = [
    ring(-0.5, 0.451),
    ring(-0.476, 0.451),
    ring(-0.438, 0.5),
    ring(0.438, 0.5),
    ring(0.476, 0.451),
    ring(0.5, 0.451),
  ]
  for (let i = 0; i < 5; i++) {
    const a = rings[i],
      b = rings[i + 1]
    for (let j = 0; j < 4; j++) {
      const k = (j + 1) % 4
      s.quad(a[j], a[k], b[k], b[j], [0x948e88, 0xe9e5e0, 0xffffff, 0xeee9df, 0x948e88][i])
    }
  }
  for (const [a, b, c, d] of [rings[0].reverse(), rings[5]]) s.quad(a, b, c, d, 0xd3cfc5)
  return s.build()
}

// A dressed stone at the meeting of two ribs closes the wedge between
// their cut ends. Keep the top and bottom courses clear of the lane.
function impost() {
  const s = new Shape()
  s.box(0, 0, 0, 1.65, 1.45, 1.86, 0xdfd5c8)
  for (const sign of [-1, 1]) {
    s.box(0, sign * 0.65, 0, 1.77, 0.16, 1.91, 0x9b8c7c)
    s.box(0, sign * 0.81, 0, 1.96, 0.21, 1.99, 0xfff9eb)
    s.box(0, 0, sign * 0.95, 1.25, 0.83, 0.08, 0xfff9eb)
  }
  return s.build()
}

const courses = (length: number) => Math.max(1, Math.round(length / 1.45))
const shades = [1, 0.88, 0.95, 1.05, 0.9, 1.02, 0.97]
const blockColor = new Color()
const spin = new Quaternion()
const spinAxis = vec(0.31, 0.74, 0.6).normalize()

interface Span {
  corners: Point[]
  id: number
  rail: boolean
  length: number
}
class Pavement {
  mesh: Mesh
  rest: Float32Array
  private flip: boolean
  constructor(
    parent: Group,
    public span: Span,
  ) {
    const s = new Shape(),
      l = span.length
    // Keep the original top face when a falling deck rotates past vertical.
    this.flip = span.corners[0].x > span.corners[1].x
    s.box(l / 2, -0.25, 0, l, 0.53, 9.96, span.rail ? 0x887567 : 0x4c5961)
    tracks(s, 0, l, 0.02, 0, span.rail)
    const slabs = Math.ceil(l / 2.5),
      w = l / slabs
    for (const z of [-4.79, 4.79]) {
      s.box(l / 2, 0.04, z, l, 0.09, 0.39, 0x333e47)
      for (let i = 0; i < slabs; i++) {
        s.box((i + 0.5) * w, 0.13, z, w - 0.042, 0.15, 0.34, i % 2 ? 0xbfb8a8 : 0xd4cdb9)
        if (i % 2 === 0) s.box((i + 0.5) * w, 0.21, z, 0.22, 0.04, 0.24, 0xffae38)
      }
    }
    for (const x of [0.06, l - 0.06]) {
      s.box(x, 0.022, 0, 0.12, 0.024, 9.24, 0x2d363d)
      s.box(x, 0.036, 0, 0.047, 0.012, 9.22, 0x828684)
    }
    for (let i = 1.5; i < l; i += 3) {
      s.box(i, -0.49, 0, 0.22, 0.31, 9.96, 0x353c44)
      s.box(i, -0.66, 0, 0.49, 0.09, 9.96, 0x58636b)
    }
    this.mesh = s.mesh(parent, { finish: 'grit' })
    this.mesh.frustumCulled = false
    this.rest = this.mesh.geometry.getAttribute('position').array.slice() as Float32Array
  }
  place(pts: V[]) {
    const position = this.mesh.geometry.getAttribute('position')
    const [a, b, c, d] = pts
    const n = vec().subVectors(b, a).cross(vec().subVectors(d, a)).normalize()
    if (this.flip) n.negate()
    const l = this.span.length
    const top = vec(),
      back = vec()
    for (let i = 0; i < position.count; i++) {
      const u = this.rest[3 * i] / l,
        h = this.rest[3 * i + 1],
        v = 0.5 - this.rest[3 * i + 2] / 10
      top
        .lerpVectors(a, b, u)
        .lerp(back.lerpVectors(d, c, u), v)
        .addScaledVector(n, h)
      position.setXYZ(i, top.x, top.y, top.z)
    }
    position.needsUpdate = true
    this.mesh.geometry.computeVertexNormals()
  }
}

const tempA = vec(),
  tempB = vec(),
  tempC = vec()
export class BridgeView {
  private root: Group
  private beams: Batch
  private cables: Batch
  private stones?: Batch
  private caps?: Batch
  private stoneJoints = new Set<number>()
  private bolts: Batch
  private roads: Pavement[] = []
  private bodies: VehicleModel[] = []
  private map: Map<number, V> = new Map()
  private mats: Map<number, Material> = new Map()
  private ghost = false
  private batches: Batch[]
  constructor(
    parent: Group,
    readonly level: Level,
    readonly design: Design,
    capacity = design.edges.length,
  ) {
    this.root = group(parent)
    this.beams = new Batch(this.root, girder(), capacity * 3 + 12)
    const rams = design.edges.filter((e) => e.mat === 'hydraulic').length
    // Each broken ram can show two pieces with five cylinders apiece.
    this.cables = new Batch(this.root, cord(), capacity * 2 + rams * 8 + 24)
    this.bolts = new Batch(this.root, pivot(), design.nodes.length * 2 + 10)
    this.batches = [this.beams, this.cables, this.bolts]
    for (const n of design.nodes) this.map.set(n.id, vec().copy(n))
    const ends = new Set<number>()
    let blocks = 0
    for (const e of design.edges) {
      this.mats.set(e.id, e.mat)
      if (e.mat !== 'stone') continue
      blocks += courses(this.map.get(e.a)!.distanceTo(this.map.get(e.b)!))
      for (const id of [e.a, e.b]) {
        if (ends.has(id)) this.stoneJoints.add(id)
        ends.add(id)
      }
    }
    if (blocks) {
      this.stones = new Batch(this.root, ashlar(), blocks)
      this.batches.push(this.stones)
    }
    if (this.stoneJoints.size) {
      this.caps = new Batch(this.root, impost(), this.stoneJoints.size * 2)
      this.batches.push(this.caps)
    }
    const nodes = byId(design.nodes)
    const upper = upperRoad(level)
    for (const f of design.decks) {
      const corners = f.corners.map((id) => nodes.get(id)!)
      const center = (corners[0].z + corners[3].z) / 2
      const isRail =
        upper && Math.abs(center - upper.z) < 5
          ? upper.rail || corners[0].y + corners[1].y < upper.y + bankHeight(level, 0)
          : level.groups.some((g) => rail(g.type) && Math.abs(g.points[0]?.z - center) < 5)
      const length = vec().copy(corners[0]).distanceTo(corners[1])
      this.roads.push(new Pavement(this.root, { corners, rail: isRail, id: f.id, length }))
    }
  }
  private joint(id: number, p: V, fixed: boolean, split: boolean, radius: number) {
    if (!fixed && !split && this.stoneJoints.has(id)) {
      this.caps!.instance(p, q.identity(), size.setScalar(1), new Color(properties.stone.color))
      return
    }
    this.bolts.instance(p, q.identity(), size.setScalar(radius), new Color(split ? 0xffcc34 : 0xffffff))
  }
  private masonry(a: V, b: V, color: Color, length: number, age = 0) {
    const count = courses(length)
    const step = (age ? length : a.distanceTo(b)) / count
    // Orient consistently even when an almost horizontal rib was drawn
    // from right to left. Keep the dressed faces parallel to the lane.
    if (a.x - b.x > length * 0.9) [a, b] = [b, a]
    q.setFromUnitVectors(xAxis, mid.subVectors(b, a).normalize())
    for (let i = 0; i < count; i++) {
      const j = this.stones!.mesh.count
      const shade = shades[j % shades.length]
      mid.lerpVectors(a, b, (i + 0.5) / count)
      size.set(step, stoneWidth, stoneWidth * (0.98 + (shade - 0.88) * 0.1))
      if (age) {
        mid.x += age * Math.sin(j * 3.2) * 1.4
        mid.z += age * Math.cos(j * 4.3)
        mid.y -= 4.9 * age * age + age * (shade - 0.9) * 6
        spin.setFromAxisAngle(spinAxis, age * 3 * Math.sin(j + 1)).multiply(q)
      }
      this.stones!.instance(mid, age ? spin : q, size, blockColor.copy(color).multiplyScalar(shade))
    }
  }
  private member(a: V, b: V, mat: Material, thin: boolean, deck: boolean, color: Color, length?: number) {
    if (mat === 'stone') this.masonry(a, b, color, length ?? a.distanceTo(b))
    else if (mat === 'hydraulic') {
      this.cables.line(a, b, 0.41, new Color(0xc9d5dc))
      this.cables.line(a, tempC.lerpVectors(a, b, 0.53), 0.84, color)
      this.cables.line(
        tempC.lerpVectors(a, b, 0.48),
        tempB2.lerpVectors(a, b, 0.55),
        0.96,
        new Color(0x343b3e),
      )
      for (const u of [0.06, 0.43]) {
        this.cables.line(
          tempC.lerpVectors(a, b, u),
          tempB2.lerpVectors(a, b, u + 0.017),
          0.91,
          new Color(0x4e5150),
        )
      }
    } else if (mat === 'main' || mat === 'cable')
      this.cables.line(a, b, mat === 'main' ? 0.58 : 0.27, color)
    else this.beams.line(a, b, deck ? 0.85 : girderWidth(mat, thin), color)
  }
  showDesign(showGhost = true) {
    for (const b of this.batches) b.mesh.count = 0
    for (const e of this.design.edges) {
      this.member(
        this.map.get(e.a)!,
        this.map.get(e.b)!,
        e.mat,
        !!e.thin,
        !!e.deck,
        new Color(properties[e.mat].color),
      )
    }
    for (const n of this.design.nodes)
      this.joint(n.id, this.map.get(n.id)!, !!n.fixed, !!n.split, n.fixed ? 0.68 : 0.47)
    for (const r of this.roads) r.place(r.span.corners.map((p) => vec().copy(p)))
    for (const b of this.batches) b.update()
    if (!showGhost || this.ghost) return
    this.ghost = true
    const displayed = new Set<string>()
    const upper = upperRoad(this.level)
    for (const g of this.level.groups) {
      if (g.type === 'ship' || !g.points[0]) continue
      const lane = g.points[0].z + '/' + (upper ? g.points[0].y : 0)
      if (displayed.has(lane)) continue
      displayed.add(lane)
      const p = g.points[0],
        model = new VehicleModel(g.type)
      const rot = -g.heading * Math.PI * 0.5
      model.group.rotation.y = rot
      const offset = rail(g.type) || g.type === 'truck' ? 12 : 8.5
      const x = p.x < 0 ? -offset : p.x > this.level.span ? this.level.span + offset : p.x
      model.group.position.set(x, p.y + (rail(g.type) ? 0.35 : 0.05), p.z)
      this.root.add(model.group)
      this.bodies.push(model)
    }
  }
  // All three planes overlap in side view. Draw the selected outline on
  // the drafting canvas while keeping both trains on their approaches.
  diagram(on: boolean) {
    for (const b of this.batches) b.mesh.visible = !on
    for (const road of this.roads) road.mesh.visible = !on
  }
  update(s: Simulation, view: LoadView, alpha: number) {
    const bridge = s.bridge
    for (const b of this.batches) b.mesh.count = 0
    for (const link of bridge.links) {
      if (!link.edge && !link.faces.every((f) => !f.active)) continue
      const { a, b, kind } = link
      tempA.lerpVectors(a.prev, a, alpha)
      tempB.lerpVectors(b.prev, b, alpha)
      const mat = this.mats.get(link.edge) ?? (kind as Material)
      const color =
        view === 'off'
          ? new Color(properties[mat].color)
          : stressColor(view === 'live' ? link.stress : link.peak)
      if (!link.broken)
        this.member(tempA, tempB, mat, link.thin, link.faces.length > 0, color, link.length0)
      else if (link.edge && s.tick - link.broken < 260) this.debris(link, s.tick, mat, color)
    }
    for (const p of bridge.particles) {
      if (!p.node) continue
      this.joint(
        p.node,
        tempA.lerpVectors(p.prev, p, alpha),
        p.fixed,
        bridge.joints.includes(p),
        p.fixed ? 0.7 : 0.45,
      )
    }
    for (let i = 0; i < this.roads.length; i++) {
      const deck = bridge.decks[i],
        road = this.roads[i]
      road.mesh.visible = deck.active
      if (deck.active) road.place(deck.points.map((p) => vec().lerpVectors(p.prev, p, alpha)))
    }
    const bodies = s.traffic.flatMap((g) => g.bodies)
    if (
      this.ghost ||
      this.bodies.length !== bodies.length ||
      this.bodies.some((m, i) => m.type !== bodies[i].type)
    ) {
      this.ghost = false
      for (const m of this.bodies) {
        disposeTree(m.group)
        m.group.removeFromParent()
      }
      this.bodies = bodies.map((v, i) => {
        const m = new VehicleModel(v.type, i)
        this.root.add(m.group)
        return m
      })
    }
    for (const [i, body] of bodies.entries()) {
      const model = this.bodies[i]
      model.pose(body, alpha)
      model.wake?.follow(model.group, body, s.level.water, (s.tick + alpha - 1) * 0.02, s.level.current)
    }
    for (const b of this.batches) b.update()
  }
  private debris(link: Link, tick: number, mat: Material, color: Color) {
    const age = (tick - link.broken) * STEP
    if (link.stoneBreak) {
      const { a, b, velocity } = link.stoneBreak
      tempA.copy(a).addScaledVector(velocity, age)
      tempB.copy(b).addScaledVector(velocity, age)
      this.masonry(tempA, tempB, color, link.length0, age)
      return
    }
    const angle = Math.min(1, age * age * 1.7)
    const fraction = 0.3 + ((link.edge * 617) % 400) / 1000
    const start = this.map.get(link.a.node),
      end = this.map.get(link.b.node)
    if (!start || !end) return
    for (const sign of [-1, 1]) {
      const root = sign < 0 ? tempA : tempB,
        len = link.length0 * (sign < 0 ? fraction : 1 - fraction)
      const dir = vec().subVectors(end, start).normalize().multiplyScalar(-sign)
      dir.lerp(vec(Math.sin(age * 3 + link.edge) * 0.17, -1, Math.cos(age * 3) * 0.06), angle).normalize()
      this.member(root, dir.multiplyScalar(len).add(root), mat, link.thin, !!link.faces.length, color)
    }
  }
  dispose() {
    disposeTree(this.root)
    this.root.removeFromParent()
  }
}

export function linkCapacity(bridge: Structure) {
  return clamp(bridge.links.length, 0, 1e6)
}
const tempB2 = vec()
