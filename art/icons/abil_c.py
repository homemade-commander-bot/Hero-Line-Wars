from kit import icon
import props as P, numpy as np
from kit import X, Y, C, ss
from items import sc, arc, disc, shade, poly, boot, gauntlet, cuirass, feather, wing
# Joruun, Sylri, Vyrel, three items, the War Council and the match icons.

def rad(I, pts, soft=.012, col='#05070c', a=1.): shade(I, poly(pts, soft) * a, col)
def heart_pts(s=1., n=40):
    t = np.linspace(0, 2 * np.pi, n, endpoint=False)
    return [(float(x) * s / 17, float(y) * s / 17) for x, y in zip(16 * np.sin(t) ** 3, 13 * np.cos(t) - 5 * np.cos(2 * t) - 2 * np.cos(3 * t) - np.cos(4 * t) + 2)]
def fist(o, skin='#b87a52', wrap='#4a5a78', band='#e3b341'):
    """clenched fist seen knuckles-on"""
    p = o.part('leather', skin, k=.04); p.box((0, -.05, -.1), (.46, .34, .24), rnd=.14)
    for i, x in enumerate((-.34, -.115, .115, .34)): p.capsule((x, .32, .1), (x, .06, .26), .125, .12, k=.015); p.capsule((x, .04, .24), (x, -.18, .14), .11, .1, k=.015)
    p.tube([(-.5, .0, .06, .13), (-.3, -.24, .3, .13), (.08, -.24, .34, .1)])
    w = o.part('cloth', wrap); w.cyl((0, -.62, -.1), .36, .24, ez=.75, rnd=.06)
    g = o.part('gold', band); g.torus((0, -.42, -.1), .37, .06, ez=.75); g.torus((0, -.82, -.1), .37, .05, ez=.75)
def keep(o, towers, stone='#8d8a96', roof='#b0402e'):
    """towers: (x, height, radius), standing on y=-.8"""
    for x, h, r in towers:
        z = 0 if x == 0 else .12
        p = o.part('stone', stone); p.cyl((x, -.8 + h / 2, z), r, h / 2, rnd=.02); p.cyl((x, -.8 + h, z), r * 1.22, .07, rnd=.02)
        for a in range(0, 360, 60): s, c = sc(a); p.box((x + s * r, -.8 + h + .12, z + c * r), (r * .22, .08, r * .22), rnd=.01)
        o.part('cloth', roof).cone((x, -.8 + h + .34, z), r * .95, .01, .26)
        o.part('glow', '#ffc860', em=1.6).box((x, -.8 + h * .68, z + r), (r * .17, r * .34, .04), rnd=.03)
def coin(o, at, r=.3, rot=(0, 0, 0), col='#e8ac30'):
    p = o.part('gold', col); p.cyl(at, r, .055, rot=rot, rnd=.02)
def wardrum(o):
    b = o.part('wood', '#8a2a22'); b.revolve([(0, -.55), (.56, -.55), (.68, -.1), (.66, .25), (.6, .4), (0, .4)])
    o.part('leather', '#e6d3a8').cyl((0, .43, 0), .6, .04, rnd=.02); g = o.part('gold', '#d8a030'); g.torus((0, .39, 0), .62, .055); g.torus((0, -.52, 0), .58, .055)
    r = o.part('leather', '#f0d898')
    for i in range(10):
        a, b_ = sc(i * 36), sc(i * 36 + 18)
        r.tube([(a[0] * .66, .36, a[1] * .66, .025), (b_[0] * .7, -.45, b_[1] * .7, .025), (sc(i * 36 + 36)[0] * .66, .36, sc(i * 36 + 36)[1] * .66, .025)], curve=False) if False else [r.capsule((a[0] * .65, .36, a[1] * .65), (b_[0] * .64, -.48, b_[1] * .64), .026, .026), r.capsule((b_[0] * .64, -.48, b_[1] * .64), (sc(i * 36 + 36)[0] * .65, .36, sc(i * 36 + 36)[1] * .65), .026, .026)]

# ------------------------------------------------------------------ Joruun
@icon('thunderfist', '#ffec8a', '#2d3a52', 'storm')
def f(I):
    I.glow(.0, .0, .6, '#ffd040', 1.0); I.rays(0, .05, 12, .3, 1.3, '#ffec8a', .55)
    for i, (x, y) in enumerate(((-1, .75), (1, .7), (1, -.45))): I.bolt(0, .05, x, y, .05, '#ffec8a', 1.6, .2, 1, 'back', i + 2)
    fist(I.obj((12, -20, 28), (.02, .04, 0), 1.08))
@icon('stormhurl', '#ffe9a0', '#5a6a8a', 'sky')
def f(I):
    for k, (dx, dy) in enumerate(((-.2, .18), (0, 0), (.2, -.2))): I.stroke([(-1.1 + dx, -1.1 + dy), (.15 + dx, .15 + dy)], .075, '#ffffff', .7, .3, 'back', False, (1, 0))
    o = I.obj((10, 20, 0), (.24, .24, 0), 1.); P.rock(o, .66, '#4a3a34', 7)
    I.ring(.24, .24, .7, .05, '#ffd83a', 1.5, 'front', .34, 35); I.ring(.24, .24, .7, .035, '#ffec8a', 1.3, 'front', .3, -55)
    I.bolt(-.3, .1, .8, .5, .035, '#fff0a0', 1.6, .2, 3, 'front', 4); I.sparks(14, .24, .24, .6, 1.0, '#ffec8a')
