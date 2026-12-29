"""Goblin Cutpurse - all ears, nose and other people's gold. T1 horde unit: sculpted finely, then thinned to the triangles that carry the form (see `fire`)."""
import json, subprocess
from sculpt import *
import sculpt as _kit
from extra import fade, hug, nz, rope, unit
from human import Hand, forged, lid, ribbon

# ================================================================ small workshop for monsters: sculpt in fine clay, burn it, keep few triangles. The imp and the priest use it too
_THIN = """import {MeshoptSimplifier as S} from 'meshoptimizer'; import fs from 'fs'; await S.ready; S.useExperimentalFeatures = true;
const b = fs.readFileSync(0), n = b.readUInt32LE(0), js = JSON.parse(b.subarray(4, 4 + n).toString()); let o = 4 + n; const out = [], take = (C, k) => { const a = new C(b.buffer.slice(b.byteOffset + o, b.byteOffset + o + k * 4)); o += k * 4; return a; };
for (const [nv, nt, want, wn, wc] of js) { const P = take(Float32Array, nv * 3), A = take(Float32Array, nv * 6), T = take(Uint32Array, nt * 3), r = new Uint32Array(want >= nt ? T : S.simplifyWithAttributes(T, P, 3, A, 6, [wn, wn, wn, wc, wc, wc], null, want * 3, 1, [])[0]); out.push(Buffer.from(new Uint32Array([r.length]).buffer), Buffer.from(r.buffer, r.byteOffset, r.byteLength)); }
fs.writeFileSync(1, Buffer.concat(out));"""
def thinned(jobs):
    """[(points, triangles, normals, colours, how many triangles to keep, weight of normals, weight of colours)] -> the triangles that stay (over the same points)"""
    hd = json.dumps([[len(V), len(T), int(w), wn, wc] for V, T, N, C, w, wn, wc in jobs]).encode(); q = [len(hd).to_bytes(4, 'little'), hd]
    for V, T, N, C, *_ in jobs: q += [np.ascontiguousarray(V, np.float32).tobytes(), np.ascontiguousarray(np.hstack([N, np.sqrt(np.clip(C, 0, 1))]), np.float32).tobytes(), np.ascontiguousarray(T, np.uint32).tobytes()]
    r = subprocess.run(['node', '--input-type=module', '-e', _THIN], input=b''.join(q), stdout=subprocess.PIPE, check=True, cwd=os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')).stdout; o, out = 0, []
    for _ in jobs: n = int.from_bytes(r[o:o + 4], 'little'); out.append(np.frombuffer(r, np.uint32, n, o + 4).reshape(-1, 3).astype(np.int32)); o += 4 + n * 4
    return out
def clay(m, name, h, tris, keep=False, wn=.25, wc=.5, **o):
    """like m.part, but sculpted at the fine spacing h and then thinned to `tris` triangles. keep = also what lies inside other parts"""
    p = m.part(name, h=h, **o); p.tris, p.keep, p.wt = tris, keep, (wn, wc); return p
def thin(q, tris, wn=.25, wc=.5):
    """a finished surface (hand, lid, claw) that may lose triangles"""
    q.tris, q.wt = tris, (wn, wc); return q
def fire(m, thinner={}, dirs=8):
    """turns all clay into finished surfaces. thinner = {name: triangles} for surfaces that the kit made (claws, eyelids)"""
    ps = [p for p in m.parts if hasattr(p, 'tris')]; m.parts = [p for p in m.parts if not hasattr(p, 'tris')]; L = _kit._lib; ct = _kit.ctypes; FP, IP = ct.POINTER(ct.c_float), ct.POINTER(ct.c_int); nodes = [n for p in ps for n in p.nodes]; N = (_kit.Node * len(nodes))(*nodes); P = (_kit.PartRef * len(ps))()
    pool = np.asarray(m.pool or [0], np.float32); pp = pool.ctypes.data_as(FP); lo, hi = map(np.asarray, m.bounds); g = (hi - lo).max() / 60; G = np.stack(np.meshgrid(*[np.arange(lo[i], hi[i] + g, g) for i in range(3)], indexing='ij'), -1).reshape(-1, 3).astype(np.float32); D = np.empty(len(G), np.float32); f = 0
    for i, p in enumerate(ps):
        P[i].first, P[i].count, P[i].noAO = f, len(p.nodes), int(p.noAO); L.evalMany(ct.byref(N, f * ct.sizeof(_kit.Node)), len(p.nodes), pp, G.ctypes.data_as(FP), len(G), D.ctypes.data_as(FP)); q = G[D < g * 1.8]; assert len(q), p.name
        for j in range(3): P[i].lo[j], P[i].hi[j] = q[:, j].min() - g, q[:, j].max() + g
        f += len(p.nodes)
    V, T = np.empty((400000, 3), np.float32), np.empty((800000, 3), np.int32); done = []; jobs = []
    for i, p in enumerate(ps):
        nt = ct.c_int(0); nv = L.contour(ct.byref(N, P[i].first * ct.sizeof(_kit.Node)), P[i].count, pp, P[i].lo, P[i].hi, ct.c_float(p.h), ct.c_float(p.sharp), V.ctypes.data_as(FP), len(V), T.ctypes.data_as(IP), len(T), ct.byref(nt)); assert nv > 0, p.name
        v, t, A = V[:nv].copy(), T[:nt.value].copy(), np.empty((nv, 13), np.float32); L.shade(N, pp, P, len(ps), i, v.ctypes.data_as(FP), nv, ct.c_float(p.h), ct.c_float(m.ao), dirs, A.ctypes.data_as(FP)); em = np.zeros(nv, np.float32) + (p.em if np.isscalar(p.em) else 0)
        if p.paint: q = type('V', (), dict(pos=v, x=v[:, 0], y=v[:, 1], z=v[:, 2], nrm=A[:, 0:3], col=A[:, 3:6], ao=A[:, 7], cur=A[:, 8], mat=A[:, 6], em=em)); p.paint(q); em = q.em
        if not p.keep: t = t[~(A[:, 12] > .016)[t].all(1)]
        done.append((p, v, A, em)); jobs.append((v, t, A[:, 0:3], A[:, 3:6], p.tris, *p.wt))
    late = [q for q in m.meshes if hasattr(q, 'tris') or q.name in thinner]
    for q in late: jobs.append((q.V, q.T, _kit.smooth_normals(q.V, q.T), q.col, getattr(q, 'tris', thinner.get(q.name)), *getattr(q, 'wt', (.25, .5))))
    r = thinned(jobs)
    for (p, v, A, em), t in zip(done, r): m.mesh(p.name, v, t, A[:, 3:6], A[:, 6], (A[:, 9], A[:, 10], A[:, 11]), em=em, cull=None)
    for q, t in zip(late, r[len(done):]): q.T = t
    return m
def ball(m, c, r, gaze, iris, white, bone, pupil=.42, size=.62, glow=0., rim='#1a0f08', dark='#0a0605', K=14, slit=0., name='eye', glint=.17):
    """an eyeball of 150 triangles: iris and pupil round and sharp, a light on the wet surface; the back is left out"""
    ya, pi = np.radians(gaze); f = np.array([np.sin(ya) * np.cos(pi), np.sin(pi), np.cos(ya) * np.cos(pi)]); sx = unit(np.cross([0, 1, 0], f)); sy = np.cross(f, sx); a1 = np.arcsin(size); ap = a1 * pupil; I, W, K0, D = lin(iris), lin(white), lin(rim), lin(dark); V, C, E = [], [], []; c = np.asarray(c, float)
    R = [(0, D, 0), (ap, D, 0), (ap, I * .45, .7), (a1 * .9, I, 1), (a1 * .9, K0, 0), (a1 * 1.06, K0, 0), (a1 * 1.06, W * .8, 0), (a1 * 1.5, W, 0), (1.75, W * np.array([.62, .42, .34]), 0)]
    for a, col, em in R:
        for k in range(K): u = 2 * np.pi * (k + .5) / K; q = a / np.hypot(np.cos(u) / (1 - .7 * slit), np.sin(u) / (1 + .6 * slit)) if slit and a and a <= ap else a; V.append(c + r * (f * np.cos(q) + (sx * np.cos(u) + sy * np.sin(u)) * np.sin(q))); C.append(col * (1 - .32 * max(0, np.sin(u)) * (a > ap))); E.append(em * glow)
    n = len(R); T = [q for i in range(n - 1) for k in range(K) for q in ((i * K + k, (i + 1) * K + k, i * K + (k + 1) % K), (i * K + (k + 1) % K, (i + 1) * K + k, (i + 1) * K + (k + 1) % K))]; T = np.array(T); V = np.array(V); a, b, d = V[T[:, 0]], V[T[:, 1]], V[T[:, 2]]; T = T[np.linalg.norm(np.cross(b - a, d - a), axis=1) > 1e-10]
    if (np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]]) * (V[T].mean(1) - c)).sum() < 0: T = T[:, [0, 2, 1]]
    def lit(v): v.ao[:] = 1; v.cur[:] = 0; v.em[:] += np.where(v.em > 0, 0, .12)
    m.mesh(name, V, T, np.array(C), 'eye', bone, lit, em=np.array(E), cull=None); d = unit(f + .36 * sx * size * 1.3 + .44 * sy * size * 1.3); p = unit(np.cross(d, [0, 1, 0])); w = np.cross(d, p); P = np.array([c + r * (1.012 * d + glint * (p * np.cos(t) + w * np.sin(t))) for t in np.linspace(0, 2 * np.pi, 7)[:-1]]); T = np.array([(0, i, i + 1) for i in range(1, 5)])
    if np.cross(P[1] - P[0], P[2] - P[0]) @ d < 0: T = T[:, [0, 2, 1]]
    m.mesh('glint', P, T, '#e6ecf6', 'glow', bone, cull=None)
