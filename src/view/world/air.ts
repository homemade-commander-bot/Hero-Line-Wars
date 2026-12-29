// Fire, glow, smoke, embers, petals, ash, mist, light shafts, portals, healing water, the Clash ward and the crows. All motion lives in the shaders.
import * as THREE from 'three';
import { env } from './env';
import { FOUNT_Z, LANE, SPAWN_Z } from '../space';

const PRE = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor, side: THREE.DoubleSide } as const; // rgb is added, alpha hides: one blend state for light and smoke
const base = () => ({ uTime: env.uTime, uNoise: env.uNoise, uTorch: env.uTorch, uFlick: env.uFlick, uClash: env.uClash, uNight: env.uNight, uFair: env.uFair });
const quadGeo = () => { const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); return g; };
const mesh = (g: THREE.BufferGeometry, m: THREE.Material, name: string, order: number) => { const x = new THREE.Mesh(g, m); x.frustumCulled = false; x.name = name; x.renderOrder = order; x.matrixAutoUpdate = false; return x; };

/** kinds: 0 torch flame, 1 bonfire flame, 2 glow, 3 smoke puff, 4 healing mote, 5 rising spark */
export class Fires {
  mesh: THREE.Mesh; private P: number[] = []; private S: number[] = []; private C: number[] = []; private k!: THREE.InstancedBufferAttribute; n = 0;
  add(kind: number, x: number, y: number, z: number, size: number, k: number, r = 1, g = 0.45, b = 0.12) { this.P.push(x, y, z, size); this.S.push(kind, (Math.abs(x * 12.9 + z * 78.2 + y * 3.1 + this.n * 0.618) % 1), k, 0); this.C.push(r, g, b); return this.n++; }
  /** a whole fire: flame, halo, sparks and (optionally) smoke; returns its first slot and length for set() */
  fire(x: number, y: number, z: number, s: number, k: number, o: { smoke?: number; big?: boolean; r?: number; g?: number; b?: number } = {}): [number, number] { const a = this.n, c = [o.r ?? 1, o.g ?? 0.46, o.b ?? 0.13] as const; this.add(o.big ? 1 : 0, x, y, z, s, k, ...c); this.add(2, x, y + s * 0.35, z, s * 3.2, k * 0.15, ...c); this.add(5, x, y, z, s * 0.09, k, ...c); this.add(5, x, y, z, s * 0.07, k, ...c); for (let i = 0; i < (o.smoke ?? 0); i++) this.add(3, x, y + s * 0.5, z, s * 1.5, k * 0.5, 0.055, 0.05, 0.055); return [a, this.n - a]; }
  set(h: [number, number], k: number) { const a = this.k.array as Float32Array; for (let i = h[0]; i < h[0] + h[1]; i++) a[i * 4 + 3] = k; this.k.needsUpdate = true; }
  build() {
    const g = quadGeo(); g.setAttribute('iP', new THREE.InstancedBufferAttribute(new Float32Array(this.P), 4)); this.k = new THREE.InstancedBufferAttribute(new Float32Array(this.S), 4); for (let i = 0; i < this.n; i++) (this.k.array as Float32Array)[i * 4 + 3] = 1; g.setAttribute('iS', this.k); g.setAttribute('iC', new THREE.InstancedBufferAttribute(new Float32Array(this.C), 3)); g.instanceCount = this.n;
    const m = new THREE.ShaderMaterial({ ...PRE, uniforms: base(), vertexShader: /* glsl */`attribute vec4 iP,iS; attribute vec3 iC; uniform float uTime,uTorch; varying vec2 q; varying vec4 K; varying vec3 C;
      void main(){ q=position.xy; float kind=iS.x,ph=iS.y,k=iS.z*iS.w; vec3 p=iP.xyz; float s=iP.w; vec3 R=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]),U=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]); vec2 o=q*s; float a=1.; 
        if(kind<1.5){ U=normalize(mix(U,vec3(0,1,0),.55)); o*=vec2(kind<.5?.60:.98,1.); o.y+=s*.72; } else if(kind<2.5){ a=.9+.1*sin(uTime*9.+ph*40.); }
        else if(kind<3.5){ float t=fract(uTime*.16+ph); p+=vec3(.9*t+.25*sin(t*6.+ph*9.),t*4.2*s*.55,-.5*t); o*=.45+t*1.5; float r=ph*6.+t*1.6; o=mat2(cos(r),sin(r),-sin(r),cos(r))*o; a=smoothstep(0.,.18,t)*(1.-t); }
        else if(kind<4.5){ float t=fract(uTime*.22+ph); float an=ph*44.+uTime*.6; p+=vec3(cos(an)*(.9-.4*t),t*1.9,sin(an)*(.9-.4*t)); a=sin(t*3.1416); }
        else { float t=fract(uTime*(.5+.3*ph)+ph*7.); float an=ph*90.+floor(uTime*(.5+.3*ph)+ph*7.)*2.4; p+=vec3(cos(an)*.35*t+.25*t*t,t*2.1+.2,sin(an)*.3*t); a=(1.-t)*1.4; }
        K=vec4(kind,ph,k*a*smoothstep(1.2,5.,-(viewMatrix*vec4(p,1.)).z),s); /* a camera that swings past a fire does not fly through a wall of light */ C=iC; gl_Position=projectionMatrix*viewMatrix*vec4(p+R*o.x+U*o.y,1.); if(k<.004) gl_Position=vec4(2.,2.,2.,1.); }`,
      fragmentShader: /* glsl */`uniform sampler2D uNoise; uniform float uTime,uTorch; varying vec2 q; varying vec4 K; varying vec3 C;
      void main(){ float k=K.z; vec4 c=vec4(0.); if(K.x<1.5){ float big=step(.5,K.x); float y=q.y*.5+.5; vec2 n=texture2D(uNoise,vec2(q.x*.16+K.y*3.,q.y*.13-uTime*(.42+.1*big)+K.y)).rg-.5; float x=q.x+n.x*(1.1+1.5*big)*y+(n.y)*(.5+.6*big)*y; float w=mix(.62,.05,pow(max(y,0.),.8))*(1.+.15*big); float body=1.-smoothstep(w*.35,w,abs(x)); body*=smoothstep(0.,.10,y)*(1.-smoothstep(.58+n.y*(.6+.7*big),.98,y)); float core=1.-smoothstep(0.,w*.55,abs(x)); core*=1.-smoothstep(.15,.62,y); vec3 f=mix(C*vec3(1.,.42,.35),C*vec3(1.1,1.05,1.),body)*body*1.15+vec3(1.,.74,.34)*core*body*1.15; c.rgb=f*k*uTorch; c.a=body*.25*k; }
        else if(K.x<2.5){ float d=length(q); float g=pow(max(1.-d,0.),2.6); c.rgb=C*g*k*uTorch; }
        else if(K.x<3.5){ float d=length(q); float n=texture2D(uNoise,q*.22+K.y*5.).r; float a=smoothstep(1.,.15,d+(n-.5)*.9)*k; c=vec4(C*(.6+n)*a,a*.8); }
        else { float d=length(q); float g=smoothstep(1.,0.,d); g*=g; c.rgb=C*g*k*(K.x<4.5?1.5:3.); }
        gl_FragColor=c; }` });
    this.mesh = mesh(g, m, 'fires', 20); this.P = []; this.S = []; this.C = []; return this.mesh;
  }
}

