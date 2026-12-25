// ---------------------------------------------------------------------------
// The Barracks - monsters you pay to march on the enemy keep.
// Every send PERMANENTLY raises your income. Low tiers are the economy, high
// tiers are the pressure. Muster stock paces how fast any one kind can be sent.
// Numbers here are what actually walks the lane: no hidden multipliers.
// ---------------------------------------------------------------------------

import type { UnitDef } from '../types';
import { C } from './constants';

/** Engine-side extras on top of the shared UnitDef. */
export interface UnitSpec extends UnitDef {
  r: number; // body radius px
  mass: number; // resists shoves; a goblin is 1
  pack?: number; // bodies per purchase
  stock?: number; // muster stock cap (purchases)
  refill?: number; // seconds per purchase regained
  atk?: number; // seconds between attacks (default C.UNIT_ATK_PERIOD)
  wind?: number; // attack wind-up, seconds
  row?: number; // place in the marching formation: 0 vanguard, 1 line, 2 standard, 3 rear, 4 flank
  ccRes?: number; // share of crowd control ignored
}

// `range` is the reach beyond the bodies (edge to edge) for melee, centre to centre above 100.
export const UNITS: UnitSpec[] = [
  // ------------------------------------------------------------- Tier 1
  {
    id: 'goblin', name: 'Goblin Cutpurse', tier: 1, cost: 45, income: 3, pack: 3, stock: 4, refill: 12,
    hp: 115, dmg: 6.5, speed: 98, range: 14, r: 12, mass: 1, atk: 0.95, wind: 0.26, row: 1,
    special: 'cutpurse', trait: 'Come in threes, and in a hurry. Every blow on the keep steals 2 gold.',
    pal: { a: '#6fae4e', b: '#3c5d2a', c: '#e3b341' },
  },
  {
    id: 'skeleton', name: 'Skeleton Footman', tier: 1, cost: 40, income: 3, pack: 2, stock: 5, refill: 11,
    hp: 185, dmg: 9.5, speed: 67, range: 16, r: 13, mass: 1.2, wind: 0.32, row: 1,
    trait: 'March in pairs. Cheap, tireless, replaceable: the backbone of every horde.',
    pal: { a: '#e8e4d8', b: '#9a948a', c: '#4a4440' },
  },
  {
    id: 'wolf', name: 'Briarfang Wolf', tier: 1, cost: 40, income: 3, stock: 5, refill: 13,
    hp: 270, dmg: 13, speed: 108, range: 16, r: 16, mass: 1.6, atk: 1.05, wind: 0.28, row: 1,
    special: 'pack', trait: 'Pack hunter: +3 damage for every wolf beside it (up to +15).',
    pal: { a: '#7a6a58', b: '#4a3f33', c: '#c9484e' },
  },
  {
    id: 'imp', name: 'Imp Saboteur', tier: 1, cost: 50, income: 4, stock: 3, refill: 19,
    hp: 150, dmg: 8, speed: 82, range: 14, r: 12, mass: 0.9, wind: 0.26, row: 1,
    special: 'explode', trait: 'Its corpse sizzles, then blows: 95 damage to champions, summons and towers that stand too close.',
    pal: { a: '#d14f3a', b: '#7a2820', c: '#ffb347' },
  },
  // ------------------------------------------------------------- Tier 2
  {
    id: 'ogre', name: 'Ogre Mauler', tier: 2, cost: 120, income: 9, stock: 3, refill: 18,
    hp: 1400, dmg: 30, speed: 55, range: 20, r: 26, mass: 6, atk: 1.6, wind: 0.5, row: 0,
    trait: 'A walking wall of meat. Its overhead smash (marked on the ground) knocks champions flat.',
    pal: { a: '#9a8255', b: '#5d4d33', c: '#6fae4e' },
  },
  {
    id: 'priest', name: 'Grave Priest', tier: 2, cost: 140, income: 9, stock: 2, refill: 26,
    hp: 520, dmg: 13, speed: 62, range: 230, r: 14, mass: 1.3, atk: 1.5, wind: 0.4, row: 3,
    special: 'healer', trait: 'Mends the most wounded ally every 2 s. Stun it mid-prayer, or kill it first.',
    pal: { a: '#cfc4e8', b: '#5d5470', c: '#9fe8b0' },
  },
  {
    id: 'banner', name: 'Banner Wraith', tier: 2, cost: 160, income: 11, stock: 2, refill: 28,
    hp: 620, dmg: 11, speed: 62, range: 18, r: 15, mass: 1.4, wind: 0.34, row: 2,
    special: 'banner', trait: 'War-standard of the dead: allies near it deal +20% damage and march 15% faster. Rallies them every 8 s.',
    pal: { a: '#6a7a9a', b: '#2d3a52', c: '#c9484e' },
  },
  {
    id: 'revenant', name: 'Frost Revenant', tier: 2, cost: 170, income: 11, stock: 2, refill: 24,
    hp: 840, dmg: 20, speed: 60, range: 20, r: 18, mass: 2.6, atk: 1.25, wind: 0.4, row: 1,
    special: 'chill', trait: 'Aura of grave-cold: champions near it attack and move 25% slower.',
    pal: { a: '#a8d8e8', b: '#4a7a9a', c: '#dff6ff' },
  },
  {
    id: 'harpy', name: 'Harpy Skyrender', tier: 2, cost: 150, income: 10, stock: 3, refill: 20,
    hp: 480, dmg: 19, speed: 82, range: 230, r: 16, mass: 1.1, atk: 1.3, wind: 0.34, row: 4,
    flying: true, special: 'harass', trait: 'Flies (35% of weapon blows miss her). Rakes champions from above without breaking the march.',
    pal: { a: '#b58ad1', b: '#5d3a70', c: '#e8cba8' },
  },
  // ------------------------------------------------------------- Tier 3
  {
    id: 'golem', name: 'Stone Golem', tier: 3, cost: 400, income: 22, stock: 2, refill: 34,
    hp: 3900, dmg: 40, speed: 47, range: 24, r: 30, mass: 12, atk: 1.7, wind: 0.55, row: 0, ccRes: 0.35,
    spellResist: 0.45, trait: 'Living granite: shrugs off 45% of spell damage and a third of every stun.',
    pal: { a: '#8a8a92', b: '#55555d', c: '#6de0e8' },
  },
  {
    id: 'necro', name: 'Necrothurge', tier: 3, cost: 430, income: 23, stock: 1, refill: 44,
    hp: 1080, dmg: 20, speed: 57, range: 240, r: 15, mass: 1.4, atk: 1.6, wind: 0.42, row: 3,
    special: 'necro', trait: 'Raises the fallen around it as Skeleton Footmen, up to 10. Interrupt the chant.',
    pal: { a: '#3d3d52', b: '#1f1f30', c: '#7dff8a' },
  },
  {
    id: 'siege', name: 'Siege Juggernaut', tier: 3, cost: 520, income: 28, stock: 2, refill: 42,
    hp: 3000, dmg: 28, speed: 50, range: 20, r: 32, mass: 12, atk: 1.8, wind: 0.55, row: 0, ccRes: 0.3,
    special: 'siege', trait: 'Engine of ruin: ignores champions, rams whatever blocks the road, and deals 3.5x damage to the keep.',
    pal: { a: '#7a5d3a', b: '#4a3823', c: '#ff7733' },
  },
  {
    id: 'wyvern', name: 'Elder Wyvern', tier: 3, cost: 480, income: 26, stock: 2, refill: 40,
    hp: 2100, dmg: 34, speed: 70, range: 40, r: 30, mass: 5, atk: 1.4, wind: 0.42, row: 4,
    flying: true, special: 'wyvern', trait: 'Flies over the line and spits pools of acid at your feet. Keep moving.',
    pal: { a: '#4e8a5d', b: '#2a4d33', c: '#c5ff7d' },
  },
  // ----------------------------------------------------------- Legendary
  {
    id: 'avatar', name: 'Avatar of Ruin', tier: 3, legendary: true, cost: 1200, income: 45, stock: 1, refill: 95,
    hp: 9000, dmg: 95, speed: 43, range: 34, r: 40, mass: 30, atk: 1.9, wind: 0.6, row: 0, ccRes: 0.6,
    spellResist: 0.25, special: 'avatar',
    trait: 'A god of endings. Earth-shattering slams, and at half health a roar that routs champions.',
    pal: { a: '#2b2030', b: '#13101a', c: '#ff4d4d' },
  },
];

