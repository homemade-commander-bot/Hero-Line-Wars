"""Synthesis toolkit for Hero Line Wars. Everything you hear in the game is built from these functions.

Conventions: signals are float64 numpy arrays at SR; generators return peak ~1, so a layer's `g` in a Mix is its peak level.
A control value may be a number, a list of (seconds, value) points, or an array. Frequencies interpolate in the log domain.
`r` is always a seeded numpy Generator, so renders are repeatable."""
import ctypes, functools, hashlib, os, subprocess
import numpy as np
from scipy import signal
from scipy.fft import irfft, next_fast_len, rfft, rfftfreq
from scipy.ndimage import minimum_filter1d, uniform_filter1d

SR = 44100
TAU = 2 * np.pi
HERE = os.path.dirname(os.path.abspath(__file__))
WORK = os.environ.get('HLW_AUDIO_WORK', '/tmp/hlw_audio')
os.makedirs(WORK, exist_ok=True)


def _load():
    src = open(os.path.join(HERE, 'dsp.c'), 'rb').read()
    so = os.path.join(WORK, f'dsp-{hashlib.sha1(src).hexdigest()[:10]}.so')
    if not os.path.exists(so):
        subprocess.check_call(['cc', '-O3', '-march=native', '-ffast-math', '-shared', '-fPIC', '-o', so + '.tmp', os.path.join(HERE, 'dsp.c'), '-lm'])
        os.replace(so + '.tmp', so)
    lib = ctypes.CDLL(so)
    lib.dsp_init()
    return lib


_L = _load()
_D = ctypes.c_double


def _p(a):
    return a.ctypes.data_as(ctypes.POINTER(ctypes.c_double)) if a is not None else None


def _f(a):
    return np.ascontiguousarray(a, dtype=np.float64)


# ------------------------------------------------------------------ time, curves, envelopes
def ns(d):
    return max(1, int(round(d * SR)))


def tt(d):
    return np.arange(ns(d)) / SR


def ctl(v, n, log=False):
    """number | [(sec, val), ...] | array  ->  array of n samples"""
    if np.isscalar(v):
        return np.full(n, float(v))
    if isinstance(v, (list, tuple)):
        t = np.arange(n) / SR
        x = [p[0] for p in v]
        y = np.array([p[1] for p in v], float)
        return np.exp(np.interp(t, x, np.log(np.maximum(y, 1e-9)))) if log else np.interp(t, x, y)
    v = np.asarray(v, float)
    return v[:n] if len(v) >= n else np.concatenate([v, np.full(n - len(v), v[-1] if len(v) else 0)])


def fq(v, n):
    return ctl(v, n, log=True)


def smooth(x, ms):
    return uniform_filter1d(uniform_filter1d(x, max(1, ns(ms / 1000)), mode='nearest'), max(1, ns(ms / 1000)), mode='nearest')


def dec(d, t60, a=.0006):
    """struck envelope: quick sine attack, exponential decay reaching -60 dB at t60"""
    e = np.exp(-6.9078 * tt(d) / t60)
    k = min(ns(a), len(e))
    e[:k] *= np.sin(np.linspace(0, np.pi / 2, k)) ** 2
    return e


def ar(d, a, rel, p=1.6):
    """swell in over a, hold, release over rel"""
    t = tt(d)
    return np.clip(t / max(a, 1e-4), 0, 1) ** p * np.clip((d - t) / max(rel, 1e-4), 0, 1) ** p


def hump(d, pk=.5, up=2.2, dn=1.7):
    """asymmetric bell peaking at fraction pk"""
    t = np.linspace(0, 1, ns(d))
    return np.where(t < pk, (t / pk) ** up, ((1 - t) / (1 - pk)) ** dn)


def drift(r, n, hz, lo=0., hi=1.):
    """slow random curve between lo and hi"""
    k = max(4, int(n / SR * hz) + 4)
    x = np.interp(np.linspace(0, k - 1.001, n), np.arange(k), r.random(k))
    return lo + (hi - lo) * smooth(x, 300 / max(hz, 1))


def N(x, pk=1.):
    m = np.max(np.abs(x)) if len(x) else 0
    return x * (pk / m) if m > 1e-12 else x


def fade(x, a=0., b=.01):
    x = x.copy()
    if a > 0:
        k = min(ns(a), len(x)); x[:k] *= np.sin(np.linspace(0, np.pi / 2, k)) ** 2
    if b > 0:
        k = min(ns(b), len(x)); x[len(x) - k:] *= np.cos(np.linspace(0, np.pi / 2, k)) ** 2
    return x


class Mix:
    """Layers on a timeline; grows as needed."""
    def __init__(self, d=0.):
        self.x = np.zeros(ns(d) if d else 0)

    def add(self, x, at=0., g=1.):
        i = max(0, ns(at) if at > 0 else 0)
        if i + len(x) > len(self.x):
            self.x = np.concatenate([self.x, np.zeros(i + len(x) - len(self.x))])
        self.x[i:i + len(x)] += x * g
        return self

    def out(self):
        return self.x


