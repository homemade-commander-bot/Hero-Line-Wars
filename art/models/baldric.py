"""Ser Baldric the Unbroken - last knight of a fallen order: battered steel, old gold, tired eyes and one enormous shield.
The shield hangs off `root`, not the hand: clips move the shield and p.hold() makes the left arm follow it (see src/anim/heroes/baldric.ts)."""
from sculpt import *
import ctypes
import sculpt as _kit

STEEL, DARK, IRON, GOLD, SUN, BLUE, ENAMEL, MAIL, LEA, WOOD = '#7b8ba6', '#3a4252', '#66605c', '#bb9c48', '#cdb058', '#51678c', '#2c4a78', '#4a5160', '#4a3021', '#6a4a30'
SKIN, LIP, HAIR, PLUME, GLOW = '#b0846a', '#8a5548', '#94897c', '#cfc2a4', '#ffce73'

# ---------------------------------------------------------------- helpers
def unit(v): v = np.asarray(v, float); return v / np.linalg.norm(v)
def fade(a, b, w): w = np.clip(w, 0, 1)[:, None]; return a * (1 - w) + b * w
def nz(v, f, s=0.):
    """cheap smooth noise, 0..1"""
    x, y, z = v.x * f + s, v.y * f - s, v.z * f + 2 * s
    return .5 + .25 * (np.sin(x * 1.7 + 1.3 * np.sin(y * 1.1 + z)) + np.sin(z * 1.9 + 1.7 * np.sin(x * .9 - y * 1.3)))
def guide(p, at, bone, k=.3, **o):
    """skinning marker for shapes made with bone=None: pulls nearby vertices onto `bone`, adds no geometry"""
    n = p.sphere(at, .0005, bone=bone, **{'k': 0, 'disp': None, 'shell': 0, 'rigid': False, **o}); n.k = k; return n
def dist(part, P):
    P = np.ascontiguousarray(np.asarray(P, np.float32).reshape(-1, 3)); N = (_kit.Node * len(part.nodes))(*part.nodes); pool = np.asarray(part.m.pool or [0], np.float32); D = np.empty(len(P), np.float32)
    f = ctypes.POINTER(ctypes.c_float); _kit._lib.evalMany(N, len(part.nodes), pool.ctypes.data_as(f), P.ctypes.data_as(f), len(P), D.ctypes.data_as(f)); return D
def hug(part, pts, d=(0, 0, -1), off=0.):
    """slide points along d until they rest on the surface of `part` (lifted by off): trims, rivets, straps"""
    P = np.array(pts, float); d = np.asarray(d, float); d = np.tile(unit(d), (len(P), 1)) if d.ndim == 1 else d / np.linalg.norm(d, axis=1, keepdims=True)
    for _ in range(70): P += d * np.clip(dist(part, P) - off, -.05, .05)[:, None] * .85
    return P
def rim(c, r, n, at, rot=None, ref=(0, 0, 1), arc=(0, 360), N=34, off=0.):
    """points where an ellipsoid is cut by a plane: rolled edges for plates"""
    R = rotm(rot) if rot is not None else np.eye(3); c, n, at = (np.asarray(q, float) for q in (c, n, at)); r = np.asarray(r, float) + off
    q = r * (R.T @ n); L = np.linalg.norm(q); u = q / L; d = n @ (at - c) / L; s = np.sqrt(max(1 - d * d, 0)); e = R.T @ np.asarray(ref, float) / r; e = unit(e - u * (e @ u)); f = np.cross(u, e)
    return np.array([c + R @ (r * (u * d + s * (e * np.cos(a) + f * np.sin(a)))) for a in np.radians(np.linspace(*arc, N))])
def rope(p, pts, r, **o): pts = np.asarray(pts, float); return p.tube(np.column_stack([pts, np.full(len(pts), r) if np.isscalar(r) else r]), n=o.pop('n', len(pts) - 1), **o)
def sleeve(p, a, b, r1, r2, **o):
    """capped cone from a to b (plate wrapped round a limb)"""
    a, b = np.asarray(a, float), np.asarray(b, float); y = unit(b - a); x = unit(np.cross(y, [0, 0, 1.])); return p.cone((a + b) / 2, r1, r2, np.linalg.norm(b - a) / 2, R=np.column_stack([x, y, np.cross(x, y)]), **o)

def hoop(p, at, R, r, M=np.eye(3), ez=1, **o): return p._add('torus', [R, r, 1, ez], at, R=M, **o)   # torus with a free orientation matrix

class Frame:
    """author shapes in a local space, then place the lot on the model: S = Frame(part, origin, R, scale)"""
    def __init__(s, part, at, R=np.eye(3), k=1.0): s.p, s.c, s.R, s.k = part, np.asarray(at, float), np.asarray(R, float), k
    def w(s, v): return s.R @ (np.asarray(v, float) * s.k) + s.c
    def __getattr__(s, name):
        f = getattr(s.p, name)
        def put(*a, **o):
            L = o.pop('R', np.eye(3)); r = o.pop('rot', None); R = s.R @ (rotm(r) if r is not None else np.eye(3)) @ L
            if name in ('tube', 'extrude', 'revolve'): return f(*a, at=s.w(o.pop('at', (0, 0, 0))), R=R, scale=s.k, **o)
            if name == 'capsule': return f(s.w(a[0]), s.w(a[1]), *[q * s.k for q in a[2:]], side=s.R @ np.asarray(o.pop('side', (1, 0, 0)), float), **o)
            if name == 'plane': return f(s.R @ np.asarray(a[0], float), s.w(a[1]), **o)
            if name == 'torus': return hoop(s.p, s.w(a[0]), *a[1:], M=R, scale=s.k, **o)
            return f(s.w(a[0]), *a[1:], R=R, scale=s.k, **o)
        return put

def steel(v):
    """patina, soot and rust where water sits, a little road dust on the boots"""
    n = nz(v, 8); v.col[:] = fade(v.col, v.col * np.array([.62, 1.0, 1.75]), np.clip(.55 - v.nrm[:, 1] * .9, 0, 1)); v.col[:] *= (.78 + .46 * n)[:, None]   # bluer where it mirrors the brown earth
    v.col[:] = fade(v.col, lin('#5a3a27'), np.clip(nz(v, 21, 4) * 1.7 - .8, 0, 1) * np.clip(.62 - v.ao, 0, .5) * 1.3)
    v.col[:] = fade(v.col, lin('#57483a'), np.clip((.2 - v.y) * 5, 0, 1) * (.2 + .5 * n))
