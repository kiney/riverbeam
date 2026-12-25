import { deckLabel, upperRoad } from '../core/alignment'
import { rail, vehicleSpecs } from '../core/model'
import type { Game } from '../game/game'
import { bodyEnvelope, type Conflict, type Passage } from '../game/clearance'
import { partName } from '../game/diagnosis'
import { trackLabel } from '../game/tracks'
import { button, escape, icon, metric, tool } from './bits'

// Keep the progressive hints aligned with designs that fit both the
// vehicle envelope and the original budget at each crossing.
export const clearanceHints: Record<string, Record<number, string>> = {
  tide: {
    2: 'Try two independent 30 m wings. Support each with an upright and two diagonals below the road. Keep the tips free to separate.',
  },
  meeting: {
    1: 'Check each track in the angled view. A diagonal can clip the edge of a train roof even when the top beam is high enough.',
    2: 'Try three spans per track. Raise the peaks to 17.5 m or hang the truss 12.5 m below the rails.',
  },
  needle: { 2: 'Try two 20 m panels. A single joint below the middle of the road can support both.' },
  millstone: {
    2: 'Build one triangle below each panel and join their lowest points on each side of the pier. Watch the longer span during the return trip.',
  },
  downwind: {
    2: 'Try a 15 m deep truss below the rails. Keep enough bracing between the sides to resist the crosswind.',
  },
  slipway: {
    2: 'Split at 30 m. Join the two left panels with a brace underneath and push up at the joint between them.',
  },
  junction: {
    1: 'Join the panels beneath the deck. Check both profiles, since the truck runs closer to one edge.',
    2: 'Try four 15 m bays with 15 m trusses below the deck. Use Back to reinforce the railway on its own.',
  },
  box: {
    2: 'Use five 15 m deck sections. Place three high joints 17.5 m above the track to keep the thick braces clear.',
  },
  beacon: {
    1: 'Keep the two leaves independent. Put the reinforcements below the road so they swing clear of the truck.',
  },
  locks: {
    2: 'Split at 30 m and 90 m. Brace each leaf from underneath and push up at the middle of each one.',
  },
  lastlight: {
    2: 'Split at 70 m. Keep the lifting trusses below the deck and leave a gap between them. Watch the lock under the first locomotive.',
  },
  bascule: {
    2: 'Split at X 30. Push from below at X 15. A shallow brace 7.5 m below the west leaf clears the truck and swings past the hull.',
  },
  lockkeeper: {
    2: 'Split at X 30 and 70. Try three panels of 10, 20 and 10 m between them, with a truss just 5 m below the road. Pull at X 40 and 60.',
  },
}

export function modeButton(g: Game) {
  return `<button type="button" class="mode-button soft${g.clearance ? ' enabled' : ''}" data-action="clearance" aria-haspopup="dialog">
  ${icon('ScanLine', 18)} Clearance <span>${g.clearance ? 'On' : 'Off'}</span></button>`
}

// A front elevation makes the difference between side trusses and
// diagonal cross bracing visible before the player opts in.
function example(blocked: boolean) {
  const color = blocked ? '#ff8472' : '#81f0d7'
  const diagonal = blocked ? 'M27 89L156 10' : 'M27 89L53 10'
  return `<figure>
    <svg viewBox="0 0 184 98" fill="none" aria-hidden="true">
      <g stroke="#46616c"><path d="M12 30H172M12 50H172M12 70H172M52 5V89M72 5V89M92 5V89M112 5V89M132 5V89" opacity=".4"/>
        <path stroke-width="5" d="M7 91H177M28 89V10H156V89M156 89L132 10"/></g>
      <path d="M61 86V43L68 32H116L123 43V86H61Z" fill="#64edd721" stroke="#75f4e3" stroke-width="1.8" stroke-dasharray="4 3"/>
      <path d="M72 78V87M112 78V87M67 87H79M105 87H117" stroke="#a2c6cb" stroke-width="4"/>
      <rect x="68" y="40" width="48" height="41" rx="7" fill="#b9d1cf"/>
      <rect x="72" y="44" width="40" height="15" rx="3" fill="#1d3848"/>
      <path d="M68 64H116M92 43V59" stroke="#8aa7b0" stroke-width="3"/>
      <rect x="68" y="67" width="48" height="10" rx="2" fill="#f3a955"/>
      <path d="M72 72H79M105 72H112" stroke="#fff9dd" stroke-width="4"/>
      <path d="${diagonal}" stroke="#0e202e" stroke-width="8"/>
      <path d="${diagonal}" stroke="${color}" stroke-width="4.5" stroke-linecap="round"/>
      <circle cx="28" cy="89" r="5" fill="#dfebe5" stroke="#213c44" stroke-width="2"/>
      ${blocked ? '<circle cx="92" cy="49" r="10" fill="#a0362b" stroke="#ffe0ca" stroke-width="1.6"/><path d="M88 45L96 53M88 53L96 45" stroke="#ffffff" stroke-width="2.2"/>' : ''}
    </svg>
    <figcaption style="color:${color}">${blocked ? 'Blocked' : 'Clear'}</figcaption>
  </figure>`
}

