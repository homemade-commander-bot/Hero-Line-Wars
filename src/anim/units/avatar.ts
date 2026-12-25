// Avatar of Ruin: never hurries. Everything is already over, the rest of the world just has not noticed. The sun floats, the ring turns, the cleaver settles it.
import { clip, gait, kf, sin, type Clips } from '../lib';
import type { Pose } from '../../view/rig';
import { fk, on, aim, path, put, reach, type V3 } from './ogre';

const R = Math.PI / 180, TAU = 30, LU = 0.6937, LF = 0.6688;                     // the ring leans back 30 degrees; upper arm and forearm lengths
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], unit = (v: V3): V3 => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], far = (a: V3, b: V3, k: number): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const A0: V3 = [-0.4187, -0.8672, 0.2691], E0: V3 = [0.117, 0.2423, 0.9631], N0 = cross(E0, A0);
/** the forearm IS the cleaver: U points the upper arm, A the blade, E its edge (all in model space, any length) */
const cleave = (p: Pose, U: V3, A: V3, E: V3) => {
  const u = unit(U), a = unit(A), e = unit(far(E, a, -dot(E, a))), n = cross(e, a), m = (i: number, j: number) => e[i] * E0[j] + a[i] * A0[j] + n[i] * N0[j];
  reach(p, 'R', far(far(fk(p, 'armU.R').t, u, LU), a, LF), u); aim(p, 'armL.R', Math.asin(Math.max(-1, Math.min(1, -m(1, 2)))) / R, Math.atan2(m(0, 2), m(2, 2)) / R, Math.atan2(m(1, 0), m(1, 1)) / R);
};
const RAD: V3[] = Array.from({ length: 9 }, (_, i) => { const a = (90 + i * 40) * R; return [Math.cos(a), Math.sin(a) * Math.cos(TAU * R), -Math.sin(a) * Math.sin(TAU * R)]; });
/** the ring of broken weapons: turn (degrees), spread (metres), fold tips the blades out of the plane. Kinds repeat every third slot, so -120 loops */
const wheel = (p: Pose, turn: number, t: number, spread = 0, fold = 0, n = 1) => {
  p.rot('ring', -TAU, 0, 0); p.rot('ring', 0, 0, turn); p.rot('ring', TAU, 0, 0);
  RAD.forEach((r, i) => { const ph = (i % 3) * 0.33, d = spread + 0.045 * sin(t * n, ph) - 0.26 * Math.max(0, -Math.sin((90 + i * 40 + turn) * R)) * Math.max(0, 1 - Math.abs(spread) * 2), c = Math.cos((90 + i * 40) * R), s = Math.sin((90 + i * 40) * R), k = fold + 5 * sin(t * n, ph + 0.2); p.pos('w' + (i + 1), r[0] * d, r[1] * d, r[2] * d); p.rot('w' + (i + 1), k * s, 0, 0); p.rot('w' + (i + 1), 0, -k * c, 0); });
};
/** the black sun: corona wheels turn against each other, flare scales the flames, size the whole thing */
const sun = (p: Pose, t: number, flare = 1, size = 1, off: V3 = [0, 0, 0], n = 1) => { for (const [b, s, ph] of [['cor1', 90, 0], ['cor2', -90, 0.4]] as const) { p.rot(b, -35, 0, 0); p.rot(b, 0, 0, s * t * n); p.rot(b, 35, 0, 0); p.scl(b, (1 + (flare - 1) * (flare > 1 && s < 0 ? 1.5 : 1)) * (1 + 0.07 * sin(t * 4, ph) + 0.04 * sin(t * 7, ph))); } p.pos('head', off[0], off[1], off[2]); p.scl('head', size); };
const claw = (p: Pose, k: number, w = 0) => { p.rot('fing.L', 6 * w, 0, -34 * k); p.rot('tips.L', 0, 0, -48 * k); p.rot('thumb.L', 22 * k, 0, -14 * k); };
const cloth = (p: Pose, t: number, n: number, a: number, lean = 0, kick = 0) => { p.rot('ban1', -lean + 4 * a * sin(t * n), 0, 2.5 * a * sin(t, 0.1)); p.rot('ban2', -6 * kick + 7 * a * sin(t * n, -0.14), 0, 3 * a * sin(t, 0)); p.rot('ban3', -8 * kick + 10 * a * sin(t * n, -0.3), 0, 4 * a * sin(t, -0.12)); p.rot('tail1', 3 - lean * 0.6 + 4 * a * sin(t * n, 0.4), 0, 3 * a * sin(t, 0.3)); p.rot('tail2', 4 * kick + 6 * a * sin(t * n, 0.25), 0, 4 * a * sin(t, 0.18)); p.rot('tail3', 8 * kick + 9 * a * sin(t * n, 0.1), 0, 5 * a * sin(t, 0.06)); };
/** planted, weight on the right leg; every one-shot leaves from here and comes back */
const loom = (p: Pose, b = 0, k = 1) => { p.ik('foot.L', 0.07 * k, 0, 0.14 * k); p.ik('foot.R', -0.07 * k, 0, -0.1 * k); p.pos('hips', -0.03 * k, -0.06 - 0.014 * b, 0); p.rot('hips', 2, 7 * k, -2 * k); p.rot('spine', 4 + b, -5 * k, 2 * k); p.rot('chest', 4 - 2.4 * b, -4 * k, 1); };
const trunk = (p: Pose, x: number, y: number, z = 0) => { p.rot('hips', x * 0.24, y * 0.28, z * 0.3); p.rot('spine', x * 0.34, y * 0.32, z * 0.3); p.rot('chest', x * 0.42, y * 0.4, z * 0.4); };
// resting arms: the cleaver stands on its tip beside him, flat to the front; the hand is open, as if something were about to be put in it
const U0: V3 = [-0.8, -0.58, 0.12], A1: V3 = [-0.12, -0.95, 0.3], EO: V3 = [-1, 0.2, 0.1], HAND: V3 = [1.28, 1.66, 0.36], POLE: V3 = [0.9, -0.2, -0.5];

