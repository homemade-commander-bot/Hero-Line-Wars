// Hero Line Wars - shell: loading, menu battle, match loop, orders, camera modes, wiring of view / UI / audio.
import { ITEMS } from './data/items';
import type { GameEvent, GameState, PlayerState, TeamId } from './types';
import { C } from './data/constants';
import { HERO_BY_ID, HEROES } from './data/heroes';
import * as E from './engine';
import { aiThink } from './ai';
import { loadPack, type Pack } from './assets';
import { Bank } from './view/bank';
import { GameView, HeroV } from './view/gameview';
import { Portrait, Thumbs } from './view/portrait';
import { ActorSet } from './view/actors';
import { Input } from './input';
import { Voice } from './voice';
import { createUi } from './ui';
import { Beat, GpuTimer, Pace } from './view/pace';
import { cardName, drawnBySoftware, lookAgain, modest } from './view/soft';
import { PAUSABLE, type Host, type MatchOpts, type Settings, type Ui } from './ui/host';
import { AudioBank } from './audio/bank';
import { blowSounds, heard, soundsFor } from './audio/map';
import { blowsOf } from './feel';
import { Lesson, LESSON_FOE } from './lesson';
import { frame as shell } from './shell';
import { SKY_IDS, type SkyId } from './data/skies';
import { darkHtml } from './ui/wake';
import { version } from '../package.json';
import { BARKS } from './data/barks/registry.gen';

const DEF: Settings = { quality: 'auto', controls: 'moba', master: 0.8, music: 0.55, sfx: 0.85, shake: 1, numbers: true, speed: 1, barks: true, camera: 'follow', pan: 0.5, zoom: 32, fps: 60, sky: 'any' };
const settings: Settings = (() => { try { return { ...DEF, ...JSON.parse(localStorage.getItem('hlw1') ?? '{}') }; } catch { return { ...DEF }; } })();
const $ = (id: string) => document.getElementById(id)!;
const canvas = $('gl') as HTMLCanvasElement, over = $('over') as HTMLCanvasElement;
type Phase = 'boot' | 'menu' | 'select' | 'match' | 'over';

let pack: Pack, view: GameView, ui: Ui, audio: AudioBank, input: Input, voice: Voice, portrait: Portrait, thumbs: Thumbs, icons: { img: ImageBitmap | HTMLImageElement; map: Record<string, number>; n: number; s: number } | null = null;
let g: GameState | null = null, me = -1, phase: Phase = 'boot', paused = false, acc = 0, last = 0, opts: MatchOpts | null = null, speed = 1, overAt = 0, watchId = -1; const rnd = Math.random;
let lesson: Lesson | null = null; // the first battle, while it is on
let show: { h: HeroV; id: string; load: string[]; idle: number } | null = null, slow = 1, sky: SkyId = 'gold';
const human = (): PlayerState | null => (g && me >= 0 ? E.allPlayers(g).find(p => p.id === me) ?? null : null);

