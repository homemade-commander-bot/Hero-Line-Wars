// The battle camera always looks the same way: down the road at 56 degrees. So the scenery can be sorted once and for all, near things first.
// Whatever they cover is then never shaded: 1.2 layers a pixel instead of 1.8, and nothing changes in the picture.
import * as THREE from 'three';

const PITCH = (56 * Math.PI) / 180, DY = -Math.sin(PITCH), DZ = -Math.cos(PITCH);
/** which piece goes first: the keep in front, then what stands on the ground, then the ground, then the depths */
const RANK: [RegExp, number][] = [[/^keep/, -9], [/^env_gate|^crown/, -8], [/^(out|in)[LR]/, -7], [/^grass/, -6.5], [/^(lane|arena|mid)/, -6], [/^far/, -3], [/^deep/, -2]];

/** near triangles first, moved in runs of neighbours so the card can still reuse their corners */
export function nearFirst(g: THREE.BufferGeometry, run = 48) {
  if (!g.index) return; const I = g.index.array as Uint16Array | Uint32Array, P = g.attributes.position.array, tris = I.length / 3, n = Math.ceil(tris / run); if (n < 2) return; const key = new Float32Array(n), ord = new Uint32Array(n);
  for (let k = 0; k < n; k++) { const a = k * run * 3, b = Math.min(I.length, a + run * 3); let s = 0; for (let i = a; i < b; i++) { const v = I[i] * 3; s += P[v + 1] * DY + P[v + 2] * DZ; } key[k] = s / (b - a); ord[k] = k; }
  ord.sort((x, y) => key[x] - key[y]); const out = new (I.constructor as any)(I.length); let t = 0; for (let k = 0; k < n; k++) { const a = ord[k] * run * 3, s = I.subarray(a, Math.min(I.length, a + run * 3)); out.set(s, t); t += s.length; } g.setIndex(new THREE.BufferAttribute(out, 1));
}
/** A keep has three storeys, and most of a battle passes before the upper ones are built. This puts their triangles last, so they are not drawn until then. Returns how many indices belong to each storey and those below it */
export function storeys(g: THREE.BufferGeometry, of: (part: number) => number, n: number): number[] {
  const I = g.index!.array as Uint16Array | Uint32Array, K = g.attributes.aPart.array, out = new (I.constructor as any)(I.length), ends: number[] = []; let t = 0; for (let s = 0; s < n; s++) { for (let i = 0; i < I.length; i += 3) if (of(K[I[i]]) === s) { out[t++] = I[i]; out[t++] = I[i + 1]; out[t++] = I[i + 2]; } ends.push(t); } g.setIndex(new THREE.BufferAttribute(out, 1)); return ends;
}
/** sort one finished group of scenery */
export function paintNearFirst(group: THREE.Object3D) { group.traverse(o => { const m = o as THREE.Mesh; if (!m.isMesh || Array.isArray(m.material) || m.material.transparent) return; const r = RANK.find(([re]) => re.test(m.name)); if (!r) return; m.renderOrder = r[1]; nearFirst(m.geometry); m.userData.sorted?.(); }); }

const STEP = 5, size = new THREE.Vector3();
/** One mesh of scenery, cut across the road into strips of a few metres, near ones first. Only the run of strips in the picture is drawn: the walls of a whole lane are one draw call either way, but two thirds of them are usually out of sight */
export class Strips {
  private at: { box: THREE.Box3; from: number; n: number }[] = [];
  constructor(public mesh: THREE.Mesh, sway = 0.4) {
    const g = mesh.geometry, I = g.index!.array as Uint16Array | Uint32Array, P = g.attributes.position.array, tris = I.length / 3, key = new Int16Array(tris), cnt = new Map<number, number>(); for (let t = 0; t < tris; t++) { const z = (P[I[t * 3] * 3 + 2] + P[I[t * 3 + 1] * 3 + 2] + P[I[t * 3 + 2] * 3 + 2]) / 3, k = Math.floor(z / STEP); key[t] = k; cnt.set(k, (cnt.get(k) ?? 0) + 1); }
    const order = [...cnt.keys()].sort((a, b) => b - a), start = new Map<number, number>(); let o = 0; for (const k of order) { start.set(k, o); this.at.push({ box: new THREE.Box3(), from: o * 3, n: cnt.get(k)! * 3 }); o += cnt.get(k)!; } const out = new (I.constructor as any)(I.length), slot = new Map(order.map((k, i) => [k, i]));
    for (let t = 0; t < tris; t++) { const k = key[t], w = start.get(k)!; start.set(k, w + 1); const b = this.at[slot.get(k)!].box; for (let c = 0; c < 3; c++) { const i = I[t * 3 + c]; out[w * 3 + c] = i; b.expandByPoint(size.set(P[i * 3], P[i * 3 + 1], P[i * 3 + 2])); } } for (const s of this.at) s.box.expandByScalar(sway); g.setIndex(new THREE.BufferAttribute(out, 1)); mesh.frustumCulled = false;
  }
  all() { this.mesh.visible = true; this.mesh.geometry.setDrawRange(0, Infinity); }
  look(f: THREE.Frustum) { let a = -1, b = -1; for (let i = 0; i < this.at.length; i++) if (f.intersectsBox(this.at[i].box)) { if (a < 0) a = i; b = i; } this.mesh.visible = a >= 0; if (a >= 0) { const s = this.at[a], e = this.at[b]; this.mesh.geometry.setDrawRange(s.from, e.from + e.n - s.from); } }
}
