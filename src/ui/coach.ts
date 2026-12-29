// First-match coaching: one line at the right moment, next to the thing it talks about, and never twice.
import type { GameEvent, GameState, PlayerState } from '../types';
import { C } from '../data/constants';
import { HERO_BY_ID } from '../data/heroes';
import type { Ctx } from './ctx';
import { el, q, store, type Html } from './dom';
import { canRank, goal, keepPrice, nextStep } from './rules';

type P = 'up' | 'left' | 'right' | 'down';
interface Tip { id: string; at: string; p: P; when: (g: GameState, me: PlayerState) => boolean; title: string; text: (g: GameState, me: PlayerState) => string; pr?: number }
export class Coach {
  private box = el('coach parch'); private halo = el('halo'); private seen = new Set(store.get('coach').split(',').filter(Boolean)); private cur: Tip | null = null; private t = 0; private hold = 0; private flags = new Set<string>(); private tips: Tip[];
  constructor(private c: Ctx) {
    c.root.append(this.halo, this.box); this.box.addEventListener('click', e => { if ((e.target as Element).tagName === 'BUTTON') this.done(); }); const f = (n: string) => () => this.flags.has(n), K = () => c.keys(), wasd = () => c.host.settings.controls === 'wasd';
    this.tips = [
      { id: 'move', at: '', p: 'up', when: g => g.t > 1.5, title: 'Hold the road', text: () => `${wasd() ? 'Walk with <kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd>' : 'Right-click to walk and to attack'}. Their monsters come down this lane toward your keep. Kill them; each one pays.` },
      { id: 'rank', at: '.upg:not(.off)', p: 'up', when: (_g, p) => [0, 1, 2, 3].some(i => canRank(p.hero, i)), title: 'You have a skill point', text: () => `Click a green mark, or press <kbd>${K().learn[0]}</kbd> <kbd>${K().learn[1]}</kbd> <kbd>${K().learn[2]}</kbd>, to learn an ability.`, pr: 2 },
      { id: 'send', at: '.muster', p: 'up', when: (g, p) => g.t > 7 && p.gold >= 40 && p.sendQueue.length === 0, title: 'Send monsters', text: () => 'Each one marches on the enemy at the next drum, and raises your income for the rest of the battle. Cheap ones are the best investment.' },
      { id: 'drum', at: '.drum', p: 'down', when: g => g.drumNum >= 1, title: 'The War Drum', text: () => `Blue and red climb the rim. When they meet, the drum sounds: income is paid and both warbands march. The free levies follow at half time. Every ${C.DRUM_PERIOD} seconds.` },
      { id: 'look', at: '.mini', p: 'right', when: g => g.t > 22 && g.clashPhase === 'none' && c.host.settings.camera !== 'lock' && !c.touch, title: 'Look around', text: () => 'Push the mouse to any edge of the screen to move the camera, or click the map. <kbd>Space</kbd> brings you back to your champion. Rather not? <kbd>L</kbd> locks it.' },
      { id: 'size', at: '.chest', p: 'up', when: g => g.t > 38 && g.clashPhase === 'none' && !c.small, title: 'Make room', text: () => '<kbd>[</kbd> makes all of this smaller, <kbd>]</kbd> larger. The mouse wheel zooms the camera. Both are remembered.' },
      { id: 'forge', at: '.shopb[data-p=forge]', p: 'up', when: (_g, p) => { const n = goal(p); return !!n && p.gold >= nextStep(p, n).price && p.hero.items.every(i => !i); }, title: 'You can afford an item', text: (_g, p) => `Open the Forge with <kbd>G</kbd>. It already knows the road for ${HERO_BY_ID[p.hero.defId].name}. The small picture beside it always buys the next step.` },
      { id: 'tele', at: '', p: 'up', when: f('telegraph'), title: 'Red ground', text: () => 'A heavy blow is about to land there. Step out of it before it fills.', pr: 3 },
      { id: 'low', at: '.itm.rc', p: 'up', when: (_g, p) => !p.hero.dead && p.hero.hp < (p.hero.d?.maxHp ?? 1) * 0.35, title: 'You are bleeding', text: () => `Press <kbd>${K().recall}</kbd> to return to the keep. Its fountain mends you in seconds.`, pr: 3 },
      { id: 'scout', at: '.band.foe:not(.off)', p: 'up', when: g => g.t > 45 && g.teams[1].players.some(p => p.sendQueue.length > 2), title: 'Know what is coming', text: () => 'This strip lists what they have called for the next drum. Priests, banners and necrothurges die first.' },
      { id: 'keep', at: '.keepup', p: 'up', when: (_g, p) => p.baseLevel === 1 && p.gold >= keepPrice(p) * 0.8 && p.hero.items.some(Boolean), title: 'Raise the Keep', text: () => 'It opens stronger monsters, sends a larger free levy, and thickens the wall for your whole side.' },
      { id: 'boon', at: '.boons:not(.off)', p: 'up', when: (_g, p) => !!p.hero.offer, title: 'A boon', text: () => `At levels 4, 8 and 12 you choose one of three. Click a card${c.touch ? '' : ', or press <kbd>J</kbd> and its number'}. Take your time: they wait for you.`, pr: 3 },
      { id: 'council', at: '.shopb[data-p=council]', p: 'up', when: (g, p) => g.t > 150 && p.gold > 220, title: 'Gold lying about?', text: () => 'The War Council (<kbd>H</kbd>) turns it into training that never wears off, for you and for your horde.' },
      { id: 'ult', at: '.upg.q3', p: 'up', when: (_g, p) => canRank(p.hero, 3), title: 'Your ultimate awaits', text: () => `Learn it with <kbd>${K().learn[3]}</kbd>. Save it for a full road.`, pr: 2 },
      { id: 'clash', at: '', p: 'up', when: g => g.clashPhase === 'warn', title: 'The Clash', text: () => 'The lanes freeze and every champion is swept into the arena. Knockouts pay gold; the winning side hits harder afterwards.', pr: 4 },
      { id: 'boss', at: '', p: 'up', when: (g, p) => g.bossPhase !== 'none' && g.bossLane === p.team, title: 'Korghul is coming for you', text: () => 'He hunts the stronger keep and eats walls. Keep off the red ground, and bring him down before he reaches the gate.', pr: 4 },
      { id: 'grub', at: '', p: 'up', when: (g, p) => g.units.some(u => u.defId === 'grub' && u.lane === p.team), title: 'A Gilded Grub!', text: () => 'Hit it. Gold spills with every wound, and bursts out if you kill it in time.', pr: 3 },
    ];
  }
  /** the window or the HUD changed its size */
  relayout() { if (this.cur) this.place(this.cur); }
  reset() { this.hide(); this.flags.clear(); this.hold = 1.5; }
  hide() { this.cur = null; this.box.classList.remove('on'); this.halo.classList.remove('on'); }
  forget() { this.seen.clear(); store.set('coach', ''); }
  /** what the first battle has taught already */ knows(ids: string[]) { for (const i of ids) this.seen.add(i); store.set('coach', [...this.seen].join()); }
  events(evs: GameEvent[], team: number) { for (const e of evs) if (e.t === 'telegraph' && e.tg.lane === team) this.flags.add('telegraph'); }
  private done() { if (this.cur) { this.seen.add(this.cur.id); store.set('coach', [...this.seen].join()); } this.hide(); this.hold = 2.5; }
  private cards() { return this.c.root.querySelector('.boons:not(.off)'); } private had = false;
  private place(t: Tip) {
    const b = this.box, n = t.at ? q<Html>(this.c.root, t.at) : null, W = innerWidth, H = innerHeight, w = b.offsetWidth, h = b.offsetHeight, g = 16; const cards = t.id === 'boon' ? null : this.cards()?.getBoundingClientRect(), clear = (x: number, y: number) => (cards && x < cards.right + 8 && x + w > cards.left - 8 && y < cards.bottom && y + h > cards.top - 8 ? cards.top - h - 12 : y); /* never on top of the boons you are choosing from */
    if (!n || !n.getClientRects().length) { const x = Math.round(W * 0.5 - w / 2); b.style.transform = `translate(${x}px,${Math.round(Math.max(8, clear(x, H * (this.c.small ? 0.3 : 0.62))))}px)`; this.halo.classList.remove('on'); return; }
    const r = n.getBoundingClientRect(); let x = r.left + r.width / 2 - w / 2, y = r.top - h - g; if (t.p === 'left') { x = r.left - w - g; y = r.top + Math.min(r.height / 2, 120) - h / 2; } if (t.p === 'right') { x = r.right + g; y = r.top + r.height / 2 - h / 2; } if (t.p === 'down') y = r.bottom + g; if (this.c.small && t.p === 'up') y = Math.min(y, (this.c.root.querySelector('.purse')?.getBoundingClientRect().top ?? 1e9) - h - 8); const chest = this.c.small ? null : this.c.root.querySelector('.chest'); if (chest && t.p === 'up') { const q0 = chest.getBoundingClientRect(), top = Math.min(q0.top, chest.querySelector('.band.foe:not(.off)')?.getBoundingClientRect().top ?? 1e9) - 6, beside = q0.left - w - 10; if (chest.contains(n)) y = top - h - 10; else if (x + w > q0.left - 6 && y + h > top) { if (beside > 8 && r.right < q0.left) x = beside; else y = top - h - 10; } } /* above the war chest or beside it, never on top of it */ x = Math.max(8, Math.min(W - w - 8, x)); y = Math.max(8, clear(x, Math.min(H - h - 8, y))); b.style.transform = `translate(${Math.round(x)}px,${Math.round(y)}px)`; const s = this.halo.style; s.width = r.width + 'px'; s.height = r.height + 'px'; s.transform = `translate(${r.left}px,${r.top}px)`; this.halo.classList.add('on');
  }
  tick(g: GameState, me: PlayerState, dt: number) {
    if (this.hold > 0) { this.hold -= dt; return; } if (this.cur) { const now = !!this.cards(); if (now !== this.had) { this.had = now; this.place(this.cur); } this.t += dt; const over = this.t > 11 || (this.t > 2.2 && this.cur.pr !== undefined && !this.cur.when(g, me) && this.cur.id !== 'tele'); if (over) this.done(); return; }
    if (this.seen.size >= this.tips.length) return; const t = this.tips.filter(x => !this.seen.has(x.id) && x.when(g, me)).sort((a, b) => (b.pr ?? 1) - (a.pr ?? 1))[0]; if (!t) return; this.cur = t; this.t = 0; this.had = !!this.cards(); this.box.innerHTML = `<b>${t.title}</b>${t.text(g, me)}<button>Got it</button>`; this.place(t); this.box.classList.add('on'); this.c.sfx('tip');
  }
}
