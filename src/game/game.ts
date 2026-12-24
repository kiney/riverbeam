import { campaign, chapterSize } from '../core/levels'
import { allowance, defaultPen } from '../core/build'
import { bill, materials, type Level } from '../core/model'
import type { Ruleset } from '../core/profiles'
import { inspect, exportLevel, newLevel, Workshop } from '../core/author'
import { Simulation, Timeline, solverVersion } from '../physics/simulation'
import type { LoadView } from '../view/bridge'
import type { View } from '../view/camera'
import { World } from '../view/world'
import { diagnose, type Diagnosis } from './diagnosis'
import { ClearancePlan } from './clearance'
import { Sound } from './audio'
import { type ActionKey, describe } from './keys'
import { Blueprint, guide, deckConnected, type Lesson } from './blueprint'
import { download, Library, type Mode } from './storage'
import { Overlay } from '../view/overlay'
import { Controls } from './controls'
import { UI } from '../ui/interface'

export type Screen = 'home' | 'levels' | 'library' | 'build' | 'test' | 'edit'
export type Modal =
  | 'settings'
  | 'help'
  | 'level'
  | 'files'
  | 'confirm'
  | 'won'
  | 'pause'
  | 'rules'
  | 'clearance'
  | 'overview'
  | 'rebind'
  | 'new'
  | 'seeking'
  | 'finish'
