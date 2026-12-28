// How hard did that land? One place decides it, for the ear (audio/map.ts), the eye (view/gameview.ts) and the camera, so that all three tell the same story.
// It grows with what a blow achieved, never with what it cost: health taken, bodies struck, kills, a critical hit. An ability that hits nothing gets nothing.
import { ABILITY_BY_ID } from './data/heroes';
import type { GameEvent, Vec } from './types';

/** everything one player's blow did in one step of the battle. by = 'attack' or an ability */
export interface Blow { by: string; hero: string; ult: boolean; at: Vec; n: number; hurt: number; kills: number; crit: boolean; ids: number[]; /** 0 a scratch, 1 the end of the world */ power: number }

const ULT = new Map<string, boolean>();
const isUlt = (id: string) => { let u = ULT.get(id); if (u === undefined) ULT.set(id, (u = (ABILITY_BY_ID[id] as { slot?: number } | undefined)?.slot === 3)); return u; };

/** the blows of one player among the events of one step. Poison and fire that tick along are no blows */
export function blowsOf(evs: GameEvent[], me: number): Blow[] {
  const M = new Map<string, Blow>(); if (me < 0) return [];
  const of = (by: string): Blow | null => { let b = M.get(by); if (b) return b; const a = ABILITY_BY_ID[by]; if (!a && by !== 'attack') return null; M.set(by, (b = { by, hero: a?.hero ?? '', ult: isUlt(by), at: { x: 0, y: 0 }, n: 0, hurt: 0, kills: 0, crit: false, ids: [], power: 0 })); return b; };
  for (const e of evs) {
    if (e.t === 'dmg' && e.player === me && !e.tick && e.amount > 0 && e.by && (e.target === 'unit' || e.target === 'hero')) { const b = of(e.by); if (!b) continue; b.at.x += (e.pos.x - b.at.x) / (b.n + 1); b.at.y += (e.pos.y - b.at.y) / (b.n + 1); b.n++; b.hurt += Math.min(1, e.amount / Math.max(1, e.max ?? 300)); if (e.crit) b.crit = true; if (e.id !== undefined) b.ids.push(e.target === 'hero' ? -e.id - 2 : e.id); }
    else if (e.t === 'death' && e.player === me && e.by) { const b = M.get(e.by); if (b) b.kills++; }
  }
  const out = [...M.values()]; for (const b of out) b.power = power(b); return out;
}
/** a share of 0 to 1 that rises fast at first: the second monster struck matters more than the tenth. Abilities strike whole crowds, so each body counts for less: if everything is huge, nothing is */
export const power = (b: { by: string; hurt: number; kills: number; crit: boolean; ult: boolean }): number => 1 - Math.exp(-(b.by === 'attack' ? b.hurt * 0.8 + b.kills * 0.3 + (b.crit ? 0.5 : 0) : b.hurt * 0.22 + b.kills * 0.08 + (b.crit ? 0.2 : 0) + (b.ult ? 0.4 : 0)));
/** how heavy a champion's own weapon is, 0 to 1 */
export const HEFT: Record<string, number> = { thrainn: 1, joruun: 1, gorvana: 0.9, baldric: 0.75, tarvek: 0.7, maelis: 0.65, morrigan: 0.6, seraphine: 0.5, sylri: 0.5, vyrel: 0.45, korrigan: 0.45 };
