"""Sylri (moonlit glass, bowstring, owls, whispers) - Vyrel (wind with a voice, thin fast blades) - Korrigan (knives, wet stone, ten thousand rats)"""
from fx import *

S = Shelf('sfx_agi', pr=5)
HIT = dict(max=4, cd=.045, pr=4, jit=.05)
SW = dict(max=3, cd=.05, pr=3, jit=.06, rv=.14)
LOOP = dict(max=2, pr=5, jit=0, rv=.15)


# ================================================================= SYLRI
def twang(r, f=108, tight=1.):
    """bowstring let go: thump of the limbs, buzz of the string"""
    return lay((pluck(r, f, .28, .13 * tight, .45, .25, .15), 0, .8), (hit(r, .15, 'wood', 210, .8, .6), 0, .6), (crack(r, .03, 900, 5000, .018), 0, .35))


@S('swing.sylri', -24, 2, **SW)
def _(r, i): return lay((twang(r, 104 + 10 * i), 0, 1), (whoosh(r, .24, (1300, 2500, 700), .18, 2.4, 1, 2.2, .15), .008, .6), (hit(r, .2, 'glass', 1760, .25, .5), 0, .08))


from nov import pipes as choir


@S('hit.sylri', -22, 3, **HIT)
def _(r, i): return lay((thud(r, .16, 165 + 12 * i, .08, .7), 0, .7), (knock(r, 1000, .1, .05), 0, .8), (hit(r, .14, 'wood', 470, .7, .85), 0, .5), (hit(r, .2, 'glass', 1480 + 160 * i, .25, .7), .004, .16))


@S('moonpiercer', -15)
def _(r, i):  # a single note of moonlight, very fast
    d = .8; t = tt(d); beam = fm([(0, 2100), (.09, 1250), (d, 880)], 2.01, [(0, 2.4), (.2, .6), (d, .1)], d) * dec(d, .75, .002)
    return lay((twang(r, 74, 1.6), 0, .9), (crack(r, .06, 700, 7000, .035), 0, .6), (whoosh(r, .62, (900, 3000, 380), .12, 1.7, 1, 2, .3, edge=.25), 0, .8), (beam, .004, .28), (shimmer(r, d, [note('A5'), note('E6'), note('D5')], 1000, 3400, 14, .03, .45), .02, .24), (sub(.3, 170, 66, .03, .2), 0, .6))


@S('moonpiercer.hit', -21, 2, **HIT)
def _(r, i): return lay((knock(r, 1150, .14, .06), 0, .9), (thud(r, .16, 150, .09), 0, .6), (hit(r, .34, 'glass', 1318 + 160 * i, .5, .85), 0, .4))


@S('twinshade', -17)
def _(r, i):  # three releases in one breath, and something whispers along
    m = Mix()
    for k, at in enumerate((0, .055, .11)): m.add(lay((twang(r, 122 + 13 * k, .8), 0, .8), (whoosh(r, .3, (700, 1700 - 200 * k, 260), .2, 2., 1, 2.2, .3), .005, .7)), at, 1 - .12 * k)
    return lay((m.out(), 0, 1), (rev(whisper(r, .45, [(0, 'u'), (.2, 'a'), (.45, 'u')], 1.05)), .08, .38), (sub(.25, 130, 70, .04, .18), 0, .4))


@S('twinshade.hit', -22, 2, **HIT)
def _(r, i): return lay((thud(r, .18, 130, .1, .8, 700), 0, .8), (knock(r, 620, .12, .07), 0, .7), (whisper(r, .2, [(0, 'a'), (.2, 'u')], 1.1, dec(.2, .22)), 0, .35))


@S('thornsnare', -16)
def _(r, i):  # snap - silver teeth - and the vines cinch
    m = Mix()
    for at, f in ((0, 980), (.018, 1240), (.036, 860)): m.add(hit(r, .3, 'sword', f, .3, .9), at, .6)
    return lay((crack(r, .06, 700, 6000, .03), 0, .8), (knock(r, 900, .14, .08), 0, .8), (m.out(), 0, .8), (thud(r, .2, 96, .12), 0, .7), (creak(r, .5, [(0, 70), (.5, 24)], 'wood', 420, .3, .8, env=[(0, 1), (.5, .3)]), .06, .5), (leaves(r, .5, [(0, 300), (.5, 20)]), .02, .2), (grains(r, .4, [(0, 160), (.4, 10)], 'sword', 1500, .6, .12), .03, .18))


