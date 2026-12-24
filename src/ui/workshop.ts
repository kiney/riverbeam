import {
  addRoute,
  inspect,
  readLevel,
  removeRoute,
  resetAnchors,
  resizeLevel,
  setBank,
  useTemplate,
  type Section,
} from '../core/author'
import {
  biomes,
  clamp,
  decorTypes,
  materials,
  point,
  properties,
  rail,
  round,
  vehicleSpecs,
  type Level,
  type Material,
  type Phase,
  type Point,
  type VehicleType,
} from '../core/model'
import { routeName, traffic } from '../core/levels'
import { departure } from '../core/alignment'

import type { Game } from '../game/game'
import { button, escape, field, heading, icon, money, select, toggle, tool, type Icon } from './bits'
import { palettes } from '../view/sky'
import { cameraTools } from './screens'
import { modeButton } from './clearance'

export function library(g: Game) {
  return `<div class="screen shade"><div class="catalog">
    <header class="row">${button('home', 'Back', 'ArrowLeft', 'soft')}${modeButton(g)}<span class="grow"></span>
      ${button('sandbox', 'Sandbox', 'Blocks', 'soft')}${button('import', 'Import level', 'Upload', 'soft')}${button('new', 'Create level', 'Plus', 'primary')}</header>
    <div class="level-intro">${heading('Level editor', 'My crossings')}<p>Create a river valley, set its traffic and test your own challenge.</p></div>
    ${
      !g.library.levels.length
        ? `<div class="empty dock">${icon('PencilRuler', 44)}<h3>Build a new crossing</h3><p>Start with a blank valley or remix any campaign crossing.</p>${button('new', 'Create level', 'Plus', 'primary')}</div>`
        : '<div class="local-list">' +
          g.library.levels
            .map((l, i) => {
              const best = g.library.verified(l)
              return `<div class="row dock local"><div class="grow"><b>${escape(l.name || 'Untitled crossing')}</b><p>${escape(l.author || l.biome)} · ${l.span} m · ${money(l.budget)} · ${best ? 'Verified' : 'Draft'}</p></div>
        ${button('custom:' + i, 'Play', 'Play', 'soft')}${button('edit:' + i, 'Edit', 'PencilRuler', 'soft')}${tool('export:' + i, 'Download', 'Export verified level', false, !best)}${tool('clone:' + i, 'Copy', 'Duplicate')}${tool('remove:' + i, 'Trash2', 'Delete')}</div>`
            })
            .join('') +
          '</div>'
    }
  </div></div>`
}
const sections: [Section, Icon, string][] = [
  ['basics', 'Settings2', 'Rules'],
  ['terrain', 'Mountain', 'Terrain'],
  ['anchors', 'Waypoints', 'Anchors'],
  ['vehicles', 'TrainFront', 'Traffic'],
  ['phases', 'Route', 'Phases'],
  ['scenery', 'Trees', 'Scenery'],
]
const numberField = (name: string, label: string, v: number, min: number, max: number, step = 1) =>
  field(name, label, v, 'number', 'min="' + min + '" max="' + max + '" step="' + step + '"')
const opts = (xs: readonly string[]) => xs.map((v) => [v, v] as [string, string])
const coords = (type: string, p: Point) =>
  `<div class="row triples">${numberField(type + '.x', 'X', p.x, -800, 1200, 0.5)}${numberField(type + '.y', 'Height', p.y, -120, 180, 0.5)}${numberField(type + '.z', 'Depth', p.z, -500, 500, 0.5)}</div>`
const types = Object.entries(vehicleSpecs)
  .filter(([id]) => id !== 'wagon')
  .map(([id, t]) => [id, t.name] as [string, string])
