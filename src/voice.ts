// Written lines, never spoken: who says what in a bubble, and when. Lines live in src/data/barks. Rare on purpose, so each one lands.
import { BARKS } from './data/barks/registry.gen';
import { HERO_BY_ID } from './data/heroes';
import type { GameEvent, GameState } from './types';
import type { GameView } from './view/gameview';

export class Voice {
  private at = new Map<number, number>(); private last = new Map<string, string>(); private global = 0; private pokes = 0; private pokeT = 0; private low = new Map<number, number>(); now = 0; on = true;
  /** said(line) runs when the human's own champion has something to say, so the portrait can act it out */
  constructor(public view: GameView, public said: (text: string) => void) {}
  private pick(hero: string, key: string): string | null { const L = (BARKS as any)[hero]?.lines?.[key]; if (!L || !L.length) return null; const k = hero + key, p = this.last.get(k); let s = L[(Math.random() * L.length) | 0]; if (L.length > 1 && s === p) s = L[(L.indexOf(s) + 1) % L.length]; this.last.set(k, s); return s; }
  /** pri: 0 chatter, 1 notable, 2 always */
  say(player: number, key: string, pri: 0 | 1 | 2 = 1, text?: string | null): boolean {
    const h = this.view.heroes.get(player); if (!h || !this.on) return false; const gap = pri === 2 ? 0.4 : pri === 1 ? 9 : 25; if (this.now - (this.at.get(player) ?? -99) < gap || (pri < 2 && this.now - this.global < 4)) return false; const s = text ?? this.pick(h.id, key); if (!s) return false; this.at.set(player, this.now); this.global = this.now;
    this.view.ov.say(() => { const q = this.view.heroes.get(player); return q && q.dissolve < 0.9 ? this.view.over(q) : null; }, s, HERO_BY_ID[h.id]?.palette.glow ?? '#ffd98a'); if (player === this.view.me) this.said(s); return true;
  }
  /** WC3 tradition: keep clicking and they lose patience */
  poke(player: number) { if (this.now - this.pokeT > 9) this.pokes = 0; this.pokeT = this.now; const h = this.view.heroes.get(player); if (!h) return; const L: string[] = (BARKS as any)[h.id]?.lines?.poke ?? []; const i = this.pokes++; if (i < 2 || !L.length) this.say(player, 'select', 2); else this.say(player, 'poke', 2, L[Math.min(L.length - 1, i - 2)]); if (i - 1 >= L.length) this.pokes = 0; }
  opening(g: GameState, me: number) { const p = g.teams.flatMap(t => t.players).find(q => q.id === me); if (!p) return; const riv = (BARKS as any)[p.hero.defId]?.lines?.rivals ?? {}, f = g.teams[1 - p.team].players.find(q => riv[q.hero.defId]); setTimeout(() => this.say(me, 'select', 2, f ? riv[f.hero.defId] : null), 900); }
  events(evs: GameEvent[], g: GameState, me: number) {
    for (const e of evs) switch (e.t) {
      case 'cast': if (e.ult) this.say(e.player, 'ult', 1); break;
      case 'multikill': if (e.count >= 10 && e.count % 10 === 0) this.say(e.player, 'multikill', 1); break;
      case 'heroDeath': { const p = g.teams[e.team].players.find(q => q.hero.dead && Math.hypot(q.hero.pos.x - e.pos.x, q.hero.pos.y - e.pos.y) < 40); if (p) this.say(p.id, 'death', 2); break; }
      case 'heroSpawn': { const p = g.teams[e.team].players.find(q => !q.hero.dead && Math.hypot(q.hero.pos.x - e.pos.x, q.hero.pos.y - e.pos.y) < 90); if (p) this.say(p.id, 'respawn', p.id === me ? 2 : 1); break; }
      case 'clashStart': { const a = g.teams.flatMap(t => t.players), p = Math.random() < 0.6 && me >= 0 ? me : a[(Math.random() * a.length) | 0].id; setTimeout(() => this.say(p, 'clash', 2), 500); break; }
      case 'clashKO': { const p = g.teams[1 - e.team].players[0]; if (p) setTimeout(() => this.say(p.id, 'kill', 1), 700); break; }
      case 'bossSpawn': { const p = g.teams[e.lane].players[0]; if (p) setTimeout(() => this.say(p.id, 'siege', 2), 900); break; }
    }
    for (const t of g.teams) for (const p of t.players) if (!p.hero.dead && p.hero.hp / (p.hero.d?.maxHp || 1) < 0.24 && this.now - (this.low.get(p.id) ?? -99) > 45) { this.low.set(p.id, this.now); this.say(p.id, 'low', 1); }
  }
}
