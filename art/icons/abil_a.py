from kit import icon
import props as P, numpy as np
import kit as K, cv2
S, X, Y, RAD, C, ss, noise, mix = K.S, K.X, K.Y, K.RAD, K.C, K.ss, K.noise, K.mix
SC = lambda a: (np.sin(np.radians(a)), np.cos(np.radians(a)))
def on_arc(cx, cy, r, a): return cx + r * np.cos(np.radians(a)), cy + r * np.sin(np.radians(a))

# ================================================================== painted helpers
def ghost(I, build, rot=(0, 0, 0), at=(0, 0, 0), scale=1., col='#9fe8ff', amp=1., fill=.1, pw=1.6, on='back', fade=None):
    """translucent spirit copy of a sculpture: only its outline and folds glow"""
    o = K.Obj(rot, at, scale); build(o); q = S * S; b = dict(z=np.full(q, -1e9, np.float32), n=np.zeros((q, 3), np.float32), c=np.zeros((q, 3), np.float32), m=np.zeros(q, np.int32), ao=np.ones(q, np.float32), cu=np.zeros(q, np.float32), sh=np.ones(q, np.float32), em=np.zeros(q, np.float32), p=np.zeros((q, 3), np.float32))
    o.trace(b); v = np.where(b['z'] > -1e8, fill + (1 - np.clip(b['n'][:, 2], 0, 1)) ** pw + .5 * np.clip(b['cu'], 0, 1) + .12 * b['em'], 0).reshape(S, S).astype(np.float32); v = K.blur(v, .8)
    I._add(C(col) * (v * (amp if fade is None else amp * fade))[..., None], on)
def mask(pts, soft=0, curve=0):
    p = K.spline(list(pts) + [pts[0]], curve)[:-1] if curve else np.asarray(pts, float); m = np.zeros((S * 2, S * 2), np.uint8); cv2.fillPoly(m, [np.round(np.stack([(p[:, 0] + 1) * S, (1 - p[:, 1]) * S], 1)).astype(np.int32)], 255, cv2.LINE_AA); m = cv2.resize(m, (S, S), interpolation=cv2.INTER_AREA).astype(np.float32) / 255; return K.blur(m, soft) if soft else m
def light(I, pts, col, amp=1., on='back', soft=1., curve=0, grad=1.): I._add(C(col) * (mask(pts, soft, curve) * grad * amp)[..., None], on)
def paint(I, m, col): I.bg = mix(I.bg, C(col), np.asarray(m, np.float32)[..., None])

# ================================================================== props
def sun(o, at, r, col='#ffd070', n=12, mat='gold', d=.03, em=0, core=.5):
    p = o.part(mat, col, em=em); p.ellipsoid(at, (r * core, r * core, d * 2.4))
    for i in range(n): l = r * (1 if i % 2 == 0 else .8); p.extrude([(-r * .15, r * core * .9), (0, l), (r * .15, r * core * .9)], d, at=at, rot=(0, 0, 360 / n * i), bevel=.6, ridge=.012)
def feather(p, x, y, z, a, l, w, d=.03, sg=1, **k):
    """leaf-shaped feather growing from (x,y,z); a = clockwise angle from straight up"""
    p.extrude([(sg * u * w, v * l) for u, v in ((0, 0), (.55, .2), (.8, .55), (.55, .88), (.05, 1), (-.55, .82), (-.7, .45), (-.4, .12))], d, at=(x, y, z), rot=(0, 0, -a * sg), bevel=.4, ridge=.008, curve=20, **k)
def wing(o, sg=1, cols=('#fffaf0', '#e4dcd0', '#b8aeb0'), size=1., at=(0, 0, 0), n=(8, 7, 5), a0=172, a1=52, mat='feather', bone='#fffaf0', wid=.1):
    """raised heraldic wing, shoulder at `at`, sweeping toward sg*x"""
    E = K.spline([(0, 0), (.18, .3), (.46, .52), (.82, .62)], 40); ax, ay, az = at
    for L, (cnt, ln, dz, c) in enumerate(((n[0], 1., 0, cols[2]), (n[1], .66, .05, cols[1]), (n[2], .38, .09, cols[0]))):
        p = o.part(mat, c)
        for i in range(cnt): t = (i + .35) / cnt; e = E[int(t * 40)]; feather(p, ax + sg * e[0] * size, ay + e[1] * size, az + dz + .006 * i, a0 + (a1 - a0) * t ** .85, size * ln * (.42 + .5 * t ** .8), size * wid * (1.05 if L else 1.), sg=sg)
    o.part(mat, bone).tube([(ax + sg * x * size, ay + y * size, az + .1, size * r) for (x, y), r in zip(((0, 0), (.18, .3), (.46, .52), (.84, .63)), (.09, .08, .065, .02))])
def heart(p, s=1., at=(0, 0, 0), z=1.):
    x, y, zz = at
    for sg in (-1, 1): p.capsule((x, y - .66 * s, zz), (x + sg * .27 * s, y + .2 * s, zz), .03 * s, .33 * s, fx=1.12, fz=z)
