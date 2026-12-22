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
}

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
    const sun = vec(menu ? 0.95 : 0.37, menu ? 0.335 : 0.26, -1).normalize()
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
      const n = [170, 200, 170, 160, 140][layer]
      const radius = 700 - layer * 108,
        detail = layer < 3 ? 10 : 6
      const snow = biome === 'Alpine' ? 0.095 : biome === 'Canyon' ? 1 : 0.17
      const biomeScale = biome === 'Estuary' ? 0.48 : biome === 'Canyon' ? 0.85 : 1
      const distant = mix(pal.ridge, pal.haze, 0.23 - layer * 0.055)
      const ridge = layer >= 3 ? mix(pal.forest, pal.mist, layer === 3 ? 0.46 : 0.23) : distant
      const grid: Array<{ v: ReturnType<typeof vec>; shade: Color }[]> = []
      for (let i = 0; i < n; i++) {
        const a = (i * TAU) / n
        const base =
          Math.sin(7 * a + layer * 0.6) * 0.054 +
          Math.sin(12 * a + layer * 7) * 0.036 +
          Math.sin(19 * a + layer * 2) * 0.02
        const height = (0.215 - layer * 0.058 + base + rand(-0.022, 0.025)) * biomeScale
        const row = []
        const peak = biome === 'Canyon' ? Math.floor(height * 13) / 13 : height
        for (let j = 0; j <= detail; j++) {
          const t = j / detail,
            theta = a + rand(-0.012, 0.012)
          const r = radius * (1 + rand(-0.03, 0.03) - t * 0.23 + 0.055 * Math.sin(a * 19))
          const h = peak - t * (peak + 0.29) + rand(-0.022, 0.022)
          const v = vec(Math.sin(theta) * r, h * r, -Math.cos(theta) * r)
          const light = clamp(0.65 + 0.37 * Math.sin(a * 33 + layer * 1.6) + rand(-0.2, 0.2), 0, 1)
          let shade = tint(ridge, 0.72 + 0.45 * light)
          if (layer < 3 && h > snow + rand(-0.06, 0.04)) shade = mix(ridge, pal.snow, 0.05 + light * 0.83)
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
