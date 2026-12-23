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
  SphereGeometry,
  Vector3 as V,
  type BufferGeometry,
} from 'three'
import {
  byId,
  clamp,
  properties,
  rail,
  type Design,
  type Level,
  type Material,
  type Point,
} from '../core/model'
import type { Link, Structure } from '../physics/network'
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
  constructor(parent: Group, geometry: BufferGeometry, capacity: number, shaded = true) {
    this.mesh = new InstancedMesh(
      geometry,
      new MeshLambertMaterial({ vertexColors: shaded, side: DoubleSide }),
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
  s.box(0, 0, 0, 0.996, 0.82, 0.4, 0xd4cdd0)
  for (const sign of [-1, 1]) s.box(0, sign * 0.42, 0, 1, 0.16, 0.91, 0xffffff)
  return s.build()
}
function cord() {
  const s = new Shape()
  s.tube(vec(-0.5, 0, 0), vec(0.5, 0, 0), 0.5, 0.5, 0xffffff, 8)
  return s.build()
}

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
    for (const z of [-4.8, 4.8]) s.box(l / 2, 0.08, z, l, 0.22, 0.33, 0xd6c9ae)
    for (let i = 1.5; i < l; i += 3) s.box(i, -0.49, 0, 0.37, 0.31, 9.96, 0x353c44)
    this.mesh = s.mesh(parent)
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
    this.cables = new Batch(this.root, cord(), capacity * 4 + 24)
    this.bolts = new Batch(this.root, new SphereGeometry(1, 8, 6), design.nodes.length * 2 + 10, false)
    this.batches = [this.beams, this.cables, this.bolts]
    for (const n of design.nodes) this.map.set(n.id, vec().copy(n))
    for (const e of design.edges) this.mats.set(e.id, e.mat)
    const nodes = byId(design.nodes)
    for (const f of design.decks) {
      const corners = f.corners.map((id) => nodes.get(id)!)
      const center = (corners[0].z + corners[3].z) / 2
      const isRail = level.groups.some((g) => rail(g.type) && Math.abs(g.points[0]?.z - center) < 5)
      const length = vec().copy(corners[0]).distanceTo(corners[1])
      this.roads.push(new Pavement(this.root, { corners, rail: isRail, id: f.id, length }))
    }
  }
  private member(a: V, b: V, mat: Material, thin: boolean, deck: boolean, color: Color) {
    if (mat === 'hydraulic') {
      this.cables.line(a, b, 0.41, new Color(0xc9d5dc))
      this.cables.line(a, tempC.lerpVectors(a, b, 0.53), 0.84, color)
      this.cables.line(
        tempC.lerpVectors(a, b, 0.48),
        tempB2.lerpVectors(a, b, 0.55),
        0.96,
        new Color(0x343b3e),
      )
    } else if (mat === 'main' || mat === 'cable')
      this.cables.line(a, b, mat === 'main' ? 0.58 : 0.27, color)
    else this.beams.line(a, b, deck ? 0.85 : (thin ? 0.38 : 0.63) * (mat === 'heavy' ? 1.5 : 1), color)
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
      this.bolts.instance(
        this.map.get(n.id)!,
        q.identity(),
        size.setScalar(n.fixed ? 0.68 : 0.47),
        new Color(n.split ? 0xffce29 : 0x273b44),
      )
    for (const r of this.roads) r.place(r.span.corners.map((p) => vec().copy(p)))
    for (const b of this.batches) b.update()
    if (!showGhost || this.ghost) return
    this.ghost = true
    const displayed = new Set<number>()
    for (const g of this.level.groups) {
      if (g.type === 'ship' || !g.points[0] || displayed.has(g.points[0].z)) continue
      displayed.add(g.points[0].z)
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
      if (!link.broken) this.member(tempA, tempB, mat, link.thin, link.faces.length > 0, color)
      else if (link.edge && s.tick - link.broken < 260) this.debris(link, s.tick, mat, color)
    }
    for (const p of bridge.particles) {
      if (!p.node) continue
      this.bolts.instance(
        tempA.lerpVectors(p.prev, p, alpha),
        q.identity(),
        size.setScalar(p.fixed ? 0.7 : 0.45),
        new Color(bridge.joints.includes(p) ? 0xffc124 : 0x253644),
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
    const age = (tick - link.broken) * 0.02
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
