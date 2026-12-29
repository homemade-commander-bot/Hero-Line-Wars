// Frost Revenant: does not hurry, does not stop. The blade is too heavy to carry, so the lake bed carries it.
import { clip, gait, kf, sin, type Clips } from '../lib';
import type { Pose } from '../../view/rig';
import { aim, on, path, put, reach, type V3 } from './ogre';

const GRIP: V3 = [-0.8, 0.84, -0.16];                                          // fist behind the hip while the point ploughs the ground
/** blade by compass: yaw 180 = straight behind, -90 = out to his right, 0 = ahead; tip = degrees below level */
const sword = (p: Pose, at: V3, tip: number, yaw: number, roll: number, pole: V3 = [-0.7, -0.3, -0.7]) => {
  // the arcs were drawn for a haft 4 cm out and 8 cm below the wrist; a real fist holds it elsewhere, so the wrist moves and the blade stays
  const g: number[] | undefined = p.m.info?.grip?.['hand.R'], D = Math.PI / 180; let T = at;
  if (g) { const x = g[0] + 0.79, y = g[1] - 0.88, sz = Math.sin(roll * D), cz = Math.cos(roll * D), sx = Math.sin(tip * D), cx = Math.cos(tip * D), sy = Math.sin(yaw * D), cy = Math.cos(yaw * D), a = x * cz - y * sz, b = x * sz + y * cz, c = b * sx; T = [at[0] - a * cy - c * sy, at[1] - b * cx, at[2] + a * sy - c * cy]; }
  reach(p, 'R', T, pole); aim(p, 'hand.R', tip, yaw, roll);
};
const cape = (p: Pose, a: number, sway = 0) => { p.rot('cape1', a, 0, sway); p.rot('cape2', a * 0.4, 0, sway * 0.5); p.rot('cape3', a * 0.3, 0, sway * 0.4); };  // frozen: it creaks, it never flows

