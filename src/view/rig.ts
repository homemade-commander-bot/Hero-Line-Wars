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
  n: number; q: Float32Array; t: Float32Array; s: Float32Array; /** 1 = this weapon spins freely, the hand does not follow it */ free: Float32Array;
  ikOn: Record<string, Float32Array> = {};      // 'foot.L' etc -> [weight, x,y,z, pole xyz]
  grip: Grip[] = []; private spare: Grip[] = [];
  constructor(public m: ModelData) { this.n = m.bones.length; this.q = new Float32Array(this.n * 4); this.t = new Float32Array(this.n * 3); this.s = new Float32Array(this.n); this.free = new Float32Array(this.n); this.reset(); }
  reset() { this.q.fill(0); for (let i = 3; i < this.q.length; i += 4) this.q[i] = 1; this.t.fill(0); this.s.fill(1); this.free.fill(0); for (const k in this.ikOn) this.ikOn[k][0] = 0; while (this.grip.length) this.spare.push(this.grip.pop()!); return this; }
  has(b: string) { return b in this.m.bi; }
  /** rotate a bone by degrees (pitch x, yaw y, roll z); stacks with earlier calls */
  rot(b: string, x = 0, y = 0, z = 0) {
    const i = this.m.bi[b]; if (i === undefined) return this;
    const cx = Math.cos(x * D / 2), sx = Math.sin(x * D / 2), cy = Math.cos(y * D / 2), sy = Math.sin(y * D / 2), cz = Math.cos(z * D / 2), sz = Math.sin(z * D / 2);
    // Ry * Rx * Rz
    return this.mul(i, sx * cy * cz + cx * sy * sz, cx * sy * cz - sx * cy * sz, cx * cy * sz - sx * sy * cz, cx * cy * cz + sx * sy * sz);
  }
  private mul(i: number, bx: number, by: number, bz: number, bw: number) {
    const q = this.q, o = i * 4, ax = q[o], ay = q[o + 1], az = q[o + 2], aw = q[o + 3];
    q[o] = aw * bx + ax * bw + ay * bz - az * by; q[o + 1] = aw * by - ax * bz + ay * bw + az * bx; q[o + 2] = aw * bz + ax * by - ay * bx + az * bw; q[o + 3] = aw * bw - ax * bx - ay * by - az * bz;
    return this;
  }
  /** bends a finger bone round its own joint line: + closes the hand, - opens it (the lines come with the model: info.hinge) */
  bend(b: string, deg: number) { const i = this.m.bi[b], a = this.m.info.hinge?.[b] as number[] | undefined; if (i === undefined || !a || !deg) return this; const s = Math.sin(deg * D / 2); return this.mul(i, a[0] * s, a[1] * s, a[2] * s, Math.cos(deg * D / 2)); }
  /** same rotation on .L and .R, mirrored */
  both(b: string, x = 0, y = 0, z = 0) { this.rot(b + '.L', x, y, z); this.rot(b + '.R', x, -y, -z); return this; }
  pos(b: string, x = 0, y = 0, z = 0) { const i = this.m.bi[b]; if (i !== undefined) { this.t[i * 3] += x; this.t[i * 3 + 1] += y; this.t[i * 3 + 2] += z; } return this; }
  /** a weapon that is twirled round a finger or thrown: the hand lets it go. w = 0..1 */
  twirl(b: string, w = 1) { const i = this.m.bi[b]; if (i !== undefined) this.free[i] = w; return this; }
  scl(b: string, s: number) { const i = this.m.bi[b]; if (i !== undefined) this.s[i] *= s; return this; }
  /** put an ankle/wrist at its rest position + offset (metres, model space). w = 0..1 */
  ik(limb: string, x: number, y: number, z: number, w = 1, px = 0, py = 0, pz = 0) {
    const a = this.ikOn[limb] ??= new Float32Array(7); a[0] = w; a[1] = x; a[2] = y; a[3] = z; a[4] = px; a[5] = py; a[6] = pz; return this;
  }
  /** glue a hand to a point (rest-pose model coords) riding on another bone, e.g. the off-hand on an axe haft */
  hold(hand: string, bone: string, x: number, y: number, z: number, w = 1) { const g = this.spare.pop() ?? /* rare: once per grip, they are used again */ { hand, bone, x, y, z, w }; g.hand = hand; g.bone = bone; g.x = x; g.y = y; g.z = z; g.w = w; this.grip.push(g); return this; }
  blend(b: Pose, w: number, mask?: Float32Array) {
    const q = this.q, r = b.q;
    for (let i = 0; i < this.n; i++) {
      const k = mask ? w * mask[i] : w; if (k <= 0) continue; const o = i * 4, u = i * 3;
      const s = q[o] * r[o] + q[o + 1] * r[o + 1] + q[o + 2] * r[o + 2] + q[o + 3] * r[o + 3] < 0 ? -k : k;
      let x = q[o] * (1 - k) + r[o] * s, y = q[o + 1] * (1 - k) + r[o + 1] * s, z = q[o + 2] * (1 - k) + r[o + 2] * s, w2 = q[o + 3] * (1 - k) + r[o + 3] * s;
      const l = 1 / Math.hypot(x, y, z, w2); q[o] = x * l; q[o + 1] = y * l; q[o + 2] = z * l; q[o + 3] = w2 * l;
      this.t[u] += (b.t[u] - this.t[u]) * k; this.t[u + 1] += (b.t[u + 1] - this.t[u + 1]) * k; this.t[u + 2] += (b.t[u + 2] - this.t[u + 2]) * k; this.s[i] += (b.s[i] - this.s[i]) * k; this.free[i] += (b.free[i] - this.free[i]) * k;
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

/** What a hand is made to hold: from the wrist to the middle of the grip, the line the haft takes (thumb side), and which way the wrist lies from the haft. All in the rest pose */
interface Fist { i: number; c: P3; a: P3; u: P3; b: P3; m: P3; r: number; /** the way the hand points, from the wrist to the knuckles */ d: P3; /** the thumb's side */ t: P3 | null }
/** a part of the body no hand can pass through: an ellipsoid riding on a bone, in rest-pose coordinates */
interface Solid { i: number; c: P3; r: P3; side: number }
const HELD = /^(sword|axe|hammer|tool|bow|blade|knife|staff)/;
const X = p3(), Y = p3(), W = p3(), H = p3(), P0 = p3(), T9 = new Float64Array(9), K9 = new Float64Array(9), S9 = new Float64Array(9), B9 = new Float64Array(9), /** how far a fist may be rolled away from the elbow, and the cosine of how far an empty hand bends */ ROLL = 48 * D, BEND = Math.cos(72 * D), cross = (o: P3, p: P3, q: P3): P3 => put(o, p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]), dot = (p: P3, q: P3) => p[0] * q[0] + p[1] * q[1] + p[2] * q[2], norm = (o: P3): number => { const l = Math.hypot(o[0], o[1], o[2]); if (l > 1e-9) { o[0] /= l; o[1] /= l; o[2] /= l; } return l; };
/** Turns a Pose into bone matrices. G = bone->model (3x4 rows), out = skin matrices. */
export class Rig {
  G: Float32Array; private kids: number[][] = [];
  /** hands that are closed round something, weapons in them, hafts a second hand can take, and the solid parts of the body */
  private fists: Record<string, Fist> = {}; private held: [number, string][] = []; private hafts: Record<string, number[]> = {}; private solid: Solid[] = []; /** bones that share the roll of an arm: [bone, joint it sits on, parent, whose turn is measured against the parent, line it rolls round, upper arm?] */ private rolls: { i: number; at: number; base: number; of: number; a: P3; up: boolean }[] = [];
  /** off = leave the hands where the clip puts them (for measuring) */ static loose = false;
  constructor(public m: ModelData) {
    this.G = new Float32Array(m.bones.length * 12); m.bones.forEach((b, i) => { this.kids[i] = []; if (b.parent >= 0) this.kids[b.parent].push(i); });
    const info = m.info ?? {}, palm: Record<string, number[]> = info.palm ?? {};
    for (const h of ['hand.L', 'hand.R']) {
      const i = m.bi[h], g: number[] | undefined = info.grip?.[h], pm = palm[h]; if (i === undefined || (!g && !pm)) continue; const w = m.bones[i].pos, q = g ?? [...pm.slice(0, 3), 0, 0, 1], f: Fist = { i, c: [q[0] - w[0], q[1] - w[1], q[2] - w[2]], a: [q[3], q[4], q[5]], u: p3(), b: p3(), m: pm ? [pm[0] - w[0], pm[1] - w[1], pm[2] - w[2]] : [q[0] - w[0], q[1] - w[1], q[2] - w[2]], r: pm?.[3] ?? 0.06, d: pm && pm.length > 6 ? [pm[4], pm[5], pm[6]] : [0, -1, 0], t: info.thumb?.[h] ?? null };
      const k = dot(f.c, f.a); put(f.u, f.a[0] * k - f.c[0], f.a[1] * k - f.c[1], f.a[2] * k - f.c[2]); norm(f.u); cross(f.b, f.a, f.u); this.fists[h] = f; if (g) for (const j of this.kids[i]) if (HELD.test(m.bones[j].name)) { this.held.push([j, h]); this.hafts[m.bones[j].name] = g; }
    }
    for (const s of ['.L', '.R']) for (const [tw, a, b, up] of [['twU', 'armU', 'armL', true], ['twL', 'armL', 'hand', false]] as const) { const i = m.bi[tw + s], u = m.bi[a + s], d = m.bi[b + s]; if (i === undefined) continue; const p = m.bones[u].pos, q = m.bones[d].pos, ax: P3 = [q[0] - p[0], q[1] - p[1], q[2] - p[2]]; norm(ax); this.rolls.push(up ? { i, at: u, base: m.bones[u].parent, of: u, a: ax, up } : { i, at: u, base: u, of: d, a: ax, up }); }
    Object.assign(this.hafts, info.haft ?? {}); for (const [b, c0, c1, c2, r0, r1, r2] of (info.solid ?? []) as [string, number, number, number, number, number, number][]) if (b in m.bi) this.solid.push({ i: m.bi[b], c: [c0, c1, c2], r: [r0, r1, r2], side: b.endsWith('.L') ? 1 : b.endsWith('.R') ? -1 : 0 });
  }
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
  /** which way the elbow points now, so that a hand can be moved without the arm flipping over */
  private elbow(c: number, o: P3): P3 { const b = this.m.bones[c].parent, a = this.m.bones[b].parent, G = this.G; put(X, G[c * 12 + 3] - G[a * 12 + 3], G[c * 12 + 7] - G[a * 12 + 7], G[c * 12 + 11] - G[a * 12 + 11]); put(o, G[b * 12 + 3] - G[a * 12 + 3], G[b * 12 + 7] - G[a * 12 + 7], G[b * 12 + 11] - G[a * 12 + 11]); norm(X); const k = dot(o, X); put(o, o[0] - X[0] * k, o[1] - X[1] * k, o[2] - X[2] * k); if (norm(o) < 0.01) put(o, c === this.m.bi['hand.L'] ? 0.5 : -0.5, -0.6, -0.7); return o; }
  /** give bone i this orientation in the model (rows of T9), whatever its parents do; w = how much of the way */
  private face(p: Pose, i: number, w: number) {
    const G = this.G, o = this.m.bones[i].parent * 12, s = 1 / (Math.hypot(G[o], G[o + 4], G[o + 8]) || 1), R = (r: number, c: number) => (G[o + r] * T9[c] + G[o + 4 + r] * T9[3 + c] + G[o + 8 + r] * T9[6 + c]) * s;
    const m0 = R(0, 0), m1 = R(0, 1), m2 = R(0, 2), m3 = R(1, 0), m4 = R(1, 1), m5 = R(1, 2), m6 = R(2, 0), m7 = R(2, 1), m8 = R(2, 2), t = m0 + m4 + m8; let x: number, y: number, z: number, v: number;
    if (t > 0) { const k = 0.5 / Math.sqrt(t + 1); v = 0.25 / k; x = (m7 - m5) * k; y = (m2 - m6) * k; z = (m3 - m1) * k; } else if (m0 > m4 && m0 > m8) { const k = 2 * Math.sqrt(1 + m0 - m4 - m8); v = (m7 - m5) / k; x = 0.25 * k; y = (m1 + m3) / k; z = (m2 + m6) / k; } else if (m4 > m8) { const k = 2 * Math.sqrt(1 + m4 - m0 - m8); v = (m2 - m6) / k; x = (m1 + m3) / k; y = 0.25 * k; z = (m5 + m7) / k; } else { const k = 2 * Math.sqrt(1 + m8 - m0 - m4); v = (m3 - m1) / k; x = (m2 + m6) / k; y = (m5 + m7) / k; z = 0.25 * k; }
    const q = p.q, j = i * 4, sg = q[j] * x + q[j + 1] * y + q[j + 2] * z + q[j + 3] * v < 0 ? -w : w, e = 1 - w; x = q[j] * e + x * sg; y = q[j + 1] * e + y * sg; z = q[j + 2] * e + z * sg; v = q[j + 3] * e + v * sg; const l = 1 / (Math.hypot(x, y, z, v) || 1); q[j] = x * l; q[j + 1] = y * l; q[j + 2] = z * l; q[j + 3] = v * l; this.sub(p, i);
  }
  /** What a fist does with its weapon. The weapon stays exactly where the clip wants it; the hand comes to it: it tilts until the haft lies in the palm, and it rolls round the haft
   *  until the wrist is no longer bent further than a wrist bends. Turning and sliding the haft inside the fist is allowed. Weapons a clip twirls on purpose are left alone (Pose.twirl) */
  private follow(p: Pose) {
    for (const [w, name] of this.held) {
      const u = w * 3, t = p.t; let w0 = 1 - p.free[w]; if (p.s[w] < 0.5 || w0 < 0.01) continue;
      const G = this.G, o = w * 12, f = this.fists[name], h = f.i * 12, el = this.m.bones[f.i].parent * 12, L = this.hafts[this.m.bones[w].name], s = 1 / (Math.hypot(G[o], G[o + 4], G[o + 8]) || 1), sh = 1 / (Math.hypot(G[h], G[h + 4], G[h + 8]) || 1), hp = this.m.bones[f.i].pos;
      put(Y, (G[o] * L[3] + G[o + 1] * L[4] + G[o + 2] * L[5]) * s, (G[o + 4] * L[3] + G[o + 5] * L[4] + G[o + 6] * L[5]) * s, (G[o + 8] * L[3] + G[o + 9] * L[4] + G[o + 10] * L[5]) * s); // the haft as it lies now
      put(X, (G[h] * f.a[0] + G[h + 1] * f.a[1] + G[h + 2] * f.a[2]) * sh, (G[h + 4] * f.a[0] + G[h + 5] * f.a[1] + G[h + 6] * f.a[2]) * sh, (G[h + 8] * f.a[0] + G[h + 9] * f.a[1] + G[h + 10] * f.a[2]) * sh); if (dot(X, Y) < 0) put(Y, -Y[0], -Y[1], -Y[2]); // held the other way round
      this.point(f.i, hp[0] + f.c[0], hp[1] + f.c[1], hp[2] + f.c[2], H); this.point(w, L[0], L[1], L[2], P0); const d = (H[0] - P0[0]) * Y[0] + (H[1] - P0[1]) * Y[1] + (H[2] - P0[2]) * Y[2]; put(P0, P0[0] + Y[0] * d, P0[1] + Y[1] * d, P0[2] + Y[2] * d);
      const c = dot(X, Y), off = Math.hypot(P0[0] - H[0], P0[1] - H[1], P0[2] - H[2]); w0 *= 1 - Math.min(1, Math.max(0, off * 12 - 0.8)); if (w0 < 0.01) continue; /* set down or thrown: the hand has let go */ cross(W, X, Y); const g = 1 / (1 + c), v0 = W[0], v1 = W[1], v2 = W[2]; // the shortest turn from the fist's line to the haft's
      S9[0] = c + g * v0 * v0; S9[1] = g * v0 * v1 - v2; S9[2] = g * v0 * v2 + v1; S9[3] = g * v0 * v1 + v2; S9[4] = c + g * v1 * v1; S9[5] = g * v1 * v2 - v0; S9[6] = g * v0 * v2 - v1; S9[7] = g * v1 * v2 + v0; S9[8] = c + g * v2 * v2; for (let r = 0; r < 3; r++) for (let e = 0; e < 3; e++) B9[r * 3 + e] = (S9[r * 3] * G[h + e] + S9[r * 3 + 1] * G[h + 4 + e] + S9[r * 3 + 2] * G[h + 8 + e]) * sh;
      for (let r = 0; r < 3; r++) for (let e = 0; e < 3; e++) K9[r * 3 + e] = G[o + r * 4 + e] * s; const ox = G[o + 3], oy = G[o + 7], oz = G[o + 11]; let moved = c < 0.9998 || off > 0.004;
      for (let n = 0; n < 2; n++) { // the wrist wants to lie on the elbow's side of the haft
        put(W, G[el + 3] - P0[0], G[el + 7] - P0[1], G[el + 11] - P0[2]); const k = dot(W, Y); put(W, W[0] - Y[0] * k, W[1] - Y[1] * k, W[2] - Y[2] * k); let roll = 0;
        if (norm(W) > 0.02) { put(X, B9[0] * f.u[0] + B9[1] * f.u[1] + B9[2] * f.u[2], B9[3] * f.u[0] + B9[4] * f.u[1] + B9[5] * f.u[2], B9[6] * f.u[0] + B9[7] * f.u[1] + B9[8] * f.u[2]); const cs = dot(X, W), sn = Y[0] * (X[1] * W[2] - X[2] * W[1]) + Y[1] * (X[2] * W[0] - X[0] * W[2]) + Y[2] * (X[0] * W[1] - X[1] * W[0]), an = Math.atan2(sn, cs); roll = Math.sign(an) * Math.max(0, Math.abs(an) - ROLL); }
        if (!moved && roll === 0) break; moved = true; const cr = Math.cos(roll), sr = Math.sin(roll), q = 1 - cr; for (let e = 0; e < 3; e++) { const x = B9[e], y = B9[3 + e], z = B9[6 + e], a = (Y[0] * x + Y[1] * y + Y[2] * z) * q; T9[e] = x * cr + (Y[1] * z - Y[2] * y) * sr + Y[0] * a; T9[3 + e] = y * cr + (Y[2] * x - Y[0] * z) * sr + Y[1] * a; T9[6 + e] = z * cr + (Y[0] * y - Y[1] * x) * sr + Y[2] * a; }
        for (let r = 0; r < 3; r++) goal[r] = P0[r] - (T9[r * 3] * f.c[0] + T9[r * 3 + 1] * f.c[1] + T9[r * 3 + 2] * f.c[2]) / sh; this.limb(p, name, goal, w0, this.elbow(f.i, pole)); if (roll === 0) break;
      }
      if (!moved) continue; this.face(p, f.i, w0); T9.set(K9); this.face(p, w, 1); const b0 = this.m.bones[w].pos, s2 = sh * sh, dx = ox - G[h + 3], dy = oy - G[h + 7], dz = oz - G[h + 11]; // and the weapon back to where it was
      t[u] = (G[h] * dx + G[h + 4] * dy + G[h + 8] * dz) * s2 - (b0[0] - hp[0]); t[u + 1] = (G[h + 1] * dx + G[h + 5] * dy + G[h + 9] * dz) * s2 - (b0[1] - hp[1]); t[u + 2] = (G[h + 2] * dx + G[h + 6] * dy + G[h + 10] * dz) * s2 - (b0[2] - hp[2]); this.sub(p, w);
    }
  }
  /** an empty hand never folds back on its own forearm */
  private wrist(p: Pose, f: Fist) {
    const G = this.G, i = f.i, h = i * 12, b = this.m.bones[i], e = b.parent, el = e * 12, r = b.pos, q = this.m.bones[e].pos; put(P0, r[0] - q[0], r[1] - q[1], r[2] - q[2]); norm(P0); const go = (o: number, v: P3, a: P3) => { put(v, G[o] * a[0] + G[o + 1] * a[1] + G[o + 2] * a[2], G[o + 4] * a[0] + G[o + 5] * a[1] + G[o + 6] * a[2], G[o + 8] * a[0] + G[o + 9] * a[1] + G[o + 10] * a[2]); norm(v); };
    go(el, X, P0); go(h, Y, f.d); const c = dot(X, Y); if (c >= BEND) return; const an = Math.acos(Math.max(-1, c)), k = 1 - Math.acos(BEND) / an; this.turn(p, i, put(from, Y[0], Y[1], Y[2]), put(to, X[0], X[1], X[2]), k); this.sub(p, i);
  }
  /** the second hand closes round the haft: its palm turns to it and the wrist lies on the elbow's side */
  private grasp(p: Pose, f: Fist, name: string, bone: number, g: Grip, haft: number[]) {
    const G = this.G, o = bone * 12, s = 1 / (Math.hypot(G[o], G[o + 4], G[o + 8]) || 1), k = (g.x - haft[0]) * haft[3] + (g.y - haft[1]) * haft[4] + (g.z - haft[2]) * haft[5], el = this.m.bones[f.i].parent * 12; this.point(bone, haft[0] + haft[3] * k, haft[1] + haft[4] * k, haft[2] + haft[5] * k, H);
    put(Y, (G[o] * haft[3] + G[o + 1] * haft[4] + G[o + 2] * haft[5]) * s, (G[o + 4] * haft[3] + G[o + 5] * haft[4] + G[o + 6] * haft[5]) * s, (G[o + 8] * haft[3] + G[o + 9] * haft[4] + G[o + 10] * haft[5]) * s);
    for (let n = 0; n < 2; n++) {
      put(W, G[el + 3] - H[0], G[el + 7] - H[1], G[el + 11] - H[2]); const d = dot(W, Y); put(W, W[0] - Y[0] * d, W[1] - Y[1] * d, W[2] - Y[2] * d); if (norm(W) < 1e-4) return; cross(X, Y, W);
      for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) T9[r * 3 + c] = Y[r] * f.a[c] + W[r] * f.u[c] + X[r] * f.b[c]; for (let r = 0; r < 3; r++) goal[r] = H[r] - (T9[r * 3] * f.c[0] + T9[r * 3 + 1] * f.c[1] + T9[r * 3 + 2] * f.c[2]); this.limb(p, name, goal, g.w, put(pole, 0.6 * (name.endsWith('.L') ? 1 : -1), -0.8, -0.3));
    }
    this.face(p, f.i, g.w);
  }
  /** no hand sinks into the body: whatever is inside comes out the shortest way, and the arm follows */
  private clear(p: Pose, name: string) {
    const f = this.fists[name], G = this.G, o = f.i * 12, sd = name.endsWith('.L') ? 1 : -1;
    for (let n = 0; n < 3; n++) {
      put(W, 0, 0, 0); let hit = 0; put(H, G[o] * f.m[0] + G[o + 1] * f.m[1] + G[o + 2] * f.m[2] + G[o + 3], G[o + 4] * f.m[0] + G[o + 5] * f.m[1] + G[o + 6] * f.m[2] + G[o + 7], G[o + 8] * f.m[0] + G[o + 9] * f.m[1] + G[o + 10] * f.m[2] + G[o + 11]);
      for (const b of this.solid) {
        const e = b.i * 12, s2 = 1 / (G[e] * G[e] + G[e + 4] * G[e + 4] + G[e + 8] * G[e + 8] || 1), r0 = this.m.bones[b.i].pos, x = H[0] + W[0] - G[e + 3], y = H[1] + W[1] - G[e + 7], z = H[2] + W[2] - G[e + 11], a0 = b.r[0] + f.r, a1 = b.r[1] + f.r, a2 = b.r[2] + f.r;
        const qx = (G[e] * x + G[e + 4] * y + G[e + 8] * z) * s2 + r0[0] - b.c[0], qy = (G[e + 1] * x + G[e + 5] * y + G[e + 9] * z) * s2 + r0[1] - b.c[1], qz = (G[e + 2] * x + G[e + 6] * y + G[e + 10] * z) * s2 + r0[2] - b.c[2], l = Math.sqrt((qx / a0) ** 2 + (qy / a1) ** 2 + (qz / a2) ** 2); if (l >= 1 || l < 1e-4) continue;
        /* straight along the slope of the ellipsoid, not away from its middle: a hand on a flat belly goes forward, not sideways */ let nx = qx / (a0 * a0), ny = qy / (a1 * a1), nz = qz / (a2 * a2); const nl = Math.hypot(nx, ny, nz) || 1; nx /= nl; ny /= nl; nz /= nl; const A2 = (nx / a0) ** 2 + (ny / a1) ** 2 + (nz / a2) ** 2, B = (qx * nx) / (a0 * a0) + (qy * ny) / (a1 * a1) + (qz * nz) / (a2 * a2), k = Math.min(0.4, (-B + Math.sqrt(Math.max(0, B * B - A2 * (l * l - 1)))) / A2);
        W[0] += (G[e] * nx + G[e + 1] * ny + G[e + 2] * nz) * k; W[1] += (G[e + 4] * nx + G[e + 5] * ny + G[e + 6] * nz) * k; W[2] += (G[e + 8] * nx + G[e + 9] * ny + G[e + 10] * nz) * k; hit++;
      }
      if (!hit) return; put(goal, G[o + 3] + W[0], G[o + 7] + W[1], G[o + 11] + W[2]); for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) T9[r * 3 + c] = G[o + r * 4 + c]; const s = Math.hypot(T9[0], T9[3], T9[6]) || 1; for (let i = 0; i < 9; i++) T9[i] /= s; this.elbow(f.i, pole); pole[0] += 0.25 * sd; this.limb(p, name, goal, 1, pole); this.face(p, f.i, 1); if (Math.hypot(W[0], W[1], W[2]) < 0.004) return;
    }
  }
  /** Hands are told where to be and how to lie; whether an arm can do that is another matter. When the thumb ends up far from where the elbow has it, or the wrist is bent too sharply, the elbow gives way,
   *  as it does in life: it swings round the line from shoulder to wrist to where the whole arm is most at ease. The hand itself stays where it is. A blend of seven places instead of the best one, so it never jumps */
  private elbows(p: Pose, name: string, f: Fist) {
    if (!f.t) return; const G = this.G, h = f.i * 12, e = this.m.bones[f.i].parent, a = this.m.bones[e].parent, eo = e * 12, ao = a * 12, sd = name.endsWith('.L') ? 1 : -1; put(from, G[eo + 3] - G[ao + 3], G[eo + 7] - G[ao + 7], G[eo + 11] - G[ao + 11]); put(to, G[h + 3] - G[eo + 3], G[h + 7] - G[eo + 7], G[h + 11] - G[eo + 11]); const l1 = norm(from), l2 = norm(to), bent = Math.min(1, (0.9 - dot(from, to)) / 0.3); if (bent <= 0 || l1 < 1e-4 || l2 < 1e-4) return;
    const go = (v: P3, q: P3) => { put(v, G[h] * q[0] + G[h + 1] * q[1] + G[h + 2] * q[2], G[h + 4] * q[0] + G[h + 5] * q[1] + G[h + 6] * q[2], G[h + 8] * q[0] + G[h + 9] * q[1] + G[h + 10] * q[2]); norm(v); }; go(Y, f.t); go(d, f.d); // thumb's side and the way the hand points
    put(H, G[h + 3] - G[ao + 3], G[h + 7] - G[ao + 7], G[h + 11] - G[ao + 11]); const L = norm(H), r = dot(from, H), side = Math.sqrt(Math.max(0, 1 - r * r)); if (side < 0.05) return; put(P0, from[0] - H[0] * r, from[1] - H[1] * r, from[2] - H[2] * r); norm(P0);
    const at = (b: number) => { const c = Math.cos(b), s = Math.sin(b); put(pole, P0[0] * c + (H[1] * P0[2] - H[2] * P0[1]) * s, P0[1] * c + (H[2] * P0[0] - H[0] * P0[2]) * s, P0[2] * c + (H[0] * P0[1] - H[1] * P0[0]) * s); };
    let sum = 0, best = 0, none = 0; for (let i = -3; i <= 3; i++) {
      const b = i * 24 * D; at(b); put(from, H[0] * r + pole[0] * side, H[1] * r + pole[1] * side, H[2] * r + pole[2] * side); put(to, H[0] * L - from[0] * l1, H[1] * L - from[1] * l1, H[2] * L - from[2] * l1); norm(to); const k = -dot(from, to); put(X, -from[0] - to[0] * k, -from[1] - to[1] * k, -from[2] - to[2] * k); if (norm(X) < 0.05) continue; const q = dot(Y, to); put(W, Y[0] - to[0] * q, Y[1] - to[1] * q, Y[2] - to[2] * q); const clear = norm(W);
      const wr = (Math.acos(Math.max(-1, Math.min(1, dot(X, W)))) / D - 55) / 55, fl = (Math.acos(Math.max(-1, Math.min(1, dot(to, d)))) / D - 45) / 35, rib = Math.max(0, -0.15 - pole[0] * sd) * 3, cost = (wr > 0 ? wr * wr * Math.min(1, clear * 2) : 0) + (fl > 0 ? fl * fl : 0) + rib * rib + i * i * 0.055; if (i === 0) none = cost; const w = Math.exp(-cost * 2.6); sum += w; best += w * b;
    }
    const by = best / (sum || 1) * bent * Math.min(1, Math.max(0, none - 0.1) * 2.5); if (Math.abs(by) < 0.02) return; at(by);
    const s = 1 / (Math.hypot(G[h], G[h + 4], G[h + 8]) || 1); for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) T9[i * 3 + j] = G[h + i * 4 + j] * s; put(goal, G[h + 3], G[h + 7], G[h + 11]); this.limb(p, name, goal, 1, pole); this.face(p, f.i, 1);
  }
  /** The turn of a bone against the one before it, taken apart into swing and roll. The top of the upper arm swings and does not roll; the lower half of the forearm rolls with the hand */
  private share() {
    const G = this.G;
    for (const k of this.rolls) {
      const b = k.base * 12, o = k.of * 12, h = k.i * 12, j = k.at * 12, sb = 1 / (Math.hypot(G[b], G[b + 4], G[b + 8]) || 1), so = 1 / (Math.hypot(G[o], G[o + 4], G[o + 8]) || 1), s = Math.hypot(G[j], G[j + 4], G[j + 8]), M = (r: number, c: number) => (G[b + r] * G[o + c] + G[b + 4 + r] * G[o + 4 + c] + G[b + 8 + r] * G[o + 8 + c]) * sb * so;
      const m0 = M(0, 0), m4 = M(1, 1), m8 = M(2, 2), t = m0 + m4 + m8; let x: number, y: number, z: number, w: number;
      if (t > 0) { const q = 0.5 / Math.sqrt(t + 1); w = 0.25 / q; x = (M(2, 1) - M(1, 2)) * q; y = (M(0, 2) - M(2, 0)) * q; z = (M(1, 0) - M(0, 1)) * q; } else if (m0 > m4 && m0 > m8) { const q = 2 * Math.sqrt(1 + m0 - m4 - m8); w = (M(2, 1) - M(1, 2)) / q; x = 0.25 * q; y = (M(0, 1) + M(1, 0)) / q; z = (M(0, 2) + M(2, 0)) / q; } else if (m4 > m8) { const q = 2 * Math.sqrt(1 + m4 - m0 - m8); w = (M(0, 2) - M(2, 0)) / q; x = (M(0, 1) + M(1, 0)) / q; y = 0.25 * q; z = (M(1, 2) + M(2, 1)) / q; } else { const q = 2 * Math.sqrt(1 + m8 - m0 - m4); w = (M(1, 0) - M(0, 1)) / q; x = (M(0, 2) + M(2, 0)) / q; y = (M(1, 2) + M(2, 1)) / q; z = 0.25 * q; }
      const [ax, ay, az] = k.a; let d = x * ax + y * ay + z * az; const n = Math.hypot(d, w); let qx: number, qy: number, qz: number, qw: number;
      if (k.up) { let c = 1, e = 0; if (n > 1e-4) { c = w / n; e = -d / n; } const tx = ax * e, ty = ay * e, tz = az * e; qx = w * tx + x * c + y * tz - z * ty; qy = w * ty - x * tz + y * c + z * tx; qz = w * tz + x * ty - y * tx + z * c; qw = w * c - x * tx - y * ty - z * tz; }
      else { if (w < 0) { w = -w; d = -d; } const a = Math.max(-1.05, Math.min(1.05, Math.atan2(d, w) * 0.62)), e = Math.sin(a); qx = ax * e; qy = ay * e; qz = az * e; qw = Math.cos(a); }
      const r0 = 1 - 2 * (qy * qy + qz * qz), r1 = 2 * (qx * qy - qz * qw), r2 = 2 * (qx * qz + qy * qw), r3 = 2 * (qx * qy + qz * qw), r4 = 1 - 2 * (qx * qx + qz * qz), r5 = 2 * (qy * qz - qx * qw), r6 = 2 * (qx * qz - qy * qw), r7 = 2 * (qy * qz + qx * qw), r8 = 1 - 2 * (qx * qx + qy * qy), f = sb * s;
      for (let r = 0; r < 12; r += 4) { const u = G[b + r] * f, v = G[b + r + 1] * f, q = G[b + r + 2] * f; G[h + r] = u * r0 + v * r3 + q * r6; G[h + r + 1] = u * r1 + v * r4 + q * r7; G[h + r + 2] = u * r2 + v * r5 + q * r8; G[h + r + 3] = G[j + r + 3]; }
    }
  }
  /** pose -> matrices (writes 12 floats per bone into out at offset) */
  solve(p: Pose, out: Float32Array, off = 0) {
    const bs = this.m.bones; for (let i = 0; i < bs.length; i++) this.bone(p, i);
    for (const k in p.ikOn) { const a = p.ikOn[k]; if (a[0] <= 0.001) continue; const i = this.m.bi[k]; if (i === undefined) continue; const b = bs[i].pos, leg = k.startsWith('foot'), sd = k.endsWith('.L') ? 1 : -1;
      this.limb(p, k, put(goal, b[0] + a[1], b[1] + a[2], b[2] + a[3]), a[0], leg ? put(pole, 0.18 * sd + a[4], a[5], 1 + a[6]) : put(pole, 0.5 * sd + a[4], -0.6 + a[5], -0.7 + a[6]));
      if (leg) { // keep the sole level unless the clip turned the foot itself
        const G = this.G, o = i * 12, q = p.q, j = i * 4; const s = Math.hypot(G[o], G[o + 4], G[o + 8]) || 1; const lx = 2 * (q[j] * q[j + 1] - q[j + 2] * q[j + 3]), ly = 1 - 2 * (q[j] * q[j] + q[j + 2] * q[j + 2]), lz = 2 * (q[j + 1] * q[j + 2] + q[j] * q[j + 3]);
        this.turn(p, i, put(from, G[o + 1] / s, G[o + 5] / s, G[o + 9] / s), put(to, lx, ly, lz), a[0]); this.sub(p, i); } }
    const tight = !Rig.loose, held = p.grip; if (tight) { this.follow(p); if (this.solid.length) for (const h in this.fists) { let w = 0; for (const g of held) if (g.hand === h) w += g.w; if (w < 0.5) this.clear(p, h); } }
    if (tight) for (const h in this.fists) { let busy = false; for (const q of this.held) if (q[1] === h) busy = true; for (const g of held) if (g.hand === h && g.w > 0.5) busy = true; if (!busy) this.wrist(p, this.fists[h]); }
    for (const g of held) { if (g.w <= 0.001) continue; const j = this.m.bi[g.bone]; if (j === undefined) continue; const f = this.fists[g.hand], line = this.hafts[g.bone]; if (tight && f && line) { this.grasp(p, f, g.hand, j, g, line); continue; } const sd = g.hand.endsWith('.L') ? 1 : -1; this.limb(p, g.hand, this.point(j, g.x, g.y, g.z, goal), g.w, put(pole, 0.6 * sd, -0.8, -0.3)); }
    if (tight && this.rolls.length) for (const h in this.fists) this.elbows(p, h, this.fists[h]); if (this.rolls.length) this.share(); this.skin(out, off);
  }
  skin(out: Float32Array, off = 0) { const G = this.G, bs = this.m.bones; for (let i = 0; i < bs.length; i++) { const o = i * 12, b = bs[i].pos; for (let r = 0; r < 3; r++) { const h = o + r * 4, k = off + h; out[k] = G[h]; out[k + 1] = G[h + 1]; out[k + 2] = G[h + 2]; out[k + 3] = G[h + 3] - G[h] * b[0] - G[h + 1] * b[1] - G[h + 2] * b[2]; } } }
}
