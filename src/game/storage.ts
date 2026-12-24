import { bill, dist, emptyDesign, materials, type Design, type Level } from '../core/model'
import { campaign, chapterSize } from '../core/levels'
import { allowance, type Rules } from '../core/build'
import { buried } from '../core/terrain'
import type { Ruleset } from '../core/profiles'
import { solverVersion } from '../physics/simulation'
import { defaultKeys, restoreKeys, type Bindings } from './keys'
import type { Quality } from '../view/world'

export type Mode = 'campaign' | 'sandbox' | 'custom'
export interface Settings {
  quality: Quality
  motion: boolean
  volume: number
  background: 'river' | 'music' | 'none'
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
  clearanceLast?: number
  records: Record<string, RecordData>
  levels: Level[]
  tutorial: boolean
  clearanceTutorial?: boolean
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
      background: 'river',
      contrast: false,
      fps: true,
      shortcuts: defaultKeys(),
    },
  }
}
const KEY = 'riverbeam:1'
function recordKey(l: Level, mode: Mode, rules: Ruleset) {
  return (rules === 'classic' ? '' : 'clearance/') + mode + '/' + l.id + '/' + l.version
}

export class Library {
  data: Account = defaults()
  // An opt-in applies only to the current session. Only the resulting
  // drafts, scores and bookmarks go into the account.
  ruleset: Ruleset = 'classic'
  saved = true
  constructor() {
    try {
      const raw = localStorage.getItem(KEY)
      if (raw) {
        const parsed = JSON.parse(raw)
        if (parsed.records && Array.isArray(parsed.levels) && parsed.settings) {
          // Older saves used a separate river ambience switch.
          const { ambient, ...settings } = parsed.settings
          this.data = {
            ...this.data,
            ...parsed,
            settings: {
              ...this.data.settings,
              ...settings,
              background: settings.background ?? (ambient === false ? 'none' : 'river'),
              shortcuts: restoreKeys(settings.shortcuts),
            },
          }
          // A save at a former campaign finale can continue directly in
          // the expansion. Keep bookmarks on revisits and in the other mode.
          for (const rules of ['classic', 'clearance'] as const) {
            const field = rules === 'classic' ? 'last' : 'clearanceLast'
            const index = this.data[field]
            if (index === undefined || ![chapterSize, 4 * chapterSize, 6 * chapterSize].includes(index + 1))
              continue
            const next = campaign[index + 1]
            if (
              next &&
              this.completed(index, rules) &&
              !this.data.records[recordKey(next, 'campaign', rules)]
            )
              this.data[field] = index + 1
          }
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
  get last() {
    return this.bookmark(this.ruleset) ?? 0
  }
  set last(value: number) {
    if (this.ruleset === 'classic') this.data.last = value
    else this.data.clearanceLast = value
  }
  bookmark(rules: Ruleset) {
    const index = rules === 'classic' ? this.data.last : this.data.clearanceLast
    if (index === undefined || !this.unlocked(index)) return
    // The map creates empty records. Only entering a crossing stores a draft,
    // and that draft still marks the crossing after clearing the bridge.
    const record = this.data.records[recordKey(campaign[index], 'campaign', rules)]
    if (index > 0 || record?.draft || record?.best) return index
  }
  get tutorial() {
    return this.ruleset === 'classic'
      ? this.data.tutorial
      : (this.data.clearanceTutorial ?? this.data.tutorial)
  }
  set tutorial(value: boolean) {
    if (this.ruleset === 'classic') this.data.tutorial = value
    else this.data.clearanceTutorial = value
  }
  nextVersion(l: Level) {
    const prefix = 'custom/' + l.id + '/'
    let last = l.version
    for (const name of Object.keys(this.data.records)) {
      const key = name.replace(/^clearance\//, '')
      if (key.startsWith(prefix)) {
        const version = Number(key.slice(prefix.length))
        if (Number.isSafeInteger(version)) last = Math.max(last, version)
      }
    }
    return last + 1
  }
  verified(l: Level) {
    return this.record(l, 'custom').best?.solver === solverVersion(this.ruleset)
  }
  store(l: Level) {
    const i = this.levels.findIndex((r) => r.id === l.id)
    if (i === -1) this.levels.push(l)
    else {
      const previous = this.levels[i]
      // Retain a compatible working copy when adjusting cost or traffic.
      // Tests, records and variants continue to belong to one revision.
      if (
        previous.version !== l.version &&
        JSON.stringify(previous.anchors) === JSON.stringify(l.anchors)
      ) {
        for (const rules of ['classic', 'clearance'] as const) {
          if (this.data.records[recordKey(l, 'custom', rules)]) continue
          const draft = this.data.records[recordKey(previous, 'custom', rules)]?.draft
          if (!draft?.edges.length) continue
          const { cost, used } = bill(draft)
          if (
            cost <= l.budget &&
            materials.every((m) => (used[m] ?? 0) <= allowance(l, m)) &&
            !draft.nodes.some((n) => !n.fixed && buried(l, n))
          )
            this.record(l, 'custom', rules).draft = draft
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
  record(l: Level, mode: Mode, rules = this.ruleset) {
    const key = recordKey(l, mode, rules)
    return (this.data.records[key] ??= {})
  }
  alternate(l: Level, mode: Mode): RecordData | undefined {
    const rules = this.ruleset === 'classic' ? 'clearance' : 'classic'
    return this.data.records[recordKey(l, mode, rules)]
  }
  draft(l: Level, mode: Mode) {
    const record = this.record(l, mode)
    const copyFirst = mode === 'campaign' || this.ruleset === 'clearance'
    const source = copyFirst && !record.draft ? this.alternate(l, mode) : undefined
    const d = record.draft ?? source?.draft
    if (d) {
      const anchored = d.nodes.filter((n) => n.fixed)
      if (anchored.length === l.anchors.length && anchored.every((n, i) => dist(n, l.anchors[i]) < 1e-5)) {
        if (source) {
          record.draft = structuredClone(d)
          if (source.rules) record.rules = { ...source.rules }
          return record.draft
        }
        return d
      }
    }
    return emptyDesign(l)
  }
  unlocked(i: number) {
    return !!campaign[i] && (i === 0 || this.completed(i - 1) || this.completed(i))
  }
  completed(i: number, rules?: Ruleset): boolean {
    // Derive progress from both sets of records so existing saves work as-is.
    if (!rules) return this.completed(i, 'classic') || this.completed(i, 'clearance')
    return !!this.data.records[recordKey(campaign[i], 'campaign', rules)]?.best
  }
  get count() {
    return campaign.filter((_, i) => this.completed(i)).length
  }
  win(l: Level, d: Design, mode: Mode, peak: number, tick: number, requestTick?: number) {
    if (mode === 'sandbox') return false
    const record = this.record(l, mode)
    const cost = bill(d).cost
    const solver = solverVersion(this.ruleset)
    const improved =
      !record.best ||
      record.best.solver !== solver ||
      record.best.cost > cost ||
      (record.best.cost === cost && record.best.requestTick === undefined && requestTick !== undefined)
    if (improved) record.best = { cost, design: d, peak, tick, requestTick, solver }
    if (l === campaign[0]) this.tutorial = false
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
