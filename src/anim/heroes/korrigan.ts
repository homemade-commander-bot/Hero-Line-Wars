// Korrigan: low, twitchy, sudden. He sniffs, freezes, darts - and remembers every few seconds that he is a king.
import { breathe, clip, gait, kf, sin, wob, type ClipCtx, type Clips } from '../lib';
import type { Pose } from '../../view/rig';

// ---- a little world-space maths, so the crown and the two rats can leave him
type Q = number[]; type V = number[];
const D = Math.PI / 180, ID: Q = [0, 0, 0, 1];
const mul = (a: Q, b: Q): Q => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
const inv = (q: Q): Q => [-q[0], -q[1], -q[2], q[3]];
const turn = (q: Q, v: V): V => { const [x, y, z, w] = q, a = 2 * (y * v[2] - z * v[1]), b = 2 * (z * v[0] - x * v[2]), c = 2 * (x * v[1] - y * v[0]); return [v[0] + w * a + y * c - z * b, v[1] + w * b + z * a - x * c, v[2] + w * c + x * b - y * a]; };
const eul = (x: number, y = 0, z = 0): Q => { const cx = Math.cos(x * D / 2), sx = Math.sin(x * D / 2), cy = Math.cos(y * D / 2), sy = Math.sin(y * D / 2), cz = Math.cos(z * D / 2), sz = Math.sin(z * D / 2); return [sx * cy * cz + cx * sy * sz, cx * sy * cz - sx * cy * sz, cx * cy * sz - sx * sy * cz, cx * cy * cz + sx * sy * sz]; };
const nl = (a: Q, b: Q, k: number): Q => { const s = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3] < 0 ? -k : k, r = a.map((v, i) => v * (1 - k) + b[i] * s), l = Math.hypot(r[0], r[1], r[2], r[3]) || 1; return r.map(v => v / l); };
const getq = (p: Pose, i: number): Q => [p.q[i * 4], p.q[i * 4 + 1], p.q[i * 4 + 2], p.q[i * 4 + 3]];
const setq = (p: Pose, i: number, q: Q) => { for (let j = 0; j < 4; j++) p.q[i * 4 + j] = q[j]; };
function fk(p: Pose, i: number): { q: Q; v: V; s: number } {
  const b = p.m.bones[i], q = getq(p, i), t = [p.t[i * 3], p.t[i * 3 + 1], p.t[i * 3 + 2]]; if (b.parent < 0) return { q, v: [b.pos[0] + t[0], b.pos[1] + t[1], b.pos[2] + t[2]], s: p.s[i] };
  const P = fk(p, b.parent), o = p.m.bones[b.parent].pos, d = turn(P.q, [0, 1, 2].map(j => (b.pos[j] - o[j] + t[j]) * P.s)); return { q: mul(P.q, q), v: [P.v[0] + d[0], P.v[1] + d[1], P.v[2] + d[2]], s: P.s * p.s[i] };
}
/** where a bone is right now (legs and arms on ik excepted), plus an offset given in its rest axes */
const at = (p: Pose, b: string, o: V = [0, 0, 0]): V => { const f = fk(p, p.m.bi[b]), d = turn(f.q, o); return [f.v[0] + d[0], f.v[1] + d[1], f.v[2] + d[2]]; };
/** put a bone at a world place and rotation, w = 0..1 */
const place = (p: Pose, b: string, v: V, q: Q, w = 1) => {
  if (w <= 0) return; const i = p.m.bi[b], n = p.m.bones[i], P = fk(p, n.parent), o = p.m.bones[n.parent].pos, l = turn(inv(P.q), [v[0] - P.v[0], v[1] - P.v[1], v[2] - P.v[2]]);
  for (let j = 0; j < 3; j++) { const k = i * 3 + j; p.t[k] += (l[j] / P.s - (n.pos[j] - o[j]) - p.t[k]) * w; } setq(p, i, nl(getq(p, i), mul(inv(P.q), q), w));
};
/** point a bone in model space whatever its parents do: knives keep their line */
const aim = (p: Pose, b: string, x: number, y = 0, z = 0, w = 1) => { const i = p.m.bi[b]; setq(p, i, nl(getq(p, i), mul(inv(fk(p, p.m.bones[i].parent).q), eul(x, y, z)), w)); };
/** the cloak hangs down however far he bends */
const drape = (p: Pose, k = 0.75) => { const R = mul(inv(getq(p, p.m.bi.root)), fk(p, p.m.bi.chest).q), c = nl(ID, inv(R), k); for (const b of ['cape1', 'capeS1.L', 'capeS1.R']) { const i = p.m.bi[b]; setq(p, i, mul(c, getq(p, i))); } };
const LEVEL = mul(eul(-8), eul(0, 0, -21)); // undoes the crooked way the crown is modelled

// ---- parts of him
const stance = (p: Pose, k = 1) => {
  p.ik('foot.L', 0.05 * k, 0, 0.07 * k); p.ik('foot.R', -0.06 * k, 0, -0.07 * k); p.pos('hips', 0, -0.075 * k, -0.01 * k); p.rot('hips', 0, 5 * k, 0); p.rot('spine', 5 * k, 0, 0); p.rot('chest', 7 * k, -5 * k, 0); p.rot('neck', 5 * k, 0, 0); p.rot('head', -14 * k, 0, 0);
  p.both('armU', -4 * k, 0, 14 * k); p.both('armL', -20 * k, 0, 0);
};
const ears = (p: Pose, back: number, up = 0) => p.both('ear', -46 * back + 8 * up, 0, -34 * back + 20 * up);
const lids = (p: Pose, shut: number, small = shut) => { p.rot('lid.L', 52 * shut, 0, 0); p.rot('lid.R', 38 * small, 0, 0); };
const jaw = (p: Pose, a: number) => p.rot('jaw', a, 0, 0);
const tail = (p: Pose, t: number, a = 12, up = 0) => { for (let i = 1; i <= 7; i++) p.rot('tail' + i, up * (i < 3 ? 1 : 0.35), sin(t, -i * 0.12) * a, 0); };
const crown = (p: Pose, hop: number, tip = 0) => { p.pos('crown', 0, hop, 0); p.rot('crown', 0, 0, tip); };
/** everything on him that is never still: nose, ears, blinks, courtiers */
const life = (p: Pose, c: ClipCtx, k = 1) => {
  const T = c.time, sn = Math.max(0, sin(T * 0.31)) * k, tw = Math.max(0, sin(T * 0.43, 0.3) - 0.9) * 10, bl = Math.max(0, sin(T * 0.27, 0.1) - 0.985) * 66;
  p.rot('snout', 5 * sn * sin(T * 7), 3 * sn * sin(T * 3.1), 0); p.pos('snout', 0, 0.004 * sn * sin(T * 7), 0); p.rot('ear.L', 10 * tw * sin(T * 9), 14 * wob(T, 2), 0); p.rot('ear.R', 6 * wob(T, 7), -10 * wob(T * 1.3, 5), 0); lids(p, Math.min(1, bl));
  p.rot('ratS', 4 * wob(T, 3), 16 * wob(T * 0.8, 4), 4 * wob(T, 6)); p.rot('ratSh', 8 * wob(T * 1.6, 8) + 4 * sin(T * 6) * Math.max(0, sin(T * 0.5)), 34 * wob(T * 0.9, 1), 6 * wob(T, 9)); p.rot('ratSt', 10 * wob(T, 5), 18 * wob(T, 2), 0);
  p.pos('ratP', 0, -0.075 * kf((T * 0.17) % 1, [0.6, 0], [0.64, 1], [0.82, 1], [0.86, 0]), 0); p.rot('ratP', 0, 8 * wob(T, 5), 0); p.rot('ratPh', 9 * wob(T * 1.4, 2), 32 * wob(T * 1.1, 6), 0);
};