# ------------------------------------------------------------------ noise
def noise(r, d, slope=0., lo=None, hi=None):
    """noise of any colour (slope in dB/octave: 0 white, -3 pink, -6 brown) and optional steep band limits; unit rms"""
    n = ns(d)
    m = next_fast_len(n + 1024)
    X = rfft(r.standard_normal(m))
    f = rfftfreq(m, 1 / SR); f[0] = f[1]
    H = (f / 1000) ** (slope / 6.0206)
    if lo: H = H / np.sqrt(1 + (lo / f) ** 8)
    if hi: H = H / np.sqrt(1 + (f / hi) ** 8)
    H[0] = 0
    x = irfft(X * H, m)[:n]
    return x / (np.sqrt(np.mean(x * x)) + 1e-12)


# ------------------------------------------------------------------ filters
def svf(x, f, q=.707, mode='lp'):
    n = len(x); x = _f(x); fc = _f(fq(f, n)); qq = _f(ctl(q, n)); o = [np.zeros(n) for _ in range(3)]
    _L.svf(_p(x), _p(fc), _p(qq), n, _D(SR), *[_p(a) for a in o])
    return o[('lp', 'bp', 'hp').index(mode)]


def lp(x, f, q=.707): return svf(x, f, q, 'lp')
def hp(x, f, q=.707): return svf(x, f, q, 'hp')
def bp(x, f, q=1.): return svf(x, f, q, 'bp')


def eq(x, f, db, q=1., kind='peak'):
    A = 10 ** (db / 40); w = TAU * f / SR; c, s = np.cos(w), np.sin(w); al = s / (2 * q)
    if kind == 'peak':
        b = [1 + al * A, -2 * c, 1 - al * A]; a = [1 + al / A, -2 * c, 1 - al / A]
    else:
        k = 1 if kind == 'lo' else -1; S = 2 * np.sqrt(A) * al
        b = [A * ((A + 1) - k * (A - 1) * c + S), k * 2 * A * ((A - 1) - k * (A + 1) * c), A * ((A + 1) - k * (A - 1) * c - S)]
        a = [(A + 1) + k * (A - 1) * c + S, -k * 2 * ((A - 1) + k * (A + 1) * c), (A + 1) + k * (A - 1) * c - S]
    return signal.lfilter(np.array(b) / a[0], np.array(a) / a[0], x, axis=-1)


def moddelay(x, d_samples, m=None):
    m = m or len(x); d = _f(ctl(d_samples, m)); o = np.zeros(m); x = _f(x)
    _L.moddelay(_p(x), len(x), _p(d), m, _p(o))
    return o


def rate(x, k):
    """play x at speed k (scalar or curve): pitch and time together"""
    if np.isscalar(k):
        return np.interp(np.arange(0, len(x) - 1, k), np.arange(len(x)), x)
    pos = np.cumsum(k); pos = pos[pos < len(x) - 1]
    return np.interp(pos, np.arange(len(x)), x)


def sat(x, k=2., asym=0.):
    """tube-ish saturation, 2x oversampled"""
    y = signal.resample_poly(x, 2, 1); y = np.tanh(k * y + asym) - np.tanh(asym)
    return signal.resample_poly(y, 1, 2)[:len(x)] / np.tanh(k)


# ------------------------------------------------------------------ dynamics
def follow(x, a, rel):
    o = np.zeros(len(x)); x = _f(x); _L.follow(_p(x), len(x), _D(a), _D(rel), _D(SR), _p(o)); return o


def punch(x, atk=.6, sus=0.):
    """transient shaper: atk > 0 sharpens onsets, sus > 0 lifts the ring between them"""
    x = N(x); fast, slow, tail = follow(x, .0008, .03), follow(x, .02, .06), follow(x, .0008, .3)
    g = np.clip(np.log((fast + 1e-4) / (slow + 1e-4)), 0, 2) * atk + np.clip(np.log((tail + 1e-4) / (fast + 1e-4)), 0, 2) * sus
    return x * np.exp(smooth(g, .6))


def comp(x, thr=-18., ratio=3., a=.004, rel=.09, make=None):
    e = 20 * np.log10(follow(x, a, rel) + 1e-6); g = -np.maximum(0, e - thr) * (1 - 1 / ratio)
    return x * 10 ** ((g + (make if make is not None else 0)) / 20)


def limit(x, ceil=.89, ms=2.5):
    """look-ahead peak limiter; x is (n,) or (2, n)"""
    pk = np.abs(x) if x.ndim == 1 else np.max(np.abs(x), axis=0)
    k = ns(ms / 1000) | 1; g = minimum_filter1d(np.minimum(1, ceil / np.maximum(pk, 1e-9)), 2 * k + 1)
    w = signal.windows.hann(2 * k + 1); w /= w.sum()
    return x * np.convolve(np.pad(g, k, mode='edge'), w, 'valid')


