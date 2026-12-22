import {
  Color,
  DoubleSide,
  LinearFilter,
  Matrix4,
  Mesh,
  PerspectiveCamera,
  Plane,
  PlaneGeometry,
  ShaderMaterial,
  Vector3,
  WebGLRenderTarget,
  type Scene,
  type WebGLRenderer,
} from 'three'
import { vec } from './geometry'
import type { Sky, Palette } from './sky'

const vertexShader = `
varying vec3 world;
varying vec4 proj;
uniform mat4 mirror;
void main(){
  world=(modelMatrix*vec4(position,1.)).xyz;
  proj=mirror*vec4(world,1.);
  gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
}`
const fragmentShader = `
uniform sampler2D reflection;
uniform float time;
uniform float blend;
uniform float flow;
uniform vec3 deep,light;
varying vec3 world;
varying vec4 proj;
float hash(vec2 p){
 vec3 p3=fract(p.xyx*.1031);p3+=dot(p3,p3.yzx+33.33);
 return fract((p3.x+p3.y)*p3.z);
}
float noise(vec2 p){
 vec2 a=floor(p),f=fract(p);
 f=f*f*(3.-2.*f);
 return mix(mix(hash(a),hash(a+vec2(1,0)),f.x),mix(hash(a+vec2(0,1)),hash(a+vec2(1,1)),f.x),f.y);
}
void main(){
 vec3 eye=normalize(cameraPosition-world);
 vec2 p=world.xz+vec2(0.,flow*time*.32);
 float ripple=noise(p*vec2(.55,3.8)+time*.35);
 float large=noise(p*vec2(.17,.5)-time*.12);
 float detail=noise(p*vec2(1.7,9.3)+time*.4);
 float strength=ripple*.5+large*.32+detail*.18;
 float fresnel=pow(1.-abs(eye.y),3.);
 vec3 base=mix(deep,light,clamp((strength-.1)*.86,0.,1.));
 if(blend>0.){
   vec2 lookup=(proj.xy/proj.w)*.5+.5+vec2(.009*(large-.5),(strength-.5)*.064);
   vec3 reflected=texture2D(reflection,clamp(lookup,.002,.998)).rgb;
   base=mix(base,reflected,(.3+.46*fresnel)*blend);
 }
 vec3 n=normalize(vec3((large-.5)*.3,1.,(ripple-.5)*.36));
 float spec=pow(max(0.,dot(reflect(-eye,n),normalize(vec3(.39,.24,-1.)))),160.);
 base+=spec*vec3(1.,.8,.45)*smoothstep(.48,.79,detail)*.52;
 base+=vec3(.5,.8,.82)*smoothstep(.75,.89,strength);
 float fade=smoothstep(115.,350.,distance(cameraPosition,world));
 base=mix(base,light*1.1,fade*.56);
 gl_FragColor=vec4(base,1.);
 #include <colorspace_fragment>
}`
export class River {
  target = new WebGLRenderTarget(640, 360, { minFilter: LinearFilter, magFilter: LinearFilter })
  reflection = new PerspectiveCamera()
  clip: Plane[]
  surface: Mesh<PlaneGeometry, ShaderMaterial>
  private matrix = new Matrix4()
  constructor(
    scene: Scene,
    pal: Palette,
    public height: number,
    flow: number,
  ) {
    const material = new ShaderMaterial({
      vertexShader,
      fragmentShader,
      side: DoubleSide,
      uniforms: {
        time: { value: 0 },
        reflection: { value: this.target.texture },
        mirror: { value: this.matrix },
        deep: { value: new Color(pal.water).multiplyScalar(0.55) },
        light: { value: new Color(pal.wave) },
        flow: { value: flow },
        blend: { value: 0 },
      },
    })
    this.surface = new Mesh(new PlaneGeometry(1600, 1600), material)
    this.surface.rotation.x = -Math.PI / 2
    this.surface.position.y = height
    scene.add(this.surface)
    this.clip = [new Plane(new Vector3(0, 1, 0), -height + 0.04)]
  }
  update(
    renderer: WebGLRenderer,
    sky: Sky,
    scene: Scene,
    cam: PerspectiveCamera,
    t: number,
    reflect: boolean,
    menu: boolean,
  ) {
    const uniforms = this.surface.material.uniforms
    uniforms.time.value = t
    uniforms.blend.value = reflect ? 1 : 0
    if (!reflect) return
    const flip = (p: Vector3) => {
      p.y = this.height * 2 - p.y
      return p
    }
    const view = this.reflection
    const forward = cam.getWorldDirection(vec())
    const target = flip(forward.add(cam.position))
    view.position.copy(flip(cam.position.clone()))
    view.up.set(0, -1, 0).applyQuaternion(cam.quaternion)
    view.up.y *= -1
    view.lookAt(target)
    view.projectionMatrix.copy(cam.projectionMatrix)
    view.updateMatrixWorld()
    this.matrix.multiplyMatrices(view.projectionMatrix, view.matrixWorldInverse)
    this.surface.visible = false
    const shadowUpdate = renderer.shadowMap.autoUpdate
    renderer.shadowMap.autoUpdate = false
    renderer.setRenderTarget(this.target)
    renderer.clear()
    sky.update(view, cam.aspect, t, menu)
    renderer.render(sky.scene, sky.camera)
    renderer.clearDepth()
    renderer.clippingPlanes = this.clip
    renderer.render(scene, view)
    renderer.clippingPlanes = []
    renderer.setRenderTarget(null)
    renderer.shadowMap.autoUpdate = shadowUpdate
    this.surface.visible = true
  }
  dispose() {
    this.target.dispose()
  }
}
