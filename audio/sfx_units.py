"""The horde. Every monster can be told apart with the eyes shut: a throat (or none), a weight, a material.
u.<id>.attack / .die / .spawn, plus its special moves by engine name (smash, heal, rally, raise, ram, spit, slam, roar, charge)."""
from fx import *

S = Shelf('sfx_units', pr=3, rv=.2, jit=.06)
ATK = dict(max=4, cd=.07, pr=2)
DIE = dict(max=5, cd=.045, pr=3)
GROWL = dict(max=2, cd=.25, pr=3)
BIG = dict(max=2, cd=.1, pr=6)
LOOP = dict(max=1, pr=4, jit=0, rv=.18)


def body(r, f=95, gear='bone', g=.3):
    """a body hits the road"""
    return lay((thud(r, .22, f, .12, .7), 0, 1), (knock(r, f * 6, .14, .07), 0, .5), (grains(r, .2, [(0, 200), (.2, 8)], gear, 900, .8), .01, g))


# ------------------------------------------------------------------ goblin: a nasty little nose
def gob(r, d, f, v='A', a=None, **k): return voc(r, d, f, v, a, 1.5, .85, .2, jit=.03, shim=.15, sub=.25, bw=.9, pres=6, **k)


@S('u.goblin.attack', -28, 2, **ATK)
def _(r, i): return lay((gob(r, .19, [(0, 350), (.05, 540 + 60 * i), (.19, 300)], [(0, 'i'), (.06, 'A')]), 0, .9), (whoosh(r, .12, (700, 2000, 900), .5, 1.8), .06, .5))


from nov import pipes as choir, ranks


@S('u.goblin.die', -24, 3, **DIE)
def _(r, i):
    f = ([(0, 420), (.07, 690), (.34, 230)], [(0, 610), (.1, 520), (.16, 640), (.36, 210)], [(0, 360), (.12, 470), (.3, 190)])[i]; return lay((gob(r, .36, f, [(0, 'A'), (.15, 'a'), (.36, 'o')], [(0, 0), (.012, 1), (.2, .7), (.36, 0)]), 0, 1), (body(r, 140, 'coin', .2), .2, .55))


@S('u.goblin.spawn', -28, **GROWL)
def _(r, i):
    m = Mix()
    for k in range(4): m.add(gob(r, .09, [(0, 480 - 30 * k), (.09, 390 - 30 * k)], 'e', hump(.09, .3)), .095 * k, 1 - .15 * k)
    return m.out()


# ------------------------------------------------------------------ skeleton: no throat at all
@S('u.skeleton.attack', -29, 2, **ATK)
def _(r, i): return lay((grains(r, .2, [(0, 160), (.2, 60)], 'bone', 860 + 90 * i, .5), 0, .8), (whoosh(r, .16, (420, 1400, 520), .5, 1.5), .03, .6), (hit(r, .16, 'sword', 940, .08, .6), .1, .25))


@S('u.skeleton.die', -24, 3, **DIE)
def _(r, i):
    m = Mix()
    for k, at in enumerate((.02, .1 + .03 * i, .2, .31 + .03 * i)): m.add(hit(r, .16, 'bone', (620, 760, 980, 700)[(k + i) % 4], 1.3, .8), at, .9 - .16 * k)
    return lay((knock(r, 900, .1, .05), 0, .6), (grains(r, .46, [(0, 420), (.12, 130), (.46, 8)], 'bone', 800, .8, 1.1), 0, .8), (m.out(), 0, .7), (thud(r, .14, 150, .07), 0, .4))


@S('u.skeleton.spawn', -29, **GROWL)
def _(r, i): return lay((grains(r, .4, [(0, 30), (.2, 170), (.4, 20)], 'bone', 820, .8), 0, 1), (hit(r, .08, 'bone', 1150, .8, .9), .3, .7), (hit(r, .08, 'bone', 1090, .8, .9), .37, .8), (whisper(r, .36, [(0, 'o'), (.36, 'a')], .95), 0, .3))


# ------------------------------------------------------------------ wolf
@S('u.wolf.attack', -27, 2, **ATK)
def _(r, i): return lay((voc(r, .2, [(0, 84 + 8 * i), (.2, 122)], [(0, 'r'), (.16, 'A')], [(0, 0), (.04, .8), (.17, 1), (.2, 0)], .98, .85, .5, jit=.06, shim=.35, sub=.6, grl=.75, grate=39, drive=2), 0, .9), (hit(r, .08, 'bone', 980, .7, .9), .17, .7), (knock(r, 1200, .08, .035), .17, .8))


@S('u.wolf.die', -24, 2, **DIE)
def _(r, i):  # a yelp, then nothing
    f = ([(0, 520), (.05, 980), (.16, 620)], [(0, 640), (.06, 1080), (.2, 560)])[i]; return lay((voc(r, .2, f, [(0, 'A'), (.2, 'i')], hump(.2, .25, .6, 1.2), 1.15, .6, .15, jit=.02, shim=.08), 0, 1), (voc(r, .2, [(0, 640), (.2, 380)], 'u', hump(.2, .2, .6, 1.4), 1.1, .4, .3), .19, .4), (body(r, 118, 'bone', .1), .17, .6))


