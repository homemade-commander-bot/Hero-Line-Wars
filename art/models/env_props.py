"""Set dressing around the lanes. `team` cloth takes the side's colour."""
from env_kit import *

def statue(d):
    """champion of an older war: d stands guard with sword and round shield, k is broken at the waist, helm fallen beside the plinth"""
    m = Env('env_statue_' + ('d' if d else 'k'), 4.2, ((-1.6, -.5, -1.6), (1.6, 4.9, 1.8)), ao=.5, ratio=.11, err=.013); r = m.r; C = '#9a917f' if d else '#5f5b69'; p = m.part('pl', h=.075, mat=STONE); p.box((0, .15, 0), (.95, .35, .95), rnd=.05, col=LIME2 if d else SLATE2); p.box((0, .85, 0), (.72, .45, .72), rnd=.04, col=LIME if d else SLATE); p.box((0, 1.34, 0), (.84, .08, .84), rnd=.03, col=C)
    s = m.part('fig', h=.055, mat=STONE, col=C, k=.06)
    s.capsule((-.2, 1.42, .04), (-.17, 2.3, 0), .17, .2); s.capsule((.22, 1.42, .14), (.17, 2.3, .02), .17, .2); s.box((-.2, 1.46, .12), (.14, .08, .24), rnd=.04); s.box((.22, 1.46, .22), (.14, .08, .24), rnd=.04); s.skirt((0, 2.5, 0), .30, .46, .75, folds=8, amp=.03)
    if d:
        s.ellipsoid((0, 2.72, 0), (.36, .42, .27)); s.ellipsoid((0, 3.05, 0), (.47, .24, .29)); s.sphere((0, 3.52, .03), .22); s.cone((0, 3.72, .0), .19, .03, .14); s.box((0, 3.5, .2), (.03, .16, .05), rnd=.01); s.skirt((0, 3.15, -.16), .34, .62, 1.7, folds=7, amp=.05, arc=(180, 78)); s.ellipsoid((.5, 3.12, 0), (.2, .18, .2), mirror=True)
        s.capsule((-.52, 3.02, 0), (-.62, 2.5, .18), .13, .11); s.capsule((-.62, 2.5, .18), (-.42, 2.55, .5), .11, .09); s.cyl((-.5, 2.35, .58), .56, .05, rot=(84, 14, 0), k=0); s.sphere((-.52, 2.36, .66), .14, k=0); s.capsule((.52, 3.02, 0), (.66, 2.52, .12), .13, .11); s.capsule((.66, 2.52, .12), (.5, 2.4, .46), .11, .09)
        w = m.part('sw', h=.045, mat=STONE, col='#aaa190'); w.box((.5, 2.0, .52), (.075, .62, .035), rnd=.01); w.box((.5, 2.62, .52), (.24, .045, .06), rnd=.02); w.capsule((.5, 2.62, .52), (.5, 2.92, .52), .04); w.sphere((.5, 2.96, .52), .07)
    else:
        with s.group(): s.ellipsoid((0, 2.72, 0), (.38, .42, .29)); s.plane((.35, 1, .1), (0, 2.78, 0), op='clip')
        s.skirt((0, 2.75, -.14), .34, .7, 1.45, folds=9, amp=.07, arc=(180, 95)); f = m.part('helm', h=.05, mat=STONE, col=C); f.sphere((1.05, .16, .75), .3); f.tube([(1.2, .3, .6, .08), (1.42, .5, .45, .06), (1.3, .72, .3, .012)], n=9); f.tube([(.9, .32, .95, .08), (.85, .55, 1.2, .06), (.95, .78, 1.15, .012)], n=9); f.box((1.05, .12, 1.03), (.04, .16, .05), rnd=.01); block(f, r, (-1.0, .1, .7), (.3, .18, .24), rot=(12, 30, 8), col=C, chip=1); w = m.part('gs', h=.045, mat='iron', col='#4a4550'); w.box((-.62, 2.0, .3), (.11, .95, .03), rot=(6, 0, 9), rnd=.01); w.box((-.76, 2.92, .4), (.3, .05, .06), rot=(6, 0, 9), rnd=.02)
    return m