# ------------------------------------------------------------------ space
@functools.lru_cache(None)
def ir(kind='lane', ch=1):
    """generated impulse responses: early stone reflections + band-wise decaying diffuse tail"""
    rt, er, dens, pre = {'room': ((.32, .28, .16), (.003, .024), 9, .004), 'lane': ((1.15, .85, .38), (.008, .075), 14, .014),
                         'arena': ((2.0, 1.6, .7), (.018, .13), 16, .03), 'hall': ((2.9, 2.3, 1.0), (.014, .09), 22, .024), 'plate': ((1.4, 1.5, 1.1), (.001, .02), 10, .002)}[kind]
    out = []
    for c in range(ch):
        r = np.random.default_rng([len(kind) * 7 + ord(kind[0]), c]); d = max(rt) * .95; t = tt(d); x = np.zeros(len(t))
        for (lo, hi), T, g in zip(((None, 350), (350, 2600), (2600, 11000)), rt, (.8, 1., .62)):
            x += noise(r, d, 0, lo, hi) * np.exp(-6.9078 * t / T) * g
        x *= np.clip((t - pre) / .012, 0, 1) * .16
        for _ in range(dens):
            at = np.exp(r.uniform(np.log(er[0]), np.log(er[1]))); i = ns(at); g = .9 * (er[0] / at) ** .55 * r.choice([-1, 1]) * r.uniform(.5, 1)
            tap = np.array([.25, .5, .25]) if at < .02 else np.array([.1, .25, .3, .25, .1]); x[i:i + len(tap)] += g * tap
        out.append(x / np.sqrt(np.sum(x * x)))
    return np.array(out) if ch > 1 else out[0]


def verb(x, kind='lane', wet=.2, tail=.4, lo=120, hi=9000):
    """mono convolution reverb baked into a sound; tail = seconds kept after the dry sound"""
    y = signal.fftconvolve(np.concatenate([x, np.zeros(ns(tail))]), ir(kind))[:len(x) + ns(tail)]
    y = fade(lp(hp(y, lo), hi), 0, min(tail, .25) if tail else .01); y[:len(x)] += 0
    k = wet * np.sqrt(np.mean(x * x) + 1e-12) / (np.sqrt(np.mean(y * y)) + 1e-12)
    y *= min(k, 6 * wet); y[:len(x)] += x
    return y


# ------------------------------------------------------------------ oscillators
def osc(f, d, kind='sin', ph=0., w=.5):
    n = ns(d); f = _f(fq(f, n))
    if kind == 'sin':
        return np.sin(TAU * (np.cumsum(f) / SR + ph))
    if kind == 'tri':
        return 2 / np.pi * np.arcsin(np.sin(TAU * (np.cumsum(f) / SR + ph)))
    o = np.zeros(n)
    if kind == 'saw': _L.saw(_p(f), n, _D(SR), _D(ph % 1), _p(o))
    else: _L.pulse(_p(f), _p(_f(ctl(w, n))), n, _D(SR), _D(ph % 1), _p(o))
    return o


def buzz(f, br, d, ph=0.):
    """brass-like harmonic pulse; br 0..0.95 is the brightness"""
    n = ns(d); f = _f(fq(f, n)); br = _f(ctl(br, n)); o = np.zeros(n); _L.buzz(_p(f), _p(br), n, _D(SR), _D(ph % 1), _p(o)); return o


def fm(f, ratio, index, d, fb=0.):
    n = ns(d); f = fq(f, n); p = TAU * np.cumsum(f) / SR; m = np.sin(p * ratio)
    if fb: m = np.sin(p * ratio + fb * m)
    return np.sin(p + ctl(index, n) * m)


def pluck(r, f, d, t60=1.2, br=.6, stiff=.1, soft=.4, pos=.22):
    """Karplus-Strong string; pos = where it is plucked, soft = finger (1) or plectrum (0)"""
    f0 = f if np.isscalar(f) else f[0][1]
    n = ns(d); ff = _f(fq(f, n)); m = max(8, int(SR / f0)); e = noise(r, m / SR, -3 * soft); e = lp(e, 1200 + 9000 * (1 - soft) ** 2 + f0 * 2)
    k = max(1, int(m * pos)); x = np.concatenate([e, np.zeros(k)]); x[k:] -= e; x = _f(x - x.mean()); o = np.zeros(n)
    _L.pluck(_p(x), len(x), n, _p(ff), _D(t60), _D(br), _D(stiff), _D(SR), _p(o))
    return N(hp(o, f0 * .6))


# ------------------------------------------------------------------ struck materials (modal synthesis)
BELL = np.array([.5, 1, 1.183, 1.506, 2, 2.514, 2.662, 3.011, 4.166, 5.433, 6.796, 8.215])
BELL_A = np.array([.55, .8, .75, .35, 1, .3, .3, .42, .3, .2, .12, .08])
BELL_T = np.array([1.6, 1, .75, .55, .55, .3, .28, .3, .2, .14, .1, .08])
SKIN = np.array([1, 1.594, 2.136, 2.296, 2.653, 2.918, 3.156, 3.501, 3.6, 4.06, 4.6, 5.13])
BAR = np.array([1, 2.756, 5.404, 8.933, 13.34])


