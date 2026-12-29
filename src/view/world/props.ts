// Everything solid that is not a character: merged into one mesh per region (static batching), one shader for all of it.
import * as THREE from 'three';
import MATS from '../../../art/kit/materials.json';
import type { ModelData } from '../model';
import { table } from '../actors';
import { env, grade, plain, SNOW, surface, type U } from './env';
import { TILE_M } from './tiles';

const M = MATS.list as any[], ID = Object.fromEntries(M.map((m, i) => [m.n, i]));
// the world reads some sculpt materials as building materials (names in art/models/env_kit.py)
const OVER: Record<string, any> = { scale: { rough: 0.86, metal: 0, layer: 7, tile: 0.9, det: 0.35, wear: 0.45, rim: 0, t: 0 }, bone: { rough: 0.9, metal: 0, layer: 7, tile: 0.8, det: 0.4, wear: 0.5, rim: 0, t: 1 }, horn: { rough: 0.72, metal: 0, layer: 7, tile: 1.2, det: 0.3, wear: 0.4, rim: 0, t: 2 }, wood: { rough: 0.82, metal: 0, layer: 6, tile: 1.2, det: 0.5, wear: 0.5, rim: 0, t: 3 }, fur: { rough: 0.95, metal: 0, layer: 3, tile: 0.8, det: 0.3, wear: 0, rim: 0, t: 4 }, skin: { rough: 0.9, metal: 0, layer: 7, tile: 0.7, det: 0.5, wear: 0.2, rim: 0, t: -1 }, hair: { rough: 0.9, metal: 0, layer: 6, tile: 0.9, det: 1, wear: 0.35, rim: 0, t: -1 }, stone: { t: 1.5, det: 0.6, wear: 0.7 } };
const R = M.map(m => ({ ...m, t: -1, ...(OVER[m.n] ?? {}) }));
const TABLES = table('uMatA', R.map(m => [m.rough, m.metal, m.em, m.layer])) + '\n' + table('uMatB', R.map(m => [m.tile, m.det, m.wear, m.t]));
export const uTeamCol = { value: [new THREE.Color(0.035, 0.115, 0.36), new THREE.Color(0.36, 0.022, 0.034)] };

