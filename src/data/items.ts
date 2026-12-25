// ---------------------------------------------------------------------------
// The Forge. Three tiers, nothing hidden:
//   basic      - twelve honest components, bought outright
//   forged     - two basics + a small forge fee, with a power of its own
//   masterwork - one forged item + one more component + a fee; most forged
//                items can grow in two directions
// Buying a finished item also buys whatever parts are missing.
// ---------------------------------------------------------------------------

export interface ItemStats {
  dmg?: number;
  armor?: number;
  hp?: number;
  as?: number; // attack speed, fraction
  ms?: number; // move speed, fraction
  sp?: number; // spell power
  regen?: number; // hp/s
  manaRegen?: number;
  cdr?: number; // cooldown reduction, fraction
  lifesteal?: number; // fraction of attack damage returned as health
}

export type ItemProc =
  // forged
  | 'chain'       // every 4th attack: chain lightning
  | 'block'       // blocks flat damage on a cooldown
  | 'revive'      // once per match: rise at half health
  | 'ignite'      // ability hits set targets burning
  | 'galedash'    // ACTIVE: dash on use
  | 'cleave'      // melee attacks splash to nearby monsters
  | 'manaleech'   // kills restore mana
  | 'chillguard'  // melee attackers are slowed
  // masterworks
  | 'tempest'     // every 3rd attack: chain to 5, micro-stun
  | 'skybolt'     // every 4th attack: a bolt from the sky, scales with spell power
  | 'reaver'      // kills heal, more damage below half health
  | 'overheal'    // healing past full health becomes a shield
  | 'worldcleave' // 60% cleave all round, burning ground
  | 'kingsguard'  // periodically a spectral knight joins you
  | 'novablock'   // blocks a blow and answers with a holy nova
  | 'winter'      // slowing aura, frost nova when struck hard
  | 'ascend'      // explosive rebirth that recharges
  | 'cinders'     // stacking burns that spread on death
  | 'echo'        // every 5th spell is free and echoes
  | 'stormstep';  // ACTIVE: two dash charges, haste after each

export type ItemTier = 'basic' | 'forged' | 'masterwork';

export interface ItemDef {
  id: string;
  name: string;
  tier: ItemTier;
  rank: 1 | 2 | 3; // the tier as a number
  cost: number; // full price from nothing: every part and every fee
  fee: number; // forge fee paid when the parts are combined (0 for basics)
  components: string[]; // direct parts (empty for basics)
  stats: ItemStats;
  proc?: ItemProc;
  active?: boolean; // used from the item key
  procText?: string;
  riddle?: string; // flavour from the Forgemaster's old riddle book
  desc: string;
  builds: string[]; // hero archetypes that want it (HeroDef.role)
  theme: { c1: string; c2: string; glyph: string };
}

type Raw = Omit<ItemDef, 'rank' | 'cost' | 'fee' | 'components'> & { cost?: number; fee?: number; components?: string[] };