def mat(r, kind, f0, n=None, t=1., bright=1.):
    """mode table (freqs, amps, t60s) for a material; f0 = lowest mode, t = ring multiplier, bright = high-mode level"""
    if kind == 'bell':
        f, a, T = BELL * f0, BELL_A.copy(), BELL_T * 3.2; f = np.concatenate([f, f * (1 + r.uniform(.0008, .003, len(f)))]); a = np.concatenate([a, a * .7]); T = np.concatenate([T, T * .92])
    elif kind == 'coin':  # leaves a gap between 3 and 6 kHz, where small metal hurts
        f = np.array([.72, 1.1, 1.42, 3.3, 4., 4.9]) * f0 * r.uniform(.97, 1.03, 6); a = np.array([.8, 1, .5, .34, .22, .12]); T = np.array([.24, .3, .2, .15, .12, .1])
    elif kind == 'skin':
        f = SKIN * f0; a = np.array([1, .75, .5, .42, .36, .25, .24, .2, .16, .14, .1, .08]); T = .62 / (1 + .75 * np.arange(12))
    else:
        base = {'sword': (26, 1.55, .75, .55), 'plate': (34, 1.32, .9, .5), 'anvil': (18, 1.45, 1.5, .5), 'iron': (24, 1.4, .3, .5), 'coin': (9, 1.5, .4, .3),
                'glass': (12, 1.6, .4, .7), 'ice': (14, 1.5, .16, .6), 'wood': (11, 1.55, .09, .8), 'plank': (16, 1.38, .13, .8), 'bone': (8, 1.7, .05, .6),
                'stone': (18, 1.28, .05, .75), 'rock': (22, 1.22, .11, .8), 'chain': (10, 1.4, .1, .4), 'gong': (60, 1.09, 3., .55), 'shell': (12, 1.4, .06, .7)}[kind]
        n = n or base[0]; k = np.arange(n)
        if kind in ('sword', 'glass', 'bone') and n >= 5:
            ladder = np.concatenate([BAR, BAR * r.uniform(1.7, 2.2), BAR * r.uniform(3, 3.6)]); f = np.sort(np.concatenate([ladder, r.uniform(1.2, 16, max(0, n - 15))]))[:n] * f0
        else:
            f = f0 * base[1] ** (k * np.linspace(1, .55, n)) if n > 1 else np.array([f0])
        f = f * r.uniform(.965, 1.035, len(f)); T = base[2] * (f0 / f) ** base[3] * r.uniform(.6, 1.35, len(f)); a = (f0 / f) ** (.35 + .5 * (1 - bright)) * r.uniform(.35, 1, len(f))
        if kind in ('sword', 'plate', 'anvil', 'gong'):  # split modes beat, which is what makes metal shimmer
            f = np.concatenate([f, f * (1 + r.uniform(.001, .006, len(f)))]); a = np.concatenate([a, a * .6]); T = np.concatenate([T, T * .9])
    a = a * np.where(f > 3000, (3000 / f) ** (1.1 - .5 * bright), 1)
    return f, a, T * t


def modal(x, m, glide=None):
    f, a, T = (_f(v) for v in m); x = _f(x); o = np.zeros(len(x)); g = None if glide is None else _f(glide)
    _L.modal(_p(x), len(x), _p(f), _p(a), _p(T), len(f), _D(SR), _p(g), _p(o)); return o


def tap(r, d, hard=.5, grit=.25):
    """contact force of a strike: soft mallets push for milliseconds, steel for microseconds"""
    x = np.zeros(ns(d)); k = max(3, ns(.0045 * (1 - hard) ** 2.2 + .00007)); x[:k] = np.sin(np.linspace(0, np.pi, k))
    g = max(4, min(k * 5, len(x))); x[:g] += grit * r.standard_normal(g) * np.exp(-np.arange(g) / (g / 4.))
    return x


def hit(r, d, kind, f0, t=1., hard=.6, bright=1., n=None, grit=.25, glide=None):
    """one strike on a body. glide = (extra pitch at onset, settle seconds), e.g. (.3,.04) for a slack drum"""
    g = None if glide is None else 1 + glide[0] * np.exp(-tt(d) / glide[1])
    return N(modal(tap(r, d, hard, grit), mat(r, kind, f0, n, t, bright), g))


def grains(r, d, dens, kind='stone', f0=600, spread=.9, t=1., banks=4, alpha=1.7, hard=.8, bright=1., env=None, n=None):
    """debris: random impacts (dens per second, may be a curve) with power-law sizes, on several small bodies"""
    m = ns(d); p = ctl(dens, m) / banks / SR; o = np.zeros(m); k = max(2, ns(.0016 * (1 - hard) + .0002)); pulse = np.sin(np.linspace(0, np.pi, k + 2))
    for _ in range(banks):
        on = np.flatnonzero(r.random(m) < p); x = np.zeros(m)
        x[on] = np.minimum((r.random(len(on)) + 1e-3) ** (-1 / alpha), 7) * r.choice([-1, 1], len(on))
        x = np.convolve(x, pulse)[:m]
        if env is not None: x *= ctl(env, m)
        o += modal(x, mat(r, kind, f0 * 2 ** r.uniform(-spread, spread), n, t, bright))
    return N(o)