def spike(m, name, pts, bone, col, mat='bone', k=5, up=(0, 0, 1), flat=1., paint=None):
    """a tooth, claw or thorn: (x, y, z, r) from the root to the point"""
    P = np.asarray(pts, float); V, T = ribbon(P[:, :3], np.tile(np.asarray(up, float), (len(P), 1)), P[:, 3] * flat, P[:, 3], k); return m.mesh(name, V, T, col, mat, bone, paint, cull=None)
def cord(m, name, pts, r, bone, col, mat='leather', k=5, up=(0, 0, 1), n=None, flat=1., paint=None):
    """a rope, seam or strap through points"""
    P = np.asarray(pts, float); P = spline(P, n) if n else P; r = np.full(len(P), r) if np.isscalar(r) else np.interp(np.linspace(0, 1, len(P)), np.linspace(0, 1, len(r)), r); V, T = ribbon(P, np.tile(np.asarray(up, float), (len(P), 1)) if np.ndim(up) == 1 else np.asarray(up, float), r * flat, r, k); return m.mesh(name, V, T, col, mat, bone, paint, cull=None)
def turned(m, name, prof, at, bone, col, mat='gold', R=np.eye(3), segs=12, soft=(), paint=None, em=None, arc=360.):
    """turned on a lathe: (radius, height) points round local Y, a hard edge at every point that `soft` does not name"""
    V, T = [], []; n = segs + (arc < 360); R = np.asarray(R, float); P = np.asarray(prof, float); runs = [[0]]
    for i in range(1, len(P)):
        runs[-1].append(i)
        if i < len(P) - 1 and i not in soft: runs.append([i])
    for q in runs:
        O = []
        for i in q: k = n if P[i][0] > 1e-6 else 1; O.append((len(V), k)); V += [(P[i][0] * np.sin(a), P[i][1], P[i][0] * np.cos(a)) for a in np.radians(np.arange(k) * arc / segs)]
        for (o, k), (o2, k2) in zip(O, O[1:]):
            for b in range(segs): c = (b + 1) % n; A, B, C, D = o + b % k, o + c % k, o2 + b % k2, o2 + c % k2; T += ([(A, B, D)] if k > 1 else []) + ([(A, D, C)] if k2 > 1 else [])
    V, T = np.array(V, float), np.array(T); a, b, c = V[T[:, 0]], V[T[:, 1]], V[T[:, 2]]; T = T if np.einsum('ij,ij->i', a, np.cross(b, c)).sum() > 0 else T[:, [0, 2, 1]]; T = T if np.linalg.det(R) > 0 else T[:, [0, 2, 1]]
    return m.mesh(name, V @ R.T + np.asarray(at, float), T, col, mat, bone, paint, em=em, cull=None)
