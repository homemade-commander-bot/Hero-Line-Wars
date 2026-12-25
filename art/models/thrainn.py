"""Thrainn, Oathhammer - dwarf runesmith. An anvil for a shell, a hammer bigger than his chest, a beard with luggage in it.
Horn points to his left, hammer and gauntlet on the right. Bones `cup` and `pour` (tankard, ale stream) belong to the taunt."""
from sculpt import *
from extra import *

SKIN, LINEN, LEA, STRAP, WOOL, IRON, STONE, BRZ, HAIR, HAIR2, CY = '#b27757', '#85765b', '#5c3a22', '#38241a', '#48423d', '#3b3e47', '#5a5f68', '#a37c3a', '#6d2d1a', '#944a2b', '#25a8c4'

# angular strokes on a unit square, chiselled rather than written
RUNES = dict(
    oath=[(-.05, -.5, -.05, .5), (-.05, .5, .3, .2), (-.05, .08, .3, -.22), (-.32, -.5, .22, -.5)],
    forge=[(-.32, 0, 0, .34), (0, .34, .32, 0), (.32, 0, 0, -.34), (0, -.34, -.32, 0), (0, -.34, 0, -.56), (-.2, .52, .2, .52)],
    stone=[(-.28, -.5, -.28, .5), (.28, -.5, .28, .5), (-.28, .28, .28, -.08)],
    peak=[(-.36, -.42, 0, .42), (0, .42, .36, -.42), (-.12, -.42, .06, -.02)],
    grudge=[(-.3, .5, .3, .1), (.3, .1, -.3, -.12), (-.3, -.12, .3, -.5)],
    tick=[(-.2, -.45, 0, .45), (0, .45, .22, .1)])

def ax(d, ref=(0, 0, 1)): y = unit(d); x = unit(np.cross(y, ref)); return np.column_stack([x, y, np.cross(x, y)])   # local Y along d
def mix(a, b, t): return tuple(np.asarray(a, float) * (1 - t) + np.asarray(b, float) * t)

