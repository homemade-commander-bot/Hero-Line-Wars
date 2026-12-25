"""Tarvek's Citadel - every machine he ever built, stacked on a keep and told to behave."""
from sculpt import *
from tower_kit import *

O = (0, 3.62, 0); BOW = .78; TP = .5


def courses(v):
    a = np.arctan2(v.x, v.z); row = np.floor(v.y / .27); u = a * 6.5 + .5 * (row % 2); k = np.floor(u)
    v.col[:] *= (.82 + .34 * (np.abs(np.sin(k * 12.9 + row * 78.2) * 43.7) % 1))[:, None]
    mortar = (np.abs(v.y / .27 - row - .5) > .43) | (np.abs(u - k - .5) > .46); v.col[mortar & (np.abs(v.nrm[:, 1]) < .6)] *= .55
    w = np.clip((.95 - v.y) * 1.6, 0, .6) * np.clip(np.sin(v.x * 6) * np.sin(v.z * 7) + .6, 0, 1); v.col[:] = v.col * (1 - w[:, None]) + lin('#56702e') * w[:, None]


def make():
    FL = (-.62, 3.05, -.86); C = np.array([1.34, 2.05, .12])
    B = {'turret': ('body', (0, 3.2, 0)), **crossbow_bones(O, BOW, 'turret'), 'gem': ('body', tuple(C)), 'halo': ('body', tuple(C)), 'spin': ('body', (-1.34, 2.3, .1)), 'ball': ('body', (-1.34, 2.66, .1)),
         'fire': ('body', (0, 1.55, 1.42)), **flagbones(FL, 1.45, 1.1)}
    m = tower('t_citadel', B, 4.6, R=1.9, budget=8500, top=TP, info={'mouth': [0, 3.75, 1.0]})
    k = m.part('keep', h=.085, mat='stone', col='#8a8478', bone='body', rigid=True, paint=courses)
    k.revolve([(0, TP - .05), (1.28, TP - .05), (1.13, .95), (1.02, 1.3), (.98, 2.75), (1.04, 2.85), (0, 2.85)])
    d = m.part('deck', h=.07, mat='stone', col='#9a9384', bone='body', rigid=True, paint=courses)
    d.cyl((0, 2.98, 0), 1.2, .15, rnd=.04)
    for i in range(11):
        a = (i + .5) / 11 * 2 * np.pi; d.box((1.1 * np.sin(a), 3.25, 1.1 * np.cos(a)), (.19, .15, .1), rot=(0, np.degrees(a), 0), rnd=.03)
    for i in range(14):
        a = i / 14 * 2 * np.pi; d.box((1.04 * np.sin(a), 2.72, 1.04 * np.cos(a)), (.07, .13, .14), rot=(0, np.degrees(a), 0), rnd=.025, col='#6e6a62')
    wn = glow(m, 'windows', '#ffc45a', h=.038)
    fr = iron(m, 'frames', h=.038)
    for a, y in ((32, 2.2), (-32, 2.2), (140, 1.5), (-140, 2.1), (180, 1.2), (125, 2.3), (-58, 1.35), (58, 1.3)):
        s, c = np.sin(np.radians(a)), np.cos(np.radians(a)); r = 1.01
        wn.box((r * s, y, r * c), (.065, .12, .035), rot=(0, a, 0), rnd=.02); fr.box((r * s, y - .15, r * c), (.11, .03, .065), rot=(0, a, 0)); fr.box((r * s, y + .15, r * c), (.11, .035, .065), rot=(0, a, 0))
    dr = wood(m, 'door', h=.05, col=OAK2); dr.box((0, .84, -1.13), (.27, .36, .06), rnd=.03); dr.cyl((0, 1.18, -1.13), .27, .06, rot=(90, 0, 0))
    # turntable and ballista on top
    tt = brass(m, 'turntable', 'turret', h=.06); tt.cyl((0, 3.19, 0), .62, .07, rnd=.02); tt.torus((0, 3.23, 0), .6, .05)
    ya = wood(m, 'yoke', 'turret', h=.055)
    for x in (.22, -.22): ya.box((x, 3.38, 0), (.07, .22, .13), rnd=.025)
    crossbow(m, O, BOW, 'turret')
    # flame mouth, front
    bz = brass(m, 'maw', h=.055, col='#9c6a30')
    with bz.group(): bz.ellipsoid((0, 1.55, 1.05), (.46, .42, .42)); bz.ellipsoid((0, 1.5, 1.42), (.28, .2, .3), op='sub', k=.04)
    bz.torus((0, 1.5, 1.4), .27, .055, rot=(90, 0, 0), ez=.75)
    for x in (.3, -.3): bz.tube([(x * .7, 1.8, 1.25, .1), (x * 1.5, 2.02, 1.15, .06), (x * 1.9, 2.18, .95, .012)], n=8, col='#c9ab74')
    ey = glow(m, 'mawEyes', '#ffd04a', h=.03)
    for x in (.21, -.21): ey.ellipsoid((x, 1.77, 1.39), (.09, .055, .05), rot=(0, 0, x * 80))
    tg = m.part('mawGlow', h=.045, mat='ember', col='#ff6a14', bone='body', rigid=True, paint=lambda v: v.em.__iadd__(1.4)); tg.ellipsoid((0, 1.47, 1.27), (.23, .14, .12))
    fl = glow(m, 'flames', '#ffa424', 'fire', h=.03)
    for x, r, l in ((0, .11, .17), (.13, .07, .11), (-.13, .075, .12)): fl.cone((x, 1.46 + l * .6, 1.43), r, .008, l, rot=(18, 0, 0))
    # frost crystal, left side
    br = brass(m, 'cradle', h=.048)
    br.capsule((.95, 1.55, .12), (1.34, 1.62, .12), .1, .085); br.cone((1.34, 1.68, .12), .12, .23, .08)
    br.torus((1.34, 1.72, .12), .25, .045)
    g = m.part('crystal', h=.05, mat='crystal', col='#a8dcf5', bone='gem', rigid=True, noAO=True, paint=lambda v: v.em.__iadd__(.35 + .5 * np.clip(np.sin(v.x * 19 + v.y * 13), 0, 1)))
    g.cone(C + (0, .24, 0), .24, .008, .26); g.cone(C - (0, .15, 0), .008, .24, .15)
    ha = brass(m, 'halo', 'halo', h=.036); ha.torus(C, .4, .03, rot=(16, 0, 14)); [ha.sphere(C + rotm((16, 0, 14)) @ np.array([.4 * np.sin(a), 0, .4 * np.cos(a)]), .065) for a in (0, 2.1, 4.2)]
    ic = m.part('ice', h=.036, mat='crystal', col='#9fd4ee', bone='body', rigid=True, noAO=True)
    for dx, dz, L in ((.2, 0, .2), (.05, .2, .14), (.05, -.2, .17)): ic.cone((1.34 + dx, 1.66 - L, .12 + dz), .006, .07, L)
    # coil, right side
    cu = brass(m, 'coil', h=.045, col=COPPER)
    cu.capsule((-.95, 1.5, .1), (-1.34, 1.58, .1), .1, .09); cu.capsule((-1.34, 1.55, .1), (-1.34, 2.5, .1), .11, .07)
    for i in range(4): cu.torus((-1.34, 1.74 + i * .16, .1), .24 - i * .025, .058)
    sp = brass(m, 'spinner', 'spin', h=.034); sp.torus((-1.34, 2.3, .1), .29, .028); [sp.sphere((-1.34 + .29 * np.sin(a), 2.3, .1 + .29 * np.cos(a)), .06) for a in (0, 2.1, 4.2)]
    bl = m.part('ball', h=.042, mat='crystal', col='#bfe2ff', bone='ball', rigid=True, noAO=True, paint=lambda v: v.em.__iadd__(1.8)); bl.sphere((-1.34, 2.66, .1), .19)
    # banners: the great one behind, two hung from the battlements
    pennant(m, FL, 1.45, L=1.1, H=.72, name='banner')
    for i, a in enumerate((42, -42)):
        s, c = np.sin(np.radians(a)), np.cos(np.radians(a))
        hb = m.part('hang%d' % i, h=.05, mat='team', col='#d4d4d4', bone='body', rigid=True)
        hb.extrude([(-.2, .42), (.2, .42), (.2, -.4), (0, -.24), (-.2, -.4)], .025, at=(1.22 * s, 2.55, 1.22 * c), rot=(0, a, 0))
        rod = brass(m, 'rod%d' % i, h=.035); t = np.array([c, 0, -s]) * .26; rod.capsule(np.array([1.21 * s, 2.99, 1.21 * c]) - t, np.array([1.21 * s, 2.99, 1.21 * c]) + t, .04, .04)
    m.keep = {'windows': 2, 'spinner': 1.4, 'halo': 1.4, 'mawEyes': 1.6}
    return m
