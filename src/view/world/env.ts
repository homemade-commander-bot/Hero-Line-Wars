// Uniforms every world material shares, and the patch helpers that turn MeshStandardMaterial into our own surfaces.
import * as THREE from 'three';
import { shared } from '../actors';

export const env = {
  uTime: shared.uTime, uNoise: { value: null as any }, uDetail: shared.uDetail, uTiles: { value: null as any },
  uCloud: { value: new THREE.Vector4(0, 0, 0.55, 0.012) },          // drift xz, strength, scale
  uMist: { value: [new THREE.Color(0.10, 0.13, 0.2), new THREE.Color(0.09, 0.06, 0.13)] }, // gorge mist per side
  uLavaCol: { value: new THREE.Color(1.0, 0.33, 0.07) }, uLavaI: { value: 1 },
  uTorch: { value: 1 }, uFlick: { value: new THREE.Vector4(1, 1, 1, 1) },
  uClash: { value: 0 }, uNight: { value: 0 },
};
export type U = Record<string, { value: any }>;

/** cloud shadows and mist used by every world surface */
export const ENV_FRAG = /* glsl */`
uniform sampler2D uNoise; uniform float uTime,uLavaI,uClash,uNight,uTorch; uniform vec4 uCloud,uFlick; uniform vec3 uMist[2]; uniform vec3 uLavaCol; uniform vec3 uRim;
float cloudAt(vec3 w){ vec2 q=(w.xz+w.y*vec2(.4,-.4))*uCloud.w+uCloud.xy; float c=texture2D(uNoise,q).r*.7+texture2D(uNoise,q*2.3+.37).r*.3; return 1.-uCloud.z*smoothstep(.46,.66,c); }
vec3 mistCol(float x){ return mix(uMist[0],uMist[1],smoothstep(-7.,7.,x)); }
// everything below the lanes sinks into mist; over the chasm it glows instead
vec3 deep(vec3 c,vec3 w){ float d=max(-w.y-.6,0.); float ch=1.-smoothstep(9.5,13.,abs(w.x)); float n=texture2D(uNoise,w.xz*.018+uTime*vec2(.004,.002)).r; float k=1.-exp(-pow(d*mix(.135,.05,ch)*(.6+.8*n),1.5)); vec3 m=mix(mistCol(w.x)*(.75+.5*n),uLavaCol*.16*uLavaI,ch); return mix(c,m,k); }
`;
/** three's light loop with our cloud shadow on the sun only */
export const LIGHTS = THREE.ShaderChunk.lights_fragment_begin.replace(/(vDirectionalShadowCoord\[ i \] \) : 1\.0;\s*#endif)/, '$1\n directLight.color*=hCloud;');
if (!LIGHTS.includes('hCloud')) console.warn('world: cloud shadow patch did not apply');

export function surface(key: string, u: U, o: { defs?: Record<string, any>; vertHead?: string; vertNormal?: string; vertPos?: string; fragHead?: string; color: string; rough: string; metal?: string; normal?: string; emissive?: string; ao?: string; final?: string; mat?: THREE.MeshStandardMaterialParameters }) {
  const m = new THREE.MeshStandardMaterial({ envMapIntensity: 1, ...o.mat }); if (o.defs) m.defines = { ...m.defines, ...o.defs };
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u, { uTime: env.uTime, uNoise: env.uNoise, uCloud: env.uCloud, uMist: env.uMist, uLavaCol: env.uLavaCol, uLavaI: env.uLavaI, uTorch: env.uTorch, uFlick: env.uFlick, uClash: env.uClash, uNight: env.uNight, uRim: shared.uRim });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nout vec3 vW;\n' + (o.vertHead ?? '')).replace('#include <beginnormal_vertex>', o.vertNormal ?? '#include <beginnormal_vertex>').replace('#include <begin_vertex>', (o.vertPos ?? 'vec3 transformed=position;') + '\n vW=(modelMatrix*vec4(transformed,1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nin vec3 vW;\n' + ENV_FRAG + (o.fragHead ?? ''))
      .replace('#include <color_fragment>', 'float hCloud=cloudAt(vW);\n' + o.color).replace('#include <roughnessmap_fragment>', o.rough).replace('#include <metalnessmap_fragment>', o.metal ?? 'float metalnessFactor=0.;')
      .replace('#include <normal_fragment_maps>', o.normal ?? '').replace('#include <emissivemap_fragment>', o.emissive ?? '').replace('#include <lights_fragment_begin>', LIGHTS).replace('#include <aomap_fragment>', o.ao ?? '')
      .replace('#include <opaque_fragment>', (o.final ?? '') + '\n#include <opaque_fragment>');
  };
  m.customProgramCacheKey = () => 'world-' + key; return m;
}
