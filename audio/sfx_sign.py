"""The signatures. When a champion begins an ultimate, everybody on the field hears who it is: one instrument, one short figure for each of the eleven, never used for anything else.
They are played, not computed: brass, organ, harp, zither, anvil, gong, drums and bells from the Versilian libraries, a steam whistle, thunder and a roar from OpenGameArt (all CC0, see real/CREDITS.md).
The first note falls at once, because the spell follows half a second later. All of them in or around D, like the music."""
from fx import *
from real import *

S = Shelf('sfx_sign', pr=9, rv=.12, jit=0., max=2, cd=.4, duck=.6)
F0 = {'horn-d3': 147.4, 'horn-a3': 219.5, 'horn-c4': 260.4, 'bone-d3': 146.9, 'trumpet-d5': 589.8, 'trumpet-as4': 467., 'buzz-f2': 87.8, 'chime-d5': 588.1, 'didg': 68.3, 'gong': 141., 'roll': 146.4, 'timp-d3': 143.3, 'timp': 90.7, 'harp-a2': 109.9, 'harp-d4': 291., 'harp-f4': 348.9, 'harp-a4': 438.1, 'harp-g5': 780.9, 'harp-d6': 1166.2, 'harp-f6': 1386.2,
      'glass-1': 635.4, 'glass-2': 736.3, 'glass-3': 1182.6, 'log-hi': 155.8, 'log-lo': 108.2, 'organ-ds2': 77.6, 'organ-a2': 109.7, 'organ-ds3': 155.3, 'organ-fs3': 186.6, 'organ-a3': 220., 'organ-ds4': 312.1, 'pedal-ds2': 77., 'steam-1': 650.9, 'steam-2': 738.7}
rise = lambda d, p=2.: np.linspace(0, 1, ns(d)) ** p


def pl(name, want, d, t60=None, **k):
    """a recorded note, tuned"""
    return rec('sig-' + name, note(want) / F0[name], d, t60, **k)


def held(x, hold, out, into=.004):
    """a held note that is let go: full for `hold` seconds, gone after `out` more"""
    n = len(x); e = np.ones(n); a, b = ns(hold), ns(out); e[a:] = np.interp(np.arange(max(0, n - a)), [0, b], [1, 0]) ** 1.6; i = ns(into); e[:i] *= np.linspace(0, 1, i); return x * e


@S('call.baldric', -11.5, amb=('arena', .2, .35))
def _(r, i):  # a horn over the walls at first light: D, A, and the high D that stays
    return lay((pl('chime-d5', 'D5', 1.7), 0, .34), (rec('impactPlate_heavy_000', .72, .5, .3), 0, .5), (held(pl('horn-d3', 'D3', .3), .17, .1), 0, 1), (held(pl('horn-a3', 'A3', .3), .17, .1), .2, 1), (held(pl('horn-c4', 'D4', 1.5), .75, .7), .4, 1.05), (held(pl('bone-d3', 'D3', 1.5), .7, .7), .4, .6), (held(pl('horn-a3', 'A3', 1.5), .7, .7), .4, .5),
               (held(pl('trumpet-as4', 'A4', 1.4), .7, .6, .16), .42, .3), (held(pl('trumpet-d5', 'D5', 1.4), .7, .6, .2), .42, .26), (pl('timp-d3', 'D3', 1.2, .9), .4, .7), (pl('timp', 'D2', 1.4, 1.), .4, .7))


@S('call.gorvana', -11., push=6, low=42, amb=('lane', .16, .25))
def _(r, i):  # one beat of the wings, then the dragon
    d = 1.75; e = np.interp(np.linspace(0, d, ns(d)), [0, .06, .55, 1.1, d], [0, 1, .92, .6, 0]); roar = lay((rec('sig-roar-3', .78, d, at=.7), 0, 1), (rec('sig-roar-1', .7, d, at=.3), .02, .9), (rec('sig-roar-2', 1.08, d, at=1.05), .03, .7))
    x = N(roar)[:ns(d)]; x = np.pad(x, (0, ns(d) - len(x))) * e; x = eq(eq(eq(hp(x, 62), 95, -5, .8), 420, 5, .8), 1700, 5, .9); x = sat(N(x), 2.4)
    return lay((rec('sig-wing-2', .62, .5, at=.08), 0, 1.5), (rec('sig-wing-2', .5, .5, at=.08), .15, 1.), (x, .16, 1.1), (rec('sig-didg-bark', .56, .8), .16, .8), (held(pl('buzz-f2', 'D2', 1.4, at=.2), .6, .7, .05), .18, .5), (sub(.7, 62, 40, .3, .5), .16, .4), (fire(r, 1.2, np.interp(np.linspace(0, 1.2, ns(1.2)), [0, .3, 1.2], [0, 1, 0]), 1.4, .9, 1.1), .2, .35))


