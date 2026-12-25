"""Gloomrat - lane vermin with a cave mushroom rooted in its back; the glow does the hunting, the rat does the eating. Wildlife, <= 1.3k verts."""
from sculpt import *

FUR, DARK, BELLY, PINK, CAP, GLOW = '#5d5046', '#241d1e', '#a08c74', '#b8705f', '#3b2a70', '#3dffd0'

def make():
    B = {
        'root': (None, (0, 0, 0)), 'hips': ('root', (0, .17, -.12)), 'chest': ('hips', (0, .17, .06)), 'head': ('chest', (0, .18, .19)), 'ear*': ('head', (.06, .24, .21)),
        'pawF*': ('root', (.085, .03, .15)), 'pawB*': ('root', (.12, .03, -.12)), 'tail1': ('hips', (0, .13, -.31)), 'tail2': ('tail1', (0, .07, -.48)), 'tail3': ('tail2', (0, .05, -.66)), 'shroom': ('hips', (0, .29, -.1)), 'cap': ('shroom', (0, .39, -.115)),
    }
    m = Model('gloomrat', B, .5, bounds=((-.35, -.03, -.95), (.35, .65, .5)))
    mix = lambda v, c, w: v.col.__setitem__(slice(None), v.col * (1 - w[:, None]) + lin(c) * w[:, None])
    def fur(v): mix(v, DARK, np.clip(v.nrm[:, 1] * .9 - .1, 0, .75)); mix(v, BELLY, np.clip(-v.nrm[:, 1] * 1.1 + (v.z > .2) * .25, 0, .8)); gl = np.exp(-((v.x / .16) ** 2 + ((v.z + .1) / .19) ** 2)) * np.clip(v.nrm[:, 1], 0, 1); mix(v, GLOW, gl * .35); v.em[:] += gl * .4
    b = m.part('body', h=.0445, mat='fur', col=FUR, k=.07, paint=fur, disp=('strands', .009, 13))
    b.ellipsoid((0, .175, -.13), (.175, .155, .2), bone='hips'); b.ellipsoid((0, .165, .08), (.13, .125, .15), bone='chest')
    [b.ellipsoid((x, .032, z), (.042, .032, .062), bone=n, mirror=True, mat='skin', col=PINK, k=0) for n, x, z in (('pawF*', .085, .17), ('pawB*', .125, -.1))]
    H = m.part('head', h=.0315, mat='fur', col=FUR, k=.035, bone='head', paint=lambda v: (fur(v), v.col.__setitem__((v.z > .415), lin('#d06a6a')), v.col.__setitem__(((np.abs(v.x) > .055) & (v.y > .235) & (v.nrm[:, 2] > .2)), lin(PINK))))
    H.ellipsoid((0, .185, .235), (.092, .085, .1)); H.capsule((0, .165, .3), (0, .15, .405), .056, .03); H.ellipsoid((.078, .28, .2), (.062, .066, .024), mirror=True, rot=(-14, 26, -24), bone='ear*', k=.01)
    t = m.part('tail', h=.0285, mat='skin', col=PINK, k=.03, paint=lambda v: v.col.__imul__((.8 + .35 * np.sin(v.z * 75))[:, None])); t.tube([(0, .14, -.29, .038), (0, .08, -.43, .029), (0, .045, -.56, .026), (0, .04, -.7, .022), (0, .06, -.84, .018)], bone='tail1', n=8); t.sphere((0, .055, -.54), .026, bone='tail2'); t.sphere((0, .045, -.74), .022, bone='tail3')
    e = m.part('eyes', h=.0195, mat='glow', col='#ffb43c', bone='head', noAO=True); e.sphere((.058, .205, .305), .0185, mirror=True)
    g = m.part('teeth', h=.019, mat='bone', col='#f0e2b8', bone='head', noAO=True); g.box((0, .112, .4), (.017, .024, .012))
    # mushrooms: dark violet caps, lamps underneath
    def cap(v):
        c = v.mat == MAT_ID['leaf']; r = np.hypot(v.x, v.z + .115); sp = c & (v.nrm[:, 1] > .1) & ((np.sin(np.arctan2(v.x, v.z + .115) * 4 + 1) * np.sin(r * 58 + 1.2)) > .35); under = v.nrm[:, 1] < -.05
        for s, k in ((sp, 1.5), (under, 1.9)): v.col[s] = lin(GLOW); v.em[s] = k
        rim = c & (np.abs(v.nrm[:, 1]) <= .3); v.em[rim & ~sp] += .5; mix(v, '#7a5ae0', np.where(rim, .6, 0))
    s = m.part('shrooms', h=.036, mat='leaf', col=CAP, k=.008, paint=cap); s.capsule((0, .27, -.1), (0, .39, -.115), .044, .036, bone='shroom', mat='skin', col='#c8d8b8')
    with s.group(): s.ellipsoid((0, .385, -.115), (.158, .115, .158), bone='cap'); s.plane((0, -1, 0), (0, .385, 0), op='clip', k=0)
    s.sphere((.125, .29, -.2), .052, bone='hips'); s.sphere((-.13, .275, -.05), .043, bone='hips')
    return m
