// Instanced, skinned characters. One ActorSet per model: one draw call however many are on the field.
import * as THREE from 'three';
import MATS from '../../art/kit/materials.json';
import { detailTexture } from './detail';
import type { ModelData } from './model';

export const shared = { uTime: { value: 0 }, uRim: { value: new THREE.Color(0.55, 0.62, 0.9) }, uKeyDir: { value: new THREE.Vector3(0.4, 0.8, 0.3) }, uLava: { value: new THREE.Vector4(0, 6.5, 0.55, 0) }, uAO: { value: 1 }, uDetail: { value: null as any } };
const M = MATS.list, nM = M.length;
const mA = M.map(m => new THREE.Vector4(m.rough, m.metal, m.em, m.layer)), mB = M.map(m => new THREE.Vector4(m.tile, m.det, m.wear, m.rim));

const VERT_HEAD = /* glsl */`
in vec4 aPos; in vec4 aNrm; in vec4 aCol; in vec4 aBone;
in vec4 iPos; in vec4 iRot; in vec4 iAnim; in vec4 iTint; in vec4 iFx;
uniform highp sampler2D uPose; uniform vec3 uMin; uniform float uExt;
mat4 poseMat(float b, float row){ ivec2 c=ivec2(int(b+.5)*3,int(row+.5)); vec4 r0=texelFetch(uPose,c,0),r1=texelFetch(uPose,c+ivec2(1,0),0),r2=texelFetch(uPose,c+ivec2(2,0),0); return mat4(r0.x,r1.x,r2.x,0.,r0.y,r1.y,r2.y,0.,r0.z,r1.z,r2.z,0.,r0.w,r1.w,r2.w,1.); }
mat4 skinMat(){ float w=aBone.z/255.; mat4 a=poseMat(aBone.x,iAnim.x); if(iAnim.z>0.001) a=a*(1.-iAnim.z)+poseMat(aBone.x,iAnim.y)*iAnim.z; if(w>0.004){ mat4 b=poseMat(aBone.y,iAnim.x); if(iAnim.z>0.001) b=b*(1.-iAnim.z)+poseMat(aBone.y,iAnim.y)*iAnim.z; a=a*(1.-w)+b*w; } return a; }
// iRot: yaw, pitch(tumble), roll, squash
mat3 instRot(){ float cy=cos(iRot.x),sy=sin(iRot.x),cx=cos(iRot.y),sx=sin(iRot.y),cz=cos(iRot.z),sz=sin(iRot.z); return mat3(cy,0.,-sy,0.,1.,0.,sy,0.,cy)*mat3(1.,0.,0.,0.,cx,sx,0.,-sx,cx)*mat3(cz,sz,0.,-sz,cz,0.,0.,0.,1.); }
`;
const TEAM_ID = M.findIndex(m => m.n === 'team');
const VERT_VARY = /* glsl */`#define TEAM_ID ${TEAM_ID}
out vec3 vBind; out vec3 vBindN; out vec4 vCol; out vec4 vMA; out vec4 vMB; out vec4 vTint; out vec4 vFx; out vec3 vWPos; out vec2 vAE; out vec2 vTeam;
uniform vec4 uMatA[${nM}]; uniform vec4 uMatB[${nM}];`;
const POS = /* glsl */`
vec3 bp=uMin+aPos.xyz*uExt; mat4 SK=skinMat(); mat3 IR=instRot(); vec3 lp=(SK*vec4(bp,1.)).xyz; lp.y*=iRot.w; lp.xz*=1./sqrt(max(iRot.w,.2));
vec3 transformed=IR*lp*iPos.w+iPos.xyz;`;

