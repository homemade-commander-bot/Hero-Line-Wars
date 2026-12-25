// Stone Golem: every step is a decision. When the rune light goes out, it is only a pile of rocks again.
import { clip, gait, kf, sin, type Clips } from '../lib';
import type { Pose } from '../../view/rig';
import { fk, on, path, put, reach, type V3 } from './ogre';

const FIST: V3 = [1.32, 1.02, 0.28], PILLAR: V3 = [-1.3, 1.05, 0.2];
const arms = (p: Pose, l: V3 = [0, 0, 0], r: V3 = [0, 0, 0]) => {
  const a = on(p, 'chest', FIST), b = on(p, 'chest', PILLAR);
  reach(p, 'L', [a[0] + l[0], a[1] + l[1], a[2] + l[2]], [0.6, -0.2, -1]); reach(p, 'R', [b[0] + r[0], b[1] + r[1], b[2] + r[2]], [-0.6, -0.2, -1]);
};
const rag = (p: Pose, t: number, a = 1) => { p.rot('rag', 5 * a * sin(t, 0.1) - 3, 0, 3 * a * sin(t, 0.3)); p.rot('rag2', 10 * a * sin(t, -0.1) - 4, 0, 6 * a * sin(t)); };
// loose stones float a finger's width on the light
const float = (p: Pose, t: number, a = 1) => { p.pos('rockL', 0, 0.035 * a * sin(t, 0.0), 0); p.pos('rockR', 0, 0.035 * a * sin(t, 0.4), 0); p.rot('rockL', 0, 6 * a * sin(t, 0.2), 0); p.rot('rockR', 0, -6 * a * sin(t, 0.6), 0); };

// die: parents first; each stone lets go in its own time and lands where listed (x, resting height, z)
const FALL: [string, number, V3, V3][] = [
  ['hips', 0.3, [0, 0.18, -0.1], [8, 10, -6]], ['spine', 0.26, [0.35, 0.18, 0.45], [40, 30, 20]], ['chest', 0.34, [-0.05, 0.4, -0.15], [-24, 8, 12]],
  ['neck', 0.3, [0.1, 0.4, 0.6], [0, 0, 0]], ['head', 0.2, [0.15, 0.2, 1.05], [-10, 20, 14]], ['jaw', 0.18, [-0.2, 0.08, 1.1], [0, -40, 8]],
  ['nest', 0.06, [0.75, 0.1, 0.75], [20, 50, 25]], ['rockL', 0.02, [0.75, 0.2, -0.7], [70, 40, 90]], ['rockR', 0.1, [-0.7, 0.18, -0.65], [-60, 20, -80]],
  ['clav.L', 0.14, [0.55, 0.3, 0], [0, 0, 0]], ['armU.L', 0.14, [0.95, 0.3, -0.15], [20, 30, -70]], ['armL.L', 0.2, [1.35, 0.24, 0.15], [-60, 0, 30]], ['hand.L', 0.24, [1.3, 0.72, 0.5], [0, 10, 6]],
  ['clav.R', 0.1, [-0.55, 0.3, 0], [0, 0, 0]], ['armU.R', 0.1, [-0.95, 0.3, 0.1], [-20, -20, 75]], ['armL.R', 0.16, [-0.85, 0.3, 0.55], [-70, 50, 10]], ['hand.R', 0.12, [-1.5, 0.1, 0.8], [60, 0, 40]],
  ['legU.L', 0.36, [0.6, 0.2, 0.15], [30, 0, 70]], ['legL.L', 0.4, [0.5, 0.2, 0.45], [-20, 30, 20]], ['foot.L', 0.45, [0.48, 0.14, 0.1], [0, 20, 0]],
  ['legU.R', 0.42, [-0.62, 0.2, -0.1], [-30, 0, -75]], ['legL.R', 0.38, [-0.5, 0.2, 0.3], [30, -20, -10]], ['foot.R', 0.45, [-0.46, 0.14, 0], [0, -14, 0]],
];

