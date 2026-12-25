// Morrigan's snapper: a hungry flower with a neck. Loose and stupid until something is close enough to eat.
import { clip, kf, sin, type Clips } from '../lib';
import type { Pose } from '../../view/rig';

const jaws = (p: Pose, o: number) => { p.rot('jawU', -o * 1.15, 0, 0); p.both('jaw', o * 0.52, o * 0.85, 0); };          // three lobes: 0 = bind (gaping), about -34 = shut
const ruff = (p: Pose, t: number, a: number, flare = 0) => { p.both('ruffA', -flare, 0, 5 * a * sin(t)); p.both('ruffB', -flare * 0.8, 0, 6 * a * sin(t, 0.2)); p.rot('ruffC', flare + 4 * a * sin(t, 0.4), 0, 0); p.rot('leaf.L', 0, 0, 6 * a * sin(t, 0.1)); p.rot('leaf.R', 0, 0, 6 * a * sin(t, 0.35)); };
const stem = (p: Pose, x: number[], z: number[]) => ['stem1', 'stem2', 'stem3', 'neck'].forEach((b, i) => p.rot(b, x[i], 0, z[i]));
const wet = (p: Pose, t: number, a = 1) => { p.rot('drool.L', 9 * a * sin(t, 0.1), 0, 8 * a * sin(t)); p.rot('drool.R', 9 * a * sin(t, 0.3), 0, 8 * a * sin(t, 0.15)); p.rot('tongue', 5 * a * sin(t, 0.2), 9 * a * sin(t), 0); p.rot('tongue2', 12 * a * sin(t, 0.05), 14 * a * sin(t, -0.12), 0); };

export const clips: Clips = {
  idle: clip(2.2, (p, t) => { // sways after smells that are not there; one test snap
    const s = sin(t), ch = kf(t, [0.6, 0], [0.66, 1, 'out'], [0.7, -1.4, 'in3'], [0.76, 0.3], [0.84, 0]); stem(p, [2 * sin(t, 0.2), 3 * sin(t, 0.1), -3 * sin(t), 4 * sin(t, -0.1) - 5 * ch], [5 * s, 5 * sin(t, -0.07), -4 * sin(t, -0.14), -7 * sin(t, -0.2)]);
    p.rot('head', 4 * sin(t * 2, 0.1), 16 * sin(t, 0.15), 8 * sin(t, -0.1)); jaws(p, 4 * sin(t * 2) - 4 + 20 * ch); ruff(p, t, 1, 8 * ch); wet(p, t * 2); const d = kf(t, [0, 1], [0.5, 1.35], [0.58, 0.8], [1, 1]); p.scl('drool.L', d); p.scl('drool.R', 2.1 - d);
  }, { loop: true }),
  // Chomp: the whole stem winds up like a spring and arrives teeth first
  attack: clip(0.95, (p, t) => {
    const w = kf(t, [0, 0], [0.28, 1, 'out'], [0.39, 0, 'in3']), h = kf(t, [0.28, 0], [0.4, 1, 'in3'], [0.46, 1.06, 'out'], [0.66, 0.94], [1, 0]), sh = h * kf(t, [0.42, 0], [0.48, 1], [0.7, 0]) * Math.sin(t * 80);
    stem(p, [-16 * w + 30 * h, -20 * w + 34 * h, -22 * w + 26 * h, -8 * w + 10 * h], [0, sh * 3, sh * 4, sh * 5]); p.rot('head', 40 * w - 62 * h, sh * 9, sh * 14); p.pos('stem1', 0, -0.05 * w, 0); jaws(p, kf(t, [0, 0], [0.28, 22, 'out'], [0.36, 28], [0.405, -34, 'in3'], [0.62, -30], [0.78, 6], [1, 0])); ruff(p, t * 2, 1, 26 * w - 22 * h); wet(p, t * 2, 1 - h); p.scl('drool.L', 1 - 0.9 * Math.min(1, h)).scl('drool.R', 1 - 0.9 * Math.min(1, h)); p.pos('tongue', 0, 0, -0.2 * h);
  }, { hit: 0.4 }),
  // Erupts shut like a fist, then opens
  spawn: clip(0.9, (p, t) => {
    const r = kf(t, [0, 0], [0.42, 1.14, 'out3'], [0.58, 0.95], [0.7, 1]), o = kf(t, [0.4, 0], [0.6, 1.3, 'back'], [0.75, 1]), k = 1 - Math.min(1, r); p.pos('stem1', 0, -2.5 * (1 - r), 0); stem(p, [-6 * k, 22 * k - 8 * (o - 1), 20 * k, 14 * k], [0, 14 * sin(t * 2) * (1 - t), -10 * sin(t * 2, 0.1) * (1 - t), 0]); p.rot('head', -60 * k, 200 * k, 0);
    jaws(p, -34 * (1 - o)); ruff(p, t, 1, -46 * (1 - o)); p.both('leaf', -70 * (1 - o), 0, 0); wet(p, t * 2, o); p.scl('drool.L', Math.max(0.02, Math.min(1, o))).scl('drool.R', Math.max(0.02, Math.min(1, o)));
  }),
  // Wilts from the top: head too heavy, stem folds, petals let go
  die: clip(1.2, (p, t) => {
    const g = kf(t, [0, 0], [0.14, 1, 'out'], [0.3, 0]), a = kf(t, [0.14, 0], [0.62, 1, 'in'], [0.68, 0.93], [0.76, 1]), b = kf(t, [0.24, 0], [0.78, 1, 'io']); stem(p, [-10 * g + 8 * a, -10 * g + 46 * a, -8 * g + 58 * a, 34 * b], [4 * a, 10 * a, 12 * a, 14 * b]); p.rot('head', -30 * g + 24 * b, 10 * b, 22 * b); jaws(p, 18 * g + 10 * b); ruff(p, t, 1, 20 * g - 50 * b); p.both('leaf', 34 * b, 0, 0); wet(p, t * 2, 1 - b);
    p.rot('tongue', 30 * b, 0, 0); p.rot('tongue2', 40 * b, 0, 0); p.scl('drool.L', Math.max(0.02, 1 - b)).scl('drool.R', Math.max(0.02, 1 - b)); p.pos('stem1', 0, -0.12 * b, 0); p.scl('neck', 1 - 0.14 * b);
  }),
};
