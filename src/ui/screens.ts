import { campaign } from '../core/levels'
import { bill, materials, metal, properties, unlimited, type Level } from '../core/model'
import { allowance } from '../core/build'
import type { Game } from '../game/game'
import { palettes } from '../view/sky'
import { random } from '../view/geometry'
import {
  button,
  escape,
  heading,
  icon,
  mark,
  materialIcon,
  money,
  number,
  tool,
  vehicle,
  type Icon,
} from './bits'

function utility(g: Game) {
  return `<div class="utility row">${tool('sound', g.settingsData.muted ? 'VolumeX' : 'Volume2', g.settingsData.muted ? 'Turn sound on' : 'Mute sound')}${tool('fullscreen', document.fullscreenElement ? 'Minimize' : 'Maximize', 'Toggle fullscreen')}</div>`
}
export function home(g: Game) {
  const progress = g.library.count,
    started = progress > 0 || campaign.some((l) => g.library.record(l, 'campaign').draft?.edges.length)
  return `<div class="menu-screen">
    ${utility(g)}
    <div class="home-stack">
      <h1 class="logo" aria-label="Riverbeam"><span class="logo-mark">${mark}</span><span>River<b>beam</b></span></h1>
      <nav class="main-actions">
        <button class="primary start" data-action="continue">${icon('Play', 22)}<span>${started ? 'Continue' : 'Start campaign'}</span>${icon('ChevronRight')}</button>
        ${button('campaign', 'Campaign map', 'Map', 'menu-action')}
        ${button('sandbox', 'Sandbox', 'Blocks', 'menu-action')}
        ${button('library', 'Level editor', 'PencilRuler', 'menu-action')}
        ${button('settings', 'Settings', 'Settings', 'menu-action')}
      </nav>
    </div>
    <div class="home-foot row"><span class="tagline">${mark} Riverbeam</span><span>v1.0</span></div>
    ${button('help', 'How to play', 'CircleHelp', 'subtle home-help')}
  </div>`
}
function landscapeCard(l: Level, index: number) {
  const pal = palettes[l.biome],
    r = random(index * 14)
  const hex = (v: number) => '#' + v.toString(16).padStart(6, '0')
  let hills = '',
    trees = ''
  for (let i = 0; i < 3; i++) {
    let d = 'M -10 140'
    for (let x = -10; x < 332; x += 19) d += ' L' + x + ' ' + Math.round(r(12 + i * 22, 55 + i * 20))
    hills +=
      '<path d="' +
      d +
      'L340 140Z" fill="' +
      hex([pal.ridge, pal.forest, pal.pine][i]) +
      '" opacity="' +
      [0.49, 0.6, 0.81][i] +
      '"/>'
  }
  for (const x of [3, 20, 34, 48, 268, 283, 300, 318]) {
    trees +=
      '<path fill="' +
      hex(pal.forest) +
      '" d="M' +
      (x - 12) +
      ' 89l12 -' +
      Math.round(r(18, 55)) +
      'L' +
      (x + 12) +
      ' 89Z"/>'
  }
  const span = clampSpan(l.span)
  let geometry = ''
  for (let i = 0; i < span; i++)
    geometry +=
      '<path d="M' + (60 + (200 * i) / span) + ' 85l' + 100 / span + ' -28 ' + 100 / span + ' 28"/>'
  if (index === 3)
    geometry = '<path d="M60 85l80 -43m120 43l-80 -43M60 85l90 -5 -10 -38M260 85l-90 -5 10 -38"/>'
  else if (index === 2 || index === 5)
    geometry =
      '<path d="M60 86V20M260 86V20M60 86H260"/>' +
      (index === 2
        ? '<path d="M100 85L60 20 140 85M220 85L260 20 180 85"/>'
        : '<path d="M60 20Q160 110 260 20M100 49V85M140 64V85M180 64V85M220 49V85"/>')
  else geometry += '<path d="M60 85H260M' + (60 + 100 / span) + ' 57H' + (260 - 100 / span) + '"/>'
  return `<svg class="thumb" viewBox="0 0 320 136" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <defs><linearGradient id="sky${index}" x2="0" y2="1"><stop stop-color="${hex(pal.sky)}"/><stop offset=".7" stop-color="${hex(pal.haze)}"/></linearGradient></defs>
    <path d="M0 0H320V136H0Z" fill="url(#sky${index})"/><circle cx="221" cy="33" r="15" fill="#ffefbb"/>
    ${hills}<path d="M0 100H320V140H0Z" fill="${hex(pal.water)}"/><path fill="${hex(pal.wave)}" d="M55 108H188L99 111ZM120 125H212L187 128ZM169 115H265L215 118Z"/>
    ${trees}<path fill="${hex(pal.stone)}" d="M0 85H62L84 136H0ZM320 85H258L243 136H320Z"/>
    <path d="M0 85H64M256 85H320" stroke="#30414b" stroke-width="5"/>
    <g fill="none" stroke="#522f27" stroke-width="4" stroke-linejoin="round">${geometry}</g>
    <g fill="none" stroke="#ff9b52" stroke-width="2">${geometry}</g></svg>`
}
const clampSpan = (s: number) => Math.max(3, Math.min(7, Math.round(s / 15)))
export function levels(g: Game) {
  const sandbox = g.mode === 'sandbox'
  return `<div class="screen shade"><div class="catalog">
    <header class="row">${button('home', 'Back', 'ArrowLeft', 'soft')}
      <span class="grow"></span>
      <nav class="row segment">${button('campaign', 'Campaign', 'Map', sandbox ? '' : 'active')}${button('sandbox', 'Sandbox', 'Blocks', sandbox ? 'active' : '')}${button('library', 'My levels', 'PencilRuler')}</nav>
    </header>
    <div class="level-intro">${heading(sandbox ? 'Free play' : 'Campaign · ' + g.library.count + ' / 6 complete', sandbox ? 'Sandbox' : 'Choose a crossing')}
    <p>${sandbox ? 'Play any crossing with optional unlimited resources. Campaign records stay separate.' : 'Finish a crossing to unlock the next. Revisit any bridge to beat your best cost.'}</p></div>
    <div class="level-grid">${campaign
      .map((l, i) => {
        const locked = !sandbox && !g.library.unlocked(i),
          record = g.library.record(l, g.mode)
        return `<button data-action="level:${i}" class="level-card" ${locked ? 'disabled' : ''}>
        ${landscapeCard(l, i)}
        <div class="card-badge">${number(i + 1)}</div>
        ${locked ? '<span class="lock">' + icon('LockKeyhole') + '</span>' : record.best ? '<span class="lock passed">' + icon('Check') + '</span>' : ''}
        <div class="details"><div class="row"><strong class="grow">${escape(l.name)}</strong>${l.span} m</div>
        <div class="row small">${vehicle(l.groups[0])}<span class="grow"></span>${record.best ? '<span class="mint">Best ' + money(record.best.cost) + '</span>' : money(l.budget)}</div></div></button>`
      })
      .join('')}</div>
  </div></div>`
}

