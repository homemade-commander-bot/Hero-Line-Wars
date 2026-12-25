"""Maelis (un-space: things heard backwards, two of him) - Morrigan (living wood, wet pods, poisoned sweetness) - Seraphine (a cantor, a censer, a choir that is not gentle)"""
from fx import *

S = Shelf('sfx_int', pr=5)
HIT = dict(max=4, cd=.045, pr=4, jit=.05)
SW = dict(max=3, cd=.06, pr=3, jit=.05, rv=.14)
LOOP = dict(max=2, pr=5, jit=0, rv=.15)


# ================================================================= MAELIS
@S('swing.maelis', -24, 2, **SW)
def _(r, i): return lay((fm([(0, 720 + 60 * i), (.05, 330), (.26, 170)], 1.414, [(0, 4), (.26, .4)], .26) * dec(.26, .24, .002), 0, .6), (whoosh(r, .22, (1500, 700, 260), .1, 1.8, 1, 2, .4), 0, .8), (sub(.16, 160, 70, .03, .1), 0, .5))


from nov import pipes as choir, reed


@S('hit.maelis', -21, 3, **HIT)
def _(r, i):  # a small hole closes
    return lay((suck(r, .035, (900, 3000), 1.2, curve=1.5), 0, .3), (knock(r, 640, .14, .07), .03, .8), (sub(.18, 190, 62, .025, .12), .03, .8), (fm([(0, 980 + 130 * i), (.2, 610)], 2.76, [(0, 2.5), (.2, .2)], .22) * dec(.22, .2), .03, .3))


@S('riftbolt', -16)
def _(r, i):  # cloth of the world, ripped along the grain
    rip = fm([(0, 1700), (.06, 520), (.5, 120)], 1.414, [(0, 7), (.12, 4), (.5, .5)], .5, .8) * dec(.5, .42, .001)
    return lay((crack(r, .07, 500, 6500, .04), 0, .7), (rip, 0, .55), (whoosh(r, .5, (2300, 900, 150), .06, 1.5, 1, 2, .6), 0, .8), (sub(.4, 200, 48, .05, .3), 0, .8), (rev(hit(r, .3, 'glass', 700, .4, .5)), .02, .18))


@S('riftbolt.hit', -17, 2, push=9, **{**HIT, 'pr': 5})
def _(r, i):  # hungry static
    return lay((suck(r, .05, (600, 2600), 1.2, curve=1.4), 0, .4), (boom(r, .6, 74, .55, 2600, .2), .045, .85), (N(np.round(zap(r, .5, dec(.5, .5), 60 + 12 * i, (500, 2300), snaps=170) * 6) / 6), .05, .5), (fm([(0, 420), (.4, 90)], 1.414, [(0, 5), (.4, 1)], .4) * dec(.4, .35), .045, .35))


@S('collapsingstar', -16)
def _(r, i):  # it inhales for a heartbeat - the last 10 ms are silence
    d = 1.08; t = tt(d); u = (t / d); tone = sum(np.sin(TAU * np.cumsum(f * (1 + .9 * u ** 3)) / SR) for f in (587, 622, 932)) * u ** 2
    return fade(lay((hit(r, .5, 'glass', 587, .6, .7), 0, .4), (N(tone), 0, .22), (N(bp(noise(r, d, -2), 260 * 9 ** u, 1.6)) * u ** 2.6, 0, .8), (N(lp(noise(r, d, -5), 200)) * u ** 1.6, 0, .55), (sub(.3, 120, 55, .05, .22), 0, .5)), 0, .012)


@S('collapsingstar.hit', -13, push=9, duck=.15)
def _(r, i):  # goes out, violently
    return lay((boom(r, .95, 58, 1., 4800, .4, 2.6), 0, 1), (knock(r, 700, .25, .16), 0, .6), (rev(whoosh(r, .3, (1700, 700, 200), .05, 1.2)), .1, .3), (grains(r, .7, [(0, 380), (.7, 6)], 'glass', 780, 1., .6), .01, .45), (fm([(0, 300), (.6, 60)], 1.414, [(0, 5), (.6, .5)], .6) * dec(.6, .5), 0, .4))


