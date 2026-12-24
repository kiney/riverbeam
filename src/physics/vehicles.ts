import { Vector3 as V } from 'three'
import { clamp, rail, vehicleSpecs, type VehicleType, type Group, type Level } from '../core/model'
import { terrainHit } from '../core/terrain'
import { routeOffset, type LandVehicle } from '../core/profiles'
import type { MemberContacts } from './clearance'
import {
  integrate,
  Link,
  Network,
  Particle,
  submerged,
  Surface,
  surfaceDrag,
  type Corners,
  type Structure,
} from './network'
import { bodyContact, Contact, intersect } from './contacts'

const faces = [
  [2, 3, 7, 6],
  [0, 4, 5, 1],
  [0, 2, 6, 4],
  [1, 5, 7, 3],
  [0, 1, 3, 2],
  [4, 6, 7, 5],
]
const tmp = new V(),
  ray = new V(),
  hit = new V(),
  n = new V(),
  wheel = new V(),
  rel = new V(),
  r = new V(),
  slip = new V(),
  impulse = new V(),
  D = new V()
const tire = new Contact(),
  ground = new Contact()

export class Vehicle {
  points: Particle[] = []
  hull: Surface[] = []
  center = new V()
  rear = new V()
  up = new V(0, 1, 0)
  side = new V()
  speed = [0, 0, 0, 0]
  travel = 0
  steer = 0
  contacts = 0
  deckContacts = 0
  onRail: boolean
  specs: (typeof vehicleSpecs)[keyof typeof vehicleSpecs]
  constructor(
    public type: VehicleType | 'wagon',
    mass: number,
    center: V,
    rear: V,
    network: Network,
  ) {
    this.specs = { ...vehicleSpecs[type], mass }
    this.onRail = rail(type)
    const { length, width, height } = this.specs
    this.center.copy(center)
    this.rear.copy(rear)
    this.side.crossVectors(this.up, rear)
    for (let i = 0; i < 8; i++) {
      tmp
        .copy(center)
        .addScaledVector(rear, ((i & 1 ? 1 : -1) * length) / 2)
        .addScaledVector(this.side, ((i & 4 ? 1 : -1) * width) / 2)
      tmp.y += ((i & 2 ? 1 : -1) * height) / 2
      const p = new Particle(tmp, mass / 8)
      for (const other of this.points) network.add(new Link(other, p, 'body'))
      this.points.push(p)
      network.particles.push(p)
    }
    this.hull = faces.map((f) => new Surface(f.map((i) => this.points[i]) as Corners))
  }
  frame() {
    const ps = this.points
    this.center.set(0, 0, 0)
    for (const p of ps) this.center.add(p)
    this.center.multiplyScalar(0.125)
    this.rear.subVectors(ps[1], ps[0]).add(tmp.subVectors(ps[5], ps[4])).normalize()
    this.up.crossVectors(this.rear, tmp.subVectors(ps[4], ps[0])).normalize()
    this.side.crossVectors(this.up, this.rear).normalize()
  }
  surroundings(l: Level) {
    for (const face of this.hull) surfaceDrag(face, l, true)
    const { width, height, length, mass } = this.specs
    const flotation = (1000 * width * (this.type === 'ship' ? 16 : height) * length) / (8 * mass * 2500)
    for (const p of this.points) p.v.y += flotation * submerged(this.center.y, p.y, l.water)
  }
  propel(gas: number, steering: number, last: boolean, l: Level, road: Surface[], brake = false) {
    this.contacts = 0
    this.deckContacts = 0
    const { A, V: top, base, track, height } = this.specs
    this.steer = steering * 0.6
    if (this.type === 'ship') {
      if (this.points.some((p) => p.y < l.water)) {
        tmp.copy(this.rear).multiplyScalar(gas).addScaledVector(this.side, steering)
        for (const i of [1, 5]) this.points[i].v.addScaledVector(tmp, -A / 2500)
      }
      return
    }
    if (this.center.y <= l.water) return
    if (top) {
      const amount =
        (A / 2500) * gas * Math.max(0, 1 - (0.5 * (this.speed[0] + this.speed[1])) / (top / 50))
      this.speed[0] += amount
      this.speed[1] += amount
    }
    ray.copy(this.up).multiplyScalar(this.onRail ? -0.25 : -0.2)
    for (let i = 0; i < 4; i++) {
      this.speed[i] *= 0.995 * (last ? 0.95 : 1) * (brake ? 0.8 : 1)
      wheel
        .copy(this.center)
        .addScaledVector(this.up, -height / 2)
        .addScaledVector(this.rear, ((i < 2 ? -1 : 1) * base) / 2 - (this.type === 'truck' ? 0.25 : 0))
        .addScaledVector(this.side, ((i % 2 === 0 ? -1 : 1) * track) / 2)
      tire.sample(this.points, wheel)
      let onDeck = false
      for (const deck of road) {
        if (!deck.active) continue
        const t = intersect(deck, wheel, ray, n)
        if (t < 1) {
          this.touch(i, t, deck)
          if (deck.deck) onDeck = true
        }
      }
      // A wheel on a seam may hit two deck faces.
      if (onDeck) this.deckContacts++
      const t = terrainHit(l, wheel, ray, n)
      if (t < 1) this.touch(i, t)
    }
    this.travel += this.speed.reduce((s, v) => s + v, 0) / 4
  }
  private touch(i: number, t: number, deck?: Surface) {
    this.contacts++
    rel.copy(tire.velocity)
    if (deck) {
      hit.copy(wheel).addScaledVector(ray, t)
      rel.sub(ground.sample(deck.points, hit).velocity)
    }
    const vn = rel.dot(n)
    const force = clamp(0.125 * (1 - t) ** 2 - Math.max(0, vn), 0, 0.1)
    if (!force) return
    const angle = i < 2 ? this.steer : 0
    r.copy(this.rear).multiplyScalar(Math.cos(angle)).addScaledVector(this.side, -Math.sin(angle))
    r.addScaledVector(n, -r.dot(n)).normalize()
    slip.copy(rel).addScaledVector(n, -vn).addScaledVector(r, this.speed[i])
    const traction = Math.min(1, ((this.onRail ? 2 : 0.8) * force) / (slip.length() || 1))
    impulse.copy(slip).multiplyScalar(-0.99 * traction)
    this.speed[i] += impulse.dot(r)
    impulse.addScaledVector(n, force)
    const mass = this.specs.mass / 4
    const fraction = deck ? mass / (mass + ground.total) : 0
    if (deck) ground.impulse(impulse, -fraction)
    tire.impulse(impulse, 1 - fraction)
  }
}

