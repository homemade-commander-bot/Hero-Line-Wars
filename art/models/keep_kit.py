"""Both keeps share one plan; style d = Dawnhold (limestone, blue slate, gilding), k = Duskreach (battered slate, iron, thorns).
Local space: x across the lane (0 = centre), z = 0 at the gate line, +z away from the lane, y up. The game camera looks from +z and above, so the
yard side, the roofs and the tower tops carry the design, and nothing near the gate rises above the sight line to the lane.
Every bone is a PART the game can move, hide or break (src/view/world/keep.ts):
  t2_* / t3_* appear with keep tier 2 / 3 · hp75_* hp50_* hp25_* fall off when the keep drops below that health · flag* wave · port = portcullis · drum = war drum / gong
info.cyl = {bone: radius} wraps coursed stone and shingles round towers. info.fires = flame spots [x,y,z,hp threshold], info.lights = always lit."""
from env_kit import *

def make(): return []

def keep(d):
    name = 'keep_d' if d else 'keep_k'; A, A2, TR, RF = ('#a5977c', '#857a69', '#b9aa8d', '#4d6485') if d else ('#6a6675', '#565362', '#827c90', '#67343e')
    TW = 9.95; TZ = 2.75
    B = {'root': (None, (0, 0, 0)), 'base': ('root', (0, -1, 4)), 'wall': ('root', (0, 0, 1)), 'house': ('root', (0, 0, 1.2)), 'port': ('root', (0, 0, .1)), 'drum': ('root', (0, 3.2, 1.35)),
         'cylL': ('root', (-TW, 0, TZ)), 'cylR': ('root', (TW, 0, TZ)), 'topL': ('cylL', (-TW, 5.2, TZ)), 'topR': ('cylR', (TW, 5.2, TZ)), 'hall': ('root', (0, 0, 7.4)), 'hroof': ('hall', (0, 6.2, 7.4)), 'wingL': ('root', (-5.6, 0, 7.4)), 'wingR': ('root', (5.6, 0, 7.4)),
         't2_roofL': ('topL', (-TW, 6.0, TZ)), 't2_roofR': ('topR', (TW, 6.0, TZ)), 't2_turL': ('root', (-3.15, 0, 1.6)), 't2_turR': ('root', (3.15, 0, 1.6)), 't2_hall': ('root', (0, 4, 7.4)), 't2_side': ('root', (0, 0, 5)),
         't3_spire': ('root', (0, 6, 8.0)), 't3_gem': ('t3_spire', (0, 12.2, 8.0)), 't3_gold': ('root', (0, 2, 2)), 't3_guard': ('root', (0, 0, 2)), 't3_horn': ('root', (0, 5, 5))}
    for i, (x, h) in enumerate(((-7.6, 75), (-5.2, 50), (-3.9, 25), (3.9, 50), (5.6, 75), (7.7, 25))): B[f'hp{h}_m{i}'] = ('wall', (x, 1.9, .2))
    for i, x in enumerate((-1.7, 0, 1.7)): B[f'hp{(50, 25, 75)[i]}_h{i}'] = ('house', (x, 3.1, .1))
    for s, x in (('L', -TW), ('R', TW)):
        for j in range(3): B[f'hp{(75, 50, 25)[j]}_{s}{j}'] = ('top' + s, (x + 1.7 * np.cos(2.1 * j + .4), 6.0, TZ + 1.7 * np.sin(2.1 * j + .4)))
    for n, p in (('flagL', (-TW, 8.6, TZ)), ('flagR', (TW, 8.6, TZ)), ('flagH', (0, 11.0 if d else 10.6, 7.4)), ('clothL', (-1.95, 2.55, 2.75)), ('clothR', (1.95, 2.55, 2.75)), ('clothA', (-5.6, 3.7, 9.3)), ('clothB', (5.6, 3.7, 9.3)), ('t2_clothC', (-2.45, 5.6, 9.75)), ('t2_clothD', (2.45, 5.6, 9.75))): B[n] = ('root', p)
    m = Env(name, 13, ((-13.5, -7.5, -1.2), (13.5, 15.5, 12.5)), bones=B, ao=.75, ratio=.055, err=.034, dirs=14, info={'cyl': {'cylL': 2.0, 'cylR': 2.0, 'topL': 2.15, 'topR': 2.15, 't2_roofL': 2.3, 't2_roofR': 2.3, 't2_turL': .85, 't2_turR': .85, 't3_spire': 1.2, **{f'hp{(75, 50, 25)[j]}_{s}{j}': 0 for s in 'LR' for j in range(3)}},
        'fires': [[-6.2, 1.9, 1.0, .72], [TW - .3, 5.5, TZ - .4, .55], [2.0, 3.2, 1.9, .42], [-3.0, 6.6, 6.6, .32], [-TW + .4, 5.6, TZ + .3, .24], [5.8, 4.4, 7.2, .18]], 'bend': 2.2}); r = m.r
    # ------------------------------------------------ ground works: yard, rock foot, stairs
    b = m.part('yard', h=.2, mat=ASHLAR, col=A2, bone='base'); b.box((0, -.42, 5.6), (9.6, .3, 4.9), rnd=.05); b.box((0, -2.6, 9.6), (8.2, 2.2, 1.3), rnd=.08, taper=(-.03, -.3))
    for x in (-7.4, -3.8, 0, 3.8, 7.4): b.box((x, -2.2, 10.85), (.55, 2.3, .55), taper=(-.1, -.5), rnd=.05)
    k = m.part('crag', h=.26, mat=ROCK, col='#5c5552' if d else '#4b4752', bone='base', k=.05)
    for i in range(46): a = np.pi * (i + .5) / 46; q = 11.6 + .9 * np.sin(i * 1.9); block(k, r, (np.cos(a) * q, -2.9 - r.random() * 2.2, 2.2 + np.sin(a) * 8.6), (1.1 + r.random() * .7, 1.5 + r.random(), 1.0 + r.random() * .6), rot=(0, np.degrees(-a), 0), col=shade('#5c5552' if d else '#4b4752', .9), chip=.9, rnd=.07, jit=2)
    # ------------------------------------------------ gate wall with walk, corbels, merlons
    w = m.part('wall', h=.11, mat=ASHLAR, col=A, bone='wall')
    for s in (-1, 1): w.box((5.55 * s, .55, .78), (3.55, 1.25, .72), rnd=.04, taper=(0, -.06 if d else -.16))
    c = m.part('corb', h=.075, mat=STONE, col=TR, bone='wall')
    for s in (-1, 1):
        c.box((5.6 * s, 1.72, .78), (3.6, .1, .86), rnd=.03)
        for x in np.arange(2.6, 8.9, .78): c.box((x * s, 1.5, 1.52), (.13, .16, .16), rnd=.03, rot=(20, 0, 0))
        c.box((5.6 * s, 1.98, 1.56), (3.55, .2, .1), rnd=.03)
    def merlon(p, x, y, z, bone, wide=.4, deep=.2, hh=.40, yaw=0):
        if d: block(p, r, (x, y + hh, z), (wide, hh, deep), rot=(0, yaw, 0), col=A, chip=.35, tilt=1, bone=bone); p.box((x, y + hh * 2 + .05, z), (wide + .06, .07, deep + .06), rnd=.03, rot=(0, yaw, 0), col=TR, bone=bone)
        else:
            with p.group(): p.box((x, y + hh * 1.15, z), (wide * .86, hh * 1.2, deep), rnd=.03, rot=((r.random() - .5) * 4, yaw, (r.random() - .5) * 6), col=shade(A, .85 + .3 * r.random()), bone=bone); R_ = rotm((0, yaw, 0)); p.plane(tuple(R_ @ np.array([.9 if r.random() < .5 else -.9, 1, 0])), (x, y + hh * 2.0, z), op='clip')
    e = m.part('merl', h=.075, mat=STONE); xs = [x for s in (-1, 1) for x in np.arange(3.35, 8.6, 1.12) * s]; hx = {n: B[n][1][0] for n in B if '_m' in n}
    for x in xs: n = min(hx, key=lambda q: abs(hx[q] - x)); merlon(e, x, 1.8, .2, n if abs(hx[n] - x) < .62 else 'wall')
    # ------------------------------------------------ gatehouse: arch right through, portcullis, deck, war drum
    g = m.part('house', h=.1, mat=ASHLAR, col=A, bone='house')
    with g.group(): g.box((0, 1.15, 1.25), (2.55, 1.85, 1.45), rnd=.04, taper=(0, 0) if d else (-.07, -.06)); g.box((0, .6, 1.2), (1.3, 1.1, 2.4), op='sub'); (g.cyl((0, 1.7, 1.2), 1.3, 2.4, rot=(90, 0, 0), op='sub') if d else g.extrude([(-1.3, 0), (1.3, 0), (0, 1.35)], 2.4, at=(0, 1.68, 1.2), op='sub'))
    q = m.part('quoin', h=.07, mat=STONE, bone='house')
    for sx in (-1, 1):
        for i in range(7): block(q, r, (2.52 * sx, -.35 + i * .5, 2.66), (.3 if i % 2 else .22, .22, .2 if i % 2 else .3), col=TR, chip=.3, tilt=.8)
    for i in range(11 if d else 0): a = np.pi * (i + .5) / 11; block(q, r, (np.cos(a) * 1.52, 1.7 + np.sin(a) * 1.52, 2.72), (.2, .24, .16), rot=(0, 0, np.degrees(a) - 90), col=TR, chip=.2, tilt=.6)
    if not d: [q.box((.82 * s, 2.42, 2.72), (.98, .16, .14), rot=(0, 0, -46 * s), rnd=.03, col=TR) for s in (-1, 1)]; q.box((0, 3.05, 2.76), (.24, .3, .16), rnd=.04, col='#7d7888')
    q.box((0, 3.06, 1.25), (2.72, .11, 1.62), rnd=.03, col=TR); q.box((0, 3.32, 2.72), (2.6, .17, .1), rnd=.03, col=A)
    dk = m.part('deck', h=.12, mat=PLANK, col='#93714f' if d else '#6a5148', bone='house'); dk.box((0, 3.2, 1.3), (2.45, .06, 1.35), rnd=.02)
    for i, x in enumerate((-1.95, -.65, .65, 1.95)): merlon(e, x, 3.12, -.15, f'hp{(50, 25, 25, 75)[i]}_h{(0, 1, 1, 2)[i]}', wide=.42)
    for s in (-1, 1): merlon(e, 2.55 * s, 3.12, 1.3, 'house', wide=.4, yaw=90)
    po = m.part('port', h=.06, mat='iron', col='#46414a', bone='port')
    for z in (.12, 2.45):
        for x in np.arange(-1.05, 1.1, .35): po.box((x, 1.2, z), (.045, 1.55, .045), rnd=.012)
        for y in (.3, .95, 1.6, 2.25): po.box((0, y, z), (1.2 if y < 1.8 else 1.0, .045, .045), rnd=.012)
    dr = m.part('drum', h=.055, mat='wood', col='#6a4326' if d else '#4a2222', bone='drum')
    if d:  # a brass sun-gong in a timber frame
        for s in (-1, 1): dr.box((1.0 * s, 3.95, 1.35), (.09, .75, .09), rnd=.02)
        dr.box((0, 4.72, 1.35), (1.25, .1, .11), rnd=.03); go = m.part('gong', h=.045, mat='gold', col='#c08f3e', bone='drum'); go.cyl((0, 4.0, 1.35), .66, .06, rot=(72, 0, 0)); go.sphere((0, 4.06, 1.42), .2); go.torus((0, 4.0, 1.35), .66, .05, rot=(72, 0, 0))
        for a in np.arange(0, 6.2, 6.283 / 12): go.cone((.80 * np.cos(a), 4.0 + .80 * np.sin(a) * .95, 1.35 - .80 * np.sin(a) * .3), .07, .01, .11, rot=(-18, 0, np.degrees(a) - 90))
    else:  # a great hide drum bound with thorn-iron
        dr.cyl((0, 3.85, 1.3), .82, .52, rot=(24, 0, 0), rnd=.05); hd = m.part('hide', h=.06, mat='leather', col='#9a7a5a', bone='drum'); hd.cyl((0, 4.34, 1.52), .78, .05, rot=(24, 0, 0), rnd=.03); ir = m.part('hoop', h=.045, mat='iron', col=IRON, bone='drum'); ir.torus((0, 4.3, 1.5), .83, .055, rot=(24, 0, 0)); ir.torus((0, 3.45, 1.12), .83, .055, rot=(24, 0, 0))
        for a in np.arange(0, 6.2, 6.283 / 9): ir.cone((.92 * np.cos(a), 4.3 - .37 * np.sin(a), 1.5 + .84 * np.sin(a)), .05, .006, .13, rot=(24, 0, 0))
    # ------------------------------------------------ corner towers
    for s, S in ((-1, 'L'), (1, 'R')):
        x = TW * s; t = m.part('tow' + S, h=.12, mat=ASHLAR, col=A, bone='cyl' + S)
        if d: t.cyl((x, 1.9, TZ), 2.0, 3.4, rnd=.05); t.cone((x, -2.4, TZ), 2.7, 2.05, 1.4)
        else: t.cone((x, 1.2, TZ), 2.45, 1.85, 4.1)
        tr = m.part('band' + S, h=.08, mat=STONE, col=TR, bone='cyl' + S); [tr.torus((x, y, TZ), 2.02 if d else 2.3 - y * .09, .1) for y in ((-.9, 2.6) if d else (.2, 3.0))]
        tp = m.part('top' + S, h=.095, mat=STONE, col=TR, bone='top' + S); tp.cone((x, 5.0, TZ), 1.95, 2.35, .3); tp.cyl((x, 5.42, TZ), 2.38, .14, rnd=.03, col=A);
        with tp.group(): tp.cyl((x, 5.62, TZ), 2.32, .22, rnd=.02, col=A); tp.cyl((x, 5.75, TZ), 1.95, .25, op='sub')
        n = 9
        for i in range(n): a = 6.283 * i / n; j = min(range(3), key=lambda j: abs(((a - 2.1 * j - .4 + np.pi) % (2 * np.pi)) - np.pi)); near = abs(((a - 2.1 * j - .4 + np.pi) % (2 * np.pi)) - np.pi) < .4; merlon(e, x + np.cos(a) * 2.12, 5.78, TZ + np.sin(a) * 2.12, f'hp{(75, 50, 25)[j]}_{S}{j}' if near else 'top' + S, wide=.42, deep=.18, hh=.34, yaw=90 - np.degrees(a))
        fl = m.part('tdeck' + S, h=.14, mat=PLANK, col='#93714f' if d else '#6a5148', bone='top' + S); fl.cyl((x, 5.56, TZ), 1.98, .05)
        win(m, (x, 3.6, TZ + (1.98 if d else 2.03)), .26, .55, 'cyl' + S, d); win(m, (x - 1.98 * .7 * s, 1.6, TZ + 1.98 * .72), .22, .5, 'cyl' + S, d, yaw=-45 * s)
        pole = m.part('pole' + S, h=.05, mat='wood', col=WOOD, bone='top' + S); pole.cyl((x, 7.2, TZ), .06, 1.7); banner(m, 'flag' + S, (x, 8.6, TZ), 1.7, .95, d, side=1 if s < 0 else -1)
        # tier 2: roofs
        rf = m.part('t2roof' + S, h=.11, mat=SHINGLE, col=RF, bone='t2_roof' + S)
        if d: rf.revolve([(0, 6.35), (2.72, 6.35), (2.62, 6.55), (1.5, 7.9), (.72, 9.1), (.1, 10.6), (0, 10.6)], at=(x, 0, TZ))
        else: rf.revolve([(0, 6.3), (2.55, 6.3), (1.62, 7.3), (1.1, 8.6), (.62, 10.0), (.08, 11.4), (0, 11.4)], at=(x, 0, TZ))
        ps = m.part('t2post' + S, h=.07, mat='wood', col=WOOD if d else '#3a2c2a', bone='t2_roof' + S)
        for i in range(6): a = 6.283 * i / 6 + .3; ps.box((x + np.cos(a) * 1.75, 6.05, TZ + np.sin(a) * 1.75), (.1, .42, .1), rnd=.02)
        go = m.part('t2fin' + S, h=.05, mat='gold' if d else 'iron', col='#c4943f' if d else IRON, bone='t2_roof' + S)
        if d: go.sphere((x, 10.7, TZ), .2); go.cone((x, 11.05, TZ), .07, .01, .32); go.torus((x, 6.42, TZ), 2.66, .07)
        else:
            for i in range(6): a = 6.283 * i / 6; go.tube([(x + np.cos(a) * 2.35, 6.2, TZ + np.sin(a) * 2.35, .11), (x + np.cos(a) * 2.75, 7.0, TZ + np.sin(a) * 2.75, .085), (x + np.cos(a) * 2.45, 7.9, TZ + np.sin(a) * 2.45, .015)], n=9)
            go.cone((x, 11.5, TZ), .1, .008, .4)
        # tier 2: gatehouse turrets
        tu = m.part('t2tur' + S, h=.085, mat=ASHLAR, col=A, bone='t2_tur' + S); X = 3.15 * s; tu.cyl((X, 1.7, 1.75), .82, 2.3, rnd=.04) if d else tu.cone((X, 1.7, 1.75), .98, .74, 2.4)
        tc = m.part('t2turc' + S, h=.07, mat=STONE, col=TR, bone='t2_tur' + S); tc.cone((X, 4.0, 1.75), .8, 1.02, .16); tr2 = m.part('t2turr' + S, h=.075, mat=SHINGLE, col=RF, bone='t2_tur' + S); tr2.cone((X, 4.95 if d else 5.1, 1.75), 1.14, .04, .82 if d else 1.0); gg = m.part('t2turg' + S, h=.045, mat='gold' if d else 'iron', col='#c4943f' if d else IRON, bone='t2_tur' + S); gg.cone((X, 6.0 if d else 6.3, 1.75), .07, .01, .3); gg.torus((X, 4.2, 1.75), 1.1, .045); win(m, (X, 2.6, 1.75 + .82), .16, .42, 't2_tur' + S, d)
    hall(m, d, r, A, A2, TR, RF); tier3(m, d, r, A, TR, RF)
    for s, n in ((-1, 'clothL'), (1, 'clothR')): hang(m, n, (1.95 * s, 2.55, 2.75), .42, 1.7, d)
    for s, n in ((-1, 'clothA'), (1, 'clothB')): hang(m, n, (5.6 * s, 3.7, 9.28), .55, 2.3, d)
    for s, n in ((-1, 't2_clothC'), (1, 't2_clothD')): hang(m, n, (2.45 * s, 5.6, 9.78), .5, 3.2, d)
    return m

