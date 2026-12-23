import type { Screen } from './game'

type Scope = 'build' | 'test' | 'edit'
type Binding = [string, string, Scope[]]
const all: Scope[] = ['build', 'test', 'edit'],
  design: Scope[] = ['build', 'edit'],
  play: Scope[] = ['build', 'test']
export const shortcuts = {
  test: ['Simulate / start traffic', 't', play],
  undo: ['Undo', 'u', design],
  redo: ['Redo', 'o', design],
  fine: ['Fine grid', 'g', ['build']],
  tracks: ['Cycle tracks', 'n', ['build']],
  split: ['Split joints', 'j', ['build']],
  cross: ['Cross braces', 'b', ['build']],
  mirror: ['Mirror', 'm', ['build']],
  detail: ['Advanced tools', 'F2', ['build']],
  road: ['Cycle road mode', '`', ['build']],
  thin: ['Thin beams', 'Tab', ['build']],
  width: ['Restore lane width', ' ', ['build']],
  narrow: ['Narrow planes', 'r', ['build']],
  wide: ['Widen planes', 'f', ['build']],
  copy: ['Copy selection', 'c', ['build']],
  paste: ['Paste', 'v', ['build']],
  flip: ['Flip copy', 'x', ['build']],
  files: ['Saved designs', 'F9', ['build']],
  load: ['Show stress', 'r', ['test']],
  pause: ['Pause', 'p', ['test']],
  step: ['Advance one tick', '.', ['test']],
  speed: ['Fast forward', 'f', ['test']],
  slow: ['Slow motion', 'l', ['test']],
  inside: ['Driver view', 'x', ['test']],
  driver: ['Manual driving in Experiments', 'u', ['test']],
  manual: ['Hold phases in Experiments', 'm', ['test']],
  quake: ['Earthquake in Experiments', 'k', ['test']],
  side: ['Side view', 'e', all],
  reset: ['Reset view / simulation', 'F1', all],
  left: ['Pan left / steer left', 'a', all],
  right: ['Pan right / steer right', 'd', all],
  up: ['Pan up / accelerate', 'w', all],
  down: ['Pan down / brake', 's', all],
  closer: ['Zoom in', 'q', all],
  farther: ['Zoom out', 'z', all],
  help: ['How to play', 'h', all],
} satisfies Record<string, Binding>
export type ActionKey = keyof typeof shortcuts
export type Bindings = Record<ActionKey, string>
export const keys = Object.keys(shortcuts) as ActionKey[]
export const defaultKeys = () => Object.fromEntries(keys.map((k) => [k, shortcuts[k][1]])) as Bindings
export function describe(bindings: Bindings, id: ActionKey) {
  const code = bindings[id]
  return code === ' ' ? 'Space' : code.length === 1 ? code.toUpperCase() : code
}
export function applies(k: ActionKey, screen: Screen) {
  const scopes: Scope[] = shortcuts[k][2]
  return scopes.includes(screen as Scope)
}
export function restoreKeys(saved: Partial<Bindings> = {}): Bindings {
  const bindings = { ...defaultKeys(), ...saved }
  // Profiles from the six-site campaign could assign N to any tool.
  // Preserve those choices and reuse a vacant build key for cycling tracks.
  if (!saved?.tracks) {
    const build = keys.filter((k) => applies(k, 'build'))
    const used = new Set(build.filter((k) => k !== 'tracks').map((k) => bindings[k]))
    if (used.has(bindings.tracks))
      bindings.tracks = build.map((k) => shortcuts[k][1]).find((code) => !used.has(code))!
  }
  return bindings
}
export function assignKey(bindings: Bindings, id: ActionKey, code: string) {
  const contexts: Scope[] = shortcuts[id][2]
  const conflict = (action: ActionKey, key: string, exclude: ActionKey) =>
    keys.find(
      (k) =>
        k !== action &&
        k !== exclude &&
        bindings[k] === key &&
        shortcuts[action][2].some((s) => applies(k, s)),
    )
  if (
    /^[0-9?]$/.test(code) ||
    [
      'Backspace',
      'Delete',
      'Enter',
      'ArrowLeft',
      'ArrowUp',
      'ArrowDown',
      'ArrowRight',
      'Escape',
      'Dead',
      'Unidentified',
      'AltGraph',
    ].includes(code) ||
    (contexts.includes('edit') && ['F2', 'F3', 'F9'].includes(code))
  )
    return 'That key is reserved. Choose another key.'
  const old = conflict(id, code, id)
  if (old) {
    if (
      conflict(id, code, old) ||
      conflict(old, bindings[id], id) ||
      (applies(old, 'edit') && ['F2', 'F3', 'F9'].includes(bindings[id]))
    )
      return 'Already used by ' + shortcuts[old][0] + '. Choose another key.'
    bindings[old] = bindings[id]
  }
  bindings[id] = code
  return ''
}