// ------------------------------------------------------------------ the picture: built once, and rebuilt from the running match if the browser ever loses it
let loose = false, wasDead = false, unlocked: 'follow' | 'free' = settings.camera === 'free' ? 'free' : 'follow'; // loose = a spectator moved the camera by hand
let models: Bank['data'] = {}, tier: 0 | 1 | 2 = 2, holding = false, losses = 0, darkN = 0, lookT = 0, asked = 0, lit = false, badFrames = 0, faults = 0, shownQuality = settings.quality, card: GpuTimer, soft = false; const auto = new Pace(), beat = new Beat(); let away = false; /* soft = there is no graphics card at work: the processor draws */ document.addEventListener('visibilitychange', () => { away = true; });
const small = () => Math.min(innerWidth, innerHeight) < 560 || /Android|iPhone|iPad/i.test(navigator.userAgent), tierOf = (q: Settings['quality']): 0 | 1 | 2 => (soft || q === 'low' ? 0 : q === 'medium' ? 1 : q === 'high' ? 2 : known?.tier ?? (small() || modest() ? 1 : 2));
const gfxLog: string[] = (() => { try { return JSON.parse(localStorage.getItem('hlw1.gfx') ?? '[]'); } catch { return []; } })();
function note(s: string) { gfxLog.push(`${new Date().toISOString().slice(0, 16)}  ${phase}${g ? ' ' + Math.floor(g.t / 60) + ':' + String(Math.floor(g.t % 60)).padStart(2, '0') : ''}${g?.clashPhase === 'active' ? ' in a Clash' : ''}  ${s}`.slice(0, 400)); while (gfxLog.length > 12) gfxLog.shift(); try { localStorage.setItem('hlw1.gfx', JSON.stringify(gfxLog)); } catch { /* private mode */ } }
const gpu = cardName;
function raise(cv: HTMLCanvasElement) {
  const v = new GameView(cv, over, models, tier); cv.addEventListener('webglcontextlost', e => { e.preventDefault(); if (view === v) relight('the browser dropped the graphics context'); });
  for (const n in models) if (!HERO_BY_ID[n]) v.bank.crowd(n); portrait = new Portrait(v.stage); if (thumbs) thumbs.move(v.stage); else thumbs = new Thumbs(v.stage, models); v.numbers = settings.numbers; v.onSfx = (n, at, gain) => { if (phase !== 'menu') audio.play(n, at ? { x: at[0] * 26 + 800, y: at[2] * 26 + 640, gain } : { gain }); };
  v.world.setSky(sky); v.world.onThunder = (delay, gain) => { if (phase === 'match' || phase === 'over') audio.play('sky.thunder', { delay, gain }); };
  if (auto.kind !== ladder()) auto.reset(ladder()); view = v; card = new GpuTimer(v.stage.r.getContext() as WebGL2RenderingContext); tune(v); lit = false; asked = 0; if (voice) voice.view = v; if (input) input.c.view = v; rw = 0; resize(); v.stage.warm();
}
/** put the running game back on a fresh picture */
function repaint(from: GameView) {
  if (phase === 'select' && show) { const { id, load } = show; show = null; showcase(id, load); return; } if (!g) return; const team = from.team; view.start(g, me, team); view.bars = phase !== 'menu'; view.numbers = phase !== 'menu' && settings.numbers; const a = from.cam, b = view.cam; view.face = from.face; view.hint = from.hint; Object.assign(b, { x: a.x, z: a.z, fx: a.fx, fz: a.fz, dist: a.dist, want: a.want, mode: a.mode, yaw: a.yaw, pitch: a.pitch });
  if (phase === 'match' && me >= 0) face(E.allPlayers(g).find(p => p.id === me)!.hero.defId); view.stage.warm();
}
/** a new canvas with a new picture on it; the old one gives everything back first */
function fresh(from: GameView) { try { from.stage.r.dispose(); if (!from.stage.r.getContext().isContextLost()) from.stage.r.forceContextLoss(); } catch { /* already gone */ } const cv = document.createElement('canvas'); cv.id = 'gl'; $('gl').replaceWith(cv); raise(cv); }
function relight(why: string, sub = 'One moment.') {
  if (holding) return; holding = true; const lost = !!why; if (lost) { note(why); if (losses++ && settings.quality === 'auto' && tier > 0) tier = (tier - 1) as 0 | 1; } audio.duck(true); ui.curtain(lost ? 'Relighting the braziers' : 'Repainting the Vale', lost ? 'The picture went out. Your match is paused and safe.' : sub); const from = view;
  const go = (n: number) => setTimeout(() => {
    try { if (lost && !soft && (soft = lookAgain())) { tier = 0; note('the browser draws with the processor now'); setTimeout(() => ui.note('Your browser has stopped using the graphics card, so the picture is plainer now. A restart of the browser usually brings it back.'), 1500); } fresh(from); repaint(from); } catch (e) {
      note('could not rebuild: ' + String(e).slice(0, 160)); if (n < 4) { go(n + 1); return; } ui.curtain('The lights stay out', 'Your browser has switched off 3D graphics for this page. Reloading the page usually brings it back.', () => location.reload()); return; }
    holding = false; badFrames = darkN = 0; acc = 0; last = performance.now(); ui.curtain(null); audio.duck(paused);
  }, lost ? [300, 900, 2000, 4000, 6000][n] : 60); go(0);
}
/** every second or so, look at the finished picture: once it has been bright, a black screen is a fault, whatever caused it. Browsers that keep the answer to themselves never look bright and are left alone */
function watch(dt: number) {
  const a = asked ? view.stage.answer() : null; if (a !== null) { const min = asked; asked = 0; if (min > 2) lit = a; else if ((darkN = a ? 0 : darkN + 1) >= 2) { relight('the picture turned black'); return; } }
  if ((lookT += dt) < 1.2 || asked || document.visibilityState !== 'visible') return; lookT = 0; asked = lit ? 2 : 5; view.stage.ask(asked);
}
const face = (id: string) => { portrait.hero(id, view.bank.data[id] ?? view.bank.data.gorvana, HERO_BY_ID[id].palette.glow); portrait.dead = false; };

