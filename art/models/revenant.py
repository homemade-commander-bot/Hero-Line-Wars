"""Frost Revenant - went through the ice in full plate and walked back along the lake bed. The cape never thawed."""
from sculpt import *

STEEL, DEEP, FROST, ICE, GLOW, RUST = '#6481a8', '#24364f', '#b9d8e6', '#2c7fb0', '#9feaff', '#5a4038'


def tint(v, w, c):
    w = np.clip(w, 0, 1)[:, None]; v.col[:] = v.col * (1 - w) + lin(c) * w


def noise(v, f): return np.sin(v.x * f + 1.7 * np.sin(v.y * f * .7)) * np.sin(v.y * f * .9 + v.z * f * .6 + 1.1) + .5 * np.sin(v.z * f * 1.9 + v.x * f * 1.3)


def plate(v):  # drowned steel: dark below, rust in the seams, hoar frost on everything that faces the sky
    n = noise(v, 11); tint(v, np.clip(-v.nrm[:, 1] * .6 + .15, 0, 1) + np.clip(.7 - v.y, 0, 1) * .4, DEEP); tint(v, np.clip(n - .7, 0, 1) * .9 * (v.nrm[:, 1] < .35), RUST); tint(v, np.clip((v.nrm[:, 1] - .38 + .28 * n) * 2.6, 0, 1), FROST)


def ice(v): tint(v, np.clip(-v.nrm[:, 1] * .9 + .1, 0, 1), '#174a78'); tint(v, np.clip((v.cur - .25) * 1.2, 0, .5), '#8fd6f2')