@icon('staticfield', '#ffec8a', '#3a3458', 'night')
def f(I):
    I.ring(0, -.58, .9, .07, '#ffd83a', 1.5, 'back', .34); I.glow(0, -.6, .7, '#d8a820', .9, 'back', 1.4, .45)
    for i, (x0, x1, y) in enumerate(((-.45, -.68, -.55), (.02, .08, -.78), (.45, .66, -.5))): I.bolt(x0, .35, x1, y, .045, '#ffec8a', 1.7, .18, 2, 'back', i + 1)
    o = I.obj((0, 0, 0), (0, .55, 0), 1.0); p = o.part('stone', '#6a6288', k=.14)
    for x, y, r in ((-.55, -.08, .27), (-.22, .07, .36), (.2, .1, .4), (.56, -.06, .28), (0, -.1, .34)): p.sphere((x, y, 0), r)
    I.sparks(16, 0, -.55, .2, .8, '#fff0a0')
@icon('galeclap', '#dfe6ff', '#4a6a8a', 'sky')
def f(I):
    for r, a in ((.55, 1.0), (.8, .8), (1.05, .55)): I.ring(0, .02, r, .06, '#ffffff', a, 'back')
    I.glow(0, .05, .45, '#ffffff', 1.0)
    for s in (-1, 1): gauntlet(I.obj((0, -s * 55, s * 24), (s * .39, -.12, 0), .72), '#56688a', '#2a3248', '#c8d4ee', '#8a96b0')
    I.star(0, .42, .5, '#ffffff', 1.6)
    for s in (-1, 1): I.stroke([(s * .15, .7), (s * .42, .95)], .05, '#ffffff', 1.3, taper=(0, 1)); I.stroke([(s * .15, -.62), (s * .34, -.95)], .05, '#ffffff', 1.3, taper=(0, 1))
@icon('chargedhide', '#ffec8a', '#1c4a6a', 'smoke')
def f(I):
    I.glow(0, 0, .85, '#2aa0e0', .9); cuirass(I.obj((6, 14, 0), (0, -.08, 0), .92), '#7a4a2c', '#e3b341', '#1a1210', 'leather', True, True)
    for i in range(7):
        a, b = sc(i * 360 / 7 + 10), sc(i * 360 / 7 + 62); I.bolt(a[0] * .9, a[1] * .9, b[0] * .9, b[1] * .9, .028, '#a8e4ff' if i % 2 else '#ffec8a', 1.8, .26, 1, 'front', i)
@icon('stormheart', '#dfe6ff', '#2d3a52', 'void')
def f(I):
    I.glow(0, 0, .8, '#4a80ff', 1.0); I.swirl(0, 0, 1.15, 3, 1.0, '#8ab8ff', .6)
    o = I.obj((0, -12, 0), (0, -.04, 0), .86); o.part('crystal', '#2c58c8', em=.25).extrude(heart_pts(1.), .2, bevel=.7, ridge=.08, curve=30)
    I.stroke([(x * .9, y * .9 - .04) for x, y in heart_pts(1.)] + [(0, .06)], .02, '#cfe4ff', .9, curve=False)
    I.stroke([(.2, .5), (-.22, -.02), (.1, -.02), (-.14, -.6)], .09, '#ffe040', 1.5, .5, 'front', False, (0, .6))
@icon('openskywrath', '#ffec8a', '#2d3a52', 'storm')
def f(I):
    I.swirl(0, .72, 1.2, 4, 1.3, '#8aa8ff', .9, squash=.42); I.glow(0, .72, .45, '#ffffff', 1.2, 'back', 1.5, .7); I.ring(0, .72, .55, .05, '#fff0a0', 1.3, 'back', .36)
    for i, (x, y, w) in enumerate(((-.85, -.55, .045), (-.42, -.75, .032), (.05, -.62, .085), (.5, -.72, .032), (.88, -.45, .045))):
        I.bolt(x * .25, .68, x, y, w, '#ffe25a', 1.8, .15, 3, 'front', i + 5); I.glow(x, y, .14, '#fff4c0', 1.5, 'front', 1.5, .7)
    I.obj((0, 0, 0), (0, 0, .1)).part('stone', '#1c2434').extrude([(-1.3, -1.3), (-1.3, -.6), (-.86, -.66), (-.6, -.86), (-.2, -.9), (.05, -.7), (.3, -.88), (.66, -.84), (.9, -.56), (1.3, -.66), (1.3, -1.3)], .2)

# ------------------------------------------------------------------ Sylri
def owl(o, body='#8a6fd1', face='#f0e8ff'):
    b = o.part('feather', body, k=.08); b.ellipsoid((0, -.2, 0), (.42, .52, .34)); b.ellipsoid((0, .34, .02), (.46, .36, .36))
    for s in (-1, 1): b.cone((s * .3, .66, 0), .13, .01, .17, rot=(0, 0, -s * 28)); o.part('feather', face).ellipsoid((s * .18, .32, .29), (.2, .2, .1)); o.part('glow', '#ffd23a', em=1.8).sphere((s * .18, .32, .4), .09); o.part('void', '#100818').sphere((s * .18, .32, .49), .035)
    o.part('horn', '#e3a030').cone((0, .14, .46), .09, .005, .12, rot=(180, 0, 0))
    w = o.part('feather', '#b8a0f0')
    for s in (-1, 1): wing(w, (s * .3, .02, 0), 5, (.95, .55), (28, -42) if s > 0 else (152, 222), .16)
