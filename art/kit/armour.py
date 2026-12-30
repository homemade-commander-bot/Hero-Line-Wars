"""Armour, horns, hair, wings and cloth for champions built on body.py. Everything here is made of a few ideas:
  Cut      an outline: half-spaces and holes that say where a plate begins and ends. put(p, g) writes it into a sculpt group, g metres larger (or smaller) on every side
  plate    a sheet of metal that lies `off` above the flesh, cut to an outline     rim  the raised border that goes with it (another part, another metal)
  sweep    a tube along a curve with any cross-section (horns, tails, claws, hafts)  locks  strands of hair or fur that grow out of points and fall
  sail     the skin of a wing between two fingers                                   banner a hanging cloth with folds and a torn hem"""
import numpy as np
from sculpt import lin, spline, rotm
unit = lambda v: np.asarray(v, float) / (np.linalg.norm(v, axis=-1, keepdims=np.ndim(v) > 1) + 1e-12)
class Cut:
    def __init__(s, q=()): s.q = list(q)
    def keep(s, kind, *a, **o): return Cut(s.q + [(True, kind, a, o)])
    def drop(s, kind, *a, **o): return Cut(s.q + [(False, kind, a, o)])
    def put(s, p, g=0., first=False):
        for i, (keep, kind, a, o) in enumerate(s.q): getattr(p, kind)(*a, **{**o, 'op': ('add' if first and i == 0 else 'clip') if keep else 'sub', 'rnd': g if keep else -g, 'k': 0, 'disp': None})
def look(z, x=(1, 0, 0)):
    """a turned frame whose local Z looks along z, for outlines that are pushed through a plate"""
    z = unit(z); x = np.asarray(x, float); x = unit(x - z * (x @ z)); return np.column_stack([x, np.cross(z, x), z])
def outline(poly, at=(0, 0, 0), z=(0, 0, 1), x=(1, 0, 0), half=.5, curve=0, **o): return Cut().keep('extrude', poly, half, at=at, R=look(z, x), curve=curve, **o)
def vee(tip, down, across, deg=24):
    """everything above an edge that comes to a point at `tip`: two half-spaces, so the border is equally wide all the way round"""
    c, s = np.cos(np.radians(deg)), np.sin(np.radians(deg)); d, a = unit(down), unit(across); return Cut().keep('plane', tuple(d * c + a * s), tuple(tip)).keep('plane', tuple(d * c - a * s), tuple(tip))
def lame(p, r, c, R, r0, r1, half, cut, t=.02, ez=1.1, w=.015, rise=.006, ridge=None, rnd=.003, **o):
    """one plate of a shoulder: a flaring sleeve (Y of R points up the arm, r0 = radius at the lower edge, r1 at the upper), cut to an outline. p gets the plate, r its raised border"""
    for q, g in ((p, 0), (r, rise)):
        with q.group(rnd=rnd):
            with q.group(shell=t + 2 * g): q.cone(c, r0 + g, r1 + g, half, ez=ez, R=R, **o); ridge and ridge(q, g)
            cut.put(q, .003 if g else 0)
            if g:
                with q.group(op='sub'): cut.put(q, -w, first=True)
def plate(p, f, off, t, cut, limit=None, ridge=None, rnd=.003, **o):
    with p.group(rnd=rnd):
        with p.group(shell=t): p.vol(f, off - rnd, **o); ridge and ridge(p, 0)
        cut.put(p, -rnd); limit and limit.put(p, -rnd)
def rim(p, f, off, t, cut, limit=None, ridge=None, w=.015, rise=.006, rnd=.003, **o):
    with p.group(rnd=rnd):
        with p.group(shell=t + rise * 2): p.vol(f, off + rise - rnd, **o); ridge and ridge(p, rise)
        cut.put(p, .003 - rnd); limit and limit.put(p, -rnd)
        with p.group(op='sub'): cut.put(p, -w, first=True)
