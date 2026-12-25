"""The shield of the fallen order, as a prop: Rampart raises a ring of them out of the road, Aegis of Dawn sends three round him.
Stands on y = 0 and faces +Z."""
from baldric import *

def make():
    m = Model('p_shield', {'root': (None, (0, 0, 0))}, 1.9, bounds=((-.75, -.12, -.55), (.75, 2.15, .55)))
    SH, SR = np.array([0, .98, .1]), np.eye(3); A, Bb, C, Z0, SY = .80, 1.40, .42, -.28, .17
    dz = lambda x, y: Z0 + C * np.sqrt(np.maximum(1 - (x / A) ** 2 - (y / Bb) ** 2, .02))
    def seat(x, y, dx=0, dy=1, o=0.):
        q = np.array([x, y, dz(x, y)]); n = unit((x / A ** 2, y / Bb ** 2, (q[2] - Z0) / C ** 2)); t = np.array([dx, dy, 0.]); t = unit(t - n * (t @ n)); return q + n * o, np.column_stack([np.cross(t, n), t, n])
    def outline(k=1.0):
        P = [(.53 * np.cos(a), SY + .53 * np.sin(a)) for a in np.radians(np.linspace(-36, 216, 16))] + [(-.375, -.36), (-.245, -.62), (0, -.93), (.245, -.62), (.375, -.36)]
        return [(x * k, SY + (y - SY) * k) for x, y in P]
    def enamel(v): v.col[:] *= (.75 + .5 * nz(v, 7, 1))[:, None]; b = v.nrm[:, 2] < -.05; v.col[b] = lin(WOOD) * .7
    pl = m.part('plate', h=.062, mat='horn', col=ENAMEL, bone='root', rigid=True, paint=enamel); S = Frame(pl, SH, SR)
    with pl.group(): S.ellipsoid((0, 0, Z0), (A, Bb, C), shell=.07); S.extrude(outline(), 1.0, op='clip'); S.plane((0, 0, -1), (0, 0, -.12), op='clip')
    ri = m.part('rim', h=.046, mat='gold', col=GOLD, bone='root', rigid=True, paint=oldgold); S = Frame(ri, SH, SR); O = outline(.985)
    S.tube([(x, y, dz(x, y) - .02, .05) for x, y in O + [O[0]]], n=34)
    for i in range(9):  # rays round the rim
        a = np.radians(-10 + i * 25); c, s = np.cos(a), np.sin(a); q, R = seat(c * .515, SY + s * .515, c, s, -.02); S.extrude([(-.075, 0), (.075, 0), (0, .17 if i % 2 else .13)], .045, at=q, R=R, bevel=.62)
    su = m.part('sun', h=.034, mat='gold', col=SUN, bone='root', rigid=True, paint=oldgold); S = Frame(su, SH, SR)
    for i in range(10):
        a = 2 * np.pi * i / 10 + np.pi / 2; c, s = np.cos(a), np.sin(a); q, R = seat(c * .2, SY + s * .2, c, s, .0); L = .26 if i % 2 == 0 else .17; S.extrude([(-.05, 0), (.05, 0), (.032, L * .5), (0, L), (-.032, L * .5)], .05, at=q, R=R, bevel=.62)
    q0, R0 = seat(0, SY); S.ellipsoid(q0 - np.array([0, 0, .02]), (.2, .2, .09))
    def ember(v): v.em[:] = 1.7
    gl = m.part('glow', h=.026, mat='glow', col=GLOW, bone='root', rigid=True, noAO=True, paint=ember); S = Frame(gl, SH, SR); S.torus(q0 + np.array([0, 0, .004]), .232, .02, rot=(90, 0, 0), k=0)
    return m
