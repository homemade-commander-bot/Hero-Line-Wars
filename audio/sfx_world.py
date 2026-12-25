"""The Vale itself: the War Drum, horns, gates, walls, feet, materials, item powers, and the big set pieces (Clash, Siege, Twilight)."""
from fx import *

S = Shelf('sfx_world', pr=5, rv=.25, jit=.03)
ONE = dict(max=1, cd=.5, pr=8, jit=0)


# ------------------------------------------------------------------ the heartbeat of the game
@S('drum', -11, 2, push=8, amb=('arena', .3, .5), duck=.35, **{**ONE, 'pr': 10})
def _(r, i):  # two people could not lift it. DOOM ... doom
    m = lay((mono(taiko(r, 50, 1.6, 1., t=1.3, rim=.12)), 0, 1), (mono(taiko(r, 77, 1., .8)), .006, .5), (sub(1., 128, 46, .04, .9, 2.4), 0, .7), (knock(r, 330, .3, .2), 0, .6), (crack(r, .05, 300, 3400, .03), 0, .4))
    if i == 0: return lay((m, 0, 1), (mono(taiko(r, 52, 1.2, .7)), .46, .5), (mono(taiko(r, 77, .8, .5)), .464, .25), (mono(tam(r, 1.6, .5, f=62)), .02, .14))
    return lay((m, 0, 1), (mono(taiko(r, 90, .5, .5)), .3, .2), (mono(taiko(r, 84, .5, .5)), .4, .24), (mono(taiko(r, 52, 1.2, .75)), .5, .55), (chord(brass, r, 'D2 A2', .9, .5, kind='tuba', n=2), .02, .22), (chain(r, .4, [(0, 90), (.4, 10)], 900, .7), .02, .1))


from nov import pipes as choir, ranks


@S('drum.tick', -29, max=1, cd=.2, pr=6, jit=0, rv=.3)
def _(r, i): return lay((mono(framedrum(r, 132, .3, .5)), 0, .8), (hit(r, .1, 'wood', 480, .6, .5), 0, .4))


@S('horn.ours', -19, **ONE)
def _(r, i):  # our warband leaves: proud
    return verb(tune(brass, r, 'D3@0:.16 A3@.17:.62', .85, kind='horn', n=4) * 1. + 0, 'lane', .35, .25)


@S('horn.theirs', -19, **ONE)
def _(r, i):  # theirs: something with too many teeth blows it
    return verb(lay((tune(brass, r, 'A2@0:.24 Bb2@.22:.66', .9, kind='war', n=2, growl=.35), 0, 1), (tune(brass, r, 'D2@0:.85', .8, kind='tuba', n=1), 0, .5)), 'lane', .4, .25)


@S('gate', -24, **{**ONE, 'pr': 4})
def _(r, i): return lay((creak(r, .8, [(0, 10), (.8, 30)], 'plank', 92, .25, 1.4), 0, .7), (chain(r, .7, 70, 800, .7), 0, .5), (wind(r, .9, [(0, 160), (.9, 420)], 6, 2, hump(.9, .5)), 0, .4), (thud(r, .3, 62, .2), .72, .7))


# ------------------------------------------------------------------ the keep
@S('castle.hit', -17, 3, max=3, cd=.12, pr=6)
def _(r, i): return lay((thud(r, .35, 58 + 5 * i, .22, .6, 700), 0, .9), (knock(r, 420, .24, .14), 0, .8), (grains(r, .45, [(0, 420), (.1, 160), (.45, 8)], 'rock', 380 + 50 * i, 1., 1.2), 0, .6), (hit(r, .3, 'plank', 118, 1.2, .5), 0, .35))


@S('castle.crit', -11, push=8, duck=.35, **ONE)
def _(r, i):  # the wall is opening
    return lay((slam(r, .9, 1.4, 46, 'rock', 900, .8, .6), 0, 1), (creak(r, .8, [(0, 70), (.8, 14)], 'rock', 96, .4, 1.4), .06, .5), (hit(r, 1., 'bell', note('A3'), .3, .8), .1, .4), (hit(r, .9, 'bell', note('A3'), .3, .8), .42, .34))


