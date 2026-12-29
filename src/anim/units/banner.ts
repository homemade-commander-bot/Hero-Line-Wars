// Banner Wraith: no legs, perfect posture. The drum keeps time, the standard does the talking.
import { clip, kf, sin, type Clips } from '../lib';
import type { Pose } from '../../view/rig';
import { aim, path, put, reach, type V3 } from './ogre';

const D = Math.PI / 180;
/** a point of the rest pose, seen from a hand that is turned by x, y, z */
const turn = (v: V3, x: number, y: number, z: number): V3 => { const sx = Math.sin(x * D), cx = Math.cos(x * D), sy = Math.sin(y * D), cy = Math.cos(y * D), sz = Math.sin(z * D), cz = Math.cos(z * D), a = v[0] * cz - v[1] * sz, b = v[0] * sz + v[1] * cz, c = b * sx + v[2] * cx; return [a * cy + c * sy, b * cx - v[2] * sx, c * cy - a * sy]; };
/** from the wrist to the middle of what the fist is closed round (comes with the model) */
const fist = (p: Pose, h: string): V3 => p.m.info?.fist?.[h] ?? [0, 0, 0];
const LOW: V3 = [-0.3, -0.9, -0.2], OUT: V3 = [-0.8, 0.5, -0.2], SIDE: V3 = [-0.8, -0.5, -0.4];                 // where the elbow of the right arm points
/** carry the standard: `g` = the fist in model space, x = lean toward +z, z = lean toward -x, `up` = how far above the ferrule he grips it, `roll` = how far the fist is turned round the mast, `pole` = where the elbow points */
const standard = (p: Pose, g: V3, x: number, z: number, up: number, yaw = 0, roll = -42, pole = LOW, w = 1) => {
  const cy = Math.cos(yaw * D), sy = Math.sin(yaw * D), lx = -Math.sin(z * D), ly = Math.cos(z * D) * Math.cos(x * D), lz = Math.cos(z * D) * Math.sin(x * D), d: V3 = [lx * cy + lz * sy, ly, -lx * sy + lz * cy], k = 0.95 - up;
  const f = fist(p, 'hand.R'), s = Math.sin(roll * D), c = Math.cos(roll * D), o = turn([f[0] * c + f[2] * s, f[1], f[2] * c - f[0] * s], x, yaw, z); reach(p, 'R', [g[0] - o[0], g[1] - o[1], g[2] - o[2]], pole, w);
  aim(p, 'hand.R', x, yaw, z, w); p.rot('hand.R', 0, roll * w, 0); put(p, 'pole', [g[0] + d[0] * k, g[1] + d[1] * k, g[2] + d[2] * k], [x, yaw, z], w);
};
/** the cloth: the headwind pins the middle against the mast and the wings billow back past it. n = waves per loop, a = strength, drag = degrees the wings and hem trail, off = lifts the cloth clear of the mast */
const wave = (p: Pose, t: number, n: number, a: number, drag: number, off = 0) => { ['A', 'B', 'C'].forEach((c, i) => { const h = i * 0.17, m = c === 'B', s = i - 1, fwd = (v: number) => (m ? -0.45 * (Math.abs(v) + v * 0.5) : v); p.rot(`flag${c}1`, -off + (m ? 0 : drag * 0.35) + fwd(a * 0.5 * sin(t * n, -h)), s * (drag * 0.6 + a * 0.4 * sin(t * n, 0.2 - h)), 0); p.rot(`flag${c}2`, (m ? 0 : drag * 0.3) + fwd(a * sin(t * n, -0.2 - h)), 0, a * 0.12 * sin(t * n, 0.1)); p.rot(`flag${c}3`, (m ? 0 : drag * 0.4) + fwd(a * 1.5 * sin(t * n, -0.42 - h)), 0, a * 0.3 * sin(t * n, -0.1 - h)); }); };
const trail = (p: Pose, t: number, n: number, a: number, back: number) => { for (let i = 1; i <= 4; i++) p.rot('tail' + i, back * (i < 3 ? 1 : 0.7) + a * 0.5 * sin(t * n, -i * 0.14), a * 0.6 * sin(t, -i * 0.12), a * 0.7 * sin(t, 0.3 - i * 0.13)); for (const [s, h] of [['L', 0], ['R', 0.4]] as const) { p.rot('wisp.' + s, back * 0.8 + a * sin(t * n, h), 0, a * 0.5 * sin(t, h)); p.rot('wispB.' + s, back + 1.4 * a * sin(t * n, h - 0.2), 0, 0); } p.rot('wispF', back * 0.7 + a * sin(t * n, 0.6), 0, 0); };
/** left hand over the drum; k = 1 stick on the skin, 0 = raised */
const drum = (p: Pose, k: number, w = 1) => { const f = fist(p, 'hand.L'), o = turn([0.035 - f[0], -0.07 - f[1], 0], -24 + 40 * k, -52, -8); reach(p, 'L', [0.58 + o[0], 1.29 - 0.12 * k + o[1], 0.24 + 0.02 * k + o[2]], [0.9, 0.2, -0.5], w); aim(p, 'hand.L', -24 + 40 * k, -52, -8, w); p.rot('drum', 5 * k * k, 0, 0); };
const beat = (t: number, at: number) => { const u = ((t - at) % 1 + 1) % 1; return kf(u, [0, 1], [0.12, 0.75, 'out'], [0.55, 0], [0.8, 0], [1, 1, 'in3']); };

