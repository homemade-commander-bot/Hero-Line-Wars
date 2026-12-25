"""Goblin Cutpurse - all ears, nose and other people's gold. T1 horde unit, <= 3k verts."""
from sculpt import *

SK, SKD, SKL, PINK, SACK, GOLD, LEA, TEAM = '#5d8633', '#23391f', '#8ca446', '#a8502f', '#94703f', '#f2b32c', '#54331f', '#a8a8a8'

def make():
    B = {
        'root': (None, (0, 0, 0)), 'hips': ('root', (0, .37, -.03)), 'spine': ('hips', (0, .47, -.03)), 'chest': ('spine', (0, .58, 0)),
        'neck': ('chest', (0, .68, .05)), 'head': ('neck', (0, .76, .09)), 'jaw': ('head', (0, .83, .14)), 'nose': ('head', (0, .94, .24)),
        'ear*': ('head', (.14, .93, .07)), 'earB*': ('ear*', (.34, .99, .02)), 'knot': ('head', (-.13, .95, -.06)),
        'clav*': ('chest', (.06, .66, 0)), 'armU*': ('clav*', (.15, .66, 0)), 'armL*': ('armU*', (.25, .53, -.02)), 'hand*': ('armL*', (.33, .40, .05)), 'shiv': ('hand.R', (-.35, .37, .08)),
        'legU*': ('hips', (.085, .36, -.01)), 'legL*': ('legU*', (.15, .215, .05)), 'foot*': ('legL*', (.145, .07, -.03)),
        'bag': ('chest', (.13, .79, -.04)), 'bagB': ('bag', (.07, .64, -.33)), 'coinA': ('root', (.6, .05, -.6)), 'coinB': ('root', (-.6, .05, -.6)),
    }
    m = Model('goblin', B, 1.15, bounds=((-.75, -.05, -.75), (.75, 1.3, .75)), info={'tip': {'shiv': [-.36, .36, .5]}, 'mouth': [0, .85, .27]})
    mix = lambda v, c, w: v.col.__setitem__(slice(None), v.col * (1 - w[:, None]) + lin(c) * w[:, None])
    to = lambda v, sel, mat, c: (v.mat.__setitem__(sel, MAT_ID[mat]), v.col.__setitem__(sel, lin(c)))

    def skin(v): mix(v, SKD, np.clip(-v.nrm[:, 1] * .75 + .1, 0, 1)); mix(v, SKL, np.clip(v.nrm[:, 1] * .5 - .1, 0, .4))
    def body(v):
        s = v.mat == MAT_ID['skin']; keep = v.col.copy(); skin(v); v.col[~s] = keep[~s]
        to(v, (v.mat == MAT_ID['leather']) & (np.abs(v.x + .01) < .045) & (v.z > .04), 'skin', SKL)
        to(v, (np.abs(v.y - .455) < .021) & (np.abs(v.x) < .16) & (v.z < .13), 'leather', '#24150d')
    b = m.part('body', h=.0465, mat='skin', col=SK, k=.04, paint=body)
    b.capsule((0, .64, .02), (0, .8, .09), .055, .055, bone='neck')
    b.capsule((.13, .665, 0), (.25, .53, -.02), .048, .041, bone='armU*', mirror=True); b.capsule((.25, .53, -.02), (.33, .4, .045), .041, .041, bone='armL*', mirror=True, k=.03)
    b.capsule((.145, .23, .05), (.145, .075, -.02), .048, .041, bone='legL*', mirror=True, k=.03)
    b.ellipsoid((0, .59, -.005), (.145, .12, .118), bone='chest', mat='leather', col=LEA, k=0); b.ellipsoid((0, .5, 0), (.125, .1, .11), bone='spine', mat='leather', col=LEA, k=0)
    b.ellipsoid((0, .4, -.02), (.135, .085, .115), bone='hips', mat='cloth', col='#50395a', k=0); b.capsule((.085, .36, -.01), (.135, .26, .035), .083, .072, bone='legU*', mirror=True, mat='cloth', col='#50395a', k=0)
    hf = m.part('extremities', h=.039, mat='skin', col='#6b7a34', k=.025, mirror=True, paint=lambda v: (skin(v), mix(v, '#3a2c1a', np.clip((.05 - v.y) * 14, 0, .7)))); hf.ellipsoid((.345, .375, .06), (.05, .055, .055), bone='hand*'); hf.capsule((.37, .37, .09), (.34, .345, .115), .03, .028, bone='hand*')
    hf.capsule((.145, .05, -.05), (.165, .045, .12), .042, .05, fz=.85, bone='foot*'); [hf.sphere((.165 + dx, .036, dz), .034, bone='foot*') for dx, dz in ((-.045, .175), (.01, .205), (.062, .17))]

    # head: wedge face, sly brow, a nose that arrives before he does
    def face(v):
        skin(v); mix(v, PINK, np.clip(np.clip((v.z - .30) * 7, 0, .85) + np.exp(-(((np.abs(v.x) - .1) / .05) ** 2 + ((v.y - .9) / .03) ** 2)) * .4 * (v.z > .1), 0, .9))
        v.col[:] *= (1 - .65 * np.exp(-(((np.abs(v.x) - .08) / .055) ** 2 + ((v.y - .955) / .04) ** 2)) * (v.z > .15))[:, None]
        v.col[(np.abs(v.y - (.858 + 1.9 * v.x ** 2 + .1 * v.x)) < .013) & (v.z > .13) & (np.abs(v.x) < .13)] = lin('#260d0c')
    H = m.part('head', h=.03, mat='skin', col=SK, k=.045, bone='head', paint=face)
    H.ellipsoid((0, .925, .08), (.152, .115, .148)); H.ellipsoid((.075, .892, .155), (.077, .05, .075), mirror=True); H.ellipsoid((0, .823, .175), (.085, .045, .085), bone='jaw', k=.014)
    H.capsule((.03, .97, .238), (.122, .99, .185), .026, .022, mirror=True, k=.02); H.tube([(0, .96, .2, .035), (0, .945, .3, .048), (0, .9, .385, .052), (0, .845, .405, .036)], bone='nose', k=.04, n=8)
    def bandana(v): rim = np.abs(v.y - .953 - .34 * (v.z - .055)) < .033; v.col[:] = np.where(rim[:, None], lin('#f0f0f0'), v.col * (1 + .45 * np.sin(np.arctan2(v.x + .12, v.z + .16) * 9 + 1))[:, None])
    sc = m.part('scarf', h=.0395, mat='team', col=TEAM, bone='head', k=.012, paint=bandana)
    with sc.group(): sc.ellipsoid((0, .965, .055), (.176, .17, .174), disp=('lump', .012, 9)); sc.plane((0, -1, .34), (0, 1.005, .2), op='clip', k=0)
    sc.torus((0, .957, .055), .168, .034, rot=(-19, 0, 0), k=0); sc.sphere((-.14, .94, -.085), .055, bone='knot')
    def ears(v): skin(v); mix(v, PINK, np.clip(v.nrm[:, 2] * .8 + v.nrm[:, 1] * .5 - .25, 0, 1) * np.clip((np.abs(v.x) - .17) * 9, 0, 1) * .85)
    E = m.part('ears', h=.042, mat='skin', col=SK, k=.03, mirror=True, paint=ears)
    E.tube([(.12, .94, .07, .03), (.24, .985, .05, .04), (.36, .995, .01, .038)], flat=2.2, side=(-.1, .75, -.65), bone='ear*', n=7); E.tube([(.34, .995, .015, .038), (.45, .975, -.04, .034), (.56, .915, -.09, .027)], flat=1.9, side=(.1, .75, -.65), bone='earB*', n=7)
    ey = m.part('eyes', h=.021, mat='eye', col='#f2c838', bone='head', noAO=True, em=.55); ey.ellipsoid((.074, .952, .205), (.042, .035, .03), mirror=True, rot=(-8, 24, 14))
    pu = m.part('pupil', h=.0135, mat='void', col='#120805', bone='head', noAO=True); pu.ellipsoid((.07, .95, .235), (.0125, .0155, .01), mirror=True)
    th = m.part('teeth', h=.02, mat='bone', col='#e8dcb0', noAO=True, bone='head'); th.cone((.05, .85, .232), .014, .004, .022, rnd=.002); th.cone((-.055, .85, .23), .014, .004, .02, mat='gold', col=GOLD, rnd=.002)
    kn = m.part('knot', h=.0405, mat='team', col=TEAM, k=.02, bone='knot'); kn.tube([(-.14, .95, -.08, .024), (-.23, .91, -.14, .022), (-.34, .83, -.17, .02)], flat=2.1, side=(.1, .7, -.6), n=6); kn.tube([(-.13, .93, -.08, .024), (-.18, .85, -.16, .022), (-.22, .74, -.2, .02)], flat=2.1, side=(.8, .2, .3), n=6)

    # the swag bag: patched, overstuffed, already leaking
    def sack(v):
        mix(v, '#4b3520', np.clip((.62 - v.y) * 2.2, 0, .55)); to(v, (np.abs(v.x + .1) < .075) & (v.y > .62) & (v.y < .87) & (v.z < -.2), 'cloth', '#6a4a78')
        v.col[((v.x - .11) / .12) ** 2 + ((v.z + .35) / .115) ** 2 + ((v.y - .92) / .12) ** 2 < 1] = lin('#23150a')
    bg = m.part('bag', h=.067, mat='cloth', col=SACK, k=.06, paint=sack); bg.ellipsoid((.07, .64, -.33), (.255, .275, .24), bone='bagB', disp=('lump', .02, 6.5)); bg.ellipsoid((-.05, .52, -.36), (.15, .15, .14), bone='bagB')
    bg.tube([(.1, .83, -.2, .1), (.14, .83, -.07, .058), (.165, .78, .06, .05), (.165, .72, .11, .066)], bone='bag', n=8)
    # coins live in two parts so neighbours overlap instead of melting into one lump
    c1, c2 = (m.part('coins' + n, h=.036, mat='gold', col=GOLD, bone='bagB', rigid=True, em=.3) for n in 'AB')
    for c, x, y, z, r in ((c1, .1, .93, -.35, (14, 0, -10)), (c2, .175, .9, -.31, (38, 0, -44)), (c2, .035, .93, -.31, (40, 0, 24)), (c2, .13, .91, -.43, (-48, 0, -22))): c.cyl((x, y, z), .062, .021, rot=r, rnd=.004)
    for n, x in (('coinA', .6), ('coinB', -.6)): c1.cyl((x, .05, -.6), .058, .021, bone=n, rnd=.004) # parked outside the sack so they are not culled; clips hide them
    c1.box((.03, .455, .115), (.036, .034, .016), bone='hips')

    # rusty shiv, longer than is polite
    def rust(v): mix(v, '#a9b0b6', np.clip((-v.x - .37) * 26, 0, .85) * (v.z > .15))
    sv = m.part('shiv', h=.035, mat='iron', col='#6b3617', bone='shiv', rigid=True, paint=rust); sv.extrude([(-.02, -.035), (.1, -.05), (.19, -.085), (.215, -.045), (.29, -.105), (.38, -.07), (.48, .055), (.32, .05), (.18, .03), (-.02, .035)], .018, at=(-.355, .378, .13), R=[[0, 1, 0], [0, 0, 1], [1, 0, 0]])
    sv.capsule((-.355, .375, -.04), (-.355, .375, .13), .03, .032, mat='leather', col='#5a2f22')
    return m
