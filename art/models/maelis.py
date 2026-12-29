"""Maelis the Hollow Sage - nobody is wearing this robe. Two tenants, one cowl, a great many stars."""
import sculpt
from sculpt import *

# right half: cyan, tidy, his. left half: violet, torn, the other one's. (metals are tinted blue because the sky they mirror is warm)
IND, MID, NIGHT, BLK, CYAN, VIO, SIL, PALE, STONE, IRON = '#463f94', '#2c2768', '#1a1638', '#0a0812', '#4fc3d4', '#8f55ea', '#8fb0ea', '#b4b4e2', '#5a6488', '#3a4c86'

# ---------------------------------------------------------------- helpers
def S(x): x = np.clip(x, 0, 1); return x * x * (3 - 2 * x)
def nz(v): v = np.asarray(v, float); return v / np.linalg.norm(v, axis=-1, keepdims=True)
def pol(a, r, y, ez=1): a = np.radians(a); return np.array([r * np.sin(a), y, r * ez * np.cos(a)])

def sdf(p, pts):
    """signed distance of a (finished) part at world points"""
    N = (Node * len(p.nodes))(*p.nodes); pool = np.asarray(p.m.pool or [0], np.float32); G = np.ascontiguousarray(np.asarray(pts, float).reshape(-1, 3), dtype=np.float32); D = np.empty(len(G), np.float32); fp = ctypes.POINTER(F)
    sculpt._lib.evalMany(ctypes.byref(N), len(p.nodes), pool.ctypes.data_as(fp), G.ctypes.data_as(fp), len(G), D.ctypes.data_as(fp)); return D.astype(float)
def grad(p, pts, e=.003): return nz(np.stack([sdf(p, pts + d) - sdf(p, pts - d) for d in np.eye(3) * e], -1) + 1e-9)
def snap(p, pts, it=12):
    pts = np.asarray(pts, float).copy()
    for _ in range(it): pts -= (sdf(p, pts)[:, None] * .9) * grad(p, pts)
    return pts
def seam(a, b, pts, it=40):
    """curve where two solids meet (hood outside x hood hole): alternating projection"""
    pts = np.asarray(pts, float).copy()
    for _ in range(it): pts = snap(b, snap(a, pts, 1), 1)
    return pts
def shoot(p, o, d, n=90):
    """march rays o + t d onto the surface of a part"""
    o, d = np.atleast_2d(o).astype(float), nz(np.atleast_2d(d)); t = np.zeros(len(o))
    for _ in range(n): t += sdf(p, o + d * t[:, None]) * .7
    P = o + d * t[:, None]; bad = (np.abs(sdf(p, P)) > .01) | (t > 1.5); P[bad] = snap(p, (o + d * .55)[bad], 40) if bad.any() else P[bad]; return P
def dull(v): v.cur *= .18       # thin metal is all edge: without this, wear bleaches it to copper
def scratch(m): return Part(m, 'tmp', .01, {}, True, .05, None, None)      # a solid used only for measuring

def put(v, m, ws):
    """own skin weights: [(bone, weight array)...], best two win"""
    A = v.col.base; W = np.stack([np.broadcast_to(np.asarray(w, float), v.x.shape) for _, w in ws]); ids = np.array([m.bi[b] for b, _ in ws])
    o = np.argsort(-W, 0); r = np.arange(W.shape[1]); w0, w1 = W[o[0], r], W[o[1], r]; A[:, 9], A[:, 10], A[:, 11] = ids[o[0]], ids[o[1]], w1 / np.maximum(w0 + w1, 1e-6)
def chain(c, js, soft):
    """weights along a bone chain; js = coordinate of each joint (rising), first bone also owns everything before it"""
    up = [np.ones_like(c)] + [S((c - j) / (2 * soft) + .5) for j in js[1:]] + [np.zeros_like(c)]; return [up[i] * (1 - up[i + 1]) for i in range(len(js))]
def mixc(v, c, w): w = np.clip(w, 0, 1)[:, None]; v.col[:] = v.col * (1 - w) + lin(c) * w

def fingers(m, part, W, f, n, specs, wrist=.0, scale=1.0):
    """long hand in its own frame: f along the fingers, n out of the palm, thumb side = n x f. specs: [(points (a,b,c,r)..., bones)]; returns a skinning function"""
    f = nz(f); n = nz(np.asarray(n, float) - f * np.dot(n, f)); s = np.cross(n, f); R = np.column_stack([f, n, s]); W = np.asarray(W, float); L = lambda a, b, c: W + R @ (np.array([a, b, c]) * scale)
    paths = []
    for pts, bones in specs:
        Q = [(*L(a, b, c), r * scale) for a, b, c, r in pts]; part.tube(Q, k=.008 * scale, n=9); paths.append((np.array(Q)[:, :3], bones))
    def weigh(v):
        P = np.column_stack([np.abs(v.x), v.y, v.z]); best = np.full(len(P), 9.0); own = np.zeros(len(P), int); along = np.zeros(len(P))
        for i, (Q, _) in enumerate(paths):
            C = spline(Q, 40); d = np.linalg.norm(P[:, None] - C[None], axis=2); j = d.argmin(1); dd = d[np.arange(len(P)), j]; k = dd < best; best[k] = dd[k]; own[k] = i; along[k] = j[k] / 40
        a = ((P - W) @ f) / scale; ws = {}
        for sd, sg in (('.L', 1), ('.R', -1)):
            side = (v.x >= 0) if sg > 0 else (v.x < 0); ws['hand' + sd] = np.where(side, .001, 0.0)
            for i, (Q, bones) in enumerate(paths):
                me = side & (own == i)
                if len(bones) == 2: j1, j2 = bones[0][1], bones[1][1]; g1 = S((along - j1) / .16 + .5); g2 = S((along - j2) / .2 + .5); add = [('hand', 1 - g1), (bones[0][0], g1 * (1 - g2)), (bones[1][0], g2)]
                else: g1 = S((along - bones[0][1]) / .2 + .5); add = [('hand', 1 - g1), (bones[0][0], g1)]
                for b, w in add: ws[b + sd] = ws.get(b + sd, 0) + np.where(me & (a > .035), w, 0)
            ws['hand' + sd] = ws['hand' + sd] + np.where(side & (a <= .035), 1.0, 0)
        put(v, m, list(ws.items()))
    return L, R, weigh