@S('veilstep', -18)
def _(r, i):  # drawn inside out, then only a whisper left standing
    return lay((suck(r, .17, (500, 2600), 1.6, curve=2), 0, .7), (sub(.16, 210, 80, .03, .12, 1.4), .165, .7), (crack(r, .05, 400, 2600, .03), .165, .4), (whisper(r, .42, [(0, 'i'), (.1, 'a'), (.25, 'u'), (.42, 'o')], 1.1, dec(.42, .5, .01)), .17, .6), (whoosh(r, .36, (1700, 700, 260), .1, 1.8, 1, 2, .3), .17, .5), (hit(r, .4, 'glass', 990, .4, .4), .17, .12))


@S('veilstep.end', -21)
def _(r, i):  # the lie bursts
    return lay((knock(r, 700, .2, .12), 0, .8), (sub(.25, 160, 64, .04, .18), 0, .6), (grains(r, .4, [(0, 260), (.4, 10)], 'glass', 1100, .7, .35), 0, .45), (whisper(r, .4, [(0, 'a'), (.4, 'u')], 1.15, dec(.4, .45)), .01, .4))


@S('whisperwind', -18)
def _(r, i):  # the wind leans on the string
    return lay((wind(r, .95, [(0, 420), (.5, 980), (.95, 640)], 7, 2.5, hump(.95, .45, 1.2, 1.3)), 0, .6), (whisper(r, .8, [(0, 'u'), (.2, 'i'), (.4, 'a'), (.6, 'i'), (.8, 'u')], 1.15, hump(.8, .5, 1, 1)), .06, .4), (tune(harp, r, 'D5@.12:1 A5@.24:.9 D6@.36:.8', .7), 0, .5))


def hoot(r, f, d=.3, brk=False):
    c = [(0, f * .93), (.05, f * 1.04), (d, f * .9)]; x = osc(c, d) + .22 * osc([(a, b * 2) for a, b in c], d) + .06 * osc([(a, b * 3) for a, b in c], d); x += .5 * bp(noise(r, d, -1), f * 1.02, 5)
    e = ar(d, .05, .12) * (1 - .55 * np.exp(-((tt(d) - d * .35) / .02) ** 2) * brk); return N(x * e)


@S('sylvanmurmur', -18)
def _(r, i):  # hoo - hoo-hoo, and a second owl answers from further back
    return lay((flap(r, .24, 130, .25), 0, .35), (hoot(r, 415, .3, True), .08, .8), (hoot(r, 392, .2), .42, .6), (verb(hoot(r, 330, .42), 'lane', .5, .2), .62, .6), (flap(r, .22, 150, .25), .2, .28), (shimmer(r, 1., [note('D5'), note('A5')], 900, 2600, 10, .2), .05, .14))


@S('sylvanmurmur.hit', -26, 2, **HIT)
def _(r, i): return lay((flap(r, .16, 190, .3), 0, .5), (whoosh(r, .13, (1300, 2700, 1200), .4, 2, 1, 2, .1), .01, .8), (knock(r, 1300, .1, .045), .05, .7))


@S('starfall', -11, duck=.55, max=1, pr=9)
def _(r, i):  # one arrow up; a held breath; the sky leans down
    up = np.exp(np.interp(tt(.62), [0, .62], np.log([420, 2700])))
    return lay((twang(r, 70, 1.8), 0, .9), (osc(up, .62) * dec(.62, .9, .01), .01, .16), (whoosh(r, .6, (500, 1500, 3600), .3, 2, 1, 1.6, .2), 0, .5), (chord(strings, r, 'D5 A5 E6', 1., .6, art='swell', n=5), .3, .4), (chord(choir, r, 'D4 A4 E5', .9, .8, v='u', n=3, art='swell'), .35, .5), (shimmer(r, 1.4, [note(n) for n in ('D5', 'A5', 'E6', 'C6')], 1100, 3800, 26, .2, .7), .45, .42), (boom(r, .9, 56, 1., 1800, .4, 1.8), .98, .8), (hit(r, 1., 'bell', note('D4'), .4, .6), .98, .4))


