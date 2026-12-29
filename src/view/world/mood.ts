// Light and colour of the whole scene: golden dawn over Dawnhold, violet dusk over Duskreach, blood moon during the Clash, long twilight late in the match.
import * as THREE from 'three';
import { forgetEnv, LOOKS, type Look, type Stage } from '../stage';
import { shared } from '../actors';
import { env } from './env';
import type { SkyId } from '../../data/skies';

const C = (l: Look) => ({ l, sun: new THREE.Color(l.sun), sky: new THREE.Color(l.sky), gr: new THREE.Color(l.ground), fog: new THREE.Color(l.fog), rim: new THREE.Color(l.rim), dir: new THREE.Vector3(...l.sunDir).normalize() });
type Mix = ReturnType<typeof C>;
/** which sky hangs over the Vale. night: lanterns, stars and fireflies; snow, wet: what lies on the ground; fair: petals and shafts of sun; cloud: strength of the shadows clouds draw */
export const SKIES: Record<SkyId, { a: string; b: string; night: number; snow: number; wet: number; fair: number; cloud: number; mist: number[][] }> = {
  gold: { a: 'valeDawn', b: 'valeDusk', night: 0, snow: 0, wet: 0, fair: 1, cloud: 0.55, mist: [[0.10, 0.125, 0.19], [0.085, 0.065, 0.115]] },
  moon: { a: 'moonDawn', b: 'moonDusk', night: 0.78, snow: 0, wet: 0, fair: 0.5, cloud: 0.45, mist: [[0.045, 0.06, 0.135], [0.055, 0.04, 0.11]] },
  storm: { a: 'stormDawn', b: 'stormDusk', night: 0.3, snow: 0, wet: 1, fair: 0, cloud: 0.2, mist: [[0.10, 0.125, 0.155], [0.10, 0.095, 0.13]] },
  snow: { a: 'snowDawn', b: 'snowDusk', night: 0.12, snow: 1, wet: 0, fair: 0, cloud: 0.4, mist: [[0.22, 0.27, 0.36], [0.19, 0.17, 0.27]] },
};
const WHITE = new THREE.Color(0xe4ecff);
const NUM = ['sunI', 'ambI', 'envI', 'fogD', 'exposure', 'bloom', 'sat', 'vig'] as const;
export class Mood {
  private a = C(LOOKS.valeDawn); private b = C(LOOKS.valeDusk); private c = C(LOOKS.valeClash); private n = C(LOOKS.valeNight); private h = C(LOOKS.valeStage); private o: Mix; envs: THREE.Texture[] = []; private side = -1; /** 1 = lightning, right now */ flash = 0; sky: SkyId = 'gold'; private night = 0; private mist = [[0.10, 0.125, 0.19], [0.085, 0.065, 0.115], [0.12, 0.03, 0.035], [0.035, 0.04, 0.10]].map(v => new THREE.Color(v[0], v[1], v[2]));
  constructor(public stage: Stage) { this.o = C({ ...LOOKS.valeDawn, lift: [0, 0, 0], gain: [1, 1, 1] }); for (const k of ['valeDusk', 'valeDawn']) { stage.scene.environment = null; stage.setLook(LOOKS[k]); if (stage.scene.environment) this.envs.unshift(stage.scene.environment); } stage.look = this.o.l; }
  /** another sky: two looks, their reflections, and what the weather leaves behind */
  set(id: SkyId) {
    const S = SKIES[id]; if (id !== this.sky) { this.sky = id; this.a = C(LOOKS[S.a]); this.b = C(LOOKS[S.b]); const st = this.stage, o = st.look; for (const e of this.envs) forgetEnv(e); this.envs = []; for (const k of [S.b, S.a]) { st.scene.environment = null; st.setLook(LOOKS[k]); if (st.scene.environment) this.envs.unshift(st.scene.environment); } st.look = o; this.side = -1; }
    this.night = S.night; env.uSnow.value = S.snow; env.uWet.value = S.wet; env.uFair.value = S.fair; env.uCloud.value.z = S.cloud; for (let i = 0; i < 2; i++) this.mist[i].setRGB(S.mist[i][0], S.mist[i][1], S.mist[i][2]);
  }
  private mix(t: Mix, w: number) { if (w <= 0) return; const o = this.o; o.sun.lerp(t.sun, w); o.sky.lerp(t.sky, w); o.gr.lerp(t.gr, w); o.fog.lerp(t.fog, w); o.rim.lerp(t.rim, w); o.dir.lerp(t.dir, w); for (const k of NUM) o.l[k] += (t.l[k] - o.l[k]) * w; for (let i = 0; i < 3; i++) { o.l.lift[i] += (t.l.lift[i] - o.l.lift[i]) * w; o.l.gain[i] += (t.l.gain[i] - o.l.gain[i]) * w; } }
  /** stage = 1 while a champion is being chosen: neutral light on the figure, the red of the arena stays in its runes */
  update(camX: number, clash: number, twilight: number, dusk: { v: number }, stage = 0) {
    const s = this.stage, o = this.o, d = Math.max(0, Math.min(1, camX / 14 + 0.5)); dusk.v = d * d * (3 - 2 * d); o.sun.copy(this.a.sun); o.sky.copy(this.a.sky); o.gr.copy(this.a.gr); o.fog.copy(this.a.fog); o.rim.copy(this.a.rim); o.dir.copy(this.a.dir); for (const k of NUM) o.l[k] = this.a.l[k]; for (let i = 0; i < 3; i++) { o.l.lift[i] = this.a.l.lift[i]; o.l.gain[i] = this.a.l.gain[i]; }
    this.mix(this.b, dusk.v); const tw = 1 - Math.exp(-twilight * 0.42); this.mix(this.n, tw * 0.8); this.mix(this.c, clash * (1 - tw * 0.35) * (1 - stage)); this.mix(this.h, stage); o.dir.normalize();
    const fl = this.flash * this.flash; if (fl > 0.001) { o.sun.lerp(WHITE, fl * 0.7); o.sky.lerp(WHITE, fl * 0.5); o.l.sunI += fl * 5; o.l.ambI += fl * 1.2; }
    s.sun.color.copy(o.sun); s.sun.intensity = o.l.sunI; s.hemi.color.copy(o.sky); s.hemi.groundColor.copy(o.gr); s.hemi.intensity = o.l.ambI; const f = s.scene.fog as THREE.FogExp2; f.color.copy(o.fog); f.density = o.l.fogD; s.r.setClearColor(o.fog, 1); s.scene.environmentIntensity = o.l.envI;
    shared.uRim.value.copy(o.rim).multiplyScalar(1.15); shared.uKeyDir.value.copy(o.dir); const u = (s as any).comp.uniforms; u.lift.value.fromArray(o.l.lift); u.gain.value.fromArray(o.l.gain); u.sat.value = o.l.sat; u.vig.value = o.l.vig;
    const e = dusk.v > 0.5 ? 1 : 0; if (e !== this.side) { this.side = e; s.scene.environment = this.envs[e] ?? null; }
    const m = env.uMist.value, M = this.mist; for (let i = 0; i < 2; i++) m[i].copy(M[i]).lerp(M[3], tw * 0.75).lerp(M[2], clash * 0.45 * (1 - stage));
    const nt = Math.max(tw, this.night * (1 - stage * 0.6)); env.uNight.value = nt; env.uTorch.value = 1 + nt * 0.55 + clash * 0.08 * (1 - stage); env.uClash.value = clash * (1 - 0.45 * stage); env.uLavaI.value = 1 + clash * 0.35 + tw * 0.15; shared.uLava.value.z = 0.55 * (1 + clash * 0.7 + tw * 0.2) * (1 - 0.85 * stage);
  }
}
