// Korghul, the Wall-Eater: a hill on four points of contact. Nothing starts quickly, nothing stops quickly, and the keep on his back always arrives last.
import { clip, kf, lerp, sin, cos, type Clips } from '../lib';
import type { Pose } from '../../view/rig';
import { aim, on, path, put, reach, type V3 } from './ogre';

type Side = 'L' | 'R';
const WRIST: Record<Side, V3> = { L: [2.22, 1.08, 0.88], R: [-1.8, 0.74, 0.85] }, POLE: Record<Side, V3> = { L: [0.6, 0, -0.8], R: [-0.57, -0.1, -0.82] }, G = 9.8;
const frac = (x: number) => x - Math.floor(x), cl = (x: number) => Math.max(0, Math.min(1, x));
/** wrist to a model-space point. flat = 1: knuckles square on the ground, 0: the hand follows the forearm. Call after the trunk is posed: planted fists stay planted */
const fist = (p: Pose, s: Side, at: V3, flat = 1, rx = 0, ry = 0, rz = 0) => { reach(p, s, at, POLE[s]); aim(p, 'hand.' + s, rx, ry, rz, flat); };
const plant = (p: Pose, s: Side, x = 0, y = 0, z = 0, flat = 1) => fist(p, s, [WRIST[s][0] + x, WRIST[s][1] + y, WRIST[s][2] + z], flat);
/** the ground answers: a sharp knock at moment `at`, dying out over `len` */
const thud = (t: number, at: number, len: number) => { const d = (t - at) / len; return d > 0 && d < 1 ? Math.sin(Math.PI * Math.sqrt(d)) * (1 - d) : 0; };
/** trunk pitch / yaw / roll spread over hips, spine and chest, so the back bends instead of hinging */
const trunk = (p: Pose, x: number, y: number, z: number) => { p.rot('hips', x * 0.4, y * 0.3, z * 0.4); p.rot('spine', x * 0.32, y * 0.35, z * 0.3); p.rot('chest', x * 0.28, y * 0.35, z * 0.3); };
const size = (p: Pose, b: string, k: number) => { p.s[p.m.bi[b]] = Math.max(0.001, k); };
/** banners, chains and masonry. n = swings per clip, a = how hard, k = the present jolt */
const hang = (p: Pose, t: number, n: number, a: number, k = 0, fall = 0) => {
  p.rot('towerA', -1.6 * k, 0, 1.1 * k); p.rot('towerB', 1.4 * k, 0, -1.8 * k); p.rot('ban1', 3 * a * sin(t * n, 0.1) + 5 * k, 0, 2 * a * sin(t * n, 0.35)); p.rot('ban1b', 4 * a * sin(t * n, -0.08) - 6 * k, 0, 4 * a * sin(t * n, 0.2));
  aim(p, 'ban2', 5 * a * sin(t * n, 0.4) + 8 * k + fall, 0, 3 * a * sin(t * n, 0.15), 0.7); p.rot('ban2b', 8 * a * sin(t * n, 0.22) + 10 * k, 0, 4 * a * sin(t * n)); p.rot('ban3', 0, 0, -3 * a - 4 * a * sin(t * n, 0.3) - 7 * k); p.rot('ban3b', 0, 0, -6 * a * sin(t * n, 0.14) - 8 * k);
  for (const [s, o] of [['L', 0], ['R', 0.5]] as const) { aim(p, `ch${s}1`, 9 * a * sin(t * n, o) - 14 * k, 0, 5 * a * sin(t * n, o + 0.2)); aim(p, `ch${s}2`, 16 * a * sin(t * n, o - 0.13) + 16 * k, 0, 8 * a * sin(t * n, o + 0.05)); }
};
/** a loose stone: s seconds after leaving the wall at S with speed v it tumbles down, hops once, and is left behind (drift m/s) */
const stone = (p: Pose, b: string, s: number, S: V3, v: V3, drift = 0, k = 1) => {
  if (s <= 0) { size(p, b, 0); return; }
  const land = (v[1] + Math.sqrt(v[1] * v[1] + 2 * G * Math.max(0.01, S[1] - 0.13))) / G, q = s - land, m = Math.min(s, land + 0.32), hop = q > 0 && q < 0.32 ? q / 0.32 : 0;
  put(p, b, [S[0] + v[0] * m, q < 0 ? S[1] + v[1] * s - (G / 2) * s * s : 0.13 + hop * (1 - hop) * 1.3, S[2] + v[2] * m - drift * s], [m * 310, 40, m * 230]); size(p, b, k * cl(s / 0.05) * cl((land + 0.75 - s) / 0.25));
};
/** four stones shaken loose at moment `at` (seconds in, seconds now) */
const shower = (p: Pose, now: number, at: number, k = 1) => { stone(p, 'rub1', now - at, [-1.6, 5.4, -0.7], [-0.9, 0.8, 0.3], 0, k); stone(p, 'rub2', now - at - 0.05, [1.5, 5.3, -1.1], [1.1, 1.0, -0.6], 0, k); stone(p, 'rub3', now - at - 0.11, [-0.9, 5.6, 0.4], [-1.1, 0.5, 1.5], 0, k); stone(p, 'rub4', now - at - 0.02, [0.5, 6.6, -0.4], [0.9, 1.4, 2.2], 0, k); };
const calm = (p: Pose) => { for (let i = 1; i < 5; i++) size(p, 'rub' + i, 0); };

