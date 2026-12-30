// Poses told in root space: where a fist is, which way the haft points and which way the edge looks. The arms are solved onto that, so a heavy weapon keeps its weight and
// lands exactly where it should. Rest positions come from the model itself.
import { lerp } from './lib';
import type { Pose } from '../view/rig';

export type V = [number, number, number]; export type M = number[]; export type Side = 'L' | 'R';
export const D = Math.PI / 180, I: M = [1, 0, 0, 0, 1, 0, 0, 0, 1];
export const add = (a: V, b: V, k = 1): V => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], dot = (a: V, b: V) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], len = (a: V) => Math.hypot(a[0], a[1], a[2]);
export const cross = (a: V, b: V): V => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = (a: V): V => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, mix = (a: V, b: V, k: number): V => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
export const mul = (a: M, b: M): M => { const r: M = []; for (let i = 0; i < 9; i += 3) for (let j = 0; j < 3; j++) r.push(a[i] * b[j] + a[i + 1] * b[j + 3] + a[i + 2] * b[j + 6]); return r; }, tr = (m: M): M => [m[0], m[3], m[6], m[1], m[4], m[7], m[2], m[5], m[8]];
export const app = (m: M, a: V): V => [m[0] * a[0] + m[1] * a[1] + m[2] * a[2], m[3] * a[0] + m[4] * a[1] + m[5] * a[2], m[6] * a[0] + m[7] * a[1] + m[8] * a[2]], cols = (x: V, y: V, z: V): M => [x[0], y[0], z[0], x[1], y[1], z[1], x[2], y[2], z[2]];
export const rx = (a: number): M => { const c = Math.cos(a * D), s = Math.sin(a * D); return [1, 0, 0, 0, c, -s, 0, s, c]; }, ry = (a: number): M => { const c = Math.cos(a * D), s = Math.sin(a * D); return [c, 0, s, 0, 1, 0, -s, 0, c]; }, rz = (a: number): M => { const c = Math.cos(a * D), s = Math.sin(a * D); return [c, -s, 0, s, c, 0, 0, 0, 1]; };
export const frame = (a: V, n: V): M => { const x = unit(a), y = unit(n); return cols(x, y, cross(x, y)); };
export const turn = (ax: V, a: number): M => { const [x, y, z] = unit(ax), c = Math.cos(a), s = Math.sin(a), k = 1 - c; return [c + x * x * k, x * y * k - z * s, x * z * k + y * s, x * y * k + z * s, c + y * y * k, y * z * k - x * s, x * z * k - y * s, y * z * k + x * s, c + z * z * k]; };

