"""Land: chasm wall, outer shelves, gorge spires, the arena's rock pillar, boulders, rubble, a broken bridge, chain link."""
from env_kit import *

ROCKC = '#5f5654'

def crag(m, name, r, spots, h=.24, col=ROCKC, lean=-12, **o):
    """a rock mass built from chipped slabs; split into parts because the kit colours at most 256 nodes per part"""
    for i in range(0, len(spots), 46):
        p = m.part(f'{name}{i}', h=h, mat=ROCK, k=.05, **o)
        for (x, y, z, sx, sy, sz, yaw) in spots[i:i + 46]: block(p, r, (x, y, z), (sx, sy, sz), rot=((r.random() - .5) * 16, yaw + (r.random() - .5) * 34, lean + (r.random() - .5) * 14), col=shade(col, .84 + .32 * r.random()), chip=.95, rnd=.07, jit=2)

def cliff():
    m = Env('env_cliff', 17, ((-7.5, -18.5, -24.5), (3.2, .5, 22.5)), ao=1.7, ratio=.095, err=.07, dirs=14); r = m.r; xf = lambda y: -4.3 * (min(17, -y) / 17) ** 1.15
    b = m.part('body', h=.4, mat=ROCK, col='#4a4342')
    with b.group(): b.box((3.3, -9.6, -1), (4.0, 9.6, 23.2), rot=(0, 0, -13)); b.plane((0, 1, 0), -1.4, op='clip')
    S = []
    for z in np.arange(-23, 21.5, 2.05):
        for y in (-2.9, -5.6, -8.4, -11.2, -14.2, -17):
            if r.random() < .1: continue
            out = .55 * np.sin(z * .55 + 1) + .35 * np.sin(z * 1.3 + y * .4); S.append((xf(y) + .55 - out * .8 + (r.random() - .5) * .8, y + (r.random() - .5) * 1.4, z + (r.random() - .5) * 1.1, .85 + r.random() * .6, 1.25 + r.random() * 1.1, .85 + r.random() * .75, 0))
    crag(m, 'crag', r, S)
    # the old causeway wall: coursed stone with buttresses, bitten away in places
    w = m.part('wall', h=.17, mat=ASHLAR, col='#77706a')
    with w.group():
        w.box((.35, -1.15, -1), (.42, 1.15, 23), rnd=.03)
        for z in (-18.5, -10.2, -3.6, 5.4, 12.5, 19): rock(w, r, (-.1, -2.3 - r.random() * .4, z + r.random() * 2), (1.1, .9 + r.random() * .7, 1.5 + r.random()), op='sub')
    for z in np.arange(-21, 21, 5.2): w.box((.12, -1.9, z + .3), (.42, 1.9, .5), taper=(-.45, -.2), rnd=.04); w.box((-.02, -.32, z + .3), (.42, .22, .62), rnd=.05)
    c = m.part('cornice', h=.13, mat=STONE)
    for z in np.arange(-22.6, 21.2, 1.12): block(c, r, (.12, -.2, z), (.42, .15, .52), col='#837b72', chip=.55, tilt=1.2)
    return m

def shelf(name, L, W, H, seed, tops):
    """grassy ledge clinging to the outside of a lane: x=0 is the lane edge, grows toward +x"""
    m = Env(name, H, ((-1.2, -H - 1, -L / 2 - 1.6), (W + 2.2, .8, L / 2 + 1.6)), ao=1.4, ratio=.12, err=.06, dirs=14); r = np.random.default_rng(seed); S = []
    t = m.part('top', h=.2, mat=TURF, col='#4a4a3a', k=.35, disp=('lump', .14, .7))
    for (x, y, z, rx, rz) in tops: t.box((x, y - .55, z), (rx, .55, rz), rnd=.32, rot=((r.random() - .5) * 7, r.random() * 40, (r.random() - .5) * 7))
    for (x, y, z, rx, rz) in tops:  # rock skirt under a turf cap; only a few blocks break the surface
        n = int(4 + rx * rz * 1.1)
        for i in range(n):
            a = 6.28 * i / n + r.random() * .4; cx, cz = x + np.cos(a) * rx * .9, z + np.sin(a) * rz * .9
            if cx < .1: continue
            for k in range(3): up = .55 if k == 0 and r.random() < .22 else 0; S.append((cx - k * .3 * np.cos(a), y - 1.55 - k * 1.9 - r.random() * .5 + up, cz - k * .3 * np.sin(a), .7 + r.random() * .6, 1.2 + r.random() * .35, .8 + r.random() * .7, np.degrees(-a)))
    crag(m, 'crag', r, S, h=.23, lean=0); return m