@S('u.wolf.spawn', -26, **GROWL)
def _(r, i): return verb(voc(r, .85, [(0, 290), (.2, 505), (.55, 530), (.85, 350)], [(0, 'u'), (.3, 'o'), (.85, 'u')], [(0, 0), (.12, .8), (.5, 1), (.85, 0)], 1.05, .4, .16, jit=.006, shim=.03, pres=4), 'lane', .3, .15)


# ------------------------------------------------------------------ imp: a firework with teeth
@S('u.imp.attack', -29, 2, **ATK)
def _(r, i): return lay((voc(r, .17, [(0, 620), (.05, 900 + 90 * i), (.17, 560)], [(0, 'A'), (.17, 'e')], None, 1.38, .85, .4, jit=.05, shim=.25, sub=.4), 0, .8), (sizzle(r, .16, hump(.16, .5)), .02, .3))


@S('u.imp.spawn', -29, **GROWL)
def _(r, i):
    m = Mix()
    for k in range(5): m.add(voc(r, .07, [(0, 820 + 60 * (k % 2)), (.07, 640)], 'V', hump(.07, .3), 1.7, .7, .3, jit=.03, shim=.15), .07 * k, 1 - .1 * k)
    return lay((m.out(), 0, 1), (sizzle(r, .4, hump(.4, .5)), 0, .2))


@S('u.imp.fuse', -23, max=3, cd=.05, pr=5)
def _(r, i):  # it knows. it is delighted
    d = .62; e = np.linspace(.3, 1, ns(d)) ** 1.6; return lay((sizzle(r, d, e, 46), 0, .8), (voc(r, d, [(0, 430), (d, 1050)], [(0, 'e'), (d, 'i')], e, 1.65, .8, .3, jit=.05, shim=.3, sub=.4, grl=.4, grate=52) * e, 0, .6), (scurry(r, d, [(0, 60), (d, 260)], 1500), 0, .25))


@S('u.imp.die', -17, 2, push=9, max=4, cd=.05, pr=5, duck=.05)
def _(r, i): return lay((boom(r, .7, 84 - 8 * i, .6, 5600, .15), 0, 1), (fire(r, .6, dec(.6, .55, .005), 1., .9), .01, .5), (voc(r, .1, [(0, 1000), (.1, 700)], 'i', None, 1.65, .8, .3, jit=.05, shim=.3), 0, .25), (grains(r, .5, [(0, 260), (.5, 6)], 'wood', 1000, .9, .5), .02, .3))


# ------------------------------------------------------------------ ogre: a belly with a club
def ogr(r, d, f, v, a=None, **k): return voc(r, d, f, v, a, .7, .72, .35, jit=.04, shim=.2, sub=.55, grl=.35, grate=27, bw=1.2, drive=1.8, **k)


@S('u.ogre.attack', -23, 2, **ATK)
def _(r, i): return lay((ogr(r, .3, [(0, 74), (.08, 104 + 8 * i), (.3, 62)], [(0, 'V'), (.1, 'a'), (.3, 'o')]), 0, .9), (whoosh(r, .36, (90, 480, 130), .6, 1., body=1.), .08, .7))


@S('u.ogre.die', -20, 2, **{**DIE, 'max': 3, 'pr': 5})
def _(r, i): return lay((ogr(r, .72, ([(0, 128), (.15, 150), (.72, 46)], [(0, 96), (.1, 138), (.4, 90), (.72, 42)])[i], [(0, 'a'), (.3, 'o'), (.72, 'u')]), 0, .85), (slam(r, .45, .9, 60, 'stone', 160, .3, .25), .5, .9), (squelch(r, .2, (110, 500), 12) * hump(.2, .3), .54, .3))


@S('u.ogre.spawn', -24, **GROWL)
def _(r, i): return ogr(r, .7, [(0, 78), (.2, 118), (.5, 104), (.7, 66)], [(0, 'o'), (.2, 'a'), (.7, 'o')])


@S('u.ogre.smash', -20, **BIG)
def _(r, i): return lay((ogr(r, .5, [(0, 88), (.5, 168)], [(0, 'o'), (.5, 'a')], np.linspace(.4, 1, ns(.5))), 0, 1), (whoosh(r, .5, (80, 320, 620), .85, 1., body=1.), 0, .6))


@S('u.ogre.smash.hit', -15, push=9, **BIG)
def _(r, i): return lay((slam(r, .7, 1.15, 52, 'stone', 560, .7, .5), 0, 1), (hit(r, .3, 'plank', 124, 1., .6), 0, .6))


