// Seraphine, Dawnvoice: grand opera. Breath in, chest rises, the arm sweeps, the note lands like a hammer.
import { breathe, clip, gait, kf, sin, type Clips } from '../lib';
import type { Pose } from '../../view/rig';

// ---- small quaternion kit: aim the chain and drop the pipes in model space, whatever the body does
type Q = number[]; const R = Math.PI / 360;
const mul = (a: Q, b: Q): Q => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
const eul = (x: number, y: number, z: number): Q => mul(mul([0, Math.sin(y * R), 0, Math.cos(y * R)], [Math.sin(x * R), 0, 0, Math.cos(x * R)]), [0, 0, Math.sin(z * R), Math.cos(z * R)]);
const inv = (q: Q): Q => [-q[0], -q[1], -q[2], q[3]];
const turn = (q: Q, v: number[]) => { const x = 2 * (q[1] * v[2] - q[2] * v[1]), y = 2 * (q[2] * v[0] - q[0] * v[2]), z = 2 * (q[0] * v[1] - q[1] * v[0]); return [v[0] + q[3] * x + q[1] * z - q[2] * y, v[1] + q[3] * y + q[2] * x - q[0] * z, v[2] + q[3] * z + q[0] * y - q[1] * x]; };
const at = (p: Pose, i: number): [Q, number[]] => {
  const b = p.m.bones[i], o = i * 4, u = i * 3, l = [p.q[o], p.q[o + 1], p.q[o + 2], p.q[o + 3]]; if (b.parent < 0) return [l, [b.pos[0] + p.t[u], b.pos[1] + p.t[u + 1], b.pos[2] + p.t[u + 2]]];
  const [q, x] = at(p, b.parent), a = p.m.bones[b.parent].pos, d = turn(q, [b.pos[0] - a[0] + p.t[u], b.pos[1] - a[1] + p.t[u + 1], b.pos[2] - a[2] + p.t[u + 2]]); return [mul(q, l), [x[0] + d[0], x[1] + d[1], x[2] + d[2]]];
};
/** censer chain: fwd 0 hangs, 90 straight ahead, 180 up, -90 behind; out = to her right; yaw = to her left; curl bends each link further forward; hang = censer stays upright */
const chain = (p: Pose, fwd: number, out = 0, yaw = 0, curl = 0, hang = 0) => {
  const i = p.m.bi['ch1']; if (i === undefined) return; const w = eul(-fwd, yaw, -out), l = mul(inv(at(p, p.m.bones[i].parent)[0]), w); for (let k = 0; k < 4; k++) p.q[i * 4 + k] = l[k];
  if (curl) for (let n = 2; n <= 5; n++) p.rot('ch' + n, -curl, 0, 0); if (hang) { const c = p.m.bi['censer'], h = inv(w), s = h[3] < 0 ? -hang : hang; for (let k = 0; k < 4; k++) p.q[c * 4 + k] = (k === 3 ? 1 - hang : 0) + h[k] * s; const n = Math.hypot(p.q[c * 4], p.q[c * 4 + 1], p.q[c * 4 + 2], p.q[c * 4 + 3]) || 1; for (let k = 0; k < 4; k++) p.q[c * 4 + k] /= n; }
};
/** let go of a bone and carry it to a spot in model space */
const place = (p: Pose, name: string, to: number[], e: number[], w: number) => {
  const i = p.m.bi[name]; if (i === undefined || w <= 0) return; const B = p.m.bones, a = B[i].parent, [q, x] = at(p, a), iq = inv(q), l = turn(iq, [to[0] - x[0], to[1] - x[1], to[2] - x[2]]), g = mul(iq, eul(e[0], e[1], e[2])), o = i * 4;
  for (let k = 0; k < 3; k++) p.t[i * 3 + k] += (l[k] - (B[i].pos[k] - B[a].pos[k]) - p.t[i * 3 + k]) * w; const s = p.q[o] * g[0] + p.q[o + 1] * g[1] + p.q[o + 2] * g[2] + p.q[o + 3] * g[3] < 0 ? -w : w; let n = 0;
  for (let k = 0; k < 4; k++) { p.q[o + k] = p.q[o + k] * (1 - w) + g[k] * s; n += p.q[o + k] ** 2; } n = Math.sqrt(n) || 1; for (let k = 0; k < 4; k++) p.q[o + k] /= n;
};

