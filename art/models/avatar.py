"""Avatar of Ruin - a god of endings. It never had a head: between its shoulder blades hangs the last sun of a world that is over. The crowns on its horn are the kingdoms so far."""
from sculpt import *
from extra import *

OBS, SHEEN, PIT, EMB, RED, HOT, PALE = '#17141d', '#5d5774', '#070508', '#4a0e08', '#a81f0a', '#ff5a14', '#ffd48e'
IRON, STEEL, GOLD, TEAM = '#45434c', '#5c5d66', '#b98f3e', '#a9a49e'
W, TAU, RR = 9, 30, 1.13                                                             # the ring: nine weapons (three kinds, so a third of a turn loops), leaning back 30 degrees
C, SUN = np.array([0, 2.62, -1.05]), np.array([0, 3.3, .1])
SH, EL, WR = np.array([.76, 2.7, -.04]), np.array([1.14, 2.12, -.06]), np.array([1.42, 1.54, .12])
HJ, KN, AN = np.array([.36, 1.68, -.02]), np.array([.5, 1.02, .1]), np.array([.58, .36, -.04])
M_ = np.array([-1., 1, 1])                                                          # mirror a point to its right side


def tint(v, w, c): w = np.clip(w, 0, 1)[:, None]; v.col[:] = v.col * (1 - w) + lin(c) * w
def polyd(P, pts):
    """distance from points to a polyline"""
    D = np.full(len(P), 9.); pts = np.asarray(pts, float)[:, :3]
    for a, b in zip(pts[:-1], pts[1:]): e = b - a; D = np.minimum(D, np.linalg.norm(P - a - np.clip(((P - a) @ e) / (e @ e), 0, 1)[:, None] * e, axis=1))
    return D
def face(n, up=(0, 1, 0)): z = unit(n); x = unit(np.cross(up, z)); return np.column_stack([x, np.cross(z, x), z])   # a frame looking along n


