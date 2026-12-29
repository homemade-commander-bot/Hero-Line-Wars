"""Briarfang Wolf - a pack hunter that sleeps in the rose thickets and brings the thicket along. T1 horde unit.
Soup, eye, lid and ear are the workshop for beasts: locks of fur, feathers, fangs and claws as finished pieces with clean points. Harpy and wyvern borrow them."""
from sculpt import *
from extra import Frame, fade, hug, nz, unit

class Soup:
    """many small finished pieces in one mesh. Each has its own bone and colour; paint(v) finds v.u (0 at the root, 1 at the tip) and v.id (number of the piece). both=True makes a left and a right one ('bone*')"""
    def __init__(s, m): s.m, s.V, s.T, s.C, s.B, s.U, s.I, s.n, s.k = m, [], [], [], [], [], [], 0, 0
    def add(s, V, T, col, bone, u=0., tip=None, o=None, both=False, to=None):
        """to = (second bone, weight per point); o = a point inside, tells the outer side of every triangle"""
        V, T = np.asarray(V, float), np.asarray(T, int); n = len(V); u = np.zeros(n) + u; C = lin(col) if isinstance(col, str) else np.asarray(col, float); C = np.tile(C, (n, 1)) if C.ndim == 1 else C
        if tip is not None: C = fade(C, lin(tip), u)
        a, b, c = (V[T[:, i]] - (V.mean(0) if o is None else np.asarray(o, float)) for i in range(3)); T = T[:, [0, 2, 1]] if (a * np.cross(b, c)).sum() < 0 else T
        for sg, e in ((1, '.L'), (-1, '.R')) if both else ((1, ''),):
            ix = lambda q: s.m.bi[q.replace('*', e)]; s.V.append(V * [sg, 1, 1]); s.T.append((T if sg > 0 else T[:, [0, 2, 1]]) + s.n); s.C.append(C); s.U.append(u); s.I.append(np.full(n, s.k)); b2, w = to or (bone, 0.)
            s.B.append(np.column_stack([np.full(n, ix(bone)), np.full(n, ix(b2)), np.zeros(n) + w])); s.n += n; s.k += 1
        return s
    def horn(s, pts, bone, col, tip=None, k=5, n=None, flat=1., side=(1, 0, 0), root=False, **o):
        """tooth, claw, thorn, vine: rings of k points along (x, y, z, r), ending in one point. flat squashes it across `side`"""
        P = np.asarray(pts, float); P = spline(P, n) if n else P; C, r = P[:, :3], P[:, 3]; t = unit(np.gradient(C, axis=0)[0]) if len(C) < 3 else None; t = np.array([unit(q) for q in np.gradient(C, axis=0)]); sd = np.tile(np.asarray(side, float), (len(C), 1)); S = sd - t * (sd * t).sum(1)[:, None]; S /= np.linalg.norm(S, axis=1, keepdims=True) + 1e-9; N = np.cross(t, S)
        a = 2 * np.pi * (np.arange(k) + .5) / k; m = len(C) - 1; V = [C[i] + r[i] * (S[i] * np.cos(q) + N[i] * flat * np.sin(q)) for i in range(m) for q in a] + [C[-1]]; u = [i / m for i in range(m) for _ in a] + [1.]
        T = [x for i in range(m - 1) for j in range(k) for x in ((i * k + j, i * k + (j + 1) % k, (i + 1) * k + j), (i * k + (j + 1) % k, (i + 1) * k + (j + 1) % k, (i + 1) * k + j))] + [((m - 1) * k + j, (m - 1) * k + (j + 1) % k, m * k) for j in range(k)]
        if root: V.append(C[0]); u.append(0.); T += [(len(V) - 1, (j + 1) % k, j) for j in range(k)]
        return s.add(V, T, col, bone, np.array(u), tip, C[0], **o)
    def lock(s, pts, N, w, th, bone, col, tip=None, at=(0, .38, .72, 1), wide=(.7, 1., .66, 0), **o):
        """a lock of fur: flat below, a ridge along the top (towards N), one clean point"""
        P = spline(np.asarray(pts, float), 24); at = np.asarray(at, float); C = np.column_stack([np.interp(at * 24, np.arange(25), P[:, i]) for i in range(3)]); t = np.array([unit(q) for q in np.gradient(C, axis=0)]); N = np.asarray(N, float); N = np.tile(N, (len(C), 1)) if N.ndim == 1 else N
        N = N - t * (N * t).sum(1)[:, None]; N /= np.linalg.norm(N, axis=1, keepdims=True) + 1e-9; S = np.cross(N, t); q = np.asarray(wide, float)[:, None]; m = len(C) - 1; A, M, B = C + S * q * w, C + N * q * th, C - S * q * w; V = np.concatenate([np.stack([A[:m], M[:m], B[:m]], 1).reshape(-1, 3), C[-1:]]); u = np.concatenate([np.repeat(at[:m], 3), [1.]])
        T = [x for i in range(m - 1) for j in range(3) for x in ((i * 3 + j, i * 3 + (j + 1) % 3, i * 3 + 3 + j), (i * 3 + (j + 1) % 3, i * 3 + 3 + (j + 1) % 3, i * 3 + 3 + j))] + [(m * 3 - 3 + j, m * 3 - 3 + (j + 1) % 3, m * 3) for j in range(3)]
        return s.add(V, T, col, bone, u, tip, C[0] + (C[1] - C[0]) * .3 + N[0] * th * .2, **o)
    def ear(s, base, Y, Z, L, w, bone, back, inner, notch=0., cup=.42, **o):
        """a pointed ear: a hollow front (towards Z) and a rounded back that share one clean rim"""
        Y = unit(Y); Z = unit(np.asarray(Z, float) - Y * (np.asarray(Z, float) @ Y)); X = np.cross(Y, Z); base = np.asarray(base, float); V, C, T, u = [], [], [], []; rows = ((0, .78), (.28, 1.), (.55, .8), (.8, .43)); cb, ci = lin(back), lin(inner)
        for f, hw in rows:
            for q in (-1, -.5, 0, .5, 1): V.append(base + Y * L * f + X * w * (hw * q - (notch * w * 6 if q == 1 and f == .55 else 0)) - Z * w * cup * (1 - q * q) * hw - Z * L * .12 * f * f); C.append(cb * .7 if abs(q) == 1 else ci * (.55 if q == 0 or f == 0 else 1)); u.append(f)
        for f, hw in rows:
            for q in (-.5, 0, .5): V.append(base + Y * L * f + X * w * hw * q - Z * (w * (cup + .24) * (1 - q * q) * hw + .006) - Z * L * .12 * f * f); C.append(cb); u.append(f)
        V.append(base + Y * L - Z * L * .13); C.append(cb * .6); u.append(1.); bk = lambda i, j: i * 5 + j if j in (0, 4) else 20 + i * 3 + j - 1
        for i in range(3):
            for j in range(4): T += [(i * 5 + j, i * 5 + j + 1, i * 5 + 5 + j), (i * 5 + j + 1, i * 5 + 6 + j, i * 5 + 5 + j), (bk(i, j), bk(i + 1, j), bk(i, j + 1)), (bk(i, j + 1), bk(i + 1, j), bk(i + 1, j + 1))]
        for j in range(4): T += [(15 + j, 16 + j, 32), (bk(3, j + 1), bk(3, j), 32)]
        return s.add(V, T, np.array(C), bone, np.array(u), None, base - Z * w * (cup + .1) + Y * L * .3, **o)
    def put(s, name, mat, paint=None, cull=.012, em=None, ao=0.):
        V, T, B = np.concatenate(s.V), np.concatenate(s.T), np.concatenate(s.B); a, b, c = V[T[:, 0]], V[T[:, 1]], V[T[:, 2]]; T = T[np.linalg.norm(np.cross(b - a, c - a), axis=1) > 1e-10]
        def go(v): v.ao[:] = np.maximum(v.ao, ao); paint and paint(v)
        return s.m.mesh(name, V, T, np.concatenate(s.C), mat, (B[:, 0], B[:, 1], B[:, 2]), go, em, cull, dict(u=np.concatenate(s.U), id=np.concatenate(s.I)))

