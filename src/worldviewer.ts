// Renders the world for art review. Driven by tools/worldshot.py; the page stays open between shots so a new camera is cheap.
import * as THREE from 'three';
import { decodeModel, decoderReady, type ModelData } from './view/model';
import { ActorSet, newInst } from './view/actors';
import { Animator } from './view/animator';
import { Stage, LOOKS } from './view/stage';
import { World, type WorldState } from './view/world';
import { CLIPS } from './anim/registry.gen';

type Shot = { x?: number; z?: number; dist?: number; pitch?: number; yaw?: number; y?: number; fov?: number; w?: number; h?: number; t?: number; warm?: number; hero?: boolean; hp?: [number, number]; keep?: [number, number]; clash?: number; drum?: number; twilight?: number; crop?: [number, number, number, number]; events?: any[]; q?: number; map?: string };
const b64 = (s: string) => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u.buffer; };
let stage: Stage, world: World, models: Record<string, ModelData> = {}, hero: { set: ActorSet; an: Animator } | null = null, boxes: THREE.InstancedMesh | null = null;
const w = window as any;

w.initWorld = async (files: Record<string, string>, quality: 0 | 1 | 2) => {
  await decoderReady; const t0 = performance.now(); for (const k in files) models[k] = decodeModel(b64(files[k]));
  stage = new Stage(document.getElementById('c') as HTMLCanvasElement, { samples: 4, shadow: [2048, 1664], preserve: true }); const t1 = performance.now(); stage.setLook(LOOKS.valeDawn);
  world = new World(stage, n => { if (!models[n]) throw new Error('model missing: ' + n + ' (python3 art/build.py ' + n + ')'); return models[n]; }, quality); stage.r.getContext().finish(); return `models ${(t1 - t0) | 0} ms, world ${(performance.now() - t1) | 0} ms [${world.prof.join(', ')}]`;
};
function scale(show: boolean, x: number, z: number, t: number) {
  if (!hero && show && models.gorvana) { const set = new ActorSet(models.gorvana, 1, 1), an = new Animator(models.gorvana, CLIPS.gorvana ?? { idle: { dur: 1, loop: true, fn: () => {} } }); hero = { set, an }; stage.scene.add(set.mesh);
    boxes = new THREE.InstancedMesh(new THREE.BoxGeometry(0.62, 0.8, 0.62), new THREE.MeshStandardMaterial({ color: 0x6f7a4a, roughness: 0.8 }), 12); boxes.castShadow = boxes.receiveShadow = true; stage.scene.add(boxes); }
  if (!hero) return; hero.set.begin(); if (show) { const I = newInst(); I.x = x + 1.2; I.z = z + 1.5; I.yaw = -2.4; hero.an.update(0.3, hero.set.data, 0); hero.set.pose.needsUpdate = true; hero.set.add(I); } hero.set.end();
  boxes!.visible = show; const m = new THREE.Matrix4(); for (let i = 0; i < 12; i++) boxes!.setMatrixAt(i, m.makeTranslation(x - 2.4 + (i % 4) * 1.25 + (i > 7 ? 0.5 : 0), 0.4, z - 5.6 + ((i / 4) | 0) * 1.3)); boxes!.instanceMatrix.needsUpdate = true; void t;
}
w.shot = (o: Shot) => {
  const W = o.w ?? 960, H = o.h ?? 540, cx = o.x ?? 0, cz = o.z ?? 0, d = o.dist ?? 30, p = (o.pitch ?? 56) * Math.PI / 180, a = (o.yaw ?? 0) * Math.PI / 180, y = o.y ?? 0; stage.resize(W, H, 1);
  const c = stage.cam; c.fov = o.fov ?? 34; c.position.set(cx + Math.sin(a) * Math.cos(p) * d, y + Math.sin(p) * d, cz + Math.cos(a) * Math.cos(p) * d); c.up.set(0, 1, 0); if (p > 1.55) c.up.set(0, 0, -1); c.lookAt(cx, y, cz); c.updateProjectionMatrix();
  if (o.crop) c.setViewOffset(W, H, o.crop[0], o.crop[1], o.crop[2], o.crop[3]); else c.clearViewOffset();
  const s: WorldState = { t: o.t ?? 60, castle: [0, 1].map(i => ({ hp: o.hp?.[i] ?? 1, keep: (o.keep?.[i] ?? 1) as 1, lastStand: (o.hp?.[i] ?? 1) < 0.25, siege: false })), clash: o.clash ?? 0, drumIn: o.drum ?? 9, twilight: o.twilight ?? 0 };
  scale(!!o.hero, cx, cz, 0); let t = o.t ?? 60; const n = o.warm ?? 3; for (let i = 0; i < n; i++) { world.update(i === 0 ? 5 : 1 / 20, t, s, cx, cz); t += 1 / 30; } for (const e of o.events ?? []) { world.onEvent(e); } if (o.events) for (let i = 0; i < (o.q ?? 6); i++) { world.update(1 / 30, t, s, cx, cz); t += 1 / 30; }
  stage.focus(cx, cz - d * 0.06, d * 0.78); const T0 = performance.now(); stage.r.info.autoReset = false; stage.r.info.reset(); stage.render(t); const inf = `calls ${stage.r.info.render.calls} tris ${stage.r.info.render.triangles}`; const url = stage.r.domElement.toDataURL('image/jpeg', 0.92);
  return { url, info: `${inf} | ${(performance.now() - T0) | 0} ms` };
};
Object.defineProperty(w, "S", { get: () => ({ stage, world, THREE, hero }) });
w.ready = true;
