// ---------------------------------------------------------------------------
// Boons: at levels 4, 8 and 12 a champion chooses one of three.
// Two of the three change his own abilities, the third is a gift of the Vale that anybody may be offered.
//
// An ability's boon is a change to its numbers (see the list at the top of heroes.ts):
//   m   multiplies a parameter      a   adds to it (a parameter the ability did not have starts at 0, so it can learn new tricks)
//   cd  multiplies the cooldown
// and a few tricks that work for any ability:
//   again          strikes once more half a second later, at this share of its strength
//   killCd         every kill by it takes this many seconds off its cooldown (at most 45% of it per cast)
//   killDur        every kill while it lasts makes it last this much longer (killMax seconds at most)
//   guard          casting it raises a shield worth this share of the champion's health for 4 s
//   rush           casting it quickens stride and blows by this share for 3 s
//   leech          this share of its damage comes back as health
//   brand          whatever it hits takes this much more damage from everything for 3 s
//   chill          whatever it hits is slowed by this share for 1.5 s
// ---------------------------------------------------------------------------

import type { AbilityDef } from '../types';
import { ABILITY_BY_ID } from './heroes';

export interface BoonDef {
  id: string; ab: string; // '' = a gift of the Vale
  name: string; text: string;
  m?: Record<string, number>; a?: Record<string, number>; cd?: number;
  icon: string; // an ability, or for a gift the picture of an item
}
type Change = Pick<BoonDef, 'm' | 'a' | 'cd'>;

