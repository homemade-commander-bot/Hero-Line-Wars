"""Lane edges. Segments are 3.3 m long along z, centred; posts stand between them. d = Dawnhold limestone, k = Duskreach slate and iron."""
from env_kit import *

def seg_d(i):
    m = Env(f'env_wall_d{i}', .95, ((-.6, -.5, -2.0), (.6, 1.2, 2.0)), ao=.45, ratio=.13, err=.012); r = m.r; r.random(i * 7); p = m.part('b', h=.058, mat=STONE); hole = {0: lambda z: 0, 1: lambda z: 1.15 - abs(z - .35) * 1.25, 2: lambda z: 1.35 - abs(z + 1.3) * .42}[i]
    for row, (y, hh) in enumerate(((.02, .22), (.42, .19))):
        z = -1.65 + (row % 2) * .28
        while z < 1.62:
            L = .3 + r.random() * .16; c = min(z + L, 1.65 - L)
            if y - hole(c) * .8 + .2 > -.02 or row == 0 and hole(c) < 1: block(p, r, (0, y, c), (.215, hh, L - .012), col=LIME if row else LIME2, chip=.35, tilt=1.1)
            z += L * 2
    c = m.part('cope', h=.05, mat=STONE); z = -1.65
    while z < 1.6:
        L = .36 + r.random() * .1; q = min(z + L, 1.65 - L)
        if hole(q) < .18 or (i == 2 and q > 1.1):
            with c.group(): c.cyl((0, .64, q), .30, L - .012, rot=(90, 0, 0), rnd=.02, col=shade('#9c8f78', .92 + .18 * r.random())); c.box((0, .74, q), (.4, .13, L + .1), op='clip')
        z += L * 2
    if i: 
        for k in range(4 + i): block(p, r, ((r.random() - .5) * .9, .05, (r.random() - .5) * 2 + (.3 if i == 1 else -.9)), (.13 + r.random() * .1, .1, .14 + r.random() * .1), rot=(r.random() * 30, r.random() * 90, r.random() * 30), chip=.9)
    return m

def seg_k(i):
    m = Env(f'env_wall_k{i}', 1.3, ((-.6, -.5, -2.0), (.6, 1.6, 2.0)), ao=.45, ratio=.13, err=.012); r = m.r; r.random(i * 5); p = m.part('b', h=.058, mat=STONE); s = m.part('iron', h=.05, mat='iron', col=IRON); z = -1.65; k = 0
    while z < 1.55:
        L = .27; q = z + L; gone = {0: False, 1: k in (3, 4), 2: k in (0, 1, 2)}[i]; H = (.52 if k % 2 else .36) * (1 if not gone else .3)
        with p.group():
            p.box((0, H - .22, q), (.21, H, L - .015), rnd=.03, col=shade(SLATE, .85 + .3 * r.random()), rot=((r.random() - .5) * 4, 0, (r.random() - .5) * 5)); p.plane((.25, 1, (.55 if k % 4 == 1 else -.55)), (0, 2 * H - .3 - (.25 if gone and r.random() < .5 else 0), q), op='clip')
        if not gone and k % 2: s.cone((0, 2 * H - .1, q), .05, .008, .17); s.box((0, 2 * H - .3, q), (.09, .05, .09), rnd=.01)
        z += .55; k += 1
    if i < 2: s.box((0, .22, -.95 if i else 0), (.236, .045, .72 if i else 1.66), rnd=.01)
    if i: 
        for j in range(5): block(p, r, ((r.random() - .5) * .8, .04, (r.random() - .5) * 1.6 + (.3 if i == 1 else -.9)), (.12 + r.random() * .1, .09, .13 + r.random() * .1), rot=(r.random() * 40, r.random() * 90, r.random() * 30), col=SLATE2, chip=.9)
    return m

def post_d():
    m = Env('env_post_d', 1.5, ((-.7, -.5, -.7), (.7, 1.8, .7)), ao=.45, ratio=.12, err=.01); p = m.part('p', h=.05, mat=STONE); p.box((0, .1, 0), (.42, .34, .42), rnd=.04, col=LIME2); p.box((0, .68, 0), (.33, .42, .33), rnd=.035, col=LIME); p.box((0, 1.12, 0), (.42, .09, .42), rnd=.035, col='#9c8f78'); p.box((0, 1.25, 0), (.35, .06, .35), rnd=.03, col='#a3967e')
    g = m.part('sun', h=.028, mat='gold', col='#a8803c')
    for s in (-1, 1): g.cyl((.335 * s, .72, 0), .11, .03, rot=(0, 0, 90)); [g.cone((.335 * s, .72 + .19 * np.cos(a), .19 * np.sin(a)), .035, .006, .06, rot=(np.degrees(a), 0, 0)) for a in np.arange(0, 6.2, 6.283 / 8)]
    return m

