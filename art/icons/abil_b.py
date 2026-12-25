"""Ability icons: Morrigan, Thrainn, Seraphine, Korrigan, Tarvek (plaguemonger lives in ref.py)."""
from kit import icon
import props as P, numpy as np, cv2
from kit import X, Y, S, C, noise, ss, mix, blur, spline, rotm

# =============================================================== shared helpers
def cam(o, elev=0, yaw=0, roll=0):
    """upright turntable pose: spin about the object's own axis, raise the camera by elev, then roll on screen"""
    o.R = rotm((0, 0, roll)) @ rotm((elev, 0, 0)) @ rotm((0, yaw, 0)); return o
def mask(pts, soft=1.5, curve=0):
    """soft mask of a polygon given in view space"""
    p = spline(list(pts) + [pts[0]], curve)[:-1] if curve else np.asarray(pts, float); m = np.zeros((S, S), np.uint8)
    cv2.fillPoly(m, [np.round(np.stack([(p[:, 0] + 1) * S / 2, (1 - p[:, 1]) * S / 2], 1) * 16).astype(np.int32)], 255, cv2.LINE_AA, 4); return blur(m.astype(np.float32) / 255, soft)[..., None]
def under(I, m, col):
    """opaque painted shape behind the sculptures and behind any light added later"""
    I.bg = I.bg * (1 - m) + (C(col) if isinstance(col, str) else col) * m; I.back *= 1 - m
def pol(r, a, x=0, y=0): a = np.radians(a); return x + r * np.cos(a), y + r * np.sin(a)
def vine(o, pts, col, thorn='#ead9a8', n=12, tl=.16, mat='wood', amp=.014):
    """living briar: tapered tube through (x,y,z,r) with hooked thorns on both sides"""
    Q = spline(pts, 64); o.part(mat, col, disp=('strands', amp, 8)).tube(pts)
    if n: t = o.part('horn', thorn)
    for k in range(n):
        i = 3 + int((k + .5) / n * 57); p, d, r = Q[i, :3], Q[i + 1, :3] - Q[i - 1, :3], Q[i, 3]; d = d / np.linalg.norm(d); s = np.cross(d, [0, 0, 1.]); s /= np.linalg.norm(s) + 1e-6; nr = s * (.9 if k % 2 else -.9) + np.cross(s, d) * .4
        t.capsule(p + nr * r * .5, p + nr * (r + tl * (.45 + r * 5)) - d * tl * .45, r * .5 + .012, .004)
def leaf(p, at, rot, L=.4, w=.16, **k): p.extrude([(0, 0), (w * .75, L * .22), (w, L * .48), (w * .5, L * .8), (0, L), (-w * .5, L * .8), (-w, L * .48), (-w * .75, L * .22)], .03, at=at, rot=rot, bevel=.22, ridge=.01, curve=28, **k)
def heart(p, s=1., at=(0, 0, 0), k=.05, fz=.8):
    for q in (-1, 1): p.capsule((at[0] + q * .25 * s, at[1] + .2 * s, at[2]), (at[0], at[1] - .56 * s, at[2]), .33 * s, .035 * s, fz=fz, k=k * s)
def hand(o, mat, col, nail='#241c1a', curl=.4, spread=1., thumb=1, k=.05):
    """open hand, palm to the viewer, wrist at the origin, about .95 tall"""
    p = o.part(mat, col, k=k); p.box((0, .27, 0), (.21, .2, .08), rnd=.07); p.capsule((0, -.15, 0), (0, .12, 0), .15, .17, fz=.8); n = o.part('horn', nail) if nail else None
    F = [((x, .42, 0, .078), (x * (1 + .6 * spread), .42 + l * .5, .02 + curl * .08, .07), (x * (1 + 1.1 * spread), .42 + l * (1 - .2 * curl), curl * .36, .052)) for x, l in ((-.17, .36), (-.06, .47), (.055, .45), (.165, .34))]
    F.append(((.16 * thumb, .16, .03, .085), (.36 * thumb, .28, .08, .078), (.46 * thumb, .47, .1 + curl * .2, .056)))
    for a, b, c in F:
        p.tube([a, b, c]); d = np.subtract(c[:3], b[:3]); d /= np.linalg.norm(d)
        if n: n.capsule(tuple(np.array(c[:3]) + d * .01), tuple(np.array(c[:3]) + d * .16 + np.array([0, 0, .03])), .045, .004)

# =============================================================== MORRIGAN
@icon('briarlash', '#7dff8a', '#1c4a20')
def f(I):
    W = [(-.86, -.8, .4, .15), (-.86, -.25, .35, .14), (-.62, .34, .2, .125), (-.08, .68, .05, .11), (.5, .56, -.05, .092), (.74, .1, -.1, .072), (.52, -.32, -.05, .05), (.12, -.42, .05, .028), (-.16, -.2, .1, .008)]
    I.slash(-.02, .02, 1.08, 215, -75, .75, '#58e06a', 1.0, 'back'); I.rays(-.16, -.2, 14, .05, .8, '#f0ffd8', .9); I.glow(-.16, -.2, .3, '#c8ff9a', .7)
    o = I.obj((0, 0, 0), (0, 0, -.1), .98); vine(o, W, '#4f8a34', '#ffe6d0', 19, .24); h = o.part('leather', '#6a2850'); h.capsule((-.86, -1.1, .4), (-.87, -.62, .4), .165, .165, disp=('rings', .014, 9)); g = o.part('gold', '#e8ae40'); g.torus((-.87, -.58, .4), .165, .05); g.torus((-.86, -.86, .4), .17, .035)
    l = o.part('leaf', '#a8e050'); leaf(l, (-.5, .45, .2), (0, 25, 62), .42, .16); leaf(l, (.62, .34, 0), (0, -20, -62), .4, .15); leaf(l, (-.74, .05, .35), (0, 15, -58), .34, .13)
    I.star(-.16, -.2, .4, '#f4ffe0', 1.8); I.sparks(18, -.16, -.2, .1, .55, '#d8ffa8', .028)
