// Necrothurge: the fat abbot barely stirs; everything around him does the work. Six arms scuttle, a giant's hand fusses with his canopy.
import { clip, kf, sin, wob, type Clips } from '../lib';
import type { Pose } from '../../view/rig';

const ARMS = [['A', 44], ['B', 88], ['C', 138]] as const, FING = [-64, -32, 0, 32, 64];
/** one dead arm: hand offset from its rest spot, wrist droop in degrees; elbows ride high and wide like a spider's knees */
const arm = (p: Pose, k: string, s: string, x: number, y: number, z: number, droop = 0, w = 1) => {
  const g = s === 'L' ? 1 : -1, a = (k === 'A' ? 44 : k === 'B' ? 88 : 138) * g; p.ik(`foot${k}.${s}`, x * g, y, z, w, 1.3 * g, 1.7, k === 'A' ? -0.4 : k === 'B' ? -1 : -1.7);
  if (droop) p.rot(`foot${k}.${s}`, 0, a, 0).rot(`foot${k}.${s}`, droop, 0, 0).rot(`foot${k}.${s}`, 0, -a, 0);
};
const stand = (p: Pose, spread = 0) => { for (const [k] of ARMS) for (const s of ['L', 'R']) arm(p, k, s, spread, 0, k === 'A' ? spread * 0.7 : k === 'C' ? -spread * 0.7 : 0); };
/** lift (or curl, negative) one finger of the canopy hand */
const finger = (p: Pose, i: number, d: number) => p.rot('gf' + (i + 1), 0, FING[i], 0).rot('gf' + (i + 1), -d, 0, 0).rot('gf' + (i + 1), 0, -FING[i], 0);
const canopy = (p: Pose, t: number, a = 2.5, open = 0) => { for (let i = 0; i < 5; i++) finger(p, i, open + a * sin(t, -i * 0.13)); };
/** everything soft and dangling, driven by the lurch of the palanquin */
const soft = (p: Pose, t: number, a: number) => {
  p.pos('belly', 0.012 * a * sin(t, 0.3), 0.022 * a * sin(t * 2, 0.15), 0); p.scl('belly', 1 + 0.012 * a * sin(t * 2, 0.35)); p.rot('drape', 7 * a * sin(t * 2, 0.2) + 3, 0, 5 * a * sin(t, 0.2)); p.rot('drape2', 9 * a * sin(t * 2, 0.05) + 4, 0, 6 * a * sin(t, 0.08));
  p.rot('cens.L', 13 * a * sin(t * 2, 0.1), 0, 11 * a * sin(t, 0.12)); p.rot('cens.R', 13 * a * sin(t * 2, 0.02), 0, 11 * a * sin(t, 0.2));
};
const flame = (p: Pose, time: number, size = 1) => { p.scl('flame', size * (1 + 0.07 * Math.sin(time * 21) + 0.05 * Math.sin(time * 33))); p.rot('flame2', 14 * Math.sin(time * 13), 0, 16 * Math.sin(time * 17 + 1)); };
const jaw = (p: Pose, a: number) => p.rot('jaw', a, 0, 0);

