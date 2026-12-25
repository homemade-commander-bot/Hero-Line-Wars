// Where every prop stands. Local lane coords: a = metres from the lane centre, + to the outer side. Deterministic.
import type { Fire, Place } from './props';
import { landY, fbm } from './land';
import { LANE_CX } from './lanebake';
import { FOUNT_Z, LANE } from '../space';

export type Region = 'outL' | 'inL' | 'mid' | 'inR' | 'outR' | 'deep' | 'far';
export interface Flame { x: number; y: number; z: number; s: number; kind: 0 | 1 | 2 } // 0 torch, 1 brazier, 2 arena brazier
export const rng = (s: number) => () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
export const HALF = 9.04;
export interface Tree { l: 0 | 1; x: number; y: number; z: number; yaw: number; s: number; m: string; far: boolean; green: boolean }
export interface Patch { l: 0 | 1; x: number; y: number; z: number; rx: number; rz: number; n: number }

export class Layout {
  at: Record<Region, Place[]> = { outL: [], inL: [], mid: [], inR: [], outR: [], deep: [], far: [] }; fires: Fire[] = []; flames: Flame[] = []; trees: Tree[] = []; patches: Patch[] = []; vines: number[][] = []; perch: number[][] = [];
  put(r: Region, p: Place) { this.at[r].push(p); }
  fire(x: number, y: number, z: number, s: number, kind: 0 | 1 | 2, r = 7, k = 1) { this.flames.push({ x, y, z, s, kind }); this.fires.push({ x, y: y + 0.35, z, r, k }); }
  constructor() { for (const l of [0, 1] as const) { this.lane(l); this.dress(l); } this.arena(); }
  private lane(l: 0 | 1) {
    const cx = LANE_CX[l], o = l ? 1 : -1, d = l ? 'k' : 'd', out: Region = l ? 'outR' : 'outL', inn: Region = l ? 'inR' : 'inL', R = rng(l ? 901 : 77), X = (a: number) => cx + a * o;
    const yo = l ? 0 : Math.PI; // models that grow toward +x are turned to grow outward
    // --- parapets: posts with walls strung between them
    const run = (a: number, zs: number[], reg: Region) => zs.forEach((z, i) => {
      this.put(reg, { m: 'env_post_' + d, x: X(a), z, yaw: (R() - 0.5) * 0.06, moss: l ? 0.12 : 0.4 }); const n = zs[i + 1]; if (n === undefined) return; const q = R(), v = q < 0.42 ? 0 : q < 0.76 ? 1 : 2;
      this.put(reg, { m: `env_wall_${d}${v}`, x: X(a), z: (z + n) / 2, yaw: R() < 0.5 ? 0 : Math.PI, s: [1, 0.94 + R() * 0.12, (n - z - 0.72) / 3.3], moss: l ? 0.15 : 0.62 });
    });
    run(-HALF + 0.22, [-18.3, -14.4], inn); run(-HALF + 0.22, [-10.1, -6.2, -2.3], inn); run(-HALF + 0.22, [2.3, 6.2, 10.1], inn); run(-HALF + 0.22, [14.4, 18.3], inn);
    run(HALF + 0.12, [-18.3, -14.25, -10.2, -6.15, -2.1, 1.95, 5.9], out); run(HALF + 0.12, [9.0, 12.9, 17.6], out);
    for (const z of [-14.4, -6.2, 6.2, 14.4]) { this.put(inn, { m: 'env_brazier', x: X(-HALF + 0.22), y: l ? 1.32 : 1.29, z, yaw: R() * 6, s: 0.92 }); this.fire(X(-HALF + 0.22), l ? 1.95 : 1.92, z, 0.95, 1, 8, 0.9); }
    for (const z of [-12.2, -4.1, 3.9, 10.9]) { this.put(out, { m: 'env_torch_' + d, x: X(HALF + 0.75), z, y: -0.1, yaw: l ? Math.PI : 0, s: 1.05 }); this.fire(X(HALF + 0.75 - 0.65), 2.72, z, 0.62, 0, 7.5, 0.85); }
    // --- stumps of the old bridges
    for (const z of [-12.25, 12.25]) this.put(inn, { m: 'env_bridge', x: X(-HALF + 0.05), z, yaw: l ? 0 : Math.PI, bio: l, moss: 0.25, tint: l ? [0.86, 0.84, 0.95] : [1.08, 1.03, 0.95] });
    this.put('deep', { m: 'env_cliff', x: X(-HALF + 0.12), y: -0.02, z: 0, yaw: l ? 0 : Math.PI, bio: l, moss: l ? 0.18 : 0.42, tint: l ? [0.86, 0.82, 0.96] : [1.05, 1, 0.94] });
    // --- shelves and crags on the outer side, spires rising from the mist
    for (const [z, v, y, s] of [[-16.6, 0, 0, 1], [-8.4, 1, -0.2, 1.08], [-0.2, 0, -0.1, 0.92], [8.2, 0, 0.05, 1.04], [16.2, 1, 0, 1.15]] as const) this.put(out, { m: 'env_shelf' + v, x: X(HALF - 0.05), y, z, yaw: yo + (R() - 0.5) * 0.2, s, bio: l, moss: 1, tint: l ? [0.88, 0.84, 0.98] : [1.08, 1.03, 0.94] });
    for (const [a, z, y, s] of [[15.6, -12.5, -2.6, 1], [14.6, 3.6, -3.4, 0.85], [16.8, 11.8, -2.2, 1.15], [16.2, -3.8, -4.6, 0.9], [14.8, -22, -3.2, 1.1], [15.4, 20.5, -4, 1]]) this.put('far', { m: 'env_spire', x: X(a), y, z, yaw: R() * 6.28, s, bio: l, moss: 1, tint: l ? [0.86, 0.82, 0.96] : [1.05, 1, 0.94] });
    for (let i = 0; i < 15; i++) { const z = -44 + i * 5.9 + R() * 3, a = 19 + (fbm(z * 0.11 + (l ? 50 : 0), 3) - 0.5) * 7 + R() * 2.2, x = X(a), y = landY(x + o * 1.4, z), q = R(); this.put(q < 0.45 ? 'far' : 'far', { m: q < 0.4 ? 'env_spire' : 'env_rock' + (i % 3), x, y: q < 0.4 ? y + 1.2 + R() * 1.6 : y - 0.5, z, yaw: R() * 6.28, s: q < 0.4 ? 0.9 + R() * 0.5 : 1.6 + R() * 1.8, bio: l, moss: 0.9, tint: l ? [0.74, 0.70, 0.84] : [0.86, 0.84, 0.80] }); }
    // boulders hugging the parapet's foot and lying at the lane's rim, never in the walkway
    for (let i = 0; i < 12; i++) this.put(out, { m: i % 4 === 3 ? 'env_rubble' : 'env_rock' + (i % 3), x: X(HALF + 1.1 + R() * 2.6), y: -0.75 + R() * 0.2, z: -19 + i * 3.2 + R() * 2, yaw: R() * 6.28, s: 0.7 + R() * 0.65, bio: l, moss: 0.75, tint: l ? [0.86, 0.84, 0.95] : [1.05, 1.02, 0.95] });
  }
  /** trees, statues, camp, ruins: all of it outside the walkway */
  private dress(l: 0 | 1) {
    const cx = LANE_CX[l], o = l ? 1 : -1, d = l ? 'k' : 'd', out: Region = l ? 'outR' : 'outL', inn: Region = l ? 'inR' : 'inL', R = rng(l ? 333 : 555), X = (a: number) => cx + a * o, face = l ? -Math.PI / 2 : Math.PI / 2; // face = looking into the lane
    const SH: [number, number, number][] = [[-16.6, 0, 1], [-8.4, -0.2, 1.08], [-0.2, -0.1, 0.92], [8.2, 0.05, 1.04], [16.2, 0, 1.15]], stone: [number, number, number] = l ? [0.86, 0.84, 0.96] : [1.06, 1.02, 0.94];
    const at = (k: number, lx: number, ly: number, lz: number) => ({ x: X(HALF - 0.05 + lx * SH[k][2]), y: SH[k][1] + ly * SH[k][2], z: SH[k][0] + lz * SH[k][2] * o }), P = (k: number, m: string, lx: number, ly: number, lz: number, p: Partial<Place> = {}) => this.put(out, { m, ...at(k, lx, ly, lz), yaw: R() * 6.28, bio: l, team: l, ...p });
    const tree = (k: number, v: number, lx: number, ly: number, lz: number, s: number) => { const q = at(k, lx, ly, lz), yaw = R() * 6.28, m = `env_tree_${d}${v}`; this.trees.push({ l, ...q, yaw, s, m, far: false, green: false }); this.put(out, { m, ...q, yaw, s, bio: l, moss: l ? 0.1 : 0.3 }); };
    tree(0, 0, 3.1, -0.4, -2.3, 1.02); tree(1, 1, 2.6, -0.75, 1.3, 1.08); tree(2, 0, 3.6, -0.95, 2.9, 0.98); tree(4, 1, 2.7, -0.75, 1.6, 1.05); if (l) tree(3, 1, 4.2, -1.1, 3.4, 0.9);
    P(0, 'env_statue_' + d, 1.35, -0.45, 1.0, { yaw: face, s: 0.92, moss: 0.4, tint: stone }); P(2, 'env_statue_' + d, 1.35, -0.42, -1.9, { yaw: face, s: 0.92, moss: 0.4, tint: stone }); P(0, 'env_column', 3.3, -1.1, 2.6, { moss: 0.5, tint: stone }); P(4, 'env_column', 1.5, -0.8, -1.6, { yaw: 1.2, moss: 0.5, tint: stone, s: 0.9 }); P(1, 'env_relics', 1.1, -0.72, -1.5, { yaw: face + 0.4 });
    P(3, 'env_tent', 2.9, -0.42, -2.2, { yaw: face + 0.35, s: 0.98 }); P(3, 'env_supplies', 1.25, -0.4, -0.2, { yaw: face - 0.3 }); P(3, 'env_cart', 3.2, -1.05, 2.4, { yaw: face + 0.7, s: 0.92 }); P(3, 'env_banner_' + d, 1.0, -0.42, 1.0, { yaw: 0, s: 1 }); P(2, 'env_banner_' + d, 1.0, -0.42, -4.2, { yaw: 0, s: 1 });
    for (const [k, lx, ly, lz] of [[3, 1.0, -0.42, -3.7], [1, 1.0, -0.72, 2.6], [0, 1.0, -0.42, -4.6]] as const) { const q = at(k, lx, ly, lz); this.put(out, { m: 'env_lantern', ...q, yaw: l ? Math.PI : 0, bio: l }); this.fire(q.x - o * 0.62, q.y + 1.98, q.z, 0.3, 0, 5, 0.55); }
    for (const [k, lx, ly, lz] of [[0, 1.9, -0.42, 3.0], [1, 2.9, -0.8, -0.9], [2, 2.2, -0.42, 0.3], [4, 1.1, -0.72, 0.2]] as const) P(k, l ? (k % 2 ? 'env_crystal' : 'env_thorn' + (k % 4 ? 1 : 0)) : 'env_shroom', lx, ly, lz, { s: l ? 1 : 1.15 }); if (l) { P(4, 'env_bones', 1.9, -0.75, -0.2, { yaw: 0.6 }); P(0, 'env_crystal', 4.2, -1.1, 1.5, { s: 1.3 }); P(3, 'env_thorn1', 4.6, -1.1, 0.4); P(2, 'env_shroom', 1.0, -0.42, 1.6); } else { P(1, 'env_shroom', 1.2, -0.72, -2.8, { s: 0.8 }); P(2, 'env_relics', 2.4, -0.42, -0.6); }
    SH.forEach(([z, y, s], k) => { const tops = k === 1 || k === 4 ? [[1.5, -0.68, 0, 1.6, 2.7], [2.9, -1.78, -1.4, 1.4, 1.5]] : [[1.7, -0.36, -1.8, 1.9, 3.1], [3.0, -1.02, 2.2, 2.1, 2.5]]; for (const t of tops) this.patches.push({ l, x: X(HALF - 0.05 + t[0] * s), y: y + t[1] * s, z: z + t[2] * s * o, rx: t[3] * s, rz: t[4] * s, n: Math.round(t[3] * t[4] * 13) }); });
    // the healing spring, standards at the arena threshold, perches
    this.put(out, { m: 'env_fountain', x: l ? LANE[1].x1 - 2.1 : LANE[0].x0 + 2.1, z: FOUNT_Z, tint: l ? [0.80, 0.78, 0.92] : [1.06, 1.02, 0.94], moss: 0.15, bio: l });
    for (const z of [-2.3, 2.3]) this.put(inn, { m: 'env_banner_' + d, x: X(-HALF + 0.22), y: 1.15, z, team: l, bio: l, s: 0.86 }); for (const z of [-18.3, -10.2, -2.1, 5.9, 12.9]) this.perch.push([X(HALF + 0.12), l ? 1.42 : 1.34, z, R() * 6.28]); this.perch.push([X(-HALF + 0.22), l ? 1.42 : 1.34, 10.1, R() * 6.28]);
    for (let i = 0; i < 15; i++) this.vines.push([X(-HALF - 0.28 + R() * 0.12), -0.5 - R() * 0.5, -21 + i * 2.8 + R() * 1.6, l]);
    // the far bank and the rise behind the gate
    const far = (x: number, z: number, s: number, v: number) => { const yaw = R() * 6.28, y = landY(x, z) - 0.1; if (y < -8) return; const m = `env_tree_${d}2`; void v; this.trees.push({ l, x, y, z, yaw, s, m, far: true, green: R() < 0.55 }); this.put('far', { m, x, y, z, yaw, s, bio: l, tint: [0.8, 0.8, 0.85] }); };
    for (let i = 0; i < 9; i++) far(X(21.4 + R() * 8), -30 + i * 6.6 + R() * 3, 1.1 + R() * 0.6, i % 2); for (const [a, z] of [[-6.4, -26.5], [6.8, -25.8], [-7.6, -32], [5.2, -33], [10.6, -30]]) far(X(a), z, 1 + R() * 0.4, R() < 0.5 ? 0 : 1);
    for (const [a, q] of [[-8.2, 1.5], [-6.1, 1.2], [6.3, 1.3], [8.3, 1.6], [2.6, 0.8], [-2.9, 0.75]]) this.put('far', { m: 'env_rock' + (Math.abs(Math.round(a)) % 3), x: X(a), y: -0.25, z: -22.7 - R() * 0.5, yaw: R() * 6.28, s: q, bio: l, moss: 0.7, tint: stone });
    for (const [a, z, m] of [[4.6, -25.6, 'env_column'], [-4.4, -27, 'env_column'], [-5.6, -23.9, 'env_rock0'], [6.6, -23.6, 'env_rock1'], [3.9, -30, 'env_statue_' + d]] as const) this.put('far', { m, x: X(a), y: landY(X(a), z) - 0.05, z, yaw: m[4] === 's' ? 0 : R() * 6.28, bio: l, moss: 0.6, tint: stone, s: m[4] === 'r' ? 1.5 : 1.1 });
  }
  private arena() {
    this.put('deep', { m: 'env_arena', x: 0, z: 0, tint: [1, 0.97, 0.98], moss: 0.12 });
    for (let i = 0; i < 8; i++) { const a = (i + 0.5) / 8 * Math.PI * 2, x = Math.cos(a) * 8.86, z = Math.sin(a) * 8.86; this.put('mid', { m: 'env_brazier', x, y: 0.64, z, yaw: a, s: 1.05 }); this.fire(x, 1.33, z, 1.1, 2, 7, 0.9); }
    // chains holding the arena between the cliffs
    for (const sx of [-1, 1]) for (const [za, zb] of [[5.6, 8.6], [-5.6, -8.4]]) { const A = [6.55 * sx, -1.25, za], B = [9.0 * sx, -0.9, zb + (za > 0 ? 1.2 : -1.2)], n = 9; for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, sag = -1.7 * 4 * t * (1 - t), ds = -1.7 * 4 * (1 - 2 * t), dx = B[0] - A[0], dy = B[1] - A[1] + ds, dz = B[2] - A[2], h = Math.hypot(dx, dz); this.put('deep', { m: 'env_link', x: A[0] + dx * t, y: A[1] + (B[1] - A[1]) * t + sag, z: A[2] + dz * t, yaw: Math.atan2(dx, dz), pitch: Math.PI / 2 - Math.atan2(dy, h), roll: 0, s: [0.95, 0.95, 0.95], tint: i % 2 ? [1, 1, 1] : [0.9, 0.9, 0.9] }); } }
  }
}
