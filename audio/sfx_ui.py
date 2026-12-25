"""Buttons made of oak, horn and iron; money that sounds like money; and the theme (D F G C A) whenever something matters."""
from fx import *

S = Shelf('sfx_ui', pr=6, rv=.06, jit=0, bus='ui')
ONE = dict(max=1, cd=.12)


def coin(r, f=2050, d=.3, t=1.): return lay((hit(r, d, 'coin', f, .9 * t, .9), 0, .8), (hit(r, d, 'coin', f * 3.1, .45 * t, .95), 0, .22), (knock(r, 1200, .05, .02), 0, .3))


@S('ui.hover', -38, 2, max=2, cd=.03, jit=.03)
def _(r, i): return lay((hit(r, .05, 'wood', 700 + 60 * i, .4, .4), 0, 1), (knock(r, 900, .04, .02), 0, .3))


@S('ui.click', -29, 2, max=2, cd=.03, jit=.03)
def _(r, i): return lay((hit(r, .09, 'wood', 420 + 30 * i, .7, .65), 0, 1), (thud(r, .08, 180, .04), 0, .6), (hit(r, .08, 'iron', 1300, .1, .7), .004, .2))


@S('ui.tab', -31, **ONE)
def _(r, i): return lay((cloth(r, .12, (500, 2300), .3), 0, .7), (hit(r, .07, 'wood', 560, .5, .5), .04, .7))


@S('ui.open', -27, **ONE)
def _(r, i): return lay((creak(r, .16, [(0, 40), (.16, 85)], 'wood', 360, .1, .6), 0, .4), (cloth(r, .22, (300, 1900), .25, .4), .02, .8), (thud(r, .12, 122, .07), .13, .8), (hit(r, .1, 'iron', 820, .15, .6), .13, .3))


@S('ui.close', -29, **ONE)
def _(r, i): return lay((cloth(r, .16, (260, 1300), .2, .3), 0, .7), (thud(r, .14, 104, .08), .08, .9), (hit(r, .1, 'wood', 300, .8, .5), .08, .6))


@S('ui.deny', -24, max=1, cd=.18)
def _(r, i): return lay((hit(r, .14, 'plank', 150, .8, .35), 0, 1), (hit(r, .16, 'plank', 126, .8, .35), .1, 1), (chord(brass, r, 'D2 Eb2', .1, .5, kind='tuba', n=1), 0, .4))


@S('ui.buy', -22, max=2, cd=.05, jit=.02)
def _(r, i): return lay((coin(r, 2050), 0, .7), (coin(r, 2400), .05, .6), (hit(r, .2, 'wood', 260, 1., .5), .09, .8), (thud(r, .14, 120, .08), .09, .8), (cloth(r, .1, (300, 1400), .1), .07, .3))


@S('ui.sell', -23, **ONE)
def _(r, i): return lay((grains(r, .34, [(0, 60), (.34, 26)], 'coin', 2100, .3, .8, 5), 0, .9), (cloth(r, .14, (300, 1500), .2), 0, .5), (thud(r, .12, 140, .07), .22, .6))


@S('ui.send', -25, 2, max=2, cd=.05, jit=.03)
def _(r, i): return lay((hit(r, .14, 'plank', 210 + 16 * i, .9, .6), 0, .9), (thud(r, .14, 96, .09), 0, .8), (coin(r, 2200, .16, .5), .03, .35), (cloth(r, .16, (180, 1100), .4), .02, .4))


@S('ui.council', -20, **ONE)
def _(r, i): return lay((cloth(r, .14, (400, 1900), .3), 0, .5), (hit(r, .34, 'plate', 330, .3, .8), .1, .6), (thud(r, .2, 98, .12), .1, .9), (tune(brass, r, 'D3@.12:.12 A3@.24:.26', .7, kind='horn', n=2), 0, .5))


