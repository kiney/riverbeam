import { point, type Group, type Level, type Phase, type VehicleType, unlimited } from './model'

export const pair = (x: number, y = 0) => [point(x, y, 5), point(x, y, -5)]
export function land(type: VehicleType, start: number, end: number, z = 0, wagons: number[] = []): Group {
  return { type, points: [point(start, 0, z), point(end, 0, z)], wagons, heading: start < end ? 0 : 2 }
}
export const traffic = (...groups: number[]): Phase => ({ type: 'traffic', groups })
const freight = (a: number, b: number, z = 0) => land('train', a, b, z, [250000, 250000])
export function baseLevel(span: number): Level {
  return {
    id: 'custom',
    version: 1,
    name: 'New crossing',
    author: '',
    span,
    biome: 'Evergreen',
    water: -44,
    wind: 5,
    current: 2,
    budget: 4200,
    stock: { iron: unlimited },
    anchors: [...pair(0), ...pair(span)],
    groups: [land('sport', -45, span + 45)],
    phases: [traffic(0)],
    heights: {},
    decor: [],
    brief: 'Get every vehicle to its destination.',
    tips: [],
  }
}

export const campaign: Level[] = [
  {
    ...baseLevel(30),
    id: 'gorge',
    name: 'Short Gorge',
    target: 2000,
    brief: 'Build your first bridge and get the rally car across the river.',
    tips: [
      'A deck can fold at its joints. Turn the loose sections into triangles.',
      'Start a beam at the left anchor. Aim one grid square right and two up. Connect the tip back to the next road joint.',
      'Give each section a triangle, then connect the tops with horizontal beams.',
    ],
  },
  {
    ...baseLevel(60),
    id: 'freight',
    name: 'Extra Freight',
    biome: 'Canyon',
    budget: 6800,
    target: 5700,
    stock: { iron: unlimited, steel: unlimited },
    groups: [freight(-45, 105)],
    brief:
      'Carry a locomotive and two loaded wagons. The train keeps pulling long after the engine crosses.',
    tips: [
      'Try four equal spans. Switch to the fine grid to hit their midpoints.',
      'Make the triangles taller, especially near the middle. Watch for red compression in the top beams.',
      'A short steel beam at the weakest point can save a lot of iron. Remove the old beam first.',
    ],
  },
  {
    ...baseLevel(100),
    id: 'peaks',
    name: 'High Anchors',
    biome: 'Alpine',
    water: -11,
    budget: 5600,
    target: 4500,
    stock: { iron: unlimited, cable: 8 },
    anchors: [...pair(0), ...pair(100), ...pair(0, 30), ...pair(100, 30)],
    groups: [freight(-45, 165), freight(145, -65)],
    phases: [traffic(0), traffic(1)],
    brief: 'Suspend the track from high anchors. Two freight trains will cross in succession.',
    tips: [
      'Cables pull but cannot push. Hang the road joints from the anchors above.',
      'One mirrored cable uses two units. Make every pair count.',
      'Make five long road sections and support every inner joint from the nearer tower.',
    ],
  },
  {
    ...baseLevel(60),
    id: 'tide',
    name: 'Tidal Window',
    biome: 'Estuary',
    water: -6,
    budget: 6600,
    target: 5200,
    stock: { iron: unlimited, hydraulic: 4 },
    anchors: [...pair(0), ...pair(60), ...pair(5, -15), ...pair(55, -15)],
    groups: [
      land('truck', -35, 95),
      { type: 'ship', points: [point(30, -6, 70), point(30, -6, -70)], heading: 3, wagons: [] },
      land('suv', 95, -35),
    ],
    phases: [traffic(0), { type: 'open' }, traffic(1), { type: 'close' }, traffic(2)],
    brief: 'Pass a truck, open a channel for a ship, then lock the bridge for an SUV.',
    tips: [
      'Use the split tool on the middle joint. Each half must support itself while open.',
      'Push from the submerged anchors up to the nearest free deck joints. Pulling down can work too.',
      'Try two independent 30 m wings, each made of two triangles sharing an upright. Leave the tips free to separate.',
    ],
  },
  {
    ...baseLevel(45),
    id: 'meeting',
    name: 'Passing Trains',
    biome: 'Autumn',
    water: -12,
    budget: 8000,
    target: 6600,
    anchors: [0, 45].flatMap((x) => [10, 0, -10].map((z) => point(x, 0, z))),
    groups: [freight(-45, 110, 5), land('express', 90, -65, -5, [200000, 200000])],
    phases: [traffic(0, 1)],
    brief: 'Build two tracks side by side for simultaneous trains. They share the middle edge.',
    tips: [
      'Use Both to build two matching tracks at once. The bars under Front and Back show where each deck reaches.',
      'Rotate the camera to check the far side. Each lane needs its own cross bracing.',
      'Try three equal spans per track. A truss 15 m tall can take quite a load.',
    ],
  },
  {
    ...baseLevel(120),
    id: 'curve',
    name: 'The Catenary',
    biome: 'Highlands',
    water: -14,
    budget: 9500,
    target: 8200,
    stock: { iron: unlimited, cable: unlimited, main: unlimited },
    anchors: [...pair(0), ...pair(120), ...pair(0, 30), ...pair(120, 30)],
    groups: [land('train', -45, 165)],
    brief: 'Shape a main cable between the towers and suspend the longest crossing in the valley.',
    tips: [
      'Choose Main cable, click both high anchors and then move the control point to shape the curve.',
      'The cable dips halfway towards a centered control point. Aim for some sag, well above the road.',
      'Hang each inner deck joint from a point on the curve using ordinary cables. Check peak loads during the crossing.',
    ],
  },
]
export function routeName(g: Group) {
  return (
    {
      car: 'Car',
      sport: 'Rally car',
      suv: 'SUV',
      van: 'Van',
      truck: 'Truck',
      train: 'Train',
      freight: 'Freight',
      express: 'Express',
      ship: 'Ship',
    }[g.type] + (g.wagons.length ? ' + ' + g.wagons.length : '')
  )
}
