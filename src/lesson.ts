// The first battle, for somebody who has never played. It is a real battle by the real rules; this file only decides what comes down the road and when, and waits until each thing has been done once.
// One thing to do at a time, at most eight words, and the thing itself lights up. Nothing is explained before it is needed, and what somebody already did by himself is not asked again.
import * as E from './engine';
import { C, laneCenterX } from './data/constants';
import { HERO_BY_ID } from './data/heroes';
import { ITEM_BY_ID } from './data/items';
import type { GameEvent, GameState, PlayerState, UnitState, Vec } from './types';

/** what to do now. {tokens} in the words are filled with the player's own keys by the interface */
export interface Task { id: string; n: number; of: number; title: string; sub: string; /** the part of the HUD that lights up (CSS selector) */ at: string; /** a place on the road, in engine px */ spot: Vec | null; /** it is something to strike, not somewhere to go */ foe: boolean; done: boolean }
interface Step { id: string; title: () => string; sub: () => string; /** said instead of sub when nothing happens for a while */ late?: string; at?: () => string; spot?: () => Vec | null; foe?: boolean; begin?: () => void; tick?: () => void; done: () => boolean; /** seconds the praise stays */ rest?: number }

export const LESSON_HERO = 'gorvana', LESSON_FOE = 'thrainn';
const NEVER = 1e9;

export class Lesson {
  private i = -1; private t0 = 0; private doneAt = -1; private pack: UnitState[] = []; private casts = 0; private ults = 0; private dodged = 0; private struck = 0; private drums = 0; private home = false; private peek = 0; private over = false; private steps: Step[]; task: Task | null = null;
  constructor(private g: GameState, private me: PlayerState, private io: { panel(): string | null; peeking(): boolean }) {
    Object.assign(g, { drumAt: NEVER, levyAt: NEVER, boonsOff: true, nextGrubAt: NEVER, nextBossAt: NEVER, nextClashAt: NEVER, nextRuneAt: NEVER, nextTwilightAt: NEVER, nextWildAt: [NEVER, NEVER] }); g.teams[1].players[0].ai = null; me.gold = 0; this.steps = this.script(); this.next(); this.show();
  }
  private get foe() { return this.g.teams[1].players[0]; }
  /** monsters on the road ahead of the champion, in a loose crowd */
  private spawn(ids: string[], ahead: number, o: { hp?: number; pow?: number; wide?: number } = {}) {
    const g = this.g, h = this.me.hero, cols = Math.min(ids.length, o.wide ?? 4), y0 = Math.max(C.SPAWN_Y + 30, h.pos.y - ahead); this.pack = [];
    ids.forEach((id, k) => { const row = Math.floor(k / cols), n = Math.min(cols, ids.length - row * cols), u = E.debugSpawn(g, id, 0, { x: laneCenterX(0) + ((k % cols) - (n - 1) / 2) * 42 + (g.rng() - 0.5) * 10, y: Math.max(C.SPAWN_Y, y0 - row * 40) }); u.hp = u.maxHp = Math.round(u.maxHp * (o.hp ?? 1)); u.pow = o.pow ?? 1; this.pack.push(u); });
  }
  private alive() { return this.pack.filter(u => u.hp > 0 && this.g.units.includes(u)); }
  private nearest(): Vec | null { let b: Vec | null = null, d = 1e9; for (const u of this.alive()) { const q = Math.hypot(u.pos.x - this.me.hero.pos.x, u.pos.y - this.me.hero.pos.y); if (q < d) { d = q; b = u.pos; } } return b; }
  private rich(n: number) { if (this.me.gold < n) this.me.gold = Math.ceil(n); }
  /** the ability the player learned first: that is the one he gets to throw */
  private slot() { const i = this.me.hero.ranks.findIndex((r, k) => k < 3 && r > 0); return i < 0 ? 0 : i; }
  private ready() { const h = this.me.hero; h.mana = h.d.maxMana; h.cds = [0, 0, 0, 0]; }
  private learn(slot: number) { const h = this.me.hero; if (h.ranks[slot] < 1) { if (h.skillPoints < 1) h.skillPoints = 1; E.allocSkill(this.g, this.me, slot); } }