@S('nullcage', -16)
def _(r, i):  # four folds, then a room with no air in it
    m = Mix()
    for at, f in ((0, 740), (.075, 988), (.12, 659), (.225, 440)): m.add(lay((rev(hit(r, .07, 'glass', f, .3, .5)), 0, .4), (hit(r, .3, 'plate', f, .28, .9), .068, .7), (knock(r, f * 1.4, .07, .035), .068, .6), (hit(r, .2, 'glass', f * 1.5, .3, .9), .068, .3)), at)
    hum = (osc(73.4, .7) + osc(77.8, .7) + .4 * osc(146.8, .7, 'tri')) * ar(.7, .05, .5); return lay((m.out(), 0, 1), (N(hum), .28, .55), (sub(.3, 130, 60, .03, .2), .29, .7))


@S('gravitywell', -16)
def _(r, i):  # the floor of the note falls out
    d = .95; x = sat(osc([(0, 210), (.12, 88), (d, 34)], d) * dec(d, .95, .003), 3.2)
    return lay((N(x), 0, 1), (fm([(0, 160), (d, 44)], .5, [(0, 4), (d, 1)], d) * dec(d, .8), 0, .5), (grains(r, .6, [(0, 260), (.6, 10)], 'rock', 260, 1., 1.2), .02, .45), (knock(r, 420, .25, .15), 0, .6), (suck(r, .5, (900, 180), 1.3, curve=1.2), .12, .2))


@S('gravitywell.loop', -26, loop=1.33333, **LOOP)
def _(r, i):
    d = 2.3; t = tt(d); p = (.5 + .5 * np.sin(TAU * 1.5 * t - 1.5)) ** 2; x = sat(np.sin(TAU * np.cumsum(52 + 14 * p) / SR) * (.35 + .65 * p) + .3, 6); return lay((N(x), 0, .7), (N(modal(noise(r, d, -2) * .02 * (.3 + p), mat(r, 'gong', 92, 24, .3))), 0, .5), (N(bp(noise(r, d, -3), 240 + 260 * p, 2.) * (.2 + p)), 0, .4))


@S('astralecho', -18)
def _(r, i):  # he says it; the other one agrees
    a = lay((hit(r, .6, 'glass', 880, .8, .6), 0, .5), (whisper(r, .3, [(0, 'a'), (.3, 'o')], .95, dec(.3, .35, .02)), 0, .6), (mono(harp(r, 'A4', .6, .7)), 0, .4)); b = rate(a, .9439)
    return lay((a, 0, .9), (lp(b, 2600), .27, .62), (lp(rate(a, .5), 1500), .3, .3), (rev(whoosh(r, .24, (1300, 600, 260), .1)), .06, .25))


@S('voidsight', -18)
def _(r, i):  # an eye that was not there opens
    return lay((rev(shimmer(r, .42, [note('Eb5'), note('A5'), note('D6')], 900, 3200, 14, .05, .3)), 0, .5), (suck(r, .36, (300, 2200), 1.5), .04, .35), (hit(r, .8, 'glass', 1175, 1., .5), .4, .4), (osc(1244.5, .6) * dec(.6, .7, .02), .4, .1), (N((osc(73.4, .7, 'tri') + osc(110.6, .7, 'tri')) * ar(.7, .04, .5)), .38, .5), (sub(.25, 140, 60, .03, .16), .4, .8), (whisper(r, .3, [(0, 'u'), (.3, 'a')], .9), .42, .22))


@S('eventhorizon', -10, duck=.65, max=1, pr=9)
def _(r, i):  # the door he was warned about
    d = 1.95; t = tt(d); fall = sat(osc([(0, 190), (.9, 70), (d, 30)], d) * ar(d, .5, .8), 3)
    return lay((creak(r, 1.2, [(0, 9), (1.2, 34)], 'gong', 70, .3, .5, .5, [(0, .2), (1.2, 1)]), 0, .5), (chord(choir, r, 'D3 Eb3 A3 Bb3', 1.35, .9, v='o', n=3, art='swell'), 0, .8), (chord(choir, r, 'D5 Eb5', 1.2, .7, v='u', n=2, art='swell'), .15, .3), (rev(tam(r, 1.4, .8).mean(0)), 0, .5), (N(fall), .1, .7), (boom(r, .9, 44, 1.2, 1600, .7, 2), 1.18, .8), (suck(r, 1.2, (150, 2400), 1.3, curve=2.6), 0, .5))


