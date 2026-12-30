// Every pose a champion can strike, as skin matrices: for art/kit/see.py, which throws away what nobody ever sees and keeps what an animation brings to light.
// node (bundled by art/build.py): poses.mjs name [name ...]   art/out/<name>.raw -> art/out/<name>.pose
import fs from 'fs';
import type { ModelData } from '../src/view/model';
import { Animator } from '../src/view/animator';
import { CLIPS } from '../src/anim/registry.gen';
const dir = process.env.ART_OUT ?? 'art/out';
for (const id of process.argv.slice(2)) {
  const f = fs.readFileSync(`${dir}/${id}.raw`), h = JSON.parse(f.subarray(4, 4 + f.readUInt32LE(0)).toString()), bones = h.bones.map((b: [string, number, number, number, number]) => ({ name: b[0], parent: b[1], pos: [b[2], b[3], b[4]] })), m = { ...h, bones, bi: Object.fromEntries(bones.map((b: { name: string }, i: number) => [b.name, i])) } as ModelData, out: Buffer[] = [], C = CLIPS[id] ?? {}, seen = new Set<unknown>();
  const take = (a: Float32Array) => out.push(Buffer.from(new Float32Array(a).buffer)), mat = new Float32Array(bones.length * 12);
  const run = (clip: string, base: string | null) => { const an = new Animator(m, C), c = C[clip], n = Math.max(4, Math.min(16, Math.round(c.dur / 0.13))), N = Math.max(n, Math.ceil(c.dur * 40)); an.time = 3; an.setBase(base ?? clip); an.update(0.5, mat, 0); if (base) an.play(clip, undefined, 0.001); for (let i = 0, k = 0; i <= N; i++) { an.update(c.dur / N, mat, 0); if (i >= k * N / n) { take(mat); k++; } } };
  for (const n of Object.keys(C)) { if (seen.has(C[n])) continue; seen.add(C[n]); if (C[n].loop) run(n, null); else { run(n, 'idle'); if (/^attack/.test(n)) run(n, 'run'); } }
  fs.writeFileSync(`${dir}/${id}.pose`, Buffer.concat(out)); console.log(`${id}: ${out.length} poses`);
}
