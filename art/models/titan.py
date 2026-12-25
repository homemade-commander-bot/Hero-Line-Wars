"""Korghul, the Wall-Eater - he was a hill until somebody built a keep on him. He ate it, liked the taste, and stood up."""
from sculpt import *
from extra import *

ROCK, WORN, HIDE, DEEP, LAVA = '#3b3840', '#85808a', '#463c39', '#141113', '#ff5a12'
LIME, MOSS, SOOT, BRICK = '#978d7b', '#5c622e', '#1d1817', '#8e5238'
IRON, RUST, HORN, IVORY, WOOD = '#4f4e5a', '#7c4424', '#54432f', '#d6c49a', '#60442a'
rnd = np.random.RandomState(11)
TO, TR = np.array([.2, 4.8, -1.05]), rotm((-8, 0, 9))   # the swallowed keep: foot of the tower and its lean


def tint(v, w, c): w = np.clip(w, 0, 1)[:, None]; v.col[:] = v.col * (1 - w) + lin(c) * w


def polyd(P, pts):
    """distance from points to a polyline"""
    D = np.full(len(P), 9.); pts = np.asarray(pts, float)[:, :3]
    for a, b in zip(pts[:-1], pts[1:]): e = b - a; D = np.minimum(D, np.linalg.norm(P - a - np.clip(((P - a) @ e) / (e @ e), 0, 1)[:, None] * e, axis=1))
    return D


class Rocks:
    """boxes and hexagonal columns that remember who they are, so every stone keeps its own shade"""
    def __init__(s, part): s.p, s.C, s.H, s.R, s.T = part, [], [], [], []
    def keep(s, c, h, R, tone): s.C.append(np.asarray(c, float)); s.H.append(np.asarray(h, float)); s.R.append(R); s.T.append(tone)
    def block(s, c, h, R, bone, jit=1.6, lo=.66, hi=1.16, **o): R = R @ rotm(rnd.uniform(-jit, jit, 3)); s.p.box(c, h, R=R, bone=bone, **o); s.keep(c, h, R, rnd.uniform(lo, hi))
    def column(s, a, b, r, bone, **o):
        """basalt column from a (buried) to b (the worn top)"""
        a, b = np.asarray(a, float), np.asarray(b, float); z = unit(b - a); x = unit(np.cross(z, (.31, .22, .92))); R = np.column_stack([x, np.cross(z, x), z]); L = np.linalg.norm(b - a) / 2; q = np.radians(np.arange(6) * 60 + rnd.uniform(0, 60))
        s.p.extrude([(r * c, r * d) for c, d in zip(np.cos(q), np.sin(q))], L, at=(a + b) / 2, R=R, bone=bone, **o); s.keep((a + b) / 2, (r * .9, r * .9, L), R, rnd.uniform(.72, 1.22))
    def cluster(s, c, main, n, cone, r, r0, r1, bone, lean=.45):
        """a crust of columns round a joint"""
        c = np.asarray(c, float); main = unit(main); e = unit(np.cross(main, (.2, .1, .97))); f = np.cross(main, e)
        for i in range(n):
            th = np.radians(cone) * np.sqrt((i + .25) / n); ph = i * 2.39996; d = main * np.cos(th) + (e * np.cos(ph) + f * np.sin(ph)) * np.sin(th); tip = c + d * rnd.uniform(r0, r1); s.column(tip - unit(d * (1 - lean) + main * lean) * r0 * .52, tip, r * rnd.uniform(.84, 1.12), bone)
    def who(s, v):
        """shade of the stone each vertex belongs to, and how squarely it sits on the end of a column"""
        i = np.argmin(np.array([np.max(np.abs((v.pos - c) @ R) - h, axis=1) for c, h, R in zip(s.C, s.H, s.R)]), axis=0); return np.array(s.T)[i], np.einsum('ij,ij->i', v.nrm, np.array([R[:, 2] for R in s.R])[i])


