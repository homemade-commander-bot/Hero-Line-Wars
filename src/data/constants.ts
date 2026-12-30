// ---------------------------------------------------------------------------
// Balance knobs. The headless sim (npm run sim) is tuned against these.
// Distances are engine px (the view divides by 26 for metres), times are seconds.
// ---------------------------------------------------------------------------

export const C = {
  // map
  W: 1600,
  H: 1300,
  LANES: [
    { x0: 95, x1: 565 },
    { x0: 1035, x1: 1505 },
  ],
  SPAWN_Y: 130,
  CASTLE_Y: 1130,
  FOUNTAIN: 1060, // y of the healing fountain (next to the keep)
  HERO_MIN_Y: 175, // champions may not camp inside the enemy gate
  HERO_MAX_Y: 1108,
  WALL_GAP: 24, // a monster stops this far (plus its own body) from the wall

  // the War Drum: income, then both warbands march
  DRUM_FIRST: 12,
  DRUM_PERIOD: 20,
  INCOME_PERIOD: 20, // same beat, kept under its old name for the shop texts
  QUEUE_CAP: 32, // bodies waiting for the next drum
  ROW_W: 380, // width of a marching row
  ROW_GAP: 38, // distance between rows
  BAND_PACE: 0.62, // how strongly a warband keeps step (0 = everyone at their own speed)

  // the free levy that marches with every drum
  LEVY_SKEL: [3, 100], // base count, one more every N seconds
  LEVY_GOB: [2, 140],
  LEVY_PER_KEEP: 2, // extra bodies per keep tier above the first
  LEVY_ALLY_MULT: 0.5, // 3v3: each commander's levy is smaller
  LEVY_HP_PER_MIN: 0.18, // levies harden as the war drags on
  LEVY_BOUNTY: 3,

  // economy
  START_GOLD: 300,
  START_INCOME: 50,
  GOLD_DRIP: 1.6, // passive gold per second
  BOUNTY_PCT: 0.4,
  XP_PCT: 0.62, // xp per gold of a monster's price value
  XP_LEVY: 4.4,
  XP_DRIP: 1.1, // xp per second for a living champion
  XP_KILLER: 0.6, // 3v3: the killer's share of a monster's xp...
  XP_ASSIST: 0.3, // ...and every lane-mate's
  HERO_KILL_GOLD: 50, // + 8/level, paid to the opposing team

  // castle
  CASTLE_HP: 4200,
  CASTLE_HP_PER_ALLY: 0.55, // 3v3: castle hp scales with team size
  CASTLE_DPS_PER_ALLY: 0.4, // 3v3: castle archers scale too
  CASTLE_DPS: [0, 26, 42, 64], // by keep level (index 1..3)
  CASTLE_RANGE: 300,
  CASTLE_SHOT_PERIOD: 0.9,
  KEEP_COSTS: [0, 0, 500, 1400], // cost to REACH level (index = target level)
  KEEP_HP_BONUS: [0, 0, 900, 1300],
  KEEP_HEAL: [0, 0, 600, 850],
  REPAIR_COST: 160,
  REPAIR_GROWTH: 1.4, // each repair costs more than the last
  REPAIR_AMOUNT: 380,
  REPAIR_CD: 40,
  CASTLE_DMG_BASE: 2.4, // monsters always menace castles - leaks must matter

  WARD_START: 0.1, // the keep's old wards: at 0:00 monsters deal only this share of their damage to it...
  WARD_FADE: 300, // ...and full damage from this time on

  // comeback mechanics
  UNDERDOG_GAP_ON: 0.22, // castle hp% deficit to trigger
  UNDERDOG_GAP_OFF: 0.08,
  UNDERDOG_INCOME: 1.25,
  UNDERDOG_DMG: 1.12,
  LASTSTAND_PCT: 0.25,
  VOLLEY_PERIOD: 5,
  VOLLEY_DMG: 55,
  VOLLEY_Y: 760, // volleys hit monsters below this y

  // The Clash: periodic arena duel over the chasm. 3:20, then every 3:20.
  CLASH_FIRST: 200,
  CLASH_PERIOD: 200,
  CLASH_WARN: 6,
  CLASH_DUR: 25,
  CLASH_ARENA: { x: 800, y: 640, r: 215 },
  CLASH_HERO_DMG: 0.45, // champions hurt each other for this share, so fights breathe
  CLASH_WIN_GOLD: 90, // to each winning commander (+ CLASH_GOLD_PER_MIN)
  CLASH_KO_GOLD: 45,
  CLASH_GOLD_PER_MIN: 5,
  CLASH_VICTOR_DUR: 45,
  CLASH_VICTOR_DMG: 0.12,

  // The Siege: Korghul hunts the leader. 5:00, then every 3:20 (alternates with the Clash).
  BOSS_FIRST: 300,
  BOSS_PERIOD: 200,
  BOSS_WARN: 7,
  BOSS_HP_BASE: 1500,
  BOSS_HP_PER_MIN: 600,
  BOSS_HP_PER_ALLY: 0.75, // 3v3: more defenders, tougher beast
  BOSS_SLAM_DMG: 130,
  BOSS_SLAM_R: 175,
  BOSS_SLAM_CD: 6.5,
  BOSS_SLAM_STUN: 0.8,
  BOSS_CHARGE_DMG: 110,
  BOSS_CHARGE_LEN: 330,
  BOSS_CHARGE_W: 58,
  BOSS_CHARGE_CD: 11,
  BOSS_ROAR_R: 420,
  BOSS_LEAK_PCT: 0.14, // share of max castle hp it eats when it reaches the wall
  BOSS_BOUNTY_BASE: 160,
  BOSS_BOUNTY_PER_MIN: 22,
  BOSS_VIGOR_DUR: 14, // slayer's reward buff (sustain, not raw power)
  BOSS_VIGOR_LIFESTEAL: 0.25,
  BOSS_VIGOR_REGEN: 18,

  // The Gilded Grub: 10 seconds of greed
  GRUB_FIRST: 120,
  GRUB_PERIOD: 240,
  GRUB_TIME: 10,
  GRUB_HP_BASE: 260,
  GRUB_HP_PER_MIN: 175,
  GRUB_GOLD_BASE: 60,
  GRUB_GOLD_PER_MIN: 13,
  GRUB_SPILL: 0.6, // share of the purse that spills while it is hit; the rest bursts out on death
  GRUB_SPILLS: 12,

  // Twilight: a forced endgame that escalates each minute
  TWILIGHT_AT: 14 * 60,
  LONG_TWILIGHT: 28 * 60, // a long war: the Twilight waits twice as long...
  LONG_KEEP: 2, // ...and both keeps are this much stronger, so that a full bag and a shelf of tomes come into their own
  TWILIGHT_PERIOD: 60,
  TWILIGHT_INCOME: 1.12,
  TWILIGHT_INCOME_CAP: 6,
  TWILIGHT_CASTLE_DMG: 0.3, // +damage vs castles per stack
  TWILIGHT_UNIT: 0.07, // +hp and damage of everything that marches, per stack
  TWILIGHT_LEVY: 2, // extra levy bodies per stack

  // heroes
  MAX_LEVEL: 25,
  XP_BASE: 70,
  XP_GROW: 58,
  RESPAWN_BASE: 7,
  RESPAWN_PER_LVL: 0.6,
  FOUNTAIN_R: 130,
  FOUNTAIN_REGEN: 0.06, // % max per second
  HP_BASE: 190,
  HP_PER_STR: 20,
  REGEN_PER_STR: 0.055,
  MANA_BASE: 90,
  MANA_PER_INT: 9,
  MANA_REGEN_PER_INT: 0.05,
  AS_PER_AGI: 0.011,
  ARMOR_PER_AGI: 1 / 6,
  SP_PER_ATTR: 0.5, // spell power from every point of a champion's own attribute: strength, agility or intelligence...
  SP_PER_DMG: 0.25, // ...and, for the two that fight with a weapon, from every point of attack damage they buy or train
  MEND_PER_SP: 0.4, // heals and shields grow with spell power too, but only this much of it
  CRIT_BASE_AGI: 0.05, // agility champions start with this crit chance...
  CRIT_PER_AGI: 0.0012, // ...and gain this much per point
  CRIT_MULT: 1.75,
  ARMOR_K: 0.055, // reduction = a*K/(1+a*K)
  ULT_LEVEL: 6,
  THICK: { tank: [0.04, 0.6], bruiser: [0.03, 0.45] } as Record<string, [number, number]>, // in the thick of it: bonus damage per monster near a front-liner, and its cap
  THICK_R: 230,
  LEAD: 0.1, // behind the line: in 3 against 3 this much more damage to monsters for whoever fights near a front-liner of the own side...
  LEAD_R: 340, // ...within this distance
  HORIZON_GRIP: 14, // Event Horizon holds this many monsters at full strength; beyond that its pull is shared out
  // 3 against 3: three champions on one road undo far more than three times as much. Measured: monsters used to die within 2 or 3 seconds at their own gate there, both keeps stood at 97% after ten
  // minutes, and one of three could live off the others without a single item. With this they get as far down the road as in a duel, and a team of three needs three armed champions
  TEAM_HP: 1.6, // health of everything that marches at 0:00...
  TEAM_HP_PER_MIN: 0.5, // ...what is added every minute...
  TEAM_HP_MAX: 5, // ...and where it stops
  // warbands (3v3): three times the bodies reward wide spells, so each champion's damage to monsters is trimmed or raised there
  TRIO: { baldric: 0.88, gorvana: 0.9, thrainn: 0.64, joruun: 1, tarvek: 1.08, sylri: 1.32, vyrel: 1.52, korrigan: 1.34, maelis: 0.88, morrigan: 0.98, seraphine: 1.1 } as Record<string, number>,
  // a long duel rewards what grows without end (a wall, agility), so damage to monsters is trimmed or raised there as well
  LONG: { gorvana: 1.06, thrainn: 1.06, joruun: 1.06, tarvek: 0.86, sylri: 1.05, vyrel: 0.94, korrigan: 0.95, morrigan: 1.04, maelis: 1.04, seraphine: 1.08 } as Record<string, number>,
  SWEEP_STR: 0.65, // melee swings strike everyone in front: strength champions for this share of the blow...
  SWEEP_AGI: 0.35, // ...agility champions for this
  SWEEP_ARC: 2.5, // radians
  SWING_MS: 0.55, // move speed share while winding up a basic attack
  CAST_MS: 0.35, // move speed share while winding up an ability
  RECALL_TIME: 1.2,
  RECALL_CD: 45,

  // war council
  COUNCIL_CAP: { might: 10, arms: 10, guard: 10, plating: 8, fury: 8 },
  COUNCIL_COST: { might: 90, arms: 95, guard: 85, plating: 130, fury: 120 },
  COUNCIL_GROWTH: { might: 1.2, arms: 1.2, guard: 1.2, plating: 1.3, fury: 1.3 },
  MIGHT_GAIN: 5, // primary attribute per rank
  ARMS_GAIN: 8, // attack damage per rank
  GUARD_ARMOR: 1.6,
  GUARD_HP: 60,
  PLATING_GAIN: 0.06, // your sends: +health per rank
  FURY_GAIN: 0.06, // your sends: +damage per rank

  // item economy
  SELL_PCT: 0.6,
  UNDO_WINDOW: 12, // seconds: a freshly-bought basic refunds in full

  // engine
  DT: 1 / 30, // fixed simulation step; the view interpolates
  KNOCK_DECAY: 6, // 1/s: a shove of N px is a launch speed of N * this
  UNIT_AGGRO_R: 125, // a champion this close pulls a monster off the march
  PRESENCE: { tank: 1.8, bruiser: 1.4 } as Record<string, number>, // ...and a tank or a bruiser pulls from much further
  UNIT_CHASE_TIME: 3.2, // it gives up the chase after this long without landing a blow
  UNIT_LEASH_TIME: 2.4, // ...and ignores champions out of reach for this long
  UNIT_ATK_PERIOD: 1.15,
  ECHO_ULT: 0.4, // Astral Echo on an ultimate: damage share of the repeat...
  ECHO_ULT_SIZE: 0.7, ECHO_ULT_TIME: 0.45, // ...and how much of its width and length is left
  UNIT_HERO_DMG0: 1.2, // monsters' blows against champions: gentle at 0:00...
  UNIT_HERO_DMG: 2.5, // ...and this much from UNIT_HERO_RAMP seconds on
  UNIT_HERO_RAMP: 600,
  SEND_HP_PER_MIN: 0.38, // sent monsters harden as the war drags on...
  SEND_DMG_PER_MIN: 0.15, // ...and hit harder

  // towers
  TOWER_CAP: 8, // standing towers per builder (the Citadel is exempt)
  TOWER_SP_SCALE: 0.3, // tower damage += owner spell power x this
  TOWER_LEVEL_SCALE: 0.11, // a tower's damage per level of its builder
  TOWER_DMG_SCALE: 0.34, // tower damage += owner bonus attack damage (items + training) x this
  TOWER_RANGE_PER_LVL: 2,
  TOWER_BOUNTY: 0.85, // towers pay reduced bounty - a wall should not also be free income
  TOWER_TUNE_DUR: 6, // recasting onto a standing tower repairs it and overcharges it for this long
  TOWER_TUNE_RATE: 1.6,

  // wildlife: neutral creeps in the lulls
  WILD_PERIOD: [13, 20],
  WILD_MAX_PER_LANE: 3,
  WILD_DESPAWN: 24,
  WILD_QUIET_UNITS: 4,

  // bounty relics
  RUNE_PERIOD: 45,
  RUNE_LIFE: 16,
  RUNE_BOUNTY: 50, // gold for a bounty relic (+ RUNE_BOUNTY_PER_MIN)
  RUNE_BOUNTY_PER_MIN: 7,

  // the shelf of tomes: what gold is for once every place in the bag holds a masterwork. No limit; every tome read makes the next one dearer
  TOME_GAIN: { str: 12, agi: 6, int: 24 } as Record<'str' | 'agi' | 'int', number>, // points of the attribute, worth 3 or 4% of a full bag's strength each: agility multiplies with itself (damage, pace, critical hits), a mage's power comes mostly from the bag. Read or not read: even odds
  TOME_COST: 400,
  TOME_STEP: 40,

  // Forge-Mastery: a team bonus for every distinct T2/T3 recipe
  FORGE_INCOME_PER: 0.01,
  FORGE_FULL: [0, 9, 0, 15], // distinct recipes that complete the set, by team size
  FORGE_FULL_STATS: 5,
  FORGE_FULL_HEAL: 800,
};

