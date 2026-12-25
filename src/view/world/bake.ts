// Runs on the GPU once at load: paints every world texture (no image files anywhere).
import * as THREE from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { FSVERT, NOISE } from './glsl';

const quad = new FullScreenQuad();
export const uRnd = { value: null as any as THREE.DataTexture };
/** call once before baking */
export function seedRandom() { const n = 256, d = new Uint8Array(n * n * 4); let s = 90210; for (let i = 0; i < d.length; i++) { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; d[i] = (t ^ (t >>> 14)) >>> 24; } const x = new THREE.DataTexture(d, n, n, THREE.RGBAFormat); x.wrapS = x.wrapT = THREE.RepeatWrapping; x.minFilter = x.magFilter = THREE.LinearFilter; x.needsUpdate = true; uRnd.value = x; }
export const passMat = (fs: string, uniforms: Record<string, any>, o: Partial<THREE.ShaderMaterialParameters> = {}, tiled = false) =>
  new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: FSVERT, fragmentShader: (tiled ? '#define TILED\n' : '') + 'precision highp float; precision highp int; precision highp sampler2D;\nin vec2 v;\n' + NOISE + fs, uniforms: Object.assign(uniforms, { uRnd }), depthTest: false, depthWrite: false, toneMapped: false, ...o });

export function runPass(r: THREE.WebGLRenderer, m: THREE.ShaderMaterial, to: THREE.WebGLRenderTarget | null, layer = 0) {
  const old = r.getRenderTarget(), ac = r.autoClear; r.autoClear = false; quad.material = m; r.setRenderTarget(to, layer); quad.render(r); r.setRenderTarget(old); r.autoClear = ac;
}
export function renderInto(r: THREE.WebGLRenderer, scene: THREE.Scene, cam: THREE.Camera, to: THREE.WebGLRenderTarget) {
  const old = r.getRenderTarget(), ac = r.autoClear; r.autoClear = false; r.setRenderTarget(to); r.render(scene, cam); r.setRenderTarget(old); r.autoClear = ac;
}
export const target = (w: number, h: number, o: { half?: boolean; count?: number; mips?: boolean; repeat?: boolean; aniso?: number } = {}) => {
  const t = new THREE.WebGLRenderTarget(w, h, { type: o.half ? THREE.HalfFloatType : THREE.UnsignedByteType, count: o.count ?? 1, depthBuffer: false, stencilBuffer: false, generateMipmaps: !!o.mips, minFilter: o.mips ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter, magFilter: THREE.LinearFilter, colorSpace: THREE.NoColorSpace });
  for (const x of t.textures) { x.wrapS = x.wrapT = o.repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping; x.anisotropy = o.aniso ?? 1; }
  return t;
};

/** 256px RGBA tileable noise used by every runtime shader: R broad fbm, G finer fbm, B ridged veins, A cells */
export function noiseTexture(): THREE.DataTexture {
  const N = 256, d = new Uint8Array(N * N * 4);
  const h = (x: number, y: number, s: number) => { let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(s, 1274126177); n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
  const lay = (p: number, s: number) => { // one octave, period p, precomputed smooth weights
    const o = new Float32Array(N * N), g = new Float32Array(p * p); for (let i = 0; i < p * p; i++) g[i] = h(i % p, (i / p) | 0, s);
    for (let y = 0; y < N; y++) { const v = y / N * p, iy = v | 0; let fy = v - iy; fy = fy * fy * (3 - 2 * fy); const a = iy * p, b = ((iy + 1) % p) * p; for (let x = 0; x < N; x++) { const u = x / N * p, ix = u | 0; let fx = u - ix; fx = fx * fx * (3 - 2 * fx); const jx = (ix + 1) % p; const q = g[a + ix] + (g[a + jx] - g[a + ix]) * fx, w = g[b + ix] + (g[b + jx] - g[b + ix]) * fx; o[y * N + x] = q + (w - q) * fy; } }
    return o;
  };
  const L = [4, 8, 16, 32, 64].map((p, i) => lay(p, i + 1)), M = [8, 16, 32, 64, 128].map((p, i) => lay(p, i + 21)), C = 14;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const i = y * N + x, o = i * 4; let a = 0, b = 0, c = 0, w = 0.5, t = 0;
    for (let k = 0; k < 5; k++) { a += w * L[k][i]; b += w * M[k][i]; c += w * (1 - Math.abs(L[(k + 1) % 5][i] * 2 - 1)); t += w; w *= 0.55; }
    const u = x / N * C, v = y / N * C, ix = u | 0, iy = v | 0; let m = 9; for (let q = -1; q <= 1; q++) for (let p = -1; p <= 1; p++) { const cx = (ix + p + C) % C, cy = (iy + q + C) % C, dx = ix + p + h(cx, cy, 77) - u, dy = iy + q + h(cx, cy, 78) - v; m = Math.min(m, dx * dx + dy * dy); }
    d[o] = Math.max(0, Math.min(255, ((a / t - 0.5) * 1.5 + 0.5) * 255)); d[o + 1] = Math.max(0, Math.min(255, ((b / t - 0.5) * 1.6 + 0.5) * 255)); d[o + 2] = Math.min(255, c / t * 255); d[o + 3] = Math.min(255, Math.sqrt(m) * 220);
  }
  const x = new THREE.DataTexture(d, N, N, THREE.RGBAFormat); x.wrapS = x.wrapT = THREE.RepeatWrapping; x.magFilter = THREE.LinearFilter; x.minFilter = THREE.LinearMipmapLinearFilter; x.generateMipmaps = true; x.needsUpdate = true; return x;
}