def make():
    B = {
        'root': (None, (0, 0, 0)), 'hips': ('root', (0, 2.65, -1.55)), 'spine': ('hips', (0, 3.05, -.95)), 'chest': ('spine', (0, 3.6, -.1)), 'neck': ('chest', (0, 3.75, .85)), 'head': ('neck', (0, 3.9, 1.35)), 'jaw': ('head', (0, 3.5, 1.25)), 'maw': ('head', (0, 3.6, 1.5)), 'chunk': ('jaw', (.05, 3.7, 2.8)),
        'clav.L': ('chest', (.8, 4.25, .1)), 'armU.L': ('clav.L', (1.65, 4.25, .25)), 'armL.L': ('armU.L', (2.35, 2.55, .05)), 'hand.L': ('armL.L', (2.22, 1.08, .88)),
        'clav.R': ('chest', (-.8, 4.2, .1)), 'armU.R': ('clav.R', (-1.5, 4.05, .25)), 'armL.R': ('armU.R', (-2.0, 2.5, 0)), 'hand.R': ('armL.R', (-1.8, .74, .85)),
        'legU*': ('hips', (.85, 2.6, -1.55)), 'legL*': ('legU*', (1.15, 1.5, -1.05)), 'foot*': ('legL*', (1.1, .45, -1.55)),
        'towerA': ('chest', tuple(TO)), 'towerB': ('towerA', tuple(TO + TR @ [0, .92, 0])),
        'ban1': ('towerB', (-.12, 6.42, -.4)), 'ban1b': ('ban1', (-.15, 5.47, -.12)), 'ban2': ('towerB', (-.1, 6.5, -2.2)), 'ban2b': ('ban2', (-.1, 5.45, -2.2)), 'ban3': ('chest', (-1.75, 5.5, -.65)), 'ban3b': ('ban3', (-1.8, 4.9, -.65)),
        'chL1': ('armL.L', (2.85, 1.2, .35)), 'chL2': ('chL1', (2.85, .65, .35)), 'chR1': ('armL.R', (-2.3, 1.15, .3)), 'chR2': ('chR1', (-2.3, .62, .3)),
        'rub1': ('chest', (0, 4.3, -.45)), 'rub2': ('chest', (.4, 4.2, -.3)), 'rub3': ('chest', (-.4, 4.2, -.3)), 'rub4': ('chest', (0, 4.0, 0)),
    }
    m = Model('titan', B, 6.2, bounds=((-3.1, -.15, -3.1), (3.5, 7.7, 3.8)), info={'tip': {'hand.L': [2.1, .3, 1.75]}, 'mouth': [0, 3.75, 2.6, 'head'], 'cast': [0, 3.75, 2.6, 'head']})
    veins = []

    # ---- the beast under the masonry
    def hide(v):
        up = v.nrm[:, 1]; v.col[:] *= (.68 + .6 * nz(v, 2.2))[:, None]; tint(v, up * .55 * nz(v, 3.1, 2), '#7a6d66'); tint(v, np.clip(-up * .75, 0, 1) + np.clip(.9 - v.y, 0, 1) * .5, DEEP); tint(v, (.5 - v.ao) * 1.4, DEEP)
        d = np.min([polyd(v.pos, c) for c in veins], axis=0); w = np.exp(-(d / .12) ** 2); tint(v, w * .8, '#5e1a0a'); q = (v.pos - TO) @ TR; pit = (np.hypot(q[:, 0], q[:, 2]) < .5) & (up > .3) & (v.y > 4.6); tint(v, pit * 1., LAVA); v.em[:] = np.where(pit, 1.6, w * .22)
    hd = m.part('hide', h=.182, mat='leather', col=HIDE, k=.3, paint=hide, disp=('plates', .06, 1.1))
    hd.ellipsoid((0, 3.65, 0), (1.5, 1.3, 1.4), bone='chest'); hd.ellipsoid((0, 4.35, -.45), (1.4, 1.05, 1.35), bone='chest'); hd.ellipsoid((0, 3.0, -.9), (1.25, 1.05, 1.25), bone='spine'); hd.ellipsoid((0, 2.7, -1.65), (1.15, .95, .9), bone='hips'); hd.capsule((0, 3.85, .6), (0, 3.95, 1.35), .95, .72, bone='neck')
    hd.ellipsoid((1.65, 4.2, .25), (.95, 1.0, .92), bone='armU.L'); hd.capsule((1.7, 4.05, .25), (2.35, 2.55, .05), .76, .64, bone='armU.L'); hd.capsule((2.35, 2.55, .05), (2.22, 1.2, .82), .62, .64, bone='armL.L'); hd.ellipsoid((2.36, 1.95, .38), (.86, .82, .84), bone='armL.L')
    hd.ellipsoid((-1.5, 4.0, .25), (.7, .74, .7), bone='armU.R'); hd.capsule((-1.52, 3.9, .25), (-2.0, 2.5, 0), .46, .34, bone='armU.R'); hd.capsule((-2.0, 2.5, 0), (-1.8, .85, .82), .34, .28, bone='armL.R'); hd.ellipsoid((-1.98, 2.0, .25), (.41, .52, .4), bone='armL.R')
    hd.capsule((.8, 2.55, -1.5), (1.15, 1.5, -1.05), .72, .5, bone='legU*', mirror=True); hd.capsule((1.15, 1.5, -1.05), (1.1, .5, -1.5), .46, .4, bone='legL*', mirror=True)
    gnd = lambda x, z, y=6.6: hug(hd, [(x, y, z)], (0, -1, 0))[0]

    # ---- a keep and its curtain wall, swallowed from below
    def masonry(rk):
        def f(v):
            tone, _ = rk.who(v); up = v.nrm[:, 1]; v.col[:] *= (tone * (.84 + .32 * nz(v, 7)))[:, None]; d = dist(hd, v.pos)
            tint(v, (up - .4) * 1.1 * np.clip(nz(v, 1.9, 3) * 6 - 3.2, 0, 1), MOSS); tint(v, np.clip(.5 - v.ao, 0, 1) * 1.7, SOOT); tint(v, np.clip(-up, 0, 1) * .5, SOOT); tint(v, 1.15 - d / .3, SOOT)
            e = np.clip(1.2 - np.abs(d) / .11, 0, 1) * (nz(v, 1.6, 5) > .56); tint(v, e, LAVA); v.em[:] = e * 1.3
        return f
    wp = m.part('walls', h=.112, mat='stone', col=LIME, rigid=True, k=.012); W = Rocks(wp); wp.paint = masonry(W)

    def wall(a, b, lean, bone, merl, H=.9, gone=lambda x, j: False, y=6.6, th=.15):
        """a stretch of crenellated wall from a to b; x cross up points outward. gone() bites blocks out of the ends"""
        a, b = gnd(*a, y), gnd(*b, y); L = np.linalg.norm(b - a); x = (b - a) / L; o = unit(np.cross(x, (0, 1, 0))); z = unit(np.cross(x, np.array([0, 1, 0]) * (1 - abs(lean)) + o * lean)); R = np.column_stack([x, np.cross(z, x), z]); n = max(2, round(L / .44)); c = .3
        for j in range(int(round((H + .22) / c))):
            for i in range(n + j % 2):
                x0, x1 = np.clip(np.array([i, i + 1]) - .5 * (j % 2), 0, n) * L / n
                if not gone((x0 + x1) / 2 / L, j): W.block(a + R @ [(x0 + x1) / 2, -.22 + c * (j + .5), rnd.uniform(-.02, .02)], ((x1 - x0) / 2 + .012, c / 2 + .012, th + rnd.uniform(0, .025)), R, bone)
        for i in range(merl):
            if not gone((i + .5) / merl, 99): W.block(a + R @ [(i + .5) * L / merl, H + .2, 0], (.14, .2, th + .035), R, bone, jit=3)
        return a, R, L, H
    wall((-.42, -1.45), (-1.15, -1.02), .25, 'chest', 2); w2 = wall((-1.15, -1.02), (-1.34, -.25), .32, 'chest', 2); wall((-1.34, -.25), (-1.02, .5), .3, 'chest', 2, gone=lambda x, j: x > 1.02 - .13 * max(j, 0) if j < 9 else x > .6)
    wall((1.38, -.4), (1.2, -1.02), .34, 'chest', 1, H=.62, gone=lambda x, j: x < .16 * j if j < 9 else x < .4); wall((1.2, -1.02), (.72, -1.52), .28, 'chest', 2, H=.8)
    wall((.8, -2.0), (0, -2.28), .5, 'hips', 2, H=.5, y=5.2, gone=lambda x, j: x < .16 * j if j < 9 else x < .3); wall((0, -2.28), (-.85, -2.0), .5, 'hips', 2, H=.5, y=5.2)
    bite = lambda a, j: j > 5.6 - 3.4 * max(0, 1 - abs((np.degrees(a) - 48 + 180) % 360 - 180) / 72)

    def ring(rk, j0, j1, r, bone, n=9, c=.3, y0=0., th=.16):
        for j in range(j0, j1):
            for i in range(n):
                a = 2 * np.pi * (i + .5 * (j % 2)) / n
                if not bite(a, j): rk.block(TO + TR @ [(r - th) * np.sin(a), y0 + (j - j0 + .5) * c, (r - th) * np.cos(a)], (np.pi * (r - th * .4) / n, c / 2 + .012, th + rnd.uniform(-.01, .025)), TR @ rotm((0, np.degrees(a), 0)), bone)
    dp = m.part('drum', h=.115, mat='stone', col=LIME, rigid=True, k=.012, bone='towerA'); D = Rocks(dp); dp.paint = masonry(D); dp.cyl(TO + TR @ [0, .42, 0], .56, .44, R=TR); ring(D, 0, 3, .74, 'towerA')
    cp = m.part('crown', h=.108, mat='stone', col='#9f9583', rigid=True, k=.012, bone='towerB'); C = Rocks(cp); cp.paint = masonry(C); ring(C, 3, 6, .73, 'towerB', y0=.9); ring(C, 5, 6, .93, 'towerB', c=.25, y0=1.72, th=.2)
    for i in range(8):
        a = 2 * np.pi * (i + .12) / 8
        if not bite(a, 5): C.block(TO + TR @ [.79 * np.sin(a), 2.15, .79 * np.cos(a)], (.17, .23, .14), TR @ rotm((0, np.degrees(a), 0)), 'towerB', jit=3)
    F = Frame(m.part('timber', h=.092, mat='wood', col=WOOD, rigid=True, bone='towerB', disp=('strands', .01, 7), paint=lambda v: tint(v, (.5 - v.ao) * 1.6, SOOT)), TO, TR)
    for x, z, l in ((-.36, 0, .42), (-.12, -.12, .4), (.13, -.22, .3)): F.box((x, 1.42, z), (.105, .045, l), rot=(rnd.uniform(-5, 5), 0, 0))
    F.capsule((-.5, 1.5, -.35), (.92, 1.92, .78), .075, .065); F.capsule((.5, 1.62, -.42), (-.34, 2.62, .1), .07, .055)
    win = Frame(m.part('window', h=.08, mat='void', col='#0c0a0b', rigid=True, noAO=True), TO, TR); [win.ellipsoid((.745 * np.sin(a), y, .745 * np.cos(a)), (.1, .19, .07), rot=(0, np.degrees(a), 0), bone=b) for a, y, b in ((-.5, 1.3, 'towerB'), (-2.0, 1.3, 'towerB'), (2.9, 1.3, 'towerB'), (-1.3, .62, 'towerA'))]
    Frame(m.part('lamp', h=.05, mat='glow', col='#ffb347', rigid=True, noAO=True, bone='towerB'), TO, TR).ellipsoid((.76 * np.sin(-.5), 1.24, .76 * np.cos(-.5)), (.055, .08, .05))   # somebody is still home

    # ---- basalt: columns grown out of the joints
    def basalt(rk):
        def f(v):
            tone, end = rk.who(v); v.col[:] *= (tone * (.8 + .4 * nz(v, 5)))[:, None]; tint(v, (end - .75) * 2.6, WORN); tint(v, np.clip(-v.nrm[:, 1], 0, 1) * .5 + np.clip(.45 - v.ao, 0, 1), DEEP)
            e = np.clip((.36 - v.ao) * 7, 0, 1) * (nz(v, 1.3, 8) > .6) * (end < .5); tint(v, e, LAVA); v.em[:] = e * 1.1
        return f
    bp = m.part('basalt', h=.138, mat='stone', col=ROCK, rigid=True, k=.02); G = Rocks(bp); bp.paint = basalt(G)
    G.cluster((1.68, 4.2, .25), (.52, .85, -.02), 14, 80, .33, 1.12, 1.4, 'armU.L'); G.cluster((-1.52, 4.0, .25), (-.6, .8, 0), 7, 66, .25, .84, 1.0, 'armU.R')
    for s in (.02, .36, .7): q = np.array([2.3 - .1 * s, 2.35 - 1.2 * s, .12 + .62 * s]); [G.column(q + unit(d) * .3, q + unit(d) * rnd.uniform(.98, 1.2), .25, 'armL.L') for d in ((1, .35, .25), (.55, .5, -.8))]
    for s in (1, -1): G.cluster((s * .95, 2.15, -1.35), (s * .85, .25, -.45), 5, 58, .24, .74, .94, 'legU.' + 'RL'[s > 0])
    G.cluster((0, 2.8, -1.68), (0, .35, -.95), 9, 66, .29, 1.02, 1.2, 'hips')
    for x, z, h_, r in ((.52, .28, .26, .27), (.92, .55, .1, .24), (.2, .62, .12, .25), (.62, .78, .02, .22), (.6, -.24, .3, .25)): q = gnd(x, z); G.column(q - (0, .5, 0), q + (.04, h_, .05), r, 'chest')

    # ---- fists and feet: he walks on his knuckles
    def knuckle(v): v.col[:] *= (.75 + .5 * nz(v, 4))[:, None]; tint(v, np.clip((v.z - 1.3) * 1.4, 0, 1) * (v.nrm[:, 1] > -.1) * .55, WORN); tint(v, np.clip(.5 - v.ao, 0, 1) * 1.5 + np.clip(-v.nrm[:, 1], 0, 1) * .5, DEEP)
    for c, s, bn, h_ in ((np.array([2.2, 0, .86]), 1.16, 'hand.L', .126), (np.array([-1.82, 0, .86]), .66, 'hand.R', .098)):
        f = m.part('fist' + bn[-1], h=h_, mat='stone', col='#4a4446', k=.025, bone=bn, paint=knuckle, disp=('chisel', .02, 1.6)); P = lambda x, y, z: c + s * np.array([x * np.sign(c[0]), y, z]); f.ellipsoid(P(0, .84, .14), np.array([.64, .46, .5]) * s)
        for i in range(3): x = .46 - i * .45; f.capsule(P(x, .84, .5), P(x, .25, .88), .19 * s, .2 * s); f.capsule(P(x, .22, .86), P(x, .18, .35), .18 * s, .14 * s); f.box(P(x, .93, .56), (.16 * s, .12 * s, .17 * s), rot=(38, 0, 5))
        f.tube([(*P(-.52, .8, .1), .2 * s), (*P(-.76, .5, .42), .17 * s), (*P(-.62, .24, .66), .12 * s)], n=6)
    ft = m.part('feet', h=.135, mat='stone', col='#453f41', k=.07, mirror=True, bone='foot*', paint=knuckle, disp=('chisel', .03, 1.5)); ft.ellipsoid((1.1, .3, -1.3), (.5, .33, .62)); [ft.ellipsoid((x, .2, z), (.21, .21, .3), k=.03) for x, z in ((.76, -.72), (1.1, -.62), (1.44, -.74))]

    # ---- head: all jaw. The skull is only there to hold the grudge
    def face(v): hide(v); tint(v, np.exp(-(((np.abs(v.x) - .33) / .17) ** 2 + ((v.y - 4.12) / .13) ** 2)) * (v.z > 1.9), '#0d0a0a')
    H = m.part('head', h=.088, mat='leather', col='#544845', k=.12, bone='head', paint=face, disp=('plates', .035, 1.9)); H.ellipsoid((0, 4.2, 1.5), (.74, .55, .75)); H.ellipsoid((0, 3.95, 2.0), (.6, .32, .52)); H.ellipsoid((.64, 3.98, 1.7), (.25, .32, .45), mirror=True); H.ellipsoid((0, 4.12, 2.36), (.3, .16, .18), k=.05); H.ellipsoid((.13, 4.13, 2.53), (.08, .06, .08), op='sub', k=.03, mirror=True)
    br = m.part('brow', h=.09, mat='stone', col='#4b464e', k=.05, bone='head', disp=('chisel', .035, 1.8)); R_ = Rocks(br); br.paint = lambda v: (tint(v, (v.nrm[:, 1] - .3) * .8, WORN), tint(v, (.5 - v.ao) * 1.5, DEEP)); br.capsule((.07, 4.24, 2.3), (.68, 4.55, 1.86), .15, .2, mirror=True)
    for a, b, r in (((0, 4.4, 1.7), (0, 4.98, 1.72), .19), ((-.3, 4.35, 1.4), (-.36, 4.92, 1.3), .17), ((.28, 4.35, 1.32), (.34, 5.02, 1.2), .18), ((0, 4.4, 1.1), (.02, 4.9, .92), .16)): R_.column(a, b, r, 'head', k=.02)
    rim = lambda a, o=0.: np.array([(1.02 + o) * np.sin(a), 3.6 + .1 * (1.07 + o) * np.cos(a), 2.28 + (1.07 + o) * np.cos(a)])

    def gum(v):
        q = np.sqrt((v.x / .88) ** 2 + ((v.y - 3.62) / .6) ** 2 + ((v.z - 2.31) / .94) ** 2); inn = (q < 1.1) & (v.nrm[:, 1] > -.2); v.col[:] *= (.72 + .55 * nz(v, 3))[:, None]; tint(v, (v.nrm[:, 1] - .2) * .5 * ~inn, WORN); tint(v, np.clip(-v.nrm[:, 1], 0, 1) * .6 + (.45 - v.ao) * ~inn, DEEP)
        g = inn * np.clip((2.85 - v.z) / .95, 0, 1); tint(v, inn * .9, '#45130a'); tint(v, g, LAVA); v.em[:] = g ** 1.6 * 1.5 + inn * .08
    J = m.part('jaw', h=.12, mat='stone', col='#4a4346', k=.08, bone='jaw', paint=gum, disp=('chisel', .035, 1.5))
    with J.group(): J.ellipsoid((0, 3.32, 2.25), (1.16, .74, 1.2)); J.ellipsoid((0, 3.02, 3.12), (.62, .36, .3), k=.15); J.ellipsoid((0, 3.62, 2.31), (.88, .6, .94), op='sub', k=.05); J.plane((0, 1, -.1), (0, 3.6, 2.25), op='clip')
    J.capsule((.98, 3.4, 1.95), (.84, 3.95, 1.3), .27, .24, mirror=True, k=.12)
    te = m.part('teeth', h=.088, mat='stone', col=IVORY, bone='jaw', noAO=True, k=.01); te.paint = lambda v: (tint(v, (3.86 - v.y) * 3.4 * (v.y > 3.4), '#7d5a34'), tint(v, (nz(v, 9) - .55) * .8, '#9c8357'))
    for a, l, r in ((-101, .3, .13), (-77, .42, .15), (-62, .3, .14), (-24, .3, .14), (-3, .24, .13), (17, .36, .14), (62, .4, .15), (78, .32, .14), (101, .4, .13)): q = np.radians(a); d = unit((.28 * np.sin(q), 1, .28 * np.cos(q))); sleeve(te, rim(q) - d * .12, rim(q) + d * l, r, .035 if l > .33 else .08)
    te.tube([(*rim(.75), .18), (*(rim(.77, .12) + (0, .48, 0)), .15), (*(rim(.75, .04) + (0, .98, -.02)), .035)], n=9); te.tube([(*rim(-.75), .18), (*(rim(-.77, .1) + (0, .4, 0)), .155), (*(rim(-.77, .12) + (0, .58, 0)), .13)], n=6)
    for x, y, z, l in ((.44, 3.8, 2.22, .3), (-.44, 3.8, 2.22, .24), (.2, 3.76, 2.42, .26), (-.18, 3.76, 2.43, .3)): sleeve(te, (x, y, z), (x * 1.04, y - l, z + .06), .09, .025, bone='head')
    rb = m.part('rubble', h=.106, mat='stone', col='#ffffff', rigid=True, bone='jaw', k=.005); Q = Rocks(rb); clay = []

    def scrap(v):
        i = np.argmin(np.array([np.max(np.abs((v.pos - c) @ R) - h, axis=1) for c, h, R in zip(Q.C, Q.H, Q.R)]), axis=0); v.col[:] = np.where(np.array(clay)[i][:, None], lin(BRICK), lin(LIME)) * (np.array(Q.T)[i] * (.8 + .4 * nz(v, 9)))[:, None]; tint(v, (.45 - v.ao) * 1.6, SOOT)
    rb.paint = scrap
    def lump(c, h, red, bone='jaw', rot=None): Q.block(np.asarray(c, float), h, rotm(rnd.uniform(-38, 38, 3) if rot is None else rot), bone, jit=2); clay.append(red)
    for a, red in ((-89, 0), (-52, 1), (-33, 0), (-13, 1), (7, 1), (28, 0), (53, 1), (90, 1)): lump(rim(np.radians(a)) + (0, .1, 0), (.15, .1, .11) if red else (.16, .13, .13), red)
    for c, h_, red in (((-.5, 3.36, 2.62), (.22, .15, .17), 0), ((.52, 3.38, 2.55), (.2, .13, .15), 1), ((-.28, 3.36, 2.98), (.18, .13, .15), 1), ((.42, 3.4, 2.95), (.17, .14, .15), 0)): lump(c, h_, red)
    ch = Frame(None, (.05, 3.62, 2.84), rotm((24, 28, -12)))   # the morsel of the hour: a bit of battlement, merlons and all
    for x, y, h_ in ((-.17, 0, (.2, .14, .17)), (.2, .01, (.18, .14, .17)), (0, .24, (.3, .13, .16)), (-.2, .46, (.12, .13, .16)), (.2, .45, (.12, .12, .16))): lump(ch.w((x, y, 0)), h_, 0, 'chunk', (24, 28, -12)) if False else (Q.block(ch.w((x, y, 0)), h_, ch.R, 'chunk'), clay.append(0))
    for i, (x, y, z) in enumerate(((0, 4.3, -.45), (.4, 4.2, -.3), (-.4, 4.2, -.3), (0, 4.0, 0))): lump((x, y, z), ((.2, .15, .16), (.13, .1, .1), (.16, .13, .15), (.12, .11, .1))[i], i % 2, 'rub%d' % (i + 1))
    m.part('maw', h=.12, mat='glow', col='#ff7a1e', bone='maw', noAO=True).ellipsoid((0, 3.6, 1.62), (.6, .26, .5))
    m.part('eyes', h=.034, mat='glow', col='#ffc04a', bone='head', noAO=True, mirror=True).ellipsoid((.33, 4.13, 2.21), (.125, .07, .065), rot=(0, 22, 22)); m.part('pupils', h=.022, mat='void', col='#160702', bone='head', noAO=True, mirror=True).ellipsoid((.325, 4.13, 2.27), (.024, .062, .02), rot=(0, 18, 8))

    # ---- horns like battering rams, both snapped on somebody's gate
    def horn(v): v.col[:] *= (.7 + .55 * nz(v, 4))[:, None]; tint(v, (v.nrm[:, 1] - .2) * .4, '#8a7250'); tint(v, (.45 - v.ao) * 1.5, DEEP); [tint(v, ((v.pos - c) @ n > -.05) * (v.nrm @ n > .35) * (v.pos[:, 0] * c[0] > 0) * (.55 + .45 * (np.linalg.norm(v.pos - c, axis=1) < .19)), '#cdb287') for c, n in ends]
    hl = [(.5, 4.42, 1.35, .3), (1.04, 4.74, 1.3, .345), (1.52, 4.68, 1.72, .335), (1.62, 4.42, 2.28, .315), (1.5, 4.2, 2.8, .3)]; hr = [(-.5, 4.42, 1.35, .28), (-1.0, 4.7, 1.32, .32), (-1.4, 4.62, 1.72, .31), (-1.46, 4.42, 2.12, .3), (-1.4, 4.3, 2.4, .29)]
    ends = [(np.array([1.52, 4.23, 2.74]), unit((-.05, -.3, .95))), (np.array([-1.44, 4.42, 2.16]), unit((-.35, .25, .9)))]
    hp = m.part('horns', h=.12, mat='horn', col=HORN, bone='head', k=.03, paint=horn, disp=('rings', .02, 2.2))
    for pts, (c, n), nt in ((hl, ends[0], (1.76, 4.4, 2.72)), (hr, ends[1], (-1.24, 4.6, 2.2))):
        with hp.group(): hp.tube(pts, n=16); hp.plane(n, c, op='clip'); hp.cone(nt, .02, .17, .2, rot=(75, 0, 0), op='sub')

    # ---- iron: what they tried to hold him with
    def iron(v): v.col[:] *= (.75 + .5 * nz(v, 6))[:, None]; tint(v, nz(v, 4, 7) * 2.6 - 1.45, RUST); tint(v, (.45 - v.ao) * 1.4, '#1a1518')
    ir = m.part('iron', h=.1, mat='iron', col=IRON, rigid=True, paint=iron); sk = m.part('shackles', h=.13, mat='iron', col=IRON, rigid=True, paint=iron)
    def band(c, ax, R, r, bone, studs=0, ir=ir): ax = unit(ax); x = unit(np.cross(ax, (.1, .2, .97))); M = np.column_stack([x, ax, np.cross(x, ax)]); hoop(ir, np.asarray(c), R, r, M, bone=bone); [ir.sphere(np.asarray(c) + M @ [(R + r) * np.sin(a), 0, (R + r) * np.cos(a)], r * .85, bone=bone) for a in np.arange(studs) * 2 * np.pi / max(studs, 1)]
    band((2.25, 1.5, .64), (-.08, -.87, .48), .74, .17, 'armL.L', 5, sk); band((-1.85, 1.2, .63), (.11, -.88, .46), .36, .11, 'armL.R', 4, sk); band((1.6, 4.5, 2.1), (-.1, -.42, .9), .33, .09, 'head'); band((1.28, 4.76, 1.48), (.72, .02, .7), .345, .085, 'head'); band((-1.42, 4.55, 1.88), (-.2, -.35, .9), .32, .085, 'head')
    cn = m.part('chain', h=.076, mat='iron', col='#5b5a66', rigid=True, paint=iron); st = [(.135 * np.cos(a), .215 * np.sin(a)) for a in np.linspace(0, 2 * np.pi, 13)]
    for x, z, ys, sd in ((2.85, .35, (1.06, .74, .42, .13), 'L'), (-2.3, .3, (1.0, .7, .4), 'R')):
        for i, y in enumerate(ys): c, s = np.cos(i * 1.57), np.sin(i * 1.57); cn.tube([(x + a * c + (.12 * i if y < .2 else 0), y + b * (.35 if y < .2 else 1), z + a * s + (b if y < .2 else 0), .062) for a, b in st], n=14, bone='ch%s%d' % (sd, 1 + (i > 1)))

    # ---- colours of the keeps he has eaten
    TORN = [(-.4, .06), (.4, .06), (.41, -.4), (.3, -.72), (.22, -.5), (.1, -1.0), (0, -.66), (-.1, -.98), (-.2, -.7), (-.3, -1.12), (-.42, -.5)]
    def banner(name, col, dev, bn, top, bot, R1, tail, R2, w=1., l=1.):
        def f(v): dev(v); v.col[:] *= (.62 + .5 * nz(v, 3, 1))[:, None]; tint(v, (.4 - v.ao) * 1.3, SOOT)
        b = m.part(name, h=.1, mat='cloth', col=col, k=.05, paint=f, disp=('lump', .03, 2.1)); top, bot = np.array(top), np.array(bot); b.box((top + bot) / 2, (.39 * w, np.linalg.norm(top - bot) / 2 + .03, .032), R=R1, bone=bn); b.extrude([(x * w, y * l) for x, y in TORN], .032, at=tail, R=R2, bone=bn + 'b')
        ir.capsule(top + R1 @ [-.46 * w, .02, 0], top + R1 @ [.46 * w, .02, 0], .055, bone=bn)
    pale = lambda v, w: tint(v, w * .9, '#cfc3a4')
    banner('banBlue', '#35549a', lambda v: pale(v, (np.abs(v.x + .17) < .1) & (v.y < 5.9) | (np.abs(v.z - .22) < .1) & (v.y < 5.6)), 'ban1', (-.12, 6.42, -.4), (-.15, 5.47, -.12), rotm((-16, 0, 2)), (-.15, 5.47, -.1), rotm((-63, 3, 3)), 1.0, 1.0)
    banner('banRed', '#8f2b28', lambda v: pale(v, np.abs(np.hypot(v.x + .1, v.y - 5.4) - .22) < .06), 'ban2', (-.1, 6.52, -2.2), (-.1, 5.45, -2.22), rotm((1, 0, 0)), (-.1, 5.45, -2.22), rotm((-4, 0, 3)), 1.05, 1.2)
    a, R, L, Hw = w2; o = unit((R[0, 2], 0, R[2, 2])); q = a + R @ [L / 2, Hw + .02, .3]; RB = np.column_stack([np.cross((0, 1, 0), o), (0, 1, 0), o]); banner('banOchre', '#a8792c', lambda v: tint(v, (np.sin(v.y * 9) > .35) * .85, '#3f4a2a'), 'ban3', q, q - (0, .62, 0), RB, q - (0, .62, 0), RB @ rotm((-6, 0, -4)), .85, .9)

    # ---- fire in the deep cracks
    lv = m.part('lava', h=.074, mat='glow', col='#f0500e', noAO=True, k=.01); cuts = []
    def crack(pts, d, bone, r=.048, jag=.2):
        P = np.array(pts, float)
        for _ in range(2): P = np.insert(P, np.arange(1, len(P)), (P[1:] + P[:-1]) / 2 + rnd.uniform(-jag, jag, (len(P) - 1, 3)), axis=0); jag *= .55
        P = hug(hd, P, d); u = np.linspace(0, 1, len(P)); cuts.append((P, unit(d), r * np.clip(np.minimum(u, 1 - u) * 5, .3, 1) * rnd.uniform(.65, 1.15, len(P)), bone)); veins.append(P)
    fw, dn = (0, 0, -1), (0, -1, 0)
    crack([(2.45, 2.35, 1.6), (2.1, 1.95, 1.8), (2.4, 1.6, 1.9)], fw, 'armL.L'); crack([(2.1, 1.95, 1.8), (1.8, 1.75, 1.8)], fw, 'armL.L', .04); crack([(1.65, 3.75, 1.7), (2.05, 3.3, 1.5), (1.95, 2.9, 1.4)], fw, 'armU.L'); crack([(3.4, 3.6, .2), (3.4, 3.1, .3), (3.4, 2.8, .05)], (-1, 0, 0), 'armU.L', .05)
    crack([(-1.5, 3.6, 1.4), (-1.85, 3.1, 1.3), (-1.75, 2.75, 1.2)], fw, 'armU.R', .045); crack([(-2.05, 2.3, 1.2), (-1.85, 1.9, 1.3), (-2.0, 1.55, 1.4)], fw, 'armL.R', .045)
    crack([(-.05, 3.1, 1.9), (.35, 2.75, 1.8), (.25, 2.35, 1.6)], fw, 'chest'); crack([(-.1, 3.0, 1.9), (-.45, 2.7, 1.8), (-.4, 2.3, 1.6)], fw, 'chest')
    crack([(-.75, 6, .75), (-.7, 6, .2), (-.95, 6, -.35), (-.72, 6, -.8)], dn, 'chest', .06); crack([(.35, 6, .95), (.36, 6, .45), (.25, 6, .0), (.55, 6, -.45)], dn, 'chest', .06); crack([(.95, 6, .1), (1.0, 6, -.45), (.85, 6, -.8)], dn, 'chest', .05)
    for s in (1, -1): crack([(s * 2.2, 3.75, -.75), (s * 2.2, 3.2, -1.0), (s * 2.2, 2.75, -.85)], (-s, 0, 0), 'spine', .055); crack([(s * .35, 3.5, -3.2), (s * .6, 3.0, -3.2), (s * .45, 2.5, -3.2)], (0, 0, 1), 'hips', .05)
    for P, d, r, bone in cuts: rope(hd, P, r + .045, op='sub', k=.04, bone=bone, disp=None); rope(lv, P + d * .05, np.maximum(r, .03), bone=bone)
    return m
