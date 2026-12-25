"""The anvil of the ages, as a prop: Thrainn's ultimate drops it on the lane. Stands on y = 0, horn to -X, one rune on each flank."""
from thrainn import *

def make():
    m = Model('p_anvil', {'root': (None, (0, 0, 0))}, 1.5, bounds=((-1.72, -.05, -.66), (1.3, 1.5, .66)))
    segs = []; gl = m.part('runes', h=.032, mat='glow', col=CY, noAO=True, rigid=True, bone='root')
    def rune(name, at, U, V, size, w=.085):
        U, V, at = unit(U), unit(V), np.asarray(at, float); N = np.cross(U, V)
        for x0, y0, x1, y1 in RUNES[name]:
            a, b = (at + size * (U * x + V * y) for x, y in ((x0, y0), (x1, y1))); L = np.linalg.norm(b - a); y = (b - a) / L; q = w * size
            gl.box((a + b) / 2 - N * .006, (q, L / 2 + q * .8, .022), R=np.column_stack([np.cross(y, N), y, N]), rnd=.003); segs.append((a, b))
    def spill(v, amt=.8, r=.075):
        P = np.stack([v.x, v.y, v.z], 1); d = np.full(len(P), 9.)
        for a, b in segs: ab = b - a; t = np.clip(((P - a) @ ab) / (ab @ ab), 0, 1); d = np.minimum(d, np.linalg.norm(P - a - t[:, None] * ab, axis=1))
        v.em[:] = np.maximum(v.em, amt * np.exp(-(d / r) ** 2) * .5); v.col[:] = fade(v.col, lin(CY), np.clip(amt * np.exp(-(d / r) ** 2), 0, .8))
    def iron(v):
        n = nz(v, 5); v.col[:] *= (.6 + .75 * n)[:, None]; v.col[:] = fade(v.col, lin('#9aa1ac'), np.clip(v.cur * 2.2, 0, .6)); v.col[:] = fade(v.col, lin('#15161b'), np.clip(.55 - v.ao, 0, .5)); v.col[:] = fade(v.col, lin('#aeb6c0'), .5 * (v.nrm[:, 1] > .85) * (v.y > 1.1)); spill(v)
    bd = m.part('body', h=.05, mat='iron', col=IRON, rigid=True, bone='root', paint=iron, disp=('dents', .008, 5))
    bd.box((0, .12, 0), (.86, .12, .52), rnd=.035); bd.box((0, .29, 0), (.7, .07, .41), rnd=.03)
    bd.extrude([(-.6, .3), (.6, .3), (.4, .5), (.36, .66), (.6, .9), (.74, 1.0), (-.74, 1.0), (-.6, .9), (-.36, .66), (-.4, .5)], .32, bevel=.05)
    bd.box((.12, 1.16, 0), (.98, .2, .43), rnd=.025); bd.box((1.12, 1.24, 0), (.12, .12, .36), rnd=.02)
    for i in range(6): t = i / 5; bd.ellipsoid((-.86 - t * .7, 1.17 + t * .1, 0), (.2, .19 * (1 - t * .78), .36 * (1 - t * .8)), k=.09)
    bd.box((.92, 1.4, 0), (.06, .14, .06), rnd=.01, op='sub')
    st = m.part('edge', h=.042, mat='gold', col=BRZ, rigid=True, bone='root', paint=oldgold)
    for z in (-1, 1): st.box((.12, .985, z * .4), (.9, .035, .05), rnd=.01); st.box((0, .225, z * .44), (.76, .03, .06), rnd=.01)
    for x in (-1, 1):
        for z in (-1, 1): st.box((x * .72, .12, z * .43), (.15, .13, .11), rnd=.02)
    for z in (-1, 1): rune('oath', (.16, 1.16, z * .432), (z, 0, 0), (0, 1, 0), .34); rune('forge', (0, .64, z * .325), (z, 0, 0), (0, 1, 0), .38); rune('grudge', (.72, 1.16, z * .432), (z, 0, 0), (0, 1, 0), .28); rune('stone', (-.42, 1.16, z * .432), (z, 0, 0), (0, 1, 0), .28)
    rune('oath', (.1, 1.362, 0), (1, 0, 0), (0, 0, -1), .5); rune('stone', (.62, 1.362, 0), (1, 0, 0), (0, 0, -1), .36); rune('peak', (-.42, 1.362, 0), (1, 0, 0), (0, 0, -1), .36)
    return m