export class Game {
  library = new Library()
  sound = new Sound(this.library.settings)
  world: World
  overlay: Overlay
  controls: Controls
  ui: UI
  screen: Screen = 'home'
  mode: Mode = 'campaign'
  chapter = 0
  modal?: Modal
  level: Level = campaign[0]
  builder!: Blueprint
  private alternate?: Blueprint
  plan?: ClearancePlan
  showProfile = true
  inspecting = false
  profileIndex = 0
  strike?: ReturnType<ClearancePlan['observe']>
  private pauseOnStrike = 0
  workshop?: Workshop
  playtest = false
  sim?: Simulation
  clock = new Timeline()
  buildView?: View
  load: LoadView = 'off'
  hint = -1
  intro = false
  guideFailed = false
  winRecord = false
  formerBest?: number
  experiment = false
  replayBest = false
  reviewedRun?: Simulation
  damage?: Diagnosis
  private countedDamage = false
  lab = false
  graphicsLost = false
  rebind: ActionKey = 'test'
  confirm?: { title: string; text: string; accept: string; action: () => void }
  private lastTick = 0
  private autoPause = false
  private oldFrame = 0
  private fps = document.querySelector<HTMLElement>('#fps')!
  private firstFrame?: number
  private frames = 0
  constructor() {
    const canvas = document.querySelector<HTMLCanvasElement>('#world')!
    const recovery = document.querySelector<HTMLElement>('#graphics-recovery')!
    this.world = new World(canvas)
    this.overlay = new Overlay(this)
    this.ui = new UI(this)
    this.controls = new Controls(this)
    this.settings()
    this.home()
    this.oldFrame = performance.now()
    requestAnimationFrame(this.frame)
    canvas.addEventListener('webglcontextlost', (event) => {
      event.preventDefault()
      this.graphicsLost = true
      this.resetFps()
      this.controls.blur()
      this.sound.update(this.sim, true)
      this.ui.modal.inert = this.ui.root.inert = true
      recovery.hidden = false
    })
    canvas.addEventListener('webglcontextrestored', () => {
      this.graphicsLost = false
      this.oldFrame = performance.now()
      this.ui.root.inert = !!this.modal
      this.ui.modal.inert = false
      recovery.hidden = true
    })
    window.addEventListener('resize', () => this.resize())
    document.addEventListener('visibilitychange', () => {
      this.resetFps()
      this.sound.apply()
      this.oldFrame = performance.now()
      this.controls.blur()
    })
    if (!this.library.saved)
      this.ui.notice('Browser storage is unavailable. Progress will last for this tab.')
  }
  key(name: ActionKey) {
    return describe(this.settingsData.shortcuts, name)
  }
  get settingsData() {
    return this.library.settings
  }
  get lens() {
    return this.world.lens
  }
  get isPlaying() {
    return this.screen === 'build' || this.screen === 'test'
  }
  get record() {
    return this.library.record(this.level, this.mode)
  }
  get clearance() {
    return this.library.ruleset === 'clearance'
  }
  get conflicts() {
    return this.strike?.risks ?? this.plan?.inspect(this.builder.value) ?? []
  }
  get finishAvailable() {
    if (this.mode !== 'campaign' || this.library.count !== campaign.length) return false
    if (this.level === campaign.at(-1)) return true
    if (this.formerBest !== undefined) return false
    // The final missing win can complete a mixed campaign or a full run in one mode.
    return (
      !this.library.alternate(this.level, 'campaign')?.best ||
      campaign.every((_, i) => this.library.completed(i, this.library.ruleset))
    )
  }
  get tutorial() {
    return this.mode === 'campaign' && this.level === campaign[0] && this.library.tutorial
  }
  get lesson(): Lesson | undefined {
    if (!this.tutorial || !this.isPlaying || this.replayBest || this.sim?.blocked) return
    if (!this.sim && this.strike)
      return {
        step: 4,
        title: 'Leave room for the car',
        body: 'Inspect the marked beam in Clearance. Try taller triangles or build them below the road. Test again after your change.',
      }
    if (!this.sim) return guide(this.builder, this.guideFailed)
    if (this.sim.won) return
    if (!deckConnected(this.sim.design))
      return {
        step: 2,
        title: 'Finish the road first',
        body: 'Return to Build to connect both anchors. The car needs a continuous deck.',
        focus: 'build',
      }
    if (this.sim.firstBreak && this.sim.design.edges.some((e) => !e.deck))
      return {
        step: 4,
        title: 'Inspect the first crack',
        body: 'The ring marks the first failure. Try the slow replay, then use Repair to brace that spot. Peak shows the highest load on each part.',
        focus: 'build',
      }
    if (this.sim.firstBreak)
      return {
        step: 3,
        title: 'The deck folded',
        body: 'The joints turned under their own weight. Return to Build to brace the road with triangles. Your design is safe.',
        focus: 'build',
      }
    if (this.sim.phase || this.sim.waiting)
      return {
        step: 6,
        title: 'Watch the load travel',
        body: 'The car must reach the flag. Use Peak to see which beams worked hardest.',
        focus: 'peak',
      }
    return {
      step: 5,
      title: 'Check the empty bridge',
      body: 'If the road holds, start traffic. Watch the car cross and look for the peak load.',
      focus: 'traffic',
    }
  }
  settings() {
    const config = this.settingsData
    this.world.motion = config.motion
    this.world.quality = config.quality
    document.body.classList.toggle('still', !config.motion)
    document.body.classList.toggle('contrast', config.contrast)
    if (this.fps.hidden === config.fps) this.resetFps()
    this.sound.apply()
    this.resize()
  }
  resize() {
    this.world.resize()
    this.overlay.resize()
    this.fitPanels()
    if (this.screen === 'build') this.builder.move(this.builder.cursor, this.lens)
  }
  fitPanels() {
    // Reserve drawing space without mutating the saved zoom or pan.
    const left = this.screen === 'build' && this.builder.advanced ? Math.min(0.4, 268 / innerWidth) : 0
    const right = this.screen === 'build' && this.inspecting ? Math.min(0.37, 288 / innerWidth) : 0
    const inset = left + right
    const offset = this.screen === 'edit' ? Math.min(0.48, 346 / innerWidth) : left - right
    if (inset === this.lens.drawingInset && offset === this.lens.offset) return
    this.lens.offset = offset
    this.lens.drawingInset = inset
    this.lens.sync()
    if (this.screen === 'build') this.builder.move(this.builder.cursor, this.lens)
  }
  private resetFps() {
    this.firstFrame = undefined
    this.frames = 0
    this.fps.hidden = !this.settingsData.fps
    this.fps.textContent = '– FPS'
  }
  // Use real animation frame intervals, independent of paused time, speed
  // controls and the simulation's 250 ms cap on a slow frame.
  private measureFps(now: number) {
    if (this.firstFrame === undefined) {
      this.firstFrame = now
      return
    }
    this.frames++
    const elapsed = now - this.firstFrame
    if (elapsed < 750) return
    this.fps.textContent = Math.max(1, Math.round((1000 * this.frames) / elapsed)) + ' FPS'
    this.firstFrame = now
    this.frames = 0
  }
  private frame = (now: number) => {
    const delta = Math.min(0.25, Math.max(0, (now - this.oldFrame) / 1000))
    this.oldFrame = now
    if (!document.hidden && !this.graphicsLost) {
      if (this.settingsData.fps) this.measureFps(now)
      if (!this.modal) {
        this.controls.update(delta)
        if (this.sim) this.clock.update(delta, () => this.tick())
      }
      if (this.world.lens.slide && this.screen === 'build')
        this.builder.move(this.builder.cursor, this.lens)
      this.world.render(
        delta,
        this.sim,
        this.clock.alpha,
        this.load,
        this.screen === 'edit',
        !!this.modal || (!!this.sim && this.clock.paused),
      )
      this.overlay.render(now)
      this.ui.refresh()
      this.sound.update(this.sim, !!this.modal || this.clock.paused)
    }
    requestAnimationFrame(this.frame)
  }
  private tick() {
    const s = this.sim!
    const prev = s.events.length,
      wasStalled = s.stalled
    s.step()
    let redraw = false
    const events = s.events.slice(prev)
    const damage = events.find((e) => e.kind === 'break')
    if (damage) {
      this.sound.crack(damage.link!)
      if (s.firstBreak?.tick === s.tick) {
        this.damage = diagnose(s.design, s.firstBreak)
        redraw = true
      }
    }
    if (
      (s.firstBreak?.tick === s.tick || (s.blocked && s.collision?.tick === s.tick)) &&
      !s.won &&
      !this.countedDamage &&
      !this.experiment &&
      !this.replayBest
    ) {
      this.countedDamage = true
      this.record.failed = (this.record.failed ?? 0) + 1
      this.guideFailed = true
      this.library.save()
    }
    // Let the reaction play out briefly, then hold the impact marker
    // for inspection. In slow motion pause on the contact itself.
    if (s.blocked && s.collision?.tick === s.tick && !this.pauseOnStrike)
      this.pauseOnStrike = s.tick + (this.clock.rate === 0.25 ? 0 : 25)
    if (s.tick === this.pauseOnStrike && !this.experiment) {
      this.clock.paused = true
      this.pauseOnStrike = 0
      redraw = true
    }
    if (s.collision?.vehicle && s.collision.tick === s.tick) {
      if (!this.replayBest) this.strike = this.plan?.observe(s)
      this.sound.cue('impact')
    } else if (events.some((e) => e.kind === 'coupler' || e.kind === 'collision' || e.kind === 'split'))
      this.sound.cue('lock')
    if (events.some((e) => e.kind === 'lock')) this.sound.cue('lock')
    if (events.some((e) => e.kind === 'phase' || e.kind === 'collision')) redraw = true
    if (
      s.firstBreak &&
      !s.phase &&
      s.tick - s.firstBreak.tick === 75 &&
      this.tutorial &&
      !this.replayBest &&
      !this.autoPause
    ) {
      this.clock.paused = true
      this.autoPause = true
      redraw = true
    }
    if (s.won && this.reviewedRun) this.showResult()
    else if (s.won > this.lastTick) this.finishRun()
    else if (s.stalled !== wasStalled || redraw) this.ui.render()
  }
  private finishRun() {
    const s = this.sim!
    this.lastTick = s.won
    this.clock.paused = true
    this.intro = false
    this.formerBest = this.record.best?.cost
    this.winRecord =
      !this.replayBest &&
      !s.skipped &&
      !this.experiment &&
      this.library.win(this.level, s.design, this.mode, s.bridge.peak, s.won, s.requestTick)
    this.sound.cue(s.skipped ? 'tap' : 'win')
    this.modal = 'won'
    this.controls.blur()
    this.ui.render()
  }
  skipPhase() {
    const s = this.sim
    if (!s || this.mode !== 'sandbox' || s.won) return
    this.experiment = true
    s.advance(true)
    if (s.won) this.finishRun()
    else this.ui.render()
  }
  stepOnce() {
    if (!this.sim || this.modal) return
    const running = !this.clock.paused
    this.clock.paused = true
    this.clock.accumulator = 0
    this.tick()
    this.world.dirty = true
    if (running) this.ui.render()
    else this.ui.refresh(true)
  }
  open(modal?: Modal) {
    this.modal = modal
    this.controls.blur()
    this.ui.renderModal()
  }
  ask(title: string, text: string, accept: string, action: () => void) {
    this.confirm = { title, text, accept, action }
    this.open('confirm')
  }
  private leave(screen: Screen) {
    this.modal = undefined
    this.sim = undefined
    this.reviewedRun = undefined
    this.damage = undefined
    this.alternate = this.plan = this.strike = undefined
    this.inspecting = false
    this.lens.offset = 0
    this.lens.slide = undefined
    this.lens.stopFollowing()
    this.clock = new Timeline()
    this.replayBest = false
    this.screen = screen
    this.controls.blur()
    this.world.build()
    this.world.dirty = true
    this.ui.render()
  }
  home() {
    this.leave('home')
  }
  resumeCampaign(rules = this.library.ruleset) {
    if (this.screen !== 'home' || this.modal) return
    const index = this.library.bookmark(rules)
    if (rules !== this.library.ruleset) {
      // Only a named save can switch modes directly from the title screen.
      if (index === undefined) return
      this.library.ruleset = rules
      this.showProfile = true
    }
    this.play(campaign[index ?? 0], 'campaign')
  }
  levels(mode: Mode) {
    if (this.screen !== 'levels') {
      const current = this.isPlaying && this.mode !== 'custom' ? campaign.indexOf(this.level) : -1
      const start = current >= 0 ? current : mode === 'campaign' ? this.library.last : 0
      this.chapter = campaign[start] ? Math.floor(start / chapterSize) : 0
    }
    this.mode = mode
    this.leave(mode === 'custom' ? 'library' : 'levels')
  }
  play(level: Level, mode: Mode, playtest = false) {
    if (mode === 'campaign' && !this.library.unlocked(campaign.indexOf(level))) return
    if (mode === 'custom') {
      const { errors } = inspect(level)
      if (errors.length) {
        this.ui.notice(errors[0])
        return
      }
    }
    this.level = level
    this.mode = mode
    this.playtest = playtest
    this.replayBest = false
    this.screen = 'build'
    this.sim = undefined
    this.reviewedRun = undefined
    this.modal = undefined
    this.alternate = undefined
    this.clock = new Timeline()
    this.loadDraft()
    this.world.build(level)
    this.world.setDesign(this.builder.value)
    this.lens.offset = 0
    this.lens.go(this.lens.setup(level, 'build', this.clearance))
    this.store()
    this.controls.blur()
    this.ui.render()
  }
  private loadDraft(previous?: Blueprint) {
    const { level, mode } = this
    this.experiment = false
    this.lab = false
    this.damage = undefined
    this.strike = undefined
    this.plan = this.clearance ? new ClearancePlan(level) : undefined
    this.profileIndex = 0
    this.inspecting = false
    this.hint = -1
    const prevClip = this.builder?.clip
    const b = (this.builder = previous ?? new Blueprint(level, this.library.draft(level, mode)))
    b.clip = prevClip
    if (mode === 'sandbox') b.rules = this.record.rules ?? {}
    this.ensureTool()
    this.guideFailed = !!this.record.failed && !!b.value.edges.length
    this.intro = !this.tutorial && !this.record.intro && !this.record.best
    if (mode === 'campaign') this.library.last = campaign.indexOf(level)
  }
  chooseRuleset(rules: Ruleset, keepBridge = false) {
    if (this.sim || this.modal !== 'clearance' || this.library.ruleset === rules) return
    const initial =
      this.screen === 'build' && this.lens.side
        ? this.lens.setup(this.level, 'build', this.clearance)
        : undefined
    this.modal = undefined
    this.controls.blur()
    this.library.ruleset = rules
    this.showProfile = true
    if (this.screen === 'build') {
      const current = this.builder
      current.clear()
      this.loadDraft(this.alternate)
      this.alternate = current
      if (this.mode === 'campaign') {
        if (keepBridge && rules === 'classic') {
          const previous = this.builder.value
          if (previous.edges.length) {
            const variants = (this.record.variants ??= [])
            const snapshot = JSON.stringify(previous)
            if (!variants.some((v) => JSON.stringify(v.design) === snapshot))
              variants.push({ name: 'Previous Classic draft', design: previous })
          }
          this.builder.commit(structuredClone(current.value))
        }
        this.intro = false
      }
      if (initial && this.lens.view.height === initial.height && this.lens.view.focus.equals(initial.focus))
        this.lens.go(this.lens.setup(this.level, 'build', this.clearance))
      this.world.setDesign(this.builder.value)
      this.store()
    }
    this.ui.render()
    this.ui.notice(this.clearance ? 'Clearance on · Vehicle impacts count' : 'Classic rules restored')
  }
  inspectProfile(direction = 0) {
    if (!this.plan || this.screen !== 'build') return
    const count = this.conflicts.length || this.plan.paths.length
    if (count) this.profileIndex = (this.profileIndex + direction + count) % count
    if (!direction) this.inspecting = !this.inspecting
    if (this.inspecting) this.showProfile = true
    this.ui.render()
  }
  ensureTool() {
    const b = this.builder
    if (!allowance(this.level, b.pen.mat, b.rules))
      b.pen.mat = materials.find((m) => allowance(this.level, m, b.rules)) ?? 'iron'
    if (!allowance(this.level, 'hydraulic', b.rules)) {
      b.split = false
      if (b.sides) b.clear()
    }
  }
  returnToList() {
    if (this.playtest && this.workshop) this.edit(this.workshop.value, true)
    else this.levels(this.mode)
  }
  store() {
    this.record.draft = this.builder.value
    if (this.mode === 'sandbox') this.record.rules = this.builder.rules
    const ok = this.library.saved
    this.library.save()
    if (ok && !this.library.saved) this.ui.notice('Storage is full. Changes could not be saved.')
  }
  changed(clear = true, profileIndex = 0) {
    this.damage = undefined
    this.strike = undefined
    this.profileIndex = profileIndex
    if (clear) this.builder.clear()
    this.store()
    this.world.setDesign(this.builder.value)
    this.penChanged()
  }
  penChanged(clear = false) {
    const b = this.builder
    if (clear) b.clear()
    b.move(b.cursor, this.lens)
    this.ui.render()
  }
  undo(redo = false) {
    if (this.screen === 'edit') {
      const w = this.workshop!
      if (redo) w.redo()
      else w.undo()
      w.normalize()
      this.refreshEditor()
    } else if (this.screen === 'build') {
      const b = this.builder
      if (redo) b.redo()
      else b.undo()
      if (this.limits()) {
        if (redo) b.undo()
        else b.redo()
        this.ui.notice('Enable matching sandbox rules to restore those parts.')
        return
      }
      const { sides } = b
      if (sides) b.editSides(sides.current.id, sides.linked)
      this.changed(!sides)
    }
    this.sound.cue('undo')
  }
  resetTools() {
    const b = this.builder
    b.pen = defaultPen(this.level)
    b.trackMode('both')
    this.ensureTool()
    b.fine = b.advanced = b.split = b.backGrid = false
    b.grid = true
    this.penChanged(true)
  }
  run(quick = false, reset = false, replayBest = false) {
    const best = replayBest ? this.record.best : undefined
    if (
      replayBest &&
      (!best || best.solver !== solverVersion(this.library.ruleset) || best.requestTick === undefined)
    )
      return
    if (!best && this.limits()) {
      this.ui.notice('The design exceeds the available budget or materials.')
      return
    }
    if (this.screen === 'build') {
      this.buildView = this.lens.snapshot()
      this.builder.clear()
      this.lens.go(this.lens.setup(this.level, 'test'), this.settingsData.motion)
    } else if (!reset) return
    this.replayBest = !!best
    this.reviewedRun = undefined
    this.lastTick = 0
    this.autoPause = false
    this.pauseOnStrike = 0
    this.countedDamage = false
    this.damage = undefined
    this.strike = undefined
    this.inspecting = false
    this.experiment = false
    this.screen = 'test'
    this.modal = undefined
    this.clock = new Timeline()
    this.load = 'off'
    this.sim = new Simulation(this.level, best?.design ?? this.builder.value, this.library.ruleset)
    if (best) this.sim.requestTick = best.requestTick!
    this.world.setDesign(this.sim.design, this.sim)
    this.record.tested = true
    this.sound.cue('start')
    if (quick) this.sim.request()
    this.ui.render()
  }
  traffic() {
    if (!this.sim || this.sim.waiting || this.sim.phase) return
    this.sim.request()
    this.clock.paused = false
    this.sound.cue('start')
    this.ui.render()
  }
  async rewind(kind: 'peak' | 'impact' | 'crack' = 'crack') {
    const source = this.sim
    if (!source || this.experiment) return
    const peak = kind === 'peak'
    const target = peak
      ? source.bridge.peakLink?.peakTick
      : kind === 'impact'
        ? source.collision?.tick
        : source.firstBreak?.tick
    if (!target || (peak && !source.won)) return
    const until = peak ? target : Math.max(0, target - 50)
    const copy = source.replay(0)
    // Let long pre-rolls yield to the browser. The original, untouched run
    // remains visible and usable if the player cancels before the seek ends.
    while (copy.tick < until) {
      const end = performance.now() + 24
      do {
        copy.step()
      } while (copy.tick < until && performance.now() < end)
      if (copy.tick < until) {
        if (this.modal !== 'seeking') this.open('seeking')
        const progress = document.querySelector<HTMLProgressElement>('#seek-progress')
        if (progress) progress.value = copy.tick / until
        await new Promise(requestAnimationFrame)
        if (this.modal !== 'seeking' || this.sim !== source) return
      }
    }
    this.sim = copy
    // A brace may break a few ticks after the strike. Each replay should
    // reach its own event, even if the other event happens first.
    this.pauseOnStrike = !peak && source.collision?.vehicle ? target : 0
    if (peak) this.reviewedRun = source
    if (!this.reviewedRun) this.lastTick = 0
    this.clock = new Timeline()
    this.clock.rate = peak ? 1 : 0.25
    this.clock.paused = peak
    this.lab = false
    this.damage = diagnose(copy.design, copy.firstBreak)
    this.load = peak ? 'peak' : 'live'
    this.modal = undefined
    if (peak || this.lens.follow !== -1) this.lens.go(this.lens.setup(this.level, 'test'))
    this.world.setDesign(this.sim.design, this.sim)
    this.ui.render()
  }
  showResult() {
    if (this.reviewedRun) {
      this.sim = this.reviewedRun
      this.reviewedRun = undefined
      this.damage = diagnose(this.sim.design, this.sim.firstBreak)
      this.clock.paused = true
      this.world.setDesign(this.sim.design, this.sim)
      this.ui.render()
    }
    if (this.sim?.won) this.open('won')
  }
  build() {
    if (this.strike) {
      this.profileIndex = this.strike.index
      this.showProfile = true
    }
    if (this.replayBest) this.damage = undefined
    this.replayBest = false
    this.reviewedRun = undefined
    this.screen = 'build'
    this.modal = undefined
    this.sim = undefined
    this.clock = new Timeline()
    this.experiment = false
    this.world.setDesign(this.builder.value)
    this.lens.go(this.buildView ?? this.lens.setup(this.level, 'build', this.clearance))
    this.ui.render()
  }
  tool(index: number) {
    const b = this.builder,
      m = materials[index]
    if (!m || !allowance(this.level, m, b.rules)) {
      this.ui.notice('Material unavailable in this crossing')
      return
    }
    if (m === 'hydraulic' && b.pen.mat === m && !b.split && !b.sides) b.pen.push = !b.pen.push
    if (b.sides) b.clear()
    b.pen.mat = m
    b.split = false
    b.pasting = false
    b.curveEnd = undefined
    this.penChanged()
  }
  limits(design = this.builder.value) {
    const { used, cost } = bill(design)
    return (
      materials.some((m) => (used[m] ?? 0) > allowance(this.level, m, this.builder.rules)) ||
      (!this.builder.rules.freeBudget && cost > this.level.budget)
    )
  }
  next() {
    const idx = campaign.indexOf(this.level) + 1
    if (this.finishAvailable) {
      this.open('finish')
      return
    }
    if (idx === campaign.length) return this.levels('campaign')
    this.play(campaign[idx], 'campaign')
  }
  edit(l: Level = newLevel(), back = false) {
    if (!back || !this.workshop) this.workshop = new Workshop(l, this.library.nextVersion(l))
    this.modal = undefined
    this.screen = 'edit'
    this.mode = 'custom'
    this.sim = undefined
    this.alternate = this.plan = this.strike = undefined
    this.inspecting = false
    this.level = l
    this.lens.offset = Math.min(0.48, 346 / innerWidth)
    this.lens.go(this.lens.editorView(l, this.workshop.section))
    this.refreshEditor()
  }
  refreshEditor() {
    const w = this.workshop!
    this.level = w.value
    this.library.store(w.value)
    this.world.build(w.value)
    this.world.setDesign(null)
    this.world.stage(w.section === 'vehicles' ? w.value.groups[w.vehicle] : undefined)
    this.ui.render()
  }
  export() {
    const l = this.level
    const { errors } = inspect(l)
    if (errors.length) {
      this.ui.notice(errors[0])
      return
    }
    if (!this.library.verified(l)) {
      this.ui.notice('Pass a test within budget before exporting this version.')
      return
    }
    download(l.name, exportLevel(l))
  }
  updateRules(name: 'freeBudget' | 'freeStock' | 'allTools') {
    if (this.mode !== 'sandbox') return
    const r = this.builder.rules
    r[name] = !r[name]
    if (this.limits()) {
      r[name] = !r[name]
      this.ui.notice('Your design exceeds those limits. Remove parts or clear the bridge first.')
      return
    }
    this.ensureTool()
    this.store()
    this.penChanged(true)
  }
  trial() {
    const l = this.workshop!.value
    if (!l.stock.iron && !l.stock.steel)
      this.ui.notice('No road material enabled. Only hulls or unusual routes may work.')
    this.play(l, 'custom', true)
  }
}