def tent():
    m = Env('env_tent', 2.4, ((-1.9, -.3, -2.2), (1.9, 3.0, 2.2)), ao=.6, ratio=.08, err=.014); c = m.part('cloth', h=.06, mat='cloth', col='#8d8169'); t = m.part('stripe', h=.06, mat='team', col='#b0b0ba')
    for s in (-1, 1): c.box((.66 * s, 1.03, 0), (.035, 1.24, 1.5), rot=(0, 0, 32 * s), rnd=.01); [t.box((.70 * s, 1.03, z), (.035, 1.22, .19), rot=(0, 0, 32 * s), rnd=.01) for z in (-.95, .95)]
    c.extrude([(-1.32, 0), (1.32, 0), (0, 2.08)], .03, at=(0, 0, -1.42)); c.extrude([(.12, 0), (1.32, 0), (0, 2.08)], .03, at=(0, 0, 1.42)); w = m.part('pole', h=.045, mat='wood', col=WOOD); w.cyl((0, 2.14, 0), .05, 1.75, rot=(90, 0, 0))
    for z in (-1.55, 1.55): w.capsule((.72, -.1, z), (-.12, 2.42, z), .045); w.capsule((-.72, -.1, z), (.12, 2.42, z), .045)
    return m

def supplies():
    m = Env('env_supplies', 1.2, ((-1.5, -.2, -1.2), (1.5, 1.8, 1.2)), ao=.4, ratio=.12, err=.01); w = m.part('w', h=.05, mat=PLANK, col='#6b4d33'); i = m.part('i', h=.042, mat='iron', col=IRON)
    for (x, y, z, s, yw) in ((-.5, .36, 0, .38, 12), (-.38, 1.0, .05, .27, -20)): w.box((x, y, z), (s, s, s), rot=(0, yw, 0), rnd=.015); [w.box((x, y + k * s * .86, z), (s * 1.07, s * .13, s * 1.07), rot=(0, yw, 0), rnd=.015, col='#523a26') for k in (-1, 1)]
    w.revolve([(0, 0), (.27, 0), (.35, .4), (.27, .8), (0, .8)], at=(.48, 0, -.1), curve=2, col='#5c3f2a'); [i.torus((.48, y, -.1), q, .025) for y, q in ((.16, .315), (.64, .315))]; s = m.part('s', h=.05, mat='cloth', col='#9a8763', k=.08); s.ellipsoid((.95, .22, .42), (.32, .26, .26)); s.ellipsoid((.95, .44, .42), (.12, .14, .1)); s.ellipsoid((.32, .18, .62), (.3, .2, .24)); return m

def cart():
    m = Env('env_cart', 1.5, ((-1.7, -.2, -2.6), (1.7, 2, 2.2)), ao=.5, ratio=.1, err=.012); w = m.part('w', h=.05, mat=PLANK, col='#5f4630'); w.box((0, .78, -.1), (.8, .05, 1.35), rot=(5, 0, 7), rnd=.01); [w.box((.84 * s, 1.03, -.1), (.04, .24, 1.35), rot=(5, 0, 7 + s * 6), rnd=.01) for s in (-1, 1)]; w.box((0, 1.12, -1.42), (.8, .26, .04), rot=(5, 0, 7), rnd=.01); [w.capsule((.45 * s, .72, 1.1), (.42 * s, .08, 2.1), .05) for s in (-1, 1)]; w.capsule((-1.05, .56, -.35), (1.05, .68, -.35), .06)
    for s, a in ((-1, 0), (1, 14)): y = .55 + (.06 if s > 0 else 0); w.torus((1.05 * s, y, -.35), .52, .06, rot=(0, 0, 90 + a), col='#4a3524'); w.sphere((1.05 * s, y, -.35), .11); [w.capsule((1.05 * s, y, -.35), (1.05 * s, y + .5 * np.cos(t), -.35 + .5 * np.sin(t)), .03) for t in np.arange(0, 6.2, 6.283 / 7)]
    h = m.part('h', h=.06, mat='fur', col='#a58a4e', k=.1, disp=('strands', .03, 9)); h.ellipsoid((.05, 1.02, -.5), (.62, .3, .72)); h.ellipsoid((-.3, .94, .4), (.4, .22, .45)); return m

