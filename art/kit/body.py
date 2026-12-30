"""A whole body with real muscles, fitted to the bones of a champion. The surface comes from the MakeHuman base mesh (CC0, see body_prep.py); proportions, exaggeration, armour and paint are ours.
  bd = Body(m, {'male': 0, 'muscle': 1, 'torso-vshape-incr': .6}, thick={'armU': 1.15}, trunk=[(1.1, .95, 1), (1.35, .8, .9), (1.75, 1.15, 1.1)], cut=1.6)
  bd.skin(keep=lambda v: v[:, 1] > .9, col='#8f3d27', paint=...)      visible flesh as a finished surface
  p.vol(bd.field(), .02, shell=.02)                                    armour: a shell that lies 2 cm above the flesh, cut to size with the usual clips
Lengths of `thick` are factors on the natural thickness; `trunk` rows are (height in the model, width factor, depth factor)."""
import os
import numpy as np
from sculpt import lin, smooth_normals, MAT_ID
Z = np.load(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'body.npz')); TN = {n: i for i, n in enumerate(Z['t_names'].tolist())}; TA, TI, TD = Z['t_at'], Z['t_i'], Z['t_d'].astype(np.float32) / 500
NS = int(Z['n']); BN = Z['bones'].tolist(); JN = {n: NS + i for i, n in enumerate(Z['joints'].tolist())}
unit = lambda v: np.asarray(v, float) / (np.linalg.norm(v) + 1e-12)
def swing(a, b):
    """the shortest turn that brings direction a onto b"""
    a, b = unit(a), unit(b); v, c = np.cross(a, b), a @ b; K = np.array([[0, -v[2], v[1]], [v[2], 0, -v[0]], [-v[1], v[0], 0]]); return np.eye(3) + K + K @ K / (1 + c)
def shape(morph):
    m = dict(morph); V = Z['v'].astype(np.float32).copy(); male, old, mus, wt, cup, firm, ideal = (m.pop(k, d) for k, d in (('male', .5), ('old', 0), ('muscle', .5), ('weight', .5), ('cup', .5), ('firm', .5), ('ideal', 0)))
    def add(n, k):
        i = TN.get(n)
        if i is None: return False
        a, b = TA[i], TA[i + 1]; V[TI[a:b]] += TD[a:b] * k; return True
    t3 = lambda v: (max(0, 1 - 2 * v), 1 - abs(2 * v - 1), max(0, 2 * v - 1)); M, W_ = list(zip(('minmuscle', 'averagemuscle', 'maxmuscle'), t3(mus))), list(zip(('minweight', 'averageweight', 'maxweight'), t3(wt)))
    for g, gw in (('male', male), ('female', 1 - male)):
        for a, aw in (('young', 1 - old), ('old', old)):
            if gw * aw: add(f'caucasian-{g}-{a}', gw * aw)
            for mn, mw in M:
                for wn, ww in W_:
                    if gw * aw * mw * ww: add(f'universal-{g}-{a}-{mn}-{wn}', gw * aw * mw * ww)
        for mn, mw in M:
            if gw * mw * ideal: add(f'{g}-young-{mn}-averageweight-idealproportions', gw * mw * ideal)
            if g == 'female' and gw:
                for wn, ww in W_:
                    for cn, cw in zip(('mincup', 'averagecup', 'maxcup'), t3(cup)):
                        for fn, fw in zip(('minfirmness', 'averagefirmness', 'maxfirmness'), t3(firm)):
                            if mw * ww * cw * fw: add(f'female-young-{mn}-{wn}-{cn}-{fn}', gw * mw * ww * cw * fw)
    for n, k in m.items():
        hit = add(n, k)
        for p in ('l-', 'r-'): hit |= add(p + n, k)
        if not hit: raise KeyError('no such shape control: ' + n)
    return V.astype(float)
def adj(F, n):
    e = np.vstack([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 3]], F[:, [3, 0]]]); e = np.unique(np.sort(e, 1), axis=0); return e, np.maximum(np.bincount(e.ravel(), minlength=n), 1)
def relax(X, F, it, k=.5):
    e, dg = adj(F, len(X)); X = X.copy()
    for _ in range(it):
        s = np.zeros_like(X); np.add.at(s, e[:, 0], X[e[:, 1]]); np.add.at(s, e[:, 1], X[e[:, 0]]); X += k * (s / dg[:, None] - X)
    return X