@S('eventhorizon.loop', -14, loop=2.2, **{**LOOP, 'max': 1, 'pr': 8})
def _(r, i):
    d = 2.5; t = tt(d); sh = np.zeros(len(t))   # an endless falling scale: seven octaves slide down, each fading in at the top and out at the bottom
    for k in range(6): u = ((t / 2.2 + k) % 6) / 6; sh += np.sin(TAU * np.cumsum(1500 * 2 ** (-6 * u)) / SR) * np.sin(np.pi * u) ** 2
    return lay((spin(r, d, 1.8182, (90, 520), .9, .05, .55), 0, 1), (N(sh), 0, .3), (N(lp(noise(r, d, -5), 170)), 0, .6), (sat(osc(43.6, d) + .5 * osc(46.2, d), 2.5) * .5, 0, .5), (N(bp(noise(r, d, -1), 1700, 2)) * drift(r, ns(d), 5, .1, 1), 0, .1))


@S('eventhorizon.end', -10, push=9, duck=.5, max=1, pr=9)
def _(r, i):  # when it closes, little is left
    return lay((suck(r, .3, (300, 3200), 1.3, curve=1.6), 0, .6), (boom(r, 1.35, 46, 1.4, 5200, .6, 3), .33, 1), (knock(r, 560, .35, .22), .33, .6), (hit(r, 1.2, 'gong', 98, .5, .6), .33, .4), (fm([(0, 380), (.9, 40)], 1.414, [(0, 7), (.9, .4)], .9) * dec(.9, .8), .33, .45), (chord(choir, r, 'D3 Ab3 Eb4', .3, .8, v='a', n=2, art='stab'), .33, .35))


# ================================================================= MORRIGAN
@S('swing.morrigan', -25, 2, **SW)
def _(r, i): return lay((creak(r, .14, [(0, 40), (.14, 110)], 'wood', 480, .1, .7), 0, .4), (whoosh(r, .24, (420, 1500 + 200 * i, 520), .3, 1.8, 1.2, 2, .3), .03, .8), (hit(r, .1, 'wood', 640, .6, .7), .04, .5), (leaves(r, .2, 260), .03, .2))


@S('hit.morrigan', -21, 3, **HIT)
def _(r, i): return lay((knock(r, 860, .12, .065), 0, .8), (thud(r, .16, 140, .08), 0, .6), (hit(r, .16, 'plank', 330 + 40 * i, .7, .8), 0, .5), (squelch(r, .1, (360, 1800), 24) * dec(.1, .09), .008, .3), (leaves(r, .16, [(0, 380), (.16, 30)]), 0, .18))


@S('briarlash', -15)
def _(r, i):  # hsss-CRACK, and it drags
    return lay((whoosh(r, .15, (340, 1300, 3200), .85, 1.8, 1.4, 1, .3), 0, .8), (crack(r, .07, 900, 7500, .035), .125, 1), (knock(r, 1100, .16, .09), .125, .9), (hit(r, .2, 'plank', 420, .7, .9), .127, .5), (creak(r, .45, [(0, 90), (.45, 26)], 'wood', 380, .3, .8, env=[(0, 1), (.45, .2)]), .16, .55), (leaves(r, .5, [(0, 420), (.5, 20)]), .13, .3), (sub(.25, 150, 62, .03, .16), .125, .6))


@S('briarlash.hit', -22, 2, **HIT)
def _(r, i): return lay((grains(r, .18, 800, 'shell', 1300, .6, .35, env=hump(.18, .3)), 0, .6), (squelch(r, .18, (320, 1600), 26) * dec(.18, .16), .01, .5), (knock(r, 1000, .1, .05), 0, .8))


