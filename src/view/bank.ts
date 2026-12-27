// All sculpted models by name, with their baked horde animations. One ActorSet (draw call) per model.
import * as THREE from 'three';
import { decodeModel, decoderReady, type ModelData } from './model';
import { ActorSet, newInst, type Inst } from './actors';
import { bake, type Baked } from './animator';
import { CLIPS } from '../anim/registry.gen';
import type { PropInst } from '../vfx/kit';

export class Bank {
  data: Record<string, ModelData> = {}; private horde: Record<string, { set: ActorSet; b: Baked }> = {}; private I: Inst = newInst(); /** is this ball (x, y, z, r) in the picture? */ sees: (x: number, y: number, z: number, r: number) => boolean = () => true;
  constructor(public scene: THREE.Scene) {}
  static async decode(files: Record<string, ArrayBuffer>) { await decoderReady; const o: Record<string, ModelData> = {}; for (const k in files) o[k] = decodeModel(files[k]); return o; }
  has(n: string) { return n in this.data; }
  /** baked instanced crowd for a model; made on first use */
  crowd(n: string, cap = 160) {
    let h = this.horde[n]; if (h) return h; const m = this.data[n]; if (!m) return null; const c = CLIPS[n]; const b = bake(m, c && Object.keys(c).length ? c : { idle: { dur: 0.1, loop: true, fn: () => {} } });
    const set = new ActorSet(m, b.rows, cap); set.data.set(b.data); set.pose.needsUpdate = true; this.scene.add(set.mesh); return (this.horde[n] = { set, b });
  }
  begin() { for (const k in this.horde) this.horde[k].set.begin(); }
  /** ppm = pixels per metre in the middle of the picture */
  end(ppm = 1e4, fine = 1) { for (const k in this.horde) { const s = this.horde[k].set; s.end(); if (s.count) s.detail(ppm * s.m.height, fine); } }
  /** frame rows for a clip time */
  static frame(b: Baked, clip: string, t: number, out: { rowA: number; rowB: number; mix: number }) { const c = b.clips[clip] ?? b.clips.idle ?? b.clips.walk ?? Object.values(b.clips)[0]; const f = c.loop ? ((t / c.dur) % 1 + 1) % 1 * c.n : Math.min(c.n - 1.001, Math.max(0, t / c.dur * (c.n - 1))); const a = Math.floor(f); out.rowA = c.row + a; out.rowB = c.row + (c.loop ? (a + 1) % c.n : Math.min(c.n - 1, a + 1)); out.mix = f - a; return c; }
  drawProp = (n: string, p: PropInst) => {
    const h = this.crowd(n); if (!h) return; const R = h.set.m.height * p.scale; if (!this.sees(p.at[0], p.at[1] + R * 0.5, p.at[2], R + 1)) return; const I = this.I; I.x = p.at[0]; I.y = p.at[1]; I.z = p.at[2]; I.yaw = p.yaw; I.pitch = p.pitch; I.roll = p.roll; I.scale = p.scale; I.squash = p.squash; I.dissolve = p.dissolve; I.heat = p.heat; I.frost = p.frost; I.flash = p.flash; I.team = p.team; I.tint = p.tint; Bank.frame(h.b, p.clip || Object.keys(h.b.clips)[0], p.clipT, I); h.set.add(I);
  };
}
