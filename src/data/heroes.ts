// ---------------------------------------------------------------------------
// The champions of the Sundered Vale.
// Every ability belongs to exactly one hero - there is no crossover.
// Each hero picks ONE ability per category slot (Assault / Control / Arcana);
// the Ultimate is their signature and cannot be changed.
//
// Parameters (p), by convention:
//   dmg + lvl x level   spell damage, times spell power and rank
//   ad                  plus this share of the hero's attack damage
//   dps + dpsLvl        the same, per second, for lasting effects
//   reach               how far from the hero a ground spell may be placed (px)
//   r / range / arc     radius, melee reach, cone angle (radians)
//   combo               extra damage share against slowed, stunned, rooted or airborne foes
//   knock air stun root slow fear disarm confuse blind   crowd control
// ---------------------------------------------------------------------------

import type { AbilityDef, AbilityCat, AbilityKind, AbilityTheme, HeroDef } from '../types';

function ab(
  hero: string, slot: 0 | 1 | 2 | 3, cat: AbilityCat, kind: AbilityKind,
  id: string, name: string, desc: string, cd: number, mana: number, cast: number,
  p: Record<string, number>, theme: AbilityTheme,
): AbilityDef {
  return { id, name, hero, cat, slot, kind, desc, cd, mana, cast, p, theme };
}

// ============================================================ SER BALDRIC ====
const baldric: HeroDef = {
  id: 'baldric',
  name: 'Ser Baldric',
  epithet: 'the Unbroken',
  attr: 'str',
  role: 'tank',
  path: ['bastiondusk', 'worldcleaver', 'kingscrown', 'sanguine', 'heartwinter'],
  blurb: 'Last knight of a fallen order. His shield has outlived three kingdoms, and he intends for it to outlive a fourth.',
  base: { str: 24, agi: 14, int: 14 },
  growth: { str: 2.85, agi: 1.4, int: 1.4 },
  baseDmg: 37, atkRange: 62, atkInterval: 1.25, ms: 166,
  weapon: 'sword',
  palette: { skin: '#e8b88a', main: '#8d99b8', trim: '#e3b341', glow: '#ffd86b', hair: '#b9852f' },
  slots: [
    [
      ab('baldric', 0, 'Assault', 'coneSlash', 'shieldbreaker', 'Shieldbreaker Cleave',
        'Sweep a crushing arc. +45% damage to Tier 2 and bigger monsters, and +35% to anything slowed, stunned or airborne - pin them first, then swing.',
        7, 22, 0.3, { dmg: 76, lvl: 9, ad: 0.7, range: 170, arc: 2.2, tierBonus: 0.45, combo: 0.35, knock: 24 }, { c1: '#ffd86b', c2: '#fff3c4', shape: 'slash' }),
      ab('baldric', 0, 'Assault', 'targetStun', 'oathstrike', 'Oathstrike',
        'Smite the monster under your aim, or the mightiest in reach: heavy damage, a 1.2 s stun, and a brand that makes it take 20% more from everything for 5 s. The ground around it takes half the blow.',
        9, 26, 0.28, { dmg: 115, lvl: 15, ad: 1.12, quake: 0.5, quakeR: 115, stun: 1.2, range: 230, strongest: 1, mark: 0.2, markDur: 5 }, { c1: '#ffe9a0', c2: '#e3b341' }),
    ],
    [
      ab('baldric', 1, 'Control', 'nova', 'rampart', 'Rampart Slam',
        'Drive your shield into the earth. Everything near you is thrown back and slowed by 40%; bodies hurled into the lane wall are stunned.',
        10, 30, 0.3, { dmg: 61, lvl: 7.4, ad: 0.37, r: 180, knock: 130, slow: 0.4, slowDur: 2.4 }, { c1: '#c9d4ee', c2: '#8d99b8' }),
      ab('baldric', 1, 'Control', 'zone', 'bannervale', 'Banner of the Vale',
        'Plant the old kingdom\'s banner. Enemies beneath it trudge at two thirds speed; champions who stand by it gain +9 armour and +12% damage.',
        15, 30, 0.25, { r: 190, dur: 7, slow: 0.34, armor: 9, allyDmg: 0.12, reach: 280 }, { c1: '#e3b341', c2: '#3c63b0' }),
    ],
    [
      ab('baldric', 2, 'Arcana', 'buffSelf', 'aegisdawn', 'Aegis of Dawn',
        'A shield of morning light that absorbs damage and throws a third of every blow back. When it breaks or fades it bursts, burning everything near you with what it swallowed.',
        13, 30, 0.1, { dur: 4.5, shield: 106, shieldLvl: 14, reflect: 0.33, burst: 52, burstLvl: 5.1, burstPct: 0.6, burstR: 165 }, { c1: '#fff3c4', c2: '#ffd86b' }),
      ab('baldric', 2, 'Arcana', 'buffSelf', 'vigor', "Crusader's Vigor",
        'A battle-prayer that knits wounds shut, breaks stuns, fear and frost, and quickens stride and sword.',
        12, 28, 0.1, { dur: 3.5, heal: 90, healLvl: 13, msPct: 0.32, asPct: 0.2, cleanse: 1 }, { c1: '#ffffff', c2: '#ffd86b' }),
    ],
  ],
  ult: ab('baldric', 3, 'Ultimate', 'transform', 'colossus', 'Sunforged Colossus',
    'Baldric becomes a giant of living gold for 12 s: far more damage, iron skin, and every swing cleaves the whole line and flings it back. The Vale remembers its protector.',
    85, 90, 0.8, { dur: 12, dmgPct: 0.7, scale: 1.55, armor: 10, healPct: 0.3, cleaveArc: 2.6, reachAdd: 40, knock: 46 }, { c1: '#ffd86b', c2: '#fff8e1' }),
};

