// Tarvek's Splinter Drum: the hedgehog never quite stops turning.
import { kf, sin, type Clips } from '../lib';
import { size, towerClips } from './t_ballista';

export const clips: Clips = towerClips(3, {
  power: 0.7,
  idle: (p, t) => { p.rot('drum', 0, 0, 80 * t + 4 * sin(t * 9)); p.rot('crank', 360 * t * 2, 0, 0); },        // 9 stakes a ring: 80 deg is two places, so it loops
  attack: (p, t) => { p.rot('drum', 0, 0, 160 * kf(t, [0.05, 0], [0.8, 1, 'out3'])); p.rot('crank', 720 * kf(t, [0, 0], [1, 1, 'out']), 0, 0); size(p, 'drum', 1 - 0.16 * kf(t, [0.1, 0], [0.2, 1, 'out'], [0.6, -0.2], [1, 0])); },
  spawn: (p, t, f) => { size(p, 'drum', 1 - 0.75 * f); p.rot('drum', 0, 0, -540 * f); p.rot('crank', 720 * t, 0, 0); },
  die: (p, _t, k) => { p.pos('drum', -0.15 * k, -0.15 * k, 0.55 * k); p.rot('drum', 30 * k, 15 * k, 130 * k); p.pos('crank', 0.3 * k, -0.6 * k, 0); p.rot('crank', 200 * k, 0, 40 * k); },
});