const VERT_HEAD = /* glsl */`in vec4 aN; in vec4 aC; in vec4 aM; in vec4 aW;
${TABLES}
uniform vec4 uWind; uniform float uTime;
#ifdef PARTS
uniform vec4 uPos[PARTS]; uniform vec4 uRot[PARTS]; in float aPart; out vec4 vPart; uniform vec4 uPiv[PARTS]; out vec4 vPiv; out vec3 vO;
mat3 eul(vec3 r){ vec3 c=cos(r),s=sin(r); return mat3(c.y*c.z,s.x*s.y*c.z+c.x*s.z,-c.x*s.y*c.z+s.x*s.z, -c.y*s.z,-s.x*s.y*s.z+c.x*c.z,c.x*s.y*s.z+s.x*c.z, s.y,-s.x*c.y,c.x*c.y); }
#endif
out vec4 vC; out vec4 vA; out vec4 vB; out vec4 vM; out vec4 vX; out vec3 vN0;
// aW: moss, bend weight, phase, kind(0 rigid, 1 cloth, 2 leaf) + team*64 + biome*128
vec3 bend(vec3 p,float w,float ph,float k){ float t=uTime; vec2 d=uWind.xy; float g=.6+.4*sin(t*.7+p.x*.11+p.z*.07); if(k<1.5){ float a=t*3.1+ph*6.28-w*3.4; vec3 o=vec3(sin(a)*.16+sin(a*2.3+1.)*.05,cos(a*1.3)*.05,cos(a*.9)*.16)*w*g; o.xz+=d*w*w*.35*g; return p+o*uWind.z; } float a=t*1.7+ph*6.28+p.x*.5; return p+vec3(sin(a)+.4*sin(a*2.7),.25*sin(a*1.9),cos(a*.8))*.07*w*g*uWind.z+vec3(d.x,0.,d.y)*w*.09*g; }`;
const VERT_NORMAL = /* glsl */`int mi=int(aM.x+.5); vA=uMatA[mi]; vB=uMatB[mi]; vC=aC; vM=vec4(aM.x,aM.y/64.,aM.z/255.,aM.w/255.); float kn=mod(aW.w,64.); vX=vec4(aW.x/255.,mod(floor(aW.w/64.),2.),floor(aW.w/128.),aN.w); vec3 objectNormal=normalize(aN.xyz); vec3 P0=position;
#ifdef PARTS
int pi=int(aPart+.5); vPart=uRot[pi]; vPiv=uPiv[pi]; vO=position; mat3 PR=eul(uPos[pi].w>0.?uRot[pi].xyz:vec3(0.)); vec3 pv=vec3(uPiv[pi].x,uPiv[pi].y,uPiv[pi].z); P0=PR*(P0-pv)*abs(uPos[pi].w)+pv+uPos[pi].xyz; objectNormal=PR*objectNormal; vPart.w=uRot[pi].w;
#endif
vN0=objectNormal;`;
const FRAG_HEAD = /* glsl */`
#ifdef PARTS
#define SN .27 /* it holds even on the steep roofs of a keep */
#else
#define SN .44
#endif
in vec4 vC; in vec4 vA; in vec4 vB; in vec4 vM; in vec4 vX; in vec3 vN0; uniform highp sampler2DArray uDetail; uniform highp sampler2DArray uTiles; uniform vec3 uTeamCol[2]; uniform vec4 uGrow[2]; uniform vec3 uFireCol; uniform vec3 uAuxCol[2]; uniform vec4 uAuxI;
#ifdef PARTS
in vec4 vPart; in vec4 vPiv; in vec3 vO; uniform vec4 uHurt; uniform vec3 uPartCol;
#endif
const vec2 TM[6]=vec2[6](${TILE_M.map(t => `vec2(${(1 / t[0]).toFixed(5)},${(1 / t[1]).toFixed(5)})`).join(',')});
vec3 gN; vec3 gG; float gH; float gV; float cur;
#ifdef THRIFT
vec4 T3(sampler2DArray s,vec3 p,vec3 w,float l,vec2 k,out vec3 g){ vec3 a=dFdx(p),b=dFdy(p); vec4 t; if(w.y>=w.x&&w.y>=w.z){ t=textureGrad(s,vec3(p.xz*k,l),a.xz*k,b.xz*k); vec2 q=t.yz*2.-1.; g=vec3(q.x,0.,q.y); } else if(w.x>w.z){ t=textureGrad(s,vec3(p.zy*k,l),a.zy*k,b.zy*k); vec2 q=t.yz*2.-1.; g=vec3(0.,q.y,q.x); } else { t=textureGrad(s,vec3(p.xy*k,l),a.xy*k,b.xy*k); vec2 q=t.yz*2.-1.; g=vec3(q,0.); } return t; }
#else
vec4 T3(sampler2DArray s,vec3 p,vec3 w,float l,vec2 k,out vec3 g){ vec4 X=texture(s,vec3(p.zy*k,l)),Y=texture(s,vec3(p.xz*k,l)),Z=texture(s,vec3(p.xy*k,l)); vec2 x=X.yz*2.-1.,y=Y.yz*2.-1.,z=Z.yz*2.-1.; g=vec3(0.,x.y,x.x)*w.x+vec3(y.x,0.,y.y)*w.y+vec3(z.x,z.y,0.)*w.z; return X*w.x+Y*w.y+Z*w.z; }
#endif`;
const COLOR = /* glsl */`
vec3 Q=vW;
#ifdef PARTS
Q=vO;
#endif
gN=normalize(vN0); vec3 bw=pow(abs(gN),vec3(5.)); bw/=bw.x+bw.y+bw.z+1e-5; cur=(vC.a*255.-128.)/127.; float ao=vX.w; vec3 base=vC.rgb*vC.rgb; float mt=vA.y,wear=vB.z,tl=vB.w;
vec3 g0; vec4 D=T3(uDetail,Q*vB.x,bw,vA.w,vec2(1.),g0); gG=g0*vB.y*.7; base*=mix(1.,.62+D.r*.76,vB.y);
gH=.5; gV=.5; float grime=0.;
if(tl>-.5){ vec4 t; vec3 g;
  if(tl>.9&&tl<1.9){ float f=tl>1.2?.45:1.; t=T3(uTiles,Q*(tl>1.2?1.7:1.),bw,1.,TM[1],g); gG+=g*(tl>1.2?.55:1.15); base*=mix(1.,.55+t.r*.9,f); }
  else { int L=int(tl+.5); vec2 uv,du,dv; vec3 Ta,Ba; bool cyl=false;
#ifdef PARTS
    cyl=vPiv.w>.05&&abs(gN.y)<(L==2?.96:.8);
    if(cyl){ vec2 r=Q.xz-vPiv.xz; float R=vPiv.w,q2=max(dot(r,r),1e-4); uv=vec2(atan(r.x,r.y)*R,Q.y); vec3 px=dFdx(Q),py=dFdy(Q); du=vec2((r.y*px.x-r.x*px.z)/q2*R,px.y); dv=vec2((r.y*py.x-r.x*py.z)/q2*R,py.y); vec2 rn=normalize(r); Ta=vec3(rn.y,0.,-rn.x); Ba=vec3(0,1,0); if(L==2){ float sl=max(length(gN.xz),.2); uv.y/=sl; du.y/=sl; dv.y/=sl; } }
#endif
    if(!cyl){ vec3 a=abs(gN); if(L==2||L==3){ if(a.x>a.z){ uv=Q.zy; Ta=vec3(0,0,1); } else { uv=Q.xy; Ta=vec3(1,0,0); } Ba=vec3(0,1,0); if(L==2){ uv.y/=max(length(gN.xz),.25); } if(L==3&&a.y>.7){ uv=Q.xz; Ta=vec3(1,0,0); Ba=vec3(0,0,1); } } else if(a.y>max(a.x,a.z)*1.15){ uv=Q.xz; Ta=vec3(1,0,0); Ba=vec3(0,0,1); } else if(a.x>a.z){ uv=Q.zy; Ta=vec3(0,0,1); Ba=vec3(0,1,0); } else { uv=Q.xy; Ta=vec3(1,0,0); Ba=vec3(0,1,0); } du=dFdx(uv); dv=dFdy(uv); float mx=max(length(du),length(dv)); if(mx>.5){ du*=.0; dv*=.0; du.x=.05; dv.y=.05; } }
    vec2 k=TM[L];
#ifdef PARTS
    if(cyl){ float n=max(1.,floor(vPiv.w*6.28318*k.x+.5)); k.x=n/(vPiv.w*6.28318); }
#endif
    t=textureGrad(uTiles,vec3(uv*k,float(L)),du*k,dv*k); vec2 q=t.yz*2.-1.; gG+=(Ta*q.x+Ba*q.y)*(L==2?1.25:1.); float jo=smoothstep(.18,.42,t.r); base*=L==4?(.45+t.r*1.1):L==2?mix(.40,1.22,smoothstep(.42,.84,t.r))*(.82+.4*t.a):mix(.42,.86+.3*t.a,jo)*(.8+.35*t.r); grime=(1.-jo)*step(tl,.5); }
  gH=t.r; gV=t.a; }
float hi=smoothstep(.10,.55,cur+(D.a-.5)*.5*smoothstep(.03,.2,cur))*wear,lo=smoothstep(.02,.6,-cur); base=mix(base,mix(base*1.65+.02,vec3(.8,.78,.74),mt*.6),hi*.6); base*=1.-lo*.4; base*=mix(vec3(.62,.64,.78),vec3(1.),smoothstep(.1,.85,ao));
bool team=abs(vM.x-${ID.team}.)<.5; if(team) base=uTeamCol[int(vX.y+.5)]*(.35+1.3*dot(vC.rgb*vC.rgb,vec3(.4,.5,.1)))*(.75+.5*D.r);
float n1=texture2D(uNoise,vW.xz*.045+vW.y*.03).r,n2=texture2D(uNoise,vW.xz*.21+vW.y*.11).g; int bio=int(vX.z+.5);
float cover=0.; if(vX.x>.01){ cover=smoothstep(.42,.72,gN.y*.9+(n2-.5)*.75+(gH-.5)*.35-(1.-vX.x)*.8)+grime*.45*vX.x*smoothstep(.35,.7,n1); cover=clamp(cover,0.,1.)*(1.-mt); vec3 g; vec4 tf=T3(uTiles,vW,bw,4.,TM[4],g); vec4 G=uGrow[bio]; vec3 gc=mix(G.rgb*.42,G.rgb*1.7,tf.r*.8+(n1-.35)*.5)*(.8+.4*n2); base=mix(base,gc,cover*.94); gG=mix(gG,g*.9,cover); }
if(uSnow>.01){ float s=uSnow*smoothstep(SN,SN+.28,gN.y*.94+(n2-.5)*.6+(gH-.5)*.22)*(1.-smoothstep(3.,9.,-vW.y))*(1.-clamp(vM.z*1.6,0.,.85)); base=mix(base,${SNOW}*(.86+.3*D.r),s); gG*=1.-.8*s; cover=max(cover,s); }
base*=1.-.24*uWet; base*=.78+.44*n1; if(vW.y<0.){ base*=mix(1.,.55,clamp(-vW.y*.10,0.,1.)); }
`;
const EMIS = /* glsl */`{ float pulse=.85+.15*sin(uTime*2.3+vW.x*1.7+vW.z); vec3 ec=vC.rgb*vC.rgb; totalEmissiveRadiance+=ec*(vA.z+vM.y)*pulse;
#ifdef PARTS
 totalEmissiveRadiance+=uPartCol*max(vPart.w,0.)*(.75*base+.05); float hz=uHurt.x; if(hz>.001&&mt<.5){ vec2 q=abs(gN.x)>abs(gN.z)?vO.zy:vO.xy; float w1=texture2D(uNoise,q*.09+.2).r,w2=texture2D(uNoise,q*.21).b; float cr=smoothstep(.035,.0,abs(texture2D(uNoise,q*.16+w2*.05).r-.5))*smoothstep(1.02-hz*.75,1.15-hz*.75,w1+.42); diffuseColor.rgb*=1.-.85*cr; float so=smoothstep(.95-hz*.55,1.25-hz*.55,w1+.45); diffuseColor.rgb*=mix(1.,.38,so*hz); totalEmissiveRadiance+=vec3(1.,.28,.05)*cr*smoothstep(.62,1.,hz)*1.6*(.6+.4*sin(uTime*3.+q.x)); }
#endif
}`;
const AO = /* glsl */`{ float a=ao*mix(1.,.7+.5*gH,.5); 
#ifdef PARTS
 a=mix(a,1.,.35);
#endif
 reflectedLight.indirectDiffuse*=a*a*1.05; reflectedLight.indirectSpecular*=a*a; reflectedLight.directDiffuse*=mix(.4,1.,smoothstep(.05,.55,ao)); reflectedLight.directSpecular*=smoothstep(.1,.6,ao);
 vec3 bs=diffuseColor.rgb; vec3 wn=inverseTransformDirection(normal,viewMatrix); reflectedLight.indirectDiffuse+=bs*uFireCol*vM.z*1.35*uFlick.x*uTorch+bs*(vX.z>.5?uAuxCol[1]*uAuxI.y:uAuxCol[0]*uAuxI.x)*vM.w*2.3;
 float inch=1.-smoothstep(9.2,12.5,abs(vW.x)); float dz=vW.y+15.5; float up=exp(-max(dz,0.)*.155)*mix(1.,.45,smoothstep(-4.,.5,vW.y))*(.45+.55*clamp(.6-wn.y*.55-wn.x*sign(vW.x)*.55,0.,1.)); float fl=.75+.5*texture2D(uNoise,vec2(vW.z*.03+uTime*.012,uTime*.05)).r; reflectedLight.indirectDiffuse+=bs*uLavaCol*inch*up*fl*5.6*uLavaI*(.35+.65*ao); totalEmissiveRadiance+=uLavaCol*inch*exp(-max(dz,0.)*.6)*.3*uLavaI*fl;
 float fr=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.); reflectedLight.indirectDiffuse+=uRim*fr*(.35+.65*clamp(wn.y*.5+.5,0.,1.))*bs*.55*ao; }`;

