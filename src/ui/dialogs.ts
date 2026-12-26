import { campaign, chapterSize, chapters } from '../core/levels'
import { bill, materials, properties, type Level } from '../core/model'
import { solverVersion } from '../physics/simulation'
import { modeDialog } from './clearance'
import type { Game } from '../game/game'
import { shortcuts, keys, type ActionKey } from '../game/keys'
import {
  button,
  escape,
  field,
  heading,
  icon,
  money,
  number,
  select,
  toggle,
  tool,
  vehicle,
  type Icon,
} from './bits'

function menuRow(action: string, name: string, i: Icon) {
  return `<button class="menu-action row" data-action="${action}">${icon(i)}<span class="grow">${name}</span>${icon('ChevronRight', 16)}</button>`
}
function soundModes(g: Game) {
  const { background, muted } = g.settingsData
  const selected = muted ? 'mute' : background
  const option = (value: typeof selected, label: string, symbol: Icon) =>
    `<label><input type="radio" name="sound" data-field="sound" value="${value}" ${selected === value ? 'checked' : ''}>
    ${icon(symbol, 18)}${label}${icon('Check', 16)}</label>`
  return `<fieldset class="sound-modes"><legend>Sound</legend>
    ${option('river', 'Game + river', 'Waves')}
    ${option('music', 'Game + music', 'Music')}
    ${option('none', 'Game only', 'AudioLines')}
    ${option('mute', 'Mute', 'VolumeX')}
  </fieldset>`
}
function help(g: Game) {
  const key = (name: ActionKey) => escape(g.key(name))
  return `<div class="help-list">
    <h3>Build a crossing</h3>
    <p>Click a square anchor, then a grid point. Each click extends the chain. Iron or steel along the dashed road guide makes a deck, including marked slopes. Use triangles to keep joints from folding.</p>
    <p>Each stroke builds both sides, plus thin braces on metal frames. Press ${key('cross')} to toggle X braces. The preview includes all new parts. A 20 m iron road costs $600. The same length as one beam costs $100, or $442 for a full frame.</p>
    <p>Hold Shift to keep the starting joint. Right-click once to finish a chain, then right-click a joint or beam to remove it. Select with a box on empty space. ${key('copy')} copies, ${key('flip')} flips and ${key('paste')} pastes again. Delete removes selected joints and their beams.</p>
    <h3>Test and repair</h3>
    <p>Simulate starts gravity. Start traffic dispatches the vehicles on the next whole second. ${key('test')} starts each step. Shift + ${key('test')} starts both. Press ${key('pause')} to pause or ${key('step')} to advance by 0.02 s. Esc returns to your intact design.</p>
    <p>Watch for the first crack. Red shows compression and blue shows tension. Peak holds each beam’s highest stress. A crack alone does not end a run. Every powered vehicle must reach its final flag.</p>
    <h3>Second Life</h3>
    <p>Repair view shows original parts in grey, protected parts in gold and reusable parts in mint. Right-click a mint part to return it to stock. Installing it elsewhere costs the normal rate. Restore the original bridge with the circular arrow next to Undo.</p>
    <h3>Optional clearance mode</h3>
    <p>Win in either mode to unlock the next crossing. To make a crossing easier, choose Switch to Classic in the top right of the build screen. You can keep your current bridge and try Clearance again later.</p>
    <p>Choose Clearance on the menu, map, build screen or in the editor and select Enable clearance. The cyan guide shows where vehicles travel. Open Clearance or click a red diamond to inspect a risk end-on. Click again to cycle through overlapping braces. The eye hides the guide while collisions stay active.</p>
    <p>Keep diagonals below the deck, raise the truss, or turn off X braces in Advanced tools. Remove cuts just the highlighted member. Allow room for sway. A strike by a road vehicle, locomotive or wagon fails the test. Replay the impact, then use Repair to find the member in your draft.</p>
    <h3>Space and materials</h3>
    <p>On a double crossing, Both links the tracks. Front and Back let you build separately. Press ${key('tracks')} to cycle. The two bars show road coverage. If one track is empty, Copy fills it from the other track.</p>
    <p>Scroll to zoom. Middle-drag to pan. Shift + middle-drag to orbit. ${key('up')}${key('left')}${key('down')}${key('right')} pans and arrows rotate. ${key('side')} returns to the side. In a test, drag to orbit and press 2–9 to follow a vehicle. ${key('inside')} switches to its front view.</p>
    <p>1–${materials.length} choose materials. ${key('fine')} halves grid spacing. ${key('detail')} opens plane settings. ${key('narrow')} / ${key('wide')} move the planes together or apart, Shift moves both and Ctrl moves the rear plane. Road building needs a 10 m lane. Use the road switch for inclines. To build across planes, turn Mirror off, click a joint and choose the end depth on the strip above the plane controls.</p>
    <p>Stone carries compression only. Use it for piers and arches. Pressure keeps the joints seated. If an arch spreads, push back with a buttress or pull its feet together with a cable. Use iron or steel for the deck.</p>
    <p>Cables carry tension only. Click both ends of a main cable and a third point to bend it. Use short hangers to connect its joints to the road. To make a drawbridge, split the middle joints with ${key('split')}. Select Hydraulic again to reverse the stroke.</p>
    <p>To change which half a part follows, choose Advanced tools → Split sides or Shift-click a pink diamond with Split active. Pick Left (mint), Right (orange) or Auto for each part. Auto follows the geometry, so a vertical arm normally lifts the left half. Turn off Link mirrored parts to edit one side of the road at a time.</p>
    <h3>Vehicle lifts and tremors</h3>
    <p>A gold arrow marks a lift stop. Build a level platform under the arrow. The driver brakes and the hydraulics run automatically. The vehicle stays on your deck and drives on when it settles at the marked height.</p>
    <p>Open extends every Push arm by half and shortens every Pull arm by half. Close restores their original lengths and reconnects split joints. The level briefing lists the exact stops. A quake marker triggers a tremor when the vehicle reaches it.</p>
    <p>Press ${key('help')} to reopen this guide during play. Most shortcuts can be changed in Settings.</p></div>`
}
function sequence(l: Level) {
  return l.phases
    .map((p, i) => {
      const title =
        p.type === 'traffic'
          ? p.groups.map((j) => vehicle(l.groups[j])).join(' + ')
          : p.type === 'open'
            ? 'Open the bridge'
            : p.type === 'close'
              ? 'Close and lock the bridge'
              : 'Earthquake'
      const stops =
        p.type !== 'traffic'
          ? ''
          : p.groups
              .flatMap((j) =>
                l.groups[j].points.map(({ x, y, event }) => {
                  if (!event) return ''
                  const label =
                    event.type === 'quake'
                      ? 'Earthquake'
                      : (event.drive === 'open' ? 'Open' : 'Close') + ' · Y ' + y + ' → ' + event.to + ' m'
                  return `<small class="row route-stop">${icon(event.type === 'quake' ? 'Activity' : event.to > y ? 'ArrowUp' : 'ArrowDown', 15)} X ${x} m · ${label}</small>`
                }),
              )
              .join('')
      return `<p class="row"><span class="step">${number(i + 1)}</span>${title}</p>${stops}`
    })
    .join('')
}
function content(g: Game): [string, string, string] {
  const { library: lib, settingsData: config, level: l, builder: b } = g
  const prefix = g.clearance ? 'Clearance · ' : ''
  switch (g.modal) {
    case 'clearance':
      return modeDialog(g)
    case 'pause':
      return [
        prefix + 'Riverbeam',
        l.name,
        `<div class="nav-list">${menuRow('close', 'Resume', 'Play')}${menuRow('overview', 'Level briefing', 'Flag')}
      ${g.mode === 'sandbox' ? menuRow('rules', 'Sandbox rules', 'SlidersHorizontal') : ''}
      ${g.screen === 'build' ? menuRow('clearance', g.clearance ? 'Switch to Classic' : 'Enable clearance', 'ScanLine') : ''}
      ${g.mode === 'campaign' && l === campaign[0] ? menuRow('guide', g.tutorial ? 'End tutorial' : 'Show tutorial', 'GraduationCap') : ''}
      ${g.mode === 'campaign' && l === campaign[0] ? menuRow('restart-guide', 'Restart tutorial', 'RotateCcw') : ''}
      ${menuRow('files', 'Saved designs', 'FolderOpen')}${menuRow('settings', 'Settings', 'Settings')}${menuRow('help', 'How to play', 'CircleHelp')}
      ${menuRow('return', g.playtest ? 'Back to editor' : 'Choose level', 'Map')}${menuRow('home', 'Main menu', 'Home')}</div>`,
      ]
    case 'settings':
      return [
        'Preferences',
        'Settings',
        `
      <div class="dialog-body">
      ${soundModes(g)}
      ${field('volume', 'Volume', config.volume, 'range', 'min="0" max="1" step=".01"')}
      ${select('quality', 'Graphics', config.quality, [
        ['low', 'Performance · no shadows'],
        ['medium', 'Balanced · soft shadows'],
        ['high', 'High · river reflections'],
      ])}
      ${toggle('motion', 'Motion effects', config.motion, 'Camera transitions and ambient animation.')}
      ${toggle('contrast', 'High contrast grid', config.contrast)}
      ${toggle('fps', 'FPS counter', config.fps)}
      <details id="key-list"><summary>Keyboard shortcuts</summary>
      ${keys
        .map(
          (id) =>
            `<div class="row key"><span class="grow">${shortcuts[id][0]}</span>${button('rebind:' + id, escape(g.key(id)), undefined, 'soft')}</div>`,
        )
        .join('')}
      ${button('defaults', 'Restore shortcuts', 'RotateCcw', 'soft')}</details>
      ${button('close', 'Done', 'Check', 'primary wide')}
      </div>`,
      ]
    case 'rebind':
      return [
        'Keyboard',
        'Press a new key',
        '<p>Choose a key for ' + shortcuts[g.rebind as keyof typeof shortcuts][0] + '. Esc cancels.</p>',
      ]
    case 'help':
      return [
        'Field guide',
        'How to play',
        help(g) +
          (g.isPlaying && l === campaign[0] && g.mode === 'campaign' && !g.tutorial
            ? button('guide', 'Show tutorial', 'GraduationCap', 'primary')
            : ''),
      ]
    case 'files': {
      const { best, variants = [] } = g.record
      const current = best?.solver === solverVersion(lib.ruleset)
      const other = lib.alternate(l, g.mode)?.draft
      return [
        prefix + 'Designs',
        l.name,
        `<p>${lib.saved ? 'Changes are saved automatically on this device.' : 'Browser storage is unavailable or full. Changes will last for this tab only.'} Restore a design to continue working on it.</p>
        <div class="versions">
        ${best ? `<div class="row"><span class="grow">${icon('Trophy', 16)} ${current ? 'Personal best' : 'Earlier solver'} · ${money(best.cost)}</span>${current && best.requestTick !== undefined ? button('replay-best', 'Replay', 'Play', 'soft') : ''}${button('restore', 'Load', 'RotateCcw', 'soft')}</div>` : ''}
        ${other?.edges.length ? `<div class="row"><span class="grow">${g.clearance ? 'Classic' : 'Clearance'} draft · ${money(bill(other).cost)}</span>${button('copy-other', 'Copy here', 'Copy', 'soft', false, 'Replace the active draft with a copy. Undo restores your work.')}</div>` : ''}
        ${variants.map((v, i) => `<div class="row"><span class="grow">${escape(v.name)} · ${money(bill(v.design).cost)}</span>${button('load:' + i, 'Load', 'RotateCcw', 'soft')}${tool('drop:' + i, 'Trash2', 'Delete design')}</div>`).join('')}
        </div><div class="row save-as">${field('variant', 'Design name', 'Design ' + (variants.length + 1), 'text', 'maxlength="36"')}${button('variant', 'Save', 'Save', 'primary')}</div>`,
      ]
    }
    case 'rules':
      return [
        prefix + 'Sandbox',
        'Test your ideas',
        `
      <p>Change materials and budget independently. This draft is separate from the campaign.</p>
      ${toggle('rule:freeBudget', 'Unlimited budget', !!b.rules.freeBudget)}
      ${toggle('rule:freeStock', 'Unlimited stock', !!b.rules.freeStock, 'Remove quantity limits on available parts.')}
      ${toggle('rule:allTools', 'All materials', !!b.rules.allTools, 'Use every material without limits.')}
      <p>Open Experiments during a test to drive vehicles, pull joints, trigger earthquakes or advance phases.</p>
      ${button('close', 'Back to the bridge', 'Check', 'primary wide')}`,
      ]
    case 'overview':
      return [
        g.mode === 'sandbox'
          ? 'Sandbox'
          : g.mode === 'custom'
            ? l.author || 'My level'
            : 'Campaign · ' + number(campaign.indexOf(l) + 1),
        l.name,
        `
      <p>${escape(l.brief)}</p>
      ${g.clearance ? '<p class="mint">Clearance is on. Keep vehicles and wagons clear of bridge members throughout the run.</p>' : ''}
      <div class="row metrics"><div>Span<b>${l.span} m</b></div><div>Wind<b>${l.wind}</b></div><div>Current<b>${l.current}</b></div><div>Budget<b>${b.rules.freeBudget ? '∞' : money(l.budget)}</b></div></div>
      ${l.original ? `<h4>Repair budget</h4><p>Keep existing work for free. Removing it pays no cash. ${l.original.edges.some((e) => e.origin === 'protected') ? 'Gold parts must stay in place. ' : ''}${l.original.edges.some((e) => e.origin === 'salvage') ? 'Recover mint parts with a right-click. Stock includes these parts. Pay the normal rate to install them elsewhere. ' : ''}Use the circular arrow by Undo to restore the original.</p>` : ''}
      <h4>Test sequence</h4>
      ${sequence(l)}
      <h4>Materials</h4>
      <p>${materials
        .filter((m) => b.rules.allTools || l.stock[m])
        .map(
          (m) =>
            properties[m].name +
            (!b.rules.allTools && !b.rules.freeStock && l.stock[m]! < 10000 ? ' × ' + l.stock[m] : ''),
        )
        .join(' · ')}</p>
      ${l.target ? '<p class="mint">Optional challenge · Spend ' + money(l.target) + ' or less.</p>' : ''}
      <div class="row">${button('close', 'Resume', 'Play', 'primary')}${button('return', g.playtest ? 'Editor' : 'Levels', 'Map', 'soft')}</div>`,
      ]
    case 'new':
      return [
        'Level editor',
        'Create a crossing',
        `
      <div class="dialog-body">${select('template', 'Starting point', 'blank', [['blank', 'Blank valley'], ...campaign.map((v, i) => [i, number(i + 1) + ' · ' + v.name] as [number, string])])}
      <p>Second Life templates include a rebuild budget and materials for a fresh bridge on the same site.</p>
      ${field('new-name', 'Level name', 'My crossing', 'text', 'maxlength="60"')}${button('create', 'Open editor', 'PencilRuler', 'primary wide')}</div>`,
      ]
    case 'confirm':
      return [
        'Confirm',
        g.confirm!.title,
        `<p>${escape(g.confirm!.text)}</p><div class="row">${button('close', 'Cancel', undefined, 'soft')}${button('confirm', g.confirm!.accept, undefined, 'primary')}</div>`,
      ]
    case 'seeking':
      return [
        'Replay',
        'Rebuilding the crossing',
        '<progress id="seek-progress" aria-label="Replay progress" max="1"></progress>' +
          button('close', 'Cancel', undefined, 'soft'),
      ]
    case 'won': {
      const s = g.sim!,
        cost = bill(s.design).cost,
        official = g.mode !== 'sandbox' && !s.skipped && !g.replayBest
      const progress = campaign.indexOf(l) + 1
      const boundary = progress % chapterSize === 0
      const next =
        g.mode === 'campaign'
          ? button(
              'next',
              g.finishAvailable
                ? 'Finish campaign'
                : campaign.at(-1) === l
                  ? 'Campaign map'
                  : boundary
                    ? 'Next chapter'
                    : 'Next level',
              'ArrowRight',
              'primary',
            )
          : button('return', g.playtest ? 'Editor' : 'More levels', 'ArrowLeft', 'primary')
      return [
        prefix + (official && g.winRecord ? 'Personal best' : g.mode === 'sandbox' ? 'Sandbox' : l.name),
        g.replayBest ? 'Replay complete' : s.skipped ? 'Run ended' : 'Crossing complete',
        `
        <div class="win-icon">${icon(s.skipped ? 'Flag' : 'Trophy', 40)}</div>
        <p>${s.skipped ? 'You advanced a phase manually.' : s.breaks ? 'Traffic made it despite ' + s.breaks + ' broken connections.' : 'Every vehicle reached its destination without a crack.'}</p>
        <div class="row metrics"><div>${l.original ? 'Repairs' : 'Cost'}<b>${money(cost)}</b></div><div>Left<b>${b.rules.freeBudget ? '∞' : money(l.budget - cost)}</b></div><div>Peak<b>${(s.bridge.peak * 100).toFixed(1)}%</b></div><div>Time<b>${(s.won / 50).toFixed(2)} s</b></div></div>
        ${!g.experiment && s.bridge.peakLink ? button('review', 'Inspect peak at ' + (s.bridge.peakLink.peakTick / 50).toFixed(2) + ' s', 'Activity', 'text') : ''}
        ${official && g.formerBest != null ? '<p>Previous best · ' + money(g.formerBest) + '</p>' : ''}
        ${official && !lib.saved ? '<p>Browser storage is unavailable or full. Progress will last for this tab only.</p>' : ''}
        ${official && l.target ? '<p class="mint">' + (cost <= l.target ? 'Savings goal met' : 'Optional goal') + ' · ' + money(l.target) + '</p>' : ''}
        ${official && g.mode === 'campaign' && boundary && campaign.at(-1) !== l && !g.finishAvailable ? '<p>Next chapter · <b>' + chapters[progress / chapterSize] + '</b></p>' : ''}
        <div class="row">${button('build', g.replayBest ? 'Back to my draft' : official ? 'Build cheaper' : 'Build again', 'Hammer', 'soft')}${next}</div>`,
      ]
    }
    case 'finish': {
      const modes = campaign.map((_, i) =>
        lib.completed(i, lib.ruleset) ? lib.ruleset : g.clearance ? 'classic' : 'clearance',
      )
      const mixed = modes.some((mode) => mode !== lib.ruleset)
      const best = campaign.map((level, i) => lib.record(level, 'campaign', modes[i]).best!.cost)
      const total = (prices: number[]) => money(prices.reduce((a, b) => a + b, 0))
      const goals = campaign.filter(
        (level, i) => level.target && best[i] > 0 && best[i] <= level.target,
      ).length
      const records = chapters
        .map((title, i) => {
          const start = i * chapterSize
          const prices = best.slice(start, start + chapterSize)
          const list = prices
            .map((price, j) => {
              const level = campaign[start + j]
              const award = level.target && price <= level.target ? icon('Award', 15) : ''
              return (
                '<div class="row"><span class="grow">' +
                escape(level.name) +
                (mixed ? (modes[start + j] === 'classic' ? ' · Classic' : ' · Clearance') : '') +
                '</span>' +
                award +
                money(price) +
                '</div>'
              )
            })
            .join('')
          return `<details><summary>${title}<b>${total(prices)}</b></summary><div class="versions">${list}</div></details>`
        })
        .join('')
      return [
        mixed ? 'Classic + Clearance' : prefix + 'Campaign',
        'All ' + campaign.length + ' crossings',
        `<p>Your best bridges cost <b>${total(best)}</b> in total. You met ${goals} of ${campaign.length} savings goals.</p>
        <div class="chapter-results">${records}</div>
        ${lib.saved ? '' : '<p>Progress will last for this tab only.</p>'}
      <div class="row">${button('campaign', 'Campaign', 'Trophy', 'soft')}${button('sandbox', 'Try sandbox', 'Blocks', 'primary')}</div>`,
      ]
    }
    default:
      return ['', '', '']
  }
}
export function dialogs(g: Game) {
  if (!g.modal) return ''
  const [small, title, body] = content(g)
  return `<div class="scrim"><section role="dialog" aria-modal="true" aria-label="${escape(title)}" class="dialog ${g.modal}">
    <header class="row"><div class="grow">${heading(small, title)}</div>${tool('close', 'X', 'Close')}</header>
    ${body}</section></div>`
}
