// Thrainn, Oathhammer: short legs, enormous mass. The hammer is posed in root space and both arms are solved onto its haft,
// so it keeps its weight, stands still when planted and hits the road exactly where it should.
import { breathe, clip, gait, kf, lerp, sin, wob, type ClipCtx, type Clips } from '../lib';
import type { Pose } from '../../view/rig';

type V = [number, number, number]; type M = number[];
const D = Math.PI / 180, I: M = [1, 0, 0, 0, 1, 0, 0, 0, 1];
const add = (a: V, b: V, k = 1): V => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], dot = (a: V, b: V) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], len = (a: V) => Math.hypot(a[0], a[1], a[2]);
const cross = (a: V, b: V): V => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = (a: V): V => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, mix = (a: V, b: V, k: number): V => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
const mul = (a: M, b: M): M => { const r: M = []; for (let i = 0; i < 9; i += 3) for (let j = 0; j < 3; j++) r.push(a[i] * b[j] + a[i + 1] * b[j + 3] + a[i + 2] * b[j + 6]); return r; }, tr = (m: M): M => [m[0], m[3], m[6], m[1], m[4], m[7], m[2], m[5], m[8]];
const app = (m: M, a: V): V => [m[0] * a[0] + m[1] * a[1] + m[2] * a[2], m[3] * a[0] + m[4] * a[1] + m[5] * a[2], m[6] * a[0] + m[7] * a[1] + m[8] * a[2]], cols = (x: V, y: V, z: V): M => [x[0], y[0], z[0], x[1], y[1], z[1], x[2], y[2], z[2]];
const rx = (a: number): M => { const c = Math.cos(a * D), s = Math.sin(a * D); return [1, 0, 0, 0, c, -s, 0, s, c]; }, ry = (a: number): M => { const c = Math.cos(a * D), s = Math.sin(a * D); return [c, 0, s, 0, 1, 0, -s, 0, c]; }, rz = (a: number): M => { const c = Math.cos(a * D), s = Math.sin(a * D); return [c, -s, 0, s, c, 0, 0, 0, 1]; };
const frame = (a: V, n: V): M => { const x = unit(a), y = unit(n); return cols(x, y, cross(x, y)); };
const turn = (ax: V, a: number): M => { const [x, y, z] = unit(ax), c = Math.cos(a), s = Math.sin(a), k = 1 - c; return [c + x * x * k, x * y * k - z * s, x * z * k + y * s, x * y * k + z * s, c + y * y * k, y * z * k - x * s, x * z * k - y * s, y * z * k + x * s, c + z * z * k]; };

// bone rest positions, as in art/models/thrainn.py
const REST: Record<string, [string, V]> = { hips: ['root', [0, .54, 0]], spine: ['hips', [0, .68, 0]], chest: ['spine', [0, .86, -.02]], neck: ['chest', [0, 1.1, .04]], head: ['neck', [0, 1.18, .08]], hammer: ['hand.R', [-.775, .52, .1]], cup: ['hips', [-.225, .5, -.285]], pour: ['hips', [-.213, .63, -.285]] };
for (const [s, k] of [['L', 1], ['R', -1]] as const) Object.assign(REST, { ['clav.' + s]: ['chest', [.15 * k, 1.06, 0]], ['armU.' + s]: ['clav.' + s, [.385 * k, 1.04, -.02]], ['armL.' + s]: ['armU.' + s, [.6 * k, .83, -.03]], ['hand.' + s]: ['armL.' + s, [.745 * k, .59, .06]] });
const rest = (b: string) => REST[b][1];

