"""Grave Priest - buried with full honours, came back to finish the sermon. The coffin on his back is for somebody small. The keyhole is the mark of his order.
Sculpted finely, then thinned to the triangles that carry the form (workshop: goblin.py)."""
from goblin import *
from extra import rim
from human import earcut

LAV, SHADE, DEEP, BONE, LACE, GOLD, WOOD, GREEN, TEAM, IRON = '#aaa1c4', '#5b4f7c', '#2f2544', '#cdbf97', '#dccfa6', '#c99c46', '#3a2620', '#58f59a', '#a8a8a8', '#4d4957'
RZ = np.array([[1., 0, 0], [0, 0, -1], [0, 1, 0]])                                   # turned pieces that look forward

def decal(m, name, P, at, R, bone, col, mat='cloth', thick=0., **o):
    """a flat shape cut from an outline (anticlockwise, seen from the side it looks to); thick = it stands out, with a side of its own"""
    P = np.asarray(P, float); n = len(P); V = [np.column_stack([P, np.full(n, thick)])]; T = [tuple(t) for t in earcut(P)]
    if thick: V += [np.column_stack([P, np.full(n, thick)]), np.column_stack([P * 1.06, np.zeros(n)])]; T += [q for i in range(n) for a, b, c, d in ((n + i, n + (i + 1) % n, 2 * n + i, 2 * n + (i + 1) % n),) for q in ((a, c, d), (a, d, b))]
    return m.mesh(name, np.vstack(V) @ np.asarray(R).T + np.asarray(at, float), np.array(T), col, mat, bone, cull=None, **o)
def keyhole(r, k=9, L=2.3): return [(r * np.cos(t), r * np.sin(t)) for t in np.radians(np.linspace(-62, 242, k))] + [(-r * .82, -r * L), (r * .82, -r * L)]
def lining(q): q.T = q.T[:, [0, 2, 1]]; return q

