import { version } from '../../package.json'
import { campaign, chapterSize, chapters } from '../core/levels'
import {
  type Level,
  bill,
  materials,
  metal,
  properties,
  rail,
  unlimited,
  vehicleSpecs,
} from '../core/model'
import { allowance } from '../core/build'
import { rockArch } from '../core/site'
import { hasLift, upperRoad } from '../core/alignment'
import type { Ruleset } from '../core/profiles'
import type { Game } from '../game/game'
import { matchTrack, trackCenter, trackInfo, type Track } from '../game/tracks'
import { landscapeCard } from './postcards'
import { splitPanel } from './splits'
import { clearanceHints, clearanceTools, modeButton } from './clearance'
import { partName } from '../game/diagnosis'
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

export function soundButton(g: Game) {
  const { muted } = g.settingsData
  return tool('sound', muted ? 'VolumeX' : 'Volume2', muted ? 'Turn sound on' : 'Mute sound')
}
function utility(g: Game) {
  return `<div class="utility row">${modeButton(g)}${soundButton(g)}${tool('fullscreen', document.fullscreenElement ? 'Minimize' : 'Maximize', 'Toggle fullscreen')}</div>`
}
function campaignButton(g: Game, rules: Ruleset) {
  const active = rules === g.library.ruleset
  const index = g.library.bookmark(rules)
  if (!active && index === undefined) return ''
  const mode = rules === 'clearance' ? 'Clearance' : 'Classic'
  const label = index !== undefined ? 'Resume ' + mode : g.clearance ? 'Start clearance' : 'Start campaign'
  const destination =
    index === undefined ? '' : `<small>${number(index + 1)} · ${escape(campaign[index].name)}</small>`
  return `<button class="start ${rules} ${active ? 'primary' : 'alternate'}" data-action="${active ? 'continue' : 'continue:' + rules}">
    ${icon(rules === 'clearance' ? 'ScanLine' : 'Play', 22)}<span>${label}${destination}</span>${icon('ChevronRight')}
  </button>`
}
export function home(g: Game) {
  return `<div class="menu-screen">
    ${utility(g)}
    <div class="home-stack">
      <h1 class="logo" aria-label="Riverbeam"><span class="logo-mark">${mark}</span><span>River<b>beam</b></span></h1>
      <nav class="main-actions">
        ${campaignButton(g, g.library.ruleset)}
        ${campaignButton(g, g.clearance ? 'classic' : 'clearance')}
        ${button('campaign', 'Campaign map', 'Map', 'menu-action')}
        ${button('sandbox', 'Sandbox', 'Blocks', 'menu-action')}
        ${button('library', 'Level editor', 'PencilRuler', 'menu-action')}
        ${button('settings', 'Settings', 'Settings', 'menu-action')}
      </nav>
    </div>
    <div class="home-foot row"><span class="tagline">${mark} Riverbeam</span><span>v${version}</span></div>
    ${button('help', 'How to play', 'CircleHelp', 'subtle home-help')}
  </div>`
}
function siteLabel(l: Level) {
  if (l.original) {
    const jobs: Record<string, string> = {
      oldmill: 'Reinforcement',
      missinglink: 'Lost pier',
      heritage: 'Protected arch',
      extension: 'Second track',
      newpassage: 'Drawbridge conversion',
      lasttrain: 'Storm damage',
    }
    return icon('Wrench', 17) + ' ' + (jobs[l.id] ?? 'Repair')
  }
  const upper = upperRoad(l)
  if (upper) return icon('Layers', 17) + (upper.rail ? ' Stacked tracks' : ' Road above rail')
  if (rockArch(l)) return icon('Mountain', 17) + ' Rock anchors'
  if (l.stock.stone && l.stock.main) return icon('Blocks', 17) + ' Stone towers'
  if (l.groups.some(hasLift))
    return (
      icon('ArrowUp', 17) +
      (l.groups.some((g) => g.points.filter((p) => p.event?.type === 'lift').length > 1)
        ? ' Two lifts'
        : l.groups.some((g) => rail(g.type))
          ? ' Rail lift'
          : ' Vehicle lift')
    )
  const ships = l.groups.filter((g) => g.type === 'ship').length
  if (ships > 1 && l.banks) return icon('Ship', 17) + ' Split harbour'
  if (ships && !l.stock.hydraulic) return icon('Ship', 17) + ' Fixed channel'
  if (ships) return icon('Ship', 17) + (ships > 1 ? ' Twin drawbridge' : ' Drawbridge')
  if (l.groups.some((g) => g.points.some((p) => p.event?.type === 'quake')))
    return icon('Activity', 17) + ' Quake in transit'
  if (l.banks) return icon('Mountain', 17) + ' Steep grade'
  if (l.groups.length > 1 && l.groups.every((g) => g.heading === l.groups[0].heading))
    return icon('TrainFront', 17) + ' Convoy'
  if (trackCenter(l) !== undefined)
    return icon('TrainFront', 17) + (l.groups.every((g) => rail(g.type)) ? ' Two tracks' : ' Road & rail')
  if (l.phases.some((p) => p.type === 'quake')) return icon('Activity', 17) + ' Earthquake'
  if (l.stock.stone) return icon('Blocks', 17) + ' Stonework'
  if (l.stock.main) return icon('Mountain', 17) + ' Suspension'
  if (l.groups.length > 1)
    return (
      icon(rail(l.groups[0].type) ? 'TrainFront' : 'Car', 17) +
      (l.phases.length > 1 ? ' Return trip' : ' Two-way traffic')
    )
  return vehicle(l.groups[0])
}
export function levels(g: Game) {
  const sandbox = g.mode === 'sandbox'
  const start = g.chapter * chapterSize
  const subtitle = sandbox
    ? 'All crossings are open. Set your own budget and materials on each one.'
    : !g.library.unlocked(start)
      ? 'Complete ' + campaign[start - 1].name + ' to start this chapter, or try any crossing in Sandbox.'
      : g.library.count === campaign.length
        ? 'Every crossing is complete. Revisit a bridge to improve your best cost.'
        : 'Win in Classic or Clearance to unlock the next crossing in both modes. Each mode keeps its own best scores.'
  const tabs = chapters
    .map((title, i) => {
      const first = i * chapterSize
      const complete = campaign
        .slice(first, first + chapterSize)
        .filter((_, j) => g.library.completed(first + j)).length
      const progress = sandbox
        ? number(first + 1) + '–' + number(first + chapterSize)
        : complete === chapterSize
          ? icon('CircleCheck', 17)
          : !g.library.unlocked(first)
            ? icon('LockKeyhole', 15)
            : complete + ' / ' + chapterSize
      return `<button data-action="chapter:${i}" ${g.chapter === i ? 'aria-current="page"' : ''}><span>${number(i + 1)}</span><small>${progress}</small><b>${title}</b></button>`
    })
    .join('')
  return `<div class="screen shade"><div class="catalog">
    <header class="row">${button('home', 'Back', 'ArrowLeft', 'soft')}${modeButton(g)}
      <span class="grow"></span>
      <nav class="row segment">${button('campaign', 'Campaign', 'Map', sandbox ? '' : 'active')}${button('sandbox', 'Sandbox', 'Blocks', sandbox ? 'active' : '')}${button('library', 'My levels', 'PencilRuler')}</nav>
    </header>
    <div class="level-intro">${heading((g.clearance ? 'Clearance · ' : '') + (sandbox ? 'Free play' : 'Campaign · ' + g.library.count + ' / ' + campaign.length + ' complete'), sandbox ? 'Sandbox' : 'Choose a crossing')}
    <p>${escape(subtitle)}</p></div>
    <nav class="chapters" aria-label="Chapters">${tabs}</nav>
    <div class="level-grid">${campaign
      .slice(start, start + chapterSize)
      .map((l, offset) => {
        const i = start + offset
        const locked = !sandbox && !g.library.unlocked(i),
          record = g.library.record(l, g.mode),
          other = sandbox ? undefined : g.library.alternate(l, 'campaign'),
          best = record.best ?? other?.best
        const score = record.best ? 'Best' : g.clearance ? 'Classic' : 'Clearance'
        return `<button data-action="level:${i}" class="level-card" ${locked ? 'disabled' : ''}>
        ${landscapeCard(l, i, record.draft ?? other?.draft ?? l.original)}
        <div class="card-badge">${number(i + 1)}</div>
        ${locked ? '<span class="lock">' + icon('LockKeyhole') + '</span>' : best ? '<span class="lock passed">' + icon('Check') + '</span>' : ''}
        <div class="details"><div class="row"><strong class="grow">${escape(l.name)}</strong>${l.span} m</div>
        <div class="row small">${siteLabel(l)}<span class="grow"></span>${best ? '<span class="mint">' + score + ' ' + money(best.cost) + '</span>' : money(l.budget)}</div></div></button>`
      })
      .join('')}</div>
  </div></div>`
}

