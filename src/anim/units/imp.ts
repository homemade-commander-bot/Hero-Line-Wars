// Imp Saboteur: finds the whole business hilarious, right up to the moment he looks at the fuse.
import { clip, gait, kf, sin, wob, type Clips } from '../lib';
import type { Pose } from '../../view/rig';

const wings = (p: Pose, open: number, flap: number) => p.both('wing', 0, -18 * open, 20 * open + flap);
const tail = (p: Pose, up: number, sway: number, ph: number) => { for (let i = 1; i <= 3; i++) p.rot('tail' + i, -up * (i === 1 ? 1 : 0.6), sway * sin(ph, -i * 0.15), 0); };
/** the lit end: gutters all the time, `len` shortens the fuse */
const fuse = (p: Pose, time: number, len = 1) => p.scl('fuse', len * (1 + 0.16 * wob(time * 9)));
/** hands to a model-space point, both sides mirrored */
const hands = (p: Pose, x: number, y: number, z: number, w = 1) => { for (const s of ['L', 'R']) { const r = p.m.bones[p.m.bi['hand.' + s]].pos, k = s === 'L' ? 1 : -1; p.ik('hand.' + s, x * k - r[0], y - r[1], z - r[2], w); } };

export const clips: Clips = {
  // skip-hop-skip, elbows out, shoulders shaking with laughter, keg slapping his back
  walk: clip(1.26, (p, t, c) => {
    const g = (t * 3) % 1, b = sin(g * 2, 0.1), ha = Math.sin(c.time * 62) * kf(t, [0, 0.35], [0.3, 1], [0.7, 1], [1, 0.35]), look = kf(t, [0, 0], [0.2, 16], [0.45, -18], [0.7, 14], [1, 0]);
    gait(p, g, { stride: 1.16, lift: 0.13, bounce: 0.05, lean: 26, sway: 14, twist: 12, arm: 34, elbow: 62, duty: 0.32, crouch: 0.015, width: 0.03 });
    p.both('armU', -14, 0, 34 + 10 * b); p.rot('chest', 1.6 * ha, 0, 0); p.rot('head', -6 + 4 * b + 1.8 * ha, look, 10 * sin(g) + look * 0.4); p.rot('jaw', 5 + 3 * ha, 0, 0); p.scl('spine', 1); p.both('ear', 0, 8, 6 - 14 * sin(g * 2, 0.6));
    p.rot('keg', -9 - 6 * sin(g * 2, 0.35), 5 * sin(g), 7 * sin(g, 0.1)); p.pos('keg', 0, 0.022 * sin(g * 2, 0.62), 0); wings(p, 1.1, 30 * sin(g * 4)); tail(p, 14, 26, g); p.rot('loin', -14 - 14 * b, 0, 8 * sin(g)); fuse(p, c.time);
  }, { loop: true, stride: 3.48 }),

  // rears back, then a two-horned headbutt with the whole keg behind it
  attack: clip(0.7, (p, t, c) => {
    const w = kf(t, [0, 0], [0.32, 1, 'out'], [0.42, 0, 'in3']), h = kf(t, [0.32, 0], [0.42, 1, 'in3'], [0.5, 1.1, 'out'], [0.62, 0.9], [0.86, 0]), hop = kf(t, [0.26, 0], [0.36, 1, 'out'], [0.42, 0, 'in']), rec = kf(t, [0.6, 0], [0.74, 1, 'out'], [0.9, 0, 'in']);
    p.pos('hips', 0, -0.05 * w - 0.05 * h + 0.07 * hop + 0.05 * rec, -0.1 * w + 0.24 * h); p.ik('foot.L', 0.02, 0.05 * hop + 0.03 * rec, -0.06 * w + 0.24 * h); p.ik('foot.R', -0.02, 0.05 * hop + 0.03 * rec, -0.06 * w + 0.12 * h);
    p.rot('hips', -8 * w + 24 * h, 0, 0); p.rot('spine', -10 * w + 14 * h, 0, 0); p.rot('chest', -14 * w + 12 * h, 0, 0); p.rot('neck', -14 * w + 14 * h, 0, 0); p.rot('head', -16 * w + 20 * h - 12 * rec, 0, 8 * Math.sin(c.time * 60) * kf(t, [0.44, 0], [0.5, 1], [0.72, 0])); p.rot('jaw', 14 * w, 0, 0);
    p.both('armU', -30 * w + 58 * h, 0, 30 * w + 30 * h); p.both('armL', -60 * w - 20 * h - 24, 0, 0); p.rot('keg', 8 * w - 14 * h + 10 * rec, 0, 0); wings(p, 1.4 * w + 0.6 * h, 34 * sin(t * 5) * (w + hop)); p.both('ear', 0, 26 * h, 14 * w - 10 * h); tail(p, 22 * w - 10 * h, 10, t * 2); p.rot('loin', 20 * h, 0, 0); fuse(p, c.time);
  }, { hit: 0.42 }),

  // rubs his hands, shifts from foot to foot, sneaks a look at the fuse, cracks up again
  idle: clip(1.9, (p, t, c) => {
    const f = sin(t * 2), look = kf(t, [0.44, 0], [0.54, 1, 'out'], [0.7, 1], [0.78, 0]), ha = Math.sin(c.time * 58) * (0.4 + kf(t, [0.76, 0], [0.82, 1.4], [0.96, 0])), rub = 0.028 * sin(t * 9);
    p.pos('hips', 0.03 * f, -0.015 - 0.02 * Math.abs(f), 0); p.ik('foot.L', 0.02, 0.045 * Math.max(0, -f), 0); p.ik('foot.R', -0.02, 0.045 * Math.max(0, f), 0); p.rot('hips', 6, 0, -4 * f); p.rot('spine', 8, 0, 3 * f); p.rot('chest', 7 + 1.6 * ha, -22 * look, 0); p.rot('head', -10 + 1.8 * ha, -50 * look, 5 * f - 8 * look); p.rot('jaw', 5 + 3 * ha, 0, 0);
    hands(p, 0.035, 0.4, 0.255, 1); p.ik('hand.L', 0.035 + 0.03 * f - 0.31, 0.13 + rub, 0.2); p.ik('hand.R', -0.035 + 0.03 * f + 0.31, 0.13 - rub, 0.2); p.rot('keg', -7, 0, 3 * f); wings(p, 0.8, 7 * sin(t * 6)); p.both('ear', 0, 0, 6 * sin(t * 4)); tail(p, 10, 26, t * 2); p.rot('loin', -5, 0, 5 * f); p.both('eye', 0, 0, 0); fuse(p, c.time);
  }, { loop: true }),

  // the fizzing stops. He looks round. Oh. Curls into the smallest imp he can manage while the keg swells
  die: clip(0.85, (p, t, c) => {
    const look = kf(t, [0, 0], [0.14, 1, 'out'], [0.32, 1], [0.4, 0, 'in']), oh = kf(t, [0.34, 0], [0.42, 1, 'back'], [0.62, 1], [0.7, 0]), cu = kf(t, [0.62, 0], [0.76, 1, 'in'], [1, 1]), sh = Math.sin(c.time * 88) * (0.5 * oh + cu), sw = kf(t, [0.4, 0], [1, 1, 'in']);
    p.pos('hips', 0.004 * sh, 0.03 * oh - 0.13 * cu, 0); p.ik('foot.L', 0.03 * oh, 0, 0.02); p.ik('foot.R', -0.03 * oh, 0, -0.02); p.rot('hips', 16 * cu, 0, 0); p.rot('spine', -6 * oh + 26 * cu, 0, sh); p.rot('chest', -8 * oh + 26 * cu, -26 * look, 0); p.rot('neck', 20 * cu, 0, 0); p.rot('head', -10 * oh + 16 * cu, -62 * look, -12 * look + 1.5 * sh);
    const y = 0.6 * oh + 0.52 * cu, hw = Math.min(1, oh + cu); hands(p, 0.15 * oh + 0.11 * cu, y + 0.27 * (1 - hw), 0.17 * oh + 0.3 * cu, hw); p.both('clav', 0, 0, 16 * oh); p.rot('jaw', 24 * oh, 0, 0); p.scl('eye.L', 1 + 0.45 * oh).scl('eye.R', 1 + 0.45 * oh); p.both('ear', 0, 10 * cu, 34 * oh - 40 * cu);
    p.scl('keg', 1 + 0.34 * sw + 0.03 * sh * sw).rot('keg', -6 * oh - 26 * cu, 0, 0); wings(p, 1.6 * oh - 0.8 * cu, 6 * sh); tail(p, 40 * oh - 6 * cu, 6, t); fuse(p, c.time * 2, 1 + 0.5 * sw);
  }),
};
