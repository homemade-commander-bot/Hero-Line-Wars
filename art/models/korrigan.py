"""Korrigan, Vex of the Undergutter: a sewer rat grown to the size of a man, and king of all the others. A crown of fangs over torn ears, a cloak three sizes too grand, two butcher's knives, two courtiers."""
from sculpt import *
from extra import *
from human import Hand, eyeball, forged, lid, whisker

SK, PINK, HAIR, PLUM, MOSS, ERM, BRS, WOOD, LINEN = '#64564a', '#a06a5e', '#2a241f', '#4f2c3b', '#4a5232', '#a89c86', '#8e7138', '#4a3222', '#8d8268'
HC, HK = np.array([0, 1.475, .35]), 1.22
hd = lambda x, y, z: tuple(HC + HK * np.array([x, y, z]))
EL, ER = (.0635, .040, .098), (-.0635, .040, .098); ERR = .0335           # eyes set wide and deep, under one heavy brow
G = np.array([.468, .715, .30])                                   # fist centre, handle runs along +Z
TAIL = [(0, .74, -.24), (0, .55, -.46), (0, .34, -.7), (.03, .2, -.97), (.13, .17, -1.24), (.31, .24, -1.46), (.53, .37, -1.55), (.70, .56, -1.47), (.76, .76, -1.33)]

