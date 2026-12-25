// Forged things answer for themselves: one effect per masterwork (and the forged pieces that act on their own).
// 'item:<id>' answers the proc, '<id>' answers the blow, zone or dash that comes with it.
import type { AbilityVfx, Vx } from '../types';
import type { V3 } from '../kit';
import { dust, rubble, shock } from '../common';

const up = (p: V3, y: number): V3 => [p[0], p[1] + y, p[2]], on = (p: V3, a: number, r: number, y = 0): V3 => [p[0] + Math.sin(a) * r, p[1] + y, p[2] + Math.cos(a) * r];
const none: AbilityVfx = { impact() { /* the blow itself is shown under the plain id */ } };
/** a quick glancing shield plate: one blow did not get through */
const parry = (c: Vx, e: any, col: string, col2: string) => { const p = up(c.w(e.pos), 1.05); c.fx.solid({ type: 'bubble', at: p, scale: [1, 1.15, 1], scale1: [1.35, 1.5, 1.35], life: 0.28, color: col, color2: col2, hdr: 1.8, a: 0.8 }); c.fx.burst({ at: p, n: 12, sprite: 'spark', color: '#ffffff', color2: col, vel: [3, 7], life: [0.12, 0.3], size: [0.08, 0.18], hdr: 2.2 }); };
/** feathers and flame: somebody has decided not to be dead */
const rise = (c: Vx, e: any, big: number) => {
  const at = c.w(e.pos), r = Math.max(2, c.m(e.r)); shock(c.fx, at, r, '#ffb347', { w: 1.5, life: 0.6 }); c.fx.decal({ type: 'scorch', at, r: r * 0.55, life: 4, color: '#1a0d08', add: 0, fadeOut: 2 }); c.fx.solid({ type: 'shaft', at, scale: [0.8, 8 * big, 0.8], scale1: [1.5 * big, 6, 1.5 * big], life: 0.8, color: '#ffc25a', hdr: 1.6, a: 0.8, fadeOut: 0.5 });
  for (const s of [-1, 1]) for (let i = 0; i < 6; i++) { const t0 = i * 0.035; c.fx.after(t0, () => { let t = 0; const L = (1.2 + i * 0.42) * big, get = (): V3 | null => (t < 0.55 ? [at[0] + s * Math.sin(Math.min(1, t / 0.4) * 1.5) * L, 0.8 + i * 0.36 + Math.sin(Math.min(1, t / 0.4) * 2.4) * (0.8 + i * 0.25), at[2] - 0.25] : null); c.fx.ribbon({ get, width: 0.55 - i * 0.04, life: 0.35, color: '#ffe09a', color2: '#ff4a14', hdr: 2.2 }); c.fx.tick(d => { t += d; return t < 0.6; }); }); } // two wings open
  c.fx.burst({ at: up(at, 0.6), n: Math.round(46 * big), r: 0.8, sprite: ['flame', 'ember'], color: '#ffb347', color2: '#c22a0a', radial: [2, 7], up: [3, 9], drag: 1.8, turb: 3, life: [0.5, 1.2], size: [0.2, 0.6] }); c.fx.burst({ at: up(at, 1.6), n: 18, r: 1.4, sprite: 'feather', color: '#ffd27a', color2: '#ff7a2b', radial: [1, 3], up: [1, 3.5], grav: 1.6, drag: 1.5, swirl: 1.5, life: [1, 2], size: [0.2, 0.38], spin: 3 });
  c.fx.light({ at: up(at, 2.6), color: '#ff9a3a', i: 110, r: 14, life: 0.9 }); c.fx.shake(0.55 * big, at);
};

