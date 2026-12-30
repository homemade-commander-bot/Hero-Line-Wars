// Thin layer over the engine's own helpers: what the interface asks about prices, previews and counts.
import type { AbilityDef, GameState, HeroState, PlayerState, TeamId } from '../types';
import { C, type CouncilKey } from '../data/constants';
import { ITEM_BY_ID, RECIPES, type ItemDef } from '../data/items';
import { ABILITY_BY_ID, HERO_BY_ID } from '../data/heroes';
import { UNIT_BY_ID, type UnitSpec } from '../data/units';
import * as E from '../engine';

export const rankMult = E.rankMult, canRank = E.canAlloc, itemPrice = (p: PlayerState | null, id: string) => (p ? E.itemPriceFor(p, id) : ITEM_BY_ID[id].cost);
export const maxRank = (slot: number) => (slot === 3 ? E.MAX_ULT_RANK : E.MAX_BASIC_RANK);
export const everyone = E.allPlayers;
export const player = (g: GameState, id: number): PlayerState | null => { for (const t of g.teams) for (const p of t.players) if (p.id === id) return p; return null; };
/** the ability in a slot, as his boons have changed it */
export const abilityAt = (h: HeroState, s: number): AbilityDef => E.abilityOf(h, s) ?? HERO_BY_ID[h.defId].ult;

// ------------------------------------------------------------------ money
export const councilPrice = (p: PlayerState, k: CouncilKey) => E.councilCost(p, k), repairPrice = E.repairCost, keepPrice = E.keepCost, sellPrice = E.sellValue, income = E.incomeBreakdown;
export interface PartNode { id: string; def: ItemDef; owned: boolean; price: number; parts: PartNode[] }
/** the recipe as a tree, with the parts already in the bag ticked and the price that is left (same order of consumption as the engine) */
export function plan(p: PlayerState | null, id: string, bag = p ? p.hero.items.map(i => i?.defId ?? '') : [], root = true): PartNode {
  const def = ITEM_BY_ID[id], at = root ? -1 : bag.indexOf(id); if (at >= 0) { bag[at] = ''; return { id, def, owned: true, price: 0, parts: [] }; }
  const parts = def.components.map(c => plan(p, c, bag, false)); return { id, def, owned: false, price: def.components.length ? def.fee + parts.reduce((s, n) => s + n.price, 0) : def.cost, parts };
}
export const owns = (p: PlayerState | null, id: string) => !!p && p.hero.items.some(i => i?.defId === id);
const steps = (n: PartNode): PartNode[] => n.parts.filter(x => !x.owned).flatMap(x => [x, ...steps(x)]);
/** what one click should buy: the item itself if the purse allows it, else the dearest missing part that is affordable */
export function nextBuy(p: PlayerState, id: string): { id: string; price: number; whole: boolean } | null { const t = plan(p, id); if (p.gold >= t.price) return { id, price: t.price, whole: true }; const c = steps(t).filter(n => n.price <= p.gold).sort((a, b) => b.price - a.price)[0]; return c ? { id: c.id, price: c.price, whole: false } : null; }
/** the cheapest step toward an item, affordable or not */
export function nextStep(p: PlayerState, id: string): { id: string; price: number } { const t = plan(p, id), c = steps(t).filter(n => n.price > 0).sort((a, b) => a.price - b.price)[0]; return c && c.price < t.price ? { id: c.id, price: c.price } : { id, price: t.price }; }
/** the champion's recommended masterworks, in order; the first one not yet owned is the goal */
export const goal = (p: PlayerState): string | null => p.hero.items.every(i => i && ITEM_BY_ID[i.defId].rank === 3) ? null : (HERO_BY_ID[p.hero.defId].path ?? []).find(i => !owns(p, i)) ?? (E.shelfOpen(p.hero) ? null : ([HERO_BY_ID[p.hero.defId].role, 'tank'] as const).map(b => RECIPES.find(r => r.rank === 3 && r.builds.includes(b) && !owns(p, r.id))).find(Boolean)?.id ?? null);
export const shelfOpen = E.shelfOpen, tomePrice = E.tomeCost, tomesRead = E.tomesRead, masterworks = (p: PlayerState) => p.hero.items.filter(i => i && ITEM_BY_ID[i.defId].rank === 3).length;

