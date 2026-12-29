// The mixer: sprites, buses, distance, ducking and the adaptive score. Never throws; silent until init() has run inside a user gesture.
import { heard, STEP } from './map';
import { Scene } from './scene';

type Bus = 'sfx' | 'ui' | 'own'; type Clip = [start: number, dur: number, gain: number];
interface Entry { file: string; start: number; dur: number; gain: number; var?: Clip[]; loop?: 1; max?: number; cd?: number; pr?: number; duck?: number; rv?: number; jit?: number; bus?: Bus; alias?: string; rate?: number }
interface Layer { file: string; start: number; end: number; gain: number; lo?: number; hi?: number }
interface Track { layers: Layer[]; bpm: number; once?: 1; from?: number }
interface Manifest { sync: number; sounds: Record<string, Entry>; music: Record<string, Track> }
export interface PlayOpts { x?: number; y?: number; gain?: number; rate?: number; delay?: number; bus?: string; stops?: string; push?: number; /** never quieter than this share, however far away it is */ least?: number }
export interface Handle { stop(fade?: number): void }
export interface LoopHandle extends Handle { set(o: { x?: number; y?: number; gain?: number; rate?: number }): void }
export type MusicState = 'menu' | 'battle' | 'clash' | 'siege' | 'victory' | 'defeat';
interface Live { name: string; pr: number; end: number; t0: number; g: GainNode; src: AudioBufferSourceNode }
interface Deck { state: MusicState; src: AudioBufferSourceNode[]; lg: GainNode[]; tr: Track; out: GainNode; t0: number; off: number }

/** names the interface uses */
const UI: Record<string, string> = { rankup: 'ui.skill', upgrade: 'ui.council', train: 'ui.council', drum_tick: 'drum.tick', tick: 'drum.tick', panel: 'ui.open', back: 'ui.close', error: 'ui.deny', coin: 'ui.gold', start: 'ui.ready', select: 'ui.ready', confirm: 'ui.click', press: 'ui.click', masterwork: 'ui.masterwork', forge: 'ui.forge' };
const NOP: LoopHandle = { stop() {}, set() {} };
/** mixing at the sound card's 48000 would cost half as much again and add nothing: at 32000 a blow keeps its edge. Effects recorded at 24000 also stay in memory at 24000; the score is unpacked at 32000, except on a PC with little memory */
const RATE = 32000, SLIM = 24000, FINE = 'sfx_hits', LEAN = ((typeof navigator === 'undefined' ? 8 : (navigator as { deviceMemory?: number }).deviceMemory) ?? 8) <= 4;
/** how far your own blows stand above the rest */
const OWN = 1.15;
/** every sheet of sounds, in the order they are fetched; a new one has to be added here or it stays silent (audio/check.ts looks) */
export const ORDER = ['sfx_ui', 'sfx_hits', 'sfx_world', 'sfx_units', 'sfx_str', 'sfx_agi', 'sfx_int', 'sfx_call', 'sfx_sign', 'sfx_sky'];
const PANS = 7, MAXV = 40, clamp = (x: number, a: number, b: number) => (x < a ? a : x > b ? b : x);

export class AudioBank {
  ctx: BaseAudioContext | null = null; private man: Manifest | null = null; private load: ((p: string) => Promise<ArrayBuffer>) | null = null; private buf = new Map<string, { b: AudioBuffer; off: number }>(); private wait = new Map<string, Promise<void>>(); private ready: Promise<void> | null = null;
  private bus: Record<string, GainNode> = {}; private slim: BaseAudioContext | null = null; private world!: GainNode; private worldEnd = 0; private worldTo = 0; private near: AudioNode[] = []; private far: AudioNode[] = []; private mine: AudioNode[] = []; private wet: GainNode[] = []; private musicDuck!: GainNode; private vol = { master: 0.8, music: 0.55, sfx: 0.85 }; private paused = false;
  private live: Live[] = []; private last = new Map<string, number>(); private heat = new Map<string, number>(); private pick = new Map<string, number>(); private warned = new Set<string>(); private tokens = 9; private tokT = 0; private lx = 800; private ly = 640; private duckTo = 0; private duckEnd = 0;
  private want: { state: MusicState; k: number } | null = null; private deck: Deck | null = null; private switching = false; private phase = 0; private scene = new Scene(this); private sceneT = 0;
  /** stats for the test page */ played = 0; dropped = 0;

