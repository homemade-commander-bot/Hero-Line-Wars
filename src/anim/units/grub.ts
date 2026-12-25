// The Gilded Grub: five soft rings and an opinion of itself. Panics in waves, front to back.
import { clip, kf, sin, type Clips } from '../lib';
import type { Pose } from '../../view/rig';
import { mul, toss, turn } from './skeleton';

const at = (p: Pose, b: string) => p.m.bones[p.m.bi[b]].pos;
/** treasure rides on ring n: follow its t bone (scale and all), then hop by `up` */
const carry = (p: Pose, b: string, n: number, up = 0) => {
  const s = p.m.bi['s' + n], t = p.m.bi['t' + n], i = p.m.bi[b], S = at(p, 's' + n), T = at(p, 't' + n), R = at(p, b), q = (k: number) => Array.from(p.q.subarray(k * 4, k * 4 + 4)), d = (k: number, a: number) => p.t[k * 3 + a], ks = p.s[s], k = ks * p.s[t], Q = mul(q(s), q(t));
  const a = turn(q(s), ks * (T[0] - S[0] + d(t, 0)), ks * (T[1] - S[1] + d(t, 1)), ks * (T[2] - S[2] + d(t, 2))), o = turn(Q, k * (R[0] - T[0]), k * (R[1] - T[1]) + up, k * (R[2] - T[2]));
  for (let c = 0; c < 3; c++) p.t[i * 3 + c] = S[c] + d(s, c) + a[c] + o[c] - R[c]; p.q.set(mul(Q, q(i)), i * 4);
};
const put = (p: Pose, b: string, x: number, y: number, z: number, rx = 0, rz = 0, s = 1) => { const r = at(p, b); p.pos(b, x - r[0], y - r[1], z - r[2]).rot(b, rx, rx * 0.5, rz).scl(b, s); };
const COINS = ['coinA', 'coinB', 'coinC'], stash = (p: Pose) => COINS.forEach(b => p.scl(b, 0.001));
/** a coin jumps the pile and is left on the road, which slides back at `run` m/s */
const spill = (p: Pose, b: string, s: number, vx: number, run: number) => { if (s < 0.03 || s > 0.9) { p.scl(b, 0.001); return; } const f = toss(s, [vx, 2.2, -0.5], 0.7, 0.42); put(p, b, 0.05 + f.x, 0.72 + f.y, -0.2 + f.z - run * Math.max(0, s - 0.28), 1100 * Math.min(s, 0.55), 0, Math.min(1, (0.9 - s) * 8)); };
const lids = (p: Pose, a: number) => p.both('lid', a, 0, 0); // 0 = smug half-mast, negative = wide open, positive = shut

