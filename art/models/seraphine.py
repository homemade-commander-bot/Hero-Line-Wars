"""Seraphine, Dawnvoice - stern prima donna of a cathedral that burnt down: sunrise crown, a fan of organ pipes on her back, a censer on a long chain."""
from extra import *

IV, IVD, GOLD, PIPE, ROSE, WINE, HAIR, HAIR2, SKIN, LEA, WOOD = '#aea390', '#8f8472', '#a07c36', '#ae9040', '#5a2a33', '#3d1d26', '#4f2314', '#74391f', '#c59c7e', '#4a2f20', '#46291a'
HC, HK = np.array([0, 2.045, .04]), 1.25

def surf(S, u, th, off=0.):
    """points on the outer face of a skirt shape (same formula as the kit), for hems and things that lie on cloth"""
    (x, y, z), rt, rb, H, tk, fo, am, ex, ez, pw = S; th = np.asarray(th, float); u = np.broadcast_to(np.asarray(u, float), th.shape)
    r = rt + (rb - rt) * u ** pw + am * u * np.sin(fo * th + .6 * np.sin(3 * th)) + tk * (1 - .35 * u) + off; return np.column_stack([x + ex * r * np.sin(th), y - u * H, z + ez * r * np.cos(th)])
def cloth(p, S, fill=True, **o):
    at, rt, rb, H, tk, fo, am, ex, ez, pw = S; p.skirt(at, rt, rb, H, thick=tk, folds=fo, amp=am, ex=ex, ez=ez, pow=pw, **o)
    if fill: u = np.linspace(0, 1, 11) ** 2; r = rt + (rb - rt) * u ** pw - am * u; p.revolve([(0, 0), *zip(r, -u * (H - .004)), (0, -(H - .004))], at=at, ez=ez)   # solid inside: no hidden lining
def basis(y, ref=(0, 0, 1.)): y = unit(y); x = unit(np.cross(y, ref)); return np.column_stack([x, y, np.cross(x, y)])

