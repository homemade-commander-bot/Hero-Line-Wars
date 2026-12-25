// Maelis the Hollow Sage: two minds, one pair of hands. The right hand (cyan) starts things properly, the left (violet) finishes them its own way.
import { clip, kf, lerp, sin, wob, type ClipCtx, type Clips, type Key } from '../lib';
import type { Pose } from '../../view/rig';

const D = Math.PI / 180;
/** orbits run on the wall clock, so halo and tablets never jump when one clip hands over to the next */
const clock = () => performance.now() / 1000;
type V3 = [number, number, number];
/** 3D keyframes: via(t, [time, x, y, z, ease?], ...) */
const via = (t: number, ...k: [number, number, number, number, string?][]): V3 => [1, 2, 3].map(j => kf(t, ...k.map(q => [q[0], q[j], q[4]] as Key))) as V3;

// ---- limbs. Rest pose = palms cupped round the orb, so zero rotation is already in character
const put = (p: Pose, s: 'L' | 'R', v: V3, b = 0, w = 1, px = 0, py = 0, pz = 0) => p.ik('hand.' + s, v[0] - (s === 'L' ? 0.3 : -0.3), v[1] - 1.235 + b, v[2] - 0.28, w, px, py, pz);
const orb = (p: Pose, v: V3, b = 0, s = 1) => p.pos('orb', v[0], v[1] - 1.3 + b, v[2] - 0.5).scl('orb', s);
/** turn a bone about any axis (fingers do not bend along x, y or z) */
const spin = (p: Pose, bone: string, x: number, y: number, z: number, deg: number) => {
  const i = p.m.bi[bone]; if (i === undefined) return; const h = deg * D / 2, sn = Math.sin(h), bx = x * sn, by = y * sn, bz = z * sn, bw = Math.cos(h), q = p.q, o = i * 4, ax = q[o], ay = q[o + 1], az = q[o + 2], aw = q[o + 3];
  q[o] = aw * bx + ax * bw + ay * bz - az * by; q[o + 1] = aw * by - ax * bz + ay * bw + az * bx; q[o + 2] = aw * bz + ax * by - ay * bx + az * bw; q[o + 3] = aw * bw - ax * bx - ay * by - az * bz;
};
/** curl fingers in degrees: index, middle, ring+little, thumb. negative = bent back like a pianist */
const curl = (p: Pose, s: 'L' | 'R', a: number, b = a, c = b, th = a * 0.6) => { const m = s === 'L' ? 1 : -1; [['A', a], ['B', b], ['C', c]].forEach(([n, d]) => { spin(p, `fi${n}1.${s}`, -0.45, -0.85 * m, -0.22 * m, (d as number) * 0.8); spin(p, `fi${n}2.${s}`, -0.45, -0.85 * m, -0.22 * m, d as number); }); spin(p, 'fiT.' + s, -0.45, 0.2 * m, 0.8 * m, th); };
const drum = (p: Pose, s: 'L' | 'R', time: number, k: number) => curl(p, s, (18 + 26 * Math.sin(time * 9)) * k, (18 + 26 * Math.sin(time * 9 - 1)) * k, (18 + 26 * Math.sin(time * 9 - 2)) * k, 8 * k);

// ---- the parts of him that never hold still
const TAB: V3[] = [[78, 0.8, 1.42], [200, 0.76, 1.12], [318, 0.8, 1.24]];
type Spot = [number, number, number, number, number, number]; // x y z, facing, pitch, roll
const tabs = (p: Pose, o: { b?: number; turn?: number; r?: number; h?: number; k?: number; to?: (i: number) => Spot } = {}) => {
  const w = clock(), k = o.k ?? 0;
  TAB.forEach(([a, R, Y], i) => {
    const th = a + w * 20 + (o.turn ?? 0), rr = R * (o.r ?? 1); let x = rr * Math.sin(th * D), z = rr * Math.cos(th * D), y = Y + (o.b ?? 0) + (o.h ?? 0) + 0.035 * Math.sin(w * 1.3 + i * 2.1), yaw = th - a, rx = 6 * Math.sin(w * 0.9 + i), rz = 5 * Math.sin(w * 0.7 + i * 1.7);
    if (k && o.to) { const T = o.to(i); yaw += ((((T[3] - th) % 360) + 540) % 360 - 180) * k; x = lerp(x, T[0], k); y = lerp(y, T[1], k); z = lerp(z, T[2], k); rx = lerp(rx, T[4], k); rz = lerp(rz, T[5], k); }
    p.pos('tab' + (i + 1), x - R * Math.sin(a * D), y - Y, z - R * Math.cos(a * D)); p.rot('tab' + (i + 1), rx, yaw, rz);
  });
};
interface Eye { x?: number; y?: number; z?: number; s?: number }
/** halo, stars, orb ring and the two lights. A = the other one (violet, his left), B = Maelis (cyan) */
const cosmos = (p: Pose, o: { halo?: number; tilt?: number; ring?: number; stars?: number; a?: Eye; b?: Eye } = {}) => {
  const w = clock(); p.rot('halo', -15 + (o.tilt ?? 0) + 2 * Math.sin(w * 0.5), 0, 14 + 3 * Math.sin(w * 0.37)); p.rot('halo', 0, 0, -w * 16 + (o.halo ?? 0)); p.rot('stars', 0, 0, w * 7 + (o.stars ?? 0)); p.rot('orbR', 8 * Math.sin(w * 0.8), w * 60 + (o.ring ?? 0), 6 * Math.sin(w * 0.6));
  p.pos('shards', 0.015 * Math.sin(w * 0.9), 0.02 * Math.sin(w * 1.2), 0.01 * Math.cos(w)); p.rot('shards', 5 * Math.sin(w * 0.7), 8 * Math.sin(w * 0.5), 0);
  const wink = (n: number) => (w * 0.23 + n) % 1 > 0.965 ? 0.12 : 1; // they do not blink together
  p.pos('eyeA', 0.006 * Math.sin(w * 1.1) + (o.a?.x ?? 0), 0.008 * Math.sin(w * 0.8 + 1) + (o.a?.y ?? 0), o.a?.z ?? 0).scl('eyeA', (o.a?.s ?? 1) * wink(0.4) * (1 + 0.1 * Math.sin(w * 7)));
  p.pos('eyeB', 0.004 * Math.sin(w * 0.9) + (o.b?.x ?? 0), 0.005 * Math.sin(w * 0.7) + (o.b?.y ?? 0), o.b?.z ?? 0).scl('eyeB', (o.b?.s ?? 1) * wink(0) * (1 + 0.06 * Math.sin(w * 5)));
};
/** weightless body. Returns the bob so hands and orb can ride on it */
const hover = (p: Pose, c: ClipCtx, k = 1) => { const w = c.time, b = 0.035 * Math.sin(w * 1.57) * k; p.pos('hips', 0.012 * wob(w * 0.5, 1) * k, b, 0); p.rot('hips', 1.2 * wob(w * 0.4, 2) * k, 1.5 * wob(w * 0.3, 3) * k, 1.6 * wob(w * 0.45, 4) * k); p.rot('spine', 0, 0, -1.4 * wob(w * 0.45, 4) * k); p.rot('chest', 1.6 * Math.sin(w * 1.57 + 0.8) * k, 0, 0); return b; };
const robe = (p: Pose, x: number, z = 0) => { p.rot('legRobe1', x, 0, z); p.rot('legRobe2', x * 1.1, 0, z); p.rot('legRobe3', x, 0, z); };
const REST_L: V3 = [0.3, 1.235, 0.28], REST_R: V3 = [-0.3, 1.235, 0.28], REST_O: V3 = [0, 1.3, 0.5];

