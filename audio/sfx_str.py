"""Baldric (steel, sunlit bells) - Gorvana (fire, dragon throat) - Thrainn (anvils, rune-stone) - Joruun (thunder, voltage) - Tarvek (timber, iron, mechanisms)"""
from fx import *

S = Shelf('sfx_str', pr=5)
HIT = dict(max=4, cd=.045, pr=4, jit=.05)
SW = dict(max=3, cd=.06, pr=3, jit=.06, rv=.12)
LOOP = dict(max=2, pr=5, jit=0, rv=.15)


# ================================================================= BALDRIC
@S('swing.baldric', -25, 2, **SW)
def _(r, i):
    return lay((whoosh(r, .3, (300, 1500 + 200 * i, 420), .6, 1.1, edge=.3), 0, 1), (hit(r, .3, 'sword', 980, .3, .4) * hump(.3, .5), 0, .08))


from nov import pipes as choir


@S('hit.baldric', -20, 3, **HIT)
def _(r, i):
    return chop(r, .3, 118 - 8 * i, 1.05, ('sword', (700, 820, 640)[i], .3, .5), .6, .08, 0, .25)


@S('shieldbreaker', -15, push=9)
def _(r, i):  # one enormous cut: air, then steel through a shield
    return lay((whoosh(r, .42, (520, 1250, 150), .16, 1., 1.2, 2.4, .8), 0, .6), (slam(r, .55, .8, 62, 'iron', 420, .8, .35), .03, 1), (hit(r, .9, 'sword', 410, .8, .9), .03, .55), (hit(r, .5, 'plate', 185, .5, .7), .034, .5), (grains(r, .4, [(0, 300), (.4, 8)], 'iron', 620, .8, .5), .05, .3))


@S('oathstrike', -15, push=9)
def _(r, i):  # a verdict: the bell answers the blow
    return lay((slam(r, .5, .7, 66, 'stone', 160, .9, .2), 0, .9), (hit(r, 1.15, 'bell', note('D4'), .42, .72), 0, .75), (hit(r, .6, 'sword', 880, .5, .9), 0, .3), (chord(choir, r, 'D4 A4', .3, .8, v='a', n=3, art='stab'), .01, .42), (shimmer(r, .6, [note('D6'), note('A5')], 1100, 3600, 9, .02, .4), .03, .16))


@S('rampart', -14, push=9)
def _(r, i):  # shield edge into the earth, ring of force rolling out
    return lay((slam(r, .9, 1.25, 50, 'stone', 620, .7, .55), 0, 1), (hit(r, .9, 'plate', 118, .55, .6), 0, .6), (whoosh(r, .7, (900, 420, 80), .07, .9, 1, 2.2, 1., .1), .015, .55))


@S('bannervale', -17)
def _(r, i):  # pole driven home, cloth cracks in the wind, old horns
    m = lay((hit(r, .4, 'plank', 150, 1., .5), 0, .8), (thud(r, .3, 82, .2), 0, .9), (grains(r, .3, [(0, 300), (.3, 5)], 'stone', 700), .01, .25), (chord(brass, r, 'D3 A3', .75, .55, kind='horn', n=3), .07, .5))
    for at, g in ((.16, .6), (.36, .5), (.6, .32)): m = lay((m, 0, 1), (cloth(r, .24, (150, 1300)), at, g))
    return m


@S('bannervale.loop', -33, loop=1.5, **LOOP)
def _(r, i):
    m = Mix(2.2)
    for at in (.1, .52, .86, 1.21): m.add(cloth(r, .3, (130, 900), .3), at, r.uniform(.5, 1))
    return N(m.out()) * .8 + .35 * wind(r, len(m.out()) / SR, 300, 3, 1, whistle=.15)


@S('aegisdawn', -17)
def _(r, i):  # light gathers into a dome and locks
    return lay((whoosh(r, .36, (280, 900, 1900), .8, 1.3, 1.8, 1.5, .2), 0, .32), (shimmer(r, .95, [note(n) for n in ('D5', 'F#5', 'A5')], 900, 3000, 16, .16, .5), 0, .5), (chord(choir, r, 'D4 F#4 A4', .5, .6, v='a', n=3), 0, .5), (hit(r, .8, 'glass', 1175, .9, .7), .27, .32), (hit(r, .7, 'plate', 294, .55, .45), .28, .45), (sub(.35, 150, 73, .04, .25), .28, .45))


@S('vigor', -18)
def _(r, i):  # breath, heartbeat, warmth
    return lay((sub(.25, 92, 50, .03, .18), 0, .9), (sub(.25, 82, 46, .03, .16), .17, .7), (whisper(r, .55, [(0, 'u'), (.25, 'a'), (.55, 'o')], .95), .02, .28), (tune(brass, r, 'D3@.05:.28 A3@.27:.55', .5, kind='horn', n=3), 0, .55), (chord(choir, r, 'A3 D4', .55, .5, v='o', n=3), .27, .4), (shimmer(r, .7, [note('D5'), note('A5')], 900, 2600, 8, .15), .28, .16))


