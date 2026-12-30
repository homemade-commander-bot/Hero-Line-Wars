// Gorvana Emberhide: heavy, swaggering, always half a breath from breaking something. Fists and axes are posed in root space (see act.ts): one row = grip x y z, where the
// haft points, where the edge looks, told as for her left side.
import { Act, kv, type V } from '../act';
import { clip, gait, kf, sin, wob, type ClipCtx, type Clips } from '../lib';
import type { Pose } from '../../view/rig';

const LOW = [0.6, 1.1, 0.2, 0.42, -0.74, 0.5, 0.82, 0.5, 0.2], HIGH = [0.6, 1.4, 0.32, 0.24, 0.92, 0.3, 0.95, -0.2, -0.1], GUARD = [0.5, 1.28, 0.42, 0.22, 0.52, 0.82, 0.5, -0.8, 0.3];
/** open 0 = folded behind her, 1 = spread */
const wings = (a: Act, open: number, flap = 0) => { a.both('wing', -4 * open, 30 - 44 * open, -8 + 18 * open + flap * 0.6).both('wingE', 0, 10 - 12 * open, -6 + 8 * open + flap * 0.35).both('wingB', 0, 14 - 20 * open, -30 + 38 * open + flap * 0.5); };
/** curl > 0 brings the tail round to her left, up lifts it */
const tail = (a: Act, t: number, swing = 10, up = 0, curl = 0) => { for (let i = 1; i <= 5; i++) a.rot('tail' + i, up * (i < 3 ? 1 : 0.4) - (i > 3 ? curl * 0.4 : 0), sin(t, -i * 0.11) * swing - curl * (i < 4 ? 1 : 1.5), 0); };
const face = (a: Act, c: ClipCtx, jaw = 0, frown = 0.5) => { const b = c.time % 3.7, k = b < 0.16 ? 1 - Math.abs(b - 0.08) / 0.08 : 0; a.both('lid', 50 * k, 0, 0).both('brow', 0, 0, 10 * frown).rot('jaw', jaw); };
const L = (a: Act, k: number[], pole?: V) => a.wield('L', 'axe.L', k, pole), R = (a: Act, k: number[], pole?: V) => a.wield('R', 'axe.R', k, pole);
/** the haft rolls in the fist: the edge goes once round */
const flick = (k: number[], turns: number) => { if (!turns) return k; const f = k.slice(3, 6), n = Math.hypot(f[0], f[1], f[2]), [x, y, z] = f.map(v => v / n), e = k.slice(6), c = Math.cos(turns * 6.2832), s = Math.sin(turns * 6.2832), d = (x * e[0] + y * e[1] + z * e[2]) * (1 - c); return [...k.slice(0, 6), e[0] * c + (y * e[2] - z * e[1]) * s + x * d, e[1] * c + (z * e[0] - x * e[2]) * s + y * d, e[2] * c + (x * e[1] - y * e[0]) * s + z * d]; };
const breath = (a: Act, c: ClipCtx, amt = 1, rate = 0.3) => { const b = Math.sin(c.time * rate * 6.2832), w = c.time * 0.5; a.rot('spine', b * 1.1 * amt, wob(w, 2) * 1.2 * amt).rot('chest', -b * 2.4 * amt, wob(w, 3) * 1.4 * amt); return b; };
const FL = [0.1, 0, 0.17], FR = [-0.11, 0, -0.13], sway = (k: number[], x: number, y: number, z = 0) => { const r = k.slice(); r[0] += x; r[1] += y; r[2] += z; return r; };
const own: Clips = {
  idle: clip(6, (p: Pose, t, c) => { // one axe hangs, the other waits; she looks the road over, snorts, and rolls the haft in her fist
    const a = new Act(p), s = sin(t), sn = kf(t, [0.6, 0], [0.64, 1, 'out'], [0.7, 0]), tw = kf(t, [0.8, 0], [0.9, 1, 'io'], [1, 1]), up = kf(t, [0.77, 0], [0.83, 1], [0.92, 0]);
    a.body([0.02 * s, -0.075, 0, 3, -13, -2.5 + 1.5 * s]).feet(FL, FR, 0, 0, 14); const b = breath(a, c); a.look([kf(t, [0.16, 0.15], [0.25, 1.5], [0.42, 1.5], [0.5, -1.2], [0.7, -1.2], [0.78, 0.15]), 1.95, 4], 1, -8 * sn, 0, -4 + 5 * up); face(a, c, 13 * sn, 0.7);
    L(a, flick(sway(HIGH, 0.012 * s, 0.012 * b + 0.05 * up, 0), tw)); R(a, sway(LOW, -0.01 * s, 0.01 * b)); wings(a, 0.28 + 0.05 * b + 0.25 * sn, 2 * s); tail(a, c.time * 0.22, 8, 2, 15);
  }, { loop: true }),

  run: clip(0.72, (p, t, c) => { // low and forward, axes trailing like a second pair of wings
    gait(p, t, { stride: 3.1, lift: 0.26, bounce: 0.05, lean: 24, sway: 6, twist: 12, arm: 0, elbow: 0, duty: 0.38, heavy: 1, width: 0.03, roll: 0.45 });
    const a = new Act(p); a.T.hips = [0, -0.02, 0]; const w = sin(t, 0.25), k = (d: number) => [0.72, 1.12 + 0.05 * d, 0.02 + 0.2 * d, 0.55, -0.12 - 0.2 * d, -0.42 + 0.95 * d, 0.65, 0.6, 0.35]; a.R = {}; own_run(a, t);
    L(a, k(-w)); R(a, k(w)); wings(a, 0.5, 5 * sin(t * 2)); tail(a, t, 12, 14); face(a, c, 6, 0.8);
  }, { loop: true, stride: 3.1 }),

  attack1: clip(0.8, (p, t, c) => { // right axe: up over the shoulder, down across the body
    const a = new Act(p), w = kf(t, [0, 0], [0.32, 1, 'out'], [0.45, -1, 'in3'], [0.62, -1.1, 'out'], [1, 0]), b = Math.max(0, w), h = Math.max(0, -w);
    a.body([0.02, -0.1 - 0.1 * h, -0.08 * b + 0.2 * h, -8 * b + 24 * h, -34 * b + 36 * h, -6 * b + 8 * h]).feet([0.09, 0, 0.17 + 0.24 * h], [-0.11, 0, -0.13 - 0.1 * h], 0, 12 * h, 14); a.look([0, 1.7, 4]);
    R(a, kv(t, [0, LOW], [0.18, [0.72, 1.6, 0, 0.5, 0.6, 0.1, 0.5, 0.2, -0.8]], [0.34, [0.5, 2.18, -0.2, 0.2, 0.42, -0.88, 0.1, 0.9, 0.4], 'out'], [0.41, [0.2, 2.1, 0.5, -0.05, 0.85, 0.5, -0.2, 0.4, 0.9], 'in'], [0.46, [-0.02, 1.22, 0.84, -0.22, -0.26, 0.94, -0.35, -0.9, -0.3], 'lin'], [0.6, [-0.3, 0.92, 0.6, -0.62, -0.62, 0.45, -0.5, -0.3, -0.8], 'out'], [0.76, [-0.12, 1, 0.55, -0.3, -0.6, 0.7, 0.2, -0.7, -0.5]], [1, LOW]), [0.8, 0.1 + 0.5 * b, -0.4]);
    L(a, kv(t, [0, HIGH], [0.34, [0.52, 1.36, 0.42, 0.3, 0.8, 0.5, 0.9, -0.3, 0]], [0.5, [0.78, 1.3, -0.12, 0.6, 0.35, -0.7, 0.7, 0.1, 0.6]], [1, HIGH])); wings(a, 0.4 + 0.55 * h, -10 * b); tail(a, t, 5, 6 * h, 12 * w); face(a, c, 24 * h, 1);
  }, { hit: 0.45 }),

  attack2: clip(0.8, (p, t, c) => { // left axe: a flat cut that takes the whole back with it
    const a = new Act(p), w = kf(t, [0, 0], [0.32, 1, 'out'], [0.45, -1, 'in3'], [0.62, -1.1, 'out'], [1, 0]), b = Math.max(0, w), h = Math.max(0, -w);
    a.body([0, -0.12 - 0.04 * h, -0.06 * b + 0.17 * h, 2 * b + 14 * h, 40 * b - 42 * h, 5 * b - 7 * h]).feet([0.09, 0, 0.14 - 0.2 * h], [-0.1, 0, -0.1 + 0.36 * h], 12 * h, 0, 14); a.look([0, 1.7, 4]);
    L(a, kv(t, [0, HIGH], [0.32, [0.7, 1.72, -0.36, 0.62, 0.42, -0.66, 0.7, -0.2, 0.68], 'out'], [0.4, [0.78, 1.55, 0.42, 0.85, 0.08, 0.5, -0.5, 0, 0.86], 'in'], [0.46, [0.24, 1.4, 0.84, -0.18, -0.02, 0.98, -0.98, 0, -0.18], 'lin'], [0.58, [-0.3, 1.36, 0.6, -0.9, 0.1, 0.4, -0.4, 0, -0.9], 'out'], [0.76, [0.1, 1.36, 0.6, -0.2, 0.5, 0.8, -0.2, -0.8, 0.5]], [1, HIGH]), [0.8, 0.1, -0.5]);
    R(a, kv(t, [0, LOW], [0.32, [0.46, 1.2, 0.42, 0.1, 0.2, 0.95, 0.3, -0.95, 0.1]], [0.5, [0.82, 1.24, -0.2, 0.62, -0.1, -0.75, 0.6, 0.3, 0.5]], [1, LOW])); wings(a, 0.4 + 0.5 * h, -8 * b); tail(a, t, 5, 6 * h, -12 * w); face(a, c, 20 * h, 1);
  }, { hit: 0.45 }),

  // Magma Maul: crouch, launch with a wingbeat, both axes come down together
  leap: clip(1.05, (p, t, c) => {
    const a = new Act(p), cr = kf(t, [0, 0], [0.16, 1, 'out'], [0.26, 0, 'in']), air = kf(t, [0.2, 0], [0.42, 1, 'out'], [0.58, 0.85], [0.68, 0, 'in3']), up = kf(t, [0.14, 0], [0.4, 1, 'out'], [0.56, 1], [0.68, 0, 'in3']), sl = kf(t, [0.58, 0], [0.68, 1, 'in3'], [0.86, 1], [1, 0]);
    a.body([0, 1.15 * air - 0.36 * cr - 0.4 * sl, 0.04 * sl, 34 * cr - 30 * up + 52 * sl, 0, 0]).feet([0.1 + 0.05 * sl, 1.15 * air, 0.17 + 0.2 * sl - 0.3 * air], [-0.11 - 0.05 * sl, 1.15 * air + 0.16 * air, -0.13 - 0.2 * sl + 0.1 * air], 30 * air, 34 * air, 14); a.rot('head', -20 * cr + 14 * up - 30 * sl);
    const k = kv(t, [0, GUARD], [0.16, [0.62, 0.98, -0.32, 0.4, -0.35, -0.85, 0.5, 0.5, 0.2], 'out'], [0.4, [0.34, 2.36, -0.02, 0.18, 0.34, -0.92, 0, 0.93, 0.35], 'out'], [0.57, [0.32, 2.36, 0, 0.16, 0.4, -0.9, 0, 0.9, 0.4]], [0.63, [0.26, 2.0, 0.66, 0.05, 0.6, 0.8, 0, -0.5, 0.85], 'in'], [0.68, [0.26, 1.06, 0.84, 0.04, -0.4, 0.92, 0, -0.92, -0.4], 'lin'], [0.86, [0.27, 1.06, 0.82, 0.05, -0.4, 0.92, 0, -0.92, -0.4]], [1, GUARD]); L(a, k, [0.85, 0.2, -0.3]); R(a, k, [0.85, 0.2, -0.3]);
    wings(a, 1.1 * up + 0.6 * sl + 0.2, -38 * kf(t, [0.16, 0], [0.28, 1], [0.42, 0]) + 12 * up); tail(a, t, 4, -12 * up + 10 * sl); face(a, c, 28 * Math.max(up, sl), 1);
  }, { hit: 0.68 }),

  // Twin Fang: wind both arms back, hurl the axes from behind the head
  throwBoth: clip(0.75, (p, t, c) => {
    const a = new Act(p), w = kf(t, [0, 0], [0.3, 1, 'out'], [0.42, -1, 'in3'], [0.7, -1], [1, 0]), b = Math.max(0, w), h = Math.max(0, -w);
    a.body([0, -0.1 - 0.05 * h, -0.08 * b + 0.18 * h, -22 * b + 32 * h, 0, 0]).feet([0.1, 0, 0.17 + 0.18 * h], [-0.11, 0, -0.13 - 0.1 * h], 0, 14 * h, 14); a.look([0, 1.7, 4]);
    const k = kv(t, [0, GUARD], [0.3, [0.54, 2.1, -0.26, 0.24, 0.42, -0.86, 0.1, 0.9, 0.4], 'out'], [0.38, [0.4, 2.12, 0.36, 0.1, 0.96, 0.2, 0, -0.2, 0.98], 'in'], [0.43, [0.34, 1.62, 0.8, 0.02, 0.1, 0.99, 0, -1, 0.1], 'lin'], [0.7, [0.36, 1.36, 0.72, 0.05, -0.3, 0.95, 0, -0.95, -0.3], 'out'], [1, GUARD]); L(a, k, [0.85, 0.2, -0.3]); R(a, k, [0.85, 0.2, -0.3]);
    wings(a, 0.4 + 0.6 * b + 0.3 * h); tail(a, t, 5, 8 * h); face(a, c, 22 * h, 1); const s = h > 0.6 ? 0.001 : 1; a.scl('axe.L', s).scl('axe.R', s);
  }, { hit: 0.42, upper: true }),

  // Roar of Cinders: the chest fills, then she lets the lane have it
  roar: clip(1.1, (p, t, c) => {
    const a = new Act(p), inh = kf(t, [0, 0], [0.26, 1, 'out'], [0.36, 0, 'in']), r = kf(t, [0.3, 0], [0.4, 1, 'back'], [0.8, 1], [1, 0]), sh = r * Math.sin(t * 90) * 1.4;
    a.body([0, -0.06 + 0.04 * inh - 0.16 * r, 0.1 * r - 0.05 * inh, -26 * inh + 30 * r + sh, sh, 0]).feet([0.1 + 0.08 * r, 0, 0.17 + 0.12 * r], [-0.11 - 0.08 * r, 0, -0.13 - 0.06 * r], 0, 0, 14); a.rot('neck', 14 * r).rot('head', -16 * inh - 12 * r + sh, 0, sh); face(a, c, 42 * r, 1);
    const k = kv(t, [0, GUARD], [0.26, [0.44, 1.46, 0.34, 0.1, 0.9, 0.3, 0.8, -0.1, 0.4], 'out'], [0.4, [0.92, 1.44, -0.08, 0.72, -0.34, -0.5, 0.5, 0.8, 0.1], 'out'], [0.8, [0.92, 1.42, -0.08, 0.72, -0.36, -0.5, 0.5, 0.8, 0.1]], [1, GUARD]); L(a, k); R(a, k); wings(a, 0.3 + 0.3 * inh + 0.95 * r, sh * 2 + 10 * r); tail(a, t * 3, 12 * r, 18 * r);
  }, { hit: 0.38 }),

  // Tail Sweep: a full pirouette, the tail whipping flat behind it
  spin: clip(0.8, (p, t, c) => {
    const a = new Act(p), y = kf(t, [0, 0], [0.18, -24, 'out'], [0.66, 372, 'io'], [1, 360, 'out']), m = kf(t, [0.14, 0], [0.32, 1], [0.6, 1], [0.86, 0]);
    p.rot('root', 0, y, 0); a.body([0, -0.1 - 0.16 * m, 0, 24 * m, -20 * m, 0]).feet([0.12 + 0.06 * m, 0, 0.12], [-0.13 - 0.06 * m, 0, -0.1], 0, 0, 14); a.rot('head', -14 * m, 24 * m); face(a, c, 14 * m, 1);
    const k = kv(t, [0, GUARD], [0.3, [0.84, 1.36, 0.02, 0.92, 0, -0.35, 0, -1, 0]], [0.6, [0.84, 1.36, 0.02, 0.92, 0, -0.35, 0, -1, 0]], [1, GUARD]); L(a, k); R(a, k);
    a.rot('tail1', 24 * m, -26 * m, 0).rot('tail2', 8 * m, -20 * m, 0).rot('tail3', -14 * m, -16 * m, 0).rot('tail4', -14 * m, -14 * m, 0); wings(a, 0.3 + 0.7 * m);
  }, { hit: 0.4 }),

  // Emberhide / Dragonblood: the axes crash together over her heart, then everything opens
  empower: clip(0.8, (p, t, c) => {
    const a = new Act(p), g = kf(t, [0, 0], [0.24, 1, 'out'], [0.36, 0.7, 'in3'], [0.44, 1], [0.6, 0]), f = kf(t, [0.4, 0], [0.54, 1, 'back'], [0.8, 0.7], [1, 0]);
    a.body([0, -0.07 - 0.07 * g + 0.04 * f, 0, 20 * g - 26 * f, 0, 0]).feet(FL, FR, 0, 0, 14); a.rot('head', 12 * g - 18 * f); face(a, c, 26 * f, 1);
    const k = kv(t, [0, GUARD], [0.26, [0.62, 1.5, 0.36, 0.2, 0.9, 0.1, -0.9, 0, 0.4], 'out'], [0.38, [0.2, 1.42, 0.56, -0.5, 0.84, 0.05, 0.2, 0.1, 0.97], 'in3'], [0.44, [0.2, 1.42, 0.56, -0.5, 0.84, 0.05, 0.2, 0.1, 0.97]], [0.58, [0.86, 1.62, 0.12, 0.62, 0.72, 0.1, 0.7, -0.6, 0.2], 'out'], [0.8, [0.84, 1.58, 0.14, 0.62, 0.72, 0.1, 0.7, -0.6, 0.2]], [1, GUARD]); L(a, k); R(a, k); wings(a, 0.25 - 0.2 * g + 0.95 * f, 8 * f); tail(a, t, 6, 10 * f);
  }, { hit: 0.42, upper: true }),

  // Avatar of the Burning Wyrm: both axes driven into the road to hold her, wings wide, breathing a river of fire
  channel: clip(1.2, (p, t, c) => {
    const a = new Act(p), s = Math.sin(c.time * 38) * 0.9, b = sin(t); a.body([0, -0.2, 0.06, 26 + s, s * 0.6, 0]).feet([0.18, 0, 0.32], [-0.19, 0, -0.3], 0, 0, 16); a.rot('neck', 16).rot('head', -18 + s, 8 * b, 0); face(a, c, 46, 1);
    const k = [0.72, 1.12, 0.12, 0.26, -0.92, -0.18, 0.9, 0.3, 0.2]; L(a, k); R(a, k); wings(a, 1.3, 10 * sin(t * 2) + 8); tail(a, t, 8, 18);
  }, { loop: true }),

  hit: clip(0.28, (p, t) => { const k = kf(t, [0, 0], [0.25, 1, 'out'], [1, 0]); p.rot('chest', -14 * k, 9 * k, 0); p.rot('head', -12 * k, -10 * k, 0); p.both('armU', 8 * k, 0, 10 * k); }, { upper: true }),
  stun: clip(1.6, (p, t, c) => { const a = new Act(p), s = sin(t); a.body([0.04 * s, -0.18, 0, 30, 9 * s, 6 * s]).feet(FL, FR, 0, 0, 14); breath(a, c, 0.6); a.rot('head', 20, 18 * sin(t, 0.2), 14 * s); face(a, c, 12, -0.8); const k = [0.52, 1.12, 0.24, 0.3, -0.6, 0.7, 0.4, -0.7, 0.2]; L(a, sway(k, 0.03 * s, 0)); R(a, sway(k, -0.03 * s, 0)); wings(a, 0.05); tail(a, t, 6, -4); }, { loop: true }),
  die: clip(1.5, (p, t, c) => { // drops to her knees, then goes down like a felled tree
    const kn = kf(t, [0, 0], [0.3, 1, 'in']), f = kf(t, [0.42, 0], [0.74, 1, 'in3'], [0.82, 0.96], [0.9, 1]), a = new Act(p); a.pos('hips', 0, -0.56 * kn - 0.38 * f, 0.1 * kn + 0.5 * f); a.ik('foot.L', 0, 0.02, -0.36 * kn, 1 - f * 0.4).ik('foot.R', 0, 0.02, -0.42 * kn, 1 - f * 0.4).rot('foot.L', 60 * kn).rot('foot.R', 60 * kn);
    a.rot('hips', 66 * f, 0, 6 * f).rot('spine', 18 * kn - 6 * f).rot('chest', 14 * kn - 6 * f).rot('head', 26 * kn - 30 * f, 30 * f, 0).both('armU', 6 * kn - 60 * f, 0, 6 * kn + 40 * f).both('armL', -20 * kn, 0, 0); wings(a, 0.1 + 0.55 * f, -14 * f); face(a, c, 20 * kn, -0.6); tail(a, t, 4 - 3 * f, 4 * kn - 34 * f, 10 * f);
  }),
  victory: clip(2.4, (p, t, c) => { const a = new Act(p), r = kf(t, [0, 0], [0.18, 1, 'back'], [0.82, 1], [1, 0]), b = Math.abs(sin(t * 2)); a.body([0, -0.06, 0, -14 * r, 0, 0]).feet([0.14, 0, 0.17], [-0.14, 0, -0.1], 0, 0, 14); a.rot('head', -20 * r, 10 * sin(c.time * 0.8), 0); face(a, c, 34 * r * (0.6 + 0.4 * b), 0.8); const k = kv(r, [0, GUARD], [1, [0.56, 2.34 + 0.05 * b, 0.1, 0.34, 0.92, 0.1, 0.9, -0.35, 0.2]]); L(a, k); R(a, k); wings(a, 0.3 + 1.0 * r, 12 * sin(t * 3) * r); tail(a, t * 2, 14, 8); }, { loop: true }),
  taunt: clip(1.8, (p, t, c) => { // an axe at your nose, and two short tips of the blade: come here
    const a = new Act(p), k = kf(t, [0, 0], [0.16, 1, 'out'], [0.66, 1], [0.84, 0]), b = kf(t, [0.26, 0], [0.33, 1], [0.4, 0], [0.47, 1], [0.54, 0]); a.body([0, -0.07, 0.04 * k, 6 * k, 22 * k, 0]).feet(FL, FR, 0, 0, 14); a.look([0, 1.7, 4], 1, -4 * k, 0, 8 * k); face(a, c, 8 * k + 12 * b, 1);
    R(a, kv(k, [0, LOW], [1, [0.2, 1.62, 0.74, 0, 0.06 + 0.5 * b, 0.99, 0, -0.99, 0.1 + 0.4 * b]]), [0.8, -0.1, -0.4]); L(a, sway(HIGH, 0.06 * k, -0.04 * k)); wings(a, 0.28 + 0.3 * k); tail(a, c.time * 0.4, 9, 2, 12);
  }, { upper: true }),
  spawn: clip(1.0, (p, t, c) => { const a = new Act(p), k = 1 - kf(t, [0, 0], [0.5, 1, 'out3'], [1, 1]), f = kf(t, [0.4, 0], [0.62, 1, 'back'], [1, 0]); a.body([0, -0.07 - 0.44 * k, 0, 60 * k - 18 * f, 0, 0]).feet([0.1, 0, 0.17], [-0.11, 0, -0.13], 0, 0, 14); a.rot('head', 22 * k - 14 * f); face(a, c, 26 * f, 1); const g = kv(t, [0, [0.44, 0.98, 0.42, 0.1, -0.7, 0.6, 0.3, -0.6, -0.6]], [0.42, [0.5, 1.2, 0.4, 0.2, 0.3, 0.9, 0.5, -0.8, 0.2]], [0.62, [0.88, 1.5, 0.05, 0.7, 0.62, 0.1, 0.7, -0.6, 0.2], 'out'], [1, GUARD]); L(a, g); R(a, g); wings(a, -0.1 * k + 0.2 + 1.0 * f, 10 * f); tail(a, t, 6, 6 * f); }),
};
/** the turning of the trunk that gait() wrote straight into the pose, told to the Act as well, so that the arms are solved from where the shoulders really are */
function own_run(a: Act, t: number) { const c1 = Math.cos(t * 6.2832), s1 = Math.sin(t * 6.2832), b = Math.cos((t * 2 + 0.12) * 6.2832); const say = (n: string, x: number, y: number, z: number) => { const p = a.p; a.p = NOP(p); a.rot(n, x, y, z); a.p = p; }; say('hips', 24 * 0.35, -c1 * 12, s1 * 3); say('spine', 24 * 0.3 + b * 1.5, c1 * 10.8, -s1 * 5.4); say('chest', 24 * 0.35, c1 * 10.8, -s1 * 2.4); }
const NOP = (p: Pose): Pose => ({ m: p.m, rot() { return this; } } as unknown as Pose);
// the game looks clips up by ability id
export const clips: Clips = { ...own, magmamaul: own.leap, twinfang: own.throwBoth, cinderroar: own.roar, tailsweep: own.spin, emberhide: own.empower, dragonblood: own.empower, wyrmfire: own.channel };
