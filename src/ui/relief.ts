// Carves the interface. Shapes are drawn as ordinary canvas paths, read back as height fields, then lit and coloured
// like real walnut, brass, enamel, hide and parchment. Everything runs once while the game loads; nothing is downloaded.

export type Ctx = CanvasRenderingContext2D;
export type Draw = (c: Ctx) => void;
type RGB = [number, number, number];
export type MatName = 'walnut' | 'plank' | 'brass' | 'iron' | 'blue' | 'red' | 'green' | 'parch' | 'hide' | 'coal' | 'clothB' | 'clothR' | 'ember' | 'bone';

const clamp = (v: number, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
const hex = (s: string): RGB => [parseInt(s.slice(1, 3), 16), parseInt(s.slice(3, 5), 16), parseInt(s.slice(5, 7), 16)];

// ------------------------------------------------------------------ tileable noise
const T = 256, TM = T - 1;
let N: { f: Float32Array; g: Float32Array; s: Float32Array } | null = null;
function noise() {
  if (N) return N;
  let a = 90210; const rnd = () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const lat = new Float32Array(4096); for (let i = 0; i < 4096; i++) lat[i] = rnd();
  const L = (x: number, y: number, k: number) => lat[(x * 157 + y * 311 + k * 977) & 4095];
  const vn = (x: number, y: number, px: number, py: number, k: number) => { const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy), x0 = xi % px, x1 = (x0 + 1) % px, y0 = yi % py, y1 = (y0 + 1) % py; const p = L(x0, y0, k), q = L(x1, y0, k), r = L(x0, y1, k), s = L(x1, y1, k); return p + (q - p) * u + (r - p) * v + (p - q - r + s) * u * v; };
  const fbm = (u: number, v: number, fx: number, fy: number, o: number, k: number) => { let s = 0, w = 0.5, n = 0; for (let i = 0; i < o; i++) { s += vn(u * fx, v * fy, fx, fy, k + i) * w; n += w; w *= 0.5; fx *= 2; fy *= 2; } return s / n; };
  const f = new Float32Array(T * T), g = new Float32Array(T * T), s = new Float32Array(T * T);
  for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) {
    const i = y * T + x, u = x / T, v = y / T; f[i] = fbm(u, v, 4, 4, 5, 3);
    const warp = fbm(u, v, 1, 3, 3, 21), ring = Math.sin((v * 7 + warp * 2.4) * 6.2832), st = fbm(u, v, 2, 40, 3, 40), pore = vn(u * 14, v * 118, 14, 118, 60);
    g[i] = clamp(0.5 + ring * 0.17 + (st - 0.5) * 0.95 - (pore > 0.76 ? (pore - 0.76) * 2.2 : 0)); s[i] = vn(u * 8, v * 220, 8, 220, 80) * 0.6 + vn(u * 128, v * 128, 128, 128, 90) * 0.4;
  }
  return (N = { f, g, s });
}

