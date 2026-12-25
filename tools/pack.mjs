// Compress sculpted .raw models into .hlm (meshopt). Usage: node tools/pack.mjs [names...]   (default: all)
import fs from 'fs'; import path from 'path';
import { MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer';
await MeshoptEncoder.ready; await MeshoptSimplifier.ready; MeshoptSimplifier.useExperimentalFeatures = true;
const root = path.resolve(import.meta.dirname, '..'), dir = path.join(root, 'art/out');
const names = process.argv.slice(2).length ? process.argv.slice(2) : fs.readdirSync(dir).filter(f => f.endsWith('.raw')).map(f => f.slice(0, -4));
for (const n of names) {
  const b = fs.readFileSync(path.join(dir, n + '.raw'));
  const jl = b.readUInt32LE(0), hd = JSON.parse(b.subarray(4, 4 + jl).toString());
  const S = 20, vtx = new Uint8Array(b.buffer.slice(b.byteOffset + 4 + jl, b.byteOffset + 4 + jl + hd.nv * S));
  const idx = new Uint32Array(b.buffer.slice(b.byteOffset + 4 + jl + hd.nv * S, b.byteOffset + 4 + jl + hd.nv * S + hd.nt * 12));
  const [remap, unique] = MeshoptEncoder.reorderMesh(idx, true, true);
  const v2 = new Uint8Array(unique * S);
  for (let i = 0; i < hd.nv; i++) if (remap[i] !== 0xffffffff) v2.set(vtx.subarray(i * S, i * S + S), remap[i] * S);
  hd.nv = unique;
  // battle detail level: seen from the game camera, a champion needs about a third of its triangles
  const lodBufs = []; hd.lods = [];
  if (!n.startsWith('env_') && !n.startsWith('keep_') && hd.nt > 2500) {
    const P = new Float32Array(unique * 3), A = new Float32Array(unique * 6), dv = new DataView(v2.buffer), sg = x => (x << 24) >> 24;
    for (let i = 0; i < unique; i++) { const o = i * S; for (let k = 0; k < 3; k++) { P[i * 3 + k] = dv.getUint16(o + k * 2, true) / 65535 * hd.ext; A[i * 6 + k] = sg(v2[o + 8 + k]) / 127; A[i * 6 + 3 + k] = v2[o + 12 + k] / 255; } }
    const share = hd.nt > 40000 ? 0.27 : hd.nt > 15000 ? 0.38 : 0.5, target = Math.floor(hd.nt * share) * 3;
    const [ix] = MeshoptSimplifier.simplifyWithAttributes(idx, P, 3, A, 6, [0.35, 0.35, 0.35, 0.5, 0.5, 0.5], null, target, 0.02, ['LockBorder'].slice(1));
    const r = new Uint32Array(ix); const e = MeshoptEncoder.encodeIndexBuffer(new Uint8Array(r.buffer), r.length, 4); hd.lods.push([r.length / 3, e.length]); lodBufs.push(Buffer.alloc((4 - (e.length % 4)) % 4), e);
  }
  const ev = MeshoptEncoder.encodeVertexBuffer(v2, unique, S), ei = MeshoptEncoder.encodeIndexBuffer(new Uint8Array(idx.buffer), idx.length, 4);
  let j = Buffer.from(JSON.stringify(hd)); j = Buffer.concat([j, Buffer.alloc((4 - (j.length % 4)) % 4, 32)]);
  const h = Buffer.alloc(12); h.writeUInt32LE(j.length, 0); h.writeUInt32LE(ev.length, 4); h.writeUInt32LE(ei.length, 8);
  if (lodBufs.length) lodBufs[0] = Buffer.alloc((4 - (ei.length % 4)) % 4);
  const out = Buffer.concat([h, j, ev, Buffer.alloc((4 - (ev.length % 4)) % 4), ei, ...lodBufs]);
  fs.writeFileSync(path.join(dir, n + '.hlm'), out);
  console.log(`${n}.hlm ${(out.length / 1024).toFixed(0)} KB (${unique} v, ${hd.nt} t${hd.lods.length ? ', battle ' + hd.lods[0][0] : ''})`);
}