def _aim(gaze): ya, pi = np.radians(gaze[0]), np.radians(gaze[1]); f = np.array([np.sin(ya) * np.cos(pi), np.sin(pi), np.cos(ya) * np.cos(pi)]); sx = unit(np.cross([0, 1, 0], f)); return f, sx, np.cross(f, sx)
def eye(m, c, r, gaze, iris, iris2, glow=1.5, pupil=.36, slit=0., white='#2b1210', size=.8, K=14, bone='head', name='eye', glint=1.):
    """the kit's eyeball with a quarter of its triangles, for animals: burning iris, dark rim, pupil round (slit=0) or a cat's (slit .7)"""
    f, sx, sy = _aim(gaze); c = np.asarray(c, float); a1 = np.arcsin(size); ap = a1 * pupil; hi, lo, wh, dk = lin(iris), lin(iris2), lin(white), lin('#07060a'); V, C, E = [c + r * f], [dk], [0.]
    R = [(ap * .97, dk, 0), (ap * 1.03, lo, .7), (ap * .45 + a1 * .55, hi, 1), (a1 * .92, hi * .6, .6), (a1 * .97, dk, 0), (a1 * 1.25, wh, 0), (1.62, wh * .5, 0)]
    for a, col, em in R:
        for k in range(K): u = 2 * np.pi * k / K; q = 1 / np.hypot(np.cos(u) / (1 - .78 * slit), np.sin(u) / (1 + .75 * slit)) if slit and a < ap * 1.1 else 1.; b = min(a * q, a1 * .9) if a < ap * 1.1 else a; V.append(c + r * (f * np.cos(b) + (sx * np.cos(u) + sy * np.sin(u)) * np.sin(b))); C.append(col * (1 - .3 * max(0, np.sin(u)) * (em > 0))); E.append(em * glow)
    T = [(0, 1 + k, 1 + (k + 1) % K) for k in range(K)] + [x for i in range(len(R) - 1) for k in range(K) for x in ((1 + i * K + k, 1 + (i + 1) * K + k, 1 + i * K + (k + 1) % K), (1 + i * K + (k + 1) % K, 1 + (i + 1) * K + k, 1 + (i + 1) * K + (k + 1) % K))]
    def lit(v): v.ao[:] = 1; v.cur[:] = 0; v.em[:] += np.where(v.em > 0, 0, .08)
    m.mesh(name, V, T, np.array(C), 'eye', bone, lit, em=np.array(E), cull=None)
    if glint: d = unit(f + sx * .3 * size + sy * .42 * size); p = unit(np.cross(d, [0, 1, 0])); w = np.cross(p, d); m.mesh('glint', [c + r * 1.015 * d] + [c + r * (1.012 * d + .15 * glint * (p * np.cos(t) + w * np.sin(t))) for t in np.linspace(0, 2 * np.pi, 7)[:-1]], [(0, 1 + (i + 1) % 6, 1 + i) for i in range(6)], '#dfe6f2', 'glow', bone, cull=None)
