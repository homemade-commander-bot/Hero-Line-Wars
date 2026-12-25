// Tarvek's Tar Kettle: stir, drip, stir; then the whole ladle goes over the top.
import { kf, sin, type Clips } from '../lib';
import type { Pose } from '../../view/rig';
import { size, towerClips } from './t_ballista';

const drip = (p: Pose, b: string, u: number) => { size(p, b, u < 0.6 ? kf(u, [0, 0.1], [0.6, 1]) : 1); p.pos(b, 0, u < 0.6 ? 0.02 : -0.62 * ((u - 0.6) / 0.4) ** 2, 0); };
const glob = (p: Pose, s: number, y = 0, z = 0) => { size(p, 'glob', s); p.pos('glob', 0, y, z); };
export const clips: Clips = towerClips(2.8, {
  power: 0.8,
  idle: (p, t) => { p.rot('ladle', 5 * sin(t, 0.25), 7 * sin(t), 0); drip(p, 'drip1', (t * 2) % 1); drip(p, 'drip2', (t * 2 + 0.45) % 1); glob(p, 0, -0.5); p.rot('pot', 1.2 * sin(t * 2), 0, 0); },
  attack: (p, t) => {
    p.rot('ladle', kf(t, [0, 0], [0.09, 14, 'out'], [0.24, -68, 'out'], [0.4, -52], [0.55, -60], [1, 0]), 0, 0); p.rot('pot', kf(t, [0.08, 0], [0.24, 12, 'out'], [0.6, -3], [1, 0]), 0, 0);
    const u = kf(t, [0.14, 0], [0.55, 1, 'lin']); glob(p, t < 0.14 || u >= 1 ? 0 : 1.2 + u, 0.55 + 1.1 * u - 1.3 * u * u, 0.2 + 2.6 * u);
  },
  spawn: (p, _t, f) => { p.rot('ladle', -95 * f, 0, 0); p.rot('pot', -40 * f, 0, 0); glob(p, 0, -0.5); },
  die: (p, _t, k) => { p.rot('pot', 70 * k, 0, 12 * k); p.pos('pot', 0, -0.35 * k, 0.3 * k); p.rot('ladle', 40 * k, 30 * k, 0); p.pos('ladle', 0.2 * k, -0.7 * k, 0); glob(p, 2.6 * k, -1.55 * k, 0.75 * k); },
});
