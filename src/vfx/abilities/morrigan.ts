// Morrigan Thornheart: dark plant matter first (vines, thorns, leaves, petals), pink pollen and green light as accents.
import type { AbilityVfx, Vx } from '../types';
import type { V3 } from '../kit';
import { dust } from '../common';

const BARK = '#1e3214', VINE = '#3f6a28', LEAF = '#86b84a', PINK = '#e85fb0', PALE = '#ffd1ec', GREEN = '#7dff8a';
const up = (p: V3, y: number): V3 => [p[0], p[1] + y, p[2]];
const rnd = (a: number, b: number) => a + Math.random() * (b - a);
const lerp = (a: V3, b: V3, k: number): V3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
const bez = (a: V3, m: V3, b: V3, k: number) => lerp(lerp(a, m, k), lerp(m, b, k), k);

const thorns = (c: Vx, at: V3, n: number, life = 0.8) => c.fx.burst({ at, n, r: 0.12, sprite: 'tooth', color: '#3d2a22', color2: BARK, add: 0, size: [0.24, 0.42], end: 0.8, life: [life * 0.7, life], vel: [0.1, 0.4] });
const leaves = (c: Vx, at: V3, n: number, v = 4) => c.fx.burst({ at, n, sprite: ['feather', 'petal'], color: LEAF, color2: VINE, add: 0, radial: [v * 0.3, v], up: [v * 0.3, v * 0.9], life: [0.6, 1.2], size: [0.3, 0.55], end: 0.8, grav: 7, drag: 1.4, spin: [3, 9], turb: 4 });
const petals = (c: Vx, at: V3, n: number, v = 3, r = 0.3) => c.fx.burst({ at, n, r, sprite: 'petal', color: PINK, color2: '#8a2f6a', add: 0, radial: [v * 0.3, v], up: [0.8, v], life: [0.7, 1.4], size: [0.26, 0.46], end: 0.8, grav: 4, drag: 1.6, spin: [2, 7], turb: 5 });
const pollen = (c: Vx, at: V3, n: number, r: number) => c.fx.burst({ at, n, r, sprite: 'glow', color: PALE, color2: PINK, up: [0.3, 1.4], life: [0.5, 1.2], size: [0.06, 0.15], turb: 6, hdr: 1.8 });

/** a living stem: grows along a curve from a to b, stays, then withers from the root */
function vine(c: Vx, a: V3, m: V3, b: V3, grow: number, life: number, w: number, color = VINE) {
  let p: V3 | null = [...a] as V3, nextThorn = 0.25;
  c.fx.ribbon({ get: () => p, width: w * 2.1, life, color: color, color2: BARK, hdr: 1, add: 0, a: 1, taper: 0, style: 3 });
  c.fx.ribbon({ get: () => p && up(p, 0.02), width: w * 0.6, life: life * 0.8, color: LEAF, color2: VINE, hdr: 1, add: 0, taper: 0 });
  c.fx.tick((_dt, t) => { const k = Math.min(1, t / grow); p = bez(a, m, b, k); if (k > nextThorn) { nextThorn += 0.25; thorns(c, p, 1, life * 0.8); } if (k >= 1) { p = null; return false; } });
}
/** a ball thrown in an arc, shedding leaves */
function lob(c: Vx, from: V3, to: V3, dur: number, r: number) {
  const s = c.fx.solid({ type: 'orb', at: from, scale: [r, r * 1.25, r], life: dur + 0.02, color: '#3d5a24', color2: '#a83c7c', hdr: 1, add: 0 });
  c.fx.tick((_dt, t) => { const k = Math.min(1, t / dur), p = lerp(from, to, k); p[1] += Math.sin(k * Math.PI) * 2.4; s.set({ at: p }); if (Math.random() < 0.6) pollen(c, p, 1, 0.1); if (k >= 1) return false; });
}
/** vines burst from the rim of a circle and curl inward */
function cage(c: Vx, at: V3, R: number, n: number, life: number, h: number, w: number) {
  for (let i = 0; i < n; i++) { const a = i / n * 6.283 + rnd(-0.15, 0.15), rr = R * (i % 3 === 2 ? 0.6 : 0.98), from: V3 = [at[0] + Math.sin(a) * rr, 0, at[2] + Math.cos(a) * rr], mid: V3 = [at[0] + Math.sin(a + 0.3) * rr * 1.02, h * rnd(1.1, 1.6), at[2] + Math.cos(a + 0.3) * rr * 1.02], to: V3 = [at[0] + Math.sin(a + 0.8) * rr * 0.45, h * rnd(0.4, 0.8), at[2] + Math.cos(a + 0.8) * rr * 0.45]; vine(c, from, mid, to, rnd(0.14, 0.26), life, w); if (i % 2 === 0) dust(c.fx, from, 0.4, 3, '#5a4a36'); }
}
const edge = (c: Vx, at: V3, R: number, color: string, life: number, a = 0.9) => c.fx.decal({ type: 'ringglow', at, r: R, life, color, hdr: 1, a: a * 0.85, p: [0.035, 0, 0] });