@S('starfall.hit', -15, 3, push=9, max=4, cd=.08, pr=7, jit=.07, duck=.08)
def _(r, i):  # a short scream of air, then light breaking on stone
    f = np.exp(np.interp(tt(.16), [0, .16], np.log([2600, 700]))); return lay((osc(f, .16) * np.linspace(.2, 1, ns(.16)) ** 2, 0, .2), (whoosh(r, .17, (2600, 1500, 600), .9, 2, 1.4, 1, .2), 0, .4), (boom(r, .5, 78, .5, 4200, .1), .15, .9), (grains(r, .5, [(0, 420), (.5, 8)], 'glass', 1050 + 130 * i, .8, .4), .155, .5), (hit(r, .6, 'bell', (587, 659, 880)[i], .22, .8), .15, .28))


# ================================================================= VYREL
def cuts(r, times, f=2300):
    m = Mix()
    for k, at in enumerate(times): m.add(lay((whoosh(r, .1, (f * .4, f * r.uniform(.72, .95), f * .3), .4, 2, 1.4, 2, .1, edge=.4, edgef=3.6, edgeq=14), 0, 1), (hit(r, .16, 'sword', 1250 * r.uniform(.9, 1.15), .12, .95), .035, .3)), at, 1 - .05 * k)
    return m.out()


@S('swing.vyrel', -26, 2, **{**SW, 'cd': .04})
def _(r, i): return lay((whoosh(r, .16, (560, 1900 + 200 * i, 700), .5, 1.8, 1.8, 2, .2, edge=.35, edgef=3.6, edgeq=14), 0, 1), (whoosh(r, .15, (500, 1600, 640), .5, 1.8, 1.8, 2, .2, edge=.3, edgef=3.6, edgeq=14), .045, .7))


@S('hit.vyrel', -21, 3, **HIT)
def _(r, i):
    one = lambda f: lay((knock(r, 1250, .1, .05), 0, .9), (thud(r, .1, 185, .06), 0, .5), (hit(r, .16, 'sword', f, .13, .95), 0, .5)); return lay((one(1080 + 90 * i), 0, 1), (one(1290 + 90 * i), .034, .75))


@S('zephyrslash', -14)
def _(r, i):  # he is air until the fourth cut
    return lay((whoosh(r, .5, (380, 2100, 420), .3, 1.5, 1.2, 2, .5, edge=.2), 0, .8), (cuts(r, (.06, .115, .165, .21)), 0, .8), (mono(flute(r, 'A5', .16, .6, prev='D5')), .02, .22), (sub(.3, 190, 70, .04, .2), .02, .5), (knock(r, 900, .14, .07), .21, .6))


@S('cycloneedge', -15)
def _(r, i):  # a ring of steel spins up and sings
    d = .72; hz = [(0, 9), (.22, 19), (d, 7)]
    return lay((spin(r, d, hz, (420, 2300), 1.7, .5) * hump(d, .28, .8, 1.5), 0, 1), (spin(r, d, hz, (300, 1700), 1.7, .4) * hump(d, .3, .8, 1.5), .026, .6), (N(modal(noise(r, d, 0) * .02 * hump(d, .3), mat(r, 'sword', 840, 16, .5))), 0, .25), (cuts(r, (.05, .13, .2, .28, .37), 2000), 0, .4), (sub(.3, 150, 64, .04, .2), .02, .5))


@S('updraft', -15)
def _(r, i):  # everything goes up
    d = 1.; return lay((whoosh(r, d, (90, 520, 1900), .55, 1.1, 1.2, 1.5, .9), 0, .9), (wind(r, d, [(0, 220), (.6, 760), (d, 1300)], 8, 2, hump(d, .55, 1.1, 1.3)), 0, .45), (mono(flute(r, 'A4', .45, .7, prev='D4')), .22, .28), (mono(flute(r, 'D5', .35, .6, prev='A4')), .5, .2), (thud(r, .3, 74, .18), 0, .7), (leaves(r, .8, [(0, 160), (.8, 30)]), .05, .12))


