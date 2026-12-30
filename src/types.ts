// ---------------------------------------------------------------------------
// Hero Line Wars — shared type definitions (no imports; everything depends on this)
// ---------------------------------------------------------------------------

export type TeamId = 0 | 1;
export type Attr = 'str' | 'agi' | 'int';

export interface Vec {
  x: number;
  y: number;
}

// ----------------------------------------------------------------- abilities

export type AbilityKind =
  | 'coneSlash'   // melee arc toward aim point
  | 'targetStun'  // strike a single (strongest/nearest) enemy: damage + stun
  | 'nova'        // radial burst around the hero (knockback / fear / lift options)
  | 'zone'        // ground effect at aim point (dot / slow / root / pull / confuse / delayed burst)
  | 'leapSlam'    // dash to point; AoE on impact or damage along the line
  | 'projectile'  // line projectile(s); pierce / explode / boomerang / drag options
  | 'buffSelf'    // self buff: stats, shield, heal, auras, echo
  | 'summon'      // allied creatures that defend the hero's lane
  | 'dash'        // blink / dash, optional decoy left behind
  | 'wall'        // flat zone perpendicular to the lane: heavy slow + chip damage
  | 'beam'        // ULT: channeled wave sweeping the whole lane
  | 'transform'   // ULT: temporary self-transformation
  | 'barrage'     // ULT: timed impacts over an area (random or smart-targeted bolts)
  | 'mobileZone'  // ULT: roaming zone that drifts toward the aim point
  | 'callDown'    // delayed strike from the sky at the aim point (no hero movement)
  | 'buildTower'; // place a tower in your own lane — units must path around it

export type AbilityCat = 'Assault' | 'Control' | 'Arcana' | 'Ultimate';

export interface AbilityTheme {
  c1: string; // primary glow color
  c2: string; // secondary color
  shape?: string; // visual/summon hint: 'owl' | 'snapper' | 'decoy' | 'slash' | ...
}

export interface AbilityDef {
  id: string;
  name: string;
  hero: string; // hero id — every ability belongs to exactly one hero
  cat: AbilityCat;
  slot: 0 | 1 | 2 | 3; // 3 = ultimate
  kind: AbilityKind;
  desc: string;
  cd: number;
  mana: number;
  cast: number; // seconds of wind-up before the effect fires (0 = instant)
  p: Record<string, number>; // numeric parameters, by convention per kind
  theme: AbilityTheme;
}

// --------------------------------------------------------------------- heroes

export interface HeroPalette {
  skin: string;
  main: string; // armor / robe
  trim: string; // accents
  glow: string; // magic color
  hair: string;
}

export interface HeroDef {
  id: string;
  name: string;
  epithet: string;
  attr: Attr;
  blurb: string;
  base: { str: number; agi: number; int: number };
  growth: { str: number; agi: number; int: number }; // per level
  baseDmg: number; // + primary attribute = attack damage
  atkRange: number;
  atkInterval: number; // seconds per swing before attack speed
  ms: number; // move speed px/s
  weapon: 'sword' | 'axes' | 'bow' | 'blades' | 'orb' | 'staff' | 'hammer' | 'censer' | 'fists';
  palette: HeroPalette;
  slots: [AbilityDef[], AbilityDef[], AbilityDef[]]; // 2 choices per slot
  ult: AbilityDef;
  role: 'bruiser' | 'tank' | 'marksman' | 'duelist' | 'mage' | 'support' | 'builder';
  path: string[]; // recommended masterwork path, item ids in buying order
}

