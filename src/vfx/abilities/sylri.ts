// Sylri Nightwhisper: moonlight in a night forest. Thin silver-violet lines, lunar phases on the ground, dark thorns and leaves, owl feathers.
import type { AbilityVfx, Vx } from '../types';
import type { V3 } from '../kit';

const SIL = '#e6ecff', VIO = '#b59ce8', GLO = '#c5a8ff', NIGHT = '#241d3c', LEAF = '#1f3a34';
const up = (p: V3, y: number): V3 => [p[0], p[1] + y, p[2]];
const around = (p: V3, a: number, r: number, y = 0): V3 => [p[0] + Math.sin(a) * r, p[1] + y, p[2] + Math.cos(a) * r];

/** crescent moon lying on the ground, its back toward `ang` */
const moon = (c: Vx, at: V3, r: number, ang: number, life: number, a = 0.8, color = SIL) => { c.fx.slash({ at: up(at, 0.07), ang, r, w: r * 0.42, arc: 4.1, dur: 0.14, life, color, color2: VIO, hdr: 1.7, a }); };
/** the moon itself, laid on the road. phase 0 = new, 1 = full */
const disc = (c: Vx, at: V3, r: number, phase: number, life: number, a = 0.7) => c.fx.decal({ type: 'moon', at, r, life, yaw: 0.6, color: '#f2f0ff', color2: VIO, hdr: 1.25, add: 0.85, a, p: [phase, 0, 0], fadeIn: 0.15, fadeOut: life === Infinity ? 0.5 : life * 0.5 });
/** a ring of lunar phases: new, waxing, full, waning */
const phases = (c: Vx, at: V3, R: number, n: number, life: number) => { for (let i = 0; i < n; i++) { const a = i / n * 6.283, p = around(at, a, R), k = Math.abs(i / n * 2 - 1); if (k < 0.2) c.fx.decal({ type: 'glow', at: p, r: 0.3, life, color: SIL, hdr: 1.8, a: 0.8 }); else c.fx.slash({ at: up(p, 0.07), ang: i < n / 2 ? 1.57 : -1.57, r: 0.3, w: 0.07 + 0.2 * (1 - k), arc: 3.6, dur: 0.1, life, color: SIL, color2: VIO, hdr: 1.6, a: 0.85 }); } };
const feathers = (c: Vx, at: V3, n: number, r = 0.6) => c.fx.burst({ at, n, r, sprite: 'feather', color: '#d8d0ee', color2: '#6a5a8a', add: 0, a: 0.9, radial: [0.4, 2], up: [0.4, 2.2], grav: 3, drag: 2, turb: 3, life: [0.8, 1.5], size: [0.2, 0.38], end: 0.9, spin: [1, 4] });
const leaves = (c: Vx, at: V3, n: number, r = 0.6) => c.fx.burst({ at, n, r, sprite: 'leaf', color: '#2f5248', color2: NIGHT, add: 0, radial: [1, 4], up: [0.6, 3], grav: 5, drag: 1.8, turb: 4, life: [0.6, 1.2], size: [0.18, 0.34], end: 0.8, spin: [3, 8] });
const glints = (c: Vx, at: V3, n: number, v = 4) => c.fx.burst({ at, n, sprite: 'star', color: '#ffffff', color2: GLO, vel: [v * 0.3, v], drag: 3, life: [0.15, 0.4], size: [0.1, 0.3], hdr: 2 });

/** an arrow: solid body, tip light, long thin tail */
const arrow = (c: Vx, at: () => V3, vel: { x: number; y: number }, o: { len?: number; w?: number; tail?: number; color?: string; a?: number; light?: boolean; y?: number }) => {
  const L = o.len ?? 1.1, y = o.y ?? 1, l0 = Math.hypot(vel.x, vel.y) || 1, d: [number, number] = [vel.x / l0, vel.y / l0];
  const head = (): V3 => up(at(), y), back = (k: number) => (): V3 => { const q = head(); return [q[0] - d[0] * k, q[1], q[2] - d[1] * k]; };
  const tail = c.fx.ribbon({ get: back(L), width: o.tail ?? 0.09, life: 0.4, color: o.color ?? GLO, color2: NIGHT, hdr: 2, a: o.a ?? 1 });
  const body = c.fx.beam({ from: back(L), to: head, width: o.w ?? 0.13, color: SIL, hdr: 1.8, a: o.a ?? 1 }), tip = c.fx.beam({ from: back(L * 0.25), to: head, width: (o.w ?? 0.13) * 2.3, color: '#ffffff', hdr: 2.6, a: o.a ?? 1 });
  const l = o.light ? c.fx.light({ get: head, color: GLO, i: 18, r: 6, life: 9 }) : null;
  return { end() { tail.kill(); body.kill(0.06); tip.kill(0.06); l?.kill(); glints(c, head(), 6); } };
};

