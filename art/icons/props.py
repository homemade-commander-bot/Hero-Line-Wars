"""Reusable sculptures for icons. Every prop is built upright around the origin in an Obj (pose it with rot/at/scale) and takes colours, so two icons never look the same."""
import numpy as np
def sword(o, L=1.5, w=.13, blade='#b8c4d8', guard='#c9973a', grip='#4a2a20', gem='#ff5533', fuller=True, curve=0, mat='steel'):
    y0, y1 = -L * .28, L * .62; p = o.part(mat, blade)
    p.extrude([(-w, y0), (-w * .92, y1 * .55), (-w * .62 + curve * .4, y1 * .84), (curve, y1), (w * .62 + curve * .4, y1 * .84), (w * .92, y1 * .55), (w, y0)], .05, bevel=.5, ridge=.012)
    if fuller: p.box((0, y0 + (y1 - y0) * .4, .052), (w * .16, (y1 - y0) * .34, .02), op='sub', k=.01); p.box((0, y0 + (y1 - y0) * .4, -.052), (w * .16, (y1 - y0) * .34, .02), op='sub', k=.01)
    g = o.part('gold', guard); g.tube([(-w * 2.5, y0 + .07, 0, .035), (-w * 1.4, y0 - .01, 0, .05), (0, y0 - .03, 0, .06), (w * 1.4, y0 - .01, 0, .05), (w * 2.5, y0 + .07, 0, .035)]); g.sphere((-w * 2.6, y0 + .08, 0), .055); g.sphere((w * 2.6, y0 + .08, 0), .055)
    g.sphere((0, y0 - L * .29, 0), .085); h = o.part('leather', grip); h.capsule((0, y0 - .05, 0), (0, y0 - L * .25, 0), .045, .042, disp=('rings', .008, 14))
    if gem: o.part('crystal', gem, em=.8).ellipsoid((0, y0 - .03, .055), (.045, .06, .04))
def axe(o, L=1.5, blade='#a8b0c0', edge='#dfe6f2', wood='#5a3620', trim='#c9973a', double=False, size=1.):
    p = o.part('wood', wood); p.capsule((0, -L * .55, 0), (0, L * .47, 0), .045, .05); t = o.part('gold', trim); t.cyl((0, -L * .55, 0), .065, .05); t.cyl((0, L * .32, 0), .075, .1); t.cone((0, L * .52, 0), .06, .01, .09)
    s = size
    for sg in ((1, -1) if double else (1,)):
        q = o.part('steel', blade); q.extrude([(sg * .03, L * .32 + .1 * s), (sg * .28 * s, L * .32 + .16 * s), (sg * .5 * s, L * .32 + .4 * s), (sg * .62 * s, L * .32 + .12 * s), (sg * .62 * s, L * .32 - .16 * s), (sg * .46 * s, L * .32 - .44 * s), (sg * .28 * s, L * .32 - .14 * s), (sg * .03, L * .32 - .1 * s)], .06, bevel=.42, ridge=.014, curve=40)
    if not double: q = o.part('steel', blade); q.cone((-.13, L * .32, 0), .06, .005, .1, rot=(0, 0, 90))
def hammer(o, L=1.5, head='#8a93a6', trim='#d8a640', wood='#4a2d1c', rune=None, size=1.):
    p = o.part('wood', wood); p.capsule((0, -L * .55, 0), (0, L * .3, 0), .048, .052); s = size; q = o.part('steel', head); y = L * .34
    q.box((0, y, 0), (.36 * s, .2 * s, .2 * s), rnd=.045); q.box((-.36 * s, y, 0), (.07 * s, .235 * s, .235 * s), rnd=.03); q.box((.36 * s, y, 0), (.07 * s, .235 * s, .235 * s), rnd=.03)
    t = o.part('gold', trim); t.box((0, y, 0), (.09 * s, .215 * s, .215 * s), rnd=.02); t.cyl((0, -L * .55, 0), .07, .05); t.cyl((0, y - .27 * s, 0), .075, .04)
    if rune: g = o.part('glow', rune); [g.box((sx * .22 * s, y + dy, .2 * s), (.012, .06, .012), rot=(0, 0, rz), rnd=.004) for sx in (-1, 1) for dy, rz in ((.05, 35), (-.03, -35), (0, 0))]