@S('ui.forge', -15, duck=.25, **ONE)
def _(r, i):  # three blows, a quench, three notes
    m = Mix()
    for at, g in ((0, .7), (.15, .75), (.3, 1.)): m.add(lay((hit(r, .5, 'anvil', 760, .35, .85), 0, .8), (knock(r, 1000, .1, .05), 0, .7), (thud(r, .16, 110, .09), 0, .6)), at, g)
    return lay((m.out(), 0, .9), (sizzle(r, .5, dec(.5, .7, .02), 20), .4, .3), (tune(harp, r, 'D5@.42:.7 F5@.5:.7 G5@.58:.9', .85), 0, .7), (tune(bells, r, 'D5@.42:.8 F5@.5:.8 G5@.58:.9', .7), 0, .35), (chord(strings, r, 'D4 A4', .4, .5, n=4), .42, .25))


@S('ui.masterwork', -10, duck=.85, amb=('hall', .22, .6), **{**ONE, 'pr': 10})
def _(r, i):  # hush. three blows, each heavier. then the whole theme, and it ends in the major
    m = Mix()
    for at, f, g in ((0, 620, .55), (.3, 620, .7), (.6, 480, 1.)): m.add(lay((hit(r, .9, 'anvil', f, .6, .85), 0, .8), (knock(r, 760, .16, .08), 0, .8), (thud(r, .3, 74, .18), 0, .8)), at, g)
    m.add(mono(taiko(r, 54, 1.2, 1.)), .6, .8); at0 = .62; seq = 'D4@0:.24 F4@.25:.12 G4@.375:.24 C5@.625:.34 A4@1.:1.15'
    up = lambda s, o: ' '.join(f"{q.split('@')[0][:-1]}{int(q.split('@')[0][-1]) + o}@{q.split('@')[1]}" for q in s.split())
    return lay((suck(r, .3, (200, 1700), 1.3), .32, .15), (m.out(), 0, .8), (tune(brass, r, seq, .95, kind='horn', n=5), at0, .85), (tune(bells, r, up(seq, 1), .8), at0, .4), (tune(harp, r, up(seq, 1), .8), at0, .35), (chord(strings, r, 'D3 A3 F4', .95, .6, n=5, art='swell'), at0, .4),
               (chord(choir, r, 'D3 A3 D4 F#4 A4', 1.1, .95, v=[(0, 'o'), (.35, 'a')], n=3), at0 + 1., .75), (chord(brass, r, 'D2 A2 D3 F#3', 1.1, .85, kind='tbn', n=2), at0 + 1., .5), (mono(taiko(r, 50, 1.3, 1.)), at0 + 1., .8), (mono(cymbal(r, .9, .8)), at0 + .1, .3), (shimmer(r, 1.3, [note(n) for n in ('D6', 'F#6', 'A5')], 1100, 3600, 26, .1, .7), at0 + 1., .28), (hit(r, 1.4, 'bell', note('D4'), .5, .8), at0 + 1., .35))


@S('ui.skill', -20, max=2, cd=.08)
def _(r, i): return lay((hit(r, .12, 'rock', 330, 1., .6), 0, .6), (tune(harp, r, 'A4@.02:.4 D5@.08:.5', .85), 0, .8), (tune(bells, r, 'A5@.02:.4 D6@.08:.5', .5), 0, .25), (whoosh(r, .25, (420, 1500, 700), .5, 1.6), 0, .25))


@S('ui.level', -14, duck=.3, **{**ONE, 'pr': 8})
def _(r, i):  # the first half of the theme, and the answer is you
    return lay((tune(brass, r, 'D4@0:.1 F4@.11:.1 G4@.22:.12 A4@.35:.55', .85, kind='horn', n=3), 0, .7), (tune(harp, r, 'D5@0:.5 F5@.11:.5 G5@.22:.5 A5@.35:.8 D6@.4:.8', .85), 0, .6), (chord(choir, r, 'D4 A4', .5, .7, v='a', n=3), .35, .5), (mono(taiko(r, 74, .6, .8)), .35, .7), (hit(r, .9, 'bell', note('D5'), .25, .8), .35, .3), (whoosh(r, .5, (260, 1300, 2300), .7, 1.2), 0, .3))


@S('ui.gold', -31, 3, max=3, cd=.04, jit=.05, pr=2)
def _(r, i): return coin(r, (2050, 2250, 1900)[i], .16, .6)


