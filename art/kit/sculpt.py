"""Sculpt kit: describe a character as shapes on bones, get a rigged, shaded, game-ready mesh.
Axes: +Y up, character FACES +Z, character's LEFT is +X. Units are metres. See art/README.md."""
import ctypes, json, os, subprocess, sys, time
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
SRC, LIB = os.path.join(HERE, 'sculpt.c'), os.path.join(HERE, 'libsculpt.so')
if not os.path.exists(LIB) or os.path.getmtime(LIB) < os.path.getmtime(SRC):
    subprocess.check_call(['gcc', '-O3', '-march=native', '-ffast-math', '-fopenmp', '-shared', '-fPIC', '-o', LIB + '.tmp', SRC, '-lm'])
    os.replace(LIB + '.tmp', LIB)
_lib = ctypes.CDLL(LIB)
MATS = json.load(open(os.path.join(HERE, 'materials.json')))['list']
MAT_ID = {m['n']: i for i, m in enumerate(MATS)}

F, I = ctypes.c_float, ctypes.c_int
class Node(ctypes.Structure):
    _fields_ = [('type', I), ('op', I), ('mirror', I), ('bone', I), ('boneM', I), ('mat', I), ('rigid', I), ('poly', I), ('npoly', I), ('dispType', I),
                ('k', F), ('rnd', F), ('shell', F), ('scale', F), ('dispAmp', F), ('dispFreq', F), ('M', F * 12), ('p', F * 12), ('col', F * 3), ('lo', F * 3), ('hi', F * 3)]
class PartRef(ctypes.Structure):
    _fields_ = [('first', I), ('count', I), ('lo', F * 3), ('hi', F * 3), ('noAO', I)]
assert _lib.nodeSize() == ctypes.sizeof(Node) and _lib.partSize() == ctypes.sizeof(PartRef)
T = dict(sphere=0, ellipsoid=1, box=2, capsule=3, cyl=4, cone=5, torus=6, extrude=7, revolve=8, tube=9, plane=10, skirt=11, gbegin=12, gend=13, wedge=14, vol=15)
OPS = dict(add=0, sadd=1, sub=2, ssub=3, clip=4, sclip=5)
DISP = dict(lump=1, ridge=2, plates=3, dents=4, strands=5, rings=6, chisel=7)