// ------------------------------------------------------------------ matches
/** another sky for the next battle: the one you chose, or any but the last. The very first battle has the golden evening */
function roll() { let was = ''; try { was = localStorage.getItem('hlw1.sky') ?? ''; } catch { /* private mode */ } const pool = SKY_IDS.filter(s => s !== was); hang(settings.sky !== 'any' && SKY_IDS.includes(settings.sky) ? settings.sky : was ? pool[Math.floor(rnd() * pool.length)] : 'gold'); try { localStorage.setItem('hlw1.sky', sky); } catch { /* private mode */ } }
function hang(id: SkyId) { sky = heard.sky = id; view.world.setSky(id); }
function newMatch(o: MatchOpts) {
  if (o.mode === 'lesson') hang('gold'); opts = o; let ids = E.randomHeroes(rnd, o.teamSize * 2); if (o.heroId) { ids = ids.filter(i => i !== o.heroId); ids.unshift(o.heroId); ids.length = o.teamSize * 2; } const first = o.mode === 'lesson'; if (first) ids[1] = LESSON_FOE; const loads = ids.map((id, i) => (first ? HERO_BY_ID[id].slots.map(s => s[0].id) : i === 0 && o.heroId && o.loadout.length ? o.loadout : E.randomLoadout(id, rnd)));
  show = null; ActorSet.full = false; view.extra = []; const spec = o.mode === 'spectate'; g = E.newGame({ teamSize: o.teamSize, heroIds: ids, loadouts: loads, humanPlayer: spec ? -1 : 0, difficulty: spec ? [o.difficulty, o.difficulty] : o.difficulty, long: !!o.long }); me = spec ? -1 : 0; watchId = -1; view.start(g, me, 0); view.cam.want = settings.zoom; view.cam.pitch = 56 * Math.PI / 180; view.cam.yaw = 0; view.bars = view.numbers = true; view.numbers = settings.numbers; phase = 'match'; loose = wasDead = false; view.face = me >= 0 ? thumbs.get(ids[0], 'bust') : null; view.hint = 'Space'; if (settings.camera === 'free') view.home(false, 1.5); paused = false; acc = 0; overAt = 0; speed = first ? 1 : settings.speed; lesson = first ? new Lesson(g, E.allPlayers(g)[0], { panel: () => ui.panel(), peeking: () => view.cam.mode === 'peek' }) : null; ui.hud(g, me); if (me >= 0) { face(ids[0]); voice.on = settings.barks && !first; if (!first) voice.opening(g, me); } view.stage.warm(); audio.setMusic('battle', 0.15);
}
function attract() { // a live AI battle behind the menu
  ActorSet.full = false; const ids = E.randomHeroes(rnd, 6); g = E.newGame({ teamSize: 3, heroIds: ids, loadouts: ids.map(i => E.randomLoadout(i, rnd)), humanPlayer: -1, difficulty: ['warlord', 'warlord'] }); me = -1; view.start(g, -1, 0); view.bars = view.numbers = false; for (let i = 0; i < 30 * 95; i++) { think(g); E.step(g, C.DT); g.events.length = 0; } view.end(); view.start(g, -1, 0); view.bars = false; view.numbers = false; view.cam.mode = 'free'; acc = 0; paused = false; audio.setMusic('menu', 0);
}
const think = (s: GameState) => { for (const t of s.teams) for (const p of t.players) if (p.ai) aiThink(s, p); };

// hero select: the champion on the real arena floor, abilities previewed through the real engine
function showcase(id: string | null, load?: string[]) {
  ActorSet.full = !!id;
  if (!id) { show = null; view.extra = []; view.end(); g = null; return; } const L = load && load.length ? load : HERO_BY_ID[id].slots.map(s => s[0].id); if (show && show.id === id) { show.load = L; const p = g && E.allPlayers(g)[0]; if (p) p.hero.loadout = [...L, HERO_BY_ID[id].ult.id]; return; }
  const foe = id === 'gorvana' ? 'baldric' : 'gorvana'; g = E.newGame({ teamSize: 1, heroIds: [id, foe], loadouts: [L, HERO_BY_ID[foe].slots.map(s => s[0].id)], humanPlayer: 0, difficulty: 'squire' }); for (const t of g.teams) for (const p of t.players) p.ai = null; Object.assign(g, { clashPhase: 'active', clashUntil: 1e9, drumAt: 1e9, nextGrubAt: 1e9, nextBossAt: 1e9, nextRuneAt: 1e9, nextWildAt: [1e9, 1e9], nextTwilightAt: 1e9 });
  const [a, b] = E.allPlayers(g); a.hero.level = 12; a.hero.ranks = [3, 3, 3, 2]; a.hero.pos = { x: C.CLASH_ARENA.x, y: C.CLASH_ARENA.y }; a.hero.ang = 0; b.hero.pos = { x: C.CLASH_ARENA.x + 95, y: C.CLASH_ARENA.y + 95 }; me = 0; view.start(g, 0, 0); view.bars = view.numbers = false; const hv = view.heroes.get(b.id)!; hv.hidden = true; hv.ring?.set({ a: 0 }); hv.ring = null; view.heroes.get(0)!.ring?.set({ a: 0 }); view.heroes.get(0)!.ring = null; view.clash = 1; view.studio = 1; show = { h: view.heroes.get(0)!, id, load: L, idle: 0 }; view.cam.mode = 'menu'; voice.now += 5; voice.say(0, 'select', 2); audio.setMusic('menu', 0.4);
}
function showStep(s: GameState) { const [a, b] = E.allPlayers(s), A = C.CLASH_ARENA; a.hero.mana = 9e3; a.hero.hp = a.hero.d?.maxHp ?? 1e3; b.hero.hp = b.hero.d?.maxHp ?? 1e3; b.hero.dead = false; b.input.moveTo = null; a.input.attackTarget = -1; a.input.autoAttack = false; b.input.autoAttack = false; b.hero.pos = { x: A.x + 95, y: A.y + 95 };
  const busy = a.hero.cast || a.hero.motion || a.hero.channel; const d = Math.hypot(a.hero.pos.x - A.x, a.hero.pos.y - A.y); if (!busy) { if (d > 12) a.input.moveTo = { x: A.x, y: A.y }; else if (!a.input.moveTo) { let q = (0.25 - (a.hero.ang ?? 0)) % (Math.PI * 2); if (q > Math.PI) q -= Math.PI * 2; if (q < -Math.PI) q += Math.PI * 2; a.hero.ang += q * 0.12; } }
  const near = { x: a.hero.pos.x + 70, y: a.hero.pos.y + 60 }; for (const l of [s.summons, s.towers, s.zones] as { pos: { x: number; y: number }; _m?: number }[][]) for (const q of l) if (Math.hypot(q.pos.x - A.x, q.pos.y - A.y) > A.r + 40) { q.pos.x = near.x + (Math.random() - 0.5) * 70; q.pos.y = near.y + (Math.random() - 0.5) * 50; } if (s.towers.length > 3) s.towers.shift(); }

