"""Banner Wraith - a general who never got the order to stop. Moustache, medals and arrows (all in the back) carried over from life."""
from sculpt import *

GHOST, FADE, STEEL, GOLD, HIDE, WOOD, BONE = '#1f7078', '#050d18', '#8f98a6', '#dcae4a', '#d9c79c', '#3d2a20', '#d8cba6'


def tint(v, w, c):
    w = np.clip(w, 0, 1)[:, None]; v.col[:] = v.col * (1 - w) + lin(c) * w


def make():
    P = -.66  # the standard's x in the bind pose
    B = {
        'root': (None, (0, 0, 0)), 'hips': ('root', (0, 1.02, 0)), 'spine': ('hips', (0, 1.14, 0)), 'chest': ('spine', (0, 1.32, 0)), 'armour': ('chest', (0, 1.32, 0)), 'neck': ('chest', (0, 1.62, .0)), 'head': ('neck', (0, 1.7, .03)),
        'clav*': ('chest', (.1, 1.56, 0)), 'armU*': ('clav*', (.32, 1.54, -.01)), 'armL*': ('armU*', (.49, 1.27, .02)), 'hand*': ('armL*', (.62, 1.02, .13)), 'stick': ('hand.L', (.64, .96, .2)),
        'pole': ('hand.R', (P, .95, .2)), 'drum': ('hips', (.36, 1.02, .16)),
        'tail1': ('hips', (0, .92, -.02)), 'tail2': ('tail1', (0, .64, -.1)), 'tail3': ('tail2', (0, .4, -.24)), 'tail4': ('tail3', (0, .24, -.42)), 'wisp*': ('hips', (.17, .84, .02)), 'wispB*': ('wisp*', (.22, .52, -.03)), 'wispF': ('hips', (0, .8, .14)),
    }
    for c, x in (('A', -.44), ('B', 0), ('C', .44)): B[f'flag{c}1'] = ('pole', (P + x, 3.3, .27)); B[f'flag{c}2'] = (f'flag{c}1', (P + x, 2.82, .27)); B[f'flag{c}3'] = (f'flag{c}2', (P + x, 2.3, .27))
    m = Model('banner', B, 2.1, bounds=((-1.6, -.1, -1.0), (1.1, 3.9, .9)), info={'tip': {'pole': [P, 3.6, .2]}, 'cast': [P, 3.3, .2, 'pole']})

    # the ghost: bright at the shoulders, gone by the ground
    def fade(v): k = np.clip((1.02 - v.y) / .72, 0, 1); f_ = np.sin(np.arctan2(v.x, v.z + .1) * 7 + v.y * 5); tint(v, f_ * .45, '#164f63'); tint(v, k ** .75, '#12465e'); tint(v, np.clip(k * 1.5 - .5, 0, 1), FADE)
    g = m.part('ghost', h=.08, mat='ghost', col=GHOST, k=.09, paint=fade, disp=('strands', .022, 7))
    g.tube([(0, 1.16, 0, .2), (0, .88, -.02, .25), (0, .62, -.1, .21), (0, .42, -.23, .15), (0, .27, -.4, .095), (.03, .2, -.62, .03)], bone='tail1', n=20, k=.1)
    for i, (y, z, r_) in enumerate(((.62, -.1, .21), (.4, -.25, .145), (.25, -.45, .09))): g.sphere((0, y, z), r_, bone=f'tail{i + 2}', k=.14)
    g.tube([(.15, .95, .02, .15), (.21, .7, .0, .125), (.23, .48, -.05, .085)], bone='wisp*', mirror=True, n=8); g.tube([(.23, .48, -.05, .085), (.21, .32, -.12, .06), (.16, .2, -.2, .022)], bone='wispB*', mirror=True, n=8); g.tube([(0, .9, .1, .16), (-.03, .62, .15, .11), (.02, .4, .13, .06), (.05, .28, .07, .02)], bone='wispF', n=9)
    c = m.part('cloak', h=.074, mat='ghost', col='#2a8587', k=.06, paint=lambda v: (tint(v, np.clip(.55 - v.nrm[:, 1], 0, 1) * 1.0, '#0b2f42'), tint(v, (1.35 - v.y) * 2.2 * (np.abs(v.x) > .4), '#6fe0cc')), disp=('strands', .012, 9))
    c.ellipsoid((0, 1.58, -.04), (.36, .17, .25), bone='chest'); c.capsule((.32, 1.54, -.01), (.49, 1.27, .02), .105, .085, bone='armU*', mirror=True); c.capsule((.49, 1.27, .02), (.6, 1.06, .11), .085, .12, bone='armL*', mirror=True)
    with c.group(k=.05): c.ellipsoid((0, 1.86, .02), (.215, .25, .235), bone='head'); c.tube([(0, 2.02, -.04, .13), (0, 2.12, -.16, .08), (0, 2.06, -.31, .03)], bone='head', n=8); c.ellipsoid((0, 1.83, .26), (.14, .185, .17), op='sub', k=.03)
    f = m.part('void', h=.06, mat='void', col='#04090d', bone='head'); f.ellipsoid((0, 1.84, .07), (.15, .17, .1))
    e = m.part('eyes', h=.018, mat='glow', col='#b8fff2', bone='head', noAO=True); e.ellipsoid((.062, 1.885, .175), (.032, .02, .016), mirror=True, rot=(0, 0, 20))
    mo = m.part('moustache', h=.036, mat='fur', col='#c9ddd6', bone='head', noAO=True, k=.01, disp=('strands', .006, 30)); mo.tube([(.0, 1.835, .215, .036), (.07, 1.81, .235, .055), (.145, 1.72, .225, .047), (.185, 1.6, .215, .032), (.18, 1.52, .22, .016)], mirror=True, n=10)
    h = m.part('hands', h=.037, mat='ghost', col='#5fd6c6', k=.015); h.ellipsoid((.635, .99, .155), (.055, .06, .06), bone='hand.L'); [h.tube([(.66, 1.02 - i * .045, .15, .034), (.705, .99 - i * .045, .2, .032), (.65, .96 - i * .045, .24, .026)], bone='hand.L', n=6) for i in range(3)]
    h.ellipsoid((-.62, .99, .15), (.055, .07, .055), bone='hand.R'); [h.tube([(-.6, 1.03 - i * .062, .12, .034), (-.71, 1.02 - i * .062, .12, .034), (-.745, 1.01 - i * .062, .2, .033), (-.68, 1.0 - i * .062, .27, .028)], bone='hand.R', n=7) for i in range(3)]

    # parade cuirass with a general's paunch, much too good for the last charge
    def plate(v): tint(v, np.clip(1.34 - v.y, 0, 1) * 2.4 + np.clip(-v.nrm[:, 1], 0, 1) * .6, '#3d4657'); tint(v, (np.abs(v.x) < .035) & (v.z > 0), '#c9a04a')
    q = m.part('cuirass', h=.062, mat='bone', col=STEEL, bone='armour', rigid=True, paint=plate)
    with q.group(): q.ellipsoid((0, 1.4, -.01), (.3, .27, .225), k=.05); q.ellipsoid((0, 1.27, .1), (.215, .17, .185), k=.07); q.plane((0, 1, .15), (0, 1.61, .05), op='clip'); q.plane((0, -1, 0), (0, 1.13, 0), op='clip')
    q.cone((0, 1.09, .01), .33, .245, .07, ez=.86, rnd=.012)
    t = m.part('gold', h=.053, mat='gold', col=GOLD, rigid=True); t.torus((0, 1.155, .015), .255, .03, ez=.9, bone='armour')
    for s in (1, -1): b = 'armour'; t.ellipsoid((.34 * s, 1.67, -.01), (.155, .055, .15), rot=(0, 0, -16 * s), bone=b); t.ring((.36 * s, 1.625, -.01), .15, 5, lambda p_, a, b=b: t.capsule(p_, (p_[0] * 1.03, p_[1] - .085, p_[2] * 1.1), .04, .034, bone=b), start=90 * s - 100, arc=250)
    st = [(np.sin(a) * r_, np.cos(a) * r_) for a, r_ in zip(np.radians(np.arange(0, 360, 36)), [.1, .05] * 5)]; t.extrude(st, .02, at=(.12, 1.43, .24), rot=(-12, 26, 0), bone='armour')
    s = m.part('strap', h=.066, mat='leather', col='#4a2f22', bone='armour', rigid=True); s.tube([(-.26, 1.6, .06, .034), (-.12, 1.5, .23, .034), (.1, 1.27, .3, .034), (.3, 1.12, .2, .034)], flat=1.7, side=(.6, .7, 0), n=12); s.tube([(-.26, 1.6, -.06, .034), (-.08, 1.48, -.24, .034), (.14, 1.26, -.24, .034), (.3, 1.12, -.08, .034)], flat=1.7, side=(.6, .7, 0), n=12)
    a = m.part('arrows', h=.045, mat='wood', col='#7a6248', bone='armour', rigid=True, paint=lambda v: tint(v, (v.z < -.42) * 1.0, '#e8e2d2'))
    for x, y, dx, dy in ((-.12, 1.46, -.05, .16), (.05, 1.38, .03, .2), (.15, 1.5, .1, .12)): e_ = np.array([x + dx, y + dy, -.5]); a.capsule((x, y, -.18), e_, .026); a.capsule(e_, e_ + np.array([dx, dy, -.3]) * .42, .052, .04)

    # hip drum and a drumstick that used to be somebody
    R = (24, 0, -20)
    d = m.part('drum', h=.066, mat='wood', col='#6e2f2a', bone='drum', rigid=True, paint=lambda v: tint(v, np.sin(np.arctan2(v.x - .4, v.z - .2) * 6) > .2, '#8f6a34'))
    d.cyl((.4, .97, .2), .215, .13, rot=R)
    dr = m.part('drumRims', h=.059, mat='gold', col=GOLD, bone='drum', rigid=True); up = rotm(R) @ np.array([0, 1.0, 0]); C = np.array([.4, .97, .2]); [dr.torus(C + up * k_, .215, .03, rot=R) for k_ in (.125, -.12)]
    ds = m.part('drumSkin', h=.06, mat='leather', col=HIDE, bone='drum', rigid=True); ds.cyl(C + up * .135, .195, .03, rot=R)
    k = m.part('stick', h=.034, mat='bone', col=BONE, bone='stick', rigid=True); k.capsule((.655, .95, .12), (.655, .95, .43), .024); k.ellipsoid((.655, .95, .46), (.052, .052, .05))

    # the standard: a ship's worth of cloth on a spear
    po = m.part('pole', h=.078, mat='wood', col=WOOD, bone='pole', rigid=True); po.tube([(P, .12, .2, .043), (P, 1.2, .2, .044), (P, 3.4, .2, .042)], n=6); po.tube([(P - .74, 3.31, .23, .04), (P, 3.36, .22, .05), (P + .74, 3.31, .23, .04)], n=8)
    fi = m.part('finial', h=.057, mat='gold', col=GOLD, bone='pole', rigid=True); fi.extrude([(-.045, 0), (.045, 0), (.1, .1), (0, .34), (-.1, .1)], .034, at=(P, 3.44, .2), bevel=.3); fi.torus((P, 3.47, .2), .13, .032, rot=(90, 0, 0)); [fi.sphere((P + s_ * .77, 3.31, .23), .058) for s_ in (1, -1)]; fi.cone((P, .1, .2), .02, .055, .09)

    def heraldry(v):  # a crown with one point snapped off, big enough to read from the clouds
        x, y = v.x - P, v.y; u = np.mod(x + .39, .26) / .26; tooth = (1 - np.abs(u - .5) * 2) * np.where(x > .13, .16, .46); crown = (np.abs(x) < .4) & (y > 2.36) & (y < 2.56 + tooth)
        v.col[:] = lin('#7c7c7c') * (.5 + .5 * np.clip((y - 1.6) / 1.6, 0, 1))[:, None]; tint(v, crown * 1.0, '#ffffff'); tint(v, ((np.abs(x) > .56) & (np.abs(x) < .64)) * .85, '#ffffff'); tint(v, (y > 3.2) * .7, '#2a2a2a')
    fl = m.part('flag', h=.084, mat='team', col='#8e8e8e', k=.13, paint=heraldry)
    out = [(-.7, 1.72), (.7, 1.72), (.72, .95), (.66, .55), (.72, .28), (.56, .4), (.47, .02), (.36, .33), (.22, .16), (.13, -.12), (.02, .24), (-.1, .06), (-.19, -.2), (-.31, .2), (-.42, .05), (-.52, .36), (-.66, .14), (-.63, .6), (-.71, .95)]
    with fl.group(k=0):
        for c_, x in (('A', -.46), ('B', 0), ('C', .46)):
            for i, (y, hy) in enumerate(((3.08, .24), (2.58, .26), (1.9, .42))): fl.box((P + x, y, .27), (.23, hy, .05), bone=f'flag{c_}{i + 1}', rnd=.02)
        fl.extrude(out, .4, at=(P, 1.6, .27), op='clip', k=0)
        fl.ellipsoid((P + .3, 2.12, .27), (.07, .12, .4), op='sub', k=0)
    return m