const uni: U = { uDetail: env.uDetail, uTiles: env.uTiles, uTeamCol, uWind: { value: new THREE.Vector4(0.6, -0.35, 1, 0) }, uGrow: { value: [new THREE.Vector4(0.052, 0.068, 0.020, 1), new THREE.Vector4(0.050, 0.032, 0.046, 1)] }, uFireCol: { value: new THREE.Color(1, 0.45, 0.14) }, uAuxCol: { value: [new THREE.Color(1, 0.12, 0.06), new THREE.Color(0.1, 0.3, 1)] }, uAuxI: { value: new THREE.Vector4(1, 1, 0, 0) } };
export const propUniforms = uni;
/** the same shapes for the light picture: everything above, worked out once per corner. The numbers behind tl are what the missing tile paintings do to the colour on average */
const PLAIN_V = VERT_HEAD.replace('out vec4 vC; out vec4 vA; out vec4 vB; out vec4 vM; out vec4 vX; out vec3 vN0;', 'vec4 vC,vA,vB,vM,vX; vec3 vN0;').replace('out vec4 vPart; uniform vec4 uPiv[PARTS]; out vec4 vPiv; out vec3 vO;', 'vec4 vPart; uniform vec4 uPiv[PARTS]; vec4 vPiv; vec3 vO; uniform vec4 uHurt; uniform vec3 uPartCol;').replace('uniform float uTime;', '') + /* glsl */`
uniform vec3 uTeamCol[2]; uniform vec4 uGrow[2]; uniform vec3 uFireCol; uniform vec3 uAuxCol[2]; uniform vec4 uAuxI; varying vec3 vL; varying vec3 vQ;
#ifdef PARTS
out vec3 vS;
#endif
void main(){ ${VERT_NORMAL} vec3 w=aW.y>0.?bend(P0,aW.y/255.,aW.z/255.,kn):P0,N=normalize(objectNormal); gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);
  float cur=(vC.a*255.-128.)/127.,ao=vX.w,mt=vA.y,wear=vB.z,tl=vB.w; vec3 raw=vC.rgb*vC.rgb,base=raw; base*=tl<-.5?1.:tl<.5?.66:tl<1.9?1.:tl<2.5?.94:tl<3.5?.72:.98;
  float hi=smoothstep(.10,.55,cur)*wear,lo=smoothstep(.02,.6,-cur); base=mix(base,mix(base*1.65+.02,vec3(.8,.78,.74),mt*.6),hi*.6); base*=1.-lo*.4; base*=mix(vec3(.62,.64,.78),vec3(1.),smoothstep(.1,.85,ao)); if(abs(vM.x-${ID.team}.)<.5) base=uTeamCol[int(vX.y+.5)]*(.35+1.3*dot(raw,vec3(.4,.5,.1)));
  if(vX.x>.01){ float n=fract(sin(dot(floor(w.xz*1.7),vec2(12.9898,78.233)))*43758.5453),cover=smoothstep(.42,.72,N.y*.9+(n-.5)*.45-(1.-vX.x)*.8)*(1.-mt); base=mix(base,uGrow[int(vX.z+.5)].rgb*(.85+.4*n),cover*.94); } if(uSnow>.01) base=mix(base,${SNOW}*.9,uSnow*smoothstep(.45,.8,N.y)*(1.-smoothstep(3.,9.,-w.y))*(1.-clamp(vM.z*1.6,0.,.85))); base*=1.-.2*uWet; if(w.y<0.) base*=mix(1.,.55,clamp(-w.y*.10,0.,1.));
  vec3 c=base*(dayAt(N,ao,.84)+lampAt(w,N)*mix(.4,1.,ao))+base*uFireCol*vM.z*1.35*uFlick.x*uTorch+base*(vX.z>.5?uAuxCol[1]*uAuxI.y:uAuxCol[0]*uAuxI.x)*vM.w*2.3;
  float inch=1.-smoothstep(9.2,12.5,abs(w.x)); if(inch>0.){ float dz=max(w.y+15.5,0.),up=exp(-dz*.155)*mix(1.,.45,smoothstep(-4.,.5,w.y))*(.45+.55*clamp(.6-N.y*.55-N.x*sign(w.x)*.55,0.,1.)); c+=base*uLavaCol*inch*up*5.6*uLavaI*(.35+.65*ao)+uLavaCol*inch*exp(-dz*.6)*.3*uLavaI; }
  c+=raw*(vA.z+vM.y)*(.85+.15*sin(uTime*2.3+w.x*1.7+w.z));
#ifdef PARTS
  vS=vO; c+=uPartCol*max(vPart.w,0.)*(.75*base+.05);
#endif
  vL=deep(c,w); vQ=vec3((w.xz+w.y*N.xz)*.23,mix(.84,.26,smoothstep(.5,5.,-w.y))); /* on the great walls of the gorge the grain would run into streaks */ }`;
