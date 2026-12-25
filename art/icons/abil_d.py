"""Ability icons: Maelis, Seraphine, Korrigan, Tarvek."""
from kit import icon
import props as P, numpy as np
from kit import X, Y, C, noise, ss, rotm

def cam(o, elev=0, yaw=0, roll=0):
    o.R = rotm((0, 0, roll)) @ rotm((elev, 0, 0)) @ rotm((0, yaw, 0)); return o
def disc(I, x, y, r, col='#000000', on='front', sq=1., tilt=0, soft=.02):
    """opaque painted disc (on the light layer above the sculptures)"""
    t = np.radians(tilt); u = (X - x) * np.cos(t) + (Y - y) * np.sin(t); v = -(X - x) * np.sin(t) + (Y - y) * np.cos(t)
    a = ss(r + soft, r - soft, np.hypot(u, v / sq))[..., None]; I.fc = I.fc * (1 - a) + C(col) * a; I.fa = I.fa * (1 - a) + a; I.front *= 1 - a

# =============================================================== MAELIS
@icon('riftbolt', '#9d6df0', '#241446', 'void')
def f(I):
    I.stroke([(-1.1, -1.05), (-.5, -.35), (-.55, -.3), (.05, .1)], .2, '#6a34c8', 1.2, 0, 'back'); I.bolt(-1.0, -.95, .1, .12, .035, '#6de0e8', 1.6, .18, 3, 'back', 2); I.glow(.25, .28, .55, '#6de0e8', 1.0)
    o = I.obj((12, 25, -45), (.16, .18, 0), 1.0); p = o.part('crystal', '#b48cff', em=.6)
    p.extrude([(0, .98), (.3, .2), (.16, .08), (.36, -.34), (.04, -.2), (-.08, -.72), (-.16, -.2), (-.34, -.28), (-.2, .24)], .16, bevel=.6, ridge=.06)
    o.part('void', '#0c0418').extrude([(0, .55), (.1, .1), (.02, -.12), (-.1, .12)], .06, at=(0, 0, .19))
    I.ring(.18, .2, .7, .022, '#6de0e8', 1.1, 'front', .45, 45); I.star(.7, .72, .3, '#e8fcff', 1.4); I.sparks(14, .1, .1, .45, 1., '#6de0e8')

@icon('collapsingstar', '#6de0e8', '#10303c', 'void')
def f(I):
    for i in range(10):
        a = np.radians(i * 36 + 8); c, s = np.cos(a), np.sin(a); a2 = a + .5
        I.stroke([(np.cos(a2) * 1.15, np.sin(a2) * 1.15), (np.cos(a + .22) * .72, np.sin(a + .22) * .72), (c * .36, s * .36)], .06, '#6de0e8', 1.2, .4, 'back', taper=(1, 0))
    I.glow(0, 0, .5, '#6de0e8', 1.3); o = I.obj((14, 24, 10), (0, 0, 0), .9); p = o.part('crystal', '#d8ffff', em=1.1); p.sphere((0, 0, 0), .24)
    for d in ((1, 0, 0), (-1, 0, 0), (0, 1, 0), (0, -1, 0)): p.capsule((0, 0, 0), tuple(np.array(d) * .66), .15, .008)
    I.ring(0, 0, .5, .025, '#ffffff', 1.0, 'front'); I.star(0, 0, .55, '#e8ffff', 1.3); I.sparks(14, 0, 0, .5, .95, '#bff8ff')

@icon('gravitywell', '#9d6df0', '#1c1238', 'void')
def f(I):
    for i, (r, y) in enumerate([(.98, .28), (.76, .04), (.54, -.2), (.34, -.42), (.17, -.62)]):
        I.ring(0, y, r, .03, '#b48cff' if i % 2 == 0 else '#7a50d8', 1.3, 'back', .42)
    for k in range(10):
        a = np.radians(k * 36 + 10); c, s = np.cos(a), np.sin(a)
        I.stroke([(c * .98, .28 + s * .41), (c * .55, -.18 + s * .23), (c * .2, -.55 + s * .08), (0, -.8)], .016, '#9d6df0', 1.0, .3, 'back')
    I.glow(0, -.66, .24, '#e8d8ff', 1.4)
    for i, (x, y, r, sc) in enumerate([(-.5, .58, .26, 1), (.44, .7, .19, 1), (.2, .12, .15, 1)]):
        o = I.obj((20 * i, 30, 15 * i), (x, y, 0), sc); P.rock(o, r, '#8a78a8', i + 3); I.stroke([(x * 1.35, y + .42), (x, y + r)], .045, '#d8c8ff', .9, taper=(1, 0))
    I.sparks(14, 0, -.1, .2, .9, '#c8a8ff')

