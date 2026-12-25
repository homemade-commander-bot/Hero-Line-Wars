"""The Gilded Grub - ate a dragon's hoard, regrets nothing. Treasure event, <= 3.5k verts.
Every ring has a base bone (s1..s5) and a crown-of-the-back bone (t1..t5): lowering the t bones lets the whole beast go flat when it deflates.
The treasure hangs off the root; the clips carry it on the back until it is time to let go."""
from sculpt import *

GOLD, DEEP, CREAM, BLUSH, COIN = '#e2a02c', '#7a3f12', '#e0b878', '#c86a48', '#ffc640'
RUBY, EMER, SAPH = '#c0142c', '#12a050', '#1c50d0'
SEG = [(.33, .265, .25, .15), (.1, .325, .3, .165), (-.15, .345, .315, .17), (-.4, .305, .275, .16), (-.61, .215, .2, .14)]  # z, half width, half height, half length

def make():
    B = {'root': (None, (0, 0, 0))}
    for i, (z, R, H, D) in enumerate(SEG): B[f's{i + 1}'] = ('root', (0, .1, z)); B[f't{i + 1}'] = (f's{i + 1}', (0, H * 1.5, z)); B[f'leg{i + 1}*'] = (f's{i + 1}', (R * .72, .09, z))
    B.update({'head': ('s1', (0, .34, .46)), 'headT': ('head', (0, .5, .56)), 'eye*': ('headT', (.085, .525, .73)), 'lid*': ('headT', (.085, .53, .7)), 'ant*': ('headT', (.07, .66, .56)),
        'crown': ('root', (.02, .6, .13)), 'goblet': ('root', (-.14, .62, -.12)), 'hoard': ('root', (.05, .62, -.2)), 'coinA': ('root', (.75, .05, .5)), 'coinB': ('root', (.75, .05, 0)), 'coinC': ('root', (.75, .05, -.5))})
    m = Model('grub', B, 1.05, bounds=((-.6, -.05, -.95), (.95, 1.3, 1.05)), info={'mouth': [0, .36, .82]})
    mix = lambda v, c, w: v.col.__setitem__(slice(None), v.col * (1 - w[:, None]) + lin(c) * w[:, None])

    def hide(v): mix(v, DEEP, np.clip(-v.cur * 1.5 - .1, 0, .8)); mix(v, CREAM, np.clip(-v.nrm[:, 1] * .8, 0, .7)); mix(v, '#fff0c0', np.clip(v.nrm[:, 1] - .72, 0, .3)); v.em[:] += .1
    b = m.part('body', h=.0685, mat='gold', col=GOLD, k=.05, paint=hide)
    for i, (z, R, H, D) in enumerate(SEG):
        b.ellipsoid((0, H * .8, z), (R, H * .8, D), bone=f's{i + 1}', mat='skin', col='#d09a4c', k=.03); b.ellipsoid((0, H * 1.22, z), (R * .93, H * .8, D), bone=f't{i + 1}', k=.06)
    b.cone((0, .17, -.77), .03, .1, .07, rot=(112, 0, 0), bone='s5', mat='skin', col='#d09a4c', k=.03)
    f = m.part('feet', h=.047, mat='skin', col='#8a4a20', mirror=True, rigid=True)
    for i, (z, R, H, D) in enumerate(SEG): f.capsule((R * .72, .1, z), (R * .92, .035, z + .02), .055, .047, bone=f'leg{i + 1}*')

    # the face of somebody who has never been told no
    def face(v):
        hide(v); mix(v, CREAM, np.clip((v.z - .66) * 7, 0, .75) * (v.y < .5)); bl = np.exp(-(((np.abs(v.x) - .165) / .06) ** 2 + ((v.y - .385) / .045) ** 2)) * (v.z > .6); mix(v, BLUSH, bl * .8)
        v.mat[(v.z > .69) & (v.y < .47)] = MAT_ID['skin']
    H = m.part('head', h=.0465, mat='gold', col=GOLD, k=.05, bone='head', paint=face)
    H.ellipsoid((0, .39, .58), (.225, .19, .19)); H.ellipsoid((0, .51, .57), (.19, .16, .16), bone='headT'); H.ellipsoid((.115, .365, .69), (.11, .085, .09), mirror=True, k=.03); H.ellipsoid((0, .3, .68), (.12, .06, .09), k=.03)
    e = m.part('eyes', h=.032, mat='eye', col='#efe6cf', bone='eye*', noAO=True, mirror=True); e.ellipsoid((.085, .53, .71), (.066, .068, .045))
    pu = m.part('pupils', h=.0185, mat='void', col='#1d0f05', noAO=True); pu.sphere((.1, .522, .752), .0225, bone='eye.L'); pu.sphere((-.07, .522, .752), .0225, bone='eye.R') # both slid to one side: looking down his nose at you
    ld = m.part('lids', h=.0315, mat='skin', col='#b8701c', bone='lid*', noAO=True, mirror=True)
    with ld.group(): ld.ellipsoid((.085, .532, .708), (.078, .079, .06)); ld.plane((0, -1, .12), (0, .542, .74), op='clip')
    def tooth(v): k = np.abs(v.x - .045) < .021; v.mat[k] = MAT_ID['gold']; v.col[k] = lin(COIN); v.em[k] = .3
    s = m.part('smirk', h=.0225, mat='void', col='#3a1208', bone='head', noAO=True, paint=tooth); s.tube([(-.095, .345, .768, .012), (-.02, .33, .79, .016), (.06, .347, .783, .017), (.135, .408, .73, .012)], n=8)
    a = m.part('antennae', h=.034, mat='gold', col=GOLD, bone='ant*', mirror=True); a.tube([(.07, .63, .57, .026), (.12, .76, .62, .023), (.2, .82, .69, .022)], n=5); a.sphere((.21, .83, .7), .042, mat='crystal', col=EMER)

    # what he is wearing: a crown sunk to the ears, a goblet, a small bank
    for i, (z, R, Hh, D) in enumerate(SEG[:4]): g = m.part(f'gem{i}', h=.043, mat='crystal', col=(RUBY, SAPH, EMER, RUBY)[i], bone=f's{i + 1}', mirror=True, rigid=True, em=.5); g.sphere((R * .97, Hh * 1.02, z), .05)
    cr = m.part('crown', h=.034, mat='gold', col=COIN, bone='crown', rigid=True, em=.15)
    with cr.group(): cr.cone((.02, .66, .13), .092, .118, .055); cr.cone((.02, .7, .13), .06, .086, .075, op='sub')
    cr.ring((.02, .725, .13), .108, 5, lambda q, d: cr.cone(q, .035, .006, .05)); cr.sphere((.02, .66, .235), .032, mat='crystal', col=RUBY)
    gb = m.part('goblet', h=.0365, mat='gold', col=COIN, bone='goblet', rigid=True, em=.15); gb.capsule((-.14, .6, -.12), (-.14, .74, -.12), .026); gb.cone((-.14, .81, -.12), .05, .085, .062); gb.sphere((-.14, .885, -.12), .068, op='sub'); gb.cyl((-.14, .825, -.12), .075, .014, mat='flesh', col='#6a0f24')
    c1, c2 = (m.part('coins' + n, h=.0395, mat='gold', col=COIN, bone='hoard', rigid=True, em=.25) for n in 'AB')
    c1.ellipsoid((.05, .59, -.23), (.19, .1, .19), col='#d08a1c'); r = np.random.RandomState(4)
    for i in range(9): q = i * 2.4; u = .07 + .125 * (i / 9) ** .6; (c1, c2)[i % 2].cyl((.05 + u * np.cos(q), .7 - u * .42, -.23 + u * np.sin(q)), .07, .023, rot=(38 * np.sin(q) + r.randn() * 12, 0, -38 * np.cos(q) + r.randn() * 12), rnd=.004)
    for n, z in (('coinA', .5), ('coinB', 0), ('coinC', -.5)): c1.cyl((.75, .05, z), .066, .023, bone=n, rnd=.004)
    return m