@S('windwall', -16)
def _(r, i):
    d = 1.; return lay((thud(r, .25, 80, .16), 0, .7), (knock(r, 480, .25, .14), 0, .6), (whoosh(r, .55, (110, 760, 420), .3, 1., 1, 1.6, 1), 0, .9), (wind(r, d, [(0, 260), (.3, 600), (d, 470)], 9, 2.2, [(0, 0), (.22, 1), (d, .15)], .8), .05, .65))


@S('windwall.loop', -27, loop=1.6, **LOOP)
def _(r, i): return lay((wind(r, 2., 640, 14, 1.8, whistle=1.2), 0, 1), (wind(r, 2., 300, 5, 1.3, whistle=.3), 0, .35))


@S('tailwind', -19)
def _(r, i):  # three quick gusts at his heels
    m = Mix()
    for k, at in enumerate((0, .12, .22)): m.add(whoosh(r, .24, (380 + 160 * k, 1200 + 420 * k, 520), .35, 1.6, 1.2, 1.8, .4), at, .7 + .15 * k)
    return lay((m.out(), 0, 1), (mono(flute(r, 'A4', .1, .5)), .02, .3), (mono(flute(r, 'D5', .1, .6)), .13, .32), (mono(flute(r, 'E5', .34, .65, prev='D5')), .24, .36))


@S('slipstream', -19)
def _(r, i):  # distance folds: heard backwards
    x = lay((hit(r, .34, 'glass', 880, .6, .6), 0, .6), (hit(r, .34, 'glass', 1318, .5, .6), 0, .4), (whoosh(r, .34, (2100, 1200, 420), .05, 1.8, 1, 2, .3), 0, .8))
    return lay((rev(x), 0, .9), (fm([(0, 1500), (.14, 260)], 1.5, 1.2, .16) * dec(.16, .16), .335, .3), (whoosh(r, .2, (2600, 900, 300), .08, 1.8, 1, 2), .335, .6), (sub(.16, 200, 84, .02, .1), .335, .5))


@S('slipstream.hit', -25, 2, **HIT)
def _(r, i): return lay((whoosh(r, .11, (3200, 1500, 600), .15, 2.2, 1, 1.6, .2), 0, 1), (fm([(0, 1900 + 200 * i), (.09, 480)], 1.5, 1., .1) * dec(.1, .1), 0, .25))


@S('tempest', -11, duck=.55, max=1, pr=9)
def _(r, i):  # the fourth wind comes for its rematch
    d = 1.75; e = [(0, .05), (1.1, 1), (d, .25)]
    return lay((wind(r, d, [(0, 160), (1.1, 520), (d, 420)], 9, 1.8, e, .9), 0, .9), (wind(r, d, [(0, 230), (1.1, 690), (d, 560)], 12, 2.3, e, 1.), 0, .4), (spin(r, d, [(0, 1.5), (1.1, 6), (d, 4)], (160, 900), 1., .1, .7) * ctl(e, ns(d)), 0, .7), (chord(brass, r, 'D3 Eb3', 1., .8, kind='horn', n=2, art='swell'), .1, .42), (boom(r, .8, 54, 1., 1500, .6, 1.8), 1.02, .7), (grains(r, d, [(0, 5), (1.1, 90), (d, 40)], 'stone', 520, 1., 1.), 0, .22))


@S('tempest.loop', -17, loop=2.2, **{**LOOP, 'max': 1, 'pr': 8})
def _(r, i):
    d = 2.5; return lay((spin(r, d, 3.1818, (90, 620), .9, .08, .85), 0, 1), (N(lp(noise(r, d, -5), 210)) * (.4 + .6 * np.sin(TAU * 1.5909 * tt(d)) ** 2), 0, .9), (wind(r, d, 330, 12, 1.2, whistle=.7), 0, .35), (grains(r, d, 60, 'stone', 480, 1., .9), 0, .4))


@S('tempest.end', -20)
def _(r, i): return lay((wind(r, .95, [(0, 560), (.95, 190)], 8, 2, dec(.95, 1.1, .01)), 0, 1), (whoosh(r, .8, (820, 420, 110), .08, 1, 1, 2, .9), 0, .5), (grains(r, .7, [(0, 90), (.7, 6)], 'stone', 480), .05, .3))


