// Which sounds an event makes for this listener. Pure lookups (plus a small memory of recent casts); src/audio/bank.ts plays the result.
import { castlePos, laneCenterX } from '../data/constants';
import { ABILITY_BY_ID, HEROES } from '../data/heroes';
import { ITEM_BY_ID } from '../data/items';
import { BOSSES, UNITS, WILDLIFE } from '../data/units';
import { HEFT, type Blow } from '../feel';
import type { GameEvent, GameState, HeroState, TeamId, UnitState, Vec } from '../types';

export interface Cue { name: string; x?: number; y?: number; gain?: number; rate?: number; delay?: number; bus?: 'sfx' | 'ui' | 'own'; stops?: string; /** how far the rest of the battle steps back for it, 0 to 1 */ push?: number; /** heard across the whole field, never below this share */ least?: number }
export interface Ctx { player: number; team: TeamId; game?: GameState | null }

/** the match being heard: set by soundsFor, read by the scene watcher and the footsteps */
export const heard: { game: GameState | null; player: number; team: TeamId; hero: string; sky: string } = { game: null, player: -1, team: 0, hero: '', sky: 'gold' };

// seconds from the start of a swing sound to the blow. The air is loudest a moment earlier: that small gap is what makes the blow stand out. Ranged champions make their sound at the release
const LEAD: Record<string, number> = { baldric: 0.2, gorvana: 0.22, thrainn: 0.26, joruun: 0.22, tarvek: 0.19, vyrel: 0.11, korrigan: 0.09, morrigan: 0.1 };
const ULEAD: Record<string, number> = { ogre: 0.28, golem: 0.22, siege: 0.16, wyvern: 0.22, avatar: 0.3, titan: 0.36, 'titan:slam': 0.6, 'avatar:slam': 0.5, 'ogre:smash': 0.45, 'siege:ram': 0.5, 'wyvern:spit': 0.18, 'titan:charge': 1, 'titan:roar': 0.5, 'avatar:roar': 0.4 };
export const STEP: Record<string, 'light' | 'medium' | 'heavy'> = { baldric: 'heavy', gorvana: 'heavy', thrainn: 'heavy', joruun: 'heavy', tarvek: 'medium', seraphine: 'medium' };
const MAT: Record<string, string> = { skeleton: 'bone', necro: 'ghost', priest: 'ghost', banner: 'ghost', revenant: 'ghost', wisp: 'ghost', golem: 'stone', avatar: 'stone', titan: 'stone', siege: 'wood', baldric: 'armour', thrainn: 'armour', tarvek: 'armour', seraphine: 'armour', joruun: 'stone', morrigan: 'wood', maelis: 'ghost' };
const PROC: Record<string, string> = { stormfang: 'chain', tempestfury: 'chain', skysplitter: 'skybolt', aegissun: 'block', bastiondusk: 'nova', phoenix: 'phoenix', phoenixascendant: 'phoenix', skyfire: 'fire', codexcinders: 'fire', windriders: 'dash', stormstriders: 'storm', kingscrown: 'summon', heartwinter: 'frost', wyrmguard: 'frost', folio: 'echo', infinitefolio: 'echo', crimsonreaver: 'drain', sanguine: 'drain', bloodthorn: 'drain', worldcleaver: 'quake', dragonmaw: 'quake' };
/** projectile abilities whose bite is only visible as damage: how long after the cast it may still be the projectile */
const FLIGHT: Record<string, number> = { moonpiercer: 1.1, twinshade: 1.2, twinfang: 2.4, hammerwave: 2.6, briarlash: 1, aurumlance: 1.2, festeringfan: 1 };
const IMPACT: Record<string, string> = { slam: '.hit', burst: '.hit', collapse: '.hit', anvilhit: '.hit', star: '.hit', pillar: '.hit', chomp: '.hit', plague: '.hit' };
const HAS_HIT = new Set('anvilfall anvilofages aurumlance briarlash collapsingstar festeringfan gardenofteeth hammerwave judgement magmamaul moonpiercer openskywrath plaguemonger riftbolt slipstream starfall stormhurl sylvanmurmur twinfang twinshade'.split(' '));

