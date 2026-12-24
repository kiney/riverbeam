import { Vector3 as V } from 'three'
import { clamp, type Design, type Level, type Point } from '../core/model'
import { type Link, type Particle, STEP, Structure } from './network'
import { Convoy, type Driver, type Impact, vehicleStep } from './vehicles'
import type { Ruleset } from '../core/profiles'
import { MemberContacts } from './clearance'

export const SOLVER_VERSION = 1
export const solverVersion = (rules: Ruleset) => (rules === 'clearance' ? 2 : SOLVER_VERSION)
export type EventKind =
  | 'break'
  | 'collision'
  | 'coupler'
  | 'phase'
  | 'lock'
  | 'split'
  | 'pass'
  | 'waypoint'
  | 'board'
  | 'depart'
  | 'quake'
  | 'skip'
export interface SimEvent {
  tick: number
  phase: number
  kind: EventKind
  link?: Link
  point?: V
  group?: number
  waypoint?: number
}
export class Simulation {
  readonly bridge: Structure
  tick = 0
  phase = 0
  phaseStart = 0
  requestTick = -1
  traffic: Convoy[] = []
  events: SimEvent[] = []
  firstBreak?: SimEvent
  collision?: SimEvent & Impact
  breaks = 0
  won = 0
  skipped = false
  manual = false
  driver?: Driver
  pull?: { particle: Particle; target: Point }
  manualDrive?: 'open' | 'close'
  quake?: { start: number; strength: number; value: number }
  lift?: { convoy: Convoy; start: number; powered: boolean; settled: number }
  private bestDistance = Infinity
  private members?: MemberContacts
  lastProgress = 0
  constructor(
    readonly level: Level,
    readonly design: Design,
    readonly ruleset: Ruleset = 'classic',
  ) {
    this.bridge = new Structure(design, level)
    if (ruleset === 'clearance') this.members = new MemberContacts(design)
  }
  get time() {
    return this.tick * STEP
  }
  get current() {
    return this.level.phases[this.phase - 1]
  }
  get waiting() {
    return !this.phase && this.requestTick >= 0
  }
  get stalled() {
    return this.phase > 0 && !this.won && !this.blocked && this.tick - this.lastProgress > 250
  }
  get blocked() {
    return !!this.collision?.vehicle && !this.skipped
  }
  private record(kind: EventKind, link?: Link, extra?: Partial<SimEvent>) {
    const point = link ? new V().lerpVectors(link.a, link.b, 0.5) : undefined
    const event = { tick: this.tick, phase: this.phase, kind, link, point, ...extra }
    this.events.push(event)
    return event
  }
  request() {
    if (!this.phase && !this.waiting) this.requestTick = this.tick
  }
  tremor(strength: number) {
    this.quake = { start: this.tick, strength: clamp(strength, 0, 7), value: 0 }
    this.record('quake')
  }
  advance(skip = false) {
    if (this.won || (this.blocked && !skip)) return
    if (skip) {
      this.skipped = true
      this.record('skip')
    }
    this.traffic = []
    this.lift = undefined
    this.phase++
    this.phaseStart = this.tick
    this.lastProgress = this.tick
    this.bestDistance = Infinity
    this.record('phase')
    const phase = this.current
    if (!phase) {
      this.won = this.tick || 1
      if (!this.skipped) this.record('pass')
      return
    }
    if (phase.type === 'traffic') this.traffic = phase.groups.map((i) => new Convoy(this.level.groups[i]))
    if (phase.type === 'quake') this.tremor(phase.strength)
  }
  private mechanism(open: boolean, first: boolean) {
    let moved = false
    if (open && first) {
      this.bridge.split()
      if (this.bridge.splits.length) {
        this.record('split')
        moved = true
      }
    }
    for (const l of this.bridge.links) {
      if (l.kind === 'hydraulic' && !l.broken && l.drive(open)) {
        moved = true
        if (this.lift) this.lift.powered = true
      }
    }
    for (const s of this.bridge.splits) s.distance = s.left.distanceTo(s.right)
    if (!moved && !open) {
      if (this.bridge.lock()) {
        this.record('lock')
        moved = true
      }
      if (this.bridge.splits.length) return false
    }
    if (moved) this.lastProgress = this.tick
    return !moved
  }
  private transfer(c: Convoy, group: number) {
    const stop = c.lift!
    if (!this.lift) {
      this.lift = { convoy: c, start: this.tick, powered: false, settled: 0 }
      this.record('board', undefined, { group, waypoint: c.index })
    }
    const age = this.tick - this.lift.start
    if (age < 25 || !this.mechanism(stop.drive === 'open', age === 25) || !this.lift.powered) return
    // Let the platform settle before the driver releases the brake.
    if (!c.onPlatform(stop.to)) this.lift.settled = 0
    else if (++this.lift.settled >= 15) {
      this.record('depart', undefined, { group, waypoint: c.index })
      this.lift = undefined
      c.release()
    }
  }
  step() {
    this.tick++
    if (this.quake) {
      const age = this.tick - this.quake.start
      if (age > 251) this.quake = undefined
      else
        this.quake.value =
          0.8 * this.quake.value + Math.sin(age * 0.12) / (1550 - 200 * this.quake.strength)
    }
    if (this.pull) {
      const { target, particle } = this.pull
      if (!particle.fixed)
        particle.v.add(new V().copy(target).sub(particle).multiplyScalar(0.018).clampLength(0, 0.1))
    }
    const quake = this.quake?.value ?? 0
    const damage = this.bridge.step(this.level, this.tick, this.phase, quake)
    for (const link of damage) {
      this.breaks++
      const event = this.record('break', link)
      this.firstBreak ??= event
    }
    const indices = this.traffic.map((c) => c.index)
    const result = vehicleStep(
      this.level,
      this.bridge,
      this.traffic,
      this.tick,
      this.phase,
      quake,
      this.driver,
      this.collision,
      this.members,
    )
    if (result.collision) {
      const impact = result.collision
      this.collision = Object.assign(this.record('collision', impact.link), impact)
    }
    for (const link of result.damage ?? []) this.record('coupler', link)
    for (let i = 0; i < this.traffic.length; i++) {
      const c = this.traffic[i]
      if (c.parked && !this.blocked) this.transfer(c, i)
      if (indices[i] !== c.index) {
        const event = c.group.points[indices[i]]?.event
        if (event?.type === 'quake') this.tremor(event.strength)
        this.record('waypoint', undefined, { group: i, waypoint: indices[i] })
        this.bestDistance = Infinity
        this.lastProgress = this.tick
      }
    }
    if (this.manualDrive) {
      if (this.mechanism(this.manualDrive === 'open', this.bridge.splits.length === 0))
        this.manualDrive = undefined
    }
    if (this.won || this.blocked) return
    if (this.waiting && this.tick > this.requestTick && this.tick % 50 === 0) {
      this.advance()
      return
    }
    const p = this.current
    if (!p) return
    let done = false
    if (p.type === 'traffic') {
      let distance = 0
      for (const c of this.traffic) if (!c.finished) distance += c.remaining
      if (distance < this.bestDistance - 0.25) {
        this.bestDistance = distance
        this.lastProgress = this.tick
      }
      done = this.traffic.every((c) => c.finished)
    }
    if (p.type === 'open' || p.type === 'close')
      done = this.mechanism(p.type === 'open', this.tick === this.phaseStart + 1)
    if (p.type === 'quake') done = this.tick - this.phaseStart > 251
    if (done && !this.manual) this.advance()
  }
  // An ordinary test has exactly one input. Replay from the immutable draft so the damaged
  // state and previous event list cannot leak into a new attempt.
  replay(until: number) {
    const copy = new Simulation(this.level, this.design, this.ruleset)
    copy.requestTick = this.requestTick
    for (let i = 0; i < until; i++) copy.step()
    return copy
  }
}

export class Timeline {
  accumulator = 0
  rate = 1
  paused = false
  get alpha() {
    return this.paused ? 1 : this.accumulator / STEP
  }
  update(seconds: number, tick: () => void) {
    if (this.paused) return
    this.accumulator += Math.min(0.25, seconds) * this.rate
    while (this.accumulator >= STEP - 1e-10) {
      this.accumulator = Math.max(0, this.accumulator - STEP)
      tick()
      if (this.paused) {
        this.accumulator = 0
        break
      }
    }
  }
}