def frame(C, up=(0, 1, 0)):
    """along the curve: tangent, normal (as close to `up` as it gets, never flipping), side"""
    t = unit(np.gradient(C, axis=0)); U = np.tile(np.asarray(up, float), (len(C), 1)) if np.ndim(up) == 1 else np.asarray(up, float); n = U - (U * t).sum(1)[:, None] * t; bad = np.linalg.norm(n, axis=1) < .15; n[bad] = np.cross(t[bad], [1., 0, 0]); n = unit(n)
    for i in range(1, len(n)):
        if n[i] @ n[i - 1] < 0: n[i] = -n[i]
    return t, n, np.cross(t, n)
def out(V, T, C):
    """triangles turned so that they look away from the points C (one per point of V)"""
    a, b, c = V[T[:, 0]], V[T[:, 1]], V[T[:, 2]]; m = np.cross(b - a, c - a); return T[:, [0, 2, 1]] if (m * ((a + b + c) - C[T[:, 0]] - C[T[:, 1]] - C[T[:, 2]])).sum() < 0 else T
def sweep(C, ra, rb=None, up=(0, 1, 0), k=12, sect=None, closed=True):
    """-> points, triangles, u along 0..1, angle. ra = half width to the side, rb = half thickness along `up`; sect(angle, u) changes the radius (keels, flutes)"""
    C = np.asarray(C, float); n = len(C); ra = np.zeros(n) + ra; rb = ra if rb is None else np.zeros(n) + rb; t, N, S = frame(C, up); a = np.arange(k) / k * 2 * np.pi; A, I = np.meshgrid(a, np.arange(n)); u = I / (n - 1); q = sect(A, u) if sect else np.ones_like(A)
    V = C[I] + S[I] * (ra[I] * q * np.cos(A))[..., None] + N[I] * (rb[I] * q * np.sin(A))[..., None]; V = V.reshape(-1, 3); ix = np.arange(n * k).reshape(n, k); j = np.roll(ix, -1, 1); T = np.concatenate([np.stack([ix[:-1], j[:-1], ix[1:]], -1).reshape(-1, 3), np.stack([j[:-1], j[1:], ix[1:]], -1).reshape(-1, 3)]); K = np.repeat(C, k, 0); u, A = u.ravel(), A.ravel()
    if closed: e = n * k; V = np.vstack([V, C[:1], C[-1:]]); K = np.vstack([K, C[:1] + t[:1] * .001, C[-1:] - t[-1:] * .001]); T = np.vstack([T, *[(e, (i + 1) % k, i) for i in range(k)], *[(e + 1, (n - 1) * k + i, (n - 1) * k + (i + 1) % k) for i in range(k)]]); u = np.append(u, [0, 1]); A = np.append(A, [0, 0])
    side = T[:2 * (n - 1) * k]; T[:len(side)] = out(V, side, K)
    if closed: q = np.cross(V[T[-1, 1]] - V[T[-1, 0]], V[T[-1, 2]] - V[T[-1, 0]]) @ t[-1]; T[-k:] = T[-k:] if q > 0 else T[-k:][:, [0, 2, 1]]; q = np.cross(V[T[-2 * k, 1]] - V[T[-2 * k, 0]], V[T[-2 * k, 2]] - V[T[-2 * k, 0]]) @ t[0]; T[-2 * k:-k] = T[-2 * k:-k] if q < 0 else T[-2 * k:-k][:, [0, 2, 1]]
    return V, T, u, A
def horn(m, name, pts, col, tip, bone, rings=9, ring=.10, upto=.7, glow=0., k=14, n=60, keel=.12, up=(0, 1, 0), mat='horn', flat=1., mirror=False, dark=.55):
    """a horn through (x, y, z, r) points: ridges like tree rings that fade towards the tip, a keel along the front, colour from `col` to `tip`"""
    Q = spline(np.asarray(pts, float), n); u = np.linspace(0, 1, n + 1); w = np.clip((upto - u) / .25, 0, 1); saw = (u * rings / upto) % 1; r = np.maximum(Q[:, 3], .0012) * (1 + ring * w * (saw ** .7 - .55)); V, T, uu, A = sweep(Q[:, :3], r * flat, r, up, k, lambda a, u: 1 + keel * np.maximum(np.sin(a), 0) ** 6); C = lin(col)[None] * (1 - np.clip((uu - .45) / .5, 0, 1)[:, None]) + lin(tip)[None] * np.clip((uu - .45) / .5, 0, 1)[:, None]; sw = np.interp(uu, u, saw); ww = np.interp(uu, u, w); C = C * (1 - dark * ww * np.exp(-((sw - .02) / .16) ** 2))[:, None]
    e = np.clip((uu - .62) / .38, 0, 1) ** 1.5 * glow if glow else None; out_ = [m.mesh(name, V, T, C, mat, bone.replace('*', '.L') if mirror else bone, em=e, cull=None)]
    if mirror: out_.append(m.mesh(name, V * [-1, 1, 1], T[:, [0, 2, 1]], C, mat, bone.replace('*', '.R'), em=e, cull=None))
    return out_