export const clips: Clips = {
  walk: clip(1.08, (p, t) => {
    gait(p, t, { stride: 2.1, lift: 0.17, bounce: 0.035, lean: 13, sway: 7, twist: 10, arm: 17, elbow: 24, duty: 0.58, heavy: 1, width: 0.03, crouch: 0.06 });
    const st = Math.max(0, sin(t * 2, 0.22)) ** 3; p.rot('chest', 2, -10, 3); p.rot('head', 2 + 2 * st, 9, -2); p.rot('armU.L', 4, 0, 10); p.rot('hand.L', -16, 0, 0); p.rot('clav.R', 0, 0, 8);
    sword(p, [GRIP[0] + 0.02 * sin(t), GRIP[1] + 0.02 * sin(t * 2), GRIP[2] + 0.07 * sin(t, 0.3)], 25 + 1.2 * sin(t * 2, 0.3) + 0.7 * sin(t * 9), -128 + 4 * sin(t, 0.1), -24 + 3 * sin(t * 5)); cape(p, 7 + 4 * st, 2 * sin(t)); p.rot('tab1', -14 + 9 * sin(t * 2, 0.1), 0, 4 * sin(t)); p.rot('tab2', 8 * sin(t * 2, -0.05), 0, 0);
  }, { loop: true, stride: 2.1 }),

  // rips the blade out of the ground behind him and brings it all the way round
  attack: clip(1.0, (p, t) => {
    const b = kf(t, [0, 0], [0.28, 1, 'out'], [0.44, 0, 'in']), h = kf(t, [0.3, 0], [0.45, 1, 'in3'], [0.64, 1], [1, 0]), f = kf(t, [0.44, 0], [0.58, 1, 'out'], [0.7, 0.8], [1, 0]);
    p.ik('foot.L', 0.06, 0, 0.22 - 0.26 * h); p.ik('foot.R', -0.06, 0.1 * kf(t, [0.26, 0], [0.36, 1], [0.44, 0]), -0.24 + 0.66 * h); p.pos('hips', -0.05 * b + 0.03 * h, -0.08 - 0.06 * b - 0.08 * h, -0.06 * b + 0.22 * h);
    p.rot('hips', 6 + 4 * h, -22 * b + 26 * h, 0); p.rot('spine', 6 + 5 * h, -24 * b + 22 * h + 8 * f, 0); p.rot('chest', 6 + 6 * h, -26 * b + 24 * h + 12 * f, 5 * b - 5 * h); p.rot('head', -12 - 4 * h, 64 * b - 52 * h - 14 * f, 0); p.rot('armU.L', 18 * b + 40 * h, 0, 16 + 26 * h); p.rot('armL.L', -34 - 20 * b, 0, 0);
    sword(p, path(t, [0, GRIP], [0.28, [-0.8, 1.2, -0.42], 'out'], [0.45, [-0.5, 1.16, 0.62], 'in3'], [0.57, [0.1, 1.22, 0.7], 'out'], [0.72, [0.06, 1.06, 0.64]], [0.86, [-0.52, 0.96, 0.3]], [1, GRIP]), kf(t, [0, 25], [0.28, 4, 'out'], [0.45, 9, 'in'], [0.57, -2, 'out'], [0.72, 24], [0.86, 32], [1, 25]), kf(t, [0, -128], [0.28, -156, 'out'], [0.45, 6, 'in3'], [0.56, 94, 'out'], [0.7, 80], [0.86, -52], [1, -128]), kf(t, [0, -24], [0.28, 0], [0.7, 0], [1, -24]), [-0.8, -0.2, -0.5]);
    cape(p, 6 + 12 * h - 4 * b, -7 * b + 9 * f); p.rot('tab1', -8 - 14 * h, 0, 8 * f - 6 * b); p.rot('tab2', -8 * h, 0, 0);
  }, { hit: 0.45 }),

  // stands dead still, then the ice in his neck gives way with a crack
  idle: clip(2.4, (p, t) => {
    const b = sin(t), k = kf(t, [0.5, 0], [0.53, 1, 'out'], [0.6, 0.55], [0.63, -0.9, 'out'], [0.74, -0.8], [0.84, 0]), s = kf(t, [0.5, 0], [0.53, 1], [0.58, 0]) + kf(t, [0.6, 0], [0.63, 1], [0.7, 0]), fl = kf(t, [0.7, 0], [0.8, 1], [0.92, 0]);
    p.ik('foot.L', 0.05, 0, 0.12); p.ik('foot.R', -0.05, 0, -0.12); p.pos('hips', 0, -0.05 - 0.008 * b, 0); p.rot('hips', 3, -6, 0); p.rot('spine', 5 + b, -3, 0); p.rot('chest', 6 - 1.4 * b, -5, 2 + 2 * s); p.rot('head', -8 + 3 * b, 12 + 8 * k, 22 * k); p.both('clav', 0, 0, 6 * s); p.rot('armU.L', -4, 0, 9 + 1.5 * b); p.rot('armL.L', -20 - 26 * fl, 0, 0); p.rot('hand.L', -14 - 24 * fl, 0, 0);
    sword(p, [-0.78, 0.88 + 0.008 * b, -0.1], 26 + 0.4 * b, -124, -24); cape(p, 4 + b + 3 * s, 0); p.rot('tab1', -6 + 2 * b, 0, 0);
  }, { loop: true }),

  // seizes, whitens, rings like a bell - and comes apart at every joint
  die: clip(1.45, (p, t) => {
    const j = kf(t, [0, 0], [0.14, 1, 'out'], [0.34, 1]), sh = kf(t, [0.14, 0], [0.33, 1, 'in'], [0.35, 0]) * Math.sin(t * 260) * 1.6, k = kf(t, [0.34, 0], [0.36, 1]);
    p.ik('foot.L', 0.05, 0, 0.14, 1 - k); p.ik('foot.R', -0.05, 0, -0.14, 1 - k); p.pos('hips', sh * 0.006, -0.07 * j, 0); p.rot('spine', -7 * j, 6 * j + sh, 0); p.rot('chest', -10 * j, 8 * j, sh); p.rot('head', -24 * j, 0, 8 * j + sh); p.rot('armU.L', -52 * j, 0, 44 * j); p.rot('armL.L', -62 * j, 0, 0); cape(p, 6 + 10 * j, sh);
    if (k < 1) sword(p, GRIP, 25, -128, -24);
    // every piece: from where it froze to where it lands, one bounce, its own weight
    const fall = (b: string, T: V3, r: V3, t0: number, t1: number, hop = 0.1, up = 0.05) => {
      const u = Math.max(0, Math.min(1, (t - t0) / (t1 - t0))); if (t < t0) return; const a = on(p, b, p.m.bones[p.m.bi[b]].pos), e = t1, bo = kf(t, [e, 0], [e + 0.055, 1, 'out'], [e + 0.11, 0, 'in']);
      put(p, b, [a[0] + (T[0] - a[0]) * u, a[1] + (T[1] - a[1]) * u * u + up * Math.sin(u * Math.PI) + hop * bo, a[2] + (T[2] - a[2]) * u], [r[0] * u + 9 * bo, r[1] * u, r[2] * u - 7 * bo]);
    };
    fall('hips', [0.02, 0.27, 0.02], [-16, 12, 8], 0.35, 0.55, 0.05, 0); fall('chest', [-0.06, 0.34, -0.2], [-62, 14, 12], 0.35, 0.6, 0.08); fall('head', [0.26, 0.16, 0.62], [58, 34, -74], 0.35, 0.68, 0.16, 0.22);
    fall('armU.L', [0.74, 0.14, 0.1], [20, 30, 78], 0.35, 0.6, 0.1, 0.12); fall('armL.L', [0.98, 0.12, 0.36], [70, 40, 20], 0.36, 0.64, 0.13, 0.16); fall('hand.L', [0.84, 0.1, 0.74], [40, 80, 0], 0.37, 0.67, 0.14, 0.18); fall('armU.R', [-0.7, 0.14, 0.2], [-24, -20, -82], 0.35, 0.61, 0.1, 0.08); fall('armL.R', [-0.92, 0.12, 0.48], [64, -30, -14], 0.36, 0.65, 0.12, 0.12);
    fall('legU.L', [0.34, 0.16, 0.24], [-74, 24, 0], 0.35, 0.56, 0.05, 0); fall('legU.R', [-0.32, 0.16, 0.2], [-80, -30, 0], 0.36, 0.57, 0.05, 0); fall('legL.L', [0.5, 0.13, 0.62], [-84, 40, 0], 0.35, 0.6, 0.07, 0.03); fall('legL.R', [-0.44, 0.13, 0.66], [-78, -14, 0], 0.36, 0.61, 0.07, 0.03); fall('cape1', [0, 0.2, -0.42], [58, 6, 0], 0.35, 0.62, 0.04, 0);
    if (t > 0.3) put(p, 'hand.R', [-0.98, 0.24 + 0.06 * kf(t, [0.44, 0], [0.5, 1, 'out'], [0.56, 0, 'in']), -0.16], [2, -128, -24 * kf(t, [0.3, 0], [0.44, 1, 'in'])], kf(t, [0.3, 0], [0.44, 1, 'in']));
  }),
};