def lid(m, c, r, gaze, bone, col, cut=14, tilt=0., low=False, mat='skin', thick=.12, rim='#170c0c', name='lid', W=9):
    """a lid lying on the ball, ending `cut` degrees above the line of sight (low: below). tilt slants it: the eye scowls"""
    f, sx, sy = _aim(gaze); t = np.radians(tilt); sx, sy = sx * np.cos(t) + sy * np.sin(t), sy * np.cos(t) - sx * np.sin(t); sy = -sy if low else sy; c = np.asarray(c, float); rows = [(cut + 2, 1.01), (cut - 1, 1 + thick * .7), (cut + 9, 1 + thick * 1.15), (cut + 38, 1 + thick), (cut + 76, 1 + thick * .2)]
    V = np.array([c + r * (k * (1 - e) + (1 + thick * .5) * e) * ((f * np.cos(a) + sy * np.sin(a)) * np.cos(p) + sx * np.sin(p)) for th, k in rows for a in (np.radians(th),) for p in np.radians(np.linspace(-90, 90, W)) for e in (abs(np.sin(p)) ** 6,)]); n = len(rows)
    T = np.array([q for i in range(n - 1) for j in range(W - 1) for q in ((i * W + j, (i + 1) * W + j, i * W + j + 1), (i * W + j + 1, (i + 1) * W + j, (i + 1) * W + j + 1))]); g = np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]]); T = T[:, [0, 2, 1]] if (g * (V[T].mean(1) - c)).sum() < 0 else T; C = np.tile(lin(col), (len(V), 1)); C[:2 * W] = lin(rim)
    m.mesh(name, V, T, C, mat, bone, lambda v: v.ao.__setitem__(slice(None), np.maximum(v.ao, .45)), cull=None)

FUR, DARK, PALE, MANE, VINE, THORN, BLOOM, TEAM = '#4b4c57', '#1b1a22', '#9b9ba3', '#a9a8ab', '#3f5a1c', '#e0c98e', '#8b3fd0', '#a8a8a8'
HC, HK = np.array([0, .97, .565]), 1.32
hd = lambda x, y, z: tuple(HC + HK * np.array([x, y, z]))