def ribbon(o, col, line, half, r=.03, dy=0, mat='cloth', **k):
    """waving cloth strip along (x,y,z) points; half = half height"""
    return o.part(mat, col, **k).tube([(x, y + dy, z, r) for x, y, z in line], flat=half / r, side=(0, 1, 0), n=26)

def kite(o, w=.66, h=.86, face='#2350b4', rim='#d8a640', d=.16):
    Q = K.spline([(-w, h * .62), (-w * .5, h * .72), (0, h * .84), (w * .5, h * .72), (w, h * .62), (w * .97, -h * .08), (w * .62, -h * .62), (0, -h), (-w * .62, -h * .62), (-w * .97, -h * .08), (-w, h * .62)], 50)[:-1]
    f = o.part('steel', face); f.ellipsoid((0, 0, -.12), (w * 1.7, h * 1.6, .12 + d)); f.extrude(Q * .95, .6, op='clip'); a = o.part('gold', rim, k=.02); a.extrude(Q, .085, bevel=1.2, ridge=.02); a.extrude(Q * .84, .4, op='sub')
def child(I, o, hinge, rot, s=1.):
    """sculpture hanging on another one (jaw, finger...): local origin at `hinge` of the parent"""
    c = I.obj((0, 0, 0), (0, 0, 0), o.s * s); c.R = o.R @ K.rotm(rot); c.at = tuple(np.asarray(o.at, float) + o.s * (o.R @ np.asarray(hinge, float))); return c

# ================================================================== SER BALDRIC
@icon('oathstrike', '#ffe9a0', '#5e1a10', 'stone')
def f(I):
    I.stroke([(0, 1.4), (0, -.8)], .3, '#ff9c3a', .9, .05, 'back', False); I.stroke([(0, 1.4), (0, -.8)], .13, '#ffe2a0', 1.2, .3, 'back', False); I.rays(0, -.6, 20, .1, 1.15, '#ffb84a', .8)
    b = I.obj((34, 0, 0), (0, -.62, 0)); g = b.part('glow', '#ff3410'); g.torus((0, 0, 0), .74, .05); g.torus((0, 0, 0), .5, .028)
    for i in range(8): s, c = SC(45 * i + 10); g.box((s * .62, 0, c * .62), (.02, .02, .09), rot=(0, 45 * i + 10 + (35 if i % 2 else -35), 0))
    s = I.obj((-14, 32, 176), (.01, .14, .35), 1.02); P.sword(s, 1.62, .18, '#ffe9c4', '#e0a030', '#5a1c18', '#ff3410')
    I.glow(0, -.62, .2, '#ffd890', 1.2, 'front', 1.6, .7); I.sparks(18, 0, -.55, .25, .85, '#ffc060', .02)
@icon('rampart', '#d6e2ff', '#3c4a68', 'smoke')
def f(I):
    I.glow(0, -.5, .7, '#7f9ce0', .8, 'back', 1.7, .7); I.ring(0, -.56, .92, .05, '#dfeaff', 1.1, 'back', .3); I.ring(0, -.56, 1.25, .05, '#8fa8dc', .7, 'back', .33)
    o = I.obj((-8, 22, -8), (0, .1, 0), 1.06); kite(o); sun(o, (0, .1, .15), .42, '#ffc860')
    r = I.obj((26, 0, 0), (0, -.86, .5))
    for i, (x, y, z, s) in enumerate(((-.72, .02, 0, .26), (.7, 0, 0, .27), (-.36, -.04, .16, .22), (.34, -.03, .18, .23), (0, -.1, .3, .24), (-.98, .1, -.1, .2), (.98, .08, -.1, .2))): P.rock(r, s, '#434c60', i, (x, y, z))
    for i, (x, y, s) in enumerate(((-.78, -.2, .11), (.8, -.12, .12), (-.9, .18, .07), (.7, .22, .06), (.92, .4, .05))): P.rock(I.obj((20 * i, 30 * i, 0), (x, y, .4)), s, '#59637a', i + 9)
    I.ring(0, -.6, 1.0, .03, '#dfeaff', .9, 'front', .3, 0, (185, 355)); I.sparks(12, 0, -.5, .4, 1., '#eaf2ff', .018)
