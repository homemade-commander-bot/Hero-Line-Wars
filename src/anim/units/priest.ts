// Grave Priest: glides like a man late for a funeral. The staff walks, the coffin mutters, the robe does the rest.
import { clip, gait, kf, sin, type Clips } from '../lib';
import type { Pose } from '../../view/rig';
import { aim, on, path, put, reach, type V3 } from './ogre';

const D = Math.PI / 180;
/** stand the staff on `foot` leaning x (toward +z) / z (toward -x) degrees; the right hand takes it `grip` metres up, the lantern always hangs plumb */
const staff = (p: Pose, foot: V3, x: number, z: number, grip: number, swing = 0, sideways = 0, w = 1) => {
  const d: V3 = [-Math.sin(z * D), Math.cos(z * D) * Math.cos(x * D), Math.cos(z * D) * Math.sin(x * D)], at = (k: number): V3 => [foot[0] + d[0] * k, foot[1] + d[1] * k, foot[2] + d[2] * k], g = at(grip);
  reach(p, 'R', [g[0] + 0.06, g[1] + 0.06, g[2] - 0.05], [-0.8, -0.5, -0.4], w); aim(p, 'hand.R', x, 0, z, w); put(p, 'staff', at(0.7), [x, 0, z], w); aim(p, 'lamp', swing, 0, sideways, w);
};
const hang = (p: Pose, t: number, n: number, a: number, base = 9) => { // stole and lappets fall plumb whatever the spine is doing
  for (const [s, k] of [['L', 0], ['R', 0.13]] as const) { aim(p, 'stole.' + s, base + a * sin(t * n, k), 0, 0); p.rot('stoleB.' + s, 0.8 * a * sin(t * n, k - 0.12), 0, 0); p.rot('stoleC.' + s, 1.3 * a * sin(t * n, k - 0.24) - 4, 0, 0); p.rot('lap.' + s, -10 + 1.4 * a * sin(t * n, k + 0.3), 0, 0); }
};
const hunch = (p: Pose, k = 1) => { p.rot('spine', 16 * k, 0, 0); p.rot('chest', 18 * k, 0, 0); p.rot('neck', 8 * k, 0, 0); p.rot('head', -49 * k, 0, 0); };
const flicker = (p: Pose, t: number, a = 1) => p.scl('flame', a * (1 + 0.1 * sin(t * 5) + 0.06 * sin(t * 9, 0.3)));

