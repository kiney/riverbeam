import { byId, rail, type Design, type Group, type Level, type Point } from '../core/model'
import { palettes } from '../view/sky'
import { random } from '../view/geometry'

// Miniature illustrations of the site. The only bridge geometry we draw on
// a card comes from the current player's saved draft in this mode.
const hex = (v: number) => '#' + v.toString(16).padStart(6, '0')
function engine(g: Group) {
  const shape = rail(g.type)
    ? '<path d="M1 0v-12h14v2h18v2h5v8Z"/><path d="M-21 -10H-1V0H-21Z" fill="#584739"/><path d="M25 -10v-4h5v4" fill="#172f34"/>'
    : g.type === 'truck'
      ? '<path d="M1 -14h22V0H1Z" fill="#f3d9b3"/><path d="M24 -10h9l5 6v4H24Z"/>'
      : '<path d="M2 0v-6l6 -1 5 -5h11l6 5 7 2v5z"/><path d="M11 -7l4 -4h8l5 4Z" fill="#132f38"/>'
  return `<g transform="translate(${g.heading === 0 ? '10 80' : '310 80) scale(-1 1'})" fill="${g.type === 'express' ? '#65d8d1' : '#ee7532'}" stroke="#1c2a2e" stroke-width="1.5">${shape}
    <circle cx="8" r="3" fill="#21323b"/><circle cx="30" r="3" fill="#21323b"/></g>`
}

export function landscapeCard(l: Level, index: number, draft?: Design) {
  const pal = palettes[l.biome],
    r = random(index * 14 + 61)
  let hills = '',
    trees = ''
  for (let i = 0; i < 3; i++) {
    let path = 'M-10 140'
    const y = 15 + i * 24
    for (let x = -10; x < 332; x += 19) {
      const height = Math.round(r(y, y + 40))
      path += 'L' + x + ' ' + height
      if (l.biome === 'Canyon') path += 'h15'
    }
    hills += `<path d="${path}L340 140Z" fill="${hex([pal.ridge, pal.forest, pal.pine][i])}" opacity="${[0.49, 0.6, 0.81][i]}"/>`
  }
  for (const x of [3, 20, 34, 48, 268, 283, 300, 318]) {
    const h = Math.round(r(18, 55))
    trees += `<path fill="${hex(r() < 0.7 ? pal.forest : pal.birch)}" d="M${x - 12} 89l12 -${h}L${x + 12} 89Z"/>`
  }
  const x = (p: Point) => Math.round(60 + (p.x * 200) / l.span)
  const nodes = draft?.nodes ?? l.anchors
  const scale = Math.min(200 / l.span, 52 / Math.max(1, ...nodes.map((n) => n.y)))
  const below = Math.min(scale, 25 / Math.max(1, ...nodes.map((n) => -n.y)))
  const y = (p: Point) => Math.round(85 - p.y * (p.y < 0 ? below : scale))
  let geometry = '',
    anchors = ''
  if (draft?.edges.length) {
    const points = byId(draft.nodes)
    const paths = new Set<string>()
    for (const edge of draft.edges) {
      const a = points.get(edge.a)!,
        b = points.get(edge.b)!
      paths.add(`M${x(a)} ${y(a)}L${x(b)} ${y(b)}`)
    }
    geometry = `<path d="${Array.from(paths).join('')}"/>`
  }
  for (const a of l.anchors) {
    if (a.z <= 0) continue
    if ((a.x > 0 && a.x < l.span) || a.y > 0) {
      const base = a.x > 0 && a.x < l.span ? 120 : 85
      anchors += `<path d="M${x(a)} ${base}V${y(a)}" stroke="#d4c3a9" stroke-width="5"/><path d="M${x(a) - 3} ${base}V${y(a)}" stroke="#5d5153" stroke-width="2"/>`
    }
    anchors += `<rect x="${x(a) - 3.5}" y="${y(a) - 3.5}" width="7" height="7" rx="1" stroke="#14272c" stroke-width="2" fill="#ffb951"/>`
  }
  const traffic = l.groups
    .filter((g, i) => g.type === 'ship' || l.groups.findIndex((h) => g.heading === h.heading) === i)
    .map((g) =>
      g.type === 'ship'
        ? `<g transform="translate(${x(g.points[0]) - 160} 0)"><path d="M128 99h62l-8 9h-47Z" fill="#192c3a"/><path fill="#efe9d4" d="M146 99V90h25v9ZM154 90v-8h8v8Z"/><path d="M141 95h17" stroke="#285362" stroke-width="3"/></g>`
        : engine(g),
    )
    .join('')
  return `<svg class="thumb" viewBox="0 0 320 136" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <defs><linearGradient id="sky${index}" x2="0" y2="1"><stop stop-color="${hex(pal.sky)}"/><stop offset=".7" stop-color="${hex(pal.haze)}"/></linearGradient></defs>
    <path d="M0 0H320V136H0Z" fill="url(#sky${index})"/><circle cx="${Math.round(r(98, 222))}" cy="38" r="15" fill="#ffefbb"/>
    ${hills}<path d="M0 100H320V140H0Z" fill="${hex(pal.water)}"/><path fill="${hex(pal.wave)}" d="M55 108H188L99 111ZM120 125H212L187 128ZM169 115H265L215 118Z"/>
    ${trees}<path fill="${hex(pal.stone)}" d="M0 85H62L84 136H0ZM320 85H258L243 136H320Z"/>
    <path d="M0 85H64M256 85H320" stroke="#30414b" stroke-width="5"/>
    <path d="M64 85H256" stroke="white" opacity=".6" stroke-width="1.5" stroke-dasharray="4 4"/>
    ${traffic}
    <g fill="none" stroke="#522f27" stroke-width="4" stroke-linejoin="round">${geometry}</g>
    <g fill="none" stroke="#ff9b52" stroke-width="2">${geometry}</g>${anchors}</svg>`
}