@icon('bannervale', '#9cc0ff', '#1c3f96', 'sky')
def f(I):
    I.glow(.1, .1, .8, '#6f9cf0', .7); I.ring(-.1, -.74, .8, .05, '#ffd86b', 1.5, 'back', .26); I.glow(-.1, -.74, .5, '#ffcf60', .9, 'back', 1.7, .4)
    o = I.obj((0, 0, -9), (0, 0, 0), 1.); w = o.part('wood', '#6e4426'); w.capsule((-.56, -1.0, 0), (-.56, .86, 0), .05, .045); g = o.part('gold', '#e0a030'); g.extrude([(-.56, 1.1), (-.47, .93), (-.53, .84), (-.59, .84), (-.65, .93)], .05, bevel=.6); g.sphere((-.56, .84, 0), .075); [g.cyl((-.56, y, 0), .065, .03) for y in (-.2, .72)]
    L = [(-.56, .3, 0), (-.3, .3, .13), (.02, .3, .02), (.34, .3, -.12), (.62, .3, .06), (1.0, .3, .16)]; ribbon(o, '#f0b440', L, .42)
    o.parts[-1].extrude([(1.3, .72), (.6, .3), (1.3, -.12)], .5, op='sub'); ribbon(o, '#2448a8', L, .055, .036, .36); ribbon(o, '#2448a8', L, .055, .036, -.36); [p.extrude([(1.3, .72), (.6, .3), (1.3, -.12)], .5, op='sub') for p in o.parts[-2:]]
    sun(o, (-.02, .3, .05), .29, '#2448a8', 10, 'cloth', .03, 0, .55); r = I.obj((0, 0, 0), (0, 0, .1)); r.part('leaf', '#3f8a3a', disp=('lump', .03, 4)).ellipsoid((-.2, -1.32, 0), (1.5, .58, .7)); [P.rock(r, s, '#8a8f9a', i, (x, -.8, z)) for i, (x, z, s) in enumerate(((-.62, .45, .12), (-.4, .5, .15), (-.18, .45, .1)))]
    I.sparks(10, 0, -.4, .3, .9, '#ffe08a', .018)
@icon('aegisdawn', '#ffd9a0', '#a03c4c', 'sky')
def f(I):
    I.glow(0, -.9, .9, '#ff7a3a', 1.1, 'back', 1.6, .8); I.rays(0, 0, 26, .5, 1.45, '#fff0c0', .9); I.glow(0, 0, .85, '#ffb050', .9)
    o = I.obj((6, -20, 0), (0, 0, 0), .98); g = o.part('gold', '#f0a828')
    for i in range(16): l = .97 if i % 2 == 0 else .8; g.extrude([(-.12, .58), (0, l), (.12, .58)], .05, at=(0, 0, -.04), rot=(0, 0, 22.5 * i), bevel=.7, ridge=.012)
    g.torus((0, 0, 0), .6, .07, rot=(90, 0, 0)); c = o.part('crystal', '#ffb648', em=.18); c.ellipsoid((0, 0, -.02), (.57, .57, .2)); h = o.part('gold', '#ffd060'); h.torus((0, 0, .13), .37, .03, rot=(90, 0, 0)); sun(o, (0, 0, .17), .33, '#fff0c0', 8, 'gold', .035, .5, .55); o.part('glow', '#fff0c8').ellipsoid((0, 0, .24), (.11, .11, .06))
    for a in (45, 135, 225, 315): s, k = SC(a); h.capsule((s * .38, k * .38, .13), (s * .57, k * .57, .03), .028, .028)
    I.ring(0, 0, .8, .03, '#fff6d8', .9, 'front', 1, 0, (95, 175)); I.star(-.38, .42, .36, '#fff6d8', 1.1); I.sparks(14, 0, 0, .7, 1., '#fff0c0', .02)
@icon('vigor', '#fff3d0', '#17543a', 'burst')
def f(I):
    I.glow(0, .05, .7, '#fff0c0', .9); I.rays(0, .05, 18, .3, 1.4, '#c8ffd0', .6)
    o = I.obj((4, 0, 0), (0, -.02, -.12), .92); [wing(o, s, ('#ffffff', '#f2ead8', '#d8c8a8'), .98, (s * .16, -.16, 0), a1=34, wid=.12) for s in (-1, 1)]
    h = I.obj((-4, -10, 0), (0, -.06, .3), .84); heart(h.part('crystal', '#e0142a', em=.12, k=.05), 1.05); g = h.part('glow', '#ffc23a'); zf = lambda y: .36 - .42 * max(0, -y - .05) ** 1.25; Z = [(.02, .42), (.06, .22), (.0, .0), (.05, -.22), (-.01, -.46)]
    g.tube([(x, y, zf(y), .016) for x, y in Z], n=16); [g.capsule((x - .12, y - .03, zf(y)), (x + .12, y + .03, zf(y)), .024, .024) for x, y in ((.05, .3), (.04, .13), (.01, -.04), (.04, -.21), (.02, -.37))]
    I.star(-.24, .34, .2, '#ffffff', 1.1); I.sparks(12, 0, 0, .5, .95, '#fff3c0', .02)