@S('colossus', -11, push=9, duck=.6, max=1, pr=9)
def _(r, i):  # plates of living gold assemble, then the giant stands
    gold = grains(r, 1.05, [(0, 8), (.7, 60), (1.05, 150)], 'plate', 520, .8, .35, 6, 1.6, .9, .7, [(0, .2), (1.05, 1)])
    return lay((creak(r, 1.05, [(0, 14), (1.05, 58)], 'plate', 96, .1, .4, env=[(0, .3), (1., 1), (1.05, .4)]), 0, .32), (gold, 0, .4), (chord(brass, r, 'D2 A2 D3', 1.05, .85, kind='tbn', n=3, art='swell'), 0, .6), (suck(r, .5, (200, 1800)), .55, .2),
               (slam(r, 1.1, 1.5, 44, 'plate', 220, .8, .25), 1.06, 1), (hit(r, 1.7, 'bell', note('D3'), .5, .6), 1.06, .6), (chord(choir, r, 'D3 A3 D4 F#4 A4', .9, .9, v='a', n=3), 1.06, .75), (chord(brass, r, 'D3 A3 D4 F#4', .8, .9, kind='horn', n=3), 1.06, .55), (tam(r, 1.6, .8).mean(0), 1.06, .4))


@S('colossus.end', -19)
def _(r, i):
    return lay((hit(r, .9, 'bell', note('A2'), .3, .3), 0, .5), (grains(r, .8, [(0, 160), (.8, 5)], 'plate', 760, .9, .3, env=[(0, 1), (.8, .2)]), 0, .5), (whoosh(r, .8, (900, 420, 110), .1, 1, 1, 2), 0, .5))


# ================================================================= GORVANA
@S('swing.gorvana', -24, 2, **SW)
def _(r, i):
    return lay((whoosh(r, .34, (150, 820 + 160 * i, 220), .6, 1., body=.8, air=.15, edge=.12), 0, 1), (fire(r, .3, hump(.3, .6), 1, .5), .02, .16))


@S('hit.gorvana', -19, 3, **HIT)
def _(r, i):
    return chop(r, .32, 92 - 6 * i, 1.25, ('iron', (360, 430, 330)[i], .4, .42), .6, .2, .35, .3)


@S('magmamaul', -17)
def _(r, i):  # she leaves the ground
    return lay((whoosh(r, .5, (110, 640, 1050), .7, 1., 1.4, 1.6, .9), 0, .8), (ignite(r, .5), 0, .6), (roar(r, .42, 92, .72, .35, 'uaA', .5, .3, 30), .02, .4), (grains(r, .2, [(0, 300), (.2, 5)], 'stone', 500), 0, .25))


@S('magmamaul.hit', -12, push=9, duck=.2)
def _(r, i):  # two axes, a heartbeat apart, and the road opens
    return lay((slam(r, 1., 1.3, 50, 'rock', 700, .8, .5), 0, 1), (hit(r, .5, 'iron', 300, .7, .85), 0, .4), (hit(r, .5, 'iron', 352, .7, .85), .05, .4), (thud(r, .3, 74, .2), .05, .7), (boom(r, .9, 62, .8, 3600, .2), .03, .5), (fire(r, .95, dec(.95, .9, .05), 1.3, .5), .06, .5), (bubbles(r, .8, 45, (90, 520), 1.3, 4, dec(.8, .8), (.05, .18)), .1, .5))


@S('magmamaul.loop', -28, loop=1.4, **LOOP)
def _(r, i):
    return lay((bubbles(r, 2., 24, (80, 420), 1.3, 4, None, (.06, .2)), 0, .8), (fire(r, 2., 1, 1.4, .35, .6, .15), 0, .6), (squelch(r, 2., (90, 500), 6, .2), 0, .22))


@S('twinfang', -17)
def _(r, i):  # both axes leave her hands spinning
    a = spin(r, .55, [(0, 17), (.55, 11)], (240, 1500), 1.4, .35) * np.linspace(1, .25, ns(.55)); b = spin(r, .5, [(0, 15), (.5, 10)], (200, 1250), 1.4, .35) * np.linspace(1, .2, ns(.5))
    return lay((whoosh(r, .26, (200, 1100, 500), .35), 0, .7), (a, .03, .8), (b, .1, .7), (hit(r, .35, 'iron', 640, .5, .6), .01, .22), (hit(r, .35, 'iron', 560, .5, .6), .09, .2))


@S('twinfang.loop', -25, loop=.5, **{**LOOP, 'jit': .02})
def _(r, i):
    return lay((spin(r, .7, 12, (220, 1300), 1.4, .35, .9), 0, 1), (spin(r, .7, 12, (330, 1700), 1.6, .3, .9), .035, .5))


@S('twinfang.hit', -21, 2, **HIT)
def _(r, i):
    return chop(r, .22, 125, .8, ('iron', 520 + 80 * i, .25, .4), .6, .25, .2, .2)