function patchVert(src: string, full: boolean) {
  src = src.replace('#include <common>', '#include <common>\n' + VERT_HEAD + (full ? VERT_VARY : 'out vec3 vBind; out vec4 vFx;'));
  if (full) src = src.replace('#include <beginnormal_vertex>', POS + ` vec3 bn=normalize(aNrm.xyz); vec3 objectNormal=normalize(IR*mat3(SK)*bn);
    int mi=int(aPos.w*65535.+.5); vBind=bp; vBindN=bn; vCol=aCol; vMA=uMatA[mi]; vMB=uMatB[mi]; vTint=iTint; vFx=iFx; vAE=vec2(aNrm.w,aBone.w/64.); vTeam=vec2(mi==TEAM_ID?1.:0.,iAnim.w); vWPos=transformed;`).replace('#include <begin_vertex>', '');
  else src = src.replace('#include <begin_vertex>', POS + ' vBind=bp; vFx=iFx;');
  return src;
}
const FRAG_HEAD = /* glsl */`
in vec3 vBind; in vec3 vBindN; in vec4 vCol; in vec4 vMA; in vec4 vMB; in vec4 vTint; in vec4 vFx; in vec3 vWPos; in vec2 vAE; in vec2 vTeam;
uniform highp sampler2DArray uDetail; uniform float uTime; uniform vec3 uRim; uniform float uHero; uniform vec3 uKeyDir; uniform vec4 uLava; uniform vec3 uTeam; uniform float uAO;
vec4 gDet; vec3 gDetN;
void detail(){ vec3 w=pow(abs(vBindN),vec3(4.)); w/=w.x+w.y+w.z+1e-5; vec3 p=vBind*vMB.x; float l=vMA.w; vec4 X=texture(uDetail,vec3(p.zy,l)),Y=texture(uDetail,vec3(p.xz,l)),Z=texture(uDetail,vec3(p.xy,l)); gDet=X*w.x+Y*w.y+Z*w.z; vec2 x=X.yz*2.-1.,y=Y.yz*2.-1.,z=Z.yz*2.-1.; gDetN=vec3(0.,x.y,x.x)*w.x+vec3(y.x,0.,y.y)*w.y+vec3(z.x,z.y,0.)*w.z; }
float hash(vec3 p){ p=fract(p*.3183099+.1); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float vn(vec3 x){ vec3 i=floor(x),f=fract(x); f=f*f*(3.-2.*f); return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z); }
`;
// iFx: x flash(white hit), y frost, z dissolve 0..1, w heat/burn
function patchFrag(src: string) {
  return src.replace('#include <common>', '#include <common>\n' + FRAG_HEAD)
    .replace('#include <color_fragment>', /* glsl */`
      float dis=vFx.z; if(dis>.001){ float n=vn(vBind*9.)*.65+vn(vBind*23.)*.35; if(n<dis*1.05-.02) discard; }
      detail(); float cur=(vCol.a*255.-128.)/127.; float ao=vAE.x; vec3 base=vCol.rgb*vCol.rgb; if(vTeam.x>.5) base=mix(vec3(.05,.16,.52),vec3(.5,.035,.05),vTeam.y)*(.35+1.3*dot(base,vec3(.4,.5,.1))); float metal=vMA.y; float dk=vMB.y;
      base*=mix(1.,.62+gDet.r*.76,dk); // painted grain
      float hi=smoothstep(.12,.62,cur+(gDet.a-.5)*.6*smoothstep(.04,.24,cur))*vMB.z, lo=smoothstep(.02,.6,-cur);
      base=mix(base,mix(base*1.75+.05,vec3(.86,.84,.8),metal*.7),hi*.62); base*=1.-lo*.42; base*=mix(vec3(.72,.74,.86),vec3(1.),smoothstep(.15,.85,ao)); // edges catch light, creases go cool and dark
      if(vTint.a>0.) base=mix(base,vTint.rgb*(dot(base,vec3(.35,.5,.15))*1.6+.06),vTint.a);
      if(vFx.y>0.){ float f=smoothstep(.2,.8,vn(vBind*6.)+vFx.y*.9-.45); base=mix(base,vec3(.55,.8,1.),f*.8*vFx.y); }
      diffuseColor.rgb=base;`)
    .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(vMA.x+(0.5-gDet.r)*.35*dk-hi*.12+lo*.15-vFx.y*.3,.06,1.);')
    .replace('#include <metalnessmap_fragment>', 'float metalnessFactor=metal*(1.-vFx.y*.6);')
    .replace('#include <normal_fragment_maps>', /* glsl */`{ vec3 up=abs(vBindN.y)<.95?vec3(0,1,0):vec3(1,0,0); vec3 bT=normalize(cross(up,vBindN)),bB=cross(vBindN,bT); vec3 q0=dFdx(-vViewPosition),q1=dFdy(-vViewPosition),b0=dFdx(vBind),b1=dFdy(vBind);
      float det=dot(b0,b0)*dot(b1,b1)-dot(b0,b1)*dot(b0,b1); vec3 g=gDetN*dk*.75; if(abs(det)>1e-14){ float a=(dot(g,b0)*dot(b1,b1)-dot(g,b1)*dot(b0,b1))/det, b=(dot(g,b1)*dot(b0,b0)-dot(g,b0)*dot(b0,b1))/det; vec3 d=q0*a+q1*b; float l=length(d); if(l>1.2) d*=1.2/l; vec3 nn=normal+d; if(dot(nn,nn)>1e-4) normal=normalize(nn); } }`)
    .replace('#include <emissivemap_fragment>', /* glsl */`{ float pulse=.82+.18*sin(uTime*2.6+vBind.y*3.+vWPos.x); vec3 ec=vCol.rgb*vCol.rgb; totalEmissiveRadiance+=ec*(vMA.z+vAE.y)*pulse; if(vFx.w>.01){ float hn=vn(vBind*vec3(7.,5.,7.)+vec3(0.,-uTime*1.6,0.)); totalEmissiveRadiance+=vec3(1.,.3,.05)*vFx.w*(.1+smoothstep(.42,.78,hn)*1.15+pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.)*.9); }
      if(dis>.001){ float n=vn(vBind*9.)*.65+vn(vBind*23.)*.35; totalEmissiveRadiance+=vec3(1.,.45,.12)*smoothstep(.09,.0,n-dis*1.05+.02)*5.*step(.02,dis); } }`)
    .replace('#include <aomap_fragment>', /* glsl */`float aoI=mix(1.,ao,uAO); reflectedLight.indirectDiffuse*=aoI*aoI*1.05; reflectedLight.indirectSpecular*=aoI*aoI*mix(1.,.75,metal); reflectedLight.directDiffuse*=mix(.45,1.,smoothstep(.05,.6,aoI)); reflectedLight.directSpecular*=smoothstep(.1,.6,aoI);
      { vec3 wn=inverseTransformDirection(normal,viewMatrix); vec3 V=normalize(vViewPosition); float fr=pow(1.-clamp(dot(normal,V),0.,1.),3.2); float up=.35+.65*clamp(wn.y*.5+.5,0.,1.); reflectedLight.indirectDiffuse+=uRim*fr*up*vMB.w*aoI*(diffuseColor.rgb*.8+.22)*(1.+uHero*1.2)+uHero*aoI*(diffuseColor.rgb*.42+.012)*(.35+.65*up);
        float lx=abs(vWPos.x-uLava.x); float lv=uLava.z*exp(-max(lx-uLava.y,0.)*.22)*(.35+.65*clamp(.5-wn.y*.6+wn.x*-sign(vWPos.x-uLava.x)*.5,0.,1.)); reflectedLight.indirectDiffuse+=diffuseColor.rgb*vec3(1.,.36,.1)*lv*aoI; }`)
    .replace('#include <opaque_fragment>', /* a hit lights the edges and lifts the colours; it never wipes the sculpt out */ '{ float hf=clamp(vFx.x,0.,1.), he=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),1.5); outgoingLight=mix(outgoingLight,outgoingLight*1.55+vec3(1.,.9,.72)*(.1+.95*he),hf*.9); } outgoingLight=min(max(vec3(0.),outgoingLight),vec3(30.));\n#include <opaque_fragment>');
}

