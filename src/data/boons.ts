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
    ['Siegebreaker', 'Another +45% damage to Tier 2 and bigger. Every kill takes 0.7 s off its cooldown.', { a: { tierBonus: 0.45, killCd: 0.7 } }],
  ],
  oathstrike: [
    ['The Whole Truth', 'The ground around the target takes the full blow, over a wider circle.', { m: { quake: 2, quakeR: 1.25 } }],
    ['Sworn Enemy', 'The brand makes it take 45% more instead of 20%, and lasts 8 s.', { a: { mark: 0.25, markDur: 3 } }],
  ],
  rampart: [
    ['No Way Through', 'It also knocks the weapons out of their hands for 1.8 s.', { a: { disarm: 1.8 } }],
    ['Shield Wall', 'It raises a shield worth 16% of his health as well.', { a: { guard: 0.16 } }],
  ],
  bannervale: [
    ['The Old Colours', 'What the banner gives to blades beside it is doubled.', { m: { allyDmg: 2 } }],
    ['Planted Deep', 'It stands 4 s longer and covers a quarter more ground.', { a: { dur: 4 }, m: { r: 1.25 } }],
  ],
  aegisdawn: [
    ['Sunburst', 'The burst at the end is half again as strong and reaches 40% further.', { m: { burst: 1.5, burstLvl: 1.5, burstPct: 1.4, burstR: 1.4 } }],
    ['Unbroken', 'The shield is 40% thicker and throws half of every blow back.', { m: { shield: 1.4, shieldLvl: 1.4, reflect: 1.5 } }],
  ],
  vigor: [
    ['Marching Hymn', 'Stride and sword stay quick for twice as long.', { m: { dur: 2 } }],
    ['Laying On of Hands', 'It heals 40% more, and friends beside him share in it.', { m: { heal: 1.4, healLvl: 1.4 }, a: { allyR: 340 } }],
  ],
  colossus: [
    ['Noon Without End', 'The giant walks for 5 s longer.', { a: { dur: 5 } }],
    ['Tall Tales', 'Every kill as a giant keeps him one 0.5 s longer, up to 9 s.', { a: { killDur: 0.5, killMax: 9 } }],
  ],

  // ---------------------------------------------------------------- Gorvana
  magmamaul: [
    ['The Mountain Remembers', 'The magma spreads wider and burns twice as long.', { m: { zoneDur: 2, zoneR: 1.2 } }],
    ['Roof Comes Down', 'The landing stuns for 0.8 s.', { a: { stun: 0.8 } }],
  ],
  twinfang: [
    ['Third Fang', 'She throws a third axe.', { a: { count: 1 }, m: { spread: 1.5 } }],
    ['Red-Hot Edges', 'The axes set what they bite alight for 3 s.', { a: { dot: 11, dotLvl: 1.1, dotDur: 3 } }],
  ],
  cinderroar: [
    ['Louder', 'It carries 30% further, and they run for 0.6 s more.', { m: { r: 1.3 }, a: { fear: 0.6 } }],
    ['Mother of Cinders', 'The sparks burn twice as hot.', { m: { dot: 2, dotLvl: 2 } }],
  ],
  tailsweep: [
    ['Restless Tail', 'Its cooldown is a third shorter.', { cd: 0.67 }],
    ['Battering Ram', 'It hits 20% harder and hurls them 60% further.', { m: { dmg: 1.2, lvl: 1.2, ad: 1.2, knock: 1.6 } }],
  ],
  emberhide: [
    ['Forge-Hot', 'The heat reaches 35% further and burns a quarter hotter.', { m: { auraR: 1.35, auraDps: 1.25, auraLvl: 1.25 } }],
    ['Fed by Fire', 'Every kill keeps it burning 0.4 s longer, up to 6 s.', { a: { killDur: 0.4, killMax: 6 } }],
  ],
  dragonblood: [
    ['Thicker Than Water', 'Her blows drink for twice as long.', { m: { dur: 2 } }],
    ['Boiling Point', 'While it lasts her blows also land 24% harder.', { a: { dmgPct: 0.24 } }],
  ],
  wyrmfire: [
    ['Wings Spread Wide', 'The river of fire is 45% wider and pushes harder.', { m: { width: 1.45, push: 1.3 } }],
    ['Slag and Ash', 'What it touches goes on burning for 9 s.', { m: { igniteDur: 3 } }],
  ],

  // ---------------------------------------------------------------- Thrainn
  anvilfall: [
    ['Aftershock', 'The ground strikes once more half a second later, at 45% strength.', { a: { again: 0.45 } }],
    ['Heavier Still', 'It stuns for 0.6 s longer.', { a: { stun: 0.6 } }],
  ],
  hammerwave: [
    ['Rolling Thunder', 'Three waves fan out instead of one, each a little more than half as strong.', { m: { dmg: 0.58, lvl: 0.58, ad: 0.58 }, a: { count: 3, spread: 0.5 } }],
    ['Breakwater', 'It also slows by 45% for 2.5 s and shoves 30% further.', { a: { slow: 0.45, slowDur: 2.5 }, m: { knock: 1.3 } }],
  ],
  chains: [
    ['Short Links', 'The chains hold for 0.9 s longer.', { a: { root: 0.9, dur: 0.9 } }],
    ['Weight of the Mountain', 'Whatever they hold takes 22% more damage from everything.', { a: { brand: 0.22 } }],
  ],
  seismicrift: [
    ['Open Wound', 'It stays open 4 s longer and cuts 40% deeper.', { a: { dur: 4 }, m: { dps: 1.4, dpsLvl: 1.4 } }],
    ['From Wall to Wall', 'It is two thirds longer and throws them higher.', { m: { len: 1.65 }, a: { air: 0.4 } }],
  ],
  runeward: [
    ['Living Stone', 'The skin of stone throws 45% of every blow back.', { a: { reflect: 0.45 } }],
    ['Deep Runes', 'The shield is 35% thicker and lasts 3 s longer.', { m: { shield: 1.35, shieldLvl: 1.35 }, a: { dur: 3 } }],
  ],
  forgeheart: [
    ['Bellows', 'The hammer also falls 30% faster.', { a: { asPct: 0.3 } }],
    ['White Heat', 'It burns for 4 s longer.', { a: { dur: 4 } }],
  ],
  anvilofages: [
    ['Answered Twice', 'A second, smaller anvil falls on the same spot.', { a: { again: 0.45 } }],
    ['Everlasting Runes', 'The grinding field stays 5 s longer and grinds 30% harder.', { a: { fieldDur: 5 }, m: { fieldDps: 1.3 } }],
  ],

  // ----------------------------------------------------------------- Joruun
  thunderfist: [
    ['Forked', 'The lightning jumps to six neighbours instead of three.', { a: { arcs: 3 }, m: { arcR: 1.2 } }],
    ['Conductor', 'Every jump strikes nearly as hard as the punch.', { m: { arcPct: 1.8 } }],
  ],
  stormhurl: [
    ['Bigger Rock', 'The explosion is 15% stronger and reaches a third further.', { m: { explodeR: 1.33, explodeDmg: 1.15, explodeLvl: 1.15 } }],
    ['Bowling', 'The boulder ploughs straight through and bursts where he aimed it.', { a: { pierce: 1, atAim: 1 } }],
  ],
  staticfield: [
    ['Overcharge', 'The lightning finds somebody nearly twice as often.', { m: { zapEvery: 0.55 } }],
    ['Grounded', 'It slows by another 20% and stays 2 s longer.', { a: { slow: 0.2, dur: 2 } }],
  ],
  galeclap: [
    ['Standing Ovation', 'He claps a second time at half strength.', { a: { again: 0.5 } }],
    ['Off Their Feet', 'It throws them into the air for 0.7 s.', { a: { air: 0.7 } }],
  ],
  chargedhide: [
    ['Live Wire', 'It also crackles at everything within 5 m.', { a: { auraDps: 11, auraLvl: 1.4, auraR: 135 } }],
    ['Discharge', 'It throws twice as much of every blow back.', { m: { reflect: 2 } }],
  ],
  stormheart: [
    ['Swallow It Whole', 'His fists also fall 32% faster.', { a: { asPct: 0.32 } }],
    ['Second Helping', 'Its cooldown is a third shorter.', { cd: 0.67 }],
  ],
  openskywrath: [
    ['The Sky Is Not Done', 'Five more bolts.', { a: { count: 5 } }],
    ['Thunderstruck', 'Every bolt stuns for 0.6 s longer and strikes a wider circle.', { a: { stun: 0.6 }, m: { hitR: 1.2 } }],
  ],

  // ----------------------------------------------------------------- Tarvek
  ballista: [
    ['Twin-Strung', 'Ballistas shoot a third faster.', { m: { fireRate: 0.75 } }],
    ['Watchtowers', 'Ballistas see 30% further and stand up to 40% more.', { m: { towerRange: 1.3, towerHp: 1.4 } }],
  ],
  splinter: [
    ['Barbed', 'Every splinter slows by a quarter.', { a: { towerSlow: 0.25 }, m: { towerDmg: 1.15 } }],
    ['Quarry Stone', 'Splinters hit a third harder.', { m: { towerDmg: 1.45 } }],
  ],
  frostpylon: [
    ['Deep Frost', 'The ring slows by another 15% and bites twice as hard.', { a: { towerSlow: 0.15 }, m: { towerDmg: 2 } }],
    ['Long Winter', 'The ring is a third wider.', { m: { towerRange: 1.35 } }],
  ],
  tarpylon: [
    ['Boiling Tar', 'The tar burns more than twice as hot.', { m: { dot: 2.4 } }],
    ['Spring Flood', 'The ring is a third wider.', { m: { towerRange: 1.35 } }],
  ],
  tempestcoil: [
    ['Wide Coil', 'The lightning spreads 45% further.', { m: { splash: 1.45 } }],
    ['Storm Season', 'Coils strike a third faster.', { m: { fireRate: 0.75 } }],
  ],
  flamebattery: [
    ['Pitch and Sulphur', 'The pitch burns more than twice as hot.', { m: { dot: 2.4 } }],
    ['Bigger Barrel', 'The blast is a third wider and hits 10% harder.', { m: { splash: 1.33, towerDmg: 1.15 } }],
  ],
  citadel: [
    ['Second Gun Deck', 'The Citadel fires 40% faster.', { m: { fireRate: 0.71 } }],
    ['Old Foundations', 'It stands up to 60% more and reaches a fifth further.', { m: { towerHp: 1.6, towerRange: 1.2 } }],
  ],

  // ------------------------------------------------------------------ Sylri
  moonpiercer: [
    ['Gathering Light', 'It gains twice as much light from every body.', { m: { ramp: 2, rampMax: 1.5 } }],
    ['New Moon', 'Every kill takes 0.7 s off its cooldown.', { a: { killCd: 0.7 } }],
  ],
  twinshade: [
    ['Four Shadows', 'She looses a fourth arrow.', { a: { count: 1 } }],
    ['Cold Shadows', 'The arrows hit 10% harder and slow by 40% for 2 s.', { a: { slow: 0.4, slowDur: 2 }, m: { dmg: 1.1, lvl: 1.1, ad: 1.1 } }],
  ],
  thornsnare: [
    ['Briar Patch', 'The ring is a third wider.', { m: { r: 1.35 } }],
    ['Open Season', 'Whatever it holds takes 24% more damage from everything.', { a: { brand: 0.24 } }],
  ],
  veilstep: [
    ['A Better Lie', 'The double lasts 3 s longer and stands twice the beating.', { m: { decoyHp: 2 }, a: { decoyDur: 3 } }],
    ['Spiteful Shade', 'It bursts half again as hard, over a wider circle.', { m: { burst: 1.5, burstLvl: 1.5, burstR: 1.25 } }],
  ],
  whisperwind: [
    ['Second Voice', 'The phantom arrows hit twice as hard.', { m: { echoArrow: 1.9 } }],
    ['Following Wind', 'Every kill keeps the wind up 0.4 s longer, up to 6 s.', { a: { killDur: 0.4, killMax: 6 } }],
  ],
  sylvanmurmur: [
    ['Parliament', 'A third owl answers.', { a: { count: 1 } }],
    ['Old Feathers', 'The owls stay 8 s longer.', { a: { dur: 8 } }],
  ],
  starfall: [
    ['Meteor Season', 'Six more stars.', { a: { count: 6 } }],
    ['Cold Heavens', 'The stars stun what they strike for 0.5 s.', { a: { stun: 0.5 } }],
  ],

  // ------------------------------------------------------------------ Vyrel
  zephyrslash: [
    ['Thread the Needle', 'Every kill gives back 1 s more.', { a: { refund: 1, refundMax: 2 } }],
    ['Broad Wind', 'He cuts a path half again as wide.', { m: { width: 1.5 } }],
  ],
  cycloneedge: [
    ['Riptide', 'It reaches a quarter further and drags twice as hard.', { m: { r: 1.25, pullIn: 2.2 } }],
    ['Once More', 'The blades come round again at half strength.', { a: { again: 0.5 } }],
  ],
  updraft: [
    ['Thin Air', 'They hang for 0.6 s longer.', { a: { air: 0.6 } }],
    ['The Hard Part', 'The wind itself hits more than three times as hard.', { m: { dmg: 3.4, lvl: 3.4, ad: 3.4 } }],
  ],
  windwall: [
    ['Howling Gale', 'The wall stands nearly twice as long.', { m: { dur: 1.9 } }],
    ['Razor Wind', 'It flays them more than twice as deep.', { m: { dps: 2.4, dpsLvl: 2.4 } }],
  ],
  tailwind: [
    ['Untouchable', 'Another fifth of all blows miss.', { a: { dodge: 0.2 } }],
    ['Jetstream', 'It carries him for 3 s longer.', { a: { dur: 3 } }],
  ],
  slipstream: [
    ['Everywhere at Once', 'Every kill keeps it going 0.35 s longer, up to 5 s.', { a: { killDur: 0.35, killMax: 5 } }],
    ['Cut From Nowhere', 'His blades are also 25% faster.', { a: { asPct: 0.25 } }],
  ],
  tempest: [
    ['The Fifth Wind', 'The tornado is 30% wider.', { m: { r: 1.3 } }],
    ['It Will Not Settle', 'It blows for 3.5 s longer.', { a: { dur: 3.5 } }],
  ],

  // --------------------------------------------------------------- Korrigan
  festeringfan: [
    ['Full Sleeve', 'He throws five knives instead of three.', { a: { count: 2 }, m: { spread: 1.3 } }],
    ['Gutter Brew', 'The poison bites twice as hard.', { m: { dot: 2, dotLvl: 2 } }],
  ],
  gutterlunge: [
    ['Mercy Killing', 'It opens anything below half health to the bone.', { a: { execPct: 0.17 } }],
    ['Hit and Run', 'After it he runs and stabs 40% faster for 3 s.', { a: { rush: 0.4 } }],
  ],
  ratswarm: [
    ['More Rats', 'The swarm is a third wider.', { m: { r: 1.33 } }],
    ['Hungry Rats', 'They gnaw 40% faster.', { m: { dps: 1.4, dpsLvl: 1.4 } }],
  ],
  chokingsmog: [
    ['Vintage Air', 'The cloud hangs 3 s longer.', { a: { dur: 3 } }],
    ['Lung-Rot', 'It is two and a half times as poisonous.', { m: { dps: 2.5, dpsLvl: 2.5 } }],
  ],
  verminskin: [
    ['Slippery', 'Another sixth of all blows find nothing.', { a: { dodge: 0.17 } }],
    ['Scavenger', 'He heals twice as fast while it lasts.', { m: { hot: 2.2, hotLvl: 2.2 } }],
  ],
  plaguemonger: [
    ['Patient Zero', 'The knives drip twice as strong.', { m: { strikeDot: 2, strikeDotLvl: 2 } }],
    ['House Calls', 'He also stabs 28% faster.', { a: { asPct: 0.28 } }],
  ],
  thousandteeth: [
    ['Every Last One', 'The tide is 45% wider.', { m: { width: 1.45 } }],
    ['Royal Appetite', 'What the tide eats feeds him: 5% of its damage comes back as health.', { a: { leech: 0.05 }, m: { dps: 1.12, dpsLvl: 1.12 } }],
  ],

  // ----------------------------------------------------------------- Maelis
  riftbolt: [
    ['Wider Than It Looks', 'The explosion reaches a third further.', { m: { explodeR: 1.33 } }],
    ['The Road Ends Twice', 'A second shard follows at 45% strength.', { a: { again: 0.45 } }],
  ],
  collapsingstar: [
    ['Heavier Star', 'It draws from a fifth further away, half again as hard.', { m: { r: 1.2, pull: 1.5 } }],
    ['Supernova', 'It goes out 28% more violently.', { m: { dmg: 1.28, lvl: 1.28 } }],
  ],
  nullcage: [
    ['Room for More', 'The pocket empties over a third wider circle and tugs harder.', { m: { popR: 1.33, pull: 1.8 } }],
    ['What Was in the Pocket', 'It empties itself 55% harder.', { m: { popDmg: 1.55, popLvl: 1.55 } }],
  ],
  gravitywell: [
    ['Deep Debt', 'It crushes 40% harder.', { m: { dps: 1.4, dpsLvl: 1.4 } }],
    ['The Long Fall', 'It stays 2.2 s longer.', { a: { dur: 2.2 } }],
  ],
  astralecho: [
    ['Impatient', 'Its cooldown is a third shorter.', { cd: 0.67 }],
    ['Chorus of One', 'Both spells, first and echo, are 18% stronger.', { a: { spellAmp: 0.18 } }],
  ],
  voidsight: [
    ['Do Not Blink', 'He sees for 4 s longer.', { a: { dur: 4 } }],
    ['Everything at Once', 'His other cooldowns run 40% faster meanwhile.', { a: { haste: 0.4 } }],
  ],
  eventhorizon: [
    ['The Door Stays Open', 'It stays open for 1.8 s longer.', { a: { dur: 1.8 } }],
    ['Nothing Is Left', 'It closes with nearly twice the violence.', { m: { burst: 1.9, burstLvl: 1.9 } }],
  ],

  // --------------------------------------------------------------- Morrigan
  briarlash: [
    ['Longer Lash', 'It reaches and hauls 40% further.', { m: { maxDist: 1.4, drag: 1.4 } }],
    ['Barbs', 'The cuts bleed for 3 s.', { a: { dot: 11, dotLvl: 1.3, dotDur: 3 } }],
  ],
  sporeburst: [
    ['Second Spring', 'The spores hang twice as long.', { m: { dur: 2 } }],
    ['Bursting Ripe', 'The pod itself bursts 90% harder.', { m: { dmg: 1.9, lvl: 1.9 } }],
  ],
  strangleroots: [
    ['Deep Roots', 'The roots hold for 0.9 s longer.', { a: { root: 0.9, dur: 0.9 } }],
    ['Thirsty Roots', 'They squeeze half again as hard, and 30% of it heals her.', { m: { dps: 1.5, dpsLvl: 1.5 }, a: { leech: 0.3 } }],
  ],
  pollendaze: [
    ['Overdose', 'The madness lasts 1.4 s longer.', { a: { confuse: 1.4 } }],
    ['Mean Drunks', 'They hit one another three times as hard instead of twice.', { m: { confuseDmg: 1.6 } }],
  ],
  lifebloom: [
    ['Full Bloom', 'The vines reach 30% further and drink a quarter more.', { m: { drainR: 1.3, drainDps: 1.25, drainLvl: 1.25 } }],
    ['Perennial', 'They drink for 3.5 s longer.', { a: { dur: 3.5 } }],
  ],
  thornskin: [
    ['Every Rose', 'All of every wound cuts back.', { a: { reflect: 0.4 } }],
    ['Rising Sap', 'Her spells bite another 14% deeper while it lasts.', { a: { spellAmp: 0.14 } }],
  ],
  gardenofteeth: [
    ['Fourth Seed', 'The garden grows a fourth pair of jaws.', { a: { count: 1 } }],
    ['Overfed', 'The jaws bite a quarter harder and feed her twice as well.', { m: { dmg: 1.28, feed: 2 } }],
  ],

  // -------------------------------------------------------------- Seraphine
  aurumlance: [
    ['Duet', 'A second lance follows at 45% strength.', { a: { again: 0.45 } }],
    ['Warm Light', 'It returns two and a half times as much life.', { m: { healHit: 2.5, healHitLvl: 2.5 } }],
  ],
  censerburst: [
    ['Holy Smoke', 'The smoke hangs 3 s longer.', { a: { dur: 3 } }],
    ['A Harder Swing', 'The censer itself hits 70% harder.', { m: { dmg: 1.7, lvl: 1.7 } }],
  ],
  choirchains: [
    ['Sing Along', 'Whatever it holds takes 20% more damage from everything.', { a: { brand: 0.2 } }],
    ['Every Verse', 'The hymn goes on for 2.5 s longer.', { a: { dur: 2.5 } }],
  ],
  sanctified: [
    ['Hallowed', 'It heals half again as much and covers a sixth more ground.', { m: { heal: 1.5, healLvl: 1.5, r: 1.16 } }],
    ['Cast Out', 'The light burns invaders 80% harder.', { m: { dps: 1.8, dpsLvl: 1.8 } }],
  ],
  benediction: [
    ['Amen', 'The choir-shield is 45% thicker.', { m: { shield: 1.45, shieldLvl: 1.45 } }],
    ['Daily Bread', 'Its cooldown is a third shorter.', { cd: 0.67 }],
  ],
  litany: [
    ['Faster, Faster', 'Cooldowns run another 25% faster.', { a: { haste: 0.25 } }],
    ['The Dangerous Verse', 'Her spells bite another 16% deeper.', { a: { spellAmp: 0.16 } }],
  ],
  judgement: [
    ['Encore', 'Four more pillars.', { a: { count: 4 } }],
    ['Held Note', 'Every pillar stuns for 0.7 s.', { a: { stun: 0.7 } }],
  ],
};

