"""Gorvana Emberhide - half-dragon war-chief. A trained body under black iron: she stands on a dragon's feet, carries a rival wyrm's skull on her shoulder, and what is left of the volcano glows in the seams of her hide."""
from sculpt import *
from human import Head, Hand, forged, arc
from body import Body
from armour import *

SK, EMB, ASH, IRON, GOLD, LEA, FUR, HORN, HAIR, HOT = '#8c5138', '#b87a52', '#231a1d', '#2b2a31', '#a8722f', '#3a251c', '#2a1f1b', '#231c1e', '#150f12', '#ff6a1c'

def make():
    B = {
        'root': (None, (0, 0, 0)), 'hips': ('root', (0, 1.16, 0)), 'spine': ('hips', (0, 1.34, 0)), 'chest': ('spine', (0, 1.56, -.01)),
        'neck': ('chest', (0, 1.93, -.01)), 'head': ('neck', (0, 2.04, .01)), 'jaw': ('head', (0, 2.085, .06)), 'lid*': ('head', (.037, 2.17, .13)), 'brow*': ('head', (.04, 2.2, .14)),
        'clav*': ('chest', (.12, 1.84, 0)), 'armU*': ('clav*', (.335, 1.82, -.03)), 'armL*': ('armU*', (.565, 1.485, -.045)), 'hand*': ('armL*', (.755, 1.17, .03)), 'axe*': ('hand*', (.79, 1.085, .06)),
        'legU*': ('hips', (.15, 1.12, 0)), 'legL*': ('legU*', (.215, .64, .07)), 'foot*': ('legL*', (.235, .27, -.11)),
        'tail1': ('hips', (0, 1.13, -.12)), 'tail2': ('tail1', (0, .98, -.44)), 'tail3': ('tail2', (0, .72, -.76)), 'tail4': ('tail3', (0, .5, -1.06)), 'tail5': ('tail4', (0, .42, -1.38)),
        'wing*': ('chest', (.12, 1.78, -.13)), 'wingE*': ('wing*', (.40, 2.12, -.40)), 'wingB*': ('wingE*', (.70, 2.47, -.44)),
        'braid1': ('head', (0, 2.24, -.08)), 'braid2': ('braid1', (0, 2.08, -.2)), 'braid3': ('braid2', (0, 1.86, -.25)), 'braid4': ('braid3', (0, 1.64, -.24)),
        'loinF': ('hips', (0, 1.1, .17)), 'loinF2': ('loinF', (0, .82, .22)), 'loinB': ('hips', (0, 1.1, -.14)), 'loinB2': ('loinB', (0, .82, -.2)),
    }
    m = Model('gorvana', B, 2.5, twist=True, bounds=((-1.7, -.1, -2.0), (1.7, 3.0, 1.2)), info={'springs': [
        {'bones': ['braid2', 'braid3', 'braid4'], 'stiff': .12, 'grav': 6}, {'bones': ['tail3', 'tail4', 'tail5'], 'stiff': .16, 'grav': 1, 'wind': .2},
        {'bones': ['loinF', 'loinF2'], 'stiff': .14, 'grav': 6}, {'bones': ['loinB', 'loinB2'], 'stiff': .14, 'grav': 6}],
        'tip': {'axe.L': [.79, 1.085, .95], 'axe.R': [-.79, 1.085, .95]}, 'mouth': [0, 2.085, .3]})
    sm = lambda x, a, b: np.clip((np.asarray(x, float) - a) / (b - a), 0, 1) ** 2 * (3 - 2 * np.clip((np.asarray(x, float) - a) / (b - a), 0, 1)); mix = lambda c, d, w: c * (1 - np.clip(w, 0, 1)[:, None]) + np.asarray(d) * np.clip(w, 0, 1)[:, None]

    # ---- the body: burnt black at hands and feet, ember in the seams
    def seams(v, size, w, amt, power=3.4, col=HOT):
        d = cracks(v.pos, size); p = v.pos; hot = sm(np.sin(p[:, 0] * 9 + 2.2 * np.sin(p[:, 1] * 7 + 1)) + np.sin(p[:, 1] * 8 + 2 * np.sin(p[:, 2] * 9)) * .8 + np.sin(p[:, 2] * 11 + p[:, 0] * 5) * .6, -.5, 1.1); k = np.clip(1.15 - d / w, 0, 1) * amt; line = np.clip(1.3 - d / (w * 2.2), 0, 1) * np.clip(amt * 1.6, 0, 1); v.col[:] *= (1 - .62 * line)[:, None]; k = k * hot; v.col[:] = mix(v.col, lin(col), k); v.em[:] = np.maximum(v.em, k ** 1.6 * power)
    def hide(v):
        navel = np.exp(-((v.bx / .35) ** 2 + ((v.by - 1.72) / .4) ** 2)) * (v.bz > .5); v.ao[:] = np.maximum(v.ao, navel * .7)
        arm, leg = sm(v.w_armLL + v.w_armLR + v.w_handL + v.w_handR, .15, .95), sm(-v.by, 2.2, 5.2); ash = np.maximum(arm, leg); front = sm(v.nrm[:, 2], .25, .8) * sm(-np.abs(v.bx), -1.5, -.5) * sm(v.by, -.2, .6) * sm(-v.by, -5.2, -4.2)
        v.col[:] = mix(v.col, lin(EMB), front * .75); back = sm(-v.nrm[:, 2], .1, .9); v.col[:] = mix(v.col, lin(ASH) * 1.5, back * .5); v.col[:] = mix(v.col, lin(ASH), ash * .93)
        rough = np.maximum(ash, np.maximum(back, sm(np.abs(v.bx), 1.7, 2.3) * sm(v.nrm[:, 2] * -1, -.75, -.2))); n = .5 + .5 * np.sin(v.x * 37 + 3 * np.sin(v.y * 29)) * np.sin(v.z * 41 + 2 * np.sin(v.x * 23 + v.y * 17)); v.mat[:] = np.where(rough + n * .35 > .62, MAT_ID['scale'], MAT_ID['skin'])
        seams(v, .105, .0052, np.clip(ash * 1.1 + sm(np.abs(v.bx), .9, 1.7) * sm(v.by, .8, 1.6) * sm(-v.by, -3., -2.2) * .8 * (n > .3), 0, 1)); v.col[:] *= (.86 + .2 * n)[:, None]
    bd = Body(m, {'male': .22, 'muscle': 1, 'weight': .48, 'cup': .35, 'firm': .9, 'torso-vshape-incr': .5, 'torso-muscle-dorsi-incr': .8, 'torso-muscle-pectoral-incr': .3, 'upperarm-shoulder-muscle-incr': .8, 'upperarm-muscle-incr': .7, 'lowerarm-muscle-incr': .8, 'stomach-tone-incr': 1, 'upperleg-muscle-incr': .6, 'lowerleg-muscle-incr': .5},
              thick={'armU': 1.13, 'armL': 1.1, 'legU': 1.03, 'legL': .93}, trunk=[(1.0, 1.0, 1), (1.16, .98, 1), (1.34, .93, .97), (1.56, 1.1, 1.05), (1.8, 1.2, 1.1), (1.93, 1.12, 1.05), (2.1, 1.05, 1.05)], cut=1.7)
    bd.skin(keep=lambda v: (v[:, 1] > .25) & (v[:, 1] < 2.03), col=SK, mat='skin', paint=hide)
    fT, fB, fS = bd.field(2.4, only=('hips', 'spine', 'chest', 'neck', 'clav.L', 'clav.R')), bd.field(1.4), bd.field(3.)
    for sd, sg in (('L', 1), ('R', -1)): Hand(m, sd, (sg * .755, 1.17, .03), 1.5, haft=((sg * .79, 1.085, .06), (0, .02, 1), .029), morph={'fingers-diameter-incr': .7}, skin=ASH, mat='scale', claws='#120d0e', long=.08, fat=.001, paint=lambda v: seams(v, .06, .0036, np.ones(len(v.x)) * .85, 2.6))
    # feet of a dragon: she walks on her toes
    f = m.part('feet', h=.013, mat='scale', col=ASH, k=.035, mirror=True, bone='foot*', paint=lambda v: seams(v, .07, .004, np.ones(len(v.x)) * .8, 2.4))
    f.capsule((.236, .30, -.105), (.25, .085, .03), .052, .056, fx=1.05); f.ellipsoid((.25, .075, .055), (.072, .05, .06)); toes = [((.255, .062, .07), (.262, .052, .175), (.265, .034, .255)), ((.225, .062, .06), (.182, .05, .145), (.155, .032, .21)), ((.285, .062, .055), (.332, .05, .13), (.362, .032, .19)), ((.245, .07, .0), (.238, .05, -.07), (.234, .034, -.125))]
    for a, b, c in toes: f.capsule(a, b, .042, .036); f.ellipsoid(b, (.036, .035, .038)); f.capsule(b, c, .034, .027)
    spikes(m, 'claws', [(c, np.subtract(c, b) + [0, .02, 0], .095, .023, (0, -.42, 0)) for a, b, c in toes], '#120d0e', 'foot*', mirror=True, flat=.8)

    # ---- the head
    HC, HK = np.array([0, 2.172, .032]), 1.23
    def drake(V, b):
        V = V.copy(); g = lambda cx, cy, rx, ry: np.exp(-(((np.abs(b[:, 0]) - cx) / rx) ** 2 + ((b[:, 1] - cy) / ry) ** 2)) * np.clip((b[:, 2] - 5) / 4, 0, 1)
        V[:, 2] += .09 * g(2.6, 75.3, 2.7, .8) - .05 * g(4.2, 68.4, 1.4, 1.6); V[:, 0] *= 1 + .07 * g(0, 64.5, 4, 2); return V
    def face(v):
        q = np.hypot(v.bx / 1.15, v.by - 70.); soft = np.clip((7.4 - q) / 1.6, 0, 1) * (v.bz > 6.5); v.mat[:] = np.where(soft > .4, MAT_ID['skin'], MAT_ID['scale']); v.col[:] = v.fade(v.col, lin(ASH) * 1.4, (1 - soft) * .8)
        a = np.abs(v.bx); band = np.exp(-((v.by - 72.9 - .10 * a) / (1.15 + .1 * a)) ** 4) * (v.bz > 3.5) * np.clip((7.6 - a) / .6, 0, 1); v.col[:] = v.fade(v.col, lin('#120a0c'), band * .93)
        for x, w, y0 in ((2.0, .22, 67.2), (2.95, .28, 65.4), (3.95, .22, 67.6)): v.col[:] = v.fade(v.col, lin('#120a0c'), np.clip(1.25 - np.abs(a - x - (72 - v.by) * .05) / w, 0, 1) * (v.by < 72) * np.clip((v.by - y0) / 1.4, 0, 1) * (v.bz > 6) * .9)
        v.pos = np.stack([v.x, v.y, v.z], 1); seams(v, .05, .0030, (1 - soft) * .7 * (v.by < 74), 2.4)
    hd = Head(m, HC, HK, {'male': .10, 'old': .14, 'muscle': 1, 'weight': .34, 'cheek-bones-incr': 1, 'cheek-inner-decr': .5, 'head-rectangular': .25, 'chin-width-incr': .3, 'chin-prominent-incr': .35, 'chin-bones-incr': .5, 'forehead-scale-vert-decr': .6, 'nose-hump-incr': .35, 'nose-flaring-incr': .5, 'eyebrows-angle-down': .8, 'eyebrows-*-down': .9, 'nose-*-elevation': .45, 'mouth-depression': .35, 'eye-scale-incr': .35, 'eye-corner2-up': .7, 'mouth-scale-horiz-incr': .25, 'mouth-lowerlip-volume-incr': .3, 'mouth-upperlip-volume-incr': .2},
              skin='#8f4029', lip='#3d1013', blush='#a03a22', shade='#3f1512', iris='#ffd23e', iris2='#ff7a18', glow=2.2, slit=1, pupil=.55, liner=1., lash=.5, lids='#120a0c', warp=drake, paint=face); H = hd.H
    # horns: a great pair that sweeps back and up, a small one behind the ears, a crown of thorns along the brow
    horn(m, 'horns', [(.056, 2.258, .066, .040), (.118, 2.312, .035, .044), (.212, 2.352, -.075, .041), (.285, 2.42, -.225, .033), (.298, 2.545, -.345, .023), (.252, 2.68, -.385, .012), (.205, 2.765, -.365, .002)], HORN, '#d8551c', 'head', rings=14, upto=.76, glow=1., mirror=True)
    horn(m, 'horns2', [(.096, 2.165, -.005, .022), (.15, 2.15, -.05, .021), (.205, 2.165, -.125, .015), (.235, 2.22, -.195, .007), (.24, 2.27, -.225, .001)], HORN, '#6b3a22', 'head', rings=7, n=30, k=10, mirror=True)
    rows = []
    for x, y, L in ((.0, 77.6, .052), (1.9, 77.5, .044), (3.6, 76.6, .040), (5.0, 75.3, .034)):
        for sg in ((1, -1) if x else (1,)): p_, n_ = hd.at(sg * x, y, 0, True); rows.append((p_, n_ + [0, .9, -.35], L, .0115, (0, .1, -.5)))
    for x, y, L in ((6.2, 67.2, .055),):
        for sg in (1, -1): p_, n_ = hd.at(sg * x, y, 0, True); rows.append((p_, n_ * .7 + [sg * .3, -.05, -.8], L, .0125, (0, .15, -.2)))
    spikes(m, 'thorns', rows, HORN, 'head', tip='#4a2a20', k=7, n=6)
    # a mane that stands up on the crown and falls down her back, black with burning ends
    rng = np.random.default_rng(12); cv, wd, up = [], [], []
    fall = lambda q, s: np.array([q[0] * .9, .35 - 2.6 * s, -.95 + 1.15 * s])
    for i in range(118):
        t = np.radians(rng.uniform(22, 172)); x = rng.uniform(-1, 1) * (.034 + .046 * np.sin(max(0, t - .5))); y0, z0 = .128 * np.sin(t), .118 * np.cos(t); q = HC + np.array([x, y0 - .014, z0 - .02]); d = np.array([x * 5, np.sin(t) * .55 + .2, np.cos(t) * .45 - .85]); L = rng.uniform(.42, .66) + .18 * (t < 1.9); cv.append(lock(q, d, L, fall, 10, .34)); wd.append(rng.uniform(.015, .025)); up.append((rng.uniform(-.4, .4), .7, -.5))
    for i in range(9): a = np.array([.085 + .006 * (i % 3), 2.205 - .012 * i, -.02 - .008 * i]); cv.append(np.array([a, a + [.05, -.06, .02], (.135 + .012 * (i % 4), 2.02 - .01 * i, .055 + .012 * (i % 3)), (.150 + .014 * (i % 3), 1.88, .150 + .01 * (i % 2)), (.155 + .012 * (i % 4), 1.72 - .03 * (i % 3), .205 + .008 * (i % 2)), (.150 + .01 * i, 1.60 - .025 * (i % 4), .205)])); wd.append(.015 + .004 * (i % 3)); up.append((.5, .2, 1))
    def mane(V): y = V[:, 1]; b = m.bi; ys = np.array([2.24, 2.08, 1.86, 1.64]); k = np.clip(np.searchsorted(-ys, -y), 0, 4); a = np.array([b['head'], b['braid1'], b['braid2'], b['braid3'], b['braid4']]); hi = np.array([2.40, 2.24, 2.08, 1.86, 1.64])[k]; lo = np.array([2.24, 2.08, 1.86, 1.64, 1.40])[k]; w = np.clip((hi - y) / (hi - lo), 0, 1); front = (V[:, 2] > -.02) & (y > 2.02); k0 = np.where(front, 0, k); w = np.where(front, 0, w); return a[k0], a[np.minimum(k0 + 1, 4)], w * .9
    locks(m, 'mane', cv, wd, np.array(wd) * .55, '#240d0a', '#ff5c18', None, up=up, glow=1.25, weights=mane, n=11)

    # ---- armour: black iron with gold lips
    iron = dict(mat='iron', col=IRON, rigid=True); gold = dict(mat='gold', col=GOLD, rigid=True)
    neck = lambda c: c.drop('capsule', (0, 1.84, -.012), (0, 2.1, .0), .112, .104); front, behind = Cut().keep('plane', (0, 0, -1), (0, 0, .0)), Cut().keep('plane', (0, 0, 1), (0, 0, .0))
    P = [(.27, 1.99), (.262, 1.82), (.268, 1.72), (.288, 1.62), (.262, 1.555), (.175, 1.522), (.085, 1.485), (0, 1.43)]; P = P + [(-x, y) for x, y in P[-2::-1]]
    chest = neck(outline(P)).drop('ellipsoid', (.40, 1.80, -.02), (.155, .175, .22), mirror=True); keel = lambda p, r: p.capsule((0, 1.93, .06), (0, 1.44, .165), .018 + r, .026 + r, k=.07)
    cp, cr = m.part('cuirass', h=.0115, bone='chest', **iron), m.part('cuirassRim', h=.0105, bone='chest', **gold)
    plate(cp, fT, .024, .022, chest, front, keel); rim(cr, fT, .024, .022, chest, front, keel)
    bk = chest.drop('ellipsoid', (.13, 1.79, -.2), (.075, .10, .12), mirror=True); plate(cp, fT, .024, .022, bk, behind); rim(cr, fT, .024, .022, bk, behind)
    Y = [(.255, 1.99), (.262, 1.80), (.20, 1.735), (.115, 1.735), (.055, 1.70), (0, 1.63)]; Y = Y + [(-x, y) for x, y in Y[-2::-1]]; yoke = neck(outline(Y)).drop('ellipsoid', (.40, 1.80, -.02), (.155, .175, .22), mirror=True); plate(cp, fT, .039, .02, yoke, front, keel); rim(cr, fT, .039, .02, yoke, front, keel, w=.013)
    # the ember they could not put out, held by four claws
    o = fT.hit((0, 1.645, 1), (0, 0, -1), .062); gm = m.part('heart', h=.007, mat='glow', col='#ff5a14', bone='chest', rigid=True); gm.ellipsoid(o + [0, 0, -.004], (.030, .044, .018)); cr.torus(o + np.array([0, 0, -.010]), .038, .0095, rot=(90, 0, 0), ez=1.4); spikes(m, 'heartClaws', [(o + np.array([.048 * np.sin(a), .066 * np.cos(a), -.014]), (-.35 * np.sin(a), -.5 * np.cos(a), .8), .052, .012, (-.5 * np.sin(a), -.6 * np.cos(a), -.35)) for a in np.radians([0, 90, 180, 270])], GOLD, 'chest', mat='gold', n=6)
    g = m.part('gorget', h=.0115, bone='chest', **iron); gr = m.part('gorgetRim', h=.0105, bone='chest', **gold)
    for q, prof in ((g, [(.130, 1.875), (.120, 1.93), (.138, 1.995), (.153, 2.0), (.138, 1.93), (.152, 1.878)]), (gr, [(.133, 1.985), (.138, 2.005), (.158, 2.012), (.157, 1.990)])):
        with q.group(rnd=.002): q.revolve(prof, at=(0, 0, -.008), ez=1.03); q.wedge((0, 0, -.008), 0, 44, op='sub'); q.plane((0, .93, .36), (0, 1.985, .05), op='clip')
    # right shoulder: three plates that climb over each other, and the skull of the wyrm that wanted her mountain
    pd, pr = m.part('pauldron', h=.0115, bone='clav.R', **iron), m.part('pauldronRim', h=.0100, bone='clav.R', **gold); ua, ub = (np.array(B['armU*'][1]) * [-1, 1, 1], np.array(B['armL*'][1]) * [-1, 1, 1]); du = unit(ub - ua); O = unit(np.array([-1, 0, 0]) - du * (np.array([-1., 0, 0]) @ du)); RA = np.column_stack([-O, -du, np.cross(-O, -du)]); zf = (0, 0, 1)
    dome = np.array([-.372, 1.852, -.03]); cd = vee(dome + du * .088, du, zf, 20); Rd = (0, 0, 33)
    for q, g in ((pd, 0), (pr, .006)):
        with q.group(rnd=.003):
            with q.group(shell=.021 + 2 * g): q.ellipsoid(dome, np.array([.178, .150, .200]) + g, rot=Rd); q.capsule(dome - O * .10 + [0, .13, 0], dome + O * .16 + du * .12, .014 + g, k=.06)
            cd.put(q, .003 if g else 0)
            if g:
                with q.group(op='sub'): cd.put(q, -.016, first=True)
    for i, (s0_, r0, r1) in enumerate(((.150, .178, .148), (.232, .166, .138))): e = ua + du * s0_; c = vee(e, du, zf, 22).keep('plane', tuple(-O), tuple(ua - O * .055)); lame(pd, pr, e - du * .05 - O * -.012, RA, r0, r1, .085, c, ez=1.08, bone='armU.R', ridge=lambda q, g, e=e, r0=r0, r1=r1: q.capsule(e - du * .13 + O * (r1 + .005), e + du * .02 + O * (r0 + .016), .010 + g, k=.05, bone='armU.R'))
    skull(m, np.array([-.405, 2.0, .045]), look((-.52, -.16, .84), (.84, 0, .52)), 1.12, 'clav.R')
    # left shoulder: bare arm under scales of iron
    la, ld, lo_ = ua * [-1, 1, 1], du * [-1, 1, 1], O * [-1, 1, 1]
    for off, s0_, up0, bn in ((.050, .055, .20, 'clav.L'), (.036, .135, .11, 'armU.L'), (.022, .215, .11, 'armU.L')):
        e = la + ld * s0_; c = vee(e, ld, zf, 26); lim = Cut().keep('plane', tuple(-lo_), tuple(la - lo_ * (.03 if bn[0] == 'a' else .115))).keep('plane', tuple(-ld), tuple(e - ld * up0))
        for p, fn in ((pd, plate), (pr, rim)): fn(p, fS, off, .018, c, lim, ridge=lambda q, g, e=e, off=off, bn=bn: q.capsule(e - ld * .12 + lo_ * (.128 + off), e + ld * .02 + lo_ * (.118 + off), .008 + g, k=.045, bone=bn), bone=bn)
    # a collar of wolf round both shoulders
    cv, wd, up = [], [], []
    for r, y, n_, L in ((.165, 1.945, 34, .17), (.18, 1.915, 40, .22), (.195, 1.88, 44, .25), (.20, 1.85, 40, .27)):
        for i in range(n_):
            a = np.radians(np.interp(i / (n_ - 1), [0, 1], [40, 320]) + rng.uniform(-4, 4)); d = np.array([np.sin(a), .25, np.cos(a) * .9])
            cv.append(lock((r * np.sin(a), y + rng.uniform(-.01, .01), r * np.cos(a) * .78 - .025), d, L * rng.uniform(.8, 1.25), lambda q, s: (d[0] * .55, -1.1 * s, d[2] * .55), 6, .5, fS, .05)); wd.append(rng.uniform(.019, .030)); up.append(d + [0, 1, 0])
    locks(m, 'mantle', cv, wd, np.array(wd) * .5, FUR, '#7d624c', 'chest', mat='fur', up=up, k=6, n=7, vary=.35, shape=((0, .7), (.3, 1), (.75, .6), (1, .04)))
    # bracers: a ring of iron and a fin that covers the elbow
    a0, a1 = np.array(B['armL*'][1]), np.array(B['hand*'][1]); d = unit(a1 - a0); of = unit(np.array([1., .1, -.35]) - d * (np.array([1., .1, -.35]) @ d)); bc, br = m.part('bracers', h=.0105, bone='armL*', mirror=True, **iron), m.part('bracerRim', h=.0095, bone='armL*', mirror=True, **gold)
    tube_ = Cut().keep('plane', -d, a0 + d * .115).keep('plane', d, a0 + d * .335); near = Cut().keep('capsule', a0, a1, .16); plate(bc, fB, .016, .017, tube_, near); rim(br, fB, .016, .017, tube_, near, w=.013)
    fin = outline([(-.034, -.112), (.034, -.112), (.044, .02), (.032, .10), (0, .185), (-.032, .10), (-.044, .02)], at=a0 + d * .215 + of * .1, z=of, x=np.cross(d, of), half=.085); fin = Cut([(k, n, a, {**o_, 'R': np.column_stack([np.cross(-d, of), -d, of])}) for k, n, a, o_ in fin.q]); plate(bc, fB, .029, .018, fin); rim(br, fB, .029, .018, fin, w=.012)
    spikes(m, 'bracerSpikes', [(a0 + d * s + of * r, of * .8 - d * .75, L, .019, -d * .25) for s, r, L in ((.13, .082, .125), (.205, .083, .105), (.275, .074, .085))], IRON, 'armL*', tip='#a9a4ad', mat='iron', mirror=True)
    # belt, buckle, war skirt
    bl = m.part('belt', h=.012, mat='leather', col=LEA, bone='hips', rigid=True); b_ = Cut().keep('plane', (0, 1, .10), (0, 1.20, 0)).keep('plane', (0, -1, -.10), (0, 1.105, 0)); plate(bl, fT, .018, .018, b_); rim(m.part('beltRim', h=.0105, bone='hips', **gold), fT, .018, .016, b_, w=.012, rise=.004)
    maw(m, fT.hit((0, 1.15, 1), (0, 0, -1), .028), 1.0)
    ts, tr = m.part('tassets', h=.0125, bone='legU*', mirror=True, **iron), m.part('tassetRim', h=.0105, bone='legU*', mirror=True, **gold); leg = lambda y: np.array([.15 + (1.12 - y) * .135, y, (1.12 - y) * .145])
    for y, off, L, W, angs in ((.895, .030, .155, .088, (34, 82, 130)), (1.02, .052, .150, .092, (12, 58, 106, 152))):
        for i, a in enumerate(angs): t = np.radians(a); oo = np.array([np.sin(t), .12, np.cos(t)]); q = [(-W * .88, .10), (W * .88, .10), (W, -L * .25), (W * .52, -L * .72), (0, -L * 1.08), (-W * .52, -L * .72), (-W, -L * .25)]; c = outline(q, at=leg(y) + unit(oo) * .22, z=oo, x=(np.cos(t), 0, -np.sin(t)), half=.185); e = off + .007 * (i % 2); plate(ts, fS, e, .017, c); rim(tr, fS, e, .017, c, w=.013, rise=.0055)
    def cloth(v):
        x, u = np.abs(v.cx), v.cu; e = np.minimum(1 - x, 1.2 - u); n = .5 + .5 * np.sin(v.x * 60 + 2 * np.sin(v.y * 30)); v.col[:] *= (.7 + .4 * n - .35 * u)[:, None]; line = (np.abs(e - .13) < .045) & (u < .93); v.col[line] = lin(GOLD) * .9; v.mat[line] = MAT_ID['gold']
        s = v.cu * 1.0; claw = sum((np.abs(v.cx - k * (.20 + .35 * (s - .32)) ) < .065 * np.clip((.62 - s) / .3, 0, 1)) * (s > .30) * (s < .62) for k in (-1.4, 0, 1.4)) + (np.hypot(v.cx / .42, (s - .27) / .06) < 1); v.col[claw > 0] = lin('#d0531e'); v.em[claw > 0] = np.maximum(v.em[claw > 0], .5); v.col[:] = mix(v.col, lin('#0d0708'), sm(u, .72, 1.0) * .8)
    hem = lambda x: .05 + .05 * np.sin(x * 9 + 1) + .07 * (np.sin(x * 23) > .45) + .10 * abs(x) ** 2
    for nm, path, w, bn, sd in (('loinF', [(0, 1.115, .172), (0, 1.0, .205), (0, .8, .228), (0, .47, .225)], lambda u: .112 - .022 * u, 'loinF', (1, 0, 0)), ('loinB', [(.095, 1.10, -.118), (.10, .98, -.165), (.105, .8, -.185), (.11, .50, -.19)], lambda u: .075 - .012 * u, 'loinB', unit(np.array([1, 0, .35]))), ('loinC', [(-.095, 1.10, -.118), (-.10, .98, -.165), (-.105, .8, -.185), (-.11, .50, -.19)], lambda u: .075 - .012 * u, 'loinB', unit(np.array([1, 0, -.35])))):
        V, T, cx, cu = banner(path, w, hem=hem, side=sd, amp=.012 if nm == 'loinF' else .010, nx=34, ny=54); k = np.clip((.92 - V[:, 1]) / .2, 0, 1); m.mesh(nm, V, T, '#6b1715', 'cloth', (np.full(len(V), m.bi[bn]), np.full(len(V), m.bi[bn + '2']), k), cloth, None, None, dict(cx=cx, cu=cu if nm == 'loinF' else cu * 0 + np.where(cu > .5, cu, 0)))
    # greaves
    s0, s1 = np.array(B['legL*'][1]), np.array(B['foot*'][1]); ds = unit(s1 - s0); fr = unit(np.array([.12, 0, 1.]) - ds * (np.array([.12, 0, 1.]) @ ds)); gv, gt = m.part('greaves', h=.012, bone='legL*', mirror=True, **iron), m.part('greaveRim', h=.0105, bone='legL*', mirror=True, **gold)
    q = [(-.105, -.165), (0, -.20), (.105, -.165), (.115, .03), (.07, .125), (0, .205), (-.07, .125), (-.115, .03)]; c = Cut().keep('extrude', q, .13, at=s0 + ds * .235 + fr * .115, R=np.column_stack([np.cross(-ds, fr), -ds, fr])); rg = lambda p, r: p.capsule(s0 + ds * .04 + fr * .10, s0 + ds * .42 + fr * .058, .012 + r, k=.05); plate(gv, fB, .020, .019, c, None, rg); rim(gt, fB, .020, .019, c, None, rg, w=.014)
    kc = s0 + np.array([0, .015, .075]); kp, kr = m.part('knees', h=.0115, bone='legL*', mirror=True, **iron), m.part('kneeRim', h=.0105, bone='legL*', mirror=True, **gold); q = [(-.07, -.075), (0, -.11), (.07, -.075), (.088, .015), (.05, .085), (0, .125), (-.05, .085), (-.088, .015)]; c = outline(q, at=kc + [0, 0, .06], z=(.1, .12, 1), half=.10)
    for p, r, cutp in ((kp, 0, 0), (kr, .006, 1)):
        with p.group(rnd=.003):
            with p.group(shell=.02 + r * 2): p.ellipsoid(kc, np.array([.105, .125, .098]) + r); p.capsule(kc + [0, .1, .06], kc + [0, -.1, .06], .02 + r, k=.05)
            c.put(p, .003 * cutp)
            if cutp:
                with p.group(op='sub'): c.put(p, -.013, first=True)
    spikes(m, 'kneeHorn', [(kc + [.005, .0, .088], (.08, .55, 1), .125, .029, (0, .45, -.15))], HORN, 'legL*', tip='#7a5b45', mirror=True)

    # ---- tail
    Q = spline([(0, 1.15, -.06, .115), (0, 1.09, -.22, .118), (0, .98, -.44, .10), (0, .72, -.76, .078), (0, .50, -1.06, .056), (0, .42, -1.38, .036), (0, .46, -1.62, .02)], 64); V, T, u, A = sweep(Q[:, :3], Q[:, 3], Q[:, 3] * 1.06, (0, 1, 0), 26, lambda a, u: 1 + .10 * np.maximum(np.sin(a), 0) ** 8); zs = np.array([-.12, -.44, -.76, -1.06, -1.38]); k = np.clip(np.searchsorted(-zs, -V[:, 2]) - 1, 0, 4); nx_ = np.minimum(k + 1, 4); w = np.where(k < 4, np.clip((zs[k] - V[:, 2]) / (zs[k] - zs[nx_] + 1e-9), 0, 1), 0); w = np.clip((w - .5) * 1.6 + .3, 0, .95); ti = np.array([m.bi[f'tail{i}'] for i in range(1, 6)])
    def hideT(v): under = sm(-v.nrm[:, 1], .2, .9); v.col[:] = mix(v.col, lin(ASH), sm(v.tu, .25, .8) * .9); v.col[:] = mix(v.col, lin(EMB) * .7, under * .7); seams(v, .10, .0055, sm(v.tu, .1, .5) * .9, 3.)
    m.mesh('tail', V, T, SK, 'scale', (ti[k], ti[nx_], w), hideT, cull=.02, extra=dict(tu=u)); td = unit(np.gradient(Q[:, :3], axis=0)); up_ = np.cross(np.tile([1., 0, 0], (65, 1)), td); up_ *= np.sign(up_[:, 1:2])
    for i in range(5): spikes(m, 'tailSpikes', [(Q[j, :3] + up_[j] * Q[j, 3] * 1.05, up_[j] + td[j] * .85, .125 * (1 - j / 90), .028 * (1 - j / 110), td[j] * .3) for j in range(4 + i * 12, 4 + i * 12 + 12, 4) if j < 62], HORN, f'tail{i + 1}', tip='#5a3426')
    e = Q[-1, :3]; spikes(m, 'tailClub', [(Q[60 - 5 * k, :3], (sg * .95, .42, -.62), .30 - .03 * k, .030, (0, .22, -.25)) for k in (0, 1) for sg in (1, -1)] + [(Q[62, :3], (0, .25, -1), .22, .024, (0, .3, 0))], HORN, 'tail5', tip='#e0601e', glow=.9, n=9)

    # ---- wings: scarred, half spread, wide enough to frame her
    S, E, W = (np.array(q) for q in ((.12, 1.78, -.13), (.40, 2.12, -.40), (.70, 2.47, -.44))); F = [np.array(q) for q in ((1.30, 2.02, -.58), (1.13, 1.52, -.68), (.80, 1.25, -.68))]; low = np.array((.13, 1.32, -.20)); f4 = np.array((.44, 1.24, -.60))
    def bone_(p0, p1, r0, r1, nm, bow=(0, 0, 0), n=16, k=10): mid = (np.asarray(p0) + p1) / 2 + bow; Q = spline([(*p0, r0), (*mid, (r0 + r1) / 2 * .92), (*p1, r1)], n); V, T, u, A = sweep(Q[:, :3], Q[:, 3], Q[:, 3], (0, 0, 1), k); mir(nm, V, T, DK, 'scale', lambda v: v.col.__imul__((.75 + .5 * sm(v.wu, .0, 1.))[:, None]), dict(wu=u)); return Q[:, :3]
    DK = '#33191a'
    def mir(nm, V, T, col, mat, paint, ex, w=None, em=None):
        for sg, s in ((1, '.L'), (-1, '.R')): bn = ('wingB' + s, 'wingB' + s, 0) if w is None else (np.full(len(V), m.bi[w[0] + s]), np.full(len(V), m.bi[w[1] + s]), w[2]); m.mesh(nm + s, V * [sg, 1, 1], T if sg > 0 else T[:, [0, 2, 1]], col, mat, bn, paint, em, None, ex)
    def arm_(nm, pts, bones, n=22):
        Q = spline(pts, n); V, T, u, A = sweep(Q[:, :3], Q[:, 3], Q[:, 3] * 1.15, (0, 0, 1), 12); mir(nm, V, T, DK, 'scale', lambda v: seams(v, .07, .004, np.ones(len(v.x)) * .5, 2.2), {}, (bones[0], bones[1], np.clip(u * 1.3 - .3, 0, 1) * .5))
    arm_('wingArm', [(*(S + [-.04, -.05, .05]), .050), (*S, .056), (*((S + E) / 2 + [.02, .02, -.03]), .050), (*E, .040)], ('wing', 'wingE')); arm_('wingFore', [(*E, .042), (*((E + W) / 2 + [-.03, .03, -.02]), .036), (*W, .034)], ('wingE', 'wingB'))
    fg = [bone_(W, F[0], .028, .007, 'f1', (.13, .10, .0)), bone_(W, F[1], .025, .006, 'f2', (.10, .10, -.02)), bone_(W, F[2], .024, .006, 'f3', (.04, .08, -.05))]; el4 = spline([(*E, .026), (*((E + f4) / 2 + [.03, .04, -.05]), .017), (*f4, .006)], 16); V, T, u, A = sweep(el4[:, :3], el4[:, 3], None, (0, 0, 1), 9); mir('f4', V, T, DK, 'scale', None, {}, ('wingE', 'wingE', u * 0))
    spikes(m, 'wingClaw', [(W + [.0, .01, .0], (-.25, 1, .25), .17, .030, (.35, -.1, .1))], HORN, 'wingB*', tip='#7a5b45', mirror=True); spikes(m, 'wingSpur', [(E + [-.01, .02, 0], (-.35, .8, -.2), .10, .022, (0, 0, 0))], HORN, 'wingE*', tip='#7a5b45', mirror=True)
    def skin_(v):
        e = v.wu; vein = np.exp(-((np.abs(((v.wv * 5 + .35 * np.sin(e * 5)) % 1) - .5)) / .055) ** 2) * sm(e, .12, .4); v.col[:] = mix(lin('#54130f')[None] * np.ones((len(e), 1)), lin('#d8421a'), sm(e, .05, .9) * (.55 + .45 * np.sin(np.pi * v.wv))); v.col[:] = mix(v.col, lin('#2a0c0d'), vein * .7); v.em[:] = sm(e, .25, 1.) * .5 * (1 - .8 * vein); rimE = sm(e, v.wm - .055, v.wm - .015); hot = sm(e, v.wm - .17, v.wm - .06) * (1 - rimE) * (.45 + .55 * sm(np.sin(v.wv * 23 + 3 * np.sin(e * 9)), -.4, .7)); v.col[:] = mix(v.col, lin('#ff7a22'), hot * .85); v.em[:] += hot * 1.15; v.col[:] = mix(v.col, lin('#1a0809'), rimE * .85); v.em[:] *= 1 - rimE; v.ao[:] = np.maximum(v.ao, .62)    # the torn edges still smoulder: that is what one sees of her from above
    for nm, a, b, w, edge, torn, bones in (('m1', fg[0], fg[1], .055, .20, ((.62, .06, .16),), ('wingB', 'wingB', None)), ('m2', fg[1], fg[2], .05, .20, ((.35, .05, .13), (.8, .04, .08)), ('wingB', 'wingB', None)), ('m3', fg[2], None, .05, .20, ((.55, .06, .14),), ('wingB', 'wingE', 'v')), ('m4', el4[:, :3], None, .045, .18, ((.4, .05, .10),), ('wingE', 'wing', 'v'))):
        if nm == 'm3': b = np.vstack([spline([W, (W + E) / 2 + [-.03, .03, -.02], E], 5)[:-1], el4[:, :3]])
        if nm == 'm4': b = np.vstack([spline([E, (S + E) / 2 + [.02, .02, -.03], S], 5)[:-1], spline([S, (S + low) / 2 + [.01, 0, -.04], low], 8)])
        a_, b_2 = (np.array([np.interp(np.linspace(0, 1, 9), np.linspace(0, 1, len(q)), q[:, i]) for i in range(3)]).T for q in (np.asarray(a), np.asarray(b))); V, T, uu, vv = sail(a_, b_2, w, edge, 18, 16, .0035, torn, n=(.15, .1, -1)); wm = np.zeros(len(V)); [wm.__setitem__(vv == x, uu[vv == x].max()) for x in np.unique(vv)]; mir(nm, V, T, '#7a2314', 'skin', skin_, dict(wu=uu, wv=vv, wm=wm), (bones[0], bones[1], vv if bones[2] else uu * 0))

    # ---- the axes: bearded crescents, the edge still white from the forge
    AR, at = np.column_stack([(0, 0, 1.), (0, -1., 0), (1., 0, 0)]), (.79, 1.085, .70)
    Q = np.array([(.79, 1.085, z) for z in np.linspace(-.40, .90, 90)]); z = Q[:, 2]; r = np.where(z < .34, .0265 + .0022 * np.abs(((z * 26) % 1) - .5) * 2, .0255) + .004 * (z > .5); V, T, u, A = sweep(Q, r, r * 1.12, (0, 1, 0), 12); grip = V[:, 2] < .34
    for sg, s in ((1, '.L'), (-1, '.R')): m.mesh('haft' + s, V * [sg, 1, 1], T if sg > 0 else T[:, [0, 2, 1]], np.where(grip[:, None], lin(LEA) * 1.1, lin('#241a18')), np.where(grip, MAT_ID['leather'], MAT_ID['wood']), 'axe' + s, None, None, None)
    cres = [(-.315, .235), (-.268, .298), (-.19, .345), (-.09, .372), (.02, .376), (.125, .352), (.215, .302), (.30, .215)]; ol = [(.10, .028), (.125, .105), (.195, .165)] + cres[::-1] + [(-.205, .205), (-.135, .165), (-.10, .10), (-.092, .028)]
    forged(m, 'axeBlade', ol, set(range(3, 10)), .023, .058, at, AR, 'axe*', col='#35333d', mat='iron', glow=('#ffb058', 2.4), mirror=True, thin=lambda x, y: 1.3 - y * 1.7)
    forged(m, 'axeInlay', [(.075, .03), (.09, .115), (.14, .185), (.165, .235), (.06, .285), (-.06, .282), (-.165, .235), (-.12, .175), (-.068, .10), (-.06, .03)], set(), .0265, .01, at, AR, 'axe*', col='#5b4128', mat='gold', mirror=True, thin=lambda x, y: 1.25 - y * 1.5)
    forged(m, 'axeSpike', [(-.065, -.028), (-.07, -.10), (-.045, -.185), (.045, -.285), (.03, -.18), (.055, -.10), (.065, -.028)], {1, 2, 3, 4}, .021, .022, at, AR, 'axe*', col='#35333d', edge='#c9c2c6', mat='iron', mirror=True)
    cr_ = [[(.02, .06), (.045, .12), (.02, .165), (.055, .215), (.035, .262)], [(-.02, .06), (-.03, .13), (-.075, .165), (-.08, .225), (-.125, .25)], [(.045, .12), (.085, .16), (.105, .215)], [(.0, .07), (-.005, .14), (-.03, .20), (-.02, .26)]]; VV, TT, o_ = [], [], 0
    for c in cr_:
        for sz in (1, -1): Q = np.array([(x, y, sz * (.0275 * (1.25 - y * 1.5))) for x, y in c]); V, T, *_ = sweep(spline(Q, 10), np.interp(np.linspace(0, 1, 11), [0, .5, 1], [.0075, .0055, .001]), .004, (0, 0, 1), 6); VV.append(V @ AR.T + at); TT.append((T if np.linalg.det(AR) > 0 else T[:, [0, 2, 1]]) + o_); o_ += len(V)
    V, T = np.vstack(VV), np.vstack(TT); [m.mesh('axeCracks' + s, V * [sg, 1, 1], T if sg > 0 else T[:, [0, 2, 1]], '#ff7a22', 'glow', 'axe' + s, cull=None) for sg, s in ((1, '.L'), (-1, '.R'))]
    ag = m.part('axeGold', h=.010, hidden=True, bone='axe*', mirror=True, **gold); ag.box((.79, 1.085, .70), (.038, .047, .098), rnd=.010); [ag.torus((.79, 1.085, z), .034, .0085, rot=(90, 0, 0), ry=1.4) for z in (.36, .585, .815)]; ag.cone((.79, 1.085, .845), .031, .004, .075, rot=(90, 0, 0)); ag.sphere((.79, 1.085, -.41), .036); ag.cone((.79, 1.085, -.475), .004, .024, .045, rot=(90, 0, 0))
    spikes(m, 'axeClaws', [((.79 + sx * .036, 1.085 - .035, .70 + dz), (sx * .25, -1, dz * 3), .085, .013, (-sx * .5, 0, 0)) for sx in (1, -1) for dz in (-.06, 0, .06)], GOLD, 'axe*', mat='gold', mirror=True, n=6)
    return m