def brick(m, name, at, half, bone, col, mat='iron', R=np.eye(3), taper=1., paint=None):
    """a box with hard edges (taper = size of the top)"""
    h = np.asarray(half, float); V, T = [], []; R = np.asarray(R, float)
    for ax in range(3):
        for s in (1, -1):
            o = len(V); u, w = (ax + 1) % 3, (ax + 2) % 3
            for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1)): q = np.zeros(3); q[ax], q[u], q[w] = s, a, b; k = taper if q[1] > 0 else 1; V.append(q * h * [k, 1, k])
            T += [(o, o + 1, o + 2), (o, o + 2, o + 3)] if s > 0 else [(o, o + 2, o + 1), (o, o + 3, o + 2)]
    return m.mesh(name, np.array(V) @ R.T + np.asarray(at, float), np.array(T), col, mat, bone, paint, cull=None)
def sheet(m, name, G, bone, col, mat='team', thick=.004, paint=None, loop=False, inner=None):
    """cloth or the skin of a wing: a grid of points (rows, columns) with a front and a back that meet at the edges. loop = the last column joins the first; inner = a point behind it: only the side that looks away from there is made. bone may be (first, second, weights as a grid)"""
    G = np.asarray(G, float); r, c = G.shape[:2]; du = np.gradient(np.concatenate([G[:, -1:], G, G[:, :1]], 1), axis=1)[:, 1:-1] if loop else np.gradient(G, axis=1); n = np.cross(du, np.gradient(G, axis=0)); n /= np.linalg.norm(n, axis=2, keepdims=True) + 1e-12; w = np.ones((r, c)); w[[0, -1]] = 0
    if not loop: w[:, [0, -1]] = 0
    if inner is not None: n *= np.sign((n * (G - np.asarray(inner, float))).sum()); w[:] = 0
    V = (G + n * (w * thick)[..., None]).reshape(-1, 3); T = np.array([q for i in range(r - 1) for j in range(c if loop else c - 1) for a, b, d, e in ((i * c + j, i * c + (j + 1) % c, (i + 1) * c + j, (i + 1) * c + (j + 1) % c),) for q in ((a, b, e), (a, e, d))]); g = np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]])
    if (g * n.reshape(-1, 3)[T[:, 0]]).sum() < 0: T = T[:, [0, 2, 1]]
    T = T[np.linalg.norm(g, axis=1) > 1e-9]; k = 1 if inner is not None else 2
    if k == 2: V = np.vstack([V, (G - n * (w * thick)[..., None]).reshape(-1, 3)]); T = np.vstack([T, T[:, [0, 2, 1]] + r * c])
    if not isinstance(bone, str): bone = tuple(q if isinstance(q, str) else np.tile(np.broadcast_to(np.asarray(q, float), (r, c)).ravel(), k) for q in bone)
    return m.mesh(name, V, T, col, mat, bone, paint, cull=None)
def planks(m, name, L, bone, mat='wood', paint=None):
    """flat pieces with hard edges between them: [(grid of points, colour, a point behind the surface)]"""
    V, T, C = [], [], []
    for G, col, back in L:
        G = np.asarray(G, float); r, c = G.shape[:2]; o = len(V); t = [q for i in range(r - 1) for j in range(c - 1) for q in ((i * c + j, i * c + j + 1, (i + 1) * c + j + 1), (i * c + j, (i + 1) * c + j + 1, (i + 1) * c + j))]; P = G.reshape(-1, 3)
        if sum(np.cross(P[b] - P[a], P[d] - P[a]) @ (P[a] - np.asarray(back, float)) for a, b, d in t) < 0: t = [(a, d, b) for a, b, d in t]
        V += list(P); T += [(a + o, b + o, d + o) for a, b, d in t]; C += [lin(col) if isinstance(col, str) else np.asarray(col)] * len(P)
    return m.mesh(name, np.array(V), np.array(T), np.array(C), mat, bone, paint, cull=None)
def mix(v, c, w): v.col[:] = fade(v.col, lin(c), w)
def near(v, L):
    """how far every point is from a line of points"""
    from scipy.spatial import cKDTree; return cKDTree(spline(np.asarray(L, float), 80)).query(v.pos)[0]
def coin(m, at, rot, bone, r=.056, t=.0085, segs=8, under=False): turned(m, 'coin', [(0, t * .45), (r * .74, t * .45), (r * .8, t), (r, t), (r, -t)] + [(0, -t)] * under, at, bone, '#f0b02a', 'gold', rotm(rot), segs, paint=lambda v: v.em.__iadd__(.22))

# ================================================================ the goblin
SK, SKD, SKL, PINK, SACK, GOLD, LEA, TEAM = '#5d8633', '#23391f', '#8ca446', '#a8502f', '#94703f', '#f2b32c', '#54331f', '#a8a8a8'

