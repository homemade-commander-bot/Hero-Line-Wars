"""Skeleton Footman - an oversized grin under somebody else's helmet. T1 horde unit.
Every bone is a piece of its own and rigid, so the body can fall to bits without rubber triangles.
Lean, Bits, rod, lathe and sheet are used by the necrothurge and the banner wraith too."""
import contextlib, io, tempfile
from sculpt import *
from extra import nz, unit
from human import Hand, blade, forged, ribbon, facets

# ---------------------------------------------------------------- high poly -> low poly
_JS = r"""import fs from 'fs'; import { MeshoptSimplifier as S } from 'meshoptimizer'; await S.ready;
const [, f, nv, nt, na, budget] = process.argv, V = +nv, T = +nt, A = +na, b = fs.readFileSync(f), ab = b.buffer.slice(b.byteOffset, b.byteOffset + b.length);
const pos = new Float32Array(ab, 0, V * 3), att = new Float32Array(ab, V * 12, V * A), idx = new Uint32Array(ab, V * (12 + A * 4), T * 3);
let lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (let i = 0; i < V * 3; i++) { lo[i % 3] = Math.min(lo[i % 3], pos[i]); hi[i % 3] = Math.max(hi[i % 3], pos[i]); }
const [r] = S.simplifyWithAttributes(idx, pos, 3, att, A, new Array(A).fill(1 / Math.max(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2])), null, Math.min(T, +budget) * 3, 1, ['Regularize']);
fs.writeFileSync(f, Buffer.from(r.buffer, r.byteOffset, r.byteLength));"""
_REC = np.dtype([('p', '<u2', 3), ('mat', 'u1'), ('w1', 'u1'), ('n', 'i1', 3), ('ao', 'u1'), ('c', 'u1', 3), ('cu', 'u1'), ('b0', 'u1'), ('b1', 'u1'), ('em', 'u1'), ('x', 'u1')])

class Lean(Model):
    """Sculpt fine, then decimate to a triangle budget by visible error (shape, normals, colour, glow, skinning), so plates cost little and faces keep their corners.
    m.tris = triangles, m.keep = {'part': n} makes errors on that part count n times as much."""
    tris, keep = 11000, {}
    def build(s, out, **kw):
        t0, log = time.time(), io.StringIO()
        with contextlib.redirect_stdout(log): fn = Model.build(s, out, **kw)
        rep = [(a, int(b)) for a, b in (x.rsplit(':', 1) for x in log.getvalue().split('|')[-1].split())]
        raw = open(fn, 'rb').read(); jl = int.from_bytes(raw[:4], 'little'); hd = json.loads(raw[4:4 + jl]); n, nt = hd['nv'], hd['nt']
        rec = np.frombuffer(raw, _REC, n, 4 + jl); tri = np.frombuffer(raw, '<u4', nt * 3, 4 + jl + n * 20); part = np.repeat(np.arange(len(rep)), [c for _, c in rep])
        k = np.array([s.keep.get(a, 1.0) for a, _ in rep])[part][:, None]; w = rec['w1'][:, None] / 255.0; bp = np.array([p for _, _, p in s.bn])
        major = np.array([np.bincount(rec['mat'][part == i]).argmax() if (part == i).any() else 0 for i in range(len(rep))])[part]
        att = np.hstack([rec['n'] / 127 * .013, rec['c'] / 255 * .05, rec['ao'][:, None] / 255 * .014, (rec['cu'][:, None] / 127.0 - 1) * .008, rec['em'][:, None] / 64 * .03, 4 * w * (1 - w) * .035, (bp[rec['b0']] * (1 - w) + bp[rec['b1']] * w) * .05, (rec['mat'] != major)[:, None] * .05])
        tmp = tempfile.mktemp('.lean'); pos = rec['p'] / 65535 * hd['ext']
        try:
            with open(tmp, 'wb') as f: f.write((pos * k).astype('<f4').tobytes()); f.write((att * k).astype('<f4').tobytes()); f.write(tri.tobytes())
            subprocess.check_call(['node', '--input-type=module', '-e', _JS, tmp, str(n), str(nt), str(att.shape[1]), str(s.tris)], cwd=os.path.join(HERE, '..', '..')); t = np.fromfile(tmp, '<u4')
        finally:
            if os.path.exists(tmp): os.remove(tmp)
        used = np.zeros(n, bool); used[t] = True; mp = np.cumsum(used) - 1; hd['nv'], hd['nt'] = int(used.sum()), len(t) // 3
        j = json.dumps(hd).encode(); j += b' ' * (-len(j) % 4)
        with open(fn, 'wb') as f: f.write(len(j).to_bytes(4, 'little')); f.write(j); f.write(rec[used].tobytes()); f.write(mp[t].astype('<u4').tobytes())
        had, got = np.bincount(part[tri[::3]], minlength=len(rep)), np.bincount(part[t[::3]], minlength=len(rep)); print(f"{s.name}: {nt} -> {hd['nt']} tris {hd['nv']} verts {len(s.bn)} bones in {time.time() - t0:.1f}s | " + ' '.join(f'{a}:{h}>{g}' for (a, c), h, g in zip(rep, had, got)))
        return fn

# ---------------------------------------------------------------- small finished surfaces
def rod(P, r, up=(0, .2, 1), k=6, flat=1., n=None):
    """a closed tube through points with a radius at each. flat = how much wider than thick, `up` = where its thin side looks (one vector or one per point)"""
    P, r, up = np.asarray(P, float), np.asarray(r, float), np.asarray(up, float); up = np.tile(up, (len(P), 1)) if up.ndim == 1 else up
    if n: Q = spline(np.column_stack([P, r, up]), n); P, r, up = Q[:, :3], np.maximum(Q[:, 3], 5e-4), Q[:, 4:]
    return ribbon(P, up, r * flat, r, k)