/** a star falls from the sky and arrives after `dur` seconds */
const fall = (c: Vx, to: V3, dur: number) => {
  let t = 0; const from: V3 = [to[0] - 2.5, 12, to[2] - 3.5], p = (): V3 => { const k = Math.min(1, t / dur) ** 1.6; return [from[0] + (to[0] - from[0]) * k, from[1] * (1 - k) + 0.2, from[2] + (to[2] - from[2]) * k]; };
  const r = c.fx.ribbon({ get: () => t < dur ? p() : null, width: 0.5, life: 0.26, color: '#fff8e1', color2: GLO, hdr: 2.4 });
  c.fx.tick(dt => { t += dt; c.fx.burst({ at: p(), n: 1, sprite: 'star', color: '#fff8e1', color2: VIO, size: [0.8, 1.3], end: 0.2, life: 0.12, hdr: 2.4 }); if (t >= dur) { r.kill(); return false; } });
};
const twin = new Map<number, () => void>(); // Veilstep's silhouette of light, per player

const v: Record<string, AbilityVfx> = {
  'attack:sylri': {
    windup(c, e: any, h) { c.fx.burst({ at: h.bone('hand.L'), n: 5, r: 0.5, ring: true, sprite: 'glow', color: GLO, radial: [-4, -2.5], life: Math.min(0.2, e.hitIn), size: 0.12 }); },
    projectile(c, p, at) { return arrow(c, at, p.vel, { len: 0.9, w: 0.08, tail: 0.06 }); },
    cast(c, e: any) { const at = e.to as V3; glints(c, at, 3, 3); c.fx.slash({ at, ang: Math.random() * 6.28, r: 0.5, w: 0.13, arc: 2.8, tilt: 0.3, dur: 0.05, life: 0.16, color: SIL, color2: VIO }); },
  },

  moonpiercer: { // one long moonlit lance
    windup(c, e, h) { const p = h.pos(); disc(c, p, 1.7, 0.6, e.hitIn + 0.6, 0.8); moon(c, p, 1.3, h.ang + 3.14, e.hitIn + 0.3); c.fx.burst({ at: h.bone('hand.L'), n: 24, r: 1.5, ring: true, sprite: ['glow', 'star'], color: SIL, color2: GLO, radial: [-1.5 / e.hitIn, -1.1 / e.hitIn], life: e.hitIn, size: [0.08, 0.2], end: 1 }); },
    cast(c, _e, h) { const p = h.bone('chest'); c.fx.slash({ at: p, ang: h.ang, r: 1.4, w: 0.3, arc: 2.6, dur: 0.05, life: 0.22, color: '#ffffff', color2: GLO }); glints(c, p, 10, 6); c.fx.light({ at: p, color: GLO, i: 40, r: 8, life: 0.25 }); },
    projectile(c, p, at) {
      const a = arrow(c, at, p.vel, { len: 2.8, w: 0.34, tail: 0.62, light: true }), R = c.m(p.r), ang = Math.atan2(p.vel.x, p.vel.y); let k = 0;
      return { update(dt) { k += dt; if (k > 0.07) { k = 0; const q = at(); moon(c, [q[0], 0, q[2]], R * 1.25, ang + 3.14, 0.55, 0.55); c.fx.burst({ at: up(q, 1), n: 2, r: 0.2, sprite: 'feather', color: SIL, color2: VIO, add: 0, grav: 2, up: [0, 1], life: [0.5, 0.9], size: [0.2, 0.3], spin: 3 }); } }, end: a.end };
    },
  },

  twinshade: { // three arrows of shadow: dark bodies, violet edge
    cast(c, _e, h) { const p = h.bone('chest'); c.fx.burst({ at: p, n: 14, sprite: ['smoke', 'smoke2'], color: '#3a2c60', color2: NIGHT, add: 0, a: 0.7, radial: [1, 3], life: [0.3, 0.6], size: [0.4, 0.8], end: 1.6, drag: 3 }); feathers(c, p, 6, 0.3); },
    projectile(c, p, at) {
      const q = (): V3 => up(at(), 1), r = c.fx.ribbon({ get: q, width: 0.62, life: 0.42, color: '#5a3fa0', color2: '#120c24', hdr: 1, add: 0 }), e = c.fx.ribbon({ get: q, width: 0.2, life: 0.4, color: GLO, color2: '#6a4ab0', hdr: 2.4 });
      let k = 0;
      return { update(dt) { c.fx.burst({ at: q(), n: 1, sprite: 'shard', color: '#160f2a', add: 0, size: 0.5, aspect: 0.5, end: 0.8, life: 0.05 }); c.fx.burst({ at: q(), n: 1, sprite: 'star', color: '#e8dcff', size: 0.75, life: 0.05, hdr: 2.4 }); k += dt; if (k > 0.05) { k = 0; c.fx.burst({ at: q(), n: 1, sprite: ['smoke', 'smoke2'], color: '#342650', color2: NIGHT, add: 0, a: 0.55, size: [0.3, 0.5], end: 1.7, life: 0.4 }); } }, end() { r.kill(); e.kill(); const x = q(); c.fx.burst({ at: x, n: 8, sprite: 'shard', color: '#2a1e48', add: 0, vel: [2, 5], grav: 9, life: [0.3, 0.55], size: [0.12, 0.25] }); glints(c, x, 4); } };
    },
  },

  thornsnare: { // a hidden ring of silver thorns springs shut
    windup(c, e, h) { c.fx.burst({ at: h.bone('hand.R'), n: 10, sprite: 'leaf', color: '#4a7a68', color2: NIGHT, add: 0, up: [0.5, 1.5], radial: [0.3, 1], life: e.hitIn + 0.2, size: 0.2, spin: 5 }); },
    zone(c, z) {
      const at = c.w(z.pos), R = c.m(z.r), T = Math.max(0.5, z.until - z.born);
      const roots = c.fx.decal({ type: 'roots', at, r: R, life: Infinity, color: LEAF, color2: '#0c1614', add: 0, a: 0.85 }), rim = c.fx.decal({ type: 'ringglow', at, r: R, life: Infinity, color: SIL, hdr: 1.4, p: [0.035, 0, 0], a: 0.9 });
      for (let i = 0; i < 22; i++) { const a = i / 22 * 6.283, big = i % 2 ? 1 : 0.65, p = around(at, a, R * (i % 2 ? 0.97 : 0.84)); c.fx.burst({ at: up(p, 0.55 * big), n: 1, sprite: 'tooth', color: '#a79ee0', color2: '#5a4f90', add: 0.08, hdr: 1, size: 1.35 * big, aspect: 0.55, end: 1, life: T, rot: (Math.sin(a) > 0 ? 1 : -1) * 0.35, delay: 0 }); c.fx.burst({ at: up(p, 1.12 * big), n: 1, sprite: 'star', color: SIL, color2: VIO, size: 0.34, end: 0.3, life: 0.4, hdr: 2.4, delay: (i % 5) * 0.02 }); }
      return { end() { roots.kill(0.5); rim.kill(0.3); leaves(c, up(at, 0.4), 16, R * 0.8); } };
    },
    impact(c, e) { const at = c.w(e.pos), r = c.m(e.r); c.fx.decal({ type: 'shock', at, r, r1: r * 0.15, life: 0.3, color: SIL, hdr: 2.4 }); for (let i = 0; i < 4; i++) moon(c, at, r, i * 1.571, 0.45, 0.9); leaves(c, up(at, 0.3), 30, r * 0.9); c.fx.light({ at: up(at, 1.2), color: '#9fe8b0', i: 40, r: 9, life: 0.4 }); c.fx.shake(0.25, at); },
  },

  veilstep: { // she goes, a pale double stays
    cast(c, _e, h) { const p = h.pos(); leaves(c, up(p, 0.8), 16, 0.4); c.fx.burst({ at: up(p, 0.9), n: 14, r: 0.5, sprite: ['smoke', 'smoke2'], color: '#2c2150', color2: NIGHT, add: 0, a: 0.75, up: [0.2, 1.4], life: [0.4, 0.9], size: [0.6, 1.1], end: 1.6 }); },
    impact(c, e, h) {
      const at = c.w(e.pos);
      if (e.kind === 'blink') {
        const to = c.w(e.to!); c.fx.beam({ from: up(at, 0.7), to: up(to, 0.7), width: 1.5, color: VIO, hdr: 1.1, a: 0.55, life: 0.55, style: 3, fade: 0.4 }); c.fx.beam({ from: up(at, 0.9), to: up(to, 0.9), width: 0.28, color: GLO, life: 0.28, fade: 0.2 }); for (let i = 1; i < 5; i++) { const q: V3 = [at[0] + (to[0] - at[0]) * i / 5, 0.8, at[2] + (to[2] - at[2]) * i / 5]; feathers(c, q, 3, 0.4); } disc(c, at, 1.5, 0.45, 3.4, 0.8); c.fx.after(0.2, () => { disc(c, to, 1.5, 0.45, 0.8, 0.9); glints(c, up(to, 1), 8); });
        const sil = c.fx.solid({ type: 'bubble', at: up(at, 0.95), scale: [0.55, 1.15, 0.55], life: Infinity, color: SIL, hdr: 1.6, a: 0.7 }), sh = c.fx.solid({ type: 'shaft', at, scale: [0.7, 3.2, 0.7], life: Infinity, color: VIO, a: 0.55 }); let t = 0, k = 0, on = true; const off = () => { on = false; sil.kill(0.15); sh.kill(0.3); };
        if (h) { twin.get(h.player)?.(); twin.set(h.player, off); }
        c.fx.tick(dt => { t += dt; k += dt; if (!on || t > 3.6) { off(); return false; } if (k > 0.12) { k = 0; c.fx.burst({ at: up(at, 0.3), n: 1, r: 0.55, sprite: 'glow', color: SIL, color2: VIO, up: [0.8, 1.8], life: 0.7, size: 0.14, hdr: 2 }); } });
        return;
      }
      if (h) twin.get(h.player)?.();
      const r = c.m(e.r); c.fx.decal({ type: 'shock', at, r: 0.3, r1: r, life: 0.4, color: SIL, hdr: 2.4 }); disc(c, at, r * 0.9, 1, 1.2, 0.9); phases(c, at, r, 8, 0.8); c.fx.burst({ at: up(at, 0.9), n: 36, sprite: 'feather', color: SIL, color2: VIO, add: 0.4, vel: [3, 8], drag: 3, grav: 2, life: [0.5, 1], size: [0.22, 0.4], spin: 5 }); glints(c, up(at, 1), 18, 9); c.fx.light({ at: up(at, 1.4), color: GLO, i: 55, r: 10, life: 0.4 }); c.fx.shake(0.3, at);
    },
  },

  whisperwind: { // the wind draws her bow
    cast(c, _e, h) { const p = h.pos(); for (let i = 0; i < 3; i++) c.fx.slash({ at: up(p, 0.5 + i * 0.6), ang: i * 2.1, r: 1.5 - i * 0.2, w: 0.14, arc: 4.6, dur: 0.3, life: 0.6, color: SIL, color2: VIO }); leaves(c, up(p, 0.4), 12); },
    buff(c, h) {
      let t = 0, k = 0; const pos = (i: number) => (): V3 => { const a = t * 6 + i * 3.14; return around(h.pos(), a, 1, 1 + Math.sin(t * 3 + i * 2) * 0.6); };
      const rs = [0, 1].map(i => c.fx.ribbon({ get: pos(i), width: 0.1, life: 0.3, color: SIL, color2: VIO, hdr: 1.8, a: 0.8 })), d = c.fx.decal({ type: 'vortex', at: h.pos(), r: 1.3, life: Infinity, color: VIO, a: 0.3, p: [3, 4, 0] });
      return { update(dt) { t += dt; d.set({ at: up(h.pos(), 0.05) }); k += dt; if (k > 0.14) { k = 0; c.fx.burst({ at: up(h.pos(), 0.6), n: 1, r: 0.8, sprite: 'leaf', color: '#3c6456', add: 0, up: [0.5, 1.5], swirl: [2, 4], life: 0.7, size: 0.22, spin: 6 }); } }, end() { rs.forEach(r => r.kill()); d.kill(0.3); } };
    },
    projectile(c, p, at) { return arrow(c, at, p.vel, { len: 0.8, w: 0.1, tail: 0.05, color: SIL, a: 0.45 }); }, // the phantom arrow
  },

  sylvanmurmur: { // two owls arrive out of two rings of feathers
    windup(c, e, h) { const p = h.pos(); c.fx.burst({ at: up(p, 2.2), n: 12, r: 1, sprite: 'feather', color: SIL, color2: VIO, add: 0.3, up: [0.2, 1], swirl: [2, 3], life: e.hitIn + 0.4, size: 0.26, spin: 2 }); },
    impact(c, e) {
      const at = c.w(e.pos);
      for (const s of [-1, 1]) { const q: V3 = [at[0] + s * 1.15, at[1], at[2]]; let t = 0; const r = c.fx.ribbon({ get: () => t < 0.7 ? around(q, s * t * 11, 1 - t, 0.2 + t * 3.2) : null, width: 0.16, life: 0.45, color: SIL, color2: VIO }); c.fx.tick(dt => { t += dt; if (t > 0.7) { r.kill(); return false; } });
        disc(c, q, 1.35, 0.95, 1.6, 0.95); c.fx.decal({ type: 'shock', at: q, r: 0.2, r1: 1.6, life: 0.45, color: GLO, hdr: 1.8 }); feathers(c, up(q, 2), 14, 0.5); glints(c, up(q, 2.2), 7); }
      c.fx.light({ at: up(at, 2), color: GLO, i: 36, life: 0.6 });
    },
  },

  starfall: { // one arrow up, sixteen stars down
    windup(c, e, h) { const p = h.pos(); phases(c, p, 1.9, 8, e.hitIn + 0.9); c.fx.burst({ at: h.bone('hand.L'), n: 34, r: 2.6, ring: true, sprite: ['star', 'glow'], color: '#fff8e1', color2: GLO, radial: [-2.6 / e.hitIn, -2 / e.hitIn], life: e.hitIn, size: [0.1, 0.24], end: 1 }); },
    cast(c, _e, h) { const p = h.pos(); let t = 0; const q = (): V3 => up(p, 1.6 + t * 30), r = c.fx.ribbon({ get: () => t < 0.4 ? q() : null, width: 0.28, life: 0.35, color: '#fff8e1', color2: GLO, hdr: 2.6 }); c.fx.tick(dt => { t += dt; if (t > 0.4) { r.kill(); return false; } }); glints(c, up(p, 1.6), 14, 6); c.fx.light({ at: up(p, 2.5), color: '#fff8e1', i: 45, life: 0.35 }); },
    zone(c, z) {
      const at = c.w(z.pos), R = c.m(z.r), rim = c.fx.decal({ type: 'ringglow', at, r: R, life: Infinity, color: VIO, hdr: 1.5, p: [0.025, 0, 0], a: 0.85 }), night = c.fx.decal({ type: 'glow', at, r: R * 1.35, life: Infinity, color: '#0a0820', add: 0, a: 0.6, fadeIn: 0.3 }), full = disc(c, at, R * 0.98, 0.2, Infinity, 0.62);
      for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283, p = around(at, a, R * 0.9), life = z.until - z.born; c.fx.slash({ at: up(p, 0.07), ang: i < 4 ? 1.57 : -1.57, r: 0.45, w: 0.06 + 0.34 * (1 - Math.abs(i / 4 - 1)), arc: 3.8, dur: 0.2, life: life * 1.15, color: SIL, color2: VIO, hdr: 1.3, a: 0.75 }); }
      let key = '';
      return { update() { const p = z.p as any, k = p.i + ':' + p.tx; full.set({ p: [0.2 + 0.8 * Math.min(1, p.i / Math.max(1, p.count * 0.7)), 0, 0] }); if (k !== key && p.i < p.count) { key = k; const to = c.w({ x: p.tx, y: p.ty }), dur = Math.max(0.12, p.interval * 0.95), hr = c.m(p.hitR); fall(c, to, dur); c.fx.decal({ type: 'shock', at: to, r: hr, r1: hr * 0.2, life: dur, color: GLO, hdr: 1.6 }); } }, end() { rim.kill(0.6); night.kill(0.8); full.kill(0.8); } };
    },
    impact(c, e) {
      const at = c.w(e.pos), r = c.m(e.r);
      c.fx.decal({ type: 'cracks', at, r: r * 0.95, life: 2.2, color: GLO, color2: NIGHT, hdr: 1.6, add: 0.5, a: 0.8, fadeOut: 1.2 }); c.fx.decal({ type: 'ringglow', at, r: r * 0.55, life: 1.3, color: '#fff8e1', hdr: 1.6, p: [0.14, 0, 0], a: 0.8 }); c.fx.decal({ type: 'shock', at, r: r * 0.2, r1: r, life: 0.35, color: SIL, hdr: 2.2 }); c.fx.decal({ type: 'rays', at, r: r * 1.5, life: 0.5, color: '#fff8e1', color2: GLO, hdr: 1.6, p: [10, 0.05, 0], fadeOut: 0.35 });
      c.fx.burst({ at: up(at, 0.3), n: 1, sprite: 'star', color: '#fff8e1', size: 2.6, end: 0.3, life: 0.14, hdr: 2.4 }); c.fx.burst({ at: up(at, 0.2), n: 12, sprite: ['star', 'shard'], color: '#fff8e1', color2: VIO, radial: [1.5, 5], up: [2, 6], grav: 14, life: [0.35, 0.8], size: [0.1, 0.24], hdr: 2.2 }); c.fx.light({ at: up(at, 1.2), color: GLO, i: 38, r: 8, life: 0.3 }); c.fx.shake(0.32, at);
    },
  },
};
export default v;