# ------------------------------------------------------------------ grave priest: breath through a cracked bell
@S('u.priest.attack', -27, 2, **ATK)
def _(r, i): return lay((whisper(r, .3, [(0, 'u'), (.12, 'a'), (.3, 'i')], 1.05, dec(.3, .35, .02)), 0, .8), (fm([(0, 660 + 60 * i), (.3, 420)], 1.01, 1.2, .3) * dec(.3, .28, .01), 0, .5), (whoosh(r, .28, (900, 1500, 420), .2, 2), 0, .5))


@S('u.priest.die', -23, 2, **DIE)
def _(r, i): return lay((hit(r, .9, 'bell', 311 - 20 * i, .35, .6), 0, .9), (rev(whisper(r, .4, [(0, 'a'), (.4, 'u')], 1.05, dec(.4, .4))), 0, .35), (cloth(r, .34, (160, 900), .3), .12, .7), (grains(r, .3, [(0, 180), (.3, 10)], 'bone', 700), .2, .5))


@S('u.priest.spawn', -27, **GROWL)
def _(r, i): return lay((hit(r, 1., 'bell', 220, .5, .4), 0, .9), (chain(r, .4, 60, 1200, .3), .05, .4), (cloth(r, .4, (160, 800), .3), .1, .4), (N(lp(noise(r, .7, -5), 240)) * hump(.7, .4), 0, .3))


@S('u.priest.heal', -26, max=2, cd=.2, pr=3)
def _(r, i): return lay((rev(whisper(r, .4, [(0, 'a'), (.4, 'u')], 1.05, dec(.4, .5))), 0, .5), (shimmer(r, .55, [note('D5'), note('F5')], 700, 2100, 8, .12, .3), .05, .5), (hit(r, .45, 'bell', 587, .12, .4), .12, .3))


# ------------------------------------------------------------------ banner wraith: a dead regiment's horn and cloth
@S('u.banner.attack', -28, 2, **ATK)
def _(r, i): return lay((whoosh(r, .3, (260, 1100 + 150 * i, 340), .5, 1.6, edge=.3), 0, .9), (whisper(r, .28, [(0, 'a'), (.28, 'o')], .95), 0, .35), (chain(r, .2, 60, 1200), .05, .2))


@S('u.banner.die', -23, 2, **DIE)
def _(r, i): return lay((N(grains(r, .3, 700, 'shell', 1300, .6, .3) * hump(.3, .3)), 0, .45), (cloth(r, .5, (120, 900), .3), .1, .6), (voc(r, .6, [(0, 250 + 30 * i), (.6, 104)], [(0, 'a'), (.6, 'u')], dec(.6, .8, .03), .95, .3, .9, jit=.02, shim=.1), 0, .7), (hit(r, .3, 'plank', 190, .8, .6), .36, .6))


@S('u.banner.spawn', -23, max=2, cd=.4, pr=4)
def _(r, i): return lay((verb(chord(brass, r, 'A2 D3', .62, .6, kind='horn', n=2), 'lane', .45, .2), 0, .8), (cloth(r, .3, (150, 1100)), .1, .4), (whisper(r, .6, [(0, 'u'), (.6, 'o')], .9), 0, .2))


@S('u.banner.rally', -20, max=2, cd=.4, pr=5)
def _(r, i): return lay((tune(brass, r, 'D3@0:.14 A3@.15:.42', .8, kind='horn', n=3), 0, .8), (cloth(r, .3, (150, 1200)), .05, .5), (thud(r, .2, 84, .13), .15, .5))


# ------------------------------------------------------------------ frost revenant
@S('u.revenant.attack', -26, 2, **ATK)
def _(r, i): return lay((whoosh(r, .3, (240, 1000, 320), .5, 1.4, body=.6), 0, .8), (grains(r, .26, [(0, 40), (.13, 240), (.26, 30)], 'ice', 1050 + 120 * i, .7), .04, .5), (whisper(r, .26, [(0, 'u'), (.26, 'a')], .85), 0, .35))


@S('u.revenant.die', -21, 2, **DIE)
def _(r, i): return lay((crack(r, .06, 900, 6500, .035), 0, .6), (grains(r, .6, [(0, 620), (.1, 200), (.6, 8)], 'ice', 820 + 90 * i, 1., 1.3), 0, 1), (knock(r, 760, .16, .09), 0, .6), (whisper(r, .55, [(0, 'a'), (.55, 'u')], .85, dec(.55, .6, .02)), .04, .45), (body(r, 92, 'ice', .3), .16, .5))


@S('u.revenant.spawn', -27, **GROWL)
def _(r, i): return lay((whisper(r, .6, [(0, 'u'), (.25, 'a'), (.6, 'o')], .82), 0, .7), (wind(r, .6, 720, 12, 2, hump(.6, .5)), 0, .3), (grains(r, .55, [(0, 20), (.3, 120), (.55, 10)], 'ice', 900, .9), 0, .5), (creak(r, .4, [(0, 30), (.4, 80)], 'ice', 600, .4, .6), .1, .3))