export const clips: Clips = {
  walk: clip(1.6, (p, t) => {
    gait(p, t, { stride: 1.5, lift: 0.2, bounce: 0.05, lean: 8, sway: 16, twist: 9, arm: 0, elbow: 0, duty: 0.62, heavy: 1, width: 0.06, crouch: 0.05 });
    p.rot('head', -4, 4 * sin(t, 0.2), 0);
    arms(p, [0, 0.04 * sin(t * 2), -0.3 * sin(t, 0.25)], [0, 0.04 * sin(t * 2), 0.3 * sin(t, 0.25)]); float(p, t * 2, 1.4); rag(p, t * 2, 1.4); p.rot('nest', 3 * sin(t * 2, -0.2), 0, 4 * sin(t, -0.1));
  }, { loop: true, stride: 1.5 }),

  idle: clip(2.6, (p, t) => {
    const b = sin(t), look = kf(t, [0.2, 0], [0.32, 1, 'out'], [0.66, 1], [0.8, 0]);
    p.ik('foot.L', 0.04, 0, 0.05); p.ik('foot.R', -0.04, 0, -0.03); p.pos('hips', 0, -0.03 - 0.015 * b, 0); p.rot('spine', 2 + 1.5 * b, 0, 0); p.rot('chest', 2 - 2 * b, 3 * sin(t, 0.3), 0);
    p.rot('head', -2, 26 * look, -6 * look); p.pos('jaw', 0, -0.015 * look, 0); arms(p, [0, 0.03 * b, 0], [0, 0.03 * sin(t, -0.15), 0]); float(p, t); rag(p, t, 0.5); p.rot('nest', 0, 4 * look, 0);
  }, { loop: true }),

  // the boulder goes up, hangs, and comes down
  attack: clip(1.25, (p, t) => {
    const u = kf(t, [0, 0], [0.36, 1, 'out'], [0.46, 1], [0.55, 0, 'in3']), s = kf(t, [0.46, 0], [0.55, 1, 'in3'], [0.74, 1], [1, 0]), k = kf(t, [0.55, 0], [0.6, 1, 'out'], [0.72, 0]);
    p.ik('foot.L', 0.05, 0.14 * sin(Math.min(1, t / 0.55) / 2), 0.34 * s); p.ik('foot.R', -0.05, 0, -0.14 * s);
    p.pos('hips', 0, 0.05 * u - 0.2 * s + 0.04 * k, 0.2 * s - 0.08 * u); p.rot('hips', -4 * u + 10 * s, -10 * u + 8 * s, 0); p.rot('spine', -10 * u + 17 * s, -14 * u + 12 * s, 0); p.rot('chest', -13 * u + 18 * s, -18 * u + 14 * s, 0); p.rot('head', 16 * u - 30 * s, 20 * u - 8 * s, 0); p.pos('jaw', 0, -0.05 * s, 0);
    const a = on(p, 'chest', FIST); reach(p, 'L', path(t, [0, a], [0.36, [1.05, 2.95, -0.25], 'out'], [0.46, [0.98, 3.02, -0.2]], [0.55, [0.55, 0.62, 1.25], 'in3'], [0.74, [0.56, 0.66, 1.22]], [1, a]), [1, 0, -0.3]);
    const b = on(p, 'chest', PILLAR); reach(p, 'R', [b[0] - 0.14 * u - 0.1 * s, b[1] + 0.2 * u + 0.1 * s, b[2] + 0.35 * u - 0.45 * s], [-0.6, -0.2, -1]);
    float(p, t, 1); p.pos('rockL', 0, 0.12 * k, 0); p.pos('rockR', 0, 0.16 * k, 0); p.pos('nest', 0, 0.14 * k, 0); rag(p, t, 1 + 2 * s);
  }, { hit: 0.55 }),

  die: clip(1.7, (p, t) => {
    const sh = kf(t, [0, 0], [0.06, 1], [0.24, 0]) * Math.sin(t * 120);
    p.rot('chest', -5 * kf(t, [0, 0], [0.1, 1, 'out'], [0.3, 0]), 0, 3 * sh);
    for (const [b, d, T, r] of FALL) {
      const k = kf(t, [d * 0.8, 0], [d * 0.8 + 0.36, 1, 'in']); if (k <= 0) continue;
      const c = fk(p, b).t, hop = 0.12 * Math.sin(Math.PI * kf(t, [d * 0.8 + 0.36, 0], [d * 0.8 + 0.52, 1, 'lin']));
      put(p, b, [c[0] + (T[0] - c[0]) * Math.sqrt(k), c[1] + (T[1] - c[1]) * k + hop, c[2] + (T[2] - c[2]) * Math.sqrt(k)], [r[0] * k, r[1] * k, r[2] * k], 1);
    }
    rag(p, t, 2 * (1 - t));
  }),
};