# ------------------------------------------------------------------ impacts and air
def sub(d, f0=110, f1=42, k=.05, t60=.6, drive=1.6, a=.0015):
    """falling sine: the weight under a blow. drive adds the harmonics small speakers need"""
    f = f1 + (f0 - f1) * np.exp(-tt(d) / k); return N(sat(np.sin(TAU * np.cumsum(f) / SR) * dec(d, t60, a), drive))


def thud(r, d=.3, f=95, t60=.16, slap=.5, hi=900):
    """flesh-and-ground body: two damped lows and a dull noise burst"""
    x = sub(d, f * 1.7, f, .018, t60, 1.4) + .45 * np.sin(TAU * f * 2.3 * tt(d)) * dec(d, t60 * .5)
    return N(x + slap * lp(noise(r, d, -3), [(0, hi * 3), (.03, hi), (d, hi * .4)]) * dec(d, t60 * .7) * .5)


def crack(r, d=.05, lo=700, hi=9000, t60=.03):
    """broadband snap"""
    return N(noise(r, d, 0, lo, hi) * dec(d, t60, .00015))


def boom(r, d=1.4, f=70, size=1., bright=5000, rumble=.5, drive=2.2):
    """explosion body: noise closing down like a door, over a falling sub"""
    b = lp(noise(r, d, -4), [(0, bright), (.03 * size, bright * .45), (.16 * size, 700), (.5 * size, 220), (d, 90)], .8) * dec(d, 1.05 * size, .001)
    m = N(bp(noise(r, d, -1.5), [(0, 1900), (.12 * size, 900), (d, 380)], .7) * dec(d, .42 * size, .0008))  # the tear, for speakers without a cellar
    x = sat(N(b) + .55 * m, drive) * .9 + .3 * m + sub(d, f * 2.4, f * .62, .07 * size, .8 * size, 2) * .95
    if rumble: x += rumble * N(lp(noise(r, d, -6), 170) * drift(r, ns(d), 9, .1, 1) * ar(d, .06, d * .8, 1.2)) * .7
    return N(x)


def whoosh(r, d, f=(260, 1500, 340), pk=.5, q=1.2, up=2.2, dn=1.7, body=.4, air=.22, edge=0., edgef=2.1, edgeq=16, slope=-3.):
    """air moved by something: a band of noise that rises and falls with speed. edge = the singing line of a thin blade"""
    t = np.linspace(0, 1, ns(d)); e = hump(d, pk, up, dn); fc = smooth(np.exp(np.interp(t, np.linspace(0, 1, len(f)) if len(f) != 3 else [0, pk, 1], np.log(f))), d * 90)
    x = bp(noise(r, d, slope), fc, q); x /= np.sqrt(np.mean(x * x)) + 1e-9
    b = lp(noise(r, d, -5), fc * .42, .9); x += body * b / (np.sqrt(np.mean(b * b)) + 1e-9)
    a = bp(noise(r, d, 0, None, 12000), fc * 3.1, .8); x += air * a / (np.sqrt(np.mean(a * a)) + 1e-9) * e ** .6
    if edge:
        g = bp(noise(r, d, 0), fc * edgef, edgeq); x += edge * g / (np.sqrt(np.mean(g * g)) + 1e-9)
    return N(x * e)


def suck(r, d, f=(300, 2400), q=1.4, tone=None, curve=3.):
    """reversed swell that stops dead"""
    t = np.linspace(0, 1, ns(d)); x = bp(noise(r, d, -2), np.exp(np.interp(t, [0, 1], np.log(f))), q); x = N(x)
    if tone: x = x * .7 + .6 * osc([(0, tone[0]), (d, tone[1])], d)
    return fade(N(x * t ** curve), 0, .012)


def spin(r, d, hz, f=(300, 1500), q=1.6, edge=.3, depth=.95):
    """something turning in the air: whup-whup-whup (hz may be a curve)"""
    n = ns(d); p = np.cumsum(ctl(hz, n)) / SR; w = np.clip(.5 + .5 * np.sin(TAU * p), 0, 1) ** 2.4; fc = f[0] * (f[1] / f[0]) ** w
    x = bp(noise(r, d, -3), fc, q) + edge * bp(noise(r, d, 0), fc * 2.4, 12) + .5 * lp(noise(r, d, -5), fc * .5) * .4
    return N(x * (1 - depth + depth * w))