// ------------------------------------------------------------------ materials: a value 0..1 looked up in a painted ramp, so shadows go cool and lights go warm
interface Mat { lut: Uint8Array; kind: 0 | 1 | 2 | 3 | 4 | 5; bump: number; wear: number; grime: number; spec: number; shin: number }
const ramp = (...c: string[]) => { const o = new Uint8Array(256 * 3), k = c.map(hex); for (let i = 0; i < 256; i++) { const t = (i / 255) * (k.length - 1), j = Math.min(k.length - 2, Math.floor(t)), f = t - j; for (let q = 0; q < 3; q++) o[i * 3 + q] = k[j][q] + (k[j + 1][q] - k[j][q]) * f; } return o; };
const M: Record<MatName, Mat> = { // kinds: 0 wood, 1 metal, 2 enamel, 3 hide/parchment, 4 stone, 5 cloth
  walnut: { lut: ramp('#0b0606', '#23130c', '#3c2214', '#5b3620', '#83532f', '#b98252'), kind: 0, bump: 0.5, wear: 0.5, grime: 0.6, spec: 0.12, shin: 14 },
  plank: { lut: ramp('#0a0505', '#1a0e0a', '#2c1910', '#432818', '#644025', '#96683f'), kind: 0, bump: 0.45, wear: 0.4, grime: 0.6, spec: 0.08, shin: 12 },
  brass: { lut: ramp('#130a05', '#36210f', '#614524', '#917144', '#c4a36a', '#f4e4ba'), kind: 1, bump: 0.12, wear: 0.42, grime: 0.62, spec: 0.5, shin: 30 },
  iron: { lut: ramp('#09080a', '#1d1b1d', '#393634', '#5f5a54', '#938b80', '#e2d8c6'), kind: 1, bump: 0.3, wear: 0.4, grime: 0.5, spec: 0.35, shin: 24 },
  blue: { lut: ramp('#050c1c', '#0c2450', '#174488', '#2a6abf', '#5fa0ea', '#d5ecff'), kind: 2, bump: 0, wear: 0, grime: 0.3, spec: 0.75, shin: 70 },
  red: { lut: ramp('#160406', '#480c10', '#821a18', '#b93526', '#ea7450', '#ffe2c8'), kind: 2, bump: 0, wear: 0, grime: 0.3, spec: 0.75, shin: 70 },
  green: { lut: ramp('#041008', '#0c3018', '#1c5c2a', '#3a8c3f', '#7cc862', '#ecffcc'), kind: 2, bump: 0, wear: 0, grime: 0.3, spec: 0.75, shin: 70 },
  parch: { lut: ramp('#2a170b', '#6e4a28', '#a98452', '#cfb07a', '#e6d1a0', '#f8ebca'), kind: 3, bump: 0.16, wear: 0.2, grime: 0.5, spec: 0, shin: 1 },
  hide: { lut: ramp('#180b05', '#4a2a17', '#875a35', '#b98a57', '#dcb981', '#f8e4b8'), kind: 3, bump: 0.12, wear: 0.2, grime: 0.6, spec: 0.12, shin: 12 },
  coal: { lut: ramp('#050304', '#0f0a0a', '#1b1311', '#2a1f1b', '#45352d', '#75604f'), kind: 4, bump: 0.35, wear: 0.4, grime: 0.6, spec: 0.05, shin: 8 },
  clothB: { lut: ramp('#040a18', '#0b1c40', '#15346c', '#22509a', '#3f79c9', '#9cc8f6'), kind: 5, bump: 0.1, wear: 0.1, grime: 0.4, spec: 0, shin: 1 },
  clothR: { lut: ramp('#120305', '#360a0d', '#651414', '#98291f', '#c9543a', '#f6b088'), kind: 5, bump: 0.1, wear: 0.1, grime: 0.4, spec: 0, shin: 1 },
  ember: { lut: ramp('#1a0602', '#6b1c06', '#c4460c', '#ff8a24', '#ffc562', '#fff3cc'), kind: 2, bump: 0, wear: 0, grime: 0, spec: 0.3, shin: 50 },
  bone: { lut: ramp('#1a120c', '#5a4632', '#94795a', '#c8ae88', '#e9d7b4', '#fffaea'), kind: 3, bump: 0.1, wear: 0.3, grime: 0.6, spec: 0.15, shin: 20 },
};

