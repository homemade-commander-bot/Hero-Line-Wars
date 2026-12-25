// Thrainn Oathhammer: nothing is cast, everything is struck. Bands of carved runes, standing rune stones, chains, one very large anvil, orange forge sparks.
import type { AbilityVfx, Vx } from '../types';
import type { V3 } from '../kit';
import { dust } from '../common';

const C1 = '#7df3ff', C2 = '#2aa6c8', S1 = '#ffb04a', S2 = '#e0480a', STONE = '#8a7a64';
const up = (p: V3, y: number): V3 => [p[0], p[1] + y, p[2]];
/** point at distance r and angle a (0 = +Z) around p */
const pol = (p: V3, a: number, r: number, y = 0.09): V3 => [p[0] + Math.sin(a) * r, y, p[2] + Math.cos(a) * r];
const line = (c: Vx, a: V3, b: V3, life = 0.8, w = 0.13, col = C1, hdr = 1.3) => c.fx.beam({ from: a, to: b, width: w, color: col, hdr, life, fade: Math.min(0.5, life * 0.6) });
/** a band of carved runes: the hard edge that marks a gameplay radius */
const band = (c: Vx, at: V3, r: number, life: number, o: { n?: number; col?: string; col2?: string; a?: number; spin?: number; field?: number; hdr?: number } = {}) => c.fx.decal({ type: 'runes', at, r: r / 0.97, life, yaw: 0, color: o.col ?? C1, color2: o.col2 ?? C2, hdr: o.hdr ?? 1.5, a: o.a ?? 1, p: [o.n ?? Math.max(8, Math.round(r * 5)), o.spin ?? 0, o.field ?? 0], fadeOut: life === Infinity ? 0.4 : life * 0.5 });
/** a square-cut rune stone breaks out of the road and sinks again */
const slab = (c: Vx, at: V3, yaw: number, scale: number, hold: number, k = 0, delay = 0) => c.fx.after(delay, () => { let t = 0; const lean = (Math.random() - 0.5) * 0.24, deep = -1.5 * scale; c.fx.prop(`p_rune${1 + k % 3}`, { at: [at[0], deep, at[2]], yaw, roll: lean, scale, life: hold + 0.6, fade: 0.25, up(i, dt) { t += dt; const a = Math.min(1, t / 0.13), out = Math.max(0, (t - 0.15 - hold) / 0.42); i.at[1] = deep * (1 - a) + Math.sin(a * Math.PI) * 0.18 * scale - out * out * 1.5 * scale; } }); dust(c.fx, at, 0.4, 3); });
const GLYPHS = [[[-.5,-1,-.5,1],[-.5,1,.5,.4],[.5,.4,-.5,-.1]], [[0,-1,0,1],[0,.2,.6,1],[0,.2,-.6,1]], [[-.5,-1,.5,-.2],[.5,-.2,-.5,.5],[-.5,.5,.5,1]], [[-.6,-1,-.6,1],[.6,-1,.6,1],[-.6,.5,.6,-.5]], [[0,-1,.6,0],[.6,0,0,1],[0,1,-.6,0],[-.6,0,0,-1]]];
/** an angular rune stamped flat into the road */
const rune = (c: Vx, at: V3, s: number, k: number, life: number, yaw = 0, col = C1) => { const sn = Math.sin(yaw), cs = Math.cos(yaw), q = (x: number, z: number): V3 => [at[0] + (x * cs + z * sn) * s, 0.09, at[2] + (z * cs - x * sn) * s]; for (const g of GLYPHS[k % GLYPHS.length]) line(c, q(g[0], g[1]), q(g[2], g[3]), life, Math.max(0.12, s * 0.28), col, 1.7); };
const sparks = (c: Vx, at: V3, n: number, v = 7) => c.fx.burst({ at: up(at, 0.15), n, sprite: 'streak', color: '#fff0c0', color2: S2, radial: [v * 0.3, v], up: [v * 0.2, v * 0.8], life: [0.2, 0.55], size: [0.06, 0.13], stretch: 0.06, grav: 16, hdr: 2.6 });
/** square-cut stone blocks thrown up */
const blocks = (c: Vx, at: V3, n: number, v: number, r = 0.6) => c.fx.burst({ at: up(at, 0.15), n, r, sprite: 'square', color: STONE, color2: '#4c4238', add: 0, hdr: 1, radial: [v * 0.15, v * 0.6], up: [v * 0.6, v * 1.25], life: [0.6, 1.1], size: [0.16, 0.4], end: 0.85, grav: 17, spin: [2, 8], bounce: true });
const flash = (c: Vx, at: V3, i: number, r: number, col = C1) => c.fx.light({ at: up(at, 1.6), color: col, i, r, life: 0.45 });
const gather = (c: Vx, at: V3, t: number, r: number) => c.fx.burst({ at: up(at, 0.6), n: 16, r, ring: true, sprite: 'ember', color: S1, color2: S2, radial: [-r / Math.max(0.2, t), -r / Math.max(0.3, t) * 0.7], life: Math.max(0.2, t), size: [0.07, 0.14], hdr: 2.6 });
/** a taut chain from a to b: broad links and narrow ones turn about, shot out link by link */
const chain = (c: Vx, a: V3, b: V3, life: number, delay: number) => { const d = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), n = Math.max(4, Math.round(d / 0.3)), P = (k: number): V3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k + 0.14, a[2] + (b[2] - a[2]) * k]; for (let i = 0; i < n; i++) c.fx.after(delay + i / n * 0.14, () => line(c, P(i / n), P((i + (i % 2 ? 1.1 : 0.75)) / n), life - delay, i % 2 ? 0.1 : 0.3, i % 2 ? '#e8f4ff' : '#7a9ab8', 1.1)); };