export interface Driver {
  gas: number
  steering: number
  brake: boolean
}
export class Convoy extends Network {
  bodies: Vehicle[] = []
  targets: V[] = []
  index = 0
  remaining = Infinity
  parked = false
  get lift() {
    const event = this.group.points[this.index]?.event
    return event?.type === 'lift' ? event : undefined
  }
  get floor() {
    return this.lead.center.y - this.lead.specs.height / 2 - (this.lead.onRail ? 0.25 : 0.2)
  }
  onPlatform(y: number) {
    return this.remaining <= 2 && this.lead.deckContacts === 4 && Math.abs(this.floor - y) < 0.6
  }
  release() {
    this.parked = false
    this.index++
    this.remaining = Infinity
  }
  get lead() {
    return this.bodies[0]
  }
  get finished() {
    return this.index >= this.targets.length
  }
  constructor(public group: Group) {
    super()
    const { type, heading, points, wagons } = group
    const rear = new V(
      -Math.round(Math.cos((heading * Math.PI) / 2)),
      0,
      -Math.round(Math.sin((heading * Math.PI) / 2)),
    )
    const offset = routeOffset(group)
    this.targets = points.map((p) => new V().copy(p).add(offset))
    const start = this.targets[0].clone()
    const center = start.clone()
    center.y += vehicleSpecs[type].height / 2 + 0.25
    this.bodies.push(new Vehicle(type, vehicleSpecs[type].mass, center, rear, this))
    for (const mass of wagons) {
      const prev = this.bodies.at(-1)!
      const coupling = new Particle(tmp.copy(center).addScaledVector(rear, 6), 5000)
      coupling.y = start.y + 1
      this.particles.push(coupling)
      center.addScaledVector(rear, 12)
      const wagon = new Vehicle('wagon', mass, center, rear, this)
      this.bodies.push(wagon)
      for (const i of [0, 2, 4, 6]) {
        this.add(new Link(prev.points[i + 1], coupling, 'coupler'))
        this.add(new Link(wagon.points[i], coupling, 'coupler'))
      }
    }
  }
  move(l: Level, tick: number, phase: number, quake: number) {
    for (const p of this.particles) integrate(p, l, undefined, quake)
    const damage = this.solve(tick, phase)
    for (const v of this.bodies) v.frame()
    this.snapshot()
    return damage
  }
  respond(l: Level, structure: Structure, driver?: Driver) {
    const lead = this.lead
    for (const v of this.bodies) v.surroundings(l)
    let steering = 0,
      gas = 0,
      brake = false
    if (!this.finished) {
      D.subVectors(lead.center, this.targets[this.index])
      D.y = 0
      this.remaining = D.length()
      const event = this.group.points[this.index].event
      // Reaching the far bank on the railway after falling off the upper
      // road is not a delivery. Check the final elevation on stacked routes.
      const atHeight =
        !structure.upper ||
        this.index !== this.targets.length - 1 ||
        this.group.type === 'ship' ||
        Math.abs(this.floor - this.targets[this.index].y) < 1
      if (atHeight && event?.type !== 'lift' && this.remaining < (event?.type === 'quake' ? 1 : 5)) {
        this.index++
        if (!this.finished)
          this.remaining = Math.hypot(
            lead.center.x - this.targets[this.index].x,
            lead.center.z - this.targets[this.index].z,
          )
      }
      steering = clamp(D.normalize().cross(lead.rear).dot(lead.up), -1, 1)
      gas = Math.max(
        0.1,
        (this.remaining > 40 || this.index >= this.targets.length - 1 ? 1 : 0.5 + this.remaining / 80) -
          0.5 * Math.abs(steering),
      )
      if (this.lift) {
        // Slow the wheels on approach. The vehicle stays in the ordinary
        // contact solve throughout the stop, including the hydraulic stroke.
        const speed = lead.points.reduce((sum, p) => sum - p.v.dot(lead.rear), 0) / 8
        const target = Math.sqrt(Math.max(0, this.remaining - 0.35)) * (lead.onRail ? 0.073 : 0.051)
        if (this.remaining < 1 && Math.abs(speed) < 0.05 && this.onPlatform(this.targets[this.index].y))
          this.parked = true
        if (this.parked || speed > target) {
          gas = 0
          brake = true
        }
        if (this.parked) steering = 0
      }
    }
    lead.propel(
      driver?.gas ?? gas,
      driver?.steering ?? steering,
      false,
      l,
      structure.drivingSurfaces,
      driver?.brake ?? brake,
    )
    for (let i = 1; i < this.bodies.length; i++)
      this.bodies[i].propel(0, 0, i === this.bodies.length - 1, l, structure.drivingSurfaces)
  }
}

