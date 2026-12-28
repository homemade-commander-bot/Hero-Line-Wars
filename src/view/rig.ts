// Bones, posing, two-bone IK, springs. Every bone's rest frame is axis-aligned with the model
// (+Y up, faces +Z, character's left = +X), so rotations read the same on every bone:
//   x+ = pitch forward (top goes toward +Z)   y+ = turn left   z+ = roll toward the character's right... see art/README.md
import type { ModelData } from './model';

const D = Math.PI / 180;
/** Poses are worked out for every champion and every picture, so nothing here makes new arrays: points are written into a few that are kept for it */
type P3 = [number, number, number]; const p3 = (): P3 => [0, 0, 0], put = (o: P3, x: number, y: number, z: number): P3 => { o[0] = x; o[1] = y; o[2] = z; return o; };
const A = p3(), Bp = p3(), C = p3(), d = p3(), u = p3(), e = p3(), K = p3(), E = p3(), B2 = p3(), C2 = p3(), from = p3(), to = p3(), goal = p3(), pole = p3();
interface Grip { hand: string; bone: string; x: number; y: number; z: number; w: number }
export class Pose {
  n: number; q: Float32Array; t: Float32Array; s: Float32Array;
  ikOn: Record<string, Float32Array> = {};      // 'foot.L' etc -> [weight, x,y,z, pole xyz]
  grip: Grip[] = []; private spare: Grip[] = [];
  constructor(public m: ModelData) { this.n = m.bones.length; this.q = new Float32Array(this.n * 4); this.t = new Float32Array(this.n * 3); this.s = new Float32Array(this.n); this.reset(); }
  reset() { this.q.fill(0); for (let i = 3; i < this.q.length; i += 4) this.q[i] = 1; this.t.fill(0); this.s.fill(1); for (const k in this.ikOn) this.ikOn[k][0] = 0; while (this.grip.length) this.spare.push(this.grip.pop()!); return this; }
  has(b: string) { return b in this.m.bi; }
  /** rotate a bone by degrees (pitch x, yaw y, roll z); stacks with earlier calls */
  rot(b: string, x = 0, y = 0, z = 0) {
    const i = this.m.bi[b]; if (i === undefined) return this;
    const cx = Math.cos(x * D / 2), sx = Math.sin(x * D / 2), cy = Math.cos(y * D / 2), sy = Math.sin(y * D / 2), cz = Math.cos(z * D / 2), sz = Math.sin(z * D / 2);
    // Ry * Rx * Rz
    const bx = sx * cy * cz + cx * sy * sz, by = cx * sy * cz - sx * cy * sz, bz = cx * cy * sz - sx * sy * cz, bw = cx * cy * cz + sx * sy * sz;
    const q = this.q, o = i * 4, ax = q[o], ay = q[o + 1], az = q[o + 2], aw = q[o + 3];
    q[o] = aw * bx + ax * bw + ay * bz - az * by; q[o + 1] = aw * by - ax * bz + ay * bw + az * bx; q[o + 2] = aw * bz + ax * by - ay * bx + az * bw; q[o + 3] = aw * bw - ax * bx - ay * by - az * bz;
    return this;
  }
  /** same rotation on .L and .R, mirrored */
  both(b: string, x = 0, y = 0, z = 0) { this.rot(b + '.L', x, y, z); this.rot(b + '.R', x, -y, -z); return this; }
  pos(b: string, x = 0, y = 0, z = 0) { const i = this.m.bi[b]; if (i !== undefined) { this.t[i * 3] += x; this.t[i * 3 + 1] += y; this.t[i * 3 + 2] += z; } return this; }
  scl(b: string, s: number) { const i = this.m.bi[b]; if (i !== undefined) this.s[i] *= s; return this; }
  /** put an ankle/wrist at its rest position + offset (metres, model space). w = 0..1 */
  ik(limb: string, x: number, y: number, z: number, w = 1, px = 0, py = 0, pz = 0) {
    const a = this.ikOn[limb] ??= new Float32Array(7); a[0] = w; a[1] = x; a[2] = y; a[3] = z; a[4] = px; a[5] = py; a[6] = pz; return this;
  }
  /** glue a hand to a point (rest-pose model coords) riding on another bone, e.g. the off-hand on an axe haft */
  hold(hand: string, bone: string, x: number, y: number, z: number, w = 1) { const g = this.spare.pop() ?? /* fine: once per grip, they are used again */ { hand, bone, x, y, z, w }; g.hand = hand; g.bone = bone; g.x = x; g.y = y; g.z = z; g.w = w; this.grip.push(g); return this; }
  blend(b: Pose, w: number, mask?: Float32Array) {
    const q = this.q, r = b.q;
    for (let i = 0; i < this.n; i++) {
      const k = mask ? w * mask[i] : w; if (k <= 0) continue; const o = i * 4, u = i * 3;
      const s = q[o] * r[o] + q[o + 1] * r[o + 1] + q[o + 2] * r[o + 2] + q[o + 3] * r[o + 3] < 0 ? -k : k;
      let x = q[o] * (1 - k) + r[o] * s, y = q[o + 1] * (1 - k) + r[o + 1] * s, z = q[o + 2] * (1 - k) + r[o + 2] * s, w2 = q[o + 3] * (1 - k) + r[o + 3] * s;
      const l = 1 / Math.hypot(x, y, z, w2); q[o] = x * l; q[o + 1] = y * l; q[o + 2] = z * l; q[o + 3] = w2 * l;
      this.t[u] += (b.t[u] - this.t[u]) * k; this.t[u + 1] += (b.t[u + 1] - this.t[u + 1]) * k; this.t[u + 2] += (b.t[u + 2] - this.t[u + 2]) * k; this.s[i] += (b.s[i] - this.s[i]) * k;
    }
    for (const l in b.ikOn) this.ikOn[l] ??= new Float32Array(7);
    for (const l in this.ikOn) {
      const a = this.ikOn[l], c = b.ikOn[l], k = mask ? w * mask[this.m.bi[l] ?? 0] : w;
      const aw = a[0] * (1 - k), bw = (c?.[0] ?? 0) * k, tw = aw + bw; if (tw <= 0) { a[0] = 0; continue; }
      for (let j = 1; j < 7; j++) a[j] = (a[j] * aw + (c ? c[j] : 0) * bw) / tw; a[0] = tw;
    }
    for (const g of this.grip) g.w *= 1 - w; for (const g of b.grip) this.hold(g.hand, g.bone, g.x, g.y, g.z, g.w * w);
  }
}