@icon('astralecho', '#cfc4e8', '#1c3a52', 'night')
def f(I):
    def mage(o, robe, trim, face, star):
        h = o.part('leather', robe); h.tube([(0, .72, -.1, .04), (0, .46, -.02, .3), (0, .16, 0, .4), (0, -.14, 0, .3)]); h.ellipsoid((0, .2, .34), (.25, .3, .2), op='sub', k=.02)
        h.tube([(0, -.16, 0, .22), (0, -.5, 0, .48), (0, -.85, 0, .6)], flat=1)
        o.part('void', face).ellipsoid((0, .2, .14), (.25, .31, .2)); t = o.part('gold', trim); t.torus((0, .2, .3), .27, .04, ry=1.2, rot=(90, 0, 0))
        o.part('glow', star, em=2.4).sphere((0, .22, .36), .065)
    I.ring(.02, .05, .92, .02, '#6de0e8', .8); I.glow(-.35, .2, .55, '#6de0e8', 1.2)
    mage(I.obj((0, 14, 9), (-.4, .12, -.5), .9), '#5fc8d8', '#c8ffff', '#104858', '#ffffff')
    mage(I.obj((0, -14, -6), (.26, -.1, .3), 1.0), '#4a3478', '#d8cff0', '#06030e', '#cfc4ff')
    I.star(.26, .12, .3, '#e8e0ff', 1.2); I.star(-.4, .16, .24, '#dffcff', 1.2); I.sparks(12, 0, 0, .55, 1., '#cfc4e8')

@icon('voidsight', '#6de0e8', '#2d2150', 'void')
def f(I):
    I.rays(0, 0, 20, .45, 1.4, '#6de0e8', .8)
    o = I.obj((0, 0, 0), (0, 0, 0), 1.0)
    o.part('bone', '#e4f4f8').extrude([(-.9, 0), (-.5, .34), (0, .48), (.5, .34), (.9, 0), (.5, -.34), (0, -.48), (-.5, -.34)], .08, bevel=.5, curve=40)
    for s in (-1, 1):
        o.part('gold', '#5a3c9a').tube([(-.98, 0, .1, .03), (-.55, s * .42, .12, .1), (0, s * .58, .12, .12), (.55, s * .42, .12, .1), (.98, 0, .1, .03)])
    q = I.obj((0, 0, 0), (0, 0, .2), 1); q.part('crystal', '#20c8e0', em=.9).ellipsoid((0, 0, 0), (.4, .4, .12)); q.part('void', '#02040a').ellipsoid((0, 0, .1), (.13, .33, .08))
    I.ring(0, 0, .4, .03, '#e8ffff', 1.0, 'front'); I.star(-.16, .17, .2, '#ffffff', 1.4)
    for a in (90, -90, 60, 120): c, s = np.cos(np.radians(a)), np.sin(np.radians(a)); I.stroke([(c * .68, s * .68), (c * (1.05 if abs(a) == 90 else .9), s * (1.05 if abs(a) == 90 else .9))], .04, '#9d6df0', 1.6, taper=(0, 1))

@icon('eventhorizon', '#9d6df0', '#1a1430', 'void')
def f(I):
    I.rays(0, 0, 26, .5, 1.6, '#c8a8ff', .7); I.swirl(0, 0, 1.45, 4, 1.4, '#8a4cf0', 1.1); I.glow(0, 0, .65, '#d060ff', 1.3)
    I.ring(0, 0, .6, .09, '#f0d8ff', 1.5, 'front')
    for r, w, c in ((1.0, .085, '#8a44e8'), (.82, .06, '#e070ff'), (.68, .035, '#fff0ff')): I.ring(0, 0, r, w, c, 1.4, 'front', .3, -22)
    disc(I, 0, 0, .5, '#000000'); I.ring(0, 0, .52, .026, '#ffe8ff', 1.5, 'front')
    t = np.radians(-22)
    for r, w, c in ((1.0, .085, '#8a44e8'), (.82, .06, '#e070ff'), (.68, .035, '#fff0ff')):
        pts = [(r * np.cos(a) * np.cos(t) - .3 * r * np.sin(a) * np.sin(t), r * np.cos(a) * np.sin(t) + .3 * r * np.sin(a) * np.cos(t)) for a in np.radians(np.linspace(180, 360, 24))]
        I.stroke(pts, w, c, 1.3, .5, 'front', taper=(.3, .3))
    I.star(-.72, .3, .36, '#ffffff', 1.4); I.sparks(30, 0, 0, .65, 1.15, '#d8b0ff', .028, streak=3.5)

# =============================================================== SERAPHINE
@icon('aurumlance', '#fff3c4', '#7a4a10')
def f(I):
    I.stroke([(-1.1, -1.1), (.4, .4)], .24, '#ffb830', .9, .1, 'back')
    for r, x in ((.34, -.5), (.26, -.16)): I.ring(x, x, r, .035, '#fff3c4', 1.3, 'back', .34, -45)
    o = I.obj((0, 30, -45), (.04, .04, 0), 1.02); o.part('gold', '#e8b040').capsule((0, -1.3, 0), (0, .3, 0), .06, .065)
    h = o.part('crystal', '#fff0b0', em=.8); h.extrude([(0, 1.12), (.27, .5), (.09, .27), (-.09, .27), (-.27, .5)], .09, bevel=.6, ridge=.04)
    g = o.part('gold', '#ffcc55')
    for s in (-1, 1): g.tube([(0, .24, 0, .07), (s * .28, .3, 0, .055), (s * .38, .58, 0, .01)])
    g.sphere((0, .2, 0), .11)
    I.star(.74, .74, .36, '#ffffff', 1.3); I.sparks(14, 0, 0, .3, 1., '#fff3c4')