export interface Buff {
  id: string;
  until: number;
  // additive percentages stored as fractions (0.25 = +25%)
  dmgPct?: number;
  asPct?: number;
  msPct?: number;
  armor?: number;
  spellAmp?: number;
  dodge?: number;
  lifesteal?: number;
  reflect?: number; // fraction of damage returned to attacking units
  shield?: number; // remaining absorb pool (mutated)
  hot?: number; // heal per second
  dot?: number; // damage per second (magic, ignores armor)
  stun?: boolean;
  fear?: boolean; // forced retreat toward own fountain
  echoSpell?: boolean; // next non-ult spell casts twice
  cleaveArc?: number; // attacks hit all units in arc (radians), e.g. colossus
  scale?: number; // visual size multiplier
  blinkStrike?: boolean; // attacks teleport hero to target
  plagueSpread?: boolean; // units dying with dots pass them to neighbors
  auraDps?: number; // burn aura around hero
  auraR?: number;
  drainDps?: number; // life drain aura (heals hero)
  drainR?: number;
  theme?: string; // render hint
  // --- engine additions
  root?: boolean; // cannot move
  disarm?: boolean; // cannot make basic attacks
  blind?: boolean; // basic attacks miss
  from?: number; // player id that inflicted it
  blinkR?: number; // blinkStrike: how far an attack may jump
  reachAdd?: number; // extra attack reach px
  haste?: number; // cooldowns run this much faster
  ext?: number; // seconds kills have already added to it
  drainHeal?: number; // share of drained damage returned as health
  echoArrow?: number; // each shot is followed by a phantom arrow for this damage share
  strikeDot?: number; // basic attacks poison for this dps
  knock?: number; // basic attacks shove this far (px)
  burst?: { dmg: number; pct: number; r: number; soaked: number }; // shield that explodes when it breaks or fades
}

export interface ItemState {
  defId: string;
  readyAt: number; // for actives / proc cooldowns
  counter: number; // for "every Nth hit" procs
  used: boolean;   // for one-time effects (phoenix revive)
  boughtAt: number; // game time of purchase — basics undo at full price for a short window
}

export interface HeroState {
  mob?: number; mobAt?: number; // monsters pressing in (tanks and bruisers hit harder in the thick of it)
  led?: boolean; // 3 against 3: a tank or bruiser of the own side stands near
  defId: string;
  team: TeamId;
  player: number; // owning player's global id
  pos: Vec;
  facing: number; // -1 left, 1 right (legacy; prefer ang)
  ang: number; // facing in radians, 0 = toward +y, positive toward +x
  speed: number; // current ground speed px/s (view: run cycle)
  r: number; // body radius px
  swing: { t0: number; hitAt: number; end: number; target: number; n: number; hit?: boolean } | null; // basic attack in progress; n alternates attack1/attack2
  cast: { slot: number; ab: string; t0: number; hitAt: number; end: number; aim: Vec; fired?: boolean; mana?: number; gold?: number } | null; // ability wind-up/recovery
  motion: { kind: 'leap' | 'dash' | 'knock'; from: Vec; to: Vec; t0: number; t1: number; h: number; ab?: string } | null; // h = arc height px
  recallAt: number; // >0 while channelling recall: game time it completes
  recallReadyAt: number;
  level: number;
  xp: number;
  ranks: number[]; // skill rank per slot (0..5; 0 = unlearned). Ult ranks at 6/11/16.
  skillPoints: number; // unspent points to raise abilities
  hp: number;
  mana: number;
  bonus: { str: number; agi: number; int: number; dmg: number; armor: number; hp?: number }; // from War Council training
  items: (ItemState | null)[];
  tomes?: Record<Attr, number>; // tomes read, by attribute (their points are part of `bonus`)
  loadout: string[]; // 4 ability ids: slots 0,1,2 + ult
  cds: number[]; // ready-at times, len 4
  buffs: Buff[];
  dead: boolean;
  respawnAt: number;
  attackReadyAt: number;
  attackAnimT: number; // for render lunge
  attackTarget: number; // unit id ordered by the player, -1 none; hero ids are encoded as -(player + 2) in the Clash
  channel: { ability: string; until: number; startY: number } | null;
  // computed each step (derived stats cache)
  d: HeroDerived;
  // proc bookkeeping
  blockReadyAt: number;
  kills: number;
  // --- engine additions
  tpAt?: number; // game time of the last teleport (recall, respawn, blink, Clash): snap to pos, do not interpolate
  castTarget?: number; // encoded target of a targeted ability in progress
  echoes?: { slot: number; ab: string; at: number; aim: Vec; power: number; target: number }[]; // spells about to repeat themselves
  dash?: { hits: number[]; kills: number; last: Vec }; // line-dash bookkeeping
  chainN?: number; chainAt?: number; // multikill chain
  anchor?: Vec | null; // where an idle champion returns to after a skirmish
  steered?: boolean; // last moved by keyboard
  swingN?: number;
  spellN?: number; // spells cast (Infinite Folio)
  home?: Vec | null; // lane position to return to after the Clash
  acc?: number; accAt?: number; accBy?: string; // small ticks gathered into one dmg event
  boons: string[]; // taken so far (data/boons.ts)
  offer: string[] | null; // three to choose from
  owed: number; // choices still open
  abs?: (AbilityDef | null)[]; // per slot: the ability as his boons have changed it
  tricks?: Record<string, AbilityDef>; // the ones among them that do more than their kind does
  back?: number[]; // seconds won back on the present cooldown, per slot
  stormAt?: number; windAt?: number; sipAt?: number; sipN?: number; // clocks of Storm in the Blood, Second Wind and leeching spells
}