# ================================================================= KORRIGAN
@S('swing.korrigan', -27, 2, **{**SW, 'cd': .04})
def _(r, i): return lay((whoosh(r, .11, (700, 2100 + 200 * i, 900), .5, 1.8, 1.8, 2, .15, edge=.35, edgef=3.4, edgeq=14), 0, 1), (whoosh(r, .1, (620, 1750, 760), .5, 1.8, 1.8, 2, .15, edge=.35, edgef=3.4, edgeq=14), .038, .7))


@S('hit.korrigan', -21, 3, **HIT)
def _(r, i): return lay((knock(r, 1450, .08, .04), 0, .9), (thud(r, .1, 170, .05), 0, .5), (squelch(r, .13, (420, 2300), 28) * dec(.13, .12), .006, .5), (hit(r, .12, 'sword', 1650 + 140 * i, .08, .95), 0, .35))


@S('festeringfan', -17)
def _(r, i):  # flick-flick-flick, and a wet laugh of steel
    m = Mix()
    for k, at in enumerate((0, .042, .084)): m.add(lay((whoosh(r, .16, (640, 1950 - 200 * k, 460), .25, 1.9, 1, 2, .15, edge=.4, edgef=3.4, edgeq=14), 0, 1), (hit(r, .22, 'sword', 1480 + 190 * k, .14, .8), 0, .3)), at)
    return lay((m.out(), 0, 1), (squelch(r, .26, (300, 1600), 20) * hump(.26, .3), .05, .4), (squeak(r, .07, [(0, 1700), (.07, 2300)]), .16, .16))


@S('festeringfan.hit', -23, 2, **HIT)
def _(r, i): return lay((knock(r, 1300, .08, .04), 0, .9), (squelch(r, .12, (380, 2000), 26) * dec(.12, .11), 0, .5), (sizzle(r, .3, dec(.3, .32, .02)), .03, .3))


@S('gutterlunge', -16)
def _(r, i):  # claws, a squeak of joy, and something tears
    rip = N(grains(r, .2, 900, 'shell', 1500, .6, .3) * hump(.2, .4)); return lay((scurry(r, .16, 160, 1200), 0, .4), (squeak(r, .13, [(0, 1300), (.05, 2200), (.13, 1500)], .05, 40, .2, (.5, .25)), .03, .3), (whoosh(r, .36, (500, 1900, 420), .35, 1.6, 1.3, 2, .4), .02, .8), (rip, .16, .5), (squelch(r, .2, (300, 1500), 24) * hump(.2, .3), .18, .5), (knock(r, 1000, .14, .08), .17, .8), (hit(r, .2, 'sword', 1500, .12, .9), .17, .25), (thud(r, .16, 130, .09), .17, .6))


@S('ratswarm', -16)
def _(r, i):  # two fingers in the mouth; the drains answer
    w = [(0, 1250), (.07, 1950), (.2, 1900), (.27, 1300), (.34, 1700), (.44, 1750)]; wh = squeak(r, .44, w, .012, 6, .35, (.1, .03)) ; wh = N(wh * ar(.44, .02, .06))
    return lay((wh, 0, .55), (verb(wh, 'lane', .6, .3)[ns(.05):], .05, .18), (scurry(r, .85, [(0, 10), (.85, 420)], 1100, [(0, .1), (.6, 1), (.85, .4)]), .2, .8), (rats(r, .8, 9, (1300, 2500)), .28, .4), (N(lp(noise(r, .8, -5), 260)) * hump(.8, .7), .2, .3))


@S('ratswarm.loop', -23, loop=1.6, **LOOP)
def _(r, i): return lay((scurry(r, 2.2, 330, 1050), 0, 1), (rats(r, 2.2, 14, (1300, 2500)), 0, .45), (grains(r, 2.2, 60, 'bone', 620, .6, .6), 0, .35), (N(lp(noise(r, 2.2, -5), 300)) * drift(r, ns(2.2), 8, .3, 1), 0, .22))


@S('chokingsmog', -18)
def _(r, i):  # the bottle goes, and so does your lunch
    return lay((crack(r, .05, 1200, 7000, .03), 0, .6), (grains(r, .4, [(0, 700), (.08, 160), (.4, 8)], 'glass', 1500, .8, .35), 0, .7), (thud(r, .14, 150, .08), 0, .5), (N(noise(r, .8, -.5, 500, 5200) * hump(.8, .2, 1, 1.8)), .03, .5), (bubbles(r, .5, 50, (140, 600), 1.3, 5), .06, .4))


