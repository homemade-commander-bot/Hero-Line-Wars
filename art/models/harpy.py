"""Harpy Skyrender - half eagle, half grudge. Keeps a souvenir of her two best kills tied to her ankles."""
from sculpt import *
from extra import nz, unit
from human import lid
from goblin import ball, spike
from ogre import slim, mill, lathe, horn, put, facing, tint
from skeleton import sheet

VIO, DEEP, LILAC, CREAM, DARK, SKIN, SHANK, HORN = '#6d4a94', '#38204f', '#8e72b0', '#d6b685', '#25122f', '#a583b0', '#5a4644', '#e0a93c'
heading = lambda a, dy=0.: unit((np.sin(np.radians(a)), dy, np.cos(np.radians(a))))            # 0 = ahead, 90 = out along the left wing, 180 = back


class Plumage:
    """feathers, one by one: a quill with a vane on either side, roofed on top and hollow below. All of them end up in one mesh"""
    U = {5: (0, .24, .55, .84), 4: (0, .34, .76), 3: (0, .5)}
    def __init__(s, m, name): s.m, s.name, s.q, s.n = m, name, [], 0
    def add(s, base, d, up, L, w, cols, bone, bend=.0, lead=.5, n=5, cup=.2, t=.007, sweep=0., b2=None, w2=0., mirror=True):
        """w = half width, lead = share of the width that lies on the leading side, cols = colours from the root to the tip, bend = how far the tip drops, b2/w2 = second bone (a number, or a function of 0..1 along the quill)"""
        base, d, up = np.asarray(base, float), unit(d), np.asarray(up, float); up = unit(up - (up @ d) * d); sd = np.cross(d, up); us = s.U[n]; V, C, A = [], [], []; K = [lin(c) for c in cols]; col = lambda u: np.array([np.interp(u, np.linspace(0, 1, len(K)), [k[i] for k in K]) for i in range(3)])
        at = lambda u: base + d * L * u - up * bend * L * u * u + sd * sweep * L * u * u
        for u in us: p, r, c = at(u), w * np.interp(u, [0, .13, .55, .84, 1], [.34, .8, 1, .7, 0]), col(u); V += [p - sd * r * 2 * lead - up * cup * r, p + up * t, p + sd * r * 2 * (1 - lead) - up * cup * r, p - up * t]; C += [c * .8, c * 1.18, c * .8, c * .72]; A += [u] * 4
        V.append(at(1.) - up * cup * w * .2); C.append(col(1.)); A.append(1.); k = len(us); T = [(0, 1, 2), (0, 2, 3)]
        for i in range(k - 1):
            for a in range(4): b = (a + 1) % 4; o, e = i * 4, i * 4 + 4; T += [(o + a, e + a, e + b), (o + a, e + b, o + b)]
        T += [((k - 1) * 4 + a, k * 4, (k - 1) * 4 + (a + 1) % 4) for a in range(4)]; V, T, C, A = np.array(V), np.array(T), np.array(C), np.array(A); a, b, c = V[T[:, 0]], V[T[:, 1]], V[T[:, 2]]; T = T if ((a - V.mean(0)) * np.cross(b - a, c - a)).sum() > 0 else T[:, [0, 2, 1]]; W = np.array([w2(u) for u in A]) if callable(w2) else np.full(len(V), float(w2))
        for sg in ((1, -1) if mirror else (1,)): f = lambda b_: s.m.bi[b_.replace('*', '.L' if sg > 0 else '.R')]; s.q.append((V * [sg, 1, 1], (T if sg > 0 else T[:, [0, 2, 1]]) + s.n, C, np.full(len(V), f(bone)), np.full(len(V), f(b2 or bone)), W)); s.n += len(V)
    def done(s):
        V, T, C, a, b, w = (np.concatenate([q[i] for q in s.q]) for i in range(6)); return s.m.mesh(s.name, V, T, C, 'feather', (a, b, w), lambda v: (v.col.__imul__((.84 + .3 * nz(v, 13))[:, None]), tint(v, np.clip(.45 - v.ao, 0, .45) * 1.2, '#1a0d24'), v.ao.__setitem__(slice(None), np.maximum(v.ao, .4))), cull=None)