# ------------------------------------------------------------------ harpy
def harp_(r, d, f, a=None): return voc(r, d, f, [(0, 'e'), (d * .4, 'A'), (d, 'i')], a, 1.45, .92, .3, jit=.05, shim=.3, sub=.5, grl=.4, grate=66, drive=2, pres=3)


@S('u.harpy.attack', -27, 2, **ATK)
def _(r, i): return lay((harp_(r, .24, [(0, 560), (.07, 830 + 80 * i), (.24, 500)]), 0, .8), (whoosh(r, .14, (900, 2200, 900), .5, 1.8), .06, .5))


@S('u.harpy.die', -23, 2, **DIE)
def _(r, i): return lay((harp_(r, .48, [(0, 900), (.08, 1050 - 90 * i), (.48, 330)]), 0, .85), (flap(r, .18, 170), .15, .35), (flap(r, .18, 150), .3, .3), (body(r, 125, 'bone', .1), .42, .7))


@S('u.harpy.spawn', -26, **GROWL)
def _(r, i): return lay((harp_(r, .45, [(0, 480), (.12, 760), (.3, 720), (.45, 430)]), .06, .8), (flap(r, .2, 150), 0, .5), (flap(r, .2, 140), .24, .45))


# ------------------------------------------------------------------ stone golem: a quarry that walks
@S('u.golem.attack', -20, 2, **{**ATK, 'max': 3, 'pr': 4})
def _(r, i): return lay((creak(r, .3, [(0, 20), (.3, 58)], 'rock', 104 + 12 * i, .3, 1.3, .3), 0, .6), (whoosh(r, .3, (80, 360, 140), .7, 1, body=1), .02, .4), (slam(r, .4, .9, 60, 'rock', 260, .4, .5), .2, .7))


@S('u.golem.die', -15, push=9, **{**DIE, 'max': 2, 'pr': 6})
def _(r, i):
    m = Mix()
    for at, f, g in ((.0, 96, .7), (.16, 78, .8), (.34, 88, .7), (.52, 58, 1), (.74, 84, .5)): m.add(lay((hit(r, .3, 'rock', f * 2.6, 1.6, .6), 0, .8), (thud(r, .3, f, .18), 0, .9), (knock(r, f * 6, .16, .09), 0, .5)), at, g)
    return lay((m.out(), 0, 1), (grains(r, 1.05, [(0, 200), (.5, 460), (1.05, 8)], 'rock', 300, 1.2, 1.5), 0, .7), (creak(r, .5, [(0, 60), (.5, 14)], 'rock', 92, .3, 1.4, .3), 0, .5))


@S('u.golem.spawn', -20, **{**GROWL, 'pr': 5})
def _(r, i): return lay((creak(r, .8, [(0, 14), (.4, 46), (.8, 20)], 'rock', 86, .35, 1.5, .4, hump(.8, .5)), 0, 1), (N(lp(noise(r, .8, -5), 160)) * hump(.8, .5), 0, .5), (grains(r, .7, 60, 'rock', 330, 1., 1.2), .05, .5), (hit(r, .6, 'anvil', 147, .4, .3), .2, .25))


# ------------------------------------------------------------------ necrothurge: two dry throats
@S('u.necro.attack', -25, 2, **ATK)
def _(r, i): return lay((fm([(0, 330 + 40 * i), (.3, 130)], 1.414, [(0, 3), (.3, .5)], .32) * dec(.32, .3, .004), 0, .6), (whisper(r, .3, [(0, 'a'), (.3, 'u')], .95, dec(.3, .35, .01)), 0, .6), (sub(.2, 140, 60, .03, .14), 0, .5))


@S('u.necro.die', -19, **{**DIE, 'max': 2, 'pr': 5})
def _(r, i): return lay((rev(hit(r, .4, 'bell', 147, .4, .5)), 0, .5), (grains(r, .7, [(0, 420), (.2, 160), (.7, 8)], 'bone', 700), .26, 1), (whoosh(r, .6, (900, 300, 120), .2, 1.6, 1, 2, .5), .1, .5), (thud(r, .3, 74, .16), .34, .7), (cloth(r, .4, (140, 800), .3), .3, .4))


@S('u.necro.spawn', -24, **{**GROWL, 'pr': 4})
def _(r, i): return lay((grains(r, .7, [(0, 30), (.35, 240), (.7, 20)], 'bone', 640, .9, .9), 0, .9), (hit(r, .8, 'gong', 98, .4, .4), 0, .5), (N(lp(noise(r, .7, -5), 210)) * hump(.7, .5), 0, .5), (creak(r, .5, [(0, 12), (.5, 30)], 'bone', 420, .3), .1, .4))


