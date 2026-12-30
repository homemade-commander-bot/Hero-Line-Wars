// ---------------------------------------------------------------------------
// Headless balance harness: AI vs AI through the same engine the browser runs.
//   npx tsx src/sim.ts [matches] [difficulty] [difficulty2] [teamSize] [key=value ...]
//   npx tsx src/sim.ts 40                       40 knight duels
//   npx tsx src/sim.ts 24 warlord squire        uneven opponents
//   npx tsx src/sim.ts 20 knight knight 3       warbands (3v3)
// Options: seed=1000  v=1 (one line per match)  hero=sylri (always on team 0)  rounds=1 (every pairing of champions, both sides)
//          greedA=1.5 greedB=1 (scale a side's send budget)  json=1 (machine-readable totals)  long=1 (a long war: strong keeps, late Twilight)  max=32 (minutes before it is called off)
// ---------------------------------------------------------------------------

import { allPlayers, newGame, randomHeroes, randomLoadout, step } from './engine';
import { aiThink } from './ai';
import { HEROES } from './data/heroes';
import { UNITS } from './data/units';
import { ITEM_BY_ID, MASTERWORKS } from './data/items';
import { BOONS, BOON_BY_ID } from './data/boons';
import { mulberry32, C, DIFFICULTY, type Difficulty } from './data/constants';
import type { GameState } from './types';

const args = process.argv.slice(2), opt: Record<string, string> = {}, pos: string[] = [];
for (const a of args) { const i = a.indexOf('='); if (i > 0) opt[a.slice(0, i)] = a.slice(i + 1); else pos.push(a); }
const dA = (pos[1] ?? 'knight') as Difficulty, dB = (pos[2] ?? dA) as Difficulty, size = (pos[3] === '3' ? 3 : 1) as 1 | 3;
const seed0 = parseInt(opt.seed ?? '1000', 10), MAX_MIN = parseInt(opt.max ?? '32', 10), verbose = opt.v === '1';

// tuning without editing: C.XP_GROW=50  U.ogre.hp=1200  Ux.income=0.7 (every monster, multiplier)  A.shieldbreaker.dmg=90 / B.shieldbreaker=1.1 (one ability, multiplier) / Ax.<hero>.dmg=1.1 (that champion's abilities, multiplier)  H.baldric.growth.str=3.1  I.stormfang.cost=700  Ix.cost=0.8
const POWER = ['dmg', 'lvl', 'ad', 'dps', 'dpsLvl', 'explodeDmg', 'explodeLvl', 'igniteDps', 'fieldDps', 'auraDps', 'auraLvl', 'drainDps', 'drainLvl', 'strikeDot', 'burnDps', 'pulseDmg', 'popDmg', 'towerDmg', 'zoneDps', 'zoneLvl', 'zapDmg', 'zapLvl', 'burst', 'burstLvl', 'popLvl', 'dotLvl', 'strikeDotLvl'];
for (const k in opt) { const v = parseFloat(opt[k]), q = k.split('.'); const deep = (o: any, path: string[], f: (x: number) => number) => { for (const x of path.slice(0, -1)) o = o[x]; o[path[path.length - 1]] = f(o[path[path.length - 1]] ?? 0); };
  if (q[0] === 'D') deep(DIFFICULTY, q.slice(1), () => v); else if (q[0] === 'C') deep(C, q.slice(1), () => v); else if (q[0] === 'U') deep(UNITS.find(u => u.id === q[1]), q.slice(2), () => v); else if (q[0] === 'Ux') for (const u of UNITS) deep(u, q.slice(1), x => x * v);
  else if (q[0] === 'P') { const H = HEROES.find(h => h.id === q[1])!; H.baseDmg *= v; for (const a of H.slots.flat()) for (const f of POWER) if (a.p[f]) a.p[f] *= v; }
  else if (q[0] === 'B') { const p = HEROES.flatMap(h => h.slots.flat()).find(a => a.id === q[1])!.p; for (const f of POWER) if (p[f]) p[f] *= v; }
  else if (q[0] === 'H') deep(HEROES.find(h => h.id === q[1]), q.slice(2), () => v); else if (q[0] === 'A') deep(HEROES.flatMap(h => h.slots.flat()).find(a => a.id === q[1])!.p, q.slice(2), () => v); else if (q[0] === 'Ax') { for (const a of HEROES.find(h => h.id === q[1])!.slots.flat()) if (a.p[q[2]]) a.p[q[2]] *= v; }
  else if (q[0] === 'I') deep(ITEM_BY_ID[q[1]], q.slice(2), () => v); else if (q[0] === 'Ix') for (const id in ITEM_BY_ID) deep(ITEM_BY_ID[id], q.slice(1), x => Math.round(x * v)); }
