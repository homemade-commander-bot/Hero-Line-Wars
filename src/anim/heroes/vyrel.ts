// Vyrel, the Galewalker: a dancer who happens to be holding knives. One foot is always about to leave the ground,
// and the fourth wind (bones dev*) has its own opinion in every clip.
import { breathe, clip, cos, gait, kf, sin, wob, type ClipCtx, type Clips } from '../lib';
import type { Pose } from '../../view/rig';

const D = Math.PI / 180, pos = (v: number) => Math.max(0, v);

/** vain by default: right brow up, lids heavy, a blink now and then. shut 0..1 closes the eyes */
const face = (p: Pose, c: ClipCtx, shut = 0, brow = 1, jaw = 0) => {
  const b = c.time % 3.3, bl = Math.max(shut, b > 3.14 ? Math.sin((b - 3.14) / 0.16 * Math.PI) : 0);
  p.pos('brow.R', 0, 0.013 * brow, 0.002).rot('brow.R', 0, 0, -9 * brow); p.pos('brow.L', 0, -0.003, 0).rot('brow.L', 0, 0, 5 * brow); p.both('lid', 6 + 46 * bl, 0, 0); p.rot('jaw', jaw, 0, 2);
};
/** side-on fencing carriage: right shoulder leads, weight on the balls of the feet */
const guard = (p: Pose, k = 1) => { p.pos('hips', 0, -0.075 * k, -0.02 * k); p.rot('hips', 0, 27 * k, 0); p.rot('spine', 4 * k, 8 * k, 2 * k); p.rot('chest', -6 * k, 11 * k, 0); p.rot('neck', 2 * k, -16 * k, 0); p.rot('head', 3 * k, -28 * k, 5 * k); };
const armR = (p: Pose, k = 1) => { p.rot('armU.R', -44 * k, 0, -6 * k); p.rot('armL.R', -36 * k, 0, 0); p.rot('hand.R', -8 * k, 64 * k, 0); };
const armL = (p: Pose, k = 1) => { p.rot('armU.L', 6 * k, 26 * k, 34 * k); p.rot('armL.L', -10 * k, 0, 34 * k); p.rot('hand.L', 0, 0, 20 * k); };
const feet = (p: Pose, lx: number, ly: number, lz: number, rx: number, ry: number, rz: number) => { p.ik('foot.L', lx, ly, lz); p.ik('foot.R', rx, ry, rz); };
const STEP = 0.25, set = (p: Pose, k = 1) => { feet(p, 0.07 * k, 0, -STEP * k, -0.03 * k, 0, STEP * k); p.rot('foot.L', 0, 34 * k, 0); };
/** the tails ride a wind of their own; lift raises them, side throws them */
const tails = (p: Pose, c: ClipCtx, lift = 0, side = 0, a = 1) => { for (let i = 1; i <= 6; i++) { const w = c.time * 0.85 - i * 0.15; p.rot('scA' + i, sin(w) * 5 * a + lift * (i < 4 ? 1 : 0.4), sin(w * 0.7, 0.2) * 8 * a + side * (i < 4 ? 1 : 0.5), sin(w, 0.4) * 5 * a); p.rot('scB' + i, sin(w, 0.45) * 5 * a + lift * (i < 4 ? 1 : 0.4), sin(w * 0.7, 0.6) * 8 * a + side * (i < 4 ? 1 : 0.5), sin(w, 0.1) * 5 * a); } };
const coat = (p: Pose, o: number, back = 0) => { p.rot('coL1', 0, 0, 34 * o); p.rot('coL2', 0, 0, 20 * o); p.rot('coB1', 34 * o + back, 0, 0); p.rot('coB2', 20 * o + back * 0.5, 0, 0); p.rot('coB3', 10 * o, 0, 0); };
const wing = (p: Pose, o: number) => { p.rot('slv1', 16 * o, 18 * o, 14 * o); p.rot('slv2', 12 * o, 10 * o, 8 * o); p.rot('slv3', 8 * o, 6 * o, 4 * o); };
const heels = (p: Pose, c: ClipCtx, a = 1) => p.both('awing', 0, 0, 16 * a * Math.sin(c.time * 9) + 8 * a);
/** the fourth wind. x y z = metres from where it waits (behind his right hip); arm 0..1.3 = how far it reaches */
const devil = (p: Pose, c: ClipCtx, o: { x?: number; y?: number; z?: number; s?: number; lean?: number; roll?: number; yaw?: number; arm?: number; spin?: number } = {}) => {
  const T = c.time, k = o.spin ?? 1, w = T * 5.2; p.pos('dev', o.x ?? 0, (o.y ?? 0) + Math.abs(Math.sin(w)) * 0.03, o.z ?? 0); p.rot('dev', o.lean ?? 0, o.yaw ?? 0, (o.roll ?? 0) + Math.sin(w * 0.5) * 5); p.scl('dev', Math.max(0.001, o.s ?? 1));
  p.rot('dev1', 0, -(T * 900 * k) % 360, 0); p.rot('dev2', 0, -(T * 640 * k) % 360, 0); p.rot('dev3', 0, -(T * 430 * k) % 360, 0);
  p.pos('dev1', Math.sin(w) * 0.02, 0, Math.cos(w) * 0.02); p.pos('dev2', Math.sin(w - 1) * 0.022, 0, Math.cos(w - 1) * 0.018); p.pos('dev3', Math.sin(w - 2) * 0.016, 0, Math.cos(w - 2) * 0.012); p.pos('devF', Math.sin(w - 2) * 0.016, 0, Math.cos(w - 2) * 0.012); p.scl('devA', Math.max(0.001, o.arm ?? 0.001));
};
/** spin a crescent flat round the finger (its plane leans 37 degrees at rest) */
const twirl = (p: Pose, s: 'L' | 'R', deg: number) => {
  const sg = s === 'L' ? 1 : -1, x = 0.797, y = 0.605 * sg, a = deg * sg * D, C = Math.cos(a), S = Math.sin(a), k = 1 - C;
  p.rot('blade.' + s, Math.atan2(x * S, C) / D, Math.asin(Math.max(-1, Math.min(1, y * S))) / D, Math.atan2(-x * y * k, C + x * x * k) / D); const r = Math.abs((((deg % 360) + 540) % 360) - 180); p.twirl('blade.' + s, Math.min(1, Math.max(0, r / 40 - 0.2)));
};

