"""Sylri Nightwhisper - exiled moonlit ranger: owl mantle, star-map cloak, a crescent moon for a bow.
The first half of this file is the 'loft kit': hand-built surfaces (cloth, hair, feathers, strings, trims) with exact skin
weights that sit next to the sculpted parts of a Model. vyrel.py and korrigan.py import it from here."""
from sculpt import *
import sculpt as _K

# =============================================================================================== loft kit
GHOST = 200  # material id of shadow-only stand-ins: they darken what they cover and are never drawn
def vec(*a): return np.array(a, float)
def mixf(a, b, t): return a + (b - a) * t
def unit(v): return v / (np.linalg.norm(v, axis=-1, keepdims=True) + 1e-12)
def mix(a, b, t): t = np.asarray(t, float); t = t[:, None] if t.ndim == 1 else t; return np.asarray(a) * (1 - t) + np.asarray(b) * t
def step(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)

def _cr(k, t, loop=False):
    """Catmull-Rom weights of k control points at t (0..1) -> (n, k)"""
    t = np.asarray(t, float).ravel(); r = np.arange(len(t))
    if loop: t = (t % 1) * k; f = np.floor(t); i = f.astype(int); u = t - f
    else: t = np.clip(t, 0, 1) * (k - 1); i = np.minimum(t.astype(int), k - 2); u = t - i
    w = .5 * np.stack([-u ** 3 + 2 * u * u - u, 3 * u ** 3 - 5 * u * u + 2, -3 * u ** 3 + 4 * u * u + u, u ** 3 - u * u], 1)
    if loop:
        B = np.zeros((len(t), k)); [np.add.at(B, (r, (i + j - 1) % k), w[:, j]) for j in range(4)]; return B
    B = np.zeros((len(t), k + 2)); [np.add.at(B, (r, i + j), w[:, j]) for j in range(4)]
    A = B[:, 1:-1].copy(); A[:, 0] += 2 * B[:, 0]; A[:, 1] -= B[:, 0]; A[:, -1] += 2 * B[:, -1]; A[:, -2] -= B[:, -1]; return A
def curve(P, t, loop=False): P = np.asarray(P, float); return _cr(len(P), t, loop) @ P
def prof(p, q):
    """a profile along 0..1: number, list of values, list of (t, value) or function"""
    if callable(p): return np.asarray(p(q), float) * np.ones_like(q)
    if np.isscalar(p): return np.full(len(q), float(p))
    a = np.asarray(p, float); return np.maximum(curve(a[:, None], q)[:, 0], 0) if a.ndim == 1 else np.interp(q, a[:, 0], a[:, 1])
def grad(q, *stops):
    """colour gradient: grad(t, (0,'#..'), (1,'#..')) -> linear rgb per value"""
    s = np.array([a for a, _ in stops]); c = np.array([lin(b) for _, b in stops]); return np.stack([np.interp(q, s, c[:, i]) for i in range(3)], -1)

class Net:
    """smooth surface through control points C[row][col]; S(u, v): u across, v down, both 0..1. warp(P,u,v) adds folds, hems..."""
    def __init__(s, C, loop=False, warp=None): s.C, s.loop, s.warp = np.asarray(C, float), loop, warp
    def __call__(s, u, v):
        u, v = np.broadcast_arrays(np.asarray(u, float), np.asarray(v, float)); a, b = u.ravel(), v.ravel()
        P = np.einsum('ni,nj,ijd->nd', _cr(s.C.shape[0], b), _cr(s.C.shape[1], a, s.loop), s.C, optimize=True)
        if s.warp is not None: P = s.warp(P, a, b)
        return P.reshape(*u.shape, 3)
    def nrm(s, u, v, e=4e-3):
        u, v = np.broadcast_arrays(np.asarray(u, float), np.asarray(v, float)); return unit(np.cross(s(u + e, v) - s(u - e, v), s(u, v + e) - s(u, v - e)))

def wrap(pts, front, arc=(0, 180), ez=1, cols=None, top=None, bot=None, loop=None):
    """Net wrapped round an axis: pts = [(x, y, z, r)...] top to bottom, front = direction of angle 0, arc = (centre, half width) in degrees.
    top/bot(s): metres to slide the edge along the axis at s = -1..1 across the arc"""
    P = np.asarray(pts, float); T = unit(np.gradient(P[:, :3], axis=0)); loop = arc[1] >= 180 if loop is None else loop; k = cols or (12 if loop else 9); s_ = np.linspace(-1, 1, k, endpoint=not loop); C = []; L = np.linalg.norm(P[-1, :3] - P[0, :3])
    for i, (p, t) in enumerate(zip(P, T)):
        f = unit(np.asarray(front, float) - t * (np.asarray(front, float) @ t)); sd = np.cross(t, f); row = []; v = i / (len(P) - 1)
        for q in s_: a = np.radians(arc[0] + q * arc[1]); sh = (top(q) * (1 - v) if top else 0) + (bot(q) * v if bot else 0); row.append(p[:3] + p[3] * (f * np.cos(a) * ez + sd * np.sin(a)) + t * sh)
        C.append(row)
    return Net(C, loop=loop)

SEC = dict(lens=[(-1, 0), (-.55, .75), (0, 1), (.55, .75), (1, 0), (.55, -.75), (0, -1), (-.55, -.75)], lock=[(-1, 0), (-.4, .85), (.4, .85), (1, 0), (.4, -.6), (-.4, -.6)],
           dia=[(-1, 0), (0, 1), (1, 0), (0, -1)], box=[(-1, -1), (-1, 1), (1, 1), (1, -1)], strap=[(-1, -1), (-1, .6), (-.8, 1), (.8, 1), (1, .6), (1, -1)], vane=[(-1, 0), (-.12, .7), (0, 1.5), (.12, .7), (1, 0), (0, -.7)])