# ------------------------------------------------------------------ elements
def fire(r, d, env=1., size=1., crackle=.6, roar=1., hiss=.25):
    """flames: rumble + fluttering roar + hiss + popping sap"""
    n = ns(d); e = ctl(env, n); fl = drift(r, n, 13, .35, 1) * drift(r, n, 4, .6, 1)
    x = .8 * N(lp(noise(r, d, -6), 190 / size)) * drift(r, n, 7, .4, 1) + roar * N(bp(noise(r, d, -3), drift(r, n, 9, 330, 900) / size, .75)) * fl
    x += hiss * N(noise(r, d, 0, 3800, 10500)) * fl ** 1.5
    if crackle: x += crackle * grains(r, d, 26, 'wood', 1500, 1., .12, 4, 1.3, .95) * drift(r, n, 5, .3, 1)
    return N(x * e)


def ignite(r, d=.6, f=(120, 900, 260), pk=.22):
    """fwoomp: the gulp of air as something catches"""
    return N(whoosh(r, d, f, pk, .9, 1.4, 2.2, .9, .2) + .7 * sub(d, 130, 48, .09, d * .7, 1.4, .02))


def zap(r, d, env=1., hz=105, f=(900, 4200), buzz_=.8, snaps=30, wet=.5):
    """electricity: jittery mains-like buzz of tiny arcs, plus loose snaps"""
    n = ns(d); e = ctl(env, n); p = np.cumsum(ctl(hz, n) * drift(r, n, 40, .55, 1.5)) / SR; on = np.flatnonzero(np.diff(np.floor(p)) > 0); x = np.zeros(n)
    x[on] = r.lognormal(0, .7, len(on)) * r.choice([-1, 1], len(on)); k = ns(.006); burst = r.standard_normal(k) * np.exp(-np.arange(k) / (k / 5))
    a = np.convolve(x, burst)[:n]; fc = np.exp(drift(r, n, 22, np.log(f[0]), np.log(f[1])))
    y = buzz_ * N(bp(a, fc, 1.3) + .5 * bp(a, fc * .3, 2)) * (drift(r, n, 26, 0, 1) > .22).astype(float)
    y = smooth(y, .15)
    s = np.zeros(n); on = np.flatnonzero(r.random(n) < ctl(snaps, n) / SR); s[on] = np.minimum((r.random(len(on)) + 1e-3) ** -.7, 6); k = ns(.004)
    y = np.tanh(3.2 * N(y)) + .55 * np.tanh(2.5 * N(hp(np.convolve(s, r.standard_normal(k) * np.exp(-np.arange(k) / (k / 6)))[:n], 900)))
    return N(lp(y, 9000) * e)


def thunder(r, d=1.6, near=1., rumble=1., crk=9):
    """lightning strike: a tear of close cracks, then the sky rolling away"""
    m = Mix(d); at = 0.
    for i in range(int(crk * near)):
        L = r.uniform(.03, .09); hi = 9500 * (1 - .06 * i); m.add(lp(noise(r, L, -1, 180), hi) * dec(L, L * .8, .0003), at, (.9 if i in (0, 2) else r.uniform(.25, .8)) * .33); at += r.exponential(.017) + .004
    m.add(boom(r, d, 62, 1.1, 3800, 0, 2.6), .004, .8 * near)
    n = ns(d); roll = lp(noise(r, d, -5), [(0, 2200), (.25, 900), (d, 170)]) * drift(r, n, 7, .1, 1) ** 1.6 * ar(d, .05, d * .75, 1.1)
    m.add(N(roll), 0, .7 * rumble); return N(sat(N(m.out()), 1.8))


def wind(r, d, f=420, q=5., gust=1.5, env=1., whistle=.5):
    """howl: a few wandering resonances in moving air"""
    n = ns(d); base = fq(f, n); w = np.exp(drift(r, n, gust * 1.4, -.28, .28)); x = N(bp(noise(r, d, -3), base * w, 1.1))
    for k, g in ((1, .9), (1.52, .55), (2.27, .35)):
        x += whistle * g * N(bp(noise(r, d, -1), base * k * np.exp(drift(r, n, gust * 2, -.2, .2)), q * 2.4)) * drift(r, n, gust * 2.5, .15, 1)
    return N(x * drift(r, n, gust, .45, 1) * ctl(env, n))


def bubbles(r, d, dens=40, f=(250, 1600), size=1.6, rise=5., env=None, t=(.02, .09)):
    """liquid: each bubble is a sine that chirps upward as it nears the surface"""
    n = ns(d); x = np.zeros(n); on = np.flatnonzero(r.random(n) < ctl(dens, n) / SR); e = None if env is None else ctl(env, n)
    for i in on:
        L = r.uniform(*t); k = min(ns(L * 1.4), n - i); s = np.arange(k) / SR; f0 = f[0] * (f[1] / f[0]) ** (r.random() ** size); a = r.random() ** 2 * .9 + .1
        x[i:i + k] += np.sin(TAU * f0 * (s + rise * s * s / 2)) * np.exp(-4.5 * s / L) * np.minimum(s / .0015, 1) * a * (e[i] if e is not None else 1)
    return N(x)


