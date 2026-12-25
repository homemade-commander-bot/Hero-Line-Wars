"""Tarvek's Dragon Mortar - cast from a skull he insists he found already empty."""
from sculpt import *
from tower_kit import *

BRONZE, BRONZE2 = '#9c6a30', '#7a4e26'
P = np.array([0, 1.08, -.1]); A = 42                   # trunnion, muzzle pitch from vertical


def make():
    B = {'barrel': ('body', tuple(P)), 'bellows': ('body', (.66, .62, -.3)), 'fire': ('barrel', tuple(P + rotm((A, 0, 0)) @ (0, .9, 0))), **flagbones((-.5, .45, -.66), 1.9)}
    R = rotm((A, 0, 0)); B['jaw'] = ('barrel', tuple(P + R @ (0, .48, .26)))
    m = tower('t_flame', B, 2.55, info={'mouth': list(P + R @ (0, 1.05, 0))})
    W = lambda x, y, z: P + R @ np.array([x, y, z])
    b = brass(m, 'breech', 'barrel', h=.058, col=BRONZE)
    with b.group():
        b.revolve([(0, -.45), (.34, -.4), (.48, -.16), (.46, .14), (.36, .38), (.37, .62), (.45, .92), (0, .92)], at=P, rot=(A, 0, 0))
        b.cyl(W(0, .85, 0), .3, .42, rot=(A, 0, 0), op='sub')
    for y, r in ((-.2, .48), (.36, .37)): b.torus(W(0, y, 0), r, .06, rot=(A, 0, 0), col=BRONZE2)
    # dragon head: brow, snout ridge, horns round the muzzle
    for x in (.3, -.3):
        b.ellipsoid(W(x, .76, -.22), (.15, .18, .13), rot=(A, 0, 0), col=BRONZE2)
    b.tube([(*W(0, .2, -.45), .07), (*W(0, .62, -.42), .09), (*W(0, .96, -.4), .1)], n=8, col=BRONZE2)
    h = m.part('horns', h=.038, mat='horn', col='#c9ab74', bone='barrel', rigid=True)
    for x in (.3, -.3):
        h.tube([(*W(x, .72, -.3), .09), (*W(x * 1.7, .46, -.46), .06), (*W(x * 2.0, .14, -.48), .012)], n=10)
    ey = glow(m, 'eyes', '#ffb42a', 'barrel', h=.03)
    for x in (.3, -.3): ey.ellipsoid(W(x * 1.12, .8, -.32), (.075, .09, .06), rot=(A, 0, 0))
    t = m.part('teeth', h=.028, mat='bone', col='#dccba2', bone='barrel', rigid=True, noAO=True)
    for i in range(7):
        a = np.radians(-105 + i * 35); t.cone(W(.38 * np.sin(a), 1.02, -.38 * np.cos(a)), .055, .006, .12 if i % 3 else .16, rot=(A, 0, 0))
    j = brass(m, 'jaw', 'jaw', h=.048, col=BRONZE2)
    j.tube([(*W(-.43, .7, .1), .08), (*W(-.34, .9, .36), .09), (*W(0, .98, .5), .11), (*W(.34, .9, .36), .09), (*W(.43, .7, .1), .08)], n=14)
    tj = m.part('jteeth', h=.028, mat='bone', col='#dccba2', bone='jaw', rigid=True, noAO=True)
    for x, z in ((-.28, .4), (-.1, .48), (.1, .48), (.28, .4)): tj.cone(W(x, 1.08, z), .05, .006, .11, rot=(A, 0, 0))
    em = m.part('embers', h=.042, mat='ember', col='#ff6a14', bone='barrel', rigid=True, disp=('plates', .04, 9), paint=lambda v: v.em.__iadd__(1.2)); em.ellipsoid(W(0, .72, 0), (.32, .16, .32), rot=(A, 0, 0))
    fr = glow(m, 'flames', '#ffa424', 'fire', h=.028)
    for x, z, r, l in ((0, 0, .11, .17), (.14, .06, .07, .11), (-.13, -.04, .075, .13)): fr.cone(W(x, .9 + l * .5, z), r, .008, l, rot=(A * .4, 0, 0))
    w = wood(m, 'carriage', h=.06)
    for x in (.56, -.56):
        w.extrude([(-.55, 0), (.5, 0), (.22, .52), (.02, .76), (-.2, .76), (-.42, .4)], .085, at=(x, .4, -.08), rot=(0, -90, 0))
    w.box((0, .55, .25), (.55, .1, .12), rnd=.03, col=OAK2)
    ir = iron(m, 'trunnion', h=.042); ir.cyl(P, .09, .68, rot=(0, 0, 90))
    for x in (.69, -.69): ir.cyl((x, P[1], P[2]), .15, .05, rot=(0, 0, 90)); gear(ir, (x * .96, .62, -.3), .14, 'x', 8, .03)
    bl = rope(m, 'bellows', 'bellows', h=.04, col='#5a3222'); bl.ellipsoid((.72, .62, .32), (.13, .2, .2), disp=('rings', .025, 9))
    bp = iron(m, 'pipe', h=.032); bp.capsule((.7, .55, .24), (.4, .75, -.02), .045, .045)
    pt = m.part('pots', h=.048, mat='leather', col='#a2522e', bone='body', rigid=True); ms = glow(m, 'wicks', '#ff8a1e', h=.028)
    for x, y, z in ((.5, .58, -.55), (.22, .58, -.72), (.36, .9, -.63), (.69, .55, -.24)):
        pt.sphere((x, y, z), .17); pt.cyl((x, y + .17, z), .07, .045, col='#6a3420'); ms.cone((x, y + .29, z), .05, .006, .08)
    pennant(m, (-.5, .45, -.66), 1.9)
    m.keep = {'jaw': 1.2, 'teeth': 1.3, 'jteeth': 1.3}
    return m