// ------------------------------------------------------------------ warbands
export const levy = (g: GameState, p: PlayerState): number => { const l = E.levyOf(g, p); return l.skeleton + l.goblin; };
export const bodies = (g: GameState, team: TeamId) => g.teams[team].players.reduce((s, p) => s + p.sendQueue.length + levy(g, p), 0);
export const spec = (id: string): UnitSpec => UNIT_BY_ID[id];
export const worth = (ids: string[]) => ids.reduce((s, i) => { const u = UNIT_BY_ID[i]; return s + (u ? u.cost / (u.pack ?? 1) : 0); }, 0);
/** queue as [monster, count], biggest first */
export function muster(ids: string[]): [string, number][] { const m = new Map<string, number>(); for (const i of ids) m.set(i, (m.get(i) ?? 0) + 1); return [...m].sort((a, b) => (UNIT_BY_ID[b[0]]?.cost ?? 0) - (UNIT_BY_ID[a[0]]?.cost ?? 0)); }
export interface Omen { id: 'clash' | 'siege' | 'grub' | 'twilight'; at: number; name: string }
export function nextOmen(g: GameState): Omen { const o: Omen[] = [{ id: 'clash', at: g.nextClashAt, name: 'The Clash' }, { id: 'siege', at: g.nextBossAt, name: 'Korghul' }, { id: 'grub', at: g.nextGrubAt ?? 1e9, name: 'Gilded Grub' }, { id: 'twilight', at: g.nextTwilightAt, name: 'Twilight' }]; return o.filter(x => x.at > g.t).sort((a, b) => a.at - b.at)[0] ?? { id: 'twilight', at: g.t, name: 'Twilight' }; }
export const teamIncome = (g: GameState, t: TeamId) => g.teams[t].players.reduce((s, p) => s + p.income, 0); void C;

// ------------------------------------------------------------------ what a role is good at, and how it is doing right now
const pct = (x: number) => `${Math.round(x * 100)}%`, SW = (h: { attr: string; atkRange: number }) => (h.atkRange > 200 ? 0 : h.attr === 'str' ? C.SWEEP_STR : C.SWEEP_AGI);
/** [glyph, name, rule]: the passive that comes with a champion's role */
/** what a champion's blows on monsters are worth in 3 against 3 or in a long duel, in words; empty when there is nothing to say */
export function modeNote(id: string, trio: boolean, long: boolean): string { const k = (trio ? C.TRIO[id] : long ? C.LONG[id] : 1) ?? 1, l: string[] = []; if (Math.abs(k - 1) >= 0.03) l.push(`${k > 1 ? `${pct(k - 1)} more` : `${pct(1 - k)} less`} damage to monsters`); if (trio && C.THICK[HERO_BY_ID[id].role]) l.push(`allies within ${Math.round(C.LEAD_R / 26)} m deal ${pct(C.LEAD)} more${l.length ? '' : ' damage to monsters'}`); return l.length ? ` In ${trio ? '3 against 3' : 'a long war'}: ${l.join(', and ')}.` : ''; }
export function traitOf(id: string): [string, string, string] {
  const h = HERO_BY_ID[id], t = C.THICK[h.role], sw = SW(h), sweep = sw ? `Every swing also catches whatever stands in front, for ${pct(sw)} of the blow.` : '';
  if (t) return ['shield', 'In the Thick of It', `Monsters turn on this champion from ${h.role === 'tank' ? 'much' : 'somewhat'} further away, and each one within ${Math.round(C.THICK_R / 26)} m adds ${pct(t[0])} damage, up to ${pct(t[1])}. Stand in the middle. ${sweep}`];
  if (sw) return ['swords', 'Wide Swing', sweep]; return ['bow', 'Long Reach', 'Strikes from behind the line. Stay out of the crowd: nothing here softens a blow.'];
}
/** the thick-of-it bonus as a buff the HUD can show; nothing while alone */
export function crowdBuff(h: HeroState): { id: string; until: number; dmgPct: number } | null { const t = C.THICK[HERO_BY_ID[h.defId].role], n = h.mob ?? 0; return t && !h.dead && !h.home && n >= 2 ? { id: 'thick', until: 1e9, dmgPct: Math.min(t[1], n * t[0]) } : null; }
/** the same for whoever stands behind a front-liner of his own side */
export function ledBuff(h: HeroState): { id: string; until: number; dmgPct: number } | null { return h.led && !h.dead && !h.home ? { id: 'led', until: 1e9, dmgPct: C.LEAD } : null; }
/** a monster sent right now: the war hardens every warband, and the council's work comes on top (the engine applies the same when it marches) */
export function sentNow(g: GameState, p: PlayerState, u: UnitSpec): { hp: number; dmg: number; grown: number; crowd: number } { const m = g.t / 60, crowd = E.hordeHp(g), tw = 1 + g.twilightLevel * C.TWILIGHT_UNIT, hp = (1 + p.council.plating * C.PLATING_GAIN) * (1 + m * C.SEND_HP_PER_MIN) * tw, d = (1 + p.council.fury * C.FURY_GAIN) * (1 + m * C.SEND_DMG_PER_MIN) * tw; return { hp: Math.round(u.hp * hp * crowd), dmg: Math.round(u.dmg * d), grown: hp - 1, crowd }; }
/** the old wards of a keep: share of a monster's damage that gets through */
export const wards = (g: GameState) => Math.min(1, C.WARD_START + (1 - C.WARD_START) * (g.t / C.WARD_FADE));
