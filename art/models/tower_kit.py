"""Tarvek's workshop: footing, oak, brass, iron, rope, gears and pennant shared by the seven towers."""
from sculpt import *
from necro import Lean
from extra import hoop, unit

OAK, OAK2, BRASS, COPPER, IRON, ROPE, STONE, STONE2 = '#5e3d24', '#47301f', '#b4863a', '#b0603a', '#56545f', '#a58a5c', '#7b766c', '#605c58'
TOP = .4                                   # footing height


def rust(v):
    n = np.sin(v.x * 13 + 2 * np.sin(v.y * 7)) * np.sin(v.y * 11 + v.z * 9 + 1.5 * np.sin(v.x * 9)); w = np.clip((n - .3) * 1.5, 0, .6); v.col[:] = v.col * (1 - w[:, None]) + lin('#8a4a26') * w[:, None]
def grain(v): v.col[:] *= (.82 + .3 * np.sin(v.x * 19 + 2 * np.sin(v.y * 8)) * np.sin(v.z * 17 + v.y * 5))[:, None]
def moss(v):
    n = np.sin(v.x * 7 + 1.7 * np.sin(v.z * 5)) * np.sin(v.z * 6 - v.x * 2); v.col[:] *= (.85 + .25 * np.sin(v.x * 11) * np.sin(v.y * 17 + v.z * 9))[:, None]
    w = np.clip((n - .35) * 2, 0, .8) * np.clip(v.nrm[:, 1] * 1.5, 0, 1); v.col[:] = v.col * (1 - w[:, None]) + lin('#56702e') * w[:, None]


def tower(name, bones, height, R=.9, budget=3700, info=None, top=TOP):
    """bones: extra bones on top of root/base/body/flag/flag2; 'flag' position comes from bones['flag']"""
    B = {'root': (None, (0, 0, 0)), 'base': ('root', (0, 0, 0)), 'body': ('base', (0, top, 0)), **bones}
    w = R + 1.0
    m = Lean(name, B, height, bounds=((-w - .3, -.1, -w - .2), (w + .3, height + .4, w + .5)), info=info or {})
    m.budget = budget; m.keep = {}
    footing(m, R, top); return m


def footing(m, R, top):
    f = m.part('footing', h=.078 * max(1, R / 1.1), mat='stone', col=STONE, bone='base', rigid=True, paint=moss)
    f.cyl((0, top * .42, 0), R * .9, top * .42, rnd=.03)
    n = int(round(R * 13))
    for i in range(n):
        a = i / n * 2 * np.pi; h = top * (.36 + .06 * ((i * 7) % 3))
        f.box((R * .88 * np.sin(a), h, R * .88 * np.cos(a)), (R * np.pi / n * .9, h, R * .12), rot=(0, np.degrees(a), 0), rnd=.045, col=STONE if i % 3 else STONE2)
    f.cyl((0, top - .03, 0), R * .7, .045, rnd=.02, col=STONE2)


def wood(m, name, bone='body', h=.06, col=OAK, **o): return m.part(name, h=h, mat='wood', col=col, bone=bone, rigid=True, paint=grain, **o)
def brass(m, name, bone='body', h=.045, col=BRASS, **o): return m.part(name, h=h, mat='gold', col=col, bone=bone, rigid=True, **o)
def iron(m, name, bone='body', h=.055, col=IRON, **o): return m.part(name, h=h, mat='iron', col=col, bone=bone, rigid=True, paint=o.pop('paint', rust), **o)
def rope(m, name, bone='body', h=.028, col=ROPE, **o): return m.part(name, h=h, mat='leather', col=col, bone=bone, rigid=True, **o)
def glow(m, name, col, bone='body', h=.045, mat='glow', **o): return m.part(name, h=h, mat=mat, col=col, bone=bone, rigid=True, noAO=True, **o)


def gear(p, c, r, axis='x', teeth=8, th=.045, **o):
    c = np.asarray(c, float); rot = {'x': (0, 0, 90), 'y': (0, 0, 0), 'z': (90, 0, 0)}[axis]
    p.cyl(c, r * .84, th, rot=rot, **o)
    for i in range(teeth):
        a = i / teeth * 2 * np.pi; u, v = r * .9 * np.cos(a), r * .9 * np.sin(a)
        d = {'x': (0, u, v), 'y': (u, 0, v), 'z': (u, v, 0)}[axis]; ang = np.degrees(a)
        e = {'x': (ang, 0, 0), 'y': (0, -ang, 0), 'z': (0, 0, ang)}[axis]
        p.box(c + d, [r * .2 if i2 != 'xyz'.index(axis) else th for i2 in range(3)], rot=e, **o)
    p.cyl(c, r * .25, th * 2.2, rot=rot, **o)