// =========================================================== GORVANA ========
const gorvana: HeroDef = {
  id: 'gorvana',
  name: 'Gorvana',
  epithet: 'Emberhide',
  attr: 'str',
  role: 'bruiser',
  path: ['worldcleaver', 'sanguine', 'crimsonreaver', 'bastiondusk', 'tempestfury'],
  blurb: 'Half-dragon war-chief of the Ashfang clans. Her scales still smolder from the volcano that should have killed her.',
  base: { str: 25, agi: 13, int: 13 },
  growth: { str: 3.0, agi: 1.5, int: 1.2 },
  baseDmg: 28.5, atkRange: 66, atkInterval: 1.35, ms: 171,
  weapon: 'axes',
  palette: { skin: '#c96f4a', main: '#5d2a2a', trim: '#ff7733', glow: '#ff5e2b', hair: '#2b1c1c' },
  slots: [
    [
      ab('gorvana', 0, 'Assault', 'leapSlam', 'magmamaul', 'Magma Maul',
        'Leap and bring both axes down: everything under you is tossed into the air, and lands in a pool of burning magma.',
        10, 32, 0.15, { dash: 290, dmg: 68, lvl: 7.4, ad: 0.47, r: 145, air: 0.5, zoneDps: 19.5, zoneLvl: 1.9, zoneDur: 3.5, zoneR: 125 }, { c1: '#ff5e2b', c2: '#ffb347' }),
      ab('gorvana', 0, 'Assault', 'projectile', 'twinfang', 'Twin Fang Axes',
        'Hurl both axes spinning through the line. Each bites on the way out and again on the way home - move, and you choose the path they return by.',
        8, 26, 0.22, { dmg: 29, lvl: 3.5, ad: 0.28, speed: 520, r: 26, pierce: 1, boomerang: 1, count: 2, spread: 0.3, maxDist: 400 }, { c1: '#ffb347', c2: '#5d2a2a' }),
    ],
    [
      ab('gorvana', 1, 'Control', 'nova', 'cinderroar', 'Roar of Cinders',
        'A dragon-roar of sparks and terror. Enemies flee for 1.4 s, burning as they run.',
        13, 34, 0.35, { dmg: 27, lvl: 3.6, r: 200, fear: 1.4, dot: 13, dotLvl: 1.1, dotDur: 3.5 }, { c1: '#ff5e2b', c2: '#3d2020' }),
      ab('gorvana', 1, 'Control', 'nova', 'tailsweep', 'Tail Sweep',
        'Her tail strikes like a siege ram. Everything around her is hurled away; bodies that hit the lane wall take extra damage and are stunned.',
        8, 26, 0.25, { dmg: 70, lvl: 8.4, ad: 0.48, r: 165, knock: 170 }, { c1: '#c96f4a', c2: '#ff7733' }),
    ],
    [
      ab('gorvana', 2, 'Arcana', 'buffSelf', 'emberhide', 'Emberhide',
        'Her scales ignite for 6 s: she moves faster, and enemies burn just for daring to stand close.',
        14, 30, 0.1, { dur: 6, auraDps: 18, auraLvl: 2.3, auraR: 140, msPct: 0.15 }, { c1: '#ff7733', c2: '#ff5e2b' }),
      ab('gorvana', 2, 'Arcana', 'buffSelf', 'dragonblood', 'Dragonblood Surge',
        'Old blood answers old wounds: heals fiercely, fiercer still the closer she stands to death, and for 4 s her blows drink.',
        13, 26, 0.1, { heal: 70, healLvl: 10, healMissPct: 0.28, dur: 4, lifesteal: 0.22 }, { c1: '#ff4d4d', c2: '#ff9966' }),
    ],
  ],
  ult: ab('gorvana', 3, 'Ultimate', 'beam', 'wyrmfire', 'Avatar of the Burning Wyrm',
    'Wings of flame unfurl, and Gorvana breathes a river of dragonfire that rolls from her up the entire lane, shoving the horde back and setting all of it alight. She cannot move while she breathes.',
    90, 100, 0.6, { dur: 3.2, dps: 149, dpsLvl: 13.5, width: 90, igniteDps: 24, igniteDur: 3, push: 130 }, { c1: '#ff5e2b', c2: '#ffd86b' }),
};

// ============================================================= SYLRI ========
const sylri: HeroDef = {
  id: 'sylri',
  name: 'Sylri',
  epithet: 'Nightwhisper',
  attr: 'agi',
  role: 'marksman',
  path: ['tempestfury', 'crimsonreaver', 'skysplitter', 'stormstriders', 'sanguine'],
  blurb: 'A moonlit ranger exiled from the Silverwood for an arrow she never regretted. The stars still answer when she calls.',
  base: { str: 15, agi: 24, int: 13 },
  growth: { str: 1.4, agi: 2.8, int: 1.4 },
  baseDmg: 29.5, atkRange: 430, atkInterval: 1.28, ms: 176,
  weapon: 'bow',
  palette: { skin: '#e8cba8', main: '#4a3f6e', trim: '#b59ce8', glow: '#c5a8ff', hair: '#dfe6ff' },
  slots: [
    [
      ab('sylri', 0, 'Assault', 'projectile', 'moonpiercer', 'Moonpiercer',
        'One arrow, fletched with moonlight, drilled clean through everything in its path. It gathers light: +12% damage for each body it has already pierced.',
        7, 24, 0.35, { dmg: 94, lvl: 11.5, ad: 0.9, speed: 950, r: 22, pierce: 1, ramp: 0.12, rampMax: 0.84, maxDist: 760 }, { c1: '#c5a8ff', c2: '#ffffff' }),
      ab('sylri', 0, 'Assault', 'projectile', 'twinshade', 'Twinshade Volley',
        'Loose three shadow-arrows that hunt the monsters nearest your aim. Alone, a target takes all three.',
        8, 26, 0.22, { dmg: 66, lvl: 8.5, ad: 0.63, speed: 640, r: 16, count: 3, homing: 1, maxDist: 620 }, { c1: '#8a6fd1', c2: '#4a3f6e' }),
    ],
    [
      ab('sylri', 1, 'Control', 'zone', 'thornsnare', 'Thorned Snare',
        'A hidden ring of silver thorns springs shut: everything caught is rooted for 2 s and bleeds.',
        12, 28, 0.25, { r: 125, root: 2.0, dps: 21, dpsLvl: 2.5, dur: 3, reach: 430 }, { c1: '#9fe8b0', c2: '#4a3f6e' }),
      ab('sylri', 1, 'Control', 'dash', 'veilstep', 'Veilstep',
        'Step through shadow, leaving a whispering double behind. Monsters cannot resist striking at the lie - and when it ends, it bursts in their faces.',
        12, 26, 0.05, { dist: 260, decoy: 1, decoyHp: 220, decoyDur: 3.5, burst: 90, burstLvl: 11.5, burstR: 130, slow: 0.4 }, { c1: '#4a3f6e', c2: '#c5a8ff', shape: 'decoy' }),
    ],
    [
      ab('sylri', 2, 'Arcana', 'buffSelf', 'whisperwind', 'Whisperwind',
        'The wind itself draws her bow: half again as fast for 5.5 s, and every shot is followed by a phantom arrow for 35% damage.',
        13, 30, 0.1, { dur: 5.5, asPct: 0.45, echoArrow: 0.35 }, { c1: '#dfe6ff', c2: '#b59ce8' }),
      ab('sylri', 2, 'Arcana', 'summon', 'sylvanmurmur', 'Sylvan Murmur',
        'Two owl-spirits of the old wood answer her call and rake the enemy line with talons of light for 12 s.',
        16, 36, 0.3, { count: 2, dur: 12, hp: 130, dmg: 26, range: 60, speed: 230, reach: 420 }, { c1: '#c5a8ff', c2: '#ffffff', shape: 'owl' }),
    ],
  ],
  ult: ab('sylri', 3, 'Ultimate', 'barrage', 'starfall', 'Rain of Falling Stars',
    'Sylri looses one arrow into the night sky, and the sky answers with sixteen. Falling stars hammer the field, searing and slowing all they strike.',
    85, 100, 0.6, { dur: 4.5, count: 16, r: 260, dmg: 119, lvl: 9.7, ad: 0.36, slow: 0.35, slowDur: 1.6, hitR: 84, reach: 540 }, { c1: '#c5a8ff', c2: '#fff8e1' }),
};

