// Compress sculpted .raw models into .hlm (meshopt). Usage: node tools/pack.mjs [names...]   (default: all)
import fs from 'fs'; import path from 'path';
import { MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer';
// monsters people meet up close on a card: triangles of the version for battle (the next ones are 46% and 15% of it)
const CLOSE = { goblin: 2900, skeleton: 2900, wolf: 2800, imp: 2550, ogre: 5250, priest: 4200, banner: 4700, revenant: 5000, harpy: 4500, golem: 6500, necro: 7200, siege: 6800, wyvern: 7300, avatar: 7900 };
const FINE = +(process.env.FINE ?? 0.012); // how far a champion's surface (and its painting) may move while the sculpt is made light
await MeshoptEncoder.ready; await MeshoptSimplifier.ready; MeshoptSimplifier.useExperimentalFeatures = true;
const root = path.resolve(import.meta.dirname, '..'), dir = process.env.ART_OUT ?? path.join(root, 'art/out');
const names = process.argv.slice(2).length ? process.argv.slice(2) : fs.readdirSync(dir).filter(f => f.endsWith('.raw')).map(f => f.slice(0, -4));
for (const n of names) {
  const cutf = path.join(dir, n + '.cut'), b = fs.readFileSync(fs.existsSync(cutf) ? cutf : path.join(dir, n + '.raw')); // champions: what can be seen of them (art/kit/see.py)
  const jl = b.readUInt32LE(0), hd = JSON.parse(b.subarray(4, 4 + jl).toString());
  const S = 20, vtx = new Uint8Array(b.buffer.slice(b.byteOffset + 4 + jl, b.byteOffset + 4 + jl + hd.nv * S));
  let idx = new Uint32Array(b.buffer.slice(b.byteOffset + 4 + jl + hd.nv * S, b.byteOffset + 4 + jl + hd.nv * S + hd.nt * 12));
  let [remap, unique] = MeshoptEncoder.reorderMesh(idx, true, true);
  let v2 = new Uint8Array(unique * S);
  for (let i = 0; i < hd.nv; i++) if (remap[i] !== 0xffffffff) v2.set(vtx.subarray(i * S, i * S + S), remap[i] * S);
  hd.nv = unique;
  // Lighter index lists over the same vertices. [0] the battle on a big or sharp screen, [1] the battle as most people see it (a champion is 120 px tall,
  // a goblin 60: triangles smaller than a pixel only cost time), [2] shadows, weak cards and PCs without one
  const lodBufs = []; hd.lods = []; const env = n.startsWith('env_') || n.startsWith('keep_'), P = new Float32Array(unique * 3), A = new Float32Array(unique * 6), dv = new DataView(v2.buffer), sg = x => (x << 24) >> 24;
  for (let i = 0; i < unique; i++) { const o = i * S; for (let k = 0; k < 3; k++) { P[i * 3 + k] = dv.getUint16(o + k * 2, true) / 65535 * hd.ext; A[i * 6 + k] = sg(v2[o + 8 + k]) / 127; A[i * 6 + 3 + k] = v2[o + 12 + k] / 255; } }
  const cut = (from, want, err, wn, wc, flags = []) => new Uint32Array(MeshoptSimplifier.simplifyWithAttributes(from, P, 3, A, 6, [wn, wn, wn, wc, wc, wc], null, Math.min(from.length, Math.floor(want) * 3), err, flags)[0]);
  const put = r => { const e = MeshoptEncoder.encodeIndexBuffer(new Uint8Array(r.buffer), r.length, 4); hd.lods.push([r.length / 3, e.length]); lodBufs.push(e, Buffer.alloc((4 - (e.length % 4)) % 4)); }; // every block begins on a multiple of four
  const nt0 = hd.nt, champ = !env && nt0 > 50000;
  const drop = () => { [remap, unique] = MeshoptEncoder.reorderMesh(idx, true, true); const v3 = new Uint8Array(unique * S), P0 = P.slice(), A0 = A.slice(); for (let i = 0; i < remap.length; i++) { const k = remap[i]; if (k === 0xffffffff) continue; v3.set(v2.subarray(i * S, i * S + S), k * S); P.set(P0.subarray(i * 3, i * 3 + 3), k * 3); A.set(A0.subarray(i * 6, i * 6 + 6), k * 6); } v2 = v3; hd.nv = unique; hd.nt = idx.length / 3; };
  if (champ) { idx = cut(idx, 68000, FINE, 0.5, 0.7); drop(); /* flat places need no more corners than round ones: half the size, the same look */ put(cut(idx, 20000, 0.03, 0.3, 0.5, ['Prune', 'Permissive'])); }
  else if (!env) { // cards and tooltips show a monster's full sculpt; in battle nobody ever sees it closer than the camera, so there it is as light as it was
    const cap = CLOSE[n]; if (cap) { idx = cut(idx, nt0 * 0.8, 0.0025, 0.5, 0.7); drop(); put(cut(idx, Math.min(cap, hd.nt), 0.03, 0.35, 0.5)); }
    else { if (nt0 > 2500) { idx = cut(idx, nt0 * (nt0 > 40000 ? 0.27 : nt0 > 15000 ? 0.38 : 0.5), 0.02, 0.35, 0.5); drop(); } hd.lods.push([hd.nt, 0]); } }
  if (env) { put(cut(idx, Math.max(hd.nt * 0.42, 90), 0.03, 0.2, 0.5)); put(cut(idx, Math.max(hd.nt * 0.16, 100), 0.12, 0.1, 0.6, ['Prune', 'Permissive'])); }
  else { const t = nt0 > 40000 ? [7600, 1900] : CLOSE[n] ? [CLOSE[n] * 0.46, CLOSE[n] * 0.15] : nt0 > 15000 ? [3800, 1300] : nt0 > 2500 ? [Math.max(1000, nt0 * 0.23), Math.max(380, nt0 * 0.075)] : [Math.max(300, nt0 * 0.42), Math.max(160, nt0 * 0.18)]; put(cut(idx, t[0], 0.05, 0.22, 0.6, ['Prune', 'Permissive'])); /* the painting lives in the corners of the triangles, so colour weighs most */ put(cut(idx, t[1], 0.2, 0.05, 0.14, ['Prune', 'Permissive'])); }
  const ev = MeshoptEncoder.encodeVertexBuffer(v2, unique, S), ei = MeshoptEncoder.encodeIndexBuffer(new Uint8Array(idx.buffer), idx.length, 4);
  let j = Buffer.from(JSON.stringify(hd)); j = Buffer.concat([j, Buffer.alloc((4 - (j.length % 4)) % 4, 32)]);
  const h = Buffer.alloc(12); h.writeUInt32LE(j.length, 0); h.writeUInt32LE(ev.length, 4); h.writeUInt32LE(ei.length, 8);
  const out = Buffer.concat([h, j, ev, Buffer.alloc((4 - (ev.length % 4)) % 4), ei, Buffer.alloc((4 - (ei.length % 4)) % 4), ...lodBufs]);
  fs.writeFileSync(path.join(dir, n + '.hlm'), out);
  console.log(`${n}.hlm ${(out.length / 1024).toFixed(0)} KB (${unique} v, ${hd.nt} t${hd.lods.map(l => ' / ' + l[0]).join('')})`);
}