def win(m, at, w, h, bone, d, yaw=0):
    """lit window with a stone surround, facing +z (turned by yaw)"""
    x, y, z = at; R_ = rotm((0, yaw, 0)); f = m.part('wf', h=.05, mat=STONE, col='#a89a80' if d else '#746f80', bone=bone); g = m.part('wg', h=.05, mat='glow', col='#ff9a3c' if d else '#ff4a22', bone=bone, noAO=True, em=0); o = lambda dx, dy, dz: tuple(np.array([x, y + dy, z]) + R_ @ np.array([dx, 0, dz]))
    g.box(o(0, 0, .0), (w, h, .05), rot=(0, yaw, 0), rnd=.01)
    if d: g.cyl(o(0, h, .0), w, .05, rot=(90, yaw, 0)); f.torus(o(0, h, .05), w + .06, .06, rot=(90, yaw, 0))
    else: g.extrude([(-w, 0), (w, 0), (0, w * 1.7)], .05, at=o(0, h, 0), rot=(0, yaw, 0)); [f.box(o(s * w * .55, h + w * .85, .04), (.06, w * 1.05, .08), rot=(0, yaw, 30 * s), rnd=.02) for s in (-1, 1)]
    for s in (-1, 1): f.box(o(s * (w + .06), 0, .04), (.065, h, .09), rot=(0, yaw, 0), rnd=.02)
    f.box(o(0, -h - .05, .08), (w + .16, .06, .13), rot=(0, yaw, 0), rnd=.02); f.box(o(0, 0, .05), (.03, h, .04), rot=(0, yaw, 0), rnd=.01, mat='iron', col=IRON)

