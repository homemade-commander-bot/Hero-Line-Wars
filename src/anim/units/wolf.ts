// Briarfang Wolf: low, hungry and never quite still. Runs with its shoulders, bites with its whole body.
import { clip, kf, sin, type Clips } from '../lib';
import type { Pose } from '../../view/rig';

/** one paw of a lope: planted for `duty` of the cycle, then folded and thrown forward again */
const paw = (p: Pose, b: string, u: number, half: number, duty: number, lift: number, mid: number) => {
  u = ((u % 1) + 1) % 1; let z: number, y = 0, a = 0; const front = b[4] === 'F';
  if (u < duty) { const k = u / duty; z = half * (1 - 2 * k); a = k > 0.65 ? (k - 0.65) * 130 : 0; y = k > 0.65 ? (k - 0.65) * 0.16 : 0; } else { const k = (u - duty) / (1 - duty), e = k * k * (3 - 2 * k); z = half * (2 * e - 1); y = Math.sin(k * Math.PI) * lift + 0.056 * (1 - k); a = 46 + 34 * Math.sin(k * Math.PI) - 60 * e; }
  p.ik(b, 0, y, z + mid, 1, 0, 0, front ? -2 : 0); p.rot(b, a, 0, 0);
};
const stand = (p: Pose, b: string, x = 0, y = 0, z = 0, w = 1) => p.ik(b, x, y, z, w, 0, 0, b[4] === 'F' ? -2 : 0);
const tail = (p: Pose, up: number, sway: number, ph: number) => { for (let i = 1; i <= 3; i++) p.rot('tail' + i, up * (i === 1 ? 1 : 0.5), sway * sin(ph, -i * 0.14), 0); };