const keepAt: Record<number, number[]> = { 5: [], 10: [], 15: [] };
interface Setup { ids: string[]; seed: number }
const setups: Setup[] = [];
if (opt.rounds) { // every pairing, both sides, fresh loadouts each time
  let k = 0;
  for (let r = 0; r < parseInt(opt.rounds, 10); r++) for (const a of HEROES) for (const b of HEROES) if (a !== b) setups.push({ ids: [a.id, b.id], seed: seed0 + k++ * 77 });
  const lim = parseInt(pos[0] ?? '0', 10); if (lim) setups.length = Math.min(setups.length, lim);
} else for (let i = 0; i < parseInt(pos[0] ?? '20', 10); i++) {
  const s = seed0 + i * 77; let ids = randomHeroes(mulberry32(s), size * 2);
  if (opt.hero) { ids = ids.filter(x => x !== opt.hero); ids.unshift(opt.hero); ids.length = size * 2; }
  setups.push({ ids, seed: s });
}

// ------------------------------------------------------------------ tallies
const dur: number[] = [], win = [0, 0], hero: Record<string, { w: number; n: number; deaths: number; lvl: number; w0: number; n0: number }> = {}, abil: Record<string, { w: number; n: number }> = {};
for (const h of HEROES) { hero[h.id] = { w: 0, n: 0, deaths: 0, lvl: 0, w0: 0, n0: 0 }; for (const a of h.slots.flat()) abil[a.id] = { w: 0, n: 0 }; }
const incAt: Record<number, number[]> = { 5: [], 10: [], 15: [] }, lvlAt: Record<number, number[]> = { 5: [], 10: [], 15: [] }, spent = { send: 0, item: 0, council: 0, keep: 0 };
const sentBy: Record<string, { n: number; w: number; dmg: number }> = {}, killsOf: Record<string, number> = {}, crafted: Record<string, { n: number; w: number }> = {}, first: number[] = [];
for (const u of UNITS) sentBy[u.id] = { n: 0, w: 0, dmg: 0 };
for (const m of MASTERWORKS) crafted[m.id] = { n: 0, w: 0 };
const boss = { spawn: 0, slain: 0, breach: 0 }, clash = { n: 0, draw: 0, ko: 0, winnerWon: 0 }, grub = { n: 0, killed: 0, coins: 0 }, tome = { n: 0, games: 0, first: [] as number[], most: 0 }, comeback = { games: 0, castle: 0, castleN: 0, worth: 0, worthN: 0 };
const keepT: Record<number, number[]> = { 2: [], 3: [] };
const boon: Record<string, { n: number; w: number; x: number }> = {}, nth = [{ n: 0, w: 0 }, { n: 0, w: 0 }, { n: 0, w: 0 }]; for (const b of BOONS) boon[b.id] = { n: 0, w: 0, x: 0 }; // x = wins to be expected from when it was taken
let timeouts = 0, steps = 0, ms = 0, peakBodies = 0, bodySum = 0, castleKills = 0, kills = 0, heroDmgTaken: Record<string, number> = {}, deathsTotal = 0;

const worthOf = (g: GameState, t: 0 | 1) => g.teams[t].players.reduce((s, p) => s + p.income * 6 + p.gold + p.hero.items.reduce((q, it) => q + (it ? ITEM_BY_ID[it.defId].cost : 0), 0) + p.hero.level * 60, 0) / size;