@S('u.necro.raise', -19, max=2, cd=.2, pr=5)
def _(r, i):  # bones remember how they went together
    d = .62; return lay((rev(grains(r, d, [(0, 420), (.15, 120), (d, 8)], 'bone', 780, .8, 1.1)), 0, .9), (chord(choir, r, 'D3 Ab3', .5, .7, v='u', n=2, art='swell'), 0, .5), (N(lp(noise(r, d, -5), 200)) * np.linspace(0, 1, ns(d)) ** 2, 0, .4), (hit(r, .1, 'bone', 900, 1., .9), d, .8), (knock(r, 700, .1, .05), d, .6))


# ------------------------------------------------------------------ siege juggernaut: timber, iron, a furnace
@S('u.siege.attack', -19, 2, **{**ATK, 'max': 2, 'pr': 4})
def _(r, i): return lay((ratchet(r, .16, (20, 34), 700), 0, .35), (hit(r, .4, 'plank', 96 + 8 * i, 1.4, .5), .16, .9), (hit(r, .4, 'iron', 230, .8, .7), .16, .5), (slam(r, .4, .8, 62, 'wood', 200, .5, .3), .16, .8))


@S('u.siege.die', -13, push=9, **{**DIE, 'max': 2, 'pr': 6, 'duck': .08})
def _(r, i): return lay((boom(r, .95, 58, .9, 4600, .3), .06, .9), (grains(r, 1.05, [(0, 700), (.15, 260), (1.05, 8)], 'plank', 190, 1.1, 1.3), .04, .8), (creak(r, .5, [(0, 80), (.5, 18)], 'plank', 120, .4, 1.2), 0, .5), (hit(r, .5, 'iron', 260, 1., .7), .3, .4), (hit(r, .5, 'iron', 205, 1., .7), .52, .4), (fire(r, .7, dec(.7, .8, .02), 1.2, .6), .1, .4))


@S('u.siege.spawn', -19, **{**GROWL, 'pr': 5})
def _(r, i): return lay((creak(r, .85, [(0, 12), (.85, 34)], 'plank', 104, .2, 1.3), 0, .7), (ratchet(r, .8, (7, 16), 520), .05, .4), (fire(r, .8, hump(.8, .6), 1.8, .2, 1., .2), 0, .45), (chord(brass, r, 'D2 Ab2', .5, .8, kind='war', n=1, growl=.5), .22, .5), (chain(r, .6, 60, 800, .7), .1, .35))


@S('u.siege.ram', -18, **BIG)
def _(r, i): return lay((ratchet(r, .55, (12, 46), 600), 0, .6), (creak(r, .55, [(0, 20), (.55, 80)], 'plank', 118, .2, 1.2), 0, .7), (fire(r, .55, np.linspace(.2, 1, ns(.55)), 1.6, .2), 0, .5))


@S('u.siege.ram.hit', -14, push=9, **BIG)
def _(r, i): return lay((slam(r, .65, 1.1, 54, 'plank', 420, .7, .5), 0, 1), (hit(r, .5, 'plank', 88, 1.4, .6), 0, .7), (hit(r, .5, 'iron', 190, 1., .8), 0, .5))


# ------------------------------------------------------------------ elder wyvern
@S('u.wyvern.attack', -21, 2, **{**ATK, 'max': 3, 'pr': 4})
def _(r, i): return lay((roar(r, .32, 120 + 14 * i, .92, .4, 'AaA', .5, .5, 40), 0, .7), (hit(r, .1, 'bone', 620, 1., .9), .24, .7), (knock(r, 850, .1, .05), .24, .8), (flap(r, .3, 90), 0, .4))


@S('u.wyvern.die', -15, **{**DIE, 'max': 2, 'pr': 6})
def _(r, i): return lay((roar(r, .8, 176, .9, .15, 'AaO', .5, .4, 34, top=1.9), 0, .85), (flap(r, .24, 80, .7), .25, .5), (flap(r, .24, 72, .7), .5, .5), (slam(r, .5, 1.1, 55, 'stone', 240, .4, .3), .78, .9))


@S('u.wyvern.spawn', -18, **{**GROWL, 'pr': 5})
def _(r, i): return lay((roar(r, .8, 190, .95, .35, 'iaA', .45, .4, 36, top=1.8), .08, .8), (flap(r, .3, 70, .7), 0, .7), (flap(r, .3, 66, .7), .42, .6))


@S('u.wyvern.spit', -20, **BIG)
def _(r, i): return lay((roar(r, .24, 90, .8, .6, 'goa', .6, .5, 30), 0, .7), (squelch(r, .18, (260, 1400), 24) * hump(.18, .6), .14, .7), (whoosh(r, .34, (380, 1300, 460), .3, 1.5), .22, .7))


@S('u.wyvern.spit.hit', -18, **BIG)
def _(r, i): return lay((sub(.16, 260, 80, .025, .12, 1.4), 0, .6), (knock(r, 620, .18, .1), 0, .7), (squelch(r, .3, (220, 1500), 18) * dec(.3, .35), 0, .7), (sizzle(r, .7, dec(.7, .9, .01)), .02, .45), (bubbles(r, .55, 60, (200, 900), 1.3, 7, dec(.55, .7)), .04, .45))