const OF: Record<string, [string, string, Change][]> = {
  // ------------------------------------------------------------ Ser Baldric
  shieldbreaker: [
    ['Wide as a Gate', 'The cleave goes all the way round him.', { m: { arc: 2.86 } }],
    ['Siegebreaker', 'Another +35% damage to Tier 2 and bigger. Every kill takes 0.5 s off its cooldown.', { a: { tierBonus: 0.35, killCd: 0.5 } }],
  ],
  oathstrike: [
    ['The Whole Truth', 'The ground around the target takes the full blow, over a wider circle.', { m: { quake: 2, quakeR: 1.25 } }],
    ['Sworn Enemy', 'The brand makes it take 55% more instead of 20%, and lasts 8 s.', { a: { mark: 0.35, markDur: 3 } }],
  ],
  rampart: [
    ['No Way Through', 'It hits 40% harder and knocks the weapons out of their hands for 2 s.', { a: { disarm: 2 }, m: { dmg: 1.4, lvl: 1.4, ad: 1.4 } }],
    ['Shield Wall', 'It raises a shield worth 24% of his health as well.', { a: { guard: 0.24 } }],
  ],
  bannervale: [
    ['The Old Colours', 'What the banner gives to blades beside it is more than doubled.', { m: { allyDmg: 2.5 } }],
    ['Planted Deep', 'It stands 5 s longer and covers a third more ground.', { a: { dur: 5 }, m: { r: 1.33 } }],
  ],
  aegisdawn: [
    ['Sunburst', 'The burst at the end is 80% stronger and reaches 40% further.', { m: { burst: 1.8, burstLvl: 1.8, burstPct: 1.6, burstR: 1.4 } }],
    ['Unbroken', 'The shield is 60% thicker and throws half of every blow back.', { m: { shield: 1.6, shieldLvl: 1.6, reflect: 1.5 } }],
  ],
  vigor: [
    ['Marching Hymn', 'Stride and sword stay quick for three times as long, the sword quicker still.', { m: { dur: 3, asPct: 1.8 } }],
    ['Laying On of Hands', 'It heals 80% more, and friends beside him share in it.', { m: { heal: 1.8, healLvl: 1.8 }, a: { allyR: 340 } }],
  ],
  colossus: [
    ['Noon Without End', 'The giant walks for 10 s longer.', { a: { dur: 10 } }],
    ['Tall Tales', 'Every kill as a giant keeps him one a second longer, up to 15 s.', { a: { killDur: 1, killMax: 15 } }],
  ],

  // ---------------------------------------------------------------- Gorvana
  magmamaul: [
    ['The Mountain Remembers', 'The magma spreads wider and burns twice as long.', { m: { zoneDur: 2, zoneR: 1.2 } }],
    ['Roof Comes Down', 'It hits 15% harder and stuns for 1 s.', { a: { stun: 1 }, m: { dmg: 1.15, lvl: 1.15, ad: 1.15 } }],
  ],
  twinfang: [
    ['Third Fang', 'She throws a third axe.', { a: { count: 1 }, m: { spread: 1.5 } }],
    ['Red-Hot Edges', 'The axes set what they bite alight for 3 s.', { a: { dot: 11, dotLvl: 1.1, dotDur: 3 } }],
  ],
  cinderroar: [
    ['Louder', 'It carries a quarter further, and they run for 0.5 s more.', { m: { r: 1.25 }, a: { fear: 0.5 } }],
    ['Mother of Cinders', 'The sparks burn twice as hot.', { m: { dot: 2, dotLvl: 2 } }],
  ],
  tailsweep: [
    ['Restless Tail', 'Its cooldown is half as long.', { cd: 0.5 }],
    ['Battering Ram', 'It hits 40% harder and hurls them 60% further.', { m: { dmg: 1.4, lvl: 1.4, ad: 1.4, knock: 1.6 } }],
  ],
  emberhide: [
    ['Forge-Hot', 'The heat reaches 40% further and burns a quarter hotter.', { m: { auraR: 1.4, auraDps: 1.25, auraLvl: 1.25 } }],
    ['Fed by Fire', 'Every kill keeps it burning 0.4 s longer, up to 6 s.', { a: { killDur: 0.4, killMax: 6 } }],
  ],
  dragonblood: [
    ['Thicker Than Water', 'Her blows drink for more than three times as long.', { m: { dur: 3.2 } }],
    ['Boiling Point', 'While it lasts her blows also land 60% harder.', { a: { dmgPct: 0.6 } }],
  ],
  wyrmfire: [
    ['Wings Spread Wide', 'The river of fire is 60% wider, burns a seventh hotter and pushes harder.', { m: { width: 1.6, push: 1.3, dps: 1.14, dpsLvl: 1.14 } }],
    ['Slag and Ash', 'What it touches burns 80% hotter, and for 9 s.', { m: { igniteDur: 3, igniteDps: 1.8 } }],
  ],

  // ---------------------------------------------------------------- Thrainn
  anvilfall: [
    ['Aftershock', 'The ground strikes once more half a second later, at 36% strength.', { a: { again: 0.36 } }],
    ['Heavier Still', 'It stuns for 1.2 s longer.', { a: { stun: 1.2 } }],
  ],
  hammerwave: [
    ['Rolling Thunder', 'Three waves fan out instead of one, each a little more than half as strong.', { m: { dmg: 0.58, lvl: 0.58, ad: 0.58 }, a: { count: 3, spread: 0.5 } }],
    ['Breakwater', 'It hits 15% harder, shoves 30% further, and slows by 45% for 2.5 s.', { a: { slow: 0.45, slowDur: 2.5 }, m: { knock: 1.3, dmg: 1.15, lvl: 1.15, ad: 1.15 } }],
  ],
  chains: [
    ['Short Links', 'The chains hold for 0.9 s longer.', { a: { root: 0.9, dur: 0.9 } }],
    ['Weight of the Mountain', 'Whatever they hold takes 18% more damage from everything.', { a: { brand: 0.18 } }],
  ],
  seismicrift: [
    ['Open Wound', 'It stays open 4 s longer and cuts 40% deeper.', { a: { dur: 4 }, m: { dps: 1.4, dpsLvl: 1.4 } }],
    ['From Wall to Wall', 'It is two thirds longer and throws them higher.', { m: { len: 1.65 }, a: { air: 0.4 } }],
  ],
  runeward: [
    ['Living Stone', 'The skin of stone throws 90% of every blow back.', { a: { reflect: 0.9 } }],
    ['Deep Runes', 'The shield is more than twice as thick and lasts 3 s longer.', { m: { shield: 2.2, shieldLvl: 2.2 }, a: { dur: 3 } }],
  ],
  forgeheart: [
    ['Bellows', 'The hammer also falls twice as fast.', { a: { asPct: 1 } }],
    ['White Heat', 'It hardly ever goes out: 8 s longer, and 20% hotter.', { a: { dur: 8, dmgPct: 0.2 } }],
  ],
  anvilofages: [
    ['Answered Twice', 'A second, smaller anvil falls on the same spot.', { a: { again: 0.72 } }],
    ['Everlasting Runes', 'The grinding field stays 6 s longer and grinds more than twice as hard.', { a: { fieldDur: 6 }, m: { fieldDps: 2.3 } }],
  ],

  // ----------------------------------------------------------------- Joruun
  thunderfist: [
    ['Forked', 'The lightning jumps to eight neighbours instead of three.', { a: { arcs: 5 }, m: { arcR: 1.3 } }],
    ['Conductor', 'Every jump strikes as hard as the punch itself.', { m: { arcPct: 2.1 } }],
  ],
  stormhurl: [
    ['Bigger Rock', 'The explosion is 20% stronger and reaches 40% further.', { m: { explodeR: 1.4, explodeDmg: 1.2, explodeLvl: 1.2 } }],
    ['Bowling', 'The boulder ploughs straight through and bursts where he aimed it.', { a: { pierce: 1, atAim: 1 } }],
  ],
  staticfield: [
    ['Overcharge', 'The lightning finds somebody nearly twice as often.', { m: { zapEvery: 0.55 } }],
    ['Grounded', 'It slows by another 15% and stays 1.4 s longer.', { a: { slow: 0.15, dur: 1.4 } }],
  ],
  galeclap: [
    ['Standing Ovation', 'He claps a second time at 65% strength.', { a: { again: 0.65 } }],
    ['Off Their Feet', 'It hits a quarter harder and throws them into the air for 0.8 s.', { a: { air: 0.8 }, m: { dmg: 1.25, lvl: 1.25, ad: 1.25 } }],
  ],
  chargedhide: [
    ['Live Wire', 'It also crackles at everything within 5 m.', { a: { auraDps: 11, auraLvl: 1.4, auraR: 135 } }],
    ['Discharge', 'It throws three times as much of every blow back.', { m: { reflect: 3 } }],
  ],
  stormheart: [
    ['Swallow It Whole', 'His fists also fall 75% faster and land 15% harder.', { a: { asPct: 0.75, dmgPct: 0.15 } }],
    ['Second Helping', 'Its cooldown is two fifths shorter, and while it lasts his blows drink a fifth of what they do.', { cd: 0.6, a: { lifesteal: 0.2 } }],
  ],
  openskywrath: [
    ['The Sky Is Not Done', 'Eight more bolts.', { a: { count: 8 } }],
    ['Thunderstruck', 'Every bolt hits a third harder in a wider circle, and stuns for 0.6 s longer.', { a: { stun: 0.6 }, m: { hitR: 1.35, dmg: 1.33, lvl: 1.33, ad: 1.33 } }],
  ],

  // ----------------------------------------------------------------- Tarvek
  ballista: [
    ['Twin-Strung', 'Ballistas shoot a third faster.', { m: { fireRate: 0.75 } }],
    ['Watchtowers', 'Ballistas see half again as far, hit 18% harder and stand up to 60% more.', { m: { towerRange: 1.5, towerHp: 1.6, towerDmg: 1.18 } }],
  ],
  splinter: [
    ['Barbed', 'Splinters hit 30% harder and slow by a third.', { a: { towerSlow: 0.33 }, m: { towerDmg: 1.3 } }],
    ['Quarry Stone', 'Splinters hit a third harder.', { m: { towerDmg: 1.45 } }],
  ],
  frostpylon: [
    ['Deep Frost', 'The ring slows by another 12% and bites 60% harder.', { a: { towerSlow: 0.12 }, m: { towerDmg: 1.6 } }],
    ['Long Winter', 'The ring is a third wider.', { m: { towerRange: 1.35 } }],
  ],
  tarpylon: [
    ['Boiling Tar', 'The tar burns five times as hot.', { m: { dot: 5 } }],
    ['Spring Flood', 'The ring is a third wider.', { m: { towerRange: 1.35 } }],
  ],
  tempestcoil: [
    ['Wide Coil', 'The lightning spreads 40% further.', { m: { splash: 1.4 } }],
    ['Storm Season', 'Coils strike a third faster.', { m: { fireRate: 0.75 } }],
  ],
  flamebattery: [
    ['Pitch and Sulphur', 'The pitch burns six times as hot.', { m: { dot: 6 } }],
    ['Bigger Barrel', 'The blast is a third wider and hits 10% harder.', { m: { splash: 1.33, towerDmg: 1.15 } }],
  ],
  citadel: [
    ['Second Gun Deck', 'The Citadel fires a quarter faster.', { m: { fireRate: 0.8 } }],
    ['Old Foundations', 'It stands up to 60% more, hits 15% harder and reaches a third further.', { m: { towerHp: 1.6, towerRange: 1.33, towerDmg: 1.15 } }],
  ],

  // ------------------------------------------------------------------ Sylri
  moonpiercer: [
    ['Gathering Light', 'It gains twice as much light from every body.', { m: { ramp: 2, rampMax: 1.5 } }],
    ['New Moon', 'Every kill takes 0.7 s off its cooldown.', { a: { killCd: 0.7 } }],
  ],
  twinshade: [
    ['Four Shadows', 'She looses a fourth arrow, and all of them hit 7% harder.', { a: { count: 1 }, m: { dmg: 1.07, lvl: 1.07, ad: 1.07 } }],
    ['Cold Shadows', 'The arrows hit a fifth harder and slow by 40% for 2 s.', { a: { slow: 0.4, slowDur: 2 }, m: { dmg: 1.2, lvl: 1.2, ad: 1.2 } }],
  ],
  thornsnare: [
    ['Briar Patch', 'The ring is a third wider.', { m: { r: 1.35 } }],
    ['Open Season', 'Whatever it holds takes 24% more damage from everything.', { a: { brand: 0.24 } }],
  ],
  veilstep: [
    ['A Better Lie', 'The double lasts 4 s longer and stands twice the beating.', { m: { decoyHp: 2.2 }, a: { decoyDur: 4 } }],
    ['Spiteful Shade', 'It bursts 65% harder, over a wider circle.', { m: { burst: 1.65, burstLvl: 1.65, burstR: 1.25 } }],
  ],
  whisperwind: [
    ['Second Voice', 'The phantom arrows hit twice as hard.', { m: { echoArrow: 1.9 } }],
    ['Following Wind', 'Every kill keeps the wind up 0.4 s longer, up to 6 s.', { a: { killDur: 0.4, killMax: 6 } }],
  ],
  sylvanmurmur: [
    ['Parliament', 'A third owl answers.', { a: { count: 1 } }],
    ['Old Feathers', 'The owls stay 11 s longer.', { a: { dur: 11 } }],
  ],
  starfall: [
    ['Meteor Season', 'Eight more stars.', { a: { count: 8 } }],
    ['Cold Heavens', 'The stars hit 12% harder and stun what they strike for 0.8 s.', { a: { stun: 0.8 }, m: { dmg: 1.12, lvl: 1.12, ad: 1.12 } }],
  ],

  // ------------------------------------------------------------------ Vyrel
  zephyrslash: [
    ['Thread the Needle', 'Every kill gives back 2 s more, and the cut goes 15% deeper.', { a: { refund: 2, refundMax: 5 }, m: { dmg: 1.15, lvl: 1.15, ad: 1.15 } }],
    ['Broad Wind', 'He cuts a path two fifths wider.', { m: { width: 1.4 } }],
  ],
  cycloneedge: [
    ['Riptide', 'It reaches a seventh further and drags them in twice as hard.', { m: { r: 1.14, pullIn: 2 } }],
    ['Once More', 'The blades come round again at 36% strength.', { a: { again: 0.36 } }],
  ],
  updraft: [
    ['Thin Air', 'They hang for 0.6 s longer, and the wind hits 80% harder.', { a: { air: 0.6 }, m: { dmg: 1.8, lvl: 1.8, ad: 1.8 } }],
    ['The Hard Part', 'The wind itself hits two and a half times as hard.', { m: { dmg: 2.5, lvl: 2.5, ad: 2.5 } }],
  ],
  windwall: [
    ['Howling Gale', 'The wall stands nearly three times as long.', { m: { dur: 2.8 } }],
    ['Razor Wind', 'It flays them three times as deep.', { m: { dps: 3, dpsLvl: 3 } }],
  ],
  tailwind: [
    ['Untouchable', 'His blades hit 16% harder, and another fifth of all blows miss him.', { a: { dodge: 0.2, dmgPct: 0.16 } }],
    ['Jetstream', 'It carries him for 3.5 s longer.', { a: { dur: 3.5 } }],
  ],
  slipstream: [
    ['Everywhere at Once', 'Every kill keeps it going 0.25 s longer, up to 4 s.', { a: { killDur: 0.25, killMax: 4 } }],
    ['Cut From Nowhere', 'His blades are also 25% faster.', { a: { asPct: 0.25 } }],
  ],
  tempest: [
    ['The Fifth Wind', 'The tornado is three quarters wider.', { m: { r: 1.75 } }],
    ['It Will Not Settle', 'It blows for 4.5 s longer.', { a: { dur: 4.5 } }],
  ],

  // --------------------------------------------------------------- Korrigan
  festeringfan: [
    ['Full Sleeve', 'He throws five knives instead of three.', { a: { count: 2 }, m: { spread: 1.3 } }],
    ['Gutter Brew', 'The poison bites twice as hard.', { m: { dot: 2, dotLvl: 2 } }],
  ],
  gutterlunge: [
    ['Mercy Killing', 'It opens anything below half health, and deeper than before.', { a: { execPct: 0.17, execute: 0.5 } }],
    ['Hit and Run', 'After it he runs and stabs 30% faster for 3 s.', { a: { rush: 0.3 } }],
  ],
  ratswarm: [
    ['More Rats', 'The swarm is a third wider.', { m: { r: 1.33 } }],
    ['Hungry Rats', 'They gnaw 40% faster.', { m: { dps: 1.4, dpsLvl: 1.4 } }],
  ],
  chokingsmog: [
    ['Vintage Air', 'The cloud hangs 3 s longer.', { a: { dur: 3 } }],
    ['Lung-Rot', 'It is more than twice as poisonous.', { m: { dps: 2.2, dpsLvl: 2.2 } }],
  ],
  verminskin: [
    ['Slippery', 'He also stabs two fifths faster, and another sixth of all blows find nothing.', { a: { dodge: 0.17, asPct: 0.4 } }],
    ['Scavenger', 'He heals five times as fast while it lasts.', { m: { hot: 5, hotLvl: 5 } }],
  ],
  plaguemonger: [
    ['Patient Zero', 'The knives drip two and a half times as strong.', { m: { strikeDot: 2.5, strikeDotLvl: 2.5 } }],
    ['House Calls', 'He also stabs a third faster.', { a: { asPct: 0.33 } }],
  ],
  thousandteeth: [
    ['Every Last One', 'The tide is 60% wider.', { m: { width: 1.6 } }],
    ['Royal Appetite', 'The tide bites a third harder, and 8% of it comes back as health.', { a: { leech: 0.08 }, m: { dps: 1.33, dpsLvl: 1.33 } }],
  ],

  // ----------------------------------------------------------------- Maelis
  riftbolt: [
    ['Wider Than It Looks', 'The explosion reaches a fifth further.', { m: { explodeR: 1.2 } }],
    ['The Road Ends Twice', 'A second shard follows at a fifth of its strength.', { a: { again: 0.2 } }],
  ],
  collapsingstar: [
    ['Heavier Star', 'It draws from a little further away, and a seventh harder.', { m: { r: 1.08, pull: 1.15 } }],
    ['Supernova', 'It goes out 13% more violently.', { m: { dmg: 1.13, lvl: 1.13 } }],
  ],
  nullcage: [
    ['Room for More', 'The pocket empties over a circle a fifth wider and tugs harder.', { m: { popR: 1.2, pull: 1.8 } }],
    ['What Was in the Pocket', 'It empties itself a third harder.', { m: { popDmg: 1.35, popLvl: 1.35 } }],
  ],
  gravitywell: [
    ['Deep Debt', 'It crushes a fifth harder.', { m: { dps: 1.2, dpsLvl: 1.2 } }],
    ['The Long Fall', 'It stays 0.7 s longer.', { a: { dur: 0.7 } }],
  ],
  astralecho: [
    ['Impatient', 'Its cooldown is a third shorter.', { cd: 0.67 }],
    ['Chorus of One', 'Both spells, first and echo, are 28% stronger.', { a: { spellAmp: 0.28 } }],
  ],
  voidsight: [
    ['Do Not Blink', 'He sees for 4 s longer.', { a: { dur: 4 } }],
    ['Everything at Once', 'His other cooldowns run 13% faster meanwhile.', { a: { haste: 0.13 } }],
  ],
  eventhorizon: [
    ['The Door Stays Open', 'It stays open for 1.8 s longer.', { a: { dur: 1.8 } }],
    ['Nothing Is Left', 'It closes with nearly twice the violence.', { m: { burst: 1.9, burstLvl: 1.9 } }],
  ],

  // --------------------------------------------------------------- Morrigan
  briarlash: [
    ['Longer Lash', 'It reaches and hauls 40% further and cuts a third wider.', { m: { maxDist: 1.4, drag: 1.4, r: 1.33 } }],
    ['Barbs', 'The cuts bleed for 3 s.', { a: { dot: 11, dotLvl: 1.3, dotDur: 3 } }],
  ],
  sporeburst: [
    ['Second Spring', 'The spores hang 60% longer.', { m: { dur: 1.6 } }],
    ['Bursting Ripe', 'The pod itself bursts 55% harder.', { m: { dmg: 1.55, lvl: 1.55 } }],
  ],
  strangleroots: [
    ['Deep Roots', 'The roots hold for 0.9 s longer.', { a: { root: 0.9, dur: 0.9 } }],
    ['Thirsty Roots', 'They squeeze a third harder, and 30% of it heals her.', { m: { dps: 1.35, dpsLvl: 1.35 }, a: { leech: 0.3 } }],
  ],
  pollendaze: [
    ['Overdose', 'The madness lasts 1.4 s longer.', { a: { confuse: 1.4 } }],
    ['Mean Drunks', 'They hit one another four times as hard instead of twice.', { m: { confuseDmg: 2 } }],
  ],
  lifebloom: [
    ['Full Bloom', 'The vines reach a fifth further and drink a seventh more.', { m: { drainR: 1.2, drainDps: 1.14, drainLvl: 1.14 } }],
    ['Perennial', 'They drink for 3.5 s longer.', { a: { dur: 3.5 } }],
  ],
  thornskin: [
    ['Every Rose', 'One and a half times every wound cuts back.', { a: { reflect: 0.9 } }],
    ['Rising Sap', 'Her spells bite another 25% deeper while it lasts.', { a: { spellAmp: 0.25 } }],
  ],
  gardenofteeth: [
    ['Fourth Seed', 'The garden grows a fourth pair of jaws, and all of them bite a little harder.', { a: { count: 1 }, m: { dmg: 1.125 } }],
    ['Overfed', 'The jaws bite about half again as hard and feed her twice as well.', { m: { dmg: 1.9, feed: 2 } }],
  ],

  // -------------------------------------------------------------- Seraphine
  aurumlance: [
    ['Duet', 'A second lance follows at a fifth of its strength.', { a: { again: 0.2 } }],
    ['Warm Light', 'It hits 5% harder and returns three times as much life.', { m: { healHit: 3, healHitLvl: 3, dmg: 1.05, lvl: 1.05 } }],
  ],
  censerburst: [
    ['Holy Smoke', 'The smoke hangs 1.1 s longer.', { a: { dur: 1.1 } }],
    ['A Harder Swing', 'The censer itself hits a quarter harder.', { m: { dmg: 1.25, lvl: 1.25 } }],
  ],
  choirchains: [
    ['Sing Along', 'Whatever it holds takes 10% more damage from everything.', { a: { brand: 0.1 } }],
    ['Every Verse', 'The hymn goes on for 0.8 s longer.', { a: { dur: 0.8 } }],
  ],
  sanctified: [
    ['Hallowed', 'It heals 30% more and covers a tenth more ground.', { m: { heal: 1.3, healLvl: 1.3, r: 1.1 } }],
    ['Cast Out', 'The light burns invaders a quarter harder.', { m: { dps: 1.25, dpsLvl: 1.25 } }],
  ],
  benediction: [
    ['Amen', 'The choir-shield is twice as thick.', { m: { shield: 2, shieldLvl: 2 } }],
    ['Daily Bread', 'Its cooldown is a third shorter.', { cd: 0.67 }],
  ],
  litany: [
    ['Faster, Faster', 'Cooldowns run another 13% faster.', { a: { haste: 0.13 } }],
    ['The Dangerous Verse', 'Her spells bite another 16% deeper.', { a: { spellAmp: 0.16 } }],
  ],
  judgement: [
    ['Encore', 'Three more pillars.', { a: { count: 3 } }],
    ['Held Note', 'Every pillar hits a seventh harder and stuns for 0.8 s.', { a: { stun: 0.8 }, m: { dmg: 1.14, lvl: 1.14 } }],
  ],
};

