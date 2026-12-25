"""Morrigan Thornheart - plant witch: wooden antlers with a nest, a gown like an upside-down flower, a root arm and a carnivorous staff with opinions."""
from sculpt import *
from extra import *

BARK, BARK2, LEAF, LEAF2, RIM = '#584434', '#38281f', '#2c4d30', '#4a7040', '#8aa25c'
PETAL, PINK, SKIN, HAIR, THORN, GLOW = '#8c2f62', '#cf79a8', '#a4c09a', '#5d2a52', '#2a1d1b', '#5dff78'

def A(th, r, y): t = np.radians(th); return np.array([r * np.sin(t), y, r * np.cos(t)])      # th from the front toward her left
CH = {0: ('gF', 'gF2'), 72: ('gS.L', 'gS2.L'), -72: ('gS.R', 'gS2.R'), 144: ('gB.L', 'gB2.L'), -144: ('gB.R', 'gB2.R')}
MID = (36, 108, 180, -108, -36)

def make():
    HC, HK = np.array([0, 1.87, .03]), 1.22
    PH, PK = np.array([-.595, 1.8, .115]), 1.2                                                          # plant head
    NEST = np.array([-.41, 2.25, -.05])
    B = {
        'root': (None, (0, 0, 0)), 'hips': ('root', (0, 1.03, 0)), 'spine': ('hips', (0, 1.17, 0)), 'chest': ('spine', (0, 1.36, -.01)),
        'neck': ('chest', (0, 1.62, -.015)), 'head': ('neck', (0, 1.75, .005)), 'jaw': ('head', (0, 1.8, .05)), 'lid': ('head', (0, 1.875, .1404)), 'brow': ('head', (0, 1.92, .165)),
        'clav*': ('chest', (.06, 1.57, 0)),
        'armU.R': ('clav.R', (-.175, 1.555, -.01)), 'armL.R': ('armU.R', (-.335, 1.31, -.03)), 'hand.R': ('armL.R', (-.465, 1.07, .06)),
        'armU.L': ('clav.L', (.2, 1.565, -.01)), 'armL.L': ('armU.L', (.395, 1.28, -.035)), 'hand.L': ('armL.L', (.55, .985, .07)),
        'fg1': ('hand.L', (.598, .895, .135)), 'fg1b': ('fg1', (.64, .79, .195)), 'fg2': ('hand.L', (.615, .885, .098)), 'fg2b': ('fg2', (.68, .755, .12)), 'fg3': ('hand.L', (.61, .885, .053)), 'fgT': ('hand.L', (.56, .92, .145)),
        'legU*': ('hips', (.1, .98, 0)), 'legL*': ('legU*', (.24, .55, .2)), 'foot*': ('legL*', (.42, .07, 0)),
        'staff': ('hand.R', (-.505, 1.03, .12)), 'pn1': ('staff', (-.53, 1.42, .1)), 'pn2': ('pn1', (-.565, 1.58, .04)), 'phead': ('pn2', tuple(PH + (0, -.02, -.05))), 'pjaw': ('phead', tuple(PH + (0, -.005, -.04))), 'pear': ('phead', tuple(PH + (0, .11, -.05))),
        'bird': ('head', tuple(NEST + (0, .02, 0))), 'birdh': ('bird', tuple(NEST + (0, .075, .035))),
        'hb1': ('head', (0, 1.97, -.1)), 'hb2': ('hb1', (0, 1.66, -.2)), 'hb3': ('hb2', (0, 1.34, -.235)), 'hs1*': ('head', (.12, 1.93, .05)), 'hs2*': ('hs1*', (.155, 1.64, .1)),
        'sleeve': ('armL.R', (-.385, 1.05, 0)), 'heart': ('chest', (0, 1.31, .05)),
        'rF*': ('root', tuple(A(32, .42, .08))), 'rB*': ('root', tuple(A(150, .42, .08))),
        'bead': ('hand.L', (.578, .93, .088)), 'drop': ('root', (0, .2, .03)), 'sprout': ('root', (0, .24, 0)), 'bloom': ('sprout', (0, .348, 0)),
    }
    for th, (b1, b2) in CH.items(): B[b1] = ('hips', tuple(A(th, .15, .99))); B[b2] = (b1, tuple(A(th, .37, .54)))
    m = Model('morrigan', B, 2.55, bounds=((-1.3, -.1, -1.3), (1.3, 2.8, 1.3)), info={'springs': [
        {'bones': ['hb1', 'hb2', 'hb3'], 'stiff': .12, 'grav': 6, 'wind': .3}, {'bones': ['hs1.L', 'hs2.L'], 'stiff': .14, 'grav': 6}, {'bones': ['hs1.R', 'hs2.R'], 'stiff': .14, 'grav': 6},
        *[{'bones': list(c), 'stiff': .24, 'grav': 1, 'wind': .25} for c in CH.values()]],
        'tip': {'staff': [-.595, 1.8, .38], 'hand.L': [.69, .6, .17]}, 'mouth': [0, 1.77, .19], 'cast': [-.595, 1.81, .46, 'phead']})

    def leaf(p, pts, W, side, rim=None, rib=None, th=.95, **o):
        """petal or leaf along pts with half-widths W; as thick as the grid needs (2h), midrib and piped rims keep the outline clean"""
        P, W, h, n = np.asarray(pts, float), np.asarray(W, float), getattr(p, 'p', p).h / getattr(p, 'k', 1.), o.pop('n', 9); t = th * h; flat = max(W.max() / t, 1.); p.tube(np.column_stack([P, W / flat]), flat=flat, side=side, n=n, **o)
        p.tube(np.column_stack([P, np.maximum(W / W.max() * t * 1.22, h * .55)]), n=n, **{**o, 'col': rib or o.get('col', p.p.defaults['col'] if hasattr(p, 'p') and hasattr(p.p, 'defaults') else None), 'k': h * .3} if rib or 'col' in o else {**o, 'k': h * .3})
        if rim:
            tg = np.gradient(P, axis=0); tg /= np.linalg.norm(tg, axis=1, keepdims=True); sd = np.tile(np.asarray(side, float), (len(P), 1)); sd -= tg * (sd * tg).sum(1, keepdims=True); sd /= np.linalg.norm(sd, axis=1, keepdims=True); w = np.clip(W - h * .45, 0, 9)
            for q in (1, -1): p.tube(np.column_stack([P + sd * w[:, None] * q, np.r_[h * .5, np.full(len(P) - 2, h * .64), h * .5]]), n=n, **{**o, 'col': rim, 'k': h * .3})
    def thorn(p, at, d, L=.05, r=.012, **o): at = np.asarray(at, float); d = unit(d); return p.tube([(*at, r), (*(at + d * L * .5 + (0, .004, 0)), r * .62), (*(at + d * L), .002)], n=4, k=.008, **o)
    def bark(v): n = nz(v, 19); v.col[:] *= (.66 + .62 * n)[:, None]; v.col[:] = fade(v.col, lin('#6d7a42'), np.clip(v.nrm[:, 1] * 1.3 - .35, 0, 1) * np.clip(nz(v, 9, 3) * 2.2 - .9, 0, 1) * .85); v.col[:] = fade(v.col, lin('#1c1210'), np.clip(.5 - v.ao, 0, .5) * 1.2)

    # ---- face: half-lidded, plum lips, a smile that only bothers with one side
    def fpaint(v, q): v.col[:] = fade(v.col, lin('#7d9c78'), np.clip((-.075 - q[:, 1]) * 14, 0, .5)); v.col[:] = fade(v.col, lin('#6d3a62'), .5 * np.exp(-(((np.abs(q[:, 0]) - .052) / .024) ** 2 + ((q[:, 1] - .017) / .014) ** 2)) * (q[:, 2] > .05))
    H, fc = human_face(m, HC, HK, skin=SKIN, lip='#62284a', iris='#57c763', brow='#3c1a35', nose=.76, slim=1, ridge=.3, eye=1.2, smile=.7, lid='lid', browb='brow', jaw='jaw', shade='#7c7f8c', blush='#ab8189', paint=fpaint)
    Frame(fc['face'], HC, k=HK).ellipsoid((.036, -.056, .062), (.036, .036, .038), mirror=True, k=.03); next(q for q in m.parts if q.name == 'bags').paint = lambda v: v.col.__setitem__(slice(None), fade(v.col, lin('#93ac8c'), np.full(len(v.x), .8)))
    fc['lids'].paint = lambda v: v.col.__setitem__(slice(None), fade(v.col, lin('#584072'), np.full(len(v.x), .85)))
    F = Frame(m.part('liner', h=.0062, mat='hair', col='#1c0f1c', bone='lid', noAO=True, mirror=True), HC, k=HK); F.tube([(.016, .009, .115, .0022), (.03, .0165, .1185, .0034), (.047, .0155, .1145, .0036), (.0625, .011, .101, .0034), (.076, .02, .085, .0014)], n=9)
    F = Frame(m.part('smirk', h=.0062, mat='skin', col='#4d2040', bone='head', noAO=True), HC, k=HK); F.tube([(-.026, -.0765, .107, .0046), (-.0385, -.0675, .1005, .0046), (-.0455, -.054, .097, .0034), (-.0475, -.044, .096, .0016)], n=8)
    er = m.part('ears', h=.0145, mat='skin', col='#93ad84', bone='head', mirror=True); leaf(er, [H(.09, -.01, -.005), H(.118, .02, -.03), H(.15, .05, -.06), H(.178, .085, -.092)], [.02, .0265, .0205, .005], (0, 1, .45), n=7)
    # bark creeping up from the root arm over her left cheek
    bk = m.part('cheekbark', h=.0118, mat='wood', col='#6b4d38', bone='head', k=.01, disp=('ridge', .0035, 44), paint=bark); F = Frame(bk, HC, k=HK)
    with bk.group():
        F.ellipsoid((0, .02, -.01), (.111, .132, .13)); F.ellipsoid((0, -.035, .035), (.0815, .113, .098)); F.ellipsoid((.0487, -.022, .074), (.045, .036, .0465)); F.ellipsoid((.036, -.056, .062), (.048, .046, .05))
        with bk.group(op='clip', k=.004): [F.sphere(c, r, k=.004) for c, r in (((.106, .042, .03), .034), ((.1, -.008, .062), .033), ((.088, -.048, .078), .031), ((.062, -.078, .098), .021), ((.078, -.098, .04), .036), ((.1, .076, -.005), .028))]
    ft = m.part('cheekroots', h=.0092, mat='wood', col='#5a3f2e', bone='head', k=.006, paint=bark)
    for pts in ([(.07, -.05, .13), (.052, -.054, .14), (.042, -.066, .145), (.044, -.078, .15)], [(.06, -.09, .12), (.044, -.108, .125), (.026, -.112, .13), (.014, -.122, .13)], [(.088, .05, .1), (.066, .066, .13), (.044, .072, .14), (.03, .084, .14)]): P_ = hug(fc['face'], [H(*q) for q in pts], (-.15, 0, -1), .002); rope(ft, P_, [.0095, .0085, .007, .003], n=8)
    sg = m.part('sprig', h=.0125, mat='leaf', col=LEAF2, bone='head', rigid=True);
    for d in ((.05, .035, .02), (.045, .0, .045), (.03, .055, -.02)): p0 = np.array(H(.094, .012, .05)); leaf(sg, [p0, p0 + np.array(d) * .55, p0 + np.array(d) * 1.15 + (0, .008, 0)], [.014, .021, .006], np.cross(d, (.3, .2, .9)), n=5)

    # ---- thorn circlet with one green bud
    cr = m.part('circlet', h=.0165, mat='wood', col=THORN, bone='head', rigid=True); ph = np.radians(np.linspace(0, 360, 27)); cr.tube([(.141 * np.sin(a), 1.962 + .017 * np.cos(a) + .006 * np.sin(5 * a), -.002 + .158 * np.cos(a), .0125) for a in ph], n=36)
    for a, L in ((-74, .05), (-48, .065), (-24, .08), (0, .11), (24, .08), (48, .065), (74, .05)): t = np.radians(a); thorn(cr, (.141 * np.sin(t), 1.968 + .017 * np.cos(t), -.002 + .158 * np.cos(t)), (np.sin(t) * .55, 1, np.cos(t) * .5), L, .0145)
    m.part('bud', h=.0085, mat='glow', col=GLOW, bone='head', noAO=True).ellipsoid((0, 1.978, .167), (.011, .017, .009))

    # ---- hair: heavy moss ropes over a solid cap
    def moss(v): n = nz(v, 26); v.col[:] *= (.6 + .8 * n)[:, None]; v.col[:] = fade(v.col, lin('#9a5a8c'), np.clip(v.nrm[:, 1] * .9, 0, 1) * n * .6); v.col[:] = fade(v.col, lin('#66743f'), np.clip(nz(v, 13, 5) * 3 - 2.0, 0, 1) * np.clip((1.75 - v.y) * 3, 0, 1) * .8); v.col[:] = fade(v.col, lin('#200e20'), np.clip(.62 - v.ao, 0, .5) * 1.6)
    hr = m.part('hair', h=.0305, mat='hair', col=HAIR, k=.006, disp=('strands', .01, 22), paint=moss); hr.ellipsoid((0, 1.912, -.016), (.143, .146, .152), bone='head')
    for i, (x, z, L, r) in enumerate(((-.12, -.12, 1.2, .037), (-.078, -.185, 1.02, .043), (-.03, -.15, .93, .046), (.024, -.195, .99, .047), (.074, -.15, 1.06, .044), (.114, -.115, 1.24, .038))):
        w = .016 * (1 if i % 2 else -1); hr.tube([(x * .8, 2.0, -.06, r * .95), (x * 1.25 + w, 1.84, z + .01, r), (x * 1.6 - w, 1.62, z - .04, r * 1.05), (x * 1.85 + w, 1.4, z - .05, r), (x * 1.9 - w, (1.4 + L) / 2, z - .05, r * .85), (x * 1.8, L, z - .03, .012)], n=17, col=(HAIR, '#73396a')[i % 2])
    for s, L in ((1, 1.36), (-1, 1.25)):
        hr.tube([(s * .08, 2.0, .06, .032), (s * .14, 1.91, .068, .034), (s * .15, 1.77, .092, .034), (s * .14, 1.62, .142, .033), (s * .128, 1.47, .165, .027), (s * .122, L, .16, .011)], n=14, col='#73396a'); hr.tube([(s * .11, 1.99, .0, .034), (s * .168, 1.84, .015, .035), (s * .192, 1.7, .05, .033), (s * .2, 1.56, .112, .026), (s * .205, L + .08, .125, .011)], n=12)
    for at, bn in (((0, 1.86, -.17), 'hb1'), ((0, 1.72, -.2), 'hb1'), ((0, 1.5, -.22), 'hb2'), ((0, 1.38, -.23), 'hb2'), ((0, 1.14, -.235), 'hb3'), ((.15, 1.8, .06), 'hs1.L'), ((-.15, 1.8, .06), 'hs1.R'), ((.16, 1.48, .14), 'hs2.L'), ((-.16, 1.48, .14), 'hs2.R')): guide(hr, at, bn, .16)
    vr = m.part('hairvines', h=.0195, mat='wood', col='#86904c', rigid=True)
    for (x, y, z), R, bn in (((-.134, 1.36, -.235), .046, 'hb2'), ((.046, 1.2, -.245), .047, 'hb3'), ((-.13, 1.46, .165), .031, 'hs2.R'), ((.129, 1.5, .163), .032, 'hs2.L')): vr.torus((x, y, z), R, .0145, bone=bn, rot=(8, 0, 9))

    # ---- antlers
    an = m.part('antlers', h=.0275, mat='wood', col=BARK, k=.02, bone='head', disp=('ridge', .0045, 24), paint=lambda v: (bark(v), v.col.__setitem__(slice(None), fade(v.col, lin('#8a6a4c'), np.clip((v.y - 2.3) * 3.2, 0, .6)))))
    for pts in ([(.068, 1.97, -.01, .045), (.16, 2.09, -.05, .04), (.31, 2.17, -.11, .035), (.47, 2.26, -.13, .03), (.61, 2.41, -.09, .023), (.69, 2.6, -.01, .0125)], [(.16, 2.09, -.05, .03), (.21, 2.17, .07, .024), (.2, 2.31, .14, .0125)], [(.31, 2.17, -.11, .03), (.33, 2.34, -.12, .024), (.27, 2.55, -.07, .0125)], [(.33, 2.34, -.12, .02), (.42, 2.45, -.14, .017), (.46, 2.58, -.17, .0125)],
                [(.47, 2.26, -.13, .025), (.6, 2.27, -.22, .02), (.75, 2.36, -.26, .0125)], [(.61, 2.41, -.09, .02), (.73, 2.44, -.04, .016), (.83, 2.54, .02, .0125)], [(.45, 2.25, -.13, .024), (.54, 2.27, .0, .019), (.6, 2.38, .1, .0125)],
                [(-.068, 1.97, -.01, .045), (-.17, 2.08, -.05, .04), (-.32, 2.14, -.1, .036), (-.5, 2.19, -.12, .031), (-.66, 2.32, -.1, .023), (-.77, 2.5, -.04, .0125)], [(-.17, 2.08, -.05, .03), (-.23, 2.15, .08, .024), (-.22, 2.28, .15, .0125)], [(-.3, 2.13, -.1, .03), (-.27, 2.32, -.17, .024), (-.19, 2.52, -.16, .0125)],
                [(-.5, 2.19, -.12, .025), (-.61, 2.22, -.24, .02), (-.72, 2.32, -.32, .0125)], [(-.66, 2.32, -.1, .02), (-.79, 2.34, -.03, .016), (-.88, 2.44, .05, .0125)], [(-.46, 2.17, -.11, .025), (-.52, 2.19, .04, .02), (-.56, 2.3, .13, .0125)], [(-.27, 2.32, -.17, .018), (-.35, 2.44, -.22, .014), (-.4, 2.56, -.23, .0125)]): an.tube(pts, n=len(pts) * 3)
    fl = m.part('blossoms', h=.0192, mat='leaf', col=PINK, bone='head', k=.004, paint=lambda v: v.col.__setitem__(slice(None), fade(v.col, lin('#8c2f62'), np.clip(.62 - v.ao, 0, .5) * 1.3)))
    fs = m.part('stamens', h=.016, mat='leaf', col='#c2a14c', bone='head')
    def blossom(at, up, R=.066, bone='head', seed=0.):
        z = unit(np.cross(up, (.13, .3, 1))); x = np.cross(unit(up), z); M = np.column_stack([x, unit(up), np.cross(x, unit(up))])
        S = Frame(fl, at, M); [S.ellipsoid((R * .56 * np.cos(a), R * .16, -R * .56 * np.sin(a)), (R * .53, R * .2, R * .36), rot=(0, np.degrees(a), 0), R=rotm((0, 0, 20)), bone=bone) for a in np.radians(np.arange(5) * 72 + seed * 40)]; Frame(fs, at, M).ellipsoid((0, R * .2, 0), (R * .2, R * .19, R * .2), bone=bone)
    for i, (at, up, R) in enumerate((((.273, 2.545, -.068), (-.2, 1, .5), .078), ((.688, 2.59, -.012), (.3, 1, .4), .07), ((.4, 2.262, -.075), (.1, .8, .8), .088), ((.2, 2.302, .138), (.1, .8, .6), .062), ((-.768, 2.49, -.042), (-.4, 1, .4), .076), ((-.222, 2.272, .148), (-.2, .8, .7), .062), ((-.63, 2.312, -.075), (-.2, .9, .6), .082))): blossom(at, up, R, seed=i * .37)
    lf = m.part('antlerleaves', h=.0225, mat='leaf', col=LEAF2, bone='head', rigid=True, paint=lambda v: v.col.__imul__((.7 + .6 * nz(v, 15))[:, None]))
    for at, d in (((.6, 2.4, -.08), (-.3, .5, .9)), ((.48, 2.27, -.14), (.1, .4, -1)), ((-.68, 2.35, -.1), (-.3, .5, -.9)), ((-.27, 2.34, -.17), (.7, .4, .4)), ((.21, 2.18, .07), (.8, .3, .4))): p0, d = np.array(at), unit(d); leaf(lf, [p0, p0 + d * .075 + (0, .014, 0), p0 + d * .18], [.03, .046, .016], np.cross(d, (0, 1, 0)), n=5)

    # ---- nest and its tenant
    ns = m.part('nest', h=.022, mat='wood', col='#7f6640', bone='head', k=.01, disp=('strands', .006, 40), paint=lambda v: (v.col.__imul__((.55 + .8 * nz(v, 33))[:, None]), v.col.__setitem__(slice(None), fade(v.col, lin('#2a1c12'), np.clip(.55 - v.ao, 0, .5) * 1.3)))); ns.ellipsoid(NEST + (0, -.022, 0), (.1, .042, .1)); ns.torus(NEST + (0, .012, 0), .088, .031)
    for i in range(7): a = i * 2.399; p0 = NEST + (.09 * np.cos(a), .012 + .02 * (i % 3), .09 * np.sin(a)); d = np.array([-np.sin(a) + .45 * np.cos(a), .22 * ((i % 3) - .6), np.cos(a) + .45 * np.sin(a)]); ns.tube([(*(p0 - d * .06), .0115), (*p0, .013), (*(p0 + d * .1), .0105)], n=3)
    bd = m.part('bird', h=.0135, mat='feather', col='#6a5a58', k=.014, paint=lambda v: v.col.__setitem__(slice(None), fade(v.col, lin('#c0713a'), np.clip((v.z - NEST[2]) * 16 - .1, 0, 1) * np.clip(1.3 - np.abs(v.x - NEST[0]) * 22, 0, 1) * np.clip((NEST[1] + .1 - v.y) * 30, 0, 1))))
    N = lambda x, y, z: tuple(NEST + (x, y, z)); bd.ellipsoid(N(0, .048, -.005), (.058, .05, .068), bone='bird'); bd.ellipsoid(N(0, .1, .038), (.041, .038, .04), bone='birdh'); bd.ellipsoid(N(.05, .058, -.02), (.018, .032, .05), bone='bird', rot=(-12, 0, 12), col='#4c4148'); bd.ellipsoid(N(-.05, .058, -.02), (.018, .032, .05), bone='bird', rot=(-12, 0, -12), col='#4c4148'); bd.box(N(0, .072, -.085), (.02, .009, .035), rot=(32, 0, 0), bone='bird', col='#4c4148', rnd=.004)
    be = m.part('birdface', h=.006, mat='horn', col='#b98a34', bone='birdh', rigid=True, noAO=True); be.cone(N(0, .094, .088), .0125, .002, .014, rot=(98, 0, 0))
    for s in (1, -1): be.tube([(*N(s * .012, .106, .0755), .0034), (*N(s * .021, .1015, .0715), .0038), (*N(s * .031, .106, .063), .003)], n=5, mat='hair', col='#120c0e')
    bl = m.part('blanket', h=.0165, mat='leaf', col='#7f9a4a', bone='bird', rigid=True); leaf(bl, [N(0, .055, -.095), N(0, .1, -.055), N(0, .112, -.01), N(0, .088, .03)], [.032, .053, .055, .02], (1, 0, 0), n=7)

    # ---- body
    b = m.part('body', h=.0275, mat='skin', col=SKIN, k=.045, paint=lambda v: (v.col.__imul__((.86 + .26 * nz(v, 22))[:, None]), v.col.__setitem__(slice(None), fade(v.col, lin('#6c8a68'), np.clip(-v.nrm[:, 1] * .7, 0, .6)))))
    b.capsule((0, 1.57, -.015), (0, 1.77, .0), .054, .047, bone='neck'); b.ellipsoid((0, 1.51, -.005), (.145, .105, .09), bone='chest'); b.capsule((-.05, 1.575, -.005), (-.17, 1.558, -.01), .043, .05, bone='clav.R', k=.03); b.capsule((-.18, 1.55, -.01), (-.335, 1.31, -.03), .049, .036, bone='armU.R', k=.03); b.capsule((-.335, 1.31, -.03), (-.46, 1.078, .055), .037, .024, bone='armL.R', k=.03); b.capsule((.04, 1.575, -.005), (.14, 1.56, -.01), .043, .045, bone='clav.L', k=.03)
    def cage(v):
        d = np.sqrt((v.x / .09) ** 2 + ((v.y - 1.31) / .112) ** 2 + ((v.z - .1) / .098) ** 2); w = np.clip((1.02 - d) * 9, 0, 1); g = np.exp(-(v.x ** 2 + (v.y - 1.31) ** 2 + (v.z - .05) ** 2) / .0075)
        v.col[:] *= (.7 + .6 * nz(v, 17))[:, None]; v.col[:] = fade(v.col, lin(RIM), np.clip(np.sin(v.y * 95 + 3.5 * np.abs(np.sin(np.arctan2(v.x, v.z) * 5))) * 2 - 1.1, 0, 1) * .32 * (1 - w)); v.col[:] = fade(v.col, lin('#0d1a10') * (1 - g[:, None]) + lin('#1d7a34') * g[:, None], w); v.em[:] += w * g * 1.5
    bo = m.part('bodice', h=.0285, mat='leaf', col=LEAF, k=.05, disp=('plates', .005, 17), paint=cage)
    with bo.group():
        bo.ellipsoid((0, 1.41, -.01), (.147, .14, .104), bone='chest'); bo.ellipsoid((.066, 1.462, .066), (.07, .066, .058), bone='chest', mirror=True, k=.03); bo.ellipsoid((0, 1.24, -.005), (.104, .15, .086), bone='spine'); bo.ellipsoid((0, 1.05, 0), (.142, .11, .12), bone='hips'); bo.ellipsoid((0, 1.31, .1), (.088, .11, .092), op='sub', k=.012, bone='chest')
    ht = m.part('heart', h=.0125, mat='glow', col=GLOW, bone='heart', k=.014, rigid=True, noAO=True, paint=lambda v: v.col.__setitem__(slice(None), fade(v.col, lin('#0b7a34'), np.clip(nz(v, 60) * 2 - 1.05, 0, 1) * .85))); ht.ellipsoid((.019, 1.333, .058), (.03, .031, .027), mirror=True); ht.ellipsoid((.003, 1.294, .06), (.028, .044, .026)); ht.tube([(.01, 1.35, .055, .012), (.026, 1.382, .05, .011), (.044, 1.402, .04, .009)], n=5); ht.tube([(-.012, 1.35, .055, .012), (-.018, 1.392, .046, .01)], n=4)
    cg = m.part('cage', h=.0155, mat='wood', col='#5e4534', k=.01, paint=lambda v: v.col.__imul__((.6 + .9 * nz(v, 24))[:, None]))
    for i, (y0, w, bn) in enumerate(((1.4, .098, 'chest'), (1.328, .102, 'chest'), (1.254, .092, 'spine'))):
        for s in (1, -1): y = y0 + .014 * s; cg.tube([(s * w, y + .018, .01, .0145), (s * w * 1.02, y + .012, .085, .0155), (s * w * .62, y - .004, .15, .0145), (s * .012, y - .022, .152, .0085)], n=9, bone=bn); thorn(cg, (s * w * .9, y + .008, .118), (s * .8, .5, .6), .052, .0125, bone=bn)
    vn = m.part('vines', h=.0195, mat='wood', col='#4a5a30', k=.01, bone='chest', paint=bark); vn.tube([(.1, 1.2, .07, .012), (.118, 1.3, .07, .013), (.13, 1.4, .1, .012), (.105, 1.5, .115, .012), (.05, 1.555, .078, .009)], mirror=True, n=12)
    bt = m.part('girdle', h=.0205, mat='wood', col=BARK2, bone='hips', rigid=True, paint=bark); [bt.tube([(.137 * np.sin(a), 1.085 + .017 * np.sin(4 * a + f), .118 * np.cos(a), .0145) for a in np.radians(np.linspace(0, 360, 25))], n=30) for f in (0, 3.14)]
    blossom((.098, 1.085, .105), (.65, .25, .75), .085, 'hips', .3)

    # ---- shoulders: leaf mantle on the right, rootstock with bracket fungus on the left, a high collar
    def rimleaf(v): v.col[:] *= (.7 + .5 * nz(v, 11) + .12 * np.clip(v.nrm[:, 1], 0, 1))[:, None]; v.col[:] = fade(v.col, lin('#16281b'), np.clip(.55 - v.ao, 0, .5) * 1.1)
    mt = m.part('mantle', h=.0245, mat='leaf', col=LEAF, bone='clav.R', rigid=True, paint=rimleaf)
    for i, (a, L, lift) in enumerate(((-58, .27, .0), (-14, .34, .012), (32, .34, .012), (74, .28, .0), (-34, .215, .045), (10, .225, .05))):
        t = np.radians(a); d = np.array([-np.cos(t), 0, np.sin(t)]); p0 = np.array([-.095, 1.6 + lift * .6, -.01]); leaf(mt, [p0, p0 + d * L * .35 + (0, .03 + lift * .5, 0), p0 + d * L * .72 + (0, -.01 + lift * .4, 0), p0 + d * L + (0, -.085 + lift * .6, 0)], [.043, .073, .066, .012], (np.sin(t), 0, np.cos(t)), rim=RIM, col='#3f6637' if i > 3 else LEAF, n=7)
    cl = m.part('collar', h=.0255, mat='leaf', col='#6f2550', bone='chest', mirror=True, rigid=True, paint=lambda v: v.col.__setitem__(slice(None), fade(v.col * (.8 + .4 * nz(v, 14))[:, None], lin(PINK), np.clip((v.y - 1.74) * 4, 0, 1) * .7))); leaf(cl, [(.075, 1.56, -.075), (.155, 1.68, -.12), (.215, 1.83, -.125), (.285, 1.99, -.075)], [.055, .079, .068, .012], (.8, -.12, .55), rim='#b9668f', n=9); leaf(cl, [(.13, 1.57, -.04), (.215, 1.66, -.055), (.285, 1.755, -.035), (.355, 1.86, .02)], [.048, .064, .054, .012], (.5, -.2, .8), rim='#b9668f', n=8)

    # ---- root arm: four strands twisting from shoulder to wrist, long wooden fingers
    S, E, W = np.array([.2, 1.57, -.01]), np.array([.395, 1.28, -.035]), np.array([.55, .985, .07])
    ra = m.part('rootarm', h=.0268, mat='wood', col=BARK, k=.012, disp=('ridge', .004, 30), paint=bark); T = np.linspace(0, 1, 15); ctr = np.array([S + (E - S) * t * 2 if t < .5 else E + (W - E) * (t * 2 - 1) for t in T]); ctr[7] += (.012, -.004, -.012); tg = np.gradient(ctr, axis=0)
    for ph0, r0, tw, c in ((0, .036, 1.15, BARK), (2.1, .033, 1.15, '#4a3426'), (4.2, .034, 1.15, '#654a36'), (1.0, .017, 1.9, '#53662f')):
        pts = []
        for t, c0, g in zip(T, ctr, tg): g = unit(g); u = unit(np.cross(g, (0, 0, 1))); w = np.cross(g, u); a = ph0 + tw * 2 * np.pi * t; rho = np.interp(t, [0, .25, .5, .68, 1], [.044, .036, .042, .046, .024]) + (.012 if r0 < .02 else 0); pts.append((*(c0 + rho * (np.cos(a) * u + np.sin(a) * w)), r0 * np.interp(t, [0, .3, .5, .7, 1], [1.12, .95, 1.1, 1.0, .72])))
        ra.tube(pts, n=30, col=c)
    ra.ellipsoid((.578, .93, .088), (.036, .064, .05), rot=(-14, 0, 27), bone='hand.L', k=.025)
    for a_, b_, bn in ((S + (0, .02, 0), E + (S - E) * .12, 'armU.L'), (E + (W - E) * .12, W, 'armL.L')): n_ = ra.capsule(a_, b_, .0005, .0005, bone=bn, k=0, disp=None); n_.k = .07
    ra.ellipsoid((.185, 1.585, -.012), (.088, .066, .078), bone='clav.L', k=.03); ra.tube([(.17, 1.61, .03, .03), (.09, 1.62, .06, .024), (.052, 1.67, .048, .018), (.056, 1.74, .03, .011)], bone='neck', n=9); ra.tube([(.19, 1.57, .05, .028), (.13, 1.535, .09, .022), (.075, 1.52, .092, .016), (.03, 1.525, .088, .005)], bone='chest', n=9); ra.tube([(.2, 1.58, -.05, .03), (.12, 1.55, -.1, .024), (.05, 1.47, -.115, .012)], bone='chest', n=8)
    fr = m.part('rootfingers', h=.0172, mat='wood', col='#6a4d38', k=.012, paint=lambda v: (bark(v), v.col.__setitem__(slice(None), fade(v.col, lin('#2c1e18'), np.clip((.72 - v.y) * 6, 0, .75)))))
    fr.tube([(.585, .935, .115, .021), (.607, .87, .155, .019), (.64, .79, .195, .0225)], bone='fg1', n=6); fr.tube([(.64, .79, .195, .022), (.664, .71, .23, .0165), (.655, .6, .258, .004)], bone='fg1b', n=7); fr.tube([(.6, .92, .09, .022), (.632, .85, .105, .02), (.68, .755, .12, .0235)], bone='fg2', n=6); fr.tube([(.68, .755, .12, .023), (.708, .66, .135, .017), (.7, .53, .16, .004)], bone='fg2b', n=7)
    fr.tube([(.598, .925, .06, .02), (.627, .85, .043, .0185), (.668, .75, .028, .021), (.69, .665, .022, .015), (.682, .56, .036, .004)], bone='fg3', n=11); fr.tube([(.562, .955, .115, .021), (.553, .885, .178, .0195), (.547, .82, .226, .019), (.552, .735, .26, .004)], bone='fgT', n=9)
    fu = m.part('fungus', h=.02, mat='leather', col='#a8794a', bone='clav.L', rigid=True, paint=lambda v: v.col.__setitem__(slice(None), fade(v.col * (.75 + .5 * np.abs(np.sin(np.hypot(v.x - .2, v.z + .01) * 120)))[:, None], lin('#5a3428'), np.clip(-v.nrm[:, 1] * 1.4, 0, 1) * .7)))
    for at, r, ry in (((.262, 1.618, .04), .07, 25), ((.268, 1.592, -.055), .064, -30), ((.225, 1.655, -.015), .052, 0), ((.284, 1.553, .01), .05, 10)): fu.ellipsoid(at, (r, .0165, r * .92), rot=(0, ry, -14))

    # ---- right arm: calla-lily sleeve and a hand closed round the staff
    lily = lambda v: v.col.__setitem__(slice(None), fade(v.col * (.8 + .4 * nz(v, 13))[:, None], lin(PINK), np.clip((1.15 - v.y) * 8, 0, 1) * .8))
    sl = m.part('lilysleeve', h=.0265, mat='leaf', col=PETAL, k=.02, paint=lily); a_, b_ = np.array([-.352, 1.28, -.018]), np.array([-.452, 1.092, .05]); d_ = unit(b_ - a_); e1 = unit(np.cross(d_, (0, 0, 1))); e2 = np.cross(d_, e1)
    with sl.group(): sleeve(sl, a_, b_, .052, .14, bone='armL.R'); sleeve(sl, a_ + d_ * .06, b_ + d_ * .03, .01, .098, op='sub', bone='armL.R')
    q = np.radians(np.linspace(0, 360, 25)); sl.tube([(*(b_ + .134 * (e1 * np.cos(a) + e2 * np.sin(a)) + d_ * .012 * np.sin(3 * a)), .0155) for a in q], n=30, bone='armL.R', col='#c77aa4', k=.006)
    leaf(sl, [(-.4, 1.07, -.02), (-.385, .97, -.06), (-.375, .84, -.085), (-.375, .7, -.075)], [.078, .09, .07, .012], (.62, 0, .78), rim='#c77aa4', bone='sleeve', n=9)
    rh = m.part('handR', h=.0142, mat='skin', col='#93ad84', bone='hand.R', k=.008, rigid=True); rh.ellipsoid((-.477, 1.045, .08), (.021, .043, .034), rot=(0, 25, 0)); C = np.array([-.505, 1.04, .12])
    for i in range(4): rh.tube([(C[0] + .044 * np.cos(q), 1.074 - i * .0235 - .003 * j, C[2] + .044 * np.sin(q), (.0125, .0128, .012, .0115, .01, .0085)[j]) for j, q in enumerate(np.radians([268, 232, 190, 145, 98, 58]))], n=11)
    rh.tube([(-.463, 1.066, .083, .0145), (-.459, 1.083, .125, .0128), (-.474, 1.094, .158, .0105), (-.498, 1.097, .17, .008)], n=7)

    # ---- the staff: living vine, thorny creeper, petal ruff and a head that has opinions
    st = m.part('staff', h=.0245, mat='wood', col='#5b4a2c', k=.014, disp=('ridge', .003, 26), paint=bark)
    st.tube([(-.47, .44, .1, .017), (-.512, .6, .13, .026), (-.498, .83, .108, .027), (-.505, 1.03, .12, .027), (-.518, 1.24, .112, .03), (-.53, 1.42, .1, .036)], bone='staff', n=22); st.tube([(-.53, 1.42, .1, .036), (-.552, 1.51, .055, .035), (-.565, 1.58, .04, .035)], bone='pn1', n=8, col='#4b6a34'); st.tube([(-.565, 1.58, .04, .035), (-.574, 1.67, .045, .035), (-.59, 1.755, .08, .042)], bone='pn2', n=8, col='#4b6a34')
    for dx, dz in ((.06, .03), (-.055, .045), (.0, -.065), (-.05, -.03)): st.tube([(-.475, .47, .102, .018), (-.475 + dx, .4, .102 + dz, .014), (-.475 + dx * 1.7, .33, .102 + dz * 1.9, .009), (-.475 + dx * 2.4, .345, .102 + dz * 2.5, .004)], bone='staff', n=7)
    cv = m.part('creeper', h=.0198, mat='leaf', col='#3d5f2c', bone='staff', k=.006, rigid=True, paint=lambda v: v.col.__imul__((.65 + .7 * nz(v, 21))[:, None])); cy = np.linspace(.5, 1.42, 30); cx, cz = np.interp(cy, [.44, .6, .83, 1.03, 1.24, 1.42], [-.47, -.512, -.498, -.505, -.518, -.53]), np.interp(cy, [.44, .6, .83, 1.03, 1.24, 1.42], [.1, .13, .108, .12, .112, .1])
    q = np.where((cy > .95) & (cy < 1.12), 1.0, 1.0) * (cy - .5) * 17; rr = .034 + .006 * (cy > 1.2); cv.tube(np.column_stack([cx + rr * np.cos(q), cy, cz + rr * np.sin(q), np.full(30, .0145)]), n=52)
    for i in (2, 6, 10, 21, 25): thorn(cv, (cx[i] + .042 * np.cos(q[i]), cy[i], cz[i] + .042 * np.sin(q[i])), (np.cos(q[i]), .5, np.sin(q[i])), .068, .0155, mat='horn', col='#7a5a44')
    for i, dy in ((25, .5), (7, .3)): p0 = np.array([cx[i], cy[i], cz[i]]); d = np.array([-np.cos(q[i]), dy, -np.sin(q[i])]); leaf(cv, [p0, p0 + d * .09 + (0, .015, 0), p0 + d * .19], [.034, .052, .014], np.cross(d, (0, 1, 0)), n=6, col=LEAF2)
    # head, author space: z forward, mouth plane y = 0. The jaw is modelled 24 degrees open (clips close it with -24)
    JR = rotm((24, 0, 0)); JP = PH + (0, -.005, -.04); PJ = JP + JR @ (PH - JP)
    def pskin(v, low=False): q = (((v.pos - PJ) @ JR if low else v.pos - PH)) / PK; inside = np.clip((1 - np.sqrt((q[:, 0] / .096) ** 2 + ((q[:, 1] + .0) / .068) ** 2 + ((q[:, 2] - .115) / .158) ** 2)) * 14, 0, 1); a = np.arctan2(q[:, 0], q[:, 1] + .05); v.col[:] *= (.72 + .55 * nz(v, 24))[:, None]; v.col[:] = fade(v.col, lin(RIM), np.clip(np.cos(a * 7) * 2 - 1.05, 0, 1) * .42 * (1 - inside)); spots = np.clip(np.sin(q[:, 0] * 88) * np.sin(q[:, 2] * 74 + 1) * 3.2 - 1.6, 0, 1) * np.clip((q[:, 1] - .09) * 18, 0, 1) * np.clip((.09 - q[:, 2]) * 14, 0, 1); v.col[:] = fade(v.col, lin('#b9c47e'), spots * .8); v.col[:] = fade(v.col, lin('#a8386c'), inside); v.col[:] = fade(v.col, lin('#3a1026'), inside * np.clip((.06 - q[:, 2]) * 9, 0, 1))
    pu = m.part('plantU', h=.0215, mat='leaf', col='#3f6b34', bone='phead', k=.035, rigid=True, paint=pskin); P = Frame(pu, PH, k=PK)
    with pu.group():
        P.ellipsoid((0, .035, .1), (.108, .082, .172)); P.ellipsoid((0, .072, -.012), (.09, .08, .098)); P.ellipsoid((0, .046, .245), (.052, .034, .052)); P.capsule((.026, .108, .165), (.092, .112, .07), .0155, .019, mirror=True, k=.016); P.ellipsoid((.02, .07, .285), (.012, .012, .014), mirror=True, k=.01)
        P.plane((0, -1, 0), (0, .002, 0), op='clip', k=.006); P.ellipsoid((0, -.012, .118), (.082, .058, .148), op='sub', k=.008)
    pl = m.part('plantL', h=.0215, mat='leaf', col='#55803f', bone='pjaw', k=.03, rigid=True, paint=lambda v: pskin(v, True)); P = Frame(pl, PJ, JR, PK)
    with pl.group(): P.ellipsoid((0, -.018, .1), (.1, .07, .166)); P.ellipsoid((0, -.05, .03), (.072, .055, .09)); P.ellipsoid((0, -.03, .24), (.046, .03, .045)); P.plane((0, 1, 0), (0, -.008, 0), op='clip', k=.006); P.ellipsoid((0, .012, .116), (.076, .054, .142), op='sub', k=.008)
    lp = m.part('plantlips', h=.0178, mat='flesh', col='#a13565', k=.006, rigid=True, noAO=True); tt = m.part('fangs', h=.0138, mat='bone', col='#cdbf92', rigid=True, noAO=True, k=0)
    ring = lambda f, ex, y: ((.099 + ex) * np.sin(f), y, .1 + (.163 + ex) * np.cos(f) + .034 * max(np.cos(f), 0) ** 6)
    for y, bn, fr_ in ((.004, 'phead', (PH, np.eye(3))), (-.012, 'pjaw', (PJ, JR))): Frame(lp, *fr_, PK).tube([(*ring(f, -.002 if y > 0 else -.007, y), .0125) for f in np.radians(np.linspace(-128, 128, 21))], bone=bn, n=36)
    P = Frame(tt, PH, k=PK)
    for f0, L in ((9, .062), (30, .078), (53, .07), (77, .06), (101, .044)):
        for s in (1, -1): f = np.radians(f0 * s); o_ = np.array([np.sin(f), 0, np.cos(f)]); r_ = np.array(ring(f, .001, -.002)); P.tube([(*r_, .0115), (*(r_ + o_ * .018 - (0, L * .5, 0)), .0085), (*(r_ + o_ * .01 - (0, L, 0)), .002)], bone='phead', n=5)
    P = Frame(tt, PJ, JR, PK)
    for f0, L in ((0, .05), (19.5, .066), (41, .07), (65, .058), (89, .046)):
        for s in ((1, -1) if f0 else (1,)): f = np.radians(f0 * s); o_ = np.array([np.sin(f), 0, np.cos(f)]); r_ = np.array(ring(f, -.004, -.008)); P.tube([(*r_, .0115), (*(r_ + o_ * .022 + (0, L * .5, 0)), .0085), (*(r_ + o_ * .016 + (0, L, 0)), .002)], bone='pjaw', n=5)
    tn = m.part('tongue', h=.0155, mat='flesh', col='#d06a92', bone='pjaw', rigid=True, k=.01); P = Frame(tn, PJ, JR, PK); P.tube([(0, -.03, .02, .012), (0, -.022, .14, .013), (.005, -.004, .24, .012)], flat=2.2, n=8); P.tube([(.005, -.004, .235, .012), (.022, .003, .3, .0105), (.05, -.018, .35, .004)], n=6); P.tube([(.005, -.004, .235, .012), (-.012, .003, .3, .0105), (-.035, -.022, .355, .004)], n=6)
    m.part('gullet', h=.0135, mat='glow', col=GLOW, bone='phead', rigid=True, noAO=True).ellipsoid(PH + (0, .004, .05), (.04, .026, .032))
    pe = m.part('planteyes', h=.0098, mat='eye', col='#c3a83a', bone='phead', mirror=False, rigid=True, noAO=True); P = Frame(pe, PH, k=PK)
    for s in (1, -1): P.sphere((s * .066, .094, .139), .0205); P.ellipsoid((s * .073, .0935, .1565), (.0052, .0125, .005), rot=(0, 24 * s, 0), col='#0c0708'); P.sphere((s * .0705, .1015, .1595), .0032, mat='glow', col='#cfd6e0')
    bw = m.part('plantbrows', h=.0165, mat='leaf', col='#2f5528', bone='phead', rigid=True, paint=rimleaf); P = Frame(bw, PH, k=PK); [P.tube([(s * .018, .098, .185, .012), (s * .05, .117, .163, .0145), (s * .088, .121, .12, .0145), (s * .112, .116, .06, .009)], flat=1.7, side=(s * .35, .3, .9), n=8) for s in (1, -1)]
    eb = m.part('plantears', h=.0235, mat='leaf', col='#3f6b34', bone='pear', mirror=False, rigid=True, paint=rimleaf); P = Frame(eb, PH, k=PK)
    for s in (1, -1): leaf(P, [(s * .05, .11, -.05), (s * .12, .165, -.1), (s * .2, .18, -.165), (s * .275, .155, -.235)], [.04, .06, .053, .01], (s * .55, -.3, .75), rim='#9fb564', n=7)
    leaf(P, [(0, .135, -.04), (0, .2, -.085), (0, .225, -.16), (0, .205, -.25)], [.034, .05, .043, .01], (1, 0, 0), rim='#9fb564', n=7)
    rf = m.part('ruff', h=.0245, mat='leaf', col='#a03a72', bone='pn2', rigid=True, paint=lambda v: v.col.__setitem__(slice(None), fade(v.col, lin(PINK), np.clip(np.linalg.norm(v.pos - (PH + (0, -.035, -.045)), axis=1) * 6 - .6, 0, 1) * .8))); ax = unit((0, .55, .83)); c0 = PH + (0, -.035, -.045); u_ = np.array([1., 0, 0]); w_ = np.cross(ax, u_)
    for i in range(7): a = np.radians(i * 360 / 7 + 12); o_ = np.cos(a) * u_ + np.sin(a) * w_; leaf(rf, [c0 + o_ * .03, c0 + o_ * .105 - ax * .008, c0 + o_ * .175 - ax * .04, c0 + o_ * .225 - ax * .1], [.048, .067, .06, .012], np.cross(o_, ax), rim='#d893b8', n=6)

    # ---- the gown: an upside-down flower. sepals, pink petals, broad leaves, dark lining
    def gownguides(p, k=.26):
        guide(p, (0, 1.06, 0), 'hips', k)
        for th, (b1, b2) in CH.items(): guide(p, A(th, .27, .76), b1, k); guide(p, A(th, .52, .3), b2, k); guide(p, A(th, .8, .08), b2, k)
    def leafpaint(ths, rib, rim, tip, r0, r1):
        T_ = np.radians(ths)
        def f(v):
            th = np.arctan2(v.x, v.z); d = (th[:, None] - T_[None] + np.pi) % (2 * np.pi) - np.pi; i = np.abs(d).argmin(1); dd = d[np.arange(len(th)), i]; R = np.hypot(v.x, v.z); s = R * np.sin(dd); tx, tz = np.cos(T_[i]), -np.sin(T_[i]); edge = np.clip(np.abs(v.nrm[:, 0] * tx + v.nrm[:, 2] * tz) * 1.9 - .75, 0, 1); u = R + (1.1 - v.y) * .6
            v.col[:] *= (.68 + .5 * nz(v, 9) + .18 * np.sin((u * 1.0 - np.abs(s) * .9) * 62))[:, None]; v.col[:] = fade(v.col, lin(tip), np.clip((R - r0) / (r1 - r0), 0, 1) * .85); v.col[:] = fade(v.col, lin(rib), np.exp(-(s / .017) ** 2) * .6); v.col[:] = fade(v.col, lin(rim), edge * .75); v.col[:] *= np.clip(.55 + v.ao * .6, .5, 1.05)[:, None]
        return f
    gl = m.part('gown', h=.0435, mat='leaf', col=LEAF, bone=None, k=.012, paint=leafpaint([*CH, *MID], '#6f8d4c', RIM, '#4a7044', .55, 1.0)); Ry, Rr = zip(*((.05, .63), (.09, .61), (.2, .5), (.35, .4), (.5, .32), (.65, .25), (.8, .19), (.95, .135), (1.05, .1))); rl = lambda y, d=.0: float(np.interp(y, Ry, Rr)) + d
    with gl.group(): gl.revolve([(0, 1.05), *[(r, y) for y, r in zip(Ry[::-1], Rr[::-1])], (0, .05)], col='#1b2d20'); gl.cyl((0, .3, 0), .075, .15, op='sub', k=0)   # one solid bell: buried leaf backs cost nothing
    for i, th in enumerate(CH): L = 1 + .05 * np.sin(i * 2.4); leaf(gl, [*[A(th, rl(y, .014), y) for y in (1.0, .8, .55, .31)], A(th + 2, .645, .125), A(th + 4, .82 * L, .08), A(th + 7, .98 * L, .18)], [.07, .125, .165, .182, .17, .125, .02], A(th + 90, 1, 0), rim='#7f9a55', rib='#6f8d4c', n=12)
    for i, th in enumerate(MID): leaf(gl, [A(th, rl(.42, .0), .42), A(th, rl(.23, .012), .23), A(th - 2, .635, .09), A(th - 4, .78, .062), A(th - 6, .9, .13)], [.1, .165, .17, .125, .02], A(th + 90, 1, 0), rim='#66854a', rib='#5a7a44', n=8, col='#264329')
    gownguides(gl)
    gp = m.part('gownpetals', h=.0365, mat='leaf', col=PETAL, bone=None, k=.008, paint=leafpaint(MID, '#6d2350', '#d79ac0', '#bf6096', .26, .64))
    for i, th in enumerate(MID): z = .02 * np.sin(i * 1.9); leaf(gp, [A(th, rl(1.02, .012), 1.02), A(th, rl(.9, .022), .9), A(th, rl(.745, .05), .745 + z), A(th, .39, .605 + z), A(th + 3, .525, .535 + z), A(th + 6, .65, .6 + z)], [.06, .118, .155, .158, .118, .02], A(th + 90, 1, 0), rim='#cf86b0', rib='#6d2350', n=9)
    gownguides(gp)
    gc = m.part('sepals', h=.0305, mat='leaf', col='#456b3a', bone=None, k=.008, paint=leafpaint([*CH], '#86a052', RIM, '#6d8f48', .2, .42))
    for th in CH: leaf(gc, [A(th, .115, 1.085), A(th, .165, .99), A(th, .24, .88), A(th, .325, .795), A(th, .425, .82)], [.044, .078, .083, .06, .012], A(th + 90, 1, 0), rim='#a3b86a', n=7)
    gownguides(gc)

    # ---- creeping roots
    rt = m.part('roots', h=.0375, mat='wood', col='#4c3627', k=.02, disp=('ridge', .006, 17), paint=lambda v: (bark(v), v.col.__imul__(np.clip(.62 + v.y * 5, .6, 1.1)[:, None])))
    for i, (th, bn) in enumerate(((32, 'rF.L'), (-32, 'rF.R'), (90, 'foot.L'), (-90, 'foot.R'), (150, 'rB.L'), (-150, 'rB.R'))):
        s = (1 if i % 2 else -1) * (1 if i < 3 else -.8); o_, t_ = A(th, 1, 0), A(th + 90, 1, 0); P = lambda r, l, y: tuple(o_ * r + t_ * l * s + (0, y, 0)); K = 1 + .07 * np.sin(i * 2.7)
        rt.tube([(*P(.42, 0, .1), .05), (*P(.56, .035, .09), .05), (*P(.72 * K, -.03, .055), .043), (*P(.87 * K, .03, .045), .035), (*P(1.0 * K, -.015, .055), .025), (*P(1.12 * K, .05, .022), .0125)], bone=bn, n=15); rt.tube([(*P(.74 * K, -.025, .055), .033), (*P(.88 * K, -.12, .04), .026), (*P(.99 * K, -.2, .02), .0125)], bone=bn, n=7)

    # ---- hidden props (inside gown and palm until a clip needs them): the snack, the drop, the unlucky flower
    m.part('bead', h=.0085, mat='horn', col='#8a2f1e', bone='bead', rigid=True, noAO=True).ellipsoid((.578, .93, .088), (.015, .013, .02))
    q = .4                                                                                    # flower and drop are authored at 40 % in a hollow under the gown: clips scale them by 2.5
    D = Frame(m.part('drop', hidden=True, h=.0042, mat='glow', col='#6fe6b0', bone='drop', rigid=True, noAO=True, k=.004), (0, .2, .03), k=q); D.sphere((0, 0, 0), .019); D.cone((0, .026, 0), .013, .003, .017)
    D = Frame(m.part('sprout', hidden=True, h=.0062, mat='leaf', col='#6d9a3e', bone='sprout', rigid=True, k=.003, noAO=True), (0, .24, 0), k=q); D.tube([(0, 0, 0, .0145), (.014, .1, .008, .0125), (0, .2, 0, .012), (0, .27, 0, .013)], n=9); [leaf(D, [(0, .05, 0), (s * .06, .1, .015), (s * .135, .112, .03)], [.02, .04, .01], (0, .25, 1), n=6) for s in (1, -1)]
    D = Frame(m.part('daisy', hidden=True, h=.0058, mat='leaf', col='#c9a63c', bone='bloom', rigid=True, noAO=True), (0, .352, 0), rotm((38, 0, 0)), q); [D.ellipsoid((.062 * np.cos(a), .004, .062 * np.sin(a)), (.044, .0145, .0235), rot=(0, -np.degrees(a), 0)) for a in np.radians(np.arange(8) * 45)]; D.ellipsoid((0, .012, 0), (.036, .019, .036), col='#7c4b22')
    return m