@icon('sylvanmurmur', '#c5a8ff', '#1a4a3a', 'night')
def f(I):
    I.glow(-.2, .2, .7, '#8a6fd1', 1.0); I.glow(.55, -.5, .4, '#fff8e1', .7)
    owl(I.obj((0, 14, 8), (-.2, .15, 0), .72)); owl(I.obj((0, -22, -10), (.5, -.46, .5), .5), '#e8e0ff', '#ffffff')
    for k in (-.12, 0, .12): I.stroke([(-.95 + k, -.45), (-.6 + k, -.95)], .035, '#fff8e1', 1.4, taper=(.3, 1))
@icon('starfall', '#c5a8ff', '#1c1450', 'night')
def f(I):
    I.glow(.4, .7, .8, '#8a5cff', 1.0); I.stars(14, 1.0, '#ffffff', .05, 1.0)
    for x, y, s in ((-.45, -.45, .5), (.38, -.1, .36), (-.5, .35, .25), (.5, -.68, .24), (0, .42, .2), (-.02, -.78, .18), (.74, .28, .17)):
        I.stroke([(x + s * 1.9, y + s * 2.3), (x, y)], s * .2, '#a070ff', 1.2, .35, 'back', False, (1, 0)); I.stroke([(x + s * 1.1, y + s * 1.33), (x, y)], s * .07, '#fff0c0', 1.6, .6, 'front', False, (1, 0))
        I.star(x, y, s * .85, '#fff8e1', 1.7); I.glow(x, y, s * .22, '#ffffff', 1.3, 'front')
    I.ring(-.45, -.62, .46, .035, '#fff0c0', 1.2, 'back', .3)

# ------------------------------------------------------------------ Vyrel
@icon('zephyrslash', '#7df3df', '#0e3a44', 'smoke')
def f(I):
    I.stroke([(-1.1, -.95), (-.2, -.35), (.55, .45)], .34, '#1fc8b0', 1.0, .2, 'back', True, (1, 0))
    for k, w in ((-.3, .045), (0, .075), (.3, .045)): I.stroke([(-1.05 + k, -.9 - k), (-.3 + k * .6, -.35 - k * .6), (.3 + k * .2, .2 - k * .2)], w, '#d8fff8', 1.2, .5, 'back', True, (1, 0))
    for dx, a in ((-.2, -22), (.2, -68)): P.sword(I.obj((0, 25, a), (.28 + dx * .6, .28 - dx * .6, 0), .88), 1.3, .12, '#dffcf7', '#2a8a80', '#123a3a', None)
    I.slash(.1, .1, .85, 110, -20, .28, '#aef3e7', 1.6); I.star(.78, .78, .3, '#ffffff', 1.4)
@icon('cycloneedge', '#aef3e7', '#1f6f6b', 'void')
def f(I):
    I.swirl(0, 0, 1.1, 4, 1.0, '#3ae0c8', 1.0)
    for i in range(4):
        a = i * 90 + 20; s, c = sc(a); P.dagger(I.obj((0, 15, -a - 90), (s * .56, c * .56, 0), .82), 1.2, .17, '#dffcf7', '#14302e', '#c9973a', curve=.14)
        I.slash(0, 0, .86, 90 - a + 85, 90 - a, .17, '#7df3df', 1.4)
    I.ring(0, 0, .17, .04, '#ffffff', 1.3, 'front')
@icon('updraft', '#dffcf7', '#2a7a8a', 'sky')
def f(I):
    I.glow(0, -.2, .9, '#20b8a0', .7, 'back', .55, 1.4)
    for i, (y, r) in enumerate(((-.8, .62), (-.48, .5), (-.14, .4), (.18, .34))): I.ring(0, y, r, .06, '#dffcf7', 1.2, 'back', .3, -6 if i % 2 else 6)
    for x in (-.55, .55): I.stroke([(x * .7, -.95), (x, -.3), (x * 1.3, .55)], .05, '#ffffff', 1.3, taper=(1, 0))
    o = I.obj((10, 20, 30), (.04, .46, 0), .62); h = o.part('iron', '#4a4450'); h.ellipsoid((0, .05, 0), (.5, .55, .5)); h.plane((0, -1, 0), (0, -.3, 0), op='clip'); o.part('void', '#08060a').box((0, -.02, .46), (.34, .055, .12))
    o.part('gold', '#c9973a').torus((0, -.3, 0), .48, .06)
    for s in (-1, 1): o.part('horn', '#e2d8c0').tube([(s * .4, .2, 0, .11), (s * .72, .42, 0, .08), (s * .74, .74, 0, .01)])
    for k, (x, y) in enumerate(((-.6, .05), (.62, .22), (.4, -.4))): P.rock(I.obj((20, 30, 15), (x, y, 0), 1.), .14, '#6a5a48', k)