function controls(g: Game) {
  const w = g.workshop!,
    l = w.value
  switch (w.section) {
    case 'basics':
      return `
      ${field('name', 'Level name', l.name, 'text', 'maxlength="60"')}${field('author', 'Author', l.author, 'text', 'maxlength="60"')}
      ${field('brief', 'Briefing', l.brief, 'text', 'maxlength="350"')}
      <div class="row">${numberField('span', 'Gap (m)', l.span, 10, 400, 5)}${numberField('budget', 'Budget ($)', l.budget, 0, 1000000)}</div>
      ${select('biome', 'Landscape', l.biome, opts(biomes))}
      <div class="row triples">${numberField('water', 'Water', l.water, -100, 60, 0.5)}${numberField('wind', 'Wind', l.wind, -30, 30, 0.5)}${numberField('current', 'Current', l.current, -20, 20, 0.5)}</div>
      <h4>Materials</h4>
      <div class="fields">${materials.map((m) => numberField('stock.' + m, properties[m].name, l.stock[m] ?? 0, 0, 10000)).join('')}</div>
      <p>0 disables a material. Use 10,000 for a practically unlimited supply.</p>
      ${numberField('target', 'Savings goal ($) · 0 to disable', l.target ?? 0, 0, l.budget)}
      <div class="row"><h4 class="grow">Hints</h4>${button('tip+', 'Add', 'Plus', 'soft', l.tips.length >= 8)}</div>
      ${l.tips.map((t, i) => '<div class="row">' + field('tip.' + i, 'Hint ' + (i + 1), t, 'text', 'maxlength="350"') + tool('tip-:' + i, 'Trash2', 'Remove hint') + '</div>').join('')}`
    case 'terrain':
      return `
      <h3>Sculpt terrain</h3><p>Drag on the ground to paint. Each stroke is one undo step. Pan with the middle button.</p>
      <div class="row">${numberField('bank.0', 'West bank (m)', l.banks?.[0] ?? 0, -40, 120, 2.5)}${numberField('bank.1', 'East bank (m)', l.banks?.[1] ?? 0, -40, 120, 2.5)}</div>
      ${select('w.brush', 'Brush', w.brush, [
        ['raise', 'Raise'],
        ['lower', 'Lower'],
        ['flatten', 'Set height'],
        ['reset', 'Restore original'],
      ])}
      ${numberField('w.radius', 'Radius (m)', w.radius, 5, 50, 5)}
      ${w.brush === 'flatten' ? numberField('w.floor', 'Height (m)', w.floor, -120, 120, 0.5) : numberField('w.power', 'Strength (m)', w.power, 1, 25)}
      ${button('sample', w.sampling ? 'Click terrain to sample…' : 'Pick height from terrain', 'Crosshair', w.sampling ? 'active' : 'soft')}
      ${numberField('water', 'Waterline (m)', l.water, -100, 60, 0.5)}
      ${toggle('bands', 'Elevation colors', !!l.bands, 'Tint the ground by its height in metres.')}
      ${l.bands ? '<div class="fields">' + l.bands.map((v, i) => field('band.' + i, ['Below −10 m', '−10 to 5 m', '5 to 25 m', '25 m and up'][i], '#' + v.toString(16).padStart(6, '0'), 'color')).join('') + '</div>' : ''}
      ${button('reset-land', 'Reset terrain', 'RotateCcw', 'soft')}`
    case 'anchors':
      return `
      <h3>Fixed anchors</h3><p>Click a grid point to place an anchor. Right-click to remove it. Only anchors support new beams.</p>
      ${numberField('w.mirrorZ', 'Drawing plane Z', w.mirrorZ, -500, 500, 5)}
      ${toggle('pair', 'Mirror across lane', w.mirror, 'Add a second anchor 10 m behind the first.')}
      ${
        l.anchors.length
          ? select(
              'w.anchor',
              'Selected anchor',
              w.anchor,
              l.anchors.map((p, i) => [i, i + 1 + ' · ' + p.x + ', ' + p.y + ', ' + p.z]),
            ) +
            coords('anchor', l.anchors[w.anchor]) +
            button('delete-anchor', 'Remove anchor', 'Trash2', 'soft')
          : ''
      }
      ${button('bank-anchors', 'Restore bank anchors', 'RotateCcw', 'soft')}`
    case 'vehicles': {
      const v = l.groups[w.vehicle]
      const event = v?.points[w.waypoint]?.event
      return `<div class="row"><h3 class="grow">Traffic</h3>${button('add-route', 'Add', 'Plus', 'soft', l.groups.length >= 16)}</div>
        ${
          v
            ? `
        ${select(
          'w.vehicle',
          'Vehicle group',
          w.vehicle,
          l.groups.map((g, i) => [i, i + 1 + ' · ' + routeName(g)]),
        )}
        ${select('vehicle', 'Vehicle', v.type, types)}
        ${select('heading', 'Start direction', v.heading, [
          [0, 'East  +X'],
          [1, 'South  +Z'],
          [2, 'West  −X'],
          [3, 'North  −Z'],
        ])}
        ${
          rail(v.type)
            ? `<div class="row"><b class="grow">Wagons · ${v.wagons.length}</b>${tool('wagon-', 'Minus', 'Remove last wagon', false, !v.wagons.length)}${tool('wagon+', 'Plus', 'Add wagon', false, v.wagons.length >= 12)}</div>
        ${v.wagons
          .map((m, i) =>
            select(
              'wagon.' + i,
              'Wagon ' + (i + 1),
              m,
              [...new Set([150000, 200000, 250000, 400000, m])]
                .sort((a, b) => a - b)
                .map((v) => [v, v.toLocaleString('en-US')]),
            ),
          )
          .join('')}`
            : ''
        }
        <div class="row">${button('reverse-route', 'Reverse', 'FlipHorizontal2', 'soft')}${button('clone-route', 'Duplicate', 'Copy', 'soft', l.groups.length >= 16)}</div>
        <h4>Route</h4><p>Click in the valley to move the selected point. The first point sets the start.</p>
        ${select(
          'w.waypoint',
          'Point',
          w.waypoint,
          v.points.map((p, i) => [i, (i ? 'P' + i : 'Start') + ' · ' + p.x + ', ' + p.y + ', ' + p.z]),
        )}
        ${coords('point', v.points[w.waypoint])}
        ${
          event || (v.type !== 'ship' && w.waypoint > 0 && w.waypoint < v.points.length - 1)
            ? select('event', 'At this point', event?.type ?? 'none', [
                ['none', 'Drive through'],
                ['lift', 'Hydraulic stop'],
                ['quake', 'Trigger earthquake'],
              ])
            : ''
        }
        ${
          event?.type === 'lift'
            ? `<div class="row">${select('drive', 'Hydraulics', event.drive, [
                ['open', 'Open'],
                ['close', 'Close'],
              ])}${numberField('landing', 'Exit height (m)', event.to, -120, 180, 0.5)}</div>
             <p>The driver stops on the deck. All arms move together, then the driver continues at the exit height.</p>`
            : event?.type === 'quake'
              ? numberField('shock', 'Strength', event.strength + 1, 1, 8)
              : ''
        }
        <div class="row">${button('point+', 'Add point', 'Plus', 'soft', v.points.length >= 80)}${tool('point-', 'Trash2', 'Remove point', false, v.points.length <= 2)}</div>
        ${button('remove-route', 'Remove group', 'Trash2', 'soft')}`
            : '<p>Add a vehicle, then choose its route.</p>'
        }`
    }
    case 'phases':
      return `
      <div class="row"><h3 class="grow">Sequence</h3>${button('phase+', 'Add', 'Plus', 'soft', l.phases.length >= 32)}</div>
      <p>Groups in a traffic phase start together. Bridge motion carries on between phases.</p>
      <div class="row sequence">${l.phases.map((p, i) => button('phase-focus:' + i, String(i + 1), p.type === 'traffic' ? 'Route' : p.type === 'open' ? 'ArrowUp' : p.type === 'close' ? 'ArrowDown' : 'Activity', 'soft', false, 'Phase ' + (i + 1) + ' · ' + p.type)).join(icon('ChevronRight', 12))}</div>
      ${l.phases
        .map(
          (p, i) => `<div class="phase">
        <div class="row"><b class="grow">Phase ${i + 1}</b>${tool('phase-up:' + i, 'ArrowUp', 'Move earlier', false, i === 0)}${tool('phase-down:' + i, 'ArrowDown', 'Move later', false, i === l.phases.length - 1)}${tool('phase-delete:' + i, 'Trash2', 'Delete phase')}</div>
        ${select('phase.' + i, '', p.type, [
          ['traffic', 'Traffic'],
          ['open', 'Open bridge'],
          ['close', 'Close bridge'],
          ['quake', 'Earthquake'],
        ])}
        ${p.type === 'traffic' ? l.groups.map((v, j) => toggle('include:' + i + ':' + j, j + 1 + ' · ' + routeName(v), p.groups.includes(j))).join('') : p.type === 'quake' ? numberField('strength.' + i, 'Strength', p.strength + 1, 1, 8) : ''}
        </div>`,
        )
        .join('')}`
    case 'scenery': {
      const obj = l.decor[w.decor]
      return `<h3>Scenery</h3><p>Click the ground to add an object or select an existing one. Right-click to remove. Scenery cannot support a bridge.</p>
        ${select('w.decorKind', 'Object', w.decorKind, opts(decorTypes))}
        <div class="row">${numberField('w.decorSize', 'Scale', w.decorSize, 0.25, 5, 0.25)}${button('rotate-new', 'Turn 45°', 'RotateCw', 'soft')}</div>
        ${
          obj
            ? `<h4>Selected object</h4>${select(
                'w.decor',
                'Object',
                w.decor,
                l.decor.map((o, i) => [i, i + 1 + ' · ' + o.kind]),
              )}
        ${coords('decor', obj)}${numberField('size', 'Scale', obj.size, 0.25, 5, 0.25)}
        <div class="row">${button('rotate', 'Turn 45°', 'RotateCw', 'soft')}${button('remove-object', 'Remove', 'Trash2', 'soft')}</div>`
            : ''
        }`
    }
  }
}