/** petals over Dawnhold, ash over Duskreach, embers above the magma, fireflies at night: a box of motes that follows the camera */
export function motes(n: number): { mesh: THREE.Mesh; u: any } {
  const g = quadGeo(), a = new Float32Array(n * 4); let s = 11; const R = () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; for (let i = 0; i < n * 4; i++) a[i] = R(); g.setAttribute('iR', new THREE.InstancedBufferAttribute(a, 4)); g.instanceCount = n; const u = { ...base(), uCam: { value: new THREE.Vector2() } };
  const m = new THREE.ShaderMaterial({ ...PRE, uniforms: u, vertexShader: /* glsl */`attribute vec4 iR; uniform float uTime,uClash,uNight,uFair; uniform vec2 uCam; varying vec2 q; varying vec4 C; 
    void main(){ q=position.xy; vec3 B=vec3(46.,13.,36.); float ember=step(.62,iR.w); float t=uTime; vec3 p; float s,a;
      if(ember>.5){ vec3 E=vec3(17.,21.,40.); p=vec3((iR.x-.5)*E.x,mod(iR.y*E.y+t*(1.1+1.5*iR.z),E.y)-15.,0.); p.z=uCam.y+mod(iR.z*E.z-uCam.y+t*.1,E.z)-E.z*.5; p.x+=sin(t*.9+iR.x*40.)*.8+sin(t*.37+iR.y*20.)*1.4; float h=(p.y+15.)/E.y; a=smoothstep(0.,.1,h)*(1.-smoothstep(.55,1.,h))*(.55+.45*sin(t*7.+iR.y*50.)); s=.035+.05*iR.x*iR.x; C=vec4(vec3(1.,.36,.07)*3.2*a*(1.+uClash),0.); }
      else { p=vec3(iR.x*B.x+t*(.55+.5*iR.w),mod(iR.y*B.y-t*(.55+.6*iR.z),B.y),iR.z*B.z-t*.3); p.x=uCam.x+mod(p.x-uCam.x,B.x)-B.x*.5; p.z=uCam.y-2.+mod(p.z-uCam.y,B.z)-B.z*.5; p.x+=sin(t*1.3+iR.x*30.)*.5; p.z+=cos(t*1.1+iR.z*30.)*.4; float dusk=smoothstep(-4.,4.,p.x); float chasm=1.-smoothstep(7.5,10.5,abs(p.x)); a=smoothstep(0.,.8,p.y)*smoothstep(B.y,B.y-2.5,p.y)*(1.-chasm); float keep=step(iR.w,.42)+dusk*.6; a*=min(keep,1.); vec3 petal=mix(vec3(.46,.22,.25),vec3(.52,.38,.32),iR.y),ash=vec3(.15,.14,.16); vec3 c=mix(petal,ash,dusk); s=mix(.055+.03*iR.x,.026+.03*iR.x,dusk); a*=mix(.85,.6,dusk)*(1.-uNight*.55)*uFair; C=vec4(c*a,a);
        if(iR.x*7.<uNight*1.4*step(.5,fract(iR.y*9.))){ C=vec4(mix(vec3(.75,1.,.35),vec3(1.,.35,.6),dusk)*2.2*pow(max(.5+.5*sin(t*1.7+iR.z*60.),0.),3.),0.); s=.05; } }
      float r=t*(1.5+iR.z*2.)+iR.x*20.; vec2 o=q*s; o.y*=ember>.5?1.:(.35+.65*abs(sin(r*.8))); o=mat2(cos(r),sin(r),-sin(r),cos(r))*o; vec4 v=viewMatrix*vec4(p,1.); v.xy+=o; gl_Position=projectionMatrix*v; if(a<.01) gl_Position=vec4(2.,2.,2.,1.); }`,
    fragmentShader: 'varying vec2 q; varying vec4 C; void main(){ float d=length(q*vec2(1.,1.15)); float a=smoothstep(1.,.55,d); gl_FragColor=C*a; }' });
  return { mesh: mesh(g, m, 'motes', 22), u };
}

