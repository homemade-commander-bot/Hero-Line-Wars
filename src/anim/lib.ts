// Clip authoring helpers. A clip is a function of time that poses bones. See art/README.md for a walkthrough.
import type { Pose } from '../view/rig';

export interface ClipCtx { time: number; dur: number; speed: number }        // seconds since clip start, clip length, move speed m/s
export interface Clip {
  dur: number; loop?: boolean;
  fn: (p: Pose, t: number, c: ClipCtx) => void;                               // t = 0..1
  hit?: number;                                                              // 0..1 moment the blow lands / spell leaves the hand
  upper?: boolean;                                                           // true: legs keep running while this plays
  stride?: number;                                                           // locomotion: metres covered per loop
}
export type Clips = Record<string, Clip>;
export const clip = (dur: number, fn: Clip['fn'], o: Partial<Clip> = {}): Clip => ({ dur, fn, ...o });

const E: Record<string, (t: number) => number> = {
  lin: t => t, io: t => t * t * (3 - 2 * t), in: t => t * t, out: t => 1 - (1 - t) * (1 - t), in3: t => t * t * t, out3: t => 1 - (1 - t) ** 3,
  in5: t => t ** 5, out5: t => 1 - (1 - t) ** 5, back: t => { const c = 1.70158; return 1 + (c + 1) * (t - 1) ** 3 + c * (t - 1) ** 2; }, hold: t => (t < 1 ? 0 : 1),
  bounce: t => { const n = 7.5625, d = 2.75; if (t < 1 / d) return n * t * t; if (t < 2 / d) return n * (t -= 1.5 / d) * t + 0.75; if (t < 2.5 / d) return n * (t -= 2.25 / d) * t + 0.9375; return n * (t -= 2.625 / d) * t + 0.984375; },
};
export type Key = [number, number, string?];
/** keyframes: kf(t, [0,0],[.3,-1,'out'],[.45,1,'in3'],[1,0]) - the easing named on a key is used to ARRIVE at it (default io) */
export function kf(t: number, ...k: Key[]): number {
  if (t <= k[0][0]) return k[0][1];
  for (let i = 1; i < k.length; i++) if (t <= k[i][0]) { const a = k[i - 1], b = k[i]; return a[1] + (b[1] - a[1]) * E[b[2] ?? 'io']((t - a[0]) / Math.max(1e-6, b[0] - a[0])); }
  return k[k.length - 1][1];
}
export const sin = (t: number, ph = 0) => Math.sin((t + ph) * Math.PI * 2);
export const cos = (t: number, ph = 0) => Math.cos((t + ph) * Math.PI * 2);
/** smooth wandering noise, -1..1, for breathing, sway, twitches */
export const wob = (t: number, s = 0) => Math.sin(t * 1.7 + s * 5.1) * 0.5 + Math.sin(t * 2.9 + s * 2.3) * 0.3 + Math.sin(t * 5.3 + s * 9.7) * 0.2;
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

export interface Gait { stride: number; lift: number; bounce: number; lean: number; sway: number; twist: number; arm: number; width?: number; crouch?: number; elbow?: number; duty?: number; head?: number; heavy?: number; /** share of the usual foot roll: less for those who walk on their toes */ roll?: number }
/** Foot-planted walk/run built on leg IK. duty = fraction of the cycle a foot stays down (walk .6, run .36). heavy 0..1 adds a drop on each step. */
export function gait(p: Pose, t: number, g: Gait) {
  const duty = g.duty ?? 0.4, half = g.stride * duty * 0.5;
  for (const [s, ph, sg] of [['L', 0, 1], ['R', 0.5, -1]] as const) {
    const u = (t + ph) % 1; let z: number, y: number, pitch: number;
    if (u < duty) { const k = u / duty; z = half - 2 * half * k; y = 0; pitch = k > 0.72 ? (k - 0.72) / 0.28 * 32 : k < 0.12 ? -(0.12 - k) / 0.12 * 14 : 0; if (k > 0.72) y = (k - 0.72) / 0.28 * 0.05; }
    else { const k = (u - duty) / (1 - duty), e = k * k * (3 - 2 * k); z = -half + 2 * half * e; y = Math.sin(k * Math.PI) ** 0.8 * g.lift + (1 - k) * 0.05; pitch = lerp(44, -14, e); }
    p.ik('foot.' + s, (g.width ?? 0) * sg, y, z); p.rot('foot.' + s, pitch * (g.roll ?? 1), 0, 0);
  }
  const h = g.heavy ?? 0, b = cos(t * 2, 0.12), c1 = cos(t), s1 = sin(t);           // t=0: left foot strikes in front
  p.pos('hips', s1 * g.sway * 0.012, -(g.crouch ?? 0) - b * g.bounce - h * 0.03 * Math.max(0, cos(t * 2, -0.02)), 0);
  p.rot('hips', g.lean * 0.35, -c1 * g.twist, s1 * g.sway * 0.5); p.rot('spine', g.lean * 0.3 + b * 1.5 * h, c1 * g.twist * 0.9, -s1 * g.sway * 0.9);
  p.rot('chest', g.lean * 0.35, c1 * g.twist * 0.9, -s1 * g.sway * 0.4); p.rot('head', -g.lean * 0.75 + b * 2 * (g.head ?? 1), -c1 * g.twist * 0.75, s1 * g.sway * 0.6);
  const a = g.arm, el = g.elbow ?? 45; p.rot('armU.L', c1 * a, 0, 0); p.rot('armU.R', -c1 * a, 0, 0); p.rot('armL.L', -el - Math.max(0, -c1) * a * 0.4, 0, 0); p.rot('armL.R', -el - Math.max(0, c1) * a * 0.4, 0, 0);
}
/** relaxed breathing base for idles: call first, then add personality on top */
export function breathe(p: Pose, c: ClipCtx, amt = 1, rate = 0.28) {
  const b = Math.sin(c.time * rate * Math.PI * 2), w = c.time * 0.5;
  p.ik('foot.L', 0, 0, 0); p.ik('foot.R', 0, 0, 0); p.pos('hips', wob(w, 1) * 0.008 * amt, -0.012 * amt - b * 0.008 * amt, 0); p.rot('spine', b * 1.2 * amt, wob(w, 2) * 1.2 * amt, 0); p.rot('chest', -b * 2 * amt, wob(w, 3) * 1.5 * amt, 0); p.rot('head', b * 1.1 * amt + wob(w, 4) * 1.5 * amt, wob(w * 0.7, 5) * 7 * amt, 0); p.both('armU', 0, 0, b * 1.4 * amt);
}
