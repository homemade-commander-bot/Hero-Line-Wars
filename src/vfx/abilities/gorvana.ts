// Gorvana Emberhide: everything she does leaves the ground a little more on fire. Reference file for ability effects.
import type { AbilityVfx } from '../types';
import type { V3 } from '../kit';
import { dust, rubble, shock } from '../common';

const F1 = '#ffd27a', F2 = '#ff7a22', F3 = '#c22a0a', up = (p: V3, y: number): V3 => [p[0], p[1] + y, p[2]];
const fire = (c: Parameters<NonNullable<AbilityVfx['cast']>>[0], at: V3, r: number, n: number, h = 1) => { c.fx.burst({ at: up(at, 0.15), n, r, sprite: ['flame', 'flame2'], color: F1, color2: F3, up: [1.2 * h, 3.4 * h], life: [0.3, 0.75], size: [0.45, 1.1], end: 0.25, turb: 5, hdr: 2.2 }); c.fx.burst({ at: up(at, 0.3), n: n * 0.7, r, sprite: 'ember', color: '#ffb24a', color2: '#ff3a0a', up: [2 * h, 5 * h], life: [0.6, 1.5], size: [0.05, 0.13], turb: 9, hdr: 3 }); };

const v: Record<string, AbilityVfx> = {
  'attack:gorvana': {
    windup(c, e: any, h) { const w = e.n % 2 ? 'axe.L' : 'axe.R'; c.fx.after(Math.max(0, e.hitIn - 0.09), () => c.fx.trail({ get: () => h.tip(w), dur: 0.2, life: 0.15, color: '#ffe0a0', color2: F2, hdr: 2.4 })); },
    cast(c, e: any) { const at = e.to as V3; c.fx.burst({ at, n: 7, sprite: 'ember', color: F1, color2: F3, vel: [2, 6], life: [0.2, 0.5], size: [0.06, 0.14], hdr: 3 }); },
  },

  magmamaul: { // leap; both axes split the road into a magma pool
    windup(c, e, h) { c.fx.burst({ at: h.pos(), n: 18, r: 0.8, ring: true, sprite: 'ember', color: F1, color2: F3, up: [2, 5], life: [0.3, 0.7], size: [0.06, 0.14], hdr: 3 }); h.heat(0.9, e.hitIn + 0.6); for (const w of ['axe.L', 'axe.R']) c.fx.trail({ get: () => h.tip(w), dur: e.hitIn + 0.7, life: 0.24, color: F1, color2: F2, hdr: 2.6 }); dust(c.fx, h.pos(), 1.2); },
    impact(c, e, h) {
      if (e.kind === 'dashline') return; const at = c.w(e.pos), r = c.m(e.r); shock(c.fx, at, r * 1.25, F2, { life: 0.5, hdr: 3, w: 1.5 }); c.fx.burst({ at: up(at, 0.3), n: 26, r: 0.5, sprite: ['flame', 'flame2'], color: F1, color2: F3, radial: [r * 1.1, r * 2.6], up: [2, 6], life: [0.3, 0.6], size: [0.9, 1.7], end: 0.3, drag: 3, turb: 5, hdr: 2.2 });
      c.fx.decal({ type: 'cracks', at, r: r * 1.15, life: 5, color: '#ff8a2a', color2: '#3a140a', hdr: 3.2, add: 0.75, fadeOut: 1.6 }); fire(c, at, r * 0.55, 26, 1.7); rubble(c.fx, at, 22, 8, '#6a4a3a'); dust(c.fx, at, r * 0.8, 22, '#7a5a48'); c.fx.light({ at: up(at, 1.4), color: F2, i: 95, r: 13, life: 0.6 }); c.fx.shake(0.6, at); if (h) c.fx.hitstop(55);
    },
    zone(c, z) { const at = c.w(z.pos), R = c.m(z.r), d = c.fx.decal({ type: 'lava', at, r: R * 1.06, life: Infinity, color: '#ff4a10', color2: '#ffc45a', hdr: 2.1, add: 0, fadeIn: 0.15 }), l = c.fx.light({ at: up(at, 0.9), color: F2, i: 22, r: 8, life: 30, flicker: 0.25 }); let k = 0; return { update(dt) { k += dt; while (k > 0.07) { k -= 0.07; fire(c, at, R * 0.85, 1.4, 0.8); if (Math.random() < 0.3) c.fx.burst({ at: up(at, 0.1), n: 1, r: R * 0.8, sprite: 'bubble', color: F1, color2: F2, size: [0.3, 0.6], end: 1.6, life: 0.35, hdr: 2 }); } }, end() { d.kill(0.7); l.kill(0.4); } }; },
  },

  twinfang: { // both axes out, both axes home
    cast(c, _e, h) { c.fx.burst({ at: h.bone('chest'), n: 10, sprite: 'spark', color: F1, vel: [2, 6], life: 0.25, size: 0.16 }); },
    projectile(c, p, at, h) { const s = p.id % 2 ? 1 : -1; let a = 0; const spin = (): V3 => { const q = at(); return [q[0] + Math.cos(a) * 0.55 * s, 1.15, q[2] + Math.sin(a) * 0.55 * s]; }; const r = c.fx.ribbon({ get: spin, width: 0.5, life: 0.26, color: F1, color2: F3, hdr: 2.6 }), l = c.fx.light({ get: () => up(at(), 1.2), color: F2, i: 20, r: 6, life: 9 }); return { update(dt) { a += dt * 26; const q = at(); c.fx.slash({ at: up(q, 1.1), ang: a, r: 0.85, w: 0.4, arc: 2.2, dur: 0.03, life: 0.09, color: '#fff0c8', color2: F2 }); c.fx.burst({ at: up(q, 1), n: 1, sprite: 'flame', color: F1, color2: F3, size: [0.3, 0.55], life: 0.28, up: 0.8 }); }, end() { r.kill(); l.kill(); if (h) c.fx.burst({ at: up(at(), 1.1), n: 8, sprite: 'spark', color: F1, vel: [2, 5], life: 0.2, size: 0.16 }); } }; },
  },

  cinderroar: {
    windup(c, e, h) { c.fx.burst({ at: h.bone('head'), n: 16, r: 1.6, ring: true, sprite: 'ember', color: F2, color2: F1, radial: [-5, -3], life: e.hitIn, size: 0.14, hdr: 3 }); h.heat(0.8, e.hitIn + 0.5); },
    impact(c, e) { const at = c.w(e.pos), r = c.m(e.r); for (let i = 0; i < 4; i++) c.fx.decal({ type: 'shock', at, r: 0.6, r1: r * (1.05 + i * 0.05), delay: i * 0.09, life: 0.55, color: i % 2 ? F1 : F2, hdr: 2.6 }); c.fx.solid({ type: 'dome', at, scale: [0.6, 0.6, 0.6], scale1: [r, r * 0.6, r], life: 0.4, color: F2, hdr: 2 }); c.fx.burst({ at: up(at, 1), n: 70, r: 0.6, ring: true, sprite: ['ember', 'flame'], color: F1, color2: F3, radial: [5, 13], up: [0.3, 3], life: [0.35, 0.9], size: [0.12, 0.5], drag: 2.2, turb: 6, hdr: 2.6 }); c.fx.burst({ at: up(at, 0.4), n: 16, sprite: ['smoke', 'smoke2'], color: '#4a332c', color2: '#1a1210', add: 0, a: 0.6, radial: [4, 9], life: [0.5, 1], size: [0.8, 1.5], end: 1.8, drag: 3 }); c.fx.light({ at: up(at, 1.8), color: F2, i: 90, r: 14, life: 0.5 }); c.fx.shake(0.55, at); c.fx.aberr = 0.008; },
  },

  tailsweep: {
    windup(c, e, h) { c.fx.trail({ get: () => { const p = h.pos(), t = h.bone('tail5'); return [[(p[0] + t[0]) / 2, 0.6, (p[2] + t[2]) / 2], [t[0], 0.7, t[2]]]; }, dur: e.hitIn + 0.45, life: 0.22, color: '#ffc890', color2: F3, hdr: 1.8 }); },
    impact(c, e) { const at = c.w(e.pos), r = c.m(e.r); c.fx.slash({ at: up(at, 0.6), ang: 0, r, w: r * 0.5, arc: 6.1, dur: 0.2, life: 0.38, color: '#ffe0b0', color2: F2, hdr: 2 }); shock(c.fx, at, r * 1.1, '#ffb070', { w: 1.3 }); dust(c.fx, at, r, 26); rubble(c.fx, at, 14, 6); c.fx.shake(0.42, at); },
  },

  emberhide: {
    cast(c, _e, h) { const at = h.pos(); c.fx.solid({ type: 'flame', at, scale: [0.9, 2.4, 0.9], scale1: [1.6, 4.6, 1.6], life: 0.5, color: F1, color2: F3, hdr: 2.6 }); fire(c, at, 1.1, 26, 1.6); shock(c.fx, at, 3.6, F2, { hdr: 2.6 }); c.fx.light({ at: up(at, 1.5), color: F2, i: 60, life: 0.5 }); },
    buff(c, h, b) { const R = c.m(b.auraR ?? 135), d = c.fx.decal({ type: 'aura', at: h.pos(), r: R, life: Infinity, color: F2, color2: F1, hdr: 2.2, yaw: 0 }), l = c.fx.light({ get: () => up(h.pos(), 1.2), color: F2, i: 26, r: 8, life: 60, flicker: 0.3 }); let k = 0; return { update(dt) { const p = h.pos(); d.set({ at: up(p, 0.05) }); h.heat(0.55, 0.2); k += dt; while (k > 0.045) { k -= 0.045; const a = Math.random() * 6.28; fire(c, [p[0] + Math.sin(a) * R * 0.8, p[1], p[2] + Math.cos(a) * R * 0.8], 0.3, 1, 0.8); c.fx.burst({ at: up(p, 0.6 + Math.random() * 1.6), n: 1, r: 0.5, sprite: 'flame2', color: F1, color2: F3, up: 1.6, size: [0.3, 0.6], life: 0.4 }); } }, end() { d.kill(0.4); l.kill(0.3); } }; },
  },

  dragonblood: {
    cast(c, _e, h) { const at = h.pos(); c.fx.burst({ at: up(at, 0.2), n: 46, r: 1.9, ring: true, sprite: ['drop', 'glow'], color: '#ff5a4a', color2: '#ffc090', radial: [-3.4, -2], swirl: [2, 4], up: [1.5, 4], life: [0.45, 0.85], size: [0.12, 0.28], hdr: 2.2 }); c.fx.after(0.32, () => { const p = h.pos(); c.fx.solid({ type: 'column', at: p, scale: [1.1, 4.4, 1.1], life: 0.55, color: '#ff6a4a', color2: '#ffd0a0', hdr: 2 }); c.fx.decal({ type: 'sun', at: p, r: 1, r1: 2.8, life: 0.7, color: '#ff7a5a', hdr: 2 }); c.fx.light({ at: up(p, 1.4), color: '#ff5a3a', i: 50, life: 0.5 }); }); h.tint([1, 0.25, 0.15], 0.55, 0.8); },
  },

  wyrmfire: { // the river of fire rolls down the whole lane
    windup(c, e, h) { h.heat(1, e.hitIn + 1); c.fx.burst({ at: h.bone('head'), n: 40, r: 2.6, ring: true, sprite: 'ember', color: F2, color2: F1, radial: [-6, -4], life: Math.max(0.3, e.hitIn), size: 0.18, hdr: 3 }); c.fx.decal({ type: 'lava', at: h.pos(), r: 2.6, life: e.hitIn + 1.2, color: '#ff4a10', color2: '#ffc45a', hdr: 1.9, add: 0, fadeIn: 0.3 }); const p = h.pos(); let k = 0; c.fx.tick((dt, t) => { k += dt; while (k > 0.02) { k -= 0.02; const a = Math.random() * 6.28, q = 0.5 + 1.9 * Math.random(); c.fx.burst({ at: [p[0] + Math.sin(a) * q, 0.2, p[2] + Math.cos(a) * q], n: 1, sprite: ['flame', 'flame2'], color: F1, color2: F3, up: [5, 10], life: [0.35, 0.7], size: [0.8, 1.5], end: 0.3, swirl: [2, 4], turb: 4, hdr: 2.2 }); } return t < e.hitIn; }); },
    cast(c, _e, h) { c.fx.shake(0.8, h.pos()); shock(c.fx, h.pos(), 7, F2, { life: 0.8, hdr: 3, w: 1.6 }); },
    zone(c, z, h) {
      const L = c.m(z.p.width ?? z.r), l = c.fx.light({ get: () => up(c.w(z.pos), 2), color: '#ff8a2a', i: 120, r: 18, life: 30, flicker: 0.15 }), l2 = h ? c.fx.light({ get: () => h.bone('head'), color: F2, i: 50, r: 10, life: 30, flicker: 0.3 }) : null; let k = 0, dk = 0; const half = 9;
      return { update(dt) {
        const at = c.w(z.pos); if (h) { const m = h.bone('head', [0, 2.02, 0.42]), n = 3; for (let i = 0; i < n; i++) { const tx = at[0] + (Math.random() - 0.5) * half * 1.5; c.fx.burst({ at: m, n: 1, sprite: ['flame', 'flame2'], color: '#fff0c0', color2: F3, dir: [tx - m[0], 0.2 - m[1] * 0.5, at[2] - m[2]], cone: 10, vel: [15, 21], life: [0.35, 0.6], size: [0.5, 0.9], end: 2.6, drag: 0.6, hdr: 2.6 }); } }
        k += dt; while (k > 0.016) { k -= 0.016; const x = at[0] + (Math.random() - 0.5) * half * 2, z0 = at[2] + (Math.random() - 0.5) * L * 1.5, q: V3 = [x, 0, z0]; c.fx.burst({ at: up(q, 0.3), n: 1, sprite: ['flame', 'flame2'], color: F1, color2: F3, up: [3, 7], life: [0.35, 0.8], size: [1.1, 2.3], end: 0.3, turb: 6, hdr: 2.4 }); if (Math.random() < 0.55) c.fx.burst({ at: up(q, 0.6), n: 1, sprite: 'ember', color: '#ffc05a', color2: '#ff3a0a', up: [4, 9], life: [0.7, 1.6], size: [0.08, 0.18], turb: 12, hdr: 3.4 }); if (Math.random() < 0.16) c.fx.burst({ at: up(q, 1.6), n: 1, sprite: ['smoke', 'smoke2'], color: '#3a2a26', color2: '#120e0e', add: 0, a: 0.6, up: [2, 4], life: [0.8, 1.4], size: [1.4, 2.4], end: 1.7 }); }
        dk += dt; if (dk > 0.12) { dk = 0; for (let i = 0; i < 2; i++) c.fx.decal({ type: 'lava', at: [at[0] + (i - 0.5) * half * 0.9 + (Math.random() - 0.5) * half * 0.7, 0, at[2]], r: 2 + Math.random() * 1.2, life: 3.4, color: '#ff4a10', color2: '#ffc45a', hdr: 1.9, add: 0, fadeIn: 0.12, fadeOut: 1.8, p: [2.6, 0, 0] }); c.fx.shake(0.32, at); }
      }, end() { l.kill(0.5); l2?.kill(0.3); } };
    },
  },
};
export default v;