const own: Clips = {
  // The other one sees something on the left. Maelis takes the cowl by the rim and turns it back, twice, politely.
  idle: clip(9, (p, t, c) => {
    const b = hover(p, c), look = kf(t, [0.14, 0], [0.24, 1, 'back'], [0.37, 1], [0.45, 0.06, 'io'], [0.5, 0], [0.8, 0], [0.84, 0.35, 'out'], [0.88, 0.35], [0.91, 0, 'in']), grab = kf(t, [0.27, 0], [0.35, 1], [0.47, 1], [0.58, 0]), pat = kf(t, [0.47, 0], [0.49, 1], [0.51, 0], [0.53, 1], [0.55, 0]), stray = kf(t, [0.17, 0], [0.26, 1, 'out'], [0.5, 1], [0.66, 0]);
    p.rot('head', -4 * look + 3 * sin(t * 2) + 6 * pat, 44 * look, -9 * look + 3 * sin(t)); p.rot('neck', 0, 8 * look, 0); p.rot('chest', 0, 7 * look, 0);
    put(p, 'R', [lerp(-0.3, -0.13 - 0.1 * (1 - Math.min(1, look)) , grab), lerp(1.235, 1.77 + 0.03 * pat, grab), lerp(0.28, 0.2 + 0.03 * pat, grab)], b); p.rot('hand.R', -20 * grab, 26 * grab, 20 * grab); curl(p, 'R', 34 * grab + 4 * sin(t * 3), 30 * grab + 4 * sin(t * 3, 0.1), 30 * grab + 5 * sin(t * 3, 0.2), 6);
    put(p, 'L', [lerp(0.3, 0.52, stray), lerp(1.235, 1.36 + 0.03 * sin(t * 5), stray), lerp(0.28, 0.2, stray)], b * 1.3); p.rot('hand.L', -18 * stray, 34 * stray, -30 * stray); drum(p, 'L', c.time * 0.8, 0.25 + 0.75 * stray);
    orb(p, [0.03 * sin(t * 2), 1.3 + 0.02 * sin(t * 3), 0.5], b * 0.6, 1 + 0.03 * sin(t * 4)); tabs(p, { b }); robe(p, 0, 2 * sin(t));
    const peek = kf(t, [0.08, 0], [0.13, 1, 'out'], [0.4, 1], [0.46, 0], [0.62, 0], [0.65, 1, 'out'], [0.7, 1], [0.73, 0], [0.78, 0], [0.82, 1], [0.9, 1], [0.93, 0]); cosmos(p, { a: { x: 0.022 * peek, y: 0.018 * peek, s: 1 + 0.35 * peek }, b: { s: 1 - 0.2 * peek } });
  }, { loop: true }),

  // Towed along by the orb, one hand on it like a man walking a very determined dog
  run: clip(1.3, (p, t, c) => {
    const s = sin(t), b = 0.03 * sin(t * 2); p.pos('hips', 0.03 * s, 0.05 + b, 0.02); p.rot('hips', 21, 0, 5 * s); p.rot('spine', 7, 5 * s, -3 * s); p.rot('chest', 7, 6 * s, -2 * s); p.rot('neck', -6, 0, 0); p.rot('head', -22 + 2 * sin(t * 2), -4 * s, 3 * s);
    orb(p, [-0.05 + 0.05 * s, 1.36 + 0.03 * sin(t * 2, 0.2), 0.98], 0, 1.05); put(p, 'R', [-0.2 + 0.05 * s, 1.31 + 0.02 * sin(t * 2, 0.15), 0.72]); curl(p, 'R', 8, 6, 10, 4);
    p.rot('clav.L', 0, 0, -6); p.rot('armU.L', 38 + 6 * s, 0, 20 + 4 * sin(t, 0.2)); p.rot('armL.L', 66 + 8 * sin(t, 0.15), 0, 8); drum(p, 'L', c.time * 0.7, 0.55);
    robe(p, 15 + 3 * sin(t, 0.3), 4 * sin(t, 0.15)); p.both('ribA', 14, 0, 6); tabs(p, { k: 0.92, to: i => [0.2 * sin(t, -0.16 * i) + (i - 1) * 0.1, 1.15 + 0.12 * i + 0.05 * sin(t * 2, i * 0.3), -0.72 - 0.26 * i, 180, 12, 14 * sin(t, i * 0.2)] }); cosmos(p, { tilt: -8, a: { x: 0.012 * sin(t, 0.4), s: 1.05 } });
  }, { loop: true, stride: 7 }),

  // Right hand draws the orb back to throw it. The left cannot wait and flicks it away like a marble
  attack1: clip(0.85, (p, t, c) => {
    const w = kf(t, [0, 0], [0.3, 1, 'out'], [0.36, 1.05], [0.45, 0, 'in3'], [1, 0]), h = kf(t, [0.35, 0], [0.45, 1, 'in3'], [0.55, 1.1, 'out'], [0.68, 0.9], [1, 0]), b = hover(p, c, 0.6);
    p.pos('hips', 0, -0.03 * w + 0.03 * h, -0.05 * w + 0.08 * h); p.rot('hips', 5 * h - 4 * w, -16 * w + 12 * h, 0); p.rot('spine', 4 * h, -12 * w + 10 * h, 0); p.rot('chest', 5 * h - 6 * w, -16 * w + 14 * h, -5 * w); p.rot('head', -3 * w - 2 * h, 34 * w - 26 * h, 6 * w - 6 * h);
    orb(p, via(t, [0, 0, 1.3, 0.5], [0.3, -0.33, 1.43, 0.24, 'out'], [0.36, -0.35, 1.44, 0.21], [0.45, 0, 1.4, 0.92, 'in3'], [0.56, 0.01, 1.39, 0.97, 'out'], [1, 0, 1.3, 0.5]), b, 1 + 0.18 * w - 0.35 * kf(t, [0.42, 0], [0.47, 1], [0.8, 0]));
    put(p, 'R', via(t, [0, ...REST_R], [0.3, -0.52, 1.32, 0.04, 'out'], [0.36, -0.54, 1.33, 0.02], [0.47, -0.4, 1.26, 0.3, 'in'], [0.62, -0.42, 1.16, 0.26], [1, ...REST_R]), b); p.rot('hand.R', 0, 18 * w - 10 * h, 0); curl(p, 'R', 14 * w + 10 * h, 12 * w + 14 * h, 12 * w + 18 * h, 4);
    put(p, 'L', via(t, [0, ...REST_L], [0.3, 0.2, 1.52, 0.1, 'out'], [0.37, 0.19, 1.54, 0.08], [0.45, 0.07, 1.42, 0.55, 'in3'], [0.56, 0.08, 1.44, 0.57, 'out'], [1, ...REST_L]), b); p.rot('hand.L', -10 * w - 8 * h, -6 * w, -10 * w); const f = kf(t, [0, 0], [0.26, 1, 'out'], [0.42, 1.1], [0.46, -0.25, 'out5'], [0.8, 0]); curl(p, 'L', 66 * f, 58 * f, 30 * Math.max(0, f), 40 * Math.max(0, f));
    tabs(p, { b, turn: kf(t, [0.36, 0], [1, 120, 'out3']) - (t >= 1 ? 120 : 0), r: 1 - 0.12 * w + 0.12 * h }); robe(p, -7 * w + 11 * h); cosmos(p, { halo: -40 * w, ring: 260 * h, a: { s: 1 + 1.1 * h, z: 0.01 * h }, b: { s: 1 + 0.8 * w } });
  }, { hit: 0.45, upper: true }),

  // The left snatches the orb and wrings it overhead; the right steps in underneath and sends it properly
  attack2: clip(0.85, (p, t, c) => {
    const w = kf(t, [0, 0], [0.29, 1, 'out'], [0.36, 1.06], [0.45, 0, 'in3'], [1, 0]), h = kf(t, [0.36, 0], [0.45, 1, 'in3'], [0.55, 1.1, 'out'], [0.68, 0.9], [1, 0]), b = hover(p, c, 0.6);
    p.pos('hips', 0, 0.07 * w - 0.07 * h, -0.04 * w + 0.1 * h); p.rot('hips', -5 * w + 8 * h, 14 * w - 16 * h, 0); p.rot('spine', -8 * w + 8 * h, 8 * w - 10 * h, 4 * w); p.rot('chest', -10 * w + 10 * h, 12 * w - 14 * h, 5 * w); p.rot('head', -14 * w - 8 * h, -20 * w + 28 * h, -8 * w);
    orb(p, via(t, [0, 0, 1.3, 0.5], [0.1, 0.03, 1.36, 0.48], [0.29, 0.2, 1.95, 0.26, 'out'], [0.36, 0.21, 1.99, 0.23], [0.45, 0, 1.36, 0.93, 'in3'], [0.56, 0, 1.34, 0.98, 'out'], [1, 0, 1.3, 0.5]), b, 1 - 0.22 * w + 0.1 * Math.sin(t * 90) * w);
    put(p, 'L', via(t, [0, ...REST_L], [0.1, 0.24, 1.46, 0.28], [0.29, 0.36, 1.9, 0.08, 'out'], [0.36, 0.37, 1.94, 0.05], [0.45, 0.22, 1.46, 0.5, 'in3'], [0.6, 0.26, 1.34, 0.5], [1, ...REST_L]), b); p.rot('hand.L', -18 * w + 20 * h, -18 * w, 24 * w); curl(p, 'L', 38 * w, 34 * w, 34 * w, 26 * w); p.rot('clav.L', 0, 0, 14 * w);
    put(p, 'R', via(t, [0, ...REST_R], [0.29, -0.38, 1.16, 0.02, 'out'], [0.37, -0.4, 1.14, -0.02], [0.45, -0.08, 1.3, 0.62, 'in3'], [0.56, -0.08, 1.31, 0.65, 'out'], [1, ...REST_R]), b); p.rot('hand.R', -46 * h, 30 * h, 0); curl(p, 'R', 24 * w - 14 * h, 24 * w - 12 * h, 24 * w - 10 * h, 10 * w);
    tabs(p, { b, h: 0.18 * w - 0.12 * h }); robe(p, 5 * w + 9 * h); cosmos(p, { halo: 50 * w, ring: -260 * h, a: { s: 1 + 0.9 * w, y: 0.012 * w }, b: { s: 1 + 1.0 * h } });
  }, { hit: 0.45, upper: true }),

  // Riftbolt: pull the orb into a thread, line the tablets up as a barrel, snap
  riftbolt: clip(0.95, (p, t, c) => {
    const w = kf(t, [0, 0], [0.34, 1, 'out'], [0.42, 1.06], [0.5, 0, 'in3'], [1, 0]), h = kf(t, [0.42, 0], [0.5, 1, 'in3'], [0.6, 1.1, 'out'], [0.72, 0.9], [1, 0]), b = hover(p, c, 0.5), k = kf(t, [0.05, 0], [0.32, 1, 'out'], [0.72, 1], [1, 0]);
    p.pos('hips', 0, 0.05 * w - 0.05 * h, -0.08 * w + 0.12 * h); p.rot('hips', -6 * w + 12 * h, 0, 0); p.rot('spine', -7 * w + 8 * h, 0, 0); p.rot('chest', -10 * w + 10 * h, -8 * w + 6 * h, 0); p.rot('head', 8 * w - 22 * h, 0, 5 * w);
    put(p, 'R', via(t, [0, ...REST_R], [0.2, -0.18, 1.4, 0.44, 'out'], [0.34, -0.62, 1.46, 0.22, 'io'], [0.42, -0.65, 1.47, 0.19], [0.5, -0.13, 1.4, 0.58, 'in3'], [0.62, -0.17, 1.4, 0.6, 'out'], [1, ...REST_R]), b); put(p, 'L', via(t, [0, ...REST_L], [0.2, 0.16, 1.42, 0.44, 'out'], [0.34, 0.62, 1.46, 0.22, 'io'], [0.42, 0.65, 1.47, 0.19], [0.49, 0.12, 1.42, 0.58, 'in3'], [0.62, 0.17, 1.42, 0.6, 'out'], [1, ...REST_L]), b);
    const pinch = kf(t, [0, 0], [0.18, 1, 'out'], [0.44, 1], [0.5, -0.3, 'out5'], [0.8, 0]); curl(p, 'R', 46 * pinch, 48 * pinch, 16 * pinch, 34 * pinch); curl(p, 'L', 46 * pinch, 48 * pinch, 58 * pinch, 34 * pinch); p.rot('hand.R', 0, 26 * h, 0); p.rot('hand.L', 0, -26 * h, 0);
    orb(p, via(t, [0, 0, 1.3, 0.5], [0.3, 0, 1.46, 0.5], [0.42, 0, 1.47, 0.46], [0.5, 0, 1.44, 0.95, 'in3'], [0.62, 0, 1.4, 0.9], [1, 0, 1.3, 0.5]), b, kf(t, [0, 1], [0.3, 0.45], [0.43, 0.3], [0.5, 1.35, 'out'], [0.56, 0.4], [1, 1]));
    tabs(p, { b, k, to: i => [0, 1.44 + 0.16 * (i === 1 ? -1 : 0.5) * (1 - w), 0.86 + 0.3 * i - 0.2 * h * (3 - i) * 0.4, 0, 0, 60 * i + kf(t, [0.2, 0], [0.42, 60], [0.9, 420, 'out3'])] }); robe(p, -10 * w + 16 * h); cosmos(p, { halo: 200 * h, ring: 500 * w, a: { s: 1 + h }, b: { s: 1 + w } });
  }, { hit: 0.5, upper: true }),

  // Collapsing Star: the right hand reaches into his own cowl and plucks out an eye. The left slaps it away before he can explain
  collapsingstar: clip(1.15, (p, t, c) => {
    const b = hover(p, c, 0.5), reach = kf(t, [0, 0], [0.2, 1, 'out'], [0.28, 1], [0.42, 0, 'io']), hold = kf(t, [0.26, 0], [0.42, 1, 'out'], [0.53, 1], [0.56, 0]), h = kf(t, [0.46, 0], [0.55, 1, 'in3'], [0.66, 1.08, 'out'], [0.76, 0.9], [1, 0]), w = kf(t, [0.3, 0], [0.46, 1, 'out'], [0.55, 0, 'in3']);
    p.pos('hips', 0, 0.02 * hold - 0.05 * h, 0.1 * h - 0.05 * w); p.rot('hips', 9 * h, 10 * w - 18 * h, 0); p.rot('spine', -3 * reach + 5 * h, 8 * w - 12 * h, 0); p.rot('chest', -4 * reach + 8 * h, 14 * w - 18 * h, 4 * w); p.rot('head', 12 * reach - 6 * h, -14 * reach - 10 * w + 28 * h, 8 * reach - 6 * w);
    const s: V3 = via(t, [0.2, -0.04, 1.92, 0.12], [0.28, -0.05, 1.9, 0.16], [0.42, -0.12, 1.62, 0.62, 'out'], [0.5, -0.12, 1.64, 0.62], [0.55, -0.02, 1.5, 0.9, 'in3'], [0.62, 0.0, 1.2, 2.0, 'lin'], [0.63, -0.04, 1.92, 0.085]);
    put(p, 'R', via(t, [0, ...REST_R], [0.2, -0.17, 1.72, 0.17, 'out'], [0.28, -0.17, 1.72, 0.19], [0.42, -0.26, 1.48, 0.42, 'out'], [0.53, -0.27, 1.49, 0.42], [0.62, -0.38, 1.36, 0.34, 'out'], [1, ...REST_R]), b); p.rot('hand.R', -8 * reach - 20 * hold, 14 * reach, 14 * reach); curl(p, 'R', 30 * reach + 44 * hold, 30 * reach + 42 * hold, 14 * reach + 8 * hold, 30 * hold + 16 * reach);
    put(p, 'L', via(t, [0, ...REST_L], [0.3, 0.36, 1.2, 0.2], [0.46, 0.56, 1.56, 0.12, 'out'], [0.55, 0.02, 1.52, 0.6, 'in3'], [0.65, -0.12, 1.42, 0.54, 'out'], [1, ...REST_L]), b); p.rot('hand.L', 0, 30 * w - 30 * h, -20 * w); curl(p, 'L', -14 * w + 6 * h, -14 * w + 6 * h, -12 * w + 8 * h, 0);
    orb(p, [0.26 * hold, 1.24 - 0.12 * hold, 0.44], b, 1 - 0.3 * hold); const out = t > 0.2 && t < 0.63, back = kf(t, [0.7, 0], [0.86, 1, 'back']);
    tabs(p, { b, r: 1 + 0.18 * hold }); robe(p, -6 * w + 13 * h); cosmos(p, { stars: 90 * reach, halo: 120 * h, a: { x: -0.02 * hold, s: 1 + 0.8 * w + 0.6 * h }, b: out ? { x: s[0] + 0.04, y: s[1] - 1.92 + b, z: s[2] - 0.085, s: 1 + 2.1 * hold + 1.6 * kf(t, [0.52, 0], [0.56, 1], [0.62, 0.2]) } : { s: t <= 0.2 ? 1 : 0.02 + 0.98 * back } });
  }, { hit: 0.55, upper: true }),

  // Null Cage: right hand draws a neat box in the air, left hand crumples it
  nullcage: clip(0.95, (p, t, c) => {
    const b = hover(p, c, 0.5), d1 = kf(t, [0, 0], [0.16, 1, 'out'], [0.3, 1], [0.44, 0]), w = kf(t, [0.2, 0], [0.4, 1, 'out'], [0.46, 1.05], [0.54, 0, 'in3']), h = kf(t, [0.44, 0], [0.54, 1, 'in3'], [0.76, 1], [1, 0]), k = kf(t, [0.04, 0], [0.28, 1, 'out'], [0.8, 1], [1, 0]);
    p.pos('hips', 0, -0.03 * h, 0.05 * h); p.rot('hips', 4 * h, -8 * d1 + 12 * w - 6 * h, 0); p.rot('spine', 0, -6 * d1 + 6 * w, 0); p.rot('chest', 8 * h - 5 * w, -10 * d1 + 14 * w - 10 * h, -3 * w); p.rot('head', 6 * h - 3 * d1, 12 * d1 - 20 * w + 12 * h, 10 * h);
    put(p, 'R', via(t, [0, ...REST_R], [0.12, -0.42, 1.74, 0.36, 'out'], [0.2, -0.42, 1.28, 0.44, 'io'], [0.28, -0.02, 1.28, 0.5, 'io'], [0.36, -0.04, 1.66, 0.44, 'io'], [0.46, -0.3, 1.6, 0.3], [0.6, -0.36, 1.24, 0.2], [1, ...REST_R]), b); p.rot('hand.R', -14 * d1, 0, 0); curl(p, 'R', -6 * d1 + 10 * h, -4 * d1 + 10 * h, 72 * Math.max(d1, 0) + 14 * h, 42 * d1);
    put(p, 'L', via(t, [0, ...REST_L], [0.3, 0.44, 1.34, 0.3], [0.4, 0.52, 1.6, 0.22, 'out'], [0.46, 0.54, 1.62, 0.2], [0.54, 0.08, 1.42, 0.62, 'in3'], [0.7, 0.1, 1.4, 0.6], [1, ...REST_L]), b); p.rot('hand.L', -20 * w - 20 * h, 10 * w, -24 * w); curl(p, 'L', -12 * w + 84 * h, -12 * w + 86 * h, -10 * w + 88 * h, 60 * h);
    orb(p, via(t, [0, 0, 1.3, 0.5], [0.3, 0, 1.06, 0.42], [0.8, 0, 1.08, 0.42], [1, 0, 1.3, 0.5]), b, 1 - 0.35 * k);
    tabs(p, { b, k, to: i => { const a = i * 120 + kf(t, [0.28, 0], [0.46, 40], [0.54, 200, 'in3'], [0.8, 240, 'out']), r = kf(t, [0.2, 0.42], [0.46, 0.5], [0.54, 0.13, 'in3'], [0.8, 0.13], [1, 0.4]); return [r * Math.sin(a * D), 1.5, 1.12 + r * Math.cos(a * D), a, 0, 0]; } }); robe(p, 6 * h); cosmos(p, { halo: -160 * h, ring: 300 * h, a: { s: 1 + 1.2 * h }, b: { s: 1 + 0.7 * d1 } });
  }, { hit: 0.54, upper: true }),

  // Gravity Well: the right hand presses the air down, politely. The left lands on top of it and leans
  gravitywell: clip(1.05, (p, t, c) => {
    const b = hover(p, c, 0.4), up = kf(t, [0, 0], [0.24, 1, 'out'], [0.36, 0.8], [0.52, 0, 'in3'], [1, 0]), one = kf(t, [0.24, 0], [0.36, 1, 'in']), two = kf(t, [0.4, 0], [0.52, 1, 'in3'], [0.76, 1], [1, 0]);
    p.pos('hips', 0, 0.16 * up - 0.05 * one * (1 - two) - 0.17 * two, 0.04 * two); p.rot('hips', -4 * up + 6 * two, 0, 0); p.rot('spine', -8 * up + 12 * two, 0, 0); p.rot('chest', -10 * up + 14 * two, -6 * one * (1 - two), 0); p.rot('head', -8 * up + 6 * two, 8 * up, -6 * two);
    put(p, 'R', via(t, [0, ...REST_R], [0.24, -0.26, 1.86, 0.24, 'out'], [0.36, -0.14, 1.54, 0.42, 'in'], [0.42, -0.14, 1.56, 0.42], [0.52, -0.12, 1.0, 0.46, 'in3'], [0.76, -0.12, 1.02, 0.46], [1, ...REST_R]), b); put(p, 'L', via(t, [0, ...REST_L], [0.24, 0.34, 1.5, 0.26, 'out'], [0.4, 0.3, 1.94, 0.22, 'out'], [0.52, 0.12, 1.08, 0.48, 'in3'], [0.76, 0.12, 1.1, 0.48], [1, ...REST_L]), b);
    const flat = Math.max(one, two) * (1 - kf(t, [0.76, 0], [1, 1])); p.rot('hand.R', 20 * flat, 20 * flat, 62 * flat); p.rot('hand.L', 20 * flat, -20 * flat, -62 * flat); curl(p, 'R', -10 * up - 6 * flat, -8 * up - 6 * flat, -8 * up - 6 * flat, 0); curl(p, 'L', 22 * up - 10 * two, 22 * up - 8 * two, 24 * up - 8 * two, 0);
    orb(p, via(t, [0, 0, 1.3, 0.5], [0.24, 0, 1.62, 0.52, 'out'], [0.36, 0, 1.34, 0.56], [0.42, 0, 1.36, 0.56], [0.53, 0, 0.62, 0.72, 'in3'], [0.76, 0, 0.66, 0.72], [1, 0, 1.3, 0.5]), b, 1 + 0.25 * up + 0.25 * two);
    tabs(p, { b, k: kf(t, [0.1, 0], [0.26, 0.6], [0.4, 0.6], [0.53, 1, 'in3'], [0.76, 1], [1, 0]), to: i => { const a = i * 120 + 60; return [0.95 * Math.sin(a * D), lerp(1.7, 0.2, two), 0.95 * Math.cos(a * D), a, 70 * two, 0]; } }); robe(p, -4 * up + 5 * two); cosmos(p, { halo: 90 * two, tilt: -14 * two, a: { s: 1 + 1.1 * two }, b: { s: 1 + 0.6 * up } });
  }, { hit: 0.52 }),

  // Astral Echo: he makes the sign. A beat later, the other one makes it too, and the lights change seats
  astralecho: clip(1.05, (p, t, c) => {
    const b = hover(p, c, 0.5), a1 = (u: number): V3 => via(u, [0, ...REST_R], [0.18, -0.24, 1.5, 0.4, 'out'], [0.36, -0.36, 1.98, 0.18, 'io'], [0.5, -0.66, 1.62, 0.12, 'io'], [0.66, -0.4, 1.3, 0.3, 'io'], [0.85, ...REST_R]), r = a1(t), l = a1(t - 0.15), f = kf(t, [0.3, 0], [0.46, 1, 'back'], [0.72, 1], [1, 0]);
    put(p, 'R', r, b); put(p, 'L', [-l[0], l[1], l[2]], b); const sgn = (u: number) => kf(u, [0, 0], [0.12, 1, 'out'], [0.62, 1], [0.85, 0]); curl(p, 'R', -4 * sgn(t), -4 * sgn(t), 70 * sgn(t), 40 * sgn(t)); curl(p, 'L', -4 * sgn(t - 0.15), -4 * sgn(t - 0.15), 70 * sgn(t - 0.15), 40 * sgn(t - 0.15));
    p.pos('hips', 0, 0.07 * f, 0); p.rot('spine', -5 * f, 0, 0); p.rot('chest', -8 * f, -8 * kf(t, [0, 0], [0.3, 1], [0.6, -1], [0.9, 0]), 0); p.rot('head', -8 * f + 3 * Math.sin(t * 70) * f * (1 - f * 0.6), 10 * kf(t, [0, 0], [0.25, -1], [0.55, 1], [0.9, 0]), 0);
    orb(p, [0, 1.3 + 0.12 * f, 0.5], b, 1 + 0.3 * f); tabs(p, { b, h: 0.14 * f, r: 1 - 0.18 * f, turn: kf(t, [0.05, 0], [0.95, 360, 'io']) - (t >= 0.95 ? 360 : 0) }); robe(p, 4 * f, 3 * sin(t));
    const sw = kf(t, [0.24, 0], [0.5, 180, 'io']) * D, fade = kf(t, [0.88, 1], [0.94, 0], [0.95, 0], [1, 1]), done = t > 0.94, k = done ? 0 : 1; // orbit each other, trade places, blink back
    cosmos(p, { halo: 360 * kf(t, [0.1, 0], [0.9, 1]), ring: 400 * f, stars: 60 * f, a: { x: k * 0.0415 * (Math.cos(sw) - 1), y: k * (0.05 * Math.sin(sw) - 0.0125 * (1 - Math.cos(sw))), s: (1 + 0.6 * f) * fade }, b: { x: k * 0.0415 * (1 - Math.cos(sw)), y: k * (-0.05 * Math.sin(sw) + 0.0125 * (1 - Math.cos(sw))), s: (1 + 0.6 * f) * fade } });
  }, { hit: 0.46, upper: true }),

  // Voidsight: pulls the cowl open with both hands, the way one opens curtains
  voidsight: clip(0.95, (p, t, c) => {
    const b = hover(p, c, 0.5), g = kf(t, [0, 0], [0.26, 1, 'out'], [0.66, 1], [0.92, 0]), o = kf(t, [0.32, 0], [0.42, 1, 'back'], [0.66, 1], [0.8, 0]);
    put(p, 'R', [lerp(-0.3, -0.19 - 0.05 * o, g), lerp(1.235, 1.76 + 0.03 * o, g), lerp(0.28, 0.2 + 0.04 * o, g)], b, 1, -0.4 * g, 0.3 * g); put(p, 'L', [lerp(0.3, 0.2 + 0.05 * o, g), lerp(1.235, 1.74 + 0.05 * o, g), lerp(0.28, 0.2 + 0.04 * o, g)], b, 1, 0.4 * g, 0.3 * g); p.both('hand', -10 * g, 8 * g, -8 * g); curl(p, 'R', 44 * g, 42 * g, 40 * g, 10 * g); curl(p, 'L', 50 * g, 46 * g, 44 * g, 10 * g);
    p.pos('hips', 0, 0.03 * o, 0.07 * o - 0.03 * g); p.rot('hips', 6 * o, 0, 0); p.rot('spine', -6 * g + 12 * o, 0, 0); p.rot('chest', -6 * g + 12 * o, 0, 0); p.rot('neck', 6 * o, 0, 0); p.rot('head', 14 * g - 18 * o, 0, 2 * Math.sin(t * 80) * o);
    orb(p, [0, lerp(1.3, 1.16, g), lerp(0.5, 0.46, g)], b, 1 - 0.25 * g); tabs(p, { b, r: 1 + 0.15 * o, h: 0.1 * o }); robe(p, 8 * o); cosmos(p, { stars: 300 * kf(t, [0.3, 0], [0.9, 1, 'out3']), halo: 120 * o, tilt: 10 * o, a: { s: 1 + 1.7 * o, x: 0.006 * o, z: 0.03 * o }, b: { s: 1 + 1.7 * o, x: -0.006 * o, z: 0.03 * o } });
  }, { hit: 0.42, upper: true }),

  // Event Horizon: the door he was warned about. The left hauls it open, the right tries to hold it shut, and loses
  eventhorizon: clip(1.9, (p, t, c) => {
    const b = hover(p, c, 0.3), o = kf(t, [0.06, 0], [0.42, 1, 'io'], [0.52, 1.08], [0.6, 0, 'in3']), h = kf(t, [0.52, 0], [0.6, 1, 'in3'], [0.68, 1.12, 'out'], [0.8, 1], [1, 0]), fight = kf(t, [0.08, 0], [0.18, 1], [0.32, 1], [0.42, 0]), sh = Math.sin(t * 150) * (0.35 * o + 0.5 * fight);
    p.pos('hips', 0, 0.34 * o - 0.1 * h, -0.12 * o + 0.16 * h); p.rot('hips', -8 * o + 10 * h, 8 * fight - 4 * h, 0); p.rot('spine', -14 * o + 12 * h + sh, 6 * fight, 0); p.rot('chest', -16 * o + 14 * h + sh, 6 * fight, 5 * fight); p.rot('neck', -8 * o, 0, 0); p.rot('head', -14 * o - 14 * h + sh, -12 * fight, sh * 2);
    put(p, 'L', via(t, [0, ...REST_L], [0.12, 0.14, 1.5, 0.48, 'out'], [0.24, 0.5, 1.62, 0.3, 'io'], [0.42, 0.74, 1.94, 0.14, 'io'], [0.52, 0.72, 2.0, 0.08], [0.6, 0.15, 1.42, 0.94, 'in3'], [0.7, 0.18, 1.36, 0.98, 'out'], [0.8, 0.2, 1.34, 0.9], [1, ...REST_L]), b); put(p, 'R', via(t, [0, ...REST_R], [0.12, -0.14, 1.5, 0.48, 'out'], [0.3, -0.2, 1.54, 0.46], [0.34, -0.26, 1.6, 0.42], [0.42, -0.72, 1.92, 0.14, 'in'], [0.52, -0.72, 2.0, 0.08], [0.6, -0.15, 1.42, 0.94, 'in3'], [0.7, -0.18, 1.36, 0.98, 'out'], [0.8, -0.2, 1.34, 0.9], [1, ...REST_R]), b);
    curl(p, 'L', 40 * fight - 16 * o + 6 * h, 40 * fight - 14 * o + 6 * h, 40 * fight - 12 * o + 6 * h, 14 * fight); curl(p, 'R', 34 * fight - 16 * o - 10 * h, 34 * fight - 14 * o - 8 * h, 34 * fight - 12 * o - 8 * h, 14 * fight); p.rot('hand.L', -40 * h - 20 * o, -16 * h, 0); p.rot('hand.R', -40 * h - 20 * o, 16 * h, 0); p.both('clav', 0, 0, 12 * o);
    orb(p, via(t, [0, 0, 1.3, 0.5], [0.14, 0, 1.52, 0.6], [0.42, 0, 2.06, 0.72, 'io'], [0.52, 0, 2.14, 0.66], [0.6, 0, 1.5, 1.5, 'in3'], [0.68, 0, 1.2, 1.9, 'out'], [0.72, 0, 1.3, 0.6], [1, 0, 1.3, 0.5]), b, kf(t, [0, 1], [0.12, 0.8], [0.42, 2.7, 'io'], [0.52, 3.0], [0.6, 1.6, 'in3'], [0.68, 0.05], [0.72, 0.05], [0.95, 1, 'back']));
    tabs(p, { b, h: 0.5 * o, r: 1 + 0.35 * o - 0.1 * h, turn: kf(t, [0.05, 0], [0.55, 540, 'in'], [1, 720, 'out']) - (t >= 1 ? 720 : 0) }); robe(p, -15 * o + 18 * h, 3 * sin(t * 3) * o); p.both('ribA', -20 * o, 0, 14 * o); cosmos(p, { halo: 540 * kf(t, [0.1, 0], [0.6, 0.8, 'in'], [1, 1, 'out']), ring: 900 * o, stars: 220 * o, a: { s: 1 + 1.5 * o + 0.8 * h }, b: { s: 1 + 0.4 * o + 0.8 * h - 0.4 * fight } });
  }, { hit: 0.6 }),

  // held open: for as long as the black sun burns
  channel: clip(1.4, (p, t, c) => {
    const sh = Math.sin(c.time * 40) * 0.7, b = 0.03 * sin(t); p.pos('hips', 0, 0.26 + b, -0.06); p.rot('hips', 6, 0, 2 * sin(t)); p.rot('spine', -6 + sh, 0, 0); p.rot('chest', -8 + sh, 0, 0); p.rot('head', -6 + sh, 5 * sin(t), 3 * sin(t, 0.3));
    put(p, 'L', [0.56 + 0.03 * sin(t), 1.76, 0.36], b); put(p, 'R', [-0.52 + 0.03 * sin(t, 0.4), 1.7, 0.4], b); curl(p, 'L', -14 + 6 * sin(t * 2), -12 + 6 * sin(t * 2, 0.1), -10 + 6 * sin(t * 2, 0.2), 0); curl(p, 'R', 6, 6, 8, 0); p.both('hand', -30, 0, 0); p.both('clav', 0, 0, 8);
    orb(p, [0, 1.62, 0.86], b, 1.7 + 0.1 * sin(t * 2)); tabs(p, { b, h: 0.4, r: 1.3, turn: t * 360 }); robe(p, -9 + 3 * sin(t, 0.2), 3 * sin(t)); p.both('ribA', -14, 0, 10); cosmos(p, { halo: -360 * t, ring: 720 * t, stars: 360 * t, a: { s: 1.8 }, b: { s: 1.5 } });
  }, { loop: true }),

  hit: clip(0.3, (p, t) => { const k = kf(t, [0, 0], [0.22, 1, 'out'], [1, 0]); p.rot('chest', -13 * k, 8 * k, 0); p.rot('head', -14 * k, -12 * k, 6 * k); put(p, 'L', [0.3 + 0.1 * k, 1.235 + 0.12 * k, 0.28]); put(p, 'R', [-0.3 - 0.06 * k, 1.235 + 0.05 * k, 0.28]); orb(p, [0.05 * k, 1.3 + 0.07 * k, 0.5 + 0.06 * k], 0, 1 - 0.15 * k); tabs(p, { r: 1 + 0.2 * k }); cosmos(p, { tilt: -12 * k, a: { x: 0.014 * k, y: 0.012 * k, s: 1 + 0.4 * k }, b: { x: -0.012 * k, y: -0.01 * k, s: 1 - 0.4 * k } }); }, { upper: true }),

  // seeing stars, literally: the two lights chase each other round the cowl
  stun: clip(1.8, (p, t, c) => {
    const a = t * Math.PI * 4, b = 0.02 * sin(t * 2); p.pos('hips', 0.02 * sin(t), -0.12 + b, 0); p.rot('hips', 4, 0, 6 * sin(t)); p.rot('spine', 12, 0, -4 * sin(t)); p.rot('chest', 14, 6 * sin(t, 0.2), -4 * sin(t)); p.rot('head', 16 + 6 * sin(t, 0.25), 12 * sin(t), 16 * sin(t, 0.1));
    p.both('armU', 6, 0, 2); p.rot('armL.L', 44 + 5 * sin(t), 0, 0); p.rot('armL.R', 50 + 5 * sin(t, 0.3), 0, 0); curl(p, 'L', 20, 24, 28, 6); curl(p, 'R', 22, 24, 28, 6);
    orb(p, [0.16 * sin(t), 0.98 + 0.05 * sin(t * 2), 0.5], b, 0.85 + 0.06 * sin(t * 3)); tabs(p, { h: -0.3 + 0.08 * sin(t * 2), r: 0.95 }); robe(p, -3, 4 * sin(t)); cosmos(p, { tilt: 14 * sin(t), a: { x: -0.0415 + 0.05 * Math.cos(a), y: -0.012 + 0.05 * Math.sin(a), s: 1.1 }, b: { x: 0.0415 - 0.05 * Math.cos(a), y: 0.012 - 0.05 * Math.sin(a), s: 0.95 } });
  }, { loop: true }),

  // Nobody was wearing the robe. One light leaves; the other stays a moment to make sure
  die: clip(2.2, (p, t) => {
    const j = kf(t, [0, 0], [0.09, 1, 'out'], [0.2, 0]), f = kf(t, [0.12, 0], [0.42, 1, 'in'], [0.5, 0.97], [0.56, 1]), g = kf(t, [0.24, 0], [0.5, 1, 'in']), last = kf(t, [0.56, 0], [0.78, 1, 'io']);
    p.pos('hips', 0, 0.06 * j - 0.86 * f, 0.1 * f); p.rot('hips', -8 * j + 34 * f + 22 * g, 0, 8 * f); p.rot('spine', -8 * j + 16 * f, 0, 6 * f); p.rot('chest', -12 * j + 18 * f, 10 * f, 0); p.rot('neck', 8 * f, 0, 0); p.rot('head', -18 * j + 14 * f, 0, 18 * g); p.scl('chest', 1 - 0.16 * f); p.scl('legRobe1', 1 - 0.18 * f);
    p.rot('legRobe1', 24 * f, 0, 0); p.rot('legRobe2', 12 * f, 0, 0); p.rot('legRobe3', 8 * f, 0, 0); p.scl('legRobe3', 1 - 0.3 * f); p.both('ribA', -34 * f, 0, 12 * f); p.rot('armU.L', -20 * j - 30 * f, 0, 30 * j + 34 * f); p.rot('armU.R', -20 * j - 20 * f, 0, -30 * j - 44 * f); p.both('armL', 30 * f, 0, 0); curl(p, 'L', -16 * j + 40 * f, -16 * j + 44 * f, -16 * j + 48 * f, 20 * f); curl(p, 'R', -16 * j + 30 * f, -16 * j + 34 * f, -16 * j + 38 * f, 14 * f);
    const oy = kf(t, [0.05, 1.3], [0.1, 1.4, 'out'], [0.46, 0.12, 'bounce']), oz = kf(t, [0.1, 0.5], [0.8, 1.25, 'out']); orb(p, [0.06 * t, oy, oz], 0, kf(t, [0.62, 1], [0.8, 0.02, 'in'])); p.rot('orb', 300 * kf(t, [0.1, 0], [0.8, 1, 'out']), 0, 0);
    const w = clock(); TAB.forEach(([a, R, Y], i) => { const th = (a + w * 20) * D, d = kf(t, [0.14 + 0.07 * i, 0], [0.34 + 0.07 * i, 1, 'in'], [0.38 + 0.07 * i, 0.94, 'out'], [0.42 + 0.07 * i, 1, 'in']); p.pos('tab' + (i + 1), R * (Math.sin(th) - Math.sin(a * D)), -(Y - 0.05) * d, R * (Math.cos(th) - Math.cos(a * D))); p.rot('tab' + (i + 1), 84 * d, w * 20, 10 * d * (i - 1)); });
    cosmos(p, { tilt: -30 * f, stars: 200 * f, a: { x: 0.02 * j, y: 0.02 * j, s: kf(t, [0.1, 1.5], [0.24, 0.01]) }, b: { y: -0.44 * last, x: 0.07 * Math.sin(t * 24) * last, z: -1.2 * last, s: (1 + 1.4 * last) * kf(t, [0.86, 1], [0.9, 0.2], [0.93, 1.3], [0.985, 0.01, 'in']) } }); p.pos('halo', 0, -0.3 * f, -0.12 * f); p.rot('halo', 0, 0, 160 * f);
  }),

  // The right hand offers a handshake. The left considers it. Science wins, for once
  victory: clip(4.4, (p, t, c) => {
    const b = hover(p, c), offer = kf(t, [0.02, 0], [0.1, 1, 'out'], [0.46, 1], [0.54, 0]), take = kf(t, [0.16, 0], [0.24, 1, 'in'], [0.46, 1], [0.54, 0]), shake = kf(t, [0.25, 0], [0.28, 1], [0.42, 1], [0.46, 0]) * Math.sin(t * Math.PI * 2 * 16), up = kf(t, [0.5, 0], [0.6, 1, 'back'], [0.88, 1], [1, 0]);
    put(p, 'R', [lerp(lerp(-0.3, -0.17, offer), -0.52, up), lerp(lerp(1.235, 1.36, offer), 2.13 + 0.03 * sin(t * 6), up) + 0.05 * shake, lerp(lerp(0.28, 0.4, offer), 0.0, up)], b); put(p, 'L', [lerp(lerp(0.3, 0.42 - 0.24 * take, Math.max(offer, take)), 0.5, up), lerp(lerp(1.235, 1.5 - 0.13 * take, Math.max(offer * 0.8, take)), 2.1 + 0.03 * sin(t * 6, 0.5), up) + 0.05 * shake, lerp(lerp(0.28, 0.18 + 0.23 * take, Math.max(offer, take)), 0.0, up)], b);
    curl(p, 'R', 34 * take - 10 * up, 36 * take - 10 * up, 40 * take - 8 * up, 24 * take); curl(p, 'L', (offer - take) * 30 + 40 * take - 12 * up, 40 * take - 12 * up, 44 * take - 10 * up, 24 * take); p.both('clav', 0, 0, 12 * up);
    p.rot('spine', -4 * up, 0, 0); p.rot('chest', -8 * up + 3 * offer, 0, 0); const q = kf(t, [0.08, 0], [0.13, 1], [0.18, 1], [0.24, 0]); p.rot('head', 14 * offer * (1 - up) + 4 * shake - 18 * up, 16 * q - 10 * kf(t, [0.3, 0], [0.34, 1], [0.44, 1], [0.5, 0]), 8 * q); p.pos('hips', 0, 0.12 * up, 0);
    orb(p, [0, lerp(1.3 - 0.2 * offer, 2.62 + 0.05 * sin(t * 4), up), lerp(0.5, 0.3, up)], b, 1 - 0.25 * offer + 0.6 * up); tabs(p, { b, h: 0.55 * up, turn: 360 * kf(t, [0.5, 0], [1, 1]) }); robe(p, 3 * up, 3 * sin(t * 2)); cosmos(p, { halo: 360 * kf(t, [0.5, 0], [1, 1]), ring: 720 * kf(t, [0.5, 0], [1, 1]), a: { s: 1 + 0.5 * up + 0.4 * q }, b: { s: 1 + 0.5 * up } });
  }, { loop: true }),

  // Left hand does the talking. Right hand has heard enough and shuts it
  taunt: clip(2.4, (p, t, c) => {
    const b = hover(p, c), a = kf(t, [0, 0], [0.12, 1, 'out'], [0.68, 1], [0.86, 0]), shut = kf(t, [0.44, 0], [0.53, 1, 'in3'], [0.7, 1], [0.86, 0]), yap = a * (1 - shut) * (0.5 + 0.5 * Math.sin(t * Math.PI * 2 * 11)), dn = kf(t, [0.55, 0], [0.68, 1], [0.8, 0]);
    put(p, 'L', [lerp(0.3, 0.42 - 0.06 * shut, a), lerp(1.235, 1.62 - 0.22 * dn, a), lerp(0.28, 0.24, a)], b); p.rot('hand.L', -30 * a, -26 * a, 20 * a); curl(p, 'L', 10 * a + 54 * yap + 60 * shut, 10 * a + 54 * yap + 60 * shut, 10 * a + 54 * yap + 60 * shut, 8 * a + 30 * yap + 30 * shut);
    const r = kf(t, [0.3, 0], [0.42, 0.7, 'out'], [0.53, 1, 'in3'], [0.72, 1], [0.92, 0]); put(p, 'R', [lerp(-0.3, 0.16, r), lerp(1.235, 1.6 - 0.22 * dn, r), lerp(0.28, 0.42, r)], b); curl(p, 'R', 62 * shut - 12 * r * (1 - shut), 62 * shut, 62 * shut, 30 * shut);
    p.rot('chest', 0, 8 * a - 6 * shut, 0); p.rot('head', -4 * a + 8 * dn, 24 * a * (1 - shut) - 6 * dn, 9 * a * (1 - shut) - 10 * dn); orb(p, [-0.16 * a, 1.24, 0.46], b); tabs(p, { b }); robe(p, 0, 3 * sin(t)); cosmos(p, { a: { s: 1 + 0.6 * yap - 0.5 * dn, x: 0.012 * a * (1 - shut) }, b: { s: 1 + 0.6 * shut } });
  }, { upper: true }),

  // unfolds out of the orb, inside first
  spawn: clip(1.2, (p, t) => {
    const g = kf(t, [0.08, 0.02], [0.5, 1.06, 'out3'], [0.64, 1, 'io']), k = 1 - Math.min(1, g), f = kf(t, [0.42, 0], [0.6, 1, 'back'], [1, 0]); p.scl('hips', Math.max(0.02, g)); p.pos('hips', 0, 0.3 * k + 0.05 * f, 0.5 * k); p.rot('hips', 0, -300 * k, 0); p.rot('chest', 20 * k - 10 * f, 0, 0); p.rot('head', 26 * k - 12 * f, 0, 0);
    p.both('armU', -10 * f, 0, 30 * f); p.both('armL', 20 * f, 0, 0); curl(p, 'L', -14 * f); curl(p, 'R', -14 * f); orb(p, [0, 1.3, 0.5], 0, kf(t, [0, 0.05], [0.12, 2.0, 'out'], [0.4, 0.8], [1, 1])); tabs(p, { r: Math.max(0.05, g), turn: -360 * k }); robe(p, 24 * k); cosmos(p, { halo: 300 * k, a: { s: kf(t, [0.56, 0.01], [0.68, 1.8, 'out'], [0.9, 1]) }, b: { s: kf(t, [0.44, 0.01], [0.56, 1.8, 'out'], [0.8, 1]) } });
  }),
};
// the game looks clips up by ability id
export const clips: Clips = { ...own };
