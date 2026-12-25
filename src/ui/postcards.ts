import { byId, rail, type Design, type Group, type Level, type Point } from '../core/model'
import { rockArch } from '../core/site'
import { roadGuides, upperRoad } from '../core/alignment'
import { arid, palettes } from '../view/sky'
import { random } from '../view/geometry'

// Miniature illustrations of the site. The only bridge geometry we draw on
// a card comes from the current player's saved draft in this mode.
const hex = (v: number) => '#' + v.toString(16).padStart(6, '0')
function engine(g: Group, height: number) {
  const train = rail(g.type)
  const paint =
    g.type === 'express'
      ? '#3ccbc1'
      : g.type === 'freight'
        ? '#d34e35'
        : g.type === 'sport'
          ? '#ff7a24'
          : g.type === 'suv'
            ? '#8ebc58'
            : '#f39234'
  const shape = train
    ? `<path fill="#675545" d="M-21 -10H-1V-1H-21Z"/><path d="M-4 -9v7M-9 -9v7M-14 -9v7" stroke-width=".8"/>
       <path d="M1 -1V-12H38L43 -7V-1Z"/><path fill="#364451" d="M1 -11v-2h10v-1h5v1h23v2Z"/>
       <path d="M1 -3H43M0 0H44" stroke-width="2"/><path d="M2 -5H42" stroke="#ffeabe" stroke-width="1.1"/>
       <path fill="#183949" d="M31 -10H38L40 -7H31Z"/><path d="M35 -10v3" stroke="#edb85c" stroke-width=".8"/>
       <path d="M5 -9H15M5 -7H15M19 -9H22M19 -7H22M26 -10V-6" fill="none" stroke="#623f34" stroke-width="1.1"/>
       <path d="M42 -6v2" stroke="#fff9c9" stroke-width="2"/>`
    : g.type === 'truck'
      ? `<path d="M0 -14h24V-1H0Z" fill="#efe9d4"/><path d="M25 -12h10l6 7v4H25Z"/>
         <path d="M28 -10H34L37 -7H28Z" fill="#214358"/><path d="M1 -2H40" stroke-width="2.4"/>
         <path d="M3 -12H21M3 -10H21M3 -8H21M3 -6H21" stroke="#bcae95" stroke-width=".85"/>`
      : `<path d="M7 0v-6l5 -1 5 -5h11l6 5 7 2v5z"/>
         <path d="M15 -7l4 -4h8l5 4Z" fill="#254353"/>
         <path d="M23 -11v5M9 -3h30" stroke="#ffedd3" stroke-width="1.1"/>`
  const wheels = train ? [-5, 6, 12, 32, 38] : g.type === 'truck' ? [5, 11, 34] : [14, 34]
  const tires = wheels
    .map(
      (x) =>
        `<circle cx="${x}" r="2.55" fill="#18252e"/><circle cx="${x}" r="1.2" fill="#a2aab0" stroke="none"/>`,
    )
    .join('')
  return `<g transform="translate(${g.heading === 0 ? 8 : 312} ${height - 5}) scale(${g.heading === 0 ? 1 : -1} 1)" fill="${paint}" stroke="#192e36" stroke-width="1.1" stroke-linejoin="round">${shape}${tires}</g>`
}

function ship(x: number, water: number) {
  return `<g transform="translate(${x} ${water})">
    <path d="M-32 1H32L21 5H-24Z" fill="#132f40" opacity=".34"/>
    <path fill="#263544" d="M-25 -7H26L20 2H-20Z"/><path d="M-22 -1H22" stroke="#f46132" stroke-width="2"/>
    <path fill="#fff5db" d="M-16 -7V-12H5V-17H16V-7ZM-9 -12V-18H-5V-12Z"/>
    <path d="M-13 -10H-9M-7 -10H-3M-1 -10H3M7 -14H14" stroke="#173647" stroke-width="2"/>
    <path d="M-9 -17h4" stroke="#e96232" stroke-width="3"/><path d="M9 -17v-6h5" stroke="#343544" stroke-width="1" fill="none"/>
    <path d="M-31 2H-13M10 3H28" stroke="#e0fcff" stroke-width="1.3"/>
  </g>`
}

