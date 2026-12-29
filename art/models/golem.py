"""Stone Golem - field stones that got up one night. Something green holds them; a bird has not noticed.
`Hewn` (also used by siege and titan) cuts blocks with flat faces and bevelled, chipped edges: few triangles, crisp at any distance."""
from sculpt import *
from necro import Lean
from human import ribbon
from scipy.spatial import ConvexHull, HalfspaceIntersection

ST, ST2, ST3, PALE, MOSS, RUNE = '#6f7376', '#87867e', '#565a60', '#a19e93', '#55752c', '#4cff7a'
unit = lambda v: np.asarray(v, float) / (np.linalg.norm(v, axis=-1, keepdims=np.ndim(v) > 1) + 1e-12)
def ns(P, f, s=0.):
    """smooth noise 0..1 at points"""
    x, y, z = P[..., 0] * f + s, P[..., 1] * f - s, P[..., 2] * f + 2 * s; return .5 + .25 * (np.sin(x * 1.7 + 1.3 * np.sin(y * 1.1 + z)) + np.sin(z * 1.9 + 1.7 * np.sin(x * .9 - y * 1.3)))
def mix(v, c, w): w = np.clip(w, 0, 1)[:, None]; v.col[:] = v.col * (1 - w) + lin(c) * w

class Hewn:
    """convex blocks: planes -> polygons, every polygon drawn in by the bevel, joined by strips. Points keep the normal of their face, so faces are flat and edges catch the light"""
    def __init__(s, m, name, mat='stone', bev=.03, fine=.12, rough=.012, chip=1., seed=1): s.m, s.name, s.mat, s.d, s.rng = m, name, mat, dict(bev=bev, fine=fine, rough=rough, chip=chip), np.random.default_rng(seed); s.out, s.S, s.n = [], [], 0
    def box(s, c, half, rot=(0, 0, 0), bone='chest', col=ST, cut=.75, tilt=5, R=None, taper=0., deep=(.70, .92), **o):
        """a box with its corners and edges knocked off. cut = how many of them, deep = how much stays (1 = none is lost)"""
        h, r, R = np.asarray(half, float), s.rng, rotm(rot) if R is None else R; L = [(unit(np.eye(3)[a] * g + np.where(np.arange(3) == a, 0, np.radians(r.uniform(-tilt, tilt, 3))) - (np.array([0, 1, 0]) * taper * (a != 1) if a != 1 else 0)), h[a]) for a in range(3) for g in (1, -1)]
        for sx in (-1, 0, 1):
            for sy in (-1, 0, 1):
                for sz in (-1, 0, 1):
                    q = np.array([sx, sy, sz]); k = np.abs(q).sum()
                    if k < 2 or r.random() > cut * (1 if k == 3 else .62): continue
                    n = unit(q / h * r.uniform(.75, 1.3, 3)); L.append((n, (np.abs(n) @ h) * r.uniform(*deep) * (1 if k == 3 else 1.06)))
        return s.add(np.array([R @ n for n, _ in L]), np.array([d for _, d in L]), c, bone, col, **o)
    def hull(s, pts, bone='chest', col=ST, **o):
        P = np.asarray(pts, float); c = P.mean(0); H = ConvexHull(P - c); q = np.unique(np.round(H.equations, 5), axis=0); return s.add(q[:, :3], -q[:, 3], c, bone, col, **o)
    def add(s, N, D, c, bone, col, bev=None, fine=None, rough=None, chip=None, tone=None, mat=None, em=0.):
        o = {**s.d, **{k: v for k, v in dict(bev=bev, fine=fine, rough=rough, chip=chip).items() if v is not None}}; bev, fine, rough, chip = o['bev'], o['fine'], o['rough'], o['chip']; c = np.asarray(c, float); s.S.append((N, D + N @ c)); tone = s.rng.uniform(.86, 1.14) if tone is None else tone
        P = HalfspaceIntersection(np.column_stack([N, -D]), np.zeros(3)).intersections; on = np.abs(N @ P.T - D[:, None]) < 1e-5; own = np.arange(len(P))
        for i in range(len(P)):
            for j in range(i):
                if own[j] == j and np.linalg.norm(P[i] - P[j]) < bev * .8: own[i] = j; break
        F = []
        for i in range(len(N)):
            k = np.unique(own[on[i]]);
            if len(k) < 3: continue
            q = P[k] - P[k].mean(0); e = unit(np.cross(N[i], (.31, .2, .93))); k = k[np.argsort(np.arctan2(q @ np.cross(N[i], e), q @ e))]; F.append((N[i], k))
        V, Nn, W, T, corner, edge, off = [], [], [], [], {}, {}, float(s.rng.uniform(0, 9))
        def put(p, n, w): V.append(p); Nn.append(n); W.append(w); return len(V) - 1
        for f, (n, k) in enumerate(F):
            Q = P[k]; m_ = len(k); cen = Q.mean(0); ed = np.roll(Q, -1, 0) - Q; inn = np.cross(n, unit(ed)); rm = max(1e-4, np.min(((cen - Q) * inn).sum(1))); b = min(bev, .42 * rm); a, d = unit(np.roll(Q, 1, 0) - Q), unit(ed); I = Q + (a + d) * (b / np.maximum(np.linalg.norm(np.cross(a, d), axis=1), .5))[:, None]; loop = []
            for j in range(m_):
                j2 = (j + 1) % m_; L = np.linalg.norm(ed[j]); g = max(1, int(round(L / fine))); x = [put(I[j], n, 0)]; corner[(f, k[j])] = x[0]
                for u in range(1, g): t = u / g; e0 = Q[j] + ed[j] * t; ch = max(0., ns(e0 + c, 19, off) - .52) * 2.6 * chip * b; x.append(put(I[j] * (1 - t) + I[j2] * t + inn[j] * min(ch, .4 * rm), n, 0))
                edge[(k[j], k[j2])] = x; loop += x
            for j in range(m_): edge[(k[j], k[(j + 1) % m_])] = edge[(k[j], k[(j + 1) % m_])] + [corner[(f, k[(j + 1) % m_])]]
            p0 = np.array([V[i] for i in loop]); d0 = np.linalg.norm(cen - p0, axis=1); w1 = min(1.6 * b, .45 * rm); ks = [1 - w1 / np.maximum(d0, 1e-6)] + [np.full(len(loop), q) for q in np.linspace(1, 0, max(1, int(round(rm / fine / 1.15))) + 1)[1:-1] * .9]; prev = loop
            for q in ks: ring = [put(cen + (p0[i] - cen) * q[i], n, 1) for i in range(len(loop))]; T += [t for i in range(len(loop)) for i2 in ((i + 1) % len(loop),) for t in ((prev[i], prev[i2], ring[i2]), (prev[i], ring[i2], ring[i]))]; prev = ring
            mid = put(cen, n, 1); T += [(prev[i], prev[(i + 1) % len(prev)], mid) for i in range(len(prev))]
        for (a, b_), A in edge.items():
            if a < b_ and (b_, a) in edge: Bv = edge[(b_, a)][::-1]; T += [t for i in range(min(len(A), len(Bv)) - 1) for t in ((A[i + 1], A[i], Bv[i]), (A[i + 1], Bv[i], Bv[i + 1]))]
        for v in np.unique(own):
            q = [i for (f, k), i in corner.items() if k == v]
            if len(q) < 3: continue
            x = np.array([V[i] for i in q]); nn = unit(sum(Nn[i] for i in q)); e = unit(np.cross(nn, (.31, .2, .93))); r = x - x.mean(0); q = [q[i] for i in np.argsort(np.arctan2(r @ np.cross(nn, e), r @ e))]; T += [(q[0], q[i], q[i + 1]) for i in range(1, len(q) - 1)]
        V, Nn, W, T = np.array(V) + c, np.array(Nn), np.array(W, float), np.array(T); h_ = lambda q: ns(q, 5.5, off)
        G = np.column_stack([(h_(V + e) - h_(V - e)) / .02 for e in np.eye(3) * .01]); G -= (G * Nn).sum(1)[:, None] * Nn; V = V + Nn * (rough * 2 * (h_(V) - .5) * W)[:, None]; Nn = unit(Nn - G * (rough * 2 * W)[:, None])
        x = np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]]); ar = np.linalg.norm(x, axis=1); T, x = T[ar > 1e-9], x[ar > 1e-9]; fl = (x * Nn[T].mean(1)).sum(1) < 0; T[fl] = T[fl][:, [0, 2, 1]]
        s.out.append((V, T + s.n, Nn, np.tile(lin(col) * tone, (len(V), 1)), W, np.full(len(V), s.m.bi[bone]), np.full(len(V), MAT_ID[mat or s.mat], float), np.full(len(V), em))); s.n += len(V); return s
    def done(s, paint=None):
        V, T, N, C, W, B, M, E = (np.concatenate(q) for q in zip(*s.out))
        def f(v): v.nrm[:] = v.fn; v.cur[:] = np.where(v.flat > .5, np.minimum(v.cur, .1), .55); paint and paint(v)
        return s.m.mesh(s.name, V, T, C, M, (B, B, 0), f, em=E, cull=None, extra=dict(fn=N.astype(np.float32), flat=W))
    def hit(s, p, d, k=None):
        """where a ray meets the blocks (all, or those numbered in k): point and normal"""
        p, d = np.asarray(p, float), unit(d); best = (9e9, None)
        for N, D in (s.S if k is None else [s.S[i] for i in k]):
            q = N @ d; t = (D - N @ p) / np.where(np.abs(q) < 1e-9, 1e-9, q); a = np.where(q < 0, t, -9e9); b = np.where(q > 0, t, 9e9).min(); i = a.argmax()
            if a[i] < b and a[i] < best[0]: best = (a[i], N[i])
        assert best[1] is not None, 'the ray misses the stones'; return p + d * best[0], best[1]