export const clips: Clips = {
  walk: clip(1.2, (p, t, c) => { // everything that can wobble does; he only looks back to see how much he has dropped
    const g = (t * 3) % 1, look = kf(t, [0, 0], [0.1, 44, 'out'], [0.36, 40], [0.5, -46, 'out'], [0.8, -40], [0.92, 0], [1, 0]);
    for (let i = 1; i <= 5; i++) { const w = sin(g, -i * 0.17), l = sin(g, -i * 0.17 - 0.14), sd = sin(t * 1.5 * 2, -i * 0.1); p.pos('s' + i, 0.035 * sd, 0.032 + 0.036 * w, 0.03 * sin(g, 0.25 - i * 0.17)); p.rot('s' + i, 9 * sin(g, 0.2 - i * 0.17), 6 * sd, 6 * sd); p.scl('s' + i, 1 + 0.028 * l); p.pos('t' + i, -0.03 * sin(t * 3, -i * 0.1 - 0.1), 0.025 * l, 0); const st = i & 1 ? 0 : 0.5; p.rot(`leg${i}.L`, 42 * sin(g, st), 0, 14 * Math.max(0, sin(g, st + 0.25))); p.rot(`leg${i}.R`, 42 * sin(g, st + 0.5), 0, -14 * Math.max(0, sin(g, st + 0.75))); }
    p.rot('head', -9 + 6 * sin(g, 0.1), look, 7 * sin(t * 3)); p.pos('headT', 0, 0.016 * sin(g, -0.2), 0); lids(p, -58); p.scl('eye.L', 1.1).scl('eye.R', 1.1); p.both('ant', -30 + 20 * sin(g, -0.25), 0, 12 * sin(g, 0.2));
    carry(p, 'crown', 2, 0.05 * Math.max(0, sin(g, -0.5))); p.rot('crown', 9 * sin(g, -0.4), 0, 13 * sin(t * 3, -0.2)); carry(p, 'goblet', 3, 0.02 * Math.max(0, sin(g, -0.65))); p.rot('goblet', 10 * sin(g, -0.55), 0, 13 * sin(t * 3, -0.3)); carry(p, 'hoard', 3, 0.018 * Math.max(0, sin(g, -0.6)));
    spill(p, 'coinA', ((t + 0.95) % 1) * 1.2, 1.1, 2.4); spill(p, 'coinB', ((t + 0.6) % 1) * 1.2, -1.0, 2.4); spill(p, 'coinC', ((t + 0.27) % 1) * 1.2, 0.7, 2.4);
  }, { loop: true, stride: 2.9 }),

  idle: clip(2.6, (p, t, c) => { // basks; one eye opens to check you are looking; a chuckle rolls down to the tail
    const ch = kf(t, [0.46, 0], [0.54, 1], [0.78, 1], [0.88, 0]), pk = kf(t, [0.2, 0], [0.26, 1, 'out'], [0.42, 1], [0.48, 0]);
    for (let i = 1; i <= 5; i++) { const b = sin(t * 2, -i * 0.1), h = ch * Math.sin(c.time * 30 - i * 0.9); p.scl('s' + i, 1 + 0.014 * b); p.pos('t' + i, 0, 0.012 * b + 0.018 * h, 0); p.pos('s' + i, 0.012 * sin(t, -i * 0.12), 0.012, 0).rot('s' + i, 0, 4 * sin(t, -i * 0.12), 0); }
    p.rot('head', -7 - 9 * ch + 2 * ch * Math.sin(c.time * 30), -12 + 18 * sin(t, 0.1), 9 * sin(t, 0.05)); lids(p, 16 - 6 * ch); p.rot('lid.R', -44 * pk, 0, 0); p.both('ant', 7 * sin(t * 2), 0, 9 * sin(t * 2, 0.3)); carry(p, 'crown', 2); p.rot('crown', 0, 0, 9 + 3 * ch * Math.sin(c.time * 30)); carry(p, 'goblet', 3); p.rot('goblet', 0, 0, 7); carry(p, 'hoard', 3); stash(p);
  }, { loop: true }),

  // too much, finally: up like a bladder, then a long rude noise, and a gold-embroidered rug
  die: clip(1.4, (p, t, c) => {
    const REL = 0.4, u = kf(t, [0, 0], [0.12, 0.45, 'out'], [0.2, 0.36], [REL, 1, 'in']), tr = Math.sin(c.time * 85) * u * (t < REL ? 1 : 0), raspb = kf(t, [REL, 0], [0.46, 1], [0.7, 0.6], [0.82, 0]) * Math.sin(c.time * 40);
    for (let i = 1; i <= 5; i++) { const fl = kf(t, [REL + (5 - i) * 0.035, 0], [REL + 0.2 + (5 - i) * 0.05, 0.86, 'out'], [0.88, 1]), pf = u * (1 - fl), H = at(p, 't' + i)[1] / 1.5; p.scl('s' + i, 1 + 0.3 * pf + 0.13 * fl); p.pos('s' + i, 0.05 * raspb * (i - 2.5) * 0.5 + 0.004 * tr, -0.035 * fl, (0.12 - 0.05 * i) * fl); p.rot('s' + i, 0, 9 * raspb, 0); p.pos('t' + i, 0, 0.07 * pf - 1.55 * H * fl + 0.012 * tr + 0.014 * fl * raspb, 0); p.both('leg' + i, 0, 0, 30 * pf + 62 * fl); }
    const f = kf(t, [0.5, 0], [0.76, 1, 'in'], [0.82, 0.94], [0.88, 1]); p.pos('head', 0, 0.03 * u * (1 - f) - 0.235 * f, 0.03 * f); p.scl('head', 1 + 0.12 * u * (1 - f)); p.rot('head', -14 * u * (1 - f) + 3 * f, 6 * raspb, 5 * tr); p.pos('headT', 0, 0.05 * u * (1 - f) - 0.215 * f, 0); p.scl('eye.L', 1 + 0.5 * u * (1 - f)).scl('eye.R', 1 + 0.5 * u * (1 - f)); lids(p, -78 * u * (1 - f) + 62 * f); p.both('ant', -20 * u * (1 - f) + 46 * f, 0, -30 * f);
    carry(p, 'hoard', 3); const s = c.time - REL * c.dur, from = (b: string, n: number) => { const S = at(p, 's' + n), R = at(p, b); return [S[0] + 1.3 * (R[0] - S[0]), S[1] + 1.3 * (R[1] - S[1] + 0.07), S[2] + 1.3 * (R[2] - S[2])]; };
    if (s <= 0) { carry(p, 'crown', 2); carry(p, 'goblet', 3); stash(p); } else {
      const C = from('crown', 2), G = from('goblet', 3), a = toss(s, [0.1, 3.0, 0.62], C[1] - 0.1, 0.25), b = toss(s, [-1.0, 1.9, -0.3], G[1] - 0.09, 0.3); put(p, 'crown', C[0] + a.x, C[1] + a.y, C[2] + a.z, 360 * a.k, 12 * a.k); put(p, 'goblet', G[0] + b.x, G[1] + b.y, G[2] + b.z, 0, 92 * b.k);
      COINS.forEach((n, i) => { const d = toss(s, [[0.95, 2.6, 0.5], [-0.8, 2.9, 0.7], [0.5, 2.4, -0.95]][i], 0.86, 0.4); put(p, n, 0.05 + d.x, 0.89 + d.y, -0.2 + d.z, 720 * d.k); });
    }
  }),
};