# ------------------------------------------------------------------ avatar of ruin: a cathedral falling, slowly, on purpose
@S('u.avatar.attack', -16, 2, **{**ATK, 'max': 2, 'pr': 6})
def _(r, i): return lay((chord(brass, r, ('D2 Ab2', 'C2 Gb2')[i], .3, .95, kind='tbn', n=2, art='swell'), 0, .7), (whoosh(r, .45, (90, 520, 150), .6, 1.1, body=1., edge=.3), .02, .8), (slam(r, .45, 1.1, 50, 'rock', 260, .5, .3), .3, .85))


@S('u.avatar.die', -10, push=9, duck=.35, max=1, pr=8)
def _(r, i): return lay((roar(r, 1.35, 84, .5, .12, 'aaO', .65, .45, 22), 0, .8), (chord(choir, r, 'D4 Eb4 Ab4', .9, .8, v='a', n=2), .05, .4), (rev(tam(r, .8, .7).mean(0)), .3, .3), (boom(r, 1.2, 46, 1.4, 5200, .6, 2.8), 1.08, 1), (grains(r, 1., [(0, 700), (.2, 200), (1., 6)], 'rock', 280, 1.2, 1.5), 1.1, .6), (hit(r, 1.1, 'gong', 87, .5, .6), 1.08, .4))


@S('u.avatar.spawn', -12, duck=.3, max=1, pr=8)
def _(r, i): return lay((chord(brass, r, 'D2 Ab2 D3', 1., .95, kind='tbn', n=2, art='swell'), 0, .6), (roar(r, 1.15, 60, .5, .35, 'uaO', .6, .45, 23), .35, .85), (slam(r, .9, 1.6, 42, 'rock', 420, .6, .4), .02, .8), (chord(choir, r, 'D3 Eb3 Ab3', 1., .8, v='o', n=2, art='swell'), .1, .5))


@S('u.avatar.slam', -14, **BIG)
def _(r, i): return lay((roar(r, .6, 56, .5, .7, 'uoa', .6, .4, 24), 0, .8), (whoosh(r, .6, (60, 240, 520), .9, 1, body=1.1), 0, .6))


@S('u.avatar.slam.hit', -10, push=9, duck=.25, max=1, pr=8)
def _(r, i): return lay((slam(r, 1., 1.7, 42, 'rock', 760, .9, .5), 0, 1), (boom(r, .9, 48, 1.1, 4200, .4), 0, .7), (hit(r, .8, 'anvil', 98, .5, .7), 0, .4))


@S('u.avatar.roar', -11, duck=.35, max=1, pr=8)
def _(r, i): return lay((roar(r, 1.35, 78, .5, .3, 'uaA', .7, .5, 25, top=2.9), 0, 1), (chord(choir, r, 'D4 Eb4 Ab4 A4', .9, .9, v='a', n=2), .18, .4), (sub(1., 84, 36, .2, .9, 2, .06), .1, .5))


# ------------------------------------------------------------------ wildlife
@S('u.gloomrat.spawn', -32, 2, **GROWL)
def _(r, i): return lay((squeak(r, .09, [(0, 1700 + 250 * i), (.03, 2300), (.09, 1500)]), 0, 1), (scurry(r, .16, 160, 1400), .05, .4))


@S('u.gloomrat.die', -25, **DIE)
def _(r, i): return lay((squeak(r, .2, [(0, 1500), (.05, 2700), (.2, 1100)], .05, 44, .2, (.5, .3)), 0, .9), (body(r, 190, 'bone', .1), .08, .5))


@S('u.wisp.spawn', -31, **GROWL)
def _(r, i): return shimmer(r, .5, [note(n) for n in ('A5', 'D6', 'E6')], 1100, 2900, 9, .08, .25)


@S('u.wisp.die', -24, **DIE)
def _(r, i): return lay((tune(harp, r, 'E6@0:.4 D6@.05:.4 A5@.1:.4 E5@.15:.4', .7), 0, .8), (grains(r, .3, [(0, 260), (.3, 8)], 'glass', 1300, .7, .4), 0, .4), (whisper(r, .3, [(0, 'a'), (.3, 'u')], 1.4), .02, .3))


@S('u.tuskboar.spawn', -28, 2, **GROWL)
def _(r, i): return voc(r, .22, [(0, 92 + 14 * i), (.08, 120), (.22, 78)], [(0, 'n'), (.1, 'V'), (.22, 'n')], None, .95, .7, .6, jit=.08, shim=.4, sub=.6, grl=.6, grate=31, drive=2)


@S('u.tuskboar.die', -22, **DIE)
def _(r, i): return lay((voc(r, .42, [(0, 420), (.1, 780), (.25, 700), (.42, 300)], [(0, 'i'), (.2, 'e'), (.42, 'o')], None, 1.1, .9, .3, jit=.06, shim=.3, sub=.55, grl=.35, grate=44, drive=2), 0, .85), (body(r, 92, 'bone', .1), .34, .8))


