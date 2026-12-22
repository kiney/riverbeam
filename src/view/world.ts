import { PCFSoftShadowMap, Scene, WebGLRenderer, type DirectionalLight, type Group } from 'three'
import { type Design, type Level } from '../core/model'
import type { Simulation } from '../physics/simulation'
import { BridgeView, linkCapacity, type LoadView } from './bridge'
import { Lens } from './camera'
import { disposeTree, group } from './geometry'
import { lights, Landscape } from './landscape'
import { Sky, palettes } from './sky'
import { River } from './water'
import { titleLevel, ValleyLine, viaduct } from './title'

export type Quality = 'low' | 'medium' | 'high'
export class World {
  renderer: WebGLRenderer
  scene = new Scene()
  lens = new Lens()
  root!: Group
  sky!: Sky
  river!: River
  light!: DirectionalLight
  landscape!: Landscape
  land!: Group
  line?: ValleyLine
  bridge?: BridgeView
  level?: Level
  quality: Quality = 'high'
  motion = true
  dirty = true
  private time = 0
  private lastFrame = -1
  constructor(canvas: HTMLCanvasElement) {
    this.renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' })
    this.renderer.shadowMap.type = PCFSoftShadowMap
    this.renderer.autoClear = false
    this.resize()
  }
  resize() {
    const { renderer: r, lens: l } = this
    l.width = innerWidth
    l.height = innerHeight
    r.setPixelRatio(
      this.quality === 'low'
        ? Math.min(devicePixelRatio, 0.85)
        : this.quality === 'high'
          ? Math.min(devicePixelRatio, 1.8)
          : 1,
    )
    r.setSize(innerWidth, innerHeight)
    r.shadowMap.enabled = this.quality !== 'low'
    if (this.light) this.setShadow()
    l.sync()
    this.dirty = true
  }
  private setShadow() {
    const shadow = this.light.shadow
    const resolution = this.quality === 'high' ? 2048 : 1024
    if (shadow.mapSize.width !== resolution) {
      shadow.map?.dispose()
      shadow.map = null
      shadow.mapSize.set(resolution, resolution)
    }
  }
  build(level?: Level) {
    if (this.level === level && this.sky) return
    const current = level ?? titleLevel
    const scene = this.scene
    this.light?.dispose()
    this.sky?.dispose()
    this.river?.dispose()
    disposeTree(scene)
    this.bridge = undefined
    this.line = undefined
    this.level = level
    this.root = group(scene)
    this.light = lights(scene, current, !level)
    this.setShadow()
    this.sky = new Sky(current.biome, !level)
    this.river = new River(scene, palettes[current.biome], current.water, current.current)
    this.land = group(this.root)
    this.landscape = new Landscape(this.land, current, !level)
    this.time = 0
    if (!level) {
      viaduct(this.root)
      this.line = new ValleyLine(this.root)
    }
    this.dirty = true
  }
  setDesign(d: Design | null, s?: Simulation) {
    this.bridge?.dispose()
    this.bridge = undefined
    if (d && this.level) {
      this.bridge = new BridgeView(this.root, this.level, d, s ? linkCapacity(s.bridge) : undefined)
      if (!s) this.bridge.showDesign()
    }
    this.dirty = true
  }
  render(dt: number, s?: Simulation, alpha = 1, load: LoadView = 'off', author = false) {
    const l = this.lens,
      cam = l.camera,
      menu = !this.level
    const r = this.renderer
    const now = performance.now()
    const moving = !menu && (s || l.slide)
    if (!this.dirty && !moving && (!this.motion || now - this.lastFrame < (menu ? 30 : 70))) return
    this.lastFrame = now
    this.dirty = false
    if (this.motion) this.time += dt
    const t = this.time
    if (menu) {
      cam.aspect = l.aspect
      cam.fov = 46
      cam.position.set(
        4 + Math.sin(0.067 * t) * 2.9,
        13 + Math.sin(0.12 * t) * 0.8,
        Math.max(91, 138 / l.aspect),
      )
      cam.lookAt(33, 6, 0)
      cam.updateProjectionMatrix()
      cam.updateMatrixWorld()
      this.line?.update(t)
    } else {
      const body = l.follow >= 0 ? s?.traffic.flatMap((g) => g.bodies)[l.follow] : undefined
      if (!body) l.follow = -1
      l.update(dt, body)
      const low = l.view.pitch < 0.48
      this.landscape.near.visible = author || (!low && l.follow === -1)
      this.landscape.section.visible = !this.landscape.near.visible
      this.landscape.far.visible = !author || l.view.pitch > 0.18
      this.river.surface.visible = !!s || !l.side || author

      if (s) this.bridge?.update(s, load, alpha)
    }
    const reflect =
      this.quality === 'high' &&
      (menu || !!s) &&
      cam.position.y > this.river.height + 0.5 &&
      this.river.surface.visible
    this.river.update(r, this.sky, this.scene, cam, t, reflect, menu)
    this.sky.update(cam, cam.aspect, t, menu)
    r.clear()
    r.render(this.sky.scene, this.sky.camera)
    r.clearDepth()
    r.render(this.scene, cam)
  }
}
