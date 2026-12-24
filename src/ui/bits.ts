import {
  Activity,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  ArrowUpRight,
  AudioLines,
  Award,
  Blocks,
  Box,
  Boxes,
  Car,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CircleCheck,
  CircleHelp,
  Clock3,
  Coins,
  Copy,
  CornerUpLeft,
  Crosshair,
  Download,
  Eye,
  EyeOff,
  FastForward,
  FilePlus,
  Flag,
  FolderOpen,
  Gauge,
  GraduationCap,
  Grid2X2,
  Hammer,
  Hand,
  HardHat,
  Home,
  Hourglass,
  Info,
  Keyboard,
  Layers,
  Lightbulb,
  LockKeyhole,
  Map,
  MapPin,
  Maximize,
  Menu,
  Minimize,
  Minus,
  Monitor,
  Mountain,
  Mouse,
  MousePointer2,
  Move,
  Music,
  OctagonAlert,
  Orbit,
  PanelRightOpen,
  Pause,
  PencilRuler,
  Play,
  Plus,
  Redo2,
  RefreshCw,
  RotateCcw,
  RotateCw,
  Route,
  Save,
  ScanLine,
  Settings2,
  Settings,
  Ship,
  SkipForward,
  StepForward,
  SlidersHorizontal,
  Sparkles,
  Square,
  Star,
  Sun,
  Tangent,
  Timer,
  TrainFront,
  Trash2,
  Trees,
  Trophy,
  Truck,
  Undo2,
  Upload,
  Volume2,
  VolumeX,
  Waves,
  Wind,
  Wrench,
  X,
  ZoomIn,
  ZoomOut,
  Split,
  Waypoints,
  FlipHorizontal2,
  MousePointerClick,
  TriangleAlert,
  type IconNode,
} from 'lucide'
import { properties, type Group, type Material } from '../core/model'
import { routeName } from '../core/levels'
const icons = {
  Activity,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  ArrowUpRight,
  AudioLines,
  Award,
  Blocks,
  Box,
  Boxes,
  Car,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CircleCheck,
  CircleHelp,
  Clock3,
  Coins,
  Copy,
  CornerUpLeft,
  Crosshair,
  Download,
  Eye,
  EyeOff,
  FastForward,
  FilePlus,
  Flag,
  FolderOpen,
  Gauge,
  GraduationCap,
  Grid2X2,
  Hammer,
  Hand,
  HardHat,
  Home,
  Hourglass,
  Info,
  Keyboard,
  Layers,
  Lightbulb,
  LockKeyhole,
  Map,
  MapPin,
  Maximize,
  Menu,
  Minimize,
  Minus,
  Monitor,
  Mountain,
  Mouse,
  MousePointer2,
  Move,
  Music,
  OctagonAlert,
  Orbit,
  PanelRightOpen,
  Pause,
  PencilRuler,
  Play,
  Plus,
  Redo2,
  RefreshCw,
  RotateCcw,
  RotateCw,
  Route,
  Save,
  ScanLine,
  Settings2,
  Settings,
  Ship,
  SkipForward,
  StepForward,
  SlidersHorizontal,
  Sparkles,
  Square,
  Star,
  Sun,
  Tangent,
  Timer,
  TrainFront,
  Trash2,
  Trees,
  Trophy,
  Truck,
  Undo2,
  Upload,
  Volume2,
  VolumeX,
  Waves,
  Wind,
  Wrench,
  X,
  ZoomIn,
  ZoomOut,
  Split,
  Waypoints,
  FlipHorizontal2,
  MousePointerClick,
  TriangleAlert,
}
export type Icon = keyof typeof icons
export const escape = (s: unknown) =>
  String(s).replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!,
  )
export function icon(name: Icon, size = 20) {
  const paths: IconNode = icons[name]
  return (
    '<svg aria-hidden="true" width="' +
    size +
    '" height="' +
    size +
    '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round">' +
    paths
      .map(
        ([tag, props]) =>
          '<' +
          tag +
          ' ' +
          Object.entries(props)
            .map(([k, v]) => k + '="' + v + '"')
            .join(' ') +
          '/>',
      )
      .join('') +
    '</svg>'
  )
}