@S('sporeburst', -16)
def _(r, i):  # thoonk, squelch, POP, fssss
    pop = osc([(0, 520), (.05, 150), (.12, 95)], .13) * dec(.13, .11, .0008)
    return lay((hit(r, .14, 'wood', 300, .9, .4), 0, .5), (squelch(r, .12, (200, 900), 20) * hump(.12, .6), .03, .5), (N(sat(pop, 2.5)), .125, 1), (knock(r, 760, .16, .09), .125, .8), (whoosh(r, .6, (900, 1700, 420), .1, 1., 1, 2, .3), .13, .6), (sizzle(r, .6, dec(.6, .7, .02)), .14, .3), (bubbles(r, .5, 60, (180, 900), 1.2, 7), .16, .35))


@S('sporeburst.loop', -34, loop=1.4, **LOOP)
def _(r, i): return lay((sizzle(r, 2., None, 24), 0, .22), (N(noise(r, 2., -3, 300, 2400)) * drift(r, ns(2.), 9, .2, 1), 0, .4), (bubbles(r, 2., 16, (160, 620), 1.2, 6, None, (.04, .12)), 0, .6))


@S('strangleroots', -15)
def _(r, i):  # the ground stands up and takes hold
    d = .95; return lay((slam(r, .5, .8, 60, 'rock', 360, .4, .5), 0, .8), (creak(r, d, [(0, 20), (.3, 74), (d, 28)], 'plank', 150, .35, 1.2, .2, hump(d, .35, .8, 1.3)), 0, .85), (creak(r, d, [(0, 28), (.3, 96), (d, 40)], 'wood', 360, .4, .9, .2, hump(d, .4, .9, 1.2)), .04, .5), (grains(r, .8, [(0, 500), (.8, 15)], 'stone', 380, 1., .9), 0, .4), (leaves(r, .7, [(0, 260), (.7, 20)]), .05, .22), (thud(r, .2, 90, .12), .5, .5))


@S('strangleroots.loop', -30, loop=1.4, **LOOP)
def _(r, i): return lay((creak(r, 2.1, 13, 'plank', 170, .5, 1.1), 0, .8), (creak(r, 2.1, 22, 'wood', 400, .5, .9), 0, .4), (leaves(r, 2.1, 22), 0, .15))


@S('pollendaze', -17)
def _(r, i):  # a music box that has eaten something strange
    m = Mix()
    for k, (n, at) in enumerate((('D5', 0), ('G#5', .11), ('C5', .22), ('F#5', .33), ('D5', .46), ('Bb4', .57))): d = .6; w = note(n) * (1 + .022 * np.sin(TAU * 4.6 * tt(d) + k)); m.add(lay((osc(w, d) * dec(d, .55, .001), 0, .8), (osc(w * 3.01, d) * dec(d, .2, .001), 0, .25), (hit(r, .06, 'glass', 1900, .1, .6), 0, .08)), at, 1 - .07 * k)
    return lay((whoosh(r, .5, (300, 1100, 420), .2, 1., 1, 2, .4), 0, .7), (sub(.14, 240, 110, .03, .1, 1.2), 0, .4), (m.out(), .03, .55), (rev(lp(m.out(), 1800))[:ns(.8)], .1, .16), (sizzle(r, .7, hump(.7, .2, 1, 1.6)), .02, .16))


@S('lifebloom', -18)
def _(r, i):  # three buds open; roots drink
    m = Mix()
    for k, (n, at) in enumerate((('D4', 0), ('A4', .1), ('E5', .2))): m.add(lay((osc(note(n), .4) * dec(.4, .3, .001) + .3 * osc(note(n) * 3.93, .4) * dec(.4, .09, .0008), 0, .8), (hit(r, .1, 'wood', note(n), .8, .4), 0, .4), (squelch(r, .06, (500, 2000), 30) * hump(.06, .4), 0, .15)), at)
    return lay((m.out(), 0, .8), (rev(bubbles(r, .6, 60, (160, 900), 1.2, 7, [(0, 1), (.6, .2)])), .18, .5), (chord(choir, r, 'D4 A4', .55, .5, v='u', n=3), .15, .4), (leaves(r, .5, [(0, 40), (.2, 240), (.5, 30)]), .05, .2))


