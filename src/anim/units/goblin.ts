// Goblin Cutpurse: always late, always guilty, always carrying more than he can.
import { clip, gait, kf, sin, wob, type Clips } from '../lib';
import type { Pose } from '../../view/rig';
import { aim, scatter, toss } from './skeleton';

// one fist on the neck of the sack, shiv held low and handy
const grip = (p: Pose, w = 1) => { if (w > 0) p.hold('hand.L', 'bag', 0.165, 0.75, 0.1, w); };
const ears = (p: Pose, up: number, back = 0) => { p.both('ear', 0, back, up); p.both('earB', 0, back * 0.7, up * 0.8); };
const coin = (p: Pose, b: string, x: number, y: number, z: number, spin = 0, s = 1) => { const r = p.m.bones[p.m.bi[b]].pos; p.pos(b, x - r[0], y - r[1], z - r[2]).rot(b, spin, spin * 0.4, 0).scl(b, s); };
const pocket = (p: Pose) => { p.scl('coinA', 0.001).scl('coinB', 0.001); };
/** a coin works loose from the sack, bounces, and is left behind on the road (which slides back at `run` m/s) */
const leak = (p: Pose, b: string, s: number, vx: number, run: number) => {
  if (s < 0.04 || s > 0.85) { p.scl(b, 0.001); return; } const f = toss(s, [vx, 2.3, -0.4], 1.08, 0.4);
  coin(p, b, 0.1 + f.x, 1.12 + f.y, -0.25 + f.z - run * Math.max(0, s - 0.3), 1100 * Math.min(s, 0.62), Math.min(1, (0.85 - s) * 8));
};

