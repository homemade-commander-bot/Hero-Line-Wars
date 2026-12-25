// Tarvek the Wallwright: blueprint lines, planks, bolts and scaffold dust while a work rises; each tower then fires its own element.
import type { AbilityVfx, Vx } from '../types';
import type { TowerState, TowerKind } from '../../types';
import type { V3 } from '../kit';
import { dust, shock } from '../common';

const BLUE = '#5aa8ff', BRASS = '#ffcf5b', WOOD = '#a5713c', WOOD2 = '#5a3a1c', ICE = '#a8e0ff', ARC = '#7db8ff', FIRE = '#ff7733';
const up = (p: V3, y: number): V3 => [p[0], p[1] + y, p[2]];
const pol = (p: V3, a: number, r: number, y = 0.08): V3 => [p[0] + Math.sin(a) * r, y, p[2] + Math.cos(a) * r];
const line = (c: Vx, a: V3, b: V3, life: number, w = 0.08, col = BLUE, al = 1) => c.fx.beam({ from: a, to: b, width: w, color: col, hdr: 1.9, life, a: al, fade: Math.min(0.4, life * 0.5) });
const poly = (c: Vx, at: V3, r: number, n: number, life: number, w = 0.08, col = BLUE, turn = 0, gap = 0) => { for (let i = 0; i < n; i++) line(c, pol(at, turn + i / n * 6.2832, r), pol(at, turn + (i + 1 - gap) / n * 6.2832, r), life, w, col); };
const planks = (c: Vx, at: V3, n: number, r = 0.8) => c.fx.burst({ at: up(at, 0.3), n, r, sprite: 'square', color: WOOD, color2: WOOD2, add: 0, hdr: 1, aspect: 3.5, radial: [0.8, 2.5], up: [2.5, 6], life: [0.6, 1.1], size: [0.14, 0.22], end: 0.9, grav: 14, spin: [3, 10], bounce: true });
const bolts = (c: Vx, at: V3, n: number) => c.fx.burst({ at: up(at, 0.9), n, r: 0.6, sprite: 'streak', color: '#ffe9b0', color2: '#c87a1a', radial: [1.5, 5], up: [1, 4], life: [0.2, 0.5], size: [0.06, 0.11], stretch: 0.05, grav: 15, hdr: 2.2 });
const RANGE_COL: Record<TowerKind, string> = { ballista: BRASS, splinter: '#ffe09a', frost: ICE, tar: '#caa23a', tempest: ARC, flame: FIRE, citadel: BRASS };
const HEIGHT: Record<TowerKind, number> = { ballista: 2.7, splinter: 2.3, frost: 2.6, tar: 2.2, tempest: 3.2, flame: 2.3, citadel: 5 };

