// ---------------------------------------------------------------------------
// Pure simulation engine. No DOM, no audio, no three.js: main.ts (browser) and
// sim.ts (node, balance runs) both drive it through step() at a fixed C.DT.
//
// One step, in order:
//   calendar (Clash, Siege, Grub, Twilight) - War Drum and marching rows -
//   spatial index - champions - monsters - bodies push apart - telegraphs land -
//   summons, towers - projectiles - zones - castles - sweep
//
// Angles: `ang` is a facing everywhere (0 = +y toward the keep, positive toward
// +x). Only `impact` events keep the older atan2(dy, dx) in their `ang`.
// Encoded targets: -1 the keep, -(player + 2) a champion, > 0 any other body.
// ---------------------------------------------------------------------------

import type {
  AbilityDef, Attr, Buff, GameEvent, GameState, HeroDerived, HeroState, ItemState, PlayerState, Projectile,
  SummonState, TeamId, TeamState, Telegraph, TowerKind, TowerState, UnitState, Vec, Zone, ZoneKind, AbilityTheme,
} from './types';
import {
  C, COUNCIL_KEYS, DIFFICULTY, armorReduction, castlePos, clampToArena, fountainPos, laneCenterX, laneOf, mulberry32, xpNeed,
  type CouncilKey, type Difficulty,
} from './data/constants';
import { ABILITY_BY_ID, HERO_BY_ID, HERO_R, HEROES } from './data/heroes';
import { UNIT_BY_ID, UNITS, bounty, type UnitSpec } from './data/units';
import { ITEM_BY_ID, itemWorth, type ItemProc } from './data/items';
import { BOONS, BOON_BY_ID, BOON_LEVELS, changed } from './data/boons';

// ------------------------------------------------------------------ helpers

type Foe = UnitState | HeroState;
const { sqrt, sin, cos, atan2, abs, min, max, floor, round, exp, PI } = Math;
const TAU = PI * 2;
const clamp = (v: number, lo: number, hi: number) => (v < lo ? lo : v > hi ? hi : v);
const dist = (a: Vec, b: Vec) => { const x = a.x - b.x, y = a.y - b.y; return sqrt(x * x + y * y); };
const at = (p: Vec): Vec => ({ x: p.x, y: p.y });
const wrap = (a: number) => (a > PI ? a - TAU * floor((a + PI) / TAU) : a < -PI ? a + TAU * floor((PI - a) / TAU) : a);
const turn = (from: number, to: number, stepA: number) => { const d = wrap(to - from); return abs(d) <= stepA ? wrap(to) : wrap(from + (d > 0 ? stepA : -stepA)); };
const isHero = (f: Foe): f is HeroState => (f as HeroState).loadout !== undefined;
const enc = (f: Foe) => (isHero(f) ? -(f.player + 2) : f.id);

export function heroDef(h: HeroState) { return HERO_BY_ID[h.defId]; }
/** the ability in a slot, as this champion's boons have changed it */
export function abilityOf(h: HeroState, slot: number): AbilityDef { return h.abs?.[slot] ?? ABILITY_BY_ID[h.loadout[slot]]; }
function known(h: HeroState, id: string): AbilityDef { const s = h.abs ? h.loadout.indexOf(id) : -1; return s >= 0 ? abilityOf(h, s) : ABILITY_BY_ID[id]; }
export function allPlayers(g: GameState): PlayerState[] { return [...g.teams[0].players, ...g.teams[1].players]; }
/** ids run 0..n-1 for team 0, then team 1 */
export function playerById(g: GameState, id: number): PlayerState {
  const n = g.teams[0].players.length;
  return id < n ? g.teams[0].players[id] : g.teams[1].players[id - n];
}
export function livingHeroes(g: GameState, team: TeamId): HeroState[] { return g.teams[team].players.filter(p => !p.hero.dead).map(p => p.hero); }
export function clashActive(g: GameState): boolean { return g.clashPhase === 'active'; }

function emit(g: GameState, e: GameEvent) { g.events.push(e); }
function deny(g: GameState, pl: PlayerState, msg: string): false { emit(g, { t: 'deny', team: pl.team, player: pl.id, msg }); return false; }

function clampToLane(team: TeamId, p: Vec, margin = 18): Vec {
  const L = laneOf(team);
  return { x: clamp(p.x, L.x0 + margin, L.x1 - margin), y: clamp(p.y, C.HERO_MIN_Y, C.HERO_MAX_Y) };
}
const clampHero = (team: TeamId, p: Vec, arena: boolean) => (arena ? clampToArena(p) : clampToLane(team, p));
/** pull a target point back to at most `reach` px from the caster */
function within(from: Vec, to: Vec, reach: number): Vec {
  const dx = to.x - from.x, dy = to.y - from.y, d = sqrt(dx * dx + dy * dy);
  return d <= reach ? { x: to.x, y: to.y } : { x: from.x + (dx / d) * reach, y: from.y + (dy / d) * reach };
}

function nearestHero(g: GameState, team: TeamId, pos: Vec): HeroState | null {
  let best: HeroState | null = null, bd = Infinity;
  for (const p of g.teams[team].players) {
    const h = p.hero;
    if (h.dead) continue;
    const dx = h.pos.x - pos.x, dy = h.pos.y - pos.y, d = dx * dx + dy * dy;
    if (d < bd) { bd = d; best = h; }
  }
  return best;
}

// ------------------------------------------------------------ spatial index
// Rebuilt every step, one uniform grid per lane. Scratch only: never part of the state.

const CELL = 64, GX = 9, GY = 21, GN = GX * GY, PAD = 26;
interface LaneIndex { x0: number; list: UnitState[]; n: number; cell: Int32Array; head: Int32Array; next: Int32Array; banners: UnitState[]; revs: UnitState[]; necros: UnitState[]; wolves: UnitState[] }
const mkIndex = (lane: number): LaneIndex => ({ x0: C.LANES[lane].x0 - 32, list: [], n: 0, cell: new Int32Array(512), head: new Int32Array(GN).fill(-1), next: new Int32Array(512), banners: [], revs: [], necros: [], wolves: [] });
const IDX: [LaneIndex, LaneIndex] = [mkIndex(0), mkIndex(1)];

function indexLanes(g: GameState) {
  for (const L of IDX) { L.n = 0; L.head.fill(-1); L.banners.length = L.revs.length = L.necros.length = L.wolves.length = 0; }
  for (const u of g.units) {
    if (u.hp <= 0) continue;
    const L = IDX[u.lane], i = L.n++;
    if (i >= L.next.length) { const a = new Int32Array(L.next.length * 2); a.set(L.next); L.next = a; const b = new Int32Array(L.cell.length * 2); b.set(L.cell); L.cell = b; }
    L.list[i] = u;
    const c = clamp(floor(u.pos.y / CELL), 0, GY - 1) * GX + clamp(floor((u.pos.x - L.x0) / CELL), 0, GX - 1);
    L.cell[i] = c; L.next[i] = L.head[c]; L.head[c] = i;
    switch (u.defId) { case 'banner': L.banners.push(u); break; case 'revenant': L.revs.push(u); break; case 'necro': L.necros.push(u); break; case 'wolf': L.wolves.push(u); break; }
  }
}

/** Living monsters whose body reaches into the circle. Fills `out`, returns how many. */
function near(lane: TeamId, x: number, y: number, r: number, out: Foe[]): number {
  const L = IDX[lane], p = r + PAD;
  const x0 = max(0, floor((x - p - L.x0) / CELL)), x1 = min(GX - 1, floor((x + p - L.x0) / CELL));
  const y0 = max(0, floor((y - p) / CELL)), y1 = min(GY - 1, floor((y + p) / CELL));
  let n = 0;
  for (let cy = y0; cy <= y1; cy++) for (let cx = x0; cx <= x1; cx++) {
    for (let i = L.head[cy * GX + cx]; i >= 0; i = L.next[i]) {
      const u = L.list[i];
      if (u.hp <= 0) continue;
      const dx = u.pos.x - x, dy = u.pos.y - y, q = r + u.r * 0.6;
      if (dx * dx + dy * dy <= q * q) out[n++] = u;
    }
  }
  return n;
}
/** Everything `team` may hurt inside a circle: monsters in its lane, or enemy champions in the arena. */
function foesIn(g: GameState, team: TeamId, arena: boolean, x: number, y: number, r: number, out: Foe[]): number {
  if (!arena) return near(team, x, y, r, out);
  let n = 0;
  for (const p of g.teams[1 - team].players) {
    const h = p.hero;
    if (h.dead) continue;
    const dx = h.pos.x - x, dy = h.pos.y - y, q = r + h.r * 0.6;
    if (dx * dx + dy * dy <= q * q) out[n++] = h;
  }
  return n;
}
/** Every foe there is (no radius). */
function allFoes(g: GameState, team: TeamId, arena: boolean, out: Foe[]): number {
  let n = 0;
  if (arena) { for (const p of g.teams[1 - team].players) if (!p.hero.dead) out[n++] = p.hero; return n; }
  const L = IDX[team];
  for (let i = 0; i < L.n; i++) if (L.list[i].hp > 0) out[n++] = L.list[i];
  return n;
}
// query results live in a small stack of reusable arrays (effects nest: a kill may explode, which queries again)
const BUFS: Foe[][] = [];
let bufTop = 0;
const take = (): Foe[] => (BUFS[bufTop] ??= [], BUFS[bufTop++]);
const give = () => { bufTop--; };

function unitById(lane: TeamId, id: number): UnitState | null {
  const L = IDX[lane];
  for (let i = 0; i < L.n; i++) if (L.list[i].id === id) return L.list[i].hp > 0 ? L.list[i] : null;
  return null;
}
/** decode a target id into a living foe */
function foeById(g: GameState, team: TeamId, arena: boolean, id: number): Foe | null {
  if (id <= -2) { const p = playerById(g, -id - 2); return p && arena && p.team !== team && !p.hero.dead ? p.hero : null; }
  return id > 0 && !arena ? unitById(team, id) : null;
}

// ------------------------------------------------------------- game creation

export interface NewGameOpts {
  teamSize: 1 | 3;
  heroIds: string[]; // length teamSize*2 - team 0 players first, then team 1
  loadouts: string[][]; // 3 ability ids each, same order
  humanPlayer: number; // global player index, or -1 for all-AI spectate
  difficulty: Difficulty | [Difficulty, Difficulty];
  seed?: number;
  /** a long war: late Twilight, strong keeps */ long?: boolean;
}

