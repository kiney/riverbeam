import {
  Color,
  DoubleSide,
  Mesh,
  MeshBasicMaterial,
  PerspectiveCamera,
  PlaneGeometry,
  Scene,
  ShaderMaterial,
  type Camera,
} from 'three'
import { clamp, type Biome } from '../core/model'
import { Shape, TAU, mix, random, tint, vec, disposeTree } from './geometry'

const green = {
  sky: 0x559ac9,
  haze: 0xffe5c4,
  mist: 0xacc5c2,
  ridge: 0x425d75,
  snow: 0xffeee2,
  forest: 0x1d5158,
  pine: 0x1e654b,
  birch: 0x7f9e3e,
  grass: 0x8eaa55,
  stone: 0x81786e,
  rock: 0xb6ab8e,
  water: 0x197e83,
  wave: 0x60b5a5,
  sun: 0xffe3b2,
  ambient: 0xbad7f3,
}
export type Palette = typeof green
export const palettes: Record<Biome, Palette> = {
  Evergreen: green,
  Tuscany: {
    ...green,
    sky: 0x599dc5,
    haze: 0xffe6bc,
    mist: 0xd7c7ac,
    ridge: 0x777e8e,
    forest: 0x817c48,
    pine: 0x284f39,
    birch: 0x949c53,
    grass: 0xc3ac59,
    stone: 0x907865,
    rock: 0xd9b687,
    water: 0x207c80,
    wave: 0x96d5b9,
    sun: 0xffda9b,
  },
  Canyon: {
    ...green,
    sky: 0x6da3c6,
    haze: 0xffdda7,
    mist: 0xd9b7a3,
    ridge: 0xb1745c,
    snow: 0xe9ad70,
    forest: 0x957157,
    pine: 0x446958,
    birch: 0xc99738,
    grass: 0xc99b53,
    stone: 0xa7573c,
    rock: 0xde8e58,
    water: 0x2e9293,
    wave: 0x90d6bb,
    sun: 0xffddaa,
  },
  Alpine: {
    ...green,
    sky: 0x468abb,
    haze: 0xe7f7ff,
    mist: 0xbbd8e9,
    ridge: 0x527a9a,
    snow: 0xffffff,
    forest: 0x336486,
    pine: 0x174d55,
    birch: 0x496855,
    grass: 0xe5f2fa,
    stone: 0x657283,
    rock: 0xa3b6c6,
    water: 0x307da4,
    wave: 0x99deec,
    sun: 0xffefd7,
  },
  Estuary: {
    ...green,
    sky: 0x5577a1,
    haze: 0xffba8b,
    mist: 0xb9a7a2,
    ridge: 0x635c79,
    forest: 0x544e66,
    pine: 0x255554,
    birch: 0xa19746,
    grass: 0x889656,
    stone: 0x786362,
    rock: 0xaf8271,
    water: 0x31657c,
    wave: 0xd9ada3,
    sun: 0xffbd86,
  },
  Autumn: {
    ...green,
    sky: 0x68a1bc,
    haze: 0xffdfaa,
    mist: 0xe1c7a6,
    ridge: 0x8f7976,
    forest: 0x896453,
    pine: 0x4e5733,
    birch: 0xff9031,
    grass: 0xcd943c,
    stone: 0x79594b,
    rock: 0xb7a286,
    water: 0x2e7b80,
    wave: 0xa9cdc1,
  },
  Highlands: {
    ...green,
    sky: 0x647aad,
    haze: 0xffd5aa,
    mist: 0xc0adbd,
    ridge: 0x655b89,
    forest: 0x584f70,
    pine: 0x394857,
    birch: 0xc76648,
    grass: 0x8e9255,
    stone: 0x645665,
    rock: 0x948393,
    water: 0x334d78,
    wave: 0xcd99ae,
    sun: 0xffcd93,
  },
  Redwoods: {
    ...green,
    sky: 0x508592,
    haze: 0xffdf9a,
    mist: 0xadb48d,
    ridge: 0x526d69,
    forest: 0x2d5042,
    pine: 0x2a634d,
    birch: 0xd88735,
    grass: 0x939b44,
    stone: 0x6a5651,
    rock: 0xa5795a,
    water: 0x165866,
    wave: 0x77bcb3,
    sun: 0xffcf91,
    ambient: 0xbedde7,
  },
  Fjord: {
    ...green,
    sky: 0x5795b2,
    haze: 0xe9f9ee,
    mist: 0xb6d5d9,
    ridge: 0x405e7a,
    forest: 0x31566b,
    pine: 0x205651,
    birch: 0x91983c,
    grass: 0x7d995e,
    stone: 0x4c5860,
    rock: 0x879a9d,
    water: 0x146077,
    wave: 0x7bdfcf,
    sun: 0xfff0cc,
    ambient: 0xc5ddfc,
  },
  Badlands: {
    ...green,
    sky: 0x398ab8,
    haze: 0xffddaa,
    mist: 0xe7bd99,
    ridge: 0xae5741,
    forest: 0xbb7049,
    pine: 0x667144,
    birch: 0xc49538,
    grass: 0xd9a05f,
    stone: 0x99432e,
    rock: 0xed975c,
    water: 0x1f7479,
    wave: 0x7dd5bd,
    sun: 0xffdca1,
    ambient: 0xb4dcff,
  },
  Dusk: {
    ...green,
    sky: 0x51477d,
    haze: 0xff9868,
    mist: 0xbe8090,
    ridge: 0x584669,
    snow: 0xffc19b,
    forest: 0x473b5a,
    pine: 0x293d51,
    birch: 0xd45136,
    grass: 0x9a7746,
    stone: 0x51495c,
    rock: 0x956c72,
    water: 0x2a426b,
    wave: 0xfd927a,
    sun: 0xffad73,
    ambient: 0xa3b1ee,
  },
}
export const arid = (biome: Biome) => biome === 'Canyon' || biome === 'Badlands'

