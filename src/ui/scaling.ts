// What makes an ability stronger: where its number comes from right now, and what an item or a lesson would change.
import type { AbilityDef, Attr, HeroDef, HeroState, PlayerState } from '../types';
import { C } from '../data/constants';
import { ABILITY_BY_ID, ATTR_LABEL, HERO_BY_ID } from '../data/heroes';
import { ITEM_BY_ID } from '../data/items';
import { ic, num } from './dom';
import { abilityAt, rankMult } from './rules';
import * as E from '../engine';

type Way = 'magic' | 'mend' | 'shot' | 'pet';
/** the number an ability is known for: name, base, per level, share of attack damage, how it grows, unit. The first one an ability has is the one */
const MAIN: [string, string, string, string, Way, string][] = [
  ['Shot damage', 'towerDmg', '', '', 'shot', ''], ['Damage', 'dmg', 'lvl', 'ad', 'magic', ''], ['Blast', 'explodeDmg', 'explodeLvl', '', 'magic', ''], ['Damage', 'dps', 'dpsLvl', '', 'magic', ' a second'], ['Burns near', 'auraDps', 'auraLvl', '', 'magic', ' a second'], ['Drains', 'drainDps', 'drainLvl', '', 'magic', ' a second'],
  ['Lightning', 'zapDmg', 'zapLvl', '', 'magic', ''], ['Shield', 'shield', 'shieldLvl', '', 'mend', ''], ['Heals', 'heal', 'healLvl', '', 'mend', ''], ['Regenerates', 'hot', 'hotLvl', '', 'mend', ' a second'], ['Burst', 'burst', 'burstLvl', '', 'magic', ''], ['When it opens', 'popDmg', 'popLvl', '', 'magic', ''], ['Poisoned attacks', 'strikeDot', 'strikeDotLvl', '', 'magic', ' a second'], ['Burn', 'dot', 'dotLvl', '', 'magic', ' a second'],
];
export interface Main { name: string; unit: string; way: Way; at: (h: HeroState, rank: number) => number }
/** null = this ability deals or mends nothing by itself */
export function mainOf(ab: AbilityDef): Main | null {
  const p = ab.p, row = MAIN.find(r => p[r[1]]); if (!row) return null; const [name, base, lvl, ad, w, unit] = row, way: Way = ab.kind === 'summon' ? 'pet' : w, b = p[base], l = p[lvl] ?? 0, a = p[ad] ?? 0;
  const at = (h: HeroState, rank: number): number => { const r = rankMult(ab.slot, Math.max(1, rank)), L = h.level, d = h.d;
    if (way === 'shot') return E.shotDamage(ab, h, Math.max(1, rank)); if (way === 'pet') return E.petDamage(ab, h, r); return way === 'mend' ? (b + l * L) * r * E.mend(h) : ((b + l * L) * d.spellAmp + a * d.dmg) * r; };
  return { name, unit: way === 'shot' ? (p.aura ? ' a second' : '') : ab.kind === 'zone' && base === 'heal' ? ' a second' : unit, way, at };
}
/** the same champion with something changed; the real one is never touched */
function ghost(h: HeroState, o: Partial<HeroState> = {}): HeroState { const g = { ...h, ...o, d: undefined as unknown as HeroState['d'] }; g.d = E.computeDerived(g, false); return g; }
/** a champion as he steps onto the field, for the screens before the match */
export function fresh(d: HeroDef): HeroState { return ghost({ defId: d.id, level: 1, bonus: { str: 0, agi: 0, int: 0, dmg: 0, armor: 0 }, items: [null, null, null, null, null, null], buffs: [], ranks: [1, 1, 1, 1], boons: [], hp: 1, r: 1 } as unknown as HeroState); }
/** a little more of one thing */
function more(h: HeroState, attr: number, dmg: number, sp: number): HeroState { const k = HERO_BY_ID[h.defId].attr, b = h.bonus, g = ghost(h, { bonus: { ...b, [k]: b[k] + attr, dmg: b.dmg + dmg } }), amp = g.d.spellAmp / (1 + g.d.sp / 100); g.d.sp += sp; g.d.spellAmp = (1 + g.d.sp / 100) * amp; return g; }