export type CouncilKey = 'might' | 'arms' | 'guard' | 'plating' | 'fury';
export const COUNCIL_KEYS: CouncilKey[] = ['might', 'arms', 'guard', 'plating', 'fury'];
export const COUNCIL_INFO: Record<CouncilKey, { name: string; desc: string }> = {
  might: { name: 'Might', desc: `+${C.MIGHT_GAIN} to your champion's primary attribute.` },
  arms: { name: 'Arms', desc: `+${C.ARMS_GAIN} attack damage. Many abilities, and every tower, strike harder with it.` },
  guard: { name: 'Guard', desc: `+${C.GUARD_ARMOR} armour and +${C.GUARD_HP} health.` },
  plating: { name: 'Horde Plating', desc: `Every monster you send has +${Math.round(C.PLATING_GAIN * 100)}% health.` },
  fury: { name: 'Horde Fury', desc: `Every monster you send deals +${Math.round(C.FURY_GAIN * 100)}% damage.` },
};

export type Difficulty = 'squire' | 'knight' | 'warlord';

export const DIFFICULTY: Record<Difficulty, {
  label: string; desc: string;
  thinkInterval: number; // seconds between micro decisions
  aimJitter: number; // px of aiming error
  priceMult: number; // self-handicap: Squire overpays
  ultThreshold: number; // gold value of a horde worth an ultimate
  skipChance: number; // chance to hesitate on a decision
  retreatPct: number; // falls back below this health fraction
  sendMult: number; // send-budget efficiency
  react: number; // seconds before a telegraph is noticed
  dodge: number; // chance to dodge a telegraph once noticed
}> = {
  squire: { label: 'Squire', desc: 'A green recruit. Slow to react, wasteful with gold, stands in the fire.', thinkInterval: 0.5, aimJitter: 60, priceMult: 1.15, ultThreshold: 520, skipChance: 0.35, retreatPct: 0.16, sendMult: 0.72, react: 0.6, dodge: 0.3 },
  knight: { label: 'Knight', desc: 'A seasoned commander. A fair fight.', thinkInterval: 0.27, aimJitter: 26, priceMult: 1.0, ultThreshold: 380, skipChance: 0.1, retreatPct: 0.3, sendMult: 0.95, react: 0.34, dodge: 0.7 },
  warlord: { label: 'Warlord', desc: 'A merciless tactician. Reads your queue, dodges your blows, punishes every mistake.', thinkInterval: 0.15, aimJitter: 7, priceMult: 1.0, ultThreshold: 320, skipChance: 0, retreatPct: 0.28, sendMult: 1.05, react: 0.18, dodge: 0.95 },
};

export function laneOf(team: number) {
  return C.LANES[team];
}
export function laneCenterX(team: number) {
  const L = C.LANES[team];
  return (L.x0 + L.x1) / 2;
}
export function castlePos(team: number) {
  return { x: laneCenterX(team), y: C.CASTLE_Y + 30 };
}
export function fountainPos(team: number) {
  const L = C.LANES[team];
  // the fountain sits at the lane's outer edge near the keep
  return { x: team === 0 ? L.x0 + 55 : L.x1 - 55, y: C.FOUNTAIN };
}
export function clampToArena(p: { x: number; y: number }, margin = 16) {
  const a = C.CLASH_ARENA;
  const dx = p.x - a.x, dy = p.y - a.y;
  const d = Math.sqrt(dx * dx + dy * dy);
  if (d <= a.r - margin) return { x: p.x, y: p.y };
  const k = (a.r - margin) / (d || 1);
  return { x: a.x + dx * k, y: a.y + dy * k };
}
export function xpNeed(level: number) {
  return C.XP_BASE + C.XP_GROW * (level - 1);
}
export function armorReduction(armor: number) {
  const k = armor * C.ARMOR_K;
  return k / (1 + k);
}
export function mulberry32(seed: number) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