@icon('windwall', '#aef3e7', '#123c48', 'night')
def f(I):
    shade(I, ss(-.55, -.75, Y), '#1a1c24')
    for i, x in enumerate(np.linspace(-.78, .78, 6)):
        I.stroke([(x, -.72), (x + .17, -.2), (x - .15, .3), (x + .1, .8 - .1 * (i % 2))], .13, '#22c0a8', 1.0, .4, 'back', True, (0, .7))
        I.stroke([(x + .04, -.68), (x + .2, -.2), (x - .1, .3), (x + .12, .72 - .1 * (i % 2))], .03, '#e8fffa', 1.4, .6, 'front', True, (.3, .9))
    I.ring(0, -.7, .95, .05, '#dffcf7', 1.1, 'front', .14)
    for k, (x, y) in enumerate(((-.5, .15), (.3, -.3), (.6, .42))): feather(I.obj((0, 0, 0), (x, y, 0), 1.).part('leaf', '#c8f060'), (0, 0, 0), .34, 30 + k * 60, .12)
@icon('tailwind', '#7df3df', '#1a5a6a', 'burst')
def f(I):
    for y, x1 in ((.3, -.35), (-.08, -.55), (-.46, -.4), (-.72, -.05)): I.stroke([(-1.1, y - .08), (x1, y)], .06, '#d8fff8', 1.2, .4, 'back', False, (1, 0))
    o = I.obj((8, 24, -12), (.18, -.06, 0), .92); boot(o, '#1f8a7c', '#5a3a28', '#e8c878', '#1a1210', 'leather')
    w = I.obj((0, 0, 0), (-.06, .02, .45), 1.).part('feather', '#f0fffc'); wing(w, (0, 0, 0), 6, (1.05, .45), (100, 185), .16)
@icon('slipstream', '#dffcf7', '#0c3030', 'void')
def f(I):
    path = [(-.72, -.7), (-.62, .3), (.0, -.15), (.42, .42)]
    I.stroke(path, .04, '#7df3df', 1.4, .5, 'back', False, (.8, 0))
    for (x, y), s, col in zip(path[:3], (.36, .46, .56), ('#0e4a48', '#17807a', '#2ab8a8')):
        I.ring(x, y, s * .42, .035, '#7df3df', s * 2.2, 'back', .45)
        P.dagger(I.obj((0, 0, -38), (x, y, 0), s), 1.2, .14, col, '#0e3a38', col)
    I.glow(.44, .44, .34, '#3ae0c8', 1.1); P.dagger(I.obj((0, 22, -42), (.3, .28, 0), 1.18), 1.35, .15, '#e8fffa', '#1f4a46', '#e3b341'); I.star(.82, .82, .34, '#ffffff', 1.5)
@icon('tempest', '#7df3df', '#12283a', 'storm')
def f(I):
    I.glow(0, .5, .8, '#20d0b8', 1.0, 'back', 1.4, .6)
    for i in range(9):
        u = i / 8; y = -.86 + 1.46 * u; r = .1 + .78 * u ** 1.3; x = .14 * np.sin(u * 5)
        I.ring(x, y, r, .045 + .045 * u, '#2ad8c0', 1.0, 'back', .26, 8 * np.sin(i * 2)); I.ring(x, y + .05, r * .9, .02, '#e8fffa', 1.1, 'front', .28, -10, (180, 360) if False else None)
    I.glow(0, .62, .22, '#ffffff', 1.5, 'front', 1.8, .6)
    I.bolt(-.6, .95, -.85, -.2, .03, '#fff0a0', 1.7, .2, 2, 'front', 3); I.bolt(.55, .95, .85, .0, .03, '#fff0a0', 1.7, .2, 2, 'front', 8)
    for k, (x, y, s) in enumerate(((-.62, -.35, .16), (.66, -.2, .13), (.45, -.66, .11), (-.3, -.7, .09))): P.rock(I.obj((20, 30, 15 * k), (x, y, 0), 1.), s, '#3a2e28', k + 3)
    I.sparks(16, 0, 0, .5, 1.05, '#dffcf7')

# ------------------------------------------------------------------ items
@icon('codexcinders', '#ffb347', '#5a1a10', 'fire')
def f(I):
    I.flame(0, -.35, .75, 1.45, seed=5, amp=1.2); o = I.obj((14, -24, -12), (0, -.14, 0), .88); P.book(o, '#2a1a18', '#f0c080', '#b8562a', .58, .74, .17, gem='#ff6a20')
    g = o.part('ember', '#ff8a20', em=1.8); [g.capsule((a, b, .2), (c, d, .2), .022, .008) for a, b, c, d in ((-.45, .6, -.2, .25), (.45, -.55, .2, -.25), (-.4, -.5, -.2, -.22), (.4, .55, .25, .2))]
    I.flame(.35, .45, .22, .55, seed=9, amp=1.0, on='front'); I.sparks(18, 0, .2, .4, 1.1, '#ffd080')