def standard(d):
    m = Env('env_banner_' + ('d' if d else 'k'), 4.4, ((-1.0, -.3, -.6), (1.0, 5.2, .6)), bones={'root': (None, (0, 0, 0)), 'cloth': ('root', (0, 3.75, .06))}, ao=.35, ratio=.12, err=.01, info={'bend': 2.6}); w = m.part('w', h=.045, mat='wood' if d else 'iron', col=WOOD if d else IRON); w.cyl((0, 2.0, 0), .055, 2.2); w.cyl((0, 3.8, .05), .04, .72, rot=(0, 0, 90)); g = m.part('g', h=.035, mat='gold' if d else 'iron', col='#c4943f' if d else IRON)
    if d: g.cyl((0, 4.4, 0), .15, .03, rot=(90, 0, 0)); [g.cone((.25 * np.cos(a), 4.4 + .25 * np.sin(a), 0), .045, .005, .08, rot=(0, 0, np.degrees(a) - 90)) for a in np.arange(0, 6.2, 6.283 / 8)]
    else: g.tube([(0, 4.1, 0, .05), (.26, 4.35, 0, .045), (.1, 4.75, 0, .01)], n=9); g.tube([(0, 4.1, 0, .05), (-.26, 4.35, 0, .045), (-.1, 4.75, 0, .01)], n=9)
    c = m.part('c', h=.05, mat='team', col='#b9b9c4', bone='cloth'); c.extrude([(-.58, 0), (.58, 0), (.58, -2.0), (0, -2.45), (-.58, -2.0)] if d else [(-.58, 0), (.58, 0), (.52, -2.2), (.2, -1.75), (.02, -2.5), (-.25, -1.9), (-.55, -2.3)], .02, at=(0, 3.75, .06)); e = m.part('e', h=.035, mat='gold' if d else 'cloth', col='#c79a48' if d else '#17141a', bone='cloth')
    if d: e.cyl((0, 2.95, .1), .16, .02, rot=(90, 0, 0)); [e.box((.28 * np.cos(a), 2.95 + .28 * np.sin(a), .1), (.07, .02, .02), rot=(0, 0, np.degrees(a)), rnd=.005) for a in np.arange(0, 6.2, 6.283 / 8)]
    else: q = [(np.sin(a) * .34, -np.cos(a) * .34) for a in np.linspace(-2.2, 2.2, 13)] + [(np.sin(a) * .25, .08 - np.cos(a) * .28) for a in np.linspace(2.0, -2.0, 11)]; e.extrude(q, .02, at=(0, 2.9, .1))
    return m

def column():
    m = Env('env_column', 2.6, ((-2.2, -.3, -1.4), (1.2, 3.2, 1.4)), ao=.45, ratio=.09, err=.014); p = m.part('p', h=.07, mat=STONE); p.box((0, .12, 0), (.55, .2, .55), rnd=.04, col='#77706a')
    with p.group(): p.cyl((0, 1.3, 0), .38, 1.2, rnd=.03, col='#8f887c'); [p.capsule((.41 * np.cos(a), .2, .41 * np.sin(a)), (.41 * np.cos(a), 2.7, .41 * np.sin(a)), .055, op='sub') for a in np.arange(0, 6.2, 6.283 / 10)]; p.plane((.4, 1, .25), (0, 2.2, 0), op='clip')
    p.cyl((-1.3, .36, .35), .37, .6, rot=(0, 35, 88), rnd=.04, col='#857e73'); block(p, m.r, (-.7, .14, -.7), (.26, .16, .22), rot=(10, 40, 12), col='#857e73', chip=1); return m

def bones():
    m = Env('env_bones', .9, ((-1.6, -.3, -1.2), (1.6, 1.3, 1.6)), ao=.3, ratio=.16, err=.01); p = m.part('b', h=.05, mat='eye', col='#a3977f'); p.tube([(-1.2, .06, 0, .06), (0, .16, 0, .07), (1.2, .06, 0, .05)], n=12)
    for i, x in enumerate(np.linspace(-.8, .8, 6)): [p.tube([(x, .14, 0, .045), (x + .04, .55 - .03 * i, .45 * s, .04), (x + .1, .42 - .03 * i, .72 * s, .03), (x + .14, .05, .78 * s, .012)], n=9) for s in (-1, 1)]
    k = m.part('s', h=.04, mat='eye', col='#b0a48b', k=.04); k.ellipsoid((1.35, .2, .15), (.24, .2, .2)); k.ellipsoid((1.5, .13, .3), (.17, .11, .13)); k.ellipsoid((1.5, .24, .16), (.07, .06, .06), op='sub'); k.ellipsoid((1.32, .24, .35), (.07, .06, .06), op='sub'); return m

