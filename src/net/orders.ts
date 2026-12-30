// Everything a player can tell the game, as small messages. A match is its seed, its champions and the list of these orders: every copy of the rules that is given the same list
// plays the same match, to the last hit point. That is what duels over the net, replays, coming back after a dropped line and checking for cheats will stand on.
import * as E from '../engine';
import type { CouncilKey } from '../data/constants';
import type { Attr, GameState, PlayerState } from '../types';

export type Order =
  | { k: 'go'; x: number; y: number; a?: 1 } | { k: 'hit'; id: number } | { k: 'halt' } | { k: 'cast'; s: number; x: number; y: number } | { k: 'use'; s: number; x: number; y: number } | { k: 'home' }
  | { k: 'send'; id: string; n: number } | { k: 'buy'; id: string } | { k: 'sell'; s: number } | { k: 'tome'; a: Attr } | { k: 'council'; c: CouncilKey } | { k: 'keep' } | { k: 'mend' } | { k: 'learn'; s: number } | { k: 'boon'; i: number };

const num = (v: number, lo: number, hi: number) => (Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : lo), int = (v: number, hi: number) => num(v, 0, hi) | 0;
/** carries out one order. Whatever a changed client sends: nothing here does more than a click could */
export function obey(g: GameState, p: PlayerState, o: Order): void {
  const i = p.input, at = (x: number, y: number) => ({ x: num(x, 0, 1600), y: num(y, -200, 1700) });
  switch (o.k) {
    case 'go': i.moveTo = at(o.x, o.y); i.attackTarget = -1; i.attackMove = !!o.a; break;
    case 'hit': i.attackTarget = o.id | 0; break;
    case 'halt': i.stop = true; break;
    case 'cast': i.aim = at(o.x, o.y); i.cast[int(o.s, 3)] = true; break;
    case 'use': i.aim = at(o.x, o.y); i.useItem[int(o.s, 5)] = true; break;
    case 'home': i.recall = true; break;
    case 'send': for (let n = Math.min(10, o.n | 0); n > 0; n--) if (!E.trySend(g, p, o.id)) break; break;
    case 'buy': E.tryBuyItem(g, p, o.id); break;
    case 'sell': E.trySellItem(g, p, int(o.s, 5)); break;
    case 'tome': E.tryTome(g, p, o.a); break;
    case 'council': E.tryCouncil(g, p, o.c); break;
    case 'keep': E.tryUpgradeKeep(g, p); break;
    case 'mend': E.tryRepair(g, p); break;
    case 'learn': E.allocSkill(g, p, int(o.s, 3)); break;
    case 'boon': E.takeBoon(g, p, int(o.i, 2)); break;
  }
}

const F = new Float64Array(1), B = new Uint32Array(F.buffer);
/** one number that says whether two copies of a match are the same: everything that moves, lives or is spent goes into it, to the last bit */
export function seal(g: GameState): number {
  let h = 0x811c9dc5; const add = (v: number) => { F[0] = v; h = Math.imul(h ^ B[0], 0x01000193); h = Math.imul(h ^ B[1], 0x01000193); };
  add(g.t); add(g.nextId); for (const t of g.teams) { add(t.castleHp); for (const p of t.players) { const q = p.hero; add(p.gold); add(p.income); add(q.pos.x); add(q.pos.y); add(q.hp); add(q.mana); add(q.xp); for (const c of q.cds) add(c); add(q.bonus.str + q.bonus.agi * 7 + q.bonus.int * 31); } }
  for (const u of g.units) { add(u.id); add(u.pos.x); add(u.pos.y); add(u.hp); } for (const p of g.projectiles) { add(p.pos.x); add(p.pos.y); } add(g.zones.length); return h >>> 0;
}
