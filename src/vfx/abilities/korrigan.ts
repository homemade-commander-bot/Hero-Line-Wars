// Korrigan, king of the sewers: sickly gas, brown smoke, grease, splashes, scratches and a great many rats. Nothing here is magic.
import type { AbilityVfx, Vx } from '../types';
import type { V3 } from '../kit';
import { dust } from '../common';

const BILE = '#b8e35c', SICK = '#9acd32', MUD = '#4a3b26', DARK = '#241c12', OLIVE = '#6a7a3a', RUST = '#a8602e';
const up = (p: V3, y: number): V3 => [p[0], p[1] + y, p[2]];
const rnd = (a: number, b: number) => a + Math.random() * (b - a);

const splash = (c: Vx, at: V3, n: number, v = 4, col = SICK) => c.fx.burst({ at, n, sprite: 'drop', color: col, color2: '#3d4a12', add: 0.15, hdr: 1, radial: [v * 0.2, v * 0.8], up: [v * 0.4, v], grav: 15, life: [0.3, 0.7], size: [0.1, 0.22], stretch: 0.04, end: 0.6 });
const smoke = (c: Vx, at: V3, n: number, r: number, col = '#5a4628', a = 0.55, size = 0.9) => c.fx.burst({ at, n, r, sprite: ['smoke', 'cloud'], color: col, color2: DARK, add: 0.12, hdr: 1, a: Math.min(0.9, a * 1.5), radial: [0.3, 1.6], up: [0.3, 1.2], life: [0.6, 1.3], size: [size * 0.6, size * 1.2], end: 1.8, drag: 2, spin: [0, 1] });
const stain = (c: Vx, at: V3, r: number, life = 2.5, col = '#2a2410', a = 0.7) => c.fx.decal({ type: 'splat', at, r, life, color: col, color2: '#4a5218', add: 0, a, fadeOut: life * 0.4 });
const scratch = (c: Vx, at: V3, r: number, yaw: number, life = 1.2) => { c.fx.decal({ type: 'claw', at, r, yaw, life, color: '#14100a', color2: MUD, add: 0, a: 0.9 }); c.fx.decal({ type: 'claw', at, r, yaw, life: 0.2, color: '#e8f0b0', hdr: 1.6 }); };
const FUR: [number, number, number, number] = [0.42, 0.3, 0.17, 0.3];
/** one rat that runs in a straight line, hopping, and fades */
const rat = (c: Vx, from: V3, ang: number, speed: number, life: number, scale = 1.3) => c.fx.prop('rat', { at: from, yaw: ang, vel: [Math.sin(ang) * speed, 0, Math.cos(ang) * speed], life, fade: 0.15, scale: scale * rnd(1, 1.4), clip: 'walk', rate: 1.6, tint: FUR });
const scurry = (c: Vx, at: V3, n: number, speed = 6, life = 0.7) => { for (let i = 0; i < n; i++) { const a = i / n * 6.283 + rnd(-0.3, 0.3); rat(c, at, a, speed * rnd(0.6, 1.2), life * rnd(0.7, 1.2)); } };