const v: Record<string, AbilityVfx> = {
  'attack:thrainn': {
    windup(c, e, h) { c.fx.after(Math.max(0, e.hitIn - 0.1), () => c.fx.trail({ get: () => h.tip('hammer') ?? h.tip('weapon.R'), dur: 0.2, life: 0.14, color: '#ffe0a0', color2: S2, hdr: 2 })); },
    cast(c, e: any) { const at = e.to as V3; if (!at) return; sparks(c, up(at, 0.6), 9, 5); c.fx.burst({ at: up(at, 0.6), n: 1, sprite: 'star', color: '#fff0c0', color2: S1, size: 1.1, end: 0.4, life: 0.16, hdr: 2.4 }); },
  },

  anvilfall: { // square dent: a diamond frame, rune corners, blocks along the rim
    windup(c, e, h) { gather(c, h.pos(), e.hitIn, 1.6); h.heat(0.8, e.hitIn + 0.5); c.fx.trail({ get: () => h.tip('hammer') ?? h.tip('weapon.R'), dur: e.hitIn + 0.6, life: 0.2, color: C1, color2: S2, hdr: 2.2 }); dust(c.fx, h.pos(), 0.8, 8); },
    impact(c, e, h) {
      const at = c.w(e.pos), r = c.m(e.r); band(c, at, r, 1.6, { field: 1 }); c.fx.decal({ type: 'shock', at, r: r * 0.2, r1: r * 1.05, life: 0.35, color: C1, hdr: 2 });
      for (let i = 0; i < 6; i++) { const a = i * 1.0472 + 0.4; slab(c, pol(at, a, r * 0.74, 0), a, 0.8, 1, i, 0.04 + i * 0.02); }
      c.fx.decal({ type: 'cracks', at, r: r * 0.85, life: 3, color: '#2aa6c8', color2: '#1a1612', hdr: 1.8, add: 0.5, fadeOut: 1.2 });
      for (let i = 0; i < 8; i++) blocks(c, pol(at, i * 0.785, r * 0.8, 0), 3, 5, 0.25);
      sparks(c, at, 30, 10); dust(c.fx, at, r * 0.8, 20); flash(c, at, 75, 11); c.fx.shake(0.55, at); if (h) c.fx.hitstop(60);
    },
  },

  hammerwave: { // a rolling wedge of rune-stone: chevrons as wide as the shot, stamps left behind
    windup(c, e, h) { gather(c, h.pos(), e.hitIn, 1.3); h.heat(0.6, e.hitIn + 0.3); },
    cast(c, _e, h) { const at = h.pos(); sparks(c, at, 22, 8); blocks(c, at, 8, 5); dust(c.fx, at, 1, 10); flash(c, at, 45, 8); c.fx.shake(0.3, at); },
    projectile(c, p, at) {
      const W = c.m(p.r); let prev = at(), a = 0, k = 1, acc = 0, n = 0;
      const tip = (): V3 => { const q = at(); return [q[0] + Math.sin(a) * 0.5, 0.35, q[2] + Math.cos(a) * 0.5]; };
      const wing = (s: number, back: number) => (): V3 => { const q = at(); return [q[0] + Math.sin(a + s * 1.5708) * W - Math.sin(a) * back, 0.12, q[2] + Math.cos(a + s * 1.5708) * W - Math.cos(a) * back]; };
      const q0 = at(); a = Math.atan2(p.vel?.x ?? 0, p.vel?.y ?? -1); prev = q0;
      const B = [1, -1].flatMap(s => [c.fx.beam({ from: tip, to: wing(s, 0.5), width: 0.34, color: C1, hdr: 2.4 }), c.fx.beam({ from: () => { const t = tip(); return [t[0] - Math.sin(a) * 0.8, 0.2, t[2] - Math.cos(a) * 0.8]; }, to: wing(s, 1.2), width: 0.18, color: C2, hdr: 2 })]);
      const l = c.fx.light({ get: () => up(at(), 1), color: C1, i: 22, r: 7, life: 9 });
      return { update(dt) { const q = at(), dx = q[0] - prev[0], dz = q[2] - prev[2], d = Math.hypot(dx, dz); if (d > 0.01) a = Math.atan2(dx, dz); prev = q; k += d; acc += dt; if (k > 1.3) { k = 0; rune(c, [q[0], 0, q[2]], 0.38, n++, 0.9, a); blocks(c, [q[0], 0, q[2]], 4, 4, W * 0.7); } if (acc > 0.05) { acc = 0; sparks(c, [q[0], 0, q[2]], 3, 4); c.fx.burst({ at: [q[0], 0.15, q[2]], n: 2, r: W * 0.8, sprite: 'dust', color: '#8d7c66', add: 0, a: 0.5, up: [0.3, 1], size: [0.5, 0.9], end: 1.8, life: [0.4, 0.7] }); } }, end() { for (const b of B) b.kill(0.15); l.kill(0.2); sparks(c, at(), 12, 6); } };
    },
  },

  chains: { // eight chains from anvil-pegs on the rim to the centre
    windup(c, e, h) { gather(c, h.pos(), e.hitIn, 1.4); },
    zone(c, z) {
      const at = c.w(z.pos), R = c.m(z.r), life = Math.max(0.5, z.until - z.born), root = Math.min(life, z.p.root ?? 1.9);
      band(c, at, R, life, { field: 1, spin: 0.08 }); band(c, at, R * 0.36, life, { n: 9, spin: -0.3, a: 0.8 });
      for (let i = 0; i < 8; i++) { const a = i / 8 * 6.2832, peg = pol(at, a, R, 0); chain(c, peg, pol(at, a + 0.5, R * 0.2, 0.35), root, i * 0.015); if (i % 2 === 0) slab(c, peg, a, 0.9, Math.max(0.6, life - 0.5), i); blocks(c, peg, 3, 4, 0.15); sparks(c, peg, 3, 4); }
      for (const u of c.near(at, R).slice(0, 8)) for (const s of [-1, 1]) chain(c, [u.pos[0] + s * (u.r + 0.5), 0, u.pos[2]], up(u.pos, u.h * 0.55), root, 0.12);
      dust(c.fx, at, R * 0.7, 14); flash(c, at, 45, 10); c.fx.shake(0.3, at);
      let done = false; return { update(_d, t) { if (!done && t - z.born >= root) { done = true; for (let i = 0; i < 8; i++) c.fx.burst({ at: pol(at, i * 0.785, R * 0.55, 0.3), n: 4, sprite: 'ring', color: '#a8b4c0', add: 0, radial: [1, 3], up: [1, 4], life: [0.35, 0.7], size: [0.18, 0.28], grav: 14, spin: [4, 9] }); } }, end() {} };
    },
  },

  seismicrift: { // one broken straight fissure, slabs thrust up along it
    windup(c, e, h) { gather(c, h.pos(), e.hitIn, 1.4); },
    impact(c, e, h) {
      const at = c.w(e.pos), L = c.m(e.r);
      for (let i = -5; i <= 5; i++) { const q: V3 = [at[0] + i / 5.5 * L, 0, at[2]]; blocks(c, q, 6, 7, 0.3); c.fx.burst({ at: up(q, 0.3), n: 2, sprite: 'square', color: STONE, color2: '#3c342c', add: 0, up: [4, 7], grav: 16, life: 0.7, size: [0.5, 0.8], rot: [-0.3, 0.3] }); }
      sparks(c, at, 30, 9); dust(c.fx, at, L * 0.6, 20, '#8d7058'); flash(c, at, 70, 12, S1); c.fx.shake(0.5, at); if (h) c.fx.hitstop(45);
    },
    zone(c, z) {
      const at = c.w(z.pos), H = c.m((z.p.len ?? z.r * 2) / 2), a = z.p.ang ?? 0, ux = Math.cos(a), uz = -Math.sin(a), W = c.m(30), life = z.until - z.born;
      const P = (s: number, o: number, y = 0.08): V3 => [at[0] + ux * s * H - uz * o, y, at[2] + uz * s * H + ux * o];
      const d = c.fx.decal({ type: 'rift', at: P(-1, 0, 0), w: W * 4.4, len: H * 2, yaw: a + Math.PI / 2, life: Infinity, color: S2, color2: '#ffc860', hdr: 2.2, add: 0, p: [0, H * 1.1, 0], fadeIn: 0.06 }), l = c.fx.light({ at: up(at, 0.8), color: S1, i: 26, r: H * 1.3, life: 30, flicker: 0.3 });
      for (let i = 0; i < 7; i++) slab(c, P(i / 3.3 - 0.91, (i % 2 ? 1 : -1) * W * 1.5, 0), a + (i % 2 ? 0 : Math.PI) + (Math.random() - 0.5) * 0.5, 0.75 + Math.random() * 0.4, Math.max(0.5, life - 0.6), i, 0.02 * Math.abs(i - 3)); void ux;
      let k = 0; return { update(dt) { k += dt; if (k > 0.09) { k = 0; c.fx.burst({ at: P(Math.random() * 2 - 1, 0, 0.1), n: 1, sprite: 'ember', color: S1, color2: S2, up: [1, 3], life: [0.4, 0.9], size: [0.07, 0.14], hdr: 2.6 }); } }, end() { d.kill(0.4); l.kill(0.4); } };
    },
  },

  runeward: { // six rune plates wheel around him inside a hexagon
    cast(c, _e, h) { const at = h.pos(); band(c, at, 2.3, 1.1, { n: 12, field: 1 }); c.fx.solid({ type: 'dome', at, scale: [0.5, 0.5, 0.5], scale1: [1.5, 2.3, 1.5], life: 0.45, color: C1, a: 0.6 }); blocks(c, at, 12, 4, 1); flash(c, at, 40, 7); },
    buff(c, h) {
      let a = 0; const N = 5, S = Array.from({ length: N }, (_, i) => c.fx.prop(`p_rune${1 + i % 3}`, { at: up(h.pos(), -1), scale: 0.62, life: 1e9, up(q) { const p = h.pos(), t = a + i * 6.2832 / N; q.at[0] = p[0] + Math.sin(t) * 1.3; q.at[1] = p[1] + Math.min(0.34, -0.8 + a * 2.4) + Math.sin(a * 1.7 + i * 1.3) * 0.07; q.at[2] = p[2] + Math.cos(t) * 1.3; q.yaw = t; q.pitch = -0.12; } }));
      const foot = band(c, h.pos(), 1.45, Infinity, { n: 10, spin: 0.7, a: 0.7 });
      return { update(dt) { a += dt * 1.6; h.tint([0.45, 0.85, 0.95], 0.2, 0.2); foot.set({ at: up(h.pos(), 0.05) }); }, end() { foot.kill(0.3); for (const b of S) b.kill(0.15); const p = h.pos(); c.fx.burst({ at: up(p, 1), n: 22, r: 1.2, ring: true, sprite: ['square', 'shard'], color: STONE, color2: '#4c4238', add: 0, radial: [2, 5], up: [1, 4], life: [0.4, 0.8], size: [0.12, 0.3], grav: 14, bounce: true }); flash(c, p, 26, 6); } };
    },
  },

  forgeheart: { // the furnace: a narrow chimney of sparks and hammer-beats ringing out
    cast(c, _e, h) { const at = h.pos(); h.heat(1, 0.9); for (let k = 0; k < 3; k++) c.fx.after(k * 0.22, () => { const p = h.pos(); sparks(c, up(p, 1), 14, 6); c.fx.decal({ type: 'shock', at: p, r: 0.4, r1: 1.5 + k * 0.7, life: 0.35, color: S1, hdr: 2 }); flash(c, p, 30, 6, S1); c.fx.burst({ at: up(p, 0.3), n: 12, r: 0.7, sprite: ['flame', 'flame2'], color: S1, color2: S2, up: [4, 8], life: [0.3, 0.55], size: [0.7, 1.2], end: 0.3, turb: 4, hdr: 2 }); }); c.fx.burst({ at: up(at, 1.2), n: 20, r: 0.3, sprite: 'ember', color: '#ffd27a', color2: S2, up: [3, 7], life: [0.4, 1], size: [0.08, 0.16], hdr: 2.8 }); band(c, at, 1.9, 1.2, { n: 10, col: '#ffc070', col2: S2, field: 1 }); },
    buff(c, h) { let k = 0, b = 0; const l = c.fx.light({ get: () => up(h.pos(), 1.1), color: S1, i: 18, r: 5, life: 60, flicker: 0.4 }); return { update(dt) { h.heat(0.6, 0.2); k += dt; b += dt; if (k > 0.09) { k = 0; c.fx.burst({ at: h.bone('chest'), n: 1, r: 0.35, sprite: 'ember', color: '#ffd27a', color2: S2, up: [1, 2.6], life: [0.4, 0.8], size: [0.07, 0.14], hdr: 2.6 }); } if (b > 1.1) { b = 0; c.fx.decal({ type: 'shock', at: h.pos(), r: 0.3, r1: 1.2, life: 0.35, color: S1, hdr: 1.6 }); sparks(c, h.pos(), 5, 3); } }, end() { l.kill(0.4); } }; },
  },

  anvilofages: { // a mountain-sized anvil of hard light falls on a square-marked field
    windup(c, e, h) { gather(c, h.pos(), e.hitIn, 2.2); h.heat(1, e.hitIn + 0.6); band(c, h.pos(), 2.2, e.hitIn + 0.4, { n: 11, spin: 1.2, field: 1 }); c.fx.solid({ type: 'shaft', at: h.pos(), scale: [1.1, 9, 1.1], life: e.hitIn + 0.2, color: C1, hdr: 1.3, a: 0.6 }); },
    cast(c, _e, h) { sparks(c, h.pos(), 24, 9); c.fx.decal({ type: 'shock', at: h.pos(), r: 0.4, r1: 2.4, life: 0.4, color: C1, hdr: 2 }); },
    zone(c, z) {
      const at = c.w(z.pos), R = c.m(z.r);
      if (z.kind === 'anvil') {
        const D = Math.max(0.2, z.until - z.born), S = R * 0.62, top = 15; let t0 = 0;
        const B = band(c, at, R, Infinity, { field: 1, spin: 0.15, a: 0.9 }), sh = c.fx.decal({ type: 'glow', at, r: R * 0.3, life: Infinity, color: '#04060a', add: 0, a: 0.8 }), beam = c.fx.solid({ type: 'shaft', at, scale: [R * 0.5, 14, R * 0.5], life: Infinity, color: C1, hdr: 0.9, a: 0.28, fadeIn: 0.2 });
        // the thing itself: hangs a breath in the sky, then comes down like a decision
        c.fx.prop('p_anvil', { at: [at[0], top, at[2]], yaw: 0.35, scale: S, life: D + 2.4, fade: 0.8, up(i, dt) { t0 += dt; const u = Math.min(1, t0 / D), f = u * u * u; i.at[1] = top * (1 - f); i.roll = 0.18 * (1 - f); i.heat = 0.35 * f * Math.max(0, 1 - (t0 - D)); if (t0 > D) { const q = t0 - D; i.at[1] = Math.max(0, Math.sin(Math.min(1, q / 0.16) * Math.PI) * 0.22) - Math.max(0, q - 1.5) ** 2 * 2.4; } } });
        return { update(_dt, t) { const u = Math.min(1, Math.max(0, (t - z.born) / D)); sh.set({ r: R * (0.25 + 0.75 * u * u) }); }, end() { sh.kill(0.3); B.kill(0.3); beam.kill(0.1); } };
      }
      const d = c.fx.decal({ type: 'cracks', at, r: R, life: Infinity, color: C2, color2: '#14100e', add: 0.45, hdr: 1.6 }); let k = 0, a = 0;
      const B = [band(c, at, R, Infinity, { spin: 0.12, a: 0.75 })];
      return { update(dt) { a += dt * 0.7; k += dt; if (k > 0.12) { k = 0; const q = pol(at, Math.random() * 6.28, Math.random() * R * 0.9, 0); sparks(c, q, 3, 3); c.fx.burst({ at: q, n: 1, sprite: 'square', color: STONE, add: 0, up: [1, 2.5], grav: 8, life: 0.5, size: [0.15, 0.3] }); } }, end() { d.kill(0.5); for (const b of B) b.kill(0.3); } };
    },
    impact(c, e, h) {
      if (e.kind !== 'anvilhit') return; const at = c.w(e.pos), r = c.m(e.r);
      band(c, at, r, 1.8, { field: 1, hdr: 2 }); c.fx.decal({ type: 'cracks', at, r, life: 4, color: C1, color2: '#1a1612', hdr: 2, add: 0.5, fadeOut: 1.8 }); c.fx.decal({ type: 'shock', at, r: r * 0.3, r1: r * 1.15, life: 0.4, color: C2, hdr: 1.6, p: [0.7, 0, 0] });
      for (let i = 0; i < 12; i++) { const q = pol(at, i * 0.5236, r * (i % 2 ? 0.95 : 0.55), 0); blocks(c, q, 5, 9, 0.4); if (i % 2) slab(c, pol(at, i * 0.5236 + 0.26, r * 0.86, 0), i * 0.5236 + 0.26, 1.05, 1.5, i, 0.05); }
      sparks(c, at, 60, 15); dust(c.fx, at, r, 34); flash(c, at, 55, 13); c.fx.shake(0.85, at); if (h) c.fx.hitstop(90);
    },
  },
};
export default v;