def helm(o, c='#f0a828', c2='#ffcf60', eye='#fff0b8'):
    T = np.array([(-.36, .2), (-.32, .03), (-.07, -.05), (-.055, -.75), (.055, -.75), (.07, -.05), (.32, .03), (.36, .2), (.07, .1), (0, .16), (-.07, .1)])
    def body(p, r=0): p.ellipsoid((0, .2, -.04), (.5 + r, .54 + r, .54 + r), k=.12); p.extrude([(0, -.72 - r), (-.24, -.6), (-.44 - r, -.2), (-.46 - r, .25), (.46 + r, .25), (.44 + r, -.2), (.24, -.6)], .52 + r, bevel=1.6, ridge=.3, k=.12)
    g = o.part('gold', c); body(g); g.extrude(T, 1., at=(0, 0, 1.05), op='sub', k=.02); v = o.part('void', '#1a0a02'); v.ellipsoid((0, .1, -.04), (.42, .5, .42)); v.extrude([(-.36, .1), (.36, .1), (.2, -.55), (-.2, -.55)], .4)
    t = o.part('gold', c2); body(t, .022); t.extrude(np.array([(-.44, .3), (-.38, -.04), (-.13, -.13), (-.11, -.9), (.11, -.9), (.13, -.13), (.38, -.04), (.44, .3), (.1, .2), (0, .28), (-.1, .2)]), 1., at=(0, 0, 1.05), op='clip'); t.extrude(T, 1.2, at=(0, 0, 1.05), op='sub')
    e = o.part('glow', eye); [e.ellipsoid((s * .185, .085, .4), (.095, .042, .06), rot=(0, 0, s * 14)) for s in (-1, 1)]; o.part('gold', c2, disp=('strands', .012, 14)).extrude([(-.66, -.1), (-.66, .5), (-.3, .98), (.2, 1.08), (.6, .86), (.62, .52), (.3, .74), (-.1, .74), (-.45, .4)], .085, rot=(0, -90, 0), curve=36)
@icon('colossus', '#ffd86b', '#5a2206', 'fire')
def f(I):
    I.rays(0, .1, 24, .3, 1.7, '#ffd070', 1.4); I.glow(0, .1, .8, '#ff9a20', 1.2)
    h = I.obj((-8, 14, 0), (0, .06, -.5), 1.02); t = h.part('gold', '#ffb838', em=.12); t.torus((0, 0, 0), .76, .05, rot=(90, 0, 0)); [t.extrude([(-.08, .78), (0, 1.14 if i % 2 == 0 else .96), (.08, .78)], .04, rot=(0, 0, 22.5 * i), bevel=.7) for i in range(16)]
    b = I.obj((-8, 14, 0), (0, -.72, -.2), .95); a = b.part('gold', '#a8661a', k=.03); a.ellipsoid((0, -.35, 0), (.62, .5, .4)); a.cone((0, .06, 0), .42, .32, .14)
    for s in (-1, 1): a.ellipsoid((s * .82, -.18, 0), (.42, .36, .4)); q = b.part('gold', '#ffc850'); [q.torus((s * (.8 + .05 * j), -.2 - .13 * j, 0), .42 - .02 * j, .032, ry=1.4, rot=(0, 0, s * -18)) for j in (0, 1)]; [q.cone((s * (.66 + .2 * j), .2 - .07 * j, .08), .08, .005, .14, rot=(0, 0, s * (-8 - 22 * j))) for j in (0, 1)]
    helm(I.obj((-10, 14, 0), (0, .04, .12), .98)); I.star(-.13, .06, .16, '#fff0b8', .9); I.star(.2, .05, .16, '#fff0b8', .9); I.sparks(16, 0, .2, .6, 1.1, '#ffe08a', .022)

# ================================================================== GORVANA
def hot_axe(o, L=1.5, size=1.1):
    P.axe(o, L, '#8a7e88', wood='#4a261a', trim='#d08030', size=size); y = L * .32; s = size; o.part('glow', '#ff8a2a').extrude([(.5 * s, y + .41 * s), (.63 * s, y + .12 * s), (.63 * s, y - .16 * s), (.46 * s, y - .45 * s), (.56 * s, y - .14 * s), (.565 * s, y + .1 * s)], .03, curve=30)
@icon('twinfang', '#ffb347', '#48201a', 'smoke')
def f(I):
    I.glow(0, 0, .75, '#c8501a', .8); I.ring(0, 0, .84, .02, '#ff9a40', .5)
    for k in (0, 1):
        a = 135 + 180 * k; x, y = on_arc(0, 0, .3, a); I.slash(0, 0, .93, a + 165, a + 4, .42, '#ff7a24', 1.5, 'back'); I.slash(0, 0, .74, a + 130, a + 8, .16, '#ffd08a', 1.1, 'back', seed=3); hot_axe(I.obj((0, 14, a - 90), (x + (.13 if k else -.13), y + (.13 if k else -.13), .15 * k), .84))
    I.sparks(16, 0, 0, .5, 1., '#ffc060', .022)
