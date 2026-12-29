// Gorvana Emberhide: heavy, swaggering, always half a breath from breaking something. Reference clip set.
import { breathe, clip, gait, kf, sin, type Clips } from '../lib';
import type { Pose } from '../../view/rig';

// resting carriage: chest out, axes hung low and wide
const stance = (p: Pose, k = 1) => { p.both('armU', -8 * k, 0, 10 * k); p.both('armL', -34 * k, 0, 0); p.rot('chest', 3 * k, 0, 0); p.both('wingB', 0, 6 * k, 0); };
const wings = (p: Pose, open: number, flap = 0) => { p.both('wing', -10 * open, -46 * open, 30 * open + flap); p.both('wingB', 12 * open, -38 * open, 46 * open + flap * 0.8); };
const tail = (p: Pose, t: number, a = 10, up = 0) => { for (let i = 1; i <= 5; i++) p.rot('tail' + i, up * (i < 3 ? 1 : 0.4), sin(t, -i * 0.11) * a, 0); };
const jaw = (p: Pose, a: number) => p.rot('jaw', a, 0, 0);

const own: Clips = {
  idle: clip(6, (p, t, c) => {
    breathe(p, c, 1.3, 0.3); stance(p); tail(p, c.time * 0.25, 9); wings(p, 0.08 + 0.05 * sin(t));
    p.pos('hips', 0.03 * sin(t), 0, 0); p.rot('hips', 0, 6, -2 * sin(t)); p.rot('spine', 0, -4, 2.5 * sin(t));
    const sn = kf(t, [0.6, 0], [0.64, 1, 'out'], [0.7, 0]); p.rot('head', -7 * sn, kf(t, [0.2, 0], [0.28, 26], [0.45, 26], [0.52, -14], [0.72, -14], [0.8, 0]), 0); jaw(p, 14 * sn); // looks around, snorts
    const roll = kf(t, [0.78, 0], [0.84, 1], [0.92, 0]); p.rot('clav.R', 0, 0, -14 * roll); p.rot('armU.R', 0, 0, -10 * roll); p.rot('head', 0, 0, 10 * roll);
  }, { loop: true }),

  run: clip(0.72, (p, t) => {
    stance(p, 0.7); gait(p, t, { stride: 3.1, lift: 0.3, bounce: 0.05, lean: 20, sway: 7, twist: 14, arm: 34, elbow: 30, duty: 0.38, heavy: 1, width: 0.02 });
    p.both('armU', 12, 0, 16); wings(p, 0.35, 5 * sin(t * 2)); tail(p, t, 14, 12); jaw(p, 5);
  }, { loop: true, stride: 3.1 }),

  attack1: clip(0.8, (p, t) => { // right axe: over the shoulder, down across the body
    const w = kf(t, [0, 0], [0.34, 1, 'out'], [0.46, -1, 'in3'], [0.62, -1.08, 'out'], [1, 0]), hit = kf(t, [0.34, 0], [0.46, 1, 'in3'], [0.7, 1], [1, 0]);
    stance(p); p.ik('foot.L', 0.02, 0, 0.3 * hit); p.ik('foot.R', -0.04, 0, -0.18 * hit); p.pos('hips', 0, -0.05 - 0.1 * hit, 0.16 * hit - 0.08 * Math.max(0, w));
    p.rot('hips', 6 * hit, 18 * -w, 0); p.rot('spine', 10 * hit - 8 * Math.max(0, w), 26 * -w, 0); p.rot('chest', 12 * hit - 10 * Math.max(0, w), 30 * -w, 6 * -w); p.rot('head', -8 * hit, 44 * w, 0);
    p.rot('clav.R', 0, 0, -22 * Math.max(0, w)); p.rot('armU.R', -118 * Math.max(0, w) - 62 * hit, 0, -44 * Math.max(0, w) + 34 * hit); p.rot('armL.R', -62 * Math.max(0, w) + 24 * hit, 0, 0); p.rot('axe.R', -58 * Math.max(0, w) + 62 * hit, 0, 0);
    p.rot('armU.L', 26 * hit, 0, 22 * hit); wings(p, 0.2 + 0.5 * hit); tail(p, t, 6); jaw(p, 20 * hit);
  }, { hit: 0.45 }),

  attack2: clip(0.8, (p, t) => { // left axe: low rising backhand
    const w = kf(t, [0, 0], [0.34, 1, 'out'], [0.46, -1, 'in3'], [0.62, -1.08, 'out'], [1, 0]), b = Math.max(0, w), hit = kf(t, [0.34, 0], [0.46, 1, 'in3'], [0.7, 1], [1, 0]);
    stance(p); p.ik('foot.R', -0.02, 0, 0.3 * hit); p.ik('foot.L', 0.04, 0, -0.18 * hit); p.pos('hips', 0, -0.13 * b - 0.03 * hit, 0.14 * hit);
    p.rot('hips', 8 * b, -20 * w, 0); p.rot('spine', 14 * b - 4 * hit, -26 * w, 0); p.rot('chest', 14 * b - 8 * hit, -30 * w, 8 * w); p.rot('head', -10 * b, 48 * w, 0);
    p.rot('armU.L', 6 * b - 96 * hit, 34 * b, -18 * b + 48 * hit); p.rot('armL.L', -50 * b + 26 * hit, 0, 0); p.rot('axe.L', 34 * b - 30 * hit, 0, 0); p.rot('armU.R', 24 * hit, 0, -24 * hit); wings(p, 0.2 + 0.5 * hit); tail(p, t, 6); jaw(p, 16 * hit);
  }, { hit: 0.45 }),

  // Magma Maul: crouch, launch with a wingbeat, both axes come down together
  leap: clip(1.05, (p, t) => {
    const cr = kf(t, [0, 0], [0.16, 1, 'out'], [0.26, 0, 'in']), air = kf(t, [0.2, 0], [0.42, 1, 'out'], [0.58, 0.85], [0.68, 0, 'in3']), up = kf(t, [0.14, 0], [0.4, 1, 'out'], [0.56, 1], [0.68, 0, 'in3']), sl = kf(t, [0.58, 0], [0.68, 1, 'in3'], [0.86, 1], [1, 0]);
    stance(p); p.pos('hips', 0, 1.15 * air - 0.34 * cr - 0.36 * sl, 0); p.ik('foot.L', 0.05 * sl, 1.05 * air + 0.12 * air, 0.32 * sl - 0.3 * air); p.ik('foot.R', -0.05 * sl, 1.05 * air + 0.3 * air, -0.26 * sl + 0.1 * air); p.rot('foot.L', 40 * air, 0, 0); p.rot('foot.R', 46 * air, 0, 0);
    p.rot('spine', 26 * cr - 20 * up + 34 * sl, 0, 0); p.rot('chest', 18 * cr - 22 * up + 32 * sl, 0, 0); p.rot('head', -20 * cr + 14 * up - 34 * sl, 0, 0);
    p.both('armU', 30 * cr - 168 * up - 74 * sl, 0, 14 * up); p.both('armL', -20 * cr - 46 * up + 26 * sl, 0, 0); p.both('axe', -40 * up + 52 * sl, 0, 0); wings(p, 1.15 * up + 0.5 * sl, -34 * kf(t, [0.16, 0], [0.28, 1], [0.42, 0])); tail(p, t, 4, -10 * up); jaw(p, 26 * Math.max(up, sl));
  }, { hit: 0.68 }),

  // Twin Fang: wind both arms back, hurl the axes from the hips
  throwBoth: clip(0.75, (p, t) => {
    const w = kf(t, [0, 0], [0.3, 1, 'out'], [0.44, -1, 'in3'], [0.7, -1], [1, 0]), b = Math.max(0, w), h = Math.max(0, -w);
    stance(p); p.ik('foot.L', 0, 0, 0.26 * h); p.pos('hips', 0, -0.08 * b - 0.05 * h, 0.12 * h - 0.06 * b); p.rot('spine', -14 * b + 16 * h, 0, 0); p.rot('chest', -20 * b + 18 * h, 0, 0); p.rot('head', 16 * b - 20 * h, 0, 0);
    p.both('armU', -40 * b - 66 * h, 0, 74 * b - 14 * h); p.both('armL', -84 * b + 20 * h, 0, 0); p.both('axe', -50 * b + 20 * h, 0, 0); wings(p, 0.9 * b + 0.3 * h); jaw(p, 18 * h); const s = h > 0.6 ? 0.001 : 1; p.scl('axe.L', s).scl('axe.R', s);
  }, { hit: 0.42, upper: true }),

  // Roar of Cinders: chest fills, then she lets the lane have it
  roar: clip(1.1, (p, t) => {
    const inh = kf(t, [0, 0], [0.26, 1, 'out'], [0.36, 0, 'in']), r = kf(t, [0.3, 0], [0.4, 1, 'back'], [0.8, 1], [1, 0]), sh = r * Math.sin(t * 90) * 1.6;
    stance(p); p.ik('foot.L', 0.1 * r, 0, 0.08 * r); p.ik('foot.R', -0.1 * r, 0, -0.06 * r); p.pos('hips', 0, 0.03 * inh - 0.14 * r, 0); p.rot('spine', -14 * inh + 14 * r, 0, 0); p.rot('chest', -20 * inh + 14 * r + sh, sh, 0); p.rot('neck', 14 * r, 0, 0); p.rot('head', -18 * inh - 6 * r + sh, 0, sh); jaw(p, 42 * r);
    p.both('armU', -14 * inh + 26 * r, 0, 20 * inh + 52 * r); p.both('armL', -30 * inh - 14 * r, 0, 0); wings(p, 0.3 * inh + 1.2 * r, sh * 2); tail(p, t * 3, 14 * r, 16 * r);
  }, { hit: 0.38 }),

  // Tail Sweep: full pirouette, tail whipping flat
  spin: clip(0.8, (p, t) => {
    const a = kf(t, [0, 0], [0.18, -24, 'out'], [0.66, 372, 'io'], [1, 360, 'out']), m = kf(t, [0.14, 0], [0.32, 1], [0.6, 1], [0.86, 0]);
    stance(p); p.rot('root', 0, a, 0); p.pos('hips', 0, -0.2 * m, 0); p.ik('foot.L', 0.1 * m, 0, 0); p.ik('foot.R', -0.1 * m, 0, 0); p.rot('spine', 18 * m, -16 * m, 0); p.rot('chest', 10 * m, -14 * m, 0); p.both('armU', 0, 0, 44 * m);
    p.rot('tail1', 26 * m, -26 * m, 0); p.rot('tail2', 14 * m, -20 * m, 0); p.rot('tail3', -8 * m, -16 * m, 0); p.rot('tail4', -14 * m, -14 * m, 0); wings(p, 0.9 * m);
  }, { hit: 0.4 }),

  // Emberhide / Dragonblood: slam the axes together over her heart
  empower: clip(0.8, (p, t) => {
    const g = kf(t, [0, 0], [0.24, 1, 'out'], [0.36, 0.7, 'in3'], [0.44, 1], [0.7, 0]), f = kf(t, [0.4, 0], [0.54, 1, 'back'], [0.8, 0.7], [1, 0]);
    stance(p); p.rot('chest', 12 * g - 18 * f, 0, 0); p.rot('spine', 8 * g - 10 * f, 0, 0); p.rot('head', 14 * g - 22 * f, 0, 0); p.both('armU', -62 * g - 10 * f, -34 * g, 6 * g + 40 * f); p.both('armL', -88 * g - 20 * f, 0, 0); p.both('axe', -60 * g, 0, 0); wings(p, -0.05 * g + 1.0 * f); jaw(p, 24 * f); p.pos('hips', 0, -0.07 * g + 0.02 * f, 0);
  }, { hit: 0.42, upper: true }),

  // Avatar of the Burning Wyrm: wings wide, braced, breathing a river of fire
  channel: clip(1.2, (p, t, c) => {
    const s = Math.sin(c.time * 38) * 0.9; p.ik('foot.L', 0.12, 0, 0.3); p.ik('foot.R', -0.14, 0, -0.3); p.pos('hips', 0, -0.2, 0.05); p.rot('spine', 16, 0, 0); p.rot('chest', 6 + s, s * 0.6, 0); p.rot('neck', 18, 0, 0); p.rot('head', -14 + s, 9 * sin(t), 0); jaw(p, 46);
    p.both('armU', 34, 0, 46 + 4 * sin(t)); p.both('armL', -30, 0, 0); wings(p, 1.35, 9 * sin(t * 2)); tail(p, t, 8, 18);
  }, { loop: true }),

  hit: clip(0.28, (p, t) => { const k = kf(t, [0, 0], [0.25, 1, 'out'], [1, 0]); p.rot('chest', -14 * k, 9 * k, 0); p.rot('head', -12 * k, -10 * k, 0); p.both('armU', 8 * k, 0, 10 * k); }, { upper: true }),
  stun: clip(1.6, (p, t, c) => { breathe(p, c, 0.6); p.pos('hips', 0, -0.12, 0); p.rot('spine', 20, 8 * sin(t), 0); p.rot('chest', 14, 0, 6 * sin(t)); p.rot('head', 22, 18 * sin(t, 0.2), 14 * sin(t)); p.both('armU', 10, 0, 4); p.both('armL', -12, 0, 0); jaw(p, 12); wings(p, -0.05); }, { loop: true }),
  die: clip(1.5, (p, t) => { // drops to her knees, then goes down like a felled tree
    const kn = kf(t, [0, 0], [0.3, 1, 'in']), f = kf(t, [0.42, 0], [0.74, 1, 'in3'], [0.82, 0.96], [0.9, 1]); p.pos('hips', 0, -0.52 * kn - 0.28 * f, 0.1 * kn + 0.5 * f); p.ik('foot.L', 0, 0.02, -0.36 * kn, 1 - f * 0.4); p.ik('foot.R', 0, 0.02, -0.42 * kn, 1 - f * 0.4); p.rot('foot.L', 60 * kn, 0, 0); p.rot('foot.R', 60 * kn, 0, 0);
    p.rot('hips', 66 * f, 0, 6 * f); p.rot('spine', 18 * kn - 6 * f, 0, 0); p.rot('chest', 14 * kn - 6 * f, 0, 0); p.rot('head', 26 * kn - 30 * f, 30 * f, 0); p.both('armU', 6 * kn - 60 * f, 0, 6 * kn + 40 * f); p.both('armL', -20 * kn, 0, 0); wings(p, 0.5 * f); jaw(p, 20 * kn);
  }),
  victory: clip(2.4, (p, t, c) => { const r = kf(t, [0, 0], [0.18, 1, 'back'], [0.82, 1], [1, 0]); stance(p); p.ik('foot.L', 0.06, 0, 0.1); p.ik('foot.R', -0.06, 0, -0.06); p.rot('chest', -16 * r, 0, 0); p.rot('head', -22 * r, 10 * sin(c.time * 0.8), 0); p.both('armU', -158 * r, 0, 30 * r + 4 * sin(t * 3)); p.both('armL', -14 * r, 0, 0); wings(p, 1.2 * r, 12 * sin(t * 3) * r); jaw(p, 34 * r * (0.6 + 0.4 * Math.abs(sin(t * 2)))); tail(p, t * 2, 16); }, { loop: true }),
  taunt: clip(1.8, (p, t) => { const a = kf(t, [0, 0], [0.16, 1, 'out'], [0.62, 1], [0.8, 0]), b = kf(t, [0.24, 0], [0.32, 1], [0.38, 0], [0.46, 1], [0.54, 0]); stance(p); p.rot('chest', 4 * a, -14 * a, 0); p.rot('head', -10 * a, 10 * a, -8 * a); p.rot('armU.R', -72 * a, 0, -10 * a); p.rot('armL.R', -30 * a - 26 * b, 0, 0); p.rot('axe.R', -46 * a - 20 * b, 0, 0); p.rot('armU.L', 0, 0, 16 * a); jaw(p, 12 * a + 14 * b); wings(p, 0.3 * a); }, { upper: true }),
  spawn: clip(1.0, (p, t) => { const k = 1 - kf(t, [0, 0], [0.5, 1, 'out3'], [1, 1]), f = kf(t, [0.4, 0], [0.62, 1, 'back'], [1, 0]); stance(p); p.pos('hips', 0, -0.5 * k, 0); p.rot('spine', 40 * k - 8 * f, 0, 0); p.rot('chest', 26 * k - 12 * f, 0, 0); p.rot('head', 24 * k - 16 * f, 0, 0); p.both('armU', -20 * k, 0, 40 * f); wings(p, -0.1 * k + 1.1 * f); jaw(p, 26 * f); }),
};
// the game looks clips up by ability id
export const clips: Clips = { ...own, magmamaul: own.leap, twinfang: own.throwBoth, cinderroar: own.roar, tailsweep: own.spin, emberhide: own.empower, dragonblood: own.empower, wyrmfire: own.channel };