export interface HeroDerived {
  str: number;
  agi: number;
  int: number;
  maxHp: number;
  maxMana: number;
  hpRegen: number;
  manaRegen: number;
  dmg: number;
  atkInterval: number;
  armor: number;
  sp: number; // spell power
  spellAmp: number; // final multiplier on ability damage
  ms: number;
  range: number;
  dodge: number;
  lifesteal: number;
  cdr: number;
  scale: number;
  crit?: number; // chance of a critical basic attack
  cleaveArc?: number; // radians hit by every basic attack (0 = one target)
}

// ---------------------------------------------------------------------- units

export type UnitSpecial =
  | 'cutpurse' // castle hits also steal gold
  | 'pack'     // +dmg per nearby wolf
  | 'explode'  // detonates on death (hits hero + summons)
  | 'healer'   // heals lowest-hp allied unit
  | 'banner'   // aura: nearby allies +dmg +speed
  | 'chill'    // aura: slows hero attack/move
  | 'harass'   // shoots the hero at range while marching
  | 'necro'    // raises skeletons from nearby allied deaths
  | 'siege'    // multiplied damage vs castle
  | 'wyvern'   // AoE acid spit at hero/summons
  | 'avatar'   // boss: AoE slam + fear roar
  | 'boss';    // The Siege — neutral lane-invader that batters the besieged keep

export interface UnitDef {
  id: string;
  name: string;
  tier: 1 | 2 | 3;
  legendary?: boolean;
  neutral?: boolean; // wildlife — never appears in the barracks
  bounty?: number; // explicit bounty override (wildlife)
  cost: number;
  income: number;
  hp: number;
  dmg: number;
  speed: number;
  range: number; // attack range (vs hero/summons/castle)
  flying?: boolean; // 35% of hero attacks miss; immune to walls' chip
  spellResist?: number; // fraction of magic damage ignored
  special?: UnitSpecial;
  trait: string; // one-line description for cards
  pal: { a: string; b: string; c: string }; // sprite palette
}

export interface UnitState {
  id: number;
  defId: string;
  lane: TeamId; // lane it marches in == team that must defend it
  owner: TeamId; // sender
  pos: Vec;
  ang: number; // facing, same convention as heroes
  speed: number; // current ground speed px/s
  r: number; // body radius px
  kx: number; ky: number; // knockback velocity px/s, decays
  airT0: number; // when it left the ground (with airborneUntil)
  swingAt: number; hitAt: number; // current attack: start and impact time (0 = none)
  act: { kind: string; t0: number; hitAt: number; end: number; done?: boolean; dx?: number; dy?: number; v?: number } | null; // special move in progress (smash, spit, slam, ram, roar, raise, heal)
  bornAt: number;
  levy?: boolean; // free drum levy: flat small bounty
  hp: number;
  maxHp: number;
  slowUntil: number;
  slowPct: number;
  ccUntil: number; // stun / root / airborne
  airborneUntil: number;
  fearUntil: number;
  confuseUntil: number;
  missUntil: number; // blinded: attacks fail
  disarmUntil: number; // cannot attack (still marches)
  dots: { dps: number; until: number; by?: string; player?: number; n?: number }[]; // n = stacks
  dmgBuffPct: number; // from banner aura (recomputed)
  spdBuffPct: number;
  attackReadyAt: number;
  specialReadyAt: number; // healer / wyvern / avatar timers
  raisedCount: number; // necro
  raised: boolean; // is a raised skeleton (reduced bounty)
  roared: boolean; // avatar one-time fear
  state: 'march' | 'castle';
  bob: number; // render phase
  player?: number; // sending player's id (bounty steal attribution)
  wild?: boolean; // neutral wildlife — wanders, doesn't besiege the castle
  wanderAt?: number; // next time a wild creep repicks a heading
  wanderDir?: Vec;
  despawnAt?: number; // wild creeps that go unhunted eventually leave
  // --- engine additions (bookkeeping; the view may ignore all of it)
  tgt?: number; // fighting: 0 nothing, -1 the keep, -(player + 2) a champion, > 0 a summon, tower or monster id
  swT?: number; // target of the swing in progress
  struck?: boolean; // the swing in progress has landed
  fly?: boolean;
  mass?: number;
  pow?: number; // damage multiplier (Horde Fury, Twilight)
  pace?: number; // marching speed in step with its warband, px/s
  engaged?: boolean; // has met the enemy: marches at its own speed from now on
  chase?: number; // seconds spent chasing without landing a blow
  leashUntil?: number;
  markUntil?: number; markPct?: number; // branded: takes extra damage
  rallyUntil?: number;
  kby?: number; // player who last shoved it
  shoveBy?: string;
  corpses?: Vec[]; // necro: what it can raise
  acc?: number; accAt?: number; accBy?: string; accPl?: number; accSpell?: boolean; // small ticks gathered into one dmg event
  confuseMul?: number;
  spill?: number; // grub: coins already spilled
  leaked?: boolean; // has reached the wall once
  rushAt?: number; // titan: next charge
}