export const clips: Clips = {
  // three quick tiptoe cycles so he has time to check nobody is following
  walk: clip(1.26, (p, t) => {
    const g = (t * 3) % 1, b = sin(g * 2, 0.1), look = kf(t, [0, 0], [0.06, 0], [0.14, 34, 'out'], [0.3, 30], [0.4, 0], [0.52, 0], [0.6, -46, 'out'], [0.8, -42], [0.9, 0]);
    gait(p, g, { stride: 1.4, lift: 0.17, bounce: 0.03, lean: 38, sway: 8, twist: 14, arm: 20, elbow: 30, duty: 0.31, crouch: 0.035, width: 0.03 });
    p.rot('chest', 0, look * 0.2, 0); p.rot('neck', 6, look * 0.25, 0); p.rot('head', -6 + 3 * b, look * 0.75, look * 0.12);
    p.rot('armU.R', -22, 0, -26); p.rot('armL.R', -26, 0, 0); p.rot('shiv', 8, 14 + 8 * sin(g), 0); p.rot('bag', -26 - 7 * b, 6 * sin(g), 5 * sin(g)); p.scl('bagB', 1 + 0.045 * sin(g * 2, 0.35)); grip(p);
    ears(p, 4 + 15 * sin(g * 2, 0.62), 16); p.rot('nose', 7 * sin(g * 2, 0.55), 0, 0); p.rot('knot', 24 * sin(g * 2, 0.4) - 20, 16 * sin(g, 0.3), 0);
    leak(p, 'coinA', ((t + 0.88) % 1) * 1.26, 0.9, 2.6); leak(p, 'coinB', ((t + 0.38) % 1) * 1.26, -0.7, 2.6);
  }, { loop: true, stride: 4.2 }),

  // coil behind the sack, then a fencer's lunge with a twist at the end, and straight back out of reach
  attack: clip(0.72, (p, t) => {
    const w = kf(t, [0, 0], [0.3, 1, 'out'], [0.4, 0, 'in3']), h = kf(t, [0.3, 0], [0.4, 1, 'in3'], [0.5, 1.08, 'out'], [0.64, 0.9], [0.86, 0]), hop = kf(t, [0.62, 0], [0.76, 1, 'out'], [0.92, 0, 'in']);
    p.pos('hips', 0.03 * w, -0.09 * w - 0.08 * h + 0.07 * hop, -0.1 * w + 0.3 * h); p.ik('foot.R', -0.03 * h, 0.05 * hop + 0.09 * kf(t, [0.28, 0], [0.35, 1], [0.41, 0]), 0.42 * h - 0.05 * w); p.ik('foot.L', 0.04, 0.05 * hop, -0.12 * h + 0.04 * w);
    p.rot('hips', 8 * w + 12 * h, -20 * w + 16 * h, 0); p.rot('spine', 14 + 10 * w, -16 * w + 14 * h, 0); p.rot('chest', 14 + 8 * w - 4 * h, -18 * w + 20 * h, 0); p.rot('head', -26 - 14 * w - 4 * h, 46 * w - 46 * h, 8 * w);
    p.rot('armU.R', -24 + 50 * w - 104 * h, 0, -24 - 34 * w + 22 * h); p.rot('armL.R', -34 - 78 * w + 30 * h, 0, 0); aim(p, 'shiv', 10 - 24 * w - 4 * h, -8 + 24 * w + 10 * h, 90 * kf(t, [0.4, 0], [0.5, 1, 'out'], [0.66, 1], [0.84, 0])); // the twist
    p.rot('bag', -20 + 10 * w - 24 * h, 14 * w - 10 * h, 0); p.scl('bagB', 1 + 0.07 * kf(t, [0.38, 0], [0.48, 1], [0.6, -0.5], [0.72, 0])); grip(p); ears(p, 4 + 16 * w - 10 * h, 6 + 34 * h); p.rot('nose', 10 * w - 12 * h, 0, 0); p.rot('knot', -40 * h, 0, 0); p.rot('jaw', 14 * h, 0, 0); pocket(p);
  }, { hit: 0.4 }),

  // shifty: listens left, listens right, hitches the sack higher, admires the shiv
  idle: clip(2.4, (p, t) => {
    const look = kf(t, [0, 0], [0.08, 38, 'out'], [0.24, 38], [0.32, -44, 'out'], [0.5, -40], [0.58, 0], [1, 0]), sq = kf(t, [0.62, 0], [0.7, 1, 'out'], [0.76, -0.7, 'in'], [0.86, 0, 'back']), b = sin(t * 2), sniff = kf(t, [0.1, 0], [0.13, 1], [0.16, 0], [0.19, 1], [0.22, 0]);
    p.ik('foot.L', 0.02, 0, 0.04); p.ik('foot.R', -0.03, 0.035 * Math.max(0, sin(t * 4)) * (t < 0.5 ? 0 : 1) * (t < 0.6 ? 1 : 0), -0.02); p.pos('hips', 0.025 * sin(t), -0.05 - 0.008 * b - 0.05 * sq, 0); p.rot('hips', 6, 0, 3 * sin(t));
    p.rot('spine', 14 + 10 * Math.max(0, sq), look * 0.12, -4 * sin(t)); p.rot('chest', 14 + b + 8 * sq, look * 0.18, 0); p.rot('head', -24 - 2 * b - 6 * sniff, look * 0.7, look * 0.16 + 3 * sin(t, 0.2)); p.rot('nose', -12 * sniff, 0, 0);
    p.rot('armU.R', -18 - 26 * kf(t, [0.52, 0], [0.62, 1], [0.9, 1], [1, 0]), 0, -10); p.rot('armL.R', -40 - 6 * b - 34 * kf(t, [0.52, 0], [0.62, 1], [0.9, 1], [1, 0]), 0, 0); p.rot('shiv', 10, 10 * sin(t * 3), 34 * sin(t * 2));
    p.pos('bag', 0, 0.05 * Math.max(0, -sq), 0).rot('bag', -20 + 3 * b - 12 * sq, 4 * sin(t), 0).scl('bagB', 1 + 0.015 * b - 0.06 * sq); grip(p); ears(p, 5 + 5 * sin(t * 3) + 10 * sniff, 4); p.rot('ear.L', 0, -0.4 * Math.max(0, look), 0.35 * Math.max(0, look)); p.rot('ear.R', 0, 0.4 * Math.max(0, -look), -0.35 * Math.max(0, -look)); p.rot('knot', -8, 8 * sin(t), 0); pocket(p);
  }, { loop: true }),

  // the sack goes one way, he goes the other, and his last thought is about a coin
  die: clip(1.45, (p, t, c) => {
    const s = c.time - 0.12, up = kf(t, [0, 0], [0.09, 1, 'out'], [0.26, 0, 'in']), f = kf(t, [0.07, 0], [0.27, 1, 'in'], [0.32, 0.93], [0.37, 1]), r = kf(t, [0.42, 0], [0.56, 1, 'out'], [0.7, 1], [0.76, 0, 'in3']), gr = kf(t, [0.52, 0], [0.57, 1], [0.62, 0], [0.67, 1], [0.72, 0]);
    p.pos('hips', -0.04 * f, 0.1 * up - 0.27 * f, -0.08 * up + 0.05 * f); p.ik('foot.L', 0.05 * f, 0, -0.1 * f, 1 - f); p.ik('foot.R', -0.05 * f, 0, -0.1 * f, 1 - f);
    p.rot('hips', -16 * up + 82 * f, 0, 6 * f); p.rot('spine', 8 - 14 * up - 4 * f - 10 * r, 0, 0); p.rot('chest', 8 - 14 * up - 2 * f - 12 * r, 0, 0); p.rot('neck', -8 * f - 8 * r, 0, 0); p.rot('head', -10 - 20 * up - 18 * f - 20 * r + 12 * kf(t, [0.76, 0], [0.8, 1]), 36 * f * (1 - r), 0);
    p.both('legU', 6 * f, 0, 14 * f); p.rot('legL.L', 46 * f * kf(t, [0.25, 1], [0.45, 0.2]), 0, 0); p.rot('legL.R', 70 * f * kf(t, [0.25, 1], [0.5, 0.3]), 0, 0); p.both('foot', 50 * f, 0, 0);
    p.rot('armU.L', -60 * up - 130 * f - 44 * r, 0, 30 * up + 36 * f - 14 * r); p.rot('armL.L', -30 * up - 46 * f + 40 * r - 24 * gr, 0, 0); p.rot('armU.R', -40 * up + 12 * f, 0, -60 * up - 26 * f); p.rot('armL.R', -20, 0, 0); ears(p, 26 * up - 16 * f + 10 * r, 20 * f); p.rot('knot', -30 * up, 0, 0);
    scatter(p, s, [{ b: 'bag', v: [0.5, 2.0, -1.3], floor: 0.38, rest: [-6, 40, 10], bounce: 0.25 }, { b: 'shiv', v: [-0.9, 2.6, 0.5], floor: 0.02, rest: [0, -60, 0], turns: 1 }]); p.scl('bagB', 1 + 0.1 * kf(t, [0.38, 0], [0.42, 1], [0.5, -0.4], [0.58, 0]));
    const a = toss(s - 0.05, [0.45, 1.6, 1.4], 0.97, 0.3), b = toss(s - 0.1, [1.1, 2.0, 0.7], 0.97, 0.4); if (s > 0.05) { coin(p, 'coinA', 0.14 + a.x, 1.0 + a.y, -0.2 + a.z, 720 * a.k); coin(p, 'coinB', 0.2 + b.x, 1.0 + b.y, -0.2 + b.z, 720 * b.k); } else pocket(p);
  }),
};