/** Gifts of the Vale. What they do is written in the engine; look for the id there. */
const GIFTS: [string, string, string, string][] = [
  ['giantblood', "Giant's Blood", '+22% health, and a little taller.', 'girdle'],
  ['quickhands', 'Quick Hands', 'All abilities recharge 9% faster.', 'charm'],
  ['headsman', 'Headsman', '+30% damage to monsters below a third of their health.', 'worldcleaver'],
  ['bully', "While They're Down", '+16% damage to anything slowed, stunned, held or in the air.', 'dragonmaw'],
  ['firstcut', 'First Cut', '+38% damage to monsters nobody has hurt yet.', 'longblade'],
  ['redharvest', 'Red Harvest', 'Every kill heals 2.5% of your health and gives 2 mana.', 'bloodthorn'],
  ['paymaster', 'Paymaster', 'Every kill pays 1 more gold, a big one 3.', 'gold'],
  ['warvoice', 'Voice of War', 'The monsters you send have 7% more health and strike 7% harder.', 'fury'],
  ['stormblood', 'Storm in the Blood', 'Every 5 s your next blow or spell also calls lightning on what it hits.', 'skysplitter'],
  ['secondwind', 'Second Wind', 'Below 40% health you win back 40% of it and hit 25% harder for 5 s. Every 45 s.', 'phoenix'],
  ['longroad', 'Long Road', '+13% speed, and another 35% for 2.5 s after every spell.', 'windriders'],
  ['drumheart', 'Heart of the Drum', 'Every War Drum gives you a shield worth 30% of your health and 30% of your mana.', 'drum'],
  ['deepwell', 'Deep Well', '+30% mana, every spell costs a quarter less, and all of them bite 9% deeper.', 'tome'],
  ['longshadow', 'Long Shadow', 'All your abilities reach 12% further and wider.', 'infinitefolio'],
];