const v: Record<string, AbilityVfx> = {
  'item:skysplitter': none, 'item:worldcleaver': none, 'item:heartwinter': none, 'item:phoenix': none, 'item:phoenixascendant': none, 'item:stormstriders': none, 'item:windriders': none,

  skysplitter: { // the sky puts its finger exactly there
    impact(c, e) {
      const at = c.w(e.pos), r = c.m(e.r); c.fx.bolt({ from: [at[0] - 1.5, 13, at[2] - 2.5], to: up(at, 0.1), width: 0.6, color: '#cdb0ff', hdr: 3.4, jag: 1.1, forks: 5, life: 0.26 }); c.fx.bolt({ from: [at[0] + 1, 13, at[2] - 2], to: up(at, 0.1), width: 0.22, color: '#ffffff', hdr: 3, jag: 1.4, forks: 2, life: 0.2 });
      shock(c.fx, at, r, '#b69aff', { life: 0.35 }); c.fx.decal({ type: 'cracks', at, r: r * 0.75, life: 1.6, color: '#c5a8ff', color2: '#1a1626', hdr: 2, add: 0.6, fadeOut: 1 });
      for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283 + Math.random(); c.fx.bolt({ from: on(at, a, 0.2, 0.2), to: on(at, a + 0.4, r * 0.9, 0.15), width: 0.1, color: '#a9c4ff', life: 0.24, forks: 0 }); }
      rubble(c.fx, at, 9, 6); c.fx.light({ at: up(at, 2.4), color: '#b8a0ff', i: 95, r: 12, life: 0.25 }); c.fx.shake(0.25, at);
    },
  },

  worldcleaver: { // every fourth blow the road opens
    impact(c, e) {
      const at = c.w(e.pos), r = c.m(e.r); c.fx.decal({ type: 'cracks', at, r, life: 3.4, color: '#ff7a24', color2: '#2a120a', hdr: 2.2, add: 0.6, fadeOut: 1.4 }); shock(c.fx, at, r, '#ffb060', { w: 1.3, life: 0.4 }); rubble(c.fx, at, 26, 9); dust(c.fx, at, r * 0.7, 16);
      for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283 + Math.random() * 0.4, q = on(at, a, r * (0.35 + Math.random() * 0.5)); c.fx.after(i * 0.02, () => c.fx.burst({ at: up(q, 0.1), n: 7, r: 0.25, sprite: ['flame', 'ember'], color: '#ffb24a', color2: '#c22a0a', up: [3, 7], drag: 1.5, life: [0.3, 0.65], size: [0.4, 0.8], end: 0.3 })); }
      c.fx.light({ at: up(at, 1.8), color: '#ff8a3a', i: 80, r: 11, life: 0.5 }); c.fx.shake(0.45, at); c.fx.hitstop(40);
    },
    zone(c, z) { // and stays open for a while
      const at = c.w(z.pos), R = c.m(z.r), d = c.fx.decal({ type: 'lava', at, r: R, life: Infinity, color: '#ff5210', color2: '#ffc45a', hdr: 1.8, add: 0, fadeIn: 0.2 }), l = c.fx.light({ at: up(at, 1), color: '#ff7a2a', i: 26, r: 7, life: 30, flicker: 0.35 }); let k = 0;
      return { update(dt) { k += dt; while (k > 0.05) { k -= 0.05; const q = on(at, Math.random() * 6.283, Math.sqrt(Math.random()) * R * 0.9, 0.1); c.fx.burst({ at: q, n: 1, sprite: Math.random() < 0.7 ? 'flame' : 'ember', color: '#ffb24a', color2: '#b8260a', up: [1.2, 3], life: [0.35, 0.8], size: [0.25, 0.55], turb: 2 }); } }, end() { d.kill(0.6); l.kill(0.4); } };
    },
  },

  heartwinter: { // the heart beats once, and the lane stops
    impact(c, e) {
      const at = c.w(e.pos), r = c.m(e.r); c.fx.decal({ type: 'frost', at, r, life: 2.8, color: '#cfeeff', color2: '#5aa4d4', hdr: 1, add: 0.25, a: 0.6, fadeIn: 0.08, fadeOut: 1.4 }); shock(c.fx, at, r, '#a8dcf4', { w: 1.2, life: 0.45 }); c.fx.solid({ type: 'dome', at, scale: [0.6, 0.6, 0.6], scale1: [r, r * 0.55, r], life: 0.4, color: '#9fdcf8', hdr: 1.2, a: 0.7 });
      for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283 + Math.random() * 0.2, d = r * (0.45 + Math.random() * 0.5); c.fx.after(d / r * 0.16, () => c.fx.solid({ type: 'shaft', at: on(at, a, d, -0.1), scale: [0.16, 0.2, 0.16], scale1: [0.22, 1.3 + Math.random(), 0.22], life: 0.75, color: '#dff8ff', color2: '#7fc4ec', add: 0.35, a: 0.9, ease: 5, fadeOut: 0.35 })); }
      c.fx.burst({ at: up(at, 0.8), n: 44, sprite: ['shard', 'flake'], color: '#eafaff', color2: '#7fc4ec', radial: [5, 13], up: [1, 5], drag: 2.6, grav: 5, life: [0.4, 1], size: [0.12, 0.32], spin: 5, hdr: 1.8 }); c.fx.light({ at: up(at, 2), color: '#9fdcff', i: 80, r: 12, life: 0.5 }); c.fx.shake(0.4, at);
    },
  },

  phoenixascendant: { impact: (c, e) => rise(c, e, 1.35) }, phoenix: { impact: (c, e) => rise(c, e, 1) },

  bastiondusk: { // last light of the day, all at once
    impact(c, e) { const at = c.w(e.pos), r = c.m(e.r); c.fx.decal({ type: 'sun', at, r: r * 0.25, r1: r, life: 0.6, color: '#ffe2a0', color2: '#8a7bd0', hdr: 1.7 }); shock(c.fx, at, r, '#fff0c0', { w: 1.3 }); shock(c.fx, at, r * 0.75, '#8f86d8', { life: 0.6 }); for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283; c.fx.beam({ from: on(at, a, 0.7, 0.7), to: on(at, a, r * 0.95, 0.2), width: 0.24, color: i % 2 ? '#ffdf9a' : '#a89cf0', hdr: 1.7, life: 0.3 }); } c.fx.light({ at: up(at, 1.8), color: '#ffe2a8', i: 70, r: 11, life: 0.35 }); c.fx.shake(0.3, at); },
  },
  'item:bastiondusk': { impact: (c, e) => parry(c, e, '#fff0c0', '#8d99d8') }, 'item:aegissun': { impact: (c, e) => parry(c, e, '#ffd86b', '#fff3c4') }, 'item:wyrmguard': { impact: (c, e) => parry(c, e, '#9fe0ff', '#dff6ff') },

  'item:codexcinders': { impact(c, e: any) { const at = c.w(e.pos); c.fx.burst({ at: up(at, 0.7), n: 16, sprite: ['flame', 'ember'], color: '#ffa040', color2: '#a81f08', radial: [2, 5], up: [1, 4], drag: 2, turb: 4, life: [0.35, 0.8], size: [0.2, 0.45] }); c.fx.decal({ type: 'rune', at, r: 1.1, life: 0.5, color: '#ff7a2a', spin: 3, hdr: 1.7 }); } }, // the page turns, the fire moves on
  'item:infinitefolio': { impact(c, e: any) { const p = c.w(e.pos); for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283; c.fx.burst({ at: on(p, a, 1.1, 0.4 + (i % 3) * 0.5), n: 1, sprite: 'rune', color: '#e2c8ff', color2: '#7f5cff', up: [1.2, 2.2], swirl: 3, life: [0.5, 0.8], size: [0.32, 0.46], hdr: 2 }); } c.fx.decal({ type: 'rune', at: p, r: 1.7, life: 0.6, color: '#b08cff', spin: -3, hdr: 1.7 }); c.fx.light({ at: up(p, 1.4), color: '#b08cff', i: 30, life: 0.35 }); } },
  'item:kingscrown': { impact(c, e: any) { const p = c.w(e.pos); c.fx.solid({ type: 'shaft', at: p, scale: [0.9, 7, 0.9], life: 0.7, color: '#ffdf8a', a: 0.8 }); c.fx.burst({ at: up(p, 2.6), n: 14, r: 0.5, ring: true, sprite: 'star', color: '#ffe9a8', color2: '#e3b341', radial: [1, 3], up: [0.5, 2], life: [0.4, 0.8], size: [0.14, 0.3], hdr: 2 }); shock(c.fx, p, 2.4, '#ffd86b'); } },

  windriders: { impact(c, e: any) { const a = c.w(e.pos), b = c.w(e.to ?? e.pos); for (let i = 0; i < 5; i++) { const o = (i - 2) * 0.32; c.fx.beam({ from: [a[0] + o, 0.4 + i * 0.28, a[2]], to: [b[0] + o, 0.4 + i * 0.28, b[2]], width: 0.12, color: '#c8fff0', color2: '#6fd8c4', hdr: 1.6, life: 0.3, a: 0.7 }); } c.fx.burst({ at: up(a, 0.8), n: 12, r: 0.5, sprite: 'feather', color: '#e8fff8', color2: '#8fe0d0', radial: [1, 4], up: [1, 3], grav: 1.5, drag: 1.5, life: [0.6, 1.2], size: [0.18, 0.3], spin: 4 }); dust(c.fx, a, 0.9, 8); } },
  stormstriders: { impact(c, e: any) { const a = c.w(e.pos), b = c.w(e.to ?? e.pos); c.fx.bolt({ from: up(a, 0.5), to: up(b, 0.5), width: 0.3, color: '#9fd0ff', hdr: 2.8, jag: 1, forks: 3, life: 0.28 }); for (let i = 0; i < 4; i++) { const k = i / 3, q: V3 = [a[0] + (b[0] - a[0]) * k, 0, a[2] + (b[2] - a[2]) * k]; c.fx.after(k * 0.08, () => { c.fx.decal({ type: 'cracks', at: q, r: 0.8, life: 0.9, color: '#8fc4ff', color2: '#10182a', hdr: 1.8, add: 0.6 }); c.fx.burst({ at: up(q, 0.2), n: 5, sprite: 'spark', color: '#dff0ff', color2: '#6aa8ff', vel: [2, 5], life: [0.15, 0.35], size: [0.1, 0.2] }); }); } c.fx.light({ at: up(a, 1), color: '#8fc4ff', i: 36, life: 0.25 }); } },
};
export default v;
