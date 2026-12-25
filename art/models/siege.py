"""Siege Juggernaut: a beast that was only ever asked one question, 'can you break that?', and the tower they bolted on when it could."""
from sculpt import *
from necro import Lean, weigh

HIDE, DARK, IRON, RUST, WOOD, WOOD2, BRASS, FIRE, TEAM, LEA = '#8a6f58', '#4a3a32', '#56545e', '#8a4a26', '#8a5c34', '#6a4426', '#b07c34', '#ff7a22', '#d2d2d2', '#5a3a26'

def make():
    B = {
        'root': (None, (0, 0, 0)), 'hips': ('root', (0, 1.2, -.8)), 'spine': ('hips', (0, 1.25, -.3)), 'chest': ('spine', (0, 1.3, .35)), 'neck': ('chest', (0, 1.32, .85)), 'head': ('neck', (0, 1.22, 1.3)), 'jaw': ('head', (0, .98, 1.4)),
        'legFU*': ('chest', (.44, 1.08, .52)), 'legFL*': ('legFU*', (.52, .62, .56)), 'footF*': ('legFL*', (.54, .17, .56)), 'legU*': ('hips', (.42, 1.08, -.9)), 'legL*': ('legU*', (.5, .62, -.78)), 'foot*': ('legL*', (.52, .17, -.92)),
        'tail1': ('hips', (0, 1.25, -1.35)), 'tail2': ('tail1', (0, .95, -1.55)), 'ear*': ('head', (.3, 1.5, 1.12)),
        'tower': ('spine', (0, 1.75, -.45)), 'top': ('tower', (0, 2.6, -.45)), 'chim*': ('top', (.34, 2.6, -.98)), 'wheel*': ('root', (1.0, .54, -.86)), 'ban*': ('tower', (.6, 2.12, .1)), 'banB*': ('ban*', (1.02, 1.55, .1)),
        'pend': ('tower', (0, 2.05, -1.1)),
    }
    m = Lean('siege', B, 3.0, bounds=((-1.6, -.1, -2.1), (1.6, 3.5, 2.6)), info={'vents': [[.34, 3.3, -1.02, 'chim.L'], [-.34, 3.3, -1.02, 'chim.R'], [0, 2.8, -.45, 'top']], 'mouth': [0, 1.0, 2.0], 'tip': {'head': [0, 1.2, 2.25]}})
    m.budget = 7950; m.keep = {'mask': 1.9, 'horns': 1.2, 'teeth': 1.5, 'eyes': 1.6, 'hide': .8, 'planks': .8, 'jawm': 1.5}

    def rust(v):  # old iron: rust where water sits, worn bright where it hits things
        n = np.sin(v.x * 13 + 2 * np.sin(v.y * 7)) * np.sin(v.y * 11 + v.z * 9 + 1.5 * np.sin(v.x * 9)); w = np.clip((n - .25) * 1.6, 0, .7) * np.clip(1.2 - v.ao, .25, 1); v.col[:] = v.col * (1 - w[:, None]) + lin(RUST) * w[:, None]
    def hide(v):
        d = np.clip((1.15 - v.y) * 1.1, 0, .6)[:, None]; v.col[:] = v.col * (1 - d) + lin(DARK) * d; v.col[:] *= (.86 + .2 * np.sin(v.x * 9 + 3 * np.sin(v.z * 5)) * np.sin(v.y * 12 + v.z * 4))[:, None]

    # ---- the beast
    b = m.part('hide', h=.05, mat='skin', col=HIDE, k=.16, paint=hide, disp=('lump', .018, 5))
    b.ellipsoid((0, 1.18, -.3), (.64, .54, .85), bone='spine'); b.ellipsoid((0, 1.24, -.88), (.56, .52, .52), bone='hips'); b.ellipsoid((0, 1.36, .42), (.6, .54, .58), bone='chest'); b.capsule((0, 1.36, .7), (0, 1.2, 1.3), .46, .36, bone='neck')
    b.capsule((.42, 1.08, .52), (.52, .62, .56), .29, .215, bone='legFU*', mirror=True); b.capsule((.52, .62, .56), (.54, .2, .56), .215, .2, bone='legFL*', mirror=True, k=.1); b.ellipsoid((.54, .14, .58), (.24, .15, .26), bone='footF*', mirror=True, k=.06)
    b.ellipsoid((.42, 1.02, -.86), (.27, .42, .38), bone='legU*', mirror=True); b.capsule((.5, .66, -.76), (.52, .2, -.92), .21, .185, bone='legL*', mirror=True, k=.1); b.ellipsoid((.52, .14, -.9), (.23, .15, .25), bone='foot*', mirror=True, k=.06)
    for z, y, r in ((.93, 1.3, .47), (.12, 1.2, .63)): b.torus((0, y, z), r, .03, rot=(84, 0, 0), op='sub', k=.05)
    b.tube([(0, 1.3, -1.3, .1), (0, 1.12, -1.5, .065), (0, .92, -1.58, .045), (0, .74, -1.62, .035)], bone='tail1', n=9, k=.06); b.sphere((0, .8, -1.6), .045, bone='tail2')
    tf = m.part('tuft', h=.035, mat='fur', col='#33261f', bone='tail2', rigid=True); tf.tube([(0, .8, -1.6, .04), (0, .64, -1.66, .075), (0, .46, -1.66, .01)], n=7)
    nl = m.part('hooves', h=.036, mat='iron', col='#6a6872', mirror=True, rigid=True, paint=rust)
    for bn, x, z in (('footF*', .54, .6), ('foot*', .52, -.88)): [nl.ellipsoid((x + dx, .08, z + dz), (.085, .09, .085), bone=bn) for dx, dz in ((-.14, .17), (0, .23), (.14, .17))]; nl.torus((x, .27, z - .04), .205, .035, ry=1.5, bone='legFL*' if bn == 'footF*' else 'legL*')

    # ---- the ram: a snarling iron face with a forehead made for gates
    M = m.part('mask', h=.036, mat='iron', col=IRON, bone='head', k=.05, paint=rust)
    M.box((0, 1.22, 1.5), (.33, .27, .32), taper=(.12, 0), rnd=.09); M.ellipsoid((0, 1.38, 1.42), (.4, .22, .36)); M.box((0, 1.14, 1.9), (.22, .17, .2), taper=(.25, 0), rnd=.07)
    M.capsule((.06, 1.36, 1.86), (.36, 1.52, 1.6), .075, .1, mirror=True, k=.04); M.ellipsoid((.3, 1.17, 1.72), (.12, .1, .16), mirror=True); M.ellipsoid((.25, 1.32, 1.84), (.125, .075, .1), mirror=True, op='sub', k=.03, rot=(0, 34, 22)); M.ellipsoid((.1, 1.12, 2.1), (.05, .04, .06), mirror=True, op='sub', k=.02)
    M.tube([(-.3, 1.05, 1.62, .035), (-.24, 1.0, 1.92, .05), (0, 1.02, 2.12, .055), (.24, 1.0, 1.92, .05), (.3, 1.05, 1.62, .035)], op='sub', k=.02, n=16)
    bs = m.part('boss', h=.038, mat='steel', col='#7a7680', bone='head', rigid=True, paint=rust)  # the bit that meets the wall
    bs.cyl((0, 1.5, 1.86), .235, .12, rot=(62, 0, 0), rnd=.045); bs.cone((0, 1.73, 2.02), .135, .012, .27, rot=(38, 0, 0), rnd=.012)
    br = m.part('bossrim', h=.032, mat='gold', col=BRASS, bone='head', rigid=True); br.torus((0, 1.47, 1.8), .25, .036, rot=(62, 0, 0)); [br.sphere((np.sin(a) * .335, 1.43 + np.cos(a) * .09, 1.56 + np.cos(a) * .1), .036) for a in np.radians([-90, 90])]
    J = m.part('jawm', h=.034, mat='iron', col='#47454f', bone='jaw', k=.05, paint=rust); J.box((0, .87, 1.72), (.2, .075, .3), taper=(.2, 0), rnd=.05); J.capsule((.22, .97, 1.4), (.2, .9, 1.9), .085, .075, mirror=True)
    t = m.part('teeth', h=.026, mat='bone', col='#d9c9a2', rigid=True, noAO=True)
    for x, z in ((.06, 2.05), (.16, 1.98), (.235, 1.84)): t.cone((x, 1.03, z), .006, .036, .05, bone='head', mirror=True, rnd=.004)
    t.tube([(.2, .9, 1.95, .06), (.27, 1.06, 2.06, .052), (.29, 1.27, 2.08, .01)], bone='jaw', mirror=True, n=7); [t.cone((x, .985, z), .034, .006, .045, bone='jaw', mirror=True, rnd=.004) for x, z in ((.055, 1.98), (.215, 1.7))]
    ey = m.part('eyes', h=.02, mat='glow', col='#ffb12a', bone='head', rigid=True, noAO=True); ey.ellipsoid((.245, 1.325, 1.8), (.1, .05, .055), rot=(0, 34, 22), mirror=True); fm = m.part('maw', h=.04, mat='glow', col=FIRE, bone='head', rigid=True, noAO=True); fm.box((0, 1.0, 1.76), (.17, .035, .2), rnd=.02)
    hn = m.part('horns', h=.042, mat='horn', col='#4e4038', bone='head', mirror=True, disp=('rings', .008, 9), paint=lambda v: v.col.__setitem__(slice(None), v.col * (1 - np.clip((v.z - 1.75) * 2.4, 0, .85))[:, None] + lin('#a89a80') * np.clip((v.z - 1.75) * 2.4, 0, .85)[:, None]))
    hn.tube([(.26, 1.46, 1.36, .15), (.6, 1.62, 1.14, .165), (.92, 1.44, 1.02, .15), (1.03, 1.1, 1.2, .125), (.95, .92, 1.55, .1), (.84, 1.0, 1.9, .065), (.82, 1.16, 2.12, .01)], n=26)
    hb = m.part('hornbands', h=.034, mat='gold', col=BRASS, bone='head', mirror=True, rigid=True); hb.torus((.38, 1.53, 1.27), .165, .036, rot=(0, 30, 74)); hb.torus((1.0, .99, 1.38), .125, .03, rot=(66, 0, 14))
    er = m.part('ears', h=.032, mat='skin', col=HIDE, bone='ear*', mirror=True); er.tube([(.28, 1.55, 1.1, .05), (.36, 1.72, .98, .075), (.4, 1.86, .88, .01)], flat=1.5, side=(1, -.3, .4), n=7)

    # ---- armour: three neck plates like a pangolin, a haunch plate, knee cops
    pl = m.part('plates', h=.044, mat='iron', col=IRON, rigid=True, paint=rust); pt = m.part('platetrim', h=.032, mat='gold', col=BRASS, rigid=True); sp = m.part('spikes', h=.034, mat='steel', col='#8a8690', rigid=True)
    for i, (z, y, r, bn, a) in enumerate(((1.12, 1.27, .5, 'neck', 17), (.82, 1.36, .6, 'neck', 12), (.5, 1.4, .69, 'chest', 6))):
        R = rotm((90 + a, 0, 0)); rear = np.array([0, y, z]) + R @ np.array([0, -.17, 0])
        with pl.group(): pl.cone((0, y, z), r + .075, r - .1, .18, rot=(90 + a, 0, 0), ez=.96, rnd=.02); pl.cone((0, y, z), r + .0, r - .17, .26, rot=(90 + a, 0, 0), ez=.96, op='sub'); pl.plane((0, -1, 0), y - .18, op='clip')
        for q in pl.nodes[-5:]: q.bone = q.boneM = m.bi[bn]
        with pt.group(): pt.torus(rear, r + .07, .042, rot=(90 + a, 0, 0), ez=.96); pt.plane((0, -1, 0), y - .12, op='clip')
        for q in pt.nodes[-4:]: q.bone = q.boneM = m.bi[bn]
        sp.tube([(0, y + r - .06, z - .02, .1), (0, y + r + .13, z - .06, .07), (0, y + r + .32 - .03 * i, z - .2, .008)], n=7, bone=bn)
        for s in (1, -1): sp.tube([(s * (r * .72), y + r * .62, z - .02, .062), (s * (r * .72 + .11), y + r * .62 + .1, z - .06, .042), (s * (r * .72 + .19), y + r * .62 + .22, z - .13, .007)], n=6, bone=bn)
    kn = m.part('kneecops', h=.036, mat='iron', col=IRON, mirror=True, rigid=True, paint=rust); kn.ellipsoid((.545, .62, .7), (.17, .2, .1), bone='legFL*'); kn.cone((.56, .66, .86), .06, .006, .1, rot=(76, 0, 0), bone='legFL*')
    with kn.group(): kn.ellipsoid((.46, 1.1, -.94), (.32, .44, .44), shell=.045, bone='legU*'); kn.plane((-1, 0, 0), (.52, 0, 0), op='clip'); kn.plane((0, -1, 0), .86, op='clip')
    for q in kn.nodes[-5:]: q.bone, q.boneM = m._bone('legU*', True)
    gi = m.part('girths', h=.036, mat='leather', col=LEA, bone='spine', rigid=True); [gi.torus((0, 1.18, z), .63, .042, rot=(90, 0, 0), ez=.875, ry=2.1) for z in (-.02, -.72)]

    # ---- the tower
    w = m.part('planks', h=.05, mat='wood', col=WOOD, bone='tower', rigid=True, paint=lambda v: v.col.__imul__((.8 + .22 * np.sign(np.sin((v.x + v.z) * 21)) * (np.abs(v.nrm[:, 1]) < .5))[:, None]))
    with w.group(): w.box((0, 2.2, -.45), (.56, .5, .54), taper=(-.1, -.1), rnd=.02); w.box((0, 2.5, -.45), (.4, .42, .4), op='sub'); w.box((0, 2.14, .1), (.21, .17, .2), op='sub', k=.03)
    w.box((0, 1.72, -.45), (.62, .06, .64), rnd=.02); w.box((.5, 1.62, -.45), (.12, .11, .6), rnd=.04, mirror=True)
    for x, y, z, a, L, bx in ((.0, 1.93, .125, 3, .5, 0), (.02, 2.42, .11, -4, .47, 0)): w.box((x, y, z), (L, .055, .03), rot=(0, 0, a), col=WOOD2)
    w.box((.555, 2.24, -.45), (.03, .06, .62), rot=(38, 0, 0), col=WOOD2, mirror=True); w.box((.555, 2.24, -.45), (.03, .06, .62), rot=(-38, 0, 0), col=WOOD2, mirror=True)
    c = m.part('crown', h=.046, mat='wood', col=WOOD2, bone='top', rigid=True)  # flared fighting deck with merlons
    with c.group(): c.box((0, 2.74, -.45), (.6, .09, .6), taper=(.12, .12), rnd=.02); c.box((0, 2.8, -.45), (.47, .14, .47), op='sub')
    for x in (-.52, 0, .52): c.box((x, 2.9, .11), (.12, .11, .055), rnd=.015); c.box((x, 2.9, -1.01), (.12, .11, .055), rnd=.015)
    for z in (-.45,): c.box((.56, 2.9, z), (.055, .11, .13), rnd=.015, mirror=True)
    ib = m.part('bands', h=.036, mat='iron', col=IRON, rigid=True, paint=rust)
    for y, hx, bn in ((2.62, .53, 'top'), (1.84, .575, 'tower')):
        with ib.group(): ib.box((0, y, -.45), (hx + .025, .045, hx + .01), rnd=.012); ib.box((0, y, -.45), (hx - .05, .2, hx - .065), op='sub')
        for q in ib.nodes[-4:]: q.bone = q.boneM = m.bi[bn]
    [ib.box((s * .5, 2.2, z), (.06, .42, .06), rnd=.012, bone='tower') for s in (1, -1) for z in (.06, -.96)]
    # furnace: a second mouth above the first, and an open coal pit on the deck
    gr = m.part('furnace', h=.04, mat='glow', col=FIRE, bone='tower', rigid=True, noAO=True); gr.box((0, 2.14, .0), (.2, .16, .05), rnd=.02); bz = m.part('bars', h=.03, mat='iron', col='#3a3840', bone='tower', rigid=True); [bz.box((x, 2.14, .1), (.02, .2, .022), rnd=.006) for x in (-.13, 0, .13)]; bz.torus((0, 2.14, .1), .225, .034, rot=(90, 0, 0), ez=.85)
    co = m.part('coals', h=.05, mat='ember', col='#ff5a12', bone='top', rigid=True, disp=('plates', .05, 7), paint=lambda v: (v.col.__imul__(np.clip(.25 + (v.cur + .5) * .9, .12, 1.2)[:, None]), v.em.__iadd__(np.clip(.4 + v.cur * 2, 0, 1.6)))); co.ellipsoid((0, 2.68, -.42), (.44, .15, .42))
    ch = m.part('chimneys', h=.04, mat='iron', col='#4a4852', bone='chim*', mirror=True, rigid=True, paint=rust); ch.tube([(.33, 2.45, -.98, .115), (.345, 2.85, -1.0, .105), (.38, 3.12, -1.06, .12)], n=8); ch.cone((.39, 3.18, -1.075), .12, .175, .06, rot=(-12, 0, -8)); ch.cone((.392, 3.22, -1.08), .1, .12, .06, rot=(-12, 0, -8), op='sub'); ch.torus((.345, 2.82, -1.0), .125, .028)
    cg = m.part('chimglow', h=.04, mat='glow', col=FIRE, bone='chim*', mirror=True, rigid=True, noAO=True); cg.cyl((.39, 3.185, -1.075), .1, .025, rot=(-12, 0, -8))

    # ---- wheels: solid oak, iron tyres, hub spikes that keep the infantry honest
    wh = m.part('wheelwood', h=.046, mat='wood', col=WOOD2, bone='wheel*', mirror=True, rigid=True); wh.cyl((1.0, .54, -.86), .48, .075, rot=(0, 0, 90), rnd=.012); [wh.box((1.075, .54, -.86), (.035, .42, .075), rot=(a, 0, 0), col=WOOD) for a in (0, 90)]
    wi = m.part('tyres', h=.04, mat='iron', col=IRON, bone='wheel*', mirror=True, rigid=True, paint=rust)
    with wi.group(): wi.cyl((1.0, .54, -.86), .54, .1, rot=(0, 0, 90), rnd=.015); wi.cyl((1.0, .54, -.86), .44, .2, rot=(0, 0, 90), op='sub')
    wi.cyl((1.08, .54, -.86), .16, .07, rot=(0, 0, 90)); wi.cone((1.26, .54, -.86), .09, .008, .16, rot=(0, 0, -90)); [wi.box((1.0, .54 + .545 * np.cos(a), -.86 + .545 * np.sin(a)), (.085, .035, .05), rot=(np.degrees(a), 0, 0)) for a in np.radians(np.arange(0, 360, 45))]
    ax = m.part('axle', h=.045, mat='wood', col=WOOD2, bone='tower', mirror=True, rigid=True); ax.capsule((.6, 1.7, -.66), (.86, .66, -.84), .06, .055); ax.capsule((.6, 1.7, -1.0), (.86, .66, -.9), .055, .05)

    # ---- the owner's banners, slung out over the flanks so the sky can read them
    def banner(v): e = (np.abs(v.z - .1) > .35) | (v.y < .98 + .0 * v.z) ; v.col[np.abs(np.abs(v.z - .1) - .3) < .035] *= .3; weigh(m, v, -v.y, [(-1.95, 'ban.L'), (-1.35, 'banB.L')], v.x > 0); weigh(m, v, -v.y, [(-1.95, 'ban.R'), (-1.35, 'banB.R')], v.x < 0)
    bn = m.part('banner', h=.036, mat='team', col=TEAM, bone='ban*', mirror=True, k=.05, paint=banner); path = [(.58, 2.14), (.8, 1.98), (.99, 1.72), (1.09, 1.4)]
    for (x0, y0), (x1, y1) in zip(path, path[1:]): bn.box(((x0 + x1) / 2, (y0 + y1) / 2, .1), (.022, np.hypot(x1 - x0, y1 - y0) / 2 + .015, .4), rot=(0, 0, np.degrees(np.arctan2(-(x1 - x0), y1 - y0))))
    bn.extrude([(-.4, .05), (.4, .05), (.4, -.42), (.2, -.3), (0, -.52), (-.2, -.3), (-.4, -.42)], .022, at=(1.115, 1.38, .1), rot=(0, 90, 5))
    bp = m.part('bannerbits', h=.032, mat='gold', col=BRASS, mirror=True, rigid=True); bp.capsule((.6, 2.16, -.34), (.6, 2.16, .54), .035, .035, bone='tower'); bp.sphere((.6, 2.16, .56), .055, bone='tower'); bp.torus((1.02, 1.74, .1), .17, .034, rot=(0, 0, -53), bone='ban*'); bp.cone((1.07, 1.775, .1), .1, .012, .08, rot=(0, 0, -53), bone='ban*', mat='steel', col='#8a8690')

    # ---- chains: they think these hold it
    cn = m.part('chains', h=.034, mat='iron', col='#918c9a', mirror=True, disp=('lump', .012, 24), paint=lambda v: weigh(m, v, v.z, [(.2, 'tower'), (.45, 'chest'), (.8, 'neck'), (1.1, 'neck'), (1.35, 'head')]))
    cn.tube([(.44, 1.98, .1, .04), (.43, 2.06, .34, .04), (.4, 1.97, .68, .04), (.34, 1.84, 1.0, .04), (.27, 1.64, 1.36, .04)], n=18, bone='head')
    pd = m.part('pendant', h=.036, mat='team', col=TEAM, bone='pend', rigid=True); pd.extrude([(-.3, .3), (.3, .3), (.32, -.42), (0, -.62), (-.32, -.42)], .022, at=(0, 2.1, -1.06), rot=(6, 0, 0))
    return m