@S('volley', -18, **{**ONE, 'cd': .4, 'pr': 6})
def _(r, i):  # fifty strings, one word of command
    m = Mix()
    for k in range(16): m.add(lay((pluck(r, r.uniform(96, 150), .16, .09, .4, .3, .15), 0, .6), (whoosh(r, .3, (700, r.uniform(1300, 2100), 420), .3, 1.8, 1, 1.8, .2), .01, .7)), abs(r.normal(0, .05)), r.uniform(.4, 1))
    x = N(m.out()); rain = Mix()
    for k in range(14): rain.add(lay((thud(r, .1, r.uniform(130, 190), .06), 0, .8), (hit(r, .08, 'wood', r.uniform(380, 620), .6, .85), 0, .5)), .42 + r.uniform(0, .26), r.uniform(.3, 1))
    return lay((x, 0, 1), (N(rain.out()), 0, .5))


@S('castle.repair', -19, **{**ONE, 'pr': 6})
def _(r, i): return lay((build(r, ((0, .9), (.13, .8), (.26, .9)), 620, 230), 0, .8), (hit(r, .3, 'rock', 210, 1.6, .5), .42, .8), (thud(r, .25, 82, .15), .42, .7), (tune(harp, r, 'D4@.44:.7 A4@.5:.7', .7), 0, .5), (chord(choir, r, 'D4 A4', .35, .5, v='o', n=2), .42, .3))


@S('keep.up', -11, duck=.5, amb=('arena', .16, .3), **ONE)
def _(r, i):  # towers rise, the banner goes up
    return lay((slam(r, .6, 1., 58, 'rock', 460, .5, .6), 0, .7), (slam(r, .6, 1.1, 54, 'rock', 460, .5, .6), .28, .8), (slam(r, 1., 1.6, 46, 'rock', 500, .7, .5), .6, 1), (tune(brass, r, 'D4@.6:.18 F4@.8:.18 G4@1.:.2 A4@1.22:.6', .9, kind='horn', n=4), 0, .7), (chord(brass, r, 'D3 A3 D4 F#4', .6, .85, kind='tbn', n=2), 1.22, .5), (mono(taiko(r, 62, .9, .9)), 1.22, .6), (hit(r, 1., 'bell', note('D4'), .35, .7), 1.22, .3), (cloth(r, .3, (150, 1200)), 1.3, .3))


@S('tower.fall', -14, push=8, max=2, cd=.15, pr=7)
def _(r, i): return lay((crack(r, .06, 300, 4200, .05), 0, .5), (creak(r, .45, [(0, 90), (.45, 16)], 'plank', 128, .4, 1.3), 0, .6), (grains(r, .95, [(0, 200), (.35, 700), (.95, 8)], 'rock', 330, 1.2, 1.4), .06, .8), (slam(r, .7, 1.1, 54, 'plank', 400, .5, .5), .32, 1))


@S('telegraph', -24, max=2, cd=.12, pr=7, jit=0)
def _(r, i):  # the ground draws breath: get out
    d = .42; return lay((osc([(0, 92), (d, 184)], d, 'tri') * np.linspace(.3, 1, ns(d)) ** 1.4 * ar(d, .02, .05), 0, .6), (suck(r, d, (240, 1100), 1.6, curve=1.8), 0, .5), (hit(r, .1, 'wood', 420, .7, .5), 0, .7), (hit(r, .1, 'wood', 500, .7, .5), .14, .7), (hit(r, .1, 'wood', 600, .7, .5), .28, .8))


@S('telegraph.hit', -17, push=7, max=2, cd=.1, pr=6)
def _(r, i): return slam(r, .6, 1., 56, 'stone', 480, .7, .5)


# ------------------------------------------------------------------ feet and bodies
STEP = dict(max=3, cd=.07, pr=1, rv=.1, jit=.06)


@S('step.light', -35, 3, **STEP)
def _(r, i): return lay((thud(r, .07, 170, .035, .9, 1300), 0, 1), (grains(r, .07, 420, 'stone', 1150 + 90 * i, .8, .7), 0, .5), (cloth(r, .1, (400, 1700), .1), 0, .15))


@S('step.medium', -33, 3, **STEP)
def _(r, i): return lay((thud(r, .1, 122 + 6 * i, .055, .9, 1000), 0, 1), (grains(r, .1, [(0, 420), (.1, 40)], 'stone', 860, .8, .8), 0, .5), (chain(r, .09, 90, 1700, .2), .01, .12))