def make():
    nrm = np.array([0, np.sin(np.radians(TAU)), np.cos(np.radians(TAU))]); e1, e2 = np.array([1., 0, 0]), np.cross(nrm, (1., 0, 0)); rad = [np.cos(a) * e1 + np.sin(a) * e2 for a in np.radians(90 + np.arange(W) * 360 / W)]
    f = unit(WR - EL); ed = unit(np.array([0, 0, 1.]) - f * f[2]); HF = np.column_stack([np.cross(-f, ed), -f, ed]); hand = Frame(None, WR, HF, 1.25)          # left hand: fingers down local -y, palm toward -x
    B = {
        'root': (None, (0, 0, 0)), 'hips': ('root', (0, 1.75, -.02)), 'spine': ('hips', (0, 2.0, -.02)), 'chest': ('spine', (0, 2.32, -.04)), 'neck': ('chest', (0, 2.88, 0)), 'head': ('neck', tuple(SUN)), 'jaw': ('head', tuple(SUN)), 'cor1': ('head', tuple(SUN)), 'cor2': ('head', tuple(SUN)),
        'clav*': ('chest', (.26, 2.72, -.04)), 'armU*': ('clav*', tuple(SH)), 'armL*': ('armU*', tuple(EL)), 'hand*': ('armL*', tuple(WR)), 'fing.L': ('hand.L', tuple(hand.w((0, -.26, 0)))), 'tips.L': ('fing.L', tuple(hand.w((-.015, -.43, 0)))), 'thumb.L': ('hand.L', tuple(hand.w((-.03, -.08, .13)))),
        'legU*': ('hips', tuple(HJ)), 'legL*': ('legU*', tuple(KN)), 'foot*': ('legL*', tuple(AN)),
        'door*': ('chest', (.52, 2.42, .16)), 'horn*': ('chest', (.36, 2.62, -.38)), 'tip.R': ('horn.R', (-1.02, 3.84, -.11)), 'ring': ('hips', tuple(C)),
        'ban1': ('hips', (0, 1.74, .36)), 'ban2': ('ban1', (0, 1.28, .46)), 'ban3': ('ban2', (0, .8, .47)), 'tail1': ('hips', (0, 1.74, -.3)), 'tail2': ('tail1', (0, 1.24, -.48)), 'tail3': ('tail2', (0, .7, -.64)),
    }
    for i, r in enumerate(rad): B[f'w{i + 1}'] = ('ring', tuple(C + RR * r))
    WL = WR * M_; fR = f * M_; eR = ed * M_; CF = np.column_stack([eR, fR, np.cross(eR, fR)]); blade = lambda x, y, z=0.: WL + CF @ np.array([x, y, z], float)                                     # cleaver: x toward the edge, y toward the tip
    m = Model('avatar', B, 3.9, bounds=((-2.75, -.12, -2.45), (2.4, 4.75, 1.55)), info={'tip': {'hand.R': list(map(float, blade(.6, 1.4)))}, 'mouth': [*map(float, SUN), 'head'], 'cast': [*map(float, SUN), 'head']})
    glowing = []                                                                    # cracks: polylines that every obsidian part paints as open wounds

    def obsidian(v):
        n = nz(v, 3.4, 2); up = v.nrm[:, 1]; v.col[:] *= (.62 + .7 * n)[:, None]; tint(v, np.clip(up * .8 - .25, 0, .4) * (.4 + .8 * nz(v, 7)), SHEEN); tint(v, np.clip(.5 - v.ao, 0, .5) * 1.3, PIT); tint(v, np.clip((.5 - v.y) * .8, 0, .35), '#3a302c')
        d = np.min([polyd(v.pos, c) for c in glowing], axis=0) if glowing else np.full(len(v.x), 9.); w = np.exp(-(d / .06) ** 2); tint(v, w * 1.1, RED); tint(v, np.exp(-(d / .032) ** 2), HOT); v.em[:] = np.maximum(v.em, w * 1.7)
        g = np.clip(1.15 - np.abs(dist(bd, v.pos)) / .05, 0, 1) * np.clip(1 - up * .8, .2, 1); tint(v, g * .75, RED); v.em[:] = np.maximum(v.em, g * .55)                                     # lit from inside where a plate lies on the ember

    # ---- what burns underneath
    def core(v):
        n, s = nz(v, 5.4), nz(v, 14, 4); hot = np.clip(1 - np.abs(n - .52) * 9, 0, 1) * (.2 + .9 * s); q = (v.pos - (0, 2.42, .24)) / (.34, .36, .3); fur = np.clip(1.25 - np.linalg.norm(q, axis=1), 0, 1)
        v.col[:] *= (.5 + .8 * s)[:, None]; tint(v, hot * 1.3, RED); tint(v, hot * 2 - 1, HOT); tint(v, fur * 1.3, HOT); tint(v, fur * fur * 1.4, PALE); tint(v, np.clip(.42 - v.ao, 0, .5) * (1 - fur), PIT); v.em[:] = .14 + .95 * hot + 2.2 * fur
    bd = m.part('core', h=.132, mat='ember', col=EMB, k=.07, paint=core); mi = dict(mirror=True)
    bd.ellipsoid((0, 2.46, -.05), (.5, .39, .34), bone='chest'); bd.ellipsoid((0, 2.05, -.02), (.28, .3, .215), bone='spine'); bd.ellipsoid((0, 1.75, -.02), (.36, .19, .27), bone='hips')
    bd.capsule((.28, 2.72, -.05), SH - (.06, 0, 0), .19, .2, bone='clav*', **mi); bd.capsule(SH, EL, .185, .15, bone='armU*', **mi); bd.capsule(EL, WR, .145, .115, bone='armL*', **mi); bd.capsule(HJ, KN, .235, .165, bone='legU*', **mi); bd.capsule(KN, AN, .16, .115, bone='legL*', **mi)

    GA = [np.array([np.sqrt(1 - y * y) * np.cos(i * 2.39996), y, np.sqrt(1 - y * y) * np.sin(i * 2.39996)]) for i, y in enumerate(np.linspace(.93, -.93, 15))]
    def gem(p, c, r, cuts, bone, rot=(0, 0, 0), q=.87, turn=0., **o):
        """a solid plate of black glass: an ellipsoid with flat faces struck off it, kept on the inner side of the cutting planes (normal, point)"""
        c, r, M = np.asarray(c, float), np.asarray(r, float), rotm(rot); T = rotm((turn * .7, turn, 0))
        with p.group():
            p.ellipsoid(c, r, bone=bone, rot=rot, **o)
            for i, g in enumerate(GA): d = T @ g; p.plane(tuple(M @ unit(d / r)), tuple(c + M @ (d * r * (q + .05 * np.sin(i * 2.7)))), op='clip', bone=bone, k=.003, **o)
            for n, at in cuts: p.plane(n, at, op='clip', bone=bone, k=.003, **o)
    def shard(p, at, d, L, r, bone, flat=1.5, side=(0, 0, 1), **o):
        """a splinter of black glass"""
        at, d = np.asarray(at, float), unit(d); p.tube([(*(at - d * L * .2), r * .8), (*(at + d * L * .22), r), (*(at + d * L * .66), r * .58), (*(at + d * L), .008)], n=5, flat=flat, side=side, bone=bone, **o)
    glass = dict(mat='crystal', col=OBS, rigid=True, k=.006, paint=obsidian)

    # ---- armour, the same on both sides
    pl = m.part('plates', h=.097, mirror=True, **glass)
    gem(pl, (.86, 2.78, -.05), (.47, .36, .46), [((.35, -1, 0), (.84, 2.66, 0)), ((-1, .3, 0), (.5, 2.8, 0))], 'clav*', (0, 0, -20), turn=20); gem(pl, (.98, 2.58, -.05), (.36, .38, .38), [((.5, -1, 0), (.95, 2.32, 0)), ((-.25, 1, 0), (.95, 2.58, 0))], 'armU*', (0, 0, -28), turn=50)
    gem(pl, (0, 2.46, -.08), (.66, .52, .5), [((0, 0, 1), (0, 0, -.1)), ((-1, 0, 0), (.075, 0, 0)), ((0, 1, 0), (0, 2.86, 0)), ((.35, -1, 0), (0, 2.1, 0))], 'chest', turn=10)
    shard(pl, (1.12, 2.86, -.06), (.9, .5, -.1), .55, .14, 'clav*'); shard(pl, EL + (.03, .04, -.08), (.3, .35, -.9), .46, .11, 'armL*', side=(0, 1, 0))
    TS = [(-.19, .3), (.19, .3), (.23, .0), (.05, -.52), (-.2, -.1)]; pl.extrude(TS, .08, at=HJ + (.06, -.14, .27), R=face((.35, .12, 1)), bone='legU*'); pl.extrude([(-x, y * .9) for x, y in TS[::-1]], .08, at=HJ + (.28, -.12, -.03), R=face((1, .16, -.1)), bone='legU*')
    shard(pl, KN + (.0, -.1, .08), (.05, .95, .36), .56, .15, 'legL*', side=(1, 0, 0), flat=1.15)
    with pl.group():
        sleeve(pl, KN + (.0, -.02, .02), AN + (0, -.02, .03), .15, .235, bone='legL*')
        for n in ((.8, .1, .75), (-.8, .1, .75), (1, .1, -.5), (-1, .1, -.5), (0, .1, -1)): pl.plane(unit(n), KN * .5 + AN * .5 + (0, 0, .02) + unit(n) * .165, op='clip', bone='legL*', k=.003)
    gem(pl, AN + (.02, -.2, .12), (.22, .27, .42), [((0, -1, 0), (0, 0, 0))], 'foot*', turn=70)
    for dx, L in ((-.11, .44), (.1, .5)): shard(pl, AN + (dx, -.22, .36), (dx * .7, -.14, 1), L, .12, 'foot*', flat=1.0)

    def crack(p, P, r=.05): p.tube([(*q, r) for q in P], n=12, op='sub', k=.004); glowing.extend([P, [np.asarray(q) * M_ for q in P]])
    pc = np.array([.86, 2.74, -.05]); q_ = np.array([(.56, 3.06, .02), (.72, 3.06, .14), (.74, 2.98, .3), (.92, 2.98, .28), (.94, 2.84, .4), (1.08, 2.84, .3)]); crack(pl, hug(pl, pc + (q_ - pc) * 1.3, pc - q_))
    crack(pl, [HJ + (.06, -.14, .27) + face((.35, .12, 1)) @ np.array([x, y, .075]) for x, y in ((.02, .32), (.08, .14), (-.05, .04), (.05, -.16), (-.02, -.3))], .045)

    # ---- the breastplate is a pair of doors with teeth
    dr = m.part('doors', h=.076, mirror=True, bone='door*', **glass); dia = lambda y, w, q: [(0, y - q), (w, y), (0, y + q), (-w, y)]
    with dr.group():
        dr.ellipsoid((0, 2.44, -.04), (.66, .52, .52)); dr.ellipsoid((0, 2.44, -.06), (.55, .43, .41), op='sub', k=.004)
        for n, at in ((unit((.42, .16, 1)), (.24, 2.5, .415)), (unit((.5, -.35, 1)), (.24, 2.28, .385)), (unit((1, .1, .5)), (.5, 2.44, .22)), ((-1, 0, 0), (.012, 0, 0)), ((0, .2, -1), (0, 2.44, .1)), ((-.35, 1, .2), (0, 2.8, .3)), ((.6, -1, 0), (0, 2.06, 0))): dr.plane(n, at, op='clip', k=.004)
        for y, w, q in ((2.2, .12, .11), (2.43, .17, .14), (2.67, .14, .11)): dr.extrude(dia(y, w, q), .8, at=(0, 0, .4), op='sub', k=.004)
        slit = [(.56, 2.66, .2), (.4, 2.6, .34), (.43, 2.5, .34), (.27, 2.38, .4), (.31, 2.28, .38)]; dr.tube([(x, y, z, .036) for x, y, z in slit], n=14, op='sub', k=.004); glowing.append(slit); glowing.append([(-x, y, z) for x, y, z in slit])

    # ---- only once: collar, belly bands, back spikes, the two different arms
    od = m.part('odd', h=.095, **glass); od.torus((0, 2.86, -.03), .32, .085, bone='chest')
    for a, L, lean in ((62, .24, 1.1), (-62, .24, 1.1), (112, .36, .7), (-112, .36, .7), (160, .5, .4), (-160, .44, .4)): t = np.radians(a); o_ = np.array([np.sin(t), 0, np.cos(t)]); shard(od, np.array([0, 2.92, -.03]) + o_ * .32, o_ * lean + (0, 1, 0), L, .11, 'chest', side=(np.cos(t), 0, -np.sin(t)), flat=1.3)
    for y, rx, rz in ((2.12, .37, .3), (1.96, .35, .29)): od.tube([(rx * np.sin(a), y - .05 * np.cos(a), -.02 + rz * np.cos(a), .068) for a in np.radians(np.linspace(-100, 100, 11))], n=11, bone='spine')
    for y, z, L, bn in ((2.72, -.44, .42, 'chest'), (2.44, -.48, .44, 'chest'), (2.14, -.32, .34, 'spine')): shard(od, (0, y, z), (0, .5, -1), L, .095, bn, side=(0, 1, 0))
    sleeve(od, EL + f * .1, WR - f * .02, .2, .3, bone='armL.L'); shard(od, EL + f * .3 + (.17, .08, 0), (.6, .75, -.1), .38, .1, 'armL.L')
    ER = EL * M_; sleeve(od, ER + fR * .06, WL + fR * .02, .21, .26, bone='armL.R'); shard(od, ER + fR * .12 - eR * .1, -fR * .8 - eR * .7, .56, .12, 'armL.R', side=eR); shard(od, ER + fR * .34 + (-.16, .06, .0), (-.8, .6, -.1), .42, .1, 'armL.R')

    # ---- the cleaver that ate a forearm: notched, holed, its edge still hot from the last neck
    def hotedge(v): obsidian(v); q = (v.pos - WL) @ CF; e = np.clip((q[:, 0] - .6) / .17, 0, 1) * (q[:, 1] > -.05); w = e * (.45 + .8 * nz(v, 9)); tint(v, w * 1.2, RED); tint(v, np.clip(w * 2 - 1.0, 0, 1), HOT); v.em[:] = np.maximum(v.em, w * 1.5)
    cl = m.part('cleaver', h=.086, bone='hand.R', **{**glass, 'paint': hotedge}); S = Frame(cl, WL, CF)
    with cl.group():
        S.extrude([(-.16, -.5), (.1, -.44), (.16, -.1), (.3, .02), (.62, -.08), (.72, .1), (.68, .34), (.75, .48), (.7, .64), (.5, .76), (.72, .86), (.8, 1.12), (.76, 1.4), (.5, 1.44), (.1, 1.38), (-.22, 1.58), (-.31, 1.24), (-.25, .7), (-.29, .3), (-.22, -.1)], .078, k=0)
        for s in (1, -1): S.plane((.24, 0, s), (.78, 0, .012 * s), op='clip', k=.003)
        S.capsule((.18, 1.14, -.3), (.18, 1.14, .3), .1, .1, op='sub', k=.004)
    S.tube([(-.14, -.52, 0, .07), (-.19, -.1, 0, .1), (-.21, .4, 0, .1), (-.2, .9, 0, .095), (-.235, 1.25, 0, .05)], n=10, k=.02); crack = [(-.14, .16), (.1, .24), (.04, .42), (.27, .5), (.22, .68), (.48, .74)]
    for s in (1, -1): S.tube([(x, y, .1 * s, .042) for x, y in crack], n=16, op='sub', k=.004); glowing.append([blade(x, y, .078 * s) for x, y in crack])

    # ---- the hand that is still a hand
    hd = m.part('hand', h=.068, mat='ember', col='#4a1410', k=.03, bone='hand.L', paint=lambda v: (core(v), v.em.__imul__(.7))); S = Frame(hd, WR, HF, 1.25); S.ellipsoid((0, -.13, 0), (.095, .19, .165))
    cw = m.part('claws', h=.068, **{**glass, 'disp': None}); K = Frame(cw, WR, HF, 1.25); K.ellipsoid((.06, -.12, 0), (.08, .16, .17), bone='hand.L')
    for z, L in ((.118, .94), (0, 1.08), (-.118, .92)):
        S.tube([(0, -.22, z, .066), (.012, -.33 * L, z * 1.15, .062), (-.02, -.47 * L, z * 1.25, .056)], n=4, bone='fing.L'); K.tube([(-.01, -.42 * L, z * 1.23, .07), (-.06, -.6 * L, z * 1.24, .055), (-.17, -.84 * L, z * 1.12, .006)], n=5, bone='tips.L')
    S.tube([(-.02, -.06, .13, .068), (-.05, -.18, .22, .062), (-.09, -.28, .24, .055)], n=4, bone='thumb.L'); K.tube([(-.07, -.24, .24, .065), (-.12, -.38, .23, .046), (-.18, -.54, .18, .006)], n=4, bone='thumb.L')

    # ---- shoulder blades that grew into horns; the right one is broken and has not noticed
    HP = [(.32, 2.54, -.36, .15), (.6, 2.86, -.56, .24), (.95, 3.24, -.54, .225), (1.09, 3.6, -.3, .17), (.92, 3.92, -.02, .105), (.44, 4.06, .24, .01)]; brk = np.array([-1.06, 3.6, -.29])
    def lit(v): obsidian(v); d = SUN - v.pos; L = np.linalg.norm(d, axis=1); w = np.clip(np.einsum('ij,ij->i', v.nrm, d / L[:, None]) * 1.5 - .35, 0, 1) * np.clip(1.75 - L * 1.25, 0, 1) * (v.y > 2.7); b_ = np.exp(-(np.linalg.norm(v.pos - brk, axis=1) / .13) ** 2); tint(v, w * .85, RED); tint(v, np.maximum(w - .6, b_), HOT); v.em[:] = np.maximum(v.em, np.maximum(w * .8, b_ * 1.6))
    hn = m.part('horns', h=.098, **{**glass, 'mat': 'horn', 'paint': lit})
    hn.tube(HP, n=20, bone='horn.L', k=.03); hn.ellipsoid((.46, 2.62, -.44), (.32, .4, .17), rot=(12, -22, -30), bone='horn*', k=.05, mirror=True)
    hn.tube([(-x, y, z, r) for x, y, z, r in HP[:3]] + [(-1.05, 3.45, -.42, .19)], n=16, bone='horn.R', k=.03); shard(hn, (-1.08, 3.44, -.42), (.0, .8, .4), .3, .13, 'horn.R', flat=1.1)
    hn.tube([(-1.07, 3.75, -.2, .07), (-1.02, 3.84, -.11, .155), (-.86, 3.98, .04, .11), (-.38, 4.1, .3, .01)], n=9, bone='tip.R')
    for at, d, L in (((1.02, 3.02, -.68), (.8, .15, -.65), .42), ((1.18, 3.4, -.5), (.95, .3, -.35), .38)): shard(hn, at, d, L, .12, 'horn*', side=(0, 1, 0), mirror=True)
    cr = m.part('crowns', h=.066, mat='gold', col=GOLD, bone='horn.L', rigid=True, k=.006, paint=oldgold)
    for i, (at, d, R) in enumerate((((.99, 3.3, -.52), (.35, 1, .5), .285), ((1.075, 3.52, -.37), (.2, 1, .75), .25))):
        S = Frame(cr, at, np.column_stack([unit(np.cross(unit(d), (0, 0, 1.))), unit(d), np.cross(unit(np.cross(unit(d), (0, 0, 1.))), unit(d))])); S.torus((0, 0, 0), R, .055)
        for a in np.radians(np.arange(5) * 72 + i * 25): S.cone((R * 1.05 * np.cos(a), .09, R * 1.05 * np.sin(a)), .06, .01, .09)

    # ---- the black sun
    m.part('sun', h=.09, mat='void', col='#040204', bone='head', rigid=True, noAO=True).sphere(SUN, .27)
    def flame(v): r = np.linalg.norm(v.pos - SUN, axis=1); v.col[:] = fade(fade(np.tile(lin(PALE), (len(r), 1)), lin(HOT), (r - .3) / .07), lin('#a81606'), (r - .4) / .17); v.em[:] = np.clip(3.2 - (r - .28) * 7.5, 1.1, 3.2)
    co = m.part('corona', h=.06, mat='glow', col=HOT, bone='cor1', rigid=True, noAO=True, k=.02, paint=flame); S = Frame(co, SUN, rotm((-35, 0, 0))); S.torus((0, 0, 0), .295, .05, rot=(90, 0, 0), bone='head')
    for i, L in enumerate((.36, .22, .3, .24, .34, .2, .32, .23)):
        a = np.radians(i * 45 + 7 * np.sin(i * 2.2)); q = lambda b, r, s: (r * np.cos(a + b), r * np.sin(a + b), 0, s); S.tube([q(0, .28, .07), q(.12, .29 + L * .4, .058), q(.34, .29 + L * .8, .034), q(.6, .29 + L, .008)], n=6, bone=('cor1', 'cor2')[i % 2])
    pt = m.part('pit', h=.08, mat='ember', col=HOT, bone='neck', rigid=True, noAO=True, paint=lambda v: (tint(v, 1.2 - np.hypot(v.x, v.z) / .2, PALE), v.em.__setitem__(slice(None), 2.3))); pt.ellipsoid((0, 2.9, -.03), (.27, .05, .26))
    for x, z, h_ in ((.1, .05, .28), (-.11, -.06, .34)): pt.tube([(x, 2.9, z - .03, .09), (x * .9 + .03, 2.9 + h_ * .5, z * .7 - .02, .06), (x * .4, 2.9 + h_, z * .4, .01)], n=4)

    # ---- belt and banner
    bl = m.part('belt', h=.09, mat='iron', col=IRON, bone='hips', rigid=True, paint=steel); bl.tube([(.42 * np.sin(a), 1.8, -.02 + .34 * np.cos(a), .072) for a in np.radians(np.linspace(0, 360, 25))], n=18, flat=1.2, side=(0, 1, 0)); bl.torus((0, 1.79, .38), .15, .055, rot=(80, 0, 0), mat='gold', col=GOLD); bl.ellipsoid((0, 1.79, .36), (.12, .12, .04), mat='void', col='#060406')
    def cloth(v): fold = .5 + .5 * np.sin(v.x * 23 + 1.5 * np.sin(v.y * 3.1)); v.col[:] *= (.62 + .5 * fold)[:, None]; b_ = np.clip((.62 + .16 * np.sin(v.x * 17) - v.y) * 2.6, 0, 1); v.col[:] *= (1 - .72 * b_)[:, None]; v.col[:] *= np.clip(.5 + v.ao * .7, .5, 1.1)[:, None]
    bn = m.part('banner', h=.092, mat='team', col=TEAM, bone=None, k=.012, paint=cloth)
    def strip(x, ys, zs, wd, dz=0.): P = np.array([(x * (1 + .1 * i), y, z + dz) for i, (y, z) in enumerate(zip(ys, zs))]); w = np.array(wd); bn.tube(np.column_stack([P, np.maximum(w / 2.6, .012)]), flat=2.6, side=(1, 0, 0), n=9)
    for x, y1, w, dz in ((-.21, .6, .17, .0), (.0, .2, .19, .05), (.21, .44, .17, .0)): strip(x, (1.78, 1.45, 1.0, y1 + .22, y1), (.35, .44, .475, .46, .45), (w * .85, w, w * 1.08, w * .9, .02), dz)
    for x, y1, w, dz in ((-.14, .36, .19, .0), (.13, .13, .2, -.04)): strip(x, (1.78, 1.4, .95, y1 + .3, y1), (-.32, -.45, -.6, -.76, -.98), (w * .85, w, w * 1.1, w * .95, .02), dz)
    for z, ch in ((1, ('ban1', 'ban2', 'ban3')), (-1, ('tail1', 'tail2', 'tail3'))):
        for x in (-.2, .2): guide(bn, (x, 1.8, .34 * z), 'hips', .12); guide(bn, (x, 1.5, .42 * z), ch[0], .2); guide(bn, (x, 1.03, (.47, -.56)[z < 0]), ch[1], .24); guide(bn, (x, .5, (.46, -.74)[z < 0]), ch[2], .28)

    # ---- the ring: what other people's last stands were made of
    burn = []
    def relic(v): steel(v); tint(v, np.clip(nz(v, 16, 3) * 1.6 - .85, 0, 1) * .8, '#5f3420'); w = np.exp(-(np.min([np.linalg.norm(v.pos - q, axis=1) for q in burn], axis=0) / .12) ** 2); tint(v, w, RED); tint(v, w * 1.6 - .7, HOT); v.em[:] = np.maximum(v.em, w * 1.6)
    rl = m.part('relics', h=.09, mat='steel', col=STEEL, rigid=True, k=.006, noAO=True, paint=relic); grip = dict(mat='wood', col='#4b382b')
    for i, r in enumerate(rad):
        S, bn_ = Frame(rl, C + RR * r, np.column_stack([np.cross(r, nrm), r, nrm])), f'w{i + 1}'
        if i % 3 == 0:      # greatsword, snapped
            L = .84; S.extrude([(-.15, .0), (-.17, L * .52), (-.09, L * .74), (-.03, L * .64), (.06, L * 1.1), (.17, L * .86), (.18, L * .4), (.13, L * .34), (.15, .0)], .072, bone=bn_); S.box((0, -.02, 0), (.29, .066, .07), bone=bn_, col=IRON, rnd=.02); S.capsule((0, -.06, 0), (0, -.42, 0), .066, .066, bone=bn_, **grip); burn.append(S.w((.03, L * .86, 0)))
        elif i % 3 == 1:    # great axe, one bit left and half a haft
            S.capsule((0, -.46, 0), (0, .44, 0), .066, .066, bone=bn_, **grip); S.extrude([(.0, .04), (.2, .02), (.38, -.16), (.54, .16), (.45, .52), (.22, .34), (.0, .36), (-.16, .32), (-.34, .2), (-.16, .08)], .068, bone=bn_); burn.append(S.w((0, -.46, 0)))
        else:               # glaive
            S.capsule((0, -.5, 0), (0, .16, 0), .066, .066, bone=bn_, **grip); S.tube([(.0, .1, 0, .064), (.06, .36, 0, .072), (.04, .66, 0, .06), (-.14, 1.0, 0, .008)], flat=2.3, side=(1, 0, 0), n=8, bone=bn_); burn.append(S.w((0, -.5, 0)))
    return m
