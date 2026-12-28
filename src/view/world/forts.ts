// Buildings made of moving parts. Fort = a keep: tiers rise out of the ground, battlements break off as health drops, it shakes, burns, and finally falls.
// Gate = a portal arch: twelve runes count down to the War Drum. Part names come from the sculpt's bones (art/models/keep_kit.py, env_gate.py).
import * as THREE from 'three';
import type { ModelData } from '../model';
import { CASTLE_Z, SPAWN_Z } from '../space';
import { Batch, propDepth, propMaterial, type Fire } from './props';
import { grade } from './env';
import { LANE_CX } from './lanebake';
import { rng } from './layout';
import type { Fires } from './air';
import { storeys } from './order';

const clamp = (v: number) => Math.max(0, Math.min(1, v)), back = (t: number) => 1 + 2.2 * (t - 1) ** 3 + 1.2 * (t - 1) ** 2;
class Parts {
  mesh: THREE.Mesh; P: THREE.Vector4[] = []; R: THREE.Vector4[] = []; hurt = new THREE.Vector4(); names: string[]; rnd: number[];
  constructor(name: string, public m: ModelData, public x: number, public z: number, side: 0 | 1, fires: Fire[], col: number[], moss: number, tint?: [number, number, number]) {
    const cyl = m.info?.cyl ?? {}; this.names = m.bones.map(b => b.name); const r = rng(9 + side); this.rnd = this.names.map(() => r()); const V: THREE.Vector4[] = []; for (const b of m.bones) { this.P.push(new THREE.Vector4(0, 0, 0, 1)); this.R.push(new THREE.Vector4()); V.push(new THREE.Vector4(b.pos[0] + x, b.pos[1], b.pos[2] + z, cyl[b.name] ?? 0)); }
    const u = { uPos: { value: this.P }, uRot: { value: this.R }, uPiv: { value: V }, uHurt: { value: this.hurt }, uPartCol: { value: new THREE.Color(col[0], col[1], col[2]) } };
    this.mesh = new Batch(() => m, fires, grade.q === 2 ? 0 : 1).add({ m: name, x, z, bio: side, team: side, moss, tint }).build(name, { parts: true }); this.mesh.material = propMaterial(m.bones.length, u); this.mesh.customDepthMaterial = propDepth(m.bones.length, u); this.mesh.geometry.boundingSphere!.radius += 4;
  }
}
export class Fort extends Parts {
  private kind: { tier: number; hp: number; v: number; fall: number }[]; private ends: number[] = []; private shake = 0; private glow = 0; private beat = 0; private down = -1; private tier = 0; private flames: { h: [number, number]; at: number; k: number; beacon: boolean }[] = []; private busy = 2; fires: Fires;
  constructor(public side: 0 | 1, model: ModelData, fires: Fire[], fx: Fires) {
    super(side ? 'keep_k' : 'keep_d', model, LANE_CX[side], CASTLE_Z, side, fires, side ? [1, 0.2, 0.1] : [1, 0.62, 0.2], side ? 0.1 : 0.3); this.fires = fx;
    this.kind = this.names.map(n => { const t = /^t([23])_/.exec(n), h = /^hp(\d+)_/.exec(n); return { tier: t ? +t[1] : 0, hp: h ? +h[1] / 100 : 0, v: t ? 0 : 1, fall: -1 }; });
    this.mesh.userData.sorted = () => { this.ends = storeys(this.mesh.geometry, i => Math.max(0, this.kind[i].tier - 1), 3); };
    for (const f of model.info.fires as number[][]) this.flames.push({ h: fx.fire(this.x + f[0], f[1], this.z + f[2], 1.15, 1, { smoke: 3, big: true }), at: f[3], k: -1, beacon: false }); for (const s of [-1, 1]) this.flames.push({ h: fx.fire(this.x + 9.95 * s, 5.9, this.z + 2.75, 1.3, 1, { smoke: 2, big: true, r: 1, g: 0.3, b: 0.1 }), at: 0, k: -1, beacon: true });
  }
  hit(amount: number) { this.shake = Math.min(1, this.shake + 0.25 + amount * 0.004); this.busy = 1.5; }
  drum() { this.beat = 1; this.busy = Math.max(this.busy, 1); }
  flash(k = 1) { this.glow = k; this.busy = 2.5; }
  collapse() { if (this.down < 0) { this.down = 0; this.busy = 9; } }
  /** parts of it are moving right now, and their shadows with them */ moves = false;
  update(dt: number, t: number, hp: number, tier: number, lastStand: boolean, siege: boolean) {
    this.moves = false;
    if (tier !== this.tier) { if (this.tier) this.flash(1.4); else for (const k of this.kind) if (k.tier) k.v = tier >= k.tier ? 1 : 0; this.tier = tier; this.busy = 3; } // the first call snaps to the current tier
    if (hp <= 0) this.collapse(); else if (this.down >= 0) { this.down = -1; this.busy = 1; }
    const h = clamp((0.86 - hp) / 0.76), H = this.hurt; if (Math.abs(h - H.x) > 0.002) { H.x += (h - H.x) * Math.min(1, dt * 2.5); }
    for (const f of this.flames) { const k = this.down > 0.6 ? 0.8 : f.beacon ? (siege ? 1 : 0) : hp < f.at ? 1 : 0; if (f.k < 0) { f.k = k; this.fires.set(f.h, k); } else if (Math.abs(k - f.k) > 0.005) { f.k += (k - f.k) * Math.min(1, dt * 1.6); this.fires.set(f.h, f.k); } }
    for (const k of this.kind) if (k.hp && this.down < 0 && (k.fall < 0 ? hp < k.hp - 0.004 : hp > k.hp + 0.03 && k.fall > 2)) { k.fall = k.fall < 0 ? (dt > 1 ? 9 : 0) : -1; k.v = k.fall < 0 ? 0 : 1; this.busy = 3; }
    if (this.busy <= 0 && !lastStand) return; this.busy -= dt; this.shake *= Math.exp(-dt * 5.5); this.glow = Math.max(0, this.glow - dt * 0.55); this.beat *= Math.exp(-dt * 6); if (this.down >= 0) this.down += dt;
    const sh = this.shake * this.shake * 0.09, g = this.glow * 1.6 + (lastStand ? 0.10 + 0.10 * Math.sin(t * 5) : 0); let go = sh > 0.004 || (this.down >= 0 && this.down < 5);
    for (let i = 0; i < this.P.length; i++) {
      const p = this.P[i], r = this.R[i], k = this.kind[i], q = this.rnd[i], n = this.names[i]; const want = k.tier ? (this.tier >= k.tier ? 1 : 0) : 1; if (k.v !== want) k.v = want ? Math.min(1, k.v + dt / 1.5) : Math.max(0, k.v - dt * 2); if ((k.v > 0 && k.v < 1) || (k.fall >= 0 && k.fall < 2.3)) go = true;
      const e = k.v >= 1 ? 1 : k.v <= 0 ? 0 : back(k.v); p.set(Math.sin(t * 61 + q * 20) * sh, Math.sin(t * 53 + q * 9) * sh * 0.4 - (1 - e) * 1.6, Math.cos(t * 57 + q * 13) * sh, e); r.set(0, 0, 0, g);
      if (n === 'drum') { p.w = e * (1 + 0.14 * this.beat); r.x = -0.05 * this.beat; } if (n === 'port') p.z += sh * 1.5 * Math.sin(t * 90);
      if (n === 't3_gem') { p.y += Math.sin(t * 1.1) * 0.12; r.y = t * 0.5; this.busy = Math.max(this.busy, 0.1); }
      if (k.fall >= 0) { k.fall += dt; const f = k.fall, a = q * 6.28; if (f > 2.2) p.w = 0; else { p.x += Math.cos(a) * f * 2.1; p.y += f * 2.2 - f * f * 7.2; p.z += (q - 0.35) * f * 3.4; r.x = f * (2 + q * 4); r.z = f * (q - 0.5) * 7; } }
      if (this.down >= 0) { const f = Math.max(0, this.down - 0.25 - q * 1.5), y = n === 'base' ? 0 : Math.min(9, f * f * 1.9); p.y -= y; p.x += Math.sin(q * 40) * f * 0.35; r.x += Math.sin(q * 17) * Math.min(0.5, f * 0.16); r.z += Math.cos(q * 23) * Math.min(0.5, f * 0.16); r.w += f > 0 && f < 2.5 ? 0.35 : 0; }
    } this.moves = go; let up = 0; for (const k of this.kind) if (k.tier && k.v > 0) up = Math.max(up, k.tier - 1); if (this.ends.length) this.mesh.geometry.setDrawRange(0, this.ends[up]);
  }
}
export class Gate extends Parts {
  charge = 0; flare = 0; private rune: number[]; private shard: number[];
  constructor(public side: 0 | 1, model: ModelData, fires: Fire[]) { super('env_gate', model, LANE_CX[side], SPAWN_Z, side, fires, side ? [0.18, 0.5, 1] : [1, 0.17, 0.07], 0.22, side ? [0.92, 0.9, 1.02] : [1.02, 0.98, 0.95]); const I = (re: RegExp) => this.names.map((n, i) => (re.test(n) ? i : -1)).filter(i => i >= 0); this.rune = I(/^rune/); this.shard = I(/^shard/); }
  update(dt: number, t: number, drumIn: number) {
    this.charge = clamp(1 - drumIn / 20); this.flare = Math.max(0, this.flare - dt * 0.62); const c = this.charge, last = drumIn < 3.2 ? 0.55 + 0.45 * Math.sin(t * 12) : 0;
    for (let k = 0; k < this.rune.length; k++) { const lit = clamp(c * 12.6 - k), r = this.R[this.rune[k]]; r.w = 0.12 + lit * (3.2 + 0.7 * Math.sin(t * 2.4 + k)) + last * 2.5 + this.flare * 9; }
    for (let k = 0; k < this.shard.length; k++) { const i = this.shard[k], p = this.P[i], r = this.R[i]; p.y = 0.16 * Math.sin(t * 0.9 + k * 1.7) + this.flare * this.flare * 0.7; r.y = t * (0.12 + 0.05 * k) * (k % 2 ? 1 : -1) + c * 0.4; r.x = 0.12 * Math.sin(t * 0.6 + k); r.w = 0.05 + c * 0.35 + this.flare * 2.5; }
  }
}