const NONE: Cue[] = [], casts = new Map<string, number>();
const heroes = (g?: GameState | null): HeroState[] => (g ? g.teams.flatMap(t => t.players.map(p => p.hero)) : []);
const heroOf = (g: GameState | null | undefined, id: number) => { if (g) for (const t of g.teams) for (const p of t.players) if (p.id === id) return p.hero; return null; };
const unitOf = (g: GameState | null | undefined, id: number): UnitState | null => { if (g) for (const u of g.units) if (u.id === id) return u; return null; };
const nearest = (g: GameState | null | undefined, at: Vec, team: TeamId) => { let b: HeroState | null = null, d = 1e9; for (const h of heroes(g)) if (h.team === team) { const q = Math.hypot(h.pos.x - at.x, h.pos.y - at.y); if (q < d) { d = q; b = h; } } return b; };

export function soundsFor(e: GameEvent, c: Ctx): Cue[] {
  const g = c.game, me = c.player, my = c.team, t = g?.t ?? 0; heard.game = g ?? null; heard.player = me; heard.team = my;
  if (me >= 0 && heard.hero === '') heard.hero = heroOf(g, me)?.defId ?? ''; if (e.t === 'drum' || e.t === 'recall' || e.t === 'swing') heard.hero = heroOf(g, me)?.defId ?? heard.hero;
  const at = (name: string, p?: Vec | null, gain = 1, delay = 0, rate = 1): Cue => ({ name, x: p?.x, y: p?.y, gain, delay, rate }), ui = (name: string, gain = 1, delay = 0): Cue => ({ name, gain, delay, bus: 'ui' }), own = (p?: number) => (p === me ? 1 : 0.5), swat = (p?: number) => (p === me ? 1 : 0.34) /* other champions' ordinary blows matter least */, mine = (q: Cue, p?: number, push = 0): Cue => (p === me && me >= 0 ? { ...q, bus: 'own', push } : q), gate = (l: TeamId) => ({ x: laneCenterX(l), y: 140 }), keep = (l: TeamId) => castlePos(l);
  switch (e.t) {
    case 'castStart': { const h = heroOf(g, e.player), id = h?.defId ?? ABILITY_BY_ID[e.abId]?.hero, k = own(e.player); if (!id) return NONE; if (e.ult) return [{ ...at(`call.${id}`, e.pos, e.player === me ? 1 : 0.85), least: 0.45 }]; const o: Cue[] = []; if (LEAD[id] && e.hitIn > 0.12) o.push(mine(at(`swing.${id}`, e.pos, 1.1 * k, Math.max(0, e.hitIn - LEAD[id] * 1.2), 0.82), e.player)); return o; }
    case 'castBroken': return e.ult || e.player === me ? [{ ...at('recall.cancel', e.pos, e.horn ? 0 : own(e.player)), stops: `call.${heroOf(g, e.player)?.defId ?? ''}` }] : NONE; // an ultimate that never came falls silent
    case 'cast': { casts.set(e.abId + e.player, t); const o = [mine(at(e.abId, e.pos, e.ult ? Math.max(0.8, own(e.player)) : own(e.player)), e.player, e.ult ? 0.3 : 0)]; if (e.player === me) o.push(mine(at(e.ult ? 'let.go' : 'let', e.pos, 1, 0, 1.12 - 0.2 * (HEFT[heard.hero] ?? 0.6)), me, e.ult ? 0.4 : 0.1)); return o; }
    case 'swing': { const h = heroOf(g, e.player); if (!h) return NONE; const L = LEAD[h.defId], o = [mine(at(`swing.${h.defId}`, h.pos, swat(e.player), Math.max(0, e.hitIn - (L ?? 0))), e.player)]; return o; }
    case 'hit': { const h = heroOf(g, e.player), k = swat(e.player), foe = e.id >= 0 ? unitOf(g, e.id)?.defId : heroOf(g, -e.id - 2)?.defId; const o = [mine(at(`hit.${h?.defId ?? 'baldric'}`, e.pos, k), e.player, e.crit ? 0.35 : 0.16)]; if (foe === 'grub') o.push(at('u.grub.squeak', e.pos)); else o.push(mine(at(`mat.${MAT[foe ?? ''] ?? 'flesh'}`, e.pos, k), e.player)); if (e.crit) o.push(mine(at('crit', e.pos, k), e.player, 0.4)); if (h?.buffs?.some(b => b.id === 'colossus')) o.push(at('proc.nova', e.pos, 0.5 * k, 0, 0.8)); return o; }
    case 'dmg': {
      if (e.target === 'hero' && e.id !== undefined && e.amount > 0) { const h = heroOf(g, e.id); if (!h) return NONE; const f = e.amount / (h.d?.maxHp || 1000), k = own(e.id); if (f < 0.012) return NONE; const o = [at(`mat.${MAT[h.defId] ?? 'flesh'}`, e.pos, Math.min(1.5, 0.55 + f * 8) * k)]; return o; }
      if (e.by && e.target !== 'castle' && FLIGHT[e.by] && e.amount > 0) { for (const h of heroes(g)) { const s = casts.get(e.by + h.player); if (s !== undefined && t - s < FLIGHT[e.by] && t >= s) return [mine(at(e.by + '.hit', e.pos, own(h.player)), h.player)]; } } return NONE;
    }
    case 'death': { const k = e.player === me ? 1 : 0.6; if (e.defId === 'imp') return [at('u.imp.attack', e.pos, 0.8, 0, 1.15)]; if (e.launched && Math.random() < 0.2) return [at(`u.${e.defId}.die`, e.pos, k), at('proc.dash', e.pos, 0.3, 0, 0.8)]; return [at(`u.${e.defId}.die`, e.pos, k)]; }
    case 'uswing': { const u = unitOf(g, e.id); if (u) return [at(`u.${u.defId}.attack`, u.pos, 1, Math.max(0, e.hitIn - (ULEAD[u.defId] ?? 0.1)))]; const s = g?.summons.find(q => q.id === e.id); return s ? s.kind === 'owl' ? [at('sylvanmurmur.hit', s.pos, 1, e.hitIn)] : s.kind === 'knight' ? [at('u.knight.attack', s.pos, 1, Math.max(0, e.hitIn - 0.15))] : NONE : NONE; }
    case 'uact': { const u = unitOf(g, e.id); if (!u) return NONE; const k = `${u.defId}:${e.kind}`; return [at(`u.${u.defId}.${e.kind}`, u.pos, 1, Math.max(0, e.hitIn - (ULEAD[k] ?? 0.12)))]; }
    case 'telegraph': { if (e.tg.src === 'imp:blast') return [at('u.imp.fuse', e.tg.pos, 1, Math.max(0, e.tg.t1 - e.tg.t0 - 0.62))]; const h = heroOf(g, me); return h && e.tg.lane === my && Math.hypot(h.pos.x - e.tg.pos.x, h.pos.y - e.tg.pos.y) < e.tg.r + 190 ? [at('telegraph', e.tg.pos)] : NONE; }
    case 'telegraphHit': { const [d, k] = e.tg.src.split(':'); if (k === 'blast' || k === 'roar') return NONE; return [at(`u.${d}.${k}.hit`, e.tg.pos)]; }
    case 'land': return e.ab && HAS_HIT.has(e.ab) ? NONE : [at(`step.${STEP[heroOf(g, e.player)?.defId ?? ''] ?? 'light'}`, e.pos, 1.8 * own(e.player), 0, 0.85)];
    case 'impact': {
      const ab = e.ab ?? '', k = own(e.player);
      if (ab.startsWith('tower:')) return [at(ab === 'tower:tempest' ? 'tower.tempest' : ab === 'tower:citadel' ? 'tower.citadel.hit' : 'tower.burst', e.pos)];
      if (ab === 'eventhorizon') return e.kind === 'collapse' ? [at('eventhorizon.end', e.pos)] : NONE; if (ab === 'veilstep') return e.kind === 'burst' ? [at('veilstep.end', e.pos, k)] : NONE; if (ab === 'aegisdawn' && e.kind === 'nova') return [at('proc.nova', e.pos, k)];
      if (ab === 'nullcage') return e.kind === 'collapse' ? [mine(at('riftbolt.hit', e.pos, 1.1 * k, 0, 0.85), e.player)] : NONE;
      if (ab === 'slipstream') return e.kind === 'blink' ? [mine(at('slipstream.hit', e.pos, k), e.player)] : NONE; if (e.kind === 'bolt') return ab === 'openskywrath' ? [at('openskywrath.hit', e.pos)] : ABILITY_BY_ID[ab] ? [at('proc.chain', e.pos, 0.45 * k)] : NONE;
      if (e.kind === 'explode') return [at('u.imp.die', e.pos)]; if (e.kind === 'towerfall') return [at('tower.fall', e.pos)]; if (e.kind === 'wallslam') return [at('mat.stone', e.pos, 1.7, 0, 0.8), at('mat.flesh', e.pos, 1.3)]; if (IMPACT[e.kind] && HAS_HIT.has(ab)) return [mine(at(ab + IMPACT[e.kind], e.pos, k), e.player)]; return NONE;
    }
    case 'proc': { const p = PROC[e.itemId]; return p ? [at('proc.' + p, e.pos, 0.85)] : NONE; }
    case 'spawn': { if (e.defId === 'titan' || e.defId === 'grub') return NONE; const tier = [...UNITS, ...WILDLIFE].find(u => u.id === e.defId)?.tier ?? 1; return tier === 3 || Math.random() < (tier === 2 ? 0.5 : 0.14) ? [at(`u.${e.defId}.spawn`, e.pos, 1, Math.random() * 0.4)] : NONE; }
    case 'drum': return [ui('drum'), at('gate', gate(my), 1, 0.25)];
    case 'march': { const theirs = e.lane === my; if (e.levy) return theirs ? [at('horde.march', gate(e.lane), 0.4, 0.9)] : NONE; /* the horns belong to the drum */ const big = e.ids.length > 5 || e.ids.some(i => !/^(skeleton|goblin)$/.test(i)); if (!theirs) return [ui('horn.ours', big ? 0.75 : 0.4, 0.75)]; return [ui('horn.theirs', big ? 0.95 : 0.5, 1.75), at('horde.march', gate(e.lane), Math.min(1.5, 0.6 + e.ids.length / 14), 0.9)]; }
    case 'grub': return [at('u.grub.squeak', e.pos, 1.4), at('relic.spawn', e.pos, 0.8)]; case 'grubCoins': return e.amount > 40 ? [at('u.grub.die', e.pos)] : [at('u.grub.coins', e.pos)];
    case 'recall': return e.phase === 'start' ? [at('recall.start', e.pos, own(e.player))] : [{ ...at(e.phase === 'done' ? 'recall.done' : 'recall.cancel', e.pos, own(e.player)), stops: 'recall.start' }];
    case 'multikill': return e.player !== me ? NONE : e.count >= 12 && e.count % 6 === 0 ? [ui('multi.3')] : e.count === 7 ? [ui('multi.2')] : e.count === 4 ? [ui('multi.1')] : NONE;
    case 'income': return e.player === me ? [ui('ui.income', 1, 0.5)] : NONE; case 'gold': return e.player === me && e.pos ? [ui('ui.gold', Math.min(1.6, 0.7 + e.amount / 90))] : NONE;
    case 'tome': return e.player === me ? [ui('ui.council', 0.9), ui('ui.level', 0.55, 1.12)] : NONE;
    case 'boonOffer': return e.player === me ? [ui('ui.council', 0.9, 0.45)] : NONE; case 'boon': return e.player === me ? [ui('ui.masterwork', 0.9)] : NONE;
    case 'levelup': return e.player === me ? [ui('ui.level')] : NONE; case 'skillup': return e.player === me ? [at('ui.skill', e.pos, 0.5, 0.06)] : NONE;
    case 'forge': { const top = ITEM_BY_ID[e.itemId]?.tier === 'masterwork', n = top ? 'ui.masterwork' : ITEM_BY_ID[e.itemId]?.tier === 'basic' ? 'ui.buy' : 'ui.forge'; return e.player === me ? [ui(n)] : top && e.team !== my ? [ui('ui.forge', 0.3)] : NONE; }
    case 'castleHit': { const T = g?.teams[e.team], f = T ? e.amount / T.castleMaxHp : 0, o = [at('castle.hit', keep(e.team), Math.min(1.5, 0.6 + f * 60))]; if (e.team === my && T && T.castleHp < T.castleMaxHp * 0.25 && f > 0) o.push(ui('castle.crit', 0.8)); return o; }
    case 'castleShot': return [at('castle.shot', e.from, 0.9)]; case 'volley': return [at('volley', { x: keep(e.team).x, y: keep(e.team).y - 160 })];
    case 'repair': return [at('castle.repair', keep(e.team), e.team === my ? 1.2 : 0.8)]; case 'upgrade': return e.team === my ? [ui('keep.up')] : [ui('horn.theirs', 0.5)];
    case 'heroDeath': { const h = nearest(g, e.pos, e.team), o: Cue[] = h ? [at(`fall.${h.defId}`, e.pos, h.player === me ? 1.1 : 1)] : []; if (h && h.player === me) o.push(ui('herodeath', 1, 0.15)); else o.push(at('clash.ko', e.pos, 0.4)); return o; }
    case 'heroSpawn': { const h = nearest(g, e.pos, e.team); return [at('respawn', e.pos, h && h.player === me ? 1.1 : 0.6)]; }
    case 'underdog': return e.on && e.team === my ? [ui('underdog')] : NONE; case 'twilight': return [ui('twilight')]; case 'deny': return e.player === me ? [ui('ui.deny')] : NONE;
    case 'rune': return e.lane === my ? [at('relic.spawn', e.pos)] : NONE; case 'runeGet': return e.player === me ? [ui('relic.' + e.kind)] : [at('relic.' + e.kind, e.pos, 0.5)];
    case 'forgeMastery': return e.team !== my ? NONE : e.complete ? [ui('mastery')] : [ui('ui.council', 0.8, 0.9)];
    case 'clashWarn': return [ui('clash.call')]; case 'clashStart': return [ui('clash.start')]; case 'clashKO': return [ui('clash.ko')]; case 'clashEnd': return [e.winner === -1 ? ui('clash.call', 0.5) : ui(e.winner === my ? 'clash.win' : 'clash.lose')];
    case 'bossWarn': return [ui('siege.warn')]; case 'bossSpawn': return [ui('u.titan.spawn', e.lane === my ? 1 : 0.55)]; case 'bossSlain': return e.team === my ? [ui('siege.slain', 1, 1.1)] : [ui('siege.slain', 0.35, 1.1)]; case 'bossBreach': return [at('u.titan.bite', keep(e.team), 1.3), ui('siege.breach', e.team === my ? 1 : 0.5, 0.35)];
    case 'tower': case 'send': case 'buy': case 'sell': case 'win': return NONE; // the cast, the interface or the music already says it
  }
  return NONE;
}