export interface Impact {
  vehicle?: LandVehicle
  // Frozen in the moving vehicle's model space. Keeping these coordinates
  // allows an end view after the player returns to the intact bridge.
  contact?: { bodyIndex: number; from: V; to: V; point: V; radius: number; along: number }
  link: Link
  point: V
  hull: V[]
  segment: [V, V]
}

function shipContact(ship: Vehicle, structure: Structure, capture: boolean) {
  let struck: Impact | undefined
  const drift = new V()
  for (const p of ship.points) drift.add(p.q)
  drift.multiplyScalar(0.125)
  for (const link of structure.links) {
    if (link.broken) continue
    ray.subVectors(link.b, link.a)
    for (const face of ship.hull) {
      const t = intersect(face, link.a, ray, n)
      if (t < 1) {
        if (!link.a.fixed) link.a.v.copy(drift)
        if (!link.b.fixed) link.b.v.copy(drift)
        if (capture && !struck)
          struck = {
            link,
            point: new V().copy(link.a).addScaledVector(ray, t),
            hull: ship.points.map((p) => new V().copy(p)),
            segment: [new V().copy(link.a), new V().copy(link.b)],
          }
        break
      }
    }
  }
  return struck
}
export function vehicleStep(
  l: Level,
  bridge: Structure,
  traffic: Convoy[],
  tick: number,
  phase: number,
  quake = 0,
  driver?: Driver,
  previousImpact?: Impact,
  members?: MemberContacts,
) {
  if (!traffic.length) return {}
  bridge.snapshot()
  const bodies = traffic.flatMap((g) => g.bodies)
  const damage = traffic.flatMap((g) => g.move(l, tick, phase, quake))
  let collision: Impact | undefined
  for (const body of bodies) {
    for (const other of bodies) {
      if (
        body === other ||
        body.center.distanceToSquared(other.center) > (body.specs.length + other.specs.length) ** 2
      )
        continue
      bodyContact(body.center, body.points, other.hull, other.points)
    }
    bodyContact(body.center, body.points, bridge.drivingSurfaces)
    if (body.type === 'ship')
      collision = shipContact(body, bridge, !previousImpact && !collision) ?? collision
  }
  if (members) collision = members.resolve(bodies, bridge, !previousImpact?.vehicle) ?? collision
  bridge.snapshot()
  for (const g of traffic) g.snapshot()
  for (const g of traffic) g.respond(l, bridge, g === traffic[0] ? driver : undefined)
  return { damage, collision }
}