def spikes(m, name, rows, col, bone, tip=None, mat='horn', k=8, n=9, flat=1., up=(0, 1, 0), glow=0., mirror=False):
    """many small horns in one part: rows of (base, direction, length, radius, bend)"""
    VV, TT, CC, EE, o = [], [], [], [], 0
    for b, d, L, r, bd in rows:
        d = unit(d); s = np.linspace(-.18, 1, n + 1); C = np.asarray(b, float) + np.outer(s * L, d) + np.outer(np.maximum(s, 0) ** 2 * L, np.asarray(bd, float)); rr = r * np.interp(s, [-.18, 0, .5, 1], [1.05, 1, .62, .05]); V, T, u, A = sweep(C, rr * flat, rr, up, k, lambda a, u: 1 + .15 * np.maximum(np.sin(a), 0) ** 4); VV.append(V); TT.append(T + o); o += len(V); q = np.clip((u - .35) / .65, 0, 1)[:, None]; CC.append(lin(col) * (.75 + .5 * q) if tip is None else lin(col) * (1 - q) + lin(tip) * q); EE.append(q[:, 0] ** 2 * glow)
    V, T, C, E = np.vstack(VV), np.vstack(TT), np.vstack(CC), np.concatenate(EE); q = [m.mesh(name, V, T, C, mat, bone.replace('*', '.L') if mirror else bone, em=E, cull=None)]
    if mirror: q.append(m.mesh(name, V * [-1, 1, 1], T[:, [0, 2, 1]], C, mat, bone.replace('*', '.R'), em=E, cull=None))
    return q
def lock(p, d, L, flow, seg=9, bend=.35, field=None, clear=.0):
    """one strand: starts at p along d, is pulled towards flow(point, share) and slides along the body"""
    P = [np.asarray(p, float)]; d = unit(d)
    for i in range(seg):
        w = np.asarray(flow(P[-1], (i + 1) / seg), float); d = unit(d * (1 - bend) + w * bend); q = P[-1] + d * L / seg
        if field is not None:
            for _ in range(2):
                e = field.d(q)[0] - clear
                if e < 0: q = q - field.grad(q)[0] * e
        d = unit(q - P[-1]); P.append(q)
    return np.array(P)
def locks(m, name, curves, width, thick, col, tip, bone, mat='hair', k=7, up=None, glow=0., vary=.22, seed=4, weights=None, shape=((0, .45), (.12, .9), (.45, 1), (.8, .62), (1, .05)), paint=None, n=12):
    """strands as flat, pointed ropes. curves = [points], width/thick one number or one per strand; weights(V) -> (first bones, second bones, weight) or one bone name"""
    rng = np.random.default_rng(seed); VV, TT, CC, EE, UU, o = [], [], [], [], [], 0; xs, ys = zip(*shape)
    for i, c in enumerate(curves):
        C = spline(c, n); s = np.linspace(0, 1, len(C)); q = np.interp(s, xs, ys); w, h = (np.broadcast_to(x, len(curves))[i] for x in (width, thick)); nrm = up[i] if up is not None else (0, 1, .3); V, T, u, A = sweep(C, w * q, h * np.maximum(q, .3 * (s < .9)), nrm, k, lambda a, u: 1 + .13 * np.cos(3 * a + i)); VV.append(V); TT.append(T + o); o += len(V); b = 1 + vary * (rng.random() * 2 - 1); g = np.clip((u - .25) / .75, 0, 1)[:, None] ** 1.3; CC.append((lin(col) * (1 - g) + lin(tip) * g) * b * (.55 + .45 * np.clip(u * 5, 0, 1))[:, None] * (.8 + .2 * np.maximum(np.sin(A), -.3))[:, None]); EE.append(g[:, 0] ** 2 * glow); UU.append(u)
    V, T = np.vstack(VV), np.vstack(TT); return m.mesh(name, V, T, np.vstack(CC), mat, weights(V) if weights else bone, paint, np.concatenate(EE), None, dict(u=np.concatenate(UU)))
