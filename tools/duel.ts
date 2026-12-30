// Can the game be played over the net? Several copies of the rules, each in its own place, joined by nothing but the players' orders, which travel through a line that is slow, uneven and loses packets.
// A relay hands out what has arrived 15 times a second and waits for nobody. Every copy must stay the same as the others to the last bit.
//   npx tsx tools/duel.ts [matches=6] [size=1|3] [ping=80] [jitter=25] [loss=0.02] [turn=1] [hp=40] [tcp=1] [log=file]      hp = castles this much stronger, so that clumsy players see all of a match. tcp = through a web socket, where one lost packet holds up all that follow;
//   without it every packet carries the last turns once more (Steam's relay, WebRTC), and a lost one hardly matters
import fs from 'fs';
import { allPlayers, newGame, randomHeroes, randomLoadout, step, sendInfo, abilityOf } from '../src/engine';
import { mulberry32, C } from '../src/data/constants';
import { ITEMS } from '../src/data/items';
import { UNITS } from '../src/data/units';
import { obey, seal, type Order } from '../src/net/orders';
import type { GameState } from '../src/types';

const arg = (k: string, d: number) => { const a = process.argv.find(x => x.startsWith(k + '=')); return a ? parseFloat(a.slice(k.length + 1)) : d; }, logTo = process.argv.find(x => x.startsWith('log='))?.slice(4);
const N = arg('matches', 6), SIZE = arg('size', 1) as 1 | 3, PING = arg('ping', 80), JIT = arg('jitter', 25), LOSS = arg('loss', 0.02), TICKS = arg('turn', 1), HP = arg('hp', 40), TCP = arg('tcp', 0) > 0, AGAIN = 10, TURN = TICKS * C.DT * 1000;
type Turn = { n: number; o: [number, Order][] };
/** one way through the net: late, unevenly late, sometimes lost */
class Line<T> {
  private q: { at: number; m: T }[] = []; private last = 0; constructor(private rnd: () => number, private late: number) {}
  send(now: number, m: T) { let d = this.late / 2 - Math.log(1 - this.rnd()) * JIT * 0.5; if (TCP) { while (this.rnd() < LOSS) d += this.late + 60; this.last = Math.max(this.last, now + d); this.q.push({ at: this.last, m }); } else if (this.rnd() >= LOSS) this.q.push({ at: now + d, m }); }
  take(now: number): T[] { const r = this.q.filter(x => x.at <= now).sort((x, y) => x.at - y.at).map(x => x.m); if (r.length) this.q = this.q.filter(x => x.at > now); return r; }
}
const fresh = (seed: number, ids: string[], loads: string[][]): GameState => { const g = newGame({ teamSize: SIZE, heroIds: ids, loadouts: loads, humanPlayer: -1, difficulty: 'knight', seed }); for (const p of allPlayers(g)) { p.ai = null; p.human = true; } for (const t of g.teams) t.castleHp = t.castleMaxHp *= HP; return g; };
const play = (g: GameState, t: Turn | null) => { if (t) for (const [i, o] of t.o) obey(g, allPlayers(g)[i], o); step(g, C.DT); g.events = []; };
/** somebody at the keys: no genius, but he uses everything there is */
function think(g: GameState, me: number, r: () => number): Order | null {
  const p = allPlayers(g)[me], h = p.hero, foes = g.units.filter(u => u.lane === p.team && u.hp > 0), k = r(), near = foes.sort((a, b) => Math.hypot(a.pos.x - h.pos.x, a.pos.y - h.pos.y) - Math.hypot(b.pos.x - h.pos.x, b.pos.y - h.pos.y))[0], L = C.LANES[p.team], at = near ? near.pos : { x: (L.x0 + L.x1) / 2, y: 900 };
  if (h.offer) return { k: 'boon', i: Math.floor(r() * 3) }; if (h.skillPoints > 0) return { k: 'learn', s: Math.floor(r() * 4) }; if (k < 0.3) return { k: 'go', x: at.x + (r() - 0.5) * 160, y: at.y + r() * 120, a: r() < 0.7 ? 1 : undefined }; if (k < 0.55) { const s = Math.floor(r() * 4); return h.ranks[s] && h.cds[s] <= g.t && abilityOf(h, s) ? { k: 'cast', s, x: at.x, y: at.y } : null; }
  if (k < 0.62) { const it = h.items.findIndex(Boolean); return it >= 0 ? { k: 'use', s: it, x: at.x, y: at.y } : null; } if (k < 0.82) { const u = UNITS.filter(x => x.tier <= p.baseLevel && p.gold >= x.cost && sendInfo(p, x.id, g.t).stock > 0); return u.length ? { k: 'send', id: u[Math.floor(r() * u.length)].id, n: 1 + Math.floor(r() * 3) } : null; }
  if (k < 0.92) return { k: 'buy', id: ITEMS[Math.floor(r() * ITEMS.length)].id }; if (k < 0.94) return { k: 'council', c: (['might', 'arms', 'guard', 'plating', 'fury'] as const)[Math.floor(r() * 5)] }; if (k < 0.96) return { k: 'keep' }; if (k < 0.97) return { k: 'mend' }; if (k < 0.975) return { k: 'home' }; if (k < 0.98) return { k: 'sell', s: Math.floor(r() * 6) }; if (k < 0.985) return { k: 'tome', a: 'str' }; return { k: 'halt' };
}
let bad = 0; const delays: number[] = [], sizes: number[] = [], lens: number[] = [], back: number[] = [], stalls: number[] = [];
for (let m = 0; m < N; m++) {
  const rnd = mulberry32(9000 + m * 31), seed = 5000 + m * 77, ids = randomHeroes(mulberry32(seed), SIZE * 2), lr = mulberry32(seed + 5), loads = ids.map(i => randomLoadout(i, lr)), P = SIZE * 2;
  const up = Array.from({ length: P }, () => new Line<[number, Order][]>(rnd, PING * (0.7 + rnd() * 0.9))), down = Array.from({ length: P }, () => new Line<Turn[]>(rnd, PING * (0.7 + rnd() * 0.9))), cl = Array.from({ length: P }, (_, i) => ({ g: fresh(seed, ids, loads), q: [] as Turn[], half: 0, turn: 0, next: 0, frame: i * 7, r: mulberry32(77 + i + m * 13), think: 300 + i * 90, seals: new Map<number, number>(), sent: [] as [number, Order, number][], seq: 0, has: 0, wait: 0, ticks: 0, spare: 9, look: 0 }));
  const log: Turn[] = []; let n = 0, relayAt = 0, got: [number, Order][] = [], now = 0, over = false; const seen = new Array(P).fill(0) as number[];
  while (!over && now < 32 * 60000) {
    now += 5; for (let i = 0; i < P; i++) for (const L of up[i].take(now)) for (const [k, o] of L) if (k === seen[i]) { seen[i]++; got.push([i, o]); }
    if (now >= relayAt) { relayAt += TURN; const t = { n: n++, o: got }; got = []; log.push(t); for (const d of down) d.send(now, TCP ? [t] : log.slice(-AGAIN)); }
    for (let i = 0; i < P; i++) {
      const c = cl[i]; for (const L of down[i].take(now)) for (const t of L) if (t.n === c.has) { c.has++; c.q.push(t); } if (now < c.frame) continue; c.frame += C.DT * 1000; if (!TCP && c.sent.length) up[i].send(now, c.sent.map(([k, o]) => [k, o])); c.spare = Math.min(c.spare, c.q.length); let go = c.q.length > 12 ? 4 : 1; if (now >= c.look) { c.look = now + 1500; if (c.spare > 1) go = 2; c.spare = 9; } // as few turns as possible lie ready: as many as the line needs and no more. Far behind: four steps at a time
      while (go-- > 0) { let t: Turn | null = null; if (c.half === 0) { t = c.q.shift() ?? null; if (!t) { c.wait++; break; } if (t.n !== c.turn) throw new Error('a turn is missing'); for (const [w, o] of t.o) if (w === i) { const s = c.sent.shift(); if (!s || JSON.stringify(s[1]) !== JSON.stringify(o)) throw new Error('orders out of order'); delays.push(now - s[2]); } } play(c.g, t); c.ticks++; if (++c.half === TICKS) { c.half = 0; c.turn++; if (c.turn % 30 === 0) c.seals.set(c.turn, seal(c.g)); } if (c.g.over) break; }
      if (!c.g.over && now >= c.think) { c.think = now + 90 + c.r() * 420; const o = think(c.g, i, c.r); if (o) { c.sent.push([c.seq, o, now]); up[i].send(now, [[c.seq++, o]]); } }
    }
    over = cl.every(c => c.g.over);
  }
  const last = Math.min(...cl.map(c => c.turn)); for (let k = 30; k <= last; k += 30) { const a = cl[0].seals.get(k); if (cl.some(c => c.seals.get(k) !== a)) { bad++; console.log(`match ${m}: the copies went apart at turn ${k} (${(k * TURN / 1000).toFixed(1)} s)`); break; } }
  const t0 = performance.now(), late = fresh(seed, ids, loads); for (let k = 0; k < last; k++) { play(late, log[k]); for (let j = 1; j < TICKS; j++) play(late, null); if (k + 1 === last - last % 30 && seal(late) !== cl[0].seals.get(k + 1)) { bad++; console.log(`match ${m}: the copy that came back is another match`); } } back.push(performance.now() - t0);
  const bytes = log.reduce((s, t) => s + t.o.reduce((q, [, o]) => q + JSON.stringify(o).length + 3, 0), 0); sizes.push(bytes); lens.push(cl[0].g.t); stalls.push(cl.reduce((s, c) => s + c.wait / Math.max(1, c.ticks), 0) / P);
  console.log(`match ${m}: ${ids.join(' ')}, ${(cl[0].g.t / 60).toFixed(1)} min, ${log.reduce((s, t) => s + t.o.length, 0)} orders in ${(bytes / 1024).toFixed(0)} KB, ${bad ? '' : 'all copies alike, '}caught up from nothing in ${(back[back.length - 1] / 1000).toFixed(2)} s`);
  if (logTo && !m) fs.writeFileSync(logTo, JSON.stringify({ seed, ids, loads, size: SIZE, ticks: TICKS, turns: log.slice(0, last - last % 30), seal: cl[0].seals.get(last - last % 30) }));
}
delays.sort((a, b) => a - b); const mean = (a: number[]) => a.reduce((s, v) => s + v, 0) / a.length;
console.log(`${bad ? bad + ' WENT APART' : 'ALL COPIES STAYED THE SAME'}: ${N} matches of ${mean(lens) / 60 | 0} min, ping ${PING} ms +-${JIT}, ${LOSS * 100}% lost, ${TCP ? 'web socket' : 'every turn sent ' + AGAIN + ' times'}. From key to deed ${mean(delays).toFixed(0)} ms (half of them under ${delays[delays.length >> 1].toFixed(0)}, 95% under ${delays[Math.floor(delays.length * 0.95)].toFixed(0)}), waiting ${(mean(stalls) * 100).toFixed(1)}% of the time, ${(mean(sizes) / 1024).toFixed(0)} KB of orders a match`);
process.exit(bad ? 1 : 0);
