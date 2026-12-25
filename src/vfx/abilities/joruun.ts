// Joruun carries real weather: solid slate clouds, thick yellow forks into the ground, rain, wind that bends dust, thunder rings.
import type { AbilityVfx, Vx } from '../types';
import type { V3 } from '../kit';
import { dust, rubble, shock, healFx } from '../common';

const YEL = '#ffd92e', PALE = '#fff6b8', BLUE = '#8aa8c4', MIST = '#dfe6ff', SLATE = '#3a4460', DARK = '#1c2236', up = (p: V3, y: number): V3 => [p[0], p[1] + y, p[2]];
const rnd = (at: V3, r: number, y = 0): V3 => { const a = Math.random() * 6.283, q = Math.sqrt(Math.random()) * r; return [at[0] + Math.sin(a) * q, at[1] + y, at[2] + Math.cos(a) * q]; };
const cloud = (c: Vx, at: V3, r: number, n: number, size = 1.2, life = 0.8, a = 0.85) => c.fx.burst({ at, n, r, sprite: ['cloud', 'smoke', 'smoke2'], color: SLATE, color2: DARK, add: 0, a, vel: [0.1, 0.6], life: [life * 0.7, life], size: [size * 0.7, size * 1.2], end: 1.3, drag: 1 });
const rain = (c: Vx, at: V3, r: number, n: number) => c.fx.burst({ at: up(at, 3.6), n, r, sprite: 'streak', color: '#a8c8ff', color2: BLUE, a: 0.7, dir: [0.15, -1, 0], cone: 3, vel: [11, 14], life: [0.22, 0.3], size: [0.06, 0.1], stretch: 0.07 });
const bolt = (c: Vx, from: V3, to: V3, width: number, life = 0.22, forks = 3) => { c.fx.bolt({ from, to, width, color: YEL, hdr: 2.2, jag: 0.7, forks, life }); c.fx.bolt({ from, to, width: width * 0.3, color: PALE, hdr: 2.2, jag: 0.4, forks: 0, life: life * 0.7 }); };
const zap = (c: Vx, at: V3, n = 7) => c.fx.burst({ at: up(at, 0.3), n, sprite: ['bolt', 'spark'], color: PALE, color2: YEL, vel: [2, 6], up: [1, 3], life: [0.15, 0.35], size: [0.15, 0.35], grav: 10, hdr: 2.4 });
const scorch = (c: Vx, at: V3, r: number) => c.fx.decal({ type: 'scorch', at, r, life: 2.5, color: '#10121c', color2: '#6a5a20', add: 0, fadeOut: 1.2 });
const edge = (c: Vx, at: V3, r: number, life: number, col = YEL) => c.fx.decal({ type: 'ringglow', at, r, life, color: col, hdr: 1.6, fadeOut: life * 0.6 });
const wind = (c: Vx, at: V3, r: number, n: number) => c.fx.burst({ at: up(at, 0.7), n, r: 0.8, ring: true, sprite: 'streak', color: MIST, color2: BLUE, radial: [r * 2.5, r * 3.5], life: [0.2, 0.34], size: [0.1, 0.18], stretch: 0.08, drag: 1.5 });

