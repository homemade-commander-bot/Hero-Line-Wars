// What a blow does to a body, and to the air and the ground around it. How hard it was is decided in src/feel.ts; the camera's part is in gameview.ts.
// Only the drawing moves here. The rules never wait: a champion whose blow "sticks" for a moment can already walk on.
import type { Fx, V3 } from '../vfx/kit';
import { dust, rubble, shock } from '../vfx/common';

/** A struck body stands still for a few hundredths of a second, shivering; then it gives way and finds its feet. A striking one leans into the blow and stays there as long as the blow sticks */
export class Jolt {
  /** offset in metres and lean in radians, to be added to where and how the figure is drawn */ x = 0; z = 0; pitch = 0; roll = 0; hold = 0;
  private live = false; private px = 0; private pz = 0; private vx = 0; private vz = 0; private dx = 0; private dz = 0; private shiver = 0; private w = 16; private lean = 1; private t = 0; private T = 0; private far = 0;
  /** (dx, dz) = where the blow goes, far = how far the body gives way in metres, hold = seconds of standstill, stiff = how fast it is back */
  hit(dx: number, dz: number, far: number, hold: number, stiff = 15, lean = 1.25) { this.live = true; this.T = 0; this.dx = dx; this.dz = dz; this.w = stiff; this.lean = lean; this.hold = Math.max(this.hold, hold); this.shiver = hold ? Math.min(0.075, 0.022 + far * 0.16) : 0; const v = far * stiff * Math.E; this.vx = this.vx * 0.25 + dx * v; this.vz = this.vz * 0.25 + dz * v; }
  /** a step into the blow that lands in `sec` seconds: a little back first, then forward */
  lunge(sec: number, far: number) { this.live = true; this.t = 0; this.T = sec; this.far = far; this.lean = 0.5; this.w = 11; this.vx = this.vz = this.px = this.pz = 0; }
  /** the blow has landed: stay */
  stick(sec: number) { this.live = true; this.hold = Math.max(this.hold, sec); this.shiver = 0; }
  /** true while the body stands still */
  step(dt: number, yaw: number): boolean {
    if (!this.live) return false; const still = this.hold > 0; let sh = 0, sx = Math.sin(yaw), cz = Math.cos(yaw);
    if (still) { this.hold -= dt; sh = Math.sin(this.hold * 210) * this.shiver; }
    else if (this.T) { this.t += dt; const u = this.t / this.T; if (u >= 1.6) { this.T = 0; this.vx = this.vz = 0; } else { const k = this.far * (u < 0.5 ? -0.25 * Math.sin(Math.PI * u * 2) : u < 1 ? (u * 2 - 1) ** 2 : 1); this.px = sx * k; this.pz = cz * k; } }
    else { const w = this.w, e = Math.exp(-w * dt), a = this.vx + w * this.px, b = this.vz + w * this.pz; this.px = (this.px + a * dt) * e; this.pz = (this.pz + b * dt) * e; this.vx = (this.vx - w * a * dt) * e; this.vz = (this.vz - w * b * dt) * e; if (Math.abs(this.px) + Math.abs(this.pz) + (Math.abs(this.vx) + Math.abs(this.vz)) * 0.05 < 0.004) { this.live = false; this.px = this.pz = this.vx = this.vz = 0; } }
    this.x = this.px + this.dx * sh; this.z = this.pz + this.dz * sh; const l = this.lean; this.pitch = (this.px * sx + this.pz * cz) * l; this.roll = -(this.px * cz - this.pz * sx) * l; if (!this.live) this.pitch = this.roll = 0; return still;
  }
}