export function modeDialog(g: Game): [string, string, string] {
  const active = g.clearance
  if (active && g.screen === 'build' && g.mode === 'campaign') {
    const classic = g.library.alternate(g.level, 'campaign')?.draft
    const different = classic && JSON.stringify(classic) !== JSON.stringify(g.builder.value)
    const choose = different && classic.edges.length > 0
    return [
      'Campaign',
      'Switch to Classic?',
      `<p>Stay on <b>${escape(g.level.name)}</b>. In Classic, road and rail vehicles pass through beams and cables. Your Clearance bridge stays saved.</p>
      ${
        choose
          ? `<p>Choose a bridge for Classic. If you keep this bridge, your previous Classic draft goes into Saved designs.</p>
          <div class="row">${button('use-classic', 'Load Classic draft', 'FolderOpen', 'soft')}${button('copy-to-classic', 'Keep this bridge', 'Copy', 'primary')}</div>`
          : `<p>Continue building this bridge in Classic. A win in either mode unlocks the next crossing.</p>
          <div class="row">${button('close', 'Stay in Clearance', undefined, 'soft')}${button(different ? 'copy-to-classic' : 'use-classic', 'Use Classic', 'Check', 'primary')}</div>`
      }`,
    ]
  }
  return [
    active ? 'Clearance on' : 'Optional challenge',
    active ? 'Return to Classic?' : 'Clearance mode',
    `<div class="clearance-example">${example(true)}${example(false)}</div>
    ${
      active
        ? '<p>Classic lets road and rail traffic pass through structural members. Your Clearance bridges stay saved.</p><p>Crossings unlocked in either mode stay open in both.</p>'
        : '<p>Keep the cyan space free. Red marks potential obstructions. Cars, trucks and trains can hit beams, stone, cables and hydraulic arms. An impact fails the test and can break the bridge.</p><p>Both modes unlock the same crossings. Clearance saves designs and scores separately. Reloading starts in Classic.</p>'
    }
    <div class="row">${button('close', active ? 'Stay in Clearance' : 'Keep Classic', undefined, 'soft')}
    ${active ? button('use-classic', 'Use Classic', 'RotateCcw', 'primary') : button('enable-clearance', 'Enable clearance', 'ScanLine', 'primary')}</div>`,
  ]
}

function section(path: Passage, profile: Passage['profile'], risk?: Conflict) {
  const scale = Math.min(30, 79 / profile.top)
  const x = (z: number) => (110 + z * scale).toFixed(2)
  const y = (h: number) => (93 - h * scale).toFixed(2)
  const outline = profile.outline.map((p) => x(p.z) + ',' + y(p.y)).join(' ')
  const at = risk && (risk.observed?.point ?? path.local(risk.at))
  const grid = []
  for (let i = 1; i <= 5; i++) {
    grid.push(`M${x(i)} 0V94M${x(-i)} 0V94M0 ${y(i)}H220`)
  }
  return `<svg class="profile-section" viewBox="0 0 220 107" role="img" aria-label="End view of the vehicle space${risk ? ' and the selected obstruction' : ''}">
      <path d="${grid.join(' ')}" stroke="#476779" opacity=".34" fill="none"/>
      <path d="M110 2V93" stroke="#557b8c" stroke-dasharray="3 4"/>
      <path d="M3 94H217" stroke="#8aaab5" stroke-width="2"/>
      ${rail(path.type) ? `<path d="M${x(-1.5)} 93v-4h5M${x(1.5)} 93v-4h-5" fill="none" stroke="#8aaab5" stroke-width="2"/>` : ''}
      <polygon points="${outline}" fill="#43e3cd48" stroke="#7cf2de" stroke-width="1.8" stroke-linejoin="round"/>
      <path d="M18 93V${y(profile.top)}m-4 0h8M14 93H22M${x(-profile.halfWidth)} 101H${x(profile.halfWidth)}m0 -3v6M${x(-profile.halfWidth)} 98v6" stroke="#88acb7" fill="none"/>
      ${
        risk && at
          ? `<path d="M${x(risk.from.z)} ${y(risk.from.y)}L${x(risk.to.z)} ${y(risk.to.y)}" stroke="#ff7966" stroke-width="${2 * risk.radius * scale}" stroke-linecap="round" opacity=".9"/>
      <circle cx="${x(at.z)}" cy="${y(at.y)}" r="4.5" fill="#bc3325" stroke="#ffebce" stroke-width="2"/>`
          : ''
      }
    </svg>`
}

