// Elder Wyvern: she has been flying for three hundred years and does it with the least effort that still frightens people.
// The model rests at flight height (body 2.5 m up). Wing joints bend across the span: shoulder leads, tips arrive last.
import { clip, kf, lerp, sin, type Clips } from '../lib';
import type { Pose } from '../../view/rig';

const beat = (t: number) => kf(((t % 1) + 1) % 1, [0, 1], [0.38, -1, 'io'], [1, 1, 'io']);                              // +1 wings high, -1 wings low; the downstroke is the quick half
const drag = (t: number) => kf(((t % 1) + 1) % 1, [0, -0.35], [0.18, 1], [0.4, 0], [0.68, -1], [1, -0.35]);              // air resistance: + bends tips up, - lets them hang
/** one wingbeat. amp degrees, base dihedral, reach 0..1 folds the outer wing in on the upstroke */
const flap = (p: Pose, t: number, amp = 34, base = 6, fold = 1) => {
  const f = (k: number) => { const d = drag(t - k); return d > 0 ? d : d; };
  p.both('wing', -5 * f(0) + 2, 5 * Math.max(0, -f(0)) * fold, base + amp * beat(t)); p.both('wingB', 0, 15 * Math.max(0, -f(0.03)) * fold, (f(0.03) > 0 ? 10 : 30) * f(0.03) * amp / 34);
  p.both('wingC', 0, 10 * Math.max(0, -f(0.07)) * fold, (f(0.07) > 0 ? 13 : 22) * f(0.07) * amp / 34); p.both('wingD', 0, 0, (f(0.12) > 0 ? 17 : 14) * f(0.12) * amp / 34);
};
const tail = (p: Pose, t: number, up = 0, side = 5, wave = 5) => { for (let i = 1; i <= 5; i++) p.rot('tail' + i, up * (i < 3 ? 1 : 0.6) + wave * sin(t, 0.1 - i * 0.12), side * sin(t, -i * 0.13), 0); };
const cloth = (p: Pose, t: number, a = 1) => { p.rot('flap.L', 0, 0, 9 * a + 7 * a * sin(t, 0.55)); p.rot('flap.R', 0, 0, -9 * a - 7 * a * sin(t, 0.55)); };
const jaw = (p: Pose, a: number) => p.rot('jaw', a, 0, 0);
const legs = (p: Pose, t: number, x = 0, a = 5) => { p.rot('legU.L', x + a * sin(t, 0.1), 0, 0); p.rot('legU.R', x + a * sin(t, 0.02), 0, 0); p.rot('legL.L', x * 0.4 + a * 1.4 * sin(t, -0.02), 0, 0); p.rot('legL.R', x * 0.4 + a * 1.4 * sin(t, -0.1), 0, 0); p.both('foot', 24 + a * sin(t, -0.1), 0, 0); };
/** lift and settle with the beat while the head stays nailed to the horizon */
const ride = (p: Pose, t: number, h = 0.17) => { const y = kf(((t % 1) + 1) % 1, [0, -1], [0.42, 1, 'io'], [1, -1, 'io']); p.pos('hips', 0, h * y, 0); p.rot('hips', -2.5 * y, 0, 0); p.rot('chest', -2 * drag(t), 0, 0); p.rot('neck', 7 * y + 2 * drag(t), 0, 0); p.rot('neck2', 3 * y, 0, 0); p.rot('head', -7 * y - 1 * drag(t), 0, 0); return y; };