class LoftModel(Model):
    def __init__(s, *a, **k): super().__init__(*a, **k); s.sheets = []
    # ---- weights
    def chain(s, bones, at, soft=1.0):
        """weights along a bone chain: bone i starts at at[i] (0..1 along the surface). returns W(t)"""
        at = list(at) + [1.0 + max(0, 1 - at[-1]) * .2]; c = np.array([(at[i] + at[i + 1]) / 2 for i in range(len(bones))]); n = len(bones)
        def W(t):
            t = np.asarray(t, float); i = np.clip(np.searchsorted(c, t) - 1, 0, max(n - 2, 0)); j = np.minimum(i + 1, n - 1)
            f = np.clip((t - c[i]) / np.maximum(c[j] - c[i], 1e-6), 0, 1); f = np.clip((f - .5) / soft + .5, 0, 1); return [bones[k] for k in i], [bones[k] for k in j], f
        return W
    def _w(s, W, *q):
        n = len(q[0])
        if isinstance(W, str): return np.full(n, W), np.full(n, W), np.zeros(n)
        a, b, w = W(*q); a, b = np.asarray(a), np.asarray(b)
        return (np.full(n, str(a)) if a.ndim == 0 else a), (np.full(n, str(b)) if b.ndim == 0 else b), np.broadcast_to(np.asarray(w, float), (n,)).copy()
    # ---- core
    def add(s, name, V, T, W, mat='cloth', col='#888888', em=0., u=None, t=None, side=None, ref=None, crease=0, mirror=False, paint=None, cur=None, ao=1., wear=1.7):
        V, T = np.asarray(V, float), np.asarray(T, int); n = len(V); u = np.zeros(n) if u is None else u; t = np.zeros(n) if t is None else t; side = np.ones(n) if side is None else side
        a, b, c = V[T[:, 0]], V[T[:, 1]], V[T[:, 2]]; fn = np.cross(b - a, c - a)
        good = np.linalg.norm(fn, axis=1) > 1e-12; T, fn = T[good], fn[good]; a, b, c = a[good], b[good], c[good]
        flip = (np.einsum('ij,ij', a, np.cross(b, c)) < 0) if ref is None else (np.einsum('ij,ij', fn, np.asarray(ref)[T[:, 0]]) < 0)
        if flip: T, fn = T[:, ::-1], -fn
        b0, b1, w1 = s._w(W, t) if isinstance(W, str) or not isinstance(W, tuple) else W
        def norms(T, n):
            N = np.zeros((n, 3)); [np.add.at(N, T[:, k], fn) for k in range(3)]; return unit(N)
        N = norms(T, n); e = np.vstack([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]]); d = V[e[:, 1]] - V[e[:, 0]]; l = np.linalg.norm(d, axis=1) + 1e-9
        k = np.bincount(e[:, 0], -np.einsum('ij,ij->i', N[e[:, 0]], d) / l, n) + np.bincount(e[:, 1], np.einsum('ij,ij->i', N[e[:, 1]], d) / l, n)
        cv = np.clip(k / np.maximum(np.bincount(e.ravel(), minlength=n), 1) * wear, -1, 1) if cur is None else np.broadcast_to(np.asarray(cur, float), (n,)).copy()
        C = np.broadcast_to(lin(col), (n, 3)).copy() if isinstance(col, str) else np.array(np.broadcast_to(col, (n, 3)), float)
        q = type('V', (), dict(pos=V, x=V[:, 0], y=V[:, 1], z=V[:, 2], nrm=N, col=C, cur=cv, u=u, t=t, side=side, em=np.full(n, float(em)) if np.isscalar(em) else np.array(em, float), ao=np.full(n, float(ao)) if np.isscalar(ao) else np.array(ao, float), mat=np.full(n, MAT_ID[mat], int)))
        if paint: paint(q)
        idx = np.arange(n)
        if crease:  # split vertices where faces meet at a sharp angle, so edges stay crisp
            nt = len(T); F = unit(fn); co = np.arange(3 * nt).reshape(nt, 3); E = np.vstack([np.column_stack([T[:, k], T[:, (k + 1) % 3], co[:, k], co[:, (k + 1) % 3], np.arange(nt)]) for k in range(3)])
            key = np.sort(E[:, :2], 1); o = np.lexsort((key[:, 1], key[:, 0])); K, E = key[o], E[o]; p = np.where((K[1:] == K[:-1]).all(1))[0]; A, B = E[p], E[p + 1]
            ok = np.einsum('ij,ij->i', F[A[:, 4]], F[B[:, 4]]) > np.cos(np.radians(crease)); A, B = A[ok], B[ok]; same = A[:, 0] == B[:, 0]
            pa = np.concatenate([A[:, 2], A[:, 3]]); pb = np.concatenate([np.where(same, B[:, 2], B[:, 3]), np.where(same, B[:, 3], B[:, 2])]); lab = np.arange(3 * nt)
            for _ in range(24):
                m = np.minimum(lab[pa], lab[pb]); old = lab.copy(); np.minimum.at(lab, pa, m); np.minimum.at(lab, pb, m)
                if (old == lab).all(): break
            uq, inv = np.unique(lab, return_inverse=True); idx = T.ravel()[uq]; T = inv.reshape(-1, 3); N = norms(T, len(uq))
        bi = lambda B, r: np.array([s.bi[x[:-1] + ('.R' if r else '.L') if x.endswith('*') else x] for x in B]); g = lambda B, r: (lambda x, i: bi(x, r)[i])(*np.unique(B, return_inverse=True))
        for r in ((False, True) if mirror else (False,)):
            sg = np.array([-1, 1, 1]) if r else 1; s.sheets.append(dict(name=name + ('.R' if r else ''), P=V[idx] * sg, T=T[:, ::-1] if r else T, N=N * sg, C=q.col[idx], em=q.em[idx], cur=q.cur[idx], ao=q.ao[idx], mat=q.mat[idx], b0=g(b0, r)[idx], b1=g(b1, r)[idx], w=w1[idx]))
    # ---- surfaces
    def cloth(s, name, S, nu, nv, W, thick=.012, u=(0, 1), v=(0, 1), loop=False, off=0., flip=False, lining=None, walls=True, both=True, **o):
        """sheet on a Net: both faces plus the hem. W: bone name, or f(u, v) -> (bone, bone, weight of the second). paint(v) sees v.u v.t v.side"""
        mu = nu if loop else nu + 1; U, Q = np.meshgrid(np.linspace(*u, nu + 1)[:mu], np.linspace(*v, nv + 1)); U, Q = U.ravel(), Q.ravel(); P = S(U, Q); N = S.nrm(U, Q) * (-1 if flip else 1); n = len(U)
        th = np.broadcast_to(thick(U, Q) if callable(thick) else thick, (n,))[:, None]; A, B = P + N * (off + th / 2), P + N * (off - th / 2)
        i, j = np.meshgrid(np.arange(nv), np.arange(nu), indexing='ij'); i, j = i.ravel(), j.ravel(); at = lambda r, c: r * mu + c % mu
        a, b, c, d = at(i, j), at(i, j + 1), at(i + 1, j + 1), at(i + 1, j); q = np.vstack([np.column_stack([a, b, c]), np.column_stack([a, c, d])])
        if np.einsum('ij,ij', np.cross(P[q[:, 1]] - P[q[:, 0]], P[q[:, 2]] - P[q[:, 0]]), N[q[:, 0]]) < 0: q = q[:, ::-1]
        T = [q] + ([q[:, ::-1] + n] if both else []); walls = 'tblr' if walls is True else walls or ''; I, J = np.arange(nv), np.arange(nu)
        rims = dict(t=lambda: (at(0, J), at(0, J + 1), at(1, J)), b=lambda: (at(nv, J), at(nv, J + 1), at(nv - 1, J)), l=lambda: (at(I, 0), at(I + 1, 0), at(I, 1)), r=lambda: (at(I, nu), at(I + 1, nu), at(I, nu - 1)))
        for e in walls if both else '':
            if loop and e in 'lr': continue
            x, y, z = rims[e](); f = np.cross(P[y] - P[x], B[x] - A[x]); w = np.vstack([np.column_stack([x, y, y + n]), np.column_stack([x, y + n, x + n])]); T.append(w[:, ::-1] if np.einsum('ij,ij', f, P[x] - P[z]) < 0 else w)
        k = 2 if both else 1; V = np.vstack([A, B][:k]); UU, QQ, sd = np.tile(U, k), np.tile(Q, k), np.repeat([1., -1.], n)[:n * k]
        C = lin(o.pop('col', '#888888')); C = np.where(sd[:, None] > 0, C, lin(lining) if lining else C); ref = np.vstack([N, -N][:k]); w = s._w(W, UU, QQ)
        s.add(name, V, np.vstack(T), w, col=C, u=UU, t=QQ, side=sd, ref=ref, **o)
    def sweep(s, name, pts, w, th=None, n=None, side=(0, 0, 1), sec=8, W='chest', twist=0, dense=False, loop=False, merge=None, **o):
        """tube / ribbon / lock / blade along a curve. w, th: half width along `side` and half thickness (profiles). sec: name, point count or outline. grad via col=f(t)"""
        P0 = np.asarray(pts, float); n = n or (len(P0) - 1 if dense else 4 * (len(P0) - 1)); q = np.linspace(0, 1, n + 1)[:n if loop else n + 1]; P = P0 if dense else curve(P0, q, loop); m = len(P)
        Tn = unit(np.roll(P, -1, 0) - np.roll(P, 1, 0)) if loop else unit(np.gradient(P, axis=0)); a = prof(w, q); b = a if th is None else prof(th, q)
        sd = np.asarray(side(q) if callable(side) else side, float); sd = np.tile(sd, (m, 1)) if sd.ndim == 1 else sd if len(sd) == m else curve(sd, q, loop)
        S = unit(sd - Tn * np.einsum('ij,ij->i', sd, Tn)[:, None]); N = np.cross(Tn, S)
        if twist: g = np.radians(prof(twist, q))[:, None]; S, N = S * np.cos(g) + N * np.sin(g), N * np.cos(g) - S * np.sin(g)
        X = np.array([(np.cos(x), np.sin(x)) for x in np.linspace(0, 2 * np.pi, sec, endpoint=False)]) if isinstance(sec, int) else np.asarray(SEC[sec] if isinstance(sec, str) else sec, float); k = len(X)
        V = (P[:, None] + S[:, None] * a[:, None, None] * X[None, :, :1] + N[:, None] * b[:, None, None] * X[None, :, 1:]).reshape(-1, 3); tt = np.repeat(q, k); uu = np.tile(X[:, 0], m); sd2 = np.tile(X[:, 1], m); T = []
        for r in range(m if loop else m - 1): j = np.arange(k); r2 = (r + 1) % m; x, y, z, y2 = r * k + j, r * k + (j + 1) % k, r2 * k + (j + 1) % k, r2 * k + j; T += [np.column_stack([x, y, z]), np.column_stack([x, z, y2])]
        if not loop:
            for r, sg in ((0, 1), (m - 1, -1)):
                j = np.arange(k); c = len(V); V = np.vstack([V, P[r]]); tt = np.append(tt, q[r]); uu = np.append(uu, 0); sd2 = np.append(sd2, 0); f = np.column_stack([np.full(k, c), r * k + (j + 1) % k, r * k + j]); T.append(f if sg > 0 else f[:, ::-1])
        col = o.pop('col', '#888888'); col = col(tt) if callable(col) else grad(tt, *col) if isinstance(col, (list, tuple)) else col; T = np.vstack(T)
        if merge is not None: merge.append((V, T, tt, uu, col, W)); return
        s.add(name, V, T, W, col=col, u=uu, t=tt, side=sd2, **o)
    def bundle(s, name, parts, **o):
        """many sweeps in one go: parts collected with merge=list"""
        V, T, t, u, C, w0, w1, ww, k = [], [], [], [], [], [], [], [], 0
        for P, F, q, uu, col, W in parts:
            vol = np.einsum('ij,ij', P[F[:, 0]] - P[0], np.cross(P[F[:, 1]] - P[0], P[F[:, 2]] - P[0])); F = F[:, ::-1] if vol < 0 else F
            V.append(P); T.append(F + k); t.append(q); u.append(uu); C.append(np.broadcast_to(lin(col), (len(P), 3)) if isinstance(col, str) else col); a, b, c = s._w(W, q); w0.append(a); w1.append(b); ww.append(c); k += len(P)
        V, T = np.vstack(V), np.vstack(T); a, b, c = V[T[:, 0]], V[T[:, 1]], V[T[:, 2]]; s.add(name, V, T, (np.concatenate(w0), np.concatenate(w1), np.concatenate(ww)), col=np.vstack(C), u=np.concatenate(u), t=np.concatenate(t), ref=np.zeros((len(V), 3)), **o)
    def stamp(s, name, S, items, W, off=.004, face=1, mat='glow', col='#ffffff', **o):
        """flat emblems lying on a Net: items = (u, v, size, turn, shape) with shape 'star' | ('moon', phase -1..1) | outline points"""
        V, T, Us, Vs, k = [], [], [], [], 0
        for u0, v0, sz, turn, sh in items:
            if sh == 'star': a = np.arange(8) * np.pi / 4; r = np.where(np.arange(8) % 2, .26, 1); p = np.vstack([[0, 0], np.column_stack([np.sin(a) * r * .8, np.cos(a) * r])]); f = np.array([(0, i + 1, (i + 1) % 8 + 1) for i in range(8)])
            elif sh[0] == 'moon': g, h_ = (17, 4) if sz > .05 else (9, 2); a = np.linspace(-np.pi / 2, np.pi / 2, g); p = np.vstack([np.column_stack([np.cos(a) * mixf(1, sh[1], j / (h_ - 1)), np.sin(a)]) for j in range(h_)]); f = np.array([(x + j * g for x in y) for j in range(0) for y in ()] or [[x + j * g for x in y] for j in range(h_ - 1) for i in range(g - 1) for y in ((i, i + 1, i + g + 1), (i, i + g + 1, i + g))])
            else: p = np.vstack([np.mean(sh, 0), sh]); m = len(sh); f = np.array([(0, i + 1, (i + 1) % m + 1) for i in range(m)])
            c, sn = np.cos(np.radians(turn)), np.sin(np.radians(turn)); p = np.column_stack([p[:, 0] * c - p[:, 1] * sn, p[:, 0] * sn + p[:, 1] * c]) * sz; e = .01
            du = np.linalg.norm(S(u0 + e, v0) - S(u0 - e, v0)) / (2 * e); dv = np.linalg.norm(S(u0, v0 + e) - S(u0, v0 - e)) / (2 * e); U, Q = u0 + p[:, 0] / du, v0 - p[:, 1] / dv
            Us.append(U); Vs.append(Q); T.append(f + k); k += len(p)
        U, Q = np.concatenate(Us), np.concatenate(Vs); N = S.nrm(U, Q) * face; P = S(U, Q) + N * off; T = np.vstack(T); f = np.einsum('ij,ij->i', np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]]), N[T[:, 0]]) < 0; T[f] = T[f][:, ::-1]
        s.add(name, P, T, s._w(W, U, Q), mat=mat, col=col, u=U, t=Q, ref=N, cur=0, **o)
    def eye(s, name, at, r, rot, rings, W, gaze=(0, 0), seg=18, glint=None, sclera=('#8f7fb8', .3), **o):
        """one crisp eyeball: rings = [(rx, ry, colour, glow)...] from the pupil outwards around the gaze point, on an ellipsoid front (radii r)"""
        a = np.linspace(0, 2 * np.pi, seg, endpoint=False); R = rotm(rot); V, C, E, prev = [vec(*gaze, 0)[None]], [lin(rings[0][2])[None]], [np.full(1, rings[0][3])], None
        for i, (x, y, c, g) in enumerate(rings):
            if i: V.append(np.column_stack([gaze[0] + np.cos(a) * rings[i - 1][0] * 1.03, gaze[1] + np.sin(a) * rings[i - 1][1] * 1.03, a * 0])); C.append(np.tile(lin(c), (seg, 1))); E.append(np.full(seg, g))
            V.append(np.column_stack([gaze[0] + np.cos(a) * x, gaze[1] + np.sin(a) * y, a * 0])); C.append(np.tile(lin(c), (seg, 1))); E.append(np.full(seg, g))
        x, y, _, _ = rings[-1]
        for k in (.02, .45, .97): V.append(np.column_stack([np.cos(a) * mixf(x * 1.03, r[0], k) + gaze[0] * (1 - k), np.sin(a) * mixf(y * 1.03, r[1], k) + gaze[1] * (1 - k), a * 0])); C.append(np.tile(lin(sclera[0]) * (1 - .45 * k), (seg, 1))); E.append(np.full(seg, sclera[1] * (1 - k)))
        V, C, E = np.vstack(V), np.vstack(C), np.concatenate(E); V[:, 2] = r[2] * np.sqrt(np.clip(1 - (V[:, 0] / r[0]) ** 2 - (V[:, 1] / r[1]) ** 2, 0, 1)); m = (len(V) - 1) // seg; j = np.arange(seg); j2 = (j + 1) % seg
        F_ = [np.column_stack([np.zeros(seg, int), 1 + j, 1 + j2])] + [np.vstack([np.column_stack([1 + i * seg + j, 1 + (i + 1) * seg + j, 1 + (i + 1) * seg + j2]), np.column_stack([1 + i * seg + j, 1 + (i + 1) * seg + j2, 1 + i * seg + j2])]) for i in range(m - 1)]
        P = V @ R.T + np.asarray(at, float); N = (V / np.asarray(r, float) ** 2) @ R.T; s.add(name, P, np.vstack(F_), W, mat='eye', col=C, em=E, ref=N, cur=0, **o)
        if glint: g = np.array([(np.cos(q), np.sin(q)) for q in np.linspace(0, 2 * np.pi, 7)[:-1]]) * glint[2] + vec(*glint[:2]); g = np.vstack([glint[:2], g]); z = r[2] * np.sqrt(np.clip(1 - (g[:, 0] / r[0]) ** 2 - (g[:, 1] / r[1]) ** 2, 0, 1)) + .0008; s.add(name + 'Glint', np.column_stack([g, z]) @ R.T + np.asarray(at, float), [(0, i + 1, (i + 1) % 6 + 1) for i in range(6)], W, mat='eye', col='#ffffff', em=1.6, ref=np.tile(R @ vec(0, 0, 1), (7, 1)), cur=0)
    def disc(s, name, at, nrm, r, th=.008, seg=14, W='hips', bevel=.8, **o):
        """coin / stud: a short bevelled cylinder facing nrm"""
        n_ = unit(np.asarray(nrm, float)); c = np.asarray(at, float); s.sweep(name, [c - n_ * th, c + n_ * th * .4, c + n_ * th], [r, r, r * bevel], dense=True, side=(0, 1, .01) if abs(n_[1]) < .9 else (1, 0, 0), sec=seg, W=W, crease=32, **o)
    def ghost(s, name, **d): p = s.part('~' + name, h=.012, paint=lambda v: v.mat.fill(GHOST), **d); return p
    # ---- build: sculpt first, then append the sheets to the .raw file
    def _occ(s, P, N, rad=.4, nd=14):
        """occlusion of the sheets by the sculpted parts (same recipe as the kernel's)"""
        pool = np.asarray(s.pool or [0], np.float32); fp = ctypes.POINTER(F); pp = pool.ctypes.data_as(fp); n = len(P); lo, hi = map(np.asarray, s.bounds); g = .09; parts = []
        def dist(A, m, X): X = np.ascontiguousarray(X, np.float32); d = np.empty(len(X), np.float32); _K._lib.evalMany(A, m, pp, X.ctypes.data_as(fp), len(X), d.ctypes.data_as(fp)); return d
        G = np.stack(np.meshgrid(*[np.arange(lo[i], hi[i] + g, g) for i in range(3)], indexing='ij'), -1).reshape(-1, 3)
        for p in s.parts:
            if p.noAO or p.name[0] == '~': continue
            A = (Node * len(p.nodes))(*p.nodes); q = G[dist(A, len(p.nodes), G) < g * 1.8]
            if len(q): parts.append((A, len(p.nodes), q.min(0) - g, q.max(0) + g))
        up = np.where(np.abs(N[:, 1:2]) < .9, [[0., 1, 0]], [[1., 0, 0]]); t1 = unit(np.cross(up, N)); t2 = np.cross(N, t1); occ, tot = np.zeros(n), np.zeros(n)
        for k in range(nd):
            u = (k + .5) / nd; ph = k * 2.399963; r = np.sqrt(u); D = t1 * r * np.cos(ph) + t2 * r * np.sin(ph) + N * np.sqrt(1 - u); vis = np.ones(n); t = .03
            while t < rad:
                X = P + N * .008 + D * t; best = np.full(n, t / 2.6)
                for A, m, a, b in parts:
                    near = np.where((((np.maximum(np.maximum(a - X, X - b), 0)) ** 2).sum(1) < best ** 2) & (vis > .02))[0]
                    if len(near): best[near] = np.minimum(best[near], dist(A, m, X[near]))
                vis = np.minimum(vis, np.clip(best / t * 2.6, 0, 1)); t *= 1.9
            wt = .45 + .55 * np.clip(D[:, 1] * .5 + .5, 0, 1); occ += vis * wt; tot += wt
        return occ / tot
    def build(s, out, verbose=True, **k):
        t0 = time.time()
        for p in s.parts:
            if p.name[0] == '~': p.h = .09
        fn = super().build(out, verbose=verbose, **k); raw = open(fn, 'rb').read(); jl = int.from_bytes(raw[:4], 'little'); hd = json.loads(raw[4:4 + jl]); o = 4 + jl
        dt = np.dtype([('p', '<u2', 3), ('mat', 'u1'), ('w1', 'u1'), ('n', 'i1', 3), ('ao', 'u1'), ('c', 'u1', 3), ('cu', 'u1'), ('b0', 'u1'), ('b1', 'u1'), ('em', 'u1'), ('x', 'u1')])
        R = np.frombuffer(raw, dt, hd['nv'], o).copy(); Tr = np.frombuffer(raw, '<u4', hd['nt'] * 3, o + hd['nv'] * dt.itemsize).reshape(-1, 3).astype(np.int64); P = np.array(hd['min']) + R['p'] / 65535. * hd['ext']
        Tr = Tr[(R['mat'][Tr] != GHOST).all(1)]; use = np.zeros(len(R), bool); use[Tr.ravel()] = True; mp = np.cumsum(use) - 1; R, P, Tr = R[use], P[use], mp[Tr]; Ps, Rs, Ts, base = [P], [R], [Tr], len(R); rep = {'sculpt': len(R)}
        if s.sheets:
            occ = s._occ(np.vstack([q['P'] for q in s.sheets]), np.vstack([q['N'] for q in s.sheets])); i = 0
            for q in s.sheets:
                m = len(q['P']); r = np.zeros(m, dt); sw = q['w'] > .5; r['b0'] = np.where(sw, q['b1'], q['b0']); r['b1'] = np.where(sw, q['b0'], q['b1']); r['w1'] = np.clip(np.round(np.where(sw, 1 - q['w'], q['w']) * 255), 0, 127); r['mat'] = q['mat']
                r['n'] = np.round(q['N'] * 127); r['ao'] = np.clip(occ[i:i + m] * q['ao'] * 255, 0, 255); r['c'] = np.round(np.sqrt(np.clip(q['C'], 0, 1)) * 255); r['cu'] = np.clip(np.round(q['cur'] * 127 + 128), 0, 255); r['em'] = np.clip(q['em'] * 64, 0, 255)
                Ps.append(q['P']); Rs.append(r); Ts.append(q['T'] + base); base += m; i += m; k_ = q['name'].split('.')[0]; rep[k_] = rep.get(k_, 0) + m
        P, R, Tr = np.vstack(Ps), np.concatenate(Rs), np.vstack(Ts); a, b = P.min(0), P.max(0); ext = float((b - a).max()); R['p'] = np.clip(np.round((P - a) / ext * 65535), 0, 65535)
        hd.update(nv=len(R), nt=len(Tr), min=[float(x) for x in a], max=[float(x) for x in b], ext=ext); j = json.dumps(hd).encode(); j += b' ' * (-len(j) % 4)
        with open(fn, 'wb') as fh: fh.write(len(j).to_bytes(4, 'little')); fh.write(j); fh.write(R.tobytes()); fh.write(Tr.astype('<u4').tobytes())
        if verbose: print(f"{s.name}: {len(R)} verts {len(Tr)} tris {len(s.bn)} bones in {time.time() - t0:.1f}s | " + ' '.join(f'{n}:{c}' for n, c in rep.items()))
        return fn

