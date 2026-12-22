import {
  AlwaysDepth,
  DepthTexture,
  Matrix4,
  Mesh,
  NearestFilter,
  PlaneGeometry,
  Scene,
  ShaderMaterial,
  SRGBColorSpace,
  WebGLRenderTarget,
  type Camera,
  type WebGLRenderer,
} from 'three'

// WebGL software rasterizers pay for every tree on every frame. Reuse an
// unchanged view as a color *and depth* buffer, so moving objects can still
// pass behind hills, under the deck and through the water surface.
export class SceneryCache {
  private scene = new Scene()
  private view = new Matrix4()
  private projection = new Matrix4()
  private target = new WebGLRenderTarget(1, 1, {
    magFilter: NearestFilter,
    minFilter: NearestFilter,
    depthTexture: new DepthTexture(1, 1),
    colorSpace: SRGBColorSpace,
  })
  valid = false
  constructor() {
    const quad = new Mesh(
      new PlaneGeometry(2, 2),
      new ShaderMaterial({
        depthFunc: AlwaysDepth,
        uniforms: { base: { value: this.target.texture }, depthMap: { value: this.target.depthTexture } },
        vertexShader: `
        varying vec2 vUV;
        void main(){
          gl_Position=vec4(position.xy,0.,1.);
          vUV=uv;
        }`,
        fragmentShader: `
        uniform sampler2D base;
        uniform sampler2D depthMap;
        varying vec2 vUV;
        void main(){
          gl_FragDepth=texture2D(depthMap,vUV).r;
          gl_FragColor=texture2D(base,vUV);
          #include <colorspace_fragment>
        }`,
      }),
    )
    quad.frustumCulled = false
    this.scene.add(quad)
  }
  matches(cam: Camera) {
    return this.valid && this.view.equals(cam.matrixWorld) && this.projection.equals(cam.projectionMatrix)
  }
  capture(r: WebGLRenderer, cam: Camera, render: () => void) {
    this.target.setSize(r.domElement.width, r.domElement.height)
    this.view.copy(cam.matrixWorld)
    this.projection.copy(cam.projectionMatrix)
    r.setRenderTarget(this.target)
    render()
    r.setRenderTarget(null)
    this.valid = true
  }
  restore(r: WebGLRenderer, cam: Camera) {
    r.clear()
    r.render(this.scene, cam)
  }
}
