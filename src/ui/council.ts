// War Council: five drills, the Keep, and the masons. Every row says what the next coin buys.
import type { GameState, PlayerState } from '../types';
import { C, COUNCIL_INFO, COUNCIL_KEYS, type CouncilKey } from '../data/constants';
import { HERO_BY_ID } from '../data/heroes';
import type { Ctx } from './ctx';
import { attrName } from './describe';
import { cls, el, gold, html, ic, num, pic, q, roman, type Html } from './dom';
import { councilPrice, keepPrice, repairPrice } from './rules';

export class Council {
  box = el('dock council frame hit off'); private ticks: ((g: GameState, p: PlayerState) => void)[] = [];
  constructor(private c: Ctx) { c.root.append(this.box); }
  private gain(p: PlayerState, k: CouncilKey, r: number): string { const d = HERO_BY_ID[p.hero.defId], pc = (v: number) => `+${Math.round(v * 100)}%`; if (k === 'might') { const n = r * C.MIGHT_GAIN; return `+${n} ${attrName(d)}`; } if (k === 'arms') return `+${r * C.ARMS_GAIN} attack damage`; if (k === 'guard') return `+${+(r * C.GUARD_ARMOR).toFixed(1)} armour, +${r * C.GUARD_HP} health`; return k === 'plating' ? `${pc(r * C.PLATING_GAIN)} horde health` : `${pc(r * C.FURY_GAIN)} horde damage`; }
  private why(p: PlayerState, k: CouncilKey): string { const a = HERO_BY_ID[p.hero.defId].attr, g = C.MIGHT_GAIN; const sp = `${g * C.SP_PER_ATTR} spell power`; if (k === 'might') return a === 'str' ? `Each rank: ${g} attack damage, ${sp}, ${g * C.HP_PER_STR} health` : a === 'agi' ? `Each rank: ${g} attack damage, ${sp}, ${(g * C.AS_PER_AGI * 100).toFixed(0)}% attack speed` : `Each rank: ${g} attack damage, ${sp}, ${g * C.MANA_PER_INT} mana`; return k === 'arms' ? (a === 'int' ? 'Blows, and every tower' : `Blows and abilities: also ${C.ARMS_GAIN * C.SP_PER_DMG} spell power a rank`) : k === 'guard' ? 'For whoever stands in the road' : 'For every monster you will ever send'; }
  private build() {
    const c = this.c, b = this.box; this.ticks = []; b.innerHTML = `<header><h2>War Council</h2><button class="x" aria-label="Close">${ic('close')}</button></header><div class="cb scroll"><section class="ck"></section><section class="ct"></section></div>`; q(b, '.x').addEventListener('click', () => c.panel(null)); const ck = q(b, '.ck'), ct = q(b, '.ct');
    const card = (id: string, title: string) => { const n = el('ccard', `<i class="pic" style="background-image:${pic(c.host, 'icon', id)}"></i><div><h3>${title}</h3><p></p></div><button class="btn"></button>`); ck.append(n); return n; };
    const k = card('keep', ''), kt = html(q(k, 'h3')), kp = html(q(k, 'p')), kb = q<HTMLButtonElement>(k, 'button'), kl = html(kb), kc = cls(kb, 'blue'); kb.addEventListener('click', () => { if (c.host.upgradeKeep()) c.sfx('upgrade'); });
    this.ticks.push((g, p) => { const n = p.baseLevel + 1, T = g.teams[p.team], first = T.maxKeep < n; kt(p.baseLevel < 3 ? `Raise your Keep to ${roman(n)}` : 'Keep III, at full height'); kp(p.baseLevel < 3 ? `Opens tier ${roman(n)} monsters. ${C.LEVY_PER_KEEP} more bodies in every levy.${first ? ` The wall gains ${C.KEEP_HP_BONUS[n]} health (${C.KEEP_HEAL[n]} mended now) and its archers hit for ${C.CASTLE_DPS[n]} instead of ${C.CASTLE_DPS[n - 1]} a second.` : ' An ally has already raised the wall itself.'}` : 'Every monster answers your call.'); kl(p.baseLevel < 3 ? gold(keepPrice(p)) : ic('check')); kc(p.baseLevel < 3 && p.gold >= keepPrice(p)); kb.disabled = p.baseLevel > 2; });
    const r = card('repair', 'Send for the masons'), rp = html(q(r, 'p')), rb = q<HTMLButtonElement>(r, 'button'), rl = html(rb), rc = cls(rb, 'blue'); rb.addEventListener('click', () => { if (c.host.repair()) c.sfx('repair'); });
    this.ticks.push((g, p) => { const T = g.teams[p.team], wait = Math.ceil(p.repairReadyAt - g.t), full = T.castleHp >= T.castleMaxHp; rp(`Mends ${C.REPAIR_AMOUNT} of the wall: ${num(Math.ceil(T.castleHp))} becomes ${num(Math.min(T.castleMaxHp, Math.ceil(T.castleHp) + C.REPAIR_AMOUNT))}. Each visit costs ${Math.round((C.REPAIR_GROWTH - 1) * 100)}% more than the last.`); rl(full ? 'Whole' : wait > 0 ? `${ic('hour')} ${wait} s` : gold(repairPrice(p))); rc(!full && wait <= 0 && p.gold >= repairPrice(p)); rb.disabled = full || wait > 0; });
    for (const key of COUNCIL_KEYS) { const cap = C.COUNCIL_CAP[key], n = el('ctr', `<i class="pic" style="background-image:${pic(c.host, 'icon', key)}"></i><div class="cx"><h3>${COUNCIL_INFO[key].name}<span class="pips">${'<i></i>'.repeat(cap)}</span></h3><p class="ch0"></p><p class="cw"></p></div><button class="btn"></button>`); ct.append(n); const now = html(q(n, '.ch0')), why = html(q(n, '.cw')), pips = [...n.querySelectorAll('.pips i')].map(x => cls(x, 'on')), b2 = q<HTMLButtonElement>(n, 'button'), lab = html(b2), can = cls(b2, 'blue'); b2.addEventListener('click', () => { if (c.host.council(key)) { c.sfx('train'); this.tick(c.g!, c.who()!); n.classList.remove('hit1'); void n.clientWidth; n.classList.add('hit1'); } });
      this.ticks.push((_g, p) => { const lv = p.council[key], mx = lv >= cap, price = councilPrice(p, key); now(mx ? `<b>${this.gain(p, key, lv)}</b>` : `${lv ? `<b>${this.gain(p, key, lv)}</b> ${ic('right')} ` : 'Next: '}<b class="nxv">${this.gain(p, key, lv + 1)}</b>`); why(this.why(p, key)); for (let i = 0; i < cap; i++) pips[i](i < lv); lab(mx ? ic('check') : gold(price)); can(!mx && p.gold >= price); b2.disabled = mx; }); }
  }
  open() { if (!this.ticks.length) this.build(); this.box.classList.remove('off'); this.tick(this.c.g!, this.c.who()!); }
  close() { this.box.classList.add('off'); }
  reset() { this.box.innerHTML = ''; this.ticks = []; this.close(); }
  tick(g: GameState, p: PlayerState) { for (const t of this.ticks) t(g, p); }
}
void (0 as unknown as Html);
