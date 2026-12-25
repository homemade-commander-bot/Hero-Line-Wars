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
T = dict(sphere=0, ellipsoid=1, box=2, capsule=3, cyl=4, cone=5, torus=6, extrude=7, revolve=8, tube=9, plane=10, skirt=11, gbegin=12, gend=13, wedge=14)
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
    def group(s, op='add', k=0, rnd=0, shell=0): return _Group(s, op, k, rnd, shell)
    # ---- helpers
    def ring(s, at, R, count, fn, start=0, ez=1, arc=360):
        """call fn(position, angle_deg) for `count` spots around a circle"""
        for i in range(count):
            a = np.radians(start + arc * i / count); fn((at[0] + R * np.sin(a), at[1], at[2] + R * ez * np.cos(a)), np.degrees(a))

class _Group:
    def __init__(g, p, op, k, rnd, shell): g.p, g.a = p, (op, k, rnd, shell)
    def __enter__(g):
        op, k, rnd, shell = g.a; g.p._add('gbegin', [], op=op, k=k, bone=None, rnd=0, shell=0, disp=None); return g.p
    def __exit__(g, *e): op, k, rnd, shell = g.a; g.p._add('gend', [], op='add', k=0, bone=None, rnd=rnd, shell=shell, disp=None)

class Model:
    def __init__(s, name, bones, height, bounds=None, ao=0.42, info=None):
        s.name, s.height, s.info, s.ao = name, height, info or {}, ao
        s.bn, s.bi, s.pool, s.parts = [], {}, [], []
        s.bounds = bounds or ((-1.7, -0.3, -1.6), (1.7, height + 0.9, 1.6))
        for k, (par, pos) in bones.items():
            if k.endswith('*'):
                for sd, sg in (('.L', 1), ('.R', -1)):
                    p = par[:-1] + sd if par and par.endswith('*') else par
                    s._mk(k[:-1] + sd, p, (pos[0] * sg, pos[1], pos[2]))
            else: s._mk(k, par, pos)
        assert len(s.bn) <= 64, 'max 64 bones'
    def _mk(s, n, par, pos): s.bi[n] = len(s.bn); s.bn.append((n, s.bi[par] if par else -1, tuple(float(v) for v in pos)))
    def _bone(s, b, mirror):
        if b.endswith('*'):
            assert mirror, f"bone '{b}' needs mirror=True"; return s.bi[b[:-1] + '.L'], s.bi[b[:-1] + '.R']
        return s.bi[b], s.bi[b]
    def part(s, name, h=0.028, noAO=False, sharp=0.05, paint=None, em=None, hidden=False, **defaults):
        """h = vertex spacing in metres (detail!). hidden = starts inside another part and comes out in a clip: keep its buried triangles. defaults apply to every shape in the part: bone, mat, col, k, mirror, rigid..."""
        p = Part(s, name, h, defaults, noAO, sharp, paint, em); p.hidden = hidden; s.parts.append(p); return p

    def build(s, out, quality=1.0, aoDirs=26, verbose=True):
        t0 = time.time(); nodes = [n for p in s.parts for n in p.nodes]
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
            bur = A[:, 12] > (1e9 if p.hidden else max(0.03, h * 1.2)); keep = ~(bur[t].all(1)); t = t[keep]
            used = np.zeros(nv, bool); used[t.ravel()] = True; mp = np.cumsum(used) - 1
            v, A, em, t = v[used], A[used], em[used], mp[t]
            VV.append(v); AA.append(np.column_stack([A, em])); TT.append(t + base); base += len(v); rep.append((p.name, len(v)))
        v, A, t = np.vstack(VV), np.vstack(AA), np.vstack(TT)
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
            print(f"{s.name}: {len(v)} verts {len(t)} tris {len(s.bn)} bones in {time.time() - t0:.1f}s | " + ' '.join(f'{n}:{c}' for n, c in rep))
        return fn
