// Joruun Skybreaker: a loud, happy, enormous man who is losing a bet with the sky. Everything starts slowly and lands like weather.
import { breathe, clip, cos, gait, kf, sin, wob, type Clip, type Clips } from '../lib';
import type { Pose } from '../../view/rig';

const max0 = (v: number) => Math.max(0, v);
/** electricity does not ease: a value that jumps r times a second, 0..1 */
const zz = (T: number, s: number, r = 24) => { const h = Math.sin((Math.floor(T * r) + s * 57.3) * 127.1) * 43758.5453; return h - Math.floor(h); };
const PROPS = ['coin', 'rock', 'puff', 'spark', 'arc.L', 'arc.R'];
/** props are shrunk to nothing by default; this brings one out at scale k */
const show = (p: Pose, b: string, k: number) => p.scl(b, Math.max(0.001, k) * 1000);
/** the cloud never stops boiling, the crown never stops crackling. k = how angry it is */
const storm = (p: Pose, T: number, k = 1) => {
  (['cloud.L', 'cloud.R', 'cloudB', 'hair1', 'beard2'] as const).forEach((b, i) => { p.scl(b, 1 + 0.03 * k * wob(T * (1.3 + 0.2 * i), i + 1)); p.pos(b, 0, 0.012 * k * wob(T * 1.1, i + 6), 0); });
  p.rot('crown', 3 * wob(T * 2, 6), T * 55, 3 * wob(T * 2, 7)); p.rot('crownB', 0, -T * 130 - Math.floor(T * 7) * 53, 0); if (zz(T, 3, 13) < 0.3) p.scl('crownB', 0.001);
};
/** arcs crawl over the fists; amounts per hand */
const arcs = (p: Pose, T: number, l: number, r: number) => { for (const [b, k, s] of [['arc.L', l, 1], ['arc.R', r, 2]] as const) if (k > 0.05 && zz(T, s) > 0.22) { show(p, b, k * (0.75 + 0.45 * zz(T, s + 4))); p.rot(b, 0, 70 * Math.floor(zz(T, s + 8) * 5), 0); } };
const act = (dur: number, fn: Clip['fn'], o: Partial<Clip> = {}): Clip => clip(dur, (p, t, c) => { for (const b of PROPS) p.scl(b, 0.001); p.pos('plug', 0, -0.75, -1.05); storm(p, c.time); fn(p, t, c); }, o);

// ---- carriage and face
const stance = (p: Pose, k = 1) => { p.both('armU', -8 * k, 0, -9 * k); p.both('armL', -26 * k, 0, 0); p.both('hand', 5 * k, 0, 0); p.rot('chest', 5 * k, 0, 0); p.rot('head', -5 * k, 0, 0); };
const feet = (p: Pose, w = 0.05, l = 0.05, r = -0.04) => { p.ik('foot.L', w, 0, l); p.ik('foot.R', -w, 0, r); };
const jaw = (p: Pose, a: number) => p.rot('jaw', a, 0, 0);
const eyes = (p: Pose, pitch: number, yaw: number) => { p.rot('eye.L', pitch, yaw, 0); p.rot('eye.R', pitch, yaw, 0); };
const blink = (p: Pose, k: number) => p.both('lid', 46 * k, 0, 0);
/** l / r lift in cm, tilt > 0 scowl, < 0 sorry for himself */
const brow = (p: Pose, l: number, r: number, tilt = 0) => { p.pos('brow.L', 0, l * 0.01, 0); p.pos('brow.R', 0, r * 0.01, 0); p.both('brow', 0, 0, tilt); };
const blow = (p: Pose, k: number) => { p.both('cloud', -26 * k, 0, 16 * k); p.pos('cloudB', 0, 0.05 * k, -0.14 * k); p.scl('cloud.L', 1 + 0.14 * k).scl('cloud.R', 1 + 0.14 * k).scl('cloudB', 1 + 0.16 * k); p.rot('beard2', -46 * k, 0, 0); p.rot('hair2', 34 * k, 0, 0); }; // his own weather, blown back

