"""Tide rat - one of a very great many. Champion summon, <= 420 verts, so everything is a big simple shape: hump, ears, teeth, tail."""
from sculpt import *

FUR, DARK, PINK = '#6a5a50', '#2a2122', '#c07868'

def make():
    B = {
        'root': (None, (0, 0, 0)), 'hips': ('root', (0, .13, -.06)), 'head': ('hips', (0, .14, .1)),
        'pawF*': ('root', (.06, .02, .1)), 'pawB*': ('root', (.08, .02, -.08)), 'tail1': ('hips', (0, .1, -.19)), 'tail2': ('tail1', (0, .07, -.36)),
    }
    m = Model('rat', B, .3, bounds=((-.25, -.03, -.65), (.25, .4, .4)))
    mix = lambda v, c, w: v.col.__setitem__(slice(None), v.col * (1 - w[:, None]) + lin(c) * w[:, None])
    def fur(v): f = v.mat == MAT_ID['hair']; keep = v.col.copy(); mix(v, DARK, np.clip(v.nrm[:, 1] * 1.1 - .2, 0, .8)); mix(v, '#a8937c', np.clip(-v.nrm[:, 1], 0, .6)); v.col[~f] = keep[~f]; v.col[v.z > .275] = lin('#d86a6a')
    b = m.part('body', h=.041, mat='hair', col=FUR, k=.05, paint=fur)
    b.ellipsoid((0, .135, -.07), (.105, .11, .14), bone='hips'); b.ellipsoid((0, .115, .06), (.08, .08, .1), bone='hips'); b.capsule((0, .15, .13), (0, .115, .26), .07, .032, bone='head'); b.ellipsoid((.068, .225, .1), (.052, .058, .026), bone='head', mirror=True, rot=(-10, 20, -24), k=.01, mat='skin', col=PINK)
    [b.ellipsoid((x, .026, z), (.032, .028, .046), bone=n, mirror=True, mat='skin', col=PINK, k=0) for n, x, z in (('pawF*', .062, .115), ('pawB*', .085, -.06))]
    t = m.part('tail', h=.0315, mat='skin', col=PINK, k=.03); t.tube([(0, .11, -.18, .03), (0, .07, -.32, .026), (0, .06, -.48, .022)], bone='tail1', n=5); t.sphere((0, .065, -.42), .024, bone='tail2')
    e = m.part('eyes', h=.021, mat='glow', col='#ff3a24', bone='head', noAO=True); e.sphere((.048, .172, .195), .0165, mirror=True)
    g = m.part('teeth', h=.021, mat='bone', col='#f4e6bc', bone='head', noAO=True); g.box((0, .078, .255), (.018, .024, .012))
    return m
