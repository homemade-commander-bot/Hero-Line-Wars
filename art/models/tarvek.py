"""Tarvek, the Wallwright - stout siege engineer under a pack frame with its own crane.
Bones that clips must hide (scale .001) when unused: tool (in hand) / toolP (planted copy), bp, frost, crankB, bucket, wire*, match, flag1."""
from sculpt import *
from extra import *

OL, OLL, LEA, WOOD, WOODD, BR, IR, ST = '#555736', '#7a7549', '#5e3d23', '#7b512d', '#4a2f1b', '#b8963c', '#434349', '#74777f'
SKIN, LINEN, HAIR, GREY, BLUE, PAPER, TRO = '#b27f5c', '#9d9078', '#5f4a2c', '#8b7f6a', '#2c5c92', '#b0a68f', '#3a3029'

def ax(d, up=(0, 0, 1)):
    y = unit(d); x = np.cross(y, up); x = unit(x) if np.linalg.norm(x) > 1e-3 else np.array([1., 0, 0]); return np.column_stack([x, y, np.cross(x, y)])
def gearpoly(n, r0, r1): w = 2 * np.pi / n; return [(r * np.cos((i + d) * w), r * np.sin((i + d) * w)) for i in range(n) for d, r in ((-.31, r0), (-.19, r1), (.19, r1), (.31, r0))]
def cloth(lo, hi, dust='#6b5a44'):
    def f(v):
        g = np.clip((v.y - lo) / (hi - lo), 0, 1); v.col[:] *= (.58 + .52 * g + .34 * (nz(v, 10) - .5))[:, None]
        v.col[:] = fade(v.col, v.col * .42, np.clip(.62 - v.ao, 0, .6) * 1.2); v.col[:] = fade(v.col, lin(dust), np.clip((.62 - v.y) * 3, 0, 1) * nz(v, 17, 3) * .5)
    return f
def timber(v): n = nz(v, 7, 5); v.col[:] *= (.68 + .58 * n)[:, None]; v.col[:] = fade(v.col, lin('#25160d'), np.clip(.64 - v.ao, 0, .6) * 1.3)
def hide(v): v.col[:] *= (.72 + .5 * nz(v, 12, 2))[:, None]; v.col[:] = fade(v.col, lin('#1d110a'), np.clip(.6 - v.ao, 0, .6) * 1.2)

STAY = {'root', 'toolP', 'frost', 'legU*', 'legL*', 'foot*'}; HEADB = {'head', 'jaw', 'lid*', 'brow*', 'mous*', 'helm', 'flame'}; HANDB = {'fing*', 'thumb*'}
LEGP = {'legs', 'boots', 'toecaps', 'kneepads', 'ptoolHaft', 'ptoolIron', 'ptoolBrass', 'frostcore'}; HEADP = {'face', 'eyes', 'iris', 'pupil', 'glint', 'lids', 'lip', 'ears', 'goggles', 'gstrap', 'lensglint', 'browsT', 'moustache', 'hair', 'helmet', 'candle', 'flame'}
DROP, HP, HS, GP, GS = np.array([0, -.1, 0]), np.array([0, 1.47, .02]), 1.15, np.array([.61, .79, .055]), 1.2
def place(n, q): q = np.asarray(q, float); return (HP + (q - HP) * HS if n in HEADB else GP + (q - GP) * GS if n in HANDB else q) + DROP
def settle(m):
    fr = m.bi['frost']
    for p in m.parts:
        if p.name in LEGP: continue
        c, k = (HP, HS) if p.name in HEADP else (GP, GS) if p.name == 'hands' else (HP * 0, 1.)
        for n in p.nodes:
            if n.bone == fr: continue
            M = np.array(n.M[:]).reshape(3, 4); Mi, tr = M[:, :3], M[:, 3]; tr = tr + Mi @ (c - (DROP + c) / k); Mi = Mi / k; n.M[:] = np.column_stack([Mi, tr]).ravel().tolist(); n.scale *= k; n.k *= k
        def moved(v, f=p.paint, c=c, k=k): v.pos = c + (v.pos - DROP - c) / k; v.x, v.y, v.z = v.pos[:, 0], v.pos[:, 1], v.pos[:, 2]; f(v)
        if p.paint: p.paint = moved