const v: Record<string, AbilityVfx> = {
  'attack:korrigan': {
    windup(c, e: any, h) { const w = e.n % 2 ? 'knife.L' : 'knife.R'; c.fx.after(Math.max(0, e.hitIn - 0.08), () => c.fx.trail({ get: () => h.tip(w), dur: 0.16, life: 0.12, color: '#e0e6c0', color2: RUST, hdr: 1.3 })); },
    cast(c, e: any) { const at = e.to as V3; c.fx.slash({ at, ang: rnd(0, 6.28), r: 0.7, w: 0.14, arc: 1.5, tilt: 0.7, dur: 0.05, life: 0.18, color: '#f0f4c8', color2: RUST, hdr: 1.4 }); splash(c, at, 4, 3); },
  },

  festeringfan: { // three rusty knives, dripping
    cast(c, e, h) { const a = Math.atan2(e.aim.x - e.pos.x, e.aim.y - e.pos.y); c.fx.slash({ at: up(h.pos(), 1), ang: a, r: 1.3, w: 0.3, arc: 1.8, dur: 0.07, life: 0.22, color: '#e8ecc0', color2: RUST, hdr: 1.4 }); splash(c, up(h.pos(), 1), 8, 3); },
    projectile(c, _p, at) {
      const q = (): V3 => { const p = at(); return [p[0], 0.9, p[2]]; };
      const r = c.fx.ribbon({ get: q, width: 0.4, life: 0.22, color: '#d8d8b0', color2: RUST, hdr: 1.2 }), g = c.fx.ribbon({ get: () => up(q(), -0.08), width: 0.26, life: 0.55, color: SICK, color2: '#3d4a12', hdr: 1, add: 0.1 }); let k = 0, a = 0;
      return { update(dt) { k += dt; a += dt * 30; const p = q(); c.fx.slash({ at: p, ang: a, r: 0.6, w: 0.22, arc: 2, dur: 0.02, life: 0.06, color: '#e8e4c0', color2: RUST, hdr: 1.3 }); if (k > 0.05) { k = 0; c.fx.burst({ at: p, n: 1, sprite: 'drop', color: BILE, color2: OLIVE, add: 0.2, grav: 9, life: 0.45, size: 0.17 }); c.fx.burst({ at: p, n: 1, sprite: 'smoke', color: OLIVE, add: 0, a: 0.4, life: 0.5, size: 0.35, end: 2 }); } }, end() { r.kill(); g.kill(); const p = q(); splash(c, p, 8, 3); stain(c, [p[0], 0, p[2]], 0.5, 1.6); } };
    },
  },

  gutterlunge: { // a low dirty streak with rats in its wake
    windup(c, e, h) { dust(c.fx, h.pos(), 0.7, 8, '#6a5a3c'); for (const w of ['knife.L', 'knife.R']) c.fx.trail({ get: () => h.tip(w), dur: e.hitIn + 0.4, life: 0.18, color: '#e8ecc0', color2: RUST, hdr: 1.4 }); },
    impact(c, e, h) {
      const at = c.w(e.pos);
      if (e.kind === 'dashend') { for (const s of [-1, 1]) c.fx.slash({ at: up(at, 0.9), ang: (h?.ang ?? 0) + s * 0.4, r: 1.5, w: 0.3, arc: 2.2, dir: s, tilt: s * 0.6, dur: 0.06, life: 0.25, color: '#f4f8d0', color2: RUST, hdr: 1.6 }); splash(c, up(at, 0.6), 12, 5); return; }
      if (e.kind !== 'dashline' || !e.to) return;
      const to = c.w(e.to), dx = to[0] - at[0], dz = to[2] - at[2], L = Math.hypot(dx, dz) || 1, yaw = Math.atan2(dx, dz), W = c.m(e.r);
      c.fx.decal({ type: 'haze', at, w: W * 1.5, len: L, yaw, life: 0.9, color: '#5a5a20', color2: DARK, add: 0, a: 0.8, p: [0.4, 5, 0] });
      for (let i = 1; i <= 4; i++) { const k = i / 4.4, p: V3 = [at[0] + dx * k, 0, at[2] + dz * k]; c.fx.after(i * 0.035, () => { scratch(c, p, W, yaw + rnd(-0.3, 0.3)); smoke(c, up(p, 0.2), 4, W * 0.5); splash(c, up(p, 0.3), 4, 3); }); }
      for (let i = 0; i < 10; i++) rat(c, [at[0] + dx * rnd(0, 0.5) + rnd(-W, W) * 0.7, 0, at[2] + dz * rnd(0, 0.5)], yaw + rnd(-0.15, 0.15), rnd(6, 10), rnd(0.4, 0.7));
      c.fx.light({ at: up(to, 1), color: BILE, i: 20, life: 0.25 }); c.fx.shake(0.25, at);
    },
  },

  ratswarm: { // a boiling carpet of subjects that goes where he points
    windup(c, _e, h) { c.fx.burst({ at: up(h.pos(), 1.7), n: 3, sprite: 'note', color: BILE, up: 1.2, life: 0.6, size: 0.35, turb: 3, hdr: 1.4 }); scurry(c, h.pos(), 6, 4, 0.45); },
    zone(c, z) {
      const R = c.m(z.r), first = c.w(z.pos), mud = c.fx.decal({ type: 'splat', at: first, r: R, life: Infinity, color: '#2e2414', color2: '#4a4420', add: 0, a: 0.6, fadeIn: 0.15 }), ring = c.fx.decal({ type: 'ringglow', at: first, r: R, life: Infinity, color: '#c0b070', a: 0.55, p: [0.045, 0, 0] });
      const rats = Array.from({ length: 28 }, (_, i) => { const rr = R * 0.92 * Math.sqrt((i + 0.5) / 28), w = (i % 4 ? 1 : -1) * rnd(3.5, 5) / Math.max(0.7, rr); let a = i * 2.4; return c.fx.prop('rat', { at: first, life: 60, fade: 0.2, scale: rnd(1.5, 2), tint: FUR, clip: 'walk', rate: rnd(1.3, 2), up: (p, dt) => { a += w * dt; const o = c.w(z.pos), q = rr + Math.sin(a * 3 + i) * 0.15; p.at[0] = o[0] + Math.sin(a) * q; p.at[1] = Math.abs(Math.sin(a * 5 + i)) * 0.08; p.at[2] = o[2] + Math.cos(a) * q; p.yaw = a + (w > 0 ? 1.57 : -1.57); } }); });
      scurry(c, first, 10, 5, 0.4); let k = 0;
      return { update(dt) { const at = c.w(z.pos); mud.set({ at: up(at, 0.04) }); ring.set({ at: up(at, 0.06) }); k += dt; if (k > 0.12) { k = 0; smoke(c, up(at, 0.1), 1, R * 0.8, '#6a5836', 0.4, 0.6); c.fx.burst({ at: up(at, 0.3), n: 2, r: R * 0.85, sprite: 'tooth', color: '#e8e0c0', add: 0.2, up: [0.5, 1.5], life: 0.25, size: 0.13 }); } }, end() { mud.kill(0.8); ring.kill(0.3); rats.forEach(r => r.kill(0.25)); scurry(c, c.w(z.pos), 12, 7, 0.55); } };
    },
  },

  chokingsmog: { // a smashed bottle and a low rolling stink
    windup(c, e, h) {
      const from = up(h.pos(), 1.4), to = up(c.w(e.aim), 0.2), dur = Math.max(0.15, e.hitIn), s = c.fx.solid({ type: 'orb', at: from, scale: [0.2, 0.3, 0.2], life: dur, color: '#4a6a1c', color2: BILE, hdr: 1, add: 0 });
      c.fx.tick((_d, t) => { const k = Math.min(1, t / dur), p: V3 = [from[0] + (to[0] - from[0]) * k, from[1] + (to[1] - from[1]) * k + Math.sin(k * Math.PI) * 2.2, from[2] + (to[2] - from[2]) * k]; s.set({ at: p, yaw: t * 14 }); c.fx.burst({ at: p, n: 1, sprite: 'smoke', color: OLIVE, add: 0, a: 0.4, size: 0.3, life: 0.35 }); if (k >= 1) return false; });
    },
    zone(c, z) {
      const at = c.w(z.pos), R = c.m(z.r), g = c.fx.decal({ type: 'pool', at, r: R, life: Infinity, color: '#57601a', color2: '#b6c23c', hdr: 1, add: 0.15, a: 0.4, fadeIn: 0.1 }), ring = c.fx.decal({ type: 'ringglow', at, r: R, life: Infinity, color: '#a0b440', a: 0.65, p: [0.05, 0, 0] });
      c.fx.burst({ at: up(at, 0.2), n: 16, sprite: 'shard', color: '#8aa860', color2: '#3a4a20', add: 0.2, radial: [2, 6], up: [2, 5], grav: 15, life: 0.8, size: [0.1, 0.2], bounce: true, spin: 10 }); splash(c, up(at, 0.2), 20, 6);
      c.fx.burst({ at: up(at, 0.4), n: 22, r: 0.5, sprite: ['smoke', 'smoke2'], color: '#c8d84c', color2: '#6a6a24', add: 0.25, hdr: 1, a: 0.85, radial: [R, R * 2.6], up: [0.2, 1], life: [0.6, 1.1], size: [0.8, 1.4], end: 1.8, drag: 3.2 }); c.fx.light({ at: up(at, 1.2), color: BILE, i: 25, r: 9, life: 0.4 });
      let k = 0, n = 0;
      return { update(dt) { k += dt; if (k > 0.07) { k = 0; n++; const col = n % 3 === 0 ? '#8a6a34' : n % 3 === 1 ? '#c4d444' : '#8a9c38'; c.fx.burst({ at: up(at, 0.45), n: 2, r: R * 0.8, sprite: ['smoke', 'cloud'], color: col, color2: '#5a5c24', add: 0.15, hdr: 1, a: 0.5, up: [0.1, 0.5], swirl: [0.3, 1], life: [0.9, 1.5], size: [0.8, 1.4], end: 1.5 }); c.fx.burst({ at: up(at, 0.1), n: 1, r: R * 0.85, sprite: 'bubble', color: BILE, color2: OLIVE, size: [0.15, 0.35], end: 1.7, life: 0.4 }); if (n % 4 === 0) c.fx.burst({ at: up(at, 1), n: 1, r: R * 0.7, sprite: 'skull', color: '#d0dc80', color2: OLIVE, add: 0.3, a: 0.6, up: 0.7, life: 0.9, size: 0.35 }); } }, end() { g.kill(0.8); ring.kill(0.4); } };
    },
  },

  verminskin: { // greasy, twitchy, very fast
    cast(c, _e, h) { const at = h.pos(); scurry(c, at, 14, 8, 0.55); stain(c, at, 1.4, 1.8); splash(c, up(at, 0.8), 18, 5, '#8a7a3a'); smoke(c, up(at, 0.3), 8, 0.6); h.tint([0.35, 0.42, 0.12], 0.6, 0.5); },
    buff(c, h) {
      let k = 0, m = 0, last = h.pos(), on = true;
      const tails = [-1, 1].map(s => c.fx.ribbon({ get: () => { if (!on) return null; const p = h.pos(); return [p[0] + Math.cos(h.ang) * s * 0.35, p[1] + 0.55, p[2] - Math.sin(h.ang) * s * 0.35]; }, width: 0.16, life: 0.35, color: '#8a9a38', color2: DARK, hdr: 1, add: 0.1 }));
      return { update(dt) { const p = h.pos(), moved = Math.hypot(p[0] - last[0], p[2] - last[2]) > 0.01; last = p; k += dt; m += dt; if (k > (moved ? 0.08 : 0.25)) { k = 0; c.fx.burst({ at: up(p, 0.15), n: 1, r: 0.3, sprite: 'dust', color: '#8a7a4a', color2: DARK, add: 0, a: 0.6, size: [0.4, 0.7], end: 1.7, life: 0.5, up: 0.4 }); c.fx.burst({ at: up(p, rnd(0.4, 1.5)), n: 1, r: 0.4, sprite: 'streak', color: '#e0f0a0', vel: [2, 3], dir: [-Math.sin(h.ang), 0, -Math.cos(h.ang)], cone: 8, size: 0.09, stretch: 0.16, life: 0.18 }); } if (m > 0.3) { m = 0; rat(c, [p[0] + rnd(-0.7, 0.7), 0, p[2] + rnd(-0.7, 0.7)], h.ang + rnd(-0.2, 0.2), rnd(3, 5), 0.45, 1); } }, end() { on = false; tails.forEach(t => t.kill()); scurry(c, h.pos(), 5, 5, 0.4); } };
    },
  },

  plaguemonger: { // the knives drip
    cast(c, _e, h) { const at = h.pos(); c.fx.burst({ at: up(at, 0.3), n: 22, r: 0.6, sprite: ['smoke', 'smoke2'], color: '#9ab830', color2: '#3a421a', add: 0, a: 0.6, up: [1.5, 4], swirl: [1, 3], life: [0.5, 1], size: [0.5, 1], end: 1.5 }); stain(c, at, 1.6, 2.5, '#3a4410'); splash(c, up(at, 1), 20, 4); c.fx.burst({ at: up(at, 1.2), n: 14, r: 1, sprite: 'dot', color: DARK, add: 0, swirl: [3, 6], up: [-0.3, 0.8], life: 1.2, size: 0.09, turb: 14 }); c.fx.light({ at: up(at, 1.3), color: SICK, i: 30, life: 0.4 }); },
    buff(c, h) {
      let k = 0, m = 0;
      return { update(dt) { k += dt; m += dt; if (k > 0.07) { k = 0; for (const w of ['knife.L', 'knife.R']) { const t = h.tip(w); if (!t) continue; c.fx.burst({ at: t[1], n: 1, r: 0.05, sprite: 'drop', color: BILE, color2: '#4a5d23', add: 0.3, grav: 8, life: 0.45, size: [0.1, 0.18], stretch: 0.05 }); if (Math.random() < 0.4) c.fx.burst({ at: t[1], n: 1, sprite: 'smoke', color: '#7a8a28', add: 0, a: 0.5, up: 0.6, life: 0.5, size: 0.3, end: 1.8 }); } } if (m > 0.45) { m = 0; const p = h.pos(); stain(c, [p[0] + rnd(-0.4, 0.4), 0, p[2] + rnd(-0.4, 0.4)], rnd(0.2, 0.4), 1.6, '#4a5a14'); c.fx.burst({ at: up(p, 1.3), n: 2, r: 0.7, sprite: 'dot', color: DARK, add: 0, swirl: [2, 4], life: 0.8, size: 0.08, turb: 14 }); } }, end() {} };
    },
  },

  thousandteeth: { // the Undergutter empties up the lane
    windup(c, e, h) { const p = h.pos(); c.fx.decal({ type: 'vortex', at: p, r: 3.5, r1: 1, life: e.hitIn + 0.2, color: '#5a5a24', color2: DARK, add: 0, a: 0.7, spin: 4 }); for (let i = 0; i < 18; i++) { const a = i / 18 * 6.283; rat(c, [p[0] + Math.sin(a) * 3.5, 0, p[2] + Math.cos(a) * 3.5], a + 3.14, 5, Math.max(0.3, e.hitIn)); } c.fx.burst({ at: up(p, 2.1), n: 16, r: 0.5, ring: true, sprite: 'tooth', color: '#f0e8c0', add: 0.3, up: 0.3, life: e.hitIn + 0.2, size: 0.2, end: 1 }); },
    cast(c, _e, h) { const p = h.pos(); smoke(c, up(p, 0.3), 18, 1.5, '#6a5432', 0.6, 1.3); splash(c, up(p, 0.5), 20, 6); c.fx.shake(0.75, p); },
    zone(c, z) {
      const dx = z.p.dx ?? 0, dy = z.p.dy ?? -1, yaw = Math.atan2(dx, dy), D = c.m(z.p.width), W = c.m(z.p.lat ?? 260), sp = c.m(z.p.speed ?? 250), px = Math.cos(yaw), pz = -Math.sin(yaw), fx = Math.sin(yaw), fz = Math.cos(yaw);
      const at = (along: number, lat: number, y = 0): V3 => { const o = c.w(z.pos); return [o[0] + fx * along + px * lat, y, o[2] + fz * along + pz * lat]; };
      const band = c.fx.decal({ type: 'haze', at: at(-D, 0), w: W * 1.5, len: D * 2, yaw, life: Infinity, color: '#5e5226', color2: '#2c2412', add: 0, hdr: 1, a: 0.95, p: [1.1, 7, 0] }), l = c.fx.light({ get: () => at(0, 0, 2), color: '#c8d860', i: 30, r: 12, life: 30, flicker: 0.2 });
      let k = 0, m = 0, s = 0;
      return { update(dt) {
        band.set({ at: at(-D, 0, 0.05) }); k += dt; while (k > 0.007) { k -= 0.007; rat(c, at(rnd(-D * 1.2, D * 0.4), rnd(-W, W) * 0.95), yaw + rnd(-0.18, 0.18), sp + rnd(0.5, 3), rnd(0.35, 0.6), 1.6); }
        m += dt; if (m > 0.06) { m = 0; smoke(c, at(rnd(-D, 0), rnd(-W, W), 0.2), 4, 0.4, '#8a6c3c', 0.55, 1.2); splash(c, at(D * 0.8, rnd(-W, W), 0.2), 3, 3.5, '#8a8a38'); c.fx.burst({ at: at(D, rnd(-W, W), 0.3), n: 3, r: 0.3, sprite: 'tooth', color: '#f0e8c0', add: 0.25, up: [1, 2.5], life: 0.25, size: 0.18 }); }
        s += dt; if (s > 0.11) { s = 0; scratch(c, at(rnd(-D, D * 0.5), rnd(-W, W) * 0.85), rnd(0.6, 1), yaw, 2); stain(c, at(-D * 0.6, rnd(-W, W) * 0.8), rnd(0.6, 1.2), 2.5); c.fx.shake(0.25, at(0, 0)); }
      }, end() { band.kill(0.5); l.kill(0.4); } };
    },
  },
};
export default v;
