#!/usr/bin/env node
// Does the Auto picture stay perfect when only the frame rate is limited, and give way step by step when the machine really is slow?
// Plays ten minutes on a dozen and a half imaginary computers.   node tools/pacetest.mjs [-v]
import { buildSync } from 'esbuild';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
const out = join(mkdtempSync(join(tmpdir(), 'pace-')), 'pace.mjs'); buildSync({ entryPoints: ['src/view/pace.ts'], bundle: true, format: 'esm', outfile: out, logLevel: 'error' }); const { Pace, Beat } = await import(pathToFileURL(out).href);
let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
/** hz = display, full = ms the card needs for the best picture, fixed = share of it that does not depend on the pixels, aa = share left with 2 and with 0 samples, cpu = ms of page work,
 *  cap(t) = ms a browser holds every frame back, timer = the browser tells card times, snap = every late frame waits for the next refresh,
 *  bump = [n, ms]: every n-th picture takes the card so much longer (the shadows of walls and rocks are drawn anew) */
function play({ hz = 60, full = 7, fixed = 0.15, aa = [0.84, 0.64], cpu = 4, cap = () => 0, timer = true, snap = false, live = () => true, secs = 600, rich = true, soft = false, goal = 1000 / 60, bump = [1, 0] }) {
  const p = new Pace(); p.reset(soft ? 'soft' : rich ? 'rich' : 'plain'); const per = Math.max(1000 / hz, goal); let t = 0, low = 0, end = 0, n = 0, late = 0, avg = -1, k = 0; const log = [];
  while (t < secs) {
    const r = p.now, wob = 0.94 + rnd() * 0.12, g = full * (fixed + (1 - fixed) * r.scale ** 2) * (r.samples === 4 ? 1 : r.samples ? aa[0] : rich && !soft ? aa[1] : 1) * wob + (k++ % bump[0] ? 0 : bump[1]), need = Math.max(g, cpu * wob, cap(t)); let ms = Math.max(per, need); if (snap) ms = Math.ceil(ms / per - 0.02) * per; if (cap(t)) ms = Math.max(ms, cap(t) * (0.98 + rnd() * 0.04));
    t += ms / 1000; avg = timer ? (avg < 0 ? g : avg + (g - avg) * 0.35) : -1; if (p.step(t, ms / 1000, cpu * wob, avg, live(t), goal)) { log.push(`${t.toFixed(0)}s ${p.now.samples}x${p.now.scale}`); avg = -1; }
    if (p.now.scale < 0.95) low += ms / 1000; if (t > secs - 120) { end += p.now.scale; n++; if (ms > goal * 1.26) late++; }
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
  ['every fourth picture a little too dear', { full: 14.6, bump: [4, 2.4], snap: true }, r => r.blur === 0 && r.samples < 4 && r.late < 0.02 && !r.heavy],
  ['the same card without that', { full: 14.2, snap: true }, r => r.blur === 0 && r.samples === 4 && r.late < 0.02 && !r.heavy],
  ['no graphics card, big processor: full sharpness at 30', { soft: true, goal: 1000 / 30, full: 20, timer: false }, r => r.blur === 0 && !r.heavy && r.late === 0],
  ['no graphics card, middling processor', { soft: true, goal: 1000 / 30, full: 60, timer: false }, r => r.end > 0.55 && r.end < 0.8 && r.late < 0.05],
  ['no graphics card, two old cores', { soft: true, goal: 1000 / 30, full: 111, fixed: 0.18, timer: false }, r => r.end < 0.5 && r.late < 0.2],
  ['30 pictures a second wanted, card needs 26 ms', { goal: 1000 / 30, full: 26 }, r => r.blur === 0 && r.samples === 4 && !r.heavy],
  ['120 wanted on 240 Hz, card needs 7 ms', { hz: 240, goal: 1000 / 120, full: 7 }, r => r.blur === 0 && r.samples === 4 && !r.heavy],
  ['window in the background', { full: 7, cap: () => 50, live: () => false }, r => r.blur === 0 && !r.heavy],
];
let bad = 0; for (const [name, o, ok] of cases) { const r = play(o), good = ok(r); if (!good) bad++; console.log(`${good ? 'ok  ' : 'BAD '} ${name.padEnd(72)} blurred ${r.blur.toFixed(1).padStart(5)} s, ends at ${(r.end * 100).toFixed(0)}% with ${r.samples} samples, late frames ${(r.late * 100).toFixed(0)}%, heavy ${r.heavy}${good && !process.argv.includes('-v') ? '' : '\n       ' + r.log.slice(0, 16).join('  ')}`); }
/** one screen, one wish: pictures a second that come out, and how uneven they are (longest gap over the mean one). Refresh times wobble by a third of a millisecond, now and then one is lost */
function beatOn(hz, want, secs = 20) { seed = 7; const b = new Beat(), per = 1000 / hz; let t = 0, last = -1, n = 0, worst = 0, from = 0; const gaps = []; for (let i = 0; t < secs * 1000; i++) { t = i * per + (rnd() - 0.5) * 0.66; if (rnd() < 0.002) continue; if (b.due(t, want) && t > 3000) { if (last >= 0) gaps.push(t - last); else from = t; last = t; n++; } } gaps.sort((x, y) => x - y); worst = gaps[Math.floor(gaps.length * 0.98)] / (gaps.reduce((x, y) => x + y, 0) / gaps.length); return { fps: ((n - 1) * 1000) / (last - from), worst }; }
for (const [hz, want, lo, hi] of [[50, 60, 49, 51], [60, 60, 59, 61], [75, 60, 74, 76], [90, 60, 89, 91], [100, 60, 49, 51], [120, 60, 59, 61], [144, 60, 71, 73], [165, 60, 54, 56], [180, 60, 59, 61], [240, 60, 59, 61], [360, 60, 59, 61], [60, 30, 29, 31], [144, 30, 28, 37], [240, 30, 29, 31], [144, 120, 143, 145], [240, 120, 119, 121], [60, 120, 59, 61], [144, 1e9, 143, 145], [240, 12, 11.4, 12.7]]) { const r = beatOn(hz, want), good = r.fps >= lo && r.fps <= hi && r.worst < 1.15; if (!good) bad++; console.log(`${good ? 'ok  ' : 'BAD '} ${hz} Hz screen, ${want > 1e6 ? 'no limit' : want + ' wanted'}: ${r.fps.toFixed(1)} pictures a second, longest gap ${((r.worst - 1) * 100).toFixed(0)}% over the mean`); }
console.log(bad ? `${bad} FAILED` : 'PASSED'); process.exit(bad ? 1 : 0);