export const clips: Clips = {
  walk: clip(0.9, (p, t, c) => { // two tripods, hands slapping down one after the other
    const lift = 0.3, stride = 1.7, duty = 0.56, half = stride * duty / 2;
    for (const [k] of ARMS) for (const s of ['L', 'R']) {
      const u = (t + ((k === 'B') === (s === 'L') ? 0.5 : 0) + (k === 'A' ? 0.05 : k === 'C' ? -0.06 : 0) + 1) % 1; let z: number, y = 0, d = 0;
      if (u < duty) { z = half - 2 * half * (u / duty); d = u > duty * 0.75 ? (u / duty - 0.75) * 90 : 0; y = d * 0.0016; } else { const v = (u - duty) / (1 - duty), e = v * v * (3 - 2 * v); z = -half + 2 * half * e; y = Math.sin(v * Math.PI) ** 0.75 * lift; d = 58 * Math.sin(Math.min(1, v * 1.25) * Math.PI); }
      arm(p, k, s, 0.06 * (y / lift), y, z * (k === 'B' ? 1 : 0.92), d);
    }
    const b = Math.abs(sin(t, 0.02)); p.pos('throne', 0.035 * sin(t, 0.05), 0.07 * b - 0.05, 0.03 * sin(t * 2)); p.rot('throne', 3 + 2.5 * sin(t * 2, 0.1), 0, 4.5 * sin(t, 0.05));
    p.rot('spine', -2 * sin(t * 2, 0.05), 0, -3 * sin(t, 0)); p.rot('chest', 3 - 2 * sin(t * 2), 0, -3.5 * sin(t, -0.04)); p.rot('head', 5 * sin(t * 2, -0.1) - 4, 4 * sin(t), 4 * sin(t, -0.1));
    p.rot('armU.R', -8 + 3 * sin(t * 2), 0, -4); p.rot('staff', 4 + 3 * sin(t * 2, 0.4), 0, 5 * sin(t, -0.05)); p.rot('armU.L', 4 * sin(t * 2, 0.2), 0, 5 + 3 * sin(t)); soft(p, t, 1); canopy(p, t * 2, 3.4); flame(p, c.time);
  }, { loop: true, stride: 1.7 }),

  // Soul bolt: winds the staff back over his shoulder, then the whole palanquin rocks into the throw
  attack: clip(1.0, (p, t, c) => {
    const w = kf(t, [0, 0], [0.36, 1, 'out'], [0.48, 0, 'in3']), h = kf(t, [0.38, 0], [0.5, 1, 'in3'], [0.58, 1.1, 'out'], [0.72, 0.9], [1, 0]); stand(p, 0.05 * h);
    p.pos('throne', 0, 0.05 * w - 0.1 * h, -0.16 * w + 0.24 * h); p.rot('throne', -9 * w + 9 * h, -5 * w + 3 * h, 0); p.rot('spine', -5 * w + 6 * h, -9 * w + 6 * h, 0); p.rot('chest', -7 * w + 8 * h, -12 * w + 9 * h, 0); p.rot('head', 8 * w - 14 * h, 22 * w - 14 * h, 6 * w); jaw(p, 8 * w + 26 * h);
    p.rot('armU.R', -40 * w - 58 * h, 0, -34 * w - 4 * h); p.rot('armL.R', -34 * w + 22 * h, 0, 0); p.rot('staff', 34 * w + 74 * h, 0, 26 * w - 4 * h); p.rot('armU.L', 18 * w - 34 * h, -14 * h, 14 * w); p.rot('armL.L', -20 * w - 6 * h, 0, 0);
    p.scl('book', 1).pos('book', 0, 0.03 * h, 0); canopy(p, t, 1.5, 7 * w - 9 * h); soft(p, t, 0.5 * (w + h)); p.rot('drape', -8 * w + 16 * h, 0, 0); flame(p, c.time, kf(t, [0, 1], [0.4, 1.75, 'in'], [0.5, 1.9], [0.56, 0.35, 'out'], [1, 1]));
  }, { hit: 0.5 }),

  // Raise: sinks on bent elbows, scoops low, then the arms heave the chapel skyward and the dead come with it
  raise: clip(1.4, (p, t, c) => {
    const dn = kf(t, [0, 0], [0.3, 1, 'io'], [0.42, 0.7], [0.54, 0, 'in3']), up = kf(t, [0.4, 0], [0.55, 1, 'back'], [0.82, 1], [1, 0]), sh = up * Math.sin(c.time * 62) * 0.8; stand(p, 0.1 * dn - 0.12 * up);
    p.pos('throne', 0, -0.2 * dn + 0.3 * up, 0); p.rot('throne', 7 * dn - 3 * up + sh * 0.4, 0, sh * 0.5); p.rot('spine', 12 * dn - 3 * up, 0, 0); p.rot('chest', 14 * dn - 7 * up, 0, sh); p.rot('neck', 6 * dn - 10 * up, 0, 0); p.rot('head', 8 * dn - 18 * up + sh, 0, sh); jaw(p, 34 * up);
    p.both('armU', 20 * dn - 66 * up, 0, 14 * dn + 46 * up); p.both('armL', 8 * dn - 12 * up, 0, 0); p.rot('staff', -26 * dn + 96 * up, 0, 34 * up); p.pos('book', 0, 0.26 * up, 0.1 * up); p.rot('book', -10 * up, 0, sh * 2); p.scl('book', 1 + 0.1 * up);
    canopy(p, t * 3, 2 * up, -13 * dn + 21 * up); soft(p, t * 1.5, up); p.both('cens', 30 * up, 0, 34 * up); p.rot('drape', 10 * dn - 5 * up, 0, 0); p.rot('drape2', 24 * up, 0, 0); flame(p, c.time, 1 - 0.45 * dn + 0.95 * up);
  }, { hit: 0.55 }),

  // Reads a line, licks his teeth, looks up; the great hand drums its fingers on the canopy
  idle: clip(2.2, (p, t, c) => {
    stand(p); const br = sin(t); p.pos('throne', 0.012 * sin(t), 0.014 * br, 0); p.rot('throne', 0, 0, 1.2 * sin(t, 0.1)); p.pos('belly', 0, 0.012 * sin(t, -0.06), 0); p.scl('belly', 1 + 0.018 * sin(t, -0.08)); p.rot('spine', 1.5 * br, 0, 0); p.rot('chest', -2 * br, 0, 0);
    const rd = kf(t, [0, 1], [0.55, 1], [0.66, 0], [0.86, 0], [1, 1]); p.rot('neck', 7 * rd, 0, 0); p.rot('head', 9 * rd - 5 * (1 - rd), kf(t, [0, -9], [0.27, 9, 'lin'], [0.31, -9], [0.55, 9, 'lin'], [0.7, 16], [0.84, -14], [1, -9]), 5 * (1 - rd)); jaw(p, 5 + 5 * Math.abs(sin(t * 3)) * rd);
    p.rot('armU.R', -4 + 2 * br, 0, -3); p.rot('staff', 2, 0, 2.5 * sin(t, 0.2)); p.rot('armU.L', -6, -16, 3 * br); p.rot('armL.L', -8 - 5 * sin(t * 2), 0, 0); p.rot('hand.L', 12 * sin(t * 2, 0.2), 0, 0);
    for (let i = 0; i < 5; i++) finger(p, i, 1.5 * sin(t, i * 0.1) + 9 * kf(t, [0.56 + i * 0.045, 0], [0.6 + i * 0.045, 1], [0.64 + i * 0.045, 0]));
    const tap = kf(t, [0.1, 0], [0.17, 1], [0.24, 0], [0.29, 0.6], [0.34, 0]); arm(p, 'A', 'L', 0, 0.09 * tap, 0.05 * tap, -20 * tap); const sc = kf(t, [0.6, 0], [0.7, 1], [0.8, 1], [0.9, 0]); arm(p, 'B', 'R', 0.05 * sc, 0.16 * sc, 0.1 * sc * sin(t * 8), 40 * sc);
    soft(p, t, 0.35); flame(p, c.time * (Math.PI * 2 / 2.2) / 3);
  }, { loop: true }),

  // The arms lose interest. The chapel drops, the flame gutters, and the great hand slowly closes over its abbot
  die: clip(1.45, (p, t, c) => {
    const lose = kf(t, [0, 0], [0.12, 1, 'out']), f = kf(t, [0.1, 0], [0.34, 1, 'in3'], [0.41, 0.9, 'out'], [0.48, 1, 'in']), sl = kf(t, [0.34, 0], [0.62, 1, 'out']), cl = kf(t, [0.4, 0], [0.84, 1, 'io']);
    ARMS.forEach(([k], i) => ['L', 'R'].forEach((s, j) => { const d = kf(t, [0.04 + 0.03 * ((i + j) % 3), 0], [0.4, 1, 'in']); arm(p, k, s, 0.34 * d, 0.05 * Math.sin(Math.min(1, d) * Math.PI), (k === 'A' ? 0.3 : k === 'C' ? -0.26 : 0.1 * (j ? 1 : -1)) * d, -14 * d, 1); }));
    p.pos('throne', 0, 0.05 * lose * (1 - f) - 0.5 * f, 0.02 * sl); p.rot('throne', -6 * lose * (1 - f) + 6 * f, 5 * sl, 4 * lose - 11 * sl); p.rot('spine', -8 * lose + 20 * f + 8 * sl, 0, 0); p.rot('chest', -12 * lose + 28 * f, 0, -8 * sl); p.rot('neck', 20 * f, 0, 0); p.rot('head', -24 * lose + 44 * f, 18 * sl, -16 * sl); jaw(p, 30 * lose - 8 * sl);
    p.both('armU', -70 * lose + 82 * f, 0, 40 * lose - 22 * f); p.both('armL', -20 * lose + 34 * f, 0, 0); p.rot('staff', 40 * lose - 20 * f, 0, -10 * lose + 74 * sl); p.pos('staff', -0.1 * sl, -0.12 * sl, 0); p.pos('belly', 0, -0.05 * kf(t, [0.34, 0], [0.42, 1, 'out'], [0.56, 0]), 0);
    for (let i = 0; i < 5; i++) finger(p, i, 12 * lose - 12 * f - (30 + 7 * Math.abs(i - 2)) * cl); p.rot('canopy', 46 * cl - 6 * lose, 0, 0); p.pos('canopy', 0, -0.12 * cl, 0.1 * cl); p.both('cens', -30 * f, 0, 20 * sl); p.rot('drape', -20 * f, 0, 0); p.rot('drape2', 50 * f, 0, 0);
    const o = kf(t, [0, 1], [0.12, 1.5], [0.4, 0.5], [0.56, 0.02, 'in']); flame(p, c.time, o);
  }),
};
