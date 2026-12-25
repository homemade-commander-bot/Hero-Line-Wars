// Gloomrat: fat, busy, and followed everywhere by its own lamp. Paws are free bones: the belly hides the legs.
import { clip, kf, sin, type Clips } from '../lib';
import type { Pose } from '../../view/rig';

/** scampering paws: duty is the share of the cycle spent on the ground. `ph` gives each paw its beat */
const paw = (p: Pose, b: string, u: number, half: number, lift: number, duty = 0.42) => {
  u = ((u % 1) + 1) % 1; if (u < duty) { p.pos(b, 0, 0, half * (1 - (2 * u) / duty)); return; }
  const k = (u - duty) / (1 - duty); p.pos(b, 0, Math.sin(k * Math.PI) * lift, half * (2 * k * k * (3 - 2 * k) - 1)); p.rot(b, 50 * Math.sin(k * Math.PI), 0, 0);
};
const tail = (p: Pose, ph: number, a: number, up = 0) => { for (let i = 1; i <= 3; i++) p.rot('tail' + i, up * (i === 1 ? 1 : 0.5), a * sin(ph, -i * 0.17), 0); };
/** the cap is jelly on a stick: x, z lean in degrees, sq = squash */
const cap = (p: Pose, x: number, z: number, sq = 0) => { p.rot('shroom', x, 0, z); p.rot('cap', x * 0.9, 0, z * 0.9).scl('cap', 1 + sq); };

export const clips: Clips = {
  walk: clip(1.1, (p, t) => {
    const g = (t * 4) % 1, b = sin(g * 2, 0.15), look = kf(t, [0, 0], [0.18, 20, 'out'], [0.4, 14], [0.55, -22, 'out'], [0.8, -14], [1, 0]);
    paw(p, 'pawF.L', g, 0.15, 0.08); paw(p, 'pawB.R', g - 0.06, 0.15, 0.07); paw(p, 'pawF.R', g - 0.5, 0.15, 0.08); paw(p, 'pawB.L', g - 0.56, 0.15, 0.07);
    p.pos('hips', 0.018 * sin(g), 0.012 + 0.016 * b, 0); p.rot('hips', 3 * b, 9 * sin(g), 8 * sin(g, 0.1)); p.rot('chest', -4 * b, -15 * sin(g), -4 * sin(g)); p.rot('head', 5 * b - 3, 7 * sin(g) + look, look * 0.3); p.both('ear', -14, 0, 9 * sin(g * 2, 0.5)); tail(p, g, 24, 6);
    cap(p, -9 + 7 * sin(g * 2, 0.55), -11 * sin(g, 0.78), 0.045 * sin(g * 2, 0.4));
  }, { loop: true, stride: 3 }),

  // sits up, washes its face, freezes, sniffs
  idle: clip(2.2, (p, t) => {
    const up = kf(t, [0, 0], [0.12, 1, 'back'], [0.56, 1], [0.64, 0, 'in']), w = kf(t, [0.12, 0], [0.18, 1], [0.48, 1], [0.54, 0]), sn = kf(t, [0.66, 0], [0.72, 1], [0.92, 1], [1, 0]), r = sin(t * 10), look = kf(t, [0.64, 0], [0.72, 24, 'out'], [0.8, 24], [0.86, -20, 'out'], [0.94, -18], [1, 0]);
    p.rot('hips', -44 * up, 0, 0); p.pos('hips', 0, 0.02 * up, -0.03 * up); p.rot('chest', -14 * up, 0, 0); p.rot('head', 42 * up + 8 * w * r - 8 * sn - 4 * sn * sin(t * 18), look + 6 * w * sin(t * 5), 0); p.both('ear', -6 - 12 * w, 0, 8 * sn * sin(t * 9));
    for (const [s, k] of [['L', 1], ['R', -1]] as const) { p.pos('pawF.' + s, -0.05 * k * up, 0.27 * up + 0.035 * w * r * k, 0.02 * up + 0.02 * w * r); p.rot('pawF.' + s, 70 * up, 0, 0); p.pos('pawB.' + s, 0.02 * k * up, 0, 0.05 * up); }
    tail(p, t, 16, 10 * up); cap(p, 14 * up - 4 * w * r, 5 * sin(t * 2), 0.02 * sin(t * 2));
  }, { loop: true }),

  // a hop of surprise, over on its back, four paws at the sky; the cap pops off and rolls
  die: clip(0.95, (p, t) => {
    const j = kf(t, [0, 0], [0.16, 1, 'out'], [0.36, 0, 'in']), f = kf(t, [0.1, 0], [0.38, 1, 'in'], [0.45, 0.93], [0.52, 1]), tw = kf(t, [0.5, 0], [0.56, 1], [0.62, 0], [0.67, 0.8], [0.73, 0]), roll = kf(t, [0.14, 0], [0.42, 1, 'in'], [0.62, 1.25, 'out'], [0.8, 1.2]);
    p.pos('hips', 0.1 * f, 0.26 * j - 0.02 * f, 0); p.rot('hips', -8 * j, 0, 172 * f); p.rot('head', -16 * j - 26 * f + 8 * tw, 18 * f, 0); tail(p, t * 2, 14 * (1 - t), -10 * f);
    for (const [b, x, y, z, k] of [['pawF.L', -0.02, 0.27, 0.02, 1], ['pawF.R', 0.24, 0.27, 0, -1], ['pawB.L', -0.06, 0.29, -0.04, -1], ['pawB.R', 0.28, 0.28, -0.02, 1]] as const) { p.pos(b, x * f, y * f + 0.12 * j * (1 - f), z * f + 0.04 * tw * k); p.rot(b, -60 * f + 34 * tw * k, 0, 180 * f); }
    const q = p.m.bi['shroom'] * 3; p.rot('shroom', 0, 0, -172 * f); // cancel the roll so the cap leaves upright, then tip it onto its rim
    const a = 172 * f * Math.PI / 180, X = -0.34 * roll - 0.1 * f, Y = 0.1 + 0.3 * j - 0.16 * f - 0.02, r = p.m.bones[p.m.bi['shroom']].pos, h = p.m.bones[p.m.bi['hips']].pos, dx = X, dy = r[1] - h[1] + (Y - (r[1] - h[1])) * Math.min(1, f + j);
    p.t[q] = dx * Math.cos(a) + dy * Math.sin(a) - (r[0] - h[0]); p.t[q + 1] = -dx * Math.sin(a) + dy * Math.cos(a) - (r[1] - h[1]); p.rot('cap', 0, 0, 62 * roll).scl('cap', 1 - 0.06 * tw);
  }),
};