const notes = [
  'Click an anchor to begin. A horizontal iron beam at road height creates a deck.',
  'Use the 2.5 m grid for taller, centered triangles. Choose Steel for a stronger beam where it counts.',
  'Cables only carry tension. Each stroke connects both sides and uses two cables.',
  'Use Split on a free joint to separate the wings. Click Hydraulic again to switch push and pull.',
  'Switch between the front and back lane to build both tracks. Orbit to see the shared middle edge.',
  'Choose Main cable. Click both high anchors, then click again to set the sag. Attach hangers with Cable.',
]
export function cameraTools(g: Game) {
  const playing = g.screen === 'test'
  const controls =
    tool('fit', 'Crosshair', 'Fit view · Shift E') +
    tool('side', 'Square', 'Side view · E', g.lens.side) +
    tool('orbit', 'Orbit', 'Angled view · Shift + middle drag') +
    tool('zoom-in', 'ZoomIn', 'Zoom in · wheel') +
    tool('zoom-out', 'ZoomOut', 'Zoom out · wheel')
  return `<div class="camera dock">${controls}${playing && g.sim?.traffic.length ? tool('follow', 'Car', 'Follow next vehicle', g.lens.follow >= 0) + tool('inside', 'Eye', 'Driver view · X', g.lens.inside && g.lens.follow >= 0) : ''}</div>`
}
function top(g: Game) {
  const { level: l, builder: b, mode } = g
  const idx = campaign.indexOf(l)
  const { cost } = bill(b.value)
  const label =
    mode === 'sandbox'
      ? 'Sandbox'
      : g.playtest
        ? 'Playtest'
        : mode === 'custom'
          ? 'My levels'
          : 'Crossing ' + number(idx + 1)
  const limit = b.rules.freeBudget ? '∞' : money(l.budget)
  const test = g.screen === 'test'
  return `<header class="hud-top row">
    <div class="row dock mission">${tool('pause-menu', 'Menu', 'Menu · Esc')}<button class="title-button" data-action="overview">
    <small>${label} <b> / </b> ${l.span} m</small><strong>${escape(l.name)} ${icon('ChevronDown', 15)}</strong></button>
    ${tool('hint', 'Lightbulb', 'Hints', g.hint >= 0)}</div>
    <button class="dock money" data-action="${mode === 'sandbox' ? 'rules' : 'overview'}">
      <div class="row">${icon('Coins', 19)} <strong>${money(cost)}</strong><span> / ${limit}</span></div>
      <div class="meter"><i style="width:${b.rules.freeBudget ? 0 : Math.min(100, (cost / Math.max(1, l.budget)) * 100)}%"></i></div>
    </button>
    <div class="row dock run-actions">
      ${test ? button('build', 'Build', 'Hammer', 'soft') : tool('files', 'FolderOpen', 'Designs · F9') + tool('help', 'CircleHelp', 'Controls · H')}
      ${mode === 'sandbox' ? tool(test ? 'lab' : 'rules', 'SlidersHorizontal', test ? 'Experiment tools' : 'Sandbox rules', test ? g.lab : false) : ''}
      ${test ? (g.sim!.phase || g.sim!.waiting ? button('reset', 'Restart', 'RotateCcw', 'soft') : button('traffic', 'Start traffic', 'Play', 'primary ' + (g.lesson?.focus === 'traffic' ? 'pulse' : ''))) : button('test', 'Simulate', 'Play', 'primary ' + (g.lesson?.focus === 'test' ? 'pulse' : ''))}
    </div></header>`
}
function hint(g: Game) {
  const lesson = g.lesson
  const { level: l } = g
  if (g.hint >= 0) {
    const tips = l.tips.length
      ? l.tips
      : ['Build from a square anchor. Connect road sections and form triangles to support the joints.']
    return `<div class="lesson dock"><div class="row"><b class="grow">${icon('Lightbulb', 17)} Hint ${g.hint + 1} of ${tips.length}</b>${g.hint < tips.length - 1 ? button('hint-next', 'Next', 'ChevronRight', 'text') : ''}${tool('dismiss', 'X', 'Close')}</div><p>${escape(tips[g.hint])}</p></div>`
  }
  if (lesson)
    return `<div class="lesson dock"><div class="row"><span class="step">${lesson.step}/6</span><b class="grow">${lesson.title}</b>${button('skip-guide', 'Skip', undefined, 'text')}</div><p>${lesson.body}</p></div>`
  if (g.intro && !g.sim)
    return `<div class="lesson dock"><div class="row"><b class="grow">${vehicle(l.groups[0])} ${icon('ArrowRight', 17)} ${l.span} m</b>${tool('dismiss', 'X', 'Got it')}</div><p>${escape(notes[campaign.indexOf(l)] ?? l.brief)}</p></div>`
  return ''
}