def make():
    HC, HK = np.array([0, 1.62, .075]), 1.3
    B = {
        'root': (None, (0, 0, 0)), 'hips': ('root', (0, .84, 0)), 'spine': ('hips', (0, .97, 0)), 'chest': ('spine', (0, 1.14, -.01)), 'neck': ('chest', (0, 1.38, .01)), 'head': ('neck', (0, 1.47, .03)), 'jaw': ('head', (0, 1.55, .1)),
        'lid*': ('head', (.0588, 1.6252, .1881)), 'brow*': ('head', (.062, 1.71, .235)), 'mous*': ('head', (.02, 1.545, .24)), 'helm': ('head', (0, 1.74, -.1)), 'flame': ('helm', (.005, 1.985, .085)),
        'clav*': ('chest', (.1, 1.31, 0)), 'armU*': ('clav*', (.3, 1.3, -.02)), 'armL*': ('armU*', (.455, 1.06, -.015)), 'hand*': ('armL*', (.595, .82, .05)), 'fing*': ('hand*', (.668, .765, .06)), 'thumb*': ('hand*', (.592, .79, .105)),
        'tool': ('hand.R', (-.63, .728, .06)), 'toolP': ('root', (-1.0, 0, .35)),
        'legU*': ('hips', (.15, .72, 0)), 'legL*': ('legU*', (.19, .415, .03)), 'foot*': ('legL*', (.205, .115, -.02)), 'coatB': ('hips', (0, .8, -.2)), 'coatB2': ('coatB', (0, .62, -.27)), 'mug': ('hips', (-.262, .86, .3)),
        'pack': ('chest', (0, 1.1, -.26)), 'crane1': ('pack', (.25, 2.06, -.41)), 'crane2': ('crane1', (.40, 2.46, -.28)), 'hook1': ('crane2', (.9, 2.24, .16)), 'hook2': ('hook1', (.9, 2.06, .16)), 'lant1': ('crane2', (.70, 2.32, -.015)), 'lant2': ('lant1', (.70, 2.22, -.015)),
        'gear': ('pack', (.03, 1.42, -.48)), 'flag1': ('pack', (-.06, 1.95, -.42)), 'flag2': ('flag1', (-.06, 2.6, -.42)),
        'bp': ('chest', (0, 1.78, .9)), 'crankB': ('chest', (.4, 1.1, .92)), 'crankH': ('crankB', (.32, 1.1, .92)), 'frost': ('root', (0, 0, .9)), 'bucket': ('chest', (-.35, 1.05, .92)), 'ladle': ('bucket', (-.35, 1.07, .92)), 'wire*': ('hand*', (.63, .728, .06)), 'match': ('hand.R', (-.63, .728, .06)),
    }
    B = {n: (par, q if n in STAY else tuple(np.round(place(n, q), 5))) for n, (par, q) in B.items()}
    m = Model('tarvek', B, 2.1, bounds=((-1.15, -.1, -1.0), (1.2, 2.8, 1.1)), info={'springs': [
        {'bones': ['hook1', 'hook2'], 'stiff': .05, 'grav': 8, 'wind': .4}, {'bones': ['lant1', 'lant2'], 'stiff': .06, 'grav': 8, 'wind': .4}, {'bones': ['coatB', 'coatB2'], 'stiff': .16, 'grav': 6}],
        'tip': {'tool': [-.63, .4, .78]}, 'mouth': [0, 1.42, .3, 'head'], 'cast': [-.63, .62, .8, 'tool']})

    # ---- body: apron-coat, bib, tails, trousers
    def torso(p, g=0., **o): p.ellipsoid((0, .86, .005), (.285 + g, .17 + g, .24 + g), bone='hips', **o); p.ellipsoid((0, 1.01, .075), (.33 + g, .245 + g, .305 + g), bone='spine', **o); p.ellipsoid((0, 1.21, -.005), (.3 + g, .2 + g, .215 + g), bone='chest', **o)
    c = m.part('coat', h=.05, mat='cloth', col=OL, k=.1, paint=cloth(.5, 1.36)); torso(c); c.ellipsoid((.19, 1.3, -.02), (.17, .09, .135), bone='chest', mirror=True)
    c.ellipsoid((.31, 1.29, -.02), (.128, .122, .128), bone='armU*', mirror=True, k=.05); c.capsule((.31, 1.28, -.02), (.42, 1.11, -.015), .118, .104, bone='armU*', mirror=True, k=.05)
    sk = m.part('tails', h=.05, mat='cloth', col=OL, paint=lambda v: (cloth(.4, 1.2)(v), v.col.__setitem__(slice(None), fade(v.col, lin(LEA) * .8, (v.y < .592) * 1.))))
    sk.skirt((0, .9, .022), .265, .39, .355, folds=9, amp=.02, ex=1.05, ez=.94, arc=(180, 168), pow=.9)
    for x, z in ((0, .22), (0, -.2)): guide(sk, (x, .9, z), 'hips', k=.2)
    guide(sk, (.24, .9, 0), 'hips', k=.2, mirror=True); guide(sk, (.17, .6, .33), 'legU*', mirror=True); guide(sk, (.38, .6, .1), 'legU*', mirror=True); guide(sk, (0, .74, -.28), 'coatB', k=.2); guide(sk, (0, .56, -.34), 'coatB2', k=.2); guide(sk, (.2, .56, -.3), 'coatB2', k=.2, mirror=True)
    bb = m.part('bib', h=.036, mat='cloth', col=OLL, k=.1, paint=cloth(.6, 1.3))
    with bb.group():
        torso(bb, .013)
        for n, at in (((1, .1, 0), (.185, 1.05, 0)), ((-1, .1, 0), (-.185, 1.05, 0)), ((0, 1, .15), (0, 1.29, 0)), ((0, -1, 0), (0, .86, 0)), ((0, 0, -1), (0, 0, .06))): bb.plane(n, at, op='clip', k=0)
    lt = m.part('leatherTrim', h=.0205, mat='leather', col=LEA, paint=hide)
    top = hug(c, [(x, 1.29, .5) for x in np.linspace(-.165, .165, 9)], off=.012); rope(lt, top, .0155, bone='chest')
    # pockets: on the bib, the coat front and the tails; each with a leather flap and a brass button
    pk, pf, bt = m.part('pockets', h=.028, mat='cloth', col='#605f39', rigid=True, paint=cloth(.45, 1.2)), m.part('flaps', h=.024, mat='leather', col=LEA, rigid=True, paint=hide), m.part('brassBits', h=.0215, mat='gold', col=BR, rigid=True, paint=oldgold)
    def pocket(P, N, w, h, bone, **o):
        N = unit(N); F = lambda q: Frame(q, P, rotm((-np.degrees(np.arcsin(N[1])), np.degrees(np.arctan2(N[0], N[2])), 0))); F(pk).box((0, 0, .006), (w, h, .02), rnd=.012, bone=bone, **o); F(pf).box((0, h * .72, .02), (w * 1.08, h * .34, .014), rnd=.01, bone=bone, **o); F(bt).sphere((0, h * .5,   .038), .0155, bone=bone, **o)
    for s in (1, -1):
        P = hug(c, [(s * .088, 1.185, .5)], off=.014)[0]; pocket(P, (P[0], .1, P[2]), .058, .05, 'chest'); P = hug(c, [(s * .095, .985, .6)], off=.014)[0]; pocket(P, (P[0], -.03, P[2]), .066, .056, 'spine')
        a = np.radians(s * 47); pocket((.366 * np.sin(a), .69, .022 + .345 * np.cos(a)), (np.sin(a), .1, np.cos(a)), .072, .07, 'legU.L' if s > 0 else 'legU.R')
        for y in (1.27, 1.085, .9): bt.sphere(hug(c, [(s * .165, y, .5)], off=.034)[0], .0185, bone='chest' if y > 1.2 else 'spine')
    # what sticks out of the breast pockets: pencils, brass dividers, folding rule
    pn = m.part('pens', h=.0115, mat='wood', col='#b0772a', bone='chest', rigid=True)
    for x, z, L, col in ((.066, .225, .075, '#a8742a'), (.09, .222, .09, '#7a2a22'), (.112, .215, .065, '#2c5c92')): pn.capsule((x, 1.2, z), (x * 1.06, 1.24 + L, z + .004), .0105, .0095, col=col); pn.cone((x * 1.062, 1.25 + L, z + .004), .009, .003, .011, col='#2a2320')
    bt.capsule((-.07, 1.2, .225), (-.062, 1.33, .232), .0125, bone='chest'); bt.capsule((-.1, 1.2, .218), (-.066, 1.33, .23), .0125, bone='chest'); bt.sphere((-.064, 1.335, .232), .019, bone='chest')
    lg = m.part('legs', h=.05, mat='cloth', col=TRO, k=.06, mirror=True, disp=('ridge', .006, 7), paint=cloth(.0, .7)); lg.capsule((.15, .75, 0), (.19, .44, .03), .14, .118, bone='legU*'); lg.capsule((.19, .415, .03), (.205, .2, -.01), .112, .1, bone='legL*')
    def boots(v): hide(v); v.col[:] = fade(v.col, lin('#6b5a44'), np.clip((.16 - v.y) * 6, 0, 1) * (.15 + .5 * nz(v, 15))); v.col[:] = fade(v.col, lin('#17100b'), (v.y < .034) * 1.)
    bo = m.part('boots', h=.042, mat='leather', col='#46301e', k=.04, mirror=True, bone='foot*', paint=boots); bo.ellipsoid((.212, .098, .065), (.118, .098, .175)); bo.ellipsoid((.205, .085, -.065), (.1, .085, .09)); bo.box((.212, .022, .05), (.118, .022, .22), rnd=.02, k=.01); bo.cone((.205, .21, -.012), .11, .126, .075, bone='legL*'); bo.torus((.205, .285, -.005), .115, .028, bone='legL*', k=.01)
    bo2 = m.part('toecaps', h=.027, mat='gold', col='#96702f', mirror=True, bone='foot*', rigid=True, paint=steel)
    with bo2.group(): bo2.ellipsoid((.212, .098, .07), (.127, .104, .19)); bo2.plane((0, 0, -1), (0, 0, .15), op='clip'); bo2.plane((0, -1, 0), (0, .045, 0), op='clip')
    kp = m.part('kneepads', h=.033, mat='leather', col='#714a2a', mirror=True, bone='legL*', rigid=True, paint=hide); kp.ellipsoid((.192, .43, .115), (.1, .11, .058)); kp.torus((.19, .425, .02), .122, .021, rot=(-6, 0, 0)); kp.ellipsoid((.193, .435, .158), (.064, .07, .034), mat='gold', col='#96762f')

    # ---- arms: rolled sleeves, thick forearms, ink on the fingers
    A, E, W = np.array([.31, 1.28, -.02]), np.array([.455, 1.06, -.015]), np.array([.595, .82, .05]); M = ax(E - A)
    cu = m.part('cuffs', h=.03, mat='cloth', col=LINEN, mirror=True, bone='armU*', paint=cloth(.8, 1.1)); [hoop(cu, A + (E - A) * t, R, r, M=M) for t, R, r in ((.78, .1, .027), (.92, .097, .029), (1.04, .088, .024))]
    fa = m.part('forearms', h=.037, mat='skin', col=SKIN, k=.05, mirror=True, bone='armL*', paint=lambda v: v.col.__imul__((.84 + .26 * nz(v, 22))[:, None])); fa.capsule(E, W, .084, .058); fa.ellipsoid(E + (W - E) * .3 + [.012, 0, .012], (.09, .118, .088), rot=(-14, 0, 30))
    def ink(v): v.col[:] *= (.84 + .26 * nz(v, 26))[:, None]; k = np.clip((.752 - v.y) * 26, 0, 1) * np.clip(nz(v, 34, 7) * 3.2 - 1.1, 0, 1); v.col[:] = fade(v.col, lin('#18233f'), k * .85)
    h = m.part('hands', h=.0232, mat='skin', col=SKIN, k=.028, mirror=True, bone='hand*', paint=ink); h.ellipsoid((.622, .782, .062), (.058, .062, .078)); h.capsule((.598, .815, .052), (.62, .78, .06), .052, .055)
    for i in range(4): z = .118 - i * .037; r = (.0235, .025, .0245, .022)[i]; h.tube([(.652, .775, z, r), (.684, .735, z + .002, r), (.668, .69, z + .003, r * .96), (.62, .683, z + .002, r * .88)], n=9, bone='fing*', k=.008)
    h.tube([(.592, .795, .1, .029), (.588, .75, .142, .027), (.618, .718, .152, .022)], n=7, bone='thumb*', k=.02)
    wb = m.part('wristband', h=.018, mat='leather', col=LEA, bone='armL.L', rigid=True, paint=hide); hoop(wb, E + (W - E) * .84, .058, .018, M=ax(W - E)); bt.cyl(E + (W - E) * .8 + [.05, .03, .03], .033, .012, R=ax((.8, .5, .35)), bone='armL.L')

    # ---- neck, collar, bow tie
    nk = m.part('neck', h=.03, mat='skin', col=SKIN); nk.capsule((0, 1.33, .0), (0, 1.5, .045), .098, .09, bone='neck')
    cl = m.part('collar', h=.027, mat='cloth', col=OLL, bone='chest', paint=cloth(1.1, 1.42))
    with cl.group(): cl.cone((0, 1.395, .008), .142, .168, .045, ez=.95); cl.cone((0, 1.41, .012), .118, .15, .07, ez=.95, op='sub'); cl.wedge((0, 1.4, .0), 0, 26, op='sub')
    tie = m.part('bowtie', h=.019, mat='cloth', col='#274d78', bone='chest', rigid=True, paint=cloth(1.2, 1.4)); tie.capsule((.012, 1.37, .185), (.078, 1.374, .17), .013, .034, fz=.6, mirror=True, k=0); tie.sphere((0, 1.37, .19), .02)

    # ---- head: magnified eyes behind brass goggles, waxed moustache
    H, fp = human_face(m, HC, HK, skin=SKIN, lip='#8f5c48', iris='#3f7f8c', nose=1.55, ridge=.5, eye=1.6, smile=.25, lid='lid*', browb='brow*', jaw='jaw', blush='#a8503c', h=.0163); [m.parts.remove(q) for q in m.parts[:] if q.name in ('brows', 'bags', 'eyes', 'iris', 'pupil', 'glint', 'lids')]
    f = Frame(fp['face'], HC, k=HK); f.ellipsoid((0, -.115, .03), (.078, .04, .072), k=.03); f.ellipsoid((.062, -.045, .06), (.034, .032, .04), mirror=True, k=.03)
    ea = m.part('ears', h=.0135, mat='skin', col='#a87353', bone='head', mirror=True, k=.012); F = Frame(ea, HC, k=HK); F.ellipsoid((.106, -.012, -.002), (.017, .038, .028), rot=(0, 28, -8)); F.ellipsoid((.115, -.008, .006), (.012, .022, .015), op='sub', rot=(0, 28, -8))
    gl = m.part('goggles', h=.0172, mat='gold', col=BR, bone='head', mirror=True, rigid=True, paint=oldgold); F = Frame(gl, HC, k=HK); F.torus((.0462, .004, .121), .0505, .0128, rot=(90, 8, 0))
    with gl.group(): F.cyl((.0455, .004, .09), .055, .03, rot=(90, 8, 0)); F.cyl((.045, .004, .1), .0405, .05, rot=(90, 8, 0), op='sub')
    for a in (20, 140, 265): F.sphere((.0462 + .053 * np.cos(np.radians(a)), .004 + .053 * np.sin(np.radians(a)), .13 - .006 * np.cos(np.radians(a))), .0085)
    F.box((.104, .004, .075), (.013, .018, .022), rnd=.006)
    gs = m.part('gstrap', h=.024, mat='leather', col='#3f2818', bone='head', rigid=True, paint=hide); gs.cyl((0, 1.627, .05), .143, .021, ez=1.0)
    # the lenses magnify: eyeballs fill the whole ring. Lid = half dome: -40 wide open, 0 half shut, 85 closed
    d = dict(bone='head', noAO=True); EY = (.0452, .004, .087); F = Frame(m.part('eyes', h=.0145, mat='eye', col='#c9c2b2', **d), HC, k=HK); F.sphere(EY, .0385, mirror=True)
    F = Frame(m.part('iris', h=.0072, mat='eye', col='#2f6f7c', paint=lambda v: v.col.__imul__((.75 + .6 * nz(v, 90))[:, None]), **d), HC, k=HK); F.ellipsoid((.0425, .003, .1207), (.0195, .0195, .0064), mirror=True)
    F = Frame(m.part('pupil', h=.0048, mat='eye', col='#090707', **d), HC, k=HK); F.ellipsoid((.042, .003, .1254), (.0098, .0098, .0042), mirror=True)
    F = Frame(m.part('glint', h=.0033, mat='glow', col='#cfd6e0', **d), HC, k=HK); [F.sphere((x, .0105, .1282), .0041) for x in (.0485, -.0355)]
    ld = m.part('lids', h=.013, mat='skin', col='#a06f4f', bone='lid*', mirror=True, noAO=True); F = Frame(ld, HC, k=HK)
    with ld.group(): F.sphere(EY, .0412); F.plane((0, -1, 0), EY, op='clip')
    ln = m.part('lensglint', h=.0055, mat='eye', col='#d5dde0', bone='head', noAO=True, em=.5); F = Frame(ln, HC, k=HK)
    for s in (.0452, -.0452): F.tube([(s + .0275 * np.cos(np.radians(a)), .004 + .0275 * np.sin(np.radians(a)), .1178, .0013 + .0027 * np.sin(np.pi * k)) for a, k in zip(np.linspace(102, 178, 6), np.linspace(.12, .9, 6))], n=8)
    br = m.part('browsT', h=.0135, mat='hair', col=HAIR, bone='brow*', mirror=True, k=.006, disp=('strands', .004, 60)); F = Frame(br, HC, k=HK); F.tube([(.016, .074, .134, .0095), (.044, .086, .132, .0145), (.078, .084, .114, .0135), (.106, .064, .09, .007)], n=9)
    mo = m.part('moustache', h=.0128, mat='hair', col=HAIR, bone='mous*', mirror=True, k=.007, disp=('strands', .003, 55), paint=lambda v: v.col.__setitem__(slice(None), fade(v.col, lin(GREY), .7 * nz(v, 45) * np.clip((np.abs(v.x) - .01) * 9, .15, 1)))); F = Frame(mo, HC, k=HK)
    F.tube([(.004, -.054, .132, .0135), (.032, -.066, .13, .0165), (.066, -.076, .112, .0135), (.102, -.07, .092, .0105), (.13, -.046, .084, .0085), (.134, -.016, .086, .0075), (.114, -.004, .092, .0068), (.102, -.02, .096, .006)], n=26)
    F.tube([(.006, -.066, .13, .011), (.036, -.08, .124, .012), (.07, -.09, .104, .0075), (.09, -.088, .094, .0045)], n=9)
    hr = m.part('hair', h=.027, mat='hair', col=HAIR, bone='head', k=.02, disp=('strands', .006, 34), paint=lambda v: v.col.__setitem__(slice(None), fade(v.col, lin(GREY), nz(v, 28) * .9 * np.clip((np.abs(v.x) - .08) * 12, .1, 1)))); hr.ellipsoid((0, 1.635, .0), (.132, .1, .118)); F = Frame(hr, HC, k=HK)
    for i in range(7): a = i / 6; F.tube([(.094 + .008 * np.sin(i * 2), .05 - .01 * i, .045 - .1 * a, .016), (.118 + .014 * (i % 2), -.0 - .012 * i, .035 - .12 * a, .0155), (.128 + .012 * (i % 3), -.052 - .008 * (i % 2), .02 - .13 * a, .006)], mirror=True, n=6)

    # ---- helmet: dented brass, candle on top
    T = rotm((-6, 0, 3)); at = (0, 1.742, .035)
    def brass(v): oldgold(v); q = np.clip(.6 - v.cur * 1.2 - v.nrm[:, 1], 0, 1); v.col[:] = fade(v.col, lin('#5a4522'), q * .3 + np.clip(nz(v, 16, 9) * 1.6 - 1.1, 0, .3))
    hl = m.part('helmet', h=.0245, mat='gold', col='#b3913b', bone='helm', rigid=True, paint=brass); F = Frame(hl, at, T); D = dict(disp=('dents', .005, 8)); TR = dict(col='#8d7030', k=.006)
    with hl.group():
        F.ellipsoid((0, 0, 0), (.158, .158, .174), k=0, **D); F.plane((0, -1, 0), (0, -.012, 0), op='clip'); F.ellipsoid((-.13, .12, .1), (.055, .045, .06), op='sub', k=.025); F.ellipsoid((.09, .13, -.13), (.05, .04, .045), op='sub', k=.025)
    F.cone((0, -.004, -.008), .205, .15, .021, ez=1.11, rnd=.008); F.torus((0, -.012, -.008), .203, .0225, ez=1.11, **TR); F.torus((0, .022, 0), .154, .017, ez=1.1, **TR); F.tube([(0, .03, .17, .014), (0, .1, .146, .016), (0, .152, .05, .017), (0, .155, -.06, .017), (0, .1, -.147, .016), (0, .03, -.17, .014)], flat=1.6, n=18, **TR)
    [F.sphere((.165 * np.sin(a), .024, .182 * np.cos(a)), .019, col='#c9a94e') for a in np.radians(np.arange(22, 360, 45))]; F.cone((.004, .17, .05), .05, .064, .014, rnd=.004, **TR)
    ca = m.part('candle', h=.0165, mat='bone', col='#b3a27c', bone='helm', rigid=True, paint=lambda v: v.em.__iadd__(np.clip((v.y - 1.93) * 9, 0, 1) * .5)); F = Frame(ca, at, T); F.cyl((.004, .22, .05), .031, .055, rnd=.012)
    for a, L in ((20, .07), (110, .045), (190, .085), (290, .055)): q = np.radians(a); F.tube([(.004 + .024 * np.sin(q), .262, .05 + .024 * np.cos(q), .0105), (.004 + .03 * np.sin(q), .262 - L * .6, .05 + .03 * np.cos(q), .01), (.004 + .034 * np.sin(q), .262 - L, .05 + .034 * np.cos(q), .0125)], n=6)
    fl = m.part('flame', h=.0125, mat='glow', col='#ffb23e', bone='flame', noAO=True); F = Frame(fl, at, T); F.tube([(.004, .275, .05, .012), (.004, .3, .05, .025), (.006, .335, .05, .0165), (.01, .372, .048, .004)], n=10)

    # ---- pack frame: timber, crate, gear, rope coil, blueprints
    PK = dict(bone='pack', rigid=True); wd = m.part('frame', h=.05, mat='wood', col=WOOD, disp=('chisel', .004, 7), paint=timber, **PK)
    wd.box((.25, 1.32, -.375), (.034, .73, .03), rot=(-2.4, 0, 0), mirror=True)
    for y, L in ((.66, .32), (1.08, .31), (1.62, .33), (1.93, .36)): wd.box((0, y, -.385 - (y - 1.3) * .04), (L, .032, .03), rnd=.012)
    wd.box((0, 1.77, -.44), (.33, .027, .02), rot=(0, 0, 33)); wd.box((0, .83, -.53), (.215, .15, .12), rnd=.014, col='#6c4727')
    ir = m.part('packIron', h=.038, mat='iron', col=IR, paint=steel, **PK)
    for y in (.72, .94): ir.box((0, y, -.53), (.225, .018, .13), rnd=.008)
    ir.cyl((.25, 2.045, -.408), .055, .035); [ir.sphere((s * .25, y, -.42), .02) for s in (1, -1) for y in (1.08, 1.62, 1.93)]; ir.box((-.25, 2.03, -.408), (.042, .03, .04), rnd=.01)
    with ir.group(): ir.extrude(gearpoly(9, .098, .132), .02, at=(.2, 1.68, -.475), rot=(14, 0, 0)); ir.cyl((.2, 1.68, -.475), .04, .1, rot=(104, 0, 0), op='sub')
    bg = m.part('bigGear', h=.027, mat='gold', col='#a37633', bone='gear', rigid=True, paint=oldgold); gc = (.03, 1.42, -.48)
    with bg.group():
        bg.extrude(gearpoly(12, .165, .212), .022, at=gc, rot=(32, 0, 0)); F = Frame(bg, gc, rotm((32, 0, 0))); [F.cyl((.098 * np.cos(a), .098 * np.sin(a), 0), .038, .1, rot=(90, 0, 0), op='sub') for a in np.radians((18, 90, 162, 234, 306))]
    F.cyl((0, 0, 0), .042, .045, rot=(90, 0, 0)); F.torus((0, 0, 0), .148, .014, rot=(90, 0, 0), mat='gold', col='#8c6428')
    rp = m.part('coil', h=.031, mat='cloth', col='#8a7146', disp=('rings', .003, 30), paint=lambda v: v.col.__imul__((.35 + .85 * v.ao)[:, None]), **PK)
    for i, (x, R, dy) in enumerate(((.315, .13, 0), (.378, .145, -.014), (.441, .128, .004))): rp.torus((x, 1.2 + dy, -.42), R, .0295, rot=(3 * i - 4, 0, 90 + 3 * (i % 2)))
    rp.tube([(.37, 1.33, -.36, .023), (.4, 1.2, -.33, .025), (.385, 1.06, -.36, .024), (.41, .84, -.35, .022)], n=9); wd.capsule((.25, 1.33, -.4), (.5, 1.36, -.41), .026, .023)
    qv = m.part('quiver', h=.043, mat='leather', col=LEA, paint=hide, **PK); qv.cone((-.27, 1.2, -.5), .092, .118, .2, rot=(-3, 0, 7), rnd=.014); qv.torus((-.294, 1.4, -.51), .116, .025, rot=(-3, 0, 7)); qv.box((0, 1.25, -.28), (.17, .15, .05), rnd=.04)
    rl = m.part('rolls', h=.036, mat='cloth', col=BLUE, paint=lambda v: v.col.__imul__((.62 + .3 * nz(v, 13) + .35 * np.clip(v.y - 1.4, 0, .6))[:, None]), **PK)
    for x, z, tx, tz, y, r, col in ((-.24, -.45, -.255, -.45, 2.06, .052, BLUE), (-.33, -.49, -.475, -.52, 1.97, .05, BLUE), (-.27, -.56, -.32, -.7, 2.1, .047, '#3f6c9a'), (-.3, -.51, -.385, -.535, 2.23, .055, BLUE)):
        a, b = np.array([x, 1.25, z]), np.array([tx, y, tz]); R = ax(b - a); rl.cyl((a + b) / 2, r, np.linalg.norm(b - a) / 2, R=R, rnd=.008, col=col); u = unit(b - a); hoop(rl, b, r * .72, .0165, M=R, col=PAPER); hoop(rl, b - u * .16, r * .93, .0165, M=R, col=PAPER)
    # shoulder straps over the coat
    sp = m.part('straps', h=.038, mat='leather', col='#65432a', bone='chest', k=.1, paint=hide)
    for q in (1, -1):
        with sp.group():
            torso(sp, .027); sp.ellipsoid((q * .19, 1.3, -.02), (.197, .117, .162), bone='chest')
            for n, at in (((q, 0, 0), (q * .222, 1, 0)), ((-q, 0, 0), (q * .145, 1, 0)), ((0, -1, 0), (0, .89, 0))): sp.plane(n, at, op='clip', k=0)
        bt.box(hug(c, [(q * .184, 1.345, .5)], off=.034)[0], (.05, .03, .016), rot=(-32, 0, 0), bone='chest')

    # ---- crane: two booms, king post, pulley, hook and lantern
    c0, c1, c2 = np.array([.25, 2.06, -.41]), np.array([.40, 2.46, -.28]), np.array([.90, 2.26, .16]); d = unit(c2 - c1)
    cr = m.part('crane', h=.03, mat='wood', col='#84572f', rigid=True, disp=('chisel', .003, 9), paint=timber); cr.tube([(*c0, .034), (*(c0 + (c1 - c0) * .5), .036), (*c1, .031)], flat=1.25, bone='crane1', n=8); cr.tube([(*(c1 - d * .15), .036), (*(c1 + d * .25), .036), (*(c2 + d * .03), .024)], flat=1.25, side=(0, 1, 0), bone='crane2', n=10)
    ci = m.part('craneIron', h=.0285, mat='iron', col=IR, rigid=True, paint=steel, bone='crane2'); ci.box(c1 - d * .17, (.055, .05, .05), R=ax(d), rnd=.012); side = unit(np.cross(d, (0, 1, 0)))
    for k in (.2, .5): hoop(ci, c1 + d * k, .038, .0165, M=ax(d))
    ci.cyl(c0 + (c1 - c0) * .06, .05, .03, R=ax(c1 - c0), bone='crane1'); ci.cyl(c0 + (c1 - c0) * .55, .041, .016, R=ax(c1 - c0), bone='crane1'); ci.cyl(c1, .047, .046, R=ax(side)); hoop(ci, c2, .043, .016, M=ax(side)); ci.cyl(c2, .02, .034, R=ax(side))
    ci.capsule(c1, c1 + [0, .17, 0], .023, .02); ci.capsule(c1 + [0, .165, 0], c2 + [0, .035, 0], .0145); ci.capsule(c1 + [0, .165, 0], c1 - d * .15, .0145)
    ro = m.part('hookrope', h=.018, mat='cloth', col='#8a7146'); ro.capsule((.9, 2.25, .16), (.9, 2.06, .16), .0155, bone='hook1'); ro.capsule((.9, 2.06, .16), (.9, 1.9, .16), .0155, bone='hook2'); ro.capsule((.70, 2.345, -.015), (.70, 2.24, -.015), .0145, bone='lant1')
    hk = m.part('hook', h=.0205, mat='iron', col='#55555c', bone='hook2', rigid=True, paint=steel); hk.box((.9, 1.875, .16), (.045, .052, .032), rnd=.016, mat='wood', col=WOODD); hk.cyl((.9, 1.88, .16), .032, .042, rot=(90, 0, 0), mat='gold', col=BR); hk.tube([(.9, 1.83, .16, .017), (.9, 1.785, .16, .018), (.945, 1.745, .16, .021), (.95, 1.69, .16, .023), (.9, 1.65, .16, .022), (.852, 1.68, .16, .017), (.85, 1.72, .16, .009)], n=18)
    la = m.part('lantern', h=.0185, mat='gold', col=BR, bone='lant2', rigid=True, paint=oldgold); L = np.array([.70, 2.1, -.015]); la.torus(L + [0, .125, 0], .024, .0115, rot=(90, 0, 0)); la.cone(L + [0, .088, 0], .077, .026, .024); la.cyl(L + [0, -.085, 0], .076, .014); la.cyl(L + [0, .06, 0], .066, .009); [la.capsule(L + [.06 * np.sin(a), -.08, .06 * np.cos(a)], L + [.06 * np.sin(a), .06, .06 * np.cos(a)], .0128) for a in np.radians((45, 135, 225, 315))]
    lg2 = m.part('lampglass', h=.0165, mat='glow', col='#ffb347', bone='lant2', rigid=True, noAO=True); lg2.ellipsoid(L + [0, -.01, 0], (.047, .066, .047))

    # ---- belt: pouches, tape, tea mug
    be = m.part('belt', h=.032, mat='leather', col='#5a3a22', bone='hips', rigid=True, paint=hide); be.cyl((0, .875, .043), .312, .034, ez=.955, rnd=.012); be.box((.318, .81, .09), (.04, .068, .064), rnd=.02, rot=(0, 12, 0)); be.box((.324, .86, .092), (.047, .028, .072), rnd=.012, rot=(0, 12, 0)); be.box((.29, .815, -.09), (.042, .058, .055), rnd=.02, rot=(0, -25, 0)); be.box((-.305, .815, -.03), (.04, .064, .064), rnd=.02, rot=(0, 6, 0))
    bt.box((0, .875, .342), (.05, .042, .014), bone='hips'); bt.cyl((.14, .85, .325), .042, .018, rot=(90, 24, 0), bone='hips')
    mc = (-.262, .795, .318)
    mg = m.part('mug', h=.019, mat='bone', col='#7f979c', bone='mug', rigid=True, paint=lambda v: (v.col.__imul__((.8 + .3 * nz(v, 24))[:, None]), v.col.__setitem__(slice(None), fade(v.col, lin('#27405c'), (v.y > .85) * .85))))
    with mg.group(): mg.cone(mc, .062, .07, .068, rnd=.012); mg.cone((mc[0], .82, mc[2]), .046, .054, .055, op='sub')
    mg.torus((-.329, .795, .345), .039, .0155, rot=(90, -24, 0)); mg.cyl((mc[0], .828, mc[2]), .056, .01, mat='eye', col='#4f2b13')

    # ---- the tool: sledgehammer one side, giant spanner the other. One in the hand, one planted beside him
    wr = [(-.055, .03), (-.066, .1), (-.14, .15), (-.168, .25), (-.128, .385), (-.066, .372), (-.066, .26), (-.036, .222), (.036, .222), (.066, .26), (.066, .372), (.128, .385), (.168, .25), (.14, .15), (.066, .1), (.055, .03)]
    def tool(n, bone, at, R, q=1.):
        o = dict(bone=bone, rigid=True); F = Frame(m.part(n + 'Haft', h=.031 * q, mat='wood', col='#6d4425', paint=timber, **o), at, R); F.tube([(0, 0, -.42, .025), (0, 0, .1, .027), (0, 0, .82, .031)], n=12); F.tube([(0, 0, -.14, .034), (0, 0, .16, .034)], n=5, mat='leather', col='#43281a'); F.tube([(0, 0, .3, .033), (0, 0, .42, .033)], n=4, mat='leather', col='#43281a')
        F = Frame(m.part(n + 'Iron', h=.0285 * q, mat='iron', col=IR, paint=steel, **o), at, R); F.box((0, -.17, .72), (.08, .115, .08), rnd=.024); F.box((0, -.275, .72), (.095, .036, .095), rnd=.02); F.box((0, .01, .72), (.052, .09, .075), rnd=.016); F.cone((0, 0, -.455), .034, .006, .045, rot=(90, 0, 0)); F.extrude(wr, .038, at=(0, 0, .72), rot=(0, -90, 0), bevel=.22, mat='steel', col=ST)
        F = Frame(m.part(n + 'Brass', h=.025 * q, mat='gold', col=BR, paint=oldgold, **o), at, R); F.box((0, -.075, .72), (.089, .02, .089), rnd=.01); F.box((0, -.225, .72), (.089, .016, .089), rnd=.01); F.cyl((0, 0, .815), .047, .017, rot=(90, 0, 0)); F.cyl((0, .15, .72), .046, .047, rot=(0, 0, 90))
    tool('tool', 'tool', (-.63, .728, .06), np.eye(3)); tool('ptool', 'toolP', (-1.0, .46, .35), rotm((-90, 0, 0)), 1.3)

    # ---- props for the building clips, hidden otherwise
    by = 1.78
    def plan(v):
        x, y = v.x, v.y - by; q = np.zeros(len(x))
        def seg(ax_, ay, bx, by_, w=.0062): d = np.array([bx - ax_, by_ - ay]); L2 = d @ d; t = np.clip(((x - ax_) * d[0] + (y - ay) * d[1]) / L2, 0, 1); q[:] = np.maximum(q, np.clip(1.6 - np.hypot(x - ax_ - t * d[0], y - ay - t * d[1]) / w, 0, 1))
        for a in ((-.15, -.105, .15, -.105), (-.055, -.105, -.045, .03), (.055, -.105, .045, .03), (-.07, .03, .07, .03), (-.07, .03, -.07, .065), (.07, .03, .07, .065), (-.07, .065, -.035, .065), (.035, .065, .07, .065), (-.035, .065, 0, .115), (.035, .065, 0, .115), (-.015, -.105, -.015, -.05), (.015, -.105, .015, -.05), (-.015, -.05, .015, -.05), (.12, -.09, .12, .11), (.105, .11, .135, .11)): seg(*a)
        r = np.hypot(x + .13, y - .055); q[:] = np.maximum(q, np.clip(1.6 - np.abs(r - .036) / .0062, 0, 1)); v.col[:] = fade(v.col * (.8 + .35 * nz(v, 18))[:, None], lin('#b9c4c6'), q * .92)
    bs = m.part('blueprint', h=.0175, mat='cloth', col=BLUE, bone='bp', rigid=True, noAO=True, paint=plan); bs.box((0, by, .9), (.215, .145, .012), rnd=.004); br2 = m.part('bprolls', h=.027, mat='cloth', col='#3a6ea6', bone='bp', rigid=True); [br2.capsule((-.23, by + y, .9), (.23, by + y, .9), .0215) for y in (.15, -.15)]
    cx = np.array([.32, 1.1, .92]); q = lambda x, y, z=0.: tuple(cx + [x, y, z])
    ck = m.part('crank', h=.024, mat='wood', col=WOOD, bone='crankB', rigid=True, paint=timber); ck.box(q(.09, 0), (.08, .082, .072), rnd=.014); ck.capsule(q(-.035, -.13), q(-.16, -.13), .026, bone='crankH')
    ck2 = m.part('crankIron', h=.0195, mat='iron', col='#66666e', bone='crankH', rigid=True, paint=steel); ck2.capsule(q(.02, 0), q(-.045, 0), .021); ck2.capsule(q(-.042, .015), q(-.045, -.13), .021); ck2.extrude(gearpoly(8, .056, .084), .017, at=q(-.004, 0), rot=(0, 90, 0), mat='gold', col=BR)
    fr = m.part('frostcore', h=.024, mat='crystal', col='#5fa9d6', bone='frost', rigid=True, em=.35); [fr.cone((x, y, .9 + z), r, .004, hh, rot=rt, rnd=.002) for x, y, z, r, hh, rt in ((0, .2, 0, .06, .18, (0, 0, 0)), (.05, .13, .02, .04, .11, (10, 0, -26)), (-.05, .12, .01, .038, .1, (6, 0, 28)), (0, .12, .05, .036, .09, (30, 0, 0)))]; bt.cyl((0, .025, .9), .098, .025, bone='frost'); bt.torus((0, .062, .9), .072, .016, bone='frost')
    cx = np.array([-.35, 1.05, .92]); bk = m.part('bucket', h=.032, mat='wood', col=WOODD, bone='bucket', rigid=True, paint=timber); bk.cone(q(0, 0), .1, .135, .1, rnd=.008); [bk.torus(q(0, y), R, .019, mat='iron', col=IR) for y, R in ((-.055, .112), (.06, .13))]
    bk.capsule(q(0, .02), q(0, .47), .0205, .019, bone='ladle', col=WOOD); tr = m.part('tar', h=.024, mat='eye', col='#120c06', bone='bucket', rigid=True, noAO=True); tr.ellipsoid(q(0, .098), (.122, .024, .122)); tr.sphere(q(.05, .115, .03), .022); tr.sphere(q(-.04, .113, -.05), .017)
    wi = m.part('wires', h=.024, mat='gold', col='#a3582c', bone='wire*', mirror=True, rigid=True, noAO=True); wi.tube([(.63, .728, -.03, .022), (.63, .728, .17, .021)], n=5, mat='leather', col='#2a2623'); wi.torus((.63, .728, .17), .024, .0125, rot=(90, 0, 0)); wi.tube([(.63, .728, .17, .015), (.625, .728, .24, .0145), (.605, .722, .29, .012)], n=5); wi.tube([(.63, .728, -.03, .016), (.64, .69, -.11, .0155), (.65, .56, -.13, .0145), (.63, .46, -.06, .0135)], n=9, mat='leather', col='#2a2623')
    mt = m.part('match', h=.017, mat='wood', col='#94703f', bone='match', rigid=True, noAO=True); mt.capsule((-.63, .728, -.05), (-.63, .728, .3), .0145); mg2 = m.part('matchfire', h=.015, mat='glow', col='#ff9a34', bone='match', rigid=True, noAO=True); mg2.tube([(-.63, .728, .285, .014), (-.63, .728, .315, .024), (-.63, .728, .35, .016), (-.63, .728, .385, .004)], n=8)
    fp2 = m.part('flagpole', h=.022, mat='wood', col=WOOD, bone='flag1', rigid=True); fp2.capsule((-.06, 1.95, -.42), (-.06, 2.64, -.42), .018, .017); fg = m.part('whiteflag', h=.03, mat='cloth', col=PAPER, bone='flag2', rigid=True, paint=cloth(2.1, 2.45)); fg.extrude([(-.0, .02), (-.1, .035), (-.2, .015), (-.3, .03), (-.29, -.09), (-.31, -.2), (-.2, -.215), (-.1, -.195), (0, -.21)], .012, at=(-.06, 2.6, -.42), disp=('ridge', .008, 9))
    for p in m.parts: p.h = {'lip': .0115}.get(p.name, p.h)
    settle(m); return m