def squelch(r, d, f=(260, 1900), hz=22, wet=.6):
    """wet flesh, mud, pods: fast random vowels of slime"""
    n = ns(d); x = noise(r, d, -2, 90, 6000); y = sum(bp(x, np.exp(drift(r, n, hz, np.log(f[0] * k), np.log(f[1] * k))), 7) for k in (1, 1.7, 2.9))
    return N(N(y) * drift(r, n, hz * .8, .1, 1) + wet * bubbles(r, d, 70, (300, 2200), 1.2, 9))


def creak(r, d, hz, kind='wood', f0=340, jit=.18, t=1., friction=.12, env=None):
    """stick-slip: a surface that grips and lets go hz times a second, heard through the body it shakes"""
    n = ns(d); p = np.cumsum(ctl(hz, n) * np.exp(drift(r, n, 14, -jit, jit)) * (1 + jit * .5 * (r.random(n) - .5))) / SR; on = np.flatnonzero(np.diff(np.floor(p)) > 0)
    x = np.zeros(n); x[on] = r.uniform(.5, 1, len(on)); x += np.roll(x, ns(.0011)) * -.5
    if friction: x += friction * noise(r, d, 0) * .05
    if env is not None: x = x * ctl(env, n)
    return N(modal(x, mat(r, kind, f0, None, t)))


def chain(r, d, dens=60, f0=1500, weight=.4, env=None, t=1.):
    """links dragging and falling against each other"""
    x = grains(r, d, dens, 'chain', f0, .6, t, 6, 1.5, .95, .6, env); y = grains(r, d, ctl(dens, ns(d)) * .3, 'iron', f0 * .3, .4, .25 * t, 3, 1.6, .7, .5, env)
    return N(x + weight * y)


def cloth(r, d=.25, f=(180, 1500), snap=.6, pk=.2):
    x = whoosh(r, d, (f[0], f[1], f[0] * 1.3), pk, .8, 1.6, 2, .7, .1, slope=-4)
    if snap: k = ns(d * pk); x[k:k + ns(.03)] += snap * crack(r, .03, 500, 5200, .016)[:len(x[k:k + ns(.03)])]
    return N(x)


def flap(r, d=.28, f=95, leather=.4):
    """one beat of a big wing"""
    x = N(lp(noise(r, d, -5), [(0, f * 2), (d * .3, f * 5), (d, f)], 1.1) * hump(d, .28, 1.6, 2.2)); return N(x + leather * cloth(r, d, (f * 2, f * 11), .7, .32) + .4 * sub(d, f * 1.2, f * .5, .05, d * .8, 1.2, .02))


def leaves(r, d, dens=120, env=None, f0=2300):
    return grains(r, d, dens, 'shell', f0, .7, .35, 5, 1.4, .97, .7, env)


def shimmer(r, d, notes, lo=900, hi=5200, n=18, a=.25, rel=.5, am=5.):
    """light: many soft glassy partials of a chord coming and going"""
    t = tt(d); x = np.zeros(len(t))
    for _ in range(n):
        f = r.choice(notes)
        while f < lo: f *= 2
        while f > hi: f /= 2
        f *= 2. ** r.choice([0, 0, 1, -1]) * (1 + r.normal(0, .0025)); at = r.uniform(0, d * .55); e = np.clip((t - at) / a, 0, 1) ** 1.5 * np.exp(-np.maximum(t - at - a, 0) * 4 / rel)
        x += np.sin(TAU * f * t + r.uniform(0, TAU)) * e * (.65 + .35 * np.sin(TAU * r.uniform(am * .5, am * 1.5) * t + r.uniform(0, TAU))) * (1200 / f) ** .5
    return N(fade(x, .004, min(.12, d * .3)))


# ------------------------------------------------------------------ throats
VOWEL = {'a': (730, 1090, 2440, 3400, 4500), 'o': (500, 830, 2410, 3300, 4400), 'u': (320, 870, 2240, 3250, 4300), 'e': (500, 1850, 2500, 3500, 4600), 'i': (290, 2250, 2950, 3600, 4700),
         'A': (660, 1700, 2410, 3450, 4600), 'V': (620, 1190, 2390, 3400, 4500), '@': (500, 1450, 2450, 3450, 4500), 'r': (470, 1300, 1700, 3200, 4300), 'm': (250, 1100, 2150, 3200, 4200),
         'n': (260, 1500, 2300, 3300, 4300), 'O': (400, 720, 2300, 3300, 4300), 'g': (300, 700, 1900, 3000, 4200)}
BW = {'m': (90, 420, 500, 600, 700), 'n': (90, 420, 500, 600, 700), 'g': (110, 260, 420, 500, 600)}


