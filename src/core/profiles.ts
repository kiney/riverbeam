import { Box3, Vector3 as V } from 'three'
import { rail, stoneWidth, vehicleSpecs, type Group, type Material, type VehicleType } from './model'

export type LandVehicle = Exclude<VehicleType, 'ship'> | 'wagon'
export type Ruleset = 'classic' | 'clearance'

// Vehicle model space: +X points towards the nose, Y = 0 is the bottom
// of the tyres. A low chassis, a narrower roof and equipment have their
// own bounds, so a mirror does not enlarge the whole roof.
function band(back: number, front: number, bottom: number, top: number, halfWidth: number) {
  return new Box3(new V(back, bottom, -halfWidth), new V(front, top, halfWidth))
}
const car = (type: 'car' | 'van' | 'sport') => [
  band(-2.6, 2.58, 0, 1.16, 1.03),
  band(-2.1, 2.1, 0, 0.93, 1.16),
  band(0.79, 1.06, 1.1, 1.26, 1.17),
  band(type === 'sport' ? -1.97 : -2.2, type === 'van' ? 2.12 : 1.6, 1.1, 1.51, 1),
  ...(type === 'sport'
    ? [
        band(-1.63, 1.19, 1.5, 1.63, 0.94),
        band(-1.5, 1.05, 1.62, 1.72, 0.91),
        band(-1.41, 0.94, 1.71, 1.76, 0.86),
        band(-2.41, -2, 1.1, 1.42, 1.05),
      ]
    : [
        band(-2.13, type === 'van' ? 1.81 : 1.29, 1.5, 1.81, 0.95),
        band(-2.07, type === 'van' ? 1.56 : 1.04, 1.8, 1.96, 0.9),
      ]),
]
// The express has a shorter roof and more strongly raked windscreen.
// Bound its cab independently from the wider side vents and grab rails.
const engine = (express = false) => [
  band(-5.95, 5.95, 0, 1.58, 2.21),
  band(-5.5, 5.6, 1.42, 2.93, 2.14),
  band(-5.45, 2.55, 2.92, 3.68, 2.1),
  band(2.43, express ? 5.03 : 5.2, 2.92, 3.32, 1.95),
  band(2.43, express ? 4.65 : 5.02, 3.31, 3.69, 1.95),
  band(-5.47, express ? 4.34 : 4.92, 3.64, 4, 2.025),
  band(-4.9, 3.75, 4, 4.14, 1.06),
  band(-2.78, -1.62, 4.13, 4.47, 0.66),
]
export const profiles: Record<LandVehicle, Box3[]> = {
  car: car('car'),
  sport: car('sport'),
  suv: car('car'),
  van: car('van'),
  truck: [
    band(-4, 4.5, 0, 0.99, 1.32),
    band(-5.1, 5.11, 0, 1.9, 1.23),
    band(-5.08, 1.54, 1.9, 3.23, 1.23),
    band(1.48, 4.55, 1.9, 2.91, 1.23),
    band(4, 4.42, 2, 2.55, 1.44),
  ],
  train: engine(),
  express: engine(true),
  freight: engine(),
  wagon: [band(-5.45, 5.45, 0, 1.58, 2.21), band(-5, 5, 1.34, 4.01, 2.08), band(-5, 5, 3.95, 4.24, 1.94)],
}

export const modelOffset = (type: VehicleType | 'wagon') =>
  -vehicleSpecs[type].height / 2 + (rail(type) ? 0.08 : -0.15)

export function routeOffset(group: Group) {
  if (rail(group.type) || group.type === 'ship') return new V()
  const yaw = (group.heading * Math.PI) / 2
  return new V(-Math.round(Math.sin(yaw)), 0, Math.round(Math.cos(yaw))).multiplyScalar(2)
}

export function girderWidth(mat: Material, thin: boolean) {
  return (thin ? 0.38 : 0.63) * (mat === 'heavy' ? 1.5 : 1)
}
// Enclose the web and flange corners in a rotation-independent tube.
// Include the collar on a hydraulic ram, with a narrower exposed rod.
type Section = { start: number; end: number; radius: number }
const whole = (radius: number): Section[] => [{ start: 0, end: 1, radius }]
const section = {
  hydraulic: [
    { start: 0, end: 0.55, radius: 0.48 },
    { start: 0.55, end: 1, radius: 0.205 },
  ],
  main: whole(0.29),
  cable: whole(0.135),
  stone: whole(stoneWidth * Math.SQRT1_2),
}
const steel = (heavy: boolean) =>
  [false, true].map((thin) => whole(girderWidth(heavy ? 'heavy' : 'iron', thin) * Math.hypot(0.5, 0.455)))
const plain = steel(false),
  heavy = steel(true)
export function memberSections(mat: Material, thin = false): readonly Section[] {
  switch (mat) {
    case 'cable':
    case 'main':
    case 'hydraulic':
    case 'stone':
      return section[mat]
    default:
      return (mat === 'heavy' ? heavy : plain)[+thin]
  }
}
