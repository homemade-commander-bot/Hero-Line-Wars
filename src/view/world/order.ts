// The battle camera always looks the same way: down the road at 56 degrees. So the scenery can be sorted once and for all, near things first.
// Whatever they cover is then never shaded, which saves a third of the work of drawing the Vale and changes nothing in the picture.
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
/** sort one finished group of scenery */
export function paintNearFirst(group: THREE.Object3D) { group.traverse(o => { const m = o as THREE.Mesh; if (!m.isMesh || Array.isArray(m.material) || m.material.transparent) return; const r = RANK.find(([re]) => re.test(m.name)); if (!r) return; m.renderOrder = r[1]; nearFirst(m.geometry); }); }