def make():
    B = {
        'root': (None, (0, 0, 0)), 'hips': ('root', (0, 1.0, 0)), 'spine': ('hips', (0, 1.14, 0)), 'chest': ('spine', (0, 1.32, -.01)), 'neck': ('chest', (0, 1.64, .02)), 'head': ('neck', (0, 1.72, .05)),
        'clav*': ('chest', (.12, 1.58, 0)), 'armU*': ('clav*', (.36, 1.57, -.01)), 'armL*': ('armU*', (.57, 1.26, 0)), 'hand*': ('armL*', (.75, .96, .08)), 'blade': ('hand.R', (-.79, .88, .12)),
        'legU*': ('hips', (.17, .96, 0)), 'legL*': ('legU*', (.23, .53, .04)), 'foot*': ('legL*', (.25, .12, -.02)),
        'cape1': ('chest', (0, 1.56, -.2)), 'cape2': ('cape1', (0, 1.14, -.42)), 'cape3': ('cape2', (0, .72, -.66)), 'tab1': ('hips', (0, 1.02, .22)), 'tab2': ('tab1', (0, .72, .3)),
    }
    m = Model('revenant', B, 2.25, bounds=((-1.3, -.1, -1.35), (1.2, 2.6, 2.2)), info={'tip': {'blade': [-.79, .88, 1.95]}, 'mouth': [0, 1.72, .28]})
    S = dict(mat='bone', col=STEEL, rigid=True, paint=plate)

    # plate, one mesh per limb segment so he can come apart
    t = m.part('torso', h=.07, bone='chest', k=.03, **S)
    with t.group(k=.02): t.ellipsoid((0, 1.42, -.01), (.35, .3, .25)); t.ellipsoid((.14, 1.45, .1), (.19, .17, .16), mirror=True, k=.05); t.box((0, 1.4, .24), (.05, .2, .05), rot=(-6, 0, 0), k=.05); t.plane((0, 1, 0), (0, 1.63, 0), op='clip', k=0); t.plane((0, -1, 0), (0, 1.2, 0), op='clip', k=0)
    t.cone((0, 1.64, .0), .22, .17, .06, ez=.95, k=0); w = m.part('waist', h=.076, bone='spine', k=0, **S); w.cone((0, 1.16, 0), .25, .27, .1, ez=.8); w.cone((0, 1.0, 0), .36, .25, .09, ez=.84, bone='hips'); w.ellipsoid((0, .93, 0), (.27, .15, .21), bone='hips')
    a = m.part('armUp', h=.076, bone='armU*', mirror=True, k=0, **S); a.capsule((.38, 1.55, -.01), (.57, 1.26, 0), .115, .1)
    pa = m.part('pauldrons', h=.07, bone='clav*', mirror=True, k=0, **S)
    for i, (x, y, r) in enumerate(((.38, 1.62, .235), (.435, 1.52, .215))):
        with pa.group(): pa.ellipsoid((x, y, -.01), (r, r * .8, r * 1.12), rot=(0, 0, -24 - i * 10)); pa.plane((.45, -1, 0), (x, y - .05, 0), op='clip')
    f = m.part('armLow', h=.067, bone='armL*', mirror=True, k=0, **S); f.capsule((.57, 1.26, 0), (.7, 1.04, .06), .1, .085); f.cone((.665, 1.1, .045), .115, .15, .1, rot=(-14, 0, 31)); f.sphere((.575, 1.255, -.03), .115)
    g = m.part('gauntlets', h=.051, bone='hand*', mirror=True, k=.01, **S); g.ellipsoid((.765, .93, .11), (.075, .09, .095))
    for i in range(3): z = .2 - i * .072; g.tube([(.79, .975, z, .046), (.875, .915, z, .045), (.86, .83, z, .042), (.775, .815, z, .036)], n=7)
    g.tube([(.72, .93, .07, .044), (.7, .85, .12, .04), (.75, .8, .19, .032)], n=6)
    u = m.part('legUp', h=.077, bone='legU*', mirror=True, k=0, **S); u.capsule((.175, .93, 0), (.23, .55, .04), .17, .12); u.box((.225, .83, .045), (.14, .12, .15), rot=(4, 0, 9), rnd=.05)
    l = m.part('legLow', h=.073, bone='legL*', mirror=True, k=0, **S); l.capsule((.23, .52, .04), (.25, .16, -.02), .135, .105); l.ellipsoid((.23, .55, .1), (.115, .125, .09)); l.cone((.247, .2, -.01), .155, .12, .08)
    b = m.part('sabatons', h=.067, bone='foot*', mirror=True, k=.03, **S); b.ellipsoid((.25, .085, .08), (.11, .085, .2)); b.capsule((.25, .07, .2), (.25, .05, .33), .07, .035)

    # great helm with an angry slot and a beard of frozen lake
    h = m.part('helm', h=.048, bone='head', k=.02, **S)
    with h.group(): h.cone((0, 1.83, .05), .165, .155, .13, ez=1.08, rnd=.012); h.ellipsoid((0, 1.94, .05), (.17, .1, .18)); h.box((0, 1.81, .15), (.1, .145, .1), rot=(0, 45, 0), rnd=.01, k=.02); [h.box((s * .075, 1.862, .225), (.075, .026, .09), rot=(0, s * 38, s * 13), rnd=.004, op='sub', k=0) for s in (1, -1)]
    h.box((0, 1.79, .275), (.022, .15, .03), rnd=.008, k=.01)
    vg = m.part('visor', h=.032, mat='glow', col=GLOW, bone='head', noAO=True, rigid=True); [vg.box((s * .074, 1.862, .18), (.066, .024, .024), rot=(0, s * 38, s * 13), rnd=.008) for s in (1, -1)]
    cr = m.part('crown', h=.05, mat='crystal', col=ICE, bone='head', rigid=True, paint=ice, k=.02)
    for ang, L, R_ in ((4, .34, .06), (56, .2, .055), (100, .4, .062), (152, .2, .055), (206, .28, .058), (258, .36, .062), (308, .17, .055)):
        s_, c_ = np.sin(np.radians(ang)), np.cos(np.radians(ang)); p0 = np.array([.15 * s_, 1.95, .05 + .16 * c_]); p1 = p0 + np.array([.38 * s_ * L, L, .38 * c_ * L - .02]); cr.capsule(p0 - (p1 - p0) * .18, p1, R_ * 1.12, .021, k=0)
    for x, y, L in ((-.08, 1.72, .2), (0, 1.71, .34), (.085, 1.72, .26)): cr.capsule((x, y, .21 - abs(x) * .5), (x * 1.1, y - L, .27 - abs(x) * .5), .055, .021, k=0)

    # ice growing out of him, mostly on the side that went in first
    ic = m.part('ice', h=.063, mat='crystal', col=ICE, rigid=True, paint=ice)
    for x, y, z, dx, dy, dz, R_ in ((.36, 1.72, -.02, .16, .5, -.12, .1), (.5, 1.66, .08, .32, .32, .1, .085), (.3, 1.72, -.14, -.02, .34, -.22, .08), (.52, 1.62, -.12, .32, .2, -.2, .075), (.38, 1.7, .13, .1, .27, .16, .07)): ic.capsule((x, y, z), (x + dx, y + dy, z + dz), R_, .026, bone='clav.L')
    for x, y, z, dx, dy, dz, R_ in ((-.4, 1.72, -.03, -.12, .3, -.06, .08), (-.52, 1.65, .06, -.22, .17, .04, .066)): ic.capsule((x, y, z), (x + dx, y + dy, z + dz), R_, .026, bone='clav.R')
    for x, y, z, dx, dy, dz, R_, bn in ((.68, 1.2, -.05, .2, .2, -.14, .06, 'armL.L'), (-.23, .58, .17, -.06, .14, .16, .06, 'legL.R'), (.16, 1.3, .22, .1, .1, .16, .065, 'chest')): ic.capsule((x, y, z), (x + dx, y + dy, z + dz), R_, .026, bone=bn)

    # the cape froze mid-stride and has not moved since
    def rime(v):
        d = v.y + .1 * np.sin(v.x * 17) + .05 * np.sin(v.x * 41); hem = (d < .52) & (v.z < -.3) | (d < .56) & (v.z > .2); tint(v, np.clip(noise(v, 9) * .6 + .1, 0, 1) * .5, '#5a5a5a'); tint(v, np.clip((np.abs(np.sin(v.x * 9 + 1)) - .75) * 3, 0, 1) * .5 * (v.z < -.2), '#f4f4f4')
        hem = hem | (v.x < -.14) & (v.y > 1.5) & (v.nrm[:, 1] + .35 * noise(v, 13) > .86); v.mat[hem] = MAT_ID['bone']; tint(v, hem * 1.0, '#a9cfe2')
    c = m.part('cape', h=.098, mat='team', col='#b0b0b0', k=.05, paint=rime)
    c.extrude([(-.36, .06), (.36, .06), (.5, -.46), (-.5, -.46)], .04, at=(0, 1.58, -.24), rot=(24, 0, 0), bone='cape1'); c.extrude([(-.48, .06), (.48, .06), (.62, -.5), (-.62, -.5)], .04, at=(0, 1.18, -.42), rot=(29, 0, 0), bone='cape2')
    c.extrude([(-.6, .06), (.6, .06), (.74, -.3), (.62, -.7), (.48, -.34), (.34, -.84), (.18, -.4), (.04, -.64), (-.12, -.36), (-.3, -.9), (-.44, -.38), (-.6, -.64), (-.76, -.26)], .04, at=(0, .76, -.655), rot=(36, 0, 0), bone='cape3')
    # it hooks over the right shoulder; the left one is all ice
    with c.group(k=.04): c.ellipsoid((-.41, 1.6, -.02), (.31, .25, .32), rot=(0, 0, 26), bone='clav.R', shell=.05); c.plane((-.35, -1, 0), (-.41, 1.53, 0), op='clip'); c.plane((1, 0, 0), (-.14, 0, 0), op='clip')
    tb = m.part('tabard', h=.075, mat='team', col='#b0b0b0', k=.03, paint=rime); tb.box((0, .9, .27), (.17, .16, .05), rot=(-10, 0, 0), bone='tab1'); tb.extrude([(-.17, .1), (.17, .1), (.2, -.2), (.12, -.4), (.05, -.2), (-.04, -.44), (-.12, -.24), (-.2, -.32)], .05, at=(0, .7, .32), rot=(-8, 0, 0), bone='tab2')

    # the blade: a slab of the lake with a hilt in it
    out = [(-.1, .1), (.1, .1), (.2, .28), (.15, .5), (.21, .72), (.16, 1.02), (.19, 1.24), (.1, 1.5), (.02, 1.84), (-.08, 1.55), (-.17, 1.34), (-.12, 1.1), (-.2, .84), (-.14, .6), (-.2, .36)]
    bl = m.part('blade', h=.06, mat='crystal', col='#1c608f', bone='blade', rigid=True, paint=lambda v: (ice(v), tint(v, np.clip(1 - np.abs(v.x + .79) / .06, 0, 1) * .55, '#4fb4dc'), tint(v, np.clip((v.nrm[:, 1] - .8) * 4, 0, .45), '#134a72'))); bl.extrude(out, .07, at=(-.79, .88, .12), rot=(90, 0, 0), bevel=.42, ridge=.016)
    hi = m.part('hilt', h=.05, mat='iron', col='#6a5a4c', bone='blade', rigid=True); hi.capsule((-.79, .88, -.22), (-.79, .88, .2), .038); hi.box((-.79, .88, .23), (.2, .045, .05), rnd=.02); hi.sphere((-.79, .88, -.26), .062)
    return m
