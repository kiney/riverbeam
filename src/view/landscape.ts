import { type BufferGeometry, DirectionalLight, Fog, HemisphereLight, Scene, type Group } from 'three'
import { clamp, rail, type Level } from '../core/model'
import { rockArch } from '../core/site'
import { upperRoad } from '../core/alignment'
import { bankHeight, elevation, sample } from '../core/terrain'
import { Shape, group, mix, random, tint, vec } from './geometry'
import { birch, cypress, pine, prop, tracks } from './props'
import { distantValley } from './valley'
import { arid, palettes } from './sky'
import { abutment, bankX, escarpment, pylon, sandstoneArch } from './banks'
import { approach, cactus, flyover, foothills, verge } from './approach'

function laneEntries(l: Level, upper: ReturnType<typeof upperRoad>) {
  const lanes = new Map<number, boolean>()
  for (const g of l.groups)
    if (g.type !== 'ship' && g.heading % 2 === 0 && g.points.length) {
      const { y, z } = g.points[0]
      if (upper && y === upper.y && z === upper.z) continue
      lanes.set(z, rail(g.type))
    }
  return lanes
}

export function lights(scene: Scene, l: Level, menu: boolean) {
  const pal = palettes[l.biome]
  scene.fog = new Fog(pal.mist, menu ? 108 : 175, menu ? 650 : 495)
  const hemi = new HemisphereLight(pal.ambient, 0xd3a479, 1.52)
  const sun = new DirectionalLight(pal.sun, 2.38)
  sun.target.position.set(l.span / 2, 0, 0)
  sun.position.copy(sun.target.position).add(vec(70, 98, 42))
  sun.castShadow = true
  const area = Math.max(65, l.span * 0.65 + 35)
  Object.assign(sun.shadow.camera, {
    left: -area,
    right: area,
    bottom: -area,
    top: area,
    near: 0.5,
    far: 360,
  })
  sun.shadow.mapSize.set(2048, 2048)
  sun.shadow.bias = -0.0002
  sun.shadow.normalBias = 0.09
  const fill = new DirectionalLight(0xffe6c1, 0.42)
  fill.position.set(-1, 0.45, -1)
  scene.add(hemi, sun, sun.target, fill)
  return sun
}