// ----------------------------------------------------------------------- towers

export type TowerKind = 'ballista' | 'splinter' | 'frost' | 'tar' | 'tempest' | 'flame' | 'citadel';

export interface TowerState {
  id: number;
  kind: TowerKind;
  lane: TeamId; // the lane it stands in (== the team that built it)
  player: number;
  pos: Vec;
  r: number; // blocking radius (units path around this)
  hp: number;
  maxHp: number;
  baseDmg: number; // scaled live by the owner's items + training at fire time
  baseRange: number;
  fireRate: number; // seconds between shots
  splash: number; // 0 = single target; >0 = AoE radius
  bonusAir: number; // extra damage fraction vs flyers (anti-air)
  aura: boolean; // continuously slows everything in range (no projectile)
  dot: number; // burn applied on hit/aura
  slow: number; // fraction
  attackReadyAt: number;
  until: number; // Infinity for permanent
  born: number;
  theme: AbilityTheme;
  // --- engine additions
  slot?: number; // ability slot that built it
  shotAt?: number; shotTo?: Vec; shotId?: number; // last shot: when, where, at which monster
  overUntil?: number; // overcharged until
  arena?: boolean; // a field turret in the Clash
}

// ----------------------------------------------------------------------- runes

export interface RuneState {
  id: number;
  kind: 'bounty' | 'haste' | 'power';
  lane: TeamId;
  pos: Vec;
  until: number;
  born: number;
}

// ----------------------------------------------------------------- telegraphs
export interface Telegraph {
  id: number;
  shape: 'circle' | 'cone' | 'line' | 'ring';
  pos: Vec; ang: number; // cone/line direction
  r: number; // circle/cone radius, line length, ring outer radius
  w: number; // cone half-angle (rad), line half-width, ring inner radius
  t0: number; t1: number; // appears, lands
  lane: TeamId; // the lane whose defenders it threatens
  src: string; // unit def id + ':' + move, e.g. 'ogre:smash'
  unit: number;
}

// -------------------------------------------------------------------- summons

export type SummonKind = 'owl' | 'knight' | 'snapper' | 'decoy';

export interface SummonState {
  id: number;
  kind: SummonKind;
  owner: TeamId; // defends owner's lane
  pos: Vec;
  hp: number;
  maxHp: number;
  dmg: number;
  range: number;
  speed: number; // 0 = static
  until: number;
  attackReadyAt: number;
  theme: AbilityTheme;
  player?: number; // owning player's id
  // --- engine additions
  ang?: number; r?: number; mv?: number; // facing, body radius, current ground speed
  swingAt?: number; hitAt?: number; swT?: number; // attack in progress
  born?: number;
  ab?: string; // ability or item id that called it
  p?: Record<string, number>;
  arena?: boolean;
}

// ---------------------------------------------------------------- projectiles

