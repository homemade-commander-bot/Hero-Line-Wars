// Model/clip contact sheets for art review. Driven by tools/shot.py.
import * as THREE from 'three';
import { decodeModel, decoderReady, type ModelData } from './view/model';
import { ActorSet, newInst } from './view/actors';
import { Animator } from './view/animator';
import { Stage, LOOKS } from './view/stage';
import { CLIPS } from './anim/registry.gen';

const V: Record<string, [number, number, number]> = { front: [0, 10, 1], q: [35, 14, 1], ql: [-35, 14, 1], side: [90, 8, 1], sider: [-90, 8, 1], back: [180, 14, 1], bq: [145, 18, 1], game: [20, 56, 1], gameb: [200, 56, 1], top: [0, 85, 1], face: [16, 6, 0.34], faceq: [-34, 8, 0.36], bust: [22, 8, 0.62], handR: [-25, 20, 0.2], handRi: [70, 15, 0.2], handRb: [-120, 25, 0.2], handL: [25, 20, 0.2], handLi: [-70, 15, 0.2], handLb: [120, 25, 0.2] };
const loadB64 = (s: string) => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u.buffer; };
let stage: Stage | null = null; const cache: Record<string, ModelData> = {};
(window as any).shot = async (o: { model: string; data: string; views?: string[]; clip?: string; times?: number[]; cell?: [number, number]; cols?: number; zoom?: number; cy?: number; look?: string; label?: boolean; scale?: number; lod?: number }) => {
  await decoderReady; const m = cache[o.model + o.data.length] ??= decodeModel(loadB64(o.data)); const [cw, ch] = o.cell ?? [420, 520];
  const cv = document.getElementById('c') as HTMLCanvasElement; if (!stage) { stage = new Stage(cv, { samples: 4, shadow: [1024, 1024], preserve: true }); const g = new THREE.Mesh(new THREE.CircleGeometry(30, 48), new THREE.MeshStandardMaterial({ color: 0x4a4540, roughness: 0.95 })); g.rotation.x = -Math.PI / 2; g.receiveShadow = true; stage.scene.add(g); }
  stage.setLook({ ...LOOKS[o.look ?? 'dawn'], vig: 0.1 }); stage.resize(cw, ch, 1);
  ActorSet.full = !o.lod; const set = new ActorSet(m, 1, 1); if (o.lod) set.geo.setIndex(new THREE.BufferAttribute([m.idx, ...(m.lods ?? [])][o.lod], 1)); stage.scene.add(set.mesh); const clips = CLIPS[o.model] ?? { idle: { dur: 1, loop: true, fn: () => {} } }, an = new Animator(m, clips); an.time = 3;
  const views = o.views ?? ['front', 'q', 'side', 'back', 'game'], times = o.times ?? [0]; const n = views.length * times.length, cols = o.cols ?? (times.length > 1 ? times.length : views.length), rows = Math.ceil(n / cols);
  const out = document.createElement('canvas'); out.width = cols * cw; out.height = rows * ch; const cx = out.getContext('2d')!; const H = m.height, zoom = o.zoom ?? 1; let i = 0;
  const seq: number[] = times; let k = 0;
  const frames: Float32Array[] = []; { const c = clips[o.clip ?? 'idle'] ?? (o.clip ? undefined : clips.idle ?? Object.values(clips)[0]); if (!c) throw new Error('no clip ' + o.clip); const loopish = c.loop; if (loopish) an.setBase(o.clip ?? 'idle'); else { an.setBase('idle'); an.update(0.4, set.data, 0); an.play(o.clip!, undefined, 0.001); } for (let s = 0; s < 30; s++) if (loopish) an.update(1 / 30, set.data, 0); if (loopish) an.base[0].t = 0; let t = 0; for (const q of seq) { const tgt = q * c.dur; while (t < tgt - 1e-6) { const d = Math.min(1 / 60, tgt - t); an.update(d, set.data, 0); t += d; } if (tgt === 0) an.update(0.0001, set.data, 0); frames.push(set.data.slice()); k++; } }
  for (const v of views) for (let f = 0; f < times.length; f++) {
    set.data.set(frames[f]); set.pose.needsUpdate = true; set.begin(); const I = newInst(); I.scale = o.scale ?? 1; set.add(I); set.end();
    const [yaw, pit, zz] = V[v] ?? V.front, hand = v.startsWith('hand'), face = v.startsWith('face') || v === 'bust' || hand, a = yaw * Math.PI / 180, b = pit * Math.PI / 180; let hb: number[] = m.bones[m.bi['head'] ?? 0]?.pos ?? [0, H * 0.8, 0]; if (hand) { const i = m.bi['hand.' + v[4]], q = m.bones[i].pos, M = set.data, o = i * 12; hb = [0, 1, 2].map(r => M[o + r * 4] * q[0] + M[o + r * 4 + 1] * q[1] + M[o + r * 4 + 2] * q[2] + M[o + r * 4 + 3]); hb[1] -= H * 0.075; } const cyy = o.cy ?? (face ? hb[1] + H * 0.045 : H * 0.5), dist = (H * 2.35 * zz) / zoom / Math.min(1, cw / ch * 1.25);
    stage.cam.fov = 30; stage.cam.position.set(Math.sin(a) * Math.cos(b) * dist + (face ? hb[0] : 0), cyy + Math.sin(b) * dist, Math.cos(a) * Math.cos(b) * dist + (face ? hb[2] : 0)); stage.cam.lookAt(face ? hb[0] : 0, cyy, face ? hb[2] : 0); stage.cam.near = 0.1; stage.cam.updateProjectionMatrix(); stage.focus(0, 0, H * 1.6); stage.render(3 + f * 0.1);
    const X = (i % cols) * cw, Y = Math.floor(i / cols) * ch; cx.drawImage(cv, X, Y); if (o.label !== false) { cx.fillStyle = 'rgba(0,0,0,.55)'; cx.fillRect(X, Y, 150, 18); cx.fillStyle = '#fff'; cx.font = '12px monospace'; cx.fillText(`${v}${times.length > 1 ? ' ' + (o.clip ?? '') + ' t=' + times[f].toFixed(2) : o.clip ? ' ' + o.clip : ''}`, X + 5, Y + 13); } i++;
  }
  stage.scene.remove(set.mesh); set.dispose(); return out.toDataURL('image/jpeg', 0.88);
};
(window as any).ready = true;
