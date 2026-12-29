"""Frost Revenant - went through the ice in full plate and walked back along the lake bed. The cape never thawed, and neither did he: under the broken helm is still the face he drowned with."""
from sculpt import *
from extra import nz, unit, rim, rope, sleeve
from human import Head, Hand, gauntlet, forged, facets, ribbon
from ogre import slim, mill, lathe, horn, put, facing, outward, tint
from goblin import brick
from skeleton import sheet

PLATE, DEEP, FROST, ICE, GLOW, ICEWHITE, RUST = '#8fb0dc', '#24364f', '#b9d8e6', '#2c7fb0', '#9feaff', '#e4fbff', '#5a4038'
HC, HK = np.array([0, 1.885, .062]), 1.62
ROOTS = np.array([(.43, 1.72, -.02), (.52, 1.68, .06), (.35, 1.72, -.15), (.1, 2.03, -.03), (.16, 1.9, .1), (.66, 1.22, -.05)])                      # where the ice came in: frost spreads from here


def crystal(m, a, b, r, bone, k=6, turn=0., tip=.3, skew=.3, waist=0., name='ice', pale=1.):
    """one splinter of clear ice: flat faces, hard edges, a point that sits off its middle"""
    a, b = np.asarray(a, float), np.asarray(b, float); d = unit(b - a); L = np.linalg.norm(b - a); x = unit(np.cross(d, [.2, .1, 1.])); z = np.cross(x, d); i = np.arange(k); w = np.radians(turn) + i * 2 * np.pi / k + .24 * np.sin(i * 2.4 + turn); j = np.sin(i * 1.9 + turn * .7 + L * 20)
    ring = lambda u, q: [a + d * L * h + (x * np.cos(t) + z * np.sin(t)) * r * q for h, t in zip(np.broadcast_to(u, k), w)]; R = [ring(-.12, .86)] + ([ring(.34 + .06 * j, 1.04)] if waist else []) + [ring(1 - tip * (1 + .34 * j), .74 if waist else .8)]; top = b + (x * np.cos(turn) + z * np.sin(turn)) * r * skew
    V, T = outward(*facets([(p[c], p[(c + 1) % k], q[(c + 1) % k], q[c]) for p, q in zip(R, R[1:]) for c in range(k)] + [(R[-1][c], R[-1][(c + 1) % k], top) for c in range(k)]))
    def clear(v): u = (v.pos - a) @ d / L; tint(v, .75 - u * 1.9, '#123c62'); tint(v, (u - .45) * 1.5 * pale, '#a4e2f7'); v.ao[:] = np.maximum(v.ao, .62); v.cur[:] = 0
    return m.mesh(name, V, T, ICE, 'crystal', bone, clear, cull=None)


def icicle(m, a, L, r, bone, d=(0, -1, .05), col='#8fd3ec'):
    a = np.asarray(a, float); d = unit(d); return m.mesh('icicle', *horn([a - d * L * .12, a + d * L * .4, a + d * L], [r, r * .72, r * .08], 4, 1.1, (.3, .2, 1)), col, 'crystal', bone, lambda v: (tint(v, .6 + (a[1] - v.y) * -3, ICE), v.ao.__setitem__(slice(None), 1)), cull=None)


ALMOND = [(1.45, 72.45), (2.0, 73.05), (2.9, 73.5), (3.9, 73.6), (4.85, 73.35), (4.1, 72.7), (3.1, 72.3), (2.1, 72.15)]                         # the opening of an eye on the face map, inner corner first
def lamp(m, hd, core, rim, deep, stream=None, tall=1.):
    """cold light in the shape of the eye instead of an eyeball, and what streams from the outer corners (the banner wraith has it too). Each light is the front of a long wedge that ends `deep` in the head:
    a mere speck would be the first thing the light versions of the model throw away"""
    cold = lambda v: v.ao.__setitem__(slice(None), 1); n = len(ALMOND)
    for (c, r), s in zip(hd.eyes, (1, -1)):
        R = np.array([hd.at(s * x, 72.85 + (y - 72.85) * tall, .0025) for x, y in ALMOND]); mid = R.mean(0) + [0, 0, r * .30]; V = [mid] + [mid + (q - mid) * .55 + [0, 0, r * .07] for q in R] + list(R) + [np.array(deep) * [s, 1, 1]]
        T = [(0, 1 + i, 1 + (i + 1) % n) for i in range(n)] + [t for i in range(n) for t in ((1 + i, 1 + n + i, 1 + (i + 1) % n), (1 + (i + 1) % n, 1 + n + i, 1 + n + (i + 1) % n), (1 + n + (i + 1) % n, 1 + n + i, 1 + 2 * n))]
        V, T = outward(np.array(V), np.array(T)); m.mesh('eyes', V, T, np.array([lin('#ffffff')] + [lin(core)] * n + [lin(rim)] * (n + 1)), 'glow', 'head', cold, cull=None)
        if stream: a = hd.at(s * 4.7, 73.3, .002); h = hd.HK / 1.62; m.mesh('eyes', *horn([a - np.array([s * .012, .003, -.002]) * h, a + np.array([s * .02, .018, -.002]) * h, a + np.array([s * .044, .05, -.028]) * h], np.array([.0075, .0055, .0006]) * h, 4, 1.2), stream, 'glow', 'head', cold, cull=None)


