// Remembers the war for the end screen: one sample per drum, and the moments worth retelling.
import type { GameEvent, GameState, TeamId } from '../types';
import { HERO_BY_ID } from '../data/heroes';
import { mmss, num } from './dom';
import { muster, player, spec, teamIncome, worth } from './rules';

export interface Sample { t: number; inc: [number, number]; keep: [number, number] }
export class Chronicle {
  s: Sample[] = []; private horde = { n: 0, p: -1, t: 0 }; private band = { v: 0, ids: [] as string[], team: 0 as TeamId, t: 0 }; private wave: { dmg: number; n: number; t: number }[] = [{ dmg: 0, n: 0, t: 0 }, { dmg: 0, n: 0, t: 0 }]; private blow = { dmg: 0, n: 0, t: 0, team: 0 as TeamId }; private clash: [number, number] = [0, 0]; private slain: { team: TeamId; t: number }[] = []; private masters: { p: number; id: string; t: number }[] = [];
  sample(g: GameState) { const k = (i: 0 | 1) => g.teams[i].castleHp / g.teams[i].castleMaxHp; this.s.push({ t: g.t, inc: [teamIncome(g, 0), teamIncome(g, 1)], keep: [k(0), k(1)] }); }
  events(g: GameState, evs: GameEvent[]) {
    for (const e of evs) switch (e.t) {
      case 'drum': this.sample(g); break;
      case 'multikill': if (e.count > this.horde.n) this.horde = { n: e.count, p: e.player, t: g.t }; break;
      case 'march': { if (e.levy) break; const v = worth(e.ids); if (v > this.band.v) this.band = { v, ids: e.ids, team: (1 - e.lane) as TeamId, t: g.t }; this.flush(e.lane); this.wave[e.lane] = { dmg: 0, n: e.ids.length, t: g.t }; break; }
      case 'castleHit': this.wave[e.team].dmg += e.amount; break;
      case 'clashEnd': if (e.winner >= 0) this.clash[e.winner as TeamId]++; break;
      case 'bossSlain': this.slain.push({ team: e.team, t: g.t }); break;
      case 'forge': if (spec(e.itemId) === undefined && e.player !== undefined) this.masters.push({ p: e.player, id: e.itemId, t: g.t }); break;
    }
  }
  private flush(l: TeamId) { const w = this.wave[l]; if (w.dmg > this.blow.dmg) this.blow = { ...w, team: (1 - l) as TeamId }; }
  highlights(g: GameState): [string, string, string][] {
    this.flush(0); this.flush(1); const T = ['Dawnhold', 'Duskreach'], out: [string, string, string][] = [], nm = (id: number) => { const p = player(g, id); return p ? HERO_BY_ID[p.hero.defId].name : ''; };
    if (this.horde.n > 1) out.push(['swords', `Biggest horde slain: ${this.horde.n} at once`, `${nm(this.horde.p)}, ${mmss(this.horde.t)}`]); if (this.band.v) { const [id, n] = muster(this.band.ids)[0]; out.push(['banner', `Best warband: ${num(this.band.v)} gold on the march`, `${T[this.band.team]}, ${mmss(this.band.t)}, led by ${n > 1 ? n + ' x ' : 'a '}${spec(id).name}`]); }
    if (this.blow.dmg > 1) out.push(['keep', `Hardest blow to a wall: ${num(this.blow.dmg)}`, `${T[this.blow.team]}, warband of ${mmss(this.blow.t)}`]); if (this.clash[0] + this.clash[1]) out.push(['star', `Clashes won: ${this.clash[0]} to ${this.clash[1]}`, this.clash[0] === this.clash[1] ? 'an even fight' : `${T[this.clash[0] > this.clash[1] ? 0 : 1]} ruled the arena`]); if (this.slain.length) out.push(['skull', `Korghul felled ${this.slain.length > 1 ? this.slain.length + ' times' : 'once'}`, `last by ${T[this.slain[this.slain.length - 1].team]}, ${mmss(this.slain[this.slain.length - 1].t)}`]); return out.slice(0, 5);
  }
}