const vertexShader = `
varying vec2 vUV;
void main(){
 vUV=uv;
 gl_Position=vec4(position.xy,1.,1.);
}`
const fragmentShader = `
varying vec2 vUV;
uniform vec3 highSky, lowSky;
uniform vec3 sun;
uniform float time;
uniform mat3 frame;
uniform vec2 size;
float hash(vec2 p) {
  vec3 p3=fract(p.xyx*.1031);p3+=dot(p3,p3.yzx+33.33);
  return fract((p3.x+p3.y)*p3.z);
}
float noise(vec2 p){
 vec2 a=floor(p),f=fract(p);
 f=f*f*(3.-2.*f);
 return mix(mix(hash(a),hash(a+vec2(1,0)),f.x),mix(hash(a+vec2(0,1)),hash(a+vec2(1,1)),f.x),f.y);
}
void main(){
 vec3 d=normalize(frame*vec3((vUV-.5)*size,-1.));
 float y=max(0.,d.y);
 float glow=max(0.,dot(d,sun));
 vec3 base=mix(lowSky,highSky,smoothstep(-.03,.47,y));
 base=mix(base,highSky*.53,smoothstep(.35,1.,y));
 base+=vec3(.68,.35,.13)*pow(glow,12.);
 if(y>.01) {
   vec2 p=d.xz/(y+.04)*1.8+vec2(time*.004,0.);
   float cloud=noise(p)*.54+noise(p*2.7)*.28+noise(p*6.4)*.13+noise(p*14.)*.05;
   float mask=smoothstep(.50,.73,cloud)*smoothstep(.015,.16,y);
   base=mix(base,mix(lowSky,vec3(1.,.96,.89),smoothstep(.47,.67,cloud)),mask*.72);
 }
 base+=vec3(1.0,.62,.22)*pow(glow,140.)*.75+vec3(1.,.84,.5)*pow(glow,1000.)*.6;
 base=mix(base,vec3(1.5,1.4,1.15),smoothstep(.99944,.9995,glow));
 gl_FragColor=vec4(base,1.);
 #include <colorspace_fragment>
}`

