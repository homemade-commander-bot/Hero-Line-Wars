// Vale Wisp: a curious little lamp. Leaves orbit it like a coat on a hurried morning.
import { clip, kf, sin, type Clips } from '../lib';
import type { Pose } from '../../view/rig';

const leaves = (p: Pose, spin: number, t: number, wide = 1) => { p.rot('ring', 13 * sin(t), spin, 10 * sin(t, 0.25)); for (let i = 0; i < 5; i++) { const r = p.m.bones[p.m.bi['leaf' + i]].pos; p.pos('leaf' + i, r[0] * (wide - 1), 0.035 * sin(t * 2, i * 0.2), r[2] * (wide - 1)).rot('leaf' + i, 24 * sin(t * 2, i * 0.31) - 14, 0, 34 + 26 * sin(t, i * 0.37)); } };
const tails = (p: Pose, t: number, a: number, up: number) => { for (let i = 0; i < 3; i++) { p.rot(`tail${i}a`, up + a * 0.7 * sin(t, i * 0.33), a * sin(t, i * 0.21), 0); p.rot(`tail${i}b`, up * 0.6 + a * sin(t, i * 0.33 - 0.2), 1.5 * a * sin(t, i * 0.21 - 0.2), 0); } };
const blink = (p: Pose, t: number, at: number[]) => { let s = 1; for (const b of at) s *= 1 - 0.92 * Math.max(0, 1 - Math.abs(t - b) / 0.022); p.scl('eye.L', s).scl('eye.R', s); };

export const clips: Clips = {
  walk: clip(1.8, (p, t) => { // drifts in a lazy figure of eight, tails streaming
    p.pos('core', 0.13 * sin(t), 0.03 + 0.075 * sin(t * 2, 0.1), 0.05 * sin(t * 2)); p.rot('core', 15 + 5 * sin(t * 2, 0.3), 16 * sin(t, 0.25), -20 * sin(t, 0.22)); p.scl('core', 1 + 0.045 * sin(t * 4)); leaves(p, -360 * t, t); tails(p, t * 2, 21, -13); blink(p, t, [0.2, 0.71]);
  }, { loop: true, stride: 6.5 }),
  idle: clip(2, (p, t) => { // hovers, peers left, peers right, spins its coat round once
    const l = kf(t, [0, 0], [0.12, 34, 'out'], [0.38, 30], [0.5, -34, 'out'], [0.76, -30], [0.88, 0], [1, 0]); p.pos('core', 0.03 * sin(t), 0.05 * sin(t * 2), 0); p.rot('core', 4 * sin(t * 2, 0.2), l, l * 0.3); p.scl('core', 1 + 0.04 * sin(t * 3)); leaves(p, -l + 360 * t, t); tails(p, t * 2, 17, 26); blink(p, t, [0.1, 0.46, 0.84]);
  }, { loop: true }),
  die: clip(0.95, (p, t, c) => { // swells, winks out, and the leaves come down without it
    const sw = kf(t, [0, 1], [0.16, 1.34, 'out'], [0.22, 1.26], [0.38, 0.001, 'in3']), b = kf(t, [0, 1], [0.16, 1.25, 'out'], [0.38, 1.7, 'out'], [0.7, 2, 'out']), s = Math.max(0, c.time - 0.26), f = Math.min(1, s / 0.62);
    p.pos('core', 0, 0.05 * kf(t, [0, 0], [0.16, 1], [0.4, 0]), 0); for (const q of ['tail0a', 'tail1a', 'tail2a']) p.scl(q, sw); p.scl('eye.L', sw).scl('eye.R', sw); tails(p, t * 3, 24, 30 * t);
    for (let i = 0; i < 5; i++) { const r = p.m.bones[p.m.bi['leaf' + i]].pos, sway = Math.sin(s * 11 + i * 1.7) * (1 - f); p.pos('leaf' + i, r[0] * (b - 1) + 0.06 * sway, -(r[1] - 0.03) * f * f * (3 - 2 * f), r[2] * (b - 1)).rot('leaf' + i, 24 * (1 - f) + 88 * f, i * 50 * f, 34 * (1 - f) + 40 * sway); }
    shrink(p, sw);
  }),
};
/** the core shrinks but the leaves must not: scale it and hand the difference back to the ring */
function shrink(p: Pose, s: number) { p.scl('core', s); p.scl('ring', 1 / Math.max(0.001, s)); }
