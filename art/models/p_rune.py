"""A square-cut rune stone, as a prop: Thrainn's wards wheel round him, his wave and his rift leave them standing. y = 0 is the ground, faces +Z."""
from thrainn import *

def one(name, glyph, cut):
    m = Model(name, {'root': (None, (0, 0, 0))}, 1.3, bounds=((-.42, -.2, -.24), (.42, 1.4, .24)))
    segs = []; gl = m.part('rune', h=.021, mat='glow', col=CY, noAO=True, rigid=True, bone='root')
    for z in (-1, 1):
        for x0, y0, x1, y1 in RUNES[glyph]:
            a, b = (np.array([z * x * .5, .72 + y * .56, z * .118]) for x, y in ((x0, y0), (x1, y1))); L = np.linalg.norm(b - a); y = (b - a) / L; N = np.array([0, 0, float(z)])
            gl.box((a + b) / 2, (.032, L / 2 + .024, .02), R=np.column_stack([np.cross(y, N), y, N]), rnd=.002); segs.append((a, b))
    def rock(v):
        v.col[:] *= (.6 + .7 * nz(v, 8))[:, None]; v.col[:] = fade(v.col, lin('#2b2c31'), np.clip(.5 - v.ao, 0, .5) * 1.2); v.col[:] = fade(v.col, lin('#a3a7ae'), np.clip(v.cur * 2.2, 0, .5)); v.col[:] = fade(v.col, lin('#3b2f22'), np.clip(.2 - v.y, 0, .3) * 2)
        P = np.stack([v.x, v.y, v.z], 1); d = np.full(len(P), 9.)
        for a, b in segs: ab = b - a; t = np.clip(((P - a) @ ab) / (ab @ ab), 0, 1); d = np.minimum(d, np.linalg.norm(P - a - t[:, None] * ab, axis=1))
        g = np.exp(-(d / .06) ** 2); v.em[:] = np.maximum(v.em, .45 * g); v.col[:] = fade(v.col, lin(CY), np.clip(.85 * g, 0, .8))
    st = m.part('slab', h=.036, mat='stone', col=STONE, rigid=True, bone='root', paint=rock, disp=('chisel', .008, 7))
    st.extrude([(-.34, -.16), (.34, -.16), (.31, cut[0]), (.1, cut[1]), (-.2, cut[2]), (-.31, cut[3])], .105, bevel=.03)
    return m

def make(): return [one('p_rune1', 'oath', (1.12, 1.3, 1.22, 1.02)), one('p_rune2', 'forge', (1.2, 1.1, 1.26, 1.14)), one('p_rune3', 'grudge', (1.04, 1.24, 1.3, 1.18))]