def skull(m, at, R, s, bone):
    """the head of a dead wyrm: local z along the snout, y up"""
    w = lambda *q: tuple(np.asarray(q) @ R.T * s + at); p = m.part('skull', h=.0095, mat='bone', col='#9c8a70', bone=bone, rigid=True, k=.025, paint=lambda v: v.col.__imul__((.62 + .5 * np.clip(v.ao, 0, 1))[:, None])); e = lambda c, r, **o: p.ellipsoid(w(*c), tuple(np.array(r) * s), R=R, **o); c = lambda a, b, r1, r2, **o: p.capsule(w(*a), w(*b), r1 * s, r2 * s, side=R[:, 0], **o)
    e((0, 0, -.03), (.082, .066, .10)); c((0, -.01, .03), (0, -.034, .205), .060, .036, fx=1.05, fz=.78); c((0, .036, .02), (0, .0, .20), .018, .013, k=.02)
    for g in (1, -1): c((g * .030, .042, .085), (g * .092, .056, -.035), .019, .024, k=.018); c((g * .060, -.032, .06), (g * .088, -.028, -.07), .020, .026, k=.02); e((g * .024, -.020, .222), (.020, .017, .02), k=.012)
    for g in (1, -1): e((g * .061, .012, .042), (.026, .024, .036), op='sub', k=.008); e((g * .022, -.010, .238), (.008, .010, .012), op='sub', k=.004); e((g * .07, .008, -.075), (.03, .03, .03), op='sub', k=.01)
    e((0, -.105, .06), (.045, .05, .22), op='sub', k=.01); m.mesh('skullEyes', *_ball([w(g * .052, .012, .040) for g in (1, -1)], .015 * s), '#ff6a1c', 'glow', bone, cull=None)
    T = [(g * (.050 - .026 * i / 5), -.052 - .004 * i, .045 + .034 * i, .030 + .012 * (i in (4, 5)) + .004 * (i % 2)) for i in range(6) for g in (1, -1)]; spikes(m, 'skullTeeth', [(w(x, y, z), R @ np.array([x * 1.2, -1, .12]), L * s, .0095 * s, R @ np.array([0, 0, -.25])) for x, y, z, L in T], '#d9c9a6', bone, mat='bone', k=6, n=5)
    for g in (1, -1): horn(m, 'skullHorn', [(*w(g * .052, .035, -.06), .030 * s), (*w(g * .10, .085, -.13), .027 * s), (*w(g * .15, .15, -.235), .018 * s), (*w(g * .155, .235, -.31), .002)], '#4a3b30', '#8a755c', bone, rings=8, n=34, k=10, keel=0)
    return p