@S('twinfang.end', -22)
def _(r, i):  # smack, smack: home again
    one = lambda k: lay((thud(r, .16, 150 * k, .09, .9, 1600), 0, .9), (hit(r, .2, 'wood', 270 * k, .9, .5), 0, .5), (hit(r, .28, 'iron', 600 * k, .4, .5), 0, .22))
    return lay((one(1), 0, 1), (one(1.1), .085, .85))


@S('cinderroar', -13, duck=.25)
def _(r, i):
    x = roar(r, 1.25, 66, .6, .28, 'uaA', .62, .4, 27); return lay((x, 0, 1), (sub(.8, 90, 44, .12, .7, 1.8, .05), .05, .45), (fire(r, 1.2, hump(1.2, .35, 1, 1.4), 1.1, .9), .06, .42), (grains(r, 1.1, [(0, 20), (.35, 160), (1.1, 8)], 'wood', 1900, .8, .1), .1, .2))


@S('tailsweep', -15)
def _(r, i):  # low, wide and scaly
    return lay((whoosh(r, .42, (70, 380, 95), .2, .8, 1.3, 2, 1.1, .1), 0, .9), (slam(r, .55, .9, 56, 'stone', 300, .5, .3), .07, .9), (crack(r, .08, 380, 4200, .05), .065, .6), (grains(r, .4, [(0, 80), (.1, 420), (.4, 20)], 'shell', 620, .8, .8), .03, .4))


@S('emberhide', -18)
def _(r, i):  # scale after scale catches
    return lay((ignite(r, .75, (100, 700, 240), .3), 0, .9), (grains(r, .8, [(0, 15), (.35, 190), (.8, 30)], 'shell', 900, .9, .5), 0, .35), (fire(r, .95, hump(.95, .4, 1, 1.4), 1, .8), .08, .55), (voc(r, .8, [(0, 48), (.4, 62), (.8, 44)], [(0, 'g'), (.4, 'O'), (.8, 'g')], None, .6, .7, .3, jit=.06, shim=.3, sub=.7, grl=.5, grate=24, drive=2), .05, .4))


@S('emberhide.loop', -31, loop=1.4, **LOOP)
def _(r, i): return fire(r, 2.1, 1, .8, .9, .8, .3)


@S('dragonblood', -17)
def _(r, i):  # two great heartbeats, then the blood comes up hot
    return lay((sub(.3, 118, 47, .03, .24, 2.2), 0, 1), (sub(.3, 100, 42, .03, .2, 2.2), .15, .8), (whoosh(r, .75, (100, 520, 180), .45, .9, 1.5, 1.6, 1), .16, .55), (roar(r, .7, 58, .62, .5, 'gOg', .45, .25, 22), .2, .5), (bubbles(r, .6, 60, (110, 700), 1.4, 6, hump(.6, .4)), .2, .3), (chord(brass, r, 'D2 A2', .55, .5, kind='tuba', n=2), .22, .4))


@S('wyrmfire', -11, duck=.6, max=1, pr=9)
def _(r, i):  # breath in, wings open, and the sky is on fire
    return lay((suck(r, .42, (160, 1500), 1.1, curve=2.2), 0, .5), (flap(r, .42, 62, .6), .04, .75), (roar(r, 1.2, 60, .52, .25, 'uaa', .6, .4, 25), .36, .75), (boom(r, 1.1, 58, 1.2, 5200, .4), .4, .9), (fire(r, 1.35, [(0, 0), (.05, 1), (.5, .85), (1.35, 0)], 1.7, .4, 1.2), .4, .9), (chord(brass, r, 'D2 A2 Eb3', .9, .9, kind='tbn', n=2), .4, .28))


@S('wyrmfire.loop', -16, loop=2., **{**LOOP, 'max': 1, 'pr': 8})
def _(r, i):
    d = 2.3; n = ns(d); return lay((fire(r, d, 1, 1.9, .3, 1.2, .3), 0, .9), (N(lp(noise(r, d, -5), 210)) * drift(r, n, 9, .45, 1), 0, .6), (roar(r, d, 52, .5, .5, 'aaa', .5, .6, 24) * 0 + voc(r, d, 58, 'a', 1., .5, .7, .8, jit=.06, shim=.3, sub=.6, grl=.5, grate=25, bw=1.8, drive=2), 0, .42))


@S('wyrmfire.end', -19)
def _(r, i):
    return lay((lp(fire(r, .95, dec(.95, .9, .01), 1.6, .4), [(0, 5000), (.95, 260)]), 0, 1), (grains(r, .9, [(0, 60), (.9, 8)], 'wood', 1500, 1, .12), .05, .28), (sub(.4, 70, 38, .1, .35), 0, .4))