function detail(g: Game) {
  const b = g.builder,
    p = b.pen
  const line = (name: string, text: string) =>
    `<div class="row"><span class="grow">${text}</span>${tool(name + '-', 'Minus', 'Move back')}<b>${name === 'a' ? p.front : p.back} m</b>${tool(name + '+', 'Plus', 'Move forward')}</div>`
  return `<section class="dock advanced"><div class="row"><b class="grow">Build planes</b>${tool('detail', 'X', 'Close')}</div>
    ${line('a', 'Front A')}${line('b', 'Back B')}
    <div class="row">${button('width', '10 m lane', undefined, 'soft')}${button('reset', 'Defaults', undefined, 'soft')}</div>
    <div class="options">
    ${button('mirror', 'Mirror', 'FlipHorizontal2', p.mirror ? 'active' : '')}${button('cross', 'X braces', 'X', p.cross ? 'active' : '')}
    ${button('thin', 'Thin', 'Minus', p.thin ? 'active' : '')}${button('backgrid', 'Rear grid', 'Grid2X2', b.backGrid ? 'active' : '')}
    </div><div class="row"><span class="grow">Road</span>${button('road', { auto: 'Auto', on: 'Always', off: 'Never' }[p.road], 'ChevronRight', 'soft')}</div>
    <small>R / F change width. Shift moves both planes. Ctrl moves B.</small></section>`
}
function build(g: Game) {
  const { level: l, builder: b } = g,
    { pen: p } = b
  const { used } = bill(b.value)
  const order = materials
    .map((m, i) => {
      const limit = allowance(l, m, b.rules)
      if (!limit) return ''
      const stock = limit < unlimited ? ' · ' + (limit - (used[m] ?? 0)) : ''
      const name = properties[m].name
      const active = p.mat === m && !b.split
      const note = m === 'hydraulic' ? (p.push ? 'Push' : 'Pull') : name
      return `<button class="material ${active ? 'chosen' : ''}" data-action="mat:${i}" aria-label="${name}" data-tip="${name} · $${properties[m].cost}/m${m === 'hydraulic' ? ' · Click again to reverse' : ''}">
      <kbd>${i + 1}</kbd>${materialIcon(m, p.push)}<span>${note}${stock}</span>
    </button>`
    })
    .join('')
  const lane =
    l.id === 'meeting' || (l.anchors.some((n) => n.z === 10) && l.anchors.some((n) => n.z === -10))
  const roadHint = p.road === 'auto' ? 'Auto road' : p.road === 'on' ? 'Road mode' : 'Beams only'
  return `${b.advanced ? detail(g) : ''}
    ${lane ? `<div class="row dock lane">${button('lane-front', 'Front track', 'Layers', b.z === 10 ? 'active' : '')}${button('lane-back', 'Back track', 'Layers', b.z === 0 ? 'active' : '')}</div>` : ''}
    <div class="build-tools">
      <div class="row dock history">${tool('undo', 'Undo2', 'Undo · U', false, !b.canUndo)}${tool('redo', 'Redo2', 'Redo · O', false, !b.canRedo)}<i></i>${tool('clear', 'Trash2', 'Clear bridge', false, !b.value.edges.length)}</div>
      <div class="row dock materials">${order}${allowance(l, 'hydraulic', b.rules) ? button('split', 'Split', 'Split', 'material ' + (b.split ? 'chosen' : ''), false, 'Split joint · J') : ''}</div>
      <div class="row dock precision">${button('fine', b.gridSize + ' m', 'Grid2X2', b.fine ? 'active' : '', false, 'Toggle fine grid · G')}${tool('grid', b.grid ? 'Eye' : 'EyeOff', 'Show grid', b.grid)}${tool('detail', 'Layers', 'Advanced tools · F2', b.advanced)}</div>
    </div>
    <div class="row statusbar"><span class="row" id="cursor-readout">${icon('Crosshair', 15)} X — &nbsp; Y —</span>
      <span class="row mode-info">${p.mirror ? 'Mirrored' : 'Single'} · Z ${b.z} m ${metal(p.mat) ? ' · ' + roadHint : ''}</span>
      <span class="grow"></span><span id="pointer-tip">${b.pasting ? 'Click to paste · X flip · Right-click to stop' : b.start ? 'Left-click to build · Right-click to finish' : 'Left-click to build · Right-click to remove'}</span>
      <span>Scroll to zoom</span></div>
    ${b.selection.length || b.pasting ? `<div class="row dock selection">${b.pasting ? button('flip', 'Flip', 'FlipHorizontal2', 'soft') : button('copy', 'Copy', 'Copy', 'soft') + button('delete', 'Delete', 'Trash2', 'soft')}${tool('cancel', 'X', 'Cancel')}</div>` : ''}
    ${g.playtest ? button('return', 'Back to editor', 'ArrowLeft', 'dock return-editor') : ''}`
}
export function phaseLabel(g: Game) {
  const s = g.sim!,
    p = s.current
  if (s.won) return s.skipped ? 'Run ended' : 'Passed'
  if (s.waiting) return 'Dispatching'
  if (!p) return 'Self-weight'
  if (p.type === 'open') return 'Opening'
  if (p.type === 'close') return 'Closing'
  if (p.type === 'quake') return 'Earthquake'
  if (p.type !== 'traffic') return 'Testing'
  return p.groups
    .map((i) =>
      g.level.groups[i].type === 'ship' ? 'Ship' : g.level.groups[i].type === 'truck' ? 'Truck' : 'Traffic',
    )
    .join(' + ')
}
function test(g: Game) {
  const s = g.sim!,
    t = g.clock
  const crack = s.firstBreak
  const controls =
    tool('slow', 'Hourglass', 'Quarter speed · L', t.rate === 0.25) +
    tool('pause', t.paused ? 'Play' : 'Pause', t.paused ? 'Resume · P' : 'Pause · P', t.paused) +
    tool('fast', 'FastForward', 'Fast forward · F', t.rate === 4)
  const view =
    button('plain', 'Off', undefined, g.load === 'off' ? 'active' : '') +
    button('live', 'Live', undefined, g.load === 'live' ? 'active' : '') +
    button('peak', 'Peak', undefined, g.load === 'peak' ? 'active' : '')
  return `<div class="row test-tools">
    <div class="dock time-control row">${controls}<b>${t.rate === 0.25 ? '¼' : t.rate}×</b><i></i><span id="time">0.00 s</span></div>
    <div class="dock stats"><span class="eyebrow">${s.phase ? 'Phase ' + Math.min(g.level.phases.length, s.phase) + ' / ' + g.level.phases.length : 'Bridge test'}</span><b>${phaseLabel(g)}</b><small id="distance"></small></div>
    <div class="dock loads"><div class="row"><span class="grow">Stress</span><b id="maximum">0%</b></div><div class="row segment">${view}</div></div>
    </div>
    ${g.load !== 'off' ? '<div class="legend dock row"><b></b> Compression <i></i> Tension</div>' : ''}
    ${
      crack
        ? `<div class="dock failure"><div class="row"><strong class="grow">${icon('TriangleAlert', 17)} ${s.breaks} broken</strong>${button('build', 'Repair', 'Hammer', 'text')}</div>
      <p>First crack at ${(crack.tick / 50).toFixed(2)} s under ${crack.link!.stress < 0 ? 'compression' : 'tension'}.</p>
      ${!g.experiment ? button('rewind', 'Replay in slow motion', 'RotateCcw', 'soft') : ''}</div>`
        : ''
    }
    ${s.stalled ? '<div class="dock stalled">Waiting for ' + (s.current?.type === 'close' ? 'the marked joint to lock' : 'traffic to reach the next flag') + '</div>' : ''}
    ${g.mode === 'sandbox' && g.lab ? lab(g) : ''}`
}
function lab(g: Game) {
  const s = g.sim!
  const act = (a: string, iconName: Icon, label: string, active = false) =>
    button(a, label, iconName, active ? 'active' : 'soft')
  return `<div class="dock advanced lab"><div class="row"><b class="grow">Experiments</b>${tool('lab', 'X', 'Close')}</div>
    ${act('quake', 'Activity', 'Earthquake')}
    ${act('driver', 'Car', 'Manual driving', !!s.driver)}
    ${act('manual', 'Hand', 'Hold phases', s.manual)}
    ${act('skip', 'SkipForward', 'Next phase')}
    <div class="row">${act('open-drive', 'ArrowUp', 'Open')}${act('close-drive', 'ArrowDown', 'Close')}</div>
    <small>Shift-drag a joint to pull it. Use WASD to drive the first vehicle.</small></div>`
}
export function play(g: Game) {
  return top(g) + cameraTools(g) + hint(g) + (g.screen === 'build' ? build(g) : test(g))
}
