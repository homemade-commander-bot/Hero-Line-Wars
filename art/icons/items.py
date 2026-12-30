from kit import icon
import props as P, numpy as np
from kit import X, Y, C, ss, mix
# The Forge (basics -> forged -> masterworks), the War Council and the match icons.
# Tier language: basics = one object, plain 'smoke' ground, no sparks. Forged = same object + its element.
# Masterworks = the forged object grown up: bigger pose, light that leaves the frame.

# ------------------------------------------------------------------ helpers
def sc(a): a = np.radians(a); return np.sin(a), np.cos(a)
def arc(r, a0, a1, n=9, x=0, y=0, z=0, w=.03, sx=1, sy=1):
    """(x,y,z,radius) points on an arc in the picture plane, degrees counter-clockwise from +x"""
    return [(x + np.cos(t) * r * sx, y + np.sin(t) * r * sy, z, w) for t in np.radians(np.linspace(a0, a1, n))]
def moon(I, x, y, r, col='#eaf6ff', amp=1.2, ang=35, bite=.62, on='front', soft=.05):
    """painted crescent, horns pointing along ang"""
    s, c = sc(ang); d = np.hypot(X - x, Y - y); e = np.hypot(X - x - c * r * bite, Y - y - s * r * bite); v = ss(r, r - soft, d) * ss(r * .86 - soft, r * .86, e); getattr(I, on).__iadd__((C(col) * amp * v[..., None]).astype(np.float32))
def disc(I, x, y, r, col, amp=1., on='back', soft=.02, sq=1.):
    v = ss(r + soft, r - soft, np.hypot(X - x, (Y - y) / sq)); getattr(I, on).__iadd__((C(col) * amp * v[..., None]).astype(np.float32))
def shade(I, v, col='#000000'):
    """paint v (0..1) of a flat colour over the background: silhouettes, ground, darkness"""
    I.bg = I.bg * (1 - v[..., None]) + C(col) * v[..., None]; I.back *= (1 - v[..., None])
def poly(pts, soft=.012):
    """soft mask of a polygon in picture space"""
    import cv2; S = X.shape[0]; m = np.zeros((S, S), np.uint8); q = np.array([[(px + 1) / 2 * S, (1 - py) / 2 * S] for px, py in pts]); cv2.fillPoly(m, [np.round(q * 16).astype(np.int32)], 255, cv2.LINE_AA, 4); return cv2.GaussianBlur(m.astype(np.float32) / 255, (0, 0), max(soft * S / 2, .4))

# ------------------------------------------------------------------ props
def feather(p, at, L, ang, w=.13, z=0, lean=0, half=.03):
    """one blade-like plume growing from `at` along ang (degrees from +x)"""
    p.extrude([(0, 0), (w * .75, L * .22), (w, L * .55), (w * .55, L * .85), (-w * .1, L), (-w * .55, L * .7), (-w * .7, L * .3)], half, at=(at[0], at[1], at[2] + z), rot=(0, lean, ang - 90), bevel=.35, ridge=.01, curve=22)
def wing(p, at, n=5, L=(.95, .45), ang=(112, 176), w=.13, dz=.035, lean=0):
    """fan of plumes, longest first"""
    for i in range(n): u = i / max(1, n - 1); feather(p, at, L[0] + (L[1] - L[0]) * u, ang[0] + (ang[1] - ang[0]) * u, w * (1 - .25 * u), i * dz, lean)
def boot(o, body='#8fa4b0', cuff='#5a4030', trim='#d5dde2', sole='#2a1e18', mat='steel', lames=0, strap=True):
    """side view, toe to +x"""
    b = o.part(mat, body, k=.1); b.capsule((-.3, .6, 0), (-.25, -.3, 0), .29, .2, fz=.85); b.ellipsoid((-.24, -.52, 0), (.25, .24, .21)); b.capsule((-.16, -.4, 0), (.42, -.59, 0), .23, .165, fz=1.1); b.tube([(.36, -.6, 0, .165), (.62, -.6, 0, .12), (.84, -.5, 0, .02)]); b.plane((0, -1, 0), (0, -.76, 0), op='clip', k=.02)
    s = o.part('leather', sole); s.tube([(-.42, -.76, 0, .06), (.1, -.77, 0, .06), (.52, -.76, 0, .055), (.72, -.68, 0, .03)], flat=2.7, side=(0, 0, 1)); s.box((-.27, -.86, 0), (.16, .08, .15), rnd=.02)
    c = o.part('leather', cuff); c.revolve([(.24, .42), (.33, .4), (.42, .74), (.38, .8), (.3, .8)], at=(-.3, 0, 0), ez=.85, rnd=.01); o.part('void', '#0c0806').cyl((-.3, .77, 0), .34, .02, ez=.85)
    t = o.part('gold', trim); t.torus((-.3, .41, 0), .315, .035, ez=.86)
    if strap: q = o.part('leather', cuff); q.torus((-.245, -.2, 0), .235, .045, ez=.92, rot=(0, 0, -14)); t.box((-.2, -.21, .23), (.075, .075, .03), rnd=.015)
    if lames:
        g = o.part(mat, trim)
        for i in range(lames): u = i / max(1, lames - 1); x = -.02 + .5 * u; g.torus((x, -.6 + .03 * (1 - u), 0), .285 - .1 * u, .03, ez=.88, rot=(0, 0, 62 + 22 * u))
        g.plane((0, -1, 0), (0, -.76, 0), op='clip')
    return b
def gauntlet(o, plate='#b8862e', under='#3c2820', trim='#e8c878', talon='#c4b592'):
    """back of an armoured, taloned hand, fingers up"""
    g = o.part('leather', under, k=.06); g.box((0, 0, 0), (.27, .24, .1), rnd=.06, taper=(.15, 0)); g.capsule((0, -.15, 0), (0, -.5, 0), .2, .22, fz=.8)
    p = o.part('gold', plate); t = o.part('gold', trim); c = o.part('horn', talon); p.extrude([(-.2, -.24), (-.35, .12), (-.2, .27), (0, .22), (.2, .27), (.35, .12), (.2, -.24)], .1, at=(0, 0, .09), bevel=.35, ridge=.02)
    for x, a, L in ((-.27, 17, .9), (-.095, 5, 1.06), (.09, -5, 1.), (.265, -17, .82)):
        s, k = sc(-a); q = np.array([x, .2, .05]); r = .098
        for i, (l, pz) in enumerate(((.25, .16), (.21, -.12), (.17, -.4))):
            d = np.array([s * np.cos(pz), k * np.cos(pz), np.sin(pz)]) * l * L; e = q + d; p.capsule(tuple(q + d * .12), tuple(e), r, r * .88); t.sphere(tuple(q), r * 1.06); q = e; r *= .9
        c.tube([(*q, r * .95), (*(q + d * .55), r * .7), (*(q + d * 1.15 + [0, 0, .03]), .008)])
    q = np.array([.27, -.1, .06]); d = np.array([.16, .2, .05]); p.capsule(tuple(q), tuple(q + d), .1, .09); t.sphere(tuple(q + d), .1); p.capsule(tuple(q + d), tuple(q + d + [.06, .19, 0]), .088, .078); c.tube([(*(q + d + [.06, .19, 0]), .08), (*(q + d + [.07, .3, 0]), .055), (*(q + d + [.03, .42, .02]), .008)])
    return p