def plate(v):  # drowned steel: blue and dark, rust in the seams, hoar frost on what faces the sky
    up = v.nrm[:, 1]; n = nz(v, 8); v.col[:] *= (.74 + .5 * n)[:, None] * [.78, 1., 1.42]; q = np.clip(.45 - up, 0, 1)[:, None] * .8; v.col[:] *= 1 - q + np.array([.6, 1., 1.7]) * q       # it mirrors a brown earth, so it has to be bluer than it looks
    tint(v, np.clip(-up * .5, 0, .6) + np.clip(.6 - v.y, 0, 1) * .4, DEEP); tint(v, np.clip(nz(v, 13, 3) * 2.4 - 1.65, 0, .6) * (up < .2), RUST); tint(v, np.clip(.6 - v.ao, 0, .5) * 1.5, '#0e1826'); tint(v, np.clip(v.cur * 1.4 - .1, 0, .6), '#a9c4de')
    p = np.column_stack([v.x, v.y, v.z]); near = np.clip(1.35 - np.min([np.linalg.norm(p - c, axis=1) for c in ROOTS], 0) / .13, 0, 1); f = np.clip((up - .86 + .9 * (nz(v, 9, 5) - .5)) * 3 + near * 1.3 * (.35 + nz(v, 6)), 0, 1); tint(v, f, '#a8cbdc'); v.mat[f > .5] = MAT_ID['skin']