def crest(p, at, s, d, rot=(0, 0, 0), bone='root'):
    """Dawnhold: eight-rayed sun. Duskreach: crescent of thorns."""
    R_ = rotm(rot); o = lambda dx, dy: tuple(np.asarray(at) + R_ @ np.array([dx, dy, 0]) * s)
    if d: p.cyl(o(0, 0), .42 * s, .03, rot=(90 + rot[0], rot[1], rot[2]), bone=bone); [p.extrude([(-.12, .5), (.12, .5), (0, 1.0 if i % 2 == 0 else .8)], .02, at=at, rot=(rot[0], rot[1], rot[2] + i * 45), scale=s, bone=bone) for i in range(8)]
    else:
        q = [(np.sin(a) * .85, -np.cos(a) * .85) for a in np.linspace(-2.2, 2.2, 13)] + [(np.sin(a) * .62, .18 - np.cos(a) * .72) for a in np.linspace(2.0, -2.0, 11)]; p.extrude(q, .02, at=at, rot=rot, scale=s, bone=bone); [p.extrude([(-.09, .82), (.09, .82), (.0, 1.18)], .02, at=at, rot=(rot[0], rot[1], rot[2] + 180 + i * 38), scale=s, bone=bone) for i in range(-2, 3)]

def banner(m, bone, at, L, H, d, side=1):
    """flag flying from a pole top; a swallow tail for Dawnhold, a torn fang for Duskreach"""
    x, y, z = at; c = m.part(bone, h=.075, mat='team', col='#b9b9c4', bone=bone); P = [(0, 0), (L, -.06), (L * .72, -H * .5), (L, -H), (0, -H)] if d else [(0, 0), (L * .9, -.18), (L * .62, -H * .34), (L * 1.02, -H * .55), (L * .55, -H * .74), (L * .7, -H), (0, -H * .92)]; c.extrude([(p[0] * side, p[1]) for p in P], .02, at=(x, y, z)); g = m.part(bone + 'g', h=.045, mat='gold' if d else 'cloth', col='#c79a48' if d else '#17141a', bone=bone); crest(g, (x + L * .36 * side, y - H * .5, z + .035), .3, d, bone=bone)