export const BOONS: BoonDef[] = [
  ...Object.entries(OF).flatMap(([ab, l]) => l.map(([name, text, c], i) => ({ id: `${ab}.${i + 1}`, ab, name, text, icon: ab, ...c }))),
  ...GIFTS.map(([id, name, text, icon]) => ({ id, ab: '', name, text, icon })),
];
export const BOON_BY_ID: Record<string, BoonDef> = Object.fromEntries(BOONS.map(b => [b.id, b]));
export const BOON_LEVELS = [4, 8, 12];

/** everything that says how far or how wide an ability reaches */
const SPAN = ['r', 'range', 'reach', 'maxDist', 'width', 'explodeR', 'hitR', 'zoneR', 'auraR', 'drainR', 'burstR', 'popR', 'arcR', 'quakeR', 'len', 'dash', 'dist', 'towerRange', 'splash', 'allyR', 'blinkR'];

/** The ability as this champion knows it by now: the original, changed by every boon he took for it. */
export function changed(id: string, boons: string[]): AbilityDef {
  const base = ABILITY_BY_ID[id], mine = boons.map(b => BOON_BY_ID[b]).filter(b => b && b.ab === id), far = boons.includes('longshadow'), thrift = boons.includes('deepwell');
  if (!mine.length && !far && !thrift) return base;
  const p = { ...base.p }; let cd = base.cd;
  for (const b of mine) { for (const k in b.m) p[k] = (p[k] ?? 0) * b.m[k]; for (const k in b.a) p[k] = (p[k] ?? 0) + b.a[k]; if (b.cd) cd *= b.cd; }
  if (far) for (const k of SPAN) if (p[k] && !(k === 'r' && base.kind === 'buildTower') && !(k === 'r' && base.kind === 'projectile') && !(k === 'range' && base.kind === 'summon')) p[k] *= 1.12;
  if (base.kind === 'coneSlash') p.arc = Math.min(p.arc, 6.29);
  return { ...base, p, cd, mana: Math.round(base.mana * (thrift ? 0.75 : 1)) };
}