@S('lifebloom.loop', -32, loop=1.6, **LOOP)
def _(r, i):
    m = Mix(2.)
    for at in (.02, .82, 1.62): m.add(lay((rev(bubbles(r, .42, 60, (140, 760), 1.2, 7, dec(.42, .5))), 0, .8), (suck(r, .4, (200, 900), 1.6, curve=1.4), 0, .5), (sub(.2, 90, 52, .04, .15, 1.3, .01), .4, .8)), at)
    x = m.out(); return N(np.concatenate([x, np.zeros(max(0, ns(1.95) - len(x)))])[:ns(1.95)])


@S('thornskin', -18)
def _(r, i):  # bark, plate by plate
    m = Mix()
    for k, at in enumerate((0, .1, .17, .28)): m.add(lay((hit(r, .2, 'plank', 260 + 45 * k, .8, .7), 0, .9), (hit(r, .12, 'bone', 800 + 120 * k, .8, .8), .004, .35), (thud(r, .12, 120, .07), 0, .5)), at, .75 + .08 * k)
    return lay((m.out(), 0, 1), (creak(r, .55, [(0, 90), (.55, 34)], 'wood', 300, .3, .9, env=hump(.55, .4)), 0, .5), (grains(r, .5, [(0, 60), (.2, 280), (.5, 20)], 'wood', 800, .8, .7), 0, .4))


def jaws(r, f=1.):
    """a man-high snap: growl of effort, teeth like planks"""
    return lay((hit(r, .16, 'bone', 420 * f, 1.4, .8), .05, .8), (hit(r, .16, 'plank', 210 * f, 1., .7), .05, .7), (knock(r, 720 * f, .12, .07), .05, .9), (thud(r, .16, 96 * f, .1), .05, .7), (squelch(r, .14, (240, 1100), 18) * hump(.14, .5), 0, .45), (voc(r, .15, [(0, 95 * f), (.15, 60 * f)], 'o', hump(.15, .3), .7, .6, .4, jit=.06, shim=.3, sub=.5, grl=.5), 0, .3))


@S('gardenofteeth', -11, duck=.5, max=1, pr=9)
def _(r, i):  # three seeds. wait for it
    m = Mix()
    for at in (0, .17, .34): m.add(lay((thud(r, .16, 120, .09, .7), 0, .9), (hit(r, .1, 'wood', 420, .7, .5), 0, .4)), at, .7)
    d = 1.1; return lay((m.out(), 0, .8), (creak(r, d, [(0, 16), (d, 88)], 'plank', 130, .35, 1.2, .2, np.linspace(.15, 1, ns(d)) ** 1.4), .3, .8), (grains(r, d, [(0, 30), (d, 700)], 'stone', 340, 1.1, 1., env=np.linspace(.1, 1, ns(d)) ** 1.3), .3, .5), (N(lp(noise(r, d, -5), 170)) * np.linspace(.1, 1, ns(d)) ** 1.5, .3, .6), (slam(r, .5, 1., 54, 'rock', 420, .5, .5), 1.36, .8), (jaws(r, .85), 1.38, 1), (jaws(r, 1.05), 1.58, .85), (jaws(r, .95), 1.74, .95), (roar(r, .7, 58, .6, .3, 'uoO', .6, .3, 24), 1.34, .55))


@S('gardenofteeth.hit', -20, 2, max=3, cd=.09, pr=4)
def _(r, i): return jaws(r, .95 + .1 * i)


# ================================================================= SERAPHINE
def cantor(r, seq, vel=.8): return reed(r, seq, vel)