def catmull(X, F, soft=()):
    """one step of subdivision: four faces for every one, round where the old corners were. X = positions and anything else that belongs to a point, side by side; soft = columns that are only averaged"""
    n = len(X); c = X[F].mean(1); E = np.vstack([F[:, [i, (i + 1) % 4]] for i in range(4)]); key, inv = np.unique(np.sort(E, 1), axis=0, return_inverse=True); inv = inv.ravel(); m = len(key); f = np.tile(np.arange(len(F)), 4); cnt = np.bincount(inv, minlength=m); mid = X[key].mean(1)
    fs = np.zeros((m, X.shape[1])); np.add.at(fs, inv, c[f]); edge = np.where((cnt == 2)[:, None], (mid * 2 + fs) / 4, mid)
    Fv = np.zeros_like(X); k = np.bincount(F.ravel(), minlength=n); np.add.at(Fv, F.ravel(), np.repeat(c, 4, 0)); Rv = np.zeros_like(X); ke = np.bincount(key.ravel(), minlength=n); np.add.at(Rv, key[:, 0], mid); np.add.at(Rv, key[:, 1], mid); k_ = np.maximum(k, 1)[:, None]
    P = (Fv / k_ + 2 * Rv / np.maximum(ke, 1)[:, None] + (k_ - 3) * X) / k_; rim = np.unique(key[cnt == 1]); P[rim] = X[rim]; P[k == 0] = X[k == 0]
    if len(soft): edge[:, soft], P[:, soft] = mid[:, soft], X[:, soft]
    q = inv.reshape(4, -1).T + n + len(F); f_ = np.arange(len(F)) + n; return np.vstack([P, c, edge]), np.vstack([np.stack([F[:, i], q[:, i], f_, q[:, (i + 3) % 4]], 1) for i in range(4)])
class Field(dict):
    def d(f, P):
        """distance to the flesh at points"""
        from scipy.ndimage import map_coordinates
        P = np.atleast_2d(np.asarray(P, float)); q = P if f.get('whole') else np.stack([np.abs(P[:, 0]), P[:, 1], P[:, 2]], 1); g = (q - f['lo']) / f['cell']; c = np.clip(g, 0, np.array(f['n']) - 1); return map_coordinates(f['data'], c[:, ::-1].T, order=1) + np.linalg.norm(g - c, axis=1) * f['cell']
    def grad(f, P, e=.01): P = np.atleast_2d(np.asarray(P, float)); G = np.stack([f.d(P + e * np.eye(3)[i]) - f.d(P - e * np.eye(3)[i]) for i in range(3)], 1); return G / (np.linalg.norm(G, axis=1, keepdims=True) + 1e-9)
    def onto(f, P, off=0., it=8):
        """points moved to where they lie `off` above the flesh"""
        P = np.atleast_2d(np.asarray(P, float)).copy()
        for _ in range(it): P -= f.grad(P) * (f.d(P) - off)[:, None]
        return P
    def hit(f, o, way, off=0.):
        """where a ray from outside meets the surface `off` above the flesh"""
        o = np.asarray(o, float).copy(); way = unit(way)
        for _ in range(60):
            d = f.d(o)[0] - off
            if abs(d) < 4e-4: break
            o = o + way * d * .9
        return o
def grid(V, T, cell, blur=1., pad=.06):
    """distance to any finished surface, both sides of it as they are: gloves, gauntlets"""
    from scipy.spatial import cKDTree
    from scipy.ndimage import gaussian_filter
    V = np.asarray(V, float); N = smooth_normals(V.astype(np.float32), T); a, b, c = (V[T[:, i]] for i in range(3)); P, M = [V, (a + b + c) / 3, (a + b) / 2, (b + c) / 2, (a + c) / 2], [N, N[T].mean(1), N[T[:, :2]].mean(1), N[T[:, 1:]].mean(1), N[T[:, [0, 2]]].mean(1)]; P, M = np.vstack(P), np.vstack(M); used = np.zeros(len(P), bool); used[np.unique(T)] = True; used[len(V):] = True; P, M = P[used], M[used]
    lo = P.min(0) - pad; n = np.ceil((P.max(0) + pad - lo) / cell).astype(int) + 1; G = np.stack(np.meshgrid(*[lo[i] + np.arange(n[i]) * cell for i in range(3)], indexing='ij'), -1).reshape(-1, 3); d, i = cKDTree(P).query(G, workers=2); pl = ((G - P[i]) * M[i]).sum(1); D = np.where(d < cell * 1.5, pl, np.sign(pl) * d).reshape(n)
    if blur: E = gaussian_filter(D, blur); D = E - 1.2 * gaussian_filter(np.maximum(E - D, 0) * (np.abs(D) < 6 * cell), blur * 1.5)
    return Field(n=n, lo=lo, cell=cell, data=D.transpose(2, 1, 0).astype(np.float32), whole=1)