def hang(m, bone, at, w, L, d):
    x, y, z = at; c = m.part(bone, h=.07, mat='team', col='#b9b9c4', bone=bone); c.extrude([(-w, 0), (w, 0), (w, -L * .8), (0, -L), (-w, -L * .8)] if d else [(-w, 0), (w, 0), (w * .9, -L * .86), (w * .45, -L * .72), (0, -L), (-w * .4, -L * .76), (-w * .95, -L * .92)], .025, at=(x, y, z)); g = m.part(bone + 'g', h=.045, mat='gold' if d else 'cloth', col='#c79a48' if d else '#17141a', bone=bone); crest(g, (x, y - L * .36, z + .04), w * .66, d, bone=bone); g.box((x, y + .02, z), (w + .1, .05, .06), rnd=.02, bone=bone)
    if d: [g.box((x + s * (w - .07), y - L * .4, z + .028), (.022, L * .39, .012), bone=bone) for s in (-1, 1)]

def gable(p, at, hx, hz, H, over=.3, **o):
    """pitched roof, ridge along x"""
    x, y, z = at; p.extrude([(-(hz + over), -.12), (hz + over, -.12), (0, H)], hx + over, at=(x, y, z), rot=(0, 90, 0), **o)

def hall(m, d, r, A, A2, TR, RF):
    h = m.part('hall', h=.13, mat=ASHLAR, col=A, bone='hall'); h.box((0, 2.9, 7.4), (3.4, 3.3, 2.15), rnd=.05, taper=(0, 0) if d else (-.1, -.08)); h2 = m.part('hallw', h=.13, mat=ASHLAR, col=A2, bone='wingL'); h2.box((-5.6, 1.6, 7.4), (2.0, 2.1, 1.75), rnd=.05); h3 = m.part('hallw2', h=.13, mat=ASHLAR, col=A2, bone='wingR'); h3.box((5.6, 1.6, 7.4), (2.0, 2.1, 1.75), rnd=.05)
    t = m.part('trim', h=.08, mat=STONE, col=TR, bone='hall'); t.box((0, 6.1, 7.4), (3.62, .13, 2.36), rnd=.03); t.box((0, 3.5, 7.4), (3.5, .09, 2.26), rnd=.03)
    for sx in (-1, 1):
        for sz in (-1, 1):
            for i in range(9): block(t, r, (3.36 * sx, .1 + i * .68, 7.4 + 2.1 * sz), (.3 if i % 2 else .2, .28, .2 if i % 2 else .3), col=TR, chip=.3, tilt=.7)
        t.box((3.55 * sx, .9, 9.5), (.34, 2.2, .34), taper=(-.35, -.35), rnd=.04)
    rf = m.part('roof', h=.13, mat=SHINGLE, col=RF, bone='hroof'); H = 2.7 if d else 3.7
    gable(rf, (0, 6.25, 7.4), 3.35, 2.15, H, over=.38)
    for s, b in ((-1, 'wingL'), (1, 'wingR')): w = m.part('wr' + b, h=.12, mat=SHINGLE, col=shade(RF, .92), bone=b); gable(w, (5.6 * s, 3.75, 7.4), 1.95, 1.75, 1.6 if d else 2.1, over=.3); win(m, (5.6 * s, 2.0, 9.16), .3, .6, b, d); win(m, (4.55 * s, .6, 9.16), .2, .32, b, d); win(m, (6.65 * s, .6, 9.16), .2, .32, b, d)
    g = m.part('ridge', h=.06, mat='gold' if d else 'iron', col='#b78a3c' if d else IRON, bone='hroof'); g.box((0, 6.25 + H, 7.4), (3.7, .07, .09), rnd=.02)
    for x in np.arange(-3.4, 3.5, .85 if d else .68): (g.sphere((x, 6.38 + H, 7.4), .1) if d else g.cone((x, 6.45 + H, 7.4), .06, .008, .24, rot=(0, 0, (r.random() - .5) * 20)))
    # dormers, chimney and the great window on the yard side
    for x in (-1.9, 1.9): dm = m.part('dorm', h=.09, mat=PLASTER if d else STONE, col='#b7a98c' if d else SLATE, bone='hroof'); dm.box((x, 7.05, 8.9), (.5, .55, .6), rnd=.03); dr = m.part('dormr', h=.09, mat=SHINGLE, col=RF, bone='hroof'); dr.extrude([(-.72, -.05), (.72, -.05), (0, .8 if d else 1.1)], .85, at=(x, 7.55, 8.85)); win(m, (x, 7.05, 9.5), .2, .28, 'hroof', d)
    ch = m.part('chim', h=.08, mat=STONE, col=A2, bone='hroof'); ch.box((-2.5, 8.6, 6.5), (.34, 1.0, .34), rnd=.04); ch.box((-2.5, 9.65, 6.5), (.44, .1, .44), rnd=.03, col=TR)
    win(m, (0, 4.4, 9.55), .5, 1.0, 'hall', d); [win(m, (x, 4.6, 9.55), .26, .62, 'hall', d) for x in (-1.75, 1.75)]; [win(m, (x, 1.9, 9.55), .24, .5, 'hall', d) for x in (-2.3, 2.3)]
    do = m.part('door', h=.07, mat=PLANK, col='#5a3a24' if d else '#3a2422', bone='hall'); do.box((0, .75, 9.55), (.75, 1.05, .08), rnd=.02); t.box((-.92, .75, 9.58), (.15, 1.15, .15), rnd=.03); t.box((.92, .75, 9.58), (.15, 1.15, .15), rnd=.03); t.box((0, 2.0, 9.58), (1.15, .16, .18), rnd=.03)
    st = m.part('steps', h=.09, mat=STONE, col=A2, bone='hall'); [st.box((0, -.3 + i * .0 - i * .16, 9.9 + i * .3), (1.3, .1, .22), rnd=.03) for i in range(3)]
    if d: pf = m.part('hpole', h=.05, mat='wood', col=WOOD, bone='hroof'); pf.cyl((0, 9.9, 7.4), .06, 1.15)
    else: pf = m.part('hpole', h=.05, mat='iron', col=IRON, bone='hroof'); pf.cyl((0, 10.2, 7.4), .06, .5)
    banner(m, 'flagH', (0, 11.0 if d else 10.6, 7.4), 2.1, 1.15, d)
    # tier 2: bartizans on the hall's yard corners, side galleries over the wall
    for s in (-1, 1):
        q = m.part('t2bar', h=.09, mat=ASHLAR, col=A, bone='t2_hall'); q.cyl((3.5 * s, 5.6, 9.5), .78, 1.3, rnd=.04); q.cone((3.5 * s, 3.85, 9.5), .15, .78, .5); q2 = m.part('t2barr', h=.085, mat=SHINGLE, col=RF, bone='t2_hall'); q2.cone((3.5 * s, 7.95 if d else 8.2, 9.5), 1.08, .04, 1.05 if d else 1.35); q3 = m.part('t2barg', h=.05, mat='gold' if d else 'iron', col='#c4943f' if d else IRON, bone='t2_hall'); q3.torus((3.5 * s, 6.95, 9.5), 1.04, .05); q3.cone((3.5 * s, 9.2 if d else 9.8, 9.5), .07, .01, .32); win(m, (3.5 * s, 5.7, 10.28), .16, .42, 't2_hall', d)
        y = m.part('t2gal', h=.09, mat=PLANK, col='#6a4d33' if d else '#402c2a', bone='t2_side'); y.box((6.35 * s, 2.45, 1.2), (1.9, .55, .52), rnd=.03); yr = m.part('t2galr', h=.09, mat=SHINGLE, col=RF, bone='t2_side'); yr.extrude([(-.8, -.05), (.8, -.05), (0, .62)], 2.1, at=(6.35 * s, 3.0, 1.2), rot=(0, 90, 0));
        for i in range(5): y.box((6.35 * s - 1.7 + i * .85, 2.45, 1.73), (.06, .6, .04), rnd=.01, col='#4b3524')