def sail(A, B, billow, edge=.16, nu=16, nv=14, thick=.004, torn=(), n=None, fold=0.):
    """the skin between two fingers: A and B are curves from the wrist to the tips (same number of points). The free edge is drawn in like a bat's, `torn` = [(v, width, depth)] rips in it -> points, triangles, u (0 wrist, 1 edge), v (0..1 across)"""
    A, B = spline(A, nu), spline(B, nu); v = np.linspace(0, 1, nv + 1); V, uu, vv = [], [], []; mid = np.array([(A[-1] + B[-1]) / 2 - (A[0] + B[0]) / 2]); N = unit(np.cross(A[-1] - A[0], B[-1] - B[0])) if n is None else unit(n)
    for j, x in enumerate(v):
        end = 1 - edge * np.sin(np.pi * x) ** .8 - sum(d * max(0, 1 - abs(x - c) / w) for c, w, d in torn)
        for i in range(nu + 1): t = i / nu * end * nu; a = min(int(t), nu - 1); f = t - a; pa, pb = A[a] * (1 - f) + A[a + 1] * f, B[a] * (1 - f) + B[a + 1] * f; V.append(pa * (1 - x) + pb * x + N * (billow * np.sin(np.pi * x) * np.sin(np.pi * min(1, i / nu * end) * .75) + fold * np.sin(x * np.pi * 6) * i / nu)); uu.append(i / nu * end); vv.append(x)
    V = np.array(V); m_ = nu + 1; ix = np.arange(len(V)).reshape(nv + 1, m_); q = np.stack([ix[:-1, :-1], ix[1:, :-1], ix[1:, 1:], ix[:-1, 1:]], -1).reshape(-1, 4); T = np.vstack([q[:, [0, 1, 2]], q[:, [0, 2, 3]]]); from sculpt import smooth_normals; Nn = smooth_normals(V.astype(np.float32), T); s = 1 if (Nn.mean(0) @ N) > 0 else -1; k = len(V); W = np.vstack([V + Nn * thick, V - Nn * thick]); T2 = np.vstack([T, T[:, [0, 2, 1]] + k]); e = np.concatenate([ix[:, -1][:, None], ix[:, -1][:, None] + k], 1); R = np.vstack([np.stack([e[:-1, 0], e[1:, 0], e[1:, 1]], 1), np.stack([e[:-1, 0], e[1:, 1], e[:-1, 1]], 1)]); return W, np.vstack([T2, R[:, [0, 2, 1]] if s < 0 else R]), np.tile(uu, 2), np.tile(vv, 2)