export const clips: Clips = {
  // admires himself in the blade; the fourth wind creeps up, yanks a tail; he shoos it off without looking
  idle: clip(7.5, (p, t, c) => {
    const mir = kf(t, [0.04, 0], [0.11, 1], [0.27, 1], [0.34, 0]), creep = kf(t, [0.1, 0], [0.22, 0.4], [0.27, 0.36], [0.42, 1], [0.6, 1], [0.66, -0.35, 'out3'], [0.96, 0]), reach = kf(t, [0.36, 0], [0.45, 1.2, 'back'], [0.59, 1.15], [0.63, 0, 'in']);
    const yank = kf(t, [0.465, 0], [0.49, 1, 'out3'], [0.585, 0.85], [0.61, 0]), jerk = kf(t, [0.468, 0], [0.492, 1, 'out3'], [0.55, 0.45], [0.61, 0]), sh = kf(t, [0.52, 0], [0.575, 1, 'back'], [0.69, 1], [0.76, 0]), fl = kf(t, [0.575, 0], [0.592, 1, 'out'], [0.622, -0.4], [0.64, 1, 'out'], [0.67, 0]), toss = kf(t, [0.77, 0], [0.8, -0.6], [0.835, 1, 'out3'], [0.92, 0]), tap = pos(sin(t * 6)) * (1 - jerk) * 0.035;
    breathe(p, c, 1.1, 0.27); guard(p); set(p); p.ik('foot.R', -0.03, tap, STEP); p.rot('foot.R', tap * 160, 0, 0); face(p, c, Math.max(sh, toss > 0 ? toss * 0.8 : 0), 1 + 0.6 * jerk, 5 * jerk);
    p.pos('hips', 0.022 * sin(t * 3), 0.012 * sin(t * 6), 0.02 * sin(t * 3, 0.25) - 0.05 * jerk); p.rot('hips', 0, 3 * sin(t * 3), 2.5 * sin(t * 3)); p.rot('spine', -7 * jerk, 0, -3 * sin(t * 3)); p.rot('chest', -8 * jerk, 5 * sin(t * 3, 0.1) - 14 * sh, 4 * jerk);
    p.rot('head', -20 * jerk - 9 * sh - 14 * toss + 5 * mir, 6 * mir + 14 * sh, kf(t, [0.08, 0], [0.13, 9], [0.18, 9], [0.22, -8], [0.28, -8], [0.33, 0]) + 7 * sh - 10 * toss);
    const q = 1 - sh; armR(p, q); p.rot('armU.R', -38 * mir + 30 * sh, 10 * sh, -10 * mir - 14 * sh + 3 * sin(t * 3)); p.rot('armL.R', -52 * mir - 8 * sh + 5 * sin(t * 3, 0.3), 0, 0); p.rot('hand.R', -26 * fl * sh, -30 * mir - 20 * sh, -34 * fl * sh); // the shooing wrist
    armL(p); p.rot('armU.L', 0, 5 * sin(t * 3, 0.4), 6 * sin(t * 3, 0.2) + 12 * jerk); p.rot('armL.L', 0, 0, 5 * sin(t * 3, 0.05)); wing(p, 0.15 + 0.15 * sin(t * 3)); tails(p, c); coat(p, 0.06 + 0.04 * sin(t * 3)); heels(p, c, 0.5 + 0.5 * jerk);
    for (let i = 1; i <= 6; i++) p.rot('scB' + i, (i < 3 ? -46 : i < 5 ? -14 : 10) * yank, (i < 3 ? 16 : 6) * yank, 0);
    devil(p, c, { x: -0.3 + 0.36 * creep, z: -0.62 + 0.66 * creep, y: pos(sin(t * 18)) * 0.05 * (creep > 0.05 && creep < 0.98 ? 1 : 0) - 0.05 * yank, lean: 8 * creep - 26 * yank + 16 * pos(-creep) * 3, yaw: 10 * sin(t * 4), arm: reach, spin: 0.8 + yank * 0.6, s: 1 - 0.18 * pos(-creep) * 3 });
  }, { loop: true }),

  // bounding, almost skating: long flights between toes, blades trailing like oars
  run: clip(0.62, (p, t, c) => {
    gait(p, t, { stride: 3.9, lift: 0.34, bounce: 0.075, lean: 17, sway: 6, twist: 20, arm: 24, elbow: 14, duty: 0.27, crouch: 0.07 }); face(p, c);
    p.both('armU', 26, 16, 24); p.both('armL', 0, 0, 10); p.both('hand', 0, -50, 0); p.rot('armU.L', 0, 0, 12 + 6 * sin(t)); p.rot('chest', 0, 0, 3 * sin(t)); wing(p, 0.6 + 0.3 * sin(t * 2)); tails(p, c, 4, 0, 1.6); coat(p, 0.5 + 0.12 * sin(t * 2), 14); heels(p, c, 1.6);
    devil(p, c, { x: 0.28 + 0.14 * sin(t), z: -0.55 + 0.08 * sin(t * 2), y: 0.1 * Math.abs(sin(t)), lean: 24, spin: 1.8, arm: 0.5 });
  }, { loop: true, stride: 3.9 }),

  // right blade: wind from behind the hip, a flat cut that carries him onto the front toe
  attack1: clip(0.72, (p, t, c) => {
    const w = kf(t, [0, 0], [0.28, 1, 'out'], [0.42, 0, 'in3']), s = kf(t, [0.28, 0], [0.42, 1, 'in3'], [0.56, 1.1, 'out'], [1, 0]), g = 1 - Math.min(1, w + s);
    guard(p, g); p.pos('hips', 0, -0.06 * w - 0.13 * s, -0.08 * w + 0.2 * s); feet(p, 0.07, 0, -0.27 - 0.06 * s, -0.03, 0.05 * w, 0.22 + 0.24 * s); p.rot('foot.L', 26 * s, 34 - 20 * s, 0);
    p.rot('hips', 6 * s, -30 * w + 40 * s, 0); p.rot('spine', 6 * s, -22 * w + 20 * s, -5 * s); p.rot('chest', 4 * s - 6 * w, -26 * w + 24 * s, 7 * s); p.rot('neck', 0, 26 * w - 28 * s, 0); p.rot('head', -4 * s, 44 * w - 46 * s, 8 * s); face(p, c, 0, 1.2, 4 * s);
    armR(p, g); p.rot('armU.R', 10 * w - 8 * s, -44 * w + 62 * s, -42 * w - 46 * s); p.rot('armL.R', -46 * w - 4 * s, 20 * s, -4 * s); p.rot('hand.R', 0, 24 * w, 16 * w - 14 * s);
    armL(p, g); p.rot('armU.L', 10 * w + 20 * s, -30 * w + 46 * s, 22 * w + 46 * s); p.rot('armL.L', -50 * w - 12 * s, 0, 26 * s); wing(p, 0.9 * s); tails(p, c, 6 * s, -16 * w + 20 * s); coat(p, 0.5 * s); heels(p, c, 1 + s);
    devil(p, c, { x: 0.1 * s, z: 0.12 * s, lean: 14 * s - 8 * w, spin: 1.4 });
  }, { hit: 0.42 }),

  // left blade: a full pirouette on the front toe, the wing sleeve closing the door behind it
  attack2: clip(0.78, (p, t, c) => {
    const a = kf(t, [0, 0], [0.2, -26, 'out'], [0.48, 292, 'in'], [0.66, 374, 'out3'], [1, 360]), w = kf(t, [0, 0], [0.2, 1, 'out'], [0.3, 0]), m = kf(t, [0.16, 0], [0.34, 1], [0.62, 1], [0.92, 0]), g = 1 - Math.min(1, w + m);
    guard(p, g); p.rot('root', 0, a, 0); p.pos('hips', 0, -0.14 * w + 0.04 * m, 0.04 * m); p.ik('foot.R', 0.06 * m - 0.03 * (1 - m), 0, STEP * (1 - m)); p.ik('foot.L', -0.02 * m + 0.07, 0.36 * m, -STEP + 0.3 * m); p.rot('foot.L', 46 * m, 34 * g, 0); p.rot('foot.R', 10 * m, 0, 0);
    p.rot('hips', 0, -14 * w, -6 * m); p.rot('spine', 8 * w, -14 * w + 8 * m, -4 * m); p.rot('chest', -6 * m, -16 * w + 14 * m, 10 * m); p.rot('head', 4 * w, 30 * w + 26 * m, -8 * m); face(p, c, 0.5 * m, 1);
    armL(p, g); p.rot('armU.L', 0, 30 * w - 12 * m, 10 * w + 50 * m); p.rot('armL.L', -40 * w, 0, 8 * m); armR(p, g); p.rot('armU.R', -30 * w + 8 * m, 0, 20 * w - 30 * m); p.rot('armL.R', -60 * w - 74 * m, 0, 0); p.rot('hand.R', 0, 40 * m, 0);
    wing(p, 0.5 * w + 1.2 * m); tails(p, c, 8 * m, 0, 1.4); coat(p, 1.05 * m); heels(p, c, 1 + m); devil(p, c, { x: 0.2 * m, z: -0.1 * m, lean: -14 * m, spin: 1.6 });
  }, { hit: 0.48 }),

  // Zephyr Slash: coils like a spring, then the whole man becomes an arrow; skids out in a low lunge
  zephyrslash: clip(0.74, (p, t, c) => {
    const cr = kf(t, [0, 0], [0.12, 1, 'out'], [0.2, 0, 'in']), f = kf(t, [0.12, 0], [0.22, 1, 'out3'], [0.56, 1], [0.7, 0, 'in']), l = kf(t, [0.54, 0], [0.7, 1, 'out'], [0.82, 0.9], [1, 0]), g = 1 - Math.min(1, cr + f + l);
    guard(p, g); p.pos('hips', 0, -0.32 * cr - 0.2 * f - 0.36 * l, -0.1 * cr + 0.12 * f); p.rot('hips', 16 * cr + 62 * f + 6 * l, 20 * cr + 34 * l, 0); p.rot('spine', 16 * cr - 8 * f + 10 * l, 14 * cr, 0); p.rot('chest', 12 * cr - 16 * f - 6 * l, 12 * cr - 30 * l, 0); p.rot('neck', -10 * f, 0, 0); p.rot('head', -20 * cr - 40 * f - 6 * l, -40 * cr - 6 * l, 0); face(p, c, 0, 1.3, 3 * f);
    const s = 1 - f; p.ik('foot.L', 0.08 * s + 0.02 * f, 0.36 * f, (-STEP - 0.3 * l) * s - 0.86 * f); p.ik('foot.R', -0.03 * s, 0.24 * f, (STEP + 0.22 * l) * s - 0.62 * f); p.rot('foot.L', 74 * f + 30 * l, 30 * s, 0); p.rot('foot.R', 66 * f, 0, 0);
    const o = 1 - Math.min(1, cr + f + l); armR(p, o); armL(p, o); p.both('armU', 34 * cr + 10 * f + 34 * l, -20 * cr + 52 * f + 10 * l, 6 * cr + 50 * f + 34 * l); p.both('armL', -70 * cr - 6 * f - 10 * l, 0, 8 * f); p.both('hand', 0, -30 * cr, 10 * f);
    wing(p, 1.4 * f + 0.7 * l); tails(p, c, -10 * f + 8 * l, 0, 0.7 + f); coat(p, 0.3 * f + 0.9 * l, 20 * f); heels(p, c, 1 + 2 * f); devil(p, c, { x: 0.3 * f, z: -0.6 * f, y: 0.2 * f, lean: 40 * f, spin: 2.4, s: 1 - 0.3 * f });
  }, { hit: 0.2 }),

  // Cyclone Edge: deep plie, then three turns on one toe with both moons flat
  cycloneedge: clip(1.0, (p, t, c) => {
    const a = kf(t, [0, 0], [0.18, -50, 'out'], [0.42, 420, 'in'], [0.72, 1010, 'lin'], [0.9, 1080, 'out'], [1, 1080]), w = kf(t, [0, 0], [0.18, 1, 'out'], [0.28, 0]), m = kf(t, [0.16, 0], [0.32, 1], [0.76, 1], [0.94, 0]), g = 1 - Math.min(1, w + m), tl = 9 * m;
    guard(p, g); p.rot('root', 0, a, 0); p.pos('hips', 0.03 * m, -0.26 * w + 0.05 * m, 0); p.ik('foot.L', 0.07 - 0.12 * m, 0.03 * m, -STEP * (1 - m)); p.ik('foot.R', -0.03 - 0.2 * m, 0.3 * m, STEP * (1 - m) - 0.42 * m); p.rot('foot.L', 14 * m, 34 * g, 0); p.rot('foot.R', 60 * m, 0, 0);
    p.rot('hips', tl, -10 * w, 5 * m); p.rot('spine', 14 * w - 2 * m, -16 * w, -4 * m); p.rot('chest', 10 * w - 12 * m, -18 * w, -4 * m); p.rot('head', -14 * w - 4 * m, 34 * w + 20 * m, 6 * m); face(p, c, 0.7 * m, 0.8);
    armR(p, g); armL(p, g); p.both('armU', 10 * w, -34 * w + 14 * m, 4 * w + 50 * m); p.both('armL', -80 * w - 6 * m, 0, 4 * m); p.rot('armU.L', 0, 0, 14 * m); p.rot('armU.R', 0, 0, 12 * m); wing(p, 1.5 * m); tails(p, c, 10 * m, 0, 1.6); coat(p, 1.3 * m); heels(p, c, 2);
    devil(p, c, { x: 0.12 * m, z: -0.25 * m, lean: -10 * m, spin: 1 + 2 * m, s: 1 + 0.15 * m });
  }, { hit: 0.42 }),

  // Updraft: gathers the air off the floor in both hands and throws it at the sky
  updraft: clip(1.05, (p, t, c) => {
    const lo = kf(t, [0, 0], [0.28, 1, 'out'], [0.34, 1.04], [0.45, 0, 'in3']), up = kf(t, [0.34, 0], [0.47, 1, 'out3'], [0.74, 0.96], [1, 0]), g = 1 - Math.min(1, lo + up);
    guard(p, g); p.pos('hips', 0, -0.38 * lo + 0.1 * up, 0.04 * lo - 0.03 * up); p.ik('foot.L', 0.1 * lo + 0.02 * up + 0.07 * g, 0.07 * up, -0.12 * lo - STEP * g); p.ik('foot.R', -0.1 * lo - 0.03 * g + 0.03 * up, 0.46 * up, 0.12 * lo + STEP * g + 0.1 * up); p.rot('foot.L', 22 * up, 30 * g + 20 * lo, 0); p.rot('foot.R', 40 * up, -20 * lo, 0);
    p.rot('hips', 18 * lo - 4 * up, 0, 0); p.rot('spine', 30 * lo - 10 * up, 0, 5 * up); p.rot('chest', 24 * lo - 14 * up, 0, 5 * up); p.rot('neck', -10 * up - 12 * lo, 0, 0); p.rot('head', -44 * lo - 22 * up, 0, -4 * up); face(p, c, 0.4 * up, 1.4, 6 * up);
    armR(p, g); armL(p, g); p.both('armU', -14 * lo - 158 * up, 0, -26 * lo + 4 * up); p.both('armL', -20 * lo - 10 * up, 0, -10 * lo); p.both('hand', 20 * lo - 20 * up, -70 * lo - 80 * up, 0); wing(p, 0.3 * lo + 1.2 * up); tails(p, c, 30 * up - 8 * lo, 0, 1.4); coat(p, 1.35 * up); heels(p, c, 1 + 2 * up);
    devil(p, c, { y: 0.55 * up, x: 0.1 * lo, z: 0.1 * lo, spin: 1 + 2 * up, s: 1 - 0.2 * lo + 0.12 * up, arm: 0.9 * up });
  }, { hit: 0.46 }),

  // Wind Wall: draws the curtain. The wing sleeve crosses his chest and is swept wide in one long side lunge
  windwall: clip(1.05, (p, t, c) => {
    const w = kf(t, [0, 0], [0.3, 1, 'out'], [0.45, 0, 'in3']), s = kf(t, [0.3, 0], [0.46, 1, 'in3'], [0.62, 1.06, 'out'], [0.78, 1], [1, 0]), g = 1 - Math.min(1, w + s);
    guard(p, g); p.pos('hips', -0.1 * w + 0.2 * s, -0.07 * w - 0.2 * s, 0); p.ik('foot.L', 0.07 * g + 0.02 * w + 0.36 * s, 0.05 * w, -STEP * g); p.ik('foot.R', -0.03 * g - 0.06 * w - 0.28 * s, 0, STEP * g + 0.04 * w); p.rot('foot.L', 0, 34 * g + 40 * s, 0); p.rot('foot.R', 12 * s, -14 * s, 0);
    p.rot('hips', 0, -26 * w + 14 * s, 5 * s); p.rot('spine', 4 * w, -18 * w + 14 * s, 6 * w - 10 * s); p.rot('chest', -4 * s, -20 * w + 16 * s, 6 * w - 12 * s); p.rot('head', -6 * s, 24 * w - 14 * s, -8 * w + 16 * s); face(p, c, 0.3 * w, 1.2);
    armL(p, g); p.rot('armU.L', -14 * w, -96 * w + 14 * s, 38 * w + 58 * s); p.rot('armL.L', -26 * w, 0, 12 * w + 6 * s); p.rot('hand.L', 0, 0, 16 * s - 20 * w); armR(p, g); p.rot('armU.R', 32 * w + 40 * s, 0, 8 * w - 8 * s); p.rot('armL.R', -40 * w - 76 * s, 0, 26 * s); p.rot('hand.R', 0, 60 * s, 0);
    wing(p, -0.4 * w + 1.5 * s); tails(p, c, 6 * s, 26 * w - 34 * s); coat(p, 0.6 * s); heels(p, c, 1); devil(p, c, { x: 0.9 * s, z: 0.1 * w + 0.05 * s, y: 0.12 * Math.sin(pos(s) * Math.PI), roll: 26 * w - 20 * s, spin: 1.6 });
  }, { hit: 0.45 }),

  // Tailwind: moons whirl on his fingers, heels click in the air (if they are not already busy running)
  tailwind: clip(0.85, (p, t, c) => {
    const w = kf(t, [0, 0], [0.2, 1, 'out'], [0.32, 0, 'in']), u = kf(t, [0.18, 0], [0.36, 1, 'out3'], [0.62, 0.9], [0.94, 0]), hop = kf(t, [0.2, 0], [0.42, 1, 'out'], [0.66, 0, 'in']), ck = kf(t, [0.3, 0], [0.42, 1, 'out'], [0.47, 0.8], [0.52, 1], [0.64, 0]), ld = kf(t, [0.64, 0], [0.72, 1, 'out'], [0.95, 0]), g = 1 - Math.min(1, w + u);
    guard(p, g); p.pos('hips', -0.06 * hop, -0.2 * w + 0.36 * hop - 0.12 * ld, 0); p.ik('foot.L', 0.07 * g + 0.22 * ck, 0.42 * hop + 0.16 * ck, -STEP * g + 0.02); p.ik('foot.R', -0.03 * g + 0.4 * ck, 0.42 * hop + 0.06 * ck, STEP * g); p.rot('foot.L', 26 * hop, 0, -20 * ck); p.rot('foot.R', 26 * hop, 0, -34 * ck);
    p.rot('spine', 12 * w - 6 * u, 0, -6 * u); p.rot('chest', 14 * w - 16 * u, 0, -7 * u); p.rot('head', 10 * w - 18 * u, 8 * u, 10 * u); face(p, c, 0.9 * w + 0.5 * u, 1.3, 5 * u);
    armR(p, g); armL(p, g); p.both('armU', -46 * w - 24 * u, -34 * w + 10 * u, -14 * w + 74 * u); p.both('armL', -92 * w - 10 * u, 0, 22 * u); p.both('hand', 0, -50 * w, 14 * u); const sp = kf(t, [0.24, 0], [0.8, 720, 'out']); twirl(p, 'L', sp); twirl(p, 'R', sp);
    wing(p, 1.3 * u - 0.3 * w); tails(p, c, 14 * u, 0, 1.6); coat(p, 0.9 * hop + 0.2 * u); heels(p, c, 1 + 2 * u); devil(p, c, { y: 0.3 * hop, spin: 2.2, roll: 12 * u });
  }, { hit: 0.34, upper: true }),

  // Slipstream: the sleeve closes over his face like a curtain and opens on a man who is already elsewhere
  slipstream: clip(0.85, (p, t, c) => {
    const w = kf(t, [0, 0], [0.24, 1, 'out'], [0.34, 1], [0.44, 0, 'in3']), s = kf(t, [0.34, 0], [0.46, 1, 'out3'], [0.7, 1], [1, 0]), g = 1 - Math.min(1, w + s);
    guard(p, g); p.pos('hips', 0, -0.16 * w - 0.26 * s, -0.12 * w + 0.16 * s); feet(p, 0.07, 0, -STEP - 0.16 * s, -0.03, 0.06 * w, STEP - 0.1 * w + 0.24 * s); p.rot('foot.L', 24 * s, 34, 0); p.rot('hips', -4 * w + 14 * s, 38 * w - 14 * s, 0); p.rot('spine', 6 * w + 14 * s, 12 * w - 8 * s, 0); p.rot('chest', 10 * w + 4 * s, 10 * w - 12 * s, 0); p.rot('head', 16 * w - 22 * s, -46 * w + 24 * s, -10 * w); face(p, c, 0, 1.4);
    armL(p, g); p.rot('armU.L', -70 * w + 24 * s, -34 * w + 40 * s, 34 * w + 44 * s); p.rot('armL.L', -78 * w - 8 * s, 0, 14 * s); armR(p, g); p.rot('armU.R', 30 * w - 58 * s, -10 * w, -20 * w + 12 * s); p.rot('armL.R', -30 * w - 14 * s, 0, 0); p.rot('hand.R', 0, 70 * s, 0);
    wing(p, -0.7 * w + 1.4 * s); tails(p, c, 4 * s, 34 * w - 20 * s); coat(p, 0.4 * s - 0.1 * w); heels(p, c, 1.4); devil(p, c, { s: 1 - 0.9 * w * (1 - s), spin: 2, x: 0.7 * s, z: 0.1 * s });
  }, { hit: 0.44, upper: true }),

  // Eye of the Tempest: he bows to the fourth wind, very low. Then he lets go of the leash
  tempest: clip(1.6, (p, t, c) => {
    const b = kf(t, [0, 0], [0.18, 1, 'out'], [0.3, 1], [0.38, 0, 'in']), w = kf(t, [0.28, 0], [0.38, 1], [0.46, 0, 'in3']), s = kf(t, [0.38, 0], [0.47, 1, 'out3'], [0.8, 1], [1, 0]), g = 1 - Math.min(1, b + w + s), q = s * Math.sin(c.time * 46) * 0.9;
    const yaw = kf(t, [0.28, 0], [0.46, 360, 'io'], [1, 360]); p.rot('root', 0, yaw, 0);
    guard(p, g); p.pos('hips', 0, -0.2 * b - 0.05 * w - 0.12 * s, -0.12 * b - 0.02 * s); feet(p, 0.07 + 0.05 * s, 0.03 * w, -STEP * (1 - b) - 0.34 * b - 0.06 * s, -0.03 - 0.03 * s, 0.1 * w, STEP + 0.06 * b + 0.1 * s); p.rot('foot.L', 26 * b, 34, 0); p.rot('foot.R', -10 * b, 0, 0);
    p.rot('hips', 22 * b - 4 * s, 10 * b, 0); p.rot('spine', 26 * b - 8 * s + q, 6 * b, 0); p.rot('chest', 22 * b - 14 * s + q, 6 * b, 0); p.rot('neck', -12 * b, 0, 0); p.rot('head', -34 * b - 8 * s, -8 * b, 6 * b); face(p, c, b, 1.5, 9 * s);
    armR(p, g); p.rot('armU.R', -40 * b + 20 * w - 92 * s, 30 * b, 10 * b - 20 * w - 16 * s); p.rot('armL.R', -70 * b - 40 * w - 8 * s, 0, 0); p.rot('hand.R', 0, 40 * b + 60 * s, 0); armL(p, g); p.rot('armU.L', 40 * b + 10 * w - 104 * s, 30 * b, 60 * b + 30 * w + 20 * s); p.rot('armL.L', -6 * b - 40 * w - 10 * s, 0, 20 * b); p.rot('hand.L', 0, -60 * s, 0);
    wing(p, 0.7 * b + 1.6 * s); tails(p, c, 12 * s, 0, 1 + s); coat(p, 0.2 * b + 0.9 * w + 1.0 * s, 10 * s); heels(p, c, 1 + s); const go = kf(t, [0.36, 0], [0.52, 1, 'in']);
    devil(p, c, { x: 0.12 * b + 0.62 * go, z: 0.06 * b + 2.3 * go, s: (1 + 0.5 * b + 0.9 * w + 1.4 * go) * kf(t, [0.5, 1], [0.58, 0], [0.9, 0], [1, 1, 'back']), lean: 24 * b * (1 - go) + 14 * go, arm: 0.8 * b, spin: 1.2 });
  }, { hit: 0.48 }),

  hit: clip(0.28, (p, t, c) => { const k = kf(t, [0, 0], [0.24, 1, 'out'], [1, 0]); face(p, c, 0.7 * k, 1.5); p.rot('spine', -7 * k, 6 * k, 0); p.rot('chest', -13 * k, 12 * k, 5 * k); p.rot('head', -10 * k, -16 * k, -10 * k); p.both('armU', 10 * k, 0, 18 * k); p.pos('hips', 0, 0, -0.04 * k); }, { upper: true }),

  // all the winds are inside his head; the fourth laps him, delighted
  stun: clip(2.0, (p, t, c) => {
    breathe(p, c, 0.6); face(p, c, 0.45 + 0.2 * sin(t * 2), -0.6, 6); p.pos('hips', 0.06 * sin(t), -0.1 + 0.015 * cos(t * 2), 0.05 * cos(t)); feet(p, 0.05, 0, -0.06, -0.05, pos(sin(t * 2)) * 0.04, 0.08); p.rot('hips', 5 * cos(t), 0, -7 * sin(t)); p.rot('spine', 12 + 7 * cos(t), 0, 5 * sin(t)); p.rot('chest', 8, 10 * sin(t), -6 * sin(t)); p.rot('head', 16 + 10 * cos(t, -0.1), 14 * sin(t, -0.1), 16 * sin(t, -0.15));
    p.both('armU', -8, 0, -8 + 4 * sin(t * 2)); p.both('armL', -16, 0, 0); p.rot('armU.L', 0, 0, 14 * pos(sin(t))); p.rot('armU.R', 0, 0, 14 * pos(-sin(t)) * -1); tails(p, c, -6, 0, 0.5); const a = t * Math.PI * 2; devil(p, c, { x: 0.5 + 0.82 * Math.sin(a), z: 0.6 + 0.82 * Math.cos(a), y: 0.07 * Math.abs(sin(t * 3)), yaw: t * 360 + 90, spin: 1.5, arm: 0.6, roll: 10 });
  }, { loop: true }),

  // comes down the way leaves do: sideways, turning, in no hurry. The fourth wind sits on his chest and stops
  die: clip(2.6, (p, t, c) => {
    const lift = kf(t, [0, 0], [0.12, 0.16, 'out'], [0.62, 0, 'in']), f = kf(t, [0.05, 0], [0.62, 1, 'io']), a = kf(t, [0, 0], [0.62, 720, 'out'], [1, 720]), sw = Math.sin(t * 15) * kf(t, [0, 0], [0.15, 1], [0.6, 0]), end = kf(t, [0.56, 0], [0.66, 1, 'out']), th = kf(t, [0.62, 0], [0.655, 1, 'out'], [0.72, 0]);
    p.rot('root', 0, a, 0); p.pos('hips', 0.26 * sw, lift - 0.93 * f + 0.05 * th, 0.3 * f); p.rot('hips', -86 * f, 0, 26 * sw); p.rot('spine', 12 * f - 12 * end, 0, 10 * sw); p.rot('chest', -14 * f + 12 * end - 5 * th, 0, 8 * sw); p.rot('neck', -6 * f, 0, 0); p.rot('head', -10 * f + 6 * end, 34 * end, 8 * sw); face(p, c, kf(t, [0, 0.4], [0.3, 0.8], [0.62, 0.8], [0.7, 0.2], [0.78, 1]), 1.2, 4 * f);
    p.rot('legU.L', -18 * f - 34 * end, 0, 8 * f); p.rot('legL.L', 26 * f + 52 * end, 0, 0); p.rot('foot.L', 20 * f - 24 * end, 0, 0); p.rot('legU.R', 4 * f - 4 * end, 0, -10 * f); p.rot('legL.R', 40 * f * (1 - end) + 4 * end, 0, 0); p.rot('foot.R', 40 * f, 0, 0);
    p.both('armU', -30 * f + 34 * end, 0, 60 * f - 10 * end + 12 * th); p.both('armL', -20 * f + 14 * end, 0, 14 * f); p.both('hand', 0, 0, 10 * f); wing(p, 1.1 * f); tails(p, c, 26 * f * (1 - end), 0, 1.4 * (1 - end)); coat(p, 0.8 * f * (1 - end) + 0.1); heels(p, c, 1 - end);
    const j = kf(t, [0.68, 0], [0.8, 1, 'io']), sit = kf(t, [0.8, 0], [0.84, 1, 'out'], [0.92, 0]); devil(p, c, { x: 0.5 * j, z: 0.5 * j - 0.1 * (1 - j), y: 0.3 * j + 0.42 * Math.sin(j * Math.PI), s: 1 - 0.36 * j - 0.1 * sit, lean: 10 * (1 - j), yaw: 180 * j, spin: 1.2 - 0.95 * j });
  }),

  // plays to the gallery: turn, sweep, bow; the fourth wind bows too, to itself
  victory: clip(4, (p, t, c) => {
    const u = kf(t, [0, 0], [0.12, 1], [0.36, 1], [0.46, 0]), a = kf(t, [0.06, 0], [0.4, 360, 'io'], [1, 360]), b = kf(t, [0.44, 0], [0.56, 1, 'out'], [0.78, 1], [0.92, 0]), g = 1 - Math.min(1, u + b); breathe(p, c, 0.8); guard(p, g); p.rot('root', 0, a, 0);
    p.pos('hips', 0, 0.02 * u - 0.17 * b, -0.1 * b); feet(p, 0.07 * g + 0.04 * b, 0.03 * u, -STEP * g - 0.32 * b, -0.03, 0.28 * u, STEP * g + 0.2 * b - 0.14 * u); p.rot('foot.L', 12 * u + 24 * b, 34 * g + 30 * b, 0); p.rot('foot.R', 44 * u - 8 * b, 0, 0);
    p.rot('hips', 20 * b, 8 * b, 0); p.rot('spine', -6 * u + 24 * b, 0, 4 * u); p.rot('chest', -12 * u + 20 * b, 0, 4 * u); p.rot('neck', -16 * b, 0, 0); p.rot('head', -14 * u - 34 * b - 10 * kf(t, [0.62, 0], [0.68, 1], [0.74, 0]), 12 * u - 6 * b, 8 * u); /* a bow with the eyes on the audience: the crest stays swept back */ face(p, c, 0.8 * u + 0.6 * b, 1.4, 4 * u);
    armR(p, g); armL(p, g); p.rot('armU.R', -150 * u - 34 * b, 34 * b, -12 * u + 12 * b); p.rot('armL.R', -20 * u - 78 * b, 0, 0); p.rot('hand.R', 0, 50 * u + 40 * b, 0); p.rot('armU.L', -20 * u + 34 * b, 20 * u + 34 * b, 86 * u + 66 * b); p.rot('armL.L', 0, 0, 30 * u + 14 * b); twirl(p, 'R', kf(t, [0.1, 0], [0.42, 1080, 'io']));
    wing(p, 1.1 * u + 0.9 * b); tails(p, c, 10 * u, 0, 1.4); coat(p, 0.9 * u + 0.1 * b); heels(p, c, 1 + u); devil(p, c, { x: 0.05 + 0.1 * sin(t), y: 0.16 * Math.abs(sin(t * 3)) * u, lean: 34 * b, yaw: -40 * b, spin: 1.4, arm: 0.7 * b, s: 1 + 0.1 * u });
  }, { loop: true }),

  // the grand flourish, ruined by his own scarf
  taunt: clip(2.8, (p, t, c) => {
    const f = kf(t, [0, 0], [0.12, 1, 'out'], [0.26, 1], [0.36, 0]), b = kf(t, [0.24, 0], [0.38, 1, 'out'], [0.72, 1], [0.86, 0]), sl = kf(t, [0.4, 0], [0.475, 1, 'in'], [0.6, 1], [0.68, 0]), hd = kf(t, [0.47, 0], [0.49, 1, 'out3'], [0.56, 0.5], [0.66, 0.5], [0.7, -0.4], [0.76, 0]), g = 1 - Math.min(1, f + b);
    guard(p, g); p.pos('hips', 0, -0.03 * f - 0.18 * b, -0.12 * b); feet(p, 0.07, 0, -STEP - 0.12 * b, -0.03, 0.02 * f, STEP + 0.08 * b); p.rot('foot.L', 22 * b, 34, 0); p.rot('hips', 20 * b, 12 * b, 0); p.rot('spine', -5 * f + 24 * b - 6 * hd, 6 * b, 0); p.rot('chest', -9 * f + 20 * b - 6 * hd, 0, 0); p.rot('neck', -14 * b, 0, 0); p.rot('head', -10 * f - 34 * b - 6 * hd, -4 * b + 24 * hd, 8 * f - 16 * hd); face(p, c, kf(t, [0.26, 0], [0.36, 1], [0.48, 1], [0.5, 0], [0.56, 0.45], [0.7, 0.45], [0.75, 0]), 1.2 + 0.8 * pos(hd), kf(t, [0.62, 0], [0.66, 9], [0.72, 0]));
    const cir = t < 0.3 ? kf(t, [0, 0], [0.3, 1, 'lin']) : 1; armR(p, g); p.rot('armU.R', (-96 + 26 * Math.sin(cir * 12.6)) * f - 34 * b, 30 * b, (-10 + 26 * Math.cos(cir * 12.6)) * f + 12 * b); p.rot('armL.R', (-34 - 20 * Math.sin(cir * 12.6)) * f - 80 * b, 0, 0); p.rot('hand.R', 0, 60 * f + 40 * b, 0); twirl(p, 'R', kf(t, [0.02, 0], [0.34, 1080, 'io']));
    armL(p, g); p.rot('armU.L', 10 * f + 40 * b, 24 * f + 30 * b, 50 * f + 64 * b + 6 * hd); p.rot('armL.L', 0, 0, 30 * f + 14 * b); wing(p, 0.6 * f + 0.8 * b); tails(p, c, 6 * f, 0, 1.2); for (let i = 1; i <= 6; i++) p.rot('scA' + i, (i < 5 ? 42 : 24) * sl, (i < 3 ? 12 : -6) * sl, 0); coat(p, 0.2 * f + 0.1 * b); heels(p, c);
    const ha = kf(t, [0.5, 0], [0.56, 1], [0.84, 1], [0.92, 0]); devil(p, c, { x: 0.08 * ha, y: 0.13 * Math.abs(Math.sin(c.time * 11)) * ha, spin: 1 + ha, roll: 14 * Math.sin(c.time * 11) * ha, s: 1 + 0.08 * ha, arm: 0.6 * ha });
  }),

  // set down by three winds, one toe first
  spawn: clip(1.35, (p, t, c) => {
    const k = 1 - kf(t, [0, 0], [0.56, 1, 'out']), a = kf(t, [0, -540], [0.64, 0, 'out'], [1, 0]), l = kf(t, [0.5, 0], [0.62, 1, 'out'], [0.92, 0]), g = 1 - Math.min(1, pos(k * 1.4) + l * 0.4); p.rot('root', 0, a, 0); guard(p, g); p.pos('hips', 0.12 * Math.sin(k * 9) * k, 1.5 * k - 0.12 * l, 0);
    const y = 1.5 * k; p.ik('foot.L', 0.07 * g, y + 0.3 * pos(k), -STEP * g - 0.2 * k); p.ik('foot.R', -0.03 * g + 0.04 * k, y - 0.02 * k, STEP * g); p.rot('foot.R', 40 * Math.min(1, k * 2), 0, 0); p.rot('foot.L', 50 * Math.min(1, k * 2), 34 * g, 0); p.rot('spine', -6 * k + 8 * l, 0, 0); p.rot('chest', -10 * k + 6 * l, 0, 0); p.rot('head', 14 * k - 6 * l, 0, 0); face(p, c, Math.min(1, k * 2), 1.2);
    armR(p, g); armL(p, g); const o = 1 - g; p.both('armU', 0, 10 * o, 62 * o); p.both('armL', -8 * o, 0, 12 * o); wing(p, 1.3 * o); tails(p, c, 24 * k, 0, 1.4); coat(p, 1.2 * k + 0.4 * l); heels(p, c, 1 + 2 * k); devil(p, c, { x: -0.3 * k, z: -0.5 * k, s: kf(t, [0.5, 0], [0.78, 1, 'back']), spin: 1.6 }); p.rot('head', wob(c.time, 3) * 2, 0, 0);
  }),
};
