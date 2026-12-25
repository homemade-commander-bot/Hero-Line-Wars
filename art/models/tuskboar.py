"""Tusk Boar - stood still long enough one spring for the moss to take, and a sapling after it. Wildlife, <= 1.8k verts."""
from sculpt import *

HIDE, DARK, SNOUT, MOSS, MOSSL, IVORY, LEAF = '#5a463d', '#241a19', '#b0705c', '#3f5f22', '#7d9a34', '#d8c596', '#6fa02e'

def make():
    B = {
        'root': (None, (0, 0, 0)), 'hips': ('root', (0, .52, -.36)), 'spine': ('hips', (0, .56, -.12)), 'chest': ('spine', (0, .56, .14)), 'head': ('chest', (0, .54, .46)), 'jaw': ('head', (0, .4, .6)), 'ear*': ('head', (.13, .66, .5)),
        'legFU*': ('chest', (.17, .42, .2)), 'legFL*': ('legFU*', (.18, .25, .16)), 'footF*': ('legFL*', (.18, .08, .19)), 'legU*': ('hips', (.15, .42, -.38)), 'legL*': ('legU*', (.165, .26, -.31)), 'foot*': ('legL*', (.165, .1, -.42)),
        'tail': ('hips', (0, .58, -.62)), 'sap': ('spine', (.02, .86, -.06)), 'sapB': ('sap', (.03, 1.06, -.07)),
    }
    m = Model('tuskboar', B, 1.0, bounds=((-.6, -.05, -.95), (.6, 1.45, 1.2)), info={'tip': {'head': [0, .55, 1.05]}, 'mouth': [0, .4, .95]})
    mix = lambda v, c, w: v.col.__setitem__(slice(None), v.col * (1 - w[:, None]) + lin(c) * w[:, None])
    def hide(v):
        mix(v, DARK, np.clip(-v.nrm[:, 1] * .8, 0, .7) + np.clip((.16 - v.y) * 6, 0, .3)); n = .5 + .5 * np.sin(v.x * 17 + 2 * np.sin(v.z * 7)) * np.sin(v.z * 15 + v.x * 5)
        g = np.clip((v.nrm[:, 1] - .42 + .3 * (n - .5)) * 5, 0, 1) * np.clip((v.y - .6) * 9, 0, 1) * (v.z < .42); mix(v, MOSS, g); mix(v, MOSSL, g * n * .8); v.mat[g > .5] = MAT_ID['leaf']
    b = m.part('body', h=.066, mat='fur', col=HIDE, k=.1, paint=hide, disp=('lump', .02, 6))
    b.ellipsoid((0, .56, .14), (.285, .32, .32), bone='chest'); b.ellipsoid((0, .74, .06), (.17, .16, .24), bone='chest'); b.ellipsoid((0, .54, -.13), (.265, .27, .26), bone='spine'); b.ellipsoid((0, .52, -.36), (.235, .25, .25), bone='hips')
    b.capsule((.17, .42, .2), (.18, .27, .16), .105, .072, bone='legFU*', mirror=True); b.capsule((.18, .26, .16), (.18, .05, .2), .072, .066, bone='legFL*', mirror=True, k=.03); b.capsule((.15, .42, -.38), (.165, .28, -.32), .125, .08, bone='legU*', mirror=True); b.capsule((.165, .26, -.32), (.165, .05, -.4), .072, .066, bone='legL*', mirror=True, k=.03)
    b.tube([(0, .6, -.58, .04), (0, .6, -.7, .036), (.02, .5, -.76, .045)], bone='tail', n=4, k=.02)
    # head: a wedge with a grievance
    def face(v): hd = v.mat == MAT_ID['fur']; keep = v.col.copy(); mix(v, DARK, np.clip(-v.nrm[:, 1] * .7, 0, .6)); mix(v, '#7a5e50', np.clip((v.z - .62) * 3, 0, .6)); v.col[(v.z > .9) & hd] = lin(SNOUT); v.col[(np.abs(np.abs(v.x) - .032) < .02) & (np.abs(v.y - .43) < .025) & (v.z > .93)] = lin('#1c0d0b'); v.col[~hd] = keep[~hd]; ey = hd & (np.abs(np.abs(v.x) - .115) < .05) & (np.abs(v.y - .6) < .04) & (v.z > .6); v.col[ey] *= .35
    H = m.part('head', h=.05, mat='fur', col=HIDE, k=.06, bone='head', paint=face)
    H.ellipsoid((0, .54, .5), (.19, .2, .2)); H.capsule((0, .5, .6), (0, .43, .9), .135, .088); H.cyl((0, .43, .955), .085, .024, rot=(84, 0, 0), k=.02); H.capsule((.05, .66, .64), (.15, .67, .56), .045, .04, mirror=True, k=.03)
    H.tube([(.13, .66, .48, .055), (.21, .75, .43, .045), (.26, .8, .36, .022)], flat=1.6, side=(.4, .2, .8), bone='ear*', mirror=True, n=4); H.capsule((0, .37, .62), (0, .33, .84), .075, .05, bone='jaw', k=.03)
    t = m.part('tusks', h=.0465, mat='horn', col=IVORY, bone='head', mirror=True, rigid=True, paint=lambda v: mix(v, '#8a6a3a', np.clip((.42 - v.y) * 6, 0, .7))); t.tube([(.075, .36, .8, .05), (.17, .35, .92, .05), (.245, .45, 1.02, .043), (.25, .6, 1.02, .03), (.2, .7, .97, .016)], n=10)
    e = m.part('eyes', h=.0235, mat='glow', col='#ff9a2a', bone='head', noAO=True); e.sphere((.118, .605, .655), .022, mirror=True)
    s = m.part('sapling', h=.041, mat='leaf', col=LEAF, k=.02, paint=lambda v: (lambda l: v.col.__setitem__(l, (v.col * (.65 + .55 * np.clip(v.nrm[:, 1] + .4, 0, 1))[:, None])[l]))(v.mat == MAT_ID['leaf'])); s.tube([(0, .8, -.05, .034), (.02, .94, -.06, .029), (.03, 1.08, -.07, .025)], n=4, bone='sap', mat='wood', col='#5a3d24', k=0)
    for x, y, z, r in ((.03, 1.17, -.07, .095), (-.09, 1.06, -.02, .062), (.14, 1.04, -.12, .066)): s.ellipsoid((x, y, z), (r, r * .8, r), bone='sapB')
    return m