@icon('infinitefolio', '#d8a8ff', '#1c0c40', 'void')
def f(I):
    I.glow(0, .25, .7, '#8a40e0', 1.2); t = np.linspace(0, 2 * np.pi, 60)
    I.stroke([(.72 * np.cos(a) / (1 + np.sin(a) ** 2), .5 + .85 * np.sin(a) * np.cos(a) / (1 + np.sin(a) ** 2)) for a in t], .05, '#f0d8ff', 1.6, .55, 'front', False)
    o = I.obj((34, 0, 0), (0, -.45, 0), 1.0)
    for s in (-1, 1):
        o.part('leather', '#5a2a90').box((s * .47, -.03, -.08), (.48, .4, .04), rot=(0, -s * 14, 0), rnd=.02)
        for i in range(3): o.part('cloth', ('#c8b898', '#dccca8', '#fff2d0')[i]).box((s * (.43 - i * .02), .0 + i * .035, i * .06), (.42 - i * .02, .36, .025), rot=(0, -s * (14 - i * 3), s * i * 3), rnd=.012)
    for i, (x, y, a) in enumerate(((-.66, .34, 30), (.68, .2, -35), (.4, .78, 18))): I.obj((10, 20, a), (x, y, .2), 1.).part('cloth', '#f4e8c8').box((0, 0, 0), (.11, .15, .012), rnd=.008)
    I.stars(8, .95, '#e8d0ff', .08, 1.3)
@icon('stormstriders', '#ffe060', '#1c2c60', 'storm')
def f(I):
    I.glow(0, -.3, .8, '#4a80ff', .8)
    for at, col, s in (((-.24, .2, -.5), '#3a4a7a', .82), ((.12, -.12, .2), '#6f8fd8', .94)): o = I.obj((8, 26, 0), at, s); boot(o, col, '#2a2038', '#ffd040', '#141020', 'steel', 3, False)
    wing(I.obj((0, 0, 0), (-.18, .1, .4), 1.).part('gold', '#ffd040'), (0, 0, 0), 4, (.85, .42), (105, 165), .13)
    I.bolt(-.9, -.9, .9, -.82, .045, '#ffe860', 1.8, .12, 4, 'front', 2); I.bolt(-1, -.4, -.45, -.85, .025, '#a8d0ff', 1.5, .2, 1, 'front', 5)

# ------------------------------------------------------------------ War Council
@icon('might', '#ffd86b', '#6a3a10', 'burst')
def f(I):
    I.rays(0, .1, 14, .25, 1.35, '#ffe9a0', .7)
    for y, s in ((-.62, 1.), (-.28, .8)): I.stroke([(-.75 * s, y - .28), (0, y + .12), (.75 * s, y - .28)], .1, '#ff9a2b', 1.2, .4, 'back', False)
    P.gem(I.obj((8, 20, 0), (0, .2, 0), 1.0), '#ff9a20', .52, 1.05, 6, .6); I.star(-.18, .5, .3, '#ffffff', 1.3)
@icon('arms', '#ffc8a0', '#5a2420', 'burst')
def f(I):
    P.axe(I.obj((0, 25, 42), (-.12, .0, -.3), .98), 1.6, '#8a93a6', size=.9); P.hammer(I.obj((0, -25, -42), (.12, 0, -.2), .98), 1.6, '#6a7284', size=.95)
    P.sword(I.obj((0, 18, 0), (0, .04, .3), 1.12), 1.6, .15, '#eef4ff', '#e3b341')
@icon('guard', '#9fd0ff', '#1c3a6a', 'stone')
def f(I):
    I.glow(0, 0, .85, '#4a90e8', .9); o = I.obj((6, -14, 0), (0, -.02, 0), 1.02); P.shield(o, .66, .84, '#2c56b0', '#c8d4e8', None, mat='steel')
    g = o.part('gold', '#ffd040'); g.box((0, .02, .2), (.11, .4, .06), rnd=.02); g.box((0, .12, .2), (.34, .11, .06), rnd=.02)
@icon('plating', '#a8e04a', '#1c3a1c', 'smoke')
def f(I):
    I.glow(0, 0, .85, '#6ac030', .8); o = I.obj((16, 0, 0), (0, -.1, 0), 1.0)
    s = o.part('scale', '#4a8a3a'); s.ellipsoid((0, -.05, 0), (.7, .66, .5)); s.plane((0, -1, 0), (0, -.5, 0), op='clip')
    g = o.part('iron', '#8a94a0')
    for y, w in ((.34, .5), (.06, .66), (-.22, .72)): g.tube([(-w, y - .12, .2, .07), (-w * .5, y, .44, .085), (0, y + .05, .52, .09), (w * .5, y, .44, .085), (w, y - .12, .2, .07)])
    for x, y, a in ((0, .72, 0), (-.46, .52, 40), (.46, .52, -40), (-.72, .1, 72), (.72, .1, -72)): o.part('horn', '#e8dcc0').cone((x, y, 0), .14, .005, .2, rot=(0, 0, a))
    e = o.part('glow', '#ff5020', em=2); [e.ellipsoid((x, -.55, .42), (.09, .05, .05)) for x in (-.2, .2)]