  private script(): Step[] {
    const g = this.g, me = this.me, h = me.hero, T = () => g.t - this.t0; let goal: Vec = { x: 0, y: 0 }, called = 0, wealth = 0;
    return [
      { id: 'walk', title: () => '{walk}', sub: () => 'Follow the light.', late: '{walklate}', begin: () => { goal = { x: laneCenterX(0) + 30, y: h.pos.y - 210 }; }, spot: () => goal, done: () => Math.hypot(h.pos.x - goal.x, h.pos.y - goal.y) < 48 },
      { id: 'fight', title: () => '{attack}', sub: () => 'Standing still, you strike on your own.', late: 'Go close to them. The axes do the rest.', begin: () => this.spawn(['skeleton', 'skeleton', 'skeleton'], 205, { hp: 0.7, pow: 0.5, wide: 3 }), spot: () => this.nearest(), foe: true, done: () => !this.alive().length },
      { id: 'learn', title: () => 'Learn your first ability', sub: () => 'Click the green mark, or press {learn0}.', at: () => '.upg.q0', done: () => h.ranks.some(r => r > 0) },
      { id: 'cast', title: () => `Press {ab${this.slot()}}`, sub: () => (this.slot() < 2 ? 'It strikes where your mouse points.' : 'It makes you stronger for a while.'), late: 'Point at the goblins first, then press {ab' + this.slot() + '}.', at: () => `.ab.q${this.slot()}`, spot: () => this.nearest(), foe: true, begin: () => { this.learn(this.slot()); this.ready(); this.casts = 0; this.spawn(Array(8).fill('goblin'), 170, { hp: 0.8, pow: 0.4 }); }, tick: () => { if (!this.casts && !this.alive().length) this.spawn(Array(8).fill('goblin'), 190, { hp: 0.8, pow: 0.4 }); }, done: () => this.casts > 0, rest: 1.6 },
      { id: 'danger', title: () => (this.dodged ? 'Well dodged. Finish him!' : this.struck ? 'Red ground: step out of it' : 'Red ground? Step out of it!'), sub: () => (this.dodged ? 'The bigger the monster, the more it pays.' : 'Big ones show where they will strike.'), begin: () => { this.dodged = this.struck = 0; this.spawn(['ogre'], 235, { hp: 0.9, pow: 0.55 }); }, tick: () => { if (!this.alive().length && !this.dodged && !this.struck) this.spawn(['ogre'], 290, { hp: 0.9, pow: 0.55 }); }, done: () => !this.alive().length && this.dodged + this.struck > 0 },
      { id: 'home', title: () => 'Hurt? Press {recall} to go home', sub: () => 'The fountain at your keep heals you.', at: () => '.itm.rc', begin: () => { h.hp = Math.min(h.hp, h.d.maxHp * 0.36); h.recallReadyAt = 0; this.home = false; }, done: () => this.home || Math.hypot(h.pos.x - (laneCenterX(0) - 100), h.pos.y - C.FOUNTAIN) < C.FOUNTAIN_R },
      { id: 'send', title: () => 'Send monsters at the enemy', sub: () => 'Each one raises your income for good.', late: 'Press {send} a few times.', at: () => '.muster', begin: () => { this.rich(200); }, done: () => me.sendQueue.length >= 5 || (me.sendQueue.length > 1 && T() > 14) },
      { id: 'drum', title: () => 'The War Drum sends them off', sub: () => `It also pays you, every ${C.DRUM_PERIOD} seconds.`, at: () => '.drum', begin: () => { this.drums = 0; g.drumAt = g.t + 5; this.foe.sendQueue.length = 0; }, done: () => this.drums > 0, rest: 2.4 },
      { id: 'watch', title: () => 'Hold {peek} to see them march', sub: () => 'If they reach the keep, they break it.', at: () => '.mb.eye', begin: () => { this.peek = 0; const T1 = g.teams[1]; T1.castleHp = Math.min(T1.castleHp, T1.castleMaxHp * 0.4); }, tick: () => { if (this.io.peeking()) this.peek += C.DT; }, done: () => this.peek > 1.2 },
      { id: 'forge', title: () => 'Open the Forge', sub: () => 'Press {forge}. Gold is for spending.', at: () => '.shopb[data-p=forge]', begin: () => { const id = this.weapon(); this.rich(id ? E.itemPriceFor(me, id) : 300); wealth = h.items.filter(Boolean).length; }, done: () => this.io.panel() === 'forge' || h.items.filter(Boolean).length > wealth },
      { id: 'buy', title: () => 'Forge your first weapon', sub: () => 'Small parts grow into great ones.', at: () => (this.io.panel() === 'forge' ? '.forge .fac .btn' : '.shopb[data-p=forge]'), begin: () => { const id = this.weapon(); if (id) this.rich(E.itemPriceFor(me, id)); }, done: () => h.items.filter(Boolean).length > wealth, rest: 1.4 },
      { id: 'keep', title: () => 'Raise your Keep', sub: () => 'Press {keep}. It unlocks stronger monsters.', at: () => '.keepup', begin: () => this.rich(E.keepCost(me)), done: () => me.baseLevel > 1 },
      { id: 'ult', title: () => 'Learn your ultimate', sub: () => 'Press {learn3}. Save it for a full road.', at: () => '.upg.q3', begin: () => { for (let k = 0; k < 12 && h.level < C.ULT_LEVEL; k++) E.addXp(g, h, C.XP_BASE + C.XP_GROW * (h.level - 1)); if (h.skillPoints < 1) h.skillPoints = 1; }, done: () => h.ranks[3] > 0 },
      { id: 'blaze', title: () => (this.ults ? 'Burn them all!' : 'A full road. Press {ab3}!'), sub: () => (this.ults ? 'The fire follows your mouse.' : 'Point at them and hold your ground.'), at: () => (this.ults ? '' : '.ab.q3'), spot: () => this.nearest(), foe: true, begin: () => { this.learn(3); this.ready(); h.hp = h.d.maxHp; this.ults = 0; this.spawn([...Array(12).fill('skeleton'), ...Array(8).fill('wolf'), ...Array(8).fill('goblin')], 340, { hp: 0.75, pow: 0.3, wide: 6 }); }, tick: () => { if (h.hp < h.d.maxHp * 0.5) h.hp = h.d.maxHp * 0.5; }, done: () => !this.alive().length || (this.ults > 0 && this.alive().length < 5 && T() > 6), rest: 1.6 },
      { id: 'win', title: () => (called ? 'Hold {peek}. Watch it fall!' : 'Now break their keep!'), sub: () => (called ? 'Their keep is almost gone.' : 'Send everything you can.'), late: 'Press {send} as often as you like.', at: () => (called ? '.mb.eye' : '.muster'), begin: () => { this.rich(700); for (const k in me.stock) me.stock[k] = Math.max(me.stock[k], 4); const f = this.foe.hero; f.dead = true; f.respawnAt = g.t + 90; const T1 = g.teams[1]; T1.castleHp = Math.min(T1.castleHp, 90); g.drumAt = g.t + 12; this.drums = 0; called = 0; }, tick: () => { if (this.drums > called) called = this.drums; if (!called && me.sendQueue.length > 7) g.drumAt = Math.min(g.drumAt, g.t + 2.5); }, done: () => g.over, rest: 9 },
    ];
  }
  /** the first thing on this champion's road through the Forge */
  private weapon(): string | null { const m = ITEM_BY_ID[(HERO_BY_ID[this.me.hero.defId].path ?? [])[0]]; return m?.components.find(c => ITEM_BY_ID[c].tier === 'forged') ?? null; }