def vial(o, glass='#3a6a80', liquid='#2f98cc', cork='#8a6240', collar='#c4ccd4', level=-.1, em=.35):
    a = o.part('crystal', glass); a.sphere((0, -.28, 0), .57, k=.1); a.capsule((0, .1, 0), (0, .5, 0), .18, .16, k=.1); a.plane((0, -1, 0), (0, level, 0), op='clip')
    b = o.part('crystal', liquid, em=em); b.sphere((0, -.28, 0), .57); b.plane((0, 1, 0), (0, level, 0), op='clip'); g = o.part('steel', collar); g.torus((0, .56, 0), .18, .045); g.torus((0, .27, 0), .185, .03); o.part('wood', cork).cone((0, .7, 0), .13, .17, .13)
def girdle(o, hide='#7c2a28', edge='#4a1a18', metal='#b98a3e', R=.8, H=.25):
    l = o.part('leather', hide); l.revolve([(R - .05, -H), (R + .03, -H), (R + .06, 0), (R + .03, H), (R - .05, H)]); e = o.part('leather', edge); [e.torus((0, s * H, 0), R, .045) for s in (-1, 1)]; t = o.part('gold', metal)
    for a in range(-150, 180, 25):
        if abs(a) > 22: s, k = sc(a); t.sphere((s * (R + .06), 0, k * (R + .06)), .055)
    return t
def cuirass(o, steel='#6e7a90', trim='#a8713a', dark='#1a161c', mat='steel', paul=True, tassets=True, disp=None):
    """a chunky breastplate, front view"""
    c = o.part(mat, steel, k=.12, disp=disp); c.ellipsoid((0, .12, 0), (.6, .54, .36)); c.ellipsoid((0, -.4, 0), (.43, .4, .29)); c.ellipsoid((.25, .16, .2), (.29, .27, .2), mirror=True); c.ellipsoid((0, .8, .12), (.27, .34, .6), op='sub', k=.03); c.sphere((.84, .22, 0), .3, op='sub', k=.03, mirror=True); c.plane((0, -1, 0), (0, -.6, 0), op='clip', k=.02)
    o.part('void', dark).ellipsoid((0, .42, -.02), (.4, .16, .24)); t = o.part('gold', trim); t.tube([(-.36, .62, .12, .035), (-.24, .48, .31, .035), (0, .42, .37, .04), (.24, .48, .31, .035), (.36, .62, .12, .035)]); t.torus((0, -.57, 0), .43, .055, ez=.72)
    if tassets: q = o.part(mat, steel); [q.extrude([(-.2, .16), (.2, .16), (.24, -.12), (0, -.28), (-.24, -.12)], .04, at=(x, -.74, .3 - abs(x) * .32), rot=(-8, x * 70, x * 22), bevel=.3, ridge=.012) for x in (-.4, .4, 0)]
    if paul:
        s = o.part(mat, steel, k=.02, mirror=True, disp=disp); s.ellipsoid((.66, .42, 0), (.34, .3, .36)); s.sphere((.6, .1, 0), .27, op='sub'); s.plane((-.25, -1, 0), (.7, .24, 0), op='clip'); t.tube([(.34, .26, .3, .035), (.64, .24, .37, .04), (.95, .3, .16, .035)], mirror=True)
    return c, t
RUNE = [[(-.1, -.95), (-.1, .95)], [(-.1, .92), (.42, .48), (-.1, .05)], [(-.1, -.42), (-.46, -.8)], [(.2, -.25), (.42, -.5), (.2, -.75)]]
def rune(p, at=(0, 0, 0), s=.5, r=.04, **k):
    """the Focus rune (made up for this game): also marks everything forged from the Focus"""
    for q in RUNE: [p.capsule((at[0] + a[0] * s, at[1] + a[1] * s, at[2]), (at[0] + b[0] * s, at[1] + b[1] * s, at[2]), r, r, **k) for a, b in zip(q[:-1], q[1:])]
def scale(o, col='#1f6238', edge='#0e2416', at=(0, 0, 0), s=1., mat='scale', keel='#5aa85e'):
    """one great wyrm scale: narrow root, blunt keeled tip, growth layers like roof tiles"""
    Q = [(0, .6), (.2, .55), (.42, .22), (.58, -.2), (.5, -.55), (.26, -.8), (0, -.95), (-.26, -.8), (-.5, -.55), (-.58, -.2), (-.42, .22), (-.2, .55)]; c = lambda a, b, t: tuple(a[i] + (b[i] - a[i]) * t for i in range(3)); from sculpt import lin; e, m, k = lin(edge), lin(col), lin(keel); srgb = lambda v: tuple(np.where(np.asarray(v) <= .0031308, np.asarray(v) * 12.92, 1.055 * np.asarray(v) ** (1 / 2.4) - .055))
    for i, f in enumerate((1., .82, .64, .46)): o.part(mat, srgb(c(e, m, min(1, .25 + i * .45)) if i < 3 else c(m, k, .35))).extrude([(x * f * s, (.6 + (y - .6) * f) * s) for x, y in Q], .085 * s, at=(at[0], at[1], at[2] + i * .055 * s), rot=(-3 * i, 0, 0), bevel=.5, ridge=.035 * s, curve=48)
    o.part(mat, keel).tube([(at[0], at[1] + .42 * s, at[2] + .2 * s, .02 * s), (at[0], at[1] + .05 * s, at[2] + .27 * s, .04 * s), (at[0], at[1] - .3 * s, at[2] + .22 * s, .008)])

# ------------------------------------------------------------------ basics
@icon('whetstone', '#c9d4ee', '#465066', 'smoke')
def f(I):
    w = I.obj((26, 30, 50), (.06, -.1, -.5), 1.02); w.part('stone', '#94826a').box((0, 0, 0), (.25, .8, .14), rnd=.05); w.part('stone', '#6e604e').box((0, 0, -.06), (.26, .81, .09), rnd=.05)
    o = I.obj((0, -24, -38), (0, .02, .15), 1.08); P.sword(o, 1.78, .165, '#8e9ab0', '#6e6658', '#5a3a26', None); I.star(.34, .36, .24, '#ffffff', .8)
@icon('ironbark', '#d8b070', '#37402a', 'smoke')
def f(I):
    o = I.obj((-8, 24, 6), (0, -.08, 0), .93); D = lambda r: np.sqrt(4.84 - r * r) - 2.06; w = o.part('wood', '#a87c48'); w.cyl((0, 0, 0), .74, .14, rot=(90, 0, 0)); w.sphere((0, 0, -2.06), 2.2, op='clip', k=.02); g = o.part('wood', '#5c3c1e')
    for r in (.28, .41, .54): g.torus((0, 0, D(r)), r, .02, rot=(90, 0, 0))
    b = o.part('wood', '#46301f', disp=('ridge', .022, 3)); b.torus((0, 0, 0), .78, .125, rot=(90, 0, 0)); q = o.part('iron', '#8b93a2'); q.sphere((0, 0, .08), .2); q.torus((0, 0, .12), .2, .035, rot=(90, 0, 0))
    for a in (45, 135, 225, 315): s, c = sc(a); q.box((s * .75, c * .75, .03), (.1, .17, .14), rot=(0, 0, -a), rnd=.03)
    l = o.part('leaf', '#6fa83c'); l.tube([(.06, .84, .05, .03), (.1, .98, .1, .025)]); feather(l, (.1, .92, .12), .36, 12, .12); feather(l, (.09, .92, .12), .3, 128, .1)