const struck = new Map<string, number>(), SIZE = new Map([...UNITS, ...WILDLIFE, ...BOSSES].map(u => [u.id, u.id === 'titan' || u.tier >= 3 ? 'l' : u.tier === 2 ? 'm' : 's'])); let run = 0, runAt = -9;
/** What came of your own blows, on top of what the events themselves sound like: the weight of an ability in what it struck, and every kill. Quick kills climb the scale, so a good sweep plays a run */
export function blowSounds(blows: Blow[], evs: GameEvent[], c: Ctx): Cue[] {
  if (c.player < 0) return NONE; const o: Cue[] = [], t = c.game?.t ?? 0; if (t < runAt) { run = 0; runAt = -9; struck.clear(); } // a new battle
  for (const b of blows) if (b.by !== 'attack' && b.hero) {
    const last = t - (struck.get(b.by) ?? -9); if (last < 0.1 && b.power < 0.35) continue; struck.set(b.by, t); const k = last < 0.4 ? 0.7 : 1, p = b.power;
    o.push({ name: `blow.${b.hero}`, x: b.at.x, y: b.at.y, bus: 'own', gain: (0.36 + Math.pow(p, 0.6)) * k, rate: 1.12 - 0.2 * p, push: 0.1 + 0.5 * p }); if (p > (b.ult ? 0.42 : 0.88)) o.push({ name: 'boom', x: b.at.x, y: b.at.y, bus: 'own', gain: (0.5 + 0.5 * p) * k, rate: 1.06 - 0.12 * p, push: 0.7 });
  }
  let n = 0; for (const e of evs) if (e.t === 'death' && e.player === c.player && n < 5) { run = t - runAt < 1.2 ? run + 1 : 0; runAt = t; const z = SIZE.get(e.defId) ?? 's'; o.push({ name: `kill.${z}`, x: e.pos.x, y: e.pos.y, bus: 'own', delay: n * 0.05, gain: (1 - n * 0.08) * (blows.some(b => b.by === e.by) ? 1 : 0.55) /* fallen to a tower or a poison */, rate: z === 's' ? Math.pow(2, Math.min(run, 9) / 12) : 1, push: z === 'l' ? 0.6 : z === 'm' ? 0.3 : 0.12 }); n++; }
  return o;
}

