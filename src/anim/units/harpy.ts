// Harpy Skyrender: never lands if she can help it. Every wingbeat costs her something, and she means somebody else to pay.
import { clip, kf, sin, type Clips } from '../lib';
import type { Pose } from '../../view/rig';

const wrap = (u: number) => ((u % 1) + 1) % 1;
const up = (u: number) => kf(wrap(u), [0, 1], [0.4, -1, 'io'], [1, 1, 'io']);                 // +1 wings high, -1 low; the downstroke is the short, angry part
const tuck = (u: number) => { const w = wrap(u); return w < 0.4 ? 0 : Math.sin((w - 0.4) / 0.6 * Math.PI); };   // wrists fold on the way back up
/** one wingbeat: a = amplitude, lift = resting dihedral, pitch = whatever tilt of the body the wings must cancel */
const beat = (p: Pose, u: number, a: number, lift: number, pitch: number, skew = 0) => {
  const f = tuck(u) * Math.min(1, a * 1.1); for (const [s, k] of [['L', 1], ['R', -1]] as const) { const v = u + skew * k; p.rot('wing.' + s, -pitch + 14 * a * up(v + 0.22), k * 16 * f, k * (lift + 40 * a * up(v))); p.rot('wingB.' + s, 0, k * -24 * f, k * (22 * a * up(v - 0.08) - 14 * f)); p.rot('wingC.' + s, 0, k * 42 * f, k * (32 * a * up(v - 0.16) + 4)); }
};
const legs = (p: Pose, u: number, x: number, knee: number, grip: number) => { p.rot('legU.L', x + 5 * sin(u, 0.1), 0, 5); p.rot('legU.R', x + 9 + 5 * sin(u, 0.35), 0, -5); p.rot('legL.L', knee + 6 * sin(u, 0), 0, 0); p.rot('legL.R', knee + 8 + 6 * sin(u, 0.25), 0, 0); p.both('foot', 28, 0, 0); p.both('toes', grip, 0, 0); p.rot('charm.L', -x - knee + 16 * sin(u, 0.3), 0, 12 * sin(u)); p.rot('charm.R', -x - knee + 18 * sin(u, 0.6), 0, -12 * sin(u, 0.2)); };
/** rag tail: streams level behind her while the body tips by `pitch` */
const rag = (p: Pose, u: number, a: number, pitch: number, droop = 6) => { p.rot('sash1', -pitch - droop + a * 0.6 * sin(u), a * 0.5 * sin(u, 0.2), 0); p.rot('sash2', -droop * 0.4 + a * sin(u, -0.2), a * 0.7 * sin(u, 0), 5 * sin(u, 0.1)); p.rot('sash3', -droop * 0.4 + a * 1.5 * sin(u, -0.42), a * sin(u, -0.2), 0); };
const HIGH = 1.12;