def hand_parts(m, name, H, sg, curl, h=.013, skin='#b58a70', glove='#33283a', bone='hand.L', fbone=None, sc=1.0, thumb=None, tips=None, nails=None):
    """a chunky stylised hand. H: wrist, curl: finger path [(along, toward palm)...] in hand space. returns the hand frame (d along, n palm, r toward the thumb)"""
    d, n, r = H['d'], H['n'], H['r']; L = lambda a, b, c: H['at'] + (d * a + n * b + r * c) * sc; R = np.column_stack([d, r, n]); fb = fbone or bone
    p = m.part(name + 'Palm', h=h, mat='leather', col=glove, bone=bone, k=.018 * sc)
    p.ellipsoid(L(.05, .002, 0), vec(.05, .042, .02) * sc, R=R); p.ellipsoid(L(.03, .012, .024), vec(.034, .022, .02) * sc, R=R); p.capsule(L(-.03, 0, 0), L(.02, 0, 0), .031 * sc, .032 * sc)
    f = m.part(name + 'Fingers', h=h * .95, mat='skin', col=skin, bone=fb, k=.004)
    for i in range(4):
        c = .031 - i * .0205; q = (1, 1.05, 1, .86)[i]; pts = [(*L(.045 + (a - .045) * q, b, c * (1 - .1 * j)), (.0125, .0122, .0112, .0098, .0085)[j] * sc * (.92 if i == 3 else 1)) for j, (a, b) in enumerate(curl)]; f.tube(pts, n=9)
        if nails: k = m.part(f'{name}Nail{i}', h=.006, mat='horn', col=nails[0], bone=fb); e, g = np.array(pts[-1][:3]), np.array(pts[-2][:3]); u = unit(e - g); k.tube([(*(e - u * .004), .0075 * sc), (*(e + u * nails[1] * .6), .005 * sc), (*(e + u * nails[1] + n * -.006), .001)], n=5)
    t = thumb or [(.028, .012, .036), (.058, .034, .045), (.088, .05, .034), (.104, .052, .016)]; f.tube([(*L(*a), (.015, .0138, .0122, .0098)[j] * sc) for j, a in enumerate(t)], n=9, bone=bone)
    return L

