// The effects toolbox. Everything is metres and seconds in WORLD space (+Y up). Colours are '#rrggbb' or 0xrrggbb; `hdr` > 1 makes them bloom.
// Every effect returns a handle: {pos?, set(...), kill(fadeSeconds)}. See src/vfx/README.md.
import * as THREE from 'three';
import { lamps, type Lamp } from '../view/lamps';
import { drawnBySoftware } from '../view/soft';
import { atlas, ATLAS_N, SPR_ID } from './sprites';

export type V3 = [number, number, number];
export type Col = string | number;
const cc = new Map<Col, V3>(), tc = new THREE.Color();
export const rgb = (c: Col): V3 => { let v = cc.get(c); if (!v) { tc.set(c as any); v = [tc.r, tc.g, tc.b]; cc.set(c, v); } return v; };
const rnd = (a: number, b: number) => a + Math.random() * (b - a), R2 = (v: number | [number, number] | undefined, d: number): number => v === undefined ? d : typeof v === 'number' ? v : rnd(v[0], v[1]);
/** effect brightness: authored hdr is compressed so stacked glows keep their colour instead of turning white */
const HD = (h: number) => (h > 1 ? 1 + (h - 1) * 0.5 : h);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));

export interface Burst {
  at: V3; n?: number; sprite?: string | string[]; color?: Col; color2?: Col; hdr?: number; a?: number; add?: number;      // color2 = colour at end of life, add 1 = glow, 0 = solid
  r?: number; ring?: boolean; box?: V3;                                                                              // spawn area: disc radius r (ring: on its rim) or box half-size
  dir?: V3; cone?: number; vel?: number | [number, number]; up?: number | [number, number]; radial?: number | [number, number]; swirl?: number | [number, number]; // m/s
  life?: number | [number, number]; size?: number | [number, number]; end?: number; rot?: number | [number, number]; spin?: number | [number, number]; aspect?: number;
  grav?: number; drag?: number; stretch?: number; turb?: number; delay?: number | [number, number]; fadeIn?: number; bounce?: boolean; toward?: () => V3 | null; pull?: number; front?: number; // front = how far it is drawn in front of where it is (metres): a flash on a body must not hide inside it
}
export interface Handle { alive: boolean; kill(fade?: number): void }

/** everything about an instance in one buffer: a single parcel to the card per picture instead of one for every property. v[i] = the i-th property; the next instance lies `step` further on */
class Feed {
  step: number; v: Float32Array[]; private ib: THREE.InstancedInterleavedBuffer;
  constructor(g: THREE.InstancedBufferGeometry, names: string[], cap: number) { const w = this.step = names.length * 4, a = new Float32Array(cap * w); this.ib = new THREE.InstancedInterleavedBuffer(a, w, 1); this.ib.setUsage(THREE.DynamicDrawUsage); names.forEach((k, i) => g.setAttribute(k, new THREE.InterleavedBufferAttribute(this.ib, 4, i * 4))); this.v = names.map((_, i) => a.subarray(i * 4)); }
  send(n: number) { const b = this.ib; b.clearUpdateRanges(); if (!n) return; b.addUpdateRange(0, n * this.step); b.needsUpdate = true; }
}
// ------------------------------------------------------------------ particles
const PF = 32, PMAX = 7000;
/** fire is never pastel: pale colours are pushed to their hue, so big flames stay flame-coloured */
const FIRE = (c: V3): V3 => { const m = Math.max(c[0], c[1], c[2], 1e-4); return [m * (c[0] / m) ** 1.8, m * (c[1] / m) ** 1.8, m * (c[2] / m) ** 1.8]; };
class Particles {
  d = new Float32Array(PF * PMAX); n = 0; mesh: THREE.Mesh; geo: THREE.InstancedBufferGeometry; b: Feed; scale = 1; tw: (((() => V3 | null) | null))[] = new Array(PMAX).fill(null);
  constructor() {
    const g = this.geo = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-.5, -.5, 0, .5, -.5, 0, .5, .5, 0, -.5, .5, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    this.b = new Feed(g, ['iA', 'iB', 'iC', 'iD'], PMAX);
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { t: { value: atlas() } }, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, side: THREE.DoubleSide,
      vertexShader: `attribute vec4 iA,iB,iC,iD; varying vec2 vU; varying vec4 vC; varying float vAdd; void main(){ vec4 c=viewMatrix*vec4(iA.xyz,1.); vec2 q=position.xy; float add=fract(iC.y*.5)*2.; float sp=floor(iC.y*.5);
        if(dot(iD.xyz,iD.xyz)>1e-7){ vec3 v=(viewMatrix*vec4(iD.xyz,0.)).xyz; float L=length(v.xy); vec2 d=L>1e-4?v.xy/L:vec2(0.,1.),n=vec2(d.y,-d.x); c.xy+=n*q.x*iA.w*iC.z+d*q.y*(iA.w+L); } else { float s=sin(iC.x),k=cos(iC.x); vec2 p=vec2(q.x*iC.z,q.y)*iA.w; c.xy+=vec2(p.x*k-p.y*s,p.x*s+p.y*k); }
        c.z+=iD.w; vU=(vec2(mod(sp,${ATLAS_N}.),floor(sp/${ATLAS_N}.))+q+.5)/${ATLAS_N}.; vC=iB; vAdd=add; gl_Position=projectionMatrix*c; }`,
      fragmentShader: `uniform sampler2D t; varying vec2 vU; varying vec4 vC; varying float vAdd; void main(){ vec2 s=texture2D(t,vU).rg; float a=s.r*vC.a; if(a<.003) discard; vec3 c=mix(vC.rgb,vC.rgb*.55+vec3(max(vC.r,max(vC.g,vC.b)))*.6,s.g*.75*vAdd); gl_FragColor=vec4(c*a,a*(1.-vAdd)); }` }));
    this.mesh.frustumCulled = false; this.mesh.renderOrder = 20;
  }
  burst(o: Burst) {
    let n = o.n ?? 8; if (n > 2) n = Math.max(2, n * this.scale); /* one or two are the heart of an effect: never leave those out */ n = Math.floor(n) + (Math.random() < n % 1 ? 1 : 0); const c0 = rgb(o.color ?? '#ffffff'), c1 = rgb(o.color2 ?? o.color ?? '#ffffff'), h = HD(o.hdr ?? (o.add === 0 ? 1 : 2.2)), D = this.d, f0 = FIRE(c0), f1 = FIRE(c1);
    for (let i = 0; i < n; i++) {
      if (this.n >= PMAX) return; const k = this.n++, p = k * PF, a = Math.random() * Math.PI * 2, rr = (o.r ?? 0) * (o.ring ? 1 : Math.sqrt(Math.random())), sx = Math.sin(a), cz = Math.cos(a); this.tw[k] = o.toward ?? null;
      D[p] = o.at[0] + (o.box ? rnd(-o.box[0], o.box[0]) : sx * rr); D[p + 1] = o.at[1] + (o.box ? rnd(-o.box[1], o.box[1]) : 0); D[p + 2] = o.at[2] + (o.box ? rnd(-o.box[2], o.box[2]) : cz * rr);
      let vx = 0, vy = R2(o.up, 0), vz = 0; const v = R2(o.vel, 0);
      if (v) { if (o.dir) { const cn = (o.cone ?? 20) * Math.PI / 180; let x = o.dir[0], y = o.dir[1], z = o.dir[2]; const l = Math.hypot(x, y, z) || 1; x /= l; y /= l; z /= l; x += rnd(-1, 1) * Math.tan(cn / 2); y += rnd(-1, 1) * Math.tan(cn / 2); z += rnd(-1, 1) * Math.tan(cn / 2); const m = v / (Math.hypot(x, y, z) || 1); vx += x * m; vy += y * m; vz += z * m; } else { const u = rnd(-1, 1), q = Math.sqrt(1 - u * u), b = Math.random() * 6.283; vx += Math.cos(b) * q * v; vy += u * v; vz += Math.sin(b) * q * v; } }
      const ra = R2(o.radial, 0), sw = R2(o.swirl, 0); vx += sx * ra + cz * sw; vz += cz * ra - sx * sw; D[p + 3] = vx; D[p + 4] = vy; D[p + 5] = vz;
      D[p + 6] = R2(o.life, 0.6); D[p + 7] = -R2(o.delay, 0); const s = R2(o.size, 0.3); D[p + 8] = s; D[p + 9] = s * (o.end ?? 0.2); D[p + 10] = R2(o.rot, rnd(0, 6.28)); D[p + 11] = R2(o.spin, 0) * (Math.random() < 0.5 ? -1 : 1);
      D[p + 12] = c0[0] * h; D[p + 13] = c0[1] * h; D[p + 14] = c0[2] * h; D[p + 15] = c1[0] * h; D[p + 16] = c1[1] * h; D[p + 17] = c1[2] * h; D[p + 18] = o.a ?? 1; D[p + 19] = o.add ?? 1; D[p + 20] = o.grav ?? 0; D[p + 21] = o.drag ?? 0; D[p + 22] = o.stretch ?? 0;
      const sp = Array.isArray(o.sprite) ? o.sprite[(Math.random() * o.sprite.length) | 0] : o.sprite ?? 'glow'; D[p + 23] = SPR_ID[sp] ?? 0; if (o.add === undefined && (sp === 'flame' || sp === 'flame2')) { D[p + 19] = 0.4; for (let q = 0; q < 3; q++) { D[p + 12 + q] = f0[q] * h; D[p + 15 + q] = f1[q] * h; } } /* flames cover each other, so a big fire stays orange */ D[p + 24] = o.turb ?? 0; D[p + 25] = o.fadeIn ?? 0.08; D[p + 26] = o.bounce ? 1 : 0; D[p + 27] = o.aspect ?? 1; D[p + 28] = o.pull ?? 0; D[p + 29] = Math.random() * 100; D[p + 30] = o.front ?? 0.15;
    }
  }
  update(dt: number, time: number) {
    const D = this.d, v = this.b.v, A = v[0], B = v[1], C = v[2], E = v[3], step = this.b.step; let w = 0;
    for (let i = 0; i < this.n; i++) {
      const p = i * PF; let age = D[p + 7] + dt; D[p + 7] = age; const life = D[p + 6];
      if (age >= life) { const l = --this.n; if (l !== i) { D.copyWithin(p, l * PF, l * PF + PF); this.tw[i] = this.tw[l]; } this.tw[l] = null; i--; continue; }
      if (age < 0) continue; const dr = D[p + 21]; if (dr) { const k = Math.exp(-dr * dt); D[p + 3] *= k; D[p + 4] *= k; D[p + 5] *= k; } D[p + 4] -= D[p + 20] * dt;
      const tb = D[p + 24]; if (tb) { const s = D[p + 29]; D[p + 3] += Math.sin(time * 3.1 + s + D[p + 2]) * tb * dt; D[p + 5] += Math.cos(time * 2.7 + s * 1.7 + D[p]) * tb * dt; D[p + 4] += Math.sin(time * 4.3 + s * 0.6) * tb * 0.4 * dt; }
      const tw = this.tw[i]; if (tw) { const q = tw(); if (q) { const u = age / life, k = D[p + 28] * (0.3 + u * 1.7) * dt, x = q[0] - D[p], y = q[1] - D[p + 1], z = q[2] - D[p + 2]; D[p + 3] += x * k * 6; D[p + 4] += y * k * 6; D[p + 5] += z * k * 6; const f = Math.exp(-3.2 * dt); D[p + 3] *= f; D[p + 4] *= f; D[p + 5] *= f; if (x * x + y * y + z * z < 0.12) { D[p + 7] = life; } } }
      D[p] += D[p + 3] * dt; D[p + 1] += D[p + 4] * dt; D[p + 2] += D[p + 5] * dt; if (D[p + 26] && D[p + 1] < 0.05 && D[p + 4] < 0) { D[p + 1] = 0.05; D[p + 4] *= -0.42; D[p + 3] *= 0.6; D[p + 5] *= 0.6; D[p + 11] *= 0.5; } D[p + 10] += D[p + 11] * dt;
      const t = age / life, fi = D[p + 25], al = D[p + 18] * Math.min(1, fi > 0 ? t / fi : 1) * (t > 0.55 ? 1 - (t - 0.55) / 0.45 : 1), o = w * step, st = D[p + 22]; w++;
      A[o] = D[p]; A[o + 1] = D[p + 1]; A[o + 2] = D[p + 2]; A[o + 3] = D[p + 8] + (D[p + 9] - D[p + 8]) * (1 - (1 - t) * (1 - t)); B[o] = D[p + 12] + (D[p + 15] - D[p + 12]) * t; B[o + 1] = D[p + 13] + (D[p + 16] - D[p + 13]) * t; B[o + 2] = D[p + 14] + (D[p + 17] - D[p + 14]) * t; B[o + 3] = al;
      C[o] = D[p + 10]; C[o + 1] = D[p + 23] * 2 + Math.min(0.999, D[p + 19]); C[o + 2] = D[p + 27]; E[o] = D[p + 3] * st; E[o + 1] = D[p + 4] * st; E[o + 2] = D[p + 5] * st; E[o + 3] = D[p + 30];
    }
    this.geo.instanceCount = w; this.mesh.visible = w > 0; this.b.send(w);
  }
}

