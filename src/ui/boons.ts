// Boons: three cards above the command bar at levels 4, 8 and 12, one of them for the rest of the war. They wait as long as you like.
import type { HeroState, PlayerState } from '../types';
import { BOON_BY_ID, changed } from '../data/boons';
import { ABILITY_BY_ID } from '../data/heroes';
import type { Ctx } from './ctx';
import { abilityRows, powerOf } from './describe';
import { cls, el, ic, pic, q, type Html } from './dom';

const sec = (v: number) => `${+v.toFixed(1)} s`;
/** what a boon does, and every number of the ability before and after it */
export function boonTip(id: string, h: HeroState, keys: string[]): string {
  const b = BOON_BY_ID[id]; if (!b) return ''; if (!b.ab) return `<h3>${b.name}</h3><p class="sub">A gift of the Vale</p><p>${b.text}</p>`;
  const rest = h.boons.filter(x => x !== id), a = changed(b.ab, rest), z = changed(b.ab, [...rest, id]), pw = powerOf(h), r = h.ranks[a.slot], A = abilityRows(a, pw, r, 0), rows = abilityRows(z, pw, r, 0).map(n => [n.k, A.find(o => o.k === n.k)?.a ?? '', n.a]).filter(n => n[1] !== n[2]); if (a.cd !== z.cd) rows.unshift(['Cooldown', sec(a.cd), sec(z.cd)]);
  return `<h3>${b.name}</h3><p class="sub">Changes ${a.name} <kbd>${keys[a.slot]}</kbd></p><p>${b.text}</p>${rows.length ? `<table class="nums">${rows.map(n => `<tr><td>${n[0]}</td><td>${n[1] || 'none'}</td><td class="nx">${ic('right')}<b>${n[2]}</b></td></tr>`).join('')}</table>` : ''}`;
}
export const boonNames = (h: HeroState) => h.boons.map(b => BOON_BY_ID[b]?.name).filter(Boolean).join(', ');
export const boonIcon = (c: Ctx, id: string) => pic(c.host, 'icon', BOON_BY_ID[id].icon);

export class Choice {
  box = el('boons off'); private sig = ''; private n = 0; private shut = false; private aim = false; private busy = 0;
  constructor(private c: Ctx, private root: Html) { root.append(this.box); }
  tick(p: PlayerState) {
    const o = p.hero.offer, s = o ? `${p.hero.boons.length}:${o}` : ''; if (s === this.sig || performance.now() < this.busy) return; this.sig = s; this.n = o?.length ?? 0; this.aim = false; this.shut = false; this.box.classList.toggle('off', !o); if (o) this.fill(o); this.show();
  }
  private fill(ids: string[]) {
    const c = this.c, touch = c.touch; this.box.innerHTML = `<header><b>${ic('star')}Choose a boon</b><span>${touch ? 'Tap one. It is yours for the rest of the war.' : 'Click one, or press <kbd>J</kbd> and its number. It is yours for the rest of the war.'}</span><button class="mb1" aria-label="Later">${ic('down')}</button></header><div class="row3"></div><button class="later">${ic('star')}Boon${touch ? '' : '<kbd>J</kbd>'}</button>`;
    const row = q(this.box, '.row3'); ids.forEach((id, i) => { const b = BOON_BY_ID[id], a = b.ab ? ABILITY_BY_ID[b.ab] : null, n = el(`boon ${a ? '' : 'gift'}`, `<i class="pic" style="background-image:${boonIcon(c, id)}"></i><span><b>${b.name}</b><em>${a ? a.name : 'A gift of the Vale'}</em><small>${b.text}</small></span><kbd>${i + 1}</kbd>`, 'button'); n.addEventListener('click', () => this.take(i)); c.tips.on(n, () => { const h = c.who()?.hero; return h ? boonTip(id, h, c.keys().ab) : ''; }, 'up'); row.append(n); });
    q(this.box, '.mb1').addEventListener('click', () => { this.shut = true; c.sfx('close'); this.show(); }); q(this.box, '.later').addEventListener('click', () => { this.shut = false; c.sfx('open'); this.show(); });
  }
  private show() { this.box.classList.toggle('shut', this.shut); this.box.classList.toggle('aim', this.aim); this.root.classList.toggle('choosing', this.n > 0 && !this.shut); this.c.tips.hide(); }
  private take(i: number) {
    if (!this.c.host.takeBoon(i)) return; const L = [...this.box.querySelectorAll<Html>('.boon')]; L.forEach((n, k) => n.classList.add(k === i ? 'took' : 'gone')); this.aim = false; this.n = 0; this.busy = performance.now() + 420; this.c.tips.hide(); this.root.classList.remove('choosing');
  }
  /** J shows the cards and hands them the number keys; J again puts them away */
  key(k: string): boolean {
    if (!this.n) return false; if (k === 'j') { if (this.shut || !this.aim) { this.shut = false; this.aim = true; this.c.sfx('open'); } else { this.shut = true; this.aim = false; this.c.sfx('close'); } this.show(); return true; }
    if (!this.aim) return false; if (k === 'escape') { this.aim = false; this.show(); return true; } const i = '123'.indexOf(k); if (i < 0 || i >= this.n) return false; this.take(i); return true;
  }
}
/** the boons a champion carries, small, beside his portrait */
export function carried(c: Ctx, box: Html): (p: PlayerState) => void {
  let sig = ''; const n = el('got'), off = cls(n, 'off'); box.append(n); off(true);
  return p => { const s = p.hero.boons.join(); if (s === sig) return; sig = s; off(!s); n.innerHTML = ''; for (const id of p.hero.boons) { const m = el('gb', `<i class="pic" style="background-image:${boonIcon(c, id)}"></i>`); n.append(m); c.tips.on(m, () => { const h = c.who()?.hero; return h ? boonTip(id, h, c.keys().ab) : ''; }, 'up'); } };
}