export interface Projectile {
  id: number;
  owner: TeamId; // hero's team; hits units marching in that team's lane
  pos: Vec;
  vel: Vec;
  r: number; // hit radius
  dmg: number;
  kind: 'phys' | 'magic';
  pierce: boolean;
  explodeR: number;
  explodeDmg: number;
  dragX: number; // pull hit units this many px toward hero x (briarlash)
  slowPct: number;
  slowDur: number;
  dotDps: number; // poison on hit
  dotDur: number;
  knock: number; // shove hit units along the projectile's direction
  hitIds: number[];
  boomerang: 0 | 1 | 2; // 0 no, 1 outbound, 2 returning
  origin: Vec;
  maxDist: number;
  targetUnit: number; // homing autoattack arrows: unit id or -1
  theme: AbilityTheme;
  ab: string; // ability id, 'attack:<heroId>' or 'tower:<kind>' - the view picks visuals from this
  z?: number; // height px
  ignite: number; // dps applied as dot on hit (skyfire)
  player?: number; // owning player's id
  towerShot?: boolean; // fired by a tower — pays reduced bounty
  // --- engine additions
  basic?: boolean; // a champion's basic attack
  crit?: boolean;
  ramp?: number; rampMax?: number; // +damage per body already pierced
  healHit?: number; // health returned to the caster per body hit
  arena?: boolean;
}

// ---------------------------------------------------------------------- zones

export type ZoneKind =
  | 'burn' | 'gravity' | 'root' | 'pollen' | 'banner' | 'spore'
  | 'collapse' | 'wall' | 'tempest' | 'blackhole' | 'starfall' | 'beamfire'
  | 'anvil' | 'sanctify' | 'smog' | 'rattide' | 'storm';

export interface Zone {
  id: number;
  kind: ZoneKind;
  owner: TeamId; // affects units in owner's lane
  pos: Vec;
  r: number;
  until: number;
  nextTick: number;
  p: Record<string, number>;
  theme: AbilityTheme;
  ab: string; // ability id that made it
  born: number;
  applied?: boolean; // one-shot zones (root, pollen)
  player?: number; // owning player's id
  arena?: boolean; // lies in the Clash arena
}

// --------------------------------------------------------------------- events

