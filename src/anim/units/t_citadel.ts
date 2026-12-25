// Tarvek's Citadel: everything turns, everything fires, nothing was asked nicely.
import { kf, sin, type Clips } from '../lib';
import type { Pose } from '../../view/rig';
import { bow, loose, size, towerClips } from './t_ballista';

const works = (p: Pose, gem: number, ball: number, spin: number, fire: number, t: number) => { p.rot('gem', 0, gem, 0); p.rot('halo', 0, -gem, 0); p.rot('spin', 0, spin, 0); size(p, 'ball', ball); size(p, 'fire', fire); p.rot('fire', 0, 0, 12 * sin(t * 9)); };
export const clips: Clips = towerClips(4, {
  power: 0.3, top: 0.5, drop: 0.9,
  idle: (p, t) => { works(p, 360 * t, 1 + 0.07 * sin(t * 8), 720 * t, 0.8 + 0.2 * sin(t * 6), t); p.pos('gem', 0, 0.05 * sin(t * 3), 0); p.rot('turret', 0, 7 * sin(t), 0); bow(p, 0.04 * Math.max(0, sin(t * 4)), 0, 720 * t); },
  attack: (p, t, k) => { const f = kf(t, [0, 0], [0.15, 1, 'out5'], [0.6, 0, 'out']); works(p, 360 * kf(t, [0, 0], [1, 1, 'out']), 1 + 0.8 * f, 720 * kf(t, [0, 0], [1, 1, 'out']), 0.8 + 1.8 * f, t); size(p, 'gem', 1 + 0.4 * f); loose(p, t); p.pos('turret', 0, 0, -0.16 * k); },
  spawn: (p, t, f) => { works(p, 360 * f, 1 - 0.9 * f, 720 * f, t > 0.75 ? 1 : 0, t); p.pos('turret', 0, -0.7 * f, 0); p.rot('turret', 0, 270 * f, 0); size(p, 'turret', 1 - 0.7 * f); bow(p, f, 0, 0); size(p, 'gem', 1 - 0.9 * f); },
  die: (p, t, k) => { works(p, 60 * k, 1 - 0.6 * k, 90 * k, Math.max(0, 1.4 - 2 * t), t); bow(p, k, 0, 0); p.pos('turret', 0.6 * k, -1.5 * k, 0.5 * k); p.rot('turret', 30 * k, 25 * k, -40 * k); p.pos('gem', 0.5 * k, -0.9 * k, 0.2 * k); p.rot('gem', 60 * k, 0, 0); p.pos('halo', 0.4 * k, -1.2 * k, 0); p.pos('ball', -0.6 * k, -1.7 * k, 0.4 * k); p.pos('spin', -0.2 * k, -1.1 * k, 0); },
});
