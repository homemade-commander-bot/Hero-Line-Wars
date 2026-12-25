// Vyrel, the Galewalker: long curved ribbons of mint wind, thin crescents, leaves and dust dragged along. Nothing burns, nothing is a plain circle.
import type { AbilityVfx, Vx, HeroRef } from '../types';
import type { V3 } from '../kit';
import { dust } from '../common';

const MINT = '#7df3df', PALE = '#dffcf7', TEAL = '#1f9a8a', WHITE = '#ffffff', TAU = Math.PI * 2;
const up = (p: V3, y: number): V3 => [p[0], p[1] + y, p[2]];
const at2 = (p: V3, ang: number, r: number, y = 0): V3 => [p[0] + Math.sin(ang) * r, p[1] + y, p[2] + Math.cos(ang) * r];

/** a gust: one long ribbon drawn along path(u), u 0..1 */
function gust(c: Vx, path: (u: number) => V3, dur: number, width: number, o: { life?: number; color?: string; color2?: string; delay?: number; a?: number } = {}) {
  const go = () => { let t = 0; c.fx.tick(dt => { t += dt; return t < dur; }); c.fx.ribbon({ get: () => t < dur ? path(Math.min(1, t / dur)) : null, width, life: o.life ?? 0.28, color: o.color ?? PALE, color2: o.color2 ?? TEAL, hdr: 1.7, a: o.a ?? 0.9, add: 0.8 }); };
  if (o.delay) c.fx.after(o.delay, go); else go();
}
/** a gust curling round a centre: radius r0->r1, angle a0 + turn, height y0->y1 */
const curl = (c: Vx, at: V3, a0: number, turn: number, r0: number, r1: number, y0: number, y1: number, dur: number, width: number, o: Parameters<typeof gust>[4] = {}) => gust(c, u => at2(at, a0 + turn * u, r0 + (r1 - r0) * u, y0 + (y1 - y0) * u), dur, width, o);
const leaves = (c: Vx, at: V3, n: number, o: { r?: number; ring?: boolean; radial?: [number, number]; swirl?: [number, number]; up?: [number, number]; dir?: V3; vel?: [number, number] } = {}) =>
  c.fx.burst({ at: up(at, 0.35), n, sprite: 'leaf', color: '#a6d96a', color2: '#4f7a34', add: 0, hdr: 1, life: [0.6, 1.3], size: [0.18, 0.3], end: 0.8, spin: [5, 12], turb: 7, drag: 1.6, grav: 2.5, cone: 25, ...o });
const streaks = (c: Vx, at: V3, n: number, dir: V3, v: [number, number], r = 0.6) => c.fx.burst({ at, n, r, sprite: 'streak', color: PALE, color2: MINT, dir, cone: 12, vel: v, life: [0.15, 0.35], size: [0.07, 0.12], stretch: 0.06, hdr: 1.8 });

/** torn streak of air between two points */
function tear(c: Vx, a: V3, b: V3, half: number, life: number) {
  const dx = b[0] - a[0], dz = b[2] - a[2], L = Math.hypot(dx, dz) || 1, fx = dx / L, fz = dz / L, nx = fz, nz = -fx;
  const p = (u: number, off: number, y: number): V3 => [a[0] + dx * u + nx * off, y, a[2] + dz * u + nz * off];
  for (const s of [-1, 1]) { // ragged edges at the exact width of the cut
    let prev = p(0, 0, 0.1);
    for (let i = 1; i <= 7; i++) { const u = i / 7, q = p(u, i === 7 ? 0 : s * half * (i % 2 ? 1 : 0.82), 0.1); c.fx.beam({ from: prev, to: q, width: 0.12, color: s > 0 ? PALE : MINT, hdr: 1.6, life, fade: life * 0.6, style: 2 }); prev = q; }
  }
  for (let k = 0; k < 4; k++) { const off = (Math.random() - 0.5) * half, y = 0.6 + Math.random() * 0.9; gust(c, u => p(u, off + Math.sin(u * 9 + k * 2) * 0.22, y + Math.sin(u * 7 + k) * 0.18), 0.16, 0.45 + Math.random() * 0.3, { life: 0.45 + k * 0.08, color: MINT }); }
  c.fx.beam({ from: p(0, 0, 0.7), to: p(1, 0, 0.7), width: half * 1.1, color: TEAL, hdr: 1.4, a: 0.55, life, fade: life * 0.7, style: 3 });
  for (let i = 0; i < 7; i++) { const q = p((i + 0.5) / 7, 0, 0); c.fx.after(i * 0.018, () => { streaks(c, up(q, 0.8), 3, [fx, 0.05, fz], [8, 14], half * 0.7); leaves(c, q, 2, { dir: [fx, 0.5, fz], vel: [3, 7], r: half * 0.6 }); dust(c.fx, q, 0.5, 2, '#9fae9a'); }); }
}
const blades = (c: Vx, h: HeroRef, dur: number, life = 0.2) => { for (const w of ['blade.L', 'blade.R']) c.fx.trail({ get: () => h.tip(w), dur, life, color: WHITE, color2: MINT, hdr: 1.8 }); };

