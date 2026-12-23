import {
  type BufferGeometry,
  DataTexture,
  Float32BufferAttribute,
  LinearFilter,
  LinearMipmapLinearFilter,
  MeshLambertMaterial,
  RepeatWrapping,
  DoubleSide,
} from 'three'

export type Finish = 'rock' | 'meadow' | 'grit'
const sheets = new Map<Finish, DataTexture>()
const neutral = 200
const side = 256

// Value noise on a torus gives a seamless tile at each octave. The rock
// has folded seams, while the finer aggregate on a road is nearly isotropic.
function sheet(kind: Finish) {
  const existing = sheets.get(kind)
  if (existing) return existing
  let seed = 17391
  const rand = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) | 0
    return (seed >>> 0) / 2147483648 - 1
  }
  const lattice = Float32Array.from({ length: side * side }, rand)
  const noise = (x: number, y: number, n: number) => {
    const i = Math.floor(x * n),
      j = Math.floor(y * n)
    const fx = x * n - i,
      fy = y * n - j
    const a = fx * fx * (3 - 2 * fx),
      b = fy * fy * (3 - 2 * fy)
    const l = i & (n - 1),
      r = (i + 1) & (n - 1)
    const u = (j & (n - 1)) * side,
      v = ((j + 1) & (n - 1)) * side
    return (
      (1 - b) * (lattice[u + l] * (1 - a) + lattice[u + r] * a) +
      b * (lattice[v + l] * (1 - a) + lattice[v + r] * a)
    )
  }
  const tile = new Uint8Array(4 * side * side)
  for (let i = 0; i < side * side; i++) {
    const u = (i % side) / side,
      v = Math.floor(i / side) / side
    const broad = noise(u, v, 4),
      grain = noise(u, v, 32),
      fleck = noise(u, v, 128)
    let tone = neutral
    switch (kind) {
      case 'rock': {
        const y = v + 0.045 * broad + 0.009 * noise(u, v, 16) + 0.002 * grain
        const stripe = Math.abs(Math.sin(Math.PI * 8 * y))
        const band = noise(u, y * 4, 8)
        tone += 16 * broad + 18 * band + 16 * grain + 12 * fleck + 9 * rand()
        if (stripe < 0.08 && band < 0.15) tone -= 33 * (1 - stripe / 0.08)
        if (fleck > 0.72) tone += 18
        break
      }
      case 'meadow':
        tone += 25 * broad + 24 * noise(u, v, 8) + 15 * grain + 20 * fleck + 16 * rand()
        break
      case 'grit':
        tone += 7 * broad + 7 * grain + 18 * fleck + 29 * rand()
        if (rand() > 0.92) tone -= 41
        break
    }
    const value = Math.max(0, Math.min(255, tone))
    tile[4 * i] = tile[4 * i + 1] = tile[4 * i + 2] = value
    tile[4 * i + 3] = 255
  }
  const map = new DataTexture(tile, side, side)
  map.wrapS = map.wrapT = RepeatWrapping
  map.magFilter = LinearFilter
  map.minFilter = LinearMipmapLinearFilter
  map.generateMipmaps = true
  map.anisotropy = 4
  map.needsUpdate = true
  sheets.set(kind, map)
  return map
}

// Project each flat triangle along its dominant normal. Roll UVs into
// the original vertex data so grain stays put when a deck tips or bends.
export function finish(geo: BufferGeometry, kind: Finish) {
  const pos = geo.getAttribute('position'),
    n = geo.getAttribute('normal')
  const uv = new Float32Array(pos.count * 2)
  const scale = kind === 'rock' ? 14 : kind === 'meadow' ? 15 : 5
  for (let i = 0; i < pos.count; i++) {
    const x = Math.abs(n.getX(i)),
      y = Math.abs(n.getY(i)),
      z = Math.abs(n.getZ(i))
    const flat = y >= x && y >= z
    uv[2 * i] = (flat || z > x ? pos.getX(i) : pos.getZ(i)) / scale
    uv[2 * i + 1] = flat ? pos.getZ(i) / scale : pos.getY(i) / (kind === 'rock' ? 6 : scale)
  }
  geo.setAttribute('uv', new Float32BufferAttribute(uv, 2))
  const material = new MeshLambertMaterial({ vertexColors: true, side: DoubleSide, map: sheet(kind) })
  material.color.setScalar(255 / neutral)
  return material
}