def f(I):
    W = [(-.8, -.82, .3, .125), (-.25, -.86, .35, .12), (.42, -.6, .3, .108), (.36, -.12, .1, .095), (-.2, .14, -.05, .082), (-.44, .5, -.15, .066), (-.02, .84, -.2, .046), (.5, .76, -.2, .026), (.84, .5, -.2, .008)]
    I.stroke([(x - .1, y + .1, 1) for x, y, *_ in W], .13, '#39b04a', .5, 0, 'back'); I.slash(-.05, .1, .95, 190, 20, .5, '#7dff8a', .9, 'back'); I.rays(.84, .5, 12, .06, .6, '#eaffd0', .8)
    o = I.obj((0, 0, 0), (0, 0, -.1), .98); vine(o, W, '#5d8a3a', '#ffd9ec', 17, .2); h = o.part('leather', '#5a2244'); h.capsule((-1.0, -.98, .3), (-.62, -.84, .32), .13, .14, disp=('rings', .012, 9)); o.part('gold', '#e0a83a').torus((-.6, -.835, .32), .13, .045, rot=(0, 0, 70))
    l = o.part('leaf', '#8fd24a'); leaf(l, (.45, -.35, .15), (0, 25, -70), .42, .15); leaf(l, (-.35, .28, -.05), (0, -20, 75), .4, .14); leaf(l, (.1, -.78, .35), (10, 0, 15), .32, .12)
    I.star(.84, .5, .34, '#eaffd0', 1.7); I.sparks(14, .84, .5, .1, .6, '#c8ff9a'); I.stroke([(-.62, .3), (-.52, .75), (-.05, 1.02), (.5, .95)], .025, '#c8ff9a', .9, taper=(0, .2))
@icon('sporeburst', '#d8ff5a', '#7a1258')
def f(I):
    I.rays(0, 0, 22, .3, 1.5, '#ff7ad0', .7); I.glow(0, 0, .72, '#7ac81e', 1.); o = cam(I.obj((0, 0, 0), (0, -.04, 0), 1.02), 14, -12, 24); g = np.random.default_rng(4)
    b = o.part('flesh', '#d23a98', disp=('lump', .02, 5))
    for i in range(8): a = np.radians(i * 45 + 20); b.ellipsoid((np.sin(a) * .22, 0, np.cos(a) * .22), (.36, .58, .36), k=.02)
    b.sphere((0, 0, 0), .44, op='sub'); star = [(np.cos(t) * r, np.sin(t) * r + .02) for t, r in zip(np.radians(np.arange(16) * 22.5 + 8), [.46, .2, .36, .17, .5, .2, .33, .16, .44, .19, .4, .18, .5, .2, .34, .17])]
    b.extrude(star, .5, at=(0, 0, .5), op='sub'); c = o.part('crystal', '#9ad81a', em=.35, k=.015); c.sphere((0, 0, 0), .36)
    for i in range(14): q = g.normal(size=3) * (1, 1, .5) + (0, 0, .9); q /= np.linalg.norm(q); c.sphere(tuple(q * .37), g.uniform(.08, .13))
    s = o.part('wood', '#4a7a2e'); s.tube([(0, .5, 0, .13), (.03, .72, 0, .07), (.14, .95, .02, .05)]); [leaf(s, (np.sin(a) * .06, .56, np.cos(a) * .06), (70, np.degrees(a), 0), .42, .13, mat='leaf', col='#7ab83a') for a in np.radians(np.arange(6) * 60)]
    q = I.obj((0, 0, 0), (0, 0, .5), 1); e = q.part('crystal', '#b8f02a', em=1.3)
    for a, r, z in ((12, .78, .09), (52, .86, .06), (100, .8, .1), (140, .9, .07), (172, .74, .1), (206, .86, .07), (246, .8, .11), (285, .78, .07), (325, .88, .1)): e.sphere((*pol(r, a), 0), z); I.stroke([pol(.4, a), pol(r, a)], .04, '#c8ff5a', .7, .2, 'back')
    I.sparks(20, 0, 0, .4, 1., '#e8ff9a', .025)
@icon('strangleroots', '#d8f06a', '#2c5a16')
def f(I):
    I.glow(0, .3, .85, '#a8e03a', 1.5); I.rays(0, .1, 16, .2, 1.4, '#e0ff8a', .5); o = cam(I.obj((0, 0, 0), (.02, -.2, 0), 1.22), 4, 10, -5); hand(o, 'skin', '#8470b0', '#1e1826', .45, 1.35); o.part('skin', '#8470b0', k=.05).capsule((0, -1.2, 0), (0, -.05, 0), .26, .17)
    r = o.part('wood', '#5a3820', disp=('strands', .03, 7))
    for ph, y0, y1, sg in ((0, -1.0, .24, 1), (2.4, -1.0, .1, -1)): T = np.linspace(0, 1, 11); r.tube([(np.sin(ph + sg * t * 7.5) * (.31 - .04 * t), y0 + (y1 - y0) * t, np.cos(ph + sg * t * 7.5) * (.28 - .05 * t), .115 * (1 - .6 * t)) for t in T], n=44)
    r.tube([(.24, .02, .14, .075), (.12, .26, .2, .065), (-.12, .34, .17, .055), (-.27, .56, .08, .04), (-.18, .7, .16, .012)])
    q = I.obj((0, 0, 0), (0, 0, .35), 1); w = q.part('wood', '#6a4526', disp=('strands', .035, 6))
    for s in (-1, 1): w.tube([(s * .98, -1.15, 0, .23), (s * .9, -.6, 0, .17), (s * .84, -.14, .05, .115), (s * .6, .12, .1, .07), (s * .36, .06, .12, .02)]); w.tube([(s * .5, -1.2, .1, .2), (s * .6, -.82, .15, .13), (s * .42, -.56, .2, .08), (s * .16, -.54, .2, .03)]); w.tube([(s * .95, -.5, 0, .1), (s * 1.0, .1, 0, .07), (s * .86, .58, 0, .04), (s * .7, .74, 0, .01)])
    d = I.obj((0, 0, 0), (0, -.98, .5), 1); [P.rock(d, z, '#4a3420', i, (x, y, 0)) for i, (x, y, z) in enumerate([(-.7, 0, .2), (-.3, -.02, .24), (.15, .0, .2), (.55, -.03, .25), (.9, .02, .18)])]; I.sparks(12, 0, .1, .5, 1., '#e8ff9a')