# ================================================================= THRAINN
def rune(r, d, notes='D3 A3', a=.12, rel=.4):
    """carved light: a hollow stone hum"""
    t = tt(d); x = sum(np.sin(TAU * note(n) * t + .8 * np.sin(TAU * note(n) * 2.003 * t)) * (1 + .25 * np.sin(TAU * 6.5 * t + k)) for k, n in enumerate(notes.split())); return N(x * ar(d, a, rel))


@S('swing.thrainn', -23, 2, **SW)
def _(r, i):
    return lay((whoosh(r, .4, (90, 470 + 70 * i, 130), .62, 1., body=1., air=.08), 0, 1), (rune(r, .36, 'A3', .2, .15), .02, .07))


@S('hit.thrainn', -18, 3, **HIT)
def _(r, i):
    return punch(lay((thud(r, .34, 72 - 4 * i, .2, .8, 1100), 0, .85), (knock(r, 520, .2, .12), 0, .75), (hit(r, .45, 'anvil', (690, 760, 620)[i], .2, .8), 0, .4), (crack(r, .05, 300, 4200, .03), 0, .5), (grains(r, .22, [(0, 380), (.22, 10)], 'stone', 520), .005, .3)), .5)


@S('anvilfall', -18)
def _(r, i):
    return lay((slam(r, .3, .6, 78, 'stone', 260, .4, .4), 0, .6), (whoosh(r, .5, (130, 560, 1200), .8, 1.1, 1.4, 1.3, .8), .02, .7), (rune(r, .5, 'D3 A3 D4', .4, .08) * np.linspace(.3, 1, ns(.5)), .02, .35))


@S('anvilfall.hit', -12, push=9, duck=.2)
def _(r, i):  # CLANG
    return lay((slam(r, 1., 1.15, 50, 'rock', 620, .8, .45), 0, 1), (hit(r, 1.25, 'anvil', 322, .75, .85), 0, .75), (hit(r, .9, 'anvil', 655, .6, .9), 0, .35), (rune(r, .7, 'D3 A3', .01, .5), .02, .2))


@S('hammerwave', -15)
def _(r, i):  # a wave with a heartbeat in it, rolling away
    d = 1.05; t = tt(d); roll = N(lp(noise(r, d, -4), [(0, 900), (d, 260)]) * (.25 + .75 * np.clip(np.sin(TAU * np.cumsum(np.linspace(15, 8, len(t))) / SR), 0, 1) ** 1.3) * dec(d, 1.1, .02))
    return lay((slam(r, .5, .8, 58, 'stone', 420, .7, .4), 0, .95), (hit(r, .5, 'anvil', 480, .25, .7), 0, .3), (roll, .05, .75), (rune(r, d, 'D3 A3 E4', .05, .9), .03, .3), (grains(r, .9, [(0, 200), (.9, 25)], 'stone', 380, 1, 1.2, env=[(0, 1), (.9, .15)]), .06, .35))


@S('hammerwave.hit', -21, 2, **HIT)
def _(r, i): return lay((thud(r, .26, 88, .18, .7), 0, 1), (grains(r, .22, [(0, 500), (.22, 10)], 'rock', 420), 0, .5), (rune(r, .2, 'A3', .01, .18), 0, .22))


@S('chains', -16)
def _(r, i):  # iron comes up through the stone and locks
    return lay((slam(r, .45, .7, 64, 'rock', 520, .5, .6), 0, .75), (chain(r, .72, [(0, 190), (.45, 110), (.72, 30)], 900, .6, [(0, .6), (.1, 1), (.72, .5)], 1.4), .03, .75), (hit(r, .4, 'iron', 270, .9, .75), .56, .7), (hit(r, .4, 'iron', 236, 1., .75), .64, .8), (thud(r, .25, 92, .14), .64, .6), (rune(r, .7, 'D3 F3', .3, .2), .2, .2))


@S('chains.loop', -31, loop=1.4, **LOOP)
def _(r, i): return lay((creak(r, 2., 11, 'iron', 210, .4, .7), 0, .6), (chain(r, 2., 12, 900, .6), 0, .7), (rune(r, 2., 'D3 F3', .01, .01), 0, .12))


@S('seismicrift', -14, duck=.15)
def _(r, i):  # the lane tears along its length
    d = 1.2; return lay((creak(r, d, [(0, 22), (.35, 85), (d, 16)], 'rock', 74, .35, 1.3, .3, hump(d, .28, .8, 1.3)), 0, .7), (boom(r, d, 52, 1.1, 2200, .6), 0, .8), (grains(r, d, [(0, 200), (.3, 620), (d, 12)], 'rock', 300, 1.2, 1.6, env=hump(d, .3, .7, 1.2)), 0, .7), (crack(r, .06, 250, 4200, .05), .05, .5))


@S('seismicrift.loop', -30, loop=1.4, **LOOP)
def _(r, i): return lay((creak(r, 2.1, 31, 'rock', 120, .5, 1.2, .4), 0, .8), (N(lp(noise(r, 2.1, -5), 190)), 0, .45), (grains(r, 2.1, 26, 'rock', 360, 1., 1.2), 0, .5))