interface Hand { g: V; f: V; kn?: V; tip?: V; pole?: V }   // where the fist goes, which way the thumb side points, which way the knuckles point
/** wraps the pose, remembers what was done to it, and can answer "where is this point now?" */
class Act {
  R: Record<string, M> = {}; T: Record<string, V> = {}; H: V = [0, 0, 0]; HR: M = I;
  constructor(public p: Pose) {}
  rot(b: string, x: number, y: number, z: number) { this.p.rot(b, x, 0, 0); if (y) this.p.rot(b, 0, y, 0); if (z) this.p.rot(b, 0, 0, z); this.R[b] = mul(this.R[b] ?? I, mul(mul(rx(x), ry(y)), rz(z))); return this; }
  both(b: string, x: number, y: number, z: number) { return this.rot(b + '.L', x, y, z).rot(b + '.R', x, -y, -z); }
  pos(b: string, x: number, y: number, z: number) { this.p.pos(b, x, y, z); this.T[b] = add(this.T[b] ?? [0, 0, 0], [x, y, z]); return this; }
  scl(b: string, s: number) { this.p.scl(b, s); return this; }
  ik(b: string, x: number, y: number, z: number, w = 1) { this.p.ik(b, x, y, z, w); return this; }
  at(b: string): [M, V] { if (b === 'root') return [I, [0, 0, 0]]; const q = REST[b][0], [r, o] = this.at(q), d = add(add(rest(b), q === 'root' ? [0, 0, 0] : rest(q), -1), this.T[b] ?? [0, 0, 0]); return [mul(r, this.R[b] ?? I), add(o, app(r, d))]; }
  pt(b: string, q: V): V { const [r, o] = this.at(b); return add(o, app(r, add(q, rest(b), -1))); }
  put(b: string, m: M) { return this.rot(b, Math.atan2(-m[5], m[8]) / D, Math.asin(Math.max(-1, Math.min(1, m[2]))) / D, Math.atan2(-m[1], m[0]) / D); }
  /** x y z of the hips, lean forward, twist left, tilt to his right - spread over hips, spine and chest */
  body([x, y, z, lean, twist, tilt]: number[]) { this.pos('hips', x, y, z).rot('hips', lean * .25, twist * .32, tilt * .3).rot('spine', lean * .35, twist * .3, tilt * .35).rot('chest', lean * .4, twist * .38, tilt * .35); return this; }
  look(q: V, k = 1, x = 0, y = 0, z = 0) { const [r] = this.at('neck'), d = app(tr(r), unit(add(q, this.at('head')[1], -1))), c = (v: number, m: number) => Math.max(-m, Math.min(m, v)); return this.rot('head', c(-Math.asin(d[1]) / D, 42) * k + x, c(Math.atan2(d[0], d[2]) / D, 62) * k + y, z); }
  face(blink: number, frown = 0, jaw = 0) { this.both('lid', 58 * blink, 0, 0).both('brow', 0, 0, 13 * frown); const y = frown > 0 ? -.006 * frown : -.018 * frown; this.pos('brow.L', 0, y, 0).pos('brow.R', 0, y, 0); return this.rot('jaw', jaw, 0, 0); }
  arm(s: 'L' | 'R', o: Hand) {
    const k = s === 'L' ? 1 : -1, C = 'clav.' + s, U = 'armU.' + s, E = 'armL.' + s, W = 'hand.' + s, a0 = add(rest(E), rest(U), -1), b0 = add(rest(W), rest(E), -1), n0 = cross(a0, b0), la = len(a0), lb = len(b0), tip = o.tip ?? [.03 * k, -.07, .04], Z: V = [0, 0, 1];
    const want = app(tr(this.at('chest')[0]), unit(add(o.g, this.at(C)[1], -1))), have = unit(add(rest(U), rest(C), -1)), ax = cross(have, want); this.put(C, turn(ax, Math.min(1.5, Math.atan2(len(ax), dot(have, want))) * .2));   // the shoulder goes some of the way
    const rp = this.at(C)[0], S = this.at(U)[1], pole = o.pole ?? [.75 * k, -.5, -.45]; let w = o.g, ru = I, rl = I, rh = I;
    for (let i = 0; i < 5; i++) {
      const d = add(w, S, -1), m = Math.min(len(d), la + lb - .004), e = unit(d), ca = (la * la + m * m - lb * lb) / (2 * la * m), a = add(app([la * ca, 0, 0, 0, la * ca, 0, 0, 0, la * ca], e), unit(add(pole, e, -dot(pole, e))), la * Math.sqrt(Math.max(0, 1 - ca * ca))), b = add([e[0] * m, e[1] * m, e[2] * m], a, -1), n = cross(a, b);
      ru = mul(frame(a, n), tr(frame(a0, n0))); rl = mul(frame(b, n), tr(frame(b0, n0)));
      const z = unit(o.f), u = o.kn ?? b, h0: V = unit(o.kn ? [.93 * k, -.36, 0] : [b0[0], b0[1], 0]), h1 = unit(add(u, z, -dot(u, z))); rh = mul(cols(h1, cross(z, h1), z), tr(cols(h0, cross(Z, h0), Z))); w = add(o.g, app(rh, tip), -1);
    }
    return this.put(U, mul(tr(rp), ru)).put(E, mul(tr(ru), rl)).put(W, mul(tr(rl), rh));
  }
  /** h = right-hand grip x y z, haft pitch (90 = head up) yaw roll, metres from grip to hammer head. l = how much the left hand is on the haft, dl = its distance from the right; free = what it does otherwise */
  hammer(h: number[], l = 0, dl = .18, free?: Hand, right?: Hand) {
    const R = mul(mul(ry(h[4]), rx(-h[3])), rz(h[5])), f = app(R, [0, 0, 1]), g: V = [h[0], h[1], h[2]]; this.HR = R; this.H = add(g, f, h[6]);
    this.arm('R', right ?? { g, f }); const lg = add(g, f, -dl), q = free ?? this.belt(); this.arm('L', l >= 1 ? { g: lg, f } : l <= 0 ? q : { g: mix(q.g, lg, l), f: mix(q.f, f, l), pole: q.pole }); const o = 1 - Math.max(0, Math.min(1, l)); this.p.bend('fing.L', -40 * o).bend('fing2.L', -38 * o).bend('thumb.L', -30 * o); // an empty hand is no fist
    return this.wield();
  }
  /** pins the hammer to its root-space place, whatever the right hand is doing */
  wield() { const [r, o] = this.at('hand.R'), f = app(this.HR, [0, 0, 1]), t = app(tr(r), add(add(this.H, f, -.8), o, -1)), d = add(rest('hammer'), rest('hand.R'), -1); this.put('hammer', mul(tr(r), this.HR)); return this.pos('hammer', t[0] - d[0], t[1] - d[1], t[2] - d[2]); }
  belt(): Hand { return { g: this.pt('hips', [.335, .665, .25]), f: [.45, .62, .62], kn: [-.65, -.25, .7], pole: [.95, .05, -.55] }; }
  feet(l: number[], r: number[], lp = 0, rp = 0) { this.ik('foot.L', l[0], l[1], l[2]).ik('foot.R', r[0], r[1], r[2]); return this.rot('foot.L', lp, 8, 0).rot('foot.R', rp, -8, 0); }
}
/** keyframed vectors: kv(t, [0, A], [.3, B, 'out'], ...) */
const kv = (t: number, ...k: [number, number[], string?][]): number[] => k[0][1].map((_, i) => kf(t, ...k.map(q => [q[0], q[1][i], q[2]] as [number, number, string?])));
const blend = (hs: [number, Hand][]): Hand => { let g: V = [0, 0, 0], f: V = [0, 0, 0], kn: V = [0, 0, 0], tip: V = [0, 0, 0], pole: V = [0, 0, 0], s = 0; for (const [w] of hs) s += w; for (const [w, h] of hs) { const k = w / s; g = add(g, h.g, k); f = add(f, unit(h.f), k); kn = add(kn, unit(h.kn ?? [0, 0, 1]), k); tip = add(tip, h.tip ?? [.03, -.07, .04], k); pole = add(pole, h.pole ?? [.75, -.5, -.45], k); } return { g, f, kn, tip, pole }; };

