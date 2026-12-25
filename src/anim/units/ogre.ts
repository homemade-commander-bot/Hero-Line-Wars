// Ogre Mauler: rolls more than he walks. Everything starts in the hips, the belly arrives half a beat later.
import { clip, gait, kf, sin, type Clips } from '../lib';
import type { Pose } from '../../view/rig';

// ---- model-space helpers, shared by the tier 2/3 unit clips (weapon arcs are far easier to draw in the world than in elbow angles)
export type V3 = [number, number, number]; type Q4 = [number, number, number, number];
const D = Math.PI / 180;
const mul = (a: Q4, b: Q4): Q4 => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
const inv = (q: Q4): Q4 => [-q[0], -q[1], -q[2], q[3]];
const spin = (q: Q4, v: V3): V3 => { const u = mul(mul(q, [v[0], v[1], v[2], 0]), inv(q)); return [u[0], u[1], u[2]]; };
const euler = (x: number, y: number, z: number): Q4 => { const h = D / 2, a: Q4 = [Math.sin(x * h), 0, 0, Math.cos(x * h)], b: Q4 = [0, Math.sin(y * h), 0, Math.cos(y * h)], c: Q4 = [0, 0, Math.sin(z * h), Math.cos(z * h)]; return mul(mul(b, a), c); };
const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], len = (a: V3) => Math.hypot(a[0], a[1], a[2]) || 1e-6, nrm = (a: V3): V3 => { const l = len(a); return [a[0] / l, a[1] / l, a[2] / l]; }, dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const arc = (a: V3, b: V3): Q4 => { const c: V3 = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], w = 1 + dot(a, b); if (w < 1e-4) return [1, 0, 0, 0]; const l = Math.hypot(c[0], c[1], c[2], w); return [c[0] / l, c[1] / l, c[2] / l, w / l]; };
const setQ = (p: Pose, i: number, q: Q4, w: number) => { const o = i * 4, r = p.q, s = r[o] * q[0] + r[o + 1] * q[1] + r[o + 2] * q[2] + r[o + 3] * q[3] < 0 ? -w : w; let l = 0; for (let k = 0; k < 4; k++) { r[o + k] = r[o + k] * (1 - w) + q[k] * s; l += r[o + k] ** 2; } l = Math.sqrt(l); for (let k = 0; k < 4; k++) r[o + k] /= l; };
/** where a bone is right now in model space (forward kinematics: pose everything above it first; leg/arm ik() is not included) */
export function fk(p: Pose, b: string | number): { q: Q4; t: V3; s: number } {
  const bs = p.m.bones, i = typeof b === 'number' ? b : p.m.bi[b], B = bs[i], l: Q4 = [p.q[i * 4], p.q[i * 4 + 1], p.q[i * 4 + 2], p.q[i * 4 + 3]], o: V3 = [p.t[i * 3], p.t[i * 3 + 1], p.t[i * 3 + 2]];
  if (B.parent < 0) return { q: l, t: [B.pos[0] + o[0], B.pos[1] + o[1], B.pos[2] + o[2]], s: p.s[i] };
  const g = fk(p, B.parent), r = bs[B.parent].pos, d = spin(g.q, [(B.pos[0] - r[0] + o[0]) * g.s, (B.pos[1] - r[1] + o[1]) * g.s, (B.pos[2] - r[2] + o[2]) * g.s]); return { q: mul(g.q, l), t: [g.t[0] + d[0], g.t[1] + d[1], g.t[2] + d[2]], s: g.s * p.s[i] };
}
/** a rest-pose point carried along by a bone */
export const on = (p: Pose, b: string, v: V3): V3 => { const g = fk(p, b), d = spin(g.q, sub(v, p.m.bones[p.m.bi[b]].pos)); return [g.t[0] + d[0] * g.s, g.t[1] + d[1] * g.s, g.t[2] + d[2] * g.s]; };
/** turn a bone to a model-space orientation (degrees, or relative to bone `ref`), whatever the limb above it is doing */
export function aim(p: Pose, b: string, x: number, y: number, z: number, w = 1, ref?: string) { const i = p.m.bi[b], P = p.m.bones[i].parent; let q = euler(x, y, z); if (ref) q = mul(fk(p, ref).q, q); if (P >= 0) q = mul(inv(fk(p, P).q), q); setQ(p, i, q, w); }
/** bend an arm so the wrist lands on a model-space point; `pole` is where the elbow wants to be */
export function reach(p: Pose, sd: 'L' | 'R', T: V3, pole: V3, w = 1) {
  const bi = p.m.bi, bs = p.m.bones, a = bi['armU.' + sd], b = bi['armL.' + sd], c = bi['hand.' + sd], P = fk(p, bs[a].parent).q, A = fk(p, a).t, r1 = sub(bs[b].pos, bs[a].pos), r2 = sub(bs[c].pos, bs[b].pos), l1 = len(r1), l2 = len(r2), d = sub(T, A), L = Math.min(len(d), (l1 + l2) * 0.998), u = nrm(d);
  const ca = Math.max(-1, Math.min(1, (l1 * l1 + L * L - l2 * l2) / (2 * l1 * L))), sa = Math.sqrt(1 - ca * ca), k = dot(pole, u), e = nrm([pole[0] - u[0] * k, pole[1] - u[1] * k, pole[2] - u[2] * k]), f: V3 = [(u[0] * ca + e[0] * sa) * l1, (u[1] * ca + e[1] * sa) * l1, (u[2] * ca + e[2] * sa) * l1], g: V3 = [u[0] * L - f[0], u[1] * L - f[1], u[2] * L - f[2]];
  const q1 = mul(arc(nrm(spin(P, r1)), nrm(f)), P), q2 = mul(arc(nrm(spin(q1, r2)), nrm(g)), q1); setQ(p, a, mul(inv(P), q1), w); setQ(p, b, mul(inv(q1), q2), w);
}
/** pin a bone to a model-space spot and orientation: dropped weapons, tumbling blocks */
export function put(p: Pose, b: string, T: V3, r: V3, w = 1) { const i = p.m.bi[b], B = p.m.bones[i], g = fk(p, B.parent), c = fk(p, i).t, M: V3 = [c[0] + (T[0] - c[0]) * w, c[1] + (T[1] - c[1]) * w, c[2] + (T[2] - c[2]) * w], d = spin(inv(g.q), sub(M, g.t)), o = p.m.bones[B.parent].pos; for (let k = 0; k < 3; k++) p.t[i * 3 + k] = d[k] / g.s - (B.pos[k] - o[k]); aim(p, b, r[0], r[1], r[2], w); }
export const mix3 = (a: V3, b: V3, k: number): V3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
/** keyframed point: path(t, [0,[x,y,z]], [.4,[..],'out'], ...) */
export const path = (t: number, ...k: [number, V3, string?][]): V3 => [0, 1, 2].map(i => kf(t, ...k.map(q => [q[0], q[1][i], q[2]] as [number, number, string?]))) as V3;

