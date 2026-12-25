"""Tarvek's Splinter Drum - a crank, a barrel, and every stake he could find."""
from sculpt import *
from tower_kit import *

C = np.array([0, 1.52, .08])


def make():
    B = {'drum': ('body', tuple(C)), 'crank': ('body', (.72, 1.3, -.42)), **flagbones((-.45, .5, -.68), 1.95)}
    m = tower('t_splinter', B, 2.6, info={'mouth': [0, 1.52, 1.1]})
    br = brass(m, 'turntable', h=.055); br.cyl((0, .45, 0), .6, .06, rnd=.02); br.torus((0, .5, 0), .58, .045)
    w = wood(m, 'yoke')
    for x in (.6, -.6):
        w.box((x, 1.0, .0), (.075, .58, .2), rnd=.025); w.capsule((x * .5, .5, -.5), (x, 1.2, -.1), .06, .06)
    w.box((0, .68, -.05), (.6, .08, .15), rnd=.025); w.capsule((0, .5, 0), (0, .95, .02), .14, .11)
    ax = iron(m, 'axle', h=.045); ax.cyl((0, C[1], C[2]), .07, .72, rot=(0, 0, 90))
    for x in (.69, -.69): ax.cyl((x, C[1], C[2]), .15, .045, rot=(0, 0, 90))
    d = wood(m, 'barrel', 'drum', h=.06, col=OAK2); d.cyl(C, .38, .42, rot=(90, 0, 0), rnd=.06)
    hp = brass(m, 'hoops', 'drum', h=.05)
    for z in (-.34, .02, .38): hp.torus(C + (0, 0, z), .38, .05, rot=(90, 0, 0))
    hp.ellipsoid(C + (0, 0, .43), (.17, .17, .14))
    st = wood(m, 'stakes', 'drum', h=.034, col='#a67c48'); tp = iron(m, 'tips', 'drum', h=.03, col='#b4b2c0')
    def stake(base, d, L=.36):
        d = unit(d); a = base + d * L; st.capsule(base, a, .052, .04); tp.capsule(a, a + d * .15, .045, .006)
    for j, z in enumerate((-.19, .2)):
        for i in range(9):
            a = (i + .5 * j) / 9 * 2 * np.pi; n = np.array([np.cos(a), np.sin(a), 0]); stake(C + n * .34 + (0, 0, z), n + (0, 0, .25 * j))
    for i in range(7):
        a = i / 7 * 2 * np.pi; n = np.array([np.cos(a), np.sin(a), 0]); stake(C + n * .25 + (0, 0, .4), n * .42 + (0, 0, 1), .3)
    cr = iron(m, 'crankw', 'crank', h=.034); gear(cr, (.72, 1.3, -.42), .2, 'x', 9, .035)
    cr.capsule((.8, 1.3, -.42), (.8, 1.58, -.42), .04, .035); hd = wood(m, 'handle', 'crank', h=.03); hd.capsule((.78, 1.58, -.42), (1.0, 1.58, -.42), .05, .05)
    cg = iron(m, 'cog', h=.04); gear(cg, (.7, 1.52, -.18), .17, 'x', 8, .03)
    pennant(m, (-.45, .5, -.68), 1.95)
    m.keep = {'tips': 1.4, 'stakes': 1.2}
    return m
