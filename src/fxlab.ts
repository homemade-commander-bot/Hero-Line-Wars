// Effects lab: runs the REAL engine with one champion facing a small horde, casts one ability and captures frames. Driven by tools/fxshot.py.
import { newGame, step, debugSpawn } from './engine';
import { HERO_BY_ID } from './data/heroes';
import { C } from './data/constants';
import { Bank } from './view/bank';
import { GameView } from './view/gameview';
import type { GameState } from './types';

const b64 = (s: string) => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u.buffer; };
interface Opt { hero: string; ability?: string; attack?: boolean; models: Record<string, string>; times: number[]; cell: [number, number]; cols?: number; zoom?: number; pitch?: number; units?: string[]; dist?: number; clash?: boolean; level?: number; after?: number; bars?: boolean; quality?: 0 | 1 | 2; second?: string; items?: string[]; buff?: string; pre?: number; cam?: [number, number] }
(window as any).lab = async (o: Opt) => {
  const cv = document.getElementById('c') as HTMLCanvasElement, ov = document.getElementById('o') as HTMLCanvasElement, files: Record<string, ArrayBuffer> = {}; for (const k in o.models) files[k] = b64(o.models[k]);
  const V = new GameView(cv, ov, await Bank.decode(files), o.quality ?? 2), H = HERO_BY_ID[o.hero]; const slot = o.ability ? (H.ult.id === o.ability ? 3 : H.slots.findIndex(s => s.some(a => a.id === o.ability))) : 0; const load = H.slots.map((s, i) => (i === slot ? o.ability! : s[0].id)); if (o.second) { const j = H.slots.findIndex(s => s.some(a => a.id === o.second)); if (j >= 0) load[j] = o.second; }
  const foe = o.hero === 'gorvana' ? 'sylri' : 'gorvana'; const g: GameState = newGame({ teamSize: 1, heroIds: [o.hero, foe], loadouts: [load, HERO_BY_ID[foe].slots.map(s => s[0].id)], humanPlayer: 0, difficulty: 'squire', seed: 11 }); g.teams[1].players[0].ai = null; (g as any).drumAt = 9999; (g as any).nextGrubAt = 9999; g.nextClashAt = 9999; g.nextBossAt = 9999; g.nextRuneAt = 9999; g.nextWildAt = [9999, 9999];
  const pl = g.teams[0].players[0], h = pl.hero; h.level = o.level ?? 8; h.ranks = [3, 3, 3, 2]; const cx = (C.LANES[0].x0 + C.LANES[0].x1) / 2, hy = 760; h.pos = { x: cx, y: hy }; h.ang = Math.PI; V.start(g, 0, 0); V.resize(o.cell[0], o.cell[1], 1); V.renderScale = 1; V.bars = o.bars !== false; V.cam.want = V.cam.dist = 24 / (o.zoom ?? 1); if (o.pitch) V.cam.pitch = (o.pitch * Math.PI) / 180;
  const D = o.dist ?? 190, us = o.units ?? ['skeleton', 'skeleton', 'skeleton', 'goblin', 'goblin', 'goblin', 'skeleton', 'goblin', 'skeleton', 'ogre', 'goblin', 'skeleton']; if (!o.clash) us.forEach((u, i) => debugSpawn(g, u, 0, { x: cx + ((i % 4) - 1.5) * 62 + (Math.floor(i / 4) % 2) * 20, y: hy - D - Math.floor(i / 4) * 58 })); else { g.clashPhase = 'active'; g.clashUntil = 9999; const e = g.teams[1].players[0].hero; h.pos = { x: 700, y: 660 }; e.pos = { x: 700 + D, y: 620 }; e.level = h.level; }
  const run = (n: number) => { for (let i = 0; i < n; i++) { V.beforeStep(); h.mana = 9999; if (h.d) h.hp = Math.max(h.hp, h.d.maxHp * 0.8); step(g, C.DT); const ev = g.events; g.events = []; V.consume(ev); V.afterStep(); V.frame(C.DT, 1); } };
  V.shown = false; run(Math.round((o.pre ?? 0.5) / C.DT)); if (o.cam) { V.cam.mode = 'free'; V.cam.x = V.cam.fx = o.cam[0]; V.cam.z = V.cam.fz = o.cam[1]; } else { V.cam.fx = V.cam.x; V.cam.fz = V.cam.z; }
  const u0 = g.units.find(u => u.hp > 0), tgt = o.clash ? g.teams[1].players[0].hero.pos : { x: cx, y: hy - D - 50 }; pl.input.aim = { ...tgt }; if (o.attack) { pl.input.attackTarget = u0?.id ?? -1; } else { h.cds = [0, 0, 0, 0]; pl.input.cast[slot] = true; }
  const out = document.createElement('canvas'), [w, H2] = o.cell, cols = o.cols ?? Math.min(4, o.times.length); out.width = w * cols; out.height = H2 * Math.ceil(o.times.length / cols); const x2 = out.getContext('2d')!; let t = 0;
  for (let i = 0; i < o.times.length; i++) { const n = Math.max(0, Math.round((o.times[i] - t) / C.DT)); V.shown = false; if (n > 1) run(n - 1); V.shown = true; run(1); t = o.times[i]; const X = (i % cols) * w, Y = Math.floor(i / cols) * H2; x2.drawImage(cv, X, Y, w, H2); x2.drawImage(ov, X, Y, w, H2); x2.fillStyle = 'rgba(0,0,0,.6)'; x2.fillRect(X, Y, 190, 17); x2.fillStyle = '#fff'; x2.font = '12px monospace'; x2.fillText(`${o.ability ?? 'attack'} t=${o.times[i].toFixed(2)}`, X + 5, Y + 12); }
  return out.toDataURL('image/jpeg', 0.87);
};
(window as any).ready = true;