@icon('fury', '#ff6a30', '#4a0c08', 'fire')
def f(I):
    I.glow(0, 0, .7, '#e02808', 1.0); o = I.obj((0, 0, 0), (0, .0, 0), 1.0)
    o.part('void', '#1a0404').ellipsoid((0, 0, -.1), (.66, .7, .25))
    h = o.part('scale', '#a82a1a'); h.torus((0, 0, 0), .7, .16, rot=(90, 0, 0), ez=1)
    t = o.part('bone', '#f4e8c8')
    for x, L in ((-.34, .5), (-.11, .24), (.11, .24), (.34, .5)): t.cone((x, .6 - L / 2 - abs(x) * .25, .14), .005, .11, L / 2); t.cone((x, -.6 + L / 2 + abs(x) * .25, .14), .11, .005, L / 2)
    I.glow(0, -.05, .24, '#ffb040', 1.3, 'front')
    for k in (-.3, 0, .3): I.stroke([(.55 + k, .95), (-.55 + k, -.95)], .035, '#ffe0a0', 1.1, taper=(1, 1))

# ------------------------------------------------------------------ match
@icon('gold', '#ffd86b', '#4a3010', 'smoke')
def f(I):
    I.glow(0, -.2, .85, '#e8a020', .7); o = I.obj((30, 0, 0), (0, -.12, 0), 1.0)
    g = np.random.default_rng(3)
    for x, z, n in ((-.52, -.05, 3), (0, -.3, 7), (.52, -.05, 4), (-.22, .3, 2), (.3, .36, 1)):
        for i in range(n): coin(o, (x + g.uniform(-.03, .03), -.55 + i * .15, z), .29, col='#e8ac30' if i % 2 else '#ffc848')
    I.star(.02, .5, .3, '#ffffff', 1.3); I.star(-.55, -.05, .18, '#fff0c0', 1.2)
@icon('income', '#ffd86b', '#5a1c18', 'burst')
def f(I):
    wardrum(I.obj((24, 0, 0), (0, -.42, 0), .82))
    I.glow(0, .5, .5, '#ffc030', 1.0); o = I.obj((0, 20, 0), (0, .46, .5), 1.0); coin(o, (0, 0, 0), .44, (90, 0, 0)); t = o.part('gold', '#a86818'); t.torus((0, 0, .07), .32, .035, rot=(90, 0, 0)); t.extrude([(0, .2), (.15, 0), (0, -.2), (-.15, 0)], .04, at=(0, 0, .08), bevel=.5, ridge=.02)
    for x in (-.68, .68): I.stroke([(x, .1), (x, .72)], .04, '#fff0a0', 1.4, taper=(1, 0)); I.stroke([(x - .13, .55), (x, .76), (x + .13, .55)], .04, '#fff0a0', 1.4, curve=False)
@icon('drum', '#ff9a4a', '#3a1410', 'smoke')
def f(I):
    I.ring(0, .35, .8, .04, '#ffb060', .9, 'back'); I.ring(0, .35, 1.05, .04, '#ffb060', .6, 'back')
    wardrum(I.obj((26, 8, 0), (0, -.22, 0), 1.05))
    for s in (-1, 1): o = I.obj((0, 0, 0), (0, 0, .9), 1.); w = o.part('wood', '#d8b070'); w.capsule((s * .82, .82, 0), (s * .2, .26, 0), .055, .055); o.part('leather', '#f0e0c0').sphere((s * .18, .24, 0), .14)
    I.star(0, .22, .34, '#ffe0a0', 1.3)
@icon('heart', '#ff6a6a', '#3a0c18', 'void')
def f(I):
    I.glow(0, .0, .85, '#e02040', 1.1); o = I.obj((0, -10, 0), (0, -.02, 0), 1.0); o.part('crystal', '#c81838', em=.3).extrude(heart_pts(1.), .14, bevel=.6, ridge=.06, curve=30)
    s = I.obj((0, 0, 0), (0, .02, .8), .72); k = s.part('stone', '#d8d0c0'); k.box((0, -.2, 0), (.26, .34, .06)); [k.box((x, .24, 0), (.075, .11, .06)) for x in (-.21, 0, .21)]; [k.box((x, -.34, 0), (.1, .22, .06)) for x in (-.36, .36)]
    s.part('void', '#2a0810').extrude([(-.11, -.54), (-.11, -.26), (0, -.13), (.11, -.26), (.11, -.54)], .05, at=(0, 0, .05))
@icon('repair', '#ffd8a0', '#3a3a48', 'stone')
def f(I):
    o = I.obj((18, 26, 0), (-.1, -.55, 0), 1.0); b = o.part('stone', '#a8a096', disp=('chisel', .02, 3)); b.box((0, 0, 0), (.62, .33, .36), rnd=.04); b.tube([(-.1, .36, .36, .045), (.04, .12, .38, .035), (-.08, -.04, .38, .025), (.02, -.22, .37, .006)], op='sub', k=.01)
    P.hammer(I.obj((0, -20, 50), (.22, .2, .3), 1.05), 1.45, '#8a93a6', size=1.1)
    I.star(-.2, -.18, .5, '#ffd060', 1.5); I.sparks(16, -.2, -.18, .15, .75, '#ffd060')
@icon('keep2', '#ffd8a0', '#3a5a8a', 'sky')
def f(I):
    I.glow(0, .1, .9, '#f0b060', .6); o = I.obj((10, 16, 0), (0, -.04, 0), 1.0); keep(o, [(-.48, .65, .22), (.1, 1.05, .3)], roof='#3a62b0')
    o.part('stone', '#6a8a48').ellipsoid((0, -.85, 0), (.9, .14, .5))