def oldgold(v): n = nz(v, 14, 2); v.col[:] *= (.72 + .5 * n)[:, None]; v.col[:] = fade(v.col, lin('#4a3420'), np.clip(.5 - v.ao, 0, .5) * .9)
def plate(v):
    """steel plates with their gold trim in one part"""
    c0 = v.col.copy(); steel(v); c1 = v.col.copy(); v.col[:] = c0; oldgold(v); g = v.mat == _kit.MAT_ID['gold']; v.col[~g] = c1[~g]
AU = dict(mat='gold', col=GOLD, disp=None)

def make():
    SH, SR = np.array([.90, 1.05, .16]), rotm((0, 34, 0))                     # shield grip and bind facing
    HC, HK = np.array([0, 2.085, .05]), 1.30                                   # head centre and scale
    H = lambda x, y, z: tuple(HC + np.array([x, y, z]) * HK)
    CA = dict(at=(-.03, 1.75, -.02), rt=.35, rb=.62, H=1.34, ex=1.1, ez=.90)
    def cape(a, y, o=0.):
        u = np.clip((CA['at'][1] - y) / CA['H'], 0, 1); r = CA['rt'] + (CA['rb'] - CA['rt']) * u + o; a = np.radians(a); return (CA['at'][0] + CA['ex'] * r * np.sin(a), y, CA['at'][2] + CA['ez'] * r * np.cos(a))
    B = {
        'root': (None, (0, 0, 0)), 'hips': ('root', (0, 1.04, 0)), 'spine': ('hips', (0, 1.21, 0)), 'chest': ('spine', (0, 1.44, -.01)),
        'neck': ('chest', (0, 1.85, -.01)), 'head': ('neck', (0, 1.95, .03)), 'jaw': ('head', H(0, -.06, .02)), 'visor': ('head', H(0, .035, 0)), 'lid*': ('head', H(.037, .004, .0905)), 'brow*': ('head', H(.045, .045, .1)),
        'clav*': ('chest', (.13, 1.75, 0)), 'pauld*': ('clav*', (.38, 1.74, -.02)), 'armU*': ('clav*', (.42, 1.71, -.02)), 'armL*': ('armU*', (.65, 1.38, -.02)), 'hand*': ('armL*', (.83, 1.10, .07)),
        'sword': ('hand.R', (-.872, 1.025, .092)), 'shield': ('root', tuple(SH)),
        'legU*': ('hips', (.19, 1.0, 0)), 'legL*': ('legU*', (.25, .56, .05)), 'foot*': ('legL*', (.27, .15, -.03)),
        'tab1': ('hips', (0, 1.02, .28)), 'tab2': ('tab1', (0, .76, .33)), 'beard1': ('jaw', H(0, -.15, .09)), 'beard2': ('beard1', H(0, -.22, .11)),
        'plume1': ('head', H(0, .20, -.14)), 'plume2': ('plume1', H(0, .10, -.27)), 'plume3': ('plume2', H(0, -.09, -.30)),
        'seal1': ('hips', (-.27, 1.02, .17)), 'seal2': ('seal1', (-.285, .86, .19)),
    }
    for c, a in (('A', 226), ('B', 176)):
        for i, y in enumerate((1.70, 1.38, 1.04, .70)): B[f'cape{c}{i + 1}'] = (f'cape{c}{i}' if i else 'chest', cape(a, y))
    m = Model('baldric', B, 2.4, bounds=((-1.35, -.1, -1.0), (1.75, 2.8, 1.8)), info={'springs': [
        {'bones': [f'capeA{i}' for i in (1, 2, 3, 4)], 'stiff': .14, 'grav': 6, 'wind': .8}, {'bones': [f'capeB{i}' for i in (1, 2, 3, 4)], 'stiff': .16, 'grav': 6, 'wind': .6},
        {'bones': ['plume1', 'plume2', 'plume3'], 'stiff': .2, 'grav': 5, 'wind': .5}, {'bones': ['tab1', 'tab2'], 'stiff': .14, 'grav': 6}, {'bones': ['beard1', 'beard2'], 'stiff': .3, 'grav': 3, 'wind': .2}, {'bones': ['seal1', 'seal2'], 'stiff': .1, 'grav': 8}],
        'tip': {'sword': [-.872, 1.025, 1.45], 'shield': [.9, 1.9, .3]}, 'mouth': [0, 1.97, .25], 'cast': [.98, 1.22, .34, 'shield']})

    # ================================================================ mail at the joints and over the hips
    und = m.part('mail', h=.050, mat='scale', col=MAIL, k=.05)
    und.ellipsoid((0, 1.24, 0), (.27, .2, .21), bone='spine', k=.1); und.capsule((.43, 1.70, -.02), (.64, 1.40, -.02), .13, .108, bone='armU*', mirror=True); und.ellipsoid((.67, 1.36, -.005), (.1, .1, .1), bone='armL*', mirror=True)
    und.capsule((.19, 1.0, 0), (.25, .60, .05), .165, .115, bone='legU*', mirror=True, k=.08); und.ellipsoid((.252, .53, .035), (.105, .11, .11), bone='legL*', mirror=True); und.capsule((0, 1.80, -.02), (0, 1.98, .02), .125, .11, bone='neck')
    ms = m.part('mailSkirt', h=.05, mat='scale', col=MAIL); ms.skirt((0, 1.1, 0), .285, .395, .33, folds=16, amp=.01, ez=.86, bone=None)
    for a in range(0, 360, 45): guide(ms, (.29 * np.sin(np.radians(a)), 1.06, .25 * np.cos(np.radians(a))), 'hips', .28)
    for s, bn in ((1, 'legU.L'), (-1, 'legU.R')): [guide(ms, (s * x, .80, z), bn, .28) for x, z in ((.13, .3), (.33, .2), (.38, 0), (.33, -.2), (.13, -.3))]

    # ================================================================ torso plate
    def torso(p, o=0., **k):
        p.ellipsoid((0, 1.55, -.01), (.395 + o, .29 + o, .285 + o), **k); p.ellipsoid((.155, 1.6, .1), (.195 + o, .165 + o, .185 + o), mirror=True, k=.07, **k)
        p.ellipsoid((0, 1.35, .035), (.315 + o, .2 + o, .255 + o), k=.08, **k); p.capsule((0, 1.7, .215), (0, 1.24, .235), .07 + o, .075 + o, k=.07, **k)
    cu = m.part('cuirass', h=.0395, mat='steel', col=STEEL, bone='chest', rigid=True, paint=steel)
    with cu.group(): torso(cu, disp=('dents', .008, 5.5)); cu.plane((0, -1, 0), (0, 1.235, 0), op='clip'); cu.plane((0, 1, .28), (0, 1.80, .06), op='clip')
    rope(cu, hug(cu, [(-.32, 1.60, .6), (-.24, 1.52, .6), (-.16, 1.43, .6), (-.07, 1.36, .6)], off=.004), [.008, .024, .024, .008], op='sub', n=9)
    for y, r, bn in ((1.225, .305, 'spine'), (1.15, .318, 'hips'), (1.075, .331, 'hips')): cu.cone((0, y, .012), r + .024, r - .006, .05, ez=.84, rnd=.01, bone=bn)
    # rising sun hammered over the belly; throat trim
    cg = m.part('chestGold', h=.0205, mat='gold', col=GOLD, bone='chest', rigid=True, paint=oldgold)
    star = []
    for i in range(13): a = np.radians(i * 15); r = .092 if i % 2 else {0: .29, 2: .165, 4: .245, 6: .15}[abs(i - 6)]; star.append((r * np.cos(a), 1.285 + r * np.sin(a)))
    with cg.group():
        torso(cg, .013)
        with cg.group(op='clip'): cg.extrude([(-.15, 1.258), (.15, 1.258)] + star, .5, at=(0, 0, .5))
    rope(cg, hug(cu, [(x, 1.765 - .115 * (1 - (x / .24) ** 2), .6) for x in np.linspace(.225, -.225, 11)], off=.004), .0205, n=14)
    # the repair: a riveted patch that never quite covered the wound
    pa = m.part('patch', h=.0215, mat='iron', col=IRON, bone='chest', rigid=True)
    with pa.group():
        torso(pa, .017)
        with pa.group(op='clip'): pa.extrude([(-.09, -.058), (.085, -.066), (.097, .048), (-.074, .064)], .5, at=(-.2, 1.475, .5), rot=(0, 0, -38))
    c, s = np.cos(np.radians(-38)), np.sin(np.radians(-38)); [pa.sphere(hug(pa, [(-.2 + x * c - y * s, 1.475 + x * s + y * c, .6)])[0], .019, mat='gold', col='#8d7a5a') for x, y in ((-.066, -.036), (.06, -.044), (.07, .026), (-.05, .04))]
    go = m.part('gorget', h=.029, mat='steel', col=STEEL, bone='chest', rigid=True, paint=plate)
    go.cone((0, 1.80, -.02), .25, .195, .05, ez=.9, rnd=.01); go.cone((0, 1.865, -.015), .18, .168, .05, ez=.95, rnd=.01, bone='neck'); go.torus((0, 1.915, -.015), .166, .021, ez=.95, bone='neck', **AU)

    # ================================================================ shoulders: three-lame sun pauldron on the sword side, a plain patched one behind the shield
    pd = m.part('pauldrons', h=.0305, mat='steel', col=STEEL, rigid=True, paint=plate)
    for s, bn, n, K in ((-1, 'pauld.R', 3, 1.0), (1, 'pauld.L', 2, .95)):
        N = unit((s * .42, -1, 0)); step = np.array([s * .036, -.074, 0])
        for i in range(n):
            c = np.array([s * .455, 1.755, -.02]) + step * i * .82; r = np.array([.245, .19, .262]) * K - .013 * i; rt = (0, 0, -s * 30); lo = np.array([s * .455, 1.71, -.02]) + step * i
            with pd.group():
                pd.ellipsoid(c, r, rot=rt, bone=bn, disp=('dents', .007, 6)); pd.plane(N, lo, op='clip')
                if i: pd.plane(-N, lo - step * 1.3, op='clip')
            if i == n - 1 or s < 0: rope(pd, rim(c, r, N, lo - N * .006, rt, N=26), .0185, bone=bn, **AU)
    c = np.array([.455, 1.755, -.02])                                          # one strip of a different steel holds the left one together
    with pa.group(): pa.ellipsoid(c, np.array([.245, .19, .262]) * .95 + .018, rot=(0, 0, -30), bone='pauld.L'); pa.box((.455, 1.9, .055), (.4, .4, .06), rot=(0, 18, 0), op='clip', bone=None); pa.plane((.42, -1, 0), (.455, 1.765, 0), op='clip', bone=None)   # own part: colours go by nearest shape, clipped or not
    for x, z in ((.33, .02), (.33, .10), (.60, -.07), (.60, .01)): pa.sphere(hug(pa, [(x, 2.2, z)], (0, -1, 0))[0], .021, bone='pauld.L', mat='gold', col='#8d7a5a')

    # ================================================================ arms
    d_ = rotm((-14, 0, 32)); ar = m.part('armPlate', h=.0315, mat='steel', col=STEEL, mirror=True, rigid=True, paint=plate)
    sleeve(ar, (.555, 1.53, -.02), (.625, 1.43, -.02), .142, .128, bone='armU*'); sleeve(ar, (.688, 1.322, -.002), (.80, 1.145, .053), .122, .09, bone='armL*'); hoop(ar, (.694, 1.31, 0), .122, .0205, d_, bone='armL*', **AU)
    ar.ellipsoid((.66, 1.38, -.035), (.126, .115, .128), bone='armL*'); ar.ellipsoid((.752, 1.405, -.05), (.034, .13, .125), rot=(0, 0, 32), k=.03, bone='armL*'); ar.ellipsoid((.785, 1.41, -.05), (.026, .052, .052), rot=(0, 0, 32), bone='armL*', **AU)
    # gauntlets: flared cuff, big plated fists closed round a grip that runs along z
    ga = m.part('gauntlets', h=.0225, mat='steel', col='#6c788d', mirror=True, rigid=True, bone='hand*', k=.012, paint=steel)
    sleeve(ga, (.770, 1.198, .037), (.832, 1.092, .07), .114, .078, k=0); ga.ellipsoid((.865, 1.05, .088), (.064, .068, .086), k=.03)
    for i in range(4):
        z = .148 - i * .036; ga.tube([(.905, 1.066, z, .027), (.938, 1.02, z + .002, .0265), (.914, .972, z + .002, .025), (.868, .966, z, .022), (.838, .992, z - .002, .018)], n=7)
        ga.ellipsoid((.920, 1.066, z), (.027, .025, .019), rot=(0, 0, 35), k=.006)
    ga.tube([(.84, 1.075, .12, .03), (.822, 1.045, .158, .027), (.842, 1.0, .176, .022)], n=6)

    # ================================================================ legs
    lg = m.part('legPlate', h=.0375, mat='steel', col=STEEL, mirror=True, rigid=True, paint=plate)
    with lg.group(): lg.capsule((.195, .98, .01), (.248, .60, .055), .19, .137, bone='legU*'); lg.capsule((.21, .9, .17), (.25, .62, .175), .04, .03, k=.06, bone='legU*'); lg.plane((0, 1, 0), (0, .90, 0), op='clip'); lg.plane((0, -1, 0), (0, .655, 0), op='clip')
    lg.cone((.243, .668, .05), .158, .148, .026, bone='legU*', rnd=.01)
    lg.ellipsoid((.25, .572, .075), (.137, .108, .13), bone='legL*'); lg.ellipsoid((.362, .572, .04), (.032, .112, .118), k=.02, bone='legL*'); lg.ellipsoid((.25, .575, .195), (.036, .085, .045), k=.05, bone='legL*'); lg.ellipsoid((.392, .572, .04), (.028, .052, .052), bone='legL*', **AU)
    with lg.group(): lg.capsule((.25, .50, .04), (.27, .19, -.022), .135, .092, bone='legL*'); lg.ellipsoid((.262, .40, -.035), (.105, .14, .105), k=.04, bone='legL*'); lg.capsule((.25, .5, .15), (.27, .2, .05), .034, .026, k=.05, bone='legL*'); lg.plane((0, 1, 0), (0, .50, 0), op='clip'); lg.plane((0, -1, 0), (0, .17, 0), op='clip')
    lg.torus((.25, .488, .04), .134, .0225, bone='legL*', **AU)
    # tassets: two kite plates hanging over the thighs
    ts = m.part('tassets', h=.0265, mat='steel', col=STEEL, mirror=True, rigid=True, bone='legU*', paint=plate)
    TP = [(-.108, .15), (.118, .15), (.13, .02), (.095, -.10), (.005, -.19), (-.09, -.09), (-.115, .02)]; TR = rotm((0, 40, 0)) @ rotm((-7, 0, 0)); TC = np.array([.285, .930, .245]); F = Frame(ts, TC, TR); bul = lambda x, y: -.20 + .24 * np.sqrt(max(1 - (x / .24) ** 2 - (y / .5) ** 2, .1))
    with ts.group(): F.ellipsoid((0, 0, -.20), (.24, .5, .24), shell=.03); F.extrude(TP, .3, op='clip')
    rope(ts, [F.w((x, y, bul(x, y))) for x, y in spline(TP + [TP[0]], 24)], .0175, **AU)
    sb = m.part('sabatons', h=.0285, mat='steel', col=STEEL, mirror=True, rigid=True, bone='foot*', paint=plate)
    with sb.group():
        sb.ellipsoid((.27, .085, -.055), (.082, .1, .095)); sb.ellipsoid((.27, .15, .0), (.086, .075, .09))
        for z, w, h_, l in ((.05, .100, .125, .085), (.125, .104, .100, .078), (.195, .099, .079, .072), (.262, .078, .060, .10)): sb.ellipsoid((.273 + (z - .05) * .12, .030, z), (w, h_, l), rot=(-8, 6, 0))
        sb.capsule((.27, .15, .06), (.30, .05, .33), .022, .012, k=.02)
        sb.ellipsoid((.300, .03, .305), (.062, .050, .075), **AU); sb.plane((0, -1, 0), (0, 0, 0), op='clip')
    hoop(sb, (.268, .185, -.018), .094, .021, rotm((8, 0, 0)), **AU)

    # ================================================================ cloth: tabard, half cape, belt and keepsakes
    def cloth(v):
        n = nz(v, 6, 1); v.col[:] *= (.8 + .36 * n)[:, None]; v.col[:] = fade(v.col, lin('#7d8ea6'), np.clip((1.5 - v.y) * .5, 0, .4) * n); v.col[:] = fade(v.col, lin('#66594c'), np.clip((.60 - v.y) * 2.2, 0, .6) * (.4 + n * .6))
    def tabpaint(v):
        cloth(v); a = np.abs(v.x); w = .115 + (1.05 - v.y) * .07; g = (a > w - .036) & (a < w - .002) | (np.abs(v.y - .50 - a * .4) < .018); v.col[:] = np.where(g[:, None], lin('#b98f3c') * .85, v.col)
    tb = m.part('tabard', h=.031, mat='cloth', col=BLUE, paint=tabpaint)
    with tb.group():
        tb.skirt((0, 1.06, -.02), .315, .43, .70, folds=20, amp=.007, ez=1, arc=(0, 24), bone=None)
        tb.extrude([(-.3, 1.2), (.3, 1.2), (.3, .52), (.12, .47), (.05, .50), (0, .41), (-.06, .48), (-.13, .45), (-.3, .5)], .5, at=(0, 0, .4), op='clip', bone=None)
    for y, z, bn in ((1.04, .3, 'tab1'), (.92, .32, 'tab1'), (.70, .345, 'tab2'), (.55, .37, 'tab2')): [guide(tb, (x, y, z), bn, .3) for x in (-.09, .09)]
    def capepaint(v):
        cloth(v); a = np.degrees(np.arctan2(v.x - CA['at'][0], (v.z - CA['at'][2]) * CA['ex'] / CA['ez'])) % 360; e = np.minimum(a - 146, 258 - a); hem = v.y - (CA['at'][1] - CA['H'])
        band = np.clip(1.3 - np.abs(np.minimum(e * .0095, hem * .8) - .066) / .026, 0, 1); v.col[:] = fade(v.col, lin('#b08a40') * .85, band * np.clip(nz(v, 13, 5) * 2 + .1, 0, 1) * .85)
        q = np.array(cape(202, 1.14)); d = np.hypot((v.x - q[0]), v.y - q[1]); an = np.arctan2(v.x - q[0], v.y - q[1])  # the old sun, mostly washed out
        ry = np.clip((.115 - d) * 30, 0, 1) + np.clip(np.cos(an * 8) * 2.4 - .7, 0, 1) * np.clip((d - .135) * 40, 0, 1) * np.clip((.29 - d) * 14, 0, 1); v.col[:] = fade(v.col, lin('#b59a5e') * .8, np.clip(ry, 0, 1) * .62 * (v.nrm[:, 2] < 0))
    cp = m.part('cape', h=.0345, mat='cloth', col=BLUE, paint=capepaint)
    with cp.group():
        cp.skirt(CA['at'], CA['rt'], CA['rb'], CA['H'], thick=.047, folds=13, amp=.034, ex=CA['ex'], ez=CA['ez'], arc=(202, 56), hem=.03, bone=None)
        for a, y, r, l in ((236, .41, .045, .17), (212, .38, .035, .11), (184, .39, .055, .22), (163, .43, .035, .12)): q = np.array(cape(a, y)); cp.capsule(q - (0, .12, 0), q + (0, l, .02), r * 1.5, .012, op='sub', bone=None)
    for c, a in (('A', (250, 226)), ('B', (190, 160))):
        for y, i in ((1.70, 1), (1.52, 1), (1.30, 2), (1.18, 2), (.97, 3), (.84, 3), (.62, 4), (.46, 4)): [guide(cp, cape(q, y), f'cape{c}{i}', .34) for q in a]
    # rolled collar of the cape, pinned with a sun brooch
    cr = m.part('capeRoll', h=.038, mat='cloth', col=BLUE, bone='chest', k=.03, paint=cloth, disp=('lump', .01, 9))
    cr.tube([(-.20, 1.735, .235, .038), (-.30, 1.83, .13, .052), (-.30, 1.86, -.10, .06), (-.15, 1.84, -.25, .064), (.08, 1.81, -.27, .057), (.27, 1.80, -.17, .038)], n=16)
    bl = m.part('belt', h=.03, mat='leather', col=LEA, bone='hips', rigid=True); rope(bl, [(.342 * np.sin(a), 1.105, .012 + .290 * np.cos(a)) for a in np.linspace(0, 2 * np.pi, 26)], .024, flat=1.6, side=(0, 1, 0))
    bl.box((.30, 1.01, .1), (.048, .07, .072), rnd=.018, rot=(0, 20, 0)); bl.ellipsoid((.315, 1.06, .105), (.056, .034, .08), rot=(0, 20, 0))
    # small goldwork: shoulder sunburst, cape brooch, belt sun
    gw = m.part('suns', h=.0175, mat='gold', col=SUN, bone='chest', rigid=True, paint=oldgold)
    def sunburst(at, R, k, n, bn):
        F = Frame(gw, at, R, k); F.ellipsoid((0, 0, 0), (.05, .05, .03), bone=bn)
        for j in range(n): F.extrude([(-.021, .042), (.021, .042), (0, .105 if j % 2 else .125)], .02, at=(0, 0, -.01), rot=(0, 0, j * 360 / n), bevel=.7, bone=bn)
    c = np.array([-.455, 1.755, -.02]); nn = unit((-.62, .72, .30)); t = unit(np.cross(nn, [0, 0, 1.])); sunburst(hug(pd, [c + nn * .4], -nn)[0], np.column_stack([t, np.cross(nn, t), nn]), 1.05, 8, 'pauld.R')
    sunburst((-.195, 1.715, .275), rotm((-24, -30, 0)), .82, 8, 'chest'); sunburst((0, 1.105, .312), np.eye(3), .95, 10, 'hips')
    # three royal seals: one for every kingdom the shield has outlived
    sl = m.part('seals', h=.0165, mat='gold', col='#a68a48', rigid=True, paint=oldgold)
    rope(sl, [(-.262, 1.09, .165), (-.275, .98, .185), (-.285, .87, .195)], .0125, bone='seal1', mat='iron', col=DARK, n=5); rope(sl, [(-.285, .87, .195), (-.28, .82, .205)], .0125, bone='seal2', mat='iron', col=DARK, n=2)
    for x, y, z, r, b_ in ((-.262, .965, .205, .042, 'seal1'), (-.31, .87, .195, .046, 'seal2'), (-.27, .775, .215, .05, 'seal2')): sl.cyl((x, y, z), r, .0165, rnd=.006, bone=b_, R=rotm((78, 0, 28))); sl.sphere((x - .008, y, z + .017), r * .42, bone=b_)

    # ================================================================ head
    def flesh(v):
        q = (v.pos - HC) / HK; x, y, z = np.abs(q[:, 0]), q[:, 1], q[:, 2]; g = lambda cx, cy, r: np.exp(-(((x - cx) / r) ** 2 + ((y - cy) / r) ** 2))
        v.col[:] *= (.86 + .25 * nz(v, 30))[:, None]; v.col[:] = fade(v.col, lin('#a05a48'), .42 * g(0, -.044, .02) + .28 * g(.06, -.03, .024)); v.col[:] = fade(v.col, lin('#66484a'), .66 * g(.038, .0, .03) * (z > .06)); v.col[:] = fade(v.col, lin('#6e6058'), .5 * np.clip((-y - .055) * 30, 0, 1))
        sc = np.abs((q[:, 0] + .062) * .86 + (y + .02) * .32); v.col[:] = fade(v.col, lin('#d8b09a'), np.clip(1 - sc / .0065, 0, 1) * (y < .06) * (y > -.075) * (q[:, 0] < -.02) * .8)
    fc = m.part('face', h=.0118, mat='skin', col=SKIN, bone='head', k=.022, paint=flesh); F = Frame(fc, HC, k=HK)
    F.ellipsoid((0, .02, -.01), (.098, .118, .115)); F.ellipsoid((0, -.035, .035), (.078, .1, .083)); F.ellipsoid((.058, -.022, .074), (.031, .022, .032), mirror=True); F.ellipsoid((0, -.085, .05), (.06, .05, .062))
    F.capsule((.012, .038, .103), (.068, .031, .08), .0165, .0175, mirror=True, k=.018); F.ellipsoid((.038, .003, .118), (.027, .0175, .022), mirror=True, op='sub', k=.014)
    F.tube([(0, .032, .106, .0125), (.0045, .0, .125, .0145), (.001, -.036, .144, .0205)], k=.014, n=6); F.ellipsoid((.0185, -.043, .126), (.0125, .0105, .015), mirror=True, k=.01); F.ellipsoid((.04, -.022, .107), (.022, .0095, .013), mirror=True, k=.012, rot=(0, 0, -10))
    F.capsule((.028, -.036, .118), (.048, -.066, .098), .0085, .008, mirror=True, k=.012); F.ellipsoid((0, -.07, .105), (.036, .02, .022), k=.02)
    ey = m.part('eyes', h=.0095, mat='eye', col='#cfc4b4', bone='head', noAO=True); F = Frame(ey, HC, k=HK); F.sphere((.037, .004, .0905), .0205, mirror=True)
    ir = m.part('iris', h=.006, mat='eye', col='#4f7391', bone='head', noAO=True); F = Frame(ir, HC, k=HK); F.ellipsoid((.0362, .0025, .1075), (.0096, .0096, .0048), mirror=True)
    pu = m.part('pupil', h=.0038, mat='eye', col='#0a0808', bone='head', noAO=True); F = Frame(pu, HC, k=HK); F.ellipsoid((.036, .0025, .1108), (.0046, .0046, .0027), mirror=True)
    gl = m.part('glint', h=.0027, mat='glow', col='#cfd6e0', bone='head', noAO=True); F = Frame(gl, HC, k=HK); F.sphere((.0392, .0055, .1118), .0021); F.sphere((-.0328, .0055, .1118), .0021)
    ld = m.part('lids', h=.0074, mat='skin', col='#9a6d55', bone='lid*', mirror=True, noAO=True); F = Frame(ld, HC, k=HK)
    with ld.group(): F.sphere((.037, .004, .0905), .0242); F.plane((.34, -1, .16), (.037, .0066, .1), op='clip')
    lb = m.part('bags', h=.0078, mat='skin', col='#8a5f50', bone='head', mirror=True, noAO=True); F = Frame(lb, HC, k=HK)
    with lb.group(): F.sphere((.037, .003, .0905), .0236); F.plane((-.12, 1, .1), (.037, -.0062, .1), op='clip')
    hairy = dict(mat='hair', col=HAIR, disp=('strands', .0055, 42))
    def grizzle(v): n = nz(v, 60, 7); v.col[:] = fade(v.col * (.62 + .5 * n)[:, None], lin('#c9c2b6'), np.clip(n * 2.2 - 1.05, 0, 1) * .6); v.col[:] = fade(v.col, lin('#7a5a35'), np.clip((v.y - 1.93) * 3, 0, .35) * (1 - n))
    bw = m.part('brows', h=.0092, bone='brow*', mirror=True, noAO=True, paint=grizzle, **{**hairy, 'disp': ('strands', .003, 70)}); F = Frame(bw, HC, k=HK); F.tube([(.011, .040, .121, .0078), (.034, .0465, .116, .0108), (.062, .036, .099, .01), (.086, .012, .077, .005)], n=8)
    be = m.part('beard', h=.0152, k=.022, paint=grizzle, **hairy); F = Frame(be, HC, k=HK)
    F.ellipsoid((.083, -.055, .03), (.02, .062, .045), mirror=True, bone='head'); F.tube([(.075, -.09, .055, .032), (.045, -.125, .08, .036), (0, -.135, .092, .038)], mirror=True, bone='jaw', n=6)
    F.ellipsoid((0, -.165, .094), (.066, .055, .045), bone='jaw'); F.ellipsoid((0, -.215, .105), (.062, .05, .04), bone='beard1')
    for x, y0, y1, r in ((-.05, -.19, -.268, .029), (-.024, -.21, -.315, .031), (.004, -.21, -.335, .031), (.03, -.21, -.305, .031), (.052, -.19, -.262, .028)): F.tube([(x, y0, .10, r), (x * 1.04, (y0 + y1) / 2, .112, r * .85), (x * .9, y1, .118, .004)], bone='beard2', n=5)
    mu = m.part('moustache', h=.0112, bone='head', k=.012, paint=grizzle, **{**hairy, 'disp': ('strands', .004, 60)}); F = Frame(mu, HC, k=HK)
    F.tube([(.002, -.06, .138, .0125), (.027, -.066, .137, .0175), (.056, -.088, .117, .0165), (.076, -.125, .098, .012), (.082, -.165, .094, .003)], mirror=True, n=10)
    lp = m.part('lip', h=.009, mat='skin', col=LIP, bone='jaw', noAO=True); F = Frame(lp, HC, k=HK); F.ellipsoid((0, -.099, .118), (.026, .0095, .012))
    # great helm with the visor thrown back
    hm = m.part('helm', h=.0248, mat='steel', col=STEEL, bone='head', rigid=True, paint=plate); F = Frame(hm, HC, k=HK)
    with hm.group():
        F.ellipsoid((0, .028, -.016), (.130, .146, .152), disp=('dents', .005, 9)); F.cone((0, -.10, -.03), .158, .125, .032, ez=1.12); F.plane((0, -1, 0), (0, -.128, 0), op='clip')
        F.extrude([(-.085, -.3), (-.088, -.02), (-.078, .045), (0, .062), (.078, .045), (.088, -.02), (.085, -.3)], .2, at=(0, 0, .2), op='sub')
    e = lambda x, y, o=0.: -.016 + (.152 + o) * np.sqrt(max(1 - (x / (.130 + o)) ** 2 - ((y - .028) / (.146 + o)) ** 2, .0))
    F.tube([(x, y, e(x, y, .001), .0165) for x, y in spline([(-.088, -.108), (-.092, -.02), (-.083, .047), (-.045, .062), (0, .067), (.045, .062), (.083, .047), (.092, -.02), (.088, -.108)], 20)], n=20, **AU)
    F.tube([(0, .028 + .152 * np.sin(a), -.016 + .158 * np.cos(a), .018) for a in np.radians(np.linspace(84, 200, 11))], n=10, **AU); F.cyl((.134, .035, 0), .028, .017, rot=(0, 0, 90), mirror=True, **AU)
    vs = m.part('visor', h=.0178, mat='steel', col='#8390a6', bone='visor', rigid=True, paint=plate); VR = rotm((-66, 0, 0)); F = Frame(vs, H(0, .035, 0), VR, HK)
    with vs.group():
        F.ellipsoid((0, 0, 0), (.144, .163, .163), shell=.02); F.tube([(0, np.sin(a) * .168, np.cos(a) * .168, .013) for a in np.radians((-40, -20, 0, 22))], k=.05)
        F.plane((0, -.80, -.60), (0, 0, 0), op='clip'); F.plane((0, .95, -.31), (0, 0, 0), op='clip')
        F.box((.052, -.004, .15), (.036, .0125, .06), rot=(0, 18, -6), op='sub'); F.box((-.052, -.004, .15), (.036, .0125, .06), rot=(0, -18, 6), op='sub')
    for ea in (-36, 17): a = np.radians(ea); F.tube([(.147 * np.sin(b), .166 * np.sin(a) * np.cos(b), .166 * np.cos(a) * np.cos(b), .0135) for b in np.radians(np.linspace(-82, 82, 16))], n=15, **AU)
    F.tube([(0, np.sin(a) * .18, np.cos(a) * .18, .013) for a in np.radians((-35, -18, 0, 16))], n=6, **AU)
    # horsehair crest: once white, now the colour of old paper
    def plume(v): n = nz(v, 34, 3); v.col[:] *= (.62 + .55 * n)[:, None]; v.col[:] = fade(v.col, lin(BLUE), np.clip(1.15 - np.hypot(v.y - HC[1] - .03, v.z - HC[2] + .02) / (.193 * HK), 0, 1) * 2.6)
    pm = m.part('plume', h=.0265, mat='hair', col=PLUME, k=.03, paint=plume, disp=('strands', .013, 24)); F = Frame(pm, HC, k=HK)
    for a, L in ((92, .085), (108, .115), (124, .135), (140, .14)): a = np.radians(a); c, s = np.cos(a), np.sin(a); F.capsule((0, .028 + .15 * s, -.016 + .15 * c), (0, .028 + (.15 + L) * s + .01, -.016 + (.15 + L) * c - .045), .036, .026, fx=.72, bone='head')
    F.tube([(0, .185, -.15, .055), (0, .175, -.235, .062), (0, .08, -.30, .062), (0, -.06, -.325, .054), (.006, -.20, -.315, .036), (0, -.31, -.30, .005)], bone=None, n=14)
    for y, z, b_ in ((.185, -.15, 'plume1'), (.17, -.23, 'plume1'), (.08, -.295, 'plume2'), (0, -.315, 'plume2'), (-.1, -.32, 'plume3'), (-.22, -.31, 'plume3')): guide(pm, F.w((0, y, z)), b_, .2)

    # ================================================================ the shield. local space: x to his left, y up, z out of the face, grip at 0
    A, Bb, C, Z0, SY = .80, 1.40, .42, -.28, .17
    dz = lambda x, y, o=0.: Z0 + (C + o) * np.sqrt(np.maximum(1 - (x / (A + o)) ** 2 - (y / (Bb + o)) ** 2, .02))
    def seat(x, y, dx=0, dy=1, o=0.):
        q = np.array([x, y, dz(x, y)]); n = unit((x / A ** 2, y / Bb ** 2, (q[2] - Z0) / C ** 2)); t = np.array([dx, dy, 0.]); t = unit(t - n * (t @ n)); return q + n * o, np.column_stack([np.cross(t, n), t, n])
    def chord(x0, y0, x1, y1, o=0.):
        a, b = np.array([x0, y0, dz(x0, y0)]), np.array([x1, y1, dz(x1, y1)]); t = unit(b - a); n = seat((x0 + x1) / 2, (y0 + y1) / 2)[1][:, 2]; n = unit(n - t * (n @ t)); return a + n * o, np.column_stack([np.cross(t, n), t, n]), np.linalg.norm(b - a)
    def outline(k=1.0):
        P = [(.53 * np.cos(a), SY + .53 * np.sin(a)) for a in np.radians(np.linspace(-36, 216, 20))] + [(-.375, -.36), (-.245, -.62), (-.09, -.86), (0, -.93), (.09, -.86), (.245, -.62), (.375, -.36)]
        return [(x * k, SY + (y - SY) * k) for x, y in P]
    q0, R0 = seat(0, SY); fz = lambda x, y: -.03 + .085 * np.sqrt(max(1 - (x * x + y * y) / .205 ** 2, 0))    # the sun disc bulges out of the dome
    CLAWS = [((.13, .64), (.33, .40), (.475, .10)), ((.02, .58), (.23, .30), (.37, -.02)), ((-.07, .47), (.115, .215), (.26, -.10))]
    def claws(p, S):
        for c in CLAWS: S.tube([(x, y, dz(x, y) + max(fz(x, y - SY) + .012, 0) + .012, r) for (x, y), r in zip(spline(c, 6), (.004, .024, .031, .031, .028, .02, .004))], op='sub', n=10)
    def scratch(v):  # 0..1 near the claw marks
        q = (v.pos - SH) @ SR; w = np.zeros(len(q))
        for c in CLAWS: P = np.array(spline(c, 8)); w = np.maximum(w, np.exp(-(np.min(np.hypot(q[:, None, 0] - P[None, :, 0], q[:, None, 1] - P[None, :, 1]), 1) / .034) ** 2))
        return q, w
    def enamel(v):
        q, w = scratch(v); back = (v.nrm @ SR)[:, 2] < -.05; chip = np.clip(nz(v, 27) * 1.2 + nz(v, 11, 3) - 1.62, 0, 1) * 4 + w * 1.5; v.col[:] = fade(v.col * (.72 + .5 * nz(v, 7, 1))[:, None], lin('#9aa8c4'), chip); v.mat[chip > .5] = _kit.MAT_ID['steel']
        v.mat[back] = _kit.MAT_ID['wood']; v.col[back] = (lin(WOOD) * (.6 + .5 * (np.floor(q[:, 0] / .125) % 2) * .5 + .3 * nz(v, 9))[:, None])[back]
    def sungold(v): q, w = scratch(v); oldgold(v); v.col[:] = fade(v.col, lin('#e6d49a'), w * .8)
    pl = m.part('shieldPlate', h=.046, mat='horn', col=ENAMEL, bone='shield', rigid=True, paint=enamel); S = Frame(pl, SH, SR)
    with pl.group(): S.ellipsoid((0, 0, Z0), (A, Bb, C), shell=.056, disp=('dents', .008, 5)); S.extrude(outline(), 1.0, op='clip'); S.plane((0, 0, -1), (0, 0, -.12), op='clip')
    claws(pl, S); S.extrude([(-.07, .05), (.05, .03), (.0, -.12)], .5, at=(-.545, .33, 0), rot=(0, 0, 60), op='sub')
    ri = m.part('shieldRim', h=.0355, mat='gold', col=GOLD, bone='shield', rigid=True, paint=oldgold); S = Frame(ri, SH, SR)
    O = outline(.985); S.tube([(x, y, dz(x, y) - .026, .041) for x, y in O + [O[0]]], n=40); S.extrude([(-.075, .05), (.055, .03), (.0, -.13)], .5, at=(-.545, .33, 0), rot=(0, 0, 60), op='sub')
    for i in range(11):                                                          # a broken crown of rays round the rim
        a = np.radians(-12 + i * 20.4); c, s = np.cos(a), np.sin(a); q, R = seat(c * .515, SY + s * .515, c, s, -.026)
        if i == 7: continue                                                      # lost at the second siege
        poly = [(-.062, 0), (.062, 0), (.04, .06), (.014, .035), (-.01, .065), (-.04, .045)] if i in (2, 10) else [(-.062, 0), (.062, 0), (.0, .14 if i % 2 else .175)]
        S.extrude(poly, .034, at=q, R=R, bevel=.62, **({'mat': 'iron', 'col': IRON} if i == 4 else {}))
    ry = m.part('shieldSun', h=.0242, mat='gold', col=SUN, bone='shield', rigid=True, paint=sungold); S = Frame(ry, SH, SR)
    for i in range(14):
        a = 2 * np.pi * i / 14 + np.pi / 2; c, s = np.cos(a), np.sin(a)
        if i % 2 == 0: q, R, L = chord(c * .21, SY + s * .21, c * .478, SY + s * .478, -.004); S.extrude([(-.05, 0), (.05, 0), (.038, L * .4), (0, L), (-.038, L * .4)], .04, at=q, R=R, bevel=.62)
        else: S.tube([(c * r - s * w, SY + s * r + c * w, dz(c * r - s * w, SY + s * r + c * w) + .004, t) for r, w, t in ((.215, 0, .034), (.27, .016, .032), (.33, -.014, .026), (.385, .010, .018), (.435, 0, .005))], n=9)
    for j, y in enumerate((-.425, -.585, -.725)):                                # a small crown for every kingdom it has outlived
        q, R = seat(0, y, 0, 1, -.004); k = 1.08 - .15 * j; S.extrude([(-.078 * k, 0), (.078 * k, 0), (.098 * k, .09 * k), (.045 * k, .045 * k), (0, .105 * k), (-.045 * k, .045 * k), (-.098 * k, .09 * k)], .022, at=q, R=R)
    claws(ry, S)
    for x, y in [outline(.90)[i] for i in (1, 4, 6, 9, 12, 15, 18, 20, 21, 25, 26)]: S.sphere((x, y, dz(x, y) - .002), .024, mat='iron', col='#8a8078')
    # a sleeping face: Baldric says she has seen enough
    def sunskin(v): sungold(v); q = ((v.pos - SH) @ SR - q0) @ R0; v.em[:] = np.clip(1 - np.abs(np.hypot(q[:, 0], q[:, 1]) - .205) / .012, 0, 1) * np.clip((.03 - q[:, 2]) * 60, 0, 1) * 1.6
    sf = m.part('sunFace', h=.0162, mat='gold', col='#d2b660', bone='shield', rigid=True, k=.016, paint=sunskin); S = Frame(sf, SH + SR @ q0, SR @ R0)
    S.ellipsoid((0, 0, -.03), (.205, .205, .085)); S.torus((0, 0, .004), .226, .021, rot=(90, 0, 0), k=0)
    S.tube([(0, .062, fz(0, .062) - .002, .015), (0, .02, fz(0, .02) + .008, .018), (0, -.028, fz(0, -.03) + .016, .027)], n=6)
    for sg in (1, -1):
        S.ellipsoid((sg * .025, -.034, fz(.024, .034) + .006), (.0155, .013, .015)); S.tube([(sg * .012, .068, fz(.01, .066), .013), (sg * .06, .092, fz(.06, .09) + .002, .015), (sg * .118, .064, fz(.118, .064), .009)], n=8); S.ellipsoid((sg * .068, .035, fz(.068, .035) - .004), (.042, .025, .021)); S.ellipsoid((sg * .092, -.05, fz(.092, .05) - .014), (.045, .042, .032), k=.03)
        S.tube([(0, -.086, fz(0, .086) + .004, .013), (sg * .03, -.082, fz(.03, .082) + .003, .012), (sg * .06, -.092, fz(.06, .092) - .001, .007)], n=5)
    S.tube([(-.034, -.114, fz(.034, .114) + .001, .009), (0, -.12, fz(0, .12) + .004, .014), (.034, -.114, fz(.034, .114) + .001, .009)], n=4); S.ellipsoid((0, -.152, fz(0, .152) - .004), (.036, .026, .022), k=.02)
    claws(sf, Frame(sf, SH, SR)); S.plane((0, 0, -1), (0, 0, -.03), op='clip', k=0)
    sg_ = m.part('sunGlow', h=.0105, mat='glow', col=GLOW, bone='shield', rigid=True, noAO=True); S = Frame(sg_, SH + SR @ q0, SR @ R0)
    for s in (1, -1): S.tube([(s * .029, .030, fz(.031, .03) + .010, .005), (s * .068, .0145, fz(.068, .0145) + .0135, .0082), (s * .108, .030, fz(.106, .03) + .008, .005)], n=6)
    # back of the shield: grip, straps, crossbars; two broken arrows nobody bothered to pull
    sk = m.part('shieldBack', h=.033, mat='leather', col=LEA, bone='shield', rigid=True); S = Frame(sk, SH, SR)
    S.capsule((-.09, 0, .0), (.09, 0, .0), .036, .036); S.capsule((-.10, 0, .0), (-.12, 0, .085), .03, .032); S.capsule((.10, 0, .0), (.12, 0, .085), .03, .032)
    for y in (.42, -.42): S.tube([(x, y, dz(x, y) - .072, .03) for x in np.linspace(-.42 if y > 0 else -.32, .42 if y > 0 else .32, 6)], mat='iron', col=DARK, flat=1.4, side=(0, 1, 0), n=5)
    aw = m.part('arrows', h=.0145, mat='wood', col='#7a5a3a', bone='shield', rigid=True); S = Frame(aw, SH, SR)
    for x, y, tx, ty, L in ((-.33, -.10, -.35, .25, .17), (.16, -.33, .3, .15, .12)): q = np.array((x, y, dz(x, y))); d = unit((tx, ty, 1)); S.capsule(q - d * .03, q + d * L, .0145, .0135)

    # ================================================================ the sword: broad, notched, still straight. local y along the blade, x across the edge
    G = np.array([-.872, 1.022, .092]); WR = np.column_stack([(0, 1., 0), (0, 0, 1.), (1., 0, 0)])
    def blade(v): q = (v.pos - G) @ WR; v.col[:] *= (.78 + .4 * nz(v, 12, 6))[:, None]; v.col[:] = fade(v.col, lin('#b4bfd0'), np.clip((np.abs(q[:, 0]) - .042) * 40, 0, 1) * .8)
    bd = m.part('blade', h=.0205, mat='steel', col='#8593aa', bone='sword', rigid=True, paint=blade); S = Frame(bd, G, WR)
    S.extrude([(-.078, .16), (.078, .16), (.076, .50), (.056, .52), (.074, .56), (.070, .86), (.052, .88), (.067, .91), (.060, 1.14), (0, 1.38), (-.060, 1.14), (-.070, .745), (-.052, .725), (-.073, .69)], .026, bevel=.42, ridge=.004)
    for z in (.036, -.036): S.capsule((0, .2, z), (0, .92, z), .023, .015, op='sub')
    hl = m.part('hilt', h=.0175, mat='gold', col=GOLD, bone='sword', rigid=True, paint=oldgold); S = Frame(hl, G, WR)
    S.tube([(-.205, .185, 0, .02), (-.17, .165, 0, .027), (-.06, .142, 0, .028), (0, .138, 0, .034), (.06, .142, 0, .028), (.17, .165, 0, .027), (.205, .185, 0, .02)], n=14); S.ellipsoid((0, .15, 0), (.052, .052, .04)); S.ellipsoid((0, -.185, 0), (.05, .045, .036)); S.cyl((0, -.14, 0), .027, .017)
    for j in range(8): S.extrude([(-.018, .04), (.018, .04), (0, .09)], .024, at=(0, .15, 0), rot=(0, 0, j * 45), bevel=.9)
    gr = m.part('grip', h=.0195, mat='leather', col='#3c2a20', bone='sword', rigid=True); S = Frame(gr, G, WR); S.capsule((0, -.14, 0), (0, .12, 0), .028, .03)
    return m