def f(I):
    I.glow(0, .3, .85, '#a8e03a', 1.5); I.rays(0, .1, 16, .2, 1.4, '#e0ff8a', .5); o = cam(I.obj((0, 0, 0), (.02, .02, 0), 1.0), 4, 8, -6); hand(o, 'skin', '#7a6a9a', '#1e1826', .5, 1.15); o.part('skin', '#7a6a9a', k=.05).capsule((0, -1.2, 0), (0, -.1, 0), .24, .15)
    r = o.part('wood', '#5a3a22', disp=('strands', .03, 7))
    for ph, y0, y1, sg in ((0, -1.1, .22, 1), (2.2, -1.1, .02, -1), (4.2, -1.1, .3, 1)): T = np.linspace(0, 1, 11); r.tube([(np.sin(ph + sg * t * 8) * (.3 - .05 * t), y0 + (y1 - y0) * t, np.cos(ph + sg * t * 8) * (.27 - .05 * t), .105 * (1 - .72 * t)) for t in T], n=44)
    r.tube([(.2, .02, .16, .07), (.1, .3, .2, .06), (-.12, .4, .16, .05), (-.2, .6, .06, .035), (-.05, .7, .12, .01)])
    q = I.obj((0, 0, 0), (0, 0, .35), 1); w = q.part('wood', '#6a4526', disp=('strands', .035, 6))
    for s in (-1, 1): w.tube([(s * .98, -1.15, 0, .2), (s * .86, -.6, 0, .15), (s * .84, -.1, .05, .1), (s * .6, .28, .1, .06), (s * .34, .26, .12, .02)]); w.tube([(s * .5, -1.2, .1, .17), (s * .56, -.8, .15, .11), (s * .4, -.5, .2, .07), (s * .2, -.46, .2, .03)]); w.tube([(s * .95, -.5, 0, .09), (s * 1.0, .1, 0, .06), (s * .82, .55, 0, .035), (s * .62, .72, 0, .01)])
    d = I.obj((0, 0, 0), (0, -.98, .5), 1); [P.rock(d, z, '#4a3420', i, (x, y, 0)) for i, (x, y, z) in enumerate([(-.7, 0, .2), (-.3, -.02, .24), (.15, .0, .2), (.55, -.03, .25), (.9, .02, .18)])]; I.sparks(12, 0, .1, .5, 1., '#e8ff9a')
@icon('pollendaze', '#ffc4ea', '#a83a80')
def f(I):
    I.glow(0, .1, 1.0, '#ff9ad8', .55); I.swirl(0, .05, 1.35, 3, 1.3, '#ffe0f4', .55); o = cam(I.obj((0, 0, 0), (0, .03, 0), .98), 2, 14, 9); s = o.part('skin', '#86a83a', k=.06); s.ellipsoid((0, .08, 0), (.52, .46, .45)); s.ellipsoid((0, -.28, .1), (.36, .28, .34)); s.capsule((0, .06, .4), (.0, -.12, .62), .09, .13)
    for q in (-1, 1): s.capsule((q * .42, .16, -.05), (q * .98, .42, -.12), .17, .015, fz=.45); s.capsule((q * .1, .38, .36), (q * .42, .46, .22), .06, .07)
    s.ellipsoid((0, -.36, .4), (.24, .13, .2), op='sub', k=.02); m = o.part('void', '#2a0a1a'); m.ellipsoid((0, -.36, .28), (.23, .12, .14)); t = o.part('flesh', '#e8507a', k=.02); t.tube([(.0, -.4, .36, .09), (.07, -.48, .56, .1), (.12, -.68, .6, .09), (.12, -.82, .56, .06)], flat=1.4)
    b = o.part('bone', '#f6ecc8'); [b.capsule((x, y, .46), (x, y + d, .5), .045, .008) for x, y, d in ((-.16, -.42, .14), (.2, -.42, .16), (-.09, -.26, -.1))]
    e = o.part('eye', '#4a0a3a'); [e.ellipsoid((q * .235, .17, .33), (r, r, .13)) for q, r in ((-1, .215), (1, .185))]; h = o.part('hair', '#3a2a18'); [h.capsule((x, .48, .0), (x * 2.4, .84 - abs(x), -.1), .06, .005) for x in (-.14, 0, .12)]
    for q, r in ((-1, .19), (1, .165)):
        p = o.R @ np.array([q * .235, .17, .46]) * o.s + np.asarray(o.at); k = 5 / (5 - p[2]); I.stroke([(p[0] * k + np.cos(t * q) * r * (t / 14.5), p[1] * k + np.sin(t * q) * r * (t / 14.5)) for t in np.linspace(.6, 14.5, 44)], .021, '#fff0a8', 1.5, .5, curve=False)
    I.smoke(-.72, -.86, .5, '#ff9cd4', .85, 1); I.smoke(.76, -.8, .52, '#ffb4de', .85, 2); I.smoke(.0, -1.02, .5, '#ff8cca', .85, 3); I.smoke(.86, .82, .34, '#ffc4e6', .8, 4); I.sparks(26, 0, 0, .55, 1.15, '#fff3a0', .032, streak=1)
