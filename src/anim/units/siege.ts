// Siege Juggernaut: three tonnes of beast under two of tower. Nothing about it starts or stops quickly, so everything on top arrives late.
import { clip, kf, sin, type Clips } from '../lib';
import type { Pose } from '../../view/rig';

const LEGS = [['foot.L', 0], ['footF.L', 0.25], ['foot.R', 0.5], ['footF.R', 0.75]] as const;
const plant = (p: Pose, z = 0, w = 1) => { for (const [f] of LEGS) p.ik(f, 0, 0, z, w); };
/** tower, chimneys, banners, tail: driven by a lurch signal, each a beat later than the last */
const rig = (p: Pose, t: number, a: number, pitch = 0) => {
  p.rot('tower', 1.6 * a * sin(t * 2, 0.32) + pitch, 0, 2.6 * a * sin(t, 0.36)); p.rot('top', 1.1 * a * sin(t * 2, 0.22) + pitch * 0.4, 0, 1.8 * a * sin(t, 0.28)); p.rot('chim.L', 2.4 * a * sin(t * 2, 0.1), 0, 3 * a * sin(t, 0.18)); p.rot('chim.R', 2.4 * a * sin(t * 2, 0), 0, 3 * a * sin(t, 0.12));
  p.rot('ban.L', 4 * a * sin(t * 2, 0.2), 0, 5 * a * sin(t, 0.15) + 3 * a); p.rot('ban.R', 4 * a * sin(t * 2, 0.1), 0, 5 * a * sin(t, 0.15) - 3 * a); p.rot('banB.L', 9 * a * sin(t * 2, 0.02), 0, 9 * a * sin(t, -0.02) + 4 * a); p.rot('banB.R', 9 * a * sin(t * 2, -0.08), 0, 9 * a * sin(t, -0.02) - 4 * a);
  p.rot('pend', 7 * a * sin(t * 2, 0.1), 0, 5 * a * sin(t)); p.rot('tail1', 6, 0, 14 * a * sin(t, 0.1)); p.rot('tail2', 8, 0, 18 * a * sin(t, -0.08));
};
const jaw = (p: Pose, a: number) => p.rot('jaw', 9 + a, 0, 0);
const ears = (p: Pose, a: number, b = a) => { p.rot('ear.L', -a, 0, 0); p.rot('ear.R', -b, 0, 0); };