export function randomLoadout(heroId: string, rng: () => number): string[] {
  return HERO_BY_ID[heroId].slots.map(opts => opts[floor(rng() * opts.length)].id);
}
/** Draw `count` distinct heroes. */
export function randomHeroes(rng: () => number, count: number): string[] {
  const pool = HEROES.map(h => h.id);
  for (let i = pool.length - 1; i > 0; i--) { const j = floor(rng() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
  return pool.slice(0, count);
}

const ALLY_NAMES = ['Aldric', 'Berenice', 'Caspar', 'Drusilla', 'Edmund', 'Fenna'];

function newHero(team: TeamId, playerId: number, heroId: string, loadout: string[]): HeroState {
  const def = HERO_BY_ID[heroId], fp = fountainPos(team);
  const h: HeroState = {
    defId: heroId, team, player: playerId,
    pos: { x: fp.x + (team === 0 ? 40 : -40), y: fp.y - 60 },
    facing: team === 0 ? 1 : -1, ang: PI, speed: 0, r: HERO_R[heroId] ?? 17,
    swing: null, cast: null, motion: null, recallAt: 0, recallReadyAt: 0,
    level: 1, xp: 0, ranks: [0, 0, 0, 0],
    skillPoints: 1, // a point at level 1 to learn a first ability
    hp: 1, mana: 1,
    bonus: { str: 0, agi: 0, int: 0, dmg: 0, armor: 0, hp: 0 },
    items: [null, null, null, null, null, null],
    loadout: [...loadout.slice(0, 3), def.ult.id],
    cds: [0, 0, 0, 0], buffs: [], dead: false, respawnAt: 0,
    attackReadyAt: 0, attackAnimT: 0, attackTarget: -1, channel: null,
    d: null as unknown as HeroDerived, blockReadyAt: 0, kills: 0,
    tpAt: 0, castTarget: 0, echoes: [], chainN: 0, chainAt: -9, anchor: null, steered: false, swingN: 0, spellN: 0, home: null, acc: 0, accAt: 0, accBy: '',
    boons: [], offer: null, owed: 0,
  };
  h.d = computeDerived(h, false);
  h.hp = h.d.maxHp;
  h.mana = h.d.maxMana;
  return h;
}

function newPlayer(id: number, team: TeamId, slot: number, heroId: string, loadout: string[], human: boolean, diff: Difficulty, rng: () => number): PlayerState {
  const d = DIFFICULTY[diff], stock: Record<string, number> = {}, stockAt: Record<string, number> = {};
  for (const u of UNITS) { stock[u.id] = u.tier === 1 ? u.stock! : 0; stockAt[u.id] = Infinity; }
  return {
    id, team, human,
    name: human ? 'You' : ALLY_NAMES[id % ALLY_NAMES.length],
    gold: C.START_GOLD, income: C.START_INCOME, baseLevel: 1,
    sendQueue: [], nextSpawnAt: C.DRUM_FIRST, stock, stockAt,
    council: { might: 0, arms: 0, guard: 0, plating: 0, fury: 0 },
    repairReadyAt: 0, repairCount: 0,
    hero: newHero(team, id, heroId, loadout),
    input: {
      move: { x: 0, y: 0 }, moveTo: null, aim: { x: laneCenterX(team), y: 600 }, attackTarget: -1, attackMove: false, stop: false, recall: false, autoAttack: true,
      cast: [false, false, false, false], useItem: [false, false, false, false, false, false],
    },
    ai: human ? null : {
      nextThinkAt: 0.4 + id * 0.07, strategy: '', strategyUntil: 0,
      thinkInterval: d.thinkInterval, aimJitter: d.aimJitter, priceMult: d.priceMult, ultThreshold: d.ultThreshold,
      burstSaving: false, lastBuyAt: 0, buildIndex: 0, retreatPct: d.retreatPct, sendMult: d.sendMult,
      macroAt: 1 + id * 0.13, react: d.react, dodge: d.dodge, skip: d.skipChance, dodgeId: -1, dodgeOk: false, dodgeAt: 0,
      goal: '', goalIdx: 0, mood: rng() * 2 - 1, greed: 1, strafe: 1, strafeAt: 0, pushAt: 150 + rng() * 60,
    },
    stats: { kills: 0, sent: 0, goldEarned: 0, dmgToCastle: 0, incomeGained: 0, leaks: 0, peakIncome: C.START_INCOME },
  };
}

export function newGame(opts: NewGameOpts): GameState {
  const rng = mulberry32(opts.seed ?? ((Math.random() * 2 ** 31) | 0)), n = opts.teamSize;
  const castleHp = round(C.CASTLE_HP * (1 + C.CASTLE_HP_PER_ALLY * (n - 1)) * (opts.long ? C.LONG_KEEP : 1));
  const team = (tid: TeamId): TeamState => ({
    id: tid, name: tid === 0 ? 'Dawnhold' : 'Duskreach', castleHp, castleMaxHp: castleHp, castleShotAt: 0, volleyAt: 0, maxKeep: 1,
    underdog: false, lastStand: false, forgeMastery: 0, forgeComplete: false, players: [],
  });
  const teams: [TeamState, TeamState] = [team(0), team(1)];
  for (const tid of [0, 1] as TeamId[]) for (let s = 0; s < n; s++) {
    const i = tid * n + s;
    teams[tid].players.push(newPlayer(i, tid, s, opts.heroIds[i], opts.loadouts[i], i === opts.humanPlayer, Array.isArray(opts.difficulty) ? opts.difficulty[tid] : opts.difficulty, rng));
  }
  return {
    t: 0, over: false, winner: -1, teams,
    units: [], projectiles: [], zones: [], summons: [], telegraphs: [], towers: [], runes: [], muster: [],
    drumAt: C.DRUM_FIRST, drumNum: 0, levyAt: C.DRUM_FIRST + C.DRUM_PERIOD / 2, nextGrubAt: C.GRUB_FIRST, towerVersion: [0, 0], nextWildAt: [22, 24], nextRuneAt: C.RUNE_PERIOD,
    clashPhase: 'none', clashUntil: 0, nextClashAt: C.CLASH_FIRST, clashScore: [0, 0], clashNum: 0,
    bossPhase: 'none', bossUntil: 0, nextBossAt: C.BOSS_FIRST, bossNum: 0, bossLane: -1, bossId: -1,
    twilightLevel: 0, nextTwilightAt: opts.long ? C.LONG_TWILIGHT : C.TWILIGHT_AT,
    events: [], nextId: 1, tick: 0, rng, discovered: [[], []],
  };
}

// --------------------------------------------------------------- derived stats

/** Recompute a champion's stats in place from level, training, items and buffs. */
export function computeDerived(h: HeroState, applyHpDelta = true): HeroDerived {
  const def = HERO_BY_ID[h.defId], lvl = h.level - 1, k = h.bonus;
  const str = def.base.str + def.growth.str * lvl + k.str, agi = def.base.agi + def.growth.agi * lvl + k.agi, int = def.base.int + def.growth.int * lvl + k.int;
  let iDmg = 0, iArm = 0, iHp = 0, iAs = 0, iMs = 0, iSp = 0, iReg = 0, iMana = 0, iCdr = 0, iLeech = 0;
  for (const it of h.items) {
    if (!it) continue;
    const s = ITEM_BY_ID[it.defId].stats;
    iDmg += s.dmg ?? 0; iArm += s.armor ?? 0; iHp += s.hp ?? 0; iAs += s.as ?? 0; iMs += s.ms ?? 0; iSp += s.sp ?? 0;
    iReg += s.regen ?? 0; iMana += s.manaRegen ?? 0; iCdr += s.cdr ?? 0; iLeech += s.lifesteal ?? 0;
  }
  let bDmg = 0, bAs = 0, bMs = 0, bArm = 0, bAmp = 0, bDodge = 0, bLeech = 0, scale = 1, cleave = 0, reach = 0;
  for (const b of h.buffs) {
    bDmg += b.dmgPct ?? 0; bAs += b.asPct ?? 0; bMs += b.msPct ?? 0; bArm += b.armor ?? 0; bAmp += b.spellAmp ?? 0; bDodge += b.dodge ?? 0; bLeech += b.lifesteal ?? 0;
    if (b.scale && b.scale > scale) scale = b.scale;
    if (b.cleaveArc && b.cleaveArc > cleave) cleave = b.cleaveArc;
    if (b.reachAdd && b.reachAdd > reach) reach = b.reachAdd;
  }
  const primary = def.attr === 'str' ? str : def.attr === 'agi' ? agi : int, sp = primary * C.SP_PER_ATTR + iSp + (def.attr === 'int' ? 0 : (iDmg + k.dmg) * C.SP_PER_DMG);
  const d = h.d ?? ({} as HeroDerived), oldMax = h.d ? h.d.maxHp : 0;
  let quick = 0; if (h.boons.length) { if (h.boons.includes('giantblood')) scale = max(scale, 1) * 1.07; if (h.boons.includes('quickhands')) quick = 0.09; if (h.boons.includes('longroad')) bMs += 0.13; if (h.boons.includes('deepwell')) bAmp += 0.09; }
  d.str = str; d.agi = agi; d.int = int;
  d.maxHp = (C.HP_BASE + str * C.HP_PER_STR + iHp + (k.hp ?? 0)) * (h.boons.includes('giantblood') ? 1.22 : 1);
  d.maxMana = (C.MANA_BASE + int * C.MANA_PER_INT) * (h.boons.includes('deepwell') ? 1.3 : 1);
  d.hpRegen = 0.8 + str * C.REGEN_PER_STR + iReg;
  d.manaRegen = 1.3 + int * C.MANA_REGEN_PER_INT + iMana;
  d.dmg = (def.baseDmg + primary + k.dmg + iDmg) * (1 + bDmg);
  d.atkInterval = def.atkInterval / max(0.35, 1 + agi * C.AS_PER_AGI + iAs + bAs);
  d.armor = agi * C.ARMOR_PER_AGI + k.armor + iArm + bArm;
  d.sp = sp;
  d.spellAmp = (1 + sp / 100) * (1 + bAmp);
  d.ms = def.ms * max(0.3, 1 + iMs + bMs);
  d.range = def.atkRange + reach;
  d.dodge = min(0.6, bDodge);
  d.lifesteal = bLeech + iLeech;
  d.cdr = min(0.4, iCdr) + quick;
  d.scale = scale;
  d.crit = (def.attr === 'agi' ? C.CRIT_BASE_AGI : 0) + agi * C.CRIT_PER_AGI;
  d.cleaveArc = cleave;
  h.r = (HERO_R[h.defId] ?? 17) * (1 + (scale - 1) * 0.6);
  if (applyHpDelta && oldMax > 0 && d.maxHp > oldMax && !h.dead) h.hp += d.maxHp - oldMax;
  if (h.d) h.hp = min(h.hp, d.maxHp);
  return d;
}

/** the item (if any) that carries this power */
function proc(h: HeroState, p: ItemProc): ItemState | null {
  for (const it of h.items) if (it && ITEM_BY_ID[it.defId].proc === p) return it;
  return null;
}
export function itemHasActive(defId: string): boolean { return !!ITEM_BY_ID[defId]?.active; }

/** add or refresh a buff (one per id) */
function addBuff(h: HeroState, b: Buff) {
  const i = h.buffs.findIndex(x => x.id === b.id);
  if (i >= 0) h.buffs[i] = b; else h.buffs.push(b);
  computeDerived(h);
}
const hasBuff = (h: HeroState, id: string) => h.buffs.some(b => b.id === id);
const buffOf = (h: HeroState, key: keyof Buff): Buff | null => { for (const b of h.buffs) if (b[key]) return b; return null; };

// -------------------------------------------------------------------- damage

const F_SILENT = 1;  // a small tick: gathered and shown as one number every 0.4 s
const F_SPELL = 2;   // counts as an ability hit (burns from Skyfire / the Codex)
const F_CRIT = 4;
const F_TOWER = 8;   // fired by a tower: reduced bounty
const F_ATTACK = 16; // basic attack: lifesteal
const F_SURE = 32;   // cannot miss flyers
const F_NOPROC = 64; // reflected or proc damage: triggers nothing further

/**
 * Hurt a monster. `by` = ability / item id, 'attack', 'castle' or 'tower:<kind>'; `player` = who gets the credit (-1 nobody);
 * px, py = velocity the body is flung with if this kills it. Returns the damage dealt.
 */
/** In the thick of it: tanks and bruisers hit harder the more monsters crowd them. */
export function thick(g: GameState, h: HeroState, team: TeamId): number {
  const f = C.THICK[HERO_BY_ID[h.defId].role]; if (!f || h.dead ) return 1;
  if (g.t >= (h.mobAt ?? 0)) { const b = take(); h.mob = foesIn(g, team, false, h.pos.x, h.pos.y, C.THICK_R, b); give(); h.mobAt = g.t + 0.25; }
  return 1 + min(f[1], h.mob! * f[0]);
}
/** Behind the line, in 3 against 3: whoever stands near a tank or bruiser of the own side hits monsters harder. Two of them count once. */
function behindTheLine(g: GameState) {
  for (const T of g.teams) for (const p of T.players) { const h = p.hero; h.led = false; if (!h.dead) for (const q of T.players) { const o = q.hero; if (o !== h && !o.dead && C.THICK[HERO_BY_ID[o.defId].role] && dist(o.pos, h.pos) < C.LEAD_R) h.led = true; } }
}
export function dmgUnit(g: GameState, u: UnitState, raw: number, kind: 'phys' | 'magic', team: TeamId, by: string, player = -1, flags = 0, px = 0, py = 0): number {
  if (u.hp <= 0 || g.over) return 0;
  const def = UNIT_BY_ID[u.defId], t = g.t;
  let amount = raw;
  if (kind === 'magic') { if (def.spellResist) amount *= 1 - def.spellResist; }
  else if (def.flying && !(flags & F_SURE) && g.rng() < 0.35) {
    if (!(flags & F_SILENT)) emit(g, { t: 'dmg', pos: at(u.pos), amount: 0, kind, target: 'unit', team, id: u.id, by });
    return 0;
  }
  if (g.teams[team].underdog) amount *= C.UNDERDOG_DMG;
  if (u.markUntil! > t) amount *= 1 + u.markPct!;
  const h = player >= 0 ? playerById(g, player).hero : null, before = u.hp;
  if (h) amount *= thick(g, h, team) * (g.teams[0].players.length > 1 ? (C.TRIO[h.defId] ?? 1) * (h.led ? 1 + C.LEAD : 1) : 1);
  if (h && h.boons.length) amount *= gifted(g, u, h);
  u.hp -= amount;
  if (h && !h.dead && h.team === team) {
    if (h.tricks) { const q = h.tricks[by]; if (q) trick(g, u, h, q, min(amount, before)); }
    if (flags & F_ATTACK && h.d.lifesteal > 0) healHero(g, h, min(amount, before) * h.d.lifesteal);
    if (flags & F_SPELL && !(flags & F_SILENT) && u.hp > 0) spellBurn(g, u, h);
  }
  if (flags & F_SILENT) {
    if (!u.acc) { u.acc = 0; u.accAt = t + 0.4; }
    u.acc! += amount; u.accBy = by; u.accPl = player; if (flags & F_SPELL) u.accSpell = true;
  } else emit(g, { t: 'dmg', pos: at(u.pos), amount, kind, target: 'unit', team, id: u.id, by, crit: !!(flags & F_CRIT), player, max: u.maxHp });
  if (u.defId === 'grub') spillGrub(g, u, player);
  if (u.hp <= 0) killUnit(g, u, by, player, flags, px, py, -u.hp);
  if (h && !h.dead && h.boons.length && t >= (h.stormAt ?? 0) && !(flags & (F_SILENT | F_NOPROC | F_TOWER)) && h.boons.includes('stormblood')) callStorm(g, u, h);
  return amount;
}

// --------------------------------------------------------------------- boons

/** what the gifts of the Vale add to a blow against a monster */
function gifted(g: GameState, u: UnitState, h: HeroState): number {
  let m = 1;
  for (const b of h.boons) {
    if (b === 'headsman') { if (u.hp < u.maxHp / 3) m += 0.3; }
    else if (b === 'bully') { if (hindered(u, g.t)) m += 0.16; }
    else if (b === 'firstcut' && u.hp > u.maxHp - 0.5) m += 0.38;
  }
  return m;
}
/** leeching, branding and chilling abilities */
function trick(g: GameState, u: UnitState, h: HeroState, ab: AbilityDef, dealt: number) {
  const p = ab.p;
  if (p.leech) { // a horde is a feast, but nobody swallows it whole: 6% of his health a second at most
    if (g.t >= (h.sipAt ?? 0)) { h.sipAt = g.t + 1; h.sipN = 0; }
    const n = min(dealt * p.leech, h.d.maxHp * 0.06 - h.sipN!);
    if (n > 0) { h.sipN! += n; healHero(g, h, n); }
  }
  if (u.hp <= 0) return;
  if (p.brand) { u.markPct = u.markUntil! > g.t ? max(u.markPct!, p.brand) : p.brand; u.markUntil = max(u.markUntil!, g.t + 3); }
  if (p.chill) slowUnit(g, u, p.chill, 1.5);
}
/** Storm in the Blood: a bolt on what he hit, and half of one on its two nearest neighbours */
function callStorm(g: GameState, u: UnitState, h: HeroState) {
  h.stormAt = g.t + 5;
  const dmg = 45 + 7 * h.level + h.d.sp * 0.45 + h.d.dmg * 0.3, bolt = (f: UnitState, k: number) => { emit(g, { t: 'impact', pos: at(f.pos), r: 34, theme: { c1: '#e8f6ff', c2: '#6fb1ff' }, kind: 'bolt', ab: 'skysplitter', player: h.player }); dmgUnit(g, f, dmg * k, 'magic', h.team, 'stormblood', h.player, F_NOPROC); };
  const b = take(), n = near(u.lane, u.pos.x, u.pos.y, 150, b), pos = at(u.pos), hits: UnitState[] = [];
  for (let i = 0; i < n; i++) { const f = b[i] as UnitState; if (f !== u && f.hp > 0 && !f.wild) hits.push(f); }
  give();
  hits.sort((x, y) => dist(x.pos, pos) - dist(y.pos, pos));
  if (u.hp > 0) bolt(u, 1); else if (hits.length) bolt(hits.shift()!, 1);
  for (const f of hits.slice(0, 2)) if (f.hp > 0) bolt(f, 0.5);
}
/** The three he may choose from: two for abilities he has learned, one gift of the Vale. */
function offerBoons(g: GameState, h: HeroState) {
  if (h.offer || h.owed < 1 || g.boonsOff) return;
  const draw = <T>(a: T[]): T => a.splice(floor(g.rng() * a.length), 1)[0], own = (id: string) => h.boons.includes(id);
  const abs = h.loadout.filter((id, s) => h.ranks[s] > 0 && BOONS.some(b => b.ab === id && !own(b.id))), gifts = BOONS.filter(b => !b.ab && !own(b.id)).map(b => b.id), three: string[] = [];
  while (three.length < 2 && abs.length) { const id = draw(abs); three.push(draw(BOONS.filter(b => b.ab === id && !own(b.id))).id); }
  while (three.length < 3) three.push(draw(gifts));
  h.offer = three;
  emit(g, { t: 'boonOffer', team: h.team, player: h.player });
}
export function takeBoon(g: GameState, pl: PlayerState, i: number): boolean {
  const h = pl.hero, id = h.offer?.[i];
  if (g.over || !id || !BOON_BY_ID[id]) return false;
  h.boons.push(id); h.offer = null; h.owed--;
  h.abs = h.loadout.map(a => { const q = changed(a, h.boons); return q === ABILITY_BY_ID[a] ? null : q; });
  h.tricks = undefined; for (const a of h.abs) if (a && (a.p.leech || a.p.brand || a.p.chill || a.p.killCd || a.p.killDur)) (h.tricks ??= {})[a.id] = a;
  computeDerived(h);
  for (const tw of g.towers) if (tw.player === pl.id) refit(tw, h);
  emit(g, { t: 'boon', team: pl.team, player: pl.id, id, pos: at(h.pos) });
  offerBoons(g, h); // he may have been too busy for the last one
  return true;
}

function flushTicks(g: GameState, u: UnitState) {
  const h = u.accSpell && u.accPl! >= 0 ? playerById(g, u.accPl!).hero : null;
  if (u.acc! >= 1) emit(g, { t: 'dmg', pos: at(u.pos), amount: u.acc!, kind: 'magic', target: 'unit', team: u.lane, id: u.id, by: u.accBy, player: u.accPl, max: u.maxHp, tick: true });
  u.acc = 0; u.accSpell = false;
  if (h && !h.dead) spellBurn(g, u, h);
}

function addDot(g: GameState, u: UnitState, dps: number, dur: number, by: string, player: number, stacks = 1) {
  for (const d of u.dots) if (d.by === by && d.player === player) {
    d.until = max(d.until, g.t + dur);
    if (stacks > 1) { d.n = min(stacks, (d.n ?? 1) + 1); d.dps = dps * d.n; } else d.dps = max(d.dps, dps);
    return;
  }
  if (u.dots.length >= 6) u.dots.shift();
  u.dots.push({ dps, until: g.t + dur, by, player, n: 1 });
}
/** Skyfire Grimoire / Codex of Cinders: abilities leave monsters burning */
function spellBurn(g: GameState, u: UnitState, h: HeroState) {
  if (proc(h, 'cinders')) addDot(g, u, 10 + h.d.sp * 0.06, 4, 'codexcinders', h.player, 4);
  else if (proc(h, 'ignite')) addDot(g, u, 14, 3, 'skyfire', h.player);
}

const xpWorth = (u: UnitState, def: UnitSpec) => (u.levy || u.raised ? C.XP_LEVY : def.neutral ? (def.bounty ?? 0) * 0.6 : (def.cost / (def.pack ?? 1)) * C.XP_PCT);

function killUnit(g: GameState, u: UnitState, by: string, player: number, flags: number, px: number, py: number, over: number) {
  u.hp = 0;
  const def = UNIT_BY_ID[u.defId], t = g.t, lane = u.lane, D = g.teams[lane];
  cancelTelegraphs(g, u.id);
  if (def.special === 'boss') { slayBoss(g, u, player, by); return; }
  // who earns it: the credited commander, else a random defender (keep archers, volleys)
  let pl = player >= 0 ? playerById(g, player) : null;
  const credited = !!pl && pl.team === lane;
  if (!credited) pl = D.players[D.players.length > 1 ? floor(g.rng() * D.players.length) : 0];
  const earner = pl!, h = earner.hero;

  let gold = bounty(def, u.raised, !!u.levy);
  if (flags & F_TOWER) gold = max(1, round(gold * C.TOWER_BOUNTY));
  if (u.defId === 'grub') gold = grubPurse(g) - (u.spill ?? 0);
  if (credited && h.boons.includes('paymaster')) gold += def.tier >= 2 ? 3 : 1;
  earner.gold += gold; earner.stats.goldEarned += gold; earner.stats.kills++;
  if (credited) h.kills++;
  const xp = xpWorth(u, def), solo = D.players.length === 1;
  for (const p of D.players) if (!p.hero.dead) addXp(g, p.hero, solo ? xp : p === earner ? xp * C.XP_KILLER : xp * C.XP_ASSIST);
  emit(g, { t: 'gold', team: lane, amount: gold, pos: at(u.pos), player: earner.id });

  // a body light enough and hit hard enough flies
  let launched: Vec | undefined;
  if (u.mass! < 9) {
    let vx = px, vy = py;
    if (!vx && !vy && credited && by === 'attack' && over > u.maxHp * 0.3) { const dx = u.pos.x - h.pos.x, dy = u.pos.y - h.pos.y, d = sqrt(dx * dx + dy * dy) || 1, v = 240 + 200 * min(1.5, over / u.maxHp); vx = (dx / d) * v; vy = (dy / d) * v; }
    const k = 1 / sqrt(max(1, u.mass!)), v = sqrt(vx * vx + vy * vy) * k;
    if (v > 120) launched = { x: vx * k, y: vy * k };
  }
  emit(g, { t: 'death', pos: at(u.pos), defId: u.defId, tier: def.tier, lane, id: u.id, ang: u.ang, launched, by, player: credited ? earner.id : undefined });

  if (credited && !h.dead) {
    if (proc(h, 'reaver')) healHero(g, h, h.d.maxHp * 0.03);
    if (proc(h, 'manaleech') || proc(h, 'echo')) h.mana = min(h.d.maxMana, h.mana + 5);
    if (h.boons.length) {
      if (h.boons.includes('redharvest')) { healHero(g, h, h.d.maxHp * 0.025); h.mana = min(h.d.maxMana, h.mana + 2); }
      const q = h.tricks?.[by];
      if (q?.p.killCd) { const won = (h.back ??= [0, 0, 0, 0]), n = min(q.p.killCd, q.cd * 0.45 - won[q.slot]); if (n > 0) { won[q.slot] += n; h.cds[q.slot] -= n; } }
      if (h.tricks) for (const b of h.buffs) { const a = h.tricks[b.id]; if (a?.p.killDur && (b.ext ?? 0) < a.p.killMax) { b.ext = (b.ext ?? 0) + a.p.killDur; b.until += a.p.killDur; } }
    }
    if (!(flags & F_TOWER)) {
      h.chainN = t - h.chainAt! < 1.1 ? h.chainN! + 1 : 1; h.chainAt = t;
      if (h.chainN >= 3) emit(g, { t: 'multikill', player: earner.id, count: h.chainN });
    }
  }
  if (u.wild) { if (u.defId === 'grub') emit(g, { t: 'grubCoins', pos: at(u.pos), amount: gold }); return; }

  // Imp Saboteur: the corpse sizzles, then blows
  if (def.special === 'explode') pushTelegraph(g, 'circle', u.pos, 0, 82, 0, 0.85, lane, 'imp:blast', u.id);
  if (u.dots.length) {
    // Plaguemonger: rot is contagious
    for (const p of D.players) if (!p.hero.dead && buffOf(p.hero, 'plagueSpread')) {
      const b = take(), n = near(lane, u.pos.x, u.pos.y, 135, b);
      for (let i = 0; i < n; i++) for (const d of u.dots) addDot(g, b[i] as UnitState, d.dps, max(1.5, d.until - t), d.by ?? 'plaguemonger', d.player ?? p.id);
      give();
      emit(g, { t: 'impact', pos: at(u.pos), r: 135, theme: ABILITY_BY_ID.plaguemonger.theme, kind: 'plague', ab: 'plaguemonger', player: p.id });
      break;
    }
    // Codex of Cinders: the fire looks for the next page
    const c = u.dots.find(d => d.by === 'codexcinders');
    if (c) {
      const b = take(), n = near(lane, u.pos.x, u.pos.y, 125, b);
      if (n) emit(g, { t: 'proc', pos: at(u.pos), itemId: 'codexcinders' });
      for (let i = 0; i < n; i++) addDot(g, b[i] as UnitState, c.dps / (c.n ?? 1), 4, 'codexcinders', c.player ?? -1, 4);
      give();
    }
  }
  // Necrothurge: remembers where its friends fell
  if (!u.raised) for (const nx of IDX[lane].necros) if (nx.hp > 0 && nx.owner === u.owner && nx.corpses!.length < 4 && nx.raisedCount + nx.corpses!.length < 10 && dist(nx.pos, u.pos) < 250) { nx.corpses!.push(at(u.pos)); break; }
}

/** Heal a champion; returns what was actually restored. Sanguine Bulwark turns the excess into a shield. */
export function healHero(g: GameState, h: HeroState, amount: number): number {
  if (h.dead || amount <= 0) return 0;
  const missing = h.d.maxHp - h.hp, used = min(missing, amount);
  h.hp += used;
  if (amount > missing + 0.01 && proc(h, 'overheal')) {
    const cap = h.d.maxHp * 0.25, b = h.buffs.find(x => x.id === 'sanguine');
    if (b) { b.shield = min(cap, (b.shield ?? 0) + (amount - used)); b.until = g.t + 6; }
    else h.buffs.push({ id: 'sanguine', until: g.t + 6, shield: min(cap, amount - used), theme: 'sanguine' });
  }
  return used;
}

/** Hurt a champion. `srcUnit` / `attacker` = who struck, for reflection, frost and credit. */
export function dmgHero(g: GameState, h: HeroState, raw: number, kind: 'phys' | 'magic', by: string, srcUnit: UnitState | null = null, attacker: HeroState | null = null, flags = 0): number {
  if (h.dead || g.over || raw <= 0) return 0;
  if (h.motion && h.motion.kind !== 'knock') return 0; // mid-leap: nothing to hit
  const t = g.t;
  let amount = raw;
  if (attacker) amount *= C.CLASH_HERO_DMG;
  if (kind === 'phys') {
    if (h.d.dodge > 0 && g.rng() < h.d.dodge) { emit(g, { t: 'dmg', pos: at(h.pos), amount: 0, kind, target: 'hero', team: h.team, id: h.player, by }); return 0; }
    amount *= 1 - armorReduction(h.d.armor);
  }
  const solid = !(flags & F_SILENT); // a real blow, not a tick
  if (solid && amount > 8) {
    const nova = proc(h, 'novablock');
    if (nova && t >= nova.readyAt) { nova.readyAt = t + 5; h.blockReadyAt = nova.readyAt; amount = max(0, amount - 90); emit(g, { t: 'proc', pos: at(h.pos), itemId: nova.defId }); duskNova(g, h); }
    else { const b = nova ? null : proc(h, 'block'); if (b && t >= b.readyAt) { b.readyAt = t + 6; h.blockReadyAt = b.readyAt; amount = max(0, amount - 50); emit(g, { t: 'proc', pos: at(h.pos), itemId: b.defId }); } }
  }
  let reflect = 0, broken: Buff | null = null;
  for (const b of h.buffs) {
    if (b.reflect) reflect += b.reflect;
    if (b.shield && b.shield > 0 && amount > 0) {
      const soak = min(b.shield, amount);
      b.shield -= soak; amount -= soak;
      if (b.burst) { b.burst.soaked += soak; if (b.shield <= 0) broken = b; }
    }
  }
  if (solid && !(flags & F_NOPROC)) {
    if (reflect > 0) {
      if (srcUnit) dmgUnit(g, srcUnit, raw * reflect, 'magic', h.team, 'reflect', h.player, F_NOPROC);
      else if (attacker) dmgHero(g, attacker, raw * reflect, 'magic', 'reflect', null, h, F_NOPROC);
    }
    if (proc(h, 'chillguard') || proc(h, 'winter')) {
      if (srcUnit && srcUnit.hp > 0 && UNIT_BY_ID[srcUnit.defId].range < 100) slowUnit(g, srcUnit, 0.25, 1.5);
      else if (attacker && attacker.d.range < 200) ccHero(g, attacker, 'slow', 1.5, 0.25);
    }
    const w = proc(h, 'winter');
    if (w && t >= w.readyAt && amount > h.d.maxHp * 0.08) { w.readyAt = t + 8; frostNova(g, h); }
  }
  if (broken) { h.buffs.splice(h.buffs.indexOf(broken), 1); computeDerived(h); dawnBurst(g, h, broken); }
  if (amount <= 0) return 0;
  h.hp -= amount;
  if (solid) emit(g, { t: 'dmg', pos: at(h.pos), amount, kind, target: 'hero', team: h.team, id: h.player, by, player: attacker?.player, max: h.d.maxHp });
  else { if (!h.acc) h.accAt = t + 0.4; h.acc = (h.acc ?? 0) + amount; h.accBy = by; }
  if (h.hp <= 0) heroDown(g, h, attacker);
  else if (h.hp < h.d.maxHp * 0.4 && h.boons.includes('secondwind') && t >= (h.windAt ?? 0)) { h.windAt = t + 45; addBuff(h, { id: 'secondwind', until: t + 5, hot: h.d.maxHp * 0.08, dmgPct: 0.25, spellAmp: 0.25, theme: 'secondwind' }); }
  return amount;
}

function heroDown(g: GameState, h: HeroState, attacker: HeroState | null) {
  const t = g.t, pl = playerById(g, h.player), arena = clashActive(g);
  const asc = proc(h, 'ascend'), rev = proc(h, 'revive');
  if (asc && t >= asc.readyAt) {
    asc.readyAt = t + 150;
    rise(g, h, 0.6, asc.defId, 230);
    const b = take(), n = foesIn(g, h.team, arena, h.pos.x, h.pos.y, 230, b), dmg = 220 + h.d.sp * 2;
    for (let i = 0; i < n; i++) { const f = b[i], d = dist(f.pos, h.pos) || 1, nx = (f.pos.x - h.pos.x) / d, ny = (f.pos.y - h.pos.y) / d; hurt(g, f, dmg, 'magic', pl, 'phoenixascendant', 0, nx * 520, ny * 520); shove(g, f, nx, ny, 90, h.player, 'phoenixascendant'); }
    give();
    return;
  }
  if (rev && !rev.used) { rev.used = true; rise(g, h, 0.5, rev.defId, 130); return; }

  h.hp = 0; h.dead = true; h.buffs = [];
  h.channel = null; h.cast = null; h.swing = null; h.motion = null; h.recallAt = 0; h.speed = 0; h.acc = 0; h.echoes!.length = 0; h.anchor = null;
  clearOrders(pl);
  if (arena) {
    // a knockout: scored, rewarded, no respawn until the Clash ends
    h.respawnAt = Infinity;
    const ko = (attacker ? attacker.team : 1 - h.team) as TeamId, reward = round(C.CLASH_KO_GOLD + (C.CLASH_GOLD_PER_MIN * t) / 60);
    g.clashScore[ko]++;
    if (attacker) { const ap = playerById(g, attacker.player); ap.gold += reward; ap.stats.goldEarned += reward; emit(g, { t: 'gold', team: ko, amount: reward, pos: at(h.pos), player: ap.id }); }
    emit(g, { t: 'clashKO', team: h.team, pos: at(h.pos), by: ko, victim: h.player, player: attacker ? attacker.player : -1 });
    return;
  }
  h.respawnAt = t + C.RESPAWN_BASE + C.RESPAWN_PER_LVL * h.level;
  const enemy = g.teams[1 - h.team], reward = round((C.HERO_KILL_GOLD + 8 * h.level) / enemy.players.length);
  for (const p of enemy.players) { p.gold += reward; p.stats.goldEarned += reward; emit(g, { t: 'gold', team: enemy.id, amount: reward, player: p.id }); }
  emit(g, { t: 'heroDeath', team: h.team, pos: at(h.pos) });
}
function rise(g: GameState, h: HeroState, share: number, itemId: string, r: number) {
  h.buffs = h.buffs.filter(b => b.shield || b.dmgPct); computeDerived(h);
  h.hp = h.d.maxHp * share;
  addBuff(h, { id: 'risen', until: g.t + 1, shield: h.d.maxHp * 0.3, theme: 'phoenix' });
  emit(g, { t: 'proc', pos: at(h.pos), itemId });
  emit(g, { t: 'impact', pos: at(h.pos), r, theme: { c1: '#ffb347', c2: '#ff5e2b' }, kind: 'phoenix', ab: itemId, player: h.player });
}

/** Hurt anything: the one entry point abilities use, in the lane and in the arena alike. */
function hurt(g: GameState, f: Foe, amount: number, kind: 'phys' | 'magic', pl: PlayerState, by: string, flags = 0, px = 0, py = 0): number {
  return isHero(f) ? dmgHero(g, f, amount, kind, by, null, pl.hero, flags) : dmgUnit(g, f, amount, kind, pl.team, by, pl.id, flags, px, py);
}

export function dmgSummon(g: GameState, s: SummonState, amount: number, by: string) {
  if (s.hp <= 0) return;
  s.hp -= amount;
  emit(g, { t: 'dmg', pos: at(s.pos), amount, kind: 'phys', target: 'summon', team: s.owner, id: s.id, by });
}
function dmgTower(g: GameState, tw: TowerState, amount: number) {
  if (tw.hp <= 0) return;
  tw.hp -= amount;
  if (tw.hp <= 0) emit(g, { t: 'impact', pos: at(tw.pos), r: tw.r, theme: tw.theme, kind: 'towerfall', player: tw.player });
}

export function dmgCastle(g: GameState, team: TeamState, amount: number, attacker: PlayerState | null) {
  if (g.over) return;
  team.castleHp -= amount;
  if (attacker) attacker.stats.dmgToCastle += amount;
  emit(g, { t: 'castleHit', team: team.id, amount });
  if (team.castleHp <= 0) {
    team.castleHp = 0; g.over = true; g.winner = (1 - team.id) as TeamId;
    emit(g, { t: 'win', team: g.winner });
  }
}

export function addXp(g: GameState, h: HeroState, xp: number) {
  if (h.level >= C.MAX_LEVEL || h.dead) return;
  h.xp += xp;
  let need = xpNeed(h.level);
  while (h.xp >= need && h.level < C.MAX_LEVEL) {
    h.xp -= need; h.level++; h.skillPoints++;
    computeDerived(h);
    healHero(g, h, h.d.maxHp * 0.15);
    h.mana = min(h.d.maxMana, h.mana + h.d.maxMana * 0.2);
    emit(g, { t: 'levelup', team: h.team, level: h.level, pos: at(h.pos), player: h.player });
    if (BOON_LEVELS.includes(h.level)) { h.owed++; offerBoons(g, h); }
    need = xpNeed(h.level);
  }
}

// ------------------------------------------------------------- crowd control

const ccLeft = (u: UnitState) => 1 - (UNIT_BY_ID[u.defId].ccRes ?? 0); // share of crowd control that sticks

export function applySlow(u: UnitState, pct: number, dur: number, t: number) {
  if (t > u.slowUntil || pct >= u.slowPct) { u.slowPct = pct; u.slowUntil = max(t + dur, pct === u.slowPct ? u.slowUntil : 0); }
}
const slowUnit = (g: GameState, u: UnitState, pct: number, dur: number) => applySlow(u, pct * (0.4 + 0.6 * ccLeft(u)), dur, g.t);

type HeroCC = 'stun' | 'root' | 'fear' | 'slow' | 'disarm' | 'blind';
function ccHero(g: GameState, h: HeroState, kind: HeroCC, dur: number, pct = 0, from?: number) {
  if (h.dead || (h.motion && h.motion.kind !== 'knock')) return;
  const until = g.t + dur, old = h.buffs.find(b => b.id === kind);
  if (old) { old.until = max(old.until, until); if (kind === 'slow') old.msPct = min(old.msPct ?? 0, -pct); computeDerived(h); return; }
  addBuff(h, { id: kind, until, theme: kind, from, stun: kind === 'stun', root: kind === 'root', fear: kind === 'fear', disarm: kind === 'disarm', blind: kind === 'blind', msPct: kind === 'slow' ? -pct : 0 });
}
const ARENA_CC = 0.6; // champions shrug off part of each other's control
function stun(g: GameState, f: Foe, dur: number) { if (isHero(f)) ccHero(g, f, 'stun', min(1.3, dur * ARENA_CC)); else { const d = dur * ccLeft(f); if (d > 0.06 && f.hp > 0) f.ccUntil = max(f.ccUntil, g.t + d); } }
function rootFoe(g: GameState, f: Foe, dur: number) { if (isHero(f)) ccHero(g, f, 'root', min(1.5, dur * ARENA_CC)); else stun(g, f, dur); }
function slowFoe(g: GameState, f: Foe, pct: number, dur: number) { if (isHero(f)) ccHero(g, f, 'slow', dur * 0.8, pct * 0.8); else if (f.hp > 0) slowUnit(g, f, pct, dur); }
function fearFoe(g: GameState, f: Foe, dur: number) { if (isHero(f)) ccHero(g, f, 'fear', min(1, dur * ARENA_CC)); else if (f.hp > 0) f.fearUntil = max(f.fearUntil, g.t + dur * ccLeft(f)); }
function disarmFoe(g: GameState, f: Foe, dur: number) { if (isHero(f)) ccHero(g, f, 'disarm', dur * 0.7); else if (f.hp > 0) f.disarmUntil = max(f.disarmUntil, g.t + dur); }
function blindFoe(g: GameState, f: Foe, dur: number) { if (isHero(f)) ccHero(g, f, 'blind', dur * 0.7); else if (f.hp > 0) f.missUntil = max(f.missUntil, g.t + dur); }
function liftFoe(g: GameState, f: Foe, dur: number) {
  if (isHero(f)) { if (!f.motion) { const d = dur * ARENA_CC; f.motion = { kind: 'knock', from: at(f.pos), to: at(f.pos), t0: g.t, t1: g.t + d, h: 46 }; f.swing = null; } return; }
  const d = dur * (UNIT_BY_ID[f.defId].ccRes ? ccLeft(f) * 0.6 : 1);
  if (f.hp <= 0 || d < 0.12) return;
  if (g.t >= f.airborneUntil) f.airT0 = g.t;
  f.airborneUntil = max(f.airborneUntil, g.t + d); f.ccUntil = max(f.ccUntil, f.airborneUntil);
}
/** Throw a body `px` pixels along (nx, ny). Heavy ones barely budge; champions tumble. */
function shove(g: GameState, f: Foe, nx: number, ny: number, px: number, player: number, by: string) {
  if (isHero(f)) {
    if (f.dead || (f.motion && f.motion.kind !== 'knock')) return;
    const d = px * 0.6, arena = clashActive(g), to = clampHero(f.team, { x: f.pos.x + nx * d, y: f.pos.y + ny * d }, arena);
    f.motion = { kind: 'knock', from: at(f.pos), to, t0: g.t, t1: g.t + 0.16 + d / 700, h: min(26, d * 0.2) };
    f.swing = null;
    return;
  }
  if (f.hp <= 0 || f.mass! >= 60) return;
  const v = px * C.KNOCK_DECAY * min(1, 3.2 / f.mass!);
  f.kx += nx * v; f.ky += ny * v; f.kby = player; f.shoveBy = by;
}
function mark(g: GameState, f: Foe, pct: number, dur: number) { if (!isHero(f)) { f.markUntil = g.t + dur; f.markPct = pct; } }
/** slowed, stunned, rooted or airborne: what combo abilities look for */
function hindered(f: Foe, t: number): boolean {
  if (isHero(f)) return !!f.motion || f.buffs.some(b => b.stun || b.root || (b.msPct ?? 0) < 0);
  return t < f.slowUntil || t < f.ccUntil || t < f.airborneUntil;
}

// ------------------------------------------------------------ item explosions

/** Bastion of Dusk answers a blocked blow */
function duskNova(g: GameState, h: HeroState) {
  const pl = playerById(g, h.player), b = take(), n = foesIn(g, h.team, clashActive(g), h.pos.x, h.pos.y, 165, b), dmg = 60 + h.level * 6 + h.d.armor * 1.5;
  for (let i = 0; i < n; i++) { const f = b[i], d = dist(f.pos, h.pos) || 1, nx = (f.pos.x - h.pos.x) / d, ny = (f.pos.y - h.pos.y) / d; hurt(g, f, dmg, 'magic', pl, 'bastiondusk', F_NOPROC, nx * 380, ny * 380); shove(g, f, nx, ny, 55, h.player, 'bastiondusk'); }
  give();
  emit(g, { t: 'impact', pos: at(h.pos), r: 165, theme: { c1: '#fff3c4', c2: '#8d99b8' }, kind: 'nova', ab: 'bastiondusk', player: h.player });
}
/** Heart of Winter answers a heavy blow */
function frostNova(g: GameState, h: HeroState) {
  const pl = playerById(g, h.player), b = take(), n = foesIn(g, h.team, clashActive(g), h.pos.x, h.pos.y, 185, b), dmg = 60 + h.level * 4 + h.d.sp * 0.7;
  for (let i = 0; i < n; i++) { hurt(g, b[i], dmg, 'magic', pl, 'heartwinter', F_NOPROC); stun(g, b[i], 0.9); slowFoe(g, b[i], 0.4, 2.2); }
  give();
  emit(g, { t: 'proc', pos: at(h.pos), itemId: 'heartwinter' });
  emit(g, { t: 'impact', pos: at(h.pos), r: 185, theme: { c1: '#bfefff', c2: '#4a7a9a' }, kind: 'nova', ab: 'heartwinter', player: h.player });
}
/** Aegis of Dawn: the shield gives back what it swallowed */
function dawnBurst(g: GameState, h: HeroState, bf: Buff) {
  const pl = playerById(g, h.player), k = bf.burst!, b = take(), n = foesIn(g, h.team, clashActive(g), h.pos.x, h.pos.y, k.r, b), dmg = k.dmg + k.soaked * k.pct;
  for (let i = 0; i < n; i++) { const f = b[i], d = dist(f.pos, h.pos) || 1; hurt(g, f, dmg, 'magic', pl, bf.id, F_SPELL, ((f.pos.x - h.pos.x) / d) * 360, ((f.pos.y - h.pos.y) / d) * 360); }
  give();
  emit(g, { t: 'impact', pos: at(h.pos), r: k.r, theme: ABILITY_BY_ID[bf.id]?.theme ?? { c1: '#fff3c4', c2: '#ffd86b' }, kind: 'nova', ab: bf.id, player: h.player });
}

// ----------------------------------------------------------------- telegraphs

/** Is a point inside the marked area? (also used by the AI, and handy for the UI) */
export function inTelegraph(tg: Telegraph, p: Vec, pad = 0): boolean {
  const dx = p.x - tg.pos.x, dy = p.y - tg.pos.y;
  if (tg.shape === 'line') {
    const s = sin(tg.ang), c = cos(tg.ang), along = dx * s + dy * c, side = dx * c - dy * s;
    return along >= -14 - pad && along <= tg.r + pad && abs(side) <= tg.w + pad;
  }
  const d = sqrt(dx * dx + dy * dy);
  if (tg.shape === 'ring') return d >= tg.w - pad && d <= tg.r + pad;
  if (d > tg.r + pad) return false;
  return tg.shape === 'circle' || d < 20 || abs(wrap(atan2(dx, dy) - tg.ang)) <= tg.w;
}
function pushTelegraph(g: GameState, shape: Telegraph['shape'], pos: Vec, ang: number, r: number, w: number, wind: number, lane: TeamId, src: string, unit: number) {
  const tg: Telegraph = { id: g.nextId++, shape, pos: at(pos), ang, r, w, t0: g.t, t1: g.t + wind, lane, src, unit };
  g.telegraphs.push(tg);
  emit(g, { t: 'telegraph', tg });
}
function cancelTelegraphs(g: GameState, unit: number) {
  for (let i = g.telegraphs.length - 1; i >= 0; i--) if (g.telegraphs[i].unit === unit) g.telegraphs.splice(i, 1);
}

interface Blow { dmg: number; kind: 'phys' | 'magic'; stun?: number; slow?: number; slowDur?: number; fear?: number; knock?: number; tower?: number }
const BLOWS: Record<string, Blow> = {
  'ogre:smash': { dmg: 62, kind: 'phys', stun: 0.5, tower: 1.5 },
  'wyvern:spit': { dmg: 72, kind: 'magic', slow: 0.3, slowDur: 1.6 },
  'avatar:slam': { dmg: 165, kind: 'phys', stun: 0.8, tower: 1.5 },
  'avatar:roar': { dmg: 0, kind: 'magic', fear: 1.2 },
  'siege:ram': { dmg: 90, kind: 'phys', knock: 150, tower: 3 },
  'imp:blast': { dmg: 95, kind: 'magic', tower: 1 },
  'titan:slam': { dmg: C.BOSS_SLAM_DMG, kind: 'phys', stun: C.BOSS_SLAM_STUN, tower: 1.5 },
  'titan:charge': { dmg: C.BOSS_CHARGE_DMG, kind: 'phys', knock: 170, tower: 3 },
  'titan:roar': { dmg: 0, kind: 'magic', fear: 1.1 },
};
const BLOW_THEME: AbilityTheme = { c1: '#ff7b2e', c2: '#140e16' };

function updateTelegraphs(g: GameState) {
  for (let i = 0; i < g.telegraphs.length; i++) {
    const tg = g.telegraphs[i];
    if (g.t < tg.t1) continue;
    g.telegraphs.splice(i--, 1);
    landBlow(g, tg);
    if (g.over) return;
  }
}
function landBlow(g: GameState, tg: Telegraph) {
  const b = BLOWS[tg.src], cut = tg.src.indexOf(':'), by = tg.src.slice(0, cut), u = unitById(tg.lane, tg.unit), D = g.teams[tg.lane];
  if (!b) return;
  const pow = u ? u.pow! * (1 + u.dmgBuffPct) : 1;
  let hits = 0;
  for (const p of D.players) {
    const h = p.hero;
    if (h.dead || (h.motion && h.motion.kind !== 'knock') || !inTelegraph(tg, h.pos)) continue;
    hits++;
    if (b.dmg) dmgHero(g, h, b.dmg * pow, b.kind, by, u);
    if (h.dead) continue;
    if (b.stun) ccHero(g, h, 'stun', b.stun);
    if (b.slow) ccHero(g, h, 'slow', b.slowDur!, b.slow);
    if (b.fear) ccHero(g, h, 'fear', b.fear);
    if (b.knock) { const s = tg.shape === 'line' ? sin(tg.ang) : 0, c = tg.shape === 'line' ? cos(tg.ang) : 1, side = ((h.pos.x - tg.pos.x) * c - (h.pos.y - tg.pos.y) * s) >= 0 ? 1 : -1; shove(g, h, c * side * 0.8 + s * 0.6, -s * side * 0.8 + c * 0.6, b.knock, -1, by); }
  }
  if (b.dmg) {
    for (const s of g.summons) if (s.owner === tg.lane && !s.arena && s.hp > 0 && inTelegraph(tg, s.pos, 8)) { hits++; dmgSummon(g, s, b.dmg * pow, by); }
    for (const tw of g.towers) if (tw.lane === tg.lane && !tw.arena && tw.hp > 0 && inTelegraph(tg, tw.pos, tw.r * 0.7)) { hits++; dmgTower(g, tw, b.dmg * pow * (b.tower ?? 1)); }
  }
  emit(g, { t: 'telegraphHit', tg, hits });
  if (b.fear) emit(g, { t: 'impact', pos: at(tg.pos), r: tg.r, theme: BLOW_THEME, kind: 'roar', ab: by });
  if (tg.src === 'imp:blast') emit(g, { t: 'impact', pos: at(tg.pos), r: tg.r, theme: { c1: '#ff5e2b', c2: '#ffb347' }, kind: 'explode', ab: 'imp' });
}

// ------------------------------------------------------------------- economy

let lastT = 0; // game time of the latest step, so UI helpers can answer without the state

export interface SendInfo { stock: number; cap: number; nextIn: number; cost: number; income: number; locked: boolean; pack: number; ready: boolean }
/** Everything a barracks card needs. nextIn = seconds until one more joins the muster (Infinity when full or locked). */
export function sendInfo(pl: PlayerState, defId: string, t = lastT): SendInfo {
  const def = UNIT_BY_ID[defId], pack = def.pack ?? 1, locked = pl.baseLevel < def.tier, stock = floor(pl.stock[defId] ?? 0);
  return {
    stock, cap: def.stock ?? 0, nextIn: locked ? Infinity : max(0, (pl.stockAt[defId] ?? Infinity) - t), cost: def.cost, income: def.income, locked, pack,
    ready: !locked && stock > 0 && pl.gold >= def.cost && pl.sendQueue.length + pack <= C.QUEUE_CAP,
  };
}

/** Buy one muster (a goblin purchase is a pair). It joins the queue, marches on the next drum, and raises income for good. */
export function trySend(g: GameState, pl: PlayerState, defId: string, priceMult = 1): boolean {
  const def = UNIT_BY_ID[defId];
  if (!def || !def.stock || g.over) return false;
  if (pl.baseLevel < def.tier) return deny(g, pl, `Requires Keep ${'I'.repeat(def.tier)}`);
  if ((pl.stock[defId] ?? 0) < 1) return deny(g, pl, `No ${def.name}s mustered - more in ${Math.ceil(max(0, pl.stockAt[defId] - g.t))} s`);
  const pack = def.pack ?? 1;
  if (pl.sendQueue.length + pack > C.QUEUE_CAP) return deny(g, pl, 'The warband is full - wait for the drum');
  const cost = def.cost * priceMult;
  if (pl.gold < cost) return deny(g, pl, 'Not enough gold');
  pl.gold -= cost;
  pl.stock[defId]--;
  if (pl.stockAt[defId] === Infinity) pl.stockAt[defId] = g.t + def.refill!;
  pl.income += def.income;
  pl.stats.incomeGained += def.income;
  pl.stats.sent += pack;
  pl.stats.peakIncome = max(pl.stats.peakIncome, pl.income);
  for (let i = 0; i < pack; i++) pl.sendQueue.push(defId);
  emit(g, { t: 'send', team: pl.team, defId });
  return true;
}

function refillStock(g: GameState, pl: PlayerState) {
  for (const u of UNITS) {
    const when = pl.stockAt[u.id];
    if (g.t < when) continue;
    pl.stock[u.id] = min(u.stock!, pl.stock[u.id] + 1);
    pl.stockAt[u.id] = pl.stock[u.id] >= u.stock! ? Infinity : when + u.refill!;
  }
}

/** One commander's pay on the next drum, itemised. */
export function incomeBreakdown(g: GameState, pl: PlayerState) {
  const ts = g.teams[pl.team], base = min(C.START_INCOME, pl.income), sends = pl.income - base;
  const forge = pl.income * C.FORGE_INCOME_PER * ts.forgeMastery;
  const underdog = ts.underdog ? (pl.income + forge) * (C.UNDERDOG_INCOME - 1) : 0;
  return { base, sends, forge, underdog, total: round(pl.income + forge + underdog), drip: C.GOLD_DRIP * C.DRUM_PERIOD, period: C.DRUM_PERIOD, nextIn: max(0, g.drumAt - g.t) };
}

/** Scouting report: what the commanders of the OTHER team have queued for `team`'s lane. */
export function enemyQueues(g: GameState, team: TeamId) {
  return g.teams[1 - team].players.map(p => {
    const units: { defId: string; count: number }[] = [];
    let value = 0;
    for (const id of p.sendQueue) { const e = units.find(x => x.defId === id); if (e) e.count++; else units.push({ defId: id, count: 1 }); value += UNIT_BY_ID[id].cost / (UNIT_BY_ID[id].pack ?? 1); }
    return { player: p.id, name: p.name, heroId: p.hero.defId, units, bodies: p.sendQueue.length, value: round(value), levy: levyOf(g, p) };
  });
}

// --------------------------------------------------------------- the War Drum

/** The free levy a commander fields on the next drum. */
export function levyOf(g: GameState, pl: PlayerState): { skeleton: number; goblin: number } {
  const k = pl.baseLevel - 1, tw = g.twilightLevel * C.TWILIGHT_LEVY, mult = g.teams[0].players.length > 1 ? C.LEVY_ALLY_MULT : 1;
  const extra = k * C.LEVY_PER_KEEP + tw;
  return {
    skeleton: max(1, round((C.LEVY_SKEL[0] + floor(g.t / C.LEVY_SKEL[1]) + Math.ceil(extra / 2)) * mult)),
    goblin: max(1, round((C.LEVY_GOB[0] + floor(g.t / C.LEVY_GOB[1]) + floor(extra / 2)) * mult)),
  };
}

function beatDrum(g: GameState) {
  g.drumNum++;
  g.drumAt += C.DRUM_PERIOD;
  for (const T of g.teams) for (const pl of T.players) {
    const amt = incomeBreakdown(g, pl).total;
    pl.gold += amt; pl.stats.goldEarned += amt; pl.nextSpawnAt = g.drumAt;
    emit(g, { t: 'income', team: pl.team, amount: amt, player: pl.id });
    const h = pl.hero; if (!h.dead && h.boons.includes('drumheart')) { addBuff(h, { id: 'drumheart', until: g.t + 10, shield: h.d.maxHp * 0.3, theme: 'drumheart' }); h.mana = min(h.d.maxMana, h.mana + h.d.maxMana * 0.3); }
  }
  emit(g, { t: 'drum', n: g.drumNum });
  for (const lane of [0, 1] as TeamId[]) {
    const band: Band = [];
    for (const pl of g.teams[1 - lane].players) { for (const id of pl.sendQueue) band.push({ defId: id, player: pl.id, levy: false }); pl.sendQueue.length = 0; }
    if (g.drumNum === 1) callLevy(g, lane, band); // the war opens with everybody at once
    march(g, lane, band, false);
  }
}
/** Halfway between two drums the free levies march, so the road is never empty for long. */
function offBeat(g: GameState) {
  g.levyAt += C.DRUM_PERIOD;
  for (const lane of [0, 1] as TeamId[]) { const band: Band = []; callLevy(g, lane, band); march(g, lane, band, true); }
}
type Band = { defId: string; player: number; levy: boolean }[];
function callLevy(g: GameState, lane: TeamId, band: Band) {
  for (const pl of g.teams[1 - lane].players) {
    const lv = levyOf(g, pl);
    for (let i = 0; i < lv.skeleton; i++) band.push({ defId: 'skeleton', player: pl.id, levy: true });
    for (let i = 0; i < lv.goblin; i++) band.push({ defId: 'goblin', player: pl.id, levy: true });
  }
}
function march(g: GameState, lane: TeamId, band: Band, levy: boolean) {
  if (!band.length) return;
  formUp(g, lane, band);
  emit(g, { t: 'march', lane, ids: band.map(b => b.defId), levy });
}

/** Arrange a warband in rows: the big ones front and centre, infantry filling the flanks, standards in the middle, casters behind, flyers wide. */
function formUp(g: GameState, lane: TeamId, band: { defId: string; player: number; levy: boolean }[]) {
  const cls: (typeof band)[] = [[], [], [], [], []];
  let sp = 0, n = 0;
  for (const b of band) { const d = UNIT_BY_ID[b.defId]; cls[d.row ?? 1].push(b); if (!d.flying) { sp += d.speed; n++; } }
  cls[0].sort((a, b) => UNIT_BY_ID[b.defId].r - UNIT_BY_ID[a.defId].r);
  cls[1].sort((a, b) => Number(a.levy) - Number(b.levy)); // paid troops ahead of the levy
  const mean = n ? sp / n : 70, cx = laneCenterX(lane), gap = 9;
  const width = (b: { defId: string }) => UNIT_BY_ID[b.defId].r * 2 + gap;
  const rows: (typeof band)[] = [];
  const [big, line, std, rear, wings] = cls;
  while (big.length || line.length) {
    const row: typeof band = [];
    let w = 0;
    while (big.length && w + width(big[0]) <= C.ROW_W * 0.72) { w += width(big[0]); row.push(big.shift()!); }
    if (std.length && rows.length >= 1) { const s = std.shift()!; w += width(s); row.splice(row.length >> 1, 0, s); }
    for (let side = 0; line.length && w + width(line[0]) <= C.ROW_W; side ^= 1) { w += width(line[0]); if (side) row.push(line.shift()!); else row.unshift(line.shift()!); }
    if (!row.length) row.push(big.length ? big.shift()! : line.shift()!);
    rows.push(row);
  }
  const back = [...std, ...rear];
  while (back.length) { const row: typeof band = []; let w = 0; while (back.length && w + width(back[0]) + 14 <= C.ROW_W) { w += width(back[0]) + 14; row.push(back.shift()!); } rows.push(row); }
  const put = (b: (typeof band)[number], x: number, row: number) => {
    const d = UNIT_BY_ID[b.defId];
    g.muster!.push({ at: g.t + (row * C.ROW_GAP) / mean, lane, owner: (1 - lane) as TeamId, defId: b.defId, x, player: b.player, levy: b.levy, pace: d.speed + (mean - d.speed) * C.BAND_PACE });
  };
  rows.forEach((row, i) => {
    const total = row.reduce((s, b) => s + width(b), 0), loose = min(1.35, C.ROW_W / max(1, total));
    let x = cx - (total * loose) / 2;
    for (const b of row) { const w = width(b) * loose; put(b, x + w / 2 + (g.rng() - 0.5) * 6, i); x += w; }
  });
  wings.forEach((b, i) => put(b, cx + (i % 2 ? 1 : -1) * (120 + 34 * ((i >> 1) % 3)), 0.5 + (i >> 1) * 0.6));
}

/** 3 against 3: three champions on one road undo far more than three times as much, so what marches there is tougher, and more so with time */
export function hordeHp(g: GameState): number { return g.teams[0].players.length > 1 ? min(C.TEAM_HP_MAX, C.TEAM_HP + (C.TEAM_HP_PER_MIN * g.t) / 60) : 1; }
function updateMuster(g: GameState) {
  const q = g.muster!;
  if (!q.length) return;
  let k = 0;
  for (const m of q) {
    if (g.t < m.at) { q[k++] = m; continue; }
    const u = spawnUnit(g, m.defId, m.lane, m.owner, m.x, C.SPAWN_Y + (g.rng() - 0.5) * 8);
    u.player = m.player; u.levy = m.levy; u.pace = m.pace;
    const min0 = g.t / 60, tw = 1 + g.twilightLevel * C.TWILIGHT_UNIT, pl = playerById(g, m.player), c = pl.council, voice = pl.hero.boons.includes('warvoice') ? 1.07 : 1;
    const hp = m.levy ? 1 + min0 * C.LEVY_HP_PER_MIN : (1 + c.plating * C.PLATING_GAIN) * (1 + min0 * C.SEND_HP_PER_MIN) * voice;
    u.pow = tw * (m.levy ? 1 + min0 * C.LEVY_HP_PER_MIN * 0.6 : (1 + c.fury * C.FURY_GAIN) * (1 + min0 * C.SEND_DMG_PER_MIN) * voice);
    u.hp = u.maxHp = round(u.maxHp * hp * tw * hordeHp(g));
  }
  q.length = k;
}

function spawnUnit(g: GameState, defId: string, lane: TeamId, owner: TeamId, x: number, y: number): UnitState {
  const def = UNIT_BY_ID[defId], L = laneOf(lane);
  const u: UnitState = {
    id: g.nextId++, defId, lane, owner,
    pos: { x: clamp(x, L.x0 + def.r, L.x1 - def.r), y },
    ang: 0, speed: 0, r: def.r, kx: 0, ky: 0, airT0: 0, swingAt: 0, hitAt: 0, act: null, bornAt: g.t, levy: false,
    hp: def.hp, maxHp: def.hp,
    slowUntil: 0, slowPct: 0, ccUntil: 0, airborneUntil: 0, fearUntil: 0, confuseUntil: 0, missUntil: 0, disarmUntil: 0,
    dots: [], dmgBuffPct: 0, spdBuffPct: 0, attackReadyAt: g.t + 0.4, specialReadyAt: g.t + 1.5 + g.rng() * 1.5,
    raisedCount: 0, raised: false, roared: false, state: 'march', bob: g.rng() * TAU, player: undefined, wild: false,
    wanderAt: undefined, wanderDir: undefined, despawnAt: undefined,
    tgt: 0, swT: 0, struck: false, fly: !!def.flying, mass: def.mass, pow: 1, pace: def.speed, engaged: false, chase: 0, leashUntil: 0,
    markUntil: 0, markPct: 0, rallyUntil: 0, kby: -1, shoveBy: '', corpses: defId === 'necro' ? [] : undefined,
    acc: 0, accAt: 0, accBy: '', accPl: -1, accSpell: false, confuseMul: 1, spill: 0, leaked: false, rushAt: 0,
  };
  g.units.push(u);
  emit(g, { t: 'spawn', pos: at(u.pos), lane, defId, id: u.id });
  return u;
}
/** Test helper (effects lab): put a monster into a lane, marching for the other team. */
export function debugSpawn(g: GameState, defId: string, lane: TeamId, pos: Vec): UnitState {
  const u = spawnUnit(g, defId, lane, (1 - lane) as TeamId, pos.x, pos.y);
  u.player = g.teams[1 - lane].players[0].id;
  return u;
}

// --------------------------------------------------------------------- items

interface BuyPlan { price: number; use: number[]; make: string[] } // slots consumed, recipes forged on the way (the item itself last)
/** What it takes to own `id`, using up parts already carried. */
function planItem(h: HeroState, id: string): BuyPlan {
  const plan: BuyPlan = { price: 0, use: [], make: [] };
  const need = (q: string, top: boolean) => {
    if (!top) { const s = h.items.findIndex((it, i) => it !== null && it.defId === q && !plan.use.includes(i)); if (s >= 0) { plan.use.push(s); return; } }
    const d = ITEM_BY_ID[q];
    if (!d.components.length) { plan.price += d.cost; return; }
    for (const c of d.components) need(c, false);
    plan.price += d.fee;
    plan.make.push(q);
  };
  need(id, true);
  return plan;
}
/** Gold still missing to finish an item, given the parts this commander carries. */
export function itemPriceFor(pl: PlayerState, id: string): number { return ITEM_BY_ID[id] ? planItem(pl.hero, id).price : Infinity; }
/** Which inventory slots a purchase would consume (for the shop to highlight). */
export function itemPartsOwned(pl: PlayerState, id: string): number[] { return ITEM_BY_ID[id] ? planItem(pl.hero, id).use : []; }

/** Buy an item outright: missing parts are bought, owned parts are used up, forge fees are paid. */
export function tryBuyItem(g: GameState, pl: PlayerState, itemId: string, priceMult = 1): boolean {
  const def = ITEM_BY_ID[itemId], h = pl.hero;
  if (!def || g.over) return false;
  if (def.rank > 1 && h.items.some(it => it?.defId === itemId)) return deny(g, pl, 'You already carry this');
  const plan = planItem(h, itemId), cost = plan.price * priceMult;
  if (!plan.use.length && !h.items.includes(null)) return deny(g, pl, 'Your bags are full');
  if (pl.gold < cost) return deny(g, pl, 'Not enough gold');
  pl.gold -= cost;
  for (const s of plan.use) h.items[s] = null;
  h.items[plan.use.length ? min(...plan.use) : h.items.indexOf(null)] = { defId: itemId, readyAt: def.proc === 'kingsguard' ? g.t + 4 : 0, counter: 0, used: false, boughtAt: g.t };
  emit(g, { t: 'buy', team: pl.team, itemId });
  if (def.rank > 1) emit(g, { t: 'forge', team: pl.team, itemId, player: pl.id });
  const known = g.discovered[pl.team];
  let fresh = false;
  for (const m of plan.make) if (!known.includes(m)) { known.push(m); fresh = true; }
  if (fresh) checkForgeMastery(g, pl.team);
  computeDerived(h);
  return true;
}

/** Refund for selling a slot. Basics bought moments ago refund fully. */
export function sellValue(g: GameState, pl: PlayerState, slot: number): { gold: number; undo: boolean } | null {
  const it = pl.hero.items[slot];
  if (!it) return null;
  const worth = itemWorth(it.defId), undo = ITEM_BY_ID[it.defId].rank === 1 && g.t - it.boughtAt < C.UNDO_WINDOW;
  return { gold: undo ? worth : floor(worth * C.SELL_PCT), undo };
}
export function trySellItem(g: GameState, pl: PlayerState, slot: number): boolean {
  if (g.over) return false;
  const v = sellValue(g, pl, slot);
  if (!v) return false;
  const id = pl.hero.items[slot]!.defId;
  pl.hero.items[slot] = null;
  pl.gold += v.gold;
  emit(g, { t: 'sell', team: pl.team, player: pl.id, itemId: id, refund: v.gold });
  computeDerived(pl.hero);
  return true;
}

/** The shelf of tomes: open once all six places in the bag hold masterworks, and from the first tome on it stays open. */
export const tomesRead = (h: HeroState) => (h.tomes ? h.tomes.str + h.tomes.agi + h.tomes.int : 0);
export const shelfOpen = (h: HeroState) => tomesRead(h) > 0 || h.items.every(it => it !== null && ITEM_BY_ID[it.defId].rank === 3);
export const tomeCost = (pl: PlayerState) => C.TOME_COST + C.TOME_STEP * tomesRead(pl.hero);
export function tryTome(g: GameState, pl: PlayerState, attr: Attr, priceMult = 1): boolean {
  const h = pl.hero, cost = tomeCost(pl) * priceMult;
  if (g.over || !(attr in ATTRS)) return false;
  if (!shelfOpen(h)) return deny(g, pl, 'The shelf opens when your bag holds six masterworks');
  if (pl.gold < cost) return deny(g, pl, 'Not enough gold');
  pl.gold -= cost;
  (h.tomes ??= { str: 0, agi: 0, int: 0 })[attr]++;
  h.bonus[attr] += C.TOME_GAIN[attr];
  computeDerived(h);
  emit(g, { t: 'tome', team: pl.team, player: pl.id, attr, gain: C.TOME_GAIN[attr], count: tomesRead(h) });
  return true;
}
const ATTRS: Record<Attr, true> = { str: true, agi: true, int: true };

/** Recompute a team's Forge-Mastery when its set of recipes grows. */
function checkForgeMastery(g: GameState, team: TeamId) {
  const ts = g.teams[team], count = g.discovered[team].length;
  if (count <= ts.forgeMastery) return;
  ts.forgeMastery = count;
  const complete = count >= C.FORGE_FULL[ts.players.length];
  emit(g, { t: 'forgeMastery', team, count, complete });
  if (!complete || ts.forgeComplete) return;
  ts.forgeComplete = true; // the Forgemaster's Favor: every champion tempered, the keep fortified
  for (const pl of ts.players) { const b = pl.hero.bonus; b.str += C.FORGE_FULL_STATS; b.agi += C.FORGE_FULL_STATS; b.int += C.FORGE_FULL_STATS; computeDerived(pl.hero); }
  ts.castleMaxHp += C.FORGE_FULL_HEAL;
  ts.castleHp = min(ts.castleMaxHp, ts.castleHp + C.FORGE_FULL_HEAL);
}

// --------------------------------------------------------------- War Council

export function councilCost(pl: PlayerState, key: CouncilKey): number {
  return pl.council[key] >= C.COUNCIL_CAP[key] ? Infinity : round(C.COUNCIL_COST[key] * Math.pow(C.COUNCIL_GROWTH[key], pl.council[key]) / 5) * 5;
}
export function tryCouncil(g: GameState, pl: PlayerState, key: CouncilKey, priceMult = 1): boolean {
  if (g.over || !COUNCIL_KEYS.includes(key)) return false;
  const cost = councilCost(pl, key) * priceMult;
  if (cost === Infinity) return deny(g, pl, 'The council has nothing left to teach here');
  if (pl.gold < cost) return deny(g, pl, 'Not enough gold');
  pl.gold -= cost;
  pl.council[key]++;
  const h = pl.hero, b = h.bonus;
  if (key === 'might') b[HERO_BY_ID[h.defId].attr] += C.MIGHT_GAIN;
  else if (key === 'arms') b.dmg += C.ARMS_GAIN;
  else if (key === 'guard') { b.armor += C.GUARD_ARMOR; b.hp = (b.hp ?? 0) + C.GUARD_HP; }
  computeDerived(h);
  return true;
}
// older names, same thing
export const statCost = councilCost;
export const tryBuyStat = tryCouncil;

export function keepCost(pl: PlayerState): number { return C.KEEP_COSTS[pl.baseLevel + 1] ?? Infinity; }
export function tryUpgradeKeep(g: GameState, pl: PlayerState, priceMult = 1): boolean {
  if (pl.baseLevel >= 3 || g.over) return false;
  const target = (pl.baseLevel + 1) as 2 | 3, cost = C.KEEP_COSTS[target] * priceMult;
  if (pl.gold < cost) return deny(g, pl, 'Not enough gold');
  pl.gold -= cost;
  pl.baseLevel = target;
  for (const u of UNITS) if (u.tier === target) { pl.stock[u.id] = max(1, u.stock! - 1); pl.stockAt[u.id] = pl.stock[u.id] >= u.stock! ? Infinity : g.t + u.refill!; }
  const T = g.teams[pl.team];
  if (target > T.maxKeep) { // the first commander to reach a tier raises the walls for everyone
    T.maxKeep = target;
    T.castleMaxHp += C.KEEP_HP_BONUS[target];
    T.castleHp = min(T.castleMaxHp, T.castleHp + C.KEEP_HEAL[target]);
  }
  emit(g, { t: 'upgrade', team: pl.team, level: target });
  return true;
}

export function repairCost(pl: PlayerState): number { return round(C.REPAIR_COST * Math.pow(C.REPAIR_GROWTH, pl.repairCount)); }
export function tryRepair(g: GameState, pl: PlayerState, priceMult = 1): boolean {
  if (g.over) return false;
  const T = g.teams[pl.team];
  if (g.t < pl.repairReadyAt) return deny(g, pl, `The masons need ${Math.ceil(pl.repairReadyAt - g.t)} s`);
  if (T.castleHp >= T.castleMaxHp) return deny(g, pl, 'The walls are whole');
  const cost = repairCost(pl) * priceMult;
  if (pl.gold < cost) return deny(g, pl, 'Not enough gold');
  pl.gold -= cost;
  pl.repairCount++;
  T.castleHp = min(T.castleMaxHp, T.castleHp + C.REPAIR_AMOUNT);
  pl.repairReadyAt = g.t + C.REPAIR_CD;
  emit(g, { t: 'repair', team: pl.team });
  return true;
}

// ------------------------------------------------------------------- ability ranks

const BASIC_RANK_MULT = [0, 0.8, 0.95, 1.1, 1.25, 1.4];
const ULT_RANK_MULT = [0, 0.9, 1.15, 1.4];
const ULT_RANK_LEVEL = [6, 11, 16]; // hero level required for ult rank 1/2/3
export const MAX_BASIC_RANK = 5;
export const MAX_ULT_RANK = 3;

/** rank -> power multiplier (the player's investment on top of innate level scaling) */
export function rankMult(slot: number, rank: number): number { return (slot === 3 ? ULT_RANK_MULT : BASIC_RANK_MULT)[rank] ?? 0; }
export function canAlloc(h: HeroState, slot: number): boolean {
  if (h.skillPoints <= 0) return false;
  const rank = h.ranks[slot];
  return slot === 3 ? rank < MAX_ULT_RANK && h.level >= ULT_RANK_LEVEL[rank] : rank < MAX_BASIC_RANK;
}
export function allocSkill(g: GameState, pl: PlayerState, slot: number): boolean {
  const h = pl.hero;
  if (g.over || !canAlloc(h, slot)) return false;
  h.ranks[slot]++; h.skillPoints--;
  emit(g, { t: 'skillup', team: pl.team, player: pl.id, slot, rank: h.ranks[slot], pos: at(h.pos) });
  return true;
}
/** One hit of an ability at the hero's current level, rank, spell power and attack damage. */
export function abilityDamage(ab: AbilityDef, h: HeroState, power = 1): number {
  const p = ab.p;
  return (((p.dmg ?? 0) + (p.lvl ?? 0) * h.level) * h.d.spellAmp + (p.ad ?? 0) * h.d.dmg) * rankMult(ab.slot, h.ranks[ab.slot]) * power;
}
/** (base + perLevel x level) x spell power x rank, for lasting effects */
const scaled = (ab: AbilityDef, h: HeroState, base = 0, lvl = 0, power = 1) => (base + lvl * h.level) * h.d.spellAmp * rankMult(ab.slot, h.ranks[ab.slot]) * power;
/** one bite of a summoned companion */
export const petDamage = (ab: AbilityDef, h: HeroState, rm: number) => { const kind = ab.theme.shape ?? 'owl'; return ((ab.p.dmg ?? 0) + h.level * (kind === 'snapper' ? 5 : 1.6)) * rm * (0.6 + 0.4 * h.d.spellAmp) + (kind === 'owl' ? h.d.dmg * 0.18 : 0); };
/** heals and shields: spell power counts for less here */
export const mend = (h: HeroState) => 1 + h.d.sp * C.MEND_PER_SP / 100;
/** How far from the hero an ability can do its work (px): placement reach, or its own radius. */
export function abilityReach(ab: AbilityDef): number { const p = ab.p; return p.reach ?? p.range ?? p.dash ?? p.dist ?? p.maxDist ?? p.r ?? p.auraR ?? p.drainR ?? 0; }

// ------------------------------------------------------------------- casting

const leapTime = (d: number) => clamp(0.3 + d / 950, 0.38, 0.62);
const dashTime = (d: number) => clamp(d / 1150, 0.12, 0.3);
const AIMED = new Set(['coneSlash', 'targetStun', 'zone', 'leapSlam', 'projectile', 'summon', 'dash', 'wall', 'beam', 'barrage', 'mobileZone', 'callDown', 'buildTower']);

/** The target a single-target ability would strike: whatever is under the aim, else the mightiest (or nearest) in reach. */
function pickTarget(g: GameState, h: HeroState, ab: AbilityDef, aim: Vec, arena: boolean): Foe | null {
  const b = take(), n = foesIn(g, h.team, arena, h.pos.x, h.pos.y, ab.p.range, b);
  let best: Foe | null = null, bs = -Infinity;
  for (let i = 0; i < n; i++) {
    const f = b[i], da = dist(f.pos, aim) - f.r;
    if (!isHero(f) && f.wild && f.defId !== 'grub' && n > 1) continue;
    const s = da < 34 ? 1e6 - da : ab.p.strongest && !isHero(f) ? f.maxHp + f.hp * 0.2 : -dist(f.pos, h.pos);
    if (s > bs) { bs = s; best = f; }
  }
  give();
  return best;
}
const ownTower = (g: GameState, pl: PlayerState, ab: AbilityDef, aim: Vec): TowerState | null => {
  let best: TowerState | null = null, bd = ab.p.r + 34;
  for (const tw of g.towers) if (tw.player === pl.id && !tw.arena && tw.kind === TOWER_KIND[ab.id]) { const d = dist(tw.pos, aim); if (d < bd || (ab.id === 'citadel' && !best)) { bd = min(bd, d); best = tw; } }
  return best;
};

/** Begin casting. 0 = refused, 1 = begun, 2 = not quite yet (keep the key press and try again next step). */
function beginCast(g: GameState, pl: PlayerState, slot: number): 0 | 1 | 2 {
  const h = pl.hero, ab = abilityOf(h, slot), t = g.t, arena = clashActive(g);
  if (!ab || h.dead || g.over) return 0;
  if (h.cast && !h.cast.fired) return 2;
  if (h.ranks[slot] < 1) { deny(g, pl, slot === 3 ? `Your ultimate awakens at level ${C.ULT_LEVEL}` : 'Spend a skill point to learn this ability'); return 0; }
  const wait = h.cds[slot] - t, p = ab.p;
  if (wait > 0) return wait < 0.3 ? 2 : 0;
  const free = slot !== 3 && !!proc(h, 'echo') && (h.spellN! + 1) % 5 === 0, mana = free ? 0 : ab.mana;
  if (h.mana < mana) { deny(g, pl, 'Not enough mana'); return 0; }

  let aim = arena ? clampToArena(pl.input.aim, 6) : clampToLane(pl.team, pl.input.aim, 10);
  if (p.reach) aim = within(h.pos, aim, p.reach);
  let gold = 0, hitIn = ab.cast;
  h.castTarget = 0;
  if (ab.kind === 'buildTower') {
    const tune = !arena && ownTower(g, pl, ab, aim), mine = g.towers.filter(tw => tw.player === pl.id && !tw.arena && tw.kind !== 'citadel').length;
    gold = arena ? 0 : tune ? round(p.goldCost * 0.3) : p.goldCost;
    if (!arena && !tune && ab.id !== 'citadel' && mine >= C.TOWER_CAP) { deny(g, pl, `All ${C.TOWER_CAP} towers stand - aim at one of its kind to repair and overcharge it`); return 0; }
    if (pl.gold < gold) { deny(g, pl, `Need ${gold} gold to build`); return 0; }
    if (tune) { h.castTarget = tune.id; aim = at(tune.pos); }
  } else if (ab.kind === 'targetStun') {
    const f = pickTarget(g, h, ab, aim, arena);
    if (!f) { deny(g, pl, 'Nothing in reach'); return 0; }
    h.castTarget = enc(f); aim = at(f.pos);
  } else if (ab.kind === 'leapSlam') {
    aim = clampHero(pl.team, within(h.pos, aim, p.dash), arena);
    if (p.line && dist(aim, h.pos) < p.dash * 0.5) { const dx = aim.x - h.pos.x, dy = aim.y - h.pos.y, d = sqrt(dx * dx + dy * dy) || 1; aim = clampHero(pl.team, { x: h.pos.x + (dx / d || sin(h.ang)) * p.dash * 0.5, y: h.pos.y + (dy / d || cos(h.ang)) * p.dash * 0.5 }, arena); }
    if (!p.line) hitIn += leapTime(dist(aim, h.pos)); // the blow lands with the hero
  } else if (ab.kind === 'dash') aim = clampHero(pl.team, within(h.pos, aim, p.dist), arena);

  pl.gold -= gold;
  h.mana -= mana;
  h.cds[slot] = t + ab.cd * (1 - h.d.cdr); if (h.back) h.back[slot] = 0;
  if (h.swing && t < h.swing.hitAt) { h.swing = null; h.attackReadyAt = t; } // casting out of a swing costs nothing
  if (h.recallAt) cancelRecall(g, h);
  h.cast = { slot, ab: ab.id, t0: t, hitAt: t + ab.cast, end: t + ab.cast + (slot === 3 ? 0.3 : ab.kind === 'buffSelf' ? 0.05 : 0.16), aim, fired: false, mana, gold };
  emit(g, { t: 'castStart', team: pl.team, player: pl.id, abId: ab.id, pos: at(h.pos), aim: at(aim), hitIn, ult: slot === 3 });
  if (ab.cast <= 0) fireCast(g, pl);
  return 1;
}
/** Order an ability right now (same path as input.cast). */
export function castAbility(g: GameState, pl: PlayerState, slot: number): boolean { return beginCast(g, pl, slot) === 1; }

/** knocked out of a wind-up: the spell is lost, but not the mana, and the cooldown is short */
function breakCast(g: GameState, pl: PlayerState, horn = false) {
  const h = pl.hero, c = h.cast;
  if (!c) return;
  if (!c.fired) { h.mana = min(h.d.maxMana, h.mana + (c.mana ?? 0)); pl.gold += c.gold ?? 0; h.cds[c.slot] = g.t + 1.2; emit(g, { t: 'castBroken', team: pl.team, player: pl.id, abId: c.ab, pos: at(h.pos), ult: c.slot === 3, horn }); }
  h.cast = null;
}

function fireCast(g: GameState, pl: PlayerState) {
  const h = pl.hero, c = h.cast!, ab = known(h, c.ab);
  c.fired = true;
  emit(g, { t: 'cast', team: pl.team, player: pl.id, abId: ab.id, pos: at(h.pos), aim: at(c.aim), ult: c.slot === 3 });
  const target = h.castTarget ?? 0;
  execAbility(g, pl, ab, c.aim, 1, target, false);
  const ult = c.slot === 3, p = ab.p;
  if (p.guard) addBuff(h, { id: 'guard', until: g.t + 4, shield: h.d.maxHp * p.guard, theme: 'guard' });
  if (p.rush) addBuff(h, { id: 'rush', until: g.t + 3, msPct: p.rush, asPct: p.rush, theme: 'rush' });
  if (h.boons.includes('longroad')) addBuff(h, { id: 'longroad', until: g.t + 2.5, msPct: 0.35, theme: 'longroad' });
  if (p.again) h.echoes!.push({ slot: c.slot, ab: ab.id, at: g.t + (ult ? 0.9 : 0.55), aim: at(c.aim), power: p.again, target });
  if (!ult) h.spellN!++;
  if (ab.id === 'astralecho') return;
  const e = h.buffs.findIndex(b => b.echoSpell);
  let power = 0;
  if (e >= 0) { const b = h.buffs.splice(e, 1)[0]; computeDerived(h); power = (ult ? C.ECHO_ULT : 1) * (1 + (b.spellAmp ?? 0)); }
  else if (!ult && h.spellN! % 5 === 0 && proc(h, 'echo')) { power = 0.5; emit(g, { t: 'proc', pos: at(h.pos), itemId: 'infinitefolio' }); }
  // an echoed ultimate waits for the first to close, then answers small: never two at once
  if (power && ab.kind !== 'dash' && ab.kind !== 'buildTower') h.echoes!.push({ slot: c.slot, ab: ab.id, at: g.t + (ult ? (ab.p.dur ?? 0) + 0.25 : 0.32), aim: at(c.aim), power, target });
}
function runEchoes(g: GameState, pl: PlayerState) {
  const q = pl.hero.echoes!;
  for (let i = 0; i < q.length; i++) {
    if (g.t < q[i].at || pl.hero.motion) continue;
    const e = q.splice(i--, 1)[0], ab = known(pl.hero, e.ab);
    emit(g, { t: 'cast', team: pl.team, player: pl.id, abId: ab.id, pos: at(pl.hero.pos), aim: at(e.aim), ult: false });
    execAbility(g, pl, ab, e.aim, e.power, e.target, true);
  }
}

function makeZone(g: GameState, pl: PlayerState, ab: string, kind: ZoneKind, pos: Vec, r: number, dur: number, p: Record<string, number>, theme: AbilityTheme, arena: boolean): Zone {
  const z: Zone = { id: g.nextId++, kind, owner: pl.team, pos: arena ? at(pos) : clampToLane(pl.team, pos, 6), r, until: g.t + dur, nextTick: g.t, p, theme, ab, born: g.t, applied: false, player: pl.id, arena };
  g.zones.push(z);
  return z;
}

interface Shot {
  ab: string; pl: PlayerState; from: Vec; ang: number; speed: number; r: number; dmg: number; kind?: 'phys' | 'magic'; theme: AbilityTheme; maxDist: number; target?: number; z?: number;
  pierce?: boolean; explodeR?: number; explodeDmg?: number; drag?: number; slow?: number; slowDur?: number; dot?: number; dotDur?: number; knock?: number; boomerang?: boolean;
  tower?: boolean; basic?: boolean; crit?: boolean; ramp?: number; rampMax?: number; healHit?: number; arena: boolean;
}
function shoot(g: GameState, s: Shot): Projectile {
  const pr: Projectile = {
    id: g.nextId++, owner: s.pl.team, pos: at(s.from), vel: { x: sin(s.ang) * s.speed, y: cos(s.ang) * s.speed }, r: s.r, dmg: s.dmg, kind: s.kind ?? 'magic',
    pierce: !!s.pierce, explodeR: s.explodeR ?? 0, explodeDmg: s.explodeDmg ?? 0, dragX: s.drag ?? 0, slowPct: s.slow ?? 0, slowDur: s.slowDur ?? 0, dotDps: s.dot ?? 0, dotDur: s.dotDur ?? 0, knock: s.knock ?? 0,
    hitIds: [], boomerang: s.boomerang ? 1 : 0, origin: at(s.from), maxDist: s.maxDist, targetUnit: s.target ?? -1, theme: s.theme, ab: s.ab, z: s.z ?? 30, ignite: 0, player: s.pl.id, towerShot: !!s.tower,
    basic: !!s.basic, crit: !!s.crit, ramp: s.ramp ?? 0, rampMax: s.rampMax ?? 0, healHit: s.healHit ?? 0, arena: s.arena,
  };
  g.projectiles.push(pr);
  return pr;
}

/** What an ability does the moment it fires. `echo` = a repeat: no movement, just the effect again. */
function execAbility(g: GameState, pl: PlayerState, ab: AbilityDef, aim: Vec, power: number, target: number, echo: boolean) {
  const h = pl.hero, p = ab.p, t = g.t, arena = clashActive(g), team = pl.team, L = h.level, rm = rankMult(ab.slot, h.ranks[ab.slot]) * power, dmg = abilityDamage(ab, h, power);
  const hx = h.pos.x, hy = h.pos.y, ang = atan2(aim.x - hx, aim.y - hy), theme = ab.theme, me = pl.id;
  const impact = (kind: string, pos: Vec, r: number, x: Partial<Extract<GameEvent, { t: 'impact' }>> = {}) => emit(g, { t: 'impact', pos: at(pos), r, theme, kind, ab: ab.id, player: me, ...x });

  switch (ab.kind) {
    case 'coneSlash': {
      const b = take(), n = foesIn(g, team, arena, hx, hy, p.range, b);
      for (let i = 0; i < n; i++) {
        const f = b[i], dx = f.pos.x - hx, dy = f.pos.y - hy, d = sqrt(dx * dx + dy * dy) || 1;
        if (abs(wrap(atan2(dx, dy) - ang)) > p.arc / 2 + min(0.6, f.r / d)) continue;
        let m = 1;
        if (p.tierBonus && !isHero(f) && UNIT_BY_ID[f.defId].tier >= 2) m += p.tierBonus;
        if (p.combo && hindered(f, t)) m += p.combo;
        hurt(g, f, dmg * m, 'magic', pl, ab.id, F_SPELL | (m > 1.3 ? F_CRIT : 0), (dx / d) * 460, (dy / d) * 460);
        if (p.knock) shove(g, f, dx / d, dy / d, p.knock, me, ab.id);
      }
      give();
      impact('cone', h.pos, p.range, { ang: atan2(aim.y - hy, aim.x - hx), arc: p.arc });
      break;
    }
    case 'targetStun': {
      const f = foeById(g, team, arena, target) ?? pickTarget(g, h, ab, aim, arena);
      if (!f) break;
      const pos = at(f.pos), nx = f.pos.x - hx, ny = f.pos.y - hy, d = sqrt(nx * nx + ny * ny) || 1;
      if (p.mark) mark(g, f, p.mark, p.markDur);
      stun(g, f, p.stun);
      hurt(g, f, dmg, 'magic', pl, ab.id, F_SPELL, (nx / d) * 520, (ny / d) * 520);
      impact('smite', pos, 50, { to: at(h.pos) });
      if (p.quake) { // the ground takes the rest of the blow
        const b = take(), n = foesIn(g, team, arena, pos.x, pos.y, p.quakeR, b);
        for (let i = 0; i < n; i++) { const q = b[i], d = dist(q.pos, pos) || 1; if (q === f) continue; hurt(g, q, dmg * p.quake, 'magic', pl, ab.id, F_SPELL, ((q.pos.x - pos.x) / d) * 300, ((q.pos.y - pos.y) / d) * 300); shove(g, q, (q.pos.x - pos.x) / d, (q.pos.y - pos.y) / d, 18, me, ab.id); }
        give();
      }
      if (p.popDmg) makeZone(g, pl, ab.id, 'collapse', pos, p.popR, p.stun, { dmg: scaled(ab, h, p.popDmg, p.popLvl, power), pull: p.pull ?? 0 }, theme, arena); // the pocket opens again
      if (p.arcs) { // lightning leaps on
        const b = take(), n = foesIn(g, team, arena, pos.x, pos.y, p.arcR, b), done: Foe[] = [f];
        for (let k = 0; k < p.arcs; k++) {
          let q: Foe | null = null, bd = Infinity;
          for (let i = 0; i < n; i++) { const d2 = dist(b[i].pos, pos); if (d2 < bd && b[i].hp > 0 && !done.includes(b[i])) { bd = d2; q = b[i]; } }
          if (!q) break;
          done.push(q);
          impact('smite', q.pos, 34, { to: pos });
          hurt(g, q, dmg * p.arcPct, 'magic', pl, ab.id, F_SPELL);
        }
        give();
      }
      break;
    }
    case 'nova': {
      const b = take(), n = foesIn(g, team, arena, hx, hy, p.r, b);
      for (let i = 0; i < n; i++) {
        const f = b[i], dx = f.pos.x - hx, dy = f.pos.y - hy, d = sqrt(dx * dx + dy * dy) || 1, nx = dx / d, ny = dy / d, fling = p.knock ? 260 + p.knock * 2.4 : 240;
        const m = p.combo && hindered(f, t) ? 1 + p.combo : 1;
        if (p.disarm) disarmFoe(g, f, p.disarm);
        if (p.slow) slowFoe(g, f, p.slow, p.slowDur ?? 2);
        hurt(g, f, dmg * m, 'magic', pl, ab.id, F_SPELL | (m > 1 ? F_CRIT : 0), nx * fling, ny * fling);
        if (p.air) liftFoe(g, f, p.air);
        if (p.knock) shove(g, f, nx, ny, p.knock * (1.15 - 0.4 * min(1, d / p.r)), me, ab.id);
        if (p.pullIn) shove(g, f, -nx, -ny, min(p.pullIn, d * 0.5), me, ab.id);
        if (p.fear) fearFoe(g, f, p.fear);
        if (p.dot) dotFoe(g, f, scaled(ab, h, p.dot, p.dotLvl, power), p.dotDur ?? 3, ab.id, me);
      }
      give();
      impact('nova', h.pos, p.r);
      break;
    }
    case 'leapSlam': {
      if (echo) { if (p.line) lineCut(g, pl, ab, h.pos, h.pos, [], power); else leapImpact(g, pl, ab, h.pos, power); break; }
      const d = dist(aim, h.pos);
      if (p.line) {
        h.dash = { hits: [], kills: 0, last: at(h.pos) };
        h.motion = { kind: 'dash', from: at(h.pos), to: at(aim), t0: t, t1: t + dashTime(d), h: 0, ab: ab.id };
        impact('dashline', h.pos, p.width / 2, { to: at(aim) });
      } else h.motion = { kind: 'leap', from: at(h.pos), to: at(aim), t0: t, t1: t + leapTime(d), h: 58, ab: ab.id };
      h.anchor = at(aim);
      break;
    }
    case 'projectile': {
      const n = p.count ?? 1, base: Omit<Shot, 'ang'> = {
        ab: ab.id, pl, from: { x: hx + sin(ang) * (h.r + 6), y: hy + cos(ang) * (h.r + 6) }, speed: p.speed, r: p.r, dmg, theme, maxDist: p.maxDist ?? 700, pierce: !!p.pierce, arena,
        explodeR: p.explodeR, explodeDmg: scaled(ab, h, p.explodeDmg, p.explodeLvl, power), drag: p.drag, slow: p.slow, slowDur: p.slowDur, dot: scaled(ab, h, p.dot, p.dotLvl, power), dotDur: p.dotDur, knock: p.knock,
        boomerang: !!p.boomerang, ramp: p.ramp, rampMax: p.rampMax, healHit: p.healHit ? (p.healHit + (p.healHitLvl ?? 0) * L) * rm * mend(h) : 0,
      };
      if (p.atAim) base.maxDist = clamp(dist(aim, base.from), 60, p.maxDist);
      if (p.homing) {
        const b = take(), m = foesIn(g, team, arena, hx, hy, p.maxDist, b), pick: Foe[] = [];
        for (let k = 0; k < n; k++) { let q: Foe | null = null, bd = Infinity; for (let i = 0; i < m; i++) { const d = dist(b[i].pos, aim); if (d < bd && !pick.includes(b[i])) { bd = d; q = b[i]; } } if (q) pick.push(q); }
        give();
        for (let k = 0; k < n; k++) shoot(g, { ...base, ang: ang + (k - (n - 1) / 2) * 0.5, target: pick.length ? enc(pick[k % pick.length]) : undefined });
      } else for (let k = 0; k < n; k++) shoot(g, { ...base, ang: ang + (n > 1 ? (k / (n - 1) - 0.5) * (p.spread ?? 0.4) : 0) });
      break;
    }
    case 'buffSelf': {
      if (p.cleanse) { h.buffs = h.buffs.filter(b => !b.stun && !b.fear && !b.root && !b.disarm && !b.blind && b.id !== 'slow'); computeDerived(h); }
      if (p.heal || p.healMissPct) healHero(g, h, ((p.heal ?? 0) + (p.healLvl ?? 0) * L) * rm * mend(h) + (p.healMissPct ?? 0) * (h.d.maxHp - h.hp));
      if (p.manaGain) h.mana = min(h.d.maxMana, h.mana + p.manaGain);
      if (p.dur > 0) {
        const mk = (): Buff => {
          const b: Buff = { id: ab.id, until: t + p.dur, theme: ab.id };
          if (p.shield) b.shield = (p.shield + (p.shieldLvl ?? 0) * L) * rm * mend(h);
          if (p.burst) b.burst = { dmg: scaled(ab, h, p.burst, p.burstLvl, power), pct: p.burstPct ?? 0, r: p.burstR, soaked: 0 };
          if (p.reflect) b.reflect = p.reflect;
          if (p.asPct) b.asPct = p.asPct * rm;
          if (p.msPct) b.msPct = p.msPct * min(1.2, rm);
          if (p.dmgPct) b.dmgPct = p.dmgPct * rm;
          if (p.echoArrow) b.echoArrow = p.echoArrow * rm;
          if (p.dodge) b.dodge = p.dodge;
          if (p.armor) b.armor = p.armor * rm;
          if (p.echo) b.echoSpell = true;
          if (p.spellAmp) b.spellAmp = p.spellAmp * min(1.25, rm);
          if (p.haste) b.haste = p.haste;
          if (p.hot) b.hot = (p.hot + (p.hotLvl ?? 0) * L) * rm * mend(h);
          if (p.blinkStrike) { b.blinkStrike = true; b.blinkR = p.blinkR; }
          if (p.plague) b.plagueSpread = true;
          if (p.strikeDot) b.strikeDot = scaled(ab, h, p.strikeDot, p.strikeDotLvl, power);
          if (p.lifesteal) b.lifesteal = p.lifesteal * rm;
          if (p.auraDps) { b.auraDps = scaled(ab, h, p.auraDps, p.auraLvl, power); b.auraR = p.auraR; }
          if (p.drainDps) { b.drainDps = scaled(ab, h, p.drainDps, p.drainLvl, power); b.drainR = p.drainR; b.drainHeal = p.drainHeal; }
          return b;
        };
        addBuff(h, mk());
        if (p.allyR) for (const q of g.teams[team].players) if (q !== pl && !q.hero.dead && dist(q.hero.pos, h.pos) < p.allyR) { // a shared blessing
          healHero(g, q.hero, ((p.heal ?? 0) + (p.healLvl ?? 0) * L) * rm * mend(h) * 0.6);
          const b = mk(); if (b.shield) b.shield *= 0.6; addBuff(q.hero, b);
          impact('blessing', q.hero.pos, 30);
        }
      }
      impact('blessing', h.pos, 30);
      break;
    }
    case 'summon': {
      const kind = (theme.shape ?? 'owl') as SummonState['kind'], lane = laneOf(team);
      for (let i = 0; i < p.count; i++) {
        const k = p.count > 1 ? i / (p.count - 1) - 0.5 : 0;
        const pos = kind === 'snapper' ? { x: arena ? aim.x + k * 150 : clamp(aim.x + k * 230, lane.x0 + 50 + i * 60, lane.x1 - 50 - (p.count - 1 - i) * 60), y: aim.y + (i % 2 ? -26 : 10) } : { x: aim.x + k * 90, y: aim.y + (g.rng() - 0.5) * 40 };
        spawnSummon(g, pl, kind, pos, (p.hp + L * 14) * rm, petDamage(ab, h, rm), p.range, p.speed, p.dur, theme, ab.id, p);
      }
      impact('summon', aim, 60);
      break;
    }
    case 'dash': {
      const from = at(h.pos), d = dist(aim, h.pos);
      if (p.decoy) {
        const s = spawnSummon(g, pl, 'decoy', from, (p.decoyHp + L * 16) * rm, 0, 0, 0, p.decoyDur, theme, ab.id, { burst: scaled(ab, h, p.burst, p.burstLvl, power), burstR: p.burstR, slow: p.slow });
        s.ang = h.ang;
      }
      h.dash = undefined;
      h.motion = { kind: 'dash', from, to: at(aim), t0: t, t1: t + dashTime(d) * 0.8, h: 0, ab: ab.id };
      h.anchor = at(aim);
      impact('blink', from, 30, { to: at(aim) });
      break;
    }
    case 'wall': {
      const z = makeZone(g, pl, ab.id, 'wall', aim, p.len / 2, p.dur, { slow: p.slow, dps: scaled(ab, h, p.dps, p.dpsLvl, power), len: p.len, ang: arena ? ang : 0 }, theme, arena);
      if (p.dmg) { // the ground opens
        const b = take(), n = foesIn(g, team, arena, z.pos.x, z.pos.y, p.len / 2, b);
        for (let i = 0; i < n; i++) if (inZone(z, b[i], 14)) { hurt(g, b[i], dmg, 'magic', pl, ab.id, F_SPELL); if (p.air) liftFoe(g, b[i], p.air); }
        give();
        impact('wall', z.pos, p.len / 2);
      }
      break;
    }
    case 'zone': {
      const dps = scaled(ab, h, p.dps, p.dpsLvl, power), zp: Record<string, number> = { dps, slow: p.slow ?? 0, pull: p.pull ?? 0 };
      let kind: ZoneKind = 'gravity', dur = p.dur ?? 3;
      if (p.root) { kind = 'root'; zp.root = p.root; }
      else if (p.confuse) { kind = 'pollen'; zp.confuse = p.confuse; zp.mul = p.confuseDmg ?? 1; }
      else if (p.delay) { kind = 'collapse'; zp.dmg = dmg; dur = p.delay; }
      else if (p.blackhole) { kind = 'blackhole'; zp.burst = scaled(ab, h, p.burst, p.burstLvl, power); }
      else if (p.allyDmg) { kind = 'banner'; zp.armor = p.armor * rm; zp.allyDmg = p.allyDmg * rm; }
      else if (ab.id === 'sporeburst') kind = 'spore';
      else if (p.blind) { kind = 'smog'; zp.blind = 1; }
      else if (p.heal) { kind = 'sanctify'; zp.heal = (p.heal + (p.healLvl ?? 0) * L) * rm * mend(h); }
      else if (theme.shape === 'storm') { kind = 'storm'; zp.zap = scaled(ab, h, p.zapDmg, p.zapLvl, power); zp.zapEvery = p.zapEvery; }
      const small = echo && ab.slot === 3 ? 1 : 0;
      const z = makeZone(g, pl, ab.id, kind, aim, p.r * (small ? C.ECHO_ULT_SIZE : 1), dur * (small ? C.ECHO_ULT_TIME : 1), zp, theme, arena);
      if (kind === 'root' || kind === 'pollen' || (p.dmg && kind !== 'collapse')) { // the part that happens at once
        const b = take(), n = foesIn(g, team, arena, z.pos.x, z.pos.y, p.r, b);
        for (let i = 0; i < n; i++) {
          const f = b[i];
          if (p.root) rootFoe(g, f, p.root);
          if (p.confuse) { if (isHero(f)) { ccHero(g, f, 'disarm', 1.2); ccHero(g, f, 'slow', 1.6, 0.4); } else { f.confuseUntil = max(f.confuseUntil, t + p.confuse * ccLeft(f)); f.confuseMul = p.confuseDmg ?? 1; f.kby = me; } }
          if (p.blind) blindFoe(g, f, p.blindDur ?? 2);
          if (p.dmg) { const d = dist(f.pos, z.pos) || 1; hurt(g, f, dmg, 'magic', pl, ab.id, F_SPELL, ((f.pos.x - z.pos.x) / d) * 380, ((f.pos.y - z.pos.y) / d) * 380); }
        }
        give();
        z.applied = true;
        impact(kind === 'root' ? 'root' : kind === 'pollen' ? 'pollen' : 'burst', z.pos, p.r);
      }
      break;
    }
    case 'beam': {
      const rats = theme.shape === 'rats', speed = 250, zp: Record<string, number> = { dps: scaled(ab, h, p.dps, p.dpsLvl, power), width: p.width, igniteDps: p.igniteDps * h.d.spellAmp * rm, igniteDur: p.igniteDur, push: p.push, speed, dx: 0, dy: -1, lat: 260 };
      let from = { x: laneCenterX(team), y: min(hy + 40, C.CASTLE_Y - 50) }, len = from.y - C.SPAWN_Y + 20;
      if (arena) { zp.dx = sin(ang); zp.dy = cos(ang); zp.lat = 130; len = 380; from = { x: hx - zp.dx * 30, y: hy - zp.dy * 30 }; }
      zp.dur = len / speed; zp.x0 = from.x; zp.y0 = from.y;
      const z = makeZone(g, pl, ab.id, rats ? 'rattide' : 'beamfire', h.pos, p.width, zp.dur, zp, theme, arena);
      z.pos = from;
      h.channel = { ability: ab.id, until: t + min(p.dur, zp.dur + 0.3), startY: from.y };
      break;
    }
    case 'transform': {
      addBuff(h, { id: ab.id, until: t + p.dur, theme: ab.id, dmgPct: p.dmgPct * rm, armor: p.armor * rm, scale: p.scale, cleaveArc: p.cleaveArc, reachAdd: p.reachAdd, knock: p.knock });
      healHero(g, h, h.d.maxHp * (p.healPct ?? 0));
      const b = take(), n = foesIn(g, team, arena, hx, hy, 150, b);
      for (let i = 0; i < n; i++) { const f = b[i], d = dist(f.pos, h.pos) || 1; shove(g, f, (f.pos.x - hx) / d, (f.pos.y - hy) / d, 90, me, ab.id); }
      give();
      impact('blessing', h.pos, 150);
      break;
    }
    case 'barrage': {
      const z = makeZone(g, pl, ab.id, 'starfall', p.sweep && !arena ? { x: laneCenterX(team), y: 640 } : aim, arena ? min(p.r, 150) : p.r, p.dur + 0.4, {
        dmg, slow: p.slow ?? 0, slowDur: p.slowDur ?? 1.5, interval: p.dur / p.count, count: p.count, smart: p.smart ?? 0, sweep: p.sweep ?? 0, hitR: p.hitR ?? 78, stun: p.stun ?? 0, i: 0, y0: min(hy + 90, C.CASTLE_Y - 60),
      }, theme, arena);
      z.nextTick = t + 0.35;
      nextStrike(g, z);
      break;
    }
    case 'callDown':
      makeZone(g, pl, ab.id, 'anvil', aim, p.r, p.delay, { dmg, stun: p.stun ?? 0, fieldDur: p.fieldDur ?? 0, fieldSlow: p.fieldSlow ?? 0, fieldDps: (p.fieldDps ?? 0) * h.d.spellAmp * rm }, theme, arena);
      break;
    case 'mobileZone':
      makeZone(g, pl, ab.id, 'tempest', aim, p.r, p.dur, { dps: scaled(ab, h, p.dps, p.dpsLvl, power), pull: p.pull, slow: p.slow ?? 0, drift: p.drift }, theme, arena);
      break;
    case 'buildTower':
      buildTower(g, pl, ab, aim, target);
      break;
  }
}

function dotFoe(g: GameState, f: Foe, dps: number, dur: number, by: string, player: number) {
  if (dps <= 0) return;
  if (isHero(f)) { if (!f.dead) addBuff(f, { id: 'dot:' + by, until: g.t + dur, dot: dps * C.CLASH_HERO_DMG, from: player, theme: 'burn' }); }
  else if (f.hp > 0) addDot(g, f, dps, dur, by, player);
}

/** A leap comes down. */
function leapImpact(g: GameState, pl: PlayerState, ab: AbilityDef, pos: Vec, power: number) {
  const h = pl.hero, p = ab.p, arena = clashActive(g), dmg = abilityDamage(ab, h, power), b = take(), n = foesIn(g, pl.team, arena, pos.x, pos.y, p.r, b);
  for (let i = 0; i < n; i++) {
    const f = b[i], d = dist(f.pos, pos) || 1, nx = (f.pos.x - pos.x) / d, ny = (f.pos.y - pos.y) / d;
    hurt(g, f, dmg, 'magic', pl, ab.id, F_SPELL, nx * 420, ny * 420);
    if (p.stun) stun(g, f, p.stun);
    if (p.air) liftFoe(g, f, p.air);
    shove(g, f, nx, ny, 26, pl.id, ab.id);
  }
  give();
  if (p.zoneDps) makeZone(g, pl, ab.id, 'burn', pos, p.zoneR, p.zoneDur, { dps: scaled(ab, h, p.zoneDps, p.zoneLvl, power) }, ab.theme, arena);
  emit(g, { t: 'impact', pos: at(pos), r: p.r, theme: ab.theme, kind: 'slam', ab: ab.id, player: pl.id });
}
/** A dash cuts everything between two points (each body once). */
function lineCut(g: GameState, pl: PlayerState, ab: AbilityDef, a: Vec, b: Vec, hits: number[], power: number) {
  const h = pl.hero, p = ab.p, arena = clashActive(g), dx = b.x - a.x, dy = b.y - a.y, len2 = dx * dx + dy * dy, buf = take(), half = p.width / 2;
  const n = foesIn(g, pl.team, arena, (a.x + b.x) / 2, (a.y + b.y) / 2, sqrt(len2) / 2 + half, buf), dmg = abilityDamage(ab, h, power);
  for (let i = 0; i < n; i++) {
    const f = buf[i], id = enc(f);
    if (hits.includes(id)) continue;
    const k = len2 > 0 ? clamp(((f.pos.x - a.x) * dx + (f.pos.y - a.y) * dy) / len2, 0, 1) : 0, ex = f.pos.x - (a.x + dx * k), ey = f.pos.y - (a.y + dy * k), d = sqrt(ex * ex + ey * ey);
    if (d > half + f.r * 0.6) continue;
    hits.push(id);
    const low = p.execute && f.hp / (isHero(f) ? f.d.maxHp : f.maxHp) < p.execPct, l = sqrt(len2) || 1;
    hurt(g, f, dmg * (low ? 1 + p.execute : 1), 'magic', pl, ab.id, F_SPELL | (low ? F_CRIT : 0), (dx / l) * 380 + (ex / (d || 1)) * 160, (dy / l) * 380 + (ey / (d || 1)) * 160);
    if (p.refund && (isHero(f) ? f.dead : f.hp <= 0) && h.dash && h.dash.kills * p.refund < p.refundMax) { h.dash.kills++; h.cds[ab.slot] -= p.refund; }
  }
  give();
}
function advanceMotion(g: GameState, pl: PlayerState) {
  const h = pl.hero, m = h.motion!, k = clamp((g.t - m.t0) / max(1e-3, m.t1 - m.t0), 0, 1), e = m.kind === 'leap' ? k : 1 - (1 - k) * (1 - k), last = at(h.pos);
  h.pos.x = m.from.x + (m.to.x - m.from.x) * e; h.pos.y = m.from.y + (m.to.y - m.from.y) * e;
  h.speed = 0;
  const dx = m.to.x - m.from.x, dy = m.to.y - m.from.y;
  if (m.kind !== 'knock' && dx * dx + dy * dy > 4) h.ang = turn(h.ang, atan2(dx, dy), 0.9);
  const ab = m.ab ? known(h, m.ab) : undefined;
  if (h.dash && ab?.p.line) lineCut(g, pl, ab, last, h.pos, h.dash.hits, 1);
  if (h.dead || h.motion !== m || k < 1) return;
  h.motion = null;
  if (m.kind === 'knock') return;
  if (m.kind === 'leap' && ab) leapImpact(g, pl, ab, h.pos, 1);
  else if (h.dash && ab) emit(g, { t: 'impact', pos: at(h.pos), r: 40, theme: ab.theme, kind: 'dashend', ab: ab.id, player: pl.id });
  h.dash = undefined;
  emit(g, { t: 'land', player: pl.id, pos: at(h.pos), ab: m.ab });
}

// -------------------------------------------------------------- item actives

export function tryUseItem(g: GameState, pl: PlayerState, slot: number): boolean {
  const h = pl.hero, it = h.items[slot], t = g.t;
  if (!it || h.dead || g.over || h.motion || h.channel) return false;
  const def = ITEM_BY_ID[it.defId];
  if (def.proc !== 'galedash' && def.proc !== 'stormstep') return false;
  if (def.proc === 'stormstep') { // two charges: `counter` = charges spent, `readyAt` = when the next returns
    if (it.counter >= 2) return deny(g, pl, 'The storm is still gathering');
    if (it.counter === 0) it.readyAt = t + 14;
    it.counter++;
    addBuff(h, { id: 'stormstriders', until: t + 3, msPct: 0.3, asPct: 0.3, theme: 'stormstriders' });
  } else {
    if (t < it.readyAt) return deny(g, pl, 'The gale is still gathering');
    it.readyAt = t + 18;
  }
  const arena = clashActive(g), to = clampHero(pl.team, within(h.pos, pl.input.aim, 260), arena), from = at(h.pos);
  if (h.cast && !h.cast.fired) breakCast(g, pl);
  h.swing = null; h.dash = undefined;
  h.motion = { kind: 'dash', from, to, t0: t, t1: t + dashTime(dist(from, to)), h: 0, ab: def.id };
  h.anchor = at(to);
  emit(g, { t: 'impact', pos: from, r: 40, theme: { c1: def.theme.c1, c2: '#ffffff' }, kind: 'blink', to: at(to), ab: def.id, player: pl.id });
  emit(g, { t: 'proc', pos: from, itemId: def.id });
  return true;
}

// ----------------------------------------------------------------- champions

function clearOrders(pl: PlayerState) {
  const i = pl.input;
  i.moveTo = null; i.attackTarget = -1; i.attackMove = false; i.stop = false; i.recall = false;
  i.cast.fill(false); i.useItem.fill(false);
  pl.hero.attackTarget = -1;
}
function cancelRecall(g: GameState, h: HeroState) {
  if (!h.recallAt) return;
  h.recallAt = 0;
  emit(g, { t: 'recall', player: h.player, phase: 'cancel', pos: at(h.pos) });
}
function place(g: GameState, h: HeroState, pos: Vec) { // teleport
  h.pos = at(pos); h.tpAt = g.t; h.motion = null; h.swing = null; h.anchor = null; h.speed = 0;
}
function respawn(g: GameState, pl: PlayerState) {
  const h = pl.hero, fp = fountainPos(pl.team);
  h.dead = false; h.respawnAt = 0;
  place(g, h, { x: fp.x + (pl.team === 0 ? 40 : -40), y: fp.y - 50 });
  h.ang = PI;
  computeDerived(h);
  h.hp = h.d.maxHp; h.mana = h.d.maxMana;
  emit(g, { t: 'heroSpawn', team: pl.team, pos: at(h.pos) });
}

/** a champion's reach to a body: weapon length plus most of the target's girth */
const inReach = (h: HeroState, f: Foe, slack = 0) => dist(h.pos, f.pos) <= h.d.range + f.r * 0.9 + slack;

/** Nearest foe within `r` px (edge distance). Wildlife only when nothing else is around. */
function acquire(g: GameState, h: HeroState, arena: boolean, r: number): Foe | null {
  const b = take(), n = foesIn(g, h.team, arena, h.pos.x, h.pos.y, r + 30, b);
  let best: Foe | null = null, bd = r;
  for (let i = 0; i < n; i++) {
    const f = b[i], d = dist(f.pos, h.pos) - f.r * 0.9 + (!isHero(f) && f.wild && f.defId !== 'grub' ? 60 : 0);
    if (d <= bd) { bd = d; best = f; }
  }
  give();
  return best;
}

function startSwing(g: GameState, pl: PlayerState, f: Foe, chilled: boolean) {
  const h = pl.hero, t = g.t, ranged = h.d.range > 200, every = h.d.atkInterval * (chilled ? 1.25 : 1), wind = min(0.3, every * (ranged ? 0.22 : 0.26)); // short, so a click is answered at once; the rest of the interval is follow-through
  if (!inReach(h, f, 12)) { // Slipstream: distance forgets him
    const bl = buffOf(h, 'blinkStrike');
    if (!bl) return;
    const from = at(h.pos), dx = f.pos.x - from.x, dy = f.pos.y - from.y, d = sqrt(dx * dx + dy * dy) || 1, stop = f.r + h.r + 10;
    h.pos = clampHero(pl.team, { x: f.pos.x - (dx / d) * stop, y: f.pos.y - (dy / d) * stop }, clashActive(g));
    h.tpAt = t; h.anchor = at(h.pos);
    emit(g, { t: 'impact', pos: from, r: 24, theme: ABILITY_BY_ID.slipstream.theme, kind: 'blink', to: at(h.pos), ab: 'slipstream', player: pl.id });
  }
  h.swingN!++;
  h.swing = { t0: t, hitAt: t + wind, end: t + min(every * 0.94, wind * 2.4), target: enc(f), n: h.swingN! & 1 };
  h.attackReadyAt = t + every; h.attackAnimT = t;
  emit(g, { t: 'swing', player: pl.id, n: h.swing.n, hitIn: wind });
}

/** The blow of a basic attack lands (melee) or leaves the string (ranged). */
function releaseSwing(g: GameState, pl: PlayerState) {
  const h = pl.hero, arena = clashActive(g), sw = h.swing!, ranged = h.d.range > 200;
  let f = foeById(g, pl.team, arena, sw.target);
  if (!f || !inReach(h, f, 46)) f = acquire(g, h, arena, h.d.range + 14); // it fell or slipped away: strike whoever is there
  if (!f) return;
  if (h.buffs.some(b => b.blind) && g.rng() < 0.7) { emit(g, { t: 'dmg', pos: at(f.pos), amount: 0, kind: 'phys', target: isHero(f) ? 'hero' : 'unit', team: pl.team, id: isHero(f) ? f.player : f.id, by: 'attack' }); return; }
  const crit = g.rng() < h.d.crit!, low = h.hp < h.d.maxHp * 0.5 && proc(h, 'reaver') ? 1.25 : 1, dmg = h.d.dmg * (crit ? C.CRIT_MULT : 1) * low;
  if (ranged) {
    const def = HERO_BY_ID[h.defId], a = atan2(f.pos.x - h.pos.x, f.pos.y - h.pos.y), from = { x: h.pos.x + sin(a) * (h.r + 8), y: h.pos.y + cos(a) * (h.r + 8) };
    const base = { ab: 'attack:' + h.defId, pl, from, ang: a, speed: 950, r: 12, dmg, kind: 'phys' as const, theme: { c1: def.palette.glow, c2: '#ffffff' }, maxDist: h.d.range + 170, target: enc(f), z: 32, basic: true, crit, arena };
    shoot(g, base);
    const e = buffOf(h, 'echoArrow'); // Whisperwind: a phantom arrow behind the first
    if (e) shoot(g, { ...base, ab: e.id, from: { x: from.x - sin(a) * 46 + cos(a) * 9, y: from.y - cos(a) * 46 - sin(a) * 9 }, dmg: dmg * e.echoArrow!, crit: false, theme: ABILITY_BY_ID[e.id].theme });
    return;
  }
  if (h.d.cleaveArc! > 0) { // Sunforged Colossus: everything before him
    const a = atan2(f.pos.x - h.pos.x, f.pos.y - h.pos.y), b = take(), n = foesIn(g, pl.team, arena, h.pos.x, h.pos.y, h.d.range + 14, b), kb = buffOf(h, 'knock')?.knock ?? 0;
    for (let i = 0; i < n; i++) {
      const q = b[i], dx = q.pos.x - h.pos.x, dy = q.pos.y - h.pos.y, d = sqrt(dx * dx + dy * dy) || 1;
      if (q !== f && abs(wrap(atan2(dx, dy) - a)) > h.d.cleaveArc! / 2) continue;
      basicHit(g, pl, q, q === f ? dmg : dmg * 0.75, crit, false, q === f);
      if (kb) shove(g, q, dx / d, dy / d, kb, pl.id, 'colossus');
    }
    give();
    emit(g, { t: 'impact', pos: at(h.pos), r: h.d.range + 14, theme: ABILITY_BY_ID.colossus.theme, kind: 'cone', ang: atan2(f.pos.y - h.pos.y, f.pos.x - h.pos.x), arc: h.d.cleaveArc, ab: 'colossus', player: pl.id });
    return;
  }
  basicHit(g, pl, f, dmg, crit, false, true);
  // a weapon that size does not stop at one body: everything else before the champion is struck for a share
  const share = HERO_BY_ID[h.defId].attr === 'str' ? C.SWEEP_STR : C.SWEEP_AGI, a = atan2(f.pos.x - h.pos.x, f.pos.y - h.pos.y);
  if (share > 0 && !arena) {
    const b = take(), n = foesIn(g, pl.team, arena, h.pos.x, h.pos.y, h.d.range + 24, b);
    for (let i = 0; i < n; i++) if (b[i] !== f && abs(wrap(atan2(b[i].pos.x - h.pos.x, b[i].pos.y - h.pos.y) - a)) < C.SWEEP_ARC / 2) basicHit(g, pl, b[i], dmg * share, false, false, false);
    give();
  }
}

/** One body takes a basic attack. `main` = the intended target: weapon powers trigger off it. */
function basicHit(g: GameState, pl: PlayerState, f: Foe, dmg: number, crit: boolean, ranged: boolean, main: boolean) {
  const h = pl.hero, dx = f.pos.x - h.pos.x, dy = f.pos.y - h.pos.y, d = sqrt(dx * dx + dy * dy) || 1, pos = at(f.pos);
  emit(g, { t: 'hit', player: pl.id, id: enc(f), pos, ranged, crit });
  hurt(g, f, dmg, 'phys', pl, 'attack', F_ATTACK | (crit ? F_CRIT : 0));
  if (!isHero(f) && f.hp > 0 && f.mass! < 3) shove(g, f, dx / d, dy / d, crit ? 14 : 6, pl.id, 'attack');
  const poison = buffOf(h, 'strikeDot');
  if (poison) dotFoe(g, f, poison.strikeDot!, 3.5, poison.id, pl.id);
  if (main && !h.dead) weaponPowers(g, pl, f, pos, dmg, ranged);
}

/** Every power that triggers off a basic attack. */
function weaponPowers(g: GameState, pl: PlayerState, f: Foe, pos: Vec, dmg: number, ranged: boolean) {
  const h = pl.hero, arena = clashActive(g);
  for (const it of h.items) {
    if (!it) continue;
    const def = ITEM_BY_ID[it.defId];
    switch (def.proc) {
      case 'chain': case 'tempest': {
        const big = def.proc === 'tempest', every = big ? 3 : 4;
        if (++it.counter < every) break;
        it.counter = 0;
        const b = take(), n = foesIn(g, pl.team, arena, pos.x, pos.y, big ? 250 : 220, b), targets: Vec[] = [at(pos)], done: Foe[] = [f], bolt = big ? 60 + h.level * 4 + h.d.dmg * 0.3 : 42 + h.level * 3 + h.d.dmg * 0.12;
        let from = pos;
        for (let k = 0; k < (big ? 5 : 3); k++) { // hops from body to body
          let q: Foe | null = null, bd = big ? 190 : 170;
          for (let i = 0; i < n; i++) { const e = dist(b[i].pos, from); if (e < bd && b[i].hp > 0 && !done.includes(b[i])) { bd = e; q = b[i]; } }
          if (!q) break;
          done.push(q); from = at(q.pos); targets.push(from);
          hurt(g, q, bolt, 'magic', pl, def.id, F_NOPROC);
          if (big) stun(g, q, 0.25);
        }
        give();
        emit(g, { t: 'proc', pos: at(pos), itemId: def.id, targets });
        break;
      }
      case 'skybolt': {
        if (++it.counter < 4) break;
        it.counter = 0;
        const b = take(), n = foesIn(g, pl.team, arena, pos.x, pos.y, 95, b), bolt = 60 + h.level * 4 + h.d.sp * 1.1 + h.d.dmg * 0.25;
        emit(g, { t: 'proc', pos: at(pos), itemId: def.id });
        emit(g, { t: 'impact', pos: at(pos), r: 95, theme: { c1: '#c5a8ff', c2: '#7db8ff' }, kind: 'bolt', ab: def.id, player: pl.id });
        for (let i = 0; i < n; i++) { const e = dist(b[i].pos, pos) || 1; hurt(g, b[i], bolt, 'magic', pl, def.id, F_NOPROC, ((b[i].pos.x - pos.x) / e) * 400, ((b[i].pos.y - pos.y) / e) * 400); }
        give();
        break;
      }
      case 'cleave': case 'worldcleave': {
        const big = def.proc === 'worldcleave';
        if (h.d.cleaveArc! > 0 && !big) break; // the Colossus already swings through everyone
        const r = big ? 105 : 78, b = take(), n = foesIn(g, pl.team, arena, pos.x, pos.y, r, b), part = dmg * (big ? 0.6 : 0.35) * (ranged ? 0.7 : 1);
        for (let i = 0; i < n; i++) if (b[i] !== f) { const e = dist(b[i].pos, pos) || 1; hurt(g, b[i], part, 'phys', pl, def.id, F_ATTACK | F_NOPROC, ((b[i].pos.x - pos.x) / e) * 300, ((b[i].pos.y - pos.y) / e) * 300); }
        give();
        if (!big || ++it.counter < 4) break;
        it.counter = 0;
        makeZone(g, pl, def.id, 'burn', pos, 88, 3, { dps: 18 + h.level * 1.5 + h.d.dmg * 0.12 }, { c1: '#ff8a3a', c2: '#3a1a10' }, arena);
        emit(g, { t: 'proc', pos: at(pos), itemId: def.id });
        emit(g, { t: 'impact', pos: at(pos), r: 105, theme: { c1: '#ff8a3a', c2: '#ffd27a' }, kind: 'slam', ab: def.id, player: pl.id });
        break;
      }
    }
  }
}

/** damage aura / drain aura around a champion */
function auraTick(g: GameState, pl: PlayerState, b: Buff, dps: number, r: number, dt: number, leech: number) {
  const h = pl.hero, buf = take(), n = foesIn(g, pl.team, clashActive(g), h.pos.x, h.pos.y, r, buf);
  let got = 0;
  for (let i = 0; i < n; i++) got += hurt(g, buf[i], dps * dt, 'magic', pl, b.id, F_SILENT | F_SPELL);
  give();
  if (leech && got) healHero(g, h, got * leech);
}

function updateHero(g: GameState, pl: PlayerState, dt: number) {
  const h = pl.hero, inp = pl.input, t = g.t, arena = clashActive(g), fp = fountainPos(pl.team);
  if (h.dead) {
    inp.cast.fill(false); inp.useItem.fill(false); inp.stop = inp.recall = false;
    if (t >= h.respawnAt) respawn(g, pl);
    return;
  }
  if (!arena) addXp(g, h, C.XP_DRIP * dt);
  if (g.tick! % 15 === 0) computeDerived(h); // catches level or loadout changes made from outside
  if (h.acc! > 0 && t >= h.accAt!) { emit(g, { t: 'dmg', pos: at(h.pos), amount: h.acc!, kind: 'magic', target: 'hero', team: h.team, id: h.player, by: h.accBy, max: h.d.maxHp, tick: true }); h.acc = 0; }

  // --- buffs
  let stunned = false, feared = false, rooted = false, disarmed = false, haste = 0, changed = false;
  for (let i = h.buffs.length - 1; i >= 0; i--) {
    const b = h.buffs[i];
    if (!b) continue;
    if (t >= b.until) { h.buffs.splice(i, 1); changed = true; if (b.burst) dawnBurst(g, h, b); continue; }
    if (b.stun) stunned = true;
    if (b.fear) feared = true;
    if (b.root) rooted = true;
    if (b.disarm) disarmed = true;
    if (b.haste) haste += b.haste;
    if (b.hot) healHero(g, h, b.hot * dt);
    if (b.dot) { dmgHero(g, h, b.dot * dt, 'magic', b.id.slice(4), null, null, F_SILENT); if (h.dead) return; }
    if (b.auraDps) auraTick(g, pl, b, b.auraDps, b.auraR!, dt, 0);
    if (b.drainDps) auraTick(g, pl, b, b.drainDps, b.drainR!, dt, b.drainHeal ?? 0.4);
  }
  if (h.dead) return;
  if (changed) computeDerived(h);
  if (haste) for (let i = 0; i < 4; i++) if (h.cds[i] > t) h.cds[i] -= dt * haste;

  // --- regeneration, fountain, lasting item powers
  let chilled = false;
  if (!arena) for (const u of IDX[pl.team].revs) if (u.hp > 0 && dist(u.pos, h.pos) < 165) { chilled = true; break; }
  healHero(g, h, h.d.hpRegen * dt);
  h.mana = min(h.d.maxMana, h.mana + h.d.manaRegen * dt);
  if (!arena && dist(h.pos, fp) < C.FOUNTAIN_R) { healHero(g, h, h.d.maxHp * C.FOUNTAIN_REGEN * dt); h.mana = min(h.d.maxMana, h.mana + h.d.maxMana * C.FOUNTAIN_REGEN * dt); }
  for (const it of h.items) {
    if (!it) continue;
    const pr = ITEM_BY_ID[it.defId].proc;
    if (pr === 'kingsguard' && t >= it.readyAt) {
      if (!acquire(g, h, arena, 420)) continue; // the king does not rise for an empty road
      it.readyAt = t + 20;
      spawnSummon(g, pl, 'knight', { x: h.pos.x + sin(h.ang) * 40, y: h.pos.y + cos(h.ang) * 40 }, 420 + h.level * 30 + h.d.armor * 6, 26 + h.level * 3 + h.d.maxHp * 0.012, 30, 190, 9, { c1: '#e3b341', c2: '#6a7a9a' }, 'kingscrown', {});
      emit(g, { t: 'proc', pos: at(h.pos), itemId: it.defId });
    } else if (pr === 'winter' && (g.tick! + pl.id) % 6 === 0) { const b = take(), n = foesIn(g, pl.team, arena, h.pos.x, h.pos.y, 170, b); for (let i = 0; i < n; i++) slowFoe(g, b[i], 0.2, 0.4); give(); }
    else if (pr === 'stormstep' && it.counter > 0 && t >= it.readyAt) { it.counter--; it.readyAt = t + 14; }
  }

  // --- in the air: nothing else matters
  if (h.motion) { advanceMotion(g, pl); h.facing = sin(h.ang) >= 0 ? 1 : -1; return; }

  if (stunned || feared) {
    breakCast(g, pl); h.swing = null; h.channel = null; cancelRecall(g, h);
    inp.recall = false;
  }
  if (h.channel) {
    if (t >= h.channel.until) h.channel = null;
    else { h.speed = 0; inp.stop = inp.recall = false; return; }
  }

  // --- spell in progress
  if (h.cast) {
    if (!h.cast.fired && t >= h.cast.hitAt) fireCast(g, pl);
    if (h.dead) return;
    if (h.cast && h.cast.fired && t >= h.cast.end) h.cast = null;
    if (h.motion || h.channel) { h.speed = 0; return; }
  }
  if (h.echoes!.length) runEchoes(g, pl);

  // --- orders pressed this step
  if (inp.stop) { inp.stop = false; inp.moveTo = null; inp.attackTarget = -1; inp.attackMove = false; h.anchor = at(h.pos); cancelRecall(g, h); }
  if (!stunned && !feared) {
    for (let i = 0; i < 4; i++) if (inp.cast[i]) {
      const r = beginCast(g, pl, i);
      if (r !== 2) inp.cast[i] = false;
      if (r === 1) break;
    }
    for (let i = 0; i < 6; i++) if (inp.useItem[i]) { inp.useItem[i] = false; tryUseItem(g, pl, i); }
    if (h.motion || h.channel) { h.speed = 0; return; }
  }
  if (inp.recall) {
    inp.recall = false;
    if (!arena && !h.recallAt && !rooted) {
      if (t < h.recallReadyAt) deny(g, pl, `Recall is ready in ${Math.ceil(h.recallReadyAt - t)} s`);
      else { h.recallAt = t + C.RECALL_TIME; inp.moveTo = null; inp.attackTarget = -1; h.swing = null; emit(g, { t: 'recall', player: pl.id, phase: 'start', pos: at(h.pos) }); }
    }
  }

  // --- where to, and whom to strike
  const kb = inp.move.x * inp.move.x + inp.move.y * inp.move.y > 0.0004, melee = h.d.range <= 200;
  let dx = 0, dy = 0, foe: Foe | null = null, ordered = false;
  const go = (x: number, y: number, stop: number) => { const ex = x - h.pos.x, ey = y - h.pos.y, d = sqrt(ex * ex + ey * ey); if (d <= stop) return false; dx = ex / d; dy = ey / d; return true; };
  if (kb) { const l = sqrt(inp.move.x * inp.move.x + inp.move.y * inp.move.y); dx = inp.move.x / l; dy = inp.move.y / l; inp.moveTo = null; inp.attackMove = false; h.steered = true; h.anchor = null; }
  if (inp.attackTarget !== -1) {
    const f = foeById(g, pl.team, arena, inp.attackTarget);
    if (!f) { inp.attackTarget = -1; h.anchor = at(h.pos); }
    else { foe = f; ordered = true; h.steered = false; if (!kb && !inReach(h, f)) go(f.pos.x, f.pos.y, 1); h.anchor = null; }
  } else if (inp.moveTo) {
    h.steered = false;
    if (inp.attackMove) { foe = acquire(g, h, arena, h.d.range + (melee ? 150 : 30)); if (foe) { if (!inReach(h, foe)) go(foe.pos.x, foe.pos.y, 1); } else if (!go(inp.moveTo.x, inp.moveTo.y, 8)) { h.anchor = inp.moveTo; inp.moveTo = null; inp.attackMove = false; } }
    else if (!go(inp.moveTo.x, inp.moveTo.y, 8)) { h.anchor = inp.moveTo; inp.moveTo = null; }
  } else if (!kb && inp.autoAttack && !h.steered && !h.recallAt) { // idle: defend the spot, then walk back to it
    h.anchor ??= at(h.pos);
    if (melee) {
      foe = acquire(g, h, arena, h.d.range + 105);
      if (foe && !inReach(h, foe) && dist(foe.pos, h.anchor) > 190) foe = null;
      if (foe) { if (!inReach(h, foe)) go(foe.pos.x, foe.pos.y, 1); } else go(h.anchor.x, h.anchor.y, 26);
    }
  }
  h.attackTarget = ordered ? inp.attackTarget : -1;
  if (stunned || rooted) dx = dy = 0;
  if (feared) { // run home, or away from the nearest enemy
    const from = arena ? nearestHero(g, (1 - pl.team) as TeamId, h.pos) : null, ex = from ? h.pos.x - from.pos.x : fp.x - h.pos.x, ey = from ? h.pos.y - from.pos.y : fp.y - h.pos.y, l = sqrt(ex * ex + ey * ey) || 1;
    dx = ex / l; dy = ey / l; foe = null; inp.moveTo = null; inp.attackTarget = -1;
  }
  if (h.recallAt) {
    if (dx || dy || h.cast || stunned || feared) cancelRecall(g, h);
    else if (t >= h.recallAt) { h.recallAt = 0; h.recallReadyAt = t + C.RECALL_CD; place(g, h, { x: fp.x + (pl.team === 0 ? 34 : -34), y: fp.y - 30 }); h.ang = PI; emit(g, { t: 'recall', player: pl.id, phase: 'done', pos: at(h.pos) }); return; }
    else { h.speed = 0; return; }
  }

  // --- basic attack
  if (h.swing) {
    if (h.swing.hitAt <= t && !h.swing.hit) { h.swing.hit = true; releaseSwing(g, pl); if (h.dead) return; }
    if (h.swing && t >= h.swing.end) h.swing = null;
  }
  const busy = !!h.cast && t < h.cast.end, winding = !!h.swing && t < h.swing.hitAt;
  if (!stunned && !feared && !disarmed && !busy && !winding && t >= h.attackReadyAt && (inp.autoAttack || ordered)) {
    let f = foe && inReach(h, foe) ? foe : null;
    if (!f && !(ordered && !kb)) {
      const bl = buffOf(h, 'blinkStrike');
      f = acquire(g, h, arena, bl ? max(h.d.range, bl.blinkR ?? 0) : h.d.range);
    } else if (!f && foe && buffOf(h, 'blinkStrike') && dist(foe.pos, h.pos) < 290) f = foe;
    // running out of a marked area beats one more swing
    if (f && (dx || dy) && !arena) for (const tg of g.telegraphs) if (tg.lane === pl.team && inTelegraph(tg, h.pos, 10)) { f = null; break; }
    if (f) startSwing(g, pl, f, chilled);
  }

  // --- legs
  const now = h.swing && t < h.swing.hitAt, casting = h.cast && !h.cast.fired, ab = casting ? known(h, h.cast!.ab) : null;
  if (dx || dy) {
    const v = h.d.ms * (chilled ? 0.75 : 1) * (now ? C.SWING_MS : 1) * (ab && ab.kind !== 'buffSelf' ? C.CAST_MS : 1), x0 = h.pos.x, y0 = h.pos.y;
    let stepLen = v * dt;
    if (!kb && !feared && !foe && inp.moveTo) stepLen = min(stepLen, dist(inp.moveTo, h.pos));
    h.pos = clampHero(pl.team, { x: x0 + dx * stepLen, y: y0 + dy * stepLen }, arena);
    if (!arena) for (const tw of g.towers) if (tw.lane === pl.team && !tw.arena) { const ex = h.pos.x - tw.pos.x, ey = h.pos.y - tw.pos.y, d = sqrt(ex * ex + ey * ey), m = tw.r + h.r * 0.7; if (d < m) { h.pos.x += (ex / (d || 1)) * (m - d) + (d < 1 ? m : 0); h.pos.y += (ey / (d || 1)) * (m - d); } }
    h.speed = v;
  } else h.speed = 0;
  // --- eyes: the target while striking or casting, else the road
  let want = h.ang, rate = 13;
  if (casting && AIMED.has(ab!.kind)) { want = atan2(h.cast!.aim.x - h.pos.x, h.cast!.aim.y - h.pos.y); rate = 22; }
  else if (h.swing) { const f = foeById(g, pl.team, arena, h.swing.target); if (f) { want = atan2(f.pos.x - h.pos.x, f.pos.y - h.pos.y); rate = 20; } }
  else if (dx || dy) want = atan2(dx, dy);
  else if (foe) want = atan2(foe.pos.x - h.pos.x, foe.pos.y - h.pos.y);
  h.ang = turn(h.ang, want, rate * dt);
  h.facing = sin(h.ang) >= 0 ? 1 : -1;
}

// ------------------------------------------------------------------ monsters

let TX = 0, TY = 0, TR = 0; // where the body being looked at stands (scratch)
/** Find what an encoded target id points at. Fills TX, TY, TR. */
function locate(g: GameState, u: UnitState, id: number): boolean {
  if (id <= -2) { const h = playerById(g, -id - 2).hero; if (h.dead) return false; TX = h.pos.x; TY = h.pos.y; TR = h.r; return true; }
  if (id <= 0) return false;
  for (const s of g.summons) if (s.id === id) { if (s.hp <= 0 || s.arena) return false; TX = s.pos.x; TY = s.pos.y; TR = s.r ?? 14; return true; }
  for (const w of g.towers) if (w.id === id) { if (w.hp <= 0) return false; TX = w.pos.x; TY = w.pos.y; TR = w.r; return true; }
  const v = unitById(u.lane, id);
  if (!v) return false;
  TX = v.pos.x; TY = v.pos.y; TR = v.r;
  return true;
}
const unitReach = (u: UnitState, def: UnitSpec, r: number) => (def.range >= 100 ? def.range : u.r + r + def.range);

/** What should this monster be fighting right now? */
function chooseTarget(g: GameState, u: UnitState, def: UnitSpec): number {
  const t = g.t, lane = u.lane, x = u.pos.x, y = u.pos.y, special = def.special;
  if (t < u.confuseUntil) { // pollen: everyone looks like the enemy
    const b = take(), n = near(lane, x, y, 200, b);
    let best = 0, bd = Infinity;
    for (let i = 0; i < n; i++) { const v = b[i] as UnitState; if (v === u || v.wild) continue; const d = dist(v.pos, u.pos); if (d < bd) { bd = d; best = v.id; } }
    give();
    if (best) return best;
  }
  let block = 0, bd = Infinity;
  for (const s of g.summons) {
    if (s.owner !== lane || s.hp <= 0 || s.arena) continue;
    const d = dist(s.pos, u.pos);
    if (s.kind === 'decoy') { if (d < 210 && special !== 'boss') return s.id; continue; } // cannot resist striking at the lie
    if (s.kind === 'owl' && def.range < 100 && !u.fly) continue; // owls keep out of reach of swords
    if (d <= unitReach(u, def, s.r ?? 14) + 6 && d < bd) { bd = d; block = s.id; }
  }
  if (special === 'siege') return towerAhead(g, u, def) || block;
  const h = nearestHero(g, lane, u.pos);
  if (h) {
    const d = dist(h.pos, u.pos), reach = unitReach(u, def, h.r);
    const pull = def.range >= 100 ? def.range : special === 'boss' || special === 'wyvern' ? reach : u.state === 'castle' ? reach + 26 + 90 * ((C.PRESENCE[HERO_BY_ID[h.defId].role] ?? 1) - 1) : C.UNIT_AGGRO_R * (C.PRESENCE[HERO_BY_ID[h.defId].role] ?? 1) + u.r;
    if (d <= pull && (d <= reach + 6 || t >= u.leashUntil!) && (!block || d < bd)) return -(h.player + 2);
  }
  return block || towerAhead(g, u, def);
}
function towerAhead(g: GameState, u: UnitState, def: UnitSpec): number {
  let best = 0, bd = Infinity;
  for (const w of g.towers) {
    if (w.lane !== u.lane || w.hp <= 0 || w.arena) continue;
    const d = dist(w.pos, u.pos);
    if (d <= u.r + w.r + max(16, min(def.range, 120)) + 6 && w.pos.y > u.pos.y - 40 && d < bd) { bd = d; best = w.id; }
  }
  return best;
}

function interrupt(g: GameState, u: UnitState, def: UnitSpec) {
  if (u.act && !u.act.done) {
    if ((def.ccRes ?? 0) >= 0.6) return; // Avatar and Korghul do not stop for anyone
    u.act = null; cancelTelegraphs(g, u.id); u.specialReadyAt = g.t + 2.5;
  }
  if (u.hitAt && !u.struck) u.swingAt = u.hitAt = 0;
}

function begin(g: GameState, u: UnitState, kind: string, wind: number, after: number, cd: number) {
  u.act = { kind, t0: g.t, hitAt: g.t + wind, end: g.t + wind + after };
  u.specialReadyAt = g.t + cd;
  u.swingAt = u.hitAt = 0;
  emit(g, { t: 'uact', id: u.id, kind, hitIn: wind, end: wind + after });
}
/** Each kind's signature move, if this is the moment for it. */
function trySpecial(g: GameState, u: UnitState, def: UnitSpec): boolean {
  const t = g.t, lane = u.lane;
  switch (u.defId) {
    case 'ogre': { // overhead smash: a circle where you stand
      const h = nearestHero(g, lane, u.pos);
      if (!h || h.motion) return false;
      const d = dist(h.pos, u.pos);
      if (d > u.r + h.r + 58) return false;
      const k = min(1, 74 / (d || 1)), pos = { x: u.pos.x + (h.pos.x - u.pos.x) * k, y: u.pos.y + (h.pos.y - u.pos.y) * k };
      u.ang = atan2(pos.x - u.pos.x, pos.y - u.pos.y);
      begin(g, u, 'smash', 0.95, 0.45, 6.5 + g.rng() * 2);
      pushTelegraph(g, 'circle', pos, u.ang, 66, 0, 0.95, lane, 'ogre:smash', u.id);
      return true;
    }
    case 'wyvern': { // acid where you are standing
      const h = nearestHero(g, lane, u.pos);
      if (!h || dist(h.pos, u.pos) > 340) return false;
      u.ang = atan2(h.pos.x - u.pos.x, h.pos.y - u.pos.y);
      begin(g, u, 'spit', 1.0, 0.25, 4.2 + g.rng());
      pushTelegraph(g, 'circle', h.pos, u.ang, 82, 0, 1.0, lane, 'wyvern:spit', u.id);
      return true;
    }
    case 'siege': { // ram whatever blocks the road
      let tx = 0, ty = 0, ok = false;
      const look = (p: Vec, r: number) => { const dy = p.y - u.pos.y, dx = p.x - u.pos.x; if (!ok && dy > -10 && dy < 230 && abs(dx) < 70 + r) { ok = true; tx = p.x; ty = p.y; } };
      for (const w of g.towers) if (w.lane === lane && !w.arena) look(w.pos, w.r);
      for (const s of g.summons) if (s.owner === lane && !s.arena && s.kind !== 'owl') look(s.pos, 10);
      for (const p of g.teams[lane].players) if (!p.hero.dead) look(p.hero.pos, 0);
      if (!ok || u.state === 'castle') return false;
      const a = clamp(atan2(tx - u.pos.x, ty - u.pos.y), -0.7, 0.7);
      u.ang = a;
      begin(g, u, 'ram', 1.0, 0.5, 10);
      u.act!.dx = sin(a); u.act!.dy = cos(a); u.act!.v = 400;
      pushTelegraph(g, 'line', u.pos, a, 250, 42, 1.0, lane, 'siege:ram', u.id);
      return true;
    }
    case 'avatar': {
      if (!u.roared && u.hp < u.maxHp * 0.5) { u.roared = true; begin(g, u, 'roar', 1.2, 0.5, 5); pushTelegraph(g, 'circle', u.pos, 0, 400, 0, 1.2, lane, 'avatar:roar', u.id); return true; }
      if (!threatNear(g, u, 150)) return false;
      begin(g, u, 'slam', 1.5, 0.6, 7.5);
      pushTelegraph(g, 'circle', u.pos, 0, 170, 0, 1.5, lane, 'avatar:slam', u.id);
      return true;
    }
    case 'titan': {
      if (!u.roared && u.hp < u.maxHp * 0.5) { u.roared = true; begin(g, u, 'roar', 1.3, 0.5, 4); pushTelegraph(g, 'circle', u.pos, 0, C.BOSS_ROAR_R, 0, 1.3, lane, 'titan:roar', u.id); return true; }
      const h = nearestHero(g, lane, u.pos), d = h ? dist(h.pos, u.pos) : Infinity;
      if (threatNear(g, u, C.BOSS_SLAM_R - 25)) { begin(g, u, 'slam', 1.5, 0.6, C.BOSS_SLAM_CD); pushTelegraph(g, 'circle', u.pos, 0, C.BOSS_SLAM_R, 0, 1.5, lane, 'titan:slam', u.id); return true; }
      if (h && t >= u.rushAt! && d < 400) { // charge: bait it sideways and it wastes its road
        const a = atan2(h.pos.x - u.pos.x, h.pos.y - u.pos.y);
        u.rushAt = t + C.BOSS_CHARGE_CD; u.ang = a;
        begin(g, u, 'charge', 1.15, 0.6, 3.5);
        u.act!.dx = sin(a); u.act!.dy = cos(a); u.act!.v = (C.BOSS_CHARGE_LEN - 60) / 0.5;
        pushTelegraph(g, 'line', u.pos, a, C.BOSS_CHARGE_LEN, C.BOSS_CHARGE_W, 1.15, lane, 'titan:charge', u.id);
        return true;
      }
      return false;
    }
    case 'priest': { if (!wounded(g, u)) return false; begin(g, u, 'heal', 0.55, 0.3, 2.0); return true; }
    case 'necro': { if (!u.corpses!.length || u.raisedCount >= 10) return false; begin(g, u, 'raise', 0.8, 0.35, 3.2); return true; }
    case 'banner': {
      const b = take(), n = near(lane, u.pos.x, u.pos.y, 190, b);
      give();
      if (n < 4 || !(u.engaged || threatNear(g, u, 420))) return false;
      begin(g, u, 'rally', 0.6, 0.4, 8);
      return true;
    }
  }
  return false;
}
function threatNear(g: GameState, u: UnitState, r: number): boolean {
  for (const p of g.teams[u.lane].players) if (!p.hero.dead && dist(p.hero.pos, u.pos) < r) return true;
  for (const s of g.summons) if (s.owner === u.lane && !s.arena && s.hp > 0 && dist(s.pos, u.pos) < r) return true;
  for (const w of g.towers) if (w.lane === u.lane && !w.arena && dist(w.pos, u.pos) < r) return true;
  return false;
}
function wounded(g: GameState, u: UnitState): UnitState | null {
  const b = take(), n = near(u.lane, u.pos.x, u.pos.y, 240, b);
  let best: UnitState | null = null, worst = 0.94;
  for (let i = 0; i < n; i++) { const v = b[i] as UnitState; if (v === u || v.owner !== u.owner || v.wild) continue; const k = v.hp / v.maxHp; if (k < worst) { worst = k; best = v; } }
  give();
  return best;
}
/** A signature move without a marked area takes effect. */
function finishAct(g: GameState, u: UnitState) {
  const a = u.act!, t = g.t, theme = UNIT_BY_ID[u.defId].pal;
  a.done = true;
  if (a.kind === 'heal') {
    const v = wounded(g, u);
    if (v) { v.hp = min(v.maxHp, v.hp + 45 + v.maxHp * 0.05); emit(g, { t: 'impact', pos: at(v.pos), r: 20, theme: { c1: theme.c, c2: theme.a }, kind: 'heal', ab: 'priest', to: at(u.pos) }); }
  } else if (a.kind === 'raise') {
    for (const c of u.corpses!.splice(0, 3)) {
      if (u.raisedCount >= 10) break;
      u.raisedCount++;
      const s = spawnUnit(g, 'skeleton', u.lane, u.owner, c.x, c.y);
      s.raised = true; s.player = u.player; s.pow = u.pow; s.maxHp = s.hp = round(s.maxHp * 0.8 * (u.maxHp / UNIT_BY_ID.necro.hp)); s.engaged = true; s.ccUntil = t + 0.5;
      emit(g, { t: 'impact', pos: at(c), r: 26, theme: { c1: theme.c, c2: theme.b }, kind: 'raise', ab: 'necro', to: at(u.pos) });
    }
  } else if (a.kind === 'rally') {
    const b = take(), n = near(u.lane, u.pos.x, u.pos.y, 200, b);
    for (let i = 0; i < n; i++) { const v = b[i] as UnitState; if (v.owner === u.owner && !v.wild) v.rallyUntil = t + 3.5; }
    give();
    emit(g, { t: 'impact', pos: at(u.pos), r: 200, theme: { c1: '#8fd8ff', c2: theme.c }, kind: 'rally', ab: 'banner' });
  }
}

/** The blow of an ordinary attack lands. */
function strikeFrom(g: GameState, u: UnitState, def: UnitSpec) {
  const t = g.t, id = u.swT!, ranged = def.range >= 100;
  if (t < u.missUntil) return; // swinging blind
  let dmg = def.dmg * (1 + u.dmgBuffPct) * u.pow!;
  if (id === -1) {
    const T = g.teams[u.lane], attacker = u.player !== undefined ? playerById(g, u.player) : null;
    dmg *= (C.CASTLE_DMG_BASE + C.TWILIGHT_CASTLE_DMG * g.twilightLevel) * min(1, C.WARD_START + (1 - C.WARD_START) * (t / C.WARD_FADE)); // old wards blunt an early rush
    if (def.special === 'siege') dmg *= 3.5;
    dmgCastle(g, T, dmg, attacker);
    if (def.special === 'cutpurse' && !u.levy && attacker) { const v = T.players[floor(g.rng() * T.players.length)], s = min(2, v.gold); v.gold -= s; attacker.gold += s; }
    return;
  }
  if (!locate(g, u, id)) return;
  const d = sqrt((TX - u.pos.x) ** 2 + (TY - u.pos.y) ** 2);
  if (d > unitReach(u, def, TR) + (ranged ? 60 : 24)) return; // stepped out of the way
  u.chase = 0;
  if (id <= -2) {
    const h = playerById(g, -id - 2).hero;
    dmgHero(g, h, dmg * (C.UNIT_HERO_DMG0 + (C.UNIT_HERO_DMG - C.UNIT_HERO_DMG0) * min(1, t / C.UNIT_HERO_RAMP)), 'phys', def.id, u);
    if (ranged) emit(g, { t: 'impact', pos: at(h.pos), r: 20, theme: { c1: def.pal.c, c2: def.pal.a }, kind: def.id === 'harpy' ? 'claw' : 'smite', to: at(u.pos), ab: def.id });
    return;
  }
  for (const s of g.summons) if (s.id === id) { dmgSummon(g, s, dmg, def.id); return; }
  for (const w of g.towers) if (w.id === id) { dmgTower(g, w, dmg * (def.special === 'siege' ? 2 : 1)); return; }
  const v = unitById(u.lane, id);
  if (v) dmgUnit(g, v, dmg * (u.confuseMul ?? 1) + v.maxHp * 0.02, 'phys', u.lane, 'pollendaze', u.kby ?? -1, F_SURE);
}

/** auras that change slowly: refreshed a few times a second */
function readAuras(g: GameState, u: UnitState, def: UnitSpec, L: LaneIndex) {
  let dmg = 0, spd = 0;
  if (def.special === 'pack') { let k = 0; for (const w of L.wolves) if (w !== u && w.hp > 0 && dist(w.pos, u.pos) < 130) k++; dmg += min(15, k * 3) / def.dmg; }
  for (const b of L.banners) if (b !== u && b.hp > 0 && b.owner === u.owner && dist(b.pos, u.pos) < 185) { dmg += 0.2; spd += 0.15; break; }
  if (g.t < u.rallyUntil!) { dmg += 0.2; spd += 0.3; }
  u.dmgBuffPct = dmg; u.spdBuffPct = spd;
}

function boundX(u: UnitState, x: number): number { const l = laneOf(u.lane); return clamp(x, l.x0 + u.r * 0.8, l.x1 - u.r * 0.8); }

/** ride out a shove; bodies thrown into the lane's edge are stunned and hurt */
function slide(g: GameState, u: UnitState, dt: number) {
  const x = u.pos.x + u.kx * dt, bx = boundX(u, x);
  if (bx !== x && abs(u.kx) > 260) {
    const pl = u.kby! >= 0 ? playerById(g, u.kby!) : null;
    u.kx *= -0.3;
    if (pl) { u.ccUntil = max(u.ccUntil, g.t + 0.7 * ccLeft(u)); emit(g, { t: 'impact', pos: { x: bx, y: u.pos.y }, r: 24, theme: { c1: '#d8c8a8', c2: '#6a5a4a' }, kind: 'wallslam', player: pl.id }); dmgUnit(g, u, 30 + pl.hero.level * 5, 'magic', u.lane, u.shoveBy || 'wall', pl.id, F_NOPROC); }
  }
  u.pos.x = bx;
  u.pos.y = clamp(u.pos.y + u.ky * dt, C.SPAWN_Y - 30, C.CASTLE_Y - C.WALL_GAP - u.r + 4);
  const k = exp(-C.KNOCK_DECAY * dt);
  u.kx *= k; u.ky *= k;
}

function updateUnit(g: GameState, u: UnitState, L: LaneIndex, dt: number) {
  const t = g.t, def = UNIT_BY_ID[u.defId];
  u.bob += dt * 6;
  if (u.dots.length) { // burning, bleeding, rotting
    let dps = 0;
    for (let i = u.dots.length - 1; i >= 0; i--) if (t >= u.dots[i].until) u.dots.splice(i, 1); else dps += u.dots[i].dps;
    if (dps > 0) { const d = u.dots[0]; dmgUnit(g, u, dps * dt, 'magic', u.lane, d.by ?? 'dot', d.player ?? -1, F_SILENT); if (u.hp <= 0) return; }
  }
  if (u.acc! > 0 && t >= u.accAt!) flushTicks(g, u);
  const kv = abs(u.kx) + abs(u.ky);
  if (kv > 5) { slide(g, u, dt); if (u.hp <= 0) return; } else if (kv > 0) u.kx = u.ky = 0;
  if (t < u.airborneUntil || t < u.ccUntil || kv > 200) { interrupt(g, u, def); if (!u.act) { u.speed = 0; return; } }
  if (u.wild) { wander(g, u, def, dt); return; }

  const slow = t < u.slowUntil ? 1 - u.slowPct : 1, own = def.speed * (1 + u.spdBuffPct) * slow;
  if (t < u.fearUntil) { interrupt(g, u, def); if (!u.act) { u.pos.y = max(C.SPAWN_Y - 20, u.pos.y - own * 1.15 * dt); u.ang = turn(u.ang, PI, 14 * dt); u.speed = own; if (u.state === 'castle') u.state = 'march'; return; } }

  if (u.act) { // a signature move in progress
    const a = u.act;
    if (t >= a.end) u.act = null;
    else {
      u.speed = 0;
      if (t >= a.hitAt) {
        if (!a.done) finishAct(g, u);
        if (a.v && t < a.hitAt + 0.5) { u.pos.x = boundX(u, u.pos.x + a.dx! * a.v * dt); u.pos.y = min(u.pos.y + a.dy! * a.v * dt, C.CASTLE_Y - C.WALL_GAP - u.r); u.speed = a.v; }
      }
      return;
    }
  }

  if (((g.tick! + u.id) & 7) === 0) readAuras(g, u, def, L);
  if (((g.tick! + u.id) & 3) === 0 || (u.tgt! !== 0 && u.tgt! !== -1 && !locate(g, u, u.tgt!))) u.tgt = chooseTarget(g, u, def);

  const harass = def.special === 'harass';
  if (u.hitAt) { // swing in progress
    if (!u.struck && t >= u.hitAt) { u.struck = true; strikeFrom(g, u, def); if (u.hp <= 0 || g.over) return; }
    if (t >= u.hitAt + 0.22) u.swingAt = u.hitAt = 0;
    else if (!harass && t < u.hitAt + 0.1) { if (u.swT !== -1 && locate(g, u, u.swT!)) u.ang = turn(u.ang, atan2(TX - u.pos.x, TY - u.pos.y), 10 * dt); u.speed = 0; return; }
  }
  const armed = t >= u.disarmUntil;
  if (armed && t >= u.specialReadyAt && u.pos.y > C.SPAWN_Y + 30 && trySpecial(g, u, def)) { u.speed = 0; return; }

  const id = u.tgt!;
  if (id !== 0 && id !== -1 && locate(g, u, id)) {
    const dx = TX - u.pos.x, dy = TY - u.pos.y, d = sqrt(dx * dx + dy * dy) || 1, reach = unitReach(u, def, TR);
    if (d <= reach) {
      u.engaged = true;
      if (armed && t >= u.attackReadyAt) swingAt(g, u, def, id);
      if (!harass && def.special !== 'boss') { u.ang = turn(u.ang, atan2(dx, dy), 9 * dt); u.speed = 0; return; }
    } else if (!harass && def.special !== 'wyvern' && def.special !== 'boss' && def.range < 100) { // give chase, for a while
      u.engaged = true;
      if (id <= -2 && (u.chase! += dt) > C.UNIT_CHASE_TIME) { u.chase = 0; u.leashUntil = t + C.UNIT_LEASH_TIME; u.tgt = 0; }
      else { step2(g, u, dx / d, dy / d, own, dt); return; }
    }
  }

  // --- on the march
  const wall = C.CASTLE_Y - C.WALL_GAP - u.r - (def.range >= 100 ? 110 : 0), cx = laneCenterX(u.lane), off = u.pos.x - cx;
  if (u.pos.y >= wall - 12) {
    if (def.special === 'boss') { bossBreaches(g, u); return; }
    u.state = 'castle';
    if (!u.leaked) { u.leaked = true; g.teams[u.lane].players[0].stats.leaks++; }
    if (armed && t >= u.attackReadyAt) swingAt(g, u, def, -1);
    u.ang = turn(u.ang, 0, 9 * dt); u.speed = 0;
    if (u.pos.y < wall - 2) u.pos.y += min(own * dt, wall - u.pos.y);
    return;
  }
  if (u.state === 'castle' && u.pos.y < wall - 40) u.state = 'march';
  let vx = 0;
  if (u.pos.y > C.CASTLE_Y - 300 && abs(off) > 150) vx = off > 0 ? -0.45 : 0.45; // funnel toward the gate
  else if (u.pos.y > wall - 70 && !u.fly) vx = (u.id & 1 ? 1 : -1) * 0.7; // no room at the wall: look for a gap
  step2(g, u, vx, 1, u.engaged ? own : u.pace! * (1 + u.spdBuffPct) * slow, dt);
}
function swingAt(g: GameState, u: UnitState, def: UnitSpec, target: number) {
  const wind = def.wind ?? 0.32;
  u.swingAt = g.t; u.hitAt = g.t + wind; u.struck = false; u.swT = target;
  u.attackReadyAt = g.t + (def.atk ?? C.UNIT_ATK_PERIOD) * (0.94 + g.rng() * 0.12);
  emit(g, { t: 'uswing', id: u.id, hitIn: wind });
}
/** one stride along (dx, dy), steering around towers */
function step2(g: GameState, u: UnitState, dx: number, dy: number, v: number, dt: number) {
  if (!u.fly) for (const w of g.towers) {
    if (w.lane !== u.lane || w.arena) continue;
    const ex = u.pos.x - w.pos.x, ey = u.pos.y - w.pos.y, m = w.r + u.r + 10, d2 = ex * ex + ey * ey;
    if (d2 < m * m && d2 > 0.01) { const d = sqrt(d2), k = (m - d) / m; dx += (ex / d + (abs(ex) < 6 ? (u.id & 1 ? 1 : -1) : 0)) * (0.8 + k * 2); dy += (ey / d) * k; }
  }
  const l = sqrt(dx * dx + dy * dy) || 1;
  u.pos.x = boundX(u, u.pos.x + (dx / l) * v * dt);
  u.pos.y = min(u.pos.y + (dy / l) * v * dt, C.CASTLE_Y - C.WALL_GAP - u.r + 2);
  u.ang = turn(u.ang, atan2(dx, dy), 8 * dt);
  u.speed = v;
}

/** neutral creeps wander; the Gilded Grub waddles for its life */
function wander(g: GameState, u: UnitState, def: UnitSpec, dt: number) {
  const t = g.t, l = laneOf(u.lane);
  if (u.despawnAt !== undefined && t >= u.despawnAt) { u.hp = 0; return; }
  const v = def.speed * (t < u.slowUntil ? 1 - u.slowPct : 1);
  if (u.defId === 'grub') {
    u.pos.x += u.wanderDir!.x * v * dt; u.pos.y += sin(t * 1.7 + u.bob * 0.05) * 9 * dt;
    if (u.pos.x < l.x0 - 4 || u.pos.x > l.x1 + 4) { u.hp = 0; return; }
    u.ang = turn(u.ang, u.wanderDir!.x > 0 ? PI / 2 : -PI / 2, 5 * dt); u.speed = v;
    return;
  }
  if (u.wanderAt === undefined || t >= u.wanderAt) { u.wanderAt = t + 1.4 + g.rng() * 1.6; const a = g.rng() * TAU; u.wanderDir = { x: cos(a), y: sin(a) * 0.6 }; }
  const w = u.wanderDir!;
  u.pos.x = clamp(u.pos.x + w.x * v * dt, l.x0 + 20, l.x1 - 20);
  u.pos.y = clamp(u.pos.y + w.y * v * dt, C.SPAWN_Y + 160, C.CASTLE_Y - 180);
  u.ang = turn(u.ang, atan2(w.x, w.y), 7 * dt); u.speed = v * sqrt(w.x * w.x + w.y * w.y);
}

// -------------------------------------------------------------------- bodies

const SOFT = 0.34; // share of an overlap resolved each step
function pushApart(a: UnitState, b: UnitState) {
  if (a.fly !== b.fly) return;
  let dx = b.pos.x - a.pos.x, dy = b.pos.y - a.pos.y;
  const m = (a.r + b.r) * 0.94, d2 = dx * dx + dy * dy;
  if (d2 >= m * m) return;
  let d = sqrt(d2);
  if (d < 0.5) { dx = (a.id & 1 ? 1 : -1); dy = 0.3; d = 1; }
  // a fighter braces itself; those behind flow around
  const ma = a.mass! * (a.hitAt || a.act || a.state === 'castle' ? 3 : 1), mb = b.mass! * (b.hitAt || b.act || b.state === 'castle' ? 3 : 1), o = ((m - d) * SOFT) / (d * (ma + mb));
  a.pos.x -= dx * o * mb; a.pos.y -= dy * o * mb;
  b.pos.x += dx * o * ma; b.pos.y += dy * o * ma;
}
/** Soft separation: hordes spread and jostle instead of stacking up. */
function separate(g: GameState) {
  for (const lane of [0, 1] as TeamId[]) {
    const L = IDX[lane];
    if (L.n > 1) {
      for (let cy = 0; cy < GY; cy++) for (let cx = 0; cx < GX; cx++) {
        const c = cy * GX + cx;
        for (let i = L.head[c]; i >= 0; i = L.next[i]) {
          const a = L.list[i];
          if (a.hp <= 0) continue;
          for (let j = L.next[i]; j >= 0; j = L.next[j]) if (L.list[j].hp > 0) pushApart(a, L.list[j]);
          if (cx + 1 < GX) for (let j = L.head[c + 1]; j >= 0; j = L.next[j]) if (L.list[j].hp > 0) pushApart(a, L.list[j]);
          if (cy + 1 < GY) for (let q = max(0, cx - 1); q <= min(GX - 1, cx + 1); q++) for (let j = L.head[c - cx + GX + q]; j >= 0; j = L.next[j]) if (L.list[j].hp > 0) pushApart(a, L.list[j]);
        }
      }
      for (let i = 0; i < L.n; i++) { const u = L.list[i]; u.pos.x = boundX(u, u.pos.x); const y = C.CASTLE_Y - C.WALL_GAP - u.r + 4; if (u.pos.y > y) u.pos.y = y; }
    }
    // champions shoulder through small fry and are shouldered aside by big ones
    for (const p of g.teams[lane].players) {
      const h = p.hero;
      if (h.dead || h.motion) continue;
      const mh = 5 * h.d.scale * h.d.scale, b = take(), n = near(lane, h.pos.x, h.pos.y, h.r + 34, b);
      for (let i = 0; i < n; i++) {
        const u = b[i] as UnitState;
        if (u.fly || u.wild) continue;
        const dx = u.pos.x - h.pos.x, dy = u.pos.y - h.pos.y, m = (h.r + u.r) * 0.92, d = sqrt(dx * dx + dy * dy) || 1;
        if (d >= m) continue;
        const mu = u.mass!, o = ((m - d) * 0.5) / (d * (mh + mu));
        u.pos.x = boundX(u, u.pos.x + dx * o * mh); u.pos.y += dy * o * mh;
        h.pos.x -= dx * o * mu; h.pos.y -= dy * o * mu;
      }
      give();
      h.pos = clampToLane(lane, h.pos);
      for (const q of g.teams[lane].players) if (q.id > p.id && !q.hero.dead && !q.hero.motion) { const o = q.hero, dx = o.pos.x - h.pos.x, dy = o.pos.y - h.pos.y, m = (h.r + o.r) * 0.9, d = sqrt(dx * dx + dy * dy) || 1; if (d < m) { const k = ((m - d) * 0.25) / d; o.pos.x += dx * k; o.pos.y += dy * k; h.pos.x -= dx * k; h.pos.y -= dy * k; } }
    }
  }
}

// ------------------------------------------------------------------- summons

const SUMMON_R: Record<string, number> = { owl: 12, knight: 17, snapper: 24, decoy: 16 };
function spawnSummon(g: GameState, pl: PlayerState, kind: SummonState['kind'], pos: Vec, hp: number, dmg: number, range: number, speed: number, dur: number, theme: AbilityTheme, ab: string, p: Record<string, number>): SummonState {
  const arena = clashActive(g);
  const s: SummonState = {
    id: g.nextId++, kind, owner: pl.team, pos: clampHero(pl.team, pos, arena), hp, maxHp: hp, dmg, range, speed, until: g.t + dur, attackReadyAt: g.t + 0.5, theme, player: pl.id,
    ang: PI, r: SUMMON_R[kind] ?? 14, mv: 0, swingAt: 0, hitAt: 0, swT: 0, born: g.t, ab, p, arena,
  };
  g.summons.push(s);
  return s;
}
function updateSummons(g: GameState, dt: number) {
  const t = g.t, arena = clashActive(g);
  for (const s of g.summons) {
    if (!!s.arena !== arena || s.hp <= 0 || t >= s.until || s.kind === 'decoy') continue;
    const pl = playerById(g, s.player!);
    if (s.hitAt) {
      if (t < s.hitAt) { s.mv = 0; continue; }
      const f = foeById(g, s.owner, arena, s.swT!);
      s.hitAt = 0; s.swingAt = 0;
      if (f && dist(f.pos, s.pos) <= s.range + f.r + s.r! + 40) {
        if (s.kind === 'snapper') { // the jaws take in the neighbours too
          const b = take(), n = foesIn(g, s.owner, arena, f.pos.x, f.pos.y, s.p?.biteR ?? 50, b);
          let got = 0;
          for (let i = 0; i < n; i++) got += hurt(g, b[i], s.dmg * (b[i] === f ? 1 : 0.6), 'phys', pl, s.ab!, F_SURE, 0, -260);
          give();
          if (s.p?.feed) healHero(g, pl.hero, got * s.p.feed);
          emit(g, { t: 'impact', pos: at(f.pos), r: s.p?.biteR ?? 50, theme: s.theme, kind: 'chomp', ab: s.ab, player: pl.id, to: at(s.pos) });
        } else hurt(g, f, s.dmg, 'phys', pl, s.ab!, F_SURE);
      }
      continue;
    }
    // nearest foe, with owls preferring what the other owl is not raking
    const b = take(), n = allFoes(g, s.owner, arena, b);
    let tgt: Foe | null = null, bd = Infinity;
    for (let i = 0; i < n; i++) { const f = b[i]; let d = dist(f.pos, s.pos); if (s.kind === 'owl') { d += (f.pos.y - 600) * (arena ? 0 : -0.15); for (const o of g.summons) if (o !== s && o.kind === 'owl' && o.swT === enc(f)) d += 120; } if (!isHero(f) && f.wild) d += 300; if (d < bd) { bd = d; tgt = f; } }
    give();
    if (!tgt) { s.mv = 0; continue; }
    const dx = tgt.pos.x - s.pos.x, dy = tgt.pos.y - s.pos.y, d = sqrt(dx * dx + dy * dy) || 1, reach = s.kind === 'snapper' ? s.range : s.range + tgt.r + s.r!;
    s.ang = turn(s.ang!, atan2(dx, dy), 10 * dt);
    if (d > reach) {
      s.mv = 0;
      if (s.speed > 0 && d < 700) { s.pos = clampHero(s.owner, { x: s.pos.x + (dx / d) * s.speed * dt, y: s.pos.y + (dy / d) * s.speed * dt }, arena); s.mv = s.speed; }
    } else if (t >= s.attackReadyAt) {
      const wind = s.kind === 'snapper' ? 0.28 : 0.24;
      s.attackReadyAt = t + (s.kind === 'snapper' ? 1.15 : s.kind === 'owl' ? 0.8 : 1);
      s.swingAt = t; s.hitAt = t + wind; s.swT = enc(tgt); s.mv = 0;
      emit(g, { t: 'uswing', id: s.id, hitIn: wind });
    } else s.mv = 0;
  }
}
/** what a summon leaves behind */
function endSummon(g: GameState, s: SummonState) {
  if (s.kind !== 'decoy' || !s.p?.burst) return;
  const pl = playerById(g, s.player!), b = take(), n = foesIn(g, s.owner, !!s.arena, s.pos.x, s.pos.y, s.p.burstR, b);
  for (let i = 0; i < n; i++) { const f = b[i], d = dist(f.pos, s.pos) || 1; hurt(g, f, s.p.burst, 'magic', pl, s.ab!, F_SPELL, ((f.pos.x - s.pos.x) / d) * 360, ((f.pos.y - s.pos.y) / d) * 360); slowFoe(g, f, s.p.slow, 2.2); }
  give();
  emit(g, { t: 'impact', pos: at(s.pos), r: s.p.burstR, theme: s.theme, kind: 'burst', ab: s.ab, player: pl.id });
}

// -------------------------------------------------------------------- towers

const TOWER_KIND: Record<string, TowerKind> = { ballista: 'ballista', splinter: 'splinter', frostpylon: 'frost', tarpylon: 'tar', tempestcoil: 'tempest', flamebattery: 'flame', citadel: 'citadel' };
const TOWER_AB: Record<string, string> = Object.fromEntries(Object.entries(TOWER_KIND).map(([a, k]) => [k, a]));

/** A tower's live damage, drawn from its OWNER's items, training and skill ranks. */
function shot(ab: AbilityDef, base: number, rate: number, aura: boolean, owner: HeroState, rank: number): number {
  const big = ab.id === 'citadel' ? 2.2 : aura ? 0.5 : rate < 0.6 ? 0.42 : 1; let itemDmg = 0;
  for (const it of owner.items) if (it) itemDmg += ITEM_BY_ID[it.defId].stats.dmg ?? 0;
  const read = owner.tomes, learnt = read ? read[HERO_BY_ID[owner.defId].attr] * C.TOME_GAIN[HERO_BY_ID[owner.defId].attr] * C.SP_PER_ATTR * (1 - C.TOME_TOWER) : 0;
  return base * (1 + owner.level * C.TOWER_LEVEL_SCALE) * max(0.8, rankMult(ab.slot, rank)) + ((owner.d.sp - learnt) * C.TOWER_SP_SCALE + (owner.bonus.dmg + itemDmg) * C.TOWER_DMG_SCALE) * big;
}
export function towerDamage(tw: TowerState, owner: HeroState): number { const ab = known(owner, TOWER_AB[tw.kind]); return shot(ab, tw.baseDmg, tw.fireRate, tw.aura, owner, owner.ranks[ab.slot]); }
/** the same for a tower that does not stand yet */
export const shotDamage = (ab: AbilityDef, owner: HeroState, rank: number) => shot(ab, ab.p.towerDmg ?? 0, ab.p.fireRate ?? 1, !!ab.p.aura, owner, rank);
export function towerRange(tw: TowerState, owner: HeroState): number { return tw.baseRange + owner.level * C.TOWER_RANGE_PER_LVL; }

function buildTower(g: GameState, pl: PlayerState, ab: AbilityDef, aim: Vec, tuneId: number) {
  const p = ab.p, arena = clashActive(g), t = g.t, L = laneOf(pl.team), old = tuneId ? g.towers.find(w => w.id === tuneId && w.hp > 0) : undefined;
  if (old) { // repair and overcharge
    old.hp = min(old.maxHp, old.hp + old.maxHp * 0.6);
    old.overUntil = t + C.TOWER_TUNE_DUR; old.attackReadyAt = min(old.attackReadyAt, t + 0.1);
    emit(g, { t: 'tower', team: pl.team, player: pl.id, kind: old.kind, pos: at(old.pos) });
    emit(g, { t: 'impact', pos: at(old.pos), r: 60, theme: ab.theme, kind: 'blessing', ab: ab.id, player: pl.id });
    return;
  }
  let pos = arena ? clampToArena(aim, p.r + 8) : { x: clamp(aim.x, L.x0 + p.r + 4, L.x1 - p.r - 4), y: clamp(aim.y, C.SPAWN_Y + 90, C.CASTLE_Y - 80) };
  for (let tries = 0; tries < 10; tries++) { // nudge off anything it would stand on
    const hit = g.towers.find(w => !!w.arena === arena && dist(w.pos, pos) < w.r + p.r - 2);
    if (!hit) break;
    const dx = pos.x - hit.pos.x || 1, dy = pos.y - hit.pos.y, d = sqrt(dx * dx + dy * dy) || 1, q = { x: hit.pos.x + (dx / d) * (hit.r + p.r + 2), y: hit.pos.y + (dy / d) * (hit.r + p.r + 2) + tries };
    pos = arena ? clampToArena(q, p.r + 8) : { x: clamp(q.x, L.x0 + p.r + 4, L.x1 - p.r - 4), y: clamp(q.y, C.SPAWN_Y + 90, C.CASTLE_Y - 80) };
  }
  const hp = p.towerHp * (1 + pl.hero.level * 0.05) + pl.hero.d.armor * 8;
  const tw: TowerState = {
    id: g.nextId++, kind: TOWER_KIND[ab.id], lane: pl.team, player: pl.id, pos, r: p.r, hp, maxHp: hp, baseDmg: p.towerDmg, baseRange: arena ? min(p.towerRange, 260) : p.towerRange, fireRate: p.fireRate,
    splash: p.splash ?? 0, bonusAir: p.bonusAir ?? 0, aura: !!p.aura, dot: p.dot ?? 0, slow: p.towerSlow ?? 0, attackReadyAt: t + 0.5, until: arena ? t + 10 : Infinity, born: t, theme: ab.theme, slot: ab.slot, shotAt: 0, shotId: -1, overUntil: 0, arena,
  };
  g.towers.push(tw);
  g.towerVersion[pl.team]++;
  emit(g, { t: 'tower', team: pl.team, player: pl.id, kind: tw.kind, pos: at(pos) });
}

/** a boon taken later also improves the towers that already stand */
function refit(tw: TowerState, h: HeroState) {
  const p = known(h, TOWER_AB[tw.kind]).p, hp = p.towerHp * (1 + h.level * 0.05) + h.d.armor * 8;
  if (hp > tw.maxHp) { tw.hp += hp - tw.maxHp; tw.maxHp = hp; }
  tw.baseDmg = p.towerDmg; tw.fireRate = p.fireRate; tw.splash = p.splash ?? 0; tw.dot = p.dot ?? 0; tw.slow = p.towerSlow ?? 0; if (!tw.arena) tw.baseRange = p.towerRange;
}
function updateTowers(g: GameState) {
  const t = g.t, arena = clashActive(g);
  for (const tw of g.towers) {
    if (!!tw.arena !== arena || t >= tw.until || tw.hp <= 0 || t < tw.attackReadyAt) continue;
    const pl = playerById(g, tw.player), h = pl.hero, range = towerRange(tw, h), over = t < tw.overUntil!, antiAir = tw.kind === 'tempest' || tw.kind === 'citadel' || arena, by = 'tower:' + tw.kind;
    const b = take(), n = foesIn(g, tw.lane, arena, tw.pos.x, tw.pos.y, range, b);
    if (tw.aura) { // frost and tar: everything in the ring, always
      const every = 0.25, tick = towerDamage(tw, h) * every * (over ? C.TOWER_TUNE_RATE : 1);
      tw.attackReadyAt = t + every;
      for (let i = 0; i < n; i++) { const f = b[i]; if (!isHero(f) && f.wild) continue; slowFoe(g, f, tw.slow * (over ? 1.25 : 1), 0.45); if (tw.dot) dotFoe(g, f, tw.dot + h.d.sp * 0.05, 2, by, tw.player); hurt(g, f, tick, 'magic', pl, by, F_SILENT | F_TOWER); }
      give();
      continue;
    }
    // the invader deepest into the lane (or, in the arena, the nearest)
    let tgt: Foe | null = null, best = -Infinity;
    for (let i = 0; i < n; i++) { const f = b[i]; if (!isHero(f) && (f.wild || (f.fly && !antiAir))) continue; const s = arena ? -dist(f.pos, tw.pos) : f.pos.y; if (s > best) { best = s; tgt = f; } }
    give();
    if (!tgt) continue;
    tw.attackReadyAt = t + tw.fireRate / (over ? C.TOWER_TUNE_RATE : 1);
    tw.shotAt = t; tw.shotTo = at(tgt.pos); tw.shotId = enc(tgt);
    const base = towerDamage(tw, h);
    if (tw.splash > 0) {
      const c = take(), m = foesIn(g, tw.lane, arena, tgt.pos.x, tgt.pos.y, tw.splash, c), pos = at(tgt.pos);
      for (let i = 0; i < m; i++) {
        const f = c[i], fly = !isHero(f) && f.fly;
        if (fly && !antiAir) continue;
        const d = dist(f.pos, pos) || 1;
        hurt(g, f, base * (fly ? 1 + tw.bonusAir : 1), 'magic', pl, by, F_TOWER, ((f.pos.x - pos.x) / d) * 260, ((f.pos.y - pos.y) / d) * 260);
        if (tw.slow) slowFoe(g, f, tw.slow, 1.2);
        if (tw.dot) dotFoe(g, f, tw.dot + h.d.sp * 0.05, 2.5, by, tw.player);
      }
      give();
      emit(g, { t: 'impact', pos, r: tw.splash, theme: tw.theme, kind: tw.kind === 'tempest' ? 'bolt' : 'burst', ab: by, player: tw.player, to: at(tw.pos) });
    } else {
      const fly = !isHero(tgt) && tgt.fly;
      shoot(g, { ab: by, pl, from: tw.pos, ang: atan2(tgt.pos.x - tw.pos.x, tgt.pos.y - tw.pos.y), speed: 760, r: 12, dmg: base * (fly ? 1 + tw.bonusAir : 1), theme: tw.theme, maxDist: range + 120, target: enc(tgt), z: 60, tower: true, arena });
    }
  }
}

// --------------------------------------------------------------- projectiles

function updateProjectiles(g: GameState, dt: number) {
  const t = g.t, arena = clashActive(g);
  let k = 0;
  for (const pr of g.projectiles) { if (!!pr.arena !== arena || flyShot(g, pr, dt, t, arena)) g.projectiles[k++] = pr; }
  g.projectiles.length = k;
}
/** advance one projectile; false = spent */
function flyShot(g: GameState, pr: Projectile, dt: number, t: number, arena: boolean): boolean {
  const pl = playerById(g, pr.player!), h = pl.hero, speed = sqrt(pr.vel.x * pr.vel.x + pr.vel.y * pr.vel.y) || 1, homing = pr.targetUnit !== -1;
  if (pr.boomerang === 1 && dist(pr.pos, pr.origin) >= pr.maxDist) { pr.boomerang = 2; pr.hitIds.length = 0; } // bites again on the way home
  if (pr.boomerang === 2) {
    const dx = h.pos.x - pr.pos.x, dy = h.pos.y - pr.pos.y, d = sqrt(dx * dx + dy * dy);
    if (d < 30 || h.dead) return false;
    pr.vel.x = (dx / d) * speed; pr.vel.y = (dy / d) * speed;
  }
  if (homing) {
    const f = foeById(g, pr.owner, arena, pr.targetUnit);
    if (f) {
      const want = atan2(f.pos.x - pr.pos.x, f.pos.y - pr.pos.y), a = pr.basic || pr.towerShot ? want : turn(atan2(pr.vel.x, pr.vel.y), want, (7 + dist(pr.pos, pr.origin) * 0.05) * dt);
      pr.vel.x = sin(a) * speed; pr.vel.y = cos(a) * speed;
    } else if (pr.basic || pr.towerShot) pr.targetUnit = -1; // its mark fell: fly on, hit whatever is there
  }
  const x0 = pr.pos.x, y0 = pr.pos.y;
  let x1 = x0 + pr.vel.x * dt, y1 = y0 + pr.vel.y * dt, spent = false;
  const gone = dist(pr.origin, { x: x1, y: y1 });
  if (!pr.boomerang && gone > pr.maxDist) { const over = clamp((gone - pr.maxDist) / (speed * dt), 0, 1); x1 -= (x1 - x0) * over; y1 -= (y1 - y0) * over; spent = true; }
  pr.pos.x = x1; pr.pos.y = y1;

  const b = take(), mx = (x0 + x1) / 2, my = (y0 + y1) / 2, sx = x1 - x0, sy = y1 - y0, len2 = sx * sx + sy * sy || 1, nx = pr.vel.x / speed, ny = pr.vel.y / speed;
  const n = foesIn(g, pr.owner, arena, mx, my, sqrt(len2) / 2 + pr.r + 8, b);
  let alive = true;
  for (let i = 0; i < n && alive; i++) {
    const f = b[i], id = enc(f);
    if (pr.hitIds.includes(id) || f.hp <= 0) continue;
    if ((pr.basic || pr.towerShot || homing) && pr.targetUnit !== -1 && id !== pr.targetUnit) continue; // aimed shots pass over the rest
    const kk = clamp(((f.pos.x - x0) * sx + (f.pos.y - y0) * sy) / len2, 0, 1), ex = f.pos.x - (x0 + sx * kk), ey = f.pos.y - (y0 + sy * kk), reach = pr.r + f.r * 0.7;
    if (ex * ex + ey * ey > reach * reach) continue;
    pr.hitIds.push(id);
    if (pr.basic) { if (pr.ab.startsWith('attack:')) basicHit(g, pl, f, pr.dmg, !!pr.crit, true, true); else hurt(g, f, pr.dmg, 'phys', pl, pr.ab, F_ATTACK | F_NOPROC); alive = false; break; }
    const m = pr.ramp ? 1 + min(pr.rampMax!, pr.ramp * (pr.hitIds.length - 1)) : 1;
    if (pr.dmg > 0) hurt(g, f, pr.dmg * m, pr.kind, pl, pr.ab, pr.towerShot ? F_TOWER : F_SPELL | (m > 1.4 ? F_CRIT : 0), nx * 460, ny * 460);
    if (pr.healHit) healHero(g, h, pr.healHit);
    if (pr.slowPct) slowFoe(g, f, pr.slowPct, pr.slowDur);
    if (pr.dotDps) dotFoe(g, f, pr.dotDps, pr.dotDur, pr.ab, pr.player!);
    if (pr.knock && !pr.explodeR) shove(g, f, nx, ny, pr.knock, pr.player!, pr.ab);
    if (pr.dragX) { const dx = h.pos.x - f.pos.x, dy = h.pos.y - f.pos.y, d = sqrt(dx * dx + dy * dy) || 1; shove(g, f, dx / d, dy / d, min(pr.dragX, max(0, d - 50)), pr.player!, pr.ab); }
    if (!pr.pierce && !pr.boomerang) alive = false;
  }
  give();
  if ((!alive || spent) && pr.explodeR > 0) { // detonation: on the first body, or at the end of its road
    const c = take(), m = foesIn(g, pr.owner, arena, pr.pos.x, pr.pos.y, pr.explodeR, c);
    for (let i = 0; i < m; i++) { const f = c[i], dx = f.pos.x - pr.pos.x, dy = f.pos.y - pr.pos.y, d = sqrt(dx * dx + dy * dy) || 1; hurt(g, f, pr.explodeDmg, 'magic', pl, pr.ab, F_SPELL, (dx / d) * 430, (dy / d) * 430); if (pr.knock) shove(g, f, dx / d, dy / d, pr.knock, pr.player!, pr.ab); }
    give();
    emit(g, { t: 'impact', pos: at(pr.pos), r: pr.explodeR, theme: pr.theme, kind: 'burst', ab: pr.ab, player: pr.player });
  }
  void t;
  return alive && !spent && pr.pos.y > 20 && pr.pos.y < C.H - 20;
}

// --------------------------------------------------------------------- zones

function inZone(z: Zone, f: Foe, pad = 0): boolean {
  const dx = f.pos.x - z.pos.x, dy = f.pos.y - z.pos.y;
  if (z.kind === 'wall') { const a = z.p.ang ?? 0, s = sin(a), c = cos(a); return abs(dx * s + dy * c) < 30 + pad + f.r * 0.3 && abs(dx * c - dy * s) < z.p.len / 2 + f.r * 0.3; }
  if (z.kind === 'beamfire' || z.kind === 'rattide') return abs(dx * z.p.dx + dy * z.p.dy) < z.p.width && abs(dx * z.p.dy - dy * z.p.dx) < z.p.lat;
  const r = z.r + f.r * 0.5 + pad;
  return dx * dx + dy * dy <= r * r;
}
/** choose where the next star / bolt / pillar will fall, a beat ahead: z.p.tx, z.p.ty, landing at z.nextTick */
function nextStrike(g: GameState, z: Zone) {
  const p = z.p, team = z.owner;
  if (z.arena) { const foes = g.teams[1 - team].players.filter(q => !q.hero.dead); if (foes.length && (p.smart || g.rng() < 0.55)) { const h = foes[floor(g.rng() * foes.length)].hero; p.tx = h.pos.x + (g.rng() - 0.5) * 60; p.ty = h.pos.y + (g.rng() - 0.5) * 60; return; } }
  else if (p.smart) {
    const L = IDX[team];
    let best: UnitState | null = null, bs = -1;
    for (let i = 0; i < L.n; i++) { const u = L.list[i]; if (u.hp <= 0 || u.wild) continue; const s = (u.levy ? 8 : UNIT_BY_ID[u.defId].cost) * (0.75 + g.rng() * 0.5) * (0.5 + 0.5 * (u.hp / u.maxHp)); if (s > bs) { bs = s; best = u; } }
    if (best) { p.tx = best.pos.x; p.ty = best.pos.y; return; }
  } else if (p.sweep) { // up the lane from the singer, side to side
    const k = p.i / max(1, p.count - 1);
    p.tx = laneCenterX(team) + (p.i % 2 ? 1 : -1) * 92; p.ty = p.y0 + (C.SPAWN_Y + 70 - p.y0) * k;
    return;
  }
  const a = g.rng() * TAU, r = sqrt(g.rng()) * z.r;
  p.tx = z.pos.x + cos(a) * r; p.ty = z.pos.y + sin(a) * r;
}

function burstZone(g: GameState, z: Zone, pl: PlayerState, dmg: number, r: number, kind: string, stunFor = 0) {
  const b = take(), n = foesIn(g, z.owner, !!z.arena, z.pos.x, z.pos.y, r, b);
  for (let i = 0; i < n; i++) { const f = b[i], dx = f.pos.x - z.pos.x, dy = f.pos.y - z.pos.y, d = sqrt(dx * dx + dy * dy) || 1; if (stunFor) stun(g, f, stunFor); hurt(g, f, dmg, 'magic', pl, z.ab, F_SPELL, (dx / d) * 480, (dy / d) * 480); shove(g, f, dx / d, dy / d, 30, pl.id, z.ab); }
  give();
  emit(g, { t: 'impact', pos: at(z.pos), r, theme: z.theme, kind, ab: z.ab, player: pl.id });
}

function updateZones(g: GameState, dt: number) {
  const t = g.t, arena = clashActive(g), dead: Zone[] = [];
  for (let zi = 0; zi < g.zones.length; zi++) {
    const z = g.zones[zi], p = z.p;
    if (!!z.arena !== arena) continue;
    const pl = playerById(g, z.player!), h = pl.hero;
    if (t >= z.until) {
      dead.push(z);
      if (z.kind === 'collapse') burstZone(g, z, pl, p.dmg, z.r, 'collapse');
      else if (z.kind === 'blackhole' && p.burst) burstZone(g, z, pl, p.burst, z.r * 1.15, 'collapse');
      else if (z.kind === 'anvil') {
        burstZone(g, z, pl, p.dmg, z.r, 'anvilhit', p.stun);
        if (p.fieldDur) makeZone(g, pl, z.ab, 'gravity', z.pos, z.r * 0.95, p.fieldDur, { slow: p.fieldSlow, dps: p.fieldDps, pull: 0 }, z.theme, arena);
      }
      continue;
    }
    // --- things that move
    if (z.kind === 'tempest') {
      const dx = pl.input.aim.x - z.pos.x, dy = pl.input.aim.y - z.pos.y, d = sqrt(dx * dx + dy * dy);
      if (d > 6) { const s = min(d, p.drift * dt); z.pos = arena ? clampToArena({ x: z.pos.x + (dx / d) * s, y: z.pos.y + (dy / d) * s }, 30) : clampToLane(z.owner, { x: z.pos.x + (dx / d) * s, y: z.pos.y + (dy / d) * s }, 30); }
    } else if (z.kind === 'beamfire' || z.kind === 'rattide') { const k = (t - z.born) * p.speed; z.pos.x = p.x0 + p.dx * k; z.pos.y = p.y0 + p.dy * k; }
    else if (z.kind === 'starfall') {
      while (t >= z.nextTick && p.i < p.count) {
        const at0 = { x: p.tx, y: p.ty }, b = take(), n = foesIn(g, z.owner, arena, at0.x, at0.y, p.hitR, b), shape = z.theme.shape;
        for (let i = 0; i < n; i++) { const f = b[i], d = dist(f.pos, at0) || 1; hurt(g, f, p.dmg, 'magic', pl, z.ab, F_SPELL, ((f.pos.x - at0.x) / d) * 430, ((f.pos.y - at0.y) / d) * 430); if (p.slow) slowFoe(g, f, p.slow, p.slowDur); if (p.stun) stun(g, f, p.stun); }
        give();
        emit(g, { t: 'impact', pos: at0, r: p.hitR, theme: z.theme, kind: shape === 'bolt' ? 'bolt' : shape === 'pillar' ? 'pillar' : 'star', ab: z.ab, player: pl.id });
        p.i++; z.nextTick += p.interval;
        nextStrike(g, z);
      }
      continue;
    } else if (z.kind === 'collapse' || z.kind === 'anvil') { if (!p.pull) continue; }

    // --- allies inside
    if (z.kind === 'banner' || z.kind === 'sanctify') for (const q of g.teams[z.owner].players) {
      const a = q.hero;
      if (a.dead || dist(a.pos, z.pos) > z.r + 10) continue;
      if (z.kind === 'sanctify') healHero(g, a, p.heal * dt);
      else { const old = a.buffs.find(b => b.id === z.ab); if (old) old.until = t + 0.4; else addBuff(a, { id: z.ab, until: t + 0.4, armor: p.armor, dmgPct: p.allyDmg, theme: 'banner' }); }
    }
    // --- enemies inside
    const wide = z.kind === 'wall' ? p.len / 2 + 20 : z.kind === 'beamfire' || z.kind === 'rattide' ? p.lat + 10 : z.r + 6, b = take(), n = foesIn(g, z.owner, arena, z.pos.x, z.pos.y, wide, b);
    const zap = z.kind === 'storm' && p.zap && t >= z.nextTick;
    let zapAt: Foe | null = null, zs = -1; const grip = z.kind === 'blackhole' ? min(1, C.HORIZON_GRIP / max(1, n)) : 1; // a black hole that swallows a whole horde holds each of them less
    for (let i = 0; i < n; i++) {
      const f = b[i], unit = !isHero(f);
      if (!inZone(z, f) || (z.kind === 'wall' && unit && (f as UnitState).fly)) continue;
      if (p.dps) { hurt(g, f, p.dps * dt, 'magic', pl, z.ab, F_SILENT | F_SPELL); if (f.hp <= 0) continue; }
      if (p.slow && (unit || g.tick! % 6 === 0)) slowFoe(g, f, p.slow, 0.35);
      if (p.blind && (unit || g.tick! % 6 === 0)) blindFoe(g, f, 0.4);
      if (p.igniteDps && (g.tick! + i) % 6 === 0) dotFoe(g, f, p.igniteDps, p.igniteDur, z.ab, pl.id);
      if (p.push) { const m = unit ? min(1, 3.2 / (f as UnitState).mass!) : 0.5; f.pos.x += p.dx * p.push * m * dt; f.pos.y = max(C.SPAWN_Y - 10, f.pos.y + p.dy * p.push * m * dt); if (unit) interruptLight(g, f as UnitState); else if (arena) f.pos = clampToArena(f.pos); }
      if (p.pull) { // drawn in, and round
        const dx = z.pos.x - f.pos.x, dy = z.pos.y - f.pos.y, d = sqrt(dx * dx + dy * dy) || 1, m = unit ? min(1, 4 / (f as UnitState).mass!) : 0.35, s = min(p.pull * grip * m * dt, d), w = z.kind === 'blackhole' || z.kind === 'tempest' ? p.pull * grip * 0.55 * m * dt * min(1, d / 40) : 0;
        f.pos.x += (dx / d) * s - (dy / d) * w; f.pos.y += (dy / d) * s + (dx / d) * w;
        if (unit) (f as UnitState).pos.x = boundX(f as UnitState, f.pos.x); else f.pos = clampToArena(f.pos);
        if (z.kind === 'blackhole' && unit && d < z.r * 0.8 && i < C.HORIZON_GRIP) interruptLight(g, f as UnitState);
      }
      if (zap) { const s = g.rng(); if (s > zs) { zs = s; zapAt = f; } }
    }
    give();
    if (zap) { z.nextTick = t + p.zapEvery; if (zapAt) { const pos = at(zapAt.pos); emit(g, { t: 'impact', pos, r: 34, theme: z.theme, kind: 'bolt', ab: z.ab, player: pl.id }); hurt(g, zapAt, p.zap, 'magic', pl, z.ab, F_SPELL); stun(g, zapAt, 0.15); } }
    void h;
  }
  if (dead.length) g.zones = g.zones.filter(z => !dead.includes(z));
}
/** swept off its feet: small fry lose their swing, big ones do not care */
function interruptLight(g: GameState, u: UnitState) { if (u.mass! < 5) interrupt(g, u, UNIT_BY_ID[u.defId]); }

// -------------------------------------------------------------------- castles

function updateCastles(g: GameState) {
  const t = g.t;
  for (const T of g.teams) {
    T.lastStand = T.castleHp / T.castleMaxHp < C.LASTSTAND_PCT;
    const L = IDX[T.id];
    if (t >= T.castleShotAt) {
      let tgt: UnitState | null = null, by = C.CASTLE_Y - C.CASTLE_RANGE;
      for (let i = 0; i < L.n; i++) { const u = L.list[i]; if (u.hp > 0 && !u.wild && u.pos.y > by) { by = u.pos.y; tgt = u; } }
      if (tgt) {
        T.castleShotAt = t + C.CASTLE_SHOT_PERIOD;
        const cp = castlePos(T.id), dps = C.CASTLE_DPS[T.maxKeep] * (1 + C.CASTLE_DPS_PER_ALLY * (T.players.length - 1));
        emit(g, { t: 'castleShot', team: T.id, from: { x: cp.x + (tgt.pos.x > cp.x ? 95 : -95), y: cp.y - 20 }, to: at(tgt.pos) });
        dmgUnit(g, tgt, dps * C.CASTLE_SHOT_PERIOD, 'phys', T.id, 'castle', -1, F_SURE);
      }
    }
    if (T.lastStand && t >= T.volleyAt) {
      T.volleyAt = t + C.VOLLEY_PERIOD;
      let any = false;
      for (let i = 0; i < L.n; i++) { const u = L.list[i]; if (u.hp > 0 && !u.wild && u.pos.y > C.VOLLEY_Y) { any = true; dmgUnit(g, u, C.VOLLEY_DMG * (1 + t / 900), 'magic', T.id, 'castle', -1, F_SURE); } }
      if (any) emit(g, { t: 'volley', team: T.id });
    }
  }
}

function updateEconomy(g: GameState, dt: number) {
  for (const T of g.teams) for (const pl of T.players) pl.gold += C.GOLD_DRIP * dt;
  if (g.t >= g.nextTwilightAt) {
    g.nextTwilightAt += C.TWILIGHT_PERIOD;
    g.twilightLevel++;
    if (g.twilightLevel <= C.TWILIGHT_INCOME_CAP) for (const T of g.teams) for (const pl of T.players) pl.income = round(pl.income * C.TWILIGHT_INCOME);
    emit(g, { t: 'twilight', level: g.twilightLevel });
  }
  const p0 = g.teams[0].castleHp / g.teams[0].castleMaxHp, p1 = g.teams[1].castleHp / g.teams[1].castleMaxHp;
  for (const T of g.teams) {
    const mine = T.id === 0 ? p0 : p1, theirs = T.id === 0 ? p1 : p0;
    if (!T.underdog && mine + C.UNDERDOG_GAP_ON <= theirs) { T.underdog = true; emit(g, { t: 'underdog', team: T.id, on: true }); }
    else if (T.underdog && mine + C.UNDERDOG_GAP_OFF >= theirs) { T.underdog = false; emit(g, { t: 'underdog', team: T.id, on: false }); }
  }
}

// --------------------------------------------------- wildlife, relics, the Grub

function updateWildlife(g: GameState) {
  for (const lane of [0, 1] as TeamId[]) {
    if (g.t < g.nextWildAt[lane]) continue;
    const L = IDX[lane];
    let wild = 0, foes = 0;
    for (let i = 0; i < L.n; i++) if (L.list[i].hp > 0) { if (L.list[i].wild) wild++; else foes++; }
    if (wild < C.WILD_MAX_PER_LANE && foes < C.WILD_QUIET_UNITS) {
      const roll = g.rng(), l = laneOf(lane);
      const u = spawnUnit(g, roll < 0.58 ? 'gloomrat' : roll < 0.86 ? 'wisp' : 'tuskboar', lane, lane, l.x0 + 40 + g.rng() * (l.x1 - l.x0 - 80), C.SPAWN_Y + 240 + g.rng() * 380);
      u.wild = true; u.despawnAt = g.t + C.WILD_DESPAWN;
      u.hp = u.maxHp = round(u.maxHp * (1 + g.t / 400));
      g.nextWildAt[lane] = g.t + C.WILD_PERIOD[0] + g.rng() * (C.WILD_PERIOD[1] - C.WILD_PERIOD[0]);
    } else g.nextWildAt[lane] = g.t + 3; // busy lane: look again soon
  }
}

function updateRunes(g: GameState) {
  if (g.t >= g.nextRuneAt) {
    g.nextRuneAt = g.t + C.RUNE_PERIOD;
    const roll = g.rng(), kind = roll < 0.5 ? 'bounty' : roll < 0.78 ? 'haste' : 'power', fx = (g.rng() - 0.5) * 240, y = C.SPAWN_Y + 330 + g.rng() * 300;
    for (const lane of [0, 1] as TeamId[]) { // the same relic, mirrored: fair to both
      const pos = { x: laneCenterX(lane) + (lane ? -fx : fx), y };
      g.runes.push({ id: g.nextId++, kind, lane, pos, until: g.t + C.RUNE_LIFE, born: g.t });
      emit(g, { t: 'rune', kind, pos: at(pos), lane });
    }
  }
  for (let i = g.runes.length - 1; i >= 0; i--) {
    const rn = g.runes[i];
    if (g.t >= rn.until) { g.runes.splice(i, 1); continue; }
    const h = nearestHero(g, rn.lane, rn.pos);
    if (!h || dist(h.pos, rn.pos) > 38) continue;
    const pl = playerById(g, h.player);
    if (rn.kind === 'bounty') { const amt = round(C.RUNE_BOUNTY + (g.t / 60) * C.RUNE_BOUNTY_PER_MIN); pl.gold += amt; pl.stats.goldEarned += amt; emit(g, { t: 'gold', team: pl.team, amount: amt, pos: at(rn.pos), player: pl.id }); }
    else if (rn.kind === 'haste') addBuff(h, { id: 'runehaste', until: g.t + 8, msPct: 0.35, asPct: 0.3, theme: 'haste' });
    else addBuff(h, { id: 'runepower', until: g.t + 10, dmgPct: 0.2, spellAmp: 0.2, theme: 'power' });
    emit(g, { t: 'runeGet', team: rn.lane, player: h.player, kind: rn.kind, pos: at(rn.pos) });
    g.runes.splice(i, 1);
  }
}

const grubPurse = (g: GameState) => round(C.GRUB_GOLD_BASE + (C.GRUB_GOLD_PER_MIN * g.t) / 60);
function updateGrub(g: GameState) {
  if (g.t < g.nextGrubAt) return;
  g.nextGrubAt += C.GRUB_PERIOD;
  const dir = g.rng() < 0.5 ? 1 : -1, y = 560 + g.rng() * 170;
  for (const lane of [0, 1] as TeamId[]) {
    const l = laneOf(lane), d = lane ? -dir : dir, def = UNIT_BY_ID.grub, n = g.teams[lane].players.length;
    const u = spawnUnit(g, 'grub', lane, lane, d > 0 ? l.x0 + 4 : l.x1 - 4, y);
    u.wild = true; u.wanderDir = { x: d * ((l.x1 - l.x0) / (C.GRUB_TIME * def.speed)), y: 0 }; u.ang = d > 0 ? PI / 2 : -PI / 2; u.despawnAt = g.t + C.GRUB_TIME + 0.5;
    u.hp = u.maxHp = round((C.GRUB_HP_BASE + (C.GRUB_HP_PER_MIN * g.t) / 60) * (1 + 0.8 * (n - 1)));
    emit(g, { t: 'grub', lane, pos: at(u.pos) });
  }
}
/** coins fall out as it is beaten */
function spillGrub(g: GameState, u: UnitState, player: number) {
  const purse = grubPurse(g) * C.GRUB_SPILL, share = clamp(1 - u.hp / u.maxHp, 0, 1), due = floor(share * C.GRUB_SPILLS) / C.GRUB_SPILLS * purse, amount = round(due - (u.spill ?? 0));
  if (amount < 1 || player < 0) return;
  u.spill = (u.spill ?? 0) + amount;
  const pl = playerById(g, player);
  pl.gold += amount; pl.stats.goldEarned += amount;
  emit(g, { t: 'grubCoins', pos: at(u.pos), amount });
  emit(g, { t: 'gold', team: pl.team, amount, pos: at(u.pos), player });
}

// ------------------------------------------------------------------- the Clash

function startClash(g: GameState) {
  g.clashPhase = 'active'; g.clashUntil = g.t + C.CLASH_DUR; g.clashScore = [0, 0]; g.clashNum++;
  const a = C.CLASH_ARENA;
  for (const T of g.teams) T.players.forEach((p, i) => {
    const h = p.hero, side = T.id === 0 ? -1 : 1, n = T.players.length;
    if (h.motion && h.motion.kind !== 'knock') h.pos = at(h.motion.to);
    h.home = h.dead ? null : at(h.pos); // everyone returns to where they stood
    breakCast(g, p, true); // a spell the horn cut short is given back
    h.dead = false; h.respawnAt = 0; h.channel = null; h.cast = null; h.dash = undefined; h.echoes!.length = 0; h.recallAt = 0;
    h.buffs = h.buffs.filter(b => !b.stun && !b.fear && !b.root && !b.dot && b.id !== 'slow' && b.id !== 'disarm' && b.id !== 'blind');
    computeDerived(h); h.hp = h.d.maxHp; h.mana = h.d.maxMana;
    place(g, h, { x: a.x + side * (112 + (i % 2) * 26), y: a.y + (i - (n - 1) / 2) * 74 });
    h.ang = side > 0 ? -PI / 2 : PI / 2;
    h.attackReadyAt = g.t + 0.8;
    clearOrders(p); p.input.move = { x: 0, y: 0 };
    addBuff(h, { id: 'clashguard', until: g.t + 1.4, shield: h.d.maxHp * 0.12, theme: 'clashguard' });
  });
  emit(g, { t: 'clashStart' });
}
function endClash(g: GameState) {
  const [s0, s1] = g.clashScore, life = (tid: TeamId) => g.teams[tid].players.reduce((s, p) => s + (p.hero.dead ? 0 : p.hero.hp / p.hero.d.maxHp), 0);
  let winner: TeamId | -1 = s0 !== s1 ? (s0 > s1 ? 0 : 1) : -1;
  if (winner < 0) { const a = life(0), b = life(1); if (abs(a - b) > 0.08) winner = a > b ? 0 : 1; } // no knockout: whoever stands taller
  g.zones = g.zones.filter(z => !z.arena); g.summons = g.summons.filter(s => !s.arena); g.towers = g.towers.filter(w => !w.arena); g.projectiles = g.projectiles.filter(p => !p.arena);
  for (const T of g.teams) for (const p of T.players) {
    const h = p.hero, fp = fountainPos(T.id);
    breakCast(g, p, true);
    h.dead = false; h.respawnAt = 0; h.channel = null; h.cast = null; h.echoes!.length = 0; h.acc = 0;
    h.buffs = h.buffs.filter(b => b.id !== 'clashguard' && !b.stun && !b.fear && !b.root && !b.dot && b.id !== 'slow' && b.id !== 'disarm' && b.id !== 'blind');
    computeDerived(h); h.hp = h.d.maxHp; h.mana = h.d.maxMana;
    place(g, h, h.home ?? { x: fp.x + (T.id === 0 ? 40 : -40), y: fp.y - 50 });
    h.home = null; h.ang = PI; h.attackReadyAt = g.t + 0.4;
    clearOrders(p); p.input.move = { x: 0, y: 0 };
    addBuff(h, { id: 'clashguard', until: g.t + 1.2, shield: h.d.maxHp * 0.15, theme: 'clashguard' });
    if (winner === T.id) {
      const gold = round(C.CLASH_WIN_GOLD + (C.CLASH_GOLD_PER_MIN * g.t) / 60);
      p.gold += gold; p.stats.goldEarned += gold;
      emit(g, { t: 'gold', team: T.id, amount: gold, player: p.id });
      addBuff(h, { id: 'clashvictor', until: g.t + C.CLASH_VICTOR_DUR, dmgPct: C.CLASH_VICTOR_DMG, spellAmp: C.CLASH_VICTOR_DMG, theme: 'clashvictor' });
    }
  }
  g.clashPhase = 'none';
  emit(g, { t: 'clashEnd', winner });
}
function updateClash(g: GameState) {
  const t = g.t;
  if (g.clashPhase === 'none') {
    if (t < g.nextClashAt) return;
    g.nextClashAt += C.CLASH_PERIOD;
    g.clashPhase = 'warn'; g.clashUntil = t + C.CLASH_WARN;
    emit(g, { t: 'clashWarn', secs: C.CLASH_WARN });
  } else if (g.clashPhase === 'warn') { if (t >= g.clashUntil) startClash(g); }
  else if (t >= g.clashUntil || g.teams.some(T => T.players.every(p => p.hero.dead))) endClash(g);
}
/** The lanes hold their breath while the champions duel: every lane clock is pushed back by one step. */
function freezeLanes(g: GameState, dt: number) {
  const t = g.t, late = (v: number) => (v > t - dt - 1e-6 ? v + dt : v);
  g.drumAt += dt; g.levyAt += dt; g.nextRuneAt += dt; g.nextWildAt[0] += dt; g.nextWildAt[1] += dt;
  if (g.nextGrubAt < t + 60) g.nextGrubAt += dt;
  for (const m of g.muster!) m.at += dt;
  for (const T of g.teams) for (const p of T.players) for (const u of UNITS) if (p.stockAt[u.id] !== Infinity) p.stockAt[u.id] += dt;
  for (const u of g.units) {
    u.slowUntil = late(u.slowUntil); u.ccUntil = late(u.ccUntil); u.fearUntil = late(u.fearUntil); u.confuseUntil = late(u.confuseUntil); u.missUntil = late(u.missUntil); u.disarmUntil = late(u.disarmUntil);
    if (u.airborneUntil > t - dt) { u.airborneUntil += dt; u.airT0 += dt; }
    if (u.hitAt) { u.hitAt += dt; u.swingAt += dt; }
    if (u.act) { u.act.t0 += dt; u.act.hitAt += dt; u.act.end += dt; }
    u.attackReadyAt = late(u.attackReadyAt); u.specialReadyAt = late(u.specialReadyAt); u.leashUntil = late(u.leashUntil!); u.markUntil = late(u.markUntil!); u.rallyUntil = late(u.rallyUntil!);
    for (const d of u.dots) d.until += dt;
    if (u.despawnAt !== undefined) u.despawnAt += dt;
  }
  for (const z of g.zones) if (!z.arena) { z.until += dt; z.nextTick += dt; z.born += dt; }
  for (const s of g.summons) if (!s.arena) { s.until += dt; s.attackReadyAt = late(s.attackReadyAt); if (s.hitAt) { s.hitAt += dt; s.swingAt! += dt; } }
  for (const q of g.telegraphs) { q.t0 += dt; q.t1 += dt; }
  for (const r of g.runes) { r.until += dt; r.born += dt; }
}

// ------------------------------------------------------------------- the Siege

/** The beast is drawn to the mightiest keep. */
function bossTargetLane(g: GameState): TeamId {
  const r0 = g.teams[0].castleHp / g.teams[0].castleMaxHp, r1 = g.teams[1].castleHp / g.teams[1].castleMaxHp;
  if (r0 > r1 + 0.01) return 0;
  if (r1 > r0 + 0.01) return 1;
  const worth = (T: TeamState) => T.players.reduce((s, p) => s + p.income, 0), w0 = worth(g.teams[0]), w1 = worth(g.teams[1]);
  return w0 !== w1 ? (w0 > w1 ? 0 : 1) : ((g.bossNum % 2) as TeamId);
}
function updateBoss(g: GameState) {
  const t = g.t;
  if (g.bossPhase === 'none') {
    if (t < g.nextBossAt || g.clashPhase !== 'none') return;
    g.nextBossAt += C.BOSS_PERIOD;
    g.bossPhase = 'warn'; g.bossUntil = t + C.BOSS_WARN; g.bossLane = bossTargetLane(g);
    emit(g, { t: 'bossWarn', lane: g.bossLane as TeamId, secs: C.BOSS_WARN });
  } else if (g.bossPhase === 'warn') {
    if (g.clashPhase === 'active') { g.bossUntil += C.DT; return; }
    if (t < g.bossUntil) return;
    const lane = g.bossLane as TeamId, pos = { x: laneCenterX(lane), y: C.SPAWN_Y + 20 }, u = spawnUnit(g, 'titan', lane, (1 - lane) as TeamId, pos.x, pos.y);
    u.hp = u.maxHp = round((C.BOSS_HP_BASE + (C.BOSS_HP_PER_MIN * t) / 60) * (1 + C.BOSS_HP_PER_ALLY * (g.teams[lane].players.length - 1)));
    u.pow = 1 + t / 1500; u.engaged = true; u.rushAt = t + 6; u.specialReadyAt = t + 2.5;
    g.bossId = u.id; g.bossPhase = 'active'; g.bossNum++;
    emit(g, { t: 'bossSpawn', lane, pos: at(pos), num: g.bossNum });
  } else if (!g.units.some(u => u.id === g.bossId && u.hp > 0)) endSiege(g); // safety net
}
function endSiege(g: GameState) { g.bossPhase = 'none'; g.bossId = -1; g.bossLane = -1; if (g.nextBossAt < g.t + 40) g.nextBossAt = g.t + 40; }

/** Korghul falls: a fat, clock-scaled bounty and a slayer's vigour (sustain, not raw power). */
function slayBoss(g: GameState, u: UnitState, player: number, by: string) {
  const T = g.teams[u.lane], credited = player >= 0 && playerById(g, player).team === u.lane, pl = credited ? playerById(g, player) : T.players[floor(g.rng() * T.players.length)];
  const gold = round((C.BOSS_BOUNTY_BASE + (C.BOSS_BOUNTY_PER_MIN * g.t) / 60) / (T.players.length > 1 ? 1.6 : 1));
  for (const p of T.players) { // the whole warband shares the spoils
    const cut = p === pl ? gold : round(gold * 0.5);
    p.gold += cut; p.stats.goldEarned += cut;
    emit(g, { t: 'gold', team: T.id, amount: cut, pos: at(u.pos), player: p.id });
    if (!p.hero.dead) addXp(g, p.hero, gold * 0.5);
  }
  pl.stats.kills++;
  if (!pl.hero.dead) addBuff(pl.hero, { id: 'bossvigor', until: g.t + C.BOSS_VIGOR_DUR, lifesteal: C.BOSS_VIGOR_LIFESTEAL, hot: C.BOSS_VIGOR_REGEN, theme: 'bossvigor' });
  emit(g, { t: 'death', pos: at(u.pos), defId: u.defId, tier: 3, lane: u.lane, id: u.id, ang: u.ang, by, player: credited ? player : undefined });
  emit(g, { t: 'bossSlain', team: T.id, pos: at(u.pos), gold });
  endSiege(g);
}
/** Korghul reached the wall: a heavy but bounded bite, then it leaves. */
function bossBreaches(g: GameState, u: UnitState) {
  const T = g.teams[u.lane], dmg = round(T.castleMaxHp * C.BOSS_LEAK_PCT);
  T.players[0].stats.leaks++;
  u.hp = 0;
  cancelTelegraphs(g, u.id);
  emit(g, { t: 'bossBreach', team: T.id, pos: at(u.pos), amount: dmg });
  endSiege(g);
  dmgCastle(g, T, dmg, g.teams[u.owner].players[0]);
}

// ----------------------------------------------------------------------- step

/** Advance the war by one fixed step (dt = C.DT). */
export function step(g: GameState, dt: number) {
  if (g.over) return;
  g.t += dt; g.tick = (g.tick ?? 0) + 1; lastT = g.t; bufTop = 0;
  updateClash(g);
  updateBoss(g);
  const arena = clashActive(g);
  indexLanes(g);
  if (arena) freezeLanes(g, dt);
  else {
    updateGrub(g);
    if (g.t >= g.drumAt) beatDrum(g);
    if (g.t >= g.levyAt) offBeat(g);
    updateMuster(g);
    if (g.tick % 6 === 0) { for (const T of g.teams) for (const p of T.players) refillStock(g, p); updateWildlife(g); for (const T of g.teams) for (const p of T.players) if (p.hero.mob && g.t > p.hero.mobAt! + 2) p.hero.mob = 0; if (g.teams[0].players.length > 1) behindTheLine(g); }
    updateRunes(g);
  }
  updateEconomy(g, dt);
  for (const T of g.teams) for (const p of T.players) updateHero(g, p, dt);
  if (g.over) return;
  if (!arena) {
    for (const L of IDX) for (let i = 0; i < L.n; i++) if (L.list[i].hp > 0) { updateUnit(g, L.list[i], L, dt); if (g.over) return; }
    separate(g);
    updateTelegraphs(g);
  } else spreadChampions(g);
  updateSummons(g, dt);
  updateTowers(g);
  updateProjectiles(g, dt);
  updateZones(g, dt);
  if (!arena) updateCastles(g);
  sweep(g);
}
/** champions in the arena do not stand inside one another */
function spreadChampions(g: GameState) {
  const ps = [...g.teams[0].players, ...g.teams[1].players];
  for (let i = 0; i < ps.length; i++) for (let j = i + 1; j < ps.length; j++) {
    const a = ps[i].hero, b = ps[j].hero;
    if (a.dead || b.dead || a.motion || b.motion) continue;
    const dx = b.pos.x - a.pos.x, dy = b.pos.y - a.pos.y, m = (a.r + b.r) * 0.95, d = sqrt(dx * dx + dy * dy) || 1;
    if (d < m) { const k = ((m - d) * 0.4) / d; a.pos = clampToArena({ x: a.pos.x - dx * k, y: a.pos.y - dy * k }); b.pos = clampToArena({ x: b.pos.x + dx * k, y: b.pos.y + dy * k }); }
  }
}
/** clear away the dead and the spent */
function sweep(g: GameState) {
  let k = 0;
  for (const u of g.units) if (u.hp > 0) g.units[k++] = u;
  g.units.length = k;
  const arena = clashActive(g);
  for (let i = g.summons.length - 1; i >= 0; i--) { const s = g.summons[i]; if (s.hp > 0 && (g.t < s.until || !!s.arena !== arena)) continue; g.summons.splice(i, 1); endSummon(g, s); }
  for (let i = g.towers.length - 1; i >= 0; i--) { const w = g.towers[i]; if (w.hp > 0 && g.t < w.until) continue; g.towers.splice(i, 1); g.towerVersion[w.lane]++; if (w.hp > 0) emit(g, { t: 'impact', pos: at(w.pos), r: w.r, theme: w.theme, kind: 'blink', player: w.player }); }
}