// ============================================================= VYREL ========
const vyrel: HeroDef = {
  id: 'vyrel',
  name: 'Vyrel',
  epithet: 'the Galewalker',
  attr: 'agi',
  role: 'duelist',
  path: ['tempestfury', 'crimsonreaver', 'worldcleaver', 'stormstriders', 'sanguine'],
  blurb: 'A duelist who bargained with the four winds and won three. The fourth follows him, waiting for its rematch.',
  base: { str: 17, agi: 22, int: 12 },
  growth: { str: 1.9, agi: 2.4, int: 1.3 },
  baseDmg: 10.5, atkRange: 76, atkInterval: 1.12, ms: 194,
  weapon: 'blades',
  palette: { skin: '#d9b08c', main: '#1f6f6b', trim: '#aef3e7', glow: '#7df3df', hair: '#e8e3d3' },
  slots: [
    [
      ab('vyrel', 0, 'Assault', 'leapSlam', 'zephyrslash', 'Zephyr Slash',
        'Become the wind: dash through the line, blades out, cutting everything along the path. Each kill gives back 1.2 s of its cooldown - thread the needle and go again.',
        8, 24, 0.08, { dash: 320, dmg: 40, lvl: 4.5, ad: 0.33, line: 1, width: 84, r: 0, refund: 1.2, refundMax: 6 }, { c1: '#7df3df', c2: '#ffffff' }),
      ab('vyrel', 0, 'Assault', 'nova', 'cycloneedge', 'Cyclone Edge',
        'Spin into a ring of blades that drags at everything it cuts. +40% damage to slowed, stunned or airborne foes.',
        8, 26, 0.2, { dmg: 19.5, lvl: 2.3, ad: 0.17, r: 160, combo: 0.4, pullIn: 22 }, { c1: '#aef3e7', c2: '#1f6f6b' }),
    ],
    [
      ab('vyrel', 1, 'Control', 'nova', 'updraft', 'Updraft',
        'A pillar of rising wind flings nearby enemies into the air, helpless until they land.',
        14, 30, 0.22, { dmg: 14, lvl: 1.7, ad: 0.08, r: 180, air: 1.0 }, { c1: '#dffcf7', c2: '#7df3df' }),
      ab('vyrel', 1, 'Control', 'wall', 'windwall', 'Wind Wall',
        'Raise a howling wall across the lane. Monsters claw through it at a crawl, flayed by the gale.',
        15, 30, 0.3, { len: 270, dur: 4.2, slow: 0.5, dps: 7.8, dpsLvl: 0.99, reach: 360 }, { c1: '#aef3e7', c2: '#dffcf7' }),
    ],
    [
      ab('vyrel', 2, 'Arcana', 'buffSelf', 'tailwind', 'Tailwind',
        'The third wind carries him for 5 s: faster strikes, faster steps, and a quarter of all blows miss entirely.',
        12, 26, 0.05, { dur: 5, asPct: 0.35, msPct: 0.32, dodge: 0.27 }, { c1: '#7df3df', c2: '#ffffff' }),
      ab('vyrel', 2, 'Arcana', 'buffSelf', 'slipstream', 'Slipstream',
        'For 6 s distance forgets him: every attack blinks Vyrel to a target up to 11 m away, and his blades strike 25% harder.',
        14, 30, 0.05, { dur: 6, dmgPct: 0.25, blinkStrike: 1, blinkR: 290 }, { c1: '#dffcf7', c2: '#1f6f6b' }),
    ],
  ],
  ult: ab('vyrel', 3, 'Ultimate', 'mobileZone', 'tempest', 'Eye of the Tempest',
    'The fourth wind gets its rematch. Vyrel unleashes a roaming tornado that follows your aim for 7 s, dragging monsters into its shredding heart.',
    95, 100, 0.6, { dur: 6.5, r: 145, dps: 37, dpsLvl: 3, pull: 60, drift: 120, reach: 480 }, { c1: '#7df3df', c2: '#cfd8dc' }),
};