const v: Record<string, AbilityVfx> = {
  'attack:joruun': {
    windup(c, e: any, h) { const w = e.n % 2 ? 'hand.L' : 'hand.R'; c.fx.burst({ at: h.bone(w), n: 5, r: 0.4, sprite: 'spark', color: YEL, life: e.hitIn, size: 0.14, hdr: 2.2 }); },
    cast(c, e: any) { const at = e.to as V3; zap(c, at, 6); shock(c.fx, at, 0.9, BLUE, { life: 0.22 }); cloud(c, up(at, 0.5), 0.2, 2, 0.5, 0.35, 0.6); },
  },

  thunderfist: { // a fist of cloud comes down with one fat stroke, then jumps sideways
    windup(c, e, h) { c.fx.burst({ at: h.bone('hand.R'), n: 18, r: 1.3, ring: true, sprite: ['spark', 'bolt'], color: YEL, radial: [-4, -2], life: e.hitIn, size: 0.2, hdr: 2.4 }); h.tint([1, 0.9, 0.3], 0.5, e.hitIn + 0.2); },
    impact(c, e) {
      const at = c.w(e.pos); if (e.r && c.m(e.r) > 4) return;
      const seen = (c as any).jf ?? 0, now = performance.now(); if (now - seen < 350) { zap(c, at); return; } (c as any).jf = now;
      let t = 0; const F = (y: number) => { cloud(c, up(at, y + 0.9), 0.5, 5, 1.3, 0.12, 0.95); for (let i = -1.5; i <= 1.5; i++) cloud(c, [at[0] + i * 0.55, y, at[2] + 0.35], 0.05, 1, 0.65, 0.12, 0.95); cloud(c, [at[0] - 1.15, y + 0.6, at[2] + 0.2], 0.05, 1, 0.75, 0.12, 0.95); };
      c.fx.tick(dt => { t += dt; F(Math.max(0.7, 3.4 - t * 22)); return t < 0.22; });
      bolt(c, up(at, 9), up(at, 0.3), 0.75, 0.3, 4); edge(c, at, 1.6, 0.5); shock(c.fx, at, 2.6, PALE, { life: 0.35 }); scorch(c, at, 1.4); rubble(c.fx, at, 12, 6); dust(c.fx, at, 1.2, 14, '#7a8090'); zap(c, at, 16);
      const near = c.near(at, c.m(190)).map(u => ({ u, d: Math.hypot(u.pos[0] - at[0], u.pos[2] - at[2]) })).filter(o => o.d > 0.3).sort((a, b) => a.d - b.d).slice(0, 3);
      near.forEach((o, i) => c.fx.after(0.08 + i * 0.05, () => { const q = up(o.u.pos, o.u.h * 0.5); bolt(c, up(at, 0.9), q, 0.3, 0.2, 1); zap(c, q); }));
      c.fx.light({ at: up(at, 2), color: YEL, i: 70, r: 11, life: 0.3 }); c.fx.shake(0.45, at); c.fx.hitstop(65);
    },
  },

  stormhurl: { // a boulder wearing its own cloud
    windup(c, e, h) { c.fx.burst({ at: up(h.pos(), 0.1), n: 12, r: 1.2, ring: true, sprite: 'shard', color: '#8a8178', add: 0, up: [2, 5], radial: [-2, -1], grav: 9, life: e.hitIn + 0.1, size: [0.15, 0.3], spin: [4, 9] }); rubble(c.fx, h.pos(), 8, 4); },
    projectile(c, p, at) {
      const q = () => up(at(), 1.2), rock = c.fx.solid({ type: 'orb', at: q(), scale: [0.55, 0.5, 0.55], life: Infinity, color: '#5a6a8a', color2: DARK, hdr: 1, add: 0 }), l = c.fx.light({ get: q, color: YEL, i: 18, r: 6, life: 9 }); let k = 0;
      return { update(dt) { const s = q(); rock.set({ at: s }); k += dt; if (k > 0.035) { k = 0; cloud(c, s, 0.45, 1, 0.8, 0.4, 0.7); const a = Math.random() * 6.283; c.fx.bolt({ from: s, to: [s[0] + Math.sin(a) * 1.1, s[1] - 0.3 + Math.random() * 0.9, s[2] + Math.cos(a) * 1.1], width: 0.14, color: YEL, hdr: 2.4, jag: 0.4, life: 0.08 }); } }, end() { rock.kill(0.05); l.kill(); } };
    },
    impact(c, e) {
      const at = c.w(e.pos), r = c.m(e.r);
      c.fx.burst({ at: up(at, 0.9), n: 22, r: 0.4, ring: true, sprite: ['cloud', 'smoke'], color: SLATE, color2: DARK, add: 0, a: 0.8, radial: [r * 2.2, r * 3.4], up: [0.2, 1.2], drag: 3.6, life: [0.45, 0.8], size: [0.8, 1.4], end: 1.4 });
      rubble(c.fx, at, 20, 8, '#7a7a86'); edge(c, at, r, 0.8); shock(c.fx, at, r, PALE, { life: 0.3, w: 1.4 }); scorch(c, at, r * 0.5);
      for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283 + 0.4; bolt(c, up(at, 1.1), [at[0] + Math.sin(a) * r, 0.1, at[2] + Math.cos(a) * r], 0.26, 0.2, 1); }
      c.fx.light({ at: up(at, 1.6), color: YEL, i: 60, r: 10, life: 0.3 }); c.fx.shake(0.45, at);
    },
  },

  staticfield: { // a cloud grounded: rim of low cloud, rain inside, the middle left clear
    windup(c, e, h) { cloud(c, up(h.pos(), 4), 1.5, 8, 1.2, e.hitIn + 0.4); },
    zone(c, z) {
      const at = c.w(z.pos), R = c.m(z.r), d = c.fx.decal({ type: 'vortex', at, r: R, life: Infinity, color: '#4a4478', color2: '#8a80c0', a: 0.45, add: 0.35, spin: 0.7, fadeIn: 0.25 }), d2 = c.fx.decal({ type: 'ringglow', at, r: R, life: Infinity, color: YEL, hdr: 1.4, a: 0.65, fadeIn: 0.2 });
      let k = 0, m = 0, a = 0, b = 0;
      return { update(dt) {
        a += dt * 0.9; k += dt; if (k > 0.07) { k = 0; for (let i = 0; i < 3; i++) { const q = a + i * 2.094; cloud(c, [at[0] + Math.sin(q) * R * 0.9, 0.55, at[2] + Math.cos(q) * R * 0.9], 0.3, 1, 0.9, 0.7, 0.6); } rain(c, at, R * 0.9, 4); }
        m += dt; if (m > 0.2) { m = 0; const p = rnd(at, R * 0.9, 0.08), q = rnd(p, 1.3, 0.1); c.fx.bolt({ from: p, to: q, width: 0.12, color: YEL, hdr: 2.2, jag: 0.6, forks: 1, life: 0.12 }); }
        b += dt; if (b > 0.6) { b = 0; const u = c.near(at, R), t = u.length ? u[(Math.random() * u.length) | 0].pos : rnd(at, R * 0.7), top = up(t, 4.5); cloud(c, top, 0.4, 4, 1, 0.55, 0.8); bolt(c, top, up(t, 0.2), 0.3, 0.18, 2); zap(c, t); c.fx.light({ at: up(t, 1.2), color: YEL, i: 25, r: 6, life: 0.15 }); }
      }, end() { d.kill(0.5); d2.kill(0.4); } };
    },
  },

  galeclap: { // two walls of air slam together, then everything blows outward
    windup(c, e, h) { for (const w of ['hand.L', 'hand.R']) c.fx.ribbon({ get: () => h.bone(w), width: 0.5, life: 0.2, color: MIST, color2: BLUE, hdr: 1.6 }).kill(e.hitIn + 0.1); c.fx.burst({ at: up(h.pos(), 1), n: 18, r: 3, ring: true, sprite: 'streak', color: MIST, radial: [-9, -6], life: e.hitIn, size: 0.12, stretch: 0.07 }); },
    impact(c, e, h) {
      const at = c.w(e.pos), r = c.m(e.r), yaw = h ? h.ang : 0;
      for (const s of [1, -1]) c.fx.slash({ at: up(at, 1.3), ang: yaw + s * 1.5708, r: r * 0.45, w: r * 0.25, arc: 2.1, tilt: 0, dur: 0.07, life: 0.28, color: '#ffffff', color2: BLUE, hdr: 1.8 });
      for (let i = 0; i < 3; i++) c.fx.decal({ type: 'shock', at, r: 0.5, r1: r * (1 - i * 0.16), delay: i * 0.1, life: 0.45, color: i ? BLUE : MIST, hdr: 2 });
      edge(c, at, r, 0.7, MIST); wind(c, at, r, 60); dust(c.fx, at, r, 30, '#9aa4b8'); cloud(c, up(at, 2.6), 0.9, 8, 1.1, 0.6, 0.75); bolt(c, up(at, 3.4), up(at, 1.3), 0.25, 0.14, 2);
      c.fx.light({ at: up(at, 1.8), color: MIST, i: 45, r: 11, life: 0.3 }); c.fx.shake(0.45, at); c.fx.hitstop(40);
    },
  },

  chargedhide: {
    cast(c, _e, h) { const at = h.pos(); for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283; bolt(c, up(at, 2), [at[0] + Math.sin(a) * 2, 0.1, at[2] + Math.cos(a) * 2], 0.2, 0.22, 1); } shock(c.fx, at, 2.4, YEL); zap(c, at, 16); c.fx.light({ at: up(at, 1.5), color: YEL, i: 40, life: 0.35 }); },
    buff(c, h) {
      const d = c.fx.decal({ type: 'aura', at: h.pos(), r: 1.5, life: Infinity, color: YEL, color2: BLUE, a: 0.5 }); let k = 0;
      const B = ['head', 'hand.L', 'hand.R', 'chest'];
      return { update(dt) { const p = h.pos(); d.set({ at: up(p, 0.05) }); h.tint([1, 0.9, 0.3], 0.25, 0.2); k += dt; if (k > 0.09) { k = 0; const i = (Math.random() * 4) | 0, from = h.bone(B[i]), to = Math.random() < 0.6 ? h.bone(B[(i + 1 + ((Math.random() * 3) | 0)) % 4]) : rnd(p, 1.5, 0.05); c.fx.bolt({ from, to, width: 0.13, color: YEL, hdr: 2.4, jag: 0.5, forks: 1, life: 0.1 }); } }, end() { d.kill(0.3); } };
    },
  },

  stormheart: { // he inhales a small storm; it beats twice in his chest
    cast(c, _e, h) {
      c.fx.burst({ at: up(h.pos(), 1.8), n: 26, r: 2.6, ring: true, sprite: ['cloud', 'smoke'], color: SLATE, color2: DARK, add: 0, a: 0.75, radial: [-5.5, -4], swirl: [3, 5], life: [0.4, 0.55], size: [0.6, 1.1], end: 0.3 });
      for (const [t, r] of [[0.45, 1.8], [0.72, 2.6]]) c.fx.after(t, () => { const q = h.bone('chest'); c.fx.solid({ type: 'orb', at: q, scale: [0.2, 0.2, 0.2], scale1: [0.9, 0.9, 0.9], life: 0.22, color: PALE, color2: YEL, a: 0.7 }); shock(c.fx, h.pos(), r, YEL, { life: 0.3 }); zap(c, q, 8); c.fx.light({ get: () => h.bone('chest'), color: YEL, i: 40, life: 0.25 }); h.heat(0.8, 0.2); });
      c.fx.after(0.45, () => healFx(c.fx, h.pos(), MIST));
    },
    buff(c, h) { let k = 0; return { update(dt) { k += dt; if (k > 0.11) { k = 0; for (const w of ['hand.L', 'hand.R']) { const q = h.bone(w); cloud(c, q, 0.1, 1, 0.45, 0.35, 0.8); c.fx.burst({ at: q, n: 1, r: 0.2, sprite: 'spark', color: YEL, life: 0.15, size: 0.2, hdr: 2.4 }); } } } }; },
  },

  openskywrath: { // the sky opens over him; every stroke is a tall forked tree of light
    windup(c, e, h) { cloud(c, up(h.pos(), 5.5), 3, 24, 2, e.hitIn + 0.8); h.heat(0.9, e.hitIn + 0.6); bolt(c, h.bone('hand.R'), up(h.pos(), 8), 0.4, e.hitIn, 3); },
    cast(c, _e, h) {
      let t = 0, k = 0; shock(c.fx, h.pos(), 7, MIST, { life: 0.8, w: 1.5 }); c.fx.shake(0.65, h.pos()); dust(c.fx, h.pos(), 4, 30, '#7a8090');
      c.fx.tick(dt => { t += dt; k += dt; if (k > 0.1) { k = 0; const p = h.pos(); cloud(c, [p[0] + (Math.random() - 0.5) * 14, 6, p[2] + (Math.random() - 0.5) * 12], 0.8, 1, 1.8, 1.2, 0.55); rain(c, p, 8, 8); } return t < 6; });
    },
    zone(c, z) { // the light goes out of the day; far-off sheet lightning
      const at = c.w(z.pos), R = Math.min(10, c.m(z.r)); let k = 0.3; const gloom = c.fx.decal({ type: 'glow', at, r: R * 1.15, life: Infinity, color: '#0b0d16', add: 0, a: 0.55, fadeIn: 0.5 });
      return { update(dt) { k -= dt; if (k < 0) { k = 0.35 + Math.random() * 0.5; c.fx.light({ at: [at[0] + (Math.random() - 0.5) * R, 8, at[2] + (Math.random() - 0.5) * R], color: PALE, i: 90, r: 18, life: 0.14 }); } }, end() { gloom.kill(0.8); } };
    },
    impact(c, e) {
      const at = c.w(e.pos), r = c.m(e.r), top: V3 = [at[0] + (Math.random() - 0.5) * 2, 10, at[2] - 1];
      cloud(c, up(at, 7), 1, 6, 1.8, 0.6); bolt(c, top, up(at, 0.15), 0.85, 0.3, 6); edge(c, at, r, 0.8); shock(c.fx, at, r * 1.15, PALE, { life: 0.35 }); scorch(c, at, r * 0.7);
      c.fx.decal({ type: 'cracks', at, r: r * 0.85, life: 1.6, color: YEL, color2: DARK, hdr: 1.8, add: 0.6, fadeOut: 0.9 }); zap(c, at, 16); rubble(c.fx, at, 8, 6); c.fx.light({ at: up(at, 2), color: YEL, i: 75, r: 12, life: 0.28 }); c.fx.shake(0.4, at);
    },
  },
};
export default v;
