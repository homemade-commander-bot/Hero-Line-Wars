// Tide rat: there are two hundred of these at once, so the scamper has to read at the size of a thumbnail.
import { clip, kf, sin, type Clips } from '../lib';
import type { Pose } from '../../view/rig';

const paw = (p: Pose, b: string, u: number, half = 0.13, lift = 0.07) => { u = ((u % 1) + 1) % 1; const k = (u - 0.4) / 0.6; if (k < 0) p.pos(b, 0, 0, half * (1 - 5 * u)); else p.pos(b, 0, Math.sin(k * Math.PI) * lift, half * (2 * k * k * (3 - 2 * k) - 1)).rot(b, 50 * Math.sin(k * Math.PI), 0, 0); };
const all = (p: Pose, x: number, y: number, z: number, r = 0) => { for (const b of ['pawF.L', 'pawF.R', 'pawB.L', 'pawB.R']) p.pos(b, x, y, z).rot(b, r, 0, 0); };

export const clips: Clips = {
  walk: clip(0.44, (p, t) => { // a bounding scramble: front pair, back pair, nose down
    const g = (t * 2) % 1, b = sin(g); paw(p, 'pawF.L', g); paw(p, 'pawF.R', g - 0.14); paw(p, 'pawB.L', g - 0.5); paw(p, 'pawB.R', g - 0.62);
    p.pos('hips', 0, 0.022 + 0.03 * sin(g, 0.2), 0); p.rot('hips', 13 * b, 5 * sin(t), 5 * sin(t, 0.2)); p.rot('head', -9 * b + 4, 10 * sin(t, 0.1), 0); p.rot('tail1', 16 - 16 * sin(g, -0.1), 20 * sin(t), 0); p.rot('tail2', -14 * sin(g, -0.3), 26 * sin(t, -0.2), 0);
  }, { loop: true, stride: 1.3 }),
  attack: clip(0.36, (p, t) => { const h = kf(t, [0, 0], [0.25, -0.4, 'out'], [0.45, 1, 'in3'], [1, 0]), y = 0.1 * kf(t, [0.2, 0], [0.42, 1, 'out'], [0.65, 0, 'in']); p.pos('hips', 0, y, 0.16 * h).rot('hips', -16 * h, 0, 0); all(p, 0, y * 0.9, 0.14 * h, 30 * h); p.rot('head', 22 * h, 0, 0); p.rot('tail1', -24 * h, 0, 0); }, { hit: 0.45 }),
  idle: clip(0.8, (p, t) => { p.pos('hips', 0, 0.004 * sin(t * 2), 0); p.rot('head', -6 + 4 * sin(t * 5), 14 * sin(t), 0); p.rot('tail1', 0, 16 * sin(t), 0); p.rot('tail2', 0, 16 * sin(t, -0.2), 0); }, { loop: true }),
  die: clip(0.4, (p, t) => { const f = kf(t, [0, 0], [0.6, 1, 'in']), j = kf(t, [0, 0], [0.3, 1, 'out'], [0.6, 0, 'in']); p.pos('hips', 0, 0.16 * j - 0.02 * f, 0).rot('hips', 0, 0, 178 * f); for (const [b, k] of [['pawF.L', 1], ['pawF.R', -1], ['pawB.L', 1], ['pawB.R', -1]] as const) p.pos(b, -0.14 * k * f, 0.18 * f + 0.16 * j * (1 - f), 0).rot(b, -40 * f, 0, 180 * f); p.rot('head', -20 * f, 0, 0); }),
};