def banner(path, w, folds=2.5, amp=.018, thick=.005, nx=26, ny=40, hem=None, side=(1, 0, 0), grow=.4, ph=0.):
    """hanging cloth along `path` (top to bottom), w(u) = half width. hem(x) = how much is missing at the lower edge at x in -1..1 -> points, triangles, x (-1..1), u (0 top .. 1 hem)"""
    P = spline(path, ny); S = unit(side); t, N, _ = frame(P, np.cross(S, unit(P[-1] - P[0]))); V, xx, uu = [], [], []
    for i in range(nx + 1):
        x = i / nx * 2 - 1; end = 1 - (hem(x) if hem else 0)
        for j in range(ny + 1): u = j / ny * end; f = u * ny; a = min(int(f), ny - 1); g = f - a; c = P[a] * (1 - g) + P[a + 1] * g; V.append(c + S * x * w(u) + N[a] * amp * (grow + (1 - grow) * u) * np.sin(folds * np.pi * x + ph + .9 * np.sin(u * 3.1))); xx.append(x); uu.append(u)
    V = np.array(V); ix = np.arange(len(V)).reshape(nx + 1, ny + 1); q = np.stack([ix[:-1, :-1], ix[1:, :-1], ix[1:, 1:], ix[:-1, 1:]], -1).reshape(-1, 4); T = np.vstack([q[:, [0, 1, 2]], q[:, [0, 2, 3]]]); from sculpt import smooth_normals; Nn = smooth_normals(V.astype(np.float32), T); k = len(V); W = np.vstack([V + Nn * thick, V - Nn * thick]); T2 = [T, T[:, [0, 2, 1]] + k]
    for e, flip in ((ix[:, -1], 0), (ix[:, 0], 1), (ix[0], 0), (ix[-1], 1)): a, b = e[:-1], e[1:]; R = np.vstack([np.stack([a, b, b + k], 1), np.stack([a, b + k, a + k], 1)]); T2.append(R[:, [0, 2, 1]] if flip else R)
    return W, np.vstack(T2), np.tile(xx, 2), np.tile(uu, 2)
def cracks(P, size, seed=3, warp=.25):
    """0 on the seams of a pattern like cooled lava, larger inside the slabs (in metres)"""
    from scipy.spatial import cKDTree
    P = np.asarray(P, float); Q = P + warp * size * np.stack([np.sin(P[:, 1] / size * 1.7 + P[:, 2] / size), np.sin(P[:, 2] / size * 1.9 + P[:, 0] / size), np.sin(P[:, 0] / size * 1.6 + P[:, 1] / size)], 1); lo, hi = Q.min(0) - size, Q.max(0) + size; g = [np.arange(lo[i], hi[i] + size, size) for i in range(3)]; S = np.stack(np.meshgrid(*g, indexing='ij'), -1).reshape(-1, 3); S = S + np.random.default_rng(seed).uniform(-.46, .46, S.shape) * size; d, _ = cKDTree(S).query(Q, 2); return (d[:, 1] - d[:, 0]) / 2