@icon('tailsweep', '#ffc89a', '#4a3a34', 'smoke')
def f(I):
    I.glow(0, -.2, .8, '#c07a48', .8); I.slash(-.06, -.02, .97, 205, 455, .5, '#ffb070', 1.4, 'back'); I.slash(-.06, -.02, .84, 235, 440, .2, '#fff0d8', .9, 'back', seed=5)
    o = I.obj((0, 0, 0), (0, 0, 0), 1.); T = [(-1.2, -.42, -.2, .36), (-.72, -.62, 0, .34), (-.16, -.62, .16, .29), (.32, -.4, .22, .23), (.56, -.02, .16, .17), (.5, .36, .06, .115), (.22, .58, 0, .07), (-.06, .62, 0, .035)]
    o.part('scale', '#b83c22', disp=('plates', .02, 7)).tube(T, n=40); o.part('scale', '#e8b080', disp=('rings', .008, 7)).tube([(x * (1 - .34 * r) - .1 * r, y * (1 - .62 * r) + .1 * r, z + .1 * r, r * .74) for x, y, z, r in T], n=40); h = o.part('horn', '#2e1c1a'); Q = K.spline(T, 60)
    for i in (6, 13, 20, 27, 34, 40, 46, 51): p, d = Q[i], Q[i + 1] - Q[i - 1]; n = np.array([d[1], -d[0]]); n /= np.linalg.norm(n); r = p[3]; b = p[:3] + np.array([n[0], n[1], .25]) * r * .8; h.capsule(tuple(b), tuple(b + np.array([n[0] - .5 * d[0] / np.hypot(*d[:2]), n[1] - .5 * d[1] / np.hypot(*d[:2]), .2]) * (.12 + r * 1.1)), r * .42, .006)
    h.extrude([(0, 0), (.13, .1), (.06, .16), (0, .46), (-.06, .16), (-.13, .1)], .06, at=(-.02, .62, 0), rot=(0, 0, 84), bevel=.6)
    r = I.obj((20, 10, 0), (0, 0, .3)); [P.rock(r, s, '#8a6a50', i, (x, y, 0)) for i, (x, y, s) in enumerate(((.86, -.5, .13), (.62, -.76, .1), (.92, .42, .08), (.1, .9, .07), (-.42, .82, .06)))]
    I.smoke(-.2, -1.0, .45, '#a8805c', .75, 1, 2.2, .7); I.sparks(10, .3, 0, .5, .9, '#ffe0b8', .02)
def dragon(I, rot, at, s=1., jaw=34, c='#b8351f', belly='#e0a878', horn='#2a1a1a', eye='#ffd040', neck=True):
    """Gorvana's wyrm: horned dragon head looking along +z, mouth open by `jaw` degrees"""
    o = I.obj(rot, at, s); p = o.part('scale', c, k=.1, disp=('plates', .012, 9)); p.ellipsoid((0, .12, -.12), (.42, .34, .5)); p.capsule((0, .09, .15), (0, .02, .9), .3, .19, fx=1.2); p.ellipsoid((.33, -.06, -.02), (.17, .22, .28), mirror=True)
    p.tube([(.12, .28, .62, .05), (.27, .39, .32, .1), (.45, .42, -.05, .08), (.56, .48, -.3, .02)], mirror=True); p.sphere((.12, .13, .97), .09, mirror=True); p.sphere((.15, .16, 1.07), .045, op='sub', k=.02, mirror=True); p.ellipsoid((.36, .2, .36), (.09, .08, .14), op='sub', k=.03, mirror=True)
    if neck: p.tube([(0, 0, -.35, .4), (0, -.25, -.8, .42), (0, -.75, -1.15, .46)])
    e = o.part('glow', eye); e.ellipsoid((.33, .2, .36), (.06, .062, .11), mirror=True); o.part('void', '#100404').ellipsoid((.39, .2, .38), (.02, .06, .022), mirror=True)
    h = o.part('horn', horn, disp=('rings', .008, 9)); h.tube([(.24, .34, -.15, .14), (.46, .6, -.36, .125), (.62, .92, -.5, .085), (.56, 1.26, -.45, .012)], mirror=True); h.capsule((.42, -.06, -.2), (.8, -.02, -.52), .08, .008, mirror=True); h.capsule((.36, -.24, -.12), (.66, -.36, -.4), .065, .008, mirror=True); [h.cone((0, .44 - .1 * i, .02 + .28 * i), .06, .004, .1, rot=(-30, 0, 0)) for i in range(3)]
    b = o.part('bone', '#fff0d0')
    for x, z, l in ((.33, .3, .1), (.32, .46, .13), (.29, .62, .12), (.23, .8, .24), (.1, .95, .13)): b.capsule((x, -.12, z), (x * .96, -.12 - l, z + .02), .05 if l < .2 else .062, .006, mirror=True)
    o.part('ember', '#ff7a1a', em=1.6).ellipsoid((0, -.12, .1), (.26, .16, .3)); j = child(I, o, (0, -.16, -.05), (jaw, 0, 0)); q = j.part('scale', c, k=.08, disp=('plates', .01, 9)); q.capsule((.29, 0, 0), (.15, -.02, .82), .12, .09, mirror=True); q.ellipsoid((0, -.05, .82), (.19, .11, .16)); q.ellipsoid((0, -.1, .4), (.24, .08, .4))
    j.part('flesh', '#8a1a14').tube([(0, .0, .05, .1), (0, .06, .4, .1), (0, .09, .7, .05)], flat=1.7); w = j.part('bone', '#fff0d0'); [w.capsule((x, .05, z), (x * .96, .05 + l, z + .03), .045, .006, mirror=True) for x, z, l in ((.27, .3, .1), (.24, .48, .12), (.2, .66, .2), (.09, .86, .12))]; k = j.part('horn', horn); [k.cone((0, -.17, z), .05, .004, .09, rot=(155, 0, 0)) for z in (.45, .7)]
    return o, j