@icon('boots', '#cfe0e8', '#3e4e58', 'smoke')
def f(I):
    b = I.obj((8, 26, 0), (-.24, .14, -.55), .84); boot(b, '#4c5c66', '#3a2a20', '#8a969e'); a = I.obj((8, 26, 3), (.13, .03, .2), .97); boot(a, '#93a8b4', '#6a4832', '#d5dde2'); I.star(.02, -.36, .2, '#ffffff', .7)
@icon('gauntlets', '#ffd27a', '#4a3a1c', 'smoke')
def f(I):
    o = I.obj((-6, -20, -12), (-.02, -.05, 0), .98); gauntlet(o); q = o.part('gold', '#8a5f22'); [feather(q, (x, -.34, .16 - abs(x) * .4), .62 - abs(x) * .3, -90 + x * 110, .15, 0, 0, .05) for x in (-.34, .34, -.17, .17, 0)]; o.part('gold', '#e8c878').torus((0, -.34, 0), .235, .05, ez=.85)
@icon('vial', '#bfe8f6', '#274458', 'smoke')
def f(I):
    I.glow(0, -.25, .7, '#5ab0d8', .45); o = I.obj((10, 0, -9), (0, -.06, 0), 1.06); vial(o); moon(I, -.04, -.34, .27, '#f2fbff', 1.1, 40); I.stroke([(-.42, -.12, .6), (-.5, -.35, 1), (-.4, -.6, .6)], .025, '#dff6ff', .8, .2)
@icon('girdle', '#f0a080', '#3c2622', 'smoke')
def f(I):
    o = I.obj((27, -14, 5), (0, .1, 0), .96); t = girdle(o); q = [(np.cos(a) * .36, np.sin(a) * .36) for a in np.radians(np.arange(22.5, 382, 45))]; t.extrude(q, .09, at=(0, 0, .88), bevel=.6, ridge=.03); t.extrude([(x * .62, y * .62) for x, y in q], .14, at=(0, 0, .88), op='sub'); i = o.part('iron', '#6d6a70'); i.extrude([(x * .66, y * .66) for x, y in q], .07, at=(0, 0, .88), bevel=.5, ridge=.03); t.sphere((0, 0, .95), .09)
    l = o.part('leather', '#7c2a28'); l.tube([(.06, -.25, .88, .05), (.1, -.55, .93, .05), (.06, -.88, .86, .045)], flat=3.2); t.box((.06, -.9, .86), (.17, .06, .06), rnd=.02)
@icon('focus', '#b78cff', '#2f2a44', 'smoke')
def f(I):
    I.glow(0, 0, .6, '#6a3fd0', .4); o = I.obj((4, -22, -7), (0, 0, 0), 1.02); s = o.part('stone', '#565068', disp=('chisel', .02, 3)); s.extrude([(-.36, -.82), (-.5, -.2), (-.44, .42), (-.14, .87), (.2, .82), (.46, .4), (.5, -.25), (.38, -.82)], .17, bevel=.6, ridge=.06); rune(s, (.02, .06, .17), .52, .075, op='sub', k=.02)
    g = o.part('glow', '#8a4cff', em=.4); rune(g, (.02, .06, .13), .52, .045); t = o.part('gold', '#8d6a3a'); t.box((0, -.66, 0), (.47, .07, .21), rnd=.03); [t.sphere((x, -.66, .21), .05) for x in (-.3, 0, .3)]
@icon('longblade', '#dfe6ff', '#33415e', 'smoke')
def f(I):
    o = I.obj((0, -24, 9), (.02, -.05, .1), 1.02); P.sword(o, 1.66, .17, '#a4b2ce', '#8e98ac', '#2a4488', '#4a74d8'); q = o.part('steel', '#a4b2ce'); [q.extrude([(s * .1, -.3), (s * .34, -.1), (s * .1, -.12)], .05, bevel=.5, ridge=.015) for s in (-1, 1)]
    c = o.part('cloth', '#2c4a9a'); c.tube([(.04, -.92, .02, .035), (.2, -.8, .06, .04), (.36, -.86, .03, .04), (.5, -.74, .06, .012)], flat=2.2, side=(.2, 1, 0)); I.star(-.13, .5, .24, '#ffffff', .7)
@icon('tome', '#c0a0ff', '#2a2142', 'smoke')
def f(I):
    o = I.obj((10, -30, -8), (.02, 0, 0), .98); P.book(o, '#4f2f86', '#e0d2b0', '#b98a3e', .56, .76, .17); t = o.part('gold', '#d8ac54')
    for i in range(8): a = i * 45; L = .34 if i % 2 == 0 else .2; t.extrude([(-.055, 0), (0, L), (.055, 0)], .03, at=(.03, 0, .21), rot=(0, 0, a), bevel=.5, ridge=.01)
    o.part('crystal', '#7a4ce0', em=.5).sphere((.03, 0, .22), .1); o.part('cloth', '#a8323c').tube([(.3, -.7, .02, .03), (.32, -.86, .06, .035), (.28, -.98, .06, .02)], flat=2.4)
@icon('plate', '#cfd8e8', '#3a3c4c', 'smoke')
def f(I):
    o = I.obj((6, -18, 0), (0, .06, 0), .98); c, t = cuirass(o); [t.extrude([(0, .16 * k), (.12 * k, 0), (0, -.16 * k), (-.12 * k, 0)], .03, at=(0, .12 - i * .23, .375 - i * .025), rot=(-6 - i * 4, 0, 0), bevel=.5, ridge=.01) for i, k in enumerate((1., .72, .5))]
@icon('charm', '#ffb070', '#23402c', 'smoke')
def f(I):
    I.glow(0, -.25, .6, '#d0641e', .5); o = I.obj((-6, 24, -6), (0, -.12, .1), .98); scale(o); t = o.part('gold', '#b98a3e'); t.torus((0, .72, .06), .1, .035, rot=(90, 0, 0)); t.tube([(-.27, .44, .06, .05), (-.13, .62, .12, .06), (.13, .62, .12, .06), (.27, .44, .06, .05)]); t.ellipsoid((0, .56, .14), (.1, .1, .07))
    l = o.part('leather', '#6a452c'); [l.tube([(0, .78, .04, .04), (s * .34, .95, 0, .04), (s * .95, 1.25, -.1, .04)]) for s in (-1, 1)]; b = o.part('bone', '#d0be98'); [b.sphere((s * .38, .97, 0), .085) for s in (-1, 1)]
# ------------------------------------------------------------------ forged
def sun(o, at=(0, 0, 0), r=.2, n=12, L=(.3, .19), gold='#e8a83a', ember='#ff8a1e', em=1.4):
    """the Fallen Sun: gold rays around an ember, the mark of the Bulwark family"""
    g = o.part('gold', gold); x, y, z = at; g.torus(at, r * 1.12, r * .2, rot=(90, 0, 0))
    for i in range(n): a = 360 / n * i; u, v = sc(a); l = L[i % len(L)]; g.extrude([(-r * .3, 0), (0, l), (r * .3, 0)], .04, at=(x + u * r * 1.25, y + v * r * 1.25, z - .01), rot=(6 * v, -6 * u, -a), bevel=.6, ridge=.012)
    o.part('ember', ember, em=em).sphere((x, y, z - r * .25), r * .95); return g