@icon('lifebloom', '#9dffb0', '#0c5a44')
def f(I):
    I.glow(0, .18, .7, '#3ae08a', 1.1); I.swirl(0, .12, 1.25, 4, .8, '#7dffb0', .7); o = cam(I.obj((0, 0, 0), (0, -.52, 0), .98), 24, 0)
    for n, tl, L, w, c, st in ((8, 72, .46, .2, '#f0a8d0', 0), (7, 50, .46, .19, '#f8cfe4', 25), (6, 26, .4, .16, '#fff0f6', 0)):
        p = o.part('leaf', c)
        for i in range(n): a = 360 / n * i + st; R = rotm((tl, a, 0)); p.ellipsoid(tuple(R @ (0, L * .95, 0)), (w, L, .05), rot=(tl, a, 0)); p.ellipsoid(tuple(R @ (0, L * .95, -.09)), (w * 1.05, L * 1.0, .075), rot=(tl, a, 0), op='sub') if 0 else None
    l = o.part('leaf', '#3a9a4a'); [leaf(l, (np.sin(np.radians(a)) * .3, -.1, np.cos(np.radians(a)) * .3), (84, a, 0), .85, .26) for a in (-75, -30, 28, 80)]
    h = cam(I.obj((0, 0, 0), (0, .32, .35), .74), 0, -14); heart(h.part('crystal', '#ff2a5e', em=.35), 1.); I.ring(0, .3, .62, .025, '#c8ffd8', .9, 'back')
    for i, (a, r) in enumerate(((160, 1.2), (128, 1.25), (92, 1.1), (50, 1.25), (18, 1.2))): x, y = pol(r, a, 0, .1); u, v = pol(r * .7, a + 24, 0, .2); I.stroke([(x, y, .4), (u, v, 1), pol(.45, a + 30, 0, .3) + (.6,)], .045, '#7dffa0', 1.1, .7)
    I.sparks(16, 0, .2, .45, 1., '#e0ffe8', .025, streak=1); I.star(-.2, .56, .16, '#ffffff', .9)
@icon('thornskin', '#b8ff8a', '#2a3a1a')
def f(I):
    I.glow(0, 0, .8, '#5a9a2a', .9); I.rays(0, 0, 18, .3, 1.3, '#a8e060', .4); o = I.obj((4, 20, -7), (-.04, 0, 0), .96); w, h = .56, .72; V = [(-w, h * .62), (-w * .5, h * .74), (0, h * .9), (w * .5, h * .74), (w, h * .62), (w * .96, -h * .1), (w * .6, -h * .62), (0, -h), (-w * .6, -h * .62), (-w * .96, -h * .1)]
    G = o.part('crystal', '#7aff3a', em=1.5); G.extrude([(x * .96, y * .96) for x, y in V], .03, curve=50); b = o.part('wood', '#a87a48', disp=('strands', .035, 7))   # bark planks with glowing sap in the seams
    for x0, x1 in ((-.6, -.31), (-.27, .0), (.04, .29), (.33, .62)):
        with b.group(): b.extrude(V, .11, curve=50, bevel=.3, ridge=.05); b.box(((x0 + x1) / 2, 0, 0), ((x1 - x0) / 2, 1, .3), rnd=.03, op='clip', k=.03)
    r = o.part('wood', '#4a7a30', disp=('strands', .02, 8)); E = spline(V + [V[0]], 40); r.tube([(x * 1.04, y * 1.04, .03 + .05 * np.sin(i * .9), .075 + .02 * np.sin(i * 1.7)) for i, (x, y) in enumerate(E)], n=80); t = o.part('horn', '#fff0c8')
    for i in range(18): x, y = E[int((i + .5) / 18 * 40)]; d = np.array([x, y * .8]) / np.hypot(x, y * .8); L = .36 if i % 2 else .24; t.capsule((x, y, .04), (x * 1.04 + d[0] * L, y * 1.04 + d[1] * L, .1), .068, .004)
    for x, y, L in ((0, .02, .75), (-.3, .28, .5), (.3, .28, .5), (-.26, -.24, .5), (.24, -.26, .5)): t.capsule((x, y, .06), (x * 1.3 - .02, y * 1.3 + .05, L), .1 if x == 0 else .075, .004); r.torus((x, y, .12), .11 if x == 0 else .08, .035, rot=(90, 0, 0))
    I.stroke([(1.05, 1.0), (.66, .52), (1.08, .2)], .022, '#fff6d0', 1.4, curve=False); I.star(.66, .52, .34, '#fdffe0', 1.6); I.sparks(12, .66, .52, .1, .5, '#fff0b0')
