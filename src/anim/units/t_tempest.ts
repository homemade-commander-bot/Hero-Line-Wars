// Tarvek's Tempest Coil: the governor ring hums round, the ball spits, and then it all goes off at once.
import { kf, sin, type Clips } from '../lib';
import type { Pose } from '../../view/rig';
import { size, towerClips } from './t_ballista';

const arcs = (p: Pose, t: number, a: number, b: number) => { size(p, 'arc1', a); size(p, 'arc2', b); p.rot('arc1', 0, Math.floor(t * 24) * 47, 0); p.rot('arc2', 0, -Math.floor(t * 18) * 71, 0); };
const prongs = (p: Pose, a: number) => { for (let i = 0; i < 3; i++) { const h = (i * 120 * Math.PI) / 180; p.rot('prong' + i, a * Math.cos(h), 0, -a * Math.sin(h)); } };
export const clips: Clips = towerClips(2, {
  power: 0.7,
  idle: (p, t) => { p.rot('spin', 0, 360 * t, 0); size(p, 'ball', 1 + 0.04 * sin(t * 6)); arcs(p, t, sin(t * 5) > 0.2 ? 1 : 0.35, sin(t * 7, 0.3) > 0.3 ? 1 : 0.3); prongs(p, 1.2 * sin(t * 4)); },
  attack: (p, t) => { const f = kf(t, [0, 0], [0.15, 1, 'out5'], [0.35, 0.7], [1, 0]); size(p, 'ball', 1 + 0.6 * f); arcs(p, t, 0.4 + 1.3 * f, 0.3 + 1.4 * f); prongs(p, 24 * f - 8 * kf(t, [0, 0], [0.08, 1], [0.15, 0])); p.rot('spin', 0, 360 * kf(t, [0, 0], [1, 1, 'out']), 0); },
  spawn: (p, t, f) => { prongs(p, -30 * f); p.rot('spin', 0, 720 * f, 0); size(p, 'spin', 1 - 0.6 * f); size(p, 'ball', kf(t, [0.4, 0.05], [0.85, 1, 'back'])); arcs(p, t, t > 0.75 ? 1.5 * (1 - t) * 4 : 0, t > 0.8 ? 1 : 0); },
  die: (p, t, k) => { prongs(p, 62 * k); p.pos('spin', 0.15 * k, -0.55 * k, 0); p.rot('spin', 14 * k, 120 * k, -9 * k); p.pos('ball', 0.15 * k, -1.35 * k, 0.6 * k); size(p, 'ball', 1 - 0.45 * k); arcs(p, t, t < 0.5 ? 1.6 : 0, t < 0.35 ? 1.6 : 0); },
});