def crystal():
    m = Env('env_crystal', 1.5, ((-1, -.3, -1), (1, 2.2, 1)), ao=.4, ratio=.2, err=.01); r = m.r; c = m.part('c', h=.06, mat='crystal', col='#c03a6a', em=.55)
    for (x, z, H, R, tx, tz) in ((0, 0, 1.6, .22, 4, -6), (.36, .1, 1.05, .16, 8, -24), (-.32, .16, .9, .15, 12, 26), (.05, -.34, .75, .13, -28, 4), (-.2, -.2, .55, .11, -18, 20)):
        with c.group(): c.cyl((x, H * .42, z), R, H * .5, rot=(tx, 0, tz), rnd=.0); R_ = rotm((tx, 0, tz)); [c.plane(tuple(R_ @ np.array([np.cos(a), .62, np.sin(a)])), tuple(np.array([x, H * .42, z]) + R_ @ np.array([0, H * .5, 0])), op='clip') for a in np.arange(0, 6.2, 6.283 / 5)]; [c.plane(tuple(R_ @ np.array([np.cos(a), 0, np.sin(a)])), tuple(np.array([x, H * .42, z]) + R_ @ np.array([np.cos(a), 0, np.sin(a)]) * R * .84), op='clip') for a in np.arange(.3, 6.4, 6.283 / 6)]
    k = m.part('r', h=.07, mat=ROCK); rock(k, r, (0, .02, 0), (.5, .22, .45), col='#4b4650'); return m

def relics():
    m = Env('env_relics', 1.5, ((-1.3, -.3, -1.1), (1.3, 1.9, 1.1)), ao=.3, ratio=.14, err=.008); s = m.part('s', h=.04, mat='iron', col='#6a645f'); w = m.part('w', h=.045, mat='wood', col='#4d3727')
    for (x, z, H, rx, rz) in ((-.4, .1, 1.1, 8, 14), (.25, -.25, .95, -12, -9)): R_ = rotm((rx, 0, rz)); o = lambda y: tuple(np.array([x, 0, z]) + R_ @ np.array([0, y, 0])); s.box(o(H * .4), (.07, H * .5, .022), rot=(rx, 0, rz), rnd=.005); s.box(o(H * .92), (.21, .035, .045), rot=(rx, 0, rz), rnd=.01); w.capsule(o(H * .92), o(H * 1.15), .035)
    w.cyl((.75, .2, .4), .46, .045, rot=(62, 20, 0), rnd=.02); s.torus((.75, .2, .4), .46, .04, rot=(62, 20, 0)); s.sphere((.77, .25, .45), .13); w.capsule((-1.0, .05, -.5), (.1, .12, -.75), .035); s.cone((.25, .13, -.78), .07, .005, .16, rot=(0, 0, -86)); return m

def lantern():
    m = Env('env_lantern', 2.6, ((-.4, -.3, -.5), (1.1, 3.1, .5)), ao=.25, ratio=.14, err=.007, info={'fire': [.62, 1.98, 0]}); w = m.part('w', h=.04, mat='iron', col='#3a353c'); w.tube([(0, -.1, 0, .055), (0, 1.6, 0, .045), (.05, 2.35, 0, .04), (.32, 2.66, 0, .036), (.62, 2.5, 0, .03), (.62, 2.3, 0, .014)], n=22); w.cone((.62, 2.23, 0), .17, .03, .07); w.cyl((.62, 1.77, 0), .13, .025); [w.capsule((.62 + .11 * np.cos(a), 1.78, .11 * np.sin(a)), (.62 + .13 * np.cos(a), 2.18, .13 * np.sin(a)), .014) for a in np.arange(.4, 6.2, 6.283 / 4)]; g = m.part('g', h=.045, mat='glow', col='#ffb04a', em=.3); g.ellipsoid((.62, 1.98, 0), (.075, .13, .075)); return m

def make(): return pick({'env_statue_d': lambda: statue(True), 'env_statue_k': lambda: statue(False), 'env_tent': tent, 'env_supplies': supplies, 'env_cart': cart, 'env_banner_d': lambda: standard(True), 'env_banner_k': lambda: standard(False), 'env_column': column, 'env_bones': bones, 'env_crystal': crystal, 'env_relics': relics, 'env_lantern': lantern})
