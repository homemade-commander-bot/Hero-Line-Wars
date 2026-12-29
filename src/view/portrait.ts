// Small 3D pictures of the real models: the live talking portrait in the HUD, and still thumbnails for cards.
import * as THREE from 'three';
import { ActorSet, newInst } from './actors';
import { Animator } from './animator';
import { CLIPS } from '../anim/registry.gen';
import { lamps } from './lamps';
import { day } from './lite';
import type { ModelData } from './model';
import type { Stage } from './stage';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';

const FINAL = () => new THREE.ShaderMaterial({ uniforms: { t: { value: null }, bg: { value: new THREE.Vector4(0, 0, 0, 0) }, hurt: { value: 0 }, grey: { value: 0 } }, depthTest: false, depthWrite: false, transparent: false, vertexShader: 'varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }', fragmentShader: `uniform sampler2D t; uniform vec4 bg; uniform float hurt,grey; varying vec2 v; vec3 aces(vec3 x){ return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.); } void main(){ vec4 s=texture2D(t,v); vec3 c=s.a>0.001?s.rgb/max(s.a,.001):vec3(0.); c=pow(aces(c*.95),vec3(1./2.2)); float d=length(v-vec2(.5,.62)); vec3 b=bg.rgb*mix(1.35,.45,smoothstep(.1,.75,d)); vec3 o=mix(b,c,s.a); float g=dot(o,vec3(.3,.59,.11)); o=mix(o,vec3(g)*vec3(.75,.8,1.),grey); o=mix(o,o*vec3(1.5,.35,.3),hurt*smoothstep(.2,.7,d)); gl_FragColor=vec4(o,max(s.a,bg.a)); }` });
// monster cards that need their own framing: height of the centre (share of the model), zoom on the full body, yaw
const CARD: Record<string, [number, number, number]> = { goblin: [0.6, 1.6, 0.5], wolf: [0.54, 1.7, 0.42], imp: [0.66, 1.55, 0.3], banner: [0.36, 1.75, 0.35], revenant: [0.72, 1.9, 0.25], harpy: [1.3, 2.9, 0.25], siege: [0.36, 1.3, 0.14], priest: [0.7, 2.1, 0.3], wyvern: [0.62, 2.2, 0.3], titan: [0.62, 1.45, -0.55], avatar: [0.74, 1.8, 0.3], golem: [0.72, 1.7, 0.3], ogre: [0.72, 1.8, 0.3] };
// where a champion's face is: height above the head bone (share of the model), sideways, how close, from which side, and how far in front of the bone
const FACE: Record<string, [number, number, number, number, number?]> = { baldric: [0.05, 0, 1.35, -0.32], gorvana: [0.075, 0, 1.45, -0.3], thrainn: [0.055, 0.02, 1.15, 0.12], joruun: [0.05, 0, 1.35, -0.25], sylri: [0.055, 0, 1.45, -0.2], vyrel: [0.055, 0.05, 1.5, -0.1], korrigan: [0.045, 0, 0.98, -0.62, 0.2], maelis: [0.075, 0, 1.15, -0.25], morrigan: [0.05, 0, 1.3, -0.25], seraphine: [0.05, 0, 1.35, -0.28], tarvek: [0.075, 0, 1.2, -0.3] };
class Booth {
  scene = new THREE.Scene(); cam = new THREE.PerspectiveCamera(24, 1, 0.05, 60); key = new THREE.DirectionalLight(0xffdcb0, 3.1); rimL = new THREE.DirectionalLight(0x7fa8ff, 4.6); fill = new THREE.HemisphereLight(0x8fa4e0, 0x3a261a, 0.55); q = new FullScreenQuad(); mat = FINAL(); rt: THREE.WebGLRenderTarget;
  constructor(public st: Stage, size: number) { this.key.position.set(-3.2, 2.7, 2.6); this.rimL.position.set(2.8, 1.8, -2.4); this.scene.add(this.key, this.rimL, this.fill); this.scene.environment = st.scene.environment; this.scene.environmentIntensity = 0.42; this.rt = new THREE.WebGLRenderTarget(size, size, { type: THREE.HalfFloatType, samples: ActorSet.grade ? 4 : 0, resolveDepthBuffer: false }); this.q.material = this.mat; }
  /** aim at the head for busts, frame the whole body for 'full' */
  frame(m: ModelData, bust: boolean, yaw: number, zoom = 1) {
    const card = bust ? CARD[m.name] : undefined, face = bust ? FACE[m.name] : undefined, H = m.height, b = m.bi.head !== undefined ? m.bones[m.bi.head].pos : [0, H * 0.7, 0] as any; let up = 0;
    if (card) { bust = false; zoom = card[1]; yaw = card[2]; up = (card[0] - 0.5) * (m.max[1] - m.min[1]); } if (face) { zoom = face[2]; yaw = face[3]; }
    const cy = bust ? b[1] + H * (face?.[0] ?? 0.055) : (m.min[1] + m.max[1]) / 2 + up, cx = bust ? b[0] + (face?.[1] ?? 0) : 0, cz = bust ? b[2] + (face?.[4] ?? 0) : 0, wide = Math.max(m.max[0] - m.min[0], m.max[1] - m.min[1], (m.max[2] - m.min[2]) * 0.8), d = (bust ? Math.min(H, 2.6) * 0.92 + 0.1 : wide * 2.5) / zoom;
    this.cam.fov = 24; this.at.set(cx, cy, cz); this.from.set(Math.sin(yaw) * d, bust ? -0.02 : wide * (card ? 0.12 : 0.32), Math.cos(yaw) * d); this.off.set(0, 0, 0); this.cam.updateProjectionMatrix(); this.aim();
  }
  private at = new THREE.Vector3(); private from = new THREE.Vector3(); private off = new THREE.Vector3();
  private aim() { const c = this.cam, a = this.at, o = this.off; c.position.set(a.x + o.x + this.from.x, a.y + o.y + this.from.y, a.z + o.z + this.from.z); c.lookAt(a.x + o.x, a.y + o.y, a.z + o.z); c.updateMatrixWorld(); }
  /** a champion bends down, leans, rears up: the picture stays with the face. k = how much of the way at once */
  track(an: Animator, k: number) { const m = an.rig.m, i = m.bi.head; if (i === undefined) return; const G = an.rig.G, o = i * 12, b = m.bones[i].pos, q = this.off; q.x += (G[o + 3] - b[0] - q.x) * k; q.y += (G[o + 7] - b[1] - q.y) * k; q.z += (G[o + 11] - b[2] - q.z) * k; this.aim(); }
  private key0 = [new THREE.Color(), new THREE.Vector3(), new THREE.Color(), new THREE.Color(), new THREE.Color(), new THREE.Color(), new THREE.Color()] as const;
  /** the studio has its own sun */
  private pose() { const r = this.st.r, K = this.key0, D = day; K[0].copy(D.uSunC.value); K[1].copy(D.uSunD.value); K[2].copy(D.uSkyC.value); K[3].copy(D.uGndC.value); K[4].copy(D.uSkyE.value); K[5].copy(D.uGndE.value); K[6].copy(D.uSunE.value); D.uSunC.value.copy(this.key.color).multiplyScalar(this.key.intensity / Math.PI); D.uSunD.value.copy(this.key.position).normalize(); D.uSkyC.value.setRGB(0.36, 0.43, 0.62); D.uGndC.value.setRGB(0.2, 0.13, 0.1); D.uSkyE.value.setRGB(0.6, 0.66, 0.85); D.uGndE.value.setRGB(0.2, 0.13, 0.1); D.uSunE.value.setRGB(0.35, 0.3, 0.24);
    r.setRenderTarget(this.rt); r.setClearColor(0, 0); r.clear(); const sh = r.shadowMap.autoUpdate, on = lamps.uLampN.value; r.shadowMap.autoUpdate = false; lamps.uLampN.value = 0; /* the battle's lights stay outside */ r.render(this.scene, this.cam); r.shadowMap.autoUpdate = sh; lamps.uLampN.value = on; D.uSunC.value.copy(K[0]); D.uSunD.value.copy(K[1]); D.uSkyC.value.copy(K[2]); D.uGndC.value.copy(K[3]); D.uSkyE.value.copy(K[4]); D.uGndE.value.copy(K[5]); D.uSunE.value.copy(K[6]); }
  /** again = the figure has moved since the last time; otherwise only the finished picture is put down once more */
  shoot(to: THREE.WebGLRenderTarget | null, rect?: [number, number, number, number], again = true) { if (again) this.pose(); const r = this.st.r; this.mat.uniforms.t.value = this.rt.texture; r.setRenderTarget(to); if (rect) { r.setViewport(rect[0], rect[1], rect[2], rect[3]); r.setScissor(rect[0], rect[1], rect[2], rect[3]); r.setScissorTest(true); } this.q.render(r); if (rect) { r.setScissorTest(false); r.setViewport(0, 0, this.st.w, this.st.h); } r.setClearColor(this.st.look.fog, 1); }
}
export class Portrait {
  booth: Booth; set: ActorSet | null = null; an: Animator | null = null; id = ''; talk = 0; private t = 0; hurt = 0; dead = false; private I = newInst(); size = 0; private acc = 1; tint = new THREE.Color('#4a3550');
  constructor(public st: Stage) { this.booth = new Booth(st, ActorSet.grade ? 256 : 160); }
  hero(id: string, m: ModelData, glow: string) { if (this.id === id) return; if (this.set) { this.booth.scene.remove(this.set.mesh); this.set.dispose(); } this.id = id; this.set = new ActorSet(m, 1, 1, { shadow: false }); this.set.mesh.receiveShadow = false; if (!ActorSet.grade) this.set.detail(160, 2); else if (ActorSet.grade > 1) this.set.finest(); this.booth.scene.add(this.set.mesh); this.an = new Animator(m, CLIPS[id] ?? {}); this.an.overlay = p => { if (this.talk > 0) { const a = Math.abs(Math.sin(this.t * 17)) * 0.6 + Math.abs(Math.sin(this.t * 11.3)) * 0.4; p.rot('jaw', 6 + a * 15, 0, 0); p.rot('head', Math.sin(this.t * 6) * 3, Math.sin(this.t * 3.1) * 4, 0); } }; this.tint.set(glow); this.booth.frame(m, true, -0.32); }
  react(clip: string) { this.an?.play(clip); }
  /** rect in device px, origin bottom-left */
  draw(dt: number, rect: [number, number, number, number]) { const s = this.set, a = this.an; if (!s || !a) return; this.t += dt; this.talk = Math.max(0, this.talk - dt); this.hurt = Math.max(0, this.hurt - dt * 1.8); this.acc += dt; const again = this.acc > (ActorSet.grade ? 0.03 : 0.06); /* a small picture moves well enough at thirty (light: fifteen) poses a second */ if (again) { a.update(this.acc, s.data, 0); this.booth.track(a, 1 - Math.exp(-this.acc * 7)); this.acc = 0; s.pose.needsUpdate = true; s.begin(); s.add(this.I); s.end(); } const u = this.booth.mat.uniforms; u.bg.value.set(this.tint.r * 0.2 + 0.03, this.tint.g * 0.2 + 0.03, this.tint.b * 0.2 + 0.05, 1); u.hurt.value = this.hurt; u.grey.value += ((this.dead ? 1 : 0) - u.grey.value) * Math.min(1, dt * 4); this.booth.shoot(null, rect, again); }
}
export class Thumbs {
  private booth: Booth | null = null; private cache = new Map<string, HTMLCanvasElement>();
  constructor(public st: Stage, public data: Record<string, ModelData>) {}
  /** the picture was rebuilt: finished cards stay, new ones use the new renderer */
  move(st: Stage) { this.st = st; this.booth = null; this.keep = null; }
  /** the first figure is never thrown away: with the last one of its kind its shader program would go too, and every card would have to compile it again */ private keep: ActorSet | null = null;
  get(name: string, kind: 'bust' | 'full'): HTMLCanvasElement {
    const key = name + kind; let c = this.cache.get(key); if (c) return c; const S = 160; c = document.createElement('canvas'); c.width = c.height = S; const m = this.data[name]; if (!m) return c; const b = this.booth ??= new Booth(this.st, S * 2);
    const set = new ActorSet(m, 1, 1, { shadow: false }); set.mesh.receiveShadow = false; set.finest(); b.scene.add(set.mesh); const an = new Animator(m, CLIPS[name] ?? { idle: { dur: 1, loop: true, fn: () => {} } }); an.time = 1; an.setBase(an.clips.idle ? 'idle' : 'walk'); for (let i = 0; i < 12; i++) an.update(1 / 30, set.data, 0); set.pose.needsUpdate = true; set.begin(); const I = newInst(); set.add(I); set.end(); b.frame(m, kind === 'bust', kind === 'bust' ? -0.35 : 0.55); if (kind === 'bust' && FACE[name]) b.track(an, 1); b.mat.uniforms.bg.value.set(0, 0, 0, 0);
    const rt = new THREE.WebGLRenderTarget(S * 2, S * 2, { depthBuffer: false }); b.shoot(rt); const px = new Uint8Array(S * S * 16); this.st.r.readRenderTargetPixels(rt, 0, 0, S * 2, S * 2, px); this.st.r.setRenderTarget(null); const big = document.createElement('canvas'); big.width = big.height = S * 2; const g = big.getContext('2d')!, im = g.createImageData(S * 2, S * 2); for (let y = 0; y < S * 2; y++) im.data.set(px.subarray((S * 2 - 1 - y) * S * 8, (S * 2 - y) * S * 8), y * S * 8); g.putImageData(im, 0, 0); const x = c.getContext('2d')!; x.imageSmoothingQuality = 'high'; x.drawImage(big, 0, 0, S, S); b.scene.remove(set.mesh); if (this.keep) set.dispose(); else this.keep = set; rt.dispose(); this.cache.set(key, c); return c;
  }
}
