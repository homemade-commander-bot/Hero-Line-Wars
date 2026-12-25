"""Ogre Mauler - a wall of meat. The gut-plate is a cauldron lid, handle and all; the club has eaten better shields than yours."""
from sculpt import *

SKIN, PALE, DARK, RAW = '#83773a', '#c0a764', '#3b4024', '#8f4c34'
IRON, RUST, WOOD, LEA, HIDE, TUSK = '#5c5b67', '#8a4a26', '#5a3d25', '#4c2f1e', '#3b2b22', '#e6d3a4'


def tint(v, w, c):
    w = np.clip(w, 0, 1)[:, None]; v.col[:] = v.col * (1 - w) + lin(c) * w


def blob(v, c, r): return np.exp(-(((np.abs(v.x) - c[0]) / r[0]) ** 2 + ((v.y - c[1]) / r[1]) ** 2 + ((v.z - c[2]) / r[2]) ** 2))


def make():
    B = {
        'root': (None, (0, 0, 0)), 'hips': ('root', (0, .98, 0)), 'spine': ('hips', (0, 1.16, -.04)), 'belly': ('spine', (0, 1.34, .1)), 'chest': ('spine', (0, 1.58, -.06)),
        'neck': ('chest', (0, 2.0, .12)), 'head': ('neck', (0, 2.1, .26)), 'jaw': ('head', (0, 2.2, .3)), 'tuft': ('head', (0, 2.5, .24)),
        'clav*': ('chest', (.24, 1.96, -.02)), 'armU*': ('clav*', (.66, 1.98, -.02)), 'armL*': ('armU*', (.97, 1.5, .02)), 'hand*': ('armL*', (1.18, 1.03, .13)), 'club': ('hand.R', (-1.25, .92, .2)),
        'legU*': ('hips', (.28, .94, 0)), 'legL*': ('legU*', (.37, .54, .08)), 'foot*': ('legL*', (.39, .17, -.03)),
        'flagF': ('chest', (.42, 1.84, .34)), 'flagF2': ('flagF', (.52, 1.74, .46)), 'flagB': ('chest', (.42, 1.9, -.36)), 'flagB2': ('flagB', (.42, 1.5, -.5)),
        'loinF': ('hips', (0, .98, .3)), 'loinB': ('hips', (0, 1.0, -.34)),
    }
    m = Model('ogre', B, 2.7, bounds=((-1.75, -.1, -1.0), (1.6, 2.95, 2.25)), info={'tip': {'club': [-1.25, .98, 1.9]}, 'mouth': [0, 2.22, .62]})

    def skin(v):
        tint(v, (v.nrm[:, 2] * .9 - .1) * np.clip((v.y - .8) * 3, 0, 1) * np.clip(1.25 - np.abs(v.x) / .55, 0, 1), PALE)          # pale front
        tint(v, np.clip(-v.nrm[:, 1] * .55 - v.nrm[:, 2] * .35, 0, 1) * .75, DARK); tint(v, np.clip(.62 - v.y, 0, 1) * 1.1, DARK)   # dark back, belly shadow and legs
        for c, r, a in (((1.0, 1.5, -.12), (.14, .14, .14), .5), ((.36, .56, .27), (.14, .13, .14), .5)): tint(v, blob(v, c, r) * a, RAW)

    b = m.part('body', h=.115, mat='skin', col=SKIN, k=.1, paint=skin)
    b.ellipsoid((0, 1.25, .17), (.64, .58, .57), bone='belly', k=.12); b.ellipsoid((0, .98, -.06), (.44, .25, .34), bone='hips')
    b.ellipsoid((0, 1.74, -.06), (.61, .4, .39), bone='chest'); b.ellipsoid((0, 2.02, -.1), (.42, .27, .31), bone='chest'); b.ellipsoid((.26, 1.72, .26), (.26, .2, .18), bone='chest', mirror=True, k=.05)
    b.ellipsoid((.7, 1.97, -.02), (.29, .29, .28), bone='armU*', mirror=True); b.capsule((.74, 1.92, -.01), (.97, 1.5, .02), .21, .16, bone='armU*', mirror=True)
    b.capsule((.97, 1.5, .02), (1.18, 1.05, .125), .17, .13, bone='armL*', mirror=True, k=.08); b.ellipsoid((1.045, 1.38, .04), (.19, .22, .19), bone='armL*', mirror=True, rot=(0, 0, 24))
    b.capsule((.3, .84, .02), (.37, .55, .08), .25, .19, bone='legU*', mirror=True); b.capsule((-.37, .54, .08), (-.39, .2, -.02), .19, .155, bone='legL.R', k=.08)

    # hands like shovels, closed round whatever is nearest
    h = m.part('hands', h=.077, mat='skin', col='#776a34', k=.035, mirror=True, bone='hand*', paint=lambda v: tint(v, np.clip((np.abs(v.x) - 1.31) * 11, 0, 1) * .4, RAW))
    h.ellipsoid((1.2, 1.0, .19), (.125, .12, .17))
    for i in range(3): z = .3 - i * .108; h.tube([(1.25, 1.06, z, .07), (1.385, .98, z, .068), (1.375, .845, z, .064), (1.25, .795, z, .058), (1.16, .84, z, .05)], k=.01, n=9)
    h.tube([(1.13, 1.0, .1, .068), (1.095, .88, .16, .062), (1.15, .8, .27, .055)], n=7, k=.03)

    # right foot bare, left foot in the only boot that ever fitted
    def toes(v): tint(v, .9 - v.y * 4.5, DARK); tint(v, np.clip((v.z - .37) * 14, 0, 1) * (v.nrm[:, 1] > .1), '#1f1912')
    f = m.part('foot', h=.075, mat='skin', col='#6d6230', k=.045, bone='foot.R', paint=toes); f.ellipsoid((-.4, .13, .06), (.18, .135, .26)); f.ellipsoid((-.385, .12, -.14), (.13, .12, .1))
    for x, z, r in ((-.27, .32, .092), (-.41, .355, .08), (-.52, .31, .074)): f.ellipsoid((x, .085, z), (r, r * .95, r * 1.3), k=.015)
    bo = m.part('boot', h=.09, mat='leather', col=LEA, bone='foot.L', k=.04, paint=lambda v: tint(v, (v.y - .4) * 9, '#7a5836')); bo.ellipsoid((.4, .15, .08), (.21, .16, .3)); bo.capsule((.385, .22, -.03), (.375, .42, .03), .2, .235, bone='legL.L'); bo.torus((.373, .48, .05), .2, .075, bone='legL.L', k=.01, rot=(12, 0, 0))
    bi = m.part('bootIron', h=.064, mat='iron', col=IRON, bone='foot.L', rigid=True)
    with bi.group(): bi.ellipsoid((.4, .15, .1), (.24, .195, .33)); bi.plane((0, 0, -1), (0, 0, .22), op='clip')

    # tiny head, enormous underbite
    def face(v):
        tint(v, blob(v, (0, 2.3, .6), (.1, .06, .08)) * .45 + blob(v, (.28, 2.36, .22), (.08, .1, .08)) * .6, RAW); tint(v, blob(v, (.08, 2.355, .5), (.07, .045, .08)) * .95, '#2c2614'); tint(v, blob(v, (.035, 2.285, .6), (.022, .02, .04)), '#1c130c')
        tint(v, blob(v, (0, 2.1, .5), (.22, .07, .16)) * .6, PALE); tint(v, np.clip(-v.nrm[:, 2], 0, 1) * .6, DARK)
    H = m.part('head', h=.0515, mat='skin', col='#8f8040', k=.045, bone='head', paint=face)
    H.ellipsoid((0, 2.35, .3), (.19, .165, .19)); H.ellipsoid((0, 2.26, .39), (.18, .1, .14)); H.capsule((.02, 2.405, .505), (.17, 2.455, .39), .05, .052, mirror=True, k=.025); H.ellipsoid((0, 2.305, .54), (.078, .055, .062), k=.02)
    H.tube([(.17, 2.34, .26, .06), (.27, 2.38, .2, .055), (.37, 2.45, .11, .03)], mirror=True, n=7, flat=1.35, side=(0, 1, .3), k=.02); H.capsule((0, 2.1, .12), (0, 2.18, .3), .2, .18, bone='neck', k=.06)
    J = m.part('jaw', h=.054, mat='skin', col='#a08f4c', k=.045, bone='jaw', paint=face); J.ellipsoid((0, 2.135, .45), (.245, .1, .19)); J.ellipsoid((0, 2.18, .59), (.17, .055, .06), k=.03); J.ellipsoid((.19, 2.18, .36), (.075, .1, .1), mirror=True)
    t = m.part('teeth', h=.041, mat='bone', col=TUSK, bone='jaw', noAO=True, paint=lambda v: (tint(v, (v.x > .09) & (v.y > 2.285), IRON), tint(v, (2.22 - v.y) * 14, '#8a6a3c')))
    t.tube([(-.135, 2.17, .6, .05), (-.16, 2.3, .66, .044), (-.15, 2.43, .63, .016)], n=8); t.tube([(.135, 2.17, .6, .05), (.15, 2.25, .645, .046), (.155, 2.32, .65, .046)], n=5); t.cone((.045, 2.23, .625), .034, .014, .045); t.cone((-.04, 2.22, .628), .03, .012, .035)
    e = m.part('eyes', h=.017, mat='eye', col='#f0d873', bone='head', noAO=True); e.ellipsoid((.082, 2.352, .5), (.034, .021, .022), mirror=True, rot=(0, 18, 10))
    pu = m.part('pupils', h=.013, mat='void', col='#1a0d06', bone='head', noAO=True); pu.ellipsoid((.074, 2.352, .521), (.012, .017, .008), mirror=True)
    hr = m.part('tuft', h=.05, mat='hair', col='#2a1c14', bone='tuft', k=.02, disp=('strands', .012, 14)); hr.tube([(0, 2.49, .26, .065), (0, 2.6, .23, .055), (0, 2.71, .14, .085), (.02, 2.7, -.01, .06), (.03, 2.6, -.12, .02)], n=12)
    tb = m.part('tuftBone', h=.036, mat='bone', col=TUSK, bone='tuft', rigid=True); tb.capsule((-.11, 2.6, .225), (.11, 2.6, .225), .028); [tb.sphere((s * .125, 2.6 + d, .225), .037) for s in (1, -1) for d in (.02, -.02)]

    # gut-plate: a cauldron lid bolted straight through him, handle and all
    def rust(v):
        n = np.sin(v.x * 13 + 1.3) * np.sin(v.y * 11 + v.z * 7) + .5 * np.sin(v.x * 29 + v.y * 23); r = np.hypot(v.x, v.y - 1.25); tint(v, np.clip(n * 1.3 - .45, 0, 1) * .7 * (r > .2), RUST); tint(v, np.exp(-((r - .35) / .03) ** 2) * .6, '#26252e'); tint(v, (1.0 - v.y) * 3, '#3a2a24')
    g = m.part('gutplate', h=.071, mat='iron', col='#787785', bone='belly', rigid=True, paint=rust)
    g.revolve([(0, .25), (.16, .232), (.3, .16), (.35, .115), (.375, .15), (.45, .15), (.5, .09), (.5, -.08), (0, -.08)], at=(0, 1.25, .57), rot=(86, 0, 0))
    for i in range(6): a = np.radians(30 + i * 60); g.sphere((.435 * np.sin(a), 1.25 + .435 * np.cos(a), .69 - .02 * np.cos(a)), .078)
    g.tube([(-.16, 1.28, .78, .046), (-.15, 1.32, .92, .046), (0, 1.34, .97, .05), (.15, 1.32, .92, .046), (.16, 1.28, .78, .046)], n=12)
    lo = m.part('hide', h=.112, mat='fur', col=HIDE, paint=lambda v: tint(v, (.76 - v.y) * 3.5, '#7a5b3c')); H_ = dict(rt=.46, rb=.58, H=.42, thick=.05, folds=7, amp=.05, hem=.09, ez=.88)
    for c, w, bn in ((0, 48, 'loinF'), (90, 46, 'legU.L'), (180, 48, 'loinB'), (-90, 46, 'legU.R')): lo.skirt((0, 1.0, 0), arc=(c, w), bone=bn, k=.02, **H_)

    # somebody's battle flag, worn as a shoulder cloth
    def flag(v): tint(v, np.where((v.y < 1.82) & (np.abs(np.abs(v.x - .49) - .15) < .055) | (np.abs(np.hypot(v.x - .7, v.z + .02) - .2) < .06) & (v.y > 2.1), .9, 0), '#ffffff'); v.col[:] *= (.62 + .38 * np.clip((v.y - 1.15) * 1.4, 0, 1))[:, None]
    c = m.part('flag', h=.092, mat='team', col='#a8a8a8', k=.05, paint=flag, disp=('lump', .02, 4.5))
    with c.group(k=.04): c.ellipsoid((.7, 1.97, -.02), (.37, .36, .355), bone='clav.L', shell=.05); c.plane((.3, -1, 0), (.7, 1.88, 0), op='clip')
    with c.group(k=.04): c.ellipsoid((0, 1.98, -.09), (.54, .35, .42), bone='clav.L', shell=.05); c.plane((-1, -.2, 0), (.2, 2.0, 0), op='clip'); c.plane((0, -1, 0), (0, 1.94, 0), op='clip')
    fl = [(-.25, .08), (.25, .08), (.26, -.34), (.18, -.56), (.1, -.38), (.0, -.7), (-.08, -.42), (-.19, -.6), (-.27, -.34)]
    c.box((.47, 1.97, .22), (.24, .24, .06), rot=(-46, 10, 0), bone='flagF'); c.extrude([(x, y * .85) for x, y in fl], .035, at=(.52, 1.76, .47), rot=(-8, 24, 6), bone='flagF2'); c.box((.43, 1.96, -.34), (.25, .2, .06), rot=(34, 0, 0), bone='flagB'); c.extrude([(x * 1.05, y * 1.15) for x, y in fl], .035, at=(.43, 1.84, -.47), rot=(10, 0, 0), bone='flagB2')

    # the club: half a tree, with other people's shields still stuck in it
    def bark(v): tint(v, (v.z - 1.66) * 8, '#b08a55'); tint(v, (.34 - v.z) * 2.5, '#33211a'); w = (np.abs(v.z - 1.5) < .07) | (np.abs(v.z - .72) < .06); v.mat[w] = MAT_ID['iron']; tint(v, w * 1.0, IRON)
    k = m.part('club', h=.094, mat='wood', col=WOOD, bone='club', rigid=True, k=.05, paint=bark, disp=('strands', .014, 6))
    k.tube([(-1.25, .9, -.36, .115), (-1.25, .92, -.12, .088), (-1.25, .92, .3, .092), (-1.24, .94, .8, .15), (-1.25, .97, 1.35, .215), (-1.25, .98, 1.74, .2)], n=22)
    for x, y, z in ((-1.1, 1.05, 1.86), (-1.37, 1.06, 1.84), (-1.3, .86, 1.9)): k.cone((x, y, z), .085, .01, .16, rot=(90, 0, 0), k=.03)
    k.tube([(-1.38, .98, .98, .08), (-1.54, 1.07, 1.1, .062), (-1.62, 1.16, 1.13, .035)], n=6)
    R1 = (-10, 0, 14); N1 = rotm(R1) @ np.array([0, 1.0, 0]); C1 = np.array([-1.3, .74, 1.1])

    def heraldry(v):  # quartered field, iron rim, chewed corner
        d = v.pos - C1; r = np.linalg.norm(d - (d @ N1)[:, None] * N1, axis=1); q = (v.x - C1[0]) * (v.z - C1[2]) > 0; v.col[:] = np.where(q[:, None], lin('#6f9a45'), lin('#d3c18f')); rim = (r > .315) | (r < .12); v.mat[rim] = MAT_ID['iron']; tint(v, rim * 1.0, '#8a8995')
    s1 = m.part('shieldRound', h=.069, mat='wood', bone='club', rigid=True, paint=heraldry)
    with s1.group():
        s1.cyl(C1, .38, .046, rot=R1)
        for x, z in ((-1.55, 1.4), (-1.66, 1.28), (-1.42, 1.48)): s1.sphere((x, .74, z), .12, op='sub')
    s1.ellipsoid(C1 - N1 * .04, (.12, .08, .12), rot=R1)
    s3 = m.part('shieldKite', h=.074, mat='steel', col='#8d8f9c', bone='club', rigid=True, paint=lambda v: tint(v, np.abs(v.y - .95) < .07, '#4a2f63')); s3.extrude([(-.21, .27), (0, .33), (.21, .27), (.21, .02), (.1, -.22), (0, -.4), (-.09, -.26), (.0, -.1), (-.13, -.02), (-.22, .06)], .036, at=(-1.52, .94, 1.42), rot=(10, -72, 0))
    return m