# ---------------------------------------------------------------- the sage
TAB = [(78, .80, 1.42), (200, .76, 1.12), (318, .80, 1.24)]            # tablets at rest: angle, radius, height
WISP = [(20, .40, .07), (78, .46, .14), (136, .43, .06), (190, .54, .11), (246, .43, .06), (304, .46, .15)]   # void wisps: angle, reach, lowest height
HS = 1.27                                                                                                  # hand size

def make():
    B = {
        'root': (None, (0, 0, 0)), 'hips': ('root', (0, 1.04, 0)), 'spine': ('hips', (0, 1.2, 0)), 'chest': ('spine', (0, 1.42, -.01)), 'neck': ('chest', (0, 1.68, -.01)), 'head': ('neck', (0, 1.78, 0)),
        'clav*': ('chest', (.06, 1.62, -.01)), 'armU*': ('clav*', (.2, 1.61, -.015)), 'armL*': ('armU*', (.345, 1.35, -.01)), 'hand*': ('armL*', (.3, 1.235, .28)),
        'legRobe1': ('hips', (0, 1.0, 0)), 'legRobe2': ('legRobe1', (0, .76, 0)), 'legRobe3': ('legRobe2', (0, .54, 0)),
        'sleeveA*': ('armL*', (.315, 1.13, .19)), 'sleeveB*': ('sleeveA*', (.32, .97, .2)),
        'ribA*': ('chest', (.13, 1.5, -.23)), 'ribB*': ('ribA*', (.155, 1.18, -.29)), 'ribC*': ('ribB*', (.17, .86, -.33)),
        'halo': ('neck', (0, 2.0, -.34)), 'orb': ('root', (0, 1.3, .5)), 'orbR': ('orb', (0, 1.3, .5)), 'eyeA': ('head', (.043, 1.945, .085)), 'eyeB': ('head', (-.04, 1.92, .085)), 'stars': ('head', (0, 1.93, .02)), 'shards': ('clav.L', (.36, 1.62, -.03)),
    }
    for i, (a, r, y) in enumerate(TAB): B[f'tab{i + 1}'] = ('root', tuple(pol(a, r, y)))
    WP = [[pol(a - 8, .08, .52), pol(a, .15, .4), pol(a + 4, .17 + (r - .17) * .42, y + .17), pol(a + 12, r * .82, y + .04), pol(a + 22, r + .02, y), pol(a + 31, r + .1, y + .025), pol(a + 38, r + .16, y + .075)] for a, r, y in WISP]
    for i, P in enumerate(WP): B[f'legWisp{i + 1}'] = ('legRobe3', tuple(P[1])); B[f'legWisp{i + 1}b'] = (f'legWisp{i + 1}', tuple(P[3]))
    # long hands: index, middle, ring+little as pairs of bones, plus a thumb
    HW, HF, HN = np.array([.3, 1.235, .28]), (-.34, -.06, .94), (-.86, .5, -.2); f_ = nz(HF); n_ = nz(np.asarray(HN) - f_ * np.dot(HN, f_)); s_ = np.cross(n_, f_); lo = lambda a, b, c: tuple(HW + (f_ * a + n_ * b + s_ * c) * HS)
    B.update({'fiA1*': ('hand*', lo(.088, 0, .029)), 'fiA2*': ('fiA1*', lo(.142, .012, .032)), 'fiB1*': ('hand*', lo(.092, 0, .009)), 'fiB2*': ('fiB1*', lo(.152, .013, .01)), 'fiC1*': ('hand*', lo(.086, 0, -.02)), 'fiC2*': ('fiC1*', lo(.138, .013, -.024)), 'fiT*': ('hand*', lo(.03, .006, .03))})
    m = Model('maelis', B, 2.2, bounds=((-1.05, -.05, -1.0), (1.05, 2.6, 1.05)), info={'springs': [
        {'bones': ['legRobe1', 'legRobe2', 'legRobe3'], 'stiff': .10, 'grav': 1.5, 'wind': .5, 'damp': .88},
        *[{'bones': [f'legWisp{i + 1}', f'legWisp{i + 1}b'], 'stiff': .06, 'grav': .3, 'wind': 1.5, 'damp': .9} for i in range(6)],
        *[{'bones': ['sleeveA' + s, 'sleeveB' + s], 'hang': .6, 'stiff': .09, 'grav': 4, 'wind': .5} for s in ('.L', '.R')],
        *[{'bones': ['ribA' + s, 'ribB' + s, 'ribC' + s], 'stiff': .07, 'grav': 2.5, 'wind': 1.4, 'damp': .9} for s in ('.L', '.R')]],
        'cast': [0, 1.3, .5, 'orb'], 'mouth': [0, 1.9, .15], 'tip': {'orb': [0, 1.3, .5]}})
    rng = np.random.default_rng(11)
    drop = lambda v: chain(-v.y, [-9, -.95, -.76, -.54], .09)
    def robeskin(v): h, a, b, c = drop(v); put(v, m, [('hips', h), ('legRobe1', a), ('legRobe2', b), ('legRobe3', c)])
    twin = lambda v, w, k=1.0: (mixc(v, VIO, w * k * (v.x >= 0)), mixc(v, CYAN, w * k * (v.x < 0)))         # left violet, right cyan

    # ---- the cowl: a tall gothic point with a hole full of night
    def cowl(p):
        p.ellipsoid((0, 1.915, -.005), (.158, .2, .18), k=.06); p.ellipsoid((0, 1.75, -.02), (.18, .12, .15), k=.09)
        p.tube([(0, 1.98, .06, .105), (0, 2.09, .01, .085), (0, 2.17, -.06, .055), (0, 2.215, -.15, .028), (0, 2.23, -.235, .008)], k=.09, n=16)
    HOLE = [((0, 1.915, .15), (.105, .15, .2)), ((0, 1.995, .15), (.06, .132, .185))]
    ou, ho = scratch(m), scratch(m); cowl(ou); [ho.ellipsoid(a, r, k=.05) for a, r in HOLE]
    def cowlpaint(v):
        d = sdf(ho, v.pos); ins = d < .005; mixc(v, MID, np.where(ins, 0, S((1.92 - v.y) / .2) * .8)); mixc(v, '#7a72cc', np.where(ins, 0, np.exp(-(v.x / .022) ** 2) * (v.z < .05) * .55)); v.col[ins] = lin('#040308')
    c = m.part('cowl', h=.0205, mat='cloth', col=IND, bone='head', paint=cowlpaint); cowl(c); [c.ellipsoid(a, r, op='sub', k=.012) for a, r in HOLE]
    for a, b in (((.13, 2.0, -.05), (.165, 1.75, .07)), ((.085, 2.08, -.1), (.165, 1.8, -.1)), ((.03, 2.1, -.12), (.07, 1.8, -.17))): c.capsule(a, b, .011, .02, op='sub', k=.035, mirror=True)      # soft folds
    th = np.linspace(0, 2 * np.pi, 41)[:-1]; rim = seam(ou, ho, np.column_stack([.11 * np.cos(th), 1.935 + .185 * np.sin(th), np.full(40, .15)])); rim += grad(ou, rim) * .004
    c.tube([(*q, .019) for q in [*(rim - [0, 0, .012]), rim[0] - [0, 0, .012]]], n=60, k=.02); ct = m.part('cowlTrim', h=.0112, mat='steel', col=SIL, bone='head', rigid=True, paint=dull); ct.tube([(*q, .0125) for q in [*(rim + [0, 0, .008]), rim[0] + [0, 0, .008]]], n=90)
    # the night inside: a small galaxy that wheels, and two tenants
    st = m.part('stars', h=.0038, mat='glow', bone='stars', noAO=True)
    for i in range(56):
        t = (i + .5) / 56; a = (i % 2) * np.pi + t * 5.6 + rng.normal(0, .2); r = .004 + .102 * t ** .75; q = np.array([r * .82 * np.cos(a), 1.93 + r * 1.5 * np.sin(a), .0 + .05 * t + rng.uniform(-.02, .03)])
        if sdf(ho, [q])[0] > -.01: q[2] += .05
        if sdf(ho, [q])[0] < -.004: st.sphere(q, rng.choice([.0033, .0036, .0042, .005], p=[.45, .3, .17, .08]), col=['#7fc4ff', '#b79cff', '#dfe8ff', '#4fa0c8', '#7d5ae0'][i % 5])
    ey = m.part('eyes', h=.0048, mat='glow', noAO=True)
    for bn, x, y, s, cc in (('eyeA', .043, 1.945, 1.0, '#b98aff'), ('eyeB', -.04, 1.92, .92, '#8ff2ff')): ey.sphere((x, y, .085), .0135 * s, bone=bn, col=cc); ey.ellipsoid((x, y, .085), (.0052, .033 * s, .005), bone=bn, k=.008, col=cc); ey.ellipsoid((x, y, .085), (.026 * s, .0052, .005), bone=bn, k=.008, col=cc)

    # ---- mantle: two rows of pointed lappets
    def surf(k, th, y, out=0.0):
        """point on the dome of a mantle layer; th radians from +Z"""
        u = np.clip((k['at'][1] - y) / k['H'], 0, 1); r = k['rt'] + (k['rb'] - k['rt']) * u ** k['pow'] + out; return np.array([r * k['ex'] * np.sin(th), y, k['at'][2] + r * k['ez'] * np.cos(th)])
    def mantleskin(v):
        ax = np.abs(v.x); side = S((ax - .1) / .16) * S((1.78 - v.y) / .12); arm = side * (.35 + .3 * S((ax - .22) / .14)); L = v.x >= 0
        put(v, m, [('chest', 1 - arm), ('armU.L', arm * L), ('armU.R', arm * ~L)])
    def lappets(p, k, n0, valley, tip, roof, trim=None, r=.0135, thick=.04):
        """dome with 8 points, solid down to `roof`, cloth-thin below. valley/tip = heights as functions of the angle"""
        y0, y1 = k['at'][1], k['at'][1] - k['H']; ys = y0 - (y0 - y1) * np.linspace(0, 1, 15) ** 1.7; R0 = lambda y: k['ex'] * (k['rt'] + (k['rb'] - k['rt']) * ((y0 - y) / k['H']) ** k['pow']); yi = np.linspace(y1, roof or y1, 6); path = []
        with p.group():
            p.revolve([(0, y0 + .02), (R0(y0) * .8, y0 + .012), *[(R0(y), y) for y in ys], *([(R0(y) - thick * (1.05 if y > y1 else .9), y) for y in yi] + [(0, roof + .02)] if roof else [(0, y1)])], at=(0, 0, k['at'][2]), ez=k['ez'] / k['ex'])
            for j in range(8):
                a = np.radians(n0 + j * 45); w = np.radians(22.5); V = surf(k, a, valley(a)); T1, T0 = surf(k, a + w, tip(a + w)), surf(k, a - w, tip(a - w)); tn = nz((T1 - T0) * [1, 0, 1]); R = np.column_stack([tn, [0, 1, 0], np.cross(tn, [0, 1, 0])]); x1, x0 = (T1 - V) @ tn, (T0 - V) @ tn
                p.extrude([(0, 0), (x1, T1[1] - V[1]), (x1, -.6), (x0, -.6), (x0, T0[1] - V[1])], .16, at=V, R=R, op='sub')
                e = np.linspace(0, 1, 7)[:, None]; mid = lambda A, B_: np.array([surf(k, np.arctan2(q[0] / k['ex'], (q[2] - k['at'][2]) / k['ez']), q[1], -.004) for q in A + (B_ - A) * e]); path += [*mid(T0, V)[:-1], *mid(V, T1)[:-1]]
        if trim: trim.tube([(*q, r) for q in [*path, path[0]]], n=len(path) * 2)
        return path
    K1 = dict(at=(0, 1.73, -.02), rt=.1, rb=.385, H=.42, ex=1.14, ez=.80, pow=.58); K2 = dict(at=(0, 1.765, -.02), rt=.105, rb=.325, H=.26, ex=1.15, ez=.86, pow=.55)
    m1 = m.part('mantle', h=.0278, mat='cloth', col=MID, bone='chest', paint=lambda v: (mantleskin(v), mixc(v, IND, S((1.52 - v.y) / .14) * .7))); lappets(m1, K1, 0, lambda a: 1.50, lambda a: 1.37 - .05 * np.cos(a * 2), 1.56, thick=.066)
    tr = m.part('mantleTrim', h=.0158, mat='steel', col=SIL, bone='chest', paint=lambda v: (mantleskin(v), dull(v)))
    m2 = m.part('mantleTop', h=.0255, mat='cloth', col=NIGHT, bone='chest', paint=lambda v: (mantleskin(v), mixc(v, MID, S((v.y - 1.66) / .1) * .7))); path = lappets(m2, K2, 22.5, lambda a: 1.625, lambda a: 1.535 - .025 * np.cos(a) - .02 * np.cos(a * 2), None, tr)
    bd = m.part('beads', h=.0105, mat='glow', bone='chest', noAO=True, paint=lambda v: (mantleskin(v), twin(v, np.ones_like(v.x))))
    for j in range(8): a = np.radians(j * 45); bd.sphere(surf(K1, a + np.radians(22.5), 1.385 - .05 * np.cos(2 * a + np.radians(45)), .02), .0135)
    # his side holds together, the other side is coming off in flakes
    fl = m.part('flakes', h=.0135, mat='crystal', col='#6a48c8', bone='shards', rigid=True, noAO=True, em=.35)
    for i in range(8): a = rng.uniform(0, 6.28); q = np.array([.35 + .16 * (i / 8) + rng.uniform(-.02, .03), 1.60 + .02 * i + rng.uniform(-.05, .05), -.03 + .15 * np.sin(a)]); z = .025 * (1.1 - i / 12); fl.box(q, (z, z * 1.3, .0105), rot=(rng.uniform(0, 180), rng.uniform(0, 180), 0), rnd=.002)

    # ---- body: solid cloth, torn open down the back
    TEAR = [(0, 1.5, -.175, .012), (.012, 1.4, -.158, .046), (-.01, 1.27, -.13, .056), (.012, 1.12, -.135, .034), (0, 1.02, -.16, .01)]
    tear = scratch(m); tear.tube(TEAR, n=16)
    def bodypaint(v):
        d = sdf(tear, v.pos); mixc(v, MID, S((1.3 - v.y) / .3) * .8); mixc(v, '#040308', (d < .006) * 1.0); e = np.exp(-((d - .012) / .009) ** 2) * (v.z < 0); mixc(v, VIO, e); v.em[:] = np.maximum(v.em, e * 1.4)
    b = m.part('body', h=.032, mat='cloth', col=IND, k=.08, paint=bodypaint)
    b.ellipsoid((0, 1.47, -.015), (.19, .2, .13), bone='chest'); b.ellipsoid((0, 1.22, -.005), (.138, .2, .112), bone='spine'); b.ellipsoid((.13, 1.59, -.015), (.1, .065, .085), bone='chest', mirror=True); b.ellipsoid((0, 1.06, 0), (.15, .1, .13), bone='hips'); b.tube(TEAR, n=16, op='sub', k=.012, bone=None)
    s2 = m.part('backStars', h=.0046, mat='glow', bone='spine', noAO=True)
    for i in range(24):
        t = rng.uniform(.08, .92); y = 1.49 - .46 * t; w = .04 * np.sin(np.pi * t) ** .7; s2.sphere((rng.uniform(-w, w), y, -.115 - rng.uniform(0, .025)), rng.choice([.004, .0046, .006]), col=['#8fd8ff', '#c9b4ff', '#ffffff'][i % 3], bone='chest' if y > 1.32 else 'spine')
    cb = m.part('bands', h=.0185, mat='cloth', col=NIGHT, bone='chest')
    for sg in (1, -1):
        P = snap(b, np.array([[.13 * sg, 1.62, .06], [.07 * sg, 1.54, .12], [-.005 * sg, 1.43, .13], [-.07 * sg, 1.29, .115], [-.115 * sg, 1.17, .08]])); cb.tube([(*(q + g * .006), .016) for q, g in zip(P, grad(b, P))], flat=2.3, side=[(.8, .55 * sg, .1)] * 5, n=20)
    sa = m.part('sash', h=.025, mat='cloth', col=NIGHT, bone='hips', rigid=True, disp=('rings', .005, 21)); sa.revolve([(.0, .07), (.146, .07), (.16, .04), (.163, -.03), (.155, -.07), (0, -.07)], at=(0, 1.13, -.002), ez=.83)
    cl = m.part('clasp', h=.0125, mat='steel', col=SIL, bone='hips', rigid=True, paint=dull); cl.torus((0, 1.13, .142), .052, .0125, rot=(84, 0, 0)); [cl.cone((.072 * np.sin(np.radians(a)), 1.13 + .072 * np.cos(np.radians(a)), .142), .012, .002, .024, rot=(0, 0, -a)) for a in range(0, 360, 60)]
    cg = m.part('claspGem', h=.0095, mat='void', col='#05030b', bone='hips', rigid=True); cg.sphere((0, 1.13, .145), .034)

    # ---- robe: separate folds of cloth, each fraying at its own height, open at the front on nothing at all
    ro = m.part('robe', h=.0365, mat='cloth', col=IND, k=.045, bone='legRobe1'); F0 = 29
    folds = []
    for i in range(13):
        a = F0 + i * (360 - 2 * F0) / 12; bk = np.cos(np.radians(a)) < -.3; L = .40 + .07 * np.sin(i * 4.1) - (.07 if bk else 0); R = .345 + .035 * np.sin(i * 2.9); tw = 1 if 0 < i < 12 else 0
        q = [pol(a, .1, 1.1, .85), pol(a + 4 * tw, .19, .86, .92), pol(a + 9 * tw, .28, .62, .97), pol(a + 16 * tw, R, L, 1), pol(a + 22 * tw, R + .035, L - .15, 1)]; folds.append(q)
        ro.tube([(*q[0], .05), (*q[1], .054), (*q[2], .054), (*q[3], .041), (*q[4], .009)], flat=1.3, side=[(np.cos(np.radians(a + j * 6)), 0, -np.sin(np.radians(a + j * 6))) for j in range(5)], n=14)
    def robepaint(v):
        robeskin(v); mixc(v, MID, S((1.0 - v.y) / .3) * .7); mixc(v, BLK, S((.62 - v.y) / .28) * .92); n = np.sin(v.x * 31 + 3 * np.sin(v.y * 17)) * np.sin(v.z * 29 + 2 * np.sin(v.y * 23)); w = S((.4 - v.y) / .14) * np.clip(.62 + n * .6, 0, 1); twin(v, w, .85); v.em[:] = w * 1.0
    ro.paint = robepaint
    vo = m.part('void', h=.036, mat='void', col='#07050d', k=.06, bone='legRobe1', paint=robeskin); vo.cone((0, .87, 0), .2, .095, .25, k=.06, ez=.95); vo.cone((0, .52, 0), .17, .205, .16, k=.08); vo.ellipsoid((0, .38, 0), (.17, .1, .17))
    et = m.part('robeEdge', h=.0158, mat='steel', col=SIL, bone='legRobe1', paint=lambda v: (robeskin(v), dull(v)))
    for q, sg in ((folds[0], -1), (folds[-1], 1)):
        P = spline(np.array(q)[:4], 12); P = snap(ro, P + np.array([.075 * sg, 0, .05]) * np.linspace(.7, 1, 13)[:, None]); et.tube([(*u, .0125) for u in P], n=26)
    wi = m.part('wisps', h=.0222, mat='void', col='#0d0a18', k=.025)
    for i, P in enumerate(WP):
        wi.tube([(*q, r) for q, r in zip(P, (.052, .046, .036, .028, .022, .0175, .009))], n=26, bone=f'legWisp{i + 1}'); a = WISP[i][0]; Q = [P[1], P[1] * .4 + P[2] * .6 + pol(a + 90, .035, .01), P[2] * .55 + P[3] * .45 + pol(a + 90, .085, .05), P[3] * .7 + P[4] * .3 + pol(a + 95, .12, .085)]
        wi.tube([(*q, r) for q, r in zip(Q, (.03, .026, .021, .009))], n=12, bone=f'legWisp{i + 1}')
    def wisppaint(v):
        C = [spline(P, 30) for P in WP]; D = np.stack([np.linalg.norm(v.pos[:, None] - c[None], axis=2).min(1) for c in C]); J = np.stack([np.linalg.norm(v.pos[:, None] - c[None], axis=2).argmin(1) / 30 for c in C]); own = D.argmin(0); al = J[own, np.arange(len(own))]; root = 1 - S((al - .1) / .16); ws = {'legRobe3': root + .001}
        for i in range(6): g = S((al - .5) / .24 + .5); me = (own == i) * (1 - root); ws[f'legWisp{i + 1}'] = me * (1 - g); ws[f'legWisp{i + 1}b'] = me * g
        put(v, m, list(ws.items())); w = S((al - .52) / .46); twin(v, w, .9); v.em[:] = w * 1.2
    wi.paint = wisppaint

    # ---- sleeves: wide mouths with nobody inside
    EL, WR = np.array([.345, 1.35, -.01]), np.array([.3, 1.235, .28]); ax = nz(WR - EL); MO = EL + (WR - EL) * .86; SD = [(0, 1, .35)] * 4; at = lambda t: tuple(EL + (WR - EL) * t)
    bell = [(*at(0), .074), (*at(.33), .082), (*at(.62), .096), (*at(.95), .114)]; bore = [(*at(.3), .03), (*at(.6), .066), (*at(.86), .092), (*at(1.15), .125)]
    outer, bo, pl = scratch(m), scratch(m), scratch(m); outer.tube(bell, flat=1.34, side=SD, n=14); bo.tube(bore, flat=1.34, side=SD, n=14); pl.plane(ax, MO)
    def sleevepaint(v):
        q = np.column_stack([np.abs(v.x), v.y, v.z]); ins = sdf(bo, q) < .007; v.col[ins] = lin('#040308'); L = v.x >= 0; mixc(v, MID, np.where(ins, 0, S((1.2 - v.y) / .25) * .8)); w = S((.93 - v.y) / .13); twin(v, w, .8); v.em[:] = w * .8
        dr = S((1.14 - v.y) / .1); lw = S((1.0 - v.y) / .12); up = S((1.45 - v.y) / .16 + S((v.z - .02) / .1)); ws = []
        for sd, k in (('.L', L), ('.R', ~L)): ws += [('armU' + sd, (1 - up) * k), ('armL' + sd, up * (1 - dr) * k), ('sleeveA' + sd, dr * (1 - lw) * k), ('sleeveB' + sd, lw * k)]
        put(v, m, ws)
    sl = m.part('sleeves', h=.0285, mat='cloth', col=IND, k=.05, mirror=True, bone='armL*', paint=sleevepaint); sl.tube([(.18, 1.605, -.015, .058), (.26, 1.5, -.012, .068), (*EL, .077)], n=8, bone='armU*')
    with sl.group(op='sadd', k=.05): sl.tube(bell, flat=1.34, side=SD, n=14); sl.plane(ax, MO, op='clip'); sl.tube(bore, flat=1.34, side=SD, n=14, op='sub')
    sl.tube([(.32, 1.18, .1, .04), (.315, 1.08, .165, .036), (.32, .95, .195, .027), (.325, .8, .19, .007)], flat=2.1, side=[(-.15, -.2, 1)] * 4, n=14)
    e1 = nz(np.cross(ax, SD[0])); e2 = np.cross(e1, ax); cu = seam(outer, pl, np.array([MO + e1 * .11 * np.cos(t) + e2 * .15 * np.sin(t) for t in np.linspace(0, 2 * np.pi, 33)[:-1]])); sT = m.part('sleeveTrim', h=.0148, mat='steel', col=SIL, bone='armL*', mirror=True, rigid=True, paint=dull); sT.tube([(*q, .0125) for q in [*cu, cu[0]]], n=60)

    # ---- hands: one is his. the other one is also his, on paper
    def handpaint(v):
        weigh(v); a = ((np.column_stack([np.abs(v.x), v.y, v.z]) - HW) @ f_) / HS; L = v.x >= 0
        mixc(v, '#8f7fc0', S((.03 - a) / .06) * .6); mixc(v, '#2a2146', S((.0 - a) / .03)); mixc(v, '#0c0914', np.where(L, S((a - .1) / .05), S((a - .185) / .03) * .75)); mixc(v, '#d9d8f6', np.clip(v.cur * 1.2, 0, .35))
        n = np.abs(np.sin(v.y * 70 + 5 * np.sin(v.z * 32)) + .8 * np.sin(v.z * 60 + v.x * 48)); w = np.clip(1 - n / .22, 0, 1) * L * S((a - .02) / .05) * (1 - S((a - .15) / .05)); mixc(v, VIO, w * .8); v.em[:] = w * 1.0
    hd = m.part('hands', h=.0111, mat='skin', col=PALE, mirror=True, bone='hand*', k=.012, paint=handpaint)
    fg = lambda a0, c, L, r, bend=1.0: [(a0 - .03, -.002, c * .8, r * 1.05), (a0, 0, c, r * 1.12), (a0 + L * .45, .012 * bend, c * 1.08, r * .95), (a0 + L * .78, .034 * bend, c * 1.1, r * .82), (a0 + L, .062 * bend, c * 1.08, r * .45)]
    specs = [(fg(.088, .029, .118, .0108), (('fiA1', .36), ('fiA2', .62))), (fg(.092, .0095, .134, .0112), (('fiB1', .36), ('fiB2', .62))), (fg(.088, -.0105, .124, .0106), (('fiC1', .36), ('fiC2', .62))), (fg(.08, -.0285, .1, .0098), (('fiC1', .36), ('fiC2', .62))),
             ([(.012, .004, .022, .013), (.04, .012, .043, .0125), (.078, .026, .058, .0108), (.108, .036, .056, .0088), (.13, .046, .05, .005)], (('fiT', .3),))]
    LOC, RH, weigh = fingers(m, hd, HW, HF, HN, specs, scale=HS); sc = lambda r: tuple(q * HS for q in r); hd.ellipsoid(LOC(.05, 0, .001), sc((.054, .0165, .037)), R=RH); hd.ellipsoid(LOC(.035, .009, .021), sc((.032, .014, .015)), R=RH); hd.capsule(LOC(-.05, -.002, 0), LOC(.02, 0, 0), .024 * HS, .021 * HS)
    rg = m.part('rings', h=.0075, mat='steel', col=SIL, bone='fiB1.R', rigid=True, paint=dull); w2 = np.array(LOC(.118, .004, .0098)) * [-1, 1, 1]; fr = f_ * [-1, 1, 1]; x2 = nz(np.cross(fr, [0, 1, 0])); rg._add('torus', [.0165, .0065, 1, 1], w2, R=np.column_stack([x2, fr, np.cross(x2, fr)]))

    # ---- ribbons down the back
    ri = m.part('ribbons', h=.0225, mat='cloth', col=NIGHT, mirror=True)
    RB = [(.1, 1.6, -.22), (.13, 1.5, -.25), (.147, 1.34, -.27), (.155, 1.18, -.29), (.163, 1.02, -.312), (.17, .86, -.33), (.178, .72, -.342), (.186, .56, -.35)]
    ri.tube([(*q, r) for q, r in zip(RB, (.0165,) * 7 + (.005,))], flat=3.0, side=[(1, 0, .12)] * 8, n=34, bone='ribA*')
    def ribpaint(v):
        g = chain(-v.y, [-9, -1.52, -1.2, -.88], .08); L = v.x >= 0; ws = [('chest', g[0])]
        for sd, k in (('.L', L), ('.R', ~L)): ws += [('ribA' + sd, g[1] * k), ('ribB' + sd, g[2] * k), ('ribC' + sd, g[3] * k)]
        put(v, m, ws); w = S((.78 - v.y) / .16); twin(v, w, .75); v.em[:] = w * .8
    ri.paint = ribpaint

    # ---- constellations: thin thread, bright knots
    def sky(name, target, weigh_, stars, links, r=.0068, cc=CYAN, up=.0):
        t_ = m.part(name + 'Thread', h=.0098, mat='cloth', col=cc, em=.55, bone='chest', noAO=True, paint=weigh_); k_ = m.part(name + 'Stars', h=.0098, mat='glow', col=cc, bone='chest', noAO=True, paint=weigh_)
        def at(q): # rows: angle deg, height, elevation
            th, y, e = np.radians(q[:, 0]), q[:, 1], np.radians(q[:, 2]); d = np.stack([np.cos(e) * np.sin(th), np.sin(e), np.cos(e) * np.cos(th)], -1); o = np.stack([np.zeros_like(y), y, np.zeros_like(y)], -1) + d * .9; P = shoot(target, o, -d); return P + grad(target, P) * up
        P = at(np.array(stars)[:, :3])
        for a, b_ in links: Q = at(np.linspace(stars[a][:3], stars[b_][:3], 7)); t_.tube([(*v_, r) for v_ in Q], n=12)
        for (_, _, _, s_), q in zip(stars, P): k_.sphere(q, .0135 * s_)
    sky('front', vo, robeskin, [(6, .98, 0, .9), (-12, .87, 0, .8), (4, .78, 0, 1.3), (17, .7, 0, .8), (-6, .66, 0, .9), (-17, .55, 0, 1.0), (7, .53, 0, .8)], [(0, 1), (1, 2), (2, 3), (2, 4), (4, 5), (4, 6)], up=.012)
    sky('sideL', m2, mantleskin, [(46, 1.5, 33, 1), (74, 1.5, 38, .8), (98, 1.5, 28, 1.1), (134, 1.5, 38, .8)], [(0, 1), (1, 2), (2, 3)], cc=VIO)
    sky('sideR', m2, mantleskin, [(-42, 1.5, 38, .9), (-68, 1.5, 28, 1.1), (-100, 1.5, 39, .8), (-136, 1.5, 32, .9)], [(0, 1), (1, 2), (2, 3)])

    # ---- broken halo: an astrolabe ring that lost an argument
    H0 = np.array([0, 2.0, -.34]); at_ = lambda a, r, z=0: H0 + [r * np.sin(np.radians(a)), r * np.cos(np.radians(a)), z]      # a: degrees from the top, clockwise seen from behind
    ha = m.part('halo', h=.0215, mat='gold', col=IRON, bone='halo', rigid=True, paint=lambda v: v.cur.__imul__(.4))
    with ha.group():
        ha.revolve([(.322, -.0155), (.39, -.0155), (.39, .0155), (.322, .0155)], at=H0, rot=(90, 0, 0)); ha.torus(H0, .32, .019, rot=(90, 0, 0)); ha.wedge(H0, 130, 31, op='sub', rot=(90, 0, 0))
        for a in (82, 116, 150, 205, 228, 262, 296, 330): ha.cyl(at_(a, .396), .024, .05, op='sub', rot=(90, 0, 0))
        ha.sphere(at_(20, .33), .03, op='sub'); ha.sphere(at_(80, .385), .028, op='sub')
    for a, L in ((99, .09), (133, .06), (180, .15), (216, .07), (245, .1), (279, .06), (313, .1), (0, .12)): ha.tube([(*at_(a, .375), .02), (*at_(a, .39 + L * .5), .0155), (*at_(a, .4 + L), .005)], n=6)
    for a, r, tw, z in ((32, .37, 20, .012), (50, .405, -35, .015), (66, .36, 50, .012)): ha.box(at_(a, r, .01), (.034, .024, z), rnd=.004, rot=(0, tw * .3, -a + tw))
    hg = m.part('haloMarks', h=.0115, mat='glow', bone='halo', rigid=True, noAO=True)
    for i, a in enumerate(range(90, 371, 20)): L = .014 if i % 3 else .024; hg.capsule(at_(a, .357 - L, .0135), at_(a, .357 + L, .0135), .0088, col=CYAN if 180 < a else VIO)
    # ---- orb of un-space, its rings, and what it has already eaten
    O = np.array([0, 1.3, .5]); ob = m.part('orb', h=.024, mat='void', col='#05030b', bone='orb', rigid=True); ob.sphere(O, .11)
    oc = m.part('orbRing', h=.0124, mat='glow', bone='orbR', rigid=True, noAO=True); oc.torus(O, .158, .0094, col='#2f9fb0', rot=(16, 0, 10)); oc.torus(O, .13, .0094, col='#6f3fd0', rot=(74, 0, -24))
    os_ = m.part('orbShards', h=.0115, mat='crystal', col='#6a48c8', bone='orbR', rigid=True, noAO=True, em=.4)
    for i in range(6): a = i * 60 + 12; q = O + (rotm((16, 0, 10)) @ pol(a, .205 + .02 * np.sin(i * 3), .012 * np.cos(i * 2.2))); os_.box(q, (.013, .017 + .005 * (i % 3), .0105), rot=(i * 40, i * 70, 20), rnd=.002)

    # ---- three tablets: a question, an answer, and the answer the other one gave
    RUNE = [[[(-.034, .065), (.034, .08), (.0, .0), (.04, -.06)], [(0, 0), (-.045, -.035)]], [[(.0, .08), (-.046, .022), (.0, -.03), (.046, .022), (0, .08)], [(0, -.03), (0, -.085)]], [[(.03, .075), (-.034, .055), (-.038, -.02), (.024, -.038), (.034, .015), (-.004, .012)], [(-.034, -.078), (.034, -.08)]]]
    ta = m.part('tablets', h=.0255, mat='stone', col=STONE, rigid=True, disp=('chisel', .006, 9)); ru = m.part('runes', h=.0115, mat='glow', rigid=True, noAO=True)
    for i, (a, r, y) in enumerate(TAB):
        ra = np.radians(a); fwd = np.array([np.sin(ra), 0, np.cos(ra)]); tan = np.array([np.cos(ra), 0, -np.sin(ra)]); R = np.column_stack([tan, [0, 1, 0], fwd]); C = pol(a, r, y); bn = f'tab{i + 1}'
        with ta.group(): ta.extrude([(-.08, .11), (-.03, .15), (.06, .138), (.092, .1), (.088, -.078), (.05, -.14), (-.065, -.128), (-.092, -.055)], .026, at=C, R=R, bone=bn, rnd=.004); ta.sphere(C + R @ np.array([.098 * (1 if i % 2 else -1), .12 - .22 * (i == 1), .01]), .048, op='sub')
        for path in RUNE[i]: ru.tube([(*(C + R @ np.array([px, py, .031])), .0092) for px, py in path], n=max(8, 6 * len(path)), bone=bn, col=[VIO, CYAN, CYAN][i])
    return m