@icon('censerburst', '#fff3c4', '#5a2a10', 'fire')
def f(I):
    I.glow(0, -.2, .75, '#ffb040', 1.2); I.rays(0, -.2, 14, .4, 1.4, '#fff3c4', .9)
    for i, (x, y, r) in enumerate([(-.62, .2, .36), (.62, .16, .36), (-.66, -.5, .3), (.68, -.52, .3), (.1, .62, .3)]): I.smoke(x, y, r, '#f0e4c8', .95, seed=i, f=3)
    o = I.obj((16, 0, -14), (0, -.24, .2), 1.08); g = o.part('gold', '#d8962c')
    g.revolve([(0, -.62), (.3, -.62), (.26, -.52), (.1, -.45), (.34, -.34), (.46, -.1), (.47, 0), (0, 0)]); g.torus((0, 0, 0), .46, .055)
    d = o.part('gold', '#e8b040'); d.revolve([(0, .14), (.44, .14), (.38, .34), (.2, .48), (.06, .52), (.06, .62), (0, .62)]); d.torus((0, .14, 0), .43, .045)
    for a in range(0, 360, 60): d.ellipsoid((np.sin(np.radians(a)) * .38, .3, np.cos(np.radians(a)) * .38), (.065, .09, .065), op='sub')
    d.torus((0, .7, 0), .09, .03, rot=(90, 0, 0))
    o.part('ember', '#ff9a30', em=2.6).sphere((0, .08, 0), .36)
    c = I.obj((0, 0, 0), (0, 0, 0), 1); P.chain(c, [(.16, .5, .2), (.3, .66, .2), (.46, .8, .2), (.64, .92, .2), (.84, 1.02, .2)], .075, .028, '#e8b040', 'gold')
    I.sparks(20, 0, -.1, .5, 1.05, '#ffd070', .03)

@icon('choirchains', '#e3b341', '#3a2c50', 'stone')
def f(I):
    I.glow(0, .2, .8, '#ffd870', .7)
    for r in (.55, .85, 1.15): I.ring(0, .5, r, .02, '#f2ead8', .7)
    o = I.obj((6, 0, 0), (0, 0, 0), 1); p = o.part('gold', '#d8a840'); d = o.part('void', '#140a04')
    for x, h in ((-.68, .25), (-.34, .6), (0, .92), (.34, .6), (.68, .25)):
        p.cyl((x, (h - .9) / 2, 0), .15, (h + .9) / 2); p.torus((x, h, 0), .15, .035); d.ellipsoid((x, -.55, .14), (.085, .06, .04))
    c = I.obj((0, 0, 0), (0, 0, .42), 1)
    for y0, y1 in ((.32, -.5), (-.52, .3)):
        P.chain(c, [(x, y0 + (y1 - y0) * (x + 1) / 2 - .12 * (1 - x * x), 0) for x in np.linspace(-1.05, 1.05, 8)], .16, .058, '#9aa6c0')
    I.star(0, -.22, .24, '#fff3c4', 1.2); I.sparks(12, 0, .4, .3, .9, '#f2ead8')

@icon('sanctified', '#fff3c4', '#1c4478', 'night')
def f(I):
    I.glow(0, -.45, .8, '#4a9aff', 1.1, sy=.5)
    for r, w, c in ((.98, .045, '#7db8ff'), (.76, .024, '#fff3c4'), (.42, .03, '#fff3c4')): I.ring(0, -.48, r, w, c, 1.4, 'back', .42)
    for k in range(8):
        a = np.radians(k * 45 + 22); c, s = np.cos(a), np.sin(a); I.stroke([(c * .44, -.48 + s * .185), (c * .96, -.48 + s * .4)], .02, '#bfe0ff', 1.3, on='back')
    I.stroke([(0, -.5), (0, 1.15)], .27, '#ffe8a0', .7, .1, 'back')
    o = I.obj((8, 22, 0), (0, .14, 0), 1.0); g = o.part('gold', '#ffd060')
    g.box((0, 0, 0), (.11, .62, .09), rnd=.04); g.box((0, .2, 0), (.42, .11, .09), rnd=.04)
    for x, y in ((0, .65), (-.45, .2), (.45, .2)): g.sphere((x, y, 0), .14)
    g.torus((0, .2, 0), .29, .04, rot=(90, 0, 0)); o.part('crystal', '#8ac8ff', em=1.6).sphere((0, .2, .12), .1)
    I.star(0, .34, .34, '#ffffff', 1.0); I.sparks(18, 0, -.2, .2, .9, '#cfe8ff', streak=1)