@S('runeward', -18)
def _(r, i):  # clack, clack, clack - and the runes wake
    m = Mix()
    for k, (at, f) in enumerate(((0, 230), (.095, 285), (.19, 350))): m.add(lay((hit(r, .22, 'rock', f, 1.6, .6), 0, .9), (thud(r, .2, f * .38, .12, .4), 0, .7), (grains(r, .14, 200, 'stone', 900), 0, .12)), at, .85 + .1 * k)
    return lay((m.out(), 0, 1), (rune(r, .85, 'D4 A4 D5', .06, .7), .19, .3), (hit(r, .7, 'glass', note('D5'), .8, .6), .19, .25), (rune(r, .85, 'D3 A3', .06, .7), .19, .3))


@S('forgeheart', -18)
def _(r, i):  # bellows, furnace, two taps to test the steel
    return lay((whoosh(r, .4, (170, 620, 200), .45, .8, body=.9), 0, .75), (fire(r, .95, hump(.95, .4, 1.2, 1.4), 1.6, .5), .12, .75), (hit(r, .6, 'anvil', 880, .3, .8), .42, .3), (hit(r, .6, 'anvil', 880, .35, .8), .6, .36), (sub(.4, 90, 48, .05, .3), .42, .4), (chord(brass, r, 'D3 A3', .5, .45, kind='tuba', n=2), .4, .3))


@S('anvilofages', -13, duck=.5, max=1, pr=9)
def _(r, i):  # a horn under the mountain; something answers from above
    d = 1.2; t = tt(d); f = 1150 * np.exp(-1.9 * (t / d) ** 1.7); fall = np.sin(TAU * np.cumsum(f * (1 + .006 * np.sin(TAU * 7 * t))) / SR) * (t / d) ** 1.5
    return fade(lay((chord(brass, r, 'D2 A2', .75, .95, kind='war', n=2, growl=.15), 0, .8), (fall, 0, .2), (bp(noise(r, d, -2), f * 1.5, 2.2) * (t / d) ** 2.2 * .3, 0, 1), (N(lp(noise(r, d, -5), 160)) * (t / d) ** 2, 0, .6), (rune(r, d, 'D3 A3 D4', 1., .05), 0, .25)), 0, .05)


@S('anvilofages.hit', -8, push=9, duck=.75, max=1, pr=9)
def _(r, i):  # the anvil that built the mountain
    return lay((slam(r, 1.8, 2., 40, 'rock', 900, 1., .5), 0, 1), (boom(r, 1.9, 50, 1.6, 6000, .8, 2.8), 0, .8), (hit(r, 2.2, 'anvil', 108, 1., .75), 0, .9), (hit(r, 2., 'anvil', 219, .8, .85), 0, .5), (hit(r, 2.2, 'gong', 74, .7, .4), 0, .4), (hit(r, 1.2, 'anvil', 640, .8, .9), .004, .22))


@S('anvilofages.loop', -28, loop=1.5, **LOOP)
def _(r, i): return lay((rune(r, 2.1, 'D2 A2 D3 F3', .01, .01), 0, .7), (creak(r, 2.1, 24, 'rock', 150, .4, 1., .3), 0, .6), (N(modal(noise(r, 2.1, -2) * .02, mat(r, 'anvil', 216, 12, .5))), 0, .35))


# ================================================================= JORUUN
@S('swing.joruun', -23, 2, **SW)
def _(r, i): return lay((whoosh(r, .3, (110, 520 + 80 * i, 160), .65, 1.1, body=.9, air=.1), 0, 1), (zap(r, .28, hump(.28, .7), 96, (900, 3200), snaps=80), .02, .32))


@S('hit.joruun', -18, 3, **HIT)
def _(r, i): return punch(lay((thud(r, .34, 70 + 5 * i, .2, 1., 1500), 0, .85), (knock(r, 620, .18, .1), 0, .8), (crack(r, .05, 350, 3600, .035), 0, .7), (zap(r, .16, dec(.16, .14), 120, (900, 3600), snaps=160), .005, .3), (squelch(r, .08) * dec(.08, .07), .01, .12)), .5)


@S('thunderfist', -13, push=9, duck=.2)
def _(r, i): return lay((slam(r, .5, 1., 58, 'stone', 260, 1., .25), 0, 1), (knock(r, 560, .3, .2, .6), 0, .9), (lp(thunder(r, .9, .8, 1.2, 4), 2600), .05, .5), (zap(r, .5, dec(.5, .5), 96, (700, 3000), snaps=60), .03, .4))


@S('stormhurl', -16)
def _(r, i):  # rip it out of the road, wrap it, bowl it
    return lay((creak(r, .28, [(0, 30), (.28, 90)], 'rock', 110, .4, 1.4, .4), 0, .5), (grains(r, .4, [(0, 700), (.4, 30)], 'rock', 320, 1.1, 1.4), 0, .7), (thud(r, .3, 74, .2), .2, .7), (whoosh(r, .5, (120, 640, 200), .4, .9, body=1), .18, .85), (zap(r, .5, hump(.5, .4), 100, (800, 3600), snaps=70), .2, .32))