@icon('aegissun', '#ffd86b', '#7a3410')
def f(I):
    I.glow(0, .1, .8, '#ff8a2b', .7); I.rays(0, .05, 22, .5, 1.4, '#ffc45a', .75); o = I.obj((-4, 24, -5), (0, .04, 0), 1.02); P.shield(o, .66, .86, '#5c3418', '#d8962c', None, 'wood'); w = o.part('wood', '#241208'); [w.tube([(x, .56 - abs(x) * .3, .05, .016), (x, -.66 + abs(x) * .7, .05, .016)]) for x in (-.36, -.12, .12, .36)]
    g = sun(o, (0, .06, .1), .2); [g.box((x, y, .05), (.11, .06, .06), rot=(0, 0, r), rnd=.02) for x, y, r in ((-.6, .3, 90), (.6, .3, 90), (-.42, -.48, -52), (.42, -.48, 52), (0, .66, 0))]; I.glow(.0, .08, .16, '#ffd080', .7, 'front'); I.sparks(8, 0, 0, .55, .95, '#ffc060')
@icon('phoenix', '#ffc060', '#7a1a10', 'fire')
def f(I):
    I.glow(0, .3, .6, '#ff5a1e', .8); I.flame(0, -.35, .85, 1.35, ('#ffc060', '#f0641a', '#a81c08'), .75, seed=1); o = I.obj((6, 0, 0), (0, -.14, .1), .98); g = o.part('gold', '#d8902a', mirror=True); g.tube([(.95, .02, -.4, .045), (.55, -.3, .12, .06), (0, -.62, .32, .08)], flat=1.7, side=(0, 1, 0))
    [feather(g, (x, y, .3 - x * .5), L, a, .13, 0, 0, .05) for L, a, x, y in ((1.05, 58, .14, -.4), (.95, 42, .26, -.36), (.8, 27, .42, -.3), (.6, 13, .56, -.2))]; r = o.part('ember', '#e8501a', em=.7, mirror=True); [feather(r, (x, y, .36 - x * .5), L, a, .055, 0, 0, .05) for L, a, x, y in ((.8, 58, .18, -.33), (.72, 42, .31, -.31), (.58, 27, .48, -.27))]
    b = o.part('gold', '#ffc868', em=.12, k=.03); b.tube([(0, -.42, .4, .16), (.05, -.1, .42, .12), (-.02, .16, .42, .095), (-.03, .3, .44, .135)]); b.tube([(-.08, .33, .46, .1), (-.24, .29, .48, .06), (-.38, .17, .48, .006)]); [feather(b, (.02, .34, .4), L, a, .05, 0, 0, .04) for L, a in ((.42, 100), (.36, 72), (.28, 46))]; o.part('void', '#1a0804').sphere((-.08, .35, .565), .034)
    g.torus((0, -.42, .5), .16, .04, rot=(90, 0, 0)); o.part('crystal', '#ff3a14', em=1.2).ellipsoid((0, -.42, .5), (.14, .14, .1)); I.star(0, -.56, .2, '#fff0c0', 1.); I.sparks(12, 0, .3, .4, .95, '#ffc060')
@icon('skyfire', '#ffa050', '#2b1c80', 'night')
def f(I):
    I.glow(.06, .42, .42, '#ff5e2b', 1.); I.flame(.06, -.05, .66, 1.1, seed=3, amp=1.1); o = I.obj((14, -30, -9), (-.02, -.24, 0), .92); P.book(o, '#5a1a1c', '#e8c890', '#d8963a', .58, .74, .18); g = o.part('gold', '#e0a840'); g.torus((.03, 0, .22), .26, .055, rot=(90, 0, 0)); o.part('crystal', '#ff5a14', em=1.).sphere((.03, 0, .16), .24); [g.sphere((.03 + sc(a)[0] * .27, sc(a)[1] * .27, .26), .06) for a in (0, 90, 180, 270)]
    I.flame(.12, .22, .42, .72, seed=5, amp=.9, on='front'); I.sparks(14, .05, .4, .2, .9, '#ffb060')
@icon('windriders', '#a8fff0', '#0f4650', 'sky')
def f(I):
    [I.stroke([(-1.1, y), (-.4, y - .1), (.3, y + .02), (1.1, y - .12)], .025, '#5fd8c8', .45, .1, 'back', taper=(0, 0)) for y in (.62, .2, -.3)]; o = I.obj((6, 24, -8), (.2, -.03, 0), .92); boot(o, '#5c828c', '#1c4448', '#e0a63c', '#102428', lames=4); w = o.part('feather', '#d4f2ea'); wing(w, (-.36, .02, .24), 5, (1.02, .5), (112, 178), .17, .03); o.part('gold', '#e0a63c').sphere((-.32, .02, .34), .12)
    I.stroke([(-1., -.62, .3), (-.3, -.92, 1), (.5, -.8, 1), (.98, -.45, .2)], .04, '#7df3df', 1.2, .4); I.stroke([(-.95, -.4, .3), (-.5, -.72, 1), (.1, -.74, .3)], .022, '#b8fff4', .9, .3)
def rose(o, at, r, col='#b01824', core='#5a0810'):
    p = o.part('flesh', col); x, y, z = at; p.sphere(at, r * .3)
    for n, d, h, s, off in ((3, .3, .3, .36, 0), (5, .58, .16, .4, 30), (6, .86, 0, .42, 8)):
        for i in range(n): a = 360 / n * i + off; u, v = sc(a); p.ellipsoid((x + u * d * r, y + v * d * r, z + h * r), (r * s, r * .13, r * s * .8), rot=(90 - 90, 0, -a)) if False else p.ellipsoid((x + u * d * r, y + v * d * r, z + h * r), (r * s, r * .14, r * s * .85), rot=(-28, 0, -a))
def thorns(o, y0, y1, turns, r0, r1, w=.035, vine='#3f4c22', thorn='#c8b080', n=11):
    f = lambda t: np.array([np.sin(t * turns * 2 * np.pi) * (r0 + (r1 - r0) * t), y0 + (y1 - y0) * t, np.cos(t * turns * 2 * np.pi) * (r0 + (r1 - r0) * t) * .6]); v = o.part('wood', vine); v.tube([(*f(t), w * (1.15 - .75 * t)) for t in np.linspace(0, 1, int(turns * 8))], n=int(turns * 14)); q = o.part('horn', thorn)
    for t in np.linspace(.04, .96, n): c = f(t); d = c * [1, 0, 1.6]; d = d / np.linalg.norm(d) + [0, .5, 0]; q.tube([(*c, w * .8), (*(c + d * .13 * (1.1 - .5 * t)), .004)])
@icon('bloodthorn', '#ff8a80', '#3e0c14')
def f(I):
    I.rim = C('#ffc0b0') * .5; I.glow(.1, .1, .75, '#a01420', .6); o = I.obj((0, -24, -38), (0, .02, .1), 1.08); P.sword(o, 1.82, .17, '#8c94a4', '#4a4a24', '#2c1a14', None); thorns(o, -.4, .98, 2.2, .27, .14, .045, '#3f6a22', '#d8c890'); rose(o, (0, -.52, .16), .26); I.sparks(6, .1, -.1, .4, .9, '#ff3a48', .035, 1.1, streak=1.1)
