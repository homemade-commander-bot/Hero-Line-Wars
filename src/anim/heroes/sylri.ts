// Sylri Nightwhisper: still, precise, sardonic. Nothing moves that does not need to; then everything moves at once.
// The top half is a small posing kit (reach / aim / keys) that vyrel.ts and korrigan.ts share.
import { breathe, clip, gait, kf, sin, wob, type ClipCtx, type Clips } from '../lib';
import { Pose } from '../../view/rig';

// ================================================================= posing kit
export type V3 = [number, number, number]; type Q = [number, number, number, number]; type Side = 'L' | 'R'; export type PoseFn = (p: Pose) => void;
const D = Math.PI / 180;
export const add = (a: V3, b: V3, k = 1): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
export const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], len = (a: V3) => Math.hypot(a[0], a[1], a[2]);
export const norm = (a: V3): V3 => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
export const mix3 = (a: V3, b: V3, t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const qm = (a: Q, b: Q): Q => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
const qi = (q: Q): Q => [-q[0], -q[1], -q[2], q[3]], qn = (q: Q): Q => { const l = 1 / (Math.hypot(...q) || 1); return [q[0] * l, q[1] * l, q[2] * l, q[3] * l]; };
export const qr = (q: Q, v: V3): V3 => { const u: V3 = [q[0], q[1], q[2]], c = cross(u, v), e = cross(u, c); return [v[0] + 2 * (q[3] * c[0] + e[0]), v[1] + 2 * (q[3] * c[1] + e[1]), v[2] + 2 * (q[3] * c[2] + e[2])]; };
const axq = (a: V3, deg: number): Q => { const n = norm(a), s = Math.sin(deg * D / 2); return [n[0] * s, n[1] * s, n[2] * s, Math.cos(deg * D / 2)]; };
const arc = (a: V3, b: V3): Q => { const x = norm(a), y = norm(b), d = dot(x, y); if (d < -0.9999) return axq(Math.abs(x[0]) < 0.9 ? cross(x, [1, 0, 0]) : cross(x, [0, 1, 0]), 180); const c = cross(x, y); return qn([c[0], c[1], c[2], 1 + d]); };
const mq = (up: V3, fwd: V3): Q => { // rotation taking +Y -> up, +Z -> fwd
  const z = norm(fwd), x = norm(cross(up, z)), y = cross(z, x), t = x[0] + y[1] + z[2]; let q: Q;
  if (t > 0) { const s = Math.sqrt(t + 1) * 2; q = [(y[2] - z[1]) / s, (z[0] - x[2]) / s, (x[1] - y[0]) / s, s / 4]; } else if (x[0] > y[1] && x[0] > z[2]) { const s = Math.sqrt(1 + x[0] - y[1] - z[2]) * 2; q = [s / 4, (y[0] + x[1]) / s, (z[0] + x[2]) / s, (y[2] - z[1]) / s]; }
  else if (y[1] > z[2]) { const s = Math.sqrt(1 + y[1] - x[0] - z[2]) * 2; q = [(y[0] + x[1]) / s, s / 4, (z[1] + y[2]) / s, (z[0] - x[2]) / s]; } else { const s = Math.sqrt(1 + z[2] - x[0] - y[1]) * 2; q = [(z[0] + x[2]) / s, (z[1] + y[2]) / s, s / 4, (x[1] - y[0]) / s]; }
  return qn(q);
};
const rest = (p: Pose, b: string): V3 => p.m.bones[p.m.bi[b]].pos as V3;
const getq = (p: Pose, i: number): Q => [p.q[i * 4], p.q[i * 4 + 1], p.q[i * 4 + 2], p.q[i * 4 + 3]];
const setq = (p: Pose, i: number, q: Q, w = 1) => { let r = q; if (w < 1) { const a = getq(p, i), s = a[0] * q[0] + a[1] * q[1] + a[2] * q[2] + a[3] * q[3] < 0 ? -w : w; r = qn([a[0] * (1 - w) + q[0] * s, a[1] * (1 - w) + q[1] * s, a[2] * (1 - w) + q[2] * s, a[3] * (1 - w) + q[3] * s]); } p.q.set(r, i * 4); };
/** where a bone is right now (model space), before leg IK */
export function world(p: Pose, bone: string): { q: Q; p: V3 } {
  const m = p.m, path: number[] = []; for (let i = m.bi[bone]; i >= 0; i = m.bones[i].parent) path.push(i); let q: Q = [0, 0, 0, 1], o: V3 = [0, 0, 0], par: V3 = [0, 0, 0];
  for (let k = path.length - 1; k >= 0; k--) { const i = path[k], b = m.bones[i].pos as V3; o = add(o, qr(q, [b[0] - par[0] + p.t[i * 3], b[1] - par[1] + p.t[i * 3 + 1], b[2] - par[2] + p.t[i * 3 + 2]])); q = qm(q, getq(p, i)); par = b; } return { q, p: o };
}
/** a rest-pose point carried along by a bone */
export const on = (p: Pose, bone: string, v: V3): V3 => { const w = world(p, bone); return add(w.p, qr(w.q, add(v, rest(p, bone), -1))); };
/** turn a bone round any rest-space axis */
export const spin = (p: Pose, bone: string, axis: V3, deg: number) => { const i = p.m.bi[bone]; if (i !== undefined) setq(p, i, qm(getq(p, i), axq(axis, deg))); };
/** bend the arm so the wrist is at T (model space); pole = where the elbow points */
export function reach(p: Pose, s: Side, T: V3, pole: V3 = [s === 'L' ? 0.7 : -0.7, -0.8, -0.5], w = 1) {
  const ia = p.m.bi['armU.' + s], ib = p.m.bi['armL.' + s], par = world(p, 'clav.' + s), a = rest(p, 'armU.' + s), b = rest(p, 'armL.' + s), c = rest(p, 'hand.' + s), v1 = add(b, a, -1), v2 = add(c, b, -1), l1 = len(v1), l2 = len(v2);
  const A = add(par.p, qr(par.q, add(a, rest(p, 'clav.' + s), -1))), d = add(T, A, -1), L = len(d) || 1e-5, u = norm(d), M = Math.max(Math.abs(l1 - l2) + 0.01, Math.min(L, (l1 + l2) * 0.998)), ca = Math.max(-1, Math.min(1, (l1 * l1 + M * M - l2 * l2) / (2 * l1 * M))), sa = Math.sqrt(1 - ca * ca), e = norm(add(pole, u, -dot(pole, u)));
  const k1: V3 = [u[0] * ca + e[0] * sa, u[1] * ca + e[1] * sa, u[2] * ca + e[2] * sa], K = add(A, k1, l1), E = add(A, u, M); const qa = qm(arc(qr(par.q, v1), k1), par.q), qb = qm(arc(qr(qa, v2), add(E, K, -1)), qa); setq(p, ia, qm(qi(par.q), qa), w); setq(p, ib, qm(qi(qa), qb), w);
}
const frame = (p: Pose, f: string): Q => { const a = p.m.info.frames?.[f]; return a ? mq([a[0], a[1], a[2]], [a[3], a[4], a[5]]) : [0, 0, 0, 1]; };
export const facing = (p: Pose, up: V3, fwd: V3, f: string): Q => qm(mq(up, fwd), qi(frame(p, f)));
/** point a bone: its rest frame (info.frames[f] = up xyz, forward xyz) is turned to up / fwd in model space. Hands hand part of the twist to the forearm. */
export function aim(p: Pose, bone: string, up: V3, fwd: V3, w = 1, f = bone) {
  const i = p.m.bi[bone], j = p.m.bones[i].parent, want = facing(p, up, fwd, f); let h = qm(qi(world(p, p.m.bones[j].name).q), want);
  if (bone.startsWith('hand')) { const ax = norm(add(rest(p, bone), p.m.bones[j].pos as V3, -1)), k = h[0] * ax[0] + h[1] * ax[1] + h[2] * ax[2], l = Math.hypot(k, h[3]) || 1; let an = 2 * Math.atan2(k / l, h[3] / l) / D; if (an > 180) an -= 360; if (an < -180) an += 360; const tw = axq(ax, an * 0.55); setq(p, j, qm(getq(p, j), tw), w); h = qm(qi(tw), h); }
  setq(p, i, h, w);
}
const pool = new WeakMap<object, { a: Pose[]; n: number }>();
/** blend a whole pose on top, w = 0..1 (mask: per-bone weights) */
export function layer(p: Pose, w: number, fn: PoseFn, mask?: Float32Array) { if (w === 0) return; let s = pool.get(p.m); if (!s) pool.set(p.m, s = { a: [], n: 0 }); const q = s.a[s.n] ??= new Pose(p.m); s.n++; q.reset(); fn(q); p.blend(q, w, mask); s.n--; }
/** pose-to-pose: like kf(), but each key is a pose. [time, pose, easing used to arrive] */
export function keys(p: Pose, t: number, ...k: [number, PoseFn, string?][]) {
  let i = 1; while (i < k.length && t > k[i][0]) i++; if (t <= k[0][0]) return k[0][1](p); if (i >= k.length) return k[k.length - 1][1](p);
  const a = k[i - 1], b = k[i], e = kf(t, [a[0], 0], [b[0], 1, b[2] ?? 'io']); a[1](p); if (a[1] !== b[1]) layer(p, e, b[1]);
}
/** eyelids 0 open .. 1 shut, blinks at the given moments (seconds) */
export const blinks = (time: number, at: number[]) => { let k = 0; for (const a of at) k = Math.max(k, 1 - Math.abs(time - a) / 0.085); return Math.max(0, k); };
export const feet = (p: Pose, lx: number, lz: number, rx: number, rz: number, ly = 0, ry = 0) => { p.ik('foot.L', lx, ly, lz); p.ik('foot.R', rx, ry, rz); };

// ================================================================= Sylri
const face = (p: Pose, o: { lid?: number; brow?: number; jaw?: number; ear?: number }) => { const l = o.lid ?? 0.12, b = o.brow ?? 0; p.pos('lid.L', 0, -0.0145 * l, 0.0014 * l); p.pos('lid.R', 0, -0.0145 * l, 0.0014 * l); p.pos('brow.L', 0, 0.005 * b, 0); p.pos('brow.R', 0, -0.003 * Math.abs(b), 0); p.rot('jaw', o.jaw ?? 0, 0, 0); const e = o.ear ?? 0; p.both('ear', 0, -6 * e, 10 * e); };
/** swing the cloak: back = away from the legs, sideways, open = spread the side panels */
const cloak = (p: Pose, back: number, side = 0, open = 0, wave = 0, t = 0) => { for (let i = 1; i <= 4; i++) { const k = [0.35, 1, 0.8, 0.6][i - 1], w = wave * sin(t, -i * 0.13) * (0.3 + i * 0.25); p.rot('capeC' + i, back * k + w, 0, side * k); p.rot(`capeS${i}.L`, back * k * 0.9 + w * 0.8, 0, side * k + open * k); p.rot(`capeS${i}.R`, back * k * 0.9 - w * 0.6, 0, side * k - open * k); } };
const show = (p: Pose, nocked: number, held: number) => { p.s[p.m.bi.arrow] = Math.max(0.001, nocked); p.s[p.m.bi.arrowH] = Math.max(0.001, held); };
const mouth = (p: Pose): V3 => on(p, 'head', [0, 1.664, 0.13]);
const bowF = (p: Pose): V3 => { const f = p.m.info.frames.bow; return [f[3], f[4], f[5]]; }, bowU = (p: Pose): V3 => { const f = p.m.info.frames.bow; return [f[0], f[1], f[2]]; };
/** left hand carries the bow: grip point, limb direction and shooting direction in model space */
const bow = (p: Pose, grip: V3, up: V3, fwd: V3, pole?: V3) => { const q = facing(p, up, fwd, 'bow'); reach(p, 'L', add(grip, qr(q, add(rest(p, 'bow'), rest(p, 'hand.L'), -1)), -1), pole); aim(p, 'hand.L', up, fwd, 1, 'bow'); };
/** pull the string d metres and bend the limbs */
const draw = (p: Pose, d: number) => { const f = bowF(p); p.pos('string', -f[0] * d, -f[1] * d, -f[2] * d); const x = cross(bowU(p), f); spin(p, 'bowT', x, -20 * d); spin(p, 'bowB', x, 20 * d); };
/** right hand on the string (after the bow is posed) */
const nockHand = (p: Pose, w = 1, pole: V3 = [-1, 0.12, -0.7]) => { const b = world(p, 'bow'), i = p.m.bi.string, n = add(b.p, qr(b.q, add(add(rest(p, 'string'), rest(p, 'bow'), -1), [p.t[i * 3], p.t[i * 3 + 1], p.t[i * 3 + 2]]))), U = qr(b.q, bowU(p)), F = qr(b.q, bowF(p)), N = cross(U, F); reach(p, 'R', add(add(n, F, -0.135), N, -0.038), pole, w); aim(p, 'hand.R', U, F, w); };
const grab = (p: Pose, open: number) => { const f = p.m.info.frames['hand.R']; spin(p, 'fing.R', [f[0], f[1], f[2]], 46 * open); };
/** point the arrow held in the right hand */
const dart = (p: Pose, up: V3, fwd: V3) => { const i = p.m.bi.arrowH; const par = world(p, 'hand.R').q, h = qm(qi(par), facing(p, up, fwd, 'arrowH')); setq(p, i, h); };

// ---- key poses
const plant = (p: Pose) => bow(p, [0.5, 1.035, 0.17], [0.13, 1, -0.05], [0.78, -0.12, 0.62], [0.6, -0.7, -0.6]); // the lower horn stands on the ground
const rest0: PoseFn = p => { // bow planted like a staff, hand on hip, weight on the right leg
  feet(p, 0.03, 0.09, -0.02, -0.03); p.pos('hips', -0.035, -0.022, 0); p.rot('hips', 0, 8, 3.5); p.rot('spine', 1, 3, -4.5); p.rot('chest', -2, 5, -2); p.rot('head', 2, -10, 2.5); p.rot('foot.L', 0, 16, 0); p.rot('foot.R', 0, -14, 0); p.rot('clav.R', 0, 0, 3);
  plant(p); reach(p, 'R', [-0.265, 1.0, 0.035], [-1, 0.0, -0.45]); aim(p, 'hand.R', [-0.35, 0.35, 1], [0.75, -0.62, 0.25]); show(p, 0, 0); cloak(p, 3, -2, 2);
};
const back0: PoseFn = p => { // reaching over the shoulder for an arrow
  rest0(p); p.rot('spine', -3, 8, 2); p.rot('chest', -7, 14, 3); p.rot('head', 6, -16, -4); p.rot('clav.R', 0, -8, -16); plant(p); reach(p, 'R', [-0.27, 1.79, -0.1], [-1, 0.75, 0.35]); aim(p, 'hand.R', [0.35, 0.25, -1], [0.15, -0.55, -0.7]); dart(p, [0, 0, 1], [0.35, -0.9, 0]);
};
const look0: PoseFn = p => { // sighting along the arrow
  rest0(p); p.rot('spine', 2, -6, 1); p.rot('chest', 5, -9, 0); p.rot('head', 9, 24, 7); p.rot('clav.R', 0, 8, -6); plant(p); reach(p, 'R', [-0.06, 1.5, 0.36], [-1, -0.75, 0.1]); aim(p, 'hand.R', [0.35, 0.3, 0.9], [0.5, 0.72, -0.25]); dart(p, [0, 0.3, -1], [0.93, 0.16, 0.3]); show(p, 0, 1); face(p, { lid: 0.3, brow: 1 });
};
interface Shot { draw?: number; pitch?: number; cant?: number; low?: number; back?: number; line?: V3 }
/** the archer's T: side on, bow arm locked, elbow high. line = where the arrow passes the collar */
const stanceT = (o: Shot = {}): PoseFn => p => {
  const low = o.low ?? 0.04, ph = (o.pitch ?? 0) * D, dr = o.draw ?? 0, L = o.line ?? [-0.085, 1.535 - low, 0.15], c = (o.cant ?? 8) * D; const F: V3 = [0, Math.sin(ph), Math.cos(ph)], U0: V3 = [0, Math.cos(ph), -Math.sin(ph)], U: V3 = [Math.sin(c) * -1, U0[1] * Math.cos(c), U0[2] * Math.cos(c)];
  feet(p, -0.1, 0.27, 0.03, -0.25); p.rot('foot.L', 0, 8, 0); p.rot('foot.R', 0, -42, 0); p.pos('hips', 0.01, -low - 0.02, -0.01 - (o.back ?? 0)); p.rot('hips', 0, -34, 0); p.rot('spine', 0, -15, -2 - (o.pitch ?? 0) * 0.25); p.rot('chest', 0, -22, -2 - (o.pitch ?? 0) * 0.3); p.rot('neck', 0, 18, 0); p.rot('head', -(o.pitch ?? 0) * 0.75 + 3, 50, 7);
  p.rot('clav.L', 0, 0, 10); p.rot('clav.R', 0, -10, -7); const nock = add(L, F, -0), g = add(add(nock, F, 0.318 + dr), U, -0.058); bow(p, g, U, F, [0.5, -1, 0.1]); draw(p, dr); nockHand(p); show(p, 1, 0); cloak(p, 9, 5, 6); face(p, { lid: 0.22, ear: -0.6 });
};
const loosed = (o: Shot = {}): PoseFn => p => { // the instant after: string hand flung back and open, bow rolling forward in the fist
  const low = o.low ?? 0.04; stanceT({ ...o, draw: 0 })(p); const ph = (o.pitch ?? 0) * D, c = (o.cant ?? 8) * D; p.rot('chest', 0, -8, 0); p.rot('spine', -3, 0, 0);
  bow(p, [-0.05, 1.47 - low + Math.sin(ph) * 0.7, 0.2 + Math.cos(ph) * 0.62], [-Math.sin(c) * 0.9, Math.cos(ph) * 0.88, 0.42 - Math.sin(ph)], [0.04, Math.sin(ph) - 0.42, Math.cos(ph) * 0.9], [0.5, -1, 0.1]);
  reach(p, 'R', [-0.36, 1.6 - low, -0.3], [-1, -0.1, -0.7]); aim(p, 'hand.R', [0.1, 1, 0.1], [-0.35, 0.25, 0.9]); grab(p, 1); show(p, 0, 0); cloak(p, 16, 8, 14); face(p, { lid: 0.3, brow: 0.6 });
};

const shoot = (dur: number, hit: number, o: Shot, more?: (p: Pose, t: number) => void) => clip(dur, (p, t) => {
  const full = o.draw ?? 0.37, nk = hit * 0.42; keys(p, t, [0, rest0], [nk, stanceT({ ...o, draw: 0.03, back: -0.02 }), 'out'], [hit * 0.93, stanceT({ ...o, draw: full, back: 0.035 }), 'out'], [hit, stanceT({ ...o, draw: full, back: 0.04 })], [hit + 0.045, loosed(o), 'out'], [hit + 0.2, loosed(o)], [1, rest0]);
  if (t < hit && t > nk * 0.5) { const w = kf(t, [nk * 0.5, 0], [nk, 1]); nockHand(p, w); } show(p, t > nk * 0.6 && t < hit ? 1 : 0.001, 0); p.s[p.m.bi.arrow] = t > nk * 0.6 && t < hit ? 1 : 0.001;
  if (t >= hit) { const d = Math.exp(-(t - hit) * dur * 16) * Math.cos((t - hit) * dur * 95) * 0.05; draw(p, d); } more?.(p, t);
}, { hit, upper: true });

const own: Clips = {
  idle: clip(7.5, (p, t, c) => {
    const s = t * 7.5; keys(p, s, [0, rest0], [2.7, rest0], [3.25, back0, 'io'], [3.45, back0], [3.95, look0, 'out'], [5.5, look0], [6.05, back0, 'io'], [6.2, back0], [6.8, rest0, 'io'], [7.5, rest0]);
    const b = sin(c.time * 0.26), act = kf(s, [2.6, 0], [3.4, 1], [6, 1], [6.8, 0]); p.rot('chest', -1.6 * b, wob(c.time * 0.5, 2) * 1.2, 0); p.rot('spine', b * 0.9, 0, 0); p.rot('head', b * 0.8 + 2 * wob(c.time * 0.4, 7), kf(s, [0.5, 0], [0.9, 22, 'out'], [1.7, 22], [2.1, -8, 'out'], [2.6, 0]) + wob(c.time * 0.45, 4) * 2, 0); p.pos('hips', 0.004 * sin(c.time * 0.13), -0.004 * b, 0);
    p.s[p.m.bi.arrowH] = s > 3.4 && s < 6.12 ? 1 : 0.001; // she only trusts arrows she has met
    if (act > 0.5) { const f = p.m.info.frames.arrowH, g: V3 = [f[3], f[4], f[5]]; spin(p, 'arrowH', g, kf(s, [4.1, 0], [4.5, 200, 'out'], [4.75, 200], [5.2, 420, 'out'])); p.rot('fing.R', 0, 0, 5 * sin(s * 1.6) * act); }
    face(p, { lid: Math.max(blinks(s, [0.85, 2.05, 3.15, 5.45, 6.9]) - 0.1, 0.02 + 0.2 * kf(s, [4.2, 0], [4.6, 1], [5.4, 1], [5.7, 0])), brow: 0.9 * kf(s, [4.9, 0], [5.05, 1, 'out'], [5.5, 1], [5.8, 0]) }); p.rot('ear.L', 0, 0, 16 * kf(s, [1.5, 0], [1.56, 1], [1.64, 0], [1.72, 0.8], [1.85, 0])); p.rot('ear.R', 0, 0, -12 * kf(s, [6.5, 0], [6.56, 1], [6.7, 0]));
  }, { loop: true }),

  run: clip(0.62, (p, t, c) => { // low and quiet; the bow rides flat beside her like a wing
    gait(p, t, { stride: 3.5, lift: 0.26, bounce: 0.035, lean: 24, sway: 4, twist: 13, arm: 40, elbow: 78, duty: 0.29, width: -0.05, crouch: 0.05, head: 0.6 });
    p.rot('clav.L', 0, -10, 6); const y = 0.012 * sin(t * 2); bow(p, [0.46, 1.06 + y, -0.12 + 0.03 * sin(t)], [0.34, 0.22, 0.95], [0.86, -0.5, -0.2], [0.5, 0.1, -1]); const k = Math.cos(t * Math.PI * 2); reach(p, 'R', [-0.235 + 0.075 * k, 1.04 + 0.16 * Math.max(0, k) + 0.07 * Math.max(0, -k), 0.1 + 0.33 * k], [-0.55, -0.35, -1]); aim(p, 'hand.R', [0.25, 0.75, 0.55], [0.15, -0.35 + 0.7 * Math.max(0, k), 1]); show(p, 0, 0); cloak(p, 9, 1.5 * sin(t), 3, 2.5, t); p.rot('head', 0, 0, -2); face(p, { lid: 0.15, ear: -1.1 });
  }, { loop: true, stride: 3.5 }),

  attack1: shoot(0.95, 0.47, { draw: 0.37 }),
  attack2: shoot(0.9, 0.46, { draw: 0.34, cant: 48, low: 0.13, line: [-0.06, 1.38, 0.2] }), // snap shot from a crouch, bow canted

  // Moonpiercer: one knee down, a long patient draw, everything through one arrow
  moonpiercer: shoot(1.15, 0.56, { draw: 0.42, low: 0.34, cant: 4, line: [-0.09, 1.24, 0.13] }, (p, t) => { const k = kf(t, [0, 0], [0.24, 1, 'out'], [0.72, 1], [1, 0]); p.ik('foot.L', -0.1, 0, 0.3 * k); p.ik('foot.R', 0.0, 0.05 * k, -0.38 * k); p.rot('foot.R', 52 * k, 0, 0); if (t < 0.56) { const s = kf(t, [0.4, 0], [0.55, 1]) * Math.sin(t * 160) * 0.5; p.rot('chest', s, s, 0); } }),
  // Twinshade Volley: the crescent laid flat, three fingers, three shadows
  twinshade: shoot(0.95, 0.5, { draw: 0.33, cant: 88, low: 0.08, line: [-0.05, 1.36, 0.24] }, (p, t) => { p.rot('chest', 0, kf(t, [0.4, 0], [0.5, 6], [0.6, -14, 'out'], [1, 0]), 0); }),

  // Thorned Snare: plucks an arrow and throws it like a dart, overhand, into the ground
  thornsnare: clip(0.95, (p, t) => {
    const wind: PoseFn = q => { feet(q, 0.0, 0.2, -0.05, -0.2); q.rot('foot.R', 0, -30, 0); q.pos('hips', 0, -0.07, -0.07); q.rot('hips', 0, -26, 0); q.rot('spine', -8, -14, 0); q.rot('chest', -13, -18, -5); q.rot('head', 8, 48, 5); q.rot('clav.R', 0, -12, -16); bow(q, [0.34, 1.32, 0.52], [0.55, 0.82, -0.1], [0.62, -0.3, 0.72], [0.8, -0.8, 0]); reach(q, 'R', [-0.4, 1.74, -0.24], [-1, 0.25, 0.1]); aim(q, 'hand.R', [0.2, 0.5, 0.85], [0.2, 0.75, -0.6]); dart(q, [0.2, 0.9, 0.3], [0.12, -0.3, 0.94]); show(q, 0, 1); cloak(q, 8, 4, 10); face(q, { lid: 0.25, ear: -0.8 }); };
    const cast: PoseFn = q => { feet(q, -0.02, 0.36, -0.03, -0.26, 0, 0.04); q.rot('foot.R', 34, -20, 0); q.pos('hips', 0, -0.2, 0.13); q.rot('hips', 14, 20, 0); q.rot('spine', 18, 14, 0); q.rot('chest', 20, 20, 5); q.rot('head', -34, -46, 0); q.rot('clav.R', 0, 22, 6); bow(q, [0.52, 0.98, -0.1], [0.75, 0.6, 0.2], [0.5, -0.6, -0.55], [0.8, 0.2, -0.8]); reach(q, 'R', [0.02, 0.98, 0.74], [-1, -0.2, 0]); aim(q, 'hand.R', [0.2, 0.4, 0.9], [0.25, -0.8, 0.5]); dart(q, [0, 0.8, 0.5], [0.05, -0.55, 0.83]); grab(q, 0.9); show(q, 0, 0); cloak(q, 22, -6, 14); face(q, { lid: 0.1, brow: 0.5 }); };
    keys(p, t, [0, rest0], [0.17, back0, 'out'], [0.35, wind, 'io'], [0.38, wind], [0.47, cast, 'in3'], [0.62, cast], [1, rest0]); p.s[p.m.bi.arrowH] = t > 0.15 && t < 0.455 ? 1 : 0.001;
  }, { hit: 0.455 }),

  // Veilstep: the cloak comes up, she goes under it, and is somewhere else
  veilstep: clip(0.8, (p, t) => {
    const veil: PoseFn = q => { feet(q, 0.03, 0.14, -0.03, -0.12); q.pos('hips', 0, -0.3, -0.05); q.rot('hips', 10, 32, 0); q.rot('spine', 16, 14, 0); q.rot('chest', 14, 18, 0); q.rot('head', 4, -36, -6); q.rot('clav.R', 0, 14, -10); reach(q, 'R', [0.1, 1.22, 0.42], [-1, 0.3, 0.6]); aim(q, 'hand.R', [0, -0.3, 1], [1, 0.25, 0.1]); bow(q, [0.44, 0.92, -0.2], [0.35, 0.3, 0.88], [0.8, -0.55, -0.2], [0.6, 0.2, -1]); show(q, 0, 0); cloak(q, -6, 16, 4); q.rot('capeS1.R', -34, 40, 0); q.rot('capeS2.R', -22, 20, 0); face(q, { lid: 0.45, ear: -1.4 }); };
    const dash: PoseFn = q => { feet(q, -0.03, 0.62, 0.0, -0.66, 0, 0.12); q.rot('foot.R', 58, 0, 0); q.pos('hips', 0, -0.42, 0.12); q.rot('hips', 34, 0, 0); q.rot('spine', 20, 0, 0); q.rot('chest', 16, 0, 0); q.rot('head', -46, 0, 0); reach(q, 'R', [-0.34, 0.66, -0.22], [-0.6, 0.6, -0.6]); aim(q, 'hand.R', [0, 0.8, 0.3], [-0.2, -0.1, -1]); bow(q, [0.5, 0.86, -0.3], [0.3, 0.25, 0.92], [0.75, -0.3, -0.45], [0.5, 0.5, -1]); show(q, 0, 0); cloak(q, 34, 0, 10); face(q, { lid: 0.2, ear: -2 }); };
    keys(p, t, [0, rest0], [0.2, veil, 'out'], [0.3, dash, 'in'], [0.56, dash], [0.78, veil, 'io'], [1, rest0]);
  }, { hit: 0.24 }),

  // Whisperwind: she plays one falling phrase down the bowstring, and the air listens
  whisperwind: clip(1.1, (p, t, c) => {
    const y = kf(t, [0.2, 0.42], [0.46, -0.42, 'in'], [1, -0.42]), harp: PoseFn = q => { feet(q, 0.02, 0.1, -0.03, -0.06); q.pos('hips', -0.02, -0.03, 0); q.rot('chest', -8, 10, 0); q.rot('spine', -3, 6, -2); q.rot('head', 8, 4, 12); const g: V3 = [0.23, 1.32, 0.46], U: V3 = [0.12, 0.99, 0], F: V3 = [0.93, -0.1, 0.35]; bow(q, g, U, F, [0.9, -0.8, 0]); const b = world(q, 'bow'), s = add(add(add(b.p, qr(b.q, bowF(q)), -0.31), qr(b.q, bowU(q)), y), F, -0.13); reach(q, 'R', add(s, [0, 0, 0.03]), [-1, -0.35, 0]); aim(q, 'hand.R', [0, 0.75, 0.66], [0.93, 0.1 - y * 0.6, 0]); show(q, 0, 0); cloak(q, 16, 0, 16, 6, c.time * 2.2); face(q, { lid: 0.85, brow: 0.4, ear: 0.8 }); };
    keys(p, t, [0, rest0], [0.2, harp, 'out'], [0.74, harp], [1, rest0]); const v = kf(t, [0.24, 0], [0.4, 1], [0.8, 0]); draw(p, 0.018 * v * Math.sin(c.time * 150)); p.both('mantle', 0, 0, 9 * v * (1 + 0.4 * sin(c.time * 6)));
  }, { hit: 0.44, upper: true }),

  // Sylvan Murmur: two fingers, one whistle, an arm offered to the old wood
  sylvanmurmur: clip(1.2, (p, t, c) => {
    const whistle: PoseFn = q => { rest0(q); q.rot('chest', -6, 4, 0); q.rot('head', -10, 10, -3); plant(q); reach(q, 'R', add(mouth(q), [-0.115, -0.085, 0.045]), [-1, -0.7, 0.2]); aim(q, 'hand.R', [-0.35, 0.5, 0.8], [0.72, 0.6, -0.3]); q.rot('clav.R', 0, 6, -8); face(q, { lid: 0.75, jaw: 5 }); };
    const offer: PoseFn = q => { feet(q, 0.05, 0.16, -0.04, -0.1); q.pos('hips', 0, -0.02, 0.03); q.rot('hips', 0, -10, 0); q.rot('spine', -7, -8, 2); q.rot('chest', -11, -10, 4); q.rot('head', -6, 4, 4); q.rot('clav.R', 0, -4, -22); reach(q, 'R', [-0.52, 1.93, 0.24], [-1, -0.8, -0.2]); aim(q, 'hand.R', [0.7, 0.3, 0.5], [-0.35, 0.85, 0.4]); grab(q, 1.1); bow(q, [0.6, 1.05, 0.05], [0.42, 0.9, 0], [0.85, -0.4, 0.25], [0.6, -0.5, -0.8]); show(q, 0, 0); cloak(q, 14, 0, 16, 4, c.time * 1.6); face(q, { lid: 0, brow: 1.2, ear: 1 }); };
    keys(p, t, [0, rest0], [0.2, whistle, 'out'], [0.38, whistle], [0.5, offer, 'back'], [0.76, offer], [1, rest0]); p.both('mantle', 0, 0, 14 * kf(t, [0.42, 0], [0.5, 1, 'out'], [0.8, 0]));
  }, { hit: 0.48 }),

  // Rain of Falling Stars: one arrow, straight up. Then she lowers the bow and lets the sky talk
  starfall: clip(2.0, (p, t, c) => {
    const o: Shot = { pitch: 68, cant: 6, low: 0.1, line: [-0.075, 1.36, 0.05] }, hit = 0.52, kneel: PoseFn = q => { feet(q, 0.0, 0.2, -0.02, -0.34, 0, 0.05); q.rot('foot.R', 55, 0, 0); q.pos('hips', 0, -0.36, -0.02); q.rot('hips', 6, -6, 0); q.rot('spine', 8, 0, 0); q.rot('chest', 6, 4, 0); q.rot('head', 22, 0, 0); bow(q, [0.46, 0.92, 0.2], [0.42, 0.9, 0.05], [0.7, -0.35, 0.6], [0.6, -0.4, -0.8]); reach(q, 'R', [-0.42, 0.98, 0.34], [-1, -0.6, -0.4]); aim(q, 'hand.R', [0.1, 0.2, 1], [-0.45, 0.25, 0.85]); q.rot('hand.R', 0, 0, 70); grab(q, 1); show(q, 0, 0); cloak(q, 10, 0, 20, 5, c.time * 1.2); face(q, { lid: 0.9, ear: 0.6 }); };
    keys(p, t, [0, rest0], [0.18, stanceT({ ...o, draw: 0.03 }), 'out'], [0.4, stanceT({ ...o, draw: 0.4, back: 0.05 }), 'out'], [hit, stanceT({ ...o, draw: 0.41, back: 0.06 })], [hit + 0.03, loosed({ ...o }), 'out'], [0.66, loosed({ ...o })], [0.8, kneel, 'io'], [0.9, kneel], [1, rest0]);
    if (t < hit) { nockHand(p, kf(t, [0.1, 0], [0.18, 1])); const s = kf(t, [0.34, 0], [hit, 1]) * Math.sin(c.time * 120) * 0.5; p.rot('chest', s, s, 0); } p.s[p.m.bi.arrow] = t > 0.12 && t < hit ? 1 : 0.001; if (t >= hit) draw(p, Math.exp(-(t - hit) * 26) * Math.cos((t - hit) * 190) * 0.06);
    p.both('mantle', 0, 0, 12 * kf(t, [hit - 0.02, 0], [hit + 0.04, 1, 'out'], [0.8, 0]));
  }, { hit: 0.52 }),

  hit: clip(0.3, (p, t) => { const k = kf(t, [0, 0], [0.22, 1, 'out'], [1, 0]); rest0(p); p.rot('chest', -13 * k, -12 * k, 4 * k); p.rot('spine', -5 * k, 0, 0); p.rot('head', -8 * k, 16 * k, -6 * k); p.rot('clav.R', 0, 0, -10 * k); p.both('mantle', 0, 0, 10 * k); face(p, { lid: 0.12 + 0.7 * k, jaw: 7 * k, ear: -1.4 * k }); }, { upper: true }),
  stun: clip(1.8, (p, t) => { feet(p, 0.05, 0.05, -0.05, -0.04); p.pos('hips', 0.03 * sin(t), -0.09, 0); p.rot('hips', 4, 5 * sin(t), 3 * sin(t, 0.1)); p.rot('spine', 13, 7 * sin(t, 0.05), 4 * sin(t, 0.15)); p.rot('chest', 11, 0, 5 * sin(t, 0.2)); p.rot('head', 20 + 5 * sin(t * 2), 16 * sin(t, 0.25), 13 * sin(t, 0.3)); bow(p, [0.47, 0.98, 0.2], [0.2 + 0.05 * sin(t), 0.97, 0.1], [0.75, -0.2, 0.6], [0.6, -0.7, -0.6]); reach(p, 'R', [-0.12 + 0.02 * sin(t), 1.66, 0.22], [-1, -0.8, 0.2]); aim(p, 'hand.R', [0.3, 0.4, 0.8], [0.45, 0.85, -0.2]); show(p, 0, 0); cloak(p, 2, 3 * sin(t), 2); face(p, { lid: 0.62 + 0.2 * sin(t * 2), jaw: 5, ear: -1.6 }); }, { loop: true }),
  die: clip(1.9, (p, t) => { // she takes it standing, leans on the bow, is annoyed about it, and slides down
    const jolt: PoseFn = q => { rest0(q); q.pos('hips', 0.02, -0.03, -0.05); q.rot('spine', -10, 0, 0); q.rot('chest', -16, -14, 4); q.rot('head', -16, 10, -8); bow(q, [0.52, 1.03, 0.12], [0.2, 1, 0], [0.8, -0.1, 0.55]); reach(q, 'R', [-0.02, 1.3, 0.2], [-1, -0.5, 0.2]); aim(q, 'hand.R', [0.2, 0.9, 0.3], [0.9, -0.1, -0.3]); face(q, { lid: 0, jaw: 9, ear: -1.6, brow: 1.4 }); };
    const lean: PoseFn = q => { q.ik('foot.L', 0.02, 0.05, -0.18); q.ik('foot.R', -0.02, 0.05, -0.36); q.rot('foot.L', 46, 0, 0); q.rot('foot.R', 62, 0, 0); q.pos('hips', 0.03, -0.5, 0.08); q.rot('hips', 6, 0, 4); q.rot('spine', 14, 8, 6); q.rot('chest', 14, 6, 6); q.rot('head', 24, 14, -10); bow(q, [0.36, 0.98, 0.34], [0.16, 0.98, -0.1], [0.75, -0.1, 0.62], [0.9, -0.5, -0.2]); reach(q, 'R', [0.0, 0.8, 0.3], [-1, -0.5, 0]); aim(q, 'hand.R', [0.2, 0.9, 0.3], [0.9, -0.2, -0.2]); show(q, 0, 0); cloak(q, 4, 4, 6); face(q, { lid: 0.6, jaw: 3, ear: -1.2 }); };
    const down: PoseFn = q => { q.rot('root', 0, 0, 80); q.pos('root', 0.82, 0.19, 0.02); q.rot('spine', 12, 0, -8); q.rot('chest', 10, 14, -6); q.rot('head', 14, 22, 12); q.rot('legU.L', -46, 0, -4); q.rot('legL.L', 66, 0, 0); q.rot('foot.L', 20, 0, 0); q.rot('legU.R', -18, 0, 4); q.rot('legL.R', 40, 0, 0); q.rot('foot.R', 24, 0, 0); q.rot('armU.R', -100, 0, 20); q.rot('armL.R', -28, 0, 0); reach(q, 'L', [-0.3, 0.13, 0.62], [0.3, 0.9, 0.2]); aim(q, 'hand.L', [-0.94, 0.03, 0.3], [0.28, -0.1, 0.95], 1, 'bow'); show(q, 0, 0); cloak(q, 6, -14, 14); face(q, { lid: 1, jaw: 4, ear: -1.8 }); };
    keys(p, t, [0, rest0], [0.09, jolt, 'out'], [0.2, jolt], [0.42, lean, 'in'], [0.58, lean], [0.82, down, 'in3'], [0.87, q => { down(q); q.pos('root', 0, 0.025, 0); q.rot('root', 0, 0, -3); }, 'out'], [0.93, down, 'in'], [1, down]); if (t > 0.42 && t < 0.6) p.rot('head', 3 * sin(t * 9), 0, 0);
  }),
  victory: clip(3.6, (p, t, c) => { // blows the smoke off an arrowhead that was never smoking
    const s = t * 3.6, up_: PoseFn = q => { rest0(q); q.rot('chest', -4, 6, 0); q.rot('head', 5, 4, 6); q.rot('clav.R', 0, 8, -8); plant(q); reach(q, 'R', [-0.16, 1.3, 0.34], [-1, -0.7, 0]); aim(q, 'hand.R', [0.6, 0.2, 0.75], [0.35, 0.85, 0.1]); dart(q, [0.4, 0, 1], [0.22, 0.93, -0.12]); show(q, 0, 1); }, twirl: PoseFn = q => { rest0(q); q.rot('chest', -5, 0, 0); q.rot('head', -4, 10, -5); plant(q); reach(q, 'R', [-0.44, 1.24, 0.28], [-1, -0.8, -0.2]); aim(q, 'hand.R', [0.3, 0.1, 0.95], [-0.2, 0.8, 0.5]); dart(q, [1, 0, 0], [0, 0.5, 0.86]); show(q, 0, 1); };
    keys(p, s, [0, up_], [1.2, up_], [1.6, twirl, 'io'], [2.8, twirl], [3.3, up_, 'io'], [3.6, up_]); const f = p.m.info.frames.arrowH; spin(p, 'arrowH', [f[0], f[1], f[2]], kf(s, [1.5, 0], [2.7, 1440, 'io'], [3.6, 1440])); grab(p, 0.35 * kf(s, [1.5, 0], [1.7, 1], [2.6, 1], [2.8, 0]));
    const blow = kf(s, [0.35, 0], [0.5, 1], [0.95, 1], [1.1, 0]); p.rot('head', 5 * blow, 0, 0); p.rot('chest', 3 * blow - 1.5 * sin(c.time * 0.3), 0, 0); face(p, { lid: Math.max(0.15 + 0.5 * blow, blinks(s, [2.05, 3.2])), jaw: 5 * blow, brow: kf(s, [1.1, 0], [1.3, 1.3, 'out'], [2.6, 1.3], [3, 0]), ear: 0.5 }); cloak(p, 4, 0, 4, 3, t * 2);
  }, { loop: true }),
  taunt: clip(2.1, (p, t) => { // a yawn, politely covered
    const y: PoseFn = q => { rest0(q); q.rot('spine', -4, 0, 0); q.rot('chest', -8, 8, 0); q.rot('head', -9, 8, -6); q.rot('clav.R', 0, 6, -6); plant(q); reach(q, 'R', add(mouth(q), [-0.135, -0.045, 0.062 + 0.035 * kf(t, [0.34, 0], [0.38, 1], [0.42, 0], [0.46, 1], [0.5, 0], [0.54, 1], [0.58, 0])]), [-1, -0.8, 0.1]); aim(q, 'hand.R', [-0.3, 0.93, 0.1], [0.95, 0.28, -0.12]); grab(q, 0.85); face(q, { lid: 0.95, jaw: 20, brow: 1.4, ear: -0.8 }); };
    const flick: PoseFn = q => { rest0(q); q.rot('chest', 2, 12, 0); q.rot('head', 4, -14, -8); q.rot('clav.R', 0, 0, -4); plant(q); reach(q, 'R', [-0.42, 1.2, 0.38], [-1, -0.8, -0.1]); aim(q, 'hand.R', [0.6, 0.6, 0.4], [-0.3, 0.1, 0.95]); grab(q, 1); face(q, { lid: 0.35, brow: 1.2 }); };
    keys(p, t, [0, rest0], [0.22, y, 'out'], [0.6, y], [0.72, flick, 'back'], [0.86, flick], [1, rest0]);
  }, { upper: true }),
  spawn: clip(1.15, (p, t) => { // unfolds out of her own cloak
    const wrap: PoseFn = q => { feet(q, 0.0, 0.12, 0.0, -0.22, 0, 0.04); q.rot('foot.R', 40, 0, 0); q.pos('hips', 0, -0.47, 0); q.rot('hips', 18, 0, 0); q.rot('spine', 24, 0, 0); q.rot('chest', 20, 0, 0); q.rot('head', 22, 0, 0); bow(q, [0.3, 0.78, 0.42], [0.1, 0.97, 0.15], [0.9, -0.1, 0.4], [1, -0.2, 0.1]); reach(q, 'R', [-0.06, 0.88, 0.36], [-1, 0, 0.4]); aim(q, 'hand.R', [0, 0.8, 0.5], [0.9, -0.3, 0]); show(q, 0, 0); cloak(q, -8, 0, -4); face(q, { lid: 1, ear: -1.6 }); };
    const open: PoseFn = q => { feet(q, 0.06, 0.14, -0.05, -0.12); q.pos('hips', 0, -0.03, 0); q.rot('hips', 0, 12, 0); q.rot('spine', -8, 4, 0); q.rot('chest', -14, 6, 0); q.rot('head', -4, -18, 0); bow(q, [0.66, 1.26, 0.12], [0.35, 0.93, 0], [0.88, -0.25, 0.35], [0.6, -0.6, -0.8]); reach(q, 'R', [-0.6, 1.16, 0.02], [-0.7, -0.8, -0.4]); aim(q, 'hand.R', [0.2, 0.4, 0.9], [-0.8, -0.35, 0.3]); grab(q, 0.8); show(q, 0, 0); cloak(q, 20, 0, 26); face(q, { lid: 0, brow: 0.6, ear: 1 }); };
    keys(p, t, [0, wrap], [0.22, wrap], [0.48, open, 'out3'], [0.62, open], [1, rest0]); p.both('mantle', 0, 0, 16 * kf(t, [0.25, 0], [0.45, 1, 'out'], [0.8, 0]));
  }),
};
export const clips: Clips = { ...own };