def _ball(cs, r, k=14):
    V, T, o = [], [], 0
    for c in cs:
        q = [(np.sin(a) * np.cos(b), np.cos(a), np.sin(a) * np.sin(b)) for a in np.linspace(0, np.pi, 9) for b in np.arange(k) / k * 2 * np.pi]; V.append(np.array(q) * r + c); T += [t for i in range(8) for j in range(k) for t in ((o + i * k + j, o + i * k + (j + 1) % k, o + (i + 1) * k + j), (o + i * k + (j + 1) % k, o + (i + 1) * k + (j + 1) % k, o + (i + 1) * k + j))]; o += len(q)
    return np.vstack(V), np.array(T)
def maw(m, at, s):
    """the buckle: a dragon's face in gold, seen from the front"""
    p = m.part('buckle', h=.0075, mat='gold', col='#b57f38', bone='hips', rigid=True, k=.014); w = lambda x, y, z: tuple(at + np.array([x, y, z]) * s)
    p.ellipsoid(w(0, .012, -.004), (.066 * s, .056 * s, .030 * s)); p.capsule(w(0, .0, .018), w(0, -.045, .040), .030 * s, .022 * s)
    for g in (1, -1): p.capsule(w(g * .012, .022, .030), w(g * .068, .052, .006), .011 * s, .013 * s, k=.008); p.capsule(w(g * .045, -.012, .012), w(g * .060, -.052, .004), .014 * s, .007 * s); p.ellipsoid(w(g * .031, .012, .034), (.014 * s, .008 * s, .012 * s), op='sub', k=.003); p.ellipsoid(w(g * .011, -.045, .062), (.005 * s, .006 * s, .008 * s), op='sub', k=.002)
    spikes(m, 'buckleHorns', [(w(g * .050, .045, .0), (g * .9, .75, -.1), .105 * s, .015 * s, (g * -.1, .55, 0)) for g in (1, -1)] + [(w(g * .072, .01, -.004), (g, .15, -.2), .06 * s, .010 * s, (0, .3, 0)) for g in (1, -1)], '#b57f38', 'hips', mat='gold', n=7); m.mesh('buckleEyes', *_ball([w(g * .031, .011, .026) for g in (1, -1)], .009 * s), '#ff7a22', 'glow', 'hips', cull=None)