export const clips: Clips = {
  walk: clip(1.25, (p, t) => {
    flap(p, t); ride(p, t); tail(p, t, 0, 6, 5); legs(p, t, 22); cloth(p, t); p.rot('neck', 2, 3 * sin(t, 0.1), 0); p.rot('head', 4, 5 * sin(t), 0); jaw(p, 5 + 4 * sin(t, 0.3)); p.scl('sac', 1 + 0.05 * sin(t, 0.4)); p.rot('hips', 0, 0, 2 * sin(t, 0.25));
  }, { loop: true, stride: 2.9 }),

  // Hover: hangs from her wings, legs loose, looking for something soft
  idle: clip(1.3, (p, t) => {
    flap(p, t, 30, 10, 0.8); ride(p, t, 0.13); p.rot('hips', -20, 0, 0); p.rot('chest', -6, 0, 0); p.rot('neck', 4, 7 * sin(t), 0); p.rot('neck2', 16, 6 * sin(t, -0.05), 0); p.rot('head', 16, 7 * sin(t, -0.1), 4 * sin(t)); p.both('wing', 12, 0, 0);
    tail(p, t, 11, 9, 4); legs(p, t, 6, 7); cloth(p, t, 0.8); jaw(p, 4 + 6 * Math.max(0, sin(t, 0.2))); p.scl('sac', 1 + 0.07 * sin(t));
  }, { loop: true }),

  // Snap: neck coils like a heron's, body drops with the strike, jaws shut on the beat
  attack: clip(0.95, (p, t) => {
    const w = kf(t, [0, 0], [0.32, 1, 'out'], [0.44, 0, 'in3']), h = kf(t, [0.33, 0], [0.45, 1, 'in3'], [0.52, 1.08, 'out'], [0.62, 0.95], [1, 0]), sh = h * Math.sin(t * 95) * kf(t, [0.45, 0], [0.5, 1], [0.66, 0]);
    const a = kf(t, [0, 10], [0.3, 40, 'out'], [0.47, -30, 'in'], [0.72, 34], [1, 10]); p.both('wing', -6 * w + 8 * h, 10 * h, a); p.both('wingB', 0, 12 * w, kf(t, [0, 0], [0.2, -14], [0.4, 16], [0.62, -22], [1, 0])); p.both('wingC', 0, 8 * w, kf(t, [0, 0], [0.24, -12], [0.45, 16], [0.68, -18], [1, 0])); p.both('wingD', 0, 0, kf(t, [0, 0], [0.28, -8], [0.5, 16], [0.72, -14], [1, 0]));
    p.pos('hips', 0, 0.22 * w - 0.62 * h, -0.22 * w + 0.5 * h); p.rot('hips', -12 * w + 17 * h, 0, 0); p.rot('chest', -6 * w + 8 * h, 0, 0); p.rot('neck', -30 * w + 20 * h, sh * 6, 0); p.rot('neck2', -24 * w + 14 * h, sh * 7, 0); p.rot('head', 48 * w - 22 * h, sh * 9, sh * 12); jaw(p, kf(t, [0, 4], [0.32, 40, 'out'], [0.42, 48], [0.455, 2, 'in3'], [0.7, 4], [1, 4]));
    tail(p, t, 14 * w - 12 * h, 4, 3); legs(p, t, 20 - 46 * h, 4); cloth(p, t, 0.6 + 0.8 * h);
  }, { hit: 0.45 }),

  // Acid: the sac fills until the whole neck shakes, then it all goes forward
  spit: clip(1.2, (p, t) => {
    const f = kf(t, [0, 0], [0.5, 1, 'io'], [0.565, 1.06], [0.62, 0, 'in']), h = kf(t, [0.51, 0], [0.6, 1, 'in3'], [0.66, 1.08, 'out'], [0.8, 0.9], [1, 0]), sh = f * Math.sin(t * 150) * 1.5; const a = lerp(0, 1, f);
    p.both('wing', -4 * f, 0, kf(t, [0, 8], [0.18, -22, 'io'], [0.5, 36, 'io'], [0.64, -28, 'in'], [1, 8])); p.both('wingB', 0, 10 * f, kf(t, [0, 0], [0.1, 12], [0.3, -22], [0.56, 14], [0.78, -20], [1, 0])); p.both('wingC', 0, 6 * f, kf(t, [0, 0], [0.14, 12], [0.34, -18], [0.6, 16], [0.82, -14], [1, 0])); p.both('wingD', 0, 0, kf(t, [0, 0], [0.18, 12], [0.38, -14], [0.64, 16], [0.86, -10], [1, 0]));
    p.pos('hips', 0, 0.2 * f - 0.22 * h, -0.2 * f + 0.26 * h); p.rot('hips', -20 * f + 7 * h, 0, sh * 0.4); p.rot('chest', -8 * f + 8 * h, 0, 0); p.rot('neck', -24 * f + 17 * h, 0, sh * 0.6); p.rot('neck2', -20 * f + 18 * h, 0, sh); p.rot('head', 56 * a - 12 * h, sh, sh); jaw(p, 5 * f + 48 * h);
    p.scl('sac', 1 + 0.5 * f + 0.05 * sh - 0.34 * h); p.pos('sac', 0, -0.05 * f, 0.1 * h); tail(p, t, 12 * f - 8 * h, 5, 3); legs(p, t, 10 - 16 * h, 4); cloth(p, t, 0.8);
  }, { hit: 0.6 }),

  // Folds like a tent in a gale, hits belly first, and slides
  die: clip(1.5, (p, t) => {
    const hu = kf(t, [0, 0], [0.09, 1, 'out'], [0.22, 0]), y = kf(t, [0, 0], [0.09, 0.12, 'out'], [0.42, -2.06, 'in'], [0.5, -1.9, 'out'], [0.58, -2.08, 'in'], [1, -2.08]), im = kf(t, [0.38, 0], [0.45, 1, 'out'], [0.7, 0]), dn = kf(t, [0.36, 0], [0.56, 1, 'in']), ro = kf(t, [0.05, 0], [0.36, 1, 'in'], [0.52, 0.35, 'out'], [1, 0.3]), sl = kf(t, [0.4, 0], [0.85, 1, 'out3']);
    p.pos('hips', 0, y, 0.25 * kf(t, [0, 0], [0.42, 1]) + 0.55 * sl); p.rot('hips', -14 * hu + 26 * kf(t, [0.1, 0], [0.38, 1], [0.5, 0]), 14 * sl, -34 * ro); p.rot('chest', -10 * hu - 6 * im, 0, 0);
    p.rot('neck', -26 * hu - 18 * im + 9 * dn, 12 * dn, 0); p.rot('neck2', -20 * hu + 26 * im + 8 * dn, 20 * dn, 0); p.rot('head', -20 * hu - 6 * dn, 18 * dn, 22 * dn); jaw(p, 44 * hu + 24 * im + 14 * dn);
    p.rot('wing.L', 0, 22 * dn, 40 * hu + 58 * kf(t, [0.08, 0], [0.34, 1], [0.54, 0, 'in']) - 3 * dn); p.rot('wingB.L', 0, 10 * dn, -20 * hu - 34 * im + 5 * dn); p.rot('wingC.L', 0, 8 * dn, 26 * im - 4 * dn); p.rot('wingD.L', 0, 0, 24 * im - 4 * dn);
    p.rot('wing.R', 0, 26 * hu - 30 * dn, -30 * hu - 84 * kf(t, [0.08, 0], [0.32, 1], [0.6, 0.18, 'in']) + 8 * dn); p.rot('wingB.R', 0, -30 * dn, 44 * kf(t, [0.08, 0], [0.3, 1], [0.62, 0.3]) + 4 * dn); p.rot('wingC.R', 0, -14 * dn, 30 * kf(t, [0.1, 0], [0.34, 1], [0.66, 0.1])); p.rot('wingD.R', 0, 0, -20 * im);
    for (let i = 1; i <= 5; i++) p.rot('tail' + i, 18 * hu - 14 * kf(t, [0.2, 0], [0.4 + i * 0.03, 1], [0.6 + i * 0.03, 0]) + (i === 1 ? -3 : 0) * dn, 9 * sl, 0); p.both('legU', 30 * hu + 78 * dn, 0, 16 * dn); p.both('legL', 40 * dn, 0, 0); p.both('foot', 30 * dn, 0, 0); p.scl('sac', 1 - 0.55 * dn); p.rot('flap.L', 0, 0, 40 * im + 24 * dn); p.rot('flap.R', 0, 0, -40 * im - 24 * dn);
  }),
};