export interface Feed { total: number; own: number; attr: number; train: number; item: number; buff: number; attr10: number; dmg10: number; sp10: number }
/** takes everything away again, layer by layer: what is on him for a moment, his bag, his lessons, his attribute. What is left is the ability itself */
export function feed(m: Main, h: HeroState, rank: number): Feed {
  const v = (x: HeroState) => m.at(x, rank), full = v(h), a = ghost(h, { buffs: [] }), b = ghost(a, { items: [] }), c = ghost(b, { bonus: { str: 0, agi: 0, int: 0, dmg: 0, armor: 0 } }), pr = c.d[HERO_BY_ID[h.defId].attr], e = v(more(c, -pr, 0, 0)), va = v(a), vb = v(b), vc = v(c);
  return { total: full, own: e, attr: vc - e, train: vb - vc, item: va - vb, buff: full - va, attr10: v(more(h, 10, 0, 0)) - full, dmg10: v(more(h, 0, 10, 0)) - full, sp10: v(more(h, 0, 0, 10)) - full };
}
const plus = (n: number) => (n >= 9.95 ? `+${Math.round(n)}` : `+${+n.toFixed(1)}`);
/** the bar under an ability: who pays for its number */
export function feedHtml(ab: AbilityDef, h: HeroState, rank: number): string {
  const m = mainOf(ab); if (!m) return ''; const f = feed(m, h, rank), d = HERO_BY_ID[h.defId], at = ATTR_LABEL[d.attr], parts: [string, string, number][] = [['own', 'Level and rank', f.own], [d.attr, at, f.attr], ['item', 'Items', f.item], ['train', 'Training', f.train], ['buff', 'Right now', f.buff]]; const on = parts.filter(p => p[2] > 0.4), sum = on.reduce((s, p) => s + p[2], 0) || 1;
  const grow = [f.attr10 > 0.04 ? `10 ${at} <b>${plus(f.attr10)}</b>` : '', f.dmg10 > 0.04 ? `10 attack damage <b>${plus(f.dmg10)}</b>` : '', f.sp10 > 0.04 ? `10 spell power <b>${plus(f.sp10)}</b>` : ''].filter(Boolean).join('<i></i>');
  return `<div class="scal"><h4>${m.name} ${num(f.total)}${m.unit}, made of</h4><div class="feedbar">${on.map(p => `<i class="k${p[0]}" style="flex:${(p[2] / sum).toFixed(3)}"></i>`).join('')}</div><p class="fk">${on.map(p => `<span><i class="k${p[0]}"></i>${p[1]} <b>${num(p[2])}</b></span>`).join('')}</p><p class="grow">${grow}</p></div>`;
}

