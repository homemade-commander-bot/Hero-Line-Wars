// Ser Baldric: honest sunlit steel. Real shields and a real banner, a sword and a sunrise drawn in light, over stone chips and dust.
import type { AbilityVfx, Vx } from '../types';
import type { V3 } from '../kit';
import { dust, rubble, shock, healFx } from '../common';

const GOLD = '#e3b341', SUN = '#ffd86b', WARM = '#fff0c8', STEEL = '#8d99b8', BLUE = '#4a6fc0', up = (p: V3, y: number): V3 => [p[0], p[1] + y, p[2]];
const line = (c: Vx, from: V3, to: V3, width: number, color: string, life: number, hdr = 1.6) => c.fx.beam({ from, to, width, color, color2: color, hdr, life });
/** the old order's shield springs out of the road, stands its ground for a breath, and sinks away in light */
const wall = (c: Vx, at: V3, yaw: number, scale: number, hold: number, delay = 0) => c.fx.after(delay, () => {
  let t = 0; const deep = -2.1 * scale; dust(c.fx, at, 0.5, 4, '#a8966e');
  c.fx.prop('p_shield', { at: [at[0], deep, at[2]], yaw, scale, life: hold + 0.42, fade: 0.2, up(i, dt) { t += dt; const a = Math.min(1, t / 0.1), b = Math.max(0, Math.min(1, (t - 0.1) / 0.16)), out = Math.max(0, (t - 0.12 - hold) / 0.3); i.at[1] = deep * (1 - a) + Math.sin(b * Math.PI) * 0.22 * scale - out * out * 1.2 * scale; i.pitch = -0.12 * a + Math.sin(b * Math.PI) * 0.1; i.flash = Math.max(0, 0.9 - t * 5); } });
});
const chips = (c: Vx, at: V3, r: number, n: number) => { rubble(c.fx, at, n, 6, '#9a948a'); dust(c.fx, at, r, n, '#a8966e'); };
const glints = (c: Vx, at: V3, r: number, n: number) => c.fx.burst({ at: up(at, 0.4), n, r, sprite: ['spark', 'star'], color: WARM, color2: GOLD, up: [1, 4], life: [0.3, 0.8], size: [0.1, 0.24], grav: 4, hdr: 2 });