def make():
    B = {
        'root': (None, (0, 0, 0)), 'hips': ('root', (0, .76, -.44)), 'spine': ('hips', (0, .80, -.2)), 'chest': ('spine', (0, .78, .06)),
        'neck': ('chest', (0, .88, .3)), 'head': ('neck', (0, .95, .56)), 'jaw': ('head', (0, .88, .6)), 'ear*': ('head', (.085, 1.06, .54)), 'mane': ('neck', (0, .9, .3)),
        'legFU*': ('chest', (.15, .7, .18)), 'legFL*': ('legFU*', (.18, .43, .08)), 'footF*': ('legFL*', (.18, .13, .16)),
        'legU*': ('hips', (.13, .7, -.42)), 'legL*': ('legU*', (.17, .46, -.3)), 'foot*': ('legL*', (.165, .25, -.53)),
        'tail1': ('hips', (0, .84, -.6)), 'tail2': ('tail1', (0, .8, -.82)), 'tail3': ('tail2', (0, .74, -1.04)), 'cloth': ('chest', (0, .95, .02)),
    }
    m = Model('wolf', B, 1.2, bounds=((-.65, -.05, -1.45), (.65, 1.45, 1.2)), info={'tip': {'jaw': [0, .88, .98]}, 'mouth': [0, .9, .95]})
    mix = lambda v, c, w: v.col.__setitem__(slice(None), fade(v.col, lin(c), w))

    # ================================================================ body: a deep chest, a hungry waist, haunches like springs
    def coat(v):
        n = nz(v, 11); v.col[:] *= (.78 + .4 * n)[:, None]; mix(v, DARK, np.clip(v.nrm[:, 1] * 1.3 - .45, 0, .8) * np.clip(1.2 - np.abs(v.x) * 7, 0, 1)); mix(v, PALE, np.clip(-v.nrm[:, 1] * 1.1 - .1, 0, .62) * (v.y > .42)); mix(v, DARK, np.clip((.34 - v.y) * 3.4, 0, .86)); mix(v, '#15141a', np.clip(.5 - v.ao, 0, .5))
    b = m.part('body', h=.05, mat='fur', col=FUR, k=.09, paint=coat, disp=('strands', .012, 12))
    b.ellipsoid((0, .74, .13), (.18, .24, .26), bone='chest'); b.ellipsoid((.105, .76, .15), (.105, .19, .14), rot=(14, 0, 0), bone='chest', mirror=True, k=.06); b.ellipsoid((0, .785, -.17), (.14, .145, .25), bone='spine', k=.12); b.ellipsoid((0, .775, -.43), (.145, .165, .19), bone='hips', k=.1); b.ellipsoid((.09, .71, -.42), (.09, .17, .155), rot=(-12, 0, 0), bone='hips', mirror=True, k=.05)
    b.capsule((0, .82, .2), (0, .93, .48), .17, .125, bone='neck', k=.08); b.tube([(0, .84, -.56, .062), (0, .81, -.8, .082), (0, .74, -1.02, .078), (0, .665, -1.2, .03)], bone='tail1', n=9, k=.05); b.sphere((0, .775, -.93), .075, bone='tail2', k=.05); b.sphere((0, .7, -1.11), .058, bone='tail3', k=.05)

    L = m.part('legs', h=.036, mat='fur', col=FUR, k=.05, mirror=True, paint=coat, disp=('strands', .007, 17))
    L.ellipsoid((.142, .62, .15), (.085, .18, .115), rot=(18, 0, 0), bone='legFU*'); L.capsule((.165, .53, .11), (.182, .42, .08), .075, .06, bone='legFU*'); L.capsule((.182, .43, .08), (.181, .15, .155), .062, .042, bone='legFL*'); L.ellipsoid((.186, .36, .11), (.054, .1, .055), bone='legFL*'); L.capsule((.18, .14, .16), (.18, .07, .2), .044, .05, bone='footF*', k=.03)
    L.ellipsoid((.142, .61, -.385), (.088, .19, .15), rot=(-14, 0, 0), bone='legU*'); L.capsule((.168, .49, -.31), (.166, .275, -.52), .07, .04, bone='legL*'); L.ellipsoid((.168, .4, -.42), (.052, .09, .06), rot=(42, 0, 0), bone='legL*'); L.capsule((.165, .262, -.545), (.165, .085, -.475), .041, .042, bone='foot*', k=.025)

    # ================================================================ paws: four toes, four claws
    P = m.part('paws', h=.0245, mat='fur', col='#33333d', k=.014, mirror=True, paint=lambda v: (coat(v), mix(v, '#0e0d12', np.clip(-v.cur * 2.6 - .1, 0, .85)))); cl = Soup(m)
    for bn, x, y, z, s in (('footF*', .18, .048, .225, 1.), ('foot*', .165, .046, -.43, .9)):
        P.ellipsoid((x, y + .008, z), (.066 * s, .052, .075 * s), bone=bn, k=.03)
        for dx, dz in ((-.056, .058), (-.02, .092), (.02, .094), (.057, .062)): q = (x + dx * s, y - .006, z + dz * s); P.ellipsoid(q, (.0245 * s, .038, .042 * s), rot=(0, dx * 260, 0), bone=bn, k=.008); cl.horn([(q[0], .05, q[2] + .026 * s, .0135), (q[0] + dx * .1, .05, q[2] + .055 * s, .0105), (q[0] + dx * .2, .012, q[2] + .085 * s, .001)], bn, '#54493c', '#17130f', k=4, both=True)

    # ================================================================ head: a wedge with a heavy brow, lips drawn back
    def face(v):
        q = (v.pos - HC) / HK; x, y, z = np.abs(q[:, 0]), q[:, 1], q[:, 2]; g = lambda c, r: np.exp(-(((np.column_stack([x, y, z]) - np.array(c)) / r) ** 2).sum(1)); v.col[:] *= (.8 + .36 * nz(v, 24))[:, None]
        mix(v, DARK, np.clip(v.nrm[:, 1] * 1.6 - .35, 0, .82) * np.clip(1.5 - x / .036, 0, 1)); mix(v, PALE, np.clip((.012 - y) * 26, 0, .85) * np.clip(1.1 - v.nrm[:, 1], 0, 1) * (z < .29)); mix(v, PALE, .75 * g((.03, .075, .1), .022)); mix(v, '#0c0a0e', .95 * g((.058, .034, .105), .036)); mix(v, '#0c0a0e', .8 * g((.03, .012, .13), .024))
        mix(v, '#3a1012', np.clip(-v.nrm[:, 1] * 3 - 1.6, 0, 1) * (z > .06) * (x < .05) * (y < -.02))
    H = m.part('head', h=.0205, mat='fur', col=FUR, k=.032, bone='head', paint=face, disp=('strands', .0035, 34)); F = Frame(H, HC, k=HK)
    F.ellipsoid((0, .026, -.03), (.096, .08, .108)); F.ellipsoid((0, .05, .045), (.066, .036, .062)); F.ellipsoid((.066, -.022, .012), (.046, .058, .07), mirror=True); F.ellipsoid((.07, .0, .072), (.028, .021, .045), rot=(0, 28, 0), mirror=True, k=.025)
    F.tube([(0, .006, .07, .064), (0, -.002, .14, .05), (0, -.006, .21, .043), (0, -.008, .278, .037)], n=9); F.capsule((0, .037, .1), (0, .024, .27), .018, .015, k=.018); F.ellipsoid((.0235, -.026, .25), (.0235, .024, .05), mirror=True, k=.014)
    F.capsule((.017, .05, .122), (.086, .088, .04), .02, .025, mirror=True, k=.016); F.ellipsoid((.06, .034, .108), (.034, .022, .03), rot=(0, 28, -20), op='sub', k=.01, mirror=True); F.box((0, -.088, .22), (.1, .042, .15), op='sub', k=.006, rnd=.004)
    N = m.part('nose', h=.0145, mat='eye', col='#17131a', bone='head', k=.008); F = Frame(N, HC, k=HK); F.ellipsoid((0, .008, .302), (.027, .018, .02)); F.ellipsoid((.013, -.002, .304), (.0145, .015, .017), mirror=True); F.ellipsoid((.0165, .0, .322), (.0065, .006, .011), op='sub', k=.003, mirror=True)
    J = m.part('jawm', h=.0235, mat='fur', col=PALE, k=.024, bone='jaw', disp=('strands', .003, 34), paint=lambda v: (v.col.__imul__((.66 + .4 * nz(v, 24))[:, None]), mix(v, '#4a1216', np.clip(v.nrm[:, 1] * 3 - 1.6, 0, 1)))); F = Frame(J, HC, k=HK)
    F.tube([(0, -.074, .0, .04), (0, -.086, .1, .034), (0, -.085, .19, .028), (0, -.077, .262, .021)], n=8); F.capsule((.056, -.056, .02), (.024, -.075, .2), .026, .019, mirror=True); F.box((0, -.03, .2), (.1, .026, .2), op='sub', k=.005, rnd=.003)
    # lips and gums as rolled edges, so that the border between fur and mouth is one clean line
    lp = Soup(m); gu = Soup(m); U = [(.064, -.044, .07), (.056, -.045, .13), (.05, -.043, .185), (.046, -.036, .235), (.041, -.026, .262), (.031, -.034, .29), (.014, -.041, .306), (0, -.043, .311)]; D = [(.058, -.056, .07), (.05, -.058, .13), (.043, -.058, .19), (.036, -.057, .235), (.026, -.054, .27), (.012, -.053, .285), (0, -.053, .288)]
    ring = lambda Q: np.array([hd(*p) for p in Q] + [hd(-p[0], p[1], p[2]) for p in Q[-2::-1]])
    for Q, bn, dy, r in ((U, 'head', -.008, .0085), (D, 'jaw', .006, .0075)):
        P0 = ring(Q); lp.horn(np.column_stack([P0, np.full(len(P0), r * HK)]), bn, '#120d10', k=4, flat=1.25, side=(0, 0, 1), o=None) if False else None
        for S_, col, sc, dd, rr in ((lp, '#130e11', 1., 0., r), (gu, '#7d2a2c', .9, dy, r * .9)):
            C = P0 * [sc, 1, 1] + [0, dd * HK, 0]; K = len(C); t = np.array([unit(q) for q in np.gradient(C, axis=0)]); O = np.array([unit(np.cross(q, [0, 1, 0])) for q in t]); O = np.where((O * (C - np.array(hd(0, 0, .1))) * [1, 0, 1]).sum(1)[:, None] < 0, -O, O); up = np.array([0, 1, 0]); e = np.minimum(1, np.minimum(np.arange(K), np.arange(K)[::-1]) * .5 + .25)[:, None]
            V = np.stack([C + O * rr * HK * e, C + up * rr * HK * e, C - O * rr * HK * e, C - up * rr * HK * e], 1).reshape(-1, 3); T = [x for i in range(K - 1) for j in range(4) for x in ((i * 4 + j, i * 4 + (j + 1) % 4, i * 4 + 4 + j), (i * 4 + (j + 1) % 4, i * 4 + 4 + (j + 1) % 4, i * 4 + 4 + j))]
            tri = np.array(T); a, b_, c_ = V[tri[:, 0]], V[tri[:, 1]], V[tri[:, 2]]; ctr = C[tri[:, 0] // 4]; sgn = (np.cross(b_ - a, c_ - a) * ((a + b_ + c_) / 3 - ctr)).sum(); S_.V.append(V); S_.T.append((tri if sgn > 0 else tri[:, [0, 2, 1]]) + S_.n); S_.C.append(np.tile(lin(col), (len(V), 1))); S_.U.append(np.zeros(len(V))); S_.I.append(np.full(len(V), S_.k)); S_.B.append(np.column_stack([np.full(len(V), m.bi[bn])] * 2 + [np.zeros(len(V))])); S_.n += len(V); S_.k += 1
    lp.put('lips', 'eye', cull=None); gu.put('gums', 'flesh', cull=None); tg = Soup(m); tg.horn([(*hd(0, -.052, .06), .026 * HK), (*hd(0, -.047, .15), .025 * HK), (*hd(0, -.044, .225), .022 * HK), (*hd(0, -.052, .272), .012 * HK), (*hd(0, -.058, .28), .002)], 'jaw', '#7a2a30', '#b0565a', k=6, flat=.32); tg.put('tongue', 'flesh', cull=None)
    th = Soup(m); tooth = lambda x, y, z, dy, r, bn, dx=0., dz=0., fl=1.: th.horn([(*hd(x, y, z), r * HK), (*hd(x + dx * .7, y + dy * .5, z + dz * 1.2), r * .8 * HK), (*hd(x + dx, y + dy, z), .001)], bn, '#a98a55', '#efe6cc', k=5, flat=fl, both=True)
    tooth(.036, -.034, .256, -.074, .0118, 'head', .004, .008); tooth(.0295, -.052, .272, .062, .0102, 'jaw', .008, .005)                                    # the four that matter
    for x, z, l, r in ((.0065, .302, .02, .0062), (.0185, .297, .024, .0066), (.0445, .216, .025, .0088), (.0485, .182, .032, .0108), (.0535, .143, .029, .0112)): tooth(x, -.046, z, -l, r, 'head', fl=.8)
    for x, z, l, r in ((.006, .281, .014, .0052), (.0165, .277, .016, .0056), (.036, .232, .021, .0078), (.041, .198, .025, .0092), (.046, .16, .023, .0098)): tooth(x, -.055, z, l, r, 'jaw', fl=.8)
    th.put('teeth', 'bone', cull=None, ao=.55)
    for sg, s in ((1, 'L'), (-1, 'R')): c = np.array(hd(.0585 * sg, .0355, .0985)); G_ = (25 * sg, -5); eye(m, c, .0335, G_, '#ff4a18', '#7a0c08', 2.3, pupil=.34, name='eye' + s); lid(m, c, .0335, G_, 'head', '#1d1b22', 13, -21 * sg, mat='fur'); lid(m, c, .0335, G_, 'head', '#241f26', 25, -12 * sg, True, mat='fur')

    # ================================================================ fur in locks: brows, cheeks, ears, the ruff far too big for him, hackles, brush
    def hairs(v): v.col[:] *= (.8 + .34 * nz(v, 9) + .12 * np.sin(v.id * 2.4))[:, None]; mix(v, DARK, np.clip(.62 - v.u * 1.5, 0, .62)); mix(v, '#15141a', np.clip(.42 - v.ao, 0, .42))
    fl = Soup(m); f = lambda P, N, w, t, c, tip, bn='head', **o: fl.lock([hd(*p) for p in P], N, w * HK, t * HK, bn, c, tip, both=True, **o)
    f([(.012, .06, .135), (.05, .088, .118), (.112, .126, .05)], (0, .5, 1), .0185, .016, '#15141a', '#2c2b34'); f([(.05, .08, .1), (.085, .112, .055), (.115, .165, -.02)], (.3, .6, 1), .018, .014, DARK, '#33323c')
    for i, (y, L_) in enumerate(((.03, .1), (-.005, .115), (-.04, .11), (-.07, .09))): f([(.082, y, .03 - .012 * i), (.082 + L_ * .55, y - .02 - .006 * i, .0 - .01 * i), (.082 + L_, y - .055 - .02 * i, -.05 - .015 * i)], (.8, .3, .7), .025, .015, '#5b5b66', '#b5b4b8')
    for x, z in ((.0, .19), (.022, .13), (.03, .06)): f([(x, -.105, z), (x * 1.3, -.135, z - .02), (x * 1.5, -.165, z - .055)], (0, -.5, 1), .02, .013, '#6d6c76', '#b5b4b8', 'jaw')
    er = Soup(m)
    for sg, s in ((1, 'L'), (-1, 'R')): bs = np.array([.092 * sg, 1.075, .535]); er.ear(bs, (.3 * sg, .95, -.1), (.42 * sg, .12, 1), .235, .064, 'ear.' + s, '#2a2932', '#6d3f42', notch=.0 if sg > 0 else -.05); [fl.lock([bs + [x * sg, .01, .0], bs + [(x + .008) * sg, .06, .018], bs + [(x + .022) * sg, .13, .0]], (.3 * sg, 0, 1), .017, .009, 'ear.' + s, '#77757c', '#c4c2c4') for x in (-.022, .014)]
    er.put('ears', 'fur', cull=None)
    M = m.part('mane', h=.07, mat='fur', col='#4a4952', k=.05, bone='mane', paint=coat, disp=('strands', .012, 12)); M.ellipsoid((0, .9, .25), (.225, .245, .2))
    for n, z0, y0, R0, R1, dz, ph, w, t in ((11, .455, .925, .13, .285, .12, 0, .058, .03), (12, .36, .9, .19, .43, .21, .5, .078, .038), (10, .23, .89, .2, .43, .31, 0, .088, .04)):
        for i in range(n):
            a = 2 * np.pi * (i + ph) / n; ra = np.array([np.sin(a), np.cos(a), 0]); q = R1 * (1 + .12 * np.sin(i * 2.4 + z0 * 9) + .1 * max(0, np.cos(a))) * (.86 if np.cos(a) < -.6 else 1); C = np.array([0, y0, z0]); up = .04 if np.cos(a) < -.3 else 0
            fl.lock([C + ra * R0 + [0, 0, .02], C + ra * (R0 * .42 + q * .62) + [0, up * .5, -dz * .3], C + ra * q + [0, up, -dz]], ra * .55 + np.array([0, 0, .85]), w, t, 'mane', '#6f6d76', '#c6c4c4')
    for z, L_ in ((.2, .2), (.08, .17), (-.04, .14)): fl.lock([(0, .97, z), (0, 1.03 + L_ * .3, z - .06), (0, .99 + L_, z - .2)], (0, .7, 1), .04, .03, 'chest' if z > 0 else 'spine', DARK, '#5b5a66')
    for k, (z, y, r, L_, bn) in enumerate(((-.74, .815, .07, .2, 'tail1'), (-.9, .785, .075, .23, 'tail2'), (-1.04, .735, .068, .24, 'tail3'))):
        for i in range(5): a = 2 * np.pi * (i + .5 * k) / 5; ra = np.array([np.sin(a), np.cos(a), 0]); C = np.array([0, y, z]); fl.lock([C + ra * r * .7, C + ra * r * 1.75 + [0, -.03, -L_ * .45], C + ra * r * 1.15 + [0, -.1, -L_]], ra + np.array([0, 0, .25]), .062, .036, bn, '#3d3d48' if np.cos(a) > 0 else '#6a6972', DARK if np.cos(a) > -.2 else '#a5a4aa')
    fl.lock([(0, .7, -1.08), (0, .66, -1.22), (0, .585, -1.4)], (0, 1, .3), .07, .05, 'tail3', '#33323c', DARK)
    for y, z, dz, bn in ((.47, .03, -.09, 'legFU*'), (.4, .035, -.075, 'legFL*'), (.3, -.565, -.075, 'legL*'), (.52, -.49, -.09, 'legU*')): fl.lock([(.175, y + .05, z + .02), (.182, y, z - .015), (.185, y - .06, z + dz)], (.2, .3, -1), .034, .022, bn, '#45454f', '#2a2932', both=True)
    for z, bn in ((.02, 'chest'), (-.1, 'spine')): fl.lock([(.07, .56 + (z < 0) * .05, z + .03), (.075, .52 + (z < 0) * .05, z - .04), (.06, .47 + (z < 0) * .06, z - .12)], (1, -.3, .2), .045, .024, bn, '#77767f', '#a5a4aa', both=True)
    fl.put('locks', 'fur', hairs)

    # ================================================================ the owner's cloth: a saddle blanket with a dagged hem, a girth, an iron ring
    ZS = np.linspace(.12, -.43, 9); AS = np.linspace(-1, 1, 13); G = []
    for i, z in enumerate(ZS):
        e = 98 + (13 if i % 2 else -5) - 6 * abs(i - 4) / 4
        for q in AS: a = np.radians(q * e); d = np.array([np.sin(a), np.cos(a), 0]); G.append((np.array([0, .75, z]) + d * .5, -d, .02 + .02 * q * q))
    G = np.array([hug(b, [p], d, o)[0] for p, d, o in G]).reshape(9, 13, 3); I = G.copy(); ctr = np.array([0, .75, 0]); O = G * [1, 1, 0] - ctr; O /= np.linalg.norm(O, axis=2, keepdims=True); G = G + O * .012; rim = [(0, j) for j in range(13)] + [(i, 12) for i in range(1, 9)] + [(8, j) for j in range(11, -1, -1)] + [(i, 0) for i in range(7, 0, -1)]
    V = np.concatenate([G.reshape(-1, 3), np.array([I[p] - O[p] * .004 for p in rim])]); T = [x for i in range(8) for j in range(12) for x in ((i * 13 + j, i * 13 + j + 1, i * 13 + 13 + j), (i * 13 + j + 1, i * 13 + 14 + j, i * 13 + 13 + j))]; o1 = len(G.reshape(-1, 3)); R = len(rim); T2 = [x for k in range(R) for a, b_ in ((rim[k], rim[(k + 1) % R]),) for x in ((a[0] * 13 + a[1], o1 + k, b_[0] * 13 + b_[1]), (b_[0] * 13 + b_[1], o1 + k, o1 + (k + 1) % R))]
    cn = np.cross(V[T[0][1]] - V[T[0][0]], V[T[0][2]] - V[T[0][0]]) @ (V[T[0][0]] - ctr) > 0; T = np.array(T) if cn else np.array(T)[:, [0, 2, 1]]; T2 = np.array(T2); A = V[T2[:, 0]]; mid = V[:o1].mean(0); k = (np.cross(V[T2[:, 1]] - A, V[T2[:, 2]] - A) * (A - mid)).sum(1) < 0; T2[k] = T2[k][:, [0, 2, 1]]
    w = np.clip((-.06 - V[:, 2]) / .22, 0, 1); rag = lambda v: v.col.__imul__((.82 + .3 * nz(v, 13) - .12 * (np.abs(np.sin(v.z * 24)) < .25))[:, None])
    m.mesh('blanket', V, np.vstack([T, T2]), TEAM, 'team', (np.full(len(V), m.bi['cloth']), np.full(len(V), m.bi['spine']), w), rag, cull=None)
    hm = Soup(m)
    for sd in (0, 12):
        Q = spline(np.array([G[i, sd] + O[i, sd] * .006 for i in range(9)]), 24); E = np.array([unit(q) for q in np.gradient(Q, axis=0)])
        for i in range(24): a, b_ = Q[i], Q[i + 1]; hm.horn([(*(a - E[i] * .006), .0125), (*b_, .0125), (*(b_ + E[i + 1] * .004), .001)], 'cloth' if a[2] > -.17 else 'spine', '#b59a5c', k=4) if i % 2 == 0 else None
    gi = [np.array([0, .72, -.02]) + .5 * np.array([np.sin(a), np.cos(a), 0]) for a in np.radians(np.linspace(80, 280, 12))]; gi = [hug(b, [p], np.array([0, .72, -.02]) - p, .006)[0] for p in gi]; hm.horn(np.column_stack([gi, np.full(12, .021)]), 'chest', '#4a2f1c', k=4, flat=1, side=(0, 0, 1)); hm.put('stitch', 'leather', cull=None)

    # ================================================================ briar: one long bramble round the ruff and down the back, still in flower
    vn, tn, lf, bl = Soup(m), Soup(m), Soup(m), Soup(m); path = spline([(-.26, .62, .44), (-.37, .84, .4), (-.29, 1.13, .36), (.02, 1.262, .3), (.31, 1.13, .3), (.385, .86, .38), (.27, .62, .42)], 24); back = spline([(.24, 1.17, .16), (.03, 1.13, -.02), (-.12, 1.02, -.16), (-.1, 1.0, -.32), (.08, .985, -.46), (.12, .87, -.6)], 20)
    wob = lambda P, a: P + a * np.column_stack([np.sin(np.arange(len(P)) * 1.9), np.cos(np.arange(len(P)) * 2.3), np.sin(np.arange(len(P)) * 1.3 + 1)]); path, back = wob(path, .009), wob(back, .007); bb = lambda z: 'mane' if z > .1 else 'chest' if z > -.06 else 'spine' if z > -.4 else 'hips'
    vn.horn(np.column_stack([path, np.linspace(.031, .022, 25)]), 'mane', '#4a5a22', '#5d4a26', k=5)
    for i in range(0, 20, 2): vn.horn(np.column_stack([back[i:i + 3], [.027, .026, .024]][0:1] + [np.array([.027, .026, .024])[:len(back[i:i + 3])]]) if len(back[i:i + 3]) == 3 else np.column_stack([back[-3:], [.024, .02, .004]]), bb(back[i][2]), '#44561f', k=5)
    for Q, bn, C0, st in ((path, 'mane', .9, range(1, 24, 2)), (back, None, .76, range(2, 20, 3))):
        for i in st: p = Q[i]; t = unit(Q[min(i + 1, len(Q) - 1)] - Q[i - 1]); d = unit(p - np.array([0, C0, p[2] - (.12 if bn else 0)])); d = unit(d + np.cross(t, d) * (.5 if i % 4 < 2 else -.5)); L_ = .1 if i % 3 else .125; tn.horn([(*(p + d * .012), .021), (*(p + d * L_ * .5 + t * .008), .0115), (*(p + d * L_ + t * .034), .001)], bn or bb(p[2]), '#8a5a34', THORN, k=4)
    def leaf(p, d, up, L_, bn): d = unit(d); up = unit(np.asarray(up, float) - d * (np.asarray(up, float) @ d)); s_ = np.cross(d, up); V = [p, p + d * L_ * .45 + s_ * L_ * .32 + up * L_ * .1, p + d * L_, p + d * L_ * .45 - s_ * L_ * .32 + up * L_ * .1, p + d * L_ * .5, p + d * L_ * .5 - up * .008]; lf.add(V, [(0, 1, 4), (1, 2, 4), (2, 3, 4), (3, 0, 4), (0, 5, 1), (1, 5, 2), (2, 5, 3), (3, 5, 0)], np.array([lin(c) for c in ('#2f4714', '#5d7d2a', '#7f9a3a', '#5d7d2a', '#3b5718', '#33491a')]), bn, o=p + d * L_ * .5 - up * .004)
    for i, sd in ((4, 1), (9, -1), (14, 1), (20, -1)): p = path[i]; ra = unit(p - np.array([0, .9, .3])); leaf(p, ra * .7 + np.array([.3 * sd, .1, .8]), ra + np.array([0, .4, .3]), .12, 'mane'); leaf(p, ra * .6 + np.array([-.6 * sd, .3, -.5]), ra + np.array([0, .4, .3]), .1, 'mane')
    leaf(back[9], (-.8, .3, .4), (0, 1, 0), .11, 'spine'); leaf(back[14], (.7, .3, -.4), (0, 1, 0), .1, 'spine')
    def thistle(p, d, r, bn):  # green cup in scales, violet brush
        p, d = np.asarray(p, float), unit(d); s_ = unit(np.cross(d, [.2, .1, 1])); q_ = np.cross(d, s_); at = lambda a, R_, h: p + d * h * r + (s_ * np.cos(a) + q_ * np.sin(a)) * R_ * r; A = 2 * np.pi * np.arange(9) / 9
        rr = [(.25, -.95), (.62, -.7), (.66, -.25), (.5, .02)]; V = [at(a, R_, h) for R_, h in rr for a in A] + [p - d * r]; T = [x for i in range(3) for j in range(9) for x in ((i * 9 + j, i * 9 + (j + 1) % 9, i * 9 + 9 + j), (i * 9 + (j + 1) % 9, i * 9 + 9 + (j + 1) % 9, i * 9 + 9 + j))] + [(36, (j + 1) % 9, j) for j in range(9)]; bl.add(V, T, np.concatenate([np.tile(lin(c), (9, 1)) for c in ('#3f5a1c', '#5d7d2c', '#4a6622', '#2c4012')] + [lin('#3f5a1c')[None]]), bn, o=p - d * r * .4)
        rr = [(.5, -.02), (.86, .5), (.7, .82)]; V = [at(a, R_, h) for R_, h in rr for a in A] + [p + d * r * .95]; T = [x for i in range(2) for j in range(9) for x in ((i * 9 + j, i * 9 + (j + 1) % 9, i * 9 + 9 + j), (i * 9 + (j + 1) % 9, i * 9 + 9 + (j + 1) % 9, i * 9 + 9 + j))] + [(18 + j, 18 + (j + 1) % 9, 27) for j in range(9)]; bl.add(V, T, np.concatenate([np.tile(lin(c), (9, 1)) for c in ('#4a1f78', '#8b3fd0', '#b06ae6')] + [lin('#e0a8ff')[None]]), bn, o=p + d * r * .4)
        for j in range(9): a = A[j] + .35; bl.horn([(*at(a, .62, .2), r * .2), (*at(a, 1.0, .72), r * .12), (*at(a, 1.12, 1.12), .001)], bn, '#7a33ba', '#cf90ff', k=3)
    thistle((.29, 1.2, .3), (.62, .72, .25), .112, 'mane'); thistle((-.36, 1.06, .38), (-.8, .45, .4), .105, 'mane'); thistle((-.12, 1.07, -.23), (-.35, .9, -.1), .092, 'spine')
    vn.put('briar', 'wood', lambda v: v.col.__imul__((.75 + .4 * nz(v, 30))[:, None]), cull=.02); tn.put('thorns', 'horn', cull=None); lf.put('leaves', 'leaf', cull=None); bl.put('blooms', 'leaf', cull=None, ao=.4); cl.put('claws', 'horn', cull=None)
    return m