def shield(o, w=.62, h=.8, face='#3c63b0', rim='#d8a640', boss='#ffd86b', mat='steel', tip=True):
    P = [(-w, h * .62), (-w * .5, h * .74), (0, h * .86), (w * .5, h * .74), (w, h * .62), (w * .96, -h * .1), (w * .6, -h * .62), (0, -h * (1 if tip else .8)), (-w * .6, -h * .62), (-w * .96, -h * .1)]
    a = o.part('gold', rim); a.extrude([(x * 1.0, y) for x, y in P], .07, curve=50); a.extrude([(x * .86, y * .86) for x, y in P], .2, curve=50, op='sub', k=.03)
    f = o.part(mat, face); f.extrude([(x * .9, y * .9) for x, y in P], .045, curve=50, bevel=.12, ridge=.02); f.sphere((0, 0, -1.55), 1.62, op='clip', k=.02)
    if boss: b = o.part('gold', boss); b.sphere((0, .04, .06), .13); b.torus((0, .04, .07), .19, .025, rot=(90, 0, 0))
def arrow(o, L=1.7, shaft='#c9b48a', head='#dfe8ff', feather='#8a6fd1', glow=None, w=1.):
    o.part('wood', shaft).capsule((0, -L * .5, 0), (0, L * .4, 0), .022 * w, .022 * w); o.part('crystal' if glow else 'steel', head, em=.6 if glow else 0).extrude([(0, L * .58), (-.11 * w, L * .36), (-.03 * w, L * .39), (.03 * w, L * .39), (.11 * w, L * .36)], .05, bevel=.5, ridge=.012)
    for a in (0, 120, 240): o.part('feather', feather).extrude([(.015, -L * .3), (.12 * w, -L * .37), (.13 * w, -L * .5), (.015, -L * .46)], .012, rot=(0, a, 0))
def dagger(o, L=1.2, w=.11, blade='#aeb8c4', grip='#3a2a20', guard='#8a6a3a', drip=None, curve=.05):
    y0, y1 = -L * .12, L * .58; p = o.part('steel', blade); p.extrude([(-w, y0), (-w * 1.05 + curve * .6, y1 * .5), (curve * 1.6, y1), (w * .8 + curve * .6, y1 * .5), (w, y0)], .045, bevel=.5, ridge=.012, curve=0)
    g = o.part('gold', guard); g.capsule((-w * 1.9, y0, 0), (w * 1.9, y0, 0), .04, .04); g.sphere((0, -L * .46, 0), .06); o.part('leather', grip).capsule((0, y0, 0), (0, -L * .43, 0), .04, .045, disp=('rings', .008, 16))
    if drip: d = o.part('glow', drip); [d.tube([(x, y, .03, .03), (x + .01, y - .07, .035, .012)]) for x, y in ((curve * .8, y1 * .62), (-.03, y1 * .35), (.04, y1 * .18))]; d.ellipsoid((curve * 1.2, y1 * .8, .02), (.035, .09, .03))
def book(o, cover='#4a2a6e', page='#e8dcc0', trim='#d8a640', w=.56, h=.74, d=.15, gem=None, sigil=None):
    o.part('leather', page, disp=('rings', .006, 0)).box((.02, 0, 0), (w * .95, h * .93, d * .78), rnd=.01); c = o.part('leather', cover); c.box((0, 0, d), (w, h, .035), rnd=.02); c.box((0, 0, -d), (w, h, .035), rnd=.02); c.cyl((-w, 0, 0), d * 1.12, h, ez=1, rnd=.02)
    t = o.part('gold', trim)
    for sx, sy in ((1, 1), (1, -1)): t.extrude([(sx * w * 1.03, sy * h * 1.03), (sx * w * .55, sy * h * 1.03), (sx * w * 1.03, sy * h * .6)], .05, at=(0, 0, d + .005))
    for y in (-.6, -.2, .2, .6): t.torus((-w, y * h, 0), d * 1.14, .02)
    if gem: t.torus((.02, 0, d + .04), .17, .03, rot=(90, 0, 0)); o.part('crystal', gem, em=1.2).ellipsoid((.02, 0, d + .05), (.13, .13, .07))