def pennant(m, at, pole=1.0, L=.62, H=.36, name='pennant'):
    """pole rising from `at` (the 'flag' bone), cloth streaming back toward -Z on flag / flag2"""
    x, y, z = at; ty = y + pole
    p = m.part(name + 'pole', h=.032, mat='wood', col=OAK2, bone='flag', rigid=True); p.capsule((x, y - .1, z), (x, ty, z), .032, .028)
    b = m.part(name + 'knob', h=.03, mat='gold', col=BRASS, bone='flag', rigid=True); b.sphere((x, ty + .04, z), .065)
    mid = z - L * .5
    c = m.part(name, h=.04, mat='team', col='#d4d4d4', bone='flag', rigid=True, disp=None)
    c.extrude([(0, 0), (L * .52, -H * .15), (L * .52, -H * .85), (0, -H)], .022, at=(x, ty - .03, z), rot=(0, 90, 0))
    c.extrude([(L * .48, -H * .13), (L, -H * .2), (L * .78, -H * .5), (L, -H * .82), (L * .48, -H * .87)], .022, at=(x, ty - .03, z), rot=(0, 90, 0), bone='flag2')


def flagbones(at, pole=1.0, L=.62, parent='body'):
    x, y, z = at; return {'flag': (parent, (x, y, z)), 'flag2': ('flag', (x, y + pole, z - L * .5))}


def crossbow_bones(o, s=1.0, parent='body'):
    x, y, z = o; at = lambda a, b, c: (x + a * s, y + b * s, z + c * s)
    return {'limbL': (parent, at(.18, .08, .6)), 'limbR': (parent, at(-.18, .08, .6)), 'strL': ('limbL', at(1.15, .1, .26)), 'strR': ('limbR', at(-1.15, .1, .26)),
            'bolt': (parent, at(0, .17, 0)), 'winch': (parent, at(0, .02, -.78))}


def crossbow(m, o, s=1.0, parent='body', tag='x'):
    """one enormous crossbow, stock centred on `o`, aimed +Z, string drawn and bolt loaded"""
    o = np.asarray(o, float); at = lambda a, b, c: o + np.array([a, b, c]) * s
    w = wood(m, tag + 'stock', parent, h=.055 * s ** .5)
    w.box(at(0, 0, 0), np.array([.15, .1, .95]) * s, rnd=.03); w.box(at(0, -.1, -.5), np.array([.11, .09, .38]) * s, rnd=.03, col=OAK2)
    w.box(at(0, .03, .66), np.array([.27, .13, .12]) * s, rnd=.04, col=OAK2)
    br = brass(m, tag + 'fit', parent)
    for z in (-.9, -.25, .3, .93): br.box(at(0, 0, z), np.array([.17, .115, .035]) * s, rnd=.012)
    br.box(at(0, .14, -.47), np.array([.07, .07, .055]) * s, rnd=.015)
    for sx, sd in ((1, 'L'), (-1, 'R')):
        lb = wood(m, tag + 'limb' + sd, 'limb' + sd, h=.045, col='#7a4e2a')
        lb.tube([(*at(sx * .16, .09, .62), .1 * s), (*at(sx * .5, .1, .66), .095 * s), (*at(sx * .86, .1, .52), .075 * s), (*at(sx * 1.15, .1, .26), .055 * s)], n=14)
        cp = brass(m, tag + 'cap' + sd, 'limb' + sd, h=.035); cp.sphere(at(sx * 1.15, .1, .26), .085 * s); cp.sphere(at(sx * .55, .1, .66), .11 * s)
        rp = rope(m, tag + 'str' + sd, 'str' + sd, h=.022); rp.capsule(at(sx * 1.15, .11, .26), at(0, .15, -.45), .028 * s, .028 * s)
    bw = wood(m, tag + 'shaft', 'bolt', h=.032, col='#8a6438'); bw.capsule(at(0, .17, -.44), at(0, .17, 1.05), .048 * s, .048 * s)
    bi = iron(m, tag + 'head', 'bolt', h=.032, col='#9a98a4'); bi.cone(at(0, .17, 1.2), .13 * s, .008, .2 * s, rot=(90, 0, 0))
    fl = m.part(tag + 'fletch', h=.028, mat='leather', col='#d8c79a', bone='bolt', rigid=True)
    for r in (0, 90): fl.box(at(0, .17, -.3), (np.array([.11, .012, .13]) if r == 0 else np.array([.012, .11, .13])) * s, rnd=.006)
    wn = wood(m, tag + 'drum', 'winch', h=.04, col=OAK2); wn.cyl(at(0, .02, -.78), .11 * s, .27 * s, rot=(0, 0, 90))
    wi = iron(m, tag + 'crank', 'winch', h=.032)
    for sx in (1, -1):
        gear(wi, at(sx * .3, .02, -.78), .17 * s, 'x', 8, .035 * s)
        for a in (0, 90): wi.box(at(sx * .37, .02, -.78), np.array([.022, .27, .025]) * s, rot=(a + sx * 20, 0, 0), rnd=.01)
    mi = m.part(tag + 'rp', h=.025, mat='leather', col=ROPE, bone=parent, rigid=True); mi.capsule(at(0, .12, -.74), at(0, .15, -.47), .025 * s, .025 * s)