// ----------------------------------------------------------- Wildlife
// Neutral creeps that wander the lanes during lulls, and the Gilded Grub.
export const WILDLIFE: UnitSpec[] = [
  {
    id: 'gloomrat', name: 'Gloomrat', tier: 1, neutral: true, cost: 0, income: 0, bounty: 12,
    hp: 85, dmg: 0, speed: 78, range: 0, r: 10, mass: 0.7,
    trait: 'Scurries the lane. Easy gold for an idle blade.',
    pal: { a: '#6a5a44', b: '#3a3024', c: '#c9484e' },
  },
  {
    id: 'wisp', name: 'Vale Wisp', tier: 1, neutral: true, cost: 0, income: 0, bounty: 18,
    hp: 60, dmg: 0, speed: 100, range: 0, r: 9, mass: 0.5,
    trait: 'A drifting mote of old magic. Worth more, harder to pin.',
    pal: { a: '#9fe8d0', b: '#4a7a6a', c: '#dffff4' },
  },
  {
    id: 'tuskboar', name: 'Tusk Boar', tier: 1, neutral: true, cost: 0, income: 0, bounty: 30,
    hp: 280, dmg: 0, speed: 58, range: 0, r: 17, mass: 2.4,
    trait: 'Stout and stubborn. A meaty payday if you can drop it.',
    pal: { a: '#7a5d44', b: '#4a3829', c: '#e8d8b0' },
  },
  {
    id: 'grub', name: 'Gilded Grub', tier: 1, neutral: true, legendary: true, cost: 0, income: 0, bounty: 40,
    hp: 500, dmg: 0, speed: 47, range: 0, r: 26, mass: 20, ccRes: 1,
    trait: 'Ten seconds to beat the gold out of it. Coins spill with every wound; kill it for the rest.',
    pal: { a: '#f2c24b', b: '#a86a10', c: '#fff1c8' },
  },
];