@S('call.thrainn', -11.5, amb=('arena', .2, .35))
def _(r, i):  # hammer on anvil, twice short and once for good, and the mountain answers
    return lay((rec('sig-anvil-1', 1., .5, .4), 0, 1.7), (knock(r, 640, .14, .07), 0, .7), (rec('sig-anvil-2', 1.03, .5, .4), .17, 1.8), (knock(r, 660, .14, .07), .17, .7), (rec('sig-anvil-3', .56, 1.7), .4, 1.7), (rec('sig-anvil-1', .75, 1.4), .4, 1.), (rec('ground_slam-1', .8, .6, .4), .4, .5), (held(pl('gong', 'D3', 2.), .9, 1.1), .4, .7), (pl('timp', 'D2', 1.3, 1.), .4, .7), (knock(r, 420, .2, .1), .4, .4))


@S('call.joruun', -11., push=6, low=40, amb=('lane', .18, .3))
def _(r, i):  # a roll on the great drum, and the sky splits
    d = .56; roll = rec('sig-roll', .84, d) * np.linspace(.35, 1, ns(d)) ** 1.2; th = eq(eq(rec('sig-thunder', 1.05, 1.9, at=.18), 90, -5, .8), 1500, 5, .8)
    return lay((roll, 0, 1.2), (hp(rec('sig-roll', 1.5, d), 200) * rise(d, 1.6), 0, .7), (rec('cinematic-thunder-big', 1.12, 1.9, lo=70), d - .03, .8), (th, d - .02, .9), (crack(r, .16, 1200, 9000, .09), d, 1.1), (snap('gunshot-2', .8, .16, .1, 700), d, .9), (snap('gunshot-4', 1.2, .12, .07, 1500), d + .06, .6), (zap(r, .7, np.linspace(1, 0, ns(.7)) ** 2, 74, (1400, 6000), .8, 60), d, .4), (pl('timp-d3', 'D3', 1.2, .9), d, .7), (pl('timp', 'D2', 1.5, 1.1), d, .6))


@S('call.tarvek', -12., amb=('lane', .2, .3))
def _(r, i):  # the catch runs out, and the works whistle: short, long
    d = .3; toot = lambda n, t: lay((held(pl('steam-1', 'E5', n + .3, at=.05), n, t), 0, 1), (held(pl('steam-2', 'G5', n + .3, at=.05), n, t), 0, .8), (held(pl('steam-1', 'B4', n + .3, at=.05), n, t), 0, .5))
    return lay((rec('sig-ratchet', 1.1, d), 0, 1.6), (rec('metalLatch', .9, .2), .02, .8), (rec('metalLatch', .9, .2), .27, .9), (toot(.12, .07), .3, 1), (toot(.62, .45), .54, 1.), (rec('sig-anvil-2', 1.5, .4, .2), .54, .3), (thud(r, .3, 84, .15), .54, .5))


@S('call.sylri', -12., amb=('arena', .24, .45))
def _(r, i):  # a string is drawn; three high notes of a harp, and starlight on the last
    return lay((creak(r, .44, [(0, 26), (.44, 80)], 'wood', 520, .1), 0, .42), (pl('harp-g5', 'A5', 1.3), 0, .9), (pl('harp-g5', 'F5', 1.3), .16, .85), (pl('harp-d6', 'D6', 1.9), .33, 1.1), (pl('harp-d4', 'D4', 1.9), .33, .55), (pl('harp-a4', 'A4', 1.9), .345, .5), (pl('harp-f4', 'F4', 1.9), .36, .45), (held(pl('glass-3', 'D6', 1.6), .8, .7, .2), .35, .16), (held(pl('glass-1', 'D5', 1.6), .8, .7, .25), .35, .12), (rec('organic-swish-02', 1.3, .4, lo=900) if os.path.exists(os.path.join(DIR, 'organic-swish-02.mp3')) else whoosh(r, .3, (900, 3200, 5200), .4, 3, 1, 1, .1, .3), .3, .2))