const v: Record<string, AbilityVfx> = {
  'attack:vyrel': {
    windup(c, e: any, h) { const w = e.n % 2 ? 'blade.L' : 'blade.R'; c.fx.after(Math.max(0, e.hitIn - 0.1), () => c.fx.trail({ get: () => h.tip(w), dur: 0.22, life: 0.14, color: WHITE, color2: MINT, hdr: 1.6 })); },
    cast(c, e: any, h) { const at = e.to as V3, p = h.pos(), a = Math.atan2(at[0] - p[0], at[2] - p[2]); c.fx.slash({ at: [at[0] - Math.sin(a) * 0.6, at[1], at[2] - Math.cos(a) * 0.6], ang: a, r: 1.05, w: 0.22, arc: 1.9, tilt: Math.random() - 0.5, dir: Math.random() < 0.5 ? 1 : -1, dur: 0.07, life: 0.18, color: WHITE, color2: MINT, hdr: 1.8 }); streaks(c, at, 4, [Math.sin(a), 0.2, Math.cos(a)], [5, 9], 0.2); },
  },

  zephyrslash: { // become the wind: a torn streak down the whole path
    windup(c, e, h) { const p = h.pos(); for (let i = 0; i < 3; i++) curl(c, p, i * 2.1, 3, 1.8, 0.3, 0.2, 1.1, Math.max(0.08, e.hitIn), 0.2); blades(c, h, e.hitIn + 0.5, 0.26); },
    impact(c, e) {
      if (e.kind !== 'dashline' || !e.to) return; const a = c.w(e.pos), b = c.w(e.to), half = c.m(e.r), ang = Math.atan2(b[0] - a[0], b[2] - a[2]);
      tear(c, a, b, half, 0.8);
      for (let i = 1; i <= 3; i++) { const u = i / 3.4, q: V3 = [a[0] + (b[0] - a[0]) * u, 0.9, a[2] + (b[2] - a[2]) * u]; for (const s of [-1, 1]) c.fx.slash({ at: q, ang: ang + s * 0.7, r: half * 1.15, w: 0.28, arc: 1.7, tilt: s * 0.4, dir: s, dur: 0.1, life: 0.3, color: WHITE, color2: MINT, hdr: 2 }); }
      c.fx.light({ at: up(b, 1.4), color: MINT, i: 40, r: 10, life: 0.35 }); c.fx.shake(0.25, b);
    },
  },

  cycloneedge: { // a pinwheel of crescents that drags inward
    windup(c, e, h) { const p = h.pos(); for (let i = 0; i < 5; i++) curl(c, p, i * TAU / 5, 2.4, 3.4, 0.5, 0.2, 1, e.hitIn, 0.18); blades(c, h, e.hitIn + 0.4, 0.22); },
    impact(c, e) {
      const at = c.w(e.pos), r = c.m(e.r);
      for (let i = 0; i < 6; i++) c.fx.slash({ at: up(at, 0.5 + (i % 3) * 0.3), ang: i * TAU / 6, r, w: r * 0.16, arc: 1.25, tilt: 0.12, dur: 0.14, life: 0.45, color: WHITE, color2: MINT, hdr: 1.9 });
      for (let i = 0; i < 6; i++) curl(c, at, i * TAU / 6 + 0.5, 1.9, r, r * 0.22, 0.15, 0.8, 0.34, 0.34, { life: 0.3 });
      c.fx.decal({ type: 'vortex', at, r, life: 0.8, color: MINT, color2: TEAL, a: 0.4, p: [6, -7, 0], fadeOut: 0.5 });
      leaves(c, at, 26, { r, ring: true, radial: [-6, -3], swirl: [2, 5], up: [0.5, 2] }); dust(c.fx, at, r * 0.4, 8, '#9fae9a');
      c.fx.light({ at: up(at, 1.5), color: MINT, i: 44, r: 11, life: 0.35 }); c.fx.shake(0.3, at);
    },
  },

  updraft: { // everything goes straight up
    windup(c, e, h) { const p = h.pos(), r = c.m(185); leaves(c, p, 20, { r, ring: true, swirl: [1.5, 3] }); for (let i = 0; i < 4; i++) curl(c, p, i * TAU / 4, 1.6, r, r * 0.8, 0.1, 0.25, e.hitIn, 0.16, { a: 0.6 }); },
    impact(c, e) {
      const at = c.w(e.pos), r = c.m(e.r);
      c.fx.solid({ type: 'tornado', at, scale: [0.7, 1, 0.7], scale1: [1.7, 7, 1.7], life: 0.9, color: PALE, color2: TEAL, a: 0.65, add: 0.7, spin: 11 });
      for (let i = 0; i < 6; i++) curl(c, at, i * TAU / 6, 6.5, 1.8, 0.7, 0.1, 6, 0.65, 0.55, { life: 0.4, color: i % 2 ? PALE : MINT });
      for (let i = 0; i < 16; i++) { const a = i * TAU / 16, q = at2(at, a, r - 0.1); gust(c, u => at2(q, a + u * 4, 0.22 * (1 - u), 0.05 + u * u * (i % 2 ? 2.6 : 1.7)), 0.3, 0.16, { life: 0.34 }); }
      for (let i = 0; i < 3; i++) c.fx.slash({ at: up(at, 0.12), ang: i * TAU / 3, r, w: 0.3, arc: 1.8, dur: 0.16, life: 0.55, color: PALE, color2: TEAL, hdr: 1.7 });
      for (const u of c.near(at, r).slice(0, 8)) curl(c, [u.pos[0], 0, u.pos[2]], Math.random() * 6, 9, u.r + 0.45, u.r * 0.6, 0.1, u.h + 1.6, 0.6, 0.22);
      c.fx.burst({ at: up(at, 0.2), n: 46, r: r * 0.95, sprite: 'streak', color: PALE, color2: MINT, up: [6, 13], life: [0.25, 0.55], size: [0.07, 0.13], stretch: 0.07, drag: 1.5, hdr: 1.6 });
      leaves(c, at, 28, { r: r * 0.8, up: [6, 11], swirl: [1, 4] }); dust(c.fx, at, r * 0.7, 14, '#9fae9a');
      c.fx.light({ at: up(at, 2.5), color: PALE, i: 50, r: 12, life: 0.5 }); c.fx.shake(0.32, at);
    },
  },

  windwall: { // a long howling fence of horizontal gusts
    zone(c, z) {
      const at = c.w(z.pos), half = c.m(z.r), a = z.p.ang ?? 0, ux = Math.cos(a), uz = -Math.sin(a), nx = Math.sin(a), nz = Math.cos(a), T = c.m(30);
      const p = (s: number, off: number, y: number): V3 => [at[0] + ux * s + nx * off, y, at[2] + uz * s + nz * off];
      const edges = [c.fx.decal({ type: 'staff', at: p(-half, 0, 0), yaw: a + Math.PI / 2, w: T * 2.6, len: half * 2, life: Infinity, color: MINT, color2: TEAL, hdr: 1.3, a: 0.6 }), c.fx.decal({ type: 'staff', at: p(half, 0, 0), yaw: a - Math.PI / 2, w: T * 2.2, len: half * 2, life: Infinity, color: PALE, color2: TEAL, hdr: 1.1, a: 0.35 })];
      const veil = c.fx.beam({ from: p(-half, 0, 0.8), to: p(half, 0, 0.8), width: 1.9, color: TEAL, hdr: 1.3, life: 30, a: 0.4, style: 3 });
      const l = c.fx.light({ at: up(at, 1.2), color: MINT, i: 20, r: half * 2, life: 30 });
      const sweep = (lane: number) => { const d = lane % 2 ? -1 : 1, y = 0.25 + lane * 0.42, ph = Math.random() * 6; gust(c, u => p(d * half * (u * 2 - 1), Math.sin(u * 11 + ph) * T * 0.8, y + Math.sin(u * 8 + ph) * 0.25), 0.55, 0.45, { life: 0.32, color: lane % 2 ? PALE : MINT }); };
      for (let i = 0; i < 10; i++) { const s = half * ((i + 0.5) / 5 - 1), q = p(s, 0, 0); gust(c, u => [q[0] + nx * Math.sin(u * 3) * 0.3, u * 2.4, q[2] + nz * Math.sin(u * 3) * 0.3], 0.25, 0.3, { delay: i * 0.015 }); dust(c.fx, q, 0.5, 2, '#9fae9a'); leaves(c, q, 2, { up: [3, 6] }); }
      c.fx.shake(0.25, at); let k = 0, n = 0, m = 0;
      return { update(dt) {
        k += dt; while (k > 0.075) { k -= 0.075; sweep(n++ % 4); }
        m += dt; while (m > 0.08) { m -= 0.08; const q = p((Math.random() * 2 - 1) * half, (Math.random() - 0.5) * T, 0); c.fx.burst({ at: up(q, 0.3), n: 1, sprite: 'crescent', color: PALE, color2: TEAL, up: [2, 4], life: 0.45, size: [0.35, 0.6], spin: [8, 14], add: 0.7, a: 0.7, hdr: 1.4 }); if (Math.random() < 0.6) leaves(c, q, 1, { dir: [ux, 0.3, uz], vel: [3, 6] }); }
      }, end() { for (const e of edges) e.kill(0.4); veil.kill(0.4); l.kill(0.3); } };
    },
  },

  tailwind: { // the third wind: three braids orbiting him
    cast(c, _e, h) { const p = h.pos(); for (let i = 0; i < 3; i++) curl(c, p, i * TAU / 3, 6, 1.7, 0.6, 0.1, 2.6, 0.45, 0.3); leaves(c, p, 16, { r: 1, swirl: [3, 6], up: [1, 4] }); dust(c.fx, p, 1, 8, '#9fae9a'); c.fx.light({ at: up(p, 1.4), color: MINT, i: 36, life: 0.45 }); },
    buff(c, h) {
      let t = 0, k = 0; const R = [0, 1, 2].map(i => c.fx.ribbon({ get: () => { const a = t * 7 + i * TAU / 3; return at2(h.pos(), a, 0.8, 0.9 + i * 0.35 + Math.sin(a + i) * 0.4); }, width: 0.28, life: 0.3, color: PALE, color2: MINT, hdr: 1.7, a: 0.9 }));
      return { update(dt) { t += dt; k += dt; if (k > 0.14) { k = 0; const p = h.pos(); leaves(c, p, 1, { r: 0.6, up: [0.5, 1.5] }); c.fx.burst({ at: up(p, 0.15), n: 1, r: 0.3, sprite: 'crescent', color: MINT, size: 0.5, end: 1.4, life: 0.35, a: 0.6 }); } }, end() { for (const r of R) r.kill(); } };
    },
  },

  slipstream: { // distance forgets him
    cast(c, _e, h) { const p = h.pos(); for (const s of [-1, 1]) { c.fx.slash({ at: up(p, 1.1), ang: h.ang + s * 1.5, r: 1.6, w: 0.35, arc: 2.6, dir: s, tilt: s * 0.5, dur: 0.16, life: 0.4, color: WHITE, color2: MINT, hdr: 1.9 }); gust(c, u => at2(p, h.ang + s * (0.4 + u * 2.6), 1.6 - u, 2.4 - u * 2), 0.25, 0.3); } c.fx.light({ at: up(p, 1.4), color: PALE, i: 30, life: 0.4 }); },
    impact(c, e) {
      if (e.kind !== 'blink' || !e.to) return; const a = c.w(e.pos), b = c.w(e.to); tear(c, a, b, 0.45, 0.35);
      c.fx.slash({ at: up(a, 1), ang: 0, r: 0.8, w: 0.18, arc: 3.4, tilt: 0.7, dur: 0.08, life: 0.25, color: PALE, color2: TEAL });
      for (const s of [-1, 1]) c.fx.slash({ at: up(b, 1), ang: Math.atan2(b[0] - a[0], b[2] - a[2]), r: 1.3, w: 0.24, arc: 2.2, dir: s, tilt: s * 0.65, dur: 0.08, life: 0.25, color: WHITE, color2: MINT, hdr: 1.9 });
    },
    buff(c, h, b) {
      let t = 0, k = 0, j = 0; const R = c.m(b.blinkR ?? 290);
      return { update(dt) {
        t += dt; k += dt; j += dt; const p = h.pos();
        if (k > 0.07) { k = 0; for (const s of [-1, 1]) c.fx.slash({ at: up(p, 1.25 + Math.sin(t * 4 + s) * 0.15), ang: h.ang + s * 1.6, r: 1.3, w: 0.36, arc: 1.5, tilt: 0.55 * s, dur: 0.02, life: 0.13, color: WHITE, color2: MINT, hdr: 1.7 }); c.fx.burst({ at: up(p, 0.9), n: 1, r: 0.6, sprite: 'streak', color: MINT, dir: [-Math.sin(h.ang), 0, -Math.cos(h.ang)], cone: 4, vel: [3, 5], life: 0.3, size: 0.09, stretch: 0.14 }); }
        if (j > 0.5) { j = 0; for (let i = 0; i < 3; i++) c.fx.slash({ at: up(p, 0.1), ang: t * 1.3 + i * TAU / 3, r: R, w: 0.14, arc: 0.45, dur: 0.3, life: 0.6, color: MINT, color2: TEAL, a: 0.6 }); }
      } };
    },
  },

  tempest: { // the fourth wind's rematch
    windup(c, e, h) { const p = h.pos(); for (let i = 0; i < 8; i++) curl(c, p, i * TAU / 8, 4, 5.5, 0.4, 0.1, 2.2, Math.max(0.3, e.hitIn), 0.24); leaves(c, p, 30, { r: 4, ring: true, radial: [-7, -4], swirl: [3, 6], up: [1, 3] }); blades(c, h, e.hitIn + 0.4, 0.3); },
    cast(c, _e, h) { c.fx.shake(0.65, h.pos()); },
    zone(c, z) {
      const R = c.m(z.r); let at = c.w(z.pos), t = 0, k = 0, m = 0, g = 0, n = 0;
      const core = c.fx.solid({ type: 'tornado', at, scale: [R * 0.3, 1, R * 0.3], scale1: [R * 0.55, 5.2, R * 0.55], ease: 4, life: 30, color: PALE, color2: TEAL, a: 0.4, add: 0.6, spin: 7 });
      const floor = c.fx.decal({ type: 'vortex', at, r: R, life: Infinity, color: MINT, color2: TEAL, a: 0.35, p: [5, 8, 0], fadeIn: 0.2 });
      const l = c.fx.light({ get: () => up(at, 2), color: MINT, i: 36, r: 12, life: 30 });
      for (let i = 0; i < 6; i++) curl(c, at, i * TAU / 6, 6, 0.4, R, 0.2, 3, 0.45, 0.45, { life: 0.4 }); leaves(c, at, 30, { r: R, swirl: [6, 10], up: [2, 6] }); dust(c.fx, at, R * 0.8, 22, '#9fae9a');
      return { update(dt) {
        t += dt; at = c.w(z.pos); core.set({ at }); floor.set({ at: up(at, 0.04) });
        k += dt; if (k > 0.12) { k = 0; for (let i = 0; i < 3; i++) c.fx.slash({ at: up(at, 0.2), ang: t * 7 + i * TAU / 3, r: R, w: 0.24, arc: 1.1, dur: 0.1, life: 0.2, color: PALE, color2: MINT, hdr: 1.6 }); }
        m += dt; while (m > 0.13) { m -= 0.13; const a0 = Math.random() * TAU, r0 = R * (0.5 + Math.random() * 0.5), y = (n++ % 4) * 0.8, o = at; gust(c, u => { const q = c.w(z.pos); return at2(q ?? o, a0 + u * 5, r0 * (1 - u * 0.5), 0.2 + y + u * 1.4); }, 0.5, 0.2, { life: 0.22, a: 0.75 }); }
        g += dt; while (g > 0.07) { g -= 0.07; leaves(c, at, 1, { r: R, ring: true, radial: [-3, -1.5], swirl: [6, 9], up: [1, 4] }); if (Math.random() < 0.5) c.fx.burst({ at: up(at, 0.15), n: 1, r: R * 0.8, sprite: ['smoke', 'dust'], color: '#9fae9a', color2: '#4a5a50', add: 0, a: 0.35, up: [0.5, 2], swirl: [3, 6], life: 0.7, size: [0.6, 1.1], end: 1.6 }); }
      }, end() { core.kill(0.5); floor.kill(0.5); l.kill(0.4); for (let i = 0; i < 8; i++) curl(c, at, i * TAU / 8, 2, 0.6, R * 1.2, 1.5, 0.2, 0.35, 0.3); leaves(c, at, 30, { r: 0.8, radial: [4, 9], up: [2, 6] }); } };
    },
  },
};
export default v;
