"""Imp Saboteur - nine tenths belly, one tenth plan. The keg is the plan. T1 horde unit: sculpted finely, then thinned to the triangles that carry the form (workshop: goblin.py)."""
from goblin import *

SK, SKD, BEL, HORN, WOOD, HOOP, TEAM, IVORY, BRASS, ROPE = '#a23a1c', '#43101a', '#dd8a48', '#2b2126', '#6a4020', '#37363d', '#a8a8a8', '#e6d3a4', '#c98f32', '#c9b07a'

def amber(m, c, r, gaze, bone, size=.76, K=12):
    """a glowing cat's eye in one skin, the slit laid on top: when the battle version drops the slit, a clean ember is left"""
    ya, pi = np.radians(gaze); f = np.array([np.sin(ya) * np.cos(pi), np.sin(pi), np.cos(ya) * np.cos(pi)]); sx = unit(np.cross([0, 1, 0], f)); sy = np.cross(f, sx); a1 = np.arcsin(size); I, W, D = lin('#ffb51c'), lin('#c8842a'), lin('#4a1206'); V, C, E = [f], [I], [.85]; c = np.asarray(c, float)
    for a, col, em in ((a1 * .50, I, .85), (a1 * .86, I * .85, .75), (a1, D, 0), (a1 * 1.10, W * .8, 0), (1.70, W * np.array([.6, .4, .3]), 0)):
        for u in 2 * np.pi * (np.arange(K) + .5) / K: V.append(f * np.cos(a) + (sx * np.cos(u) + sy * np.sin(u)) * np.sin(a)); C.append(col * (1 - .30 * max(0, np.sin(u)) * (a > a1 * .6))); E.append(em)
    T = [(0, 1 + (k + 1) % K, 1 + k) for k in range(K)] + [q for i in range(4) for k in range(K) for a, b, d, e in ((1 + i * K + k, 1 + i * K + (k + 1) % K, 1 + (i + 1) * K + k, 1 + (i + 1) * K + (k + 1) % K),) for q in ((a, b, e), (a, e, d))]; V, T = np.array(V), np.array(T); g = np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]]); T = np.where(((g * V[T].mean(1)).sum(1) < 0)[:, None], T[:, [0, 2, 1]], T)
    def lit(v): v.ao[:] = 1; v.cur[:] = 0; v.em[:] += np.where(v.em > 0, 0, .12)
    m.mesh('eye', c + r * V, T, np.array(C), 'eye', bone, lit, em=np.array(E), cull=None)
    def spot(name, x, y, w, h, k, col, mat, lift): P = np.array([c + r * lift * unit(f + sx * (x + w * np.cos(u)) + sy * (y + h * np.sin(u))) for u in 2 * np.pi * np.arange(k) / k]); T = np.array([(0, i, i + 1) for i in range(1, k - 1)]); T = T if np.cross(P[1] - P[0], P[2] - P[0]) @ f > 0 else T[:, [0, 2, 1]]; m.mesh(name, P, T, col, mat, bone, None if mat == 'glow' else lit, cull=None)
    q = np.linspace(-1, 1, 7); P = np.array([[c + r * 1.018 * unit(f + sx * j * .185 * np.sqrt(1 - y * y) + sy * y * .60) for j in (-1, 1)] for y in q]); sheet(m, 'slit', P, bone, '#120305', 'eye', inner=c, paint=lit)      # it follows the ball, row by row
    spot('glint', .34, .40, .15, .15, 6, '#e6ecf6', 'glow', 1.022)