const RAW: Raw[] = [
  // ------------------------------------------------------------- basics
  {
    id: 'whetstone', name: 'Whetstone Blade', cost: 150, tier: 'basic',
    stats: { dmg: 12 }, desc: 'A soldier\'s sword, kept honest.', builds: ['bruiser', 'marksman', 'duelist'],
    theme: { c1: '#c9d4ee', c2: '#7a8aa8', glyph: 'sword' },
  },
  {
    id: 'ironbark', name: 'Ironbark Shield', cost: 150, tier: 'basic',
    stats: { armor: 4 }, desc: 'Cut from a tree that refused to fall.', builds: ['tank', 'bruiser', 'support'],
    theme: { c1: '#9a7d4e', c2: '#5d4a2a', glyph: 'shield' },
  },
  {
    id: 'boots', name: 'Swiftsilver Boots', cost: 200, tier: 'basic',
    stats: { ms: 0.12 }, desc: 'Quenched in quicksilver.', builds: ['marksman', 'duelist', 'support'],
    theme: { c1: '#bfd0d8', c2: '#6a8a96', glyph: 'boot' },
  },
  {
    id: 'gauntlets', name: 'Falcon Gauntlets', cost: 175, tier: 'basic',
    stats: { as: 0.2 }, desc: 'Feather-light, falcon-fast.', builds: ['marksman', 'duelist', 'bruiser'],
    theme: { c1: '#e3b341', c2: '#9a7820', glyph: 'fist' },
  },
  {
    id: 'orb', name: 'Emberglass Orb', cost: 200, tier: 'basic',
    stats: { sp: 20 }, desc: 'A coal that never went out, blown into glass.', builds: ['mage', 'support', 'builder'],
    theme: { c1: '#ff7733', c2: '#7a2820', glyph: 'orb' },
  },
  {
    id: 'vial', name: 'Moonwell Vial', cost: 150, tier: 'basic',
    stats: { regen: 2.4, manaRegen: 1.2 }, desc: 'Water that remembers the moon.', builds: ['mage', 'support', 'bruiser', 'duelist'],
    theme: { c1: '#a8d8e8', c2: '#4a7a9a', glyph: 'vial' },
  },
  {
    id: 'girdle', name: "Giant's Girdle", cost: 300, tier: 'basic',
    stats: { hp: 230 }, desc: 'Sized for someone who lost it badly.', builds: ['tank', 'bruiser'],
    theme: { c1: '#c9484e', c2: '#5d2a2a', glyph: 'belt' },
  },
  {
    id: 'focus', name: 'Runed Focus', cost: 300, tier: 'basic',
    stats: { cdr: 0.1, manaRegen: 0.8 }, desc: 'Carved with patient runes.', builds: ['mage', 'support', 'builder', 'tank'],
    theme: { c1: '#9d6df0', c2: '#4a3f6e', glyph: 'rune' },
  },
  {
    id: 'longblade', name: "Knight's Longblade", cost: 320, tier: 'basic',
    stats: { dmg: 26 }, desc: 'Four feet of disagreement.', builds: ['bruiser', 'marksman', 'duelist'],
    theme: { c1: '#dfe6ff', c2: '#5a6a8a', glyph: 'longsword' },
  },
  {
    id: 'tome', name: 'Tome of the Magus', cost: 360, tier: 'basic',
    stats: { sp: 36 }, desc: 'Heavier every time you learn what\'s in it.', builds: ['mage', 'support', 'builder'],
    theme: { c1: '#9d6df0', c2: '#2d2150', glyph: 'book' },
  },
  {
    id: 'plate', name: 'Dwarven Warplate', cost: 340, tier: 'basic',
    stats: { armor: 8 }, desc: 'Forged under a mountain, for people built like one.', builds: ['tank', 'bruiser', 'support'],
    theme: { c1: '#bfc8d8', c2: '#5a5a6e', glyph: 'plate' },
  },
  {
    id: 'charm', name: 'Wyrmscale Charm', cost: 250, tier: 'basic',
    stats: { hp: 150, manaRegen: 0.8 }, desc: 'One scale, still warm.', builds: ['mage', 'support', 'tank', 'builder'],
    theme: { c1: '#4e8a5d', c2: '#2a4d33', glyph: 'scale' },
  },
  // ------------------------------------------------------------- forged
  {
    id: 'stormfang', name: 'Stormfang', tier: 'forged', fee: 90,
    components: ['whetstone', 'gauntlets'],
    stats: { dmg: 18, as: 0.28 },
    proc: 'chain', procText: 'Every 4th attack: lightning leaps to 3 more monsters.',
    riddle: 'Sharpen the falcon\'s talons, and the sky itself will bite.',
    desc: 'A blade that hums before thunder does.', builds: ['marksman', 'duelist', 'bruiser'],
    theme: { c1: '#7db8ff', c2: '#e3b341', glyph: 'bolt' },
  },
  {
    id: 'aegissun', name: 'Bulwark of the Fallen Sun', tier: 'forged', fee: 100,
    components: ['ironbark', 'girdle'],
    stats: { armor: 6, hp: 300 },
    proc: 'block', procText: 'Every 6 s: blocks 50 damage from one blow.',
    riddle: 'An oak heart beating in a giant\'s chest fears no dawn.',
    desc: 'The last shield raised at the Battle of Dusk. It held.', builds: ['tank', 'support', 'bruiser'],
    theme: { c1: '#ffd86b', c2: '#9a7d4e', glyph: 'sunshield' },
  },
  {
    id: 'phoenix', name: 'Phoenix Diadem', tier: 'forged', fee: 120,
    components: ['orb', 'vial'],
    stats: { sp: 30, regen: 3.2, manaRegen: 1.5 },
    proc: 'revive', procText: 'Once per battle: death becomes fire, and you rise at half health.',
    riddle: 'Drown an ember in the moon\'s own well; it remembers the sun.',
    desc: 'Warm to the touch. Warmer when you die.', builds: ['mage', 'support', 'builder'],
    theme: { c1: '#ffb347', c2: '#ff5e2b', glyph: 'phoenix' },
  },
  {
    id: 'skyfire', name: 'Skyfire Grimoire', tier: 'forged', fee: 100,
    components: ['orb', 'focus'],
    stats: { sp: 32, cdr: 0.12, manaRegen: 0.8 },
    proc: 'ignite', procText: 'Your abilities set monsters burning (14 a second for 3 s).',
    riddle: 'Bind patient runes to restless glass, and your words become wildfire.',
    desc: 'The pages turn themselves toward whatever you hate.', builds: ['mage', 'builder', 'support'],
    theme: { c1: '#ff5e2b', c2: '#9d6df0', glyph: 'firebook' },
  },
  {
    id: 'windriders', name: 'Windrider Sabatons', tier: 'forged', fee: 90,
    components: ['boots', 'gauntlets'],
    stats: { ms: 0.15, as: 0.25 },
    proc: 'galedash', active: true, procText: 'ACTIVE: ride the gale. Dash 10 m toward your aim (18 s).',
    riddle: 'Teach your heels what the falcon knows.',
    desc: 'They never quite touch the ground.', builds: ['marksman', 'duelist', 'support'],
    theme: { c1: '#7df3df', c2: '#bfd0d8', glyph: 'wingboot' },
  },
  {
    id: 'bloodthorn', name: 'Bloodthorn Blade', tier: 'forged', fee: 90,
    components: ['whetstone', 'vial'],
    stats: { dmg: 18, regen: 2.4, manaRegen: 1.2, lifesteal: 0.12 },
    riddle: 'Water a blade like a rose, and it learns to drink.',
    desc: 'The thorns point inward. That\'s where the blood is.', builds: ['bruiser', 'duelist', 'marksman'],
    theme: { c1: '#c9484e', c2: '#5d2a2a', glyph: 'thorn' },
  },
  {
    id: 'dragonmaw', name: 'Dragonmaw Cleaver', tier: 'forged', fee: 100,
    components: ['longblade', 'girdle'],
    stats: { dmg: 32, hp: 250 },
    proc: 'cleave', procText: 'Attacks bite everything beside your target for 35% damage.',
    riddle: 'Feed a long blade a giant\'s appetite, and it will bite whole ranks.',
    desc: 'It is always slightly open.', builds: ['bruiser', 'tank', 'duelist'],
    theme: { c1: '#ff7733', c2: '#5d2a2a', glyph: 'cleaver' },
  },
  {
    id: 'folio', name: "Archmage's Folio", tier: 'forged', fee: 100,
    components: ['tome', 'focus'],
    stats: { sp: 46, cdr: 0.12, manaRegen: 0.8 },
    proc: 'manaleech', procText: 'Every monster you kill is worth 5 mana. Every death, a footnote.',
    riddle: 'Bind patient runes into a hungry book, and every death becomes a footnote.',
    desc: 'The margins write themselves.', builds: ['mage', 'builder', 'support'],
    theme: { c1: '#c5a8ff', c2: '#2d2150', glyph: 'folio' },
  },
  {
    id: 'wyrmguard', name: 'Wyrmguard Plate', tier: 'forged', fee: 100,
    components: ['plate', 'charm'],
    stats: { armor: 10, hp: 220, manaRegen: 0.8 },
    proc: 'chillguard', procText: 'Whatever strikes you up close is frostbitten: 25% slower for 1.5 s.',
    riddle: 'Scale over steel - the cold remembers who struck it.',
    desc: 'Frost creeps from the joints when it\'s angry.', builds: ['tank', 'support', 'bruiser', 'mage'],
    theme: { c1: '#a8d8e8', c2: '#2a4d33', glyph: 'frostplate' },
  },
  // --------------------------------------------------------- masterworks
  {
    id: 'tempestfury', name: "Tempest's Fury", tier: 'masterwork', fee: 270,
    components: ['stormfang', 'longblade'],
    stats: { dmg: 48, as: 0.36 },
    proc: 'tempest', procText: 'Every 3rd attack: lightning tears through 5 more monsters and stuns each for a heartbeat.',
    riddle: 'Give the storm a longer arm.',
    desc: 'It was a sword once. Now it is an opinion the sky holds.', builds: ['marksman', 'duelist', 'bruiser'],
    theme: { c1: '#8fd0ff', c2: '#ffe9a0', glyph: 'tempest' },
  },
  {
    id: 'skysplitter', name: 'Skysplitter', tier: 'masterwork', fee: 270,
    components: ['stormfang', 'tome'],
    stats: { dmg: 26, as: 0.34, sp: 46 },
    proc: 'skybolt', procText: 'Every 4th attack calls a bolt on your target: heavy area damage that grows with spell power.',
    riddle: 'Teach thunder to read, and it will learn your enemies\' names.',
    desc: 'Point it at something. Then stand back from the something.', builds: ['duelist', 'marksman', 'bruiser', 'mage'],
    theme: { c1: '#c5a8ff', c2: '#7db8ff', glyph: 'skybolt' },
  },
  {
    id: 'crimsonreaver', name: 'Crimson Reaver', tier: 'masterwork', fee: 290,
    components: ['bloodthorn', 'longblade'],
    stats: { dmg: 52, regen: 3, manaRegen: 1.2, lifesteal: 0.17 },
    proc: 'reaver', procText: 'Kills heal you for 3% of your health. Below half health you deal 25% more damage.',
    riddle: 'The rose grew a spine, and the spine grew an edge.',
    desc: 'It gets heavier as you get lighter.', builds: ['bruiser', 'duelist', 'marksman'],
    theme: { c1: '#ff4d5a', c2: '#3d0d10', glyph: 'reaver' },
  },
  {
    id: 'sanguine', name: 'Sanguine Bulwark', tier: 'masterwork', fee: 260,
    components: ['bloodthorn', 'girdle'],
    stats: { dmg: 24, hp: 400, regen: 4, manaRegen: 1.2, lifesteal: 0.15 },
    proc: 'overheal', procText: 'Healing past full health becomes a blood shield, up to 25% of your health.',
    riddle: 'A giant who drinks forgets how to fall.',
    desc: 'A shield that has never once been empty.', builds: ['bruiser', 'tank', 'duelist', 'marksman'],
    theme: { c1: '#d1373f', c2: '#e3b341', glyph: 'bloodshield' },
  },
  {
    id: 'worldcleaver', name: 'Worldcleaver', tier: 'masterwork', fee: 300,
    components: ['dragonmaw', 'longblade'],
    stats: { dmg: 66, hp: 320 },
    proc: 'worldcleave', procText: 'Attacks cleave everything around your target for 60%. Every 4th blow splits the ground and leaves it burning.',
    riddle: 'The maw is open. Give it something the size of a world.',
    desc: 'The dwarves refused to finish it. It finished itself.', builds: ['bruiser', 'tank', 'duelist'],
    theme: { c1: '#ff8a3a', c2: '#3a1a10', glyph: 'worldcleaver' },
  },
  {
    id: 'kingscrown', name: 'Crown of the Shattered King', tier: 'masterwork', fee: 260,
    components: ['aegissun', 'focus'],
    stats: { armor: 9, hp: 360, cdr: 0.14, manaRegen: 1.2 },
    proc: 'kingsguard', procText: 'Every 20 s a spectral kingsguard rises to fight beside you for 9 s.',
    riddle: 'Three oaths - oak, rune, and giant\'s blood - crown the dead king anew.',
    desc: 'It fits anyone willing to be followed by ghosts.', builds: ['tank', 'support', 'builder', 'mage'],
    theme: { c1: '#e3b341', c2: '#6a7a9a', glyph: 'crown' },
  },
  {
    id: 'bastiondusk', name: 'Bastion of Dusk', tier: 'masterwork', fee: 270,
    components: ['aegissun', 'plate'],
    stats: { armor: 17, hp: 400 },
    proc: 'novablock', procText: 'Every 5 s: blocks 90 damage from one blow and answers with a holy nova that burns and shoves everything near you.',
    riddle: 'Wall behind wall behind wall; and behind the last one, noon.',
    desc: 'Dusk came to the wall. Dusk went home.', builds: ['tank', 'bruiser', 'support'],
    theme: { c1: '#fff3c4', c2: '#8d99b8', glyph: 'bastion' },
  },
  {
    id: 'heartwinter', name: 'Heart of Winter', tier: 'masterwork', fee: 280,
    components: ['wyrmguard', 'tome'],
    stats: { armor: 11, hp: 330, sp: 46, manaRegen: 1.2 },
    proc: 'winter', procText: 'Monsters near you are 20% slower. A heavy blow against you answers with a frost nova that freezes them solid (8 s).',
    riddle: 'Read the cold a story, and it will not let anyone leave.',
    desc: 'It beats once a year. Tonight is the night.', builds: ['tank', 'mage', 'support', 'bruiser', 'builder'],
    theme: { c1: '#bfefff', c2: '#4a7a9a', glyph: 'winter' },
  },
  {
    id: 'phoenixascendant', name: 'Phoenix Ascendant', tier: 'masterwork', fee: 310,
    components: ['phoenix', 'tome'],
    stats: { sp: 74, hp: 120, regen: 5, manaRegen: 2 },
    proc: 'ascend', procText: 'Death becomes an explosion of fire, and you rise from it at 60% health. The ember rekindles after 150 s.',
    riddle: 'The sun sets once. Not here.',
    desc: 'You will get used to dying. They will not get used to you.', builds: ['mage', 'support', 'builder'],
    theme: { c1: '#ffd86b', c2: '#ff5e2b', glyph: 'ascend' },
  },
  {
    id: 'codexcinders', name: 'Codex of Cinders', tier: 'masterwork', fee: 290,
    components: ['skyfire', 'tome'],
    stats: { sp: 82, cdr: 0.13, manaRegen: 1 },
    proc: 'cinders', procText: 'Your abilities set monsters burning; burns stack up to 4 times and leap to the neighbours when their host dies.',
    riddle: 'Every page is kindling. Every reader, too.',
    desc: 'The last chapter is always the same.', builds: ['mage', 'builder', 'support'],
    theme: { c1: '#ff6a2b', c2: '#4a1a3a', glyph: 'codex' },
  },
  {
    id: 'infinitefolio', name: 'The Infinite Folio', tier: 'masterwork', fee: 280,
    components: ['folio', 'charm'],
    stats: { sp: 62, cdr: 0.16, hp: 200, manaRegen: 2.2 },
    proc: 'echo', procText: 'Every 5th spell costs nothing and echoes at half power. Kills still pay 5 mana.',
    riddle: 'Scale the spine and the book will never close.',
    desc: 'Page one follows page last.', builds: ['mage', 'support', 'builder'],
    theme: { c1: '#d8c5ff', c2: '#4e8a5d', glyph: 'infinite' },
  },
  {
    id: 'stormstriders', name: 'Stormstriders', tier: 'masterwork', fee: 230,
    components: ['windriders', 'focus'],
    stats: { ms: 0.2, as: 0.32, cdr: 0.12, manaRegen: 1 },
    proc: 'stormstep', active: true, procText: 'ACTIVE: two dash charges (14 s each). Every dash leaves you 30% faster in step and strike for 3 s.',
    riddle: 'The falcon learned patience. Now nobody can.',
    desc: 'You arrive slightly before you left.', builds: ['duelist', 'marksman', 'support'],
    theme: { c1: '#9ffbe8', c2: '#ffe9a0', glyph: 'stormboot' },
  },
];

