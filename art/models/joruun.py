"""Joruun Skybreaker - storm giant who lost a bet with the sky and has to carry its weather.
Beard and hair are one thundercloud. His gauntlets are carved like dice: the right one shows six, the left one shows one (his luck).
Lightning tattoos and cloud veins are cut out of an inflated copy of the skin / cloud, so they bend exactly like what they sit on."""
from sculpt import *

SKIN, SKD, SKL = '#56749a', '#28335a', '#8db0cc'
STORM, STORMD, STORML = '#2b3764', '#080b1c', '#7b93d6'
STONE, IRON, BRZ, VERD, WOOL, LEA, BONE = '#3d4558', '#3f4e76', '#a98a4c', '#2f8f86', '#232d48', '#46301f', '#b0a284'
unit = lambda v: np.asarray(v, float) / np.linalg.norm(v)

# ---- lightning drawing: jagged strokes as 2D outlines
def zig(a, b, n, amp, rng):
    a, b = np.asarray(a, float), np.asarray(b, float); d = b - a; L = np.hypot(*d); v = np.array([-d[1], d[0]]) / L; sg = 1 if rng.random() < .5 else -1
    return np.array([a + d * (i / n + (0 if i in (0, n) else rng.uniform(-.2, .2) / n)) + v * (0 if i in (0, n) else sg * (1 if i % 2 else -1) * amp * L / n * rng.uniform(.45, 1.2)) for i in range(n + 1)])
def stroke(P, w0, w1):
    P = np.asarray(P, float); n = len(P); L, R = [], []
    for i in range(n):
        a = unit(P[i] - P[i - 1]) if i else unit(P[1] - P[0]); b = unit(P[i + 1] - P[i]) if i < n - 1 else a; t = unit(a + b); w = (w0 + (w1 - w0) * i / (n - 1)) * .5 / max(.62, t @ a); o = np.array([-t[1], t[0]]) * w; L.append(P[i] + o); R.append(P[i] - o)
    return L + R[::-1]
def tree(a, b, n, w, rng, twigs=(), amp=.55, end=.018):
    """main stroke a->b plus forks: twigs = [(where 0..1, dx, dy)]"""
    P = zig(a, b, n, amp, rng); out = [stroke(P, w, end)]
    for at, dx, dy in twigs:
        i = min(n - 1, max(1, int(round(at * n)))); L = np.hypot(dx, dy); out.append(stroke(zig(P[i], P[i] + [dx, dy], max(2, int(round(L / .07))), amp, rng), w * .72, end))
    return out
def frame(up, n):
    """axes for a decal: local Y along `up`, local Z out of the surface"""
    y = unit(up); z = np.asarray(n, float); z = unit(z - y * (z @ y)); return np.column_stack([np.cross(y, z), y, z])
def decal(P, polys, at, R, half=.4): [P.extrude(q, half, at=np.asarray(at) + R @ np.array([0, 0, half]), R=R, bone=None) for q in polys]
def zoom(P, S, c):
    """everything added to part P from now on is scaled by S about c"""
    c, add = np.asarray(c, float), P._add
    def _add(typ, params, at=(0, 0, 0), R=None, rot=None, scale=1., **o):
        for q in ('k', 'rnd'):
            if {**P.d, **o}.get(q): o[q] = {**P.d, **o}[q] * S
        return add(typ, params, c + S * (np.asarray(at, float) - c), R=R, rot=rot, scale=scale * S, **o)
    P._add = _add; return P

def dull(k=.3, more=None):
    """thin parts read as 'all edge' to the shader and bleach; damp their curvature"""
    def f(v):
        if more: more(v)
        v.cur[:] *= k
    return f

HS, HC = 1.17, np.array([0, 2.2, .08])                       # the head is drawn small and blown up: easier to keep in proportion
hz = lambda *p: tuple(HC + HS * (np.asarray(p, float) - HC))