def shaft(a, b, r, k=7, ends=(1, 1), up=(.3, .1, 1), bow=0.):
    """a long bone: thin in the middle, a knuckle at both ends"""
    a, b = np.asarray(a, float), np.asarray(b, float); u = np.array([0, .06, .17, .34, .66, .83, .94, 1]); q = np.array([.75 * ends[0], 1.45 * ends[0], 1.22 * ends[0], .86, .86, 1.22 * ends[1], 1.45 * ends[1], .75 * ends[1]]) * r
    return rod(a + (b - a) * u[:, None] + np.asarray(up, float) * (bow * np.sin(np.pi * u))[:, None], q, up, k)
def lathe(prof, at, axis=(0, 1, 0), k=8, turn=0.):
    """(radius, height) points spun round an axis. The same point twice makes a hard edge, radius 0 closes the end"""
    y = unit(axis); x = unit(np.cross(y, [0, 0, 1.]) if abs(y[2]) < .9 else np.cross(y, [1., 0, 0])); z = np.cross(x, y); V, T, o = [], [], []; ang = np.radians(turn) + np.arange(k) * 2 * np.pi / k
    for r, h in prof: o.append((len(V), 1 if r <= 0 else k)); V += [y * h] if r <= 0 else [y * h + r * (x * np.cos(a) + z * np.sin(a)) for a in ang]
    for i in range(len(prof) - 1):
        (a, na), (b, nb) = o[i], o[i + 1]
        if tuple(prof[i]) == tuple(prof[i + 1]): continue
        for j in range(k):
            l = (j + 1) % k
            if na > 1: T.append((a + j, a + l, b + (j if nb > 1 else 0)))
            if nb > 1: T.append((a + (l if na > 1 else 0), b + l, b + j))
    V, T = np.array(V), np.array(T); c = np.zeros(3)
    for i, (r, h) in enumerate(prof): pass
    g = np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]]); m_ = V[T].mean(1); vol = (g * m_).sum()
    return V + np.asarray(at, float), (T[:, [0, 2, 1]] if vol < 0 else T)
def sheet(G, t):
    """a piece of cloth: a grid of points (rows, columns, 3) given a thickness"""
    G = np.asarray(G, float); n, k = G.shape[:2]; N = np.cross(np.gradient(G, axis=0), np.gradient(G, axis=1)); N /= np.linalg.norm(N, axis=2, keepdims=True) + 1e-12
    e = np.ones((n, k)); e[0] = e[-1] = .35; e[:, 0] = e[:, -1] = .35; V = np.concatenate([(G + N * (t / 2 * e)[..., None]).reshape(-1, 3), (G - N * (t / 2 * e)[..., None]).reshape(-1, 3)]); o = n * k; T = []
    for i in range(n - 1):
        for j in range(k - 1): a, b, c, d = i * k + j, i * k + j + 1, (i + 1) * k + j + 1, (i + 1) * k + j; T += [(a, d, b), (b, d, c), (o + a, o + b, o + d), (o + b, o + c, o + d)]
    ed = [(0, j) for j in range(k)] + [(i, k - 1) for i in range(1, n)] + [(n - 1, j) for j in range(k - 2, -1, -1)] + [(i, 0) for i in range(n - 2, 0, -1)]; q = [i * k + j for i, j in ed]
    for a, b in zip(q, q[1:] + q[:1]): T += [(a, b, o + a), (b, o + b, o + a)]
    T = np.array(T); g = np.cross(V[T[0, 1]] - V[T[0, 0]], V[T[0, 2]] - V[T[0, 0]])
    return V, (T if g @ N[0, 0] > 0 else T[:, [0, 2, 1]])

class Bits:
    """many small surfaces collected into one part: b.put(rod(...), bone='hand.R'); b.done() hands them to the model. A bone that ends in * is mirrored"""
    def __init__(s, m, name, mat, col, bone=None, paint=None, cull=None, em=None): s.m, s.name, s.mat, s.col, s.bone, s.paint, s.cull, s.em, s.q, s.n = m, name, mat, col, bone, paint, cull, em, [], 0
    def put(s, VT, bone=None, col=None, mat=None):
        V, T = VT; b = bone or s.bone
        for sg in ((1, -1) if b.endswith('*') else (1,)):
            s.q.append((V * [sg, 1, 1], (T if sg > 0 else T[:, [0, 2, 1]]) + s.n, np.tile(lin(col or s.col), (len(V), 1)), np.full(len(V), MAT_ID[mat or s.mat], float), np.full(len(V), s.m.bi[b.replace('*', '.L' if sg > 0 else '.R')], float), np.full(len(V), len(s.q)))); s.n += len(V)
        return s
    def done(s): V, T, C, M, B, I = (np.concatenate([q[i] for q in s.q]) for i in range(6)); return s.m.mesh(s.name, V, T, C, M, (B, B, 0), s.paint, em=s.em, cull=s.cull, extra=dict(piece=I))
def mix(v, c, w): w = np.clip(w, 0, 1)[:, None]; v.col[:] = v.col * (1 - w) + lin(c) * w

BONE, DIRT, DARK, IRON, RUST, WOOD, GLOW, TEAM = '#c6b78f', '#54402a', '#140d09', '#4a4a54', '#6a3a1e', '#5a3a20', '#8dff5a', '#9a9a9a'