const RANK: Record<ItemTier, 1 | 2 | 3> = { basic: 1, forged: 2, masterwork: 3 };
const byRaw: Record<string, Raw> = Object.fromEntries(RAW.map(r => [r.id, r]));
const fullPrice = (id: string): number => {
  const r = byRaw[id];
  return (r.cost ?? 0) + (r.fee ?? 0) + (r.components ?? []).reduce((s, c) => s + fullPrice(c), 0);
};

export const ITEMS: ItemDef[] = RAW.map(r => ({ ...r, rank: RANK[r.tier], cost: fullPrice(r.id), fee: r.fee ?? 0, components: r.components ?? [] }));
export const ITEM_BY_ID: Record<string, ItemDef> = Object.fromEntries(ITEMS.map(i => [i.id, i]));
export const BASIC_ITEMS = ITEMS.filter(i => i.tier === 'basic');
export const FORGED_ITEMS = ITEMS.filter(i => i.tier === 'forged');
export const MASTERWORKS = ITEMS.filter(i => i.tier === 'masterwork');
/** every craftable recipe (T2 + T3): the Forge-Mastery set */
export const RECIPES = ITEMS.filter(i => i.tier !== 'basic');

/** Total gold sunk into an item from nothing. */
export function itemWorth(id: string): number {
  return ITEM_BY_ID[id]?.cost ?? 0;
}

