"""The Old Builders' gate: a broken stone ring between two leaning monoliths. z = 0 is the portal plane, it faces +z.
Parts: rune0..11 light up one by one as the War Drum nears, shard0..3 hover over the crown. Plus the healing fountain."""
from env_kit import *

RC, RR = 3.25, 3.3   # ring centre height, mean radius

def gate():
    B = {'root': (None, (0, 0, 0))}
    for i in range(12): a = np.radians(-128 + i * 256 / 11); B[f'rune{i}'] = ('root', (np.sin(a) * RR, RC + np.cos(a) * RR, .7))
    for i, p in enumerate(((-.75, 7.35, 0), (.8, 7.6, .05), (0, 8.15, -.05), (1.75, 7.0, 0))): B[f'shard{i}'] = ('root', p)
    m = Env('env_gate', 8.6, ((-7.2, -1.2, -2.8), (7.2, 9.4, 3.4)), bones=B, ao=.9, ratio=.1, err=.02, dirs=16); r = m.r
    p = m.part('ring', h=.085, mat=STONE); n = 17
    for i in range(n):
        a = -np.pi * .80 + 2 * np.pi * .80 * i / (n - 1)
        if i in (8,): continue            # the crown stone is gone; its shards still hover there
        k = 1 + (.10 if i in (7, 9) else 0); block(p, r, (np.sin(a) * RR, RC + np.cos(a) * RR, 0), (.56 * k, .50 * k, .66 + (.08 if i % 2 else 0)), rot=(0, 0, -np.degrees(a)), col=ANC, chip=.55, tilt=1.6, rnd=.05)
    ru = m.part('runes', h=.05, mat=STONE, col='#2c2a30')
    for i in range(12):
        a = np.radians(-128 + i * 256 / 11); x, y = np.sin(a) * RR, RC + np.cos(a) * RR; b = f'rune{i}'; R_ = rotm((0, 0, -np.degrees(a)))
        ru.box((x, y, .72), (.17, .24, .045), rnd=.03, rot=(0, 0, -np.degrees(a)), bone=b)
        g = m.part(f'gl{i}', h=.032, mat='bone', col='#d8c8b8', bone=b); o = lambda u, v: tuple(np.array([x, y, .775]) + R_ @ np.array([u, v, 0])); s = -1 if i % 2 else 1
        g.capsule(o(0, -.17), o(0, .17), .026); g.capsule(o(0, .16 - .05 * (i % 3)), o(.1 * s, .04 - .05 * (i % 3)), .024); g.capsule(o(0, -.02), o(-.1 * s, .08 * (1 if i % 4 < 2 else -1)), .024)
    q = m.part('mono', h=.105, mat=STONE)
    for s in (-1, 1):
        with q.group(): q.box((4.75 * s, 2.7, -.1), (.78, 3.4, .8), taper=(-.42, -.36), rot=(0, 0, 5 * s), rnd=.08, col=ANC); q.plane((.75 * s, 1, .15), (4.35 * s, 5.55, 0), op='clip'); q.plane((s, .1, .9), (5.35 * s, 3.4, .35), op='clip')
        for i, y in enumerate((1.1, 2.35, 3.5)): q.box((4.68 * s - .02 * i * s, y, -.1), (.80 - i * .10, .09, .82 - i * .10), rot=(0, 0, 5 * s), rnd=.03, col='#847f88')
        block(q, r, (4.85 * s, -.05, 0), (1.15, .42, 1.15), col=ANC2, chip=.5); block(q, r, (3.35 * s, .15, .1), (.62, .5, .85), col=ANC2, chip=.7); block(q, r, (5.9 * s, .0, -.8), (.55, .4, .6), rot=(0, 25 * s, 0), col=ANC2, chip=.9)
        q.tube([(1.15 * s, 6.55, 0, .30), (2.2 * s, 7.0, 0, .27), (3.2 * s, 7.75, 0, .18), (3.55 * s, 8.65, 0, .05)], n=14, flat=1.5, side=(0, 0, 1), col='#77727c')  # horned crown
        spi = [(4.72 * s + .30 * k * np.cos(t) * s, 2.95 + .30 * k * np.sin(t), .60 + .0, .035) for t, k in ((v, .25 + v * .16) for v in np.linspace(0, 5.6, 15))]; q.tube(spi, n=22, col='#8f8a94')
    sh = m.part('shards', h=.07, mat=STONE)
    for i, (x, y, z) in enumerate(((-.75, 7.35, 0), (.8, 7.6, .05), (0, 8.15, -.05), (1.75, 7.0, 0))): rock(sh, r, (x, y, z), (.36 - i * .05, .28 - i * .03, .3 - i * .04), col='#7d7884', sides=7, bone=f'shard{i}')
    st = m.part('step', h=.12, mat=STONE)
    for i in range(9): a = np.pi * (i + .5) / 9; block(st, r, (np.cos(a) * 3.3, -.16, -.4 - np.sin(a) * 1.7), (.7, .24, .62), rot=(0, np.degrees(a) + 90, 0), col=ANC2, chip=.5)
    for x, z, s in ((-6.3, .9, .5), (6.2, .7, .55), (-5.7, -1.7, .7), (5.9, -1.8, .62)): rock(st, r, (x, .1, z), (s, s * .8, s), col=ANC2)
    ir = m.part('iron', h=.055, mat='iron', col=IRON)
    for s in (-1, 1): ir.torus((4.5 * s, 4.75, .52), .17, .045); ir.tube([(4.5 * s, 4.6, .6, .045), (4.3 * s, 3.4, .85, .045), (3.75 * s, 2.7, .75, .045), (3.3 * s, 2.55, .62, .045)], n=16)
    return m

def fountain():
    m = Env('env_fountain', 2.1, ((-1.9, -.4, -1.9), (1.9, 2.7, 1.9)), ao=.45, ratio=.1, err=.012); r = m.r; p = m.part('basin', h=.055, mat=STONE)
    with p.group(): p.cyl((0, .22, 0), 1.42, .30, rnd=.04, col='#8b8780'); p.cyl((0, .42, 0), 1.18, .30, op='sub')
    for i in range(16): a = 6.283 * i / 16; block(p, r, (np.cos(a) * 1.36, .54, np.sin(a) * 1.36), (.16, .08, .25), rot=(0, -np.degrees(a), 0), col='#a39d92', chip=.3, tilt=1)
    for i in range(8): a = 6.283 * i / 8; p.box((np.cos(a) * 1.5, .12, np.sin(a) * 1.5), (.17, .28, .17), rot=(0, -np.degrees(a), 0), rnd=.03, col='#7a766f')
    p.revolve([(0, .0), (.42, .0), (.34, .25), (.17, .5), (.15, .95), (.26, 1.12), (.62, 1.3), (.66, 1.38), (.5, 1.38), (.3, 1.26), (0, 1.24)], col='#969087'); p.revolve([(0, 1.24), (.1, 1.24), (.08, 1.55), (.24, 1.66), (.28, 1.72), (.0, 1.72)], col='#a59f94')
    g = m.part('gold', h=.036, mat='gold', col='#b98d42'); g.torus((0, 1.385, 0), .64, .032); g.torus((0, .62, 0), 1.24, .028); g.torus((0, .5, 0), .18, .04)
    c = m.part('gem', h=.045, mat='crystal', col='#7ff2e0', em=1.1); c.ellipsoid((0, 1.98, 0), (.13, .25, .13), disp=('chisel', .02, 7)); return m

def make(): return pick({'env_gate': gate, 'env_fountain': fountain})