@icon('keep3', '#ffd86b', '#6a2a50', 'burst')
def f(I):
    I.rays(0, .2, 16, .3, 1.4, '#ffd86b', .7); o = I.obj((10, 0, 0), (0, -.05, 0), 1.0); keep(o, [(-.66, .72, .18), (.66, .72, .18), (-.34, 1.02, .19), (.34, 1.02, .19), (0, 1.3, .25)], '#c8c0b8', '#c02830')
    w = o.part('stone', '#9a948e'); w.box((0, -.6, .3), (.72, .22, .08), rnd=.02); o.part('gold', '#e3b341').extrude([(-.18, -.82), (-.18, -.58), (0, -.42), (.18, -.58), (.18, -.82)], .05, at=(0, 0, .4))
    I.star(0, .9, .22, '#fff0c0', 1.4)
@icon('recall', '#8ac8ff', '#101c4a', 'void')
def f(I):
    I.swirl(0, -.1, 1.15, 3, 1.5, '#40a0ff', 1.3); I.glow(0, -.3, .5, '#a0e0ff', 1.1)
    o = I.obj((8, 14, 0), (0, -.14, 0), .68); keep(o, [(0, 1.0, .34)], '#d8e4f8', '#2a50a0')
    I.ring(0, -.68, .68, .06, '#bfe4ff', 1.5, 'front', .3)
    I.stroke([(-.9, .35), (-.55, .88), (.1, .88), (.42, .62)], .075, '#e8f6ff', 1.5, .6, 'front', True, (.8, 0)); I.stroke([(.14, .56), (.47, .56), (.46, .9)], .06, '#e8f6ff', 1.5, .6, 'front', False)
@icon('levy', '#e8c878', '#3a4a2a', 'sky')
def f(I):
    o = I.obj((0, 0, 0), (0, 0, 0), 1.0)
    for x, a, h in ((-.7, 8, .78), (-.42, 3, .9), (.66, -8, .82)):
        o.part('wood', '#6a4a28').capsule((x + a * .01, -1, -.1), (x - a * .004, h - .22, -.1), .035, .035); o.part('steel', '#dfe6f2').extrude([(-.09, 0), (0, .3), (.09, 0), (0, -.06)], .03, at=(x - a * .004, h - .22, -.1), bevel=.5, ridge=.01)
    o.part('wood', '#8a6030').capsule((-.08, -1, .1), (-.08, .8, .1), .055, .055); o.part('gold', '#e3b341').sphere((-.08, .86, .1), .1); o.part('wood', '#8a6030').capsule((-.2, .66, .1), (.66, .66, .1), .035, .035)
    o.part('cloth', '#b02a24').extrude([(-.06, .64), (.62, .64), (.62, -.3), (.45, -.08), (.28, -.34), (.11, -.08), (-.06, -.3)], .035, at=(0, 0, .14))
    g = o.part('gold', '#ffd040'); g.torus((.28, .26, .2), .16, .05, rot=(90, 0, 0))
@icon('clash', '#fff0c0', '#5a2030', 'burst')
def f(I):
    I.glow(0, .22, .5, '#ffb030', 1.3); I.rays(0, .22, 12, .1, 1.2, '#fff0c0', .8)
    P.sword(I.obj((0, 22, -45), (-.1, -.1, 0), 1.1), 1.6, .15, '#a8c8ff', '#3a5ab0', '#1a2450', '#60a0ff'); P.sword(I.obj((0, -22, 45), (.1, -.1, .05), 1.1), 1.6, .15, '#ffb0a0', '#a03028', '#3a1010', '#ff5030')
    I.star(0, .22, .7, '#ffffff', 1.7); I.sparks(20, 0, .22, .2, .85, '#ffd060')
@icon('siege', '#ff7a30', '#2a1c30', 'storm')
def f(I):
    I.glow(0, -.6, .8, '#d04010', 1.0); o = I.obj((8, 0, 0), (0, -.08, 0), 1.0)
    h = o.part('stone', '#5a4a58', k=.1, disp=('chisel', .025, 3)); h.ellipsoid((0, -.02, 0), (.52, .56, .42)); h.box((0, -.46, .08), (.4, .24, .28), rnd=.12); h.capsule((-.36, .2, .34), (-.04, .08, .46), .12, .1); h.capsule((.36, .2, .34), (.04, .08, .46), .12, .1)
    for s in (-1, 1): o.part('horn', '#d8c8a0').tube([(s * .38, .32, 0, .19), (s * .76, .34, .05, .16), (s * .94, .62, .1, .1), (s * .82, .96, .14, .008)]); o.part('glow', '#ff9a10', em=3).ellipsoid((s * .2, -.04, .44), (.13, .065, .08), rot=(0, 0, s * 20)); o.part('horn', '#e8dcc0').cone((s * .24, -.4, .37), .07, .005, .16)
    o.part('void', '#180808').box((0, -.53, .32), (.22, .055, .08))
    for s in (-1, 1): I.glow(s * .2, -.11, .13, '#ff8010', 1.2, 'front')