// ------------------------------------------------------------------ instanced shader shapes (decals, domes, columns, arcs)
const FAST = drawnBySoftware(), NOISE = `float h21(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); } float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }
float fbm(vec2 p){ float s=0.,a=${FAST ? '.62' : '.5'}; for(int i=0;i<${FAST ? 2 : 4};i++){ s+=a*vn(p); p=p*2.03+vec2(17.1,9.2); a*=.5; } return s; } float cell(vec2 p){ vec2 i=floor(p),f=fract(p); float d=9.,e=9.; for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){ vec2 o=vec2(x,y); vec2 q=o+vec2(h21(i+o),h21(i+o+31.7))-f; float l=dot(q,q); if(l<d){ e=d; d=l; } else if(l<e) e=l; } return sqrt(e)-sqrt(d); }`;
interface Shp { t: number; life: number; fi: number; fo: number; at: V3; vel?: V3; s0: V3; s1: V3; ease: number; yaw: number; yawV: number; c0: V3; c1: V3; a: number; add: number; kind: number; p: [number, number, number]; prog: number | null; seed: number; h: ShapeHandle; dead: number; deadT: number; own?: V3 }
export interface ShapeHandle extends Handle { set(o: Partial<{ at: V3; r: number; scale: V3; yaw: number; a: number; prog: number; p: [number, number, number]; color: Col; color2: Col; hdr: number }>): void }
class Shapes {
  mesh: THREE.Mesh; geo: THREE.InstancedBufferGeometry; b: Feed; L: Shp[] = []; time = { value: 0 };
  constructor(base: THREE.BufferGeometry, public cap: number, vert: string, frag: string, order: number, depthTest = true) {
    const g = this.geo = new THREE.InstancedBufferGeometry(); g.index = base.index; g.setAttribute('position', base.attributes.position); g.setAttribute('normal', base.attributes.normal); g.setAttribute('uv', base.attributes.uv);
    this.b = new Feed(g, ['sA', 'sB', 'sC', 'sD', 'sE', 'sF'], cap);
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { uT: this.time }, transparent: true, depthWrite: false, depthTest, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, vertexShader: `attribute vec4 sA,sB,sC,sD,sE,sF; varying vec2 vU; varying vec4 vC,vD,vE; varying float vK,vT; varying vec3 vN,vV;\n` + vert, fragmentShader: `uniform float uT; varying vec2 vU; varying vec4 vC,vD,vE; varying float vK,vT; varying vec3 vN,vV;\n${NOISE}\n` + frag }));
    this.mesh.frustumCulled = false; this.mesh.renderOrder = order; g.instanceCount = 0;
  }
  add(s: Omit<Shp, 't' | 'h' | 'dead' | 'deadT' | 'seed' | 'own'>): ShapeHandle {
    if (this.L.length >= this.cap) this.L.shift(); const q = { ...s, t: 0, dead: 0, deadT: 0, seed: Math.random() * 50 } as Shp;
    q.h = { alive: true, kill: (f = 0.2) => { if (!q.dead) { q.dead = Math.max(0.001, f); q.deadT = 0; } }, set: o => { if (o.at) q.at = q.vel ? /* rare: hardly anything flies and is led */ [o.at[0], o.at[1], o.at[2]] : o.at; if (o.r !== undefined) { const w = q.own ??= [0, 0, 0]; w[0] = w[1] = w[2] = o.r; q.s0 = q.s1 = w; } if (o.scale) q.s0 = q.s1 = o.scale; if (o.yaw !== undefined) q.yaw = o.yaw; if (o.a !== undefined) q.a = o.a; if (o.prog !== undefined) q.prog = o.prog; if (o.p) q.p = o.p; if (o.color) lit(q.c0, rgb(o.color), o.hdr ?? 1); if (o.color2) lit(q.c1, rgb(o.color2), o.hdr ?? 1); } };
    this.L.push(q); return q.h;
  }
  update(dt: number, time: number) {
    this.time.value = time; const v = this.b.v, A = v[0], B = v[1], C = v[2], D = v[3], E = v[4], F = v[5], step = this.b.step; let w = 0;
    for (let i = 0; i < this.L.length; i++) {
      const s = this.L[i]; s.t += dt; if (s.dead) s.deadT += dt; if (s.t >= s.life || (s.dead && s.deadT >= s.dead)) { s.h.alive = false; this.L.splice(i--, 1); continue; } if (s.t < 0) continue;
      if (s.vel) for (let j = 0; j < 3; j++) s.at[j] += s.vel[j] * dt; const t = s.life === Infinity ? 0 : s.t / s.life, k = s.ease ? 1 - Math.pow(1 - t, s.ease) : t, al = s.a * Math.min(1, s.fi > 0 ? s.t / s.fi : 1) * (s.life === Infinity ? 1 : Math.min(1, s.fo > 0 ? (s.life - s.t) / s.fo : 1)) * (s.dead ? 1 - s.deadT / s.dead : 1), o = w++ * step; s.yaw += s.yawV * dt;
      A[o] = s.at[0]; A[o + 1] = s.at[1]; A[o + 2] = s.at[2]; A[o + 3] = s.yaw; B[o] = s.s0[0] + (s.s1[0] - s.s0[0]) * k; B[o + 1] = s.s0[1] + (s.s1[1] - s.s0[1]) * k; B[o + 2] = s.s0[2] + (s.s1[2] - s.s0[2]) * k; B[o + 3] = s.prog ?? t; C[o] = s.c0[0]; C[o + 1] = s.c0[1]; C[o + 2] = s.c0[2]; C[o + 3] = al; D[o] = s.c1[0]; D[o + 1] = s.c1[1]; D[o + 2] = s.c1[2]; D[o + 3] = s.add; E[o] = s.p[0]; E[o + 1] = s.p[1]; E[o + 2] = s.p[2]; E[o + 3] = s.seed; F[o] = s.kind; F[o + 1] = s.t;
    }
    this.geo.instanceCount = w; this.mesh.visible = w > 0; this.b.send(w);
  }
}
export const DECALS = ['glow', 'shock', 'rune', 'scorch', 'cracks', 'tcircle', 'tcone', 'tline', 'pool', 'frost', 'sun', 'vortex', 'roots', 'splat', 'ringglow', 'marker', 'aura', 'claw', 'tring', 'web', 'window', 'rays', 'lava', 'staff', 'space', 'runes', 'rift', 'haze', 'moon', 'eye'] as const;
const DECAL_FRAG = /* glsl */`
#define PI 3.14159265
float sg(vec2 p,vec2 a,vec2 b){ vec2 u=p-a,v=b-a; return length(u-v*clamp(dot(u,v)/dot(v,v),0.,1.)); }
float glyph(vec2 q,float id){ float h1=h21(vec2(id,1.3)),h2=h21(vec2(id,5.7)),h3=h21(vec2(id,9.1)),x0=h1<.35?-.15:(h1<.7?0.:.15),k=x0>.05?-1.:1.,y1=mix(-.12,.3,h2); float d=sg(q,vec2(x0,-.38),vec2(x0,.38)); d=min(d,sg(q,vec2(x0,y1),vec2(x0+k*.27,y1+(h3<.5?-.21:.19)))); if(h3>.3) d=min(d,sg(q,vec2(x0,y1-.3),vec2(x0+k*.27,y1-.3+(h2<.5?.2:-.17)))); if(h1>.5&&h1<.7) d=min(d,sg(q,vec2(x0,y1),vec2(x0-k*.27,y1+.19))); return d; }
void main(){ vec2 p=vU*2.-1.; float r=length(p),a=atan(p.x,p.y),t=vT,s=vE.w; vec3 c=vC.rgb; float m=0.,hot=0.; int k=int(vK+.5);
 // Noise is sampled once, here, for every picture; a kind only says where. The compiler copies each call into the program, and dozens of copies cost seconds on Windows
 vec2 A=p*3.+s,B=p,D=p,K=p; bool nA=false,nB=false,nD=false,nK=false;
 if(k==1){ A=p/max(r,.001)*(9.+r)+s; nA=true; } else if(k==3) nA=true;
 else if(k==4){ A=p*2.+s; B=p*3.; K=p*(vE.x>0.?vE.x:3.2)+s; nA=true; nB=true; nK=true; }
 else if(k==8){ A=p*2.4+vec2(uT*.12,s); B=p*4.-vec2(uT*.2,-s); nA=true; nB=true; }
 else if(k==9){ A=p*4.+s; K=A; nA=true; nK=true; }
 else if(k==11){ A=vec2(a*2.+uT,r*5.-uT*1.5); nA=true; }
 else if(k==13){ A=vec2(a*1.6+s*7.,s); B=vec2(a*5.,s*3.); nA=true; nB=true; }
 else if(k==16){ A=vec2(a*2.5+uT*.5,uT*.7+s); nA=true; }
 else if(k==20){ A=p*5.+s; nA=true; }
 else if(k==22){ K=p*(vE.x>0.?vE.x:3.6)+s+vec2(uT*.06,-uT*.04); A=p*2.6+s; B=K*1.2+uT*.13; D=K*1.2+7.-uT*.11; nA=true; nB=true; nD=true; nK=true; }
 else if(k==24){ float u=1.-min(r,1.),tw=a+u*u*3.*vE.x-uT*.22*(vE.y==0.?1.:vE.y); K=min(r,1.2)*vec2(sin(tw),cos(tw)); A=K*2.6+s; B=K*5.5-s+3.; D=p*2.4+vec2(uT*.35,s); nA=true; nB=true; nD=true; }
 else if(k==26){ float y=vU.y*(vE.y>0.?vE.y:8.); A=vec2(y*.8,s); B=vec2(y*1.7,s+9.); K=vec2((vU.x-.5)*3.2,y*1.6)+s; nA=true; nB=true; nK=true; }
 else if(k==27){ float y=vU.y*(vE.y>0.?vE.y:8.); A=vec2(vU.x*2.6-uT*vE.x,y*.8)+s; B=vec2(vU.x*6.-uT*vE.x*1.7,y*2.1)+s; nA=true; nB=true; }
 else if(k==28){ A=p*2.6+s; B=p*6.5+s*2.; nA=true; nB=true; }
 else if(k==29){ K=(p-vec2(vE.y,vE.z)*.24)*vec2(1.,1.08); A=vec2(atan(K.y,K.x)*6.,length(K)*5.-uT*.5); nA=true; }
 float n=0.,n2=0.,n3=0.,w0=0.; if(nA) n=fbm(A); if(nB) n2=fbm(B); if(nD) n3=fbm(D); if(k==22) K+=(vec2(n2,n3)-.5)*.9; if(nK) w0=cell(K);
 if(k==0){ m=pow(max(1.-r,0.),2.); hot=m*m; }
 else if(k==1){ // a wave running outwards: a hard bright front, and behind it a torn wake that thins out
  float w=mix(.17,.06,sqrt(t))*(vE.x>0.?vE.x:1.),d=.975-r+(n-.5)*.035,front=smoothstep(-.008,.012,d),x=max(d,0.)/w; float wake=exp(-x*2.1)*smoothstep(.25,.75,n)*.85; m=front*(wake+exp(-x*6.5)*1.15)*(1.-t*t)+front*.03*(1.-t)*r; hot=front*exp(-x*7.)*(1.-t*.6); }
 else if(k==2){ float cn=vE.x>0.?vE.x:12.,R=uT*.35*(vE.y==0.?1.:vE.y)+s; float g=0.; g+=smoothstep(.018,.0,abs(r-.95)); g+=smoothstep(.012,.0,abs(r-.86)); g+=smoothstep(.014,.0,abs(r-.52)); float aa=a+R; float seg=floor(aa/(2.*PI)*cn); vec2 q=vec2(fract(aa/(2.*PI)*cn)-.5,(r-.905)*12.); float hh=h21(vec2(seg,s)); g+=smoothstep(.12,.04,min(abs(q.x),abs(abs(q.y)-.3*hh)+step(.3,abs(q.x))))*step(abs(r-.905),.04)*.9; float b=a-R*1.4; float st=max(cos(b*3.)*r,max(cos(b*3.+2.094)*r,cos(b*3.+4.189)*r)); float tri=1e3; for(int i=0;i<3;i++){ float an=float(i)*2.0944-R*1.2; tri=min(tri,.26-dot(p,vec2(sin(an),cos(an)))); } float tri2=1e3; for(int i=0;i<3;i++){ float an=float(i)*2.0944+1.047-R*1.2; tri2=min(tri2,.26-dot(p,vec2(sin(an),cos(an)))); } g+=(smoothstep(.014,.0,abs(tri))+smoothstep(.014,.0,abs(tri2)))*step(r,.53); m=g+smoothstep(1.,.2,r)*.1; hot=g*.4; m*=smoothstep(0.,.12,min(vF(vE.z),1.)+.12); }
 else if(k==3){ m=smoothstep(1.,.25,r+(n-.5)*.7)*.85; float e=smoothstep(.12,0.,abs(r+(n-.5)*.7-.62)); c=mix(vC.rgb,vD.rgb,e*(1.-smoothstep(0.,.5,t))); hot=0.; }
 else if(k==4){ float w=w0; float rr=r+(n-.5)*.4; float g=smoothstep(.09*(1.1-r),.0,w)*smoothstep(1.,.55,rr); float ray=smoothstep(.05,.0,abs(sin(a*3.5+s+n2*2.))*r-.01)*smoothstep(1.,.4,r); m=max(g,ray*.9); hot=m*smoothstep(.8,.0,r)*(1.-t); c=mix(vC.rgb,vD.rgb,smoothstep(.2,.8,t)); }
 else if(k==5){ float e=smoothstep(.05,.0,abs(r-.965)); float f=step(r,t)*.42*(.6+.4*r); float edge=smoothstep(.05,0.,abs(r-t))*step(.02,t); float st=.5+.5*sin((r*10.-uT*3.)*PI); m=step(r,.99)*(.14+.07*st)+f+e*.95+edge*.7; hot=e*.3+edge*.5; }
 else if(k==6){ float hw=vE.x; float an=abs(a); float in1=step(an,hw)*step(r,1.); float e=in1*max(smoothstep(.05,0.,abs(r-.97)),smoothstep(.035,0.,(hw-an)*r)); float f=in1*step(r,t)*.42; m=in1*.16+f+e*.9+in1*smoothstep(.05,0.,abs(r-t))*.6; hot=e*.3; }
 else if(k==7){ vec2 q=vU; float e=max(smoothstep(.04*vE.x,0.,min(q.x,1.-q.x)),smoothstep(.02,0.,min(q.y,1.-q.y))); float ch=smoothstep(.2,.0,abs(fract(q.y*vE.y-uT*1.4+abs(q.x-.5)*1.)-.5)-.12); m=.16+step(q.y,t)*.34+e*.8+ch*.14; hot=e*.3; }
 else if(k==8){ float e=r+(n-.5)*.42; float b=smoothstep(.98,.86,e); float v=smoothstep(.36,.62,n2); m=b*(.82+.18*v); c=mix(vC.rgb,vD.rgb,v*.85+smoothstep(.12,.0,abs(e-.86))*.8); hot=b*smoothstep(.55,.75,n2)*.6; }
 else if(k==9){ float w=w0; float e=r+(n-.5)*.5; m=smoothstep(1.,.5,e)*(.35+.65*smoothstep(.14,0.,w)); hot=smoothstep(.06,0.,w)*.6; }
 else if(k==10){ float ry=pow(abs(cos(a*(vE.x>0.?vE.x:8.)+uT*.2)),6.); m=smoothstep(1.,.2,r)*(.3+.7*ry)*smoothstep(.0,.3,r)+smoothstep(.03,0.,abs(r-.3))+smoothstep(.02,0.,abs(r-.36))*.7; hot=m*.4; }
 else if(k==11){ float sp=sin(a*(vE.x>0.?vE.x:3.)+r*8.+uT*(vE.y==0.?5.:vE.y)); m=smoothstep(1.,.6,r)*(smoothstep(.1,.9,sp)*.7+n*.4)*smoothstep(0.,.25,r); hot=smoothstep(.7,1.,sp)*.3; }
 else if(k==12){ float w=1e3; for(int i=0;i<7;i++){ float an=float(i)*.8976+s; float wv=sin(r*9.+float(i)*2.+s)*.16; float da=abs(mod(a-an-wv+PI,2.*PI)-PI)*r; w=min(w,da-.05*(1.1-r)); } float g=clamp(t*2.5,0.,1.); m=smoothstep(.02,-.01,w)*step(r,g)*smoothstep(1.,.9,r); hot=0.; c=mix(vC.rgb,vD.rgb,smoothstep(.0,-.03,w)); }
 else if(k==13){ float e=r/(.45+n*.75); m=smoothstep(1.,.93,e); float dr=smoothstep(.09,.07,abs(fract(a*2.5+s)-.5)*r*2.)*step(.75,r)*step(r,.8+n2*.15); m=max(m,dr); hot=0.; }
 else if(k==14){ float w=vE.x>0.?vE.x:.085; m=smoothstep(w,0.,abs(r-(1.-w)))*(.75+.25*sin(uT*5.+a*4.)); hot=smoothstep(w*.4,0.,abs(r-(1.-w)))*.5; }
 else if(k==15){ float e=1.-t; float w=.09; float rr=mix(.25,.9,e); m=smoothstep(w,0.,abs(r-rr))*(.4+.6*step(.0,cos(a*4.))); m+=smoothstep(.2,0.,r)*.7; hot=m*.3; }
 else if(k==16){ float e=.78+n*.16; m=smoothstep(.2,0.,abs(r-e))*.8+smoothstep(e,.1,r)*.08; hot=smoothstep(.05,0.,abs(r-e))*.4; }
 else if(k==17){ float q=0.; for(int i=0;i<3;i++){ float o=(float(i)-1.)*.42; float d=abs(p.x-o-p.y*p.y*.15); float w=.1*(1.-p.y*p.y); q=max(q,smoothstep(w,w*.3,d)); } m=q*smoothstep(0.,.1,t*3.-(.5-p.y*.5)); hot=m*.4*(1.-t); }
 else if(k==18){ float ri=vE.x; float in1=step(ri,r)*step(r,1.); m=in1*(.18+.3*step((r-ri)/(1.-ri),t))+in1*max(smoothstep(.04,0.,1.-r),smoothstep(.04,0.,r-ri))*.8; }
 else if(k==20){ // rose window: p = petals, turn speed. Coloured glass (color2, every other petal color) in a frame of light, laid from the middle outwards
  float pt=2.*PI/(vE.x>0.?vE.x:8.),aa=a+uT*vE.y,id=floor((aa+pt*.5)/pt),b=mod(aa+pt*.5,pt)-pt*.5,b2=mod(aa,pt)-pt*.5; vec2 q=r*vec2(sin(b),cos(b)),q2=r*vec2(sin(b2),cos(b2)); float hw=sin(pt*.5);
  float d=length((q-vec2(0.,.64))/vec2(.64*hw*.84,.25)),d2=length(q2-vec2(0.,.87))/max(.045,.87*hw*.24),d3=length((q2-vec2(0.,.31))/vec2(.31*hw*.8,.085)); float gl=.62+.55*n;
  float fp=smoothstep(1.02,.86,d),fr=smoothstep(1.02,.8,d2),fl=smoothstep(1.02,.8,d3),fc=smoothstep(.19,.15,r); float fm=smoothstep(.13,.02,abs(d-1.08))+smoothstep(.3,.05,abs(d2-1.15))+smoothstep(.2,.04,abs(d3-1.12))+smoothstep(.02,.005,abs(r-.965))+smoothstep(.016,.004,abs(r-.205));
  m=(fp*(.3+.42*(1.-d))+fr*.55+fl*.4+fc*.6)*gl+min(fm,1.)*.62; c=mix(vD.rgb,vC.rgb,clamp(fm+fr+fc+mod(id,2.)*fp,0.,1.)); hot=min(fm,1.)*.3; float gr=vT>0.?clamp(vT*7.,0.,1.25):clamp(vE.z,0.,1.25); m*=smoothstep(gr,gr-.2,r)*step(r,1.); }
 else if(k==21){ // a burst of light: p = rays (even number), inner radius. Long and short points in turn, soft along their flanks
  float q=(a/(2.*PI)+.5)*(vE.x>0.?vE.x:12.),id=mod(floor(q),2.),f=abs(fract(q)-.5)*2.,L=mix(1.,.64,id),u=(r-vE.y)/max(L-vE.y,.01),w=.85*(1.-u); float grow=clamp(t*6.+.15,0.,1.);
  m=smoothstep(w,w*.15,f)*step(0.,u)*smoothstep(1.,.25,u/grow)*(.35+.65*smoothstep(0.,.2,u)); c=mix(vC.rgb,vD.rgb,id); hot=m*(1.-u)*.55; }
 else if(k==22){ // molten ground: a dark crust broken by glowing seams. p = cell count
  float e=r+(n-.5)*.34,b=smoothstep(1.,.9,e)*smoothstep(1.,.95,r);
  float w=w0,seam=smoothstep(.26,.02,w),core=smoothstep(.09,.0,w),rim=smoothstep(.15,.0,abs(e-.91)); float ht=(seam*.62+core*.8)*(.72+.28*sin(uT*1.9+n*11.))*(1.-.45*r)+rim*.85+(1.-smoothstep(.0,.42,r))*.16;
  c=mix(vec3(.04,.02,.016),mix(vC.rgb,vD.rgb,smoothstep(.75,1.35,ht)),clamp(ht,0.,1.)); m=b*(.9+.1*seam); hot=0.; }
 else if(k==23){ // five lines of light running down a lane (w x len)
  vec2 q=vU; float i5=floor(q.x*5.),f=abs(fract(q.x*5.)-.5),gr=t>0.?clamp(t*3.,0.,1.3):1.3; float wv=.45+.55*sin(q.y*22.-uT*18.+i5*1.7); m=smoothstep(.36,.04,f)*(.35+.65*wv*wv)*smoothstep(gr,gr-.3,q.y)*smoothstep(0.,.06,q.y)*smoothstep(1.,.6,q.y); c=mix(vC.rgb,vD.rgb,mod(i5,2.)); hot=smoothstep(.12,.0,f)*.35; }
 else if(k==24){ // a hole in the world: stars turning far below the road, a ragged rim of light. p = twist, turn speed
  vec2 q=K; float e=r+(n3-.5)*.2,b=smoothstep(.95,.87,e)*smoothstep(1.,.96,r);
  float st=0.; for(int i=0;i<2;i++){ vec2 g=q*(8.+float(i)*9.)+s*float(i+1),ig=floor(g),fg=fract(g)-.5; float hh=h21(ig); vec2 o=vec2(h21(ig+3.1),h21(ig+7.7))-.5; st+=smoothstep(.13-.04*float(i),.0,length(fg-o*.6))*step(.62,hh)*(.55+.45*sin(uT*2.6+hh*50.)); }
  vec3 neb=vec3(.008,.005,.02)+vC.rgb*.26*smoothstep(.38,.8,n)*(.35+.65*r)+vD.rgb*.17*smoothstep(.5,.85,n2)*r; float rim=smoothstep(.13,.0,abs(e-.9)); c=neb+vec3(1.,.96,1.1)*st*1.15; c=mix(c,mix(vC.rgb,vD.rgb,smoothstep(.32,.62,n3)),rim*.92); m=max(b,rim*smoothstep(1.,.96,r)); hot=0.; }
 else if(k==25){ // a carved band of runes: p = how many, turn speed, 1 = with an inner field
  float cn=vE.x>0.?vE.x:16.,aa=a+uT*vE.y,u=(aa/(2.*PI)+8.)*cn,id=mod(floor(u),cn)+floor(s*7.),lay=t>0.?clamp(t*9.,0.,1.):1.; vec2 q=vec2((fract(u)-.5)*2.*PI*.885/cn,r-.885)/.125; float d=glyph(q,id),in0=smoothstep(.795,.805,r)*smoothstep(.975,.965,r),cut=step(fract(u*.5+.25)>.5?h21(vec2(id,3.)):h21(vec2(id,4.)),lay*1.2);
  float g=smoothstep(.1,.035,d)*step(abs(q.x),.62)*cut,edge=smoothstep(.013,.004,abs(r-.8))+smoothstep(.013,.004,abs(r-.97)),halo=smoothstep(.3,.0,d)*.35*step(abs(q.x),.8)*cut; m=in0*(.13+halo)+g*1.05+edge*.85+(vE.z>0.?smoothstep(.8,.2,r)*.1*vE.z+smoothstep(.07,.0,.8-r)*step(r,.8)*.25:0.); c=mix(vD.rgb,vC.rgb,clamp(g+edge*.6,0.,1.)); hot=g*.35; }
 else if(k==26){ // a fissure torn along a lane (w x len), glowing from underneath
  float y=vU.y*(vE.y>0.?vE.y:8.),cx=.5+(n-.5)*.46+(abs(fract(y*.55+n*.5)-.5)-.25)*.3,wd=(.1+.15*n2)*pow(max(sin(PI*clamp(vU.y,0.,1.)),0.),.35),dx=abs(vU.x-cx),op=t>0.?clamp(t*14.,0.,1.):1.; wd*=op;
  float in1=smoothstep(wd,wd*.72,dx),w=w0,cr=smoothstep(.1,.0,w)*smoothstep(wd+.3,wd,dx),lip=smoothstep(.07,.0,abs(dx-wd)); float fl=.8+.2*sin(uT*3.+y*2.); float dp=smoothstep(wd,0.,dx);
  c=mix(vec3(.03,.018,.014),mix(vC.rgb,vD.rgb,dp*dp),clamp(in1*(.35+.9*dp)*fl,0.,1.)); c=mix(c,vC.rgb,clamp(cr*.7+lip*.55,0.,1.)*(1.-in1*.6)); m=max(in1,max(cr*.85,smoothstep(.16,.0,dx-wd)*.7))*smoothstep(0.,.03,vU.y)*smoothstep(1.,.97,vU.y); hot=0.; }
 else if(k==27){ // a low bank of dust or gas over a lane (w x len): ragged edges, no outline. p = flow speed, length scale
  float ed=min(min(vU.x,1.-vU.x)*2.6,min(vU.y,1.-vU.y)*7.); m=smoothstep(.12,.95,ed+(n-.5)*1.2)*(.3+.95*n2)*smoothstep(0.,.05,min(vU.x,1.-vU.x)); c=mix(vC.rgb,vD.rgb,smoothstep(.3,.75,n)); hot=0.; }
 else if(k==28){ // moonlight on the ground: a pale scarred disc with a shadow crossing it. p = phase, 0 new .. 1 full
  float b=smoothstep(.875,.85,r),lit=smoothstep(.78,.95,length(p-vec2(vE.x*1.8,0.))),sea=smoothstep(.42,.62,n),pit=smoothstep(.62,.72,n2); float body=(.78-.34*sea-.2*pit)*(1.-.25*r*r); float halo=smoothstep(1.,.87,r)*(1.-b);
  m=b*(.1+.75*lit*body)+halo*.4+smoothstep(.018,.004,abs(r-.985))*.5; c=mix(vD.rgb,vC.rgb,b*lit*body); hot=b*lit*body*.2; }
 else if(k==29){ // an eye opened in the road. p = how far open 0..1, where it looks (x, z)
  float op=clamp(vE.x,.03,1.),ax=abs(p.x),lid=.56*op*(1.-ax*ax),d=abs(p.y)-lid; vec2 q=K; float rr=length(q),in1=smoothstep(.015,-.03,d),edge=smoothstep(.09,.0,abs(d))*smoothstep(1.02,.9,ax),iris=smoothstep(.36,.33,rr),ring=smoothstep(.035,.0,abs(rr-.345)),pup=smoothstep(.012,-.012,abs(q.x)-.085*sqrt(max(1.-q.y*q.y*9.5,0.)))*step(abs(q.y),.325);
  float fib=.25+1.15*n,lash=smoothstep(.0,.05,d)*smoothstep(.3,.0,d)*pow(abs(cos(p.x*13.)),14.)*step(ax,.93)*op; c=mix(vD.rgb*.16*(1.-ax*.6),vC.rgb*fib*(1.25-rr*1.9),iris); c=mix(c,vec3(.004,.002,.01),pup*iris); c+=vC.rgb*ring*.8*in1; c=mix(c,mix(vC.rgb,vD.rgb,.35),max(edge,lash*.8)); m=max(max(in1*.94,edge),lash*.7); hot=0.; }
 else { float q=abs(sin(a*4.)); float y=fract(r*4.+q*.35); m=(smoothstep(.06,0.,q*r)+smoothstep(.1,0.,abs(y-.5)))*smoothstep(1.,.85,r); }
 float al=clamp(m,0.,1.4)*vC.a; if(al<.004) discard; c=mix(c,c*.6+vec3(max(c.r,max(c.g,c.b)))*.55,clamp(hot,0.,1.)*vD.a); gl_FragColor=vec4(c*al,min(al,1.)*(1.-vD.a)); }`.replace('vF(vE.z)', '(vE.z>0.?vT*vE.z:1.)');