// ============================================================= MAELIS ========
const maelis: HeroDef = {
  id: 'maelis',
  name: 'Maelis',
  epithet: 'the Hollow Sage',
  attr: 'int',
  role: 'mage',
  path: ['infinitefolio', 'codexcinders', 'phoenixascendant', 'heartwinter', 'kingscrown'],
  blurb: 'He looked into the space between stars and something looked back. Now they share the body, and both of them do the math.',
  base: { str: 15, agi: 13, int: 25 },
  growth: { str: 1.5, agi: 1.3, int: 2.9 },
  baseDmg: 13.5, atkRange: 390, atkInterval: 1.3, ms: 165,
  weapon: 'orb',
  palette: { skin: '#cfc4e8', main: '#2d2150', trim: '#6de0e8', glow: '#9d6df0', hair: '#1a1430' },
  slots: [
    [
      ab('maelis', 0, 'Assault', 'projectile', 'riftbolt', 'Riftbolt',
        'A shard of un-space that punches through the line and detonates where you aimed it. Put the end of its road in the thick of them.',
        7, 22, 0.25, { dmg: 31, lvl: 4.3, speed: 640, r: 24, pierce: 1, explodeR: 124, explodeDmg: 43, explodeLvl: 5.6, atAim: 1, maxDist: 560 }, { c1: '#9d6df0', c2: '#6de0e8' }),
      ab('maelis', 0, 'Assault', 'zone', 'collapsingstar', 'Collapsing Star',
        'Plant a dying star. It inhales for a second, dragging monsters inward, then goes out - violently.',
        10, 34, 0.3, { r: 165, delay: 1.0, dmg: 71, lvl: 8.4, pull: 125, dur: 1.0, reach: 470 }, { c1: '#6de0e8', c2: '#2d2150' }),
    ],
    [
      ab('maelis', 1, 'Control', 'targetStun', 'nullcage', 'Null Cage',
        'Fold the monster under your aim, or the strongest in reach, into a pocket of nothing for 2.2 s, taking 25% more damage. The pocket tugs at its neighbours, then empties itself all over them.',
        12, 30, 0.25, { dmg: 32, lvl: 4, popDmg: 55, popLvl: 6.3, popR: 150, pull: 45, stun: 2.2, range: 390, strongest: 1, mark: 0.25, markDur: 3 }, { c1: '#6de0e8', c2: '#9d6df0' }),
      ab('maelis', 1, 'Control', 'zone', 'gravitywell', 'Gravity Well',
        'A patch of the lane remembers what it owes the void. Everything inside is crushed, slowed by half, and drawn toward the middle.',
        12, 32, 0.3, { r: 165, dur: 3.8, slow: 0.5, dps: 17.5, dpsLvl: 2.3, pull: 34, reach: 450 }, { c1: '#2d2150', c2: '#9d6df0' }),
    ],
    [
      ab('maelis', 2, 'Arcana', 'buffSelf', 'astralecho', 'Astral Echo',
        'The other one casts too. Your next spell happens twice. An ultimate is answered once it ends, by a smaller echo at 40% strength.',
        16, 20, 0.05, { dur: 8, echo: 1 }, { c1: '#cfc4e8', c2: '#6de0e8' }),
      ab('maelis', 2, 'Arcana', 'buffSelf', 'voidsight', 'Voidsight',
        'See the seams of things. For 6 s spells bite 30% deeper, and stolen starlight refills his mana.',
        14, 10, 0.05, { dur: 6, spellAmp: 0.3, manaGain: 38 }, { c1: '#6de0e8', c2: '#2d2150' }),
    ],
  ],
  ult: ab('maelis', 3, 'Ultimate', 'zone', 'eventhorizon', 'Event Horizon',
    'Maelis opens the door he was warned about. A black sun swallows the lane: monsters spiral into its heart, and when it closes, little is left. The more it swallows at once, the weaker its grip.',
    95, 110, 0.7, { r: 215, dur: 3.8, pull: 170, dps: 37, dpsLvl: 4, burst: 84, burstLvl: 8.5, blackhole: 1, reach: 500 }, { c1: '#1a1430', c2: '#9d6df0' }),
};

// ============================================================ MORRIGAN =======
const morrigan: HeroDef = {
  id: 'morrigan',
  name: 'Morrigan',
  epithet: 'Thornheart',
  attr: 'int',
  role: 'mage',
  path: ['codexcinders', 'heartwinter', 'infinitefolio', 'phoenixascendant', 'kingscrown'],
  blurb: 'The Verdant Witch of the Sundered Vale. The forest loved her so much it grew through her. She considers this an upgrade.',
  base: { str: 17, agi: 14, int: 24 },
  growth: { str: 1.7, agi: 1.4, int: 2.8 },
  baseDmg: 16.5, atkRange: 370, atkInterval: 1.25, ms: 167,
  weapon: 'staff',
  palette: { skin: '#bfe3b0', main: '#2e4d2a', trim: '#e85fb0', glow: '#7dff8a', hair: '#5d2a52' },
  slots: [
    [
      ab('morrigan', 0, 'Assault', 'projectile', 'briarlash', 'Briarlash',
        'A whip of living briar cracks down the lane, cutting deep and hauling the wounded toward her into one tidy heap.',
        7, 24, 0.25, { dmg: 82, lvl: 10.5, speed: 950, r: 30, pierce: 1, drag: 120, maxDist: 480 }, { c1: '#7dff8a', c2: '#2e4d2a' }),
      ab('morrigan', 0, 'Assault', 'zone', 'sporeburst', 'Sporeburst',
        'Lob a swollen seed-pod that bursts into choking spores. The poison keeps working long after the bang.',
        9, 28, 0.3, { r: 145, dmg: 28, lvl: 3.9, dps: 9.5, dpsLvl: 1.1, dur: 4, reach: 450 }, { c1: '#e85fb0', c2: '#7dff8a' }),
    ],
    [
      ab('morrigan', 1, 'Control', 'zone', 'strangleroots', 'Strangleroots',
        'Roots erupt and seize everything in the circle for 1.9 s, squeezing while they hold.',
        12, 32, 0.35, { r: 150, root: 1.9, dps: 10.5, dpsLvl: 1.3, dur: 3, reach: 430 }, { c1: '#2e4d2a', c2: '#7dff8a' }),
      ab('morrigan', 1, 'Control', 'zone', 'pollendaze', 'Pollen Daze',
        'A cloud of sweet madness. For 3 s monsters forget their orders and turn tooth and claw on each other, twice as hard.',
        14, 34, 0.3, { r: 165, confuse: 3.0, confuseDmg: 2, dur: 0.5, reach: 430 }, { c1: '#ffd1ec', c2: '#e85fb0' }),
    ],
    [
      ab('morrigan', 2, 'Arcana', 'buffSelf', 'lifebloom', 'Lifebloom',
        'Hungry vines drink the life of everything near her for 6 s and feed it back as her own.',
        13, 30, 0.1, { dur: 6, drainDps: 8.8, drainLvl: 1.2, drainR: 185, drainHeal: 0.4 }, { c1: '#7dff8a', c2: '#e85fb0' }),
      ab('morrigan', 2, 'Arcana', 'buffSelf', 'thornskin', 'Thornskin',
        'Bark and thorn sheathe her skin for 6 s: hard to wound, most of every wound cuts back, and the rising sap makes her spells bite 16% deeper.',
        12, 26, 0.1, { dur: 6, armor: 14, reflect: 0.6, spellAmp: 0.16 }, { c1: '#2e4d2a', c2: '#bfe3b0' }),
    ],
  ],
  ult: ab('morrigan', 3, 'Ultimate', 'summon', 'gardenofteeth', 'Garden of Teeth',
    'Morrigan plants three seeds and the lane grows a garden of snapping, man-high jaws for 12 s. The garden is always hungry. The garden is very fond of her: its bites heal her.',
    90, 100, 0.6, { count: 3, dur: 12, hp: 360, dmg: 43, range: 135, speed: 0, biteR: 60, feed: 0.12, reach: 470 }, { c1: '#7dff8a', c2: '#e85fb0', shape: 'snapper' }),
};