def f(I):
    I.glow(0, .05, .8, '#6a8a2a', .7); o = cam(I.obj((0, 0, 0), (0, -.1, 0), 1.0), 6, -20); G = o.part('crystal', '#8aff3a', em=1.6, k=.15); G.ellipsoid((0, .2, 0), (.5, .42, .31)); G.ellipsoid((0, -.42, 0), (.36, .4, .24)); G.plane((0, 1, 0), (0, .45, 0), op='clip', k=0)
    b = o.part('wood', '#b89c74', disp=('ridge', .028, 3.4)); b.ellipsoid((0, .2, 0), (.56, .47, .36), k=.15); b.ellipsoid((0, -.42, 0), (.42, .45, .29), k=.15); b.ellipsoid((0, .74, .02), (.27, .26, .4), op='sub', k=.03); b.plane((0, -1, 0), (0, -.82, 0), op='clip')
    for L in ([(-.02, .5, .3), (.05, .2, .42), (-.05, -.1, .4), (.03, -.45, .32), (0, -.85, .3)], [(.03, .16, .42), (.3, .3, .34), (.6, .22, .2)], [(-.03, .1, .42), (-.28, .28, .34), (-.6, .2, .2)], [(-.04, -.2, .38), (-.25, -.3, .3), (-.5, -.2, .1)], [(0, -.32, .36), (.25, -.42, .28), (.46, -.34, .1)]): b.tube([(*q, .038) for q in L], op='sub')
    s = o.part('wood', '#96784e', disp=('ridge', .035, 3.6)); t = o.part('horn', '#f0e2b4')
    for q in (-1, 1):
        s.ellipsoid((q * .62, .42, 0), (.32, .27, .32), rot=(0, 0, -q * 18)); s.ellipsoid((q * .66, .2, 0), (.26, .2, .27), rot=(0, 0, -q * 18))
        for a, e, L in ((q * 18, 0, .62), (q * 52, .06, .6), (q * 86, .1, .46), (q * 34, .24, .4)): d = np.array([np.sin(np.radians(a)), np.cos(np.radians(a)), e * 1.6]); p = np.array([q * .62, .42, 0]); t.tube([(*(p + d * .2), .085), (*(p + d * (.2 + L * .55) + (0, .03, 0)), .05), (*(p + d * (.2 + L) + (-q * .02, .1, 0)), .004)])
        t.capsule((q * .34, -.35, .1), (q * .7, -.28, .16), .06, .004); t.capsule((q * .32, -.62, .1), (q * .62, -.62, .18), .055, .004); t.capsule((q * .24, .3, .3), (q * .3, .4, .62), .055, .004)
    I.star(.72, .74, .26, '#efffc8', 1.4); I.stroke([(1.05, .98), (.72, .74), (1.05, .42)], .02, '#d8ff9a', 1.3, curve=False); I.sparks(12, .72, .74, .1, .5, '#d8ff9a')
def snapper(o, gape=36, skin='#3f8a34', lip='#8fd24a', mouth='#d83a86', tooth='#fff2cc', n=11, tl=.26, tongue=True, stem=((0, -.1, -.6, .16), (0, -.6, -.95, .15), (.1, -1.5, -.8, .17))):
    """man-eating plant: two hinged half shells facing +z, about 1.3 wide"""
    for sg in (1, -1):
        th = -sg * gape; M = rotm((th, 0, 0)); h = np.array([0, 0, -.6]); c = h - M @ h; dn = M @ (0, -sg, 0); r = dict(rot=(th, 0, 0)); c = tuple(c)
        s = o.part('leaf', skin, disp=('lump', .025, 4)); s.ellipsoid(c, (.64, .5, .7), **r); s.ellipsoid(c, (.54, .4, .6), op='sub', **r); s.plane(tuple(dn), c, op='clip')
        m = o.part('flesh', mouth, disp=('lump', .012, 5)); m.ellipsoid(c, (.58, .44, .64), **r); m.ellipsoid(c, (.48, .34, .54), op='sub', **r); m.plane(tuple(dn), c, op='clip'); o.part('leaf', lip).torus(c, .59, .075, ez=1.1, **r); t = o.part('bone', tooth)
        for i in range(n): a = np.radians((i / (n - 1) - .5) * 215); p = M @ (.57 * np.sin(a), 0, .64 * np.cos(a)) + c; L = tl * (1.25 if i % 2 == (sg > 0) else .75); t.capsule(tuple(p), tuple(p + dn * L + M @ (np.sin(a) * .05, 0, np.cos(a) * .07)), .062, .005)
        f_ = o.part('glow', '#ff8ac8', em=-2.4); [f_.sphere(tuple(M @ (.64 * np.sin(a) * k, sg * .5 * v, .7 * np.cos(a) * k) + c), .045) for a, k, v in ((-.5, .62, .78), (.3, .5, .86), (.9, .72, .69), (-1.1, .8, .6), (0, .8, .6))]
    if tongue: o.part('flesh', '#ff7ab0', k=.02).tube([(0, -.12, -.35, .13), (.02, -.12, .1, .13), (.06, -.18, .5, .12), (.1, -.42, .82, .1), (.16, -.62, .86, .05)], flat=1.5)
    if stem: o.part('wood', '#4a7a2e', disp=('strands', .02, 6)).tube(stem)
@icon('gardenofteeth', '#8dff7a', '#4a1050', 'burst')
def f(I):
    I.rim = C('#ffb0e0'); I.rays(0, -.1, 20, .2, 1.5, '#ff6ac0', .8); I.glow(0, 0, .8, '#d83aa8', .6); st = I.obj((0, 0, 0), (0, 0, -.9), 1).part('wood', '#3f7a30', disp=('strands', .02, 6)); st.tube([(-.8, -1.3, 0, .16), (-1.0, -.6, 0, .13), (-.95, -.1, 0, .11), (-.8, .1, 0, .1)]); st.tube([(.8, -1.3, 0, .16), (1.05, -.4, 0, .13), (1.12, .3, 0, .11), (.98, .62, 0, .1)])
    snapper(cam(I.obj((0, 0, 0), (-.84, .3, -.55), .46), 0, -52, 22), 26, '#2f7440', '#8ac84a', n=9, tongue=False, stem=None, tl=.3); snapper(cam(I.obj((0, 0, 0), (.86, .76, -.6), .4), 0, 56, -30), 30, '#2f7440', '#8ac84a', n=9, tongue=False, stem=None, tl=.3)
    snapper(cam(I.obj((0, 0, 0), (.02, -.06, .2), .96), 4, 20, -6), 40, tl=.34, n=10); q = I.obj((0, 0, 0), (0, -.98, .7), 1); l = q.part('leaf', '#4aa03a'); [leaf(l, (x, -.1, z), (10, 0, r), L, .2) for x, z, r, L in ((-.62, 0, 48, .62), (-.35, .05, 14, .42), (.42, .05, -18, .44), (.66, 0, -52, .62))]
    I.sparks(16, 0, 0, .5, 1.05, '#d8ff9a', .028, streak=1)
