"""The breath before an ultimate, and the fall. Each champion has one gesture of steel, stone, wood, wind or bone that everybody on the field learns to fear."""
from nov import *

S = Shelf('sfx_call', pr=8, rv=.2, jit=.02, max=2, cd=.4)
rise = lambda d, p=2.: np.linspace(0, 1, ns(d)) ** p


@S('call.baldric', -14, amb=('lane', .22, .2))
def _(r, i):  # shield rim struck twice, then lifted into the light
    return lay((hit(r, .7, 'plate', 294, .6, .8), 0, .9), (knock(r, 520, .16, .08), 0, .8), (hit(r, .9, 'plate', 392, .7, .9), .24, 1), (knock(r, 620, .16, .08), .24, .9), (chord(brass, r, 'D3 A3', .5, .8, kind='horn', n=2, art='swell'), .3, .7), (shimmer(r, .6, [note('D5'), note('A5')], 700, 2600, 10, .35, .3), .32, .35))


@S('call.gorvana', -13, push=6, amb=('lane', .2, .2))
def _(r, i):  # a furnace door opens and draws one long breath
    d = .72; return lay((suck(r, d, (90, 900), 1.1, curve=2.2), 0, .9), (fire(r, d, rise(d, 1.6), 1.6, .9, 1.2), 0, .8), (chain(r, .4, 90, 700, .7), .02, .35), (sub(.5, 46, 74, .4, .5), .1, .7), (ignite(r, .5, (160, 1500, 300), .2), d - .08, .8))


@S('call.thrainn', -13, amb=('lane', .25, .25))
def _(r, i):  # hammer on anvil: one, two, and the third is held
    m = Mix()
    for at, g, f in ((0, .7, 520), (.17, .8, 520), (.36, 1., 415)): m.add(lay((hit(r, 1., 'iron', f, .7, .95), 0, .9), (hit(r, .5, 'bell', f * 2.02, .25, .9), 0, .3), (knock(r, 760, .12, .05), 0, .8), (thud(r, .2, 80, .1), 0, .6), (sizzle(r, .22, dec(.22, .16), 60), .01, .25)), at, g)
    return m.out()


@S('call.joruun', -13, push=6, amb=('lane', .25, .3))
def _(r, i):  # the air fills up with it
    d = .7; return lay((thunder(r, 1.2, .35, 1., 3), 0, .7), (zap(r, d, rise(d, 1.8), 74, (700, 3600), .7, 40), 0, .8), (N(lp(noise(r, d, -5), 160)) * rise(d, 1.4), 0, .8), (hit(r, .4, 'rock', 150, .4, .8), 0, .5), (crack(r, .06, 900, 7000, .04), d - .02, .9))


@S('call.tarvek', -15, amb=('lane', .2, .2))
def _(r, i):  # wind it, wind it, let the catch go
    d = .78; return lay((ratchet(r, d * .82, (12, 44), 900), 0, .9), (creak(r, d * .8, [(0, 30), (d * .8, 90)], 'iron', 420, .1), 0, .35), (hit(r, .5, 'coin', 1250, .25, .9), d * .86, .6), (knock(r, 480, .18, .09), d * .86, .9), (thud(r, .24, 90, .13), d * .86, .7), (suck(r, d * .8, (300, 1500), 2., curve=2.), 0, .3))


@S('call.sylri', -15, amb=('lane', .22, .3))
def _(r, i):  # string drawn past the ear, the stars notice
    d = .66; m = Mix()
    for k, n in enumerate(('A5', 'D6', 'E6', 'A6')): m.add(hit(r, .7, 'glass', note(n), .3, .4), .06 + .13 * k, .5 + .1 * k)
    return lay((creak(r, d * .8, [(0, 26), (d * .8, 74)], 'wood', 520, .1), 0, .8), (whoosh(r, d, (500, 1200, 2600), .85, 2., 1.6, 1.2, .2, .4), 0, .45), (m.out(), 0, .6), (mono(harp(r, 'D5', .8, .5)), .1, .4))


