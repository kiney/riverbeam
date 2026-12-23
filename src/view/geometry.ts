import {
  BufferGeometry,
  Color,
  DoubleSide,
  Float32BufferAttribute,
  Group,
  Mesh,
  MeshLambertMaterial,
  Vector3 as V,
  type Object3D,
  type Material,
} from 'three'
import { type Point } from '../core/model'
import { finish, type Finish } from './surfaces'

export const vec = (x = 0, y = 0, z = 0) => new V(x, y, z)
export type Ink = Color | number | string
export const tint = (c: Ink, scale: number) => new Color(c).multiplyScalar(scale)
export const mix = (a: Ink, b: Ink, t: number) => new Color(a).lerp(new Color(b), t)
export function random(seed: number) {
  let s = seed | 0
  return (a = 0, b = 1) => {
    s = (Math.imul(s, 1664525) + 1013904223) | 0
    return a + (b - a) * ((s >>> 0) / 4294967296)
  }
}
export const TAU = Math.PI * 2
const up = vec(0, 1, 0),
  east = vec(1, 0, 0)
// Static models are batched by material. Use explicit face normals and corner colors
// for flat cuts in the rock, highlights on timber and shading under foliage.
export class Shape {
  xyz: number[] = []
  rgb: number[] = []
  tri(a: Point, b: Point, c: Point, color: Ink, c2: Ink = color, c3: Ink = color) {
    this.xyz.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z)
    for (const ink of [color, c2, c3]) {
      const col = ink instanceof Color ? ink : new Color(ink)
      this.rgb.push(col.r, col.g, col.b)
    }
  }
  quad(
    a: Point,
    b: Point,
    c: Point,
    d: Point,
    color: Ink,
    c2: Ink = color,
    c3: Ink = color,
    c4: Ink = color,
  ) {
    this.tri(a, b, c, color, c2, c3)
    this.tri(a, c, d, color, c3, c4)
  }
  box(x: number, y: number, z: number, w: number, h: number, depth: number, color: Ink, angle = 0) {
    const c = Math.cos(angle),
      s = Math.sin(angle)
    const p = (u: number, v: number, t: number) =>
      vec(x + u * w * c + t * depth * s, y + v * h, z + t * depth * c - u * w * s)
    this.block(p, color)
  }
  private block(p: (x: number, y: number, z: number) => V, color: Ink = 0xffffff) {
    const a = p(-0.5, -0.5, -0.5),
      b = p(0.5, -0.5, -0.5),
      c = p(0.5, -0.5, 0.5),
      d = p(-0.5, -0.5, 0.5)
    const e = p(-0.5, 0.5, -0.5),
      f = p(0.5, 0.5, -0.5),
      g = p(0.5, 0.5, 0.5),
      h = p(-0.5, 0.5, 0.5)
    this.quad(a, b, c, d, color)
    this.quad(e, h, g, f, color)
    this.quad(a, e, f, b, color)
    this.quad(b, f, g, c, color)
    this.quad(c, g, h, d, color)
    this.quad(d, h, e, a, color)
  }
  beam(a: Point, b: Point, w: number, depth: number, color: Ink) {
    const mid = vec().lerpVectors(a, b, 0.5)
    const dir = vec().subVectors(b, a)
    const right = vec()
      .crossVectors(dir, Math.abs(dir.y) > Math.abs(dir.x) * 20 ? east : up)
      .normalize()
    const vertical = vec().crossVectors(right, dir).normalize()
    this.block(
      (x, y, z) =>
        mid
          .clone()
          .addScaledVector(dir, x)
          .addScaledVector(vertical, y * w)
          .addScaledVector(right, z * depth),
      color,
    )
  }
  tube(
    a: Point,
    b: Point,
    r1: number,
    r2: number,
    color: Ink,
    sides = 8,
    caps = true,
    topColor: Ink = color,
    angle = 0,
  ) {
    const axis = vec().subVectors(b, a).normalize()
    const u = vec()
      .crossVectors(axis, Math.abs(axis.y) > 0.95 ? east : up)
      .normalize()
    const v = vec().crossVectors(axis, u)
    const pt = (i: number, base: Point, r: number) => {
      const t = angle + (TAU * i) / sides
      return vec()
        .copy(base)
        .addScaledVector(u, Math.cos(t) * r)
        .addScaledVector(v, Math.sin(t) * r)
    }
    let p = pt(0, a, r1),
      q = pt(0, b, r2)
    for (let i = 1; i <= sides; i++) {
      const s = pt(i, a, r1),
        t = pt(i, b, r2)
      if (r1 > 0) this.tri(p, s, t, color, color, topColor)
      if (r2 > 0) this.tri(p, t, q, color, topColor, topColor)
      if (caps) {
        if (r1 > 0) this.tri(a, s, p, color)
        if (r2 > 0) this.tri(b, q, t, topColor)
      }
      p = s
      q = t
    }
  }
  cylinder(x: number, y: number, z: number, r: number, height: number, color: Ink, sides = 8, r2 = r) {
    this.tube(vec(x, y - height / 2, z), vec(x, y + height / 2, z), r, r2, color, sides)
  }
  rock(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    color: Ink,
    rand: ReturnType<typeof random>,
    n = 6,
  ) {
    const low: V[] = [],
      middle: V[] = [],
      high: V[] = []
    const phase = rand(0, TAU)
    for (let i = 0; i < n; i++) {
      const a = (i * TAU) / n + phase,
        r = rand(0.78, 1.15)
      const dx = Math.cos(a) * w * r * 0.5,
        dz = Math.sin(a) * d * r * 0.5
      low.push(vec(x + dx * 0.84, y - h * 0.52, z + dz * 0.84))
      middle.push(vec(x + dx, y + rand(-0.12, 0.22) * h, z + dz))
      const q = rand(0.36, 0.79)
      high.push(vec(x + dx * q, y + h * rand(0.32, 0.54), z + dz * q))
    }
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n,
        shade = tint(color, rand(0.84, 1.08)),
        base = tint(shade, 0.68)
      this.quad(low[i], middle[i], middle[j], low[j], base, shade, shade, base)
      this.quad(middle[i], high[i], high[j], middle[j], shade)
      this.tri(high[i], vec(x, y + h * 0.54, z), high[j], shade)
      this.tri(low[i], low[j], vec(x, y - h * 0.6, z), base)
    }
  }
  build() {
    const geo = new BufferGeometry()
    geo.setAttribute('position', new Float32BufferAttribute(this.xyz, 3))
    geo.setAttribute('color', new Float32BufferAttribute(this.rgb, 3))
    geo.computeVertexNormals()
    return geo
  }
  mesh(
    parent?: Object3D,
    options: { cast?: boolean; receive?: boolean; material?: Material; finish?: Finish } = {},
  ) {
    const geometry = this.build()
    const material =
      options.material ??
      (options.finish
        ? finish(geometry, options.finish)
        : new MeshLambertMaterial({ vertexColors: true, side: DoubleSide }))
    const mesh = new Mesh(geometry, material)
    mesh.castShadow = options.cast ?? true
    mesh.receiveShadow = options.receive ?? true
    parent?.add(mesh)
    return mesh
  }
}
export function disposeTree(root: Object3D) {
  const mats = new Set<Material>(),
    geos = new Set<BufferGeometry>()
  root.traverse((obj) => {
    if (obj instanceof Mesh || 'geometry' in obj) {
      const o = obj as Mesh
      geos.add(o.geometry)
      if (Array.isArray(o.material)) o.material.forEach((m) => mats.add(m))
      else mats.add(o.material)
      if ('isInstancedMesh' in o) (o as import('three').InstancedMesh).dispose()
    }
  })
  for (const geo of geos) geo.dispose()
  for (const mat of mats) mat.dispose()
  root.clear()
}
export function group(parent: Object3D) {
  const g = new Group()
  parent.add(g)
  return g
}