function play(su: Setup, no: number) {
  const rng = mulberry32(su.seed ^ 0x5bd1), g = newGame({ teamSize: size, heroIds: su.ids, loadouts: su.ids.map(id => randomLoadout(id, rng)), humanPlayer: -1, difficulty: [dA, dB], seed: su.seed, long: opt.long === '1' });
  const ps = allPlayers(g), max = Math.round((MAX_MIN * 60) / C.DT), sent: Record<string, number>[] = [{}, {}], made: string[][] = [[], []], clashes: number[] = [];
  for (const p of ps) if (p.ai) p.ai.greed = parseFloat((p.team === 0 ? opt.greedA : opt.greedB) ?? '1');
  for (const p of ps) if (p.ai && opt.whim) p.ai.whim = true; for (const p of ps) if (p.ai && p.team === 1 && opt.unreadB) (p.ai as any).unread = true;
  for (const p of ps) if (p.ai) p.ai.plan = p.id === 0 && opt.plan0 ? opt.plan0 : p.team === 0 ? opt.planA : opt.planB;
  let behind: { castle: number; worth: number } | null = null, mark = 5, got1 = false, read = false;
  const t0 = performance.now();
  for (let i = 0; i < max && !g.over; i++) {
    for (const p of ps) aiThink(g, p);
    step(g, C.DT); steps++;
    bodySum += g.units.length; if (g.units.length > peakBodies) peakBodies = g.units.length;
    for (const e of g.events) switch (e.t) {
      case 'send': sent[e.team][e.defId] = (sent[e.team][e.defId] ?? 0) + 1; break;
      case 'forge': if (ITEM_BY_ID[e.itemId].rank === 3) { made[e.team].push(e.itemId); if (!got1) { got1 = true; first.push(g.t / 60); } } break;
      case 'bossSpawn': boss.spawn++; break; case 'bossSlain': boss.slain++; break; case 'bossBreach': boss.breach++; break;
      case 'clashEnd': clash.n++; if (e.winner < 0) clash.draw++; else clashes.push(e.winner); break; case 'clashKO': clash.ko++; break;
      case 'tome': tome.n++; if (e.count > tome.most) tome.most = e.count; if (!read) { read = true; tome.games++; tome.first.push(g.t / 60); } break;
      case 'grub': grub.n++; break; case 'grubCoins': grub.coins += e.amount; break;
      case 'upgrade': keepT[e.level]?.push(g.t / 60); break;
      case 'heroDeath': deathsTotal++; break;
      case 'death': kills++; if (e.by === 'castle') castleKills++; if (e.defId === 'grub') grub.killed++; killsOf[e.by?.startsWith('tower') ? 'towers' : e.by ?? '?'] = (killsOf[e.by?.startsWith('tower') ? 'towers' : e.by ?? '?'] ?? 0) + 1; break;
      case 'dmg': if (e.target === 'hero' && g.clashPhase !== 'active') heroDmgTaken[e.by ?? '?'] = (heroDmgTaken[e.by ?? '?'] ?? 0) + e.amount; break;
    }
    g.events.length = 0;
    if (mark <= 15 && g.t >= mark * 60) { for (const p of ps) { incAt[mark].push(p.income); lvlAt[mark].push(p.hero.level); } for (const T of g.teams) keepAt[mark].push(T.castleHp / T.castleMaxHp); mark += 5; }
    if (!behind && g.t >= 360) {
      const c0 = g.teams[0].castleHp / g.teams[0].castleMaxHp, c1 = g.teams[1].castleHp / g.teams[1].castleMaxHp, w0 = worthOf(g, 0), w1 = worthOf(g, 1);
      behind = { castle: Math.abs(c0 - c1) < 0.05 ? -1 : c0 < c1 ? 0 : 1, worth: Math.abs(w0 - w1) / Math.max(w0, w1) < 0.04 ? -1 : w0 < w1 ? 0 : 1 };
    }
  }
  ms += performance.now() - t0;
  const m = g.t / 60;
  if (g.winner < 0) timeouts++; else { dur.push(m); win[g.winner]++; }
  if (behind && g.winner >= 0) { comeback.games++; if (behind.castle >= 0) { comeback.castleN++; if (behind.castle === g.winner) comeback.castle++; } if (behind.worth >= 0) { comeback.worthN++; if (behind.worth === g.winner) comeback.worth++; } }
  for (const w of clashes) if (w === g.winner) clash.winnerWon++;
  for (const p of ps) {
    const H = hero[p.hero.defId], won = p.team === g.winner ? 1 : 0; H.n++; H.w += won; if (p.team === 0) { H.n0++; H.w0 += won; } H.deaths += p.ai?.deaths ?? 0; H.lvl += p.hero.level;
    for (const a of p.hero.loadout.slice(0, 3)) { abil[a].n++; abil[a].w += won; }
    if (g.winner >= 0) p.hero.boons.forEach((id, k) => { boon[id].n++; boon[id].w += won; nth[k].n++; nth[k].w += won; });
    const S = p.ai?.spent; if (S) for (const k in S) (spent as any)[k] += (S as any)[k];
  }
  for (const t of [0, 1]) { for (const id in sent[t]) { sentBy[id].n += sent[t][id]; if (g.winner === t) sentBy[id].w += sent[t][id]; } for (const id of new Set(made[t])) { crafted[id].n++; if (g.winner === t) crafted[id].w++; } }
  if (verbose) console.log(`#${String(no + 1).padStart(3)} ${su.ids.slice(0, size).join('+')} vs ${su.ids.slice(size).join('+')} -> ${g.winner < 0 ? 'TIMEOUT' : g.winner === 0 ? 'A' : 'B'} ${m.toFixed(1)}m | keep ${g.teams.map(T => Math.round((100 * T.castleHp) / T.castleMaxHp) + '%').join('/')} | inc ${ps.map(p => Math.round(p.income)).join('/')} | lvl ${ps.map(p => p.hero.level).join('/')} | deaths ${ps.map(p => p.ai?.deaths ?? 0).join('/')} | kills ${ps.map(p => p.stats.kills).join('/')}`);
}