/** how a weapon meets its target */
type Way = 'cut' | 'smash' | 'pierce' | 'burst';
const WAY: Record<string, { way: Way; c: string; c2: string; /** the arc the weapon draws in the air: reach, width, sweep */ arc?: [number, number, number] }> = {
  baldric: { way: 'cut', c: '#fff4d2', c2: '#7f9fe8', arc: [2.7, 0.72, 2.4] }, gorvana: { way: 'cut', c: '#ffe2a0', c2: '#ff5a1e', arc: [2.8, 0.85, 2.6] }, thrainn: { way: 'smash', c: '#fff0c4', c2: '#ff9a3a' }, joruun: { way: 'smash', c: '#fff6c8', c2: '#5aa8ff' }, tarvek: { way: 'smash', c: '#ffe9b0', c2: '#e08a3a', arc: [2.4, 0.55, 1.9] },
  sylri: { way: 'pierce', c: '#eef4ff', c2: '#9a7cff' }, vyrel: { way: 'cut', c: '#ffffff', c2: '#6affd2', arc: [2.3, 0.48, 2.2] }, korrigan: { way: 'cut', c: '#f4f8c8', c2: '#9acb3a', arc: [1.9, 0.42, 2] }, maelis: { way: 'burst', c: '#e8dcff', c2: '#7a5aff' }, morrigan: { way: 'pierce', c: '#ffe6f0', c2: '#8acb5a' }, seraphine: { way: 'burst', c: '#fff6d8', c2: '#ffb0c8' },
};
/** the arc of a melee weapon, seen from above; it is at its widest when the blow lands */
export function arc(fx: Fx, id: string, at: V3, ang: number, dir: number, mine: boolean) {
  const a = WAY[id]?.arc; if (!a) return; const w = WAY[id]; fx.slash({ at: [at[0], at[1] + 1.05, at[2]], ang, r: a[0], w: a[1] * (mine ? 1 : 0.75), arc: a[2], dir, tilt: 0.32 * dir, dur: 0.075, life: mine ? 0.22 : 0.17, color: w.c, color2: w.c2, hdr: mine ? 3.4 : 1.7, a: mine ? 1 : 0.55 });
}
/** something leaves the hand, the bow or the staff */
export function release(fx: Fx, id: string, at: V3, ang: number) { const w = WAY[id] ?? WAY.sylri, d: V3 = [Math.sin(ang), 0.05, Math.cos(ang)], p: V3 = [at[0] + d[0] * 0.75, at[1] + 1.15, at[2] + d[2] * 0.75]; fx.burst({ at: p, front: 1.1, n: 1, sprite: 'star', color: '#ffffff', color2: w.c2, size: 1.05, end: 0.2, life: 0.1, hdr: 2.6 }); fx.burst({ at: p, front: 1.1, n: 5, sprite: 'streak', color: w.c, color2: w.c2, dir: d, cone: 34, vel: [6, 13], life: [0.07, 0.14], size: [0.06, 0.1], stretch: 0.05, hdr: 2.2 }); }
/** the moment a basic attack lands: a flash on the spot, sparks that fly on the way the blow went, and the ground under it. k = 0..1 how hard, d = direction, full = the one it was meant for (whoever else it catches gets the sparks alone) */
export function contact(fx: Fx, id: string, at: V3, d: V3, k: number, mine: boolean, full: boolean, crit: boolean, light: boolean) {
  const w = WAY[id] ?? WAY.baldric, s = (!mine ? 0.6 : full ? 1 : 0.7) * (1 + k * 0.7 + (crit ? 0.35 : 0)), on: V3 = [d[0], 0.22, d[2]], floor: V3 = [at[0], 0, at[2]];
  fx.burst({ at, front: 1.1, n: 1, sprite: 'star', color: '#fffaf0', color2: w.c, size: 1.35 * s, end: 0.25, life: mine ? 0.13 : 0.09, hdr: 2.8 }); if (full && mine) fx.burst({ at, front: 1.1, n: 1, sprite: 'glow', color: w.c2, size: 1.8 * s, end: 0.5, life: 0.14, hdr: 1.5, a: 0.6 });
  fx.burst({ at, front: 1.1, n: (!mine ? 3 : full ? 8 + k * 8 : 4), sprite: 'streak', color: w.c, color2: w.c2, dir: on, cone: w.way === 'pierce' ? 26 : w.way === 'cut' ? 58 : 95, vel: [8, 15 + k * 7], life: [0.09, 0.2], size: [0.07, 0.13], stretch: 0.055, drag: 3, hdr: 2.4 });
  if (!mine || !full) return;
  if (w.way === 'cut') fx.slash({ at: [at[0] - d[0] * 0.75, at[1], at[2] - d[2] * 0.75], ang: Math.atan2(d[0], d[2]), r: 1.35 * s, w: 0.3 * s, arc: 2.3, tilt: Math.random() * 1.2 - 0.6, dir: Math.random() < 0.5 ? 1 : -1, dur: 0.04, life: 0.16, color: '#ffffff', color2: w.c2, hdr: 2.8 });
  else if (w.way === 'smash') { shock(fx, floor, 1.75 * s, w.c2, { life: 0.24, w: 0.8, hdr: 2.4 }); dust(fx, floor, 0.7 * s, 7); rubble(fx, floor, 3 + k * 6, 4 + k * 3); if (k > 0.45 || crit) fx.decal({ type: 'cracks', at: floor, r: 1.25 * s, life: 1.4, color: w.c2, color2: '#1a1412', add: 0.35, fadeOut: 0.8, yaw: Math.random() * 6 }); }
  else if (w.way === 'pierce') { fx.burst({ at, front: 1.1, n: 2.4, sprite: 'streak', color: '#ffffff', color2: w.c2, dir: on, cone: 7, vel: [15, 24], life: 0.17, size: 0.2 * s, stretch: 0.1, hdr: 3 }); shock(fx, floor, 1.15 * s, w.c2, { life: 0.2, w: 0.8 }); }
  else { fx.solid({ type: 'dome', at: [at[0], at[1] - 0.5, at[2]], scale: [0.25, 0.25, 0.25], scale1: [0.95 * s, 0.85 * s, 0.95 * s], life: 0.18, color: w.c, color2: w.c2, a: 0.6 }); shock(fx, floor, 1.4 * s, w.c2, { life: 0.24 }); }
  if (light) fx.light({ at: [at[0], at[1] + 0.6, at[2]], color: w.c2, i: 15 + 20 * k + (crit ? 14 : 0), r: 7, life: 0.14 });
}
/** one body struck by an ability of yours: a flash in the champion's colours and splinters of light on the way the blow went. k = 0..1 how much of it is gone */
export function struck(fx: Fx, id: string, at: V3, d: [number, number], k: number) {
  const w = WAY[id] ?? WAY.baldric, s = 1 + k * 0.6; fx.burst({ at, front: 1.1, n: 1, sprite: 'star', color: '#ffffff', color2: w.c2, size: 1.5 * s, end: 0.25, life: 0.13, hdr: 2.8 });
  fx.burst({ at, front: 1.1, n: 5 + k * 5, sprite: 'streak', color: w.c, color2: w.c2, dir: [d[0], 0.3, d[1]], cone: 70, vel: [8, 16], life: [0.1, 0.22], size: [0.08, 0.15], stretch: 0.06, drag: 3, hdr: 2.6 }); fx.burst({ at, front: 1.1, n: 3, sprite: 'glow', color: w.c2, vel: [1, 3], up: [0.5, 2], life: [0.2, 0.45], size: [0.16, 0.34], hdr: 1.8 });
}
/** an ability of yours has struck: the ground answers. Its own effect draws the rest, and more rings on top of it would only hide what happened. r = how far the struck stand from the middle */
export function wave(fx: Fx, id: string, at: V3, r: number, k: number, light: boolean) {
  const w = WAY[id] ?? WAY.baldric, R = Math.min(7, r + 1 + k), floor: V3 = [at[0], 0, at[2]]; if (k > 0.2) dust(fx, floor, R * 0.6, 6 + k * 14);
  if (k > 0.45) { rubble(fx, floor, 5 + 16 * k, 4.5 + 4 * k); fx.decal({ type: 'cracks', at: floor, r: R * 0.7, life: 2, color: w.c2, color2: '#1a1412', add: 0.35, fadeOut: 1.2, yaw: Math.random() * 6 }); }
  if (light) fx.light({ at: [at[0], 1.6, at[2]], color: w.c2, i: 20 + 60 * k, r: 8 + 6 * k, life: 0.16 + 0.2 * k });
}
