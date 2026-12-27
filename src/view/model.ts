// Loads sculpted models (.hlm). One model = one mesh, one bone list.
import { MeshoptDecoder } from 'meshoptimizer/decoder';

export interface Bone { name: string; parent: number; pos: [number, number, number] }
export interface ModelData {
  name: string; height: number; nv: number; nt: number; min: number[]; max: number[]; ext: number;
  bones: Bone[]; bi: Record<string, number>; info: any;
  pos: Uint16Array; nrm: Int8Array; col: Uint8Array; bone: Uint8Array; idx: Index; /** the same model with ever fewer triangles. Characters: battle, small on the screen, shadows. Scenery: weaker cards, no card */ lods?: Index[];
}
export type Index = Uint16Array | Uint32Array;
export const decoderReady = MeshoptDecoder.ready;

export function decodeModel(buf: ArrayBuffer): ModelData {
  const dv = new DataView(buf), jl = dv.getUint32(0, true), vl = dv.getUint32(4, true), il = dv.getUint32(8, true);
  const h = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 12, jl)));
  const S = 20, v = new Uint8Array(h.nv * S), ix = new Uint8Array(h.nt * 12);
  MeshoptDecoder.decodeVertexBuffer(v, h.nv, S, new Uint8Array(buf, 12 + jl, vl));
  MeshoptDecoder.decodeIndexBuffer(ix, h.nt * 3, 4, new Uint8Array(buf, 12 + jl + vl + ((4 - (vl % 4)) % 4), il));
  const pos = new Uint16Array(h.nv * 4), nrm = new Int8Array(h.nv * 4), col = new Uint8Array(h.nv * 4), bone = new Uint8Array(h.nv * 4);
  for (let i = 0, o = 0, q = 0; i < h.nv; i++, o += S, q += 4) {
    pos[q] = v[o] | (v[o + 1] << 8); pos[q + 1] = v[o + 2] | (v[o + 3] << 8); pos[q + 2] = v[o + 4] | (v[o + 5] << 8); pos[q + 3] = v[o + 6];
    nrm[q] = (v[o + 8] << 24) >> 24; nrm[q + 1] = (v[o + 9] << 24) >> 24; nrm[q + 2] = (v[o + 10] << 24) >> 24; nrm[q + 3] = v[o + 11] >> 1;
    col[q] = v[o + 12]; col[q + 1] = v[o + 13]; col[q + 2] = v[o + 14]; col[q + 3] = v[o + 15];
    bone[q] = v[o + 16]; bone[q + 1] = v[o + 17]; bone[q + 2] = v[o + 7]; bone[q + 3] = v[o + 18];
  }
  const fit = (b: Uint8Array): Index => { const i = new Uint32Array(b.buffer); return h.nv < 65536 ? new Uint16Array(i) : i; }, idx = fit(ix), lods: Index[] = [];
let at = 12 + jl + vl + ((4 - (vl % 4)) % 4) + il; for (const [nt, len] of h.lods ?? []) { if (!len) { lods.push(idx); continue; } at += (4 - (at % 4)) % 4; const b = new Uint8Array(nt * 12); MeshoptDecoder.decodeIndexBuffer(b, nt * 3, 4, new Uint8Array(buf, at, len)); lods.push(fit(b)); at += len; } // a length of 0: the model itself
  const bones: Bone[] = h.bones.map((b: any) => ({ name: b[0], parent: b[1], pos: [b[2], b[3], b[4]] }));
  return { ...h, bones, bi: Object.fromEntries(bones.map((b, i) => [b.name, i])), pos, nrm, col, bone, idx, lods };
}
