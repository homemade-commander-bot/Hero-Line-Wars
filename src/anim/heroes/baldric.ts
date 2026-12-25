// Ser Baldric: patient weight. The shield goes first, the man follows, the sword arrives last and finishes the argument.
// Also home of the pose-to-pose helpers shared with thrainn.ts and tarvek.ts (where / on / reach / aim / seq).
import { breathe, clip, cos, gait, kf, sin, wob, type Clips } from '../lib';
import type { Pose } from '../../view/rig';

// ------------------------------------------------------------------ helpers
export type V = [number, number, number]; type Q = [number, number, number, number];
const D = Math.PI / 180;
const qm = (a: Q, b: Q): Q => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
const qc = (a: Q): Q => [-a[0], -a[1], -a[2], a[3]];
const qv = (q: Q, v: V): V => { const [x, y, z, w] = q, [a, b, c] = v, tx = 2 * (y * c - z * b), ty = 2 * (z * a - x * c), tz = 2 * (x * b - y * a); return [a + w * tx + y * tz - z * ty, b + w * ty + z * tx - x * tz, c + w * tz + x * ty - y * tx]; };
const euler = (x: number, y: number, z: number): Q => qm(qm([0, Math.sin(y * D / 2), 0, Math.cos(y * D / 2)], [Math.sin(x * D / 2), 0, 0, Math.cos(x * D / 2)]), [0, 0, Math.sin(z * D / 2), Math.cos(z * D / 2)]);
const len = (v: V) => Math.hypot(v[0], v[1], v[2]) || 1e-6, sub = (a: V, b: V): V => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add = (a: V, b: V, k = 1): V => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], dot = (a: V, b: V) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], norm = (v: V): V => { const l = len(v); return [v[0] / l, v[1] / l, v[2] / l]; };
const arc = (a: V, b: V): Q => { a = norm(a); b = norm(b); const c: V = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], w = 1 + dot(a, b); if (w < 1e-5) return [1, 0, 0, 0]; const l = Math.hypot(c[0], c[1], c[2], w); return [c[0] / l, c[1] / l, c[2] / l, w / l]; };
const setQ = (p: Pose, i: number, q: Q, w = 1) => { const o = i * 4, s = p.q[o] * q[0] + p.q[o + 1] * q[1] + p.q[o + 2] * q[2] + p.q[o + 3] * q[3] < 0 ? -w : w; let l = 0; for (let k = 0; k < 4; k++) { p.q[o + k] = p.q[o + k] * (1 - w) + q[k] * s; l += p.q[o + k] ** 2; } l = 1 / Math.sqrt(l); for (let k = 0; k < 4; k++) p.q[o + k] *= l; };
/** where a bone is right now (model space, before the solver's own IK) */
export function where(p: Pose, bone: string): { q: Q; x: V } {
  const bs = p.m.bones, ch: number[] = []; for (let i = p.m.bi[bone]; i >= 0; i = bs[i].parent) ch.push(i); let q: Q = [0, 0, 0, 1], x: V = [0, 0, 0], pr: V = [0, 0, 0];
  for (let k = ch.length - 1; k >= 0; k--) { const i = ch[k], b = bs[i].pos, u = i * 3, o = i * 4; x = add(x, qv(q, [b[0] - pr[0] + p.t[u], b[1] - pr[1] + p.t[u + 1], b[2] - pr[2] + p.t[u + 2]])); q = qm(q, [p.q[o], p.q[o + 1], p.q[o + 2], p.q[o + 3]]); pr = b; }
  return { q, x };
}
/** a rest-pose point carried along by a bone */
export const on = (p: Pose, bone: string, v: V): V => { const w = where(p, bone); return add(w.x, qv(w.q, sub(v, p.m.bones[p.m.bi[bone]].pos))); };
/** put a wrist at a model-space point; pole says where the elbow points. The shoulder plate rides along. */
export function reach(p: Pose, s: 'L' | 'R', T: V, pole: V = [s === 'L' ? .6 : -.6, -.8, -.3], plate = .42, w = 1) {
  const bi = p.m.bi, B = p.m.bones, a = bi['armU.' + s], b = bi['armL.' + s], h = bi['hand.' + s], P = where(p, 'clav.' + s), S = where(p, 'armU.' + s).x, r1 = sub(B[b].pos, B[a].pos), r2 = sub(B[h].pos, B[b].pos), l1 = len(r1), l2 = len(r2);
  const d = sub(T, S), L = Math.min(len(d), (l1 + l2) * .998), u = norm(d), ca = Math.max(-1, Math.min(1, (l1 * l1 + L * L - l2 * l2) / (2 * l1 * L))), e = norm(add(pole, u, -dot(pole, u))), K = add(add(S, u, ca * l1), e, Math.sqrt(1 - ca * ca) * l1), E = add(S, u, L);
  const qa = qm(arc(qv(P.q, r1), sub(K, S)), P.q), qb = qm(arc(qv(qa, r2), sub(E, K)), qa), la = qm(qc(P.q), qa); setQ(p, a, la, w); setQ(p, b, qm(qc(qa), qb), w); if (bi['pauld.' + s] !== undefined && plate) setQ(p, bi['pauld.' + s], la, plate * w);
}
/** give a bone an absolute model-space attitude: pitch + tips its forward axis down, yaw + swings it left, roll twists about it */
export const aim = (p: Pose, bone: string, pitch: number, yaw: number, roll = 0, w = 1) => { const i = p.m.bi[bone], pa = p.m.bones[p.m.bones[i].parent].name; setQ(p, i, qm(qc(where(p, pa).q), euler(pitch, yaw, roll)), w); };
/** largest pitch that keeps a weapon tip out of the ground. tip = tip minus wrist in the rest pose, g = allowed height (negative digs in) */
export const clampTip = (wristY: number, pitch: number, tip: V, g = .02) => { const L = Math.hypot(tip[1], tip[2]), a = Math.atan2(-tip[1], tip[2]) / D, s = (wristY - g) / L; if (s >= 1 || pitch + a <= 0) return pitch; const m = Math.asin(Math.max(-1, s)) / D - a; return pitch + a > 180 - (m + a) ? pitch : Math.min(pitch, m); };
export type Chan = Record<string, number[]>; export type Key3 = [number, Chan, string?];
/** pose to pose: every key lists only what changed. Channels named in `lead` run early (body first, arms last). */
export const seq = (base: Chan, keys: Key3[], lead: Record<string, number> = {}) => {
  const f: Key3[] = []; let cur = base; for (const [t, ch, e] of keys) { cur = { ...cur, ...ch }; f.push([t, cur, e]); }
  return (t: number): Chan => { const out: Chan = {}; for (const c in base) { const u = Math.max(0, Math.min(1, t + (lead[c] ?? 0))); let i = 1; while (i < f.length - 1 && u > f[i][0]) i++; const a = f[i - 1], b = f[i], k = u <= a[0] ? 0 : kf(u, [a[0], 0], [b[0], 1, b[2]]), A = a[1][c], Z = b[1][c]; out[c] = A.map((v, j) => v + (Z[j] - v) * k); } return out; };
};