const switchToClassic = button('clearance', 'Switch to Classic', undefined, 'text')

function inspector(g: Game) {
  const paths = g.plan!.paths
  const hits = g.conflicts
  const count = hits.length || paths.length
  const i = g.profileIndex
  const hit = hits[i]
  const path = hit?.path ?? paths[i]
  if (!path)
    return `<div class="profile-body"><p>Only ships are scheduled. Use the channel guide to plan your opening.</p>${switchToClassic}</div>`
  const name = vehicleSpecs[hit?.vehicle ?? path.type].name + (path.liftHeight ? ' · Lift' : '')
  const profile = hit?.observed ? bodyEnvelope(hit.vehicle) : path.profile
  const p = hit?.at ?? path.world((path.start + path.end) / 2, 0, 0)
  const upper = upperRoad(g.level)
  const lane = upper
    ? (path.liftHeight ? 'Lift' : deckLabel(upper, path.origin.y)) + ' · '
    : trackLabel(path.origin.z, g.builder.middle)
  const position = hit ? 'X ' + metric(p.x) : upper ? 'Y ' + metric(path.origin.y) : 'Z ' + metric(p.z)
  return `<div class="profile-body">
    <div class="row profile-pager">
      ${tool('profile:-1', 'ChevronLeft', 'Previous ' + (hit ? 'risk' : 'route'), false, count === 1)}
      <b class="grow">${lane}${hit ? 'Risk' : 'Route'} ${i + 1} / ${count}</b>
      ${tool('profile:1', 'ChevronRight', 'Next ' + (hit ? 'risk' : 'route'), false, count === 1)}
    </div>
    <div class="row"><strong class="grow">${name}</strong><small>${position}</small></div>
    ${section(path, profile, hit)}
    <div class="row profile-size"><span>${icon('ArrowUp', 14)} ${metric(profile.top)} high</span><span>${icon('ArrowRight', 14)} ${metric(profile.halfWidth * 2)} wide</span></div>
    ${hit ? `<b class="risk-name">${icon('TriangleAlert', 15)} ${partName(g.builder.value, hit.edge)} · Z ${metric(p.z)}</b>` : '<b class="mint">No static obstructions</b>'}
    <p>${hit?.observed ? 'End view at impact · ' + (hit.observed.tick / 50).toFixed(2) + ' s. The marker shows where contact began.' : path.liftHeight ? 'Includes ' + metric(path.liftHeight) + ' of vertical travel. Allow room for sway.' : 'End view at rest. Test for sag and sway under load.'}</p>
    <div class="row profile-actions">${hit ? button('remove-risk:' + hit.edge.id, 'Remove', 'Trash2', 'soft', false, 'Remove only this member · Undo to restore') : ''}
    ${switchToClassic}</div>
    </div>`
}

export function clearanceTools(g: Game) {
  if (g.sim) return g.clearance ? `<div class="dock mode-flag">${icon('ScanLine', 16)} Clearance</div>` : ''
  if (!g.clearance) return `<div class="profile-tools">${modeButton(g)}</div>`
  const count = g.conflicts.length
  const status = count ? count + (count === 1 ? ' risk' : ' risks') : 'On'
  return `<aside class="profile-tools dock${g.inspecting ? ' expanded' : ''}">
  <div class="row profile-head">
    <button data-action="profile" aria-expanded="${g.inspecting}" class="grow${count ? ' has-risk' : ''}">
    ${icon(count ? 'TriangleAlert' : 'ScanLine', 17)} Clearance <span>${status}</span>${icon(g.inspecting ? 'ChevronLeft' : 'ChevronDown', 14)}</button>
    ${tool('profile-visible', g.showProfile ? 'Eye' : 'EyeOff', g.showProfile ? 'Hide guide · Collisions stay on' : 'Show clearance guide')}
  </div>
  ${g.inspecting ? inspector(g) : `<div class="row profile-actions">${switchToClassic}</div>`}
  </aside>`
}