@S('ui.income', -20, max=1, cd=.5, pr=6)
def _(r, i):  # payday
    return lay((grains(r, .75, [(0, 40), (.15, 190), (.75, 10)], 'coin', 2050, .35, .9, 6), 0, .9), (tune(harp, r, 'D4@0:.7 A4@.06:.7 D5@.12:.7 F5@.18:.8', .75), 0, .55), (thud(r, .2, 104, .1), .0, .5))


@S('ui.ready', -14, duck=.4, amb=('hall', .2, .3), **ONE)
def _(r, i): return lay((tune(brass, r, 'D3@0:.2 A3@.22:.7', .9, kind='horn', n=4), 0, .8), (mono(taiko(r, 56, 1., .95)), .22, .9), (hit(r, .8, 'sword', 520, .6, .85), .22, .35), (chord(strings, r, 'D3 A3 D4', .6, .7, n=5), .22, .35))


# ------------------------------------------------------------------ relics, recall, heart
@S('relic.spawn', -24, bus='sfx', **ONE)
def _(r, i): return lay((shimmer(r, .7, [note(n) for n in ('A5', 'D6', 'G5')], 900, 2900, 12, .1, .4), 0, .8), (hit(r, .7, 'bell', note('A4'), .25, .5), .05, .4))


@S('relic.bounty', -17, **ONE)
def _(r, i): return lay((grains(r, .6, [(0, 240), (.6, 10)], 'coin', 2100, .35, .9, 6), 0, .9), (tune(harp, r, 'D5@0:.5 F#5@.06:.5 A5@.12:.6', .8), 0, .5), (hit(r, .6, 'bell', note('D5'), .25, .8), .12, .35))


@S('relic.haste', -17, **ONE)
def _(r, i): return lay((whoosh(r, .5, (320, 1500, 2300), .5, 1.6, edge=.2), 0, .8), (tune(flute, r, 'A4@0:.08 D5@.08:.08 E5@.16:.08 A5@.24:.36', .7), 0, .6), (shimmer(r, .6, [note('A5'), note('E6')], 1100, 3000, 8, .1), .05, .2))


@S('relic.power', -16, **ONE)
def _(r, i): return lay((chord(brass, r, 'D2 A2 D3', .55, .95, kind='tbn', n=2), .04, .8), (roar(r, .6, 70, .65, .3, 'uaO', .5, .3, 26), 0, .5), (mono(taiko(r, 62, .8, .95)), .04, .9))


@S('recall.start', -22, bus='sfx', **ONE)
def _(r, i):  # 1.2 s of the keep pulling you home
    d = 1.18; u = np.linspace(.1, 1, ns(d)); return lay((chord(choir, r, 'D4 A4', d - .1, .6, v='u', n=2, art='swell')[:ns(d)], 0, .6), (N(osc([(0, 147), (d, 294)], d, 'tri') * u), 0, .3), (wind(r, d, [(0, 300), (d, 1050)], 7, 2.5, u), 0, .4), (shimmer(r, d, [note('D5'), note('A5')], 900, 2600, 12, .3, .6) * u, 0, .3))


@S('recall.done', -17, bus='sfx', **ONE)
def _(r, i): return lay((sub(.3, 200, 62, .04, .22), 0, .8), (whoosh(r, .5, (1900, 800, 180), .06, 1.2, 1, 2, .5), 0, .7), (hit(r, .8, 'bell', note('D4'), .4, .6), .01, .5), (chord(choir, r, 'D4 A4', .3, .7, v='a', n=2, art='stab'), 0, .4))


@S('recall.cancel', -25, bus='sfx', **ONE)
def _(r, i): return lay((whoosh(r, .3, (900, 420, 140), .08, 1.3, 1, 2, .6), 0, .8), (hit(r, .3, 'glass', 494, .4, .5), 0, .3), (hit(r, .3, 'glass', 466, .4, .5), .07, .3))


@S('heart', -21, loop=.94, max=1, pr=8)
def _(r, i):  # lub-dub
    m = Mix(1.2)
    for at in (.02, .96): m.add(lay((sub(.24, 92, 48, .03, .17, 2.6, .004), 0, 1), (sub(.22, 80, 44, .03, .14, 2.6, .004), .19, .75), (knock(r, 330, .12, .07), 0, .75), (knock(r, 300, .12, .06), .19, .55)), at)
    return m.out()[:ns(1.19)]