def f(I):
    I.rays(0, -.2, 20, .2, 1.5, '#ff7ac8', .7); I.glow(0, -.1, .8, '#c83a9a', .7)
    for x, y, z, sc, yw, g, rl in ((-.66, .5, -.7, .44, 38, 24, 14), (.68, .54, -.8, .42, -42, 28, -12)): snapper(cam(I.obj((0, 0, 0), (x, y, z), sc), 0, yw, rl), g, '#2f7440', '#7ac84a', n=9, tongue=False)
    snapper(cam(I.obj((0, 0, 0), (0, -.1, .2), .88), -2, -24, 4), 37); q = I.obj((0, 0, 0), (0, -.98, .7), 1); l = q.part('leaf', '#4aa03a'); [leaf(l, (x, -.1, z), (10, 0, r), L, .2) for x, z, r, L in ((-.62, 0, 48, .62), (-.35, .05, 14, .42), (.42, .05, -18, .44), (.66, 0, -52, .62))]
    I.sparks(16, 0, 0, .5, 1.05, '#d8ff9a', .028, streak=1); I.glow(0, -.05, .22, '#ff5aa8', .35, 'front')

# =============================================================== THRAINN
RUNE = dict(forge=[(0, -1, 0, 1), (0, .62, .56, 0), (.56, 0, 0, -.62), (0, .62, -.56, 0), (-.56, 0, 0, -.62)], glass=[(-.5, .85, .5, .85), (-.5, .85, .5, -.85), (.5, .85, -.5, -.85), (-.5, -.85, .5, -.85)],
            peak=[(-.6, -.75, 0, .2), (0, .2, .6, -.75), (-.4, .25, 0, .95), (0, .95, .4, .25), (-.6, -.75, .6, -.75)], fork=[(-.3, -1, -.3, 1), (-.3, .95, .45, .5), (-.3, .2, .45, -.25), (-.3, -.4, .2, -.75)])
def carve(p, name, at, s, r=.03, zf=None, **k):
    """the runesmith's marks as raised glowing bars on a front face"""
    for a, b, c, d in RUNE[name]:
        A, B = (at[0] + a * s, at[1] + b * s), (at[0] + c * s, at[1] + d * s); p.capsule((*A, zf(*A) if zf else at[2]), (*B, zf(*B) if zf else at[2]), r, r, **k)
def mark(I, name, x, y, s, w=.02, col=None, amp=1.2, on='front', rot=0):
    c, q = np.cos(np.radians(rot)), np.sin(np.radians(rot))
    for a, b, u, v in RUNE[name]: I.stroke([(x + s * (a * c - b * q), y + s * (a * q + b * c)), (x + s * (u * c - v * q), y + s * (u * q + v * c))], w, col, amp, .6, on, False, (.7, .7))
def links(p, pts, R=.1, r=.034, stretch=1.5, roll=25, gap=1.):
    """chain along a path; links alternate face-on and edge-on"""
    Q = spline(pts, 160)[:, :3]; q = np.r_[0, np.cumsum(np.linalg.norm(np.diff(Q, axis=0), axis=1))]; n = max(2, int(round(q[-1] / ((2 * (R - r) * stretch + r * .6) * gap)))); at = lambda u: np.array([np.interp(u, q, Q[:, j]) for j in range(3)])
    for i in range(n):
        u = (i + .5) / n * q[-1]; c = at(u); d = at(min(u + .03, q[-1])) - at(max(u - .03, 0)); d /= np.linalg.norm(d); e = np.cross([0, 0, 1.], d); e /= np.linalg.norm(e) + 1e-9; z = np.cross(d, e); a = np.radians(roll + (90 if i % 2 else 0)); m = z * np.cos(a) + e * np.sin(a)
        p._add('torus', [R, r, 1, stretch], tuple(c), R=np.column_stack([np.cross(m, d), m, d]))
def anvil(o, col='#5a6474', top='#b4c0d2'):
    """side profile with the horn on the left, about 2 wide and 1.1 tall"""
    p = o.part('iron', col, disp=('dents', .014, 4)); p.extrude([(-.44, .52), (.72, .52), (.72, .24), (.46, .16), (.27, .02), (.22, -.14), (.3, -.32), (.56, -.42), (.56, -.62), (-.56, -.62), (-.56, -.42), (-.3, -.32), (-.22, -.14), (-.26, .02), (-.38, .14), (-.44, .2)], .3)
    for z in (-1, 1): p.cyl((0, -.13, z * .44), .22, 1.2, rot=(0, 0, 90), op='sub', k=.03)
    p.cone((-.74, .37, 0), .16, .02, .36, rot=(0, 0, 82), k=.05); q = o.part('steel', top); q.box((.14, .535, 0), (.6, .035, .315), rnd=.015); q.box((0, -.6, 0), (.6, .045, .33), rnd=.02)
@icon('anvilfall', '#7df3ff', '#5a3a1c')
def f(I):
    I.slash(.72, .82, 1.5, 158, 236, .8, '#58d8ff', 1.1, 'back'); I.glow(.12, -.6, .6, '#ffb868', 1.1); I.rays(.12, -.66, 18, .1, 1.3, '#ffd8a0', .7); o = I.obj((8, 22, 138), (.12, .14, .2), 1.05); P.hammer(o, 1.62, '#8f9ab0', '#e0a83e', '#5a3620', '#7df3ff', 1.62)
    r = I.obj((0, 0, 0), (0, -.92, .3), 1); [P.rock(r, z, '#6a4a2e', i, (x, y, 0)) for i, (x, y, z) in enumerate([(-.85, .02, .24), (-.45, -.06, .2), (.62, -.04, .22), (.95, .06, .24)])]; k = I.obj((0, 0, 0), (0, 0, .4), 1); [P.rock(k, z, '#7a5636', i + 7, (x, y, 0)) for i, (x, y, z) in enumerate([(-.62, -.42, .09), (.72, -.42, .11), (.9, -.12, .07), (-.86, -.12, .06), (.5, -.2, .05)])]
    I.ring(.12, -.72, .78, .05, '#c8f6ff', 1.3, 'front', .24); I.ring(.12, -.74, 1.05, .035, '#7df3ff', .8, 'front', .24); I.star(.14, -.66, .5, '#f0fdff', 1.7); I.sparks(18, .12, -.6, .25, .9, '#ffe0a0', .026)