def make():
    B = {
        'root': (None, (0, 0, 0)), 'hips': ('root', (0, .54, 0)), 'spine': ('hips', (0, .68, 0)), 'chest': ('spine', (0, .86, -.02)), 'neck': ('chest', (0, 1.10, .04)), 'head': ('neck', (0, 1.18, .08)), 'jaw': ('head', (0, 1.235, .15)),
        'clav*': ('chest', (.15, 1.06, 0)), 'armU*': ('clav*', (.385, 1.04, -.02)), 'armL*': ('armU*', (.60, .83, -.03)), 'hand*': ('armL*', (.745, .59, .06)),
        'fing*': ('hand*', (.842, .525, .066)), 'index*': ('hand*', (.842, .525, .142)), 'thumb*': ('hand*', (.785, .585, .13)), 'hammer': ('hand.R', (-.775, .52, .10)),
        'legU*': ('hips', (.175, .52, 0)), 'legL*': ('legU*', (.225, .30, .035)), 'foot*': ('legL*', (.245, .11, -.02)),
        'lid*': ('head', (.051, 1.3055, .255)), 'brow*': ('head', (.055, 1.364, .27)), 'loupe': ('head', (.115, 1.36, .2)),
        'braidA*': ('jaw', (.12, .97, .305)), 'braidB*': ('braidA*', (.155, .82, .345)), 'braidC*': ('braidB*', (.185, .65, .355)),
        'cup': ('hips', (-.225, .50, -.285)), 'pour': ('hips', (-.213, .63, -.285)),
    }
    m = Model('thrainn', B, 1.55, bounds=((-1.06, -.03, -.76), (.98, 1.66, 1.2)), info={'springs': [{'bones': [f'braid{c}.{s}' for c in 'ABC'], 'stiff': .16, 'grav': 6, 'wind': .3} for s in 'LR'],
        'tip': {'hammer': [-.775, .52, 1.08]}, 'mouth': [0, 1.18, .33], 'cast': [-.775, .52, .9, 'hammer']})

    # ---- runes: every stroke is remembered so the surface round it can catch the light
    segs = []; rn = m.part('runes', h=.0142, mat='glow', col='#1d8ba3', noAO=True, rigid=True); rb = m.part('runesBig', h=.0168, mat='glow', col=CY, noAO=True, rigid=True)
    def rune(name, at, U, V, size, bone, w=.075):
        U, V, at = unit(U), unit(V), np.asarray(at, float); N = np.cross(U, V)
        for x0, y0, x1, y1 in RUNES[name]:
            a, b = (at + size * (U * x + V * y) for x, y in ((x0, y0), (x1, y1))); L = np.linalg.norm(b - a); y = (b - a) / L; q = max(w * size, .0118); p = rb if size > .15 else rn
            p.box((a + b) / 2 - N * .0055, (q, L / 2 + q * .8, .0135), R=np.column_stack([np.cross(y, N), y, N]), rnd=.002, bone=bone); segs.append((a, b))
    def spill(v, amt=.6, r=.034):
        d = np.full(len(v.pos), 9.)
        for a, b in segs: t = np.clip((v.pos - a) @ (b - a) / ((b - a) @ (b - a)), 0, 1); d = np.minimum(d, np.linalg.norm(v.pos - a - t[:, None] * (b - a), axis=1))
        w = np.exp(-(d / r) ** 2) * amt; v.col[:] = fade(v.col, lin('#1f7f90'), w); v.em[:] = np.maximum(v.em, w * .55)
    def iron(v): steel(v); spill(v)
    def brass(v): oldgold(v); spill(v, .35)

    # ---- skin: neck, forearms, left fist
    scars = [((.60, .77, .085), (.70, .70, .10)), ((.63, .80, .07), (.73, .69, .075)), ((.70, .80, -.03), (.74, .66, .02)), ((.66, .66, .12), (.71, .64, .10))]
    def flesh(v):
        v.col[:] *= (.82 + .3 * nz(v, 26))[:, None]; v.col[:] = fade(v.col, lin('#7e4a34'), np.clip(-v.nrm[:, 1] * .55, 0, 1) + .5 * np.clip((.56 - v.y) * 9, 0, .7) * (v.x > .7))
        for a, b in scars: a, b = np.array(a), np.array(b); t = np.clip((v.pos - a) @ (b - a) / ((b - a) @ (b - a)), 0, 1); v.col[:] = fade(v.col, lin('#d3a48c'), .85 * np.exp(-(np.linalg.norm(v.pos - a - t[:, None] * (b - a), axis=1) / .014) ** 2))
        v.col[:] = fade(v.col, lin('#2a201c'), np.clip(nz(v, 13, 3) * 2 - 1.15, 0, .55) * (v.x > .5))                                           # soot up to the elbow
    s = m.part('skin', h=.027, mat='skin', col=SKIN, k=.04, paint=flesh)
    s.capsule((0, 1.06, .0), (0, 1.2, .09), .135, .125, bone='neck'); s.capsule((.585, .85, -.03), (.738, .605, .052), .1, .074, bone='armL*', mirror=True); s.ellipsoid((.645, .765, -.002), (.106, .15, .108), rot=(-12, 0, 31), bone='armL.L')
    def fist(q, sd, c=1., **o):   # closed round a haft that runs along Z through the grip point
        G = np.array([.775, .52, .085]); P = lambda x, y, z, r: (sd * (G[0] + (x - G[0]) * c), G[1] + (y - G[1]) * c, G[2] + (z - G[2]) * c, r * c); S = '.L' if sd > 0 else '.R'
        e = P(.803, .565, .078, 1); q.ellipsoid(e[:3], (.05 * c, .068 * c, .08 * c), bone='hand' + S, **o)
        for i, z in enumerate((.142, .104, .066, .030)): f = 1 - .07 * (i == 3); q.tube([P(.838, .54, z, .027 * f), P(.853, .492, z, .0285 * f), P(.812, .452, z, .027 * f), P(.758, .462, z, .024 * f), P(.737, .497, z, .02 * f)], bone=('index' if i == 0 else 'fing') + S, k=.008, n=9, **o)
        q.tube([P(.785, .588, .13, .031), P(.744, .578, .165, .03), P(.72, .542, .168, .027), P(.722, .503, .152, .021)], bone='thumb' + S, k=.012, n=8, **o); g = P(.778, .515, .088, 1); q.ellipsoid(g[:3], (.036 * c, .042 * c, .062 * c), bone='hand' + S, k=.004, **o)
    h = m.part('fist', h=.0185, mat='skin', col='#a86c4d', k=.02, paint=flesh); fist(h, 1)

    # ---- linen shirt, sleeves rolled; wool breeches
    dU = np.array([.215, -.21, -.01])
    def linen(v): n = nz(v, 9); v.col[:] *= (.72 + .5 * n)[:, None]; v.col[:] = fade(v.col, lin('#3c3026'), np.clip(.5 - v.ao, 0, .5) * 1.1 + np.clip(nz(v, 5, 7) * 1.8 - 1.1, 0, .5)); v.col[:] = fade(v.col, lin('#a3957a'), np.clip(v.nrm[:, 1] - .45, 0, .5) * .7)
    b = m.part('shirt', h=.045, mat='cloth', col=LINEN, k=.08, paint=linen, disp=('ridge', .005, 7))
    b.ellipsoid((0, .72, .02), (.33, .215, .262), bone='spine'); b.ellipsoid((0, .92, -.02), (.35, .225, .24), bone='chest'); b.ellipsoid((.16, 1.075, -.02), (.18, .08, .135), bone='chest', mirror=True)
    b.ellipsoid((.385, 1.03, -.02), (.158, .15, .155), bone='armU*', mirror=True); b.capsule((.41, 1.01, -.02), (.565, .863, -.028), .138, .122, bone='armU*', mirror=True)
    cu = m.part('cuffs', h=.029, mat='cloth', col='#94866a', k=.012, paint=linen, bone='armU*', mirror=True)
    for t, R, r in ((.93, .098, .034), (.80, .108, .03)): hoop(cu, mix((.385, 1.04, -.02), (.60, .83, -.03), t), R, r, M=ax(dU))
    w = m.part('breeches', h=.049, mat='cloth', col=WOOL, k=.07, paint=linen, disp=('ridge', .006, 9)); w.ellipsoid((0, .56, -.01), (.29, .15, .228), bone='hips'); w.capsule((.17, .51, 0), (.222, .30, .035), .168, .138, bone='legU*', mirror=True); w.capsule((.225, .30, .035), (.24, .2, .01), .135, .12, bone='legL*', mirror=True)
    bt = m.part('boots', h=.037, mat='leather', col='#3d2a1e', k=.045, mirror=True, paint=lambda v: (v.col.__imul__((.7 + .5 * nz(v, 12))[:, None]), v.col.__setitem__(slice(None), fade(v.col, lin('#6a5a48'), np.clip((.11 - v.y) * 8, 0, .7)))))
    bt.ellipsoid((.258, .092, .06), (.12, .088, .175), bone='foot*'); bt.ellipsoid((.245, .085, -.075), (.094, .085, .088), bone='foot*'); bt.capsule((.244, .13, -.015), (.228, .245, .02), .112, .124, bone='legL*'); hoop(bt, (.226, .262, .024), .122, .031, M=ax((-.05, .3, .03)), bone='legL*', k=.015)
    bi = m.part('bootiron', h=.031, mat='iron', col=IRON, bone='foot*', mirror=True, rigid=True, paint=steel)
    with bi.group(): bi.ellipsoid((.258, .092, .062), (.13, .098, .187)); bi.plane((0, .25, -1), (0, .06, .13), op='clip'); bi.plane((0, -1, 0), (0, .02, 0), op='clip')
    bi.box((.255, .02, .04), (.112, .02, .185), rnd=.018); hoop(bi, (.258, .083, .135), .117, .013, M=ax((0, .25, -1), (0, 1, 0)), ez=.75)

    # ---- apron: thick, scorched, and older than most kingdoms
    holes = [(.129, .41, .304, .03), (-.18, .345, .292, .036), (-.135, .295, .318, .019), (.225, .30, .268, .022), (-.13, .82, .272, .02)]
    def scorch(v):
        n = nz(v, 11); v.col[:] *= (.7 + .55 * n)[:, None]; v.col[:] = fade(v.col, lin('#8a6240'), np.clip(v.cur * 2.4, 0, .5))
        for x, y, z, r in holes: d = np.linalg.norm(v.pos - (x, y, z), axis=1); v.col[:] = fade(v.col, lin('#120c0a'), np.clip(1.9 - d / r * .85 + .4 * n, 0, .95))
        a = np.degrees(np.arctan2(v.x, v.z)); e = np.maximum(np.exp(-((np.abs(a) - 57) / 2.2) ** 2) * (v.y < .6), np.exp(-((v.y - .262) / .009) ** 2)); st = np.sin(np.where(v.y < .29, a * 1.1, v.y * 210)) > 0; v.col[:] = fade(v.col, lin('#b08a5c'), e * st * .7)
        v.col[:] = fade(v.col, lin('#241812'), np.clip((.36 - v.y) * 3.2, 0, .5))
    ap = m.part('apron', h=.033, mat='leather', col=LEA, paint=scorch, bone=None)
    with ap.group(): ap.ellipsoid((0, .80, .005), (.355, .34, .302), shell=.021); ap.plane((0, 0, -1), (0, 0, .07), op='clip'); ap.plane((0, 1, 0), (0, 1.04, 0), op='clip'); ap.plane((0, -1, 0), (0, .57, 0), op='clip'); ap.plane((1, .55, 0), (.21, 1.0, 0), op='clip'); ap.plane((-1, .55, 0), (-.21, 1.0, 0), op='clip')
    ap.skirt((0, .61, 0), .318, .372, .375, thick=.019, folds=5, amp=.014, ez=.95, arc=(0, 63))
    for x, y, z, r in holes: ap.sphere((x, y, z), r, op='sub', bone=None)
    for at, bn in (((0, 1.0, .24), 'chest'), ((0, .75, .3), 'spine'), ((0, .56, .3), 'hips'), ((0, .4, .33), 'hips'), ((.2, .3, .27), 'legU.L'), ((-.2, .3, .27), 'legU.R')): guide(ap, at, bn, k=.2)

    # ---- belt over the middle braid, buckle, tools of the trade
    be = m.part('belt', h=.029, mat='leather', col=STRAP, bone='hips', rigid=True); A = np.linspace(-np.pi, np.pi, 34)
    be.tube([(.33 * np.sin(a), .60 - .012 * np.cos(a), -.008 + np.cos(a) * (.255 if np.cos(a) < 0 else .292) + .062 * np.exp(-(a / .36) ** 2), .019) for a in A], flat=2.3, side=(0, 1, 0), n=33)
    bz = m.part('brass', h=.0215, mat='gold', col=BRZ, rigid=True, paint=brass, bone='hips'); bz.box((0, .588, .37), (.088, .066, .018), rnd=.006); bz.box((0, .588, .384), (.062, .042, .017), rnd=.004, mat='iron', col=IRON); rune('tick', (0, .588, .402), (1, 0, 0), (0, 1, 0), .066, 'hips', .16)
    tl = m.part('tools', h=.0155, mat='steel', col='#6a6c74', bone='hips', rigid=True, paint=steel)
    for q in (1, -1): tl.tube([(.375, .62, .075 + .012 * q, .0135), (.392, .53, .075 + .022 * q, .0135), (.396, .455, .075, .0145), (.398, .37, .075 - .03 * q, .0135), (.396, .30, .075 - .006 * q, .0125)], n=14)
    tl.sphere((.398, .455, .075), .02, mat='gold', col=BRZ); be.box((.372, .575, .075), (.02, .035, .045), rnd=.01)
    for i in range(3): z = .15 - .042 * i; x = -.338 - .012 * i; tl.capsule((x, .60, z), (x - .006, .69 + .012 * (i % 2), z + .008), .0165, .015, mat='wood', col='#6b4a2c'); tl.box((x - .007, .705 + .012 * (i % 2), z + .008), (.018, .0125, .018), rnd=.004)
    be.box((-.352, .55, .108), (.026, .066, .068), rnd=.014, rot=(0, -14, 0)); be.ellipsoid((-.345, .54, -.07), (.062, .078, .072))   # chisel roll, pouch
    ky = m.part('keys', h=.0155, mat='iron', col='#5a4d3c', bone='hips', rigid=True, paint=steel); hoop(ky, (.365, .53, -.055), .042, .0125, M=ax((1, .1, 0)))   # keys to doors nobody will open again
    for i, (a, L) in enumerate(((-20, .11), (22, .125))): d = np.array([.12, -np.cos(np.radians(a)), np.sin(np.radians(a))]); p0 = np.array([.368, .50, -.055 + .03 * (i - .5)]); ky.capsule(p0, p0 + d * L, .0125); ky.box(p0 + d * L * .88 + (0, 0, .02), (.0125, .021, .018), rnd=.003)

    # ---- head
    HC, HK = np.array([0, 1.30, .13]), 1.38; rg = np.random.default_rng(11); fr = rg.normal(size=(90, 3)); fr[:, 1] = np.abs(fr[:, 1]) + .15; fr = np.array([0, .02, -.01]) + fr / np.linalg.norm(fr, axis=1)[:, None] * (.098, .118, .115)
    fr = np.vstack([fr, [(sx * x, y, z) for sx in (1, -1) for x, y, z in ((.05, -.018, .1), (.062, -.03, .093), (.043, -.034, .107), (.07, -.012, .085), (.02, -.03, .15), (.008, -.02, .158))]])
    def crown(v, q):
        d = np.min(np.linalg.norm(q[:, None] - fr[None], axis=2), axis=1); v.col[:] = fade(v.col, lin('#6b3a22'), np.clip(1.3 - d / .0058, 0, 1) * .42); x, y, z = q.T; n = nz(v, 60)
        so = sum(np.exp(-((x + .052 - .025 * i - .12 * z) / .0085) ** 2) * np.clip((z + .035) * 40, 0, 1) * np.clip((.075 - .012 * abs(i - 1.4) - z) * 30, 0, 1) for i in range(4)) + 1.1 * np.exp(-((x + .02) ** 2 + (z + .055) ** 2) / .027 ** 2)   # a sooty hand, dragged over the scalp
        so = so * (y > .06) + .8 * np.exp(-((x + .062) ** 2 + (y + .008) ** 2) / .02 ** 2) * (z > .03); v.col[:] = fade(v.col, lin('#1e1816'), np.clip(so * (.35 + .7 * n), 0, .82))
        v.col[:] = fade(v.col, lin('#d9a184'), np.clip(y - .1, 0, .03) * 9 * (1 - np.clip(so, 0, 1)))
    H, F = human_face(m, HC, HK, skin=SKIN, lip='#8c4b3c', iris='#4c93a0', brow=HAIR, nose=1.52, ridge=1.35, eye=1.04, smile=-.25, frown=.55, lid='lid*', browb='brow*', jaw='jaw', blush='#a8452f', paint=crown, h=.0144)
    for i in range(3): F['brows'].tube([(*H(.010 + .025 * i, .043 - .003 * i, .122 - .010 * i), .014), (*H(.026 + .030 * i, .057 - .007 * i, .138 - .017 * i), .0155), (*H(.05 + .036 * i, .067 - .018 * i, .138 - .025 * i), .004)], bone='brow*', n=6)
    fc = F['face']; fc.ellipsoid((.148, 1.288, .108), (.026, .054, .038), rot=(8, -22, -14), mirror=True, k=.02); fc.ellipsoid((.168, 1.292, .118), (.014, .034, .02), rot=(8, -22, -14), mirror=True, op='sub', k=.01)
    mw = m.part('maw', h=.0105, mat='void', col='#1c0706', bone='head', noAO=True); mw.ellipsoid((0, 1.186, .272), (.046, .022, .03)); mw.box((0, 1.2, .296), (.03, .008, .006), rnd=.004, mat='bone', col='#c9b48c')
    # loupe on its strap: left eye
    sk = (np.array([0, 1.3276, .1162]), np.array([.1352, .163, .1587])); lp = m.part('loupeStrap', h=.0175, mat='leather', col=STRAP, bone='head', rigid=True); rope(lp, rim(*sk, unit((.16, 1, -.22)), (.05, 1.34, .24), N=30, off=.007), .0085, flat=1.9, side=(0, 1, 0))
    lo = m.part('loupe', h=.0115, mat='gold', col=BRZ, bone='loupe', rigid=True, paint=oldgold); E = np.array([.053, 1.308, .292]); Mz = ax((.1, 0, 1), (0, 1, 0))
    with lo.group(): lo.cyl(E, .043, .034, R=Mz, rnd=.004); lo.cyl(E + (0, 0, .02), .031, .03, R=Mz, op='sub')
    hoop(lo, E + (.003, 0, .033), .039, .0098, M=Mz); hoop(lo, E + (-.002, 0, -.018), .044, .0095, M=Mz); lo.capsule((.098, 1.33, .27), (.125, 1.35, .205), .0095); lo.cyl((.053, 1.36, .3), .008, .016, mat='iron', col=IRON)
    gl = m.part('lens', h=.0095, mat='eye', col='#aebfbd', bone='loupe', rigid=True, noAO=True); gl.ellipsoid(E + (.002, 0, .014), (.034, .034, .013), rot=(0, 6, 0)); L = E + (-.001, -.003, .0205)   # one enormous, suspicious eye
    m.part('lensIris', h=.0068, mat='eye', col='#2c7f90', bone='loupe', rigid=True, noAO=True).ellipsoid(L, (.0185, .0185, .0078), rot=(0, 6, 0)); m.part('lensPupil', h=.0052, mat='eye', col='#070809', bone='loupe', rigid=True, noAO=True).ellipsoid(L + (0, 0, .0042), (.0088, .0088, .0052)); m.part('lensGlint', h=.0042, mat='glow', col='#b9d6dc', bone='loupe', rigid=True, noAO=True).sphere(L + (.0085, .0095, .0058), .0044)
    er = m.part('earring', h=.0085, mat='gold', col=BRZ, bone='head', rigid=True, noAO=True); hoop(er, (-.158, 1.222, .112), .02, .0062, M=ax((1, 0, .3)))

    # ---- hair: bald on top, a gale at the sides
    def copper(v): v.col[:] *= (.62 + .62 * nz(v, 22))[:, None]; v.col[:] = fade(v.col, lin('#3a1208'), np.clip(.55 - v.ao, 0, .5)); v.col[:] = fade(v.col, lin('#b5703f'), np.clip(v.nrm[:, 1] - .3, 0, .5) * .45)
    hr = m.part('hair', h=.025, mat='hair', col=HAIR, k=.022, bone='head', disp=('strands', .006, 30), paint=copper); hl = m.part('hair2', h=.024, mat='hair', col=HAIR2, k=.015, bone='head', disp=('strands', .005, 32), paint=copper)
    hr.ellipsoid((.108, 1.30, .035), (.055, .085, .085), mirror=True); hr.ellipsoid((0, 1.262, -.018), (.115, .09, .058))
    for i in range(9):
        a = np.radians(98 + i * 10.2); d = np.array([np.sin(a), 0, np.cos(a)]); u = rg.uniform(-1, 1, 4); q = np.array([.118 * d[0], 1.345 - .012 * i * .3 - .02 * (i % 2), .115 + .142 * d[2]]); L = .155 + .035 * u[0] + .03 * (i in (1, 2, 3)); up = .03 + .035 * u[1]; tw = np.array([d[2], 0, -d[0]]) * .03 * u[2]
        for sd in (1, -1):
            if i == 8 and sd < 0: continue
            f = np.array([sd, 1, 1]); pts = [(*(q * f), .03), (*((q + d * L * .4 + (0, .012, 0)) * f), .034), (*((q + d * L * .8 + (0, up * .55, 0) + tw) * f), .021), (*((q + d * L * 1.15 + (0, up * 1.5, 0) + tw * 2) * f), .003)]; (hl if (i + (sd > 0)) % 2 else hr).tube(pts, n=9)
            q2 = q - (0, .07, 0) + d * .012; (hr if (i + (sd > 0)) % 2 else hl).tube([(*(q2 * f), .03), (*((q2 + d * L * .38 - (0, .02, 0)) * f), .033), (*((q2 + d * L * .72 - (0, .055, 0) + tw) * f), .019), (*((q2 + d * L * .95 - (0, .06 - up, 0) + tw) * f), .003)], n=9)
    for sd in (1, -1): hl.tube([(sd * .128, 1.365, .165, .015), (sd * .148, 1.36, .12, .024), (sd * .178, 1.362, .05, .02), (sd * .225, 1.40, -.02, .003)], n=10); hr.tube([(sd * .135, 1.335, .175, .014), (sd * .139, 1.27, .175, .022), (sd * .135, 1.2, .195, .03), (sd * .125, 1.12, .24, .03)], n=9, bone='jaw')

    # ---- the beard
    bd = m.part('beard', h=.0245, mat='hair', col=HAIR, k=.022, disp=('strands', .007, 26), paint=copper); b2 = m.part('beard2', h=.0235, mat='hair', col=HAIR2, k=.012, disp=('strands', .006, 28), paint=copper)
    bd.ellipsoid((0, 1.095, .215), (.158, .115, .095), bone='jaw'); bd.ellipsoid((0, .995, .262), (.165, .085, .066), bone='jaw')
    for g in (-1, 0, 1):
        for i in range(5):
            x = g * .098 + (i - 2) * .024; o = (i - 2) * .016; (b2 if (i + g) % 2 else bd).tube([(x, 1.152 + 2.6 * x * x, .300 - 3.6 * x * x, .017), (x * 1.08, 1.08, .325 - 1.2 * x * x, .027), (g * .118 + o * 1.35, 1.0, .336, .028), (g * .122 + o * .8, .945, .33, .02)], bone='jaw', n=10)
    def plait(pts, r0, r1, bones, x0=0):
        for i, q in enumerate(pts): r = r0 + (r1 - r0) * i / (len(pts) - 1); t = 1 if i % 2 else -1; (b2 if i % 2 else bd).ellipsoid((q[0] + t * r * .34, q[1], q[2] + .004 * t), (r * .74, r * 1.32, r * .86), bone=bones[i], rot=(0, 0, t * 42), k=.007)
    for sd, S in ((1, '.L'), (-1, '.R')):
        P = [(sd * x, y, z) for x, y, z in ((.126, .905, .336), (.137, .86, .345), (.149, .815, .352), (.160, .77, .357), (.170, .725, .36), (.178, .68, .36), (.186, .635, .36), (.192, .59, .358), (.197, .545, .355))]; plait(P, .062, .048, [f'braid{c}{S}' for c in 'AAABBBCCC'])
        b2.tube([(sd * .20, .475, .352, .034), (sd * .203, .42, .354, .031), (sd * .20, .345, .358, .003)], bone='braidC' + S, n=8)
    plait([(0, .905, .35), (0, .86, .359), (0, .815, .366), (0, .77, .37), (0, .725, .369), (0, .68, .362)], .06, .053, ['jaw', 'chest', 'chest', 'spine', 'spine', 'hips']); plait([(0, .505, .352), (0, .462, .357), (0, .43, .36)], .049, .043, ['hips'] * 3); b2.tube([(0, .415, .36, .03), (.004, .36, .364, .026), (0, .29, .366, .003)], bone='hips', n=8)
    mu = m.part('moustache', h=.0185, mat='hair', col=HAIR2, k=.012, bone='head', disp=('strands', .004, 34), paint=copper)
    for sd in (1, -1):
        for i in range(4): e = i * .013; mu.tube([(sd * .006, 1.212 - e * .5, .328 - e * .3, .014), (sd * .052, 1.208 - e, .342, .0205), (sd * .112, 1.163 - e * 1.25, .322 - e * .2, .0215), (sd * (.166 - e * .3), 1.092 - e * 1.4, .318, .0165), (sd * (.212 - e * .8), 1.058 - e * 1.2, .325, .010), (sd * (.243 - e * 1.4), 1.082 - e * 1.9, .33, .003)], n=14)
    # rings and rune beads: one for every smith who did not come up again
    for sd, S in ((1, '.L'), (-1, '.R')):
        hoop(bz, (sd * .124, .945, .33), .048, .0175, M=ax((-.1 * sd, 1, -.1)), bone='braidA' + S); hoop(bz, (sd * .199, .495, .353), .038, .0165, bone='braidC' + S); hoop(bz, (sd * .166, .75, .358), .05, .0155, M=ax((-.1 * sd, 1, 0)), bone='braidB' + S)
        for x, y, z, bn in ((.124, .945, .39, 'braidA'), (.166, .75, .418, 'braidB'), (.199, .495, .402, 'braidC')): rn.box((sd * x, y, z), (.013, .016, .011), rnd=.004, bone=bn + S)
    hoop(bz, (0, .945, .345), .047, .0175, bone='jaw'); rn.box((0, .945, .403), (.014, .018, .011), rnd=.004, bone='jaw'); hoop(bz, (0, .395, .36), .033, .0165)

    # ---- the anvil
    A0, AR = np.array([-.055, .705, -.462]), rotm((20, 0, 0)) @ rotm((0, 0, 6)); an = m.part('anvil', h=.034, mat='iron', col='#2b2d34', bone='chest', rigid=True, k=.02, disp=('dents', .004, 7)); W = Frame(an, A0, AR); aU, aV, aN = AR[:, 0], AR[:, 1], AR[:, 2]
    def anvil(v):
        q = (v.pos - A0) @ AR; n = nz(v, 9); v.col[:] *= (.7 + .55 * n)[:, None]; top = np.clip((q[:, 1] - .385) * 90, 0, 1); horn = np.clip((q[:, 0] - .3) * 5, 0, 1)
        v.col[:] = fade(v.col, lin('#6a6e77'), top * .5 + np.clip(v.cur * 2.4, 0, .6) + horn * .12); v.col[:] = fade(v.col, lin('#4c2e1d'), np.clip(nz(v, 10, 5) * 2 - 1.15, 0, .6) * (1 - top) * .9); spill(v, .75, .04)
    an.paint = anvil
    W.box((-.02, .045, 0), (.275, .045, .152), rnd=.016); W.box((-.02, .11, 0), (.19, .035, .12), rnd=.012, k=.035); W.box((-.02, .20, 0), (.118, .10, .092), rnd=.02, k=.06); W.box((-.05, .285, 0), (.2, .035, .12), rnd=.012, k=.05)
    W.box((-.09, .345, 0), (.34, .053, .156), rnd=.01, k=.02); W.box((.28, .328, 0), (.055, .044, .132), rnd=.01, k=.012); W.tube([(.28, .315, 0, .116), (.41, .322, 0, .098), (.55, .345, 0, .064), (.69, .395, 0, .013)], n=16, k=.02)
    W.box((-.365, .40, .055), (.027, .04, .027), rnd=.003, op='sub', k=0); W.cyl((-.365, .40, -.065), .019, .04, op='sub', k=0)
    for x, y, z, r in ((-.2, .4, -.164, .026), (.04, .398, .165, .028), (-.44, .4, -.12, .024), (.2, .4, -.16, .02), (.12, .0, -.16, .03)): W.sphere((x, y, z), r, op='sub', k=.004)
    aw = lambda x, y, z: A0 + AR @ np.array([x, y, z], float)
    rune('oath', aw(-.02, .195, -.094), -aU, aV, .185, 'chest', .085); rune('grudge', aw(-.05, .399, 0), -aU, aN, .2, 'chest', .075)
    for x in (-.33, -.055): rune('tick', aw(x, .345, -.157), -aU, aV, .085, 'chest', .13)
    for x, r0, up in ((.385, .102, 0), (.475, .084, .012), (.56, .062, .032)):      # chevrons cut round the horn
        P = [aw(x + dx, .322 + up + r0 * np.cos(a) * 1.02, r0 * np.sin(a) * 1.02) for a, dx in ((np.radians(-128), .022), (np.radians(-86), 0), (np.radians(-42), -.028), (np.radians(4), 0), (np.radians(50), .024))]; rope(rb, P, .0135, n=10, bone='chest'); segs += list(zip(P, P[1:]))
    # luggage straps round the anvil's shoulders, harness over his own
    st = m.part('straps', h=.031, mat='leather', col='#46301f', bone='chest', rigid=True, paint=lambda v: v.col.__imul__((.65 + .6 * nz(v, 17))[:, None])); Z = Frame(st, A0, AR)
    for x in (-.235, .155): Z.box((x, .342, 0), (.036, .067, .17), rnd=.012)
    for sd in (1, -1):
        P = np.array([(sd * x, y, z) for x, y, z in ((.19, 1.10, -.24), (.205, 1.22, -.1), (.21, 1.22, .06), (.215, 1.10, .22), (.235, .95, .30), (.29, .82, .28), (.40, .74, .1), (.40, .78, -.12), (.26, .82, -.30))]); D = np.array([(0, .93, 0)] * 9) - P; D[1:3] = (0, -1, 0); st.tube([(*q, .0215) for q in hug(b, P, D, .006)], flat=2.0, side=[(1, 0, 0)] * 5 + [(.6, .8, 0)] + [(0, 1, 0)] * 3, n=30)
        c = hug(b, [(sd * .212, 1.17, .16)], unit(np.array([0, -.75, -.66])), .024)[0]; bz.box(c, (.05, .038, .0165), rnd=.004, bone='chest', rot=(-46, 0, 0)); bz.box(c + (0, .010, .010), (.024, .016, .0165), rnd=.003, bone='chest', rot=(-46, 0, 0), mat='iron', col=IRON)

    # ---- gauntlet: right arm, one size too large on purpose
    E0, W0 = np.array([-.60, .83, -.03]), np.array([-.745, .59, .06]); fd = unit(W0 - E0); out = np.array([-.8, .55, .12]); out = unit(out - fd * (out @ fd)); ga = m.part('gauntlet', h=.028, mat='iron', col='#4b4f5a', bone='armL.R', rigid=True, paint=iron)
    with ga.group(): sleeve(ga, mix(E0, W0, .10), mix(E0, W0, .92), .158, .112, rnd=.008); sleeve(ga, mix(E0, W0, -.1), mix(E0, W0, .3), .14, .118, op='sub')
    sleeve(ga, mix(E0, W0, .34), mix(E0, W0, .62), .157, .134, rnd=.008); ga.ellipsoid(E0 + out * .05 + (0, .01, -.045), (.088, .095, .088), bone='armU.R'); ga.box(E0 * .45 + W0 * .55 + out * .125, (.058, .098, .028), R=np.column_stack([np.cross(fd, out), fd, out]), rnd=.01)
    gb = m.part('gauntletTrim', h=.0225, mat='gold', col=BRZ, bone='armL.R', rigid=True, paint=brass); [hoop(gb, mix(E0, W0, t), R, r, M=ax(fd)) for t, R, r in ((.11, .15, .019), (.90, .106, .0185))]; gb.sphere(E0 + out * .13 + (0, .012, -.055), .027, bone='armU.R')
    rune('peak', E0 * .45 + W0 * .55 + out * .155, np.cross(-fd, out), -fd, .125, 'armL.R', .095)
    gh = m.part('gauntletHand', h=.021, mat='iron', col='#50545f', k=.006, rigid=True, paint=iron); fist(gh, -1, 1.2); K = np.array([-.878, .55, .088]); gh.box(K, (.02, .062, .098), rnd=.012, rot=(0, 0, -8), bone='hand.R'); [gb.sphere(K + (-.02, -.036, z), .0195, bone='hand.R') for z in (.068, .023, -.022, -.067)]

    # ---- the hammer that built the mountain: haft along +Z, striking faces up and down
    C = np.array([-.775, .52, .90]); oct_ = lambda a, c: [(-a, -c), (-c, -a), (c, -a), (a, -c), (a, c), (c, a), (-c, a), (-a, c)]
    def rock(v): v.col[:] *= (.62 + .6 * nz(v, 9))[:, None]; v.col[:] = fade(v.col, lin('#2b2c31'), np.clip(.5 - v.ao, 0, .5) * 1.2); v.col[:] = fade(v.col, lin('#8d9097'), np.clip(v.cur * 2, 0, .4)); spill(v, .9, .042)
    hs = m.part('hamStone', h=.029, mat='stone', col=STONE, bone='hammer', rigid=True, paint=rock, disp=('chisel', .006, 8)); hs.box(C, (.15, .20, .15), rnd=.012)
    hi = m.part('hamIron', h=.0315, mat='iron', col=IRON, bone='hammer', rigid=True, paint=lambda v: (iron(v), v.col.__setitem__(slice(None), fade(v.col, lin('#8d929c'), np.clip(v.cur * 2.4, 0, .5) + .35 * (np.abs(v.y - .52) > .345)))), disp=('dents', .0035, 8))
    hb = m.part('hamBrass', h=.0275, mat='gold', col=BRZ, bone='hammer', rigid=True, paint=brass)
    for q in (1, -1):
        for a, c, y, H2 in ((.192, .142, .258, .05), (.176, .13, .322, .02), (.152, .112, .346, .012)): hi.extrude(oct_(a, c), H2, at=C + (0, q * y, 0), rot=(90, 0, 0))
        hb.box(C + (0, q * .196, 0), (.171, .022, .171), rnd=.005); rune('grudge', C + (0, q * .359, 0), (1, 0, 0), (0, 0, -q), .19, 'hammer', .08)
        rune('oath' if q < 0 else 'stone', C + (q * .152, 0, 0), (0, 0, -q), (0, 1, 0), .235, 'hammer', .07)
        for z in (1, -1): hb.box(C + (q * .144, 0, z * .144), (.021, .19, .021), rnd=.005)
    rune('peak', C + (0, 0, .153), (1, 0, 0), (0, 1, 0), .24, 'hammer', .07); hb.cone(C + (0, 0, -.185), .078, .05, .04, ez=1, rot=(-90, 0, 0)); g = lambda z, r: (-.775, .52, .10 + z, r)
    hf = m.part('haft', h=.025, mat='wood', col='#432b1c', bone='hammer', rigid=True, disp=('ridge', .002, 20)); hf.tube([g(-.40, .029), g(.1, .031), g(.66, .034)], n=16); hw = m.part('wraps', h=.0235, mat='leather', col='#5a3622', bone='hammer', rigid=True, disp=('rings', .0035, 34)); hw.tube([g(-.33, .036), g(-.12, .037)], n=6); hw.tube([g(-.05, .038), g(.17, .038)], n=6); hw.tube([g(.38, .039), g(.52, .040)], n=5)
    [hoop(hb, g(z, 0)[:3], .035, .019, M=ax((0, 0, 1), (0, 1, 0))) for z in (-.095, .2, .355, .55)]; hb.box(g(-.41, 0)[:3], (.046, .046, .038), rnd=.012); hi.box(g(-.452, 0)[:3], (.034, .034, .014), rnd=.008)
    for x, y, L in ((.052, .012, .17), (-.03, -.05, .13)):       # beard rings of the dead, tied under the head
        hw.capsule(C + (x, y, -.2), C + (x * 1.15, y * 1.15, -.2 - L), .0135, disp=None); [hoop(hb, C + (x * 1.1, y * 1.1, -.2 - L * f), .016, .0165, M=ax((0, 0, 1), (0, 1, 0))) for f in ((.45, .95) if x > 0 else (.9,))]

    # ---- tankard on the back of the belt; the "spoon" in it is the ale stream the taunt pours
    K = np.array([-.225, .50, -.285]); cp = m.part('cup', h=.018, mat='wood', col='#7a5230', bone='cup', rigid=True)
    with cp.group(): cp.cone(K, .05, .058, .06, rnd=.006); cp.cone(K + (0, .03, 0), .03, .04, .06, op='sub')
    cp.tube([(*(K + (-.045, .035, 0)), .0135), (*(K + (-.098, .03, 0)), .0135), (*(K + (-.098, -.03, 0)), .0135), (*(K + (-.045, -.035, 0)), .0135)], n=10); [cp.torus(K + (0, y, 0), R, .0135, mat='iron', col=IRON) for y, R in ((-.036, .05), (.038, .055))]
    m.part('ale', h=.014, mat='crystal', col='#c9862a', bone='cup', rigid=True, em=.5).ellipsoid(K + (0, .028, 0), (.042, .012, .042)); m.part('stream', h=.012, mat='crystal', col='#d8962e', bone='pour', rigid=True, em=.9, noAO=True).tube([(*(K + (.012, .13, 0)), .0125), (*(K + (.012, .07, 0)), .0105), (*(K + (0, .02, 0)), .0095)], n=8)
    return m
