"""Vale Wisp - a scrap of old magic wearing leaves so as not to be naked. Wildlife, <= 1k verts."""
from sculpt import *

CORE, TIP, LEAF, VEIN = '#45e8b4', '#1f86b8', '#3f8a5a', '#d8ff9a'

def make():
    B = {'root': (None, (0, 0, 0)), 'core': ('root', (0, .6, 0)), 'eye*': ('core', (.05, .615, .11)), 'ring': ('core', (0, .6, 0))}
    LV = [(np.radians(a), y) for a, y in ((0, .05), (72, -.05), (144, .07), (216, -.03), (288, .02))]
    for i, (a, y) in enumerate(LV): B[f'leaf{i}'] = ('ring', (.265 * np.sin(a), .6 + y, .265 * np.cos(a)))
    T = [(0, .6), (.075, .55), (-.075, .53)]
    for i, (x, y) in enumerate(T): B[f'tail{i}a'] = ('core', (x, y, -.08)); B[f'tail{i}b'] = (f'tail{i}a', (x * 1.5, y - .05, -.26))
    m = Model('wisp', B, .9, bounds=((-.45, .1, -.65), (.45, 1.05, .45)))
    mix = lambda v, c, w: v.col.__setitem__(slice(None), v.col * (1 - w[:, None]) + lin(c) * w[:, None])
    def glow(v): r = np.clip(np.sqrt(v.x ** 2 + (v.y - .6) ** 2 + v.z ** 2) - .12, 0, 1); mix(v, TIP, np.clip(r * 4.2, 0, .9)); v.em[:] = .3 * np.exp(-r * 6)
    c = m.part('core', h=.037, mat='ghost', col=CORE, k=.04, bone='core', noAO=True, paint=glow)
    c.ellipsoid((0, .6, 0), (.128, .122, .12)); c.tube([(0, .68, -.01, .075), (0, .78, -.03, .045), (.01, .88, -.09, .018)], n=6); [c.tube([(s * .08, .66, 0, .04), (s * .15, .74, -.03, .02)], n=3) for s in (1, -1)]
    for i, (x, y) in enumerate(T): c.tube([(x * .7, y, -.06, .058), (x * 1.3, y - .03, -.2, .042)], bone=f'tail{i}a', n=4); c.tube([(x * 1.4, y - .045, -.24, .04), (x * 1.9, y - .06, -.38, .03), (x * 2.1, y - .02, -.52, .016)], bone=f'tail{i}b', n=5)
    e = m.part('face', h=.0185, mat='void', col='#04201c', bone='core', noAO=True); e.ellipsoid((.05, .615, .112), (.02, .032, .018), mirror=True, bone='eye*'); e.ellipsoid((0, .557, .112), (.019, .013, .016))
    l = m.part('leaves', h=.031, mat='leaf', col=LEAF, rigid=True, paint=lambda v: (mix(v, VEIN, np.clip(v.cur * 1.6, 0, .6)), v.em.__iadd__(.3)))
    for i, (a, y) in enumerate(LV): l.extrude([(0, -.105), (.045, -.03), (.05, .03), (0, .125), (-.05, .03), (-.045, -.03)], .016, at=(.265 * np.sin(a), .6 + y, .265 * np.cos(a)), rot=(0, np.degrees(a), 0), bone=f'leaf{i}', col=(LEAF, '#6a9a3a', '#2f7a6a')[i % 3])
    return m