def make():
    B = {
        'root': (None, (0, 0, 0)), 'hips': ('root', (0, 1.06, 0)), 'spine': ('hips', (0, 1.28, 0)), 'chest': ('spine', (0, 1.58, -.02)), 'neck': ('chest', (0, 2.02, .06)), 'head': ('neck', (0, 2.14, .11)), 'jaw': ('head', hz(0, 2.25, .15)),
        'clav*': ('chest', (.16, 1.94, -.01)), 'armU*': ('clav*', (.57, 1.91, -.03)), 'armL*': ('armU*', (.85, 1.45, -.05)), 'hand*': ('armL*', (1.01, .99, .06)),
        'legU*': ('hips', (.23, 1.0, 0)), 'legL*': ('legU*', (.31, .57, .06)), 'foot*': ('legL*', (.335, .15, -.03)),
        'cloud*': ('clav*', (.46, 2.02, -.06)), 'cloudB': ('chest', (0, 2.04, -.26)), 'hair1': ('head', (0, 2.4, -.1)), 'hair2': ('hair1', (0, 2.14, -.32)), 'hair3': ('hair2', (0, 1.84, -.45)), 'hair4': ('hair3', (0, 1.58, -.5)),
        'beard1': ('jaw', (0, 2.11, .26)), 'beard2': ('beard1', (0, 1.94, .36)), 'beard3': ('beard2', (-.01, 1.72, .4)), 'beard4': ('beard3', (-.03, 1.52, .4)),
        'crown': ('head', (0, 2.72, .05)), 'crownB': ('head', (0, 2.72, .05)), 'brow*': ('head', hz(.075, 2.405, .27)), 'lid*': ('head', hz(.068, 2.35, .255)), 'eye*': ('head', hz(.068, 2.35, .255)), 'spark': ('head', hz(.2, 2.36, .1)),
        'kiltF': ('hips', (0, 1.04, .27)), 'kiltF2': ('kiltF', (0, .8, .34)), 'kiltB': ('hips', (0, 1.04, -.26)), 'kiltB2': ('kiltB', (0, .8, -.33)),
        'stick': ('hips', (.1, 1.12, -.33)), 'tass1': ('stick', (.62, .9, -.4)), 'tass2': ('tass1', (.64, .74, -.4)), 'dice1': ('hips', (-.33, 1.04, .22)), 'dice2': ('dice1', (-.37, .88, .27)),
        'arc*': ('hand*', (1.08, .72, .12)), 'coin': ('chest', (.42, 1.62, .78)), 'rock': ('hand.R', (-1.02, .3, .3)), 'puff': ('hand.R', (-1.2, .3, .24)), 'plug': ('chest', (0, 2.75, 1.05)),
    }
    m = Model('joruun', B, 2.75, bounds=((-1.7, -.25, -1.1), (1.7, 3.1, 1.4)), info={'springs': [
        {'bones': ['beard2', 'beard3', 'beard4'], 'stiff': .16, 'grav': 2.5, 'wind': .5}, {'bones': ['hair2', 'hair3', 'hair4'], 'stiff': .11, 'grav': 2, 'wind': .9},
        {'bones': ['kiltF', 'kiltF2'], 'stiff': .16, 'grav': 6}, {'bones': ['kiltB', 'kiltB2'], 'stiff': .16, 'grav': 6}, {'bones': ['dice1', 'dice2'], 'stiff': .05, 'grav': 9, 'wind': .3}, {'bones': ['tass1', 'tass2'], 'stiff': .05, 'grav': 8, 'wind': .8}],
        'tip': {'hand.L': [1.1, .47, .17], 'hand.R': [-1.1, .47, .17]}, 'mouth': [0, 2.2, .4, 'jaw'], 'cast': [-1.09, .55, .15, 'hand.R']})
    rng = np.random.default_rng(11)

    # ------------------------------------------------------------ flesh (used twice: skin, and inflated for the tattoos)
    def flesh(P, g=0.):
        e, c = (lambda *a, **o: P.ellipsoid(*a, rnd=g, **o)), (lambda *a, **o: P.capsule(*a, rnd=g, **o)); M = dict(mirror=True)
        e((0, 1.11, 0), (.33, .2, .25), bone='hips', k=.1); e((0, 1.34, .05), (.345, .26, .285), bone='spine', k=.12); e((0, 1.72, -.03), (.45, .33, .285), bone='chest', k=.12)
        e((.205, 1.785, .165), (.235, .16, .15), bone='chest', k=.03, rot=(0, 18, -9), **M); e((.37, 1.6, -.1), (.145, .29, .19), bone='chest', k=.08, **M); e((.3, 1.95, -.07), (.3, .15, .18), bone='chest', k=.1, **M)
        e((.6, 1.9, -.03), (.215, .225, .21), bone='armU*', k=.045, **M); c((.63, 1.83, -.03), (.85, 1.46, -.05), .15, .115, bone='armU*', k=.06, **M); e((.725, 1.67, .06), (.112, .175, .11), bone='armU*', k=.028, rot=(0, 0, 30), **M); e((.785, 1.66, -.13), (.1, .19, .095), bone='armU*', k=.035, rot=(0, 0, 30), **M)
        c((.85, 1.45, -.05), (1.01, 1.02, .05), .125, .115, bone='armL*', k=.05, **M); e((.9, 1.34, .0), (.15, .19, .135), bone='armL*', k=.03, rot=(-14, 0, 20), **M)
        c((.22, 1.0, 0), (.31, .58, .055), .21, .14, bone='legU*', k=.1, **M); e((.27, .82, .06), (.16, .23, .16), bone='legU*', k=.08, **M); e((.312, .585, .12), (.09, .085, .06), bone='legL*', k=.03, **M)
        c((.31, .56, .055), (.335, .17, -.03), .13, .09, bone='legL*', k=.06, **M); e((.328, .42, -.05), (.115, .165, .125), bone='legL*', k=.04, **M)
    def skin(v):
        n = np.sin(v.x * 9 + 2 * np.sin(v.y * 6)) * np.cos(v.z * 8 + 1.4 * np.sin(v.y * 7 + v.x * 4)); v.col[:] *= (1 + .1 * n)[:, None]
        d = np.clip(-v.nrm[:, 1] * .8 + .15, 0, 1)[:, None] * .8; v.col[:] = v.col * (1 - d) + lin(SKD) * d; t = np.clip(v.nrm[:, 1] * .8 - .1, 0, 1)[:, None] * .42; v.col[:] = v.col * (1 - t) + lin(SKL) * t
        cr = np.clip(-v.cur * 2.1, 0, 1)[:, None] * .62; v.col[:] = v.col * (1 - cr) + lin(SKD) * cr; hi = np.clip(v.cur * 1.2 - .12, 0, 1)[:, None] * .25; v.col[:] = v.col * (1 - hi) + lin(SKL) * hi
        low = np.clip((.75 - v.y) * 1.3, 0, .5)[:, None]; v.col[:] = v.col * (1 - low) + lin('#3c4c72') * low
    b = m.part('body', h=.052, mat='skin', col=SKIN, paint=skin); flesh(b); b.sphere((0, 1.27, .335), .03, op='sub', k=.03); b.capsule((0, 1.98, .02), (0, 2.2, .1), .15, .13, bone='neck', k=.08)

    tt = m.part('tattoo', h=.0222, mat='skin', col='#ffc83c', noAO=True, em=1.05)
    with tt.group(): flesh(tt, .0085)
    with tt.group(op='clip'):
        F, K = np.eye(3), frame((0, 1, 0), (0, 0, -1))
        decal(tt, tree((-.36, 1.9), (-.2, 1.2), 9, .034, rng, ((.3, .13, -.13), (.5, -.13, -.15), (.72, .12, -.09))), (0, 0, .02), F); decal(tt, tree((.4, 1.84), (.27, 1.33), 7, .032, rng, ((.4, -.13, -.13), (.7, .1, -.14))), (0, 0, .02), F)
        decal(tt, tree((.1, 1.62), (-.02, 1.2), 5, .034, rng, ((.25, .2, -.08), (.5, -.2, -.1))), (0, 0, -.02), K)
        for s, seed in ((1, 3), (-1, 8)):
            r2 = np.random.default_rng(seed); q = lambda x, y, z: np.array([x * s, y, z]); up = q(-.27, .46, .02); Ru = frame(up, q(.72, .5, .56)); Rl = frame(q(-.16, .46, -.11), q(.72, .3, .62))
            decal(tt, tree((-.03, .27), (.03, -.25), 7, .035, r2, ((.35, .12, -.13), (.62, -.11, -.12)) if s > 0 else ((.3, -.12, -.1), (.55, .12, -.13))), q(.71, 1.69, -.04), Ru, .3); decal(tt, tree((0, .13), (.01, -.12), 3, .03, r2, ((.4, .08, -.09),)), q(.9, 1.32, -.01), Rl, .3)

    # ------------------------------------------------------------ bare feet, iron ankle bands
    f = m.part('feet', h=.034, mat='skin', col='#435b80', k=.04, mirror=True, bone='foot*', paint=skin); f.ellipsoid((.34, .125, .0), (.095, .1, .13)); f.ellipsoid((.345, .075, .12), (.12, .065, .14)); f.ellipsoid((.335, .07, -.1), (.08, .07, .085))
    for dx, dz, r in ((-.08, .285, .05), (-.012, .292, .04), (.046, .272, .038), (.1, .232, .034)): f.capsule((.345 + dx * .85, .06, .17), (.345 + dx, r * .95, dz), r * .95, r, k=.018)
    an = m.part('ankle', h=.042, mat='iron', col=IRON, bone='legL*', mirror=True, rigid=True, paint=dull(.35)); an.cone((.33, .245, -.015), .142, .155, .055, rnd=.016)
    ch = m.part('chain', h=.02, mat='iron', col='#50545f', bone='legL.R', rigid=True); ch.torus((-.475, .205, .03), .038, .015, rot=(0, 30, 90)); ch.torus((-.485, .125, .05), .036, .0145, rot=(90, 20, 0), ez=1.25)

    # ------------------------------------------------------------ head: big jovial face, broad nose, gap-toothed grin with one gold tooth
    def face(v):
        x, y, z = v.x / HS, HC[1] + (v.y - HC[1]) / HS, HC[2] + (v.z - HC[2]) / HS; skin(v); g = lambda cx, cy, sx, sy, a: (a * np.exp(-(((np.abs(x) - cx) / sx) ** 2 + ((y - cy) / sy) ** 2)) * (z > .16))[:, None]
        for q, col in ((g(0, 2.306, .055, .036, .6) * (z > .3)[:, None], '#8d5f7c'), (g(.1, 2.294, .034, .028, .42), '#845c80'), (g(.068, 2.356, .046, .034, .72), '#1e2547'), (g(0, 2.225, .1, .03, .5), '#4a3558')): v.col[:] = v.col * (1 - q) + lin(col) * q
    H = zoom(m.part('head', h=.0205, mat='skin', col=SKIN, k=.045, bone='head', paint=face), HS, HC)
    H.ellipsoid((0, 2.355, .11), (.158, .165, .17)); H.ellipsoid((0, 2.255, .17), (.135, .088, .125)); H.ellipsoid((.088, 2.306, .236), (.056, .038, .049), mirror=True, k=.016); H.capsule((.028, 2.4, .282), (.135, 2.4, .2), .026, .029, mirror=True, k=.02)
    H.ellipsoid((.069, 2.352, .293), (.044, .03, .034), mirror=True, op='sub', k=.015); H.ellipsoid((.08, 2.309, .25), (.044, .026, .036), mirror=True, k=.014); H.capsule((0, 2.385, .275), (0, 2.32, .33), .024, .036, k=.02); H.ellipsoid((0, 2.311, .35), (.05, .041, .046), k=.016); H.ellipsoid((.043, 2.302, .32), (.026, .025, .029), mirror=True, k=.01)
    H.ellipsoid((.172, 2.335, .1), (.031, .066, .05), mirror=True, rot=(-12, -24, -10), k=.018); H.ellipsoid((.192, 2.338, .12), (.015, .038, .026), mirror=True, rot=(-12, -24, -10), op='sub', k=.012)
    grin = [(-.094, .026), (-.05, .009), (0, .004), (.05, .009), (.094, .026), (.078, -.012), (.045, -.036), (0, -.045), (-.045, -.036), (-.078, -.012)]; H.extrude(grin, .09, at=(0, 2.222, .32), curve=40, op='sub', k=.01)
    J = zoom(m.part('jawm', h=.0188, mat='skin', col=SKIN, k=.03, bone='jaw', paint=face), HS, HC); J.ellipsoid((0, 2.148, .18), (.115, .048, .112)); J.tube([(-.084, 2.21, .225, .016), (-.045, 2.183, .278, .018), (0, 2.174, .292, .019), (.045, 2.183, .278, .018), (.084, 2.21, .225, .016)], k=.02, n=12)
    mo = zoom(m.part('mouth', h=.028, mat='flesh', col='#1c0812', bone='head', noAO=True), HS, HC); mo.ellipsoid((0, 2.212, .2), (.1, .055, .055)); to = zoom(m.part('tongue', h=.02, mat='flesh', col='#6d2c46', bone='jaw', noAO=True), HS, HC); to.ellipsoid((.008, 2.19, .245), (.046, .015, .04))
    te = zoom(m.part('teeth', h=.0106, mat='bone', col='#d8cdb0', noAO=True, bone='head', rigid=True), HS, HC); gt = zoom(m.part('goldtooth', h=.0098, mat='gold', col='#d89a34', noAO=True, bone='head', rigid=True), HS, HC)
    for x, w, P in ((-.066, .0115, te), (-.041, .0125, te), (-.0135, .0145, gt), (.017, .0145, te), (.061, .012, te)): P.box((x, 2.2175 + 2.4 * x * x, .296 - x * x * 8), (w * .86, .0135, .008), rnd=.004, rot=(0, x * 330, -x * 160))
    for x in (-.03, .0, .031): te.box((x, 2.188 + 2 * x * x, .28 - x * x * 7), (.013, .008, .008), rnd=.004, rot=(0, x * 330, 0), bone='jaw')
    ey = zoom(m.part('eyes', h=.0155, mat='eye', col='#c3ccd4', mirror=True, bone='eye*', noAO=True), HS, HC); ey.sphere((.068, 2.35, .255), .0345)
    ir = zoom(m.part('iris', h=.0095, mat='eye', em=.55, col='#e2a32a', mirror=True, bone='eye*', noAO=True, rigid=True), HS, HC); ir.ellipsoid((.0655, 2.346, .283), (.0205, .0205, .009))
    pu = zoom(m.part('pupil', h=.0078, mat='void', col='#07070d', mirror=True, bone='eye*', noAO=True, rigid=True), HS, HC); pu.ellipsoid((.065, 2.346, .2893), (.0132, .0138, .006))
    gl = zoom(m.part('glint', h=.0052, mat='glow', col='#ffffff', bone='eye.L', noAO=True, rigid=True), HS, HC); gl.sphere((.0742, 2.356, .2935), .0048); gl.sphere((-.0588, 2.356, .2935), .0048, bone='eye.R')
    ld = zoom(m.part('lids', h=.0135, mat='skin', col='#3d5480', mirror=True, bone='lid*', rigid=True, noAO=True), HS, HC)
    with ld.group(): ld.sphere((.068, 2.35, .255), .0415, shell=.014); ld.plane((-.16, -.86, .5), (.068, 2.347, .255), op='clip'); ld.plane((0, 0, -1), (0, 0, .24), op='clip')
    er = zoom(m.part('earring', h=.011, mat='gold', col='#c88a3a', bone='head', rigid=True), HS, HC); er.torus((-.186, 2.262, .115), .024, .0085, rot=(90, 60, 0))

    # ------------------------------------------------------------ the thundercloud: lists of puffs, meshed as cloud and again (inflated) for the veins
    G = {'mantle': [], 'hair': [], 'beard': [], 'mane': [], 'locks': []}   # mane and locks swing free, so they must not cull the skin behind them
    def puff(g, c, r, bone, out, n=8, s=.5, S=False):
        c, o = np.asarray(c, float), unit(out)
        if S: c, r = np.array(hz(*c)), r * HS
        G[g].append((c, r, bone))
        for i in range(n): d = unit(unit(rng.normal(size=3)) + o * .8); q = r * (s + rng.uniform(-.17, .15)); G[g].append((c + d * (r * 1.12 - q * .62), q, bone))
    # mantle over both shoulders, heavier on his right
    for c, r, bn, o, n in (((.3, 2.03, .08), .16, 'cloud.L', (.3, .8, .7), 9), ((.53, 2.06, -.04), .18, 'cloud.L', (.6, 1, .2), 12), ((.42, 2.07, -.25), .18, 'cloud.L', (.5, .6, -.8), 10), ((-.3, 2.04, .1), .175, 'cloud.R', (-.3, .8, .8), 9), ((-.56, 2.1, -.03), .21, 'cloud.R', (-.6, 1, .2), 14), ((-.43, 2.09, -.28), .2, 'cloud.R', (-.5, .6, -.8), 11),
        ((.16, 2.06, -.34), .19, 'cloudB', (.2, .4, -1), 10), ((-.17, 2.08, -.36), .19, 'cloudB', (-.2, .4, -1), 10)): puff('mantle', c, r, bn, o, n)
    # hair: a thunderhead that piles up over his brow and pours down behind him
    for c, r, bn, o, n in (((.02, 2.492, .115), .075, 'head', (.1, 1, .8), 6), ((-.075, 2.485, .06), .085, 'head', (-.6, 1, .3), 6), ((.09, 2.475, .04), .085, 'head', (.8, .8, .2), 6), ((.0, 2.52, -.02), .115, 'head', (0, 1, 0), 9), ((.13, 2.39, -.03), .075, 'head', (1, .2, -.2), 5), ((-.13, 2.39, -.03), .075, 'head', (-1, .2, -.2), 5), ((0, 2.4, -.13), .15, 'hair1', (0, .5, -1), 9)): puff('hair', c, r, bn, o, n, S=True)
    for c, r, bn, o, n in (((.02, 2.18, -.34), .18, 'hair1', (0, .2, -1), 8), ((-.02, 1.96, -.44), .18, 'hair2', (0, -.1, -1), 11), ((.04, 1.75, -.49), .14, 'hair3', (0, -.2, -1), 9), ((-.03, 1.57, -.5), .1, 'hair4', (0, -.4, -1), 7), ((.02, 1.44, -.5), .064, 'hair4', (0, -1, -.3), 4)): puff('mane', c, r, bn, o, n)
    # beard: jaw line, chin, then a slow avalanche down the chest
    for c, r, bn, o, n in (((.15, 2.2, .13), .055, 'jaw', (1, -.2, .3), 5), ((-.15, 2.2, .13), .055, 'jaw', (-1, -.2, .3), 5), ((.105, 2.125, .205), .066, 'jaw', (.8, -.4, .7), 6), ((-.105, 2.125, .205), .066, 'jaw', (-.8, -.4, .7), 6), ((0, 2.085, .265), .08, 'beard1', (0, -.3, 1), 6)): puff('beard', c, r, bn, o, n, S=True)
    for c, r, bn, o, n in (((.11, 1.98, .3), .115, 'beard2', (.7, 0, .8), 8), ((-.11, 1.97, .31), .12, 'beard2', (-.7, 0, .8), 8), ((0, 1.87, .36), .13, 'beard2', (0, 0, 1), 9), ((-.02, 1.7, .39), .108, 'beard3', (0, -.1, 1), 9), ((-.04, 1.55, .4), .076, 'beard4', (0, -.4, 1), 7), ((-.02, 1.45, .4), .048, 'beard4', (0, -1, .4), 4)): puff('locks', c, r, bn, o, n)
    def cloud(P, g, grow=0.): [P.sphere(c, r + grow, bone=bn, k=.016) for c, r, bn in G[g]]
    def storm(v):
        up = v.nrm[:, 1]; t = np.clip(up * .6 + .4 + v.cur * .25, 0, 1) ** 1.5; v.col[:] = lin(STORMD) * (1 - t[:, None]) + lin(STORM) * t[:, None]; hi = np.clip(v.cur * .8 + up * .75 - .62, 0, 1)[:, None] * .75; v.col[:] = v.col * (1 - hi) + lin(STORML) * hi
        n = np.sin(v.x * 4.3 + 1.1) * np.sin(v.y * 5.1 + 2.3 * np.sin(v.z * 3.1)) + .4 * np.sin(v.z * 7.7 + v.x * 6); w = (np.clip(-v.cur * 1.9 - .2, 0, 1) * np.clip(n * 1.8 - .1, 0, 1))[:, None]; v.col[:] = v.col * (1 - w) + lin('#8f86ff') * w; v.em[:] += w[:, 0] * 1.1
    for g, h in (('mantle', .049), ('hair', .044), ('beard', .042), ('mane', .046), ('locks', .043)): cloud(m.part(g, h=h, noAO=g in ('mane', 'locks'), mat='void', col=STORM, paint=storm), g)
    ms = zoom(m.part('moustache', h=.0185, mat='void', col='#3c4770', bone='head', mirror=True, noAO=True, k=.012, paint=lambda v: v.col.__imul__((.45 + 1.1 * np.clip(v.nrm[:, 1] * .7 + .35, 0, 1))[:, None])), HS, HC); ms.tube([(.012, 2.268, .365, .014), (.045, 2.263, .352, .0215), (.088, 2.258, .305, .019), (.124, 2.268, .262, .0135), (.146, 2.292, .245, .008)], n=12); ms.sphere((.052, 2.272, .355), .018); ms.sphere((.092, 2.268, .31), .016)
    bw = zoom(m.part('brows', h=.0178, mat='void', col='#3c4770', bone='brow*', mirror=True, noAO=True, k=.02, paint=lambda v: v.col.__imul__((.4 + 1.2 * np.clip(v.nrm[:, 1], 0, 1))[:, None])), HS, HC); bw.tube([(.026, 2.404, .306, .016), (.06, 2.418, .3, .021), (.105, 2.42, .268, .019), (.146, 2.402, .222, .012)], n=10); [bw.sphere(c, r) for c, r in (((.05, 2.426, .302), .02), ((.094, 2.431, .278), .021), ((.126, 2.42, .247), .017))]
    glow = dict(h=.0248, mat='skin', col='#ffd968', noAO=True, em=1.5)
    def veins(g, *spots):
        cv = m.part('vein' + g, **glow)
        with cv.group(): cloud(cv, g, .005)
        with cv.group(op='clip'): [decal(cv, tree(a, b_, n, w, rng, tw, .6, .017), np.asarray(at) - np.asarray(frame(up, nn)[:, 2]) * .12, frame(up, nn), .2) for at, nn, up, a, b_, n, w, tw in spots]
    veins('mantle', ((.5, 2.22, -.06), (.25, 1, .1), (0, 0, -1), (-.13, .16), (.12, -.17), 6, .03, ((.4, .12, .05), (.7, -.12, -.05))), ((-.55, 2.28, -.06), (-.25, 1, .1), (0, 0, -1), (.16, .17), (-.13, -.17), 6, .03, ((.3, -.14, .02), (.6, .13, -.08))))
    veins('mane', ((0, 1.86, -.6), (0, 0, -1), (0, 1, 0), (.08, .22), (-.02, -.26), 7, .03, ((.3, -.13, -.06), (.6, .11, -.08))))
    veins('locks', ((-.01, 1.82, .5), (0, 0, 1), (0, 1, 0), (-.06, .17), (.0, -.26), 6, .028, ((.3, .13, -.07), (.62, -.1, -.08))))

    # ------------------------------------------------------------ crown of static: two crackling rings that spin against each other
    cr = m.part('crown', h=.0168, mat='glow', col='#a8904a', bone='crown', noAO=True, rigid=True); r3 = np.random.default_rng(5)
    def ring(P, R, y, n, jr, jy, r, bn, tilt, a0=0., a1=360., close=True):
        q = [(R * (1 + jr * (1 if i % 2 else -1) * r3.uniform(.4, 1)) * np.sin(a), y + jy * r3.uniform(-1, 1), .05 + R * (1 + jr * (1 if i % 2 else -1) * r3.uniform(.4, 1)) * np.cos(a)) for i, a in enumerate(np.radians(np.linspace(a0, a1, n, endpoint=not close)))]; q = [(x, yy + (z - .05) * tilt, z) for x, yy, z in q + q[:1] * close]
        [P.tube([(*a, r), (*b_, r)], n=1, bone=bn) for a, b_ in zip(q, q[1:])]; return q
    q = ring(cr, .3, 2.665, 17, .1, .02, .012, 'crown', .12)
    for i in range(0, 17, 3): x, y, z = q[i]; o = unit((x, 0, z - .05)); k = (1.25, .8, 1.05, .75, 1.15, .85)[i // 3]; cr.tube([(x, y, z, .0125), (x + o[0] * .03 + .02, y + .05 * k, z + o[2] * .03, .0118), (x + o[0] * .015 - .012, y + .08 * k, z + o[2] * .015, .0115), (x + o[0] * .055, y + .145 * k, z + o[2] * .055, .0095)], n=3)
    c2 = m.part('crownB', h=.0185, mat='glow', col='#6f82b8', bone='crownB', noAO=True, rigid=True); [ring(c2, .35, 2.655 + .02 * i, 6, .12, .03, .0118, 'crownB', -.12, 120 * i, 120 * i + 62, False) for i in range(3)]
    sk = zoom(m.part('spark', h=.0165, mat='glow', col='#fff0b8', bone='spark', noAO=True, rigid=True), HS, HC); [sk.tube([(*p, .0108) for p in P], n=len(P) - 1) for P in (((.33, 2.56, .02), (.27, 2.5, .07), (.29, 2.45, .06), (.225, 2.41, .1), (.2, 2.36, .11)), ((.27, 2.5, .07), (.24, 2.53, .11), (.25, 2.47, .13), (.2, 2.44, .16), (.21, 2.4, .17)))]

    # ------------------------------------------------------------ dice gauntlets: storm-quarried stone cubes in an iron harness
    GC, rot, GR = np.array([1.09, .735, .13]), (-14, 0, 19), rotm((-14, 0, 19)); g = lambda x, y, z: tuple(GC + GR @ np.array([x, y, z], float))
    def rock(v):
        n = np.sin(v.x * 21 + 3 * np.sin(v.y * 13)) * np.cos(v.z * 19 + 2 * np.sin(v.x * 11)); v.col[:] *= (1 + .2 * n)[:, None]; e = np.clip(v.cur * 1.5 - .1, 0, 1)[:, None] * .4; v.col[:] = v.col * (1 - e) + lin('#737c92') * e; v.col[:] *= (.45 + .55 * np.clip((v.nrm[:, 1] + 1) * .8, 0, 1))[:, None]
    gs = m.part('gaunt', h=.046, mat='stone', col=STONE, bone='hand*', mirror=True, rigid=True, paint=rock); gs.box(g(0, 0, 0), (.212, .2, .238), rnd=.045, rot=rot)
    for i in range(4): z = -.183 + .122 * i; gs.box(g(.02, -.225, z), (.13, .085, .053), rnd=.028, rot=rot)
    gs.capsule(g(-.1, .07, .235), g(-.15, -.09, .285), .072, .064); gs.capsule(g(-.15, -.09, .285), g(-.065, -.14, .295), .064, .054)
    gi = m.part('gauntIron', h=.0505, mat='iron', col=IRON, bone='hand*', mirror=True, rigid=True, paint=dull(.35))
    gi.box(g(0, .155, 0), (.24, .038, .266), rnd=.016, rot=rot); gi.box(g(.02, -.125, 0), (.226, .034, .266), rnd=.016, rot=rot); gi.box(g(.035, -.318, 0), (.08, .034, .24), rnd=.016, rot=rot); [gi.cone(g(.035, -.37, -.183 + .122 * i), .02, .05, .032, rot=rot, rnd=.008) for i in range(4)]
    for sx, sz in ((1, 1), (1, -1), (-1, -1)): gi.box(g(.216 * sx, .015, .242 * sz), (.036, .15, .036), rnd=.014, rot=rot)
    gi.cone(g(-.005, .31, 0), .15, .212, .125, rot=rot, rnd=.014)
    def patina(v): n = np.sin(v.x * 31) * np.sin(v.y * 27 + 2 * np.sin(v.z * 17)) * .5 + .5; w = np.clip(.3 + n * .5 - v.cur * 1.9 - np.clip(v.nrm[:, 1], 0, 1) * .3, 0, .82)[:, None]; v.col[:] = v.col * (1 - w) + lin(VERD) * w; v.mat[w[:, 0] > .42] = MAT_ID['stone']  # verdigris is dull, bare bronze shines
    gb = m.part('gauntTrim', h=.042, mat='gold', col=BRZ, bone='hand*', mirror=True, rigid=True, paint=patina); gb.torus(g(-.005, .435, 0), .205, .028, rot=rot); gb.torus(g(-.005, .205, 0), .155, .025, rot=rot); [gb.sphere(g(.198 * np.sin(a), .325, .198 * np.cos(a)), .03) for a in np.radians((60, 120, 0, 180))]
    pp = m.part('pips', h=.026, mat='glow', col='#a8863a', noAO=True, rigid=True)
    def pips(s, n, side):
        for u, w in {1: [(0, 0)], 2: [(-1, 1), (1, -1)], 3: [(-1, 1), (0, 0), (1, -1)], 6: [(-1, 1), (-1, 0), (-1, -1), (1, 1), (1, 0), (1, -1)]}[n]:
            r = .055 if n == 1 else .036; c = g(.216, .015 + u * .066, w * .1) if side == 'x' else g(w * .098, .015 + u * .064, -.244)
            pp._add('ellipsoid', (r, r, r * .55), (c[0] * s, c[1], c[2]), R=np.diag([s, 1, 1]) @ GR @ (rotm((0, 90, 0)) if side == 'x' else np.eye(3)), bone='hand.L' if s > 0 else 'hand.R')
    pips(1, 1, 'x'); pips(-1, 6, 'x'); pips(1, 2, 'z'); pips(-1, 3, 'z')
    hn = m.part('anvilhorn', h=.034, mat='iron', col=IRON, bone='hand.R', rigid=True); mx = lambda x, y, z: tuple(np.array(g(x, y, z)) * [-1, 1, 1]); [hn.tube([(*mx(.22, .16, z), .056), (*mx(.34, .2, z * 1.1), .042), (*mx(.46, .3, z * 1.2), .008)], n=7) for z in (-.14, .14)]
    ac = m.part('arcs', h=.0245, mat='glow', col='#e8d48c', mirror=True, bone='arc*', noAO=True, rigid=True); [ac.tube([(*g(*p), r) for p, r in zip(P, (.015, .018, .018, .018, .014))], n=4) for P in (((.24, .2, -.3), (.36, .08, -.2), (.27, -.04, -.1), (.38, -.16, .02), (.24, -.34, .06)), ((.14, -.42, .1), (.05, -.38, .28), (-.02, -.26, .22), (-.1, -.2, .38), (-.02, .04, .33)))]

    # ------------------------------------------------------------ kilt, bronze plates, belt
    def wool(v):
        a = np.degrees(np.arctan2(v.x, v.z)); st = (np.abs((a / 24 + 50) % 1 - .5) < .1) | (np.abs((v.y / .13 + .3) % 1 - .5) < .1); v.col[:] = np.where(st[:, None], lin('#4d5c86') * .8, v.col); v.col[:] *= (.5 + .8 * np.clip((v.y - .45) / .6, 0, 1))[:, None]; hm = (v.y < .57)[:, None]; v.col[:] = np.where(hm, lin('#8a6c38') * .5, v.col)
    kl = m.part('kilt', h=.052, mat='cloth', col=WOOL, k=.03, paint=wool); sk_ = dict(rt=.335, rb=.46, H=.53, thick=.022, folds=14, amp=.024, ez=.86, hem=.014)
    kl.skirt((0, 1.08, 0), arc=(76, 58), bone='legU*', mirror=True, **sk_); kl.cyl((0, 1.075, 0), .345, .05, ez=.84, bone='hips', k=.08)
    kl.skirt((0, 1.08, .0), **{**sk_, 'H': .3, 'rb': .41}, arc=(0, 25), bone='kiltF'); kl.skirt((0, 1.08, 0), **{**sk_, 'rt': .36, 'rb': .465}, arc=(0, 22), bone='kiltF2', k=.05); kl.skirt((0, 1.08, 0), **{**sk_, 'H': .3, 'rb': .41}, arc=(180, 48), bone='kiltB'); kl.skirt((0, 1.08, 0), **{**sk_, 'rt': .36, 'rb': .465}, arc=(180, 46), bone='kiltB2', k=.05)
    def bronze(v):  # verdigris runs down from the rivets
        r = np.hypot(v.x, v.z / .88); t = np.where(r > .452 - (v.y - .85) * .1, (.905 - v.y) / .27, (1.065 - v.y) / .23); n = np.sin(v.x * 31 + 2 * np.sin(v.y * 9)) * np.sin(v.y * 7 + v.z * 27)
        w = np.clip((t + n * .28 - .5) * 2.6, 0, .88)[:, None]; v.col[:] = v.col * (1 - w) + lin('#5c9a96') * .8 * w; v.mat[w[:, 0] > .5] = MAT_ID['stone']; v.cur[:] *= .22
    pl = m.part('plates', h=.039, mat='gold', col='#c29a4a', rigid=True, paint=bronze)
    def plate(deg, y, w, h_, r, bn, tilt=-13): a = np.radians(deg); pl.extrude([(-w * .92, h_), (w * .92, h_), (w, -h_ * .45), (w * .5, -h_), (-w * .5, -h_), (-w, -h_ * .45)], .03, at=(r * np.sin(a), y, r * .88 * np.cos(a)), R=rotm((0, deg, 0)) @ rotm((tilt, 0, 0)), bone=bn, bevel=.3, ridge=.018)
    for s, L in ((1, '.L'), (-1, '.R')):
        for d in (62, 97): plate(d * s, .77, .105, .135, .475, 'legU' + L, -12)
        for d in (44, 80, 116): plate(d * s, .95, .105, .115, .425, 'legU' + L)
    plate(0, .87, .115, .175, .41, 'kiltF', -10)
    be = m.part('belt', h=.045, mat='leather', col=LEA, bone='hips', rigid=True); be.cyl((0, 1.125, .005), .36, .066, ez=.85, rnd=.02)
    bk = m.part('buckle', h=.0212, mat='gold', col=BRZ, bone='hips', rigid=True, paint=patina); bk.cyl((0, 1.14, .33), .135, .026, rot=(84, 0, 0), rnd=.012); bk.torus((0, 1.14, .355), .116, .021, rot=(84, 0, 0)); bk.tube([(.078 * (1 - i / 11) * np.cos(i * .8), 1.143 + .078 * (1 - i / 11) * np.sin(i * .8), .364, .016) for i in range(11)], n=20)
    # gambler's knucklebones on a cord
    dc = m.part('dice', h=.0165, mat='bone', col=BONE, rigid=True); dc.box((-.37, .92, .27), (.036, .036, .036), rnd=.012, rot=(20, 30, 38), bone='dice1'); dc.box((-.395, .81, .3), (.036, .036, .036), rnd=.012, rot=(50, 10, 20), bone='dice2'); dc.tube([(-.325, 1.08, .24, .0125), (-.36, .98, .26, .0125), (-.39, .84, .295, .0125)], bone='dice1', mat='leather', col='#6a4a2e')

    # ------------------------------------------------------------ rain-stick trophy slung across the small of his back
    a0, a1 = np.array([-.6, 1.36, -.36]), np.array([.68, .96, -.44]); ax = unit(a1 - a0); at = lambda t: a0 + (a1 - a0) * t; Rs = frame(ax, (0, 0, -1))
    rs = m.part('rainstick', h=.041, mat='wood', col='#7a5a34', bone='stick', rigid=True, paint=lambda v: v.col.__imul__((.72 + .4 * (np.sin((v.pos @ ax) * 52) > -.3))[:, None])); rs.capsule(at(0), at(1), .056, .064)
    rw = m.part('stickwrap', h=.034, mat='leather', col='#6d2822', bone='stick', rigid=True); [rw._add('cyl', [.066, .036, 1], at(t), R=Rs, rnd=.01) for t in (.14, .86)]; [rw._add('cyl', [.074, .014, 1], at(t), R=Rs, rnd=.01, mat='gold', col=BRZ) for t in (.0, 1.)]
    sl = m.part('sling', h=.034, mat='leather', col=LEA, bone='hips', rigid=True); [sl._add('torus', [.078, .022, 1, 1], at(t), R=Rs) for t in (.32, .66)]
    fe = m.part('feathers', h=.0195, mat='feather', col='#b8c4d8', rigid=True, paint=lambda v: v.col.__setitem__(slice(None), np.where((v.y < .7)[:, None], lin('#1d2338'), v.col))); [fe.extrude([(0, .1), (.012, .02), (.032, -L * .5), (.018, -L * .85), (0, -L), (-.018, -L * .85), (-.032, -L * .5), (-.012, .02)], .012, at=(.67 + dx, .85, -.44 - .02 * i), rot=(0, 25 * i, 9 - 12 * i), bone='tass1') for i, (dx, L) in enumerate(((-.04, .24), (.02, .3)))]

    # the kit drops skin that is buried in cloud, so a hard turn of the head would open a hole: this dark core rests out in the open and every clip moves it into the collar
    kg = m.part('plug', h=.066, mat='void', col='#0c1022', bone='plug', noAO=True, rigid=True, paint=lambda v: v.ao.__setitem__(slice(None), .5)); kg.ellipsoid((0, 2.75, 1.05), (.36, .15, .26)); kg.ellipsoid((0, 2.8, 1.03), (.2, .15, .19))
    # ------------------------------------------------------------ props the clips bring out: betting coin, boulder, a fistful of storm
    co = m.part('coin', h=.0172, mat='gold', col='#d9a02e', bone='coin', noAO=True, rigid=True); co.cyl((.42, 1.62, .78), .09, .0145, rnd=.004); co.torus((.42, 1.624, .78), .08, .0135); co.sphere((.42, 1.632, .78), .034); [co.sphere((.42 + dx, 1.606, .78 + dz), .022) for dx, dz in ((-.024, 0), (.02, .012), (0, -.022))]
    ro_ = m.part('boulder', h=.094, mat='stone', col='#5a554e', bone='rock', noAO=True, rigid=True, disp=('chisel', .035, 3.2), paint=lambda v: (rock(v), v.ao.__setitem__(slice(None), np.maximum(v.ao, .8)))); ro_.ellipsoid((-1.02, .3, .3), (.37, .34, .36)); ro_.ellipsoid((-.86, .42, .36), (.21, .21, .23))
    rv = m.part('boulderarcs', h=.036, mat='glow', col='#fff0b0', bone='rock', noAO=True, rigid=True); [rv.tube([(-1.02 + .42 * np.sin(a) * np.cos(b_), .3 + .4 * np.sin(b_), .3 + .42 * np.cos(a) * np.cos(b_), .027) for a, b_ in P], n=len(P) - 1) for P in (((0, .8), (.4, .5), (.3, .1), (.8, -.1), (.7, -.5)), ((2.2, .7), (2.5, .3), (2.3, .0), (2.8, -.3)), ((4.1, .6), (4.4, .3), (4.2, -.1), (4.7, -.3)))]
    pf = m.part('puff', h=.046, mat='void', col=STORM, bone='puff', noAO=True, rigid=True, paint=lambda v: (storm(v), v.ao.__setitem__(slice(None), np.maximum(v.ao, .7)))); r4 = np.random.default_rng(2); pf.sphere((-1.2, .3, .24), .16); [pf.sphere(np.array([-1.2, .3, .24]) + unit(r4.normal(size=3)) * .15, r4.uniform(.07, .1), k=.02) for _ in range(9)]
    return m