def spire(name, H, R, seed):
    m = Env(name, H, ((-R - 1.4, -H - .5, -R - 1.4), (R + 1.4, 1, R + 1.4)), ao=1.3, ratio=.14, err=.06, dirs=14); r = np.random.default_rng(seed); S = []
    for k in range(int(H / 1.7)):
        y = -k * 1.7 - .8; q = R * (.55 + .45 * min(1, k / 3)) * (1 + .12 * np.sin(k * 2.1)); n = int(4 + q * 2.4)
        for i in range(n): a = 6.28 * i / n + k * .7 + r.random() * .5; S.append((np.cos(a) * q * .62, y + (r.random() - .5) * .8, np.sin(a) * q * .62, q * .36, 1.15 + r.random() * .5, q * .4, np.degrees(-a)))
    crag(m, 'crag', r, S, h=.21, lean=0); t = m.part('cap', h=.18, mat=TURF, col='#4a4a3a', k=.3, disp=('lump', .12, .9)); t.ellipsoid((0, -.35, 0), (R * .62, .5, R * .62)); return m

def arena():
    """rock pillar, corbelled stone ring and broken kerb of the Clash arena (the floor disc is baked separately)"""
    m = Env('env_arena', 17, ((-10.6, -18, -10.6), (10.6, 1.4, 10.6)), ao=1.5, ratio=.105, err=.05, dirs=14); r = m.r; S = []
    for k, (y, q) in enumerate(((-2.7, 7.6), (-4.9, 6.5), (-7.2, 5.7), (-9.6, 5.4), (-12, 5.9), (-14.6, 6.8), (-17, 7.9))):
        n = int(q * 2.25)
        for i in range(n): a = 6.283 * i / n + k * .61 + r.random() * .3; e = q + .55 * np.sin(a * 3 + k); S.append((np.cos(a) * (e - .7), y + (r.random() - .5) * .9, np.sin(a) * (e - .7), .95 + r.random() * .5, 1.35 + r.random() * .7, 1.0 + r.random() * .6, np.degrees(-a)))
    crag(m, 'crag', r, S, h=.25, col='#544b4b', lean=0); co = m.part('core', h=.5, mat=ROCK, col='#3c3535'); co.cone((0, -9.5, 0), 6.6, 7.4, 8.4)
    d = m.part('drum', h=.16, mat=STONE)  # two stepped courses under the rim
    for i in range(30): a = 6.283 * i / 30; block(d, r, (np.cos(a) * 8.15, -1.02, np.sin(a) * 8.15), (.62, .3, .84), rot=(0, np.degrees(-a), 0), col='#615c60', chip=.4)
    for i in range(24): a = 6.283 * (i + .5) / 24; block(d, r, (np.cos(a) * 7.8, -1.62, np.sin(a) * 7.8), (.55, .34, .6), rot=(0, np.degrees(-a), 0), col='#57525a', chip=.6)
    k = m.part('kerb', h=.095, mat=STONE); n = 40
    for i in range(n):
        a = 6.283 * (i + .5) / n; c = abs(np.cos(a))
        if c > .985 or r.random() < .07: continue
        up = .20 if c > .93 else .30 + (r.random() - .5) * .08; block(k, r, (np.cos(a) * 8.68, up - .45, np.sin(a) * 8.68), (.34, .45, .635), rot=(0, np.degrees(-a), 0), col='#7a747a', chip=.45, tilt=1.4)
    pl = m.part('plinth', h=.085, mat=STONE); g = m.part('band', h=.06, mat='gold', col='#9a7436')
    for i in range(8):
        a = 6.283 * (i + .5) / 8; x, z, y = np.cos(a) * 8.86, np.sin(a) * 8.86, -np.degrees(a); pl.box((x, .02, z), (.62, .5, .62), rnd=.05, rot=(0, y, 0), col='#6c676e', taper=(-.12, -.12)); pl.box((x, .56, z), (.58, .09, .58), rnd=.04, rot=(0, y, 0), col='#87818a'); g.box((x, .40, z), (.585, .045, .585), rnd=.02, rot=(0, y, 0))
    return m

