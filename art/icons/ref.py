from kit import icon
import props as P, numpy as np
@icon('shieldbreaker', '#ffd86b', '#6a4a1c')
def f(I):
    I.rays(-.1, -.1, 16, .1, 1.3, amp=.5); o = I.obj((8, 24, -8), (.3, -.08, -.5), .86); P.shield(o, face='#5a2430', rim='#8a7a60', boss=None); g = o.part('void', '#120a08'); g.tube([(-.1, .75, .05, .05), (.05, .4, .06, .035), (-.12, .1, .07, .05), (.08, -.2, .06, .03), (-.02, -.6, .05, .04)])
    s = I.obj((0, -18, 42), (-.12, .02, .5), 1.02); P.sword(s, 1.75, .15); I.slash(.05, -.1, .82, 200, 60, .3, '#ffd86b', 1.5); I.sparks(16, .2, .1, .2, .8, '#ffe9a0')
@icon('magmamaul', '#ffb347', '#8a1f0a', 'fire')
def f(I):
    I.flame(0, -.95, .9, 1.7, seed=2, amp=.8); I.glow(0, -.75, .7, '#ff5e2b', 1.6)
    for sg in (-1, 1): a = I.obj((10, sg * 28, sg * 36), (sg * .2, .1, .1 * sg), .98); P.axe(a, 1.55, '#7a5048', wood='#2e1a14', trim='#b05a2a', size=1.05)
    r = I.obj((18, 0, 0), (0, -.86, .55)); [P.rock(r, .3, '#2c1c18', i, (x, y, z)) for i, (x, y, z) in enumerate([(-.62, 0, 0), (.6, .02, 0), (0, -.1, .2), (-.3, -.14, .35), (.35, -.12, .3)])]; I.glow(0, -.62, .42, '#ffb347', 1.3, 'front', 1.6, .5); I.sparks(18, 0, -.4, .3, 1.2, '#ffb347')
@icon('moonpiercer', '#c5a8ff', '#2a2350', 'night')
def f(I):
    I.glow(.32, .34, .5, '#dfe6ff', .9); I.ring(.32, .34, .42, .03, '#dfe6ff', .9); I.stroke([(-1.1, -1.05, 1.4), (-.3, -.28, 1), (.5, .5, .3)], .16, '#8a6fd1', .9, .2, 'back'); a = I.obj((0, 30, -45), (.02, .02, .3), 1.06); P.arrow(a, 2.0, '#d8d0ff', '#ffffff', '#8a6fd1', True, 1.7)
    I.stroke([(-.95, -.7), (.35, .55)], .018, '#dfe6ff', 1.2); I.stroke([(-.7, -.95), (.55, .35)], .018, '#c5a8ff', 1.2); I.star(.62, .62, .42, '#e6dcff', 1.7); I.sparks(12, .3, .3, .2, .9, '#c5a8ff')
@icon('nullcage', '#c98aff', '#2a0f4a', 'void')
def f(I):
    I.swirl(0, 0, 1.1, 3, 1.1, '#9d5cff', .7); b = I.obj((22, 38, 0), (0, 0, 0), .62); p = b.part('gold', '#6a4a8e'); W = .82
    for i in range(4):
        sx, sy = [(-1, -1), (1, -1), (1, 1), (-1, 1)][i]
        p.box((sx * W, 0, sy * W), (.06, W, .06), rnd=.02); p.box((0, sx * W, sy * W), (W, .06, .06), rnd=.02); p.box((sx * W, sy * W, 0), (.06, .06, W), rnd=.02)
    g = b.part('glow', '#d8a8ff', em=1.5); [g.sphere((x * W, y * W, z * W), .13) for x in (-1, 1) for y in (-1, 1) for z in (-1, 1)]; v = I.obj((0, 0, 0), (0, 0, 0), .36); v.part('void', '#08040e').sphere((0, 0, 0), 1); I.ring(0, 0, .4, .035, '#e0b8ff', 1.5, 'front'); I.ring(0, 0, .62, .02, '#c98aff', 1, 'front', .3, 20); I.sparks(10, 0, 0, .3, .9, '#c98aff')
