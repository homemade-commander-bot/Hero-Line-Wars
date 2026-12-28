// The light picture ("Low"): for weak graphics cards, and for PCs where the processor has to draw because no card is at work.
// Colour and light are worked out per corner of a model instead of per pixel, the road carries its scenery's shadows baked in, figures stand on soft blots.
// The sky and the sun are the same as in the full picture, so all levels of quality show the same place at the same hour.
import * as THREE from 'three';
import { lamps } from './lamps';
import { shared } from './shared';

const PI = Math.PI;
/** sun, sky and ground light as plain colours, ready to be multiplied with a surface colour. Medium uses sky and ground for its reflections */
export const day = { uSunC: { value: new THREE.Color() }, uSunD: shared.uKeyDir, uSkyC: { value: new THREE.Color() }, uGndC: { value: new THREE.Color() }, uSkyE: { value: new THREE.Color() }, uGndE: { value: new THREE.Color() }, uSunE: { value: new THREE.Color() }, uLamps: lamps.uLamps, uLampN: lamps.uLampN };
/** what the painted sky (stage.ts, buildEnv) throws on a surface, added up over the whole sphere: facing up 1.13 of the sky colour, facing down half the ground's, facing the sun three quarters of its glow */
export function daylight(sun: THREE.DirectionalLight, hemi: THREE.HemisphereLight, envI: number) {
  const a = hemi.color, b = hemi.groundColor, c = sun.color, k = hemi.intensity / PI, U = day.uSkyE.value, D = day.uGndE.value; day.uSunE.value.copy(c).multiplyScalar(envI * 0.72); day.uSunC.value.copy(c).multiplyScalar(sun.intensity / PI + envI * 0.72);
  U.setRGB(1.13 * a.r + 0.16 * c.r, 1.13 * a.g + 0.16 * c.g, 1.13 * a.b + 0.16 * c.b).multiplyScalar(envI); D.setRGB(0.54 * b.r + 0.02 * a.r + 0.04 * c.r, 0.54 * b.g + 0.02 * a.g + 0.04 * c.g, 0.54 * b.b + 0.02 * a.b + 0.04 * c.b).multiplyScalar(envI);
  day.uSkyC.value.setRGB(U.r + a.r * k, U.g + a.g * k, U.b + a.b * k); day.uGndC.value.setRGB(D.r + b.r * k, D.g + b.g * k, D.b + b.b * k);
}
export const DAY = /* glsl */`uniform vec3 uSunC,uSunD,uSkyC,uGndC,uSkyE,uGndE;
uniform highp sampler2D uLamps; uniform int uLampN;
/* flashes of spells: the same lights the full picture works out per pixel (lamps.ts) */
vec3 lampAt(vec3 w,vec3 n){ vec3 s=vec3(0.); if(uLampN>0){ vec3 q=(viewMatrix*vec4(w,1.)).xyz,m=mat3(viewMatrix)*n; for(int i=0;i<12;i++){ if(i>=uLampN) break; vec4 p=texelFetch(uLamps,ivec2(i,0),0); vec3 v=p.xyz-q; float d=dot(v,v); if(d<p.w){ vec4 c=texelFetch(uLamps,ivec2(i,1),0); float r=sqrt(d),x=d/p.w; x=1.-x*x; s+=c.rgb*(x*x/max(pow(r,c.w),.01)*max(dot(m,v),0.)/max(r,1e-3)); } } } return s*.3183; }
vec3 dayAt(vec3 n,float ao,float sun){ return uSunC*max(dot(n,uSunD),0.)*sun*mix(.42,1.,smoothstep(.05,.58,ao))+mix(uGndC,uSkyC,n.y*.5+.5)*ao*ao*1.05; }`;
/** Medium: the sky as two colours instead of a filtered picture of it. Goes behind three's own environment light */
export const SKYSHINE = /* glsl */`{ vec3 wn=inverseTransformDirection(geometryNormal,viewMatrix),wr=inverseTransformDirection(reflect(-geometryViewDir,geometryNormal),viewMatrix); float ro=material.roughness; iblIrradiance+=PI*(mix(uGndE,uSkyE,wn.y*.5+.5)+uSunE*clamp(dot(wn,uKeyLook),0.,1.)); float g=clamp(dot(wr,uKeyLook),0.,1.); radiance+=mix(uGndE,uSkyE*.82,smoothstep(-.25-ro*.5,.35+ro*.5,wr.y))+uSunE*(pow(g,mix(90.,4.,ro))*mix(30.,1.1,sqrt(ro))); }`;
export const SKY_PARS = 'uniform vec3 uSkyE,uGndE,uKeyLook,uSunE;';
export const skyU = { uSkyE: day.uSkyE, uGndE: day.uGndE, uKeyLook: shared.uKeyDir, uSunE: day.uSunE };

/** soft blots under everybody's feet, stretched away from the sun: the shadows of the light picture. One draw for all of them */
export class Blots {
  mesh: THREE.Mesh; private a: THREE.InstancedBufferAttribute; private g: THREE.InstancedBufferGeometry; private n = 0;
  constructor(private cap = 420) {
    const g = this.g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, 0, -1, 1, 0, -1, 1, 0, 1, -1, 0, 1]), 3)); g.setIndex([0, 2, 1, 0, 3, 2]); this.a = new THREE.InstancedBufferAttribute(new Float32Array(cap * 4), 4); this.a.setUsage(THREE.DynamicDrawUsage); g.setAttribute('iB', this.a); g.instanceCount = 0;
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uSunD: day.uSunD }, blending: THREE.CustomBlending, blendSrc: THREE.ZeroFactor, blendDst: THREE.OneMinusSrcAlphaFactor, vertexShader: 'attribute vec4 iB; uniform vec3 uSunD; varying vec3 v; void main(){ vec2 d=normalize(-uSunD.xz+vec2(1e-4)),q=position.xz; float r=iB.z; vec2 p=iB.xy+d*r*.45+(d*q.x*1.55+vec2(-d.y,d.x)*q.y)*r; v=vec3(q,iB.w); gl_Position=projectionMatrix*viewMatrix*vec4(p.x,.03,p.y,1.); }', fragmentShader: 'varying vec3 v; void main(){ float d=dot(v.xy,v.xy); if(d>1.) discard; d=1.-d; gl_FragColor=vec4(0.,0.,0.,d*d*(3.-2.*d)*v.z); }' })); this.mesh.frustumCulled = false; this.mesh.renderOrder = 3;
  }
  begin() { this.n = 0; }
  /** high = metres above the road: whoever flies or falls casts a wider, fainter blot */
  add(x: number, z: number, r: number, high: number, a = 0.62) { if (this.n >= this.cap || high < -0.4) return; const o = this.n++ * 4, d = this.a.array as Float32Array, k = 1 + high * 0.18; d[o] = x; d[o + 1] = z; d[o + 2] = r * k; d[o + 3] = a / (k * k); }
  end() { this.g.instanceCount = this.n; this.mesh.visible = this.n > 0; if (!this.n) return; this.a.clearUpdateRanges(); this.a.addUpdateRange(0, this.n * 4); this.a.needsUpdate = true; }
}
