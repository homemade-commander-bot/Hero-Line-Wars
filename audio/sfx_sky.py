"""The four skies: rain, wind and a summer night as long loops far back in the mix, and thunder over the hills. Recordings (CC0, see real/CREDITS.md), only cut and filtered: weather made of numbers sounds like a radio between two stations."""
from fx import *
from real import *

S = Shelf('sfx_sky', pr=6, rv=.0, jit=.05, max=2, cd=.5)


@S('sky.rain', -31, loop=9.6, push=0, low=90)
def _(r, i):  # drops on stone and leaves; the hiss on top taken back, so blows and coins keep that band for themselves
    x = raw('sky-rain-2'); return eq(eq(lp(x, 7000)[ns(.3):ns(10.3)], 3400, -2, .7), 420, 1, .8)


@S('sky.wind', -32, loop=13., push=0, low=60)
def _(r, i):  # between the walls of a gorge: gusts, no whistle
    x = raw('sky-wind-4'); return eq(lp(x, 2600)[ns(.6):ns(14.1)], 700, -4, 1.1)


@S('sky.night', -36, loop=13., push=0, low=140)
def _(r, i):  # crickets in the heather
    x = raw('sky-crickets-2'); return lp(hp(x, 300), 6500)[ns(.3):ns(13.7)]


@S('sky.thunder', -20, var=3, push=2, low=32, amb=('lane', .1, .4))
def _(r, i):  # never near: the crack stays with Joruun
    a, b, c = [('sig-thunder', .66, 1100), ('cinematic-thunder-big', .6, 900), ('sky-thunder-1', .72, 1200)][i]; d = [4.4, 3.8, 4.6][i]; x = N(eq(eq(sat(N(rec(a, b, d, hi=c)), 2.6), 70, -5, .8), 330, 5, .7)); n = len(x); e = np.interp(np.linspace(0, n / SR, n), [0, .16, .7, n / SR], [.25, 1, .85, 0]) ** 1.4
    return lay((x * e, 0, 1), (lp(noise(r, n / SR, -6, 34, 240), 200) * np.interp(np.linspace(0, n / SR, n), [0, .3, 1.4, n / SR], [0, 1, .5, 0]) ** 1.5 * .2, 0, .8))