export function editor(g: Game) {
  const w = g.workshop!,
    l = w.value
  const { errors, warnings } = inspect(l)
  const solved = !!g.library.verified(l)
  return `<header class="hud-top row">
    <div class="row dock mission">${tool('library', 'ArrowLeft', 'My crossings')}<div><small>Level editor</small><strong>${escape(l.name || 'Untitled')}</strong></div></div>
    <span class="grow"></span>${modeButton(g)}
    <div class="row dock run-actions">${tool('undo', 'Undo2', 'Undo', false, !w.canUndo)}${tool('redo', 'Redo2', 'Redo', false, !w.canRedo)}
      ${tool('save-editor', 'Save', 'Save level · F9')}${tool('export', 'Download', 'Export after a successful test', false, !solved)}${button('trial', 'Build & test', 'Hammer', 'primary', !!errors.length)}</div></header>
    <div class="dock workshop">
      <nav class="tabs">${sections.map(([key, i, name]) => button('section:' + key, name, i, w.section === key ? 'active' : '')).join('')}</nav>
      <div class="author-body">${controls(g)}</div>
      <div class="validation ${errors.length ? 'bad' : ''}">${errors.length || warnings.length ? icon('TriangleAlert', 16) + escape([...errors, ...warnings].join(' ')) : icon('Check', 16) + (solved ? 'Test passed · Ready to export' : g.library.saved ? 'Draft saved in this browser' : 'Unable to save draft')}</div>
    </div>${cameraTools(g)}
    <div class="statusbar row"><span class="grow"></span><span>Middle drag to pan</span><span>Shift + middle drag to orbit</span><span>Scroll to zoom</span></div>`
}