export type GameEvent =
  | { t: 'dmg'; pos: Vec; amount: number; kind: 'phys' | 'magic'; target: 'unit' | 'hero' | 'castle' | 'summon'; team: TeamId; id?: number; by?: string; crit?: boolean; player?: number; max?: number; tick?: boolean } // id: unit id or player id; by: ability/item id or 'attack'; player: whose blow it was; max: the victim's full health; tick: the sum of many small ones (poison, fire)
  | { t: 'death'; pos: Vec; defId: string; tier: number; lane: TeamId; id: number; ang: number; launched?: Vec; by?: string; player?: number } // launched: velocity px/s for a flung body
  | { t: 'castStart'; team: TeamId; player: number; abId: string; pos: Vec; aim: Vec; hitIn: number; ult: boolean } // wind-up begins
  | { t: 'cast'; team: TeamId; player: number; abId: string; pos: Vec; aim: Vec; ult: boolean } // effect fires
  | { t: 'boonOffer'; team: TeamId; player: number } // three boons to choose from
  | { t: 'boon'; team: TeamId; player: number; id: string; pos: Vec } // one was taken
  | { t: 'castBroken'; team: TeamId; player: number; abId: string; pos: Vec; ult: boolean; horn: boolean } // knocked out of the wind-up, nothing fires. horn: the Clash began or ended
  | { t: 'swing'; player: number; n: number; hitIn: number } | { t: 'hit'; player: number; id: number; pos: Vec; ranged: boolean; crit?: boolean } // hero basic attack
  | { t: 'uswing'; id: number; hitIn: number } | { t: 'uact'; id: number; kind: string; hitIn: number; end: number }
  | { t: 'land'; player: number; pos: Vec; ab?: string }
  | { t: 'telegraph'; tg: Telegraph } | { t: 'telegraphHit'; tg: Telegraph; hits: number }
  | { t: 'impact'; pos: Vec; r: number; theme: AbilityTheme; kind: string; ang?: number; arc?: number; to?: Vec; ab?: string; player?: number } // ab: ability/item/unit id responsible
  | { t: 'send'; team: TeamId; defId: string }
  | { t: 'spawn'; pos: Vec; lane: TeamId; defId: string; id: number }
  | { t: 'drum'; n: number } // income + march
  | { t: 'march'; lane: TeamId; ids: string[]; levy: boolean } // the warband that just set out
  | { t: 'grub'; lane: TeamId; pos: Vec } | { t: 'grubCoins'; pos: Vec; amount: number }
  | { t: 'recall'; player: number; phase: 'start' | 'done' | 'cancel'; pos: Vec }
  | { t: 'multikill'; player: number; count: number }
  | { t: 'income'; team: TeamId; amount: number; player?: number }
  | { t: 'gold'; team: TeamId; amount: number; pos?: Vec; player?: number }
  | { t: 'levelup'; team: TeamId; level: number; pos: Vec; player?: number }
  | { t: 'skillup'; team: TeamId; player: number; slot: number; rank: number; pos: Vec }
  | { t: 'forge'; team: TeamId; itemId: string; player?: number }
  | { t: 'buy'; team: TeamId; itemId: string }
  | { t: 'tome'; team: TeamId; player: number; attr: Attr; gain: number; count: number }
  | { t: 'sell'; team: TeamId; player: number; itemId: string; refund: number }
  | { t: 'castleHit'; team: TeamId; amount: number }
  | { t: 'castleShot'; team: TeamId; from: Vec; to: Vec }
  | { t: 'volley'; team: TeamId }
  | { t: 'repair'; team: TeamId }
  | { t: 'upgrade'; team: TeamId; level: number }
  | { t: 'heroDeath'; team: TeamId; pos: Vec }
  | { t: 'heroSpawn'; team: TeamId; pos: Vec }
  | { t: 'underdog'; team: TeamId; on: boolean }
  | { t: 'twilight'; level: number }
  | { t: 'deny'; team: TeamId; player: number; msg: string }
  | { t: 'tower'; team: TeamId; player: number; kind: import('./types').TowerKind; pos: Vec }
  | { t: 'rune'; kind: 'bounty' | 'haste' | 'power'; pos: Vec; lane: TeamId }
  | { t: 'runeGet'; team: TeamId; player: number; kind: 'bounty' | 'haste' | 'power'; pos: Vec }
  | { t: 'forgeMastery'; team: TeamId; count: number; complete: boolean }
  | { t: 'clashWarn'; secs: number }
  | { t: 'clashStart' }
  | { t: 'clashKO'; team: TeamId; pos: Vec; by: TeamId; victim: number; player: number } // by = the team that scores; player = who struck the last blow, -1 if nobody did
  | { t: 'clashEnd'; winner: TeamId | -1 }
  | { t: 'bossWarn'; lane: TeamId; secs: number }
  | { t: 'bossSpawn'; lane: TeamId; pos: Vec; num: number }
  | { t: 'bossSlain'; team: TeamId; pos: Vec; gold: number }
  | { t: 'bossBreach'; team: TeamId; pos: Vec; amount: number }
  | { t: 'proc'; pos: Vec; itemId: string; targets?: Vec[] }
  | { t: 'win'; team: TeamId };

// ---------------------------------------------------------------------- input

export interface TeamInput {
  move: Vec; // -1..1 each axis (keyboard fallback; overrides moveTo while held)
  moveTo: Vec | null; // click-to-move order; engine walks the hero there
  aim: Vec; // map coords
  attackTarget: number; // unit id to chase, -1 none (clash: -(player+2))
  attackMove: boolean; // moveTo is an attack-move
  stop: boolean; // edge-triggered: cancel orders
  recall: boolean; // edge-triggered
  autoAttack: boolean; // acquire targets while standing or moving (true by default)
  cast: boolean[]; // len 4, edge-triggered (consumed by engine)
  useItem: boolean[]; // len 6
}

// ----------------------------------------------------------------------- team

export interface TeamStats {
  kills: number;
  sent: number;
  goldEarned: number;
  dmgToCastle: number;
  incomeGained: number;
  leaks: number; // units that reached own castle
  peakIncome: number;
}

/** One commander: a hero, a wallet, a barracks. Human or AI. */
export interface PlayerState {
  id: number; // global index across both teams
  team: TeamId;
  name: string;
  human: boolean;
  gold: number;
  income: number;
  baseLevel: 1 | 2 | 3; // personal keep tier (send unlocks + own gate speed)
  sendQueue: string[]; // marches on the next drum; public knowledge
  nextSpawnAt: number;
  stock: Record<string, number>; // muster stock per monster id
  stockAt: Record<string, number>; // game time the next one arrives (Infinity when full)
  council: { might: number; arms: number; guard: number; plating: number; fury: number }; // War Council ranks
  repairReadyAt: number;
  repairCount: number;
  hero: HeroState;
  input: TeamInput;
  ai: AiState | null;
  stats: TeamStats;
}