def make():
    B = {
        'root': (None, (0, 0, 0)), 'hips': ('root', (0, .8, 0)), 'spine': ('hips', (0, .96, -.01)), 'chest': ('spine', (0, 1.14, 0)), 'neck': ('chest', (0, 1.33, .06)), 'head': ('neck', (0, 1.4, .12)), 'jaw': ('head', (0, 1.42, .18)),
        'mitre': ('head', (0, 1.6, .13)), 'lap*': ('head', (.09, 1.56, -.03)),
        'clav*': ('chest', (.06, 1.28, .02)), 'armU*': ('clav*', (.22, 1.27, .01)), 'armL*': ('armU*', (.38, 1.03, .02)), 'hand*': ('armL*', (.53, .8, .12)), 'staff': ('hand.R', (-.57, .74, .17)), 'lamp': ('staff', (-.57, 1.98, .61)), 'flame': ('lamp', (-.57, 1.62, .61)),
        'legU*': ('hips', (.11, .78, 0)), 'legL*': ('legU*', (.15, .43, .05)), 'foot*': ('legL*', (.16, .1, -.02)), 'robeB': ('hips', (0, .7, -.12)), 'robeB2': ('robeB', (0, .36, -.22)),
        'coffin': ('chest', (0, 1.12, -.2)), 'stole*': ('chest', (.13, 1.2, .2)), 'stoleB*': ('stole*', (.15, .9, .29)), 'stoleC*': ('stoleB*', (.17, .66, .34)),
    }
    m = Model('priest', B, 1.95, bounds=((-1.0, -.1, -.8), (1.0, 2.35, 1.0)), info={'tip': {'staff': [-.57, 1.7, .6]}, 'cast': [-.57, 1.68, .6, 'lamp']}); rnd = np.random.default_rng(7); bi = m.bi

    # ---------------------------------------------------------------- cloth and bone
    def shroud(lo, hi, f=11.):
        def p(v): v.col[:] *= (.80 + .34 * nz(v, f))[:, None]; mix(v, lo, np.clip(-v.cur * 1.7, 0, .7) + np.clip(-v.nrm[:, 1] * .7, 0, .6)); mix(v, hi, np.clip(v.cur * 1.2 - .08, 0, .5))
        return p
    lav, team = shroud(SHADE, '#cdc6e0'), shroud('#4a4a4a', '#ececec', 9.)
    def relic(v): v.col[:] *= (.76 + .40 * nz(v, 16))[:, None]; mix(v, '#54402a', np.clip(.72 - v.ao, 0, .7) * 1.3 + np.clip(-v.cur * 1.3, 0, .55)); mix(v, '#8f7a4e', np.clip(nz(v, 27, 4) * 2.2 - 1.4, 0, .5)); mix(v, '#e8ddb8', np.clip(v.cur * 1.2 - .12, 0, .4))
    def patina(v): v.col[:] *= (.74 + .46 * nz(v, 21))[:, None]; mix(v, '#4a3420', np.clip(.5 - v.ao, 0, .5) * .9)

    # ---------------------------------------------------------------- the face: a long skull that has not blinked since the funeral. Brows of judgement, hollow cheeks, a chin like an exclamation mark
    S = clay(m, 'skull', .0095, 1500, wc=.6, mat='bone', col=BONE, k=.026, bone='head')
    S.ellipsoid((0, 1.520, .105), (.140, .112, .148)); S.ellipsoid((0, 1.502, .190), (.120, .080, .090)); S.ellipsoid((0, 1.418, .205), (.086, .068, .078)); S.capsule((.010, 1.505, .296), (.114, 1.538, .238), .0195, .0205, mirror=True, k=.014)
    S.ellipsoid((.088, 1.431, .234), (.039, .022, .042), rot=(0, 38, -16), mirror=True, k=.014); S.capsule((.108, 1.437, .204), (.139, 1.458, .115), .0135, .0115, mirror=True, k=.012); S.ellipsoid((0, 1.376, .240), (.062, .030, .056), k=.020); S.capsule((0, 1.494, .294), (0, 1.456, .318), .0145, .0090, k=.012)
    S.ellipsoid((.0580, 1.474, .292), (.0425, .0330, .060), rot=(0, 14, 15), op='sub', mirror=True, k=.007); S.ellipsoid((.0118, 1.413, .314), (.0108, .026, .034), rot=(0, 0, 15), op='sub', mirror=True, k=.004); S.ellipsoid((.154, 1.500, .180), (.022, .048, .055), op='sub', mirror=True, k=.02); S.ellipsoid((.112, 1.396, .214), (.030, .020, .050), op='sub', mirror=True, k=.012)
    def skull(v):
        relic(v); ax = np.column_stack([np.abs(v.x), v.y, v.z]); g = lambda c, r: np.exp(-(((ax - np.array(c)) / np.array(r)) ** 2).sum(1)); mix(v, '#0c0710', np.clip(1.3 * g((.058, 1.474, .258), (.036, .031, .042)), 0, 1)); mix(v, '#0e0a10', np.clip(1.35 * g((.0115, 1.413, .292), (.012, .024, .03)), 0, 1)); mix(v, '#3a2716', .75 * g((.110, 1.398, .200), (.03, .022, .05))); mix(v, '#efe6c6', .55 * g((.066, 1.532, .278), (.06, .016, .05)))
        c = np.interp(v.y, [1.36, 1.40, 1.43, 1.455, 1.47], [-.052, -.062, -.050, -.066, -.056]); mix(v, '#1a1010', np.clip(1.4 - np.abs(v.x - c) / .0042, 0, 1) * (v.z > .20) * (v.y < 1.452))
    S.paint = skull
    J = clay(m, 'jawbone', .0095, 420, mat='bone', col=BONE, k=.018, bone='jaw', paint=relic); J.tube([(.118, 1.430, .132, .0120), (.117, 1.372, .146, .0190), (.101, 1.320, .188, .0215), (.066, 1.297, .243, .0205), (.030, 1.287, .276, .0230), (0, 1.285, .283, .0245)], mirror=True, n=18); J.capsule((0, 1.280, .284), (0, 1.196, .322), .0270, .0105, k=.016)
    gu = clay(m, 'gullet', .02, 60, mat='void', col='#08050a', bone='head'); gu.ellipsoid((0, 1.352, .172), (.090, .078, .082))
    enamel = lambda v: (v.col.__imul__((.82 + .3 * nz(v, 70))[:, None]), v.ao.__setitem__(slice(None), np.maximum(v.ao, .6))); arc_ = lambda a, r: np.array([.066 * np.sin(a) * r, 0, .222 + .074 * np.cos(a) * r])
    for i, a in enumerate(np.radians((-74, -53, -34, -18, -6, 6.5, 19, 35, 54, 75))):
        if i == 3: continue
        o, n_ = arc_(a, 1.), unit([np.sin(a), .10, np.cos(a)]); L = (.020, .024, .030, 0, .027, .028, .025, .031, .024, .019)[i]; y = 1.366 + .010 * (a / 1.3) ** 2; r = (.0072, .0080, .0080, 0, .0088, .0090, .0070, .0080, .0078, .0070)[i]; spike(m, 'tooth', [(o[0], y, o[2], r), (*(o + [0, y - L * .62, 0] + n_ * .002), r * .98), (*(o * [.98, 1, 1] + [0, y - L, 0]), r * (.35 if i in (2, 7) else .62))], 'head', GOLD if i == 8 else '#d6caa2', 'gold' if i == 8 else 'bone', k=4, up=n_, flat=1.35, paint=enamel)
    for i, a in enumerate(np.radians((-66, -45, -26, -8, 9, 28, 47, 67))):
        if i == 5: continue
        o, n_ = arc_(a, .97), unit([np.sin(a), 0, np.cos(a)]); y = 1.300 + .010 * (a / 1.3) ** 2; L = (.030, .034, .036, .034, .037, 0, .034, .030)[i]; spike(m, 'tooth', [(o[0], y, o[2], .0068), (o[0], y + L * .6, o[2], .0076), (o[0], y + L, o[2] - .002, .0050)], 'jaw', '#c6b88e', 'bone', k=4, up=n_, flat=1.35, paint=enamel)
    e = clay(m, 'eyes', .0062, 150, keep=True, mat='glow', col=GREEN, bone='head', mirror=True, noAO=True); e.ellipsoid((.0570, 1.4715, .268), (.0245, .0130, .0125), rot=(0, 14, 17)); e.sphere((.0545, 1.4710, .2765), .0085, col='#eafff0', k=0)
    # coif: a dark cap with a rolled hem round the face
    co = clay(m, 'coif', .0170, 420, mat='cloth', col='#33284a', k=.03, paint=shroud('#140e1e', '#54467a'))
    with co.group(): co.ellipsoid((0, 1.470, .090), (.178, .205, .180), shell=.026, bone='head'); co.plane((0, -.30, 1), (0, 1.455, .185), op='clip', k=0)
    co.capsule((0, 1.330, .055), (0, 1.230, .020), .118, .165, bone='neck'); co.ellipsoid((0, 1.43, .31), (.100, .21, .20), op='sub', k=.02, bone='head')
    cr = rim((0, 1.470, .090), (.178, .205, .180), (0, -.30, 1), (0, 1.455, .185), N=25); cord(m, 'coifrim', cr, .0125, 'head', '#6a5a8e', 'cloth', k=4, up=cr - [0, 1.47, .09], paint=shroud('#2a2040', '#9486b8'))

    # ---------------------------------------------------------------- mitre: two leaves, bent like they were slept on; the lining is in the owner's colour, so it is seen from above
    MZ = .130; WS = spline(np.array([(0, .200), (.15, .221), (.35, .231), (.55, .207), (.75, .143), (.90, .070), (1, 0)]), 80); th = np.radians(np.linspace(-90, 90, 11))
    def leaf(sg, t, s, off=0.):
        H, ln = (.565, .165) if sg > 0 else (.515, .095); w = np.interp(t, WS[:, 0], WS[:, 1]); zf = (.187 if sg > 0 else .180) * (1 - .55 * t); ze = zf * np.clip((t - .34) / .66, 0, 1) ** .62; c = np.sqrt(max(0, 1 - s * s)); dent = .007 * np.sin(9 * t + 2.6 * s + sg) * np.sin(np.pi * min(1, t * 1.05))
        return (s * max(w - off, 0) + ln * t ** 2.1 + .012 * np.sin(5 * t), 1.612 + H * t, MZ + sg * (ze + (zf - ze) * c - off + dent * c))
    for sg in (1, -1):
        far = (0, 1.9, MZ + 3 * sg); G = [[leaf(sg, t, s) for s in np.sin(th)] for t in (0, .12, .25, .36, .48, .60, .72, .83, .92, 1)]; sheet(m, 'mitre', G, 'mitre', '#b9b0d8', 'cloth', paint=shroud(SHADE, '#dad4ec', 13), inner=(0, 1.8, MZ))
        sheet(m, 'lining', [[leaf(sg, t, s, .011) for s in np.sin(th[::2])] for t in (.18, .36, .54, .72, .87, .97)], 'mitre', TEAM, paint=team, inner=far)
        ed = [leaf(sg, t, -1) for t in (.36, .46, .58, .70, .81, .91)] + [leaf(sg, 1.0, 0)] + [leaf(sg, t, 1) for t in (.91, .81, .70, .58, .46, .36)]; cord(m, 'mitretrim', ed, .0100, 'mitre', GOLD, 'gold', k=4, paint=patina)
        sheet(m, 'orphrey', [[leaf(sg, t, s, -.0045) for s in (-.185 * (1 + t * .5), 0, .185 * (1 + t * .5))] for t in (.02, .18, .34, .50, .66, .80, .90)], 'mitre', '#dba544', 'cloth', paint=shroud('#7a4f22', '#f0cc7a', 30), inner=(0, 1.8, MZ))
    sheet(m, 'well', [[leaf(1, .19, s, .010) for s in np.sin(th[::2])], [leaf(-1, .19, s, .010) for s in np.sin(th[::2])]], 'mitre', '#4a4a4a', 'team', inner=(0, 0, MZ))
    q = np.array(leaf(1, .42, 0)); decal(m, 'mark', keyhole(.030), q + [0, .004, .0085], rotm((-12, 0, -4)), 'mitre', '#33234f'); q = np.array(leaf(1, .70, 0)); decal(m, 'mark', [(0, -.030), (.017, 0), (0, .030), (-.017, 0)], q + [0, 0, .0085], rotm((-13, 0, -10)), 'mitre', '#33234f')
    an = np.radians(np.arange(22) * 360 / 22); band = [[(r_ * np.sin(a), y, MZ + r_ * .925 * np.cos(a)) for a in an] for y, r_ in ((1.548, .200), (1.555, .2155), (1.572, .2085), (1.632, .2095), (1.648, .2175), (1.656, .200))]; sheet(m, 'band', band, 'mitre', GOLD, 'gold', paint=patina, loop=True, inner=(0, 1.6, MZ))
    for a in (-128, -84, -44, 44, 84, 128): u = np.radians(a); d_ = np.array([np.sin(u), 0, np.cos(u)]); turned(m, 'stud', [(.0150, 0), (.0115, .0085), (0, .0115)], (.206 * np.sin(u), 1.602, MZ + .206 * .925 * np.cos(u)), 'mitre', '#8b6bd0' if abs(a) == 84 else GOLD, 'crystal' if abs(a) == 84 else 'gold', np.column_stack([np.cross(d_, [0, 1., 0]), d_, [0, 1., 0]]), 6, soft=(1,))
    turned(m, 'bezel', [(.057, -.006), (.054, .012), (.038, .014)], (0, 1.602, MZ + .197), 'mitre', GOLD, 'gold', RZ, 10, paint=patina); turned(m, 'gem', [(.040, .008), (.026, .024), (0, .029)], (0, 1.602, MZ + .197), 'mitre', GREEN, 'glow', RZ, 8)
    for sd, s in (('L', 1), ('R', -1)):                                          # lappets
        sheet(m, 'lappet', [[(s * (.092 + .020 * t + j * (.038 + .020 * t)), 1.575 - .345 * t, -.045 - .100 * t - .045 * t * t + .006 * np.sin(j * 2 + t * 7) + .010 * (1 - abs(j))) for j in (-1, 0, 1)] for t in np.linspace(0, 1, 5)], 'lap.' + sd, TEAM, paint=team, thick=.005)
        sheet(m, 'fringe', [[(s * (.112 + j * (.058 + .004 * k)), 1.230 - .040 * k - .010 * (j == 0) * k, -.190 - .006 * k) for j in (-1, -.5, 0, .5, 1)] for k in (0, 1)], 'lap.' + sd, GOLD, 'gold', thick=.005, paint=patina)

    # ---------------------------------------------------------------- under-robe: heavy lobes that follow the knees, with folds that run to the hem
    r = clay(m, 'robe', .0290, 1050, mat='cloth', col=DEEP, k=.10, paint=lambda v: (shroud('#150f20', '#5a4a80', 6.)(v), mix(v, '#3b3029', np.clip((.17 - v.y) * 5.5, 0, .72) * (.5 + .6 * nz(v, 19)))))
    r.capsule((.080, .760, .000), (.130, .440, .030), .155, .190, bone='legU*', mirror=True); r.capsule((.132, .410, .034), (.188, .050, .080), .192, .278, bone='legL*', mirror=True); r.capsule((0, .740, -.04), (0, .430, -.115), .165, .205, bone='robeB'); r.capsule((0, .390, -.130), (0, .040, -.250), .210, .295, bone='robeB2')
    fo = []
    for a in (13, 38, 63, 90, 116, 143, 180):
        d_ = np.array([np.sin(np.radians(a)), 0, np.cos(np.radians(a))]); fo.append((a, hug(r, [np.array([0, y, -.07]) + d_ * 1.0 for y in (.46, .36, .25, .13, .02)], -d_, .001)))
    for a, P in fo:
        o = dict(mirror=a < 180, k=.040); up_, lo_ = ('legL*', 'legL*') if a < 105 else ('robeB2', 'robeB2'); r.tube(np.column_stack([P[:3], [.003, .018, .030]]), n=6, bone=up_, **o); r.tube(np.column_stack([P[2:], [.030, .040, .052]]), n=6, bone=lo_, **o)
    r.plane((0, -1, 0), (0, .012, 0), op='clip', k=0)

    # ---------------------------------------------------------------- surplice with a hem of bone lace: one cloth, folds sharp on the crest
    K = 34; an = 2 * np.pi * np.arange(K) / K; dg = np.degrees(np.where(an > np.pi, an - 2 * np.pi, an)); lobe = np.where(np.arange(K) % 2, 1., -1.) * (.75 + .5 * rnd.random(K))
    Y, RX, AM = (1.005, .915, .815, .710, .610, .535), (.232, .258, .292, .328, .361, .384), (0, .004, .009, .014, .018, .021); row = lambda y, rx, am, dy=0: np.array([((rx + am * l) * np.sin(a), y + dy * (l > 0), (rx * (.86 if np.cos(a) > 0 else .95) + am * l) * np.cos(a) - .008) for a, l in zip(an, lobe)])
    lead = np.where(np.abs(dg) < 105, np.where(dg >= 0, bi['legU.L'], bi['legU.R']), bi['robeB']).astype(float); how = np.where(np.abs(dg) < 105, np.interp(np.abs(dg), [0, 14, 60, 105], [.60, .88, .95, 0]), np.interp(np.abs(dg), [105, 140, 180], [0, .75, .95])); W_ = np.outer([0, .25, .55, .85, 1, 1], how)
    sheet(m, 'surplice', [row(*q) for q in zip(Y, RX, AM)], ('hips', np.broadcast_to(lead, W_.shape), W_), LAV, 'cloth', paint=lambda v: (lav(v), mix(v, SHADE, np.clip((.80 - v.y) * 1.2, 0, .45))), loop=True, inner=(0, .8, 0))
    W3 = np.outer([1, 1, 1], how); sheet(m, 'lace', [row(.541, .387, .021), row(.492, .398, .023), row(.440, .406, .024, .030)], ('hips', np.broadcast_to(lead, W3.shape), W3), LACE, 'cloth', paint=lambda v: (v.col.__imul__((.78 + .36 * nz(v, 40))[:, None]), mix(v, '#6a5a44', .8 * (np.abs(v.y - .492) < .004))), loop=True, inner=(0, .5, 0))
    t = clay(m, 'torso', .0200, 520, mat='cloth', col=LAV, k=.05, paint=lav); t.capsule((0, 1.240, 0), (0, 1.000, 0), .185, .222, fz=.93, bone='chest', k=.08); t.capsule((.200, 1.262, .01), (.355, 1.070, .019), .105, .084, bone='armU*', mirror=True)
    for u_ in (.45, .68, .90): c = np.array([.200, 1.262, .01]) * (1 - u_) + np.array([.375, 1.045, .02]) * u_; t._add('torus', [.093 - .012 * u_, .014, 1, 1], c, R=rotm((8 * (1 if u_ > .6 else -1), 0, 39)), bone='armU*', mirror=True, k=.018)
    # cincture: a grave rope, and on it the only key to the box on his back
    rg = row(.992, .245, 0)[::2]; cord(m, 'cincture', np.vstack([rg, rg[:1]]), .0170, 'hips', '#bfae82', 'leather', k=5, up=np.vstack([rg, rg[:1]]) * [1, 0, 1], paint=lambda v: v.col.__imul__((.60 + .5 * (np.sin(np.arctan2(v.x, v.z) * 26 + v.y * 170) > 0))[:, None]))
    for x, y1 in ((-.020, .745), (.024, .790)): cord(m, 'ropeend', [(x * .3, .985, .252), (x, .900, .284), (x * 1.3, y1 + .03, .334)], .0115, 'hips', '#bfae82', 'leather', k=5); spike(m, 'tassel', [(x * 1.3, y1 + .035, .333, .013), (x * 1.3, y1 + .015, .337, .020), (x * 1.35, y1 - .055, .352, .017)], 'hips', '#a08c5c', 'hair', k=5)
    KC = np.array([.002, .880, .318]); Rk = rotm((-14, 0, 9)); kk = dict(mat='gold', paint=patina); turned(m, 'keyring', [(.030 + .0082 * np.cos(a), .0082 * np.sin(a)) for a in np.linspace(0, 2 * np.pi, 5)], KC, 'hips', GOLD, R=Rk @ RZ, segs=10, soft=range(5), **kk); w = lambda *q: KC + Rk @ np.array(q); cord(m, 'keyshaft', [w(0, -.030, 0), w(0, -.095, 0), w(0, -.150, 0)], .0085, 'hips', GOLD, 'gold', k=5, paint=patina)
    for y, L in ((-.118, .036), (-.141, .028)): brick(m, 'keybit', w(L / 2 + .004, y, 0), (L / 2, .0075, .006), 'hips', GOLD, 'gold', Rk)

    # ---------------------------------------------------------------- mantle and stole: broad enough to carry the owner's colour from any height
    K = 26; an = 2 * np.pi * np.arange(K) / K; sn = np.abs(np.sin(an)); cl = lambda y, rx, rf, rb, zc, f: np.array([((rx + f * np.cos(8 * a + 1)) * np.sin(a), y - .030 * (np.cos(a) > .2) * np.cos(a) * (f > 0), zc + (np.where(np.cos(a) > 0, rf, rb) + f * np.cos(8 * a + 1)) * np.cos(a)) for a in an])
    Gm = [cl(*q) for q in ((1.392, .118, .125, .105, .055, 0), (1.394, .175, .165, .160, .030, 0), (1.360, .262, .212, .205, .012, .003), (1.298, .330, .243, .232, .002, .007), (1.222, .366, .262, .248, 0, .011), (1.160, .378, .272, .254, 0, .014))]; arm = np.broadcast_to(np.where(np.sin(an) >= 0, bi['armU.L'], bi['armU.R']).astype(float), (6, K)); Wm = np.outer([0, 0, .14, .30, .42, .46], np.clip(sn * 1.5 - .5, 0, 1))
    sheet(m, 'mantle', Gm, ('chest', arm, Wm), TEAM, paint=team, loop=True, inner=(0, 1.2, 0)); hem = Gm[-1]; cord(m, 'mantletrim', np.vstack([hem, hem[:1]]), .0125, ('chest', np.concatenate([np.repeat(np.append(arm[0], arm[0][0]), 4), [arm[0][0]] * 2]), np.concatenate([np.repeat(np.append(Wm[-1], Wm[-1][0]), 4), [0, 0]])), GOLD, 'gold', k=4, up=np.vstack([hem, hem[:1]]) * [1, 0, 1], paint=patina)
    ys = np.array([1.225, 1.120, 1.010, .900, .815, .740, .670, .600]); zs = np.array([.272, .285, .305, .338, .384, .444, .490, .512])        # it ends over the lace, above the knees that push the robe
    def chain(y, sd):
        """which piece of the stole a height belongs to, soft at the joints"""
        q = [bi[f'stole.{sd}'], bi[f'stoleB.{sd}'], bi[f'stoleC.{sd}']]; k = np.where(y > .90, 0, np.where(y > .66, 1, 2)); near_ = np.where(k == 0, 1, np.where(k == 2, 1, np.where(y > .78, 0, 2))); g_ = np.where(near_ + k == 1, .90, .66); return np.array(q, float)[k], np.array(q, float)[near_], np.clip(.5 - np.abs(y - g_) / .11, 0, .5)
    for sd, s in (('L', 1), ('R', -1)):
        off = np.array([0, 0, 0, .006, .014, .022, .028, .030]) * (s < 0); oe = off[-1]                              # the right end swings back just when that knee comes forward: it hangs further out
        wd = np.interp(ys, [.60, .69, .80, 1.22], [.105, .088, .077, .070]); xc = np.interp(ys, [.60, 1.22], [.172, .120]); G = np.array([[(s * (x + j * w_), y - .018 * abs(j) * (i == 7), z + .012 * (1 - j * j) + .004 * np.sin(j * 3 + i)) for j in (-1, -.4, .4, 1)] for i, (x, w_, y, z) in enumerate(zip(xc, wd, ys, zs + off))]); b0, b1, w_ = chain(ys, sd); g4 = lambda q: np.repeat(q[:, None], 4, 1)
        sheet(m, 'stole', G, (g4(b0), g4(b1), g4(w_)), TEAM, paint=team, thick=.007); sheet(m, 'stoleband', [[(s * (.170 + j * .100), y - .012 * abs(j), z_ + .012 * (1 - j * j)) for j in (-1, -.4, .4, 1)] for y, z_ in ((.647, .5075 + oe), (.625, .5145 + oe))], 'stoleC.' + sd, GOLD, 'gold', thick=.005, paint=patina)
        for j in (-.86, -.43, 0, .43, .86): spike(m, 'fringe', [(s * (.172 + j * .108), .602 - .016 * abs(j), .516 + oe, .0150), (s * (.173 + j * .112), .578 - .016 * abs(j), .520 + oe, .0165), (s * (.174 + j * .118), .540 - .016 * abs(j), .522 + oe, .0080)], 'stoleC.' + sd, GOLD, 'gold', k=4, paint=patina)
        KP, KO, KR = np.array(keyhole(.027)), np.array([s * .161, .755, .4405 + oe * .72]), rotm((-37, 0, 0)); decal(m, 'mark', KP, KO, KR, chain(KO[1] + KP[:, 1] * KR[1, 1], sd), '#fafafa', 'team')

    # ---------------------------------------------------------------- bell sleeves, open at the wrist: dark inside, bone lace outside
    E0, W0 = np.array([.375, 1.045, .020]), np.array([.505, .850, .100]); ax = unit(W0 - E0); dd = np.array([-.75, -.59, -.20]); dd = unit(dd - ax * (dd @ ax)); ss = np.cross(ax, dd); KS = 15; ph = 2 * np.pi * np.arange(KS) / KS
    ring = lambda s_, rr, dr, f=0.: np.array([E0 + ax * (s_ + dr * .55 * np.cos(p)) + dd * (dr + (rr + f * np.cos(5 * p)) * np.cos(p)) + ss * (rr * .92 + f * np.cos(5 * p)) * np.sin(p) for p in ph])
    for sd, s in (('L', 1), ('R', -1)):
        S3 = np.array([s, 1, 1]); mk = lambda L: np.array([ring(*q) for q in L]) * S3; ic = (E0 + ax * .12) * S3; wb = np.outer([.5, .08, 0, 0], np.ones(KS)); sheet(m, 'sleeve', mk(((-.012, .086, 0), (.070, .099, .006), (.150, .126, .022, .004), (.212, .152, .042, .008))), (f'armL.{sd}', f'armU.{sd}', wb), LAV, 'cloth', paint=lav, loop=True, inner=ic)
        sheet(m, 'cuff', mk(((.205, .153, .041, .008), (.232, .164, .049, .009), (.262, .174, .058, .010))), f'armL.{sd}', LACE, 'cloth', paint=lambda v: v.col.__imul__((.78 + .36 * nz(v, 40))[:, None]), loop=True, inner=ic); lining(sheet(m, 'inside', mk(((.262, .172, .058, .010), (.190, .128, .032), (.125, .012, .004))), f'armL.{sd}', '#1c1428', 'cloth', loop=True, inner=ic)); q = mk(((.264, .175, .059, .010),))[0]; cord(m, 'cufftrim', np.vstack([q, q[:1]]), .0085, f'armL.{sd}', GOLD, 'gold', k=3, up=np.vstack([q, q[:1]]) - ic, paint=patina)

    # ---------------------------------------------------------------- hands of bone: the kit's hand finds every joint, only the bones are kept. Far too much finger
    def bony(sd, h, k=5, claw=1.):
        m.meshes.remove(h.part); b = f'hand.{sd}'; mc = []; tone = lambda v: (relic(v), v.ao.__setitem__(slice(None), np.maximum(v.ao, .32)))
        rod = lambda n_, P, r_, up_, kk=k, bn=b: cord(m, n_, P, np.asarray(r_), bn, BONE, 'bone', k=kk, up=up_, flat=1.1, paint=tone)
        for i in range(1, 6):
            for j in (1, 2, 3):
                A, C, up_, r_ = h.bone(i, j); r_ = min(r_, .0118 * h.size) * (1.08 if i == 1 else .96); d = unit(C - A); L = np.linalg.norm(C - A)
                if i > 1 and j == 1: mc.append((A, up_, r_))
                if j < 3: rod('finger', [A - d * r_ * .2, A + d * L * .15, A + d * L * .5, C - d * L * .15, C + d * r_ * .1], [r_ * .74, r_ * 1.12, r_ * .72, r_ * 1.06, r_ * .7], up_)
                else: rod('claw', [A - d * r_ * .3, A + d * r_ * .6, A + d * L * .7, C + d * r_ * 1.6 * claw - up_ * r_ * .9 * claw], [r_ * .72, r_ * 1.05, r_ * .74, r_ * .10], up_)
        W = h.wrist; M_ = np.mean([q[0] for q in mc], 0)
        for A, up_, r_ in mc: d = A - W; rod('palm', [W + d * .16, W + d * .45 + up_ * r_ * .3, A - d * .03], [r_ * 1.0, r_ * .80, r_ * 1.20], up_)
        rod('wrist', [W - unit(M_ - W) * .020, W, W + (M_ - W) * .34], np.array([.016, .021, .015]) * h.size, mc[1][1], 6); s = 1 if sd == 'L' else -1; el = E0 * [s, 1, 1]
        for o in (.013, -.013): sd_ = np.cross(unit(M_ - W), mc[1][1]) * o * h.size; rod('forearm', [W + sd_, W * .45 + el * .55 + sd_ * .8], [.0135 * h.size, .0095 * h.size], mc[1][1], 5, f'armL.{sd}')
    HR = np.array([-.5700, .770, .1700]); bony('R', Hand(m, 'R', (-.53, .8, .12), 1.46, haft=(HR, (0, 1, 0), .0425), long=.22, morph={'muscle': .2}), claw=.7)
    bony('L', Hand(m, 'L', (.53, .8, .12), 1.62, pose=dict(f=[(-6, 24, 20), (0, 32, 24), (8, 42, 28), (16, 50, 32)], spread=8, thumb=(-6, 4, 14, 24)), palm=(-.22, .05, -1), along=(.05, -1, .14), long=.30, morph={'muscle': .2}))

    # ---------------------------------------------------------------- the reliquary: a coffin for something the size of a cat, and it is not empty
    cf = np.array([(-.1, .36), (.1, .36), (.195, .14), (.115, -.33), (-.115, -.33), (-.195, .14)]); RC = rotm((-6, 0, 0)); CC = np.array([0, 1.22, -.33]); c3 = lambda x, y, z: CC + RC @ np.array([x, y, z]); hx = lambda k_, z: [c3(x * k_, y * (1 + (k_ - 1) * .6), z) for x, y in cf]; ctr = c3(0, 0, 0)
    ringq = lambda a, b_, col, inn=False: [([[a[i], a[(i + 1) % 6]], [b_[i], b_[(i + 1) % 6]]], col, ctr) for i in range(6)]; grain = lambda v: (v.col.__imul__((.70 + .5 * nz(v, 18))[:, None]), mix(v, '#170d0a', np.clip(.5 - v.ao, 0, .5)))
    planks(m, 'coffin', ringq(hx(1, .100), hx(1.02, -.070), WOOD) + [([[c3(-.1, .36, .1), c3(.1, .36, .1)], [c3(-.195, .14, .1), c3(.195, .14, .1)], [c3(-.115, -.33, .1), c3(.115, -.33, .1)]], WOOD, ctr)], 'coffin', 'wood', grain)
    planks(m, 'coffintrim', ringq(hx(1.09, -.060), hx(1.09, -.092), GOLD) + ringq(hx(1.09, -.060), hx(1.0, -.056), GOLD) + ringq(hx(1.09, -.092), hx(1.03, -.106), GOLD) + ringq(hx(1.03, -.106), hx(.87, -.106), GOLD) + ringq(hx(.87, -.106), hx(.855, -.090), GOLD), 'coffin', 'gold', lambda v: (patina(v), mix(v, '#5a3c1c', np.clip(v.nrm[:, 1] * 1.2 - .2, 0, .75))))
    hw = lambda y: np.interp(y, [-.33 * .92, .14 * .92, .36 * .92], [.115 * .86, .195 * .86, .1 * .86]); yb = np.array([.331, .240, .1288, 0, -.15, -.304])
    for i, (lo_, hi_) in enumerate(((lambda y: -hw(y), lambda y: np.full_like(y, -.064)), (lambda y: np.full_like(y, -.060), lambda y: np.full_like(y, .056)), (lambda y: np.full_like(y, .060), hw))): a, b_ = lo_(yb), hi_(yb); planks(m, 'lid', [([[c3(min(p, q), y, -.092 - .003 * (i == 1)), c3(max(p, q), y, -.092 - .003 * (i == 1))] for p, q, y in zip(a, b_, yb)], lin('#4a3026') * (1.15, .9, 1.05)[i], ctr)], 'coffin', 'wood', grain)
    Rb = RC @ rotm((0, 180, 0)); shield = [(.052, -.115), (.074, .010), (.066, .070), (.030, .096), (0, .116), (-.030, .096), (-.066, .070), (-.074, .010), (-.052, -.115), (0, -.150)]; decal(m, 'escutcheon', shield, c3(0, .035, -.094), Rb, 'coffin', GOLD, 'gold', .011, paint=patina); decal(m, 'keyhole', keyhole(.040, 11), c3(0, .066, -.1068), Rb, 'coffin', GREEN, 'glow')
    crack = [(-.055, -.020), (-.020, -.030), (.014, -.018), (.050, -.026), (.062, .004), (.030, .024), (0, .014), (-.034, .028), (-.066, .006)]; decal(m, 'crack', np.array(crack) * .95, c3(.010, .262, -.0965), Rb, 'coffin', '#060407', 'void')
    for x in (-.018, .020): decal(m, 'peep', [(.011 * np.cos(u), .0085 * np.sin(u) + .004 * np.cos(u) * np.sign(x)) for u in np.radians(np.arange(6) * 60)], c3(.010 - x, .262, -.0980), Rb, 'coffin', '#d8ffe4', 'glow')
    planks(m, 'strap', [([[c3(x, y, -.1105) for x in (-.150, 0, .150)] for y in (-.197, -.233)], IRON, ctr)] + [([[c3(s_ * .150, y, z) for z in (-.1105, .06)] for y in (-.197, -.233)], IRON, ctr) for s_ in (1, -1)], 'coffin', 'iron', patina)
    for x, z, L, r_ in ((-.062, -.305, .115, .030), (.052, -.350, .062, .032), (.004, -.275, .040, .024)):
        y = 1.572; lean = rotm((4 * np.sign(x) * -1, 0, 5 * np.sign(x))); turned(m, 'candle', [(r_ * 1.75, -.008), (r_ * 1.35, .010), (r_, .022), (r_ * .93, L - .004), (r_ * .70, L + .004), (0, L - .006)], (x, y, z), 'coffin', '#cfc19a', 'bone', lean, 7, soft=(1, 2), paint=lambda v: (v.col.__imul__((.8 + .3 * nz(v, 40))[:, None]), mix(v, '#9fe8b0', np.clip((v.y - y - L + .03) * 22, 0, .5))))
        u = rnd.random() * 6.3; spike(m, 'drip', [(x + r_ * .9 * np.cos(u), y + L - .002, z + r_ * .9 * np.sin(u), .0085), (x + r_ * 1.05 * np.cos(u), y + L * .55, z + r_ * 1.05 * np.sin(u), .0100), (x + r_ * 1.1 * np.cos(u), y + L * .22, z + r_ * 1.1 * np.sin(u), .0060)], 'coffin', '#d8cba6', k=4); spike(m, 'candlefire', [(x, y + L, z, .0085), (x, y + L + .024, z, .0205), (x + .004, y + L + .052, z, .0130), (x - .003, y + L + .088, z, .001)], 'coffin', GREEN, 'glow', k=5)

    # ---------------------------------------------------------------- lantern-staff: a crook of bog oak, and an open brazier, so the flame shows from above
    sp = np.array([(-.570, .090, .170, .0335), (-.565, .300, .175, .0385), (-.572, .520, .172, .0370), (-.568, .760, .170, .0400), (-.574, 1.000, .167, .0390), (-.566, 1.250, .174, .0420), (-.572, 1.500, .172, .0385), (-.566, 1.740, .170, .0440), (-.570, 1.930, .182, .0430), (-.572, 2.080, .240, .0420), (-.570, 2.165, .350, .0385), (-.568, 2.170, .465, .0340), (-.570, 2.105, .560, .0290), (-.570, 2.020, .598, .0230)])
    q = spline(sp, 26); cord(m, 'staff', q[:, :3], q[:, 3] * (1 + .10 * np.sin(np.arange(27) * 2.1)), 'staff', '#4a3a30', 'wood', k=7, up=(1, .02, .02), paint=lambda v: (v.col.__imul__((.66 + .6 * nz(v, 26))[:, None]), mix(v, '#8a7256', np.clip(v.cur * 1.3 - .1, 0, .4))))
    ST = lambda y: np.array([-.570, y, .170])
    for y, h_, r_ in ((.545, .017, .049), (1.182, .015, .0505), (.876, .015, .0495), (1.700, .022, .0555)): turned(m, 'collar', [(r_ - .012, -h_), (r_, -h_ * .55), (r_, h_ * .55), (r_ - .012, h_)], ST(y), 'staff', GOLD, 'gold', segs=8, soft=(1, 2), paint=patina)
    turned(m, 'grip', [(.0425, -.150), (.0460, -.118), (.0425, -.086), (.0460, -.054), (.0425, -.022), (.0460, .010), (.0425, .042), (.0460, .074), (.0425, .106), (.0460, .134)], ST(1.030), 'staff', '#5c3a4a', 'leather', segs=8, soft=range(10), paint=lambda v: v.col.__imul__((.62 + .5 * (np.sin(v.y * 196 + 1) > 0))[:, None]))       # worn leather where the clips keep the hand
    spike(m, 'ferrule', [(-.570, .125, .170, .0440), (-.570, .085, .170, .0410), (-.570, .020, .170, .0080)], 'staff', IRON, 'iron', k=7)
    LC = np.array([-.570, 1.660, .610]); lt = dict(bone='lamp', col=IRON, mat='iron', paint=patina)
    turned(m, 'bowl', [(0, -.185), (.020, -.165), (.062, -.140), (.118, -.085), (.142, -.030), (.150, -.012), (.150, .004), (.128, .004), (.100, -.055), (0, -.090)], LC, segs=11, soft=(1, 2, 3, 4, 8), **lt); turned(m, 'bowlrim', [(.1515, -.022), (.1610, -.014), (.1610, .004), (.1500, .011)], LC, 'lamp', GOLD, 'gold', segs=11, soft=(1, 2), paint=patina)
    for a in (45, 135, 225, 315): u = np.radians(a); d_ = np.array([np.sin(u), 0, np.cos(u)]); cord(m, 'rib', [LC + d_ * .142 + [0, 0, 0], LC + d_ * .172 + [0, .085, 0], LC + d_ * .135 + [0, .190, 0], LC + d_ * .035 + [0, .275, 0]], [.0135, .0120, .0110, .0100], 'lamp', IRON, 'iron', k=4, up=d_, paint=patina); spike(m, 'thorn', [(*(LC + d_ * .160 + [0, .070, 0]), .010), (*(LC + d_ * .205 + [0, .108, 0]), .001)], 'lamp', IRON, 'iron', k=4, up=(0, 1, .1))
    turned(m, 'cap', [(.058, .262), (.050, .285), (.020, .305), (.012, .330), (0, .336)], LC, 'lamp', GOLD, 'gold', segs=8, soft=(1, 2, 3), paint=patina); turned(m, 'link', [(.022 + .0065 * np.cos(a), .0065 * np.sin(a)) for a in np.linspace(0, 2 * np.pi, 5)], LC + [0, .346, -.002], 'lamp', IRON, 'iron', rotm((90, 0, 0)), 8, soft=range(5))
    turned(m, 'flame', [(0, -.075), (.050, -.048), (.064, -.004), (.050, .050), (.022, .105), (0, .150)], LC + [0, .010, 0], 'flame', '#b9ffd2', 'glow', segs=8, soft=(1, 2, 3, 4))
    for i, a in enumerate((20, 92, 160, 235, 310)): u = np.radians(a); d_ = np.array([np.sin(u), 0, np.cos(u)]); L = (.21, .16, .23, .15, .19)[i]; spike(m, 'tongue', [(*(LC + d_ * .050 + [0, -.050, 0]), .030), (*(LC + d_ * .078 + [0, .010, 0]), .034), (*(LC + d_ * .060 + [0, .010 + L * .45, 0]), .022), (*(LC + d_ * .040 + [.02 * (i % 2), .010 + L, 0]), .001)], 'flame', GREEN, 'glow', k=4, up=d_)
    return fire(m)