def breath(I, x, y, a, spread, L, cols=('#fff2c0', '#ff9a2b', '#d8260a'), amp=1.4, on='front', seed=0, w0=.05):
    """cone of streaming fire from (x,y) toward angle a"""
    t = np.radians(a); px, py = X - x, Y - y; u = px * np.cos(t) + py * np.sin(t); v = -px * np.sin(t) + py * np.cos(t); hw = w0 + np.maximum(u, 0) * np.tan(np.radians(spread)); q = v / hw; n = noise(q * 1.5, np.log(np.maximum(u, .02)) * 1.6, seed + I.seed, 2.2, 4)
    f = np.clip(1.15 - np.abs(q) ** 1.8 + n * 1.1, 0, 1) * ss(0, .1, u) * ss(1.15, .5, u / L + n * .25); k = (f * (1.1 - .45 * np.abs(q)))[..., None]; A, B, D = map(C, cols); I._add(mix(mix(D, B, ss(.1, .5, k)), A, ss(.55, 1., k)) * (k * amp), on)
def batwing(o, sg, size=1., at=(0, 0, 0), skin='#ff5a14', bone='#ffc050', em=.9):
    W = (.34, .62); T = [(1.06, .86), (1.12, .3), (.92, -.2), (.52, -.5)]; R = (.0, .0); pt = lambda q, z=0: (at[0] + sg * q[0] * size, at[1] + q[1] * size, at[2] + z)
    out = [R, (.12, .4), W]; 
    for a, b in zip(T, T[1:] + [(.08, -.3)]): out += [a, ((a[0] + b[0]) / 2 * .84 + W[0] * .16, (a[1] + b[1]) / 2 * .84 + W[1] * .16)]
    o.part('ember', skin, em=em).extrude([pt(q)[:2] for q in out[:-1] + [(.08, -.3)]], .02, at=(0, 0, at[2])); g = o.part('glow', bone); [g.tube([(*pt(W, .03), .04 * size), (*pt(((W[0] + q[0]) / 2 + .05, (W[1] + q[1]) / 2 + .07), .05), .032 * size), (*pt(q, .02), .008)]) for q in T]; g.tube([(*pt(R, .03), .06 * size), (*pt((.14, .42), .05), .055 * size), (*pt(W, .03), .05 * size)]); g.cone(pt((W[0] - .02, W[1] + .1), .03), .04 * size, .004, .1 * size)
@icon('cinderroar', '#ff7a3a', '#3a1c1c', 'smoke')
def f(I):
    I.glow(.35, -.1, .6, '#ff5a1e', 1.2)
    for i, r in enumerate((.42, .66, .92)): I.ring(.18, -.12, r, .035 + .012 * i, '#ff9a4a', 1.5 - .3 * i, 'back', 1, 0, (-58, 50))
    dragon(I, (4, 62, 9), (-.33, .06, 0), .86, 40); breath(I, .16, -.2, -6, 26, .95, amp=.55, seed=3); I.sparks(26, .35, -.1, .15, .75, '#ffb050', .03, streak=1.5)
@icon('emberhide', '#ff8a3a', '#3c1410', 'fire')
def f(I):
    I.flame(0, -1.0, .95, 2.1, seed=5, amp=.95, tongues=5); o = I.obj((-6, 16, 0), (0, -.02, 0), 1.); g = o.part('glow', '#ff5a10'); D = [o.part('scale', c) for c in ('#7a2a1c', '#96361f', '#5e2018')]; Q = np.array([(0, -.33), (.15, -.18), (.2, .04), (.12, .2), (-.12, .2), (-.2, .04), (-.15, -.18)])
    for r, n in enumerate((3, 4, 5, 4, 3, 2, 1)):
        for i in range(n):
            x, y = (i - (n - 1) / 2) * .36, .66 - .225 * r; z = .22 - .32 * x * x - .1 * (y + .1) ** 2; g.extrude(Q * 1.1, .02, at=(x, y - .015, z - .055), rot=(-20, 34 * x, 0), curve=20); D[(r * 2 + i) % 3].extrude(Q * .93, .05, at=(x, y, z), rot=(-20, 34 * x, 0), curve=20, bevel=.4, ridge=.015)
    I.flame(.1, -1.05, .8, .95, seed=9, amp=.4, on='front', tongues=5); I.sparks(20, 0, .2, .5, 1., '#ffc060', .024)