# ------------------------------------------------------------------ the gilded grub
def coins(r, d, dens, big=1.):
    return N(grains(r, d, dens, 'coin', 2050 / big, .35, 1., 6, 1.5, .95, .7) + .3 * grains(r, d, dens, 'coin', 6500, .2, .5, 2, 1.6, .95))


@S('u.grub.squeak', -25, 3, max=2, cd=.12, pr=4)
def _(r, i):  # a rubber boot full of gold
    f = ([(0, 300), (.05, 560), (.16, 360)], [(0, 520), (.12, 280)], [(0, 340), (.06, 480), (.1, 420), (.18, 620)])[i]; return lay((voc(r, .18, f, [(0, 'u'), (.08, 'i'), (.18, 'u')], hump(.18, .3), 1.35, .55, .1, jit=.01, shim=.05), 0, .9), (squelch(r, .14, (300, 1300), 18) * hump(.14, .4), 0, .4))


@S('u.grub.coins', -23, 3, max=4, cd=.05, pr=4)
def _(r, i): return lay((coins(r, .3, [(0, 130 + 30 * i), (.3, 14)]), 0, 1), (squelch(r, .08, (400, 1500), 24) * hump(.08, .4), 0, .3))


@S('u.grub.die', -14, max=1, pr=7, duck=.1)
def _(r, i): return lay((sub(.2, 300, 70, .03, .15, 1.6), 0, .8), (squelch(r, .25, (200, 1300), 18) * dec(.25, .3), 0, .6), (knock(r, 620, .2, .12), 0, .7), (coins(r, .95, [(0, 700), (.2, 260), (.95, 12)]), .03, .9), (chord(harp, r, 'D5 F#5 A5 D6', .7, .7), .05, .35))


# ------------------------------------------------------------------ KORGHUL, the Wall-Eater
@S('u.titan.loop', -17, loop=1.9, **{**LOOP, 'pr': 7})
def _(r, i):  # two footfalls: left, right. the road complains
    m = Mix(2.2)
    for at, f in ((.02, 42), (.97, 39), (1.92, 42)): m.add(lay((slam(r, .7, 1.5, f, 'rock', 260, .25, .35), 0, 1), (chain(r, .3, 40, 700, .7), .1, .2)), at)
    x = m.out()[:ns(2.2)]; return lay((x, 0, 1), (voc(r, 2.2, 38, 'O', 1., .42, .6, .8, jit=.06, shim=.3, sub=.5, grl=.5, grate=19) * drift(r, ns(2.2), 2, .3, 1), 0, .16))


@S('u.titan.spawn', -10, push=9, duck=.45, max=1, pr=9)
def _(r, i):  # the ground gives birth
    return lay((creak(r, 1., [(0, 10), (.9, 52)], 'rock', 58, .35, 1.6, .4, np.linspace(.2, 1, ns(1.))), 0, .7), (grains(r, 1.6, [(0, 60), (.8, 620), (1.6, 20)], 'rock', 240, 1.2, 1.7), 0, .7), (N(lp(noise(r, 1.6, -5), 130)) * hump(1.6, .5), 0, .6), (boom(r, 1.1, 42, 1.5, 4200, .5), .72, .9), (roar(r, 1.15, 46, .42, .35, 'uaO', .65, .5, 19), .75, .9))


@S('u.titan.attack', -14, 2, **{**ATK, 'max': 2, 'pr': 7})
def _(r, i): return lay((roar(r, .45, 48 + 4 * i, .45, .5, 'oaO', .6, .45, 20), 0, .7), (whoosh(r, .5, (50, 260, 90), .6, .9, body=1.2), .04, .7), (slam(r, .55, 1.3, 46, 'rock', 300, .5, .35), .36, .9))


@S('u.titan.slam', -13, duck=.15, **BIG)
def _(r, i): return lay((roar(r, .75, 44, .42, .75, 'uoa', .65, .5, 20), 0, 1), (creak(r, .7, [(0, 14), (.7, 40)], 'rock', 80, .3, 1.4), 0, .4))


@S('u.titan.slam.hit', -8, push=9, duck=.35, max=1, pr=9)
def _(r, i): return lay((slam(r, 1.3, 2., 38, 'rock', 900, 1., .5), 0, 1), (boom(r, 1.3, 42, 1.5, 4800, .7, 2.8), 0, .9), (creak(r, .8, [(0, 70), (.8, 12)], 'rock', 66, .4, 1.6), .08, .4))


