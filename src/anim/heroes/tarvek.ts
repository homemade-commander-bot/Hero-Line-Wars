// Tarvek, the Wallwright: brisk, fussy, precise with his hands and hopeless with violence (he shuts his eyes when he hits things).
import { breathe, clip, gait, kf, lerp, sin, wob, type Clip, type ClipCtx, type Clips, type Key } from '../lib';
import type { Pose } from '../../view/rig';

type V = [number, number, number];
type Show = Record<string, number>;
const PROPS = ['tool', 'toolP', 'bp', 'frost', 'crankB', 'bucket', 'wire.L', 'wire.R', 'match', 'flag1'];
const REST: Record<string, V> = { bp: [0, 1.68, 0.9], crankB: [0.4, 1, 0.92], bucket: [-0.35, 0.95, 0.92], frost: [0, 0, 0.9], toolP: [-1, 0, 0.35], mug: [-0.262, 0.76, 0.3] };
const TOP: V = [-0.62, 0.98, 0.2];                                             // where his hand is when it holds the planted tool
const onTool = (p: Pose, w: number) => { if (w > 0.001) p.hold('hand.R', 'toolP', -1, 0.93, 0.35, w); };   // and holds it, below the head

/** clip that keeps the candle, crane and hidden props in order. fn returns the props on show (default: tool in hand) */
const mk = (dur: number, fn: (p: Pose, t: number, c: ClipCtx) => Show | void, o: Partial<Clip> = {}) => clip(dur, (p, t, c) => {
  const on = (fn(p, t, c) || { tool: 1 }) as Show; for (const b of PROPS) p.scl(b, Math.max(0.001, on[b] ?? 0));
  const f = wob(c.time * 3, 2); p.rot('flame', f * 9, 0, wob(c.time * 3.4, 5) * 11); p.rot('crane1', 0, 3 * wob(c.time * 0.5, 7), 0); p.rot('crane2', 0, 0, 1.6 * wob(c.time * 0.7, 3));
}, o);
const put = (p: Pose, b: string, x: number, y: number, z: number, rx = 0, ry = 0, rz = 0) => { const r = REST[b]; p.pos(b, x - r[0], y - r[1], z - r[2]); p.rot(b, rx, ry, rz); };
const reach = (p: Pose, s: 'L' | 'R', v: V, on = 'chest') => p.hold('hand.' + s, on, v[0], v[1], v[2]);
/** a hand or prop path: [time, x, y, z, easing?] */
const path = (t: number, ...k: [number, number, number, number, string?][]): V => [1, 2, 3].map(i => kf(t, ...k.map(q => [q[0], q[i], q[4]] as Key))) as V;
const eyes = (p: Pose, l: number, r = l) => { p.rot('lid.L', 44 * l, 0, 0); p.rot('lid.R', 44 * r, 0, 0); };   // 0 open, 1 shut
const blink = (time: number) => { const u = time % 2.9; return u < 0.15 ? Math.sin(u / 0.15 * Math.PI) : 0; };
const brow = (p: Pose, up: number, frown = 0) => { p.pos('brow.L', 0, up * 0.022, 0).pos('brow.R', 0, up * 0.022, 0); p.both('brow', 0, 0, frown * 16); };
const plant = (p: Pose, lean = 0) => put(p, 'toolP', -0.66, 0, 0.17, 0, -100, lean);
const feet = (p: Pose, lx = 0, ly = 0, lz = 0, rx = 0, ry = 0, rz = 0) => { p.ik('foot.L', 0.03 + lx, ly, lz); p.ik('foot.R', -0.03 + rx, ry, rz); p.rot('foot.L', 0, 13, 0); p.rot('foot.R', 0, -13, 0); };
const carry = (p: Pose, k = 1) => { p.rot('armU.R', -12 * k, 0, 4 * k); p.rot('armL.R', -44 * k, 0, 0); p.rot('tool', -8 * k, 0, 0); };   // tool at the ready, right hand
const elbows = (p: Pose, k = 1) => { p.both('armU', 6 * k, 0, 8 * k); p.both('armL', -58 * k, 0, 0); };                              // hint for the arm IK
const shake = (c: ClipCtx, a: number, s = 0) => Math.sin(c.time * 88 + s * 2.1) * a;