export interface AiState {
  nextThinkAt: number;
  strategy: string;
  strategyUntil: number;
  thinkInterval: number;
  aimJitter: number;
  priceMult: number; // self-handicap for easy AI
  ultThreshold: number; // gold value of wave required to ult
  burstSaving: boolean;
  lastBuyAt: number;
  buildIndex: number; // pointer into the item build order
  retreatPct: number; // hp fraction at which the AI hero falls back
  sendMult: number; // send-budget efficiency
  // --- engine additions
  macroAt?: number;
  react?: number; dodge?: number; skip?: number;
  dodgeId?: number; dodgeOk?: boolean; dodgeAt?: number; // telegraph being judged
  goal?: string; // masterwork being built
  goalIdx?: number;
  mood?: number; // -1 cautious .. 1 greedy: gives each commander a temperament
  greed?: number; // sim experiments: scales the send budget
  plan?: string; // sim experiments: 'horde' = never an item, 'horde:6' = none before 6:00, 'forge:4' = nothing but items before 4:00
  strafe?: number; strafeAt?: number;
  pushAt?: number; // next deliberate push
  pushUntil?: number;
  rest?: boolean; // walking home to heal
  spent?: { send: number; item: number; council: number; keep: number }; // ledger behind its budget shares
  deaths?: number; wasDead?: boolean;
  look?: string; // sim experiments: forces a playstyle
  boonAt?: number; // when it has thought about its three boons
  whim?: boolean; // sim experiments: boons by the dice alone
}

export interface TeamState {
  id: TeamId;
  name: string;
  castleHp: number;
  castleMaxHp: number;
  castleShotAt: number;
  volleyAt: number;
  maxKeep: 1 | 2 | 3; // highest player tier — drives castle archers + visuals
  underdog: boolean;
  lastStand: boolean;
  forgeMastery: number; // # of distinct forged recipes the team has made
  forgeComplete: boolean; // all recipes forged — the Forgemaster's Favor is active
  players: PlayerState[];
}

// ----------------------------------------------------------------------- game

export interface GameState {
  t: number;
  over: boolean;
  winner: TeamId | -1;
  teams: [TeamState, TeamState];
  units: UnitState[];
  projectiles: Projectile[];
  zones: Zone[];
  summons: SummonState[];
  telegraphs: Telegraph[];
  drumAt: number; // next War Drum
  boonsOff?: boolean; // the tutorial keeps them out of the way
  levyAt: number; // the free levies march halfway between two drums
  drumNum: number;
  nextGrubAt: number;
  towers: TowerState[];
  runes: RuneState[];
  towerVersion: [number, number]; // bumped per lane when towers change → flow rebuild
  nextWildAt: [number, number]; // next wild-creep spawn per lane
  nextRuneAt: number;
  // The Clash — periodic arena PvP
  clashPhase: 'none' | 'warn' | 'active';
  clashUntil: number; // end time of the current phase
  nextClashAt: number;
  clashScore: [number, number]; // KOs scored by each team this clash
  clashNum: number;
  // The Siege — a neutral boss periodically marches on the leading keep's lane
  bossPhase: 'none' | 'warn' | 'active';
  bossUntil: number; // end time of the warn countdown
  nextBossAt: number;
  bossNum: number;
  bossLane: TeamId | -1; // the lane (team) currently besieged, -1 when idle
  bossId: number; // unit id of the active boss, -1 when none
  long?: boolean; // a long war: strong keeps, a late Twilight
  twilightLevel: number;
  nextTwilightAt: number;
  events: GameEvent[];
  nextId: number;
  rng: () => number;
  // discovered forged items this match (for the riddle book), per team
  discovered: [string[], string[]];
  // --- engine additions
  tick?: number; // steps simulated
  muster?: { at: number; lane: TeamId; owner: TeamId; defId: string; x: number; player: number; levy: boolean; pace: number }[]; // bodies still marching out of the gate
}