export const clips: Clips = {
  walk: clip(1.0, (p, t) => { // boom - boom-boom
    const k = Math.max(beat(t, 0), beat(t, 0.5), t > 0.55 && t < 0.8 ? 0.9 * beat(t, 0.72) : 0), b = sin(t * 2, 0.05);
    p.pos('hips', 0.03 * sin(t), 0.05 + 0.035 * b, 0); p.rot('hips', 9, 5 * sin(t), 3 * sin(t, 0.1)); p.rot('spine', 4 + 2 * b, -4 * sin(t), 0); p.rot('chest', 3 - 2 * b, -4 * sin(t), -3 * sin(t, 0.1)); p.rot('head', -16 + 4 * sin(t * 2, 0.2), 6 * sin(t, 0.15), 3 * sin(t)); p.both('clav', 0, 0, 3 * b);
    standard(p, [-0.52, 1.3 + 0.025 * b, 0.24], -20 + 2.5 * sin(t * 2, -0.12), 9 + 2.5 * sin(t, -0.1), 1.05, 8); wave(p, t, 1, 13, 20, 2); drum(p, k); trail(p, t, 1, 14, 17);
  }, { loop: true, stride: 2.1 }),

  // brings the whole standard down on somebody's head, spear first, cloth after
  attack: clip(0.95, (p, t) => {
    const b = kf(t, [0, 0], [0.3, 1, 'out'], [0.44, 0, 'in']), h = kf(t, [0.31, 0], [0.45, 1, 'in3'], [0.62, 0.94], [1, 0]);
    p.pos('hips', 0, 0.05 + 0.12 * b - 0.1 * h, -0.12 * b + 0.3 * h); p.rot('hips', 6 - 12 * b + 20 * h, -16 * b + 14 * h, 0); p.rot('spine', 4 - 6 * b + 10 * h, -14 * b + 12 * h, 0); p.rot('chest', 3 - 8 * b + 12 * h, -14 * b + 14 * h, 0); p.rot('head', -12 + 12 * b - 26 * h, 34 * b - 28 * h, 0);
    standard(p, path(t, [0, [-0.52, 1.3, 0.24]], [0.3, [-0.42, 1.72, 0.02], 'out'], [0.45, [-0.26, 1.24, 0.98], 'in3'], [0.62, [-0.26, 1.2, 0.95]], [1, [-0.52, 1.3, 0.24]]), kf(t, [0, -18], [0.3, -46, 'out'], [0.45, 58, 'in3'], [0.53, 66, 'out'], [0.64, 60], [1, -18]), kf(t, [0, 9], [0.3, 4], [0.45, -4, 'in'], [1, 9]), 1.05, 8, kf(t, [0, -42], [0.1, -25], [0.36, -25], [0.45, 0], [0.7, 0], [0.88, -42]), path(t, [0, LOW], [0.36, LOW], [0.45, OUT], [0.68, OUT], [0.86, LOW]));
    wave(p, t, 1, 9, 20 + 46 * kf(t, [0.3, 0], [0.42, 1], [0.52, -0.9, 'out'], [0.75, 0.2], [1, 0]) - 20 * b, 2 + 40 * h); p.hold('hand.L', 'pole', -0.64, 1.42, 0.2, kf(t, [0.1, 0], [0.26, 1], [0.66, 1], [0.84, 0])); drum(p, 0.2, 1); trail(p, t, 1, 10, 12 + 26 * h - 14 * b);
  }, { hit: 0.45 }),

  // rally: gathers the cloth low, then throws it at the sky with both hands
  rally: clip(1.3, (p, t) => {
    const g = kf(t, [0, 0], [0.24, 1, 'out'], [0.4, 0, 'in']), u = kf(t, [0.24, 0], [0.5, 1, 'back'], [0.76, 1], [1, 0]), sn = kf(t, [0.42, 0], [0.52, 1, 'out'], [0.8, 0]);
    p.pos('hips', 0, 0.05 - 0.22 * g + 0.34 * u, 0.04 * g); p.rot('hips', 8 + 12 * g - 12 * u, 8 * u, 0); p.rot('spine', 4 + 12 * g - 14 * u, 0, 0); p.rot('chest', 3 + 12 * g - 18 * u, 0, 0); p.rot('head', -12 - 14 * g - 6 * u, -8 * u, 4 * sin(t * 4) * u); p.both('clav', 0, 0, 14 * u);
    standard(p, path(t, [0, [-0.52, 1.3, 0.24]], [0.24, [-0.34, 1.06, 0.36], 'out'], [0.5, [-0.2, 2.14, 0.28], 'back'], [0.76, [-0.2, 2.12, 0.28]], [1, [-0.52, 1.3, 0.24]]), kf(t, [0, -18], [0.24, 6], [0.5, -10, 'back'], [0.76, -8], [1, -18]) + 5 * u * sin(t * 3), kf(t, [0, 9], [0.24, 14], [0.5, 0], [0.76, 0], [1, 9]) + 6 * u * sin(t * 2.2), 1.05, 8 - 8 * u, kf(t, [0, -42], [0.24, 45], [0.32, 52], [0.8, 48], [1, -42]), path(t, [0, LOW], [0.24, SIDE], [0.8, SIDE], [1, LOW]));
    wave(p, t, 3, 12 + 16 * sn, 14 * (1 - u) + 24 * g - 10 * sn, 2 + 26 * sn); p.hold('hand.L', 'pole', -0.64, 0.6, 0.2, kf(t, [0.14, 0], [0.32, 1], [0.78, 1], [0.92, 0])); drum(p, 0.1); trail(p, t, 2, 14, 10 + 16 * g - 4 * u);
  }, { hit: 0.5 }),

  idle: clip(2.0, (p, t) => { // parade rest, fingers still tapping out the last charge
    const b = sin(t), k = Math.max(beat(t * 2, 0) * 0.8, t > 0.7 ? beat(t, 0.86) * 0.9 : 0), lk = kf(t, [0.3, 0], [0.42, 1], [0.6, 1], [0.74, 0]);
    p.pos('hips', 0.02 * sin(t, 0.2), 0.05 + 0.035 * b, 0); p.rot('hips', 1, 3 * sin(t, 0.1), 2 * sin(t, 0.3)); p.rot('spine', 1 + 1.5 * b, 5 * lk, 0); p.rot('chest', -4 - 2 * b, 4 * lk, 0); p.rot('head', -4 + 2 * sin(t, 0.2), -24 * lk + 5 * sin(t), 5 * lk);
    standard(p, [-0.54, 1.3 + 0.03 * b, 0.24], -14 + 1.5 * sin(t, -0.1), 8 + sin(t), 1.05, 8); wave(p, t, 1, 10, 10, 2); drum(p, k); trail(p, t, 1, 10, 6);
  }, { loop: true }),

  // the general goes out like a candle; what he wore and what he carried come down without him
  die: clip(1.4, (p, t) => {
    const j = kf(t, [0, 0], [0.12, 1, 'out'], [0.34, 0]), c = kf(t, [0.16, 0], [0.6, 1, 'in']), s = Math.max(0.02, 1 - 1.05 * c), dn = kf(t, [0.2, 0], [0.54, 1, 'in']), bo = kf(t, [0.54, 0], [0.61, 1, 'out'], [0.69, 0, 'in'], [0.74, 0.25, 'out'], [0.79, 0, 'in']), f = kf(t, [0.22, 0], [0.7, 1, 'in3']), fb = kf(t, [0.7, 0], [0.76, 1, 'out'], [0.83, 0, 'in']);
    p.pos('hips', 0, 0.05 + 0.14 * j + 0.1 * c, -0.05 * c); p.rot('hips', -10 * j, 60 * c, 0); p.rot('chest', -14 * j, 30 * c, 0); p.rot('head', -20 * j - 10 * c, 0, 0); p.rot('armU.L', -30 * j, 0, 70 * j); p.rot('armL.L', -30 * j, 0, 0);
    trail(p, t, 2, 20, 14); p.scl('hips', s); for (const b of ['armour', 'drum', 'pole']) p.scl(b, 1 / s);
    if (dn > 0) { put(p, 'armour', [0.05 * dn, 1.38 - 1.13 * dn + 0.07 * bo, 0.1 * dn], [84 * kf(dn, [0, 0], [1, 1, 'in']) - 7 * bo, 16 * dn, 0]); put(p, 'drum', [0.36 + 0.16 * dn, 1.08 - 0.92 * dn + 0.09 * bo, 0.16 + 0.2 * dn], [-26 * dn, -30 * dn, 24 * dn + 10 * bo]); }
    if (t < 0.18) standard(p, [-0.52, 1.3, 0.24], -20 + 8 * j, 9, 1.05, 8, -35); else { const x = -13 - 77 * f + 5 * fb, y = 8 + 14 * f, z = 9 * (1 - f), d = [-Math.sin(z * D), Math.cos(z * D) * Math.cos(x * D), Math.cos(z * D) * Math.sin(x * D)]; put(p, 'pole', [-0.4 + 0.95 * (d[0] * Math.cos(y * D) + d[2] * Math.sin(y * D)), 0.1 + 0.95 * d[1], 0.42 + 0.95 * (d[2] * Math.cos(y * D) - d[0] * Math.sin(y * D))], [x, y, z]); }
    wave(p, t, 2, 13 * (1 - f) + 3 * fb, 14 * (1 - f), 2 + 26 * f * (1 - f) + 10 * fb);
  }),
};