const FWD: V = [0, 1.05, 4], B0 = [.02, -.012, 0, 6, -7, 0], FL = [.03, 0, .06], FR = [-.05, 0, -.04];
const HOME = [-.6, .842, .27, 90, 15, 0, .42];                                       // pommel on the road at his right, head at eye level
const SLAM = [0, .5, .6, -12, 0, 0, .9];                                             // hands at the butt, striking face flat on the road
const winkle = (c: ClipCtx) => { const u = c.time % 3.9; return u < .16 ? Math.sin(u / .16 * Math.PI) : 0; };
const shake = (c: ClipCtx, a: number) => Math.sin(c.time * 71) * a;

export const clips: Clips = {
  // flicks the hammer, listens, frowns, spits on his thumb, polishes one rune
  idle: clip(8, (p, t, c) => {
    const A = new Act(p), pull = kf(t, [.12, 0], [.2, 1], [.78, 1], [.88, 0]), ear = kf(t, [.262, 0], [.315, 1], [.42, 1], [.465, 0]), hmm = kf(t, [.43, 0], [.47, 1], [.74, 1], [.77, 0]), spit = kf(t, [.47, 0], [.515, 1, 'out'], [.555, 1], [.585, 0]), rub = kf(t, [.555, 0], [.6, 1], [.752, 1], [.8, 0]), nod = kf(t, [.765, 0], [.795, 1], [.86, 1], [.92, 0]);
    const tap = kf(t, [.15, 0], [.2, 1], [.262, 1], [.3, 0]), hitk = kf(t, [.2, 1], [.222, 1.7, 'out'], [.234, 0, 'in3'], [.25, 1, 'out']), ring = t > .234 ? Math.exp(-(t - .234) * 26) * Math.sin((t - .234) * 620) : 0;
    breathe(A as unknown as Pose, c, .9, .26); A.body([.02 - .03 * pull - .045 * ear + .012 * sin(t * 2), -.012 - .02 * ear, .03 * pull, 6 + 3 * pull + 4 * rub - 3 * nod, -7 - 15 * pull + 7 * ear - 8 * rub, 1.5 * sin(t * 2) + 12 * ear + 2 * pull]); A.feet(FL, FR);
    const h = kv(pull, [0, HOME], [1, [-.444, .817, .4, 76, 50, -20, .42]]); h[3] += ring * 1.1; h[4] += ring * 1.5;
    A.hammer(h, 0); const x = app(A.HR, [1, 0, 0]), s = app(A.HR, [0, 1, 0]), u = app(A.HR, [0, 0, 1]), face = add(A.H, x, .165), a = t * 8 * 13;   // x: out of the rune he can see
    A.look(mix(FWD, face, pull * (1 - ear)), .9, -3 * nod + 6 * ear - 9 * spit * kf(t, [.515, 0], [.528, 1], [.545, 0]) + 7 * nod * sin(t * 26), kf(t, [.02, 0], [.05, 20], [.09, 20], [.12, 0]) + 24 * ear, 21 * ear - 5 * pull * (1 - ear) + 3 * rub * sin(t * 6));
    A.face(Math.max(winkle(c), ear * kf(t, [.31, 0], [.33, 1], [.4, 1], [.425, 0]), .35 * hmm), .25 + .75 * hmm - 1.1 * nod - .3 * ear, 13 * kf(t, [.5, 0], [.522, 1], [.55, 0]) + 3 * nod);
    const free = 1 - Math.max(tap, spit, rub), mouth = A.pt('head', [0, 1.175, .375]); delete A.R['clav.L']; delete A.R['armU.L']; delete A.R['armL.L']; delete A.R['hand.L'];
    left(A, blend([[Math.max(.001, free), A.belt()], [tap * (1 - spit), { g: add(face, x, .085 + .085 * hitk), f: [.1, 1, .1], kn: [-x[0], -x[1], -x[2]], pole: [.8, -.6, .1] }], [spit, { g: mouth, f: [-.25, .25, -.9], kn: [-.8, .5, 0], tip: [-.02, -.087, .115], pole: [.9, -.6, .1] }], [rub, { g: add(add(add(face, x, .012), s, .05 * Math.cos(a)), u, .05 * Math.sin(a) - .01), f: add(u, x, -.75), kn: add([-.3, .2, .5], x, -.5), tip: [-.02, -.087, .115], pole: [.9, -.6, .1] }]]));
  }, { loop: true }),

  // the hammer goes first and he keeps up with it
  run: clip(.62, (p, t) => {
    const A = new Act(p), d = Math.max(0, sin(t * 2, .06)), s = sin(t); gait(A as unknown as Pose, t, { stride: 1.55, lift: .15, bounce: .035, lean: 20, sway: 10, twist: 9, arm: 0, elbow: 0, duty: .34, heavy: 1, crouch: .02, width: .01 });
    A.rot('chest', 0, -8, 4).rot('head', -4, 6, -4 * s); A.hammer([-.33 + .03 * s, .86 - .07 * d, .56 + .05 * sin(t * 2, .2), 26 - 7 * d, -76 + 7 * s, 90, .37], 1, .47); A.face(0, .7, 5 + 5 * d);
  }, { loop: true, stride: 1.55 }),

  attack1: clip(1, (p, t, c) => { // over the right shoulder, hands slide down the haft, the road gets it
    const A = new Act(p), s = kf(t, [.3, 0], [.44, 1, 'in3']), arc = Math.sin(s * Math.PI);
    A.body(kv(t, [0, B0], [.28, [.04, -.05, -.1, -13, -46, 5], 'out'], [.33, [.04, -.03, -.1, -14, -48, 5]], [.44, [0, -.2, .13, 40, 6, 0], 'in3'], [.54, [0, -.17, .13, 37, 6, 0]], [.76, [0, -.08, .05, 16, -4, 0]], [1, B0]));
    A.feet(kv(t, [0, FL], [.2, [.06, .13, .03], 'out'], [.34, [.07, .15, .08]], [.43, [.08, 0, .3], 'in'], [.7, [.08, 0, .3]], [.82, [.05, .07, .16]], [.92, FL]), kv(t, [0, FR], [.34, [-.07, 0, -.1]], [.45, [-.07, .07, -.04], 'out'], [.55, [-.07, 0, -.06]], [1, FR]), kf(t, [.1, 0], [.3, -18], [.43, 0]), kf(t, [.36, 0], [.46, 32], [.6, 10], [.8, 0]));
    const h = kv(t, [0, HOME], [.28, [-.37, 1.2, .13, 122, 27, 0, .5], 'out'], [.33, [-.37, 1.21, .11, 126, 28, 0, .5]], [.44, SLAM, 'in3'], [.49, [0, .53, .59, -8, 0, 0, .9], 'out'], [.54, SLAM, 'in'], [.62, SLAM], [.8, [-.34, .8, .5, 48, 8, 0, .62]], [1, HOME]); h[1] += .22 * arc; h[2] += .24 * arc;
    A.hammer(h, kf(t, [.02, 0], [.18, 1], [.76, 1], [.96, 0]), .17); A.look(FWD, .85); A.face(0, 1, 16 * kf(t, [.32, 0], [.42, 1], [.6, 1], [.8, 0]) + shake(c, 0));
  }, { hit: .44 }),

  attack2: clip(1.15, (p, t) => { // flat sweep - and the hammer has not finished when he has
    const A = new Act(p), sp = kf(t, [.42, 0], [.52, 1], [.78, 1], [.92, 0]); p.rot('root', 0, kf(t, [0, 0], [.27, -16, 'out'], [.4, 10, 'in'], [.82, 352, 'out'], [1, 360]), 0);
    A.body(kv(t, [0, B0], [.27, [-.04, -.08, -.05, 8, -50, -7], 'out'], [.4, [.05, -.11, .08, 15, 14, -2], 'in3'], [.56, [.03, -.07, -.02, 4, 40, 13], 'out'], [.78, [.02, -.05, 0, 6, 16, 8]], [1, B0]));
    A.feet(kv(t, [0, FL], [.27, [.07, 0, .02]], [.4, [.08, 0, .16]], [.5, [.06, 0, .06]], [.7, [.06, .1 * sp, .04]], [.85, FL]), kv(t, [0, FR], [.3, [-.09, 0, -.08]], [.48, [-.1, .17, .02], 'out'], [.7, [-.12, .15, .06]], [.82, FR]), 0, 24 * sp);
    A.hammer(kv(t, [0, HOME], [.27, [-.38, .79, .32, -4, -106, 90, .55], 'out'], [.4, [.02, .73, .58, -5, 0, 90, .56], 'in3'], [.52, [.36, .8, .46, 0, 62, 90, .58], 'out'], [.76, [.33, .84, .46, 8, 52, 90, .58]], [.88, [-.25, .92, .5, 48, 12, 40, .5]], [1, HOME]), kf(t, [.02, 0], [.18, 1], [.84, 1], [.98, 0]), .16);
    A.look(FWD, .8 * (1 - sp), 0, 18 * sp); A.face(.8 * sp, 1 - 1.6 * sp, 14 * kf(t, [.3, 0], [.4, 1], [.8, .6], [.95, 0]));
  }, { hit: .4 }),

  // Anvilfall: hops up, steps onto the hammer and rides it down
  anvilfall: clip(1.1, (p, t, c) => {
    const A = new Act(p), air = 1.2 * kf(t, [.13, 0], [.36, 1, 'out'], [.5, 1.03], [.62, 0, 'in3']), on = kf(t, [.17, 0], [.36, 1], [.8, 1], [.9, 0]), hop = .16 * kf(t, [.78, 0], [.86, 1, 'out'], [.94, 0, 'in']), sq = kf(t, [.6, 0], [.65, 1, 'out'], [.76, .15], [.82, .5], [.9, 0]);
    const b = kv(t, [0, B0], [.11, [0, -.17, -.03, 30, -8, 0], 'out'], [.22, [0, .03, 0, -10, 0, 0]], [.4, [0, .2, .02, 14, 0, 0]], [.56, [0, .24, .03, 4, 0, 0]], [.62, [0, .15, .04, 30, 0, 0], 'in3'], [.8, [0, .17, .03, 16, 0, 0]], [1, B0]); b[1] += air + hop - .1 * sq; b[3] += 14 * sq; A.body(b);
    A.feet([lerp(.03, -.03, on), air + hop + .31 * on, lerp(.06, .34, on)], [lerp(-.05, .03, on), air + hop + .31 * on, lerp(-.04, .34, on)], 30 * kf(t, [.14, 0], [.24, 1], [.36, 0]), 30 * kf(t, [.14, 0], [.24, 1], [.36, 0]));
    const h = kv(t, [0, HOME], [.11, [-.5, .72, .42, 78, 14, 0, .44], 'out'], [.23, [-.22, .9, .56, 8, 0, 40, .62]], [.36, [0, 1.06, .47, -90, 0, 90, .905]], [.8, [0, 1.06, .47, -90, 0, 90, .905]], [.9, [-.26, .92, .56, 10, 6, 40, .6]], [1, HOME]); h[1] += air + hop * .4; A.hammer(h, kf(t, [.04, 0], [.16, 1], [.86, 1], [.98, 0]), .2);
    A.look([0, .4, 3], .8, -14 * sq); A.face(.7 * sq, 1 - 1.8 * kf(t, [.3, 0], [.42, 1], [.54, 1], [.6, 0]), 20 * kf(t, [.5, 0], [.62, 1], [.76, 0])); void c;
  }, { hit: .62 }),

  // Runic Hammerwave: one arm, all the way round, the head ploughs the road on its way through
  hammerwave: clip(1, (p, t) => {
    const A = new Act(p); A.body(kv(t, [0, B0], [.2, [-.02, -.09, -.1, 14, -52, 10], 'out'], [.36, [.02, -.15, .13, 26, 12, -4], 'in3'], [.5, [.03, .05, .14, -14, 26, -6], 'out'], [.64, [.03, .02, .1, -12, 22, -4]], [1, B0]));
    A.feet(kv(t, [0, FL], [.16, [.05, .08, .1]], [.28, [.06, 0, .27]], [.72, [.06, 0, .27]], [.84, [.04, .06, .15]], [.94, FL]), kv(t, [0, FR], [.36, [-.07, 0, -.12]], [.5, [-.06, .06, -.02], 'out'], [.7, [-.06, .02, -.04]], [1, FR]), 0, kf(t, [.34, 0], [.5, 40, 'out'], [.7, 24], [.9, 0]));
    A.hammer(kv(t, [0, HOME], [.2, [-.64, .82, .02, 198, 18, 0, .68], 'out'], [.36, [-.33, .8, .44, 312, 2, 0, .72], 'in3'], [.48, [-.2, 1.1, .5, 418, -6, 0, .72], 'out'], [.64, [-.24, 1.06, .48, 436, -4, 0, .7]], [1, [-.6, .842, .27, 450, 15, 0, .42]]), 0, 0,
      { g: kv(t, [0, A.belt().g], [.18, [.28, 1.05, .6], 'out'], [.36, [.55, .8, .05], 'in'], [.52, [.72, 1.02, -.1], 'out'], [.66, [.68, 1, -.02]], [1, A.belt().g]) as V, f: kv(t, [0, A.belt().f], [.18, [.2, 1, .2]], [.6, [.3, .3, .9]], [1, A.belt().f]) as V });
    A.look(FWD, .9); A.face(0, 1, 22 * kf(t, [.28, 0], [.38, 1], [.62, 1], [.8, 0]));
  }, { hit: .36 }),

  // Chains of Khaz: plants the hammer like a post, reaches into the ground and hauls
  chains: clip(1.25, (p, t, c) => {
    const A = new Act(p), pl = kf(t, [.28, 0], [.36, 1, 'back'], [.74, 1], [.84, 0]), tug = pl * (1 + .5 * sin(t * 5)), q = shake(c, 1.2 * pl);
    A.body(kv(t, [0, B0], [.2, [.02, .01, 0, -8, -14, 0], 'out'], [.3, [.02, -.23, .12, 44, -10, -6], 'in3'], [.42, [.03, -.13, -.1, -12, 16, -6], 'out'], [.58, [.03, -.16, -.13, -17, 20, -7]], [.74, [.03, -.13, -.1, -12, 18, -5]], [1, B0])); A.rot('chest', q, 0, q);
    A.feet(kv(t, [0, FL], [.2, [.07, .05, .1]], [.3, [.08, 0, .2]], [.8, [.08, 0, .2]], [.92, FL]), kv(t, [0, FR], [.3, [-.08, 0, -.08]], [.8, [-.08, 0, -.08]], [1, FR]), -8 * pl, 0);
    const fist: Hand = { g: kv(t, [0, A.belt().g], [.18, [.34, 1.18, .52], 'out'], [.3, [.27, .2, .62], 'in3'], [.42, [.36, .78, .42], 'out'], [.6, [.4, .86 + .03 * tug, .3]], [.74, [.4, .86, .3]], [.96, A.belt().g]) as V, f: kv(t, [0, A.belt().f], [.18, [-.2, 1, .1]], [.3, [-.9, .1, .3]], [.42, [-.8, .5, .3]], [.74, [-.8, .5, .3]], [1, A.belt().f]) as V, pole: [.9, -.1, -.6] };
    A.hammer(kv(t, [0, HOME], [.12, [-.42, .98, .46, 30, 6, 30, .55]], [.21, [-.34, 1.28, .5, -90, 0, 90, .8], 'out'], [.28, [-.34, .955, .52, -90, 0, 90, .8], 'in3'], [.74, [-.34, .955, .52, -90, 0, 90, .8]], [.86, [-.46, .96, .5, 10, 6, 40, .56]], [1, HOME]), 0, 0, fist);
    A.look([0, .5, 3], .8); A.face(.3 * pl, 1, 18 * pl);
  }, { hit: .3 }),

  // Seismic Rift: both feet off the road, then he hangs on the haft and prises the lane open
  seismicrift: clip(1.25, (p, t, c) => {
    const A = new Act(p), air = .24 * kf(t, [.1, 0], [.2, 1, 'out'], [.28, 0, 'in']), pry = kf(t, [.36, 0], [.44, 1, 'back'], [.5, .55], [.6, 1.1, 'back'], [.72, 1], [.8, 0]), b = kv(t, [0, B0], [.09, [0, -.12, -.03, 20, -8, 0], 'out'], [.19, [0, .05, -.05, -20, -4, 0], 'out'], [.28, [0, -.2, .1, 40, 0, 0], 'in3'], [.36, [0, -.19, .1, 38, 0, 0]], [.74, [0, -.2, .02, 30, 0, 0]], [1, B0]);
    b[1] += air - .06 * pry; b[3] += 10 * pry; A.body(b); A.rot('chest', shake(c, 1.3 * pry), 0, 6 * pry * sin(t * 6)); A.feet([.1 * Math.min(1, t * 6) * (1 - kf(t, [.8, 0], [.94, 1])) + .03, air + .05 * Math.max(0, pry - .9), .12], [-.12, air, .04 - .1 * pry], -16 * pry, 14 * pry);
    const h = kv(t, [0, HOME], [.18, [-.1, 1.42, .2, 114, 6, 0, .6], 'out'], [.28, SLAM, 'in3'], [.36, SLAM], [.74, SLAM], [.87, [-.32, .82, .5, 46, 8, 0, .6]], [1, HOME]), a = Math.sin(kf(t, [.18, 0], [.28, 1, 'in3']) * Math.PI); h[1] += .1 * a - .2 * pry; h[2] += .26 * a; h[3] += 13 * pry; A.hammer(h, kf(t, [.01, 0], [.12, 1], [.82, 1], [.97, 0]), .17);
    A.look([0, .3, 3], .8, -8 * pry); A.face(.5 * pry, 1, 14 * kf(t, [.2, 0], [.28, 1], [.7, 1], [.8, 0]));
  }, { hit: .28 }),

  // Runeward: hammer across the chest, one knock on the iron, the old runes wake
  runeward: clip(.85, (p, t) => {
    const A = new Act(p), up = kf(t, [0, 0], [.22, 1, 'out'], [.72, 1], [1, 0]), k = kf(t, [.08, 0], [.22, 1, 'out'], [.3, 0, 'in3'], [.42, .7, 'out'], [.6, .5], [.8, 0]), out = kf(t, [.3, 0], [.4, 1, 'back'], [.7, 1], [1, 0]);
    A.body([.02, -.012 - .05 * up, 0, lerp(6, 12, up) - 14 * out, lerp(-7, -16, up) + 10 * out, 0]); A.feet([.05, 0, .1], [-.07, 0, -.06]); const h = kv(up, [0, HOME], [1, [-.33, .74, .47, 38, 44, 20, .42]]); h[1] += .1 * out; h[2] += .06 * out; const on = kf(t, [.02, 0], [.14, 1], [.72, 1], [.96, 0]);
    A.hammer(h, 0, 0, { g: mix(A.belt().g, [.3 + .26 * k, .98 + .1 * k + .1 * out, .62 - .1 * k], on), f: mix(A.belt().f, [.1, 1, .1], on), kn: mix(A.belt().kn!, [-1, 0, .2], on), pole: [.9, -.3, -.2] }); A.look(FWD, .9, -4 * out); A.face(.6 * kf(t, [.24, 0], [.3, 1], [.36, 0]), 1, 12 * out);
  }, { hit: .3, upper: true }),

  // Forgeheart: two thumps on the breastbone and the furnace draws
  forgeheart: clip(.95, (p, t, c) => {
    const A = new Act(p), k = kf(t, [0, 0], [.1, 1, 'out'], [.17, 0, 'in3'], [.25, 1, 'out'], [.32, 0, 'in3'], [.42, .3]), on = kf(t, [0, 0], [.08, 1], [.5, 1], [.72, 0]), roar = kf(t, [.32, 0], [.42, 1, 'back'], [.74, 1], [1, 0]), th = kf(t, [.17, 0], [.19, 1], [.26, 0], [.32, 0], [.34, 1], [.46, 0]);
    A.body([.02, -.012 - .04 * k + .02 * roar, -.02 * roar, 6 + 6 * k - 20 * roar - 5 * th, -7 + 10 * k, 0]); A.feet(FL, FR); A.rot('chest', shake(c, 1.4 * roar), 0, 0);
    const h = [...HOME]; h[1] += .16 * roar; h[0] -= .08 * roar; h[4] += 20 * roar; h[3] += 5 * roar; const out: Hand = { g: [.62, .78 + .1 * roar, .22], f: [.2, .5, .85], kn: [-.3, -.4, .85] }, b = A.belt(), mid = A.pt('chest', [.1, .93, .42]);
    A.hammer(h, 0, 0, blend([[Math.max(.001, 1 - on - roar), b], [on, { g: add(mid, [.3 * k, .02 * k, .16 * k]), f: [.1, 1, .15], kn: [-.75, 0, -.65], pole: [1, -.2, .1] }], [roar * (1 - on) + .001, out]])); A.look(FWD, .9, 8 * k - 26 * roar + shake(c, 1.6 * roar)); A.face(.5 * roar, 1, 34 * roar);
  }, { hit: .32, upper: true }),

  // The Anvil of Ages: calls it by name, holds the sky open, brings it down (the anvil lands at .8)
  anvilofages: clip(2, (p, t, c) => {
    const A = new Act(p), st = kf(t, [.2, 0], [.26, 1], [.68, 1], [.76, 0]), q = shake(c, 1.1 * st), w = kf(t, [.72, 0], [.8, 1, 'in3']), arc = Math.sin(w * Math.PI);
    A.body(kv(t, [0, B0], [.1, [0, -.15, 0, 26, -10, 0], 'out'], [.22, [0, .07, -.03, -20, 0, 0], 'out'], [.3, [0, -.03, -.03, -18, 0, 0]], [.6, [0, -.05, -.03, -21, 0, 0]], [.72, [0, .06, -.08, -24, 0, 0], 'out'], [.8, [0, -.22, .14, 44, 0, 0], 'in3'], [.88, [0, -.19, .13, 40, 0, 0]], [1, B0])); A.rot('chest', q, 0, q);
    A.feet(kv(t, [0, FL], [.12, [.07, .07, .06]], [.22, [.09, 0, .1]], [.7, [.09, 0, .1]], [.76, [.09, .12, .16]], [.8, [.1, 0, .26], 'in'], [.9, [.1, 0, .26]], [1, FL]), kv(t, [0, FR], [.22, [-.09, 0, -.06]], [.72, [-.09, 0, -.06]], [.8, [-.09, .05, -.04]], [.86, [-.09, 0, -.06]], [1, FR]), 0, 26 * kf(t, [.1, 0], [.22, 1], [.3, 0], [.7, 0], [.76, 1], [.86, 0]));
    const h = kv(t, [0, HOME], [.1, [-.36, .7, .46, 66, 12, 0, .5], 'out'], [.22, [-.09, 1.42, .2, 93, 0, 0, .62], 'back'], [.6, [-.09, 1.4, .2, 95, 0, 0, .62]], [.72, [-.1, 1.4, .12, 118, 0, 0, .62], 'out'], [.8, SLAM, 'in3'], [.84, [0, .54, .59, -7, 0, 0, .9], 'out'], [.88, SLAM, 'in'], [.94, [-.3, .8, .5, 40, 8, 0, .6]], [1, HOME]); h[1] += .1 * arc; h[2] += .26 * arc; h[4] += q; h[3] += q;
    A.hammer(h, kf(t, [.01, 0], [.09, 1], [.93, 1], [1, 0]), .18); A.look([0, 3.2, 2.2], .95 * kf(t, [.06, 0], [.2, 1], [.66, 1], [.74, 0]), -8 * w); A.face(0, 1, 30 * kf(t, [.14, 0], [.24, 1], [.4, 1], [.5, .3], [.7, .3], [.78, 1], [.88, 0]));
  }, { hit: .25 }),

  hit: clip(.3, (p, t) => { const A = new Act(p), k = kf(t, [0, 0], [.25, 1, 'out'], [1, 0]); A.body([.02, -.012 - .03 * k, -.03 * k, 6 - 15 * k, -7 + 12 * k, 0]); A.feet(FL, FR); A.hammer(HOME, 0); A.look(FWD, .8, -12 * k, -10 * k); A.face(k, 1, 12 * k); }, { upper: true }),
  stun: clip(1.8, (p, t, c) => { // the hammer is the only one standing up straight
    const A = new Act(p), s = sin(t), k = sin(t, .25); breathe(A as unknown as Pose, c, .5); A.body([-.05 + .06 * s, -.1 - .02 * k, .05 + .03 * k, 24 + 6 * k, -10 + 8 * s, 7 * s]); A.feet([.06, 0, .02], [-.08, 0, -.05]); A.hammer([-.34 + .02 * s, .842, .5, 90 + 2.5 * s, 25, 0, .42], 1, .2); A.rot('head', 18 + 6 * k, 20 * sin(t, .15), 18 * s); A.face(.55 + .1 * s, -.9, 11);
  }, { loop: true }),
  // goes over backwards, lands on the anvil, and rocks like the turtle he has always resembled
  die: clip(3, (p, t) => {
    const A = new Act(p), fall = kf(t, [.09, 0], [.25, 1, 'in3']), tt = Math.max(0, t - .25) * 3, amp = fall * Math.exp(-tt * 1.35), roll = 15 * amp * Math.sin(tt * 7.4) * (t > .25 ? 1 : 0), nod = 9 * amp * Math.cos(tt * 5.1) * (t > .25 ? 1 : 0), alive = kf(t, [.25, 1], [.78, .12], [.86, 0]), kick = Math.sin(tt * 13);
    p.pos('hips', 0, 0, 0); A.pos('hips', .02 + .03 * roll / 15, lerp(-.03 * kf(t, [0, 0], [.08, 1]), .1, fall) + Math.abs(roll) * .0062 + Math.sin(fall * Math.PI) * .12, -.32 * fall); A.rot('hips', 0, 0, roll * -1).rot('hips', -10 * kf(t, [0, 0], [.09, 1], [.16, 0]) - 106 * fall + nod, 0, 0).rot('spine', 8 * fall, 0, 0).rot('chest', 6 * fall, 0, 0);
    const legs = 1 - fall; A.ik('foot.L', .03, 0, .06 + .12 * kf(t, [.02, 0], [.09, 1]), legs).ik('foot.R', -.05, 0, -.04, legs); for (const [s, k] of [['L', 1], ['R', -1]] as const) { A.rot('legU.' + s, (-46 + 26 * kick * k * alive) * fall + 14 * fall * (1 - alive), 0, 12 * k * fall); A.rot('legL.' + s, (58 - 22 * kick * k * alive) * fall - 16 * (1 - alive) * fall, 0, 0); A.rot('foot.' + s, 12 * kick * alive * fall, 0, 0); }
    // the hammer tips off to his right and stays there
    const g = kf(t, [.04, 0], [.24, 1, 'in3'], [.27, .965, 'out'], [.3, 1, 'in']), th = lerp(90, 0, g); A.HR = mul(mul(ry(-68), rx(-th)), rz(lerp(83, 90, g))); A.H = add([-.6, lerp(0, .15, g), .27], app(A.HR, [0, 0, 1]), 1.262);
    const wave = Math.sin(tt * 11), ls = A.pt('chest', [.78, 1.0 + .16 * wave * alive, .3 * alive - .12]), rs = A.pt('chest', [-.8, .98 - .16 * wave * alive, .26 * alive - .12]), lift = 1 - fall; ls[1] = Math.max(.12, ls[1]); rs[1] = Math.max(.14, rs[1]);
    A.arm('L', { g: mix(A.pt('hips', [.62, .95 + .1 * wave, .3]), ls, fall), f: [.1, .4, .9], pole: [.4, -.3, -.8] }).arm('R', { g: mix(mix([-.6, .842, .27], A.pt('hips', [-.62, 1, .3]), kf(t, [.05, 0], [.12, 1])), rs, fall), f: [-.1, .4, .9], pole: [-.4, -.3, -.8] }).wield(); A.rot('head', -16 * lift * kf(t, [0, 0], [.1, 1]) + (22 - 34 * (1 - alive)) * fall + 8 * amp * wave, 0, 0); A.face(t > .8 ? 1 : .15 + .35 * (1 - alive), t > .25 ? -.9 : -1, 20 * alive + 8);
  }),
  // a jig, performed by a landslide
  victory: clip(2.4, (p, t) => {
    const A = new Act(p), b = Math.abs(sin(t * 2)), s = sin(t * 2) > 0 ? 1 : -1, turnY = 14 * sin(t), beat = Math.abs(sin(t * 2, .25)); p.rot('root', 0, turnY, 0); A.body([.03 * s * b, -.05 + .11 * b, 0, -6 + 6 * beat, 8 * sin(t * 2), -7 * sin(t * 2)]);
    A.feet([.05 + (s > 0 ? .13 * b : 0), .1 * b + (s > 0 ? .13 * b : 0), .03 + (s > 0 ? .2 * b : 0)], [-.05 - (s < 0 ? .13 * b : 0), .1 * b + (s < 0 ? .13 * b : 0), .03 + (s < 0 ? .2 * b : 0)], s > 0 ? -26 * b : 14 * b, s < 0 ? -26 * b : 14 * b);
    A.hammer([-.6, .842 + .3 * b, .24, 90 + 9 * sin(t * 2), 15 + 24 * sin(t), 0, .42], 0, 0, { g: [.62 + .04 * sin(t * 4), .98 + .22 * b, .28], f: [-.2, .5, .8], pole: [.6, -.7, -.3] }); A.look(FWD, .6, -8 - 6 * b, 0, 9 * sin(t * 2)); A.face(.35 + .5 * beat, -1, 12 + 16 * b);
  }, { loop: true }),
  // plants the hammer, sits on it, wrings himself a drink out of the beard
  taunt: clip(5.6, (p, t) => {
    const A = new Act(p), sit = kf(t, [.1, 0], [.19, 1, 'in'], [.87, 1], [.95, 0]), hop = kf(t, [.09, 0], [.13, 1, 'out'], [.18, 0, 'in']), wr = kf(t, [.3, 0], [.36, 1], [.58, 1], [.62, 0]), sip = kf(t, [.6, 0], [.67, 1], [.79, 1], [.84, 0]), ah = kf(t, [.8, 0], [.84, 1], [.89, 0]), pour = kf(t, [.38, 0], [.41, 1], [.55, 1], [.575, 0]), tw = wr * sin(t * 13), th = kf(t, [.19, 0], [.205, 1, 'out'], [.24, 0]);
    A.body([lerp(.02, -.02, sit), lerp(-.012, -.1, sit) + .1 * hop - .03 * th, lerp(0, -.06, sit), 6 + 5 * sit + 7 * wr - 17 * sip - 5 * ah, -7 * (1 - sit) + 5 * tw, 0]); A.feet([lerp(.03, .09, sit), .09 * hop, lerp(.06, .34, sit)], [lerp(-.05, -.03, sit), .09 * hop, lerp(-.04, .34, sit)], -10 * sit * Math.max(0, sin(t * 11)), 0);
    const h = kv(t, [0, HOME], [.055, [-.44, .92, .46, 20, 8, 30, .56]], [.09, [-.36, .985, .13, -90, 0, 90, .83], 'in'], [.905, [-.36, .985, .13, -90, 0, 90, .83]], [.95, [-.46, .94, .44, 20, 8, 30, .56]], [1, HOME]);
    // the tankard: off the belt, under the beard, up, and back again
    const c0 = A.pt('hips', [-.225, .5, -.285]), lap = A.pt('spine', [.0, .56, .58]), lips = A.pt('head', [0, 1.165, .43]), get = kf(t, [.17, 0], [.215, 1]) * kf(t, [.88, 1], [.92, 0]), out = kf(t, [.21, 0], [.31, 1], [.84, 1], [.895, 0]), side: V = [-.46, .62, .05], cg = mix(mix(c0, side, Math.sin(Math.min(1, out * 1.6) * Math.PI) * .9), mix(lap, lips, sip), out); cg[1] += .02 * tw;
    const tip = 46 * sip + 24 * kf(t, [.7, 0], [.78, 1], [.82, 0]), [hr, ho] = A.at('hips'), dl = add(app(tr(hr), add(cg, ho, -1)), add(rest('cup'), rest('hips'), -1), -1); A.pos('cup', dl[0], dl[1], dl[2]).put('cup', mul(tr(hr), mul(ry(-90 * out), rz(tip))));
    const hold: V = add(cg, app(mul(ry(-90 * out), rz(tip)), [-.07, 0, 0]));
    const right: Hand = { g: mix([h[0], h[1], h[2]], hold, get), f: mix([0, 1, .01], [-.15, 1, .1], get), pole: [-.9, -.5, -.3] };
    const wring = A.pt('spine', [.02, .80 - .1 * kf(t, [.36, 0], [.42, 1], [.46, 0], [.52, 1], [.57, 0]), .45]), wipe = A.pt('head', [.06, 1.16, .4]), free = Math.max(.001, 1 - Math.max(wr, ah)), knee = A.pt('hips', [.36, .56, .34]), rst = blend([[1 - sit + .001, A.belt()], [sit + .001, { g: knee, f: [-.3, .5, .8], kn: [0, -.5, .8], pole: [1, -.1, -.4] }]]);
    A.hammer(h, 0, 0, blend([[free, rst], [wr + .001, { g: wring, f: [.1 + .5 * tw, 1, 0], kn: [-.8, 0, .5], pole: [1, -.3, -.1] }], [ah + .001, { g: wipe, f: [-.2, 1, 0], kn: [-.8, .2, -.3], pole: [1, .1, .2] }]]), right);
    if (pour > .01) { const top: V = add(wring, [-.015, -.13, .015]), s = 1.35 * pour, dp = add(app(tr(hr), add(top, ho, -1)), add(rest('pour'), rest('hips'), -1), -1); A.pos('pour', dp[0], dp[1], dp[2]).put('pour', tr(hr)).scl('pour', s); } else if (get > .02) A.scl('pour', .01);
    A.look(mix(FWD, cg, wr * .8 + .001), .8, -26 * sip + 5 * sit, kf(t, [.2, 0], [.25, 18], [.3, 0]), 8 * ah + 4 * tw); A.face(Math.max(.95 * sip, .4 * wr), .3 - .9 * wr - 1.2 * ah, 9 * sip + 24 * ah);
  }),
  // arrives from a height, and then the anvil tries to finish the job
  spawn: clip(1.3, (p, t) => {
    const A = new Act(p), y = 1.7 * (1 - kf(t, [0, 0], [.26, 1, 'in'])), sq = kf(t, [.24, 0], [.3, 1, 'out'], [.44, 0]), back = kf(t, [.36, 0], [.54, 1, 'out'], [.62, .85], [.8, 0]), w = sin(t * 5) * back;
    A.body([.02, y - .012 - .22 * sq - .03 * back, -.05 * back, 6 + 34 * sq - 27 * back, -7, 6 * w]); A.feet([.05, y, .06 + .07 * back], [-.07, y + .14 * back, -.04 + .2 * back], -26 * back, -20 * back);
    A.hammer(kv(sq, [0, HOME], [1, [-.6, .84, .3, 88, 15, 0, .42]]).map((v, i) => i === 1 ? v + y : v), 0, 0, blend([[1 - back + .001, A.belt()], [back + .001, { g: [.66, 1.05 + .24 * w, .34 + .2 * sin(t * 5, .25)], f: [.2, .5, .8], pole: [.5, -.6, -.5] }]])); A.look(FWD, .9, 14 * back); A.face(.8 * sq, .9 - 1.9 * back, 14 * back);
  }),
};
/** re-solve only the left arm (idle: its target depends on where the hammer ended up) */
function left(A: Act, h: Hand) { A.arm('L', h); }