MAW_U = [(-.16, .2), (-.36, .5), (-.24, .88), (.08, 1.02), (.34, .93), (.64, .9), (.9, .76), (.98, .56), (.92, .34), (.8, .52), (.5, .47), (.2, .36), (.1, .2)]
MAW_L = [(-.14, .3), (.14, .26), (.46, .2), (.76, .3), (.8, .12), (.6, -.08), (.3, -.16), (0, -.08), (-.14, .06)]
def maw(o, steel='#79808e', trim='#d8902a', horn='#d8c49c', eye='#ffb020', fire='#ff6a1e', wrap='#7c2a28', em=1.4, L=1., up=6, low=-12, hot=None):
    """a cleaver whose blade is a dragon's jaws, biting toward +x; up/low = how far each jaw is open (degrees)"""
    o.part('wood', '#35201a').capsule((0, -L, 0), (0, .3, 0), .07, .08); o.part('leather', wrap).capsule((0, -L * .88, 0), (0, -.3, 0), .09, .09, disp=('rings', .012, 9)); t = o.part('gold', trim); t.sphere((0, -L, 0), .12); t.cyl((0, -.2, 0), .12, .05)
    def J(a): c, s_ = np.cos(np.radians(a)), np.sin(np.radians(a)); return lambda x, y: (x * c - (y - .3) * s_, .3 + x * s_ + (y - .3) * c)
    u, l = J(up), J(low); b = o.part('steel', steel); b.extrude([u(*q) for q in MAW_U], .15, bevel=.5, ridge=.015); b.extrude([l(*q) for q in MAW_L], .13, bevel=.5, ridge=.015); T = lambda f, p, P_: p.tube([(*f(x, y), z, r) for x, y, z, r in P_]); q = o.part('horn', horn)
    T(u, t, [(-.2, .32, .13, .035), (.02, .62, .16, .035), (.34, .66, .15, .03), (.72, .7, .1, .02)]); T(l, t, [(-.08, .16, .12, .03), (.3, .06, .12, .03), (.62, .1, .08, .015)])
    [T(u, q, [(x, y, 0, .06), (x + .02, y - h, 0, .004)]) for x, y, h in ((.32, .43, .16), (.47, .48, .19), (.62, .52, .2), (.77, .52, .18))]; [T(l, q, [(x, y, 0, .055), (x + .02, y + h, 0, .004)]) for x, y, h in ((.26, .2, .13), (.4, .17, .17), (.55, .2, .17), (.7, .24, .17))]
    [T(u, q, [(-.08, .84, z, .11), (-.36, .96, z * 1.6, .085), (-.6, 1.12, z * 1.7, .05), (-.72, 1.34, z * 1.4, .006)]) for z in (-.09, .09)]
    e = o.part('glow', eye); [e.ellipsoid((*u(.24, .77), z), (.095, .055, .04), rot=(0, 0, 14 + up)) for z in (-.13, .13)]; o.part('ember', fire, em=em).ellipsoid((.2, .3, 0), (.24, .13, .07))
    if hot: g = o.part('glow', hot, em=.2); T(u, g, [(.98, .56, 0, .03), (.93, .34, 0, .02)]); T(u, g, [(.64, .9, 0, .03), (.9, .76, 0, .035), (.98, .56, 0, .03)]); T(l, g, [(.76, .3, 0, .02), (.8, .12, 0, .035), (.6, -.08, 0, .035), (.3, -.16, 0, .02)])
    return b
@icon('dragonmaw', '#ffa050', '#4e1812', 'smoke')
def f(I):
    I.glow(.35, .05, .7, '#c83a18', .8); I.rays(.3, .1, 14, .2, 1.3, '#ff8a3a', .35); o = I.obj((4, -18, -24), (-.27, -.18, 0), .93); maw(o); I.glow(.24, .02, .18, '#ff7a1e', .6, 'front'); I.stroke([(.36, -.04, .4), (.66, -.22, 1), (.98, -.62, .2)], .05, '#ff7a1e', .9, .4); I.sparks(12, .6, -.3, .1, .6, '#ffb060')
def zpage(x): return np.interp(x, [0, .1, .28, .5, .72, .8], [-.02, .11, .17, .13, .05, 0])
def openbook(o, cover='#3a2060', page='#dccfae', trim='#c9973a', H=.56, W=.8, lines=None, em=.2, r=.014, n=6):
    """open book lying in the picture plane, pages toward the viewer"""
    p = o.part('leather', page, mirror=True); p.extrude([(x, zpage(x)) for x in (0, .05, .1, .19, .28, .4, .5, .62, .72, W - .02)] + [(W - .02, -.06), (0, -.1)], H, rot=(90, 0, 0)); c = o.part('leather', cover, mirror=True); c.extrude([(0, -.1), (W + .06, -.05), (W + .06, -.11), (0, -.18)], H + .06, rot=(90, 0, 0)); c.cyl((0, 0, -.13), .08, H + .06)
    t = o.part('gold', trim, mirror=True); [t.box((W + .01, s * (H + .01), -.06), (.09, .09, .055), rnd=.015) for s in (-1, 1)]
    if lines: g = o.part('glow', lines, em=em, mirror=True); [g.tube([(x, y, zpage(x) + .004, r) for x in (.15, .28, .42, .56, .56 + .1 * (i % 2))]) for i, y in enumerate(np.linspace(H * .7, -H * .7, n))]
    return c
@icon('folio', '#d0b8ff', '#2c1a68', 'void')
def f(I):
    I.glow(0, .3, .6, '#7a4cf0', .8); o = I.obj((-42, 16, -3), (0, -.4, 0), .94); openbook(o, '#40207c', '#b4a4cc', '#d8a03c', lines='#5a1ce0'); r = I.obj((0, -16, 0), (.03, .42, .3), 1.); rune(r.part('glow', '#a878ff', em=.4), (0, 0, 0), .42, .055); I.ring(.03, .4, .52, .02, '#c5a8ff', .9, 'back')
    [I.stroke([(s * 1.05, .75, .3), (s * .72, .35, .8), (s * .75, -.02, 1), (s * .35, -.2, .5)], .035, '#9ab8ff', 1., .5, taper=(0, .3)) for s in (-1, 1)]; I.glow(0, -.3, .2, '#d8c5ff', .5, 'front', 1.8, .7); I.sparks(8, 0, .1, .3, .9, '#d8c5ff')
def ice(p, *spikes):
    """crystal spikes: (x, y, z, angle from +x, length, radius)"""
    for x, y, z, a, L, r in spikes: c, s = np.cos(np.radians(a)), np.sin(np.radians(a)); p.tube([(x, y, z, r), (x + c * L * .55, y + s * L * .55, z + .02, r * .72), (x + c * L, y + s * L, z + .03, .004)], n=2)