def post_k():
    m = Env('env_post_k', 1.8, ((-.7, -.5, -.7), (.7, 2.3, .7)), ao=.45, ratio=.12, err=.01); p = m.part('p', h=.05, mat=STONE); p.box((0, .1, 0), (.42, .36, .42), rnd=.03, col=SLATE2); p.box((0, .78, 0), (.36, .55, .36), taper=(-.18, -.18), rnd=.03, col=SLATE); p.box((0, 1.36, 0), (.38, .07, .38), rnd=.02, col='#66626f')
    i = m.part('i', h=.042, mat='iron', col=IRON); [i.box((0, y, 0), (.395 - y * .03, .04, .395 - y * .03), rnd=.01) for y in (.38, 1.05)]
    for a in range(4): t = np.radians(45 + a * 90); i.tube([(.3 * np.cos(t), 1.38, .3 * np.sin(t), .05), (.4 * np.cos(t), 1.62, .4 * np.sin(t), .04), (.26 * np.cos(t), 1.92, .26 * np.sin(t), .008)], n=9)
    return m

def brazier():
    m = Env('env_brazier', .9, ((-.6, -.1, -.6), (.6, 1.1, .6)), ao=.3, ratio=.16, err=.008); i = m.part('i', h=.038, mat='iron', col='#40383a')
    with i.group(): i.ellipsoid((0, .62, 0), (.44, .34, .44)); i.ellipsoid((0, .68, 0), (.37, .28, .37), op='sub'); i.plane((0, 1, 0), .62, op='clip')
    i.torus((0, .62, 0), .43, .04)
    for a in (0, 120, 240): t = np.radians(a + 30); i.tube([(.38 * np.sin(t), .5, .38 * np.cos(t), .035), (.24 * np.sin(t), .22, .24 * np.cos(t), .03), (.42 * np.sin(t), .0, .42 * np.cos(t), .045)], n=9)
    c = m.part('coal', h=.05, mat='ember', col='#ff6a1c', em=1.6); r = m.r
    for _ in range(9): c.sphere(((r.random() - .5) * .46, .5 + r.random() * .06, (r.random() - .5) * .46), .1, disp=('chisel', .02, 9), col=shade('#ff7a24', .6 + .5 * r.random()))
    return m

def torch(d):
    """tall pole torch that leans over the lane; flame point = info.fire"""
    m = Env('env_torch_' + d, 3.2, ((-.6, -.2, -.6), (1.2, 3.6, .6)), ao=.3, ratio=.16, err=.008, info={'fire': [.62, 2.72, 0]}); w = m.part('w', h=.045, mat='wood' if d == 'd' else 'iron', col=WOOD if d == 'd' else '#38343c'); w.tube([(0, -.1, 0, .085), (0, 1.4, 0, .07), (.06, 2.7, 0, .055), (.3, 3.02, 0, .045), (.62, 3.02, 0, .035)], n=20)
    i = m.part('i', h=.034, mat='iron', col=IRON); i.torus((0, .5, 0), .085, .03); i.torus((.03, 2.1, 0), .075, .028); i.tube([(.62, 3.0, 0, .018), (.62, 2.86, 0, .018)], n=4)
    if d == 'd': i.torus((.62, 2.86, 0), .1, .022); [i.capsule((.62 + .15 * np.cos(a), 2.84, .15 * np.sin(a)), (.62 + .17 * np.cos(a), 2.52, .17 * np.sin(a)), .016) for a in np.arange(0, 6.2, 6.283 / 6)]; i.cone((.62, 2.92, 0), .2, .05, .05); i.cyl((.62, 2.5, 0), .19, .03); g = m.part('g', h=.05, mat='glow', col='#ffb04a', em=.4); g.ellipsoid((.62, 2.68, 0), (.115, .15, .115))
    else: [i.tube([(.62 + .1 * np.cos(a), 2.5, .1 * np.sin(a), .02), (.62 + .23 * np.cos(a), 2.66, .23 * np.sin(a), .022), (.62 + .17 * np.cos(a), 2.95, .17 * np.sin(a), .007)], n=7) for a in np.arange(0, 6.2, 6.283 / 6)]; i.cone((.62, 2.5, 0), .05, .15, .06); g = m.part('g', h=.05, mat='ember', col='#ff5a2a', em=1.5); g.ellipsoid((.62, 2.62, 0), (.14, .1, .14))
    r = m.part('foot', h=.06, mat=STONE); block(r, m.r, (0, .02, 0), (.26, .14, .26), col=LIME2 if d == 'd' else SLATE2); return m

def make(): return [*(seg_d(i) for i in range(3)), *(seg_k(i) for i in range(3)), post_d(), post_k(), brazier(), torch('d'), torch('k')]