/** Turns a Pose into bone matrices. G = bone->model (3x4 rows), out = skin matrices. */
export class Rig {
  G: Float32Array; private kids: number[][] = [];
  constructor(public m: ModelData) { this.G = new Float32Array(m.bones.length * 12); m.bones.forEach((b, i) => { this.kids[i] = []; if (b.parent >= 0) this.kids[b.parent].push(i); }); }
  private bone(p: Pose, i: number) {
    const G = this.G, b = this.m.bones[i], o = i * 12, q = p.q, k = i * 4, x = q[k], y = q[k + 1], z = q[k + 2], w = q[k + 3], s = p.s[i];
    const r0 = (1 - 2 * (y * y + z * z)) * s, r1 = 2 * (x * y - z * w) * s, r2 = 2 * (x * z + y * w) * s, r3 = 2 * (x * y + z * w) * s, r4 = (1 - 2 * (x * x + z * z)) * s, r5 = 2 * (y * z - x * w) * s, r6 = 2 * (x * z - y * w) * s, r7 = 2 * (y * z + x * w) * s, r8 = (1 - 2 * (x * x + y * y)) * s;
    if (b.parent < 0) { G[o] = r0; G[o + 1] = r1; G[o + 2] = r2; G[o + 3] = b.pos[0] + p.t[i * 3]; G[o + 4] = r3; G[o + 5] = r4; G[o + 6] = r5; G[o + 7] = b.pos[1] + p.t[i * 3 + 1]; G[o + 8] = r6; G[o + 9] = r7; G[o + 10] = r8; G[o + 11] = b.pos[2] + p.t[i * 3 + 2]; return; }
    const P = b.parent * 12, pb = this.m.bones[b.parent].pos, tx = b.pos[0] - pb[0] + p.t[i * 3], ty = b.pos[1] - pb[1] + p.t[i * 3 + 1], tz = b.pos[2] - pb[2] + p.t[i * 3 + 2];
    for (let r = 0; r < 3; r++) { const a = G[P + r * 4], c = G[P + r * 4 + 1], d = G[P + r * 4 + 2], e = G[P + r * 4 + 3], h = o + r * 4; G[h] = a * r0 + c * r3 + d * r6; G[h + 1] = a * r1 + c * r4 + d * r7; G[h + 2] = a * r2 + c * r5 + d * r8; G[h + 3] = a * tx + c * ty + d * tz + e; }
  }
  private sub(p: Pose, i: number) { this.bone(p, i); for (const k of this.kids[i]) this.sub(p, k); }
  /** world-ish point riding on a bone; give it in rest-pose model coords */
  point(i: number, x: number, y: number, z: number, out: number[]) { const G = this.G, o = i * 12, b = this.m.bones[i].pos; x -= b[0]; y -= b[1]; z -= b[2]; for (let r = 0; r < 3; r++) out[r] = G[o + r * 4] * x + G[o + r * 4 + 1] * y + G[o + r * 4 + 2] * z + G[o + r * 4 + 3]; return out; }
  private turn(p: Pose, i: number, from: number[], to: number[], w: number) { // rotate bone i (model-space arc from->to)
    let ax = from[1] * to[2] - from[2] * to[1], ay = from[2] * to[0] - from[0] * to[2], az = from[0] * to[1] - from[1] * to[0];
    const lf = Math.hypot(from[0], from[1], from[2]) * Math.hypot(to[0], to[1], to[2]); if (lf < 1e-8) return; const dt = (from[0] * to[0] + from[1] * to[1] + from[2] * to[2]) / lf, ls = Math.hypot(ax, ay, az); if (ls < 1e-7) return;
    const an = Math.atan2(ls / lf, dt) * w * 0.5, sn = Math.sin(an) / ls, qx = ax * sn, qy = ay * sn, qz = az * sn, qw = Math.cos(an);
    // into parent space: conj(Pq) * q * Pq  using the parent's rotation matrix
    const par = this.m.bones[i].parent, G = this.G; let lx = qx, ly = qy, lz = qz;
    if (par >= 0) { const o = par * 12, s = 1 / Math.max(1e-6, Math.hypot(G[o], G[o + 4], G[o + 8])); lx = (G[o] * qx + G[o + 4] * qy + G[o + 8] * qz) * s; ly = (G[o + 1] * qx + G[o + 5] * qy + G[o + 9] * qz) * s; lz = (G[o + 2] * qx + G[o + 6] * qy + G[o + 10] * qz) * s; }
    const q = p.q, k = i * 4, bx = q[k], by = q[k + 1], bz = q[k + 2], bw = q[k + 3];
    q[k] = qw * bx + lx * bw + ly * bz - lz * by; q[k + 1] = qw * by - lx * bz + ly * bw + lz * bx; q[k + 2] = qw * bz + lx * by - ly * bx + lz * bw; q[k + 3] = qw * bw - lx * bx - ly * by - lz * bz;
  }
  private limb(p: Pose, end: string, T: number[], w: number, pole: number[]) {
    const c = this.m.bi[end]; if (c === undefined) return; const b = this.m.bones[c].parent, a = this.m.bones[b].parent, G = this.G; if (a < 0) return;
    put(A, G[a * 12 + 3], G[a * 12 + 7], G[a * 12 + 11]); put(Bp, G[b * 12 + 3], G[b * 12 + 7], G[b * 12 + 11]); put(C, G[c * 12 + 3], G[c * 12 + 7], G[c * 12 + 11]);
    const l1 = Math.hypot(Bp[0] - A[0], Bp[1] - A[1], Bp[2] - A[2]), l2 = Math.hypot(C[0] - Bp[0], C[1] - Bp[1], C[2] - Bp[2]);
    put(d, T[0] - A[0], T[1] - A[1], T[2] - A[2]); const L = Math.hypot(d[0], d[1], d[2]) || 1e-5, Lm = Math.min(L, (l1 + l2) * 0.999); put(u, d[0] / L, d[1] / L, d[2] / L);
    const ca = Math.max(-1, Math.min(1, (l1 * l1 + Lm * Lm - l2 * l2) / (2 * l1 * Lm))), sa = Math.sqrt(1 - ca * ca);
    const pd = pole[0] * u[0] + pole[1] * u[1] + pole[2] * u[2]; put(e, pole[0] - u[0] * pd, pole[1] - u[1] * pd, pole[2] - u[2] * pd); const el = Math.hypot(e[0], e[1], e[2]) || 1; put(e, e[0] / el, e[1] / el, e[2] / el);
    put(K, A[0] + (u[0] * ca + e[0] * sa) * l1, A[1] + (u[1] * ca + e[1] * sa) * l1, A[2] + (u[2] * ca + e[2] * sa) * l1); put(E, A[0] + u[0] * Lm, A[1] + u[1] * Lm, A[2] + u[2] * Lm);
    this.turn(p, a, put(from, Bp[0] - A[0], Bp[1] - A[1], Bp[2] - A[2]), put(to, K[0] - A[0], K[1] - A[1], K[2] - A[2]), w); this.sub(p, a);
    put(B2, G[b * 12 + 3], G[b * 12 + 7], G[b * 12 + 11]); put(C2, G[c * 12 + 3], G[c * 12 + 7], G[c * 12 + 11]);
    this.turn(p, b, put(from, C2[0] - B2[0], C2[1] - B2[1], C2[2] - B2[2]), put(to, E[0] - B2[0], E[1] - B2[1], E[2] - B2[2]), w); this.sub(p, b);
  }
  /** pose -> matrices (writes 12 floats per bone into out at offset) */
  solve(p: Pose, out: Float32Array, off = 0) {
    const bs = this.m.bones; for (let i = 0; i < bs.length; i++) this.bone(p, i);
    for (const k in p.ikOn) { const a = p.ikOn[k]; if (a[0] <= 0.001) continue; const i = this.m.bi[k]; if (i === undefined) continue; const b = bs[i].pos, leg = k.startsWith('foot'), sd = k.endsWith('.L') ? 1 : -1;
      this.limb(p, k, put(goal, b[0] + a[1], b[1] + a[2], b[2] + a[3]), a[0], leg ? put(pole, 0.18 * sd + a[4], a[5], 1 + a[6]) : put(pole, 0.5 * sd + a[4], -0.6 + a[5], -0.7 + a[6]));
      if (leg) { // keep the sole level unless the clip turned the foot itself
        const G = this.G, o = i * 12, q = p.q, j = i * 4; const s = Math.hypot(G[o], G[o + 4], G[o + 8]) || 1; const lx = 2 * (q[j] * q[j + 1] - q[j + 2] * q[j + 3]), ly = 1 - 2 * (q[j] * q[j] + q[j + 2] * q[j + 2]), lz = 2 * (q[j + 1] * q[j + 2] + q[j] * q[j + 3]);
        this.turn(p, i, put(from, G[o + 1] / s, G[o + 5] / s, G[o + 9] / s), put(to, lx, ly, lz), a[0]); this.sub(p, i); } }
    for (const g of p.grip) { if (g.w <= 0.001) continue; const j = this.m.bi[g.bone]; if (j === undefined) continue; const sd = g.hand.endsWith('.L') ? 1 : -1; this.limb(p, g.hand, this.point(j, g.x, g.y, g.z, goal), g.w, put(pole, 0.6 * sd, -0.8, -0.3)); }
    this.skin(out, off);
  }
  skin(out: Float32Array, off = 0) { const G = this.G, bs = this.m.bones; for (let i = 0; i < bs.length; i++) { const o = i * 12, b = bs[i].pos; for (let r = 0; r < 3; r++) { const h = o + r * 4, k = off + h; out[k] = G[h]; out[k + 1] = G[h + 1]; out[k + 2] = G[h + 2]; out[k + 3] = G[h + 3] - G[h] * b[0] - G[h + 1] * b[1] - G[h + 2] * b[2]; } } }
}