@S('call.vyrel', -15, amb=('lane', .22, .3))
def _(r, i):  # every loose thing on the road starts to circle
    d = .66; return lay((wind(r, d + .2, [(0, 260), (d + .2, 900)], 6, 3, np.concatenate([rise(d, 1.5), np.linspace(1, 0, ns(d + .2) - ns(d))]), .8), 0, .9), (spin(r, d, [(0, 5), (d, 19)], (400, 2300), 1.8, .4), 0, .6), (hit(r, .6, 'sword', 1240, .4, .7), .04, .3), (cloth(r, .3, (240, 1700), .8), .3, .5), (cloth(r, .24, (300, 2000), .8), .5, .5))


@S('call.korrigan', -15, amb=('lane', .2, .2))
def _(r, i):  # two knives stropped, and ten thousand feet turn round
    d = .7; return lay((whoosh(r, .16, (2200, 4200, 3000), .5, 4, 1, 1, .1, .8, .6, 2.4), 0, .4), (hit(r, .3, 'sword', 2100, .3, .8), .03, .35), (hit(r, .3, 'sword', 2480, .3, .8), .17, .35), (scurry(r, d, [(0, 40), (d, 620)], 1150, rise(d, 1.2)), .05, 1), (rats(r, d, 10, (1500, 2700), [(0, .1), (d, 1)]), .08, .45), (knock(r, 340, .16, .08), .05, .5))


@S('call.maelis', -14, amb=('arena', .25, .4))
def _(r, i):  # a bell heard backwards, and the floor of the sound falls away
    d = .74; b = rev(hit(r, d, 'bell', note('D4'), .7, .4)); return lay((b, 0, .8), (rev(hit(r, d, 'glass', note('Ab4'), .6, .4)), 0, .5), (suck(r, d, (1800, 160), 1.6, curve=2.4), 0, .7), (sub(.7, 92, 36, .4, .6), .1, .8), (rev(grains(r, d, [(0, 220), (d, 6)], 'glass', 1700, 1., .3)), 0, .35))


@S('call.morrigan', -14, amb=('lane', .22, .25))
def _(r, i):  # old wood stands up under the road
    d = .72; return lay((creak(r, d, [(0, 9), (d, 30)], 'wood', 210, .3, 1.3), 0, 1), (creak(r, d * .7, [(0, 14), (d * .7, 46)], 'plank', 380, .3), .12, .5), (leaves(r, d, 210, rise(d, 1.1)), 0, .5), (squelch(r, .4, (160, 900), 13), .3, .4), (grains(r, d, [(0, 20), (d, 240)], 'stone', 380, .8, .5), 0, .5), (sub(.5, 58, 44, .3, .5), .05, .6))


@S('call.seraphine', -14, amb=('arena', .22, .35))
def _(r, i):  # the censer swings up, three bells answer
    m = Mix()
    for k, n in enumerate(('A4', 'D5', 'F5')): m.add(hit(r, 1.2, 'bell', note(n), .4, .75), .04 + .16 * k, .8 + .1 * k)
    return lay((m.out(), 0, .8), (chain(r, .5, [(0, 150), (.5, 40)], 1400, .3), 0, .4), (chord(pipes, r, 'D3 A3', .5, .7, art='swell'), .02, .6), (shimmer(r, .6, [note('A5'), note('D6')], 900, 3200, 10, .3, .3), .2, .3))


GEAR = dict(baldric=('plate', 300), gorvana=('iron', 420), thrainn=('plate', 260), joruun=('rock', 240), tarvek=('iron', 520), sylri=('wood', 420), vyrel=('sword', 900), korrigan=('coin', 1500), maelis=('glass', 620), morrigan=('plank', 240), seraphine=('plate', 500))


def fall(r, h):
    """knees, body, and whatever they were carrying"""
    g, f = GEAR[h]; big = {'joruun': 1.5, 'thrainn': 1.15, 'gorvana': 1.2, 'baldric': 1.1}.get(h, .85)
    return lay((cloth(r, .26, (140, 900), .4), 0, .4), (thud(r, .22, 120 / big, .1, .7), .12, .6), (thud(r, .4, 80 / big, .2, .8), .3, 1), (knock(r, 430 / big, .22, .11), .3, .7), (hit(r, .6, g, f, .5, .8), .34, .5), (hit(r, .45, g, f * 1.18, .4, .6), .52, .28), (grains(r, .4, [(0, 170), (.4, 6)], 'stone', 420, .8, .4), .31, .3))


for _h in GEAR: S(f'fall.{_h}', -15)(lambda r, i, h=_h: fall(r, h))
