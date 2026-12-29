"""Ogre Mauler - a wall of meat. The gut-plate is a cauldron lid, handle and all; the club has eaten better shields than yours.
Everything he wears was somebody's kitchen or somebody's banner. The first half of this file is a small workshop (thin, slim, mill, lathe, horn) that the Frost Revenant and the Avatar borrow."""
from sculpt import *
from extra import nz, unit, fade, dist, guide
from human import Head, Hand, ribbon, forged, eyeball
import ctypes, os, subprocess
import sculpt as _kit

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
# ================================================================ workshop: monsters may cost few triangles, so every one has to carry some shape
THIN = """import{MeshoptSimplifier as S}from'meshoptimizer';import fs from'fs';await S.ready;S.useExperimentalFeatures=true;const b=fs.readFileSync(0),u=new Uint8Array(b).buffer,[n,t,w]=new Uint32Array(u,0,4),f=new Float32Array(u,16,2),o=24;
const P=new Float32Array(u,o,n*3),A=new Float32Array(u,o+n*12,n*6),I=new Uint32Array(u,o+n*36,t*3);process.stdout.write(Buffer.from(new Uint8Array(new Uint32Array(S.simplifyWithAttributes(I,P,3,A,6,[f[0],f[0],f[0],f[1],f[1],f[1]],null,w*3,1,[])[0]).buffer)))"""
def thin(V, T, want, C=None, N=None, wn=.35, wc=.4):
    """the same surface with about `want` triangles. Points stay where they are, only the list gets shorter: flat places give up theirs first, colour borders (C) and creases last"""
    V, T = np.ascontiguousarray(V, np.float32), np.ascontiguousarray(T, np.uint32)
    if len(T) <= want: return T.astype(np.int32)
    N = smooth_normals(V, T.astype(np.int32)) if N is None else N; A = np.column_stack([N, np.zeros_like(V) if C is None else np.sqrt(np.clip(C, 0, 1))]).astype(np.float32)
    r = subprocess.run(['node', '--input-type=module', '-e', THIN], input=np.array([len(V), len(T), want, 0], np.uint32).tobytes() + np.array([wn, wc], np.float32).tobytes() + V.tobytes() + A.tobytes() + T.tobytes(), capture_output=True, cwd=ROOT, check=True)
    return np.frombuffer(r.stdout, np.uint32).reshape(-1, 3).astype(np.int32)
def view(V, N, A, extra={}): return type('V', (), dict(pos=V, x=V[:, 0], y=V[:, 1], z=V[:, 2], nrm=N, col=A[:, 3:6], ao=A[:, 7], cur=A[:, 8], mat=A[:, 6], em=np.zeros(len(V), np.float32), **extra))
def slim(q, want, inside=(), deep=.04, front=None, wn=.35, wc=.4):
    """fewer triangles for a finished surface (kit head, kit hand, eyeball). inside = sculpted parts that hide what lies `deep` in them, front = (centre, direction): the far side of a ball is left out"""
    T, V = q.T, q.V; hid = np.zeros(len(V), bool)
    for p in inside: hid |= dist(p, V) < -deep
    T = T[~hid[T].all(1)]
    if front is not None: T = T[((V[T].mean(1) - np.asarray(front[0])) @ unit(front[1])) > 0]
    N = smooth_normals(V, T); A = np.ones((len(V), 13), np.float32); A[:, 3:6], A[:, 6], A[:, 8] = q.col, q.mat, 0
    if q.paint: v = view(V, N, A, q.extra); q.paint(v)
    q.T = thin(V, T, want, A[:, 3:6], N, wn, wc); return q
def crease(V, T, deg):
    """points are doubled wherever two faces meet at more than `deg`, so that edges stay edges. Gives points, triangles and where each point came from"""
    n = np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]]); n /= np.linalg.norm(n, axis=1, keepdims=True) + 1e-20; up = np.arange(T.size); lim = np.cos(np.radians(deg)); seen = {}
    def root(i):
        while up[i] != i: up[i] = up[up[i]]; i = up[i]
        return i
    for f, t in enumerate(T.tolist()):
        for k in range(3):
            a, b = t[k], t[(k + 1) % 3]; g = seen.pop((b, a), None)
            if g is None: seen[(a, b)] = (f, k); continue
            if n[f] @ n[g[0]] > lim: up[root(f * 3 + k)] = root(g[0] * 3 + (g[1] + 1) % 3); up[root(f * 3 + (k + 1) % 3)] = root(g[0] * 3 + g[1])
    r = np.array([root(i) for i in range(T.size)]); u, inv = np.unique(r, return_inverse=True); ix = T.ravel()[u]; return V[ix], inv.reshape(-1, 3), ix
