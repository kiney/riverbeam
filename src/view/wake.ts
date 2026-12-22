import { Mesh, PlaneGeometry, ShaderMaterial, Vector3, type Group } from 'three'
import type { Vehicle } from '../physics/vehicles'

const up = new Vector3(0, 1, 0)
// A patch in the water plane follows the heading but never inherits the
// hull's pitch or roll. Foam strength follows water-relative speed.
export class Wake extends Mesh<PlaneGeometry, ShaderMaterial> {
  constructor() {
    super(
      new PlaneGeometry(99, 58).rotateX(-Math.PI / 2).translate(-19, 0, 0),
      new ShaderMaterial({
        transparent: true,
        depthWrite: false,
        uniforms: { time: { value: 0 }, speed: { value: 0 } },
        vertexShader: `
      varying vec2 local;
      void main(){
        local=position.xz;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
        fragmentShader: `
        varying vec2 local;
        uniform float time;
        uniform float speed;
        float randomAt(vec2 p){
          vec3 q=fract(p.xyx*.1031);q+=dot(q,q.yzx+33.33);
          return fract((q.x+q.y)*q.z);
        }
        float noise(vec2 p){
          vec2 a=floor(p),u=fract(p);
          u=u*u*(3.-2.*u);
          return mix(mix(randomAt(a),randomAt(a+vec2(1,0)),u.x),mix(randomAt(a+vec2(0,1)),randomAt(a+1.),u.x),u.y);
        }
        void main(){
          float d=27.-local.x;
          if(d<0.)discard;
          vec2 pos=local+vec2(time*9.,0.);
          float edge=min(8.,d*.83);
          float drift=noise(pos*.5)-.5;
          float width=abs(local.y)+drift*1.1-edge;
          float bow=1.-smoothstep(.2,1.9,abs(width-.24*max(0.,d-10.)));
          float froth=1.-smoothstep(0.,1.95,abs(width-.53));
          float screw=1.-smoothstep(1.,6.+.15*(d-55.),abs(local.y)+drift*4.);
          float crest=sin(width*3.-d*.69+drift*3.-time*2.7)*.5+.5;
          float weight=bow*(.35+.65*crest)+froth*(1.-smoothstep(44.,60.,d))+screw*smoothstep(52.,60.,d);
          float fade=smoothstep(0.,3.,d)*(1.-smoothstep(46.,94.,d));
          float speck=noise(pos*vec2(1.35,3.))+noise(pos*vec2(4.,8.));
          gl_FragColor=vec4(.77,.94,1.,min(.87,weight*fade*speed*smoothstep(.57,1.4,speck)));
          #include <colorspace_fragment>
        }`,
      }),
    )
    this.visible = false
  }
  follow(parent: Group, vehicle: Vehicle, water: number, t: number, current: number) {
    const v = vehicle.points[0].v
    this.material.uniforms.speed.value = Math.min(1, Math.hypot(v.x, v.z + current * 0.02) * 8)
    this.material.uniforms.time.value = t
    this.visible = Math.abs(vehicle.center.y - water) < 9
    this.quaternion.setFromAxisAngle(up, Math.atan2(vehicle.rear.z, -vehicle.rear.x))
    const inverse = parent.quaternion.clone().invert()
    this.position.set(0, water - parent.position.y + 0.065, 0).applyQuaternion(inverse)
    this.quaternion.premultiply(inverse)
  }
}
