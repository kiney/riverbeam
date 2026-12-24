import { type Level } from './model'
import { baseLevel, land, pair, sail, shelf, traffic } from './site'

// Leave only a bearing above the rock. Trim the cliff ledges
// at the first grid line to leave the adjacent lower footings exposed.
function foundations(span: number, ...feet: [number, number][]) {
  const heights: Level['heights'] = {}
  for (const [x, y] of feet)
    for (const [key, top] of Object.entries(shelf(x, y - 1))) {
      const col = Number(key.split(',')[0])
      if (col <= 0 || col >= span) continue
      if ((x === 5 || x === span - 5) && col !== x) continue
      heights[key] = Math.max(heights[key] ?? -60, top)
    }
  return {
    ...baseLevel(span),
    anchors: [...pair(0), ...pair(span), ...feet.flatMap(([x, y]) => pair(x, y))],
    heights,
  }
}

export const keystone: Level[] = [
  {
    ...foundations(60, [5, -20], [55, -20]),
    id: 'roman',
    name: 'Roman Road',
    biome: 'Tuscany',
    water: -26,
    budget: 2600,
    target: 2300,
    stock: { iron: 8, stone: 16 },
    groups: [land('truck', -40, 110)],
    brief:
      'Meet Stone (7). It can push but never pull. Lay an iron road and build a low arch up from the two rock ledges. Keep the blocks pressed together as the truck crosses.',
    tips: [
      'Draw stone just like a beam. Each stroke builds a pair of solid ribs. A gap means the joint is pulling apart.',
      'Start with four 15 m road panels. Bring both sides of the arch up to the middle road joint. Make the arch steeper near the rock.',
      'From each ledge climb to X 15 or 45 at Y −5, then to the centre at X 30, Y 0. Put a short stone post under each remaining road joint.',
    ],
  },
  {
    ...foundations(120, [5, -10], [40, -30], [80, -30], [115, -10]),
    id: 'aqueduct',
    name: 'The Aqueduct',
    biome: 'Autumn',
    water: -34,
    wind: 11,
    budget: 5350,
    target: 4750,
    stock: { iron: 12, stone: 24 },
    groups: [land('express', -45, 205, 0, [180000, 180000]), land('freight', 160, -75, 0, [300000])],
    phases: [traffic(0), traffic(1)],
    brief:
      'Only the foundations of the two river piers remain. Build them in stone and share each pier between two arches. The heavier train comes back from the east.',
    tips: [
      'Use all twelve iron members for six equal track panels. Each pier sits under a track joint.',
      'Give each pier a joint at the height of the outer ledges. An arch pushing sideways on one pier can balance the next arch.',
      'Raise each pier in two strokes to Y −10 and then Y 0. Join its lower joint to the track 20 m either side. Complete the outer arches from the banks.',
    ],
  },
  {
    ...foundations(100, [5, -25], [20, -35], [80, -15]),
    id: 'buttress',
    name: 'Flying Buttress',
    biome: 'Highlands',
    water: -39,
    budget: 4450,
    target: 3950,
    stock: { iron: 12, stone: 24 },
    groups: [land('freight', -45, 205, 0, [400000, 400000, 400000, 400000])],
    brief:
      'The east end of the arch rests on a cliff. In the west a freestanding pier takes the same sideways thrust. Brace it against the foothill to carry four wagons of granite.',
    tips: [
      'Bring the western pier up to the height of the eastern ledge. Continue both supports straight up to the rails.',
      'A loaded arch pushes its feet apart. Run a stone buttress from the little ledge at X 5 up to the western foot.',
      'Put the feet at X 20 and 80, Y −15. Rise through X 35 and 65, Y −5 to the track at X 50. Add verticals to support the track over both bends.',
    ],
  },
  {
    ...foundations(100, [5, -40], [95, -40]),
    id: 'devils',
    name: 'Devil’s Bridge',
    biome: 'Fjord',
    water: -24,
    current: -5,
    wind: 13,
    budget: 4750,
    target: 4150,
    stock: { iron: 12, stone: 26 },
    groups: [land('freight', -45, 205, 0, [320000, 320000, 320000]), sail(50, -85, -24)],
    phases: [traffic(0, 1)],
    brief:
      'The only sound rock is 40 m below the railway. Build a single high arch from the submerged ledges. A ship needs the centre of the fjord while the ore train is on the bridge.',
    tips: [
      'Follow the curve of a steep arch. Make the first step almost vertical and flatten the last step near the track.',
      'Plan the track joints above the bends. The longest stone posts can reach the rails from 20 m below.',
      'From X 5, Y −40 build through (15, −20) and (30, −5) to (50, 0). Mirror that shape on the right. Push straight up from the bends to the track.',
    ],
  },
  {
    ...foundations(100, [20, -10], [80, -10]),
    id: 'bowstring',
    name: 'Bowstring',
    biome: 'Estuary',
    water: -11,
    budget: 5450,
    target: 4900,
    stock: { iron: 12, stone: 18, cable: 8 },
    groups: [sail(50, 80, -11), land('express', 145, -85, 0, [210000, 210000])],
    phases: [traffic(0, 1)],
    brief:
      'A ship leaves little room below the track. Carry the railway from an arch overhead. Keep one pair of cables for a different job from the hangers.',
    tips: [
      'Raise piers through the track joints at X 20 and 80. Start the arch 10 m above the rails.',
      'If the piers spread, pull their tops together with a horizontal cable. That tie is the bowstring.',
      'Rise from the pier tops through X 35 and 65 at Y 25 to the crown at (50, 30). Hang the three inner track joints from those high points.',
    ],
  },
  {
    ...foundations(120, [5, -10], [10, -40], [60, -40], [110, -40], [115, -10]),
    id: 'cathedral',
    name: 'Cathedral',
    biome: 'Tuscany',
    water: -47,
    wind: 9,
    budget: 6700,
    target: 5900,
    stock: { iron: 16, stone: 50 },
    groups: [
      land('freight', -45, 230, 0, [320000, 320000, 320000, 320000]),
      land('express', 165, -90, 0, [210000, 210000]),
    ],
    phases: [traffic(0), traffic(1)],
    brief:
      'Two great vaults below, four smaller arches above. Build a two-tier stone viaduct for the quarry railway. The upper piers have to stand on the crowns of the lower vaults.',
    tips: [
      'Lay eight equal panels. Take a central pier up from the lowest rock in three strokes via Y −25 and −10 to the track.',
      'Build two deep arches. On the left, rise from (10, −40) through (15, −25), (30, −10) and (45, −25) to (60, −40). Repeat on the right.',
      'Stand posts on the lower crowns at X 30 and 90. From each of the five joints at Y −10, reach up to the adjacent arch tops at X 15, 45, 75 and 105 on the track.',
    ],
  },
]
