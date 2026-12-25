"""Imp Saboteur - nine tenths belly, one tenth plan. The keg is the plan. T1 horde unit, <= 2.6k verts."""
from sculpt import *

SK, SKD, BEL, HORN, WOOD, HOOP, TEAM = '#a23a1c', '#43101a', '#dd8a48', '#2b2126', '#6a4020', '#37363d', '#a8a8a8'

def make():
    B = {
        'root': (None, (0, 0, 0)), 'hips': ('root', (0, .27, 0)), 'spine': ('hips', (0, .33, 0)), 'chest': ('spine', (0, .43, .0)),
        'neck': ('chest', (0, .54, .03)), 'head': ('neck', (0, .57, .05)), 'jaw': ('head', (0, .62, .1)), 'ear*': ('head', (.14, .68, .03)), 'eye*': ('head', (.066, .735, .15)),
        'clav*': ('chest', (.07, .48, .01)), 'armU*': ('clav*', (.145, .47, .01)), 'armL*': ('armU*', (.24, .37, -.01)), 'hand*': ('armL*', (.31, .27, .05)),
        'legU*': ('hips', (.08, .25, 0)), 'legL*': ('legU*', (.12, .155, .045)), 'foot*': ('legL*', (.115, .06, -.02)),
        'keg': ('chest', (0, .47, -.12)), 'fuse': ('keg', (.0, .93, -.25)), 'wing*': ('chest', (.13, .52, -.1)), 'tail1': ('hips', (0, .26, -.13)), 'tail2': ('tail1', (0, .24, -.3)), 'tail3': ('tail2', (0, .34, -.42)), 'loin': ('hips', (0, .26, .13)),
    }
    m = Model('imp', B, .95, bounds=((-.6, -.05, -.65), (.6, 1.15, .5)), info={'mouth': [0, .63, .24], 'fuse': [0, .99, -.25, 'fuse']})
    mix = lambda v, c, w: v.col.__setitem__(slice(None), v.col * (1 - w[:, None]) + lin(c) * w[:, None])
    def skin(v): mix(v, SKD, np.clip(-v.nrm[:, 1] * .7 + .05, 0, .85))
    def body(v):
        k = v.mat == MAT_ID['skin']; keep = v.col.copy(); skin(v); mix(v, BEL, np.clip((v.nrm[:, 2] - .3) * 2.2, 0, .9) * np.clip(1.25 - (np.abs(v.x) / .13) ** 2, 0, 1) * (v.y > .22)); mix(v, SKD, np.clip((.1 - v.y) * 10, 0, .7)); v.col[~k] = keep[~k]
        st = k & (np.abs(np.abs(v.x) - .108 - .1 * np.clip(.42 - v.y, 0, 1)) < .024) & (v.y > .34) & (v.y < .6); v.col[st] = lin('#2a170e'); v.mat[st] = MAT_ID['leather']; v.col[~k & (v.y < .15)] = lin('#f2f2f2')
    b = m.part('body', h=.0405, mat='skin', col=SK, k=.045, paint=body)
    b.ellipsoid((0, .35, .035), (.165, .16, .155), bone='spine'); b.ellipsoid((0, .46, .0), (.13, .09, .1), bone='chest'); b.ellipsoid((0, .26, -.01), (.13, .08, .11), bone='hips')
    b.capsule((0, .5, .02), (0, .63, .06), .075, bone='neck'); b.capsule((.13, .475, .01), (.24, .37, -.01), .044, .038, bone='armU*', mirror=True); b.capsule((.24, .37, -.01), (.305, .285, .04), .038, .036, bone='armL*', mirror=True, k=.02); b.ellipsoid((.325, .25, .06), (.052, .055, .054), bone='hand*', mirror=True, k=.02)
    b.capsule((.08, .24, 0), (.12, .155, .045), .06, .046, bone='legU*', mirror=True); b.capsule((.12, .155, .045), (.115, .07, -.01), .045, .039, bone='legL*', mirror=True, k=.02); b.capsule((.118, .045, -.03), (.135, .04, .1), .043, .054, fz=.8, bone='foot*', mirror=True, k=.02)
    b.tube([(0, .26, -.1, .045), (0, .235, -.22, .036), (0, .245, -.33, .031), (0, .33, -.42, .03)], bone='tail1', n=7); b.sphere((0, .255, -.35), .031, bone='tail2'); b.cone((0, .42, -.43), .066, .01, .055, ez=.6, bone='tail3', col=SKD, k=.01)
    with b.group(): b.ellipsoid((0, .262, .0), (.162, .1, .15), bone='hips', mat='team', col=TEAM, k=0); b.plane((0, 1, 0), (0, .288, 0), op='clip', k=0); b.plane((0, -1, 0), (0, .21, 0), op='clip', k=0)
    b.box((0, .165, .15), (.078, .08, .02), bone='loin', rot=(-6, 0, 0), mat='team', col=TEAM, k=0); b.box((0, .18, -.13), (.07, .06, .02), bone='hips', rot=(6, 0, 0), mat='team', col=TEAM, k=0)

    # head: a grin with horns on
    def face(v):
        skin(v); mix(v, BEL, np.clip((.68 - v.y) * 9, 0, .55) * (v.z > .1))
        v.col[:] *= (1 - .7 * np.exp(-(((np.abs(v.x) - .07) / .05) ** 2 + ((v.y - .735) / .04) ** 2)) * (v.z > .1))[:, None]
        v.col[(np.abs(v.y - (.612 + 3.4 * v.x ** 2)) < .042) & (v.z > .05) & (np.abs(v.x) < .15)] = lin('#2a0709')
    H = m.part('head', h=.0305, mat='skin', col=SK, k=.04, bone='head', paint=face)
    H.ellipsoid((0, .7, .05), (.155, .135, .14)); H.ellipsoid((0, .635, .09), (.135, .068, .11), bone='jaw'); H.capsule((.025, .758, .175), (.115, .79, .12), .024, .022, mirror=True, k=.02); H.ellipsoid((0, .69, .195), (.03, .026, .03), k=.02)
    H.tube([(.13, .69, .03, .035), (.22, .72, -.01, .032), (.3, .77, -.05, .018)], flat=1.6, side=(0, .7, .6), bone='ear*', mirror=True, n=6)
    H.tube([(.075, .8, .07, .036), (.115, .9, .07, .03), (.1, .985, .1, .016)], mat='horn', col=HORN, mirror=True, n=6, k=.008)
    gr = m.part('grin', h=.0215, mat='eye', col='#e6d3a4', bone='head', noAO=True, paint=lambda v: v.col.__setitem__(np.abs(np.sin(v.x * np.pi / .064)) < .3, lin('#5a2a1c'))); gr.tube([(-.122, .668, .135, .011), (-.066, .626, .19, .016), (0, .612, .208, .017), (.066, .626, .19, .016), (.122, .668, .135, .011)], flat=1.7, side=(0, 1, .15), n=10)
    e = m.part('eyes', h=.0205, mat='eye', col='#ffd23c', bone='eye*', noAO=True, em=.8); e.ellipsoid((.066, .735, .17), (.036, .034, .026), mirror=True, rot=(-6, 20, 12))
    pu = m.part('pupil', h=.0125, mat='void', col='#160505', bone='eye*', noAO=True); pu.sphere((.062, .737, .193), .0125, mirror=True)

    # little bat wings that have never once been enough
    w = m.part('wings', h=.05, mat='leather', col='#8a2a1a', bone='wing*', mirror=True, paint=lambda v: mix(v, SKD, np.clip((v.y - .6 - .25 * np.abs(v.x)) * 14, 0, .85)))
    w.extrude([(.1, .46), (.14, .6), (.29, .77), (.43, .68), (.37, .57), (.35, .47), (.27, .52), (.18, .42)], .02, at=(0, 0, -.12))

    # the keg: strapped on crooked, hoops, hazard paint, a fuse already lit
    def keg(v):
        o = v.mat == MAT_ID['wood']; a = np.arctan2(v.x, v.z + .27); v.col[o] *= (1 + .35 * np.sin(a[o] * 8))[:, None]; band = o & (np.abs(v.y - .66) < .062); v.col[band] = np.where((np.sin(a[band] * 5 + v.y[band] * 34) > 0)[:, None], lin('#e8a51c'), lin('#1a1412'))
        v.col[o & (v.y > .855)] = lin('#2a1c14')
    K = m.part('kegm', h=.0425, mat='wood', col=WOOD, bone='keg', paint=keg, k=0)
    K.revolve([(0, .43), (.125, .43), (.165, .55), (.175, .66), (.165, .77), (.125, .89), (.1, .89), (.1, .865), (0, .865)], at=(0, 0, -.27)); K.torus((0, .56, -.27), .172, .023, mat='iron', col=HOOP); K.torus((0, .765, -.27), .172, .023, mat='iron', col=HOOP)
    f = m.part('fusem', h=.025, mat='leather', col='#c9b07a', bone='fuse', noAO=True); f.capsule((0, .86, -.27), (.0, .965, -.25), .0195); f.sphere((0, .985, -.248), .036, mat='glow', col='#ffb02a')
    return m