  private next() { do { this.i++; const s = this.steps[this.i]; if (!s) { this.over = true; this.task = null; return; } this.t0 = this.g.t; this.doneAt = -1; if (s.id === 'learn' && s.done()) continue; s.begin?.(); return; } while (true); }
  /** on to the next thing; what this one should have given is given. true = that was the last one */
  skip(): boolean { if (this.over) return false; const s = this.steps[this.i], h = this.me.hero; if (s.id === 'learn') this.learn(0); if (s.id === 'ult') this.learn(3); if (s.id === 'forge') this.i++; if (s.id === 'win') { this.over = true; return true; } for (const u of this.pack) if (u.hp > 0 && ['fight', 'cast', 'danger', 'blaze'].includes(s.id)) { u.hp = Math.min(u.hp, 1); } if (s.id === 'home') h.hp = h.d.maxHp; this.next(); this.show(); return false; }
  /** after every step of the rules, with what happened in it */
  step(evs: GameEvent[]) {
    const g = this.g, me = this.me, h = me.hero; if (this.over) return;
    for (const e of evs) {
      if (e.t === 'cast' && e.player === me.id) { this.casts++; if (e.ult) this.ults++; }
      else if (e.t === 'drum') this.drums++; else if (e.t === 'recall' && e.player === me.id && e.phase === 'done') this.home = true;
      else if (e.t === 'telegraphHit' && e.tg.lane === 0) { if (E.inTelegraph(e.tg, h.pos, h.r)) this.struck++; else this.dodged++; }
    }
    if (h.dead) h.respawnAt = Math.min(h.respawnAt, g.t + 1.5); const D = g.teams[0]; if (D.castleHp < D.castleMaxHp * 0.6) D.castleHp = D.castleMaxHp * 0.6; // nobody loses his first battle
    const s = this.steps[this.i]; if (this.doneAt < 0) { s.tick?.(); if (s.done()) this.doneAt = g.t; } else if (g.t - this.doneAt > (s.rest ?? 1)) this.next(); this.show();
  }
  private show() { const s = this.steps[this.i]; if (this.over || !s) { this.task = null; return; } const late = this.g.t - this.t0 > 14 && s.late; this.task = { id: s.id, n: this.i, of: this.steps.length, title: s.title(), sub: late ? s.late! : s.sub(), at: this.doneAt < 0 ? s.at?.() ?? '' : '', spot: this.doneAt < 0 ? s.spot?.() ?? null : null, foe: !!s.foe, done: this.doneAt >= 0 }; }
}
