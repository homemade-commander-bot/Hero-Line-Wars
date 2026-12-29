// Plays clips on characters. Animator = one hero, live-blended with springs. bake() = a whole horde from one texture.
import type { ModelData } from './model';
import { Pose, Rig } from './rig';
import type { Clip, Clips, ClipCtx } from '../anim/lib';

export interface SpringDef { bones: string[]; stiff?: number; damp?: number; grav?: number; wind?: number; collide?: number; /** 0..1: how much it simply hangs down, whatever the arm or the hip it is sewn to does */ hang?: number; /** degrees it may swing away from that, so that a cloak never turns inside out (72) */ max?: number }
/** what one link of a chain needs while it is worked out, for every picture anew: its turn, the turn of the links before it, a product, and the bone as it was */
const R = new Float64Array(9), D = new Float64Array(9), M3 = new Float64Array(9), was = new Float64Array(12);
const turnBone = (G: Float32Array, o: number, T: Float64Array) => { for (let i = 0; i < 12; i++) was[i] = G[o + i]; for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) G[o + r * 4 + c] = T[r * 3] * was[c] + T[r * 3 + 1] * was[4 + c] + T[r * 3 + 2] * was[8 + c]; };
class Chain {
  ids: number[]; len: number[] = []; tip: Float32Array; prev: Float32Array; init = false; rest: number[][] = [];
  constructor(public m: ModelData, public d: SpringDef) {
    this.ids = d.bones.map(b => m.bi[b]).filter(i => i !== undefined); const n = this.ids.length; this.tip = new Float32Array(n * 3); this.prev = new Float32Array(n * 3);
    this.ids.forEach((b, i) => { const a = m.bones[b].pos, c = i + 1 < n ? m.bones[this.ids[i + 1]].pos : null, p = i > 0 ? m.bones[this.ids[i - 1]].pos : [a[0], a[1] + 0.3, a[2]]; const v = c ? [c[0] - a[0], c[1] - a[1], c[2] - a[2]] : [a[0] - p[0], a[1] - p[1], a[2] - p[2]]; this.rest.push(v); this.len.push(Math.hypot(v[0], v[1], v[2]) || 0.1); });
  }
  step(rig: Rig, dt: number, time: number, X: number, Y: number, Z: number, yaw: number, sc: number) {
    const G = rig.G, cy = Math.cos(yaw), sy = Math.sin(yaw), st = this.d.stiff ?? 0.12, dm = this.d.damp ?? 0.86, gr = this.d.grav ?? 5, wd = this.d.wind ?? 0.6, hg = this.d.hang ?? 0, mx = (this.d.max ?? 72) * Math.PI / 180, cm = Math.cos(mx), sm = Math.sin(mx), n = this.ids.length, k60 = dt * 60;
    let px = 0, py = 0, pz = 0;
    for (let i = 0; i < n; i++) {
      const o = this.ids[i] * 12, u = i * 3;
      if (i) { turnBone(G, o, D); G[o + 3] = px; G[o + 7] = py; G[o + 11] = pz; }
      const jx = G[o + 3], jy = G[o + 7], jz = G[o + 11], v = this.rest[i], dx = G[o] * v[0] + G[o + 1] * v[1] + G[o + 2] * v[2], dy = G[o + 4] * v[0] + G[o + 5] * v[1] + G[o + 6] * v[2], dz = G[o + 8] * v[0] + G[o + 9] * v[1] + G[o + 10] * v[2];
      let ex = dx, ey = dy, ez = dz; if (hg > 0) { const l0 = Math.hypot(dx, dy, dz); ex = dx * (1 - hg); ey = dy * (1 - hg) - l0 * hg; ez = dz * (1 - hg); const k = l0 / (Math.hypot(ex, ey, ez) || 1); ex *= k; ey *= k; ez *= k; } // where it wants to be: as sewn on, or straight down
      const tx = jx + ex, tz = jz + ez, ax = (tx * cy + tz * sy) * sc + X, ay = (jy + ey) * sc + Y, az = (-tx * sy + tz * cy) * sc + Z, jwx = (jx * cy + jz * sy) * sc + X, jwy = jy * sc + Y, jwz = (-jx * sy + jz * cy) * sc + Z, L = Math.hypot(dx, dy, dz) * sc;
      const T = this.tip, P = this.prev; if (!this.init || Math.hypot(T[u] - ax, T[u + 1] - ay, T[u + 2] - az) > 3 * sc) { T[u] = P[u] = ax; T[u + 1] = P[u + 1] = ay; T[u + 2] = P[u + 2] = az; }
      const dd = Math.pow(dm, k60), vx = (T[u] - P[u]) * dd, vy = (T[u + 1] - P[u + 1]) * dd, vz = (T[u + 2] - P[u + 2]) * dd, w = Math.sin(time * 2.1 + i * 0.9 + X) * 0.6 + Math.sin(time * 5.3 + i * 1.7) * 0.4; P[u] = T[u]; P[u + 1] = T[u + 1]; P[u + 2] = T[u + 2];
      let x = T[u] + vx + wd * w * dt * dt * 9 * sc, y = T[u + 1] + vy - gr * dt * dt * sc, z = T[u + 2] + vz + wd * (0.5 + w * 0.5) * dt * dt * 14 * sc; const s = 1 - Math.pow(1 - st, k60); x += (ax - x) * s; y += (ay - y) * s; z += (az - z) * s;
      if (y < Y + 0.04) y = Y + 0.04; let qx = x - jwx, qy = y - jwy, qz = z - jwz; let l = L / (Math.hypot(qx, qy, qz) || 1); qx *= l; qy *= l; qz *= l;
      const wx = ax - jwx, wy = ay - jwy, wz = az - jwz, co = (qx * wx + qy * wy + qz * wz) / (L * L || 1); if (co < cm) { const ux = qx - wx * co, uy = qy - wy * co, uz = qz - wz * co; l = L * sm / (Math.hypot(ux, uy, uz) || 1); qx = wx * cm + ux * l; qy = wy * cm + uy * l; qz = wz * cm + uz * l; } T[u] = jwx + qx; T[u + 1] = jwy + qy; T[u + 2] = jwz + qz;
      const nx = (qx * cy - qz * sy) / sc, ny = qy / sc, nz = (qx * sy + qz * cy) / sc; // back to model space
      let cx = dy * nz - dz * ny, cyy = dz * nx - dx * nz, cz = dx * ny - dy * nx; const ll = (dx * dx + dy * dy + dz * dz) || 1, c = (dx * nx + dy * ny + dz * nz) / ll; cx /= ll; cyy /= ll; cz /= ll; const h = 1 / (1 + Math.max(-0.98, c));
      R[0] = c + h * cx * cx; R[1] = h * cx * cyy - cz; R[2] = h * cx * cz + cyy; R[3] = h * cx * cyy + cz; R[4] = c + h * cyy * cyy; R[5] = h * cyy * cz - cx; R[6] = h * cx * cz - cyy; R[7] = h * cyy * cz + cx; R[8] = c + h * cz * cz;
      turnBone(G, o, R); if (i) { mul3(R, D, M3); D.set(M3); } else D.set(R); px = jx + nx; py = jy + ny; pz = jz + nz;
    }
    this.init = true;
  }
}
const mul3 = (a: Float64Array, b: Float64Array, r: Float64Array) => { for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) r[i * 3 + j] = a[i * 3] * b[j] + a[i * 3 + 1] * b[3 + j] + a[i * 3 + 2] * b[6 + j]; };