const notes = [
  'Click an anchor to begin. A horizontal iron beam at road height creates a deck.',
  'Use the 2.5 m grid for taller, centered triangles. Choose Steel for a stronger beam where it counts.',
  'Cables only carry tension. Each stroke connects both sides and uses two cables.',
  'Use Split on a free joint to separate the wings. Click Hydraulic again to switch push and pull.',
  'Both tracks are linked. One stroke builds the pair and charges the middle beam once. Choose Front or Back to work separately.',
  'Choose Main cable. Click both high anchors, then click again to set the sag. Attach hangers with Cable.',
]
export function cameraTools(g: Game) {
  const playing = g.screen === 'test'
  const controls =
    tool('fit', 'Crosshair', 'Fit view · Shift ' + g.key('side')) +
    tool('side', 'Square', 'Side view · ' + g.key('side'), g.lens.side) +
    tool('orbit', 'Orbit', 'Angled view · Shift + middle drag') +
    tool('zoom-in', 'ZoomIn', 'Zoom in · wheel') +
    tool('zoom-out', 'ZoomOut', 'Zoom out · wheel')
  return `<div class="camera dock">${controls}${playing && g.sim?.traffic.length ? tool('follow', 'Car', 'Follow next vehicle', g.lens.follow >= 0) + tool('inside', 'Eye', 'Driver view · ' + g.key('inside'), g.lens.inside && g.lens.follow >= 0) : ''}</div>`
}
function top(g: Game) {
  const { level: l, builder: b, mode } = g
  const idx = campaign.indexOf(l)
  const { cost } = bill(g.sim?.design ?? b.value)
  const label =
    g.replayBest || g.reviewedRun
      ? 'Replay'
      : mode === 'sandbox'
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
      <div class="row">${icon(l.original ? 'Wrench' : 'Coins', 19)} <strong>${money(cost)}</strong><span> / ${limit}</span></div>
      <div class="meter"><i style="width:${b.rules.freeBudget ? 0 : Math.min(100, (cost / Math.max(1, l.budget)) * 100)}%"></i></div>
    </button>
    <div class="row dock run-actions">
      ${test ? button('build', 'Build', 'Hammer', g.lesson?.focus === 'build' ? 'soft pulse' : 'soft') : tool('files', 'FolderOpen', 'Designs · ' + g.key('files')) + tool('help', 'CircleHelp', 'Controls · ' + g.key('help'))}
      ${mode === 'sandbox' && !g.reviewedRun ? tool(test ? 'lab' : 'rules', 'SlidersHorizontal', test ? 'Experiment tools' : 'Sandbox rules', test && (g.lab || !!g.sim?.driver || !!g.sim?.manual)) : ''}
      ${g.reviewedRun || g.sim?.won ? button('result', 'Results', 'Flag', 'primary') : test ? (g.sim!.phase || g.sim!.waiting ? button('reset', 'Restart', 'RotateCcw', 'soft') : button('traffic', 'Start traffic', 'Play', 'primary ' + (g.lesson?.focus === 'traffic' ? 'pulse' : ''))) : button('test', 'Simulate', 'Play', 'primary ' + (g.lesson?.focus === 'test' ? 'pulse' : ''))}
    </div></header>`
}
function hint(g: Game) {
  const lesson = g.lesson
  const { level: l } = g
  if (g.hint >= 0) {
    const tips = l.tips.length
      ? l.tips
      : ['Build from a square anchor. Connect road sections and form triangles to support the joints.']
    const advice = g.clearance && g.mode !== 'custom' ? clearanceHints[l.id]?.[g.hint] : undefined
    return `<div class="lesson dock"><div class="row"><b class="grow">${icon('Lightbulb', 17)} Hint ${g.hint + 1} of ${tips.length}</b>${g.hint < tips.length - 1 ? button('hint-next', 'Next', 'ChevronRight', 'text') : ''}${tool('dismiss', 'X', 'Close')}</div><p>${escape(advice ?? tips[g.hint])}</p></div>`
  }
  if (lesson)
    return `<div class="lesson dock"><div class="row"><span class="step">${lesson.step}/6</span><b class="grow">${lesson.title}</b>${lesson.restore ? button('reset', 'Reset tools', undefined, 'text') : lesson.restart ? button('restart-guide', 'Restart', undefined, 'text') : ''}${button('skip-guide', 'Skip', undefined, 'text')}</div><p>${lesson.body}</p></div>`
  if (g.intro && !g.sim) {
    const first = l.groups[0]
    return `<div class="lesson dock"><div class="row"><b class="grow">${vehicle(first)} ${icon(first.heading === 2 ? 'ArrowLeft' : 'ArrowRight', 17)} ${l.span} m</b>${tool('dismiss', 'X', 'Got it')}</div><p>${escape(notes[campaign.indexOf(l)] ?? l.brief)}</p></div>`
  }
  return ''
}

function detail(g: Game) {
  const b = g.builder,
    p = b.pen
  if (b.sides) return splitPanel(b.sides)
  const depth = Array.from({ length: 5 }, (_, i) => Math.min(480, Math.max(-500, b.z - 15)) + 5 * i)
  const slices = depth
    .map((z) => {
      const a = z === p.front,
        back = p.mirror && z === p.back,
        paired = p.both && z === p.back - 10
      const has = b.value.nodes.some((n) => n.z === z)
      return `<button data-action="plane:${z}" class="${a || paired ? 'active' : back ? 'second' : ''}" data-tip="Draw at Z = ${z} m"><i>${a ? 'A' : back ? 'B' : paired ? 'C' : has ? '●' : '·'}</i><span>${z}</span></button>`
    })
    .join('')
  const line = (name: string, text: string) =>
    `<div class="row"><span class="grow">${text}</span>${tool(name + '-', 'Minus', 'Move back')}<b>${name === 'a' ? p.front : p.back} m</b>${tool(name + '+', 'Plus', 'Move forward')}</div>`
  return `<section class="dock advanced"><div class="row"><b class="grow">Build planes</b>${tool('detail', 'X', 'Close')}</div>
    ${allowance(g.level, 'hydraulic', b.rules) ? button('split-sides', '<span class="grow">Split sides</span>' + icon('ChevronRight'), 'Split', 'soft split-edit') : ''}
    <div class="depth-picker" aria-label="Drawing depth in metres">${slices}</div>
    ${line('a', 'Front A')}${line('b', 'Back B')}
    <div class="row">${button('width', '10 m lane', undefined, 'soft')}${button('reset', 'Defaults', undefined, 'soft')}</div>
    <div class="options">
    ${button('mirror', 'Mirror', 'FlipHorizontal2', p.mirror ? 'active' : '')}${button('cross', 'X braces', 'X', p.cross && p.mirror ? 'active' : '', !p.mirror || !metal(p.mat))}
    ${button('thin', 'Thin', 'Minus', p.thin ? 'active' : '', !metal(p.mat))}${button('backgrid', 'Rear grid', 'Grid2X2', b.backGrid && p.mirror ? 'active' : '', !p.mirror)}
    </div><div class="row"><span class="grow">Road</span>${button('road', { auto: 'Auto', on: 'Always', off: 'Never' }[p.road], 'ChevronRight', 'soft')}</div>
    <small>${p.mirror ? escape(g.key('narrow') + ' / ' + g.key('wide')) + ' change width. Shift moves both planes. Ctrl moves B.' : 'Click a joint, choose another depth above, then place the other end.'}</small></section>`
}
function trackPicker(g: Game) {
  const b = g.builder,
    middle = b.middle
  if (middle === undefined) return ''
  const info = trackInfo(b.value, middle, g.level.span)
  const match = !b.advanced ? matchTrack(g.level, b.value, middle, b.rules) : undefined
  const strip = (lane: 'front' | 'back') =>
    '<span class="track-strip">' +
    info[lane].decks
      .map(([a, c]) => '<i style="left:' + 100 * a + '%;width:' + 100 * (c - a) + '%"></i>')
      .join('') +
    '</span>'
  const pick = (mode: Track, label: string, tooltip: string) =>
    '<button class="' +
    (b.track === mode ? 'active' : '') +
    '" data-action="lane-' +
    mode +
    '" data-tip="' +
    escape(tooltip + ' · ' + g.key('tracks')) +
    '" aria-pressed="' +
    (b.track === mode) +
    '">' +
    (mode === 'both' ? icon('Layers', 15) : '') +
    label +
    (mode === 'both' ? '' : strip(mode)) +
    '</button>'
  return (
    '<div class="dock lane"><div class="row">' +
    pick('both', 'Both', 'Build both tracks together') +
    pick('front', 'Front', 'Front track · the bar shows the deck') +
    pick('back', 'Back', 'Back track · the bar shows the deck') +
    '</div>' +
    (match && (!g.level.original || match.edit.ok)
      ? button(
          'match-track',
          'Copy to ' + match.target + (match.edit.ok ? ' · +' + money(match.edit.price) : ''),
          'Copy',
          'soft',
          false,
          match.edit.ok ? 'Duplicate the track in a single step' : match.edit.error,
        )
      : '') +
    '</div>'
  )
}
function repairKey(g: Game) {
  const { builder: b, level: l } = g
  if (!l.original || b.advanced) return ''
  const original = l.original.edges
  const retained = b.value.edges.filter((e) => e.origin)
  const count = (role: (typeof original)[number]['origin']) =>
    retained.filter((e) => e.origin === role).length
  return `<section class="dock repair-key">
    <button class="row" data-action="repair-view" aria-pressed="${b.repairView}" data-tip="Toggle original parts and material colours">${icon('Wrench', 16)} Repair view ${icon(b.repairView ? 'Eye' : 'EyeOff', 16)}</button>
    ${
      b.repairView
        ? `<div><span class="row"><i></i>Original <b>${retained.length} / ${original.length}</b></span>
      ${original.some((e) => e.origin === 'protected') ? `<span class="row locked">${icon('LockKeyhole', 12)} Protected <b>${count('protected')}</b></span>` : ''}
      ${original.some((e) => e.origin === 'salvage') ? `<span class="row mint">${icon('RefreshCw', 12)} Salvageable <b>${count('salvage')}</b></span>` : ''}
      <small>Only new work costs money.</small></div>`
        : ''
    }
  </section>`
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
      const active = p.mat === m && !b.split && !b.sides
      const note = m === 'hydraulic' ? (p.push ? 'Push' : 'Pull') : name
      return `<button class="material ${active ? 'chosen' : ''}" data-action="mat:${i}" aria-label="${name}" data-tip="${name} · $${properties[m].cost}/m${m === 'hydraulic' ? ' · Click again to reverse' : m === 'stone' ? ' · Compression only · Under ' + properties.stone.limit + ' m' : ''}">
      <kbd>${i + 1}</kbd>${materialIcon(m, p.push)}<span>${note}${stock}</span>
    </button>`
    })
    .join('')
  const lane = b.sides ? '' : trackPicker(g)
  const repair = repairKey(g)
  const roadHint =
    p.mat === 'heavy' || p.road === 'off' || (p.road === 'auto' && !p.mirror)
      ? 'Beams only'
      : p.road === 'on'
        ? 'Road mode'
        : 'Auto road'
  const modeInfo = b.sides
    ? `${b.sides.joints.length > 1 ? 'Linked' : 'Single'} · Z ${b.sides.joints.map((n) => n.z).join(' / ')} m`
    : `${p.both ? 'Both tracks' : p.mirror ? 'Mirrored' : 'Single'} · Z ${b.start && b.start.z !== b.z ? b.start.z + ' → ' : ''}${b.z} m ${metal(p.mat) ? ' · ' + roadHint : p.mat === 'stone' ? ' · Compression only' : ''}`
  return `${
    g.playtest || lane || repair || b.advanced
      ? `<div class="build-side">
    ${g.playtest ? button('return', 'Back to editor', 'ArrowLeft', 'dock return-editor') : ''}
    ${lane}${repair}
    ${b.advanced ? detail(g) : ''}</div>`
      : ''
  }
    <div class="build-tools">
      <div class="row dock history">${tool('undo', 'Undo2', 'Undo · ' + g.key('undo'), false, !b.canUndo)}${tool('redo', 'Redo2', 'Redo · ' + g.key('redo'), false, !b.canRedo)}<i></i>${l.original ? tool('clear', 'RotateCcw', 'Restore original bridge') : tool('clear', 'Trash2', 'Clear bridge', false, !b.value.edges.length)}</div>
      <div class="row dock materials">${order}${allowance(l, 'hydraulic', b.rules) ? button('split', 'Split', 'Split', 'material ' + (b.split || b.sides ? 'chosen' : ''), false, 'Split joint · ' + g.key('split') + ' · Shift-click a split to assign sides') : ''}</div>
      <div class="row dock precision">${button('fine', b.gridSize + ' m', 'Grid2X2', b.fine ? 'active' : '', false, 'Toggle fine grid · ' + g.key('fine'))}${tool('grid', b.grid ? 'Eye' : 'EyeOff', 'Show grid', b.grid)}${tool('detail', 'Layers', 'Advanced tools · ' + g.key('detail'), b.advanced)}</div>
    </div>
    <div class="row statusbar"><span class="row" id="cursor-readout">${icon('Crosshair', 15)} X — &nbsp; Y —</span>
      <span class="row mode-info">${modeInfo}</span>
      <span class="grow"></span><span id="pointer-tip">${b.sides ? 'Click a split to assign sides · Right-click to finish' : b.pasting ? 'Click to paste · ' + escape(g.key('flip')) + ' flip · Right-click to stop' : b.split ? 'Click a joint to split or join · Right-click to finish' : b.curveEnd ? 'Click to set sag · Right-click to cancel' : p.mat === 'main' ? (b.start ? 'Choose the other end' : 'Choose a starting joint') : b.start ? 'Left-click to build · Right-click to finish' : 'Left-click to build · Right-click to remove'}</span>
      <span>Scroll to zoom</span></div>
    ${b.selection.length || b.pasting ? `<div class="row dock selection">${b.pasting ? button('flip', 'Flip', 'FlipHorizontal2', 'soft') : button('copy', 'Copy', 'Copy', 'soft') + button('delete', 'Delete', 'Trash2', 'soft')}${tool('cancel', 'X', 'Cancel')}</div>` : ''}
    `
}
export function phaseLabel(g: Game) {
  const s = g.sim!,
    p = s.current
  if (s.won) return s.skipped ? 'Run ended' : 'Passed'
  if (s.blocked) return 'Impact'
  if (s.waiting) return s.tick < s.requestTick ? 'Self-weight' : 'Dispatching'
  if (!p) return 'Self-weight'
  if (p.type === 'open') return 'Opening'
  if (p.type === 'close') return 'Closing'
  if (p.type === 'quake') return 'Earthquake'
  if (s.lift) {
    const c = s.lift.convoy
    return c.lift!.to > c.targets[c.index].y ? 'Lifting vehicle' : 'Lowering vehicle'
  }
  if (p.type !== 'traffic') return 'Testing'
  const vehicles = p.groups.map((i) => g.level.groups[i].type)
  if (vehicles.length === 1) return vehicleSpecs[vehicles[0]].name
  return vehicles.length + (vehicles.every(rail) ? ' trains' : ' vehicles')
}
function waitingFor(g: Game) {
  const s = g.sim!
  if (s.manual) return 'Phases are held in Experiments'
  if (s.current?.type === 'close' || (s.lift?.convoy.lift?.drive === 'close' && s.bridge.splits.length))
    return 'Waiting for the marked joint to lock'
  if (s.lift) {
    if (!s.bridge.links.some((l) => l.kind === 'hydraulic' && !l.broken))
      return 'The lift needs working hydraulic arms'
    if (!s.lift.powered) return 'Check the lift sequence. The arms are already in position.'
    return 'Keep the vehicle on the platform and align it at Y ' + s.lift.convoy.lift!.to + ' m'
  }
  const arriving = s.traffic.find((c) => c.lift)
  if (arriving)
    return 'The driver needs a level deck at the lift stop · Y ' + arriving.targets[arriving.index].y + ' m'
  return 'Waiting for traffic to reach the next flag'
}
function test(g: Game) {
  const s = g.sim!,
    t = g.clock
  const crack = s.firstBreak,
    damage = g.damage
  const hit = s.collision
  const obstruction = hit?.vehicle && s.design.edges.find((e) => e.id === hit.link.edge)
  const impact = hit?.vehicle
    ? `<p>${vehicleSpecs[hit.vehicle].name} hit the ${obstruction ? partName(s.design, obstruction).toLowerCase() : 'bridge'} at ${(hit.tick / 50).toFixed(2)} s.</p>
    ${g.experiment ? '' : button('impact', 'Replay impact', 'RotateCcw', 'soft')}`
    : ''
  const controls =
    tool('slow', 'Hourglass', 'Quarter speed · ' + g.key('slow'), t.rate === 0.25) +
    tool(
      'pause',
      t.paused ? 'Play' : 'Pause',
      t.paused ? 'Resume · ' + g.key('pause') : 'Pause · ' + g.key('pause'),
      t.paused,
    ) +
    (t.paused ? tool('step', 'StepForward', 'Advance 0.02 s · ' + g.key('step')) : '') +
    tool('fast', 'FastForward', 'Fast forward · ' + g.key('speed'), t.rate === 4)
  const view =
    button('plain', 'Off', undefined, g.load === 'off' ? 'active' : '') +
    button('live', 'Live', undefined, g.load === 'live' ? 'active' : '') +
    button('peak', 'Peak', undefined, g.load === 'peak' ? 'active' : '')
  return `<div class="row test-tools">
    <div class="dock time-control row">${controls}<b>${t.paused ? 'Paused' : (t.rate === 0.25 ? '¼' : t.rate) + '×'}</b><i></i><span id="time">0.00 s</span></div>
    <div class="dock stats">
      <span class="eyebrow">${s.phase ? 'Phase ' + Math.min(g.level.phases.length, s.phase) + ' / ' + g.level.phases.length : 'Bridge test'}<span id="traffic-quake" hidden> · Quake</span></span>
      <b id="phase-name">${phaseLabel(g)}</b><small id="distance"></small>
      ${!s.won && (s.driver || s.manual) ? '<small class="mint">' + [s.driver && 'Driving', s.manual && 'Phases held'].filter(Boolean).join(' · ') + '</small>' : ''}
    </div>
    <div class="dock loads"><div class="row"><span class="grow">Stress</span><b id="maximum">0%</b></div><div class="row segment">${view}</div></div>
    </div>
    ${g.load !== 'off' ? '<div class="legend dock row"><b></b> Compression <i></i> Tension</div>' : ''}
    ${
      crack || s.collision
        ? `<div class="dock failure"><div class="row"><strong class="grow">${icon('TriangleAlert', 17)} ${s.blocked ? 'Test failed' : crack ? '<span id="damage-count">' + s.breaks + ' broken</span>' : 'Collision'}</strong>${button('build', 'Repair', 'Hammer', 'text')}</div>
      ${impact}
      ${crack ? '<p>First crack at ' + (crack.tick / 50).toFixed(2) + ' s. ' + (damage?.load === 'open joint' ? 'Stone joint pulled apart' : (damage?.part ?? 'Member') + ' under ' + (crack.link!.stress < 0 ? 'compression' : 'tension')) + '.</p>' : ''}
      ${crack && !g.experiment ? button('rewind', hit?.vehicle ? 'Replay first crack' : 'Replay in slow motion', 'RotateCcw', 'soft') : ''}
      ${hit && !hit.vehicle ? '<p>Hull impact at ' + (hit.tick / 50).toFixed(2) + ' s. Check the ship clearance.</p>' + (!g.experiment ? button('impact', 'Replay impact', 'Ship', 'soft') : '') : ''}
      ${(g.record.failed ?? 0) > 1 && !g.tutorial && g.hint < 0 ? button('hint', 'Show a hint', 'Lightbulb', 'text') : ''}</div>`
        : ''
    }
    ${s.stalled && s.current?.type !== 'quake' ? '<div class="dock stalled">' + waitingFor(g) + '</div>' : ''}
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
    <small>Shift-drag a joint to pull it. Use ${escape(['up', 'left', 'down', 'right'].map((k) => g.settingsData.shortcuts[k as 'up'].toUpperCase()).join(''))} to drive the first vehicle.</small></div>`
}
export function play(g: Game) {
  return top(g) + cameraTools(g) + hint(g) + clearanceTools(g) + (g.screen === 'build' ? build(g) : test(g))
}