const COIN = [0.22, 0.34, 0.05];                                               // resting offset on the left thumb, chest space
const own: Clips = {
  // Flips the coin, watches it, loses again. The cloud thinks this is funny.
  idle: act(8, (p, t, c) => {
    breathe(p, c, 1.2, 0.25); stance(p); feet(p); p.pos('hips', 0.035 * sin(t), 0, 0); p.rot('hips', 0, 5, -1.6 * sin(t)); p.rot('spine', 0, -3, 2.2 * sin(t));
    const up = kf(t, [0.04, 0], [0.13, 1, 'out'], [0.62, 1], [0.72, 0]), dip = kf(t, [0.17, 0], [0.205, 1, 'out'], [0.224, -0.7, 'in3'], [0.28, 0, 'out'], [0.372, 0], [0.385, 0.6, 'out'], [0.44, 0]);
    const air = Math.min(1, max0((t - 0.222) / 0.152)), h = 4 * air * (1 - air), look = kf(t, [0.224, 0], [0.29, 1, 'out'], [0.35, 0.5], [0.385, 0, 'in']);
    const hope = kf(t, [0.4, 0], [0.45, 1, 'out'], [0.53, 1], [0.548, 0]), sad = kf(t, [0.54, 0], [0.575, 1, 'out3'], [0.68, 1], [0.73, 0]), no = kf(t, [0.6, 0], [0.62, 1], [0.645, -1], [0.67, 0.6], [0.69, 0]);
    const zap = (t > 0.735 && t < 0.748) || (t > 0.757 && t < 0.774) || (t > 0.781 && t < 0.788), ouch = kf(t, [0.733, 0], [0.742, 1, 'out5'], [0.79, 0.85], [0.84, 0]), glare = kf(t, [0.81, 0], [0.86, 1, 'out'], [0.94, 1], [1, 0]);
    p.rot('armU.L', -4 * up + 5 * dip, -24 * up, 2 * up); p.rot('armL.L', -48 * up + 7 * dip, 0, 0); p.rot('hand.L', -8 * up, 0, 0);
    const m = up * (1 - 0.7 * h) - 0.4 * sad; p.rot('chest', 5 * hope + 9 * sad - 5 * look, 7 * up, 0); p.both('clav', 0, 0, -5 * sad); p.rot('head', 13 * m * (t > 0.3 ? 1 : 0.6) - 36 * look + 9 * hope + 16 * sad, 13 * up * (1 - 0.5 * look) + 13 * no, -4 * hope);
    eyes(p, 8 * m - 26 * look, 9 * up * (1 - look)); brow(p, 1.6 * look + 1.7 * hope - 0.6 * sad, 1.4 * look + 0.6 * hope - 0.6 * sad, -15 * sad + 16 * glare); jaw(p, 5 * look + 7 * hope - 3 * sad + 12 * ouch); blink(p, 0.38 * sad + 0.95 * ouch + kf(t, [0.08, 0], [0.088, 1], [0.1, 0]) + kf(t, [0.952, 0], [0.96, 1], [0.972, 0]));
    if (up > 0.6) { show(p, 'coin', kf(t, [0.095, 0], [0.13, 1, 'back'], [0.64, 1], [0.67, 0])); p.pos('coin', COIN[0], COIN[1] - 0.05 * dip * (air > 0 && air < 1 ? 0 : 1) + 1.18 * h, COIN[2]); p.rot('coin', air * 360 * 6, 24 * air, 0); }
    if (zap) { show(p, 'spark', 0.8 + 0.6 * zz(c.time, 5, 40)); p.rot('spark', 0, 30 * zz(c.time, 6, 40) - 15, 0); }
    p.rot('head', -6 * ouch - 20 * glare, 16 * glare, 20 * ouch); p.rot('chest', 0, 0, 7 * ouch); p.rot('clav.L', 0, 0, 13 * ouch); p.rot('armU.L', 0, 0, 9 * ouch); eyes(p, -16 * glare, 14 * glare);
    const sh = glare * Math.sin(c.time * 26); p.rot('armU.R', -58 * glare, 0, -22 * glare); p.rot('armL.R', -74 * glare + 6 * sh, 0, 0); p.rot('hand.R', 5 * sh, 0, 0); jaw(p, 7 * glare * (0.5 + 0.5 * Math.abs(sh))); // shakes a fist at his own hat
  }, { loop: true }),

  run: act(0.84, (p, t) => { // an avalanche that is late for dinner
    gait(p, t, { stride: 3.8, lift: 0.27, bounce: 0.075, lean: 22, sway: 9, twist: 13, arm: 34, elbow: 34, duty: 0.39, heavy: 1.3, width: 0.03, crouch: 0.06 });
    p.both('armU', 6, 0, -5); const b = cos(t * 2, -0.06); p.both('cloud', 0, 0, 5 * b); p.pos('cloudB', 0, 0.03 * b, -0.04); p.both('hand', 8 * b, 0, 0); jaw(p, 7 + 4 * b); brow(p, 0.3, 0.3, 5); p.rot('spine', 2.5 * b, 0, 0);
  }, { loop: true, stride: 3.8 }),

  attack1: act(0.98, (p, t, c) => { // right hand: a haymaker that starts behind his own ear
    const w = kf(t, [0, 0], [0.33, 1, 'out'], [0.46, 0, 'in3']), h = kf(t, [0.35, 0], [0.46, 1, 'in5'], [0.56, 1.12, 'out'], [0.72, 1], [1, 0]);
    stance(p, 1 - 0.5 * h); feet(p); p.ik('foot.L', 0.07, 0, 0.05 + 0.4 * h); p.ik('foot.R', -0.07, 0, -0.04 - 0.24 * h); p.rot('foot.R', 24 * h, 0, 0); p.pos('hips', -0.05 * w + 0.05 * h, -0.06 * w - 0.17 * h, -0.12 * w + 0.27 * h);
    p.rot('hips', 6 * h, -20 * w + 18 * h, 0); p.rot('spine', -6 * w + 13 * h, -22 * w + 20 * h, 0); p.rot('chest', -10 * w + 16 * h, -26 * w + 26 * h, -8 * w); p.rot('head', 4 * w - 24 * h, 60 * w - 52 * h, 0);
    p.rot('clav.R', 0, 0, -16 * w); p.rot('armU.R', -34 * w - 78 * h, 26 * h, -54 * w + 14 * h); p.rot('armL.R', -84 * w + 14 * h, 0, 0); p.rot('hand.R', -14 * w, 0, 0);
    p.rot('armU.L', -34 * w + 30 * h, 0, 20 * w + 26 * h); p.rot('armL.L', -26 * w - 20 * h, 0, 0); jaw(p, 5 * w + 24 * h); brow(p, 0, 0, 12 * h + 6 * w); arcs(p, c.time, 0, kf(t, [0.3, 0], [0.42, 0.8], [0.6, 1], [0.75, 0]));
  }, { hit: 0.46 }),

  attack2: act(0.98, (p, t, c) => { // left hand: an uppercut picked up off the road
    const w = kf(t, [0, 0], [0.34, 1, 'out'], [0.45, 0, 'in3']), h = kf(t, [0.35, 0], [0.46, 1, 'in5'], [0.57, 1.1, 'out'], [0.72, 0.96], [1, 0]);
    stance(p, 1 - 0.5 * h); feet(p); p.ik('foot.R', -0.06, 0, -0.04 + 0.3 * h); p.ik('foot.L', 0.09, 0.02 * h, 0.05 - 0.16 * h); p.rot('foot.L', 30 * h, 0, 0); p.pos('hips', 0.09 * w, -0.27 * w + 0.03 * h, -0.05 * w + 0.16 * h);
    p.rot('hips', 10 * w, 16 * w - 20 * h, 0); p.rot('spine', 16 * w - 9 * h, 18 * w - 22 * h, -5 * w); p.rot('chest', 14 * w - 14 * h, 18 * w - 26 * h, -10 * w + 6 * h); p.rot('head', -26 * w + 2 * h, -46 * w + 52 * h, 0);
    p.rot('clav.L', 0, 0, -8 * w + 18 * h); p.rot('armU.L', 34 * w - 118 * h, -16 * h, 4 * w - 8 * h); p.rot('armL.L', -14 * w - 40 * h, 0, 0); p.rot('hand.L', -16 * h, 0, 0);
    p.rot('armU.R', -36 * w + 26 * h, 0, -18 * w - 24 * h); p.rot('armL.R', -40 * w, 0, 0); jaw(p, 20 * h); brow(p, 0.8 * h, 0.8 * h, 10 * w); arcs(p, c.time, kf(t, [0.3, 0], [0.42, 0.8], [0.6, 1], [0.75, 0]), 0);
  }, { hit: 0.46 }),

  // One punch, with the sky behind it: fist to the clouds, wait for it... then all of him goes through the target
  thunderfist: act(1.3, (p, t, c) => {
    const r = kf(t, [0, 0], [0.26, 1, 'out3'], [0.42, 1.04], [0.51, 0, 'in3']), h = kf(t, [0.42, 0], [0.52, 1, 'in5'], [0.6, 1.08, 'out'], [0.76, 1], [1, 0]), q = r * Math.sin(c.time * 70) * 0.9 * kf(t, [0.2, 0], [0.42, 1]);
    stance(p, 1 - h); p.ik('foot.L', 0.06, 0.1 * kf(t, [0.4, 0], [0.46, 1], [0.52, 0]), 0.05 + 0.62 * h); p.ik('foot.R', -0.08, 0, -0.04 - 0.4 * h); p.rot('foot.R', 34 * h, 0, 0); p.pos('hips', -0.04 * r, -0.05 * r - 0.3 * h, -0.1 * r + 0.46 * h);
    p.rot('hips', -4 * r + 10 * h, -16 * r + 22 * h, 0); p.rot('spine', -10 * r + 15 * h, -14 * r + 18 * h, 4 * r); p.rot('chest', -14 * r + 16 * h + q, -16 * r + 24 * h, 8 * r); p.rot('head', -26 * r - 28 * h, 34 * r - 50 * h, q);
    p.rot('clav.R', 0, 0, -26 * r); p.rot('armU.R', -158 * r - 82 * h, 22 * h, -4 * r + 16 * h); p.rot('armL.R', 14 * r + 16 * h + q, 0, 0); p.rot('hand.R', -5 * r - 8 * h, 0, 0); p.rot('armU.L', 10 * r + 44 * h, 0, 46 * r + 30 * h); p.rot('armL.L', -34 * r - 26 * h, 0, 0);
    jaw(p, 10 * r + 32 * h); brow(p, 1.2 * r, 1.2 * r, 20 * h); arcs(p, c.time, 0, kf(t, [0.14, 0], [0.42, 1.6, 'in'], [0.56, 2], [0.8, 0])); p.scl('crown', 1 + 0.35 * r).pos('crown', 0, 0.12 * r, 0); storm(p, c.time * 1.7, 1.4 * r); blow(p, 0.9 * kf(t, [0.47, 0], [0.54, 1, 'out'], [0.8, 0]));
  }, { hit: 0.52 }),

  // Tears a boulder out of the road and bowls it. He finishes on one leg, like a man who once had a league average
  stormhurl: act(1.4, (p, t, c) => {
    const d = kf(t, [0, 0], [0.2, 1, 'io'], [0.27, 1.05], [0.4, 0, 'out']), b = kf(t, [0.27, 0], [0.45, 1, 'out'], [0.58, 0, 'in3']), h = kf(t, [0.46, 0], [0.58, 1, 'in3'], [0.66, 1.1, 'out'], [0.8, 1], [1, 0]), tug = kf(t, [0.2, 0], [0.24, 1], [0.27, 0]) * Math.sin(c.time * 60);
    stance(p, 1 - h); p.ik('foot.L', 0.1 * d + 0.02, 0, 0.14 * d - 0.05 * b + 0.72 * h); p.ik('foot.R', -0.14 * d + 0.34 * h, 0.15 * h, -0.04 - 0.72 * h); p.rot('foot.R', 52 * h, 0, 0); p.pos('hips', -0.14 * d + 0.06 * h, -0.4 * d - 0.1 * b - 0.33 * h, 0.02 * d - 0.16 * b + 0.42 * h);
    p.rot('hips', 24 * d + 10 * b + 18 * h, -10 * d - 14 * b + 12 * h, 0); p.rot('spine', 22 * d + 8 * b + 14 * h, -10 * d - 16 * b + 10 * h, 5 * d); p.rot('chest', 14 * d + 4 * b + 6 * h + tug, -8 * d - 20 * b + 14 * h, 8 * d - 6 * h); p.rot('head', -30 * d - 18 * b - 34 * h, 14 * d + 44 * b - 32 * h, 0);
    p.rot('armU.R', -40 * d + 66 * b - 124 * h, 10 * h, -6 * d - 4 * b); p.rot('armL.R', 20 * d + 10 * b + 12 * h, 0, 0); p.rot('clav.R', 0, 0, -10 * b); p.rot('armU.L', 20 * d - 40 * b + 40 * h, 0, 30 * d + 34 * b + 58 * h); p.rot('armL.L', -30 * d - 10 * b, 0, 0);
    if (t < 0.58) show(p, 'rock', kf(t, [0.2, 0], [0.31, 1, 'back'])); jaw(p, 14 * d + 10 * b + 26 * h); brow(p, 1.4 * h, 1.4 * h, 14 * d + 10 * b); arcs(p, c.time, 0, kf(t, [0.3, 0], [0.5, 1.2], [0.64, 1.2], [0.75, 0]));
  }, { hit: 0.58 }),

  // Rips a handful out of his own shoulder, holds it over his head, and plants it like a flag
  staticfield: act(1.25, (p, t, c) => {
    const g = kf(t, [0, 0], [0.18, 1, 'out'], [0.25, 1], [0.36, 0]), r = kf(t, [0.25, 0], [0.4, 1, 'out'], [0.45, 1.03], [0.53, 0, 'in3']), h = kf(t, [0.45, 0], [0.54, 1, 'in5'], [0.8, 1], [1, 0]), yank = kf(t, [0.17, 0], [0.24, 1, 'in'], [0.32, 0]);
    stance(p, 1 - h); p.ik('foot.L', 0.12 * h + 0.05, 0, 0.05 + 0.36 * h); p.ik('foot.R', -0.12 * h - 0.05, 0.03 * h, -0.04 - 0.4 * h); p.rot('foot.R', 48 * h, 0, 0); p.pos('hips', 0, -0.03 * g + 0.02 * r - 0.5 * h, -0.05 * r + 0.1 * h);
    p.rot('hips', 20 * h, 6 * g - 8 * r, 0); p.rot('spine', -8 * r + 20 * h, 8 * g - 10 * r + 8 * h, 0); p.rot('chest', 6 * g - 12 * r + 18 * h, 10 * g - 12 * r + 10 * h, -8 * yank); p.rot('head', 6 * g - 22 * r - 26 * h, 30 * g + 10 * r - 12 * h, 6 * yank);
    p.rot('armU.R', -62 * g - 152 * r - 62 * h, 46 * g + 6 * h, -2 * r + 12 * h); p.rot('armL.R', -92 * g + 10 * r + 20 * h, 0, 0); p.rot('armU.L', -8 * g - 20 * r + 26 * h, 0, 10 * g + 40 * r + 40 * h); p.rot('armL.L', -20 * r - 30 * h, 0, 0); p.rot('cloud.L', 0, 0, -16 * yank); p.scl('cloud.L', 1 - 0.12 * kf(t, [0.24, 0], [0.32, 1], [1, 0]));
    if (t > 0.2 && t < 0.68) show(p, 'puff', kf(t, [0.2, 0.2], [0.3, 0.8, 'out'], [0.53, 1.25], [0.56, 1.9, 'out'], [0.68, 0, 'in'])); jaw(p, 8 * g + 12 * r + 26 * h); brow(p, 1.3 * r, 1.3 * r, 14 * h); arcs(p, c.time, 0, kf(t, [0.3, 0], [0.5, 1], [0.62, 1.7], [0.85, 0]));
  }, { hit: 0.54 }),

  // One clap. His own beard gets out of the way
  galeclap: act(1.1, (p, t, c) => {
    const o = kf(t, [0, 0], [0.32, 1, 'out'], [0.41, 1.08], [0.5, 0, 'in3']), h = kf(t, [0.41, 0], [0.5, 1, 'in5'], [0.57, 0.9, 'out'], [0.74, 1], [1, 0]), g = kf(t, [0.48, 0], [0.55, 1, 'out3'], [0.8, 0.2], [1, 0]);
    stance(p, 1 - 0.6 * h); feet(p, 0.05 + 0.06 * o + 0.1 * h, 0.05 + 0.14 * h, -0.04 - 0.12 * h); p.pos('hips', 0, 0.02 * o - 0.17 * h, -0.08 * o + 0.1 * h); p.rot('hips', -4 * o + 4 * h, 0, 0); p.rot('spine', -12 * o + 12 * h, 0, 0); p.rot('chest', -18 * o + 12 * h, 0, 0); p.rot('head', -4 * o - 18 * h, 0, 0);
    p.both('clav', 0, -14 * o + 18 * h, 8 * o); p.both('armU', -46 * o - 66 * h, 34 * o - 20 * h, 44 * o - 6 * h); p.both('armL', 4 * o - 8 * h, 0, 0); jaw(p, 12 * o + 22 * h); brow(p, 1.6 * o, 1.6 * o, 14 * h); blink(p, 0.8 * kf(t, [0.46, 0], [0.5, 1], [0.6, 0]));
    blow(p, 1.3 * g - 0.25 * o); arcs(p, c.time, kf(t, [0.46, 0], [0.5, 1.6], [0.72, 0]), kf(t, [0.46, 0], [0.5, 1.6], [0.72, 0]));
  }, { hit: 0.5 }),

  // Two thumps on the chest to start the engine, then a flex, because somebody might be looking
  chargedhide: act(1.15, (p, t, c) => {
    const a = kf(t, [0, 0], [0.12, -0.35, 'out'], [0.2, 1, 'in3'], [0.34, 0]), b = kf(t, [0.14, 0], [0.3, -0.35, 'out'], [0.4, 1, 'in3'], [0.52, 0]), f = kf(t, [0.44, 0], [0.6, 1, 'back'], [0.82, 1], [1, 0]), sh = f * Math.sin(c.time * 80) * 1.1, j = max0(a) + max0(b);
    stance(p, 1 - 0.7 * f); feet(p, 0.05 + 0.08 * f); p.pos('hips', 0, -0.03 * j - 0.13 * f, 0); p.rot('chest', -6 * a - 6 * b + 7 * f + sh, 8 * a - 8 * b, 0); p.rot('spine', -5 * j + 5 * f, 0, 0); p.rot('head', 5 * j - 14 * f, -4 * a + 4 * b, sh);
    for (const [s, k, m] of [['R', a, 1], ['L', b, -1]] as const) { p.rot('armU.' + s, -44 * k, 40 * k * m, -18 * m * max0(k) - 26 * m * max0(-k * 2)); p.rot('armL.' + s, -86 * Math.abs(k), 0, 0); }
    p.both('clav', 0, -10 * f, 12 * f); p.both('armU', -30 * f, -8 * f, 30 * f); p.both('armL', -62 * f + sh, -20 * f, 0); jaw(p, 8 * j + 34 * f); brow(p, -0.3 * f, -0.3 * f, 16 * f); blow(p, 0.35 * f); p.scl('crown', 1 + 0.2 * f); arcs(p, c.time, 0.9 * max0(b) + 1.2 * f, 0.9 * max0(a) + 1.2 * f);
    if (f > 0.5 && zz(c.time, 9) > 0.5) show(p, 'spark', 1);
  }, { hit: 0.4, upper: true }),

  // Swallows a piece of the storm. It is not good for him. It is very good for him
  stormheart: act(1.35, (p, t, c) => {
    const g = kf(t, [0, 0], [0.16, 1, 'out'], [0.22, 1], [0.32, 0]), e = kf(t, [0.2, 0], [0.38, 1, 'out'], [0.52, 1], [0.64, 0]), chew = kf(t, [0.46, 0], [0.5, 1, 'in'], [0.62, 1], [0.7, 0]), pat = Math.abs(sin(kf(t, [0.6, 0], [0.84, 1, 'lin']))) * kf(t, [0.56, 0], [0.62, 1], [0.84, 1], [0.92, 0]), hic = kf(t, [0.84, 0], [0.865, 1, 'out5'], [0.96, 0]);
    const pb = kf(t, [0.54, 0], [0.62, 1], [0.84, 1], [0.94, 0]); stance(p); feet(p, 0.06); p.pos('hips', 0, -0.03 * e, 0.02 * e); p.rot('spine', 4 * g - 9 * e, 0, 0); p.rot('chest', 6 * g - 14 * e - 8 * hic, -8 * g, 0); p.rot('head', 14 * g - 30 * e + 18 * chew * (1 - e) - 14 * hic, -6 * e, 0);
    p.rot('armU.R', -46 * g - 74 * e, 34 * g + 22 * e, -4 * g - 20 * e); p.rot('armL.R', -84 * g - 92 * e, 0, 0); p.rot('hand.R', -10 * e, 0, 0); p.rot('armU.L', -26 * pb, -38 * pb, 4 * pb); p.rot('armL.L', -50 * pb - 22 * pat, 0, 0);
    if (t > 0.18 && t < 0.52) show(p, 'puff', kf(t, [0.18, 0.2], [0.28, 0.85, 'out'], [0.46, 0.8], [0.52, 0, 'in'])); jaw(p, 44 * e * (1 - chew) + 5 * chew * Math.abs(sin(t * 9)) + 26 * hic); brow(p, 1.6 * e, 1.6 * e, -6 * chew); blink(p, 0.8 * chew + hic); p.pos('neck', 0, 0.02 * chew * sin(t * 6), 0);
    if (hic > 0.25) { show(p, 'spark', 1.2 * zz(c.time, 5, 40)); arcs(p, c.time, 0.9, 0.9); } blow(p, 0.5 * hic);
  }, { hit: 0.5, upper: true }),

  // Lets go. For once the sky is somebody else's problem
  openskywrath: act(1.9, (p, t, c) => {
    const g = kf(t, [0, 0], [0.28, 1, 'io'], [0.4, 1.06], [0.5, 0, 'in3']), u = kf(t, [0.4, 0], [0.5, 1, 'in5'], [0.56, 1.06, 'out'], [0.8, 1], [1, 0]), sh = (g * kf(t, [0.1, 0], [0.4, 1.6]) + u * 0.9) * Math.sin(c.time * 76), w = kf(t, [0.48, 0], [0.58, 1, 'back'], [0.82, 0.9], [1, 0]);
    stance(p, 1 - Math.max(g, u)); feet(p, 0.06 + 0.1 * g + 0.12 * u, 0.05, -0.05); p.pos('hips', 0, -0.36 * g - 0.02 * u, -0.05 * g + 0.02 * u); p.rot('hips', 12 * g - 4 * u, 0, 0); p.rot('spine', 18 * g - 14 * u + sh, 0, 0); p.rot('chest', 20 * g - 20 * u, sh, 0); p.rot('neck', -8 * u, 0, 0); p.rot('head', 6 * g - 30 * u + sh, 0, sh);
    p.both('clav', 0, 0, -8 * g + 24 * u); p.both('armU', 6 * g - 156 * u, -10 * g, 4 * g + 22 * u); p.both('armL', -62 * g + 12 * u + sh, 0, 0); p.both('hand', 10 * g, 0, 0); jaw(p, 6 * g + 48 * u); brow(p, 1.4 * u, 1.4 * u, 20 * g); blink(p, 0.7 * g);
    p.scl('crown', 1 - 0.25 * g + 0.95 * w).pos('crown', 0, 0.42 * w, 0); p.scl('cloud.L', 1 - 0.12 * g + 0.42 * w).scl('cloud.R', 1 - 0.12 * g + 0.42 * w).scl('cloudB', 1 - 0.1 * g + 0.45 * w).scl('hair1', 1 + 0.2 * w); p.both('cloud', 0, 0, 22 * w); p.pos('cloudB', 0, 0.16 * w, 0); storm(p, c.time * 2.2, 2.4 * w); arcs(p, c.time, 0.9 * g + 1.9 * u, 0.9 * g + 1.9 * u); if (u > 0.4 && zz(c.time, 9) > 0.4) show(p, 'spark', 1.6);
  }, { hit: 0.5 }),
  // the same open hands, held: for anything that wants him to stand there and be weather
  channel: act(1.6, (p, t, c) => {
    const sh = Math.sin(c.time * 60) * 0.8; feet(p, 0.18, 0.05, -0.05); p.pos('hips', 0, -0.05 + 0.015 * sin(t), 0.02); p.rot('spine', -13 + sh, 0, 0); p.rot('chest', -18, 3 * sin(t), 0); p.rot('neck', -8, 0, 0); p.rot('head', -26 + sh, 8 * sin(t, 0.2), sh); p.both('clav', 0, 0, 24); p.both('armU', -152 + 4 * sin(t), 0, 24 + 4 * sin(t, 0.3)); p.both('armL', 8 + sh, 0, 0); jaw(p, 40 + 6 * sin(t * 2));
    p.scl('crown', 1.8 + 0.1 * sin(t * 2)).pos('crown', 0, 0.4, 0); for (const b of ['cloud.L', 'cloud.R', 'cloudB']) p.scl(b, 1.36 + 0.08 * sin(t, b.length * 0.37)); p.both('cloud', 0, 0, 20); arcs(p, c.time, 1.8, 1.8);
  }, { loop: true }),

  hit: act(0.3, (p, t) => { const k = kf(t, [0, 0], [0.22, 1, 'out'], [1, 0]); stance(p); p.rot('chest', -12 * k, 10 * k, 0); p.rot('head', -10 * k, -12 * k, 6 * k); p.both('armU', 8 * k, 0, 9 * k); jaw(p, 10 * k); blink(p, k); blow(p, 0.4 * k); }, { upper: true }),
  stun: act(1.8, (p, t, c) => { // seeing weather
    breathe(p, c, 0.6); feet(p, 0.1, 0.08, -0.08); p.pos('hips', 0.06 * sin(t), -0.14, 0.02); p.rot('spine', 16, 7 * sin(t), -4 * sin(t)); p.rot('chest', 12, 0, 6 * sin(t, 0.1)); p.rot('head', 18, 16 * sin(t, 0.2), 15 * sin(t, 0.06)); p.both('armU', 2, 0, -6); p.rot('armU.L', 8 * sin(t, 0.3), 0, 4); p.rot('armU.R', 8 * sin(t, 0.6), 0, -4); p.both('armL', -12, 0, 0);
    jaw(p, 13); eyes(p, 10 * sin(t * 2), 18 * cos(t * 2)); blink(p, 0.45); brow(p, 1.2, -0.4, -12); p.rot('crown', 14 * sin(t), 0, 14 * cos(t)); if (zz(c.time, 9, 9) > 0.72) show(p, 'spark', 1);
  }, { loop: true }),

  // He looks up, starts to argue, and goes over backwards like a cliff
  die: act(2.1, (p, t, c) => {
    const s = kf(t, [0, 0], [0.12, 1, 'out'], [0.34, 1], [0.5, 0]), f = kf(t, [0.3, 0], [0.62, 1, 'in3'], [0.68, 0.955, 'out'], [0.74, 1, 'in']), a = kf(t, [0.56, 0], [0.62, 1], [0.7, 0]), plead = kf(t, [0.08, 0], [0.24, 1, 'out'], [0.42, 1], [0.55, 0]), last = kf(t, [0.76, 0], [0.86, 1, 'out'], [0.9, 1], [0.95, 0, 'in3']), k = max0(1 - f * 3);
    stance(p, 1 - f); p.ik('foot.L', 0.05, 0.05 * f, 0.2 * s, k); p.ik('foot.R', -0.05, 0.02 * f, -0.22 * s, k); p.rot('root', -88 * f, 0, 0); p.pos('root', 0, 0.42 * f, 0.15 * f); p.pos('hips', 0.04 * s, -0.12 * s * (1 - f), -0.1 * s);
    p.rot('spine', 10 * s - 6 * f - 7 * a, 0, 4 * s); p.rot('chest', 8 * s - 8 * f - 7 * a, 6 * s, 0); p.rot('head', -30 * plead + 16 * a - 4 * f, 10 * plead + 20 * f, 9 * f); p.rot('armU.R', -106 * plead * (1 - f) - 16 * a, 0, -8 * plead - 42 * f); p.rot('armL.R', -40 * plead * (1 - f), 0, 0); p.rot('armU.L', 8 * s - 14 * a - 84 * last, 0, 12 * s + 50 * f - 26 * last); p.rot('armL.L', -14 * s - 28 * last + 20 * f, 0, 0);
    p.rot('legU.L', -34 * f + 12 * a, 0, 11 * f); p.rot('legL.L', 42 * f, 0, 0); p.rot('legU.R', -8 * f - 20 * a, 0, -9 * f); p.rot('legL.R', 10 * f, 0, 0); jaw(p, 12 * s + 14 * plead * Math.abs(sin(t * 5)) + 16 * f - 8 * last); brow(p, 1.6 * plead, 1.6 * plead, -14 * (plead + f)); blink(p, 0.3 * s + 0.95 * kf(t, [0.88, 0], [0.96, 1]) * 1); eyes(p, -14 * plead, 0);
    const gone = kf(t, [0.2, 1], [0.6, 0.001, 'in']); p.scl('crown', t > 0.18 && zz(c.time, 4, 16) < 0.45 ? 0.001 : gone); p.scl('crownB', gone); const cl = 1 + 0.3 * a - 0.34 * kf(t, [0.7, 0], [1, 1]); for (const b of ['cloud.L', 'cloud.R', 'cloudB', 'beard2']) p.scl(b, cl); if (t > 0.14 && t < 0.5 && zz(c.time, 7) > 0.6) show(p, 'spark', 1.2);
  }),

  victory: act(2.6, (p, t, c) => { // finally wins one: the jig is not graceful, but it is loud
    const l = max0(sin(t * 2)), r = max0(-sin(t * 2)), b = Math.abs(sin(t * 2)), la = Math.abs(sin(t * 8)); stance(p, 0.5); p.ik('foot.L', 0.08 + 0.06 * l, 0.36 * l, 0.05 + 0.12 * l); p.ik('foot.R', -0.08 - 0.06 * r, 0.36 * r, 0.05 + 0.12 * r); p.rot('foot.L', 18 * l, 0, 0); p.rot('foot.R', 18 * r, 0, 0); p.pos('hips', -0.09 * l + 0.09 * r, -0.12 + 0.09 * b, 0);
    p.rot('hips', 0, 0, 5 * l - 5 * r); p.rot('spine', -5, 9 * sin(t * 2), -5 * sin(t * 2)); p.rot('chest', -9 - 2.5 * la, 7 * sin(t * 2), -5 * sin(t * 2)); p.rot('head', -14 - 5 * la, 12 * sin(t), 7 * sin(t * 2)); p.both('clav', 0, 0, 18); p.rot('armU.L', -146 + 26 * l, 0, 20 + 10 * r); p.rot('armU.R', -146 + 26 * r, 0, -20 - 10 * l); p.both('armL', -26 - 8 * la, 0, 0);
    jaw(p, 20 + 18 * la); brow(p, 1.5, 1.5, -4); blink(p, 0.4); p.scl('crown', 1.12 + 0.12 * b); p.both('cloud', 0, 0, 8 * b); arcs(p, c.time, 0.8 * l, 0.8 * r);
  }, { loop: true }),
  taunt: act(2, (p, t, c) => { // bangs the dice together twice, opens his arms: place your bets
    const a = kf(t, [0, 0], [0.12, 1, 'out'], [0.2, 0.3, 'in3'], [0.3, 1, 'out'], [0.38, 0.3, 'in3'], [0.44, 0]), g = kf(t, [0.02, 0], [0.12, 1], [0.38, 1], [0.48, 0]), o = kf(t, [0.42, 0], [0.56, 1, 'back'], [0.84, 1], [1, 0]), nod = kf(t, [0.6, 0], [0.66, 1], [0.7, 0], [0.75, 1], [0.8, 0]);
    stance(p, 1 - 0.7 * Math.max(g, o)); feet(p, 0.07); p.rot('chest', 6 * g - 14 * o, 0, 0); p.rot('spine', 0, 0, -4 * o); p.rot('head', 8 * g - 4 * o + 9 * nod, 9 * o, -11 * o); p.both('clav', 0, 0, 14 * o); p.both('armU', -58 * g - 34 * o, -22 * g + 22 * a, 6 * g * a + 46 * o); p.both('armL', -46 * g - 34 * o - 14 * nod, 0, 0); jaw(p, 10 * o + 12 * nod); brow(p, 2 * o, 0.2 * o, 0); eyes(p, 0, -8 * o);
    const s = (t > 0.195 && t < 0.26) || (t > 0.375 && t < 0.44) ? 1.2 : 0; arcs(p, c.time, s, s);
  }, { upper: true }),
  // Drops out of the sky, which has been trying to do that for years
  spawn: act(1.35, (p, t, c) => {
    const y = 3.4 * (1 - kf(t, [0, 0.12], [0.28, 1, 'in'])), fall = t < 0.28 ? 1 : 0, h = kf(t, [0.24, 0], [0.29, 1, 'out'], [0.36, 1.06], [0.5, 0.95], [0.78, 0]), pr = kf(t, [0.66, 0], [0.82, 1, 'back'], [1, 0]), sq = kf(t, [0.28, 0], [0.3, 1, 'out'], [0.44, 0]);
    stance(p, 1 - h); p.pos('hips', 0, y - 0.52 * h, 0.06 * h); p.ik('foot.L', 0.1 * h, y + 0.22 * fall, 0.05 + 0.34 * h); p.ik('foot.R', -0.12 * h, y + 0.05 * fall + 0.03 * h, -0.04 - 0.42 * h); p.rot('foot.R', 46 * h + 30 * fall, 0, 0); p.rot('foot.L', 20 * fall, 0, 0);
    p.rot('hips', 18 * h, 0, 0); p.rot('spine', 22 * h - 6 * pr, 8 * h, 0); p.rot('chest', 20 * h - 14 * pr, 10 * h, 0); p.rot('head', 12 * h - 14 * sq - 18 * pr, 10 * kf(t, [0.52, 0], [0.57, 1], [0.62, -1], [0.67, 1], [0.72, 0]), 0); p.rot('armU.R', -64 * h - 40 * fall, 0, 10 * h - 20 * fall - 20 * pr); p.rot('armL.R', 22 * h, 0, 0); p.rot('armU.L', 30 * h - 60 * fall, 0, 46 * h + 40 * fall + 20 * pr); p.rot('armL.L', -30 * h, 0, 0);
    jaw(p, 20 * fall + 26 * pr); brow(p, 1.5 * pr, 1.5 * pr, 14 * h); blow(p, 1.2 * fall * kf(t, [0, 0.4], [0.2, 1]) - 0.5 * sq); for (const b of ['cloud.L', 'cloud.R', 'cloudB']) p.pos(b, 0, 0.16 * fall - 0.1 * sq, 0); p.scl('crown', 1 + 0.6 * sq); arcs(p, c.time, 0.8 * sq, 2 * kf(t, [0.26, 0], [0.3, 1], [0.6, 0]));
  }, { hit: 0.28 }),
};
// the game looks clips up by ability id
export const clips: Clips = { ...own };