const own: Clips = {
  // unrolls a plan, squints, turns it the right way up, checks it against the horizon, nods, tea
  idle: mk(8.4, (p, t, c) => {
    breathe(p, c, 1.1, 0.3); p.rot('foot.L', 0, 13, 0); p.rot('foot.R', 0, -13, 0); elbows(p); plant(p, 3); p.rot('hips', 0, 4, 1.5 * sin(t)); p.rot('spine', 2, 0, -1.5 * sin(t));
    const read = kf(t, [0.09, 0], [0.15, 1], [0.34, 1], [0.39, 0]), lean = kf(t, [0.17, 0], [0.21, 1, 'out'], [0.26, 1], [0.3, 0]), flip = kf(t, [0.262, 180], [0.325, -10], [0.345, 0]), th = kf(t, [0.37, 0], [0.415, 1, 'out'], [0.5, 1], [0.54, 0]);
    const nod = kf(t, [0.5, 0], [0.52, 1], [0.54, 0], [0.56, 0.9], [0.58, 0]), sip = kf(t, [0.64, 0], [0.72, 1], [0.81, 1], [0.89, 0]), tip = kf(t, [0.715, 0], [0.75, 1], [0.79, 1], [0.815, 0]), open = kf(t, [0.105, 0.06], [0.165, 1, 'back'], [0.55, 1], [0.59, 0.06, 'in']), out = kf(t, [0.07, 0], [0.09, 1], [0.595, 1], [0.615, 0]);
    const b = path(t, [0.07, -0.3, 1.5, -0.1], [0.125, 0, 1.13, 0.53], [0.36, 0, 1.13, 0.53], [0.41, 0.16, 1.02, 0.5], [0.54, 0.14, 1.04, 0.5], [0.61, 0.32, 1.2, 0.1]); put(p, 'bp', b[0], b[1], b[2] - 0.07 * lean, -16 + 10 * th, 0, flip + 7 * th); const sw = Math.sin(Math.PI * kf(t, [0.262, 0], [0.33, 1])) * 0.14;
    const m = path(t, [0.64, -0.262, 0.76, 0.3], [0.68, -0.2, 1.1, 0.5], [0.72, 0, 1.415, 0.36], [0.81, 0, 1.415, 0.36], [0.85, -0.2, 1.1, 0.5], [0.89, -0.262, 0.76, 0.3]); put(p, 'mug', m[0], m[1], m[2], -40 * tip, 24 * sip, 0);
    if (t > 0.64 && t < 0.89) p.hold('hand.R', 'mug', -0.345, 0.7, 0.33);
    else { const q = path(t, [0, ...TOP], [0.035, ...TOP], [0.075, -0.33, 1.5, -0.12], [0.125, -0.25, 1.13, 0.5], [0.37, -0.25, 1.13, 0.5], [0.415, -0.13, 1.4, 0.56, 'out'], [0.5, -0.1, 1.41, 0.56], [0.56, -0.3, 0.95, 0.42], [0.64, -0.345, 0.7, 0.33], [0.89, -0.345, 0.7, 0.33], [0.95, ...TOP], [1, ...TOP]); reach(p, 'R', [q[0], q[1] - sw, q[2]]); onTool(p, kf(t, [0, 1], [0.03, 1], [0.06, 0], [0.92, 0], [0.955, 1])); }
    if (t > 0.125 && t < 0.6) reach(p, 'L', [b[0] + 0.25, b[1] + sw, b[2] - 0.03]); else reach(p, 'L', path(t, [0, 0.4, 0.84, 0.2], [0.07, 0.4, 0.84, 0.2], [0.125, 0.25, 1.13, 0.5], [0.6, 0.55, 1.2, 0.07], [0.67, 0.4, 0.84, 0.2], [1, 0.4, 0.84, 0.2]));
    p.rot('thumb.R', -80 * th, 0, 0); p.rot('chest', 7 * read + 7 * lean - 6 * th - 5 * tip, 0, 0); p.rot('neck', 8 * lean, 0, 0);
    p.rot('head', 17 * read + 6 * lean - 4 * th + 13 * nod - 13 * tip, -6 * th + kf(t, [0.88, 0], [0.92, -16], [0.96, -16], [1, 0]), kf(t, [0.2, 0], [0.25, 24], [0.285, 22], [0.33, 0]) - 9 * th);
    const bl = blink(c.time); eyes(p, Math.max(bl, 0.42 * lean + 0.3 * th + tip), Math.max(bl, 0.42 * lean + th + tip)); brow(p, kf(t, [0.3, 0], [0.325, 1.2, 'out'], [0.37, 0.2], [0.5, 0], [0.75, 1], [0.83, 0]), 0.9 * lean + 0.6 * th); p.both('mous', 0, 0, 7 * nod + 9 * kf(t, [0.81, 0], [0.825, 1], [0.84, -0.6], [0.855, 1], [0.87, 0]) - 4 * lean);
    p.rot('crane2', 0, 0, -9 * lean); return { toolP: 1, bp: out * (0.4 + 0.6 * open) };
  }, { loop: true }),

  // short legs, big load: everything rattles, one hand on the helmet
  run: mk(0.56, (p, t) => {
    gait(p, t, { stride: 2.05, lift: 0.2, bounce: 0.045, lean: 15, sway: 10, twist: 13, arm: 20, elbow: 44, duty: 0.4, heavy: 0.8, width: 0.02 });
    p.rot('armU.R', 4, 0, -8); p.rot('tool', -6 + 5 * sin(t * 2), 8, 0); p.rot('pack', 3 * sin(t * 2, 0.1), 0, 3.5 * sin(t)); p.rot('helm', 3 * sin(t * 2, 0.2), 0, 0); p.pos('helm', 0, 0.012 * Math.max(0, sin(t * 2, 0.1)), 0); p.rot('armL.L', -40, 0, 0); p.rot('armU.L', -30, 0, 40); p.hold('hand.L', 'helm', 0.3, 1.66, 0.09); p.both('mous', 0, 0, 9 * sin(t * 2, 0.3)); eyes(p, 0.05); brow(p, 0.5);
  }, { loop: true, stride: 2.05 }),

  attack1: mk(0.85, (p, t) => { // a swat over the shoulder, the free arm out for balance, eyes firmly shut, one peek afterwards
    const w = kf(t, [0, 0], [0.33, 1, 'out'], [0.45, 0, 'in3']), h = kf(t, [0.33, 0], [0.45, 1, 'in3'], [0.5, 0.9, 'out'], [0.56, 1], [0.74, 0.92], [1, 0]), k = 1 - Math.max(w, h);
    feet(p, 0, 0, 0.27 * h, 0, 0.05 * w, -0.1 * h - 0.05 * w); p.pos('hips', 0, -0.03 * w - 0.11 * h, 0.15 * h - 0.08 * w); p.rot('hips', 6 * h - 5 * w, 12 * h - 16 * w, 0); p.rot('spine', 15 * h - 11 * w, 12 * h - 14 * w, 0); p.rot('chest', 17 * h - 14 * w, 12 * h - 14 * w, 0); p.rot('head', 12 * w - 14 * h, 24 * w - 30 * h, 10 * h);
    carry(p, k); p.rot('clav.R', 0, 0, -14 * w); p.rot('armU.R', -136 * w - 64 * h, 0, -18 * w + 26 * h); p.rot('armL.R', -66 * w - 12 * h, 0, 0); p.rot('tool', -34 * w + 68 * h, 0, 0); p.rot('armU.L', -62 * w + 34 * h, 0, 26 * w + 30 * h); p.rot('armL.L', -58 * w - 46 * h - 40 * k, 0, 0); p.rot('fing.L', 0, 0, 34 * (w + h));
    eyes(p, kf(t, [0.14, 0], [0.3, 1], [0.62, 1], [0.74, 0.8], [0.9, 0]), kf(t, [0.14, 0], [0.3, 1], [0.6, 1], [0.66, 0])); brow(p, 0.6 * w, 0.8 * h); p.rot('pack', -8 * w + 10 * h, 0, 0); p.rot('helm', 9 * h, 0, 0); p.pos('helm', 0, 0.05 * kf(t, [0.45, 0], [0.5, 1, 'out'], [0.6, 0, 'in']), 0); p.both('mous', 0, 0, 14 * h - 8 * w);
  }, { hit: 0.45 }),

  attack2: mk(0.85, (p, t) => { // spanner side: a flat round swing that nearly takes him with it
    const w = kf(t, [0, 0], [0.32, 1, 'out'], [0.45, 0, 'in3']), h = kf(t, [0.32, 0], [0.45, 0.8, 'in3'], [0.6, 1.12, 'out'], [1, 0]), k = Math.max(0, 1 - w - h);
    feet(p, 0.02 * h, 0, -0.16 * h, -0.02, 0.07 * kf(t, [0.42, 0], [0.55, 1], [0.7, 0]), 0.26 * h); p.pos('hips', 0.05 * h, -0.08 * w - 0.06 * h, 0.09 * h); p.rot('hips', 3, -26 * w + 30 * h, 0); p.rot('spine', 6, -24 * w + 24 * h, 5 * h); p.rot('chest', 5, -22 * w + 24 * h, 7 * h); p.rot('head', -4, 44 * w - 44 * h, -8 * h);
    carry(p, k); p.rot('armU.R', -66 * (w + h), 0, -40 * w + 42 * h); p.rot('armL.R', -36 * w - 14 * h, 0, 0); p.rot('tool', 60 * (w + h), -34 * w + 26 * h, 0); p.rot('armU.L', -48 * w + 22 * h, 0, 14 * w + 50 * h); p.rot('armL.L', -62 * w - 38 * h - 40 * k, 0, 0); p.rot('fing.L', 0, 0, 34 * (w + h));
    eyes(p, kf(t, [0.14, 0], [0.3, 1], [0.7, 1], [0.8, 0])); brow(p, 0.4, 0.8 * w); p.rot('pack', 0, -10 * w + 14 * h, 8 * h); p.rot('helm', 0, 18 * h, -7 * h); p.both('mous', 0, 0, 10 * h);
  }, { hit: 0.45 }),

  // Ballista: three quick blows, then he checks the nut
  ballista: mk(1.35, (p, t) => {
    const b = kf(t, [0, 0], [0.1, 1, 'out'], [0.19, 0, 'in3'], [0.23, 0.08], [0.33, 0.9, 'out'], [0.42, 0, 'in3'], [0.46, 0.08], [0.55, 0.9, 'out'], [0.64, 0, 'in3'], [0.7, 0]), e = kf(t, [0, 0], [0.09, 1, 'out'], [0.84, 1], [1, 0]), d = e * (1 - b), nut = kf(t, [0.68, 0], [0.75, 1, 'out'], [0.84, 1], [0.95, 0]);
    feet(p, 0.05 * e, 0, 0.16 * e, -0.05 * e, 0, -0.08 * e); p.pos('hips', 0, -0.13 * e + 0.06 * b * e, 0.05 * e); p.rot('hips', 6 * e, 0, 0); p.rot('spine', 14 * d - 5 * b, 8 * e, 0); p.rot('chest', 16 * d - 8 * b, 6 * e, 0); p.rot('head', -8 * d + 10 * b, -8 * e, 12 * nut);
    carry(p, 1 - e); p.rot('armU.R', e * (-52 - 62 * b), 0, e * (24 - 14 * b)); p.rot('armL.R', e * (-22 - 58 * b), 0, 0); p.rot('tool', e * (70 - 72 * b), 0, 24 * nut); p.rot('armU.L', -34 * e, 0, 12 * e); p.rot('armL.L', -40 - 14 * e, 0, 0); p.rot('fing.L', 0, 0, 30 * e); /* the other hand steadies the frame */
    const j = kf(t, [0.19, 0], [0.22, 1, 'out'], [0.29, 0], [0.42, 0], [0.45, 1, 'out'], [0.52, 0], [0.64, 0], [0.67, 1, 'out'], [0.76, 0]); eyes(p, kf(t, [0.05, 0], [0.12, 1], [0.24, 1], [0.27, 0.5], [0.33, 1], [0.46, 1], [0.5, 0.5], [0.56, 1], [0.7, 1], [0.76, 0]), kf(t, [0.05, 0], [0.12, 1], [0.7, 1], [0.76, 0])); brow(p, nut, 1 - nut);
    p.pos('helm', 0, 0.045 * j, 0); p.rot('pack', 6 * j, 0, 0); p.rot('crane2', 0, 0, 7 * j); p.both('mous', 0, 0, 12 * j);
  }, { hit: 0.19 }),

  // Splinter: winds a gearbox, faster and faster, until the handle bites back
  splinter: mk(1.45, (p, t, c) => {
    const e = kf(t, [0, 0], [0.1, 1, 'out'], [0.86, 1], [1, 0]), turn = kf(t, [0.06, 0], [0.2, 300, 'in'], [0.72, 1800, 'in'], [0.8, 1760, 'out']), a = turn / 360, k = kf(t, [0.7, 0], [0.75, 1, 'out'], [0.92, 0]), s = sin(a) * e * (1 - k);
    feet(p, 0.05 * e, 0, 0.05 * e, -0.05 * e, 0, -0.03 * e); p.pos('hips', -0.02 * s, -0.09 * e + 0.018 * s, 0); p.rot('spine', 9 * e - 14 * k, 3 * s, 3 * s); p.rot('chest', 10 * e + 4 * s - 12 * k, -5 * s, 0); p.rot('head', 9 * e - 16 * k, 0, -7 * s + 8 * k); elbows(p); plant(p, 2);
    put(p, 'crankB', 0.17, 0.98 + 0.012 * s, 0.53, 0, -14, 0); p.rot('crankH', -turn, 0, 0); p.hold('hand.L', 'crankB', 0.51, 1, 0.9);
    if (t < 0.74) p.hold('hand.R', 'crankH', 0.2, 0.87, 0.92); else { const q = path(t, [0.74, -0.05, 0.98, 0.53], [0.78, -0.42, 1.3, 0.4, 'out'], [0.9, -0.42, 1.24, 0.38], [1, -0.55, 1.1, 0.25]); reach(p, 'R', [q[0] + shake(c, 0.018 * k), q[1] + shake(c, 0.018 * k, 1), q[2]]); }
    eyes(p, kf(t, [0.05, 0], [0.2, 0.35], [0.7, 0.35], [0.75, 1], [0.85, 1], [0.92, 0])); brow(p, 1.4 * k, 0.9 * e * (1 - k)); p.both('mous', 0, 0, 9 * s + 16 * k); p.pos('helm', 0, 0.06 * k, 0); p.rot('crane1', 0, 10 * s, 0); return { toolP: 1, crankB: kf(t, [0, 0], [0.05, 1], [0.93, 1], [0.99, 0]) };
  }, { hit: 0.2, upper: true }),

  // Frost Pylon: sets it down as if it were asleep, then tiptoes back
  frostpylon: mk(1.6, (p, t) => {
    const d = kf(t, [0, 0], [0.19, 1, 'out'], [0.34, 1], [0.5, 0]), bk = kf(t, [0.4, 0], [0.75, 1], [0.9, 1], [1, 0]), hush = kf(t, [0.4, 0], [0.52, 1, 'out'], [0.86, 1], [1, 0]);
    const s1 = kf(t, [0.42, 0], [0.56, 1]), s2 = kf(t, [0.58, 0], [0.72, 1]), r = 1 - kf(t, [0.9, 0], [1, 1]); feet(p, 0, 0.09 * Math.sin(Math.PI * s1), (0.12 * d - 0.2 * s1) * r, 0, 0.09 * Math.sin(Math.PI * s2), (-0.1 * d - 0.2 * s2) * r); p.rot('foot.L', 26 * hush * r, 0, 0); p.rot('foot.R', 26 * hush * r, 0, 0);
    p.pos('hips', 0, -0.27 * d + 0.03 * hush, 0.08 * d - 0.18 * bk); p.rot('hips', 16 * d, 0, 0); p.rot('spine', 20 * d - 7 * hush, 0, 0); p.rot('chest', 18 * d - 7 * hush, 0, 0); p.rot('head', -20 * d + 8 * hush, 0, 9 * hush); elbows(p); plant(p, 2);
    put(p, 'frost', 0, kf(t, [0, 0.75], [0.19, 0, 'out3']), 0.62); if (t < 0.36) { p.hold('hand.L', 'frost', 0.13, 0.1, 0.88); p.hold('hand.R', 'frost', -0.13, 0.1, 0.88); } else { const q = path(t, [0.36, 0.13, 0.72, 0.66], [0.5, 0.36, 1.12, 0.46], [0.88, 0.38, 1.16, 0.44], [1, 0.52, 0.86, 0.26]); reach(p, 'L', q); reach(p, 'R', [-q[0], q[1] + 0.03, q[2]]); }
    p.both('fing', 0, 0, 62 * hush); p.both('thumb', 0, 0, -20 * hush); eyes(p, kf(t, [0, 0], [0.12, 0.35], [0.36, 0.35], [0.46, 0])); brow(p, 1.3 * hush, 0.7 * d); p.both('mous', 0, 0, -8 * hush); return { toolP: 1, frost: kf(t, [0, 0.4], [0.06, 1], [0.42, 1], [0.6, 0.05]) };
  }, { hit: 0.19 }),

  // Tar Pylon: two quick stirs, sniffs, pours at arm's length
  tarpylon: mk(1.55, (p, t) => {
    const e = kf(t, [0, 0], [0.08, 1, 'out'], [0.88, 1], [1, 0]), a = kf(t, [0, 0], [0.26, 2.2]), st = kf(t, [0, 0], [0.05, 1], [0.24, 1], [0.32, 0]), po = kf(t, [0.24, 0], [0.4, 1], [0.66, 1], [0.76, 0]), sh = po * Math.sin(t * 95) * kf(t, [0.5, 0], [0.54, 1], [0.66, 1], [0.68, 0]);
    feet(p, 0.05 * e, 0, 0.14 * po, -0.05 * e, 0, -0.06 * po); p.pos('hips', 0.015 * sin(a) * st, -0.07 * e - 0.05 * po, 0.05 * po); p.rot('spine', 8 * st + 10 * po, 5 * sin(a) * st, 0); p.rot('chest', 10 * st + 8 * po, 0, 5 * sin(a) * st); p.rot('head', 12 * st - 4 * po, 14 * po, -14 * po); elbows(p); plant(p, 2);
    const b = path(t, [0, 0.1, 0.92, 0.42], [0.24, 0.1, 0.94, 0.46], [0.4, 0, 1.0, 0.6], [0.68, 0, 1.0, 0.6], [0.8, 0.1, 0.92, 0.44]); put(p, 'bucket', b[0], b[1] + 0.012 * sh, b[2], 98 * po + 6 * sh, 0, 0); p.rot('ladle', 13 * sin(a) * (0.35 + st) - 30 * po, 0, 13 * sin(a, 0.25) * (0.35 + st)); p.hold('hand.L', 'bucket', -0.21, 0.93, 0.92);
    if (t < 0.27) p.hold('hand.R', 'ladle', -0.35, 1.38, 0.92); else reach(p, 'R', path(t, [0.27, 0.06, 1.32, 0.44], [0.38, -0.15, 1.02, 0.52], [0.7, -0.15, 1.02, 0.52], [0.86, -0.5, 0.95, 0.3], [1, -0.55, 0.95, 0.25]));
    eyes(p, kf(t, [0.05, 0], [0.12, 0.3], [0.26, 0.3], [0.36, 0.75], [0.66, 0.6], [0.8, 0]), kf(t, [0.05, 0], [0.12, 0.3], [0.26, 0.3], [0.36, 1], [0.6, 1], [0.8, 0])); brow(p, 1.1 * po, 0.5 * st); p.both('mous', 0, 0, 12 * po); return { toolP: 1, bucket: kf(t, [0, 0.3], [0.05, 1], [0.9, 1], [0.98, 0]) };
  }, { hit: 0.24, upper: true }),

  // Tempest Coil: red wire, blue wire, and the usual result
  tempestcoil: mk(1.5, (p, t, c) => {
    const j = kf(t, [0, 0], [0.12, 0.6, 'out'], [0.2, 1, 'in']), z = kf(t, [0.2, 0], [0.215, 1], [0.52, 1], [0.58, 0]), af = kf(t, [0.52, 0], [0.6, 1], [0.86, 1], [1, 0]), q = z * (0.7 + 0.3 * Math.sin(t * 60)), pre = j * (1 - z) * (1 - af) * (t < 0.3 ? 1 : 0);
    feet(p, 0.06 * z, 0.03 * z * Math.max(0, shake(c, 1)), 0.05 * j * (1 - af), -0.06 * z, 0.03 * z * Math.max(0, shake(c, 1, 2)), 0); p.pos('hips', shake(c, 0.014 * z), -0.06 * pre + 0.05 * z - 0.03 * af, 0); p.rot('spine', 10 * pre - 12 * z + 5 * af, shake(c, 4 * z), 0); p.rot('chest', 12 * pre - 14 * z + 6 * af, 0, shake(c, 5 * z, 1)); p.rot('head', 14 * pre - 16 * z + 5 * af, shake(c, 9 * z, 3), 8 * af); elbows(p); plant(p, 2);
    const g = kf(t, [0, 0.36], [0.2, 0.1, 'io'], [0.23, 0.46, 'out'], [0.54, 0.5], [0.66, 0.42], [1, 0.46]), y = kf(t, [0, 1.02], [0.2, 1.14], [0.24, 1.36, 'out'], [0.54, 1.34], [0.68, 0.98], [1, 0.95]), fz = kf(t, [0, 0.46], [0.2, 0.5], [0.24, 0.28], [0.54, 0.26], [0.7, 0.3], [1, 0.28]); reach(p, 'L', [g + shake(c, 0.03 * z, 4), y + shake(c, 0.03 * z, 5), fz]); reach(p, 'R', [-g + shake(c, 0.03 * z, 6), y + shake(c, 0.03 * z, 7), fz]); p.rot('wire.L', 0, -46 * pre, 0); p.rot('wire.R', 0, 46 * pre, 0);
    const bl = kf(t, [0.62, 0], [0.65, 1], [0.68, 0], [0.71, 1], [0.74, 0]), off = 1 - kf(t, [0.86, 0], [0.95, 1]); eyes(p, Math.max(0.55 * pre, bl), Math.max(pre, bl)); brow(p, 1.9 * z + 1.2 * af, 0.9 * pre); p.both('mous', 0, 0, 34 * q + 22 * af); p.pos('helm', 0, 0.12 * q, 0); p.rot('helm', shake(c, 5 * z), 0, shake(c, 6 * z, 2) + 7 * af); p.rot('crane2', 0, 0, 14 * q); p.rot('pack', shake(c, 4 * z), 0, 0); return { toolP: 1, 'wire.L': off, 'wire.R': off };
  }, { hit: 0.2, upper: true }),

  // Flame Battery: touches the match to the fuse, then ears, eyes and shoulders all shut
  flamebattery: mk(1.6, (p, t, c) => {
    const l = kf(t, [0, 0], [0.18, 1, 'out'], [0.24, 1], [0.34, 0]), cv = kf(t, [0.27, 0], [0.38, 1, 'out'], [0.84, 1], [1, 0]), boom = kf(t, [0.5, 0], [0.53, 1, 'out'], [0.66, 0]), pk = kf(t, [0.7, 0], [0.76, 1], [0.86, 1], [0.94, 0]), u = kf(t, [0.27, 0], [0.36, 1, 'out'], [0.86, 1], [1, 0]);
    feet(p, 0, 0, 0.2 * l - 0.06 * cv, 0, 0.04 * boom, -0.06 * l - 0.12 * cv); p.pos('hips', 0, -0.16 * l - 0.15 * cv + 0.1 * boom, 0.1 * l - 0.12 * cv); p.rot('hips', 10 * l, 26 * cv, 0); p.rot('spine', 18 * l + 9 * cv, 14 * cv, 0); p.rot('chest', 16 * l + 11 * cv - 6 * boom, 10 * cv, 0); p.rot('head', -14 * l + 14 * cv - 10 * pk, 8 * l + 8 * cv - 44 * pk, 6 * cv); p.both('clav', 0, 0, 15 * cv); elbows(p); plant(p, 2); p.both('armU', 0, 0, 34 * cv);
    if (t < 0.27) { reach(p, 'R', path(t, [0, -0.45, 1.0, 0.35], [0.18, -0.12, 0.42, 0.52, 'out'], [0.24, -0.12, 0.42, 0.52], [0.27, -0.2, 0.6, 0.45]), 'root'); reach(p, 'L', [0.34, 1.0, 0.36]); } else { p.hold('hand.L', 'head', lerp(0.4, 0.23, u), lerp(1.05, 1.5, u), lerp(0.4, 0.07, u)); p.hold('hand.R', 'head', -lerp(0.4, 0.23, u), lerp(1.05, 1.5, u), lerp(0.4, 0.07, u)); }
    p.both('fing', 0, 0, 30 * cv); eyes(p, Math.max(0.3 * l, cv - pk), Math.max(0.3 * l, cv)); brow(p, 1.6 * pk + 0.6 * l, 0.9 * cv * (1 - pk)); p.pos('helm', 0, 0.09 * boom, 0); p.both('mous', 0, 0, -10 * cv + 28 * boom); p.rot('pack', 9 * boom, 0, shake(c, 2 * boom)); p.rot('match', 40, 0, 0); return { toolP: 1, match: kf(t, [0, 0.3], [0.05, 1], [0.27, 1], [0.32, 0]) };
  }, { hit: 0.2 }),

  // Citadel of Ages: the big one. Slam, crane out, arms up, and the grin of a man whose sums were right
  citadel: mk(2.3, (p, t, c) => {
    const w = kf(t, [0, 0], [0.24, 1, 'out'], [0.3, 1.06], [0.38, 0, 'in3']), h = kf(t, [0.3, 0], [0.38, 1, 'in3'], [0.48, 1], [0.58, 0]), u = kf(t, [0.5, 0], [0.64, 1, 'back'], [0.88, 1], [1, 0]), sw = kf(t, [0.42, 0], [0.62, 1, 'back'], [0.88, 1], [1, 0]), k = Math.max(0, 1 - Math.max(w, h, u)), q = kf(t, [0.38, 0], [0.4, 1], [0.54, 0]), f = Math.max(w, h);
    feet(p, 0.06 * (h + u), 0, 0.26 * h + 0.05 * u, -0.06 * (h + u), 0.1 * kf(t, [0.1, 0], [0.2, 1], [0.3, 0]), -0.16 * h); p.pos('hips', shake(c, 0.008 * q), 0.03 * w - 0.24 * h + 0.03 * u, 0.13 * h - 0.09 * w); p.rot('hips', 10 * h - 6 * w, 0, 0); p.rot('spine', 20 * h - 14 * w - 9 * u, 0, 0); p.rot('chest', 20 * h - 18 * w - 13 * u, 0, 4 * sin(t * 3) * u); p.rot('head', 16 * w - 20 * h - 16 * u, 0, -6 * u);
    carry(p, k); p.rot('clav.R', 0, 0, -16 * w); p.rot('armU.R', -156 * w - 60 * h - 158 * u, 0, -6 * w + 26 * h - 20 * u); p.rot('armL.R', -54 * w - 8 * h - 10 * u, 0, 0); p.rot('tool', -44 * w + 76 * h + 74 * u, 0, 0);
    p.rot('armU.L', -118 * w + 24 * h - 160 * u, 0, 34 * w + 34 * h + 20 * u); p.rot('armL.L', -34 * w - 44 * h - 12 * u - 30 * k, 0, 0); p.rot('fing.L', 0, 0, 36 * Math.max(f, u));
    eyes(p, kf(t, [0.1, 0], [0.22, 1], [0.46, 1], [0.54, 0])); brow(p, 1.5 * u, 0.8 * f); p.rot('jaw', 14 * u, 0, 0); p.both('mous', 0, 0, 15 * u - 8 * w); p.pos('helm', 0, 0.09 * kf(t, [0.38, 0], [0.42, 1, 'out'], [0.5, 0, 'in']), 0); p.rot('pack', -7 * w + 12 * h - 4 * u, 0, 0);
    p.rot('crane1', 0, -34 * sw, -20 * sw); p.rot('crane2', 0, -16 * sw, 34 * sw - 10 * w);
  }, { hit: 0.38 }),

  hit: mk(0.32, (p, t) => { const k = kf(t, [0, 0], [0.22, 1, 'out'], [1, 0]); p.rot('chest', -13 * k, 12 * k, 0); p.rot('head', -10 * k, -14 * k, 9 * k); carry(p); p.rot('armL.L', -40 - 40 * k, 0, 0); p.rot('armU.L', -34 * k, 0, 20 * k); eyes(p, k); p.pos('helm', 0, 0.07 * k, 0); p.rot('helm', 8 * k, 0, 6 * k); p.rot('pack', -8 * k, 0, 5 * k); p.both('mous', 0, 0, 18 * k); }, { upper: true }),

  stun: mk(1.8, (p, t, c) => { // helmet over one eye, crane drifting about overhead
    breathe(p, c, 0.5); p.pos('hips', 0.035 * sin(t), -0.09, 0.02 * sin(t, 0.25)); p.rot('hips', 0, 0, 5 * sin(t)); p.rot('spine', 9 + 5 * sin(t, 0.25), 0, -8 * sin(t)); p.rot('chest', 8, 9 * sin(t), 0); p.rot('head', 8 + 10 * sin(t, 0.3), 16 * sin(t, 0.55), 12 * sin(t, 0.1)); carry(p); p.rot('armU.L', -8, 0, 16 + 8 * sin(t)); p.rot('armL.L', -36, 0, 0);
    p.pos('helm', -0.02, -0.035, 0.03); p.rot('helm', 9, 14 * sin(t), -15); eyes(p, 0.35 + 0.15 * sin(t), 0.6 - 0.15 * sin(t)); brow(p, 1.2, -0.8); p.rot('crane1', 0, 50 * sin(t), 0); p.rot('pack', 0, 0, 7 * sin(t, 0.8)); p.both('mous', 0, 0, -12);
  }, { loop: true }),

  // helmet drops over his eyes, blind stagger, the pack wins, a small white flag
  die: mk(2.5, (p, t) => {
    const hd = kf(t, [0.02, 0], [0.1, 1, 'in'], [0.14, 0.85], [0.18, 1]), gr = kf(t, [0.08, 0], [0.18, 1, 'out'], [0.36, 1], [0.46, 0]), kn = kf(t, [0.34, 0], [0.46, 1, 'in']), f = kf(t, [0.42, 0], [0.54, 1, 'in3'], [0.58, 0.95], [0.62, 1]), pk = kf(t, [0.42, 0], [0.5, -1, 'out'], [0.6, 1, 'in3'], [0.65, 0.82, 'out'], [0.7, 1, 'in']), fl = kf(t, [0.74, 0], [0.8, 1, 'back']), un = kf(t, [0.8, 0.05], [0.9, 1, 'back']);
    const a1 = kf(t, [0.1, 0], [0.22, 1]), a2 = kf(t, [0.22, 0], [0.34, 1]), wd = sin(t * 4) * (1 - kn), sc = 1 - f, up = Math.max(0, -pk), dn = Math.max(0, pk);
    p.ik('foot.L', 0.06 + 0.05 * f, 0.09 * Math.sin(Math.PI * a1) + 0.03 * kn, 0.12 * a1 * (1 - kn) - 0.34 * kn - 0.22 * f, 1 - 0.4 * f); p.ik('foot.R', -0.06 - 0.05 * f, 0.09 * Math.sin(Math.PI * a2) + 0.03 * kn, 0.16 * a2 * (1 - kn) - 0.38 * kn - 0.2 * f, 1 - 0.4 * f); p.rot('foot.L', 62 * kn, 10, 0); p.rot('foot.R', 62 * kn, -10, 0);
    p.pos('hips', 0.04 * wd, -0.03 * gr - 0.3 * kn - 0.1 * f, 0.06 * gr + 0.06 * kn + 0.24 * f); p.rot('hips', 76 * f, 0, 6 * wd); p.rot('spine', -6 * gr + 14 * kn - 14 * f, 9 * wd, 0); p.rot('chest', -4 * gr + 10 * kn - 12 * f, 6 * wd, 0); p.rot('head', -8 * gr + 16 * kn - 26 * f, 20 * wd, 16 * f);
    p.pos('helm', 0, -0.075 * hd, 0.055 * hd); p.rot('helm', 15 * hd, 0, 5 * hd); eyes(p, 0.2); p.rot('jaw', 14 * gr, 0, 0); p.both('mous', 0, 0, 12 * gr - 20 * f); p.both('fing', 0, 0, 50 * gr);
    p.both('armU', -74 * gr * sc - 116 * f, 0, 14 * gr + 40 * f); p.both('armL', -24 * gr - 18 * kn * sc - 30 * f, 0, 0); p.rot('armU.L', 14 * wd, 0, 0); p.rot('armU.R', -14 * wd, 0, 0); p.rot('pack', -20 * up + 9 * dn, 0, 9 * f); p.pos('pack', 0, 0.12 * up + 0.05 * f, -0.1 * up + 0.05 * f); p.rot('crane1', 40 * f, 0, 0); p.rot('crane2', 0, -30 * f, -34 * f);
    p.pos('flag1', 0, -0.62 * f, 0.04); p.rot('flag1', -92 * f, 0, 10 * f + 5 * sin(t * 6) * fl); p.rot('flag2', 0, 70 * (1 - un) + 9 * sin(t * 7), 0); p.scl('flag2', Math.max(0.05, un)); plant(p); const dr = kf(t, [0.1, 0], [0.16, 1]); return { tool: 1 - dr, toolP: dr, flag1: fl };
  }),

  // a small tidy jig, tipping his helmet to the crowd
  victory: mk(2.4, (p, t, c) => {
    const b = Math.abs(sin(t * 2)), l = Math.max(0, sin(t * 2)), r = Math.max(0, -sin(t * 2)), tip = kf(t, [0, 0], [0.14, 1, 'back'], [0.42, 1], [0.54, 0], [1, 0]);
    p.ik('foot.L', 0.05 + 0.05 * l, 0.15 * l, 0.12 * l); p.ik('foot.R', -0.05 - 0.05 * r, 0.15 * r, 0.12 * r); p.rot('foot.L', -24 * l, 14, 0); p.rot('foot.R', -24 * r, -14, 0); p.pos('hips', 0.05 * (r - l), -0.05 + 0.05 * b, 0); p.rot('hips', 0, 10 * sin(t * 2), 5 * sin(t * 2)); p.rot('spine', -5, -6 * sin(t * 2), -5 * sin(t * 2)); p.rot('chest', -7, 0, 0); p.rot('head', -9 + 10 * tip * (1 - b), 6 * sin(t), 6 * sin(t * 2));
    p.rot('armU.R', -150, 0, -16 + 8 * sin(t * 2)); p.rot('armL.R', -16 - 14 * b, 0, 0); p.rot('tool', 70 + 10 * sin(t * 4), 0, 0); p.rot('armU.L', -30, 0, 60 * tip); p.rot('armL.L', -50, 0, 0); p.pos('helm', 0.1 * tip, 0.2 * tip, 0.05 * tip); p.rot('helm', 0, 0, -26 * tip); if (t < 0.56) p.hold('hand.L', 'helm', 0.3, 1.66, 0.09); else reach(p, 'L', path(t, [0.56, 0.3, 1.66, 0.1], [0.66, 0.36, 0.92, 0.24], [0.92, 0.36, 0.92, 0.24], [1, 0.3, 1.66, 0.1]));
    eyes(p, Math.max(blink(c.time), kf(t, [0.6, 0], [0.66, 0.9], [0.9, 0.9], [0.96, 0]))); brow(p, 1); p.rot('jaw', 8 * b, 0, 0); p.both('mous', 0, 0, 10 + 9 * sin(t * 4)); p.rot('crane1', 0, 24 * sin(t), 0); p.rot('crane2', 0, 0, 10 * sin(t * 2)); p.rot('pack', 0, 0, 5 * sin(t * 2, 0.15));
  }, { loop: true }),

  // pats the ground. "Load-bearing."
  taunt: mk(2.3, (p, t, c) => {
    const d = kf(t, [0, 0], [0.16, 1, 'out'], [0.54, 1], [0.68, 0]), pat = kf(t, [0.16, 0], [0.21, 1, 'out'], [0.26, 0, 'in'], [0.31, 1, 'out'], [0.36, 0, 'in'], [0.41, 0.7, 'out'], [0.46, 0, 'in']), up = kf(t, [0.6, 0], [0.72, 1, 'back'], [0.9, 1], [1, 0]), nod = kf(t, [0.74, 0], [0.78, 1], [0.82, 0], [0.86, 0.8], [0.9, 0]);
    feet(p, 0.07 * d, 0, 0.16 * d, -0.05 * d, 0, -0.14 * d); p.rot('foot.R', 24 * d, 0, 0); p.pos('hips', 0, -0.3 * d, 0.04 * d); p.rot('hips', 14 * d, 8 * d, 0); p.rot('spine', 17 * d - 5 * up, 0, 8 * d); p.rot('chest', 15 * d - 6 * up, 0, 6 * d); p.rot('head', kf(t, [0, 0], [0.15, 10], [0.46, 8], [0.54, -30], [0.66, -6], [1, 0]) + 11 * nod, -8 * d, 6 * up); elbows(p); plant(p, 2);
    if (t < 0.52) { const q = path(t, [0, 0.4, 0.84, 0.2], [0.16, 0.3, 0.2, 0.5, 'out'], [0.52, 0.3, 0.2, 0.5]); reach(p, 'L', [q[0], q[1] + 0.11 * pat, q[2]], 'root'); } else reach(p, 'L', path(t, [0.52, 0.42, 0.72, 0.62], [0.68, 0.36, 1.18, 0.5, 'out'], [0.9, 0.36, 1.18, 0.5], [1, 0.4, 0.84, 0.2])); reach(p, 'R', TOP);
    p.rot('fing.L', 0, 0, 62 * d); p.rot('thumb.L', -78 * up, 0, 0); eyes(p, Math.max(blink(c.time), 0.25 * d, 0.45 * up)); brow(p, kf(t, [0.48, 0], [0.56, 1.5, 'out'], [0.7, 0.6], [1, 0]), 0.2); p.both('mous', 0, 0, 10 * nod + 8 * up); p.rot('jaw', 10 * nod, 0, 0); p.rot('pack', 6 * d, 0, 0); return { toolP: 1 };
  }),

  // arrives from above, load first; the helmet a moment later
  spawn: mk(1.25, (p, t) => {
    const y = kf(t, [0, 1.5], [0.24, 0, 'in']), sq = kf(t, [0.22, 0], [0.3, 1, 'out'], [0.4, 1], [0.6, 0]), j = kf(t, [0.24, 0], [0.32, 1, 'out'], [0.46, 0]), hl = kf(t, [0, 0.75], [0.3, 0.62], [0.52, 0, 'in'], [0.58, 0.05, 'out'], [0.64, 0, 'in']), po = kf(t, [0.52, 0], [0.55, 1], [0.7, 0]), fx = kf(t, [0.68, 0], [0.76, 1], [0.88, 1], [1, 0]);
    p.pos('root', 0, y, 0); feet(p, 0.07 * sq, 0, 0.05 * sq, -0.07 * sq, 0, -0.03 * sq); p.pos('hips', 0, -0.3 * sq - 0.05 * po, 0); p.rot('spine', 22 * sq + 7 * po, 0, 0); p.rot('chest', 20 * sq + 6 * po, 0, 0); p.rot('head', -16 * sq + 12 * po, 0, 0); carry(p); p.rot('armU.R', -20 * sq, 0, -30 * sq); p.rot('armU.L', -20 * sq, 0, 40 * sq + 30 * kf(t, [0, 1], [0.3, 0])); p.rot('armL.L', -40, 0, 0);
    if (t > 0.64) p.hold('hand.L', 'head', lerp(0.4, 0.2, fx), lerp(1.0, 1.52, fx), lerp(0.36, 0.3, fx)); p.pos('helm', 0, hl, 0); p.rot('helm', 0, 90 * hl, 0); p.rot('pack', 14 * j, 0, 5 * j); p.rot('crane1', 0, 0, -10 * j); p.rot('crane2', 0, 0, -20 * j); eyes(p, Math.max(sq, po)); brow(p, 1.2 * po, sq); p.both('mous', 0, 0, -14 * sq + 20 * po);
  }),
};
export const clips: Clips = own;