@S('step.heavy', -30, 3, **STEP)
def _(r, i): return lay((thud(r, .16, 78 + 4 * i, .09, .8, 800), 0, 1), (knock(r, 420, .1, .05), 0, .4), (grains(r, .13, [(0, 420), (.13, 30)], 'stone', 620, .9, 1.), 0, .5), (hit(r, .12, 'plate', 300, .08, .5), .01, .14))


MAT = dict(max=4, cd=.04, pr=2, jit=.07, rv=.12)


@S('mat.flesh', -27, 2, **MAT)
def _(r, i): return lay((thud(r, .13, 118, .07, .9, 1400), 0, 1), (squelch(r, .1, (300, 1500), 24) * dec(.1, .09), 0, .5))


@S('mat.bone', -27, 2, **MAT)
def _(r, i): return lay((hit(r, .1, 'bone', 760 + 120 * i, 1., .85), 0, 1), (grains(r, .12, [(0, 400), (.12, 20)], 'bone', 1000, .7), 0, .6))


@S('mat.armour', -26, 2, **MAT)
def _(r, i): return lay((hit(r, .2, 'plate', 420 + 60 * i, .16, .85), 0, .9), (knock(r, 1100, .08, .035), 0, .7), (chain(r, .1, 160, 1500, .2), .01, .25))


@S('mat.stone', -26, 2, **MAT)
def _(r, i): return lay((hit(r, .1, 'rock', 420 + 60 * i, .8, .85), 0, 1), (grains(r, .16, [(0, 500), (.16, 20)], 'stone', 760, .8), 0, .7))


@S('mat.wood', -26, 2, **MAT)
def _(r, i): return lay((hit(r, .16, 'plank', 230 + 40 * i, .8, .8), 0, 1), (grains(r, .12, [(0, 300), (.12, 20)], 'wood', 820, .8), 0, .5))


@S('mat.ghost', -28, 2, **MAT)
def _(r, i): return lay((whisper(r, .18, [(0, 'a'), (.18, 'u')], 1.05, dec(.18, .2, .004)), 0, .8), (hit(r, .2, 'glass', 620 + 80 * i, .25, .4), 0, .3))


@S('crit', -17, 2, max=3, cd=.06, pr=5)
def _(r, i): return lay((crack(r, .07, 600, 7000, .04), 0, .8), (knock(r, 900, .2, .1), 0, .9), (sub(.3, 180, 58, .03, .2, 2.2), 0, .8), (hit(r, .45, 'sword', 620 + 90 * i, .4, .95), 0, .4))


# ------------------------------------------------------------------ the powers of forged things
P = dict(max=2, cd=.1, pr=4)


@S('proc.chain', -20, 2, **P)
def _(r, i): return lay((crack(r, .05, 700, 7000, .03), 0, .7), (zap(r, .34, dec(.34, .34), 150 + 20 * i, (900, 3800), snaps=190), 0, .8), (sub(.16, 190, 80, .02, .1), 0, .5))


@S('proc.block', -20, **P)
def _(r, i): return lay((hit(r, .6, 'plate', 294, .5, .8), 0, .9), (hit(r, .6, 'bell', note('A4'), .15, .7), 0, .3), (knock(r, 760, .12, .06), 0, .8))


@S('proc.nova', -16, **P)
def _(r, i): return lay((hit(r, .5, 'plate', 220, .5, .7), 0, .6), (chord(choir, r, 'D4 A4 D5', .3, .8, v='a', n=2, art='stab'), 0, .6), (whoosh(r, .5, (1700, 700, 160), .06, 1.2, 1, 2, .6), 0, .7), (hit(r, .7, 'bell', note('D5'), .2, .8), 0, .35))


@S('proc.phoenix', -11, push=7, duck=.4, max=1, pr=9)
def _(r, i):  # death becomes fire
    return lay((suck(r, .3, (200, 1700), 1.3, curve=1.8), 0, .5), (boom(r, .9, 60, .9, 5200, .3), .29, .8), (fire(r, 1.1, dec(1.1, 1.1, .02), 1.5, .8), .3, .8), (roar(r, .7, 330, 1.35, .25, 'iAa', .2, .3, 30, top=1.5), .32, .3), (chord(choir, r, 'D4 F#4 A4 D5', .7, .9, v='a', n=2), .32, .55), (tune(harp, r, 'D5@.32:.7 F#5@.38:.7 A5@.44:.7 D6@.5:.8', .8), 0, .4))