def make():
    B = {
        'root': (None, (0, 0, 0)), 'hips': ('root', (0, .27, 0)), 'spine': ('hips', (0, .33, 0)), 'chest': ('spine', (0, .43, .0)),
        'neck': ('chest', (0, .54, .03)), 'head': ('neck', (0, .57, .05)), 'jaw': ('head', (0, .62, .1)), 'ear*': ('head', (.14, .68, .03)), 'eye*': ('head', (.066, .735, .15)),
        'clav*': ('chest', (.07, .48, .01)), 'armU*': ('clav*', (.145, .47, .01)), 'armL*': ('armU*', (.24, .37, -.01)), 'hand*': ('armL*', (.31, .27, .05)),
        'legU*': ('hips', (.08, .25, 0)), 'legL*': ('legU*', (.12, .155, .045)), 'foot*': ('legL*', (.115, .06, -.02)),
        'keg': ('chest', (0, .47, -.12)), 'fuse': ('keg', (.0, .93, -.25)), 'wing*': ('chest', (.13, .52, -.1)), 'tail1': ('hips', (0, .26, -.13)), 'tail2': ('tail1', (0, .24, -.3)), 'tail3': ('tail2', (0, .34, -.42)), 'loin': ('hips', (0, .26, .13)),
    }
    m = Model('imp', B, .95, bounds=((-.6, -.05, -.65), (.6, 1.15, .5)), info={'mouth': [0, .63, .24], 'fuse': [0, .99, -.25, 'fuse']}); rnd = np.random.default_rng(4)
    def skin(v): v.col[:] *= (.82 + .34 * nz(v, 25))[:, None]; mix(v, SKD, np.clip(-v.nrm[:, 1] * .74 + .06, 0, .88)); mix(v, '#c65a22', np.clip(v.nrm[:, 1] * .5 - .14, 0, .34)); mix(v, '#6a1a18', np.clip(nz(v, 57, 4) * 2.6 - 1.9, 0, .5))

    # ---------------------------------------------------------------- head: a grin with horns on. Wide low skull, brows that plot, cheeks pushed up by the grin
    EY, ER = np.array([.0650, .7300, .1435]), .0375
    H = clay(m, 'head', .0078, 1590, mat='skin', col=SK, k=.028, bone='head')
    H.ellipsoid((0, .722, .040), (.150, .112, .125)); H.ellipsoid((.093, .670, .116), (.053, .035, .060), rot=(0, 30, 20), mirror=True); H.ellipsoid((0, .622, .090), (.112, .056, .098), bone='jaw'); H.capsule((0, .600, .165), (0, .566, .214), .032, .0125, bone='jaw'); H.capsule((0, .50, .02), (0, .62, .05), .062, .070, bone='neck')
    H.tube([(0, .748, .176, .019), (.038, .762, .191, .025), (.090, .800, .160, .024), (.138, .826, .078, .010)], mirror=True, k=.014, n=9)
    H.ellipsoid((.0665, .7300, .187), (.043, .030, .037), rot=(0, 20, 16), op='sub', mirror=True, k=.010)
    grin = np.array([(-.131, .704), (-.112, .664), (-.066, .634), (0, .622), (.066, .632), (.113, .658), (.135, .698)]); M = hug(H, np.column_stack([grin, np.full(7, .45)])); mr = np.array([.0068, .0125, .0185, .0205, .0185, .0125, .0068]); up = np.outer(mr + .004, [0, 1, 0]); lr = [.004, .008, .0105, .0105, .0105, .008, .004]
    H.tube(np.column_stack([M + up, lr]), k=.010, n=20); H.tube(np.column_stack([M - up, lr]), k=.010, n=20, bone='jaw'); H.tube(np.column_stack([M, mr]), op='sub', k=.004, n=20)
    H.tube(np.column_stack([hug(H, [(x, y, .45) for x, y in ((.040, .692), (.085, .706), (.124, .727), (.143, .728))]), [.003, .006, .006, .003]]), op='sub', mirror=True, k=.008, n=9)      # the fold the grin leaves in the cheek
    H.tube([(0, .752, .176, .016), (0, .730, .207, .017), (0, .701, .234, .0225), (0, .684, .241, .020)], k=.016, n=9); H.ellipsoid((.0235, .687, .222), (.0165, .0145, .021), rot=(-20, 10, 0), mirror=True, k=.009); H.ellipsoid((.0135, .672, .238), (.0080, .0115, .0125), op='sub', mirror=True, k=.004)
    tq = spline(np.column_stack([M, mr]), 100)
    def face(v):
        from scipy.spatial import cKDTree
        skin(v); x, y, z = np.abs(v.x), v.y, v.z; g = lambda cx, cy, rx, ry: np.exp(-(((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2)) * (z > .08)
        mix(v, BEL, np.clip(g(0, .590, .070, .030) * .8 + g(.094, .680, .036, .016) * .4 + np.clip((z - .218) * 18, 0, .5) * (y > .66), 0, .85)); mix(v, '#27090f', .88 * g(.067, .731, .050, .035)); mix(v, SKD, np.clip(-v.cur * 1.4, 0, .65))
        d, i = cKDTree(tq[:, :3]).query(v.pos); q = d / np.maximum(tq[i, 3], .006); mix(v, '#64161a', np.clip((2.1 - q) / .7, 0, .65)); mix(v, '#190407', np.clip((1.12 - q) / .14, 0, 1)); mix(v, '#1d060a', np.clip(1.3 - np.linalg.norm(np.column_stack([x - .0135, y - .672, z - .238]), axis=1) / .012, 0, 1))
        mix(v, '#1c1214', np.clip(1.25 - np.linalg.norm((v.pos - [.098, .690, .150]) * [1, 1.5, .8], axis=1) / .040, 0, .72) * (.55 + .6 * nz(v, 70)))                        # the last fuse was shorter than he thought
        b = near(type('q', (), dict(pos=np.column_stack([x, y, z]))), [(.022, .783, .206), (.086, .820, .174), (.130, .840, .095)]); mix(v, '#2a0d10', np.clip((.017 - b) / .006, 0, .85))
    H.paint = face
    for s in (1, -1):
        c = EY * [s, 1, 1]; gz = (4 * s, -4); bn = 'eye.L' if s > 0 else 'eye.R'; amber(m, c, ER, gz, bn)
        thin(lid(m, 'lidU', c, ER, gz, 'head', '#8c3018', cut=25 if s > 0 else 16, tilt=-17 * s, thick=.13), 80); thin(lid(m, 'lidD', c, ER, gz, 'head', '#7a2a18', cut=-19, tilt=-7 * s, low=True, thick=.13), 56)
    ivory = lambda v: v.ao.__setitem__(slice(None), np.maximum(v.ao, .75))
    for k0, bn in ((1, 'head'), (-1, 'jaw')):                                    # a plain band of ivory behind each row: from afar, where single teeth are gone, it is the grin
        Q = tq[8:93:7]; sheet(m, 'gum', [Q[:, :3] + np.outer(Q[:, 3], [0, k0 * h, 0]) + np.outer(np.full(len(Q), -.0085), [0, 0, 1]) for h in (.92, .04)], bn, '#b99c6a', 'bone', inner=(0, .64, 0), paint=lambda v: v.ao.__setitem__(slice(None), .72))
    for us, k0, bn in ((np.linspace(.125, .875, 10), 1, 'head'), (np.linspace(.165, .835, 9), -1, 'jaw')):
        for i, u in enumerate(us):
            k = int(round(u * 100)); x, y, z, q = tq[k]; t_ = tq[k + 1, :3] - tq[k - 1, :3]; o_ = unit([-t_[2], .12 * k0, t_[0]]); fang = i in ((2, 7) if k0 > 0 else (1, 7)); L = q * (1.80 if fang else 1.22 + .14 * rnd.random()) + .004; r = .0104 * min(1, .42 + q / .0205 * .60) * (1.05 if fang else .94 + .1 * rnd.random()); p_ = np.array([x, y + k0 * (q + .002), z]) - o_ * .0075; gold = k0 > 0 and i == 6
            spike(m, 'tooth', [(*p_, r), (*(p_ + [0, -k0 * L * .62, 0] + o_ * .003), r * (.84 if fang else .97)), (*(p_ + [0, -k0 * L, 0] + o_ * .002), r * (.12 if fang else .58))], bn, BRASS if gold else (IVORY, '#cfb98a', '#dcc794')[i % 3], 'gold' if gold else 'bone', k=4, up=o_, flat=1.36, paint=ivory)
    for x, L, r in ((0, .062, .0125), (-.013, .040, .0095), (.012, .045, .0095)): spike(m, 'beard', [(x, .572, .206, r), (x * 1.5, .572 - L * .45, .222, r * .8), (x * 1.2, .572 - L, .222 + L * .25, .001)], 'jaw', '#24100f', 'hair', k=4)

    # ears: bat's leaves with a rolled rim. The left one has been too close to his work
    ea = np.array([(.118, .702, .042), (.188, .726, .022), (.258, .768, -.014), (.332, .836, -.060)]); es, en = unit(np.array([-.540, .780, -.3075])), unit(np.array([.186, .468, .861])); ew = np.array([.0112, .0148, .0112, .0010])
    def ears(v):
        skin(v); a = np.abs(v.x); q = np.column_stack([a, v.y, v.z]); k = np.clip((np.column_stack([np.abs(v.nrm[:, 0]), v.nrm[:, 1:]]) @ en) * 2.2 - 1, 0, 1); w = np.interp(a, ea[:, 0], ew * 3.7); inn = k * np.clip((w * .86 - near(type('q', (), dict(pos=q)), ea)) / (w * .2 + .002), 0, 1) * np.clip((a - .145) * 20, 0, 1)
        mix(v, '#d06a34', inn * .8); mix(v, '#4c1216', np.clip(1 - np.abs(a - .160) * 22, 0, 1) * k * .75); mix(v, '#1a1012', np.clip((v.x - .285) * 30, 0, .85))
    E = clay(m, 'ears', .0085, 370, mat='skin', col=SK, k=.012, mirror=True, bone='ear*', paint=ears); E.tube(np.column_stack([ea, ew]), flat=3.7, side=es, n=12); E.tube(np.column_stack([ea + en * .0150, ew * np.array([.6, .92, .90, .2])]), flat=2.9, side=es, op='sub', k=.006, n=12); E.tube([(*(ea[0] + en * .012), .012), (*(ea[1] + en * .008 - es * .010), .009), (*(ea[2] + en * .004 - es * .008), .003)], k=.012, n=8)
    E.sphere((.262, .806, -.034), .018, op='sub', k=.003, mirror=False, bone='ear.L'); E.sphere((.306, .782, -.026), .012, op='sub', k=.003, mirror=False, bone='ear.L')
    cord(m, 'match', [(-.149, .756, .118), (-.158, .752, .035), (-.156, .744, -.050)], .0052, 'head', '#c9a468', 'wood', k=4); spike(m, 'matchhead', [(-.149, .756, .108, .0085), (-.147, .757, .128, .0100), (-.146, .757, .142, .003)], 'head', '#c0301c', 'cloth', k=4)      # behind the ear, where other people keep a pencil

    # horns: ringed, swept, and one of them has met a ceiling
    hn = clay(m, 'horns', .0082, 290, mat='horn', col=HORN, bone='head', k=.006, paint=lambda v: (mix(v, '#6a5648', np.clip((v.y - .90) * 7, 0, .6)), mix(v, '#0f0a0d', np.clip(-v.cur * 1.6, 0, .7)), mix(v, '#8a7460', np.clip(1 - np.abs(v.y - .957) / .004, 0, .8) * (v.x < 0))))
    hn.tube([(.078, .790, .062, .035), (.119, .862, .040, .0295), (.137, .930, .055, .0205), (.112, .985, .096, .003)], mirror=True, n=14, disp=('rings', .0022, 44)); hn.box((-.112, .992, .096), (.035, .034, .045), rot=(16, 0, 14), op='sub', k=0)
    turned(m, 'ring', [(.0292 + .0050 * np.cos(a), .0085 * np.sin(a)) for a in np.linspace(0, 2 * np.pi, 5)], (.1265, .888, .043), 'head', BRASS, 'gold', rotm((10, 0, -20)), 8, soft=range(5))

    # ---------------------------------------------------------------- the belly that carries it all, wiry arms, bowed legs
    b = clay(m, 'body', .0105, 800, mat='skin', col=SK, k=.03)
    b.ellipsoid((0, .358, .034), (.162, .148, .151), bone='spine'); b.ellipsoid((0, .465, .000), (.127, .080, .098), bone='chest'); b.ellipsoid((0, .265, -.010), (.128, .078, .108), bone='hips')
    b.capsule((.143, .470, .010), (.236, .374, -.010), .043, .034, bone='armU*', mirror=True); b.sphere((.241, .369, -.014), .036, bone='armL*', mirror=True, k=.016); b.capsule((.247, .360, -.006), (.306, .276, .046), .0400, .0255, bone='armL*', mirror=True, k=.016)
    b.capsule((.082, .245, 0), (.122, .157, .046), .064, .046, bone='legU*', mirror=True); b.capsule((.122, .152, .044), (.116, .078, -.012), .043, .031, bone='legL*', mirror=True, k=.02)
    folds = [hug(b, [(x, y - .55 * x * x * s_, .45) for x in np.linspace(-w, w, 7)]) for y, w, s_ in ((.292, .098, -1), (.352, .118, 0), (.414, .105, 1))]
    for f in folds: b.tube(np.column_stack([f, [.0015, .005, .0065, .007, .0065, .005, .0015]]), op='sub', k=.007, n=12, bone='spine')
    def hide(v):
        skin(v); x = np.abs(v.x); f = np.clip((v.nrm[:, 2] - .22) * 2.6, 0, 1) * np.clip((1.16 - (x / .122) ** 2) * 4, 0, 1) * np.clip((v.y - .20) * 30, 0, 1) * np.clip((.505 - v.y) * 40, 0, 1) * (v.z > .02); mix(v, BEL, f * .95); mix(v, '#7c3118', np.clip((.010 - np.min([near(v, q) for q in folds], 0)) / .005, 0, .85) * f)
        mix(v, SKD, np.clip((.135 - v.y) * 10, 0, .8)); mix(v, '#5a1a12', np.clip(1.5 - np.hypot(v.x, v.y - .322) / .008, 0, .9) * (v.z > .1))
    b.paint = hide
    fur = clay(m, 'fur', .0105, 120, mat='fur', col='#3a1517', k=.010, mirror=True, bone='foot*', paint=lambda v: mix(v, '#6a2a1e', np.clip((v.y - .075) * 14, 0, .7)))
    for i in range(6): u = np.radians(60 * i + 20); fur.capsule((.117 + .022 * np.sin(u), .102, -.004 + .022 * np.cos(u)), (.118 + .049 * np.sin(u), .036 + .012 * (i % 2), .004 + .054 * np.cos(u)), .023, .005)
    ho = clay(m, 'hooves', .0088, 230, mat='horn', col='#30252a', k=.004, mirror=True, bone='foot*', paint=lambda v: (mix(v, '#7a6350', np.clip((.030 - v.y) * 26, 0, .75) * np.clip(v.nrm[:, 1] + .75, 0, 1)), mix(v, '#0d090b', np.clip(-v.cur * 1.5, 0, .7))))
    with ho.group():
        for d_ in (-1, 1): ho.capsule((.117 + .016 * d_, .058, -.016), (.119 + .034 * d_, .022, .078), .035, .0325, k=0)
        ho.box((.119, .02, .10), (.0045, .08, .075), rnd=.002, op='sub', k=0); ho.plane((0, -1, 0), (0, .002, 0), op='clip', k=0)
    # tail with a barb
    tl = clay(m, 'tail', .0100, 130, mat='skin', col=SK, k=.012, paint=skin); tl.tube([(0, .262, -.080, .046), (0, .238, -.170, .034), (0, .238, -.290, .0265)], bone='tail1', n=8); tl.tube([(0, .238, -.280, .0265), (0, .272, -.375, .0215), (0, .325, -.417, .018)], bone='tail2', n=7); tl.tube([(0, .322, -.415, .018), (0, .352, -.428, .0155), (0, .392, -.434, .012)], bone='tail3', n=6)
    forged(m, 'barb', [(0, .092), (-.030, .050), (-.066, -.030), (-.030, -.012), (-.012, -.030), (.012, -.030), (.030, -.012), (.066, -.030), (.030, .050)], set(range(9)) - {4}, .013, .020, (0, .405, -.434), rotm((-6, 0, 0)), 'tail3', col='#5a1719', edge='#8a3526', mat='horn')

    # ---------------------------------------------------------------- loincloth in the owner's colour, rope belt, the mark of the guild of short fuses
    def cloth(v): v.col[:] *= (.80 + .34 * nz(v, 21))[:, None]; mix(v, '#4c4c4c', np.clip(-v.cur * 1.5, 0, .55)); mix(v, '#e4e4e4', np.clip(v.cur * 1.1 - .1, 0, .45))
    K = 15; an = np.radians(np.arange(K) * 360 / K); ring = lambda y, rx, zc, rf, rb, jig=0: np.column_stack([rx * np.sin(an), y + jig * np.array([(-1) ** i * (.5 + .5 * ((i * 7) % 5) / 4) for i in range(K)]), zc + np.where(np.cos(an) > 0, rf, rb) * np.cos(an)])
    G = np.array([ring(.300, .150, .015, .158, .140), ring(.264, .161, .010, .160, .143), ring(.220, .171, .012, .148, .145, .012)]); wl = np.outer([0, .15, .55], np.clip((np.abs(np.sin(an)) - .15) * 1.6, 0, 1)); sheet(m, 'wrap', G, ('hips', np.broadcast_to(np.where(np.sin(an) > 0, m.bi['legU.L'], m.bi['legU.R']), (3, K)), wl), TEAM, paint=cloth, loop=True, thick=.003)
    rb = ring(.292, .158, .015, .163, .146); cord(m, 'belt', np.vstack([rb, rb[:1]]), .0115, 'hips', ROPE, k=4, up=np.vstack([rb, rb[:1]]) * [1, 0, 1], paint=lambda v: v.col.__imul__((.62 + .5 * (np.sin(np.arctan2(v.x, v.z) * 30 + v.y * 260) > 0))[:, None]))
    xs = np.linspace(-1, 1, 6); flap = np.array([[(x * (.074 + .014 * i / 4), .288 - .172 * i / 4 - (i == 4) * (.015 * (j % 2) - .010 * abs(x)), .184 - .012 * i / 4 - .010 * x * x + .006 * np.sin(x * 5 + i * .5) * (i / 4)) for j, x in enumerate(xs)] for i in range(5)]); sheet(m, 'flap', flap, 'loin', TEAM, paint=cloth, thick=.006)
    at = lambda x, y: (x, y, .0105 + np.interp(y, flap[::-1, 0, 1], [np.interp(x, flap[i, :, 0], flap[i, :, 2]) for i in range(4, -1, -1)])); st = [(-.010, .146), (.012, .146), (.027, .164), (.026, .188), (.043, .214), (.017, .208), (.003, .242), (-.011, .205), (-.032, .218), (-.024, .187), (-.028, .162)]
    from human import earcut
    V = np.array([at(*q) for q in st]); T = np.array(earcut(np.array(st))); m.mesh('mark', V, T, '#fafafa', 'team', 'loin', lambda v: v.ao.__setitem__(slice(None), 1), cull=None)
    sheet(m, 'rag', [[(x * (.058 + .010 * i), .232 - .055 * i - (i == 2) * .014 * (j % 2), -.150 - .006 * i - .010 * (1 - x * x)) for j, x in enumerate(np.linspace(-1, 1, 5))] for i in range(3)], 'hips', TEAM, paint=cloth, thick=.005)

    # ---------------------------------------------------------------- hands made for picking pockets of time: long, clawed, black with powder. In the idle they lie palm to palm
    hk = dict(size=.96, pose=dict(f=[(7, 10, 8), (8, 9, 7), (9, 10, 7), (12, 13, 9)], spread=7, thumb=(14, 8, 10, 14)), long=.10, fat=.0022, morph={'fingers-length-incr': .4, 'muscle': .6, 'old': .4}, skin=SK, claws='#1d1519')
    def sooty(v): v.col[:] *= (.86 + .28 * nz(v, 34))[:, None]; mix(v, SKD, np.clip(-v.nrm[:, 1] * .5, 0, .5)); mix(v, '#2a1216', np.clip((v.hx - .085) / .085, 0, .88))
    al, pa = np.array([.700, -.440, .560]), np.array([-.320, -.946, -.045])
    for sd, s in (('L', 1), ('R', -1)): thin(Hand(m, sd, (.31 * s, .27, .05), palm=pa * [s, 1, 1], along=al * [s, 1, 1], paint=sooty, **hk).part, 530, .3, .2)
    A0, A1 = np.array([.247, .360, -.006]), np.array([.306, .276, .046]); ad = unit(A1 - A0); X0 = unit(np.cross(ad, [0, 0, 1.])); Z0 = np.cross(X0, ad); Mf = np.column_stack([X0, ad, Z0]); LA = np.linalg.norm(A1 - A0)
    co = [A0 + ad * LA * u + (.0465 - .0130 * u) * (np.cos(a) * X0 + np.sin(a) * Z0) for u, a in zip(np.linspace(.36, 1.0, 25), np.linspace(0, 2 * np.pi * 3.4, 25))]; cord(m, 'coil', co, .0088, 'armL.L', ROPE, k=3, up=[q - A0 - ad * ((q - A0) @ ad) for q in co], paint=lambda v: v.col.__imul__((.70 + .45 * nz(v, 60))[:, None]))      # spare fuse, worn where he can reach it
    F = np.diag([-1., 1, 1]); turned(m, 'bracer', [(.0325, -.004), (.0440, .004), (.0385, .046), (.0405, .056), (.0300, .060)], (A0 + ad * LA * .38) * [-1, 1, 1], 'armL.R', '#4a2c1c', 'leather', F @ Mf @ F, 8, soft=(1, 2, 3), paint=lambda v: v.col.__imul__((.7 + .5 * nz(v, 40))[:, None]))

    # ---------------------------------------------------------------- little bat wings that have never once been enough
    Wr = np.array([.285, .778, -.128]); tips = [np.array(q) for q in ((.440, .692, -.160), (.388, .528, -.158), (.283, .430, -.140))]; val = [np.array(q) for q in ((.385, .624, -.148), (.322, .530, -.142))]; root = [np.array(q) for q in ((.105, .528, -.100), (.200, .668, -.112))]; end = [np.array([.140, .420, -.112]), np.array([.212, .492, -.122])]
    cl = [(root[0], end[0], 0), (root[1], end[1], .016), (Wr, tips[2], 0), (Wr, val[1], .014), (Wr, tips[1], 0), (Wr, val[0], .014), (Wr, tips[0], 0)]
    def bat(v): v.col[:] *= (.74 + .5 * nz(v, 16))[:, None]; mix(v, SKD, np.clip((v.y - .60 - .30 * np.abs(v.x)) * 9, 0, .75)); mix(v, '#c0562c', np.clip((.62 - v.y) * 4, 0, .45))
    for sd, s in (('L', 1), ('R', -1)):
        S = np.array([s, 1, 1]); G = np.array([[(a * (1 - u) + e * u + np.array([0, 0, dz * np.sin(np.pi * min(1, u * 1.1))])) * S for a, e, dz in cl] for u in (.0, .5, 1.)]); sheet(m, 'wing', G, 'wing.' + sd, '#8a2a1a', 'leather', thick=.002, paint=bat); f3 = np.array([0, 0, .003])
        cord(m, 'armbone', np.array([root[0] + [-.02, -.03, .006], root[1] + [-.006, .004, .004], Wr + f3]) * S, [.0190, .0150, .0125], 'wing.' + sd, '#7a2416', 'skin', k=5)
        for t_ in tips: cord(m, 'finger', np.array([Wr + f3, Wr * .45 + t_ * .55 + f3 * 1.6 + [.006, .006, 0], t_ + (t_ - Wr) * .06]) * S, [.0095, .0078, .0025], 'wing.' + sd, '#5e1a17', 'skin', k=4)
        spike(m, 'thumb', np.array([(*(Wr + f3), .0125), (*(Wr + [-.004, .030, .012]), .0095), (*(Wr + [.012, .058, .026]), .001)]) * [s, 1, 1, 1], 'wing.' + sd, HORN, 'horn', k=4)

    # ---------------------------------------------------------------- the keg: staves, hoops, hazard paint, a rag to dress it up, and the straps that hold it on crooked
    KZ, N = -.27, 14; Rk = lambda y: .175 - .05 * ((np.asarray(y, float) - .66) / .23) ** 2; pt = lambda a, r, y: (r * np.sin(a), y, KZ + r * np.cos(a)); ax = lambda y: (0, y, KZ); L = []; wood = lambda v: v.col.__imul__((.74 + .42 * nz(v, 22))[:, None])
    for i in range(N):
        a = 2 * np.pi * (i + .5) / N; w = np.pi / N * .93; c = lin(WOOD) * (.72 + .5 * rnd.random()); t = .888 + .007 * rnd.random() - .013 * (i == 4); e = [a - w, a + w]
        L.append(([[pt(q, Rk(y) + dr, y) for q in e] for y, dr in ((.430, 0), (.490, 0), (.548, 0))], c * .85, ax(.5))); L.append(([[pt(q, Rk(y), y) for q in e] for y in (.862, t)], c, ax(.83))); L.append(([[pt(q, r, t) for q in e] for r in (Rk(t), .103)], c * 1.25, ax(.7)))
    C0 = lin('#150c0a'); an2 = 2 * np.pi * np.arange(N + 1) / N; L += [([[pt(a, float(Rk(y)) - .007, y) for a in an2] for y in ys], C0, ax(.66)) for ys in ((.434, .550),)]
    planks(m, 'staves', L, 'keg', 'wood', wood)
    wl_ = [[pt(-a, r, y) for a in an2] for r, y in ((.104, .884), (.104, .858))]; q = sheet(m, 'well', wl_, 'keg', '#2e1b12', 'wood', inner=(0, .871, KZ)); q.T = q.T[:, [0, 2, 1]]
    zz = lambda x: np.sqrt(max(.1075 ** 2 - x * x, .03 ** 2)); planks(m, 'lid', [([[(x, .860 + .003 * (i % 2), KZ + s * zz(x)) for x in xx] for s in (-1, 0, 1)], lin('#4a2d1a') * (.75 + .3 * (i % 2) + .15 * (i == 2)), (0, .6, KZ)) for i, xx in enumerate(((-.105, -.054), (-.052, -.001), (.001, .049), (.051, .105)))], 'keg', 'wood', wood); turned(m, 'bottom', [(0, .433), (.120, .433)], ax(0), 'keg', '#3a2214', 'wood', segs=N, paint=wood); m.meshes[-1].T = m.meshes[-1].T[:, [0, 2, 1]]
    S16 = 16; H3 = (.583, .663, .744); planks(m, 'hazard', [([[pt(2 * np.pi * (i + e + .9 * (y - H3[0]) / .16 * 1.2) / S16, float(Rk(y)) + .0025, y) for e in (0, 1)] for y in H3], '#dd9a1a' if i % 2 else '#171113', ax(.66)) for i in range(S16)], 'keg', 'wood', lambda v: mix(v, '#5a3a22', np.clip(nz(v, 38) * 3 - 2.1, 0, .7)))
    for y in (.565, .762):
        turned(m, 'hoop', [(float(Rk(y - .021)) - .004, y - .021), (float(Rk(y)) + .0095, y - .018), (float(Rk(y)) + .0095, y + .018), (float(Rk(y + .021)) - .004, y + .021)], ax(0), 'keg', HOOP, 'iron', segs=16, soft=(1, 2), paint=lambda v: mix(v, '#7a4a30', np.clip(nz(v, 33) * 2.4 - 1.5, 0, .6)))
        for a in (120, 180, 240): u = np.radians(a); d_ = np.array([np.sin(u), 0, np.cos(u)]); turned(m, 'rivet', [(.0095, 0), (.0075, .0055), (0, .0075)], ax(y) + d_ * (float(Rk(y)) + .0085), 'keg', '#6c6a72', 'iron', np.column_stack([np.cross(d_, [0, 1., 0]), d_, np.array([0, 1., 0])]), 5, soft=(1,))
    rg = np.array([[pt(a, float(Rk(y)) + dr + .005 * np.sin(3 * a + y * 30) * (dr > .005), y + .006 * np.sin(2 * a + 1)) for a in 2 * np.pi * np.arange(14) / 14] for y, dr in ((.800, .001), (.832, .019), (.869, .002))]); sheet(m, 'ragtop', rg, 'keg', TEAM, paint=cloth, loop=True, inner=ax(.835))
    u = np.radians(214); kd = np.array([np.sin(u), 0, np.cos(u)]); kc = ax(.832) + kd * .172; ks = np.cross([0, 1, 0], kd); turned(m, 'ragknot', [(0, -.022), (.020, -.010), (.022, .008), (0, .020)], kc, 'keg', TEAM, 'team', rotm((20, 34, 60)), 6, soft=(1, 2), paint=cloth)
    for a_, L_, tw in ((-.55, .150, .3), (.45, .110, -.4)): sheet(m, 'ragtail', [[kc + ks * (a_ * L_ * i / 3 + (j - .5) * (.022 + .014 * i / 3)) + np.array([0, -L_ * i / 3 * .9 - (i == 3) * .016 * j, 0]) + kd * (.010 + .022 * np.sin(i * 1.3 + tw) * (i > 0)) for j in (0, .5, 1)] for i in range(4)], 'keg', TEAM, paint=cloth, thick=.003)
    # shoulder straps, chest strap, brass plate
    for sd, s in (('L', 1), ('R', -1)):
        q = np.array([(.066, .500, -.115), (.082, .565, -.050), (.090, .570, .028), (.100, .515, .098), (.122, .448, .102), (.158, .398, .050), (.156, .372, -.030), (.112, .368, -.110)]) * [s, 1, 1]; c = np.array([.062 * s, .450, -.005]); d_ = c - q; p_ = hug(b, q, d_, .003); cord(m, 'strap', spline(p_, 9), .0068, 'chest', '#3a2114', k=4, up=spline(-d_, 9), flat=2.7, paint=leath)
    q = hug(b, [(x, .470, .4) for x in np.linspace(-.100, .100, 6)], off=.003); cord(m, 'strap', q, .0062, 'chest', '#3a2114', k=4, flat=2.5, paint=leath); brick(m, 'plate', hug(b, [(0, .470, .4)], off=.008)[0], (.021, .017, .006), 'chest', BRASS, 'gold', rotm((-18, 0, 0)), taper=.9)

    # the fuse: already lit
    fz = spline(np.array([(0, .852, -.270), (.014, .888, -.276), (-.007, .926, -.262), (.001, .962, -.251)]), 7); cord(m, 'fuse', fz, [.0165, .0155, .0145, .0135], 'fuse', ROPE, k=5, paint=lambda v: (v.col.__imul__((.66 + .5 * (np.sin(v.y * 330 + np.arctan2(v.x, v.z - KZ) * 1.0) > 0))[:, None]), mix(v, '#1a1010', np.clip((v.y - .943) * 60, 0, 1))))
    turned(m, 'collar', [(.034, 0), (.029, .013), (.017, .017)], ax(.861), 'keg', HOOP, 'iron', segs=8, soft=(1,)); F0 = np.array([0, .984, -.249]); turned(m, 'ember', [(0, -.026), (.022, -.010), (.021, .012), (0, .040)], F0, 'fuse', '#ffd98a', 'glow', segs=6, soft=(1, 2))
    for a, e_, L_ in ((10, 25, .046), (85, 50, .042), (150, 15, .050), (215, 45, .044), (290, 20, .046), (0, 88, .046)): u, w = np.radians([a, e_]); d_ = np.array([np.sin(u) * np.cos(w), np.sin(w), np.cos(u) * np.cos(w)]); spike(m, 'spark', [(*(F0 + d_ * .010), .0135), (*(F0 + d_ * .026), .0095), (*(F0 + d_ * L_), .001)], 'fuse', '#ffa326', 'glow', k=3, up=(.3, .5, .8))
    return fire(m, {'claw': 16})

def leath(v): v.col[:] *= (.70 + .5 * nz(v, 30))[:, None]; mix(v, '#8a5c36', np.clip(v.cur * 1.2, 0, .5))