// ------------------------------------------------------------------ audio + events
let evCount = 0;
function handle(evs: GameEvent[]) {
  if (!evs.length || !g) return; const blows = blowsOf(evs, me); view.consume(evs, blows); const loud = phase === 'match' || phase === 'select' || phase === 'over'; if (loud) { voice.events(evs, g, me); const p = human(); evCount = 0; if (me >= 0) for (const s of blowSounds(blows, evs, { player: me, team: (p?.team ?? view.team) as TeamId, game: g })) audio.play(s.name, s); for (const e of evs) { if (evCount > 40) break; for (const s of soundsFor(e, { player: me, team: (p?.team ?? view.team) as TeamId, game: g })) { evCount++; audio.play(s.name, s); } } }
  if (phase === 'match') { ui.events(evs); for (const e of evs) { if (e.t === 'dmg' && e.target === 'hero' && e.id === me && e.amount > 12) { portrait.hurt = Math.min(1, portrait.hurt + e.amount / 160); if (e.amount > 40) portrait.react('hit'); } if (e.t === 'clashStart') { audio.setMusic('clash', 1); speed = 1; fetchCam(); } if (e.t === 'clashEnd') { fetchCam(); speed = settings.speed; audio.setMusic('battle', 0.4); } if (e.t === 'bossSpawn') audio.setMusic('siege', 1); if (e.t === 'bossSlain' || e.t === 'bossBreach') audio.setMusic('battle', 0.5); if (e.t === 'win') finish(e.team); } }
}
/** the battle moved your champion: the camera goes with him, whatever the setting */
function fetchCam() { loose = false; if (me >= 0) view.home(settings.camera !== 'free', 1.6); }
function finish(team: number) { if (phase !== 'match') return; phase = 'over'; overAt = performance.now(); const won = me < 0 || team === (human()?.team ?? 0); audio.setMusic(won ? 'victory' : 'defeat', 1); slow = 0.35; view.cam.mode = 'free'; const lose = team === 0 ? 1 : 0; view.cam.x = lose ? 18 : -18; view.cam.z = 14; for (const h of view.heroes.values()) if (h.alive) h.anim.setBase(h.team === team ? 'victory' : 'stun'); if (me >= 0) setTimeout(() => voice.say(me, won ? 'victory' : 'defeat', 2), 1300); const s = g!; setTimeout(() => { if (phase === 'over') ui.ended(s, won); }, 4200); }

