"""Tarvek's Tar Kettle - hot, black, and served at speed."""
from sculpt import *
from tower_kit import *

P = np.array([0, 1.22, .14]); TILT = 20
L = np.array([0, 1.78, -.72])                         # ladle pivot


def coal(v): v.col[:] *= np.clip(.2 + (v.cur + .5) * .9, .1, 1.2)[:, None]; v.em[:] = np.clip(.5 + v.cur * 2.5, 0, 1.8)


def make():
    B = {'pot': ('body', tuple(P)), 'ladle': ('body', tuple(L)), 'glob': ('body', (0, 1.6, .25)), 'drip1': ('pot', (.14, 1.16, .76)), 'drip2': ('pot', (-.34, 1.2, .64)), **flagbones((.66, .5, -.55), 1.9)}
    m = tower('t_tar', B, 2.6, info={'mouth': [0, 1.6, .7]})
    R = rotm((TILT, 0, 0)); W = lambda x, y, z: P + R @ np.array([x, y, z])
    pot = iron(m, 'cauldron', 'pot', h=.06, col='#4c4a55')
    with pot.group(): pot.ellipsoid(P, (.66, .52, .66), rot=(TILT, 0, 0)); pot.ellipsoid(W(0, .04, 0), (.57, .45, .57), rot=(TILT, 0, 0), op='sub'); pot.plane(R @ (0, 1, 0), W(0, .2, 0), op='clip')
    pot.torus(W(0, .2, 0), .62, .065, rot=(TILT, 0, 0))
    for x in (.66, -.66): pot.sphere((x, 1.22, .14), .11)
    bb = brass(m, 'potband', 'pot', h=.05); bb.torus(W(0, -.08, 0), .655, .032, rot=(TILT, 0, 0))
    tar = m.part('tar', h=.055, mat='eye', col='#100c12', bone='pot', rigid=True, noAO=True)
    tar.ellipsoid(W(0, .14, 0), (.58, .07, .58), rot=(TILT, 0, 0))
    for x, z, r in ((.2, .12, .1), (-.24, -.08, .075), (.02, -.26, .055)): tar.sphere(W(x, .18, z), r)
    tar.tube([(*W(.14, .18, .52), .07), (*W(.14, .24, .65), .06), (*W(.14, .08, .7), .045), (*W(.14, -.16, .68), .03)], n=9)
    for bn, x, y, z in (('drip1', .14, 1.11, .77), ('drip2', -.34, 1.14, .67)):
        dr = m.part(bn, h=.028, mat='eye', col='#100c12', bone=bn, rigid=True, noAO=True); dr.sphere((x, y - .04, z), .06); dr.cone((x, y + .04, z), .045, .008, .06)
    tr = iron(m, 'trestle', h=.055)
    for x in (.72, -.72):
        tr.capsule((x * .9, .42, -.35), (x, 1.22, .14), .07, .06); tr.capsule((x * .9, .42, .55), (x, 1.22, .14), .07, .06); tr.cyl((x, 1.22, .14), .1, .07, rot=(0, 0, 90))
    cl = m.part('coals', h=.052, mat='ember', col='#ff5a12', bone='body', rigid=True, disp=('plates', .06, 7), paint=coal); cl.ellipsoid((0, .42, .12), (.55, .18, .5))
    lg = wood(m, 'logs', h=.045, col='#38261a')
    for a in (-35, 40, 100): lg.capsule(np.array([0, .47, .12]) - rotm((0, a, 0)) @ (0, 0, .68), np.array([0, .55, .12]) + rotm((0, a, 0)) @ (0, 0, .68), .075, .07)
    po = wood(m, 'post', h=.055); po.capsule((0, .42, -.72), (0, 1.75, -.72), .12, .09); po.capsule((0, .5, -.3), (0, 1.3, -.7), .06, .06)
    gi = brass(m, 'hinge', h=.045); gear(gi, L, .17, 'x', 8, .11)
    ar = wood(m, 'arm', 'ladle', h=.045, col='#7a4e2a'); ar.capsule(L + (0, .02, -.22), (0, 1.9, .2), .072, .06)
    cw = iron(m, 'weight', 'ladle', h=.05); cw.box(L + (0, -.02, -.24), (.15, .14, .12), rnd=.05)
    bowl = iron(m, 'ladlebowl', 'ladle', h=.04, col='#6a6874')
    with bowl.group(): bowl.sphere((0, 1.9, .36), .24); bowl.sphere((0, 1.93, .36), .19, op='sub'); bowl.plane((0, 1, 0), (0, 1.93, 0), op='clip')
    bowl.torus((0, 1.93, .36), .22, .033)
    lt = m.part('ladletar', h=.04, mat='eye', col='#100c12', bone='ladle', rigid=True, noAO=True); lt.ellipsoid((0, 1.91, .36), (.2, .045, .2))
    gb = m.part('glob', h=.04, mat='eye', col='#100c12', bone='glob', rigid=True, noAO=True); gb.sphere((0, 1.6, .25), .15); gb.sphere((.06, 1.66, .15), .09)
    pennant(m, (.66, .5, -.55), 1.9)
    return m
