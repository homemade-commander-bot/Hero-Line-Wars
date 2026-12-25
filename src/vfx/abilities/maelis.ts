// Maelis, the Hollow Sage: astronomy gone wrong. Holes in the road with stars in them, truly black spheres, bent rings, runes on orbits. Light goes into things.
import type { AbilityVfx, Vx } from '../types';
import type { V3 } from '../kit';

const VIO = '#9d6df0', CYA = '#6de0e8', PALE = '#cfc4e8', INK = '#05020c', DEEP = '#2d2150';
const up = (p: V3, y: number): V3 => [p[0], p[1] + y, p[2]];
const around = (p: V3, a: number, r: number, y = 0): V3 => [p[0] + Math.sin(a) * r, p[1] + y, p[2] + Math.cos(a) * r];

/** a black sphere with a coloured rim */
const hole = (c: Vx, at: V3, r: number, o: { rim?: string; life?: number; to?: number; fadeIn?: number; flat?: number } = {}) => { const f = o.flat ?? 1, k = o.to ?? r; return c.fx.solid({ type: 'void', at, scale: [r, r * f, r], scale1: [k, k * f, k], life: o.life ?? Infinity, color: o.rim ?? VIO, hdr: 2.2, fadeIn: o.fadeIn, ease: 1.5 }); };
/** matter spiralling into a point: n tails that wind from radius R to nothing */
const spiral = (c: Vx, get: () => V3, R: number, dur: number, n: number, o: { w?: number; y?: number; turns?: number; color?: string } = {}) => {
  for (let i = 0; i < n; i++) { let t = 0; const a0 = i / n * 6.283, y = o.y ?? 0.2, q = (): V3 => { const k = Math.min(1, t / dur); return around(get(), a0 + k * k * (o.turns ?? 5) + k * 1.5, R * (1 - k * k), y * (1 - k)); };
    const r = c.fx.ribbon({ get: () => t < dur ? q() : null, width: o.w ?? 0.14, life: 0.3, color: o.color ?? (i % 2 ? CYA : VIO), color2: DEEP, hdr: 2.2 }); c.fx.tick(dt => { t += dt; if (t >= dur) { r.kill(); return false; } }); }
};
/** a bent ring: a few comets chasing each other round a tilted, warped circle. returns stop() */
const orbit = (c: Vx, get: () => V3, r: number | (() => number), o: { tilt?: number; yaw?: number; speed?: number; dur?: number; color?: string; w?: number; n?: number; warp?: number; arc?: number } = {}) => {
  let t = 0, on = true; const n = o.n ?? 2, sp = o.speed ?? 6, rs = Array.from({ length: n }, (_, i) => c.fx.ribbon({ get: () => { if (!on) return null; const a = t * sp + i / n * 6.283, R = typeof r === 'function' ? r() : r, p = get(), x = Math.sin(a) * R, z = Math.cos(a) * R, yw = o.yaw ?? 0; return [p[0] + x * Math.cos(yw) + z * Math.sin(yw), p[1] + Math.sin(a) * R * (o.tilt ?? 0) + Math.sin(a * 2) * (o.warp ?? 0), p[2] - x * Math.sin(yw) + z * Math.cos(yw)]; }, width: o.w ?? 0.1, life: (o.arc ?? 2.4) / Math.abs(sp), color: o.color ?? VIO, color2: DEEP, hdr: 2.4 }));
  const stop = () => { on = false; rs.forEach(x => x.kill()); }; c.fx.tick(dt => { if (!on) return false; t += dt; if (t > (o.dur ?? 1e9)) { stop(); return false; } }); return stop;
};
/** a hole in the road with a sky in it */
const sky = (c: Vx, at: V3, r: number, life: number, o: { col?: string; col2?: string; twist?: number; spin?: number; fadeIn?: number; fadeOut?: number; r0?: number } = {}) => c.fx.decal({ type: 'space', at, r: o.r0 ?? r, r1: r, life, yaw: 0, color: o.col ?? VIO, color2: o.col2 ?? CYA, hdr: 1.8, add: 0, p: [o.twist ?? 0.6, o.spin ?? 1, 0], fadeIn: o.fadeIn ?? 0.12, fadeOut: o.fadeOut ?? (life === Infinity ? 0.4 : life * 0.5) });
/** motes that fall INTO `at` from radius r */
const infall = (c: Vx, at: V3, r: number, n: number, dur: number, sprite: string | string[] = 'glow', color = CYA) => c.fx.burst({ at, n, r, ring: true, sprite, color, color2: VIO, radial: [-r / dur, -r / dur * 0.9], life: dur, size: [0.1, 0.24], end: 0.3, hdr: 2.4 });