export function authorAction(g: Game, id: string, i: number, j: number) {
  const level = g.library.levels[i]
  switch (id) {
    case 'custom':
      g.play(level, 'custom')
      return
    case 'edit':
      g.edit(level)
      return
    case 'clone':
      g.edit(useTemplate(level))
      return
    case 'remove':
      g.ask('Delete this level?', level.name + ' and all its designs will be removed.', 'Delete', () => {
        g.library.remove(level)
        g.levels('custom')
      })
      return
    case 'import': {
      const input = document.createElement('input')
      input.type = 'file'
      input.accept = '.json'
      input.onchange = async () => {
        const file = input.files?.[0]
        if (!file) return
        try {
          if (file.size > 1500000) throw new Error()
          const l = readLevel(await file.text())
          g.edit(l)
        } catch {
          g.ui.notice('Choose a valid Riverbeam level file under 1.5 MB.')
        }
      }
      input.click()
      return
    }
    case 'export':
      if (g.screen === 'library') g.level = level
      g.export()
      return
    case 'trial':
      g.trial()
      return
  }
  const w = g.workshop!
  if (!w) return
  const v = w.vehicle
  switch (id) {
    case 'save-editor':
      g.library.store(w.value)
      g.ui.notice(g.library.saved ? 'Level saved' : 'Storage is full.')
      return
    case 'pair':
      w.mirror = !w.mirror
      break
    case 'rotate-new':
      w.decorAngle = (w.decorAngle + Math.PI / 4) % (Math.PI * 2)
      g.ui.notice('Angle ' + Math.round((w.decorAngle * 180) / Math.PI) + '°')
      break
    case 'sample':
      w.sampling = !w.sampling
      g.ui.render()
      return
    case 'phase-focus':
      document.querySelectorAll('.author-body .phase')[i]?.scrollIntoView({ block: 'nearest' })
      return
    case 'reverse-route':
      w.update((l) => {
        const route = l.groups[v]
        route.points.reverse()
        for (const p of route.points)
          if (p.event?.type === 'lift') {
            const entry = p.y
            p.y = p.event.to
            p.event.to = entry
            p.event.drive = p.event.drive === 'open' ? 'close' : 'open'
          }
        route.heading = (route.heading + 2) % 4
        w.waypoint = 0
      })
      break
    case 'clone-route':
      w.update((l) => {
        const index = l.groups.push(structuredClone(l.groups[v])) - 1
        if (l.phases.length < 32) l.phases.push(traffic(index))
        w.vehicle = index
        w.waypoint = 0
      })
      break
    case 'bands':
      w.update((l) => {
        const p = palettes[l.biome]
        l.bands = l.bands ? undefined : [p.stone, p.grass, p.rock, p.snow]
      })
      break
    case 'tip+':
      w.update((l) => l.tips.push(''))
      break
    case 'tip-':
      w.update((l) => l.tips.splice(i, 1))
      break
    case 'add-route':
      w.update((l) => addRoute(l))
      w.vehicle = w.value.groups.length - 1
      w.waypoint = 0
      break
    case 'remove-route':
      w.update((l) => removeRoute(l, v))
      break
    case 'point+':
      w.update((l) => {
        const a = l.groups[v].points,
          idx = w.waypoint,
          p = departure(a[idx]),
          next = a[idx + 1]
        if (next) a.splice(idx + 1, 0, point((p.x + next.x) / 2, (p.y + next.y) / 2, (p.z + next.z) / 2))
        else {
          const prev = a[idx - 1],
            len = Math.hypot(p.x - prev.x, p.z - prev.z) || 1
          a.push(
            point(
              clamp(p.x + round(((p.x - prev.x) * 10) / len, 0.5), -800, 1200),
              p.y,
              clamp(p.z + round(((p.z - prev.z) * 10) / len, 0.5), -500, 500),
            ),
          )
        }
        w.waypoint = idx + 1
      })
      break
    case 'point-':
      w.update((l) => l.groups[v].points.splice(w.waypoint, 1))
      break
    case 'wagon+':
      w.update((l) => l.groups[v].wagons.push(250000))
      break
    case 'wagon-':
      w.update((l) => l.groups[v].wagons.pop())
      break
    case 'phase+':
      w.update((l) => l.phases.push(traffic()))
      break
    case 'phase-up':
    case 'phase-down':
      w.update((l) => {
        const idx = i + (id === 'phase-up' ? -1 : 1)
        l.phases.splice(idx, 0, ...l.phases.splice(i, 1))
      })
      break
    case 'phase-delete':
      w.update((l) => l.phases.splice(i, 1))
      break
    case 'include':
      w.update((l) => {
        const p = l.phases[i]
        if (p.type === 'traffic')
          p.groups = p.groups.includes(j) ? p.groups.filter((v) => v !== j) : [...p.groups, j]
      })
      break
    case 'reset-land':
      w.update((l) => (l.heights = {}))
      break
    case 'bank-anchors':
      w.update(resetAnchors)
      break
    case 'delete-anchor':
      w.update((l) => l.anchors.splice(w.anchor, 1))
      break
    case 'rotate':
      w.update((l) => (l.decor[w.decor].angle = (l.decor[w.decor].angle + Math.PI / 4) % (Math.PI * 2)))
      break
    case 'remove-object':
      w.update((l) => l.decor.splice(w.decor, 1))
      break
    default:
      return
  }
  g.refreshEditor()
  if (id === 'tip+')
    document
      .querySelector<HTMLInputElement>('[data-field="tip.' + (w.value.tips.length - 1) + '"]')
      ?.focus()
  if (['add-route', 'remove-route', 'wagon+', 'wagon-', 'reverse-route', 'clone-route'].includes(id))
    section(g, w.section)
}