@icon('benediction', '#fff3c4', '#8a6420')
def f(I):
    I.glow(0, .1, .8, '#ffe8a0', .9); I.ring(0, 0, .93, .05, '#fff3c4', 1.2); I.ring(0, 0, .8, .016, '#ffd860', 1.0)
    o = I.obj((10, 0, 0), (0, -.08, 0), 1.0); w = o.part('feather', '#fff6e0')
    for s in (-1, 1):
        for i, (a, L) in enumerate([(52, .92), (76, .86), (100, .72), (124, .56)]):
            r = np.radians(a); w.tube([(s * .2, -.05 - i * .04, -.1 - i * .02, .07), (s * (.2 + np.sin(r) * L * .55), np.cos(r) * L * .7 + .04, -.12, .12), (s * (.2 + np.sin(r) * L * .8), np.cos(r) * L + .04, -.12, .015)], flat=.4)
    q = I.obj((8, 0, 0), (0, -.1, .3), 1)
    g = q.part('gold', '#ffc848', k=.05)
    for s in (-1, 1): g.capsule((s * .19, .13, 0), (0, -.42, 0), .25, .03, fz=.7, k=.04)
    q.part('glow', '#ffffff', em=1.4).box((0, .03, .2), (.045, .19, .03), rnd=.02); q.part('glow', '#ffffff', em=1.4).box((0, .08, .2), (.15, .045, .03), rnd=.02)
    I.ring(0, .7, .3, .045, '#fff8d0', 1.6, 'front', .32); I.sparks(14, 0, 0, .5, .95, '#fff3c4', streak=1)

@icon('litany', '#e3b341', '#7a2410', 'fire')
def f(I):
    I.flame(0, -1.0, .85, 1.5, ('#ffe080', '#e8701c', '#8a1a0a'), 1.0, seed=3)
    o = I.obj((0, 14, 0), (.06, 0, 0), 1.0); g = o.part('gold', '#ffd468')
    for x, y in ((-.42, -.56), (.42, -.36)):
        g.ellipsoid((x, y, 0), (.3, .22, .18), rot=(0, 0, 24)); g.box((x + .23, y + .55, 0), (.06, .55, .06), rnd=.02)
    for dy in (0, -.28): g.extrude([(-.25, .54 + dy), (.71, .76 + dy), (.71, .6 + dy), (-.25, .38 + dy)], .08, bevel=.2)
    for i, y in enumerate((.45, .1, -.3, -.66)):
        I.stroke([(-1.12, y - .2), (-.72, y - .06)], .035, '#fff3c4', 1.3, taper=(1, 0), on='back')
    I.star(.66, .8, .3, '#ffffff', 1.3); I.sparks(16, 0, 0, .55, 1., '#ffd070')

@icon('judgement', '#fff3c4', '#3a2a6a', 'storm')
def f(I):
    I.rays(0, 1.15, 18, .1, 2.2, '#ffe8a0', .8)
    for x, w, b in ((-.78, .09, -.34), (-.4, .12, -.55), (0, .2, -.72), (.4, .12, -.55), (.78, .09, -.34)):
        I.stroke([(x, 1.2), (x, b)], w * 1.25, '#e8a020', 1.1, .1, 'back'); I.stroke([(x, 1.2), (x, b)], w * .5, '#fff8e0', 1.3, .6, 'back')
        I.ring(x, b, w * 1.7, .03, '#fff3c4', 1.6, 'front', .34); I.glow(x, b, w, '#fff3c4', 1.0, 'front', 1, .5)
    o = I.obj((12, 0, 0), (0, .54, 0), 1.0); w = o.part('gold', '#e8b848')
    for s in (-1, 1):
        for i, (a, L) in enumerate([(62, .9), (86, .82), (108, .66)]):
            r = np.radians(a); w.tube([(s * .1, -i * .06, 0, .06), (s * (.1 + np.sin(r) * L * .55), np.cos(r) * L * .6 + .06 - i * .03, 0, .1), (s * (.1 + np.sin(r) * L), np.cos(r) * L, 0, .012)], flat=.5)
    w.torus((0, .1, .1), .23, .055, rot=(90, 0, 0)); o.part('crystal', '#ffffff', em=1.5).sphere((0, .1, .1), .11)
    d = I.obj((0, 0, 0), (0, -.97, .3), 1); [P.rock(d, r, '#3a3048', i, (x, 0, 0)) for i, (x, r) in enumerate([(-.75, .22), (-.28, .2), (.24, .23), (.72, .2)])]
    I.sparks(24, 0, -.55, .1, .9, '#ffe8a0', .028)

# =============================================================== KORRIGAN
def knife(o, L=1.3, w=.13, blade='#a89a88', rust='#8a4a22'):
    p = o.part('steel', blade); p.extrude([(-w * .7, -.1), (-w, L * .28), (-w * .5, L * .34), (-w * 1.05, L * .42), (0, L * .72), (w * .85, L * .45), (w * 1.1, L * .15), (w * .7, -.1)], .05, bevel=.5, ridge=.012)
    r = o.part('stone', rust); [r.ellipsoid((x, y, .035), (a, b, .022)) for x, y, a, b in ((-.03, .08, .08, .12), (.07, L * .34, .04, .08), (-.04, L * .5, .035, .05))]
    o.part('bone', '#d8c8a0').capsule((-w * 1.4, -.12, 0), (w * 1.4, -.12, 0), .05, .05); o.part('leather', '#4a3420').capsule((0, -.15, 0), (0, -.46, 0), .065, .07, disp=('rings', .014, 14))