/** Items that use this one as a direct part. */
export function buildsInto(id: string): ItemDef[] {
  return RECIPES.filter(r => r.components.includes(id));
}

export interface ItemNode { id: string; def: ItemDef; parts: ItemNode[] }
/** The whole recipe as a tree: the item, its parts, their parts. */
export function itemTree(id: string): ItemNode {
  const def = ITEM_BY_ID[id];
  return { id, def, parts: def.components.map(itemTree) };
}

/** Human-readable stat lines, in a fixed order. */
export function statLines(def: ItemDef): string[] {
  const s = def.stats, out: string[] = [];
  const pct = (v: number) => `${Math.round(v * 100)}%`;
  if (s.dmg) out.push(`+${s.dmg} damage`);
  if (s.sp) out.push(`+${s.sp} spell power`);
  if (s.as) out.push(`+${pct(s.as)} attack speed`);
  if (s.lifesteal) out.push(`+${pct(s.lifesteal)} lifesteal`);
  if (s.hp) out.push(`+${s.hp} health`);
  if (s.armor) out.push(`+${s.armor} armour`);
  if (s.cdr) out.push(`+${pct(s.cdr)} cooldown reduction`);
  if (s.ms) out.push(`+${pct(s.ms)} move speed`);
  if (s.regen) out.push(`+${s.regen} health/s`);
  if (s.manaRegen) out.push(`+${s.manaRegen} mana/s`);
  return out;
}