@icon('twilight', '#ffb060', '#1a1040', 'night')
def f(I):
    I.rays(0, .02, 22, .5, 1.25, '#c070ff', .7); I.glow(0, .02, .68, '#ff8030', 1.5); I.ring(0, .02, .6, .07, '#ffd890', 1.6, 'back')
    disc(I, 0, .02, .56, '#ffd890', 1.); shade(I, ss(.57, .54, np.hypot(X + .05, Y + .02)), '#07040f')
    I.star(.44, .42, .48, '#ffffff', 1.6); I.stars(10, 1.0, '#ffffff', .06, 1.0)
@icon('grub', '#ffd040', '#2a3a14', 'smoke')
def f(I):
    I.glow(0, -.1, .9, '#d8a010', .7); o = I.obj((12, 0, 0), (0, 0, 0), 1.0)
    for x, y, r, z in ((-.68, -.18, .2, -.1), (-.5, -.42, .27, 0), (-.18, -.54, .33, .05), (.2, -.44, .37, .1), (.38, -.1, .36, .15), (.3, .3, .4, .25)): o.part('gold', '#f0b828').sphere((x, y, z), r)
    for s in (-1, 1): o.part('void', '#140c04').sphere((.3 + s * .15, .36, .63), .085); o.part('glow', '#ffffff', em=1.6).sphere((.33 + s * .15, .4, .72), .028); o.part('horn', '#6a3a10').tube([(.3 + s * .16, .62, .3, .045), (.3 + s * .34, .86, .3, .03), (.3 + s * .48, .86, .3, .02)])
    o.part('void', '#3a1c04').tube([(.2, .17, .65, .022), (.3, .12, .66, .022), (.4, .17, .65, .022)])
    I.star(-.2, -.3, .2, '#ffffff', 1.1); I.star(.72, .66, .24, '#fff0a0', 1.3)
@icon('relic', '#80ffd0', '#14302c', 'stone')
def f(I):
    I.glow(0, .2, .8, '#20e0a0', 1.0); I.rays(0, .22, 10, .3, 1.2, '#a0ffe0', .5); o = I.obj((14, 18, 0), (0, -.04, 0), 1.0)
    g = o.part('gold', '#c89838'); g.revolve([(0, -.88), (.46, -.88), (.42, -.74), (.12, -.64), (.1, -.3), (.2, -.2), (.5, .0), (.56, .28), (.48, .28), (.42, .06), (0, -.08)])
    P.gem(I.obj((0, 25, 0), (0, .46, .3), .62), '#40ffc0', .46, .9, 6, .9)
    for s in (-1, 1): g.tube([(s * .5, .2, 0, .045), (s * .8, .1, 0, .045), (s * .66, -.22, 0, .045), (s * .2, -.26, 0, .04)])
    o.part('crystal', '#e03040', em=.9).sphere((0, .08, .52), .09)
@icon('underdog', '#ff5040', '#280c10', 'smoke')
def f(I):
    I.glow(0, -.05, .9, '#c01810', 1.0)
    for a in (35, 90, 145, 215, 325): s, c = np.cos(np.radians(a)), np.sin(np.radians(a)); I.stroke([(s * 1.4, c * 1.4), (s * .82, c * .82)], .09, '#ffb0a0', 1.0, .5, 'back', False, (0, 1))
    o = I.obj((6, 0, 0), (0, -.06, 0), 1.02); h = o.part('feather', '#8a8e9c', k=.08); h.ellipsoid((0, .06, 0), (.44, .38, .34)); h.capsule((0, -.04, .2), (0, -.3, .52), .21, .13)
    for s in (-1, 1): h.cone((s * .34, .5, -.05), .19, .005, .28, rot=(0, 0, -s * 24)); o.part('leather', '#5a2a30').cone((s * .35, .5, .08), .09, .005, .18, rot=(0, 0, -s * 24)); h.cone((s * .46, -.18, 0), .17, .005, .24, rot=(0, 0, s * 122)); o.part('glow', '#ffd020', em=2.4).ellipsoid((s * .18, .08, .34), (.1, .045, .05), rot=(0, 0, s * 25)); o.part('bone', '#fff4e0').cone((s * .1, -.48, .5), .005, .045, .09)
    o.part('void', '#100406').sphere((0, -.23, .66), .085); o.part('void', '#300808').ellipsoid((0, -.46, .4), (.17, .09, .1)); o.part('feather', '#6a6e7c').capsule((-.1, -.6, .36), (.1, -.6, .36), .075, .075)
@icon('clock', '#ffe0a0', '#2a2a50', 'night')
def f(I):
    I.glow(0, 0, .8, '#6080d0', .8); o = I.obj((10, 20, -10), (0, 0, 0), 1.02)
    g = o.part('gold', '#c89030'); [g.cyl((0, y, 0), .56, .08, rnd=.03) for y in (-.82, .82)]; [g.capsule((x, -.8, 0), (x, .8, 0), .05, .05) for x in (-.47, .47)]
    s = o.part('glow', '#ffb830', em=1.0); s.cone((0, -.52, 0), .36, .02, .23); s.cone((0, .2, 0), .02, .22, .14); s.capsule((0, -.4, 0), (0, .06, 0), .022, .022)
    for y in (-1, 1): I.stroke([(-.38, y * .72), (-.34, y * .44), (-.05, y * .06)], .025, '#e0f0ff', 1.1); I.stroke([(.38, y * .72), (.34, y * .44), (.05, y * .06)], .025, '#e0f0ff', 1.1)