/** rain with its splashes on the road, or snow: one box of quads that follows the camera, all motion in the shader */
export function weather(n: number): { mesh: THREE.Mesh; u: any } {
  const g = quadGeo(), a = new Float32Array(n * 4); let s = 77; const R = () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; for (let i = 0; i < n * 4; i++) a[i] = R(); g.setAttribute('iR', new THREE.InstancedBufferAttribute(a, 4)); g.instanceCount = n; const u = { ...base(), uCam: { value: new THREE.Vector2() }, uRain: { value: 1 } };
  const m = new THREE.ShaderMaterial({ ...PRE, uniforms: u, vertexShader: /* glsl */`attribute vec4 iR; uniform float uTime,uRain,uClash; uniform vec2 uCam; varying vec2 q; varying vec4 C;
    void main(){ q=position.xy; float t=uTime; vec4 v; C=vec4(0.); vec3 B=vec3(46.,20.,36.); vec2 lo=uCam+vec2(0.,-3.);
      if(uRain>.5&&iR.w>.74){ /* where a drop lands: a small crown that opens and is gone */ float T=.34,k=t/T+iR.x*17.,c=floor(k),f=k-c; vec2 h=fract(vec2(iR.x*7.13+c*.618,iR.y*5.71+c*.381)); vec3 p=vec3(uCam.x+(h.x-.5)*B.x*.86,.05,lo.y+(h.y-.5)*B.z*.9); float r=.05+.13*f,x=abs(p.x),on=max(step(8.9,x)*step(x,27.2),step(length(p.xz-vec2(0.,.8)),7.4)); p.xz+=q*r; v=viewMatrix*vec4(p,1.); C=vec4(vec3(.50,.60,.74)*(.30+.34*iR.z)*on,3.+f); }
      else if(uRain>.5){ vec3 d=vec3(-.17,-1.,.05); float sp=25.+7.*iR.z,y=mod(iR.y*B.y-t*sp,B.y); vec3 p=vec3(uCam.x+mod(iR.x*B.x-uCam.x,B.x)-B.x*.5,y,lo.y+mod(iR.z*B.z-lo.y,B.z)-B.z*.5); p.xz-=d.xz*y; v=viewMatrix*vec4(p,1.); vec3 ax=(viewMatrix*vec4(d,0.)).xyz; vec2 w=normalize(vec2(-ax.y,ax.x)); v.xyz+=ax*q.y*(.5+.45*iR.w); v.xy+=w*q.x*.017*(-v.z*.034); float a=smoothstep(0.,1.,y)*smoothstep(B.y,B.y-4.,y)*(.17+.22*iR.w); C=vec4(vec3(.62,.72,.88)*a,1.); }
      else { float sp=1.05+.9*iR.z,y=mod(iR.y*B.y-t*sp,B.y); vec3 p=vec3(iR.x*B.x-t*(.35+.3*iR.w)+sin(t*(.6+iR.z)+iR.x*40.)*.55,y,iR.z*B.z+t*.12+cos(t*(.5+iR.w)+iR.y*40.)*.5); p.x=uCam.x+mod(p.x-uCam.x,B.x)-B.x*.5; p.z=lo.y+mod(p.z-lo.y,B.z)-B.z*.5; v=viewMatrix*vec4(p,1.); v.xy+=q*(.026+.045*iR.w*iR.w); float ch=1.-smoothstep(7.,10.,abs(p.x)); float a=smoothstep(0.,.5,y)*smoothstep(B.y,B.y-2.5,y)*(1.-ch*.85)*(.45+.5*iR.w); C=vec4(vec3(.86,.92,1.)*a*.8,5.); }
      gl_Position=projectionMatrix*v; if(C.r<.004) gl_Position=vec4(2.,2.,2.,1.); }`,
    fragmentShader: 'varying vec2 q; varying vec4 C; void main(){ float a; if(C.a>4.5) a=smoothstep(1.,.25,length(q)); else if(C.a>2.5){ float r=length(q),f=1.-(C.a-3.); a=f*(smoothstep(.36,0.,abs(r-.6))*.55+smoothstep(.55,0.,r)*f*f); } else a=(1.-abs(q.x))*(1.-q.y*q.y); gl_FragColor=vec4(C.rgb*a,C.a>4.5?a*C.r*.75:0.); }' });
  return { mesh: mesh(g, m, 'weather', 23), u };
}

