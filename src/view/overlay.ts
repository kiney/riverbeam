import {
  byId,
  clamp,
  dist,
  point,
  properties,
  stoneWidth,
  vehicleSpecs,
  round,
  type Design,
  type Edge,
  type Joint,
  type Level,
  type Point,
} from '../core/model'
import { routeName } from '../core/levels'
import { deckLabel, departure, roadGuides, upperRoad } from '../core/alignment'
import { bankHeight, elevation } from '../core/terrain'
import type { Game } from '../game/game'
import { splitPreview } from '../game/diagnosis'
import { lineDistance } from '../game/blueprint'
import { trackLabel } from '../game/tracks'
import type { Link } from '../physics/network'
import type { Simulation } from '../physics/simulation'
import { channelFloor, type Pixel } from './camera'
import { money, metric } from '../ui/bits'
import { stressColor } from './bridge'
import { drawPassages } from './clearance'
import type { Conflict } from '../game/clearance'

const dark = '#102329',
  gold = '#ffb350',
  light = '#fff9df',
  aqua = '#77f3dc',
  red = '#ff6655'
const dot = (p: Pixel, r: number, c: CanvasRenderingContext2D) => {
  c.beginPath()
  c.arc(p.x, p.y, r, 0, Math.PI * 2)
}
const font = (size = 13) => '800 ' + size + 'px Manrope Variable, system-ui, sans-serif'
const hex = (n: number) => '#' + n.toString(16).padStart(6, '0')
const strain = (value: number) =>
  (Math.abs(value) * 100).toFixed(1) + '% ' + (value > 0 ? 'tension' : value < 0 ? 'compression' : 'idle')
const peakLabel = (link: Link) =>
  'Peak ' +
  strain(link.peak) +
  ' · ' +
  (link.peakTick / 50).toFixed(2) +
  ' s · ' +
  (link.peakPhase ? 'phase ' + link.peakPhase : 'self-weight')