export function button(action: string, label: string, symbol?: Icon, cls = '', disabled = false, tip = '') {
  return `<button type="button" class="${cls}" data-action="${action}" ${tip ? 'aria-label="' + escape(tip) + '" data-tip="' + escape(tip) + '"' : ''} ${disabled ? 'disabled' : ''}>${symbol ? icon(symbol) : ''}${label}</button>`
}
export const tool = (a: string, i: Icon, tip: string, active = false, disabled = false) =>
  button(a, '', i, 'icon' + (active ? ' active' : ''), disabled, tip)
export const money = (n: number) => '$' + n.toLocaleString('en-US')
export const number = (n: number) => String(n).padStart(2, '0')
export const metric = (n: number) => Number(n.toFixed(2)) + ' m'
export const routeIcon = (g: Group): Icon =>
  g.type === 'ship'
    ? 'Ship'
    : g.type === 'truck'
      ? 'Truck'
      : ['train', 'freight', 'express'].includes(g.type)
        ? 'TrainFront'
        : 'Car'
export const vehicle = (g: Group) => icon(routeIcon(g), 17) + routeName(g)
export const heading = (small: string, title: string) =>
  `<div class="eyebrow">${escape(small)}</div><h2>${escape(title)}</h2>`
export const toggle = (action: string, label: string, on: boolean, desc = '') =>
  `<button class="toggle" role="switch" aria-checked="${on}" data-action="${action}"><span>${label}${desc ? '<small>' + desc + '</small>' : ''}</span><i></i></button>`
export const field = (name: string, label: string, value: string | number, type = 'number', attrs = '') =>
  `<label>${label}<input type="${type}" data-field="${name}" value="${escape(value)}" ${attrs}></label>`
export const select = (
  name: string,
  label: string,
  value: string | number,
  options: (string | [string | number, string])[],
) =>
  `<label>${label}<select data-field="${name}">${options
    .map((o) => {
      const [v, s] = typeof o === 'string' ? [o, o] : o
      return (
        '<option value="' +
        escape(v) +
        '" ' +
        (v === value ? 'selected' : '') +
        '>' +
        escape(s) +
        '</option>'
      )
    })
    .join('')}</select></label>`
export const mark = `<svg viewBox="0 0 80 46" fill="none" stroke="currentColor" stroke-width="5" stroke-linejoin="round" aria-hidden="true"><path d="M2 32H78M6 32L23 5L40 32L57 5L74 32M23 5H57"/><path d="M7 42Q15 37 23 42T40 42T57 42T73 42" stroke-width="4"/></svg>`
export function materialIcon(m: Material, push = true) {
  const col = '#' + properties[m].color.toString(16).padStart(6, '0')
  const cable = m === 'main' || m === 'cable'
  const inner =
    m === 'stone'
      ? `<g transform="translate(20 16) rotate(-23)" stroke="#87715b" stroke-width=".8" fill="${col}"><path d="M-16 -10h32V9h-32z"/><path d="M-16 -4h32v7h-32z" fill="#c6a77d"/><path d="M-6 -10v6m12 -6v6M0 -4v7m-6 0v6M6 3v6" fill="none"/><path d="M-16 -9h32" stroke="#fff0d3"/></g>`
      : cable
        ? `<path d="M5 8Q20 ${m === 'main' ? 40 : 23} 35 8" stroke="#b6dce5" stroke-width="${m === 'main' ? 4 : 2.5}" fill="none"/><circle cx="5" cy="8" r="3" fill="#ecf4eb"/><circle cx="35" cy="8" r="3" fill="#ecf4eb"/>`
        : m === 'hydraulic'
          ? `<path d="M7 25L33 6" stroke="silver" stroke-width="5"/><path d="M7 25L23 14" stroke="#ffb434" stroke-width="10"/><path d="M${push ? '25 4l9 1-2 9' : '34 14l-9-1 2-9'}" fill="none" stroke="white" stroke-width="2"/>`
          : `<g transform="translate(20 16) rotate(-31)"><path fill="${col}" d="M-17 -8h34v16h-34z"/><path d="M-17 -5h34v10h-34z" fill="#000" opacity=".23"/><path stroke="#fff" opacity=".65" d="M-17 -7h34"/><path stroke="#261d16" opacity=".4" d="M-17 -4h34"/><circle cx="-12" r="1.45" fill="#f3e7d6"/><circle cx="12" r="1.45" fill="#f3e7d6"/></g>`
  return '<svg width="40" height="32" viewBox="0 0 40 32" aria-hidden="true">' + inner + '</svg>'
}
