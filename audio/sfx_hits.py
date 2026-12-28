"""Everything that lands. A blow has three jobs, and each has its own layer in its own part of the spectrum, all of them starting on the same sample:
  the crack  (over 1.5 kHz, a few ms)      tells the ear where and when: it must be there at once
  the body   (100 Hz - 1 kHz, about 0.1 s)  tells what hit what: steel, wood, meat, stone
  the weight (45 - 75 Hz, falling)          is the part you feel; its harmonics carry it to small speakers
Saturation glues them, a transient shaper keeps the front sharp. Blows are short because they come often, and no champion ever makes the same one twice in a row.
Recordings: real/ (CC0). How loud: your own blows sit above everything except warnings and announcements."""
from fx import *
from real import *

S = Shelf('sfx_hits', pr=5, rv=.16)
HIT = dict(max=4, cd=.04, pr=6, jit=.045, rv=.14)
SW = dict(max=3, cd=.05, pr=4, jit=.06, rv=.1)
MAT = dict(max=5, cd=.03, pr=4, jit=.07, rv=.12)


def balance(x, sub_=-8., body=-3., pres=-6., air=-12.):
    """tonal balance: the share of the loudness that each band gets (dB against the whole, K-weighted): under 110 Hz, to 1.1 kHz, to 5 kHz, above"""
    n = next_fast_len(len(x) + SR // 8); X = rfft(np.concatenate([np.zeros(SR // 16), x]), n); f = np.maximum(rfftfreq(n, 1 / SR), 1); up = lambda c, w=.5: .5 - .5 * np.cos(np.pi * np.clip((np.log2(f / c) + w) / (2 * w), 0, 1))
    a, b, c = up(110), up(1100), up(5000); y = 0
    for m, want in zip((1 - a, a * (1 - b), a * b * (1 - c), a * b * c), (sub_, body, pres, air)): z = irfft(X * m, n)[SR // 16:SR // 16 + len(x)]; y = y + z * 10 ** (np.clip(want - loud(z), -60, 40) / 20)
    return N(y)


HEAVY, MIDDLE, LIGHT = (-6.5, -3.4, -5.8, -10.8), (-8., -3.2, -5.4, -10.), (-11., -3.7, -4.3, -8.4)


def blow(r, i, edge, body, stuff=(), f=56., tone=MIDDLE, sn=.6, mid=700, d=.3, t60=.2, kn=.5, eg=.65, bg=.95):
    """crack + body + weight. edge = what cuts, body = what thumps, stuff = [(signal, start, gain)], f = the lowest note, tone = how the bands share the loudness"""
    j = r.uniform(.96, 1.04); top = sat(lay((snap(f'gunshot-{1 + i % 4}', 1.15 * j, .045, .024, 1700), 0, sn), (edge, 0, eg)), 1.5)
    mids = sat(lay((eq(eq(N(body), 330, -4, 1.1), 135, 2, 1.2), 0, bg), (knock(r, mid * j, .13, .062, .9), 0, kn)), 1.7); low = sub(d, f * 3.4 * j, f * j, .02, t60, 1.9)
    return sat(punch(balance(lay((hp(top, 700), 0, 1), (hp(mids, 92), 0, 1), (hp(low, 34), 0, .7), *stuff), *tone), .5), 1.25)


# ================================================================= auto attacks: the air, then the blow
@S('swing.baldric', -23, 3, **SW)
def _(r, i): return lay((swish('whoosh-medium-hard', .17, (.95, 1.05, .88)[i], .34, 180), 0, 1), (rec('drawKnife2', 1.2 + .1 * i, .16, None, 2200) * hump(.16, .5), .07, .2))


@S('hit.baldric', -15.5, 5, **HIT)
def _(r, i):  # sword: slice, plate, thump
    return blow(r, i, lay((rec('knifeSlice2', 1.05, .1, .08, 1500), 0, .8), (take('impactPlate_light', i, 1., .18, .13, 1000), 0, .8)), take('impactPunch_heavy', i, 1.12, .2, .16),
                [(hit(r, .3, 'sword', (700, 820, 640, 760, 680)[i], .28, .5), 0, .14)], 58, MIDDLE)


@S('swing.gorvana', -22, 3, **SW)
def _(r, i): return lay((swish('whoosh-medium-hard', .19, (.74, .82, .68)[i], .4, 110), 0, 1), (fire(r, .32, hump(.32, .58), 1, .5), .02, .16))


@S('hit.gorvana', -14.5, 5, **HIT)
def _(r, i):  # axe: chop, meat, embers
    return blow(r, i, lay((rec('chop', .84, .13, .1, 600), 0, .9), (take('impactMetal_heavy', i, .9, .15, .1, 1300), 0, .7)), lay((take('impactPunch_heavy', i, .9, .24, .19), 0, 1), (take('impactSoft_heavy', i, 1.05, .2, .16), 0, .5)),
                [(rec(f'squish-{(1, 3, 4, 5, 3)[i]}', .8, .13, .11, 300, 3000), .006, .2), (fire(r, .24, dec(.24, .2, .004), 1, 1.), .004, .2)], 50, HEAVY, .6, 600, .34, .24)


@S('swing.thrainn', -22, 3, **SW)
def _(r, i): return lay((swish('whoosh-slow-hard', .23, (1.1, 1.22, 1.)[i], .46, 80), 0, 1), (whoosh(r, .4, (80, 330, 110), .575, 1., body=1., air=.05), 0, .5))


@S('hit.thrainn', -13.5, 5, **HIT)
def _(r, i):  # hammer: anvil, rock, and the ground under it
    return blow(r, i, lay((take('impactPlate_heavy', i, .86, .22, .17, 900), 0, .9), (take('impactMining', i, 1., .12, .09, 900), 0, .6)), lay((take('impactPunch_heavy', i, .8, .28, .22), 0, 1), (rec(f'ground_slam-{1 + i}', .95, .2, .15, 90, 1800), 0, .55)),
                [(hit(r, .4, 'anvil', (690, 760, 620, 720, 655)[i], .24, .8), 0, .16), (grains(r, .22, [(0, 380), (.22, 10)], 'stone', 520), .005, .18)], 45, HEAVY, .6, 520, .42, .3)


@S('swing.joruun', -22, 3, **SW)
def _(r, i): return lay((swish('whoosh-medium-hard', .19, (.62, .7, .57)[i], .42, 80), 0, 1), (zap(r, .28, hump(.28, .7), 96, (900, 3200), snaps=80), .02, .26))


@S('hit.joruun', -13.5, 5, **HIT)
def _(r, i):  # a fist like a door, and the sparks off it
    return blow(r, i, lay((rec('slap-1', .8, .1, .07, 900), 0, .8), (zap(r, .13, dec(.13, .11), 120, (1500, 5200), snaps=190), 0, .55)), lay((take('impactPunch_heavy', i, .76, .28, .22), 0, 1), (rec('impact-heavy-hard', .9, .18, .14), 0, .7)),
                [(rec('cinematic-thunder-big', 1.3 + .08 * i, .26, .2, 160, 2600), 0, .3)], 46, HEAVY, .7, 560, .4, .28)


@S('swing.tarvek', -24, 3, **SW)
def _(r, i): return lay((swish('whoosh-medium-hard', .16, (.9, 1., .84)[i], .34, 140), 0, 1), (chain(r, .22, 60, 1300, .3), .05, .1))


@S('hit.tarvek', -15.5, 5, **HIT)
def _(r, i):  # spanner: clank and crate
    return blow(r, i, lay((rec('metalLatch', .9 + .05 * i, .1, .07, 900), 0, .7), (take('impactMetal_medium', i, .95, .18, .13, 700), 0, .9)), lay((take('impactPlank_medium', i, 1., .2, .15), 0, .8), (take('impactPunch_medium', i, 1., .18, .14), 0, .8)),
                [(hit(r, .2, 'iron', (520, 470, 580, 500, 550)[i], .3, .85), 0, .14)], 60, MIDDLE, .5, 800)


@S('swing.sylri', -21, 4, **SW)
def _(r, i):  # string, then arrow
    return lay((lay((twang(r, 104 + 8 * i), 0, 1), (snap('whip-1', 1.2 + .1 * i, .05, .03, 1500), 0, .5), (sub(.12, 210, 90, .02, .08), 0, .5)), 0, 1), (swish('whoosh-fast-hard', .05, 1.5 + .08 * i, .2, 700), .004, .6))


@S('hit.sylri', -16.5, 5, **HIT)
def _(r, i):  # arrowhead: a tick, a thunk, a glint
    return blow(r, i, lay((snap(f'twig_snap-{1 + i % 2}', .9 + .05 * i, .05, .035, 1200), 0, .9), (take('impactGlass_light', i, 1.1, .16, .12, 1200), 0, .35)), lay((take('impactWood_light', i, .85, .13, .1), 0, .8), (take('impactPunch_medium', i, 1.25, .13, .1), 0, .8)),
                [], 72, LIGHT, .6, 900, .2, .12)


@S('swing.vyrel', -23, 4, **{**SW, 'cd': .035})
def _(r, i): return lay((swish('whoosh-fast-hard', .09, 1.3 + .07 * i, .22, 500), 0, 1), (rec('knifeSlice', 1.5 + .1 * i, .12, None, 3000) * hump(.12, .6), .02, .22))


@S('hit.vyrel', -16.5, 5, **{**HIT, 'cd': .035})
def _(r, i):  # two blades, a blink apart
    one = lambda k: lay((rec('knifeSlice2', 1.4 * k, .07, .05, 1800), 0, 1), (snap('whip-1', 1.3 * k, .04, .025, 2200), 0, .6))
    return blow(r, i, lay((one(1), 0, 1), (one(1.14), .03, .75)), take('impactPunch_medium', i, 1.35, .13, .1), [(hit(r, .16, 'sword', 1080 + 90 * i, .1, .95), 0, .1)], 76, LIGHT, .5, 1100, .2, .11)


@S('swing.korrigan', -24, 4, **{**SW, 'cd': .035})
def _(r, i): return lay((swish('whoosh-fast-hard', .07, 1.6 + .08 * i, .18, 700), 0, 1), (swish('whoosh-fast-hard', .05, 1.9, .14, 900), .035, .6))


@S('hit.korrigan', -16.5, 5, **{**HIT, 'cd': .035})
def _(r, i):  # knives: in and out
    return blow(r, i, lay((rec('knifeSlice2', 1.6 + .05 * i, .06, .045, 1800), 0, 1), (rec(f'squish-{(1, 3, 4, 5, 1)[i]}', 1.2, .12, .1, 900, 7000), .004, .5)), take('impactPunch_medium', i, 1.5, .12, .09), [], 80, LIGHT, .5, 1200, .18, .1)


@S('swing.maelis', -21, 4, **SW)
def _(r, i):  # space tears, a bead leaves
    return lay((fm([(0, 720 + 50 * i), (.05, 330), (.26, 150)], 1.414, [(0, 4), (.26, .4)], .26) * dec(.26, .24, .002), 0, .5), (swish('whoosh-fast-hard', .03, .8, .24, 250), 0, .8), (sub(.2, 210, 62, .03, .14), 0, .8), (snap(f'gunshot-{1 + i}', .8, .04, .02, 1800), 0, .25))


@S('hit.maelis', -15.5, 5, **HIT)
def _(r, i):  # glass and nothing
    return blow(r, i, take('impactGlass_medium', i, .82, .22, .16, 900), lay((take('impactBell_heavy', i, .5, .22, .17, None, 900), 0, .6), (rec('impact-deep-hard', 1.15, .22, .17), 0, .9)),
                [(fm([(0, 980 + 90 * i), (.2, 520)], 2.76, [(0, 2.5), (.2, .2)], .22) * dec(.22, .16), 0, .16), (rev(rec('ice-4', 1., .12, None, 1500)), .03, .12)], 48, MIDDLE, .5, 620, .32, .22)


@S('swing.morrigan', -23, 3, **SW)
def _(r, i): return lay((creak(r, .14, [(0, 40), (.14, 110)], 'wood', 480, .1, .7), 0, .3), (swish('organic-swish-1', .1, .9 + .08 * i, .26, 200), 0, 1), (rec(f'leaves-{(1, 3, 1)[i]}', 1.1, .2, .2, 2500), .02, .16))


@S('hit.morrigan', -15.5, 5, **HIT)
def _(r, i):  # a branch with a will
    return blow(r, i, lay((rec(f'wood_chop-{(2, 4)[i % 2]}', .95 + .04 * i, .1, .07, 900), 0, .9), (snap(f'twig_snap-{1 + i % 2}', .8, .05, .035, 1500), .002, .6)), lay((take('impactWood_heavy', i, 1.05, .2, .15), 0, .9), (take('impactPlank_medium', i, 1.1, .18, .13), 0, .7)),
                [(rec(f'leaves-{(1, 3)[i % 2]}', 1.2, .2, .16, 2000), .004, .16), (rec(f'squish-{(4, 5)[i % 2]}', .9, .12, .1, 400, 3000), .008, .16)], 60, MIDDLE, .45, 760)


@S('swing.seraphine', -22, 4, **SW)
def _(r, i): return lay((chain(r, .16, 130, 1500, .2), 0, .22), (swish('whoosh-fast-hard', .05, .95 + .06 * i, .28, 400), 0, .8), (take('impactBell_heavy', i, 2., .3, .24, 700), .004, .4), (sub(.14, 190, 85, .02, .1), 0, .5))


@S('hit.seraphine', -16, 5, **HIT)
def _(r, i):  # light with a rim of bronze
    return blow(r, i, lay((take('impactGlass_light', i, .9, .18, .14, 1500), 0, .6), (take('impactPlate_light', i, 1.4, .1, .06, 2500), 0, .5)), take('impactPunch_medium', i, 1.2, .15, .12),
                [(take('impactBell_heavy', i, 1.55, .36, .26, 420), 0, .42), (N(noise(r, .2, 0, 3000, 9000) * dec(.2, .14)), 0, .08)], 68, (-10., -3.3, -4.8, -9.4), .45, 1000, .3, .15)


# ================================================================= what was hit
@S('mat.flesh', -23, 5, **MAT)
def _(r, i): return sat(lay((take('impactPunch_medium', i, 1.18, .12, .09, 110), 0, 1), (rec(f'squish-{(1, 3, 4, 5, 3)[i]}', 1. + .04 * i, .13, .1, 500), 0, .5), (rec('slap-1', 1.1, .05, .035, 1500), 0, .25)), 1.6)


@S('mat.bone', -23, 5, **MAT)
def _(r, i): return sat(lay((snap(f'twig_snap-{1 + i % 2}', .7 + .05 * i, .07, .05, 500), 0, .8), (take('impactWood_light', i, 1.45, .12, .08, 300), 0, 1), (grains(r, .14, [(0, 420), (.14, 20)], 'bone', 1000, .7), 0, .4)), 1.6)


@S('mat.armour', -22, 5, **MAT)
def _(r, i): return sat(lay((take('impactPlate_medium', i, 1.2, .2, .13, 300), 0, 1), (take('impactMetal_light', i, .9, .2, .14, 1500, 9000), 0, .3), (chain(r, .1, 160, 1500, .2), .01, .14)), 1.5)


@S('mat.stone', -22, 5, **MAT)
def _(r, i): return sat(lay((take('impactMining', i, 1.15, .16, .11, 160), 0, 1), (take('impactGeneric_light', i, 1., .1, .07), 0, .7), (grains(r, .18, [(0, 500), (.18, 20)], 'stone', 760, .8), 0, .4)), 1.6)


@S('mat.wood', -22, 5, **MAT)
def _(r, i): return sat(lay((take('impactPlank_medium', i, 1.25, .16, .11, 110), 0, 1), (rec('wood_chop-4', 1. + .05 * i, .1, .07, 700), 0, .5), (grains(r, .12, [(0, 300), (.12, 20)], 'wood', 820, .8), 0, .3)), 1.6)


@S('mat.ghost', -25, 4, **MAT)
def _(r, i): return lay((whisper(r, .18, [(0, 'a'), (.18, 'u')], 1.05, dec(.18, .2, .003)), 0, .8), (take('impactGlass_medium', i, .7, .2, .16, 300), 0, .4), (take('impactPunch_medium', i, 1.1, .1, .07, 120), 0, .5))


# ================================================================= what came of it: critical, killed, and how big it was
@S('crit', -12.5, 4, push=6, max=3, cd=.06, pr=7, jit=.04, rv=.2, duck=.18)
def _(r, i):
    return sat(punch(balance(lay((snap(f'gunshot-{1 + i}', .9, .09, .05, 900), 0, .9), (take('impactMetal_heavy', i, .72, .24, .16, 500), 0, .8), (rec('impact-deep-hard', 1., .3, .24), 0, .8), (rec('cinematic-slam-big', 1.2, .36, .28, 60, 5000), 0, .5), (sub(.36, 170, 47, .03, .26, 2.2), 0, 1),
                         (hit(r, .4, 'sword', 620 + 60 * i, .26, .95), 0, .14)), *(-6.5, -3.1, -5.5, -9.8)), .5), 2.)


@S('kill.s', -18, 5, max=4, cd=.045, pr=6, jit=.02, rv=.16)
def _(r, i):  # a pop with something in it
    return sat(punch(balance(lay((snap(f'twig_snap-{1 + i % 2}', 1. + .05 * i, .06, .04, 1500), 0, .6), (take('impactPunch_medium', i, 1.3, .13, .1, 110), 0, .9), (rec(f'squish-{(3, 4, 5, 1, 3)[i]}', 1.3, .16, .13, 700), .004, .45), (sub(.16, 240, 78, .022, .1, 1.8), 0, .7)), *(-10., -3.2, -4.7, -9.2)), .5), 1.7)


@S('kill.m', -14, 4, push=5, max=3, cd=.06, pr=7, jit=.03, rv=.2, duck=.08)
def _(r, i):  # it breaks, and then it falls
    return sat(punch(balance(lay((snap(f'gunshot-{1 + i}', 1., .06, .035, 1200), 0, .6), (rec(f'explosionCrunch_00{i}', 1.25, .2, .15, 200, 7000), 0, .5), (take('impactPunch_heavy', i, .9, .28, .22), 0, 1), (rec(f'ground_slam-{1 + i}', 1., .26, .2, 90, 4000), .002, .5), (sub(.3, 180, 52, .026, .22, 2.), 0, .95)), *(-6.5, -3.1, -5.9, -11.)), .45), 1.9)


@S('kill.l', -11, 3, push=7, max=2, cd=.1, pr=8, jit=.02, rv=.3, duck=.35)
def _(r, i):
    return sat(punch(balance(lay((snap(f'gunshot-{1 + i}', .8, .12, .07, 700), 0, .7), (rec(f'explosionCrunch_00{i}', .95, .5, .38, 120, 7000), 0, .6), (rec('cinematic-drum-big', 1., .9, .7), 0, .9), (take('impactPlate_heavy', i, .6, .4, .3, 300), 0, .4), (sub(.7, 150, 40, .04, .55, 2.1), 0, 1)), *(-6.5, -3.1, -5.9, -11.)), .4), 1.9)


# ================================================================= abilities that connect: one voice for each champion's power
BLOW = dict(max=3, cd=.07, pr=7, jit=.03, rv=.22, duck=.12)


def big(r, i, crunch, body, stuff=(), f=48., d=.5, tone=(-6., -3.1, -6.1, -11.), sn=.7, t60=.36, cr=.55):
    """an ability's blow: the same three jobs, longer, with something breaking in it"""
    j = r.uniform(.97, 1.03); top = sat(lay((snap(f'gunshot-{1 + i % 4}', .95 * j, .07, .04, 1300), 0, sn), (crunch, 0, cr)), 1.6); mids = sat(lay((eq(N(body), 320, -4, 1.), 0, 1), (knock(r, 560 * j, .2, .11, .9), 0, .5)), 1.8)
    return sat(punch(balance(lay((hp(top, 500), 0, 1), (hp(mids, 88), 0, 1), (hp(sub(d, f * 3.6 * j, f * j, .028, t60, 2.), 33), 0, .8), *stuff), *tone), .45), 1.3)


@S('blow.baldric', -13, 3, push=6, **BLOW)
def _(r, i): return big(r, i, lay((take('impactPlate_heavy', i, .9, .35, .26, 700), 0, 1), (rec('knifeSlice2', .8, .12, .1, 1500), 0, .5)), take('impactPunch_heavy', i, .92, .34, .27), [(take('impactBell_heavy', i, 1., .6, .5, 300), .004, .2)], 50)


@S('blow.gorvana', -12.5, 3, push=6, **BLOW)
def _(r, i): return big(r, i, lay((rec(f'explosionCrunch_00{i}', 1.1, .3, .22, 500), 0, .8), (rec('chop', .7, .16, .12, 600), 0, .7)), lay((take('impactPunch_heavy', i, .8, .36, .3), 0, 1), (rec('firework-1', 1., .3, .24, 80, 2500), 0, .5)), [(fire(r, .55, dec(.55, .45, .006), 1.2, .9), .006, .3)], 45, .6)


@S('blow.thrainn', -12, 3, push=6, **BLOW)
def _(r, i): return big(r, i, lay((take('impactMining', i, .8, .3, .22, 500), 0, .9), (take('impactPlate_heavy', i, .7, .35, .26, 700), 0, .6)), lay((rec(f'ground_slam-{(1, 2, 5)[i]}', .8, .4, .32, 80, 3000), 0, .8), (take('impactPunch_heavy', i, .72, .36, .3), 0, 1)),
                               [(grains(r, .5, [(0, 520), (.5, 12)], 'stone', 460), .01, .3)], 41, .62)


@S('blow.joruun', -12, 3, push=6, **BLOW)
def _(r, i): return big(r, i, lay((zap(r, .3, dec(.3, .26), 110, (1200, 5200), snaps=170), 0, .7), (snap(f'gunshot-{1 + i}', .7, .1, .07, 800), 0, .6)), lay((take('impactPunch_heavy', i, .74, .36, .3), 0, 1), (rec('cinematic-thunder-big', 1.05 + .08 * i, .5, .42, 90, 3000), 0, .8)), [], 42, .62)


@S('blow.tarvek', -13.5, 3, push=6, **BLOW)
def _(r, i): return big(r, i, lay((take('impactMetal_heavy', i, .8, .3, .2, 600), 0, .9), (rec('wood_chop-2', .8, .14, .1, 800), 0, .5)), lay((take('impactPlank_medium', i, .85, .3, .24), 0, .7), (take('impactPunch_heavy', i, 1., .3, .24), 0, .9)), [(rec('metalLatch', .8, .12, .1, 700), .02, .25)], 52, .46)


@S('blow.sylri', -14, 3, push=5, **BLOW)
def _(r, i): return big(r, i, lay((take('impactGlass_medium', i, 1.1, .4, .3, 900), 0, .9), (snap(f'twig_snap-{1 + i % 2}', .8, .06, .04, 1500), 0, .5)), take('impactPunch_medium', i, 1., .26, .2), [(take('impactBell_heavy', i, 2.2, .4, .3, 900), .004, .16)], 60, .4, (-8., -3.2, -5., -9.6), .7, .26)


@S('blow.vyrel', -13.5, 3, push=5, **BLOW)
def _(r, i): return big(r, i, lay((rec('knifeSlice2', 1.1, .14, .11, 1500), 0, .9), (snap('whip-1', .9 + .08 * i, .14, .09, 900), 0, .8)), lay((take('impactPunch_medium', i, 1.05, .24, .19), 0, 1), (swish('whoosh-medium-hard', .012, .9, .4, 150, 4000), 0, .5)), [], 58, .4, (-8., -3.2, -5., -9.6), .6, .26)


@S('blow.korrigan', -14, 3, push=5, **BLOW)
def _(r, i): return big(r, i, lay((rec(f'squish-{(3, 4, 5)[i]}', .85, .26, .22, 500), 0, .9), (rec('knifeSlice2', 1.3, .08, .06, 1800), 0, .7)), take('impactPunch_medium', i, 1.05, .26, .2), [(rec(f'squish-{(1, 3, 4)[i]}', .6, .3, .26, 200, 2500), .02, .3)], 60, .4, (-8., -3.2, -5., -9.6), .55, .26)


@S('blow.maelis', -12.5, 3, push=6, **BLOW)
def _(r, i): return big(r, i, lay((take('impactGlass_heavy', i, .8, .4, .3, 700), 0, .7), (take('impactGlass_medium', i, .6, .45, .36, 600), 0, .7)), lay((rec('impact-deep-hard', .9, .4, .34), 0, 1), (take('impactBell_heavy', i, .42, .4, .34, None, 800), 0, .5)), [(fm([(0, 620), (.5, 120)], 1.414, [(0, 3), (.5, .2)], .5) * dec(.5, .4), 0, .2)], 40, .62)


@S('blow.morrigan', -13.5, 3, push=6, **BLOW)
def _(r, i): return big(r, i, lay((rec(f'wood_chop-{(2, 4, 2)[i]}', .75, .2, .15, 600), 0, .9), (snap(f'twig_snap-{1 + i % 2}', .6, .1, .07, 900), .003, .7)), lay((take('impactWood_heavy', i, .85, .3, .24), 0, .9), (take('impactPunch_heavy', i, 1., .3, .24), 0, .7)), [(rec(f'leaves-{(1, 3, 1)[i]}', .9, .4, .32, 1500), .01, .22)], 52, .46)


@S('blow.seraphine', -13.5, 3, push=5, **BLOW)
def _(r, i): return big(r, i, lay((take('impactGlass_medium', i, 1.3, .3, .22, 1500), 0, .6), (take('impactPlate_medium', i, 1.2, .2, .14, 1200), 0, .5)), lay((take('impactPunch_medium', i, .95, .28, .22), 0, 1), (rec('cinematic-drum-big', 1.4, .4, .32), 0, .6)), [(take('impactBell_heavy', i, 1.1, .8, .7, 260), 0, .45)], 54, .46, (-7.5, -3.1, -5.4, -10.4))


@S('boom', -9.5, 3, push=7, max=2, cd=.12, pr=9, jit=.02, rv=.3, duck=.4)
def _(r, i):  # an ultimate lands, or a whole horde is struck at once
    return sat(punch(balance(lay((snap(f'gunshot-{1 + i}', .75, .16, .1, 600), 0, .7), (rec(f'explosionCrunch_00{i}', .85, .6, .46, 120, 6500), 0, .5), (rec('cinematic-slam-big', (1., .92, 1.08)[i], 1.1, .9), 0, 1), (rec('lowFrequency_explosion_001', 1., .7, .55, None, 900), 0, .5), (sub(.9, 160, 38, .045, .7, 2.1), 0, .9)), *(-6., -3.1, -6., -11.2)), .4), 1.8)


# ================================================================= letting go: the moment an ability leaves the hand, whatever it is. Air and a push, no crack: the crack belongs to what it hits
@S('let', -21, 4, max=3, cd=.08, pr=6, jit=.03, rv=.2)
def _(r, i): return sat(punch(lay((swish('whoosh-medium-hard', .02, (1.05, .95, 1.15, 1.)[i], .3, 160), 0, .8), (take('impactSoft_heavy', i, .85, .22, .18, None, 1800), 0, .7), (sub(.24, 190, 58, .035, .18, 1.6), 0, .8)), .35), 1.4)


@S('let.go', -12.5, 3, push=5, max=2, cd=.2, pr=8, jit=.02, rv=.34, duck=.3)
def _(r, i): return sat(punch(balance(lay((swish('whoosh-slow-hard', .03, (.8, .74, .86)[i], .7, 90), 0, .9), (rec('cinematic-drum-big', .9 + .06 * i, 1., .8), 0, 1), (rec('impact-deep-hard', .8, .5, .42), 0, .7), (snap(f'gunshot-{1 + i}', .7, .1, .06, 900), 0, .35), (sub(.8, 170, 42, .05, .6, 2.), 0, .9)), *(-6., -3.1, -6.2, -10.8)), .4), 1.6)