export const clips: Clips = {
  walk: clip(0.84, (p, t) => {
    const b = up(t + 0.1), hd = kf(t, [0, 0], [0.12, 1, 'out'], [0.44, 1], [0.56, -1, 'out'], [0.88, -1], [1, 0]);
    p.pos('hips', 0.04 * sin(t), HIGH - 0.13 * b, 0.05 * b); p.rot('hips', 40 - 5 * b, 0, 5 * sin(t, 0.05)); p.rot('spine', -6 + 4 * b, 0, 0); p.rot('chest', -10 + 5 * b, 0, -3 * sin(t, 0.05)); p.rot('neck', -10, 6 * hd, 0); p.rot('head', -16 - 4 * b, 13 * hd, 9 * hd); p.rot('jaw', 9 + 5 * sin(t, 0.4), 0, 0);
    beat(p, t, 1, 10, 25); legs(p, t, -14, 22, 26); p.rot('tail1', -48 + 11 * b, 0, 6 * sin(t, 0.1)); rag(p, t, 13, 40); p.rot('crest1', -5 + 8 * b, 0, 0); p.rot('crest2', 10 * up(t - 0.1), 0, 0);
  }, { loop: true, stride: 2.42 }),

  // folds, drops like a dropped knife, and arrives feet first
  attack: clip(1.0, (p, t) => {
    const g = kf(t, [0, 0], [0.24, 1, 'out'], [0.4, 0, 'in']), h = kf(t, [0.28, 0], [0.45, 1, 'in3'], [0.56, 0.8], [0.84, 0]), rk = kf(t, [0.42, 0], [0.5, 1, 'out'], [0.7, 0]), pt = 40 - 34 * g - 66 * h, open = kf(t, [0.2, 0], [0.38, 1], [0.45, 1], [0.5, 0, 'in']), rec = kf(t, [0.52, 0], [0.62, 1], [0.92, 0]);
    p.pos('hips', 0, HIGH + 0.36 * g - 0.62 * h, -0.2 * g + 0.95 * h); p.rot('hips', pt, 0, 9 * rk); p.rot('spine', -4 - 6 * g + 22 * h, 0, 0); p.rot('chest', -10 - 6 * g + 20 * h, 0, 0); p.rot('neck', 4 * h, 0, 0); p.rot('head', -16 - 10 * g + 24 * h, 0, 10 * rk); p.rot('jaw', 8 + 26 * Math.max(g * 0.4, h), 0, 0);
    const w = kf(t, [0, 0], [0.24, 1, 'out'], [0.36, 1], [0.48, 0.55, 'out'], [0.62, -0.7, 'in'], [0.8, 0.5], [1, 0.45]), sw = kf(t, [0.24, 0], [0.38, 1], [0.48, 0, 'out']);
    p.both('wing', -25 + 24 * h - 10 * g, 26 * sw, 10 + 46 * w); p.both('wingB', 0, -30 * sw, 24 * w - 6 * sw); p.both('wingC', 0, 58 * sw, 34 * w);
    p.rot('legU.L', -14 - 54 * g * 0.5 - 62 * h, 0, 5 + 5 * h); p.rot('legU.R', -5 - 30 * g - 48 * h - 34 * rk, 0, -5 - 5 * h); p.both('legL', 22 + 34 * g - 34 * h, 0, 0); p.both('foot', 28 - 64 * h, 0, 0); p.both('toes', 26 - 62 * open + 34 * rk, 0, 0); p.both('charm', -30 * h, 0, 20 * rk);
    p.rot('tail1', -48 + 40 * g + 74 * h, 0, 0); rag(p, t * 2, 13, pt, 6 + 20 * h); p.rot('crest1', -20 * g + 12 * h - 14 * rec, 0, 0); p.rot('crest2', -16 * g + 10 * h, 0, 0);
  }, { hit: 0.45 }),

  idle: clip(1.7, (p, t) => { // hangs on the air, picking who is first
    const u = t * 2, b = up(u + 0.1), hd = kf(t, [0, 0], [0.06, 1, 'out'], [0.34, 1], [0.4, -1, 'out'], [0.66, -1], [0.7, -0.2, 'out'], [0.94, -0.2], [1, 0]);
    p.pos('hips', 0.07 * sin(t), HIGH + 0.03 - 0.1 * b, 0.02 * sin(t, 0.25)); p.rot('hips', 13 - 4 * b, 4 * sin(t), 4 * sin(t, 0.1)); p.rot('spine', 2 + 3 * b, 0, 0); p.rot('chest', 2 + 4 * b, 0, -2 * sin(t)); p.rot('neck', 0, 10 * hd, 0); p.rot('head', -6 - 3 * b, 20 * hd, 15 * hd); p.rot('jaw', 6 + 10 * Math.max(0, sin(t * 3)), 0, 0);
    beat(p, u, 0.86, 14, 6); legs(p, t, -16, 18, 4 + 26 * Math.max(0, sin(t * 2, 0.1))); p.rot('tail1', 16 + 8 * b, 0, 7 * sin(t)); rag(p, t, 9, 13, 44); p.rot('crest1', 6 * b, 0, 0); p.rot('crest2', 6 * up(u - 0.1), 0, 0);
  }, { loop: true }),

  // loses the air all at once
  die: clip(1.35, (p, t) => {
    const j = kf(t, [0, 0], [0.1, 1, 'out'], [0.3, 0.2], [0.6, 0]), f = kf(t, [0.08, 0], [0.62, 1, 'in']), l = kf(t, [0.56, 0], [0.66, 1, 'out']), bo = kf(t, [0.62, 0], [0.7, 1, 'out'], [0.78, 0, 'in']), air = f * (1 - l), fl = Math.sin(t * 58) * air;
    p.rot('root', 0, 520 * kf(t, [0.06, 0], [0.62, 0.94, 'in'], [0.76, 1, 'out']), 0); p.pos('hips', 0, HIGH + 0.16 * j - 1.86 * f + 0.14 * bo, 0); p.rot('hips', 40 - 50 * j + 46 * f - 8 * bo, 0, 34 * air + 5 * l); p.rot('spine', -14 * j + 6 * l, 0, 0); p.rot('chest', -14 * j - 4 * l, 0, -8 * air); p.rot('neck', -12 * j - 8 * l, 14 * l, 0); p.rot('head', -30 * j - 22 * l + 14 * bo, 34 * l, 20 * l); p.rot('jaw', 34 * j + 16 * l, 0, 0);
    p.rot('wing.L', -26 * (1 - f) - 74 * f, 24 * air, 40 * j + 58 * air + 5 * fl - 9 * l + 12 * bo); p.rot('wingB.L', 0, -26 * air, 26 * air + 7 * l); p.rot('wingC.L', 0, 40 * air + 8 * l, 34 * air + 8 * fl + 5 * l); p.rot('wing.R', -26 * (1 - f) - 74 * f, -34 * air - 14 * l, -40 * j - 74 * air + 5 * fl + 7 * l - 12 * bo); p.rot('wingB.R', 0, 40 * air + 44 * l, -30 * air - 16 * l); p.rot('wingC.R', 0, -60 * air - 74 * l, -30 * air + 8 * fl + 12 * l);
    p.rot('legU.L', -40 * j + 16 * air + 4 * l, 0, 12 * f); p.rot('legU.R', -60 * j - 20 * air + 9 * l, 0, -18 * f); p.both('legL', 20 + 34 * j - 14 * l, 0, 0); p.both('foot', 28 * f, 0, 0); p.both('toes', -34 * j + 40 * f, 0, 0); p.rot('tail1', -48 + 30 * air - 34 * l, 0, 10 * l); rag(p, t * 3, 14 * (1 - l), 40 + 46 * f, 6 - 50 * air); p.rot('crest1', 30 * j - 20 * air, 0, 0);
  }),
};