@S('stormhurl.hit', -13, push=9, duck=.15)
def _(r, i): return lay((boom(r, .95, 66, .8, 5200, .3), 0, .9), (grains(r, .8, [(0, 900), (.12, 240), (.8, 6)], 'rock', 360, 1.2, 1.4), .008, .7), (thunder(r, .7, .7, .3, 5), .012, .55), (zap(r, .45, dec(.45, .5), 120, (900, 4000), snaps=140), .03, .3))


@S('staticfield', -17)
def _(r, i): return lay((thunder(r, 1., .3, 1., 3), 0, .7), (zap(r, .85, [(0, .15), (.3, 1), (.85, .1)], [(0, 60), (.35, 120), (.85, 100)], (700, 3600), snaps=60), 0, .55), (osc(55, .95, 'saw') * ar(.95, .2, .5) * .5 + osc(110.4, .95, 'saw') * ar(.95, .25, .5) * .3, 0, .3))


@S('staticfield.loop', -28, loop=1.4, **LOOP)
def _(r, i): return lay((zap(r, 2., 1., 104, (700, 3400), .7, 26), 0, .8), (lp(osc(55, 2., 'saw') + .5 * osc(110.6, 2., 'saw'), 420), 0, .3), (N(lp(noise(r, 2., -5), 260)) * drift(r, ns(2.), 5, .2, 1), 0, .4))


@S('galeclap', -13, push=9, duck=.15)
def _(r, i):  # two palms the size of doors
    clap = N(noise(r, .16, -1.5, 240, 3600) * dec(.16, .085, .0004)); return lay((clap, 0, 1), (clap[::1] * .7, .009, .8), (sub(.6, 150, 48, .04, .4, 2.2), 0, .95), (whoosh(r, .65, (1500, 520, 90), .06, .8, 1, 2.4, 1), .012, .7), (echo(lp(clap, 1500), .11, .45, 2), .12, .22), (thunder(r, .7, .2, .8, 2), .06, .35))


@S('chargedhide', -18)
def _(r, i):
    d = .72; return lay((zap(r, d, np.linspace(.15, 1, ns(d)) ** 1.3, [(0, 34), (d, 190)], (600, 3800), snaps=[(0, 10), (d, 130)]), 0, .7), (lp(osc([(0, 48), (d, 110)], d, 'saw'), [(0, 200), (d, 1100)]) * np.linspace(.2, 1, ns(d)) ** 1.5, 0, .5), (crack(r, .06, 500, 6000, .04), d, .6), (sub(.3, 160, 62, .03, .2), d, .6), (zap(r, .25, dec(.25, .25), 150, (900, 4000), snaps=150), d, .4))


@S('stormheart', -17)
def _(r, i):  # he swallows a cloud; it goes off inside
    return lay((suck(r, .42, (240, 1700), 1.6, curve=1.8), 0, .6), (wind(r, .42, [(0, 300), (.42, 900)], 5, 3, np.linspace(.2, 1, ns(.42))), 0, .3), (sub(.18, 90, 190, .06, .14, 1.4, .02), .42, .7), (bubbles(r, .12, 50, (160, 420), 1, 10), .43, .3), (lp(thunder(r, .8, .8, 1., 6), 520), .52, .95), (zap(r, .4, dec(.4, .4), 100, (700, 2600), snaps=50), .56, .16))


@S('openskywrath', -10, push=9, duck=.6, max=1, pr=9)
def _(r, i):  # he lets go of the sky
    return lay((wind(r, 1.1, [(0, 200), (1.1, 620)], 5, 2, np.linspace(.1, 1, ns(1.1)) ** 1.5), 0, .45), (roar(r, .75, 62, .55, .4, 'oaO', .35, .35, 22), .1, .5), (chord(brass, r, 'D2 A2 C3', .85, .9, kind='tbn', n=2, art='swell'), .0, .45), (thunder(r, 1.9, 1.35, 1.2, 12), .82, 1), (thunder(r, 1.1, .8, .8, 7), 1.12, .5))


@S('openskywrath.loop', -26, loop=2.1, **{**LOOP, 'max': 1})
def _(r, i): return lay((wind(r, 2.4, 380, 4, 1.2, whistle=.4), 0, .7), (noise(r, 2.4, 0, 1800, 9000) * drift(r, ns(2.4), 3, .5, 1), 0, .09), (N(lp(noise(r, 2.4, -5), 240)) * drift(r, ns(2.4), 4, .1, 1) ** 1.5, 0, .8))


@S('openskywrath.hit', -13, 3, push=9, max=4, cd=.09, pr=7, duck=.12, jit=.06)
def _(r, i): return lay((thunder(r, .92, 1.15 + .1 * i, .9, 6 + 2 * i), 0, 1), (sub(.4, 130, 46, .04, .3, 2.2), 0, .6), (zap(r, .3, dec(.3, .3), 125, (900, 4000), snaps=130), .02, .28))


