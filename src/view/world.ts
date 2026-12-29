// The Sundered Vale: two causeway lanes, the magma chasm and its Clash arena, two keeps, two gates and everything that lives around them.
// GameView only needs update() every frame and onEvent() for every game event; keep tier, damage, last stand, siege, clash and twilight all arrive through WorldState.
import * as THREE from 'three';
import { LOOKS, type Stage } from './stage';
import type { ModelData } from './model';
import type { GameEvent } from '../types';
import { detailTexture } from './detail';
import { shared } from './actors';
import { lamps, type Lamp } from './lamps';
import { STILL } from './shade';
import { drawnBySoftware } from './soft';
import { FOUNT_Z, LANE, SPAWN_Z, mx, mz } from './space';
import { env } from './world/env';
import { noiseTexture, seedRandom } from './world/bake';
import { paintNearFirst, Strips } from './world/order';
import { bakeLane, LANE_CX, LANE_W, LANE_Z0, LANE_Z1, type LaneTex } from './world/lanebake';
import { bakeTiles } from './world/tiles';
import { grade } from './world/env';
import { Ground, LightMap, PlainGround } from './world/ground';
import { Batch, propDepth, propMaterial, propUniforms } from './world/props';
import { ArenaFloor, lava } from './world/chasm';
import { landModel } from './world/land';
import { Layout, HALF, rng, type Region } from './world/layout';
import { ballMaterial, Balls, Cards, CELL, floraAtlas, floraMaterials } from './world/flora';
import { Crows, Fires, mist, motes, portals, waters, weather } from './world/air';
import { Fort, Gate } from './world/forts';
import { Mood } from './world/mood';
import type { SkyId } from '../data/skies';

export interface WorldState {
  t: number;                                   // game time
  castle: { hp: number; keep: 1 | 2 | 3; lastStand: boolean; siege: boolean }[]; // hp 0..1
  clash: number;                               // 0 normal .. 1 arena active (blend)
  stage?: number;                              // 1 = a champion is being chosen
  drumIn: number;                              // seconds until the next War Drum
  twilight: number;                            // 0..n
}
/** every sculpt the world asks for; a missing one is skipped with a warning */
export const WORLD_MODELS = ['env_arena', 'env_banner_d', 'env_banner_k', 'env_bones', 'env_brazier', 'env_bridge', 'env_cart', 'env_cliff', 'env_column', 'env_crystal', 'env_fountain', 'env_gate', 'env_lantern', 'env_link', 'env_post_d', 'env_post_k', 'env_relics', 'env_rock0', 'env_rock1', 'env_rock2', 'env_rubble', 'env_shelf0', 'env_shelf1', 'env_shroom', 'env_spire', 'env_statue_d', 'env_statue_k', 'env_supplies', 'env_tent', 'env_thorn0', 'env_thorn1', 'env_torch_d', 'env_torch_k', 'env_tree_d0', 'env_tree_d1', 'env_tree_k0', 'env_tree_k1', 'env_tree_d2', 'env_tree_k2', 'env_wall_d0', 'env_wall_d1', 'env_wall_d2', 'env_wall_k0', 'env_wall_k1', 'env_wall_k2', 'keep_d', 'keep_k'];
interface Spot { x: number; y: number; z: number; r: number; g: number; b: number; i: number; d: number }