// ------------------------------------------------------------------ distance field + blur helpers
let ef = new Float64Array(0), ev = new Int32Array(0), ez = new Float64Array(0);
function edt1(g: Float32Array, off: number, st: number, n: number) {
  const f = ef, v = ev, z = ez; v[0] = 0; z[0] = -1e20; z[1] = 1e20; f[0] = g[off]; let k = 0;
  for (let q = 1; q < n; q++) { f[q] = g[off + q * st]; const q2 = q * q; let s = 0; do { const r = v[k]; s = (f[q] - f[r] + q2 - r * r) / (q - r) / 2; } while (s <= z[k] && --k > -1); k++; v[k] = q; z[k] = s; z[k + 1] = 1e20; }
  k = 0; for (let q = 0; q < n; q++) { while (z[k + 1] < q) k++; const r = v[k], d = q - r; g[off + q * st] = f[r] + d * d; }
}
/** distance (px) from inside a mask to its edge, antialiased */
function inside(a: Float32Array, w: number, h: number) {
  const o = new Float32Array(w * h), m = Math.max(w, h) + 2; if (ef.length < m) { ef = new Float64Array(m); ev = new Int32Array(m); ez = new Float64Array(m + 1); }
  for (let i = 0; i < o.length; i++) { const v = a[i]; o[i] = v <= 0.004 ? 0 : v >= 0.996 ? 1e20 : Math.max(0, v - 0.5) ** 2; }
  for (let x = 0; x < w; x++) edt1(o, x, w, h); for (let y = 0; y < h; y++) edt1(o, y * w, 1, w);
  for (let i = 0; i < o.length; i++) o[i] = Math.sqrt(o[i]); return o;
}
function box(src: Float32Array, w: number, h: number, r: number) { // three box passes are close to a gaussian
  r = Math.max(1, Math.round(r)); let a = src, b = new Float32Array(src.length); const t = new Float32Array(src.length), d = 1 / (2 * r + 1);
  for (let p = 0; p < 2; p++) {
    for (let y = 0; y < h; y++) { const o = y * w; let s = a[o] * r; for (let x = 0; x <= r; x++) s += a[o + Math.min(w - 1, x)]; for (let x = 0; x < w; x++) { t[o + x] = s * d; s += a[o + Math.min(w - 1, x + r + 1)] - a[o + Math.max(0, x - r)]; } }
    for (let x = 0; x < w; x++) { let s = t[x] * r; for (let y = 0; y <= r; y++) s += t[x + Math.min(h - 1, y) * w]; for (let y = 0; y < h; y++) { b[y * w + x] = s * d; s += t[x + Math.min(h - 1, y + r + 1) * w] - t[x + Math.max(0, y - r) * w]; } }
    a = b; if (p === 0) b = new Float32Array(src.length);
  }
  return a;
}

export interface LayerOpt {
  z?: number;        // how far it stands out (css px); negative = carved in
  bevel?: number;    // width of the shaped edge (css px)
  prof?: 'round' | 'cham' | 'ogee' | 'dome' | 'roll'; // edge profile; roll = half-round moulding of width 2 x bevel
  cut?: Draw;        // engraving: black strokes go in, white strokes stand out
  dz?: number;       // engraving depth (css px)
  shadow?: number;   // soft shadow size (css px)
  sh?: number;       // shadow strength 0..1
  vert?: boolean;    // grain runs top to bottom
  lum?: number;      // brighten / darken, 1 = as is
  tex?: number;      // texture contrast, 1 = as is
  ox?: number; oy?: number; // texture offset
  folds?: number;    // cloth: depth of the folds
}
const LX = -0.42, LY = -0.7, LZ = 0.578; // the lamp hangs above and a little to the left, everywhere
const HX = LX, HY = LY, HZ = LZ + 1, HL = Math.hypot(HX, HY, HZ);

