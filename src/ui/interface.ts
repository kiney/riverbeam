import { allowance, assignSplitSide, erase } from '../core/build'
import { newLevel, useTemplate, type Section } from '../core/author'
import { campaign, chapters } from '../core/levels'
import { clamp, startingDesign, round } from '../core/model'
import type { Game, Modal } from '../game/game'
import { defaultKeys, type ActionKey } from '../game/keys'
import { icon, metric } from './bits'
import { matchTrack } from '../game/tracks'
import { patchFields } from './fields'
import { dialogs } from './dialogs'
import { home, levels, phaseLabel, play, soundButton } from './screens'
import { authorAction, authorChange, editor, library, section } from './workshop'

const $ = <T extends HTMLElement = HTMLElement>(selector: string) => document.querySelector<T>(selector)
const input = (name: string) => $<HTMLInputElement>('[data-field="' + name + '"]')?.value ?? ''
export class UI {
  root = $('#ui')!
  modal = $('#modal')!
  toast = $('#toast')!
  timeout = 0
  tooltip = document.createElement('div')
  private lastDisplay = 0
  constructor(public game: Game) {
    this.tooltip.id = 'tooltip'
    document.body.append(this.tooltip)
    document.addEventListener('click', (e) => {
      const target = e.target as Element
      if (target.classList.contains('scrim')) {
        game.open()
        return
      }
      const button = target.closest<HTMLButtonElement>('[data-action]')
      if (button && !button.disabled) {
        this.tooltip.hidden = true
        game.sound.cue('tap')
        this.action(button.dataset.action!)
      }
    })
    const highlightPart = (e: Event) => {
      const sides = game.builder?.sides
      if (!sides) return
      const row = (e.target as Element).closest<HTMLElement>('[data-split-row]')
      sides.highlight = row ? Number(row.dataset.splitRow) : undefined
    }
    document.addEventListener('focusin', highlightPart)
    document.addEventListener('pointerover', (e) => {
      highlightPart(e)
      const target = (e.target as Element).closest<HTMLElement>('[data-tip]')
      if (!target || target.matches(':disabled')) {
        this.tooltip.hidden = true
        return
      }
      const rect = target.getBoundingClientRect()
      const tooltip = this.tooltip
      tooltip.innerText = target.dataset.tip!
      tooltip.hidden = false
      const w = tooltip.offsetWidth,
        h = tooltip.offsetHeight
      tooltip.style.left = clamp((rect.left + rect.right - w) / 2, 8, innerWidth - w - 8) + 'px'
      tooltip.style.top = (rect.top > h + 12 ? rect.top - h - 8 : rect.bottom + 8) + 'px'
    })
    this.tooltip.hidden = true
    document.addEventListener('change', (e) => this.change(e.target as HTMLInputElement))
    document.addEventListener('input', (e) => {
      const el = e.target as HTMLInputElement
      if (el.dataset.field === 'volume') {
        game.settingsData.volume = +el.value
        game.sound.apply()
      }
    })
    document.addEventListener('fullscreenchange', () => this.render())
  }
  notice(text: string) {
    this.toast.textContent = text
    this.toast.classList.add('visible')
    clearTimeout(this.timeout)
    this.timeout = window.setTimeout(() => this.toast.classList.remove('visible'), 2700)
  }
  render() {
    const g = this.game
    g.fitPanels()
    g.world.drawingTracks = g.screen === 'build' && !!g.builder.track
    this.tooltip.hidden = true
    g.world.dirty = true
    const authorScroll = $('.author-body')?.scrollTop ?? 0
    const sectionName = $('.tabs .active')?.textContent
    const parts = $('.split-list')
    const partsScroll = parts?.scrollTop ?? 0
    const focused = $('.split-panel button:focus-visible')?.dataset.action
    document.body.dataset.screen = g.screen
    const markup =
      g.screen === 'home'
        ? home(g)
        : g.screen === 'levels'
          ? levels(g)
          : g.screen === 'library'
            ? library(g)
            : g.screen === 'edit'
              ? editor(g)
              : play(g)
    if (g.screen === 'edit' && sectionName) {
      const temp = document.createElement('div')
      temp.innerHTML = markup
      patchFields(this.root, temp)
    } else this.root.innerHTML = markup
    if ($('.author-body') && sectionName === $('.tabs .active')?.textContent)
      $('.author-body')!.scrollTop = authorScroll
    else if ($('.author-body')) $('.author-body')!.scrollTop = 0
    if (parts) {
      const list = $('.split-list')
      if (list && list.dataset.site === parts.dataset.site) list.scrollTop = partsScroll
      if (focused) $('.split-panel [data-action="' + focused + '"]')?.focus({ preventScroll: true })
    }
    this.renderModal()
    this.refresh(true)
  }
  renderModal() {
    const g = this.game
    const scroll = this.modal.querySelector('.dialog')?.scrollTop ?? 0
    const open = $<HTMLDetailsElement>('#key-list')?.open ?? false
    this.modal.innerHTML = dialogs(g)
    this.root.inert = !!g.modal
    this.tooltip.hidden = true
    if (open && $('#key-list')) $<HTMLDetailsElement>('#key-list')!.open = true
    const d = $('.dialog')
    if (d) {
      d.scrollTop = scroll
      d.querySelector('button')?.focus({ preventScroll: true })
    }
  }
  refresh(force = false) {
    const g = this.game
    const now = performance.now()
    if (!force && now - this.lastDisplay < 60) return
    this.lastDisplay = now
    const s = g.sim
    if (g.isPlaying || g.screen === 'edit') {
      const lens = g.lens
      const mark = (name: string, active: boolean) =>
        $('.camera [data-action="' + name + '"]')?.classList.toggle('active', active)
      mark('side', lens.side)
      mark('orbit', !lens.side && lens.follow === -1)
      mark('follow', lens.follow >= 0)
      mark('inside', lens.follow >= 0 && lens.inside)
    }
    if (s) {
      const time = $('#time'),
        peak = $('#maximum'),
        distance = $('#distance')
      const broken = $('#damage-count')
      const quake = $('#traffic-quake')
      if (quake) quake.hidden = !s.quake || s.current?.type !== 'traffic' || s.blocked
      const phase = $('#phase-name')
      if (phase) {
        const label = phaseLabel(g)
        if (phase.textContent !== label) phase.textContent = label
      }
      if (broken) broken.textContent = s.breaks + ' broken'
      if (time) time.innerText = s.time.toFixed(2) + ' s'
      if (peak) peak.innerText = 'Peak ' + (s.bridge.peak * 100).toFixed(1) + '%'
      if (distance) {
        if (s.blocked) {
          distance.innerText = s.breaks ? s.breaks + (s.breaks === 1 ? ' break' : ' breaks') : 'No breaks'
        } else if (s.lift) {
          const c = s.lift.convoy
          distance.innerText = 'Y ' + c.floor.toFixed(1) + ' → ' + c.lift!.to + ' m'
        } else if (s.current?.type === 'traffic') {
          const arriving = s.traffic.find((c) => c.lift && Number.isFinite(c.remaining))
          const remaining = s.traffic
            .filter((c) => !c.finished)
            .map((c) => c.remaining)
            .filter(Number.isFinite)
          distance.innerText = arriving
            ? metric(arriving.remaining) + ' to lift'
            : remaining.length
              ? metric(Math.max(...remaining)) + ' to flag'
              : ''
        } else if (s.current?.type === 'open' || s.current?.type === 'close') {
          const drives = s.bridge.links.filter((l) => l.kind === 'hydraulic' && !l.broken)
          const stroke = Math.max(0, ...drives.map((l) => Math.abs(l.rest / l.length0 - 1) * 200))
          distance.innerText = Math.round(stroke) + '% open · ' + s.bridge.splits.length + ' split'
        } else distance.innerText = ''
      }
    } else if (g.screen === 'build') {
      const cursor = $('#cursor-readout'),
        p = g.builder.snap
      if (cursor && p)
        cursor.innerHTML =
          icon('Crosshair', 15) +
          ' X ' +
          round(p.x, 0.01).toFixed(1) +
          ' &nbsp; Y ' +
          round(p.y, 0.01).toFixed(1)
    }
  }
  change(el: HTMLInputElement) {
    const g = this.game,
      name = el.dataset.field
    if (!name) return
    if (name === 'quality') {
      g.settingsData.quality = el.value as 'high' | 'low' | 'medium'
      g.settings()
      g.library.save()
    } else if (name === 'sound') {
      const { value } = el
      if (value === 'river' || value === 'music' || value === 'none') g.settingsData.background = value
      g.settingsData.muted = value === 'mute'
      g.sound.start()
      g.sound.apply()
      g.library.save()
      const toggle = this.root.querySelector('[data-action="sound"]')
      if (toggle) toggle.outerHTML = soundButton(g)
      if (value === 'none') g.sound.cue('select')
    } else if (name === 'volume') {
      g.library.save()
      g.sound.cue('select')
    } else if (g.screen === 'edit' && !g.modal) {
      let value = el.value
      if (el.type === 'number') {
        if (!value || !Number.isFinite(+value)) {
          this.render()
          return
        }
        value = String(clamp(round(+value, +el.step || 1), +el.min, +el.max))
      }
      authorChange(g, name, value)
    }
  }
  action(action: string) {
    const g = this.game,
      b = g.builder,
      s = g.sim,
      lens = g.lens,
      config = g.settingsData
    const [id, arg, arg2] = action.split(':'),
      i = +arg
    switch (id) {
      case 'home':
        g.home()
        return
      case 'continue':
        g.resumeCampaign(arg === 'classic' || arg === 'clearance' ? arg : undefined)
        return
      case 'clearance':
        if (!s) g.open('clearance')
        return
      case 'enable-clearance':
      case 'use-classic':
      case 'copy-to-classic':
        g.chooseRuleset(id === 'enable-clearance' ? 'clearance' : 'classic', id === 'copy-to-classic')
        return
      case 'profile':
        g.inspectProfile(i || 0)
        this.root
          .querySelector<HTMLButtonElement>('[data-action="' + action + '"]')
          ?.focus({ preventScroll: true })
        return
      case 'remove-risk': {
        if (!g.inspecting || g.screen !== 'build' || g.conflicts[g.profileIndex]?.edge.id !== i) return
        const index = Math.min(g.profileIndex, Math.max(0, g.conflicts.length - 2))
        const edit = erase(g.level, b.value, [], [i], [], b.rules)
        if (b.apply(edit)) {
          g.changed(true, index)
          this.notice('One member removed · Undo to restore')
        } else this.notice(edit.error)
        return
      }
      case 'profile-visible':
        g.showProfile = !g.showProfile
        if (!g.showProfile) g.inspecting = false
        break
      case 'campaign':
      case 'sandbox':
        g.levels(id)
        return
      case 'library':
        g.levels('custom')
        return
      case 'chapter':
        if (g.screen === 'levels' && chapters[i]) {
          g.chapter = i
          this.render()
          this.root
            .querySelector<HTMLButtonElement>('.chapters [aria-current]')
            ?.focus({ preventScroll: true })
        }
        return
      case 'level':
        g.play(campaign[i], g.mode)
        return
      case 'close':
        g.open()
        return
      case 'confirm': {
        const fn = g.confirm?.action
        g.open()
        fn?.()
        return
      }
      case 'pause-menu':
        g.open('pause')
        return
      case 'settings':
      case 'help':
      case 'new':
      case 'rules':
      case 'overview':
      case 'files':
        g.open(id as Modal)
        return
      case 'fullscreen':
        if (!document.fullscreenEnabled) {
          this.notice('Fullscreen is unavailable here.')
          return
        }
        void (
          document.fullscreenElement
            ? document.exitFullscreen()
            : document.documentElement.requestFullscreen()
        ).catch(() => this.notice('Fullscreen is unavailable here.'))
        return
      case 'return':
        g.returnToList()
        return
      case 'guide':
      case 'skip-guide':
        g.library.tutorial = !g.tutorial
        g.intro = false
        g.hint = -1
        g.library.save()
        g.modal = undefined
        break
      case 'fps':
      case 'contrast':
      case 'sound':
      case 'motion': {
        const key = id === 'sound' ? 'muted' : id
        config[key] = !config[key]
        g.library.save()
        g.settings()
        break
      }
      case 'rebind':
        g.rebind = arg as ActionKey
        g.open('rebind')
        return
      case 'defaults':
        config.shortcuts = defaultKeys()
        g.library.save()
        break
      case 'rule':
        g.updateRules(arg as 'freeBudget')
        return
      case 'create': {
        const src = input('template'),
          l = src === 'blank' ? newLevel() : useTemplate(campaign[+src])
        l.name = input('new-name').trim() || l.name
        g.edit(l)
        return
      }
      case 'section':
        section(g, arg as Section)
        return
      case 'hint':
        g.hint = g.hint === -1 ? 0 : -1
        break
      case 'hint-next':
        g.hint++
        break
      case 'dismiss':
        g.hint = -1
        g.intro = false
        g.record.intro = true
        g.library.save()
        break
      case 'variant': {
        ;(g.record.variants ??= []).push({ name: input('variant') || 'Design', design: b.value })
        g.store()
        this.notice(g.library.saved ? 'Design saved' : 'Design kept for this tab only.')
        break
      }
      case 'drop':
        g.ask('Delete design?', g.record.variants![i].name, 'Delete', () => {
          g.record.variants!.splice(i, 1)
          g.store()
          g.open('files')
        })
        return
      case 'replay-best':
        if (g.screen === 'test') g.build()
        g.run(false, false, true)
        return
      case 'copy-other':
      case 'load':
      case 'restore': {
        const design =
          id === 'copy-other'
            ? structuredClone(g.library.alternate(g.level, g.mode)?.draft)
            : id === 'load'
              ? g.record.variants![i].design
              : g.record.best!.design
        if (!design) return
        if (g.limits(design)) {
          this.notice('Enable matching sandbox rules first.')
          return
        }
        if (g.screen === 'test') g.build()
        b.commit(design)
        g.modal = undefined
        g.changed()
        return
      }
      case 'restart-guide':
        g.ask(
          'Restart the tutorial?',
          'Start with empty banks and the original tools. Undo restores the previous bridge.',
          'Restart',
          () => {
            if (g.sim) g.build()
            g.library.tutorial = true
            g.hint = -1
            g.guideFailed = false
            g.record.failed = 0
            b.commit(startingDesign(g.level))
            g.changed()
            g.resetTools()
            this.action('fit')
          },
        )
        return
      case 'repair-view':
        b.repairView = !b.repairView
        break
      case 'clear':
        g.ask(
          g.level.original ? 'Restore the original bridge?' : 'Clear the bridge?',
          g.level.original
            ? 'Return the bridge and repair supplies to their starting state. Undo restores your changes.'
            : 'Remove all parts from this design. You can undo this action.',
          g.level.original ? 'Restore' : 'Clear',
          () => {
            b.commit(startingDesign(g.level))
            g.changed()
          },
        )
        return
      case 'undo':
      case 'redo':
        g.undo(id === 'redo')
        return
      case 'reset':
        if (s) {
          g.run(false, true, g.replayBest)
          return
        }
        if (g.screen === 'build') g.resetTools()
        this.action('fit')
        return
      case 'fit':
      case 'orbit':
      case 'side': {
        const target =
          id === 'fit' && g.screen === 'edit'
            ? lens.editorView(g.level, g.workshop!.section)
            : id === 'side'
              ? lens.snapshot()
              : lens.setup(
                  g.level,
                  g.screen === 'edit' ? 'edit' : id === 'orbit' || s ? 'test' : 'build',
                  g.clearance,
                )
        if (id === 'side') {
          target.pitch = 0
          target.yaw = 0
          target.perspective = 0
        }
        lens.go(target, config.motion)
        g.world.dirty = true
        break
      }
      case 'zoom-in':
      case 'zoom-out':
        lens.zoom(id === 'zoom-in' ? -0.19 : 0.19)
        g.world.dirty = true
        break
      case 'test':
      case 'quick':
        g.run(id === 'quick')
        return
      case 'traffic':
        g.traffic()
        return
      case 'build':
        g.build()
        return
      case 'next':
        g.next()
        return
      case 'rewind':
      case 'review':
      case 'impact':
        void g.rewind(id === 'review' ? 'peak' : id === 'impact' ? 'impact' : 'crack')
        return
      case 'result':
        g.showResult()
        return
      case 'live':
      case 'peak':
      case 'plain':
        g.load = id === 'plain' ? 'off' : id
        break
      case 'pause':
        g.clock.paused = !g.clock.paused
        break
      case 'step':
        g.stepOnce()
        return
      case 'fast':
      case 'slow': {
        const rate = id === 'fast' ? 4 : 0.25
        g.clock.rate = g.clock.rate === rate ? 1 : rate
        g.clock.paused = false
        break
      }
      case 'follow':
      case 'inside': {
        const count = s?.traffic.flatMap((c) => c.bodies).length ?? 0
        if (!count) return
        if (id === 'inside') {
          lens.inside = !lens.inside
          lens.follow = Math.max(0, lens.follow)
        } else lens.follow = arg !== undefined ? clamp(i, 0, count - 1) : (lens.follow + 1) % count
        lens.slide = undefined
        break
      }
      case 'lab':
        if (g.reviewedRun) return
        g.lab = !g.lab
        break
      case 'skip':
        g.skipPhase()
        return
      case 'quake':
      case 'open-drive':
      case 'close-drive':
      case 'manual':
      case 'driver':
        if (!s || g.mode !== 'sandbox') return
        g.experiment = true
        if (id === 'quake') s.tremor(5)
        if (id === 'manual') s.manual = !s.manual
        if (id === 'open-drive' || id === 'close-drive')
          s.manualDrive = id === 'open-drive' ? 'open' : 'close'
        if (id === 'driver') s.driver = s.driver ? undefined : { gas: 0, steering: 0, brake: false }
        break
      case 'mat':
        g.tool(i)
        return
      case 'cancel':
        g.penChanged(true)
        return
      case 'split':
        if (!allowance(g.level, 'hydraulic', b.rules)) return
        b.split = !b.split
        g.penChanged(true)
        return
      case 'split-sides':
        if (!allowance(g.level, 'hydraulic', b.rules)) return
        b.editSides()
        if (!b.sides) {
          b.split = true
          this.notice('Click a joint to split it, then Shift-click it to assign sides.')
        }
        g.penChanged()
        return
      case 'split-link':
      case 'split-site': {
        const s = b.sides
        if (!s) return
        if (id === 'split-link') b.editSides(s.current.id, !s.linked)
        else b.editSides(s.sites[(s.index + i + s.sites.length) % s.sites.length][0].id, s.linked)
        g.penChanged()
        return
      }
      case 'split-side':
      case 'split-reset': {
        const s = b.sides
        if (!s) return
        const side = id === 'split-reset' ? 'auto' : arg2
        if (side !== 'left' && side !== 'right' && side !== 'auto') return
        const row = s.members[i]
        const ends = id === 'split-reset' ? s.members.flatMap((m) => m.ends) : row?.ends
        if (!ends || row?.choice === side) return
        const edit = assignSplitSide(g.level, b.value, ends, side, b.rules)
        if (!b.apply(edit)) {
          this.notice(edit.error)
          return
        }
        b.editSides(s.current.id, s.linked)
        g.changed(false)
        return
      }
      case 'tracks':
      case 'lane-both':
      case 'lane-front':
      case 'lane-back': {
        if (b.middle === undefined) return
        const mode =
          id === 'tracks'
            ? b.track === 'both'
              ? 'front'
              : b.track === 'front'
                ? 'back'
                : 'both'
            : id === 'lane-front'
              ? 'front'
              : id === 'lane-back'
                ? 'back'
                : 'both'
        b.trackMode(mode)
        g.penChanged()
        return
      }
      case 'match-track': {
        if (b.middle === undefined) return
        const match = matchTrack(g.level, b.value, b.middle, b.rules)
        if (!match) return
        if (!b.apply(match.edit)) {
          this.notice(match.edit.error)
          return
        }
        b.trackMode('both')
        g.sound.cue('place')
        g.changed()
        return
      }
      case 'copy': {
        const error = b.duplicate()
        if (error) this.notice(error)
        g.penChanged()
        return
      }
      case 'paste':
        if (!b.clip) {
          this.notice('Copy a selection first')
          return
        }
        b.clear()
        b.split = false
        b.pasting = true
        g.penChanged()
        return
      case 'flip':
        b.flipping = !b.flipping
        g.penChanged()
        return
      case 'delete': {
        if (!b.removing && b.selection.length) b.move({ x: 0, y: 0 }, lens)
        if (b.removing && b.apply(b.removing)) g.changed()
        else if (b.removing?.error) this.notice(b.removing.error)
        return
      }
      case 'width':
        b.pen.both = false
        b.pen.back = b.z - 10
        b.pen.mirror = true
        g.penChanged(true)
        return
      case 'plane':
        if (b.pen.mirror) b.lane(i - b.z)
        else b.planes(i, b.pen.back)
        g.penChanged()
        return
      case 'a+':
      case 'a-':
      case 'b+':
      case 'b-': {
        const key = id[0] === 'a' ? 'front' : 'back'
        const delta = id[1] === '+' ? 5 : -5
        b.planes(b.pen.front + (key === 'front' ? delta : 0), b.pen.back + (key === 'back' ? delta : 0))
        g.penChanged()
        return
      }
      case 'road':
        b.pen.road = b.pen.road === 'auto' ? 'on' : b.pen.road === 'on' ? 'off' : 'auto'
        g.penChanged()
        return
      case 'thin':
      case 'mirror':
      case 'cross':
        if (b.sides && id === 'mirror') {
          if (b.sides.canLink) this.action('split-link')
          return
        }
        if (id === 'mirror') b.pen.both = false
        b.pen[id] = !b.pen[id]
        if (id === 'mirror' && b.pen.mirror && b.start && b.start.z !== b.z) b.clear()
        g.penChanged()
        return
      case 'detail':
        if (b.sides) {
          g.penChanged(true)
          return
        }
        b.advanced = !b.advanced
        break
      case 'backgrid':
        b.backGrid = !b.backGrid
        break
      case 'fine':
      case 'grid':
        b[id] = !b[id]
        g.penChanged()
        return
      default:
        authorAction(g, id, i, +arg2)
        return
    }
    this.render()
  }
}