const own: Clips = {
  // royal wave, a flea, dignity, the crown
  idle: clip(8.4, (p, t, c) => {
    const wave = kf(t, [0.05, 0], [0.09, 1, 'out'], [0.21, 1], [0.25, 0]), itch = kf(t, [0.28, 0], [0.325, 1, 'out'], [0.485, 1], [0.515, 0, 'in']), oops = kf(t, [0.5, 0], [0.52, 1, 'out'], [0.58, 1], [0.61, 0]), fix = kf(t, [0.6, 0], [0.64, 1, 'out'], [0.715, 1], [0.75, 0]);
    const lvl = kf(t, [0.655, 0], [0.695, 1, 'back'], [0.79, 1], [0.815, -0.35, 'in3'], [0.84, 0.12], [0.86, 0]), proud = kf(t, [0.66, 0], [0.71, 1], [0.79, 1], [0.82, 0]), sigh = kf(t, [0.81, 0], [0.84, 1, 'out'], [0.9, 1], [0.97, 0]), osc = sin(c.time * 7.5), calm = 1 - itch;
    breathe(p, c, 1.1, 0.36); stance(p, 1 - 0.7 * proud); life(p, c, 1 - itch); tail(p, c.time * 0.22, 11 + 8 * itch, 4 * itch); p.pos('hips', 0.03 * sin(t * 2) * calm, 0, 0); p.rot('spine', 0, 0, 3 * sin(t * 2) * calm);
    p.rot('head', -7 * wave - 12 * proud + 9 * sigh, kf(t, [0, 0], [0.06, 18], [0.22, 14], [0.26, 0], [0.505, 0], [0.52, -30, 'out'], [0.548, -30], [0.56, 30, 'out'], [0.59, 30], [0.62, 0], [0.88, 0], [0.9, -26, 'out'], [0.96, -26], [1, 0]), 5 * wave);
    // the wave: elbow in, wrist turning a hand's width each way, blade upright like a sceptre
    p.rot('chest', -5 * wave - 8 * proud + 7 * sigh, 6 * wave, 0); p.rot('armU.L', -34 * wave, 0, 12 * wave); p.rot('armL.L', -82 * wave, 0, 0); p.rot('hand.L', 0, 20 * sin(c.time * 1.5) * wave, 0); aim(p, 'knife.L', -84, 24 * sin(c.time * 1.5), 6 * sin(c.time * 1.5), wave); lids(p, 0.4 * (wave + proud) + 0.8 * itch - 0.35 * oops, 0.2 * wave + 0.9 * itch - 0.6 * oops);
    // the flea: down on his haunches, hind foot behind the torn ear
    p.pos('hips', 0.07 * itch, -0.31 * itch, -0.03 * itch); p.rot('hips', 4 * itch, -14 * itch, 9 * itch); p.rot('spine', 18 * itch, 0, 13 * itch); p.rot('chest', 16 * itch, 0, 13 * itch); p.rot('head', (4 + 3 * osc) * itch, 12 * itch, (24 + 3 * osc) * itch); p.both('armU', -6 * itch, 0, 24 * itch); jaw(p, 9 * itch + 5 * oops + 8 * sigh);
    if (itch > 0.01) { const e = at(p, 'ear.R', [-0.07, 0.1, -0.03]), r = p.m.bones[p.m.bi['foot.R']].pos; p.ik('foot.L', 0.05, 0, 0.07 + 0.08 * itch); p.ik('foot.R', (e[0] - r[0] - 0.03 + 0.012 * osc) * itch - 0.06 * calm, (e[1] - r[1] - 0.04 + 0.05 * osc) * itch, (e[2] - r[2] + 0.02 * osc) * itch - 0.07 * calm, 1, -0.9 * itch, 0.25 * itch, -0.85 * itch); p.rot('foot.R', (-112 + 16 * osc) * itch, 0, 0); p.rot('ear.R', 14 * osc * itch, 0, 10 * osc * itch); p.rot('ratS', 0, 0, -20 * itch); }
    ears(p, 0.25 * itch + 0.35 * sigh, 1.1 * oops + 0.6 * proud); p.pos('hips', 0, 0.05 * proud + 0.03 * oops, 0);
    // the crown goes straight, and does not stay there
    p.rot('crown', -7 * lvl, 0, -22 * lvl); if (fix > 0.01) { const k = at(p, 'crown', [-0.2, 0.0, 0.05]), h = p.m.bones[p.m.bi['hand.R']].pos; p.ik('hand.R', k[0] - h[0], k[1] - h[1] - 0.03, k[2] - h[2], fix); p.rot('hand.R', -20 * fix, 0, -20 * fix); } drape(p);
  }, { loop: true }),

  // a scuttle: spine flat, head up, blades out like feelers
  run: clip(0.5, (p, t, c) => {
    gait(p, t, { stride: 2.4, lift: 0.19, bounce: 0.045, lean: 38, sway: 10, twist: 17, arm: 8, elbow: 14, duty: 0.36, crouch: 0.15, width: 0.05, head: 1.4 }); life(p, c, 0.4); p.pos('hips', 0, 0, -0.1); p.rot('head', -16, 5 * sin(t), 0);
    p.both('armU', 34, 0, 34); p.both('armL', -30, 0, 0); aim(p, 'knife.L', 10 + 7 * sin(t), 34, -14); aim(p, 'knife.R', 10 - 7 * sin(t), -34, 14); ears(p, 0.55 + 0.12 * sin(t * 2)); tail(p, t, 17, 15); crown(p, 0.012 * (1 + sin(t * 2, 0.2)), 3 * sin(t)); p.rot('ratS', 26, 0, 0); p.pos('ratP', 0, 0.02 * sin(t * 2), 0); drape(p, 0.45);
  }, { loop: true, stride: 2.4 }),

  attack1: clip(0.66, (p, t, c) => { // cleaver: up behind the ear, a held breath, then through the chopping block
    const w = kf(t, [0, 0], [0.18, 1, 'out3'], [0.32, 1.08], [0.42, -1, 'in3'], [0.52, -1.14, 'out'], [0.72, -1], [1, 0]), b = Math.max(0, w), h = Math.max(0, -w), st = kf(t, [0.3, 0], [0.42, 1, 'in'], [0.74, 1], [1, 0]);
    stance(p); life(p, c, 0); p.pos('hips', 0, 0.03 * b - 0.15 * h, -0.12 * b + 0.2 * h); p.ik('foot.L', 0.05, 0.12 * Math.sin(st * Math.PI), 0.07 + 0.34 * st); p.ik('foot.R', -0.08, 0, -0.07 - 0.16 * st); p.rot('foot.R', 24 * st, 0, 0);
    p.rot('hips', 0, -20 * b + 18 * h, 0); p.rot('spine', -8 * b + 15 * h, -20 * b + 22 * h, 0); p.rot('chest', -10 * b + 17 * h, -24 * b + 26 * h, 5 * b - 8 * h); p.rot('head', 8 * b - 20 * h, 52 * b - 50 * h, 0);
    p.rot('clav.R', 0, 0, -16 * b); p.rot('armU.R', -138 * b - 52 * h, 0, -26 * b + 34 * h); p.rot('armL.R', -48 * b + 30 * h, 0, 0); aim(p, 'knife.R', -128 * b + 44 * h, 14 * h, 30 * b + 62 * h); p.rot('armU.L', 34 * h - 10 * b, 0, 22 * h + 8 * b); aim(p, 'knife.L', 12, 30, 0, 0.8);
    ears(p, 0.7 * h, 0.7 * b); jaw(p, 22 * h); lids(p, -0.3 * b); crown(p, 0.05 * kf(t, [0.4, 0], [0.48, 1, 'out'], [0.6, 0, 'in']), 6 * h); p.rot('tail1', 10, 30 * b - 34 * h, 0); tail(p, t, 6); drape(p);
  }, { hit: 0.42 }),

  attack2: clip(0.6, (p, t, c) => { // kitchen knife: everything folds back, everything goes forward
    const w = kf(t, [0, 0], [0.2, 1, 'out3'], [0.32, 1.05], [0.41, -1, 'in3'], [0.5, -1.1, 'out'], [0.68, -1], [1, 0]), b = Math.max(0, w), h = Math.max(0, -w), st = kf(t, [0.3, 0], [0.41, 1, 'in'], [0.72, 1], [1, 0]), tw = kf(t, [0.42, 0], [0.54, 1, 'out'], [0.8, 0.6], [1, 0]);
    stance(p); life(p, c, 0); p.pos('hips', 0, -0.13 * b - 0.17 * h, -0.13 * b + 0.27 * h); p.ik('foot.R', -0.05, 0.1 * Math.sin(st * Math.PI), -0.07 + 0.42 * st); p.ik('foot.L', 0.09, 0, 0.07 - 0.22 * st); p.rot('foot.L', 26 * st, 0, 0);
    p.rot('hips', 6 * b, 18 * b - 20 * h, 0); p.rot('spine', 12 * b + 12 * h, 20 * b - 22 * h, 0); p.rot('chest', 10 * b + 10 * h, 22 * b - 28 * h, 0); p.rot('head', -18 * b - 18 * h, -50 * b + 58 * h, 0);
    p.rot('armU.L', 46 * b - 80 * h, 0, 8 * b - 14 * h); p.rot('armL.L', -66 * b + 42 * h, 0, 0); aim(p, 'knife.L', 6 * b - 5 * h, 0, 78 * tw); p.rot('armU.R', 8 * b + 36 * h, 0, -14 * b - 26 * h); aim(p, 'knife.R', 24, -40, 0, 0.8);
    ears(p, 0.35 * b + 0.8 * h); jaw(p, 16 * h); crown(p, 0.03 * kf(t, [0.4, 0], [0.47, 1, 'out'], [0.58, 0, 'in']), -5 * h); tail(p, t, 6, 12 * h); p.rot('tail1', 0, -22 * b + 20 * h, 0); drape(p);
  }, { hit: 0.41 }),

  // Festering Fan: a hand goes under the cloak and comes out with three
  fan: clip(0.62, (p, t, c) => {
    const w = kf(t, [0, 0], [0.22, 1, 'out3'], [0.33, 1.06], [0.43, -1, 'in3'], [0.55, -1.12, 'out'], [0.74, -0.95], [1, 0]), b = Math.max(0, w), h = Math.max(0, -w);
    stance(p); life(p, c, 0); p.pos('hips', 0, -0.1 * b - 0.06 * h, 0); p.ik('foot.L', 0.1, 0, 0.1); p.ik('foot.R', -0.14, 0, -0.05 + 0.14 * h); p.rot('hips', 0, 16 * b - 16 * h, 0); p.rot('spine', 10 * b, 24 * b - 24 * h, 0); p.rot('chest', 10 * b - 4 * h, 30 * b - 34 * h, -6 * b + 8 * h); p.rot('head', -14 * b, -58 * b + 60 * h, 0);
    p.rot('armU.R', -58 * b - 82 * h, 0, 52 * b - 62 * h); p.rot('armL.R', -62 * b + 34 * h, 0, 0); p.rot('hand.R', 0, 40 * b - 40 * h, 0); p.scl('knife.R', kf(t, [0.1, 1], [0.2, 0.001], [0.8, 0.001], [0.9, 1])); // the cleaver waits under the cloak
    p.rot('armU.L', 14 * b + 30 * h, 0, 46 * b + 20 * h); aim(p, 'knife.L', 20, 60, 0, 0.8); p.rot('capeS1.R', 0, -30 * h, -26 * h); ears(p, 0.3 * b + 0.5 * h); jaw(p, 18 * h); crown(p, 0.03 * h, 7 * h); tail(p, t, 14); drape(p);
  }, { hit: 0.43, upper: true }),

  // Gutter Lunge: down on all fours, then a corkscrew with a blade at each side of it
  lunge: clip(0.62, (p, t, c) => {
    const cr = kf(t, [0, 0], [0.12, 1, 'out'], [0.22, 0, 'in']), fly = kf(t, [0.12, 0], [0.24, 1, 'out'], [0.62, 1], [0.76, 0, 'io']), sp = kf(t, [0.16, 0], [0.68, 360, 'io']), land = kf(t, [0.64, 0], [0.76, 1, 'out'], [0.84, 1], [1, 0]);
    stance(p, 1 - fly); life(p, c, 0); p.pos('hips', 0, -0.24 * cr - 0.18 * fly - 0.3 * land, 0.05 * fly); p.rot('hips', 24 * cr + 78 * fly + 12 * land, 0, 0).rot('hips', 0, sp, 0); p.rot('spine', 14 * cr + 8 * land, 0, 0); p.rot('chest', 14 * cr + 12 * land, 0, 0); p.rot('neck', -22 * fly, 0, 0); p.rot('head', -24 * cr - 44 * fly - 20 * land, 0, 0);
    p.ik('foot.L', 0.1, 0, 0.16 * land, 1 - fly); p.ik('foot.R', -0.12, 0, -0.34 * land, 1 - fly); p.both('legU', 34 * fly, 0, 0); p.both('legL', -26 * fly, 0, 0); p.both('foot', 60 * fly, 0, 0);
    p.both('armU', 30 * cr - 158 * fly - 18 * land, 0, 16 * cr + 6 * fly + 46 * land); p.both('armL', -30 * cr + 30 * fly, 0, 0); const k = Math.max(fly, 0.7 * land); const r = eul(0, 0, sp); for (const [s, g] of [['L', 1], ['R', -1]] as const) { const i = p.m.bi['knife.' + s], P = fk(p, p.m.bones[i].parent).q; setq(p, i, nl(getq(p, i), mul(inv(P), mul(r, eul(0, g * (-9 * fly + 52 * land), g * 20))), k)); }
    ears(p, 0.9 * fly + 0.4 * land); jaw(p, 20 * fly); lids(p, -0.3 * fly); tail(p, t * 2, 8, -14 * fly); drape(p, 0.6 * (1 - fly));
  }, { hit: 0.42 }),

  // Rat Swarm: two fingers, one whistle, and a very long knife to show them where
  whistle: clip(0.92, (p, t, c) => {
    const inh = kf(t, [0, 0], [0.18, 1, 'out'], [0.34, 1], [0.41, 0, 'in']), wh = kf(t, [0.35, 0], [0.42, 1, 'back'], [0.56, 1], [0.64, 0]), pt = kf(t, [0.54, 0], [0.64, 1, 'back'], [0.86, 1], [1, 0]), m = kf(t, [0.03, 0], [0.18, 1, 'out'], [0.56, 1], [0.68, 0]), sh = wh * Math.sin(t * 150) * 1.2;
    stance(p); life(p, c, 0); p.pos('hips', 0, 0.04 * inh - 0.1 * wh - 0.08 * pt, -0.05 * inh + 0.06 * wh + 0.1 * pt); p.ik('foot.L', 0.05, 0, 0.07 + 0.18 * pt); p.rot('spine', -10 * inh + 12 * wh + 8 * pt, -10 * pt, 0); p.rot('chest', -14 * inh + 10 * wh + 8 * pt + sh, -22 * pt, 0); p.rot('head', -12 * inh + 2 * wh - 6 * pt + sh, 26 * pt, 0);
    const s = at(p, 'snout', [-0.1, -0.1, 0.04]), h = p.m.bones[p.m.bi['hand.R']].pos; p.ik('hand.R', s[0] - h[0], s[1] - h[1], s[2] - h[2], m, -0.3, 0, 0.4); p.rot('hand.R', 10 * m, 20 * m, -40 * m);
    p.rot('armU.L', 12 * inh - 88 * pt, 0, 16 * inh - 8 * pt); p.rot('armL.L', -10 * inh + 40 * pt, 0, 0); aim(p, 'knife.L', -4, 0, 30, pt); ears(p, 0.4 * wh, 1.1 * inh + 0.8 * pt); jaw(p, 5 * inh + 9 * wh + 20 * pt); lids(p, 0.6 * wh - 0.3 * pt); crown(p, 0.03 * wh); tail(p, t * 3, 10 * wh, 14 * wh);
    p.pos('ratS', 0, 0.03 * pt, 0.02 * pt); p.rot('ratS', 24 * pt, 0, 0); p.rot('ratSh', -30 * wh - 20 * pt, 0, 0); p.pos('ratP', 0, 0.05 * wh + 0.05 * pt * Math.abs(sin(t * 6)), 0); drape(p);
  }, { hit: 0.42, upper: true }),

  // Choking Smog: cork out with the teeth, overarm, and a face about the smell
  bottle: clip(0.95, (p, t, c) => {
    const g = kf(t, [0, 0], [0.13, 1, 'out'], [0.2, 0]), ck = kf(t, [0.12, 0], [0.22, 1, 'out'], [0.28, 1], [0.34, 0]), pop = kf(t, [0.25, 0], [0.3, 1, 'out3'], [0.4, 0]), w = kf(t, [0.28, 0], [0.4, 1, 'out'], [0.44, 1], [0.52, -1, 'in3'], [0.62, -1.05], [0.76, 0]), b = Math.max(0, w), h = Math.max(0, -w), ew = kf(t, [0.6, 0], [0.7, 1, 'out'], [0.88, 1], [1, 0]);
    stance(p); life(p, c, 0); p.pos('hips', 0, -0.04 * b - 0.08 * h, -0.08 * b + 0.12 * h - 0.06 * ew); p.ik('foot.R', -0.06, 0, -0.07 + 0.22 * h); p.rot('spine', -12 * b + 16 * h - 6 * ew, 16 * b - 18 * h, 0); p.rot('chest', -14 * b + 16 * h - 8 * ew, 20 * b - 26 * h, 0); p.rot('head', 8 * b - 18 * h - 6 * ew - 12 * pop, -34 * b + 42 * h - 34 * pop + 34 * ew, 14 * ew);
    p.rot('armU.L', 16 * g - 176 * b - 64 * h, 0, -10 * g + 18 * b); p.rot('armL.L', -30 * g - 40 * b + 30 * h, 0, 0); const s = at(p, 'snout', [0.1, -0.12, 0.1]), k = p.m.bones[p.m.bi['hand.L']].pos; p.ik('hand.L', s[0] - k[0], s[1] - k[1], s[2] - k[2], ck, 0.3, 0, 0.4); p.scl('knife.L', kf(t, [0.05, 1], [0.12, 0.001], [0.84, 0.001], [0.93, 1])); p.scl('hand.L', 1);
    p.rot('armU.R', -48 * ew + 20 * h, 0, 16 * ew - 14 * b); p.rot('armL.R', -66 * ew, 0, 0); aim(p, 'knife.R', -74, 26 * sin(t * 9), 60 * sin(t * 9), ew); ears(p, 0.4 * h + 0.9 * ew, 0.5 * b); jaw(p, 14 * ck - 6 * pop + 14 * h); lids(p, 0.75 * ew, 1.1 * ew); p.rot('ratSh', 0, 60 * ew, 0); p.pos('ratP', 0, -0.13 * ew, 0); crown(p, 0.03 * h, -8 * ew); tail(p, t, 10); drape(p);
  }, { hit: 0.52, upper: true }),

  // Verminskin: the cloak closes, something in it shivers, and what comes out is faster
  skin: clip(0.95, (p, t, c) => {
    const b = kf(t, [0, 0], [0.18, 1, 'out'], [0.42, 1], [0.5, 0, 'in3']), o = kf(t, [0.42, 0], [0.54, 1, 'back'], [0.74, 1], [1, 0]), sh = kf(t, [0.16, 0], [0.22, 1], [0.42, 1.3], [0.46, 0]) * Math.sin(t * 190);
    stance(p); life(p, c, 0); p.pos('hips', 0.015 * sh, -0.34 * b - 0.06 * o, -0.04 * b + 0.03 * o); p.ik('foot.L', 0.05 + 0.1 * o, 0, 0.12); p.ik('foot.R', -0.06 - 0.1 * o, 0, -0.05); p.rot('hips', 14 * b, 5 * sh, 0); p.rot('spine', 30 * b - 6 * o, 5 * sh, 3 * sh); p.rot('chest', 30 * b - 10 * o, 6 * sh, 4 * sh); p.rot('neck', 10 * b, 0, 0); p.rot('head', 6 * b - 6 * o, 9 * sh, 7 * sh);
    p.both('armU', -46 * b + 16 * o, -30 * b, -20 * b + 54 * o); p.both('armL', -62 * b - 6 * o, 0, 0); aim(p, 'knife.L', 10 * b + 6 * o, -58 * b + 58 * o, -20 * b, 0.9); aim(p, 'knife.R', 10 * b + 6 * o, 58 * b - 58 * o, 20 * b, 0.9); ears(p, 1.1 * b, 1.0 * o); p.both('ear', 0, 9 * sh, 6 * sh); jaw(p, 26 * o); lids(p, 0.9 * b - 0.4 * o); tail(p, t * 4, 16 * b + 10 * o, 16 * o); crown(p, 0.09 * kf(t, [0.44, 0], [0.54, 1, 'out'], [0.68, 0, 'in']), 4 * sh); p.pos('ratP', 0, -0.12 * b, 0); p.rot('ratS', 30 * b, 0, 6 * sh);
    drape(p); p.both('capeS1', -10 * b, -58 * b + 30 * o, 18 * b + 22 * o); p.rot('cape1', 8 * b + 12 * o, 0, 0);
  }, { hit: 0.5 }),

  // Plaguemonger: tastes the cleaver, regrets it, then wipes one blade down the other
  whet: clip(1.0, (p, t, c) => {
    const l = kf(t, [0, 0], [0.16, 1, 'out'], [0.36, 1], [0.44, 0]), sl = kf(t, [0.16, -1], [0.36, 1, 'io']), ug = kf(t, [0.36, 0], [0.4, 1, 'out'], [0.5, 0]), x = kf(t, [0.42, 0], [0.52, 1, 'out'], [0.72, 1], [0.86, 0]), s = kf(t, [0.52, 0], [0.62, 1, 'in3'], [0.68, 1.1], [0.86, 0]), o = kf(t, [0.62, 0], [0.7, 1, 'back'], [0.84, 0.8], [1, 0]);
    stance(p); life(p, c, 0); p.pos('hips', 0, -0.05 * l - 0.09 * x, 0.02 * x); p.rot('spine', 6 * l + 8 * x - 8 * o, 0, 5 * sl * l); p.rot('chest', 6 * l + 8 * x - 10 * o, 0, 0); p.rot('head', 6 * l - 14 * ug - 6 * o, 16 * sl * l + 12 * Math.sin(t * 160) * ug, 10 * l);
    p.rot('armU.R', -72 * l - 54 * x, 0, 26 * l + 20 * x - 44 * o); p.rot('armL.R', -44 * l - 22 * x, 0, 0); aim(p, 'knife.R', -14 * l - 34 * x - 10 * o, 62 * l + 48 * x - 90 * s + 10 * o, 40 * l, Math.max(l, x, o)); p.rot('armU.L', 8 * l - 56 * x, 0, 10 * l - 20 * x + 44 * o); p.rot('armL.L', -24 * x, 0, 0); aim(p, 'knife.L', -34 * x - 10 * o, -48 * x + 90 * s - 10 * o, 0, Math.max(x, o));
    jaw(p, 26 * l + 10 * ug + 20 * o); ears(p, 0.8 * ug + 0.3 * x, 0.8 * o); lids(p, 0.7 * l + 0.4 * ug - 0.4 * o); crown(p, 0.02 * o, 5 * Math.sin(t * 160) * ug); p.rot('ratSh', 0, -40 * l, 0); tail(p, t * 2, 9, 8 * o); drape(p);
  }, { hit: 0.6, upper: true }),

  // King of a Thousand Teeth: the crown goes up on the point of a knife, and he cannot stop laughing
  tide: clip(1.1, (p, t, c) => {
    const a = Math.abs(sin(t)), s = Math.sin(c.time * 34), lf = Math.max(0, sin(t)), rt = Math.max(0, -sin(t)); stance(p, 0.6); life(p, c, 0); p.ik('foot.L', 0.1, 0.13 * lf, 0.18); p.ik('foot.R', -0.12, 0.13 * rt, -0.14); p.pos('hips', 0.03 * sin(t), -0.12 + 0.07 * a, 0.02); p.rot('hips', 0, 0, -4 * sin(t)); p.rot('spine', -6 + s * 0.7, 0, 6 * sin(t)); p.rot('chest', -9 + s, -10, 0); p.rot('head', -14 + s * 1.6, 6 + 10 * sin(t), 6 * sin(t));
    p.rot('armU.L', -150, 0, 14 + 4 * sin(t)); p.rot('armL.L', 26, 0, 0); aim(p, 'knife.L', -82 + 4 * sin(t * 2), 10 * sin(t), 0); p.rot('armU.R', -74 + 7 * s * 0.4 - 14 * a, 0, -6); p.rot('armL.R', 34, 0, 0); aim(p, 'knife.R', -6 + 18 * a, 0, 30);
    const tip = at(p, 'knife.L', [0.0, -0.1, 0.9]); place(p, 'crown', [tip[0], tip[1] + 0.05 + 0.02 * s, tip[2]], mul(eul(8 * sin(t), c.time * 420, 8 * sin(t, 0.25)), LEVEL)); ears(p, 0.1, 0.9 + 0.3 * sin(t * 2)); jaw(p, 26 + 12 * s); lids(p, -0.35); tail(p, t * 2, 16, 18);
    p.pos('ratS', 0, 0.07 * a, 0); p.rot('ratS', 0, 0, 14 * sin(t)); p.rot('ratSh', -26, 0, 0); p.pos('ratP', 0, 0.05 * Math.abs(sin(t, 0.25)), 0); drape(p); p.both('capeS1', 0, 8 + 5 * sin(t * 2), 14); p.rot('cape1', 14 + 5 * sin(t * 2), 0, 0);
  }, { loop: true }),

  hit: clip(0.26, (p, t) => { const k = kf(t, [0, 0], [0.22, 1, 'out'], [1, 0]); p.pos('hips', 0, -0.05 * k, -0.04 * k); p.rot('spine', -8 * k, 10 * k, 0); p.rot('chest', -12 * k, 14 * k, 6 * k); p.rot('head', 16 * k, -16 * k, 14 * k); p.both('armU', -18 * k, 0, 18 * k); ears(p, k); lids(p, 0.9 * k); crown(p, 0.06 * k, 10 * k); jaw(p, 16 * k); p.rot('ratS', -20 * k, 0, 0); }, { upper: true }),
  stun: clip(1.8, (p, t, c) => { // the crown is over his eyes and the room is going round
    breathe(p, c, 0.6); stance(p); p.ik('foot.L', 0.1, 0, 0.05); p.ik('foot.R', -0.1, 0.05 * Math.max(0, sin(t)), 0.02); p.pos('hips', 0.06 * sin(t), -0.09, 0.03 * sin(t, 0.25)); p.rot('spine', 12 + 6 * sin(t, 0.25), 0, -10 * sin(t)); p.rot('chest', 8, 0, -8 * sin(t, -0.08)); p.rot('head', 10 + 9 * sin(t, 0.1), 16 * sin(t, -0.12), 18 * sin(t, -0.15));
    p.pos('crown', 0.05, -0.07, 0.16); p.rot('crown', 24, 26 * sin(t), -8); p.both('armU', 6 + 6 * sin(t), 0, 8); aim(p, 'knife.L', 52, 14, 0, 0.7); aim(p, 'knife.R', 52, -14, 0, 0.7); lids(p, 0.55, 0.9); ears(p, 0.7 + 0.1 * sin(t, 0.2)); jaw(p, 13); tail(p, t, 14, -4); p.rot('ratS', 8, 24 * sin(t), 16 * sin(t, -0.1)); p.rot('ratSh', 12, 0, 20 * sin(t, -0.2)); p.rot('ratPh', 16, 0, 18 * sin(t, 0.1)); drape(p);
  }, { loop: true }),

  // Falls flat. The crown rolls away. The court knows its duty.
  die: clip(3.3, (p, t) => {
    const T = t * 3.3, j = kf(T, [0, 0], [0.1, 1, 'out3'], [0.32, 1.1], [0.46, 0]), f = kf(T, [0.32, 0], [0.62, 1, 'in3'], [0.7, 0.955, 'out'], [0.78, 1, 'in']), leg = kf(T, [0.5, 0], [0.62, 0.35], [0.84, 0.35], [1.02, 1, 'in3']), fl = kf(T, [0.95, 0], [1.3, 1, 'bounce']);
    p.pos('hips', 0, 0.05 * j - 0.55 * f, -0.03 * j + 0.05 * f); p.rot('hips', -9 * j + 80 * f, 0, 3 * f); p.rot('spine', -10 * j + 4 * f, 0, 0); p.rot('chest', -12 * j - 4 * f, 0, 0); p.rot('neck', -45 * f, 0, 0); p.rot('head', -14 * j - 42 * f, 16 * f, 7 * f); p.ik('foot.L', 0.05, 0, 0.05, 1 - f); p.ik('foot.R', -0.05, 0, -0.03, 1 - f);
    p.rot('foot.L', 26 * j, 0, 0); p.rot('foot.R', 26 * j, 0, 0); p.both('legU', 38 * f, 0, 7 * f); p.both('legL', -58 * leg, 0, 0); p.both('foot', 104 * f * leg, 0, 0); p.both('armU', -30 * j - 172 * f, 0, 44 * j + 18 * f); p.both('armL', -40 * j + 38 * f, 0, 0); aim(p, 'knife.L', 2, 42, 58, f); aim(p, 'knife.R', 2, -34, -60, f);
    ears(p, 0.5 * f + 0.4 * kf(T, [0.6, 0], [0.7, 1], [0.9, 0]), 1.2 * j); jaw(p, 26 * j + 8 * f); lids(p, -0.4 * j + 1.1 * kf(T, [0.6, 0], [0.75, 0.4], [1.1, 0.4], [1.4, 1])); p.rot('tail1', 24 * j + 26 * f - 104 * fl, 0, 0); p.rot('tail2', 14 * j + 10 * f, 0, 0);
    // the crown: off at the impact, along the road on its edge, once round, flat
    const cx = (q: number) => kf(q, [0.5, 0.05], [0.72, 0.1], [1.7, 0.78, 'out']), cz = (q: number) => kf(q, [0.5, 0.9], [0.72, 1.12], [1.2, 1.5, 'out'], [1.7, 1.36, 'in']), rl = kf(T, [0.46, 0], [0.6, 1]), lay = kf(T, [1.55, 0], [1.78, 1, 'in']), wb = 16 * kf(T, [1.74, 0], [1.78, 1], [2.1, 0, 'out']), up = kf(T, [2.2, 0], [2.36, 1, 'back']), go = kf(T, [2.42, 0], [3.3, 1, 'in']);
    const tr = Math.abs(Math.sin(T * 17)) * 0.03 * Math.min(1, go * 12), ex = 2.3 * go, ez = -0.5 * go, hd = Math.atan2(cx(T + 0.03) - cx(T - 0.03), cz(T + 0.03) - cz(T - 0.03)) / D, y = 0.17 + kf(T, [0.5, 0.35], [0.72, 0, 'in'], [0.86, 0.14, 'out'], [1.0, 0, 'in'], [1.08, 0.04, 'out'], [1.16, 0, 'in']);
    const roll = mul(eul(kf(T, [0.5, 0], [1.7, 620, 'out']), 0, 0), eul(0, 0, -90)), flat = mul(eul(wb * Math.sin(T * 46), T * 160 * (1 - lay), wb * Math.cos(T * 46)), LEVEL), gone = kf(T, [3.12, 1], [3.26, 0.001]);
    place(p, 'crown', [cx(T) + ex, y * (1 - lay) + 0.035 * lay + 0.31 * up + tr, cz(T) + ez], nl(mul(eul(0, hd), roll), flat, lay), rl); p.scl('crown', gone);
    // the court: one jumps, one crawls out from under
    const run = (b: string, yaw: number, X: (q: number) => number, Z: (q: number) => number, hop: number, w: number, from: number, to: number) => { const d = 0.03, hy = T > to ? 90 : Math.atan2(X(T + d) - X(T - d) + 1e-5, Z(T + d) - Z(T - d)) / D, mv = kf(T, [from, 0], [from + 0.08, 1], [to - 0.06, 1], [to, 0]), b_ = Math.abs(Math.sin(T * 21 + yaw)) * 0.05 * mv; place(p, b, [X(T) + ex, hop + b_ + tr, Z(T) + ez], mul(eul(50 * mv + 8 * up + 5 * Math.sin(T * 34 + yaw) * Math.max(mv, go), hy), eul(0, -yaw)), w); p.scl(b, (1 + 0.25 * w) * gone); return mv; };
    const m1 = run('ratS', 14, q => kf(q, [0.36, 0.42], [0.66, 0.72, 'lin'], [1.35, 0.72], [1.85, 0.53]), q => kf(q, [0.36, 0.1], [0.66, 0.62, 'lin'], [1.35, 0.62], [1.85, 1.36]), kf(T, [0.36, 1.35], [0.46, 1.42, 'out'], [0.68, 0, 'in'], [0.76, 0.06, 'out'], [0.84, 0, 'in']), kf(T, [0.36, 0], [0.42, 1]), 1.35, 1.87);
    const m2 = run('ratP', -66, q => kf(q, [1.0, -0.42], [1.3, -0.62, 'out'], [1.62, -0.42, 'lin'], [1.86, 0.35, 'lin'], [2.14, 1.03, 'out']), q => kf(q, [1.0, 0.25], [1.3, 0.5, 'out'], [1.62, 1.35, 'lin'], [1.86, 1.8, 'lin'], [2.14, 1.36, 'out']), kf(T, [1.0, 0.16], [1.12, 0.22, 'out'], [1.3, 0, 'in']), kf(T, [0.98, 0], [1.06, 1]), 1.28, 2.16);
    p.rot('ratSh', -44 * m1 - 16 * up, 40 * kf(T, [0.86, 0], [0.92, -1, 'out'], [1.06, -1], [1.12, 1, 'out'], [1.28, 1], [1.34, 0]), 0); p.rot('ratPh', -44 * m2 - 16 * up, 0, 0);
  }),

  victory: clip(2.6, (p, t, c) => { // a jig on every beat, and the crown keeps time
    const bt = Math.abs(Math.sin(t * Math.PI * 4)), k = sin(t * 2), L = Math.max(0, k), R = Math.max(0, -k), bow = kf(t, [0.76, 0], [0.84, 1, 'out'], [0.93, 1], [1, 0]), g = 1 - bow; stance(p, 0.5); life(p, c, 0.3);
    p.ik('foot.L', 0.05, 0.2 * L * g + 0.05 * bt * g, 0.26 * L * g); p.ik('foot.R', -0.05, 0.2 * R * g + 0.05 * bt * g, 0.26 * R * g - 0.3 * bow); p.rot('foot.L', -26 * L * g, 0, 0); p.rot('foot.R', -26 * R * g + 20 * bow, 0, 0); p.pos('hips', 0.05 * k * g, 0.07 * bt * g - 0.05 - 0.1 * bow, -0.06 * bow); p.rot('hips', 10 * bow, 0, -5 * k * g); p.rot('spine', -6 * g + 28 * bow, 0, 9 * k * g); p.rot('chest', -8 * g + 24 * bow, 10 * k * g, 0); p.rot('head', -10 * g - 6 * bow, -10 * k * g, 12 * k * g);
    p.both('armU', -146 * g - 8 * bow, 0, 26 * g + 8 * k * g + 50 * bow); p.both('armL', -6, 0, 0); aim(p, 'knife.L', -70 * g + 8 * bow, 0, (26 - 40 * bt) * g, 1); aim(p, 'knife.R', -70 * g + 8 * bow, 0, (-26 + 40 * bt) * g, 1); p.rot('knife.L', 0, 40 * bow, 0); p.rot('knife.R', 0, -40 * bow, 0);
    crown(p, 0.13 * bt * g, 8 * k * g); p.rot('crown', 0, 360 * kf(t, [0.25, 0], [0.5, 1]), 0); jaw(p, 24 * g + 8 * sin(t * 8)); ears(p, 0.2 * bt + 0.4 * bow, 0.8 * g); lids(p, 0.7 * bow); tail(p, t * 2, 18, 12); p.pos('ratS', 0, 0.08 * bt * g, 0); p.rot('ratS', 34 * bow, 360 * kf(t, [0, 0], [0.25, 1], [0.5, 1], [0.75, 0]), 0); p.pos('ratP', 0, 0.06 * Math.abs(sin(t * 2, 0.12)) * g, 0); drape(p);
  }, { loop: true }),

  // sits on a throne only he can see; one courtier bows; somebody has moved the throne
  taunt: clip(3.0, (p, t, c) => {
    const s = kf(t, [0.03, 0], [0.17, 1, 'out'], [0.78, 1], [0.84, 0], [1, 0]), dr = kf(t, [0.76, 0], [0.82, 1, 'in3'], [0.88, 1.06], [1, 0]), bw = kf(t, [0.28, 0], [0.36, 1, 'out'], [0.5, 1], [0.58, 0]), nod = kf(t, [0.5, 0], [0.56, 1], [0.64, 0]), fk1 = kf(t, [0.62, 0], [0.66, 1, 'out'], [0.69, 0.2], [0.72, 1, 'out'], [0.76, 0]), up = 1 - Math.max(s, dr);
    stance(p, up); life(p, c, 0.4); p.pos('hips', 0, -0.25 * s - 0.5 * dr, -0.2 * s - 0.26 * dr); p.rot('hips', -10 * s - 16 * dr, 0, 0); p.rot('spine', -8 * s + 18 * dr, 0, 4 * s); p.rot('chest', -8 * s + 16 * dr, 0, 0); p.rot('head', -8 * s + 16 * nod - 14 * dr, 16 * bw + 14 * nod, -6 * s); p.ik('foot.L', 0.03, 0, 0.16 * s + 0.36 * dr); p.ik('foot.R', 0.3 * s - 0.08 * dr, (0.42 + 0.03 * sin(c.time * 1.6)) * s + 0.18 * dr, 0.44 * s + 0.4 * dr, 1, -0.5 * s, 0.3 * s, 0); p.rot('foot.R', (-24 + 12 * sin(c.time * 1.6)) * s - 40 * dr, 0, 0);
    p.rot('armU.R', -26 * s - 60 * dr, 0, -26 * s - 50 * dr); p.rot('armL.R', -58 * s, 0, 0); aim(p, 'knife.R', -86, 0, 30, s); p.rot('armU.L', -30 * s - 20 * fk1 - 60 * dr, 0, 30 * s + 40 * dr); p.rot('armL.L', -40 * s + 26 * fk1, 0, 0); aim(p, 'knife.L', 58 * s - 50 * fk1, 34, 0, s);
    p.rot('ratS', 62 * bw, 0, 0); p.rot('ratSh', 18 * bw - 20 * dr, 0, 0); p.pos('ratS', 0, 0, 0.03 * bw); p.pos('ratP', 0, 0.04 * bw - 0.12 * dr, 0); ears(p, 0.5 * dr, 0.5 * s); lids(p, 0.55 * s - 0.6 * dr, 0.4 * s - 0.6 * dr); jaw(p, 28 * dr); crown(p, 0.12 * kf(t, [0.79, 0], [0.84, 1, 'out'], [0.9, 0, 'in'])); p.rot('crown', -6 * s, 0, -16 * s); tail(p, c.time * 0.4, 14, 8 * s); drape(p);
  }),

  // two ears and a crown come up out of the road, check both ways, and then the rest of him
  spawn: clip(1.5, (p, t, c) => {
    const Y = kf(t, [0, -1.75], [0.12, -1.3, 'out'], [0.4, -1.3], [0.46, -1.4, 'out'], [0.6, 0.2, 'out3'], [0.7, 0, 'in']), pk = kf(t, [0, 1], [0.42, 1], [0.5, 0]), ln = kf(t, [0.66, 0], [0.73, 1, 'out'], [0.92, 0]), air = kf(t, [0.5, 0], [0.58, 1], [0.68, 0]);
    stance(p); life(p, c, 0.5); p.pos('root', 0, Y, 0); p.ik('foot.L', 0.05 + 0.05 * ln, Y + 0.1 * air, 0.07); p.ik('foot.R', -0.06 - 0.05 * ln, Y + 0.18 * air, -0.07); p.pos('hips', 0, -0.2 * ln, 0); p.rot('spine', 12 * ln - 10 * air, 0, 0); p.rot('chest', 14 * ln - 10 * air, 0, 0); p.rot('head', -8 * pk - 16 * ln, kf(t, [0.12, 0], [0.17, -44, 'out'], [0.25, -44], [0.3, 44, 'out'], [0.38, 44], [0.43, 0]), 0);
    p.both('armU', -120 * air - 10 * ln, 0, 34 * air + 34 * ln); aim(p, 'knife.L', -40 * air + 8 * ln, 46 * ln, 0, Math.max(air, ln)); aim(p, 'knife.R', -40 * air + 8 * ln, -46 * ln, 0, Math.max(air, ln)); ears(p, 0.6 * ln, 0.9 * pk); lids(p, -0.35 * pk); jaw(p, 20 * Math.max(air, ln)); crown(p, 0.14 * kf(t, [0.6, 0], [0.68, 1, 'out'], [0.78, 0, 'in']), 6 * ln); tail(p, t * 2, 12, 16 * air); drape(p);
  }),
};
// the game looks clips up by ability id
export const clips: Clips = { ...own, festeringfan: own.fan, gutterlunge: own.lunge, ratswarm: own.whistle, chokingsmog: own.bottle, verminskin: own.skin, plaguemonger: own.whet, thousandteeth: own.tide };