function backdrop(l: Level, index: number, water: number, banks: number[]) {
  const pal = palettes[l.biome],
    r = random(index * 9323 + 1769)
  const dry = arid(l.biome),
    snow = l.biome === 'Alpine' || l.biome === 'Fjord'
  const sun = Math.round(r(84, 236))
  const skyHeight = Math.round(r(17, 29))
  const id = 'postcard-' + index
  const rand = (a: number, b: number) => Math.round(r(a, b))
  let hills = '',
    trees = '',
    ripples = '',
    scree = ''
  for (let layer = 0; layer < 3; layer++) {
    const color = hex([pal.ridge, pal.forest, dry ? pal.stone : pal.pine][layer])
    let silhouette = 'M-10 140',
      shade = '',
      cap = ''
    const y = skyHeight + layer * 21
    for (let x = -15; x < 342; x += rand(29, 55)) {
      const h = rand(y, y + 21)
      if (dry) {
        silhouette += `L${x - 13} ${h + 29}l7 -29h18l6 23`
        shade += `M${x + 5} ${h}h7l6 23 -10 8Z`
      } else {
        silhouette += `L${x - 15} ${h + 19}L${x} ${h}l9 8`
        shade += `M${x} ${h}l9 8 8 19 -12 -8 3 10Z`
        if (snow && layer === 0) cap += `M${x} ${h}l9 8 -6 -2 -1 4 -4 -4 -6 4Z`
      }
    }
    hills += `<g opacity="${[0.52, 0.68, 0.85][layer]}"><path d="${silhouette}L350 140Z" fill="${color}"/>
      <path d="${shade}" fill="#192637" opacity=".23"/><path d="${cap}" fill="${hex(pal.snow)}"/></g>`
  }
  for (const dir of [-1, 1]) {
    let foliage = ''
    for (let i = 0; i < 15; i++) {
      const x = rand(-6, 61),
        h = rand(16, 54),
        px = rand(4, 8)
      if (dry) {
        foliage += `<path d="M${x} 85v-${Math.round(h / 2)}m0 9h5v-6m-5 10h-4v-5" fill="none" stroke="${hex(pal.pine)}" stroke-width="2.7" stroke-linecap="round"/>`
        if (i > 2) break
      } else {
        const color = hex(r() < 0.7 ? pal.forest : pal.birch)
        const tree =
          l.biome === 'Tuscany'
            ? 'M0 -1Q.65 -.3 .24 0H-.24Q-.65 -.3 0 -1'
            : 'M0 -1L.76 -.42 .46 -.46 1 -.21 .65 -.21 1.22 0H-1.22L-.65 -.21 -1 -.21 -.46 -.46 -.76 -.42Z'
        foliage += `<path fill="${color}" transform="translate(${x} 85) scale(${px} ${h})" d="${tree}"/>`
      }
    }
    const height = banks[dir === 1 ? 0 : 1]
    const transform =
      'translate(0 ' + (height - 85) + ') ' + (dir === 1 ? '' : 'translate(320) scale(-1 1)')
    trees += `<g transform="${transform}">${foliage}</g>`
    scree += `<g transform="${transform}">
      <path fill="${hex(pal.stone)}" d="M0 85H62L67 97L66 104L79 112L86 140V200H0Z"/>
      <path fill="${hex(pal.rock)}" d="M3 88L17 108L28 88ZM28 88L42 112L49 105L46 88ZM49 109L62 122L57 98ZM66 104L79 112L76 136Z"/>
      <path fill="#132c35" opacity=".34" d="M0 88L17 108L26 142H0ZM21 111L28 88L42 112L43 138ZM46 88L52 108L62 88ZM59 122L66 105L71 134Z"/>
      <path d="M0 86H60" stroke="${hex(pal.grass)}" stroke-width="6"/><path d="M0 84H62" stroke="#313d49" stroke-width="4"/>
      <path d="M0 83H62" stroke="#f4dcac" stroke-width="1" stroke-dasharray="6 4"/></g>`
  }
  for (let i = 0; i < 39; i++) {
    const x = rand(65, 250),
      y = rand(water + 1, 136)
    ripples += `M${x} ${y}h${rand(4, 23)}l-6 1.2Z`
  }
  return `<defs>
    <linearGradient id="${id}-sky" x2="0" y2="1"><stop stop-color="${hex(pal.sky)}"/><stop offset=".63" stop-color="${hex(pal.haze)}"/></linearGradient>
    <linearGradient id="${id}-river" x2="0" y2="1"><stop stop-color="${hex(pal.wave)}"/><stop offset=".86" stop-color="${hex(pal.water)}"/></linearGradient>
    <radialGradient id="${id}-glow"><stop stop-color="#fff5c3"/><stop offset="1" stop-color="#ffbf7c" stop-opacity="0"/></radialGradient>
    </defs><path d="M0 0H320V136H0Z" fill="url(#${id}-sky)"/>
    <circle cx="${sun}" cy="38" r="67" fill="url(#${id}-glow)"/><circle cx="${sun}" cy="38" r="14" fill="#fff3c6"/>
    <path transform="translate(${rand(-31, 32)} ${rand(-6, 8)})" d="M18 27H98L81 24H73L61 21L44 25ZM228 38H303L288 34H273L264 32Z" fill="#fff8eb" opacity=".46"/>
    ${hills}
    <path d="M0 ${water}H320V140H0Z" fill="url(#${id}-river)"/>
    <path d="${ripples}" fill="#fffbe7" opacity=".48"/>
    ${trees}${scree}`
}

