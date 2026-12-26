import { defaultPen, draw, findNode } from './build'
import { byId, emptyDesign, point, type Edge, type Level, type Material, type Point } from './model'
import { baseLevel, pair, land, freight, sail, passage, traffic, twin, shelf } from './site'

// Lay the inherited spans with the ordinary builder so shared rails, deck
// faces, curve joints and automatic braces behave exactly like player work.
function repair(
  l: Level,
  build: (
    line: (mat: Material, x: number, y: number, u: number, v: number, control?: Point) => void,
  ) => void,
  origin: (edge: Edge, a: Point, b: Point) => Edge['origin'] = () => 'existing',
) {
  let draft = emptyDesign(l)
  const pen = defaultPen(l)
  build((mat, x, y, u, v, control) => {
    const start = findNode(draft, point(x, y, pen.front))
    if (!start) throw new Error(l.name + ' missing joint ' + x + ',' + y)
    const edit = draw(
      l,
      draft,
      start.id,
      point(u, v, pen.front),
      { ...pen, mat, cross: (y <= 0 && v <= 0) || Math.min(y, v) >= 10 },
      { allTools: true, freeBudget: true },
      control,
    )
    if (!edit.ok) throw new Error(l.name + ' ' + edit.error)
    draft = edit.draft
  })
  const nodes = byId(draft.nodes)
  for (const edge of draft.edges) edge.origin = origin(edge, nodes.get(edge.a)!, nodes.get(edge.b)!)
  return { ...l, original: draft }
}