@icon('festeringfan', '#b8e35c', '#2c3a18', 'smoke')
def f(I):
    I.glow(0, .1, .8, '#9ad020', 1.0)
    I.slash(0, -.6, 1.3, 140, 40, .34, '#b8e35c', 1.1, 'back')
    for a, z in ((48, 0), (-48, .05), (0, .15)):
        r = np.radians(a); o = I.obj((0, 0, a), (-np.sin(r) * .5, -.66 + np.cos(r) * .5, z), 1.06); knife(o, 1.28, .14)
        for d in (1.45,): x, y = -np.sin(r) * d, -.66 + np.cos(r) * d; I.glow(x, y, .09, '#d8ff60', 1.3, 'front'); I.stroke([(x, y - .08), (x + .015, y - .27)], .035, '#b8f030', 1.4, taper=(0, .6))
    I.sparks(14, 0, .1, .4, 1., '#c8f060', streak=1)

@icon('gutterlunge', '#9acd32', '#2a2a20', 'night')
def f(I):
    for d, w in ((-.34, .05), (0, .1), (.34, .05)): I.stroke([(-1.15 - d * .5, -1.15 + d * .5), (-.1 - d, -.1 + d)], w, '#9acd32', 1.0, .2, 'back', taper=(1, 0))
    o = I.obj((14, 28, -52), (-.08, -.08, 0), 1.45); knife(o, 1.25, .17, '#c8c4b0')
    I.slash(.1, .1, .82, 120, -35, .3, '#ff2a18', 1.7, 'front'); I.star(.66, .62, .32, '#fff0d0', 1.2)
    for x, y, r in ((.82, .05, .07), (.7, -.3, .05), (.9, -.14, .035)): disc(I, x, y, r, '#d81808', sq=1.5, tilt=35)
    I.sparks(12, .5, .4, .1, .55, '#ff6040')

def rat(o, fur='#8a7a5d', skin='#d88a80', eye='#ff2a10'):
    """side view, facing +x, about 1.3 long"""
    p = o.part('hair', fur, k=.12); p.ellipsoid((-.1, 0, 0), (.42, .3, .26)); p.ellipsoid((-.28, -.02, 0), (.3, .32, .28)); p.capsule((.14, .06, 0), (.62, -.1, 0), .22, .05)
    s = o.part('flesh', skin)
    for z in (-.14, .14): s.torus((.2, .3, z), .1, .045, rot=(90, 20 if z > 0 else -20, 0)); s.capsule((.14, -.22, z), (.3, -.34, z), .05, .035); s.capsule((-.32, -.24, z), (-.14, -.36, z), .07, .04)
    s.sphere((.65, -.11, 0), .055); s.tube([(-.52, -.14, 0, .075), (-.82, -.24, 0, .055), (-.94, .02, 0, .038), (-.8, .24, 0, .012)])
    e = o.part('glow', eye, em=2.6); [e.sphere((.38, .09, z), .055) for z in (-.15, .15)]
    o.part('bone', '#fff0b0').box((.56, -.2, 0), (.03, .06, .05), rnd=.012)

@icon('ratswarm', '#c8b080', '#3d4a2a', 'smoke')
def f(I):
    I.glow(0, .05, .9, '#a8b060', 1.0)
    for x, y, z, sc, yaw, roll, fur in ((-.3, .52, -.3, .6, -10, -8, '#5a5040'), (.46, .3, -.2, .62, 205, -14, '#6a5a48'), (-.28, -.02, .1, .82, 18, -6, '#a08c68'), (.3, -.52, .4, .88, 190, 10, '#8a7458')):
        o = I.obj((8, yaw, roll), (x, y, z), sc); rat(o, fur)
    I.sparks(12, 0, -.5, .2, .9, '#d8c890', streak=1)

@icon('chokingsmog', '#9ab87a', '#3d4a2a', 'smoke')
def f(I):
    I.glow(0, .25, .8, '#c8e070', .9)
    for i, (x, y, r) in enumerate([(0, .42, .66), (-.55, .2, .42), (.55, .26, .42), (-.3, -.1, .34), (.36, -.06, .32)]): I.smoke(x, y, r, '#9ab060', .97, seed=i, f=2.6)
    for s in (-1, 1): disc(I, s * .26, .46, .15, '#10180a', sq=.8, tilt=s * 28, soft=.05); I.glow(s * .25, .44, .055, '#e8ff60', 1.5, 'front')
    disc(I, 0, .1, .14, '#10180a', sq=1.5, soft=.06)
    o = I.obj((0, 0, 118), (-.34, -.56, .5), .9); g = o.part('crystal', '#3a8a4a', em=.35); g.sphere((0, -.1, 0), .36); g.cyl((0, .34, 0), .13, .18)
    o.part('gold', '#8a7040').torus((0, .5, 0), .15, .045); o.part('void', '#081004').sphere((0, .53, 0), .1)
    I.glow(-.46, -.56, .07, '#ffffff', 1.0, 'front'); I.sparks(10, 0, .1, .4, .9, '#d8f090', streak=1)