// ============================================================ THRAINN =======
const thrainn: HeroDef = {
  id: 'thrainn',
  name: 'Thrainn',
  epithet: 'Oathhammer',
  attr: 'str',
  role: 'tank',
  path: ['bastiondusk', 'worldcleaver', 'heartwinter', 'sanguine', 'kingscrown'],
  blurb: 'Last runesmith of the Under-Forge. He carries the hammer that built the mountain - and the grudge that emptied it.',
  base: { str: 26, agi: 12, int: 14 },
  growth: { str: 2.9, agi: 1.2, int: 1.5 },
  baseDmg: 44.5, atkRange: 60, atkInterval: 1.42, ms: 160,
  weapon: 'hammer',
  palette: { skin: '#e0a47a', main: '#6e5a3a', trim: '#6de0e8', glow: '#7df3ff', hair: '#d14f2a' },
  slots: [
    [
      ab('thrainn', 0, 'Assault', 'leapSlam', 'anvilfall', 'Anvilfall',
        'A short leap, a long fall. The hammer lands like a verdict and stuns everything around the dent for 0.9 s.',
        10, 30, 0.18, { dash: 240, dmg: 116, lvl: 13, ad: 0.78, r: 148, stun: 0.9 }, { c1: '#7df3ff', c2: '#6e5a3a' }),
      ab('thrainn', 0, 'Assault', 'projectile', 'hammerwave', 'Runic Hammerwave',
        'Slam the road and send a wide wave of rune-force rolling up the lane, battering monsters backward.',
        8, 26, 0.32, { dmg: 87, lvl: 10.5, ad: 0.65, speed: 430, r: 42, pierce: 1, knock: 80, maxDist: 520 }, { c1: '#6de0e8', c2: '#3a4a6e' }),
    ],
    [
      ab('thrainn', 1, 'Control', 'zone', 'chains', 'Chains of Khaz',
        'Rune-chains erupt from the stone and hold the circle fast for 1.9 s. The mountain does not let go quickly.',
        13, 32, 0.35, { r: 155, root: 1.9, dps: 20, dpsLvl: 3.1, dur: 2.6, reach: 400 }, { c1: '#7df3ff', c2: '#5a5a6e' }),
      ab('thrainn', 1, 'Control', 'wall', 'seismicrift', 'Seismic Rift',
        'Crack the lane open. The eruption tosses what stands on it; what tries to cross the fissure after does so slowly, and bleeding.',
        13, 30, 0.35, { len: 280, dur: 5, slow: 0.55, dps: 22, dpsLvl: 3.1, dmg: 62, lvl: 6.5, air: 0.5, reach: 380 }, { c1: '#e0a47a', c2: '#6e5a3a' }),
    ],
    [
      ab('thrainn', 2, 'Arcana', 'buffSelf', 'runeward', 'Runeward',
        'The old defensive runes flare awake for 5 s: a shield of light and a skin of stone.',
        12, 30, 0.1, { dur: 5, shield: 101, shieldLvl: 13.2, armor: 8 }, { c1: '#7df3ff', c2: '#6e5a3a' }),
      ab('thrainn', 2, 'Arcana', 'buffSelf', 'forgeheart', 'Forgeheart',
        'Stoke the furnace behind the ribs: wounds close, and for 5 s the hammer falls 30% heavier.',
        13, 28, 0.15, { heal: 62, healLvl: 8.8, dur: 5, dmgPct: 0.3 }, { c1: '#ff8c42', c2: '#6e5a3a' }),
    ],
  ],
  ult: ab('thrainn', 3, 'Ultimate', 'callDown', 'anvilofages', 'The Anvil of Ages',
    'Thrainn names a spot and the Under-Forge answers: a mountain-sized anvil falls out of the sky, flattening and stunning the line, and leaves a field of grinding runes.',
    85, 95, 0.5, { r: 185, delay: 1.1, dmg: 377, lvl: 26, ad: 0.9, stun: 1.6, fieldDur: 4, fieldSlow: 0.4, fieldDps: 44, reach: 500 }, { c1: '#7df3ff', c2: '#2a3a4e' }),
};