// ---- arms as named poses: upper arm, forearm, hand (x,y,z each, written for the left, mirrored for the right)
type Arm = number[];
const REST: Arm = [-12, -12, -6, -62, -14, -8, 10, -10, 8], HOLD: Arm = [-10, 4, 8, -50, 0, 0, 0, 0, 0], CONDUCT: Arm = [-23, -23, 13, -85, -15, -14, 41, -61, 28], SHUSH: Arm = [-17, -58, 17, -103, -16, -27, 14, -57, 44], PRAY: Arm = [-2, -51, -10, -81, -18, -12, -6, -73, 52],
  SWOON: Arm = [-24, -56, 74, -102, -8, -4, 18, 90, -50], BROW: Arm = [-38, -59, 43, -94, -21, -21, -1, -38, 37], POINT: Arm = [-80, -26, -4, -15, -9, -12, 22, 3, 10], DRAW: Arm = [14, -47, 68, -127, -12, -21, -1, 16, 43], OFFER: Arm = [-82, -7, 9, -63, 4, -14, -18, 98, -37], FLICK: Arm = [-32, -10, 8, -67, -1, -6, -4, 7, 16],
  UP: Arm = [-158, 0, 18, -16, 0, 0, 0, 0, 0], WIDE: Arm = [-6, 0, 50, -16, 0, 0, -8, 0, 12], VEE: Arm = [-14, 0, 94, -14, 0, 0, -10, 0, 14], BACKUP: Arm = [-132, 0, 34, -72, 0, 0, 0, 0, 0], SLAM: Arm = [-74, -10, -18, -8, 0, 0, 0, 0, 0], ACROSS: Arm = [-52, -48, -8, -58, -22, 0, 0, 0, 0], SWEPT: Arm = [-58, 44, 14, -10, 0, 0, 0, 0, 0],
  PULL: Arm = [-26, -16, 4, -102, -8, 0, 0, 0, 0], CROSS: Arm = [-22, -58, -6, -104, -12, 0, 0, 0, 0], GATHER: Arm = [2, 0, -12, -30, -22, -10, 0, 0, 0], TRAIL: Arm = [10, 0, 30, -36, 0, 0, 0, 0, 0], LOW: Arm = [2, 0, 42, -12, 0, 0, 0, 0, 0];
const arm = (p: Pose, s: 'L' | 'R', base: Arm, ...mix: [Arm, number][]) => {
  const k = s === 'L' ? 1 : -1; let r = 1; for (const [, w] of mix) r -= w; const a = base.map(v => v * Math.max(0, r)); for (const [A, w] of mix) for (let i = 0; i < 9; i++) a[i] += A[i] * w;
  p.rot('armU.' + s, a[0], a[1] * k, a[2] * k); p.rot('armL.' + s, a[3], a[4] * k, a[5] * k); p.rot('hand.' + s, a[6], a[7] * k, a[8] * k);
};
/** left hand: 0 = two fingers raised in blessing, 1 on `one` = index only, 1 on `open` = open hand, 1 on `fist` = closed */
const hand = (p: Pose, one = 0, open = 0, fist = 0) => { const c = 1 - open, curl = (f: string, k: number) => { p.rot(f, 0, 0, -74 * k); p.rot(f + '2', 0, 0, -88 * k); }; curl('finC', Math.max(c, fist)); p.rot('thumb', 0, -30 * Math.max(c, fist), -20 * Math.max(c, fist)); curl('finB', Math.max(one, fist)); curl('finA', fist); };

// ---- the organ on her back
const FA = [13, 39, 60, 77].map(a => a * Math.PI / 180), ORD: [number, 'L' | 'R'][] = [[4, 'L'], [3, 'L'], [2, 'L'], [1, 'L'], [1, 'R'], [2, 'R'], [3, 'R'], [4, 'R']];
const bump = (x: number) => (x <= 0 || x >= 1 ? 0 : Math.sin(Math.PI * Math.sqrt(x)));
/** one rank of pipes: pop = it sounds and jumps out along its own axis, tilt = out of line, back = leans back */
const rank = (p: Pose, g: number, s: 'L' | 'R', pop: number, tilt = 0, back = 0) => { const k = s === 'L' ? 1 : -1, b = `pipe${g}.${s}`; p.pos(b, Math.sin(FA[g - 1]) * k * pop * 0.1, Math.cos(FA[g - 1]) * pop * 0.1, 0).scl(b, 1 + 0.08 * pop).rot(b, -back, 0, -tilt * k); };
const fan = (p: Pose, open: number, back = 0) => [0.2, 0.5, 0.8, 1].forEach((k, i) => p.both('pipe' + (i + 1), -back, 0, -open * k));
/** ranks sound one after the other: x runs 0..8 from her left to her right */
const run8 = (p: Pose, x: number, amt = 1, w = 2) => ORD.forEach(([g, s], i) => rank(p, g, s, amt * bump((x - i) / w)));
/** outwards from the middle: x runs 0..4 */
const bloom = (p: Pose, x: number, amt = 1, w = 1.8) => { for (let g = 1; g < 5; g++) for (const s of ['L', 'R'] as const) rank(p, g, s, amt * bump((x - g + 1) / w)); };
const rattle = (p: Pose, time: number, amt: number) => ORD.forEach(([g, s], i) => rank(p, g, s, 0, amt * Math.sin(time * 47 + i * 2.3)));