let scr: HTMLCanvasElement | null = null;
export class Relief {
  W: number; H: number; private px: Float32Array;
  constructor(public w: number, public h: number, public k: number) { this.W = Math.max(1, Math.round(w * k)); this.H = Math.max(1, Math.round(h * k)); this.px = new Float32Array(this.W * this.H * 4); }
  private raster(fn: Draw, bg: string | null) {
    scr ??= document.createElement('canvas'); if (scr.width < this.W || scr.height < this.H) { scr.width = Math.max(scr.width, this.W); scr.height = Math.max(scr.height, this.H); }
    const c = scr.getContext('2d', { willReadFrequently: true })!; c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.clearRect(0, 0, this.W, this.H); if (bg) { c.fillStyle = bg; c.fillRect(0, 0, this.W, this.H); } c.setTransform(this.W / this.w, 0, 0, this.H / this.h, 0, 0); c.fillStyle = c.strokeStyle = '#fff'; c.lineWidth = 1; c.lineJoin = 'round'; c.lineCap = 'round'; c.beginPath(); fn(c); return c.getImageData(0, 0, this.W, this.H).data;
  }
  /** put one shape of one material on top (or carve it in) */
  add(mat: MatName, shape: Draw, o: LayerOpt = {}): this {
    const { W, H, k, px } = this, m = M[mat], n = noise(), src = this.raster(shape, null); let x0 = W, x1 = -1, y0 = H, y1 = -1;
    for (let y = 0, i = 3; y < H; y++) for (let x = 0; x < W; x++, i += 4) if (src[i] > 2) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    if (x1 < 0) return this; const z = (o.z ?? 3) * k, bev = Math.max(1, (o.bevel ?? 3) * k), sr = (o.shadow ?? (z > 0 ? 3 : 0)) * k, pad = Math.ceil(sr * 2.2) + 3; x0 = Math.max(0, x0 - pad); y0 = Math.max(0, y0 - pad); x1 = Math.min(W - 1, x1 + pad); y1 = Math.min(H - 1, y1 + pad);
    const w = x1 - x0 + 1, h = y1 - y0 + 1, a = new Float32Array(w * h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) a[y * w + x] = src[((y + y0) * W + x + x0) * 4 + 3] / 255;
    if (sr > 0 && z > 0) { const b = box(a, w, h, sr * 0.8), s = o.sh ?? 0.55, dy = Math.round(sr * 0.75), dx = Math.round(sr * 0.2); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const q = b[Math.max(0, y - dy) * w + Math.max(0, x - dx)] * s; if (q < 0.004) continue; const i = ((y + y0) * W + x + x0) * 4; px[i] *= 1 - q; px[i + 1] *= 1 - q; px[i + 2] *= 1 - q; px[i + 3] += (1 - px[i + 3]) * q; } }
    const d = inside(a, w, h), ht = new Float32Array(w * h), pr = o.prof ?? 'round', kind = m.kind, bump = m.bump * k * (o.tex ?? 1), vert = o.vert, ox = (o.ox ?? 0) | 0, oy = (o.oy ?? 0) | 0, tk = 1 / k; let maxD = 1; if (pr === 'dome') for (let i = 0; i < d.length; i++) if (d[i] > maxD) maxD = d[i];
    const tex = new Float32Array(w * h); // texture value per pixel, sampled in css px so it looks the same at any resolution
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x; if (a[i] <= 0) continue; const gx = (x + x0) * tk + ox, gy = (y + y0) * tk + oy, u = ((vert ? gy : gx) | 0) & TM, v = ((vert ? gx : gy) | 0) & TM, j = v * T + u, j2 = ((v * 3) & TM) * T + ((u * 3) & TM);
      tex[i] = kind === 0 ? n.g[j] : kind === 1 ? n.s[j] * 0.65 + n.f[j2] * 0.35 : kind === 2 ? n.f[j] : kind === 5 ? n.f[j] * 0.4 + n.s[((v * 2) & TM) * T + ((u * 7) & TM)] * 0.6 : n.f[j] * 0.7 + n.f[j2] * 0.3;
      const t = pr === 'dome' ? d[i] / maxD : Math.min(1, d[i] / bev); let p = pr === 'cham' ? t : pr === 'ogee' ? t * t * (3 - 2 * t) : pr === 'roll' ? Math.sqrt(Math.max(0, 1 - (1 - Math.min(2, d[i] / bev)) ** 2)) : Math.sqrt(Math.max(0, 1 - (1 - t) * (1 - t)));
      ht[i] = z * p + (tex[i] - 0.5) * bump * (kind === 0 || kind === 4 ? 1.6 : 1); if (o.folds) { const q = gx / this.w; ht[i] += Math.sin(q * 21 + Math.sin(gy * 0.02) * 0.8) * o.folds * k * (0.35 + 0.65 * Math.min(1, gy / this.h * 1.6)); }
    }
    if (o.cut) { const c = this.raster(o.cut, '#808080'), dz = (o.dz ?? 1.6) * k; let e = new Float32Array(w * h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) e[y * w + x] = c[((y + y0) * W + x + x0) * 4] / 127.5 - 1.0039; if (k > 1.2) e = box(e, w, h, k * 0.5) as any; for (let i = 0; i < e.length; i++) ht[i] += e[i] * dz; }
    const soft = box(ht, w, h, 2.2 * k), rec = z < 0 ? box(a, w, h, Math.min(7, -o.z! * 1.2) * k) : null, off = Math.round(2.2 * k), lum = o.lum ?? 1, tx = o.tex ?? 1, lut = m.lut;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x, cov = a[i]; if (cov <= 0.003) continue; const hx = (ht[i + (x < w - 1 ? 1 : 0)] - ht[i - (x > 0 ? 1 : 0)]) * 0.5, hy = (ht[i + (y < h - 1 ? w : 0)] - ht[i - (y > 0 ? w : 0)]) * 0.5, il = 1 / Math.sqrt(hx * hx + hy * hy + 1), nx = -hx * il, ny = -hy * il, nz = il;
      const dif = Math.max(0, nx * LX + ny * LY + nz * LZ) / LZ, cv = clamp((soft[i] - ht[i]) / (1.6 * k), -1, 1), cav = cv > 0 ? cv : 0, edge = cv < 0 ? -cv : 0, nh = Math.max(0, (nx * HX + ny * HY + nz * HZ) / HL), sp = m.spec > 0 ? Math.pow(nh, m.shin) * m.spec : 0, t = (tex[i] - 0.5) * tx; let v = 0;
      if (kind === 0) v = (0.36 + t * 0.62) * (0.3 + 0.7 * dif) + sp * 0.35; else if (kind === 1) { const rx = 2 * nz * nx, ry = 2 * nz * ny, e = clamp(-ry * 0.86 - rx * 0.42 + t * 0.34, -1, 1); v = e >= 0 ? 0.47 + 0.5 * Math.pow(e, 0.85) : 0.47 + 0.38 * e + 0.1 * clamp((-e - 0.6) * 2.5); v += sp * 0.45; }
      else if (kind === 2) { v = (0.47 + t * 0.12) * (0.42 + 0.58 * dif) * (1 - 0.42 * Math.exp(-d[i] / (4 * k))) + sp * 0.75; } else if (kind === 3) { v = (0.72 + t * 0.34) * (0.55 + 0.45 * dif) - 0.3 * Math.exp(-d[i] / (5 * k)) + sp * 0.4; } else if (kind === 4) v = (0.34 + t * 0.42) * (0.35 + 0.65 * dif); else v = (0.5 + t * 0.2) * (0.35 + 0.65 * dif);
      v += edge * m.wear * 0.55; v *= 1 - cav * m.grime; if (rec) { const q = rec[Math.max(0, y - off) * w + Math.max(0, x - (off >> 1))]; v *= 0.28 + 0.72 * clamp(q * 2.1 - 1.1); } v *= lum * (1.07 - 0.14 * ((y + y0) / H));
      const L = (clamp(v) * 255 | 0) * 3, j = ((y + y0) * W + x + x0) * 4; px[j] = lut[L] / 255 * cov + px[j] * (1 - cov); px[j + 1] = lut[L + 1] / 255 * cov + px[j + 1] * (1 - cov); px[j + 2] = lut[L + 2] / 255 * cov + px[j + 2] * (1 - cov); px[j + 3] = cov + px[j + 3] * (1 - cov);
    }
    return this;
  }
  /** cut clean through */
  hole(shape: Draw): this { const s = this.raster(shape, null), p = this.px; for (let i = 3; i < s.length; i += 4) if (s[i]) { const q = 1 - s[i] / 255; p[i - 3] *= q; p[i - 2] *= q; p[i - 1] *= q; p[i] *= q; } return this; }
  /** a soft dark (or coloured) wash: shape alpha times strength */
  wash(shape: Draw, col = '#000000', str = 0.5, blur = 0): this { const s = this.raster(shape, null), { W, H, px } = this, c = hex(col); let a: Float32Array = new Float32Array(W * H); for (let i = 0; i < a.length; i++) a[i] = s[i * 4 + 3] / 255; if (blur) a = box(a, W, H, blur * this.k) as any; for (let i = 0; i < a.length; i++) { const q = a[i] * str; if (q <= 0) continue; const j = i * 4; for (let t = 0; t < 3; t++) px[j + t] = c[t] / 255 * q + px[j + t] * (1 - q); px[j + 3] = q + px[j + 3] * (1 - q); } return this; }
  canvas(): HTMLCanvasElement {
    const { W, H, px } = this, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d', { willReadFrequently: true })!, im = g.createImageData(W, H), o = im.data, n = noise().s;
    for (let i = 0, j = 0; i < W * H; i++, j += 4) { const a = px[j + 3]; if (a <= 0) continue; const q = 255 / a, r = (n[(i * 7) & (T * T - 1)] - 0.5) * 1.6; o[j] = clamp(px[j] * q + r, 0, 255); o[j + 1] = clamp(px[j + 1] * q + r, 0, 255); o[j + 2] = clamp(px[j + 2] * q + r, 0, 255); o[j + 3] = a * 255 + 0.5; }
    g.putImageData(im, 0, 0); return c;
  }
}