interface Track { clip: Clip; name: string; t: number; w: number; rate: number; fade: number; out: boolean; hitT?: number; post?: number; hold?: boolean }
const LOWER = /^(root|hips|leg|foot|toe)/, ONCE = ['old', 'act'] as const;
export class Animator {
  rig: Rig; private a: Pose; private b: Pose; private chains: Chain[]; base: Track[] = []; act: Track | null = null; private old: Track | null = null; private ctx: ClipCtx = { time: 0, dur: 0, speed: 0 }; upper: Float32Array; time = Math.random() * 50; moving = 0; frozen = false; overlay: ((p: Pose, time: number) => void) | null = null;
  constructor(public m: ModelData, public clips: Clips) {
    this.rig = new Rig(m); this.a = new Pose(m); this.b = new Pose(m); this.chains = (m.info?.springs ?? []).map((d: SpringDef) => new Chain(m, d)).filter((c: Chain) => c.ids.length);
    this.upper = new Float32Array(m.bones.map(b => (LOWER.test(b.name) ? 0 : 1)));
  }
  /** looping base layer: 'idle' | 'run' | ... */
  setBase(name: string, rate = 1, fade = 0.18) { const c = this.clips[name] ?? this.clips.idle; const cur = this.base[this.base.length - 1]; if (cur && cur.name === name) { cur.rate = rate; return; } this.base.push({ clip: c, name, t: 0, w: this.base.length ? 0 : 1, rate, fade, out: false }); if (this.base.length > 3) this.base.shift(); }
  /** one-shot on top. dur stretches the clip to fit the cast/attack time */
  play(name: string, dur?: number, fade = 0.07) { const c = this.clips[name]; if (!c) return false; if (this.act && this.act.w > 0.05) this.old = { ...this.act, out: true }; this.act = { clip: c, name, t: 0, w: 0, rate: dur ? c.dur / dur : 1, fade, out: false }; return true; }
  /** play a one-shot so that its `hit` moment lands exactly hitIn seconds from now; the follow-through runs at its natural pace (or `post`) */
  playHit(name: string, hitIn: number, post = 1, fade = 0.06) { if (!this.play(name, undefined, fade)) return false; const a = this.act!, f = a.clip.hit ?? 0.4, hT = f * a.clip.dur; if (a.clip.loop) return true; a.hitT = hT; a.post = post; const skip = hitIn < hT * 0.45 ? hT - hitIn / 0.45 : 0; a.t = Math.max(0, skip); a.rate = Math.max(0.35, (hT - a.t) / Math.max(0.02, hitIn)); return true; }
  /** freeze on the last frame (death) */
  playHold(name: string, dur?: number) { if (this.play(name, dur)) this.act!.hold = true; }
  release() { if (this.act) { this.act.hold = false; this.act.out = true; } }
  stop() { if (this.act) this.act.out = true; }
  /** after a long pause: cloth and chains hang where they belong instead of swinging in from afar */
  settle() { for (const c of this.chains) c.init = false; }
  get action() { return this.act && !this.act.out ? this.act.name : ''; }
  private eval(p: Pose, k: Track, speed: number) { const c = k.clip, t = c.loop ? (k.t / c.dur) % 1 : Math.min(1, k.t / c.dur); const x = this.ctx; x.time = k.t; x.dur = c.dur; x.speed = speed; p.reset(); c.fn(p, t, x); }
  update(dt: number, out: Float32Array, off: number, X = 0, Y = 0, Z = 0, yaw = 0, sc = 1, speed = 0) {
    if (this.frozen) dt *= 0.0001; this.time += dt; const A = this.a, B = this.b; if (!this.base.length) this.setBase('idle');
    const top = this.base[this.base.length - 1]; top.w = Math.min(1, top.w + dt / top.fade); if (top.w >= 1) { this.base[0] = top; this.base.length = 1; } for (const k of this.base) k.t += dt * k.rate;
    this.eval(A, this.base[0], speed); for (let i = 1; i < this.base.length; i++) { this.eval(B, this.base[i], speed); A.blend(B, this.base[i].w); }
    for (const s of ONCE) { const k = this[s]; if (!k) continue; k.t += dt * k.rate; if (k.hitT !== undefined && k.t >= k.hitT) { k.rate = k.post ?? 1; k.hitT = undefined; } if (!k.clip.loop && k.t >= k.clip.dur && !k.hold) k.out = true; k.w = k.out ? k.w - dt / (k.fade * 2.2) : Math.min(1, k.w + dt / k.fade); if (k.w <= 0) { this[s] = null; continue; } this.eval(B, k, speed); const e = k.w * k.w * (3 - 2 * k.w); A.blend(B, e, k.clip.upper && this.moving > 0.3 ? this.upper : undefined); }
    this.overlay?.(A, this.time); this.rig.solve(A, out, off); if (this.chains.length) { const h = Math.min(dt, 0.05); for (const c of this.chains) c.step(this.rig, h || 0.001, this.time, X, Y, Z, yaw, sc); this.rig.skin(out, off); }
  }
}

export interface Baked { rows: number; data: Float32Array; clips: Record<string, { row: number; n: number; dur: number; loop: boolean; hit: number; stride: number }>; /** its first clip, for whoever asks for one it does not have */ first: string }
/** pre-compute every clip of a horde unit into a matrix texture */
export function bake(m: ModelData, clips: Clips, fps = 30): Baked {
  const rig = new Rig(m), p = new Pose(m), nb = m.bones.length, info: Baked['clips'] = {}; let rows = 0;
  for (const k in clips) { const c = clips[k], n = Math.max(2, Math.round(c.dur * fps) + (c.loop ? 0 : 1)); info[k] = { row: rows, n, dur: c.dur, loop: !!c.loop, hit: c.hit ?? 0.5, stride: c.stride ?? 0 }; rows += n; }
  const data = new Float32Array(rows * nb * 12); for (const k in clips) { const c = clips[k], q = info[k]; for (let i = 0; i < q.n; i++) { const t = q.loop ? i / q.n : i / (q.n - 1); p.reset(); c.fn(p, t, { time: t * c.dur, dur: c.dur, speed: 0 }); rig.solve(p, data, (q.row + i) * nb * 12); } }
  return { rows, data, clips: info, first: Object.keys(info)[0] };
}