/** every name the game can ask for; audio/check.ts makes sure each one exists */
export const ALL_SOUNDS: string[] = [
  ...Object.keys(ABILITY_BY_ID), ...[...HAS_HIT].map(a => a + '.hit'), 'veilstep.end', 'eventhorizon.end', 'colossus.end', 'wyrmfire.end', 'tempest.end', 'thousandteeth.end', 'twinfang.end',
  ...'bannervale magmamaul twinfang emberhide wyrmfire chains seismicrift anvilofages staticfield chargedhide openskywrath windwall tempest ratswarm chokingsmog thousandteeth gravitywell eventhorizon sporeburst strangleroots lifebloom censerburst choirchains sanctified tower.frost tower.tar u.titan horde.light horde.heavy'.split(' ').map(a => a + '.loop'), 'heart',
  ...HEROES.flatMap(h => [`swing.${h.id}`, `hit.${h.id}`, `blow.${h.id}`, `call.${h.id}`, `fall.${h.id}`]),
  ...[...UNITS, ...WILDLIFE.filter(u => u.id !== 'grub'), ...BOSSES].flatMap(u => [`u.${u.id}.die`, `u.${u.id}.spawn`, ...(u.id === 'wisp' ? [] : [`u.${u.id}.attack`])]), 'u.knight.attack',
  ...'imp.fuse ogre.smash ogre.smash.hit priest.heal banner.rally necro.raise siege.ram siege.ram.hit wyvern.spit wyvern.spit.hit avatar.slam avatar.slam.hit avatar.roar titan.slam titan.slam.hit titan.roar titan.charge titan.charge.hit titan.bite grub.squeak grub.coins grub.die'.split(' ').map(a => 'u.' + a),
  ...['ballista', 'splinter', 'tempest', 'flame', 'citadel'].map(k => 'tower.' + k), 'tower.ballista.hit', 'tower.splinter.hit', 'tower.citadel.hit', 'tower.burst', 'tower.fall', ...new Set(Object.values(PROC).map(p => 'proc.' + p)), ...['flesh', 'bone', 'armour', 'stone', 'wood', 'ghost'].map(m => 'mat.' + m), 'crit', 'kill.s', 'kill.m', 'kill.l', 'boom', 'let', 'let.go', 'step.light', 'step.medium', 'step.heavy',
  ...'drum drum.tick horn.ours horn.theirs horde.march gate castle.hit castle.crit castle.shot castle.repair keep.up volley telegraph telegraph.hit clash.call clash.start clash.ko clash.win clash.lose siege.warn siege.slain siege.breach twilight underdog respawn herodeath mastery relic.spawn relic.bounty relic.haste relic.power recall.start recall.done recall.cancel multi.1 multi.2 multi.3'.split(' '),
  'sky.rain', 'sky.wind', 'sky.night', 'sky.thunder',
  ...'hover click tab open close deny buy sell send council forge masterwork skill level gold income ready'.split(' ').map(n => 'ui.' + n),
];