/** seamless surface for large areas; size in css px, drawn at 1:1 */
export function tile(mat: MatName, lum = 1, contrast = 1): HTMLCanvasElement {
  const n = noise(), m = M[mat], c = document.createElement('canvas'); c.width = c.height = T; const g = c.getContext('2d')!, im = g.createImageData(T, T), o = im.data, k = m.kind;
  for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) { const i = y * T + x, b = n.f[i], f = k === 0 ? n.g[i] : b * 0.7 + n.f[((y * 3) & TM) * T + ((x * 3) & TM)] * 0.3, up = k === 0 ? n.g[((y - 1) & TM) * T + x] : n.f[((y - 1) & TM) * T + ((x - 1) & TM)], here = k === 0 ? n.g[i] : b, li = (up - here) * -1.4, base = k === 0 ? 0.36 : k === 3 ? 0.72 : 0.33, v = (base + (f - 0.5) * 0.55 * contrast + li * contrast + (n.s[i] - 0.5) * 0.05) * lum, L = (clamp(v) * 255 | 0) * 3, j = i * 4; o[j] = m.lut[L]; o[j + 1] = m.lut[L + 1]; o[j + 2] = m.lut[L + 2]; o[j + 3] = 255; }
  g.putImageData(im, 0, 0); return c;
}

