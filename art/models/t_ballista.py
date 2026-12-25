"""Tarvek's Ballista - one crossbow, far too big, very well oiled."""
from sculpt import *
from tower_kit import *

O = (0, 1.52, .0)


def make():
    m = tower('t_ballista', {**crossbow_bones(O), **flagbones((-.55, .5, -.6), 1.9)}, 2.6, info={'mouth': [0, 1.7, 1.35]})
    br = brass(m, 'turntable', h=.055); br.cyl((0, .45, 0), .6, .06, rnd=.02); br.torus((0, .5, 0), .58, .045)
    for a in range(0, 360, 45): br.sphere((.6 * np.sin(np.radians(a)), .47, .6 * np.cos(np.radians(a))), .07)
    w = wood(m, 'frame')
    for x in (.27, -.27):
        w.box((x, .96, .02), (.085, .5, .14), rnd=.025); w.capsule((x * 1.5, .5, -.42), (x, 1.18, -.04), .07, .065); w.capsule((x * 1.5, .5, .42), (x, 1.18, .08), .07, .065)
    w.box((0, .62, 0), (.36, .08, .17), rnd=.025)
    ir = iron(m, 'pivot', h=.045); gear(ir, (.4, 1.06, .02), .24, 'x', 10); gear(ir, (.4, .74, .2), .13, 'x', 7)
    ir.cyl((0, 1.36, .02), .055, .44, rot=(0, 0, 90))
    crossbow(m, O)
    pennant(m, (-.55, .5, -.6), 1.9)
    return m