def mill(m, **want):
    """parts sculpted much finer than the budget allows and then reduced to the triangles that carry the shape, with the normals of the fine version. want: part = triangles, or (triangles, crease angle) for hard things"""
    nodes = [n for p in m.parts for n in p.nodes]; N = (Node * len(nodes))(*nodes); P = (PartRef * len(m.parts))(); pool = np.asarray(m.pool or [0], np.float32); fp = lambda a: a.ctypes.data_as(ctypes.POINTER(ctypes.c_float)); lo, hi = map(np.asarray, m.bounds); g = max((hi - lo).max() / 56, .05); f = 0
    G = np.stack(np.meshgrid(*[np.arange(lo[i], hi[i] + g, g) for i in range(3)], indexing='ij'), -1).reshape(-1, 3).astype(np.float32); D = np.empty(len(G), np.float32); at = lambda k: ctypes.byref(N, k * ctypes.sizeof(Node))
    for i, p in enumerate(m.parts):
        _kit._lib.evalMany(at(f), len(p.nodes), fp(pool), fp(G), len(G), fp(D)); q = G[D < g * 1.8]; assert len(q), f"part '{p.name}' is empty or outside the bounds"; P[i].first, P[i].count, P[i].noAO = f, len(p.nodes), int(p.noAO); f += len(p.nodes)
        for j in range(3): P[i].lo[j], P[i].hi[j] = q[:, j].min() - g, q[:, j].max() + g
    V_, T_ = np.empty((400000, 3), np.float32), np.empty((800000, 3), np.int32)
    for i, p in enumerate(m.parts):
        if p.name not in want: continue
        w, deg = want[p.name] if isinstance(want[p.name], tuple) else (want[p.name], None); nt = ctypes.c_int(0); nv = _kit._lib.contour(at(P[i].first), P[i].count, fp(pool), P[i].lo, P[i].hi, ctypes.c_float(p.h), ctypes.c_float(p.sharp), fp(V_), 400000, T_.ctypes.data_as(ctypes.POINTER(ctypes.c_int)), 800000, ctypes.byref(nt))
        v, t, A = V_[:nv].copy(), T_[:nt.value].copy(), np.empty((nv, 13), np.float32); _kit._lib.shade(N, fp(pool), P, len(m.parts), i, fp(v), nv, ctypes.c_float(p.h), ctypes.c_float(m.ao), 26, fp(A)); e = np.vstack([t[:, [0, 1]], t[:, [1, 2]], t[:, [2, 0]]]); dg = np.maximum(np.bincount(e.ravel(), minlength=nv), 1)
        for c, it, k in ((7, 3, .6), (8, 1, .5)):
            for _ in range(it): q = A[:, c]; A[:, c] = q * (1 - k) + k * (np.bincount(e[:, 0], q[e[:, 1]], nv) + np.bincount(e[:, 1], q[e[:, 0]], nv)) / dg
        o = view(v, A[:, :3], A); n0 = A[:, :3].copy()
        if p.em is not None: o.em[:] = p.em
        if p.paint: p.paint(o)
        t = t[~(A[:, 12] > (1e9 if p.hidden else max(.03, p.h * 1.2)))[t].all(1)]; t = thin(v, t, w, A[:, 3:6], n0); ix = np.arange(nv)
        if deg: v, t, ix = crease(v, t, deg)
        def keep(u, n=n0[ix], c=A[ix, 8], a=p.noAO, d=deg):                              # the shading of the fine sculpt lives on in the light one
            if not d: u.nrm[:] = n
            u.cur[:] = c * (.5 if d else 1)
            if a: u.ao[:] = 1
        m.mesh(p.name, v, t, A[ix, 3:6], A[ix, 6], (A[ix, 9], A[ix, 10], A[ix, 11]), keep, o.em[ix], cull=None); p.ghost = True

def outward(V, T):
    """drops empty triangles and turns the rest so that they look away from the middle"""
    V, T = np.asarray(V, float), np.asarray(T, int); a, b, c = V[T[:, 0]], V[T[:, 1]], V[T[:, 2]]; n = np.cross(b - a, c - a); k = np.linalg.norm(n, axis=1) > 1e-9; T = T[k]; vol = ((a - V.mean(0)) * n)[k].sum(); return V, (T if vol > 0 else T[:, [0, 2, 1]])
def lathe(prof, n=24, turn=0., r=None):
    """turned work: points (radius, height[, 1 = round here]) spun round local Y. Every other corner of the outline is a hard edge. r(angle, radius) bends circles out of true"""
    a = np.radians(turn) + np.arange(n) * 2 * np.pi / n; V, T = [], []; ring = lambda q: V.extend([((k := (r(t, q[0]) if r else q[0])) * np.sin(t), q[1], k * np.cos(t)) for t in a]) or len(V) - n; o = ring(prof[0])
    for i, q in enumerate(prof[1:]): e = ring(q); T += [t for k in range(n) for t in ((o + k, o + (k + 1) % n, e + k), (o + (k + 1) % n, e + (k + 1) % n, e + k))]; o = e if len(q) > 2 or i == len(prof) - 2 else ring(q)
    return outward(V, T)
def horn(C, r, k=8, flat=1., side=(0, 0, 1)):
    """a smooth tapering thing along points C: tusk, spike, handle. r = radii, flat widens it across `side`"""
    C, r = np.asarray(C, float), np.asarray(r, float); return ribbon(C, np.tile(np.asarray(side, float), (len(C), 1)), r * flat, r, k)
def put(m, name, VT, at=(0, 0, 0), R=np.eye(3), bone='root', col='#888888', mat='iron', paint=None, wear=.0, mirror=False, k=1., **o):
    """sets a finished piece on the model. mirror: `bone` ends in * and `at`, R belong to the left side. wear = how much its edges shine"""
    V0, T = np.asarray(VT[0], float) * k, VT[1]; out = []
    for s, b in ((1, bone.replace('*', '.L')), (-1, bone.replace('*', '.R'))) if mirror else ((1, bone),):
        V = V0 @ np.asarray(R).T + np.asarray(at); V = V * [s, 1, 1]; f = lambda v: (v.cur.__setitem__(slice(None), wear), paint and paint(v)); out.append(m.mesh(name, V, T if s > 0 else T[:, [0, 2, 1]], col, mat, b, f, cull=None, extra=dict(lx=V0[:, 0], ly=V0[:, 1], lz=V0[:, 2]), **o))
    return out
def tint(v, w, c): w = np.clip(w, 0, 1)[:, None]; v.col[:] = v.col * (1 - w) + lin(c) * w
def facing(n, up=(0, 1, 0)): y = unit(n); x = unit(np.cross(up, y)); return np.column_stack([x, y, np.cross(x, y)])      # a frame whose Y looks along n: for lathe work

# ================================================================ the ogre
SKIN, PALE, DARK, RAW = '#867b39', '#c9b06c', '#39442a', '#96503a'
IRON, RUST, WOOD, LEA, HIDE, TUSK = '#62616d', '#8a4a26', '#5f4128', '#54331f', '#33251e', '#dccb9c'
HC, HK = np.array([0, 2.337, .31]), 1.95
GR = np.array([-1.285, .845, .2])                                                      # where the club lies in the fist; it points along +Z

def blob(v, c, r): return np.exp(-(((np.abs(v.x) - c[0]) / r[0]) ** 2 + ((v.y - c[1]) / r[1]) ** 2 + ((v.z - c[2]) / r[2]) ** 2))