@icon('verminskin', '#b8e35c', '#2a2a20', 'night')
def f(I):
    I.glow(.15, 0, .7, '#b8e35c', 1.0)
    for i, y in enumerate((.56, .24, -.1, -.44, -.72)): I.stroke([(-1.15, y), (-.2 - .1 * (i % 2), y)], .045 + .02 * (i % 2), '#b8e35c', 1.1, .3, 'back', taper=(1, 0))
    o = I.obj((8, -12, -6), (.18, -.06, 0), 1.08); p = o.part('hair', '#6a6048', k=.1)
    p.ellipsoid((0, .08, 0), (.45, .42, .36)); p.capsule((0, -.05, .15), (0, -.55, .42), .3, .08)
    e = o.part('hair', '#6a6048'); s_ = o.part('flesh', '#c87870')
    for s in (-1, 1):
        e.ellipsoid((s * .46, .5, -.05), (.27, .3, .09)); s_.ellipsoid((s * .46, .5, .03), (.17, .2, .05))
        o.part('glow', '#d8ff40', em=2.6).ellipsoid((s * .2, .08, .34), (.11, .065, .07), rot=(0, 0, s * 24))
        for dy in (-.06, .06): o.part('bone', '#e8e0c8').tube([(s * .1, -.4, .46, .016), (s * .5, -.38 + dy, .46, .012), (s * .82, -.46 + dy * 2.5, .4, .004)])
    s_.sphere((0, -.56, .46), .09); o.part('bone', '#fff0b0').box((0, -.7, .42), (.075, .09, .03), rnd=.02)
    I.sparks(12, -.4, 0, .2, .8, '#d8ff80')

@icon('thousandteeth', '#d8e890', '#3d4a2a')
def f(I):
    I.rays(0, .25, 22, .3, 1.6, '#b8e35c', 1.0); I.glow(0, .3, .65, '#d8ff70', 1.0)
    g_ = np.random.default_rng(5)
    for i, (x, y, sc, yaw) in enumerate([(-.66, -.42, .48, 0), (.66, -.42, .48, 180), (-.38, -.68, .54, 15), (.42, -.68, .54, 165), (0, -.76, .56, -30)]):
        rat(I.obj((10, yaw, 0), (x, y, .1 * i), sc), ('#6a5c44', '#8a7a5d', '#54483a')[i % 3])
    o = I.obj((18, 0, 0), (0, .2, .2), 1.0); b = o.part('gold', '#c89430'); b.revolve([(.54, -.22), (.62, -.22), (.62, 0), (.54, 0)], rnd=.012); b.torus((0, -.2, 0), .6, .055)
    t = o.part('bone', '#fff4d0')
    for i in range(9):
        a = np.radians(i * 40); s, c = np.sin(a), np.cos(a); h = (.76, .5, .64, .42, .56, .56, .42, .64, .5)[i]
        t.tube([(s * .57, -.04, c * .57, .115), (s * .66, h * .55, c * .66, .075), (s * .6, h, c * .6, .006)])
    o.part('glow', '#ff2a10', em=2.4).ellipsoid((0, -.1, .63), (.09, .08, .05))
    for x, y in ((-.92, .02), (.9, .08), (-.86, -.82), (.88, -.82), (-.8, .5), (.82, .56), (.12, -.94)):
        for s in (-1, 1): I.glow(x + s * .045, y, .03, '#ff3018', 2.0, 'front')
    I.sparks(20, 0, .3, .55, 1.1, '#e8ffa0')

# =============================================================== TARVEK
def base(o, col='#6a6458', y=-.82, r=.55):
    s = o.part('stone', col); s.cyl((0, y, 0), r, .12); s.cyl((0, y + .16, 0), r * .74, .07)

@icon('ballista', '#ffcf5b', '#4a4a3a', 'sky')
def f(I):
    I.glow(.3, .4, .55, '#ffcf5b', .9)
    o = cam(I.obj((0, 0, 0), (0, 0, 0), 1.0), 8, 20, 0); base(o)
    w = o.part('wood', '#8a5a30'); [w.capsule((s * .34, -.7, z * .3), (s * .1, -.05, z * .08), .085, .065) for s in (-1, 1) for z in (-1, 1)]; w.box((0, -.4, 0), (.3, .045, .3))
    q = I.obj((0, 0, -40), (.04, .14, .5), 1.0); s = q.part('wood', '#a86c34'); s.box((0, -.05, 0), (.09, .6, .08), rnd=.03)
    m = q.part('steel', '#8a909c')
    for k in (-1, 1): m.tube([(0, .42, 0, .1), (k * .42, .36, 0, .08), (k * .76, .08, 0, .045)]); q.part('bone', '#fff0c8').capsule((k * .76, .08, .03), (0, -.45, .12), .022, .022)
    q.part('gold', '#ffc048').capsule((0, -.5, .16), (0, .72, .16), .04, .04); q.part('gold', '#ffe080', em=.6).extrude([(0, 1.08), (-.17, .68), (0, .76), (.17, .68)], .06, at=(0, 0, .16), bevel=.5, ridge=.02)
    I.star(.72, .84, .22, '#fff3c4', 1.2)

