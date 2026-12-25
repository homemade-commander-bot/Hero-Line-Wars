// Skeleton Footman: a drill-yard march performed by someone with no muscles left to do it.
import { breathe, clip, gait, kf, sin, type Clips } from '../lib';
import type { Pose } from '../../view/rig';

// ---- falling bits (shared by the small monsters): gravity does not care about the bone hierarchy
type Q = number[];
const D = Math.PI / 360;
export const mul = (a: Q, b: Q): Q => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
const inv = (q: Q): Q => [-q[0], -q[1], -q[2], q[3]];
export const turn = (q: Q, x: number, y: number, z: number) => { const r = mul(mul(q, [x, y, z, 0]), inv(q)); return [r[0], r[1], r[2]]; };
const euler = (x: number, y: number, z: number): Q => mul(mul([0, Math.sin(y * D), 0, Math.cos(y * D)], [Math.sin(x * D), 0, 0, Math.cos(x * D)]), [0, 0, Math.sin(z * D), Math.cos(z * D)]);
const nlerp = (a: Q, b: Q, k: number): Q => { const s = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3] < 0 ? -k : k, r = a.map((v, i) => v * (1 - k) + b[i] * s), l = Math.hypot(...r) || 1; return r.map(v => v / l); };
/** model-space place and turn of a bone in the pose so far (forward kinematics, no IK) */
export function where(p: Pose, i: number): { q: Q; x: number[] } {
  const b = p.m.bones[i], q = Array.from(p.q.subarray(i * 4, i * 4 + 4)), t = p.t.subarray(i * 3, i * 3 + 3); if (b.parent < 0) return { q, x: [b.pos[0] + t[0], b.pos[1] + t[1], b.pos[2] + t[2]] };
  const P = where(p, b.parent), a = p.m.bones[b.parent].pos, o = turn(P.q, b.pos[0] - a[0] + t[0], b.pos[1] - a[1] + t[1], b.pos[2] - a[2] + t[2]); return { q: mul(P.q, q), x: [P.x[0] + o[0], P.x[1] + o[1], P.x[2] + o[2]] };
}
/** point a bone in model space (degrees, same order as Pose.rot) whatever its parents are doing: weapons that must aim at something */
export function aim(p: Pose, bone: string, x: number, y: number, z: number, w = 1) { const i = p.m.bi[bone]; if (i === undefined || w <= 0) return; const l = mul(inv(where(p, p.m.bones[i].parent).q), euler(x, y, z)); p.q.set(nlerp(Array.from(p.q.subarray(i * 4, i * 4 + 4)), l, w), i * 4); }
/** ballistic hop with two dying bounces. s = seconds since release; returns the offset travelled and 0..1 how settled it is */
export function toss(s: number, v: number[], drop: number, bounce = 0.32, g = 13) {
  if (s <= 0) return { x: 0, y: 0, z: 0, k: 0 }; let x = 0, z = 0, y0 = 0, vx = v[0], vy = v[1], vz = v[2], left = s; const t1 = (vy + Math.sqrt(Math.max(0, vy * vy + 2 * g * drop))) / g;
  for (let i = 0; i < 3; i++) { const h = y0 + drop, T = i ? (2 * vy) / g : (vy + Math.sqrt(Math.max(0, vy * vy + 2 * g * Math.max(0, h)))) / g; if (left < T) return { x: x + vx * left, y: y0 + vy * left - g * left * left / 2, z: z + vz * left, k: Math.min(1, s / t1) }; x += vx * T; z += vz * T; left -= T; vy = (i ? vy : g * T - vy) * bounce; vx *= 0.45; vz *= 0.45; y0 = -drop; }
  return { x, y: -drop, z, k: 1 };
}
export interface Bit { b: string; v: [number, number, number]; floor: number; rest: [number, number, number]; turns?: number; bounce?: number; at?: number }
/** let go of bones: each flies from wherever the pose has it, lands with its joint at height `floor`, comes to rest turned to `rest`. List parents before children. */
export function scatter(p: Pose, s: number, bits: Bit[]) {
  if (s <= 0) return; const from = bits.map(b => where(p, p.m.bi[b.b])); // all starts first: placing a parent must not drag the children's start along
  bits.forEach((o, n) => {
    const i = p.m.bi[o.b], a = from[n], f = toss(s - (o.at ?? 0), o.v, Math.max(0, a.x[1] - o.floor), o.bounce), e = f.k * f.k * (3 - 2 * f.k); let q = nlerp(a.q, euler(...o.rest), e); if (o.turns) q = mul(euler(360 * o.turns * f.k, 0, 0), q);
    const b = p.m.bones[i], P = b.parent < 0 ? { q: [0, 0, 0, 1], x: [0, 0, 0] } : where(p, b.parent), r = b.parent < 0 ? [0, 0, 0] : p.m.bones[b.parent].pos, l = turn(inv(P.q), a.x[0] + f.x - P.x[0], a.x[1] + f.y - P.x[1], a.x[2] + f.z - P.x[2]);
    p.q.set(mul(inv(P.q), q), i * 4); p.t.set([l[0] - b.pos[0] + r[0], l[1] - b.pos[1] + r[1], l[2] - b.pos[2] + r[2]], i * 3);
  });
}