@S('u.titan.roar', -9, duck=.55, max=1, pr=9)
def _(r, i): return lay((roar(r, 1.75, 54, .4, .3, 'uaA', .75, .6, 21, 2.8, 2.6), 0, 1), (sub(1.4, 66, 30, .3, 1.3, 2.2, .08), .1, .6), (roar(r, 1.5, 108, .62, .3, 'oaA', .6, .4, 33), .06, .4), (grains(r, 1.4, [(0, 10), (.5, 90), (1.4, 10)], 'rock', 420, 1., 1.2), .2, .2))


@S('u.titan.charge', -12, duck=.2, max=1, pr=8)
def _(r, i):  # faster. faster
    m = Mix(); at = 0.
    for k in range(7): m.add(slam(r, .4, 1.1, 46 + 1.5 * k, 'rock', 220, .4, .3), at, .55 + .07 * k); at += .27 * .82 ** k
    return lay((m.out(), 0, 1), (roar(r, 1.2, 52, .44, .8, 'oaa', .6, .5, 24), 0, .55), (whoosh(r, 1.2, (60, 200, 460), .85, 1, body=1.1), 0, .4))


@S('u.titan.charge.hit', -9, push=9, duck=.3, max=1, pr=8)
def _(r, i): return lay((slam(r, .9, 1.7, 42, 'rock', 700, 1., .5), 0, 1), (hit(r, .5, 'plank', 90, 1.2, .6), .01, .5), (knock(r, 480, .3, .2), 0, .7))


@S('u.titan.bite', -10, push=9, duck=.25, max=1, pr=9)
def _(r, i):  # he eats the wall
    return lay((hit(r, .3, 'bone', 180, 2.4, .7), 0, .7), (hit(r, .3, 'rock', 150, 2., .7), .02, .9), (slam(r, .6, 1.2, 48, 'rock', 700, .7, .6), 0, .9), (creak(r, .7, [(0, 60), (.35, 24), (.7, 50)], 'rock', 130, .5, 1.3, .4), .1, .7), (grains(r, .9, [(0, 700), (.4, 320), (.9, 10)], 'rock', 340, 1.2, 1.4), .05, .8), (roar(r, .6, 50, .45, .5, 'oOo', .6, .4, 20), .15, .4))


@S('u.titan.die', -9, push=9, duck=.5, max=1, pr=9)
def _(r, i):  # a hill lies down
    return lay((roar(r, 1.35, 62, .4, .12, 'aAO', .7, .55, 19, top=2.6), 0, .9), (slam(r, .5, 1.2, 50, 'rock', 200, .3, .3), .55, .6), (slam(r, 1.4, 2.1, 36, 'rock', 900, .9, .55), 1.2, 1), (boom(r, 1.2, 40, 1.4, 3000, .8), 1.2, .7), (grains(r, 1.1, [(0, 500), (1.1, 10)], 'rock', 300, 1.2, 1.5), 1.25, .5))


# ------------------------------------------------------------------ the march
def feet(r, d, dens, f, kind='stone', jit=.02):
    """many feet almost in step"""
    m = Mix(d + .3); step = d / dens
    for k in range(int(dens) + 1):
        for _ in range(5): m.add(lay((thud(r, .09, f * r.uniform(.85, 1.2), .045, .8, 700), 0, 1), (grains(r, .06, 260, kind, 900, .8), 0, .3)), max(0, k * step + r.normal(0, jit)), r.uniform(.3, 1))
    return m.out()


@S('horde.light.loop', -30, loop=2., **LOOP)
def _(r, i):
    d = 2.3; return lay((feet(r, d, 9.2, 150, 'stone', .03), 0, 1), (grains(r, d, 34, 'bone', 900, .7), 0, .3), (chain(r, d, 16, 1500, .2), 0, .25), (cloth(r, .3, (200, 900), .1), .6, .1))


@S('horde.heavy.loop', -26, loop=2., **LOOP)
def _(r, i):
    m = Mix(2.4)
    for k in range(5): m.add(lay((thud(r, .3, 66 + 5 * (k % 2), .16, .7, 600), 0, 1), (knock(r, 300, .14, .08), 0, .4), (grains(r, .2, [(0, 200), (.2, 10)], 'stone', 480), .01, .3)), .5 * k + r.normal(0, .015), .9); m.add(chain(r, .16, 60, 900, .6), .5 * k + .12, .2)
    return m.out()[:ns(2.35)]


@S('horde.march', -19, max=2, cd=.3, pr=5)
def _(r, i):  # the gate lets them go
    d = 1.3; e = hump(d, .35, 1.2, 1.3); n = ns(d)
    return lay((feet(r, d, 7, 120, 'stone', .035)[:n] * e, 0, 1), (ranks(r, d, 14, e), 0, .6), (chain(r, d, 50, 1100, .5, e), 0, .35), (N(lp(noise(r, d, -5), 180)) * e, 0, .5))


S.alias('u.knight.attack', 'u.banner.attack', 1.12, .9)
S.alias('u.gloomrat.attack', 'u.gloomrat.spawn', 1.1, 1.)
S.alias('u.tuskboar.attack', 'u.tuskboar.spawn', 1.1, 1.)