def sheet(P, th):
    """a thin cloth from a grid of points [along][across]: two faces and a hem"""
    P = np.asarray(P, float); a, b = P.shape[:2]; n = unit(np.cross(np.gradient(P, axis=0).reshape(-1, 3), np.gradient(P, axis=1).reshape(-1, 3))); Q = P.reshape(-1, 3); k = a * b; V = np.vstack([Q + n * th / 2, Q - n * th / 2]); N = np.vstack([n, -n]); g = np.arange(k).reshape(a, b)
    q = np.stack([g[:-1, :-1], g[1:, :-1], g[1:, 1:], g[:-1, 1:]], -1).reshape(-1, 4); T = np.vstack([q[:, [0, 1, 2]], q[:, [0, 2, 3]], q[:, [2, 1, 0]] + k, q[:, [3, 2, 0]] + k]); r = np.concatenate([g[:, 0], g[-1, 1:], g[-2::-1, -1], g[0, -2:0:-1]]); r2 = np.roll(r, -1); T = np.vstack([T, np.column_stack([r2, r, r + k]), np.column_stack([r2, r + k, r2 + k])]); return V, T, N

def rock(v):
    """light tops, dark undersides, bright edges, moss where rain stays"""
    n, up = ns(v.pos, 6), v.nrm[:, 1]; v.col[:] *= ((.80 + .34 * ns(v.pos, 11, 3)) * (.66 + .4 * np.clip(up * .6 + .6, 0, 1)))[:, None]; mix(v, '#3c3a3c', (.5 - v.ao) * 1.5); mix(v, '#6b5d4a', np.clip(ns(v.pos, 4.3, 7) * 2 - 1.35, 0, .4))
    e = v.flat < .5; v.col[e] = v.col[e] * 1.25 + lin('#8d8878') * .16; w = np.clip((up - .62) * 3 + (n - .55) * 4.2, 0, .95) * (v.y > .3) * getattr(v, 'wet', 1.); mix(v, MOSS, w); v.col[:] *= (1 + .5 * w * (ns(v.pos, 31, 2) - .5))[:, None]