export const secondLife: Level[] = [
  repair(
    {
      ...baseLevel(80),
      id: 'oldmill',
      name: 'The Old Mill',
      biome: 'Autumn',
      water: -16,
      wind: 2,
      budget: 700,
      target: 540,
      stock: { cable: 4, steel: 4 },
      anchors: [...pair(0), ...pair(80), ...pair(0, 25), ...pair(80, 25)],
      groups: [land('freight', -45, 185, 0, [450000, 450000, 450000, 450000])],
      brief:
        'A mill needs its old road bridge to carry freight trains. Test it first, then reinforce it. The bridge is paid for. Two mirrored strokes can save it.',
      tips: [
        'Run the inherited bridge and inspect the first crack. The entire middle of the truss needs help.',
        'Each tower can pull up on one pair of joints. Try using both pairs of cables to shorten the unsupported span.',
        'Stay the track at X 20 from the west tower and X 60 from the east tower.',
      ],
    },
    (line) => {
      for (let x = 0; x < 80; x += 20) line('iron', x, 0, x + 20, 0)
      for (let x = 0; x < 80; x += 20) {
        line('iron', x, 0, x + 10, -17.5)
        line('iron', x + 10, -17.5, x + 20, 0)
        if (x) line('iron', x - 10, -17.5, x + 10, -17.5)
      }
    },
  ),
  repair(
    {
      ...baseLevel(140),
      id: 'missinglink',
      name: 'Missing Link',
      biome: 'Fjord',
      water: -10,
      current: 7,
      wind: -6,
      budget: 8700,
      target: 7900,
      stock: { iron: 2, steel: 30, heavy: 6 },
      anchors: [...pair(0), ...pair(140), ...pair(30, -15), ...pair(110, -15)],
      heights: { ...shelf(30, -17), ...shelf(110, -17) },
      groups: [land('freight', 185, -85, 0, [350000, 350000, 350000])],
      brief:
        'The flood took a pier and a length of track. Bridge the washout from the surviving stonework. A loaded freight train is already on its way from the east.',
      tips: [
        'The two projecting rail ends need support even after you close the gap. The old foundations can still take more weight.',
        'Reserve Heavy steel for the long bottom chord. Give it a low joint on each side and brace back to the footings.',
        'Replace the missing panel. Join (50, −15) to (90, −15). Tie each low joint to the nearest footing and the two rails directly above it.',
      ],
    },
    (line) => {
      for (const [x, s] of [
        [0, 1],
        [140, -1],
      ]) {
        for (let j = 0; j < 3; j++) line('iron', x + s * j * 20, 0, x + s * (j + 1) * 20, 0)
        for (const i of [20, 40]) line('stone', x + s * 30, -15, x + s * i, 0)
      }
    },
  ),
  repair(
    {
      ...baseLevel(100),
      id: 'heritage',
      name: 'Heritage',
      biome: 'Tuscany',
      water: -12,
      wind: 4,
      budget: 3800,
      target: 3450,
      stock: { iron: 4, cable: 14, steel: 10 },
      anchors: [...pair(0), ...pair(100), ...pair(0, 15), ...pair(100, 15)],
      groups: [freight(-40, 180), sail(50, 65, -12)],
      phases: [traffic(0, 1)],
      brief:
        'The town has protected the old steel arch. Restore its missing braces and suspend a new track above the shipping lane.',
      tips: [
        'The arch is protected but every joint on it can carry a new connection. Repair the two missing panels first.',
        'The two open bays near the crown can fold. Close them with steel diagonals before hanging the five interior rail joints.',
        'Join (50, 15) to (30, 25) and (70, 25) with Steel. Hang the track from Y 15 at X 15, 30, 50, 70 and 85.',
      ],
    },
    (line) => {
      for (const [x, s] of [
        [0, 1],
        [100, -1],
      ]) {
        line('iron', x, 0, x + s * 15, 0)
        line('iron', x + s * 15, 0, x + s * 30, 0)
        line('steel', x, 0, x + s * 15, 15)
        line('steel', x, 15, x + s * 15, 15)
        line('steel', x + s * 15, 15, x + s * 30, 25)
        line('steel', x + s * 30, 25, 50, 30)
        line('steel', x + s * 15, 15, x + s * 30, 15)
        line('steel', x + s * 30, 15, x + s * 30, 25)
        line('steel', x + s * 30, 15, 50, 15)
      }
      line('steel', 50, 30, 50, 15)
    },
    (e) => (e.mat === 'steel' ? 'protected' : 'existing'),
  ),
  repair(
    {
      ...baseLevel(120),
      id: 'extension',
      name: 'The Extension',
      biome: 'Highlands',
      water: -12,
      wind: -7,
      budget: 7000,
      target: 6400,
      stock: { iron: 6, cable: 10, main: 24, steel: 4 },
      anchors: [
        ...twin(0),
        ...twin(120),
        ...[0, 120].flatMap((x) => [point(x, 30, 0), point(x, 30, -10)]),
        ...[30, 60, 90].flatMap((x) => [point(x, -15, 10), point(x, -15, 0)]),
      ],
      heights: { ...shelf(30, -17, 10), ...shelf(60, -17, 10), ...shelf(90, -17, 10) },
      groups: [freight(-40, 195, 5), land('express', 165, -80, -5, [200000, 200000, 200000])],
      phases: [traffic(0, 1)],
      brief:
        'Keep the original Front railway intact. Build the Back line for an oncoming express. The old piers stop at the middle rail.',
      tips: [
        'Select Back. The two tracks share an edge. Six new iron members are enough for six more panels.',
        'Use the high anchors behind the old track for a suspension span. Give the main cable some sag.',
        'Build six 20 m panels on Back. Connect the high anchors with Main cable, control at (60, 0). Hang the five inner joints vertically.',
      ],
    },
    (line) => {
      for (let x = 0; x < 120; x += 20) line('iron', x, 0, x + 20, 0)
      for (const x of [30, 90]) for (const dx of [-10, 10]) line('stone', x, -15, x + dx, 0)
      line('stone', 60, -15, 60, 0)
    },
    () => 'protected',
  ),
  repair(
    {
      ...baseLevel(140),
      id: 'newpassage',
      name: 'New Passage',
      biome: 'Estuary',
      water: -4,
      wind: 3,
      budget: 2400,
      target: 2150,
      stock: { iron: 21, hydraulic: 4 },
      anchors: [
        ...pair(0),
        ...pair(140),
        ...pair(40),
        ...pair(100),
        ...pair(20, -15),
        ...pair(120, -15),
        ...pair(45, -25),
        ...pair(95, -25),
      ],
      heights: { ...shelf(20, -17), ...shelf(120, -17), ...shelf(45, -27), ...shelf(95, -27) },
      groups: [land('truck', -40, 185), sail(70, 65, -4), land('van', 180, -40)],
      phases: [traffic(0), ...passage(1), traffic(2)],
      brief:
        'A new shipping route crosses the fixed truss. Recover iron from the lower chord, turn the central span into two moving leaves and restore road service after the ship.',
      tips: [
        'Test the old road. The lower chord ties the two halves together even if you split the road.',
        'Right-click the low joint at X 70 to recover iron. Brace each lower tip up to the middle of the road before lifting.',
        'Split at X 70 on the deck. Connect both tips at Y −10 to that split. Push each tip from the closest deep anchor.',
      ],
    },
    (line) => {
      for (const [x, s] of [
        [0, 1],
        [140, -1],
      ]) {
        for (const [a, b] of [
          [0, 20],
          [20, 40],
          [40, 55],
          [55, 70],
        ])
          line('iron', x + s * a, 0, x + s * b, 0)
        line('stone', x + s * 20, -15, x + s * 20, 0)
        for (const j of [40, 55]) line('iron', x + s * j, 0, x + s * 55, -10)
        line('iron', x + s * 55, -10, 70, -10)
        line('iron', x + s * 55, 0, 70, -10)
        if (x === 0) line('iron', 70, 0, 70, -10)
      }
    },
    (e, a, b) =>
      e.mat === 'iron' && [a, b].some((p) => p.x === 70 && p.y === -10) ? 'salvage' : 'existing',
  ),
  repair(
    {
      ...baseLevel(200),
      id: 'lasttrain',
      name: 'The Last Train',
      biome: 'Dusk',
      water: -12,
      wind: 14,
      budget: 2550,
      target: 2300,
      stock: { iron: 4, stone: 16, cable: 10 },
      anchors: [...pair(0), ...pair(200), ...[30, 50, 150, 170].flatMap((x) => pair(x, -15))],
      heights: { ...shelf(30, -16), ...shelf(50, -16), ...shelf(150, -16), ...shelf(170, -16) },
      groups: [land('train', 245, -100, 0, [240000, 240000, 240000, 240000, 240000])],
      brief:
        'A storm has torn through Citadel. Both towers are damaged. The main cables must stay. Salvage hangers and close the gap for one last evacuation train from the east.',
      tips: [
        'Repair both towers before testing. Spread the force at each summit over three track joints. The main cables weigh more than the train.',
        'The outer hangers duplicate the support from the stonework. Recover both pairs to replace missing hangers in the middle.',
        'Add the missing inner shoulders at (50, 15) and (150, 15). Tie each shoulder to the summit and the two nearest deck joints. Replace the two panels and hang X 80, 100 and 120.',
      ],
    },
    (line) => {
      for (const [x, s] of [
        [0, 1],
        [200, -1],
      ]) {
        for (let j = 0; j < 4; j++) line('iron', x + s * j * 20, 0, x + s * (j + 1) * 20, 0)
        const c = x + s * 40
        for (const dx of [-10, 10]) {
          line('stone', c + dx, -15, c, 0)
          line('stone', c + dx, -15, c + dx * 2, 0)
        }
        line('stone', c, 0, c, 15)
        line('stone', c, 15, c, 30)
        // Only the two outside shoulders survived the storm.
        line('stone', c, 0, c - s * 10, 15)
        line('stone', c - s * 10, 15, c, 30)
        line('stone', c - s * 10, 15, c - s * 20, 0)
        line('main', c, 30, x, 0, point(x + s * 20, 10, 5))
        line('cable', x + s * 20, 0, x + s * 20, 12.5)
      }
      line('main', 40, 30, 160, 30, point(100, 0, 5))
      for (const x of [60, 140]) line('cable', x, 0, x, 65 / 3)
    },
    (e) => (e.mat === 'main' ? 'protected' : e.mat === 'cable' ? 'salvage' : 'existing'),
  ),
]