# ================================================================= TARVEK
@S('swing.tarvek', -25, 2, **SW)
def _(r, i): return lay((whoosh(r, .28, (170, 760 + 90 * i, 240), .6, body=.6), 0, 1), (chain(r, .22, 60, 1300, .3), .05, .1))


@S('hit.tarvek', -20, 3, **HIT)
def _(r, i): return punch(lay((thud(r, .26, 108 - 7 * i, .13, .6), 0, .8), (knock(r, 860, .14, .07), 0, .7), (hit(r, .3, 'iron', (520, 470, 580)[i], .5, .85), 0, .5), (hit(r, .2, 'plank', 240, .9, .6), 0, .45), (crack(r, .04, 500, 5200, .02), 0, .4)), .5)


@S('ballista', -18)
def _(r, i):  # knock it together, crank it, lock it
    return lay((build(r), 0, .9), (ratchet(r, .34, (14, 34), 820), .34, .5), (creak(r, .34, [(0, 30), (.34, 70)], 'wood', 330, .1, .8), .34, .32), (hit(r, .3, 'plank', 170, 1.1, .5), .7, .85), (pluck(r, 82, .3, .25, .4, .3, .2), .7, .35), (thud(r, .2, 96, .12), .7, .6))


@S('splinter', -18)
def _(r, i):  # small, fast, springy
    m = lay((build(r, ((0, .9), (.085, .7), (.17, .8)), 760, 300), 0, .9)); sp = osc([(0, 240), (.22, 520)], .22, 'tri') * np.abs(np.sin(TAU * 19 * tt(.22))) * dec(.22, .3)
    return lay((m, 0, 1), (grains(r, .3, [(0, 90), (.3, 40)], 'wood', 620, .7, .8), .26, .5), (sp, .3, .25), (hit(r, .35, 'iron', 900, .5, .7), .52, .45), (hit(r, .2, 'plank', 260, .8, .6), .52, .6))


@S('frostpylon', -18)
def _(r, i):  # ice climbs the frame
    d = .8; return lay((build(r, ((0, .9), (.12, .8)), 540), 0, .75), (grains(r, d, [(0, 20), (.5, 260), (d, 30)], 'ice', 1050, .8, 1.1, env=[(0, .2), (.5, 1), (d, .3)]), .1, .5), (hit(r, .9, 'glass', note('A5') / 2, 1.1, .5), .55, .4), (hit(r, .7, 'glass', note('E6') / 2, .9, .6), .6, .25), (wind(r, .9, 720, 9, 2, hump(.9, .5)), .1, .2))


@S('tarpylon', -18)
def _(r, i):  # pump, glug, spill
    return lay((build(r, ((0, .9), (.12, .8)), 430, 170), 0, .8), (creak(r, .3, [(0, 24), (.3, 44)], 'iron', 180, .2, .7), .22, .3), (bubbles(r, .6, 30, (90, 380), 1.1, 5, None, (.06, .2)), .3, .8), (squelch(r, .55, (120, 700), 9, .2) * hump(.55, .3), .34, .45), (hit(r, .35, 'iron', 200, .8, .4), .8, .4))


@S('tempestcoil', -17)
def _(r, i):  # wind the coil until it hums
    d = .75; h = fm([(0, 48), (d, 196)], 2.01, [(0, 1), (d, 3.2)], d) * np.linspace(.2, 1, ns(d)) ** 1.4
    return lay((build(r, ((0, .9), (.11, .8)), 620), 0, .75), (h, .1, .4), (ratchet(r, .5, (18, 44), 1100), .15, .22), (hit(r, .5, 'glass', 1320, .5, .6), .3, .14), (zap(r, .32, dec(.32, .34), 130, (900, 4200), snaps=130), .84, .75), (crack(r, .05, 500, 6000, .03), .84, .55), (sub(.25, 140, 62, .03, .18), .84, .5))


@S('flamebattery', -17)
def _(r, i):  # valve, hiss, whoomp
    return lay((build(r, ((0, .9), (.12, .8)), 480), 0, .75), (hit(r, .25, 'iron', 700, .4, .7), .26, .35), (noise(r, .28, 0, 1600, 8000) * ar(.28, .02, .05), .28, .07), (ignite(r, .6), .5, 1), (fire(r, .6, dec(.6, .7, .03), 1.2, .5), .54, .55))


