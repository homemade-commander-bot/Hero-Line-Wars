// Tarvek's Dragon Mortar: the bellows breathe for it, and it coughs like something that remembers being alive.
import { kf, sin, type Clips } from '../lib';
import type { Pose } from '../../view/rig';
import { size, towerClips } from './t_ballista';

const fire = (p: Pose, t: number, s: number) => { size(p, 'fire', s); p.rot('fire', 0, Math.floor(t * 36) * 67, 0); };
export const clips: Clips = towerClips(2.2, {
  power: 1.2,
  idle: (p, t) => { size(p, 'bellows', 1 + 0.18 * sin(t * 2)); p.rot('jaw', 3 + 3 * sin(t * 2, -0.15), 0, 0); fire(p, t, 0.8 + 0.2 * sin(t * 2, -0.1) + 0.08 * sin(t * 9)); p.rot('barrel', 1.5 * sin(t), 0, 0); },
  attack: (p, t, k) => { p.rot('jaw', kf(t, [0, 0], [0.14, 34, 'out'], [0.5, 22], [1, 3]), 0, 0); p.pos('barrel', 0, -0.2 * k, -0.18 * k); p.rot('barrel', -18 * k, 0, 0); fire(p, t, kf(t, [0, 0.8], [0.16, 2.8, 'out5'], [0.4, 0.5], [1, 0.8])); size(p, 'bellows', 1 - 0.3 * k); },
  spawn: (p, t, f) => { p.rot('barrel', 55 * f, 0, 0); p.rot('jaw', 30 * f, 0, 0); size(p, 'bellows', 1 - 0.5 * f); fire(p, t, t < 0.7 ? 0 : kf(t, [0.7, 0], [0.82, 1.7, 'out'], [1, 0.8])); },
  die: (p, t, k) => { p.rot('barrel', 55 * k, 0, 16 * k); p.pos('barrel', 0, -0.3 * k, 0.25 * k); p.pos('jaw', 0.15 * k, -0.15 * k, 0.1 * k); p.rot('jaw', 50 * k, 30 * k, 0); fire(p, t, Math.max(0, 1.4 - 2.2 * t)); p.pos('bellows', 0.3 * k, -0.1 * k, 0); },
});