// ------------------------------------------------------------------ frame
function cinematic(dt: number, t: number) { // menu / spectator director: drift toward the thick of it
  const c = view.cam; if (loose && phase === 'match') return; if (phase === 'match' && watchId >= 0) { const h = view.heroes.get(watchId); if (h) { c.x = h.vx; c.z = h.vz - 1; return; } } let bx = -18, bz = 6, bw = -1; if (g?.clashPhase === 'active') { bx = 0; bz = 1; } else for (const h of view.heroes.values()) { let w = h.alive ? 1 : 0, n = 0; for (const u of view.units.values()) if (Math.hypot(u.vx - h.vx, u.vz - h.vz) < 9) n += 1 + u.big; w += n; if ((h as any)._w !== undefined) w += (h as any)._w; if (w > bw) { bw = w; bx = h.vx; bz = h.vz; (h as any).best = t; } } const s = Math.min(1, dt * (phase === 'menu' ? 0.35 : 0.9)); c.x += (bx - c.x) * s; c.z += (Math.min(15, Math.max(-11, bz - 2)) - c.z) * s;
  if (phase === 'menu') { c.pitch = (40 + 5 * Math.sin(t * 0.07)) * Math.PI / 180; c.yaw = 0.35 * Math.sin(t * 0.05); c.want = 23 + 4 * Math.sin(t * 0.06 + 1); }
}
/** pictures a second worth drawing right now. Behind the menu, while you work in another window, or when the processor has to draw, half as many do, or fewer */
const rate = () => { const cap = settings.fps || 1e9; return Math.min(cap, paused ? 12 : soft && !document.hasFocus() ? 15 : soft && phase === 'menu' ? 20 : phase === 'menu' || soft || !document.hasFocus() ? 30 : 1e9); };
let nap = 0; const again = () => { nap = 0; requestAnimationFrame(frame); }; // paused: nothing moves, so the page may sleep in between
function frame(now: number) {
  if (paused && !nap) nap = window.setTimeout(again, 70); else if (!nap) requestAnimationFrame(frame); const want = rate(); if (!beat.due(now, want)) return; const began = performance.now(), gap = (now - last) / 1000, real = Math.max(0, Math.min(0.1, gap || 0.016)); last = now; if (holding) return; resize(); const t = now / 1000; voice.now = t;
  if (phase === 'over') slow += (0.6 - slow) * real * 0.3; else slow = 1; const run = g && !paused && (phase === 'match' || phase === 'menu' || phase === 'select' || (phase === 'over' && !g.over)); if (phase === 'match') { input.update(real); const dead = !!human()?.hero.dead; if (wasDead && !dead && view.cam.mode === 'free') fetchCam(); wasDead = dead; }
  if (g && run) { acc += real * (phase === 'match' ? speed : 1) * slow * (view.fx.stop > 0 ? 0.06 : 1); let n = 0; while (acc >= C.DT && n < 10) { acc -= C.DT; n++; if (!step(g)) return; if (g.over && phase === 'menu') { attract(); return; } } if (n >= 10) acc = 0; }
  if (phase === 'menu' || (phase === 'match' && me < 0) ) cinematic(real, t); if (phase === 'select' && show) { const c = view.cam, h = show.h.set.m.height; const k = Math.min(1, real * 3); c.fx += (show.h.vx * 0.5 - c.fx) * k; c.fz += (show.h.vz * 0.5 + 0.1 - c.fz) * k; const busy = !!(g && (E.allPlayers(g)[0].hero.cast || g.zones.length || g.projectiles.length || E.allPlayers(g)[0].hero.motion)); const m = ui.room(), clear = Math.max(0.15, m.bot - m.top), wide = 2.7 / (0.6115 * Math.max(0.3, view.stage.cam.aspect)), far = !m.tall ? (busy ? 13.5 : 6 + (h - 2) * 2.5) : Math.max(wide, busy ? Math.min(25, 7 / clear) : (1.83 * h) / clear), see = 0.6115 * far; c.dist += (far - c.dist) * Math.min(1, real * 2.2); c.look += ((!m.tall ? (busy ? 0.9 : 0.36 * h) : busy ? ((m.top + m.bot) / 2 - 0.5) * see : (m.bot - 0.5) * see) - c.look) * Math.min(1, real * 2.2); c.pitch += (((busy ? 30 : 13) * Math.PI) / 180 - c.pitch) * Math.min(1, real * 2.2); c.yaw = 0.16 * Math.sin(t * 0.3); }
  try {
    view.cam.shakeOn = settings.shake; view.ov.k = ui.labels(); view.cam.aside = phase === 'match' ? ui.aside() : phase === 'select' ? ui.room().x : 0; if (phase !== 'select') view.cam.look = 0.9; card.read(); card.begin(t); view.frame(paused ? 0 : real * (phase === 'match' ? speed : 1) * slow, g ? Math.min(1, acc / C.DT) : 1, real);
    if ((phase === 'match' || phase === 'over') && me >= 0) { const r = ui.portrait(), p = human(); if (r && p) { portrait.dead = p.hero.dead; const k = view.stage.w / innerWidth; portrait.draw(real, [Math.round(r.left * k), Math.round((innerHeight - r.bottom) * k), Math.round(r.width * k), Math.round(r.height * k)]); } }
    card.end(); badFrames = 0; watch(real);
  } catch (e) { card.end(); if (!badFrames++) { console.error(e); note('drawing error: ' + String((e as Error)?.stack ?? e).split('\n').slice(0, 3).join(' ')); } if (badFrames > 40) relight('drawing kept failing'); }
  ui.frame(phase === 'match' ? g : null, real); if (g && phase === 'match') { const h = view.heroes.get(me) ?? null, c = view.cam; audio.setListener(h ? h.vx * 26 + 800 : c.fx * 26 + 800, (h ? h.vz : c.fz) * 26 + 640); if (g.clashPhase !== 'active' && g.bossPhase !== 'active') { const tm = view.team; let v = 0; for (const u of g.units) if (u.lane === tm && u.hp > 0) v += u.levy ? 6 : 20; const low = 1 - g.teams[tm].castleHp / g.teams[tm].castleMaxHp; audio.setMusic('battle', Math.min(1, 0.12 + v / 900 + low * 0.45)); } }
  if (self() && (soft || phase !== 'menu') && !paused) { if (auto.step(t, gap, performance.now() - began, card.ms, document.hasFocus() && !away, beat.span(want))) { tune(view); card.forget(); } if (auto.heavy > 2 && tier > 0 && settings.quality === 'auto') { simpler(); relight('', 'This PC gets a lighter picture, so the battle runs smoothly.'); } else if (card.ms > 0 && tier < 2 && !soft && (known?.ups ?? 0) < 2 && t - fitT > 20) { fitT = t; if (auto.now.samples === 4 && card.ms < auto.room * 0.25) remember((tier + 1) as 1 | 2); } } away = false;
}
/** one step of the rules, with everything that listens to it. A fault in one step is noted and skipped, never fatal */
function step(s: GameState): boolean {
  try { view.beforeStep(); if (show) showStep(s); think(s); E.step(s, C.DT); const ev = s.events; s.events = []; handle(ev); if (g !== s) return false; view.afterStep(); if (lesson && phase === 'match') { lesson.step(ev); const k = lesson.task; view.beacon(k?.spot ?? null, !!k?.foe); } } catch (e) { if (faults++ < 5) { console.error(e); note('rule error: ' + String((e as Error)?.stack ?? e).split('\n').slice(0, 3).join(' ')); } s.events = []; } return g === s;
}
/** Auto picture: sharper while there is time to spare, softer when there is not, and no going back and forth */
let rw = 0, rh = 0; function resize() { const w = Math.max(16, innerWidth), h = Math.max(16, innerHeight); if (w === rw && h === rh) return; rw = w; rh = h; view.resize(w, h, devicePixelRatio || 1); } // a hidden pane has no size at all
/** put the Auto picture's current choice into effect; every other setting draws at full strength */
function tune(v: GameView) { const on = self(); v.renderScale = on ? auto.now.scale : 1; v.stage.multi(on ? auto.now.samples : 4); v.soft = soft; rw = 0; }
/** the picture looks after itself: on Auto, and always when the processor draws */
const self = () => soft || settings.quality === 'auto', ladder = () => (soft ? 'soft' : 'rich'); /* the light picture is lit per corner: several samples a pixel cost it next to nothing */
// what this PC can carry, found out once per graphics card and kept
interface Known { gpu: string; tier: 0 | 1 | 2; v: number; ups?: number } const FIT = 1; /* ups = how often it was trusted with a richer picture: twice at most, so no PC goes back and forth at every start */ let known: Known | null = null, fitT = 0;
const remember = (t: 0 | 1 | 2) => { known = { gpu: gpu(), tier: t, v: FIT, ups: (known?.ups ?? 0) + (known && t > known.tier ? 1 : 0) }; try { localStorage.setItem('hlw1.card', JSON.stringify(known)); } catch { /* private mode */ } };
const simpler = () => { tier = Math.max(0, tier - 1) as 0 | 1; auto.reset(ladder()); remember(tier); note('too slow, simpler picture ' + tier); };
/** ms for one battle picture, start to finish: the page waits for the card each time */
function clock(v: GameView): number {
  const gl = v.stage.r.getContext(), px = new Uint8Array(4), c = v.cam, was = { ...c }, side = v.team ? 18 : -18; Object.assign(c, { mode: 'free', x: side, z: 6, fx: side, fz: 6, dist: 32, want: 32, pitch: 56 * Math.PI / 180, yaw: 0, look: 0.9, hold: 0 }); let best = 1e9; const t0 = performance.now(), sh = v.stage.shade, every = sh.every; sh.every = 1; /* the dear pictures count, those with fresh shadows of walls and rocks */
  for (let i = 0; i < 12 && (i < 3 || performance.now() - t0 < 900); i++) { const a = performance.now(); v.frame(0.001, 1); const b = performance.now(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); if (i) best = Math.min(best, performance.now() - a - (b - a) * 0.5); } Object.assign(c, was); sh.every = every; return best;
}
/** a few real pictures are drawn behind the loading screen and timed, so nobody begins on one his PC cannot carry in this window */
function fit() {
  if (!self()) return; for (let k = 0; k < 3; k++) { resize(); const left = auto.start(clock(view), soft ? 1000 / 30 : beat.span(settings.fps || 60)); if (!tier || !(auto.poor || left > auto.room * 1.25)) break; const from = view; simpler(); fresh(from); view.start(g!, -1, 0); view.bars = view.numbers = false; view.cam.mode = 'free'; } tune(view); if (!soft && known?.tier !== tier) remember(tier);
}