def make():
    W, EL = np.array([.565, 1.16, .045]), np.array([.405, 1.43, -.02]); y_ = -unit(W - EL); z_ = unit(np.array([0, 0, 1.]) - y_ * y_[2]); RL = np.column_stack([np.cross(y_, z_), y_, z_]); Mx = np.diag([-1., 1, 1]); RR = Mx @ RL @ Mx; hk = 1.2
    LH = lambda *q: tuple(W + RL @ (np.array(q) * hk)); cx, cy, cz = W * [-1, 1, 1] + RR @ (np.array([.02, -.1, -.02]) * hk); SEG = .13
    P0 = np.array([0, 1.50, -.27]); fan = lambda a, r, sg=1: tuple(P0 + r * np.array([sg * np.sin(np.radians(a)), np.cos(np.radians(a)), 0]))
    B = {
        'root': (None, (0, 0, 0)), 'hips': ('root', (0, 1.12, 0)), 'spine': ('hips', (0, 1.31, 0)), 'chest': ('spine', (0, 1.50, -.01)), 'neck': ('chest', (0, 1.80, -.005)), 'head': ('neck', (0, 1.91, .02)), 'jaw': ('head', (0, 1.975, .05)),
        'lid*': ('head', tuple(HC + HK * np.array([.037, .004, .0905]))), 'brow*': ('head', tuple(HC + HK * np.array([.045, .042, .105]))),
        'clav*': ('chest', (.07, 1.74, 0)), 'armU*': ('clav*', (.205, 1.715, -.01)), 'armL*': ('armU*', tuple(EL)), 'hand*': ('armL*', tuple(W)),
        'finA': ('hand.L', LH(0, -.105, .036)), 'finB': ('hand.L', LH(0, -.11, .012)), 'finC': ('hand.L', LH(0, -.105, -.022)), 'thumb': ('hand.L', LH(-.006, -.03, .036)),
        'legU*': ('hips', (.1, 1.08, 0)), 'legL*': ('legU*', (.12, .59, .03)), 'foot*': ('legL*', (.125, .1, -.02)),
        **{f'pipe{g}*': ('chest', fan(a, .1)) for g, a in ((1, 13), (2, 39), (3, 60), (4, 77))},
        'ch1': ('hand.R', (cx, cy, cz)), **{f'ch{i + 1}': (f'ch{i}', (cx, cy - i * SEG, cz)) for i in range(1, 5)}, 'censer': ('ch5', (cx, cy - 5 * SEG, cz)),
        'braid1*': ('chest', (.15, 1.74, .18)), 'braid2*': ('braid1*', (.15, 1.5, .28)), 'braid3*': ('braid2*', (.152, 1.25, .25)),
        'train1': ('hips', (0, .95, -.16)), 'train2': ('train1', (0, .36, -.42)), 'stole1': ('hips', (0, 1.2, .19)), 'stole2': ('stole1', (0, .82, .37)),
        'bell': ('hips', (.17, 1.19, .13)), 'book': ('hips', (-.2, 1.19, .04)), 'slv1*': ('armL*', (.40, 1.42, -.03)), 'slv2*': ('slv1*', (.445, 1.12, -.07)), 'bellows': ('chest', (0, 1.44, -.17)),
    }
    m = Model('seraphine', B, 2.5, bounds=((-1.15, -.2, -1.15), (1.15, 2.9, .75)), info={'springs': [
        {'bones': ['ch1', 'ch2', 'ch3', 'ch4', 'ch5', 'censer'], 'stiff': .3, 'damp': .82, 'grav': 3, 'wind': 0}, {'bones': ['train1', 'train2'], 'stiff': .12, 'grav': 3, 'wind': .3}, {'bones': ['stole1', 'stole2'], 'stiff': .2, 'grav': 4, 'wind': .5},
        *[{'bones': [f'braid{i}.{s}' for i in (1, 2, 3)], 'stiff': .2, 'grav': 5, 'wind': .3} for s in 'LR'], *[{'bones': [f'slv1.{s}', f'slv2.{s}'], 'stiff': .04, 'grav': 9, 'wind': .4} for s in 'LR'],
        {'bones': ['bell'], 'stiff': .07, 'grav': 8, 'damp': .93, 'wind': .2}, {'bones': ['book'], 'stiff': .12, 'grav': 7, 'damp': .9, 'wind': .1}],
        'tip': {'censer': [cx, cy - 5 * SEG - .26, cz]}, 'mouth': [0, 1.935, .2], 'cast': [*LH(0, -.23, .025), 'hand.L']})

    # ---- cloth shells and the skinning markers they share with their trims
    GW, TN, MT = ((0, 1.2, 0), .15, .42, 1.17, .034, 13, .03, 1, .95, 1.25), ((0, 1.25, 0), .15, .33, .42, .031, 9, .02, 1, .95, .85), ((0, 1.83, -.01), .095, .372, .30, .031, 12, .012, 1, .72, .5)
    def gGown(p):
        for at, b in (((0, 1.12, 0), 'hips'), ((0, .5, -.34), 'train1'), ((0, .1, -.7), 'train2')): guide(p, at, b, .3)
        for at, b in (((.16, .74, .05), 'legU*'), ((.2, .26, .09), 'legL*')): guide(p, at, b, .34, mirror=True)
    def gTunic(p): guide(p, (0, 1.14, 0), 'hips', .3); guide(p, (.24, .82, .05), 'legU*', .3, mirror=True)
    def gMantle(p):
        for z in (.2, -.2): guide(p, (0, 1.66, z), 'chest', .16)
        guide(p, (0, 1.8, 0), 'chest', .16); guide(p, (.2, 1.74, 0), 'clav*', .14, mirror=True); guide(p, (.4, 1.52, 0), 'armU*', .16, mirror=True)

    def ivory(v):
        g = np.clip((v.y - .1) / 1.7, 0, 1); v.col[:] *= (.8 + .2 * g + .2 * (nz(v, 7) - .5))[:, None]; v.col[:] = fade(v.col, lin('#5d3f36'), np.clip(.56 - v.ao, 0, .5) * .9)
    def crest(v, S): th = np.arctan2(v.x / S[7], (v.z - S[0][2]) / S[8]); return np.sin(S[5] * th + .6 * np.sin(3 * th))
    def gownpaint(v):
        ivory(v); s = crest(v, GW); d = np.where(v.z < -.4, .98 + v.z + .25 * v.y, v.y)   # d = way up from the edge, also along the train
        t = np.clip((s - .1 - (d - .40) * 5) * 1.8, 0, 1) * (d > .39) + np.clip(1.4 - np.abs(d - .36) / .036, 0, 1); v.col[:] = fade(v.col, lin('#8d6a2c'), np.clip(t, 0, 1) * .85)
        n = .06 + .36 * nz(v, 4.2, 2) ** 2 + .1 * nz(v, 15, 1); b = np.clip((n - d) * 6, 0, 1); v.col[:] = fade(v.col, lin('#4c2f1c'), np.clip(b * 2, 0, 1) * .8); v.col[:] = fade(v.col, lin('#17110e'), np.clip(b * 2 - .8, 0, 1) * .85)
    def mantlepaint(v): ivory(v); u = (1.83 - v.y) / .3; v.col[:] = fade(v.col, lin(ROSE), np.clip((u - .66) * 9, 0, 1) * .95); v.col[v.nrm[:, 1] < -.55] = lin(WINE)
    def tunicpaint(v): ivory(v); u = (1.25 - v.y) / .42; v.col[:] = fade(v.col, lin(ROSE), np.clip((u - .72) * 9, 0, 1) * .95)

    # gown: solid cone of folds with a train, front hem lifted over the shoes, burnt bites out of the edge
    g = m.part('gown', h=.052, mat='cloth', col=IV, k=.03, bone=None, paint=gownpaint); cloth(g, GW); gGown(g)
    for x, L in ((0, 1.), (.155, .9), (-.155, .93)): g.tube([(x * .4, 1.02, -.1, .05), (x * .7, .74, -.23, .075), (x, .42, -.36, .085), (x * 1.25, .19, -.36 - .18 * L, .075), (x * 1.5, .085, -.36 - .38 * L, .058), (x * 1.75, .05, -.36 - .56 * L, .036)], flat=1.45, k=.045, n=14)
    g.ellipsoid((0, -.03, .33), (.21, .25, .26), op='sub'); [g.ellipsoid((.45 * np.sin(a), .0, .43 * np.cos(a)), (r, r * 1.3, r), op='sub') for a, r in zip(np.radians([48, 74, 118, 238, 268, 312]), (.06, .035, .07, .05, .075, .04))]
    t = m.part('tunic', h=.043, mat='cloth', col=IV, k=.02, bone=None, paint=tunicpaint); cloth(t, TN); gTunic(t)
    mt = m.part('mantle', h=.0325, mat='cloth', col='#b3a894', bone=None, paint=mantlepaint)
    with mt.group(): cloth(mt, MT); mt.extrude([(-.045, .06), (.045, .06), (.12, -.36), (-.12, -.36)], .25, at=(0, 1.83, .3), op='sub')
    gMantle(mt)
    tr = m.part('trims', h=.025, mat='gold', col=GOLD, bone=None, paint=oldgold); e = np.linspace(.03, 1, 9); q = np.arcsin((.045 + .075 * (.06 + .3 * e) / .42) / (.095 + .277 * e ** .5 + .025)); a = np.linspace(q[-1], 2 * np.pi - q[-1], 60)
    rope(tr, np.vstack([surf(MT, e, q, -.012), surf(MT, 1, a[1:-1], -.008), surf(MT, e[::-1], -q[::-1], -.012)]), .0178, n=110); gMantle(tr)
    tt = m.part('trimT', h=.025, mat='gold', col=GOLD, bone=None, paint=oldgold); rope(tt, surf(TN, 1, np.radians(np.linspace(0, 360, 64)), -.006), .0178, n=96); gTunic(tt)

    # bodice, sleeves
    bd = m.part('bodice', h=.041, mat='cloth', col=IVD, k=.06, paint=ivory); bd.ellipsoid((0, 1.15, 0), (.165, .13, .145), bone='hips'); bd.ellipsoid((0, 1.31, 0), (.13, .17, .112), bone='spine'); bd.ellipsoid((0, 1.53, -.01), (.172, .19, .132), bone='chest')
    bd.ellipsoid((.076, 1.56, .078), (.084, .084, .08), bone='chest', mirror=True, k=.04); bd.ellipsoid((.16, 1.71, -.01), (.085, .058, .072), bone='clav*', mirror=True); bd.capsule((.205, 1.705, -.01), tuple(EL), .076, .066, bone='armU*', mirror=True)
    sl = m.part('sleeve', h=.037, mat='cloth', col=IV, k=.03, mirror=True, bone='armU*', paint=ivory, disp=('strands', .006, 20)); sleeve(sl, (.31, 1.565, -.015), (.43, 1.39, -.022), .082, .118)
    sl.tube([(.41, 1.42, -.03, .04), (.435, 1.28, -.05, .046), (.45, 1.1, -.07, .044), (.455, .92, -.09, .038), (.455, .8, -.1, .026)], flat=2.3, side=(.9, 0, .45), bone='slv1*', n=12); guide(sl, (.45, .95, -.09), 'slv2*', .2)
    un = m.part('undersleeve', h=.031, mat='cloth', col=ROSE, mirror=True, bone='armL*', paint=lambda v: v.col.__imul__((.6 + .5 * nz(v, 16))[:, None])); un.capsule(tuple(EL), tuple(W * .96 + EL * .04), .062, .042)
    cu = m.part('cuffs', h=.0205, mat='gold', col=GOLD, bone='armL*', mirror=True, rigid=True, paint=oldgold); q = lambda s: tuple(EL + (W - EL) * s); sleeve(cu, q(.72), q(.98), .05, .063); se = m.part('sleeveTrim', h=.0225, mat='gold', col=GOLD, bone='armU*', mirror=True, rigid=True, paint=oldgold); hoop(se, (.43, 1.39, -.022), .118, .0158, M=basis(EL - [.205, 1.715, -.01]))

    # hands: left = blessing hand with free fingers, right = fist on the chain
    h = m.part('handL', h=.0152, mat='skin', col=SKIN, k=.012, bone='hand.L', paint=lambda v: v.col.__imul__((.86 + .24 * nz(v, 30))[:, None])); F = Frame(h, W, RL, hk); F.capsule((0, .035, 0), (0, -.03, 0), .031, .033); F.ellipsoid((0, -.062, .001), (.025, .06, .047), k=.02)
    F.tube([(0, -.1, .036, .0165), (.002, -.152, .04, .0155), (-.003, -.203, .042, .0115)], bone='finA', k=.007); F.tube([(0, -.105, .012, .017), (.003, -.163, .013, .016), (-.002, -.219, .013, .0115)], bone='finB', k=.007)
    F.tube([(0, -.1, -.012, .0165), (-.004, -.15, -.015, .015), (-.024, -.188, -.016, .0115)], bone='finC', k=.007); F.tube([(0, -.092, -.034, .015), (-.004, -.134, -.039, .0135), (-.021, -.165, -.041, .0105)], bone='finC', k=.007); F.tube([(-.006, -.028, .034, .019), (-.014, -.075, .064, .017), (-.02, -.117, .07, .012)], bone='thumb')
    h = m.part('handR', h=.018, mat='skin', col=SKIN, k=.01, bone='hand.R', rigid=True); F = Frame(h, W * [-1, 1, 1], RR, hk); F.capsule((0, .035, 0), (0, -.03, 0), .031, .033); F.ellipsoid((0, -.062, 0), (.028, .06, .048), k=.02)
    for i in range(4): z = .036 - i * .024; F.tube([(-.004, -.098, z, .0175), (.012, -.13, z, .0165), (.037, -.118, z, .0155), (.036, -.084, z, .012)], n=8, k=.006)
    F.tube([(0, -.03, .036, .018), (.03, -.062, .05, .017), (.052, -.098, .034, .013)], n=7)

    # ---- head
    H, f = human_face(m, HC, HK, skin=SKIN, lip='#84383b', iris='#a0742c', brow='#5c2916', nose=1.1, slim=.84, ridge=.2, eye=1.2, smile=-.3, frown=.28, lid='lid*', browb='brow*', jaw='jaw', shade='#5c3a46', blush='#a8504c')
    fc = f['face']; guide(fc, H(0, -.118, .07), 'jaw', .07); f['lip'].nodes[0].bone = f['lip'].nodes[0].boneM = m.bi['head']
    mw = m.part('maw', h=.0075, mat='skin', col='#2c0c0d', noAO=True); [mw.ellipsoid(H(0, -.0905, .114), (.019, .0088, .0105), bone=b) for b in ('head', 'jaw')]
    ec = np.array(B['lid*'][1]); la = m.part('lash', h=.007, mat='hair', col='#1e100c', bone='lid*', mirror=True, noAO=True); rope(la, rim(ec, [.0249 * 1.2 * HK] * 3, unit([.34 + .3 * .28, -1, .16]), H(.037, .0066 + .003 * .84, .1), arc=(-80, 68), N=12), .0052)
    te = m.part('tears', h=.0085, mat='gold', col='#d8a840', bone='head', mirror=True, noAO=True); s = np.linspace(0, 1, 9); P = hug(fc, [H(.038 + .013 * k, -.021 - .066 * k, .17) for k in s], (0, 0, -1), .0025); rope(te, P, .006 + .002 * s, flat=1.2); te.sphere(tuple(P[-1]), .0105)
    nk = m.part('neck', h=.023, mat='skin', col=SKIN, k=.05, paint=lambda v: v.col.__setitem__(slice(None), fade(v.col, lin('#6d4038'), np.clip((1.9 - v.y) * 1.5, 0, .5)))); nk.capsule((0, 1.77, -.012), (0, 1.94, .018), .064, .057, bone='neck'); nk.ellipsoid((0, 1.765, .01), (.12, .05, .08), bone='chest')
    # hair: centre parting swept back under the crown, a braided coronet, two long braids over the chest
    def hairpaint(v): v.col[:] *= (.74 + .5 * np.clip(v.nrm[:, 1], 0, 1) + .3 * (nz(v, 26) - .5))[:, None]; v.col[:] = fade(v.col, lin('#2a120b'), np.clip(.6 - v.ao, 0, .5))
    hr = m.part('hair', h=.0235, mat='hair', col=HAIR, k=.012, bone='head', disp=('strands', .005, 34), paint=hairpaint); cap = lambda x, z, k=1.0: (x, 2.078 + .165 * k * np.sqrt(max(1 - (x / .137) ** 2 - ((z - .012) / .163) ** 2, 0)), z)
    with hr.group(): hr.ellipsoid((0, 2.078, .012), (.137, .165, .163)); hr.plane((0, -.38, .925), (0, 2.16, .135), op='clip')
    hr.ellipsoid((0, 1.985, -.065), (.1, .085, .075), k=.03)
    for i in range(6): z = .125 - i * .046; hr.tube([(*cap(.012, z), .015), (*cap(.075, z + .004), .022), (.13, 2.105 - .004 * i, z * .62 + .018 - .006 * i, .023), (.128, 1.985, .012 - .012 * i, .017)], mirror=True, n=10, col=HAIR2 if i % 2 else HAIR)
    for i in range(11):
        a = np.radians(-105 + i * 21); hr.ellipsoid((.142 * np.sin(a), 2.135 + .012 * np.cos(a) + (.008 if i % 2 else -.008), .008 - .152 * np.cos(a)), (.046, .029, .031), R=rotm((0, -np.degrees(a), 0)) @ rotm((0, 0, 24 if i % 2 else -24)), col=HAIR2 if i % 2 else HAIR, k=.004)
    hb = m.part('braids', h=.027, mat='hair', col=HAIR, k=.006, mirror=True, disp=('strands', .004, 34), paint=hairpaint); Q = spline([(.112, 1.98, -.01), (.142, 1.87, .075), (.15, 1.76, .195), (.15, 1.6, .275), (.15, 1.5, .29), (.15, 1.4, .27), (.152, 1.25, .25), (.158, 1.09, .285), (.164, .95, .315)], 15)
    for i, p_ in enumerate(Q):
        T_ = unit(Q[min(i + 1, 15)] - Q[max(i - 1, 0)]); R_ = basis(T_); r = .048 - .001 * i; b = 'neck' if p_[1] > 1.8 else 'braid1*' if p_[1] > 1.6 else 'braid2*' if p_[1] > 1.34 else 'braid3*'
        hb.ellipsoid(p_ + R_[:, 0] * (.013 if i % 2 else -.013), (r * .86, .062, r * .84), R=R_ @ rotm((0, 0, 28 if i % 2 else -28)), bone=b, col=HAIR2 if i % 2 else HAIR)
    hb.tube([(.165, .92, .32, .028), (.168, .85, .325, .026), (.17, .77, .32, .004)], bone='braid3*', col=HAIR2, n=6)
    br = m.part('braidRings', h=.0195, mat='gold', col=GOLD, mirror=True, rigid=True, paint=oldgold)
    for i, b in ((4, 'braid1*'), (9, 'braid2*'), (15, 'braid3*')): hoop(br, tuple(Q[i]), .045 - .0008 * i, .0145, M=basis(Q[i] - Q[i - 1]), bone=b)
    # crown: the sun coming up over a circlet
    CR = Frame(m.part('crown', h=.0195, mat='gold', col='#8f6d30', bone='head', rigid=True, paint=oldgold), (0, 2.172, .112), rotm((-13, 0, 0))); hoop(CR.p, (0, 2.158, .008), .141, .0145, M=rotm((-7, 0, 0)), ez=1.12)
    for i in range(11): L = .43 if i == 5 else .37 if i % 2 else .285; CR.extrude([(-.024, .1), (.024, .1), (.024, L * .68), (0, L), (-.024, L * .68)], .008, rot=(0, 0, 90 - i * 18), bevel=.35)
    with CR.p.group(): CR.cyl((0, 0, 0), .152, .013, rot=(90, 0, 0)); CR.plane((0, -1, 0), (0, -.012, 0), op='clip')
    CR.tube([(-.155, -.006, .008, .011), (0, -.012, .022, .014), (.155, -.006, .008, .011)], n=12)
    en = Frame(m.part('enamel', h=.017, mat='crystal', col='#4a1a26', bone='head', rigid=True), (0, 2.172, .112), rotm((-13, 0, 0)))
    with en.p.group(): en.cyl((0, 0, .008), .112, .013, rot=(90, 0, 0)); en.plane((0, -1, 0), (0, .004, 0), op='clip')
    sg_ = Frame(m.part('sungem', h=.0105, mat='glow', col='#b8742c', bone='head', rigid=True, noAO=True), (0, 2.172, .112), rotm((-13, 0, 0)))
    with sg_.p.group(): sg_.ellipsoid((0, .004, .016), (.056, .056, .02)); sg_.plane((0, -1, 0), (0, .006, 0), op='clip')
    er = m.part('earrings', h=.0135, mat='gold', col=GOLD, bone='head', mirror=True, noAO=True); er.cone((.137, 1.925, .04), .019, .005, .03); er.sphere((.137, 1.889, .04), .011)
    # collar: a standing ruff pleated like little pipes
    co = m.part('collar', h=.021, mat='cloth', col='#b0a591', bone='chest', paint=lambda v: (ivory(v), v.col.__setitem__((v.nrm[:, 0] * v.x + v.nrm[:, 2] * (v.z + .012)) < -.1, lin(ROSE)))); CO = ((0, 0, 0), .098, .162, .12, .02, 17, .007, 1, .95, 1.)
    co.skirt((0, 1.79, -.014), *CO[1:4], thick=.02, folds=17, amp=.007, ez=.95, arc=(0, 128), rot=(180, 0, 0)); ce = m.part('collarTrim', h=.018, mat='gold', col=GOLD, bone='chest', paint=oldgold); rope(ce, surf(CO, 1, np.radians(np.linspace(-126, 126, 40)), -.012) * [1, -1, -1] + [0, 1.79, -.014], .0125, n=64)

    # ---- chest and belt
    st = m.part('stole', h=.034, mat='cloth', col=ROSE, k=.01, paint=lambda v: (v.col.__imul__((.66 + .5 * nz(v, 12))[:, None]), v.col.__setitem__(slice(None), fade(fade(v.col, lin('#a07a34'), (np.abs(v.x) > .088) * (v.y < 1.2) * .95), lin('#17110e'), np.clip((.36 + .16 * nz(v, 11) - v.y) * 7, 0, .92)))))
    st.tube([(.088, 1.8, .05, .0225), (.098, 1.7, .16, .0225), (.092, 1.57, .185, .0225), (.062, 1.42, .135, .0225), (.045, 1.27, .15, .0225)], flat=2.0, bone='chest', mirror=True, n=14); guide(st, (.05, 1.3, .15), 'spine', .1, mirror=True)
    st.tube([(0, 1.2, .175, .024), (0, 1.03, .3, .024), (0, .84, .385, .024), (0, .58, .405, .024), (0, .31, .405, .022)], flat=4.8, bone='stole1', n=16); guide(st, (0, .55, .4), 'stole2', .16)
    no = m.part('notes', h=.0155, mat='gold', col='#c39a48', rigid=True, paint=oldgold)
    for x, y in ((-.05, .765), (0, .70), (.05, .635), (.05, .56), (0, .50), (-.05, .455)): no.box((x, y, .4265 - .03 * max(0, y - .7)), (.0215, .0175, .013), rnd=.003, bone='stole2')
    bz = hug(bd, [(0, 1.6, .4)], (0, 0, -1), .022)[0]; pe = m.part('pectoral', h=.0142, mat='gold', col='#bd9340', bone='chest', rigid=True, paint=oldgold)   # the cathedral's rose window, what is left of it
    with pe.group(): pe.cyl(tuple(bz), .066, .013, rot=(90, 0, 0)); [pe.ellipsoid(bz + [.037 * np.sin(a), .037 * np.cos(a), .012], (.0125, .0185, .014), R=rotm((0, 0, -np.degrees(a))), op='sub') for a in np.radians(np.arange(0, 360, 60))]
    pe.sphere(tuple(bz + [0, 0, .008]), .0165, mat='crystal', col='#8c3a4c'); pe.tube([(.03, bz[1] + .06, bz[2], .009), (.07, 1.73, .15, .0085), (.085, 1.8, .06, .0085)], mirror=True, n=9)
    bl = m.part('belt', h=.024, mat='leather', col=WINE, bone='hips', rigid=True); bl.cyl((0, 1.235, 0), .164, .044, ez=.88, rnd=.012); bg = m.part('beltGold', h=.02, mat='gold', col=GOLD, bone='hips', rigid=True, paint=oldgold); [hoop(bg, (0, y, 0), .166, .014, ez=.88) for y in (1.278, 1.192)]
    with bg.group(): bg.cyl((0, 1.21, .15), .06, .02, rot=(90, 0, 0)); bg.plane((0, -1, 0), (0, 1.205, 0), op='clip')
    for a in (-72, -36, 0, 36, 72): bg.extrude([(-.012, .055), (.012, .055), (0, .105)], .012, at=(0, 1.21, .155), rot=(0, 0, a), bevel=.3)
    # cracked choir bell and the singed hymn book
    BL = Frame(m.part('bell', h=.02, mat='gold', col='#6a4c26', bone='bell', rigid=True, paint=lambda v: (oldgold(v), v.col.__setitem__(slice(None), fade(v.col, lin('#3f5a48'), np.clip(nz(v, 25, 3) * 1.6 - .75, 0, .6))))), (.285, 1.075, .245), rotm((-12, 0, 8)), 1.25)
    with BL.p.group(): BL.revolve([(0, 0), (.02, 0), (.034, -.014), (.04, -.045), (.046, -.075), (.06, -.103), (.071, -.12), (.062, -.128), (0, -.105)]); BL.extrude([(-.015, -.15), (.017, -.15), (.006, -.108), (.014, -.08), (.001, -.05), (-.004, -.085), (-.011, -.105)], .03, at=(.012, 0, .06), op='sub')
    BL.torus((0, .014, 0), .017, .0085, rot=(90, 0, 0)); BL.sphere((0, -.128, 0), .021, mat='iron', col='#2c2a2c'); BL.p.tube([(.13, 1.2, .13, .011), (.21, 1.15, .2, .0105), (.285, 1.1, .245, .0105)], n=8)
    BR = basis(surf(TN, .1, [-1.2])[0] - surf(TN, .8, [-1.2])[0], ref=(.93, 0, -.36)); BR = np.column_stack([-BR[:, 0], BR[:, 1], -BR[:, 2]]); bo = Frame(m.part('book', h=.024, mat='leather', col='#3d1c22', bone='book', rigid=True), surf(TN, .62, [-1.2], .045)[0], BR, 1.12)
    bo.box((0, 0, 0), (.078, .1, .034), rnd=.008); bo.box((.012, 0, 0), (.078, .092, .022), rnd=.004, mat='bone', col='#8f8064'); bp = Frame(m.part('bookGold', h=.0178, mat='gold', col=GOLD, bone='book', rigid=True, paint=oldgold), bo.c, BR, 1.12)
    for x in (-.06, .06):
        for y in (-.08, .08): bp.box((x, y, .034), (.018, .018, .009), rnd=.004, rot=(0, 0, 45))
    with bp.p.group(): bp.cyl((0, -.012, .036), .032, .011, rot=(90, 0, 0)); bp.plane((0, -1, 0), (0, -.012, 0), op='clip')
    bp.p.tube([(-.15, 1.2, .06, .011), tuple(bo.w((.0, .16, .03))) + (.0105,), tuple(bo.w((0, .1, .02))) + (.0105,)], n=8)

    # ---- the organ: half-sun windchest, bellows, straps, two fans of pipes
    wc = m.part('windchest', h=.032, mat='wood', col=WOOD, bone='chest', rigid=True, paint=lambda v: v.col.__imul__((.7 + .5 * nz(v, 10))[:, None]))
    with wc.group(): wc.cyl(tuple(P0), .19, .056, rot=(90, 0, 0)); wc.plane((0, -1, 0), (0, 1.445, 0), op='clip')
    wg = m.part('windGold', h=.024, mat='gold', col=GOLD, bone='chest', rigid=True, paint=oldgold); a = np.linspace(-106, 106, 30); rope(wg, [np.array(fan(x, .19)) + [0, 0, -.05] for x in a], .016); wg.capsule((-.185, 1.447, -.32), (.185, 1.447, -.32), .016)
    with wg.group(): wg.sphere((0, 1.45, -.325), .062, ); wg.plane((0, -1, 0), (0, 1.447, 0), op='clip')
    for a in (-66, -33, 0, 33, 66): wg.capsule(tuple(np.array(fan(a, .06)) + [0, -.05, -.056]), tuple(np.array(fan(a, .15)) + [0, -.03, -.056]), .013, .006)
    be = m.part('bellows', h=.0265, mat='leather', col='#6d4a30', bone='bellows', rigid=True); [be.box((0, 1.405 - i * .042, -.19), (.128 - .02 * (i % 2) - .004 * i, .013, .07 - .014 * (i % 2)), rnd=.012, k=.012) for i in range(5)]; be.box((0, 1.205, -.19), (.112, .013, .066), mat='wood', col=WOOD); be.capsule((0, 1.2, -.2), (0, 1.14, -.215), .02, .026, mat='gold', col=GOLD)
    sp = m.part('straps', h=.031, mat='leather', col=LEA, bone='chest'); a = np.radians(np.linspace(-68, 66, 14)); D_ = np.column_stack([a * 0, -np.cos(a), -np.sin(a)]); X_ = hug(mt, np.column_stack([a * 0 + .155, 1.6 + .5 * np.cos(a), .5 * np.sin(a)]), D_, .007); rope(sp, X_, .0185, flat=1.8, n=26, mirror=True)
    sb = m.part('buckles', h=.0155, mat='gold', col=GOLD, bone='chest', mirror=True, rigid=True, paint=oldgold); sb.box(X_[10] - D_[10] * .012, (.036, .013, .024), R=rotm((np.degrees(a[10]), 0, 0)), rnd=.005)
    def pipepaint(v): oldgold(v); r = np.linalg.norm(v.pos - P0, axis=1); v.col[:] = fade(v.col, lin('#1c1410'), np.clip((.42 - r) * 3.2, 0, .8) + np.clip((nz(v, 5, 7) - .62) * 2.6, 0, .6) * (v.x < 0)); v.col[:] *= (1 + .28 * np.clip(r - .7, 0, .6))[:, None]
    pp = m.part('pipes', h=.038, mat='gold', col=PIPE, rigid=True, paint=pipepaint); ph = m.part('pipeHoles', h=.03, mat='void', col='#0c0806', rigid=True); pr = m.part('pipeRings', h=.0225, mat='gold', col='#cda04c', rigid=True); pm = m.part('mouths', h=.0195, mat='gold', col='#cda04c', rigid=True)
    TH, RD, GR = (7, 20, 33, 46, 60, 77), (.043, .050, .054, .049, .043, .037), (1, 1, 2, 2, 3, 4)
    for sg, LN in ((1, (.82, 1.05, 1.17, 1.0, .80, .52)), (-1, (.90, 1.12, 1.08, .93, .72, .56))):
        for i in range(6):
            a = np.radians(TH[i]); y = unit([sg * np.sin(a), np.cos(a), -.13]); r, L = RD[i], LN[i]; o = dict(bone=f'pipe{GR[i]}.{"L" if sg > 0 else "R"}'); R_ = basis(y); at = fan(TH[i], .14, sg)
            Frame(pp, at, R_).revolve([(0, 0), (.017, 0), (r, .16), (r, L), (0, L)], **o); F = Frame(pr, at, R_); F.torus((0, L, 0), r + .001, .0155, **o); Frame(ph, at, R_).cyl((0, L - .004, 0), r - .002, .012, **o)
            F = Frame(pm, at, R_); F.box((0, .235, -r + .002), (.019, .0125, .013), rnd=.003, mat='ember', col='#ff9d45', **o); F.extrude([(-.026, .25), (.026, .25), (0, .335)], .0125, at=(0, 0, -r + .002), bevel=.2, **o)

    # shoes in the arch of the hem
    sh = m.part('shoes', h=.032, mat='leather', col=WINE, mirror=True, bone='foot*', k=.03); sh.ellipsoid((.125, .06, .06), (.056, .055, .13)); sh.capsule((.125, .05, .12), (.12, .035, .25), .045, .02); sh.capsule((.125, .1, -.02), (.123, .26, .0), .05, .055, bone='legL*'); sh.ellipsoid((.12, .035, .25), (.024, .022, .035), mat='gold', col=GOLD, k=0)

    # ---- the censer: a little cathedral with a fire still in it
    CN = (cx, cy - 5 * SEG, cz); cs = m.part('censer', h=.0205, mat='gold', col='#b98f40', bone='censer', rigid=True, paint=lambda v: (oldgold(v), v.col.__setitem__(slice(None), fade(v.col, lin('#19110d'), np.clip((nz(v, 13, 1) - .45) * 1.5, 0, .55) * np.clip((CN[1] - .2 - v.y) * 8, 0, 1))))); F = Frame(cs, CN, k=1.15); pol = lambda a, r, y: (r * np.sin(np.radians(a)), y, r * np.cos(np.radians(a)))
    with cs.group():
        F.revolve([(0, -.045), (.015, -.05), (.021, -.085), (.044, -.105), (.088, -.13), (.124, -.17), (.143, -.215), (.148, -.245), (.14, -.29), (.112, -.335), (.066, -.372), (.044, -.388), (.066, -.405), (.082, -.42), (0, -.42)])
        for a in range(0, 360, 45): F.extrude([(-.0225, -.225), (.0225, -.225), (.0225, -.18), (0, -.135), (-.0225, -.18)], .05, at=pol(a, .137, 0), rot=(0, a, 0), op='sub'); F.capsule(pol(a + 22.5, .085, -.302), pol(a + 22.5, .2, -.302), .0185, op='sub')
    F.torus((0, -.248, 0), .15, .0138); F.torus((0, -.018, 0), .027, .0115, rot=(90, 0, 0))
    for a in range(0, 360, 90): F.cone(pol(a + 22.5, .137, -.178), .0165, .003, .052); F.sphere(pol(a + 22.5, .137, -.122), .0105)
    ec_ = Frame(m.part('emberCore', h=.03, mat='ember', col='#ff8a34', bone='censer', rigid=True, noAO=True), CN, k=1.15); ec_.ellipsoid((0, -.235, 0), (.112, .128, .112))
    ck = m.part('chain', h=.0138, mat='gold', col='#a8853f', rigid=True, paint=oldgold); n = 7; pit = 5 * SEG / n
    for i in range(n): y = cy - .02 - (i + .5) * pit * .985; hoop(ck, (cx, y, cz), .029, .0134, M=rotm((90, 90 * (i % 2), 0)), ez=1.9, bone=f'ch{min(5, int((cy - y) / SEG) + 1)}')
    q = lambda s: (EL + (W - EL) * s) * [-1, 1, 1]
    for s in (.5,): hoop(ck, tuple(q(s)), .066 - .012 * s, .013, M=basis(W * [-1, 1, 1] - EL * [-1, 1, 1] + [0, 0, .06 * (1 if s > .5 else -1)]), bone='armL.R')
    return m