// ------------------------------------------------------------------ Baldric's own rig
const LEAD = { sh: .045, hip: .03, hipR: .03, spine: .02, chest: .01, fL: .03, fR: .03, head: .02 };
/** shield: centre x y z (metres, model space), yaw (+ = to his left), pitch (- = leans back onto him), roll */
const shield = (p: Pose, [x, y, z, yaw, pitch, roll]: number[], grip = 1) => {
  p.pos('shield', x - .90, y - 1.05, z - .16).rot('shield', pitch, yaw, roll);
  const Z = where(p, 'shield'), inv = qc(Z.q); let push = 0;   // never let the shoulder or the helm poke through the boards: slide the shield out along its own facing
  for (const [bone, c, r] of [['pauld.L', [.46, 1.76, -.02], .27], ['head', [0, 2.12, .07], .22]] as [string, V, number][]) {
    const q = qv(inv, sub(on(p, bone, c), Z.x)), e = Math.max(0, Math.hypot(q[0], q[1] - .17) - .55); if (e < r) push = Math.max(push, q[2] + Math.sqrt(r * r - e * e) - (-.34 + .42 * Math.sqrt(Math.max(.05, 1 - (q[0] / .8) ** 2 - (q[1] / 1.4) ** 2))));
  }
  if (push > 0) { const n = qv(Z.q, [0, 0, push]); p.pos('shield', n[0], n[1], n[2]); }
  p.rot('shield', 0, -34, 0); if (grip <= 0) return;
  reach(p, 'L', on(p, 'shield', [.83, 1.10, .07]), [.6, -.8, -.3], .42, grip); p.hold('hand.L', 'shield', .83, 1.10, .07, grip);
};
/** face: visor 0 up..1 shut, eyelids 0..1 shut, brow lift (+) or scowl (-) */
const face = (p: Pose, [vis, lid, brow]: number[]) => { p.rot('visor', 66 * vis, 0, 0); p.both('lid', 44 * lid, 0, 0); p.both('brow', 0, 0, -9 * brow); p.pos('brow.L', 0, .007 * brow, 0).pos('brow.R', 0, .007 * brow, 0); };
const blink = (time: number) => { const u = time % 3.7; return u < .16 ? Math.sin(u / .16 * Math.PI) : 0; };
// rh = sword wrist in chest-rest coordinates, bl = blade pitch / yaw / roll in model space, el = elbow direction
const pose = (p: Pose, z: Chan) => {
  p.pos('hips', z.hip[0], z.hip[1], z.hip[2]).rot('hips', z.hipR[0], z.hipR[1], z.hipR[2]); p.rot('spine', z.spine[0], z.spine[1], z.spine[2]).rot('chest', z.chest[0], z.chest[1], z.chest[2]).rot('head', z.head[0], z.head[1], z.head[2]).rot('jaw', z.jaw[0], 0, 0);
  p.ik('foot.L', z.fL[0], z.fL[1], z.fL[2]).rot('foot.L', z.fL[3], z.fL[4], 0); p.ik('foot.R', z.fR[0], z.fR[1], z.fR[2]).rot('foot.R', z.fR[3], z.fR[4], 0);
  p.rot('clav.R', 0, 0, z.clav[0]).rot('clav.L', 0, 0, z.clav[1]); reach(p, 'R', on(p, 'chest', z.rh as V), z.el as V); aim(p, 'hand.R', clampTip(where(p, 'hand.R').x[1], z.bl[0], [-.042, -.075, 1.38], .02 - z.dig[0]), z.bl[1], z.bl[2]); shield(p, z.sh, z.grip[0]); face(p, z.face);
};
const GUARD: Chan = {
  hip: [0, -.07, 0], hipR: [2, -18, 0], spine: [4, -4, 0], chest: [4, -4, 0], head: [-5, 24, 0], jaw: [0], fL: [.03, 0, .18, 0, 0], fR: [-.07, 0, -.14, 0, -24], clav: [0, 0],
  rh: [-.66, 1.17, .27], el: [-.7, -.6, -.4], bl: [-30, 10, 0], sh: [.44, 1.13, .47, 12, -6, 0], grip: [1], dig: [0], face: [0, 0, -.3],
};
const act = (dur: number, hit: number, keys: Key3[], o: { upper?: boolean; extra?: (p: Pose, t: number) => void } = {}) => { const s = seq(GUARD, keys, LEAD); return clip(dur, (p, t) => { pose(p, s(t)); o.extra?.(p, t); }, { hit, upper: o.upper }); };
const shake = (t: number, t0: number, len_: number, f = 9) => (t < t0 || t > t0 + len_ ? 0 : Math.sin((t - t0) / len_ * Math.PI * f) * (1 - (t - t0) / len_));