/** Gifts of the Vale. What they do is written in the engine; look for the id there. */
const GIFTS: [string, string, string, string][] = [
  ['giantblood', "Giant's Blood", '+14% health, and a little taller.', 'girdle'],
  ['quickhands', 'Quick Hands', 'All abilities recharge 12% faster.', 'charm'],
  ['headsman', 'Headsman', '+26% damage to monsters below a third of their health.', 'worldcleaver'],
  ['bully', "While They're Down", '+16% damage to anything slowed, stunned, held or in the air.', 'dragonmaw'],
  ['firstcut', 'First Cut', '+28% damage to monsters nobody has hurt yet.', 'longblade'],
  ['redharvest', 'Red Harvest', 'Every kill heals 1.2% of your health.', 'bloodthorn'],
  ['paymaster', 'Paymaster', 'Every kill pays 1 more gold, a big one 3.', 'gold'],
  ['warvoice', 'Voice of War', 'The monsters you send have 12% more health and strike 12% harder.', 'fury'],
  ['stormblood', 'Storm in the Blood', 'Every 5 s your next blow or spell also calls lightning on what it hits.', 'skysplitter'],
  ['secondwind', 'Second Wind', 'Below 30% health you win back 28% of it over 4 s. Once a minute.', 'phoenix'],
  ['longroad', 'Long Road', '+10% speed, and another 25% for 2.5 s after every spell.', 'windriders'],
  ['drumheart', 'Heart of the Drum', 'Every War Drum gives you a shield worth 15% of your health and 15% of your mana.', 'drum'],
  ['deepwell', 'Deep Well', '+30% mana, and every spell costs a quarter less.', 'tome'],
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