def voc(r, d, f0, v='a', amp=None, size=1., tense=.6, asp=.15, vo=1., jit=.012, shim=.06, sub=0., grl=0., grate=32, fric=0., ff=3000, fb=2500, bw=1., drive=0., nf=5, pres=7.):
    """vocal tract. f0 Hz; v = vowel or [(sec, vowel)...]; size > 1 = smaller creature. sub = period doubling, grl = false-fold growl at grate Hz, vo 0 = whisper, pres = shout presence in dB."""
    n = ns(d); C = 32; nc = n // C + 2; tc = np.arange(nc) * C / SR

    def k(x, log=False):
        if np.isscalar(x): return np.full(nc, float(x))
        if isinstance(x, (list, tuple)):
            y = np.interp(tc, [p[0] for p in x], np.log([max(p[1], 1e-9) for p in x]) if log else [p[1] for p in x]); return _f(np.exp(y) if log else y)
        x = np.asarray(x, float); return _f(np.interp(tc, np.arange(len(x)) / SR, x))
    pts = [(0, v)] if isinstance(v, str) else v; F = np.zeros((nf, nc)); B = np.zeros((nf, nc)); base = (75, 95, 140, 210, 280)
    for i in range(nf):
        s = 1. if np.isscalar(size) and size == 1 else k(size)
        F[i] = np.interp(tc, [p[0] for p in pts], [VOWEL[p[1]][i] for p in pts]) * s; B[i] = np.interp(tc, [p[0] for p in pts], [BW.get(p[1], base)[i] for p in pts]) * bw * np.sqrt(s)
    if amp is None: amp = [(0, 0), (.015, 1), (d * .5, .8), (d, 0)]
    a = [k(f0, True), k(amp), k(vo), k(tense), k(asp), k(jit), k(shim), k(sub), k(grl), k(grate), _f(F), _f(B)]; e = [k(fric), k(ff, True), k(fb)]; o = np.zeros(n)
    _L.voice(n, _D(SR), C, nc, *[_p(x) for x in a], nf, *[_p(x) for x in e], int(r.integers(1, 2 ** 31)), _p(o))
    o = N(eq(o, 1500, pres, .6, 'hi')) if pres else N(o)
    return N(sat(o, drive)) if drive else o


def squeak(r, d, f, fm_=.02, hz=30, breath=.1, harm=(.35, .12)):
    """small animal: a whistle-like pipe with a few harmonics (f may be a curve)"""
    n = ns(d); ff = fq(f, n) * (1 + fm_ * np.sin(TAU * hz * tt(d) + r.uniform(0, 6)) + fm_ * .6 * (drift(r, n, 60, -1, 1))); p = TAU * np.cumsum(ff) / SR
    x = np.sin(p) + harm[0] * np.sin(2 * p + 1) + harm[1] * np.sin(3 * p + 2); x += breath * N(bp(noise(r, d, 0), ff, 4)) * 2
    return N(x * hump(d, .3, .8, 1.2))


# ------------------------------------------------------------------ finishing
def loopify(x, L, xf=.2, tonal=False):
    """make the first L seconds loop: what follows L is folded over the start"""
    n, k = ns(L), ns(xf); y = x[:n].copy(); w = np.linspace(0, 1, k); a, b = (w, 1 - w) if tonal else (np.sin(w * np.pi / 2), np.cos(w * np.pi / 2))
    y[:k] = y[:k] * a + x[n:n + k] * b
    return y


def kweight(x):
    """ITU-R BS.1770 K weighting for 44.1 kHz"""
    f0, G, Q = 1681.974450955533, 3.999843853973347, .7071752369554196; K = np.tan(np.pi * f0 / SR); Vh = 10 ** (G / 20); Vb = Vh ** .4996667741545416; a0 = 1 + K / Q + K * K
    x = signal.lfilter([(Vh + Vb * K / Q + K * K) / a0, 2 * (K * K - Vh) / a0, (Vh - Vb * K / Q + K * K) / a0], [1, 2 * (K * K - 1) / a0, (1 - K / Q + K * K) / a0], x, axis=-1)
    f0, Q = 38.13547087602444, .5003270373238773; K = np.tan(np.pi * f0 / SR); a0 = 1 + K / Q + K * K
    return signal.lfilter([1, -2, 1], [1, 2 * (K * K - 1) / a0, (1 - K / Q + K * K) / a0], x, axis=-1)


def loud(x, win=.1):
    """loudest `win` seconds in LUFS-like units (win=None: whole signal)"""
    y = kweight(x) ** 2; y = y.sum(0) if y.ndim > 1 else y
    if win and len(y) < ns(win): y = np.concatenate([y, np.zeros(ns(win) - len(y))])
    m = np.mean(y) if win is None else np.max(uniform_filter1d(y, ns(win)))
    return -.691 + 10 * np.log10(m + 1e-12)


def note(s):
    """'D4' 'F#3' 'Bb2' -> Hz (or midi number -> Hz)"""
    return 440 * 2 ** ((midi(s) - 69) / 12)


def midi(s):
    if not isinstance(s, str): return s
    k = {'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'B': 11}[s[0]]; i = 1
    while s[i] in '#b': k += 1 if s[i] == '#' else -1; i += 1
    return 12 * (int(s[i:]) + 1) + k