// =========================================================== SERAPHINE ======
const seraphine: HeroDef = {
  id: 'seraphine',
  name: 'Seraphine',
  epithet: 'Dawnvoice',
  attr: 'int',
  role: 'support',
  path: ['infinitefolio', 'phoenixascendant', 'codexcinders', 'kingscrown', 'heartwinter'],
  blurb: 'High cantor of a cathedral that no longer exists. The hymns survived her congregation. They are not gentle hymns.',
  base: { str: 15, agi: 13, int: 26 },
  growth: { str: 1.6, agi: 1.3, int: 3.0 },
  baseDmg: 18, atkRange: 400, atkInterval: 1.3, ms: 165,
  weapon: 'censer',
  palette: { skin: '#f2d4b0', main: '#f2ead8', trim: '#e3b341', glow: '#fff3c4', hair: '#9a5d2a' },
  slots: [
    [
      ab('seraphine', 0, 'Assault', 'projectile', 'aurumlance', 'Lance of Aurum',
        'A spear of compressed dawn, sung straight through the line. Every monster it pierces returns a little life to her.',
        7, 24, 0.25, { dmg: 81, lvl: 10, speed: 900, r: 24, pierce: 1, maxDist: 700, healHit: 4, healHitLvl: 0.48 }, { c1: '#fff3c4', c2: '#e3b341' }),
      ab('seraphine', 0, 'Assault', 'zone', 'censerburst', 'Censer Burst',
        'Hurl the burning censer: holy smoke sears the circle and leaves monsters swinging blind.',
        9, 28, 0.3, { r: 148, dmg: 36, lvl: 4.7, blind: 1, blindDur: 2.2, dps: 7.9, dpsLvl: 0.63, dur: 2.8, reach: 430 }, { c1: '#fff3c4', c2: '#9a5d2a' }),
    ],
    [
      ab('seraphine', 1, 'Control', 'zone', 'choirchains', 'Choir of Chains',
        'A hymn with hooks in it. Everything in the circle drags its feet against the harmony, at less than half speed.',
        12, 30, 0.3, { r: 168, dur: 4, slow: 0.55, dps: 12, dpsLvl: 2.2, reach: 450 }, { c1: '#e3b341', c2: '#f2ead8' }),
      ab('seraphine', 1, 'Control', 'zone', 'sanctified', 'Sanctified Ground',
        'Consecrate the road: enemies wade against the light while it knits every ally\'s wounds shut.',
        13, 32, 0.3, { r: 172, dur: 5, slow: 0.38, heal: 21, healLvl: 2.4, dps: 11.5, dpsLvl: 1.75, reach: 360 }, { c1: '#fff3c4', c2: '#7db8ff' }),
    ],
    [
      ab('seraphine', 2, 'Arcana', 'buffSelf', 'benediction', 'Benediction',
        'A verse for herself, for once: health restored and a choir-shield against what comes next. Nearby allies share the blessing.',
        12, 30, 0.15, { heal: 72, healLvl: 11, dur: 4, shield: 84, shieldLvl: 11, allyR: 340 }, { c1: '#fff3c4', c2: '#e3b341' }),
      ab('seraphine', 2, 'Arcana', 'buffSelf', 'litany', 'Litany of Zeal',
        'The fast hymn. The dangerous one. For 6 s spells bite 22% deeper, cooldowns run faster, and the censer swings double-time.',
        14, 26, 0.1, { dur: 6, asPct: 0.35, spellAmp: 0.22, haste: 0.27 }, { c1: '#e3b341', c2: '#9a5d2a' }),
    ],
  ],
  ult: ab('seraphine', 3, 'Ultimate', 'barrage', 'judgement', 'Judgement Choir',
    'Seraphine sings the verse that ended the cathedral: nine pillars of dawn descend one by one up the entire lane, each a held note made lethal.',
    90, 105, 0.6, { dur: 4.2, count: 9, r: 600, dmg: 85, lvl: 8.5, sweep: 1, hitR: 118, slow: 0.35, slowDur: 1.5 }, { c1: '#fff3c4', c2: '#e3b341', shape: 'pillar' }),
};

// ============================================================ KORRIGAN ======
const korrigan: HeroDef = {
  id: 'korrigan',
  name: 'Korrigan',
  epithet: 'Vex of the Undergutter',
  attr: 'agi',
  role: 'duelist',
  path: ['crimsonreaver', 'tempestfury', 'worldcleaver', 'sanguine', 'stormstriders'],
  blurb: 'The sewers under the Vale have a king. He has knives, a crown of teeth, and ten thousand loyal subjects with tails.',
  base: { str: 16, agi: 24, int: 13 },
  growth: { str: 1.8, agi: 2.7, int: 1.3 },
  baseDmg: 14, atkRange: 70, atkInterval: 1.0, ms: 188,
  weapon: 'blades',
  palette: { skin: '#b8a88a', main: '#3d4a2a', trim: '#9acd32', glow: '#b8e35c', hair: '#2a2a20' },
  slots: [
    [
      ab('korrigan', 0, 'Assault', 'projectile', 'festeringfan', 'Festering Fan',
        'A fan of three gutter-knives, each kissed with something that keeps working after the cut. Up close, one unlucky throat gets all three.',
        7, 26, 0.18, { dmg: 18, lvl: 2.3, ad: 0.15, speed: 660, r: 18, count: 3, spread: 0.56, dot: 12, dotLvl: 0.66, dotDur: 3.5, maxDist: 440 }, { c1: '#b8e35c', c2: '#3d4a2a' }),
      ab('korrigan', 0, 'Assault', 'leapSlam', 'gutterlunge', 'Gutter Lunge',
        'A rat-quick dash through the line. The wounded (below 35% health) are opened to the bone, and every one that dies gives back 1.5 s of the cooldown.',
        9, 26, 0.08, { dash: 300, dmg: 42, lvl: 5.4, ad: 0.39, line: 1, width: 74, execute: 0.9, execPct: 0.35, refund: 1.5, refundMax: 6 }, { c1: '#9acd32', c2: '#2a2a20' }),
    ],
    [
      ab('korrigan', 1, 'Control', 'mobileZone', 'ratswarm', 'Rat Swarm',
        'Whistle up a knee-high tide of subjects that follows your aim, gnawing and tangling whatever it runs over.',
        14, 32, 0.25, { dur: 5.5, r: 108, dps: 16, dpsLvl: 1.7, slow: 0.3, pull: 0, drift: 160, reach: 400 }, { c1: '#8a7a5d', c2: '#3d4a2a' }),
      ab('korrigan', 1, 'Control', 'zone', 'chokingsmog', 'Choking Smog',
        'A bottle of the Undergutter\'s finest air. Monsters in the cloud swing at memories, slowly, and cough up health.',
        13, 30, 0.25, { r: 158, dur: 4, blind: 1, slow: 0.25, dps: 6.6, dpsLvl: 0.89, reach: 380 }, { c1: '#6a7a5d', c2: '#3d4a2a' }),
    ],
    [
      ab('korrigan', 2, 'Arcana', 'buffSelf', 'verminskin', 'Verminskin',
        'Move like something that has survived a thousand boots: for 5 s he is much faster, heals quickly, and a third of the blows find nothing.',
        12, 26, 0.05, { dur: 5, msPct: 0.36, dodge: 0.33, hot: 8.8, hotLvl: 1.3 }, { c1: '#b8e35c', c2: '#2a2a20' }),
      ab('korrigan', 2, 'Arcana', 'buffSelf', 'plaguemonger', 'Plaguemonger',
        'For 7 s his knives drip: every attack poisons, and anything that dies rotting passes the rot along.',
        14, 30, 0.1, { dur: 7, plague: 1, dmgPct: 0.12, strikeDot: 4.6, strikeDotLvl: 0.62 }, { c1: '#9acd32', c2: '#4a5d23' }),
    ],
  ],
  ult: ab('korrigan', 3, 'Ultimate', 'beam', 'thousandteeth', 'King of a Thousand Teeth',
    'Korrigan raises his crown and the Undergutter empties: a living tide of rats pours past him up the whole lane, gnawing and dragging back everything above ankle height.',
    90, 100, 0.6, { dur: 3.8, dps: 92, dpsLvl: 8.6, width: 90, igniteDps: 13, igniteDur: 3, push: 80 }, { c1: '#8a7a5d', c2: '#3d4a2a', shape: 'rats' }),
};