const DECAL_VERT = `void main(){ float s=sin(sA.w),c=cos(sA.w); vec2 q=position.xy; vec2 l; if(int(sF.x+.5)==7||int(sF.x+.5)==23||int(sF.x+.5)==26||int(sF.x+.5)==27){ l=vec2(q.x*2.*sB.x,(q.y+.5)*sB.z); } else l=q*2.*sB.xz; vec3 w=vec3(sA.x+l.x*c+l.y*s,sA.y,sA.z-l.x*s+l.y*c); vU=q+.5; vC=sC; vD=sD; vE=sE; vK=sF.x; vT=sB.w; vN=vec3(0.,1.,0.); vV=vec3(0.); gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }`;
const SHAPE_VERT = `void main(){ float s=sin(sA.w),c=cos(sA.w); vec3 p=position*sB.xyz; vec3 w=vec3(p.x*c+p.z*s,p.y,-p.x*s+p.z*c)+sA.xyz; vec3 n=normal/max(sB.xyz,vec3(.001)); n=normalize(vec3(n.x*c+n.z*s,n.y,-n.x*s+n.z*c)); vec4 mv=viewMatrix*vec4(w,1.); vN=normalize((viewMatrix*vec4(n,0.)).xyz); vV=normalize(-mv.xyz); vU=uv; vC=sC; vD=sD; vE=sE; vK=sF.x; vT=sB.w; gl_Position=projectionMatrix*mv; }`;
// kinds: 0 shock dome, 1 energy column, 2 tornado, 3 solid orb, 4 shield bubble, 5 flame wall/cone, 6 black hole shell, 7 soft light shaft
export const SOLIDS = ['dome', 'column', 'tornado', 'orb', 'bubble', 'flame', 'void', 'shaft'] as const;
const SHAPE_FRAG = /* glsl */`void main(){ int k=int(vK+.5); float f=clamp(1.-abs(dot(normalize(vN),normalize(vV))),0.,1.); vec3 c=vC.rgb; float m=0.,hot=0.,t=vT,s=vE.w;
 vec2 A=vec2(0.),B=vec2(0.); bool nB=false; // noise in one place, as above
 if(k==0) A=vec2(vU.x*14.,vU.y*8.-uT*2.)+s; else if(k==1){ A=vec2(vU.x*8.+uT*.6,vU.y*3.-uT*3.)+s; B=vec2(vU.x*20.-uT,vU.y*5.-uT*5.); nB=true; } else if(k==2){ A=vec2(vU.x*6.+vU.y*5.-uT*2.6,vU.y*2.5-uT*.9)+s; B=vec2(vU.x*16.+vU.y*9.-uT*5.,vU.y*4.); nB=true; } else if(k==3) A=vU*vec2(10.,6.)+uT*.6+s; else if(k==5){ A=vec2(vU.x*7.+s,vU.y*2.6-uT*3.4); B=vec2(vU.x*15.,vU.y*5.-uT*6.); nB=true; } else if(k==6) A=vec2(vU.x*12.-uT*2.,vU.y*6.);
 float n=0.,n2=0.; if(k<7&&k!=4) n=fbm(A); if(nB) n2=fbm(B);
 if(k==0){ m=pow(f,2.2)*(.7+n*.8)*(1.-t)+.05*(1.-t); hot=pow(f,6.); }
 else if(k==1){ m=(.25+n*.9+n2*.35)*smoothstep(1.,.35,vU.y)*smoothstep(0.,.05,vU.y); m*=mix(1.,smoothstep(1.,.2,f),.6); hot=smoothstep(.6,.95,n); c=mix(vD.rgb,vC.rgb,n+.3); }
 else if(k==2){ m=smoothstep(.36,.72,n*.7+n2*.45)*smoothstep(1.,.7,vU.y)*smoothstep(0.,.06,vU.y)*.8; c=mix(vD.rgb,vC.rgb,n2*1.3); hot=smoothstep(.62,.8,n2)*.5; }
 else if(k==3){ m=1.; c=mix(vC.rgb,vD.rgb,smoothstep(.35,.65,n)*.7+pow(f,2.)*.8); hot=0.; }
 else if(k==4){ n=cell(vU*vec2(16.,9.)+s); m=pow(f,1.8)*.75+smoothstep(.07,0.,n)*.28+.05; m*=.85+.15*sin(uT*4.); hot=pow(f,5.)*.7; }
 else if(k==5){ float e=vU.y+(.5-n)*.9; m=smoothstep(1.,.45,e)*smoothstep(0.,.08,vU.y+.03); c=mix(vC.rgb,vD.rgb,smoothstep(.25,.95,e+n2*.2)); hot=smoothstep(.45,.1,e)*.8; }
 else if(k==6){ m=1.; c=mix(vec3(0.),vC.rgb,smoothstep(.55,1.,f)*(.8+.4*n)); hot=pow(f,8.); }
 else { m=smoothstep(1.,.0,vU.y)*pow(1.-f,1.5)*.6; }
 float al=clamp(m,0.,1.3)*vC.a; if(al<.004) discard; c=mix(c,c*.6+vec3(max(c.r,max(c.g,c.b)))*.55,clamp(hot,0.,1.)*vD.a); gl_FragColor=vec4(c*al,min(al,1.)*(1.-vD.a)); }`;