/** slow sheets of mist in the gorges and warm shafts of light across the lanes */
export function mist(): THREE.Mesh {
  const P: number[] = [], U: number[] = [], I: number[] = []; let n = 0; const quad = (v: number[][], k: number, kind: number) => { for (let i = 0; i < 4; i++) { P.push(...v[i]); U.push(i === 1 || i === 2 ? 1 : 0, i > 1 ? 1 : 0, k, kind); } I.push(n, n + 1, n + 2, n, n + 2, n + 3); n += 4; };
  for (const s of [-1, 1]) { for (const [y, x0, x1, k] of [[-3.4, 28.6, 42, 0.34], [-6.2, 28, 40, 0.55], [-9.4, 27.6, 39, 0.8]]) quad([[x0 * s, y, 34], [x1 * s, y, 34], [x1 * s, y, -46], [x0 * s, y, -46]], k, s < 0 ? 0 : 1); quad([[27 * s, 0.6, -21.5], [9 * s, 0.6, -21.5], [9 * s, 1.6, -40], [27 * s, 1.6, -40]], 0.5, s < 0 ? 0 : 1); }
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const z = -13 + i * 8.6, w = 1.7 + (i % 3) * 0.7; quad([[31 * s, 13, z + 3.4], [31 * s, 13, z + 3.4 + w], [15.5 * s, 0, z - 5 + w * 1.7], [15.5 * s, 0, z - 5]], 0.10, s < 0 ? 2 : 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); g.setAttribute('aU', new THREE.BufferAttribute(new Float32Array(U), 4)); g.setIndex(I);
  const m = new THREE.ShaderMaterial({ ...PRE, uniforms: { ...base(), uMist: env.uMist }, vertexShader: 'attribute vec4 aU; varying vec4 u; varying vec3 w; void main(){ u=aU; w=position; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }',
    fragmentShader: /* glsl */`varying vec4 u; varying vec3 w; uniform sampler2D uNoise; uniform float uTime,uNight,uClash,uFair; uniform vec3 uMist[2]; void main(){ if(u.w<1.5){ vec2 p=w.xz*.02; float n=texture2D(uNoise,p+uTime*vec2(.0035,.0018)).r*.6+texture2D(uNoise,p*2.3-uTime*vec2(.004,-.002)).g*.4; float a=smoothstep(.36,.72,n)*u.z; a*=smoothstep(0.,.22,u.x)*smoothstep(1.,.7,u.x)*smoothstep(0.,.12,u.y)*smoothstep(1.,.88,u.y); vec3 c=(u.w<.5?uMist[0]:uMist[1])*(1.5+1.3*n); gl_FragColor=vec4(c*a,a*.8); }
      else { float n=texture2D(uNoise,vec2(u.x*.10+u.y*.01+uTime*.006,w.z*.013)).r; float a=pow(max(sin(u.x*3.1416),0.),1.6)*smoothstep(0.,.25,u.y)*smoothstep(1.,.45,u.y)*smoothstep(.32,.7,n)*u.z*(1.-uNight*.85)*(1.-uClash*.7)*uFair; gl_FragColor=vec4((u.w<2.5?vec3(1.,.74,.42):vec3(.85,.45,.62))*a,0.); } }` });
  return mesh(g, m, 'mist', 18);
}