// leaning on the planted shield, sword point on the road, waiting for his joints
const REST: Chan = { ...GUARD, hip: [.045, -.05, .03], hipR: [3, -14, 2], spine: [7, -2, -4], chest: [5, -2, -3], head: [-3, 18, 3], fL: [.02, 0, .14, 0, 4], fR: [-.05, 0, -.10, 0, -26], rh: [-.74, 1.10, .21], bl: [44, 6, 0], sh: [.47, .965, .43, 15, -9, 0], face: [0, .12, .2] };
const idleSeq = seq(REST, [
  [0, {}], [.26, {}],
  [.33, { clav: [-13, 0], chest: [2, -10, -5], head: [2, 12, 9], rh: [-.76, 1.17, .16], face: [0, .7, .5] }], [.385, { clav: [-15, 0], chest: [-2, -17, -4], head: [-4, 10, 12], rh: [-.80, 1.16, .02], bl: [47, 4, 0], face: [0, .95, .9] }],   // up, back...
  [.44, { clav: [6, 0], chest: [5, -8, -3], head: [5, 14, 7], rh: [-.74, 1.08, .16], bl: [43, 7, 0], face: [0, .9, -.6] }, 'back'], [.52, { ...REST, face: [0, .15, .9], head: [-8, 20, -4], jaw: [5] }],                                              // ...down with a clunk
  [.60, { chest: [0, -3, -3], head: [-9, 6, 2], face: [0, 0, .4], jaw: [0] }], [.70, { head: [4, 40, -5], chest: [6, 1, -4], face: [0, .3, .5] }], [.80, { head: [6, 38, -6], jaw: [3], face: [0, .35, 1] }], [.90, { head: [-5, -4, 2], chest: [4, -5, -3], jaw: [0], face: [0, 0, 0] }], [1, REST],
]);