const PLAIN_F = /* glsl */`varying vec3 vL; varying vec3 vQ; uniform sampler2D uNoise;
#ifdef PARTS
in vec3 vS; uniform vec4 uHurt; uniform float uTime;
#endif
void main(){ vec3 c=vL*(1.+vQ.z*(texture2D(uNoise,vQ.xy).g-.5)); /* one grain for everything that is stone, bark or earth */
#ifdef PARTS /* a keep under attack: soot, and cracks that glow when little is left of it. The same as in the full picture (FRAG_HEAD, uHurt) */
  float hz=uHurt.x; if(hz>.001){ vec3 g=cross(dFdx(vS),dFdy(vS)); vec2 q=abs(g.x)>abs(g.z)?vS.zy:vS.xy; float w1=textureLod(uNoise,q*.09+.2,0.).r,w2=textureLod(uNoise,q*.21,0.).b,cr=smoothstep(.035,.0,abs(textureLod(uNoise,q*.16+w2*.05,0.).r-.5))*smoothstep(1.02-hz*.75,1.15-hz*.75,w1+.42); c*=1.-.85*cr; c*=mix(1.,.38,smoothstep(.95-hz*.55,1.25-hz*.55,w1+.45)*hz); c+=vec3(1.,.28,.05)*cr*smoothstep(.62,1.,hz)*1.6*(.6+.4*sin(uTime*3.+q.x)); }
#endif
  gl_FragColor=vec4(c,1.); }`;
