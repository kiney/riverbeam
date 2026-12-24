import { metal, properties } from '../core/model'
import type { SplitEditor, SplitRow } from '../game/splits'
import { button, icon, materialIcon, toggle, tool } from './bits'

const coord = (n: number) => Number(n.toFixed(2))
const labels = { left: 'Left', auto: 'Auto', right: 'Right' }

function member(row: SplitRow, index: number) {
  const { ends, target, choice, side } = row
  const { edge, joint } = ends[0]
  const count = new Set(ends.map(({ edge }) => edge.id)).size
  const name =
    edge.mat === 'hydraulic'
      ? edge.push
        ? 'Push arm'
        : 'Pull arm'
      : metal(edge.mat) && target.z !== joint.z
        ? 'Cross brace'
        : properties[edge.mat].name
  const direction = side === 'mixed' ? 'Mixed' : side === 'left' ? '← Left' : 'Right →'
  const destination = `X ${coord(target.x)} · Y ${coord(target.y)}${ends.length === 1 ? ' · Z ' + coord(target.z) : ''}`
  const options = (['left', 'auto', 'right'] as const)
    .map(
      (value) =>
        `<button data-action="split-side:${index}:${value}" class="${value}" aria-pressed="${choice === value}"${value === 'auto' ? ' data-tip="Follow the geometry when the split opens"' : ''}>${labels[value]}</button>`,
    )
    .join('')
  return `<div class="split-row" data-split-row="${index}">
    <div class="row">${materialIcon(edge.mat, edge.push)}<strong class="grow">${name}${count > 1 ? ' ×' + count : ''}</strong>
      <span class="split-result ${side}">${direction}</span></div>
    <small>${choice === 'mixed' && side !== 'mixed' ? 'Mixed · ' : ''}${destination}</small>
    <div class="split-options" role="group" aria-label="${name} to ${destination}">${options}</div>
  </div>`
}

export function splitPanel(s: SplitEditor) {
  const { current, sites, index, joints, members } = s
  const single = sites.length === 1
  const manual = members.some((row) => row.choice !== 'auto')
  return `<section class="dock advanced split-panel" aria-label="Split sides">
    <div class="row"><b class="grow">Split sides</b>${tool('detail', 'X', 'Close')}</div>
    <div class="row split-site">
      ${tool('split-site:-1', 'ChevronLeft', 'Previous split', false, single)}
      <div class="grow"><strong>${icon('Split', 14)} Split ${index + 1} of ${sites.length}</strong>
      <small>X ${coord(current.x)} · Y ${coord(current.y)} · Z ${joints.map((n) => coord(n.z)).join(' / ')}</small></div>
      ${tool('split-site:1', 'ChevronRight', 'Next split', false, single)}
    </div>
    ${s.canLink ? toggle('split-link', 'Link mirrored parts', s.linked) : ''}
    <div class="split-list" data-site="${current.id}">
      ${members.length ? members.map(member).join('') : '<p>Attach a beam, cable or hydraulic arm to this split. Road panels stay on their own side.</p>'}
    </div>
    <div class="row">${button('split-reset', 'Reset to Auto', undefined, 'soft grow', !manual, 'Set all parts here to Auto')}${button('detail', 'Done', 'Check', 'active grow')}</div>
  </section>`
}