export const clips: Clips = {
  walk: clip(0.94, (p, t) => {
    gait(p, t, { stride: 1.15, lift: 0.1, bounce: 0.012, lean: 0, sway: 6, twist: 8, arm: 0, elbow: 0, duty: 0.55, width: 0.02 }); hunch(p); p.rot('head', 0, 5 * sin(t, 0.1), 3 * sin(t, -0.1)); p.rot('jaw', 6 + 6 * sin(t * 2), 0, 0);
    p.rot('mitre', 3 * sin(t * 2, 0.1), 0, 5 * sin(t, -0.18)); p.rot('coffin', 3 * sin(t * 2, 0.2), 0, 5 * sin(t, -0.2) + 1.5 * sin(t * 4)); p.rot('robeB', 14 + 5 * sin(t * 2), 6 * sin(t), 0); p.rot('robeB2', 12 + 7 * sin(t * 2, -0.15), 8 * sin(t, -0.1), 0);
    const u = (t + 0.08) % 1, dn = kf(u, [0, 0], [0.56, 1, 'lin'], [0.72, 0.6], [1, 0]), up = kf(u, [0.54, 0], [0.76, 1, 'out'], [1, 0, 'in']); staff(p, [-0.56, 0.03 + 0.16 * up, 0.74 - 0.52 * dn], -14 + 26 * dn, 5, 1.02 - 0.1 * up, 13 * sin(t, 0.32), 6 * sin(t, 0.1));
    const h = on(p, 'chest', [0.4, 0.98 + 0.03 * sin(t * 2, 0.2), 0.44]); reach(p, 'L', h, [0.8, -0.5, -0.4]); aim(p, 'hand.L', -58 + 8 * sin(t * 2, 0.1), -8, 10 + 5 * sin(t)); hang(p, t, 2, 5); flicker(p, t);
  }, { loop: true, stride: 1.98 }),

  // swings the lantern like a censer; the grave-light leaves it at the top of the arc
  attack: clip(0.9, (p, t) => {
    const b = kf(t, [0, 0], [0.28, 1, 'out'], [0.44, 0, 'in']), h = kf(t, [0.3, 0], [0.45, 1, 'in3'], [0.6, 0.9], [1, 0]);
    p.ik('foot.L', 0, 0, 0.04 + 0.2 * h); p.ik('foot.R', 0, 0, -0.04 - 0.1 * h); p.pos('hips', 0, -0.03 * b - 0.05 * h, 0.12 * h - 0.05 * b); hunch(p, 1 - 0.5 * b); p.rot('hips', 0, -14 * b + 10 * h, 0); p.rot('spine', 6 * h, -14 * b + 12 * h, 0); p.rot('chest', 8 * h, -12 * b + 12 * h, 0); p.rot('head', -6 * h, 36 * b - 30 * h, 0); p.rot('jaw', 8 + 26 * h, 0, 0);
    p.rot('mitre', -8 * b + 12 * h, 0, 0); p.rot('coffin', 8 * b - 14 * h, 0, 0); p.rot('robeB', 10 + 14 * h, 0, 0); p.rot('robeB2', 8 + 16 * h, 0, 0);
    staff(p, path(t, [0, [-0.56, 0.03, 0.42]], [0.28, [-0.62, 0.16, 0.5], 'out'], [0.45, [-0.44, 0.3, 0.42], 'in3'], [0.62, [-0.44, 0.26, 0.42]], [1, [-0.56, 0.03, 0.42]]), kf(t, [0, 0], [0.28, -24, 'out'], [0.45, 36, 'in3'], [0.56, 30], [1, 0]), kf(t, [0, 5], [0.28, 14], [0.45, 2], [1, 5]), 0.98, kf(t, [0, 0], [0.28, 26, 'out'], [0.38, 30], [0.5, -64, 'out'], [0.7, 22], [0.86, -10], [1, 0]), 0);
    reach(p, 'L', path(t, [0, [0.46, 0.98, 0.5]], [0.28, [0.4, 1.0, 0.22], 'out'], [0.45, [0.3, 1.22, 0.78], 'in3'], [0.62, [0.32, 1.2, 0.74]], [1, [0.46, 0.98, 0.5]]), [0.8, -0.6, -0.3]); aim(p, 'hand.L', kf(t, [0, -58], [0.28, -20], [0.45, -112, 'in3'], [0.62, -104], [1, -58]), -8, 10); hang(p, t, 1, 4 + 10 * h, 9 - 16 * h); flicker(p, t, 1 - 0.3 * b + 0.55 * kf(t, [0.38, 0], [0.45, 1, 'in'], [0.7, 0]));
  }, { hit: 0.45 }),

  // the sermon: straightens for the first time in a century and lifts the light over the horde
  heal: clip(1.3, (p, t) => {
    const g = kf(t, [0, 0], [0.22, 1, 'out'], [0.4, 0, 'in']), u = kf(t, [0.2, 0], [0.5, 1, 'back'], [0.74, 1], [1, 0]), fl = kf(t, [0.34, 0], [0.5, 1, 'in'], [0.6, 0.75], [0.74, 0.8], [0.92, 0]), sh = u * sin(t * 12) * 0.6;
    p.ik('foot.L', 0.03, 0, 0.06); p.ik('foot.R', -0.03, 0, -0.04); p.pos('hips', 0, -0.09 * g + 0.06 * u, -0.02 * u); hunch(p, 1 + 0.25 * g - 1.15 * u); p.rot('chest', -8 * u, 0, sh); p.rot('head', 10 * g - 12 * u, 0, 4 * sin(t * 2) * u); p.rot('jaw', 6 + 30 * u + 4 * sin(t * 7) * u, 0, 0); p.rot('mitre', 6 * g - 10 * u, 0, sh); p.rot('coffin', 6 * g, 0, 5 * u * sin(t * 9)); p.rot('robeB', 10 + 8 * u, 0, 0); p.rot('robeB2', 10 + 8 * u, 0, 0);
    staff(p, path(t, [0, [-0.56, 0.03, 0.42]], [0.22, [-0.5, 0.03, 0.44]], [0.5, [-0.36, 0.78, 0.3], 'back'], [0.74, [-0.36, 0.78, 0.3]], [1, [-0.56, 0.03, 0.42]]), 6 * g + 6 * u, 5 - 9 * u, 0.98 - 0.1 * u, 14 * u * sin(t * 3) + 8 * g, 8 * u * sin(t * 2.5));
    reach(p, 'L', path(t, [0, [0.46, 0.98, 0.5]], [0.22, [0.26, 0.9, 0.5]], [0.5, [0.66, 1.62, 0.38], 'back'], [0.74, [0.68, 1.64, 0.36]], [1, [0.46, 0.98, 0.5]]), [0.9, -0.5, -0.2]); aim(p, 'hand.L', kf(t, [0, -58], [0.22, -40], [0.5, -172, 'out'], [0.74, -168], [1, -58]), 0, 10 - 26 * u + 3 * sh); hang(p, t, 2, 4 + 4 * u, 9 + 3 * u); flicker(p, t, 1 - 0.35 * g + 0.95 * fl);
  }, { hit: 0.5 }),

  // something in the coffin knocks; he pretends it did not
  idle: clip(2.4, (p, t) => {
    const b = sin(t), k = kf(t, [0.34, 0], [0.37, 1], [0.44, 0.2], [0.47, 1], [0.56, 0]), look = kf(t, [0.4, 0], [0.5, 1, 'out'], [0.66, 1], [0.78, 0]), sg = kf(t, [0.6, 0], [0.66, 1, 'out'], [0.76, 0]);
    p.ik('foot.L', 0.02, 0, 0.05); p.ik('foot.R', -0.02, 0, -0.04); p.pos('hips', 0.012 * sin(t, 0.1), -0.03 - 0.012 * b, 0); p.rot('hips', 0, 4, 1.5 * sin(t)); hunch(p, 1 + 0.05 * b); p.rot('spine', 0, 8 * look, 0); p.rot('chest', -6 * sg, 6 * look + 3 * k, -3 * look); p.rot('head', 6 * look, 46 * look - 5 * sin(t, 0.2) * (1 - look), -8 * look); p.rot('jaw', 5 + 5 * sin(t * 3) * (1 - look) + 10 * sg, 0, 0);
    p.rot('mitre', 2 * b, 0, 3 * sin(t, -0.1) - 5 * look); p.rot('coffin', 7 * k * sin(t * 13) - 10 * sg, 0, 9 * k * sin(t * 11)); p.pos('coffin', 0, 0.02 * k, 0); p.both('clav', 0, 0, 8 * sg); p.rot('robeB', 8 + 2 * b, 0, 0); p.rot('robeB2', 8 + 2 * b, 0, 0);
    staff(p, [-0.56, 0.03, 0.4], 0.5 * b, 5, 0.98 - 0.02 * b, 6 * sin(t, 0.2) + 8 * k, 4 * sin(t)); reach(p, 'L', [0.44, 0.97 + 0.03 * sin(t, 0.2), 0.48], [0.8, -0.5, -0.4]); aim(p, 'hand.L', -56 + 6 * sin(t * 2), -8, 10 + 6 * sin(t, 0.2)); hang(p, t, 1, 2.5); flicker(p, t);
  }, { loop: true }),

  // whatever was wearing the robe leaves; hat, skull and coffin find the floor on their own
  die: clip(1.4, (p, t) => {
    const j = kf(t, [0, 0], [0.1, 1, 'out'], [0.24, 0]), c = kf(t, [0.12, 0], [0.5, 1, 'in']), s = kf(t, [0.44, 0], [0.62, 1, 'out']), bo = kf(t, [0.5, 0], [0.58, 1, 'out'], [0.67, 0, 'in'], [0.72, 0.3, 'out'], [0.78, 0, 'in']);
    p.pos('hips', 0, 0.07 * j - 0.62 * c, 0.02 * c); p.rot('hips', 6 * c, 14 * c, 0); hunch(p, 1 - 1.4 * j + 0.6 * c); p.scl('spine', 1 - 0.3 * c); p.rot('spine', 22 * c, 0, 8 * c); p.rot('chest', 14 * c, 0, 0); p.both('clav', 0, 0, -20 * c);
    p.rot('legU.L', -76 * c, 26 * c, 22 * c); p.rot('legU.R', -70 * c, -34 * c, -26 * c); p.rot('legL.L', -8 * c - 10 * s, 0, 0); p.rot('legL.R', -14 * c - 6 * s, 0, 0); p.rot('robeB', 74 * c + 6 * s, 0, 0); p.rot('robeB2', 10 * s, 0, 0);
    p.rot('armU.L', -40 * j - 16 * c, 0, 50 * j + 16 * c); p.rot('armL.L', -40 * j - 14 * c, 0, 0); p.rot('hand.L', -30 * c, 0, 0); for (const q of ['stole', 'stoleB', 'stoleC']) p.both(q, (q === 'stole' ? -34 : -16) * c, 0, 6 * c);
    const f = kf(t, [0.06, 0], [0.6, 1, 'in']), lean = 78 * f - 5 * kf(t, [0.6, 0], [0.67, 1, 'out'], [0.74, 0, 'in']); if (t < 0.12) staff(p, [-0.56, 0.03, 0.42], 0, 5, 0.98); else { p.rot('armU.R', -20 * (1 - c) - 10 * c, 0, -30 * (1 - c) - 14 * c); p.rot('armL.R', -30, 0, 0); } if (t >= 0.12) put(p, 'staff', [-0.56 - 0.72 * Math.sin((5 + lean) * D), 0.05 + 0.7 * Math.cos((5 + lean) * D), 0.42], [0, 0, 5 + lean]);
    aim(p, 'lamp', 20 * sin(t * 2) * (1 - f), 0, 74 * f); flicker(p, t, 1 + 0.5 * j - 0.99 * kf(t, [0.1, 0], [0.56, 1, 'in']));
    const F = 1 / (1 - 0.3 * c); p.scl('head', F); p.scl('coffin', F); const k = kf(t, [0.16, 0], [0.54, 1, 'in']), hd = on(p, 'neck', [0, 1.4, 0.12]); if (k > 0) put(p, 'head', path(k, [0, hd], [0.4, [0.02, 1.2, 0.3]], [1, [0.06, 0.33, 0.52], 'in']).map((v, i) => v + (i === 1 ? 0.1 * bo : 0)) as V3, [22 * k + 6 * bo, 18 * k, 14 * k + 10 * s]); p.rot('jaw', 20 * j + 26 * k, 0, 0); p.rot('mitre', 5 * bo, 0, 12 * s); p.both('lap', -30 * k, 0, 0);
    const q = kf(t, [0.14, 0], [0.62, 1, 'in']), cb = kf(t, [0.62, 0], [0.7, 1, 'out'], [0.78, 0, 'in']); if (q > 0) put(p, 'coffin', path(q, [0, on(p, 'chest', [0, 1.12, -0.2])], [0.5, [-0.05, 1.0, -0.42]], [1, [-0.16, 0.5, -0.86], 'in']).map((v, i) => v + (i === 1 ? 0.06 * cb : 0)) as V3, [34 - 118 * q + 8 * cb, 20 * q, 6 * q]);
  }),
};