@icon('wyrmguard', '#b4ecff', '#1d4c48')
def f(I):
    I.glow(0, .05, .8, '#3aa0c0', .6); I.rays(0, 0, 12, .3, 1.3, '#9fdcff', .3); o = I.obj((6, -18, 0), (0, -.02, 0), .94); c, t = cuirass(o, '#2a6248', '#aebfcc', mat='scale', disp=('plates', .035, 6)); scale(o, '#3f9a68', '#16301f', (0, .06, .36), .4); q = o.part('crystal', '#8fd4f4', em=.3)
    ice(q, *[(s * x, y, .05, 90 - s * (90 - a), L, r) for s in (-1, 1) for x, y, a, L, r in ((.5, .6, 82, .42, .085), (.7, .62, 62, .46, .1), (.9, .5, 34, .36, .08))], *[(s * x, .26, .33 - (x - .5) * .4, -90, L, .05) for s in (-1, 1) for x, L in ((.48, .3), (.66, .42), (.84, .26))], *[(x, -.55, .33, -90, L, .045) for x, L in ((-.28, .3), (-.1, .42), (.1, .28), (.28, .4))])
    I.star(-.62, .72, .22, '#ffffff', 1.); I.star(.5, -.2, .16, '#dff6ff', .8); I.sparks(12, 0, 0, .5, .98, '#cfefff', .02, 1., streak=1)

# ------------------------------------------------------------------ masterworks
def fangs(o, k=1., col='#e3b341', y=-.42):
    """Stormfang's guard: talons curling up along the blade"""
    g = o.part('gold', col, mirror=True); g.tube([(.1, y, .03, .07 * k), (.34 * k, y + .2 * k, .04, .075 * k), (.38 * k, y + .55 * k, .03, .05 * k), (.26 * k, y + .85 * k, .02, .006)]); g.tube([(.12, y - .04, .03, .06 * k), (.42 * k, y - .02, .03, .06 * k), (.62 * k, y + .2 * k, .02, .035 * k), (.64 * k, y + .42 * k, .02, .006)]); return g
@icon('tempestfury', '#a8dcff', '#14307a', 'storm')
def f(I):
    I.swirl(.08, .08, 1.35, 3, 1.4, '#3a7ae8', .55); I.glow(.12, .12, .7, '#4aa0ff', .8)
    for i, (x, y) in enumerate(((-.84, .74), (-.88, -.12), (.2, -.88), (.9, -.4), (.02, .92))): I.bolt(.05, .05, x, y, .03, '#ffe08a', 1.3, .13, 2, 'back', i); I.star(x, y, .24, '#fff0b8', 1.2, 'back')
    o = I.obj((0, -22, -38), (.0, .0, .1), 1.02); P.sword(o, 2.12, .25, '#7fb0f0', '#e3b341', '#1a2a4a', '#ffe08a', fuller=False); fangs(o, 1.15, y=-.56); z = o.part('glow', '#ffe9a0', em=.2); z.tube([(-.04, -.46, .08, .035), (.07, -.14, .08, .04), (-.07, -.02, .08, .04), (.07, .34, .08, .038), (-.05, .44, .08, .032), (.04, .8, .07, .026), (0, 1.12, .05, .01)], n=6)
    I.bolt(-.55, -.3, .92, .62, .022, '#dff2ff', 1.4, .12, 3, seed=9); I.star(.72, .84, .5, '#ffffff', 1.4); I.sparks(14, .1, .1, .4, 1., '#cfe8ff')
@icon('skysplitter', '#d4bcff', '#2c1c86', 'storm')
def f(I):
    I.glow(0, .1, .42, '#9d7cff', 1.1, sx=.62, sy=3); [I.bolt(x, 1.08, 0, -.7, w, c, a, .12, b, 'back', i) for i, (x, w, c, a, b) in enumerate(((-.75, .03, '#7db8ff', 1.4, 3), (.72, .03, '#7db8ff', 1.4, 3), (.1, .06, '#d8c5ff', 1.7, 4)))]
    I.ring(0, -.74, .86, .04, '#c5a8ff', 1.5, 'back', .28); I.ring(0, -.74, .56, .03, '#8fc4ff', 1.4, 'back', .28); I.glow(0, -.74, .3, '#e8dcff', 1.5, 'back', 2.2, .6); o = I.obj((0, 22, 180), (0, .22, .2), .94); P.sword(o, 1.66, .21, '#a99be8', '#e3b341', '#3a2470', None, fuller=False); fangs(o, .95, y=-.42); t = o.part('gold', '#f0c45a')
    for i in range(8): L = (.27, .16)[i % 2]; t.extrude([(-.05, 0), (0, L), (.05, 0)], .03, at=(0, -.47, .12), rot=(0, 0, i * 45), bevel=.5, ridge=.01)
    o.part('crystal', '#8a4cff', em=1.2).sphere((0, -.47, .13), .1); rune(o.part('glow', '#7a4cff', em=.2), (.0, .16, .055), -.34, .026); I.star(0, -.78, .55, '#ffffff', 1.5); I.sparks(16, 0, -.7, .15, .8, '#d8c5ff')
@icon('crimsonreaver', '#ff6a70', '#2c060c', 'smoke')
def f(I):
    I.rim = C('#ff5a60') * .6; disc(I, .22, .2, .62, '#7a0a16', .8, soft=.03); I.glow(.22, .2, .75, '#c8142a', .6); I.slash(.0, -.02, .97, 205, 395, .3, '#ff2436', 1.3, 'back'); o = I.obj((0, -18, -36), (-.04, -.06, .1), .98)
    B = [(-.12, -.4), (-.17, .05), (-.17, .5), (-.08, .9), (.2, 1.32), (.33, .98), (.38, .6), (.35, .22), (.24, -.12), (.12, -.4)]; o.part('steel', '#4a4252').extrude(B, .08, bevel=.4, ridge=.015, curve=48); e = o.part('crystal', '#f01a30', em=.9); e.extrude([(.2, 1.38), (.4, .98), (.45, .6), (.42, .2), (.28, -.16), (.2, -.12), (.26, .24), (.27, .6), (.24, .94)], .05, bevel=.6, ridge=.015, curve=44)
    b = o.part('bone', '#d2c0a0')
    for i, t in enumerate(np.linspace(0, 1, 8)): x = -.15 - .06 * np.sin(t * 2.6) + .24 * t ** 3; y = -.28 + 1.3 * t; r = .095 - .035 * t; b.ellipsoid((x, y, 0), (r, r * .72, r * 1.3)); b.tube([(x - .03, y, 0, r * .6), (x - .16 + .03 * t, y + .09, 0, r * .36), (x - .24 + .06 * t, y + .2, 0, .004)])
    o.part('leather', '#2c1014').capsule((0, -.5, 0), (0, -.98, 0), .06, .065, disp=('rings', .009, 13)); b.sphere((0, -1.04, 0), .1); [b.tube([(0, -.46, 0, .08), (s_ * .24, -.46, .02, .06), (s_ * .42, -.32, .02, .035), (s_ * .5, -.12, .02, .004)]) for s_ in (-1, 1)]; rose(o, (.02, -.45, .12), .25, '#c0141f'); I.sparks(12, .3, -.1, .3, .8, '#ff4a58', .03, 1.2, streak=1.2); I.star(.72, .78, .28, '#ffd8d8', 1.1)
