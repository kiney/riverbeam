import type { Passage } from '../game/clearance'
import type { Lens, Pixel } from './camera'

// Use the same projected overlay as the grid and editable joints so the
// clearance guide remains readable through the truss, including rear lanes.
export function drawPassages(
  ctx: CanvasRenderingContext2D,
  lens: Lens,
  paths: Passage[],
  selected?: Passage,
) {
  const polygon = (points: Pixel[]) => {
    ctx.beginPath()
    for (const p of points) ctx.lineTo(p.x, p.y)
    ctx.closePath()
  }
  const done = new Set<string>()
  ctx.save()
  const color = '#65fff0'
  ctx.strokeStyle = color
  ctx.lineWidth = 1.5
  for (const path of selected ? [selected, ...paths.filter((p) => p !== selected)] : paths) {
    const {
      start,
      end,
      profile: { top, halfWidth, outline },
    } = path
    const project = (x: number, y: number, z = 0) => lens.project(path.world(x, y, z))
    const a = project(start, top),
      b = project(end, top)
    if (!a.visible || !b.visible) continue
    // Several traffic phases can trace the same corridor. In side view
    // even separate tracks may have exactly the same projection.
    const id =
      [a, b]
        .map((p) => Math.round(p.x) + ',' + Math.round(p.y))
        .sort()
        .join('/') +
      '-' +
      top
    if (done.has(id)) continue
    done.add(id)
    ctx.globalAlpha = !selected || selected === path ? 1 : 0.25
    if (lens.side && Math.abs(path.forward.z) < 1e-5) {
      const c = project(end, 0),
        d = project(start, 0)
      ctx.save()
      polygon([a, b, c, d])
      ctx.fillStyle = '#55eede38'
      ctx.fill()
      ctx.clip()
      // Keep hatch density constant across zoom levels.
      const left = Math.max(0, Math.min(a.x, b.x)),
        right = Math.min(lens.width, Math.max(a.x, b.x))
      const high = Math.max(0, Math.min(a.y, b.y)),
        low = Math.min(lens.height, Math.max(c.y, d.y))
      ctx.beginPath()
      for (let x = left - (low - high); x <= right; x += 16) {
        ctx.moveTo(x, low)
        ctx.lineTo(x + low - high, high)
      }
      ctx.strokeStyle = '#7dffed52'
      ctx.lineWidth = 1.2
      ctx.stroke()
      ctx.restore()
      ctx.beginPath()
      ctx.moveTo(d.x, d.y)
      ctx.lineTo(a.x, a.y)
      ctx.lineTo(b.x, b.y)
      ctx.lineTo(c.x, c.y)
      ctx.setLineDash([6, 5])
      ctx.stroke()
      ctx.setLineDash([])
      continue
    }
    const portal = (x: number) => outline.map((p) => project(x, p.y, p.z))
    const front = portal(start),
      back = portal(end)
    if (front.some((p) => !p.visible) || back.some((p) => !p.visible)) continue
    // Translucent walls and ceiling follow the stepped body profile.
    ctx.fillStyle = '#56e4d213'
    ctx.beginPath()
    for (let i = 0; i < front.length; i++) {
      const j = (i + 1) % front.length
      polygon([front[i], front[j], back[j], back[i]])
      ctx.fill()
    }
    ctx.lineWidth = 1.1
    ctx.setLineDash([6, 5])
    ctx.beginPath()
    for (const z of [-1, 1]) {
      const shoulder = Math.max(...outline.filter((p) => p.z === halfWidth).map((p) => p.y))
      for (const h of [0, shoulder, top]) {
        const w = h === top ? Math.max(...outline.filter((p) => p.y === top).map((p) => p.z)) : halfWidth
        const u = project(start, h, z * w),
          v = project(end, h, z * w)
        ctx.moveTo(u.x, u.y)
        ctx.lineTo(v.x, v.y)
      }
    }
    ctx.stroke()
    ctx.lineWidth = 1.5
    ctx.setLineDash([])
    ctx.fillStyle = '#56e4d220'
    for (const loop of [front, back]) {
      polygon(loop)
      ctx.fill()
      ctx.stroke()
    }
  }
  ctx.restore()
}