def make():
    SK, SK2, IND, IND2, LIN, LEA, LEA2, SIL, HAIR, GLOW = '#a98474', '#6d4350', '#2f2150', '#56408a', '#110d2b', '#32263a', '#5b4366', '#8b9bd6', '#a9b0cc', '#a878ff'
    wr, el = vec(.555, 1.005, .04), vec(.39, 1.225, -.02); d = unit(wr - el); r = unit(vec(0, 0, 1) - d * d[2]); n = np.cross(d, r); MX = vec(-1, 1, 1)
    HL, HR = dict(at=wr, d=d, n=n, r=r), dict(at=wr * MX, d=d * MX, n=n * MX, r=r * MX)
    grip = wr + d * .082 + n * .028; fw = unit(d - n * .2); bx = np.cross(r, fw); BR = np.column_stack([bx, r, fw]); A = lambda x, y, z: tuple(grip + BR @ vec(x, y, z))  # bow space: Y up the limb, Z toward the target
    pin = HR['at'] + HR['d'] * .112 + HR['n'] * .046 + HR['r'] * .008; NK = (0, .058, -.318); TT, TB = (0, 1.13, -.335), (0, -.95, -.3)
    B = {
        'root': (None, (0, 0, 0)), 'hips': ('root', (0, 1.0, 0)), 'spine': ('hips', (0, 1.12, 0)), 'chest': ('spine', (0, 1.32, -.01)), 'neck': ('chest', (0, 1.53, -.005)), 'head': ('neck', (0, 1.64, .0)), 'jaw': ('head', (0, 1.69, .03)),
        'clav*': ('chest', (.06, 1.47, 0)), 'armU*': ('clav*', (.185, 1.45, -.01)), 'armL*': ('armU*', tuple(el)), 'hand*': ('armL*', tuple(wr)), 'fing.R': ('hand.R', tuple(HR['at'] + HR['d'] * .085)),
        'legU*': ('hips', (.1, .97, 0)), 'legL*': ('legU*', (.132, .52, .03)), 'foot*': ('legL*', (.15, .09, -.02)),
        'bow': ('hand.L', tuple(grip)), 'bowT': ('bow', A(0, .3, .03)), 'bowB': ('bow', A(0, -.26, .03)), 'string': ('bow', A(*NK)), 'arrow': ('string', A(*NK)), 'arrowH': ('hand.R', tuple(pin)),
        'capeC1': ('chest', (0, 1.42, -.13)), 'capeC2': ('capeC1', (0, 1.1, -.2)), 'capeC3': ('capeC2', (0, .78, -.26)), 'capeC4': ('capeC3', (0, .48, -.31)),
        'capeS1*': ('chest', (.2, 1.4, -.1)), 'capeS2*': ('capeS1*', (.25, 1.1, -.14)), 'capeS3*': ('capeS2*', (.31, .78, -.17)), 'capeS4*': ('capeS3*', (.37, .48, -.19)),
        'hair1*': ('head', (.088, 1.72, .115)), 'hair2*': ('hair1*', (.108, 1.52, .16)), 'hair3*': ('hair2*', (.118, 1.3, .185)), 'ear*': ('head', (.09, 1.735, 0)),
        'lid*': ('head', (.036, 1.74, .1)), 'brow*': ('head', (.036, 1.757, .11)), 'mantle*': ('chest', (.13, 1.49, -.02)), 'tab1': ('hips', (0, 1.02, .125)), 'tab2': ('tab1', (0, .76, .155)),
    }
    m = LoftModel('sylri', B, 1.95, bounds=((-1.0, -.05, -1.15), (1.0, 2.1, 1.35)), info={'springs': [
        {'bones': ['capeC1', 'capeC2', 'capeC3', 'capeC4'], 'stiff': .26, 'damp': .72, 'grav': 12, 'wind': .9}, {'bones': ['capeS1.L', 'capeS2.L', 'capeS3.L', 'capeS4.L'], 'stiff': .26, 'damp': .72, 'grav': 12, 'wind': 1.1}, {'bones': ['capeS1.R', 'capeS2.R', 'capeS3.R', 'capeS4.R'], 'stiff': .26, 'damp': .72, 'grav': 12, 'wind': 1.1},
        {'bones': ['hair1.L', 'hair2.L', 'hair3.L'], 'stiff': .16, 'grav': 6, 'wind': .5}, {'bones': ['hair1.R', 'hair2.R', 'hair3.R'], 'stiff': .16, 'grav': 6, 'wind': .5}, {'bones': ['tab1', 'tab2'], 'stiff': .16, 'grav': 6, 'wind': .3}],
        'bust': {'y': 1.69, 'd': 1.38}, 'tip': {'bow': [*A(*TT)]}, 'cast': [*A(0, .058, .45), 'bow'], 'mouth': [0, 1.66, .13], 'frames': {'bow': [*r, *fw], 'arrowH': [*HR['d'], *HR['r']], 'hand.L': [*r, *d], 'hand.R': [*HR['r'], *HR['d']]}})

    # ---- skin: neck, shoulders, bare upper arms
    b = m.part('body', h=.025, mat='skin', col=SK, k=.045, paint=lambda v: v.col.__setitem__(slice(None), mix(v.col, lin(SK2), np.clip(-v.nrm[:, 1] * .5 + .1, 0, .5))))
    b.capsule((0, 1.44, -.012), (0, 1.66, .0), .05, .043, bone='neck'); b.ellipsoid((0, 1.44, -.005), (.13, .07, .075), bone='chest'); b.ellipsoid((.105, 1.455, -.012), (.1, .042, .055), bone='clav*', mirror=True)
    b.ellipsoid((.19, 1.435, -.012), (.058, .062, .056), bone='armU*', mirror=True); b.capsule((.2, 1.42, -.012), tuple(el), .047, .037, bone='armU*', mirror=True); b.capsule(tuple(el), tuple(wr), .041, .03, bone='armL*', mirror=True)
    # ---- leather: corset, hips, long boots
    c = m.part('corset', h=.0245, mat='leather', col=LEA, k=.05, paint=lambda v: v.col.__setitem__(slice(None), mix(v.col, lin(LEA2), .8 * step(.012, .004, np.abs(np.abs(v.x) - .055 - .06 * np.clip(v.y - 1.15, -.1, .3))))))
    c.ellipsoid((0, 1.33, -.01), (.142, .165, .112), bone='chest'); c.ellipsoid((.06, 1.355, .06), (.068, .062, .056), bone='chest', mirror=True, k=.03); c.ellipsoid((0, 1.16, 0), (.112, .13, .092), bone='spine', k=.07); c.ellipsoid((0, 1.02, -.004), (.145, .1, .115), bone='hips', k=.06); c.plane((0, 1, .25), (0, 1.445, .05), op='clip')
    t = m.part('trousers', h=.036, mat='cloth', col='#231d3d', k=.05, mirror=True); t.capsule((.095, .97, 0), (.128, .6, .022), .1, .076, bone='legU*'); t.ellipsoid((.1, .93, -.045), (.09, .1, .075), bone='legU*')
    bt = m.part('boots', h=.0245, mat='leather', col='#2b2130', k=.035, mirror=True, paint=lambda v: v.col.__imul__((.6 + .55 * step(0, .3, v.y))[:, None]))
    bt.capsule((.127, .66, .018), (.132, .54, .03), .083, .073, bone='legU*'); bt.capsule((.132, .52, .03), (.15, .12, -.018), .073, .05, bone='legL*'); bt.ellipsoid((.142, .4, -.008), (.057, .11, .066), bone='legL*')
    bt.ellipsoid((.152, .062, .03), (.05, .06, .1), bone='foot*'); bt.ellipsoid((.158, .04, .125), (.042, .038, .075), bone='foot*'); bt.ellipsoid((.15, .055, -.045), (.043, .055, .045), bone='foot*'); bt.plane((0, -1, 0), .004, op='clip')
    # ---- hands: left closes round the grip, right is a loose archer's hook
    hand_parts(m, 'handL', HL, 1, [(.085, 0), (.116, .01), (.122, .034), (.102, .052), (.08, .048)], skin=SK, glove=LEA, bone='hand.L', sc=1.16)
    hand_parts(m, 'handR', HR, -1, [(.085, 0), (.118, .006), (.139, .022), (.143, .042), (.132, .056)], skin=SK, glove=LEA, bone='hand.R', fbone='fing.R', sc=1.16, thumb=[(.028, .012, .036), (.06, .03, .046), (.092, .045, .036), (.112, .052, .022)])
    # ---- face: narrow, sharp, one brow permanently unimpressed
    def skin(v):
        warm = np.exp(-(((np.abs(v.x) - .05) / .022) ** 2 + ((v.y - 1.698) / .02) ** 2)) * .4 + np.exp(-((v.x / .014) ** 2 + ((v.y - 1.69) / .012) ** 2)) * .35; v.col[:] = mix(v.col, lin('#a0524a'), warm * (v.z > .05))
        sock = np.exp(-(((np.abs(v.x) - .037) / .03) ** 2 + ((v.y - 1.733) / .016) ** 2)) * (v.z > .05); v.col[:] = mix(v.col, lin('#4a2a44'), .62 * sock); v.col[:] = mix(v.col, lin(SK2), np.clip(-v.nrm[:, 1] * .7, 0, .5))
    H = m.part('face', h=.0088, mat='skin', col=SK, k=.03, bone='head', paint=skin)
    H.ellipsoid((0, 1.765, .008), (.083, .1, .1)); H.ellipsoid((0, 1.712, .043), (.068, .082, .072)); H.ellipsoid((0, 1.755, .062), (.062, .05, .052))
    H.capsule((.055, 1.70, .02), (.013, 1.633, .083), .025, .0165, mirror=True, k=.035, bone='jaw'); H.ellipsoid((0, 1.6275, .09), (.0175, .0155, .018), k=.028, bone='jaw')
    H.ellipsoid((.047, 1.706, .08), (.027, .017, .021), mirror=True, k=.03); H.ellipsoid((.036, 1.675, .07), (.024, .022, .022), mirror=True, k=.035); H.capsule((.016, 1.755, .11), (.062, 1.758, .082), .011, .009, mirror=True, k=.016)
    H.ellipsoid((.037, 1.734, .124), (.026, .0135, .022), mirror=True, op='sub', k=.014)
    H.capsule((0, 1.75, .108), (0, 1.70, .1345), .0072, .0082, k=.012); H.sphere((0, 1.6955, .1365), .0088, k=.009); H.ellipsoid((.0088, 1.691, .1255), (.0065, .0055, .0085), mirror=True, k=.008); H.ellipsoid((0, 1.66, .099), (.028, .022, .02), k=.022)
    # eyes: burning violet iris, slit pupil, heavy lids
    for sg, S_ in ((1, 'L'), (-1, 'R')): m.eye('eye' + S_, (.037 * sg, 1.7335, .1048), (.0225, .0128, .0115), (0, 20 * sg, 9 * sg), [(.0022, .0068, '#0a0312', 0), (.0062, .0080, '#c9a0ff', 3.4), (.0098, .0108, '#7a35f0', 2.6), (.0112, .012, '#1d0f38', 0)], 'head', gaze=(-.004 * sg, 0), sclera=('#a898cc', .25), glint=(.0045 - .004 * sg, .0042, .0016))
    ld = m.part('lids', h=.0058, mat='skin', col='#5c3a56', bone='lid*', mirror=True, noAO=True); ld.ellipsoid((.037, 1.7478, .104), (.0245, .0115, .0148), rot=(0, 20, 9))
    for sg, up in ((1, .006), (-1, 0)):  # lashes, brows (left one raised), lips
        L = lambda x, y, z: (x * sg, y, z)
        m.sweep(f'lash{sg}', [L(.0135, 1.7345, .114), L(.024, 1.7435, .1215), L(.04, 1.7455, .1192), L(.054, 1.7425, .1065), L(.066, 1.748, .0925)], [.0012, .0028, .0034, .003, .0004], .0022, n=10, side=(0, 1, 0), sec=5, W='lid.L' if sg > 0 else 'lid.R', mat='void', col='#120a1c', cur=0)
        m.sweep(f'brow{sg}', [L(.0125, 1.7545 + up * .4, .1225), L(.03, 1.7625 + up, .1205), L(.05, 1.7685 + up * 1.2, .106), L(.071, 1.762 + up, .083)], [.0028, .0042, .0036, .0006], .0028, n=9, side=(0, 1, 0), sec=5, W='brow.L' if sg > 0 else 'brow.R', mat='hair', col='#7f83a4', cur=0)
    m.sweep('lipU', [(.027, 1.6630, .1035), (.015, 1.6670, .1178), (.005, 1.6700, .1248), (0, 1.6687, .1257), (-.005, 1.6700, .1248), (-.015, 1.6682, .1178), (-.031, 1.6722, .0995)], [.0006, .0034, .0046, .004, .0046, .0036, .0008], [.0012, .0044, .006, .006, .006, .0044, .0012], n=14, side=(0, 1, 0), sec=6, W='head', mat='flesh', col='#6b2f49', cur=0)
    m.sweep('lipD', [(.026, 1.6622, .103), (.014, 1.6598, .1168), (0, 1.6580, .1215), (-.014, 1.6608, .1168), (-.030, 1.6712, .0998)], [.0006, .0044, .006, .0046, .0008], [.0012, .005, .0068, .005, .0012], n=12, side=(0, 1, 0), sec=6, W='jaw', mat='flesh', col='#80395a', cur=0)
    m.sweep('lipLine', [(.0275, 1.6632, .1055), (.014, 1.6640, .1205), (0, 1.6638, .1262), (-.014, 1.6650, .1205), (-.032, 1.6728, .1005)], [.0004, .001, .0013, .001, .0006], .0014, n=12, side=(0, 1, 0), sec=4, W='head', mat='void', col='#1c0713', cur=0)
    mo = m.part('mouthIn', h=.0045, mat='void', col='#180610', bone='head', noAO=True); mo.ellipsoid((0, 1.6615, .1115), (.02, .0062, .0085))
    # ---- long ears through the hood, silver cuffs on the left one
    cup = [(-1, 0), (-.7, .55), (-.25, -.3), (.35, -.3), (.8, .55), (1, 0), (.55, -1), (-.55, -1)]
    for sg, S_ in ((1, 'L'), (-1, 'R')):
        L = lambda x, y, z, *q: (x * sg, y, z, *q)
        m.sweep('ear' + S_, [L(.066, 1.735, .012), L(.115, 1.742, .002), L(.175, 1.768, -.028), L(.235, 1.808, -.066), L(.29, 1.855, -.105)], [.021, .033, .031, .019, .0006], [.012, .012, .009, .006, .0005], n=13, side=(-.25 * sg, 1, .1), sec=cup, W='ear.' + S_, mat='skin', col=SK, cur=0, paint=lambda v: v.col.__setitem__(slice(None), mix(mix(v.col, lin('#8a4748'), .75 * (np.abs(v.u) < .4) * (v.side > -.5) * (1 - v.t)), lin('#c9727a'), .25 * step(.6, 1, v.t))))
    for k, (x, y, z, w) in enumerate(((.158, 1.759, -.018, .034), (.18, 1.77, -.031, .033))): m.sweep(f'cuff{k}', [(x + a * .2 * w, y + a * w, z + b * .013) for a, b in ((np.cos(q), np.sin(q)) for q in np.linspace(0, 2 * np.pi, 9)[:-1])], .0035, n=16, loop=True, sec=5, W='ear.L', mat='steel', col=SIL)
    # ---- hood: deep, peaked like a beak, silver along the edge
    hp = lambda *row: [vec(*p) for p in row] + [vec(-p[0], p[1], p[2]) for p in row[-2::-1]]
    hood = Net([hp((.078, 1.5, .115), (.106, 1.6, .118), (.116, 1.72, .112), (.086, 1.843, .13), (0, 1.905, .183)),
                hp((.115, 1.5, .06), (.122, 1.6, .06), (.128, 1.725, .055), (.1, 1.868, .058), (0, 1.94, .095)),
                hp((.135, 1.49, -.01), (.124, 1.6, -.02), (.127, 1.73, -.02), (.098, 1.875, -.02), (0, 1.952, .0)),
                hp((.115, 1.48, -.085), (.1, 1.59, -.1), (.1, 1.72, -.115), (.078, 1.85, -.115), (0, 1.925, -.1)),
                hp((-.014, 1.47, -.15), (-.014, 1.585, -.158), (-.014, 1.7, -.178), (-.012, 1.815, -.22), (0, 1.885, -.25))])
    m.cloth('hood', hood, 26, 13, 'head', thick=.013, walls='tlr', flip=True, col=IND, lining=LIN, paint=lambda v: (v.col.__setitem__(slice(None), mix(v.col, lin(IND2), .55 * step(.1, .9, np.abs(v.u - .5) * 2) * (v.side > 0))), v.ao.__setitem__(slice(None), np.where(v.side < 0, .35, 1))))
    q = np.linspace(.03, .97, 27); m.sweep('hoodTrim', hood(q, 0 * q) + hood.nrm(q, 0 * q) * 0, .0085, dense=True, sec=6, W='head', mat='steel', col=SIL)
    m.ghost('hood', bone='head', k=.02).ellipsoid((0, 1.74, -.01), (.13, .205, .15), shell=.02, op='add'); m.parts[-1].plane((0, 0, 1), .11, op='clip')
    # ---- hair: loose silver on her left, a braid with a moon charm on her right, a swept fringe
    sc = m.part('scalp', h=.023, mat='hair', col='#8d93b2', bone='head', k=.02); sc.ellipsoid((0, 1.775, .0), (.09, .103, .106)); sc.plane((0, -.55, .84), (0, 1.80, .085), op='clip')
    hc = lambda d=0: (lambda t: grad(t, (0, '#565b7a'), (.2, '#777d9e'), (.65, '#979dbd'), (1, '#aba6d2')) * (1 - d)); G = []; hw = m.chain(['head', 'hair1.L', 'hair2.L', 'hair3.L'], [0, .14, .42, .68]); hr = m.chain(['head', 'hair1.R', 'hair2.R', 'hair3.R'], [0, .14, .42, .68])
    for i, (dx, dz, w, e, dk) in enumerate(((0, 0, .021, 1.13, 0), (.024, -.014, .016, 1.24, .12), (-.021, .006, .016, 1.27, .05), (.013, .014, .011, 1.36, 0), (-.008, -.014, .019, 1.08, .22), (.034, .0, .009, 1.42, .1))):
        wv = lambda y, k: .012 * np.sin(y * 13 + i * 1.7 + k); ys = [1.835, 1.765, 1.66, 1.55, 1.44, 1.33, 1.33 - (1.33 - e) * .5, e]; xs = [.05 + dx * .4, .083 + dx * .6, .097 + dx * .9, .11 + dx, .124 + dx * 1.2, .13 + dx * 1.3, .128 + dx * 1.5, .118 + dx * 1.3]; zs = [.085, .117, .128, .152, .178, .192, .193, .182]
        m.sweep('', [(x + (wv(y, 0) if k > 2 else 0), y, z + dz * min(1, .5 + k * .2) + (wv(y, 2) * .6 if k > 3 else 0)) for k, (x, y, z) in enumerate(zip(xs, ys, zs))], [w * .5, w * .9, w, w * 1.1, w * 1.05, w, w * .7, .0008], [w * .35, w * .5, w * .6, w * .62, w * .6, w * .5, w * .35, .0008], n=20, side=(1, 0, .15), sec='lock', twist=[0, 10 + dx * 900, -12, 35 + dx * 600], W=hw, col=hc(dk), merge=G)
    path = curve([(-.05, 1.835, .085), (-.083, 1.765, .117), (-.098, 1.66, .13), (-.114, 1.53, .166), (-.126, 1.40, .186), (-.122, 1.24, .19), (-.114, 1.12, .184)], np.linspace(0, 1, 49)); tq = np.linspace(0, 1, 49)
    for k in range(3): ph = 2 * np.pi * (tq * 5.2 + k / 3); am = .0145 * step(0, .12, tq); m.sweep('', path + np.column_stack([np.sin(ph) * am, 0 * ph, np.sin(2 * ph) * am * .55]), lambda q: .0135 - .002 * q, dense=True, sec=6, W=hr, col=hc(.06 * k), merge=G)
    for k, a in enumerate((-.5, 0, .5)): m.sweep('', [(-.114, 1.115, .184), (-.114 + a * .02, 1.07, .186 + .004 * k), (-.112 + a * .035, 1.0, .18)], [.012, .014, .0006], [.01, .009, .0006], n=6, sec='lock', side=(1, 0, 0), W='hair3.R', col='#a29fc8', merge=G)
    for sg, pts, w in ((-1, [(.012, 1.873, .092), (-.028, 1.84, .121), (-.06, 1.785, .1225), (-.078, 1.715, .112), (-.082, 1.64, .113)], .021), (-1, [(.0, 1.878, .08), (-.045, 1.845, .1), (-.078, 1.77, .1), (-.09, 1.68, .1)], .02), (1, [(.016, 1.874, .09), (.047, 1.835, .117), (.072, 1.777, .109), (.083, 1.71, .1), (.09, 1.63, .108)], .017), (-1, [(.02, 1.872, .096), (-.006, 1.84, .1245), (-.032, 1.80, .1285), (-.05, 1.765, .127)], .011)):
        m.sweep('', pts, [w * .7, w, w * .95, w * .6, .0008], [w * .3, w * .42, w * .4, w * .25, .0008], n=14, side=(-pts[0][1] * 0 + .2, 0, 1), sec='lock', twist=[90, 70, 40, 20], W='head', col=hc(.05), merge=G)
    m.bundle('hair', G, mat='hair', cur=.12)
    rg = [(-.114 + .02 * np.cos(a), 1.122, .184 + .018 * np.sin(a)) for a in np.linspace(0, 2 * np.pi, 11)[:-1]]; m.sweep('braidRing', rg, .0065, n=14, loop=True, sec=6, W='hair3.R', mat='steel', col=SIL)
    # ---- cloak: three long panels cut like flight feathers; the lining is a map of the winter sky
    rows = [(1.475, .15, -.03, -.115), (1.36, .225, -.085, -.168), (1.1, .265, -.12, -.21), (.76, .335, -.15, -.27), (.46, .395, -.17, -.32), (.2, .44, -.185, -.36)]; ph = np.radians(np.linspace(90, -90, 9))
    ctl = [[(X * np.sin(a), y, zf + (zb - zf) * np.cos(a)) for a in ph] for y, X, zf, zb in rows]; ZF = np.array([q[2] for q in rows])
    def panel(u0, u1, out, lift):
        def warp(P, u, v):
            zf = np.interp(v, np.linspace(0, 1, 6), ZF); D = np.column_stack([P[:, 0], 0 * u, P[:, 2] - zf]); D = unit(D); s_ = np.clip((u - u0) / (u1 - u0), 0, 1); am = step(.12, 1, v)
            f = .024 * np.cos(2 * np.pi * 7.5 * u + .8) + .011 * np.cos(2 * np.pi * 13 * u + 2) + out * step(.1, .4, v); P = P + D * (f * am + out * .4)[:, None]; P[:, 1] += v ** 5 * (lift * np.abs(2 * s_ - 1) ** 1.5 - .04); return P
        return Net(ctl, warp=warp)
    ka = [0, .1, .4, .59, .787]; wc = m.chain(['chest', 'capeC1', 'capeC2', 'capeC3', 'capeC4'], ka); wl = m.chain(['chest', 'capeS1.L', 'capeS2.L', 'capeS3.L', 'capeS4.L'], ka); wr_ = m.chain(['chest', 'capeS1.R', 'capeS2.R', 'capeS3.R', 'capeS4.R'], ka)
    rs = np.random.RandomState(7)
    def night(v): # outside: indigo fading to violet at the hem; inside: deep sky with a milky way
        o = v.side > 0; mw = np.exp(-((v.u * 1.6 - v.t * .9 - .25 + .06 * np.sin(v.t * 9)) / .13) ** 2); v.col[:] = np.where(o[:, None], mix(lin(IND), lin(IND2), .75 * step(.45, 1, v.t)), mix(lin(LIN), lin('#4b3a9e'), .55 * mw)); v.em[:] = np.where(o, 0, .25 + .5 * mw); v.ao[:] *= np.where(o, 1, .75)
    for nm, u0, u1, nu, W_, out, lift in (('C', .30, .70, 17, wc, .014, .13), ('L', 0, .345, 14, wl, 0, .12), ('R', .655, 1, 14, wr_, 0, .12)):
        S = panel(u0, u1, out, lift); wf = (lambda w: lambda u, v: w(v))(W_); m.cloth('cloak' + nm, S, nu, 20, wf, u=(u0, u1), thick=.013, flip=True, col=IND, lining=LIN, paint=night)
        q = np.linspace(0, 1, 23); eu = u0 + (u1 - u0) * q; m.sweep('cloakHem' + nm, S(eu, 1 + 0 * q), .0075, dense=True, sec=5, W=(lambda w: lambda t: w(1 + 0 * t))(W_), mat='steel', col=SIL)
        for ue, v0 in (((u0, .3), (u1, .3)) if nm == 'C' else ((0 if nm == 'L' else 1, .06),)): q = np.linspace(v0, 1, 22); m.sweep('cloakHem' + nm, S(ue + 0 * q, q), .0065, dense=True, sec=5, W=(lambda w, a: lambda t: w(a + (1 - a) * t))(W_, v0), mat='steel', col=SIL)
        st = []; n_ = 15 if nm != 'C' else 17
        while len(st) < n_:
            c = (rs.uniform(u0 + .03, u1 - .03), rs.uniform(.12, .93))
            if all(((c[0] - a[0]) * 1.2) ** 2 + ((c[1] - a[1]) * 1.25) ** 2 > .0042 for a in st): st.append(c)
        m.stamp('stars' + nm, S, [(a, b, rs.choice([.009, .012, .015, .024], p=[.3, .35, .25, .1]), rs.uniform(-15, 15), 'star') for a, b in st], wf, off=.0095, face=1, col='#cdbcff')
        o_ = np.argsort([b + a * .3 for a, b in st])[::2]
        for i0, i1 in zip(o_[:-1], o_[1:]):
            if abs(st[i0][0] - st[i1][0]) < .16 and abs(st[i0][1] - st[i1][1]) < .22: q = np.linspace(.08, .92, 7); uu, vv = mixf(st[i0][0], st[i1][0], q), mixf(st[i0][1], st[i1][1], q); m.sweep('lines' + nm, S(uu, vv) + S.nrm(uu, vv) * .0085, .0016, dense=True, sec=3, W=(lambda w, a, b: lambda t: w(a + (b - a) * t))(W_, vv[0], vv[-1]), mat='glow', col='#6f5cc0')
        if nm == 'C':
            m.stamp('crest', S, [(.5, .63, .092, -90, ('moon', .62)), (.5, .612, .034, 0, 'star'), (.455, .575, .016, 0, 'star'), (.545, .575, .016, 0, 'star')], wf, off=.0085, face=-1, mat='steel', col='#c2c8dc', em=.25)
            m.stamp('phases', S, [(.36 + .07 * i, .885 + .012 * abs(i - 2), .021, 180 if i > 2 else 0, ('moon', (.6, 0, -1, 0, .6)[i])) for i in range(5)], wf, off=.0085, face=-1, mat='steel', col='#c2c8dc', em=.25)
    # ---- owl mantle: three rows of barred feathers over a downy base
    dn = m.part('down', h=.034, mat='feather', col='#3a3352', k=.05, disp=('strands', .008, 22)); dn.ellipsoid((.14, 1.463, -.02), (.145, .066, .118), bone='clav*', mirror=True); dn.ellipsoid((0, 1.47, -.08), (.15, .072, .08), bone='chest'); dn.torus((0, 1.515, -.012), .088, .034, ez=.95, bone='chest')
    a_ = np.radians(np.linspace(26, 334, 15)); mn = Net([[(rx * np.sin(a), y - .03 * max(0, np.cos(a)), -.015 + rz * np.cos(a)) for a in a_] for y, rx, rz in ((1.54, .085, .08), (1.512, .175, .125), (1.455, .255, .165), (1.36, .30, .19), (1.25, .315, .2))])
    def mw(u, sg_out):
        a = 26 + 308 * u; sd = 'L' if a < 180 else 'R'; k = np.clip(1 - abs((a if a < 180 else 360 - a) - 88) / 62, 0, 1); return 'mantle.' + sd, k
    F1 = []
    for row, (v0, L_, cnt, wd, lf, tone) in enumerate(((.62, .20, 22, .031, .16, .55), (.38, .175, 20, .029, .20, .8), (.16, .14, 16, .026, .22, .95), (.0, .115, 12, .024, .16, 1.0))):
        for i in range(cnt):
            u_ = (i + .5 * (row % 2) + .25) / cnt + rs.uniform(-.006, .006); u_ = min(max(u_, .01), .99); b0 = mn(u_, v0); N0 = -mn.nrm(u_, v0); e = .02; T0 = unit(mn(u_, v0 + e) - mn(u_, v0 - e)); T1 = unit(mn(u_, min(1, v0 + .34)) - mn(u_, min(.98, v0 + .30))); S0 = unit(np.cross(T0, N0)); L1 = L_ * rs.uniform(.9, 1.12); tq = np.linspace(0, 1, 5)[:, None]
            pts = b0 + T0 * L1 * tq + (T1 - T0) * L1 * tq ** 2 * .5 + N0 * (.004 + .012 * (row == 3) + lf * L1 * tq * (1 - .25 * tq)); bn, k = mw(u_, 0); j = rs.uniform(-.08, .08); hi = np.array([lin('#8f88a8'), lin('#a39cb8'), lin('#b0a9c2'), lin('#bdb6ca')])[row] * tone; dk = lin('#2f2847')
            m.sweep('', pts, [(0, wd * .35), (.25, wd * .85), (.55, wd), (.82, wd * .72), (1, .0012)], .0042, n=8, side=S0, sec='dia', W=(lambda bn, k: lambda t: ('chest', bn, k * (.55 + .45 * t)))(bn, k), col=(lambda j, hi: lambda t: mix(hi, dk, .85 * np.clip(np.sin((t + j) * 6.28 * 2.6) * 1.8 - .35, 0, 1) * (t > .18) + .55 * (t < .18)))(j, hi), merge=F1)
    m.bundle('feathers', F1, mat='feather')
    # ---- forearms: laced sleeves, a silver string-guard on the bow arm
    for sg, S_, H in ((1, 'L', HL), (-1, 'R', HR)):
        e_ = el * (MX if sg < 0 else 1); w_ = H['at']; P = lambda q, r_: (*(e_ + (w_ - e_) * q), r_); sl = wrap([P(-.05, .056), P(.3, .055), P(.7, .044), P(1.06, .042)], H['n'], cols=12)
        m.cloth('sleeve' + S_, sl, 16, 7, 'armL.' + S_, thick=.01, loop=True, mat='leather', col=LEA, lining='#1a1420', paint=lambda v: v.col.__setitem__(slice(None), mix(v.col, lin(LEA2), .7 * (np.abs(np.sin(v.t * 22)) > .9))))
        q = np.linspace(0, 1, 17)[:-1]; m.sweep('cuffTrim' + S_, sl(q, 0 * q + .02), .0075, n=20, loop=True, sec=6, W='armL.' + S_, mat='steel', col=SIL)
        if sg > 0: g = wrap([P(.12, .066), P(.4, .066), P(.7, .055), P(.98, .053)], H['n'] + H['r'] * .5, (0, 72), top=lambda s_: .035 * abs(s_) ** 1.5, bot=lambda s_: -.03 * abs(s_) ** 1.5); m.cloth('guard', g, 10, 8, 'armL.L', thick=.011, mat='steel', col=SIL, crease=40); m.stamp('guardMoon', g, [(.5, .4, .024, 180, ('moon', .55))], 'armL.L', off=.0075, face=1 if g.nrm(.5, .4) @ H['n'] > 0 else -1, col=GLOW, em=.5)
    # ---- a single silver breastplate over the string side, owl brooch at the throat
    pip = lambda pts, r_, **o: m.sweep('piping', pts, r_, n=20, sec=5, mat='steel', col=SIL, **o)
    pip([(.128, 1.41, .02), (.098, 1.405, .092), (.045, 1.375, .124), (0, 1.325, .112), (-.045, 1.375, .124), (-.098, 1.405, .092), (-.128, 1.41, .02)], .006, W='chest')
    for sg in (1, -1): pip([(.03 * sg, 1.352, .124), (.036 * sg, 1.28, .11), (.03 * sg, 1.2, .098), (.024 * sg, 1.12, .1)], .0042, W=m.chain(['chest', 'spine'], [0, .5]))
    for i, y in enumerate((1.3, 1.26, 1.22, 1.18, 1.14)): z = .118 - .02 * step(1.3, 1.2, y); m.sweep('lace', [(-.028, y - .012, z - .002), (0, y, z + .003), (.028, y + .012, z - .002)], .0028, n=4, sec=4, W='chest' if y > 1.22 else 'spine', mat='cloth', col='#8a7fb4'); m.sweep('lace', [(.028, y - .012, z - .002), (0, y, z + .005), (-.028, y + .012, z - .002)], .0028, n=4, sec=4, W='chest' if y > 1.22 else 'spine', mat='cloth', col='#8a7fb4')
    m.sweep('strap', [(-.115, 1.42, .06), (-.075, 1.36, .118), (-.02, 1.28, .118), (.05, 1.18, .098), (.105, 1.1, .055), (.135, 1.05, -.02)], .015, .006, n=22, side=(.55, .8, .1), sec='strap', W=m.chain(['chest', 'spine', 'hips'], [0, .55, .85]), mat='leather', col='#4b3448', crease=50)
    ob = m.part('owl', h=.0088, mat='steel', col=SIL, bone='chest', rigid=True, k=.006); O = vec(0, 1.452, .118)
    ob.ellipsoid(O, (.037, .033, .016)); ob.ellipsoid(O + (.0165, .004, .0085), (.0185, .0185, .0095), mirror=True); ob.cone(O + (.03, .032, .002), .011, .001, .013, rot=(0, 0, -38), mirror=True); ob.cone(O + (0, -.0085, .0165), .0015, .0075, .0095, rot=(-25, 0, 0), mat='gold', col='#c98a4c')
    for k, (y0, l) in enumerate(((.004, .085), (-.012, .072), (-.026, .055))): m.sweep('owlWing', [O + (.026, y0, .004), O + (.026 + l * .5, y0 + .012, -.004), O + (.026 + l, y0 - .004, -.03)], [.008, .0105, .001], .004, n=6, side=(0, 1, 0), sec='dia', W='chest', mirror=True, mat='steel', col=SIL)
    for x in (.0165, -.0165): m.disc('owlEye', O + (x, .004, .018), (x * 2, .05, 1), .0108, .003, 10, W='chest', mat='glow', col='#8a4dff')
    # ---- belt of moon phases, feather-cut leather skirt, tabard
    bl = wrap([(0, 1.085, -.004, .148), (0, 1.045, -.004, .155), (0, 1.0, -.004, .162)], (0, 0, 1), ez=.82, cols=14); q = np.linspace(0, 1, 25)[:-1]
    m.cloth('belt', bl, 28, 3, 'hips', thick=.016, loop=True, mat='leather', col='#4b3448', lining='#1a1420', crease=50)
    for v_ in (.03, .97): m.sweep('beltTrim', bl(q, 0 * q + v_), .0062, n=30, loop=True, sec=5, W='hips', mat='steel', col=SIL)
    sg_ = 1 if bl.nrm(.5, .5)[2] > 0 else -1
    for a, r_, p_ in ((-.105, .021, .55), (-.055, .025, 0), (0, .031, -1), (.055, .025, 0), (.105, .021, .55)):
        c = bl(.5 + a, .5); n_ = bl.nrm(.5 + a, .5) * sg_; m.disc('moon', c + n_ * .012, n_, r_, .009, 14, W='hips', mat='steel', col='#59628a'); m.stamp('moonGlow', bl, [(.5 + a, .5, r_ * .72, 180 if (a < 0) == (bl(.6, .5)[0] > 0) else 0, ('moon', p_))], 'hips', off=.0225, face=sg_, mat='glow', col='#c4adff', em=-1.2)
    G2 = []
    for a, L_, w_ in ((62, .33, .06), (98, .36, .064), (134, .34, .064), (172, .32, .06), (-62, .33, .06), (-98, .36, .064), (-134, .34, .064), (35, .24, .045), (-35, .24, .045)):
        t_ = np.radians(a); D_ = vec(np.sin(t_), 0, np.cos(t_) * .82); b0 = vec(0, 1.02, -.004) + D_ * .158; sd_ = vec(np.cos(t_), 0, -np.sin(t_)); q = np.linspace(0, 1, 5)[:, None]; pts = b0 + vec(0, -1, 0) * L_ * q + D_ * (.075 * q ** .8 + .02 * np.sin(q * 3.1)); lg = 'legU.' + ('L' if a > 0 else 'R')
        m.sweep('', pts, [w_ * .85, w_ * 1.05, w_ * .95, w_ * .6, .001], [.007, .01, .009, .007, .001], n=10, side=sd_, sec=[(-1, 0), (-.8, .8), (0, 1.5), (.8, .8), (1, 0), (.8, -.6), (0, .1), (-.8, -.6)], W=(lambda lg, a: lambda t: ('hips', lg, np.clip(t * 1.3 - .1, 0, 1) * (.75 if abs(a) < 120 else .35)))(lg, a), col=lambda t: grad(t, (0, '#3b2c46'), (.6, '#4a3659'), (1, '#6b5290')), merge=G2)
    m.bundle('petals', G2, mat='leather', paint=lambda v: (v.col.__setitem__(slice(None), mix(v.col, lin(SIL) * .8, .8 * (np.abs(v.u) > .9)))))
    tb = Net([[(x * w_, y - (.055 * (1 - abs(x)) if y < .55 else 0), z + .012 * (1 - x * x) + .004 * np.cos(x * 7)) for x in np.linspace(-1, 1, 7)] for y, z, w_ in ((1.03, .127, .062), (.93, .143, .068), (.76, .158, .075), (.6, .168, .08), (.45, .172, .074))]); wt = m.chain(['hips', 'tab1', 'tab2'], [0, .05, .5])
    m.cloth('tabard', tb, 8, 12, lambda u, v: wt(v), thick=.011, flip=tb.nrm(.5, .5)[2] < 0, col=IND, lining=LIN, paint=lambda v: v.col.__setitem__(slice(None), mix(v.col, lin(IND2), .8 * step(.2, 1, v.t))))
    for u_ in (.0, 1.): q = np.linspace(.02, 1, 12); m.sweep('tabTrim', tb(u_ + 0 * q, q), .0062, dense=True, sec=5, W=wt, mat='steel', col=SIL)
    q = np.linspace(0, 1, 11); m.sweep('tabTrim', tb(q, 0 * q + 1), .0072, dense=True, sec=5, W=lambda t: wt(1 + 0 * t), mat='steel', col=SIL); fs = 1 if tb.nrm(.5, .5)[2] > 0 else -1
    m.stamp('tabMoon', tb, [(.5, .5, .036, -90, ('moon', .6)), (.5, .475, .014, 0, 'star'), (.5, .74, .016, 0, 'star'), (.5, .84, .01, 0, 'star')], lambda u, v: wt(v), off=.0085, face=fs, mat='steel', col='#c2c8dc', em=.35)
    # ---- boots: folded cuffs, crescent knees, narrow shin plates
    cf = wrap([(.128, .725, .016, .113), (.1285, .68, .018, .101), (.13, .615, .022, .089)], (1, 0, .1), cols=12, top=lambda s_: -.05 * max(0, 1 - abs(s_) * 1.6) + .012); m.cloth('bootCuff', cf, 18, 4, 'legU*', thick=.012, loop=True, mat='leather', col=LEA2, lining='#1a1420', mirror=True); q = np.linspace(0, 1, 25)[:-1]; m.sweep('cuffRim', cf(q, 0 * q), .0065, n=26, loop=True, sec=5, W='legU*', mirror=True, mat='steel', col=SIL)
    kn = m.part('knees', h=.0165, mat='steel', col=SIL, bone='legL*', mirror=True, rigid=True)
    with kn.group(): kn.ellipsoid((.133, .535, .062), (.066, .078, .062), shell=.018); kn.plane((0, 0, -1), (0, 0, .066), op='clip'); kn.ellipsoid((.133, .612, .1), (.044, .066, .08), op='sub')
    sh_ = wrap([(.134, .475, .035, .082), (.138, .39, .022, .078), (.145, .25, .002, .066), (.15, .135, -.012, .058)], (.05, 0, 1), (0, 62), top=lambda s_: .07 * abs(s_) ** 1.3, bot=lambda s_: -.05 * abs(s_) ** 1.4); m.cloth('shin', sh_, 8, 9, 'legL*', thick=.012, flip=sh_.nrm(.5, .5)[2] < 0, mat='horn', col='#7a83a8', mirror=True, crease=45)
    for y, x, z, r_ in ((.34, .1405, .012, .074), (.2, .147, -.004, .062)): q = np.linspace(0, 2 * np.pi, 15)[:-1]; m.sweep('bootStrap', np.column_stack([x + r_ * np.sin(q), y + 0 * q, z + r_ * 1.05 * np.cos(q)]), .013, .005, n=12, loop=True, side=(0, 1, 0), sec='box', W='legL*', mat='leather', col='#4b3448', mirror=True, crease=50)
    # ---- arrows, quiver
    def arrow(o, dr, up, L_, W_, G_, H_, tail=False, sc=1.0):
        o, dr = np.asarray(o, float), unit(np.asarray(dr, float)); up = unit(up - dr * (up @ dr)); sd = np.cross(dr, up); w_ = m.sweep
        w_('', [o - dr * .012, o + dr * (.2 if tail else L_)], .0058, n=1, side=up, sec=5, W=W_, col='#3b2a3c', merge=H_)
        for k in range(3): a = 2 * np.pi * k / 3 + .5; rd = up * np.cos(a) + sd * np.sin(a); w_('', [o + dr * x * sc + rd * (.005 + y * sc) for x, y in ((.008, .012), (.03, .017), (.09, .014), (.135, .004))], [.006 * sc, .0165 * sc, .0135 * sc, .002], .0016, n=5, side=rd, sec='dia', W=W_, col=lambda t: grad(t, (0, '#b48cff'), (.5, '#7d49ea'), (1, '#4a22b4')), merge=G_)
        if not tail: w_('', [o + dr * (L_ + x) for x in (-.03, 0, .03, .085)], [.004, .0185, .0135, .0006], [.004, .0075, .006, .0006], n=6, side=up, sec='dia', W=W_, col=lambda t: grad(t, (0, '#8a5cf0'), (1, '#c9b0ff')), merge=G_)
    ga, sa = [], []; ND = A(.026, .058, .12); dr = unit(np.array(ND) - A(*NK)); arrow(A(*NK), dr, r, .74, 'arrow', ga, sa); arrow(pin - HR['r'] * .2, HR['r'], HR['d'], .74, 'arrowH', ga, sa)
    q0, q1 = vec(.055, 1.1, -.29), vec(-.165, 1.5, -.27); qd = unit(q1 - q0); m.sweep('quiver', [q0, q0 + (q1 - q0) * .1, q0 + (q1 - q0) * .55, q1], [.034, .05, .055, .062], n=8, sec=14, side=(1, 0, 0), W='chest', mat='leather', col=lambda t: grad(t, (0, '#2a1f33'), (.6, '#4b3448'), (.9, '#5b4366')), crease=60)
    for k, r_ in ((.06, .049), (.5, .0575), (.97, .064)): c = q0 + (q1 - q0) * k; e1 = unit(np.cross(qd, vec(0, 0, 1))); e2 = np.cross(qd, e1); m.sweep('quiverRing', [c + (e1 * np.cos(a) + e2 * np.sin(a)) * r_ for a in np.linspace(0, 2 * np.pi, 15)[:-1]], .0072, n=18, loop=True, sec=5, W='chest', mat='steel', col=SIL)
    for k, (x, z, l) in enumerate(((0, 0, .27), (.032, .012, .22), (-.03, .018, .24), (.012, -.032, .21), (-.018, -.026, .29), (.03, -.02, .25))): o = q1 + unit(vec(1, .5, 0)) * x + vec(0, 0, 1) * z + unit(qd + vec(x * 1.2, 0, z * 1.2)) * l; arrow(o, -unit(qd + vec(x * 1.2, 0, z * 1.2)), vec(0, 0, 1), .5, 'chest', ga, sa, tail=True, sc=1.05)
    m.bundle('arrowGlow', ga, mat='glow', em=-1.6, cur=0); m.bundle('shafts', sa, mat='wood')
    # ---- the bow: a crescent moon with a leather grip; its inner edge is the lit side
    BW = lambda pts: [A(0, y, z) for y, z in pts]; arc = [(-1.03, -.43), (-.95, -.3), (-.8, -.165), (-.56, -.03), (-.3, .055), (0, .092), (.3, .062), (.62, -.025), (.92, -.155), (1.13, -.335), (1.2, -.47)]
    wb = m.chain(['bowB', 'bow', 'bowT'], [0, .36, .62]); sb = [(-1, 0), (-.86, .42), (-.25, 1), (.45, .8), (1, 0), (.45, -.8), (-.25, -1), (-.86, -.42)]
    m.sweep('crescent', BW(arc), [.0012, .017, .032, .049, .056, .036, .056, .05, .035, .018, .0012], [.001, .007, .011, .016, .02, .017, .02, .016, .011, .007, .001], n=52, side=BR @ vec(0, 0, 1), sec=sb, W=wb, mat='crystal', col='#8d98cc', crease=38,
            paint=lambda v: ((lambda e, c: (v.col.__setitem__(slice(None), mix(mix(v.col, lin('#565f96'), c), lin('#b98fff'), e)), v.em.__iadd__(2.6 * e)))((v.u < -.8) * 1., .55 * step(.35, .8, np.sin(v.t * 61) * np.sin(v.t * 23 + 1) + .3 * np.sin(v.t * 97)))))
    m.sweep('gripWrap', [A(0, y, z) for y, z in ((-.19, .052), (-.13, .014), (-.06, 0), (.0, -.002), (.06, 0), (.12, .014), (.19, .055))], [.012, .017, .0155, .0165, .0155, .017, .012], n=26, sec=8, side=BR @ vec(0, 0, 1), W='bow', mat='leather', col='#4b3448', paint=lambda v: v.col.__setitem__(slice(None), mix(v.col, lin('#241a2c'), .7 * (np.sin(v.t * 75) > .2))))
    for y, z in ((-.145, .022), (.14, .025)): m.sweep('gripRing', [A(.024 * np.cos(a), y + .004 * np.sin(a), z + .024 * np.sin(a)) for a in np.linspace(0, 2 * np.pi, 11)[:-1]], .0072, n=12, loop=True, sec=5, W='bow', mat='steel', col=SIL)
    gm = m.part('bowGem', h=.008, mat='glow', col=GLOW, bone='bow', rigid=True, noAO=True); gm.ellipsoid(A(0, .235, .078), (.024, .024, .026)); gm.ellipsoid(A(0, -.235, .074), (.018, .018, .02))
    for (y, z), k in (((1.13, -.335), 'bowT'), ((-.95, -.3), 'bowB')): m.sweep('nock', [A(.013 * np.cos(a), y, z + .02 * np.sin(a)) for a in np.linspace(0, 2 * np.pi, 9)[:-1]], .006, n=10, loop=True, sec=5, W=k, mat='steel', col=SIL)
    m.sweep('stringUp', [A(*TT), A(*NK)], .0036, n=10, sec=4, W=lambda t: ('bowT', 'string', t), mat='glow', col='#c9adff', cur=0); m.sweep('stringDn', [A(*NK), A(*TB)], .0036, n=10, sec=4, W=lambda t: ('string', 'bowB', t), mat='glow', col='#c9adff', cur=0)
    G3 = []
    for k, (x, l, b_) in enumerate(((.012, .2, 1.5), (-.014, .16, 2.2))): p0 = np.array(A(x, -.2, .03)); dn_ = BR @ vec(x * 4, -.75, .55 + .2 * k); m.sweep('', [p0, p0 + dn_ * l * .45, p0 + dn_ * l * .8, p0 + dn_ * l * 1.25], [.004, .02, .019, .001], .003, n=8, side=BR @ vec(1, 0, .3), sec='dia', W='bow', col=lambda t: mix(lin('#8a84a6'), lin('#2f2847'), .85 * (np.sin(t * 21) > .3)), merge=G3)
    m.bundle('bowFeathers', G3, mat='feather')
    return m