# ------------------------------------------------------------------ the crowd in your head
@S('multi.1', -16, duck=.15, **{**ONE, 'pr': 7})
def _(r, i): return lay((mono(taiko(r, 70, .7, .9)), 0, .9), (tune(brass, r, 'D4@0:.09 F4@.1:.4', .9, kind='horn', n=3), 0, .8), (hit(r, .5, 'sword', 700, .4, .85), 0, .25))


@S('multi.2', -14, duck=.25, **{**ONE, 'pr': 8})
def _(r, i): return lay((mono(taiko(r, 66, .8, 1.)), 0, .9), (mono(taiko(r, 66, .8, 1.)), .2, .9), (tune(brass, r, 'D4@0:.09 F4@.1:.09 G4@.2:.5', .95, kind='horn', n=4), 0, .8), (tune(brass, r, 'D3@0:.18 G3@.2:.5', .9, kind='tbn', n=2), 0, .5), (chord(choir, r, 'G3 D4', .3, .9, v='o', n=2, art='stab'), .2, .4))


@S('multi.3', -12, duck=.4, amb=('hall', .16, .3), **{**ONE, 'pr': 9})
def _(r, i): return lay((lay(*((mono(taiko(r, 60, .9, 1.)), at, .9) for at in (0, .2, .3, .52))), 0, .8), (tune(brass, r, 'D4@0:.09 F4@.1:.09 G4@.2:.09 C5@.3:.2 A4@.52:.7', 1., kind='tpt', n=3), 0, .7), (tune(brass, r, 'D3@0:.18 G3@.2:.3 D3@.52:.7', .95, kind='tbn', n=3), 0, .6), (chord(choir, r, 'D3 A3 D4 A4', .65, 1., v='a', n=3), .52, .7), (hit(r, .9, 'bell', note('D4'), .3, .85), .52, .3))


@S('underdog', -17, duck=.25, **ONE)
def _(r, i): return lay((tune(brass, r, 'A3@0:.2 C4@.22:.2 D4@.44:.6', .75, kind='horn', n=3), 0, .8), (chord(strings, r, 'D3 A3', .8, .6, n=5, art='swell'), .1, .4), (mono(taiko(r, 66, .8, .8)), .44, .7))


@S('respawn', -16, duck=.2, bus='sfx', **ONE)
def _(r, i): return lay((rev(shimmer(r, .4, [note('D5'), note('A5')], 900, 2600, 12, .05, .3)), 0, .4), (whoosh(r, .5, (180, 900, 1700), .75, 1.2, 1.5, 1.2, .7), 0, .6), (chord(choir, r, 'D4 F#4 A4', .5, .8, v='a', n=3), .38, .6), (mono(taiko(r, 70, .7, .8)), .38, .8), (hit(r, .8, 'bell', note('D5'), .25, .8), .38, .3))


@S('herodeath', -13, duck=.6, amb=('hall', .25, .4), **{**ONE, 'pr': 9})
def _(r, i):  # the drum misses a beat
    return lay((sub(.7, 120, 38, .08, .6, 2.2), 0, .9), (tune(brass, r, 'A3@0:.24 F3@.26:.24 D3@.54:.7', .7, kind='tbn', n=3), 0, .7), (hit(r, 1.2, 'bell', note('D3'), .4, .5), .54, .4), (chord(choir, r, 'D3 F3 A3', .7, .6, v='o', n=2), .54, .4), (rev(mono(tam(r, .6, .6))), 0, .2))


@S('mastery', -12, duck=.5, amb=('hall', .18, .4), **{**ONE, 'pr': 9})
def _(r, i): return lay((tune(bells, r, 'D5@0:.8 F5@.12:.8 G5@.24:.8 C6@.36:.8 A5@.52:1.1', .85), 0, .6), (tune(harp, r, 'D4@0:.8 F4@.12:.8 G4@.24:.8 C5@.36:.8 A4@.52:1.1', .85), 0, .5), (chord(choir, r, 'D4 F#4 A4', .7, .8, v='a', n=3), .52, .55), (hit(r, .9, 'anvil', 480, .5, .8), .52, .35), (mono(taiko(r, 60, .9, .9)), .52, .7))
