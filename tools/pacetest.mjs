#!/usr/bin/env node
// Does the Auto picture stay perfect when only the frame rate is limited, and give way step by step when the machine really is slow?
// Plays ten minutes on a dozen and a half imaginary computers.   node tools/pacetest.mjs [-v]
import { buildSync } from 'esbuild';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
const out = join(mkdtempSync(join(tmpdir(), 'pace-')), 'pace.mjs'); buildSync({ entryPoints: ['src/view/pace.ts'], bundle: true, format: 'esm', outfile: out, logLevel: 'error' }); const { Pace } = await import(pathToFileURL(out).href);
let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
/** hz = display, full = ms the card needs for the best picture, fixed = share of it that does not depend on the pixels, aa = share left with 2 and with 0 samples, cpu = ms of page work,
 *  cap(t) = ms a browser holds every frame back, timer = the browser tells card times, snap = every late frame waits for the next refresh */
function play({ hz = 60, full = 7, fixed = 0.15, aa = [0.84, 0.64], cpu = 4, cap = () => 0, timer = true, snap = false, live = () => true, secs = 600, rich = true }) {
  const p = new Pace(); p.reset(rich); const per = 1000 / hz; let t = 0, low = 0, end = 0, n = 0, late = 0, avg = -1; const log = [];
  while (t < secs) {
    const r = p.now, wob = 0.94 + rnd() * 0.12, g = full * (fixed + (1 - fixed) * r.scale ** 2) * (r.samples === 4 ? 1 : r.samples ? aa[0] : rich ? aa[1] : 1) * wob, need = Math.max(g, cpu * wob, cap(t)); let ms = Math.max(per, need); if (snap) ms = Math.ceil(ms / per - 0.02) * per; if (cap(t)) ms = Math.max(ms, cap(t) * (0.98 + rnd() * 0.04));
    t += ms / 1000; avg = timer ? (avg < 0 ? g : avg + (g - avg) * 0.35) : -1; if (p.step(t, ms / 1000, cpu * wob, avg, live(t))) { log.push(`${t.toFixed(0)}s ${p.now.samples}x${p.now.scale}`); avg = -1; }
    if (p.now.scale < 0.95) low += ms / 1000; if (t > secs - 120) { end += p.now.scale; n++; if (ms > 21) late++; }
  }
  return { blur: low, end: end / n, samples: p.now.samples, heavy: p.heavy, late: late / n, log };
}
const cap30 = () => 32.5, from = (a, b = 1e9) => t => (t > a && t < b ? 33.3 : 0);
const cases = [
  ['fast card, no limit', { full: 7 }, r => r.blur === 0 && r.samples === 4 && !r.heavy],
  ['fast card, 30 frames allowed', { full: 7, cap: cap30 }, r => r.blur === 0 && r.samples === 4 && !r.heavy],
  ['same, browser gives no card times', { full: 7, cap: cap30, timer: false }, r => r.blur < 2.5 && r.end === 1 && r.samples === 4 && !r.heavy],
  ['battery saver comes and goes, no card times', { full: 9, cap: t => (Math.floor(t / 100) % 2 ? 33.3 : 0), timer: false }, r => r.blur < 6 && r.end > 0.97 && !r.heavy],
  ['saver clocks the card down to 20 ms', { full: 20, cap: cap30 }, r => r.blur < 2.5 && r.end === 1 && !r.heavy],
  ['card needs 22 ms: only samples go', { full: 22 }, r => r.blur === 0 && r.samples < 4 && r.late < 0.05],
  ['card needs 32 ms: samples, then a little sharpness', { full: 32 }, r => r.end >= 0.8 && r.samples === 0 && r.late < 0.05],
  ['card needs 32 ms, no card times (49 frames at full sharpness are fine)', { full: 32, timer: false }, r => r.end >= 0.7 && r.late < 0.35],
  ['card needs 32 ms, late frames wait', { full: 32, snap: true }, r => r.end >= 0.7 && r.late < 0.12],
  ['card needs 32 ms, late frames wait, no card times', { full: 32, snap: true, timer: false }, r => r.end >= 0.7 && r.late < 0.12],
  ['a card where samples are nearly free', { full: 30, aa: [0.97, 0.94] }, r => r.end >= 0.55 && r.late < 0.05],
  ['a card where samples cost dearly', { full: 40, aa: [0.6, 0.35] }, r => r.end >= 0.8 && r.late < 0.05],
  ['hopeless card', { full: 130 }, r => r.end < 0.6 && r.heavy > 3],
  ['hopeless card, no card times', { full: 130, timer: false }, r => r.end < 0.65 && r.heavy > 3],
  ['slow processor', { full: 6, cpu: 34 }, r => r.blur === 0 && r.samples === 4 && r.heavy > 3],
  ['weak card, then a battery saver, no card times', { full: 26, cap: from(200), timer: false }, r => r.end > 0.9 && r.heavy < 4],
  ['50 Hz display, card needs 32 ms, no card times', { hz: 50, full: 32, timer: false }, r => r.end >= 0.7 && r.late < 0.35],
  ['144 Hz display', { hz: 144, full: 7 }, r => r.blur === 0 && r.samples === 4 && !r.heavy],
  ['low detail level on a phone', { full: 24, rich: false }, r => r.end >= 0.6 && r.samples === 0 && r.late < 0.05],
  ['window in the background', { full: 7, cap: () => 50, live: () => false }, r => r.blur === 0 && !r.heavy],
];
let bad = 0; for (const [name, o, ok] of cases) { const r = play(o), good = ok(r); if (!good) bad++; console.log(`${good ? 'ok  ' : 'BAD '} ${name.padEnd(72)} blurred ${r.blur.toFixed(1).padStart(5)} s, ends at ${(r.end * 100).toFixed(0)}% with ${r.samples} samples, late frames ${(r.late * 100).toFixed(0)}%, heavy ${r.heavy}${good && !process.argv.includes('-v') ? '' : '\n       ' + r.log.slice(0, 16).join('  ')}`); }
console.log(bad ? `${bad} FAILED` : 'PASSED'); process.exit(bad ? 1 : 0);
