// No hand on backwards: plays every clip of every champion and measures, at both arms, how far the forearm is wrung (0 = thumb on the side of the shoulder, + = palm turned down, - = palm turned up)
// and how far the wrist is bent. A living arm does about 90 degrees each way and 75 degrees at the wrist; a hand that reaches over the shoulder may show more and look right.   npm run wrists [champion] [-- --all]
import fs from 'fs';
import { decodeModel, decoderReady } from '../src/view/model';
import { Animator } from '../src/view/animator';
import { CLIPS } from '../src/anim/registry.gen';
const only = process.argv.slice(2).filter(a => !a.startsWith('-')), all = process.argv.includes('--all'), WRUNG = 112, BENT = 80;
await decoderReady; let bad = 0;
const HEROES = ['baldric', 'gorvana', 'thrainn', 'joruun', 'tarvek', 'sylri', 'vyrel', 'korrigan', 'maelis', 'morrigan', 'seraphine'], LOOPS = ['idle', 'run', 'victory', 'stun'];
type V = number[]; const sub = (a: V, b: V) => a.map((v, i) => v - b[i]), dot = (a: V, b: V) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], unit = (a: V) => { const l = Math.hypot(...a) || 1; return a.map(v => v / l); }, cross = (a: V, b: V) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], flat = (a: V, n: V) => { const k = dot(a, n); return a.map((v, i) => v - n[i] * k); };
for (const id of only.length ? only : HEROES) {
  const f = fs.readFileSync(`art/out/${id}.hlm`), m = decodeModel(f.buffer.slice(f.byteOffset, f.byteOffset + f.length) as ArrayBuffer), I = m.info, lines: string[] = []; if (!I.thumb) { console.log(id, 'was built before thumbs were noted'); continue; }
  const names = [...new Set(Object.keys(CLIPS[id]))], seen = new Set<unknown>();
  for (const n of names) {
    const c = CLIPS[id][n]; if (seen.has(c)) continue; seen.add(c); const an = new Animator(m, CLIPS[id]), out = new Float32Array(m.bones.length * 12); an.time = 3; const G = an.rig.G, P = (b: string) => { const o = m.bi[b] * 12; return [G[o + 3], G[o + 7], G[o + 11]]; }, turn = (b: string, v: V) => { const o = m.bi[b] * 12; return [0, 4, 8].map(r => G[o + r] * v[0] + G[o + r + 1] * v[1] + G[o + r + 2] * v[2]); };
    if (c.loop) { an.setBase(n); an.update(0.3, out, 0); } else { an.setBase('idle'); an.update(0.4, out, 0); an.play(n, undefined, 0.001); } const worst: Record<string, [number, number, number, number, number]> = { L: [0, 0, 0, 0, 0], R: [0, 0, 0, 0, 0] }; const N = Math.ceil(c.dur * 30);
    for (let i = 0; i <= N; i++) {
      an.update(c.dur / N, out, 0);
      for (const s of ['L', 'R']) {
        const h = 'hand.' + s, th = I.thumb[h], pm = I.palm?.[h]; if (!th || m.bi['armU.' + s] === undefined) continue; const S = P('armU.' + s), E = P('armL.' + s), H = P(h), u = unit(sub(E, S)), d = unit(sub(H, E)); if (dot(u, d) > 0.77) continue; // an arm that is almost straight turns at the shoulder: nothing to see at the elbow
        const zero = unit(flat(u.map(v => -v), d)), t = unit(flat(turn(h, th), d)), side = s === 'L' ? 1 : -1, wr = Math.atan2(dot(cross(zero, t), d), dot(zero, t)) * 57.3 * side, k = worst[s]; if (Math.abs(wr) > Math.abs(k[0])) { k[0] = wr; k[1] = i / N; } if (Math.abs(wr) > WRUNG) k[4]++;
        if (pm && pm.length > 6) { const b = Math.acos(Math.max(-1, Math.min(1, dot(unit(turn(h, pm.slice(4, 7))), d)))) * 57.3; if (b > k[2]) { k[2] = b; k[3] = i / N; } }
      }
    }
    for (const s of ['L', 'R']) { const [w, wt, b, bt, much] = worst[s], loop = LOOPS.includes(n), wrong = Math.abs(w) > WRUNG && (loop || much / (N + 1) > 0.25); if (wrong) bad++; if (all || wrong || (loop && b > BENT)) lines.push(`  ${wrong ? 'LOOK' : '    '} ${n.padEnd(14)} ${s}  wrung ${w.toFixed(0).padStart(4)} at ${wt.toFixed(2)} (${Math.round(much / (N + 1) * 100)}% of the time too far)   wrist ${b.toFixed(0).padStart(3)} at ${bt.toFixed(2)}`); }
  }
  console.log(id + (lines.length ? '' : '  all hands the right way round')); for (const l of lines) console.log(l);
}
console.log(bad ? `${bad} moves worth a look: python3 tools/shot.py <name> --clip <clip> --t <time>` : 'every hand the right way round');
