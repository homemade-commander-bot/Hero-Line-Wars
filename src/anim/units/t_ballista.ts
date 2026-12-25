// Tarvek's Ballista. Also home of the motions every one of his towers shares: kick, unfold, collapse, pennant.
import { clip, kf, sin, type Clips } from '../lib';
import type { Pose } from '../../view/rig';

export const size = (p: Pose, b: string, s: number) => { p.s[p.m.bi[b]] = Math.max(0.001, s); };
export const flag = (p: Pose, t: number, a = 1) => { p.rot('flag2', 0, 16 * a * sin(t, 0), 0); p.rot('flag', 0, 6 * a * sin(t, 0.25), 0); };
/** 0 at rest, 1 at full recoil; the blow leaves at t = HIT */
export const HIT = 0.15;
export const kick = (p: Pose, t: number, power = 1) => {
  const k = kf(t, [0.08, 0], [0.22, 1, 'out5'], [0.45, 0.55], [0.72, -0.14, 'io'], [1, 0]), a = kf(t, [0, 0], [HIT * 0.8, 1, 'out'], [0.22, 0, 'in']);
  p.pos('body', 0, -0.06 * k * power + 0.025 * a, (-0.22 * k + 0.05 * a) * power); p.rot('body', (-9 * k + 3 * a) * power, 0, 0); p.rot('flag', -18 * k, 0, 0); p.rot('flag2', 0, 24 * k * sin(t * 2), 0);
  return k;
};
/** footing swells out of the ground, the machine screws itself up after it */
export const rise = (p: Pose, t: number, top = 0.4) => {
  size(p, 'base', kf(t, [0, 0.15], [0.3, 1, 'back']));
  const u = kf(t, [0.14, 0], [0.7, 1, 'back']); size(p, 'body', kf(t, [0.14, 0.05], [0.55, 1, 'out'])); p.pos('body', 0, -top * (1 - u), 0); p.rot('body', 0, -140 * (1 - kf(t, [0.1, 0], [0.75, 1, 'out3'])), 0);
  size(p, 'flag', kf(t, [0.6, 0.05], [0.92, 1, 'back'])); p.rot('flag2', 0, 30 * (1 - t) * sin(t * 3), 0);
  return kf(t, [0.45, 1], [0.95, 0, 'back']);                                  // how folded the moving parts still are
};
/** the body drops through its own frame; returns 0..1 for loose parts */
export const fall = (p: Pose, t: number, drop = 0.5, lean = 1) => {
  const k = kf(t, [0, 0], [0.7, 1, 'in'], [0.83, 0.92, 'out'], [1, 1, 'in']), j = kf(t, [0, 0], [0.12, 1, 'out'], [0.3, 0]);
  p.pos('body', 0.08 * k, 0.07 * j - drop * k, -0.06 * k); p.rot('body', (14 * k - 5 * j) * lean, 12 * k, 22 * k * lean); size(p, 'body', 1 - 0.12 * k); size(p, 'base', 1 - 0.05 * k);
  p.rot('flag', 20 * k, 0, -55 * k);
  return k;
};
export const towerClips = (idle: number, o: { idle: (p: Pose, t: number) => void; attack: (p: Pose, t: number, k: number) => void; spawn: (p: Pose, t: number, folded: number) => void; die: (p: Pose, t: number, k: number) => void; power?: number; top?: number; drop?: number }): Clips => ({
  idle: clip(idle, (p, t) => { flag(p, t * 2); o.idle(p, t); }, { loop: true }),
  attack: clip(0.36, (p, t) => { const k = kick(p, t, o.power ?? 1); o.attack(p, t, k); }, { hit: HIT }),
  spawn: clip(0.8, (p, t) => { o.spawn(p, t, rise(p, t, o.top)); }),
  die: clip(0.6, (p, t) => { o.die(p, t, fall(p, t, o.drop)); }),
});

/** the crossbow's moving parts: rel 0 = drawn, 1 = loosed */
export const bow = (p: Pose, rel: number, bolt: number, crank: number) => {
  p.rot('limbL', 0, -16 * rel, 0); p.rot('limbR', 0, 16 * rel, 0); p.rot('strL', 0, 48 * rel, 0); p.rot('strR', 0, -48 * rel, 0);
  p.pos('bolt', 0, 0, bolt); p.rot('winch', crank, 0, 0);
};
export const loose = (p: Pose, t: number) => {
  const rel = kf(t, [0.1, 0], [HIT + 0.04, 1.1, 'out'], [0.3, 0.92], [0.55, 1], [1, 0, 'io']);
  bow(p, rel, kf(t, [0.1, 0], [0.34, 3.2, 'in']), -360 * kf(t, [0.5, 0], [1, 1]));
  size(p, 'bolt', t < 0.34 ? 1 : t < 0.75 ? 0 : kf(t, [0.75, 0.2], [0.95, 1, 'back']));
};

export const clips: Clips = towerClips(2.4, {
  // the winch ticks the string a hair tighter, then lets it back
  idle: (p, t) => { bow(p, 0.05 * Math.max(0, sin(t * 2)), 0.02 * sin(t * 2, 0.5), 360 * t); p.rot('body', 0.8 * sin(t), 3 * sin(t, 0.2), 0); },
  attack: (p, t) => loose(p, t),
  spawn: (p, _t, f) => { bow(p, f, 0, 720 * f); p.rot('limbL', 0, -55 * f, 0); p.rot('limbR', 0, 55 * f, 0); },
  die: (p, t, k) => { bow(p, kf(t, [0, 0], [0.15, 1]), 0.3 * k, 200 * k); p.rot('limbL', 0, 0, -38 * k); p.rot('limbR', 0, 20 * k, 48 * k); p.pos('limbL', 0.25 * k, -0.3 * k, 0); p.pos('limbR', -0.2 * k, -0.5 * k, 0.2 * k); p.pos('bolt', 0.3 * k, -0.8 * k, 0.4 * k); p.rot('bolt', 30 * k, 25 * k, 0); p.pos('winch', 0, -0.3 * k, -0.2 * k); },
});