export interface Inst { x: number; y: number; z: number; scale: number; yaw: number; pitch: number; roll: number; squash: number; rowA: number; rowB: number; mix: number; tint: [number, number, number, number]; flash: number; frost: number; dissolve: number; heat: number; team: number }
export const newInst = (): Inst => ({ x: 0, y: 0, z: 0, scale: 1, yaw: 0, pitch: 0, roll: 0, squash: 1, rowA: 0, rowB: 0, mix: 0, tint: [1, 1, 1, 0], flash: 0, frost: 0, dissolve: 0, heat: 0, team: 0 });

export class ActorSet {
  mesh: THREE.Mesh; geo: THREE.InstancedBufferGeometry; pose: THREE.DataTexture; data: Float32Array; count = 0; rows: number;
  private b: THREE.InstancedBufferAttribute[]; cap: number;
  hero = { value: 0 };
  static full = false; // sculpt detail (hero select) instead of battle detail
  constructor(public m: ModelData, rows: number, cap: number, o: { shadow?: boolean } = {}) {
    this.rows = rows; this.cap = cap; const nb = m.bones.length;
    this.data = new Float32Array(nb * 3 * 4 * rows); this.pose = new THREE.DataTexture(this.data, nb * 3, rows, THREE.RGBAFormat, THREE.FloatType); this.pose.needsUpdate = true;
    const g = this.geo = new THREE.InstancedBufferGeometry();
    g.setIndex(new THREE.BufferAttribute(ActorSet.full ? m.idx : m.lod ?? m.idx, 1)); g.setAttribute('aPos', new THREE.BufferAttribute(m.pos, 4, true)); g.setAttribute('aNrm', new THREE.BufferAttribute(m.nrm, 4, true)); g.setAttribute('normal', g.getAttribute('aNrm')); /* three falls back to flat shading without this name */ g.setAttribute('aCol', new THREE.BufferAttribute(m.col, 4, true)); g.setAttribute('aBone', new THREE.BufferAttribute(m.bone, 4, false));
    this.b = ['iPos', 'iRot', 'iAnim', 'iTint', 'iFx'].map(n => { const a = new THREE.InstancedBufferAttribute(new Float32Array(cap * 4), 4); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, a); return a; });
    shared.uDetail.value ??= detailTexture();
    const u = { uPose: { value: this.pose }, uMin: { value: new THREE.Vector3(...(m.min as [number, number, number])) }, uExt: { value: m.ext }, uMatA: { value: mA }, uMatB: { value: mB }, uTeam: { value: new THREE.Color(1, 1, 1) }, uDetail: shared.uDetail, uTime: shared.uTime, uRim: shared.uRim, uHero: this.hero, uKeyDir: shared.uKeyDir, uLava: shared.uLava, uAO: shared.uAO };
    const mat = new THREE.MeshStandardMaterial({ envMapIntensity: 1 });
    mat.onBeforeCompile = s => { Object.assign(s.uniforms, u); s.vertexShader = patchVert(s.vertexShader, true); s.fragmentShader = patchFrag(s.fragmentShader); }; mat.customProgramCacheKey = () => 'actor3';
    this.mesh = new THREE.Mesh(g, mat); this.mesh.frustumCulled = false; this.mesh.castShadow = o.shadow !== false; this.mesh.receiveShadow = true;
    const dm = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }); dm.onBeforeCompile = s => { Object.assign(s.uniforms, u); s.vertexShader = patchVert(s.vertexShader, false); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nin vec3 vBind; in vec4 vFx;'); }; dm.customProgramCacheKey = () => 'actorD2'; this.mesh.customDepthMaterial = dm;
    this.mesh.onBeforeRender = () => {}; g.instanceCount = 0;
  }
  begin() { this.count = 0; }
  add(i: Inst) {
    if (this.count >= this.cap) return; const o = this.count++ * 4, [p, r, a, t, f] = this.b.map(x => x.array as Float32Array);
    p[o] = i.x; p[o + 1] = i.y; p[o + 2] = i.z; p[o + 3] = i.scale; r[o] = i.yaw; r[o + 1] = i.pitch; r[o + 2] = i.roll; r[o + 3] = i.squash; a[o] = i.rowA; a[o + 1] = i.rowB; a[o + 2] = i.mix; a[o + 3] = i.team; t[o] = i.tint[0]; t[o + 1] = i.tint[1]; t[o + 2] = i.tint[2]; t[o + 3] = i.tint[3]; f[o] = i.flash; f[o + 1] = i.frost; f[o + 2] = i.dissolve; f[o + 3] = i.heat;
  }
  end() { this.geo.instanceCount = this.count; this.mesh.visible = this.count > 0; for (const x of this.b) { x.clearUpdateRanges(); x.addUpdateRange(0, this.count * 4); x.needsUpdate = true; } }
  dispose() { this.geo.dispose(); this.pose.dispose(); (this.mesh.material as THREE.Material).dispose(); }
}
