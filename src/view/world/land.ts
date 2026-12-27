// Land beyond the lanes: gorges, far banks, the rise behind the gates. One coarse height field per side, dressed by the prop shader.
import type { ModelData } from '../model';
import MATS from '../../../art/kit/materials.json';

const id = (n: string) => (MATS.list as any[]).findIndex(m => m.n === n);
function rnd2(x: number, y: number) { let n = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263); n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; }
export function vn(x: number, y: number) { const ix = Math.floor(x), iy = Math.floor(y); let u = x - ix, v = y - iy; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); const a = rnd2(ix, iy), b = rnd2(ix + 1, iy), c = rnd2(ix, iy + 1), d = rnd2(ix + 1, iy + 1); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; }
export const fbm = (x: number, y: number) => vn(x, y) * 0.55 + vn(x * 2.1 + 7, y * 2.1 + 3) * 0.28 + vn(x * 4.3 + 1, y * 4.3 + 9) * 0.17;
const S = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const mixn = (a: number, b: number, t: number) => a + (b - a) * t;

/** ground height outside the lanes */
export function landY(x: number, z: number): number {
  const ax = Math.abs(x), sd = x < 0 ? 0 : 50, n = fbm(x * 0.13 + sd, z * 0.13), n2 = fbm(x * 0.4 + sd, z * 0.4 + 20);
  const floor = -15 + n * 3; const g1 = 36.2 + (fbm(z * 0.11 + sd, 3) - 0.5) * 7; let bank = -3.4 + n * 4.6 + (ax - g1) * 0.14 + (n2 - 0.5) * 1.1; bank = Math.round(bank / 1.3) * 1.3 * 0.55 + bank * 0.45; // soft terraces
  let y = mixn(floor, bank, S(g1 - 1.1, g1 + 0.9, ax));
  if (ax < 27.6 && z > -23.2 && z < 20.8) y = -20;
  // north: the road climbs away between crags; the chasm narrows to its spring
  const nz = -22.6 - z; if (nz > 0) { const rise = -0.35 + S(3.5, 15, nz) * 5.2 + n * S(2, 8, nz) * 3.2 + (n2 - 0.5) * 0.9 * S(1, 4, nz); const w = 9.2 * (1 - S(6, 17, nz)) + (n2 - 0.5) * 1.6; const road = Math.abs(ax - 18) < 3.4 ? S(3.4, 2, Math.abs(ax - 18)) : 0; let r = mixn(rise, -0.3 + S(6, 22, nz) * 3.4, road); r = mixn(-20, r, S(w - 0.6, w + 0.9, ax)); y = mixn(y, r, ax < 27.5 ? 1 : 1 - S(27.5, 33 + S(4, 14, nz) * 30, ax)); }
  // south: the spur of rock the keeps stand on
  const sz = z - 20.6; if (sz > 0 && ax < 34) { const top = -0.55 - S(5, 16, sz) * 5 + (n2 - 0.5) * 0.6; const e = S(7.6, 9.4, ax) * (1 - S(29.5, 32, ax)); y = mixn(y < -15 ? -20 : y, top, e * (1 - S(10, 17, sz + n * 4))); }
  return y;
}
export function landModel(side: 0 | 1, coarse = 1): ModelData {
  const X0 = side ? 0 : -66, X1 = side ? 66 : 0, Z0 = -62, Z1 = 50, xs: number[] = [], zs: number[] = []; const near = (x: number) => { const a = Math.abs(x); return (a > 27 && a < 45 ? 0.95 : a < 12 && a > 5 ? 1.0 : 1.9) * coarse; }; for (let x = X0; x < X1; x += near(x)) xs.push(x); xs.push(X1); for (let z = Z0; z < Z1; z += (z > -40 && z < 32 ? 1.05 : 2.4) * coarse) zs.push(z); zs.push(Z1);
  const W = xs.length, H = zs.length, n = W * H, Y = new Float32Array(n), px = new Float32Array(n), pz = new Float32Array(n);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const k = j * W + i, e = i > 0 && i < W - 1 && j > 0 && j < H - 1; px[k] = xs[i] + (e ? (rnd2(i, j) - 0.5) * 0.7 : 0); pz[k] = zs[j] + (e ? (rnd2(i + 99, j) - 0.5) * 0.7 : 0); Y[k] = landY(px[k], pz[k]); }
  const pos = new Uint16Array(n * 4), nrm = new Int8Array(n * 4), col = new Uint8Array(n * 4), bone = new Uint8Array(n * 4), ext = 116, mn = [X0 - 1, -24, Z0 - 1], idx: number[] = [], rock = id('bone'); const tone = side ? [150, 140, 158] : [160, 148, 138];
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const k = j * W + i, o = k * 4, l = Math.max(0, i - 1) + j * W, r = Math.min(W - 1, i + 1) + j * W, u = i + Math.max(0, j - 1) * W, d = i + Math.min(H - 1, j + 1) * W; const dx = (Y[r] - Y[l]) / Math.max(0.1, px[r] - px[l]), dz = (Y[d] - Y[u]) / Math.max(0.1, pz[d] - pz[u]), q = 1 / Math.hypot(dx, 1, dz); const cv = (Y[l] + Y[r] + Y[u] + Y[d]) / 4 - Y[k];
    pos[o] = (px[k] - mn[0]) / ext * 65535; pos[o + 1] = (Y[k] - mn[1]) / ext * 65535; pos[o + 2] = (pz[k] - mn[2]) / ext * 65535; pos[o + 3] = rock; nrm[o] = -dx * q * 127; nrm[o + 1] = q * 127; nrm[o + 2] = -dz * q * 127; nrm[o + 3] = Math.max(30, Math.min(127, 108 - cv * 22)); for (let c = 0; c < 3; c++) col[o + c] = tone[c] * (0.9 + 0.2 * rnd2(i * 3, j * 5)); col[o + 3] = 128; }
  for (let j = 0; j < H - 1; j++) for (let i = 0; i < W - 1; i++) { const a = j * W + i, b = a + 1, c = a + W, d = c + 1; if (Math.max(Y[a], Y[b], Y[c], Y[d]) < -17.5) continue; if (Math.abs(Y[a] - Y[d]) < Math.abs(Y[b] - Y[c])) idx.push(a, c, d, a, d, b); else idx.push(a, c, b, b, c, d); }
  return { name: 'land' + side, height: 1, nv: n, nt: idx.length / 3, min: mn, max: mn, ext, bones: [{ name: 'root', parent: -1, pos: [0, 0, 0] }], bi: { root: 0 }, info: {}, pos, nrm, col, bone, idx: new Uint32Array(idx) };
}
