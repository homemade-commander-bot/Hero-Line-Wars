// Spectral kingsguard: parade-ground posture held for four centuries. He does not step, he arrives.
import { clip, kf, sin, type Clips } from '../lib';
import type { Pose } from '../../view/rig';

/** both fists on the greatsword; pitch/yaw/roll aim the blade (bind = level, pointing forward) */
const grip = (p: Pose, w = 1) => p.hold('hand.L', 'sword', -0.56, 0.99, -0.06, w);
const wisps = (p: Pose, t: number, a = 1, back = 0) => { p.rot('legL.L', back + 9 * a * sin(t, 0.1), 0, 4 * a * sin(t)); p.rot('legL.R', back + 9 * a * sin(t, -0.22), 0, 4 * a * sin(t, 0.4)); p.rot('cape1', 5 + back * 0.3 + 3 * a * sin(t, 0.2), 0, 2 * a * sin(t)); p.rot('cape2', 5 + back * 0.4 + 7 * a * sin(t, 0.05), 0, 4 * a * sin(t, -0.1)); p.rot('cape3', 6 + back * 0.5 + 12 * a * sin(t, -0.12), 0, 7 * a * sin(t, -0.2)); p.both('wingH', 0, 4 * a * sin(t, 0.3), 3 * a * sin(t)); };
const guard = (p: Pose, k = 1) => { p.rot('armU.R', -26 * k, 24 * k, 16 * k); p.rot('armL.R', -62 * k, 0, 0); p.rot('sword', 30 * k, 26 * k, 0); };

export const clips: Clips = {
  walk: clip(1.0, (p, t) => { // a glide, blade levelled at whatever is next
    p.pos('hips', 0.012 * sin(t), 0.05 + 0.03 * sin(t * 2), 0); p.rot('hips', 9, 3 * sin(t), 0); p.rot('spine', 4, 0, 0); p.rot('chest', 3 + 1.5 * sin(t * 2, 0.1), -3 * sin(t), 0); p.rot('head', -14 + 1.5 * sin(t * 2), 0, 0); guard(p); p.rot('sword', 3 * sin(t * 2, 0.3), 0, 0); p.rot('legU.L', 14 + 5 * sin(t), 0, 0); p.rot('legU.R', -8 - 5 * sin(t), 0, 0); wisps(p, t, 1, 22); p.rot('legL.R', 12, 0, 0); grip(p);
  }, { loop: true, stride: 1.9 }),
  idle: clip(1.8, (p, t) => { // blade grounded before him, hands on the pommel: on guard until relieved
    const b = sin(t); p.pos('hips', 0, 0.035 * b + 0.02, 0); p.rot('chest', -1.5 * b, 0, 0); p.rot('head', 2 + 1.5 * b, 10 * sin(t, 0.15), 0); p.rot('armU.R', -30 + b, 34, 8); p.rot('armL.R', -44, 0, 0); p.rot('sword', 152, 0, 0).pos('sword', 0.04, 0.06, 0.02); wisps(p, t, 0.8); p.hold('hand.L', 'sword', -0.56, 0.99, -0.16);
  }, { loop: true }),
  // Executioner's cut: high over the right shoulder, straight through the target and the floor
  attack: clip(0.9, (p, t) => {
    const w = kf(t, [0, 0], [0.33, 1, 'out'], [0.45, 0, 'in3']), h = kf(t, [0.33, 0], [0.45, 1, 'in3'], [0.52, 1.07, 'out'], [0.68, 1], [1, 0]), g = 1 - Math.max(w, h * 0.999);
    p.pos('hips', 0, 0.13 * w - 0.2 * h, -0.14 * w + 0.34 * h); p.rot('hips', -5 * w + 13 * h, -10 * w + 9 * h, 0); p.rot('spine', -8 * w + 13 * h, -14 * w + 10 * h, 0); p.rot('chest', -13 * w + 13 * h, -18 * w + 12 * h, 0); p.rot('head', 12 * w - 24 * h, 34 * w - 24 * h, 0); p.rot('clav.R', 0, 0, -12 * w); guard(p, Math.max(0, g));
    p.rot('armU.R', -138 * w - 58 * h, 10 * w + 22 * h, -8 * w); p.rot('armL.R', -58 * w - 12 * h, 0, 0); p.rot('sword', -22 * w + 58 * h, 8 * h, 0); p.rot('legU.L', -30 * h, 0, 0); p.rot('legU.R', 24 * h + 8 * w, 0, 0); wisps(p, t * 1.5, 1, 16 * h); p.both('wingH', 0, 0, 14 * w - 8 * h); grip(p);
  }, { hit: 0.45 }),
  // Relieved: a salute, helm bowed, and the fire goes out from the feet up
  die: clip(1.0, (p, t) => { const s = kf(t, [0, 0], [0.3, 1, 'out']), f = kf(t, [0.4, 0], [1, 1, 'in']); p.pos('hips', 0, 0.06 * s + 0.35 * f, 0); p.rot('spine', 6 * s, 0, 0); p.rot('chest', 6 * s - 12 * f, 0, 0); p.rot('head', 28 * s - 40 * f, 0, 0); p.rot('armU.R', -34 * s, 34 * s, 10 * s); p.rot('armL.R', -88 * s, 0, 0); p.rot('sword', 26 * s, 0, 0); grip(p, s); wisps(p, t * 2, 1.4, 24 * f); p.scl('legU.L', 1 - 0.94 * f).scl('legU.R', 1 - 0.94 * f); p.scl('hips', kf(t, [0.45, 1], [1, 0.04, 'in'])); }),
  // Rises out of the stones behind his own blade
  spawn: clip(0.9, (p, t) => { const r = kf(t, [0, 0], [0.55, 1, 'out3']), k = 1 - r, a = kf(t, [0.4, 0], [0.62, 1, 'back'], [1, 0.0]); p.pos('hips', 0, -1.9 * k, 0); p.rot('hips', 0, -120 * k, 0); p.rot('chest', 24 * k - 9 * a, 0, 0); p.rot('head', 30 * k - 12 * a, 0, 0); p.rot('armU.R', -70 * (1 - a) * r - 104 * a, 30 * r, 6); p.rot('armL.R', -60 * r, 0, 0); p.rot('sword', 62 * (1 - a) * r + 74 * a, 0, 0); grip(p, r); wisps(p, t * 2, 1.2, -26 * k); p.both('wingH', 0, 0, -44 * k + 14 * a); }),
};