@icon('hammerwave', '#6de0e8', '#16306a')
def f(I):
    W = [(-1.4, -1.2), (-1.25, -.5), (-.85, -.22), (-.55, .2), (-.2, .58), (.2, .8), (.6, .76), (.86, .5), (.88, .18), (.7, .4), (.45, .46), (.24, .3), (.16, .0), (.26, -.34), (.56, -.62), (1.0, -.74), (1.4, -.76), (1.4, -1.2)]
    I.glow(.5, .1, .7, '#4aa8ff', .8); I.rays(.2, -.2, 16, .3, 1.5, '#7de8ff', .5); [I.stroke([(x - .13 * k, y + .1 * k) for x, y in W[1:9]], .03, '#4a9aff', .9 - .25 * k, on='back') for k in (1, 2)]
    o = I.obj((0, 0, 0), (0, 0, -.1), .97); o.part('crystal', '#2a78e0', em=.3, disp=('ridge', .03, 2.4)).extrude(W, .3, curve=90, bevel=.55, ridge=.03); o.part('crystal', '#8ff0ff', em=.9).tube([(*W[i], .12, r) for i, r in ((2, .03), (3, .04), (4, .055), (5, .07), (6, .075), (7, .06), (8, .012))])
    mark(I, 'forge', -.36, -.28, .3, .03, '#e8feff', 1.7, rot=-14); mark(I, 'glass', .0, .34, .16, .022, '#c8f8ff', 1.3, rot=-32); mark(I, 'peak', -.92, -.68, .2, .024, '#c8f8ff', 1.2, rot=-6); mark(I, 'fork', .28, -.86, .17, .022, '#c8f8ff', 1.2, rot=4)
    I.stroke([(*W[i], r) for i, r in ((9, .5), (10, .9), (11, 1), (12, 1), (13, .9), (14, .7), (15, .4))], .025, '#d8fbff', 1.1); I.star(.88, .2, .24, '#f0ffff', 1.3); I.sparks(22, .8, .3, .1, .7, '#d8fbff', .026); k = I.obj((0, 0, 0), (0, 0, .4), 1); [P.rock(k, z, '#4a5a7a', i, (x, y, 0)) for i, (x, y, z) in enumerate([(.78, -.5, .1), (.96, -.24, .07), (.6, -.88, .13), (.92, -.9, .16)])]
@icon('chains', '#7df3ff', '#33335a')
def f(I):
    I.glow(0, 0, .75, '#3ab8d8', 1.1); I.rays(0, 0, 14, .3, 1.4, '#7df3ff', .5); [I.ring(0, -.02, r, .02, '#7df3ff', a) for r, a in ((.84, .8), (.95, .4))]
    for sg, z in ((1, -.25), (-1, .02)): links(I.obj((0, 0, 0), (0, 0, z), 1).part('steel', '#9aa6bc'), [(-1.15 * sg, -1.15, 0), (0, 0, 0), (1.15 * sg, 1.15, 0)], .135, .048, 1.45, 22)
    o = I.obj((8, -20, 0), (0, -.02, .5), .82); p = o.part('iron', '#5e6880', disp=('dents', .012, 5)); p.box((0, -.16, 0), (.46, .4, .17), rnd=.08); s = o.part('steel', '#c2cce0'); s.tube([(-.28, .16, 0, .085), (-.29, .42, 0, .085), (-.17, .66, 0, .085), (0, .72, 0, .085), (.17, .66, 0, .085), (.29, .42, 0, .085), (.28, .16, 0, .085)])
    t = o.part('gold', '#d8a640'); t.box((0, .2, 0), (.48, .05, .19), rnd=.02); t.box((0, -.52, 0), (.48, .05, .19), rnd=.02); [t.sphere((x, y, .17), .05) for x in (-.36, .36) for y in (.04, -.36)]; carve(o.part('glow', '#7df3ff', em=-.6), 'forge', (0, -.16, .185), .27, .035)
    I.glow(0, -.1, .22, '#7df3ff', .5, 'front'); r = I.obj((0, 0, 0), (0, -1.0, .3), 1); [P.rock(r, z, '#5a5a70', i, (x, y, 0)) for i, (x, y, z) in enumerate([(-.9, .1, .26), (-.55, -.06, .22), (.55, -.05, .24), (.92, .1, .26), (0, -.12, .24)])]; I.sparks(12, 0, 0, .5, 1., '#a8f8ff')
@icon('seismicrift', '#ffb45e', '#54321a')
def f(I):
    I.glow(.12, .5, .8, '#ff9a3a', .9); o = cam(I.obj((0, 0, 0), (0, -.16, -.1), 1.02), 42, -4); c = [(-.42, 1.6, .42), (.16, .95, .36), (-.24, .5, .3), (.22, .02, .24), (-.1, -.45, .18), (.2, -.95, .12), (.08, -1.6, .05)]
    V = [(x - w * (1.15 if i % 2 else .8), z) for i, (x, z, w) in enumerate(c)] + [(x + w * (.8 if i % 2 else 1.15), z) for i, (x, z, w) in reversed(list(enumerate(c)))]
    s = o.part('stone', '#8a6444', disp=('plates', .05, 1.7)); s.box((0, -.4, 0), (1.9, .4, 1.8), rnd=.03); s.extrude(V, .9, at=(0, 0, 0), rot=(90, 0, 0), op='sub'); o.part('ember', '#ff8a1e', em=1.7, disp=('ridge', .05, 3)).box((0, -.62, 0), (1.8, .1, 1.8)); o.part('glow', '#ffe08a', em=-.6).tube([(x, -.5, z, w * .42) for x, z, w in c])
    k = o.part('stone', '#9a7250'); g = np.random.default_rng(5)
    for i, (x, z, w) in enumerate(c[:-1]):
        for q in (-1, 1): a = q * g.uniform(24, 44); L = .5 - .05 * i + g.uniform(-.08, .1); k.cone((x + q * (w + .2), L * .55, z + g.uniform(-.1, .15)), .24, .03, L, rot=(g.uniform(-16, 16), g.uniform(0, 90), -a), ez=.62, disp=('chisel', .05, 3))
    I.flame(.06, -.55, .42, 1.3, amp=.38, on='front', seed=2); r = I.obj((0, 0, 0), (0, 0, .5), 1); [P.rock(r, z, '#8a6444', i + 3, (x, y, 0)) for i, (x, y, z) in enumerate([(-.5, .56, .13), (.5, .68, .16), (.02, .78, .08), (-.78, .24, .08), (.84, .28, .09)])]; I.sparks(22, 0, 0, .2, 1., '#ffd890', .026)
