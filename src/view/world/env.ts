// Uniforms every world material shares, and the patch helpers that turn MeshStandardMaterial into our own surfaces.
import * as THREE from 'three';
import { shared } from '../actors';
import { LAMP_LOOP, LAMP_PARS, lamps } from '../lamps';
import { DAY, day, SKYSHINE, SKY_PARS, skyU } from '../lite';

export const env = {
  uTime: shared.uTime, uNoise: { value: null as any }, uDetail: shared.uDetail, uTiles: { value: null as any },
  uCloud: { value: new THREE.Vector4(0, 0, 0.55, 0.012) },          // drift xz, strength, scale
  uMist: { value: [new THREE.Color(0.10, 0.13, 0.2), new THREE.Color(0.09, 0.06, 0.13)] }, // gorge mist per side
  uLavaCol: { value: new THREE.Color(1.0, 0.33, 0.07) }, uLavaI: { value: 1 },
  uTorch: { value: 1 }, uFlick: { value: new THREE.Vector4(1, 1, 1, 1) },
  uClash: { value: 0 }, uNight: { value: 0 },
  uSnow: { value: 0 }, uWet: { value: 0 }, uFair: { value: 1 },       // what the weather leaves on the ground, and whether petals fly at all
};
/** fresh snow in shade and sun, linear */
export const SNOW = 'vec3(.47,.53,.63)';
export type U = Record<string, { value: any }>;
/** 0 = light picture, 1 = medium, 2 = full. Set before the world is built */
export const grade = { q: 2 as 0 | 1 | 2 };

/** cloud shadows and mist used by every world surface */
export const ENV_FRAG = /* glsl */`
uniform sampler2D uNoise; uniform float uTime,uLavaI,uClash,uNight,uTorch,uSnow,uWet; uniform vec4 uCloud,uFlick; uniform vec3 uMist[2]; uniform vec3 uLavaCol; uniform vec3 uRim; ${LAMP_PARS}
float cloudAt(vec3 w){ vec2 q=(w.xz+w.y*vec2(.4,-.4))*uCloud.w+uCloud.xy; float c=texture2D(uNoise,q).r*.7+texture2D(uNoise,q*2.3+.37).r*.3; return 1.-uCloud.z*smoothstep(.46,.66,c); }
/* above 0 lies snow: trodden bare in the middle of a lane, whole along the walls */
float snowAt(vec2 p){ return texture2D(uNoise,p*.052).r*.6+texture2D(uNoise,p*.27+.4).g*.4-.66+.47*min(abs(abs(p.x)-18.04)/9.8,1.); }
vec3 mistCol(float x){ return mix(uMist[0],uMist[1],smoothstep(-7.,7.,x)); }
// everything below the lanes sinks into mist; over the chasm it glows instead
vec3 deep(vec3 c,vec3 w){ float d=max(-w.y-.6,0.); float ch=1.-smoothstep(9.5,13.,abs(w.x)); float n=texture2D(uNoise,w.xz*.018+uTime*vec2(.004,.002)).r; float k=1.-exp(-pow(d*mix(.135,.05,ch)*(.6+.8*n),1.5)); vec3 m=mix(mistCol(w.x)*(.75+.5*n),uLavaCol*.16*uLavaI,ch); return mix(c,m,k); }
`;
/** three's light loop with our cloud shadow on the sun only */
export const LIGHTS = THREE.ShaderChunk.lights_fragment_begin.replace(/(vDirectionalShadowCoord\[ i \] \) : 1\.0;\s*#endif)/, '$1\n directLight.color*=hCloud;') + LAMP_LOOP;
if (!LIGHTS.includes('hCloud')) console.warn('world: cloud shadow patch did not apply');

const FRAME = () => ({ uTime: env.uTime, uNoise: env.uNoise, uCloud: env.uCloud, uMist: env.uMist, uLavaCol: env.uLavaCol, uLavaI: env.uLavaI, uTorch: env.uTorch, uFlick: env.uFlick, uClash: env.uClash, uNight: env.uNight, uSnow: env.uSnow, uWet: env.uWet, uRim: shared.uRim });
/** mist below the lanes, worked out per corner */
export const DEEP = /* glsl */`uniform vec3 uMist[2]; uniform vec3 uLavaCol; uniform float uTime,uLavaI,uTorch,uClash,uSnow,uWet; uniform vec4 uFlick;
vec3 deep(vec3 c,vec3 w){ float d=max(-w.y-.6,0.); float ch=1.-smoothstep(9.5,13.,abs(w.x)); float k=1.-exp(-pow(d*mix(.135,.05,ch),1.5)); return mix(c,mix(mix(uMist[0],uMist[1],smoothstep(-7.,7.,w.x)),uLavaCol*.16*uLavaI,ch),k); }`;
/** a surface of the light picture: vert ends with the finished colour, frag only has to put it down */
export function plain(key: string, u: U, vert: string, frag: string, o: THREE.ShaderMaterialParameters = {}) { const m = new THREE.ShaderMaterial({ uniforms: { ...u, ...FRAME(), ...day }, vertexShader: DAY + '\n' + DEEP + '\n' + vert, fragmentShader: frag, ...o }); m.name = 'plain-' + key; return m; }

export function surface(key: string, u: U, o: { defs?: Record<string, any>; vertHead?: string; vertNormal?: string; vertPos?: string; fragHead?: string; color: string; rough: string; metal?: string; normal?: string; emissive?: string; ao?: string; final?: string; mat?: THREE.MeshStandardMaterialParameters }) {
  const m = new THREE.MeshStandardMaterial({ envMapIntensity: 1, ...o.mat }), thrift = grade.q === 1; if (thrift) m.defines = { ...m.defines, THRIFT: 1 }; if (o.defs) m.defines = { ...m.defines, ...o.defs };
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u, FRAME(), { uLamps: lamps.uLamps, uLampN: lamps.uLampN }, thrift ? skyU : {});
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nout vec3 vW;\n' + (o.vertHead ?? '')).replace('#include <beginnormal_vertex>', o.vertNormal ?? '#include <beginnormal_vertex>').replace('#include <begin_vertex>', (o.vertPos ?? 'vec3 transformed=position;') + '\n vW=(modelMatrix*vec4(transformed,1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nin vec3 vW;\n' + (thrift ? SKY_PARS : '') + ENV_FRAG + (o.fragHead ?? '')).replace('#include <lights_fragment_maps>', '#include <lights_fragment_maps>\n' + (thrift ? SKYSHINE : ''))
      .replace('#include <color_fragment>', 'float hCloud=cloudAt(vW);\n' + o.color).replace('#include <roughnessmap_fragment>', o.rough).replace('#include <metalnessmap_fragment>', o.metal ?? 'float metalnessFactor=0.;')
      .replace('#include <normal_fragment_maps>', o.normal ?? '').replace('#include <emissivemap_fragment>', o.emissive ?? '').replace('#include <lights_fragment_begin>', LIGHTS).replace('#include <aomap_fragment>', o.ao ?? '')
      .replace('#include <opaque_fragment>', (o.final ?? '') + '\n#include <opaque_fragment>');
  };
  m.customProgramCacheKey = () => 'world-' + key + thrift; return m;
}