export function landscapeCard(l: Level, index: number, draft?: Design) {
  const water = Math.round(98 + Math.min(11, -l.water * 0.38))
  const x = (p: Point) => Math.round(60 + (p.x * 200) / l.span)
  const nodes = draft?.nodes ?? l.anchors
  const scale = Math.min(200 / l.span, 52 / Math.max(1, ...nodes.map((n) => n.y)))
  const below = Math.min(scale, 25 / Math.max(1, ...nodes.map((n) => -n.y)))
  const y = (p: Pick<Point, 'y'>) => Math.round(85 - p.y * (p.y < 0 ? below : scale))
  const banks = (l.banks ?? [0, 0]).map((h) => y({ y: h }))
  const upper = upperRoad(l)
  const arch = rockArch(l)
  const viaduct = arch
    ? '<path d="M0 65L14 25 43 20 52 24 96 14 112 18 153 9 181 15 199 12 244 21 265 19 307 28 320 60 286 60 Q160 0 34 60Z" fill="#b16842"/><path d="M30 60 Q160 -2 290 60" fill="none" stroke="#794233" stroke-width="6"/>'
    : upper
      ? `<path d="M0 ${y(upper)}H60M260 ${y(upper)}H320" stroke="#334250" stroke-width="5"/>
       <path d="M0 ${y(upper) - 2}H60M260 ${y(upper) - 2}H320" stroke="#f8d898" stroke-width="1"/>`
      : ''
  const route = roadGuides(l)
    .map(({ a, b }) => 'M' + x(a) + ' ' + y(a) + 'L' + x(b) + ' ' + y(b))
    .join('')
  const lifts = l.groups
    .flatMap((g) => g.points)
    .map((p) => {
      if (p.event?.type !== 'lift') return ''
      const dir = p.event.to > p.y ? -1 : 1
      return `<path d="M${x(p)} ${y(p)}V${y({ y: p.event.to })}m-4 ${-dir * 4}l4 ${dir * 4}l4 ${-dir * 4}" stroke="#ffb951" stroke-width="2.6" fill="none"/>`
    })
    .join('')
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
    if (!arch && ((a.x > 0 && a.x < l.span) || a.y > 0)) {
      const base = a.x > 0 && a.x < l.span ? 120 : banks[a.x === 0 ? 0 : 1]
      anchors += `<path d="M${x(a)} ${base}V${y(a)}" stroke="#d4c3a9" stroke-width="5"/><path d="M${x(a) - 3} ${base}V${y(a)}" stroke="#5d5153" stroke-width="2"/>`
    }
    anchors += `<rect x="${x(a) - 3.5}" y="${y(a) - 3.5}" width="7" height="7" rx="1" stroke="#14272c" stroke-width="2" fill="#ffb951"/>`
  }
  const traffic = l.groups
    .filter((g, i) => g.type === 'ship' || l.groups.findIndex((h) => g.heading === h.heading) === i)
    .map((g) =>
      g.type === 'ship'
        ? ship(x(g.points[0]), water)
        : engine(g, upper ? y(g.points[0]) : banks[g.heading === 0 ? 0 : 1]),
    )
    .join('')
  return `<svg class="thumb" viewBox="0 0 320 136" preserveAspectRatio="xMid${l.stock.stone && !l.banks ? 'YMax' : 'YMid'} slice" aria-hidden="true">
    ${backdrop(l, index, water, banks)}
    ${viaduct}
    <path d="${route}" stroke="white" opacity=".6" stroke-width="1.5" stroke-dasharray="4 4"/>
    ${lifts}
    ${traffic}
    <g fill="none" stroke="#522f27" stroke-width="4" stroke-linejoin="round">${geometry}</g>
    <g fill="none" stroke="#ff9b52" stroke-width="2">${geometry}</g>${anchors}</svg>`
}