// ---- the Footman
// shield up in front, face tipped so it catches the light; `in` swings the sword across to clang on the boss
const guard = (p: Pose, x = 0, y = 0) => { p.rot('armU.L', -44 + x, 0, 8 + y); p.rot('armL.L', -62, 0, 0); aim(p, 'shield', -24 + x * 0.6, 8 + y, 0); };
const jaw = (p: Pose, a: number) => p.rot('jaw', a, 0, 0);
/** loose bones: a decaying shiver after every knock. u = seconds since the knock */
const rattle = (p: Pose, u: number, a: number) => { const r = a * Math.exp(-u * 11) * Math.sin(u * 95); p.rot('chest', r, 0, r * 0.7); p.rot('head', -r * 1.4, r, r * 1.6); p.both('armU', r * 1.5, 0, r); p.rot('helm', r * 1.2, 0, -r); };

export const clips: Clips = {
  // two beats to the bar: stamp, clang on the shield, stamp, clang
  walk: clip(1.5, (p, t) => {
    const g = (t * 2) % 1, st = (g * 2) % 1, u = st * 0.375, L = g < 0.5, hop = Math.sin(Math.min(1, st * 2.2) * Math.PI), beat = kf(g, [0, 1], [0.14, 0.9], [0.42, -0.35, 'out'], [0.8, -0.2], [1, 1, 'in3']);
    gait(p, g, { stride: 1.72, lift: 0.27, bounce: 0.03, lean: 5, sway: 5, twist: 9, arm: 8, elbow: 0, duty: 0.52, heavy: 1, width: 0.015 });
    p.pos('chest', 0, 0.018 * hop, 0); p.pos('head', 0, 0.022 * Math.sin(Math.min(1, st * 1.7) * Math.PI), 0); p.pos('helm', 0, 0.045 * Math.sin(Math.min(1, st * 1.4) * Math.PI), 0).rot('helm', 5 * hop, 0, L ? 5 * hop : -5 * hop); rattle(p, u, 5);
    guard(p, -5 * hop, 0); p.rot('armU.R', -20 - 24 * beat, 0, -14 + 20 * beat); p.rot('armL.R', -62, 0, 0); aim(p, 'sword', -16 + 8 * beat, -8 + 78 * beat, 0); jaw(p, 3 + 20 * kf(st, [0, 0], [0.25, 1, 'out'], [0.6, 0, 'in3']));
    p.rot('head', 2, 6 * sin(g), 0); p.rot('flapF', -10 - 16 * Math.max(0, sin(g * 2, 0.1)), 6 * sin(g), 0); p.rot('flapB', 10 + 12 * sin(g * 2, 0.3), 0, 0);
  }, { loop: true, stride: 3.44 }),

  // a big honest overhead chop; the helmet does not survive the follow-through and has to be tossed back into place
  attack: clip(0.92, (p, t, c) => {
    const w = kf(t, [0, 0], [0.3, 1, 'out'], [0.36, 1.05], [0.45, 0, 'in3']), h = kf(t, [0.36, 0], [0.45, 1, 'in3'], [0.52, 1.1, 'out'], [0.68, 0.95], [0.92, 0]), slip = kf(t, [0.44, 0], [0.5, 1, 'out'], [0.72, 1], [0.8, -0.35, 'in'], [0.9, 0]), toss_ = kf(t, [0.68, 0], [0.75, 1], [0.8, -0.8, 'in3'], [0.92, 0]);
    p.pos('hips', 0, -0.03 * w - 0.13 * h, -0.07 * w + 0.17 * h); p.ik('foot.L', 0.03 * h, 0.12 * kf(t, [0.24, 0], [0.35, 1], [0.44, 0, 'in']), 0.3 * h); p.ik('foot.R', -0.04, 0, -0.16 * h);
    p.rot('hips', -4 * w + 10 * h, -14 * w + 16 * h, 0); p.rot('spine', -8 * w + 16 * h, -12 * w + 12 * h, 0); p.rot('chest', -8 * w + 16 * h, -14 * w + 16 * h, 0); p.rot('head', 8 * w - 22 * h + 12 * toss_, 34 * w - 34 * h, 0);
    guard(p, 26 * h - 6 * w, 30 * h); p.rot('armU.R', -26 - 134 * w - 48 * h, 0, -14 + 4 * w + 26 * h); p.rot('armL.R', -62 - 6 * w + 52 * h, 0, 0); aim(p, 'sword', -16 - 104 * w + 50 * h, -8 + 26 * w + 8 * h, 0);
    p.rot('helm', 30 * slip, 0, 6 * slip).pos('helm', 0, 0.05 * Math.max(0, -slip) - 0.03 * Math.max(0, slip), 0.05 * slip); jaw(p, 10 * w + 34 * kf(t, [0.42, 0], [0.47, 1], [0.7, 0.4], [0.9, 0])); if (t > 0.45) rattle(p, (t - 0.45) * c.dur, 9);
    p.rot('flapF', -10 * w - 24 * h, 0, 0); p.rot('flapB', 14 * w - 12 * h, 0, 0);
  }, { hit: 0.45 }),

  // stands to attention until the head nods off; jerks awake, chatters about it
  idle: clip(2.2, (p, t, c) => {
    breathe(p, c, 0.35, 1 / 2.2); const nod = kf(t, [0.08, 0], [0.46, 1, 'in'], [0.52, -0.25, 'out'], [0.6, 0]), ch = kf(t, [0.6, 0], [0.64, 1], [0.88, 1], [0.94, 0]);
    p.pos('hips', 0.015 * sin(t), -0.015 - 0.03 * nod, 0); p.rot('hips', 0, 5, 1.5 * sin(t)); p.rot('spine', 2 + 5 * nod, 0, -2 * sin(t)); p.rot('head', 30 * nod, -4 + 10 * ch, 16 * nod - 6 * ch); p.rot('helm', 9 * nod, 0, 8 * nod); if (t > 0.5) rattle(p, (t - 0.5) * c.dur, 8);
    guard(p, 18 + 12 * nod, 6); p.rot('armU.R', -10 + 6 * nod, 0, -16); p.rot('armL.R', -40 + 14 * nod, 0, 0); aim(p, 'sword', -6 + 20 * nod, -20, 0); jaw(p, 16 * Math.max(0, nod) + ch * 15 * Math.max(0, sin(t * 13)));
    p.rot('flapF', 4 * sin(t, 0.2), 5 * sin(t), 0); p.rot('flapB', 3 * sin(t, 0.4), 0, 0);
  }, { loop: true }),

  // comes undone: a stiff little shock, then gravity remembers him joint by joint
  die: clip(1.35, (p, t, c) => {
    const k = kf(t, [0, 0], [0.08, 1, 'out']), s = c.time - 0.13; p.rot('spine', -6 * k, 0, 0); p.rot('chest', -10 * k, 8 * k, 0); p.rot('head', -16 * k, 0, 10 * k); jaw(p, 34 * k); p.both('armU', -14 * k, 0, 34 * k); p.both('armL', -36 * k, 0, 0); p.pos('helm', 0, 0.06 * k, 0); aim(p, 'shield', -16, 20, 0, k);
    scatter(p, s, [
      { b: 'hips', v: [0, 0.1, -0.1], floor: 0.1, rest: [-20, 24, 8], bounce: 0.15 }, { b: 'flapF', v: [0.1, 0.3, 0.8], floor: 0.05, rest: [-80, 20, 0], bounce: 0 }, { b: 'flapB', v: [-0.1, 0.3, -0.8], floor: 0.05, rest: [80, -14, 0], bounce: 0 },
      { b: 'chest', v: [-0.05, 0.5, 0.35], floor: 0.17, rest: [72, 16, 10], bounce: 0.22, at: 0.03 }, { b: 'head', v: [0.3, 1.7, 1.0], floor: 0.06, rest: [-14, 34, 20], bounce: 0.42, at: 0.02 }, { b: 'helm', v: [-0.62, 2.7, 0.5], floor: 0.02, rest: [0, 40, 0], turns: 1, bounce: 0.34 },
      { b: 'armU.L', v: [0.7, 0.9, 0.1], floor: 0.06, rest: [-84, 60, 0], at: 0.04 }, { b: 'armL.L', v: [0.6, 1.1, 0.5], floor: 0.05, rest: [-86, -30, 0], at: 0.02 }, { b: 'hand.L', v: [0.6, 1.0, 0.7], floor: 0.05, rest: [-60, 0, 30] }, { b: 'shield', v: [0.6, 1.3, 0.35], floor: 0.03, rest: [-88, 0, 10], bounce: 0.3 },
      { b: 'armU.R', v: [-0.7, 0.9, -0.3], floor: 0.06, rest: [84, 50, 0], at: 0.05 }, { b: 'armL.R', v: [-0.8, 1.2, 0.3], floor: 0.05, rest: [-86, 70, 0], at: 0.02 }, { b: 'hand.R', v: [-0.5, 1.0, 0.6], floor: 0.05, rest: [40, 0, -30] }, { b: 'sword', v: [-0.5, 1.9, 0.7], floor: 0.02, rest: [0, 52, 0], turns: 1, bounce: 0.25 },
      { b: 'legU.L', v: [0.35, 0.1, 0.5], floor: 0.06, rest: [-86, 34, 0], bounce: 0.2 }, { b: 'legL.L', v: [0.5, 0.2, 0.9], floor: 0.05, rest: [-88, 70, 0], bounce: 0.2 }, { b: 'foot.L', v: [0.3, 0.5, 0.9], floor: 0.08, rest: [0, 50, 0] },
      { b: 'legU.R', v: [-0.35, 0.1, 0.2], floor: 0.06, rest: [-84, -52, 0], bounce: 0.2 }, { b: 'legL.R', v: [-0.5, 0.2, -0.4], floor: 0.05, rest: [86, 30, 0], bounce: 0.2 }, { b: 'foot.R', v: [-0.4, 0.5, 0.5], floor: 0.08, rest: [10, -60, 20] },
    ]);
    jaw(p, -34 * k + 26 * kf(t, [0.42, 0], [0.5, 1], [0.62, 0.2], [0.68, 0.8], [0.76, 0.5])); const out = 1 - kf(t, [0.72, 0], [0.9, 1, 'in']); p.scl('eye.L', Math.max(0.001, out)).scl('eye.R', Math.max(0.001, out));
  }),
};