export const clips: Clips = {
  walk: clip(1.36, (p, t) => { // two bounds; on the second he snaps at the air beside him
    const g = (t * 2) % 1, s1 = sin(g), c1 = sin(g, 0.25), snap = kf(t, [0.52, 0], [0.62, 1, 'out'], [0.7, 0, 'in3']), look = kf(t, [0, 0], [0.18, -10], [0.36, 0], [0.5, 0], [0.62, 24, 'out'], [0.78, 20], [0.92, 0]);
    p.pos('hips', 0.012 * s1, -0.105 + 0.045 * sin(g, 0.42) + 0.03 * sin(g * 2, 0.1), 0.03 * c1); p.rot('hips', 1 - 9 * s1, 0, 3 * c1); p.rot('spine', 5 + 11 * c1, 0, -2 * c1); p.rot('chest', -3 - 6 * c1 + 4 * s1, 0, 0);
    paw(p, 'foot.L', g, 0.37, 0.29, 0.17, 0.06); paw(p, 'foot.R', g - 0.11, 0.37, 0.29, 0.17, 0.06); paw(p, 'footF.R', g - 0.47, 0.35, 0.28, 0.2, 0.05); paw(p, 'footF.L', g - 0.6, 0.35, 0.28, 0.2, 0.05);
    p.rot('neck', 9 + 7 * s1 - 5 * c1, look * 0.4, 0); p.rot('head', -7 + 5 * s1, look * 0.6, look * 0.25); p.rot('jaw', 8 + 5 * c1 + 24 * snap, 0, 0); p.both('ear', -24 - 9 * c1, -8, 0); p.rot('mane', -7 - 8 * sin(g, -0.12), 0, 3 * s1).scl('mane', 1 + 0.03 * s1); p.rot('cloth', 3 * c1, 0, 0); tail(p, 13 + 13 * sin(g, 0.55), 9, g);
  }, { loop: true, stride: 5 }),

  // sinks, launches off the hind legs, jaws first; worries whatever it caught, then springs back
  attack: clip(0.88, (p, t, c) => {
    const w = kf(t, [0, 0], [0.26, 1, 'out'], [0.33, 0.9], [0.42, 0, 'in']), air = kf(t, [0.3, 0], [0.42, 1, 'out'], [0.56, 0, 'in']), f = kf(t, [0.3, 0], [0.46, 1, 'in'], [0.52, 1.06, 'out'], [0.7, 0.95], [0.92, 0]), back = kf(t, [0.72, 0], [0.82, 1, 'out'], [0.92, 0, 'in']), bite = kf(t, [0.2, 0], [0.38, 1, 'out'], [0.46, 0, 'in5'], [0.96, 0]), sh = kf(t, [0.47, 0], [0.5, 1], [0.7, 0]) * Math.sin(c.time * 48);
    p.pos('hips', 0, -0.1 - 0.13 * w + 0.2 * air + 0.1 * back - 0.05 * f, -0.17 * w + 0.6 * f); p.rot('hips', 5 * w - 13 * air + 10 * kf(t, [0.46, 0], [0.58, 1], [0.76, 0]), 0, 0); p.rot('spine', 12 * w - 6 * air + 6 * f, 0, 0); p.rot('chest', 6 * w - 4 * air, sh * 5, 0);
    for (const [b, x] of [['foot.L', 0.03], ['foot.R', -0.03]] as const) { stand(p, b, x * w, 0.1 * air + 0.07 * back, -0.03 * w + 0.36 * f - 0.5 * air); p.rot(b, 58 * air, 0, 0); }
    for (const [b, x] of [['footF.L', 0.05], ['footF.R', -0.05]] as const) { stand(p, b, x * w, 0.34 * air + 0.07 * back, 0.1 * w + 0.62 * f + 0.14 * air); p.rot(b, 40 * air * (1 - f * 0.6), 0, 0); }
    p.rot('neck', 16 * w - 16 * air + 14 * f, sh * 9, 0); p.rot('head', -20 * w - 8 * air + 6 * f, sh * 14, sh * 18); p.rot('jaw', 10 + 46 * bite, 0, 0); p.both('ear', -34 * Math.max(w, air) - 12, -10, 0); p.rot('mane', 12 * w - 26 * air, sh * -6, 0).scl('mane', 1 + 0.1 * w); tail(p, -14 * w + 34 * air, 10, t * 2);
  }, { hit: 0.46 }),

  // hackles up, swinging its head, raking the turf
  idle: clip(2.4, (p, t) => {
    const b = sin(t * 2), look = kf(t, [0, 0], [0.12, 26, 'out'], [0.34, 24], [0.46, -28, 'out'], [0.58, -26], [0.7, 0], [1, 0]), r = kf(t, [0.66, 0], [0.7, 1], [0.75, -1, 'in'], [0.8, 1], [0.85, -1, 'in'], [0.92, 0]), ru = kf(t, [0.66, 0], [0.69, 1], [0.74, 0], [0.76, 0], [0.79, 1], [0.84, 0]), grr = kf(t, [0.1, 0], [0.18, 1], [0.6, 1], [0.7, 0]);
    p.pos('hips', 0.015 * sin(t), -0.07 - 0.008 * b, 0); p.rot('hips', 3, 0, 1.5 * sin(t)); p.rot('spine', 4 + b, look * 0.1, 0); p.rot('chest', 3, look * 0.15, 0); stand(p, 'foot.L'); stand(p, 'foot.R', 0, 0, -0.07); stand(p, 'footF.L', 0, 0, 0.05); stand(p, 'footF.R', 0, 0.09 * ru, 0.02 + 0.13 * r); p.rot('footF.R', 30 * ru, 0, 0);
    p.rot('neck', 17, look * 0.45, 0); p.rot('head', -9 + 1.5 * b, look * 0.6, look * 0.2); p.rot('jaw', 6 + 9 * grr + 2 * grr * sin(t * 24), 0, 0); p.both('ear', -10 - 18 * grr, 0, 0); p.rot('ear.L', 0, 0, 14 * kf(t, [0.62, 0], [0.64, 1], [0.67, 0])); p.scl('mane', 1.02 + 0.02 * b + 0.05 * grr).rot('mane', 3 * b, 0, 0); tail(p, 8, 15, t);
  }, { loop: true }),

  // forelegs go first, then the whole weight rolls over onto its flank
  die: clip(1.15, (p, t) => {
    const k = kf(t, [0, 0], [0.1, 1, 'out'], [0.22, 0]), n = kf(t, [0.06, 0], [0.26, 1, 'in']), r = kf(t, [0.24, 0], [0.5, 1, 'in'], [0.56, 0.94], [0.62, 1]), tw = kf(t, [0.62, 0], [0.68, 1], [0.76, 0], [0.8, 0.5], [0.86, 0]), w = 1 - r;
    p.pos('hips', 0.2 * r, 0.05 * k - 0.1 * n - 0.44 * r, 0.12 * n); p.rot('hips', 14 * n * w - 10 * k, 0, 84 * r); p.rot('spine', 9 * n * w - 8 * k, 6 * r, 0); p.rot('chest', 4 * n, 10 * r, 0); p.rot('neck', -24 * k + 16 * n * w + 8 * r, 0, -8 * r + 9 * tw); p.rot('head', -22 * k + 6 * n, 26 * k, 14 * r); p.rot('jaw', 34 * k + 18 * r, 0, 0);
    stand(p, 'foot.L', 0, 0, -0.05 * n, w); stand(p, 'foot.R', 0, 0, 0, w); stand(p, 'footF.L', 0.05 * n, 0.02 * n, -0.2 * n, w); stand(p, 'footF.R', -0.05 * n, 0.02 * n, -0.12 * n, w); p.rot('footF.L', 70 * n * w, 0, 0); p.rot('footF.R', 60 * n * w, 0, 0);
    p.rot('legU.L', (-14 + 14 * tw) * r, 0, -6 * r); p.rot('legU.R', 12 * r, 0, 4 * r); p.rot('legFU.L', (16 - 18 * tw) * r, 0, -6 * r); p.rot('legFU.R', -22 * r, 0, 4 * r); p.rot('legFL.L', -24 * r, 0, 0); p.both('ear', -30 * k, 0, 0); tail(p, 18 * k - 6 * r, 14 * (1 - t), t * 2);
  }),
};