@S('proc.dash', -20, **P)
def _(r, i): return lay((whoosh(r, .4, (420, 2100, 420), .25, 1.5, 1, 2, .5), 0, 1), (flap(r, .2, 150, .4), 0, .5), (mono(flute(r, 'A5', .1, .6, prev='E5')), .02, .2))


@S('proc.storm', -18, **P)
def _(r, i): return lay((whoosh(r, .42, (380, 2100, 360), .22, 1.4, 1, 2, .6), 0, .9), (zap(r, .36, dec(.36, .36), 150, (900, 3800), snaps=170), .02, .6), (sub(.2, 170, 66, .03, .14), 0, .6))


@S('proc.summon', -18, **P)
def _(r, i): return lay((whisper(r, .5, [(0, 'u'), (.25, 'a'), (.5, 'o')], .92), 0, .4), (chord(brass, r, 'D3 A3', .4, .6, kind='horn', n=2), .12, .5), (hit(r, .5, 'sword', 700, .5, .7), .14, .4), (hit(r, .3, 'plate', 330, .2, .6), .3, .5), (thud(r, .2, 90, .12), .3, .6))


@S('proc.frost', -19, **P)
def _(r, i): return lay((crack(r, .05, 800, 6500, .03), 0, .5), (grains(r, .5, [(0, 700), (.12, 200), (.5, 8)], 'ice', 960, .9, 1.2), 0, 1), (whoosh(r, .4, (1500, 800, 260), .08, 1.4, 1, 2, .4), 0, .5), (hit(r, .5, 'glass', 880, .5, .6), 0, .25))


@S('proc.quake', -15, push=7, **P)
def _(r, i): return lay((slam(r, .7, 1.2, 50, 'rock', 640, .7, .5), 0, 1), (fire(r, .7, dec(.7, .8, .04), 1.4, .5), .05, .5))


@S('proc.drain', -23, **P)
def _(r, i): return lay((rev(bubbles(r, .3, 80, (180, 900), 1.3, 7)), 0, .7), (suck(r, .28, (200, 1100), 1.6, curve=1.4), 0, .6), (sub(.2, 96, 52, .03, .15), .26, .9))


@S('proc.echo', -19, **P)
def _(r, i): a = lay((hit(r, .5, 'glass', 740, .6, .6), 0, .6), (mono(harp(r, 'F#5', .5, .7)), 0, .5)); return lay((a, 0, 1), (lp(rate(a, .75), 2600), .14, .6), (lp(rate(a, .5), 1700), .3, .4))


# ------------------------------------------------------------------ set pieces
@S('clash.call', -13, duck=.6, amb=('arena', .35, .5), **{**ONE, 'pr': 10})
def _(r, i):  # two horns, one from each keep
    return lay((mono(brass(r, 'D3', .62, .95, 'war', 3)), 0, .9), (mono(brass(r, 'A3', .85, .95, 'war', 3)), .5, 1), (mono(brass(r, 'D3', .8, .9, 'tbn', 2)), .54, .5), (mono(taiko(r, 58, 1., .95)), 0, .7), (mono(taiko(r, 58, 1., .95)), .5, .8))


@S('clash.start', -10, push=7, duck=.5, amb=('arena', .22, .4), **{**ONE, 'pr': 10})
def _(r, i):  # steel, drum, and two armies beating their shields
    return lay((mono(taiko(r, 52, 1.2, 1., rim=.2)), 0, 1), (hit(r, 1., 'sword', 460, .8, .9), 0, .45), (hit(r, 1.2, 'gong', 82, .5, .5), 0, .35), (ranks(r, 1.1, 22, hump(1.1, .3)), .04, .8), (chord(brass, r, 'D3 A3 D4', .3, .95, kind='tbn', n=3, art='stab'), 0, .6))


@S('clash.ko', -11, push=7, duck=.35, **{**ONE, 'cd': .2, 'pr': 9})
def _(r, i): return lay((slam(r, .6, 1.2, 52, 'stone', 300, .9, .3), 0, 1), (hit(r, .8, 'bell', note('A3'), .35, .8), 0, .5), (chord(choir, r, 'D3 A3 D4', .32, .95, v='o', n=3, art='stab'), .03, .7), (mono(taiko(r, 60, .8, .9)), .24, .6))


