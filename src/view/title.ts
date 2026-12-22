import { type Group } from 'three'
import { baseLevel, land } from '../core/levels'
import { Shape, vec } from './geometry'
import { tracks } from './props'

export const titleLevel = {
  ...baseLevel(105),
  id: 'menu',
  groups: [land('train', -100, 215)],
  water: -26,
}
export function viaduct(parent: Group) {
  const shape = new Shape()
  const color = 0xd54d23,
    lip = 0xfa7735,
    iron = 0x663535
  const road = titleLevel.span
  shape.box(road / 2, -0.37, 0, road, 0.76, 9, 0x453e39)
  tracks(shape, 0, road, 0.03, 0, true)
  for (const z of [-4, 4]) {
    shape.box(road / 2, -0.78, z, road, 1.22, 0.44, color)
    for (const y of [-1.4, -0.14]) shape.box(road / 2, y, z, road, 0.17, 0.81, lip)
    for (const y of [0.65, 1.4]) shape.box(road / 2, y, z, road, 0.13, 0.13, iron)
    for (let i = 0; i < 55; i++) {
      const x = (i * road) / 54
      shape.box(x, 0.65, z, 0.14, 1.55, 0.14, iron)
      shape.box(x, -0.77, z, 0.17, 1.28, 0.68, color)
    }
  }
  const span = 90,
    p = (x: number, z: number, y = 0) => vec(7.5 + x, -4.5 - 16 * ((2 * x) / span - 1) ** 2 + y, z)
  for (let i = 0; i <= 12; i++) {
    const x = (i * span) / 12
    for (const z of [-4, 4]) {
      const a = p(x, z),
        b = p(x + 7.5, z),
        c = p(x, z, -2.8),
        d = p(x + 7.5, z, -2.8)
      if (i < 12) {
        for (const [u, v] of [
          [a, b],
          [c, d],
        ]) {
          shape.beam(u, v, 1.1, 0.65, color)
          for (const dy of [-0.54, 0.54])
            shape.beam(u.clone().add(vec(0, dy, 0)), v.clone().add(vec(0, dy, 0)), 0.15, 0.88, lip)
        }
        shape.beam(i % 2 ? a : c, i % 2 ? d : b, 0.47, 0.47, color)
        shape.beam(a, p(x + 7.5, -z), 0.39, 0.38, iron)
        if (i !== 5 && i !== 6) {
          const top = vec(i < 6 ? b.x : a.x, -1, z)
          shape.beam(i < 6 ? a : b, top, 0.43, 0.48, color)
        }
      }
      shape.beam(a, c, 0.55, 0.72, color)
      shape.beam(a, vec(a.x, -1, z), 0.73, 0.68, color)
      shape.box(a.x, a.y, a.z, 1.25, 1.46, 1.02, color)
      shape.box(a.x, -1.23, a.z, 1.48, 1.02, 0.98, lip)
      if (i === 0 || i === 12) {
        shape.box(a.x, -27, z, 5, 16, 5.9, 0x999181)
        shape.box(a.x, -20.4, z, 6, 2.1, 6.6, 0xc0ad8e)
        shape.box(a.x, -19.1, z, 2.4, 0.95, 2.1, iron)
      }
    }
    const a = p(x, 4),
      b = p(x, -4)
    shape.beam(a, b, 0.72, 0.72, iron)
    for (let j = 0; j < Math.floor((-a.y - 1) / 5); j++) {
      for (const z of [-4, 4])
        shape.beam(vec(a.x, a.y + j * 5, z), vec(a.x, a.y + (j + 1) * 5, -z), 0.37, 0.37, iron)
    }
  }
  shape.mesh(parent)
}

import { VehicleModel } from './vehicles'
import { DodecahedronGeometry, Mesh, MeshBasicMaterial } from 'three'
import { random } from './geometry'

export class ValleyLine {
  train: VehicleModel[] = []
  smoke: Mesh<DodecahedronGeometry, MeshBasicMaterial>[] = []
  constructor(parent: Group) {
    const rand = random(641)
    for (let i = 0; i < 8; i++) {
      const model = new VehicleModel(i === 0 ? 'steam' : i === 1 ? 'tender' : 'coach')
      parent.add(model.group)
      this.train.push(model)
    }
    const puff = new DodecahedronGeometry(1, 0)
    for (let i = 0; i < 30; i++) {
      const obj = new Mesh(
        puff,
        new MeshBasicMaterial({
          color: i % 2 ? 0xfff7dc : 0xf5eddc,
          transparent: true,
          opacity: 0.35,
          depthWrite: false,
        }),
      )
      obj.rotation.set(rand(0, 5), rand(0, 5), rand(0, 5))
      this.smoke.push(obj)
      parent.add(obj)
    }
  }
  update(time: number) {
    const x = ((time * 3.9 + 143) % 365) - 74
    this.train.forEach((car, i) => {
      car.group.position.set(x - (i ? 12.4 + (i - 1) * 11.3 : 0), 0.34, 0)
      car.spin(x)
    })
    for (let i = 0; i < this.smoke.length; i++) {
      const s = this.smoke[i],
        u = ((30 - i) / 30 + time * 0.21) % 1
      s.position.set(x + 4 - u * 42, 6.6 + u * 11 + Math.sin(7 * u + i) * u * 1.65, u * Math.cos(i))
      s.scale.setScalar((0.76 + u * 2.7) * (1 + 0.2 * Math.cos(i)))
      s.material.opacity = 0.58 * (1 - u) ** 1.4
    }
  }
}
