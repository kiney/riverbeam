import { clamp, dist, materials, point, round, type Level, type Point } from '../core/model'
import { sculpt, elevation } from '../core/terrain'
import { setAnchors } from '../core/author'
import type { Pixel } from '../view/camera'
import { applies, assignKey, type ActionKey } from './keys'
import type { Game } from './game'

export class Controls {
  pointer?: Pixel
  editorPoint?: Point
  keys = new Set<string>()
  private drag?: { kind: 'pan' | 'orbit' | 'box' | 'paint' | 'grab'; pos: Pixel; id: number }
  private painting?: Level
  private painted = ''
  constructor(public game: Game) {
    const c = game.overlay.canvas
    c.addEventListener('contextmenu', (e) => e.preventDefault())
    c.addEventListener('pointermove', this.move)
    c.addEventListener('pointerdown', this.down)
    c.addEventListener('pointerup', this.up)
    c.addEventListener('pointercancel', () => this.blur())
    c.addEventListener('pointerleave', () => {
      if (!this.drag) this.hover()
    })
    c.addEventListener(
      'wheel',
      (e) => {
        if (game.modal) return
        e.preventDefault()
        const target =
          game.screen === 'build' ? game.lens.plane(e.clientX, e.clientY, game.builder.z) : undefined
        game.lens.zoom(Math.sign(e.deltaY) * 0.115, e.clientX, e.clientY, target)
        this.refresh()
      },
      { passive: false },
    )
    window.addEventListener('keydown', this.key)
    window.addEventListener('keyup', (e) => this.keys.delete(this.code(e)))
    window.addEventListener('blur', () => this.blur())
    window.addEventListener('pointerdown', () => game.sound.start(), true)
  }
  blur() {
    this.keys.clear()
    this.drag = undefined
    if (this.painting && this.game.screen === 'edit') this.game.world.paint(this.game.level)
    this.painting = undefined
    this.painted = ''
    if (this.game.sim) this.game.sim.pull = undefined
    this.hover()
  }
  private hover(pos?: Pixel) {
    const g = this.game
    this.pointer = pos
    if (g.screen === 'build') g.builder.move(pos, g.lens)
    if (g.screen === 'edit' && pos) {
      const w = g.workshop!
      const side = w.section === 'anchors'
      const p = side
        ? g.lens.plane(pos.x, pos.y, w.mirrorZ)
        : w.section === 'vehicles'
          ? g.lens.plane(pos.x, pos.y, w.value.groups[w.vehicle]?.points[w.waypoint]?.y ?? 0, 'y')
          : g.lens.ground(this.painting ?? w.value, pos.x, pos.y)
      const x = round(clamp(p.x, -800, 1200), side ? 2.5 : 5),
        z = round(clamp(p.z, -500, 500), 5)
      const y = side
        ? round(clamp(p.y, -120, 180), 2.5)
        : w.section === 'vehicles'
          ? p.y
          : elevation(this.painting ?? w.value, x, z)
      this.editorPoint = point(x, y, z)
    } else this.editorPoint = undefined
  }
  private refresh() {
    this.game.world.dirty = true
    this.hover(this.pointer)
  }
  // Keep the normal build gestures. Only an otherwise empty click can
  // inspect a diamond. Several braces may project to the same point.
  get riskUnderPointer() {
    const g = this.game,
      b = g.builder,
      mouse = this.pointer
    if (
      !mouse ||
      g.screen !== 'build' ||
      !g.plan ||
      !g.showProfile ||
      b.active ||
      b.split ||
      b.hover ||
      b.rect
    )
      return
    const nearest: number[] = []
    let best = 11
    for (const [i, risk] of g.conflicts.entries()) {
      const p = g.lens.project(risk.at)
      if (!p.visible) continue
      const distance = Math.hypot(p.x - mouse.x, p.y - mouse.y)
      if (distance > best + 0.1) continue
      if (distance < best - 0.1) nearest.length = 0
      best = Math.min(best, distance)
      nearest.push(i)
    }
    if (!nearest.length) return
    const current = g.inspecting ? nearest.indexOf(g.profileIndex) : -1
    return nearest[(current + 1) % nearest.length]
  }
  private move = (e: PointerEvent) => {
    const g = this.game,
      l = g.lens,
      b = g.builder
    if (g.modal) return
    const pos = { x: e.clientX, y: e.clientY },
      d = this.drag
    if (d) {
      const dx = pos.x - d.pos.x,
        dy = pos.y - d.pos.y
      if (d.kind === 'orbit') l.orbit(-dx * 0.006, dy * 0.006)
      if (d.kind === 'pan') l.pan(dx, dy)
      if (d.kind === 'box' && Math.hypot(pos.x - d.pos.x, pos.y - d.pos.y) > 4) b.rect = d.pos
      if (d.kind === 'grab' && g.sim?.pull) {
        g.sim.pull.target = l.plane(pos.x, pos.y, g.sim.pull.particle.z)
      }
      if (d.kind !== 'box') d.pos = pos
      g.world.dirty = true
    }
    this.hover(pos)
    if (d?.kind === 'paint') this.paint()
    const c = g.overlay.canvas
    c.style.cursor =
      d?.kind === 'orbit' || d?.kind === 'pan'
        ? 'grabbing'
        : g.screen === 'build' && (b.hover || this.riskUnderPointer !== undefined)
          ? 'pointer'
          : g.screen === 'test'
            ? 'grab'
            : 'crosshair'
  }
  private down = (e: PointerEvent) => {
    const g = this.game
    if (g.modal) return
    e.preventDefault()
    const pos = { x: e.clientX, y: e.clientY }
    this.hover(pos)
    const begin = (kind: NonNullable<typeof this.drag>['kind']) => {
      this.drag = { kind, pos, id: e.pointerId }
      g.overlay.canvas.setPointerCapture(e.pointerId)
    }
    if (e.button === 1 || e.altKey || (e.button === 2 && g.screen === 'test')) {
      begin(e.shiftKey || e.button === 2 ? 'orbit' : 'pan')
      return
    }
    if (g.screen === 'test') {
      if (g.mode === 'sandbox' && g.lab && e.shiftKey && g.sim) {
        const particle = g.sim.bridge.particles.find((p) => {
          const pixel = g.lens.project(p)
          return !p.fixed && Math.hypot(pixel.x - pos.x, pixel.y - pos.y) < 16
        })
        if (particle) {
          g.experiment = true
          g.sim.pull = { particle, target: g.lens.plane(pos.x, pos.y, particle.z) }
          begin('grab')
          return
        }
      }
      begin('orbit')
      return
    }
    if (g.screen === 'edit') {
      const w = g.workshop!
      if (w.section === 'terrain' && w.sampling && this.editorPoint) {
        if (!e.button) {
          w.floor = round(this.editorPoint.y, 0.5)
          w.brush = 'flatten'
        }
        w.sampling = false
        g.ui.render()
        return
      }
      if (w.section === 'terrain' && e.button === 0) {
        this.painting = structuredClone(w.value)
        this.painted = ''
        begin('paint')
        this.paint()
      } else if (['anchors', 'vehicles', 'scenery'].includes(w.section)) this.editAt(e.button === 2)
      else begin(e.button === 2 ? 'orbit' : 'pan')
      return
    }
    if (g.screen !== 'build') return
    const b = g.builder
    if (e.button === 2) {
      if (b.active || b.split) {
        b.clear()
        b.split = false
        g.penChanged()
      } else if (b.removing && b.apply(b.removing)) {
        g.changed()
        g.sound.cue('undo')
      } else if (b.removing?.removed.length) g.ui.notice(b.removing.error)
      return
    }
    if (b.sides) {
      if (b.hover?.split) {
        b.editSides(b.hover.id, b.sides.linked)
        g.penChanged()
      }
      return
    }
    if (b.split && b.hover?.split && e.shiftKey) {
      b.editSides(b.hover.id)
      g.penChanged()
      return
    }
    if (!b.start && !b.pasting && !b.hover && !b.split) {
      b.selection = []
      begin('box')
      return
    }
    const before = b.value
    const fail = b.select(e.shiftKey || this.keys.has('y'))
    if (fail) {
      g.sound.cue('error')
      g.ui.notice(fail)
      return
    }
    if (before !== b.value) {
      g.sound.cue(['main', 'cable'].includes(b.pen.mat) ? 'rope' : 'place')
      g.changed(false)
    } else {
      g.sound.cue('select')
      g.penChanged()
    }
  }
  private up = (e: PointerEvent) => {
    const g = this.game,
      d = this.drag
    if (!d) return
    if (g.overlay.canvas.hasPointerCapture(d.id)) g.overlay.canvas.releasePointerCapture(d.id)
    if (d.kind === 'box' && g.screen === 'build') {
      if (!g.builder.rect) {
        const risk = this.riskUnderPointer
        if (risk === undefined) g.ui.notice('Start at a joint or drag a selection box.')
        else {
          g.profileIndex = risk
          g.inspecting = true
          g.sound.cue('select')
        }
      }
      g.builder.rect = undefined
      g.penChanged()
    }
    if (d.kind === 'paint' && this.painting) {
      g.workshop!.save(this.painting)
      this.painting = undefined
      g.refreshEditor()
    }
    if (g.sim) g.sim.pull = undefined
    this.drag = undefined
    this.hover({ x: e.clientX, y: e.clientY })
  }
  private paint() {
    const p = this.editorPoint,
      g = this.game,
      w = g.workshop!
    if (!p || !this.painting || this.painted === p.x + ',' + p.z) return
    this.painted = p.x + ',' + p.z
    sculpt(this.painting, p, w.brush, w.radius, w.floor, w.power)
    g.world.paint(this.painting)
  }
  private editAt(remove: boolean) {
    const p = this.editorPoint,
      g = this.game,
      w = g.workshop!
    if (!p) return
    w.update((l) => {
      if (w.section === 'anchors') {
        setAnchors(l, p, w.mirror, remove)
        w.anchor = Math.max(
          0,
          l.anchors.findIndex((a) => dist(a, p) < 5),
        )
      } else if (w.section === 'vehicles') {
        const v = l.groups[w.vehicle]
        if (!v) return
        if (remove && v.points.length > 2) v.points.splice(w.waypoint, 1)
        else if (!remove) Object.assign(v.points[w.waypoint], p)
      } else {
        const index = l.decor.findIndex((obj) => dist(obj, p) < 4)
        if (remove) {
          if (index >= 0) l.decor.splice(index, 1)
          w.decor = -1
        } else if (index >= 0) w.decor = index
        else if (l.decor.length < 500) {
          l.decor.push({ ...p, kind: w.decorKind, size: w.decorSize, angle: w.decorAngle })
          w.decor = l.decor.length - 1
        }
      }
    })
    g.refreshEditor()
  }
  private code(e: KeyboardEvent) {
    return e.key.length === 1 ? e.key.toLowerCase() : e.key
  }
  private key = (e: KeyboardEvent) => {
    const g = this.game,
      code = this.code(e)
    if (g.graphicsLost) return
    if (g.modal === 'rebind') {
      e.preventDefault()
      if (['Shift', 'Alt', 'Control', 'Meta'].includes(code)) return
      if (code !== 'Escape') {
        const error = assignKey(g.settingsData.shortcuts, g.rebind, code)
        if (error) {
          g.ui.notice(error)
          return
        }
        g.library.save()
      }
      g.open('settings')
      const list = document.querySelector<HTMLDetailsElement>('#key-list')
      if (list) {
        list.open = true
        list.querySelector<HTMLButtonElement>('[data-action="rebind:' + g.rebind + '"]')?.focus()
      }
      return
    }
    if (code === 'Escape') {
      if (e.repeat) return
      e.preventDefault()
      if (g.modal) g.open()
      else if (g.screen === 'test') g.build()
      else if (g.screen === 'build') {
        if (g.builder.active || g.builder.split) {
          g.builder.split = false
          g.penChanged(true)
        } else if (g.inspecting) g.inspectProfile()
        else g.open('pause')
      } else if (g.screen === 'edit') g.levels('custom')
      else g.home()
      return
    }
    if (
      g.modal ||
      e.target instanceof HTMLInputElement ||
      e.target instanceof HTMLSelectElement ||
      e.target instanceof HTMLTextAreaElement
    )
      return
    if (!g.isPlaying && g.screen !== 'edit') return
    if (e.altKey || e.metaKey) return
    const bound = g.settingsData.shortcuts,
      b = g.builder
    if (b?.sides && (code === 'Tab' || (code === ' ' && e.target instanceof HTMLButtonElement))) return
    const hot = (name: ActionKey) => applies(name, g.screen) && bound[name] === code
    const movement = hot('up') || hot('down') || hot('left') || hot('right') || code.startsWith('Arrow')
    if (
      e.ctrlKey &&
      !movement &&
      !hot('wide') &&
      !hot('narrow') &&
      !['Control', 'z', 'y', 'c', 'v'].includes(code)
    )
      return
    if (!e.ctrlKey || !['z', 'y', 'c', 'v'].includes(code)) this.keys.add(code)
    if (movement) e.preventDefault()
    let action = ''
    if (e.ctrlKey && g.screen !== 'test' && ['z', 'y', 'c', 'v'].includes(code)) {
      if (code === 'z' || code === 'y') action = code === 'y' || e.shiftKey ? 'redo' : 'undo'
      else if (g.screen === 'build') action = code === 'c' ? 'copy' : 'paste'
    } else if (code === '?' || hot('help')) action = 'help'
    else if (hot('side')) action = e.shiftKey ? 'fit' : 'side'
    else if (hot('reset')) action = 'reset'
    else if (g.screen === 'test') {
      if (hot('test')) action = 'traffic'
      else if (hot('load')) action = g.load === 'off' ? 'live' : 'plain'
      else if (hot('pause') || (code === ' ' && !Object.keys(bound).some((k) => hot(k as ActionKey))))
        action = 'pause'
      else if (hot('step')) action = 'step'
      else if (hot('speed')) action = 'fast'
      else if (hot('slow')) action = 'slow'
      else if (hot('inside')) action = 'inside'
      else if (code === '1') action = 'fit'
      else if (/^[2-9]$/.test(code) && (!g.lab || +code < 8)) action = 'follow:' + (+code - 2)
      else if (g.lab) {
        if (hot('quake')) action = 'quake'
        else if (hot('driver')) action = 'driver'
        else if (hot('manual')) action = 'manual'
        else
          action =
            ({ '8': 'open-drive', '9': 'close-drive', '0': 'skip' } as Record<string, string>)[code] ?? ''
      }
    } else if (hot('undo')) action = e.shiftKey ? 'redo' : 'undo'
    else if (hot('redo')) action = 'redo'
    else if (g.screen === 'build') {
      if (/^[1-9]$/.test(code) && +code <= materials.length) action = 'mat:' + (+code - 1)
      else if (hot('test')) action = e.shiftKey ? 'quick' : 'test'
      else if (hot('narrow') || hot('wide')) {
        const sign = hot('narrow') ? -1 : 1
        if (e.ctrlKey) b.planes(b.z, b.pen.back + sign * 5)
        else if (e.shiftKey) b.lane(sign * 5)
        else b.planes(b.z + sign * 5, b.pen.back - sign * 5)
        b.advanced = true
        g.penChanged()
        e.preventDefault()
        return
      } else if (code === 'Delete' || code === 'Backspace') action = 'delete'
      else
        action =
          (
            [
              'detail',
              'fine',
              'tracks',
              'split',
              'mirror',
              'cross',
              'copy',
              'paste',
              'flip',
              'width',
              'thin',
              'road',
              'files',
            ] as const
          ).find(hot) ?? ''
    } else if (g.screen === 'edit') {
      action =
        ({ F2: 'section:vehicles', F3: 'section:scenery', F9: 'save-editor' } as Record<string, string>)[
          code
        ] ?? ''
    }
    if (action) {
      e.preventDefault()
      if (e.repeat && !['undo', 'redo', 'step'].includes(action)) return
      g.sound.start()
      g.ui.action(action)
    }
  }
  update(dt: number) {
    const g = this.game
    if (!g.isPlaying && g.screen !== 'edit') return
    const h = (k: string) => Number(this.keys.has(k))
    const keys = g.settingsData.shortcuts
    const dx = h(keys.right) - h(keys.left),
      dy = h(keys.up) - h(keys.down)
    const drive = g.sim?.driver
    if (drive) {
      drive.gas = dy
      drive.brake = h(keys.down) === 1
      drive.steering = dx
    }
    const orbit = !!h('Shift')
    const ox = h('ArrowRight') - h('ArrowLeft') + (orbit && !drive ? dx : 0)
    const oy = h('ArrowUp') - h('ArrowDown') + (orbit && !drive ? dy : 0)
    const scale = dt * (h('Control') ? 2 : 1)
    if (dx || dy || ox || oy || h(keys.closer) || h(keys.farther)) {
      if (ox || oy) g.lens.orbit(ox * scale, oy * scale)
      if (!orbit && !drive && (dx || dy)) g.lens.pan(-dx * scale * 520, dy * scale * 520)
      if (!h('Control') && (h(keys.closer) || h(keys.farther)))
        g.lens.zoom((h(keys.farther) - h(keys.closer)) * scale)
      this.refresh()
    }
  }
}
