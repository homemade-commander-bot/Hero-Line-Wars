// The Auto picture. It gives up quality only when drawing is what holds the game back, never because a browser,
// a battery saver or a hidden tab limits the frame rate. What the eye misses least goes first. Checked by tools/pacetest.mjs.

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
const AIM = 14.5, work = (scale: number, m: number): number => (0.13 + 0.87 * scale * scale) * m; // AIM = ms of card work that fits a 60 Hz frame with room to spare
const rung = (samples: number, scale: number): Rung => ({ samples, scale, cost: work(scale, samples === 4 ? 1 : samples ? 0.84 : 0.64) });
/** measured against the full picture, four samples to none costs less likeness than a tenth of the resolution, so the samples go first */
const RICH = [rung(4, 1), rung(2, 1), ...[1, 0.9, 0.8, 0.7, 0.6, 0.55].map(s => rung(0, s))], PLAIN = [1, 0.9, 0.8, 0.7, 0.6, 0.55].map(s => rung(0, s));

export class Pace {
  heavy = 0;        // how often even the lowest rung was too slow: the next match starts with less detail
  ms = 0; work = 0; // the last measurement: ms from frame to frame, ms this page was busy
  private at = 0; private ladder = RICH; private sum = 0; private n = 0; private busy = 0; private span = 2.5; private skip = 1; private calm = 0; private best = 1e9;
  private trial: { from: number; to: number; ms: number } | null = null; private cap = 0; private bound = false; private asked = -1e9; private rest = 60; private pause = 60; private up = -1e9;
  get now(): Rung { return this.ladder[this.at]; }
  get rich() { return this.ladder === RICH; }
  /** start from the top. rich = this detail level can afford several samples a pixel at all */
  reset(rich = true) { this.ladder = rich ? RICH : PLAIN; this.at = 0; this.sum = this.n = this.busy = 0; this.skip = 1; this.trial = null; this.cap = 0; this.bound = false; this.calm = 0; this.asked = this.up = -1e9; this.rest = this.pause = 60; this.heavy = 0; }
  private set(i: number) { this.at = Math.min(this.ladder.length - 1, Math.max(0, i)); this.skip = 0.3; }
  private ask(to: number, ms: number, t: number) { this.trial = { from: this.at, to, ms }; this.asked = t; this.set(to); this.span = 1.2; }
  /** t = clock in s, gap = s since the last frame, work = ms this page worked on it, gpu = ms the card worked on one (-1 = unknown), live = somebody is playing. True = the rung changed */
  step(t: number, gap: number, work: number, gpu: number, live: boolean): boolean { const was = this.at; this.judge(t, gap, work, gpu, live); return this.at !== was; }
  private judge(t: number, gap: number, busy: number, gpu: number, live: boolean) {
    const L = this.ladder, end = L.length - 1;
    if (!live || gap > 4) { this.sum = this.n = this.busy = 0; this.skip = 1; if (this.trial) { this.set(this.trial.from); this.trial = null; } return; }
    if (this.skip > 0) { this.skip -= gap; return; }
    this.sum += gap; this.n++; this.busy += busy; if (this.sum < this.span || this.n < 4) return;
    const ms = (this.ms = (this.sum / this.n) * 1000), cpu = (this.work = this.busy / this.n); this.sum = this.n = this.busy = 0; this.span = 2.5; this.best = Math.min(this.best, ms);
    const T = this.trial;
    if (T) { // two rungs compared: does the picture matter at all?
      this.trial = null; const down = T.to > T.from, hi = down ? T.ms : ms, lo = down ? ms : T.ms; // hi = with the richer picture
      if (hi > lo * 1.12) { this.bound = true; this.cap = 0; this.set(Math.max(T.from, T.to)); this.calm = t; if (!down) { this.pause *= 3; this.calm = t + 60; if (lo > 28) this.heavy++; } }
      else { this.bound = false; this.cap = Math.max(ms, T.ms); this.set(0); }
      return;
    }
    const guess = (i: number) => (gpu * L[i].cost) / L[this.at].cost, climb = () => { if (this.at > 0 && t > this.calm && (gpu < 0 || guess(this.at - 1) < AIM)) { this.set(this.at - 1); this.up = t; this.calm = t + (this.bound ? 2 : 8); } };
    if (ms < Math.max(17.4, Math.min(21, this.best * 1.05))) { this.cap = 0; climb(); return; }
    if (ms <= 21) return;
    // fewer than 48 frames a second. What is the brake?
    const hurt = () => { if (ms > 28) this.heavy++; };
    const lower = () => {
      if (this.at < end) { if (t - this.up < 12) this.rest = Math.min(600, this.rest * 2); let i = this.at + 1; while (gpu > 0 && i < end && guess(i) > AIM) i++; this.set(i); this.calm = t + this.rest; }
      else if (gpu < 0 && t - this.asked > this.pause) this.ask(0, ms, t); else hurt();
    };
    if (cpu > ms * 0.7) { hurt(); return; }                                                 // the rules, not the picture
    if (gpu >= 0) { if (gpu > ms * 0.8) { lower(); return; } if (gpu < ms * 0.5) { climb(); return; } } // the card is the brake, or it is idle half the time
    if (this.bound) { lower(); return; }
    if (this.cap && ms < this.cap * 1.25) { if (ms > 36) this.heavy++; return; } // a limit met before
    if (this.at < end) this.ask(end, ms, t); else hurt();
  }
}