// ------------------------------------------------------------------ strips: trails, ribbons, bolts, beams, slash arcs
const SV = 26000;
class Strips {
  private V = new Float32Array(SV * 11); private I = new Uint32Array(SV * 6); nv = 0; ni = 0; mesh: THREE.Mesh; geo = new THREE.BufferGeometry(); time = { value: 0 }; private ib: THREE.InterleavedBuffer; // place 3, u v kind glow 4, colour 4
  constructor() {
    const b = this.ib = new THREE.InterleavedBuffer(this.V, 11), ix = new THREE.BufferAttribute(this.I, 1); b.setUsage(THREE.DynamicDrawUsage); ix.setUsage(THREE.DynamicDrawUsage); this.geo.setAttribute('position', new THREE.InterleavedBufferAttribute(b, 3, 0)); this.geo.setAttribute('aU', new THREE.InterleavedBufferAttribute(b, 4, 3)); this.geo.setAttribute('aC', new THREE.InterleavedBufferAttribute(b, 4, 7)); this.geo.setIndex(ix);
    this.mesh = new THREE.Mesh(this.geo, new THREE.ShaderMaterial({ uniforms: { uT: this.time }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, vertexShader: 'attribute vec4 aU,aC; varying vec4 vU,vC; void main(){ vU=aU; vC=aC; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }',
      fragmentShader: `uniform float uT; varying vec4 vU,vC; ${NOISE} void main(){ int k=int(vU.z+.5); float u=vU.x,v=vU.y,a=vC.a,add=vU.w,hot=0.,m=0.; float e=1.-abs(v*2.-1.),n=0.,n2=0.; if(k!=0&&k!=2) n=fbm(k==1?vec2(u*5.-uT*1.5,v*3.):k==3?vec2(u*4.,v*2.5+uT*.4):k==4?vec2(u*7.-uT*7.,v*4.):vec2(u*9.,v*6.+uT*.2)); if(k==4) n2=fbm(vec2(u*16.-uT*13.,v*7.));
        if(k==0){ m=smoothstep(0.,.55,e); hot=smoothstep(.6,1.,e); }
        else if(k==1){ m=smoothstep(0.,.25,v)*smoothstep(1.02,.9,v)*(.35+v*v*.9)*(.6+.7*n); hot=smoothstep(.72,1.,v)*.95; }
        else if(k==2){ m=smoothstep(0.,.35,e)*.55+smoothstep(.55,.95,e); hot=smoothstep(.5,.9,e); }
        else if(k==3){ m=smoothstep(.25,.6,e*.7+n*.6); }
        else if(k==4){ m=smoothstep(.0,.6,e)*(.6+n*.9)+smoothstep(.7,1.,e)*n2; hot=smoothstep(.45,.95,e*.7+n2*.45); }
        else { m=smoothstep(.1,.3,e+n*.35-.12)*step(.3,n+e*.55); }
        m*=a; if(m<.004) discard; vec3 c=mix(vC.rgb,vec3(max(vC.r,max(vC.g,vC.b)))*1.3,hot*add); gl_FragColor=vec4(c*m,min(m,1.)*(1.-add)); }` })); this.mesh.frustumCulled = false; this.mesh.renderOrder = 22;
  }
  begin() { this.nv = this.ni = 0; }
  seg(i: number, ax: number, ay: number, az: number, bx: number, by: number, bz: number, u: number, k: number, add: number, c: V3, a: number, join: boolean) {
    if (this.nv + 2 > SV || this.ni + 6 > this.I.length) return; const o = this.nv, V = this.V, I = this.I; let q = o * 11; V[q] = ax; V[q + 1] = ay; V[q + 2] = az; for (let e = 0; e < 2; e++, q += 11) { V[q + 3] = u; V[q + 4] = e; V[q + 5] = k; V[q + 6] = add; V[q + 7] = c[0]; V[q + 8] = c[1]; V[q + 9] = c[2]; V[q + 10] = a; } V[q - 11] = bx; V[q - 10] = by; V[q - 9] = bz;
    this.nv += 2; if (join) { q = this.ni; I[q] = o - 2; I[q + 1] = o - 1; I[q + 2] = o; I[q + 3] = o - 1; I[q + 4] = o + 1; I[q + 5] = o; this.ni += 6; }
  }
  end(time: number) { this.time.value = time; this.geo.setDrawRange(0, this.ni); this.mesh.visible = this.ni > 0; if (!this.ni) return; const b = this.ib, ix = this.geo.index!; b.clearUpdateRanges(); b.addUpdateRange(0, this.nv * 11); b.needsUpdate = true; ix.clearUpdateRanges(); ix.addUpdateRange(0, this.ni); ix.needsUpdate = true; }
}
type P3 = V3 | (() => V3 | null);
const pt = (p: P3) => typeof p === 'function' ? p() : p;
interface Line { step(dt: number, s: Strips, cam: THREE.Vector3): boolean }
// A trail or a beam is worked out anew for every picture, point by point. So that this leaves nothing for the browser to clear away, points and colours are written into a few places kept for it
/** one place a trail has been: both its edges (a ribbon has only the first), and when */
interface Knot { a: V3; b: V3; t: number }
const knot = (spare: Knot[], a: V3, b: V3, t: number): Knot => { const k = spare.pop() ?? /* rare: the used ones come back */ { a: [0, 0, 0], b: [0, 0, 0], t }; put(k.a, a[0], a[1], a[2]); put(k.b, b[0], b[1], b[2]); k.t = t; return k; };
const put = (o: V3, x: number, y: number, z: number): V3 => { o[0] = x; o[1] = y; o[2] = z; return o; }, between = (o: V3, a: V3, b: V3, t: number): V3 => put(o, a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t), lit = (o: V3, c: V3, h: number): V3 => put(o, c[0] * h, c[1] * h, c[2] * h);
/** the curve being drawn, both edges; there is only ever one. point() = its i-th point, to be written */
const EDGE_A: V3[] = [], EDGE_B: V3[] = [], point = (L: V3[], i: number): V3 => (L[i] ??= [0, 0, 0]), END: V3 = [0, 0, 0], SHADE: V3 = [1, 1, 1];
/** width, strength and colour at the point being drawn: each strip has a function that writes them here */
const AT = { w: 0, a: 1, c: SHADE };