// ----------------------------------------------------------- The Siege
// A neutral world-boss. Never sold in the barracks - the engine spawns it,
// scales its health to the clock, and pays a fat bounty to whoever fells it.
export const BOSSES: UnitSpec[] = [
  {
    id: 'titan', name: 'Korghul, the Wall-Eater', tier: 3, legendary: true, neutral: true,
    cost: 1400, income: 0, bounty: 220, // cost is only the AI's "how badly do I want this dead" weight
    hp: 2600, dmg: 60, speed: 38, range: 34, r: 56, mass: 100, atk: 2.0, wind: 0.6, ccRes: 0.75,
    spellResist: 0.2, special: 'boss',
    trait: 'A mountain that walks. Drawn to the mightiest keep; slams the earth, charges, roars the bold into flight, and eats walls.',
    pal: { a: '#3a2b3a', b: '#140e16', c: '#ff7b2e' },
  },
];

export const ALL_UNITS: UnitSpec[] = [...UNITS, ...WILDLIFE, ...BOSSES];
export const UNIT_BY_ID: Record<string, UnitSpec> = Object.fromEntries(ALL_UNITS.map(u => [u.id, u]));

/** Gold for killing ONE body (a goblin pair pays half its price each). */
export function bounty(def: UnitDef, raised: boolean, levy = false): number {
  if (def.neutral) return def.bounty ?? 10;
  if (raised || levy) return C.LEVY_BOUNTY;
  return Math.ceil((def.cost / ((def as UnitSpec).pack ?? 1)) * C.BOUNTY_PCT);
}

/** Send hotkeys - every barracks unit has a key (number row, then T Y U I for tier 3). */
export const UNIT_HOTKEY: Record<string, string> = {
  goblin: '1', skeleton: '2', wolf: '3', imp: '4',
  ogre: '5', priest: '6', banner: '7', revenant: '8', harpy: '9',
  golem: '0', necro: 't', siege: 'y', wyvern: 'u', avatar: 'i',
};
export const HOTKEY_UNIT: Record<string, string> =
  Object.fromEntries(Object.entries(UNIT_HOTKEY).map(([u, k]) => [k, u]));
