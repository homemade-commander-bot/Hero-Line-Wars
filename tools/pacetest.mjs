#!/usr/bin/env node
// Does the Auto picture stay sharp when only the frame rate is limited, and give way when the machine really is slow?
// Plays ten minutes on a dozen imaginary computers.   node tools/pacetest.mjs
import { buildSync } from 'esbuild';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
const out = join(mkdtempSync(join(tmpdir(), 'pace-')), 'pace.mjs'); buildSync({ entryPoints: ['src/view/pace.ts'], bundle: true, format: 'esm', outfile: out, logLevel: 'error' }); const { Pace } = await import(pathToFileURL(out).href);
let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
/** hz = display, full = ms the card needs at full resolution (share `fixed` of it does not depend on the pixels), cpu = ms of page work, cap(t) = ms a browser holds every frame back, timer = the browser tells card times, snap = every late frame waits for the next refresh */
function play({ hz = 60, full = 7, fixed = 0.15, cpu = 4, cap = () => 0, timer = true, snap = false, live = () => true, secs = 600 }) {
  const p = new Pace(), per = 1000 / hz; let t = 0, low = 0, end = 0, n = 0, late = 0, gpuAvg = -1, sc = 1; const log = [];
  while (t < secs) {
    const wob = 0.94 + rnd() * 0.12, g = full * (fixed + (1 - fixed) * p.scale ** 2) * wob, need = Math.max(g, cpu * wob, cap(t)); let ms = Math.max(per, need); if (snap) ms = Math.ceil(ms / per - 0.02) * per; if (cap(t)) ms = Math.max(ms, cap(t) * (0.98 + rnd() * 0.04));
    t += ms / 1000; gpuAvg = timer ? (gpuAvg < 0 ? g : gpuAvg + (g - gpuAvg) * 0.35) : -1; const s = p.step(t, ms / 1000, cpu * wob, gpuAvg, live(t)); if (s !== sc) { log.push(`${t.toFixed(0)}s ${s}`); sc = s; gpuAvg = -1; }
    if (s < 0.95) low += ms / 1000; if (t > secs - 120) { end += s; n++; if (ms > 21) late++; }
  }
  return { blur: low, end: end / n, heavy: p.heavy, late: late / n, log };
}
const cap30 = () => 32.5, from = (a, b = 1e9) => t => (t > a && t < b ? 33.3 : 0);
const cases = [
  ['fast card, no limit', { full: 7 }, r => r.blur === 0 && !r.heavy],
  ['fast card, 30 frames allowed', { full: 7, cap: cap30 }, r => r.blur === 0 && !r.heavy],
  ['same, browser gives no card times', { full: 7, cap: cap30, timer: false }, r => r.blur < 2.5 && r.end === 1 && !r.heavy],
  ['battery saver comes and goes, no card times', { full: 9, cap: t => (Math.floor(t / 100) % 2 ? 33.3 : 0), timer: false }, r => r.blur < 6 && r.end > 0.97 && !r.heavy],
  ['saver clocks the card down to 20 ms', { full: 20, cap: cap30 }, r => r.blur < 2.5 && r.end === 1 && !r.heavy],
  ['card needs 28 ms', { full: 28 }, r => r.end < 0.85 && r.end > 0.6 && r.late < 0.05],
  ['card needs 28 ms, no card times', { full: 28, timer: false }, r => r.end < 0.85 && r.end >= 0.55 && r.late < 0.12],
  ['card needs 28 ms, late frames wait', { full: 28, snap: true }, r => r.end < 0.85 && r.end >= 0.55 && r.late < 0.12],
  ['card needs 28 ms, late frames wait, no card times', { full: 28, snap: true, timer: false }, r => r.end < 0.85 && r.end >= 0.55 && r.late < 0.12],
  ['hopeless card', { full: 110 }, r => r.end < 0.6 && r.heavy > 3],
  ['hopeless card, no card times', { full: 110, timer: false }, r => r.end < 0.65 && r.heavy > 3],
  ['slow processor', { full: 6, cpu: 34 }, r => r.blur === 0 && r.heavy > 3],
  ['weak card, then a battery saver, no card times', { full: 26, cap: from(200), timer: false }, r => r.end > 0.9 && r.heavy < 4],
  ['50 Hz display, card needs 28 ms, no card times', { hz: 50, full: 28, timer: false }, r => r.end > 0.55 && r.late < 0.12],
  ['144 Hz display', { hz: 144, full: 7 }, r => r.blur === 0 && !r.heavy],
  ['window in the background', { full: 7, cap: () => 50, live: () => false }, r => r.blur === 0 && !r.heavy],
];
let bad = 0; for (const [name, o, ok] of cases) { const r = play(o), good = ok(r); if (!good) bad++; console.log(`${good ? 'ok  ' : 'BAD '} ${name.padEnd(52)} blurred ${r.blur.toFixed(1).padStart(5)} s, ends at ${(r.end * 100).toFixed(0)}%, late frames ${(r.late * 100).toFixed(0)}%, heavy ${r.heavy}${good && !process.argv.includes('-v') ? '' : '\n       ' + r.log.slice(0, 16).join('  ')}`); }
console.log(bad ? `${bad} FAILED` : 'PASSED'); process.exit(bad ? 1 : 0);
