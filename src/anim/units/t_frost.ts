// Tarvek's Frost Orrery: the rings never stop, the stone only pretends to sleep.
import { kf, sin, type Clips } from '../lib';
import type { Pose } from '../../view/rig';
import { size, towerClips } from './t_ballista';

const spin = (p: Pose, a: number, b: number) => { p.rot('ring1', 0, a, 0); p.rot('ring2', 0, -b, 0); };
export const clips: Clips = towerClips(4, {
  power: 0.6,
  idle: (p, t) => { spin(p, 360 * t, 720 * t); p.rot('gem', 0, -360 * t, 0); p.pos('gem', 0, 0.06 * sin(t * 2), 0); },
  attack: (p, t) => { const f = kf(t, [0, 0], [0.15, 1, 'out'], [0.6, 0, 'out']); size(p, 'gem', 1 + 0.55 * f); p.pos('gem', 0, 0.16 * f, 0); spin(p, 360 * kf(t, [0, 0], [1, 1, 'out3']), 360 * kf(t, [0, 0], [1, 1, 'out'])); p.rot('gem', 0, 360 * kf(t, [0, 0], [1, 1, 'out']), 0); size(p, 'ring1', 1 + 0.18 * f); },
  spawn: (p, t, f) => { spin(p, 540 * f, 720 * f); size(p, 'ring1', 1 - 0.8 * f); size(p, 'ring2', 1 - 0.8 * f); size(p, 'gem', kf(t, [0.45, 0.05], [0.9, 1, 'back'])); p.pos('gem', 0, -0.6 * f, 0); },
  die: (p, _t, k) => { spin(p, 90 * k, 70 * k); p.pos('ring1', 0.2 * k, -0.85 * k, 0.15 * k); p.rot('ring1', 18 * k, 90 * k, -14 * k); p.pos('ring2', -0.2 * k, -0.8 * k, 0); p.pos('gem', 0.1 * k, -0.75 * k, 0.45 * k); p.rot('gem', 75 * k, 0, 40 * k); size(p, 'gem', 1 - 0.3 * k); },
});
