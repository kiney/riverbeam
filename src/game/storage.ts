import { bill, dist, emptyDesign, type Design, type Level } from '../core/model'
import { campaign } from '../core/levels'
import { type Rules } from '../core/build'
import { SOLVER_VERSION } from '../physics/simulation'
import type { Quality } from '../view/world'

export type Mode = 'campaign' | 'sandbox' | 'custom'
export interface Settings {
  quality: Quality
  motion: boolean
  volume: number
  ambient: boolean
  muted: boolean
  contrast: boolean
  shortcuts: Record<string, string>
}
export const shortcuts = {
  test: ['Simulate / start traffic', 't'],
  undo: ['Undo', 'u'],
  redo: ['Redo', 'o'],
  fine: ['Fine grid', 'g'],
  split: ['Split joints', 'j'],
  cross: ['Cross braces', 'b'],
  mirror: ['Mirror', 'm'],
  side: ['Side view', 'e'],
  detail: ['Advanced tools', 'F2'],
  load: ['Show stress', 'r'],
  pause: ['Pause', 'p'],
  speed: ['Fast forward', 'f'],
  slow: ['Slow motion', 'l'],
  reset: ['Reset view / simulation', 'F1'],
}
export interface RecordData {
  draft?: Design
  best?: { design: Design; cost: number; peak: number; solver: number; tick: number; requestTick?: number }
  rules?: Rules
  variants?: { name: string; design: Design }[]
  intro?: boolean
  failed?: number
  tested?: boolean
}
interface Account {
  settings: Settings
  last: number
  records: Record<string, RecordData>
  levels: Level[]
  tutorial: boolean
}
function defaults(): Account {
  return {
    last: 0,
    levels: [],
    records: {},
    tutorial: true,
    settings: {
      quality: 'high',
      motion: typeof matchMedia === 'undefined' || !matchMedia('(prefers-reduced-motion: reduce)').matches,
      muted: false,
      volume: 0.55,
      ambient: true,
      contrast: false,
      shortcuts: Object.fromEntries(Object.entries(shortcuts).map(([k, v]) => [k, v[1]])),
    },
  }
}
const KEY = 'riverbeam:1'
export class Library {
  data: Account = defaults()
  saved = true
  constructor() {
    try {
      const raw = localStorage.getItem(KEY)
      if (raw) {
        const parsed = JSON.parse(raw)
        if (parsed.records && Array.isArray(parsed.levels) && parsed.settings)
          this.data = { ...this.data, ...parsed, settings: { ...this.data.settings, ...parsed.settings } }
      }
    } catch {
      this.saved = false
    }
  }
  save() {
    try {
      localStorage.setItem(KEY, JSON.stringify(this.data))
      this.saved = true
    } catch {
      this.saved = false
    }
  }
  get settings() {
    return this.data.settings
  }
  get levels() {
    return this.data.levels
  }
  store(l: Level) {
    const i = this.levels.findIndex((r) => r.id === l.id)
    if (i === -1) this.levels.push(l)
    else this.levels[i] = l
    this.save()
  }
  remove(l: Level) {
    this.data.levels = this.levels.filter((r) => r.id !== l.id)
    for (const k of Object.keys(this.data.records))
      if (k.includes('/' + l.id + '/')) delete this.data.records[k]
    this.save()
  }
  record(l: Level, mode: Mode) {
    const key = mode + '/' + l.id + '/' + l.version
    return (this.data.records[key] ??= {})
  }
  draft(l: Level, mode: Mode) {
    const d = this.record(l, mode).draft
    if (d) {
      const anchored = d.nodes.filter((n) => n.fixed)
      if (anchored.length === l.anchors.length && anchored.every((n, i) => dist(n, l.anchors[i]) < 1e-5))
        return d
    }
    return emptyDesign(l)
  }
  unlocked(i: number) {
    return i === 0 || this.completed(i - 1) || this.completed(i)
  }
  completed(i: number) {
    return !!this.record(campaign[i], 'campaign').best
  }
  get count() {
    return campaign.filter((_, i) => this.completed(i)).length
  }
  win(l: Level, d: Design, mode: Mode, peak: number, tick: number, requestTick?: number) {
    if (mode === 'sandbox') return false
    const record = this.record(l, mode)
    const cost = bill(d).cost
    const improved =
      !record.best ||
      record.best.solver !== SOLVER_VERSION ||
      record.best.cost > cost ||
      (record.best.cost === cost && record.best.requestTick === undefined && requestTick !== undefined)
    if (improved) record.best = { cost, design: d, peak, tick, requestTick, solver: SOLVER_VERSION }
    if (l === campaign[0]) this.data.tutorial = false
    this.save()
    return improved
  }
}

export function download(name: string, contents: string) {
  const href = URL.createObjectURL(new Blob([contents], { type: 'application/json' }))
  const a = document.createElement('a')
  a.href = href
  a.download = name.replace(/[^\w.-]+/g, '-') + '.riverbeam.json'
  a.click()
  setTimeout(() => URL.revokeObjectURL(href), 1000)
}