@icon('sanguine', '#ff8a80', '#3a0a12')
def f(I):
    I.rim = C('#ffb070') * .6; I.glow(0, 0, .9, '#d01a28', .7); I.ring(0, 0, .93, .05, '#ff4a50', 1.2); I.ring(0, 0, .82, .02, '#ff9a80', .7); o = I.obj((-2, 20, -4), (0, .03, 0), .92); P.shield(o, .66, .88, '#2a080e', '#d8a03c', None, 'crystal'); H = [(-.6, .1), (-.4, .17), (-.2, .1), (0, .03), (.2, .1), (.4, .18), (.6, .1), (.56, -.1), (.35, -.52), (0, -.8), (-.35, -.52), (-.56, -.1)]
    b = o.part('crystal', '#e0101e', em=.75); b.extrude([(x * .94, y) for x, y in H], .1, bevel=.45, ridge=.04, curve=60); g = o.part('gold', '#d8a03c'); q = [(np.cos(a) * .27, np.sin(a) * .27) for a in np.radians(np.arange(22.5, 382, 45))]; g.extrude(q, .1, at=(0, .06, .1), bevel=.6, ridge=.03); r = o.part('crystal', '#ff2a34', em=1.); r.sphere((0, .02, .19), .11); r.cone((0, .13, .19), .085, .006, .09)
    h = o.part('horn', '#c8b080')
    for x, y, a in ((-.68, .36, 160), (-.68, 0, 185), (-.52, -.42, 215), (-.22, -.76, 240), (.68, .36, 20), (.68, 0, -5), (.52, -.42, -35), (.22, -.76, -60), (-.36, .74, 112), (.36, .74, 68)): c, z = np.cos(np.radians(a)), np.sin(np.radians(a)); h.tube([(x, y, 0, .06), (x + c * .12, y + z * .12, .01, .04), (x + c * .25, y + z * .25 + .05, .02, .004)])
    I.stroke([(-.5, .13), (-.3, .17), (-.1, .08), (.12, .06), (.34, .16), (.52, .1)], .02, '#ffb0a0', .9, .4); I.stroke([(-.42, .5, .3), (-.46, .2, 1), (-.38, -.2, .3)], .03, '#ffd0c8', .5, .2); I.sparks(10, 0, .1, .5, .95, '#ff5a60', .03, 1.2, streak=1.1)
def world(o, at, r, crust='#4a3830', lava='#ff6a1a', em=1.4, plates=2.6, d=.13):
    """a small burning world: crust plates over molten rock"""
    o.part('ember', lava, em=em).sphere(at, r * .955); o.part('stone', crust, disp=('plates', r * d, plates / r)).sphere(at, r)
@icon('worldcleaver', '#ffb060', '#4a160c', 'fire')
def f(I):
    I.glow(.34, -.02, .7, '#ff5a1a', 1.1); I.rays(.34, -.04, 18, .3, 1.5, '#ffb050', .8); o = I.obj((4, -14, -16), (-.3, -.1, 0), 1.04); maw(o, '#565a68', '#e09a30', '#c8b088', '#ffd040', '#ff7a1e', '#4a1a1c', 1.8, 1.05, 24, -26, '#ff9a30'); q = o.part('horn', '#c8b088'); [q.tube([(.02, .98, z, .08), (-.2, 1.2, z * 1.6, .06), (-.26, 1.46, z * 1.5, .006)]) for z in (-.08, .08)]
    w = I.obj((0, 0, 0), (.44, -.02, .12), .34); world(w, (0, 0, 0), 1.); [I.stroke([(.44 + a * .3, -.3), (.44 + a * .62, -.62 + b), (.44 + a * .9, -1.02)], .035, '#ff9a30', 1.1, .6, 'back', False) for a, b in ((-1, .06), (-.3, 0), (.4, .05), (.95, -.03))]; I.glow(.44, -.02, .2, '#ff8a2a', .5, 'front'); I.sparks(18, .44, 0, .35, 1., '#ffc060')
def tower(o, steel='#7886a8', trim='#d8a03c', w=.58, brick='#39415c'):
    """tower shield cut like a castle wall"""
    Q = [(-w, .84), (-w * .56, .84), (-w * .56, .66), (-w * .24, .66), (-w * .24, .84), (w * .24, .84), (w * .24, .66), (w * .56, .66), (w * .56, .84), (w, .84), (w * .95, -.5), (0, -.95), (-w * .95, -.5)]; o.part('gold', trim).extrude(Q, .1); p = o.part('steel', steel); p.extrude([(x * .87, (y + .04) * .92 - .03) for x, y in Q], .16, bevel=.7, ridge=.06); b = o.part('steel', brick)
    for i, y in enumerate((.42, .16, -.1, -.36)): b.box((0, y, .15), (w * .84, .014, .02)); [b.box((x * w, y + .13, .15), (.014, .12, .02)) for x in ((-.55, 0, .55) if i % 2 else (-.28, .28))]
    return p
@icon('bastiondusk', '#fff0b8', '#34386e')
def f(I):
    I.glow(0, .1, .75, '#ffd890', 1.); I.rays(0, .08, 26, .5, 1.5, '#fff0c0', .9); I.ring(0, .02, .92, .05, '#fff3c4', 1.3); I.ring(0, .02, .78, .02, '#ffc860', .8)
    for s_ in (-1, 1): b = I.obj((0, s_ * 26, s_ * -13), (s_ * .46, -.08, -.5), .8); tower(b, '#454f74', '#8a6a34', brick='#252b44')
    o = I.obj((-3, 14, 0), (0, .0, .1), .98); tower(o); sun(o, (0, .06, .17), .17, 12, (.27, .17), '#f0b84a', '#ffd890', 2.); I.glow(0, .06, .2, '#fff0c8', 1., 'front'); I.star(0, .07, .5, '#fff3d0', .9); I.sparks(14, 0, 0, .7, 1.05, '#ffe9b0')
HEART = [(0, .34), (.2, .62), (.46, .7), (.72, .54), (.8, .22), (.66, -.14), (.36, -.5), (0, -.84), (-.36, -.5), (-.66, -.14), (-.8, .22), (-.72, .54), (-.46, .7), (-.2, .62)]
def heart(p, s=1., at=(0, 0, 0), half=.3, bevel=.75, curve=0, **k): return p.extrude([(x * s, y * s) for x, y in HEART], half * s, at=at, bevel=bevel, ridge=.03, curve=curve, **k)
@icon('heartwinter', '#c8f2ff', '#123a74', 'night')
def f(I):
    I.glow(0, .05, .75, '#4ab4f0', 1.); I.ring(0, .02, .9, .035, '#a8e4ff', 1.2); b = I.obj((0, 0, 0), (0, .02, -.5), 1.05); q = b.part('crystal', '#8fd0f8', em=.3); ice(q, *[(np.cos(np.radians(a)) * .3, np.sin(np.radians(a)) * .3, 0, a, .72 if i % 2 == 0 else .5, .13 if i % 2 == 0 else .1) for i, a in enumerate(range(0, 360, 30))])
    o = I.obj((4, 16, -5), (0, -.02, .2), .82); heart(o.part('crystal', '#2f8fe0', em=.5), 1., half=.36); w = o.part('glow', '#dff6ff'); w.tube([(.08, .3, .37, .02), (-.08, .12, .38, .026), (.1, -.04, .38, .026), (-.04, -.24, .34, .02), (.04, -.44, .26, .008)], n=4); w.tube([(.1, -.04, .38, .02), (.3, .08, .33, .016), (.4, .28, .3, .006)], n=4); w.tube([(-.08, .12, .38, .02), (-.3, .1, .33, .014), (-.44, -.06, .24, .005)], n=4)
    for s_ in (-1, 1): [scale(o, '#2f7a5c', '#0e2a22', (s_ * x, y, .16 + .05 * i), .36, keel='#7cc4a4') for i, (x, y) in enumerate(((.66, -.3), (.42, -.58)))]
    scale(o, '#2f7a5c', '#0e2a22', (0, -.78, .28), .38, keel='#7cc4a4'); I.star(-.34, .42, .4, '#ffffff', 1.3); I.sparks(16, 0, 0, .55, 1., '#dff6ff', .02, 1.2, streak=1)