/** the world's solid material; parts > 0 adds per-part motion (keeps) */
export function propMaterial(parts = 0, extra: U = {}): THREE.Material {
  if (!grade.q) return plain('prop' + parts, { ...uni, ...extra }, PLAIN_V, PLAIN_F, { defines: parts ? { PARTS: parts } : {} });
  return surface('prop' + parts, { ...uni, ...extra }, { defs: parts ? { PARTS: parts } : {}, vertHead: VERT_HEAD, vertNormal: VERT_NORMAL, vertPos: 'vec3 transformed=aW.y>0.?bend(P0,aW.y/255.,aW.z/255.,kn):P0;', fragHead: FRAG_HEAD, color: COLOR + 'diffuseColor.rgb=base;', emissive: EMIS, ao: AO, metal: 'float metalnessFactor=mt*(1.-cover);',
    rough: 'float roughnessFactor=clamp(mix(vA.x+(.5-D.r)*.3*vB.y-hi*.12+lo*.1,.95,cover)*(1.-.34*uWet),.08,1.);', normal: '{ vec3 n=normalize(gN+(gG-gN*dot(gG,gN))*1.0); normal=normalize((viewMatrix*vec4(n,0.)).xyz); }', final: 'outgoingLight=deep(outgoingLight,vW);' });
}
export function propDepth(parts = 0, extra: U = {}) {
  const m = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }); if (parts) m.defines = { ...m.defines, PARTS: parts };
  m.onBeforeCompile = s => { Object.assign(s.uniforms, uni, extra, { uTime: env.uTime }); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + VERT_HEAD).replace('#include <begin_vertex>', VERT_NORMAL + '\nvec3 transformed=aW.y>0.?bend(P0,aW.y/255.,aW.z/255.,kn):P0;'); };
  m.customProgramCacheKey = () => 'propD' + parts; return m;
}