// ------------------------------------------------------------------ what a purchase changes
export interface Change { id: string; slot: number; name: string; from: number; to: number; unit: string }
/** weapon and abilities before and after an item goes into the bag (its parts leave it, as at the Forge). Owned already = what would be missing without it */
export function changes(p: PlayerState, id: string): Change[] {
  const h = p.hero, have = h.items.findIndex(x => x?.defId === id), items = h.items.slice(), I = (x: string) => ({ defId: x, readyAt: 0, counter: 0 }) as unknown as HeroState['items'][number];
  let a = ghost(h, { buffs: [] }), b: HeroState; if (have >= 0 && ITEM_BY_ID[id].rank > 1) { items[have] = null; b = a; a = ghost(h, { buffs: [], items }); } else { for (const k of E.itemPartsOwned(p, id)) items[k] = null; const at = items.indexOf(null); if (at >= 0) items[at] = I(id); else items.push(I(id)); b = ghost(h, { buffs: [], items }); }
  const out: Change[] = [], put = (i: string, slot: number, name: string, x: number, y: number, unit = '') => { if (Math.abs(y - x) >= 0.5) out.push({ id: i, slot, name, from: x, to: y, unit }); }, dps = (x: HeroState) => (x.d.dmg / x.d.atkInterval) * (1 + x.d.crit * (C.CRIT_MULT - 1)); put('weapon', -1, 'Blows', dps(a), dps(b), ' a second');
  for (let s = 0; s < 4; s++) { const ab = abilityAt(h, s), m = mainOf(ab); if (m) put(ab.id, s, ab.name, m.at(a, h.ranks[s]), m.at(b, h.ranks[s]), m.unit); }
  return out;
}
/** the same for a tome: the plain numbers it adds, and every blow and ability that hits harder for it */
export function tomeGain(p: PlayerState, attr: Attr): { plain: string; hits: Change[] } {
  const h = p.hero, a = ghost(h, { buffs: [] }), b = ghost(h, { buffs: [], bonus: { ...h.bonus, [attr]: h.bonus[attr] + C.TOME_GAIN[attr] } }), out: string[] = [], put = (n: number, t: string, d = 0) => { if (n >= (d ? 0.05 : 0.5)) out.push(`+${d ? +n.toFixed(d) : Math.round(n)}${t}`); };
  put(b.d.dmg - a.d.dmg, ' damage'); put(b.d.maxHp - a.d.maxHp, ' health'); put((a.d.atkInterval / b.d.atkInterval - 1) * 100, '% attack speed', 1); put(b.d.armor - a.d.armor, ' armour', 1); put((b.d.crit - a.d.crit) * 100, '% critical', 1); put(b.d.maxMana - a.d.maxMana, ' mana'); put(b.d.sp - a.d.sp, ' spell power'); if (out.length < 3) put(b.d.manaRegen - a.d.manaRegen, ' mana a second', 1); if (out.length < 3) put(b.d.hpRegen - a.d.hpRegen, ' health a second', 1);
  const hits: Change[] = [], add = (id: string, slot: number, name: string, x: number, y: number, unit = '') => { if (y - x >= 0.5) hits.push({ id, slot, name, from: x, to: y, unit }); }, dps = (x: HeroState) => (x.d.dmg / x.d.atkInterval) * (1 + x.d.crit * (C.CRIT_MULT - 1)); add('weapon', -1, 'Blows', dps(a), dps(b), ' a second');
  for (let s = 0; s < 4; s++) { const ab = abilityAt(h, s), m = mainOf(ab); if (m) add(ab.id, s, ab.name, m.at(a, h.ranks[s]), m.at(b, h.ranks[s]), m.unit); } return { plain: out.join(', '), hits };
}
export function changesHtml(p: PlayerState, id: string, icon: (id: string) => string, keys: string[]): string {
  const L = changes(p, id), n = HERO_BY_ID[p.hero.defId].name, have = p.hero.items.some(x => x?.defId === id) && ITEM_BY_ID[id].rank > 1; if (!L.length) return `<p class="fxn">No blow and no ability of ${n} hits harder with it.</p>`;
  return `<h4>${have ? `What it does for ${n}` : `With it, ${n} hits harder`}</h4><ul class="fx">${L.map(c => `<li title="${c.name.replace(/"/g, '')}">${c.id === 'weapon' ? ic('sword', 'wp') : icon(c.id)}<span>${c.slot < 0 ? c.name : `<kbd>${keys[c.slot]}</kbd>`}</span><em>${num(c.from)} ${ic('right')} <b>${num(c.to)}</b>${c.unit ? '<small>/s</small>' : ''}</em><u>+${Math.max(1, Math.round((c.to / Math.max(1, c.from) - 1) * 100))}%</u></li>`).join('')}</ul>`;
}
void ABILITY_BY_ID;