export class World {
  group = new THREE.Group(); ground: (Ground | PlainGround)[] = []; arena: ArenaFloor; layout = new Layout(); mood: Mood; forts: Fort[] = []; gates: Gate[] = []; fires = new Fires(); private dusk = { v: 0 }; private portal: any; private mote: any; private crows: Crows; private spots: Spot[] = []; private lamps: { l: Lamp; s: Spot | null; want: Spot | null }[] = []; private pick = 0; private flash = 0; private air: { mesh: THREE.Mesh; u: any }; private falls = false; private bolt = 6; /** thunder: seconds until it is heard, and how loud */ onThunder: ((delay: number, gain: number) => void) | null = null; private strips: Strips[] = []; private fr = new THREE.Frustum(); private pm = new THREE.Matrix4();
  prof: string[] = [];
  constructor(public stage: Stage, public model: (name: string) => ModelData, public quality: 0 | 1 | 2) {
    const r = stage.r, G = this.group, L = this.layout; let t0 = performance.now(); const lap = (n: string) => { const t = performance.now(); this.prof.push(`${n} ${Math.round(t - t0)}`); t0 = t; }; stage.scene.add(G); G.matrixAutoUpdate = false; grade.q = quality; if (quality) shared.uDetail.value ??= detailTexture(); env.uNoise.value = noiseTexture(); if (drawnBySoftware()) env.uNoise.value.minFilter = THREE.LinearMipmapNearestFilter; /* half the reading for the processor */ seedRandom(); if (quality) env.uTiles.value = bakeTiles(r, 512); this.mood = new Mood(stage); lap('tex');
    const has = (n: string) => { const m = model(n); if (!m) console.warn('world: no model', n); return m; };
    // ground
    const lanes: LaneTex[] = []; for (const l of [0, 1] as const) { const t = bakeLane(r, l, [1024, 2048, 3072][quality]); lanes.push(t); const g = quality ? new Ground(l, t, this.light(l).texture(), quality > 1) : new PlainGround(l, t, this.light(l)); if (l) g.u.uGateCol.value.setRGB(0.12, 0.42, 1); else g.u.uGateCol.value.setRGB(1, 0.16, 0.07); this.ground.push(g); G.add(g.mesh); }
    this.arena = new ArenaFloor(r, [512, 1024, 1536][quality]); G.add(this.arena.mesh, lava()); lap('ground');
    // solid things, one mesh per region
    for (const l of [0, 1]) L.fires.push({ x: LANE_CX[l], y: 3.2, z: SPAWN_Z + 1.2, r: 9, k: 1.3, ch: 1 });
    const mat = propMaterial(), dep = propDepth(), land = [landModel(0, [2, 1.4, 1][quality]), landModel(1, [2, 1.4, 1][quality])]; for (const k of Object.keys(L.at) as Region[]) for (const side of k === 'far' ? [0, 1] : [-1]) { const b = new Batch(n => (n[0] === '#' ? land[+n[1]] : model(n)), L.fires, Math.min(2, 2 - quality + (k === 'far' ? 1 : 0))); for (const p of L.at[k]) if ((side < 0 || p.x >= 0 === (side === 1)) && has(p.m)) b.add(p); if (k === 'far') b.add({ m: '#' + side, x: 0, z: 0, bio: side as 0 | 1, moss: 1 }); if (b.empty) continue; const m = b.build(side < 0 ? k : k + side); m.material = mat; m.customDepthMaterial = dep; if (k === 'far' || k === 'deep') m.castShadow = false; G.add(m); }
    lap('batch');
    // fire and light
    for (const f of L.flames) { this.fires.fire(f.x, f.y, f.z, f.s, 1, { big: f.kind > 0, smoke: f.kind === 1 ? 1 : 0 }); this.spots.push({ x: f.x, y: f.y + 0.6, z: f.z, r: 1, g: 0.5, b: 0.18, i: f.s > 0.5 ? 7 : 4, d: 8.5 }); }
    for (const l of [0, 1] as const) { const x = l ? LANE[1].x1 - 2.1 : LANE[0].x0 + 2.1; for (let i = 0; i < 9; i++) this.fires.add(4, x, 0.5, FOUNT_Z, 0.07 + (i % 3) * 0.025, 1, 0.35, 1, 0.9); this.fires.add(2, x, 0.9, FOUNT_Z, 2.3, 0.22, 0.2, 0.9, 0.85); this.spots.push({ x, y: 1.8, z: FOUNT_Z, r: 0.3, g: 0.95, b: 0.9, i: 11, d: 7 }, { x: LANE_CX[l], y: 3, z: SPAWN_Z + 1.8, r: l ? 0.2 : 1, g: l ? 0.5 : 0.2, b: l ? 1 : 0.1, i: 14, d: 13 }); }
    for (const l of [0, 1] as const) { const k = has(l ? 'keep_k' : 'keep_d'), g = has('env_gate'); if (k) { const f = new Fort(l, k, L.fires, this.fires); this.forts.push(f); G.add(f.mesh); } if (g) { const q = new Gate(l, g, L.fires); this.gates.push(q); G.add(q.mesh); } }
    lap('forts'); this.flora(lanes, has); lap('flora'); this.portal = portals(); this.mote = motes([160, 380, 620][quality]); this.air = weather(drawnBySoftware() ? 180 : [360, 900, 1500][quality]); this.air.mesh.visible = false; this.crows = new Crows(L.perch); G.add(this.portal.mesh, waters(), this.crows.mesh, this.fires.build(), this.mote.mesh, this.air.mesh); if (quality) G.add(mist()); paintNearFirst(G); G.traverse(o => { const m = o as THREE.Mesh; if (m.castShadow) m.layers.enable(STILL); if (/^(out|in|mid|far|deep|crown|grass)/.test(m.name)) this.strips.push(new Strips(m)); }); lap('order');
    for (const l of lamps.make([0, 3, 4][quality], 1.7)) this.lamps.push({ l, s: null, want: null });
  }
  /** gold = the evening it always was, moon, storm with rain and lightning, snow */
  setSky(id: SkyId) { this.mood.set(id); this.falls = id === 'storm' || id === 'snow'; this.air.u.uRain.value = id === 'storm' ? 1 : 0; this.bolt = 5; }
  /** which scenery a camera (ours, or the sun's) can see at all */
  look(cam: THREE.Camera | null) { if (!cam) { for (const s of this.strips) s.all(); return; } this.fr.setFromProjectionMatrix(this.pm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); for (const s of this.strips) s.look(this.fr); }
  /** firelight and contact shade painted into each lane */
  private light(l: 0 | 1) {
    const m = new LightMap(l), cx = LANE_CX[l], o = l ? 1 : -1; for (const f of this.layout.flames) if (f.kind < 2 && f.x < 0 === (l === 0)) m.blob(0, f.x, f.z, f.s < 0.5 ? 3.6 : f.kind ? 6.4 : 5.6, f.s < 0.5 ? 0.16 : f.kind ? 0.34 : 0.3);
    m.wallX(cx + HALF * o, 1.7, 0.55); m.wallX(cx - HALF * o, 1.5, 0.5); m.wallZ(18.6, 1.6, 0.5); const fx = l ? LANE[1].x1 - 2.1 : LANE[0].x0 + 2.1; m.blob(3, fx, FOUNT_Z, 2.3, 0.6); m.blob(1, fx, FOUNT_Z, 4.4, 0.55); m.blob(2, cx, SPAWN_Z + 0.8, 9.5, 0.75, 0.85, 1); for (const a of [-4.6, 4.6]) m.blob(3, cx + a, SPAWN_Z, 2.2, 0.55); return m;
  }
  private flora(lanes: LaneTex[], has: (n: string) => ModelData) {
    const leaf = floraAtlas(), { mat, dep } = floraMaterials(leaf), L = this.layout, q = this.quality;
    const PINK = [[0.50, 0.30, 0.38], [0.60, 0.40, 0.45], [0.66, 0.48, 0.50], [0.72, 0.57, 0.56]], GREEN = [[0.24, 0.31, 0.15], [0.31, 0.37, 0.17], [0.38, 0.41, 0.19]], RED = [[0.33, 0.09, 0.14], [0.40, 0.12, 0.15], [0.48, 0.18, 0.14]]; // from the shaded underside of a crown to its sunny top
    let leafy: THREE.Material | null = null; for (const l of [0, 1] as const) {
      const balls = drawnBySoftware() && !q ? new Balls() : null, crown = new Cards(), low = new Cards(), R = rng(l ? 41 : 14), m4 = new THREE.Matrix4(), v = new THREE.Vector3();
      for (const t of L.trees) { if (t.l !== l) continue; const md = has(t.m); if (!md) continue; m4.makeRotationY(t.yaw); for (const c of md.info.clumps as number[][]) { v.set(c[0], c[1], c[2]).applyMatrix4(m4).multiplyScalar(t.s); if (balls) { if (!l) balls.clump(t.x + v.x, t.y + v.y, t.z + v.z, c[3] * t.s * 1.12, t.green ? GREEN : PINK, R); else for (let i = 0; i < 4; i++) { const a = R() * 6.28, d = c[3] * t.s * (0.35 + 0.75 * R()); balls.add(t.x + v.x + Math.cos(a) * d, t.y + v.y + (R() - 0.4) * c[3] * t.s, t.z + v.z + Math.sin(a) * d, (0.1 + 0.09 * R()) * t.s, RED, R); } } else if (l) crown.canopy(t.x + v.x, t.y + v.y, t.z + v.z, c[3] * t.s * 1.15, t.far ? 4 : q ? 8 : 5, CELL.dead, RED, R, 0.46 * t.s); else crown.canopy(t.x + v.x, t.y + v.y, t.z + v.z, c[3] * t.s * 1.2, t.far ? 9 : q ? 21 : 12, t.green ? CELL.leaf : CELL.blossom, t.green ? GREEN : PINK, R, (t.far ? 0.72 : 0.5) * t.s * (q ? 1 : 1.25)); } }
      const GC = l ? [[0.34, 0.24, 0.30], [0.30, 0.22, 0.29], [0.38, 0.27, 0.30]] : [[0.26, 0.32, 0.15], [0.29, 0.35, 0.16], [0.33, 0.36, 0.18]], pick = () => GC[Math.floor(R() * 3)], gc = l ? CELL.heather : CELL.grass; const T = lanes[l], o = l ? 1 : -1;
      if (q) { // grass on the lane's shoulders, wherever the painting says turf grows; never on the road
        for (let i = 0, n = 0; i < 9000 && n < (q === 2 ? 620 : 380); i++) { const a = (R() * 2 - 1) * 8.75, z = LANE_Z0 + 5 + R() * (LANE_Z1 - LANE_Z0 - 7); if (Math.abs(a) < 4.6 + R() * 3.6) continue; const u = Math.floor((a * o + LANE_W / 2) / LANE_W * T.pw), w = Math.floor((z - LANE_Z0) / (LANE_Z1 - LANE_Z0) * T.ph), k = (w * T.pw + u) * 4, g = T.plan[k + 1] / 255; if (g < 0.5 + R() * 0.35 || T.plan[k + 2] < 90 || T.plan[k + 3] > 60) continue; low.tuft(LANE_CX[l] + a * o, -0.02, z, 0.17 + 0.15 * R() * g, 0.17 + 0.07 * R(), !l && R() < 0.07 ? CELL.flower : gc, pick(), R, q === 2 ? 3 : 2); n++; }
        for (const p of L.patches) if (p.l === l) for (let i = 0; i < p.n * (q === 2 ? 1.4 : 0.9); i++) { const a = R() * 6.28, e = Math.sqrt(R()); const f = R(); low.tuft(p.x + Math.cos(a) * e * p.rx, p.y - 0.05, p.z + Math.sin(a) * e * p.rz, f < 0.12 ? 0.8 : 0.3 + 0.3 * R(), f < 0.12 ? 0.5 : 0.28, f < 0.12 ? (l ? CELL.heather : CELL.fern) : !l && f < 0.2 ? CELL.flower : gc, pick(), R, 3); } }
      const n = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(); for (const w of L.vines) if (w[3] === l) for (let i = 0; i < 2; i++) { n.set(-o, 0.4, 0).normalize(); a.set(0, 0, 0.62 + R() * 0.3); b.set(0, 0.8 + R() * 0.5, 0); low.quad(w[0] - o * (0.06 + i * 0.12), w[1] - 0.6, w[2] + (R() - 0.5), a, b, n, l ? CELL.dead : CELL.vine, l ? RED[i] : GREEN[i], 0.35, true, R(), 0.7); }
      this.group.add(balls ? balls.build('crown' + l, (leafy ??= ballMaterial())) : crown.build('crown' + l, mat, dep)); if (low.n) this.group.add(low.build('grass' + l, mat, null));
    }
    for (const g of this.ground) if (g instanceof PlainGround) g.settle(this.stage.r, this.group.children.filter(o => /^(out|in|mid|crown|keep|env_gate)/.test(o.name)) as THREE.Mesh[], leafy ? null : leaf, new THREE.Vector3(...LOOKS[g.lane ? 'valeDusk' : 'valeDawn'].sunDir).normalize());
  }
  /** called every frame; camX/camZ = ground point the camera looks at */
  update(dt: number, time: number, s: WorldState, camX: number, camZ: number) {
    env.uTime.value = time; this.mood.update(camX, s.clash, s.twilight, this.dusk, s.stage ?? 0); const f = env.uFlick.value; f.x = 0.92 + 0.05 * Math.sin(time * 7.3) + 0.04 * Math.sin(time * 12.7 + 1); f.y = 0.9 + 0.1 * Math.sin(time * 1.4); f.z = 0.85 + 0.15 * Math.sin(time * 0.8); const c = env.uCloud.value; c.x = time * 0.0021; c.y = -time * 0.0013; this.flash = Math.max(0, this.flash - dt * 1.4); this.arena.u.uFlare.value = this.flash;
    const pg = this.portal.u.uGate.value as THREE.Vector4, ax = propUniforms.uAuxI.value as THREE.Vector4; for (const g of this.gates) { g.update(dt, time, s.drumIn); const k = g.charge, fl = g.flare * g.flare; if (g.side) { pg.y = k; pg.w = fl; ax.y = 0.13 + k * 0.36 + fl * 2.2; } else { pg.x = k; pg.z = fl; ax.x = 0.13 + k * 0.36 + fl * 2.2; } const u = this.ground[g.side].u.uCharge.value; u.x = -0.3 + k * 0.42; u.y = fl * 0.5; }
    for (const k of this.forts) { const q = s.castle[k.side]; if (q) { k.update(dt, time, q.hp, q.keep, q.lastStand, q.siege); if (k.moves && Math.abs(LANE_CX[k.side] - camX) < 30) this.stage.shade.soon(); } } this.mote.u.uCam.value.set(camX, camZ); this.lights(dt, camX, camZ);
    this.air.mesh.visible = this.falls && !(s.stage! > 0.5) /* nothing falls between you and a champion you are looking at */; this.air.u.uCam.value.set(camX, camZ); const M = this.mood; M.flash = Math.max(0, M.flash - dt * 3.2); if (M.sky === 'storm' && this.falls && this.air.mesh.visible) { this.bolt -= dt; if (this.bolt <= 0) { if (M.flash > 0) this.bolt = 7 + Math.random() * 13; else { this.bolt = 0.09 + Math.random() * 0.08; const near = Math.random(); this.onThunder?.(0.3 + 2.4 * (1 - near), 0.35 + 0.5 * near); } M.flash = 0.55 + Math.random() * 0.45; } } // two quick strokes, then a pause
  }
  /** a few real point lights hop to the fires nearest the camera, so characters catch their glow */
  private lights(dt: number, x: number, z: number) {
    this.pick -= dt; if (this.pick <= 0) { this.pick = 0.3; for (const s of this.lamps) s.want = null; for (const a of this.lamps) { let best: Spot | null = null, bd = 17; for (const p of this.spots) { let used = false; for (const b of this.lamps) if (b.want === p) used = true; if (used) continue; const d = Math.hypot(p.x - x, (p.z - z + 1.5) * 1.15); if (d < bd) { bd = d; best = p; } } a.want = best; } for (const a of this.lamps) if (a.s && a.want !== a.s) for (const b of this.lamps) if (b.want === a.s) { b.want = a.want; a.want = a.s; } }
    for (const a of this.lamps) { const goal = a.s && a.s === a.want ? a.s.i * env.uTorch.value * env.uFlick.value.x : 0; a.l.intensity += (goal - a.l.intensity) * Math.min(1, dt * 6); if (a.s !== a.want && a.l.intensity < 0.3) { a.s = a.want; if (a.s) { a.l.position.set(a.s.x, a.s.y, a.s.z); a.l.color.setRGB(a.s.r, a.s.g, a.s.b); a.l.distance = a.s.d; } } }
  }
  /** gate flares on 'march', drum beats, castle hits, breaches, upgrades, the losing keep falling */
  onEvent(e: GameEvent) {
    switch (e.t) {
      case 'march': { const g = this.gates.find(q => q.side === e.lane); if (g) g.flare = e.levy ? 0.55 : 1; this.crows.startle(LANE_CX[e.lane], SPAWN_Z, 13); break; }
      case 'drum': for (const f of this.forts) f.drum(); break;
      case 'castleHit': this.forts.find(f => f.side === e.team)?.hit(e.amount); break;
      case 'bossBreach': this.forts.find(f => f.side === e.team)?.hit(260); this.crows.startle(LANE_CX[e.team], 10, 24); break;
      case 'upgrade': case 'repair': this.forts.find(f => f.side === e.team)?.flash(e.t === 'upgrade' ? 1.4 : 0.6); break;
      case 'bossSpawn': this.crows.startle(LANE_CX[e.lane], 0, 40); break;
      case 'impact': if (e.r > 90) this.crows.startle(mx(e.pos.x), mz(e.pos.y), 7); break;
      case 'clashStart': case 'clashEnd': this.flash = 1; this.crows.startle(0, 0, 30); break;
      case 'win': this.forts.find(f => f.side !== e.team)?.collapse(); break;
    }
  }
}