def lin(c):
    """'#rrggbb' or (r,g,b) sRGB 0..1 -> linear"""
    if isinstance(c, str):
        c = c.lstrip('#'); c = [int(c[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    c = np.asarray(c, float)
    return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)

def rotm(r):
    """degrees; applied X then Y then Z"""
    x, y, z = np.radians(r)
    cx, sx, cy, sy, cz, sz = np.cos(x), np.sin(x), np.cos(y), np.sin(y), np.cos(z), np.sin(z)
    X = np.array([[1, 0, 0], [0, cx, -sx], [0, sx, cx]]); Y = np.array([[cy, 0, sy], [0, 1, 0], [-sy, 0, cy]]); Z = np.array([[cz, -sz, 0], [sz, cz, 0], [0, 0, 1]])
    return Z @ Y @ X

def spline(pts, n):
    """Catmull-Rom through control points (any width)"""
    P = np.asarray(pts, float)
    if len(P) == 2: return P[0] + (P[1] - P[0]) * np.linspace(0, 1, n + 1)[:, None]
    P = np.vstack([2 * P[0] - P[1], P, 2 * P[-1] - P[-2]])
    out, m = [], len(P) - 3
    for t in np.linspace(0, m, n + 1):
        i = min(int(t), m - 1); u = t - i; a, b, c, d = P[i:i + 4]
        out.append(0.5 * (2 * b + (c - a) * u + (2 * a - 5 * b + 4 * c - d) * u * u + (3 * b - a - 3 * c + d) * u ** 3))
    return np.array(out)

class Part:
    def __init__(s, model, name, h, defaults, noAO, sharp, paint, em):
        s.m, s.name, s.h, s.d, s.noAO, s.sharp, s.paint, s.em = model, name, h, defaults, noAO, sharp, paint, em
        s.nodes = []
    # ---- core
    def _add(s, typ, params, at=(0, 0, 0), R=None, rot=None, scale=1.0, **o):
        d = {**s.d, **o}
        n = Node(); n.type = T[typ]
        op = d.get('op', 'add'); k = float(d.get('k', 0) or 0)
        if k > 0 and op in ('add', 'sub', 'clip'): op = 's' + op
        if k <= 0 and op in ('sadd', 'ssub', 'sclip'): op = op[1:]
        n.op, n.k = OPS[op], k
        n.mirror = 1 if d.get('mirror') else 0
        b = d.get('bone')
        n.bone, n.boneM = s.m._bone(b, bool(n.mirror)) if b else (-1, -1)
        n.mat = MAT_ID[d.get('mat', 'skin')]; n.rigid = 1 if d.get('rigid') else 0
        sh = float(d.get('shell', 0)); n.rnd, n.shell, n.scale = float(d.get('rnd', 0)), max(sh, s.h * 1.7) if sh > 0 else 0, float(scale)  # shells thinner than the mesh spacing get holes
        if d.get('disp'):
            t, a, f = d['disp']; n.dispType, n.dispAmp, n.dispFreq = DISP[t], a, f
        A = np.eye(3) if R is None else np.asarray(R)
        if rot is not None: A = rotm(rot) @ A
        Mi = A.T / scale; tr = -Mi @ np.asarray(at, float)
        n.M[:] = [*Mi[0], tr[0], *Mi[1], tr[1], *Mi[2], tr[2]]
        for i, v in enumerate(params): n.p[i] = float(v)
        n.col[:] = [float(v) for v in lin(d.get('col', '#888888'))]
        s.nodes.append(n); return n
    def _pool(s, arr):
        a = np.asarray(arr, np.float32).ravel(); off = len(s.m.pool); s.m.pool.extend(a.tolist()); return off
    # ---- shapes
    def sphere(s, at, r, **o): return s._add('sphere', [r], at, **o)
    def ellipsoid(s, at, r, **o): return s._add('ellipsoid', r, at, **o)
    def box(s, at, half, taper=(0, 0), rnd=0.01, **o):
        h = [max(max(v, s.h * 0.85) - rnd, 1e-3) for v in half]; return s._add('box', [*h, *taper], at, rnd=rnd, **o)
    def capsule(s, a, b, r1, r2=None, fx=1, fz=1, side=(1, 0, 0), **o):
        """round cone a->b. fx/fz squash the cross-section along `side` / the other axis"""
        a, b = np.asarray(a, float), np.asarray(b, float); y = b - a; L = np.linalg.norm(y); y = y / max(L, 1e-9)
        x = np.asarray(side, float); x = x - y * (x @ y)
        if np.linalg.norm(x) < 1e-3: x = np.cross(y, [0, 0, 1.0]); 
        if np.linalg.norm(x) < 1e-3: x = np.array([1.0, 0, 0])
        x /= np.linalg.norm(x); z = np.cross(x, y)
        return s._add('capsule', [r1, r2 if r2 is not None else r1, L, fx, fz], a, R=np.column_stack([x, y, z]), **o)
    def cyl(s, at, r, half, ez=1, rnd=0.006, **o): return s._add('cyl', [max(r - rnd, 1e-3), max(half - rnd, 1e-3), ez], at, rnd=rnd, **o)
    def cone(s, at, r1, r2, half, ez=1, rnd=0.004, **o): return s._add('cone', [r1, r2, half, ez], at, rnd=rnd, **o)
    def torus(s, at, R, r, ry=1, ez=1, **o): return s._add('torus', [R, r, ry, ez], at, **o)
    def extrude(s, poly, half, at=(0, 0, 0), bevel=0, ridge=0, curve=0, **o):
        """2D outline (local XY) pushed +-half along local Z. bevel>0 grinds edges like a blade"""
        P = spline(list(poly) + [poly[0]], curve)[:-1] if curve else np.asarray(poly, float); half = max(half, s.h * 0.85)
        if bevel: ridge = max(ridge, s.h * 0.95)  # an edge thinner than the mesh spacing would crumble
        n = s._add('extrude', [half, bevel, ridge], at, **o); n.poly, n.npoly = s._pool(P), len(P); return n
    def revolve(s, prof, at=(0, 0, 0), ez=1, curve=0, **o):
        """outline of (radius, y) points spun around local Y"""
        P = spline(prof, curve) if curve else np.asarray(prof, float)
        n = s._add('revolve', [ez], at, **o); n.poly, n.npoly = s._pool(P), len(P); return n
    def tube(s, pts, flat=1, side=(1, 0, 0), n=None, at=(0, 0, 0), **o):
        """smooth tapered tube through (x,y,z,r) points. flat>1 widens it along `side` (one vector or one per point)"""
        P = np.asarray(pts, float); sd = np.asarray(side, float)
        if sd.ndim == 1: sd = np.tile(sd, (len(P), 1))
        n = n or max(6, 5 * (len(P) - 1)); Q = spline(np.hstack([P, sd]), n)
        Q[:, 3] = np.maximum(Q[:, 3], 1e-3); Q[:, 4:7] /= np.linalg.norm(Q[:, 4:7], axis=1, keepdims=True) + 1e-9
        nd = s._add('tube', [flat], at, **o); nd.poly, nd.npoly = s._pool(Q), len(Q); return nd
    def skirt(s, at, rt, rb, H, thick=0.014, folds=9, amp=0.03, ex=1, ez=1, arc=None, pow=1.0, hem=0, **o):
        """hanging cloth: radius rt at the top to rb after H metres. arc=(centre deg from +Z toward +X, half-width deg)"""
        c, w = (np.radians(arc[0]), np.radians(arc[1])) if arc else (0, 4); thick = max(thick, s.h * 0.95)
        return s._add('skirt', [rt, rb, H, thick, folds, amp, ex, ez, c, w, pow, hem], at, **o)
    def plane(s, normal, at, **o):
        """half-space BEHIND a plane through point `at` with the given normal: op='clip' keeps that side, op='sub' removes it.
        keep everything above y=1 -> plane((0,-1,0), (0,1,0), op='clip')"""
        v = np.asarray(normal, float); v /= np.linalg.norm(v); at = (0, at, 0) if np.isscalar(at) else at; return s._add('plane', [*v, float(v @ np.asarray(at, float))], **o)
    def wedge(s, at, centre, half, **o): return s._add('wedge', [np.radians(centre), np.radians(half)], at, **o)
    def vol(s, field, off=0., **o):
        """a body (Body.field) as a shape, grown by `off`. shell=t makes a plate of it whose outer face lies `off` above the flesh"""
        if 'at_pool' not in field: field['at_pool'] = len(s.m.pool); s.m.pool.extend(field['data'].ravel().tolist())
        n = s._add('vol', [*field['n'], *field['lo'], field['cell'], off, field.get('whole', 0)], **o); n.poly, n.npoly = field['at_pool'], 0; return n
    def group(s, op='add', k=0, rnd=0, shell=0): return _Group(s, op, k, rnd, shell)
    # ---- helpers
    def ring(s, at, R, count, fn, start=0, ez=1, arc=360):
        """call fn(position, angle_deg) for `count` spots around a circle"""
        for i in range(count):
            a = np.radians(start + arc * i / count); fn((at[0] + R * np.sin(a), at[1], at[2] + R * ez * np.cos(a)), np.degrees(a))

class MeshPart:
    """a finished surface instead of shapes (heads and hands from human.py, eyeballs). V points, T triangles, col one colour or one per point, bones = (first, second, weight of the second)"""
    def __init__(s, model, name, V, T, col, mat, bones, paint, em, cull, extra):
        s.m, s.name, s.V, s.T, s.paint, s.em, s.cull, s.extra = model, name, np.asarray(V, np.float32), np.asarray(T, np.int32), paint, em, cull, extra or {}
        n = len(s.V); c = np.asarray(lin(col) if isinstance(col, str) else col, np.float32); s.col = np.tile(c, (n, 1)) if c.ndim == 1 else c.copy(); s.mat = np.full(n, MAT_ID[mat], np.float32) if isinstance(mat, str) else np.asarray(mat, np.float32)
        b0, b1, w = bones if not isinstance(bones, str) else (bones, bones, 0); ix = lambda b: np.full(n, model.bi[b], np.float32) if isinstance(b, str) else np.asarray(b, np.float32); s.b0, s.b1, s.w = ix(b0), ix(b1), np.zeros(n, np.float32) + np.asarray(w, np.float32)

def smooth_normals(V, T):
    a, b, c = V[T[:, 0]], V[T[:, 1]], V[T[:, 2]]; N = np.zeros_like(V, dtype=np.float64); n = np.cross(b - a, c - a); n /= np.linalg.norm(n, axis=1, keepdims=True) + 1e-20
    for i, (p, q, r) in enumerate(((a, b, c), (b, c, a), (c, a, b))): u, v = q - p, r - p; w = np.arccos(np.clip((u * v).sum(1) / (np.linalg.norm(u, axis=1) * np.linalg.norm(v, axis=1) + 1e-20), -1, 1)); np.add.at(N, T[:, i], n * w[:, None])
    return (N / (np.linalg.norm(N, axis=1, keepdims=True) + 1e-20)).astype(np.float32)
def bend(V, T, N):
    """1 / radius at every point: + on edges, - in creases"""
    e = np.unique(np.sort(np.vstack([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]]), 1), axis=0); n = len(V); dg = np.maximum(np.bincount(e.ravel(), minlength=n), 1); d = V[e[:, 1]] - V[e[:, 0]]; L = (d * d).sum(1); q = np.zeros((n, 3)); s = np.zeros(n)
    np.add.at(q, e[:, 0], d); np.add.at(q, e[:, 1], -d); np.add.at(s, e[:, 0], L); np.add.at(s, e[:, 1], L); return -2 * ((q / dg[:, None]) * N).sum(1) / (s / dg + 1e-12)
def occlusion(P, N, soup, reach, dirs=72):
    """how much sky each point sees, measured with rays against all triangles of the figure"""
    from embreex import rtcore_scene as rs; from embreex.mesh_construction import TriangleMesh
    sc = rs.EmbreeScene(); TriangleMesh(sc, soup.astype(np.float32)); k = np.arange(dirs); u = (k + .5) / dirs; ph = k * 2.399963; r = np.sqrt(u); D = np.stack([r * np.cos(ph), r * np.sin(ph), np.sqrt(1 - u)], 1)
    a = np.where(np.abs(N[:, 1:2]) < .9, [[0, 1, 0]], [[1, 0, 0]]); t = np.cross(a, N); t /= np.linalg.norm(t, axis=1, keepdims=True) + 1e-12; b = np.cross(N, t); o = np.zeros(len(P)); tot = np.zeros(len(P))
    for d in D: w = t * d[0] + b * d[1] + N * d[2]; h = sc.run((P + N * .0025).astype(np.float32), w.astype(np.float32), dists=np.full(len(P), reach, np.float32), query='DISTANCE'); v = np.clip(h / reach, 0, 1) ** .6; sky = .45 + .55 * np.clip(w[:, 1] * .5 + .5, 0, 1); o += v * sky; tot += sky
    return (o / tot).astype(np.float32)

class _Group:
    def __init__(g, p, op, k, rnd, shell): g.p, g.a = p, (op, k, rnd, shell)
    def __enter__(g):
        op, k, rnd, shell = g.a; g.p._add('gbegin', [], op=op, k=k, bone=None, rnd=0, shell=0, disp=None); return g.p
    def __exit__(g, *e): op, k, rnd, shell = g.a; g.p._add('gend', [], op='add', k=0, bone=None, rnd=rnd, shell=shell, disp=None)

class Model:
    def __init__(s, name, bones, height, bounds=None, ao=0.42, info=None, fine=1., twist=None):
        """fine = how much closer the points lie than every part's h says. twist = arms with a bone more above and below the elbow, so that a turned hand turns the forearm with it (champions)"""
        s.name, s.height, s.info, s.ao, s.fine, s.twist = name, height, info or {}, ao, fine, fine > 1 if twist is None else twist
        s.bn, s.bi, s.pool, s.parts, s.meshes = [], {}, [], [], []
        s.bounds = bounds or ((-1.7, -0.3, -1.6), (1.7, height + 0.9, 1.6))
        for k, (par, pos) in bones.items():
            if k.endswith('*'):
                for sd, sg in (('.L', 1), ('.R', -1)):
                    p = par[:-1] + sd if par and par.endswith('*') else par
                    s._mk(k[:-1] + sd, p, (pos[0] * sg, pos[1], pos[2]))
            else: s._mk(k, par, pos)
        assert len(s.bn) <= 64, 'max 64 bones'
    def _mk(s, n, par, pos): s.bi[n] = len(s.bn); s.bn.append((n, s.bi[par] if par else -1, tuple(float(v) for v in pos)))
    def place(s, b, pos): i = s.bi[b]; s.bn[i] = (b, s.bn[i][1], tuple(float(v) for v in pos))
    def _bone(s, b, mirror):
        if b.endswith('*'):
            assert mirror, f"bone '{b}' needs mirror=True"; return s.bi[b[:-1] + '.L'], s.bi[b[:-1] + '.R']
        return s.bi[b], s.bi[b]
    def part(s, name, h=0.028, noAO=False, sharp=0.05, paint=None, em=None, hidden=False, **defaults):
        """h = vertex spacing in metres (detail!). hidden = starts inside another part and comes out in a clip: keep its buried triangles. defaults apply to every shape in the part: bone, mat, col, k, mirror, rigid..."""
        p = Part(s, name, h, defaults, noAO, sharp, paint, em); p.hidden = hidden; p.ghost = False; s.parts.append(p); return p

    def mesh(s, name, V, T, col='#888888', mat='skin', bones='head', paint=None, em=None, cull=.012, extra=None):
        """add a finished surface. cull = triangles deeper than this inside sculpted parts are dropped (None keeps all). extra = arrays per point that paint(v) finds as v.<name>"""
        p = MeshPart(s, name, V, T, col, mat, bones, paint, em, cull, extra); s.meshes.append(p); return p
    def body(s, v, b):
        """the parts of the body that hands must not enter: ellipsoids round trunk and head, balls along the limbs. [[bone, centre, radii]...]"""
        out = []; at = {n: np.array(q) for n, _, q in s.bn}; kid = {'armU': 'armL', 'legU': 'legL'}
        for n in ('hips', 'spine', 'chest', 'head', 'clav.L', 'clav.R'):
            if n not in s.bi: continue
            q = v[b == s.bi[n]]
            if len(q) < 60: continue
            lo, hi = np.percentile(q, 9, axis=0), np.percentile(q, 91, axis=0); r = (hi - lo) / 2 * 1.08; r[1] = max(r[1], .72 * min(r[0], r[2])); out.append([n, *[round(float(x), 3) for x in (*(lo + hi) / 2, *r)]])
        for l, k in kid.items():
            for sd in '.L', '.R':
                if l + sd not in s.bi: continue
                a, c = at[l + sd], at[k + sd]; d = c - a; q = v[b == s.bi[l + sd]]
                if len(q) < 40: continue
                t = ((q - a) @ d) / (d @ d); r = np.linalg.norm(q - a - np.clip(t, 0, 1)[:, None] * d, axis=1)
                for f in (.12, .5, .86): w = np.abs(t - f) < .3; R = min(float(np.percentile(r[w], 62)), .088 * s.height) if w.sum() > 12 else 0; out += [[l + sd, *[round(float(x), 3) for x in (*(a + d * f), R, R, R)]]] if R > .02 else []
        return out
    def arms(s, v, A, rep):
        """two bones more in every arm. twU follows the upper arm but never rolls (what is near the shoulder hangs on it), twL rolls with the hand (what is near the wrist does): a turned hand no longer wrings the wrist"""
        at = {n: np.array(q) for n, _, q in s.bn}; ss = lambda x, a, b: (lambda k: k * k * (3 - 2 * k))(np.clip((x - a) / (b - a), 0, 1)); b0, b1, w = A[:, 9], A[:, 10], A[:, 11]
        for sd in ('.L', '.R'):
            if any(n + sd not in s.bi for n in ('armU', 'armL', 'hand')): continue
            for up, dn, tw, par, r in (('armU', 'armL', 'twU', s.bn[s.bi['armU' + sd]][1], (.12, .80)), ('armL', 'hand', 'twL', s.bi['armL' + sd], (.10, .82))):
                p0, p1 = at[up + sd], at[dn + sd]; ax = p1 - p0; t = ((v - p0) @ ax) / (ax @ ax); own = s.bi[up + sd]; s._mk(tw + sd, s.bn[par][0], p0); me = s.bi[tw + sd]; near, far = (me, own) if up == 'armU' else (own, me); k = ss(t, *r); i = 0
                for _, n, rigid in rep:
                    q = slice(i, i + n); i += n
                    if rigid: m = (b0[q] == own); z = m & (A[q, 12] > 0); b = near if m.any() and np.median(t[q][z if z.any() else m]) < .48 else far; B0, B1 = b0[q], b1[q]; B1[B1 == own] = b; B0[m] = b; continue
                    a, b, c, kk = b0[q].copy(), b1[q].copy(), w[q].copy(), k[q]; h0, h1 = a == own, b == own; alone = (h0 & ((c < .07) | h1)) | (h1 & ~h0 & (c > .43) & (c < 0)); mix = h0 & alone; sw = kk > .5
                    b0[q] = np.where(mix, np.where(sw, far, near), np.where(h0, np.where(sw, far, near), a)); b1[q] = np.where(mix, np.where(sw, near, far), np.where(h1, np.where(sw, far, near), b)); w[q] = np.where(mix, np.where(sw, 1 - kk, kk), c)   # (the 64 bones of sculpt.c are counted before this)
    def stand_in(s, name='ghost', **defaults):
        """shapes that nobody sees: they stand for a finished surface wherever the sculpted parts ask what is near them (shading, buried triangles)"""
        p = s.part(name, h=.03, **{'bone': 'head', **defaults}); p.ghost = True; return p
    def build(s, out, quality=1.0, aoDirs=26, verbose=True):
        t0 = time.time(); whole = bool(s.twist); quality *= s.fine; nodes = [n for p in s.parts for n in p.nodes]
        N = (Node * len(nodes))(*nodes); P = (PartRef * len(s.parts))(); f = 0
        pool = np.asarray(s.pool or [0], np.float32); pp = pool.ctypes.data_as(ctypes.POINTER(F))
        lo, hi = map(np.asarray, s.bounds)
        g = max((hi - lo).max() / 56, 0.05); ax = [np.arange(lo[i], hi[i] + g, g) for i in range(3)]
        G = np.stack(np.meshgrid(*ax, indexing='ij'), -1).reshape(-1, 3).astype(np.float32); D = np.empty(len(G), np.float32)
        for i, p in enumerate(s.parts):
            P[i].first, P[i].count, P[i].noAO = f, len(p.nodes), int(p.noAO)
            _lib.evalMany(ctypes.byref(N, f * ctypes.sizeof(Node)), len(p.nodes), pp, G.ctypes.data_as(ctypes.POINTER(F)), len(G), D.ctypes.data_as(ctypes.POINTER(F)))
            q = G[D < g * 1.8]
            if not len(q): raise ValueError(f"part '{p.name}' is empty or outside the model bounds {s.bounds}")
            a, b = q.min(0) - g, q.max(0) + g
            for j in range(3): P[i].lo[j], P[i].hi[j] = a[j], b[j]
            f += len(p.nodes)
        maxV, maxT = 400000, 800000
        V, Tr = np.empty((maxV, 3), np.float32), np.empty((maxT, 3), np.int32)
        VV, AA, TT, base, rep = [], [], [], 0, []
        for i, p in enumerate(s.parts):
            if p.ghost: continue
            h = p.h / quality; nt = I(0); r = P[i]
            nv = _lib.contour(ctypes.byref(N, r.first * ctypes.sizeof(Node)), r.count, pp, r.lo, r.hi, F(h), F(p.sharp), V.ctypes.data_as(ctypes.POINTER(F)), maxV, Tr.ctypes.data_as(ctypes.POINTER(I)), maxT, ctypes.byref(nt))
            if nv < 0: raise ValueError(f"part '{p.name}' has too many vertices: raise h (now {h})")
            v = V[:nv].copy(); t = Tr[:nt.value].copy(); A = np.empty((nv, 13), np.float32)
            _lib.shade(N, pp, P, len(s.parts), i, v.ctypes.data_as(ctypes.POINTER(F)), nv, F(h), F(s.ao), aoDirs, A.ctypes.data_as(ctypes.POINTER(F)))
            if nt.value:  # relax baked occlusion / curvature over the surface
                e = np.vstack([t[:, [0, 1]], t[:, [1, 2]], t[:, [2, 0]]]); dg = np.maximum(np.bincount(e.ravel(), minlength=nv), 1)
                for c, it, w in ((7, 3, 0.6), (8, 1, 0.5)):
                    for _ in range(it): q = A[:, c]; A[:, c] = q * (1 - w) + w * (np.bincount(e[:, 0], q[e[:, 1]], nv) + np.bincount(e[:, 1], q[e[:, 0]], nv)) / dg
            em = np.zeros(nv, np.float32)
            if p.em is not None: em[:] = p.em if np.isscalar(p.em) else 0
            if p.paint:  # paint(v) edits v.col (linear), v.em, v.ao, v.mat in place
                q = type('V', (), dict(pos=v, x=v[:, 0], y=v[:, 1], z=v[:, 2], nrm=A[:, 0:3], col=A[:, 3:6], ao=A[:, 7], cur=A[:, 8], mat=A[:, 6], em=em)); p.paint(q); em = q.em
            # drop triangles buried deep inside other parts
            bur = A[:, 12] > (1e9 if p.hidden else max(0.03, h * 1.2)); keep = ~(bur[t].all(1)); show = np.zeros(nv, bool); show[t[keep].ravel()] = True; A[:, 12] = show; t = t if whole else t[keep]    # a champion keeps it all for now: see.py looks at every pose first
            used = np.zeros(nv, bool); used[t.ravel()] = True; mp = np.cumsum(used) - 1
            v, A, em, t = v[used], A[used], em[used], mp[t]
            VV.append(v); AA.append(np.column_stack([A, em])); TT.append(t + base); base += len(v); rep.append((p.name, len(v), bool(p.d.get('rigid'))))
        if s.meshes:
            soup = np.concatenate([v[t - o] for v, t, o in zip(VV, TT, np.cumsum([0] + [len(v) for v in VV]))] + [q.V[q.T] for q in s.meshes])
            for q in s.meshes:
                v, t = q.V, q.T; N_ = smooth_normals(v, t); k = bend(v, t, N_); A = np.zeros((len(v), 13), np.float32); A[:, 0:3], A[:, 3:6], A[:, 6] = N_, q.col, q.mat; A[:, 7] = occlusion(v, N_, soup, s.ao); A[:, 8] = np.clip(k * .034, -1, 1); em = np.zeros(len(v), np.float32)
                e = np.vstack([t[:, [0, 1]], t[:, [1, 2]], t[:, [2, 0]]]); dg = np.maximum(np.bincount(e.ravel(), minlength=len(v)), 1)
                for c in (7, 8): z = A[:, c]; A[:, c] = z * .5 + .5 * (np.bincount(e[:, 0], z[e[:, 1]], len(v)) + np.bincount(e[:, 1], z[e[:, 0]], len(v))) / dg
                sw = q.w > .5; A[:, 9], A[:, 10], A[:, 11] = np.where(sw, q.b1, q.b0), np.where(sw, q.b0, q.b1), np.where(sw, 1 - q.w, q.w)
                if q.em is not None: em[:] = q.em
                if q.paint: d = dict(pos=v, x=v[:, 0], y=v[:, 1], z=v[:, 2], nrm=A[:, 0:3], col=A[:, 3:6], ao=A[:, 7], cur=A[:, 8], mat=A[:, 6], em=em, **q.extra); w = type('V', (), d); q.paint(w); em = w.em
                A[:, 12] = 1
                if q.cull is not None:
                    deep = np.zeros(len(v), bool)
                    for i, p in enumerate(s.parts):
                        if not p.ghost: d = np.empty(len(v), np.float32); _lib.evalMany(ctypes.byref(N, P[i].first * ctypes.sizeof(Node)), P[i].count, pp, np.ascontiguousarray(v).ctypes.data_as(ctypes.POINTER(F)), len(v), d.ctypes.data_as(ctypes.POINTER(F))); deep |= d < -q.cull
                    k = ~deep[t].all(1); A[:, 12] = 0; A[t[k].ravel(), 12] = 1; t = t if whole else t[k]
                used = np.zeros(len(v), bool); used[t.ravel()] = True; mp = np.cumsum(used) - 1; VV.append(v[used]); AA.append(np.column_stack([A[used], em[used]])); TT.append(mp[t] + base); base += int(used.sum()); rep.append((q.name, int(used.sum()), bool((q.w == 0).all() and len(np.unique(q.b0)) == 1)))
        v, A, t = np.vstack(VV), np.vstack(AA), np.vstack(TT)
        if 'palm' in s.info and 'solid' not in s.info: q = A[:, 12] > 0; s.info['solid'] = s.body(v[q], A[q, 9].astype(int))
        if s.twist: s.arms(v, A, rep)
        os.makedirs(out, exist_ok=True); fn = os.path.join(out, s.name + '.raw')
        a, b = v.min(0), v.max(0); ext = float((b - a).max())
        rec = np.zeros(len(v), dtype=[('p', '<u2', 3), ('mat', 'u1'), ('w1', 'u1'), ('n', 'i1', 3), ('ao', 'u1'), ('c', 'u1', 3), ('cu', 'u1'), ('b0', 'u1'), ('b1', 'u1'), ('em', 'u1'), ('x', 'u1')])
        rec['p'] = np.clip(np.round((v - a) / ext * 65535), 0, 65535); rec['mat'] = A[:, 6]; rec['w1'] = np.clip(np.round(A[:, 11] * 255), 0, 127.5)
        rec['n'] = np.clip(np.round(A[:, 0:3] * 127), -127, 127); rec['ao'] = np.clip(A[:, 7] * 255, 0, 255)
        c = np.clip(A[:, 3:6], 0, 1); rec['c'] = np.round(np.sqrt(c) * 255)  # stored as sqrt(linear)
        rec['cu'] = np.clip(np.round(A[:, 8] * 127 + 128), 0, 255); rec['b0'], rec['b1'] = A[:, 9], A[:, 10]; rec['em'] = np.clip(A[:, 13] * 64, 0, 255)
        hd = dict(name=s.name, height=s.height, nv=len(v), nt=len(t), min=[float(x) for x in a], ext=ext, max=[float(x) for x in b], bones=[[n, p, *[round(c, 4) for c in q]] for n, p, q in s.bn], info=s.info)
        with open(fn, 'wb') as fh:
            j = json.dumps(hd).encode(); j += b' ' * (-len(j) % 4); fh.write(len(j).to_bytes(4, 'little')); fh.write(j); fh.write(rec.tobytes()); fh.write(t.astype('<u4').tobytes())
        if verbose:
            print(f"{s.name}: {len(v)} verts {len(t)} tris {len(s.bn)} bones in {time.time() - t0:.1f}s | " + ' '.join(f'{n}:{c}' for n, c, _ in rep))
        return fn
