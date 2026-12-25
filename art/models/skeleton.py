"""Skeleton Footman - an oversized grin under somebody else's helmet. T1 horde unit, <= 3k verts.
Pieces that touch live in different parts (bonesA / bonesB) and are rigid, so the body can fall to bits without rubber triangles."""
from sculpt import *

BONE, DIRT, DARK, IRON, RUST, WOOD, GLOW, TEAM = '#cbbd96', '#5e4a30', '#120c09', '#2c2b33', '#5a2c14', '#4f3018', '#8dff5a', '#9a9a9a'

def make():
    B = {
        'root': (None, (0, 0, 0)), 'hips': ('root', (0, .76, 0)), 'spine': ('hips', (0, .86, -.01)), 'chest': ('spine', (0, .98, 0)),
        'neck': ('chest', (0, 1.2, .01)), 'head': ('neck', (0, 1.26, .03)), 'jaw': ('head', (0, 1.32, .02)), 'eye*': ('head', (.074, 1.4, .13)), 'helm': ('head', (0, 1.46, 0)),
        'clav*': ('chest', (.07, 1.16, 0)), 'armU*': ('clav*', (.21, 1.15, 0)), 'armL*': ('armU*', (.32, .93, -.03)), 'hand*': ('armL*', (.42, .73, .05)),
        'sword': ('hand.R', (-.44, .68, .08)), 'shield': ('hand.L', (.47, .74, .1)),
        'legU*': ('hips', (.1, .73, 0)), 'legL*': ('legU*', (.13, .41, .04)), 'foot*': ('legL*', (.13, .09, -.03)),
        'flapF': ('hips', (0, .78, .13)), 'flapB': ('hips', (0, .78, -.13)),
    }
    m = Model('skeleton', B, 1.6, bounds=((-.85, -.05, -.6), (.85, 1.95, 1.0)), info={'tip': {'sword': [-.44, .68, .82]}, 'mouth': [0, 1.3, .2]})
    mix = lambda v, c, w: v.col.__setitem__(slice(None), v.col * (1 - w[:, None]) + lin(c) * w[:, None])
    to = lambda v, sel, mat, c: (v.mat.__setitem__(sel, MAT_ID[mat]), v.col.__setitem__(sel, lin(c)))

    def old(v): mix(v, DIRT, np.clip(-v.nrm[:, 1] * .4 + .05 + .22 * np.sin(v.x * 31 + v.y * 23) * np.sin(v.z * 27 - v.y * 17), 0, .6))
    def torso(v):
        old(v); c = (np.abs(v.x) < .3) & (v.y > .8) & (v.y < 1.26); crease = c & (v.cur < -.12); v.col[crease] = lin(DARK)
        hem = .072 + .1 * np.clip((v.y - 1.12) * 9, 0, 1); cloth = c & (np.abs(v.x) < hem); to(v, cloth, 'team', TEAM); v.col[cloth & (np.abs(v.x) > hem - .03)] = lin('#e8e8e8')
    A = m.part('bonesA', h=.043, mat='skin', col=BONE, k=0, rigid=True, paint=torso)
    for y, rx, ry, rz in ((1.155, .185, .06, .11), (1.06, .195, .058, .13), (.965, .168, .055, .118)): A.ellipsoid((0, y, 0), (rx, ry, rz), bone='chest')
    A.capsule((0, .83, 0), (0, 1.1, 0), .058, .1, bone='chest')
    A.capsule((.325, .91, -.03), (.415, .75, .045), .036, .036, bone='armL*', mirror=True); A.sphere((.32, .925, -.03), .05, bone='armL*', mirror=True, k=.02)
    A.capsule((.105, .67, 0), (.13, .45, .035), .037, .037, bone='legU*', mirror=True); A.sphere((.13, .425, .04), .058, bone='legU*', mirror=True, k=.02)
    A.capsule((.13, .05, -.05), (.145, .045, .13), .04, .054, fz=.8, bone='foot*', mirror=True)
    Bn = m.part('bonesB', h=.042, mat='skin', col=BONE, k=.02, rigid=True, paint=old)
    Bn.ellipsoid((0, .75, 0), (.14, .06, .1), bone='hips'); Bn.capsule((0, 1.19, 0), (0, 1.3, .02), .045, .045, bone='neck')
    Bn.capsule((.22, 1.13, 0), (.3, .98, -.025), .037, .036, bone='armU*', mirror=True); Bn.sphere((.215, 1.15, 0), .058, bone='armU*', mirror=True)
    Bn.capsule((.13, .35, .035), (.13, .13, -.025), .042, .036, bone='legL*', mirror=True); Bn.ellipsoid((.435, .7, .065), (.052, .055, .055), bone='hand*', mirror=True)

    # skull: huge, gleeful, two green coals for eyes
    def skull(v):
        old(v); pit = (((np.abs(v.x) - .075) / .064) ** 2 + ((v.y - 1.4) / .058) ** 2 < 1) & (v.z > .07); v.col[pit] = lin(DARK)
        v.col[(np.abs(v.x) < .021) & (np.abs(v.y - 1.342) < .022) & (v.z > .1)] = lin(DARK)
        t = (v.y < 1.312) & (v.z > .05); v.col[t & (np.abs(np.sin(v.x * np.pi / .06)) < .42)] = lin(DARK)
    S = m.part('skull', h=.0345, mat='skin', col=BONE, k=.03, bone='head', rigid=True, paint=skull)
    S.ellipsoid((0, 1.435, -.005), (.178, .148, .182)); S.ellipsoid((.095, 1.352, .1), (.062, .034, .058), mirror=True); S.ellipsoid((0, 1.318, .115), (.09, .044, .07)); S.capsule((.035, 1.452, .17), (.13, 1.468, .11), .025, .022, mirror=True, k=.015)
    S.ellipsoid((.076, 1.4, .17), (.052, .046, .065), mirror=True, op='sub', k=.008)
    e = m.part('eyes', h=.019, mat='glow', col=GLOW, bone='eye*', mirror=True, noAO=True, rigid=True, em=.5); e.sphere((.074, 1.4, .13), .0245)
    J = m.part('jaw', h=.036, mat='skin', col='#b5a67f', k=.02, bone='jaw', rigid=True, paint=lambda v: (old(v), v.col.__setitem__((v.y > 1.268) & (np.abs(np.sin(v.x * np.pi / .06)) < .42), lin(DARK)))); J.tube([(.112, 1.335, .02, .027), (.098, 1.262, .08, .03), (.048, 1.25, .16, .036), (0, 1.248, .172, .037)], mirror=True, n=8)

    # helmet: borrowed, dented, a size too big, padded out with a strip torn off the tabard
    def pot(v): i = v.mat == MAT_ID['iron']; mix(v, RUST, np.where(i, np.clip(.5 * np.sin(v.x * 19 + 1) * np.sin(v.z * 17 + v.y * 9) + .2, 0, .8), 0)); c = v.mat == MAT_ID['team']; v.col[c] *= (1 + .4 * np.sin(np.arctan2(v.x[c], v.z[c] + .03) * 7))[:, None]
    H = m.part('helm', h=.044, mat='iron', col=IRON, bone='helm', rigid=True, noAO=True, paint=pot) # noAO: it comes off when he dies, so the skull underneath must survive the culling
    with H.group(): H.ellipsoid((.012, 1.5, -.035), (.198, .165, .204), rot=(-17, 0, -8)); H.plane((.14, -1, .3), (0, 1.5, -.03), op='clip')
    H.sphere((.13, 1.68, .06), .08, op='sub', k=.03); H.capsule((-.012, 1.68, -.16), (-.03, 1.655, .1), .026, k=.01); H.torus((.012, 1.515, -.035), .196, .04, rot=(-17, 0, -8), mat='team', col='#b4b4b4'); H.capsule((.17, 1.47, -.13), (.235, 1.36, -.2), .042, .03, mat='team', col='#b4b4b4')

    # tattered flaps of the tabard, one rusty pauldron
    def rag(v): v.col[np.abs(v.x) > .08] = lin('#e8e8e8'); mix(v, DIRT, np.clip((.62 - v.y) * 3, 0, .6))
    F = m.part('flaps', h=.047, mat='team', col=TEAM, rigid=True, paint=rag)
    F.extrude([(-.11, .84), (.11, .84), (.12, .56), (.08, .49), (.04, .57), (0, .45), (-.05, .54), (-.09, .46), (-.12, .55)], .019, at=(0, 0, .12), bone='flapF'); F.extrude([(-.11, .84), (.11, .84), (.12, .6), (.07, .51), (.02, .6), (-.04, .49), (-.12, .58)], .019, at=(0, 0, -.12), bone='flapB')
    P = m.part('pauldron', h=.044, mat='iron', col=RUST, bone='clav.R', rigid=True); P.ellipsoid((-.215, 1.18, 0), (.105, .075, .11), rot=(0, 0, 20)); P.cone((-.235, 1.265, 0), .045, .01, .04, rot=(0, 0, 18))

    # chipped sword, held flat so it reads from above
    sw = m.part('sword', h=.0385, mat='steel', col='#6f6f78', bone='sword', rigid=True, paint=lambda v: mix(v, RUST, np.clip(.5 * np.sin(v.z * 21) + .1, 0, .6) * (v.z > .2)))
    sw.extrude([(-.035, .1), (.035, .1), (.045, .33), (.012, .365), (.045, .41), (.045, .58), (.012, .615), (.045, .66), (.035, .72), (0, .83), (-.042, .7), (-.045, .48), (-.018, .445), (-.045, .4)], .019, at=(-.44, .7, .08), R=[[1, 0, 0], [0, 0, 1], [0, 1, 0]])
    sw.capsule((-.44, .7, -.03), (-.44, .7, .16), .028, .028, mat='leather', col='#3a2417'); sw.box((-.44, .7, .17), (.095, .03, .03), mat='iron', col=RUST); sw.sphere((-.44, .7, -.045), .04, mat='iron', col=RUST)
    # round shield: planks, iron boss, a bite out of the rim
    def face(v): w = v.mat == MAT_ID['wood']; v.col[w] *= (1 + .5 * np.sign(np.sin(v.x[w] * 2 * np.pi / .15 + .8)))[:, None]; st = w & (np.abs(v.y - .74 - .35 * (v.x - .47)) < .05); v.col[st] = lin('#b8a980')
    sh = m.part('shield', h=.051, mat='wood', col=WOOD, bone='shield', rigid=True, paint=face)
    sh.cyl((.47, .74, .16), .235, .026, rot=(90, 0, 0)); sh.torus((.47, .74, .165), .235, .032, rot=(90, 0, 0), mat='iron', col=IRON); sh.sphere((.47, .74, .175), .075, mat='iron', col='#6a6a74'); sh.sphere((.69, .92, .16), .08, op='sub')
    return m