const T0 = Date.now();
setups.forEach(play);

// ------------------------------------------------------------------- report
dur.sort((a, b) => a - b);
const q = (k: number) => (dur.length ? dur[Math.min(dur.length - 1, Math.floor(k * dur.length))] : 0), avg = (a: number[]) => (a.length ? a.reduce((s, x) => s + x, 0) / a.length : 0), pct = (a: number, b: number) => (b ? Math.round((100 * a) / b) : 0);
const med = (a: number[]) => { const b = [...a].sort((x, y) => x - y); return b.length ? b[b.length >> 1] : 0; };
console.log(`\n=== ${setups.length} matches, ${dA} vs ${dB}, ${size}v${size}, seed ${seed0} (${((Date.now() - T0) / 1000).toFixed(0)} s, ${(ms / Math.max(1, steps)).toFixed(3)} ms per step with AI, bodies avg ${(bodySum / Math.max(1, steps)).toFixed(0)} peak ${peakBodies})`);
console.log(`length   median ${q(0.5).toFixed(1)}  p5 ${q(0.05).toFixed(1)}  p25 ${q(0.25).toFixed(1)}  p75 ${q(0.75).toFixed(1)}  p95 ${q(0.95).toFixed(1)}  min ${q(0).toFixed(1)} max ${q(1).toFixed(1)} | inside 9-21: ${pct(dur.filter(d => d >= 9 && d <= 21).length, dur.length)}%  timeouts ${timeouts}`);
console.log(`sides    A ${win[0]} : B ${win[1]}   keep health 5:00 ${(avg(keepAt[5]) * 100).toFixed(0)}%  10:00 ${(avg(keepAt[10]) * 100).toFixed(0)}%  15:00 ${(avg(keepAt[15]) * 100).toFixed(0)}%`);
console.log(`income   5:00 ${avg(incAt[5]).toFixed(0)}  10:00 ${avg(incAt[10]).toFixed(0)}  15:00 ${avg(incAt[15]).toFixed(0)}   level ${avg(lvlAt[5]).toFixed(1)} / ${avg(lvlAt[10]).toFixed(1)} / ${avg(lvlAt[15]).toFixed(1)}`);
const sp = spent.send + spent.item + spent.council + spent.keep;
console.log(`spending sends ${pct(spent.send, sp)}%  items ${pct(spent.item, sp)}%  council ${pct(spent.council, sp)}%  keep ${pct(spent.keep, sp)}%   Keep II ${med(keepT[2]).toFixed(1)}m  III ${med(keepT[3]).toFixed(1)}m  first masterwork ${med(first).toFixed(1)}m`);
console.log(`comeback behind on castle at 6:00 won ${pct(comeback.castle, comeback.castleN)}% (${comeback.castleN})   behind on worth won ${pct(comeback.worth, comeback.worthN)}% (${comeback.worthN})   hero deaths/match ${(deathsTotal / setups.length).toFixed(1)}`);
console.log(`events   siege ${boss.spawn}: slain ${pct(boss.slain, boss.spawn)}% breach ${pct(boss.breach, boss.spawn)}% | clash ${clash.n}: KOs ${(clash.ko / Math.max(1, clash.n)).toFixed(2)} draws ${pct(clash.draw, clash.n)}% winner takes match ${pct(clash.winnerWon, clash.n - clash.draw)}% | grub ${grub.n}: killed ${pct(grub.killed, grub.n)}% avg ${(grub.coins / Math.max(1, grub.n)).toFixed(0)}g`);
console.log('champions ' + HEROES.map(h => `${h.id} ${pct(hero[h.id].w, hero[h.id].n)}%(${hero[h.id].n}, d${(hero[h.id].deaths / Math.max(1, hero[h.id].n)).toFixed(1)})`).join('  '));
if (dA !== dB || opt.planA || opt.planB) console.log('as side A  ' + HEROES.map(h => `${h.id} ${pct(hero[h.id].w0, hero[h.id].n0)}%(${hero[h.id].n0})`).join('  '));
console.log(`tomes     read in ${pct(tome.games, setups.length)}% of matches, ${(tome.n / Math.max(1, tome.games)).toFixed(1)} in each of those, the first at ${med(tome.first).toFixed(1)}m, most by one champion ${tome.most}`);
const totalSent = Object.values(sentBy).reduce((s, x) => s + x.n, 0), goldSent = UNITS.reduce((s, u) => s + sentBy[u.id].n * u.cost, 0);
console.log('monsters  ' + UNITS.map(u => `${u.id} ${pct(sentBy[u.id].n, totalSent)}%/${pct(sentBy[u.id].n * u.cost, goldSent)}%g`).join('  '));
const made = Object.values(crafted).reduce((s, x) => s + x.n, 0);
console.log('masterworks ' + MASTERWORKS.map(m => `${m.id} ${pct(crafted[m.id].n, made)}% (won ${pct(crafted[m.id].w, crafted[m.id].n)}%)`).join('  '));
console.log('abilities ' + HEROES.map(h => h.slots.map(s => s.map(a => `${a.id} ${pct(abil[a.id].w, abil[a.id].n)}`).join('|')).join(' ')).join('  '));
console.log(`boons     taken as 1st/2nd/3rd ${nth.map(x => x.n).join('/')}, their takers won ${nth.map(x => pct(x.w, x.n) + '%').join('/')}`);
if (opt.boons) console.log('boons by success  ' + BOONS.filter(b => boon[b.id].n).map(b => [b.id, boon[b.id].w / boon[b.id].n, boon[b.id].n] as const).sort((a, b) => b[1] - a[1]).map(([id, w, n]) => `${id} ${(100 * w).toFixed(0)}%(${n})`).join('  '));
void BOON_BY_ID;
if (opt.kills) console.log('kills by  ' + Object.entries(killsOf).sort((a, b) => b[1] - a[1]).slice(0, 24).map(([k, v]) => `${k} ${pct(v, kills)}%`).join('  ') + `\nhero hurt by ` + Object.entries(heroDmgTaken).sort((a, b) => b[1] - a[1]).slice(0, 14).map(([k, v]) => `${k} ${(v / setups.length).toFixed(0)}`).join('  '));
if (opt.json) console.log('JSON ' + JSON.stringify({ hero, abil, n: setups.length, dur, boon, nth }));