@S('citadel', -11, push=9, duck=.55, max=1, pr=9)
def _(r, i):  # courses of stone, gears, a portcullis, a flag
    m = Mix()
    for at, g, f in ((0, .75, 60), (.34, .8, 56), (.62, .9, 52), (.85, 1., 48)): m.add(slam(r, .55, 1., f, 'rock', 480, .5, .6), at, g)
    m.add(ratchet(r, .8, (10, 26), 620), .1, .28); m.add(creak(r, .8, [(0, 16), (.8, 42)], 'wood', 190, .1, 1.2), .1, .3); m.add(chain(r, .5, [(0, 90), (.5, 160)], 900, .7), .85, .4)
    return lay((m.out(), 0, 1), (slam(r, 1.2, 1.7, 42, 'rock', 500, .8, .4), 1.32, 1), (hit(r, 1.4, 'bell', note('D3'), .5, .65), 1.32, .5), (chord(brass, r, 'D3 A3 D4 F#4', .95, .9, kind='horn', n=3), 1.32, .65), (chord(brass, r, 'D2 A2', .95, .9, kind='tbn', n=2), 1.32, .4))


# towers at work
FIRE = dict(max=4, cd=.05, pr=3, jit=.07, rv=.16)


@S('tower.ballista', -25, 2, **FIRE)
def _(r, i): return lay((pluck(r, 84 + 8 * i, .3, .16, .35, .35, .15), 0, .8), (hit(r, .2, 'plank', 230, .8, .7), 0, .7), (whoosh(r, .22, (1500, 1900, 500), .15, 1.6, 1, 2, .2), .01, .35))


@S('tower.ballista.hit', -26, 2, **FIRE)
def _(r, i): return lay((thud(r, .16, 150, .09, .7), 0, 1), (hit(r, .12, 'wood', 420, .7, .8), 0, .5), (crack(r, .03, 700, 5000, .015), 0, .4))


@S('tower.splinter', -30, 3, **{**FIRE, 'max': 3, 'cd': .08})
def _(r, i): return lay((hit(r, .1, 'iron', 1150 + 120 * i, .12, .8), 0, .5), (pluck(r, 210, .1, .06, .5, .3, .1), 0, .6), (whoosh(r, .11, (2200, 2600, 1200), .2, 2, 1, 2, .1), .004, .5))


@S('tower.splinter.hit', -31, 2, **{**FIRE, 'max': 3, 'cd': .08})
def _(r, i): return lay((hit(r, .07, 'wood', 760 + 90 * i, .5, .85), 0, .8), (thud(r, .08, 210, .05), 0, .6))


@S('tower.frost.loop', -35, loop=1.5, **{**LOOP, 'max': 3, 'pr': 1})
def _(r, i): return lay((wind(r, 2.2, 880, 14, 1, whistle=.8), 0, .45), (grains(r, 2.2, 14, 'ice', 1250, .7, 1.), 0, .5), (shimmer(r, 2.2, [440, 660], 400, 1400, 8, .5, 2) + 0, 0, .2))


@S('tower.tar.loop', -34, loop=1.5, **{**LOOP, 'max': 3, 'pr': 1})
def _(r, i): return lay((bubbles(r, 2.2, 11, (90, 330), 1., 5, None, (.07, .22)), 0, 1), (squelch(r, 2.2, (100, 420), 5, .1), 0, .18))


@S('tower.tempest', -23, 2, **FIRE)
def _(r, i): return lay((crack(r, .05, 500, 6500, .03), 0, .7), (zap(r, .34, dec(.34, .32), 140, (900, 4200), snaps=160), 0, .8), (sub(.2, 170, 70, .03, .14), 0, .5), (thunder(r, .4, .35, .4, 3), .01, .3))


@S('tower.flame', -23, 2, **FIRE)
def _(r, i): return lay((ignite(r, .42, (160, 950, 240), .2), 0, .9), (fire(r, .42, dec(.42, .45, .02), 1., .4), .02, .6))


@S('tower.burst', -23, 2, push=9, **FIRE)
def _(r, i): return lay((boom(r, .5, 82, .5, 3000, .2), 0, .9), (fire(r, .42, dec(.42, .4, .01), 1, .7), .02, .5), (grains(r, .3, [(0, 300), (.3, 8)], 'stone', 620), .01, .3))


@S('tower.citadel', -17, 2, push=9, **{**FIRE, 'max': 2, 'pr': 5})
def _(r, i): return lay((boom(r, .85, 64, .85, 5200, .3, 3.), 0, 1), (hit(r, .7, 'iron', 170, 1.2, .8), 0, .4), (crack(r, .05, 400, 6000, .03), 0, .5), (echo(lp(boom(r, .3, 80, .4, 1800, 0), 900), .16, .5, 1), .16, .2))


@S('tower.citadel.hit', -18, 2, push=9, **{**FIRE, 'max': 2, 'pr': 4})
def _(r, i): return lay((boom(r, .7, 70, .7, 4200, .3), 0, 1), (grains(r, .6, [(0, 700), (.1, 160), (.6, 6)], 'rock', 420, 1.1, 1.2), .01, .6))


S.alias('castle.shot', 'tower.ballista', 1.18, .5)
S.alias('proc.fire', 'tower.flame', .94, 1.2)
S.alias('proc.skybolt', 'openskywrath.hit', 1.08, .85)
S.alias('chargedhide.loop', 'staticfield.loop', 1.3, .5)
