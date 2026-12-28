// The Auto picture. It gives up quality only when drawing is what holds the game back, never because a browser,
// a battery saver or a hidden tab limits the frame rate. What the eye misses least goes first. Checked by tools/pacetest.mjs.

/** Which of the screen's refreshes get a picture. A 144 or 240 Hz screen asks for two to four times the pictures a game like this needs, and each one costs
 *  processor and card the same. So only every n-th refresh is drawn, in even steps: 60 on 60, 120, 180 and 240 Hz, 72 on 144, 55 on 165 */
export class Beat {
  /** ms between two refreshes of this screen */ tick = 1000 / 60; private gaps: number[] = []; private last = -1e9; private drawn = -1e9;
  /** the mean of the gaps that are one refresh long; small wobbles never change the rhythm */
  private measure() { const L = this.gaps.sort((a, b) => a - b), q = L[10]; let s = 0, n = 0; for (const g of L) if (g > q * 0.65 && g < q * 1.35) { s += g; n++; } if (n && Math.abs(s / n / this.tick - 1) > 0.02) this.tick = s / n; L.length = 0; }
  /** every n-th refresh comes closest to the wanted pictures a second, and never far below them */
  every(want: number): number { const r = 1000 / this.tick / want; if (!(r > 1)) return 1; const n = Math.floor(r); return r / n <= 1.05 * (n + 1) / r || r / (n + 1) < 0.83 ? n : n + 1; }
  /** ms from picture to picture at that rate */
  span(want: number): number { return this.every(want) * this.tick; }
  /** call it on every refresh with the time the browser gave; true = draw this one */
  due(now: number, want: number): boolean {
    const g = now - this.last; this.last = now; if (g > 2 && g < 70) { this.gaps.push(g); if (this.gaps.length >= 40) { this.measure(); } } // the quick ones tell: a long gap is only a busy page
    const n = this.every(want); if (n > 1 && now - this.drawn < (n - 0.5) * this.tick) return false; this.drawn = now; return true;
  }
}

/** how long the graphics card works on a frame, asked now and then. Chrome and Edge answer; where nobody does, ms stays -1 */
export class GpuTimer {
  ms = -1; private ext: { TIME_ELAPSED_EXT: number; GPU_DISJOINT_EXT: number } | null; private q: WebGLQuery | null = null; private open = false; private last = -1;
  constructor(private gl: WebGL2RenderingContext) { try { this.ext = gl.getExtension('EXT_disjoint_timer_query_webgl2'); } catch { this.ext = null; } }
  begin(t: number) { if (!this.ext || this.q || t - this.last < 0.4) return; const q = this.gl.createQuery(); if (!q) return; this.last = t; this.q = q; this.open = true; this.gl.beginQuery(this.ext.TIME_ELAPSED_EXT, q); }
  end() { if (!this.open) return; this.open = false; this.gl.endQuery(this.ext!.TIME_ELAPSED_EXT); }
  read() { const { gl, q } = this; if (!q || this.open || !gl.getQueryParameter(q, gl.QUERY_RESULT_AVAILABLE)) return; const bad = gl.getParameter(this.ext!.GPU_DISJOINT_EXT), v = Number(gl.getQueryParameter(q, gl.QUERY_RESULT)) / 1e6; gl.deleteQuery(q); this.q = null; if (!bad && v > 0 && v < 1000) this.ms = this.ms < 0 ? v : this.ms + (v - this.ms) * 0.35; }
  forget() { this.ms = -1; }
}

/** one step of the ladder: samples a pixel, share of the full resolution, and the work that is left (measured on an Intel laptop) */
export interface Rung { samples: number; scale: number; cost: number }
/** which ladder: a picture that can afford several samples a pixel, one that cannot, or one the processor has to draw all by itself */
export type Kind = 'rich' | 'plain' | 'soft';
const AIM = 0.87, SOFT_AIM = 0.62, work = (scale: number, m: number): number => (0.13 + 0.87 * scale * scale) * m; // AIM = the share of a frame the card may be busy: 14.5 of 16.7 ms. A processor that draws has the game, the page and the rest of the PC to look after as well
const rung = (samples: number, scale: number): Rung => ({ samples, scale, cost: work(scale, samples === 4 ? 1 : samples ? 0.84 : 0.64) });
/** measured against the full picture, four samples to none costs less likeness than a tenth of the resolution, so the samples go first */
const LADDER: Record<Kind, Rung[]> = { rich: [rung(4, 1), rung(2, 1), ...[1, 0.9, 0.8, 0.7, 0.6, 0.55].map(s => rung(0, s))], plain: [1, 0.9, 0.8, 0.7, 0.6, 0.55].map(s => rung(0, s)), soft: [1, 0.85, 0.72, 0.6, 0.5, 0.42, 0.36].map(s => rung(0, s)) };

