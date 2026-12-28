"""Recordings as raw material. All of them are CC0 (free for any use, see real/CREDITS.md); here they are cut, tuned, filtered and shaped, and sfx_hits.py lays them over our own synthesis."""
import functools, glob, os, subprocess
from kit import *

DIR = os.path.join(HERE, 'real')


@functools.lru_cache(None)
def raw(name):
    """a recording from its first sound on, mono, peak 1"""
    p = glob.glob(os.path.join(glob.escape(DIR), name + '.*')); assert len(p) == 1, name
    x = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', p[0], '-f', 'f32le', '-ac', '1', '-ar', str(SR), '-'], capture_output=True, check=True).stdout, np.float32).astype(float)
    x = hp(x - np.mean(x), 22); on = np.flatnonzero(np.abs(x) > .02 * np.max(np.abs(x)))[0]; return N(x[max(0, on - 6):])


def shape(x, k=1., d=None, t60=None, lo=None, hi=None):
    if k != 1: x = signal.resample(x[:ns((d or 9) * k + .05)] if d else x, max(8, int(min(len(x), ns((d or 9) * k + .05)) / k)))
    if lo: x = hp(hp(x, lo), lo)
    if hi: x = lp(lp(x, hi), hi)
    if d: x = x[:ns(d)]
    if t60: x = x * dec(len(x) / SR, t60, 0)
    return N(fade(x, 0, min(.02, len(x) / SR * .3)))


def rec(name, k=1., d=None, t60=None, lo=None, hi=None, at=0.):
    """k = speed and pitch, d = seconds kept, t60 = an extra decay laid over it, lo / hi = the band it may use, at = where to start"""
    return shape(raw(name)[ns(at) if at else 0:], k, d, t60, lo, hi)


def take(name, i, *a, **k):
    """one of five takes of the same kind of blow"""
    return rec(f'{name}_00{i % 5}', *a, **k)


def snap(name, k=1., d=.05, t60=.03, lo=None, hi=None):
    """the loudest crack in a recording, from the sample on which it starts"""
    x = raw(name); return shape(x[max(0, int(np.argmax(np.abs(x))) - ns(.0012 * k)):], k, d, t60, lo, hi)


def swish(name, lead, k=1., d=.4, lo=None, hi=None):
    """moving air, loudest exactly `lead` seconds after its start: that is the moment the blow lands"""
    x = shape(raw(name), k, None, None, lo, hi); e = smooth(np.abs(x), 14); i = int(np.argmax(e)); n = ns(lead)
    x = x[i - n:] if i >= n else np.concatenate([np.zeros(n - i), x]); x = x[:ns(d)]; return N(fade(x, min(.03, lead * .5), min(.12, d * .4)))