// ------------------------------------------------------------------ canvases as CSS pictures
let blobOk: boolean | null = null;
const DOT = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg=='; // one pixel, to try it out
const unpack = (data: string): Blob => { const s = atob(data.slice(data.indexOf(',') + 1)), a = new Uint8Array(s.length); for (let i = 0; i < a.length; i++) a[i] = s.charCodeAt(i); return new Blob([a], { type: 'image/png' }); };
export async function blobsWork() { if (blobOk !== null) return blobOk; blobOk = await new Promise<boolean>(res => { try { const u = URL.createObjectURL(unpack(DOT)), i = new Image(); i.onload = () => { res(true); URL.revokeObjectURL(u); }; i.onerror = () => res(false); i.src = u; } catch { res(false); } }); return blobOk; }
/** a url for a finished canvas: blob where the page allows it, data otherwise. Packed at once: canvas.toBlob waits for a quiet moment, and a slow PC has none while a game starts */
export async function toUrl(c: HTMLCanvasElement): Promise<{ url: string; blob: Blob | null }> { const d = c.toDataURL(); if (await blobsWork()) try { const b = unpack(d); return { url: await shown(b), blob: b }; } catch { /* then as text */ } return { url: d, blob: null }; }
/** the address of a picture, given out once it is ready to be drawn */
export async function shown(b: Blob): Promise<string> { const u = URL.createObjectURL(b), i = new Image(); i.src = u; try { await i.decode(); } catch { /* used anyway */ } return u; }
