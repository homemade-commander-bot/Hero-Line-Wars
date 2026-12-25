// Sylri's owl spirit: silent, unhurried, then suddenly all talons. Flies about head height.
import { clip, kf, sin, type Clips } from '../lib';
import type { Pose } from '../../view/rig';

const b = (t: number) => kf(((t % 1) + 1) % 1, [0, 1], [0.4, -1, 'io'], [1, 1, 'io']);
const wings = (p: Pose, t: number, amp = 36, base = 6) => { p.both('wing', 0, 0, base + amp * b(t)); p.both('wingB', 0, 0, amp * 0.55 * b(t - 0.09)); p.both('wingC', 0, 0, amp * 0.6 * b(t - 0.17)); };
const tail = (p: Pose, t: number, x = 0) => { p.rot('tail1', x + 7 * sin(t, 0.1), 0, 6 * sin(t)); p.rot('tail2', x + 16 * sin(t, -0.06), 12 * sin(t, 0.2), 0); };

export const clips: Clips = {
  walk: clip(0.62, (p, t) => { wings(p, t); const y = -b(t - 0.12); p.pos('hips', 0, 0.055 * y, 0); p.rot('hips', 9 - 3 * y, 0, 0); p.rot('head', -7 + 5 * y, 0, 0); p.both('foot', 38, 0, 0); tail(p, t, -4); }, { loop: true, stride: 4.2 }),
  idle: clip(1.0, (p, t) => { wings(p, t * 1, 30, 14); const y = -b(t - 0.12); p.pos('hips', 0, 0.06 * y, 0); p.rot('hips', -24, 0, 0); p.rot('head', 20, 24 * sin(t), 12 * sin(t, 0.1)); p.both('foot', 10 + 6 * sin(t), 0, 0); tail(p, t, 16); }, { loop: true }), // hovers, head swivelling
  // Rake: stalls with wings high, throws both feet forward, drags the talons through and lifts off again
  attack: clip(0.62, (p, t) => {
    const w = kf(t, [0, 0], [0.3, 1, 'out'], [0.44, 0, 'in']), h = kf(t, [0.3, 0], [0.45, 1, 'in3'], [0.58, 1, 'out'], [1, 0]); p.both('wing', 0, -8 * h, kf(t, [0, 6], [0.28, 58, 'out'], [0.46, 34], [0.7, -34, 'io'], [1, 6])); p.both('wingB', 0, 0, kf(t, [0, 0], [0.3, -20], [0.46, 26], [0.76, -16], [1, 0])); p.both('wingC', 0, 0, kf(t, [0, 0], [0.34, -20], [0.5, 30], [0.82, -14], [1, 0]));
    p.pos('hips', 0, 0.24 * w - 0.46 * h, -0.14 * w + 0.4 * h); p.rot('hips', -16 * w - 50 * h, 0, 0); p.rot('head', 14 * w + 46 * h, 0, 0); p.both('foot', 30 * w - 58 * h, 0, 0); p.pos('foot.L', 0.03 * h, -0.03 * h, 0.09 * h); p.pos('foot.R', -0.03 * h, -0.03 * h, 0.09 * h); p.scl('foot.L', 1 + 0.6 * h).scl('foot.R', 1 + 0.6 * h); tail(p, t, 26 * h);
  }, { hit: 0.45 }),
  // Comes apart into light: one last beat upward, spinning, folding into the crescent
  die: clip(0.7, (p, t) => { const f = kf(t, [0, 0], [1, 1, 'in']), u = kf(t, [0, 0], [1, 1, 'out']); p.pos('root', 0, 0.62 * u, 0); p.rot('hips', -50 * u, 300 * f, 0); p.both('wing', 0, 0, kf(t, [0, 10], [0.25, -30, 'out'], [0.9, 82, 'io'])); p.both('wingB', 0, 0, 44 * f); p.both('wingC', 0, 0, 50 * f); p.rot('head', 30 * u, 0, 0); tail(p, t * 2, 20); const s = kf(t, [0, 1], [0.2, 1.14, 'out'], [1, 0.03, 'in']); p.scl('hips', s); }),
};