@icon('splinter', '#ffe09a', '#5a3420', 'burst')
def f(I):
    o = cam(I.obj((0, 0, 0), (-.3, 0, 0), 1.0), 8, 15, 0); base(o, '#5a564c', r=.46); w = o.part('wood', '#7a4a28'); w.cyl((0, -.42, 0), .2, .3); o.part('gold', '#c8902c').torus((0, -.2, 0), .23, .05)
    q = cam(I.obj((0, 0, 0), (-.24, -.02, .3), 1.0), 0, 0, -58)
    d = q.part('wood', '#a8703a'); t = q.part('steel', '#6a707c')
    for x, z in ((-.24, 0), (0, .16), (.24, 0)):
        d.cyl((x, .14, z), .12, .34); t.torus((x, .48, z), .12, .04); q.part('void', '#100804').ellipsoid((x, .49, z), (.085, .03, .085))
    t.box((0, .0, 0), (.4, .07, .24), rnd=.03); o2 = q.part('gold', '#e0a838'); o2.sphere((0, -.3, 0), .2)
    for x, y, a in ((.3, .66, -68), (.66, .5, -84), (.74, .14, -104), (.0, .82, -46), (.58, .8, -60), (.86, -.18, -112)):
        s = I.obj((0, 0, a), (x, y, .4), 1.0); s.part('bone', '#fff0c0', em=.35).extrude([(0, .17), (-.055, -.02), (0, -.17), (.055, -.02)], .035, bevel=.5, ridge=.01)
        r = np.radians(a); I.stroke([(x + np.sin(r) * .34, y - np.cos(r) * .34), (x + np.sin(r) * .14, y - np.cos(r) * .14)], .022, '#ffe09a', 1.2, taper=(1, 0), on='back')

@icon('frostpylon', '#a8e0ff', '#2a4a6a', 'night')
def f(I):
    I.glow(0, .15, .65, '#a8e0ff', 1.1); I.ring(0, -.66, .98, .04, '#a8e0ff', 1.3, 'back', .34)
    o = cam(I.obj((0, 0, 0), (0, 0, 0), 1.0), 10, 25, 0); base(o, '#4a5a70', r=.48)
    c = o.part('crystal', '#8ad4ff', em=.55); c.cone((0, .42, 0), .27, .008, .5); c.cone((0, -.34, 0), .1, .27, .26)
    for s in (-1, 1): c.tube([(s * .3, -.62, 0, .12), (s * .52, -.24, 0, .08), (s * .64, .18, 0, .006)])
    for i, a in enumerate((90, 30, 150)):
        r = np.radians(a); v = np.array([np.cos(r), np.sin(r)])
        for s in (-1, 1):
            p = np.array([.62, .5]); q = p + s * v * .25; I.stroke([tuple(p), tuple(q)], .026, '#ffffff', 1.4, curve=False)
    I.star(0, .9, .26, '#ffffff', 1.3); I.sparks(24, 0, 0, .4, 1.05, '#e8f8ff', .025, streak=1)

@icon('tarpylon', '#ffd860', '#8a6a18', 'sky')
def f(I):
    I.glow(0, .1, 1.0, '#e8b830', 1.1)
    for i, (x, y, r) in enumerate([(-.28, .7, .2), (.1, .86, .18)]): I.smoke(x, y, r, '#4a3a18', .8, seed=i)
    o = cam(I.obj((0, 0, 0), (0, 0, 0), 1.0), 20, 0, 0)
    s = o.part('stone', '#5a4420'); [s.capsule((x * .34, 0, z), (x * .62, -.78, z), .1, .13) for x, z in ((-1, .2), (1, .2), (0, -.4))]
    k = o.part('steel', '#383430'); k.revolve([(0, -.34), (.34, -.28), (.56, -.04), (.6, .2), (.48, .42), (.56, .46), (.56, .52), (0, .52)], curve=20)
    o.part('gold', '#c89428').torus((0, .5, 0), .55, .075)
    t = o.part('void', '#120c02'); t.ellipsoid((0, .53, 0), (.47, .09, .47))
    for x, y, L in ((-.34, .48, .62), (.06, .46, .94), (.4, .48, .44)):
        t.tube([(x, y, .5, .1), (x * 1.04, y - L * .5, .6, .055), (x * 1.04, y - L, .58, .095)])
    t.ellipsoid((0, -.86, .2), (.8, .09, .4))
    for x, y in ((-.14, .62), (.2, .58)): o.part('crystal', '#6a4a10', em=.3).sphere((x, y, .1), .09)
    I.glow(-.36, .26, .05, '#fff0c0', 1.2, 'front'); I.glow(.02, -.46, .04, '#fff0c0', 1.2, 'front')