class Body:
    def __init__(s, m, morph, thick={}, trunk=(), cut=0., cut_it=9, warp=None, foot=1., size=None, forward=0.):
        s.m = m; V = shape(morph); P = {k: np.array(q) for k, _, q in m.bn}; J = {k: V[i] for k, i in JN.items()}; W = Z['w'].astype(float); s.base = V[:NS].copy(); T = {}
        # trunk: heights go joint by joint, widths by a table
        hy, sy, ny = J['legU.L'][1], J['armU.L'][1], J['neck'][1]; Hy, Sy, Ny = P['legU.L'][1], P['armU.L'][1], P['neck'][1]; k = size or (Ny - Hy) / (ny - hy); s.k = k; ky = [hy - 4, hy, sy, ny, ny + 3]; Ky = [Hy - 4 * k, Hy, Sy, Ny, Ny + 3 * k]
        tr = np.array(trunk, float) if len(trunk) else np.array([(0, 1, 1), (3, 1, 1)], float); tr = tr[np.argsort(tr[:, 0])]
        from scipy.interpolate import PchipInterpolator as Pi
        fx, fz = (Pi(tr[:, 0], tr[:, i], extrapolate=False) if len(tr) > 2 else (lambda y, i=i: np.interp(y, tr[:, 0], tr[:, i])) for i in (1, 2)); mid = lambda y: np.interp(y, [J['legU.L'][1], J['spineD'][1], ny], [J['legU.L'][2], .2, J['neck'][2]])
        def torso(v): y = np.interp(v[:, 1], ky, Ky); c = np.clip(y, tr[0, 0], tr[-1, 0]); cz = mid(v[:, 1]); return np.stack([v[:, 0] * k * fx(c), y, (v[:, 2] - cz) * k * fz(c) + np.interp(y, [Hy, Ny], [P['legU.L'][2], P['neck'][2] - .02]) + forward], 1)
        s.torso = torso; X = V[:NS]; out = np.zeros((NS, 3)); add = lambda b, Q: out.__iadd__(W[:, BN.index(b)][:, None] * Q)
        t0 = torso(X)
        for b in ('hips', 'spine', 'chest', 'neck', 'head'): add(b, t0)
        for sd in 'LR':
            d = P[f'armU.{sd}'] - torso(J[f'armU.{sd}'][None])[0]; add(f'clav.{sd}', t0 + d); chain = (('armU', 'armL'), ('armL', 'hand'), ('hand', None), ('legU', 'legL'), ('legL', 'foot'), ('foot', None), ('toe', None)); last = None
            for a, b in chain:
                j0 = J[f'{a}.{sd}'] if a != 'toe' else J[f'foot.{sd}']; j1 = P[f'{a}.{sd}'] if a != 'toe' else P[f'foot.{sd}']
                if b: d0, d1 = J[f'{b}.{sd}'] - j0, P[f'{b}.{sd}'] - j1; R = swing(d0, d1); u = unit(d0); al = np.linalg.norm(d1) / np.linalg.norm(d0); th = k * thick.get(a, 1); A = R @ (al * np.outer(u, u) + th * (np.eye(3) - np.outer(u, u))); last = (R, u, th)
                elif a == 'hand': A = last[0] * k * thick.get('hand', 1)
                else: A = np.eye(3) * k * foot
                T[a, sd] = (A, j0, j1); add(f'{a}.{sd}', (X - j0) @ A.T + j1)
        s.F = Z['f'].astype(np.int64); hands = W[:, [BN.index(b) for b in ('hand.L', 'hand.R', 'head', 'toe.L', 'toe.R')]].sum(1)
        if cut: out += (out - relax(out, s.F, cut_it)) * (cut * np.clip(1 - 1.5 * hands, 0, 1))[:, None]   # deeper furrows between the muscles than nature allows
        b = s.base; ax = np.abs(b[:, 0]); g = lambda *q: np.exp(-(((ax - q[0]) / q[3]) ** 2 + ((b[:, 1] - q[1]) / q[4]) ** 2)) * (b[:, 2] > q[2])   # a tailor's dummy: nothing between chest and thighs that armour or cloth would not cover
        soft = np.clip(1.4 * np.maximum(g(1.05, 3.2, .8, .75, .8), np.exp(-((ax / .9) ** 2 + ((b[:, 1] + .2) / .95) ** 2))), 0, 1); out += (relax(out, s.F, 40, .6) - out) * soft[:, None]
        if warp: out = warp(out, s.base, W)
        s.V, s.W, s._f = out, W, {}
    def joint(s, b): return s.torso(shape({})[None, JN[b]])[0]
    def dense(s, sub=1):
        X = np.hstack([s.V, s.W, s.base]); F = s.F
        for _ in range(sub): X, F = catmull(X, F, range(3, X.shape[1]))
        return X[:, :3], F, X[:, 3:3 + len(BN)], X[:, -3:]
    def skin(s, name='skin', keep=None, sub=1, col='#b0846a', mat='skin', paint=None, relief=None, cull=.012, extra=None, em=None):
        """the flesh as a finished surface. keep(points) -> which of them stay; relief(v) -> how far each point is pushed outwards (scales, scars), v has pos, nrm, base (the plain human) and w(bone)"""
        V, F, W, base = s.dense(sub); T = np.vstack([F[:, [0, 1, 2]], F[:, [0, 2, 3]]]); hand = W[:, [BN.index(b) for b in ('hand.L', 'hand.R')]].sum(1); ok = hand < .6
        if keep is not None: ok &= keep(V)
        T = T[ok[T].all(1)]; N = smooth_normals(V.astype(np.float32), T)
        if relief is not None: q = type('R', (), dict(pos=V, nrm=N, base=base, w=lambda b: W[:, BN.index(b)])); V = V + N * relief(q)[:, None]
        used = np.zeros(len(V), bool); used[T.ravel()] = True; mp = np.cumsum(used) - 1; V, W, base, T = V[used], W[used], base[used], mp[T[:, [0, 1, 2]]]; B = s.m.bi; up = {'toe.L': 'foot.L', 'toe.R': 'foot.R', 'head': 'neck', 'hand.L': 'armL.L', 'hand.R': 'armL.R'}
        ix = np.array([B[b] if b in B and not b.startswith('head') else B[up[b]] for b in BN]); Q = np.zeros((len(V), max(ix) + 1))
        for j, i in enumerate(ix): Q[:, i] += W[:, j]
        o = np.argsort(-Q, 1)[:, :2]; a, b = Q[np.arange(len(V)), o[:, 0]], Q[np.arange(len(V)), o[:, 1]]; w = b / (a + b + 1e-9)
        ex = dict(bx=base[:, 0], by=base[:, 1], bz=base[:, 2], **{'w_' + n.replace('.', ''): W[:, i] for i, n in enumerate(BN)}); ex.update({k: np.asarray(f(V)) for k, f in (extra or {}).items()}); return s.m.mesh(name, V, T, col, mat, (o[:, 0], np.where(w > .02, o[:, 1], o[:, 0]), w), paint, em, cull, ex)
    def field(s, blur=1.2, cell=.0125, box=((-.04, .0, -.5), (1.02, 2.1, .5)), only=None):
        """distance to the flesh on a grid, for one half (the other is its mirror image): what armour is cut from. blur smooths the muscles away, in cells. only = names of our bones whose flesh counts"""
        key = (blur, cell, only)
        if key in s._f: return s._f[key]
        from scipy.spatial import cKDTree
        from scipy.ndimage import gaussian_filter
        V, F, W, _ = s.dense(1); T = np.vstack([F[:, [0, 1, 2]], F[:, [0, 2, 3]]]); N = smooth_normals(V.astype(np.float32), T); ok = (V[:, 0] > -.12) & (W[:, [BN.index(b) for b in ('hand.L', 'hand.R')]].sum(1) < .5)
        if only: ok &= W[:, [BN.index(b) for b in only]].sum(1) > .5
        lo = np.maximum(np.array(box[0]), [box[0][0], V[ok, 1].min() - .12, V[ok, 2].min() - .12]); hi = np.minimum(np.array(box[1]), V[ok].max(0) + .12); n = np.ceil((hi - lo) / cell).astype(int) + 1; G = np.stack(np.meshgrid(*[lo[i] + np.arange(n[i]) * cell for i in range(3)], indexing='ij'), -1).reshape(-1, 3)
        t = cKDTree(V[ok]); d, i = t.query(G, workers=2); q = G - V[ok][i]; pl = (q * N[ok][i]).sum(1); D = np.where(d < cell * 1.6, pl, np.sign(pl) * d).reshape(n); E = gaussian_filter(D, blur) if blur else D; D = E - 1.25 * gaussian_filter(np.maximum(E - D, 0) * (np.abs(D) < .05), blur * 1.5) if blur else D  # smoothing makes thin limbs thinner: armour must still lie outside them
        s._f[key] = r = Field(n=n, lo=lo, cell=cell, data=D.transpose(2, 1, 0).astype(np.float32)); return r