def make():
    B = {
        'root': (None, (0, 0, 0)), 'hips': ('root', (0, .95, 0)), 'spine': ('hips', (0, 1.08, 0)), 'chest': ('spine', (0, 1.24, 0)), 'neck': ('chest', (0, 1.46, .04)), 'head': ('neck', (0, 1.56, .09)), 'jaw': ('head', (0, 1.56, .15)),
        'crest1': ('head', (0, 1.74, .03)), 'crest2': ('crest1', (0, 1.84, -.2)), 'wing*': ('chest', (.13, 1.38, -.04)), 'wingB*': ('wing*', (.62, 1.4, -.02)), 'wingC*': ('wingB*', (1.12, 1.4, -.05)),
        'legU*': ('hips', (.12, .92, 0)), 'legL*': ('legU*', (.17, .58, .1)), 'foot*': ('legL*', (.19, .22, -.04)), 'toes*': ('foot*', (.19, .13, .03)), 'charm*': ('legL*', (.19, .27, -.03)),
        'tail1': ('hips', (0, .92, -.14)), 'sash1': ('hips', (0, 1.0, -.16)), 'sash2': ('sash1', (0, .93, -.55)), 'sash3': ('sash2', (0, .86, -.95)),
    }
    m = Model('harpy', B, 1.95, bounds=((-2.0, -.1, -1.6), (2.0, 2.3, .8)), info={'mouth': [0, 1.58, .3]}); M = dict(mirror=True); UP = (0, 1., 0)

    # ---------------------------------------------------------------- wings: an arm, eighteen flight feathers on each, and three rows of coverts lying over their roots like tiles
    W = Plumage(m, 'wings'); joint = lambda x: ('wing*', 'wingB*', np.clip((x - .52) / .18, 0, 1)) if x < .87 else ('wingB*', 'wingC*', np.clip((x - 1.03) / .16, 0, 1))
    for i in range(9): x = .19 + .108 * i; a, b, w = joint(x); W.add((x, 1.392 + .010 * (8 - i) / 8, -.03 + .03 * np.sin(x * 2.4)), heading(181 - 2.9 * i, -.05), (.16, 1, 0), np.interp(i, [0, 3, 8], [.46, .60, .74]), .088, (VIO, VIO, CREAM, '#b8915f', DARK), a, .07, .42, b2=b, w2=w)
    for i in range(8): W.add((1.135 + .029 * i, 1.396 - .004 * i, -.02 - .006 * i), heading(150 - 7.6 * i, -.04), (.14 - .02 * i, 1, .06 * i / 7), (.75, .78, .80, .80, .78, .74, .67, .56)[i], .066 - .002 * i, (VIO, LILAC, CREAM, DARK, DARK), 'wingC*', .05 + .012 * i, .36, sweep=-.10)
    for i in range(12): x = .17 + .098 * i; a, b, w = joint(x); W.add((x, 1.432 + .008 * (11 - i) / 11, .012), heading(181 - np.interp(i, [0, 7, 11], [0, 14, 48]), -.10), (.2, 1, 0), .30 - .004 * i, .068, (DEEP, VIO, '#a58cc4'), a, .08, .45, 4, b2=b, w2=w)
    for i in range(10): x = .20 + .108 * i; a, b, w = joint(x); W.add((x, 1.462 + .006 * (9 - i) / 9, .035), heading(180 - np.interp(i, [0, 6, 9], [0, 12, 40]), -.16), (.2, 1, 0), .185, .060, (DEEP, '#4b2d69', VIO), a, .1, .5, 3, b2=b, w2=w)
    for i in range(9): x = .20 + .118 * i; a, b, w = joint(x); W.add((x, 1.362, .010), heading(180 - np.interp(i, [0, 5, 8], [0, 12, 42]), .10), (.1, -1, 0), .31, .070, (LILAC, '#c0a3b4', CREAM), a, .06, .5, 4, b2=b, w2=w)
    spar = lambda x: np.array([x, np.interp(x, [.06, .2, .4, .62, .88, 1.12, 1.38], [1.34, 1.395, 1.42, 1.41, 1.425, 1.41, 1.40]), np.interp(x, [.06, .2, .4, .62, .88, 1.12, 1.38], [-.03, 0, .025, .01, .045, 0, -.08])]); thick_ = lambda x: np.interp(x, [.06, .2, .4, .62, .88, 1.12, 1.26, 1.38], [.115, .095, .078, .072, .060, .056, .044, .018])
    for row, (up_, rnd, n_, x0) in enumerate((((0, .86, .5), (0, .5, -.86), 11, .20), ((0, .12, 1), (0, .3, 0), 12, .13), ((0, -.62, .78), (0, -.78, -.62), 11, .18))):
        for i in range(n_): x = x0 + .102 * i; a, b, w = joint(x); u_ = unit(up_); W.add(spar(x) + u_ * thick_(x) * .98, np.array([1., 0, 0]) + np.array(rnd) * (.42 if row != 1 else .2) + u_ * .10, u_, .175, .050, ((DEEP, '#55347a', '#8a66b4') if (i + row) % 2 else (DEEP, '#4a2c69', '#7a56a2')), a, .02, .5, 3, cup=.34, b2=b, w2=w)
    def arm(v): v.col[:] *= (.78 + .4 * nz(v, 10))[:, None]; tint(v, np.clip(v.nrm[:, 2] * 1.4 - .3, 0, 1) * .5, VIO); tint(v, np.clip(-v.nrm[:, 1], 0, 1) * .6, LILAC)
    wa = m.part('arms', h=.018, mat='feather', col=DEEP, k=.03, paint=arm, disp=('strands', .004, 14), **M)
    wa.tube([(.06, 1.34, -.03, .115), (.2, 1.395, .0, .095), (.40, 1.42, .025, .078), (.62, 1.41, .01, .072)], bone='wing*', n=10); wa.tube([(.62, 1.41, .01, .072), (.88, 1.425, .045, .060), (1.12, 1.41, .0, .056)], bone='wingB*', n=8); wa.tube([(1.12, 1.41, .0, .056), (1.26, 1.408, -.04, .044), (1.38, 1.40, -.08, .018)], bone='wingC*', n=6)
    for s in (1, -1): m.mesh('thumbs', *horn([(s * 1.10, 1.42, .03), (s * 1.115, 1.435, .095), (s * 1.135, 1.42, .15), (s * 1.145, 1.375, .175)], [.022, .021, .014, .001], 6), '#c8c3cf', 'iron', 'wingB.L' if s > 0 else 'wingB.R', None, cull=None)

    # ---------------------------------------------------------------- body: lean, barrel-chested, feathered down to the knee
    def down(v): f = np.clip(v.nrm[:, 2] * 1.5 - .1, 0, 1) * np.clip((1.5 - v.y) * 6, 0, 1); v.col[:] *= (.8 + .36 * nz(v, 9))[:, None]; tint(v, f, CREAM); tint(v, f * (np.sin(v.y * 74 + 5 * np.abs(np.sin(v.x * 21))) > .55) * .4, '#9a6f45'); tint(v, np.clip(-v.nrm[:, 2] - .2, 0, 1) * .6, DEEP); tint(v, np.clip(.74 - v.y, 0, 1) * 3, DEEP); tint(v, np.clip(.55 - v.ao, 0, .5) * 1.2, '#1a0d24')
    b = m.part('body', h=.0165, mat='feather', col=VIO, k=.06, paint=down, disp=('strands', .009, 13))
    b.ellipsoid((0, .97, -.015), (.155, .135, .14), bone='hips'); b.capsule((0, 1.0, 0), (0, 1.16, .005), .115, .125, bone='spine'); b.ellipsoid((0, 1.28, .015), (.19, .18, .18), bone='chest'); b.ellipsoid((.078, 1.275, .125), (.092, .11, .082), rot=(0, 18, -8), bone='chest', k=.035, **M); b.capsule((0, 1.38, .02), (0, 1.58, .06), .10, .082, bone='neck')
    b.ellipsoid((.115, .87, .0), (.115, .14, .135), rot=(8, 0, 8), bone='legU*', **M); b.capsule((.13, .8, .03), (.166, .615, .095), .10, .055, bone='legU*', **M)
    R = Plumage(m, 'plumes')
    for a in (22, 82, 142, 202, 262, 322): d = heading(a); R.add((.166 + .040 * d[0], .655, .092 + .040 * d[2]), (d[0] * .22, -1, d[2] * .22), d, .125, .034, ('#4b2d69', DEEP, DARK), 'legU*', -.05, n=3)
    for rowy, r0, L, w, cs, off, by in ((1.505, .098, .145, .039, ('#b48f5c', '#e2cfa6', '#efe0bd'), 0, 'neck'), (1.455, .128, .170, .045, ('#8a6a45', CREAM, '#e2cfa6'), 14, 'chest')):                 # the ruff
        for a in np.arange(-150, 171, 29) + off: d = heading(a); q = np.clip(1 - abs(a) / 150, .0, 1); R.add((r0 * d[0], rowy - .012 * (1 - q), .035 + r0 * d[2]), (d[0] * .8, -.75, d[2] * .8), (d[0] * .7, .8, d[2] * .7), L * (.8 + .35 * q), w, cs if abs(a) < 110 else (DEEP, VIO, LILAC), by, .14, n=4, mirror=False)

    # ---------------------------------------------------------------- face: a mask of bare skin, a brow like a drawn bow, and the beak she does the talking with
    EY, ER = np.array([.0565, 1.6885, .1625]), .0315
    def face(v):
        x = np.abs(v.x); g = lambda cx, cy, rx, ry: np.exp(-(((x - cx) / rx) ** 2 + ((v.y - cy) / ry) ** 2)) * (v.z > .09); v.col[:] *= (.86 + .26 * nz(v, 24))[:, None]
        tint(v, 1.1 * g(.058, 1.690, .042, .030), '#1c0c22'); tint(v, .55 * g(.075, 1.632, .04, .022), '#c9748c'); tint(v, .8 * np.clip((.055 - x) / .02, 0, 1) * np.clip((v.z - .165) / .03, 0, 1) * (v.y < 1.72), '#c98a3a'); q = np.clip((v.y - 1.690 - .30 * x) * 110, 0, 1) * (v.z > .0) * np.clip((x + (.20 - v.z) * 2 - .012) * 60, 0, 1); tint(v, q, '#3f2459'); tint(v, q * np.clip(v.nrm[:, 1] - .35, 0, 1) * 1.1, VIO); v.mat[q > .5] = MAT_ID['feather']; tint(v, np.clip(.6 - v.ao, 0, .6) * 1.1, '#2a1230'); tint(v, np.clip(v.cur * 1.5, 0, .4), '#d9bfe0')
    H = m.part('head', h=.0085, mat='skin', col=SKIN, k=.025, bone='head', paint=face)
    H.ellipsoid((0, 1.684, .068), (.110, .116, .124)); H.ellipsoid((0, 1.648, .165), (.056, .052, .066), k=.035); H.ellipsoid((.070, 1.632, .146), (.037, .024, .046), rot=(0, 32, -16), k=.016, **M); H.ellipsoid((0, 1.588, .118), (.056, .040, .070), bone='jaw')
    H.tube([(.004, 1.708, .196, .022), (.038, 1.716, .204, .027), (.080, 1.744, .172, .029), (.112, 1.768, .108, .018), (.128, 1.785, .05, .006)], k=.012, n=12, flat=1.12, side=(.3, 1, 0), **M); H.ellipsoid((.0585, 1.6865, .198), (.036, .0235, .038), rot=(0, 24, 17), op='sub', k=.009, **M); H.tube([(.100, 1.664, .150, .003), (.066, 1.652, .188, .006), (.036, 1.656, .204, .003)], op='sub', k=.008, n=7, **M)
    for s in (1, -1):
        c = EY * [s, 1, 1]; gz = (13 * s, -5); ball(m, c, ER, gz, '#ffb01f', '#40223c', 'head', pupil=.36, size=.80, glow=2.2, rim='#5a1c08'); slim(lid(m, 'lids', c, ER, gz, 'head', '#4a2a5c', cut=9, tilt=-25 * s, thick=.18), 90); slim(lid(m, 'lids', c, ER, gz, 'head', '#7a5488', cut=-24, tilt=-10 * s, low=True, thick=.13), 60)
    def beak(v): v.col[:] *= (.84 + .26 * nz(v, 30))[:, None]; tint(v, (v.z - .245) * 17 * (v.y < 1.70), '#2a1620'); tint(v, np.clip((1.672 - v.y) * 20, 0, .6) * (v.z < .28), '#b5762a'); tint(v, np.clip(.6 - v.ao, 0, .6) * 1.4, '#3a1414'); tint(v, np.clip(v.cur * 1.5 - .1, 0, .5), '#ffe0a0')
    bk = m.part('beak', h=.0072, mat='bone', col=HORN, bone='head', k=.010, paint=beak)
    bk.tube([(0, 1.700, .165, .027), (0, 1.697, .212, .0305), (0, 1.680, .256, .0275), (0, 1.644, .289, .0195), (0, 1.592, .296, .003)], n=16, flat=.84, side=(1, 0, 0)); bk.tube([(0, 1.726, .180, .007), (0, 1.727, .220, .010), (0, 1.706, .267, .010), (0, 1.662, .303, .006)], n=12, k=.012); bk.tube([(.034, 1.676, .155, .010), (.030, 1.666, .208, .0135), (.0175, 1.647, .252, .0115), (.004, 1.622, .280, .006)], n=10, k=.018, **M)
    bk.ellipsoid((0, 1.632, .203), (.0165, .020, .050), op='sub', k=.006); bk.ellipsoid((.0255, 1.690, .222), (.0115, .005, .012), rot=(0, 30, 24), op='sub', k=.003, **M); bk.tube([(0, 1.602, .130, .034), (0, 1.597, .185, .0265), (0, 1.594, .230, .0165), (0, 1.604, .254, .004)], n=12, flat=1.2, side=(1, 0, 0), bone='jaw', k=0); bk.ellipsoid((0, 1.619, .190), (.022, .011, .052), op='sub', k=.004, bone='jaw')
    tg = m.part('tongue', h=.010, mat='flesh', col='#8c2438', bone='jaw', k=.01); tg.tube([(0, 1.606, .13, .018), (0, 1.612, .185, .0155), (0, 1.621, .228, .006)], n=8, flat=1.2, side=(1, 0, 0))
    for s in (1, -1):
        for z, y, L in ((.185, 1.652, .016), (.213, 1.647, .020), (.240, 1.639, .018)): x = np.interp(z, [.18, .245], [.0335, .0235]); spike(m, 'teeth', [(s * x, y + .004, z, .007), (s * x * .97, y - L * .5, z + .001, .005), (s * x * .92, y - L, z - .004, .0008)], 'head', '#efe2c4')
    sc = m.part('scalp', h=.0125, mat='feather', col=DEEP, bone='head', k=.02, disp=('strands', .005, 24), paint=lambda v: (v.col.__imul__((.8 + .36 * nz(v, 15))[:, None]), tint(v, np.clip(v.nrm[:, 1] * .8 - .2, 0, .5), VIO), tint(v, np.clip(.5 - v.ao, 0, .5), '#150a1e')))
    with sc.group(): sc.ellipsoid((0, 1.692, .038), (.126, .125, .130)); sc.ellipsoid((0, 1.655, .200), (.108, .108, .125), op='sub', k=.012)
    C_ = Plumage(m, 'crest'); FIRE = (DEEP, '#5b2752', '#a83a62', '#c8795f', CREAM); lag = lambda u: np.clip((u - .3) / .4, 0, 1)
    for x, y, z, tx, ty, tz, L, w in ((0, 1.795, .125, 0, .80, -.62, .50, .050), (.036, 1.792, .10, .16, .74, -.66, .49, .046), (.066, 1.775, .07, .34, .62, -.72, .46, .044), (.092, 1.748, .035, .50, .42, -.78, .42, .040), (0, 1.812, .02, 0, .55, -.84, .50, .050), (.05, 1.795, -.01, .22, .42, -.88, .46, .046)): C_.add((x, y - .02, z), (tx, ty, tz), (tx * .4, .62, .78), L, w, FIRE, 'crest1', .30, b2='crest2', w2=lag, mirror=x > 0)
    for x, y, z, tx, ty, tz, L, w in ((.094, 1.772, .125, .62, .52, -.60, .20, .026), (.108, 1.762, .095, .74, .34, -.62, .185, .028), (.112, 1.735, .075, .82, .10, -.60, .165, .030), (.106, 1.688, .085, .80, -.16, -.62, .150, .032), (.098, 1.645, .095, .72, -.42, -.58, .140, .032), (.078, 1.602, .095, .55, -.70, -.45, .125, .030)): C_.add((x, y, z), (tx, ty, tz), (.7, .1, .75), L, w, (DEEP, '#5a3a80', LILAC) if y > 1.70 else (VIO, LILAC, '#cdb4c8'), 'head', .10, n=4)
    for q in (W, R, C_): q.done()

    # ---------------------------------------------------------------- tail fan: seven feathers and the coverts over their roots
    tl = Plumage(m, 'tail')
    for a in (0, 14, 28, 41): tl.add((.016 * a / 14, .945 - .006 * a / 14, -.10), heading(180 - a, -.12), (.12 * (a > 0), 1, 0), .72 - a * .004, .082, (VIO, VIO, CREAM, DARK, DARK), 'tail1', .03, .5 if a == 0 else .42, mirror=a > 0)
    for a in (0, 20, 38): tl.add((.02 * a / 14, .975, -.09), heading(180 - a, -.10), (.1, 1, 0), .34, .072, (DEEP, VIO, LILAC), 'tail1', .06, n=4, mirror=a > 0)
    tl.done()

    # ---------------------------------------------------------------- shanks in scales, toes with knuckles, and hooks at the end of them
    def scaly(v): v.col[:] *= (.76 + .4 * nz(v, 26))[:, None]; tint(v, np.clip(v.cur * 1.6, 0, .55), '#a88a72'); tint(v, np.clip(.62 - v.ao, 0, .6) * 1.3, '#1d1214'); tint(v, np.clip(v.nrm[:, 2] * .8, 0, .5) * (np.sin(v.y * 150) > .2) * (v.y > .2), '#8a6c5c')
    s_ = m.part('shanks', h=.0095, mat='scale', col=SHANK, k=.014, paint=scaly, **M); s_.capsule((.166, .63, .092), (.19, .25, -.03), .047, .034, bone='legL*'); s_.ellipsoid((.1905, .235, -.045), (.043, .046, .044), bone='legL*'); s_.capsule((.19, .24, -.035), (.19, .145, .02), .038, .044, bone='foot*'); s_.ellipsoid((.19, .125, .04), (.058, .040, .056), bone='toes*')
    for dx, dz in ((-.078, .155), (0, .20), (.078, .155)):
        p_ = lambda k, y, r: (.19 + dx * k, y, .055 + dz * k, r); s_.tube([p_(.10, .125, .034), p_(.34, .150, .025), p_(.50, .158, .034), p_(.68, .146, .024), p_(.84, .138, .031), p_(1.05, .118, .021)], bone='toes*', n=20, k=.008)
        for sg in (1, -1): f = lambda k, y, q: (sg * (.19 + dx * k), y, .055 + dz + q); m.mesh('hooks', *horn([f(.98, .122, -.012), f(1.08, .150, .048), f(1.14, .128, .110), f(1.16, .064, .150), f(1.15, -.030, .150)], [.021, .027, .024, .016, .001], 6, .8, (1, 0, 0)), '#c8c3cf', 'iron', 'toes.L' if sg > 0 else 'toes.R', None, cull=None)
    s_.tube([(.19, .14, .0, .034), (.19, .155, -.05, .024), (.19, .158, -.085, .033), (.19, .145, -.135, .021)], bone='foot*', n=12, k=.008)
    for sg in (1, -1): m.mesh('hooks', *horn([(sg * .19, .148, -.118), (sg * .19, .168, -.175), (sg * .19, .135, -.235), (sg * .19, .068, -.268), (sg * .19, .0, -.262)], [.021, .026, .023, .014, .001], 6, .8, (1, 0, 0)), '#c8c3cf', 'iron', 'foot.L' if sg > 0 else 'foot.R', None, cull=None)

    # ---------------------------------------------------------------- souvenirs: what is left of a marksman, and the boss of somebody's shield
    old = lambda v: (v.col.__imul__((.8 + .3 * nz(v, 32))[:, None]), tint(v, np.clip(.62 - v.ao, 0, .6) * 1.6, '#1c1214'), tint(v, np.exp(-(((np.abs(v.x - .3) - .027) / .017) ** 2 + ((v.y - .232) / .017) ** 2)) * (v.z > .02) * 1.2, '#1c1214'))
    c = m.part('charms', h=.0085, mat='bone', col='#dccba0', k=.012, bone='charm.L', paint=old); c.ellipsoid((.3, .243, -.012), (.056, .055, .062)); c.box((.3, .182, .018), (.032, .024, .030), rnd=.01); c.ellipsoid((.327, .234, .046), (.017, .016, .02), op='sub', k=.004); c.ellipsoid((.273, .234, .046), (.017, .016, .02), op='sub', k=.004); c.ellipsoid((.3, .205, .052), (.007, .011, .012), op='sub', k=.002); [c.box((.3 + x, .165, .05), (.0035, .016, .01), rnd=.002, op='sub', k=0) for x in (-.016, 0, .016)]
    ring = lathe([(.040, -.016), (.052, -.016), (.058, 0, 1), (.052, .016), (.040, .016)], 12)
    for sg in (1, -1): put(m, 'charmIron', ring, (sg * .185, .292, -.012), rotm((-14, 0, 4 * sg)), 'legL.L' if sg > 0 else 'legL.R', '#d8a943', 'gold')
    for sg, y in ((1, .305), (-1, .30)): a = np.linspace(0, 2 * np.pi, 9); m.mesh('charmIron', *horn(np.column_stack([sg * (.262 + .036 * np.cos(a)), y + .030 * np.sin(a), -.012 + 0 * a]), np.full(9, .0085), 4), '#d8a943', 'gold', 'charm.L' if sg > 0 else 'charm.R', None, cull=None)
    put(m, 'charmIron', lathe([(0, -.012), (.082, -.012), (.086, .0), (.082, .014), (.066, .016), (.062, .008), (.040, .010), (.030, .028, 1), (0, .036)], 14), (-.305, .205, -.012), facing((-.9, .1, .35)), 'charm.R', '#d8a943', 'gold', None, .2)

    # ---------------------------------------------------------------- sash in the owner's colour: round the waist, over the shoulder, and most of it left in the wind
    def rag(v): v.col[:] *= (.76 + .36 * nz(v, 9))[:, None]; tint(v, np.clip(-v.cur * 1.6, 0, .6) + np.clip(.6 - v.ao, 0, .5), '#4a4a4a'); tint(v, np.clip(v.cur * 1.3, 0, .5), '#ececec')
    q = m.part('sash', h=.0135, mat='team', col='#a8a8a8', k=.018, paint=rag, bone='hips')
    for y, r, tw in ((1.045, .158, 5), (1.008, .172, -4), (.972, .178, 8)): q.torus((0, y, -.004), r, .030, ry=1.15, ez=.94, rot=(tw * .6, 0, tw), k=.008)
    q.tube([(.165, 1.03, .06, .030), (.085, 1.15, .183, .030), (-.03, 1.29, .214, .030), (-.135, 1.40, .128, .029), (-.150, 1.455, -.02, .028), (-.06, 1.37, -.160, .029), (.07, 1.18, -.165, .029), (.15, 1.04, -.10, .029)], bone='chest', flat=2.6, side=[(.55, .7, .1), (.6, .7, .1), (.6, .65, -.1), (.5, .5, .5), (0, .2, 1), (.4, .6, -.4), (.6, .6, 0), (.5, .7, 0)], n=30, disp=('ridge', .005, 30), k=.004)
    q.ellipsoid((0, 1.0, -.195), (.072, .060, .052), bone='sash1', disp=('ridge', .006, 34)); q.tube([(.03, 1.0, -.20, .03), (.11, 1.045, -.24, .036), (.13, .985, -.27, .028), (.04, .985, -.215, .02)], bone='sash1', n=12, k=.006); q.tube([(-.03, 1.0, -.20, .028), (-.10, 1.03, -.23, .032), (-.12, .975, -.25, .026), (-.04, .98, -.21, .02)], bone='sash1', n=12, k=.006)
    cols = np.linspace(-1, 1, 7)
    for sx, y0, hem, ph in ((1, 1.0, (.93, 1.02, .90, .97, .84, .93, .80), 0.), (-1, .965, (.78, .90, .82, .97, .88, 1.0, .92), 1.3)):
        G = np.zeros((15, 7, 3)); L = 1.16
        for i in range(15):
            for j, k in enumerate(cols): u = i / 14 * hem[j]; G[i, j] = (sx * (.03 + .125 * u) + k * (.045 + .072 * np.sin(min(u * 2.6, 1.57))), y0 - .10 * u + .030 * np.sin(u * 8 + ph) * u ** .5 + .016 * np.cos(k * 4.2 + ph + u * 3), -.20 - L * u)
        V, T = sheet(G, .018); z = -V[:, 2]; lv = np.interp(z, [.16, .46, .62, .86, 1.04, 1.4], [0, 0, 1, 1, 2, 2]); b0 = np.minimum(np.floor(lv), 1).astype(int); ix = np.array([m.bi['sash1'], m.bi['sash2'], m.bi['sash3']]); uu, kk = np.tile(np.repeat(np.arange(15) / 14, 7), 2), np.tile(np.tile(cols, 15), 2)
        slim(m.mesh('sash', V, T, '#a8a8a8', 'team', (ix[b0], ix[b0 + 1], lv - b0), lambda v: (rag(v), tint(v, (np.abs(np.abs(v.k) - .667) < .05) * .85, '#ffffff'), v.col.__imul__((1 - .25 * v.u)[:, None])), cull=None, extra=dict(u=uu, k=kk)), 260)

    mill(m, arms=520, body=900, head=900, beak=520, tongue=50, scalp=260, shanks=1150, charms=210, sash=760)
    for p in m.meshes: p.paint = lambda v, f=p.paint: (f and f(v), v.cur.__setitem__(slice(None), 0))
    return m
