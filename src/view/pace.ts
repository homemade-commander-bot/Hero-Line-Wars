// The Auto picture. It gives up sharpness only when drawing is what holds the game back, never because a browser,
// a battery saver or a hidden tab limits the frame rate. Checked by tools/pacetest.mjs.

/** how long the graphics card works on a frame, asked now and then. Chrome and Edge answer; where nobody does, ms stays -1 */
export class GpuTimer {
  ms = -1; private ext: { TIME_ELAPSED_EXT: number; GPU_DISJOINT_EXT: number } | null; private q: WebGLQuery | null = null; private open = false; private last = -1;
  constructor(private gl: WebGL2RenderingContext) { try { this.ext = gl.getExtension('EXT_disjoint_timer_query_webgl2'); } catch { this.ext = null; } }
  begin(t: number) { if (!this.ext || this.q || t - this.last < 0.4) return; const q = this.gl.createQuery(); if (!q) return; this.last = t; this.q = q; this.open = true; this.gl.beginQuery(this.ext.TIME_ELAPSED_EXT, q); }
  end() { if (!this.open) return; this.open = false; this.gl.endQuery(this.ext!.TIME_ELAPSED_EXT); }
  read() { const { gl, q } = this; if (!q || this.open || !gl.getQueryParameter(q, gl.QUERY_RESULT_AVAILABLE)) return; const bad = gl.getParameter(this.ext!.GPU_DISJOINT_EXT), v = Number(gl.getQueryParameter(q, gl.QUERY_RESULT)) / 1e6; gl.deleteQuery(q); this.q = null; if (!bad && v > 0 && v < 1000) this.ms = this.ms < 0 ? v : this.ms + (v - this.ms) * 0.35; }
  forget() { this.ms = -1; }
}

const LOW = 0.55, STEP = 0.1, AIM = 14; // AIM = ms of card work that fits a 60 Hz frame with room to spare
const share = (s: number) => 0.15 + 0.85 * s * s; // about a seventh of the work does not care how many pixels there are

export class Pace {
  scale = 1;        // share of the full resolution, 0.55 to 1
  heavy = 0;        // how often even the lowest resolution was too slow: the next match starts with less detail
  ms = 0; work = 0; // the last measurement: ms from frame to frame, ms this page was busy
  private sum = 0; private n = 0; private busy = 0; private span = 2.5; private skip = 1; private calm = 0; private best = 1e9;
  private trial: { from: number; to: number; ms: number } | null = null; private cap = 0; private bound = false; private asked = -1e9; private rest = 60; private pause = 60; private up = -1e9;
  reset() { this.scale = 1; this.sum = this.n = this.busy = 0; this.skip = 1; this.trial = null; this.cap = 0; this.bound = false; this.calm = 0; this.asked = this.up = -1e9; this.rest = this.pause = 60; this.heavy = 0; }
  private set(s: number) { this.scale = Math.round(Math.min(1, Math.max(LOW, s)) * 100) / 100; this.skip = 0.3; }
  private ask(to: number, ms: number, t: number) { this.trial = { from: this.scale, to, ms }; this.asked = t; this.set(to); this.span = 1.2; }
  /** t = clock in s, gap = s since the last frame, work = ms this page worked on it, gpu = ms the card worked on one (-1 = unknown), live = somebody is playing */
  step(t: number, gap: number, work: number, gpu: number, live: boolean): number {
    if (!live || gap > 4) { this.sum = this.n = this.busy = 0; this.skip = 1; if (this.trial) { this.set(this.trial.from); this.trial = null; } return this.scale; }
    if (this.skip > 0) { this.skip -= gap; return this.scale; }
    this.sum += gap; this.n++; this.busy += work; if (this.sum < this.span || this.n < 4) return this.scale;
    const ms = (this.ms = (this.sum / this.n) * 1000), cpu = (this.work = this.busy / this.n); this.sum = this.n = this.busy = 0; this.span = 2.5; this.best = Math.min(this.best, ms);
    const T = this.trial;
    if (T) { // two resolutions compared: does the number of pixels matter at all?
      this.trial = null; const hi = T.to > T.from ? ms : T.ms, lo = T.to > T.from ? T.ms : ms;
      if (hi > lo * 1.12) { this.bound = true; this.cap = 0; this.set(Math.min(T.from, T.to)); this.calm = t; if (T.to > T.from) { this.pause *= 3; this.calm = t + 60; if (lo > 28) this.heavy++; } }
      else { this.bound = false; this.cap = Math.max(ms, T.ms); this.set(1); }
      return this.scale;
    }
    const fast = ms < Math.max(17.4, Math.min(21, this.best * 1.05)), climb = () => { if (this.scale < 1 && t > this.calm && (gpu < 0 || gpu * share(this.scale + STEP) / share(this.scale) < AIM)) { this.set(this.scale + STEP); this.up = t; this.calm = t + (this.bound ? 2 : 8); } };
    if (fast) { this.cap = 0; climb(); return this.scale; }
    if (ms <= 21) return this.scale;
    // fewer than 48 frames a second. What is the brake?
    const hurt = () => { if (ms > 28) this.heavy++; }, lower = () => { if (this.scale > LOW) { if (t - this.up < 12) this.rest = Math.min(600, this.rest * 2); this.set(Math.min(this.scale - STEP, gpu > 0 ? Math.sqrt(Math.max(0, (share(this.scale) * AIM) / gpu - 0.15) / 0.85) : 1)); this.calm = t + this.rest; } else if (gpu < 0 && t - this.asked > this.pause) this.ask(1, ms, t); else hurt(); };
    if (cpu > ms * 0.7) { hurt(); return this.scale; }                                      // the rules, not the picture
    if (gpu >= 0) { if (gpu > ms * 0.8) { lower(); return this.scale; } if (gpu < ms * 0.5) { climb(); return this.scale; } } // the card is the brake, or it is idle half the time
    if (this.bound) { lower(); return this.scale; }
    if (this.cap && ms < this.cap * 1.25) { if (ms > 36) this.heavy++; return this.scale; } // a limit met before
    if (this.scale > LOW) this.ask(LOW, ms, t); else hurt();
    return this.scale;
  }
}