@S('swing.seraphine', -24, 2, **SW)
def _(r, i): return lay((chain(r, .16, 130, 1500, .2), 0, .35), (whoosh(r, .26, (420, 1600, 700), .4, 1.8, 1.2, 1.8, .2), .02, .7), (cantor(r, ('A4', 'B4')[i] + '@0:.08:a', .6), .03, .4), (hit(r, .26, 'glass', (880, 988)[i], .35, .5), .03, .2))


@S('hit.seraphine', -22, 3, **HIT)
def _(r, i): return lay((knock(r, 1100, .1, .05), 0, .8), (thud(r, .12, 170, .07), 0, .4), (hit(r, .4, 'bell', (880, 988, 1175)[i], .1, .8), 0, .5), (N(noise(r, .2, 0, 1800, 6000) * dec(.2, .16)), 0, .14))


@S('aurumlance', -15)
def _(r, i):  # one sung note with a point on it
    return lay((cantor(r, 'A4@0:.1:a D5@.1:.42:a', .95), 0, .8), (chord(brass, r, 'D5 A5', .34, .85, kind='tpt', n=2, art='stab'), .1, .45), (whoosh(r, .62, (600, 2500, 520), .22, 1.8, 1, 2, .3), .02, .75), (hit(r, .6, 'bell', note('D5'), .2, .85), .1, .35), (crack(r, .05, 700, 6000, .03), .1, .5), (sub(.25, 170, 73, .03, .17), .1, .6))


@S('aurumlance.hit', -21, 2, **HIT)
def _(r, i): return lay((knock(r, 1200, .12, .055), 0, .9), (hit(r, .36, 'bell', (1175, 1318)[i], .12, .9), 0, .5), (thud(r, .14, 150, .08), 0, .5))


@S('censerburst', -16)
def _(r, i):  # the chain runs out, the lid flies off
    return lay((chain(r, .2, 220, 1300, .3, np.linspace(.3, 1, ns(.2))), 0, .5), (hit(r, .7, 'plate', 392, .45, .9), .13, .6), (knock(r, 900, .16, .08), .13, .8), (ignite(r, .55, (240, 1300, 380), .16), .13, .8), (sizzle(r, .7, dec(.7, .8, .03), 22), .15, .3), (chord(choir, r, 'D4 A4', .3, .6, v='a', n=2), .14, .3), (sub(.3, 150, 62, .04, .2), .13, .6))


@S('censerburst.loop', -35, loop=1.4, **LOOP)
def _(r, i): return lay((N(noise(r, 2., -3, 260, 2600)) * drift(r, ns(2.), 5, .4, 1), 0, .7), (sizzle(r, 2., None, 12), 0, .25), (grains(r, 2., 16, 'wood', 1500, 1, .12), 0, .4), (shimmer(r, 2., [587, 880], 500, 1800, 8, .4, 2), 0, .2))


@S('choirchains', -16)
def _(r, i):  # a hymn with hooks in it
    return lay((chord(choir, r, 'D3 A3 D4 F4', .75, .85, v='o', n=3), 0, .9), (chain(r, .7, [(0, 170), (.3, 70), (.7, 25)], 1000, .5, [(0, 1), (.7, .4)]), .02, .55), (hit(r, .35, 'iron', 294, .8, .7), .3, .4), (thud(r, .22, 84, .14), 0, .6), (hit(r, .8, 'bell', note('D4'), .3, .5), 0, .25))


@S('choirchains.loop', -27, loop=1.5, **LOOP)
def _(r, i):
    d = 2.3; t = tt(d); x = chord(choir, r, 'D3 A3 F4', d, .5, v='o', n=3)[:len(t)]; return lay((x * (.55 + .45 * np.sin(TAU * 2 * t)), 0, .9), (chain(r, d, 14, 1000, .5), 0, .4))


@S('sanctified', -17)
def _(r, i):  # the road remembers it was an aisle
    organ = sum(osc(note(n) * k, 1.05) * g for n in ('D3', 'A3', 'D4', 'F#4') for k, g in ((1, .6), (2, .4), (3, .16), (4, .14))) * ar(1.05, .12, .5)
    return lay((N(organ), 0, .55), (chord(choir, r, 'D4 F#4 A4', .7, .6, v='a', n=3), .06, .55), (whoosh(r, .6, (160, 700, 320), .25, 1, 1, 1.8, .7), 0, .4), (shimmer(r, .9, [note(n) for n in ('D5', 'F#5', 'A5')], 900, 2600, 12, .15), .08, .25))