// ------------------------------------------------------------------ host for the UI
const orders = <T>(f: (p: PlayerState) => T, no: T): T => { const p = human(); if (paused && p) ui.note('The battle is paused. Press P to go on'); return p && g && phase === 'match' && !paused && !g.over ? f(p) : no; };
const host: Host = {
  settings, saveSettings() { try { localStorage.setItem('hlw1', JSON.stringify(settings)); } catch { /* private mode */ } audio.volumes(settings); voice.on = settings.barks && !lesson; view.numbers = settings.numbers; if (phase === 'match') speed = settings.speed; if (settings.quality !== shownQuality) { shownQuality = settings.quality; const t = tierOf(settings.quality), same = t === tier; tier = t; auto.reset(ladder()); tune(view); if (!same) relight(''); } },
  frame: shell,
  graphics: () => ({ soft, line: `${soft ? 'Light' : ['Low', 'Medium', 'High'][tier]}, ${view.stage.w} x ${view.stage.h}, ${soft ? 'your processor (no graphics card at work)' : gpu().replace(/^ANGLE \(|\)$/g, '').replace(/ (Direct3D|vs_|\().*/, '')}`, report: [`Hero Line Wars ${version}${shell.app ? ' for Windows' : ''}, picture ${settings.quality}/${tier}, ${view.stage.w}x${view.stage.h} of ${innerWidth}x${innerHeight} at ${devicePixelRatio}`, `${auto.ms.toFixed(1)} ms from frame to frame, page ${auto.work.toFixed(1)}, card ${card.ms < 0 ? 'unknown' : card.ms.toFixed(1)}, sharpness ${Math.round(view.renderScale * 100)}%, ${view.stage.samples || 'no'} samples`, gpu(), navigator.userAgent, ...gfxLog].join('\n'), faults: gfxLog.length }),
  lesson: () => lesson?.task ?? null, skip() { if (g && phase === 'match' && lesson?.skip()) { g.over = true; g.winner = 0; handle([{ t: 'win', team: 0 }]); } },
  start(o) { view.end(); if (auto.heavy > 1 && tier > 0 && settings.quality === 'auto') { simpler(); newMatch(o); relight(''); return; } newMatch(o); }, quitToMenu() { view.end(); show = null; lesson = null; paused = false; audio.duck(false); phase = 'menu'; roll(); attract(); }, concede() { if (g && phase === 'match') { g.over = true; g.winner = 1; handle([{ t: 'win', team: 1 }]); } }, rematch() { if (opts) { view.end(); roll(); newMatch(opts); } }, sky() { roll(); },
  pause(on) { paused = on && host.canPause(); audio.duck(paused); if (!paused && nap) { clearTimeout(nap); again(); } }, isPaused: () => paused, canPause: () => phase === 'match' && !!opts && PAUSABLE[opts.mode],
  send: (id, n) => orders(p => { for (let i = 0; i < n; i++) if (!E.trySend(g!, p, id)) break; }, undefined), buyItem: id => orders(p => E.tryBuyItem(g!, p, id), false), buyTome: a => orders(p => E.tryTome(g!, p, a), false), sellItem: s => orders(p => E.trySellItem(g!, p, s), false), useItem: s => orders(p => { p.input.useItem[s] = true; }, undefined), council: k => orders(p => (E as any).tryCouncil(g!, p, k), false), upgradeKeep: () => orders(p => E.tryUpgradeKeep(g!, p), false), repair: () => orders(p => E.tryRepair(g!, p), false), rankUp: s => orders(p => E.allocSkill(g!, p, s), false), takeBoon: i => orders(p => E.takeBoon(g!, p, i), false), cast: s => orders(p => { p.input.cast[s] = true; }, undefined), recall: () => orders(p => { p.input.recall = true; }, undefined),
  peek(on) { if (phase === 'match' && me >= 0) view.peek(on); }, watch(p) { watchId = p; loose = false; },
  camera(m) { const s = settings, to = m ?? (s.camera === 'lock' ? unlocked : 'lock'); if (to !== 'lock') unlocked = to; s.camera = to; host.saveSettings(); if (phase !== 'match' || me < 0) return; if (to !== 'free') view.home(true); ui.note({ lock: 'Camera locked on your champion', follow: 'Camera follows you. Push the edge of the screen to look around', free: 'Camera free. Push the edge of the screen to move it, hold Space for your champion' }[to]); },
  thumb: (m, k) => thumbs.get(m, k), icon: iconFor, sfx: n => audio.play(n === 'tip' ? 'open' : n, { bus: 'ui' }),
  showcase(id, load) { if (id) { phase = 'select'; if (!show) view.end(); showcase(id, load); } else if (phase === 'select') { showcase(null); phase = 'menu'; attract(); } }, previewAbility(ab) { const p = g && show ? E.allPlayers(g)[0] : null; if (!p || !show) return; const H = HERO_BY_ID[show.id], s = H.ult.id === ab ? 3 : H.slots.findIndex(q => q.some(a => a.id === ab)); if (s < 0) return; if (s < 3) p.hero.loadout[s] = ab; p.hero.cds = [0, 0, 0, 0]; p.hero.channel = null; p.gold = 9999; p.input.aim = { x: C.CLASH_ARENA.x + 95, y: C.CLASH_ARENA.y + 95 }; p.input.moveTo = null; p.input.cast[s] = true; }, poke() { voice.poke(me); if (phase === 'match') portrait.react('taunt'); },
  minimapSeek(x, y, order) { if (order) orders(p => { p.input.moveTo = { x, y }; p.input.attackTarget = -1; }, undefined); else { loose = true; view.pan(0, 0, 0); view.seek((x - 800) / 26, (y - 640) / 26); } },
};
const iconCache = new Map<string, HTMLCanvasElement>(), ALIAS: Record<string, string> = { forge: 'repair', council: 'kingscrown', muster: 'drum', horde: 'levy', keep: 'keep2' };
function iconFor(id: string): HTMLCanvasElement { let c = iconCache.get(id); if (!c) { c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d')!, i = icons?.map[id] ?? icons?.map[ALIAS[id]]; if (icons && i !== undefined) { const s = icons.s; x.drawImage(icons.img as any, (i % icons.n) * s, Math.floor(i / icons.n) * s, s, s, 0, 0, 128, 128); } else { x.scale(4 / 3, 4 / 3); const gr = x.createRadialGradient(48, 36, 6, 48, 48, 66); gr.addColorStop(0, '#7a5a3a'); gr.addColorStop(1, '#1d1412'); x.fillStyle = gr; x.fillRect(0, 0, 96, 96); x.fillStyle = '#f0d9a8'; x.font = '700 34px "Alegreya Sans SC",serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(id.slice(0, 2).toUpperCase(), 48, 50); } iconCache.set(id, c); } const k = document.createElement('canvas'); k.width = k.height = 96; k.getContext('2d')!.drawImage(c, 0, 0); return k; }

// a browser tab is closed by one wrong key: ask first while a battle is running (our own program has no such key)
let zoomT = 0; if (!shell.app) addEventListener('beforeunload', e => { if (phase === 'match' && me >= 0 && g && !g.over && g.t > 20 && !lesson) { e.preventDefault(); e.returnValue = true; } });

// ------------------------------------------------------------------ boot
let running = false; // the picture loop has started
async function boot() {
  audio = new AudioBank(); ui = createUi($('ui'), host); ui.loading(0.02, 'Opening the gates'); document.getElementById('boot')?.remove(); pack = await loadPack(p => ui.loading(p, 'Mustering the horde')); for (const k in pack) if (k.startsWith('fonts/')) { const [fam, w] = k.slice(6).split('|'); try { const f = new FontFace(fam, pack[k], { weight: String(parseInt(w)), style: w.endsWith('i') ? 'italic' : 'normal' }); await f.load(); document.fonts.add(f); } catch { /* fallback font */ } }
  if (pack['icons/icons.json']) { const j = JSON.parse(new TextDecoder().decode(pack['icons/icons.json'])), f = Object.keys(pack).find(k => /icons\/.*\.(webp|png|jpg)$/.test(k)); if (f) icons = { ...j, img: await createImageBitmap(new Blob([pack[f]])) }; }
  ui.loading(0.84, 'Waking the champions'); await new Promise(r => setTimeout(r, 30)); const files: Record<string, ArrayBuffer> = {}; for (const k in pack) if (k.startsWith('models/')) files[k.slice(7)] = pack[k]; const data = await Bank.decode(files); models = data; soft = drawnBySoftware(); try { const k = JSON.parse(localStorage.getItem('hlw1.card') ?? 'null'); if (k?.v === FIT && k.gpu === cardName()) known = k; } catch { /* private mode */ } tier = tierOf(settings.quality); raise(canvas);
  voice = new Voice(view, s => { portrait.talk = Math.min(3, 0.4 + s.length * 0.05); }); voice.on = settings.barks;
  input = new Input(document.body, { view, ui, settings, player: human, game: () => g, send: host.send, useActive: () => { const p = human(); if (!p) return; const i = p.hero.items.findIndex(it => it && (E as any).itemHasActive?.(it.defId)); if (i >= 0) p.input.useItem[i] = true; }, togglePeek: on => host.peek(on), lock: () => host.camera(), roam: on => { if (me < 0 && (!on || watchId < 0)) loose = on; }, zoomed: () => { clearTimeout(zoomT); zoomT = window.setTimeout(() => host.saveSettings(), 400); }, active: () => phase === 'match' && !paused }); const wake = () => audio.init(async p => pack['audio/' + p]).then(() => audio.volumes(settings)).catch(() => {}); addEventListener('pointerdown', wake, { once: true }); addEventListener('keydown', wake, { once: true });
  ui.loading(0.93, 'Lighting the braziers'); await new Promise(r => setTimeout(r, 30)); phase = 'menu'; roll(); attract(); fit(); ui.loading(1, 'To battle'); await ui.ready(); running = true; last = performance.now(); requestAnimationFrame(frame); /* not before: nobody sees a battle behind the loading screen, and a slow PC has its hands full */
}
boot().catch(e => { console.error(e); const d = $('fatal'); d.style.display = 'grid'; if (/webgl/i.test(String(e))) d.innerHTML = darkHtml(shell.app); else d.textContent = 'The gates would not open: ' + e; });
void BARKS; void HEROES;
(window as any).__hlw = { modes: PAUSABLE, get g() { return g; }, get view() { return view; }, get ui() { return ui; }, host, get phase() { return running ? phase : 'load'; }, itemIds: ITEMS.map(i => i.id), relight, get holding() { return holding; }, get pace() { return { sharp: view.renderScale, samples: view.stage.samples, ms: auto.ms, page: auto.work, card: card.ms, heavy: auto.heavy, focus: document.hasFocus(), tier, soft, tick: beat.tick, rate: rate(), known }; }, tick(n: number) { for (let i = 0; i < n && g; i++) { if (!step(g)) return; view.shown = false; view.frame(C.DT, 1); view.shown = true; } }, draw() { resize(); view.frame(0.016, 1); ui.frame(phase === 'match' ? g : null, 0.016); }, stop() { (window as any).requestAnimationFrame = () => 0; } };
