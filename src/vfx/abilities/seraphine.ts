// Seraphine, Dawnvoice: dawn light through stained glass - rose windows on the road, bursts of sun, standing organ pipes, staves of light, feathers. Never a fireball, never a wireframe.
import type { AbilityVfx, Vx, HeroRef } from '../types';
import type { V3 } from '../kit';

const DAWN = '#ffe6a0', GOLD = '#ffb224', ROSE = '#ff6f94', SKY = '#7db8ff', TAU = Math.PI * 2;
const up = (p: V3, y: number): V3 => [p[0], p[1] + y, p[2]];
const at2 = (p: V3, ang: number, r: number, y = 0): V3 => [p[0] + Math.sin(ang) * r, p[1] + y, p[2] + Math.cos(ang) * r];
type P = V3 | (() => V3);
const line = (c: Vx, from: P, to: P, width: number, color: string, life: number, o: { a?: number; hdr?: number; fade?: number } = {}) => c.fx.beam({ from, to, width, color, life, style: 2, hdr: o.hdr ?? 1.1, a: o.a ?? 1, fade: o.fade ?? Math.min(0.4, life * 0.6) });
/** a rose window of coloured light laid on the road */
const glass = (c: Vx, at: V3, r: number, life: number, o: { n?: number; color?: string; color2?: string; a?: number; hdr?: number; spin?: number; yaw?: number } = {}) => c.fx.decal({ type: 'window', at, r, life, yaw: o.yaw ?? 0, color: o.color ?? GOLD, color2: o.color2 ?? ROSE, hdr: o.hdr ?? 1.25, a: o.a ?? 0.8, p: [o.n ?? 8, o.spin ?? 0, life === Infinity ? 2 : 0], fadeOut: life === Infinity ? 0.4 : life * 0.5 });
/** a soft ring of light on the ground */
const ring = (c: Vx, at: V3, r: number, life: number, color = DAWN, a = 0.8, w = 0.06) => c.fx.decal({ type: 'ringglow', at, r, life, color, a, p: [w, 0, 0], fadeIn: 0.1 });
/** a burst of sun on the ground: long gold points, short rose ones */
const rays = (c: Vx, at: V3, r0: number, r1: number, n: number, life: number, a = 0.9) => c.fx.decal({ type: 'rays', at, r: r1, life, yaw: 0, color: DAWN, color2: ROSE, hdr: 1.7, a, p: [n, r0 / r1, 0], fadeOut: life * 0.6 });
/** one organ pipe of standing light */
const pipe = (c: Vx, at: V3, h: number, w: number, life: number, color = DAWN, delay = 0) => { c.fx.solid({ type: 'shaft', at, scale: [w, 0.2, w], scale1: [w, h, w], ease: 4, life, fadeOut: life * 0.6, color, color2: GOLD, hdr: 2.2, delay }); c.fx.decal({ type: 'glow', at, r: w * 3.2, life: life * 0.8, color, hdr: 1.6, a: 0.7, delay }); };
const feathers = (c: Vx, at: V3, n: number, o: { r?: number; ring?: boolean; up?: [number, number]; radial?: [number, number]; grav?: number; color?: string } = {}) =>
  c.fx.burst({ at, n, sprite: 'feather', color: o.color ?? DAWN, color2: ROSE, hdr: 1.6, add: 0.75, life: [0.7, 1.4], size: [0.2, 0.36], end: 0.7, spin: [1, 3], drag: 2, turb: 3, grav: 1.2, ...o });
const notes = (c: Vx, at: V3, n: number, r: number, color = GOLD) => c.fx.burst({ at, n, r, sprite: 'note', color, color2: ROSE, hdr: 1.6, add: 0.7, up: [0.8, 2], life: [0.6, 1.1], size: [0.24, 0.38], end: 0.8, rot: [-0.3, 0.3], turb: 2 });
const gather = (c: Vx, at: V3, n: number, life: number, r = 1.4) => c.fx.burst({ at, n, r, ring: true, sprite: 'star', color: DAWN, color2: GOLD, radial: [-r / life, -r / life * 0.8], life, size: [0.14, 0.24], hdr: 1.8 });
/** the pipes on her back sound */
const backPipes = (c: Vx, h: HeroRef, ht: number, life: number) => { let i = 0; for (const g of [1, 2, 3]) for (const s of ['L', 'R']) pipe(c, h.bone(`pipe${g}.${s}`), ht * (1.2 - g * 0.2), 0.09, life, i++ % 2 ? DAWN : GOLD, g * 0.04); };