export const clips: Clips = {
  walk: clip(1.3, (p, t) => { // four-beat trudge; each footfall drops a corner of the beast
    const stride = 2.1, duty = 0.64, half = stride * duty / 2; let load = 0, side = 0;
    for (const [f, ph] of LEGS) {
      const u = (t + ph) % 1; let z: number, y = 0, r = 0; if (u < duty) { z = half - 2 * half * u / duty; r = u > duty * 0.8 ? (u / duty - 0.8) * 100 : 0; y = r * 0.002; const im = Math.max(0, 1 - u / 0.16); load += im; side += im * (f.endsWith('L') ? 1 : -1); }
      else { const v = (u - duty) / (1 - duty), e = v * v * (3 - 2 * v); z = -half + 2 * half * e; y = Math.sin(v * Math.PI) ** 0.8 * 0.27; r = 34 * Math.sin(v * Math.PI) - 10 * v; }
      p.ik(f, f.endsWith('L') ? -0.03 : 0.03, y, z * 0.94); p.rot(f, r, 0, 0);
    }
    p.pos('hips', 0.035 * sin(t, 0.1), -0.045 * load - 0.01, 0); p.rot('hips', 1.6 * sin(t * 2, 0.1), 3.5 * sin(t, 0.2), 2.2 * sin(t, 0.1)); p.rot('spine', 0, -3 * sin(t, 0.2), -1.2 * sin(t, 0.15)); p.rot('chest', 1.6 * sin(t * 2, 0.35), -3.5 * sin(t, 0.05), -3 * sin(t, -0.1) + side);
    p.rot('neck', 4 * sin(t * 2, 0.2) + 2, 4 * sin(t, 0.05), 0); p.rot('head', 5 * sin(t * 2, 0.08) - 1, 5 * sin(t, -0.02), 3 * sin(t, 0.1)); jaw(p, 3 * sin(t * 2, 0.1)); ears(p, 8 * sin(t * 2), 8 * sin(t * 2, 0.15)); p.both('wheel', 360 * t); rig(p, t, 1); // a whole turn per loop so the bake can blend across the seam
  }, { loop: true, stride: 2.1 }),

  // Butt: a short, bored shove that would still go through a barn
  attack: clip(0.9, (p, t) => {
    const w = kf(t, [0, 0], [0.32, 1, 'out'], [0.45, 0, 'in3']), h = kf(t, [0.34, 0], [0.45, 1, 'in3'], [0.52, 1.12, 'out'], [0.7, 0.8], [1, 0]), k = kf(t, [0.43, 0], [0.5, 1, 'out'], [0.7, -0.4], [0.85, 0]);
    plant(p); p.ik('footF.L', 0, 0.16 * Math.sin(Math.min(1, w + h) * Math.PI) * (h > 0 ? 1 : 0), 0.3 * h); p.pos('hips', 0, -0.05 * w - 0.03 * h, -0.2 * w + 0.32 * h); p.rot('hips', -3 * w + 3 * h, 0, 0); p.rot('chest', 6 * w - 5 * h, -5 * w + 3 * h, 0);
    p.rot('neck', 20 * w - 16 * h, -7 * w + 5 * h, 0); p.rot('head', 22 * w - 34 * h, -6 * w + 4 * h, 8 * w - 4 * h); jaw(p, 4 * w + 18 * h); ears(p, 30 * (w + h)); p.both('wheel', -20 * w + 32 * h); rig(p, t, 0.4 + 0.8 * h, 5 * k); p.rot('tail1', 0, 0, 20 * h);
  }, { hit: 0.45 }),

  // Ram: paws twice, head goes down, everything holds its breath... then all of it arrives at once
  ram: clip(1.5, (p, t) => {
    const paw = kf(t, [0.02, 0], [0.09, 1], [0.17, -1, 'in'], [0.23, 0.9], [0.31, -1, 'in'], [0.38, 0]), py = kf(t, [0.02, 0], [0.08, 1], [0.12, 0.12], [0.17, 0], [0.22, 0.9], [0.26, 0.12], [0.31, 0], [0.38, 0]);
    const w = kf(t, [0, 0], [0.18, 0.5], [0.5, 1, 'io'], [0.56, 1.06], [0.645, 0, 'in3']), h = kf(t, [0.555, 0], [0.65, 1, 'in3'], [0.68, 1.04, 'out'], [0.82, 0.86], [1, 0]), k = kf(t, [0.64, 0], [0.68, 1, 'out'], [0.76, -0.5], [0.86, 0.2], [0.95, 0]), sh = Math.sin(t * 160) * (w > 0.9 ? 1 : 0);
    const z = -0.42 * w + 1.0 * h, st = Math.sin(Math.min(1, Math.max(0, (t - 0.56) / 0.09)) * Math.PI); p.pos('hips', 0, -0.09 * w - 0.04 * h + 0.07 * st, z);
    p.ik('footF.R', 0, 0.3 * py + 0.3 * st, 0.34 * paw * (py > 0 || paw < 0 ? 1 : 0) + 1.02 * h); p.rot('footF.R', 34 * py, 0, 0); p.ik('footF.L', 0, 0.12 * st, 0.86 * h); p.ik('foot.L', 0, 0.06 * st, 0.6 * h - 0.06 * w); p.ik('foot.R', 0, 0.1 * st, 0.78 * h - 0.06 * w); p.both('foot', 18 * w * (1 - h) * (t > 0.4 ? 1 : 0));
    p.rot('hips', 6 * w - 2 * h, 0, sh * 0.5); p.rot('spine', 2 * w, 0, 0); p.rot('chest', 9 * w - 7 * h, 0, -3 * paw + sh * 0.5); p.rot('neck', 17 * w - 10 * h, 0, 0); p.rot('head', 13 * w - 22 * h - 10 * k, 0, 5 * paw + sh); jaw(p, 10 * w + 22 * h); ears(p, 40 * w + 20 * h);
    p.pos('wheel.L', 0, 0, 0.92 * h - 0.4 * w); p.pos('wheel.R', 0, 0, 0.92 * h - 0.4 * w); p.both('wheel', -38 * w + 88 * h); rig(p, t, 0.35 + 1.1 * h, -5 * w * (1 - h) + 9 * k); p.both('ban', 14 * h - 6 * w, 0, 0); p.both('banB', 34 * h * (1 - k) - 8 * w, 0, 0); p.rot('tail1', 24 * w - 30 * h, 0, 10 * paw); p.rot('tail2', 20 * w, 0, 14 * paw);
  }, { hit: 0.65 }),

  // Furnace breathing: chews nothing, rolls a shoulder, tests the harness with a toss of the horns
  idle: clip(1.8, (p, t) => {
    plant(p); const b = sin(t), tos = kf(t, [0.48, 0], [0.56, -0.5], [0.64, 1, 'out'], [0.72, -0.4], [0.82, 0]); p.pos('hips', 0.025 * sin(t, 0.1), -0.02 + 0.016 * b, 0); p.rot('hips', 0, 0, 1.3 * sin(t, 0.1)); p.rot('spine', 0.6 * b, 0, 0); p.rot('chest', -1.6 * b, 0, -1.6 * sin(t, 0.1)); p.rot('neck', 3 * b - 9 * tos, 5 * sin(t, 0.3), 0); p.rot('head', 2 * sin(t, -0.1) - 16 * tos, 6 * sin(t, 0.22), 9 * tos); jaw(p, 4 * sin(t * 3) + 14 * Math.max(0, tos));
    ears(p, 26 * kf(t, [0.1, 0], [0.13, 1], [0.17, 0], [0.2, 1], [0.24, 0]), 22 * kf(t, [0.34, 0], [0.37, 1], [0.42, 0]) + 20 * Math.abs(tos)); rig(p, t, 0.35 + 0.5 * Math.abs(tos), -2 * tos); p.scl('top', 1 + 0.004 * b); p.rot('tail2', 0, 0, 26 * sin(t * 2));
  }, { loop: true }),

  // Knees go, chin ploughs the dirt, and the tower keeps walking without it
  die: clip(1.5, (p, t) => {
    const st = kf(t, [0, 0], [0.12, 1, 'out'], [0.24, 0.2]), kn = kf(t, [0.12, 0], [0.34, 1, 'in3'], [0.39, 0.92], [0.44, 1]), hd = kf(t, [0.34, 0], [0.56, 1, 'in3'], [0.62, 0.94], [0.68, 1]), tw = kf(t, [0.3, 0], [0.4, 0.12], [0.66, 1, 'in3'], [0.72, 0.93], [0.78, 1]), wl = kf(t, [0.42, 0], [0.8, 1, 'in']);
    p.pos('hips', 0.1 * hd, 0.06 * st - 0.1 * kn - 0.44 * hd, 0.12 * kn + 0.1 * hd); p.rot('hips', -6 * st + 17 * kn - 14 * hd, 0, -4 * hd); p.rot('chest', -8 * st + 5 * kn - 4 * hd, 0, -5 * hd); p.rot('neck', -14 * st + 16 * kn - 14 * hd, 8 * hd, 0); p.rot('head', -20 * st + 16 * kn - 6 * hd, 10 * hd, -16 * hd); jaw(p, 30 * st + 8 * hd); ears(p, 30 * st - 30 * hd);
    p.ik('footF.L', 0.1 * kn, 0.02, -0.34 * kn); p.ik('footF.R', -0.06 * kn, 0.02, -0.46 * kn); p.both('footF', 70 * kn); p.ik('foot.L', 0.22 * hd, 0.02, 0.1 * hd); p.ik('foot.R', -0.12 * hd, 0.02, 0.24 * hd);
    p.rot('tower', 7 * st - 6 * kn, 0, 0).rot('tower', 24 * tw, 0, -30 * tw); p.pos('tower', 0.22 * tw, -0.1 * tw, 0.18 * tw); p.rot('top', 12 * tw, 10 * tw, -16 * tw); p.pos('top', 0.1 * tw, 0.02 * tw, 0.1 * tw); p.rot('chim.L', 30 * tw, 0, -40 * tw); p.rot('chim.R', 12 * tw, 0, -26 * tw); p.both('ban', 0, 0, -8 * tw); p.rot('banB.L', 0, 0, -20 * tw); p.rot('banB.R', 0, 0, 20 * tw); p.rot('tail1', 30 * st - 20 * hd, 0, 0);
    p.pos('wheel.L', 0.42 * wl, -0.5 * wl, 0.1 * wl); p.rot('wheel.L', 0, 0, -86 * wl); p.pos('wheel.R', -0.3 * wl, -0.03 * wl, -0.25 * wl); p.rot('wheel.R', -60 * wl, 14 * wl, 12 * wl);
  }),
};