export interface PropInst { at: V3; yaw: number; pitch: number; roll: number; scale: number; squash: number; dissolve: number; heat: number; frost: number; flash: number; team: number; tint: [number, number, number, number]; vel: V3; spin: V3; clip: string; clipT: number; rate: number; hidden: boolean; t: number }
export interface PropHandle extends Handle { i: PropInst }
export interface PropDraw { (model: string, i: PropInst): void }

export class Fx {
  root = new THREE.Group(); parts = new Particles(); strips = new Strips(); decals: Shapes; solids: Record<string, Shapes>; lights: { l: Lamp; t: number; life: number; i: number; f: (() => V3 | null) | null; flick: number }[] = []; time = 0; private lines: Line[] = []; private timers: { t: number; f: () => void; mine: boolean }[] = []; private props: { m: string; i: PropInst; life: number; grav: number; bounce: number; fade: number; h: PropHandle; dead: number; deadT: number; up?: (i: PropInst, dt: number) => void }[] = []; private ticks: { f: (dt: number, t: number) => boolean | void; t: number }[] = [];
  shakeAmt = 0; shakeDir: V3 = [0, 0, 0]; flashA = 0; flashC: V3 = [1, 1, 1]; flashD = 1; aberr = 0; stop = 0; quality = 1; camPos = new THREE.Vector3(); focus = new THREE.Vector3(); drawProp: PropDraw | null = null;
  constructor(scene: THREE.Scene, nLights = 6) {
    const pl = new THREE.PlaneGeometry(1, 1), dome = new THREE.SphereGeometry(1, 32, 12, 0, Math.PI * 2, 0, Math.PI / 2), ball = new THREE.SphereGeometry(1, 28, 18), cyl = new THREE.CylinderGeometry(1, 1, 1, 36, 12, true).translate(0, 0.5, 0), tor = new THREE.CylinderGeometry(1, 0.22, 1, 36, 18, true).translate(0, 0.5, 0), cone = new THREE.CylinderGeometry(1.35, 0.8, 1, 32, 8, true).translate(0, 0.5, 0);
    { const p = tor.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i), a = Math.atan2(p.getX(i), p.getZ(i)), r = 0.16 + Math.pow(y, 1.7) * 0.84; p.setX(i, Math.sin(a) * r + Math.sin(y * 7) * 0.05); p.setZ(i, Math.cos(a) * r + Math.cos(y * 6) * 0.05); } tor.computeVertexNormals(); }
    this.decals = new Shapes(pl, 220, DECAL_VERT, DECAL_FRAG, 5); this.solids = { dome: new Shapes(dome, 40, SHAPE_VERT, SHAPE_FRAG, 15), ball: new Shapes(ball, 40, SHAPE_VERT, SHAPE_FRAG, 15), column: new Shapes(cyl, 60, SHAPE_VERT, SHAPE_FRAG, 16), tornado: new Shapes(tor, 12, SHAPE_VERT, SHAPE_FRAG, 16), flame: new Shapes(cone, 60, SHAPE_VERT, SHAPE_FRAG, 16) };
    this.root.add(this.decals.mesh, ...Object.values(this.solids).map(s => s.mesh), this.parts.mesh, this.strips.mesh); scene.add(this.root);
    for (const l of lamps.make(Math.max(1, nLights), 1.6)) this.lights.push({ l, t: 1, life: 0, i: 0, f: null, flick: 0 });
  }
  /** particles */
  burst(o: Burst) { this.parts.burst(o); return this; }
  /** ground picture. type: one of DECALS. r = radius (r1 = end radius). life in s (Infinity = until killed). prog overrides 0..1 progress */
  decal(o: { type: typeof DECALS[number]; at: V3; r?: number; r1?: number; w?: number; len?: number; yaw?: number; spin?: number; life?: number; fadeIn?: number; fadeOut?: number; color?: Col; color2?: Col; hdr?: number; a?: number; add?: number; ease?: number; p?: [number, number, number]; prog?: number; y?: number; delay?: number }): ShapeHandle {
    const r = o.r ?? 1, r1 = o.r1 ?? r, h = HD(o.hdr ?? (o.add === 0 ? 1 : 1.6)), line = o.type === 'tline' || o.type === 'staff' || o.type === 'rift' || o.type === 'haze', s0: V3 = line ? [o.w ?? 1, 1, o.len ?? 5] : [r, 1, r], s1: V3 = line ? s0 : [r1, 1, r1]; const y = (o.y ?? 0.035) + Math.random() * 0.02;
    const q = this.decals.add({ at: [o.at[0], o.at[1] + y, o.at[2]], s0, s1, life: o.life ?? 0.6, fi: o.fadeIn ?? 0.015, fo: o.fadeOut ?? Math.min(0.4, (o.life ?? 0.6) * 0.5), ease: o.ease ?? 2.5, yaw: o.yaw ?? Math.random() * 6.28, yawV: o.spin ?? 0, c0: rgb(o.color ?? '#fff').map(v => v * h) as V3, c1: rgb(o.color2 ?? o.color ?? '#fff').map(v => v * h) as V3, a: o.a ?? 1, add: o.add ?? 1, kind: DECALS.indexOf(o.type), p: o.p ?? [0, 0, 0], prog: o.prog ?? null }); if (o.delay) this.decals.L[this.decals.L.length - 1].t = -o.delay; return q;
  }
  /** 3D energy shape. type: dome column tornado orb bubble flame void shaft. scale metres [x,y,z] -> scale1 */
  solid(o: { type: typeof SOLIDS[number]; at: V3; scale: V3; scale1?: V3; yaw?: number; spin?: number; life?: number; fadeIn?: number; fadeOut?: number; color?: Col; color2?: Col; hdr?: number; a?: number; add?: number; ease?: number; vel?: V3; delay?: number }): ShapeHandle {
    const g = { dome: 'dome', column: 'column', shaft: 'column', tornado: 'tornado', orb: 'ball', bubble: 'ball', void: 'ball', flame: 'flame' }[o.type], S = this.solids[g], h = HD(o.hdr ?? 1.6); const solidish = o.type === 'orb' || o.type === 'void';
    const q = S.add({ at: [...o.at] as V3, vel: o.vel, s0: o.scale, s1: o.scale1 ?? o.scale, life: o.life ?? 0.5, fi: o.fadeIn ?? 0.015, fo: o.fadeOut ?? Math.min(0.3, (o.life ?? 0.5) * 0.5), ease: o.ease ?? 2.5, yaw: o.yaw ?? 0, yawV: o.spin ?? 0, c0: rgb(o.color ?? '#fff').map(v => v * h) as V3, c1: rgb(o.color2 ?? o.color ?? '#fff').map(v => v * h) as V3, a: o.a ?? 1, add: o.add ?? (solidish ? 0 : 1), kind: SOLIDS.indexOf(o.type), p: [0, 0, 0], prog: null }); if (o.delay) S.L[S.L.length - 1].t = -o.delay; return q;
  }
  /** m curve points per knot (Catmull-Rom), so fast arcs stay round whatever the frame rate. They go into o; returns how many */
  private smooth(P: Knot[], e: 'a' | 'b', m: number, o: V3[]): number {
    const n = P.length, z = P[n - 1][e]; let w = 0;
    for (let i = 0; i < n - 1; i++) { const a = P[Math.max(0, i - 1)][e], b = P[i][e], c = P[i + 1][e], d = P[Math.min(n - 1, i + 2)][e]; for (let j = 0; j < m; j++) { const t = j / m, t2 = t * t, t3 = t2 * t, q = point(o, w++); if (n < 3) between(q, b, c, t); else for (let k = 0; k < 3; k++) q[k] = 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t2 + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t3); } }
    put(point(o, w++), z[0], z[1], z[2]); return w;
  }
  /** weapon swing trail between two moving points (base, tip) */
  trail(o: { get: () => [V3, V3] | null; dur: number; life?: number; color: Col; color2?: Col; hdr?: number; a?: number; add?: number; style?: number }): Handle {
    const pts: Knot[] = [], spare: Knot[] = [], L = o.life ?? 0.16, c0 = rgb(o.color).map(v => v * HD(o.hdr ?? 2)) as V3, c1 = rgb(o.color2 ?? o.color).map(v => v * HD(o.hdr ?? 2)) as V3; let left = o.dur; const h: Handle = { alive: true, kill: () => { left = 0; } };
    this.lines.push({ step: (dt, s) => { left -= dt; if (left > 0) { const g = o.get(); if (g) pts.push(knot(spare, g[0], g[1], this.time)); } while (pts.length && this.time - pts[0].t > L) spare.push(pts.shift()!); const N = pts.length, m = N < 14 ? 5 : 3; if (N > 1) { const n = this.smooth(pts, 'a', m, EDGE_A); this.smooth(pts, 'b', m, EDGE_B); for (let i = 0; i < n; i++) { const a = EDGE_A[i], b = EDGE_B[i], f = i / m, i0 = Math.min(N - 1, Math.floor(f)), i1 = Math.min(N - 1, i0 + 1), k = 1 - (this.time - lerp(pts[i0].t, pts[i1].t, f - i0)) / L; s.seg(i, a[0], a[1], a[2], b[0], b[1], b[2], i / n * 2, o.style ?? 1, o.add ?? 1, between(SHADE, c1, c0, k), (o.a ?? 1) * k * k * (i / (n - 1) * 0.6 + 0.4), i > 0); } } h.alive = left > 0 || N > 1; return h.alive; } }); return h;
  }
  /** camera-facing tail following a point */
  ribbon(o: { get: () => V3 | null; width: number; life?: number; color: Col; color2?: Col; hdr?: number; a?: number; add?: number; style?: number; taper?: number }): Handle {
    const pts: Knot[] = [], spare: Knot[] = [], L = o.life ?? 0.3, c0 = rgb(o.color).map(v => v * HD(o.hdr ?? 2)) as V3, c1 = rgb(o.color2 ?? o.color).map(v => v * HD(o.hdr ?? 2)) as V3; let on = true, N = 0, m = 1, grown = 1; const h: Handle = { alive: true, kill: () => { on = false; } };
    const look = (i: number) => { const f = i / m, i0 = Math.min(N - 1, Math.floor(f)), i1 = Math.min(N - 1, i0 + 1), k = 1 - (this.time - lerp(pts[i0].t, pts[i1].t, f - i0)) / L; AT.w = o.width * grown * (o.taper === 0 ? 1 : 0.15 + 0.85 * k); AT.a = (o.a ?? 1) * k; AT.c = between(SHADE, c1, c0, k); };
    this.lines.push({ step: (_dt, s, cam) => { if (on) { const g = o.get(); if (g) { const l = pts[pts.length - 1]; if (!l || Math.hypot(l.a[0] - g[0], l.a[1] - g[1], l.a[2] - g[2]) > 0.04) pts.push(knot(spare, g, g, this.time)); else l.t = this.time; } else on = false; } while (pts.length && this.time - pts[0].t > L) spare.push(pts.shift()!); N = pts.length; m = N < 16 ? 5 : N < 40 ? 3 : 2; let run = 0; for (let i = 1; i < N && run < o.width * 3; i++) run += Math.hypot(pts[i].a[0] - pts[i - 1].a[0], pts[i].a[1] - pts[i - 1].a[1], pts[i].a[2] - pts[i - 1].a[2]); grown = Math.min(1, run / (o.width * 3 + 1e-6)); if (N > 1) this.poly(s, cam, EDGE_A, this.smooth(pts, 'a', m, EDGE_A), look, o.style ?? 0, o.add ?? 1); h.alive = on || pts.length > 1; return h.alive; } }); return h;
  }
  /** a strip that faces the camera, along the first n points of P. look(i) tells how it looks at the i-th, see AT */
  private poly(s: Strips, cam: THREE.Vector3, P: V3[], n: number, look: (i: number) => void, style: number, add: number) { if (n < 2) return; let u = 0; for (let i = 0; i < n; i++) { const p = P[i], a = P[Math.max(0, i - 1)], b = P[Math.min(n - 1, i + 1)], tx = b[0] - a[0], ty = b[1] - a[1], tz = b[2] - a[2], vx = cam.x - p[0], vy = cam.y - p[1], vz = cam.z - p[2]; let sx = ty * vz - tz * vy, sy = tz * vx - tx * vz, sz = tx * vy - ty * vx; const l = Math.hypot(sx, sy, sz) || 1; look(i); const w = AT.w; sx *= w / l / 2; sy *= w / l / 2; sz *= w / l / 2; if (i) u += Math.hypot(p[0] - P[i - 1][0], p[1] - P[i - 1][1], p[2] - P[i - 1][2]) * 0.5; s.seg(i, p[0] - sx, p[1] - sy, p[2] - sz, p[0] + sx, p[1] + sy, p[2] + sz, u, style, add, AT.c, AT.a, i > 0); } }
  /** lightning between two points (or point getters) */
  bolt(o: { from: P3; to: P3; width?: number; color: Col; hdr?: number; jag?: number; life?: number; forks?: number; rate?: number; a?: number; arc?: number }): Handle {
    const L = o.life ?? 0.18, c = rgb(o.color).map(v => v * HD(o.hdr ?? 4)) as V3; let t = 0, next = 0, i = 0, n = 0, k = 1; /* i = the branch being drawn, n = its points, k = strength */ const P: V3[][] = [[]], W = o.width ?? 0.22, h: Handle = { alive: true, kill: () => { t = L; } };
    const gen = (r: V3[], a: V3, b: V3, j: number, n: number) => { const d = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]); for (let i = 0; i <= n; i++) { const k = i / n, w = Math.sin(k * Math.PI) ** 0.6 * j * d * 0.12; put(point(r, i), a[0] + (b[0] - a[0]) * k + rnd(-w, w), a[1] + (b[1] - a[1]) * k + rnd(-w, w) + Math.sin(k * Math.PI) * (o.arc ?? 0), a[2] + (b[2] - a[2]) * k + rnd(-w, w)); } r.length = n + 1; };
    const glow = (j: number) => { AT.w = W * (i ? 0.5 : 1) * (1 - 0.4 * j / n) * 2.2; AT.a = k * 0.5; AT.c = c; }, core = (j: number) => { AT.w = W * (i ? 0.4 : 1) * (1 - 0.3 * j / n) * 0.7; AT.a = k * 1.4; AT.c = c; };
    this.lines.push({ step: (dt, s, cam) => { t += dt; if (t >= L) { h.alive = false; return false; } if (t >= next) { next = t + (o.rate ?? 0.045); const a = pt(o.from), b = pt(o.to); if (!a || !b) { h.alive = false; return false; } const d = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), n = Math.max(5, Math.min(18, Math.round(d * 1.7))); gen(P[0], a, b, o.jag ?? 1, n); for (let f = 1; f <= (o.forks ?? 1); f++) { const q = P[0][1 + ((Math.random() * (n - 2)) | 0)], l = d * rnd(0.12, 0.3); gen(P[f] ??= [], q, put(END, q[0] + rnd(-l, l), Math.max(0.05, q[1] + rnd(-l, l * 0.5)), q[2] + rnd(-l, l)), 1.4, 4); } } k = (o.a ?? 1) * (1 - t / L) ** 0.5; for (i = 0; i < P.length; i++) { n = P[i].length; this.poly(s, cam, P[i], n, glow, 0, 1); this.poly(s, cam, P[i], n, core, 2, 1); } return true; } }); return h;
  }
  /** steady energy beam; endpoints can move */
  beam(o: { from: P3; to: P3; width: number; color: Col; color2?: Col; hdr?: number; life?: number; a?: number; style?: number; fade?: number }): Handle {
    const c = rgb(o.color).map(v => v * HD(o.hdr ?? 2.6)) as V3, L = o.life ?? Infinity, fd = o.fade ?? 0.12; let t = 0, end = 0, k = 1; const h: Handle = { alive: true, kill: f => { if (!end) end = t + (f ?? fd); } }, look = () => { AT.w = o.width * (0.9 + 0.1 * Math.sin(t * 40)) * k; AT.a = (o.a ?? 1) * k; AT.c = c; };
    this.lines.push({ step: (dt, s, cam) => { t += dt; if (t >= L || (end && t >= end)) { h.alive = false; return false; } const a = pt(o.from), b = pt(o.to); if (!a || !b) { h.alive = false; return false; } k = Math.min(1, t / 0.06) * (end ? (end - t) / fd : 1) * (L === Infinity ? 1 : Math.min(1, (L - t) / fd)); const n = 8; for (let i = 0; i <= n; i++) between(point(EDGE_A, i), a, b, i / n); this.poly(s, cam, EDGE_A, n + 1, look, o.style ?? 4, 1); return true; } }); return h;
  }
  /** crescent slash hanging in the air. ang = facing (radians, engine convention: 0 = +Z, + toward +X), arc = total sweep in radians, dir 1/-1 = sweep direction */
  slash(o: { at: V3; ang: number; r: number; w?: number; arc?: number; dir?: number; tilt?: number; dur?: number; life?: number; color: Col; color2?: Col; hdr?: number; a?: number; add?: number; style?: number }): Handle {
    const c0 = rgb(o.color).map(v => v * HD(o.hdr ?? 2.2)) as V3, c1 = rgb(o.color2 ?? o.color).map(v => v * HD(o.hdr ?? 2.2)) as V3, A = o.arc ?? 2.2, D = o.dur ?? 0.1, L = o.life ?? 0.24, d = o.dir ?? 1, w = o.w ?? o.r * 0.45, tl = o.tilt ?? 0; let t = 0; const h: Handle = { alive: true, kill: () => { t = 9; } };
    this.lines.push({ step: (dt, s) => { t += dt; if (t >= L) { h.alive = false; return false; } const head = clamp01(t / D), tail = clamp01((t - D * 0.5) / (L - D * 0.5)) ** 1.5, n = 22; for (let i = 0; i <= n; i++) { const u = i / n, q = tail + (head - tail) * u, an = o.ang + d * A * (q - 0.5), sx = Math.sin(an), cz = Math.cos(an), ww = w * Math.sin(Math.PI * (0.08 + 0.92 * u)) ** 0.7 * (1 - t / L * 0.4), y = Math.sin(an - o.ang) * tl; s.seg(i, o.at[0] + sx * (o.r - ww), o.at[1] + y * (o.r - ww), o.at[2] + cz * (o.r - ww), o.at[0] + sx * o.r, o.at[1] + y * o.r, o.at[2] + cz * o.r, u * 2, o.style ?? 1, o.add ?? 1, between(SHADE, c1, c0, u), (o.a ?? 1) * (0.25 + 0.75 * u) * (1 - (t / L) ** 3), i > 0); } return true; } }); return h;
  }
  /** a quick dynamic light. get() makes it follow */
  light(o: { at?: V3; get?: () => V3 | null; color: Col; i?: number; r?: number; life?: number; flicker?: number }): Handle {
    let b = this.lights[0], bs = Infinity; for (const l of this.lights) { const s = l.t >= l.life ? -1 : l.i * (1 - l.t / l.life); if (s < bs) { bs = s; b = l; } } const c = rgb(o.color); b.l.color.setRGB(c[0], c[1], c[2]); b.i = (o.i ?? 30) * 0.55; /* enough to colour the scene, not to bleach whoever stands next to it */ b.l.distance = o.r ?? 9; b.t = 0; b.life = o.life ?? 0.35; b.f = o.get ?? null; b.flick = o.flicker ?? 0; const p = o.at ?? o.get?.() ?? [0, 2, 0]; b.l.position.set(p[0], p[1], p[2]); const h: Handle = { alive: true, kill: f => { if (h.alive) { h.alive = false; b.life = b.t + (f ?? 0.15); } } }; return h;
  }
  /** throw or place a sculpted model (any built model name). up() runs every frame */
  prop(model: string, o: { at: V3; yaw?: number; pitch?: number; roll?: number; scale?: number; vel?: V3; spin?: V3; grav?: number; bounce?: number; life?: number; fade?: number; clip?: string; rate?: number; tint?: [number, number, number, number]; heat?: number; frost?: number; team?: number; up?: (i: PropInst, dt: number) => void }): PropHandle {
    const i: PropInst = { at: [...o.at] as V3, yaw: o.yaw ?? 0, pitch: o.pitch ?? 0, roll: o.roll ?? 0, scale: o.scale ?? 1, squash: 1, dissolve: 0, heat: o.heat ?? 0, frost: o.frost ?? 0, flash: 0, team: o.team ?? 0, tint: o.tint ?? [1, 1, 1, 0], vel: o.vel ?? [0, 0, 0], spin: o.spin ?? [0, 0, 0], clip: o.clip ?? '', clipT: 0, rate: o.rate ?? 1, hidden: false, t: 0 };
    const h: PropHandle = { alive: true, i, kill: (f = 0.25) => { if (!q.dead) { q.dead = Math.max(0.001, f); } } }, q = { m: model, i, life: o.life ?? 1, grav: o.grav ?? 0, bounce: o.bounce ?? 0, fade: o.fade ?? 0.3, h, dead: 0, deadT: 0, up: o.up }; this.props.push(q); return h;
  }
  after(sec: number, f: () => void) { this.timers.push({ t: sec, f, mine: this.mine }); }
  /** run f(dt, t) each frame until it returns false */
  tick(f: (dt: number, t: number) => boolean | void) { this.ticks.push({ f, t: 0 }); }
  /** camera shake, 0..1. Falls off with distance from the camera focus */
  shake(a: number, at?: V3) { if (!this.mine) a *= 0.5; if (at) { const d = Math.hypot(at[0] - this.focus.x, at[2] - this.focus.z); a *= Math.max(0, 1 - d / 26); } this.shakeAmt = Math.min(1, Math.max(this.shakeAmt, a)); }
  flash(c: Col, a = 0.25, dur = 0.25) { this.flashC = rgb(c); this.flashA = Math.max(this.flashA, a); this.flashD = dur; }
  /** freeze the figures for a few ms on huge hits, never the effects: the flash of a blow is what there is to see while everybody stands still. Other people's blows do not stop your battle */
  hitstop(ms: number) { if (this.mine) this.stop = Math.max(this.stop, ms / 1000); }
  /** what is being drawn right now comes from you, or from nobody in particular */ mine = true;
  /** one broken effect must never take the picture down with it: it is dropped, the rest plays on */
  bad = 0; private try<T>(f: () => T, or?: T): T | undefined { try { return f(); } catch (e) { this.oops(e); return or; } } private oops(e: unknown) { if (this.bad++ < 8) console.error(e); }
  update(dt: number, time: number, cam: THREE.Camera) {
    this.time = time; this.camPos.setFromMatrixPosition(cam.matrixWorld); for (let i = 0; i < this.timers.length; i++) { const t = this.timers[i]; if ((t.t -= dt) <= 0) { this.timers.splice(i--, 1); this.mine = t.mine; this.try(t.f); this.mine = true; } } for (let i = 0; i < this.ticks.length; i++) { const t = this.ticks[i]; t.t += dt; let on: boolean | void = false; try { on = t.f(dt, t.t); } catch (e) { this.oops(e); } if (on === false) this.ticks.splice(i--, 1); }
    for (let k = 0; k < this.props.length; k++) { const q = this.props[k], i = q.i; i.t += dt; i.clipT += dt * i.rate; if (q.dead) q.deadT += dt; const left = q.dead ? q.dead - q.deadT : q.life - i.t, fd = q.dead || q.fade; if (left <= 0) { q.h.alive = false; this.props.splice(k--, 1); continue; } i.vel[1] -= q.grav * dt; for (let j = 0; j < 3; j++) i.at[j] += i.vel[j] * dt; i.yaw += i.spin[1] * dt; i.pitch += i.spin[0] * dt; i.roll += i.spin[2] * dt; if (q.bounce && i.at[1] < 0 && i.vel[1] < 0 && Math.abs(i.at[0]) > 8.4 && Math.abs(i.at[0]) < 27.6) { i.at[1] = 0; i.vel[1] *= -q.bounce; i.vel[0] *= 0.6; i.vel[2] *= 0.6; i.spin = /* rare: only when it hits the ground, and the old one may be shared */ [i.spin[0] * 0.5, i.spin[1] * 0.5, i.spin[2] * 0.5]; } if (q.up) try { q.up(i, dt); } catch (e) { this.oops(e); } const ds = i.dissolve; if (left < fd) i.dissolve = Math.max(ds, 1 - left / fd); if (!i.hidden) this.drawProp?.(q.m, i); i.dissolve = ds; }
    this.parts.update(dt, time); this.decals.update(dt, time); for (const k in this.solids) this.solids[k].update(dt, time); this.strips.begin(); for (let i = 0; i < this.lines.length; i++) { let on = false; try { on = this.lines[i].step(dt, this.strips, this.camPos); } catch (e) { this.oops(e); } if (!on) this.lines.splice(i--, 1); } this.strips.end(time);
    for (const l of this.lights) { l.t += dt; if (l.t >= l.life) { l.l.intensity = 0; continue; } if (l.f) { const p = this.try(l.f, null); if (p) l.l.position.set(p[0], p[1], p[2]); else l.life = Math.min(l.life, l.t + 0.1); } const q = l.l.position; if (!(Math.abs(q.x) + Math.abs(q.y) + Math.abs(q.z) < 1e4)) { l.life = 0; l.l.intensity = 0; q.set(0, -50, 0); continue; } const k = 1 - l.t / l.life; l.l.intensity = l.i * (l.life > 1 ? Math.min(1, k * l.life / 0.4) : k * k) * (1 - l.flick * Math.random()); }
    this.shakeAmt = Math.max(0, this.shakeAmt - dt * (1.2 + this.shakeAmt * 2.2)); this.flashA = Math.max(0, this.flashA - dt / Math.max(0.05, this.flashD) * 0.6); this.aberr = Math.max(0, this.aberr - dt * 0.03);
  }
  clear() { this.parts.n = 0; this.lines.length = 0; this.timers.length = 0; this.ticks.length = 0; this.props.length = 0; this.decals.L.length = 0; for (const k in this.solids) this.solids[k].L.length = 0; for (const l of this.lights) l.life = 0; }
}