export class Pace {
  heavy = 0;        // how often in a row even the lowest rung was too slow: time for a simpler kind of picture
  ms = 0; work = 0; // the last measurement: ms from frame to frame, ms this page was busy
  private at = 0; private ladder = LADDER.rich; private sum = 0; private n = 0; private busy = 0; private span = 2.5; private skip = 1; private calm = 0; private best = 1e9; private goal = 1000 / 60;
  private trial: { from: number; to: number; ms: number } | null = null; private cap = 0; private bound = false; private asked = -1e9; private rest = 60; private pause = 60; private up = -1e9; private top = 0; // top = the best rung allowed: a processor that draws never climbs above what was measured at the start, or it would work itself to its limit
  get now(): Rung { return this.ladder[this.at]; }
  get kind(): Kind { return (Object.keys(LADDER) as Kind[]).find(k => LADDER[k] === this.ladder)!; }
  /** ms of card work that fit a picture */
  get room() { return this.goal * (this.ladder === LADDER.soft ? SOFT_AIM : AIM); }
  /** start from the top */
  reset(kind: Kind = 'rich') { this.ladder = LADDER[kind]; this.at = 0; this.sum = this.n = this.busy = 0; this.skip = 1; this.trial = null; this.cap = 0; this.bound = false; this.calm = 0; this.asked = this.up = -1e9; this.best = 1e9; this.rest = this.pause = 60; this.heavy = 0; this.top = 0; }
  /** a picture on this rung took so many ms, drawing and all: start on the first rung that fits. Returns what the chosen one should take */
  start(ms: number, goal: number): number { this.goal = Math.max(1000 / 60, goal); const c = this.now.cost, guess = (i: number) => (ms * this.ladder[i].cost) / c; let i = 0; while (i < this.ladder.length - 1 && guess(i) > this.room) i++; const t = guess(i); this.at = i; if (this.ladder === LADDER.soft) this.top = i; return t; }
  /** the lowest rung that still looks good: whoever needs less than that is better served by a simpler kind of picture in full sharpness */
  get poor() { return this.now.scale < 0.75; }
  private set(i: number) { this.at = Math.min(this.ladder.length - 1, Math.max(0, i)); this.skip = 0.3; }
  private ask(to: number, ms: number, t: number) { this.trial = { from: this.at, to, ms }; this.asked = t; this.set(to); this.span = 1.2; }
  /** t = clock in s, gap = s since the last frame, work = ms this page worked on it, gpu = ms the card worked on one (-1 = unknown), live = somebody is playing, goal = ms from picture to picture that are wanted. True = the rung changed */
  step(t: number, gap: number, work: number, gpu: number, live: boolean, goal = 1000 / 60): boolean { const was = this.at; this.goal = Math.max(1000 / 60, goal); this.judge(t, gap, work, gpu, live); return this.at !== was; }
  private judge(t: number, gap: number, busy: number, gpu: number, live: boolean) {
    const L = this.ladder, end = L.length - 1, G = this.goal, OK = G * 1.26, room = this.room;
    if (!live || gap > 4) { this.sum = this.n = this.busy = 0; this.skip = 1; if (this.trial) { this.set(this.trial.from); this.trial = null; } return; }
    if (this.skip > 0) { this.skip -= gap; return; }
    this.sum += gap; this.n++; this.busy += busy; if (this.sum < this.span || this.n < 4) return;
    const ms = (this.ms = (this.sum / this.n) * 1000), cpu = (this.work = this.busy / this.n); this.sum = this.n = this.busy = 0; this.span = 2.5; this.best = Math.min(this.best, ms);
    const T = this.trial;
    if (T) { // two rungs compared: does the picture matter at all?
      this.trial = null; const down = T.to > T.from, hi = down ? T.ms : ms, lo = down ? ms : T.ms; // hi = with the richer picture
      if (hi > lo * 1.12) { this.bound = true; this.cap = 0; this.set(Math.max(T.from, T.to)); this.calm = t; if (!down) { this.pause *= 3; this.calm = t + 60; if (lo > G * 1.68) this.heavy++; } }
      else { this.bound = false; this.cap = Math.max(ms, T.ms); this.set(0); }
      return;
    }
    const guess = (i: number) => (gpu * L[i].cost) / L[this.at].cost, climb = () => { if (this.at > this.top && t > this.calm && (gpu < 0 || guess(this.at - 1) < room)) { this.set(this.at - 1); this.up = t; this.calm = t + (this.bound ? 2 : 8); } };
    if (ms < Math.max(G * 1.045, Math.min(OK, this.best * 1.05))) { this.cap = 0; this.heavy = 0; climb(); return; }
    if (ms <= OK) { this.heavy = 0; if (gpu > room && ms > G * 1.08 && this.at < end) { this.set(this.at + 1); this.calm = t + this.rest; } return; } // the card is just over its share and now and then a picture is late: one step, or it stays that way for ever
    // clearly fewer pictures than wanted. What is the brake?
    const hurt = () => { if (ms > G * 1.68) this.heavy++; };
    const lower = () => {
      if (this.at < end) { if (t - this.up < 12) this.rest = Math.min(600, this.rest * 2); let i = this.at + 1; while (gpu > 0 && i < end && guess(i) > room) i++; this.set(i); this.calm = t + this.rest; }
      else if (gpu < 0 && t - this.asked > this.pause) this.ask(0, ms, t); else hurt();
    };
    if (L === LADDER.soft) { if (this.at < end) { if (t - this.up < 12) this.rest = Math.min(600, this.rest * 2); let i = this.at + 1; while (i < end && L[i].cost * ms > L[this.at].cost * G) i++; this.set(i); this.calm = t + this.rest; } else hurt(); return; } // no card at all: whatever is slow, fewer pixels help, and at once as many as it takes
    if (cpu > ms * 0.7) { hurt(); return; }                                                 // the rules, not the picture
    if (gpu >= 0) { if (gpu > ms * 0.8) { lower(); return; } if (gpu < ms * 0.5) { climb(); return; } } // the card is the brake, or it is idle half the time
    if (this.bound) { lower(); return; }
    if (this.cap && ms < this.cap * 1.25) { if (ms > G * 2.16) this.heavy++; return; } // a limit met before
    if (this.at < end) this.ask(end, ms, t); else hurt();
  }
}