const runPose = (p: Pose, t: number) => {
  gait(p, t, { stride: 3.3, lift: .27, bounce: .06, lean: 15, sway: 6, twist: 10, arm: 0, elbow: 0, duty: .28, heavy: 1, width: .02, crouch: .075, head: .8 });
  const b = cos(t * 2, .10); p.rot('hips', 0, -10, 0).rot('chest', 2, -6, 0).rot('head', -2, 15, 0);
  reach(p, 'R', on(p, 'chest', [-.76, 1.16 + .03 * b, -.10 + .13 * cos(t)]), [-.7, -.3, -.8]); aim(p, 'hand.R', 24 + 5 * b, -158 + 8 * cos(t), 12);
  shield(p, [.64 + .02 * sin(t), 1.12 - .05 * b, .46 - .04 * cos(t), 40 + 4 * cos(t), -6 + 3 * b, 3 * sin(t)]); face(p, [0, 0, -.5]);
};

const own: Clips = {
  idle: clip(9, (p, t, c) => {
    const z = idleSeq(t), b = Math.sin(c.time * 1.75); z.hip[1] += -.004 * b; z.chest[0] -= 1.6 * b; z.spine[0] += 1.1 * b; z.head[0] += .9 * b + wob(c.time * .5, 4); z.head[1] += wob(c.time * .4, 2) * 3; z.clav = [z.clav[0] - 1.6 * b, z.clav[1] + 1.2 * b]; z.face = [0, Math.max(z.face[1], blink(c.time)), z.face[2]]; z.hip[0] += .010 * sin(t); pose(p, z);
  }, { loop: true }),
  run: clip(.6, runPose, { loop: true, stride: 3.3 }),

  // the sword: over the shoulder, one step, down through whatever is there
  attack1: act(.85, .42, [
    [0, {}], [.28, { hip: [-.03, -.05, -.08], hipR: [-2, -34, 0], spine: [-6, -10, 4], chest: [-9, -14, 6], head: [2, 52, -4], fR: [-.10, 0, -.20, 0, -34], rh: [-.72, 2.02, -.20], el: [-.8, -.2, -.6], bl: [-128, -18, 25], sh: [.40, 1.16, .52, 6, -8, 0], clav: [-14, 0], face: [0, 0, -.8] }, 'out'],
    [.41, { hip: [.05, -.17, .20], hipR: [8, 16, 0], spine: [10, 12, -3], chest: [13, 16, -4], head: [-14, -36, 4], fL: [.04, 0, .42, 0, 6], fR: [-.10, 0, -.24, 24, -30], rh: [-.16, 1.27, .47], el: [-.8, -.7, .1], bl: [10, 16, 36], sh: [.74, 1.10, .34, 44, -4, -8], clav: [4, 0], jaw: [10] }, 'in3'],
    [.53, { hipR: [9, 22, 0], spine: [12, 16, -4], chest: [14, 22, -6], head: [-15, -48, 4], rh: [.04, 1.14, .34], bl: [34, 78, 50], sh: [.80, 1.10, .24, 52, -2, -10], jaw: [4] }, 'out'], [.68, { rh: [-.02, 1.13, .34], bl: [32, 72, 46] }], [1, GUARD],
  ]),
  // the shield: gather, then a barn door arrives
  attack2: act(.85, .40, [
    [0, {}], [.26, { hip: [-.02, -.13, -.11], hipR: [6, 14, 0], spine: [8, 10, 0], chest: [6, 12, 0], head: [-10, -34, 0], rh: [-.70, 1.16, .20], bl: [-20, -14, 0], sh: [.50, 1.14, .30, 26, -12, 6], clav: [0, 8], fR: [-.08, 0, -.22, 0, -28], face: [0, 0, -1] }, 'out'],
    [.39, { hip: [.06, -.15, .32], hipR: [10, -32, 0], spine: [8, -16, 0], chest: [6, -16, 0], head: [-14, 60, 0], fL: [.05, 0, .52, 0, 0], fR: [-.08, 0, -.20, 30, -28], rh: [-.74, 1.16, .02], el: [-.6, -.3, -.8], bl: [8, -42, 0], sh: [.22, 1.28, .98, -4, -14, -4], clav: [0, -6], jaw: [14] }, 'in3'],
    [.50, { hip: [.06, -.16, .35], sh: [.20, 1.30, 1.03, -8, -20, -6], jaw: [6] }, 'out'], [.64, { sh: [.24, 1.26, .92, -2, -12, -3] }], [1, GUARD],
  ]),

  // Shieldbreaker Cleave: turns his back on them, which is the last thing they misread
  shieldbreaker: act(1.05, .46, [
    [0, {}], [.32, { hip: [-.05, -.18, -.08], hipR: [6, -54, 0], spine: [8, -22, 4], chest: [6, -26, 4], head: [-8, 84, -4], fL: [.0, 0, .20, 0, -16], fR: [-.14, 0, -.18, 0, -52], rh: [-.70, 1.22, .02], el: [-.6, -.2, -.9], bl: [2, -158, 80], sh: [.24, 1.10, .56, -26, -8, 6], clav: [-6, 0], face: [0, 0, -1] }, 'out'],
    [.45, { hip: [.02, -.21, .16], hipR: [8, 14, 0], spine: [8, 14, -4], chest: [8, 16, -4], head: [-12, -34, 2], fR: [-.10, 0, -.06, 18, -10], rh: [-.44, 1.34, .58], el: [-.9, -.4, .0], bl: [2, 6, 90], sh: [.80, 1.14, .16, 66, -6, -10], jaw: [16] }, 'in3'],
    [.56, { hipR: [8, 40, 0], spine: [6, 28, -4], chest: [6, 34, -4], head: [-10, -86, 2], rh: [-.12, 1.36, .50], bl: [-2, 118, 96], sh: [.56, 1.12, -.34, 108, -4, -12], jaw: [6] }, 'out'], [.70, { bl: [6, 112, 92] }], [1, GUARD],
  ]),
  // Oathstrike: shows the sword to the sky so the sky knows, then says it once
  oathstrike: act(1.15, .55, [
    [0, {}], [.24, { hip: [0, .0, -.05], hipR: [-4, -12, 0], spine: [-8, -4, 0], chest: [-14, -4, 2], head: [-16, 16, 0], rh: [-.46, 2.30, .16], el: [-.8, -.2, -.4], bl: [-92, 0, 0], sh: [.62, 1.10, .34, 30, -10, 0], clav: [-22, 0], face: [0, 0, .6] }, 'out3'],
    [.42, { hip: [0, .02, -.08], rh: [-.46, 2.33, .08], bl: [-112, -4, 0], chest: [-17, -6, 2], head: [-10, 18, 0], face: [0, 0, -.6] }],
    [.545, { hip: [.03, -.40, .26], hipR: [16, 4, 0], spine: [16, 4, 0], chest: [20, 4, 0], head: [-30, -12, 0], fL: [.05, 0, .46, 0, 0], fR: [-.06, .02, -.44, 52, -16], rh: [-.26, 1.24, .50], el: [-.8, -.6, .1], bl: [40, 5, 4], dig: [.06], sh: [.78, 1.06, .20, 52, 0, -6], clav: [4, 0], jaw: [18], face: [0, 0, -1] }, 'in5'],
    [.62, { hip: [.03, -.43, .27], jaw: [8] }, 'out'], [.78, { hip: [.03, -.41, .26], jaw: [0] }], [.86, { dig: [0], bl: [20, 6, 2] }], [1, GUARD],
  ], { extra: (p, t) => p.rot('chest', shake(t, .55, .18) * 2.5, 0, 0) }),
  // Rampart Slam: lifts the whole door and drives it into the road
  rampart: act(1.1, .46, [
    [0, {}], [.14, { hip: [0, -.22, 0], hipR: [10, -14, 0], spine: [12, 0, 0], chest: [8, 0, 0], head: [-16, 16, 0], sh: [.38, 1.06, .46, 8, 4, 0] }, 'out'],
    [.34, { hip: [0, .10, .04], hipR: [-6, -10, 0], spine: [-12, 0, 0], chest: [-16, 0, 0], head: [-4, 12, 0], fL: [.03, .10, .22, 24, 0], fR: [-.06, .04, -.12, 30, -20], sh: [.34, 1.92, .46, 6, -20, 0], rh: [-.78, 1.30, .02], el: [-.5, -.4, -.8], bl: [18, -58, 0], clav: [0, 18], jaw: [6] }, 'out'],
    [.455, { hip: [.10, -.42, .30], hipR: [14, -24, 0], spine: [14, -6, 0], chest: [12, -6, 0], head: [-26, 32, 0], fL: [.06, 0, .40, 0, 0], fR: [-.10, .02, -.42, 54, -20], sh: [.32, .82, .80, 4, -5, 0], rh: [-.82, 1.30, -.06], bl: [4, -96, 0], clav: [0, -4], jaw: [18], face: [0, 0, -1] }, 'in5'],
    [.52, { hip: [.10, -.46, .31], jaw: [6] }, 'out'], [.72, { hip: [.10, -.42, .30], jaw: [0], face: [0, 0, .2] }], [.84, { hip: [.02, -.18, .10], hipR: [6, -18, 0], sh: [.36, 1.02, .62, 8, -14, 6], spine: [4, 0, 0], chest: [0, 0, 0] }, 'io'], [1, GUARD],
  ], { extra: (p, t) => p.rot('chest', shake(t, .46, .2) * 3, 0, 0) }),
  // Banner of the Vale: sword reversed, driven down like a standard, chin up
  bannervale: act(1.15, .45, [
    [0, {}], [.17, { hip: [-.02, -.10, -.04], rh: [-.52, 1.40, .42], bl: [40, 10, 0], sh: [.60, 1.10, .36, 30, -6, 0] }],
    [.32, { hip: [0, .02, -.04], hipR: [-4, -10, 0], spine: [-8, 0, 0], chest: [-14, 2, 0], head: [-10, 10, 0], rh: [-.38, 2.26, .34], el: [-.9, -.1, -.2], bl: [88, 0, 0], sh: [.74, 1.10, .22, 46, -8, 0], clav: [-20, 0], face: [0, 0, .3] }, 'out'],
    [.445, { hip: [0, -.28, .18], hipR: [10, 2, 0], spine: [12, 2, 0], chest: [14, 2, 0], head: [-22, -4, 0], fR: [-.05, 0, .30, 0, -8], fL: [.04, 0, -.02, 0, 10], rh: [-.28, 1.40, .56], el: [-1, -.2, 0], bl: [90, 0, 0], dig: [.30], sh: [.86, 1.06, .02, 66, -4, 0], clav: [0, 0], jaw: [14] }, 'in5'],
    [.52, { hip: [0, -.30, .18] }, 'out'], [.66, { hip: [0, -.10, .10], hipR: [0, 6, 0], spine: [-4, 4, 0], chest: [-10, 6, 0], head: [-12, -8, 0], rh: [-.30, 1.50, .52], jaw: [0], face: [0, 0, .5] }], [.82, { rh: [-.42, 1.50, .46], bl: [50, 6, 0], dig: [0] }], [1, GUARD],
  ]),
  // Aegis of Dawn: gives the sun a better view
  aegisdawn: act(.95, .42, [
    [0, {}], [.2, { hip: [0, -.18, .02], hipR: [6, -14, 0], spine: [12, 0, 0], chest: [10, 0, 0], head: [6, 14, 0], sh: [.34, 1.06, .44, 4, 8, 0], face: [0, .9, -.4] }, 'out'],
    [.40, { hip: [0, -.03, .04], hipR: [-2, -22, 0], spine: [-8, -4, 0], chest: [-14, -4, 0], head: [-16, 26, 0], sh: [.30, 1.70, .58, 4, -44, 0], rh: [-.80, 1.26, -.02], el: [-.5, -.4, -.8], bl: [22, -40, 0], clav: [0, 20], face: [0, 0, .8], jaw: [6] }, 'back'],
    [.68, { sh: [.30, 1.73, .58, 4, -46, 0] }], [1, GUARD],
  ], { upper: true }),
  // Crusader's Vigor: hilt to the lips, an old man's short prayer, and off he goes
  vigor: act(1.0, .5, [
    [0, {}], [.24, { hipR: [2, -8, 0], spine: [6, 2, 0], chest: [10, 6, 0], head: [16, 2, 0], rh: [-.20, 1.62, .42], el: [-.9, -.5, .0], bl: [-90, 0, 90], sh: [.62, 1.08, .34, 34, -6, 0], face: [0, 1, .5] }, 'out'], [.44, { head: [19, 2, 0], rh: [-.20, 1.60, .41] }],
    [.56, { hip: [0, .01, 0], spine: [-6, -4, 0], chest: [-14, -8, 0], head: [-14, 14, 0], rh: [-.86, 1.36, .34], el: [-.6, -.7, -.3], bl: [6, -52, 40], clav: [-6, 6], face: [0, 0, .8], jaw: [8] }, 'out3'], [.72, { rh: [-.86, 1.32, .32], bl: [14, -54, 40] }], [1, GUARD],
  ], { upper: true }),
  // Sunforged Colossus: kneels an old man, visor drops, and something much larger stands up
  colossus: act(1.7, .55, [
    [0, {}], [.2, { hip: [.06, -.44, .10], hipR: [16, -18, 0], spine: [18, 0, 0], chest: [16, 0, 0], head: [20, 14, 0], fL: [.05, 0, .30, 0, 0], fR: [-.08, .02, -.40, 54, -16], sh: [.34, .94, .60, 4, -8, 0], rh: [-.70, 1.12, .20], bl: [38, 4, 0], face: [0, 1, 0] }, 'io'],
    [.36, { hip: [.06, -.47, .10], head: [24, 14, 0], face: [0, 1, -.4] }], [.42, { head: [14, 14, 0], face: [1, .8, -1] }, 'in3'],
    [.55, { hip: [0, .03, .04], hipR: [-6, -4, 0], spine: [-12, 0, 0], chest: [-20, 0, 0], head: [-16, 4, 0], fL: [.10, 0, .16, 0, 8], fR: [-.14, 0, -.12, 0, -22], sh: [.92, 1.36, .22, 58, -18, -10], rh: [-.64, 2.32, .06], el: [-.9, .0, -.3], bl: [-96, -10, 0], clav: [-24, 14], face: [1, 0, -1], jaw: [10] }, 'back'],
    [.80, { sh: [.94, 1.40, .22, 60, -20, -12], rh: [-.65, 2.34, .04] }], [1, { ...GUARD, face: [0, 0, -.5] }],
  ], { extra: (p, t) => { const s = kf(t, [.5, 0], [.56, 1], [.8, .3], [.9, 0]) * Math.sin(t * 160) * .8; p.rot('chest', s, s * .6, 0).rot('head', -s, 0, s); } }),

  hit: act(.32, .2, [[0, {}], [.22, { hip: [0, -.10, -.07], spine: [-6, 4, 2], chest: [-10, 6, 3], head: [-10, 16, 8], sh: [.46, 1.15, .38, 18, -18, 5], face: [0, 1, .4] }, 'out'], [1, GUARD]], { upper: true }),
  // the visor has slipped and he has decided not to mention it
  stun: clip(2, (p, t, c) => { const a = sin(t), b = sin(t, .2); pose(p, { ...REST, hip: [.06 + .03 * a, -.12, .03], hipR: [6, -14, 3 * a], spine: [12, 3 * b, -4 + 4 * a], chest: [12, 4 * b, 4 * a], head: [14 + 5 * sin(t * 2), 14 + 13 * b, 11 * a], jaw: [9], rh: [-.72, 1.06, .24 + .04 * b], sh: [.47, .965, .43, 15 + 3 * a, -9 + 2 * b, 2 * a], face: [.42 + .06 * sin(t * 2), .75, .6] }); void c; }, { loop: true }),
  // goes down one joint at a time, holding the shield up until there is nobody left to hold it
  die: (() => {
    const s = seq(GUARD, [
      [0, {}], [.12, { hip: [-.04, -.10, -.14], spine: [-8, 4, 4], chest: [-12, 6, 4], head: [-12, 14, 10], sh: [.50, 1.12, .34, 22, -20, 6], face: [0, .9, .6], jaw: [12] }, 'out'],
      [.30, { hip: [.05, -.50, .06], hipR: [14, -16, 0], spine: [16, 0, -4], chest: [14, 0, -4], head: [18, 10, 4], fL: [.05, 0, .32, 0, 0], fR: [-.08, .02, -.40, 58, -14], sh: [.36, .945, .62, 6, -8, 0], rh: [-.74, 1.04, .18], bl: [40, -8, 0], face: [0, .5, .8], jaw: [4] }, 'in'],
      [.46, { hip: [.05, -.52, .06], head: [2, 10, 2], face: [0, .1, .9] }], [.58, { head: [26, 12, 6], face: [0, 1, .5], jaw: [6], grip: [1] }],
      [.74, { hip: [.10, -.74, .34], hipR: [48, -20, 0], spine: [20, 0, 0], chest: [16, 0, 0], head: [16, 24, 8], fL: [.10, .02, .02, 40, 0], fR: [-.08, .04, -.62, 80, -10], sh: [.34, .50, 1.05, 4, 52, 4], rh: [-.72, 1.30, .50], el: [-.8, .2, -.2], bl: [14, -26, 60], face: [0, 1, .3] }, 'in3'],
      [.80, { hip: [.10, -.835, .44], hipR: [70, -20, 0], spine: [10, 0, 0], chest: [6, 0, 0], head: [-14, 34, 6], fL: [.10, .03, -.16, 66, 0], fR: [-.08, .04, -.66, 84, -10], sh: [.34, .16, 1.24, 4, 86, 2], grip: [.6], rh: [-.70, 1.62, .42], bl: [3, -34, 86] }, 'in'],
      [.87, { hip: [.10, -.82, .45], sh: [.34, .20, 1.25, 4, 82, 2] }, 'out'], [.94, { hip: [.10, -.835, .45], sh: [.34, .15, 1.25, 4, 87, 2] }, 'in'], [1, {}],
    ]); return clip(2.1, (p, t) => pose(p, s(t)));
  })(),
  // two knocks on the old door, then the sword goes up
  victory: (() => {
    const T: Chan = { ...REST, hip: [.02, -.03, .02], spine: [0, 0, -1], chest: [-6, 0, -1], head: [-6, 14, 0], sh: [.40, .965, .46, 6, -9, 0], face: [0, 0, .8] }, tap: Chan = { rh: [-.22, 1.36, .44], el: [-.9, -.5, 0], bl: [-34, 58, 20], chest: [0, 14, -1], head: [2, -2, 0] }, back: Chan = { rh: [-.40, 1.42, .46], bl: [-44, 26, 20], chest: [-3, 4, -1] };
    const s = seq(T, [[0, back], [.07, tap, 'in3'], [.13, back, 'out'], [.20, tap, 'in3'], [.27, back, 'out'], [.44, { ...T, rh: [-.56, 2.33, .10], el: [-.9, 0, -.3], bl: [-94, -6, 0], chest: [-16, -2, 0], head: [-20, 10, 0], jaw: [16], sh: [.40, .965, .46, 6, -9, 0] }, 'back'], [.78, { rh: [-.58, 2.35, .06], bl: [-97, -8, 0], jaw: [10] }], [1, back]]);
    return clip(3.4, (p, t, c) => { const z = s(t); z.face = [0, Math.max(blink(c.time), kf(t, [.42, 0], [.5, .7], [.7, .7], [.8, 0])), z.face[2]]; z.chest[0] += 1.2 * sin(t * 2); pose(p, z); }, { loop: true });
  })(),
  // knocks on his own shield: anyone home?
  taunt: act(2.1, .3, [
    [0, {}], [.14, { sh: [.36, 1.16, .52, -8, -8, 0], rh: [-.36, 1.44, .46], el: [-.9, -.5, 0], bl: [-50, 40, 20], chest: [-2, 2, 0], head: [-4, 16, 0], face: [0, 0, .6] }, 'out'], [.20, { rh: [-.20, 1.40, .46], bl: [-38, 64, 20], chest: [0, 12, 0] }, 'in3'], [.27, { rh: [-.36, 1.44, .46], bl: [-50, 40, 20], chest: [-2, 2, 0] }, 'out'], [.33, { rh: [-.20, 1.40, .46], bl: [-38, 64, 20], chest: [0, 12, 0] }, 'in3'],
    [.48, { sh: [.66, 1.12, .34, 40, -4, 0], rh: [-.70, 1.30, .36], bl: [-10, -34, 0], chest: [-8, -8, 4], head: [-12, 22, -12], face: [0, .3, 1.4], jaw: [6] }, 'out'], [.60, { head: [-2, 20, -13], jaw: [0] }], [.68, { head: [-12, 22, -13], jaw: [6] }], [.80, { head: [-4, 20, -10], jaw: [0] }], [1, GUARD],
  ], { upper: true }),
  // arrives kneeling behind the shield, stands, thumbs the visor up
  spawn: act(1.25, .3, [
    [0, { hip: [.06, -.52, .08], hipR: [18, -18, 0], spine: [20, 0, 0], chest: [16, 0, 0], head: [18, 14, 0], fL: [.05, 0, .30, 0, 0], fR: [-.08, .02, -.42, 56, -16], sh: [.34, .94, .62, 2, -8, 0], rh: [-.70, 1.10, .20], bl: [38, 4, 0], face: [1, 0, -.6] }],
    [.30, { hip: [.06, -.50, .08] }], [.60, { ...GUARD, hip: [0, .0, 0], chest: [-10, -4, 0], head: [-8, 24, 0], face: [1, 0, -.6], clav: [-6, 6] }, 'out'], [.72, { head: [-20, 24, 0], face: [0, 0, .6] }, 'back'], [1, GUARD],
  ]),
};
export const clips: Clips = { ...own };