export class Sky {
  scene = new Scene()
  camera = new PerspectiveCamera(50, 1, 1, 1500)
  shader: ShaderMaterial
  constructor(biome: Biome, menu = false) {
    const pal = palettes[biome]
    const sun = vec(menu ? 0.95 : 0.37, menu ? 0.335 : biome === 'Dusk' ? 0.105 : 0.26, -1).normalize()
    this.shader = new ShaderMaterial({
      vertexShader,
      fragmentShader,
      depthTest: false,
      depthWrite: false,
      uniforms: {
        time: { value: 0 },
        lowSky: { value: new Color(pal.haze) },
        highSky: { value: new Color(pal.sky) },
        sun: { value: sun },
        frame: { value: this.camera.matrixWorld },
        size: { value: [1, 1] },
      },
    })
    const plane = new Mesh(new PlaneGeometry(2, 2), this.shader)
    plane.frustumCulled = false
    plane.renderOrder = -100
    this.scene.add(plane)
    const shape = new Shape(),
      rand = random(173)
    for (let layer = 0; layer < 5; layer++) {
      const n = [312, 288, 246, 180, 160][layer]
      const radius = 700 - layer * 108,
        detail = layer < 3 ? 15 : 7
      const snow = biome === 'Alpine' ? 0.085 : arid(biome) ? 1 : biome === 'Fjord' ? 0.185 : 0.17
      const biomeScale =
        biome === 'Estuary' || biome === 'Tuscany'
          ? 0.48
          : arid(biome)
            ? 0.85
            : biome === 'Fjord'
              ? 1.36
              : biome === 'Dusk'
                ? 0.62
                : 1
      const distant = mix(pal.ridge, pal.haze, 0.23 - layer * 0.055)
      const ridge = layer >= 3 ? mix(pal.forest, pal.mist, layer === 3 ? 0.46 : 0.23) : distant
      const grid: Array<{ v: ReturnType<typeof vec>; shade: Color }[]> = []
      for (let i = 0; i < n; i++) {
        const a = (i * TAU) / n
        const base =
          Math.sin(7 * a + layer * 0.6) * 0.054 +
          Math.sin(12 * a + layer * 7) * 0.036 +
          Math.sin(19 * a + layer * 2) * 0.02 +
          Math.sin(38 * a + layer * 7.7) * 0.012 +
          Math.cos(73 * a + layer * 3.1) * 0.008
        const height = (0.215 - layer * 0.058 + base + rand(-0.013, 0.013)) * biomeScale
        const row = []
        const peak = arid(biome) ? Math.floor(height * 13) / 13 : height
        const flank = 0.035 * Math.sin(29 * a + 0.9 * layer) + 0.029 * Math.cos(15 * a)
        for (let j = 0; j <= detail; j++) {
          const t = j / detail,
            theta = a + rand(-0.006, 0.006) + t * flank
          const r = radius * (1 + rand(-0.016, 0.016) - t * 0.23 + 0.055 * Math.sin(a * 19))
          const h = peak - t * (peak + 0.29) + rand(-0.013, 0.013)
          const v = vec(Math.sin(theta) * r, h * r, -Math.cos(theta) * r)
          const light = clamp(
            0.55 +
              0.36 * Math.sin(a * 33 + layer * 1.6) +
              Math.cos(a * 57 + t * 5) * 0.21 +
              rand(-0.12, 0.12),
            0,
            1,
          )
          const cut =
            Math.sin(theta * 96 + t * 8) * 0.021 +
            Math.cos(theta * 31 - t * 5) * 0.027 +
            rand(-0.016, 0.015)
          let shade = tint(ridge, 0.65 + 0.51 * light)
          if (layer < 3 && h > snow + cut) {
            const depth = clamp((h - snow - cut) * 15, 0, 1)
            shade = mix(shade, pal.snow, (0.36 + 0.6 * light) * (0.55 + 0.45 * depth))
          }
          if (arid(biome) && layer < 3) shade = tint(shade, 0.92 + Math.cos(h * 95) * 0.14)
          shade = mix(shade, pal.mist, clamp(t * 0.95, 0, 0.8))
          row.push({ v, shade })
        }
        grid.push(row)
      }
      for (let i = 0; i < n; i++) {
        const k = (i + 1) % n
        for (let j = 0; j < detail; j++) {
          const a = grid[i][j],
            b = grid[k][j],
            c = grid[k][j + 1],
            d = grid[i][j + 1]
          const avg = mix(a.shade, c.shade, 0.25)
          shape.tri(a.v, b.v, c.v, avg, b.shade, avg)
          shape.tri(a.v, c.v, d.v, a.shade, c.shade, d.shade)
        }
        if (layer >= 3) {
          const a = grid[i][0].v,
            b = grid[k][0].v
          for (let tree = 0; tree < 10; tree++) {
            const mid = vec().lerpVectors(a, b, tree / 10)
            const right = vec(mid.z, 0, -mid.x).normalize().multiplyScalar(rand(0.35, 1))
            shape.tri(
              mid.clone().sub(right),
              mid.clone().add(right),
              mid.clone().add(vec(0, rand(1, 5), 0)),
              grid[i][0].shade,
            )
          }
        }
      }
    }
    shape.mesh(this.scene, {
      cast: false,
      receive: false,
      material: new MeshBasicMaterial({ vertexColors: true, side: DoubleSide }),
    })
  }
  update(camera: Camera, aspect: number, t: number, menu: boolean) {
    const cam = this.camera
    cam.quaternion.copy(camera.quaternion)
    cam.aspect = aspect
    cam.fov = menu ? 46 : 49
    cam.updateProjectionMatrix()
    cam.updateMatrixWorld()
    const size = 2 * Math.tan((cam.fov * Math.PI) / 360)
    this.shader.uniforms.size.value = [size * aspect, size]
    this.shader.uniforms.time.value = t
    this.shader.uniforms.frame.value = cam.matrixWorld.elements.filter((_, i) => i < 12 && i % 4 !== 3)
  }
  dispose() {
    disposeTree(this.scene)
  }
}