export function section(g: Game, key: Section) {
  const w = g.workshop!
  w.section = key
  w.sampling = false
  g.world.stage(key === 'vehicles' ? w.value.groups[w.vehicle] : undefined)
  g.lens.go(g.lens.editorView(w.value, key))
  g.world.dirty = true
  g.ui.render()
}
export function authorChange(g: Game, name: string, value: string) {
  const w = g.workshop!
  const [field, k] = name.split('.'),
    n = +value
  if (field === 'w') {
    if (['brush', 'decorKind'].includes(k)) Object.assign(w, { [k]: value })
    else Object.assign(w, { [k]: n })
    if (k === 'vehicle') {
      w.waypoint = 0
      g.world.stage(w.value.groups[w.vehicle])
    }
    w.normalize()
    g.ui.render()
    return
  }
  w.update((l: Level) => {
    const route = l.groups[w.vehicle]
    switch (field) {
      case 'name':
      case 'brief':
      case 'author':
        l[field] = value
        break
      case 'band':
        if (l.bands) l.bands[+k] = Number.parseInt(value.slice(1), 16)
        break
      case 'tip':
        l.tips[+k] = value
        break
      case 'target':
        l.target = n || undefined
        break
      case 'water':
      case 'current':
      case 'wind':
      case 'budget':
        if (field === 'budget' && l.target && l.target > n) l.target = n || undefined
        if (field === 'water')
          for (const v of l.groups) if (v.type === 'ship') for (const p of v.points) p.y = n
        l[field] = n
        break
      case 'span':
        resizeLevel(l, round(n, 5))
        break
      case 'bank':
        setBank(l, k === '0' ? 0 : 1, round(n, 2.5))
        break
      case 'biome':
        l.biome = value as Level['biome']
        break
      case 'stock':
        l.stock[k as Material] = n
        break
      case 'anchor':
        l.anchors[w.anchor][k as keyof Point] = round(n, k === 'z' ? 5 : 2.5)
        break
      case 'point':
        route.points[w.waypoint][k as keyof Point] = n
        break
      case 'event': {
        const p = route.points[w.waypoint]
        if (value === 'lift') p.event = { type: 'lift', drive: 'open', to: p.y + (p.y <= 170 ? 10 : -10) }
        else if (value === 'quake') p.event = { type: 'quake', strength: 1 }
        else delete p.event
        break
      }
      case 'drive':
      case 'landing':
      case 'shock': {
        const e = route.points[w.waypoint].event
        if (e?.type === 'lift' && field === 'drive') e.drive = value === 'open' ? 'open' : 'close'
        if (e?.type === 'lift' && field === 'landing') e.to = n
        if (e?.type === 'quake' && field === 'shock') e.strength = n - 1
        break
      }
      case 'vehicle': {
        const wasShip = route.type === 'ship'
        route.type = value as VehicleType
        if (!rail(route.type)) route.wagons = []
        if (value === 'ship') {
          route.heading = 3
          route.points = [point(l.span / 2, l.water, 70), point(l.span / 2, l.water, -70)]
        } else if (wasShip) {
          route.heading = 0
          route.points = [point(-45, l.banks?.[0]), point(l.span + 45, l.banks?.[1])]
        }
        break
      }
      case 'heading':
        route.heading = n
        break
      case 'wagon':
        route.wagons[+k] = n
        break
      case 'phase':
        l.phases[+k] =
          value === 'traffic'
            ? traffic()
            : value === 'quake'
              ? { type: 'quake', strength: 0 }
              : ({ type: value } as Phase)
        break
      case 'strength': {
        const p = l.phases[+k]
        if (p.type === 'quake') p.strength = n - 1
        break
      }
      case 'decor':
        l.decor[w.decor][k as keyof Point] = n
        break
      case 'size':
        l.decor[w.decor].size = n
        break
    }
  })
  g.refreshEditor()
  if (field === 'span' || field === 'vehicle') section(g, w.section)
}