@icon('phoenixascendant', '#ffdc7a', '#7a1408', 'fire')
def f(I):
    I.glow(0, .12, .65, '#ff6a1e', 1.); I.rays(0, .1, 24, .4, 1.5, '#ffc860', .8); I.ring(0, .1, .84, .035, '#ffb347', 1.1); o = I.obj((4, 0, 0), (0, .0, .1), 1.0); W = ((1.02, 74), (1.04, 60), (1.0, 46), (.93, 32), (.84, 18), (.72, 4), (.58, -12)); g = o.part('gold', '#ffb63e', em=.15, mirror=True); r = o.part('ember', '#f0501a', em=.9, mirror=True)
    for i, (L, a) in enumerate(W): c, z = np.cos(np.radians(a)), np.sin(np.radians(a)); feather(r, (.1 + .1 * c, .02 + .1 * z, -.02 + i * .02), L, a, .15, 0, 0, .04); feather(g, (.1, .0, .06 + i * .02), L * .62, a - 2, .12, 0, 0, .05)
    t = o.part('ember', '#f0501a', em=.9); [feather(t, (0, -.28, 0), L, a, .1, .02 * i, 0, .04) for i, (L, a) in enumerate(((.62, -90), (.56, -108), (.56, -72), (.44, -128), (.44, -52)))]; b = o.part('gold', '#ffcc66', em=.25, k=.05); b.ellipsoid((0, -.12, .1), (.17, .28, .16)); b.tube([(0, .02, .14, .13), (.05, .24, .18, .09), (0, .42, .2, .08), (-.02, .5, .2, .105)]); b.tube([(-.07, .51, .22, .075), (-.19, .48, .24, .045), (-.3, .38, .24, .005)]); [feather(b, (.02, .54, .16), L, a, .045, 0, 0, .035) for L, a in ((.38, 104), (.34, 78), (.28, 52))]
    o.part('void', '#1a0804').sphere((-.07, .53, .3), .026); o.part('crystal', '#ff2a10', em=1.4).ellipsoid((0, -.1, .25), (.09, .12, .05)); I.flame(0, -1.05, .8, .7, seed=6, amp=.9, on='front'); I.sparks(20, 0, .1, .4, 1.1, '#ffd070'); I.star(0, -.1, .22, '#fff0d0', .8)

# ---- the shelf of tomes: one book, three beasts
def _tome(I, cover, dark, mark, glow):
    b = I.obj(rot=(-14, 26, -9)); c = b.part('leather', cover); c.box((0, 0, -.13), (.60, .76, .055), rnd=.05); c.box((0, 0, .13), (.60, .76, .055), rnd=.05); c.capsule((-.60, -.72, 0), (-.60, .72, 0), .19)
    p = b.part('bone', '#e6d3a4'); p.box((.02, 0, 0), (.55, .70, .085), rnd=.02)
    g = b.part('gold', '#d9a548'); [g.box((x, y, .165), (.12, .12, .028), rnd=.02, rot=(0, 0, 45)) for x in (-.36, .56) for y in (-.70, .70)]; [g.torus((-.60, y, 0), .20, .030) for y in (-.45, 0, .45)]; g.torus((.10, .02, .175), .40, .032, rot=(90, 0, 0)); g.box((.62, 0, 0), (.035, .16, .20), rnd=.02)
    m = b.part('glow', mark, em=2.4); return b, m
@icon('tomestr', '#ffb27a', '#3a130e', 'smoke')
def tomestr(I):                                          # a bear's paw
    I.glow(0, .05, 1.0, '#ff6a2a', .6); b, m = _tome(I, '#8e2a1c', '#3a100c', '#ffb14a', 1); m.ellipsoid((.10, -.10, .185), (.16, .13, .035)); [m.ellipsoid((x, y, .185), (.058, .078, .032)) for x, y in ((-.10, .08), (.03, .17), (.17, .17), (.30, .08))]; [m.capsule((x, y, .185), (x * 1.18 - .02, y + .12, .185), .028, .006) for x, y in ((-.12, .15), (.02, .25), (.18, .25), (.32, .15))]
@icon('tomeagi', '#a8f0a0', '#0e2c1c', 'smoke')
def tomeagi(I):                                          # a falcon in a dive
    I.glow(0, .05, 1.0, '#39d07a', .5); b, m = _tome(I, '#1f6a3c', '#0c2a18', '#9dffb0', 1); m.capsule((.10, -.12, .185), (.10, .08, .185), .040, .058); m.sphere((.10, .17, .185), .048)
    for g in (1, -1):
        for x0, y0, x1, y1, x2, y2, r in ((.02, .07, .17, .19, .36, .30, .050), (.10, .09, .23, .12, .36, .13, .036), (.07, .04, .19, .03, .29, -.02, .034), (.04, -.01, .12, -.05, .19, -.13, .032)): m.tube([(.10 + g * x0, y0, .185, r), (.10 + g * x1, y1, .185, r), (.10 + g * x2, y2, .185, .008)], n=8)
        m.capsule((.10 + g * .01, -.13, .185), (.10 + g * .08, -.30, .185), .030, .008)
@icon('tomeint', '#a9c4ff', '#101a44', 'smoke')
def tomeint(I):                                          # an owl's eyes
    I.glow(0, .05, 1.0, '#4a7bff', .6); b, m = _tome(I, '#27388e', '#0e1640', '#a9d0ff', 1); [m.torus((.10 + g * .135, .06, .185), .095, .030, rot=(90, 0, 0)) for g in (1, -1)]; [m.sphere((.10 + g * .135, .06, .185), .042) for g in (1, -1)]; [m.capsule((.10, -.02, .185), (.10 + g * .30, .28, .185), .024, .010) for g in (1, -1)]; m.capsule((.10, -.03, .185), (.10, -.15, .185), .045, .008)
@icon('tomes', '#ffe0a0', '#2a1c12', 'smoke')
def tomes(I):                                            # a stack that never ends
    I.glow(0, .1, 1.05, '#ffcf6a', .6)
    for i, (y, a, c) in enumerate(((-.62, 12, '#27388e'), (-.20, -9, '#1f6a3c'), (.22, 14, '#8e2a1c'))):
        b = I.obj(rot=(20, a, 0), at=(0, y, 0)); p = b.part('leather', c); p.box((0, .165, 0), (.72, .035, .46), rnd=.03); p.box((0, -.165, 0), (.72, .035, .46), rnd=.03); p.capsule((-.72, 0, -.44), (-.72, 0, .44), .195); q = b.part('bone', '#e6d3a4'); q.box((.02, 0, 0), (.67, .14, .42), rnd=.02); g = b.part('gold', '#d9a548'); [g.box((x, 0, .47), (.05, .20, .03), rnd=.015) for x in (-.30, .30)]
    [I.star(x, y, .2, '#ffe9a8', .8) for x, y in ((-.55, .72), (.62, .66), (.1, .86))]