def make():
    B = {
        'root': (None, (0, 0, 0)), 'hips': ('root', (0, .98, 0)), 'spine': ('hips', (0, 1.16, -.04)), 'belly': ('spine', (0, 1.34, .1)), 'chest': ('spine', (0, 1.58, -.06)),
        'neck': ('chest', (0, 2.0, .12)), 'head': ('neck', (0, 2.1, .26)), 'jaw': ('head', (0, 2.2, .3)), 'tuft': ('head', (0, 2.5, .24)),
        'clav*': ('chest', (.24, 1.96, -.02)), 'armU*': ('clav*', (.66, 1.98, -.02)), 'armL*': ('armU*', (.97, 1.5, .02)), 'hand*': ('armL*', (1.18, 1.03, .13)), 'club': ('hand.R', (-1.25, .92, .2)),
        'legU*': ('hips', (.28, .94, 0)), 'legL*': ('legU*', (.37, .54, .08)), 'foot*': ('legL*', (.39, .17, -.03)),
        'flagF': ('chest', (.42, 1.84, .34)), 'flagF2': ('flagF', (.52, 1.74, .46)), 'flagB': ('chest', (.42, 1.9, -.36)), 'flagB2': ('flagB', (.42, 1.5, -.5)),
        'loinF': ('hips', (0, .98, .3)), 'loinB': ('hips', (0, 1.0, -.34)),
    }
    m = Model('ogre', B, 2.7, bounds=((-1.75, -.1, -1.0), (1.6, 2.95, 2.25)), info={'tip': {'club': [-1.25, .98, 1.9]}, 'mouth': [0, 2.22, .62]}); M = dict(mirror=True)

    # ---------------------------------------------------------------- meat
    def skin(v):
        n = nz(v, 5); v.col[:] *= (.86 + .28 * n)[:, None]
        tint(v, (v.nrm[:, 2] * .9 - .1) * np.clip((v.y - .8) * 3, 0, 1) * np.clip(1.25 - np.abs(v.x) / .55, 0, 1) * .9, PALE)                         # pale front
        tint(v, np.clip(-v.nrm[:, 1] * .55 - v.nrm[:, 2] * .35, 0, 1) * .75, DARK); tint(v, np.clip(.62 - v.y, 0, 1) * 1.1, DARK); tint(v, np.clip(-v.cur * 1.4 - .1, 0, .55), '#4a3320')     # dark back, belly shadow, legs and folds
        for c, r, a in (((1.0, 1.5, -.14), (.13, .13, .13), .6), ((.36, .56, .27), (.13, .12, .14), .6), ((.31, 1.64, .44), (.05, .05, .07), .55), ((.7, 2.2, -.02), (.22, .1, .22), .25)): tint(v, blob(v, c, r) * a, RAW)
        s = np.abs((v.x + .42) * .5 + (v.y - 1.86) * .87 + .02 * np.sin(v.x * 40)); tint(v, np.clip(1.3 - s / .016, 0, 1) * (v.x < -.2) * (v.x > -.62) * (v.z > .1) * .7, '#d9b08a')         # an old cut that somebody regretted
    b = m.part('body', h=.05, mat='skin', col=SKIN, k=.1, paint=skin)
    b.ellipsoid((0, 1.25, .17), (.64, .56, .57), bone='belly', k=.12); b.ellipsoid((0, 1.03, .24), (.54, .27, .43), bone='belly', k=.07); b.ellipsoid((0, .98, -.06), (.44, .25, .34), bone='hips')
    b.ellipsoid((0, 1.74, -.06), (.61, .4, .39), bone='chest'); b.ellipsoid((0, 2.02, -.12), (.44, .27, .3), bone='chest'); b.ellipsoid((.27, 1.75, .24), (.275, .2, .2), rot=(14, 14, -12), bone='chest', k=.035, **M)
    b.ellipsoid((.33, 1.74, -.3), (.24, .33, .17), rot=(0, -14, 14), bone='chest', k=.06, **M); b.ellipsoid((.5, 1.42, -.1), (.2, .16, .3), bone='spine', k=.05, **M); b.capsule((0, 2.12, -.44), (0, 1.3, -.5), .035, .045, op='sub', k=.09, bone='chest'); b.capsule((0, 2.06, .04), (0, 2.2, .22), .22, .2, bone='neck', k=.08)
    b.ellipsoid((.71, 1.98, -.02), (.285, .285, .28), bone='armU*', k=.06, **M); b.capsule((.76, 1.9, -.02), (.97, 1.5, .02), .185, .14, bone='armU*', k=.07, **M); b.ellipsoid((.86, 1.74, .1), (.125, .2, .13), rot=(0, 0, 28), bone='armU*', k=.035, **M); b.ellipsoid((.9, 1.72, -.12), (.12, .22, .12), rot=(0, 0, 28), bone='armU*', k=.035, **M)
    b.ellipsoid((.975, 1.5, -.05), (.115, .12, .115), bone='armL*', k=.05, **M); b.capsule((.98, 1.49, .02), (1.15, 1.1, .11), .155, .118, bone='armL*', k=.07, **M); b.ellipsoid((1.075, 1.37, .07), (.135, .22, .15), rot=(-14, 0, 22), bone='armL*', k=.035, **M); b.ellipsoid((1.0, 1.33, -.03), (.12, .2, .12), rot=(-10, 0, 22), bone='armL*', k=.035, **M)
    b.capsule((.3, .84, .02), (.37, .55, .08), .25, .185, bone='legU*', **M); b.ellipsoid((-.385, .56, .2), (.12, .11, .08), bone='legL.R', k=.04); b.capsule((-.37, .54, .08), (-.39, .2, -.02), .175, .135, bone='legL.R', k=.08); b.ellipsoid((-.395, .4, -.03), (.165, .17, .17), bone='legL.R', k=.05)

    # ---------------------------------------------------------------- hands like shovels, one of them closed round half a tree
    def paw(v): tint(v, nz(v, 9) * .3, DARK); tint(v, np.clip(1 - v.back, 0, 1) * (v.hx > .02) * .35, PALE); tint(v, (v.joint == 3) * (v.back > .55) * .95, '#4a3a24'); tint(v, (v.joint == 1) * v.back * .5, RAW)
    hk = dict(morph={'fingers-diameter-incr': 1, 'muscle': 1, 'fingers-length-decr': .6}, skin='#85763a', paint=paw, fat=.006, cut=.5)
    hR = Hand(m, 'R', (-1.18, 1.03, .13), 2.45, haft=(GR, (0, 0, 1), .066), **hk); hL = Hand(m, 'L', (1.18, 1.03, .13), 2.45, pose=dict(f=[(48, 62, 34), (54, 68, 38), (60, 70, 40), (64, 72, 42)], spread=2, thumb=(26, 20, 20, 26)), palm=(-.86, .05, -.5), along=(.32, -.9, .28), **hk)
    if os.environ.get('SAY'): print('wrist', hR.wrist.round(3), 'gap', round(hR.gap, 3))

    # ---------------------------------------------------------------- right foot bare, left foot in the only boot that ever fitted
    def toes(v): v.col[:] *= (.8 + .4 * nz(v, 9))[:, None]; tint(v, .75 - v.y * 4.5, DARK); tint(v, np.clip((v.z - .385) * 18, 0, 1) * (v.nrm[:, 1] > .15) * (v.y > .06), '#c0a468')
    f = m.part('foot', h=.034, mat='skin', col='#7a6f35', k=.05, bone='foot.R', paint=toes); f.ellipsoid((-.4, .13, .06), (.165, .125, .24)); f.ellipsoid((-.39, .12, -.13), (.125, .125, .11)); f.capsule((-.39, .3, -.02), (-.392, .16, -.01), .13, .12)
    for x, z, r in ((-.275, .325, .088), (-.395, .35, .07), (-.487, .325, .06), (-.565, .275, .052)): f.capsule((x * .85 - .06, .1, .16), (x, r * .85, z), r * .95, r, k=.016)
    bo = m.part('boot', h=.042, mat='leather', col=LEA, bone='foot.L', k=.04, paint=lambda v: (v.col.__imul__((.75 + .5 * nz(v, 8))[:, None]), tint(v, (.1 - v.y) * 12, '#1f1510'))); bo.ellipsoid((.4, .15, .08), (.2, .155, .29)); bo.ellipsoid((.39, .15, -.13), (.15, .15, .13)); bo.capsule((.385, .22, -.03), (.375, .42, .03), .185, .215, bone='legL.L'); bo.box((.4, .025, .06), (.215, .028, .32), rnd=.03, k=.008, col='#241812')
    for y, r in ((.27, .2), (.34, .212)): bo.torus((.381, y, .0), r, .02, rot=(10, 0, -6), bone='legL.L', k=.006, col='#2b1a11')
    cu = m.part('cuff', h=.05, mat='fur', col='#6b4e33', bone='legL.L', k=.03, disp=('strands', .012, 16), paint=lambda v: tint(v, np.clip(.47 - v.y, 0, .1) * 9, '#33231a')); cu.torus((.373, .475, .05), .2, .07, rot=(12, 0, 0))
    for a in range(0, 360, 36): t = np.radians(a); cu.capsule((.373 + .21 * np.sin(t), .47, .05 + .21 * np.cos(t)), (.373 + .27 * np.sin(t), .385 - .03 * (a % 72 > 0), .04 + .27 * np.cos(t)), .055, .012)
    cap = lathe([(.0, .345), (.09, .33, 1), (.165, .265, 1), (.2, .17, 1), (.212, .05), (.226, .045), (.226, .0), (.2, -.005)], 16, r=lambda t, r: r * (1 if abs(np.sin(t)) < 2 else 1)); put(m, 'toecap', cap, (.4, .145, .07), facing((0, .02, 1)) @ np.diag([1, 1, .82]), 'foot.L', '#77757f', 'iron', lambda v: (v.col.__imul__((.7 + .5 * nz(v, 15))[:, None]), tint(v, np.clip(nz(v, 22, 3) * 2 - 1.1, 0, .7), RUST)), .25)

    # ---------------------------------------------------------------- the head: small eyes, no forehead, all jaw
    def ogreish(V, b):
        V = V.copy(); x, y, z = np.abs(b[:, 0]), b[:, 1], b[:, 2]; fr = np.clip((z - 4) / 5, 0, 1); g = lambda cx, cy, rx, ry: np.exp(-(((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2)); j = np.clip((67.0 - y) / 2.8, 0, 1) * np.clip((y - 56) / 3, 0, 1) * np.clip((z + 1) / 6, 0, 1)
        V[:, 2] += .40 * j * fr + .08 * j; V[:, 0] *= 1 + .32 * j; V[:, 1] -= .08 * j                                                                  # the lower jaw goes first through every door
        V[:, 2] += fr * (.21 * g(2.6, 75.0, 3.0, 1.0) + .10 * g(0, 74.6, 1.4, 1.2)); V[:, 1] -= fr * .08 * g(2.0, 74.6, 2.2, 1.2)                         # a shelf of a brow
        n = fr * g(0, 69.0, 2.6, 1.6); V[:, 0] *= 1 + .5 * n; V[:, 1] -= .05 * n; V[:, 0] *= 1 + .10 * np.clip((71 - y) / 6, 0, 1); V[:, 1] -= .25 * np.clip((y - 77) / 8, 0, 1); return V
    def face(v):
        g = lambda cx, cy, rx, ry: np.exp(-(((np.abs(v.bx) - cx) / rx) ** 2 + ((v.by - cy) / ry) ** 2)) * (v.bz > 5); v.col[:] = v.fade(v.col, lin(PALE), .5 * np.clip((66.5 - v.by) / 3, 0, 1) * (v.bz > 4) + .35 * g(2.6, 75.6, 2.4, .8)); v.col[:] = v.fade(v.col, lin(RAW), .62 * g(0, 69.2, 2.2, 1.3) + .3 * g(4.6, 69.4, 1.5, 1.4))
        v.col[:] = v.fade(v.col, lin('#2e2814'), .75 * g(2.9, 73.2, 1.7, .95)); v.col[:] = v.fade(v.col, lin(DARK), np.clip((-v.bz - 1) / 6, 0, 1) * .7 + .5 * np.clip((v.by - 79) / 4, 0, 1) * np.clip(1 - np.abs(v.bx) / 6, 0, 1))
        s = np.abs((v.bx + 3.6) * .92 + (v.by - 71) * .3); v.col[:] = v.fade(v.col, lin('#d6a184'), np.clip(1.4 - s / .22, 0, 1) * (v.by > 66.5) * (v.by < 79) * (v.bz > 3) * .75)                               # a cut from brow to jaw, on his right
    hd = Head(m, HC, HK, {'male': 1, 'old': .45, 'muscle': 1, 'weight': .9, 'race': {'african': .35, 'caucasian': .65}, 'head-scale-vert-decr': .5, 'forehead-scale-vert-decr': 1, 'forehead-trans-backward': .8, 'head-fat-incr': .5, 'chin-width-incr': 1, 'chin-prominent-incr': .6, 'chin-prognathism-incr': .8, 'eyebrows-*-down': 1, 'eyebrows-angle-down': .8,
                          'nose-flaring-incr': 1, 'nose-scale-horiz-incr': 1, 'nose-hump-incr': .8, 'nose-volume-incr': .5, 'nose-nostrils-width-incr': .6, 'mouth-scale-horiz-incr': 1, 'mouth-angles-down': 1, 'mouth-lowerlip-volume-incr': .6, 'cheek-bones-incr': .8, 'eye-bag-incr': .6, 'eye-scale-incr': .35, 'x-mouth-open': .42, 'x-nose-left-elevation': .5, 'x-nose-right-elevation': .5},
              skin='#94873f', lip='#6a4428', iris='#ffcb3a', iris2='#c25a10', pupil=.34, white='#cdbd8e', glow=.35, blush=RAW, shade='#40351a', liner=.85, warp=ogreish, paint=face, keep=lambda c: (np.abs(c[:, 0]) < 7.35) & ~((c[:, 1] < 62) & (c[:, 2] < 0)))
    slim(hd.face, 1900, [b], .05)
    for q in m.meshes:
        if q.name.startswith('eye'): c, r = hd.eyes[q.name == 'eyeR']; slim(q, 130, front=(c + [0, 0, r * .1], (0, 0, 1)), wc=1.2)
    ear = m.part('ears', h=.022, mat='skin', col='#8d7f3c', bone='head', k=.03, mirror=True, paint=lambda v: (v.col.__imul__((.85 + .3 * nz(v, 11))[:, None]), tint(v, np.clip(.62 - v.ao, 0, .5) * 1.7, '#5a2c22'), tint(v, np.clip((np.abs(v.x) - .3) * 5, 0, .5), RAW), tint(v, np.clip(-v.nrm[:, 2] * .8, 0, .6), DARK)))
    ear.tube([(.15, 2.33, .25, .055), (.235, 2.365, .215, .082), (.325, 2.425, .15, .058), (.405, 2.49, .075, .006)], n=14, flat=.42, side=(-.55, 0, 1)); ear.tube([(.2, 2.352, .275, .02), (.265, 2.385, .248, .044), (.335, 2.435, .175, .016)], n=8, flat=.62, side=(-.55, 0, 1), op='sub', k=.012); ear.ellipsoid((.19, 2.295, .25), (.035, .035, .03), k=.02); ear.sphere((.325, 2.362, .175), .026, op='sub', k=.004)
    # tusks: the long one is his pride, the short one is somebody else's fault and has an iron cap
    ivory = lambda v: (v.col.__imul__((.8 + .3 * nz(v, 21))[:, None]), tint(v, np.clip((.045 - v.ly) * 22, 0, .85), '#7a5a34'))
    for sg, L, w in ((-1, .285, .047), (1, .125, .05)):
        a = hd.at(sg * 2.35, 65.35, -.008) + [0, -.035, -.012]; u = np.linspace(0, 1, 7); C = np.column_stack([a[0] + sg * (.035 * np.sin(u * 2.2)), a[1] + L * u, a[2] + .075 * np.sin(u * 2.3) * (.6 + .4 * (L > .2))]); V, T = horn(C, w * np.interp(u, [0, .3, .8, 1], [.95, 1, .55, .06] if sg < 0 else [.95, 1, .97, .93]), 9)
        q = m.mesh('tusk', V, T, TUSK, 'bone', 'jaw', lambda v, a=a: (v.col.__imul__((.78 + .34 * nz(v, 21))[:, None]), tint(v, np.clip((a[1] + .075 - v.y) * 16, 0, .85), '#7a5a34')), cull=None)
        if sg > 0: d = unit(C[-1] - C[-3]); put(m, 'tuskcap', lathe([(.0, .062), (.03, .05), (.057, .0), (.063, -.004), (.063, -.034), (.05, -.038)], 9), C[-1], facing(d), 'jaw', '#6d6c78', 'iron', None, .3)
    for x, y, L, w, bn in ((-1.25, 65.15, .07, .024, 'jaw'), (-.35, 65.0, .055, .021, 'jaw'), (.55, 65.0, .062, .023, 'jaw'), (1.4, 65.15, .05, .022, 'jaw'), (-1.75, 66.75, -.05, .018, 'head'), (1.9, 66.75, -.055, .019, 'head')):
        a = hd.at(x, y, -.012) - [0, .012 * np.sign(L), 0]; m.mesh('tooth', *horn([a, a + [0, L * .55, .008], a + [.004, L, .004]], [w, w * .8, w * .12], 6), '#cfba84', 'bone', bn, lambda v, a=a, L=L: tint(v, np.clip(1 - np.abs(v.y - a[1]) / abs(L) * 1.6, 0, .8), '#6d4c2a'), cull=None)
    hr = m.part('brows', h=.02, mat='hair', col='#241a13', bone='head', k=.012, mirror=True); [hr.tube([(*hd.at(x, y, -.004), .017), (*(hd.at(x + .5, y + .15, .012) + [0, .01, .012]), .013), (*(hd.at(x + 1.5, y + .55 - .1 * i, .012) + [.006, .018, .008]), .002)], n=5) for i, (x, y) in enumerate(((.7, 74.5), (1.5, 74.95), (2.4, 75.3), (3.4, 75.45), (4.3, 75.2)))]
    tu = m.part('tuft', h=.026, mat='hair', col='#30211a', bone='tuft', k=.018, disp=('strands', .011, 17), paint=lambda v: tint(v, np.clip(v.nrm[:, 1] * .9 - .2, 0, .6), '#5a3f2c')); tu.tube([(0, 2.47, .24, .075), (0, 2.58, .235, .052), (0, 2.68, .19, .082), (.005, 2.735, .06, .075), (.02, 2.66, -.07, .045), (.03, 2.54, -.13, .008)], n=16); [tu.tube([(s * .03, 2.62, .2, .035), (s * .085, 2.72, .1, .036), (s * .1, 2.66, -.03, .024), (s * .11, 2.56, -.08, .003)], n=10) for s in (1, -1)]
    tb = m.part('tuftBone', h=.022, mat='bone', col=TUSK, bone='tuft', k=.02, paint=lambda v: v.col.__imul__((.75 + .4 * nz(v, 25))[:, None])); tb.capsule((-.11, 2.595, .27), (.11, 2.6, .265), .023); [tb.sphere((s * .128, 2.6 + d, .267), .033, k=.012) for s in (1, -1) for d in (.024, -.024)]
    put(m, 'tuftring', lathe([(.045, -.03), (.074, -.026), (.078, 0, 1), (.072, .026), (.045, .03)], 12), (0, 2.545, .237), np.eye(3), 'tuft', '#6a4a2a', 'leather', None, .1)

    # ---------------------------------------------------------------- gut-plate: a cauldron lid bolted straight through him, handle and all
    PR, PC = facing((0, .07, 1)), np.array([0, 1.25, .57]); pp = lambda x, y, z: PC + PR @ np.array([x, y, z], float)
    def lidp(v): r = np.hypot(v.lx, v.lz); n = nz(v, 12); v.col[:] *= (.72 + .5 * n)[:, None]; tint(v, np.clip(nz(v, 19, 5) * 2.2 - 1.15, 0, .8) * (r > .18), RUST); tint(v, np.exp(-((r - .345) / .02) ** 2) * .8, '#1d1b22'); tint(v, np.clip((-v.lz * -1 - .28) * 3, 0, .5), '#2d2624'); tint(v, np.clip(.16 - r, 0, .16) * 3, '#8b8a96')
    put(m, 'gutplate', lathe([(.44, -.1), (.5, -.08), (.522, .0, 1), (.515, .06, 1), (.482, .095, 1), (.445, .085), (.43, .06), (.35, .085), (.34, .06), (.318, .062), (.305, .1), (.24, .15, 1), (.13, .185, 1), (0, .2)], 30), PC, PR, 'belly', '#7d7c8a', 'iron', lidp, .12)
    nut = lathe([(.05, -.02), (.05, .03), (.04, .045), (.026, .045), (.026, .075), (.0, .08)], 6)
    for i in range(6): a = np.radians(30 + i * 60); put(m, 'nut', nut, pp(.392 * np.sin(a), .07, -.392 * np.cos(a)), PR @ rotm((0, 17 * i, 0)), 'belly', '#8f8d99', 'iron', lambda v: tint(v, nz(v, 30) * 1.2 - .5, RUST), .35)
    H = np.array([pp(*q) for q in ((-.15, .15, -.02), (-.158, .24, -.03), (-.12, .315, -.055), (0, .345, -.07), (.12, .315, -.055), (.158, .24, -.03), (.15, .15, -.02))]); put(m, 'handle', horn(spline(H, 10), np.interp(np.linspace(0, 1, 11), [0, .3, .5, .7, 1], [.026, .034, .042, .034, .026]), 8), (0, 0, 0), np.eye(3), 'belly', '#6a5a52', 'iron', lambda v: v.col.__imul__((.75 + .5 * nz(v, 16))[:, None]), .2)
    for s in (1, -1): put(m, 'lug', lathe([(.06, -.03), (.055, .02), (.036, .035), (.0, .037)], 8), pp(.152 * s, .165, -.02), PR, 'belly', '#7d7c8a', 'iron', None, .3)

    # ---------------------------------------------------------------- hide, belt, bracelets off a beer barrel
    lo = m.part('hide', h=.05, mat='fur', col=HIDE, disp=('strands', .02, 12), paint=lambda v: (v.col.__imul__((.7 + .6 * nz(v, 9))[:, None]), tint(v, (.76 - v.y) * 3.2, '#80603f'), tint(v, np.clip(.45 - v.ao, 0, .5), '#120c0a'))); H_ = dict(rt=.46, rb=.56, H=.34, thick=.06, folds=7, amp=.05, hem=.05, ez=.88)
    for c, w, bn in ((0, 48, 'loinF'), (90, 46, 'legU.L'), (180, 48, 'loinB'), (-90, 46, 'legU.R')):
        lo.skirt((0, 1.0, 0), arc=(c, w), bone=bn, k=.02, **H_)
        for a in np.arange(-40, 46, 16): t = np.radians(c + a); L = .13 + .05 * np.sin(a * 1.7 + c); lo.capsule((.545 * np.sin(t), .7, .49 * np.cos(t)), (.6 * np.sin(t), .67 - L, .54 * np.cos(t)), .075, .014, bone=bn, k=.02)
    be = m.part('belt', h=.045, mat='leather', col='#6a4428', bone='hips', k=.0, paint=lambda v: v.col.__imul__((.65 + .6 * nz(v, 11))[:, None])); be.tube([(.485 * np.sin(a), 1.0 - .03 * np.cos(a), -.01 + .43 * np.cos(a), .045) for a in np.radians(np.linspace(0, 360, 25))], n=24, flat=1.5, side=(0, 1, 0))
    hoop_ = lathe([(1.0, -.5), (1.12, -.46), (1.12, .46), (1.0, .5)], 16)
    for s, bn, us in ((1, 'armL.L', (.84,)), (-1, 'armL.R', (.7, .9))):
        a, c = np.array([.98 * s, 1.49, .02]), np.array([1.16 * s, 1.08, .115])
        for u in us: put(m, 'hoop', (hoop_[0] * [.128 + .022 * (.9 - u) * 5, .075, .128 + .022 * (.9 - u) * 5], hoop_[1]), a + (c - a) * u, facing(c - a, (0, 0, 1)), bn, '#6b6974', 'iron', lambda v: (v.col.__imul__((.7 + .5 * nz(v, 17))[:, None]), tint(v, np.clip(nz(v, 23, 7) * 2.2 - 1.2, 0, .8), RUST)), .3)

    # ---------------------------------------------------------------- somebody's battle flag, worn as a shoulder cloth
    def flag(v): ring = (np.abs(np.hypot(v.x - .7, v.z + .02) - .19) < .045) & (v.y > 2.08); tint(v, np.where(ring, .92, 0), '#ffffff'); v.col[:] *= (.55 + .45 * np.clip((v.y - 1.15) * 1.4, 0, 1))[:, None]; v.col[:] *= (.62 + .5 * np.clip(v.ao * 1.1, 0, 1) - np.clip(-v.cur, 0, .4) * .8)[:, None]
    c = m.part('flag', h=.04, mat='team', col='#b0b0b0', k=.04, paint=flag)
    with c.group(k=.04): c.ellipsoid((.7, 1.97, -.02), (.37, .355, .355), bone='clav.L', shell=.05); c.plane((.3, -1, 0), (.7, 1.87, 0), op='clip')
    with c.group(k=.04): c.ellipsoid((0, 1.98, -.09), (.54, .35, .42), bone='clav.L', shell=.05); c.plane((-1, -.2, 0), (.2, 2.0, 0), op='clip'); c.plane((0, -1, 0), (0, 1.94, 0), op='clip')
    c.tube([(.17, 1.93, .33, .05), (.14, 2.13, .24, .05), (.13, 2.26, .02, .055), (.15, 2.16, -.26, .05), (.19, 1.95, -.42, .045)], n=16, bone='chest', k=.03)                              # the rolled edge at the neck
    for z0, r in ((.2, .05), (.02, .045), (-.18, .05)): c.tube([(.2, 2.14, z0 * .8, .02), (.5, 2.3, z0, r), (.86, 2.23, z0 * 1.15, r), (1.03, 1.98, z0 * 1.25, r * .8)], n=12, bone='clav.L', k=.05)      # folds over the shoulder
    for i, (x, L, w, dz) in enumerate(((.3, .5, .085, .0), (.42, .74, .09, .035), (.55, .56, .085, .0), (.67, .66, .08, .03))): c.tube([(x, 1.99, .235 + dz * .5, w), (x + .01, 1.86, .36 + dz, w), (x + .02, 1.74, .455 + dz, w * 1.05)], n=6, flat=.55, side=(0, -.6, 1), bone='flagF', k=.03); c.tube([(x + .02, 1.75, .455 + dz, w * 1.05), (x + .035, 1.75 - L * .5, .5 + dz, w * .9), (x + .05 + .03 * (-1) ** i, 1.75 - L, .5 + dz, .012)], n=7, flat=.5, side=(0, 0, 1), bone='flagF2', k=.022)
    for i, (x, L, w, dz) in enumerate(((.24, .66, .09, .0), (.38, .95, .1, -.035), (.52, .74, .095, .0), (.65, .86, .085, -.03))): c.tube([(x, 2.02, -.3 + dz * .5, w), (x, 1.88, -.41 + dz, w), (x, 1.6, -.475 + dz, w)], n=7, flat=.55, side=(0, 0, 1), bone='flagB', k=.03); c.tube([(x, 1.62, -.475 + dz, w), (x, 1.88 - L * .7, -.505 + dz, w * .85), (x + .03 * (-1) ** i, 1.88 - L, -.52 + dz, .012)], n=7, flat=.5, side=(0, 0, 1), bone='flagB2', k=.022)
    put(m, 'pin', lathe([(.088, -.02), (.085, .02), (.066, .035), (.05, .02), (.03, .045, 1), (.0, .055)], 12), (.235, 1.985, .285), facing((-.1, .45, 1)), 'chest', '#a8823c', 'gold', lambda v: v.col.__imul__((.7 + .5 * nz(v, 25))[:, None]), .3)

    # ---------------------------------------------------------------- the club: half a tree, with other people's shields still stuck in it
    cx, cy = GR[0], GR[1]; ax = lambda z: np.array([cx + .02 * np.clip(z - .5, 0, 1), cy + .075 * np.clip((z - .3) / 1.2, 0, 1), z])
    def bark(v): v.col[:] *= (.62 + .75 * nz(v, 9))[:, None]; tint(v, np.clip(-v.cur * 1.5, 0, .7), '#21140d'); tint(v, np.clip(v.cur * 1.3 - .15, 0, .5), '#93704a'); tint(v, (v.z - 1.7) * 9, '#b9935e'); tint(v, (.02 - v.z) * 6, '#33211a')
    k = m.part('club', h=.036, mat='wood', col=WOOD, bone='club', rigid=True, k=.05, paint=bark, disp=('ridge', .016, 7), hidden=True)
    k.tube([(*ax(z), r) for z, r in ((-.4, .1), (-.3, .115), (-.16, .076), (.05, .067), (.34, .074), (.62, .118), (.95, .165), (1.3, .205), (1.6, .215), (1.76, .19))], n=26)
    for z, a, L, r in ((.98, -70, .3, .085), (1.18, 150, .2, .08), (.62, 40, .13, .06)): t = np.radians(a); q = ax(z); d = np.array([np.sin(t), np.cos(t), .35]); k.tube([(*q, r * 1.3), (*(q + d * (L * .6)), r), (*(q + d * L), r * .8)], n=5, k=.04)
    for a in (20, 140, 255): t = np.radians(a); q = ax(1.72); k.cone(q + [.1 * np.sin(t), .1 * np.cos(t), .06], .1, .012, .13, rot=(90, 0, 0), k=.03)
    k.tube([(*(ax(-.34) + [.05, .05, 0]), .06), (*(ax(-.42) + [.12, .09, 0]), .02)], n=3)
    band = lathe([(1.0, -.055), (1.14, -.05), (1.14, .05), (1.0, .055)], 16); rusty = lambda v: (v.col.__imul__((.7 + .55 * nz(v, 14))[:, None]), tint(v, np.clip(nz(v, 20, 3) * 2.2 - 1.15, 0, .85), RUST))
    for z, r in ((.74, .137), (1.52, .212)): put(m, 'band', (band[0] * [r, 1.15, r], band[1]), ax(z), facing((.02, .06, 1)), 'club', '#66646f', 'iron', rusty, .3)
    spike = lathe([(.052, -.03), (.045, .02), (.028, .03), (.0, .2)], 6)
    for z, a in ((1.36, 40), (1.4, 205), (1.64, 110), (1.66, 320), (1.2, 330), (1.14, 235)): t = np.radians(a); d = np.array([np.sin(t), np.cos(t), .18]); put(m, 'spike', spike, ax(z) + d * (.19 if z > 1.3 else .165), facing(d, (0, 0, 1)), 'club', '#8a8894', 'iron', rusty, .4)
    wr = m.part('clubwrap', h=.03, mat='leather', col='#8a6038', bone='club', rigid=True, hidden=True, k=.004, paint=lambda v: (v.col.__imul__((.6 + .6 * nz(v, 13))[:, None]), tint(v, np.clip(-v.cur * 1.2, 0, .8), '#2a1a10'))); [wr.torus(ax(z), .068 + .002 * (i % 2), .021, rot=(90 + 9 * (-1) ** i, 4, 0)) for i, z in enumerate(np.linspace(-.1, .47, 15))]

    # a round shield: two colours of some proud village, iron rim, one good bite out of it
    R1 = rotm((-10, 0, 14)); C1 = np.array([-1.3, .74, 1.1]); bite = lambda t, r: r * (1 - (.26 if r > .2 else 0) * np.exp(-((((t - 5.35 + np.pi) % (2 * np.pi)) - np.pi) / .33) ** 2) * (1 + .25 * np.sin(t * 23)))
    F = {'#5f8f3e': ([], []), '#d8c794': ([], [])}
    for q in range(4):
        V, T = F[('#5f8f3e', '#d8c794')[q % 2]]
        for sd in (1, -1):
            o = len(V); A = np.radians(np.linspace(q * 90, q * 90 + 90, 8)); V += [(bite(t, r) * np.sin(t), sd * (.03 + .035 * (1 - (r / .36) ** 2)), bite(t, r) * np.cos(t)) for r in (.09, .2, .345) for t in A]
            for i in range(2):
                for j in range(7): w, x, y, z = o + i * 8 + j, o + i * 8 + j + 1, o + (i + 1) * 8 + j, o + (i + 1) * 8 + j + 1; T += [(w, y, x), (x, y, z)] if sd > 0 else [(w, x, y), (x, z, y)]
    plank = lambda v: (v.col.__imul__((.62 + .3 * nz(v, 8) + .28 * (np.abs(np.sin(v.lx * 26)) > .25))[:, None]), tint(v, np.clip(np.hypot(v.lx, v.lz) - .24, 0, .1) * 5, '#4a3826'))
    for col, (V, T) in F.items(): put(m, 'shieldRound', (np.array(V), np.array(T)), C1, R1 @ np.diag([1, 1, -1]) if False else R1, 'club', col, 'wood', plank)
    put(m, 'shieldRim', lathe([(.325, .026), (.33, .052), (.378, .046), (.392, .0, 1), (.378, -.046), (.33, -.052), (.325, -.026)], 28, r=bite), C1, R1, 'club', '#85838f', 'iron', rusty, .3)
    for sd in (1, -1): put(m, 'boss', lathe([(.13, .05), (.125, .072), (.1, .08), (.09, .11, 1), (.05, .15, 1), (0, .162)], 12), C1, R1 @ np.diag([sd, sd, 1.]), 'club', '#9a98a4', 'steel', None, .3)
    # and a knight's, bent round the wood
    R3 = rotm((10, -72, 0)); C3 = np.array([-1.53, .93, 1.42]); kite = [(-.21, .27), (0, .33), (.21, .27), (.21, .02), (.1, -.22), (0, -.4), (-.09, -.26), (.0, -.1), (-.13, -.02), (-.22, .06)][::-1]
    forged(m, 'shieldKite', kite, set(), .03, .02, C3, R3, 'club', col='#94929e', paint=rusty); ins = [(-.155, .225), (0, .27), (.155, .225), (.155, .03), (.07, -.17), (.05, -.06), (-.05, .02), (-.16, .1)][::-1]
    forged(m, 'kiteField', ins, set(), .042, .012, C3, R3, 'club', col='#553478', mat='wood')

    guide(c, (.14, 2.0, .2), 'chest', .1); guide(c, (.14, 2.0, -.3), 'chest', .1)
    for q in hR.part, hL.part: slim(q, 820, [b], .03)
    mill(m, body=3000, foot=420, boot=(430, 42), cuff=260, ears=420, brows=200, tuft=330, tuftBone=130, hide=900, belt=180, flag=1500, club=(1050, 40), clubwrap=300)
    # his left hand can take the club as well; the right one never lets go, so it needs no help from the rig
    m.info['palm'] = {'hand.L': m.info['palm']['hand.L']}; m.info['grip'] = {'hand.L': [round(float(q), 4) for q in (*hL.w([.085, 0, .045]), *unit(-hL.R[:, 1]))]}; m.info['haft'] = {'club': [*map(float, GR), 0, 0, 1]}; m.info['solid'] = []
    return m