/** the part of `charge` that can be repeated for as long as he runs: pose(first) == pose(last) */
export const CHARGE_LOOP: [number, number] = [0.3, 0.62];
const WALK = 2.2, STRIDE = 2.3;

export const clips: Clips = {
  // four beats: the great fist lands like a door, the far foot after it, then the small side catches up
  walk: clip(WALK, (p, t) => {
    const leg = (ph: number, duty: number, lift: number) => { const u = frac(t - ph), h = (STRIDE * duty) / 2; if (u < duty) return { z: h - 2 * h * (u / duty), y: 0, k: 0 }; const k = (u - duty) / (1 - duty), e = cl(k / 0.88); return { z: -h + 2 * h * e * e * (3 - 2 * e), y: lift * (k < 0.6 ? Math.sin((Math.PI / 2) * (k / 0.6)) : 1 - ((k - 0.6) / 0.4) ** 2), k: Math.sin(k * Math.PI) }; };
    const L = leg(0, 0.62, 1.0), R = leg(0.5, 0.68, 0.55), fr = leg(0.13, 0.68, 0.34), fl = leg(0.63, 0.68, 0.34), k1 = thud(frac(t), 0, 0.24), k2 = thud(frac(t - 0.5), 0, 0.2), k3 = thud(frac(t - 0.13), 0, 0.16) + thud(frac(t - 0.63), 0, 0.16), k = k1 + 0.55 * k2, side = cos(t, -0.81);
    p.pos('hips', -0.17 * side, -0.14 - 0.1 * k3 - 0.05 * k + 0.04 * sin(t * 2, 0.1), 0.05 * sin(t * 2)); p.ik('foot.L', 0.05, fl.y, fl.z); p.ik('foot.R', -0.05, fr.y, fr.z); p.rot('foot.L', 26 * fl.k, 0, 0); p.rot('foot.R', 26 * fr.k, 0, 0);
    p.rot('hips', 1 + 2 * k3, 5 * cos(t, -0.13), 2.5 * side); p.rot('spine', 1.5 + 2.5 * k, -5 * cos(t, -0.06), 1.5 * side); p.rot('chest', 1.5 + 4 * k1 + 2 * k2, -7 * cos(t), 2.5 * side); p.rot('clav.L', 0, 0, 6 * L.k); p.rot('clav.R', 0, 0, -5 * R.k);
    const lag = thud(frac(t - 0.03), 0, 0.26) + 0.5 * thud(frac(t - 0.53), 0, 0.22); p.rot('neck', -2 + 3 * lag, 4 * cos(t, -0.05), 0); p.rot('head', -5 + 6 * lag, 6 * cos(t, -0.08) + 3 * sin(t), -3.5 * side); p.rot('jaw', 3 + 9 * lag + 1.5 * sin(t * 2), 1.5 * sin(t * 2, 0.2), 0);
    plant(p, 'L', 0.06 + 0.38 * L.k, L.y, L.z - 0.2, 1 - 0.75 * L.k); plant(p, 'R', -0.04 - 0.14 * R.k, R.y, R.z - 0.18, 1 - 0.7 * R.k); hang(p, t, 1, 1, k); size(p, 'maw', 1 + 0.12 * sin(t));
    const s = t * WALK, sp = STRIDE / WALK, since = (at: number) => frac(t - at) * WALK; stone(p, 'rub1', since(0.02), [-1.62, 5.35, -0.6], [-0.7, 0.5, 0.2], sp); stone(p, 'rub2', since(0.05), [1.55, 5.2, -1.0], [0.9, 0.6, -0.5], sp); stone(p, 'rub3', since(0.52), [-1.2, 5.3, 0.4], [-0.9, 0.4, 0.5], sp, 0.8); stone(p, 'rub4', since(0.16), [0.35, 4.2, -2.5], [0.1, 0.8, -0.7], sp); void s;
  }, { loop: true, stride: STRIDE }),

  // grinds a piece of battlement, swallows it, helps himself to another
  idle: clip(4.4, (p, t) => {
    const chew = kf(t, [0, 1], [0.42, 1], [0.46, 0]), bite = chew * (0.5 - 0.5 * cos(t / 0.115)), crunch = chew * [1, 2, 3, 4].reduce((a, i) => a + thud(t, i * 0.115 - 0.03, 0.05), 0), gulp = kf(t, [0.44, 0], [0.5, 1, 'out'], [0.55, 1], [0.61, 0, 'in']), down = kf(t, [0.6, 0], [0.7, 1], [0.76, 1], [0.86, 0]), feed = kf(t, [0.74, 0], [0.88, 1], [0.92, 1], [0.98, 0]), k = thud(t, 0.98, 0.02) + thud(t, 0.6, 0.06), b = sin(t * 2);
    p.pos('hips', 0.04 * sin(t) + 0.14 * (down + feed), -0.1 - 0.02 * b - 0.1 * down - 0.05 * gulp, 0.1 * down - 0.08 * gulp); p.ik('foot.L', 0.06, 0, 0.1); p.ik('foot.R', -0.04, 0, -0.12);
    trunk(p, 1.5 * b + 13 * down - 7 * gulp - 2 * feed, -4 * sin(t) - 9 * down + 6 * feed, -5 * down - 4 * feed); p.rot('neck', 5 * down - 6 * gulp, -5 * down, 0); p.rot('head', -4 + 3 * crunch + 6 * down - 20 * gulp - 6 * feed, 5 * sin(t, 0.15) * chew + 2.5 * sin(t / 0.23) * chew - 8 * down - 7 * feed, 3 * sin(t / 0.23, 0.2) * chew);
    p.rot('jaw', 2 + 17 * bite - 2 * gulp + 27 * feed, 5 * sin(t / 0.23) * chew, 0); size(p, 'maw', 1 + 0.2 * bite + 0.55 * thud(t, 0.5, 0.12) + 0.3 * feed); p.pos('maw', 0, 0.02 * bite, 0.1 * thud(t, 0.5, 0.12));
    plant(p, 'L', 0.05, 0, 0.12 + 0.03 * b); fist(p, 'R', path(t, [0.58, [-1.8, 0.74, 0.85]], [0.64, [-1.75, 1.3, 1.5]], [0.7, [-1.35, 0.66, 2.35], 'in'], [0.76, [-1.35, 0.72, 2.3]], [0.87, [-1.25, 4.35, 2.75], 'out'], [0.91, [-1.0, 4.2, 2.8]], [0.95, [-1.7, 2.6, 1.8]], [0.985, [-1.8, 0.74, 0.85], 'in']), 1 - kf(t, [0.6, 0], [0.66, 0.6], [0.7, 0], [0.76, 0], [0.84, 1], [0.92, 1], [0.98, 0]));
    const held = kf(t, [0.7, 0], [0.701, 1], [0.88, 1], [0.92, 0]); if (t > 0.5) { size(p, 'chunk', kf(t, [0.68, 0], [0.73, 1, 'out'])); if (held > 0) put(p, 'chunk', on(p, 'hand.R', [-1.5, 0.3, 1.75]), [-60 * kf(t, [0.76, 0], [0.88, 1]), 30, 20], held); } else { size(p, 'chunk', kf(t, [0.085, 1], [0.1, 0.84, 'out'], [0.2, 0.84], [0.215, 0.66, 'out'], [0.315, 0.66], [0.33, 0.48, 'out'], [0.43, 0.45], [0.49, 0.2])); p.pos('chunk', 0, 0.05 * bite - 0.25 * gulp, -1.25 * gulp); p.rot('chunk', 14 * sin(t / 0.23) * chew, 25 * t * 4, 0); }
    hang(p, t, 2, 0.5, 0.5 * k + 0.12 * crunch); const now = t * 4.4; stone(p, 'rub2', now - 0.115 * 4.4, [0.75, 3.5, 3.0], [0.7, 0.9, 0.5], 0, 0.7); stone(p, 'rub3', now - 0.23 * 4.4, [-0.6, 3.6, 3.2], [-0.5, 0.8, 0.7], 0, 0.6); stone(p, 'rub4', now - 0.345 * 4.4, [0.3, 3.6, 3.4], [0.3, 1.1, 0.7], 0, 0.7); size(p, 'rub1', 0);
  }, { loop: true }),

  // the great fist goes up over the wall-top, hangs there, and comes down on whatever was in front of him
  attack: clip(1.5, (p, t) => {
    const b = kf(t, [0, 0], [0.3, 1, 'out'], [0.4, 1.06], [0.47, 0, 'in3']), h = kf(t, [0.4, 0], [0.47, 1, 'in3'], [0.66, 0.96], [1, 0]), k = thud(t, 0.47, 0.24);
    p.pos('hips', -0.26 * b + 0.16 * h, -0.14 * b - 0.24 * h - 0.08 * k, -0.35 * b + 0.55 * h); p.ik('foot.L', 0.08, 0.16 * kf(t, [0.36, 0], [0.42, 1], [0.47, 0]), 0.42 * h - 0.1 * b); p.ik('foot.R', -0.06, 0, -0.22 * h); p.rot('foot.R', 18 * h, 0, 0);
    trunk(p, -16 * b + 25 * h + 5 * k, 34 * b - 38 * h, 12 * b - 11 * h); p.rot('clav.L', 0, -8 * b + 14 * h, 14 * b); p.rot('neck', 3 * b - 6 * h, -12 * b + 14 * h, 0); p.rot('head', 7 * b - 13 * h + 5 * k, -22 * b + 22 * h, -8 * b + 6 * h); p.rot('jaw', 12 * b + 22 * h, 0, 0); size(p, 'maw', 1 + 0.25 * b + 0.3 * h);
    fist(p, 'L', path(t, [0, WRIST.L], [0.1, [2.6, 1.5, 0.4]], [0.3, [3.3, 6.1, -2.3], 'out'], [0.4, [3.2, 6.5, -2.2]], [0.437, [2.5, 6.1, 1.5], 'in'], [0.47, [0.75, 1.02, 3.9], 'lin'], [0.52, [0.7, 0.98, 4.0], 'out'], [0.67, [0.75, 1.0, 3.85]], [0.84, [1.9, 1.75, 2.0]], [1, WRIST.L, 'in']), kf(t, [0, 1], [0.1, 0], [0.45, 0], [0.47, 1], [0.7, 1], [0.8, 0.5], [0.95, 1])); plant(p, 'R', -0.1 * b, 0, 0.1 * h);
    hang(p, t, 1, 1.2, 1.3 * k); shower(p, t * 1.5, 0.47 * 1.5);
  }, { hit: 0.47 }),

  // up on his hind legs, the whole keep blotting out the sky, and then both fists
  slam: clip(2.1, (p, t) => {
    const c = kf(t, [0, 0], [0.11, 1, 'out'], [0.24, 0]), u = kf(t, [0.08, 0], [0.36, 1, 'out'], [0.51, 1.05], [0.6, 0, 'in3']), s = kf(t, [0.51, 0], [0.6, 1, 'in3'], [0.76, 0.97], [1, 0]), k = thud(t, 0.6, 0.2), sh = u * kf(t, [0.38, 0], [0.42, 1], [0.5, 1], [0.53, 0]) * Math.sin(t * 170);
    p.pos('hips', 0.01 * sh, -0.34 * c + 0.12 * u - 0.34 * s - 0.1 * k, -0.25 * c + 0.1 * u + 0.4 * s); p.ik('foot.L', 0.2 * cl(u + s), 0.03 * u, 0.24 * u + 0.35 * s); p.ik('foot.R', -0.2 * cl(u + s), 0.03 * u, -0.12 * u - 0.1 * s); p.both('foot', 8 * u + 14 * s, 0, 0);
    trunk(p, 9 * c - 53 * u + 28 * s + 6 * k, 0.5 * sh, 0.8 * sh); p.rot('neck', 12 * u - 8 * s, 0, 0); p.rot('head', 6 * c + 16 * u - 14 * s + 6 * k, 1.2 * sh, 0); p.rot('jaw', 4 * c + 26 * u + 18 * s, 0, 0); size(p, 'maw', 1 + 0.5 * u + 0.35 * s); p.pos('maw', 0, 0, 0.2 * u);
    fist(p, 'L', path(t, [0, WRIST.L], [0.12, [2.3, 1.08, 0.75]], [0.36, [1.6, 8.3, -1.6], 'out'], [0.51, [1.5, 8.6, -2.1]], [0.565, [1.5, 6.9, 2.2], 'in'], [0.6, [0.98, 1.02, 3.1], 'lin'], [0.77, [1.0, 1.0, 3.05]], [0.9, [1.9, 1.7, 1.7]], [1, WRIST.L, 'in']), kf(t, [0.1, 1], [0.18, 0], [0.57, 0], [0.6, 1], [0.8, 1], [0.88, 0.5], [0.97, 1]));
    fist(p, 'R', path(t, [0, WRIST.R], [0.12, [-1.9, 0.74, 0.7]], [0.36, [-1.4, 7.7, -1.2], 'out'], [0.51, [-1.3, 8.0, -1.7]], [0.565, [-1.3, 6.4, 2.2], 'in'], [0.6, [-0.86, 0.72, 3.0], 'lin'], [0.77, [-0.88, 0.7, 2.95]], [0.88, [-1.6, 1.3, 1.7]], [0.97, WRIST.R, 'in']), kf(t, [0.1, 1], [0.18, 0], [0.57, 0], [0.6, 1], [0.8, 1], [0.86, 0.5], [0.95, 1]));
    hang(p, t, 2, 1, 1.6 * k + 0.25 * sh, -20 * u); shower(p, t * 2.1, 0.6 * 2.1);
  }, { hit: 0.6 }),

  // paws the ground, drops the horns, and goes. CHARGE_LOOP is one full gallop bound
  charge: clip(2.0, (p, t) => {
    const c = kf(t, [0, 0], [0.13, 1, 'out'], [0.22, 0, 'in']), g = kf(t, [0.14, 0], [0.27, 1], [0.66, 1], [0.8, 0, 'in']), h = kf(t, [0.7, 0], [0.8, 1, 'in3'], [0.88, 0.9], [1, 0]), k = thud(t, 0.8, 0.18), ph = (t - CHARGE_LOOP[0]) / (CHARGE_LOOP[1] - CHARGE_LOOP[0]), low = cl(c + g + h * 0.4);
    const run = (o: number, lift: number) => { const u = frac(ph - o), d = 0.4; if (u < d) return [0, 0.95 - 1.9 * (u / d)]; const q = (u - d) / (1 - d), e = q * q * (3 - 2 * q); return [lift * Math.sin(q * Math.PI) ** 0.8, -0.95 + 1.9 * e]; }, L = run(0, 0.95), R = run(0.13, 0.8), fl = run(0.52, 0.6), fr = run(0.63, 0.6), paw = kf(t, [0.02, 0], [0.06, 1], [0.13, -0.2, 'in'], [0.17, 0]);
    p.pos('hips', 0, -0.36 * c - g * (0.12 - 0.26 * sin(ph, 0.12)) - 0.24 * h - 0.05 * k, -0.6 * c + 0.12 * g * cos(ph, 0.1) + 1.0 * h); p.ik('foot.L', 0.05, g * fl[0], g * fl[1] + 0.35 * h); p.ik('foot.R', -0.05, g * fr[0], g * fr[1] - 0.2 * h); p.rot('foot.L', 45 * g * Math.min(1, fl[0]), 0, 0); p.rot('foot.R', 45 * g * Math.min(1, fr[0]), 0, 0);
    p.rot('hips', 6 * c + g * (3 - 11 * cos(ph, 0.36)) + 4 * h + 7 * k, 0, 2 * g * sin(ph)); p.rot('spine', 4 * c + g * (3 + 8 * cos(ph, 0.02)) + 4 * h, 0, 0); p.rot('chest', 3 * c + g * (3 + 7 * cos(ph, -0.03)) + 5 * h, 0, -2 * g * sin(ph));
    p.rot('neck', 9 * low - 14 * h, 0, 0); p.rot('head', 20 * low + 5 * g * sin(ph, 0.3) - 34 * kf(t, [0.77, 0], [0.82, 1, 'out'], [0.9, 0.7], [1, 0]), 5 * paw, 6 * kf(t, [0.77, 0], [0.82, 1, 'out'], [1, 0])); p.rot('jaw', 3 * c + g * (7 + 6 * sin(ph, 0.15)) + 24 * h, 0, 0); size(p, 'maw', 1 + 0.3 * g + 0.4 * h);
    plant(p, 'L', 0.12 * g * Math.min(1, L[0]), g * L[0], g * (L[1] - 0.05) + 0.6 * h, 1 - 0.8 * g * Math.min(1, L[0] * 1.3)); plant(p, 'R', -0.08 * low, g * R[0] + 0.55 * cl(paw), g * (R[1] - 0.05) + 0.55 * h + 0.5 * paw - 0.35 * kf(t, [0.06, 0], [0.13, 1], [0.24, 0]), 1 - 0.8 * Math.max(cl(paw), g * Math.min(1, R[0] * 1.3)));
    hang(p, ph, 1, 0.4 + 1.6 * g, 1.6 * k + 0.5 * g * thud(frac(ph), 0, 0.4), 16 * g); shower(p, t * 2, 1.6);
  }, { hit: 0.8 }),

  // breathes a village in, breathes it out
  roar: clip(2.0, (p, t) => {
    const i = kf(t, [0, 0], [0.25, 1], [0.35, 0, 'in3']), r = kf(t, [0.25, 0], [0.35, 1, 'in3'], [0.72, 1], [0.96, 0]), k = thud(t, 0.35, 0.2), sh = r * Math.sin(t * 95), st = kf(t, [0.18, 0], [0.28, 1, 'out'], [0.35, 0, 'in3']);
    p.pos('hips', 0.012 * sh, -0.24 * i - 0.06 * r - 0.12 * k, -0.35 * i + 0.3 * r); p.ik('foot.L', 0.1 * r, 0, 0.12 * r); p.ik('foot.R', -0.1 * r, 0, -0.18 * r); trunk(p, 11 * i - 13 * r + 6 * k, 5 * i, 0.5 * sh);
    p.rot('neck', 6 * i - 8 * r, 0, 0); p.rot('head', 22 * i - 17 * r + 1.4 * sh, 9 * r * sin(t * 1.5, 0.1), 1.5 * sh); p.rot('jaw', 2 + 44 * r + 2.2 * sh, 0, 0); size(p, 'maw', 1 - 0.25 * i + 0.95 * r + 0.08 * sh); p.pos('maw', 0, -0.22 * r, 0.5 * r); p.pos('chunk', 0, -0.05 * r, 0.12 * r); p.rot('chunk', 12 * r + 2 * sh, 0, 0);
    plant(p, 'L', 0.2 * i + 0.5 * r, 1.0 * st, -0.2 * i + 0.45 * r, 1 - 0.6 * st); plant(p, 'R', -0.42 * r, 0.6 * st, -0.15 * i + 0.35 * r, 1 - 0.6 * st); hang(p, t, 3, 0.6 + r, 1.4 * k + 0.3 * sh, -8 * r); shower(p, t * 2, 0.35 * 2);
  }, { hit: 0.35 }),

  // the small arm goes first, then the great one, then the hind legs, then the jaw. The keep has seen worse and holds on a moment longer
  die: clip(3.0, (p, t) => {
    const hy = kf(t, [0, 0], [0.05, 0.06, 'out'], [0.13, -0.08], [0.24, -0.5, 'in3'], [0.28, -0.42, 'out'], [0.35, -0.34], [0.44, -0.95, 'in3'], [0.48, -0.86, 'out'], [0.55, -1.74, 'in3'], [0.585, -1.64, 'out'], [0.62, -1.74, 'in']), x = kf(t, [0, 0], [0.05, -15, 'out'], [0.14, -3], [0.24, 21, 'in3'], [0.28, 17, 'out'], [0.36, 10], [0.44, 41, 'in3'], [0.48, 37, 'out'], [0.55, 18, 'in'], [0.6, 20]), z = kf(t, [0, 0], [0.08, 7], [0.16, -5], [0.24, 14, 'in3'], [0.36, 9], [0.44, -5, 'in3'], [0.55, -3], [1, -4]);
    const k = thud(t, 0.24, 0.1) + 1.4 * thud(t, 0.44, 0.1) + 1.2 * thud(t, 0.55, 0.1), f = kf(t, [0.46, 0], [0.55, 1, 'in']), J = thud(t, 0.61, 0.08), sh = kf(t, [0.27, 0], [0.31, 1], [0.38, 1], [0.41, 0]) * Math.sin(t * 160);
    p.pos('hips', -0.12 * kf(t, [0, 0], [0.24, 1], [0.44, -0.5], [0.55, 0]), hy, 0.1 * kf(t, [0.36, 0], [0.44, 1])); p.ik('foot.L', 0.55 * f, 0, 0.4 * f); p.ik('foot.R', -0.5 * f, 0, 0.2 * f); trunk(p, x + 0.6 * sh, 6 * kf(t, [0.05, 0], [0.24, -1], [0.44, 1], [0.6, 0.6]), z + 0.8 * sh);
    p.rot('neck', kf(t, [0, 0], [0.05, -10, 'out'], [0.24, 0], [0.44, -14], [0.54, -12], [0.61, -2, 'in3']), 0, 0); p.rot('head', kf(t, [0, 0], [0.05, -22, 'out'], [0.17, -4], [0.24, 4, 'in'], [0.34, -16], [0.44, -22], [0.54, -24], [0.61, -13, 'in3'], [0.64, -19, 'out'], [0.67, -14, 'in']), kf(t, [0.1, 0], [0.24, 9], [0.36, -6], [0.61, 5]), kf(t, [0.54, 0], [0.61, -7, 'in']) + sh); p.rot('jaw', kf(t, [0, 2], [0.05, 36, 'out'], [0.2, 12], [0.34, 26], [0.44, 6, 'in'], [0.5, 24], [0.54, 26], [0.61, 1, 'in3'], [0.66, 9, 'out'], [1, 7]), 0, 0); size(p, 'maw', kf(t, [0, 1], [0.05, 1.6], [0.3, 1], [0.5, 1.3], [0.8, 0.5], [1, 0.3]));
    fist(p, 'L', path(t, [0, WRIST.L], [0.08, [2.5, 1.5, 0.7]], [0.15, [2.5, 1.08, 1.0], 'in'], [0.36, [2.5, 1.08, 1.05]], [0.44, [3.25, 0.95, 1.9], 'in'], [0.5, [3.4, 0.9, 2.05], 'out'], [1, [3.42, 0.88, 2.05]]), kf(t, [0, 1], [0.05, 0.5], [0.15, 1], [0.4, 1], [0.5, 0.55])); fist(p, 'R', path(t, [0, WRIST.R], [0.16, [-1.85, 0.74, 0.7]], [0.24, [-2.6, 0.6, 1.5], 'in3'], [0.44, [-2.65, 0.58, 1.75]], [1, [-2.7, 0.5, 1.8]]), kf(t, [0.16, 1], [0.24, 0.4]));
    hang(p, t, 3, 0.8 * (1 - cl((t - 0.6) * 4)), k + 0.8 * J + 0.3 * sh, x * 0.4); const tz = kf(t, [0, 0], [0.24, 3], [0.44, -5], [0.55, 4], [0.66, 7], [0.69, 6], [0.77, 30, 'in'], [0.855, 92, 'in'], [0.88, 86, 'out'], [0.905, 92, 'in']); p.rot('towerA', 0.22 * tz, 0, tz); p.pos('towerA', -0.35 * kf(t, [0.7, 0], [0.86, 1, 'in']), 0.1 * kf(t, [0.7, 0], [0.8, 1], [0.86, 0]), 0.1);
    const w = kf(t, [0.852, 0], [0.875, 1]); if (w > 0) put(p, 'towerB', path(t, [0.852, [-2.3, 3.35, 0.05]], [0.92, [-3.55, 0.95, 0.5], 'in'], [0.945, [-3.75, 1.2, 0.6], 'out'], [0.97, [-3.95, 0.92, 0.7], 'in'], [1, [-4.0, 0.9, 0.72], 'out']), [20 + 14 * w, 0, kf(t, [0.852, 96], [0.92, 142, 'in'], [1, 158, 'out'])], w); p.rot('ban1', 0, 0, -30 * w); p.rot('ban2', 20 * w, 0, 0);
    const now = t * 3, at = t < 0.42 ? 0.24 : t < 0.8 ? 0.44 : 0.856; if (t < 0.8) shower(p, now, at * 3); else { stone(p, 'rub1', now - at * 3, [-1.9, 3.4, 0.4], [-1.6, 2.2, 0.9]); stone(p, 'rub2', now - at * 3, [-1.6, 3.4, -0.6], [-0.9, 2.8, -0.9]); stone(p, 'rub3', now - at * 3 - 0.05, [-2.2, 3.2, 0.2], [-2.4, 1.6, 0.2]); stone(p, 'rub4', now - at * 3 - 0.2, [-3.3, 0.6, 0.6], [-1.5, 2.4, 1.2]); }
  }),

  // first a ruined tower comes up out of the grass. Then the grass finds out what it is standing on
  spawn: clip(2.7, (p, t) => {
    const Y = kf(t, [0, -7.6], [0.28, -4.75, 'out'], [0.42, -4.6], [0.53, -4.85], [0.68, -1.7], [0.73, -1.85], [0.86, 0.1, 'out'], [0.9, -0.06, 'in'], [1, 0]), quake = kf(t, [0, 1], [0.26, 0.7], [0.3, 0]) * Math.sin(t * 210), heave = kf(t, [0.52, 0], [0.6, 1], [0.7, 0.2], [0.78, 1], [0.88, 0]), k1 = thud(t, 0.44, 0.12), k2 = thud(t, 0.53, 0.12), k3 = thud(t, 0.89, 0.1), r = kf(t, [0.84, 0], [0.89, 1, 'out'], [0.94, 0.9], [1, 0]);
    p.pos('hips', 0.03 * quake, Y, 0.35 * heave); trunk(p, kf(t, [0, -8], [0.3, -10], [0.44, 6], [0.53, 10], [0.62, -12], [0.72, 10], [0.8, -8], [0.9, 6], [1, 0]) + 5 * (k1 + k2 + k3), kf(t, [0.3, 0], [0.36, 10], [0.46, -8], [0.56, 5], [0.7, -5], [0.9, 0]), 1.5 * quake + kf(t, [0.4, 0], [0.5, 4], [0.65, -5], [0.78, 4], [0.9, 0]));
    p.rot('neck', -6 * heave, 0, 0); p.rot('head', -10 * heave - 16 * r + 5 * k3, 5 * sin(t * 3) * heave, 0); p.rot('jaw', 14 * heave + 34 * r, 0, 0); size(p, 'maw', 1 + 0.3 * heave + 0.7 * r); p.pos('maw', 0, -0.15 * r, 0.3 * r);
    p.ik('foot.L', 0.1, kf(t, [0, -7.6], [0.68, -2.0], [0.76, 0.45, 'out'], [0.81, 0, 'in']), kf(t, [0.68, -0.4], [0.81, 0.2], [0.9, 0.2], [1, 0])); p.ik('foot.R', -0.1, kf(t, [0, -7.6], [0.73, -1.9], [0.83, 0.45, 'out'], [0.89, 0, 'in']), kf(t, [0.73, -0.5], [0.89, -0.1], [1, 0]));
    fist(p, 'L', path(t, [0, [2.3, -4.2, 0.9]], [0.27, [2.35, -1.6, 1.0]], [0.34, [2.5, 3.0, 1.0], 'out'], [0.395, [2.6, 3.1, 1.5]], [0.44, [2.6, 1.08, 2.0], 'in3'], [0.88, [2.6, 1.08, 2.0]], [0.94, [2.4, 1.6, 1.4]], [1, WRIST.L, 'in']), kf(t, [0.4, 0], [0.44, 1], [0.88, 1], [0.93, 0.6], [1, 1])); fist(p, 'R', path(t, [0, [-1.8, -4.4, 0.9]], [0.38, [-1.9, -1.4, 1.0]], [0.45, [-2.0, 2.3, 1.0], 'out'], [0.49, [-2.1, 2.3, 1.5]], [0.53, [-2.15, 0.74, 1.9], 'in3'], [0.9, [-2.15, 0.74, 1.9]], [0.95, [-1.95, 1.2, 1.4]], [1, WRIST.R, 'in']), kf(t, [0.49, 0], [0.53, 1], [0.9, 1], [0.95, 0.6], [1, 1]));
    hang(p, t, 4, 0.7, k1 + k2 + 1.4 * k3 + 0.4 * quake); const now = t * 2.7, a = 0.31 * 2.7, b = 0.42 * 2.7; if (t < 0.86) { stone(p, 'rub1', now - a, [2.0, 0.2, 1.3], [-0.9, 5.2, 1.2]); stone(p, 'rub2', now - a - 0.03, [2.9, 0.2, 0.9], [1.6, 4.4, 0.3]); stone(p, 'rub3', now - b, [-1.6, 0.2, 1.3], [0.8, 4.6, 1.5]); stone(p, 'rub4', now - b - 0.03, [-2.4, 0.2, 1.0], [-1.5, 4.9, 0.4]); } else calm(p);
  }),
};
void lerp;
