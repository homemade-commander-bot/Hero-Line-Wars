"""Harpy Skyrender - half eagle, half grudge. Keeps a souvenir of her two best kills tied to her ankles."""
from sculpt import *

VIO, DEEP, LILAC, CREAM, DARK, SKIN, SHANK, HORN = '#6d4a94', '#38204f', '#8e72b0', '#d6b685', '#25122f', '#b193b8', '#4a3a3a', '#d3b25c'


def tint(v, w, c):
    w = np.clip(w, 0, 1)[:, None]; v.col[:] = v.col * (1 - w) + lin(c) * w


def quill(L, w): return [(-w * .55, -.03), (w * .55, -.03), (w * .95, L * .3), (w, L * .62), (w * .5, L * .9), (0, L), (-w * .62, L * .88), (-w, L * .55), (-w * .9, L * .25)]


def make():
    B = {
        'root': (None, (0, 0, 0)), 'hips': ('root', (0, .95, 0)), 'spine': ('hips', (0, 1.08, 0)), 'chest': ('spine', (0, 1.24, 0)), 'neck': ('chest', (0, 1.46, .04)), 'head': ('neck', (0, 1.56, .09)), 'jaw': ('head', (0, 1.56, .15)),
        'crest1': ('head', (0, 1.74, .03)), 'crest2': ('crest1', (0, 1.84, -.2)), 'wing*': ('chest', (.13, 1.38, -.04)), 'wingB*': ('wing*', (.62, 1.4, -.02)), 'wingC*': ('wingB*', (1.12, 1.4, -.05)),
        'legU*': ('hips', (.12, .92, 0)), 'legL*': ('legU*', (.17, .58, .1)), 'foot*': ('legL*', (.19, .22, -.04)), 'toes*': ('foot*', (.19, .13, .03)), 'charm*': ('legL*', (.19, .27, -.03)),
        'tail1': ('hips', (0, .92, -.14)), 'sash1': ('hips', (0, 1.0, -.16)), 'sash2': ('sash1', (0, .93, -.55)), 'sash3': ('sash2', (0, .86, -.95)),
    }
    m = Model('harpy', B, 1.95, bounds=((-2.0, -.1, -1.6), (2.0, 2.3, .8)), info={'mouth': [0, 1.58, .3]})

    # wings: one leaf per flight feather, violet at the shoulder, cream where they cut the air, dark where they have been dipped
    def flight(v):
        x = np.abs(v.x); d = np.clip((-v.z - .16) * 1.7 + np.clip(x - 1.0, 0, 1) * .85, 0, 1.4); tint(v, np.clip(d * 1.7 - .25, 0, 1), CREAM); tint(v, np.clip((d - .78) * 3.2, 0, 1), DARK); tint(v, (np.sin(-v.z * 34 + x * 8) > .72) * np.clip(d * 2 - .5, 0, .45), VIO); tint(v, (v.nrm[:, 1] < -.2) * .35, LILAC)
    w = m.part('wings', h=.07, mat='feather', col=VIO, mirror=True, paint=flight, k=0)
    w.tube([(.1, 1.36, -.04, .085), (.36, 1.41, .02, .085), (.62, 1.41, .0, .075)], bone='wing*', n=8); w.tube([(.62, 1.41, .0, .075), (.88, 1.42, .04, .068), (1.12, 1.41, -.01, .06)], bone='wingB*', n=8); w.tube([(1.12, 1.41, -.01, .06), (1.36, 1.41, -.07, .05)], bone='wingC*', n=5)
    for bn, x, z, a, L, hw in (('wing*', .22, -.02, 180, .5, .12), ('wing*', .4, .0, 176, .56, .12), ('wing*', .57, .0, 172, .6, .115), ('wingB*', .74, .02, 168, .64, .11), ('wingB*', .91, .03, 163, .68, .105), ('wingB*', 1.06, .01, 156, .72, .1),
                               ('wingC*', 1.16, -.02, 146, .76, .095), ('wingC*', 1.22, -.04, 133, .78, .09), ('wingC*', 1.27, -.05, 120, .76, .085), ('wingC*', 1.31, -.06, 107, .7, .08), ('wingC*', 1.32, -.06, 95, .56, .07)):
        w.extrude(quill(L, hw), .04, at=(x, 1.4 - .012 * (x > 1.1), z), rot=(90, a, 0), bone=bn, bevel=.5)  # local +Y -> heading `a` in the ground plane (0 = ahead, 90 = out along the wing)
    cv = m.part('coverts', h=.078, mat='feather', col=DEEP, mirror=True, k=.02, paint=lambda v: (tint(v, np.clip((-v.z - .08) * 5, 0, 1), LILAC), tint(v, np.clip((-v.z - .2) * 9, 0, 1), VIO)))
    for bn, x, a, L in (('wing*', .26, 180, .3), ('wing*', .45, 178, .32), ('wingB*', .66, 174, .33), ('wingB*', .86, 168, .32), ('wingC*', 1.08, 156, .3), ('wingC*', 1.22, 130, .28)): cv.extrude(quill(L, .125), .04, at=(x, 1.455, .02), rot=(86, a, 0), bone=bn, bevel=.45)

    # body: lean, barrel-chested, feathered down to the knee
    def down(v): f = np.clip(v.nrm[:, 2] * 1.5 - .1, 0, 1) * np.clip((1.5 - v.y) * 6, 0, 1); tint(v, f, CREAM); tint(v, np.clip(-v.nrm[:, 2] - .2, 0, 1) * .6, DEEP); tint(v, np.clip(.74 - v.y, 0, 1) * 3, DEEP)
    b = m.part('body', h=.058, mat='feather', col=VIO, k=.07, paint=down, disp=('strands', .014, 10))
    b.ellipsoid((0, .97, -.01), (.16, .14, .14), bone='hips'); b.capsule((0, 1.0, 0), (0, 1.16, .01), .13, .15, bone='spine'); b.ellipsoid((0, 1.28, .02), (.2, .18, .185), bone='chest'); b.ellipsoid((.085, 1.27, .14), (.095, .1, .08), bone='chest', mirror=True, k=.04); b.capsule((0, 1.38, .02), (0, 1.54, .07), .1, .08, bone='neck')
    b.capsule((.115, .9, .0), (.165, .62, .09), .13, .075, bone='legU*', mirror=True)
    rf = m.part('ruff', h=.058, mat='feather', col='#e2cfa6', bone='neck', k=.02, paint=lambda v: tint(v, np.clip((1.45 - v.y) * 9, 0, 1), '#b48f5c')); rf.ring((0, 1.475, .035), .115, 9, lambda q, a: rf.capsule(q, (q[0] * 2.0, q[1] - .1, .035 + (q[2] - .035) * 2.0), .066, .03))

    # face: somebody's proud sister, then a beak
    def face(v): x = np.abs(v.x); tint(v, np.exp(-(((x - .062) / .05) ** 2 + ((v.y - 1.675) / .036) ** 2)) * (v.z > .1) * 1.2, DARK); tint(v, np.clip((v.y - 1.73) * 14, 0, 1) + np.clip((.06 - v.z) * 14, 0, 1), DEEP); tint(v, np.exp(-((v.x / .05) ** 2 + ((v.y - 1.575) / .02) ** 2)) * (v.z > .15), '#3a0f1c')
    H = m.part('head', h=.035, mat='skin', col=SKIN, k=.03, bone='head', paint=face); H.ellipsoid((0, 1.67, .085), (.128, .135, .14)); H.ellipsoid((.07, 1.625, .16), (.045, .035, .04), mirror=True); H.ellipsoid((.062, 1.68, .205), (.038, .028, .035), mirror=True, op='sub', k=.015)
    j = m.part('jaw', h=.034, mat='skin', col=SKIN, k=.03, bone='jaw'); j.ellipsoid((0, 1.545, .15), (.07, .035, .07)); j.capsule((0, 1.54, .19), (0, 1.515, .225), .035, .024)
    bk = m.part('beak', h=.03, mat='horn', col='#e0a93c', bone='head', k=.015, paint=lambda v: tint(v, (v.z - .27) * 14, '#2a1a1c')); bk.tube([(0, 1.715, .18, .03), (0, 1.67, .245, .044), (0, 1.625, .31, .036), (0, 1.555, .33, .017)], n=10)
    tt = m.part('fangs', h=.024, mat='bone', col='#efe2c4', bone='head', noAO=True); tt.cone((.045, 1.575, .215), .004, .017, .034, mirror=True)
    e = m.part('eyes', h=.015, mat='glow', col='#ffb01f', bone='head', noAO=True); e.ellipsoid((.062, 1.678, .19), (.026, .017, .016), mirror=True, rot=(0, 16, 16))
    br = m.part('brows', h=.042, mat='feather', col=DEEP, bone='head', mirror=True); br.tube([(.02, 1.7, .215, .026), (.09, 1.735, .19, .034), (.17, 1.79, .1, .026), (.22, 1.83, .02, .012)], n=8)
    cr = m.part('crest', h=.058, mat='feather', col=DEEP, k=0, paint=lambda v: (tint(v, np.clip((-v.z - .1) * 3, 0, 1), '#a83a62'), tint(v, np.clip((-v.z - .34) * 8, 0, 1), CREAM)))
    for x, y1, y2, z2 in ((0, 1.93, 1.96, -.5), (.09, 1.88, 1.87, -.46), (-.09, 1.88, 1.87, -.46), (.16, 1.79, 1.74, -.36), (-.16, 1.79, 1.74, -.36)): cr.tube([(x * .4, 1.75, .1, .045), (x * .8, y1, -.08, .055), (x * 1.3, (y1 + y2) / 2, -.28, .05)], bone='crest1', n=7, flat=1.3, side=(1, 0, 0)); cr.tube([(x * 1.3, (y1 + y2) / 2, -.28, .05), (x * 1.8, y2, z2, .014)], bone='crest2', n=4, flat=1.3, side=(1, 0, 0))

    # tail fan
    tl = m.part('tail', h=.074, mat='feather', col=VIO, bone='tail1', paint=lambda v: (tint(v, np.clip((-v.z - .4) * 4, 0, 1), CREAM), tint(v, np.clip((-v.z - .66) * 8, 0, 1), DARK)))
    for a in (-34, -17, 0, 17, 34): tl.extrude(quill(.72 - abs(a) * .004, .085), .04, at=(0, .93 - abs(a) * .001, -.1), rot=(82, 180 + a, 0), bevel=.45)

    # shanks and meat hooks
    s = m.part('shanks', h=.053, mat='scale', col=SHANK, k=.03, mirror=True); s.capsule((.165, .64, .09), (.19, .24, -.03), .056, .044, bone='legL*'); s.capsule((.19, .25, -.035), (.19, .14, .02), .05, .055, bone='foot*'); s.ellipsoid((.19, .125, .045), (.07, .05, .07), bone='toes*')
    for dx, dz in ((-.07, .13), (0, .17), (.07, .13)): s.capsule((.19 + dx * .4, .12, .06), (.19 + dx * 1.2, .13, .05 + dz), .044, .038, bone='toes*')
    s.capsule((.19, .13, .0), (.19, .15, -.12), .042, .036, bone='foot*')
    k = m.part('hooks', h=.049, mat='iron', col='#c8c3cf', mirror=True, rigid=True)
    for dx, dz in ((-.09, .18), (0, .225), (.09, .18)): k.tube([(.19 + dx, .13, dz, .036), (.19 + dx * 1.3, .15, dz + .1, .036), (.19 + dx * 1.45, .07, dz + .19, .029), (.19 + dx * 1.45, -.03, dz + .16, .018)], bone='toes*', n=8)
    k.tube([(.19, .15, -.12, .036), (.19, .14, -.23, .032), (.19, .04, -.27, .018)], bone='foot*', n=6)

    # souvenirs
    c = m.part('charms', h=.036, mat='bone', col='#dccba0', rigid=True, paint=lambda v: tint(v, np.exp(-(((np.abs(v.x - .3) - .03) / .02) ** 2 + ((v.y - .235) / .02) ** 2)) * (v.z > .0), '#1c1214')); c.ellipsoid((.3, .235, -.01), (.062, .062, .066), bone='charm.L'); c.box((.3, .175, .02), (.036, .03, .036), bone='charm.L')
    ci = m.part('charmIron', h=.046, mat='gold', col='#d8a943', rigid=True); ci.torus((.185, .29, -.02), .062, .024, bone='legL.L'); ci.torus((-.185, .29, -.02), .062, .024, bone='legL.R'); ci.cyl((-.3, .21, -.01), .085, .022, rot=(0, 0, 90), bone='charm.R'); ci.torus((-.24, .3, -.01), .045, .02, rot=(90, 0, 0), bone='charm.R')

    # sash: knotted at the hip, most of it left in the wind
    def rag(v): tint(v, np.abs(np.sin(-v.z * 9)) < .3, '#ffffff'); v.col[:] *= (.72 + .28 * np.clip(1 + v.z * .6, 0, 1))[:, None]
    q = m.part('sash', h=.083, mat='team', col='#a8a8a8', k=.03, paint=rag); q.cone((0, 1.02, 0), .185, .165, .07, rot=(0, 0, 7), bone='hips'); q.tube([(.17, 1.02, .08, .06), (.05, 1.2, .2, .055), (-.12, 1.38, .13, .055), (-.15, 1.42, -.06, .055), (0, 1.26, -.19, .055), (.14, 1.05, -.13, .06)], bone='chest', flat=1.7, side=(.5, .6, 0), n=18)
    q.ellipsoid((0, 1.02, -.18), (.085, .07, .06), bone='sash1')
    for sx, y0 in ((.1, 1.02), (-.1, .97)):
        for bn, z0, z1, x0, x1, hw in (('sash1', -.16, -.6, .3, 1, .1), ('sash2', -.55, -1.0, 1, 1.5, .115)): q.box((sx * (x0 + x1) / 2, y0 - .09 * (-(z0 + z1) / 2), (z0 + z1) / 2), (hw, .045, (z0 - z1) / 2), rot=(-5, np.degrees(np.arctan2(-sx * (x1 - x0), z0 - z1)), 0), bone=bn)
        q.extrude([(-.11, 0), (.11, 0), (.13, .3), (.07, .22), (.03, .46), (-.03, .26), (-.09, .4), (-.13, .2)], .045, at=(sx * 1.5, y0 - .085, -.96), rot=(-95, np.degrees(np.arctan2(-sx * .4, .45)), 0), bone='sash3')
    return m
