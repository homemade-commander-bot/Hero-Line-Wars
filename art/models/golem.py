"""Stone Golem - field stones that got up one night. Something green holds them; a bird has not noticed."""
from sculpt import *
from necro import Lean

ST, ST2, ST3, MOSS, RUNE = '#77736a', '#8b8474', '#5d5b5a', '#55722c', '#4cff7a'


def rock(v):
    n = np.sin(v.x * 9 + 2 * np.sin(v.z * 7)) * np.sin(v.y * 8 + v.z * 4 + np.sin(v.x * 5))
    v.col[:] *= (.8 + .3 * np.sin(v.x * 17 + v.y * 5) * np.sin(v.z * 13 - v.y * 11) + .08)[:, None]
    w = np.clip((v.nrm[:, 1] - .35) * 1.8 + n * .7 - .2, 0, .95); v.col[:] = v.col * (1 - w[:, None]) + lin(MOSS) * w[:, None]
    v.col[:] *= (.7 + .3 * np.clip(v.nrm[:, 1] + .8, 0, 1))[:, None]


class Whole(float):
    """a part spacing that keeps its buried faces: the builder drops them past h * 1.2, and a golem comes apart"""
    def __mul__(s, o): return 1e9 if o == 1.2 else float(s) * o
    def __truediv__(s, o): return Whole(float(s) / o)


