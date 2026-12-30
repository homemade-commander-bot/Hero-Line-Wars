// Tiny procedural detail textures (skin, scales, fur, weave, leather, metal, wood, stone) built at load into one array texture.
import * as THREE from 'three';
const N = 256;
function mkNoise(seed: number) {
  const h = (x: number, y: number) => { let n = (x * 374761393 + y * 668265263 + seed * 1274126177) | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
  const val = (x: number, y: number, px: number, py: number) => { const ix = Math.floor(x), iy = Math.floor(y); let fx = x - ix, fy = y - iy; fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy); const w = (a: number, p: number) => ((a % p) + p) % p; const a = h(w(ix, px), w(iy, py)), b = h(w(ix + 1, px), w(iy, py)), c = h(w(ix, px), w(iy + 1, py)), d = h(w(ix + 1, px), w(iy + 1, py)); return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy; };
  const fbm = (u: number, v: number, px: number, py: number, o = 4) => { let s = 0, a = 0.5, t = 0; for (let i = 0; i < o; i++) { s += a * val(u * px, v * py, px, py); t += a; a *= 0.5; px *= 2; py *= 2; } return s / t; };
  const cell = (u: number, v: number, p: number, sy = 1) => { const x = u * p, y = v * p * sy, ix = Math.floor(x), iy = Math.floor(y), py = p * sy; let d1 = 9, d2 = 9, id = 0; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const cx = ((ix + i) % p + p) % p, cy = ((iy + j) % py + py) % py, qx = ix + i + 0.15 + h(cx, cy) * 0.7 - x, qy = iy + j + 0.15 + h(cx + 57, cy + 13) * 0.7 - y, d = Math.hypot(qx, qy); if (d < d1) { d2 = d1; d1 = d; id = h(cx + 9, cy + 91); } else if (d < d2) d2 = d; } return [d1, d2, id]; };
  return { h, fbm, cell };
}
const { fbm, cell } = mkNoise(7);
const sat = (v: number) => Math.max(0, Math.min(1, v));
/** forged metal is dented and scratched in every direction; lines that all run the same way look like a tin can */
const CUTS = Array.from({ length: 44 }, (_, i) => { const q = (k: number) => { const x = Math.sin((i + 1) * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); }, a = q(3) * Math.PI; return [q(1), q(2), Math.cos(a), Math.sin(a), 0.03 + q(4) * q(4) * 0.2, 0.35 + q(5) * 0.65]; });
const scratch = (u: number, v: number) => { let m = 0; for (const [x, y, c, s, l, d] of CUTS) { let p = u - x, q = v - y; p -= Math.round(p); q -= Math.round(q); const t = Math.max(-l, Math.min(l, p * c + q * s)), e = Math.hypot(p - c * t, q - s * t) * N; if (e < 1.6) m = Math.max(m, d * (1 - e / 1.6) * (1 - Math.abs(t) / l * 0.6)); } return m; };
const L: ((u: number, v: number) => number)[] = [
  (u, v) => 0.5 + (fbm(u, v, 6, 6, 5) - 0.5) * 0.9 - sat(0.25 - cell(u, v, 40)[0]) * 0.5,
  (u, v) => { const row = Math.floor(v * 14), x = u * 10 + (row & 1) * 0.5, fx = x - Math.floor(x) - 0.5, fy = v * 14 - row, r = Math.hypot(fx * 1.05, fy * 0.62 - 0.12); return sat(1.05 - r * 1.5) * 0.8 + (fbm(u, v, 10, 10, 3) - 0.5) * 0.35 + 0.05; },
  (u, v) => { const w = (fbm(u, v, 5, 3, 3) - 0.5) * 0.12; return sat(0.5 + (fbm(u + w, v, 34, 3, 3) - 0.5) * 1.9 + (fbm(u + w, v, 9, 2, 2) - 0.5) * 0.7); },
  (u, v) => { const a = Math.sin(u * Math.PI * 2 * 32), b = Math.sin(v * Math.PI * 2 * 32); return 0.5 + (a * b > 0 ? 0.16 : -0.16) * (0.6 + 0.4 * Math.abs(a)) + (fbm(u, v, 5, 5, 5) - 0.5) * 0.7; },
  (u, v) => { const c = cell(u, v, 18), d = cell(u, v, 7); return sat(0.25 + (c[1] - c[0]) * 0.75 + (d[1] - d[0]) * 0.35) * 0.8 + (fbm(u, v, 8, 8, 3) - 0.5) * 0.4; },
  (u, v) => { const c = cell(u, v, 9), n = fbm(u, v, 5, 5, 4), f = fbm(u, v, 22, 22, 3); return sat(0.56 + (n - 0.5) * 0.7 + (f - 0.5) * 0.22 - sat(0.42 - c[0]) * 0.3 - scratch(u, v) * 0.34); },
  (u, v) => { const w = fbm(u, v, 4, 2, 3) * 0.5; const g = Math.sin((u * 9 + w * 3) * Math.PI * 2); return sat(0.55 + g * 0.16 + (fbm(u, v, 48, 4, 3) - 0.5) * 0.9 - (Math.abs(g) < 0.08 ? 0.18 : 0)); },
  (u, v) => { const c = cell(u, v, 5), r = 1 - Math.abs(fbm(u, v, 5, 5, 5) - 0.5) * 6; return sat(0.6 + (fbm(u, v, 8, 8, 5) - 0.5) * 1.1 - sat(r) * 0.45 - sat(0.09 - (c[1] - c[0])) * 3.5 + (c[2] - 0.5) * 0.2); },
];
let tex: THREE.DataArrayTexture | null = null;
export function detailTexture(): THREE.DataArrayTexture {
  if (tex) return tex;
  const S = [1.0, 2.6, 2.2, 1.2, 2.0, 0.85, 1.8, 2.6], data = new Uint8Array(N * N * 4 * L.length), H = new Float32Array(N * N);
  L.forEach((f, l) => {
    let m = 0; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) m += H[y * N + x] = f(x / N, y / N); m /= N * N;
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const o = (l * N * N + y * N + x) * 4, dx = (H[y * N + ((x + 1) & 255)] - H[y * N + ((x - 1) & 255)]) * S[l] * 1.8, dy = (H[((y + 1) & 255) * N + x] - H[((y - 1) & 255) * N + x]) * S[l] * 1.8, k = 1 / Math.hypot(dx, dy, 1);
      data[o] = sat(H[y * N + x] - m + 0.5) * 255; data[o + 1] = (-dx * k * 0.5 + 0.5) * 255; data[o + 2] = (-dy * k * 0.5 + 0.5) * 255; data[o + 3] = sat(fbm(x / N, y / N, 11 + l, 11 + l, 4)) * 255;
    }
  });
  tex = new THREE.DataArrayTexture(data, N, N, L.length); tex.format = THREE.RGBAFormat; tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.minFilter = THREE.LinearMipmapLinearFilter; tex.magFilter = THREE.LinearFilter; tex.generateMipmaps = true; tex.anisotropy = 4; tex.needsUpdate = true;
  return tex;
}