const v: Record<string, AbilityVfx> = {
  'attack:morrigan': {
    windup(c, e, h) { c.fx.burst({ at: h.bone('staff'), n: 6, r: 0.4, ring: true, sprite: 'glow', color: PALE, color2: PINK, radial: [-2.2, -1.2], life: Math.max(0.15, e.hitIn), size: 0.1, hdr: 1.8 }); },
    cast(c, e: any) { const at = up(e.to as V3, 0.1); c.fx.burst({ at, n: 6, sprite: 'tooth', color: '#4a3326', color2: BARK, add: 0, vel: [3, 6], life: [0.15, 0.35], size: [0.16, 0.26] }); leaves(c, at, 5, 3); pollen(c, at, 5, 0.3); },
  },

  briarlash: { // one long thorned whip cracking down the lane
    windup(c, e, h) { c.fx.burst({ at: h.bone('staff'), n: 16, r: 1.3, ring: true, sprite: ['feather', 'petal'], color: LEAF, color2: VINE, add: 0, radial: [-6, -4], life: Math.max(0.2, e.hitIn), size: 0.22, spin: 6 }); },
    cast(c, _e, h) { leaves(c, h.bone('staff'), 10, 3); c.fx.light({ at: h.bone('staff'), color: GREEN, i: 25, life: 0.3 }); },
    projectile(c, p, at, h) {
      const from = h ? h.bone('staff') : up(at(), 1.4); let k = 0, t = 0, px: V3 = from;
      const head = (amp: number, ph: number): V3 | null => { const q = at(), dx = q[0] - from[0], dz = q[2] - from[2], l = Math.hypot(dx, dz) || 1, s = Math.sin(t * 24 + ph) * amp * Math.min(1, t * 6); return [q[0] - dz / l * s, 0.75 + Math.cos(t * 24 + ph) * amp * 0.5, q[2] + dx / l * s]; };
      const a = c.fx.ribbon({ get: () => head(0.4, 0), width: 0.75, life: 0.95, color: VINE, color2: BARK, hdr: 1, add: 0, taper: 0, style: 3 }), b = c.fx.ribbon({ get: () => head(0.65, 2.6), width: 0.34, life: 0.7, color: LEAF, color2: VINE, hdr: 1, add: 0, taper: 0, style: 3 }), g = c.fx.ribbon({ get: () => head(0.4, 0), width: 0.14, life: 0.22, color: GREEN, hdr: 2.2 });
      return { update(dt) { t += dt; k += dt; const q = head(0.4, 0)!; if (k > 0.035) { k = 0; thorns(c, lerp(px, q, 0.5), 2, 0.6); leaves(c, q, 1, 2.5); c.fx.decal({ type: 'scorch', at: [at()[0], 0, at()[2]], r: c.m(p.r), life: 1.4, color: '#14200f', add: 0, a: 0.45 }); px = q; } }, end() { a.kill(); b.kill(); g.kill(); const q = up(at(), 0.8); thorns(c, q, 8, 0.6); leaves(c, q, 14, 4); petals(c, q, 6); } };
    },
  },

  sporeburst: { // a swollen pod splits open
    windup(c, e, h) { lob(c, h.bone('staff'), up(c.w(e.aim), 0.3), Math.max(0.15, e.hitIn), 0.38); },
    impact(c, e) {
      const at = c.w(e.pos), R = c.m(e.r); edge(c, at, R, PINK, 0.8);
      for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; c.fx.slash({ at: up(at, 0.25), ang: a, r: R * 0.55, w: R * 0.3, arc: 0.55, dur: 0.1, life: 0.45, color: '#6a2c55', color2: VINE, hdr: 1, add: 0 }); }
      c.fx.burst({ at: up(at, 0.5), n: 26, r: 0.3, sprite: ['smoke', 'smoke2'], color: '#ee7cc0', color2: '#6a9a44', add: 0.2, hdr: 1, a: 0.8, radial: [R * 1.2, R * 2.6], up: [0.3, 2.4], life: [0.5, 1.1], size: [0.6, 1.2], end: 1.8, drag: 3.2 });
      c.fx.burst({ at: up(at, 0.4), n: 30, sprite: 'dust', color: '#b6ff7a', color2: PINK, radial: [2, R * 3], up: [1, 5], life: [0.4, 1], size: [0.08, 0.18], grav: 7, drag: 1, hdr: 1.6 });
      leaves(c, up(at, 0.4), 12, 6); dust(c.fx, at, R * 0.6, 8); c.fx.light({ at: up(at, 1.4), color: '#ff8ad0', i: 45, r: 10, life: 0.4 }); c.fx.shake(0.3, at);
    },
    zone(c, z) {
      const at = c.w(z.pos), R = c.m(z.r), g = c.fx.decal({ type: 'pool', at, r: R, life: Infinity, color: '#4a6a28', color2: '#c8509a', hdr: 1, add: 0.15, a: 0.4, fadeIn: 0.1 }), ring = edge(c, at, R, '#c8509a', Infinity, 0.6);
      const pods = Array.from({ length: 7 }, (_, i) => { const a = i * 0.9 + rnd(0, 0.5), rr = R * (i ? rnd(0.3, 0.85) : 0), p: V3 = [at[0] + Math.sin(a) * rr, 0.08, at[2] + Math.cos(a) * rr]; return { p, o: c.fx.solid({ type: 'orb', at: p, scale: [0.08, 0.08, 0.08], scale1: [0.34, 0.44, 0.34], life: rnd(1.5, 3.6), color: '#6a3058', color2: '#7a9a3a', hdr: 1, add: 0 }) }; });
      let k = 0, n = 0;
      return { update(dt) { k += dt; if (k > 0.14) { k = 0; const q = pods[n++ % 7].p; c.fx.burst({ at: up(q, 0.3), n: 2, sprite: ['smoke', 'cloud'], color: n % 2 ? '#e070b4' : '#8ab854', color2: '#4a5a34', add: 0.2, hdr: 1, a: 0.65, up: [0.4, 1.2], life: [0.6, 1.1], size: [0.4, 0.8], end: 2 }); pollen(c, up(at, 0.3), 3, R * 0.9); } }, end() { g.kill(0.6); ring.kill(0.3); pods.forEach(q => q.o.kill(0.3)); } };
    },
  },

  strangleroots: { // a cage of roots closes over the circle
    windup(c, e) { const at = c.w(e.aim), R = c.m(150); c.fx.decal({ type: 'cracks', at, r: R * 0.3, r1: R, life: e.hitIn + 0.3, color: '#2a1c10', color2: BARK, add: 0 }); edge(c, at, R, GREEN, e.hitIn + 0.1, 0.6); },
    impact(c, e) { const at = c.w(e.pos), R = c.m(e.r); cage(c, at, R, 14, 2.8, 1.6, 0.3); c.fx.decal({ type: 'shock', at, r: R * 1.05, r1: R * 0.3, life: 0.35, color: GREEN, hdr: 1.8 }); leaves(c, up(at, 0.3), 18, 4); dust(c.fx, at, R * 0.7, 10, '#6a5238'); c.fx.light({ at: up(at, 1.2), color: GREEN, i: 40, r: 10, life: 0.45 }); c.fx.shake(0.35, at); },
    zone(c, z) {
      const at = c.w(z.pos), R = c.m(z.r), d = c.fx.decal({ type: 'roots', at, r: R, life: Infinity, color: '#33241a', color2: '#4f7a34', add: 0, a: 0.85, fadeIn: 0.1 }), ring = edge(c, at, R, GREEN, Infinity, 0.45);
      let k = 0;
      return { update(dt) { k += dt; if (k > 0.3) { k = 0; const m = c.near(at, R); for (const u of m.slice(0, 5)) { const a = rnd(0, 6.28), r = u.r + 0.25; vine(c, [u.pos[0] + Math.sin(a) * r, 0, u.pos[2] + Math.cos(a) * r], [u.pos[0] + Math.sin(a + 2) * r * 1.3, u.h * 0.5, u.pos[2] + Math.cos(a + 2) * r * 1.3], [u.pos[0] + Math.sin(a + 4) * r, u.h * 0.6, u.pos[2] + Math.cos(a + 4) * r], 0.2, 0.55, 0.12); } pollen(c, up(at, 0.2), 4, R); } }, end() { d.kill(0.7); ring.kill(0.3); leaves(c, up(at, 0.4), 10, 2); } };
    },
  },

  pollendaze: { // a soft drifting pink cloud with blossoms circling its rim
    windup(c, e, h) { lob(c, h.bone('staff'), up(c.w(e.aim), 0.6), Math.max(0.15, e.hitIn), 0.22); },
    impact(c, e) { const at = c.w(e.pos), R = c.m(e.r); c.fx.burst({ at: up(at, 0.9), n: 24, r: 0.4, sprite: 'cloud', color: PALE, color2: '#c85a9c', add: 0, a: 0.45, radial: [R, R * 2.4], up: [-0.1, 0.8], life: [0.8, 1.5], size: [0.9, 1.5], end: 1.7, drag: 2.8, spin: [0, 1] }); petals(c, up(at, 0.8), 30, R * 1.6); pollen(c, up(at, 0.6), 30, R * 0.7); c.fx.decal({ type: 'shock', at, r: 0.5, r1: R, life: 0.55, color: PINK, hdr: 1.8 }); c.fx.light({ at: up(at, 1.5), color: '#ff9ad8', i: 35, r: 10, life: 0.5 }); },
    zone(c, z) {
      const at = c.w(z.pos), R = c.m(z.r), ring = edge(c, at, R, PINK, Infinity, 0.7), sw = c.fx.decal({ type: 'vortex', at, r: R, life: Infinity, color: '#ff9ad2', color2: '#8a2f6a', add: 0.6, a: 0.3, spin: 1.2 });
      let a = 0, k = 0;
      return { update(dt) { a += dt * 2.6; k += dt; if (k > 0.07) { k = 0; for (let i = 0; i < 3; i++) { const q = a + i * 2.09; c.fx.burst({ at: [at[0] + Math.sin(q) * R * 0.92, 0.5 + Math.sin(q * 3) * 0.3, at[2] + Math.cos(q) * R * 0.92], n: 1, sprite: 'petal', color: PINK, color2: PALE, add: 0, size: 0.28, life: 0.6, up: 0.4, spin: 5 }); } if (Math.random() < 0.5) c.fx.burst({ at: up(at, 0.7), n: 1, r: R * 0.8, sprite: 'cloud', color: '#e890c0', add: 0, a: 0.25, life: 1, size: [0.9, 1.4], up: 0.2 }); for (const u of c.near(at, R).slice(0, 8)) if (Math.random() < 0.25) c.fx.burst({ at: up(u.pos, u.h + 0.25), n: 1, sprite: 'swirl', color: PALE, color2: PINK, size: 0.4, life: 0.45, spin: 8, hdr: 1.5 }); } }, end() { ring.kill(0.4); sw.kill(0.5); petals(c, up(at, 0.6), 10, 2, R * 0.6); } };
    },
  },

  lifebloom: { // hungry vines reach to everything near and drink
    cast(c, _e, h) { const at = h.pos(); cage(c, at, 1.3, 7, 1.1, 1.4, 0.16); petals(c, up(at, 1.6), 24, 3.5); c.fx.decal({ type: 'sun', at, r: 0.5, r1: 2.4, life: 0.7, color: PINK, color2: GREEN, hdr: 1.6 }); c.fx.light({ at: up(at, 1.5), color: GREEN, i: 40, life: 0.5 }); },
    buff(c, h) {
      const R = c.m(185), ring = c.fx.decal({ type: 'ringglow', at: h.pos(), r: R, life: Infinity, color: '#5fcf6a', a: 0.65, p: [0.035, 0, 0] }); let k = 0, m = 0;
      return { update(dt) { const p = h.pos(); ring.set({ at: up(p, 0.05) }); k += dt; m += dt; if (k > 0.42) { k = 0; for (const u of c.near(p, R).slice(0, 5)) { const from: V3 = [p[0], 0.15, p[2]], to = up(u.pos, u.h * 0.5), mid = lerp(from, to, 0.5); mid[0] += rnd(-0.8, 0.8); mid[2] += rnd(-0.8, 0.8); mid[1] = 0.1; vine(c, from, mid, to, 0.16, 0.9, 0.24); c.fx.burst({ at: to, n: 4, sprite: 'glow', color: GREEN, color2: PINK, vel: [0.5, 2], life: 0.7, size: 0.17, toward: () => up(h.pos(), 1.1), pull: 1.6, hdr: 2 }); } } if (m > 0.2) { m = 0; c.fx.burst({ at: up(p, 0.1), n: 1, r: 0.9, sprite: 'petal', color: PINK, color2: PALE, add: 0, up: [0.6, 1.4], life: 0.9, size: 0.24, spin: 4 }); } }, end() { ring.kill(0.3); petals(c, up(h.pos(), 1), 8, 2); } };
    },
  },

  thornskin: { // bark slams shut around her, thorns out
    cast(c, _e, h) { const at = h.pos(); c.fx.burst({ at: up(at, 1), n: 24, r: 2, ring: true, sprite: 'shard', color: '#5a4430', color2: '#2a1e14', add: 0, radial: [-8, -6], life: 0.24, size: [0.25, 0.45], end: 1 }); c.fx.after(0.2, () => { const p = h.pos(); for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283; c.fx.burst({ at: up(p, 0.9), n: 1, sprite: 'tooth', color: '#6a4c32', color2: BARK, add: 0, dir: [Math.sin(a), 0.15, Math.cos(a)], cone: 1, vel: [6, 7], drag: 7, life: 0.55, size: 0.35, end: 0.9, stretch: 0.12 }); } edge(c, p, 1.5, GREEN, 0.4); dust(c.fx, p, 0.9, 8, '#5a4a36'); }); h.tint([0.2, 0.32, 0.12], 0.6, 0.6); },
    buff(c, h) {
      let a = 0, k = 0, on = true;
      const wreath = c.fx.decal({ type: 'ringglow', at: h.pos(), r: 1.35, life: Infinity, color: '#6a4a2a', add: 0, a: 0.85, p: [0.16, 0, 0] });
      let s = 0;
      const spikes = () => { const p = h.pos(); for (let i = 0; i < 12; i++) { const q = i / 12 * 6.283 + a * 0.15, d: V3 = [Math.sin(q), 0.25, Math.cos(q)]; c.fx.burst({ at: [p[0] + d[0] * 1.3, p[1] + 0.25, p[2] + d[2] * 1.3], n: 1, sprite: 'shard', color: '#d8e8a0', color2: '#7a9a4a', add: 0.15, hdr: 1, dir: d, cone: 1, vel: 0.7, size: 0.55, end: 0.9, life: 0.32 }); } };
      const orbit = (i: number): V3 | null => { if (!on) return null; const p = h.pos(), q = a + i * 3.14; return [p[0] + Math.sin(q) * 1.25, p[1] + 0.7 + Math.sin(q * 1.5 + i) * 0.5, p[2] + Math.cos(q) * 1.25]; };
      const rs = [0, 1].map(i => c.fx.ribbon({ get: () => orbit(i), width: 0.3, life: 0.45, color: '#86b84a', color2: '#4a3020', hdr: 1, add: 0, taper: 0, style: 3 }));
      return { update(dt) { wreath.set({ at: up(h.pos(), 0.05) }); a += dt * 4.5; k += dt; s += dt; if (s > 0.24) { s = 0; spikes(); } h.tint([0.2, 0.32, 0.12], 0.45, 0.2); if (k > 0.09) { k = 0; for (let i = 0; i < 2; i++) { const q = orbit(i); if (q) thorns(c, q, 1, 0.3); } } }, end() { on = false; wreath.kill(0.4); rs.forEach(r => r.kill()); c.fx.burst({ at: up(h.pos(), 1), n: 14, sprite: 'shard', color: '#5a4430', add: 0, radial: [1, 3], up: [1, 3], grav: 12, life: 0.7, size: 0.22 }); } };
    },
  },

  gardenofteeth: { // three seeds, three eruptions of jaws
    windup(c, e, h) { const at = c.w(e.aim), from = h.bone('staff'); for (let i = 0; i < 3; i++) { const q: V3 = [at[0] + c.m((i - 1) * 230), 0.15, at[2] + c.m(i % 2 ? -26 : 10)]; lob(c, from, q, Math.max(0.2, e.hitIn), 0.28); c.fx.decal({ type: 'cracks', at: q, r: 0.3, r1: 1.8, delay: e.hitIn * 0.6, life: e.hitIn * 0.4 + 0.2, color: '#2a1c10', add: 0 }); } c.fx.burst({ at: from, n: 30, r: 2.2, ring: true, sprite: 'petal', color: PINK, color2: VINE, add: 0, radial: [-6, -4], life: Math.max(0.3, e.hitIn), size: 0.24, spin: 6 }); },
    cast(c, e) {
      const at = c.w(e.aim);
      for (let i = 0; i < 3; i++) { const q: V3 = [at[0] + c.m((i - 1) * 230), 0, at[2] + c.m(i % 2 ? -26 : 10)], R = c.m(60); cage(c, q, R * 1.2, 8, 1.8, 1.8, 0.26); c.fx.decal({ type: 'roots', at: q, r: R * 1.6, life: 11, color: '#33241a', color2: '#4f7a34', add: 0, a: 0.8, fadeOut: 1.5 }); edge(c, q, R, GREEN, 0.9); c.fx.burst({ at: up(q, 0.1), n: 16, r: 0.6, sprite: 'shard', color: '#4a3524', color2: '#2a1e14', add: 0, radial: [1, 4], up: [3, 8], grav: 16, life: [0.6, 1.1], size: [0.15, 0.35], bounce: true, spin: 8 }); leaves(c, up(q, 0.5), 16, 6); petals(c, up(q, 1.2), 14, 4); pollen(c, up(q, 0.8), 14, 0.8); dust(c.fx, q, 1, 10, '#5a4a36'); }
      c.fx.light({ at: up(at, 2), color: GREEN, i: 80, r: 15, life: 0.6 }); c.fx.shake(0.65, at);
    },
  },
};
export default v;