def make():
    B = {
        'root': (None, (0, 0, 0)), 'hips': ('root', (0, 1.02, 0)), 'spine': ('hips', (0, 1.22, 0)), 'chest': ('spine', (0, 1.55, 0)),
        'neck': ('chest', (0, 1.95, .34)), 'head': ('neck', (0, 2.0, .44)), 'jaw': ('head', (0, 1.93, .5)),
        'rockL': ('chest', (.36, 2.28, -.18)), 'rockR': ('chest', (-.34, 2.24, -.2)), 'nest': ('chest', (.1, 2.55, -.12)),
        'clav*': ('chest', (.34, 2.0, 0)), 'armU*': ('clav*', (.82, 2.04, 0)), 'armL*': ('armU*', (1.05, 1.55, .02)), 'hand*': ('armL*', (1.2, 1.05, .1)),
        'legU*': ('hips', (.3, .95, 0)), 'legL*': ('legU*', (.38, .58, .03)), 'foot*': ('legL*', (.42, .2, 0)),
        'rag': ('chest', (0, 1.86, .62)), 'rag2': ('rag', (.04, 1.62, .72)),
    }
    m = Lean('golem', B, 2.9, bounds=((-1.75, -.1, -1.0), (1.85, 3.15, 1.35)), info={'tip': {'hand.L': [1.3, .65, .3]}, 'mouth': [0, 1.93, .68]})
    m.budget = 6900; m.keep = {'face': 2.2, 'eyes': 2.0, 'brows': 2.0, 'rag': 1.3, 'nest': 1.2, 'eggs': 1.5, 'caps': 1.3}

    def stone(name, bone, shapes, col=ST, h=.052):
        p = m.part(name, h=h, mat='stone', col=col, bone=bone, rigid=True, paint=rock, disp=('chisel', .035, 4.2))
        for c, r, rot in shapes: p.box(c, r, rot=rot, rnd=min(r) * .6)
        p.h = Whole(h)
        return p

    stone('chestS', 'chest', [((0, 1.72, .02), (.54, .36, .38), (4, 6, -3)), ((.3, 2.02, -.08), (.34, .27, .33), (0, 20, 14)), ((-.3, 2.0, -.06), (.33, .26, .33), (6, -18, -16)), ((0, 2.14, -.26), (.4, .34, .3), (-18, 8, 5))], h=.064)
    stone('rockLs', 'rockL', [((.44, 2.34, -.2), (.24, .2, .23), (10, 30, 24))], col=ST2)
    stone('rockRs', 'rockR', [((-.4, 2.28, -.24), (.22, .18, .2), (-12, -25, -30))], col=ST2)
    stone('belly', 'spine', [((0, 1.3, .03), (.32, .17, .25), (0, -12, 4))], col=ST3)
    stone('pelvis', 'hips', [((0, 1.02, 0), (.38, .17, .27), (0, 8, -3))], col=ST)
    for s, sd in ((1, 'L'), (-1, 'R')):
        stone('thigh' + sd, 'legU.' + sd, [((s * .34, .76, .01), (.19, .2, .2), (3, 14 * s, 8 * s))], col=ST2)
        stone('shin' + sd, 'legL.' + sd, [((s * .41, .41, .04), (.22, .19, .23), (-6, -10 * s, 4 * s))], col=ST)
        stone('foot' + sd, 'foot.' + sd, [((s * .43, .13, .08), (.27, .135, .36), (0, 10 * s, 0)), ((s * .47, .1, .42), (.14, .09, .11), (0, 24 * s, 0))], col=ST3)
        stone('shoulder' + sd, 'armU.' + sd, [((s * .86, 2.08, 0), (.31, .28, .31), (8, 12 * s, -22 * s))], col=ST2 if s > 0 else ST, h=.06)
        stone('upper' + sd, 'armU.' + sd, [((s * 1.0, 1.72, .01), (.17, .21, .18), (0, 20 * s, 24 * s))], col=ST3)
    # left: the boulder fist
    stone('foreL', 'armL.L', [((1.13, 1.34, .06), (.22, .24, .23), (-6, 15, 24))], col=ST)
    fist = stone('fist', 'hand.L', [((1.3, .77, .2), (.41, .36, .4), (10, 20, 12))], col=ST2, h=.062)
    for i in range(3): fist.box((1.12 + i * .19, .66 - .02 * i, .55), (.092, .15, .12), rot=(14, 6, 6), rnd=.07)
    fist.box((.96, .83, .42), (.1, .13, .13), rot=(0, 20, 30), rnd=.07)
    # right: a broken temple pillar, fluted, snapped off at the business end
    def pil(v):
        a = np.arctan2(v.z - .12, v.x + 1.2); rock(v); v.col[:] *= (.8 + .28 * np.clip(np.cos(a * 8) * 3 + 1, 0, 1))[:, None]
    pl = m.part('pillar', h=.047, mat='stone', col='#c2b89c', bone='armL.R', rigid=True, paint=pil, disp=('chisel', .012, 6))
    A, C = np.array([-1.0, 1.62, 0]), np.array([-1.36, .52, .24]); d = (C - A) / np.linalg.norm(C - A)
    with pl.group():
        pl.capsule(A, C, .235, .235)
        for q, r in ((C + d * .25 + (.16, 0, .1), .27), (C + d * .24 + (-.2, 0, -.08), .2), (C + d * .14 + (.0, 0, -.24), .15)): pl.sphere(q, r, op='sub')
    for u, h_, r in ((.05, .075, .3), (.19, .035, .27)): pl.box(A + (C - A) * u, (r, h_, r), rot=(-11, 0, -18), rnd=.025)
    for u, r in ((.78, .285),):
        a, b = A + (C - A) * u, A + (C - A) * (u + .07); pl.capsule(a, b, r - .02, r - .02)
    stone('pchip', 'hand.R', [((-1.42, .42, .34), (.07, .12, .07), (20, 10, 25))], col='#b0a68e', h=.04)

    # green rune light packed into every joint
    def pulse(v): v.em[:] = 1.6 + .8 * np.sin(v.x * 23) * np.sin(v.y * 19 + v.z * 11)
    def light(name, bone, c, r): m.part(name, h=.055, mat='glow', col=RUNE, bone=bone, rigid=True, noAO=True, paint=pulse).ellipsoid(c, r)
    light('lw', 'spine', (0, 1.17, .02), (.23, .14, .18)); light('lc', 'chest', (0, 1.45, .06), (.3, .1, .24)); light('ln', 'chest', (0, 1.94, .2), (.27, .14, .2))
    for s, sd in ((1, 'L'), (-1, 'R')):
        light('ls' + sd, 'clav.' + sd, (s * .6, 1.98, 0), (.14, .15, .16)); light('le' + sd, 'armL.' + sd, (s * 1.05, 1.54, .02 if s > 0 else .1), (.14, .14, .14) if s > 0 else (.11, .11, .16))
        light('lh' + sd, 'legU.' + sd, (s * .3, .93, 0), (.14, .11, .14)); light('lk' + sd, 'legL.' + sd, (s * .38, .58, .03), (.14, .09, .14)); light('la' + sd, 'foot.' + sd, (s * .42, .26, .02), (.14, .08, .14))
    light('lwr', 'hand.L', (1.2, 1.07, .12), (.17, .12, .17))
    # carved runes on chest and shoulder
    rn = m.part('runes', h=.02, mat='glow', col=RUNE, bone='chest', rigid=True, noAO=True)
    for a, b in (((-.2, 1.72, .42), (-.07, 1.58, .43)), ((-.07, 1.58, .43), (.05, 1.7, .43)), ((.05, 1.7, .43), (.19, 1.55, .42)), ((.0, 1.53, .42), (.06, 1.64, .44))): rn.capsule(a, b, .026, .026)

    # the tiny frowning face, low between the shoulders
    face = stone('face', 'head', [((0, 2.04, .47), (.215, .19, .17), (8, 0, 0))], col='#9a9484', h=.033)
    face.box((0, 2.02, .65), (.04, .06, .04), rnd=.03)
    face.ellipsoid((.085, 2.075, .65), (.06, .045, .05), mirror=True, op='sub', k=.01)
    br = m.part('brows', h=.026, mat='stone', col=ST3, bone='head', rigid=True, mirror=True, paint=rock); br.capsule((.025, 2.11, .665), (.17, 2.165, .62), .04, .033)
    ey = m.part('eyes', h=.015, mat='glow', col='#b6ff8a', bone='head', rigid=True, noAO=True); ey.ellipsoid((.083, 2.075, .625), (.035, .028, .025), mirror=True)
    mo = m.part('mouth', h=.018, mat='void', col='#141810', bone='jaw', rigid=True, noAO=True)
    mo.tube([(-.1, 1.915, .66, .018), (-.05, 1.95, .685, .022), (0, 1.958, .69, .022), (.05, 1.95, .685, .022), (.1, 1.915, .66, .018)], n=8)
    stone('chin', 'jaw', [((0, 1.87, .53), (.17, .065, .11), (0, 0, 0))], col=ST3, h=.033)

    # the rag: somebody tied it round the neck
    rg = m.part('rag', h=.038, mat='team', col='#d0d0d0', bone='rag', rigid=True, disp=('lump', .012, 7), paint=lambda v: v.col.__imul__((.75 + .25 * np.clip((v.y - 1.4) * 2.5, 0, 1))[:, None]))
    rg.tube([(-.33, 2.14, .3, .055), (-.27, 1.95, .55, .075), (-.08, 1.83, .66, .09), (.1, 1.83, .66, .09), (.28, 1.95, .55, .075), (.33, 2.14, .3, .055)], n=18, bone='chest')
    rg.sphere((.03, 1.8, .69), .105)
    rg.extrude([(-.1, .02), (.06, .02), (-.02, -.32), (-.1, -.24), (-.19, -.36)], .025, at=(0, 1.77, .72), rot=(-6, 0, 0))
    rg.extrude([(.0, .02), (.13, .0), (.24, -.42), (.13, -.34), (.06, -.46)], .025, at=(.0, 1.75, .74), rot=(-10, 0, 0), bone='rag2')

    # tenants: a nest and mushrooms
    ns = m.part('nest', h=.028, mat='wood', col='#9a7440', bone='nest', rigid=True, disp=('strands', .02, 16))
    C = np.array([.1, 2.55, -.12])
    ns.ellipsoid(C - (0, .03, 0), (.19, .07, .19))
    for i, (r, y) in enumerate(((.2, .0), (.22, .055), (.18, .09))): ns.torus(C + (0, y, 0), r, .036, rot=((i - 1) * 7, i * 40, (i % 2) * 8 - 4))
    for i in range(6):
        a = i * 1.1; p0 = C + (.21 * np.cos(a), .03, .21 * np.sin(a)); ns.capsule(p0, p0 + (-.17 * np.sin(a), .06, .17 * np.cos(a)), .018, .01)
    eg = m.part('eggs', h=.022, mat='bone', col='#bfe0dc', bone='nest', rigid=True); [eg.ellipsoid(C + d, (.055, .072, .055)) for d in ((-.06, .09, .02), (.06, .085, .05), (.02, .09, -.07))]
    st = m.part('stalks', h=.025, mat='bone', col='#cdbf9c', bone='chest', rigid=True); cp = m.part('caps', h=.027, mat='leather', col='#a83c28', bone='chest', rigid=True, paint=lambda v: v.col.__setitem__(np.sin(v.x * 60) * np.sin(v.z * 55) > .45, lin('#e8d8b0')))
    for x, y, z, r, bn in ((-.3, 2.3, .08, .12, 'chest'), (-.46, 2.22, .14, .075, 'chest'), (-.17, 2.36, -.06, .07, 'chest'), (.92, 2.4, -.08, .1, 'armU.L'), (.77, 2.38, .12, .065, 'armU.L')):
        st.capsule((x, y - .08, z), (x, y + r * .9, z), r * .3, r * .24, bone=bn); cp.ellipsoid((x, y + r, z), (r, r * .6, r), bone=bn)
    return m