const v: Record<string, AbilityVfx> = {
  'attack:seraphine': {
    windup(c, _e: any, h) { const t = h.tip('censer'); gather(c, t ? t[1] : h.bone('hand.R'), 5, 0.25, 0.7); },
    projectile(c, p, at) {
      const d = Math.hypot(p.vel.x, p.vel.y) || 1, fx = p.vel.x / d, fz = p.vel.y / d; const q = (k: number, s = 0): V3 => { const a = at(); return [a[0] + fx * k + fz * s, a[1], a[2] + fz * k - fx * s]; };
      const L = [line(c, () => q(-1.6), () => q(0.35), 0.3, DAWN, 4, { hdr: 2.2 }), line(c, () => q(0, -0.45), () => q(0, 0.45), 0.14, ROSE, 4, { hdr: 1.6 })];
      let k = 0; return { update(dt) { k += dt; if (k > 0.06) { k = 0; c.fx.burst({ at: at(), n: 1, sprite: 'note', color: GOLD, color2: ROSE, size: 0.28, life: 0.3, up: 0.5, add: 0.7 }); } }, end() { for (const l of L) l.kill(0.08); } };
    },
    cast(c, e: any) { const at = e.to as V3; c.fx.burst({ at, n: 1, sprite: 'star', color: DAWN, color2: GOLD, size: 1.5, end: 0.4, life: 0.22, hdr: 2.6 }); c.fx.burst({ at, n: 5, sprite: 'spark', color: DAWN, color2: ROSE, vel: [3, 6], life: [0.15, 0.3], size: [0.14, 0.24], hdr: 2.4 }); c.fx.decal({ type: 'glow', at: [at[0], 0, at[2]], r: 1.1, life: 0.3, color: GOLD, hdr: 1.6 }); feathers(c, at, 2, { up: [0.5, 1.5] }); },
  },

  aurumlance: { // a spear of dawn sung down a staff
    windup(c, e, h) { gather(c, h.bone('hand.L'), 20, Math.max(0.15, e.hitIn), 1.6); backPipes(c, h, 1.6, e.hitIn + 0.2); },
    cast(c, e, h) {
      const p = h.pos(), to = c.w(e.aim), a = Math.atan2(to[0] - p[0], to[2] - p[2]), len = c.m(700), nx = Math.cos(a), nz = -Math.sin(a);
      c.fx.decal({ type: 'staff', at: at2(p, a, 0.7), yaw: a, w: 2, len: len - 0.7, life: 0.75, color: GOLD, color2: ROSE, hdr: 1.8, a: 0.9, fadeOut: 0.35 });
      for (let i = 0; i < 7; i++) c.fx.after(i * 0.06, () => notes(c, at2(p, a, 1.5 + i * len / 8, 0.4), 1, 0.5));
      const m = at2(p, a, 0.8, 1.2); c.fx.burst({ at: m, n: 1, sprite: 'sun', color: DAWN, color2: GOLD, size: 2.2, end: 1.5, life: 0.3, hdr: 2.4 }); c.fx.burst({ at: m, n: 14, sprite: 'spark', color: DAWN, color2: ROSE, dir: [nz * -1, 0, nx], cone: 50, vel: [5, 11], life: [0.2, 0.4], size: [0.16, 0.3], hdr: 2.4 });
      c.fx.light({ at: m, color: DAWN, i: 45, r: 10, life: 0.35 });
    },
    projectile(c, p, at) {
      const d = Math.hypot(p.vel.x, p.vel.y) || 1, fx = p.vel.x / d, fz = p.vel.y / d, W = c.m(p.r); const q = (k: number, s = 0, y = 0): V3 => { const a = at(); return [a[0] + fx * k + fz * s, a[1] + y, a[2] + fz * k - fx * s]; };
      const L = [line(c, () => q(-3), () => q(0.9), 0.62, GOLD, 4, { hdr: 1.4, a: 0.55 }), line(c, () => q(-2.2), () => q(1), 0.26, DAWN, 4, { hdr: 2.6 }), ...[-1, 1].map(s => c.fx.ribbon({ get: () => q(-0.1, s * W * 0.9), width: 0.34, life: 0.16, color: ROSE, color2: GOLD, hdr: 1.8 }))];
      const head = c.fx.decal({ type: 'glow', at: [at()[0], 0, at()[2]], r: W * 1.7, life: 9, color: GOLD, hdr: 1.8, a: 0.8 });
      const l = c.fx.light({ get: () => at(), color: DAWN, i: 30, r: 7, life: 9 }); let k = 0;
      return { update(dt) { const g = at(); head.set({ at: [g[0], 0.05, g[2]] }); k += dt; if (k > 0.03) { k = 0; c.fx.burst({ at: q(0.7), n: 1, sprite: 'star', color: '#fff4d0', color2: GOLD, size: [0.7, 1], end: 0.2, life: 0.16, hdr: 2.6 }); if (Math.random() < 0.5) feathers(c, q(-0.8), 1, { r: 0.3, up: [0.3, 1] }); } }, end() { for (const x of L) x.kill(0.14); head.kill(0.15); l.kill(0.15); rays(c, [at()[0], 0, at()[2]], 0.1, 2.2, 8, 0.35); } };
    },
  },

  censerburst: { // the censer lands: a twelve-rayed sun under rose smoke
    windup(c, e, h) { c.fx.trail({ get: () => h.tip('censer'), dur: e.hitIn + 0.15, life: 0.25, color: DAWN, color2: ROSE, hdr: 1.8 }); const t = h.tip('censer'); if (t) gather(c, t[1], 12, Math.max(0.15, e.hitIn), 1.1); },
    cast(c, e, h) { const a = h.bone('hand.R'), b = c.w(e.aim, 0.2); let t = 0; c.fx.tick(dt => { t += dt; return t < 0.12; }); c.fx.ribbon({ get: () => { if (t >= 0.12) return null; const u = t / 0.12; return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u + Math.sin(u * Math.PI) * 2.2, a[2] + (b[2] - a[2]) * u]; }, width: 0.4, life: 0.2, color: DAWN, color2: GOLD, hdr: 2 }); },
    impact(c, e) {
      const at = c.w(e.pos), r = c.m(e.r); rays(c, at, r * 0.06, r * 1.08, 12, 0.7); ring(c, at, r, 0.7, DAWN, 0.9, 0.05); glass(c, at, r * 0.55, 0.9, { n: 6, a: 0.9 });
      pipe(c, at, 3.4, 0.45, 0.45);
      c.fx.burst({ at: up(at, 0.4), n: 16, r: r * 0.3, ring: true, sprite: ['smoke', 'smoke2'], color: '#e8b49a', color2: '#7a5448', add: 0, a: 0.5, radial: [r, r * 2], up: [0.3, 1.2], life: [0.7, 1.2], size: [0.8, 1.4], end: 1.7, drag: 2.8 });
      c.fx.burst({ at: up(at, 0.5), n: 30, r: 0.3, sprite: 'ember', color: DAWN, color2: GOLD, radial: [2, r * 2.4], up: [1, 5], grav: 8, life: [0.4, 0.9], size: [0.07, 0.13], hdr: 2.2 });
      c.fx.light({ at: up(at, 1.4), color: GOLD, i: 55, r: 11, life: 0.45 }); c.fx.shake(0.28, at);
    },
    zone(c, z) {
      const at = c.w(z.pos), R = c.m(z.r), edge = ring(c, at, R, Infinity, GOLD, 0.7, 0.045), bowl = glass(c, at, R * 0.42, Infinity, { n: 6, a: 0.5, spin: 0.25 }); const glow = c.fx.decal({ type: 'sun', at, r: R, life: Infinity, color: GOLD, a: 0.2, p: [12, 0, 0], fadeIn: 0.2 }); let k = 0, a = 0;
      return { update(dt) { k += dt; a += dt * 2.6; while (k > 0.09) { k -= 0.09; const q = at2(at, a + (Math.random() < 0.5 ? Math.PI : 0), R * (0.2 + Math.random() * 0.65), 0.3); c.fx.burst({ at: q, n: 1, sprite: ['smoke', 'smoke2'], color: '#efc4a8', color2: '#8a6458', add: 0, a: 0.55, up: [0.4, 1], swirl: [0.5, 1.2], life: [0.8, 1.3], size: [0.9, 1.4], end: 1.6 }); if (Math.random() < 0.5) c.fx.burst({ at: q, n: 1, sprite: 'ember', color: DAWN, color2: GOLD, up: [1, 2.5], life: 0.8, size: 0.09, turb: 5, hdr: 2 }); } }, end() { for (const l of [edge, bowl]) l.kill(0.4); glow.kill(0.4); } };
    },
  },

  choirchains: { // an eight-voice chord strung across the circle, hooks in whatever stands in it
    windup(c, e, h) { notes(c, h.bone('head'), 8, 0.6); gather(c, h.bone('head'), 16, Math.max(0.2, e.hitIn), 1.5); },
    zone(c, z) {
      const at = c.w(z.pos), R = c.m(z.r), N = 8;
      const net = [glass(c, at, R * 0.97, Infinity, { n: N, a: 0.55, hdr: 1.1 })];
      for (let i = 0; i < N; i++) { const q = at2(at, i * TAU / N, R); pipe(c, q, 2, 0.16, 0.8, DAWN, i * 0.025); }
      const floor = c.fx.decal({ type: 'ringglow', at, r: R, life: Infinity, color: GOLD, a: 0.5, p: [0.07, 0, 0], fadeIn: 0.2 });
      const targets: (V3 | null)[] = Array(N).fill(null), ids: number[] = [];
      const hooks = targets.map((_, i) => { const a = at2(at, i * TAU / N, R, 1.1); return c.fx.beam({ from: a, to: () => targets[i] ?? a, width: 0.22, color: GOLD, life: 30, style: 4, hdr: 1.05, a: 0.7, fade: 0.3 }); });
      c.fx.light({ at: up(at, 1.5), color: GOLD, i: 40, r: 11, life: 0.5 }); let k = 0, a = 0;
      return { update(dt) {
        const near = c.near(at, R); for (let i = 0; i < N; i++) { const u = near.find(n => n.id === ids[i]) ?? near.find(n => !ids.includes(n.id)); ids[i] = u ? u.id : -1; targets[i] = u ? [u.pos[0], u.pos[1] + u.h * 0.25, u.pos[2]] : null; }
        k += dt; a += dt; while (k > 0.11) { k -= 0.11; const i = (Math.random() * N) | 0, t = targets[i], b = at2(at, i * TAU / N, R, 1.1); if (t) { const u = Math.random(); c.fx.burst({ at: [b[0] + (t[0] - b[0]) * u, b[1] + (t[1] - b[1]) * u, b[2] + (t[2] - b[2]) * u], n: 1, sprite: 'ring', color: GOLD, size: 0.24, end: 1, life: 0.35 }); } notes(c, at2(at, a * 2 + i * TAU / N, R * 0.8, 0.3), 1, 0.2); }
      }, end() { for (const l of [...net, ...hooks]) l.kill(0.4); floor.kill(0.4); } };
    },
  },

  sanctified: { // a rose window laid on the road
    windup(c, e, h) { gather(c, up(h.pos(), 1.4), 18, Math.max(0.2, e.hitIn), 2); },
    zone(c, z) {
      const at = c.w(z.pos), R = c.m(z.r), L: { kill(f?: number): void }[] = [];
      L.push(glass(c, at, R, Infinity, { n: 8, color2: SKY, a: 0.95, hdr: 1.3, spin: 0.06 }), glass(c, at, R * 0.56, Infinity, { n: 8, color2: ROSE, a: 0.5, spin: -0.12, yaw: TAU / 16 }), ring(c, at, R, Infinity, GOLD, 0.6, 0.04));
      const glow = c.fx.decal({ type: 'glow', at, r: R, life: Infinity, color: DAWN, a: 0.22, fadeIn: 0.25 }), l = c.fx.light({ at: up(at, 2), color: DAWN, i: 22, r: 10, life: 30 });
      for (let i = 0; i < 8; i++) pipe(c, at2(at, i * TAU / 8 + TAU / 16, R * 0.5), 2.6, 0.2, 0.9, DAWN, i * 0.03); feathers(c, up(at, 2.5), 14, { r: R * 0.8 });
      let k = 0;
      return { update(dt) { k += dt; while (k > 0.1) { k -= 0.1; const q = at2(at, Math.random() * TAU, R * Math.sqrt(Math.random()), 0.2); c.fx.burst({ at: q, n: 1, sprite: 'plus', color: Math.random() < 0.5 ? DAWN : SKY, up: [0.8, 1.6], life: 0.9, size: [0.16, 0.26], hdr: 1.6 }); if (Math.random() < 0.25) feathers(c, up(q, 1.8), 1, { grav: 2 }); } }, end() { for (const x of L) x.kill(0.5); glow.kill(0.5); l.kill(0.4); } };
    },
  },

  benediction: { // an apse of pipes rises behind her; a six-sided choir shield
    windup(c, e, h) { gather(c, up(h.pos(), 1.3), 14, Math.max(0.15, e.hitIn), 1.5); },
    impact(c, e) { if (e.kind !== 'blessing') return; const at = c.w(e.pos); feathers(c, up(at, 2.6), 9, { r: 0.8, grav: 2.4 }); glass(c, at, 1.6, 0.9, { n: 6 }); c.fx.solid({ type: 'shaft', at, scale: [1, 5, 1], life: 0.7, color: DAWN, hdr: 1.4, a: 0.7, fadeOut: 0.5 }); },
    cast(c, _e, h) {
      const p = h.pos(); for (let i = -4; i <= 4; i++) pipe(c, at2(p, h.ang + Math.PI + i * 0.3, 1.5), 4 - Math.abs(i) * 0.55, 0.22, 1, i % 2 ? GOLD : DAWN, Math.abs(i) * 0.05);
      glass(c, p, 2.6, 1.1, { n: 6, a: 1 }); rays(c, p, 0.2, 3.6, 12, 0.7); notes(c, up(p, 1.8), 6, 0.8); c.fx.light({ at: up(p, 1.8), color: DAWN, i: 45, r: 10, life: 0.6 });
    },
    buff(c, h) {
      let t = 0, k = 0; const q = (i: number, y: number): V3 => at2(h.pos(), t * 0.9 + i * TAU / 6, 1.05, y);
      const dome = c.fx.solid({ type: 'bubble', at: up(h.pos(), 1), scale: [1.25, 1.45, 1.25], life: Infinity, color: GOLD, color2: DAWN, hdr: 1.1, a: 0.42, fadeIn: 0.25 }), foot = glass(c, h.pos(), 1.35, Infinity, { n: 6, a: 0.6, spin: 0.5 });
      const L = Array.from({ length: 3 }, (_, i) => c.fx.ribbon({ get: () => q(i * 2, 0.7 + Math.sin(t * 2.4 + i * 2) * 0.45), width: 0.2, life: 0.42, color: DAWN, color2: ROSE, hdr: 1.9 }));
      return { update(dt) { t += dt; k += dt; const p = h.pos(); dome.set({ at: up(p, 1) }); foot.set({ at: up(p, 0.05) }); if (k > 0.18) { k = 0; c.fx.burst({ at: q((Math.random() * 6) | 0, 0.6 + Math.random()), n: 1, sprite: 'feather', color: DAWN, color2: ROSE, size: 0.34, life: 0.5, up: 0.6, rot: [-0.3, 0.3], add: 0.75 }); } }, end() { for (const l of [...L, dome, foot]) l.kill(0.3); } };
    },
  },

  litany: { // the fast hymn: a staff whirling round her, the pipes on her back pounding the beat
    cast(c, _e, h) { const p = h.pos(); backPipes(c, h, 3, 0.6); rays(c, p, 0.1, 3, 8, 0.6); for (let i = 0; i < 3; i++) c.fx.after(i * 0.12, () => c.fx.decal({ type: 'shock', at: h.pos(), r: 0.5, r1: 2 + i * 0.7, life: 0.45, color: i % 2 ? GOLD : ROSE, hdr: 1.8 })); notes(c, up(p, 1.5), 14, 1, ROSE); c.fx.light({ at: up(p, 1.8), color: ROSE, i: 45, r: 10, life: 0.5 }); },
    buff(c, h) {
      let t = 0, k = 0, b = 0; const q = (a: number, j: number): V3 => at2(h.pos(), a, 1.35, 0.6 + j * 0.2 + Math.sin(a + t) * 0.3);
      const L = [0, 1, 2, 3, 4].flatMap(j => Array.from({ length: 7 }, (_, i) => line(c, () => q(t * 3.2 + i * 0.4, j), () => q(t * 3.2 + (i + 1) * 0.4, j), 0.12, j % 2 ? ROSE : GOLD, 60, { a: 0.3 + i * 0.1, hdr: 1.5 })));
      return { update(dt) { t += dt; k += dt; b += dt; if (k > 0.16) { k = 0; c.fx.burst({ at: q(t * 3.2 + Math.random() * 2.8, 2), n: 1, sprite: 'note', color: DAWN, color2: ROSE, size: 0.48, life: 0.45, up: 0.6, rot: [-0.3, 0.3] }); } if (b > 0.42) { b = 0; const s = Math.random() < 0.5 ? 'L' : 'R'; pipe(c, h.bone(`pipe${1 + ((Math.random() * 3) | 0)}.${s}`), 1.3, 0.08, 0.3, ROSE); } }, end() { for (const l of L) l.kill(0.3); } };
    },
  },

  judgement: { // nine held notes: an organ front of light descends on each
    windup(c, e, h) { const p = h.pos(), T = Math.max(0.3, e.hitIn); gather(c, up(p, 1.6), 50, T, 4); backPipes(c, h, 4.5, T + 0.4); glass(c, p, 4.2, T + 0.5, { n: 12, a: 1, spin: 0.5 }); c.fx.after(Math.max(0, T - 0.25), () => rays(c, h.pos(), 0.3, 6.5, 16, 0.6)); },
    cast(c, _e, h) { const p = h.pos(); c.fx.shake(0.65, p); notes(c, up(p, 2), 16, 1.2); c.fx.light({ at: up(p, 2), color: DAWN, i: 50, r: 12, life: 0.5 }); },
    zone(c, z) {
      let seen = '', mark: { kill(f?: number): void }[] = []; const clear = () => { for (const m of mark) m.kill(0.1); mark = []; };
      return { update() {
        const p = z.p, key = p.i < p.count ? `${p.tx},${p.ty}` : ''; if (key === seen) return; seen = key; clear(); if (!key) return;
        const at = c.w({ x: p.tx, y: p.ty }), r = c.m(p.hitR); mark = [glass(c, at, r * 0.98, Infinity, { n: 9, a: 0.6, hdr: 1, spin: 0.4 }), ring(c, at, r, Infinity, GOLD, 0.8, 0.05), c.fx.solid({ type: 'shaft', at, scale: [r * 0.5, 11, r * 0.5], life: Infinity, color: DAWN, hdr: 1, a: 0.3, fadeIn: 0.3 })];
      }, end: clear };
    },
    impact(c, e) {
      if (e.kind !== 'pillar') return; const at = c.w(e.pos), r = c.m(e.r);
      for (let i = -3; i <= 3; i++) pipe(c, [at[0] + i * r * 0.27, 0, at[2] + Math.abs(i) * 0.14], 7.5 - Math.abs(i) * 1.15, r * 0.11, 0.9, i % 2 ? GOLD : DAWN, Math.abs(i) * 0.025);
      c.fx.solid({ type: 'column', at, scale: [r * 0.45, 10, r * 0.45], scale1: [r * 0.15, 11, r * 0.15], life: 0.35, color: DAWN, color2: ROSE, a: 0.6 });
      glass(c, at, r, 1.1, { n: 9, a: 1.1, hdr: 1.6 }); rays(c, at, r * 0.1, r * 1.45, 16, 0.55); c.fx.decal({ type: 'shock', at, r: r * 0.5, r1: r * 1.2, life: 0.4, color: DAWN, hdr: 1.8 });
      feathers(c, up(at, 1), 14, { r: r * 0.6, up: [1, 5], radial: [1, 4] }); notes(c, up(at, 0.6), 5, r * 0.7);
      c.fx.burst({ at: up(at, 0.15), n: 12, r: r * 0.6, ring: true, sprite: ['smoke', 'dust'], color: '#d8c4a0', color2: '#6a5a48', add: 0, a: 0.45, radial: [2, 5], life: [0.5, 1], size: [0.6, 1.1], end: 1.8, drag: 3 });
      c.fx.light({ at: up(at, 2), color: DAWN, i: 70, r: 13, life: 0.45 }); c.fx.shake(0.45, at);
    },
  },
};
export default v;
