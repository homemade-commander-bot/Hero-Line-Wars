"""Gestures shared by several recipes: blows, slams, roars, whispers, chords."""
from book import *
from orch import *


def rev(x): return x[::-1].copy()


def chord(fn, r, notes, d, vel=.6, **k):
    """several notes on one orchestral instrument, mono"""
    m = Mix()
    for q in notes.split() if isinstance(notes, str) else notes: m.add(mono(fn(r, q, d, vel, **k)))
    return N(m.out())


def tune(fn, r, seq, vel=.6, **k):
    """'D4@0:.3 F4@.12:.3' -> notes at seconds, mono"""
    m = Mix()
    for q in seq.split(): n, rest = q.split('@'); at, d = rest.split(':'); m.add(mono(fn(r, n, float(d), vel, **k)), float(at))
    return N(m.out())


def echo(x, dt, g=.45, n=2, dull=2600):
    m = Mix(); m.add(x)
    for i in range(1, n + 1): x = lp(x, dull); m.add(x, dt * i, g ** i)
    return m.out()


def knock(r, f=700, d=.2, t60=.1, wide=.8, drive=3.):
    """the part of a blow that small speakers can play: a dense, saturated band of mids"""
    return N(sat(N(bp(noise(r, d, -1.5), [(0, f * 1.5), (.02, f), (d, f * .6)], wide) * dec(d, t60, .0003)), drive))


def slam(r, d=1., size=1., f=52, ground='stone', deb=520, snap=.6, pebbles=.55):
    """something heavy meets the road"""
    air = N(lp(noise(r, d, -4), [(0, 3000), (.07 * size, 800), (d, 140)]) * dec(d, .5 * size))
    return punch(lay((sub(d, f * 2.7, f * .74, .042 * size, .55 * size, 2.1), 0, 1), (thud(r, .32 * size, f * 1.7, .2 * size, .8, 1300), 0, .8), (crack(r, .06, 260, 5000, .035), 0, snap), (air, 0, .6), (knock(r, 520 / size ** .5, min(d, .3), .13 * size, .7), 0, .75),
                     (grains(r, d * .92, [(0, deb), (.1 * size, deb * .4), (d * .5, deb * .05), (d * .92, 1)], ground, 430 / size, 1.1, 1.4), .014, pebbles)), .2)


def chop(r, d=.3, f=110, body=1., metal=('sword', 760, .22, .4), snap=.55, wet=.12, wood=0., crunch=.2):
    """weapon into a body: weight, bite, a little of what it hit"""
    k = lay((thud(r, d, f, .13 * body, .6), 0, .8), (knock(r, 780, .16, .085 * body), 0, .8), (crack(r, .06, 900, 7500, .034), 0, snap))
    if metal: k = lay((k, 0, 1), (hit(r, d, metal[0], metal[1], metal[2], .9, 1.), 0, metal[3] * 1.25))
    if wet: k = lay((k, 0, 1), (squelch(r, .11) * dec(.11, .1), .012, wet))
    if wood: k = lay((k, 0, 1), (hit(r, d, 'plank', f * 2.2, .7, .6), 0, wood))
    if crunch: k = lay((k, 0, 1), (grains(r, d * .7, [(0, 420), (d * .7, 10)], 'bone', 900, .8), .004, crunch))
    return punch(k, .5)


def roar(r, d, f=60, size=.55, pk=.3, v='uao', grit=.6, hiss=.35, hz=26, drive=2.4, top=2.35):
    """huge animal: two throats a tenth apart, false folds flapping, and a lot of air"""
    c = lambda k: [(0, f * k * .8), (d * pk, f * k * 1.55), (d * .7, f * k * 1.25), (d, f * k * .68)]; vv = [(0, v[0]), (d * pk * .8, v[1]), (d * .72, v[1]), (d, v[2])]; A = [(0, 0), (d * .07, .7), (d * pk, 1), (d * .68, .78), (d, 0)]
    lo = voc(r, d, c(1), vv, A, size, .78, .35, jit=.05, shim=.25, sub=.7, grl=grit, grate=hz, bw=1.3); mid = voc(r, d, c(top), vv, A, size * 1.22, .88, .3, jit=.045, shim=.22, sub=.45, grl=grit * .7, grate=hz * 1.63, bw=1.2, pres=9)
    air = voc(r, d, 100, vv, A, size * 1.1, .5, 1., 0., bw=2.2) * (1 - .6 * grit * drift(r, ns(d), hz, 0, 1)); return N(sat(N(lo + .62 * mid + hiss * air), drive))


def whisper(r, d, v, size=1., amp=None, bw=1.4):
    return voc(r, d, 120, v, amp, size, .4, 1., 0., bw=bw, pres=2)


def rats(r, d, n=6, f=(1500, 2900), env=None):
    """squeaks scattered over d seconds"""
    m = Mix(d)
    for _ in range(n):
        at = r.uniform(0, max(.01, d - .16)); L = r.uniform(.05, .13); a = r.uniform(*f); m.add(squeak(r, L, [(0, a), (L * .35, a * r.uniform(1.1, 1.45)), (L, a * r.uniform(.6, .9))], .03, 38, .15), at, r.uniform(.3, 1) * (1 if env is None else float(np.interp(at, [p[0] for p in env], [p[1] for p in env]))))
    return N(m.out())[:ns(d)]


def scurry(r, d, dens, f0=1300, env=None):
    """hundreds of little claws"""
    return N(grains(r, d, dens, 'bone', f0, .8, .5, 5, 1.8, .85, .8, env) + .5 * N(bp(noise(r, d, -1), 1900, .6)) * drift(r, ns(d), 24, .1, 1) ** 2 * (1 if env is None else ctl(env, ns(d))))


def build(r, blows=((0, 1), (.11, .8), (.23, .9)), f=560, wood=210):
    """a tower going up: hammer on iron and timber"""
    m = Mix()
    for at, g in blows: m.add(lay((hit(r, .22, 'iron', f * r.uniform(.95, 1.06), .35, .8), 0, .42), (hit(r, .22, 'plank', wood, .9, .6), 0, .7), (thud(r, .16, 105, .1), 0, .6)), at, g)
    return m.out()


def ratchet(r, d, hz=(16, 34), f=900):
    n = ns(d); p = np.cumsum(np.linspace(*hz, n)) / SR; x = np.zeros(n); on = np.flatnonzero(np.diff(np.floor(p)) > 0); x[on] = r.uniform(.7, 1, len(on)); return N(modal(np.convolve(x, [.5, 1, .5])[:n], mat(r, 'iron', f, 14, .1)) + .8 * modal(x, mat(r, 'wood', f * .4, 8, .5)))


def sizzle(r, d, env=None, hz=30):
    """acid, embers, fuse: spit above the ear's sore spot (3-6 kHz), a little body below it"""
    n = ns(d); x = (N(noise(r, d, 0, 6300, 10800)) + .55 * N(noise(r, d, -1, 700, 2400))) * drift(r, n, hz, .05, 1) ** 2; return N(x * (1 if env is None else ctl(env, n)))


def twang(r, f=108, tight=1.):
    """bowstring let go: thump of the limbs, buzz of the string"""
    return lay((pluck(r, f, .28, .13 * tight, .45, .25, .15), 0, .8), (hit(r, .15, 'wood', 210, .8, .6), 0, .6), (crack(r, .03, 900, 5000, .018), 0, .35))