@icon('runeward', '#7df3ff', '#0e4a58')
def f(I):
    I.glow(0, 0, .85, '#2ab8d8', .9); [I.ring(0, 0, r, w, '#8ff4ff', a) for r, w, a in ((.95, .03, 1.2), (.74, .012, .6))]; [mark(I, ('glass', 'peak', 'fork', 'forge')[i % 4], *pol(.845, 90 - i * 45), .075, .013, '#d8fcff', 1.3, 'back', -i * 45) for i in range(8)]
    o = I.obj((3, 16, 0), (0, 0, 0), 1.02); P.shield(o, .56, .78, '#a4aeb8', '#5c6a78', None, 'stone'); zf = lambda x, y: np.sqrt(1.62 ** 2 - x * x - y * y) - 1.55 + .012; carve(o.part('glow', '#8ff6ff', em=-.8), 'forge', (0, 0, 0), .5, .05, zf); b = o.part('iron', '#4a5664'); [b.sphere((x, y, .07), .055) for x, y in ((-.47, .38), (.47, .38), (0, .56), (-.44, -.08), (.44, -.08), (0, -.64), (-.29, -.44), (.29, -.44))]
    I.glow(0, 0, .5, '#7df3ff', .28, 'front'); I.ring(0, 0, .97, .07, '#a8f8ff', .5, 'front', arc=(100, 200)); I.star(-.36, .52, .2, '#ffffff', 1.1); I.sparks(12, 0, 0, .6, 1., '#c8fbff')
@icon('forgeheart', '#ff9a3c', '#5a1c0a', 'fire')
def f(I):
    I.flame(0, -.8, .8, 1.75, amp=1., seed=5); I.glow(0, 0, .6, '#ff6a1e', 1.1); o = I.obj((4, -12, 0), (0, -.04, 0), 1.02); heart(o.part('ember', '#ff7a14', em=.9, disp=('ridge', .035, 3)), .92, (0, .02, 0)); heart(o.part('glow', '#ffd060', em=-1.2), .5, (0, .04, .16))
    r = o.part('iron', '#4a4448', k=.02); b = o.part('gold', '#d89a3a')
    for y, w, e in ((.5, .62, .2), (.2, .76, .17), (-.1, .74, .17), (-.4, .58, .2)):
        for q in (-1, 1): r.tube([(q * .1, y + .16, -.45, .07), (q * w * .8, y + .15, -.3, .078), (q * w, y + .05, .06, .078), (q * w * .72, y - .06, .4, .075), (q * e, y - .1, .52, .06)]); b.sphere((q * w * .98, y + .04, .14), .055); b.sphere((q * e, y - .1, .53), .075)
    I.glow(0, .02, .3, '#ffb040', .55, 'front'); I.flame(0, .3, .34, .72, amp=.6, on='front', seed=9); I.sparks(22, 0, .2, .3, 1., '#ffd080', .026)
@icon('anvilofages', '#7df3ff', '#1e3356', 'storm')
def f(I):
    I.glow(0, .5, .8, '#58c0ff', 1.); I.flame(.02, -.1, .95, 1.5, ('#f0ffff', '#4ac0ff', '#1a4ad0'), 1.25, seed=3, tongues=5); [I.stroke([(x, 1.15), (x * .92, .1)], w, c, a, .3, 'back', False) for x, w, c, a in ((-.7, .03, '#a8ecff', 1.), (-.32, .05, '#d8faff', 1.), (.3, .045, '#d8faff', 1.1), (.66, .03, '#a8ecff', 1.))]
    g = mask([(-1.2, -.72), (-.95, -.6), (-.78, -.7), (-.6, -.52), (-.42, -.74), (-.2, -.8), (.2, -.8), (.42, -.7), (.6, -.5), (.78, -.68), (.98, -.58), (1.2, -.74), (1.2, -1.2), (-1.2, -1.2)], 1.2); under(I, g, '#0c1626'); I.glow(0, -.82, .5, '#ffb050', 1.7, 'back', 1.7, .3); I.rays(0, -.85, 20, .1, 1.1, '#ffc878', .7)
    o = I.obj((-14, 20, -7), (.06, .12, .1), 1.02); anvil(o); e = o.part('glow', '#8ff6ff', em=-.7); [carve(e, n, (x, .37, .305), .11, .02) for n, x in (('glass', -.22), ('forge', .12), ('peak', .46))]; carve(e, 'forge', (0, -.13, .235), .17, .026)
    I.slash(.02, .1, .98, 205, 335, .4, '#ffc070', 1.25, 'front'); I.ring(0, -.84, .62, .035, '#ffe0a8', 1.2, 'front', .2); I.sparks(26, 0, -.3, .4, 1.1, '#ffdc9a', .028); I.star(-.62, .62, .2, '#ffffff', .9)