export const clips: Clips = {
  walk: clip(1.05, (p, t) => {
    gait(p, t, { stride: 2.15, lift: 0.3, bounce: 0.05, lean: 12, sway: 12, twist: 11, arm: 0, elbow: 0, duty: 0.55, heavy: 1, width: 0.07, crouch: 0.08, head: 0 });
    const c = sin(t, 0.21), st = sin(t * 2, -0.12); p.rot('chest', 4 + 2 * st, 0, 0); p.both('clav', 0, 0, 3 * st); p.both('door', 0, 5 + 5 * st, 0); p.both('horn', 0, 0, 2 * sin(t * 2, 0.1));
    sun(p, t, 1.02, 1, [0.03 * sin(t, -0.2), 0.04 * sin(t * 2, -0.25), 0.02 * st]); p.rot('ring', 0, -7 * c, 4 * sin(t, -0.1)); wheel(p, -120 * t, t, 0.02, 0, 2);
    cleave(p, [-0.82, -0.55, -0.02 + 0.3 * c], [-0.42, -0.6 + 0.05 * st, 0.68 + 0.16 * c], [-0.85, 0.3, -0.35]); p.rot('armU.L', 4 + 25 * c, 0, 12 + 3 * st); p.rot('armL.L', -30 + 9 * c, -8, 0); p.rot('hand.L', -8 * sin(t, 0.1), 0, 0); claw(p, 0.3 + 0.12 * c);
    cloth(p, t, 2, 1.3, 11, 0.8); p.rot('ban1', -5 * Math.abs(c), 0, 0);
  }, { loop: true, stride: 2.15 }),

  idle: clip(1.3, (p, t) => {
    const b = sin(t), l = sin(t, -0.16), q = 0.5 - 0.5 * sin(t, 0.3); loom(p, b); p.both('clav', 0, 0, 2.4 * b); p.both('door', 0, 7 + 6 * l, 0); p.both('horn', 0, 0, -2 * l); sun(p, t, 1 + 0.08 * l, 1 + 0.02 * b, [0, 0.03 * l, 0.01 * b]); wheel(p, -120 * t, t);
    const S = fk(p, 'armU.R').t, e = far(S, unit(U0), LU), g: V3 = [-1.38, 0.06, 0.62]; cleave(p, U0, [g[0] - e[0], g[1] - e[1], g[2] - e[2]], EO); reach(p, 'L', on(p, 'chest', [HAND[0], HAND[1] + 0.05 * q, HAND[2] + 0.05]), POLE); aim(p, 'hand.L', -46 - 10 * q, 12, -8); p.rot('hand.L', 0, 34, 0); claw(p, -0.12 + 0.75 * q, sin(t, 0.4)); cloth(p, t, 1, 0.55, 4);
  }, { loop: true }),

  // a reaping stroke, hip high for a giant and neck high for everybody else: the ring winds up with him and lets go with him
  attack: clip(0.85, (p, t) => {
    const tw = (u: number) => kf(u, [0, 0], [0.3, -1, 'out'], [0.44, 0.75, 'in3'], [0.54, 1, 'out'], [0.7, 0.8], [1, 0]), h = kf(t, [0.3, 0], [0.44, 1, 'in3'], [0.64, 1], [1, 0]), w = kf(t, [0, 0], [0.3, 1, 'out'], [0.42, 0, 'in']);
    loom(p, 0, 1); p.ik('foot.R', 0.02 * h, 0.14 * kf(t, [0.28, 0], [0.36, 1], [0.43, 0]), 0.62 * h); p.ik('foot.L', 0.03 * h, 0, -0.16 * h); p.pos('hips', -0.09 * w + 0.05 * h, -0.05 * w - 0.17 * h, 0.3 * h - 0.12 * w); p.rot('hips', 0, 12 * tw(t + 0.04), 0); trunk(p, 24 * h - 7 * w, 44 * tw(t), 7 * w - 6 * h); p.rot('clav.R', 0, 0, -12 * w); p.rot('clav.L', 0, 0, 8 * h);
    cleave(p, path(t, [0, U0], [0.3, [-0.72, 0.28, -0.62], 'out'], [0.38, [-0.85, 0.02, 0.45], 'in'], [0.44, [-0.18, -0.3, 0.95], 'lin'], [0.54, [0.4, -0.38, 0.85], 'out'], [0.7, [0.2, -0.5, 0.8]], [0.86, [-0.6, -0.5, 0.55]], [1, U0]), path(t, [0, A1], [0.13, [-0.6, -0.55, 0.15]], [0.3, [-0.5, 0.62, -0.62], 'out'], [0.38, [-0.97, -0.02, 0.25], 'in'], [0.44, [0.0, -0.44, 0.9], 'lin'], [0.54, [0.88, -0.34, 0.34], 'out'], [0.68, [0.82, -0.5, 0.36]], [0.86, [-0.05, -0.8, 0.62]], [1, A1]), path(t, [0, EO], [0.3, [-0.4, 0.35, 0.85]], [0.38, [0.25, -0.05, 1]], [0.44, [1, -0.25, -0.1], 'lin'], [0.54, [0.3, -0.2, -0.95], 'out'], [0.68, [0.35, 0.1, -0.9]], [0.86, [-0.6, 0.3, 0.3]], [1, EO]));
    reach(p, 'L', path(t, [0, on(p, 'chest', HAND)], [0.3, [0.85, 2.05, 1.12], 'out'], [0.45, on(p, 'chest', [1.45, 2.05, -0.5]), 'in3'], [0.66, on(p, 'chest', [1.42, 2.0, -0.45])], [1, on(p, 'chest', HAND)]), POLE); aim(p, 'hand.L', kf(t, [0, -46], [0.3, -88, 'out'], [0.45, 24, 'in3'], [0.66, 20], [1, -46]), kf(t, [0, 12], [0.3, -14], [0.45, 30], [1, 12]), -8); p.rot('hand.L', 0, 34, 0); claw(p, kf(t, [0, 0.2], [0.3, -0.3], [0.46, 0.7], [1, 0.2]));
    sun(p, t, 1 + 0.35 * h, 1, [-0.05 * tw(t - 0.05), 0.04 * w - 0.03 * h, -0.05 * h]); p.rot('ring', 0, 24 * tw(t - 0.03), 0); wheel(p, kf(t, [0, 0], [0.3, 25, 'out'], [0.56, -200, 'in'], [1, -240, 'out']), t, 0.3 * h, -10 * h); p.both('door', 0, 6 + 10 * h, 0); p.both('horn', 0, 0, -3 * h); cloth(p, t, 2, 1 + h, 16 * h - 6 * w, h);
  }, { hit: 0.44 }),

  // the telegraph: the ring climbs over his head and lies down like a second halo - then cleaver, fist and halo all arrive at once
  slam: clip(1.0, (p, t) => {
    const u = kf(t, [0, 0], [0.32, 1, 'out'], [0.47, 1.05], [0.56, 0, 'in3']), s = kf(t, [0.47, 0], [0.56, 1, 'in3'], [0.74, 1], [1, 0]), cr = kf(t, [0, 0], [0.1, 1, 'out'], [0.24, 0]), kick = kf(t, [0.56, 0], [0.6, 1, 'out'], [0.7, 0]), sh = kf(t, [0.32, 0], [0.4, 1], [0.47, 1], [0.5, 0]) * Math.sin(t * 160);
    loom(p, 0, 1); p.ik('foot.L', 0.08 * s, 0, 0.42 * s); p.ik('foot.R', -0.1 * s, 0, -0.3 * s); p.rot('foot.R', 20 * s, 0, 0); p.pos('hips', 0, -0.14 * cr + 0.07 * u - 0.56 * s + 0.04 * kick, 0.32 * s - 0.1 * u); trunk(p, 14 * cr - 20 * u + 46 * s - 5 * kick, -8 * u, 0); p.rot('chest', sh * 0.5, 0, sh * 0.5); p.both('clav', 0, 0, 22 * u); p.both('door', 0, 6 + 26 * u, 0); p.both('horn', 0, 0, -8 * u + 6 * s);
    cleave(p, path(t, [0, U0], [0.16, [-0.95, 0.1, 0.05]], [0.32, [-0.5, 0.86, -0.08], 'out'], [0.47, [-0.46, 0.88, -0.14]], [0.52, [-0.42, 0.45, 0.8], 'in'], [0.56, [-0.18, -0.38, 0.9], 'lin'], [0.74, [-0.2, -0.36, 0.9]], [0.88, [-0.7, -0.5, 0.5]], [1, U0]), path(t, [0, A1], [0.12, [-0.85, -0.45, 0.2]], [0.22, [-0.8, 0.55, 0]], [0.32, [0.12, 0.95, -0.3], 'out'], [0.47, [0.16, 0.9, -0.42]], [0.52, [0.08, 0.5, 0.86], 'in'], [0.56, [0.12, -0.7, 0.72], 'lin'], [0.6, [0.12, -0.62, 0.78], 'out'], [0.66, [0.12, -0.7, 0.72]], [0.74, [0.12, -0.7, 0.72]], [0.8, [0.02, -0.42, 0.85]], [0.9, [-0.12, -0.7, 0.62]], [1, A1]), path(t, [0, EO], [0.22, [0.1, 0.1, 1]], [0.47, [0, 0.4, 0.9]], [0.52, [0, -0.85, 0.5]], [0.56, [0, -0.7, -0.7], 'lin'], [0.74, [0, -0.7, -0.7]], [0.88, [-0.7, -0.1, -0.2]], [1, EO]));
    reach(p, 'L', path(t, [0, on(p, 'chest', HAND)], [0.32, on(p, 'chest', [1.0, 3.72, 0.0]), 'out'], [0.47, on(p, 'chest', [0.98, 3.76, -0.05])], [0.52, on(p, 'chest', [0.8, 3.3, 0.9]), 'in'], [0.56, [0.66, 0.56, 1.42], 'lin'], [0.74, [0.66, 0.54, 1.42]], [1, on(p, 'chest', HAND)]), [1, -0.1, -0.2]); aim(p, 'hand.L', kf(t, [0, -46], [0.32, -170, 'out'], [0.47, -172], [0.56, -18, 'in3'], [0.74, -18], [1, -46]), kf(t, [0, 12], [0.56, 0], [1, 12]), -8); p.rot('hand.L', 0, 34, 0); claw(p, kf(t, [0, 0.2], [0.32, 0.1], [0.44, 1], [0.74, 1], [1, 0.2]));
    const up = kf(t, [0, 0], [0.34, 1, 'out'], [0.48, 1.06], [0.56, 0, 'in3']), dn = kf(t, [0.47, 0], [0.56, 1, 'in3'], [0.76, 1], [1, 0]), H = fk(p, 'ring').t; put(p, 'ring', [H[0] * (1 - dn), H[1] * (1 - Math.max(up, dn)) + 4.55 * up * (1 - dn) + 0.34 * dn, H[2] * (1 - Math.max(up, dn)) + 0.05 * up + 0.3 * dn], [-60 * Math.max(up, dn) - 6 * up, 0, 0], Math.min(1, up + dn)); wheel(p, kf(t, [0, 0], [0.34, -170, 'in'], [0.47, -330, 'lin'], [0.56, -430, 'lin'], [0.7, -470, 'out'], [1, -480]), t, 0.25 * up + kf(t, [0.47, 0], [0.56, 0.55, 'in'], [0.66, 1.25, 'out'], [0.78, 1.15], [1, 0]), -34 * dn);
    sun(p, t, 1 + 0.3 * u + 0.75 * kick, 1 + 0.12 * u - 0.1 * s, [0, 0.05 * u + 0.05 * s, 0.09 * s], 2); cloth(p, t, 2, 1, 24 * s - 12 * u, 1.4 * s + kick); p.rot('ban1', -14 * s, 0, 0); p.rot('tail1', 22 * s, 0, 0);
  }, { hit: 0.56 }),

  // he has no mouth. The breastplate opens instead
  roar: clip(1.0, (p, t) => {
    const g = kf(t, [0, 0], [0.28, 1, 'out'], [0.4, 0, 'in3']), r = kf(t, [0.31, 0], [0.42, 1, 'back'], [0.76, 1], [1, 0]), sh = r * Math.sin(t * 130), pl = r * (0.5 + 0.5 * sin(t * 9));
    loom(p, 0, 1); p.ik('foot.L', 0.12 * r, 0, 0.16 * r); p.ik('foot.R', -0.12 * r, 0, -0.14 * r); p.pos('hips', 0, -0.2 * g - 0.12 * r, -0.1 * g + 0.12 * r); trunk(p, 34 * g - 17 * r, 10 * g, 0); p.rot('chest', sh * 0.7, sh * 0.4, 0); p.both('clav', 0, 0, -10 * g + 14 * r); p.both('door', 0, 4 - 4 * g + 104 * r + 7 * pl, 0); p.both('horn', 5 * r, 0, 10 * g - 19 * r + sh);
    cleave(p, path(t, [0, U0], [0.28, [-0.45, -0.6, 0.62], 'out'], [0.42, [-0.92, 0.12, -0.35], 'out'], [0.76, [-0.92, 0.1, -0.36]], [1, U0]), path(t, [0, A1], [0.28, [0.55, -0.25, 0.8], 'out'], [0.36, [-0.6, -0.4, 0.7], 'in'], [0.42, [-0.85, 0.42, 0.1], 'lin'], [0.76, [-0.84, 0.46, 0.08]], [1, A1]), path(t, [0, EO], [0.28, [0.2, -0.9, 0.2]], [0.42, [-0.35, -0.85, 0.3]], [0.76, [-0.35, -0.85, 0.3]], [1, EO]));
    reach(p, 'L', path(t, [0, on(p, 'chest', HAND)], [0.28, on(p, 'chest', [0.25, 2.2, 0.86]), 'out'], [0.42, on(p, 'chest', [1.85, 3.0, -0.12]), 'out'], [0.76, on(p, 'chest', [1.85, 3.02, -0.14])], [1, on(p, 'chest', HAND)]), [0.7, -0.6, -0.5]); aim(p, 'hand.L', kf(t, [0, -46], [0.28, -120], [0.42, -125, 'out'], [0.76, -125], [1, -46]), kf(t, [0, 12], [0.28, -50], [0.42, 62, 'out'], [0.76, 62], [1, 12]), -8); p.rot('hand.L', 0, kf(t, [0, 34], [0.42, 80], [0.76, 80], [1, 34]), 0); claw(p, kf(t, [0, 0.2], [0.28, 1], [0.42, -0.45, 'out'], [0.76, -0.4], [1, 0.2]) + 0.05 * sh);
    sun(p, t, 1 - 0.35 * g + 0.34 * r + 0.12 * pl, 1 - 0.22 * g + 0.2 * r, [0, -0.06 * g + 0.3 * r, -0.05 * r], 3); p.rot('ring', -8 * r, 0, 0); wheel(p, kf(t, [0, 0], [0.3, 60, 'in'], [0.42, -40, 'in'], [0.76, -330, 'lin'], [1, -360, 'out']), t, -0.42 * g + 0.8 * r + 0.06 * sh, 18 * r); cloth(p, t, 4, 1 + 1.2 * r, 12 * g - 8 * r, 1.6 * r);
  }, { hit: 0.42 }),

  // the light goes out first. Then the things it held up remember that they have weight
  die: clip(1.15, (p, t) => {
    const j = kf(t, [0, 0], [0.08, 1, 'out'], [0.3, 0]), kn = kf(t, [0.16, 0], [0.42, 1, 'in3'], [0.48, 0.95, 'out'], [0.54, 1]), f = kf(t, [0.5, 0], [0.8, 1, 'in'], [0.86, 0.95, 'out'], [0.92, 1]);
    loom(p, 0, 1 - kn); p.pos('hips', 0.02 * kn, -0.79 * kn, -0.02 * kn); p.ik('foot.L', 0.05 * kn, -0.1 * kn, -0.42 * kn); p.ik('foot.R', -0.05 * kn, -0.1 * kn, -0.72 * kn); p.rot('foot.L', 52 * kn, 0, 0); p.rot('foot.R', 58 * kn, 0, 0); trunk(p, -16 * j + 16 * kn + 34 * f, 10 * j - 12 * f, 6 * f); p.both('clav', 0, 0, 10 * j - 9 * f); p.both('door', 0, 6 + 60 * j + 22 * f, 0); p.both('horn', 10 * f, 0, -10 * j + 13 * f);
    cleave(p, path(t, [0, U0], [0.1, [-0.9, -0.1, -0.3], 'out'], [0.42, [-0.6, -0.6, 0.6]], [0.6, [-0.55, -0.65, 0.62]], [0.86, [-0.45, -0.85, 0.35]], [1, [-0.45, -0.85, 0.35]]), path(t, [0, A1], [0.1, [-0.7, -0.5, 0.2], 'out'], [0.42, [-0.18, -0.72, 0.6], 'in'], [0.6, [-0.2, -0.66, 0.68]], [0.84, [-0.42, -0.36, 0.86], 'in'], [1, [-0.42, -0.36, 0.86]]), path(t, [0, EO], [0.42, [-0.9, 0.3, 0.1]], [0.84, [-0.9, -0.1, -0.4]], [1, [-0.9, -0.1, -0.4]]));
    reach(p, 'L', path(t, [0, on(p, 'chest', HAND)], [0.09, on(p, 'chest', [1.3, 2.9, 0.5]), 'out'], [0.24, on(p, 'chest', [0.5, 2.9, 0.62])], [0.44, on(p, 'chest', [0.62, 2.5, 0.7])], [0.8, [0.98, 0.42, 0.62], 'in'], [1, [0.98, 0.4, 0.62]]), POLE); aim(p, 'hand.L', kf(t, [0, -46], [0.09, -150, 'out'], [0.24, -165], [0.5, -130], [0.8, -60, 'in'], [1, -58]), kf(t, [0, 12], [0.24, -40], [0.8, 10]), -8); p.rot('hand.L', 0, 34, 0); claw(p, kf(t, [0, 0.2], [0.09, -0.4, 'out'], [0.26, 0.5], [0.8, 0.8], [1, 1]));
    const out = kf(t, [0, 1], [0.07, 1.75, 'out'], [0.14, 0.7], [0.18, 1.2], [0.24, 0.5], [0.29, 0.85], [0.36, 0.01, 'in']); sun(p, t, out, kf(t, [0, 1], [0.07, 1.18, 'out'], [0.3, 0.8], [0.36, 0.95, 'out'], [0.45, 0.01, 'in3']), [0, 0.08 * j - 0.12 * kn, 0], 2); p.scl('neck', kf(t, [0.42, 1], [0.62, 0.02, 'in']));
    wheel(p, -90 * kf(t, [0, 0], [0.4, 1, 'out']), t, 0.3 * j, 0); RAD.forEach((_, i) => { const t0 = 0.2 + 0.045 * ((i * 4) % 9), k = kf(t, [t0, 0], [t0 + 0.2, 1, 'in'], [t0 + 0.245, 0.955, 'out'], [t0 + 0.29, 1, 'in']), a = i * 40 + 17; if (k > 0) put(p, 'w' + (i + 1), [(1.35 + 0.45 * ((i * 5) % 3) / 2) * Math.cos(a * R), 0.1 + 0.03 * (i % 3), -0.75 + 1.25 * Math.sin(a * R)], [-60 + 16 * Math.sin(i * 2.4) * (1 - k) * 3, a * 2.3, 0], k); });
    cloth(p, t, 2, 1 + j, 30 * kn + 20 * f, 0); p.rot('ban1', -38 * kn, 0, 0); p.rot('ban2', -30 * kn, 0, 0); p.rot('tail1', 26 * kn, 0, 0); p.rot('tail2', 24 * kn, 0, 0);
  }),

  // first a black dot. Then the ring closes on it, and there is somebody in the middle
  spawn: clip(0.85, (p, t) => {
    const k = kf(t, [0, 0.05], [0.3, 1, 'out3']), kn = 1 - kf(t, [0.26, 0], [0.56, 1, 'io']), o = kf(t, [0.52, 0], [0.63, 1, 'back'], [0.76, 1], [1, 0]), sw = kf(t, [0, 1], [0.52, 0, 'io']);
    loom(p, 0, 1 - kn); p.scl('hips', k); p.pos('hips', 0, -0.8 * kn - 0.05 * o, 0); p.ik('foot.L', 0, -0.08 * kn, -0.3 * kn); p.ik('foot.R', 0, -0.1 * kn, -0.66 * kn); p.rot('foot.L', 40 * kn, 0, 0); p.rot('foot.R', 56 * kn, 0, 0); trunk(p, 52 * kn - 13 * o, -8 * o, 0); p.both('clav', 0, 0, 10 * o - 8 * kn); p.both('door', 0, 6 + 80 * kf(t, [0.2, 1], [0.6, 0.9], [0.68, 0, 'in3']), 0); p.both('horn', 0, 0, 16 * kn - 12 * o);
    cleave(p, path(t, [0, [-0.4, -0.8, 0.5]], [0.3, [-0.4, -0.8, 0.5]], [0.62, [-0.92, -0.1, -0.2], 'back'], [0.76, [-0.92, -0.12, -0.2]], [1, U0]), path(t, [0, [0.6, 0.0, 0.8]], [0.32, [0.6, -0.02, 0.8]], [0.5, [-0.4, -0.2, 0.85], 'in'], [0.62, [-0.85, 0.2, 0.15], 'out'], [0.76, [-0.82, 0.15, 0.2]], [1, A1]), path(t, [0, [0, -0.9, -0.4]], [0.62, [-0.3, -0.9, 0.3]], [1, EO]));
    reach(p, 'L', path(t, [0, on(p, 'chest', [0.3, 2.0, 0.8])], [0.36, on(p, 'chest', [0.3, 2.0, 0.8])], [0.62, on(p, 'chest', [1.7, 2.5, 0.0]), 'back'], [0.76, on(p, 'chest', [1.7, 2.45, 0.02])], [1, on(p, 'chest', HAND)]), POLE); aim(p, 'hand.L', kf(t, [0, -80], [0.36, -80], [0.62, -100, 'out'], [1, -46]), kf(t, [0, -40], [0.36, -40], [0.62, 55, 'out'], [1, 12]), -8); p.rot('hand.L', 0, 34, 0); claw(p, kf(t, [0, 1], [0.4, 1], [0.6, -0.4, 'out'], [1, 0.2]));
    sun(p, t, kf(t, [0, 0.1], [0.2, 2.1, 'out'], [0.42, 1.1], [0.62, 1.6, 'out'], [1, 1]), kf(t, [0, 1.5], [0.3, 1.12], [1, 1]), [0, 0.06 * o, 0], 2); wheel(p, kf(t, [0, 0], [0.6, -400, 'out'], [1, -480, 'out']), t, 1.9 * sw, 30 * sw); cloth(p, t, 2, 1 + o, 30 * kn, 1.4 * o);
  }),
};