@S('chokingsmog.loop', -34, loop=1.4, **LOOP)
def _(r, i): return lay((N(noise(r, 2., -1.5, 350, 4200)) * drift(r, ns(2.), 3, .4, 1), 0, .8), (bubbles(r, 2., 12, (130, 480), 1.2, 5, None, (.05, .14)), 0, .5))


@S('verminskin', -20)
def _(r, i):  # sniff, sniff - gone
    sn = lambda: N(whisper(r, .09, [(0, 'i'), (.09, 'e')], 1.5) * hump(.09, .7, 1.5, 1)); return lay((sn(), 0, .6), (sn(), .12, .7), (scurry(r, .42, [(0, 300), (.42, 90)], 1300, dec(.42, .5, .01)), .22, .8), (whoosh(r, .34, (420, 1500, 380), .3, 1.5, 1.2, 2, .4), .22, .6), (squeak(r, .06, [(0, 2100), (.06, 1600)]), .3, .2))


@S('plaguemonger', -18)
def _(r, i):  # it bubbles, it buzzes, it finds this funny
    fly = lp(osc(190 * np.exp(drift(r, ns(.9), 7, -.12, .12)), .9, 'saw'), 2600) * drift(r, ns(.9), 11, .1, 1) * hump(.9, .4); m = Mix()
    for k in range(4): m.add(squeak(r, .07, [(0, 1500 - 60 * k), (.07, 1100)]), .3 + .13 * k, .3); m.add(knock(r, 520 - 30 * k, .08, .04), .3 + .13 * k, .5)
    return lay((bubbles(r, .9, 48, (110, 780), 1.3, 6, hump(.9, .4), (.04, .13)), 0, .9), (squelch(r, .7, (180, 900), 11) * hump(.7, .4), .05, .4), (N(fly), 0, .2), (m.out(), .02, .6))


@S('plaguemonger.hit', -22, 2, **HIT)
def _(r, i): return lay((sub(.12, 330, 90, .02, .09, 1.4), 0, .6), (knock(r, 640, .14, .08), 0, .7), (squelch(r, .3, (260, 1500), 20) * dec(.3, .3), 0, .8), (bubbles(r, .3, 80, (200, 900), 1.3, 8), .02, .5))


@S('thousandteeth', -11, duck=.55, max=1, pr=9)
def _(r, i):  # a cracked horn, a squeal from every drain in the Vale, and then the flood
    d = 1.75; horn = lay((mono(brass(r, 'D3', .62, .9, 'war', 1, growl=.5)), 0, .8), (mono(brass(r, 'F3', .5, .9, 'war', 1, growl=.6)), .06, .4))
    return lay((horn, 0, .8), (rats(r, .5, 9, (1500, 2700)), .35, .5), (scurry(r, d, [(0, 5), (.9, 700), (d, 420)], 950, [(0, .05), (1., 1), (d, .3)]), 0, .95), (N(lp(noise(r, d, -5), 230)) * hump(d, .62, 1.5, 1.6), 0, .8), (rats(r, 1.1, 22, (1200, 2600)), .6, .5), (grains(r, d, [(0, 5), (1., 220), (d, 90)], 'rock', 340, 1, .8, env=hump(d, .6)), 0, .3), (knock(r, 420, .4, .3), .78, .5))


@S('thousandteeth.loop', -16, loop=2.1, **{**LOOP, 'max': 1, 'pr': 8})
def _(r, i): return lay((scurry(r, 2.4, 620, 820), 0, .9), (rats(r, 2.4, 34, (1150, 2500)), 0, .5), (N(lp(noise(r, 2.4, -4), 420)) * drift(r, ns(2.4), 9, .35, 1), 0, 1.), (grains(r, 2.4, 150, 'bone', 520, .7, .9), 0, .5))


@S('thousandteeth.end', -20)
def _(r, i): return lay((scurry(r, .9, [(0, 420), (.9, 8)], 1000, [(0, 1), (.9, .1)]), 0, 1), (rats(r, .8, 7, (1500, 2700), [(0, 1), (.8, .2)]), 0, .4))
