// Tusk Boar: a barrel on hooves. Everything he does starts in the shoulders and arrives late at the sapling.
import { clip, kf, sin, type Clips } from '../lib';
import type { Pose } from '../../view/rig';

const FEET = [['footF.L', 0], ['foot.R', 0.06], ['footF.R', 0.5], ['foot.L', 0.56]] as const;
const plant = (p: Pose, b: string, x = 0, y = 0, z = 0, w = 1) => p.ik(b, x, y, z, w, 0, 0, b[4] === 'F' ? -2 : 0);
const step = (p: Pose, b: string, u: number, half: number, lift: number, duty: number) => { u = ((u % 1) + 1) % 1; if (u < duty) { plant(p, b, 0, 0, half * (1 - (2 * u) / duty)); return; } const k = (u - duty) / (1 - duty); plant(p, b, 0, Math.sin(k * Math.PI) * lift, half * (2 * k * k * (3 - 2 * k) - 1)); p.rot(b, 44 * Math.sin(k * Math.PI), 0, 0); };
const sapling = (p: Pose, x: number, z: number) => { p.rot('sap', x, 0, z); p.rot('sapB', x * 1.3, 0, z * 1.3); };

export const clips: Clips = {
  walk: clip(1.3, (p, t) => { // two trotting strides, head swinging like a gate
    const g = (t * 2) % 1, b = sin(g * 2, 0.1), look = 11 * sin(t); for (const [f, ph] of FEET) step(p, f, g - ph, 0.17, 0.12, 0.48);
    p.pos('hips', 0.022 * sin(g), -0.02 + 0.026 * b, 0); p.rot('hips', 2 - 2 * b, 5 * sin(g), 5 * sin(g, 0.05)); p.rot('spine', 0, -5 * sin(g), -3 * sin(g)); p.rot('chest', 3 * b, -6 * sin(g), -6 * sin(g, -0.05)); p.rot('head', 8 - 6 * b, look + 4 * sin(g), 5 * sin(g)); p.rot('jaw', 5 + 4 * b, 0, 0); p.both('ear', 0, 12, -10 + 18 * sin(g * 2, 0.55)); p.rot('tail', 12, 34 * sin(g * 2), 0); sapling(p, -5 + 7 * sin(g * 2, 0.5), 9 * sin(g, 0.72));
  }, { loop: true, stride: 2.6 }),

  // head down, one shove off the back legs, and a hoist that would open a barn door
  attack: clip(0.82, (p, t) => {
    const w = kf(t, [0, 0], [0.28, 1, 'out'], [0.38, 0.8, 'in']), f = kf(t, [0.26, 0], [0.42, 1, 'in'], [0.62, 0.9], [0.92, 0]), up = kf(t, [0.38, 0], [0.47, 1, 'in3'], [0.55, 1.12, 'out'], [0.68, 0.9], [0.92, 0]), k = w * (1 - up), sc = kf(t, [0.04, 0], [0.1, 1], [0.18, 0]);
    p.pos('hips', 0, -0.05 * k - 0.02 * up, -0.1 * w * (1 - f) + 0.3 * f); p.rot('hips', 7 * k - 9 * up, 0, 0); p.rot('spine', 4 * k - 5 * up, 0, 0); p.rot('chest', 7 * k - 9 * up, 0, 5 * up); p.rot('head', 13 * k - 40 * up, -8 * k + 14 * up, 9 * up); p.rot('jaw', 6 + 16 * up, 0, 0);
    plant(p, 'foot.L', 0, 0, 0.12 * f); plant(p, 'foot.R', 0, 0, 0.02 * f - 0.05 * w * (1 - f)); plant(p, 'footF.L', 0, 0.16 * up, 0.3 * f + 0.06 * up); plant(p, 'footF.R', 0, 0.09 * sc + 0.05 * up, 0.24 * f - 0.12 * sc); p.both('ear', 0, 24 * k, -26 * up); p.rot('tail', 30 * up, 0, 0); sapling(p, 14 * k - 22 * up + 16 * kf(t, [0.58, 0], [0.72, 1], [0.9, 0]), 0);
  }, { hit: 0.46 }),

  // roots about in the turf, sneezes, glares at whoever saw
  idle: clip(2.4, (p, t) => {
    const r = kf(t, [0, 0], [0.12, 1], [0.5, 1], [0.58, 0]), s = kf(t, [0.6, 0], [0.68, 1, 'out'], [0.72, -1.2, 'in3'], [0.8, 0]), gl = kf(t, [0.78, 0], [0.86, 1, 'out'], [0.95, 1], [1, 0]), b = sin(t * 2), d = sin(t * 7) * r;
    for (const [f] of FEET) plant(p, f, 0, 0, f === 'footF.R' ? 0.06 : 0); p.pos('hips', 0.01 * sin(t), -0.01 - 0.006 * b, 0); p.rot('hips', 1, 0, 1.5 * sin(t)); p.rot('chest', 6 * r + b - 4 * s, 3 * d, 0); p.rot('head', 19 * r + 5 * d - 14 * s, 9 * d + 22 * gl, 4 * d); p.rot('jaw', 4 + 4 * d + 20 * Math.max(0, -s), 0, 0); p.both('ear', 0, 0, 8 * b - 16 * Math.max(0, -s)); p.rot('ear.L', 0, 0, 16 * kf(t, [0.3, 0], [0.32, 1], [0.35, 0])); p.rot('tail', 0, 22 * sin(t * 4), 0); sapling(p, 4 * b + 12 * Math.min(0, s), 4 * sin(t));
  }, { loop: true }),

  // knees, then the barrel tips; one long kick, and the sapling settles last
  die: clip(1.2, (p, t) => {
    const k = kf(t, [0, 0], [0.1, 1, 'out'], [0.22, 0]), n = kf(t, [0.08, 0], [0.28, 1, 'in']), r = kf(t, [0.28, 0], [0.54, 1, 'in'], [0.6, 0.95], [0.66, 1]), tw = kf(t, [0.62, 0], [0.7, 1], [0.8, 0]), w = 1 - r;
    p.pos('hips', 0.14 * r, 0.03 * k - 0.05 * n - 0.21 * r, 0.05 * n); p.rot('hips', -7 * k + 13 * n * w, 0, 82 * r); p.rot('chest', 5 * n * w, 6 * r, 0); p.rot('head', -22 * k - 3 * n * w - 6 * r, 0, -14 * k - 10 * r); p.rot('jaw', 24 * k + 14 * r, 0, 0);
    plant(p, 'foot.L', 0, 0, 0, w); plant(p, 'foot.R', 0, 0, 0, w); plant(p, 'footF.L', 0, 0.04 * n, -0.14 * n, w); plant(p, 'footF.R', 0, 0.04 * n, -0.12 * n, w); p.rot('footF.L', 60 * n * w, 0, 0); p.rot('footF.R', 60 * n * w, 0, 0); p.rot('legU.L', -12 * r + 20 * tw, 0, -10 * r); p.rot('legFU.L', 14 * r - 24 * tw, 0, -10 * r); p.rot('legU.R', 10 * r, 0, 0); p.rot('legFU.R', -10 * r, 0, 0);
    p.both('ear', 0, 0, -18 * r); sapling(p, 10 * k - 9 * n * w, -16 * r + 20 * kf(t, [0.5, 0], [0.6, 1], [0.72, -0.5], [0.84, 0]));
  }),
};
