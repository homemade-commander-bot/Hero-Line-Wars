"""Grave Priest - buried with full honours, came back to finish the sermon. The coffin on his back is for somebody small."""
from sculpt import *

LAV, SHADE, DEEP, BONE, LACE, GOLD, WOOD, GREEN = '#b3abca', '#5b4f7c', '#2f2544', '#cdbf97', '#e2d6b0', '#c99c46', '#3a2620', '#58f59a'


def tint(v, w, c):
    w = np.clip(w, 0, 1)[:, None]; v.col[:] = v.col * (1 - w) + lin(c) * w


def make():
    B = {
        'root': (None, (0, 0, 0)), 'hips': ('root', (0, .8, 0)), 'spine': ('hips', (0, .96, -.01)), 'chest': ('spine', (0, 1.14, 0)), 'neck': ('chest', (0, 1.33, .06)), 'head': ('neck', (0, 1.4, .12)), 'jaw': ('head', (0, 1.42, .18)),
        'mitre': ('head', (0, 1.6, .13)), 'lap*': ('head', (.09, 1.56, -.03)),
        'clav*': ('chest', (.06, 1.28, .02)), 'armU*': ('clav*', (.22, 1.27, .01)), 'armL*': ('armU*', (.38, 1.03, .02)), 'hand*': ('armL*', (.53, .8, .12)), 'staff': ('hand.R', (-.57, .74, .17)), 'lamp': ('staff', (-.57, 1.98, .61)), 'flame': ('lamp', (-.57, 1.62, .61)),
        'legU*': ('hips', (.11, .78, 0)), 'legL*': ('legU*', (.15, .43, .05)), 'foot*': ('legL*', (.16, .1, -.02)), 'robeB': ('hips', (0, .7, -.12)), 'robeB2': ('robeB', (0, .36, -.22)),
        'coffin': ('chest', (0, 1.12, -.2)), 'stole*': ('chest', (.13, 1.2, .2)), 'stoleB*': ('stole*', (.15, .9, .29)), 'stoleC*': ('stoleB*', (.17, .66, .34)),
    }
    m = Model('priest', B, 1.95, bounds=((-1.0, -.1, -.8), (1.0, 2.35, 1.0)), info={'tip': {'staff': [-.57, 1.7, .6]}, 'cast': [-.57, 1.68, .6, 'lamp']})

    # under-robe: heavy lobes that follow the knees, so the shuffle shows through the cloth
    r = m.part('robe', h=.1, mat='cloth', col=DEEP, k=.13, disp=('strands', .024, 8), paint=lambda v: tint(v, (.22 - v.y) * 4.5, '#17111f'))
    r.capsule((0, 1.0, 0), (0, .84, 0), .2, .24, bone='spine'); r.capsule((.09, .78, .03), (.14, .44, .06), .21, .24, bone='legU*', mirror=True); r.capsule((.14, .42, .06), (.19, .05, .08), .24, .28, bone='legL*', mirror=True)
    r.capsule((0, .76, -.06), (0, .4, -.14), .22, .26, bone='robeB'); r.capsule((0, .36, -.16), (0, .04, -.25), .26, .3, bone='robeB2'); r.plane((0, -1, 0), (0, .015, 0), op='clip', k=0)

    # surplice with a hem of bone lace
    def lace(v):
        th = np.arctan2(v.x, v.z); hem = v.y - (.51 + .04 * np.sin(th * 6 + 1)); tint(v, np.clip(-v.nrm[:, 1] * .8, 0, 1) + np.clip(-v.nrm[:, 2], 0, 1) * .3 + np.clip(.95 - v.y, 0, 1) * .5, SHADE); tint(v, (hem < .09) * 1.0, LACE); tint(v, ((hem > .09) & (hem < .15)) * .85, DEEP)
    s = m.part('surplice', h=.08, mat='cloth', col=LAV, k=.05, paint=lace)
    s.capsule((0, 1.24, .0), (0, .94, .0), .19, .26, fz=.92, bone='chest', k=.08); s.ellipsoid((.16, 1.24, .0), (.15, .12, .14), bone='clav*', mirror=True, k=.07)
    for c, w, bn in ((38, 42, 'legU.L'), (-38, 42, 'legU.R'), (118, 42, 'hips'), (-118, 42, 'hips'), (180, 34, 'robeB')): s.skirt((0, .98, 0), .24, .41, .47, thick=.05, folds=8, amp=.04, hem=.055, ez=.95, arc=(c, w), bone=bn, k=.03)

    # arms: bell sleeves cut off square at the wrist, then far too much finger
    ax = np.array([.15, -.23, .1]); ax /= np.linalg.norm(ax); W = np.array([.505, .85, .1])
    def cuff(v): q = np.column_stack([np.abs(v.x), v.y, v.z]) - W; d = q @ ax; tint(v, np.clip(-v.nrm[:, 1], 0, 1) * .5, SHADE); tint(v, (d > -.075) * (np.abs(v.x) > .3) * 1.0, LACE); tint(v, ((d > -.03) & (np.linalg.norm(q, axis=1) < .115)) * 1.0, '#120d1a')
    sl = m.part('sleeves', h=.067, mat='cloth', col=LAV, k=.05, mirror=True, paint=cuff)
    sl.capsule((.2, 1.26, .01), (.38, 1.04, .02), .1, .085, bone='armU*')
    with sl.group(k=.04): sl.capsule((.37, 1.06, .01), W + ax * .1, .085, .19, bone='armL*', fx=1, k=0); sl.plane(ax, W, op='clip', k=0)
    a = m.part('hands', h=.042, mat='bone', col=BONE, k=.012, paint=lambda v: tint(v, (.62 - v.y) * 4, '#8f8058'))
    a.capsule((.48, .9, .08), (.55, .77, .14), .042, .042, bone='hand.L'); a.ellipsoid((.57, .74, .165), (.066, .056, .054), bone='hand.L')
    for dx, dz in ((-.065, .06), (.015, .115), (.1, .08)): a.tube([(.57 + dx * .6, .73, .165 + dz * .3, .038), (.585 + dx * 1.4, .61, .21 + dz * .9, .035), (.57 + dx * 1.8, .48, .2 + dz * 1.1, .033), (.545 + dx * 1.8, .37, .13 + dz, .018)], bone='hand.L', n=8)
    a.tube([(.53, .76, .17, .036), (.455, .69, .25, .035), (.43, .59, .275, .02)], bone='hand.L', n=6)
    a.capsule((-.48, .9, .08), (-.535, .8, .13), .042, .042, bone='hand.R')
    for i in range(3): y = .83 - i * .08; a.tube([(-.5, y + .01, .13, .036), (-.61, y, .09, .036), (-.675, y - .008, .17, .035), (-.61, y - .015, .255, .033), (-.53, y - .01, .245, .026)], bone='hand.R', n=8)

    # face: a skull in a dark coif, long in the chin
    def bony(v): x = np.abs(v.x); sock = np.exp(-(((x - .058) / .042) ** 2 + ((v.y - 1.492) / .04) ** 2) ** 2) * (v.z > .18); tint(v, sock * 1.4, '#0b0810'); tint(v, np.exp(-((v.x / .022) ** 2 + ((v.y - 1.428) / .026) ** 2)) * (v.z > .24) * 1.2, '#0e0a12'); tint(v, (1.41 - v.y) * 6, '#7d6f50')
    f = m.part('skull', h=.03, mat='bone', col='#ded3ae', k=.028, bone='head', paint=bony); f.ellipsoid((0, 1.5, .15), (.15, .135, .135)); f.ellipsoid((.083, 1.435, .225), (.042, .03, .036), mirror=True); f.capsule((.02, 1.54, .28), (.115, 1.565, .225), .028, .03, mirror=True, k=.02); f.ellipsoid((.058, 1.49, .29), (.04, .034, .045), mirror=True, op='sub', k=.015); f.ellipsoid((0, 1.375, .235), (.082, .045, .062))
    j = m.part('jaw', h=.031, mat='bone', col='#cbbd92', k=.03, bone='jaw', paint=lambda v: tint(v, (np.abs(np.sin(v.x * 75)) < .45) * (v.y > 1.31) * (v.z > .22), '#33282a')); j.ellipsoid((0, 1.31, .22), (.083, .045, .068)); j.capsule((0, 1.29, .26), (0, 1.2, .31), .042, .02)
    e = m.part('eyes', h=.018, mat='glow', col=GREEN, bone='head', noAO=True); e.ellipsoid((.058, 1.487, .268), (.025, .02, .02), mirror=True, rot=(0, 0, 14))
    co = m.part('coif', h=.069, mat='cloth', col='#241b34', bone='head', k=.03)
    with co.group(): co.ellipsoid((0, 1.48, .08), (.2, .21, .195), shell=.05); co.ellipsoid((0, 1.46, .32), (.155, .2, .22), op='sub')
    co.capsule((0, 1.32, .05), (0, 1.24, .02), .13, .16, bone='neck')

    # crooked mitre: a split hat, bent like it was slept on
    leaf = [(-.185, 0), (.185, 0), (.24, .17), (.235, .33), (.19, .45), (.255, .6), (.08, .545), (-.1, .41), (-.21, .22)]
    def orphrey(v): d = v.y - 1.6; cx = .1 * np.clip(d - .15, 0, 1) + .012; fr = np.abs(v.nrm[:, 2]); tint(v, np.clip(.25 - d, 0, 1) * 1.6, SHADE); tint(v, (np.abs(v.x - cx) < .045) & (fr > .5), '#e2b458'); w = ((fr < .6) | (np.abs(v.z - .14) < .1)) & (d > .04); v.mat[w] = MAT_ID['team']; tint(v, w * 1.0, '#e8e8e8')
    mt = m.part('mitre', h=.054, mat='cloth', col='#c0b7de', paint=orphrey, k=0, bone='mitre')
    with mt.group(): mt.extrude(leaf, .165, at=(0, 1.58, .14), curve=26); mt.extrude([(-.012, 0), (.012, 0), (.1, .5), (-.1, .5)], .5, at=(0, 1.81, .14), rot=(0, 90, 0), op='sub')
    mg = m.part('mitreBand', h=.053, mat='gold', col=GOLD, bone='mitre', rigid=True); mg.box((0, 1.6, .14), (.215, .05, .195), rnd=.045)
    gm = m.part('gem', h=.029, mat='glow', col=GREEN, bone='mitre', noAO=True); gm.ellipsoid((0, 1.61, .335), (.042, .046, .024))

    # stole: broad enough to carry the owner's colour from any height
    def hem(v): tint(v, (np.abs(v.y - .63) < .035) & (v.z > .2), '#3a3a3a'); v.col[:] *= (.75 + .25 * np.clip((v.y - .5) * 2, 0, 1))[:, None]
    t = m.part('stole', h=.067, mat='team', col='#f2f2f2', k=.02, paint=hem)
    with t.group(k=.02): t.ellipsoid((0, 1.24, 0), (.35, .175, .25), shell=.05, bone='chest'); t.plane((0, -1, 0), (0, 1.25, 0), op='clip')
    t.box((.14, 1.17, .215), (.085, .17, .05), rot=(-20, 0, 0), bone='stole*', mirror=True); t.box((.15, .9, .305), (.09, .15, .05), rot=(-17, 0, 0), bone='stoleB*', mirror=True); t.extrude([(-.09, .14), (.09, .14), (.125, -.14), (.06, -.1), (0, -.17), (-.06, -.1), (-.125, -.14)], .05, at=(.165, .63, .375), rot=(-13, 0, 0), bone='stoleC*', mirror=True)
    t.box((.12, 1.42, -.12), (.07, .19, .05), rot=(12, 0, 8), bone='lap*', mirror=True)

    # the reliquary: a coffin for something the size of a cat, and it is not empty
    cf = [(-.1, .36), (.1, .36), (.195, .14), (.115, -.33), (-.115, -.33), (-.195, .14)]; Q = dict(rot=(-6, 0, 0), bone='coffin')
    c = m.part('coffin', h=.076, mat='wood', col=WOOD, rigid=True, **{'bone': 'coffin'}); c.extrude(cf, .11, at=(0, 1.22, -.33), **Q); cg = m.part('coffinTrim', h=.059, mat='gold', col=GOLD, rigid=True)
    with cg.group(): cg.extrude([(x * 1.17, y * 1.1) for x, y in cf], .045, at=(0, 1.22, -.375), **Q); cg.extrude([(x * .82, y * .89) for x, y in cf], .2, at=(0, 1.22, -.375), op='sub', **Q)
    cw = m.part('keyhole', h=.029, mat='glow', col=GREEN, bone='coffin', rigid=True); cw.ellipsoid((0, 1.3, -.445), (.05, .05, .03)); cw.cone((0, 1.2, -.44), .046, .018, .075, ez=.6)
    cd = m.part('candles', h=.037, mat='bone', col='#cbbd93', bone='coffin', rigid=True); [cd.capsule((x, 1.55, z), (x, 1.55 + L, z), .036, .031) for x, z, L in ((-.06, -.31, .11), (.05, -.35, .06))]; cl = m.part('candleFire', h=.03, mat='glow', col=GREEN, bone='coffin', noAO=True); [cl.ellipsoid((x, 1.625 + L, z), (.025, .046, .025)) for x, z, L in ((-.06, -.31, .11), (.05, -.35, .06))]

    # lantern-staff: an open brazier, so the flame shows from above
    st = m.part('staff', h=.06, mat='wood', col='#4a3a30', bone='staff', rigid=True); st.tube([(-.57, .04, .17, .04), (-.565, .5, .175, .039), (-.575, 1.0, .165, .04), (-.565, 1.5, .175, .042), (-.57, 1.86, .17, .048), (-.57, 2.1, .24, .047), (-.57, 2.18, .43, .043), (-.57, 2.1, .58, .04), (-.57, 2.0, .61, .036)], n=30)
    li = m.part('lampIron', h=.05, mat='iron', col='#57525f', bone='lamp', rigid=True); li.revolve([(0, -.2), (.07, -.19), (.14, -.1), (.155, -.05), (.115, -.04), (.07, -.1), (0, -.12)], at=(-.57, 1.7, .61))
    for i in range(4): an = np.radians(45 + 90 * i); sx, sz = np.sin(an), np.cos(an); li.tube([(-.57 + .14 * sx, 1.65, .61 + .14 * sz, .026), (-.57 + .15 * sx, 1.78, .61 + .15 * sz, .025), (-.57 + .02 * sx, 1.95, .61 + .02 * sz, .026)], n=8)
    fl = m.part('flame', h=.044, mat='glow', col=GREEN, bone='flame', rigid=True, noAO=True, k=.03); fl.ellipsoid((-.57, 1.68, .61), (.09, .085, .09)); fl.tube([(-.57, 1.7, .61, .07), (-.55, 1.81, .6, .048), (-.58, 1.92, .61, .012)], n=8)
    return m