/** both gates' portals; charge winds the vortex up, flare bursts when a warband marches */
export function portals(): { mesh: THREE.Mesh; u: any } {
  const P: number[] = [], U: number[] = [], I: number[] = [], N = 40; let n = 0; for (const l of [0, 1]) { const cx = (LANE[l].x0 + LANE[l].x1) / 2; P.push(cx, 3.25, SPAWN_Z); U.push(0, 0, l); for (let i = 0; i <= N; i++) { const a = i / N * Math.PI * 2; P.push(cx + Math.cos(a) * 2.95, 3.25 + Math.sin(a) * 2.95, SPAWN_Z); U.push(Math.cos(a), Math.sin(a), l); if (i) I.push(n, n + i, n + i + 1); } n += N + 2; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); g.setAttribute('aU', new THREE.BufferAttribute(new Float32Array(U), 3)); g.setIndex(I); const u = { ...base(), uGate: { value: new THREE.Vector4(0, 0, 0, 0) } };
  const m = new THREE.ShaderMaterial({ ...PRE, uniforms: u, vertexShader: 'attribute vec3 aU; varying vec3 u; void main(){ u=aU; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }',
    fragmentShader: /* glsl */`varying vec3 u; uniform sampler2D uNoise; uniform float uTime; uniform vec4 uGate; void main(){ float ch=u.z<.5?uGate.x:uGate.y,fl=u.z<.5?uGate.z:uGate.w; float r=length(u.xy),a=atan(u.y,u.x); float sp=uTime*(.10+.34*ch*ch)+fl*.4; float tw=(1.-r)*(2.2+2.6*ch); float n=texture2D(uNoise,vec2(a/6.2832*2.+tw*.32+sp,r*.42-uTime*.05-fl*.3)).r; float n2=texture2D(uNoise,vec2(a/6.2832*4.+tw*.5+sp*1.7,r*.8-uTime*.11)).g; float arms=smoothstep(.46,.78,n*.62+n2*.42); vec3 lo=u.z<.5?vec3(.22,.012,.02):vec3(.012,.04,.24),mi=u.z<.5?vec3(1.,.13,.05):vec3(.10,.38,1.),hi=u.z<.5?vec3(1.,.66,.36):vec3(.62,.88,1.);
      float rim=smoothstep(.70,.99,r); float core=smoothstep(.55+.2*ch,0.,r); vec3 c=lo*(.55+.6*n)+mi*arms*(.55+1.0*ch)+mi*rim*rim*(.9+1.1*ch)+hi*core*core*(.10+.9*ch*ch)+hi*(arms*rim*arms*rim)*1.2; c+=(mi*.9+hi*1.4)*fl*(.5+arms*1.6); c+=hi*smoothstep(.06,.0,abs(r-(1.-fl)*1.05))*fl*2.5; float e=smoothstep(1.,.965,r); gl_FragColor=vec4(c*e,e*.94); }` });
  const x = mesh(g, m, 'portals', 6); return { mesh: x, u };
}

