"""Tarvek's Frost Orrery - brass rings round a stone colder than it has any right to be."""
from sculpt import *
from tower_kit import *

C = np.array([0, 1.62, 0])


def rime(v):
    w = np.clip((v.nrm[:, 1] - .2) * 1.6 + .25 * np.sin(v.x * 23) * np.sin(v.z * 19 + v.y * 11), 0, .9); v.col[:] = v.col * (1 - w[:, None]) + lin('#cfe4ee') * w[:, None]
def shine(v): v.em[:] = .25 + .9 * np.clip(.5 + .7 * np.sin(v.x * 17 + v.y * 9) * np.sin(v.z * 15 - v.y * 7), 0, 1)


def make():
    B = {'gem': ('body', tuple(C)), 'ring1': ('body', tuple(C)), 'ring2': ('body', tuple(C)), **flagbones((0, 2.42, -.66), .42)}
    m = tower('t_frost', B, 2.75, info={'mouth': [0, 1.7, .5]})
    f = m.part('frame', h=.048, mat='gold', col=BRASS, bone='body', rigid=True, paint=rime)
    f.cyl((0, .48, 0), .5, .09, rnd=.03); f.revolve([(0, .5), (.3, .55), (.18, .75), (.26, .95), (.1, 1.02), (0, 1.02)])
    for a in (60, 180, 300):
        s, c = np.sin(np.radians(a)), np.cos(np.radians(a)); P = lambda r, y: (r * s, y, r * c)
        f.tube([(*P(.55, .45), .085), (*P(.85, 1.1), .065), (*P(.86, 1.8), .055), (*P(.66, 2.35), .05)], n=14); f.sphere(P(.66, 2.4), .09)
    f.torus((0, 2.33, 0), .66, .045)
    ic = m.part('ice', h=.036, mat='crystal', col='#9fd4ee', bone='body', rigid=True, noAO=True, paint=lambda v: v.em.__iadd__(.25))
    for i in range(12):
        a = i / 12 * 2 * np.pi + .2; L = .1 + .09 * ((i * 5) % 3); ic.cone((.66 * np.sin(a), 2.3 - L, .66 * np.cos(a)), .006, .065, L)
    for i in range(6):
        a = i / 6 * 2 * np.pi; ic.cone((.74 * np.sin(a), .52, .74 * np.cos(a)), .11, .006, .17 + .06 * (i % 2), rot=(18 * np.cos(a), 0, -18 * np.sin(a)))
    g = m.part('crystal', h=.05, mat='crystal', col='#a8dcf5', bone='gem', rigid=True, noAO=True, paint=shine)
    g.cone(C + (0, .27, 0), .3, .008, .28); g.cone(C - (0, .24, 0), .008, .3, .25)
    for d, r in (((.24, -.12, .08), .11), ((-.22, -.02, -.12), .13)): g.cone(C + d, r, .006, .2, rot=(d[2] * 120, 0, -d[0] * 130))
    for bn, R, tilt in (('ring1', .72, (24, 0, 8)), ('ring2', .56, (-10, 0, -38))):
        r = brass(m, bn, bn, h=.038); r.torus(C, R, .04, rot=tilt); M = rotm(tilt)
        for a in (0, 120, 240): r.sphere(C + M @ np.array([R * np.sin(np.radians(a)), 0, R * np.cos(np.radians(a))]), .085 if bn == 'ring1' else .07)
    pennant(m, (0, 2.42, -.66), .42, L=.6, H=.34)
    m.keep = {'ring1': 1.5, 'ring2': 1.5}
    return m