@icon('dragonblood', '#ff8a70', '#5c0814', 'burst')
def f(I):
    I.glow(0, -.1, .8, '#d8142a', 1.0); I.rays(0, -.1, 16, .3, 1.2, '#ff4d4d', .6); o = I.obj((0, 0, 0), (0, -.02, 0), 1.04); o.part('crystal', '#c4061c', em=.2).revolve([(0, .95), (.05, .74), (.18, .47), (.39, .16), (.54, -.18), (.46, -.55), (.24, -.76), (0, -.82)], curve=40)
    e = o.part('glow', '#ffa41c'); e.ellipsoid((0, -.24, .4), (.33, .22, .17)); d = o.part('void', '#1c0204'); d.ellipsoid((0, -.24, .53), (.055, .2, .06)); l = o.part('crystal', '#7a0410', em=.1); l.tube([(-.4, -.2, .36, .03), (-.2, -.03, .52, .06), (0, .02, .57, .07), (.2, -.03, .52, .06), (.4, -.2, .36, .03)]); l.tube([(-.4, -.24, .36, .03), (-.18, -.43, .47, .045), (0, -.47, .5, .05), (.18, -.43, .47, .045), (.4, -.24, .36, .03)])
    for x, y, s in ((-.72, .3, .1), (.74, .12, .13), (-.7, -.5, .07), (.62, .66, .07), (.72, -.62, .06)): I.obj((0, 0, 0), (x, y, .1), s).part('crystal', '#d80a22', em=.3).revolve([(0, 1.5), (.3, .7), (.8, -.1), (.6, -.8), (0, -1.05)], curve=20)
    I.glow(-.24, .12, .09, '#ffffff', 1.0, 'front', .7, 1.5); I.sparks(10, 0, 0, .6, 1., '#ff9a80', .02)
@icon('wyrmfire', '#ffb84a', '#3c0a08', 'fire')
def f(I):
    I.glow(0, .3, .8, '#ff5e1e', 1.0); I.rays(0, .25, 20, .3, 1.4, '#ff8a30', .7); w = I.obj((0, 0, 0), (0, .0, -.35), 1.06); [batwing(w, s, .98, (s * .06, .02, 0)) for s in (-1, 1)]
    breath(I, 0, -.02, -90, 30, 1.6, amp=1.1, on='back', w0=.12, seed=7); dragon(I, (24, 0, 0), (0, .2, .1), .66, 30, '#c03a1c', neck=False); breath(I, 0, -.16, -90, 25, 1.5, amp=1.5, w0=.1, seed=2); I.sparks(24, 0, -.3, .3, 1.1, '#ffd080', .026)

# ================================================================== SYLRI
def shade_arrow(o, L=1.6, w=1.5):
    v = o.part('void', '#0c0620'); v.capsule((0, -L * .5, 0), (0, L * .36, 0), .03 * w, .03 * w); [v.extrude([(.01, -L * .26), (.15 * w, -L * .36), (.16 * w, -L * .54), (.01, -L * .46)], .016, rot=(0, a, 0)) for a in (20, 140, 260)]; o.part('void', '#1a0c3c').extrude([(0, L * .58), (-.15 * w, L * .26), (-.04 * w, L * .32), (.04 * w, L * .32), (.15 * w, L * .26)], .07, bevel=.6, ridge=.014)
@icon('twinshade', '#cbb4ff', '#6b4cc0', 'burst')
def f(I):
    I.bg += C('#8a6fd1') * (.95 * np.exp(-((X + .1) ** 2 + (Y + .1) ** 2) / 1.0))[..., None]; I.bg += C('#e0d0ff') * (.5 * np.exp(-((X + .5) ** 2 + (Y + .5) ** 2) / .25))[..., None]
    for k, (a, r, x, y) in enumerate(((248, .0, .22, -.12), (225, 0, -.02, .02), (202, 0, -.12, .26))):
        d = np.array([np.cos(np.radians(a)), np.sin(np.radians(a))]); n = np.array([-d[1], d[0]]); q = np.array([x, y]); sd = (1 - k) * .1
        for w, c in ((.1, .5), (.05, .55)): paint(I, mask(np.vstack([[q + d * .4 + n * w * .3, q - d * .3 + n * w + n * sd, q - d * 1.4 + n * w * 1.6 + n * sd * 4], [q - d * 1.4 - n * w * 1.6 + n * sd * 4, q - d * .3 - n * w + n * sd, q + d * .4 - n * w * .3]]), 3) * c, '#0a0418')
        shade_arrow(I.obj((0, 40, a - 90), (x, y, .2 + .1 * k), .8)); t = q + d * .74; I.star(*t, .16, '#f0e4ff', 1.0)
    I.sparks(12, -.3, -.3, .3, .8, '#f0e4ff', .02)
@icon('thornsnare', '#9fe8b0', '#3a2c66', 'void')
def f(I):
    I.glow(0, -.1, .7, '#4ad070', .9, 'back', 1.3, .8); I.ring(0, -.16, .56, .05, '#9fffb8', 1.2, 'back', .55); o = I.obj((38, 14, 0), (0, -.16, 0), 1.); v = o.part('wood', '#2f6a3c')
    for j in range(3): v.tube([((.74 + .1 * np.cos(t * 5 + j * 2.1)) * np.sin(t), .1 * np.sin(t * 5 + j * 2.1), (.74 + .1 * np.cos(t * 5 + j * 2.1)) * np.cos(t), .055) for t in np.linspace(0, 2 * np.pi, 41)], n=80)
    g = o.part('steel', '#d8f4e0'); h = o.part('horn', '#7fd092')
    for i in range(12): s, c = SC(30 * i + 8); big = i % 2 == 0; H = .78 if big else .5; (g if big else h).tube([(s * .78, 0, c * .78, .095), (s * .86, H * .45, c * .86, .075), (s * .66, H * .85, c * .66, .04), (s * .36, H * 1.05, c * .36, .004)], n=10)
    for i in range(12): s, c = SC(30 * i + 23); h.capsule((s * .8, .02, c * .8), (s * 1.06, .06, c * 1.06), .05, .004)
    I.glow(0, -.12, .3, '#9fffb8', .6, 'front', 1.3, .7); I.sparks(14, 0, 0, .3, .95, '#b8ffcc', .02)
