// Sounds that last: ground effects, auras, turrets, marching feet, Korghul's tread, a failing heart. Looks at the match a dozen times a second and keeps the right loops running.
import type { GameState } from '../types';
import { heard } from './map';
import type { AudioBank, LoopHandle } from './bank';

interface Want { key: string; name: string; x: number; y: number; gain: number; rate: number; end?: string }
const AURA = new Set(['emberhide', 'lifebloom', 'chargedhide', 'colossus']), END = new Set(['wyrmfire', 'tempest', 'thousandteeth', 'twinfang', 'colossus']), HEAVY = new Set(['ogre', 'golem', 'siege', 'avatar']), FLY = new Set(['harpy', 'wyvern', 'wisp', 'titan']);

/** the weather, wherever you stand */
const SKY: Record<string, [string, number][]> = { storm: [['sky.rain', 1], ['sky.wind', 0.55]], snow: [['sky.wind', 1]], moon: [['sky.night', 1]] };

export class Scene {
  private on = new Map<string, { h: LoopHandle | null; w: Want }>(); private shots = new Map<number, number>(); private lastT = -1; private still = 0;
  constructor(private bank: AudioBank) {}
  clear(fade = 0.3) { for (const v of this.on.values()) v.h?.stop(fade); this.on.clear(); this.shots.clear(); }
  tick(lx: number, ly: number) {
    const g = heard.game; if (!g || (g.over && g.t === this.lastT)) { if (this.on.size) this.clear(); return; }
    if (g.t === this.lastT) { if (++this.still > 25) { for (const v of this.on.values()) v.h?.set({ gain: 0 }); } } else this.still = 0; this.lastT = g.t; if (this.still) return;
    const W: Want[] = [], d = (x: number, y: number) => Math.hypot(x - lx, y - ly), add = (key: string, name: string, x: number, y: number, gain = 1, rate = 1, end?: string) => W.push({ key, name, x, y, gain, rate, end });
    for (const z of g.zones) if (z.ab && z.kind !== 'anvil' && z.kind !== 'collapse') add('z' + z.id, z.ab + '.loop', z.pos.x, z.pos.y, 1, 1, END.has(z.ab) ? z.ab + '.end' : undefined);
    for (const t of g.teams) for (const p of t.players) { const h = p.hero; if (h.dead) continue; for (const b of h.buffs) if (AURA.has(b.id)) add('b' + p.id + b.id, b.id === 'colossus' ? '' : b.id + '.loop', h.pos.x, h.pos.y, 1, 1, END.has(b.id) ? b.id + '.end' : undefined); }
    for (const q of g.projectiles) if (q.ab === 'twinfang') { add('p' + q.player, 'twinfang.loop', q.pos.x, q.pos.y, 1, 1, 'twinfang.end'); break; }
    for (const w of g.towers) { if (w.kind === 'frost' || w.kind === 'tar') { if (d(w.pos.x, w.pos.y) < 520) add('t' + w.id, `tower.${w.kind}.loop`, w.pos.x, w.pos.y); } else if (w.shotAt !== undefined) { const p = this.shots.get(w.id); if (p !== undefined && w.shotAt > p && g.t - w.shotAt < 0.4 && w.kind !== 'tempest') this.bank.play('tower.' + w.kind, { x: w.pos.x, y: w.pos.y }); this.shots.set(w.id, w.shotAt); } }
    for (const [n, k] of SKY[heard.sky] ?? []) add(n, n, lx, ly, k);
    this.horde(g, d, add); const me = g.teams.flatMap(t => t.players).find(p => p.id === heard.player)?.hero;
    if (me && !me.dead && !g.over && me.hp > 0 && me.hp < (me.d?.maxHp ?? 1) * 0.27) { const f = 1 - me.hp / (me.d.maxHp * 0.27); add('heart', 'heart', lx, ly, 0.55 + 0.6 * f, 1 + 0.3 * f); }
    W.sort((a, b) => d(a.x, a.y) - d(b.x, b.y)); const keep = new Set<string>(); for (const w of W.slice(0, 14)) { keep.add(w.key); const o = this.on.get(w.key); if (o) { o.w = w; o.h?.set(w); } else this.on.set(w.key, { h: w.name ? this.bank.loop(w.name, w) : null, w }); }
    for (const [k, v] of this.on) if (!keep.has(k)) { v.h?.stop(0.22); this.on.delete(k); if (v.w.end) this.bank.play(v.w.end, { x: v.w.x, y: v.w.y }); }
  }
  private horde(g: GameState, d: (x: number, y: number) => number, add: (key: string, name: string, x: number, y: number, gain?: number, rate?: number) => void) {
    const s = { l: 0, lx: 0, ly: 0, h: 0, hx: 0, hy: 0 };
    for (const u of g.units) { if (u.hp <= 0) continue; if (u.defId === 'titan') { const v = u.speed ?? 0; add('titan', 'u.titan.loop', u.pos.x, u.pos.y, v > 6 ? 1 : 0, Math.min(1.5, Math.max(0.8, v / 36))); continue; } if ((u.speed ?? 0) < 14 || FLY.has(u.defId) || u.wild) continue; const w = 1 / (1 + (d(u.pos.x, u.pos.y) / 260) ** 2); if (w < 0.08) continue; if (HEAVY.has(u.defId)) { s.h += w; s.hx += u.pos.x * w; s.hy += u.pos.y * w; } else { s.l += w; s.lx += u.pos.x * w; s.ly += u.pos.y * w; } }
    if (s.l > 0.25) add('light', 'horde.light.loop', s.lx / s.l, s.ly / s.l, Math.min(1.5, 0.3 + s.l / 6)); if (s.h > 0.15) add('heavy', 'horde.heavy.loop', s.hx / s.h, s.hy / s.h, Math.min(1.5, 0.4 + s.h / 3));
  }
}