/** the rise: footprint drawn, scaffold posts and braces go up, then the finished range is snapped out */
function raise(c: Vx, tw: TowerState, at: V3) {
  const big = tw.kind === 'citadel', s = big ? 1.9 : 0.95, H = HEIGHT[tw.kind] * 0.9, D = 1.1, col = RANGE_COL[tw.kind];
  const Q = [0, 1, 2, 3].map(i => pol(at, Math.PI / 4 + i * Math.PI / 2, s));
  poly(c, at, s, 4, D + 0.3, 0.09, BLUE, Math.PI / 4); poly(c, at, s * 1.5, 4, D, 0.05);
  line(c, Q[0], Q[2], D, 0.05); line(c, Q[1], Q[3], D, 0.05);
  for (let i = 0; i < 4; i++) line(c, pol(at, i * Math.PI / 2, s * 1.1), pol(at, i * Math.PI / 2, s * 2), D, 0.05);
  let y = 0; const posts = Q.map(q => c.fx.beam({ from: q, to: () => [q[0], 0.1 + y, q[2]], width: big ? 0.16 : 0.1, color: '#d8964a', hdr: 1.3, life: D + 0.25 }));
  let t = 0, k = 0, lv = 0; c.fx.tick(dt => { t += dt; y = Math.min(1, t / D) * H; k += dt; if (lv < 3 && y > H * (lv + 1) / 3.2) { const h = y; lv++; for (let i = 0; i < 4; i++) { const a = Q[i], b = Q[(i + 1) % 4]; line(c, up(a, h), up(b, h), D + 0.2 - t, 0.09, '#d8964a'); } planks(c, up(at, h - 0.4), big ? 6 : 3, s); bolts(c, up(at, h - 0.9), 6); } if (k > 0.12) { k = 0; dust(c.fx, at, s * 0.8, big ? 5 : 3, '#a89470'); } return t < D; });
  planks(c, at, big ? 16 : 8, s); dust(c.fx, at, s, big ? 20 : 10, '#a89470'); if (big) c.fx.shake(0.65, at);
  c.fx.after(D, () => { const R = c.m(tw.baseRange); poly(c, at, R, 48, 1, 0.1, col, 0, 0.35); shock(c.fx, at, s * 2.5, col, { life: 0.4 }); bolts(c, up(at, H * 0.6), big ? 24 : 10); c.fx.light({ at: up(at, H), color: col, i: big ? 80 : 28, r: big ? 14 : 7, life: 0.5 }); if (big) { c.fx.solid({ type: 'column', at, scale: [2.4, 11, 2.4], life: 0.8, color: BRASS, color2: FIRE, a: 0.55 }); c.fx.shake(0.6, at); } });
}
/** a projectile that exists only to be seen: flies from a to b (optionally lobbed), then calls hit */
function fly(c: Vx, a: V3, b: V3, dur: number, arc: number, o: { len: number; w: number; col: string; tail: string; tw?: number; hit?: () => void }) {
  let t = 0; const P = (k: number): V3 => { k = Math.max(0, Math.min(1, k)); return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k + Math.sin(k * Math.PI) * arc, a[2] + (b[2] - a[2]) * k]; };
  const body = c.fx.beam({ from: () => P(t / dur - o.len), to: () => P(t / dur), width: o.w, color: o.col, hdr: 2.4 }), r = c.fx.ribbon({ get: () => P(t / dur), width: o.tw ?? o.w, life: 0.18, color: o.tail, hdr: 1.6, a: 0.7 });
  c.fx.tick(dt => { t += dt; if (t < dur) return true; body.kill(0.05); r.kill(); o.hit?.(); return false; });
}
const splashR = (c: Vx, tw: TowerState, fb: number) => c.m(tw.splash || fb);