/** where the fist goes, which way the thumb side points, which way the knuckles point, from the wrist to the middle of the fist (rest pose), where the elbow goes */
export interface Reach { g: V; f: V; kn?: V; tip?: V; pole?: V }
/** wraps the pose, remembers what was done to it, and can answer "where is this point now?" */
export class Act {
  R: Record<string, M> = {}; T: Record<string, V> = {};
  constructor(public p: Pose) {}
  rest(b: string): V { return this.p.m.bones[this.p.m.bi[b]].pos; }
  rot(b: string, x: number, y = 0, z = 0) { this.p.rot(b, x, 0, 0); if (y) this.p.rot(b, 0, y, 0); if (z) this.p.rot(b, 0, 0, z); this.R[b] = mul(this.R[b] ?? I, mul(mul(rx(x), ry(y)), rz(z))); return this; }
  both(b: string, x: number, y = 0, z = 0) { return this.rot(b + '.L', x, y, z).rot(b + '.R', x, -y, -z); }
  pos(b: string, x: number, y: number, z: number) { this.p.pos(b, x, y, z); this.T[b] = add(this.T[b] ?? [0, 0, 0], [x, y, z]); return this; }
  scl(b: string, s: number) { this.p.scl(b, s); return this; }
  ik(b: string, x: number, y: number, z: number, w = 1) { this.p.ik(b, x, y, z, w); return this; }
  at(b: string): [M, V] { const i = this.p.m.bi[b], u = this.p.m.bones[i].parent, me = this.R[b] ?? I, t = this.T[b] ?? [0, 0, 0]; if (u < 0) return [me, add(this.rest(b), t)]; const q = this.p.m.bones[u].name, [r, o] = this.at(q), d = add(add(this.rest(b), this.rest(q), -1), t); return [mul(r, me), add(o, app(r, d))]; }
  pt(b: string, q: V): V { const [r, o] = this.at(b); return add(o, app(r, add(q, this.rest(b), -1))); }
  put(b: string, m: M) { return this.rot(b, Math.atan2(-m[5], m[8]) / D, Math.asin(Math.max(-1, Math.min(1, m[2]))) / D, Math.atan2(-m[1], m[0]) / D); }
  /** x y z of the hips, lean forward, twist left, tilt to the right - spread over hips, spine and chest */
  body([x, y, z, lean, twist, tilt]: number[]) { this.pos('hips', x, y, z).rot('hips', lean * 0.25, twist * 0.32, tilt * 0.3).rot('spine', lean * 0.35, twist * 0.3, tilt * 0.35).rot('chest', lean * 0.4, twist * 0.38, tilt * 0.35); return this; }
  /** the head turns towards a point; x y z is added on top */
  look(q: V, k = 1, x = 0, y = 0, z = 0) { const [r] = this.at('neck'), d = app(tr(r), unit(add(q, this.at('head')[1], -1))), c = (v: number, m: number) => Math.max(-m, Math.min(m, v)); return this.rot('head', c(-Math.asin(d[1]) / D, 42) * k + x, c(Math.atan2(d[0], d[2]) / D, 62) * k + y, z); }
  feet(l: number[], r: number[], lp = 0, rp = 0, out = 8) { this.ik('foot.L', l[0], l[1], l[2]).ik('foot.R', r[0], r[1], r[2]); return this.rot('foot.L', lp, out, 0).rot('foot.R', rp, -out, 0); }
  arm(s: Side, o: Reach) {
    const k = s === 'L' ? 1 : -1, C = 'clav.' + s, U = 'armU.' + s, E = 'armL.' + s, W = 'hand.' + s, a0 = add(this.rest(E), this.rest(U), -1), b0 = add(this.rest(W), this.rest(E), -1), n0 = cross(a0, b0), la = len(a0), lb = len(b0), tip = o.tip ?? [0.03 * k, -0.07, 0.04], Z: V = [0, 0, 1];
    const want = app(tr(this.at('chest')[0]), unit(add(o.g, this.at(C)[1], -1))), have = unit(add(this.rest(U), this.rest(C), -1)), ax = cross(have, want); this.put(C, turn(ax, Math.min(1.5, Math.atan2(len(ax), dot(have, want))) * 0.2));   // the shoulder goes some of the way
    const rp = this.at(C)[0], S = this.at(U)[1], pole = o.pole ?? [0.75 * k, -0.5, -0.45]; let w = o.g, ru = I, rl = I, rh = I;
    for (let i = 0; i < 5; i++) {
      const d = add(w, S, -1), m = Math.min(len(d), la + lb - 0.004), e = unit(d), ca = (la * la + m * m - lb * lb) / (2 * la * m), a = add([e[0] * la * ca, e[1] * la * ca, e[2] * la * ca], unit(add(pole, e, -dot(pole, e))), la * Math.sqrt(Math.max(0, 1 - ca * ca))), b = add([e[0] * m, e[1] * m, e[2] * m], a, -1), n = cross(a, b);
      ru = mul(frame(a, n), tr(frame(a0, n0))); rl = mul(frame(b, n), tr(frame(b0, n0)));
      const z = unit(o.f), u = o.kn ?? b, h0: V = unit(o.kn ? [0.93 * k, -0.36, 0] : [b0[0], b0[1], 0]), h1 = unit(add(u, z, -dot(u, z))); rh = mul(cols(h1, cross(z, h1), z), tr(cols(h0, cross(Z, h0), Z))); w = add(o.g, app(rh, tip), -1);
    }
    return this.put(U, mul(tr(rp), ru)).put(E, mul(tr(ru), rl)).put(W, mul(tr(rl), rh));
  }
  /** a weapon that rests in the fist `s` with its haft along +Z and its edge towards `edge`: the grip goes to g, the haft points along f, the edge looks along e. Told as for the left side; the right one is its mirror image.
   *  g moves along with the hips, so a leap or a crouch takes the arms with it */
  wield(s: Side, bone: string, [gx, gy, gz, fx, fy, fz, ex, ey, ez]: number[], pole: V = [0.75, -0.5, -0.45]) {
    const k = s === 'L' ? 1 : -1, h = this.T.hips ?? [0, 0, 0], g: V = [gx * k + h[0], gy + h[1], gz + h[2]], z = unit([fx * k, fy, fz]), e: V = [ex * k, ey, ez], q = dot(e, z), y = unit([z[0] * q - e[0], z[1] * q - e[1], z[2] * q - e[2]]), tip = add(this.rest(bone), this.rest('hand.' + s), -1);
    this.arm(s, { g, f: z, tip, pole: [pole[0] * k, pole[1], pole[2]] }); return this.put(bone, mul(tr(this.at('hand.' + s)[0]), cols(cross(y, z), y, z)));
  }
}
/** keyframed rows of numbers: kv(t, [0, A], [.3, B, 'out'], ...) */
const EASE: Record<string, (t: number) => number> = { lin: t => t, io: t => t * t * (3 - 2 * t), in: t => t * t, out: t => 1 - (1 - t) * (1 - t), in3: t => t * t * t, out3: t => 1 - (1 - t) ** 3, back: t => { const c = 1.70158; return 1 + (c + 1) * (t - 1) ** 3 + c * (t - 1) ** 2; } };
export function kv(t: number, ...k: [number, number[], string?][]): number[] {
  if (t <= k[0][0]) return k[0][1];
  for (let i = 1; i < k.length; i++) if (t <= k[i][0]) { const a = k[i - 1][1], b = k[i][1], u = EASE[k[i][2] ?? 'io']((t - k[i - 1][0]) / Math.max(1e-6, k[i][0] - k[i - 1][0])); return a.map((v, j) => v + (b[j] - v) * u); }
  return k[k.length - 1][1];
}