// ============================================================= JORUUN =======
const joruun: HeroDef = {
  id: 'joruun',
  name: 'Joruun',
  epithet: 'Skybreaker',
  attr: 'str',
  role: 'bruiser',
  path: ['worldcleaver', 'heartwinter', 'sanguine', 'tempestfury', 'bastiondusk'],
  blurb: 'A storm giant who lost a bet with the sky and must carry its weather until he wins it back. He is trying very hard to win it back.',
  base: { str: 25, agi: 12, int: 16 },
  growth: { str: 2.8, agi: 1.2, int: 1.8 },
  baseDmg: 28, atkRange: 70, atkInterval: 1.4, ms: 163,
  weapon: 'fists',
  palette: { skin: '#8aa8c4', main: '#2d3a52', trim: '#ffe9a0', glow: '#ffec8a', hair: '#dfe6ff' },
  slots: [
    [
      ab('joruun', 0, 'Assault', 'targetStun', 'thunderfist', 'Thunderfist',
        'One punch, with the sky behind it. The biggest thing in reach is stunned for 1 s, and the lightning jumps to three of its neighbours for half.',
        9, 26, 0.28, { dmg: 67, lvl: 7.6, ad: 0.55, stun: 1.0, range: 230, strongest: 1, arcs: 3, arcPct: 0.5, arcR: 190 }, { c1: '#ffec8a', c2: '#2d3a52' }),
      ab('joruun', 0, 'Assault', 'projectile', 'stormhurl', 'Stormhurl',
        'Tear a boulder from the road, wrap it in lightning, and hurl it. The first body it meets is the centre of a very loud explosion.',
        8, 28, 0.38, { dmg: 49, lvl: 6.4, ad: 0.41, speed: 560, r: 28, pierce: 0, explodeR: 130, explodeDmg: 53, explodeLvl: 6.4, knock: 50, maxDist: 560 }, { c1: '#ffe9a0', c2: '#5a6a8a' }),
    ],
    [
      ab('joruun', 1, 'Control', 'zone', 'staticfield', 'Static Field',
        'Ground a stormcloud. Everything inside crackles and slows, and lightning keeps finding somebody new.',
        13, 32, 0.3, { r: 168, dur: 4.5, slow: 0.42, dps: 9.5, dpsLvl: 1.1, zapDmg: 26, zapLvl: 2.5, zapEvery: 0.6, reach: 420 }, { c1: '#ffec8a', c2: '#3a3458', shape: 'storm' }),
      ab('joruun', 1, 'Control', 'nova', 'galeclap', 'Galeclap',
        'Clap once. The thunderhead throws everything back and knocks the weapons out of every hand for 2.4 s.',
        11, 30, 0.28, { dmg: 53, lvl: 6.3, ad: 0.38, r: 188, knock: 90, disarm: 2.4 }, { c1: '#dfe6ff', c2: '#8aa8c4' }),
    ],
    [
      ab('joruun', 2, 'Arcana', 'buffSelf', 'chargedhide', 'Charged Hide',
        'His skin hums with stored voltage for 6 s: attackers taste 35% of it back, and his fists fall faster.',
        13, 28, 0.1, { dur: 6, reflect: 0.35, asPct: 0.3, armor: 4 }, { c1: '#ffec8a', c2: '#8aa8c4' }),
      ab('joruun', 2, 'Arcana', 'buffSelf', 'stormheart', 'Stormheart',
        'Swallow a little of the storm he carries: health and mana now, heavier fists for 5 s. It is not good for him. It is very good for him.',
        13, 24, 0.1, { heal: 78, healLvl: 10, manaGain: 35, dur: 5, dmgPct: 0.24 }, { c1: '#dfe6ff', c2: '#2d3a52' }),
    ],
  ],
  ult: ab('joruun', 3, 'Ultimate', 'barrage', 'openskywrath', 'Wrath of the Open Sky',
    'Joruun lets go of the sky he carries. For six seconds the storm picks its own fights, bolt after bolt hunting the costliest monsters anywhere in his lane.',
    85, 100, 0.6, { dur: 6, count: 12, r: 600, dmg: 86, lvl: 8.4, ad: 0.25, smart: 1, hitR: 92, stun: 0.4 }, { c1: '#ffec8a', c2: '#2d3a52', shape: 'bolt' }),
};