def tier3(m, d, r, A, TR, RF):
    sp = m.part('spire', h=.1, mat=ASHLAR, col=A, bone='t3_spire'); G = ('gold', '#cf9f45') if d else ('iron', '#4a4450')
    if d:
        sp.cyl((0, 8.3, 8.2), 1.2, 2.3, rnd=.04); t = m.part('spt', h=.07, mat=STONE, col=TR, bone='t3_spire'); t.cone((0, 10.6, 8.2), 1.2, 1.55, .2); [t.box((1.38 * np.cos(a), 11.0, 8.2 + 1.38 * np.sin(a)), (.17, .28, .17), rnd=.03, rot=(0, -np.degrees(a), 0)) for a in np.arange(0, 6.2, 6.283 / 8)]
        for a in np.arange(.4, 6.6, 6.283 / 4): win(m, (1.2 * np.sin(a), 9.2, 8.2 + 1.2 * np.cos(a)), .18, .5, 't3_spire', d, yaw=np.degrees(a))
        g = m.part('spg', h=.05, mat='gold', col=G[1], bone='t3_spire'); [g.tube([(1.0 * np.cos(a), 11.0, 8.2 + 1.0 * np.sin(a), .1), (1.15 * np.cos(a), 11.9, 8.2 + 1.15 * np.sin(a), .085), (.45 * np.cos(a), 13.1, 8.2 + .45 * np.sin(a), .03)], n=9) for a in np.arange(.39, 6.3, 6.283 / 4)]; g.torus((0, 11.0, 8.2), 1.0, .09)
        c = m.part('gem', h=.06, mat='crystal', col='#ffc55a', bone='t3_gem', em=1.5); c.cone((0, 12.45, 8.2), .42, .02, .5, disp=('chisel', .02, 5)); c.cone((0, 11.65, 8.2), .02, .42, .34, disp=('chisel', .02, 5))
    else:
        sp.cone((0, 8.4, 8.2), 1.55, .95, 2.6); t = m.part('spt', h=.07, mat=STONE, col=TR, bone='t3_spire'); t.torus((0, 8.1, 8.2), 1.34, .12); t.torus((0, 10.6, 8.2), 1.02, .13)
        for a in np.arange(.4, 6.6, 6.283 / 4): win(m, (1.3 * np.sin(a), 8.9, 8.2 + 1.3 * np.cos(a)), .16, .55, 't3_spire', d, yaw=np.degrees(a))
        g = m.part('spg', h=.055, mat='iron', col=G[1], bone='t3_spire')
        for i, a in enumerate(np.arange(.2, 6.4, 6.283 / 6)): q = 1.0 if i % 2 else .72; g.tube([(.85 * np.cos(a), 10.7, 8.2 + .85 * np.sin(a), .15), (1.7 * q * np.cos(a), 11.8, 8.2 + 1.7 * q * np.sin(a), .12), (1.55 * q * np.cos(a), 13.2 * (.92 + .08 * q), 8.2 + 1.55 * q * np.sin(a), .07), (.7 * q * np.cos(a), 14.2 * (.9 + .1 * q), 8.2 + .7 * q * np.sin(a), .012)], n=14)
        c = m.part('gem', h=.06, mat='crystal', col='#ff3a34', bone='t3_gem', em=1.4); c.cone((0, 12.5, 8.2), .4, .02, .75, disp=('chisel', .03, 5)); c.cone((0, 11.4, 8.2), .02, .4, .36, disp=('chisel', .03, 5))
    # gilding / iron thorns on the gatehouse and the tower crowns
    g = m.part('gild', h=.06, mat=G[0], col=G[1], bone='t3_gold'); g.box((0, 3.52, 2.74), (2.66, .06, .13), rnd=.02); [g.box((5.6 * s, 2.2, 1.57), (3.6, .05, .12), rnd=.02) for s in (-1, 1)]; crest(g, (0, 2.75 if d else 2.6, 2.98), .62, d, bone='t3_gold')
    for s in (-1, 1): g.torus((9.95 * s, 5.44, 2.75), 2.42, .07); g.torus((3.15 * s, 4.0, 1.75), 1.04, .05)
    # guardians beside the yard gate: a kneeling shield-bearer in stone (d) or a hooded reaper of iron (k)
    s_ = m.part('guard', h=.055, mat=STONE, col='#b3a68c' if d else '#5d5968', bone='t3_guard', k=.04); gg = m.part('guardg', h=.05, mat=G[0], col=G[1], bone='t3_guard')
    for s in (-1, 1):
        x, z = 4.55 * s, 3.3; s_.box((x, -.02, z), (.62, .32, .62), rnd=.05, k=0); s_.ellipsoid((x, 1.0, z), (.34, .5, .3)); s_.ellipsoid((x, 1.55, z), (.44, .3, .32)); s_.sphere((x, 2.02, z + .03), .2); s_.capsule((x - .16, .4, z + .05), (x - .16, .9, z), .16, .2); s_.capsule((x + .18, .4, z + .1), (x + .16, .9, z), .16, .2); s_.capsule((x - .42 * s, 1.6, z), (x - .46 * s, 1.15, z + .3), .13, .11); s_.capsule((x + .42 * s, 1.6, z), (x + .5 * s, 1.1, z + .22), .13, .11)
        if d: gg.cyl((x - .42 * s, 1.0, z + .46), .46, .05, rot=(78, 0, 0)); gg.sphere((x - .42 * s, 1.02, z + .54), .12); gg.cone((x, 2.3, z), .08, .01, .16); gg.capsule((x + .52 * s, .3, z + .25), (x + .52 * s, 2.9, z + .25), .035); gg.cone((x + .52 * s, 3.05, z + .25), .09, .008, .2)
        else: s_.cone((x, 2.16, z - .02), .27, .04, .2); gg.capsule((x + .52 * s, .3, z + .25), (x + .52 * s, 2.9, z + .25), .035); gg.tube([(x + .52 * s, 2.8, z + .25, .05), (x + .1 * s, 3.05, z + .3, .06), (x - .38 * s, 2.72, z + .3, .012)], n=9, flat=2, side=(0, 1, 0))
    # sweeping buttress arms behind the towers
    a = m.part('arms', h=.075, mat=STONE if d else 'iron', col=TR if d else '#403b47', bone='t3_horn')
    for s in (-1, 1): a.tube([(9.4 * s, 4.2, 4.6, .24), (7.4 * s, 5.5, 5.6, .2), (4.6 * s, 6.1, 6.6, .17), (3.4 * s, 6.1, 7.0, .15)], n=16, flat=1.5, side=(0, 1, 0)); a.box((9.5 * s, 2.2, 4.75), (.36, 2.1, .4), taper=(-.25, -.25), rnd=.04)