@S('call.vyrel', -12., amb=('lane', .2, .35))
def _(r, i):  # one hand down and up over all the strings of a zither, and the wind takes it along
    dn = rec('sig-zither-down', 2.2, 1.3); up = rec('sig-zither-up', 1.75, 1.7, at=.42)
    return lay((dn, 0, .95), (up, .3, 1.15), (rec('sig-swell', 1.6, 1., .6, at=1.4), .52, .2), (hp(wind(r, 1.2, [(0, 420), (.55, 1300), (1.2, 480)], 5, 3, np.interp(np.linspace(0, 1.2, ns(1.2)), [0, .5, 1.2], [.1, 1, 0]), .8), 260), .05, .28), (hit(r, .7, 'sword', 1175, .4, .7), .54, .3))


@S('call.korrigan', -12., amb=('lane', .2, .28))
def _(r, i):  # teeth rattling in the dark, a string of sour steel, and ten thousand feet
    d = 1.1; f = rec('sig-flexa', .52, 1.3); g = rec('sig-flexa', .49, 1.3)
    return lay((rec('sig-rattle-1', .78, 1.1), 0, 1), (rec('sig-rattle-2', 1.08, .8), .2, .7), (f, .05, 1.2), (g, .09, 1.), (held(pl('buzz-f2', 'D1', 1.1, at=.2), .5, .5, .05), .04, .55), (held(pl('buzz-f2', 'Ab1', 1., at=.2), .45, .5, .05), .22, .4), (scurry(r, d, [(0, 60), (d, 620)], 1150, np.interp(np.linspace(0, d, ns(d)), [0, .5, d], [.3, 1, 0])), .1, .6), (thud(r, .3, 74, .16), 0, .5))


@S('call.maelis', -11.5, amb=('arena', .26, .55))
def _(r, i):  # a gong heard backwards; then the great bell, and the floor falls away
    d = .6; b = rev(rec('sig-gong', .86, d + .25))[-ns(d):]; g = lay(*[(held(pl(n, w, 1.7), 1., .6, .3), 0, k) for n, w, k in (('glass-1', 'D5', 1), ('glass-2', 'F5', .8), ('glass-2', 'Ab5', .7), ('glass-3', 'D6', .5))])
    return lay((b, 0, 1), (N(g), .06, .3), (rev(rec('sig-swell', 1.4, d, at=1.4)), 0, .25), (pl('chime-d5', 'D4', 2.), d, 1), (pl('chime-d5', 'Ab4', 1.8), d, .4), (sub(1.1, 88, 30, .5, .9), d - .02, .9), (rec('cinematic-drum-big', .7, 1.2, .8), d, .5))


@S('call.morrigan', -11.5, amb=('lane', .2, .3))
def _(r, i):  # hollow logs, low, high, low; something old breathes in the wood
    dg = held(pl('didg', 'D2', 1.6), .9, .6, .04)
    return lay((rec('sig-log-lo', .82, .7), 0, 1), (rec('sig-log-hi', .92, .6), .15, .8), (rec('sig-log-lo', .72, .9), .3, 1.1), (rec('sig-log-hi', .78, .8), .3, .5), (rec('sig-guiro', .62, 1.1), .04, .5), (dg, .3, .8), (rec('sig-didg-down', 1.06, 1.2), .3, .4), (creak(r, .9, [(0, 9), (.9, 26)], 'wood', 190, .3, 1.3), .06, .45), (rec('sig-hiss', .62, 1.), .42, .16), (sub(.7, 62, 40, .3, .5), .3, .5))


@S('call.seraphine', -11.5, amb=('arena', .28, .6))
def _(r, i):  # the great organ says amen
    pipe = lambda L, hold, out: lay(*[(held(pl(n, w, hold + out, at=.045), hold, out, .012), 0, g) for n, w, g in L])
    a = pipe([('organ-a2', 'G2', .8), ('organ-ds3', 'D3', .7), ('organ-fs3', 'G3', .8), ('organ-a3', 'B3', .8), ('organ-ds4', 'D4', .8)], .29, .07); b = pipe([('pedal-ds2', 'D2', 1.), ('organ-ds2', 'D2', .5), ('organ-a2', 'A2', .7), ('organ-ds3', 'D3', .8), ('organ-fs3', 'F#3', .9), ('organ-a3', 'A3', .9), ('organ-ds4', 'D4', .9)], .95, .5)
    return lay((N(a), 0, .85), (N(b), .33, 1), (pl('chime-d5', 'D5', 1.9), .33, .34), (pl('chime-d5', 'A5', 1.6), .45, .16))