def mitten(m, h, haft, mat='iron', col='#50545f', trim='gold', tcol='#a37c3a', paint=None, tpaint=None, t=.0065, off=.0025, step=.0036, guard=True, fingers=True):
    """a gauntlet for a hand that holds something: three plates on every finger that slide over each other (fingers=False: broad bands across all four), a plate on the back of the hand, a guard over the knuckles, two plates on the thumb.
    Everything is cut out of shells round the real hand, so nothing sticks out and nothing sinks in. Lengths are for a hand of size 1"""
    from body import grid
    sd, S = h.side, h.size; P, A = np.asarray(haft[0], float), unit(haft[1]); V = h.part.V.astype(float); T = h.part.T; seg = h.seg; f4 = (seg != 1) & (h.V0[:, 0] > -.03); fT = T[f4[T].all(1)]; tT = T[(seg == 1)[T].all(1)]; F, Ft = grid(V, fT, .0032 * S, 3.0), grid(V, tT, .0028 * S, 1.8)
    B = {(i, j): h.bone(i, j) for i in range(1, 6) for j in (1, 2, 3)}; mean = lambda j, k: np.mean([B[i, j][k] for i in (2, 3, 4, 5)], 0); mcp, pip, dip, tip = mean(1, 0), mean(2, 0), mean(3, 0), mean(3, 1); q = mcp - P; e1 = unit(q - A * (q @ A)); e2 = np.cross(A, e1); ang = lambda p: np.degrees(np.arctan2((p - P) @ e2, (p - P) @ e1)) % 360
    if ang(pip) > 180: e2 = -e2
    R = np.column_stack([e2, np.cross(e1, e2), e1]); an = [ang(x) for x in (pip, dip, tip)]; r = np.mean([B[i, 1][3] for i in (2, 3, 4)]); al = [(B[i, 1][0] - P) @ A for i in (2, 5)]; hi, lo = max(al) + r * 1.05, min(al) - r * 1.05; ends = lambda g=0.: Cut().keep('plane', A, P + A * (hi + g)).keep('plane', -A, P + A * (lo - g))
    W = h.wrist; d = unit(mcp - W); L = np.linalg.norm(mcp - W); up = unit(np.mean([B[i, 1][2] for i in (2, 3, 4, 5)], 0)); up = unit(up - d * (up @ d)); hb = f'hand.{sd}'; own = lambda n: n if n in m.bi else hb; p = m.part('mitten' + sd, h=step * S, mat=mat, col=col, bone=hb, rigid=True, paint=paint); g = m.part('mittenTrim' + sd, h=step * S * .92, mat=trim, col=tcol, bone=hb, rigid=True, paint=tpaint)
    def sheet(c, o, w=0.): plate(p, F, o * S, t * S, c, rnd=.0012 * S); w and rim(g, F, o * S, t * S, c, w=w * S, rise=.0014 * S, rnd=.0012 * S)
    wedge_ = lambda a, b: Cut().keep('wedge', P, (a + b) / 2, (b - a) / 2, R=R)
    fw = [(4, an[0] + 9, off + .0064), (an[0] - 3, an[1] + 9, off + .0032), (an[1] - 3, min(an[2] + 4, an[1] + 78), off)]
    if fingers:  # each finger in its own armour, a dark gap between it and the next: that is what makes a fist out of a box
        ax = {i: np.mean([(B[i, j][k] - P) @ A for j, k in ((1, 1), (2, 1), (3, 0))]) for i in (2, 3, 4, 5)}; f = m.part('fingers' + sd, h=step * S * .74, mat=mat, col=col, bone=hb, rigid=True, paint=paint)
        for i in (2, 3, 4, 5):
            tri_ = T[(seg == i)[T].all(1)]; Fi = grid(V, tri_, .0024 * S, 1.3, .03); an_ = [ang(B[i, 2][0]), ang(B[i, 3][0]), ang(B[i, 3][1])]; lim = Cut()
            for q in (i - 1, i + 1):
                if q in ax: s_ = np.sign(ax[q] - ax[i]); lim = lim.keep('plane', A * s_, P + A * ((ax[i] + ax[q]) / 2 - s_ * .0010 * S))
            for a, b, o in ((4, an_[0] + 7, off + .0040), (an_[0] - 4, an_[1] + 7, off + .0019), (an_[1] - 4, min(an_[2] + 3, an_[1] + 78), off - .0003)): c = wedge_(a, b); c.q += lim.q; plate(f, Fi, o * S, t * .72 * S, c, rnd=.0010 * S)
            for j in (2, 3): a, b, u, r_ = B[i, j]; k_ = 1. if j == 2 else .82; f.ellipsoid(a + u * r_ * (.62 + .1 * k_), (r_ * .80 * k_, r_ * .78 * k_, r_ * .80 * k_), k=.0016 * S)
    else:
        for i, (a, b, o) in enumerate(fw): c = wedge_(a, b); c.q += ends().q; sheet(c, o)
    back = Cut().keep('plane', -d, W + d * L * .02).keep('plane', d, mcp + d * r * .55).keep('plane', -up, W + (mcp - W) * .5 - up * r * .15); back.q += ends(r * .1).q; sheet(back, off + .0050, .0042)
    if guard: c = Cut().keep('plane', -d, mcp - d * r * 1.15).keep('plane', d, mcp + d * r * 1.15).keep('plane', -up, mcp - up * r * .1); c.q += ends(r * .12).q; sheet(c, off + .0118, .0044); [g.sphere(B[i, 1][0] + unit(B[i, 1][2] + d * .8) * (B[i, 1][3] + (off + .0150) * S), .0050 * S) for i in (2, 3, 4, 5)]
    for j, o in ((2, off + .0028), (3, off + .0006)): a, b, u, r_ = B[1, j]; dd = unit(b - a); c = Cut().keep('plane', -dd, a - dd * r_ * .35).keep('plane', dd, b + dd * r_ * (.25 if j == 2 else .9)).keep('plane', -u, a - u * r_ * .15); plate(p, Ft, o * S, t * S, c, rnd=.0012 * S, bone=own(f'thumb.{sd}'))
    return p, g
