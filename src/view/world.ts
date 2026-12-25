import {
  BasicShadowMap,
  Fog,
  PCFSoftShadowMap,
  Scene,
  WebGLRenderer,
  type DirectionalLight,
  type Group,
} from 'three'
import { type Design, type Level } from '../core/model'
import { Convoy } from '../physics/vehicles'
import { VehicleModel } from './vehicles'
import type { Simulation } from '../physics/simulation'
import { BridgeView, linkCapacity, type LoadView } from './bridge'
import { Lens } from './camera'
import { disposeTree, group } from './geometry'
import { lights, Landscape } from './landscape'
import { Sky, palettes } from './sky'
import { SceneryCache } from './scenery-cache'
import { River } from './water'
import { titleLevel, ValleyLine, viaduct } from './title'

function sceneryKey(l: Level) {
  return JSON.stringify([
    l.id,
    l.span,
    l.water,
    l.current,
    l.biome,
    l.bands,
    l.banks,
    l.heights,
    l.decor,
    l.anchors,
    l.groups.map((g) => [g.type, g.heading, g.points, g.wagons.length]),
  ])
}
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
  dynamic!: Group
  private cache?: SceneryCache
  private shadowLayers = ''
  line?: ValleyLine
  bridge?: BridgeView
  level?: Level
  quality: Quality = 'high'
  motion = true
  drawingTracks = false
  dirty = true
  private showWater = true
  private staged?: Group
  private stagedRoute?: Level['groups'][number]
  private time = 0
  private lastFrame = -1
  constructor(canvas: HTMLCanvasElement) {
    this.renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' })
    const gl = this.renderer.getContext()
    const info = gl.getExtension('WEBGL_debug_renderer_info')
    if (
      info &&
      /swiftshader|llvmpipe|softpipe|software rasterizer/i.test(
        gl.getParameter(info.UNMASKED_RENDERER_WEBGL),
      )
    )
      this.cache = new SceneryCache()
    this.renderer.domElement.addEventListener('webglcontextrestored', () => this.resize())
    this.renderer.shadowMap.type = this.cache ? BasicShadowMap : PCFSoftShadowMap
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
    if (this.cache) this.cache.valid = false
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
    if (level && this.level && sceneryKey(this.level) === sceneryKey(level)) {
      this.level = level
      return
    }
    if (this.cache) this.cache.valid = false
    this.staged = undefined
    this.stagedRoute = undefined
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
    this.dynamic = group(this.root)
    this.landscape = new Landscape(this.land, current, !level)
    this.time = 0
    if (!level) {
      viaduct(this.land)
      this.line = new ValleyLine(this.dynamic)
    }
    this.dirty = true
  }
  paint(level: Level) {
    this.landscape.previewTerrain(level)
    if (this.cache) this.cache.valid = false
    this.dirty = true
  }
  stage(route?: Level['groups'][number]) {
    if (this.stagedRoute === route) return
    if (this.staged) {
      disposeTree(this.staged)
      this.staged.removeFromParent()
      this.staged = undefined
    }
    this.stagedRoute = route
    if (route) {
      this.staged = group(this.dynamic)
      const convoy = new Convoy(route)
      for (const [i, body] of convoy.bodies.entries()) {
        const model = new VehicleModel(body.type, i)
        model.pose(body, 1)
        this.staged.add(model.group)
      }
    }
    this.dirty = true
  }
  setDesign(d: Design | null, s?: Simulation) {
    if (d) this.stage()
    this.bridge?.dispose()
    this.bridge = undefined
    if (d && this.level) {
      this.bridge = new BridgeView(this.dynamic, this.level, d, s ? linkCapacity(s.bridge) : undefined)
      if (!s) this.bridge.showDesign()
    }
    this.dirty = true
  }
  render(dt: number, s?: Simulation, alpha = 1, load: LoadView = 'off', author = false, paused = false) {
    const l = this.lens,
      cam = l.camera,
      menu = !this.level
    const r = this.renderer
    const now = performance.now()
    const moving = !menu && ((s && !paused) || l.slide)
    if (this.motion && !paused) this.time += dt
    const t = this.time,
      cache = this.cache
    const animate = this.motion && !paused && (menu || (!cache && !l.side && !s))
    if (!this.dirty && !moving && (!animate || now - this.lastFrame < (menu ? 30 : 70))) return
    this.lastFrame = now
    this.dirty = false
    if (menu) {
      cam.aspect = l.aspect
      cam.fov = 46
      cam.position.set(
        4 + Math.sin(0.067 * (cache ? 0 : t)) * 2.9,
        13 + Math.sin(0.12 * (cache ? 0 : t)) * 0.8,
        Math.max(91, 138 / l.aspect),
      )
      cam.lookAt(33, 6, 0)
      cam.updateProjectionMatrix()
      cam.updateMatrixWorld()
      this.line?.update(t)
    } else {
      const body = l.follow >= 0 ? s?.traffic.flatMap((g) => g.bodies)[l.follow] : undefined
      if (!body && l.follow !== -1) l.go(l.setup(this.level!, 'test'), this.motion && !paused)
      l.update(dt, body)
      if (s?.quake && this.motion && !paused && !cache) {
        const shake = s.quake.value * 15
        cam.position.x += shake
        cam.position.z += shake
        cam.updateMatrixWorld()
      }
      if (this.scene.fog instanceof Fog) {
        const scale = Math.max(1, l.view.height / 119)
        this.scene.fog.near = 175 * scale
        this.scene.fog.far = 495 * scale
      }
      const low = l.view.pitch < 0.48
      if (this.landscape.arch) this.landscape.arch.visible = l.view.pitch < 0.9
      this.landscape.near.visible = !l.side && (author || l.view.pitch > 0.08 || l.follow >= 0)
      this.landscape.foreground.visible = author || (!low && l.follow === -1)
      this.landscape.section.visible = !this.landscape.near.visible
      this.landscape.far.visible = !author || l.view.pitch > 0.18
      this.landscape.backdrop.visible = this.landscape.far.visible && !l.side
      this.river.surface.visible = !!s || !l.side

      if (s) this.bridge?.update(s, load, alpha)
      else this.bridge?.diagram(this.drawingTracks && l.side)
    }
    const reflect =
      this.quality === 'high' &&
      !(cache && !menu && l.inside) &&
      (menu || !!s) &&
      cam.position.y > this.river.height + 0.5 &&
      this.river.surface.visible
    const scenery = () => {
      this.sky.update(cam, cam.aspect, t, menu)
      r.clear()
      r.render(this.sky.scene, this.sky.camera)
      r.clearDepth()
      r.render(this.scene, cam)
    }
    if (!cache) {
      this.river.update(r, this.sky, this.scene, cam, t, reflect, menu)
      scenery()
      return
    }
    if (!cache.matches(cam) || this.showWater !== this.river.surface.visible) {
      this.showWater = this.river.surface.visible
      this.dynamic.visible = false
      // Only fixed objects contribute to the cached sun map. Following
      // a moving train changes the eye but keeps the sun in the same place.
      const { near, foreground, far, backdrop } = this.landscape
      const layers = [near, foreground, far, backdrop].map((group) => +group.visible).join('')
      r.shadowMap.autoUpdate = !cache.valid || this.shadowLayers !== layers
      this.shadowLayers = layers
      this.river.update(r, this.sky, this.scene, cam, t, reflect, menu)
      const smooth = this.quality === 'high' && (menu || (l.follow < 0 && !l.slide))
      cache.capture(r, cam, scenery, smooth)
      this.dynamic.visible = true
    }
    r.shadowMap.autoUpdate = false
    cache.restore(r, cam)
    this.land.visible = false
    const water = this.river.surface.visible
    this.river.surface.visible = false
    r.render(this.scene, cam)
    this.river.surface.visible = water
    this.land.visible = true
    r.shadowMap.autoUpdate = true
  }
}