const bead = (c: Vx, at: () => V3, r: number, big: boolean) => {
  const q = (): V3 => up(at(), 1), s = hole(c, q(), r, { rim: big ? VIO : CYA }); let a = 0, k = 0;
  const rs = (big ? [0, 1] : [0]).map(i => c.fx.ribbon({ get: () => { const p = q(), d = r * 1.6; return big ? [p[0] + Math.cos(a + i * 3.14) * d, p[1] + Math.sin(a + i * 3.14) * d, p[2]] : p; }, width: big ? 0.16 : r * 1.5, life: big ? 0.3 : 0.2, color: i ? CYA : VIO, color2: DEEP, hdr: 2.2 }));
  return { update(dt: number) { a += dt * 18; k += dt; s.set({ at: q() }); if (k > 0.045) { k = 0; infall(c, q(), r * 3.2, big ? 3 : 1, 0.14); } }, end() { s.kill(0.05); rs.forEach(x => x.kill()); infall(c, q(), 0.9, big ? 12 : 6, 0.18, 'spark'); } };
};

const v: Record<string, AbilityVfx> = {
  'attack:maelis': {
    windup(c, e: any, h) { infall(c, h.bone('hand.R'), 0.7, 6, Math.max(0.1, Math.min(0.3, e.hitIn))); },
    projectile(c, p, at) { return bead(c, at, 0.17, false); },
    cast(c, e: any) { const at = e.to as V3; hole(c, at, 0.4, { to: 0.02, life: 0.22, rim: CYA }); infall(c, at, 1, 7, 0.2, 'streak'); },
  },

  riftbolt: { // a shard of un-space; it detonates inward
    windup(c, e, h) { spiral(c, () => h.bone('hand.R'), 1.2, e.hitIn, 4, { y: 0, w: 0.09 }); },
    projectile(c, p, at) { return bead(c, at, 0.34, true); },
    impact(c, e) {
      const at = c.w(e.pos), r = c.m(e.r), m = up(at, 0.9);
      c.fx.decal({ type: 'ringglow', at, r, life: 0.6, color: CYA, hdr: 1.8, p: [0.05, 0, 0] }); c.fx.decal({ type: 'shock', at, r, r1: 0.2, life: 0.35, color: VIO, hdr: 2.6 }); sky(c, at, r * 0.85, 1.7, { r0: r * 0.2, fadeIn: 0.05, twist: 1.4, spin: 3 });
      hole(c, m, r * 0.55, { to: 0.05, life: 0.42 });
      for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283 + Math.random() * 0.3; c.fx.bolt({ from: around(at, a, r, 0.25), to: around(at, a + 0.5, r * 0.22, 0.9), width: 0.09, color: i % 2 ? CYA : VIO, hdr: 2.4, jag: 0.8, forks: 0, life: 0.24 }); }
      infall(c, m, r, 30, 0.3, 'shard', PALE); c.fx.after(0.4, () => { c.fx.burst({ at: m, n: 1, sprite: 'star', color: '#ffffff', color2: VIO, size: 2.4, end: 0.1, life: 0.16, hdr: 2.4 }); c.fx.light({ at: m, color: VIO, i: 45, r: 9, life: 0.3 }); }); c.fx.shake(0.3, at);
    },
  },

  collapsingstar: { // a dying star inhales, then goes out
    zone(c, z) {
      const at = c.w(z.pos), R = c.m(z.r), T = Math.max(0.3, z.until - z.born), m = up(at, 1.5);
      const rim = c.fx.decal({ type: 'ringglow', at, r: R, life: Infinity, color: CYA, hdr: 1.6, p: [0.03, 0, 0] });
      const star = c.fx.solid({ type: 'orb', at: m, scale: [0.95, 0.95, 0.95], scale1: [0.18, 0.18, 0.18], life: T, color: '#cffaff', color2: CYA, hdr: 1.8, ease: 1 });
      c.fx.decal({ type: 'shock', at, r: R, r1: 0.3, life: T, color: CYA, hdr: 2 }); c.fx.after(T * 0.4, () => c.fx.decal({ type: 'shock', at, r: R, r1: 0.3, life: T * 0.6, color: VIO, hdr: 2.2 }));
      spiral(c, () => up(at, 1.5), R, T, 8, { y: -1.3, turns: 3 });
      let k = 0, t = 0; const l = c.fx.light({ at: m, color: CYA, i: 35, r: 9, life: T });
      return { update(dt) { t += dt; k += dt; if (k > 0.08) { k = 0; infall(c, m, 1.2 + (1 - t / T), 5, 0.25, 'streak'); } }, end() { rim.kill(0.1); star.kill(0.02); l.kill(0.02); } };
    },
    impact(c, e) {
      const at = c.w(e.pos), r = c.m(e.r), m = up(at, 1.3);
      hole(c, m, 0.2, { to: r * 0.55, life: 0.2, rim: CYA, flat: 0.8 });
      c.fx.after(0.12, () => { c.fx.decal({ type: 'shock', at, r: 0.3, r1: r, life: 0.45, color: CYA, hdr: 3, p: [1.6, 0, 0] }); c.fx.decal({ type: 'sun', at, r: r * 0.8, r1: r, life: 0.45, color: VIO, hdr: 2, p: [12, 0, 0] });
        c.fx.burst({ at: m, n: 40, sprite: ['streak', 'spark'], color: '#e0ffff', color2: VIO, vel: [6, 14], drag: 3, life: [0.2, 0.5], size: [0.08, 0.18], stretch: 0.05, hdr: 2.6 }); c.fx.light({ at: m, color: CYA, i: 90, r: 13, life: 0.4 }); c.fx.shake(0.45, at); });
      c.fx.decal({ type: 'cracks', at, r: r * 1.05, life: 3, color: VIO, color2: INK, hdr: 2, add: 0.5, fadeOut: 1.4 }); sky(c, at, r * 0.78, 2.4, { r0: r * 0.3, twist: 1.2, spin: 2, col: CYA, col2: VIO });
    },
  },

  nullcage: { // the victim is folded into an octahedron of nothing
    windup(c, e, h) { spiral(c, () => up(h.pos(), 1.8), 1.1, e.hitIn, 3, { y: 0, w: 0.08, color: CYA }); },
    zone(c, z) { // the pocket tugs at whatever stands near it
      const at = c.w(z.pos), R = c.m(z.r); let s = 9; const rim = c.fx.decal({ type: 'ringglow', at, r: R, life: Infinity, color: CYA, a: 0.6, hdr: 1.5, p: [0.03, 0, 0] });
      return { update(dt) { s += dt; if (s > 0.45) { s = 0; c.fx.decal({ type: 'shock', at, r: R, r1: 0.5, life: 0.6, color: VIO, a: 0.7, hdr: 1.6 }); infall(c, up(at, 0.8), R * 0.9, 6, 0.4, 'shard', PALE); } }, end() { rim.kill(0.1); } };
    },
    impact(c, e) {
      if (e.kind === 'collapse') { // and then it empties itself over them
        const q = c.w(e.pos), r = c.m(e.r); sky(c, q, r * 0.75, 1.5, { r0: r * 0.2, twist: 1, spin: 2.5 }); hole(c, up(q, 1.1), r * 0.5, { to: 0.05, life: 0.24, rim: CYA }); c.fx.decal({ type: 'shock', at: q, r: 0.3, r1: r, life: 0.4, color: CYA, hdr: 2.6, p: [1.4, 0, 0] });
        c.fx.burst({ at: up(q, 1), n: 34, sprite: ['shard', 'spark'], color: PALE, color2: VIO, radial: [5, 12], up: [0.5, 4], drag: 3, life: [0.25, 0.55], size: [0.1, 0.24], hdr: 2.2 }); c.fx.light({ at: up(q, 1.4), color: CYA, i: 60, r: 10, life: 0.35 }); c.fx.shake(0.28, q); return;
      }
      const at = c.w(e.pos), u = c.near(at, 0.7)[0], id = u?.id, T = u ? 2.2 : 0.6, H = Math.max(1.4, u?.h ?? 1.8), R = Math.max(0.8, (u?.r ?? 0.5) * 1.6); let last: V3 = [at[0], 0, at[2]], t = 0;
      const base = (): V3 => { const q = id !== undefined ? c.unit(id) : null; if (q) last = [q.pos[0], 0, q.pos[2]]; return last; };
      const top = () => up(base(), H + 0.5), bot = () => up(base(), 0.08), side = [0, 1, 2, 3].map(i => () => around(base(), t * 1.6 + i * 1.571, R, H * 0.52));
      const cage = c.fx.solid({ type: 'bubble', at: up(base(), H * 0.55), scale: [R * 1.15, H * 0.75, R * 1.15], life: T, color: VIO, color2: CYA, hdr: 1.9, a: 0.95, spin: 1.6 }); c.fx.tick(() => { cage.set({ at: up(base(), H * 0.55) }); return t < T; });
      const loop = orbit(c, () => up(base(), H * 0.55), R * 1.2, { tilt: 0.5, speed: 7, dur: T, color: CYA, w: 0.16, n: 2 }), loop2 = orbit(c, () => up(base(), H * 0.55), R * 1.2, { tilt: -0.5, speed: -6, dur: T, color: VIO, w: 0.16, n: 2 }); void loop; void loop2; void bot;
      const pts = [top, ...side], stars = [hole(c, top(), 0.2, { rim: CYA, life: T }), ...side.map(s => hole(c, s(), 0.13, { rim: VIO, life: T }))];
      c.fx.tick(dt => { t += dt; if (t >= T) return false; stars.forEach((s, i) => s.set({ at: pts[i]() })); });
      const d = sky(c, base(), R * 1.7, T, { spin: 2, fadeOut: 0.3 }); c.fx.tick(() => { d.set({ at: up(base(), 0.04) }); return t < T; });
      infall(c, up(base(), H * 0.5), R * 2.4, 26, 0.25, 'shard', PALE); c.fx.light({ at: top(), color: CYA, i: 32, r: 7, life: 0.4 });
      c.fx.after(T - 0.05, () => { const p = up(base(), H * 0.5); infall(c, p, R * 1.6, 18, 0.2, 'spark'); hole(c, p, R * 0.6, { to: 0.02, life: 0.22, rim: CYA }); });
    },
  },

  gravitywell: { // the floor becomes a dish; everything is pressed down and inward
    windup(c, e, h) { c.fx.burst({ at: up(h.pos(), 3), n: 16, r: 1, sprite: 'rune', color: VIO, color2: DEEP, up: [-2.5, -1.5], life: e.hitIn, size: 0.3 }); },
    zone(c, z) {
      const at = c.w(z.pos), R = c.m(z.r);
      const pit = sky(c, at, R, Infinity, { twist: 1.6, spin: 2.4, fadeIn: 0.25 }), swirl = c.fx.decal({ type: 'vortex', at, r: R * 0.94, life: Infinity, color: DEEP, color2: VIO, add: 0.8, a: 0.3, p: [4, 2.5, 0] }), rim = c.fx.decal({ type: 'ringglow', at, r: R * 1.04, life: Infinity, color: VIO, hdr: 1.2, a: 0.7, p: [0.06, 0, 0] });
      const core = hole(c, up(at, 0.05), R * 0.2, { flat: 0.45 }); let k = 0, s = 9, a = 0;
      return { update(dt) { a += dt; s += dt; if (s > 0.55) { s = 0; c.fx.decal({ type: 'shock', at, r: R, r1: R * 0.12, life: 0.75, color: VIO, hdr: 1.8 }); }
        k += dt; while (k > 0.05) { k -= 0.05; const b = Math.random() * 6.283, q = around(at, b, Math.sqrt(Math.random()) * R); c.fx.burst({ at: up(q, 2.6), n: 1, sprite: 'streak', color: VIO, color2: DEEP, up: [-9, -7], stretch: 0.09, life: 0.28, size: 0.09, hdr: 2.2 }); }
        for (let i = 0; i < 3; i++) if (Math.random() < dt * 5) { const g = a * 1.3 + i * 2.09; c.fx.burst({ at: around(at, g, R * 0.82, 0.35), n: 1, sprite: 'rune', color: CYA, color2: VIO, size: 0.45, end: 0.7, life: 0.6, swirl: 2, radial: -1.2, hdr: 2 }); } },
        end() { pit.kill(0.5); swirl.kill(0.4); rim.kill(0.3); core.kill(0.2); infall(c, up(at, 0.3), R, 24, 0.3); } };
    },
  },

  astralecho: { // the other one steps half out of him
    cast(c, _e, h) { const p = h.pos(); sky(c, p, 1.9, 1.3, { r0: 0.3, twist: 1.5, spin: 4, col: PALE, col2: CYA }); spiral(c, () => up(p, 1.4), 2.4, 0.5, 4, { w: 0.18, color: PALE, turns: 2 }); c.fx.decal({ type: 'runes', at: p, r: 2.1, life: 1.1, color: PALE, color2: VIO, hdr: 1.5, p: [12, -1.4, 0], fadeOut: 0.6 }); c.fx.light({ at: up(p, 1.6), color: PALE, i: 30, life: 0.5 }); },
    buff(c, h) {
      let t = 0; const off = (): V3 => { const p = h.pos(); return [p[0] - Math.cos(h.ang) * 0.95, p[1] + 1.15 + Math.sin(t * 2.4) * 0.12, p[2] + Math.sin(h.ang) * 0.95]; };
      // the other one: himself, half dissolved, a step to the side and always turned the same way
      const ghost = c.fx.prop('maelis', { at: off(), yaw: h.ang, scale: 0.9, life: 1e9, clip: 'idle', tint: [0.42, 0.3, 1, 0.72], up(i) { const q = off(); i.at[0] = q[0]; i.at[1] = q[1] - 0.95; i.at[2] = q[2]; i.yaw = h.ang; i.dissolve = 0.1 + 0.05 * Math.sin(t * 3.1); i.flash = 0.05; } });
      const foot = sky(c, h.pos(), 0.95, Infinity, { spin: 3, twist: 1.4 }), s = orbit(c, () => up(off(), 0.1), 0.85, { tilt: 0.35, speed: 5, color: PALE, w: 0.12, n: 2 });
      return { update(dt) { t += dt; const q = off(); foot.set({ at: [q[0], 0.05, q[2]] }); }, end() { ghost.kill(0.35); foot.kill(0.3); s(); infall(c, off(), 1.2, 16, 0.25); } };
    },
  },

  voidsight: { // an eye opens in the road and he stands in the middle of it
    cast(c, _e, h) { const p = up(h.pos(), 1.8); infall(c, p, 3, 36, 0.4, ['streak', 'glow']); c.fx.decal({ type: 'shock', at: h.pos(), r: 3, r1: 0.3, life: 0.45, color: CYA, hdr: 2.2 }); c.fx.light({ at: p, color: CYA, i: 40, life: 0.45 }); },
    buff(c, h) {
      let t = 0, k = 9, lx = 0, lz = 0, shut = 0, next = 2.4; const eye = (): V3 => up(h.pos(), 0.05), R = 2.5;
      const lid = c.fx.decal({ type: 'eye', at: eye(), r: R, life: Infinity, yaw: 0, color: CYA, color2: VIO, hdr: 1.5, add: 0.1, a: 0.9, p: [0, 0, 0], fadeIn: 0.05 });
      return { update(dt) { t += dt; k += dt; const near = c.near(h.pos(), 8), u = near[0], p = h.pos(); // it watches whoever is closest, and blinks
        const l = u ? Math.hypot(u.pos[0] - p[0], u.pos[2] - p[2]) || 1 : 1, tx = u ? (u.pos[0] - p[0]) / l : Math.sin(t * 0.9) * 0.6, tz = u ? (u.pos[2] - p[2]) / l : Math.cos(t * 0.7) * 0.4, f = 1 - Math.exp(-dt * 9); lx += (tx - lx) * f; lz += (tz - lz) * f; if (t > next) { shut = 1; next = t + 1.6 + Math.random() * 2.6; } shut = Math.max(0, shut - dt * 5.5);
        lid.set({ at: eye(), p: [Math.min(1, t * 3.2) * (1 - Math.sin(shut * 3.14) * 0.96), lx, lz] });
        if (k > 0.8) { k = 0; for (const n of near.slice(0, 3)) c.fx.burst({ at: up(n.pos, n.h + 0.35), n: 1, sprite: 'ring', color: CYA, color2: VIO, size: 0.5, end: 0.4, life: 0.45, hdr: 1.8 }); } },
        end() { lid.kill(0.25); infall(c, up(h.pos(), 0.4), 1.6, 14, 0.25); } };
    },
  },

  eventhorizon: { // a black sun with an accretion disc swallows the lane
    windup(c, e, h) { const p = up(h.pos(), 2.6); spiral(c, () => p, 4, e.hitIn, 9, { y: -2.4, turns: 3 }); hole(c, p, 0.1, { to: 0.65, life: e.hitIn + 0.1 }); sky(c, h.pos(), 3.4, e.hitIn + 0.7, { r0: 0.4, twist: 1.6, spin: 4, fadeOut: 0.5 }); c.fx.decal({ type: 'runes', at: h.pos(), r: 3.9, life: e.hitIn + 0.6, yaw: 0, color: CYA, color2: VIO, hdr: 1.6, p: [22, -0.9, 0], fadeOut: 0.4 }); },
    cast(c, _e, h) { c.fx.shake(0.5, h.pos()); },
    zone(c, z) {
      const at = c.w(z.pos), R = c.m(z.r), K = R * 0.27, m = (): V3 => up(at, K + 1.1);
      const night = c.fx.decal({ type: 'glow', at, r: R * 1.5, life: Infinity, color: INK, add: 0, a: 0.85, fadeIn: 0.4 }), disc = sky(c, at, R, Infinity, { twist: 2.2, spin: 3.4, fadeIn: 0.35 }), rim = c.fx.decal({ type: 'ringglow', at, r: R * 1.05, life: Infinity, color: VIO, hdr: 1.4, a: 0.7, p: [0.07, 0, 0] });
      const core = c.fx.solid({ type: 'void', at: m(), scale: [0.2, 0.2, 0.2], scale1: [K, K, K], life: z.until - z.born + 0.02, color: VIO, hdr: 2.6, fadeOut: 0.03, ease: 6 });
      const stops = [ // the accretion disc: hot and tight inside, wide and dim outside
        orbit(c, m, K * 1.22, { tilt: 0.16, speed: 9, color: '#e8fbff', w: 0.3, n: 3, arc: 2.2 }), orbit(c, m, K * 1.55, { tilt: 0.2, speed: 7, color: CYA, w: 0.3, n: 3 }), orbit(c, m, K * 2, { tilt: 0.24, speed: 5.4, color: VIO, w: 0.36, n: 4, arc: 1.5 }), orbit(c, m, K * 2.55, { tilt: 0.27, speed: 4, color: '#5a35b0', w: 0.3, n: 5, arc: 1.2 }),
        orbit(c, m, K * 1.12, { tilt: 1.05, yaw: 1.57, speed: -8, color: VIO, w: 0.08, n: 2 }) ]; // lensed light bent over the poles
      const l = c.fx.light({ at: up(at, 1.2), color: VIO, i: 40, r: 12, life: 30, flicker: 0.2 }); let k = 0, s = 9, w = 9;
      return { update(dt) { s += dt; w += dt; k += dt; if (s > 0.6) { s = 0; c.fx.decal({ type: 'shock', at, r: R, r1: 0.4, life: 0.8, color: CYA, hdr: 1.7 }); }
        if (w > 0.35) { w = 0; spiral(c, m, R * 1.05, 0.95, 3, { y: -K - 0.8, turns: 3.5, w: 0.13 }); c.fx.shake(0.22, at); }
        while (k > 0.035) { k -= 0.035; const b = Math.random() * 6.283, d = R * (0.45 + Math.random() * 0.55), q = around(at, b, d, 0.2), life = 0.55, p = m(); c.fx.burst({ at: q, n: 1, sprite: 'shard', color: '#4a3c60', color2: INK, add: 0, dir: [p[0] - q[0], p[1] - q[1], p[2] - q[2]], cone: 4, vel: Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) / life, life, size: [0.18, 0.36], end: 0.2, spin: 6 }); if (Math.random() < 0.5) infall(c, p, K * 2.6, 1, 0.3, 'streak'); } },
        end() { night.kill(0.9); disc.kill(0.3); rim.kill(0.3); core.kill(0.02); stops.forEach(f => f()); l.kill(0.1); } };
    },
    impact(c, e) {
      const at = c.w(e.pos), r = c.m(e.r), K = c.m(215) * 0.27, m = up(at, K + 1.1);
      hole(c, m, K, { to: 0.02, life: 0.3 }); infall(c, m, r, 60, 0.3, ['streak', 'shard']); c.fx.decal({ type: 'shock', at, r, r1: 0.2, life: 0.3, color: CYA, hdr: 2.8, p: [1.6, 0, 0] });
      c.fx.after(0.3, () => { c.fx.burst({ at: m, n: 1, sprite: 'star', color: '#ffffff', color2: VIO, size: 5, end: 0.1, life: 0.2, hdr: 2.4 }); c.fx.decal({ type: 'shock', at, r: 0.4, r1: r, life: 0.55, color: VIO, hdr: 3, p: [1.8, 0, 0] }); c.fx.beam({ from: up(at, 0.1), to: up(at, 9), width: 0.3, color: CYA, life: 0.35, fade: 0.25 });
        c.fx.burst({ at: m, n: 50, sprite: ['spark', 'star'], color: PALE, color2: VIO, vel: [5, 15], drag: 3, life: [0.3, 0.8], size: [0.1, 0.24], hdr: 2.4 }); c.fx.light({ at: m, color: VIO, i: 100, r: 15, life: 0.5 }); c.fx.shake(0.75, at);
        c.fx.decal({ type: 'cracks', at, r: r * 0.85, life: 4, color: VIO, color2: INK, hdr: 2, add: 0.5, fadeOut: 1.8 }); sky(c, at, r * 0.8, 3, { r0: r * 0.4, twist: 1.2, spin: 1.5, fadeOut: 1.6 }); });
    },
  },
};
export default v;