def boulder(i):
    r = np.random.default_rng(40 + i); m = Env(f'env_rock{i}', 1.2, ((-1.8, -.8, -1.8), (1.8, 1.9, 1.8)), ao=.6, ratio=.13, err=.02); m.r = r; p = m.part('r', h=.075, mat=ROCK, k=.02)
    for (x, y, z, s) in {0: [(0, .35, 0, (1.0, .8, .8)), (.95, .1, .35, (.5, .42, .5))], 1: [(0, .5, 0, (.65, 1.0, .6)), (-.6, .15, .3, (.55, .5, .5)), (.55, .1, -.3, (.45, .4, .5))], 2: [(0, .2, 0, (.7, .5, .6))]}[i]: rock(p, r, (x, y, z), s, col='#6a6361', sides=10)
    return m

def rubble():
    m = Env('env_rubble', .7, ((-1.6, -.4, -1.4), (1.6, 1.1, 1.4)), ao=.5, ratio=.14, err=.014); p = m.part('b', h=.06, mat=STONE); r = m.r
    for (x, y, z, a, b, c, yw) in ((0, .16, 0, .42, .22, .28, 20), (.62, .12, .3, .3, .18, .24, -35), (-.6, .14, .25, .34, .2, .22, 70), (-.15, .5, .05, .3, .17, .24, -12), (.25, .1, -.55, .28, .16, .2, 48), (-.75, .08, -.45, .2, .13, .17, 10), (1.05, .08, -.3, .18, .12, .15, 60)): block(p, r, (x, y, z), (a, b, c), rot=((r.random() - .5) * 26, yw, (r.random() - .5) * 26), col='#7c746a', chip=.8)
    return m

def bridge():
    """stump of the old span: x=0 at the lane edge, reaches out toward -x and breaks off"""
    m = Env('env_bridge', 1.4, ((-5.2, -5.4, -2.3), (1.2, 1.4, 2.3)), ao=1, ratio=.13, err=.025, dirs=16); r = m.r; d = m.part('deck', h=.09, mat=STONE)
    for i, x in enumerate(np.arange(.5, -4.1, -.78)):
        for j, z in enumerate((-1.2, -.4, .4, 1.2)):
            if x < -2.0 and r.random() < (-x - 1.8) * .42: continue
            block(d, r, (x + (j % 2) * .3, -.17 - max(0, -x - 2) ** 1.5 * .05, z), (.38, .16, .39), col=ANC, chip=.6, tilt=1 + max(0, -x - 2) * 2)
    a = m.part('arch', h=.12, mat=ASHLAR, col='#625d62')
    with a.group(): a.box((-1.2, -1.7, 0), (2.4, 1.5, 1.42), rnd=.04); a.cyl((-3.9, -3.9, 0), 3.25, 2.2, rot=(90, 0, 0), op='sub'); rock(a, r, (-3.7, -.9, .3), (.9, 1.1, 1.9), op='sub')
    p = m.part('rail', h=.085, mat=STONE)
    for s in (-1, 1):
        for i, x in enumerate((.3, -.65, -1.6, -2.5)):
            if i == 3 and s > 0: continue
            block(p, r, (x, .27, 1.44 * s), (.44, .3 - i * .03, .17), col='#75717a', chip=.7)
        p.box((.55, .45, 1.46 * s), (.3, .62, .3), rnd=.04, col='#6d6972'); p.box((.55, 1.1, 1.46 * s), (.36, .09, .36), rnd=.04, col='#8a8590')
    return m

def link():
    m = Env('env_link', .5, ((-.4, -.6, -.4), (.4, .6, .4)), ao=.2, ratio=.24, err=.012); p = m.part('l', h=.05, mat='iron', col='#4a4038'); P = [(0, .34, 0, .075), (.17, .22, 0, .075), (.17, -.22, 0, .075), (0, -.34, 0, .075), (-.17, -.22, 0, .075), (-.17, .22, 0, .075), (0, .34, 0, .075)]; p.tube(P, n=22); return m

def make(): return pick({'env_cliff': cliff, 'env_shelf0': lambda: shelf('env_shelf0', 10, 5, 7, 3, [(1.7, -.38, -1.8, 2.2, 3.5), (3.0, -1.05, 2.2, 2.4, 2.9)]), 'env_shelf1': lambda: shelf('env_shelf1', 7, 4, 7, 5, [(1.5, -.7, 0, 1.9, 3.1), (2.9, -1.8, -1.4, 1.7, 1.8)]),
    'env_spire': lambda: spire('env_spire', 9, 1.9, 9), 'env_arena': arena, 'env_rock0': lambda: boulder(0), 'env_rock1': lambda: boulder(1), 'env_rock2': lambda: boulder(2), 'env_rubble': rubble, 'env_bridge': bridge, 'env_link': link})