// ---- the ogre
const REST: V3 = [-0.77, 2.15, 0.46];                                          // fist by the collarbone, club asleep on the shoulder
const carry = (p: Pose, lift = 0, w = 1) => { const T = on(p, 'chest', REST); T[1] += lift; reach(p, 'R', T, [-0.7, -0.7, 0.25], w); aim(p, 'hand.R', -178 + lift * 60, 12, 0, w, 'chest'); };
const cloth = (p: Pose, t: number, n = 1, a = 1, lean = 0) => { p.rot('flagF', -lean + 3 * a * sin(t * n, 0.1), 0, 2 * a * sin(t * n, 0.3)); p.rot('flagF2', 7 * a * sin(t * n, -0.08) - 3, 0, 4 * a * sin(t * n, 0.2)); p.rot('flagB', 4 + 6 * a * sin(t * n, 0.45), 0, 2 * a * sin(t * n, 0.2)); p.rot('flagB2', 6 + 9 * a * sin(t * n, 0.28), 0, 5 * a * sin(t * n, 0.1)); };
const wobble = (p: Pose, y: number, z: number, x = 0) => { p.pos('belly', 0, y, 0.25 * y); p.rot('belly', x, 0, z); };

export const clips: Clips = {
  walk: clip(1.05, (p, t) => {
    gait(p, t, { stride: 1.95, lift: 0.2, bounce: 0.055, lean: 9, sway: 14, twist: 13, arm: 30, elbow: 26, duty: 0.54, heavy: 1, width: 0.05, crouch: 0.05 });
    wobble(p, 0.045 * sin(t * 2, -0.2), -5 * sin(t, -0.13), 3 * sin(t * 2, -0.1)); p.rot('chest', 2, 0, 0); p.rot('head', -6, 5 * sin(t, 0.1), 0); p.rot('jaw', 4 + 5 * sin(t * 2, -0.1), 0, 0); p.rot('tuft', 14 * sin(t * 2, 0.1), 0, 10 * sin(t, -0.2));
    p.rot('armU.L', 6, 0, 20 - 6 * sin(t)); p.rot('armL.L', 0, -14, 0); p.both('clav', 0, 0, 3 * sin(t * 2, 0.2)); carry(p, 0.02 + 0.03 * sin(t * 2, -0.1));
    cloth(p, t, 2, 1, 8); p.rot('loinF', -10 + 9 * sin(t * 2, 0.1), 0, 5 * sin(t)); p.rot('loinB', 8 + 8 * sin(t * 2, 0.3), 0, 5 * sin(t));
  }, { loop: true, stride: 1.95 }),

  // sideways swat, hips first, the club catching up
  attack: clip(0.95, (p, t) => {
    const b = kf(t, [0, 0], [0.3, 1, 'out'], [0.45, 0, 'in']), h = kf(t, [0.32, 0], [0.46, 1, 'in3'], [0.68, 1], [1, 0]), f = kf(t, [0.42, 0], [0.58, 1, 'out'], [0.76, 0.6], [1, 0]);
    p.ik('foot.R', -0.1 * h, 0.06 * sin(Math.min(1, t * 3) / 2) * b, 0.34 * h - 0.1 * b); p.ik('foot.L', 0.08, 0, -0.16 * h); p.pos('hips', -0.08 * b + 0.04 * h, -0.06 * b - 0.12 * h, 0.2 * h - 0.06 * b);
    p.rot('hips', 5 * h, -24 * b + 24 * h, -4 * b); p.rot('spine', 7 * h - 4 * b, -24 * b + 22 * h + 8 * f, 4 * b); p.rot('chest', 9 * h - 4 * b, -26 * b + 22 * h + 14 * f, 0); p.rot('head', -8, 58 * b - 44 * h - 14 * f, 0); p.rot('jaw', 16 * h, 0, 0); p.rot('tuft', 20 * b - 26 * h, 0, 18 * f);
    wobble(p, 0.03 * b - 0.04 * f, -6 * b + 9 * f, 0); p.rot('armU.L', 20 * b + 34 * h, 0, 26 + 22 * h); p.rot('armL.L', -46 * b - 20, 0, 0);
    const c = on(p, 'chest', REST); reach(p, 'R', path(t, [0, c], [0.3, [-1.42, 1.96, -0.42], 'out'], [0.45, [-0.75, 1.42, 1.0], 'in3'], [0.56, [0.18, 1.5, 1.02], 'out'], [0.72, [0.1, 1.9, 0.8]], [1, c]), [-0.7, -0.5, -0.4]);
    aim(p, 'hand.R', kf(t, [0, -152], [0.3, -28, 'out'], [0.45, 10, 'in3'], [0.56, 4, 'out'], [0.74, -70], [1, -152]), kf(t, [0, 14], [0.3, -128, 'out'], [0.45, 0, 'in3'], [0.57, 84, 'out'], [0.74, 62], [1, 14]), kf(t, [0.3, 0], [0.45, -70, 'in'], [0.6, -70], [1, 0])); cloth(p, t, 1, 2 * (b + h), -14 * b);
  }, { hit: 0.45 }),

  // the telegraphed one: up on his toes, both fists over his head, a held breath, then the ground pays for it
  smash: clip(1.4, (p, t) => {
    const u = kf(t, [0, 0], [0.34, 1, 'out'], [0.53, 1.06], [0.62, 0, 'in3']), s = kf(t, [0.53, 0], [0.62, 1, 'in3'], [0.8, 1], [1, 0]), cr = kf(t, [0, 0], [0.12, 1, 'out'], [0.3, 0]), sh = u * kf(t, [0.34, 0], [0.42, 1], [0.53, 1], [0.56, 0]) * Math.sin(t * 150), k = kf(t, [0.62, 0], [0.66, 1, 'out'], [0.74, 0]);
    p.pos('hips', 0, 0.07 * u - 0.12 * cr - 0.26 * s + 0.05 * k, 0.26 * s - 0.05 * u); p.ik('foot.L', 0.1, 0.05 * u, 0.36 * s + 0.16 * u); p.ik('foot.R', -0.1, 0.05 * u, -0.2 * s - 0.1 * u); p.rot('foot.L', 14 * u, 0, 0); p.rot('foot.R', 22 * u + 24 * s, 0, 0);
    p.rot('hips', -5 * u + 14 * s, 0, 0); p.rot('spine', 10 * cr - 11 * u + 22 * s, 0, sh * 0.6); p.rot('chest', 8 * cr - 16 * u + 24 * s, 0, sh * 0.8); p.rot('head', 18 * u - 44 * s, sh, 0); p.rot('jaw', 10 * u + 28 * s, 0, 0); p.rot('tuft', -20 * u + 40 * s - 20 * k, 0, 0); wobble(p, 0.05 * u - 0.09 * s + 0.12 * k, sh, -8 * u + 6 * s);
    const c = on(p, 'chest', REST), o = on(p, 'chest', [-0.02, 2.84, 0.36]); reach(p, 'R', path(t, [0, c], [0.12, [-0.7, 1.86, 0.7]], [0.34, o, 'out'], [0.53, o], [0.62, [-0.14, 0.98, 1.08], 'in3'], [0.8, [-0.16, 1.02, 1.06]], [1, c]), [-1, -0.2, 0.3]);
    aim(p, 'hand.R', kf(t, [0, -152], [0.12, -130], [0.34, -118, 'out'], [0.53, -140], [0.62, 26, 'in3'], [0.66, 20, 'out'], [0.7, 26], [0.8, 25], [1, -152]), kf(t, [0, 14], [0.3, 0], [0.8, 0], [1, 14]), 0); p.hold('hand.L', 'club', -1.17, 1.02, -0.2, kf(t, [0.12, 0], [0.28, 1], [0.78, 1], [0.92, 0])); p.rot('armU.L', 0, 0, 16); p.rot('armL.L', -20, 0, 0);
    cloth(p, t, 1, 1 + 2 * s, -20 * u + 30 * s); p.rot('loinF', -26 * s, 0, 0); p.rot('loinB', 20 * s, 0, 0);
  }, { hit: 0.62 }),

  // nothing in his head, an itch under the lid
  idle: clip(2.2, (p, t) => {
    const b = sin(t * 2), r = kf(t, [0.24, 0], [0.38, 1], [0.8, 1], [0.94, 0]), sc = r * kf(t, [0.38, 0], [0.42, 1], [0.76, 1], [0.8, 0]) * sin(t * 11);
    p.ik('foot.L', 0.06, 0, 0.06); p.ik('foot.R', -0.06, 0, -0.04); p.pos('hips', -0.05 + 0.03 * sin(t), -0.05 - 0.012 * b, 0); p.rot('hips', 0, 5, 3 + sin(t)); p.rot('spine', 3 + 1.5 * b, 3 * r, -4 - 2 * r); p.rot('chest', 3 - 2.4 * b, 2 * r, -2 - 3 * r); wobble(p, 0.018 * sin(t * 2, 0.08), 1.5 * sc, 2 * b);
    p.rot('head', -6 + 10 * r - 3 * b, 16 * sin(t, 0.1) * (1 - r) + 12 * r, -12 * r + 2 * sc); p.rot('jaw', 6 + 12 * r, 0, 0); p.rot('tuft', 4 * b, 0, 6 * sc); carry(p, 0.015 * b); p.rot('armU.L', 0, 0, 14 + 2 * b); p.rot('armL.L', -20, 0, 0); if (r > 0) reach(p, 'L', [0.8 + 0.02 * sc, 1.12 + 0.07 * sc, 0.62], [1, -0.1, -0.3], r);
    cloth(p, t, 1, 0.5); p.rot('loinF', 2 * sin(t), 0, 0);
  }, { loop: true }),

  // somebody shouts "timber"
  die: clip(1.35, (p, t) => {
    const j = kf(t, [0, 0], [0.1, 1, 'out'], [0.4, 0.5]), f = kf(t, [0.16, 0], [0.4, 0.13, 'io'], [0.7, 1, 'in'], [0.78, 0.955, 'out'], [0.86, 1, 'in']), g = kf(t, [0.68, 0], [0.76, 1, 'out'], [0.9, 0, 'in']), w = kf(t, [0.1, 0], [0.24, 1], [0.6, 1], [0.7, 0]);
    p.pos('root', 0, 0.42 * Math.max(0, f - 0.12) / 0.88, -0.12 * f); p.rot('root', -88 * f, 5 * w * sin(t * 2), 5 * w * sin(t * 2.4)); p.rot('hips', 5 * j, 0, 0); p.rot('spine', -8 * j + 4 * g, 0, 0); p.rot('chest', -8 * j + 5 * g, 0, 0); p.rot('head', -18 * j + 24 * w + 26 * g, 12 * (1 - w) * f, 0); p.rot('jaw', 24 * j + 10, 0, 0);
    p.rot('legU.L', -30 * g - 6 * f, 0, 9 * f); p.rot('legU.R', -48 * g - 4 * f, 0, -12 * f); p.both('legL', 26 * g + 5 * f, 0, 0); wobble(p, 0.05 * g, 7 * w * sin(t * 3), 13 * g - 5 * f); p.rot('armU.L', -50 * w * (1 + 0.5 * sin(t * 4)), 0, 24 + 52 * w + 38 * f); p.rot('armL.L', -20 * w - 24 * g, 0, 0); p.rot('armU.R', -40 * w * (1 + 0.5 * sin(t * 4, 0.5)), 0, -30 - 40 * w - 34 * f); p.rot('armL.R', -30 * w - 20 * g, 0, 0); p.rot('tuft', 30 * g, 0, 0);
    const k = kf(t, [0.08, 0], [0.42, 1, 'in']), bo = kf(t, [0.42, 0], [0.5, 1, 'out'], [0.6, 0, 'in']); if (k < 1) { const q = 1 - k; aim(p, 'hand.R', -150, 14, 0, q); } put(p, 'club', path(k, [0, [-0.8, 2.1, 0.5]], [0.5, [-1.2, 1.7, 0.4]], [1, [-1.55, 0.24, 0.5], 'in']).map((v, i) => v + (i === 1 ? 0.14 * bo : 0)) as V3, [kf(k, [0, -150], [0.6, -60], [1, 2]) - 7 * bo, kf(k, [0, 14], [1, -36]), 30 * k]);
    cloth(p, t, 2, 1 + g, 10 * j);
  }),
};
