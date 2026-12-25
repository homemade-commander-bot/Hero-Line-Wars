"""The sound book: recipes register here with their place in the mix, and leave finished (clean start, clean tail, limited, loudness known).

@snd(name, lv, var=1, loop=0, **mix)
  lv    loudness in the final mix, in LUFS over the loudest 100 ms (war drum -11 ... hover tick -38)
  var   number of variations; the recipe gets (r, i)
  loop  loop length in seconds (0 = one-shot); the recipe must return a little more than that
  push  dB into the limiter; above 5 the sound is compressed first (slams, explosions)
  mix   max: voices at once, cd: seconds before it may retrigger, pr: priority 0-9, duck: how far music bows (0-1), rv: reverb send, jit: random pitch +-, bus"""
import hashlib, inspect
import numpy as np
from kit import *

BOOK, ALIAS = {}, {}
DEF = dict(max=3, cd=.05, pr=3, duck=0., rv=.22, jit=.03, bus='sfx')
KEYS = tuple(DEF)


class Shelf:
    """one sprite file's worth of recipes, with shared defaults"""
    def __init__(self, file, **kw):
        self.file, self.kw = file, {**DEF, **kw}

    def __call__(self, name, lv, var=1, loop=0., push=3.5, low=30, amb=None, **mix):
        def deco(fn):
            assert name not in BOOK, name
            BOOK[name] = dict(name=name, fn=fn, lv=lv, var=var, loop=loop, push=push, low=low, amb=amb, file=self.file, mix={**self.kw, **mix}); return fn
        return deco

    def alias(self, name, of, rate=1., gain=1.):
        ALIAS[name] = (of, rate, gain)


def lay(*layers):
    """lay((signal, start, gain), ...)"""
    m = Mix()
    for s, at, g in layers: m.add(s, at, g)
    return m.out()


def key(s, i):
    src = s['name'] + inspect.getsource(s['fn']) + inspect.getsource(inspect.getmodule(s['fn'])).split('\n@')[0]
    return hashlib.sha1(f"{src}|{i}|{s['loop']}|{s['push']}|{s['low']}|{s['amb']}|{LIBKEY}".encode()).hexdigest()[:16]


LIBKEY = hashlib.sha1(b''.join(open(os.path.join(HERE, f), 'rb').read() for f in ('dsp.c', 'kit.py', 'orch.py', 'fx.py'))).hexdigest()[:10]


def finish(x, s):
    """house style for every sound: no rumble below 30 Hz, no DC, starts on time, ends in silence, peaks at -1 dB"""
    x = np.asarray(x, float); assert np.isfinite(x).all(), s['name']
    if s['loop']:
        k = min(.25, len(x) / SR - s['loop'] - .001); assert k > .02, (s['name'], len(x) / SR); x = hp(hp(x, s['low']), s['low'] * .8); x = N(loopify(x, s['loop'], k)); return limit(x * 10 ** (s['push'] / 20), .89)
    if s['amb']: x = verb(x, *s['amb'])
    x = hp(hp(np.concatenate([np.zeros(64), x]), s['low'], .6), s['low'] * .9, .6); x = N(x); on = np.flatnonzero(np.abs(x) > .004); x = x[max(0, on[0] - 40):]
    if s['push'] > 5: x = N(comp(N(x), -17, 3.2, .007, .13))   # weight: hold the body up behind the first crack
    x = limit(N(x) * 10 ** (min(s['push'], 5) / 20), .89); e = follow(x[::-1], .001, .012)[::-1]; end = np.flatnonzero(e > .0032)[-1] + ns(.004); x = x[:min(len(x), end)]
    return fade(x - np.mean(x), .0006, min(.075, len(x) / SR * .35))


def make(name, i=0):
    s = BOOK[name]; r = np.random.default_rng([int(hashlib.sha1(name.encode()).hexdigest()[:8], 16), i]); return finish(s['fn'](r, i), s)