export class Overlay {
  canvas = document.querySelector<HTMLCanvasElement>('#overlay')!
  ctx = this.canvas.getContext('2d')!
  time = 0
  hovered?: Link
  private visible = false
  constructor(public game: Game) {}
  get lens() {
    return this.game.lens
  }
  resize() {
    const dpr = Math.min(devicePixelRatio, 2)
    this.canvas.width = innerWidth * dpr
    this.canvas.height = innerHeight * dpr
    this.canvas.style.width = innerWidth + 'px'
    this.canvas.style.height = innerHeight + 'px'
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  }
  render(time: number) {
    const game = this.game,
      ctx = this.ctx
    if (!game.isPlaying && game.screen !== 'edit') {
      if (this.visible) ctx.clearRect(0, 0, innerWidth, innerHeight)
      this.visible = false
      return
    }
    this.visible = true
    this.time = game.settingsData.motion ? time : 0
    ctx.clearRect(0, 0, innerWidth, innerHeight)
    ctx.lineJoin = 'round'
    ctx.lineCap = 'round'
    if (game.screen === 'edit') this.editor(game.level)
    else if (game.sim) this.test(game.sim)
    else this.plan()
  }
  private line(a: Pixel, b: Pixel, c: string, w = 1, dash: number[] = []) {
    const ctx = this.ctx
    ctx.strokeStyle = c
    ctx.lineWidth = w
    if (dash.length) ctx.setLineDash(dash)
    ctx.beginPath()
    ctx.moveTo(a.x, a.y)
    ctx.lineTo(b.x, b.y)
    ctx.stroke()
    if (dash.length) ctx.setLineDash([])
  }
  private label(p: Pixel, text: string, c = light, x = 0, y = 0, box = dark, size = 13) {
    const ctx = this.ctx
    ctx.save()
    ctx.font = font(size)
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    const w = ctx.measureText(text).width + 18,
      h = size + 13
    const px = clamp(p.x + x, w * 0.5 + 7, innerWidth - w * 0.5 - 7),
      py = clamp(p.y + y, h / 2 + 6, innerHeight - h * 0.5 - 6)
    ctx.fillStyle = box
    ctx.beginPath()
    ctx.roundRect(px - w * 0.5, py - h * 0.5, w, h, 7)
    ctx.fill()
    ctx.fillStyle = c
    ctx.fillText(text, px, py + 0.5)
    ctx.restore()
  }
  private ring(p: Pixel, c: string, r = 15) {
    const ctx = this.ctx
    dot(p, r, ctx)
    ctx.strokeStyle = c
    ctx.lineWidth = 2.3
    ctx.stroke()
    ctx.save()
    ctx.globalAlpha = 0.35
    dot(p, r + ((this.time / 70) % 11), ctx)
    ctx.lineWidth = 3.5
    ctx.stroke()
    ctx.restore()
  }
  private arrow(a: Pixel, b: Pixel, color: string, w = 2) {
    this.line(a, b, color, w)
    const theta = Math.atan2(b.y - a.y, b.x - a.x)
    for (const dir of [-1, 1])
      this.line(
        b,
        { x: b.x - 9 * Math.cos(theta + dir * 0.53), y: b.y - 9 * Math.sin(theta + dir * 0.53) },
        color,
        w,
      )
  }
  private drawGrid(z: number, step: number, back = false) {
    const ctx = this.ctx,
      l = this.lens
    const h = l.view.height,
      w = l.aspect * h
    const center = l.view.focus
    const stride = step * Math.max(1, Math.ceil(13 / l.scale / step))
    const maxX = Math.min(150 * stride, w * 0.75 + 20),
      maxY = Math.min(90 * stride, h * 0.8 + 20)
    const strong = this.game.settingsData.contrast
    const tint = back ? '#fbaf73' : strong ? '#ffffff' : '#e0f6ff'
    ctx.save()
    ctx.fillStyle = tint
    for (let i = round(center.x - maxX, stride); i < center.x + maxX; i += stride) {
      for (let j = round(center.y - maxY, stride); j < center.y + maxY; j += stride) {
        const p = l.project(point(i, j, z))
        if (!p.visible || p.x < 0 || p.y < 0 || p.x > innerWidth || p.y > innerHeight) continue
        const large = i % 10 === 0 && j % 10 === 0
        ctx.globalAlpha = (large ? 0.72 : 0.48) * (back ? 0.6 : 1) * (strong ? 1.35 : 1)
        const r = (large ? 1.8 : 1.28) * (strong ? 1.45 : 1)
        dot(p, r, ctx)
        ctx.fill()
      }
    }
    ctx.restore()
  }
  private edges(d: Design, list: Edge[], color = '', outline = false) {
    const { builder: b } = this.game,
      ctx = this.ctx,
      l = this.lens
    const map = byId(d.nodes)
    for (const e of list) {
      const a = map.get(e.a)!,
        p = map.get(e.b)!
      const z = l.side && b.track === 'back' ? b.pen.back : b.z
      const front = a.z === z && p.z === z
      if (!front && !color && l.side) continue
      const u = l.project(a),
        v = l.project(p)
      if (!u.visible || !v.visible) continue
      const stone = e.mat === 'stone'
      const w = clamp(
        l.scale * (stone ? stoneWidth : e.deck ? 0.82 : e.thin ? 0.35 : e.mat === 'cable' ? 0.28 : 0.65),
        e.deck ? 7 : e.thin ? 2.3 : 4,
        e.deck || stone ? 16 : 10,
      )
      ctx.save()
      if (!front && !(color && b.sides)) ctx.globalAlpha = color ? 0.56 : 0.19
      const role = b.repairView && e.origin
      const shade =
        color ||
        (role && (role === 'protected' ? gold : role === 'salvage' ? aqua : '#abbfc9')) ||
        (e.mat === 'cable' || e.mat === 'main'
          ? '#adddea'
          : e.mat === 'iron'
            ? '#f49346'
            : hex(properties[e.mat].color))
      if (outline) this.line(u, v, dark, w + 3)
      this.line(u, v, shade, w)
      if (stone && !color) {
        const dx = v.x - u.x,
          dy = v.y - u.y
        const len = Math.hypot(dx, dy)
        const count = Math.round(len / Math.max(8, l.scale * 1.45))
        ctx.translate(u.x, u.y)
        ctx.rotate(Math.atan2(dy, dx))
        ctx.fillStyle = '#72583899'
        for (let i = 1; i < count; i++) ctx.fillRect((i * len) / count, -w / 2, 1.2, w)
        ctx.fillStyle = '#fff6db99'
        ctx.fillRect(0, -w / 2, len, 1.5)
      }
      if (e.deck) {
        this.line(u, v, dark, w * 0.57)
        this.line(u, v, color || light, 1.3, [7, 7])
      } else if (!color && role === 'salvage') {
        this.line(u, v, dark, 1.4, [4, 6])
      }
      ctx.restore()
    }
  }
  private node(n: Joint, highlight = false, ghost = false) {
    const ctx = this.ctx,
      l = this.lens,
      p = l.project(n)
    if (!p.visible) return
    const fixed = n.fixed,
      split = n.split,
      r = fixed ? 9 : split ? 7 : clamp(l.scale * 0.47, 5.1, 7)
    ctx.save()
    ctx.translate(p.x, p.y)
    if (ghost) ctx.globalAlpha = 0.49
    if (split) ctx.rotate(Math.PI / 4)
    ctx.fillStyle = highlight ? aqua : split ? '#eb80db' : fixed ? gold : light
    ctx.strokeStyle = dark
    ctx.lineWidth = 2.5
    if (fixed || split) {
      ctx.beginPath()
      ctx.roundRect(-r, -r, r * 2, r * 2, 2.4)
    } else dot({ x: 0, y: 0 }, r, ctx)
    ctx.fill()
    ctx.stroke()
    dot({ x: 0, y: 0 }, r * 0.38, ctx)
    ctx.fillStyle = dark
    ctx.fill()
    ctx.restore()
    if (highlight) this.ring(p, aqua, r + 5)
  }
  private risks(d: Design, hits: Conflict[], preview = false) {
    const g = this.game
    const selected = !preview && g.inspecting ? hits[g.profileIndex] : undefined
    const strike = !preview && !g.builder.active && !g.inspecting ? g.strike : undefined
    if (!hits.length && !strike) return
    const map = byId(d.nodes),
      ctx = this.ctx
    const project = (v: Point) => this.lens.project(v)
    const highlight = (edge: Edge, at: Point, label = '') => {
      const a = project(map.get(edge.a)!),
        b = project(map.get(edge.b)!),
        p = project(at)
      if (!a.visible || !b.visible || !p.visible) return
      if (label) {
        this.line(a, b, '#37131ccf', 7)
        this.line(a, b, '#ff7461', 4)
        this.ring(p, light, 10)
        if (p.x > 0 && p.x < innerWidth && p.y > 60 && p.y < innerHeight - 110)
          this.label(p, label, light, 0, p.y < 165 ? 32 : -32, '#903828', 12)
      } else {
        this.line(a, b, '#361317bb', 4, [5, 7])
        this.line(a, b, '#ff7762', 2.2, [5, 7])
      }
      ctx.save()
      ctx.translate(p.x, p.y)
      ctx.rotate(Math.PI / 4)
      const r = label || preview ? 5.5 : 4
      ctx.fillStyle = '#ff755f'
      ctx.strokeStyle = '#481914'
      ctx.lineWidth = 2
      ctx.fillRect(-r, -r, r * 2, r * 2)
      ctx.strokeRect(-r, -r, r * 2, r * 2)
      ctx.restore()
    }
    ctx.save()
    if (selected || strike) ctx.globalAlpha = 0.58
    for (const hit of hits) {
      if (hit === selected || hit.edge.id === strike?.edge) continue
      highlight(hit.edge, hit.at)
    }
    ctx.restore()
    if (selected)
      highlight(
        selected.edge,
        selected.at,
        trackLabel(selected.path.origin.z, g.builder.middle) +
          'Risk ' +
          (g.profileIndex + 1) +
          ' · ' +
          vehicleSpecs[selected.vehicle].name,
      )
    if (strike) {
      const edge = d.edges.find((e) => e.id === strike.edge)
      if (edge)
        highlight(
          edge,
          strike.point,
          trackLabel(strike.point.z, g.builder.middle) +
            vehicleSpecs[strike.vehicle].name +
            ' hit · ' +
            (strike.tick / 50).toFixed(2) +
            ' s',
        )
    }
  }
  private shipGuide(x: number) {
    const { level, builder } = this.game
    const { ctx, lens } = this
    const half = vehicleSpecs.ship.width / 2
    const top = level.water + 9,
      bottom = channelFloor(level)
    const section = (z: number) => [
      lens.project(point(x - half, top, z)),
      lens.project(point(x + half, top, z)),
      lens.project(point(x + half, bottom, z)),
      lens.project(point(x - half, bottom, z)),
    ]
    // Both build planes coincide in side view. In perspective the channel
    // spans the full width of the deck, even when the design is empty.
    const { front, back, both, mirror } = builder.pen
    const sections = [section(front)]
    if (!lens.side && mirror) sections.push(section(both ? back - 10 : back))
    const visible = sections.filter((corners) => corners.every((p) => p.visible))
    if (!visible.length) return
    ctx.save()
    ctx.setLineDash([6, 6])
    ctx.strokeStyle = '#89e2faab'
    ctx.lineWidth = 1.5
    ctx.fillStyle = '#57caf323'
    for (const corners of visible) {
      ctx.beginPath()
      for (const p of corners) ctx.lineTo(p.x, p.y)
      ctx.closePath()
      ctx.fill()
      ctx.stroke()
    }
    if (visible.length === 2) {
      ctx.beginPath()
      visible[0].forEach((p, i) => {
        ctx.moveTo(p.x, p.y)
        ctx.lineTo(visible[1][i].x, visible[1][i].y)
      })
      ctx.stroke()
    }
    ctx.restore()
    const [a, b, c] = visible.reduce((u, v) => (u[0].y + u[1].y < v[0].y + v[1].y ? u : v))
    // On a fixed high crossing the deck runs just above the outline.
    const underRoad = roadGuides(level).some(({ a, b }) => a.x <= x && x <= b.x && Math.min(a.y, b.y) > top)
    const offset = underRoad ? (c.y - b.y) / 2 : -16
    this.label({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, 'Ship clearance', '#a4e5fd', 0, offset)
  }
  private stops(l: Level, z: number) {
    const project = (p: Point) => this.lens.project({ ...p, z })
    const stops = l.groups.flatMap((g) => g.points.filter((p) => p.event))
    const marked = new Set<number>()
    for (const p of stops) {
      if (marked.has(p.x)) continue
      marked.add(p.x)
      const a = project(p)
      if (!a.visible || a.x < 0 || a.x > innerWidth) continue
      if (p.event?.type === 'quake') {
        this.line(a, { x: a.x, y: a.y - 40 }, gold, 1.8, [4, 4])
        this.label(a, 'Quake', gold, 0, -52, dark, 12)
        continue
      }
      const b = project(departure(p))
      if (!b.visible) continue
      const both = stops.some((q) => q.x === p.x && q.y !== p.y)
      for (const v of [a, b]) this.line({ x: v.x - 13, y: v.y }, { x: v.x + 13, y: v.y }, gold, 2.4)
      this.arrow(a, b, gold, 2.6)
      if (both) this.arrow(b, a, gold, 2.6)
      this.label(
        a.y > b.y ? a : b,
        'Lift · ' + metric(Math.abs(p.y - departure(p).y)),
        gold,
        0,
        24,
        dark,
        12,
      )
    }
  }
  private plan() {
    const { builder: b, level: l } = this.game
    const ctx = this.ctx,
      lens = this.lens,
      project = (p: Point) => lens.project(p),
      d = b.value
    const gradient = ctx.createLinearGradient(0, 0, 0, innerHeight)
    gradient.addColorStop(0, 'rgba(8,27,42,.35)')
    gradient.addColorStop(0.48, this.game.settingsData.contrast ? 'rgba(4,17,30,.76)' : 'rgba(9,30,44,.48)')
    gradient.addColorStop(1, 'rgba(7,22,32,.65)')
    ctx.fillStyle = gradient
    ctx.fillRect(0, 0, innerWidth, innerHeight)
    if (lens.side) {
      const water = project(point(0, l.water, b.z)).y
      if (water < innerHeight) {
        const blue = ctx.createLinearGradient(0, water, 0, innerHeight)
        blue.addColorStop(0, 'rgba(49,168,190,.47)')
        blue.addColorStop(1, 'rgba(9,53,81,.83)')
        ctx.fillStyle = blue
        ctx.fillRect(0, water, innerWidth, innerHeight - water)
        ctx.beginPath()
        ctx.strokeStyle = '#7eddea'
        ctx.lineWidth = 1.5
        for (let x = 0; x <= innerWidth; x += 4)
          ctx.lineTo(x, water + Math.sin(x * 0.063 + this.time * 0.002) * 1.6)
        ctx.stroke()
      }
    }
    if (b.grid) {
      if (b.backGrid && b.pen.mirror) {
        this.drawGrid(b.pen.back, b.gridSize, true)
        if (b.pen.both) this.drawGrid(b.pen.back - 10, b.gridSize, true)
      }
      this.drawGrid(b.z, b.gridSize)
    }
    const guide = this.game.showProfile ? this.game.plan : undefined
    const risks = guide && this.game.conflicts
    if (guide) {
      const i = this.game.profileIndex
      drawPassages(
        ctx,
        lens,
        guide.paths,
        this.game.inspecting ? (risks?.[i]?.path ?? guide.paths[i]) : undefined,
      )
    }
    if (l.anchors.some((n) => n.y < l.water))
      this.line(project(point(0, l.water, b.z)), project(point(l.span, l.water, b.z)), '#72d3ed', 2, [9, 8])
    const left = project(point(0, bankHeight(l, 0), b.z)),
      right = project(point(l.span, bankHeight(l, l.span), b.z))
    const lines = new Set<string>()
    for (const { a, b: end } of roadGuides(l)) {
      const id = [a.x, a.y, end.x, end.y].join(',')
      if (lines.has(id)) continue
      lines.add(id)
      this.line(project({ ...a, z: b.z }), project({ ...end, z: b.z }), '#fff6dcc7', 1.8, [5, 8])
    }
    this.stops(l, b.z)
    if (lens.side && l.groups[0] && left.x > 115 && right.x < innerWidth - 108) {
      const upper = upperRoad(l)
      if (upper) {
        for (const route of [upper.high, upper.low]) {
          const y = route.points[0].y
          const rightward = route.heading === 0
          const p = project(point(rightward ? 0 : l.span, y, b.z))
          const name = deckLabel(upper, y)
          this.label(p, rightward ? name + ' →' : '← ' + name, light, rightward ? -52 : 52, -49)
          this.flag({ x: rightward ? right.x + 32 : left.x - 50, y: p.y })
        }
      } else {
        const route =
          b.track && b.track !== 'both' ? l.groups.find((g) => g.points[0]?.z === b.z - 5) : l.groups[0]
        const rightward = (route ?? l.groups[0]).heading === 0
        const p = rightward ? left : right,
          dir = rightward ? 1 : -1
        this.arrow({ x: p.x - 78 * dir, y: p.y - 20 }, { x: p.x - 32 * dir, y: p.y - 20 }, light, 2.5)
        const g = rightward ? right : left
        if (b.track === 'both')
          this.arrow({ x: g.x + 78 * dir, y: g.y - 20 }, { x: g.x + 32 * dir, y: g.y - 20 }, light, 2.5)
        else this.flag({ x: g.x + 36 * dir, y: g.y })
      }
    }
    if (lens.side && right.x - left.x > 95 && left.x > -10 && right.x < innerWidth + 10) {
      const base = Math.max(left.y, right.y)
      const limit = innerHeight - (innerHeight <= 740 ? 148 : 164)
      const low = d.nodes.reduce((v, n) => Math.min(v, n.y), l.original ? channelFloor(l) : 0)
      const y = Math.min(
        limit,
        Math.max(base + Math.min(89, innerHeight * 0.118), project(point(0, low, b.z)).y + 26),
      )
      if (y > base + 42) {
        const middle = (left.x + right.x) / 2
        const obstructed = d.nodes.some((n) => {
          const p = project(n)
          return Math.abs(p.x - middle) < 40 && p.y >= y - 24
        })
        ctx.save()
        ctx.globalAlpha = 0.85
        this.line({ x: left.x, y }, { x: right.x, y }, '#f0fbffb0', 1)
        for (const p of [left, right])
          this.line({ x: p.x, y: y - 6 }, { x: p.x, y: y + 6 }, '#f0fbffb0', 1.5)
        this.label({ x: middle + (obstructed ? 68 : 0), y }, l.span + ' m', light, 0, 0, '#1a333d', 12)
        ctx.restore()
      }
    }
    for (const ship of l.groups)
      if (ship.type === 'ship' && ship.points.length) this.shipGuide(ship.points[0].x)
    if (!lens.side || (b.pen.mirror && b.backGrid)) {
      for (const n of d.nodes) if (n.z !== b.z) this.node(n, false, true)
    }
    const removed = b.removing?.removed ?? []
    if (b.track && lens.side) {
      const map = byId(d.nodes)
      const far = b.track === 'back' ? b.middle! + 10 : b.middle! - 10
      for (const edge of d.edges) {
        const a = map.get(edge.a)!,
          c = map.get(edge.b)!
        if (a.z === far && c.z === far)
          this.line(
            project(a),
            project(c),
            b.repairView && edge.origin === 'protected' ? '#ffb951a8' : '#bbd8e69e',
            edge.deck ? 4 : 2,
            [5, 6],
          )
      }
    }
    this.edges(d, d.edges, '', true)
    const damage = this.game.damage
    if (damage && !this.game.strike && !b.active && !b.split && !removed.length) {
      const map = byId(d.nodes)
      const [edge] = damage.edges
      const a = map.get(edge.a)!,
        c = map.get(edge.b)!
      const middle = project(point((a.x + c.x) / 2, (a.y + c.y) / 2, (a.z + c.z) / 2))
      for (const e of damage.edges) {
        this.line(project(map.get(e.a)!), project(map.get(e.b)!), red, 4, [6, 6])
      }
      this.ring(middle, red, 11)
      if (
        !this.game.lesson &&
        middle.visible &&
        middle.x > 0 &&
        middle.x < innerWidth &&
        middle.y > 65 &&
        middle.y < innerHeight - 115
      ) {
        const label = damage.part + ' · ' + damage.load
        this.label(middle, label, light, 0, middle.y < 145 ? 36 : -36, '#903828', 12)
      }
    }
    if (risks) this.risks(d, risks)
    if (removed.length) this.edges(d, removed, b.removing?.ok ? red : gold)
    const preview = b.preview
    const wings = b.sides ?? (b.hover && b.split && preview?.ok ? splitPreview(d, b.hover) : undefined)
    if (wings) {
      this.edges(d, wings.left, aqua, true)
      this.edges(d, wings.right, gold, true)
    }
    if (b.sides?.highlight !== undefined) {
      const map = byId(d.nodes)
      for (const { edge, joint } of b.sides.members[b.sides.highlight].ends) {
        const from = project(joint)
        const to = project(map.get(edge.a === joint.id ? edge.b : edge.a)!)
        if (!from.visible || !to.visible) continue
        this.line(from, to, dark, 5, [8, 6])
        this.line(from, to, light, 3, [8, 6])
        this.ring(to, light, 12)
      }
    }
    const planned =
      guide && preview?.ok && preview.added.length ? guide.inspect(preview.draft, preview.added) : undefined
    if (preview?.added.length) {
      this.edges(preview.draft, preview.added, preview.ok ? aqua : red)
      if (planned?.length) this.risks(preview.draft, planned, true)
      for (const n of preview.draft.nodes) if (n.id >= d.next && n.z === b.z) this.node(n)
    }
    if (b.start && b.start.z !== b.z) this.node(b.start, true)
    if (b.start && b.snap) {
      const a = project(b.start),
        end = project(b.snap)
      if (!preview?.added.length || !preview.ok)
        this.line(a, end, preview && !preview.ok ? red : aqua, 3, [8, 5])
      if (b.curveEnd) {
        this.line(project(b.curveEnd), end, light, 1.7, [4, 5])
        this.line(a, end, light, 1.7, [4, 5])
      }
      if (b.hover !== b.start && !b.curveEnd) this.ring(end, preview && !preview.ok ? red : aqua, 6)
    }
    for (const n of d.nodes)
      if (n.z === b.z)
        this.node(
          n,
          b.start === n || b.hover === n || b.selection.includes(n.id),
          b.track === 'back' &&
            lens.side &&
            !n.fixed &&
            !d.nodes.some((p) => p.z === b.pen.back && p.x === n.x && p.y === n.y),
        )
    if (b.sides) {
      for (const n of d.nodes) if (n.split && n.z !== b.z) this.node(n, b.hover === n)
      for (const joint of b.sides.joints) {
        const p = project(joint)
        if (!p.visible) continue
        this.node(joint)
        dot(p, 14, ctx)
        ctx.strokeStyle = dark
        ctx.lineWidth = 6
        ctx.stroke()
        for (const [angle, color] of [
          [Math.PI, aqua],
          [0, gold],
        ] as const) {
          ctx.beginPath()
          ctx.arc(p.x, p.y, 14, angle - 1.33, angle + 1.33)
          ctx.strokeStyle = color
          ctx.lineWidth = 3
          ctx.stroke()
        }
      }
    }
    const target = this.game.lesson?.target
    if (target) {
      const p = project(target)
      if (b.start && b.start.z === target.z && dist(b.start, target) < 23 && b.start !== b.hover)
        this.line(project(b.start), p, '#ffde93', 2, [5, 7])
      this.ring(p, gold, 16)
      const y = p.y - 33 + Math.sin(this.time / 240) * 3
      this.arrow({ x: p.x, y: y - 10 }, { x: p.x, y }, gold, 3)
    }
    if (b.cursor && b.rect) {
      const { x, y } = b.rect
      ctx.strokeStyle = aqua
      ctx.lineWidth = 1.6
      ctx.fillStyle = '#4ceac521'
      ctx.fillRect(x, y, b.cursor.x - x, b.cursor.y - y)
      ctx.strokeRect(x, y, b.cursor.x - x, b.cursor.y - y)
    } else if (b.cursor && b.snap) {
      const mouse = b.cursor
      const dx = mouse.x > innerWidth - 235 ? -124 : 124
      if (b.start || b.pasting) {
        const len = b.start ? metric(dist(b.start, b.curveEnd ?? b.snap)) : 'Paste'
        const text = preview?.ok
          ? len +
            (preview.price >= 0 ? '    +' : '    −') +
            money(Math.abs(preview.price)) +
            '    ' +
            preview.added.length +
            (preview.added.length === 1 ? ' part' : ' parts')
          : (preview?.error ?? 'Pick the far anchor')
        if (!b.start || b.hover !== b.start || b.curveEnd)
          this.label(mouse, text, preview && !preview.ok ? '#ffb19a' : aqua, dx, 34, '#0d222cee')
        if (preview?.ok && !b.rules.freeBudget)
          this.label(mouse, money(l.budget - preview.cost) + ' left', light, dx, 60, '#0d222cdb', 12)
        if (planned?.length)
          this.label(
            mouse,
            vehicleSpecs[planned[0].vehicle].name +
              ' · ' +
              planned.length +
              (planned.length === 1 ? ' new risk' : ' new risks'),
            light,
            dx,
            -30,
            '#903828',
            12,
          )
      } else if (b.hover && b.split) {
        this.label(
          mouse,
          preview?.error || (b.hover.split ? 'Join permanently' : 'Mark split'),
          wings ? light : red,
          dx,
          30,
        )
        if (wings) {
          this.label(mouse, 'Left · ' + wings.left.length, aqua, dx - 37, 58, dark, 12)
          this.label(mouse, 'Right · ' + wings.right.length, gold, dx + 37, 58, dark, 12)
          if (b.hover.split) this.label(mouse, 'Shift-click · Assign sides', light, dx, 86, dark, 12)
        }
      } else if (this.game.controls.riskUnderPointer !== undefined)
        this.label(mouse, 'Click to inspect clearance', light, dx, 30, '#903828', 12)
      else if (removed.length && !b.selection.length) {
        const salvage = removed.filter((e) => e.origin === 'salvage')
        const text =
          b.removing!.error ||
          (salvage.length
            ? 'Right-click to recover · +' + salvage.length + ' ' + properties[salvage[0].mat].name
            : removed.some((e) => e.origin) && !b.removing!.price
              ? 'Remove original · no refund'
              : 'Right-click to remove · ' + money(-b.removing!.price))
        this.label(mouse, text, !b.removing!.ok ? gold : salvage.length ? aqua : '#ffb4a1', dx, 30)
      }
    }
  }
  private flag(p: Pixel) {
    const ctx = this.ctx
    this.line(p, { x: p.x, y: p.y - 36 }, light, 2)
    for (let i = 0; i < 4; i++)
      for (let j = 0; j < 3; j++) {
        ctx.fillStyle = (i + j) % 2 ? dark : light
        ctx.fillRect(p.x + 5 * i, p.y - 36 + j * 5, 5, 5)
      }
  }
  private test(sim: Simulation) {
    const { controls, load } = this.game,
      l = this.lens
    const mouse = controls.pointer,
      project = (p: Point) => l.project(p)
    this.hovered = undefined
    let best = 11
    for (const link of sim.bridge.links) {
      if (!link.edge || link.broken) continue
      const a = project(link.a),
        b = project(link.b)
      if (!a.visible || !b.visible) continue
      if (mouse) {
        const d = lineDistance(mouse, a, b)
        if (d < best) {
          best = d
          this.hovered = link
        }
      }
      const s = load === 'live' ? link.stress : link.peak
      if (load !== 'off') {
        if (s > 0) this.line(a, b, '#112e3c', 3)
        this.line(a, b, '#' + stressColor(s).getHexString(), 3, s > 0 ? [10, 3] : [])
      }
    }
    const peak = sim.bridge.peakLink
    if (this.hovered && mouse) {
      const { a, b, stress } = this.hovered
      this.line(project(a), project(b), light, 3)
      this.label(mouse, strain(stress), light, 0, -36)
      this.label(mouse, peakLabel(this.hovered), aqua, 0, -64)
      if (this.hovered.kind === 'hydraulic') {
        const link = this.hovered
        const actual = Math.abs(link.rest - link.length0)
        const left = Math.max(0, link.length0 / 2 - actual)
        this.label(
          mouse,
          (link.push ? 'Push' : 'Pull') +
            ' · ' +
            metric(link.rest) +
            ' · ' +
            metric(sim.current?.type === 'close' || sim.manualDrive === 'close' ? actual : left) +
            ' travel left',
          gold,
          0,
          30,
        )
      }
    } else if (load === 'peak' && peak && !sim.firstBreak && l.follow < 0) {
      // Some peaks are carried by an internal deck diagonal. Show its
      // actual endpoints even though the road is sold as one panel.
      const a = project(peak.a),
        b = project(peak.b)
      const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }
      if (a.visible && b.visible && mid.x > 0 && mid.x < innerWidth && mid.y > 0 && mid.y < innerHeight) {
        const dy = mid.y < 148 ? 40 : -40
        this.line(a, b, dark, 6)
        this.line(a, b, gold, 3, peak.peak > 0 ? [10, 3] : [])
        this.line(mid, { x: mid.x, y: mid.y + dy }, dark, 2)
        this.ring(mid, gold, 8)
        this.label(mid, peakLabel(peak), light, 0, dy)
      }
    }
    if (sim.firstBreak?.point) {
      const p = project(sim.firstBreak.point)
      this.ring(p, red, 13)
      this.label(
        p,
        'First crack · ' + (sim.firstBreak.tick / 50).toFixed(2) + ' s',
        '#fff2dd',
        0,
        -39,
        '#9b372b',
      )
    }
    if (sim.collision) {
      const { tick, hull, point, segment, vehicle } = sim.collision
      const p = project(point)
      if (p.visible && (sim.tick - tick <= 100 || this.game.clock.paused || load === 'peak')) {
        const corners = hull.map(project)
        // The hull corners are binary indices. Each one-bit change
        // crosses a single edge of the box frozen at impact.
        for (let i = 0; i < 8; i++) {
          for (const axis of [1, 2, 4]) {
            if (i & axis) continue
            const a = corners[i],
              b = corners[i | axis]
            if (a.visible && b.visible) this.line(a, b, '#ffb350bf', 1.8, [7, 5])
          }
        }
        this.line(project(segment[0]), project(segment[1]), red, 4)
        this.ring(p, gold, 10)
      }
      if (p.visible) {
        // Keep the roof and cab visible in a replay. Use the other side
        // of the marker if the first crack already has a label here.
        const crack = sim.firstBreak?.point && project(sim.firstBreak.point)
        const crowded = crack && Math.abs(crack.x - p.x) < 180 && Math.abs(crack.y - p.y) < 45
        this.label(
          p,
          (vehicle ? vehicleSpecs[vehicle].name : 'Hull') + ' impact · ' + (tick / 50).toFixed(2) + ' s',
          light,
          0,
          vehicle && p.y > 152 && !crowded ? -36 : 34,
          '#ac3a2a',
        )
      }
    }
    if (sim.current?.type === 'close' || sim.lift?.convoy.lift?.drive === 'close')
      for (const s of sim.bridge.splits) {
        const a = project(s.left),
          b = project(s.right)
        this.line(a, b, gold, 2, [4, 4])
        this.label(a, Math.round(s.distance * 100) + ' cm', gold, 0, -22)
      }
    let left = 0,
      right = 0
    for (const c of sim.traffic)
      if (!c.finished) {
        const target = c.targets[c.index],
          event = c.group.points[c.index].event
        const p = project(target)
        if (event?.type === 'lift') {
          const end = project(point(target.x, event.to, target.z))
          if (end.visible && l.follow < 0) {
            this.line({ x: end.x - 19, y: end.y }, { x: end.x + 19, y: end.y }, gold, 2.5, [6, 4])
            if (!c.parked && p.visible) this.arrow(p, end, gold, 2)
          }
        } else if (p.visible && event?.type === 'quake') this.label(p, 'Quake', gold, 0, -45)
        else if (p.visible) this.flag(p)
        const lead = project(c.lead.center)
        const hidden =
          !lead.visible || lead.x < 5 || lead.x > innerWidth - 5 || lead.y < 0 || lead.y > innerHeight
        if (hidden && l.follow < 0 && !sim.stalled) {
          const x = lead.visible ? lead.x : innerWidth - lead.x
          const atLeft = x < innerWidth / 2
          const index = atLeft ? left++ : right++
          if (index >= 4) continue
          const label = routeName(c.group)
          const above = lead.visible && lead.y < 0,
            below = lead.visible && lead.y > innerHeight
          const name = above ? '↑ ' + label : below ? '↓ ' + label : atLeft ? '← ' + label : label + ' →'
          this.label(
            { x: atLeft ? 79 : innerWidth - 147, y: innerHeight * 0.49 + index * 30 },
            name,
            light,
            0,
            0,
            '#112934e8',
            13,
          )
        }
        if (sim.stalled && !c.parked)
          this.label(
            project(c.lead.center),
            'Goal ' + metric(c.remaining) + ' · ' + c.lead.contacts + ' wheel contacts',
            gold,
            0,
            -50,
          )
      }
  }
  private editor(l: Level) {
    const ctx = this.ctx,
      w = this.game.workshop!,
      lens = this.lens
    const project = (p: Point) => lens.project(p)
    ctx.fillStyle = '#10253030'
    ctx.fillRect(0, 0, innerWidth, innerHeight)
    if (w.section === 'anchors') this.drawGrid(w.mirrorZ, 5)
    for (const [i, p] of l.anchors.entries())
      this.node({ ...p, fixed: true, id: i }, w.section === 'anchors' && i === w.anchor)
    if (w.section !== 'terrain' && w.section !== 'scenery') {
      for (const [i, g] of l.groups.entries()) {
        const active = w.vehicle === i
        const color = active ? aqua : light
        for (let j = 1; j < g.points.length; j++) {
          const previous = g.points[j - 1]
          if (previous.event?.type === 'lift')
            this.arrow(project(previous), project(departure(previous)), gold, 3)
          this.arrow(project(departure(previous)), project(g.points[j]), color, active ? 2.5 : 1.5)
        }
        g.points.forEach((v, j) => {
          const p = project(v)
          if (!p.visible || p.x < 0 || p.x > innerWidth || p.y < 0 || p.y > innerHeight) return
          dot(p, 6, ctx)
          ctx.fillStyle = color
          ctx.fill()
          if (w.section === 'vehicles' && active && j === w.waypoint) this.ring(p, gold, 11)
          if (!j || w.section === 'vehicles')
            this.label(
              p,
              j
                ? 'P' + j + (v.event?.type === 'lift' ? ' · Lift' : v.event ? ' · Quake' : '')
                : propertiesLabel(g.type, i),
              color,
              0,
              -27,
            )
        })
      }
    }
    const p = this.game.controls.editorPoint
    if (p) {
      const q = project(p)
      if (w.section === 'terrain') {
        const r = w.radius
        let last
        for (let i = 0; i <= 36; i++) {
          const x = p.x + r * Math.sin((i * Math.PI) / 18),
            z = p.z + r * Math.cos((i * Math.PI) / 18)
          const b = project(point(x, elevation(l, x, z) + 0.1, z))
          if (last) this.line(last, b, aqua, 2)
          last = b
        }
      } else this.ring(q, aqua, 9)
      this.label(q, [p.x, p.y, p.z].map((a) => round(a, 0.1).toFixed(1)).join('  ·  '), light, 0, 33)
    }
    if (w.section === 'scenery')
      for (const [i, obj] of l.decor.entries()) if (i === w.decor) this.ring(project(obj), gold)
  }
}
function propertiesLabel(name: string, i: number) {
  return i + 1 + ' · ' + name.toUpperCase()
}