def make():
    B = {
        'root': (None, (0, 0, 0)), 'hips': ('root', (0, 1.02, 0)), 'spine': ('hips', (0, 1.22, 0)), 'chest': ('spine', (0, 1.55, 0)),
        'neck': ('chest', (0, 1.95, .34)), 'head': ('neck', (0, 2.0, .44)), 'jaw': ('head', (0, 1.93, .5)),
        'rockL': ('chest', (.36, 2.28, -.18)), 'rockR': ('chest', (-.34, 2.24, -.2)), 'nest': ('chest', (.1, 2.55, -.12)),
        'clav*': ('chest', (.34, 2.0, 0)), 'armU*': ('clav*', (.82, 2.04, 0)), 'armL*': ('armU*', (1.05, 1.55, .02)), 'hand*': ('armL*', (1.2, 1.05, .1)),
        'legU*': ('hips', (.3, .95, 0)), 'legL*': ('legU*', (.38, .58, .03)), 'foot*': ('legL*', (.42, .2, 0)),
        'rag': ('chest', (0, 1.86, .62)), 'rag2': ('rag', (.04, 1.62, .72)),
    }
    m = Lean('golem', B, 2.9, bounds=((-1.75, -.1, -1.0), (1.85, 3.15, 1.35)), info={'tip': {'hand.L': [1.3, .65, .3]}, 'mouth': [0, 1.93, .68]})
    m.budget = 9000; m.keep = {'face': 2.2, 'eyes': 2.0, 'fist': 1.3, 'scarf': 1.5, 'tails': 1.4, 'nest': 1.7, 'eggs': 1.5, 'caps': 1.7, 'ward': 2, 'wardcut': 1.5, 'moss': .8}

    # ---- the body: hewn boulders, no two from the same field
    H = Hewn(m, 'stones', bev=.034, fine=.13, rough=.016, seed=12)
    H.box((0, 1.72, .02), (.53, .35, .38), (4, 5, -3), 'chest', ST, deep=(.78, .94)); H.box((.31, 2.03, -.07), (.33, .26, .32), (0, 20, 14), 'chest', ST); H.box((-.31, 2.01, -.05), (.32, .25, .32), (6, -18, -16), 'chest', ST2); H.box((0, 2.15, -.27), (.39, .33, .29), (-18, 8, 5), 'chest', ST3)
    H.box((.44, 2.35, -.2), (.23, .19, .22), (10, 30, 24), 'rockL', ST2); H.box((-.4, 2.29, -.24), (.21, .17, .19), (-12, -25, -30), 'rockR', PALE)
    H.box((0, 1.3, .03), (.31, .165, .25), (0, -12, 4), 'spine', ST3); H.box((0, 1.02, 0), (.37, .165, .27), (0, 8, -3), 'hips', ST); H.box((0, .92, .14), (.16, .13, .15), (12, 0, 40), 'hips', ST3)
    for s, sd in ((1, 'L'), (-1, 'R')):
        H.box((s * .34, .76, .01), (.185, .195, .195), (3, 14 * s, 8 * s), 'legU.' + sd, ST2); H.box((s * .41, .41, .04), (.21, .185, .22), (-6, -10 * s, 4 * s), 'legL.' + sd, ST); H.box((s * .41, .5, .24), (.13, .1, .07), (-14, 6 * s, 5 * s), 'legL.' + sd, PALE, bev=.022)
        H.box((s * .43, .135, -.02), (.25, .135, .27), (0, 10 * s, 0), 'foot.' + sd, ST3)
        for i, (x, w, z) in enumerate(((-.165, .08, .3), (.0, .088, .34), (.17, .078, .29))): H.box((s * (.45 + x), .085, z + .04), (w, .085, .14), (4, (8 + x * 70) * s, 0), 'foot.' + sd, ST if i % 2 else ST2, bev=.022, fine=.1)
        H.box((s * .86, 2.09, 0), (.31, .27, .31), (8, 12 * s, -22 * s), 'armU.' + sd, ST2 if s > 0 else ST, deep=(.74, .92)); H.box((s * .98, 2.24, .02), (.22, .1, .24), (6, 30 * s, -30 * s), 'armU.' + sd, ST if s > 0 else PALE, bev=.028)
        H.box((s * 1.0, 1.72, .01), (.165, .205, .175), (0, 20 * s, 24 * s), 'armU.' + sd, ST3)
    H.box((1.13, 1.34, .06), (.22, .235, .225), (-6, 15, 24), 'armL.L', ST); H.box((1.25, 1.38, .13), (.13, .17, .15), (-8, 32, 26), 'armL.L', PALE, bev=.026)
    H.done(rock)

    # ---- left: a fist, four fingers folded under, the thumb across them
    K = Hewn(m, 'fist', bev=.026, fine=.1, rough=.009, seed=5); Rh, O = rotm((8, 14, 8)), np.array([1.3, .80, .19]); f = lambda c, h, r=(0, 0, 0), col=ST2, **o: K.box(O + Rh @ np.array(c), h, R=Rh @ rotm(r), bone='hand.L', col=col, **o)
    f((-.01, .07, -.03), (.35, .25, .27), (6, 0, 0), ST2, bev=.036, deep=(.74, .9)); f((.02, -.2, -.02), (.28, .15, .2), (0, 0, 0), ST3); f((.06, .24, -.03), (.2, .08, .18), (-10, 20, -6), ST, bev=.028)
    for i, (x, w, l) in enumerate(((-.265, .087, .15), (-.085, .094, .165), (.095, .09, .155), (.268, .078, .135))):
        f((x, -.02, .315), (w, l, .1), (-10, x * 14, x * 10), (PALE, ST2, ST, ST2)[i], cut=.5, deep=(.8, .94)); f((x, -.23, .24), (w * .96, .085, .16), (10, x * 14, 0), (ST, ST3, ST2, ST3)[i], cut=.5, deep=(.8, .94)); f((x, .115, .3), (w * .82, .05, .075), (-28, 0, 0), PALE, cut=.4, bev=.02)
    f((-.4, .0, .1), (.095, .14, .13), (-14, 0, 14), ST); f((-.36, -.17, .33), (.1, .075, .15), (18, 34, 0), PALE, cut=.6); f((-.22, -.235, .435), (.13, .068, .07), (4, 10, -8), ST2, cut=.6)
    K.done(rock)

    # ---- right: a broken temple column, fluted, snapped off at the business end
    A, C = np.array([-1.0, 1.62, 0]), np.array([-1.37, .47, .25]); ax = unit(C - A); L = np.linalg.norm(C - A); ex = unit(np.cross(ax, (0, 0, 1))); ez = np.cross(ex, ax); NF, SUB = 12, 6; n = NF * SUB; th = np.arange(n) * 2 * np.pi / n; rn = np.random.default_rng(3); fl = np.abs(np.sin(th * NF / 2))
    end = 1 - .15 * np.interp(th, np.linspace(0, 2 * np.pi, 10), [.1, 1.2, .3, .0, .9, 1.7, .5, .15, 1.0, .1]) - .02 * rn.random(n); rows, V, N = [.10, .19, .4, .6, .8, 1.0], [], []
    for u in rows:
        w = u if u < .75 else (.8 * .0 + u * end); r = (.232 + .012 * np.sin(u * 3)) - (.034 if .12 < u else .0) * fl ** .8; p = A + np.outer(w * L, ax) + (np.outer(np.cos(th), ex) + np.outer(np.sin(th), ez)) * r[:, None]; V.append(p)
        dr = np.gradient(r) / np.gradient(np.unwrap(th)); e, t = np.outer(np.cos(th), ex) + np.outer(np.sin(th), ez), np.outer(-np.sin(th), ex) + np.outer(np.cos(th), ez); N.append(unit(e * r[:, None] - t * dr[:, None]))
    k = len(rows); g = np.arange(k * n).reshape(k, n); q = np.stack([g[:-1], np.roll(g, -1, 1)[:-1], np.roll(g, -1, 1)[1:], g[1:]], -1).reshape(-1, 4); T = np.vstack([q[:, [0, 1, 2]], q[:, [0, 2, 3]]]); V, N = np.vstack(V), np.vstack(N); side = len(V)
    lip = V[-n:]; ins = A + ax * (L * (.86 + .07 * ns(lip, 9)))[:, None] + (lip - A - ((lip - A) @ ax)[:, None] * ax) * .55; mid = (A + ax * L * .93)[None]; V2 = np.vstack([lip, ins, mid]); b = side; T = np.vstack([T, [(b + i, b + (i + 1) % n, b + n + i) for i in range(n)], [(b + n + i, b + (i + 1) % n, b + n + (i + 1) % n) for i in range(n)], [(b + n + i, b + n + (i + 1) % n, b + 2 * n) for i in range(n)]]); V = np.vstack([V, V2]); N = np.vstack([N, np.tile(ax, (len(V2), 1))])
    x = np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]]); q = (x * N[T].mean(1)).sum(1) < 0; T[q] = T[q][:, [0, 2, 1]]; rid = np.concatenate([np.tile(fl, k), np.full(len(V2), .4)]); far = (V - A) @ ax / L
    def pil(v):
        v.nrm[:] = v.fn; v.cur[:] = np.where(v.rid < .3, .5, -.1); v.col[:] *= ((.62 + .5 * (1 - v.rid)) * (.84 + .28 * ns(v.pos, 9)))[:, None]; mix(v, '#e0d8c0', (v.far > .9) * .35); mix(v, '#6d5b45', (ns(v.pos, 5, 4) - .62) * 2); mix(v, '#3c3a3c', (.5 - v.ao) * 1.3); mix(v, MOSS, np.clip(v.nrm[:, 1] * 1.8 + (ns(v.pos, 7) - .5) * 3 - .5, 0, .85) * (v.far < .75))
    m.mesh('pillar', V, T, '#b3aa92', 'stone', 'armL.R', pil, cull=None, extra=dict(fn=N.astype(np.float32), rid=rid, far=far)); Ra = np.column_stack([ex, -ax, ez])
    P = Hewn(m, 'capital', bev=.022, fine=.12, rough=.006, seed=9); P.box(A + ax * L * .035, (.31, .055, .31), R=Ra @ rotm((0, 20, 0)), bone='armL.R', col='#b3aa92', cut=.35, deep=(.86, .95), tilt=2); P.box(A + ax * L * .115, (.265, .035, .265), R=Ra @ rotm((0, 20, 0)), bone='armL.R', col='#a0977f', cut=1, deep=(.8, .84), tilt=1)
    P.box(C + ax * -.02 + (.05, .03, .06), (.08, .13, .07), R=Ra @ rotm((8, 40, 14)), bone='hand.R', col='#c4bba2'); P.box(C - ax * .05 + (-.09, .02, -.03), (.065, .1, .06), R=Ra @ rotm((-10, 10, -12)), bone='hand.R', col='#b3aa92'); P.done(rock)

    # ---- green rune light packed into every joint
    def pulse(v): v.em[:] = 1.6 + .8 * np.sin(v.x * 23) * np.sin(v.y * 19 + v.z * 11)
    def light(name, bone, c, r): m.part(name, h=.055, mat='glow', col=RUNE, bone=bone, rigid=True, noAO=True, paint=pulse).ellipsoid(c, r)
    light('lw', 'spine', (0, 1.17, .02), (.23, .14, .18)); light('lc', 'chest', (0, 1.45, .06), (.3, .1, .24)); light('ln', 'chest', (0, 1.94, .2), (.27, .14, .2))
    for s, sd in ((1, 'L'), (-1, 'R')):
        light('ls' + sd, 'clav.' + sd, (s * .6, 1.98, 0), (.14, .15, .16)); light('le' + sd, 'armL.' + sd, (s * 1.05, 1.54, .02 if s > 0 else .1), (.14, .14, .14) if s > 0 else (.11, .11, .16))
        light('lh' + sd, 'legU.' + sd, (s * .3, .93, 0), (.14, .11, .14)); light('lk' + sd, 'legL.' + sd, (s * .38, .58, .03), (.14, .09, .14)); light('la' + sd, 'foot.' + sd, (s * .42, .26, .02), (.14, .08, .14))
    light('lwr', 'hand.L', (1.2, 1.085, .12), (.15, .09, .15))
    # a ward cut into the breast: whoever wrote it is not answering letters
    rd = m.part('wardcut', h=.02, mat='void', col='#141710', bone='chest', rigid=True, noAO=True); rn_ = m.part('ward', h=.017, mat='glow', col=RUNE, bone='chest', rigid=True, noAO=True, em=.8); cx, cy = .17, 1.585
    def cut(pts, w=.017):
        q = np.array([H.hit((cx + x, cy + y, 2), (0, 0, -1), [0])[0] for x, y in pts]); [(rd.capsule(a_ - (0, 0, .012), b_ - (0, 0, .012), w * 1.75), rn_.capsule(a_ + (0, 0, .001), b_ + (0, 0, .001), w)) for a_, b_ in zip(q, q[1:])]
    cut([(.125 * np.sin(a), .125 * np.cos(a)) for a in np.linspace(-2.45, 2.45, 13)]); cut([(0, .185), (0, .05)]); cut([(0, .05), (0, -.18)]); cut([(0, .03), (.07, .085)]); cut([(0, -.05), (-.07, .005)])

    # ---- the face: low between the shoulders, hewn with an axe, and not happy to be up
    F = Hewn(m, 'face', bev=.016, fine=.06, rough=.004, seed=21, chip=.6); h = lambda c, hf, r=(0, 0, 0), col=PALE, bone='head', **o: F.box(c, hf, r, bone, col, **{'tilt': 3, 'cut': .7, 'deep': (.82, .94), 'tone': 1, **o})
    h((0, 2.08, .41), (.235, .185, .165), (4, 0, 0), ST2, bev=.024); h((0, 2.225, .5), (.18, .05, .13), (14, 0, 3), ST2)
    for s in (1, -1):
        h((s * .132, 2.158, .635), (.132, .046, .08), (12, s * 14, s * 17), PALE, cut=.5); h((s * .245, 2.07, .5), (.043, .12, .1), (0, s * 10, s * -5), ST)                                  # brow, temple
        h((s * .160, 1.982, .60), (.078, .05, .08), (-10, s * 26, s * -16), PALE)                                                                                                      # cheekbone
        h((s * .2, 1.895, .5), (.05, .1, .1), (6, s * 8, s * 7), ST, 'jaw')
    F.hull([(x * s, y, z) for s in (1, -1) for x, y, z in ((.034, 2.15, .62), (.030, 2.145, .705), (.078, 2.005, .63), (.072, 1.99, .735), (.036, 2.0, .795), (.032, 1.97, .755))], 'head', '#b3afa2', tone=1)              # a broken wedge of a nose
    h((0, 1.95, .62), (.12, .024, .07), (4, 0, 0), ST2); h((0, 1.845, .585), (.18, .054, .12), (-5, 0, 0), ST2, 'jaw', bev=.02); h((0, 1.832, .69), (.09, .054, .05), (-14, 0, 0), PALE, 'jaw')                    # lip, jaw, chin
    for x, w, l in ((-.128, .024, .050), (-.069, .026, .032), (-.008, .027, .035), (.054, .026, .030), (.120, .025, .054)): F.box((x, 1.890 + l * .55, .688 - abs(x) * .30), (w, l, .022), (-6, x * 170, x * -40), 'jaw', '#d8d2be', cut=.3, tilt=4, bev=.008, fine=.09, tone=1)
    F.done(lambda v: (v.__setattr__('wet', (v.y > 2.2) * .9), rock(v), mix(v, '#15170f', np.exp(-(((np.abs(v.x) - .112) / .085) ** 2 + ((v.y - 2.07) / .045) ** 2)) * (v.z > .5) * (v.z < .655) * 1.6)))
    q = m.part('mouth', h=.022, mat='void', col='#0d100b', bone='head', rigid=True, noAO=True); q.box((0, 1.912, .60), (.135, .045, .05), rnd=.02); m.part('throat', h=.022, mat='glow', col=RUNE, bone='head', rigid=True, noAO=True, em=.5).box((0, 1.925, .645), (.09, .007, .012), rnd=.004)
    E = Hewn(m, 'eyes', mat='glow', bev=.006, fine=.1, rough=0, chip=0, seed=2)
    for s in (1, -1):
        E.hull([(s * (.118 + a), 2.066 + b, z) for a, b, w in ((-.062, -.022, .0), (-.012, -.036, .012), (.046, -.016, .006), (.068, .030, -.006), (.03, .040, .004), (-.055, .012, .006)) for z in (.59, .642 + w)], 'head', '#5dff6a', tone=1, em=.6)
        E.hull([(s * (.118 + .02 * np.cos(a)), 2.066 + .022 * np.sin(a), z) for a in np.arange(6) * 1.0472 for z in (.6, .662)], 'head', '#f4ffd8', tone=1, em=2.4)
    E.done()

    # ---- the scarf: somebody tied it round the neck, tight, so that it would not catch cold
    def wool(v): v.nrm[:] = v.fn; v.col[:] *= (.62 + .46 * np.clip(v.fold, 0, 1))[:, None]; v.col[:] *= (.9 + .2 * ns(v.pos, 26))[:, None]; v.col[v.hem > .5] *= .45
    a = np.radians(np.linspace(-150, 150, 41)); u = np.linspace(0, 1, 15); G = np.zeros((41, 15, 3)); fold = np.zeros((41, 15))
    for i, t in enumerate(a):
        c = np.cos(t); tk = np.clip((abs(np.degrees(t)) - 80) / 70, 0, 1); y0 = 1.775 + .21 * (1 - c) - .05 * tk; fo = .5 + .5 * np.sin(2 * np.pi * (2.6 * u + .22 * np.sin(2.3 * t + .6) + .1 * np.sin(5 * t))); r = .085 * np.sin(np.pi * np.clip(u * 1.05, 0, 1)) ** .7 + .026 * fo; fold[i] = fo
        G[i] = np.column_stack([(.36 + r) * np.sin(t) * (1 + .12 * tk), y0 + .105 - (.235 - .07 * tk) * u - .012 * np.sin(4 * t), .335 + (.335 + r) * c * (1 + .1 * tk)])
    V, T, N = sheet(G, .03); x = np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]]); hem = np.tile((np.abs(u - .5) > .49)[None], (41, 1)).ravel()
    m.mesh('scarf', V, T, '#d0d0d0', 'team', 'chest', wool, cull=None, extra=dict(fn=N.astype(np.float32), fold=np.tile(fold.ravel(), 2), hem=np.tile(hem, 2) * 0.))
    VV, TT, NN, FF, HH, o = [], [], [], [], [], 0
    for x0, w0, ln, sl, ph, z0 in ((-.17, .085, .47, -.13, 0., .735), (-.06, .08, .36, .16, 1.3, .755)):          # two ends, wind-torn
        r, c = 15, 9; G = np.zeros((r, c, 3)); fo = np.zeros((r, c)); X = np.linspace(-1, 1, c)
        for i, t in enumerate(np.linspace(0, 1, r)): cut_ = np.interp(X, [-1, -.6, -.25, .1, .5, 1], [-.02, -.12, -.01, -.16, -.03, -.10]) * t ** 3; w = w0 * (.62 + .62 * t ** .7); fw = np.sin(X * 3.6 + ph + t * 1.5) * (.022 * (1 - .4 * t)); G[i] = np.column_stack([x0 + sl * t + X * w, 1.76 - (ln * t + cut_ * 1.3 * (1 if ln > .4 else .8) * -1 * -1), z0 + .03 * np.sin(t * 2.6) + fw]); fo[i] = .5 + fw * 24
        V, T, N = sheet(G, .02); VV.append(V); TT.append(T + o); NN.append(N); FF.append(np.tile(fo.ravel(), 2)); hm = np.zeros((r, c)); hm[-3:-2] = 1; HH.append(np.tile(hm.ravel(), 2)); o += len(V)
    V, N = np.vstack(VV), np.vstack(NN); w = np.clip((1.70 - V[:, 1]) / .16, 0, 1); m.mesh('tails', V, np.vstack(TT), '#d0d0d0', 'team', (np.full(len(V), B_ := m.bi['rag']), np.full(len(V), m.bi['rag2']), w * .999), wool, cull=None, extra=dict(fn=N.astype(np.float32), fold=np.concatenate(FF), hem=np.concatenate(HH)))
    w1, w2 = np.linspace(-2.0, 2.0, 11), np.linspace(-1, 1, 11); G = np.array([np.column_stack([-.115 + .068 * w2 * (1 - .28 * np.cos(q)) + .012 * q, np.full(11, 1.785) + .072 * np.sin(-q) - .01 * w2, .745 + .052 * np.cos(q) + .012 * np.sin(w2 * 7 + q)]) for q in w1]); V, T, N = sheet(G, .026)
    m.mesh('knot', V, T, '#d0d0d0', 'team', 'rag', wool, cull=None, extra=dict(fn=N.astype(np.float32), fold=np.tile(np.tile(.5 + .5 * np.sin(w2 * 7), 11), 2) + .15, hem=np.zeros(len(V))))

    # ---- tenants: a nest, mushrooms, cushions of moss
    ns_ = m.part('nest', h=.028, mat='wood', col='#86683e', bone='nest', rigid=True, disp=('strands', .02, 16)); C = np.array([.1, 2.55, -.12])
    ns_.ellipsoid(C - (0, .03, 0), (.19, .07, .19))
    for i, (r, y) in enumerate(((.2, .0), (.22, .055), (.18, .09))): ns_.torus(C + (0, y, 0), r, .036, rot=((i - 1) * 7, i * 40, (i % 2) * 8 - 4))
    for i in range(6):
        a = i * 1.1; p0 = C + (.21 * np.cos(a), .03, .21 * np.sin(a)); ns_.capsule(p0, p0 + (-.17 * np.sin(a), .06, .17 * np.cos(a)), .018, .01)
    eg = m.part('eggs', h=.022, mat='bone', col='#bfe0dc', bone='nest', rigid=True); [eg.ellipsoid(C + d, (.055, .072, .055)) for d in ((-.06, .09, .02), (.06, .085, .05), (.02, .09, -.07))]
    st = m.part('stalks', h=.025, mat='bone', col='#cdbf9c', bone='chest', rigid=True); cp = m.part('caps', h=.022, mat='skin', col='#9c3524', bone='chest', rigid=True, k=.012, paint=lambda v: (v.col.__imul__((.62 + .5 * np.clip(v.nrm[:, 1], 0, 1))[:, None]), mix(v, '#cbb98f', (-v.nrm[:, 1] - .3) * 2))); do = m.part('dots', h=.02, mat='bone', col='#e4d8ba', bone='chest', rigid=True)
    top = lambda x, z: H.hit((x, 4, z), (0, -1, 0))[0]
    for x, z, r, bn in ((-.3, .1, .12, 'chest'), (-.47, .13, .075, 'chest'), (-.16, .02, .07, 'chest'), (.9, -.1, .1, 'armU.L'), (.76, .1, .065, 'armU.L')):
        y = top(x, z)[1] + .04; st.capsule((x, y - .08, z), (x, y + r * .8, z), r * .3, r * .24, bone=bn); cp.ellipsoid((x, y + r * .8, z), (r, r * .78, r), bone=bn); cp.ellipsoid((x, y + r * .42, z), (r * 1.1, r * .4, r * 1.1), bone=bn, op='sub'); [do.ellipsoid((x + r * .62 * np.sin(q), y + r * (.95 + .5 * (.72 if j else 1.15)), z + r * .62 * np.cos(q)) if j else (x, y + r * 1.53, z), (r * .18, r * .08 + .012, r * .18), bone=bn) for j, q in enumerate((0, .6, 2.4, 4.2)) if r > .09]
    mo = m.part('moss', h=.04, mat='leaf', col=MOSS, bone='chest', rigid=True, k=.03, disp=('lump', .02, 15), paint=lambda v: v.col.__imul__((.62 + .5 * np.clip(v.nrm[:, 1], 0, 1) + .5 * (ns(v.pos, 34) - .5))[:, None]))
    for x, z, r, bn in ((-.02, -.36, .17, 'chest'), (-.12, -.2, .13, 'chest'), (.97, -.02, .15, 'armU.L'), (.86, -.14, .12, 'armU.L'), (-1.0, .04, .16, 'armU.R'), (-.88, -.08, .13, 'armU.R'), (-.8, .1, .1, 'armU.R'), (.46, -.22, .12, 'rockL'), (-.42, -.27, .1, 'rockR')): p = top(x, z); mo.ellipsoid(p - (0, .02, 0), (r, .05, r * .9), bone=bn)
    gh = m.stand_in(bone='chest', rigid=True); [gh.box(c, h_, rot=r, rnd=.05) for c, h_, r in (((0, 1.72, .02), (.48, .32, .33), (4, 5, -3)), ((.31, 2.03, -.07), (.28, .21, .27), (0, 20, 14)), ((-.31, 2.01, -.05), (.27, .2, .27), (6, -18, -16)), ((0, 2.15, -.27), (.34, .28, .24), (-18, 8, 5)), ((.86, 2.09, 0), (.26, .22, .26), (8, 12, -22)), ((-.86, 2.09, 0), (.26, .22, .26), (8, -12, 22)))]
    return m
