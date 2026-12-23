import { bill, dist, emptyDesign, materials, type Design, type Level } from '../core/model'
import { campaign, chapterSize } from '../core/levels'
import { allowance, type Rules } from '../core/build'
import { buried } from '../core/terrain'
import { SOLVER_VERSION } from '../physics/simulation'
import { defaultKeys, restoreKeys, type Bindings } from './keys'
import type { Quality } from '../view/world'

export type Mode = 'campaign' | 'sandbox' | 'custom'
export interface Settings {
  quality: Quality
  motion: boolean
  volume: number
  ambient: boolean
  muted: boolean
  contrast: boolean
  fps: boolean
  shortcuts: Bindings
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
      fps: true,
      shortcuts: defaultKeys(),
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
        if (parsed.records && Array.isArray(parsed.levels) && parsed.settings) {
          this.data = {
            ...this.data,
            ...parsed,
            settings: {
              ...this.data.settings,
              ...parsed.settings,
              shortcuts: restoreKeys(parsed.settings.shortcuts),
            },
          }
          // A profile created before Branch Lines has no record for the
          // first new site. Check before the map populates empty records.
          const next = campaign[chapterSize]
          if (
            this.data.last === chapterSize - 1 &&
            !this.data.records['campaign/' + next.id + '/' + next.version] &&
            this.completed(this.data.last)
          )
            this.data.last = chapterSize
        }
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
  nextVersion(l: Level) {
    const prefix = 'custom/' + l.id + '/'
    let last = l.version
    for (const key of Object.keys(this.data.records))
      if (key.startsWith(prefix)) {
        const version = Number(key.slice(prefix.length))
        if (Number.isSafeInteger(version)) last = Math.max(last, version)
      }
    return last + 1
  }
  verified(l: Level) {
    return this.record(l, 'custom').best?.solver === SOLVER_VERSION
  }
  store(l: Level) {
    const i = this.levels.findIndex((r) => r.id === l.id)
    if (i === -1) this.levels.push(l)
    else {
      const previous = this.levels[i]
      // Retain a compatible working copy when adjusting cost or traffic.
      // Tests, records and variants continue to belong to one revision.
      if (previous.version !== l.version && !this.data.records['custom/' + l.id + '/' + l.version]) {
        const draft = this.record(previous, 'custom').draft
        if (draft?.edges.length && JSON.stringify(previous.anchors) === JSON.stringify(l.anchors)) {
          const { cost, used } = bill(draft)
          if (
            cost <= l.budget &&
            materials.every((m) => (used[m] ?? 0) <= allowance(l, m)) &&
            !draft.nodes.some((n) => !n.fixed && buried(l, n))
          )
            this.record(l, 'custom').draft = draft
        }
      }
      this.levels[i] = l
    }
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
    return !!campaign[i] && (i === 0 || this.completed(i - 1) || this.completed(i))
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