const v: Record<string, AbilityVfx> = {
  'attack:baldric': {
    windup(c, e, h) { c.fx.after(Math.max(0, e.hitIn - 0.09), () => c.fx.trail({ get: () => h.tip('sword'), dur: 0.2, life: 0.14, color: WARM, color2: STEEL, hdr: 1.8 })); },
    cast(c, e: any) { const at = e.to as V3; c.fx.burst({ at, n: 6, sprite: 'spark', color: WARM, color2: GOLD, vel: [2, 5], life: [0.12, 0.3], size: [0.08, 0.16], hdr: 2.4 }); },
  },

  shieldbreaker: { // one broad crescent; the stone splits in three spokes
    windup(c, e, h) { c.fx.trail({ get: () => h.tip('sword'), dur: e.hitIn + 0.3, life: 0.22, color: WARM, color2: GOLD, hdr: 2.2 }); c.fx.burst({ at: up(h.pos(), 1.2), n: 12, r: 1.4, ring: true, sprite: 'glow', color: SUN, radial: [-5, -3], life: e.hitIn, size: 0.16 }); },
    impact(c, e) {
      const at = c.w(e.pos), r = c.m(e.r), arc = e.arc ?? 2.2, yaw = Math.PI / 2 - (e.ang ?? 0);
      c.fx.slash({ at: up(at, 0.9), ang: yaw, r, w: r * 0.42, arc, dur: 0.12, life: 0.36, color: WARM, color2: GOLD, hdr: 2.2 });
      c.fx.slash({ at: up(at, 0.25), ang: yaw, r: r * 0.97, w: r * 0.16, arc: arc * 1.05, dur: 0.16, life: 0.5, color: SUN, color2: GOLD, hdr: 1.5, a: 0.8 });
      c.fx.burst({ at: up(at, 0.8), n: 26, sprite: ['streak', 'spark'], color: WARM, color2: GOLD, dir: [Math.sin(yaw), 0.12, Math.cos(yaw)], cone: arc * 0.5, vel: [r * 2.4, r * 4], drag: 4, life: [0.2, 0.4], size: [0.1, 0.2], stretch: 0.06, hdr: 2.2 });
      for (let i = -1; i <= 1; i++) { const a = yaw + i * arc * 0.33, q: V3 = [at[0] + Math.sin(a) * r * 0.7, at[1], at[2] + Math.cos(a) * r * 0.7]; c.fx.decal({ type: 'cracks', at: q, r: r * 0.3, life: 2.2, color: '#2a241c', color2: '#2a241c', add: 0, fadeOut: 1 }); chips(c, q, 0.8, 7); }
      c.fx.light({ at: up(at, 1.4), color: SUN, i: 45, r: 9, life: 0.35 }); c.fx.shake(0.35, at); c.fx.hitstop(45);
    },
  },

  oathstrike: { // a sword of light drops point first and leaves the oath-seal
    windup(c, e, h) { c.fx.burst({ at: up(h.pos(), 1.5), n: 16, r: 1.5, ring: true, sprite: 'spark', color: WARM, radial: [-5, -3], life: e.hitIn, size: 0.14, hdr: 2.2 }); h.tint([1, 0.85, 0.4], 0.5, e.hitIn + 0.2); },
    impact(c, e) {
      const at = c.w(e.pos), y = c.fx; const P = (x: number, h: number): V3 => [at[0] + x, h, at[2]];
      line(c, P(0, 5.4), P(0, 0.1), 0.5, WARM, 0.55, 2.2); line(c, P(-1.1, 4.2), P(1.1, 4.2), 0.28, GOLD, 0.55, 2); line(c, P(0, 5.4), P(0, 6.2), 0.2, GOLD, 0.55);
      y.decal({ type: 'sun', at, r: 1.9, r1: 1.6, life: 1.3, color: GOLD, color2: WARM, hdr: 1.7, spin: 0.6, fadeOut: 0.6 }); shock(y, at, c.m(115), WARM, { life: 0.4 }); y.decal({ type: 'cracks', at, r: c.m(105), life: 1.8, color: GOLD, color2: '#3a2a12', hdr: 1.8, add: 0.5, fadeOut: 1 }); chips(c, at, 1, 14); glints(c, at, 0.6, 16);
      y.light({ at: up(at, 1.6), color: SUN, i: 55, r: 9, life: 0.4 }); y.shake(0.35, at); y.hitstop(60);
    },
  },

  rampart: { // a wall of shields springs up on the exact edge
    windup(c, e, h) { c.fx.trail({ get: () => h.tip('sword'), dur: e.hitIn, life: 0.18, color: WARM, color2: STEEL }); c.fx.burst({ at: up(h.pos(), 0.2), n: 14, r: 2, ring: true, sprite: 'dust', color: '#b0a080', add: 0, radial: [-4, -2], life: e.hitIn, size: 0.4 }); },
    impact(c, e) {
      const at = c.w(e.pos), r = c.m(e.r);
      for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283; wall(c, [at[0] + Math.sin(a) * r * 0.94, 0, at[2] + Math.cos(a) * r * 0.94], a, 1.05, 0.55, (i % 2) * 0.05); }
      c.fx.decal({ type: 'ringglow', at, r, life: 0.9, color: STEEL, hdr: 1.6, fadeOut: 0.5 }); shock(c.fx, at, r, '#c9d4ee', { w: 1.4 });
      c.fx.decal({ type: 'cracks', at, r: r * 0.6, life: 2.5, color: '#2a2620', color2: '#2a2620', add: 0, fadeOut: 1 }); chips(c, at, r, 24);
      c.fx.light({ at: up(at, 1.6), color: '#c9d4ff', i: 55, r: 11, life: 0.45 }); c.fx.shake(0.45, at); c.fx.hitstop(50);
    },
  },

  bannervale: {
    windup(c, e, h) { c.fx.burst({ at: up(h.pos(), 1.4), n: 10, r: 1, ring: true, sprite: 'glow', color: GOLD, radial: [-3, -2], life: e.hitIn, size: 0.16 }); },
    zone(c, z) {
      const at = c.w(z.pos), R = c.m(z.r);
      const d = c.fx.decal({ type: 'ringglow', at, r: R, life: Infinity, color: GOLD, hdr: 1.5, a: 0.7, fadeIn: 0.2 }), d2 = c.fx.decal({ type: 'sun', at, r: R * 0.5, life: Infinity, color: BLUE, color2: GOLD, a: 0.45, spin: 0.25, fadeIn: 0.3 });
      shock(c.fx, at, R, SUN); chips(c, at, 1.2, 14); c.fx.shake(0.25, at);
      let ft = 0; const flag = c.fx.prop('env_banner_d', { at: [at[0], 7, at[2]], yaw: 0.1, scale: 1, life: 1e9, up(i, dt) { ft += dt; const f = Math.min(1, ft / 0.13), sh = Math.max(0, ft - 0.13); i.at[1] = 7 * (1 - f * f) - 0.25 * f; i.roll = Math.exp(-sh * 7) * Math.sin(sh * 34) * 0.09 * f + Math.sin(ft * 1.7) * 0.025; i.yaw = 0.1 + Math.sin(ft * 1.1) * 0.07; } });
      const l = c.fx.light({ at: up(at, 2.5), color: SUN, i: 16, r: 8, life: 30 }); let m = 0;
      return { update(dt) { m += dt; if (m > 0.12) { m = 0; c.fx.burst({ at: up(at, 0.15), n: 1, r: R * 0.9, sprite: 'spark', color: WARM, color2: GOLD, up: [0.6, 1.6], life: [0.5, 1], size: [0.1, 0.18] }); } }, end() { d.kill(0.5); d2.kill(0.5); l.kill(0.4); flag.kill(0.35); } };
    },
  },

  aegisdawn: { // a steel-and-gold bubble with three small shields circling; bursts as a sunflare
    cast(c, _e, h) { const at = h.pos(); c.fx.solid({ type: 'column', at, scale: [1.1, 3, 1.1], scale1: [1.6, 1.2, 1.6], life: 0.4, color: WARM, color2: GOLD, a: 0.7 }); glints(c, at, 0.9, 16); c.fx.light({ at: up(at, 1.5), color: WARM, i: 35, life: 0.4 }); },
    buff(c, h) {
      const s = c.fx.solid({ type: 'bubble', at: up(h.pos(), 1), scale: [1.25, 1.35, 1.25], life: Infinity, color: SUN, color2: WARM, a: 0.4, hdr: 1.4, fadeIn: 0.2 }); let a = 0;
      const ring = [0, 1, 2].map(n => c.fx.prop('p_shield', { at: up(h.pos(), 0.5), scale: 0.5, life: 1e9, up(i) { const q = a + n * 2.094, p = h.pos(); i.at[0] = p[0] + Math.sin(q) * 1.45; i.at[1] = p[1] + 0.62 + Math.sin(a * 2 + n) * 0.08; i.at[2] = p[2] + Math.cos(q) * 1.45; i.yaw = q; i.pitch = -0.2; } }));
      return { update(dt) { const p = h.pos(); s.set({ at: up(p, 1) }); a += dt * 1.8; }, end() { s.kill(0.15); ring.forEach(q => q.kill(0.2)); } };
    },
    impact(c, e) {
      const at = c.w(e.pos), r = c.m(e.r);
      c.fx.decal({ type: 'sun', at, r: r * 0.3, r1: r, life: 0.7, color: SUN, color2: WARM, hdr: 1.8 }); c.fx.decal({ type: 'ringglow', at, r, life: 0.8, color: GOLD, hdr: 1.7, fadeOut: 0.5 });
      for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; line(c, [at[0] + Math.sin(a) * 0.9, 0.7, at[2] + Math.cos(a) * 0.9], [at[0] + Math.sin(a) * r, 0.25, at[2] + Math.cos(a) * r], 0.18, WARM, 0.25, 1.8); }
      dust(c.fx, at, r, 18, '#c8a860'); c.fx.light({ at: up(at, 1.6), color: SUN, i: 65, r: 11, life: 0.4 }); c.fx.shake(0.35, at);
    },
  },

  vigor: { // warm white prayer-ribbons climb him; fetters break off
    cast(c, _e, h) {
      let t = 0; const rib = [0, 1].map(i => c.fx.ribbon({ get: () => { const p = h.pos(), a = t * 10 + i * 3.14; return [p[0] + Math.sin(a) * 0.85, p[1] + 0.1 + t * 2.8, p[2] + Math.cos(a) * 0.85]; }, width: 0.22, life: 0.35, color: '#ffffff', color2: SUN, hdr: 2 }));
      c.fx.tick(dt => { t += dt; if (t > 0.9) { rib.forEach(r => r.kill()); return false; } return true; });
      c.fx.burst({ at: up(h.pos(), 1), n: 14, r: 0.5, sprite: 'shard', color: STEEL, color2: '#4a4e60', add: 0, radial: [3, 6], up: [2, 4], grav: 14, life: [0.4, 0.8], size: [0.1, 0.22], spin: [4, 10] });
      healFx(c.fx, h.pos(), WARM); shock(c.fx, h.pos(), 2.2, '#ffffff'); c.fx.light({ get: () => up(h.pos(), 1.6), color: WARM, i: 30, life: 0.8 }); h.tint([1, 0.95, 0.75], 0.55, 0.7);
    },
    buff(c, h) { let k = 0; return { update(dt) { k += dt; if (k > 0.07) { k = 0; c.fx.burst({ at: up(h.pos(), 0.15), n: 1, r: 0.5, sprite: 'spark', color: WARM, color2: GOLD, up: [0.8, 2], life: [0.3, 0.6], size: [0.1, 0.18] }); } } }; },
  },

  colossus: { // sunrise: the disc climbs behind him with its rays
    windup(c, e, h) { c.fx.burst({ at: up(h.pos(), 1.2), n: 50, r: 3.5, ring: true, sprite: ['glow', 'spark'], color: SUN, color2: WARM, radial: [-7, -4], life: Math.max(0.3, e.hitIn), size: 0.2, hdr: 2.2 }); c.fx.decal({ type: 'rune', at: h.pos(), r: 3, r1: 2, life: e.hitIn + 0.3, color: GOLD, spin: 1.2 }); h.heat(0.7, e.hitIn + 0.5); },
    cast(c, _e, h) {
      const at = h.pos(); c.fx.solid({ type: 'column', at, scale: [1.2, 9, 1.2], scale1: [2.6, 6.5, 2.6], life: 0.9, color: SUN, color2: GOLD, hdr: 1.3, a: 0.7, fadeOut: 0.6 }); c.fx.solid({ type: 'dome', at, scale: [1, 1, 1], scale1: [5.5, 2.6, 5.5], life: 0.45, color: SUN, hdr: 1.3, a: 0.8 });
      for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283 + 0.2; c.fx.beam({ from: [at[0] + Math.sin(a) * 1.4, 0.15, at[2] + Math.cos(a) * 1.4], to: [at[0] + Math.sin(a) * (i % 2 ? 4 : 5.6), 0.15, at[2] + Math.cos(a) * (i % 2 ? 4 : 5.6)], width: 0.3, color: i % 2 ? GOLD : SUN, hdr: 1.4, life: 0.5, a: 0.8, fade: 0.35 }); } // sunrise, seen from above
      c.fx.decal({ type: 'sun', at, r: 1, r1: 5.5, life: 0.9, color: GOLD, color2: WARM, hdr: 1.1, a: 0.55, spin: 0.4, fadeOut: 0.5 }); shock(c.fx, at, 6, SUN, { life: 0.6, w: 1.2 }); chips(c, at, 3, 34); glints(c, at, 2.5, 34); c.fx.light({ at: up(at, 3.4), color: SUN, i: 70, r: 15, life: 1.2 }); c.fx.shake(0.75, at);
    },
    buff(c, h) {
      const d = c.fx.decal({ type: 'aura', at: h.pos(), r: 2, life: Infinity, color: GOLD, color2: WARM, a: 0.3 }), l = c.fx.light({ get: () => up(h.pos(), 3.2), color: SUN, i: 16, r: 8, life: 60 }); let k = 0;
      return { update(dt) { const p = h.pos(); d.set({ at: up(p, 0.05) }); h.tint([1, 0.72, 0.22], 0.55, 0.2); h.heat(0.08, 0.2); k += dt; if (k > 0.08) { k = 0; c.fx.burst({ at: up(p, 0.5 + Math.random() * 2.5), n: 1, r: 0.8, sprite: 'star', color: WARM, color2: GOLD, up: 0.8, life: 0.5, size: [0.15, 0.3], hdr: 2 }); } }, end() { d.kill(0.5); l.kill(0.4); } };
    },
  },
};
export default v;