// ---- face, breath, carriage
const eyes = (p: Pose, l = 0, r = l) => { p.rot('lid.L', 34 * (1 - l), 0, 0); p.rot('lid.R', 34 * (1 - r), 0, 0); };   // 0 closed, 1 open
const sing = (p: Pose, o: number) => { p.rot('jaw', 17 * o, 0, 0); p.pos('brow.L', 0, 0.009 * o, 0).pos('brow.R', 0, 0.009 * o, 0); };
const breath = (p: Pose, b: number) => { p.scl('bellows', 1 + 0.24 * b); p.rot('chest', -9 * b, 0, 0); p.rot('spine', -3 * b, 0, 0); p.both('clav', 0, 0, 7 * b); };
const poise = (p: Pose) => { p.rot('chest', -3, 0, 0); p.rot('head', -7, 0, 0); };                                     // chest out, chin up, always
const feet = (p: Pose, lz = 0, rz = 0, w = 0) => { p.ik('foot.L', w, 0, lz); p.ik('foot.R', -w, 0, rz); };

const own: Clips = {
  // she conducts a choir nobody else can hear; the smallest pipe squeaks; one eye opens; the pipe thinks again
  idle: clip(8, (p, t, c) => {
    const gl = kf(t, [0.5, 0], [0.535, 1, 'out5'], [0.765, 1], [0.83, 0]), con = kf(t, [0, 1], [0.455, 1], [0.475, 0, 'out'], [0.82, 0], [0.88, 1], [1, 1]), warn = kf(t, [0.6, 0], [0.65, 1, 'back'], [0.76, 1], [0.84, 0]), b = t * 8;
    breathe(p, c, 1, 0.25); poise(p); eyes(p, gl, 0); p.pos('hips', 0.028 * sin(t * 2), 0, 0); p.rot('hips', 0, 4, -2 * sin(t * 2)); p.rot('spine', 0, 0, 2.5 * sin(t * 2)); p.scl('bellows', 1 + 0.08 * sin(t * 4));
    arm(p, 'L', CONDUCT, [FLICK, 0.55 * warn]); hand(p); p.rot('armU.L', -8 * con * Math.cos(b * Math.PI * 2), 13 * con * sin(b / 2) + 26 * warn, 0); p.rot('armL.L', 12 * con * Math.cos(b * Math.PI * 2 - 0.5), 0, 5 * con * sin(b / 2)); p.rot('hand.L', 14 * con * Math.cos(b * Math.PI * 2 - 1.1), 0, 0);
    arm(p, 'R', HOLD); p.rot('armU.R', 2 * sin(t * 4), 0, 0); chain(p, 7 * sin(t * 4), 3 + 2 * sin(t * 4, 0.25), 0, 1.5 * sin(t * 4, -0.1));
    p.rot('head', 2.5 * sin(t * 4) * con + 11 * gl + 7 * bump((t - 0.77) / 0.05), 5 * sin(t * 2) * con + 40 * gl, 3 * sin(t * 2) * con - 7 * gl); p.rot('neck', 0, 9 * gl, 0); p.rot('chest', 0, 7 * gl, 0); p.rot('brow.L', 0, 0, 14 * gl); p.pos('brow.R', 0, -0.006 * gl, 0); sing(p, 0.12 * con * (1 + sin(b)));
    const tune = [0, 2, 5, 3, 6, 4, 1, 7], n = Math.floor(b) % 8, [g, s] = ORD[tune[n]]; if (con > 0.9) rank(p, g, s, 0.8 * bump((b % 1) * 1.5));
    const sq = kf(t, [0.452, 0], [0.466, 1, 'out'], [0.5, 0.75], [0.655, 0.75], [0.7, -0.2, 'io'], [0.735, 0, 'out']); rank(p, 4, 'L', 0.7 * bump((t - 0.452) / 0.03) + 0.5 * bump((t - 0.735) / 0.03), sq * (-26 + 5 * Math.sin(c.time * 55) * (t < 0.67 ? 1 : 0)));   // squeak, tremble, back in line, a small correct note
  }, { loop: true }),

  // skirts in one hand, censer trailing: she does not run, she makes an entrance quickly
  run: clip(0.8, (p, t) => {
    gait(p, t, { stride: 3.0, lift: 0.17, bounce: 0.035, lean: 12, sway: 5, twist: 10, arm: 0, elbow: 0, duty: 0.42 }); p.rot('chest', -5, 0, 0); p.rot('head', -4, 0, 0); eyes(p);
    arm(p, 'L', GATHER); hand(p, 0, 0, 0.8); p.rot('armU.L', 5 * sin(t * 2), 0, 0); arm(p, 'R', TRAIL); p.rot('armU.R', 5 * sin(t * 2, 0.2), 0, 0); chain(p, -48 + 8 * sin(t * 2), 24, 0, -5);
    fan(p, -20, 13); rattle(p, t * 0.8, 1.2); p.rot('train1', 20 + 5 * sin(t * 2), 5 * sin(t), 0); p.rot('train2', 8 * sin(t * 2, -0.15), 0, 0); p.rot('stole1', -18 + 7 * sin(t * 2, 0.1), 0, 0); p.scl('bellows', 1 + 0.1 * sin(t * 2));
  }, { loop: true, stride: 3.0 }),

  attack1: clip(0.95, (p, t) => { // the full circle: censer up behind her, over the top, down like a verdict
    const b = kf(t, [0, 0], [0.3, 1, 'out'], [0.45, 0, 'in3']), h = kf(t, [0.31, 0], [0.45, 1, 'in3'], [0.64, 0.92], [1, 0]);
    poise(p); eyes(p); feet(p, 0.22 * h, -0.14 * h, 0.03); p.pos('hips', 0, -0.03 - 0.06 * h + 0.02 * b, 0.14 * h - 0.07 * b); p.rot('hips', 5 * h, 14 * h - 18 * b, 0); p.rot('spine', 10 * h - 6 * b, 16 * h - 20 * b, 0); p.rot('chest', 9 * h, 14 * h - 18 * b, 0); p.rot('head', -8 * h - 4 * b, 34 * b - 32 * h, 0); breath(p, b);
    arm(p, 'R', HOLD, [BACKUP, b], [SLAM, h]); p.rot('clav.R', 0, 0, -14 * b); arm(p, 'L', REST, [POINT, 0.7 * b], [WIDE, h]); hand(p, 0, h); sing(p, h);
    chain(p, kf(t, [0, 0], [0.28, -112, 'out'], [0.45, -284, 'in3'], [0.56, -336, 'out'], [0.76, -374], [1, -360]), 5, 0, -8 * b); fan(p, 9 * h - 8 * b); bloom(p, (t - 0.42) * 16, h);
  }, { hit: 0.45 }),

  attack2: clip(0.95, (p, t) => { // the backhand: across the body and wide, as if clearing a stage
    const b = kf(t, [0, 0], [0.3, 1, 'out'], [0.45, 0, 'in3']), h = kf(t, [0.31, 0], [0.45, 1, 'in3'], [0.64, 0.92], [1, 0]);
    poise(p); eyes(p); feet(p, -0.12 * h, 0.2 * h, 0.03); p.pos('hips', 0, -0.03 - 0.05 * b - 0.03 * h, 0.1 * h - 0.04 * b); p.rot('hips', 0, 18 * b - 16 * h, 0); p.rot('spine', 4 * b, 22 * b - 20 * h, 0); p.rot('chest', 4 * b - 4 * h, 20 * b - 18 * h, 0); p.rot('head', -3 * h, 42 * h - 44 * b, 0); breath(p, b);
    arm(p, 'R', HOLD, [ACROSS, b], [SWEPT, h]); arm(p, 'L', REST, [CROSS, 0.6 * b], [LOW, h]); hand(p, 0, h); sing(p, 0.8 * h);
    chain(p, kf(t, [0, 0], [0.28, 64, 'out'], [0.45, 86, 'in3'], [0.62, 62], [0.82, -14], [1, 0]), 0, kf(t, [0, 0], [0.28, 104, 'out'], [0.45, -6, 'in3'], [0.6, -84, 'out'], [0.8, -20], [1, 0]), -6 * b); fan(p, 8 * h - 6 * b); run8(p, (t - 0.4) * 22, h);
  }, { hit: 0.45 }),

  // Lance of Aurum: breath in, two fingers drawn back past the cheek, and the note goes where they point
  aurumlance: clip(1.05, (p, t, c) => {
    const b = kf(t, [0, 0], [0.3, 1, 'out'], [0.42, 0, 'in3']), h = kf(t, [0.31, 0], [0.42, 1, 'in3'], [0.72, 1], [1, 0]), v = h * Math.sin(c.time * 50) * 0.7;
    poise(p); eyes(p); feet(p, 0.26 * h, -0.12 * h, 0.02); p.pos('hips', 0, 0.02 * b - 0.05 * h, 0.13 * h - 0.06 * b); p.rot('hips', 0, 12 * b - 12 * h, 0); p.rot('spine', 5 * h, 10 * b - 10 * h, 0); p.rot('chest', 3 * h - 6 * b + v, 14 * b - 12 * h, 0); p.rot('head', -10 * b - 3 * h, 28 * h - 26 * b, 0); breath(p, b);
    arm(p, 'L', REST, [DRAW, b], [POINT, h]); hand(p); arm(p, 'R', HOLD, [LOW, h]); p.rot('armU.R', 16 * h, 0, 0); chain(p, -14 * b - 26 * h, 10 * h); sing(p, h); fan(p, -30 * b + 5 * h); if (h > 0) bloom(p, 1 + (t - 0.42) * 9, 1.2 * h, 2.6);
  }, { hit: 0.42, upper: true }),

  // Censer Burst: two turns overhead, then the whole cathedral leaves her hand
  censerburst: clip(1.15, (p, t) => {
    const w = kf(t, [0, 0], [0.16, 1, 'out'], [0.4, 1], [0.5, 0, 'in3']), h = kf(t, [0.4, 0], [0.5, 1, 'in3'], [0.7, 1], [1, 0]), a = kf(t, [0, 0], [0.13, -70, 'in'], [0.42, -700, 'lin'], [0.5, -720, 'out']);
    poise(p); eyes(p); feet(p, 0.24 * h, -0.14 * h, 0.05); p.pos('hips', 0.02 * w * Math.sin(a * 2 * R), 0.02 * w - 0.08 * h, 0.15 * h - 0.05 * w); p.rot('hips', 3 * h, 16 * h - 12 * w, 0); p.rot('spine', 12 * h - 6 * w, 14 * h - 10 * w, 4 * w * Math.cos(a * 2 * R)); p.rot('chest', 12 * h - 6 * w, 14 * h - 10 * w, 0); p.rot('head', -14 * h - 2 * w, 18 * w - 34 * h, 0); breath(p, w);
    arm(p, 'R', HOLD, [UP, w], [SLAM, h]); p.rot('clav.R', 0, 0, -16 * w); arm(p, 'L', REST, [WIDE, w], [LOW, h]); hand(p, 0, Math.max(w, h)); sing(p, h);
    chain(p, kf(t, [0, 0], [0.16, 94, 'out'], [0.4, 100], [0.5, 82, 'in3'], [0.62, 46], [0.8, -16], [1, 0]), 0, a, 4 * w); p.scl('censer', kf(t, [0.5, 1], [0.525, 0.001, 'lin'], [0.8, 0.001], [0.9, 1, 'back'])); fan(p, 12 * w); run8(p, t * 20, 0.7 * w);
  }, { hit: 0.5, upper: true }),

  // Choir of Chains: both hands climb the bell rope, then she pulls with the whole congregation
  choirchains: clip(1.2, (p, t) => {
    const b = kf(t, [0, 0], [0.32, 1, 'out'], [0.45, 0, 'in3']), h = kf(t, [0.33, 0], [0.46, 1, 'in3'], [0.72, 0.95], [1, 0]);
    poise(p); eyes(p); feet(p, 0.1 * h, -0.12 * h, 0.05 + 0.05 * h); p.pos('hips', 0, 0.035 * b - 0.2 * h, 0.02 * h); p.rot('spine', 16 * h - 6 * b, 0, 0); p.rot('chest', 14 * h - 8 * b, 0, 0); p.rot('head', -16 * b - 20 * h, 0, 0); breath(p, b); p.rot('foot.L', 16 * b, 0, 0); p.rot('foot.R', 16 * b, 0, 0);
    arm(p, 'L', REST, [UP, b], [PULL, h]); arm(p, 'R', HOLD, [UP, b], [PULL, h]); p.both('clav', 0, 0, 16 * b - 6 * h); hand(p, 0, 0, Math.max(b, h)); chain(p, kf(t, [0, 0], [0.3, 14], [0.46, -44, 'in3'], [0.62, 30, 'out'], [0.82, -10], [1, 0]), 12 * h); sing(p, 0.8 * h);
    fan(p, 20 * h - 22 * b, 4 * h); for (const s of ['L', 'R'] as const) rank(p, 2, s, 1.5 * bump((t - 0.44) * 4)), rank(p, 4, s, bump((t - 0.5) * 4));
  }, { hit: 0.46 }),

  // Sanctified Ground: a slow pirouette, the censer drawing the circle for her, and a curtsey to seal it
  sanctified: clip(1.3, (p, t) => {
    const a = kf(t, [0, 0], [0.14, -30, 'out'], [0.62, 366, 'io'], [0.78, 360, 'out'], [1, 360]), m = kf(t, [0.05, 0], [0.24, 1], [0.54, 1], [0.76, 0]), k = kf(t, [0.56, 0], [0.74, 1], [0.82, 1], [1, 0]);
    poise(p); eyes(p); p.rot('root', 0, a, 0); p.pos('hips', 0, -0.05 * m - 0.17 * k, 0); feet(p, 0.1 * k, -0.24 * k, 0.03); p.rot('spine', 12 * k, 0, 5 * m); p.rot('chest', 10 * k - 5 * m, 0, 4 * m); p.rot('head', 22 * k - 6 * m, -14 * m, 0); breath(p, m * 0.7);
    arm(p, 'R', HOLD, [LOW, m], [WIDE, 0.8 * k]); arm(p, 'L', REST, [UP, m], [CROSS, k]); p.rot('armL.L', -26 * m, 0, 0); hand(p, 0, m); chain(p, 0, 72 * m + 14 * k, a - 26 * m, 0); sing(p, 0.7 * m); fan(p, 14 * m - 12 * k); run8(p, (t - 0.12) * 17, 1);
    p.rot('train1', 10 * m, -30 * m, 0);
  }, { hit: 0.46 }),

  // Benediction: two fingers to the brow, then the verse is let go upwards
  benediction: clip(1.15, (p, t) => {
    const b = kf(t, [0, 0], [0.24, 1, 'out'], [0.38, 0, 'io']), h = kf(t, [0.24, 0], [0.4, 1, 'back'], [0.7, 1], [1, 0]);
    poise(p); eyes(p); p.pos('hips', 0, 0.02 * h - 0.04 * b, 0); p.rot('spine', 6 * b - 4 * h, 0, 0); p.rot('chest', 8 * b - 7 * h, 8 * h, 0); p.rot('head', 24 * b - 9 * h, 8 * b + 14 * h, 0); breath(p, h * 0.8);
    arm(p, 'L', REST, [BROW, b], [OFFER, h]); hand(p, 0, Math.max(0, h)); arm(p, 'R', HOLD, [PRAY, 0.5 * b], [LOW, 0.5 * h]); chain(p, 10 * sin(t), 6 * h); sing(p, 0.6 * h); fan(p, -14 * b + 12 * h); bloom(p, (t - 0.26) * 9, 1.1);
  }, { hit: 0.38, upper: true }),

  // Litany of Zeal: the fast one. The censer is a wheel and nobody is counting bars any more
  litany: clip(1.15, (p, t, c) => {
    const m = kf(t, [0, 0], [0.24, 1, 'out'], [0.72, 1], [1, 0]), v = m * Math.sin(c.time * 40) * 0.8;
    poise(p); eyes(p, 0.6 * m); p.pos('hips', 0, 0.03 * m, 0); p.rot('hips', 0, 10 * m, 0); p.rot('spine', -4 * m, 6 * m, 0); p.rot('chest', -9 * m + v, 8 * m, v); p.rot('head', -16 * m, -14 * m + v, 0); breath(p, m * 0.6);
    arm(p, 'L', REST, [UP, m]); hand(p); arm(p, 'R', HOLD, [[-52, 20, 34, -34, 0, 0, 0, 0, 0], m]); chain(p, kf(t, [0, 0], [0.12, 40, 'in'], [0.78, -1060, 'lin'], [1, -1080, 'out']), 8 * m, -14 * m, 0); sing(p, m); fan(p, 10 * m + v * 2); run8(p, (t * 30) % 10, m);
  }, { hit: 0.36, upper: true }),

  // Judgement Choir: folded small, then every pipe, both arms and, for once, both eyes
  judgement: clip(2.6, (p, t, c) => {
    const b = kf(t, [0, 0], [0.17, 1, 'out'], [0.23, 1], [0.3, 0, 'in3']), h = kf(t, [0.22, 0], [0.31, 1, 'back'], [0.82, 1], [1, 0]), v = Math.max(0, h) * Math.sin(c.time * 36) * 0.9, sw = kf(t, [0.3, 0], [0.82, 1, 'lin'], [1, 1]);
    poise(p); eyes(p, kf(t, [0.24, 0], [0.3, 1.15, 'out'], [0.8, 1.15], [0.9, 0])); feet(p, 0.12 * h, -0.14 * h, 0.03 + 0.05 * h); p.pos('hips', 0, 0.035 * h - 0.12 * b, 0.03 * h); p.rot('spine', 14 * b - 6 * h, 0, 0); p.rot('chest', 16 * b - 11 * h + v, 12 * sin(sw) * h, 0); p.rot('head', 24 * b - 14 * h + v, 10 * sin(sw) * h, 0); breath(p, h);
    arm(p, 'L', REST, [CROSS, b], [VEE, h]); arm(p, 'R', HOLD, [CROSS, b], [VEE, h]); p.rot('armU.L', 0, 0, 5 * h * sin(sw * 2) + v); p.rot('armU.R', 0, 0, 5 * h * sin(sw * 2) - v); hand(p, 0, h, b * 0.7); chain(p, 16 * b + 12 * h * sin(sw * 3), 14 * h + 6 * h * sin(sw * 3, 0.25)); sing(p, 1.15 * Math.max(0, h));
    fan(p, 24 * h - 44 * b + v, 5 * h); run8(p, sw * 9, 1.7 * Math.max(0, h), 1.8); p.rot('train1', 10 * h, 0, 0);
  }, { hit: 0.3, upper: true }),

  hit: clip(0.32, (p, t, c) => { const k = kf(t, [0, 0], [0.22, 1, 'out'], [1, 0]); p.rot('chest', -10 * k, 9 * k, 0); p.rot('head', -6 * k, -14 * k, 6 * k); p.both('armU', 6 * k, 0, 12 * k); p.rot('lid.L', -34 * k, 0, 0); p.rot('brow.L', 0, 0, 12 * k); rattle(p, c.time, 5 * k); }, { upper: true }),   // one eye: who dares

  stun: clip(1.8, (p, t, c) => { // the back of the hand to the brow: a proper swoon
    breathe(p, c, 0.6); eyes(p, 0.25 + 0.2 * sin(t * 2), 0); p.pos('hips', 0.04 * sin(t), -0.1, 0); p.rot('hips', 0, 0, -3 * sin(t)); p.rot('spine', -5, 6 * sin(t), 5 * sin(t)); p.rot('chest', -8, 0, 7 * sin(t, 0.06)); p.rot('head', -8, 12 * sin(t, 0.2), 14 + 6 * sin(t)); arm(p, 'L', SWOON); hand(p, 0, 1); arm(p, 'R', [6, 0, 2, -14, 0, 0, 0, 0, 0]); chain(p, 12 * sin(t), 10 + 6 * sin(t, 0.25));
    sing(p, 0.35); fan(p, 16 + 3 * sin(t)); ORD.forEach(([g, s], i) => rank(p, g, s, 0, 7 * sin(t, i * 0.31)));
  }, { loop: true }),

  // the pipes leave her one by one; she kneels, folds her hands, and lets the last chord finish without her
  die: clip(3, (p, t) => {
    const kn = kf(t, [0.16, 0], [0.42, 1, 'io']), fo = kf(t, [0.36, 0], [0.6, 1, 'io']), bow = kf(t, [0.62, 0], [0.88, 1, 'io']), st = kf(t, [0, 0], [0.06, 1, 'out'], [0.2, 0]);
    eyes(p, 0.9 * st, 0.9 * st); p.rot('chest', -8 * st - 3 * (1 - bow), 0, 0); p.pos('hips', 0, -0.525 * kn, 0.05 * kn - 0.05 * st); p.ik('foot.L', 0, -0.02 * kn, -0.42 * kn); p.ik('foot.R', 0, -0.02 * kn, -0.42 * kn); p.rot('foot.L', 64 * kn, 0, 0); p.rot('foot.R', 64 * kn, 0, 0);
    p.rot('spine', 9 * bow, 0, 0); p.rot('chest', 13 * bow, 0, 0); p.rot('neck', 12 * bow, 0, 0); p.rot('head', -7 - 14 * st + 36 * bow, 0, 0); arm(p, 'L', REST, [CROSS, 0.8 * st], [PRAY, fo]); arm(p, 'R', HOLD, [WIDE, 0.4 * st], [PRAY, fo]); hand(p, 0, fo); sing(p, 0.5 * st);
    chain(p, 56 * fo, 34 * fo + 8 * st, 0, 0, fo); p.rot('train1', 36 * kn, 0, 0); p.rot('stole2', -58 * kn, 0, 0); p.scl('bellows', 1 - 0.3 * bow);
    const go: [number, 'L' | 'R', number][] = [[4, 'L', 0.05], [4, 'R', 0.12], [3, 'R', 0.2], [3, 'L', 0.27], [2, 'R', 0.35], [2, 'L', 0.43], [1, 'L', 0.52], [1, 'R', 0.64]];
    for (const [g, s, t0] of go) { const k = s === 'L' ? 1 : -1, w = kf(t, [t0, 0], [t0 + 0.24, 1, 'bounce']), sl = kf(t, [t0 - 0.04, 0], [t0, 1, 'in']); if (w <= 0) rank(p, g, s, 0, 10 * sl, -6 * sl); else place(p, `pipe${g}.${s}`, [k * (0.12 + 0.13 * g), 0.1 + 0.02 * (g % 2), -0.62 + 0.07 * g], [-83, k * (4 - 3 * g), 0], w); }
  }),

  victory: clip(3.8, (p, t, c) => { // one last note, then she accepts the applause that is clearly happening
    const h = kf(t, [0, 0], [0.1, 1, 'back'], [0.46, 1], [0.56, 0]), k = kf(t, [0.52, 0], [0.68, 1], [0.8, 1], [0.94, 0]), v = Math.max(0, h) * Math.sin(c.time * 34) * 0.8;
    poise(p); eyes(p); feet(p, 0.1 * k, -0.28 * k, 0.03); p.pos('hips', 0, 0.02 * h - 0.24 * k, 0); p.rot('spine', 16 * k - 4 * h, 0, 0); p.rot('chest', 14 * k - 9 * h + v, 0, 0); p.rot('head', 20 * k - 11 * h + v, 8 * sin(t * 2) * h, 0); breath(p, h);
    arm(p, 'L', REST, [VEE, h], [CROSS, k]); arm(p, 'R', HOLD, [VEE, h], [WIDE, k]); hand(p, 0, Math.max(0, h, k)); chain(p, 14 * sin(t * 4) * h, 12 * h + 10 * k); sing(p, Math.max(0, h)); fan(p, 20 * h - 14 * k, 6 * k); if (t < 0.5) run8(p, t * 40 - (t > 0.25 ? 10 : 0), 1.3); else bloom(p, (t - 0.82) * 30, 1);
  }, { loop: true }),

  taunt: clip(2.4, (p, t) => { // finger to the lips; then the hand that ends careers
    const a = kf(t, [0, 0], [0.14, 1, 'out'], [0.5, 1], [0.6, 0]), d = kf(t, [0.52, 0], [0.62, 1, 'back'], [0.86, 1], [1, 0]), f = bump((t - 0.6) / 0.12) + bump((t - 0.73) / 0.12);
    poise(p); eyes(p, kf(t, [0.16, 0], [0.22, 1, 'out'], [0.5, 1], [0.58, 0]), 0); p.rot('spine', 5 * a, 0, 0); p.rot('chest', 7 * a - 6 * d, 10 * d, 0); p.rot('head', 9 * a - 13 * d, 4 * a - 38 * d, -5 * a + 6 * d); p.rot('brow.L', 0, 0, 13 * a);
    arm(p, 'L', REST, [SHUSH, a], [FLICK, d]); p.rot('armL.L', 14 * f - 10 * d, 0, 0); p.rot('hand.L', -46 * d + 72 * f, 0, 0); hand(p, a, d); arm(p, 'R', HOLD); chain(p, 6 * sin(t * 2), 4); fan(p, -10 * a + 6 * d); rank(p, 4, 'R', bump((t - 0.62) / 0.1)); rank(p, 4, 'L', bump((t - 0.75) / 0.1));
  }, { upper: true }),

  spawn: clip(1.5, (p, t) => { // up out of a curtsey while the organ unfolds behind her
    const k = 1 - kf(t, [0, 0], [0.5, 1, 'io']), h = kf(t, [0.42, 0], [0.62, 1, 'back'], [0.8, 1], [1, 0]);
    poise(p); eyes(p); feet(p, 0.08 * k, -0.24 * k, 0.03); p.pos('hips', 0, -0.28 * k, 0); p.rot('spine', 22 * k - 4 * h, 0, 0); p.rot('chest', 18 * k - 7 * h, 0, 0); p.rot('head', 28 * k - 8 * h, 0, 0); breath(p, h);
    arm(p, 'L', REST, [CROSS, k], [WIDE, h]); arm(p, 'R', HOLD, [LOW, k], [WIDE, h]); hand(p, 0, Math.max(0, h)); chain(p, -16 * k + 14 * h, 10 * h); sing(p, 0.8 * Math.max(0, h)); fan(p, -36 * k + 14 * h);
    ORD.forEach(([g, s], i) => { const n = Math.abs(i - 3.5) - 0.5, w = kf(t, [0.08 + n * 0.09, 0.05], [0.28 + n * 0.09, 1, 'back']); p.scl(`pipe${g}.${s}`, w); });
  }),
};
export const clips: Clips = { ...own };