function heavy(c: Vx, m: V3, to: V3) { bolts(c, up(m, -0.9), 5); fly(c, m, to, 0.14, 0, { len: 0.4, w: 0.24, col: '#ffe7b0', tail: BRASS, tw: 0.36, hit: () => { c.fx.burst({ at: to, n: 9, sprite: 'shard', color: '#d8b070', color2: WOOD2, add: 0, vel: [2, 6], grav: 13, life: [0.25, 0.55], size: [0.1, 0.2], spin: [4, 9] }); c.fx.burst({ at: to, n: 1, sprite: 'star', color: '#fff0c0', size: 1.3, end: 0.2, life: 0.1, hdr: 2.2 }); } }); }
function fan(c: Vx, m: V3, to: V3) { const d = Math.atan2(to[0] - m[0], to[2] - m[2]); for (let i = -2; i <= 2; i++) { const L = Math.hypot(to[0] - m[0], to[2] - m[2]); fly(c, m, i ? [m[0] + Math.sin(d + i * 0.11) * L, to[1] + Math.abs(i) * 0.1, m[2] + Math.cos(d + i * 0.11) * L] : to, 0.13, 0, { len: 0.22, w: 0.07, col: '#ffe09a', tail: WOOD }); } c.fx.burst({ at: to, n: 5, sprite: 'streak', color: '#ffe0a0', vel: [3, 7], stretch: 0.05, size: 0.07, life: [0.1, 0.2] }); }
function frost(c: Vx, tw: TowerState, at: V3, m: V3, to: V3) {
  const R = c.m(tw.baseRange); c.fx.decal({ type: 'shock', at, r: 0.6, r1: R, life: 0.45, color: ICE, hdr: 1.6, a: 0.7 }); c.fx.decal({ type: 'frost', at, r: R, life: 0.8, color: '#cfeeff', color2: '#3a6a9a', add: 0.5, a: 0.35 });
  c.fx.burst({ at: up(at, 0.25), n: 16, r: R * 0.95, sprite: 'flake', color: '#e8f8ff', color2: ICE, up: [0.3, 1.2], swirl: [0.5, 1.5], life: [0.5, 0.9], size: [0.14, 0.3] });
  line(c, m, to, 0.14, 0.14, ICE); c.fx.burst({ at: to, n: 4, sprite: 'shard', color: ICE, vel: [1, 3], life: 0.3, size: [0.1, 0.18] });
}
function tar(c: Vx, tw: TowerState, at: V3, m: V3, to: V3) {
  const R = c.m(tw.baseRange), g: V3 = [to[0], 0, to[2]];
  poly(c, at, R, 36, 0.5, 0.07, '#caa23a', 0, 0.45);
  fly(c, m, g, 0.34, 1.4, { len: 0.08, w: 0.28, col: '#8a6a18', tail: '#5a4410', hit: () => { c.fx.decal({ type: 'splat', at: g, r: 1.15, life: 2.6, color: '#1c1406', color2: '#4a3808', add: 0, a: 0.8, fadeOut: 1 }); c.fx.burst({ at: up(g, 0.2), n: 8, sprite: 'drop', color: '#2a1e06', color2: '#7a5a10', add: 0, vel: [1, 3], up: [1, 4], grav: 14, life: [0.3, 0.6], size: [0.12, 0.24] }); c.fx.burst({ at: up(g, 0.15), n: 3, r: 0.7, sprite: 'bubble', color: '#caa23a', size: [0.2, 0.4], end: 1.6, life: [0.3, 0.8] }); } });
}
function tempest(c: Vx, tw: TowerState, m: V3, to: V3) {
  c.fx.bolt({ from: m, to, color: ARC, width: 0.24, life: 0.2, forks: 2 });
  let prev = to; for (const u of c.near(to, splashR(c, tw, 80)).filter(u => Math.hypot(u.pos[0] - to[0], u.pos[2] - to[2]) > 0.2).slice(0, 4)) { const q = up(u.pos, u.h * 0.55); c.fx.bolt({ from: prev, to: q, color: '#b48cff', width: 0.13, life: 0.22, forks: 0 }); prev = q; }
  poly(c, [to[0], 0, to[2]], splashR(c, tw, 80), 14, 0.22, 0.06, ARC, Math.random() * 6, 0.5);
  c.fx.burst({ at: to, n: 8, sprite: 'spark', color: '#e0f0ff', color2: ARC, vel: [2, 6], life: [0.1, 0.25], size: [0.1, 0.22] }); c.fx.light({ at: up(to, 0.8), color: ARC, i: 24, r: 6, life: 0.18 });
}
function mortar(c: Vx, tw: TowerState, m: V3, to: V3) {
  const g: V3 = [to[0], 0, to[2]], r = splashR(c, tw, 100);
  c.fx.burst({ at: m, n: 4, sprite: ['smoke', 'smoke2'], color: '#4a3a30', add: 0, a: 0.6, up: [1, 2], size: [0.5, 0.9], end: 1.8, life: 0.6 });
  fly(c, m, g, 0.4, 3.2, { len: 0.06, w: 0.36, col: '#ffb24a', tail: FIRE, tw: 0.4, hit: () => { shock(c.fx, g, r, FIRE, { life: 0.35 }); poly(c, g, r, 20, 0.4, 0.09, FIRE); c.fx.burst({ at: up(g, 0.2), n: 18, r: r * 0.6, sprite: ['flame', 'flame2'], color: '#ffd27a', color2: '#c22a0a', up: [1, 3.5], life: [0.25, 0.6], size: [0.4, 0.8], end: 0.3, turb: 5, hdr: 2 }); c.fx.decal({ type: 'scorch', at: g, r: r * 0.8, life: 2.5, color: '#140a06', color2: FIRE, add: 0, a: 0.7, fadeOut: 1.2 }); c.fx.light({ at: up(g, 1), color: FIRE, i: 34, r: 7, life: 0.35 }); c.fx.shake(0.15, g); } });
}
const SHOTS: Record<TowerKind, (c: Vx, tw: TowerState, at: V3, to: V3, m: V3) => void> = {
  ballista: (c, _t, _a, to, m) => heavy(c, m, to), splinter: (c, _t, _a, to, m) => fan(c, m, to), frost: (c, t, a, to, m) => frost(c, t, a, m, to), tar: (c, t, a, to, m) => tar(c, t, a, m, to),
  tempest: (c, t, _a, to, m) => tempest(c, t, m, to), flame: (c, t, _a, to, m) => mortar(c, t, m, to),
  citadel: (c, t, a, to, m) => { mortar(c, t, m, to); heavy(c, up(m, -1.4), to); const n = c.near(a, c.m(t.baseRange)); n.slice(1, 3).forEach((u, i) => c.fx.after(0.1 + i * 0.12, () => (i ? tempest : (cc: Vx, _t: TowerState, mm: V3, q: V3) => fan(cc, mm, q))(c, t, up(m, -0.6), up(u.pos, u.h * 0.5)))); c.fx.decal({ type: 'shock', at: a, r: 1.5, r1: 4.5, life: 0.4, color: ICE, a: 0.6 }); c.fx.light({ at: m, color: BRASS, i: 40, r: 10, life: 0.2 }); },
};
const shot = (c: Vx, tw: TowerState, at: V3, to: V3) => SHOTS[tw.kind](c, tw, at, to, up(at, HEIGHT[tw.kind]));
/** standing dressing: a quiet sign of each tower's element, plus the overcharge glow */
function idle(c: Vx, tw: TowerState, at: V3) {
  raise(c, tw, at); let k = 0, o = 0; const y = HEIGHT[tw.kind];
  return { update(dt: number, t: number) {
    k += dt; o += dt;
    if (k > (tw.kind === 'citadel' ? 0.16 : 0.34)) { k = 0;
      if (tw.kind === 'frost') c.fx.burst({ at: up(at, y), n: 1, r: 0.6, sprite: 'flake', color: ICE, up: -0.6, life: 0.9, size: [0.12, 0.22] });
      else if (tw.kind === 'tar') c.fx.burst({ at: up(at, y * 0.7), n: 1, r: 0.5, sprite: 'drop', color: '#3a2a06', add: 0, grav: 7, life: 0.55, size: [0.12, 0.18] });
      else if (tw.kind === 'tempest') c.fx.bolt({ from: up(at, y), to: up(pol(at, Math.random() * 6.28, 0.8, 0), y - 0.9), color: ARC, width: 0.08, life: 0.12, forks: 0 });
      else if (tw.kind === 'flame' || tw.kind === 'citadel') c.fx.burst({ at: up(at, y * 0.85), n: 1, r: 0.3, sprite: 'flame', color: '#ffd27a', color2: '#c22a0a', up: [0.6, 1.4], life: 0.5, size: [0.3, 0.55], end: 0.3 });
    }
    if ((tw.overUntil ?? 0) > t && o > 0.5) { o = 0; poly(c, at, tw.kind === 'citadel' ? 2.2 : 1.2, 6, 0.45, 0.09, BRASS, t); bolts(c, up(at, y * 0.5), 5); }
  }, end() { planks(c, at, 14, 0.8); dust(c.fx, at, 1.2, 16, '#a89470'); } };
}
/** the order given: hammer on steel at his side, a blueprint square flicked to the site */
const order = (big = false): AbilityVfx => ({
  windup(c, e, h) { c.fx.burst({ at: h.bone('hand.R'), n: big ? 30 : 10, r: big ? 2 : 1, ring: true, sprite: 'glow', color: BLUE, radial: [-4, -2], life: Math.max(0.2, e.hitIn), size: 0.14 }); },
  cast(c, e, h) { const at = c.w(e.aim), from = h.bone('hand.R'); bolts(c, up(from, -0.9), 10); fly(c, from, up(at, 0.1), 0.18, 1.2, { len: 0.2, w: 0.1, col: BLUE, tail: BLUE, hit: () => { poly(c, at, big ? 2.6 : 1.3, 4, 0.5, 0.1, BLUE, Math.PI / 4); bolts(c, at, 8); } }); },
});

const KINDS: [string, TowerKind][] = [['ballista', 'ballista'], ['splinter', 'splinter'], ['frostpylon', 'frost'], ['tarpylon', 'tar'], ['tempestcoil', 'tempest'], ['flamebattery', 'flame'], ['citadel', 'citadel']];
const v: Record<string, AbilityVfx> = {
  'attack:tarvek': {
    cast(c, e: any) { const at = e.to as V3; if (!at) return; bolts(c, up(at, -0.3), 7); c.fx.burst({ at: up(at, 0.6), n: 4, sprite: 'square', color: WOOD, color2: WOOD2, add: 0, aspect: 3, vel: [1.5, 4], grav: 13, life: [0.3, 0.5], size: [0.08, 0.14], spin: [5, 10] }); },
  },
};
for (const [id, k] of KINDS) { v[id] = { ...order(k === 'citadel'), tower: idle, shot }; v['tower:' + k] = { tower: idle, shot }; }
export default v;
