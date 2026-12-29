"""Korrigan, Vex of the Undergutter: half goblin, half rat, entirely king. Tooth crown over a torn ear, a cloak three sizes too grand, two kitchen knives, two courtiers."""
from sculpt import *
from extra import *

SK, PINK, HAIR, PLUM, MOSS, ERM, BRS, WOOD, LINEN = '#8b845c', '#8d5f52', '#2b2720', '#4f2c3b', '#4a5232', '#a89c86', '#8e7138', '#4a3222', '#8d8268'
HC, HK = np.array([0, 1.475, .35]), 1.22
hd = lambda x, y, z: tuple(HC + HK * np.array([x, y, z]))
EL, ER = (.064, .047, .098), (-.066, .036, .106)                    # one big eye, one small
G = np.array([.468, .715, .30])                                   # fist centre, handle runs along +Z
TAIL = [(0, .74, -.24), (0, .55, -.46), (0, .34, -.7), (.03, .2, -.97), (.13, .17, -1.24), (.31, .24, -1.46), (.53, .37, -1.55), (.70, .56, -1.47), (.76, .76, -1.33)]

def make():
    B = {
        'root': (None, (0, 0, 0)), 'hips': ('root', (0, .74, -.13)), 'spine': ('hips', (0, .92, -.16)), 'chest': ('spine', (0, 1.13, -.12)), 'neck': ('chest', (0, 1.34, .08)), 'head': ('neck', (0, 1.4, .24)),
        'jaw': ('head', hd(0, -.055, .03)), 'snout': ('head', hd(0, -.02, .22)), 'lid.L': ('head', hd(*EL)), 'lid.R': ('head', hd(*ER)), 'brow.L': ('head', hd(.06, .1, .12)), 'brow.R': ('head', hd(-.055, .065, .14)),
        'ear*': ('head', hd(.1, .07, -.02)), 'earB*': ('ear*', hd(.24, .24, -.05)), 'crown': ('head', hd(-.03, .115, -.03)),
        'clav*': ('chest', (.09, 1.29, 0)), 'armU*': ('clav*', (.24, 1.25, .05)), 'armL*': ('armU*', (.4, .99, .04)), 'hand*': ('armL*', (.475, .78, .27)), 'knife*': ('hand*', tuple(G)),
        'legU*': ('hips', (.13, .72, -.12)), 'legL*': ('legU*', (.23, .43, .12)), 'foot*': ('legL*', (.2, .11, -.06)),
        **{f'tail{i + 1}': (f'tail{i}' if i else 'hips', TAIL[i]) for i in range(7)},
        'cape1': ('chest', (0, 1.2, -.44)), 'cape2': ('cape1', (0, .72, -.68)), 'cape3': ('cape2', (0, .32, -.88)),
        'capeS1*': ('chest', (.34, 1.12, -.2)), 'capeS2*': ('capeS1*', (.46, .66, -.3)), 'capeS3*': ('capeS2*', (.54, .3, -.38)),
        'ratS': ('chest', (.365, 1.43, -.03)), 'ratSh': ('ratS', (.375, 1.60, -.01)), 'ratSt': ('ratS', (.355, 1.46, -.1)), 'ratP': ('capeS1.R', (-.53, .76, -.25)), 'ratPh': ('ratP', (-.545, .92, -.24)),
        'watch': ('hips', (-.065, .79, .075)), 'keys': ('hips', (.085, .79, .08)), 'shoe': ('hips', (-.185, .79, -.01)),
    }
    m = Model('korrigan', B, 1.8, bounds=((-1.0, -.06, -1.95), (1.0, 2.1, 1.35)), info={'springs': [
        {'bones': ['cape1', 'cape2', 'cape3'], 'stiff': .1, 'grav': 5, 'wind': .5}, {'bones': ['capeS1.L', 'capeS2.L', 'capeS3.L'], 'stiff': .12, 'grav': 5, 'wind': .5}, {'bones': ['capeS2.R', 'capeS3.R'], 'stiff': .12, 'grav': 5, 'wind': .5},
        {'bones': ['tail3', 'tail4', 'tail5', 'tail6', 'tail7'], 'stiff': .15, 'grav': 1.2, 'wind': .15}, {'bones': ['ear.L', 'earB.L'], 'stiff': .32, 'grav': 1, 'wind': .1}, {'bones': ['ear.R', 'earB.R'], 'stiff': .28, 'grav': 1, 'wind': .1},
        {'bones': ['watch'], 'hang': .85, 'stiff': .1, 'grav': 4, 'wind': .1}, {'bones': ['keys'], 'hang': .85, 'stiff': .1, 'grav': 4, 'wind': .1}, {'bones': ['shoe'], 'hang': .85, 'stiff': .1, 'grav': 4, 'wind': .1}],
        'tip': {'knife.L': [.52, .66, 1.12], 'knife.R': [-.55, .6, .95]}, 'mouth': list(hd(.015, -.07, .36))})
    mix = lambda v, c, w: v.col.__setitem__(slice(None), fade(v.col, lin(c), w))

    # ================================================================ skin
    def skin(v):
        n = nz(v, 11); v.col[:] *= (.78 + .42 * n)[:, None]; mix(v, '#56502f', np.clip(nz(v, 27, 5) * 2.2 - 1.35, 0, 1) * .6); mix(v, '#4d4a2e', np.clip(v.nrm[:, 1] * .5 + .05, 0, .4)); mix(v, PINK, np.clip(v.cur * .9, 0, .3))
    def pinkskin(v): skin(v); mix(v, PINK, np.full(len(v.x), .35)); mix(v, '#4a3a2a', np.clip((.045 - v.y) * 14, 0, .75))
    def face(v):
        q = (v.pos - HC) / HK; x, y, z = q.T; g = lambda c, r: np.exp(-(((q - np.array(c)) / r) ** 2).sum(1)); skin(v)
        mix(v, PINK, np.clip((z - .22) * 5, 0, .7)); mix(v, '#5b3f3a', .8 * g((EL[0], EL[1] - .01, .12), .062) + .85 * g((ER[0], ER[1], .125), .045)); mix(v, '#a06a50', .45 * g((.09, -.03, .1), .045) + .45 * g((-.09, -.03, .1), .045))
        mix(v, '#3c3524', np.clip((y - .075) * 14, 0, .8) * (z < .1)); mix(v, '#2a1416', np.clip(-v.cur * 2.4 - .25, 0, .9) * (y < .03) * (y > -.1) * (np.abs(x) > .025)); mix(v, '#4a4128', np.clip((v.nrm[:, 1] - .55) * 2, 0, .55) * (z > .1) * (np.abs(x) < .04))
    b = m.part('neck', h=.042, mat='skin', col=SK, k=.06, paint=skin); b.capsule((0, 1.24, -.02), (0, 1.4, .24), .095, .085, bone='neck'); b.sphere((0, 1.22, -.04), .1, bone='chest')

    # ================================================================ head
    H = m.part('head', h=.0188, mat='skin', col=SK, bone='head', k=.035, paint=face); F = Frame(H, HC, k=HK)
    F.ellipsoid((0, .025, -.035), (.122, .112, .13)); F.ellipsoid((0, .055, .055), (.1, .042, .058)); F.ellipsoid((.08, -.03, .062), (.06, .05, .066), mirror=True)
    F.tube([(0, -.008, .05, .09), (.004, -.02, .15, .068), (.02, -.028, .25, .05), (.012, -.024, .33, .04), (.016, -.016, .372, .028)], n=16); F.ellipsoid((.012, .024, .2), (.026, .022, .048), rot=(8, 0, 0), k=.02)
    F.capsule((.016, .088, .12), (.112, .102, .062), .017, .021, k=.02); F.capsule((-.012, .066, .135), (-.106, .058, .08), .022, .018, k=.02)
    F.ellipsoid((EL[0], EL[1], .122), (.05, .047, .04), op='sub', k=.012); F.ellipsoid((ER[0], ER[1], .13), (.031, .027, .03), op='sub', k=.012)
    grin = np.array([(.03, -.069, .335), (.05, -.075, .25), (.073, -.076, .17), (.105, -.052, .105), (.128, -.014, .07), (.13, .014, .05)])
    F.tube(np.column_stack([grin, [.008, .011, .014, .015, .013, .006]]), op='sub', k=.01, mirror=True, n=14)
    P = m.part('pads', h=.0158, mat='skin', col='#8a6a55', bone='snout', k=.02, paint=face); F = Frame(P, HC, k=HK)
    for s in (1, -1): F.ellipsoid((.014 + .029 * s, -.038, .335), (.032, .027, .046)); F.ellipsoid((.014 + .02 * s, -.03, .372), (.022, .022, .022))
    N = m.part('nose', h=.0125, mat='flesh', col='#854a46', bone='snout', k=.01); F = Frame(N, HC, k=HK); F.ellipsoid((.016, -.001, .397), (.03, .024, .026)); [F.ellipsoid((.016 + .015 * s, -.007, .42), (.0085, .008, .012), op='sub', k=.004) for s in (1, -1)]
    J = m.part('jawm', h=.0213, mat='skin', col=SK, bone='jaw', k=.03, paint=face); F = Frame(J, HC, k=HK); F.tube([(0, -.09, .0, .052), (.006, -.112, .12, .042), (.014, -.106, .23, .03), (.018, -.096, .3, .02)], n=12); F.capsule((.074, -.075, .03), (.03, -.106, .19), .03, .022, mirror=True)
    mo = m.part('mouth', h=.025, mat='flesh', col='#240b0e', bone='head', k=.01); F = Frame(mo, HC, k=HK); F.tube([(0, -.066, .06, .05), (.012, -.07, .2, .036), (.014, -.066, .31, .024)]); Frame(m.part('tongue', h=.017, mat='flesh', col='#8f4149', bone='jaw'), HC, k=HK).ellipsoid((.012, -.079, .19), (.022, .012, .1))
    # teeth: a long row of small ones, then the two he is proud of
    T = m.part('teeth', h=.0122, mat='skin', col='#b3a47a', noAO=True, paint=lambda v: v.col.__imul__((.62 + .6 * nz(v, 60))[:, None])); F = Frame(T, HC, k=HK); C = spline(grin, 26)
    for i in range(2, 23, 4):
        for s in (1, -1): x, y, z = C[i + (s > 0)]; w = 1.05 - i * .017; F.cone((x * s * .985 + .011 * (z > .2), y + .007, z + .001), .0025, .013 * w, .0185 * w, rnd=.002, bone='head', rot=(0, 0, 6 * s)); x, y, z = C[i + 2 + (s < 0)]; F.cone((x * s * .96 + .011 * (z > .2), y - .009, z - .001), .0115 * w, .002, .015 * w, rnd=.002, bone='jaw')
    bk = m.part('buck', h=.0102, mat='skin', col='#b5a062', bone='snout', noAO=True, paint=lambda v: (mix(v, '#6d5426', np.clip((v.y - hd(0, -.062, 0)[1]) * 26, 0, .8)), v.col.__imul__((.75 + .4 * nz(v, 50))[:, None]))); F = Frame(bk, HC, k=HK)
    F.box((.0, -.088, .372), (.0142, .038, .0085), rnd=.006, rot=(-7, 0, 5)); F.box((.031, -.08, .37), (.0142, .031, .0085), rnd=.006, rot=(-7, 0, -8)); F.box((.045, -.115, .372), (.012, .01, .02), rot=(0, 0, 35), op='sub')
    # eyes
    d = dict(noAO=True)
    def eyep(v):
        q = (v.pos - HC) / HK; big = q[:, 0] > 0; c = np.where(big[:, None], np.array(EL), np.array(ER)); r = np.linalg.norm((q - c)[:, :2], axis=1) / np.where(big, .047, .028); mix(v, '#a8564a', np.clip((r - .55) * 1.6, 0, .75) * (.4 + .8 * nz(v, 90)))
    e = m.part('eyes', h=.0122, mat='eye', col='#c9bd84', bone='head', paint=eyep, **d); F = Frame(e, HC, k=HK); F.sphere(EL, .047); F.sphere(ER, .0285)
    for nm, hh, mt, c, rL, rR, out in (('iris', .0061, 'eye', '#a3b32c', .0185, .0145, 0), ('pupil', .0044, 'eye', '#0b0906', .0074, .0078, .0024)):
        F = Frame(m.part(nm, h=hh, mat=mt, col=c, bone='head', em=.9 if nm == 'iris' else None, **d), HC, k=HK)
        F.ellipsoid((EL[0] - .004, EL[1] - .004, EL[2] + .0445 + out), (rL, rL, .0052)); F.ellipsoid((ER[0] + .003, ER[1] - .001, ER[2] + .026 + out), (rR, rR, .0048))
    F = Frame(m.part('glint', h=.0036, mat='glow', col='#cfd6c0', bone='head', **d), HC, k=HK); F.sphere((EL[0] + .008, EL[1] + .01, EL[2] + .0488), .0034); F.sphere((ER[0] + .008, ER[1] + .006, ER[2] + .0288), .0024)
    for sd, c, r, cut, at, bag, bt in (('L', EL, .053, (.1, -1, .28), .024, (-.1, 1, .16), -.03), ('R', ER, .034, (-.32, -1, .12), .003, (.05, 1, .1), -.0135)):
        ld = m.part('lid' + sd, h=.0108, mat='skin', col='#7a6a48', bone='lid.' + sd, **d); F = Frame(ld, HC, k=HK)
        with ld.group(): F.sphere(c, r); F.plane(cut, (c[0], c[1] + at, c[2]), op='clip')
        lb = m.part('bag' + sd, h=.0112, mat='skin', col='#705244', bone='head', **d); F = Frame(lb, HC, k=HK)
        with lb.group(): F.sphere((c[0], c[1] - .001, c[2]), r * .985); F.plane(bag, (c[0], c[1] + bt, c[2]), op='clip')
    br = m.part('brows', h=.0138, mat='hair', col=HAIR, disp=('strands', .004, 70), k=.006, **d); F = Frame(br, HC, k=HK)
    F.tube([(.018, .102, .13, .009), (.055, .126, .122, .0145), (.1, .124, .09, .012), (.15, .135, .04, .003)], bone='brow.L'); F.tube([(-.008, .054, .158, .009), (-.045, .062, .152, .0145), (-.092, .064, .115, .012), (-.142, .082, .06, .003)], bone='brow.R')
    wh = m.part('whiskers', h=.0067, mat='bone', col='#8f836a', bone='snout', **d); F = Frame(wh, HC, k=HK)
    for s in (1, -1): [F.tube([(.014 + .05 * s, -.032 + .012 * i, .345, .0056), (.014 + .12 * s, -.022 + .035 * i, .352 + .006 * i, .0046), (.014 + (.19 - .02 * i) * s, -.07 + .07 * i, .33, .003)], n=10) for i in (0, 2)]
    # greasy hair, side whiskers, chin tuft
    hr = m.part('hair', h=.027, mat='hair', col=HAIR, k=.02, disp=('strands', .009, 30), paint=lambda v: mix(v, '#55492f', np.clip(nz(v, 34) * 2 - 1.1, 0, .7))); F = Frame(hr, HC, k=HK); F.ellipsoid((0, .07, -.07), (.092, .068, .088), bone='head')
    for i, x in enumerate((-.07, -.045, -.018, .012, .04, .068)): F.tube([(x, .11, -.06, .024), (x * 1.4, .1, -.145, .021), (x * 1.8, .02 - .02 * (i % 2), -.2, .015), (x * 2.1, -.05, -.21 - .02 * (i % 3), .003)], bone='head', n=9)
    for s in (1, -1): [F.tube([(.098 * s, -.02 - .026 * i, .035 - .008 * i, .02), (.142 * s, -.034 - .032 * i, -.012, .015), (.182 * s, -.05 - .045 * i, -.05, .003)], bone='head', n=7) for i in range(3)]
    for i, x in enumerate((-.012, .012, .03)): F.tube([(.012 + x * .6, -.12, .27, .012), (.012 + x, -.155, .285, .009), (.018 + x * 1.5, -.2 - .012 * (i == 1), .27, .0025)], bone='jaw', n=7)

    # ================================================================ ears
    def ear(sd, s, dr, fc, torn):
        base = np.array(hd(.092 * s, .072, -.025)); Y = unit(dr); Z = unit(np.asarray(fc, float) - Y * (np.asarray(fc, float) @ Y)); X = np.cross(Y, Z); R = np.column_stack([X, Y, Z])
        def pnt(v):
            q = ((v.pos - base) @ R) / HK; inn = np.clip((v.nrm @ Z) * 3 - .2, 0, 1) * np.clip(q[:, 1] * 14 - .3, 0, 1); skin(v); mix(v, '#6d463d', inn * .85); a = np.arctan2(q[:, 0], q[:, 1] + .06)
            vein = np.clip(1 - np.abs(np.sin(a * 13 + 2.2 * np.sin(q[:, 1] * 24))) / .2, 0, 1); mix(v, '#4f2426', vein * inn * .7); mix(v, '#5f5636', np.clip((np.abs(q[:, 0]) - .075) * 26, 0, .6)); mix(v, '#6e4a3c', np.clip((q[:, 1] - .3) * 7, 0, .6))
        E = m.part('ear' + sd, h=.0264, mat='skin', col=SK, k=.03, paint=pnt); F = Frame(E, base, R, HK)
        F.ellipsoid((0, .18, 0), (.118, .185, .04)); F.tube([(0, .27, -.004, .062), (.012 * s, .36, -.014, .034), (.045 * s, .445, -.035, .005)], n=10); F.capsule((0, -.03, -.005), (0, .08, -.004), .04, .052)
        F.ellipsoid((0, .19, .044), (.096, .165, .047), op='sub', k=.018); F.tube([(-.028 * s, .02, .018, .016), (-.04 * s, .12, .004, .013), (-.012 * s, .22, -.006, .005)], k=.012, n=8)
        if torn: F.extrude([(.19 * s, .36), (.19 * s, .17), (-.005 * s, .215)][::int(s)], .09, op='sub', k=0); F.sphere((-.115 * s, .29, 0), .036, op='sub', k=0); F.sphere((.02 * s, .455, -.03), .038, op='sub', k=0); F.sphere((.105 * s, .085, 0), .024, op='sub', k=0)
        for y, bn in ((.02, 'ear.'), (.12, 'ear.'), (.3, 'earB.'), (.42, 'earB.')): guide(E, base + R @ (HK * np.array([0, y, 0])), bn + sd, k=.16)
        return lambda x, y, z: base + R @ (HK * np.array([x * s, y, z]))
    eL = ear('L', 1, (.7, .72, -.16), (.05, .42, .9), False); eR = ear('R', -1, (-.88, .46, -.14), (.05, .5, .85), True)
    rg = m.part('earrings', h=.0135, mat='gold', col=BRS, bone='ear.L'); [hoop(rg, eL(.108 - .004 * i, .075 + .062 * i, .0), .034 - .006 * i, .0085, M=rotm((90, 25 + 20 * i, 0)), rigid=True) for i in range(2)]

    # ================================================================ crown: other people's teeth
    CR = rotm((8, 0, 21)); C0 = np.array(hd(-.044, .126, -.028)); cb = m.part('crownband', h=.0215, mat='gold', col='#8a6c34', bone='crown', rigid=True, paint=lambda v: (oldgold(v), mix(v, '#3f5a3a', np.clip(nz(v, 40) * 2 - 1.1, 0, .7)))); F = Frame(cb, C0, CR, HK)
    F.torus((0, -.004, 0), .114, .0105); F.torus((0, .024, 0), .117, .0095); F.cone((0, .01, 0), .1145, .117, .014, shell=.018)
    ct = m.part('crownteeth', h=.0184, mat='skin', col='#b8a87c', bone='crown', k=.008, paint=lambda v: (v.col.__imul__((.66 + .55 * nz(v, 34))[:, None]), mix(v, '#5a4420', np.clip(.8 - ((v.pos - C0) @ CR)[:, 1] * 15, 0, .8)))); cg = m.part('goldtooth', h=.0155, mat='gold', col='#c79a3a', bone='crown', rigid=True)
    kinds = [('tusk', .165, .024, '#b8ac8c'), ('peg', .07, .02, '#94804f'), ('shark', .105, .034, '#aba186'), ('fang', .12, .019, '#b8ab86'), ('molar', .1, .024, '#a08a55'), ('fang', .085, .021, '#86744a'), ('tusk', .14, .021, '#a8935c'), ('gold', .075, .021, '#c79a3a'), ('fang', .13, .02, '#b5ab8a'), ('shark', .085, .031, '#8f7d55'), ('molar', .085, .022, '#b0a482'), ('peg', .09, .018, '#a5925a')]
    for i, (kd, hh, w, c) in enumerate(kinds):
        a = np.radians(20 + i * 30); Q = CR @ rotm((0, np.degrees(a), 0)) @ rotm((7 + 5 * (i % 3), 0, (-9, 5, 11, -4)[i % 4])); F = Frame(cg if kd == 'gold' else ct, C0 + CR @ (HK * np.array([.116 * np.sin(a), .012, .116 * np.cos(a)])), Q, HK); o = dict(col=c)
        if kd == 'tusk': F.tube([(0, -.02, .004, w), (0, hh * .42, .026, w * .88), (0, hh * .8, .02, w * .52), (0, hh, -.006, .003)], n=10, **o)
        elif kd == 'fang': F.tube([(0, -.018, .003, w), (.003, hh * .5, .008, w * .74), (0, hh, -.006, .003)], n=8, **o)
        elif kd == 'shark': F.extrude([(-w, -.012), (w, -.012), (w * .75, hh * .3), (.004, hh), (-w * .75, hh * .35)], .012, bevel=.4, **o)
        elif kd == 'molar': F.box((0, .012, .002), (w, .03, w * .8), rnd=.011, **o); [F.tube([(s * w * .55, .03, 0, .0135), (s * w * .85, hh * .7, .004, .01), (s * w * .6, hh, 0, .003)], n=6, **o) for s in (1, -1)]
        else: F.box((0, hh * .42, .002), (w, hh * .55, .0125), taper=(.12, .1), rnd=.009, **o)
    F = Frame(m.part('crowngem', h=.014, mat='glow', col='#8fb83a', bone='crown', rigid=True, em=.5), C0, CR, HK); F.ellipsoid((.04, .012, .117), (.02, .024, .013), rot=(0, 19, 0)); Frame(cb, C0, CR, HK).torus((.039, .012, .114), .024, .0075, rot=(90, 19, 0))

    # ================================================================ cloak: heavy, moth-eaten, three sizes too big
    rnd = np.random.default_rng(5); FO = [(a + rnd.uniform(-4, 4), .85 + .5 * rnd.random(), rnd.uniform(-5, 5)) for a in np.linspace(67, 293, 11)]
    def core(s): return .35 + .23 * s, 1.16 - 1.16 * s, -.2 - .27 * s          # radius, height, axis z
    def form(p):
        p.ellipsoid((0, 1.2, -.18), (.32, .275, .265), bone=None, k=.1); p.ellipsoid((.2, 1.27, -.03), (.175, .15, .18), bone=None, mirror=True, k=.08); p.capsule((0, 1.16, -.2), (0, 0, -.47), .35, .58, bone=None, k=.12)
        for a, w, sw in FO:
            q = []
            for s in (-.14, .1, .4, .7, 1.03): R, y, z = core(s); r = (.036 + .05 * np.clip(s, 0, 1)) * w; t = np.radians(a + sw * s); q.append(((R + .012) * np.sin(t), y, z + (R + .012) * np.cos(t), r))
            p.tube(q, bone=None, k=.045, n=14)
    def cuts(p, g=0, op='sub'):
        with p.group(op=op): p.capsule((0, 1.03, .37), (0, -.2, .5), .335 + g, .58 + g, bone=None, k=0); p.capsule((.27, 1.13, .15), (.52, .72, .38), .165 + g, .2 + g, bone=None, mirror=True, k=0)
    def guides(p, **o):
        for at, bn in (((0, 1.45, -.2), 'chest'), ((0, 1.36, -.42), 'chest'), ((0, .95, -.58), 'cape1'), ((0, .53, -.8), 'cape2'), ((0, .1, -.99), 'cape3')): guide(p, at, bn, k=.32, **o)
        for at, bn in (((.27, 1.33, -.06), 'clav*'), ((.42, .88, -.26), 'capeS1*'), ((.51, .47, -.35), 'capeS2*'), ((.57, .1, -.44), 'capeS3*')): guide(p, at, bn, k=.32, mirror=True, **o)
    holes = [(150, .56, .075), (158, .47, .045), (212, .58, .06), (118, .24, .06), (241, .5, .055), (152, .16, .05), (205, .14, .045), (262, .22, .055), (100, .6, .055), (228, .78, .05), (171, .8, .055)]
    bites = [(80, .08), (104, .06), (128, .11), (152, .07), (170, .13), (200, .08), (218, .12), (240, .07), (258, .11), (278, .07)]
    def moth(p):
        for a, s, r in holes: R, y, z = core(s); a = np.radians(a); p.ellipsoid(((R + .02) * np.sin(a), y, z + (R + .02) * np.cos(a)), (r, r * 1.25, r), bone=None, op='sub', k=0, disp=('lump', .012, 16))
        for a, r in bites: a = np.radians(a); p.ellipsoid((.62 * np.sin(a), .0, -.47 + .62 * np.cos(a)), (r, r * 1.5, r), bone=None, op='sub', k=0, disp=('lump', .02, 13))
    def cloakp(v):
        s = np.clip((1.16 - v.y) / 1.16, -.3, 1); cz = -.2 - .27 * s; o = np.column_stack([v.x, v.z - cz]); o /= np.linalg.norm(o, axis=1, keepdims=True) + 1e-6; inn = np.clip(-(v.nrm[:, 0] * o[:, 0] + v.nrm[:, 2] * o[:, 1]) * 4 - .3, 0, 1) * (v.nrm[:, 1] < .5)
        n, n2 = nz(v, 6), nz(v, 17, 3); v.col[:] *= (.62 + .6 * n)[:, None]; mix(v, '#6a444e', np.clip(v.nrm[:, 1] * 1.1 - .15, 0, .5) * (.4 + .6 * n2)); mix(v, '#2f1420', np.clip(-v.cur * 1.6, 0, .7)); mix(v, '#73525a', np.clip(v.cur * 1.3 - .1, 0, .4))
        mix(v, '#3a4026', np.clip((.46 - v.y) * 2.4 + (n2 - .5) * 1.5, 0, .92)); mix(v, '#23261a', np.clip((.1 - v.y) * 7, 0, .75)); mix(v, '#39421f', inn * .9); mix(v, '#1c2012', inn * np.clip((.55 - v.y) * 1.4, 0, .6))
    CK = m.part('cloak', h=.0502, mat='cloth', col=PLUM, paint=cloakp)
    with CK.group(shell=.03): form(CK)
    CK.plane((0, -1, 0), (0, .014, 0), op='clip', bone=None); cuts(CK); moth(CK); guides(CK)
    tr = m.part('braid', h=.035, mat='cloth', col='#a0833f', paint=lambda v: (v.col.__imul__((.8 + .3 * nz(v, 23))[:, None]), mix(v, '#454424', np.clip((.3 - v.y) * 2.4, 0, .7))))   # tarnished gold braid along every edge
    with tr.group(rnd=.013, shell=.05): form(tr)
    tr.plane((0, -1, 0), (0, .03, 0), op='clip', bone=None); cuts(tr); cuts(tr, .05, 'clip'); tr.plane((0, 1, 0), (0, 1.3, 0), op='clip', bone=None); [tr.sphere((x, y, .05), r, bone=None, op='sub') for x, y, r in ((.33, .32, .07), (-.36, .52, .06), (-.3, .2, .05))]; guides(tr)
    def back(a, y, off=.0):                                                                          # a point resting on the cloak
        s = (1.16 - y) / 1.16; R, _, z = core(np.clip(s, -.2, 1)); t = np.radians(a); D = np.array([np.sin(t), 0, np.cos(t)]); return hug(CK, [np.array([0, y, z]) + D * (R + .3)], -D, off)[0]
    # patches from three different curtains
    for nm, c, a, y, half, ro in (('patchA', '#7d6a42', 214, .84, (.095, .085), 14), ('patchB', '#4a5a3a', 137, .74, (.08, .1), -11), ('patchC', '#6a3a24', 188, .43, (.1, .075), 7)):
        pt = m.part(nm, h=.036, mat='cloth', col=c, paint=lambda v: (v.col.__imul__((.6 + .5 * nz(v, 15) + .22 * (np.sin(v.y * 95) > .3))[:, None]), mix(v, '#34391f', np.clip((.45 - v.y) * 1.8, 0, .7))))
        q = back(a, y); Rm = rotm((0, a, 0)) @ rotm((-12, 0, ro))
        with pt.group(rnd=.012, shell=.04): form(pt)
        pt._add('box', [*half, .16, 0, 0], q, R=Rm, op='clip', bone=None, rnd=.012); guides(pt)
        st = m.part(nm + 'St', h=.0148, mat='leather', col='#b9ab84');
        for i in range(4):
            sg = 1 if i % 2 else -1; lx, ly, dx, dy = (half[0] * sg, half[1] * (-.5, .55)[i // 2], .03, .009) if i < 4 else (0, half[1] * sg, .007, .03); L = [q + Rm @ np.array([lx + k * dx, ly + k * dy, .2]) for k in (-1, 0, 1)]; rope(st, hug(CK, L, -(Rm @ np.array([0, 0, 1.])), .017), [.008, .0115, .008], bone=None, n=5)
        guides(st)
    # his own coat of arms, sewn by himself: a crown with eyes and two teeth
    em = m.part('crest', h=.0192, mat='cloth', col='#9b8040', paint=lambda v: v.col.__imul__((.6 + .6 * nz(v, 28))[:, None])); pr = lambda L, off=.008: hug(CK, [(x, y, -1.3) for x, y in L], (0, 0, 1), off)
    zig = [(-.15, 1.03), (-.178, 1.1), (-.185, 1.2), (-.125, 1.13), (-.088, 1.1), (-.05, 1.17), (0, 1.27), (.045, 1.17), (.085, 1.1), (.12, 1.13), (.19, 1.22), (.175, 1.1), (.15, 1.03), (.07, 1.018), (0, 1.02), (-.08, 1.018), (-.15, 1.03)]
    rope(em, pr(zig), .0158, bone=None, n=44); rope(em, pr([(-.145, .985), (-.05, .972), (.05, .972), (.145, .985)]), .0142, bone=None, n=10)
    for s in (1, -1): rope(em, pr([(s * .078 + .03 * np.cos(t), .9 + .03 * np.sin(t)) for t in np.linspace(0, 6.4, 9)]), .0135, bone=None, n=12)
    [rope(em, pr([(x, .845), (x, .8), (x, y1)], .004), .0205, bone=None, n=4) for x, y1 in ((-.024, .752), (.024, .768))]; guides(em)

    # ================================================================ collar: ermine once, mostly
    cc, cf = np.array([0, 1.385, -.035]), np.array([0, -.57, .82]); cu = np.array([0, .82, .57])
    def ringp(a): a = np.radians(a); return cc + .275 * np.sin(a) * np.array([1., 0, 0]) + .245 * np.cos(a) * cf
    def ringo(a): return unit(ringp(a) - cc)
    def ermine(v):
        a = np.degrees(np.arctan2(v.x, (v.pos - cc) @ cf)) % 360; n = nz(v, 14); v.col[:] *= (.62 + .5 * n)[:, None]; mix(v, '#5b5138', np.clip(.8 - v.ao, 0, .8)); mix(v, '#6a5f40', np.clip(-v.nrm[:, 1] * .8 + .1, 0, .6)); mix(v, '#5a4a30', np.clip(nz(v, 22, 7) * 2.4 - 1.5, 0, .75))
        rep = (a > 205) & (a < 252); v.col[rep] = lin('#5d4128') * (.6 + .7 * n[rep])[:, None]
    co = m.part('collar', h=.0322, mat='fur', col=ERM, bone='chest', k=.05, disp=('strands', .013, 17), paint=ermine); A = np.linspace(17, 343, 23)
    co.tube([(*(ringp(a) + cu * .012 * np.sin(a * .11)), .088 * min(1, .45 + min(a - 17, 343 - a) / 38) + .008 * np.sin(a * .2)) for a in A], n=44)
    for i, a in enumerate(np.linspace(24, 336, 19)): p0, o = ringp(a), ringo(a); L = (.115, .14, .1)[i % 3]; co.capsule(p0 + o * .035 - cu * .01, p0 + o * L - cu * (.075 + .015 * (i % 2)), .056, .02)
    co.ellipsoid(cc + [0, .012, -.03], (.25, .1, .215), rot=(-35, 0, 0), col='#6d614a')
    sp = m.part('spots', h=.018, mat='fur', col='#17130f', bone='chest')
    for i, a in enumerate((32, 52, 74, 96, 120, 143, 166, 189, 262, 284, 307, 328)):
        o, p0 = ringo(a), ringp(a); f0 = (.25, 1.0, .55)[i % 3]; pts = [p0 + .19 * (np.cos(f) * cu + np.sin(f) * o) for f in (f0, f0 + .22, f0 + .46)]; rope(sp, hug(co, pts, [-(np.cos(f) * cu + np.sin(f) * o) for f in (f0, f0 + .22, f0 + .46)], .003), [.017, .014, .004], n=6)
    cs = m.part('collarStitch', h=.0148, mat='leather', col='#1f1a14', bone='chest')
    for a in (205, 252):
        for f in (-.35, .35, 1.05): pts = [ringp(a + k * 6) + .19 * (np.cos(f) * cu + np.sin(f) * ringo(a)) for k in (-1, 0, 1)]; rope(cs, hug(co, pts, -(np.cos(f) * cu + np.sin(f) * ringo(a)), .006), [.007, .01, .007], n=5)
    # brooch: the grating of a very small drain
    bh = m.part('brooch', h=.0155, mat='iron', col='#5a5450', bone='chest', rigid=True, paint=steel); Rb = rotm((-20, 0, 0)); F = Frame(bh, (0, 1.225, .232), Rb); F.torus((0, 0, 0), .058, .0125, rot=(90, 0, 0)); F.cyl((0, 0, -.012), .055, .008, rot=(90, 0, 0), col='#1c1a1a')
    [F.box((x, 0, .004), (.0075, .05 * np.sqrt(1 - (x / .056) ** 2), .009), rnd=.004) for x in (-.028, 0, .028)]; ch = m.part('chain', h=.0145, mat='gold', col=BRS, bone='chest', rigid=True); [hoop(ch, (s * (.07 + .03 * i), 1.232 + .014 * i, .222 - .012 * i), .017, .0068, M=rotm((90 * (i % 2), 30 * s, 20 * s))) for i in range(2) for s in (1, -1)]

    # ================================================================ clothes: a stolen waistcoat, somebody's sleeves, nobody's breeches
    def dirt(v): n = nz(v, 9); v.col[:] *= (.62 + .55 * n)[:, None]; mix(v, '#33301f', np.clip((.62 - v.y) * 1.2 + (n - .5) * .7, 0, .6))
    ve = m.part('vest', h=.046, mat='cloth', col=MOSS, k=.08, paint=lambda v: (dirt(v), mix(v, '#8a7a3e', ((np.abs(np.sin(np.arctan2(v.x, v.z + .14) * 9)) < .2) & (v.z > -.05)) * .5)))
    ve.ellipsoid((0, .8, -.12), (.175, .13, .145), bone='hips'); ve.ellipsoid((0, .95, -.12), (.165, .15, .14), bone='spine'); ve.ellipsoid((0, .9, -.03), (.145, .13, .125), bone='spine'); ve.ellipsoid((0, 1.14, -.08), (.2, .18, .165), bone='chest')
    bt = m.part('buttons', h=.0135, mat='gold', col=BRS, rigid=True); [bt.ellipsoid(tuple(hug(ve, [(.004 * (-1) ** i, y, .4)], (0, 0, -1), .006)[0]), (.024, .024, .012), bone=bn, col=c, mat=mt) for i, (y, bn, c, mt) in enumerate(((1.08, 'chest', BRS, 'gold'), (1.0, 'spine', '#a89a78', 'bone'), (.92, 'spine', '#7a6e66', 'steel')))]
    cv = m.part('cravat', h=.023, mat='cloth', col='#968b70', bone='chest', paint=dirt); cv.skirt((0, 1.19, .13), .03, .085, .1, folds=9, amp=.016, ez=.6, rot=(-14, 0, 0), k=0); cv.skirt((0, 1.14, .135), .025, .062, .1, folds=7, amp=.014, ez=.6, rot=(-12, 0, 6), k=0)
    sl = m.part('sleeves', h=.045, mat='cloth', col=LINEN, mirror=True, k=.04, paint=dirt); sl.sphere((.235, 1.25, .04), .1, bone='armU*'); sl.capsule((.25, 1.24, .05), (.375, 1.03, .045), .088, .074, bone='armU*');
    for a in range(0, 360, 60): u = np.radians(a); c = np.array([.38, 1.03, .045]); q = .062 * (np.cos(u) * np.array([.85, .52, 0]) + np.sin(u) * np.array([0, 0, 1.])); sl.capsule(c + q, c + q * 1.45 + np.array([.03, -.055 - .02 * (a % 120 > 0), 0]), .03, .012, bone='armU*')
    pn = m.part('breeches', h=.05, mat='cloth', col='#4a382a', k=.05, paint=dirt); pn.ellipsoid((0, .73, -.13), (.175, .12, .15), bone='hips'); pn.capsule((.12, .73, -.11), (.225, .46, .1), .118, .088, bone='legU*', mirror=True); pn.capsule((.228, .43, .115), (.215, .32, .05), .086, .084, bone='legL*', mirror=True)
    for a in range(0, 360, 72): u = np.radians(a); pn.capsule((.215 + .055 * np.sin(u), .33, .055 + .055 * np.cos(u)), (.212 + .078 * np.sin(u), .245 - .025 * (a % 120 > 0), .03 + .078 * np.cos(u)), .03, .012, bone='legL*', mirror=True)
    kn = m.part('kneepatch', h=.03, mat='leather', col='#6b5230', bone='legL.L', paint=dirt); kn.ellipsoid((.232, .45, .165), (.062, .07, .045), rot=(-20, 0, 6))

    # ================================================================ wiry limbs, big hands, longer feet
    L = m.part('limbs', h=.036, mat='skin', col=SK, mirror=True, k=.035, paint=skin); L.capsule((.39, 1.02, .04), (.4, .985, .04), .05, .05, bone='armU*'); L.capsule((.4, .985, .04), (.468, .8, .245), .05, .035, bone='armL*'); L.ellipsoid((.418, .945, .1), (.045, .07, .05), rot=(-42, 0, 0), bone='armL*'); L.capsule((.225, .36, .075), (.2, .12, -.05), .055, .038, bone='legL*'); L.ellipsoid((.216, .27, .0), (.045, .075, .05), bone='legL*')
    wr = m.part('wraps', h=.0235, mat='cloth', col='#857a5e', mirror=True, paint=dirt); ax0, ax1 = np.array([.425, .925, .11]), np.array([.466, .805, .24]); ad = unit(ax1 - ax0); xx = unit(np.cross(ad, [0, 0, 1.])); M0 = np.column_stack([xx, ad, np.cross(xx, ad)])
    for i, (u, r) in enumerate(((.18, .05), (.68, .044))): hoop(wr, ax0 + (ax1 - ax0) * u, r, .018, M=M0 @ rotm((12 * (-1) ** i, 0, 9)), bone='armL*')
    wr.tube([(.2, .16, -.03, .05), (.203, .19, -.02, .052)], bone='legL*', n=4); wr.tube([(.23, .17, .01, .013), (.262, .13, .02, .013), (.27, .075, .005, .009)], bone='legL*', n=6)
    ha = m.part('hands', h=.0204, mat='skin', col='#8c7355', mirror=True, bone='hand*', k=.018, paint=lambda v: (skin(v), mix(v, PINK, np.full(len(v.x), .22)))); ha.capsule((.478, .8, .255), (.496, .765, .285), .036, .046); ha.ellipsoid((.503, .74, .3), (.036, .06, .07))
    for i in range(4): z = .357 - .037 * i; ha.tube([(.51, .712, z, .021), (.5, .676, z + .002, .0205), (.463, .665, z + .003, .0175), (.432, .69, z + .002, .0155), (.436, .722, z, .012)], n=11); ha.sphere((.508, .694, z), .0235)
    ha.tube([(.497, .775, .33, .023), (.475, .772, .372, .02), (.443, .752, .378, .0165), (.43, .725, .372, .012)], n=9)
    hc = m.part('claws', h=.0148, mat='horn', col='#2b2118', mirror=True); [hc.tube([(.435, .715, .357 - .037 * i, .0095), (.444, .738, .357 - .037 * i, .007), (.46, .748, .357 - .037 * i, .002)], bone='hand*', n=5) for i in range(4)]
    f = m.part('feet', h=.0278, mat='skin', col='#87705a', mirror=True, bone='foot*', k=.03, paint=pinkskin); f.ellipsoid((.2, .055, -.085), (.044, .05, .06)); f.tube([(.2, .075, -.05, .047), (.208, .058, .06, .046), (.212, .046, .15, .056)], n=9)
    for dx, tx, tz in ((-.042, -.085, .27), (-.014, -.03, .315), (.016, .03, .318), (.044, .088, .275)): f.tube([(.212 + dx, .042, .15, .028), (.212 + (dx + tx) * .5, .046, .22, .0235), (.212 + tx, .026, tz, .019)], n=7); hc.tube([(.212 + tx, .032, tz + .005, .0135), (.212 + tx * 1.1, .026, tz + .04, .009), (.212 + tx * 1.16, .008, tz + .066, .002)], bone='foot*', n=6)

    # ================================================================ tail: bald, ringed, longer than he is
    tl = m.part('tail', h=.0276, mat='skin', col='#8a665a', paint=lambda v: (v.col.__imul__((.72 + .4 * nz(v, 16))[:, None]), mix(v, '#4b3430', np.clip(-v.cur * 2.2, 0, .8)), mix(v, '#6d5a44', np.clip(v.nrm[:, 1] * .55, 0, .5))))
    Q = spline(TAIL, 72); Q = np.vstack([Q, Q[-1:] + (Q[-1:] - Q[-2:-1]) * 1.6]); r = np.interp(np.linspace(0, 1, len(Q)), [0, .25, .6, .92, 1], [.066, .05, .034, .017, .006]) * np.where(np.arange(len(Q)) % 2, 1.1, .9); tl.tube(np.column_stack([Q, r]), n=len(Q) - 1, bone=None, k=0)
    for i in range(7): a, c = np.array(TAIL[i]), np.array(TAIL[i + 1]); guide(tl, (a + c) / 2, f'tail{i + 1}', k=.18)
    guide(tl, TAIL[8], 'tail7', k=.18)

    # ================================================================ belt of stolen treasures
    be = m.part('belt', h=.033, mat='leather', col='#3d2a1c', bone='hips', rigid=True); be.cyl((0, .8, -.1), .192, .028, ez=.9, rnd=.012); bu = m.part('buckle', h=.017, mat='gold', col=BRS, bone='hips', rigid=True, paint=oldgold); bu.torus((.012, .8, .078), .034, .0085, rot=(90, 0, 0), ez=.8); bu.box((.012, .8, .08), (.006, .03, .006))
    w = m.part('watch', h=.0148, mat='gold', col='#b08c40', bone='watch', rigid=True, paint=oldgold); WC = np.array([-.068, .655, .115]); w.cyl(WC, .052, .014, rot=(90, 0, 0), rnd=.007); w.torus(WC + [0, 0, .012], .046, .009, rot=(90, 0, 0)); w.cyl(WC + [0, .06, 0], .012, .012); [hoop(w, (-.066, .738 + .021 * i, .106 - .009 * i), .012, .0058, M=rotm((90 * (i % 2), 40, 0))) for i in range(3)]
    dl = m.part('dial', h=.0112, mat='bone', col='#b5aa8c', bone='watch', rigid=True, noAO=True, paint=lambda v: v.col.__setitem__(slice(None), np.where((np.abs((np.degrees(np.arctan2(v.x - WC[0], v.y - WC[1])) % 60) - 30) > 24)[:, None] & (np.hypot(v.x - WC[0], v.y - WC[1]) > .029)[:, None], lin('#2a2218'), v.col))); dl.cyl(WC + [0, 0, .014], .042, .006, rot=(90, 0, 0), rnd=.002)
    dh = m.part('watchhands', h=.0072, mat='void', col='#15110d', bone='watch', rigid=True, noAO=True); dh.capsule(WC + [0, 0, .023], WC + [.012, .026, .023], .0042); dh.capsule(WC + [0, 0, .023], WC + [-.02, .008, .023], .0046)
    k_ = m.part('keyring', h=.013, mat='iron', col='#6a625c', bone='keys', rigid=True, paint=steel); KC = np.array([.088, .74, .108]); hoop(k_, KC, .036, .0068, M=rotm((90, 0, 0)))
    for i, (a, LL, c) in enumerate(((-24, .12, '#6a625c'), (4, .15, '#8e7138'), (30, .1, '#5a4a40'))): F = Frame(k_, KC + [.03 * np.sin(np.radians(a)), -.036, .004 * i], rotm((0, 25 * (i - 1), a))); F.torus((0, -.014, 0), .015, .0062, rot=(90, 0, 0), col=c); F.capsule((0, -.028, 0), (0, -LL, 0), .0068, col=c); F.box((.013, -LL + .012, 0), (.013, .012, .006), col=c, rnd=.003)
    sn = m.part('spoon', h=.0138, mat='steel', col='#8d8a86', bone='hips', rigid=True, paint=steel); sn.tube([(.158, .9, .06, .013), (.166, .82, .085, .008), (.176, .72, .098, .0075), (.182, .69, .1, .009)], flat=1.5, n=12);
    with sn.group(): sn.ellipsoid((.186, .648, .102), (.032, .046, .016)); sn.ellipsoid((.186, .648, .115), (.024, .037, .014), op='sub')
    so = m.part('shoe', h=.0142, mat='leather', col='#8a2a2a', bone='shoe', rigid=True, paint=lambda v: v.col.__imul__((.6 + .55 * nz(v, 30))[:, None])); F = Frame(so, (-.195, .64, .045), rotm((62, -14, 0)), 1.15)
    with so.group(): F.ellipsoid((0, .018, .038), (.028, .024, .04), k=.02); F.ellipsoid((0, .022, -.022), (.024, .03, .03), k=.02); F.ellipsoid((0, .045, -.014), (.0165, .03, .034), op='sub', k=.004); F.plane((0, -1, 0), (0, .004, 0), op='clip', k=0)
    F.tube([(.025, .034, .0, .0065), (0, .056, .004, .0065), (-.025, .034, .0, .0065)], n=8); so.tube([(-.19, .79, .0, .0065), (-.194, .73, .04, .0065), (-.196, .69, .055, .0065)], n=6, col='#4a3a26'); F.sphere((.026, .036, .002), .0095, mat='gold', col=BRS)
    bo = m.part('bottle', h=.0185, mat='crystal', col='#5f7a26', bone='hips', rigid=True, em=.75); bo.revolve([(0, -.075), (.04, -.072), (.046, -.05), (.046, .0), (.036, .03), (.017, .05), (.016, .085), (0, .085)], at=(.225, .705, .02), rot=(-8, 0, -10)); ck = m.part('cork', h=.016, mat='wood', col='#7a5a38', bone='hips', rigid=True); ck.cyl((.241, .8, .008), .016, .018, rot=(-8, 0, -10)); ck.torus((.232, .752, .013), .025, .0075, rot=(-8, 0, -10), mat='leather', col='#3d2a1c')

    # ================================================================ the cutlery
    RK = {1: rotm((0, 0, 32)) @ rotm((0, -90, 0)), -1: rotm((0, 0, -30)) @ rotm((0, -90, 0))}
    def blade(s, edge):
        def pnt(v):
            q = (v.pos - G * [s, 1, 1]) @ RK[s]; x, y = q[:, 0], q[:, 1]; n, n2 = nz(v, 15, 2), nz(v, 41, 6); v.col[:] = v.col * np.array([.66, 1.0, 1.6]) * (.74 + .4 * n)[:, None]; ru = np.clip(nz(v, 9, 1) * 3.4 - 2.05 + n2 * .55, 0, .95); mix(v, '#70401f', ru); mix(v, '#3a2216', np.clip(nz(v, 13, 9) * 3.2 - 2.3, 0, .85))
            e = np.clip((edge(x) + .05 - y) * 42, 0, 1); mix(v, '#8fa3b8', e * (.6 + .4 * n2)); g = np.clip((edge(x) + .085 - y + .05 * np.sin(x * 47) + .03 * np.sin(x * 101)) * 26, 0, 1) * np.clip(np.sin(x * 21 + 2) * 1.6 - .2, 0, 1); mix(v, '#6f8a26', g * .85); v.em[:] += g * .42
        return pnt
    chef = [(.095, .036), (.3, .046), (.52, .046), (.7, .026), (.84, -.012), (.93, -.06), (.86, -.095), (.74, -.132), (.58, -.162), (.4, -.178), (.22, -.18), (.115, -.17), (.1, -.13), (.095, -.03)]
    clv = [(.095, .036), (.13, .062), (.4, .072), (.64, .078), (.675, .05), (.69, -.1), (.685, -.215), (.62, -.248), (.38, -.252), (.17, -.238), (.115, -.2), (.1, -.1)]
    def cedge(x): return np.interp(x, [.1, .22, .4, .58, .74, .86, .93], [-.17, -.18, -.178, -.162, -.132, -.095, -.06])
    kL = m.part('chefknife', h=.0242, mat='steel', col='#6c6a68', bone='knife.L', rigid=True, paint=blade(1, cedge)); F = Frame(kL, G, RK[1]); F.extrude(chef, .0165, bevel=.16)
    [F.cyl((x, cedge(x) + dy, 0), r, .06, rot=(90, 0, 0), op='sub') for x, dy, r in ((.33, -.012, .03), (.62, -.008, .022), (.69, -.01, .018))]
    kR = m.part('cleaver', h=.0252, mat='steel', col='#666462', bone='knife.R', rigid=True, paint=blade(-1, lambda x: np.interp(x, [.1, .17, .62, .69], [-.2, -.24, -.25, -.215]))); F = Frame(kR, G * [-1, 1, 1], RK[-1]); F.extrude(clv, .018, bevel=.16)
    F.cyl((.605, .012, 0), .03, .06, rot=(90, 0, 0), op='sub'); [F.cyl((x, y, 0), r, .06, rot=(90, 0, 0), op='sub') for x, y, r in ((.3, -.262, .034), (.46, -.262, .022), (.7, -.02, .02), (.52, -.268, .03))]
    kh = m.part('handles', h=.0235, mat='wood', col=WOOD, rigid=True)
    for s, bn in ((1, 'knife.L'), (-1, 'knife.R')):
        F = Frame(kh, G * [s, 1, 1], RK[s]); F.tube([(-.175, -.012, 0, .031), (-.12, .0, 0, .026), (0, .004, 0, .026), (.085, .004, 0, .029)], n=12, bone=bn); F.box((.092, .0, 0), (.014, .042, .026), rnd=.008, bone=bn, mat='gold', col='#7d6331'); F.torus((-.19, -.014, 0), .017, .0085, rot=(90, 0, 0), bone=bn, mat='iron', col='#5a5450'); [F.sphere((x, .005, z), .0125, bone=bn, mat='gold', col=BRS) for x in (-.14, .07) for z in (.021, -.021)]
    rw = m.part('ragwrap', h=.021, mat='cloth', col='#857a5e', bone='knife.L', rigid=True, paint=dirt); F = Frame(rw, G, RK[1]); [F.torus((x, 0, 0), .025, .0115, rot=(0, 0, 90 + t)) for x, t in ((-.135, 10), (-.112, -12), (-.09, 8))]; F.tube([(-.13, -.03, .01, .012), (-.15, -.09, .02, .011), (-.19, -.15, .015, .007)], n=8)

    # ================================================================ courtiers
    def rat(n, at, yaw, k, b, bh, tail, fur, bt=None):
        at = np.asarray(at, float); R = rotm((0, yaw, 0))
        def fp(v): q = ((v.pos - at) @ R) / k; h_ = v.mat == MAT_ID['hair']; c0 = v.col.copy(); v.col[:] *= (.7 + .5 * nz(v, 50))[:, None]; mix(v, '#8f7f66', np.clip((v.nrm @ R)[:, 2] * 1.3 - .2, 0, .75) * (q[:, 1] < .145)); mix(v, '#1d1816', np.clip(v.nrm[:, 1] * .9 - .1, 0, .6)); v.col[~h_] = c0[~h_]
        p = m.part(n, h=.0184, mat='hair', col=fur, k=.018, paint=fp); F = Frame(p, at, R, k); F.ellipsoid((0, .05, -.012), (.06, .053, .064), bone=b); F.ellipsoid((0, .11, .0), (.044, .06, .045), bone=b, rot=(8, 0, 0)); F.ellipsoid((0, .172, .02), (.039, .035, .043), bone=bh); F.capsule((0, .168, .045), (0, .153, .098), .027, .0125, bone=bh)
        for s in (1, -1): F.ellipsoid((.04 * s, .21, .002), (.03, .034, .0105), bone=bh, rot=(-8, 14 * s, -24 * s), mat='skin', col='#875650', k=.005); F.capsule((.036 * s, .125, .028), (.017 * s, .1, .07), .015, .0105, bone=b); F.sphere((.015 * s, .098, .076), .0115, bone=b, mat='skin', col=PINK, k=.004); F.ellipsoid((.042 * s, .01, .05), (.017, .0115, .036), bone=b, mat='skin', col=PINK, k=.004)
        F.sphere((0, .154, .108), .0095, bone=bh, mat='skin', col='#94524e', k=.003); F.tube(tail, bone=bt or b, mat='skin', col='#97695a', k=.006, n=12)
        e = m.part(n + 'eyes', h=.0086, mat='eye', col='#120d0b', bone=bh, noAO=True); F = Frame(e, at, R, k); [F.sphere((.0275 * s, .186, .05), .0098) for s in (1, -1)]; t = m.part(n + 'teeth', h=.009, mat='bone', col='#c4b07a', bone=bh, noAO=True); Frame(t, at, R, k).box((0, .136, .096), (.0085, .0125, .005), rnd=.003); return F
    rat('ratS', (.365, 1.43, -.03), 14, 1.18, 'ratS', 'ratSh', [(0, .03, -.06, .015), (-.02, .0, -.12, .013), (.04, -.07, -.15, .011), (.1, -.16, -.12, .009), (.09, -.24, -.1, .004)], '#4a3d33', 'ratSt')
    tm = m.part('thimble', h=.0155, mat='steel', col='#8a8783', bone='ratSh', rigid=True, paint=steel); F = Frame(tm, (.365, 1.43, -.03), rotm((0, 14, 0)), 1.18); F.cone((-.004, .222, .008), .032, .022, .02, rnd=.006, rot=(-6, 0, 8)); F.torus((-.0025, .203, .009), .031, .006, rot=(-6, 0, 8))
    rat('ratP', (-.53, .745, -.25), -66, 1.12, 'ratP', 'ratPh', [(0, .03, -.05, .014), (.01, .02, -.08, .012), (.03, .05, -.085, .009), (.02, .08, -.075, .004)], '#6d553c')
    pk = m.part('pocket', h=.033, mat='cloth', col='#4c5038', bone='capeS1.R', rigid=True, noAO=True, paint=lambda v: (dirt(v), mix(v, '#2a2f1a', np.clip(.5 - v.ao, 0, .6)))); PC = np.array([-.53, .78, -.25])
    with pk.group(): pk.ellipsoid(PC, (.108, .125, .125), shell=.022, disp=('lump', .01, 9)); pk.plane((-.25, 1, 0), PC + [0, .085, 0], op='clip')
    pk.tube([(*(PC + [.082 * np.sin(a), .088 + .02 * np.sin(a), .096 * np.cos(a)]), .0135) for a in np.linspace(0, 6.2832, 13)], n=26, col='#8a7038'); pk.ellipsoid(PC + [-.112, .0, .0], (.012, .02, .02), mat='bone', col='#a89a78')
    ps = m.part('pocketStitch', h=.015, mat='leather', col='#b9ab84', bone='capeS1.R', rigid=True); [ps.capsule(PC + [-.03, -.1 + .055 * i, s * (.1 + .012 * (i > 0))], PC + [.035, -.105 + .055 * i, s * (.118 + .012 * (i > 0))], .0085) for i in range(3) for s in (1, -1)]
    return m