def hood(o, cloth='#352a5c', trim='#cdd4f4', skin='#c99a78', eye='#d8b8ff', ears=True):
    """hooded ranger with long ears, face in shadow"""
    c = o.part('cloth', cloth, k=.14); c.ellipsoid((0, .1, -.08), (.5, .6, .5)); c.tube([(0, .5, -.05, .26), (0, .74, -.3, .14), (0, .8, -.58, .015)]); c.cone((0, -.82, -.05), .95, .3, .36); c.ellipsoid((0, .0, .46), (.29, .42, .42), op='sub', k=.05); E = []
    for a in np.linspace(0, 360, 25): s, k = SC(a); x, y = .315 * s, .0 + .44 * k; E.append((x, y, -.06 + .5 * np.sqrt(max(0, 1 - (x / .5) ** 2 - ((y - .1) / .62) ** 2)), .032))
    o.part('steel', trim).tube(E, n=48); v = o.part('skin', skin, k=.05); v.ellipsoid((0, -.02, .02), (.29, .4, .27)); v.capsule((0, .02, .3), (0, -.1, .36), .035, .045); o.part('void', '#0c0716').ellipsoid((0, .2, .06), (.32, .24, .29))
    e = o.part('glow', eye); [e.ellipsoid((s * .12, .045, .29), (.075, .03, .04), rot=(0, 0, s * 16)) for s in (-1, 1)]; o.part('flesh', '#7a3a4a').ellipsoid((0, -.23, .235), (.07, .025, .03))
    if ears: o.part('skin', skin).tube([(.38, .0, .18, .1), (.66, .14, .08, .075), (1.0, .4, -.05, .008)], flat=1.5, side=(-.4, 1, 0), mirror=True)
@icon('veilstep', '#b99cff', '#2c1e58', 'night')
def f(I):
    I.glow(-.35, 0, .7, '#7a5ad8', .7); [I.stroke([(-1.1, y), (-.2, y + .02), (.5, y)], .022, '#b99cff', .8, .2, 'back', True, (0, 0)) for y in (.72, .36, -.1, -.5, -.82)]
    ghost(I, hood, (0, 26, 6), (-.62, .0, -.4), .78, '#8a6cff', .55, .06, 1.4); ghost(I, hood, (0, 26, 4), (-.34, .02, -.2), .86, '#c5a8ff', .95, .1, 1.4)
    hood(I.obj((2, 26, 0), (.24, .02, .2), .98)); I.sparks(16, -.4, 0, .2, .8, '#d8c4ff', .02)
def bow(o, limb='#c8d2f6', grip='#5a4a9a', gem='#a98aff', string='#ffffff', pull=.72, arrow=True):
    b = o.part('horn', limb); L = [(-.44, 1.02, 0, .02), (-.3, .98, 0, .04), (-.06, .74, 0, .062), (.13, .42, 0, .07), (.12, .14, 0, .062)]; [b.tube([(x, s * y, z, r) for x, y, z, r in L], flat=1.25, side=(0, 0, 1)) for s in (-1, 1)]; g = o.part('leather', grip); g.capsule((.12, -.16, 0), (.12, .16, 0), .07, .07); t = o.part('gold', '#e0c070'); [t.torus((.12, s * .17, 0), .075, .022) for s in (-1, 1)]
    [t.extrude([(.12, s * .24), (.34, s * .42), (.3, s * .6), (.17, s * .5)], .03, bevel=.5) for s in (-1, 1)]; w = o.part('glow', string); [w.capsule((-.43, s * 1.0, 0), (-pull, 0, 0), .011, .011) for s in (-1, 1)]
@icon('whisperwind', '#eaf0ff', '#46619c', 'smoke')
def f(I):
    I.glow(0, 0, .8, '#a8c0f0', .8); A = (0, 24, 152)
    for k, (r, a0, a1) in enumerate(((.95, 330, 170), (.78, 160, 10), (.6, 300, 180))): I.slash(0, 0, r, a0, a1, .2, '#ffffff', .9, 'back', .75, 28, k)
    def arr(o): P.arrow(o, 1.7, '#e8ecff', '#ffffff', '#b59ce8', True, 1.35)
    d = np.array([np.cos(np.radians(152)), np.sin(np.radians(152))]); n = np.array([-d[1], d[0]])
    for k in (1, -1): ghost(I, arr, (0, 24, 62), (*(d * .1 + n * .3 * k), 0), .74, '#cfdcff', .9, .25, 1.2)
    bow(I.obj(A, (.06, -.02, .1), .92)); arr(I.obj((0, 24, 62), (*(d * .02 + np.array([.06, -.02])), .14), .92)); I.star(*(d * .93), .22, '#ffffff', 1.1); I.sparks(14, 0, 0, .4, .95, '#ffffff', .02)