// Away from playable coordinates the menu has a meandering river. In a level
// only the authored height field is used to form the ground under the route.
export class Landscape {
  private surfaces: BufferGeometry[] = []
  // During a stroke change only the terrain mesh. Replant trees and resolve
  // the rock strata once on release instead of rebuilding on every move.
  previewTerrain(l: Level) {
    for (const geo of this.surfaces) {
      const p = geo.getAttribute('position')
      let changed = false
      for (let i = 0; i < p.count; i++) {
        const gx = Math.round(p.getX(i) / 5) * 5,
          z = p.getZ(i)
        const y = sample(l, gx, z),
          x = bankX(l, gx, z)
        if (p.getY(i) !== y || p.getX(i) !== x) {
          p.setX(i, x)
          p.setY(i, y)
          changed = true
        }
      }
      if (changed) {
        p.needsUpdate = true
        geo.computeVertexNormals()
        geo.computeBoundingSphere()
      }
    }
  }
  arch?: Group
  backdrop: Group
  section: Group
  foreground: Group
  near: Group
  far: Group
  props: Group
  constructor(parent: Group, l: Level, menu = false) {
    this.section = group(parent)
    this.near = group(parent)
    this.foreground = group(this.near)
    this.far = group(parent)
    this.props = group(parent)
    const r = random(403 + l.span),
      pal = palettes[l.biome],
      snow = l.biome === 'Alpine',
      dry = arid(l.biome)
    const upper = upperRoad(l)
    const lanes = laneEntries(l, upper)
    const width = Math.max(10, ...Array.from(lanes.keys()).map((v) => Math.abs(v) + 6))
    const left = new Shape(),
      front = new Shape(),
      trees = new Shape(),
      back = new Shape()
    const edited = Object.keys(l.heights).map((k) => k.split(',').map(Number))
    const locations = [
      ...l.groups.flatMap((g) => g.points),
      ...l.anchors,
      ...l.decor,
      ...edited.map(([x, z]) => ({ x, z })),
    ]
    const maxX = Math.max(
      150,
      ...locations.map((p) => Math.max(-p.x, p.x - l.span) + 25),
      ...l.groups.map((g) => Math.max(-g.points[0].x, g.points[0].x - l.span) + 12 * g.wagons.length + 35),
    )
    const extent = Math.ceil(maxX / 5) * 5
    const bank = (z: number) =>
      menu ? Math.sin(z / 25) * 8 - Math.max(0, z) * 0.12 + Math.max(0, -z - 15) * 0.065 : 0
    const ground = (x: number, z: number) => {
      let y = sample(l, x, z)
      if (menu && y === 0 && z < -10)
        y += Math.max(0, -z - 10) * 0.16 * (0.55 + 0.45 * Math.sin(x * 0.06 + z * 0.09))
      return vec(menu ? x + bank(z) : bankX(l, x, z), y, z)
    }
    const minZ = menu ? -250 : Math.floor(Math.min(-110, ...locations.map((p) => p.z - 30)) / 5) * 5,
      maxZ = menu ? 130 : Math.ceil(Math.max(100, ...locations.map((p) => p.z + 30)) / 5) * 5
    const groundLayers = [new Shape(), new Shape(), new Shape()]
    for (let z = minZ; z < maxZ; z += 5) {
      const shape = groundLayers[z >= width ? 1 : z < -width ? 2 : 0]
      for (let x = -extent; x < l.span + extent; x += 5) {
        const a = ground(x, z),
          b = ground(x + 5, z),
          c = ground(x + 5, z + 5),
          d = ground(x, z + 5)
        const isRock = Math.max(Math.abs(a.y - c.y), Math.abs(b.y - d.y)) > 4
        const mid = (a.y + b.y + c.y + d.y) * 0.25
        const hue = l.bands
          ? l.bands[mid < -10 ? 0 : mid < 5 ? 1 : mid < 25 ? 2 : 3]
          : isRock
            ? pal.stone
            : pal.grass
        const col = tint(hue, r(0.88, 1.04)),
          shade = tint(col, r(0.91, 1.06))
        shape.tri(a, c, b, col)
        shape.tri(a, d, c, shade)
      }
    }
    for (const [i, surface] of groundLayers.entries()) {
      const mesh = surface.mesh([parent, this.near, this.far][i], { finish: 'meadow' })
      if (!menu) this.surfaces.push(mesh.geometry)
    }
    this.backdrop = group(parent)
    const farHills = distantValley(l, minZ, menu, bank(minZ))
    if (!menu) foothills(farHills, l, pal, extent, width)
    farHills.mesh(this.backdrop, { cast: false, receive: false })
    if (!menu) {
      // A low-detail skirt beyond the edited area lets the river and banks
      // continue to the fog horizon when looking along a route.
      const outer = random(411)
      const extentZ = 2200
      const bands = [-extent, 0, 5, l.span - 5, l.span, l.span + extent]
      for (const [shape, z, dir] of [[front, maxZ, 1]] as const) {
        for (let i = 1; i < bands.length; i++) {
          const a = bands[i - 1],
            b = bands[i]
          if (a === b) continue
          const color = a === 0 || b === l.span ? pal.stone : pal.grass
          shape.quad(ground(a, z), ground(b, z), ground(b, extentZ * dir), ground(a, extentZ * dir), color)
        }
        for (const sign of [-1, 1])
          for (let i = 0; i < 165; i++) {
            const x = (sign === 1 ? l.span : 0) + sign * outer(2, extent),
              zz = z + dir * outer(1, 145)
            pine(shape, outer, x, bankHeight(l, x) - 0.5, zz, outer(6, 19) * (dry ? 0.53 : 1), pal, 0, snow)
          }
      }
      for (const sign of [-1, 1]) {
        const x = (sign === 1 ? l.span : 0) + sign * extent
        const height = bankHeight(l, x)
        for (const [shape, a, b] of [
          [back, minZ, -width],
          [left, -width, width],
          [front, width, extentZ],
        ] as const) {
          shape.quad(
            vec(x, height, a),
            vec(x, height, b),
            vec(x + sign * extentZ, height, b),
            vec(x + sign * extentZ, height, a),
            pal.grass,
          )
        }
      }
    }
    // Fractured cliff strata, capped by a narrow strip of soil and grass.
    for (const sign of [-1, 1]) {
      const x = sign === 1 ? l.span : 0
      for (let z = minZ; z < maxZ; z += 5) {
        if (sample(l, x, z) !== bankHeight(l, x) || sample(l, x - sign * 5, z) > -40) continue
        const near = z >= width,
          shape = near ? front : z < -width ? back : left
        if (!menu) {
          escarpment(l, pal, x, sign, z, width, shape)
          continue
        }
        const dx = bank(z)
        const base = ground(x, z).y
        for (let y = base - 3; y > l.water - 6; y -= r(5, 8)) {
          const depth = base - y
          const color = mix(pal.rock, pal.stone, clamp(depth / 20 + r(-0.25, 0.25), 0.05, 1))
          shape.rock(
            x + dx + sign * (r(1, 2.2) - depth / 12),
            Math.min(y - r(1, 3), base - (Math.abs(z + 2.5) <= width + 4 ? 7.3 : 3)),
            z + 2.5,
            r(5.2, 8.5),
            r(7, 13),
            r(6, 10),
            tint(color, r(0.74, 1.16)),
            r,
            5,
          )
        }
        shape.rock(
          x + dx + sign * 1.6,
          base - 1.86,
          z + 2.5,
          5,
          3.3,
          7,
          tint(pal.grass, r(0.78, 1.02)),
          r,
          5,
        )
        if (z < 45 && z > -70)
          for (let k = 0; k < 4; k++) {
            const xx = x + dx - sign * (Math.abs(l.water) / 12 + r(1, 4)),
              zz = z + r(0, 5)
            shape.rock(
              xx,
              l.water - 0.6,
              zz,
              r(1, 5),
              r(1, 3.8),
              r(1, 6),
              tint(pal.stone, r(0.6, 0.9)),
              r,
              5,
            )
          }
      }
    }
    // Tall tapered evergreens, occasional deciduous canopies and meadow tufts.
    for (const sign of [-1, 1]) {
      for (let i = 0; i < (menu ? 950 : 450); i++) {
        const d = r(2, 118),
          z = r(minZ, maxZ)
        if (Math.abs(z) < width + 2) continue
        const x = (sign === 1 ? l.span : 0) + d * sign
        const xx = x + bank(z),
          y = menu ? ground(x, z).y : elevation(l, x, z)
        if (y < l.water || r() < 0.04) continue
        const shape = z >= width ? trees : back
        const detail = Math.abs(z) < 44 && d < 50 ? 2 : Math.abs(z) < 85 ? 1 : 0
        if (!menu && Math.hypot(x - l.span - 13, z + 14) < 6.8) continue
        if (l.decor.some((p) => Math.hypot(p.x - x, p.z - z) < 4 * p.size)) continue
        const h = r(4, 17) * (dry ? 0.53 : l.biome === 'Redwoods' ? 1.42 : 1)
        if (l.biome === 'Tuscany') {
          if (r() < 0.25) birch(shape, r, xx, y - 0.2, z, h * 0.45, pal)
          else cypress(shape, r, xx, y - 0.2, z, h, pal)
        } else if (l.biome === 'Badlands' && detail && r() < 0.83) {
          if (r() < 0.36) cactus(shape, r, xx, y, z, h * 0.61)
          else shape.rock(xx, y, z, r(1, 6), h * r(0.13, 0.68), r(1, 6), tint(pal.rock, r(0.51, 0.91)), r)
        } else if (detail && r() < (l.biome === 'Autumn' ? 0.5 : l.biome === 'Redwoods' ? 0.16 : 0.08))
          birch(shape, r, xx, y - 0.2, z, h * 0.67, pal)
        else pine(shape, r, xx, y - 0.35, z, h, pal, detail, snow)
      }
      for (let i = 0; i < 220; i++) {
        const x = (sign === 1 ? l.span : 0) + sign * r(menu ? 0.8 : 2.4, 80),
          z = r(-36, 35)
        if ([...lanes.keys()].some((center) => Math.abs(z - center) < 5.4)) continue
        const shape = z >= width ? front : z < -width ? back : left
        const xx = x + bank(z),
          y = menu ? ground(x, z).y : elevation(l, x, z)
        if (y < l.water) continue
        if (r() < 0.14) {
          shape.rock(xx, y, z, r(0.5, 2.4), r(0.35, 2.2), r(0.6, 2.3), pal.rock, r, 5)
        } else if (!snow) {
          const blossom = !dry && i % 5 === 0
          const hue = [0xffcf48, 0xffeee6, 0xf19243, 0xe39caa][i % 4]
          for (let j = 0; j < 8; j++) {
            const h = r(0.13, 0.63)
            const x1 = xx + r(-0.49, 0.49),
              z1 = z + r(-0.49, 0.49)
            const tip = vec(x1 + r(-0.31, 0.31), y + h, z1 + r(-0.27, 0.27))
            shape.tri(
              vec(x1 - 0.09, y, z1),
              vec(x1 + 0.11, y, z1 + 0.072),
              tip,
              tint(pal.grass, 0.45),
              tint(pal.grass, 0.69),
              mix(pal.grass, 0xe9c860, r(0.12, 0.6)),
            )
            if (blossom && j % 2) shape.cylinder(tip.x, tip.y, tip.z, 0.06, 0.099, hue, 5, 0.142)
          }
        }
      }
    }
    // Each approach is modelled in its own local road plane. The asphalt,
    // bearings, guard rails and signal heads all share the same elevation.
    for (const right of [false, true]) {
      const hardware = new Shape()
      const x = right ? l.span : 0,
        m = right ? 1 : -1,
        height = bankHeight(l, x)
      for (const [z, isRail] of lanes) {
        const start = right ? l.span : -extent,
          end = right ? l.span + extent : 0
        if (!menu) approach(hardware, right ? end : start, right ? 1 : -1, z, isRail)
        let run = start
        for (let x = start; x <= end; x += 5) {
          const flat = elevation(l, x, z) === height && elevation(l, x + 5, z) === height
          if (!flat || x === end) {
            if (x > run) {
              const a = run === l.span ? run + 0.62 : run,
                b = x === 0 ? x - 0.62 : x
              hardware.box((a + b) / 2, -0.25, z, b - a, 0.57, 9.98, isRail ? 0x7d7771 : 0x495660)
              tracks(hardware, a, b, 0.04, z, isRail)
            }
            run = x + 5
          }
        }
        if (elevation(l, x, z) === height) {
          if (!lanes.has(z - 10)) {
            let outer = z
            while (lanes.has(outer + 10)) outer += 10
            abutment(hardware, x, m, z - 5, outer + 5)
          }
          for (const sign of [-1, 1]) {
            if (lanes.has(z + sign * 10)) continue
            verge(hardware, l, x, m, z, sign, isRail, pal)
          }
        }
      }
      if (hardware.xyz.length) hardware.mesh(this.props, { finish: 'grit' }).position.y = height
    }
    const hardware = new Shape()
    if (upper) {
      for (const dir of [-1, 1])
        flyover(hardware, l, dir < 0 ? 0 : l.span, dir, upper.z, upper.y, upper.reach, upper.rail)
    }
    if (rockArch(l)) {
      this.arch = group(parent)
      sandstoneArch(l, pal, front, back).mesh(this.arch, { finish: 'rock' })
    } else for (const a of l.anchors) pylon(hardware, l, a)
    // Break the silhouette of island tips only outside the deck corridor.
    for (const x of new Set(l.anchors.map((a) => a.x))) {
      if (x <= 0 || x >= l.span || l.id.startsWith('local-')) continue
      const top = elevation(l, x, 0)
      if (top <= l.water || top >= 0) continue
      const outcrop = random(417 + x)
      const shoulder = Math.max(...l.anchors.filter((a) => a.x === x).map((a) => Math.abs(a.z)))
      for (const side of [-1, 1]) {
        const shape = side > 0 ? front : back
        for (let i = 0; i < 36; i++) {
          const u = outcrop(-3.2, 3.2),
            v = outcrop(2.55, 5.6)
          const z = side * (shoulder + v)
          const y = elevation(l, x + u, z)
          if (y < l.water - 2) continue
          shape.rock(
            x + u,
            y + outcrop(0.4, 1.6),
            z,
            outcrop(1.8, 4.1),
            outcrop(3, 6.1),
            outcrop(1.7, 3),
            tint(pal.rock, outcrop(0.56, 0.94)),
            outcrop,
            7,
          )
        }
      }
    }
    for (const obj of l.decor) prop(hardware, r, obj, pal, snow)
    if (!menu && !this.arch && !l.id.startsWith('local-')) {
      const kind =
        l.biome === 'Estuary' || l.biome === 'Dusk'
          ? 'Lighthouse'
          : l.biome === 'Autumn'
            ? 'Windmill'
            : 'Cabin'
      prop(
        back,
        r,
        { x: l.span + 13, y: elevation(l, l.span + 13, -14), z: -14, size: 1.1, kind, angle: -0.45 },
        pal,
        snow,
      )
    }
    if (!menu) {
      const cut = new Shape()
      const z = 5 * Math.ceil(width / 5)
      const strata = [0, -0.8, -2.5, -8, -14, -24, -39, -55, -80, -150]
      const prev: ReturnType<typeof vec>[] = []
      for (let x = -extent; x <= l.span + extent; x += 5) {
        const y = sample(l, x, z)
        let last
        for (const [i, dy] of strata.entries()) {
          const rim = bankX(l, x, z)
          const p =
            i === 0 ? vec(rim, y, z) : vec(rim + r(-1.3, 1.3), y + dy * r(0.87, 1.11), z + r(0, 1.8))
          const shade = tint(
            i === 1 ? pal.grass : i === 2 ? pal.stone : mix(pal.rock, pal.stone, clamp(-dy / 20, 0, 1)),
            r(0.67, 1.12),
          )
          if (x > -extent && i && last)
            cut.quad(prev[i - 1], prev[i], p, last, shade, tint(shade, 0.86), tint(shade, 0.82), shade)
          if (last) prev[i - 1] = last
          last = p
        }
        prev[strata.length - 1] = last!
        if (y === bankHeight(l, x) && x % 10 === 0 && (x < -10 || x > l.span + 10)) {
          cut.rock(x, y - 6, z + 1, r(6, 14), r(6, 10), r(2, 5), tint(pal.rock, r(0.62, 0.85)), r, 6)
          cut.rock(x + 3, y - 19, z + 1, r(6, 14), r(12, 21), r(2, 6), tint(pal.stone, r(0.6, 0.95)), r, 6)
        }
      }
      cut.mesh(this.section, { cast: false, finish: 'rock' })
    }
    left.mesh(parent, { finish: 'rock' })
    front.mesh(this.near, { finish: 'rock' })
    trees.mesh(this.foreground)
    back.mesh(this.far, { finish: 'rock' })
    hardware.mesh(this.props, { finish: 'grit' })
  }
}