def make():
    B = {
        'root': (None, (0, 0, 0)), 'hips': ('root', (0, .37, -.03)), 'spine': ('hips', (0, .47, -.03)), 'chest': ('spine', (0, .58, 0)),
        'neck': ('chest', (0, .68, .05)), 'head': ('neck', (0, .76, .09)), 'jaw': ('head', (0, .83, .14)), 'nose': ('head', (0, .94, .24)),
        'ear*': ('head', (.14, .93, .07)), 'earB*': ('ear*', (.34, .99, .02)), 'knot': ('head', (-.13, .95, -.06)),
        'clav*': ('chest', (.06, .66, 0)), 'armU*': ('clav*', (.15, .66, 0)), 'armL*': ('armU*', (.25, .53, -.02)), 'hand*': ('armL*', (.33, .40, .05)), 'shiv': ('hand.R', (-.35, .37, .08)),
        'legU*': ('hips', (.085, .36, -.01)), 'legL*': ('legU*', (.15, .215, .05)), 'foot*': ('legL*', (.145, .07, -.03)),
        'bag': ('chest', (.13, .79, -.04)), 'bagB': ('bag', (.07, .64, -.33)), 'coinA': ('root', (.6, .05, -.6)), 'coinB': ('root', (-.6, .05, -.6)),
    }
    NK = (.165, .75, .085); ND = (0, .77, -.64)                                     # where the left fist holds the neck of the sack, thumb towards the shoulder
    m = Model('goblin', B, 1.15, bounds=((-.75, -.05, -.75), (.75, 1.3, .75)), info={'tip': {'shiv': [-.36, .36, .5]}, 'mouth': [0, .85, .27], 'haft': {'bag': [*NK, *ND]}})

    def skin(v): n = nz(v, 26); v.col[:] *= (.84 + .3 * n)[:, None]; mix(v, SKD, np.clip(-v.nrm[:, 1] * .75 + .1, 0, .9)); mix(v, SKL, np.clip(v.nrm[:, 1] * .5 - .1, 0, .4)); mix(v, '#2c4220', np.clip(nz(v, 61, 5) * 2.6 - 1.9, 0, .55))

    # ---------------------------------------------------------------- head: a wedge with cheekbones, a sly brow, and a nose that arrives before he does
    EY, ER = np.array([.0685, .9395, .1790]), .0365
    H = clay(m, 'head', .0082, 1690, mat='skin', col=SK, k=.03, bone='head')
    H.ellipsoid((0, .925, .072), (.150, .122, .142)); H.ellipsoid((.088, .884, .142), (.056, .033, .062), rot=(0, 28, 16), mirror=True, k=.03); H.ellipsoid((0, .832, .150), (.094, .052, .092), bone='jaw'); H.capsule((0, .812, .196), (0, .778, .243), .036, .021, bone='jaw'); H.capsule((0, .72, .06), (0, .82, .09), .055, .06, bone='neck')
    H.tube([(0, .964, .222, .020), (.040, .970, .230, .026), (.094, .999, .197, .023), (.140, 1.004, .118, .009)], mirror=True, k=.014, n=9)
    H.ellipsoid((.0700, .940, .226), (.044, .030, .040), rot=(0, 22, 12), op='sub', mirror=True, k=.010)
    grin = np.array([(-.124, .908), (-.100, .874), (-.056, .850), (0, .842), (.056, .847), (.098, .866), (.116, .893)]); M = hug(H, np.column_stack([grin, np.full(7, .45)])); mr = np.array([.003, .010, .0145, .015, .0145, .010, .003])
    H.tube(np.column_stack([M + np.array([0, .0165, .001]), [.004, .008, .010, .010, .010, .008, .004]]), k=.010, n=20); H.tube(np.column_stack([M - np.array([0, .0165, .001]), [.004, .008, .011, .011, .011, .008, .004]]), k=.010, n=20, bone='jaw'); H.tube(np.column_stack([M, mr]), op='sub', k=.004, n=20)
    fold = hug(H, [(x, y, .45) for x, y in ((.050, .908), (.088, .902), (.122, .880), (.128, .860))]); H.tube(np.column_stack([fold, [.002, .005, .005, .002]]), op='sub', mirror=True, k=.008, n=9)
    nb = dict(bone='nose'); H.tube([(0, .966, .200, .026), (0, .966, .262, .032), (0, .940, .326, .037), (0, .896, .378, .040)], flat=.80, side=(1, 0, 0), n=10, k=.020, **nb); H.ellipsoid((0, .868, .394), (.041, .043, .037), k=.02, **nb); H.ellipsoid((.034, .874, .356), (.022, .021, .031), rot=(-32, 0, 0), mirror=True, k=.010, **nb)
    H.ellipsoid((.0225, .846, .372), (.0115, .018, .017), op='sub', mirror=True, k=.005, **nb); H.sphere((.031, .945, .316), .0115, k=.005, **nb)
    def face(v):
        skin(v); x, y, z = np.abs(v.x), v.y, v.z; g = lambda cx, cy, rx, ry: np.exp(-(((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2)) * (z > .1)
        mix(v, PINK, np.clip(np.clip((z - .30) * 7, 0, .85) + g(.1, .888, .05, .03) * .42 + g(0, .785, .04, .02) * .25, 0, .9)); mix(v, '#2b1a1e', .82 * g(.070, .940, .050, .036)); mix(v, '#7a4a38', .5 * g(.074, .908, .034, .010)); mix(v, SKD, np.clip(-v.cur * 1.4, 0, .6))
        d = near(v, M); mix(v, '#4c5a26', np.clip((.030 - d) / .008, 0, .7)); mix(v, '#1e0709', np.clip((.0135 - d) / .003, 0, 1)); mix(v, '#1d0d0a', np.clip(1.2 - np.linalg.norm((v.pos * [1, 1, 1] - np.array([0, .846, .372])) * [0, 1, 1] + np.column_stack([x - .0225, 0 * x, 0 * x]), axis=1) / .015, 0, 1)); mix(v, '#c0835a', np.clip(1.4 - np.linalg.norm(v.pos - [.034, .947, .322], axis=1) / .012, 0, .8))
    H.paint = face
    for s in (1, -1):
        c = EY * [s, 1, 1]; gz = (9 * s, -5); ball(m, c, ER, gz, '#c4541a', '#e8cf62', 'head', pupil=.46, size=.60, glow=.5, K=12)
        thin(lid(m, 'lidU', c, ER, gz, 'head', '#4d6d2b', cut=17, tilt=-15 * s, thick=.13), 70); thin(lid(m, 'lidD', c, ER, gz, 'head', '#4a5a2c', cut=-25, tilt=-6 * s, low=True, thick=.12), 60)
    tq = spline(np.column_stack([M, mr]), 60); tooth = lambda u: tq[int(round(u * 60))]
    for u, L, r, up, c in ((.20, .017, .0072, 0, 0), (.29, .030, .0098, 0, 0), (.38, .016, .0085, 0, 0), (.62, .018, .0088, 0, 1), (.71, .034, .0105, 0, 0), (.80, .016, .0072, 0, 0), (.25, .015, .0070, 1, 0), (.335, .017, .0078, 1, 0), (.665, .028, .0092, 1, 0), (.755, .014, .0068, 1, 0)):
        x, y, z, q = tooth(u); d = 1 if up else -1; spike(m, 'tooth', [(x, y - d * (q + .004), z - .004, r), (x * 1.01, y - d * (q - L * .55), z + .003, r * .74), (x, y - d * (q - L), z + .001, .0012)], 'jaw' if up else 'head', GOLD if c else ('#e4d6a4', '#cdb878')[int(u * 50) % 2], 'gold' if c else 'bone', k=4, paint=lambda v: v.ao.__setitem__(slice(None), np.maximum(v.ao, .75)))

    # ---------------------------------------------------------------- ears: thin leaves with a rolled rim; one has been caught in a door
    ea = np.array([(.105, .940, .075), (.215, .985, .052), (.345, 1.000, .015), (.470, .975, -.045), (.588, .912, -.108)]); es = unit(np.array([-.1, .75, -.65])); en = unit(np.array([.30, .64, .70])); ew = np.array([.0098, .0175, .0178, .0118, .0012])
    def ears(v):
        skin(v); k = np.clip(v.nrm @ en * 1.6 - .5, 0, 1) if False else np.clip((np.column_stack([np.abs(v.nrm[:, 0]), v.nrm[:, 1:]]) @ en) * 2.2 - 1.0, 0, 1); a = np.abs(v.x); d = near(type('q', (), dict(pos=np.column_stack([a, v.y, v.z]))), ea); w = np.interp(a, ea[:, 0], ew * 4.6)
        inn = k * np.clip((w * .86 - d) / (w * .2 + .002), 0, 1) * np.clip((a - .15) * 14, 0, 1); mix(v, PINK, inn * .85); mix(v, '#6d2c20', inn * np.clip(1 - np.abs(np.sin(a * 38 + 60 * (v.y - .9))) / .3, 0, 1) * .5); mix(v, '#54251a', np.clip(1 - np.abs(a - .16) * 18, 0, 1) * k * .6)
    E = clay(m, 'ears', .0085, 470, mat='skin', col=SK, k=.012, mirror=True, paint=ears); E.tube(np.column_stack([ea[:3], ew[:3]]), flat=4.6, side=es, bone='ear*', n=9); E.tube(np.column_stack([ea[2:], ew[2:]]), flat=4.6, side=es, bone='earB*', n=9)
    for a, b, bn in ((0, 3, 'ear*'), (2, 5, 'earB*')): E.tube(np.column_stack([ea + en * .0165, ew * np.array([.6, .95, .95, .85, .2])])[a:b], flat=3.6, side=es, bone=bn, op='sub', k=.006, n=9)
    E.tube([(*(ea[0] + en * .012), .012), (*(ea[1] + en * .008 - es * .012), .010), (*(ea[2] + en * .004 - es * .010), .004)], bone='ear*', k=.012, n=8)
    for x, y, z, r in ((.438, 1.046, -.082, .026), (.300, .938, .060, .015)): E.sphere((x, y, z), r, op='sub', k=.003, mirror=False, bone='earB.L')
    E.sphere((-.395, .930, .014), .019, op='sub', k=.003, mirror=False, bone='earB.R')
    rg = turned(m, 'earring', [(.026 + .0062 * np.cos(a), .0062 * np.sin(a)) for a in np.linspace(0, 2 * np.pi, 5)], (.262, .913, .083), 'ear.L', GOLD, 'gold', rotm((78, 0, 24)), 9, soft=range(5))

    # ---------------------------------------------------------------- bandana in the owner's colour: pleats run to the knot, the hem is folded over
    def cloth(v): v.col[:] *= (.80 + .34 * nz(v, 19))[:, None]; mix(v, '#4c4c4c', np.clip(-v.cur * 1.6, 0, .6)); mix(v, '#f4f4f4', np.clip(v.cur * 1.2 - .1, 0, .5)); mix(v, '#f0f0f0', .85 * (np.abs(v.y - .953 - .34 * (v.z - .055)) < .021)); st = (np.abs(v.y - .984 - .34 * (v.z - .055)) < .0045) & (np.sin(np.arctan2(v.x, v.z - .055) * 34) > .1); mix(v, '#e8e8e8', st * .8)
    sc = clay(m, 'scarf', .0120, 380, mat='team', col=TEAM, bone='head', k=.012, paint=cloth); KN = np.array([-.142, .945, -.088])
    with sc.group(): sc.ellipsoid((0, .968, .055), (.174, .164, .172), disp=('lump', .006, 9)); sc.plane((0, -1, .34), (0, 1.005, .2), op='clip', k=0)
    for x, y, z in ((-.10, 1.09, .14), (0, 1.12, .12), (.10, 1.09, .10), (.15, 1.03, .06), (.13, 1.04, -.06), (-.165, 1.02, .08)):
        a, b = unit(KN - [0, .968, .055]), unit(np.array([x, y, z]) - [0, .968, .055]); q = [np.array([0, .968, .055]) + unit(a * (1 - t) + b * t) * np.array([.174, .164, .172]) * 1.0 for t in (.05, .35, .7, 1.05)]; sc.tube([(*p, r) for p, r in zip(q, (.020, .017, .011, .003))], k=.018, n=9)
    sc.torus((0, .951, .055), .166, .0235, rot=(-19, 0, 0), k=0); sc.torus((0, .969, .053), .165, .021, rot=(-17, 0, 0), k=0); sc.sphere(KN, .045, bone='knot', disp=('ridge', .006, 40))
    kn = clay(m, 'knot', .0105, 130, mat='team', col=TEAM, k=.006, bone='knot', paint=cloth); kn.tube([(-.14, .95, -.08, .011), (-.225, .915, -.14, .012), (-.335, .835, -.165, .012), (-.385, .770, -.150, .010)], flat=3.6, side=(.1, .7, -.6), n=9); kn.tube([(-.13, .93, -.08, .011), (-.18, .85, -.16, .012), (-.215, .745, -.205, .011)], flat=3.6, side=(.8, .2, .3), n=8); kn.extrude([(-.03, .02), (.03, .02), (0, -.05)], .05, at=(-.392, .762, -.150), rot=(0, 30, -35), op='sub', k=0)

    # ---------------------------------------------------------------- wiry body, laced vest, somebody else's breeches
    def leather(v): n = nz(v, 17); v.col[:] *= (.70 + .5 * n)[:, None]; mix(v, '#8a5c36', np.clip(v.cur * 1.6, 0, .6)); mix(v, '#21130b', np.clip(.55 - v.ao, 0, .5))
    b = clay(m, 'body', .0125, 260, mat='skin', col=SK, k=.03, paint=lambda v: (skin(v), mix(v, SKL, .6 * (np.abs(v.x) < .07) * (v.z > .05) * (v.y < .7) * (v.y > .47))))
    b.ellipsoid((0, .60, -.005), (.135, .115, .110), bone='chest'); b.ellipsoid((0, .50, .012), (.118, .10, .108), bone='spine'); b.capsule((.125, .667, 0), (.25, .53, -.02), .046, .036, bone='armU*', mirror=True); b.sphere((.253, .527, -.026), .040, bone='armL*', mirror=True, k=.02); b.capsule((.262, .512, -.012), (.327, .405, .046), .043, .0275, bone='armL*', mirror=True)
    b.capsule((.147, .245, .05), (.145, .085, -.022), .050, .034, bone='legL*', mirror=True); b.ellipsoid((.146, .165, -.008), (.040, .052, .042), bone='legL*', mirror=True)
    ve = clay(m, 'vest', .0115, 300, mat='leather', col=LEA, k=.03, paint=leather)
    ve.ellipsoid((0, .590, -.008), (.156, .130, .128), bone='chest'); ve.ellipsoid((0, .495, -.002), (.139, .108, .122), bone='spine'); ve.extrude([(-.066, .75), (.066, .75), (.040, .60), (.020, .485), (-.020, .485), (-.040, .60)], .2, at=(0, 0, .2), op='sub', k=.008, bone='chest'); ve.sphere((0, .725, .02), .080, op='sub', k=.01, bone='chest'); ve.sphere((.168, .668, 0), .062, op='sub', k=.01, bone='chest', mirror=True); ve.plane((0, -1, 0), (0, .437, 0), op='clip', k=.004)
    ve.tube([(.074, .705, .052, .012), (.050, .640, .106, .014), (.034, .580, .120, .013), (.022, .500, .118, .010)], bone='chest', mirror=True, k=.006, n=9, col='#7a5233')
    for y, w, z in ((.636, .040, .121), (.590, .031, .128), (.546, .023, .128)): [cord(m, 'lace', [(-w * s, y + .018, z - .008), (0, y, z + .008), (w * s, y - .018, z - .006)], .0055, 'chest' if y > .55 else 'spine', '#c9a468', k=3) for s in (1, -1)]
    def rags(v): v.col[:] *= (.74 + .42 * nz(v, 15))[:, None]; mix(v, '#281b30', np.clip(-v.cur * 1.5, 0, .6)); mix(v, '#8b6f4a', ((np.abs(v.x + .115) < .036) & (np.abs(v.y - .318) < .034) & (v.z > 0)) * .95); mix(v, '#2f2233', np.clip((.27 - v.y) * 12, 0, .6))
    br = clay(m, 'breeches', .0125, 240, mat='cloth', col='#50395a', k=.03, paint=rags); br.ellipsoid((0, .402, -.022), (.146, .088, .124), bone='hips'); br.capsule((.088, .365, -.012), (.140, .262, .034), .092, .078, bone='legU*', mirror=True, disp=('ridge', .005, 26))
    for a in range(0, 360, 60): u = np.radians(a + 20); br.capsule((.142 + .052 * np.sin(u), .262, .042 + .052 * np.cos(u)), (.146 + .070 * np.sin(u), .208 - .02 * (a % 120 > 0), .046 + .070 * np.cos(u)), .023, .009, bone='legU*', mirror=True, k=.014)
    belt = clay(m, 'belt', .0115, 100, mat='leather', col='#2c1a10', bone='hips', paint=leather); belt.cyl((0, .452, -.004), .150, .021, ez=.89, rnd=.008)
    bx = lambda *a, **k: brick(m, 'buckle', *a, 'hips', GOLD, 'gold', **k); bx((0, .481, .138), (.036, .0075, .009)); bx((0, .423, .138), (.036, .0075, .009)); bx((.032, .452, .138), (.0075, .034, .009)); bx((-.032, .452, .138), (.0075, .034, .009)); bx((.006, .452, .146), (.030, .0055, .006))
    pu = clay(m, 'purse', .0095, 90, mat='leather', col='#7d2f22', k=.014, bone='hips', paint=leather); pu.ellipsoid((-.137, .392, .070), (.044, .046, .038), disp=('lump', .006, 26)); pu.cone((-.137, .440, .070), .020, .032, .016); cord(m, 'string', [(-.137 + .022 * np.sin(a), .433, .070 + .020 * np.cos(a)) for a in np.linspace(0, 2 * np.pi, 8)], .006, 'hips', GOLD, 'gold', k=4, up=(0, 1, 0))
    wr = clay(m, 'wraps', .0090, 170, mat='cloth', col='#b8a47c', k=.004, paint=lambda v: (v.col.__imul__((.72 + .4 * nz(v, 24))[:, None]), mix(v, '#5b4a34', np.clip(-v.cur * 2, 0, .7)))); A0, A1 = np.array([.262, .512, -.012]), np.array([.327, .405, .046]); ad = unit(A1 - A0); X0 = unit(np.cross(ad, [0, 0, 1.])); M0 = np.column_stack([X0, ad, np.cross(X0, ad)])
    for i, u in enumerate((.42, .60, .78, .95)): wr._add('torus', [.0405 - .0105 * u, .0125, 1.2, 1], A0 + (A1 - A0) * u, R=M0 @ rotm((9 * (-1) ** i, 0, 7)), bone='armL*', mirror=True)
    wr._add('torus', [.0335, .0125, 1.1, 1], (.145, .112, -.012), R=rotm((14, 0, 6)), bone='legL.L'); wr._add('torus', [.0335, .0125, 1.1, 1], (.145, .136, -.004), R=rotm((8, 0, -8)), bone='legL.L')

    # big bare feet: three toes, black nails, the dust of the whole road
    ft = clay(m, 'feet', .0092, 310, mat='skin', col='#6b7a34', k=.018, mirror=True, bone='foot*', paint=lambda v: (skin(v), mix(v, '#3a2c1a', np.clip((.04 - v.y) * 18, 0, .8)), mix(v, SKD, np.clip(-v.cur * 1.5, 0, .6)))); ft.ellipsoid((.145, .042, -.052), (.038, .042, .044)); ft.capsule((.145, .066, -.020), (.158, .044, .110), .038, .043, fz=.82)
    for (dx, tx, tz), r in zip(((-.034, -.052, .182), (.008, .010, .214), (.046, .068, .176)), (.0265, .0285, .0245)): ft.tube([(.158 + dx, .040, .105, r), (.158 + (dx + tx) * .5, .050, (.105 + tz) / 2 + .008, r * .92), (.158 + tx, .028, tz, r * .95)], n=8, k=.008); [spike(m, 'nail', [(s * (.158 + tx), .040, tz + .008, .0135), (s * (.158 + tx * 1.10), .036, tz + .034, .0105), (s * (.158 + tx * 1.14), .014, tz + .052, .002)], 'foot.L' if s > 0 else 'foot.R', '#2b2118', 'horn', k=4) for s in (1, -1)]

    # ---------------------------------------------------------------- hands: long fingers, one closed round the shiv, one round the neck of the sack
    HR = np.array([-.3818, .3194, .0691]); hk = dict(long=.12, morph={'fingers-length-incr': .6, 'old': .6, 'muscle': .4}, skin='#66802f', claws='#2b2118', paint=lambda v: (v.col.__imul__((.86 + .28 * nz(v, 34))[:, None]), mix(v, '#33451c', np.clip(-v.nrm[:, 1] * .6, 0, .5))))
    for h in (Hand(m, 'R', (-.33, .40, .05), 1.02, haft=(HR, (0, 0, 1), .0185), **hk), Hand(m, 'L', (.33, .40, .05), 1.02, haft=(HR * [-1, 1, 1], (0, 0, 1), .031), **hk)): thin(h.part, 600, .3, .2)

    # ---------------------------------------------------------------- the swag bag: patched, overstuffed, already leaking
    TR = np.array([.105, .900, -.350])                      # the tear
    def sack(v):
        n = nz(v, 13); v.col[:] *= (.76 + .4 * n)[:, None]; mix(v, '#4b3520', np.clip((.62 - v.y) * 2.2, 0, .55)); mix(v, '#3c2917', np.clip(-v.cur * 1.7, 0, .7)); mix(v, '#b8925a', np.clip(v.cur * 1.2 - .1, 0, .45))
        q = ((v.x - TR[0]) / .115) ** 2 + ((v.z - TR[2]) / .105) ** 2 + ((v.y - TR[1]) / .10) ** 2; mix(v, '#1d1209', np.clip((1 - q) * 6, 0, 1)); mix(v, '#c9a25e', np.clip(1 - np.abs(q - 1.12) / .10, 0, 1) * .6)
    bg = clay(m, 'bag', .0165, 390, mat='cloth', col=SACK, k=.05, paint=sack); bg.ellipsoid((.07, .64, -.33), (.255, .275, .24), bone='bagB', disp=('lump', .013, 7.5)); bg.ellipsoid((-.05, .52, -.36), (.15, .15, .14), bone='bagB')
    for a, y, r in ((-150, .60, .05), (-120, .50, .045), (165, .47, .05), (120, .58, .05), (80, .52, .045), (-170, .70, .045)): u = np.radians(a); bg.sphere((.07 + .235 * np.sin(u), y, -.33 + .215 * np.cos(u)), r, bone='bagB', k=.025)   # coins and candlesticks push against the cloth
    bg.tube([(.095, .84, -.215, .105), (.128, .845, -.085, .058), (.158, .800, .030, .037), (.165, .752, .083, .0305)], bone='bag', n=12, k=.05); bg.ellipsoid(tuple(TR + [0, .035, 0]), (.082, .050, .076), op='sub', k=.012, bone='bagB')
    for a in range(0, 360, 45): u = np.radians(a); q0 = np.array([.128, .845, -.085]); e1, e2 = np.array([1., 0, 0]), np.array([0, .9, .45]); w = np.cos(u) * e1 + np.sin(u) * e2; bg.tube([(*(np.array([.158, .800, .030]) + w * .030), .010), (*(q0 + w * .052), .014), (*(np.array([.09, .80, -.245]) + w * .135), .010)], bone='bag', k=.014, n=8)   # folds that run into the neck
    fr = clay(m, 'ruffle', .0105, 130, mat='cloth', col=SACK, k=.006, bone='bag', paint=sack); fd = unit(np.array([0, -.77, .64])); fx = np.array([1., 0, 0]); fz_ = np.cross(fx, fd)
    for i in range(7): u = 2 * np.pi * i / 7; w = np.cos(u) * fx + np.sin(u) * fz_; c = np.array(NK) + fd * .036; fr.tube([(*(c + w * .012 - fd * .012), .018), (*(c + w * .030 + fd * .022), .017), (*(c + w * (.056 + .010 * (i % 2)) + fd * (.052 + .012 * (i % 3))), .009)], n=7, k=.010)
    tw = [np.array([.143, .826, -.030]) + .047 * (np.cos(a) * fx + np.sin(a) * np.array([0, .86, .5])) + np.array([.03, -.045, .115]) * (a / 12.6 - .5) * .28 for a in np.linspace(0, 12.6, 15)]; cord(m, 'tie', tw, .0085, 'bag', '#d8b566', 'leather', k=4, up=(0, .6, 1))
    pn = unit(np.array([-.17, .065, -.17])); p1 = unit(np.cross([0, 1, 0], pn)); p2 = np.cross(pn, p1); sew = lambda a, b, off: hug(bg, np.array([.07, .64, -.33]) + pn * .33 + np.outer(a, p1) + np.outer(b, p2), -pn, off); g = np.linspace(-1, 1, 5); ga, gb = (q.ravel() for q in np.meshgrid(g, g))
    PT = np.array([q for i in range(4) for j in range(4) for q in ((i * 5 + j, i * 5 + j + 1, i * 5 + j + 6), (i * 5 + j, i * 5 + j + 6, i * 5 + j + 5))]); m.mesh('patch', sew(ga * (.086 + .006 * gb), gb * (.094 - .007 * ga), .004), PT, '#6a4a78', 'cloth', 'bagB', lambda v: v.col.__imul__((.8 + .4 * nz(v, 24))[:, None]), cull=None)
    for a, b, ha in ((-.087, .055, 1), (-.085, 0, 1), (-.083, -.055, 1), (.090, .055, 1), (.086, 0, 1), (.083, -.055, 1), (-.035, .094, 0), (.035, .090, 0)): t = np.array([-.014, 0, .014]); cord(m, 'stitch', sew(a + t * ha, b + t * (1 - ha), .006), [.003, .006, .003], 'bagB', '#dcc48c', k=3, up=pn)
    for x, y, z, r in ((.100, .925, -.345, (10, 0, -12)), (.158, .915, -.318, (38, 20, -40)), (.048, .922, -.316, (44, 0, 30)), (.128, .912, -.402, (-44, 0, -22)), (.052, .905, -.392, (-30, 30, 34)), (.110, .957, -.338, (24, 0, 16))): coin(m, (x, y, z), r, 'bagB')
    for n_, x in (('coinA', .6), ('coinB', -.6)): coin(m, (x, .05, -.6), (0, 0, 0), n_, under=True)   # parked outside the sack; clips let them fall out

    # ---------------------------------------------------------------- rusty shiv, longer than is polite: a stolen sword blade that has opened many locks
    SR = np.array([[0, 1., 0], [0, 0, 1], [1, 0, 0]]); S0 = np.array([HR[0], HR[1], 0])
    def rust(v): k = nz(v, 44); mix(v, '#8a3f1c', np.clip(k * 2.6 - 1.25, 0, .85) * (v.edge < .5)); mix(v, '#59311c', np.clip((.24 - v.z) * 6, 0, .7) * (v.edge < .5))
    forged(m, 'blade', [(.150, -.027), (.185, -.052), (.275, -.074), (.292, -.052), (.312, -.078), (.395, -.070), (.407, -.050), (.430, -.064), (.500, -.030), (.590, .046), (.500, .052), (.380, .042), (.250, .035), (.150, .027)], {1, 2, 3, 4, 5, 6, 7, 8, 9}, .0115, .024, S0, SR, 'shiv', col='#7d6354', edge='#d3d8dc', mat='iron', paint=rust)
    brick(m, 'guard', S0 + [0, 0, .150], (.058, .015, .012), 'shiv', '#8a6a34', 'gold', paint=lambda v: v.col.__imul__(.9)); turned(m, 'grip', [(0, -.040), (.020, -.040), (.023, -.020), (.0165, -.014), (.0165, .0), (.0165, .060), (.0195, .075), (.0165, .090), (.0195, .105), (.0165, .120), (.0180, .142)], S0, 'shiv', '#5a2f22', 'leather', np.array([[1., 0, 0], [0, 0, -1], [0, 1, 0]]), 8, soft=range(3, 11)); turned(m, 'pommel', [(0, -.026), (.018, -.020), (.026, 0), (.018, .020), (0, .026)], S0 + [0, 0, -.052], 'shiv', '#8a6a34', 'gold', segs=8, soft=(1, 2, 3))
    return fire(m, {'claw': 16})