def make():
    B = {
        'root': (None, (0, 0, 0)), 'hips': ('root', (0, .74, -.13)), 'spine': ('hips', (0, .92, -.16)), 'chest': ('spine', (0, 1.13, -.12)), 'neck': ('chest', (0, 1.34, .08)), 'head': ('neck', (0, 1.4, .24)),
        'jaw': ('head', hd(0, -.055, .03)), 'snout': ('head', hd(0, -.02, .22)), 'lid.L': ('head', hd(*EL)), 'lid.R': ('head', hd(*ER)), 'brow.L': ('head', hd(.06, .075, .11)), 'brow.R': ('head', hd(-.06, .075, .11)),
        'ear*': ('head', hd(.09, .085, -.07)), 'earB*': ('ear*', hd(.205, .16, -.115)), 'crown': ('head', hd(0, .115, -.03)),
        'clav*': ('chest', (.09, 1.29, 0)), 'armU*': ('clav*', (.24, 1.25, .05)), 'armL*': ('armU*', (.4, .99, .04)), 'hand*': ('armL*', (.475, .78, .27)), 'knife*': ('hand*', tuple(G)),
        'legU*': ('hips', (.13, .72, -.12)), 'legL*': ('legU*', (.23, .43, .12)), 'foot*': ('legL*', (.2, .11, -.06)),
        **{f'tail{i + 1}': (f'tail{i}' if i else 'hips', TAIL[i]) for i in range(7)},
        'cape1': ('chest', (0, 1.2, -.44)), 'cape2': ('cape1', (0, .72, -.68)), 'cape3': ('cape2', (0, .32, -.88)),
        'capeS1*': ('chest', (.34, 1.12, -.2)), 'capeS2*': ('capeS1*', (.46, .66, -.3)), 'capeS3*': ('capeS2*', (.54, .3, -.38)),
        'ratS': ('chest', (.365, 1.43, -.03)), 'ratSh': ('ratS', (.375, 1.60, -.01)), 'ratSt': ('ratS', (.355, 1.46, -.1)), 'ratP': ('capeS1.R', (-.53, .76, -.25)), 'ratPh': ('ratP', (-.545, .92, -.24)),
        'watch': ('hips', (-.065, .79, .075)), 'keys': ('hips', (.085, .79, .08)), 'shoe': ('hips', (-.185, .79, -.01)),
    }
    m = Model('korrigan', B, 1.8, fine=1.8, bounds=((-1.0, -.06, -1.95), (1.0, 2.1, 1.35)), info={'springs': [
        {'bones': ['cape1', 'cape2', 'cape3'], 'max': 26, 'stiff': .1, 'grav': 5, 'wind': .5}, {'bones': ['capeS1.L', 'capeS2.L', 'capeS3.L'], 'max': 22, 'stiff': .12, 'grav': 5, 'wind': .5}, {'bones': ['capeS2.R', 'capeS3.R'], 'max': 22, 'stiff': .12, 'grav': 5, 'wind': .5},
        {'bones': ['tail3', 'tail4', 'tail5', 'tail6', 'tail7'], 'stiff': .15, 'grav': 1.2, 'wind': .15}, {'bones': ['ear.L', 'earB.L'], 'stiff': .32, 'grav': 1, 'wind': .1}, {'bones': ['ear.R', 'earB.R'], 'stiff': .28, 'grav': 1, 'wind': .1},
        {'bones': ['watch'], 'hang': .85, 'stiff': .1, 'grav': 4, 'wind': .1}, {'bones': ['keys'], 'hang': .85, 'stiff': .1, 'grav': 4, 'wind': .1}, {'bones': ['shoe'], 'hang': .85, 'stiff': .1, 'grav': 4, 'wind': .1}],
        'tip': {'knife.L': [.52, .66, 1.12], 'knife.R': [-.55, .6, .95]}, 'mouth': list(hd(.015, -.07, .36))})
    mix = lambda v, c, w: v.col.__setitem__(slice(None), fade(v.col, lin(c), w))

    # ================================================================ fur and skin
    def furry(v, k=1.):                                                            # guard hairs: darker along the back, paler and thinner underneath
        n = nz(v, 13); v.col[:] *= (.74 + .46 * n)[:, None]; mix(v, '#33291f', np.clip(v.nrm[:, 1] * .75 * k + nz(v, 31, 5) * .5 - .3, 0, .72)); mix(v, '#8d7a64', np.clip(-v.nrm[:, 1] * .7 - .05, 0, .4)); mix(v, '#1a1410', np.clip(.62 - v.ao, 0, .6))
    def skin(v): n = nz(v, 11); v.col[:] *= (.78 + .42 * n)[:, None]; mix(v, '#6d4038', np.clip(-v.cur * 1.6, 0, .6)); mix(v, '#5a4a3a', np.clip(nz(v, 27, 5) * 2.2 - 1.35, 0, 1) * .5)
    def pinkskin(v): skin(v); mix(v, PINK, np.full(len(v.x), .3)); mix(v, '#4a3a2a', np.clip((.045 - v.y) * 14, 0, .75))
    def face(v):
        q = (v.pos - HC) / HK; x, y, z = q.T; ax = np.abs(x); g = lambda c, r: np.exp(-(((np.column_stack([ax, y, z]) - np.array(c)) / r) ** 2).sum(1)); furry(v)
        mix(v, '#8a7663', np.clip((z - .13) * 5, 0, .75) * np.clip(.9 - v.nrm[:, 1] * .9, .1, 1)); mix(v, '#3a2d24', np.clip(1 - ax / .03, 0, 1) * (z > .06) * np.clip(v.nrm[:, 1] * 1.6, 0, .85)); mix(v, '#b98274', np.clip((z - .305) * 22, 0, .85) * np.clip(1.2 - np.abs(v.nrm[:, 1]), 0, 1))  # a dark stripe down the nose, bare skin round it
        mix(v, '#1c1310', .95 * g((.0635, .04, .118), .046)); mix(v, '#8d4a3f', .75 * g((.0635, .012, .118), .02)); mix(v, '#a88f76', .6 * g((.092, -.045, .05), .045)); mix(v, '#2a1413', np.clip(-v.cur * 2.2 - .3, 0, .9) * (y < .0) * (z > .08))
        s = np.abs((x - .047) * .94 + (y - .07) * .34 + .0055 * np.sin(y * 90)); mix(v, '#c08a7c', np.clip(1.25 - s / .0055, 0, 1) * (z > .05) * (y > -.045) * (y < .125) * (x > 0))                     # an old cut across the left eye
    b = m.part('neck', h=.042, mat='fur', col=SK, k=.06, paint=furry, disp=('strands', .012, 22)); b.capsule((0, 1.24, -.02), (0, 1.4, .24), .11, .1, bone='neck'); b.sphere((0, 1.22, -.04), .12, bone='chest')

    # ================================================================ head: the long wedge of a rat's skull, jaw muscles, a snarl
    H = m.part('head', h=.0152, mat='fur', col=SK, bone='head', k=.032, paint=face, disp=('strands', .0032, 62)); F = Frame(H, HC, k=HK)
    F.ellipsoid((0, .03, -.045), (.104, .092, .128)); F.ellipsoid((0, .05, .05), (.082, .046, .075)); F.ellipsoid((.076, -.03, .028), (.05, .06, .078), mirror=True, k=.04); F.ellipsoid((.07, .0, .1), (.028, .02, .048), rot=(0, 30, 0), mirror=True, k=.03)
    F.tube([(0, .01, .06, .078), (0, -.004, .14, .06), (0, -.014, .22, .046), (0, -.018, .29, .037), (0, -.018, .34, .029)], n=14); F.capsule((0, .052, .1), (0, .021, .27), .02, .013, k=.025)
    F.ellipsoid((EL[0] + .006, EL[1] - .002, EL[2] + .026), (.0385, .029, .032), rot=(0, 26, -16), op='sub', k=.012, mirror=True)
    P = m.part('pads', h=.0125, mat='fur', col='#8a7663', bone='snout', k=.018, paint=face, disp=('strands', .0018, 90)); F = Frame(P, HC, k=HK); F.ellipsoid((.021, -.035, .305), (.025, .025, .046), mirror=True); F.capsule((0, -.012, .3), (0, -.012, .342), .026, .02)
    wr_ = [(0, .046, .2), (0, .038, .232), (0, .03, .262)]
    for x_, y_, z_ in wr_: F.tube([(.03, y_ - .034, z_ + .012, .004), (.015, y_ - .012, z_ + .006, .0085), (0, y_ - .008, z_, .009), (-.015, y_ - .012, z_ + .006, .0085), (-.03, y_ - .034, z_ + .012, .004)], n=10, bone='head', k=.012)   # the skin of the nose wrinkles
    N = m.part('nose', h=.0098, mat='eye', col='#5d3533', bone='snout', k=.008, paint=lambda v: mix(v, '#1a0c0c', np.clip(.8 - v.ao, 0, .7))); F = Frame(N, HC, k=HK); F.ellipsoid((0, -.008, .356), (.0235, .0175, .02)); F.ellipsoid((.0145, -.012, .362), (.0125, .0125, .0145), mirror=True)
    F.ellipsoid((.0145, -.0125, .378), (.0062, .0058, .012), op='sub', k=.004, mirror=True); F.capsule((0, -.02, .378), (0, -.045, .364), .0028, .0028, op='sub', k=.003)
    J = m.part('jawm', h=.0165, mat='fur', col='#77665a', bone='jaw', k=.026, paint=face, disp=('strands', .003, 60)); F = Frame(J, HC, k=HK); F.tube([(0, -.085, .0, .046), (0, -.105, .1, .037), (0, -.108, .19, .027), (0, -.1, .262, .0175)], n=12); F.capsule((.064, -.066, .02), (.022, -.1, .18), .028, .018, mirror=True)
    mo = m.part('mouth', h=.02, mat='flesh', col='#3a0f12', bone='head', k=.01); F = Frame(mo, HC, k=HK); F.tube([(0, -.055, .05, .046), (0, -.06, .16, .034), (0, -.056, .27, .02)]); Frame(m.part('tongue', h=.014, mat='flesh', col='#a04a50', bone='jaw'), HC, k=HK).tube([(0, -.088, .08, .02), (0, -.082, .17, .019), (0, -.079, .235, .012)], flat=1.7, n=8)
    # teeth: gnawing teeth in front, a row of fangs no honest rat has
    tooth = lambda v: (v.col.__imul__((.78 + .36 * nz(v, 60))[:, None]), mix(v, '#6d5228', np.clip(.75 - v.ao, 0, .6)))
    T = m.part('teeth', h=.0088, mat='bone', col='#cdbd92', noAO=True, k=0, paint=tooth); F = Frame(T, HC, k=HK)
    for sd in (1, -1):
        for x_, y_, z_, L_ in ((.034, -.058, .262, .024), (.043, -.059, .225, .03), (.051, -.06, .188, .023), (.058, -.06, .152, .019)): F.tube([(x_ * sd, y_ + .006, z_, .0078), (x_ * sd * 1.03, y_ - L_ * .5, z_ + .002, .0056), (x_ * sd * .98, y_ - L_, z_ - .002, .0012)], bone='head', n=6)
        for x_, y_, z_, L_ in ((.024, -.092, .235, .021), (.033, -.094, .2, .017), (.041, -.092, .165, .014)): F.tube([(x_ * sd, y_ - .004, z_, .0066), (x_ * sd * 1.02, y_ + L_ * .5, z_, .0046), (x_ * sd, y_ + L_, z_, .001)], bone='jaw', n=6)
        F.tube([(.0098 * sd, -.044, .33, .0112), (.0098 * sd, -.075, .342, .0108), (.009 * sd, -.106, .336, .009), (.0088 * sd, -.124, .324, .0048)], flat=.72, side=(1, 0, 0), bone='snout', n=9, col='#c4ad78'); F.tube([(.0075 * sd, -.098, .262, .0088), (.0075 * sd, -.076, .282, .0078), (.007 * sd, -.056, .286, .003)], bone='jaw', n=7, col='#c4ad78')
    for sd, e, bn in ((1, EL, 'L'), (-1, ER, 'R')):
        c = np.array(hd(*e)); eyeball(m, c, ERR * HK, gaze=(26 * sd, -3), iris='#f0a51e', iris2='#8a2408', pupil=.34, slit=.75, white='#2b1210', glow=1.5, bone='head', name='eye' + bn, size=.8, glint=.8)
        lid(m, 'lid' + bn, c, ERR * HK, (26 * sd, -3), 'lid.' + bn, '#43342a', cut=16, tilt=-17 * sd, paint=lambda v: v.col.__imul__((.8 + .3 * nz(v, 60))[:, None])); lid(m, 'bag' + bn, c, ERR * HK, (26 * sd, -3), 'head', '#5d4033', cut=-30, tilt=-8 * sd, low=True)
    br = m.part('brows', h=.0125, mat='fur', col='#2e241c', disp=('strands', .0045, 60), k=.012); F = Frame(br, HC, k=HK); [F.tube([(.016 * s_, .05, .165, .009), (.04 * s_, .071, .148, .0165), (.074 * s_, .09, .112, .0155), (.108 * s_, .102, .06, .006)], bone='brow.' + n_, n=12) for s_, n_ in ((1, 'L'), (-1, 'R'))]
    for s_ in (1, -1):
        for i, (a_, b_) in enumerate(((-.03, .30), (-.012, .315), (.004, .325), (-.022, .285), (-.002, .295))): p0 = np.array([.036 * s_, -.034 + .006 * i, b_]); d_ = np.array([s_ * (1 - .12 * (i % 2)), a_ * 4, .22 - .14 * i]); L_ = .15 - .018 * (i % 3); whisker(m, [hd(*(p0 + d_ * L_ * u + np.array([0, -.05 * u * u, -.05 * u * u]))) for u in np.linspace(0, 1, 6)], .0034, 'snout', '#cbbfa8')
    # a scruff: tufts off the cheeks, a dark mane down the neck, a goatee
    hr = m.part('hair', h=.021, mat='fur', col=HAIR, k=.016, disp=('strands', .007, 36), paint=lambda v: mix(v, '#5b4a3a', np.clip(nz(v, 34) * 2 - 1.0, 0, .7))); F = Frame(hr, HC, k=HK); F.ellipsoid((0, .07, -.09), (.075, .05, .08), bone='head')
    for i, x in enumerate((-.075, -.05, -.02, .014, .045, .072)): F.tube([(x, .1, -.08, .023), (x * 1.35, .1, -.165, .019), (x * 1.75, .035 - .02 * (i % 2), -.225, .013), (x * 2.0, -.04, -.245 - .02 * (i % 3), .002)], bone='head', n=9)
    ck_ = m.part('cheeks', h=.0175, mat='fur', col='#7a6856', k=.014, disp=('strands', .005, 44), paint=furry); F = Frame(ck_, HC, k=HK)
    for s in (1, -1): [F.tube([(.088 * s, .0 - .03 * i, .03 - .01 * i, .024), (.132 * s, -.012 - .037 * i, -.022, .017), (.176 * s, -.02 - .052 * i, -.072 - .012 * (i % 2), .002)], bone='head', n=8) for i in range(4)]
    for i, x in enumerate((-.016, .0, .016)): F.tube([(x * .6, -.112, .235, .013), (x, -.146, .246, .0095), (x * 1.5, -.186 - .014 * (i == 1), .23, .002)], bone='jaw', n=7)

    # ================================================================ ears
    def ear(sd, s, dr, fc, torn):
        base = np.array(hd(.088 * s, .078, -.07)); Y = unit(dr); Z = unit(np.asarray(fc, float) - Y * (np.asarray(fc, float) @ Y)); X = np.cross(Y, Z); R = np.column_stack([X, Y, Z])
        def pnt(v):
            q = ((v.pos - base) @ R) / HK; inn = np.clip((v.nrm @ Z) * 3 - .2, 0, 1) * np.clip(q[:, 1] * 14 - .3, 0, 1); furry(v, .5); mix(v, '#7d4a42', inn * .95); a = np.arctan2(q[:, 0], q[:, 1] + .05)
            vein = np.clip(1 - np.abs(np.sin(a * 9 + 1.6 * np.sin(q[:, 1] * 20))) / .16, 0, 1); mix(v, '#54211f', vein * inn * .7); mix(v, '#4a2a26', inn * np.clip(.06 - q[:, 1], 0, .06) * 14); mix(v, '#3b2c22', np.clip((np.hypot(q[:, 0] / .088, (q[:, 1] - .14) / .16) - .8) * 4, 0, .85))
        E = m.part('ear' + sd, h=.0205, mat='skin', col='#6d594a', k=.02, paint=pnt); F = Frame(E, base, R, HK)
        F.ellipsoid((0, .135, 0), (.088, .142, .028)); F.tube([(.004 * s, .2, -.002, .056), (.012 * s, .27, -.008, .03), (.026 * s, .325, -.016, .003)], flat=.42, side=(1, 0, 0), n=9, k=.03); F.capsule((0, -.03, -.005), (0, .05, -.004), .034, .04); F.ellipsoid((.002 * s, .145, .035), (.073, .132, .038), op='sub', k=.014); F.tube([(-.03 * s, .02, .016, .013), (-.038 * s, .08, .004, .01), (-.02 * s, .15, -.004, .004)], k=.01, n=8)
        for x_, y_, r_ in (((.092, .19, .043), (-.082, .225, .027), (.02, .33, .03), (.09, .09, .016)) if torn else ((.093, .12, .021), (-.062, .262, .019))): F.sphere((x_ * s, y_, 0), r_, op='sub', k=.004)
        for y, bn in ((.02, 'ear.'), (.08, 'ear.'), (.2, 'earB.'), (.27, 'earB.')): guide(E, base + R @ (HK * np.array([0, y, 0])), bn + sd, k=.16)
        return lambda x, y, z: base + R @ (HK * np.array([x * s, y, z]))
    eL = ear('L', 1, (.9, .62, -.34), (.42, .1, .9), False); eR = ear('R', -1, (-.98, .46, -.34), (-.42, .2, .88), True)
    rg = m.part('earrings', h=.0135, mat='gold', col=BRS, bone='ear.L'); [hoop(rg, eL(.1 + .004 * i, .1 + .05 * i, .0), .026 - .005 * i, .0068, M=rotm((90, 25 + 20 * i, 0)), rigid=True) for i in range(2)]

    # ================================================================ crown: the fangs of everything that ever tried to eat him, in a band of old gold
    CR = rotm((-6, 0, 7)); C0 = np.array(hd(0, .118, -.05)); cb = m.part('crownband', h=.0165, mat='gold', col='#a07c36', bone='crown', rigid=True, paint=lambda v: (oldgold(v), mix(v, '#33452f', np.clip(nz(v, 40) * 2 - 1.25, 0, .6)))); F = Frame(cb, C0, CR, HK)
    F.torus((0, -.004, 0), .1, .0095); F.torus((0, .03, 0), .104, .0085); F.cone((0, .013, 0), .1, .104, .018, shell=.014)
    ct = m.part('crownteeth', h=.0135, mat='bone', col='#d3c6a0', bone='crown', k=.004, paint=lambda v: (v.col.__imul__((.74 + .4 * nz(v, 34))[:, None]), mix(v, '#6d4f22', np.clip(.85 - ((v.pos - C0) @ CR)[:, 1] * 11, 0, .85))))
    for i in range(11):
        a = np.radians(i * 360 / 11); hh = (.17, .105, .14, .1, .125, .09, .09, .125, .1, .14, .105)[i]; w = .0215 if i % 2 == 0 else .0175; F = Frame(ct, C0 + CR @ (HK * np.array([.103 * np.sin(a), .018, .103 * np.cos(a)])), CR @ rotm((0, np.degrees(a), 0)), HK)
        F.tube([(0, -.02, .002, w), (0, hh * .38, .02, w * .86), (0, hh * .75, .02, w * .5), (0, hh, .002, .002)], n=11)
    F = Frame(m.part('crowngem', h=.0125, mat='glow', col='#a4e02c', bone='crown', rigid=True, em=.9), C0, CR, HK); F.ellipsoid((0, .012, .108), (.017, .02, .011)); Frame(cb, C0, CR, HK).torus((0, .012, .105), .0205, .0065, rot=(90, 0, 0))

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
    veins = lambda v: (v.col.__imul__((.84 + .3 * nz(v, 30))[:, None]), mix(v, '#5d4a3c', np.clip((.02 - v.hx) * 26, 0, .85)))
    for sd, sg in (('L', 1), ('R', -1)): h_ = Hand(m, sd, (.462 * sg, .815, .215), 1.42, haft=((G[0] * sg, G[1], G[2]), (0, 0, 1), .0262), morph={'fingers-length-incr': 1, 'old': .8, 'muscle': .3}, skin='#a56f61', claws='#241c17', long=.16, cut=.35, paint=veins); m.place('hand.' + sd, h_.wrist)
    WR = h_.wrist * [-1, 1, 1]
    L = m.part('limbs', h=.03, mat='fur', col=SK, mirror=True, k=.035, paint=furry, disp=('strands', .006, 34)); L.capsule((.39, 1.02, .04), (.4, .985, .04), .05, .05, bone='armU*'); L.capsule((.4, .985, .04), tuple(WR + unit(WR - [.4, .985, .04]) * .012), .05, .031, bone='armL*'); L.ellipsoid((.418, .945, .1), (.045, .07, .05), rot=(-42, 0, 0), bone='armL*'); L.capsule((.225, .36, .075), (.2, .12, -.05), .055, .038, bone='legL*'); L.ellipsoid((.216, .27, .0), (.045, .075, .05), bone='legL*')
    wr = m.part('wraps', h=.0235, mat='cloth', col='#857a5e', mirror=True, paint=dirt); ax0, ax1 = np.array([.4, .985, .04]) * .62 + WR * .38, np.array([.4, .985, .04]) * .04 + WR * .96; ad = unit(ax1 - ax0); xx = unit(np.cross(ad, [0, 0, 1.])); M0 = np.column_stack([xx, ad, np.cross(xx, ad)])
    for i, (u, r) in enumerate(((.1, .05), (.8, .04), (.97, .037))): hoop(wr, ax0 + (ax1 - ax0) * u, r, (.018, .014, .013)[i], M=M0 @ rotm((12 * (-1) ** i, 0, 9)), bone='armL*')
    wr.tube([(.2, .16, -.03, .05), (.203, .19, -.02, .052)], bone='legL*', n=4); wr.tube([(.23, .17, .01, .013), (.262, .13, .02, .013), (.27, .075, .005, .009)], bone='legL*', n=6)
    hc = m.part('claws', h=.0148, mat='horn', col='#2b2118', mirror=True)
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
    chef = [(.095, .036), (.3, .046), (.52, .046), (.7, .026), (.84, -.012), (.95, -.07), (.87, -.1), (.75, -.134), (.58, -.164), (.4, -.18), (.22, -.18), (.115, -.17), (.095, -.13)]
    clv = [(.095, .036), (.13, .062), (.4, .072), (.64, .078), (.69, .05), (.7, -.1), (.69, -.225), (.62, -.252), (.38, -.256), (.17, -.24), (.115, -.2)]
    def used(v):                                                                   # rust near the spine, something green along the edge
        n = .5 + .5 * np.sin(v.lx * 31 + 2.1 * np.sin(v.ly * 44)); low = np.clip((-v.ly - .1) * 9, 0, 1); mix(v, '#6a4326', np.clip(n * 1.3 - .75 - low, 0, .6)); v.em[:] += low * np.clip(np.sin(v.lx * 23 + 1.2) * .8 + .1, 0, 1) * .0
    forged(m, 'chefknife', chef, set(range(4, 12)), .0125, .042, G, RK[1], 'knife.L', col='#737a84', edge='#c9d6da', glow=('#a6d83a', .5), paint=used)
    forged(m, 'cleaver', clv, {6, 7, 8, 9}, .0145, .05, G * [-1, 1, 1], RK[-1], 'knife.R', col='#6d7079', edge='#c9d6da', glow=('#a6d83a', .5), paint=used)
    vn = m.part('venom', h=.0095, mat='crystal', col='#7fb526', rigid=True, em=.12, noAO=True, k=.008)
    for s, bn, pts in ((1, 'knife.L', ((.34, -.184, .5), (.62, -.16, 1.), (.93, -.082, .7))), (-1, 'knife.R', ((.26, -.25, .8), (.5, -.257, .5), (.69, -.226, 1.)))):
        F = Frame(vn, G * [s, 1, 1], RK[s]); [F.tube([(x - .012, y + .012, 0, .004), (x, y + .003, 0, .0085), (x, y - .022 * q, 0, .0045), (x, y - .038 * q, 0, .0075), (x, y - .047 * q, 0, .003)], bone=bn, n=8) for x, y, q in pts]
    rv = m.part('hole', h=.012, mat='void', col='#0d0b0a', bone='knife.R', rigid=True, noAO=True); Frame(rv, G * [-1, 1, 1], RK[-1]).cyl((.62, .02, 0), .024, .0152, rot=(90, 0, 0))
    kh = m.part('handles', h=.0165, hidden=True, mat='wood', col=WOOD, rigid=True)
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