@S('clash.win', -11, duck=.7, amb=('arena', .18, .4), **{**ONE, 'pr': 10})
def _(r, i):  # the theme, standing on a table
    return lay((tune(brass, r, 'D4@0:.13 F#4@.15:.13 G4@.3:.13 C5@.45:.2 A4@.68:.7', .95, kind='tpt', n=3), 0, .7), (tune(brass, r, 'D3@0:.4 G3@.3:.35 D3@.68:.7', .9, kind='tbn', n=3), 0, .6), (chord(choir, r, 'D4 F#4 A4', .65, .9, v='a', n=3), .68, .6), (mono(taiko(r, 62, .9, .9)), 0, .6), (mono(taiko(r, 58, 1., 1.)), .68, .8), (hit(r, 1., 'bell', note('D4'), .3, .8), .68, .3))


@S('clash.lose', -13, duck=.6, amb=('arena', .22, .4), **{**ONE, 'pr': 10})
def _(r, i): return lay((tune(brass, r, 'A3@0:.24 G3@.26:.24 F3@.52:.24 D3@.8:.75', .75, kind='tbn', n=3), 0, .8), (tune(strings, r, 'D3@.0:.7 Bb2@.8:.75', .6, n=6), 0, .5), (mono(taiko(r, 56, 1., .8)), .8, .8))


@S('siege.warn', -10, duck=.65, amb=('arena', .3, .5), **{**ONE, 'pr': 10})
def _(r, i):  # the thing's own horn, and every bell in the keep
    return lay((tune(brass, r, 'D2@0:.7 Eb2@.68:.85', 1., kind='war', n=3, growl=.4), 0, 1), (tune(brass, r, 'A2@.0:.7 Bb2@.68:.85', .9, kind='tbn', n=2), 0, .5), (N(lp(noise(r, 1.6, -5), 130)) * hump(1.6, .6), 0, .6), (grains(r, 1.5, [(0, 10), (1., 140), (1.5, 20)], 'rock', 420, 1.1, 1.1), 0, .25), *((hit(r, .7, 'bell', note('A4'), .16, .8), at, .22) for at in (.12, .36, .6, .84, 1.08)))


@S('siege.slain', -11, duck=.7, amb=('arena', .16, .4), **{**ONE, 'pr': 10})
def _(r, i): return lay((tune(brass, r, 'D4@0:.2 G4@.22:.2 A4@.44:.2 D5@.68:.85', .95, kind='horn', n=4), 0, .8), (chord(brass, r, 'D3 G3 B3', .4, .8, kind='tbn', n=2), .22, .4), (chord(brass, r, 'D3 A3 D4 F#4', .8, .95, kind='tbn', n=2), .68, .6), (chord(choir, r, 'A4 D5 F#5', .8, .9, v='a', n=3), .68, .5), (mono(taiko(r, 60, 1., 1.)), .68, .9), (mono(cymbal(r, .66, .8)), .02, .3), (hit(r, 1.2, 'bell', note('D4'), .3, .8), .68, .3))


@S('siege.breach', -10, push=7, duck=.5, **{**ONE, 'pr': 10})
def _(r, i): return lay((slam(r, 1., 1.8, 42, 'rock', 900, .9, .6), 0, 1), (grains(r, 1.2, [(0, 700), (.4, 420), (1.2, 8)], 'rock', 300, 1.2, 1.6), .03, .7), (tune(brass, r, 'Ab2@.05:.4 G2@.42:.75', .95, kind='tbn', n=3), 0, .6), (hit(r, .9, 'bell', note('A3'), .25, .9), .05, .3), (hit(r, .8, 'bell', note('A3'), .25, .9), .35, .3))


@S('twilight', -12, duck=.7, amb=('arena', .4, .7), **{**ONE, 'pr': 10})
def _(r, i):  # one bell. the light changes
    return lay((hit(r, 2.6, 'bell', note('D3'), .8, .55), 0, 1), (hit(r, 2.4, 'bell', note('Ab3'), .45, .4), .02, .25), (hit(r, 2.4, 'gong', 73, .7, .3), 0, .35), (chord(choir, r, 'D3 F3 Ab3', 1.5, .6, v='u', n=3, art='swell'), .2, .3), (sub(1., 82, 36, .2, .9, 1.8, .01), 0, .5))