// ============================================================ TARVEK ========
// The tower architect. He barely fights - his ITEMS AND TRAINING empower his
// TOWERS instead of himself. Build anywhere in your lane; towers stand until
// smashed. Aim a build at a standing tower of the same kind and he repairs and
// overcharges it instead, so his hands are never idle.
const tarvek: HeroDef = {
  id: 'tarvek',
  name: 'Tarvek',
  epithet: 'the Wallwright',
  attr: 'int',
  role: 'builder',
  path: ['codexcinders', 'infinitefolio', 'kingscrown', 'heartwinter', 'phoenixascendant'],
  blurb: 'A siege-engineer who lets his works do the killing. Every coin he spends on steel and study, he spends on his towers - not himself. Build the gauntlet; let the lane walk into it.',
  base: { str: 20, agi: 12, int: 20 },
  growth: { str: 2.0, agi: 1.2, int: 2.4 },
  baseDmg: 37.5, atkRange: 74, atkInterval: 1.4, ms: 168,
  weapon: 'hammer',
  palette: { skin: '#d8b48a', main: '#4a4a3a', trim: '#e3a341', glow: '#ffcf5b', hair: '#6a5a3a' },
  slots: [
    [
      ab('tarvek', 0, 'Assault', 'buildTower', 'ballista', 'Ballista Spire',
        'Build a long-range spire that hammers the deepest invader, one heavy bolt at a time. Ground targets only. Build onto a standing Ballista to repair and overcharge it.',
        4, 16, 0.25, { perm: 1, goldCost: 25, r: 24, towerHp: 520, towerDmg: 38, towerRange: 300, fireRate: 0.95, reach: 320 }, { c1: '#ffcf5b', c2: '#4a4a3a', shape: 'ballista' }),
      ab('tarvek', 0, 'Assault', 'buildTower', 'splinter', 'Splinter Spire',
        'A rapid spire spitting splinter-bolts: less per hit, but it never stops. Ground targets only. Build onto a standing one to repair and overcharge it.',
        4, 16, 0.25, { perm: 1, goldCost: 25, r: 24, towerHp: 520, towerDmg: 17.5, towerRange: 240, fireRate: 0.4, reach: 320 }, { c1: '#ffe09a', c2: '#4a4a3a', shape: 'ballista' }),
    ],
    [
      ab('tarvek', 1, 'Control', 'buildTower', 'frostpylon', 'Frost Pylon',
        'A pylon that chills all who pass within its ring: 35% slower, with light frost damage. Stretch the gauntlet; keep them in the fire.',
        5, 18, 0.25, { perm: 1, goldCost: 35, r: 24, towerHp: 560, towerDmg: 12.5, towerRange: 165, towerSlow: 0.35, aura: 1, fireRate: 0.5, reach: 320 }, { c1: '#a8e0ff', c2: '#2a4a6a', shape: 'frost' }),
      ab('tarvek', 1, 'Control', 'buildTower', 'tarpylon', 'Tar Pylon',
        'Weeps hot tar in a wide ring: 30% slower, and a creeping burn that follows them out.',
        5, 18, 0.25, { perm: 1, goldCost: 30, r: 24, towerHp: 560, towerDmg: 10.5, towerRange: 165, towerSlow: 0.3, aura: 1, dot: 9, fireRate: 0.5, reach: 320 }, { c1: '#caa23a', c2: '#3a2e10', shape: 'tar' }),
    ],
    [
      ab('tarvek', 2, 'Arcana', 'buildTower', 'tempestcoil', 'Tempest Coil',
        'A storm-coil that arcs lightning across a cluster and strikes flyers from the sky for +60%. Your anti-air and your crowd-clearer in one.',
        6, 24, 0.25, { perm: 1, goldCost: 45, r: 25, towerHp: 520, towerDmg: 33, towerRange: 235, splash: 80, bonusAir: 0.6, fireRate: 1.05, reach: 320 }, { c1: '#7db8ff', c2: '#2d2150', shape: 'tempest' }),
      ab('tarvek', 2, 'Arcana', 'buildTower', 'flamebattery', 'Flame Battery',
        'Gouts of burning pitch across the ground: a bigger blast that keeps burning, no anti-air. For packed ground hordes.',
        6, 24, 0.25, { perm: 1, goldCost: 40, r: 25, towerHp: 520, towerDmg: 27, towerRange: 205, splash: 100, dot: 7, fireRate: 1.15, reach: 320 }, { c1: '#ff7733', c2: '#4a2a1a', shape: 'flame' }),
    ],
  ],
  ult: ab('tarvek', 3, 'Ultimate', 'buildTower', 'citadel', 'Citadel of Ages',
    'The masterwork: a towering fortress-cannon that scatters devastating fire across a wide field, slows the survivors, and answers the skies. One may stand at a time - cast it on the standing Citadel to rebuild and overcharge it.',
    85, 100, 0.8, { perm: 1, goldCost: 130, r: 44, towerHp: 3200, towerDmg: 89, towerRange: 330, splash: 125, bonusAir: 0.6, towerSlow: 0.3, fireRate: 0.95, reach: 340 }, { c1: '#ffcf5b', c2: '#ff7733', shape: 'citadel' }),
};

// ---------------------------------------------------------------------------

export const HEROES: HeroDef[] = [baldric, gorvana, thrainn, joruun, tarvek, sylri, vyrel, korrigan, maelis, morrigan, seraphine];

export const HERO_BY_ID: Record<string, HeroDef> = Object.fromEntries(HEROES.map(h => [h.id, h]));

const allAbilities: AbilityDef[] = HEROES.flatMap(h => [...h.slots.flat(), h.ult]);
export const ABILITY_BY_ID: Record<string, AbilityDef> = Object.fromEntries(allAbilities.map(a => [a.id, a]));

/** body radius px per champion */
export const HERO_R: Record<string, number> = {
  baldric: 20, gorvana: 21, thrainn: 19, joruun: 23, tarvek: 18, sylri: 15, vyrel: 16, korrigan: 15, maelis: 16, morrigan: 16, seraphine: 16,
};

export const ATTR_LABEL: Record<string, string> = { str: 'Strength', agi: 'Agility', int: 'Intelligence' };
export const ATTR_COLOR: Record<string, string> = { str: '#ff7a5c', agi: '#7df3a0', int: '#7db8ff' };
export const ROLE_LABEL: Record<string, string> = { bruiser: 'Bruiser', tank: 'Tank', marksman: 'Marksman', duelist: 'Duelist', mage: 'Mage', support: 'Support', builder: 'Builder' };