def make():
    B = {
        'root': (None, (0, 0, 0)), 'hips': ('root', (0, 1.0, 0)), 'spine': ('hips', (0, 1.14, 0)), 'chest': ('spine', (0, 1.32, -.01)), 'neck': ('chest', (0, 1.64, .02)), 'head': ('neck', (0, 1.72, .05)),
        'clav*': ('chest', (.12, 1.58, 0)), 'armU*': ('clav*', (.36, 1.57, -.01)), 'armL*': ('armU*', (.57, 1.26, 0)), 'hand*': ('armL*', (.75, .96, .08)), 'blade': ('hand.R', (-.79, .88, .12)),
        'legU*': ('hips', (.17, .96, 0)), 'legL*': ('legU*', (.23, .53, .04)), 'foot*': ('legL*', (.25, .12, -.02)),
        'cape1': ('chest', (0, 1.56, -.2)), 'cape2': ('cape1', (0, 1.14, -.42)), 'cape3': ('cape2', (0, .72, -.66)), 'tab1': ('hips', (0, 1.02, .22)), 'tab2': ('tab1', (0, .72, .3)),
    }
    m = Model('revenant', B, 2.25, bounds=((-1.3, -.1, -1.35), (1.2, 2.6, 2.2)), info={'tip': {'blade': [-.79, .88, 1.95]}, 'mouth': [0, 1.72, .28]})
    S = dict(mat='steel', col=PLATE, rigid=True, paint=plate); D = dict(disp=('dents', .006, 6)); M = dict(mirror=True)

    # ---------------------------------------------------------------- plate, one mesh per limb segment so he can come apart
    t = m.part('torso', h=.016, bone='chest', k=0, **S)
    with t.group():                                                                          # breastplate: a keel down the middle
        t.ellipsoid((0, 1.43, -.02), (.335, .3, .225), **D); t.ellipsoid((.135, 1.475, .08), (.17, .15, .135), k=.05, **M); t.tube([(0, 1.64, .15, .02), (0, 1.5, .218, .034), (0, 1.34, .225, .036), (0, 1.18, .2, .03)], k=.05, n=12)
        t.plane((0, 1, -.2), (0, 1.66, 0), op='clip', k=.008); t.plane((0, -1, 0), (0, 1.2, 0), op='clip', k=.008); t.ellipsoid((.395, 1.5, -.01), (.1, .18, .15), op='sub', k=.012, **M)
    with t.group():                                                                          # a second plate riveted over it, pointed in the middle
        t.ellipsoid((0, 1.405, -.02), (.352, .31, .245)); t.tube([(0, 1.44, .222, .036), (0, 1.32, .25, .038), (0, 1.18, .222, .032)], k=.05, n=9); [t.plane((s * .62, 1, 0), (0, 1.445, 0), op='clip') for s in (1, -1)]; t.plane((0, -1, 0), (0, 1.195, 0), op='clip', k=.006)
    t.cone((0, 1.655, 0), .225, .168, .055, ez=.95, rnd=.01); t.torus((0, 1.71, 0), .166, .016, ez=.95)
    w = m.part('waist', h=.017, bone='spine', k=0, **S)
    for y, r, bn in ((1.165, .262, 'spine'), (1.095, .287, 'hips'), (1.022, .31, 'hips')): w.cone((0, y, 0), r + .024, r - .004, .046, ez=.83, rnd=.01, bone=bn)
    pv = m.part('mail', h=.03, mat='scale', col='#33445a', bone='hips', k=.03, rigid=True, paint=lambda v: tint(v, .62 - v.ao, '#0c1420')); pv.ellipsoid((0, .93, 0), (.262, .15, .205)); pv.capsule((0, 1.62, .02), (0, 1.76, .04), .135, .125, bone='neck', k=0)
    a = m.part('armUp', h=.017, bone='armU*', k=0, **S, **M); sleeve(a, (.4, 1.52, -.01), (.545, 1.30, 0), .116, .1); a.torus((.545, 1.3, 0), .096, .014, rot=(0, 0, 34))
    pa = m.part('pauldrons', h=.0165, k=0, **S)
    for s_, lames in ((1, (0, 1, 2)), (-1, (2,))):                                           # three lames with rolled edges; under the mantle one is enough
        N = unit((.42 * s_, -1, 0)); st = np.array([s_ * .038, -.072, 0]); rt = (0, 0, -28 * s_)
        for i in lames:
            c = np.array([s_ * .395, 1.615, -.01]) + st * i * .8; r = np.array([.228, .185, .252]) - .013 * i; lo = np.array([s_ * .4, 1.575, -.01]) + st * i; bn = 'clav.L' if s_ > 0 else 'clav.R'
            with pa.group():
                pa.ellipsoid(c, r, rot=rt, bone=bn, **D); pa.plane(N, lo, op='clip')
                if i: pa.plane(-N, lo - st * 1.3, op='clip')
            rope(pa, rim(c, r, N, lo - N * .006, rt, N=26), .0125, bone=bn)
    f = m.part('armLow', h=.0165, bone='armL*', k=0, **S, **M); f.ellipsoid((.572, 1.258, -.022), (.112, .104, .112)); f.ellipsoid((.655, 1.292, -.035), (.028, .11, .1), rot=(0, 0, 34), k=.025); f.tube([(.60, 1.34, -.11, .012), (.60, 1.275, -.135, .022), (.61, 1.2, -.11, .012)], k=.02, n=7)
    with f.group(): sleeve(f, (.6, 1.2, .012), (.722, 1.0, .07), .108, .076); f.tube([(.655, 1.2, -.075, .012), (.745, 1.04, -.01, .018)], k=.025, n=5)
    u = m.part('legUp', h=.0175, bone='legU*', k=0, **S, **M); u.capsule((.178, .93, 0), (.228, .58, .035), .158, .116); u.cone((.224, .635, .04), .146, .132, .026, rnd=.008)
    l = m.part('legLow', h=.0165, bone='legL*', k=0, **S, **M); l.ellipsoid((.232, .548, .075), (.118, .105, .108)); l.ellipsoid((.335, .55, .045), (.03, .1, .102), k=.02); l.tube([(.232, .63, .15, .012), (.232, .55, .188, .024), (.232, .47, .15, .012)], k=.03, n=7); l.cone((.236, .455, .03), .124, .134, .024, rnd=.008)
    with l.group(): l.capsule((.236, .46, .03), (.25, .17, -.02), .115, .08); l.ellipsoid((.243, .36, -.045), (.095, .13, .092), k=.04); l.capsule((.237, .45, .12), (.25, .19, .052), .03, .02, k=.05)
    l.cone((.25, .162, -.014), .116, .094, .036, rnd=.008)
    b = m.part('sabatons', h=.0155, bone='foot*', k=0, **S, **M)
    with b.group():
        b.ellipsoid((.25, .08, -.05), (.08, .095, .09)); [b.ellipsoid((.252 + (z - .05) * .12, .026, z), (w_, h_, l_), rot=(-8, 6, 0)) for z, w_, h_, l_ in ((.045, .096, .122, .085), (.12, .1, .1, .076), (.188, .094, .079, .07), (.255, .074, .058, .1))]; b.plane((0, -1, 0), (0, 0, 0), op='clip')
    forged(m, 'tassets', [(-.1, .13), (.118, .13), (.112, -.04), (.01, -.16), (-.095, -.05)], set(), .015, .014, (.222, .862, .172), rotm((-9, 34, 5)), 'legU*', PLATE, mirror=True, paint=plate)

    # ---------------------------------------------------------------- the face he drowned with: hollow, blue, and very much awake
    def starve(V, b):
        V = V.copy(); x, y, z = np.abs(b[:, 0]), b[:, 1], b[:, 2]; fr = np.clip((z - 4) / 5, 0, 1); g = lambda cx, cy, rx, ry: np.exp(-(((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2))
        V[:, 2] += fr * (.19 * g(2.5, 75.1, 2.6, .95) + .08 * g(0, 74.7, 1.3, 1.0)); V[:, 1] -= fr * (.10 * g(1.5, 74.7, 1.7, 1.1) - .03 * g(4.6, 75, 1.4, 1))    # a brow that presses down on the eyes
        V[:, 2] -= fr * (.26 * g(4.4, 67.9, 1.5, 1.9) + .10 * g(3.2, 71.6, 1.7, .7)); V[:, 0] *= 1 - .13 * fr * g(5.4, 67.6, 1.8, 2.4); V[:, 2] += fr * .15 * g(4.6, 70.6, 1.5, .7); return V     # sunken cheeks under sharp bones
    def dead(v):
        g = lambda cx, cy, rx, ry: np.exp(-(((np.abs(v.bx) - cx) / rx) ** 2 + ((v.by - cy) / ry) ** 2)) * (v.bz > 5)
        tint(v, .95 * g(3.0, 72.9, 2.1, 1.5), '#0b1a2b'); tint(v, .75 * g(4.7, 67.9, 1.5, 2.2), '#27455c'); tint(v, .8 * g(0, 68.9, 1.2, .8), '#1b2b40'); tint(v, .45 * np.clip(nz(v, 34) * 2.4 - 1.4, 0, 1), '#3f6078'); tint(v, v.lips * .8, '#1f3246')
        k = np.clip(1.34 - np.abs(v.eyes - 1.16) / .16, 0, 1) * (v.bz > 9.5); tint(v, k * .8, '#2f93c0'); v.em[:] += k * .5; tint(v, np.clip((v.nrm[:, 1] - .3) * 2.2, 0, .9) * (v.eyes > 1.7) * (v.lips < .1), '#c2e2f0')     # light from inside, frost on every ledge
    hd = Head(m, HC, HK, {'male': 1, 'old': .85, 'weight': 0, 'muscle': .35, 'cheek-bones-incr': 1, 'head-fat-decr': .8, 'chin-jaw-drop-incr': .3, 'chin-width-incr': .4, 'nose-hump-incr': .9, 'nose-scale-vert-incr': .3, 'nose-point-down': .5, 'eye-scale-incr': 1, 'x-eye-left-opened-up': 1, 'x-eye-right-opened-up': 1, 'eyebrows-angle-down': 1, 'x-mouth-open': .6, 'x-mouth-upward-retraction': .5, 'x-mouth-retraction': .5, 'mouth-angles-down': .7},
              skin='#7eb2cf', lip='#2c465c', blush='#58809a', shade='#1c3348', liner=.9, warp=starve, paint=dead, noeyes=True, teeth=True, neck=False, keep=lambda c: (c[:, 2] > 3) & (c[:, 1] < 78.5) & (np.abs(c[:, 0]) < 6.9))
    slim(hd.face, 1050)
    for q in m.meshes:
        if q.name.startswith('teeth'): q.col[:] = lin('#c3d2cc'); slim(q, 60, front=(HC + [0, 0, .07], (0, 0, 1)))
    lamp(m, hd, ICEWHITE, GLOW, (.03, 1.94, -.13), GLOW)
    # brows, moustache and beard in one frozen mass, combed by the current; icicles where it dripped
    def rimed(v): n = nz(v, 38); v.col[:] *= (.76 + .4 * n)[:, None]; tint(v, np.clip(.62 - v.ao, 0, .6) * 1.3, '#2f5670'); tint(v, np.clip(v.cur * 1.5, 0, .5), '#d8f0fb'); tint(v, (1.68 - v.y) * 5 * (.5 + .5 * n), '#c4e6f5')
    bd = m.part('beard', h=.0085, mat='hair', col='#7fb4d0', bone='head', k=.011, disp=('strands', .0035, 42), paint=rimed); dn = lambda dx, dz: unit((dx, -1, dz))
    for s in (1, -1):
        for x, y, dx, L, w_ in ((.75, 63.3, .05, .215, .030), (2.35, 63.4, .14, .18, .029), (3.9, 64.6, .22, .145, .027), (5.15, 66.6, .26, .115, .021)): p, n_ = hd.at(s * x, y, 0, True); d_ = dn(s * dx, .16); bd.tube([(*(p - n_ * .008), w_ * .8), (*(p + n_ * .012 + d_ * L * .3), w_), (*(p + n_ * .013 + d_ * L * .66), w_ * .68), (*(p + n_ * .004 + d_ * L), .004)], n=10)
        q = [hd.at(s * x, y, l_) for x, y, l_ in ((.15, 67.75, .008), (1.5, 67.55, .017), (2.9, 66.5, .018), (3.7, 64.7, .022))]; bd.tube([(*p, r) for p, r in zip(q + [q[-1] + [s * .012, -.055, .006]], (.012, .0175, .0165, .012, .003))], n=14, k=.004)
        bd.tube([(*hd.at(s * x, y, l_), r) for x, y, l_, r in ((.75, 74.15, .002, .0075), (1.9, 74.75, .006, .0115), (3.4, 75.65, .006, .0105), (5.1, 76.3, .002, .004))], n=10, k=0)
    for x, y, z, L, r in ((-.055, 1.545, .262, .12, .015), (.03, 1.51, .272, .13, .016), (.095, 1.56, .25, .09, .012)): icicle(m, (x, y, z), L, r, 'head')

    # ---------------------------------------------------------------- an open helm. The lake kept the visor and a good part of the left cheek
    KH = 1.075; E = lambda x, y, z=0.: np.array([x * KH, 1.7 + (y - 1.7) * KH, .05 + (z - .05) * KH]); fl = lambda P: [tuple(E(*q)[:2]) for q in P]
    def bowl(v): plate(v); q = np.clip(-((v.pos - E(0, 1.86, .03)) * [1, .4, 1] * v.nrm).sum(1) * 14, 0, 1); tint(v, q, '#0d1622'); v.mat[q > .5] = MAT_ID['skin']
    h = m.part('helm', h=.0125, bone='head', k=0, **{**S, 'paint': bowl})
    with h.group():
        with h.group(shell=.022): h.ellipsoid(E(0, 1.905, .03), np.array([.192, .21, .213]) * KH, **D); h.cone(E(0, 1.795, .02), .186 * KH, .194 * KH, .105 * KH, ez=1.09, k=.02)
        op = [(0, 1.945), (.062, 1.963), (.122, 1.972), (.134, 1.91), (.122, 1.842), (.116, 1.79), (.098, 1.735), (.08, 1.6)]; h.extrude(fl([(-x, y) for x, y in op[:0:-1]] + op), .17, at=(0, 0, .25), op='sub')
        h.extrude(fl([(.08, 1.968), (.135, 1.978), (.2, 1.95), (.168, 1.905), (.235, 1.875), (.165, 1.838), (.225, 1.79), (.15, 1.77), (.17, 1.71), (.07, 1.6)]), .18, at=(0, 0, .23), op='sub'); h.plane((0, -1, .35), (0, 1.70, .1), op='clip')
    comb = np.array([E(0, 1.905, .278), E(0, 1.95, .262)] + [E(0, 1.905 + .219 * np.sin(q), .03 + .222 * np.cos(q)) for q in np.radians(np.linspace(26, 172, 9))]); band = np.array([E(.198 * np.sin(q), 1.983 + .012 * min(abs(q), .9) - .024 * max(0, 1 - abs(q) / .8), .03 + .22 * np.cos(q)) for q in np.radians(np.linspace(-180, 180, 21))])
    edge_ = dict(col='#86a6cc', mat='steel', bones='head', paint=plate, cull=None); m.mesh('helmbands', *ribbon(comb, unit(comb - E(0, 1.86, .03)), np.interp(np.arange(11), [0, 1, 3, 10], [.004, .0135, .013, .013]), np.interp(np.arange(11), [0, 1, 10], [.004, .009, .011]), 6), **edge_); m.mesh('helmbands', *ribbon(band, unit(band * [1, 0, 1] + [0, .02, -.03]), np.full(21, .0175), np.full(21, .0085), 6), **edge_)
    # the crown: splinters behind the brow, none in front of the face
    for a_, b_, r, k, tn, wa in (((.085, 2.06, -.02), (.175, 2.355, -.10), .054, 6, 10, 1), ((-.015, 2.11, -.03), (-.05, 2.35, -.12), .046, 6, 50, 0), ((-.11, 2.03, -.01), (-.245, 2.26, -.07), .042, 6, 25, 0), ((.155, 1.98, .02), (.32, 2.17, .01), .043, 5, 70, 0), ((.05, 2.0, -.14), (.09, 2.23, -.33), .046, 5, 0, 0), ((-.09, 1.98, -.14), (-.17, 2.12, -.30), .036, 5, 33, 0)): crystal(m, a_, b_, r, 'head', k, tn, waist=wa)

    # ---------------------------------------------------------------- ice growing out of him, on the side that went in first
    for a_, b_, r, bn, k, tn, wa in (((.43, 1.69, -.02), (.63, 2.19, -.15), .088, 'clav.L', 6, 20, 1), ((.53, 1.66, .07), (.83, 1.97, .15), .07, 'clav.L', 6, 45, 0), ((.36, 1.69, -.15), (.35, 2.02, -.38), .064, 'clav.L', 6, 5, 0), ((.58, 1.6, -.1), (.86, 1.79, -.27), .054, 'clav.L', 5, 60, 0), ((.42, 1.71, .13), (.48, 1.93, .27), .045, 'clav.L', 5, 12, 0), ((.655, 1.24, -.06), (.86, 1.41, -.19), .045, 'armL.L', 5, 30, 0),
                                  ((-.45, 1.79, -.05), (-.56, 2.05, -.12), .052, 'clav.R', 6, 40, 0), ((-.57, 1.72, .04), (-.76, 1.87, .09), .042, 'clav.R', 5, 10, 0), ((-.27, .57, .15), (-.33, .72, .3), .035, 'legL.R', 5, 22, 0)): crystal(m, a_, b_, r, bn, k, tn, waist=wa)

    # ---------------------------------------------------------------- the cape froze mid-stride and has not moved since
    def rime(k): return lambda v: (v.col.__imul__((.74 + .4 * nz(v, 7))[:, None]), tint(v, np.clip(.6 - v.ao, 0, .6), '#3c3c3c'), tint(v, np.clip(v.cur * 1.5, 0, .5), '#f0f0f0'), frozen(v, k(v)))
    def frozen(v, w): w = np.clip(w + .35 * (nz(v, 15, 2) - .5), 0, 1); v.mat[w > .5] = MAT_ID['bone']; tint(v, w * 1.3 - .1, '#bcdcea')
    P = spline(np.array([(1.665, -.15, .30), (1.56, -.235, .37), (1.16, -.43, .5), (.745, -.66, .62), (.4, -.9, .7), (.085, -1.14, .74)]), 60); sc = np.linspace(0, 1, 61); cols = np.linspace(-1, 1, 33); hem = np.interp(cols, np.linspace(-1, 1, 15), [.80, .92, .74, .97, .80, .9, .72, 1, .82, .95, .76, .98, .83, .9, .72]); G = np.zeros((19, 33, 3)); U = np.zeros((19, 33))
    for i in range(19):
        for j, s in enumerate(cols):
            q = i / 18 * hem[j]; y, z, hw = (np.interp(q, sc, P[:, e]) for e in range(3)); fold = 1 - 2 * abs(((s * 2.35 + .18 * np.sin(q * 4) + 5.1) % 1) - .5) * 2; A = .012 + .075 * q; G[i, j] = (s * hw, y + .5 * fold * A, z - .87 * fold * A + .13 * s * s * (1 - q)); U[i, j] = q / hem[j] * .5 + q * .5
    V, T = sheet(G, .026); yy = np.tile(np.array([[i / 18 * h_ for h_ in hem] for i in range(19)]).ravel(), 2); lv = np.interp(yy, [0, .2, .34, .52, .66, 1], [0, 0, 1, 1, 2, 2]); b0 = np.floor(np.minimum(lv, 1.999)); ix = [m.bi['cape1'], m.bi['cape2'], m.bi['cape3']]; uu = np.tile(U.ravel(), 2)
    slim(m.mesh('cape', V, T, '#b4b4b4', 'team', (np.array(ix)[b0.astype(int)], np.array(ix)[np.minimum(b0 + 1, 2).astype(int)], lv - b0), rime(lambda v: (v.u - .80) * 7), cull=None, extra=dict(u=uu)), 720)
    for j in (2, 6, 10, 14, 18, 22, 26, 30): p = G[-1, j]; L = min(.17, p[1] - .03); icicle(m, p + [0, .02, 0], L, .021, 'cape3', (0, -1, -.35))
    # a mantle of it lies over the right shoulder; the left one is all ice
    ma = m.part('mantle', h=.0165, mat='team', col='#b4b4b4', k=.02, bone='clav.R', paint=rime(lambda v: (v.nrm[:, 1] - .93) * 9 * (v.y > 1.72) - .2 + np.clip((1.45 + .35 * (v.x + .62) - v.y) * 14, 0, 1) * (v.x < -.3)))
    with ma.group(k=0):
        ma.ellipsoid((-.402, 1.6, -.015), (.292, .24, .3), rot=(0, 0, 26)); [ma.tube([(-.17, 1.76, z * .35, .02), (-.36, 1.835, z * .8, .03), (-.56, 1.70, z * 1.15, .034), (-.66, 1.47, z * 1.2, .03)], k=.03, n=12) for z in (-.2, -.02, .17)]
        ma.ellipsoid((-.39, 1.545, -.015), (.272, .25, .282), rot=(0, 0, 26), op='sub', k=.004); ma.plane((-.36, -1, 0), (-.41, 1.475, 0), op='clip', k=.004); [ma.sphere((x, y, z), r, op='sub', k=.006) for x, y, z, r in ((-.60, 1.40, .15, .07), (-.67, 1.38, -.05, .075), (-.55, 1.42, -.24, .07), (-.42, 1.44, .28, .055))]
    ma.tube([(-.33, 1.735, .10, .05), (-.17, 1.665, .205, .056), (.02, 1.6, .252, .046), (.15, 1.555, .238, .024)], bone='chest', n=14, disp=('ridge', .006, 34)); ma.tube([(-.32, 1.74, -.08, .055), (-.14, 1.72, -.18, .066), (.1, 1.69, -.19, .06), (.28, 1.64, -.13, .042)], bone='chest', n=14, disp=('ridge', .006, 34))
    put(m, 'brooch', lathe([(.05, -.01), (.048, .01), (.032, .016), (.028, .012), (0, .03)], 9), (.158, 1.55, .245), facing((.35, .1, 1)), 'chest', '#9db4c8', 'steel', plate, .3)
    # tabard: stiff as a board, longer on one side
    Y = spline(np.array([(1.07, .262, .15), (.96, .292, .163), (.8, .312, .175), (.62, .33, .184), (.44, .336, .186), (.26, .334, .18)]), 40); cols = np.linspace(-1, 1, 17); hem = np.interp(cols, np.linspace(-1, 1, 9), [.88, .98, .80, 1., .74, .92, .66, .84, .70]); G = np.zeros((13, 17, 3))
    for i in range(13):
        for j, s in enumerate(cols): q = i / 12 * hem[j]; y, z, hw = (np.interp(q, np.linspace(0, 1, 41), Y[:, e]) for e in range(3)); G[i, j] = (s * hw, y, z + .024 * (.35 + q) * np.cos(s * 6.6 + .5) - .035 * s * s)
    V, T = sheet(G, .024); w1 = np.clip((.8 - V[:, 1]) / .16, 0, 1); slim(m.mesh('tabard', V, T, '#b4b4b4', 'team', (np.full(len(V), m.bi['tab1']), np.full(len(V), m.bi['tab2']), w1), lambda v: (tint(v, (np.abs(np.abs(v.s) - .8) < .07) * .8, '#f2f2f2'), rime(lambda v: (v.u - .82) * 7)(v)), cull=None, extra=dict(s=np.tile(np.tile(cols, 13), 2), u=np.tile(np.repeat(np.arange(13) / 12, 17), 2))), 380)
    for j in (2, 6, 10, 14): icicle(m, G[-1, j] + [0, .015, 0], .12, .016, 'tab2')
    be = lathe([(.325, -.031), (.34, -.026, 1), (.34, .026, 1), (.325, .031)], 20); put(m, 'belt', (be[0] * [1, 1, .84], be[1]), (0, 1.062, .0), rotm((0, 0, -3)), 'hips', '#4a3a34', 'leather', lambda v: (v.col.__imul__((.7 + .5 * nz(v, 14))[:, None]), tint(v, v.nrm[:, 1] - .2, FROST)))
    brick(m, 'buckle', (0, 1.062, .288), (.05, .044, .014), 'hips', '#9db4c8', 'steel', taper=.9, paint=plate)

    # ---------------------------------------------------------------- hands in gauntlets: one shut round the hilt for good, one half closed
    hk = dict(morph={'fingers-diameter-incr': .8}, skin='#5a6d8a', mat='leather', fat=.001, cut=.4); WR = np.array(B['hand*'][1]) * [-1, 1, 1]; out = np.array([np.cos(np.radians(125)), np.sin(np.radians(125)), 0])      # from the haft to the elbow while he carries the blade
    grip = lambda P: Hand(m, 'R', np.asarray(P) + out * .2, 1.72, haft=(P, (0, 0, 1), .034), **hk)
    hR = grip((0, 0, 0)); m.meshes.remove(hR.part); GR = tuple(WR - hR.wrist); hR = grip(GR); m.info['tip'] = {'blade': [round(GR[0], 3), round(GR[1], 3), 1.95]}
    hL = Hand(m, 'L', (.75, .96, .08), 1.72, pose=dict(f=[(34, 56, 34), (40, 60, 36), (46, 62, 38), (52, 64, 40)], spread=4, thumb=(24, 18, 22, 28)), palm=(-.86, .05, -.5), along=(.40, -.88, .25), **hk)
    if os.environ.get('SAY'): print('haft', np.round(GR, 3), 'wrist', hR.wrist.round(3))
    for q in (hR, hL): gauntlet(m, q, PLATE, paint=plate, step=.0115, k=1.06, cuff=(.1, .078, .106), trim=dict(mat='steel', col='#b4cdf0')).hidden = True; slim(q.part, 330)

    # ---------------------------------------------------------------- the blade: a slab of the lake with a hilt in it
    lx = [-.075, -.16, -.122, -.182, -.142, -.19, -.132, -.09, .012]; ly = [.16, .27, .42, .62, .82, 1.04, 1.3, 1.56, 1.84]; rx = [.075, .14, .185, .132, .188, .14, .16, .07, .012]; ry = [.16, .24, .4, .58, .86, 1.0, 1.24, 1.6, 1.84]; cx = np.array([0, .012, -.014, .012, -.012, .012, -.01, .008, .012]); cy = (np.array(ly) + ry) / 2; th = np.array([.052, .07, .06, .068, .056, .06, .05, .036, 0])
    quads, tone = [], []; X0, Y0, Z0 = GR; at = lambda x, y, z: np.array([X0 + x, Y0 + z, Z0 + y])
    for sd in (1, -1):
        for X_, Y_ in ((lx, ly), (rx, ry)):
            X_, Y_ = np.array(X_), np.array(Y_); mx, my = X_ * .62 + cx * .38, Y_ * .62 + cy * .38
            for i in range(8):
                A = lambda k: (at(X_[k], Y_[k], 0), at(mx[k], my[k], sd * th[k] * .74), at(cx[k], cy[k], sd * th[k])); a0, a1 = A(i), A(i + 1); quads += [(a0[0], a1[0], a1[1], a0[1]), (a0[1], a1[1], a1[2], a0[2])]; tone += [(1, 1, .45, .45), (.45, .45, 0, 0)]
    V, T = facets(quads); V0, T = outward(V, T); nn = np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]]); bad = nn[:, 1] * (V[T].mean(1)[:, 1] - Y0) < 0; T[bad] = T[bad][:, [0, 2, 1]]; tn = np.concatenate(tone); fct = np.repeat(np.random.default_rng(7).random(len(quads)), 4)
    def lake(v): tint(v, .62 - tn * 1.4, '#103d63'); tint(v, (tn - .3) * 1.35, '#a9e8fb'); v.col[:] *= (.74 + .52 * fct)[:, None]; v.em[:] += tn * .22; v.ao[:] = np.maximum(v.ao, .75); v.cur[:] = 0
    m.mesh('blade', V, T, '#1f6f9f', 'crystal', 'blade', lake, cull=None)
    for a_, b_, r in (((-.06, .17, .02), (-.17, .38, .07), .034), ((.07, .17, -.01), (.17, .34, -.05), .031)): crystal(m, at(*a_), at(*b_), r, 'blade', 5, 30)
    Z = np.array([[1., 0, 0], [0, 0, -1], [0, 1, 0]]); iron = lambda v: (v.col.__imul__((.7 + .5 * nz(v, 18))[:, None]), tint(v, (v.nrm[:, 1] - .6) * 1.6 * nz(v, 14, 3), FROST))
    put(m, 'hilt', lathe([(.034, -.15), (.031, -.04, 1), (.036, .05, 1), (.031, .12, 1), (.036, .2)], 7), at(0, -.06, 0), Z, 'blade', '#2f3d52', 'leather', iron); put(m, 'pommel', lathe([(0, -.05), (.045, -.034), (.06, 0), (.036, .04)], 7), at(0, -.25, 0), Z, 'blade', '#8b9ab4', 'iron', iron, .4)
    gx = np.array([at(x, y, 0) for x, y in ((-.215, .225), (-.17, .165), (-.08, .142), (0, .138), (.08, .142), (.17, .165), (.215, .225))]); m.mesh('guard', *horn(gx, [.015, .034, .031, .030, .031, .034, .015], 6, 1.2, (0, 1, 0)), '#8b9ab4', 'iron', 'blade', iron, cull=None)

    mill(m, torso=(500, 52), waist=(230, 52), mail=110, armUp=130, pauldrons=(520, 54), armLow=(390, 54), legUp=(200, 54), legLow=(440, 54), sabatons=(270, 54), helm=(470, 54), mantle=460, beard=510, platesR=(500, 56), platesL=(450, 56))
    for q in m.meshes: q.paint = lambda v, f=q.paint: (f and f(v), v.cur.__setitem__(slice(None), 0))        # worn edges are painted, so nothing more to store
    return m