def make():
    B = {
        'root': (None, (0, 0, 0)), 'hips': ('root', (0, .76, 0)), 'spine': ('hips', (0, .86, -.01)), 'chest': ('spine', (0, .98, 0)),
        'neck': ('chest', (0, 1.2, .01)), 'head': ('neck', (0, 1.26, .03)), 'jaw': ('head', (0, 1.32, .02)), 'eye*': ('head', (.074, 1.4, .13)), 'helm': ('head', (0, 1.46, 0)),
        'clav*': ('chest', (.07, 1.16, 0)), 'armU*': ('clav*', (.21, 1.15, 0)), 'armL*': ('armU*', (.32, .93, -.03)), 'hand*': ('armL*', (.42, .73, .05)),
        'sword': ('hand.R', (-.44, .68, .08)), 'shield': ('hand.L', (.47, .74, .1)),
        'legU*': ('hips', (.1, .73, 0)), 'legL*': ('legU*', (.13, .41, .04)), 'foot*': ('legL*', (.13, .09, -.03)),
        'flapF': ('hips', (0, .78, .13)), 'flapB': ('hips', (0, .78, -.13)),
    }
    m = Lean('skeleton', B, 1.6, bounds=((-.85, -.05, -.6), (.85, 1.95, 1.0)), info={'tip': {'sword': [-.44, .68, .82]}, 'mouth': [0, 1.3, .2]})
    m.tris = 11150; m.keep = {'skull': 2.1, 'teeth': 1.5, 'eyes': 1.6, 'jawbone': 1.5, 'fingers': 1.2, 'back': .6, 'legs': .8}

    # ---------------------------------------------------------------- old bone: ivory on the ridges, grave dirt in every hollow
    def old(v): n = nz(v, 15); v.col[:] *= (.74 + .42 * n)[:, None]; mix(v, DIRT, np.clip(.74 - v.ao, 0, .7) * 1.35 + np.clip(-v.cur * 1.3, 0, .55)); mix(v, '#8b7348', np.clip(nz(v, 27, 4) * 2.2 - 1.35, 0, .55)); mix(v, '#e4d9b4', np.clip(v.cur * 1.2 - .12, 0, .4))
    def iron(v): n = nz(v, 13); v.col[:] *= (.7 + .5 * n)[:, None]; mix(v, RUST, np.clip(nz(v, 19, 3) * 2.3 - 1.25, 0, .8)); mix(v, '#23120a', np.clip(.6 - v.ao, 0, .6)); mix(v, '#a3a3ac', np.clip(v.cur * 1.4 - .15, 0, .5))
    def hide(v): v.col[:] *= (.7 + .5 * nz(v, 21))[:, None]; mix(v, '#130b07', np.clip(.6 - v.ao, 0, .6))
    def cloth(v): v.col[:] *= (.8 + .3 * nz(v, 12))[:, None]; mix(v, '#2c2722', np.clip(.55 - v.ao, 0, .6) + np.clip((.6 - v.y) * 1.7, 0, .45) * nz(v, 24, 2))

    # ---------------------------------------------------------------- skull: a brow that scowls and a jaw that cannot stop grinning
    E = lambda s: np.array([.0655 * s, 1.392, .118])
    def skull(v):
        old(v); ax = np.abs(v.x); g = lambda c, r: np.exp(-(((np.column_stack([ax, v.y, v.z]) - np.array(c)) / np.array(r)) ** 2).sum(1))
        mix(v, DARK, 1.25 * g((.066, 1.392, .108), (.036, .032, .042))); mix(v, DARK, 1.3 * g((.012, 1.336, .145), (.012, .024, .03))); mix(v, '#3a2716', .7 * g((.115, 1.32, .06), (.03, .022, .05))); mix(v, '#e9dfba', .5 * g((.07, 1.452, .15), (.06, .018, .05)))
        c = np.interp(v.y, [1.44, 1.47, 1.5, 1.53, 1.56], [-.062, -.05, -.066, -.047, -.06]); mix(v, DARK, np.clip(1.4 - np.abs(v.x - c) / .0045, 0, 1) * (v.y > 1.445) * (v.z > .03))            # an old blow, just above the eye
    S = m.part('skull', h=.0128, mat='bone', col=BONE, k=.028, bone='head', rigid=True, paint=skull)
    S.ellipsoid((0, 1.462, -.03), (.152, .137, .17)); S.ellipsoid((0, 1.44, .058), (.126, .09, .094)); S.ellipsoid((0, 1.36, .07), (.098, .07, .08)); S.capsule((.012, 1.424, .153), (.124, 1.458, .098), .023, .023, mirror=True, k=.014)
    S.ellipsoid((.098, 1.350, .098), (.038, .024, .042), rot=(0, 38, -14), mirror=True, k=.014); S.capsule((.118, 1.358, .07), (.146, 1.378, -.01), .0145, .0125, mirror=True, k=.012); S.ellipsoid((0, 1.305, .098), (.07, .034, .064), k=.022); S.capsule((0, 1.41, .152), (0, 1.374, .174), .0155, .0095, k=.012)
    S.ellipsoid((.066, 1.391, .152), (.044, .0335, .062), rot=(0, 14, 17), mirror=True, op='sub', k=.007); S.ellipsoid((.0125, 1.334, .172), (.0115, .026, .034), rot=(0, 0, 15), mirror=True, op='sub', k=.004); S.ellipsoid((.165, 1.425, .045), (.022, .05, .055), mirror=True, op='sub', k=.02); S.ellipsoid((.125, 1.318, .075), (.03, .018, .05), mirror=True, op='sub', k=.012)
    J = m.part('jawbone', h=.0135, mat='bone', col=BONE, k=.018, bone='jaw', rigid=True, paint=old)
    J.tube([(.124, 1.356, .012, .0135), (.122, 1.30, .022, .0215), (.106, 1.243, .06, .024), (.07, 1.222, .118, .0235), (.03, 1.212, .152, .026), (0, 1.211, .158, .027)], mirror=True, n=18); J.ellipsoid((0, 1.2, .162), (.04, .021, .021), k=.014)
    dk = m.part('gullet', h=.03, mat='void', col='#090504', bone='head', rigid=True); dk.ellipsoid((0, 1.29, .045), (.075, .05, .07)); dk.ellipsoid((.066, 1.39, .085), (.036, .03, .03), mirror=True)
    # teeth, one by one: crooked, one lost, one gold
    def enamel(v): v.col[:] *= (.8 + .3 * nz(v, 70))[:, None]; mix(v, '#6d4f22', np.clip((np.abs(v.y - 1.259) - .012) * 48, 0, .75))
    t = Bits(m, 'teeth', 'bone', '#d9cda4', bone='head', paint=enamel); rnd = np.random.default_rng(4); arc_ = lambda a, r: np.array([.068 * np.sin(a) * r, 0, .092 + .074 * np.cos(a) * r])
    for i, a in enumerate(np.radians((-78, -57, -38, -20, -6.5, 6.5, 20, 38, 57, 78))):
        if i == 7: continue
        o = arc_(a, 1.0); n_ = unit([np.sin(a), 0, np.cos(a)]); w = (.0105, .0115, .0112, .0092, .0122, .0122, .0092, .0112, .0115, .0105)[i]; L = (.02, .024, .031, .024, .028, .027, .025, .031, .024, .02)[i]; gold = i == 6; rise = .011 * (a / 1.36) ** 2; tw = .003 * (rnd.random() - .5)
        t.put(rod([o + [0, 1.297 + rise, 0], o + [0, 1.284 + rise, .0015], o + [tw, 1.284 + rise - L * .62, 0], o + [tw, 1.284 + rise - L, -.002]], [.0062, .0078, .0074, .0034 if i in (2, 7) else .0052], n_, 6, w / .0078), col='#e0a93a' if gold else None, mat='gold' if gold else None)
    for i, a in enumerate(np.radians((-70, -48, -29, -10, 9, 28, 47, 69))):
        if i == 2: continue
        o = arc_(a, .955); n_ = unit([np.sin(a), 0, np.cos(a)]); rise = .010 * (a / 1.36) ** 2; L = (.02, .022, 0, .021, .024, .021, .023, .019)[i]
        t.put(rod([o + [0, 1.222 + rise, 0], o + [0, 1.233 + rise, .001], o + [0, 1.233 + rise + L * .7, 0], o + [0, 1.233 + rise + L, -.002]], [.0062, .0075, .0072, .0048], n_, 6, 1.42), bone='jaw')
    t.done()
    # two coals, narrowed under the brow
    e = m.part('eyes', h=.0072, mat='glow', col=GLOW, bone='eye*', mirror=True, noAO=True, rigid=True, em=.35); e.ellipsoid(E(1), (.0255, .0135, .0125), rot=(0, 14, 19)); e.sphere(E(1) + [-.003, 0, .0085], .0088, col='#f2ffe0')

    # ---------------------------------------------------------------- helmet: borrowed, dented, a size too big, tied on with a strip torn off the tabard
    HR = rotm((-13, 0, -7)); hc = np.array([.01, 1.5, -.035]); hp = lambda a, y, r=1.: hc + HR @ np.array([.198 * np.sin(np.radians(a)) * np.sqrt(max(0, 1 - (y / .19) ** 2)) * r, y * r, .208 * np.cos(np.radians(a)) * np.sqrt(max(0, 1 - (y / .19) ** 2)) * r])
    H = m.part('helm', h=.026, mat='iron', col=IRON, bone='helm', rigid=True, noAO=True, paint=iron)  # noAO: it comes off when he dies, so the skull underneath must survive the culling
    with H.group(): H.ellipsoid(hc, (.198, .19, .208), rot=(-13, 0, -7)); H.plane(tuple(HR @ np.array([0, -1., 0])), tuple(hc - HR @ np.array([0, .012, 0])), op='clip'); H.sphere(tuple(hp(48, .125, 1.24)), .075, op='sub', k=.03)
    hb = Bits(m, 'helmbands', 'iron', '#6a6a76', bone='helm', paint=iron); out_ = lambda P: np.array([unit(HR @ ((HR.T @ (q - hc)) / np.array([.198, .19, .208]) ** 2)) for q in P])
    for a in (0, 90): P = [hp(a, y, 1.015) for y in np.linspace(.0, .186, 8)] + [hp(a + 180, y, 1.015) for y in np.linspace(.186, .0, 8)]; hb.put(ribbon(np.array(P), out_(P), np.full(16, .0215), np.full(16, .0085), 6))
    ang = np.radians(np.arange(0, 361, 18)); P = np.array([hc + HR @ np.array([.212 * np.sin(a), -.016, .222 * np.cos(a)]) for a in ang]); hb.put(ribbon(P, np.array([HR @ np.array([.35 * np.sin(a), 1, .35 * np.cos(a)]) for a in ang]), np.full(21, .0235), np.full(21, .0085), 6))   # the brim
    hb.put(lathe([(.0, -.02), (.044, -.01), (.05, .004), (.03, .018), (.02, .05), (.012, .07), (0, .098)], hp(0, .19), HR @ np.array([0, 1., 0]), 8))
    for a in (0, 90, 180, 270):
        for y in (.075, .135): hb.put(lathe([(.013, -.004), (.012, .005), (0, .0105)], hp(a, y, 1.05), out_([hp(a, y)])[0], 5), col='#8a8a94')
    hb.done()
    ws = Bits(m, 'wreath', 'team', '#c2c2c2', bone='helm'); V, T = [], []; n_, k_ = 40, 7
    for i in range(n_):
        a = 2 * np.pi * i / n_; c = np.array([.206 * np.sin(a), .031, .216 * np.cos(a)]); o = np.array([np.sin(a), 0, np.cos(a)])
        for j in range(k_): f = 2 * np.pi * j / k_; r = .031 * (1 + .2 * np.cos(2 * f + a * 11)); V.append(hc + HR @ (c + r * (o * np.cos(f) + np.array([0, 1.05, 0]) * np.sin(f))))
        T += [q for j in range(k_) for q in ((i * k_ + j, ((i + 1) % n_) * k_ + j, i * k_ + (j + 1) % k_), (i * k_ + (j + 1) % k_, ((i + 1) % n_) * k_ + j, ((i + 1) % n_) * k_ + (j + 1) % k_))]
    V, T = np.array(V), np.array(T); g = np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]]); T = T if (g * (V[T].mean(1) - hc)).sum() > 0 else T[:, [0, 2, 1]]; ws.put((V, T)); kn = hc + HR @ np.array([.165, .02, -.155])
    ws.put(lathe([(0, -.03), (.026, -.02), (.034, 0), (.026, .02), (0, .03)], kn, (.7, .1, -.7), 7))
    for d, s_, w in (((.075, -.15, -.055), 1, .031), ((.02, -.185, -.1), -1, .027)): d = np.array(d); ws.put(rod([kn, kn + d * .35 + [.012, .008, -.01], kn + d * .7, kn + d], [.008, .0085, .008, .006], (.6, .25, -.7), 6, w / .008, 6), col='#a8a8a8')
    def twist(v): a = np.arctan2(*((v.pos - hc) @ HR)[:, [0, 2]].T); y = ((v.pos - hc) @ HR)[:, 1] - .031; cloth(v); q = np.sin(np.arctan2(y, np.hypot(*((v.pos - hc) @ HR)[:, [0, 2]].T) - .21) * 2 + a * 11) * (v.piece == 0); v.col[:] *= (1 + .55 * q)[:, None]
    ws.paint = twist; ws.done()

    # ---------------------------------------------------------------- ribs over nothing at all
    core = m.part('core', h=.045, mat='void', col='#1b120b', bone='chest', rigid=True); core.ellipsoid((0, 1.075, -.004), (.15, .135, .088)); core.capsule((0, .84, -.02), (0, 1.0, -.01), .034, .05)
    rb = Bits(m, 'ribs', 'bone', BONE, bone='chest', paint=old)
    for y0, rx, rz, dr, fr, r in ((1.172, .148, .094, .012, 20, .0145), (1.128, .186, .121, .026, 20, .0155), (1.078, .2, .134, .036, 21, .016), (1.026, .195, .132, .046, 25, .0155), (.976, .172, .118, .05, 44, .0145)):
        a = np.radians(np.linspace(168, fr, 10)); P = np.column_stack([rx * np.sin(a) ** .9, y0 - dr * (1 + np.cos(a)) / 2 + .012 * np.sin(a), rz * np.cos(a) - .004]); rb.put(rod(P, r * np.interp(np.arange(10), [0, 2, 7, 9], [.8, 1, 1, .62]), np.column_stack([np.sin(a) / rx, 0 * a + .6, np.cos(a) / rz]), 6, 1.45), bone='chest' if fr < 0 else None)
        rb.put((P * [-1, 1, 1], None) if False else (lambda V, T: (V * [-1, 1, 1], T[:, [0, 2, 1]]))(*rod(P, r * np.interp(np.arange(10), [0, 2, 7, 9], [.8, 1, 1, .62]), np.column_stack([np.sin(a) / rx, 0 * a + .6, np.cos(a) / rz]), 6, 1.45)))
    rb.put(rod([(0, 1.185, .098), (0, 1.12, .128), (0, 1.03, .13), (0, .985, .118)], [.018, .016, .015, .007], (0, .2, 1), 6, 1.5))
    for y in np.linspace(.845, .955, 4): rb.put(lathe([(.03, -.0135), (.041, -.0125), (.034, 0), (.041, .0125), (.03, .0135)], (0, y, -.02 + (y - .85) * .1), (0, 1, .05), 8), bone='chest'); rb.put(rod([(0, y, -.04), (0, y - .012, -.085)], [.012, .005], (1, 0, 0), 4))
    for y in (1.205, 1.232, 1.259): rb.put(lathe([(.03, -.011), (.036, -.01), (.03, 0), (.036, .01), (.03, .011)], (0, y, -.012), (0, 1, .1), 8), bone='neck')
    for sg in (1, -1): rb.put(rod([(.02 * sg, 1.188, .098), (.1 * sg, 1.196, .086), (.2 * sg, 1.182, .012)], [.0165, .013, .017], (0, 1, .3), 6, 1.2, 6))
    rb.done()
    sc = m.part('back', h=.026, mat='bone', col=BONE, k=.016, bone='clav*', rigid=True, mirror=True, paint=old); sc.ellipsoid((.115, 1.115, -.112), (.058, .076, .013), rot=(12, -24, 14)); sc.capsule((.07, 1.15, -.13), (.2, 1.178, -.045), .014, .02); sc.sphere((.205, 1.158, -.005), .038)

    # ---------------------------------------------------------------- the owner's colours: a tabard that has been to several wars
    pal = np.array([-1, -.72, -.36, 0, .36, .72, 1])
    def strip(ys, zs, ws_, end, dep=1.7, fold=.0, ph=0.):
        G = [[(x * w, y + (end[j] if i == len(ys) - 1 else 0), z - np.sign(z) * dep * (x * w) ** 2 + np.sign(z) * fold * np.sin(x * 7 + ph) * i / len(ys)) for j, x in enumerate(pal)] for i, (y, z, w) in enumerate(zip(ys, zs, ws_))]; return np.array(G)
    tb = Bits(m, 'tabard', 'team', TEAM, bone='chest', paint=cloth); pp = Bits(m, 'piping', 'team', '#efefef', paint=cloth)
    F = strip((1.2, 1.165, 1.11, 1.05, .985, .92, .86, .80), (.112, .137, .155, .162, .158, .143, .13, .128), (.074, .084, .09, .092, .088, .082, .077, .08), [0] * 7); K = strip((1.2, 1.165, 1.11, 1.05, .985, .92, .86, .80), (-.09, -.125, -.152, -.158, -.152, -.138, -.128, -.126), (.07, .08, .086, .088, .085, .08, .076, .078), [0] * 7)
    F2 = strip((.83, .74, .64, .55, .50), (.143, .152, .16, .163, .162), (.098, .106, .112, .115, .112), (.06, -.03, .045, -.045, .05, -.012, .055), .9, .011); K2 = strip((.83, .74, .64, .56, .52), (-.141, -.15, -.158, -.162, -.162), (.096, .104, .11, .112, .108), (.03, -.02, .05, .0, -.035, .04, .02), .9, .011, 2)
    for G, b in ((F, 'chest'), (K, 'chest'), (F2, 'flapF'), (K2, 'flapB')):
        tb.put(sheet(G, .013), bone=b)
        for j in (0, 6): sgn = np.sign(G[0, 3, 2]); L = G[:, j] + [0, 0, .003 * sgn]; pp.put(rod(L, np.full(len(L), .0072), (0, 0, sgn), 5, 1.5), bone=b)
    tb.put(lathe([(.062, -.02), (.088, -.026), (.105, -.012), (.1, .012), (.08, .02), (.062, .012), (.062, -.02)], (0, 1.196, .012), (0, 1, .16), 12), bone='chest'); tb.done()
    pp.put(rod(F2[-1] * [1, 1, 1] + [0, 0, 0], np.full(7, .0055), (0, 0, 1), 4, 1.3), bone='flapF'); pp.done()
    # a crown with one point snapped off, sewn on by candlelight
    cr = [(-.052, -.03), (.052, -.03), (.056, .004), (.058, .012), (.034, .006), (.03, .03), (.018, .008), (0, .046), (-.018, .008), (-.05, .042), (-.05, .0)]
    forged(m, 'crest', cr, set(), .0055, .005, (0, .69, .1685), rotm((-4, 0, 0)), 'flapF', col='#f4f4f4', edge='#ffffff', mat='team', scale=1.15, paint=cloth)

    # ---------------------------------------------------------------- belt, pelvis, one rusty pauldron
    A = m.part('pelvis', h=.027, mat='bone', col=BONE, k=.022, bone='hips', rigid=True, paint=old); A.ellipsoid((.072, .762, -.02), (.068, .05, .062), rot=(0, 20, -24), mirror=True); A.ellipsoid((0, .74, -.04), (.055, .055, .045)); A.capsule((.02, .706, .03), (.085, .74, .02), .02, .024, mirror=True); A.sphere((.105, .725, .0), .034, mirror=True)
    bl = Bits(m, 'belt', 'leather', '#4a2d1b', bone='hips', paint=hide); a = np.radians(np.arange(0, 361, 24)); P = np.column_stack([.132 * np.sin(a), .806 + .008 * np.sin(a), .146 * np.cos(a)]); bl.put(ribbon(P, np.column_stack([np.sin(a), 0 * a, np.cos(a)]), np.full(16, .027), np.full(16, .0105), 6)); bl.put(rod([(.035, .8, .16), (.062, .755, .168), (.058, .69, .172)], [.006, .006, .005], (0, .1, 1), 5, 2.8, 5)); bl.done()
    bk = Bits(m, 'buckle', 'iron', '#7d7b80', bone='hips', paint=iron); q = [(-.034, .772, .162), (.034, .772, .162), (.034, .84, .162), (-.034, .84, .162), (-.034, .772, .162)]; [bk.put(rod([a_, b_], [.0085, .0085], (0, 0, 1), 5)) for a_, b_ in zip(np.array(q), np.array(q)[1:])]; bk.put(rod([(-.034, .806, .164), (.03, .806, .17)], [.006, .005], (0, 0, 1), 5)); bk.done()
    P_ = m.part('pauldron', h=.022, mat='iron', col='#5e4c44', bone='clav.R', rigid=True, paint=iron)
    for i, (x, y, r, rz_) in enumerate(((-.2, 1.185, .1, 14), (-.238, 1.155, .093, 34))):
        with P_.group(): P_.ellipsoid((x, y, 0), (r, r * .8, r * 1.12), shell=.016, rot=(0, 0, rz_)); P_.plane(tuple(rotm((0, 0, rz_)) @ np.array([0, -1., 0])), (x, y, 0), op='clip')
    pb = Bits(m, 'pauldronTrim', 'iron', '#7d7b80', bone='clav.R', paint=iron); a = np.radians(np.arange(0, 361, 24))
    for x, y, r, rz_ in ((-.2, 1.185, .1, 14), (-.238, 1.155, .093, 34)): R_ = rotm((0, 0, rz_)); pb.put(ribbon(np.array([np.array([x, y, 0]) + R_ @ np.array([r * 1.0 * np.sin(q), .002, r * 1.12 * np.cos(q)]) for q in a]), np.array([R_ @ np.array([np.sin(q), .3, np.cos(q)]) for q in a]), np.full(16, .0105), np.full(16, .0075), 5))
    pb.put(lathe([(.034, -.012), (.03, .008), (.016, .05), (0, .098)], (-.212, 1.262, 0), (-.28, 1, 0), 7)); pb.done()

    # ---------------------------------------------------------------- arms and legs
    ar = Bits(m, 'arms', 'bone', BONE, paint=old); ar.put(shaft((.216, 1.148, 0), (.318, .94, -.028), .0275, ends=(1.1, 1.05)), bone='armU*'); WR = np.array([.42, .742, .046]); EB = np.array([.324, .926, -.028])
    for sg in (1, -1): b = 'armL.L' if sg > 0 else 'armL.R'; M3 = [sg, 1, 1]; ar.put(shaft((EB + [.012, 0, .006]) * M3, (WR + [.016, 0, .004]) * M3, .0165, 6, (1.3, 1.1)), bone=b); ar.put(shaft((EB + [-.014, .012, -.012]) * M3, (WR + [-.016, 0, -.006]) * M3, .015, 6, (1.5, 1.0)), bone=b)
    ar.done()
    lg = Bits(m, 'legs', 'bone', BONE, paint=old); lg.put(shaft((.106, .715, 0), (.13, .435, .037), .033, 7, (1.05, 1.15)), bone='legU*'); lg.put(lathe([(0, -.03), (.026, -.022), (.032, 0), (.025, .024), (0, .034)], (.132, .425, .078), (0, 1, .1), 7), bone='legU*')
    lg.put(shaft((.128, .4, .036), (.128, .105, -.026), .0285, 7, (1.3, 1.0)), bone='legL*'); lg.put(shaft((.162, .375, .02), (.158, .12, -.03), .0125, 5), bone='legL*'); lg.done()
    # right foot: bones. left foot: a boot he found, with its owner's toes long gone and his own looking out
    ft = Bits(m, 'feet', 'bone', BONE, paint=old); ft.put(rod([(-.128, .052, -.085), (-.13, .06, -.05), (-.13, .072, .0), (-.132, .06, .04)], [.016, .034, .034, .026], (0, 1, 0), 7, 1.15), bone='foot.R')
    for i, (x0, x1, L) in enumerate(((-.108, -.098, .185), (-.126, -.128, .2), (-.144, -.158, .19), (-.158, -.186, .168))): ft.put(shaft((x0, .056, .02), (x1 * .5 + x0 * .5, .036, .105), .0135, 5, (.9, 1.1)), bone='foot.R'); ft.put(rod([(x1 * .5 + x0 * .5, .034, .108), (x1, .03, .108 + (L - .108) * .5), (x1 * 1.02, .022, L)], [.0175, .0125, .0095], (0, 1, 0), 5, 1.15), bone='foot.R')
    for x, L in ((.112, .172), (.142, .176), (.168, .162)): ft.put(rod([(x, .03, .1), (x + .002, .032, .135), (x + .003, .022, L)], [.013, .0155, .009], (0, 1, 0), 5, 1.1), bone='foot.L')
    ft.done()
    bo = m.part('boot', h=.022, mat='leather', col='#5a3a22', k=.02, rigid=True, paint=hide); bo.capsule((.13, .27, .008), (.131, .1, -.025), .062, .054, bone='legL.L'); bo.torus((.13, .285, .01), .058, .0165, bone='legL.L', col='#6e4a2c')
    bf = m.part('bootfoot', h=.021, mat='leather', col='#5a3a22', k=.022, rigid=True, bone='foot.L', paint=hide)
    with bf.group(): bf.ellipsoid((.132, .055, -.035), (.055, .06, .066)); bf.ellipsoid((.138, .05, .055), (.06, .047, .085)); bf.ellipsoid((.14, .03, .16), (.052, .034, .045), op='sub', k=.01); bf.plane((0, -1, 0), (0, .004, 0), op='clip')
    so = Bits(m, 'straps', 'leather', '#2e1c12', paint=hide); a = np.radians(np.arange(0, 361, 40)); [so.put(ribbon(np.column_stack([.131 + r * np.sin(a), y + 0 * a, z + r * np.cos(a)]), np.column_stack([np.sin(a), 0 * a, np.cos(a)]), np.full(10, .011), np.full(10, .006), 4), bone='legL.L') for y, z, r in ((.215, -.002, .064), (.145, -.014, .061))]
    AX = unit(WR - EB); so.put(lathe([(.03, -.055), (.044, -.055), (.044, -.055), (.037, .05), (.037, .05), (.026, .05)], (EB * .42 + WR * .58) * [-1, 1, 1], AX * [-1, 1, 1], 9), bone='armL.R', col='#5a3a22'); so.done()

    # ---------------------------------------------------------------- hands of bone, closed round what they hold
    GR, GL = np.array([-.457, .66, .082]), np.array([.47, .74, .1])
    fb = Bits(m, 'fingers', 'bone', BONE, paint=lambda v: (old(v), v.ao.__setitem__(slice(None), np.maximum(v.ao, .3))))
    def grip(sd, wrist, haft, size, off=(0, 0, 0), k=6):
        """the kit's hand finds out where every joint lies round the haft; only its bones are kept"""
        h = Hand(m, sd, wrist, size, haft=haft, morph={'muscle': .3}); m.meshes.remove(h.part); b = f'hand.{sd}'; D = np.asarray(off, float); W = h.wrist + D; mc = []
        for i in range(1, 6):
            for j in (1, 2, 3):
                A_, B_, up, r = h.bone(i, j); A_, B_ = A_ + D, B_ + D; r = min(r, .0125 * size) * (1.06 if i == 1 else .95); d = unit(B_ - A_); L = np.linalg.norm(B_ - A_)
                if i > 1 and j == 1: mc.append((A_, up, r))
                if j == 3: fb.put(rod([A_ - d * r * .3, A_ + d * r * .5, A_ + d * L * .55, B_ + d * r * .5], [r * .7, r * 1.02, r * .74, r * .34], up, k, 1.1), bone=b)
                else: fb.put(rod([A_ - d * r * .2, A_ + d * L * .14, A_ + d * L * .5, B_ - d * L * .14, B_ + d * r * .1], [r * .72, r * 1.08, r * .74, r * 1.04, r * .7], up, k, 1.1), bone=b)
        for A_, up, r in mc: d = A_ - W; fb.put(rod([W + d * .2 - up * r * .2, W + d * .42 + up * r * .25, W + d * .72 + up * r * .3, A_ - d * .02], [r * .95, r * .85, r * .85, r * 1.18], up, k, 1.15), bone=b)
        M_ = np.mean([q[0] for q in mc], 0); fb.put(rod([W - unit(M_ - W) * .014, W, W + (M_ - W) * .26, W + (M_ - W) * .42], np.array([.012, .0165, .0175, .010]) * size, mc[1][1], 7, 1.45), bone=b); return h
    grip('R', (-.42, .73, .05), (GR, (0, 0, 1), .0185), 1.28)
    CL = np.array([.462, .646, .084]); f_ = unit([.42, -.84, .34]); grip('L', CL - f_ * .1, (CL, (-1, 0, 0), .0165), 1.22, k=5); fb.done()

    # ---------------------------------------------------------------- a sword with more notches than friends, held flat so it reads from above
    SR = np.array([[1, 0, 0], [0, 0, 1], [0, 1, 0]], float); at = (GR[0], GR[1], GR[2] + .105)
    def bitten(v): mix(v, RUST, np.clip(nz(v, 26) * 2.1 - 1.0, 0, .75) * np.clip(1.1 - v.edge_ * 1.0, .15, 1)); mix(v, '#2a1a12', np.clip(.12 - v.ly, 0, .12) * 5)
    b_ = blade(m, 'blade', at, SR, [(0, -.044, .044), (.2, -.046, .046), (.42, -.049, .049), (.52, -.046, .044), (.6, -.03, .026), (.665, .004, .008)], .0125, 'sword', col='#7d808c', edge='#b9bcc6', bevel=.5, fuller=.0055, n=22, notch=((.13, 1, .02, .022), (.265, -1, .024, .026), (.36, 1, .015, .018), (.47, 1, .022, .024), (.505, -1, .016, .02)))
    b_.extra['edge_'] = np.clip(np.abs(b_.extra['lx']) / .046, 0, 1); w0 = b_.paint; b_.paint = lambda v: (w0(v), bitten(v))
    hl = Bits(m, 'hilt', 'iron', '#5b5057', bone='sword', paint=iron); g0 = np.array([GR[0], GR[1], GR[2] + .098]); hl.put(rod([g0 + [-.118, .002, .022], g0 + [-.085, 0, .004], g0, g0 + [.085, 0, .004], g0 + [.118, .002, .022]], [.0155, .0125, .0175, .0125, .0155], (0, 1, 0), 6, 1.25, 8)); hl.put(lathe([(0, -.022), (.03, -.018), (.037, 0), (.03, .018), (0, .022)], GR - [0, 0, .1], (0, 0, 1), 8)); hl.done()
    gr = Bits(m, 'handle', 'leather', '#4a2a1a', bone='sword', paint=hide); gr.put(rod([GR + [0, 0, z] for z in np.linspace(-.085, .092, 12)], [.0175 + .0028 * (i % 2) for i in range(12)], (0, 1, 0), 7)); gr.done()

    # ---------------------------------------------------------------- round shield: six planks, an iron rim with a bite out of it, a boss for the knuckles
    C = np.array([.47, .74, .158]); R0 = .235; pw = Bits(m, 'rim', 'iron', '#55535c', bone='shield', paint=iron); xs = np.linspace(-R0, R0, 7); bite = lambda x: .19 - 1.1 * abs(x - .19)
    def wood(k): return lambda v: (v.col.__imul__((.62 + .5 * nz(v, 9, k * 2.) * (1 + .35 * np.sin(v.x * 420 + 3 * np.sin(v.y * 19 + k))))[:, None]), mix(v, '#1c100a', np.clip(.6 - v.ao, 0, .6)))
    for i in range(6):
        a, b = xs[i] + .0028, xs[i + 1] - .0028; ya, yb = (np.sqrt(max(R0 ** 2 - q * q, .0016)) - .004 for q in (a, b)); ym = np.sqrt(max(R0 ** 2 - ((a + b) / 2) ** 2, 0)) - .003; o = [(a, -ya), ((a + b) / 2, -ym), (b, -yb)]
        if i == 4: o += [(b, .06), (b - .02, .1), (b - .03, .082), (b - .048, .135), (a + .006, .118), (a, .15)]
        elif i == 5: o += [(b, .005), (b - .018, .046), (b - .03, .022), (a + .014, .065), (a, .03)]
        else: o += [(b, yb), ((a + b) / 2, ym), (a, ya)]
        dz = (.003, -.002, .004, 0, -.003, .002)[i]; forged(m, 'plank', o, set(), .0125, .007, C + [0, 0, dz], np.eye(3), 'shield', col=('#6b4526', '#5a3a20', '#76502d', '#5e3c22', '#6e4a2a', '#543519')[i], edge='#8a6238', mat='wood', paint=wood(i))
        y0 = lambda x: .37 * x - .0; q0, q1 = y0(a), y0(b); r_ = np.random.default_rng(i + 3).uniform(-.012, .012, 4)                                             # what is left of a painted band
        if i != 4: forged(m, 'band', [(a + .002, q0 - .05 + r_[0]), (b - .002, q1 - .05 + r_[1]), (b - .002, q1 + .042 + r_[2]), (b - .03, q1 + .03 + r_[3]), (a + .002, q0 + .044 + r_[3])], set(), .0145, .002, C + [0, 0, dz], np.eye(3), 'shield', col='#b7a67c', edge='#a8976c', mat='wood', paint=wood(i + 2), back=.95)
    a = np.radians(np.linspace(68, 382, 30)); P = np.column_stack([C[0] + (R0 + .003) * np.cos(a), C[1] + (R0 + .003) * np.sin(a), C[2] + 0 * a]); P[0] += [.012, .004, .012]; P[1] += [.004, 0, .004]; P[-1] += [.014, 0, .02]; P[-2] += [.004, 0, .006]; pw.put(ribbon(P, np.column_stack([np.cos(a), np.sin(a), 0 * a]), np.full(30, .021), np.full(30, .0105), 6))
    for d in np.arange(85, 380, 42): q = np.radians(d); pw.put(lathe([(.0125, -.003), (.011, .006), (0, .0115)], C + [(R0 - .018) * np.cos(q), (R0 - .018) * np.sin(q), .0165], (0, 0, 1), 5), col='#8a8a94')
    pw.put(lathe([(.098, .0), (.1, .008), (.1, .008), (.074, .014), (.066, .03), (.052, .056), (.026, .073), (.018, .077), (.012, .098), (0, .106)], C + [0, 0, .008], (0, 0, 1), 12), col='#74727c'); [pw.put(lathe([(.0115, -.003), (.0105, .006), (0, .0115)], C + [.086 * np.cos(q), .086 * np.sin(q), .018], (0, 0, 1), 5), col='#a0a0aa') for q in np.radians((45, 135, 225, 315))]
    pw.put(rod([(GL[0] - .1, GL[1], C[2] - .012), (GL[0] - .085, GL[1], GL[2]), (GL[0] + .085, GL[1], GL[2]), (GL[0] + .1, GL[1], C[2] - .012)], [.0125, .0155, .0155, .0125], (0, 1, 0), 6), mat='wood', col='#4a3020'); [pw.put(rod([(C[0] - .19, C[1] + y, C[2] - .018), (C[0] + .19, C[1] + y, C[2] - .018)], [.01, .01], (0, 0, 1), 4, 2.2), mat='wood', col='#4a3020') for y in (.125, -.125)]; pw.done()
    return m