/** glowing water of the two healing fountains, and the ward that rises round the arena during a Clash */
export function waters(): THREE.Mesh {
  const P: number[] = [], U: number[] = [], I: number[] = []; let n = 0; const disc = (x: number, y: number, z: number, r: number, k: number) => { P.push(x, y, z); U.push(0, 0, k); for (let i = 0; i <= 28; i++) { const a = i / 28 * 6.28319; P.push(x + Math.cos(a) * r, y, z - Math.sin(a) * r); U.push(Math.cos(a), Math.sin(a), k); if (i) I.push(n, n + i, n + i + 1); } n += 30; };
  for (const x of [LANE[0].x0 + 2.1, LANE[1].x1 - 2.1]) { disc(x, 0.46, FOUNT_Z, 1.2, 0); disc(x, 1.36, FOUNT_Z, 0.6, 1); }
  const N = 64; for (let i = 0; i <= N; i++) { const a = i / N * 6.28319, c = Math.cos(a) * 8.72, s = Math.sin(a) * 8.72; P.push(c, 0.1, s, c * 1.02, 3.4, s * 1.02); U.push(i / N, 0, 2, i / N, 1, 2); if (i) { const q = n + i * 2; I.push(q - 2, q, q + 1, q - 2, q + 1, q - 1); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); g.setAttribute('aU', new THREE.BufferAttribute(new Float32Array(U), 3)); g.setIndex(I);
  const m = new THREE.ShaderMaterial({ ...PRE, uniforms: base(), vertexShader: 'attribute vec3 aU; varying vec3 u; varying vec3 w; void main(){ u=aU; w=position; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }',
    fragmentShader: /* glsl */`varying vec3 u; varying vec3 w; uniform sampler2D uNoise; uniform float uTime,uClash; void main(){ if(u.z>1.5){ if(uClash<.01) discard; float n=texture2D(uNoise,vec2(u.x*5.+uTime*.03,u.y*.25-uTime*.16)).r; float a=pow(clamp(1.-u.y,0.,1.),2.2)*smoothstep(.34,.75,n)*uClash; float line=smoothstep(.06,.0,u.y)*uClash; vec3 c=mix(vec3(1.,.62,.24),vec3(1.,.12,.07),smoothstep(-3.,3.,w.x)); gl_FragColor=vec4(c*(a*1.1+line*1.2),0.); return; }
      float r=length(u.xy); float n=texture2D(uNoise,u.xy*.13+uTime*vec2(.02,.014)).r,n2=texture2D(uNoise,u.xy*.21-uTime*vec2(.016,.024)).g; float ca=pow(max(1.-abs(n+n2-1.)*2.6,0.),4.); float ring=.5+.5*sin(r*24.-uTime*4.2); vec3 c=vec3(.02,.17,.19)+vec3(.10,.75,.72)*max(ca,0.)*.75+vec3(.3,1.,.92)*pow(max(ring,0.),8.)*(1.-r)*.35; c+=vec3(.5,1.,.95)*smoothstep(.86,1.,r)*.22; float e=smoothstep(1.,.95,r); gl_FragColor=vec4(c*e,.86*e); }` });
  return mesh(g, m, 'waters', 5);
}

/** crows idling on walls and branches; startle() sends them up for a while */
export class Crows {
  mesh: THREE.Mesh; private a: THREE.InstancedBufferAttribute; private b: THREE.InstancedBufferAttribute;
  constructor(spots: number[][]) {
    const g = new THREE.InstancedBufferGeometry(); // body wedge, tail, two wings; x of the wings is folded or flapped in the shader
    const V: number[] = [], F: number[] = [], add = (v: number[][], f: number[]) => { const n = V.length / 3; for (const q of v) V.push(q[0], q[1], q[2]); for (const i of f) F.push(i + n); }, ball = (z: number, y: number, rx: number, ry: number, rz: number) => { const v: number[][] = [[0, y, z + rz], [0, y, z - rz]], f: number[] = []; for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; v.push([Math.cos(a) * rx, y + Math.sin(a) * ry, z]); f.push(0, 2 + i, 2 + (i + 1) % 6, 1, 2 + (i + 1) % 6, 2 + i); } add(v, f); };
    ball(0, 0.09, 0.055, 0.055, 0.15); ball(0.14, 0.15, 0.036, 0.036, 0.05); add([[0, 0.145, 0.24], [0.013, 0.15, 0.18], [-0.013, 0.15, 0.18]], [0, 1, 2]); add([[0.02, 0.09, -0.11], [-0.02, 0.09, -0.11], [-0.05, 0.07, -0.29], [0.05, 0.07, -0.29]], [0, 1, 2, 0, 2, 3]); for (const q of [1, -1]) add([[0.045 * q, 0.125, 0.09], [0.05 * q, 0.12, -0.11], [0.32 * q, 0.125, -0.12], [0.30 * q, 0.13, 0.05], [0.52 * q, 0.125, -0.13]], [0, 1, 2, 0, 2, 3, 3, 2, 4]);
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(V), 3)); g.setIndex(F);
    this.a = new THREE.InstancedBufferAttribute(new Float32Array(spots.flatMap(s => [s[0], s[1], s[2], s[3] ?? 0])), 4); this.b = new THREE.InstancedBufferAttribute(new Float32Array(spots.flatMap((_, i) => [-99, (i * 0.618) % 1])), 2); g.setAttribute('iA', this.a); g.setAttribute('iB', this.b); g.instanceCount = spots.length;
    const m = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: base(), vertexShader: /* glsl */`attribute vec4 iA; attribute vec2 iB; uniform float uTime; varying float s; void main(){ float t=uTime-iB.x,ph=iB.y; float D=13.+ph*6.; float f=t<D?smoothstep(0.,.35,t)*smoothstep(D,D-.8,t):0.; vec3 p=position; float wing=smoothstep(.05,.5,abs(p.x)); float fl=sin(uTime*(17.+ph*4.)+ph*9.); p.y+=wing*fl*.30*f; float fold=(1.-f)*step(.1,abs(p.x)); p.z-=fold*abs(p.x)*.42; p.x=mix(p.x,sign(p.x)*.062,fold); p*=1.25; p.y+=(1.-f)*.012*sin(uTime*2.+ph*20.);
      float u=t/D; float an=iA.w+f*(t*.62*(ph>.5?1.:-1.)); vec3 c=vec3(cos(iA.w)*2.6,0.,sin(iA.w)*2.6); vec3 o=vec3(0.); if(f>0.){ float R=sin(u*3.1416)*(5.+4.*ph); o=vec3(cos(an*1.)-cos(iA.w),0.,sin(an)-sin(iA.w))*R; o.y=sin(u*3.1416)*(5.+3.*ph); } float ya=f>0.?-an+(ph>.5?0.:3.1416):iA.w; mat2 r=mat2(cos(ya),sin(ya),-sin(ya),cos(ya)); p.xz=r*p.xz; s=.5+.5*position.y*6.; gl_Position=projectionMatrix*viewMatrix*vec4(iA.xyz+o+p,1.); }`, fragmentShader: 'varying float s; void main(){ gl_FragColor=vec4(vec3(.012,.012,.018)*(.6+s),1.); }' });
    this.mesh = mesh(g, m, 'crows', 0);
  }
  startle(x: number, z: number, r: number) { const t = env.uTime.value, a = this.a.array as Float32Array, b = this.b.array as Float32Array; let hit = false; for (let i = 0; i < b.length / 2; i++) if (Math.hypot(a[i * 4] - x, a[i * 4 + 2] - z) < r && t - b[i * 2] > 20) { b[i * 2] = t + b[i * 2 + 1] * 0.7; hit = true; } if (hit) this.b.needsUpdate = true; }
}