@icon('stormfang', '#7db8ff', '#1c3462', 'storm')
def f(I):
    I.bolt(-.6, .98, .1, -.2, .04, '#7db8ff', on='back'); I.glow(.2, .2, .7, '#4a8ae8', .8); o = I.obj((0, -24, -38), (.02, .0, .1), 1.08); P.sword(o, 1.85, .17, '#9fc4ee', '#e3b341', '#22304a', '#7db8ff'); f_ = o.part('gold', '#e3b341')
    for s in (-1, 1): f_.tube([(s * .1, -.42, .03, .06), (s * .3, -.2, .03, .06), (s * .3, .06, .02, .02)])
    I.bolt(-.5, -.5, .72, .8, .026, '#a8d4ff', 1.5, .1, 4); I.star(.66, .74, .3, '#dff0ff', 1.3)
@icon('kingscrown', '#ffd86b', '#2c3a62')
def f(I):
    I.rays(0, .1, 18, .2, 1.3, '#8fb0ff', .5); I.glow(0, .1, .6, '#8fb0ff', .7); o = I.obj((20, 24, -4), (0, -.12, 0), .88); p = o.part('gold', '#d8a030'); p.revolve([(.7, -.34), (.78, -.34), (.78, -.08), (.7, -.08)], rnd=.012); p.torus((0, -.32, 0), .75, .055); p.torus((0, -.1, 0), .76, .04)
    for i in range(7):
        a = np.radians(i * 360 / 7); s, c = np.sin(a), np.cos(a); h = (.62, .42, .7, .3, .66, .5, .36)[i]; p.extrude([(-.2, 0), (-.1, h * .5), (0, h), (.1, h * .5), (.2, 0)], .035, at=(s * .75, -.08, c * .75), rot=(0, np.degrees(a), 0), bevel=.3, ridge=.02); p.sphere((s * .75, -.08 + h, c * .75), .065)
    g = o.part('crystal', '#6fa0ff', em=1.6); [g.ellipsoid((np.sin(a) * .8, -.21, np.cos(a) * .8), (.075, .1, .075)) for a in np.radians(np.arange(7) * 360 / 7 + 0)]; I.sparks(12, 0, .5, .1, .7, '#cfe0ff'); I.star(-.42, .5, .22, '#fff3c4')
@icon('orb', '#ff9a4a', '#5a1a14')
def f(I):
    I.glow(0, .08, .75, '#ff5e2b', 1.1); o = I.obj((14, 20, 0), (0, .12, 0), .95); o.part('crystal', '#ff5a1e', em=.25).sphere((0, 0, 0), .56); c = o.part('ember', '#ffc060', em=2.2); c.sphere((0, -.02, 0), .3, disp=('ridge', .12, 5)); g = o.part('gold', '#b07a34'); g.torus((0, -.52, 0), .3, .06); g.revolve([(0, -.95), (.42, -.95), (.4, -.86), (.2, -.78), (.16, -.66), (.3, -.54), (0, -.5)])
    for a in range(0, 360, 90): s, k = np.sin(np.radians(a + 45)), np.cos(np.radians(a + 45)); g.tube([(s * .3, -.55, k * .3, .05), (s * .56, -.3, k * .56, .045), (s * .6, .02, k * .6, .018)])
    I.flame(0, -.3, .36, .85, seed=4, amp=.95, on='front'); I.glow(-.2, .36, .1, '#ffffff', .9, 'front'); I.sparks(10, 0, .3, .3, .8, '#ffb347')
@icon('plaguemonger', '#a8e04a', '#23380f', 'smoke')
def f(I):
    I.smoke(0, .1, 1.1, '#2c4a14', .8); I.back += I.fc * 0; I.fa[:] = 0
    I.glow(0, 0, .7, '#7ac02a', .7); o = I.obj((-4, 26, 0), (0, .02, 0), .86); P.skull(o, '#cfd0a0', '#b8ff3a', 2.2); [P.dagger(I.obj((0, 20 * s, s * 128), (s * .1, -.3, -.6), 1.25), 1.5, .13, '#8a9a80', drip='#b8ff3a') for s in (-1, 1)]; I.sparks(12, 0, 0, .4, .95, '#b8ff3a', .03, streak=1)
