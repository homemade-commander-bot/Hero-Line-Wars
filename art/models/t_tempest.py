"""Tarvek's Tempest Coil - he says it is perfectly safe. He says it from over there."""
from sculpt import *
from tower_kit import *

BALL = np.array([0, 2.22, 0])


def zap(v): v.em[:] = 1.7 + .9 * np.sin(v.x * 31) * np.sin(v.y * 27 + v.z * 23)


def make():
    B = {'ball': ('body', tuple(BALL)), 'spin': ('body', (0, 1.16, 0)), 'arc1': ('body', tuple(BALL)), 'arc2': ('body', tuple(BALL)), **flagbones((-.7, .45, -.48), 1.75)}
    pr = []
    for i, a in enumerate((0, 120, 240)):
        d = np.array([np.sin(np.radians(a)), 0, np.cos(np.radians(a))]); pr.append(d); B['prong%d' % i] = ('body', tuple(d * .24 + (0, 1.72, 0)))
    m = tower('t_tempest', B, 2.75, info={'mouth': [0, 2.22, 0]})
    w = wood(m, 'plinth', h=.06, col=OAK2); w.cyl((0, .5, 0), .52, .11, rnd=.04)
    c = m.part('core', h=.05, mat='leather', col='#3a2a26', bone='body', rigid=True); c.cone((0, 1.14, 0), .27, .17, .58)
    cu = brass(m, 'coil', h=.042, col=COPPER)
    for i in range(7): cu.torus((0, .72 + i * .155, 0), .4 - i * .032, .062)
    cu.cyl((0, 1.76, 0), .29, .06, rnd=.025)
    for i, d in enumerate(pr):
        p = brass(m, 'prong%d' % i, 'prong%d' % i, h=.04, col=COPPER)
        p.tube([(*(d * .24 + (0, 1.72, 0)), .085), (*(d * .62 + (0, 1.98, 0)), .068), (*(d * .66 + (0, 2.34, 0)), .052), (*(d * .43 + (0, 2.6, 0)), .03)], n=14)
        t = brass(m, 'tip%d' % i, 'prong%d' % i, h=.032); t.sphere(d * .43 + (0, 2.61, 0), .075)
    s = brass(m, 'spinner', 'spin', h=.036); s.torus((0, 1.16, 0), .56, .035)
    for a in range(0, 360, 90):
        d = np.array([np.sin(np.radians(a)), 0, np.cos(np.radians(a))]); s.capsule(d * .28 + (0, 1.16, 0), d * .56 + (0, 1.16, 0), .025, .025); s.sphere(d * .57 + (0, 1.16, 0), .085)
    neck = brass(m, 'cup', h=.035); neck.cone((0, 1.9, 0), .1, .18, .09)
    g = m.part('ball', h=.048, mat='crystal', col='#bfe2ff', bone='ball', rigid=True, noAO=True, paint=zap); g.sphere(BALL, .29)
    for bn, k in (('arc1', 0), ('arc2', 1)):
        arc = glow(m, bn, '#dff2ff', bn, h=.018)
        for j in range(3):
            d = rotm((0, j * 120 + k * 60, 0)) @ (0, 0, 1); y = .14 if k == 0 else -.12; side = np.array([d[2], 0, -d[0]])
            pts = [BALL + d * .26, BALL + d * .36 + side * .07 + (0, y, 0), BALL + d * .46 - side * .06 + (0, y * .4, 0), BALL + d * .62 + (0, y * 1.6, 0)]
            arc.tube([(*q, r) for q, r in zip(pts, (.028, .024, .02, .012))], n=3)
    wr = rope(m, 'wires', h=.024, col='#2c2430')
    for a in (50, 165, 285):
        d = rotm((0, a, 0)) @ (0, 0, 1); wr.tube([(*(d * .76 + (0, .42, 0)), .03), (*(d * .7 + (0, .85, 0)), .028), (*(d * .42 + (0, .95, 0)), .028), (*(d * .28 + (0, 1.3, 0)), .028)], n=12)
        kn = brass(m, 'knob%d' % a, h=.035); kn.cyl(d * .76 + (0, .46, 0), .08, .06)
    pennant(m, (-.7, .45, -.48), 1.75)
    m.keep = {'arc1': 2, 'arc2': 2, 'spinner': 1.4}
    return m
