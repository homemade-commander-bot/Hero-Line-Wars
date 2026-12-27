// Moving lights: flashes of spells, the glow of torches near the camera. three.js works out every light for every pixel, lit or not, and sends each one
// to every program anew. Here they share one tiny texture: the shaders walk only through those that burn, and only where they reach.
import * as THREE from 'three';

const MAX = 12;
export class Lamp { color = new THREE.Color(); position = new THREE.Vector3(0, -50, 0); intensity = 0; distance = 9; constructor(public decay = 1.7) {} }
class Lamps {
  all: Lamp[] = []; private d = new Float32Array(MAX * 8); private v = new THREE.Vector3(); private tex: THREE.DataTexture; uLamps: { value: THREE.DataTexture }; uLampN = { value: 0 };
  constructor() { const t = this.tex = new THREE.DataTexture(this.d, MAX, 2, THREE.RGBAFormat, THREE.FloatType); t.needsUpdate = true; this.uLamps = { value: t }; }
  make(n: number, decay: number): Lamp[] { const o = Array.from({ length: n }, () => new Lamp(decay)); this.all.push(...o); return o; }
  /** before each picture: whoever burns goes into the texture, as seen from the camera */
  pack(cam: THREE.Camera) {
    let n = 0; const d = this.d, v = this.v; for (const l of this.all) { if (!(l.intensity > 0.004) || n >= MAX) continue; v.copy(l.position).applyMatrix4(cam.matrixWorldInverse); if (!(Math.abs(v.x) + Math.abs(v.y) + Math.abs(v.z) < 1e4)) continue; const o = n * 4, u = (MAX + n) * 4; d[o] = v.x; d[o + 1] = v.y; d[o + 2] = v.z; d[o + 3] = l.distance * l.distance; d[u] = l.color.r * l.intensity; d[u + 1] = l.color.g * l.intensity; d[u + 2] = l.color.b * l.intensity; d[u + 3] = l.decay; n++; }
    this.uLampN.value = n; if (n) this.tex.needsUpdate = true;
  }
}
export const lamps = new Lamps();
export const LAMP_PARS = /* glsl */`uniform highp sampler2D uLamps; uniform int uLampN;`;
/** goes right behind three's own light loop */
export const LAMP_LOOP = /* glsl */`
for(int li=0;li<${MAX};li++){ if(li>=uLampN) break; vec4 lp=texelFetch(uLamps,ivec2(li,0),0); vec3 lv=lp.xyz-geometryPosition; float lq=dot(lv,lv); if(lq<lp.w){ vec4 lc=texelFetch(uLamps,ivec2(li,1),0); float ld=sqrt(lq),lx=lq/lp.w; lx=1.-lx*lx; directLight.direction=lv/max(ld,1e-4); directLight.color=lc.rgb*(lx*lx/max(pow(ld,lc.w),.01)); directLight.visible=true; RE_Direct(directLight,geometryPosition,geometryNormal,geometryViewDir,geometryClearcoatNormal,material,reflectedLight); } }`;