export interface Fire { x: number; y: number; z: number; r: number; k: number; ch?: 0 | 1 } // ch 1 = portal / fountain light
export interface Place { m: string; x: number; y?: number; z: number; yaw?: number; pitch?: number; roll?: number; s?: number | [number, number, number]; tint?: [number, number, number]; team?: 0 | 1; bio?: 0 | 1; moss?: number }

/** a model's lighter version with only the corners it needs, made once */
interface Cut { idx: ArrayLike<number>; from: ArrayLike<number> | null; nv: number } const cuts = new Map<string, Cut>();
function cutOf(m: ModelData, level: number): Cut {
  const l = level && m.lods?.length ? m.lods[Math.min(level, m.lods.length) - 1] : null; if (!l) return { idx: m.idx, from: null, nv: m.nv }; const key = m.name + level; let c = cuts.get(key); if (c) return c;
  const to = new Int32Array(m.nv).fill(-1), from: number[] = [], idx = new Uint16Array(l.length); for (let i = 0; i < l.length; i++) { const v = l[i]; if (to[v] < 0) { to[v] = from.length; from.push(v); } idx[i] = to[v]; } cuts.set(key, (c = { idx, from, nv: from.length })); return c;
}
export class Batch {
  private list: [ModelData, Place, Cut][] = []; nv = 0; nt = 0;
  /** level 0 = as sculpted, 1 and 2 = lighter */
  constructor(public model: (n: string) => ModelData, public fires: Fire[], private level = 0) {}
  add(p: Place) { const m = this.model(p.m), c = cutOf(m, p.m === 'env_fountain' ? Math.min(1, this.level) : this.level); /* everyone stands next to the fountain */ this.list.push([m, p, c]); this.nv += c.nv; this.nt += c.idx.length / 3; return this; }
  get empty() { return !this.list.length; }
  build(name: string, o: { parts?: boolean } = {}) {
    const { nv, nt } = this, P = new Float32Array(nv * 3), N = new Int8Array(nv * 4), C = new Uint8Array(nv * 4), A = new Uint8Array(nv * 4), W = new Uint8Array(nv * 4), I = nv > 65535 ? new Uint32Array(nt * 3) : new Uint16Array(nt * 3), K = o.parts ? new Uint8Array(nv) : null;
    const mat = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), pos = new THREE.Vector3(), scl = new THREE.Vector3(); let v = 0, t = 0;
    for (const [m, p, cut] of this.list) {
      e.set(p.pitch ?? 0, p.yaw ?? 0, p.roll ?? 0, 'YXZ'); q.setFromEuler(e); const s = p.s ?? 1; if (typeof s === 'number') scl.set(s, s, s); else scl.set(s[0], s[1], s[2]); pos.set(p.x, p.y ?? 0, p.z); mat.compose(pos, q, scl); const E = mat.elements, flip = scl.x * scl.y * scl.z < 0;
      const ix = 1 / scl.x, iy = 1 / scl.y, iz = 1 / scl.z, tn = p.tint, g = (p.team ?? p.bio ?? 0) * 64 + (p.bio ?? 0) * 128, moss = Math.round((p.moss ?? 0) * 255), ph = (Math.abs(p.x * 13.7 + p.z * 7.3) % 1) * 255, rad = m.ext * Math.max(Math.abs(scl.x), Math.abs(scl.y), Math.abs(scl.z)) * 1.2;
      const near = this.fires.filter(f => Math.hypot(f.x - p.x, f.y - (p.y ?? 0), f.z - p.z) < f.r + rad), kind = m.bones.map(b => (/^(cloth|flag)/.test(b.name) ? 1 : /^(leaf|sway)/.test(b.name) ? 2 : 0)), v0 = v, ml = m.ext / 65535;
      for (let i = 0; i < cut.nv; i++, v++) {
        const j = (cut.from ? cut.from[i] : i) * 4, lx = m.pos[j] * ml + m.min[0], ly = m.pos[j + 1] * ml + m.min[1], lz = m.pos[j + 2] * ml + m.min[2], x = E[0] * lx + E[4] * ly + E[8] * lz + E[12], y = E[1] * lx + E[5] * ly + E[9] * lz + E[13], z = E[2] * lx + E[6] * ly + E[10] * lz + E[14];
        const a = m.nrm[j] * ix * ix, b = m.nrm[j + 1] * iy * iy, c = m.nrm[j + 2] * iz * iz; let nx = E[0] * a + E[4] * b + E[8] * c, ny = E[1] * a + E[5] * b + E[9] * c, nz = E[2] * a + E[6] * b + E[10] * c; const l = 1 / (Math.hypot(nx, ny, nz) || 1); nx *= l; ny *= l; nz *= l;
        P[v * 3] = x; P[v * 3 + 1] = y; P[v * 3 + 2] = z; const o4 = v * 4; N[o4] = nx * 127; N[o4 + 1] = ny * 127; N[o4 + 2] = nz * 127; N[o4 + 3] = m.nrm[j + 3];
        for (let k = 0; k < 3; k++) C[o4 + k] = tn ? Math.min(255, m.col[j + k] * tn[k]) : m.col[j + k]; C[o4 + 3] = m.col[j + 3]; A[o4] = m.pos[j + 3]; A[o4 + 1] = m.bone[j + 3];
        let f0 = 0, f1 = 0; for (const f of near) { const dx = f.x - x, dy = f.y - y, dz = f.z - z, d2 = dx * dx + dy * dy + dz * dz, r2 = f.r * f.r; if (d2 >= r2) continue; const u = 1 - d2 / r2, d = Math.sqrt(d2) + 1e-3, w = f.k * u * u * 1.5 / (1 + d2 * 0.55) * Math.max(0, (dx * nx + dy * ny + dz * nz) / d * 0.75 + 0.25); if (f.ch) f1 += w; else f0 += w; } A[o4 + 2] = Math.min(255, f0 * 255); A[o4 + 3] = Math.min(255, f1 * 255);
        const bi = m.bone[j], kd = kind[bi]; let w = 0; if (kd) { const bp = m.bones[bi].pos, L = (m.info?.bend ?? 1.6); w = kd === 1 ? Math.min(1, Math.hypot(lx - bp[0], ly - bp[1], lz - bp[2]) / L) : Math.min(1, Math.max(0, ly - bp[1]) / L); } W[o4] = moss; W[o4 + 1] = w * 255; W[o4 + 2] = ph; W[o4 + 3] = kd + g; if (K) K[v] = bi;
      }
      const ix3 = cut.idx; for (let i = 0; i < ix3.length; i += 3) { I[t++] = ix3[i] + v0; I[t++] = ix3[i + (flip ? 2 : 1)] + v0; I[t++] = ix3[i + (flip ? 1 : 2)] + v0; }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('aN', new THREE.BufferAttribute(N, 4, true)); g.setAttribute('normal', g.getAttribute('aN')); g.setAttribute('aC', new THREE.BufferAttribute(C, 4, true)); g.setAttribute('aM', new THREE.BufferAttribute(A, 4, false)); g.setAttribute('aW', new THREE.BufferAttribute(W, 4, false)); if (K) g.setAttribute('aPart', new THREE.BufferAttribute(K, 1, false)); g.setIndex(new THREE.BufferAttribute(I, 1)); g.computeBoundingSphere();
    this.list = []; const mesh = new THREE.Mesh(g); mesh.name = name; mesh.castShadow = mesh.receiveShadow = true; mesh.matrixAutoUpdate = false; return mesh;
  }
}