  // ---------------------------------------------------------------- start
  init(load: (path: string) => Promise<ArrayBuffer>, ctx?: BaseAudioContext): Promise<void> {
    if (this.ready) { this.resume(); return this.ready; } this.load = load;
    const open = (o: object): BaseAudioContext => new ((window as any).AudioContext || (window as any).webkitAudioContext)({ latencyHint: 'interactive', ...o });
    try { try { this.ctx = ctx ?? open({ sampleRate: RATE }); } catch { this.ctx = open({}); } this.graph(); } catch { return (this.ready = Promise.resolve()); }
    this.resume(); if (!ctx) { const wake = () => { this.resume(); if ((this.ctx as AudioContext)?.state === 'running') for (const e of ['pointerup', 'touchend', 'keydown', 'click']) removeEventListener(e, wake); }; for (const e of ['pointerup', 'touchend', 'keydown', 'click']) addEventListener(e, wake); document.addEventListener('visibilitychange', () => { const c = this.ctx as AudioContext; if (document.hidden) c.suspend().catch(() => {}); else c.resume().catch(() => {}); }); setInterval(() => this.pump(), 80); }
    return (this.ready = (async () => { try { this.man = JSON.parse(new TextDecoder().decode(await load('manifest.json'))); await this.file('sfx_ui'); } catch { this.man = null; return; } void this.rest(); })());
  }
  private resume() { try { const c = this.ctx as AudioContext; if (c && c.state !== 'running' && c.resume) c.resume().catch(() => {}); } catch { /* offline */ } }
  private async rest() { if (this.want) this.swap(); for (const f of ORDER) await this.file(f); if (this.man?.music.battle) for (const l of this.man.music.battle.layers) await this.file(l.file); for (const s of ['clash', 'victory', 'defeat']) for (const l of this.man?.music[s]?.layers ?? []) await this.file(l.file); }
  private file(f: string): Promise<void> {
    let p = this.wait.get(f); if (p) return p;
    p = (async () => { try { const raw = await this.load!(f + '.mp3'); if (!raw) return; const b = await this.decode(f, raw.slice(0)); const d = b.getChannelData(0), n = Math.min(d.length, Math.floor(b.sampleRate * 0.16)); let k = 0, m = 0; for (let i = 0; i < n; i++) { const a = Math.abs(d[i]); if (a > m) { m = a; k = i; } } this.buf.set(f, { b, off: m > 0.2 ? k / b.sampleRate - this.man!.sync : 0 }); } catch { /* this file stays silent */ } })(); this.wait.set(f, p); return p;
  }
  /** sprites recorded at 24000 are unpacked at 24000; a browser that will not do that unpacks them at the rate of the mixer */
  private async decode(f: string, raw: ArrayBuffer): Promise<AudioBuffer> { if ((LEAN || f.startsWith('sfx_')) && f !== FINE && f !== 'sfx_sign' && this.ctx!.sampleRate > SLIM) try { this.slim ??= new OfflineAudioContext(1, 1, SLIM); return await this.slim.decodeAudioData(raw.slice(0)); } catch { this.slim = null; } return this.ctx!.decodeAudioData(raw); }
  private graph() {
    const c = this.ctx!, G = (v: number, to: AudioNode) => { const g = c.createGain(); g.gain.value = v; g.connect(to); return g; }, comp = (t: number, r: number, a: number, rel: number, k: number, to: AudioNode) => { const d = c.createDynamicsCompressor(); d.threshold.value = t; d.ratio.value = r; d.attack.value = a; d.release.value = rel; d.knee.value = k; d.connect(to); return d; };
    const lim = comp(-2.5, 20, 0.001, 0.09, 0, c.destination), glue = comp(-15, 2.6, 0.006, 0.2, 10, lim), master = G(0.8, glue); this.world = G(1, master); this.bus = { master, sfx: G(1, this.world), ui: G(0.8, master), music: G(0.5, master), own: G(0.8, lim) }; this.musicDuck = G(1, this.bus.music); /* your own blows go around the glue: the crowd cannot flatten them, and they do not make the crowd pump. The rest steps back for them by hand, see make() */
    const cv = c.createConvolver(), sr = c.sampleRate, n = Math.floor(sr * 1.5), ir = c.createBuffer(2, n, sr); let s = 7; const rnd = () => { s = (Math.imul(s, 1103515245) + 12345) | 0; return (s >>> 0) / 2147483648 - 1; };
    for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); let a = 0, b = 0; for (let i = 0; i < n; i++) { const t = i / sr, x = rnd() * Math.min(1, t / 0.014); a += (x - a) * (0.55 * Math.exp(-t * 2.2) + 0.06); b += (a - b) * 0.02; d[i] = (a - b) * Math.exp(-4.6 * t) * 0.5; } for (let k = 0; k < 9; k++) d[Math.floor(sr * (0.011 + 0.0085 * k * (1 + 0.17 * ch) + 0.004 * rnd()))] += 0.5 * (k % 2 ? -1 : 1) * Math.pow(0.8, k); }
    cv.normalize = true; cv.buffer = ir; const hp = c.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 160; cv.connect(hp); hp.connect(this.bus.sfx); this.wet = [0.1, 0.24, 0.5].map(v => G(v, cv));
    const dull = c.createBiquadFilter(); dull.type = 'lowpass'; dull.frequency.value = 2600; dull.Q.value = 0.4; dull.connect(this.bus.sfx); for (let i = 0; i < PANS; i++) for (const [arr, to] of [[this.near, this.bus.sfx], [this.far, dull], [this.mine, this.bus.own]] as [AudioNode[], AudioNode][]) { const v = (i / (PANS - 1)) * 1.6 - 0.8; if (c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = v; p.connect(to); arr.push(p); } else arr.push(to); }
    this.apply();
  }

  // ---------------------------------------------------------------- one-shots
  private resolve(name: string): [string, Entry, number, number] | null {
    const S = this.man?.sounds; if (!S) return null; if (name === 'step') name = 'step.' + (STEP[heard.hero] ?? 'light'); let k = S[name] ? name : UI[name] ?? (S['ui.' + name] ? 'ui.' + name : name.replace(/_/g, '.')), e = S[k], r = 1, g = 1; for (let i = 0; e?.alias && i < 3; i++) { r *= e.rate ?? 1; g *= e.gain ?? 1; k = e.alias; e = S[k]; }
    if (!e) { if (!this.warned.has(name)) { this.warned.add(name); console.warn('[audio] no sound called', name); } return null; } return [k, e, r, g];
  }
  private place(x?: number, y?: number): [number, number, boolean] { if (x === undefined || y === undefined) return [1, 0, false]; const dx = x - this.lx, d = Math.hypot(dx, (y - this.ly) * 0.9), q = Math.max(0, d - 230) / 310; return [1 / (1 + Math.pow(q, 2.4)), clamp(dx / 620, -0.8, 0.8), d > 560]; }

  play(name: string, o: PlayOpts = {}): Handle {
    try {
      const c = this.ctx; if (!c || !this.man) return NOP; if (o.stops) for (const v of this.live) if (v.name === o.stops) this.kill(v, 0.08); const R = this.resolve(name); if (!R) return NOP; const [key, e, ar, ag] = R, F = this.buf.get(e.file); if (!F) return NOP;
      const now = c.currentTime, pr = e.pr ?? 3, [fell, pan, distant] = this.place(o.x, o.y), fall = Math.max(o.least ?? 0, fell); let gain = e.gain * ag * (o.gain ?? 1) * fall; if (fall < 0.05 || gain < 0.0015) return NOP; const when = now + Math.max(0, o.delay ?? 0);
      if (when - (this.last.get(key) ?? -9) < (e.cd ?? 0.05)) { this.dropped++; return NOP; } if (pr <= 3) { this.tokens = Math.min(9, this.tokens + (now - this.tokT) * 20); this.tokT = now; if (this.tokens < 1) { this.dropped++; return NOP; } this.tokens--; }
      this.live = this.live.filter(v => v.end > now); let same = 0, old: Live | null = null; for (const v of this.live) if (v.name === key) { same++; if (!old || v.t0 < old.t0) old = v; } if (same >= (e.max ?? 3)) { if (pr >= 5 && old) this.kill(old, 0.03); else { this.dropped++; return NOP; } }
      if (this.live.length >= MAXV) { const w = this.live.reduce((a, b) => (b.pr < a.pr || (b.pr === a.pr && b.end < a.end) ? b : a)); if (w.pr > pr) { this.dropped++; return NOP; } this.kill(w, 0.02); }
      const heat = Math.max(0, (this.heat.get(key) ?? 0) - (now - (this.last.get(key) ?? 0)) * 2.2); gain *= 1 / (1 + heat * 0.16); this.heat.set(key, Math.min(7, heat + 1)); this.last.set(key, when);
      const nv = 1 + (e.var?.length ?? 0); let i = 0; if (nv > 1) { i = (Math.random() * nv) | 0; if (i === this.pick.get(key)) i = (i + 1) % nv; this.pick.set(key, i); } const [st, du, vg] = i ? e.var![i - 1] : [e.start, e.dur, e.gain], jit = e.jit ?? 0.03, rate = clamp((o.rate ?? 1) * ar * (1 + (Math.random() * 2 - 1) * jit), 0.3, 3); gain *= vg / (e.gain || 1);
      const s = c.createBufferSource(), g = c.createGain(); s.buffer = F.b; s.playbackRate.value = rate; g.gain.value = gain; s.connect(g); const bus = (o.bus && o.bus !== 'sfx' ? o.bus : e.bus ?? 'sfx') as Bus; if (o.x === undefined || bus === 'ui' || (bus === 'own' && Math.abs(pan) < 0.16 /* weight belongs in the middle */)) g.connect(this.bus[bus] ?? this.bus.sfx); else if (bus === 'own') g.connect(this.mine[Math.round((pan + 0.8) / 1.6 * (PANS - 1))]); else g.connect((distant ? this.far : this.near)[Math.round((pan + 0.8) / 1.6 * (PANS - 1))]);
      const rv = (e.rv ?? 0.22) * (distant ? 2.2 : 1); if (rv > 0.08) g.connect(this.wet[rv > 0.34 ? 2 : rv > 0.18 ? 1 : 0]); s.start(when, Math.max(0, st + F.off - 0.002), du + 0.006); const v: Live = { name: key, pr, end: when + du / rate, t0: when, g, src: s }; s.onended = () => { try { g.disconnect(); } catch { /* gone */ } }; this.live.push(v); this.played++; if (o.push) this.make(o.push * Math.min(1, fall), when - now, Math.min(0.32, du / rate)); if (e.duck && gain > 0.12 * e.gain) this.dip(e.duck * Math.min(1, fall * (o.gain ?? 1)), when - now + du / rate * 0.75); return { stop: f => this.kill(v, f ?? 0.05) };
    } catch { return NOP; }
  }
  /** make room: the rest of the battle steps back for the length of one of your blows, at most by half */
  private make(k: number, after: number, len: number) { const c = this.ctx!, t = c.currentTime + after, g = this.world.gain; if (t > this.worldEnd) this.worldTo = 0; if (k < this.worldTo) return; this.worldTo = k; this.worldEnd = t + len; g.cancelScheduledValues(t); g.setTargetAtTime(1 - 0.5 * Math.min(1, k), t, 0.008); g.setTargetAtTime(1, t + len * 0.6, 0.09); }
  private kill(v: Live, fade: number) { try { const t = this.ctx!.currentTime; v.g.gain.cancelScheduledValues(t); v.g.gain.setTargetAtTime(0, t, fade / 3); v.src.stop(t + fade + 0.02); v.end = 0; } catch { /* already gone */ } }

  /** a sustained sound that can move: keep the handle, set() it as often as you like */
  loop(name: string, o: { x?: number; y?: number; gain?: number; rate?: number } = {}): LoopHandle {
    try {
      const c = this.ctx, R = this.man && c ? (this.man.sounds[name] ? this.resolve(name) : null) : null; if (!R || !c) return NOP; const [, e, ar, ag] = R, F = this.buf.get(e.file); if (!F) return NOP; const s = c.createBufferSource(), g = c.createGain(), p = c.createStereoPanner ? c.createStereoPanner() : null; s.buffer = F.b; s.loop = true; s.loopStart = e.start + F.off; s.loopEnd = e.start + F.off + e.dur; g.gain.value = 0; s.connect(g); if (p) { g.connect(p); p.connect(this.bus.sfx); } else g.connect(this.bus.sfx); if ((e.rv ?? 0.2) > 0.1) g.connect(this.wet[0]);
      const set = (q: typeof o) => { const [fall, pan] = this.place(q.x, q.y), t = c.currentTime; g.gain.setTargetAtTime(e.gain * ag * (q.gain ?? 1) * fall, t, 0.09); p?.pan.setTargetAtTime(pan, t, 0.09); if (q.rate !== undefined) s.playbackRate.setTargetAtTime(clamp(q.rate * ar, 0.4, 2.5), t, 0.12); }; s.playbackRate.value = (o.rate ?? 1) * ar; set(o); s.start(0, s.loopStart + Math.random() * e.dur * (e.dur > 1 ? 0.5 : 0)); let done = false;
      return { set: q => { if (!done) set(q); }, stop: (f = 0.2) => { if (done) return; done = true; try { const t = c.currentTime; g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(0, t, f / 3); s.stop(t + f + 0.05); s.onended = () => { g.disconnect(); p?.disconnect(); }; } catch { /* gone */ } } };
    } catch { return NOP; }
  }

  // ---------------------------------------------------------------- mix
  setListener(x: number, y: number) { if (isFinite(x) && isFinite(y)) { this.lx = x; this.ly = y; } this.pump(); }
  private pump() { const c = this.ctx; if (!c || !this.man) return; const t = c.currentTime; if (t - this.sceneT < 0.07) return; this.sceneT = t; try { if (!this.paused) this.scene.tick(this.lx, this.ly); } catch { /* a half-built match */ } }
  volumes(s: { master: number; music: number; sfx: number }) { this.vol = { master: s.master, music: s.music, sfx: s.sfx }; this.apply(); }
  private apply() { const c = this.ctx; if (!c || !this.bus.master) return; const t = c.currentTime, v = this.vol, q = (x: number) => Math.pow(clamp(x, 0, 1), 1.5), P = this.paused, set = (n: string, x: number) => this.bus[n].gain.setTargetAtTime(x, t, 0.05); set('master', q(v.master) * 0.95); set('music', q(v.music) * 1.25 * (P ? 0.4 : 1)); set('sfx', P ? 0 : q(v.sfx) * 0.8); set('ui', q(v.sfx)); set('own', P ? 0 : q(v.sfx) * q(v.master) * 0.95 * OWN); }
  /** the pause menu: the world holds its breath, the music steps back */
  duck(on: boolean) { this.paused = on; this.apply(); }
  private dip(amount: number, hold: number) { const c = this.ctx!, t = c.currentTime; if (t > this.duckEnd) this.duckTo = 0; amount = Math.min(0.85, amount); if (amount < this.duckTo && t + hold < this.duckEnd) return; this.duckTo = Math.max(amount, t < this.duckEnd ? this.duckTo : 0); this.duckEnd = Math.max(this.duckEnd, t + hold); const g = this.musicDuck.gain; g.cancelScheduledValues(t); g.setTargetAtTime(1 - this.duckTo, t, 0.06); g.setTargetAtTime(1, this.duckEnd, 0.45); }

  // ---------------------------------------------------------------- music
  /** Call it as often as you like. Changes of state wait for the next bar line; intensity fades layers in and out. */
  setMusic(state: MusicState | string, intensity = 0.3) {
    const s = state as MusicState, k = clamp(intensity || 0, 0, 1); if (s === 'menu' && this.want?.state !== 'menu') { this.scene.clear(); heard.game = null; heard.hero = ''; this.lx = 800; this.ly = 640; } const same = this.want?.state === s; this.want = { state: s, k }; if (!this.man || !this.ctx) return; if (!same || !this.deck) this.swap(); else if (this.deck.state === s) this.layers(this.deck, k, 0.9);
  }
  private layers(d: Deck, k: number, tc: number) { const t = this.ctx!.currentTime; d.tr.layers.forEach((l, i) => { const lo = l.lo ?? 0, hi = l.hi ?? 0, u = hi > lo ? clamp((k - lo) / (hi - lo), 0, 1) : 1, v = l.gain * Math.sin(u * Math.PI / 2), g = d.lg[i] as GainNode & { _v?: number }; if (Math.abs((g._v ?? -1) - v) < 0.012) return; g._v = v; g.gain.setTargetAtTime(v, Math.max(t, d.t0), tc); }); }
  private async swap() {
    if (this.switching) return; this.switching = true;
    try {
      for (let guard = 0; guard < 6 && this.want && this.deck?.state !== this.want.state; guard++) {
        const st = this.want.state, tr = this.man!.music[st]; if (!tr) break; await Promise.all(tr.layers.map(l => this.file(l.file))); if (this.want.state !== st) continue; const c = this.ctx!, now = c.currentTime, old = this.deck, bar = old ? 240 / old.tr.bpm : 0, unit = old ? (tr.once ? bar / 4 : bar) : 0; let at = now + 0.06; if (old && !old.tr.once) at = old.t0 + Math.ceil((now + 0.09 - old.t0) / unit) * unit; if (old?.state === 'menu' || st === 'menu') at = now + 0.06;
        if (old?.state === 'battle') { const L = old.tr.layers[0]; this.phase = (old.off + at - old.t0) % (L.end - L.start); } const len = tr.layers[0].end - tr.layers[0].start, phrase = (240 / tr.bpm) * 8, off = st === 'battle' ? (Math.round(this.phase / phrase) * phrase) % len : tr.from ?? 0, out = c.createGain(), soft = !old || old.state === 'menu' || st === 'menu'; out.connect(this.musicDuck); out.gain.setValueAtTime(0, at); out.gain.linearRampToValueAtTime(1, at + (soft ? 1.6 : 0.05));
        const d: Deck = { state: st, src: [], lg: [], tr, out, t0: at, off }; for (const l of tr.layers) { const F = this.buf.get(l.file); const g = c.createGain(); g.gain.value = 0; g.connect(out); d.lg.push(g); if (!F) continue; const s = c.createBufferSource(), span = l.end - l.start; s.buffer = F.b; s.loop = !tr.once; s.loopStart = l.start + F.off; s.loopEnd = l.end + F.off; s.connect(g); if (tr.once) s.start(at, l.start + F.off, span); else s.start(at, l.start + F.off + (off % span)); d.src.push(s); }
        if (old) { const f = soft ? 1.8 : tr.once ? 0.35 : 0.7; old.out.gain.cancelScheduledValues(now); old.out.gain.setValueAtTime(old.out.gain.value, now); old.out.gain.setValueAtTime(old.out.gain.value || 1, at); old.out.gain.linearRampToValueAtTime(0, at + f); for (const s of old.src) try { s.stop(at + f + 0.05); } catch { /* over */ } const o = old.out; setTimeout(() => o.disconnect(), (at - now + f + 0.5) * 1000); }
        this.deck = d; this.layers(d, this.want.k, 0.02);
      }
    } catch { /* play on without music */ } this.switching = false; if (this.want && this.deck && this.deck.state === this.want.state) this.layers(this.deck, this.want.k, 0.6);
  }
}