@icon('tempestcoil', '#7db8ff', '#2d2150', 'storm')
def f(I):
    I.glow(0, .48, .5, '#a8d0ff', 1.3)
    o = cam(I.obj((0, 0, 0), (0, 0, 0), 1.0), 12, 0, 0); base(o, '#4a4468', r=.5)
    o.part('wood', '#3a2c50').capsule((0, -.7, 0), (0, .2, 0), .13, .08); c = o.part('gold', '#d8843a')
    for i, y in enumerate((-.48, -.3, -.12, .06, .22)): c.torus((0, y, 0), .34 - i * .04, .065)
    o.part('steel', '#c8d8f0').sphere((0, .5, 0), .26); o.part('gold', '#d8843a').torus((0, .5, 0), .27, .035)
    for i, (x, y) in enumerate([(-.98, .72), (.98, .8), (-.86, -.2), (.9, -.14)]): I.bolt(np.sign(x) * .2, .5, x, y, .034, '#8ac4ff', 1.8, .2, 2, 'front', i + 1)
    I.star(0, .56, .36, '#ffffff', 1.0); I.sparks(12, 0, .5, .3, .7, '#cfe4ff')

@icon('flamebattery', '#ff7733', '#4a2a1a', 'fire')
def f(I):
    o = cam(I.obj((0, 0, 0), (-.16, -.06, 0), 1.0), 8, 0, 0); w = o.part('wood', '#6a3c20'); w.box((0, -.58, 0), (.54, .2, .32), rnd=.06); g = o.part('gold', '#b8742c'); g.box((0, -.42, 0), (.57, .045, .34))
    m = o.part('steel', '#5a5450'); [m.torus((s * .46, -.72, .34), .17, .07, rot=(90, 0, 0)) for s in (-1, 1)]
    for x, a, y in ((-.34, 16, -.14), (.3, -44, -.18), (-.02, -18, .0)):
        q = I.obj((14, 0, a), (x - .12, y, .4 if y == 0 else .2), 1.0); p = q.part('steel', '#6a605a'); p.cone((0, 0, 0), .2, .15, .36)
        q.part('gold', '#d88a30').torus((0, .36, 0), .17, .055); q.part('ember', '#ffb040', em=2.2).ellipsoid((0, .38, 0), (.12, .06, .12))
    for i, (x, y, r) in enumerate([(.58, .64, .17), (.74, .18, .12), (.1, .82, .11)]):
        I.stroke([(x - r * 2.4, y - r * 2.1), (x, y)], r * .85, '#ff6a18', 1.3, .2, 'front', taper=(1, 0)); I.glow(x, y, r * .75, '#ffd060', 1.5, 'front')
    I.sparks(20, 0, .2, .4, 1.1, '#ffb050')

@icon('citadel', '#ffcf5b', '#8a3a14')
def f(I):
    I.rays(0, .15, 24, .3, 1.6, '#ffd870', 1.0); I.glow(0, .1, .8, '#ff8830', 1.0)
    o = cam(I.obj((0, 0, 0), (0, -.04, 0), 1.0), 10, 0, 0); s = o.part('stone', '#a89878'); r = o.part('gold', '#b84820'); d = o.part('void', '#180a04'); e = o.part('glow', '#ffc040', em=2)
    s.box((0, -.52, 0), (.62, .34, .3), rnd=.03); s.box((0, -.08, 0), (.34, .3, .26), rnd=.03)
    for x in (-.68, .68):
        s.cyl((x, -.36, .1), .2, .52); s.cyl((x, .18, .1), .25, .07); r.cone((x, .5, .1), .28, .008, .26); e.box((x, -.14, .31), (.04, .09, .02))
    for x in (-.45, -.15, .15, .45): s.box((x, -.14, .26), (.08, .09, .06))
    d.box((0, -.7, .3), (.15, .18, .03), rnd=.02); d.cyl((0, -.53, .29), .15, .03, rot=(90, 0, 0)); e.box((0, -.08, .28), (.05, .1, .02))
    s.box((0, .24, 0), (.42, .06, .32))
    q = I.obj((0, 0, -34), (.08, .46, .5), 1.0); m = q.part('steel', '#585460'); m.cone((0, .12, 0), .23, .17, .4); m.sphere((0, -.3, 0), .24)
    g = q.part('gold', '#ffc040'); g.torus((0, .52, 0), .19, .075); g.torus((0, .12, 0), .2, .045); g.torus((0, -.22, 0), .23, .045)
    q.part('ember', '#ffb040', em=2.4).ellipsoid((0, .56, 0), (.13, .05, .13))
    I.glow(.47, 1.0 - .2, .17, '#ffe890', 1.5, 'front'); I.star(.47, .84, .48, '#fff3c4', 1.4)
    I.sparks(26, .4, .75, .1, .75, '#ffd060', .03)
    for x in (-.68, .68): I.stroke([(x, .72), (x, .98)], .018, '#fff3c4', 1.0); I.stroke([(x, .94), (x + .18, .88), (x + .02, .84)], .04, '#ff4420', 1.2)