def skull(o, bone='#e2d8c0', eye='#ff5522', em=2.5, jaw=True, horns=None):
    p = o.part('bone', bone, k=.09); p.ellipsoid((0, .2, 0), (.46, .44, .5)); p.box((0, -.12, .2), (.27, .2, .2), rnd=.08); p.ellipsoid((.3, -.02, .22), (.14, .08, .14)); p.ellipsoid((-.3, -.02, .22), (.14, .08, .14)); p.capsule((-.26, .22, .4), (.26, .22, .4), .07, .07)
    for s in (-1, 1): p.ellipsoid((s * .19, .06, .43), (.125, .11, .16), op='sub', k=.03)
    p.extrude([(0, -.02), (-.06, -.14), (.06, -.14)], .2, at=(0, 0, .42), op='sub', k=.02)
    q = o.part('bone', bone); [q.box(((i - 2.5) * .075, -.33, .345), (.032, .06, .03), rnd=.014) for i in range(6)]
    if jaw: j = o.part('bone', bone, k=.05); j.tube([(-.32, -.06, .06, .06), (-.29, -.4, .16, .075), (0, -.52, .38, .1), (.29, -.4, .16, .075), (.32, -.06, .06, .06)]); [j.box(((i - 2) * .075, -.43, .4), (.03, .05, .03), rnd=.012, k=.01) for i in range(5)]
    e = o.part('glow', eye, em=em); [e.sphere((s * .19, .06, .34), .06) for s in (-1, 1)]
    if horns: h = o.part('horn', horns); [h.tube([(s * .36, .4, 0, .12), (s * .66, .56, 0, .1), (s * .82, .86, .05, .05), (s * .74, 1.12, .14, .008)]) for s in (-1, 1)]
def gem(o, col='#c5a8ff', r=.5, h=.75, n=6, em=.7):
    c = o.part('crystal', col, em=em); c.cone((0, h * .3, 0), r, .02, h * .55); c.cone((0, -h * .42, 0), .02, r, h * .3); 
    for i in range(n): a = 360 / n * i; s, k = np.sin(np.radians(a)), np.cos(np.radians(a)); c.plane((s, .35, k), (s * r * .82, h * .1, k * r * .82), op='clip'); c.plane((s, -.6, k), (s * r * .82, -h * .1, k * r * .82), op='clip')
def orb(o, col='#ff7733', r=.55, inner='#ffd080', glass=True):
    o.part('crystal', col, em=.5).sphere((0, 0, 0), r)
def chain(o, pts, r=.09, w=.03, col='#8a93a6', mat='steel', em=0):
    """links along points"""
    P = np.asarray(pts, float); p = o.part(mat, col, em=em)
    for i in range(len(P) - 1):
        c = (P[i] + P[i + 1]) / 2; d = P[i + 1] - P[i]; L = np.linalg.norm(d); a = np.degrees(np.arctan2(d[0], d[1])); p.torus(tuple(c), L * .62, w, ez=.55 if i % 2 == 0 else .3, rot=(90 if i % 2 == 0 else 90, 0, 0)) if False else p.tube([(*(c + d * .62 * np.cos(t) + np.cross(d / L, [0, 0, 1.0] if i % 2 == 0 else [.55, 0, .83]) * r * np.sin(t)), w) for t in np.linspace(0, 2 * np.pi, 13)], n=18)
def rock(o, r=.5, col='#6a6058', seed=0, at=(0, 0, 0), mat='stone', sq=(1, 1, 1)):
    g = np.random.default_rng(seed); p = o.part(mat, col); p.ellipsoid(at, (r * sq[0], r * sq[1], r * sq[2]))
    for _ in range(9): n = g.normal(size=3); n /= np.linalg.norm(n); p.plane(n, tuple(np.asarray(at) + n * r * np.asarray(sq) * g.uniform(.68, .9)), op='clip', k=.02)
    return p