@S('sanctified.loop', -31, loop=1.5, **LOOP)
def _(r, i):
    d = 2.3; x = sum(osc(note(n) * k * (1 + .0008 * j), d, ph=r.random()) * g for n in ('D3', 'A3', 'F#4') for j, (k, g) in enumerate(((1, .6), (2, .35), (3, .12)))); return lay((N(x), 0, .8), (chord(choir, r, 'D4 A4', d, .4, v='u', n=3)[:ns(d)], 0, .5), (shimmer(r, d, [587, 740, 880], 700, 2000, 10, .5, 2), 0, .18))


@S('benediction', -17)
def _(r, i):  # a verse for herself, for once
    return lay((cantor(r, 'A4@0:.2:a B4@.19:.16:a D5@.34:.55:a', .75), 0, .85), (chord(choir, r, 'D4 F#4 A4', .6, .45, v='o', n=2), .32, .4), (hit(r, .7, 'glass', 1175, .8, .5), .34, .22), (hit(r, .5, 'plate', 294, .4, .4), .34, .3), (mono(harp(r, 'D4', .9, .6)), .34, .35))


@S('litany', -17)
def _(r, i):  # the fast hymn. the dangerous one
    m = Mix()
    for k, (at, v) in enumerate(((0, 'e'), (.125, 'a'), (.25, 'e'), (.3125, 'e'), (.375, 'a'), (.5, 'i'), (.625, 'a'))): m.add(chord(choir, r, 'D3 A3 D4' if k < 6 else 'D3 A3 D4 F4', .09 if k < 6 else .3, .8, v=v, n=2, art='stab' if k < 6 else 'sus'), at, .85 + .15 * (k % 2) + .2 * (k == 6)); m.add(chain(r, .07, 300, 2100, .1) * dec(.07, .06), at, .16)
    return lay((m.out(), 0, 1), (sub(.2, 110, 60, .03, .14), 0, .5), (sub(.2, 110, 60, .03, .14), .25, .5), (sub(.25, 120, 55, .03, .18), .625, .7))


@S('judgement', -10, duck=.7, max=1, pr=9)
def _(r, i):  # the verse that ended the cathedral
    d = 1.55; org = sum(osc(note(n) * k, d + .5, ph=r.random()) * g for n in ('D2', 'A2', 'D3', 'F3', 'A3') for k, g in ((1, .5), (2, .4), (3, .22), (4, .2), (6, .1))) * ar(d + .5, .05, .6)
    return lay((N(org), 0, .6), (chord(choir, r, 'D3 A3 D4', .5, .9, v='o', n=3), 0, .7), (chord(choir, r, 'D3 A3 D4 F4 A4 D5', 1.05, 1., v='a', n=3), .5, 1), (cantor(r, 'A4@.0:.5:a D5@.48:.3:a F5@.75:.75:a', 1.), 0, .5), (hit(r, 1.6, 'bell', note('D3'), .5, .7), 0, .5), (hit(r, 1.4, 'bell', note('A3'), .4, .7), .5, .4), (boom(r, .8, 52, 1.1, 1600, .5, 1.8), .5, .55))


@S('judgement.hit', -14, 3, push=9, max=4, cd=.09, pr=7, jit=0, duck=.1)
def _(r, i):  # each pillar is a held note made lethal: D, F, A
    n = ('D5', 'F5', 'A5')[i]; return lay((boom(r, .6, 70, .6, 3800, .2), 0, .85), (cantor(r, n + '@0:.42:a', 1.), 0, .5), (mono(choir(r, midi(n) - 12, .42, .9, 'a', 3)), 0, .5), (hit(r, .8, 'bell', note(n), .3, .85), 0, .4), (whoosh(r, .5, (2300, 1200, 420), .06, 1.4, 1, 2, .3), 0, .45))
