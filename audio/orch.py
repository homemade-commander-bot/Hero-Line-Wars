"""The synthetic orchestra: strings, brass, choir, plucked, winds, drones, percussion. Every instrument returns stereo (2, n).
Sections are built from individual players, each with their own tuning, vibrato, timing and seat: that is where the warmth comes from."""
import functools
import numpy as np
from kit import *


def pan(x, p=0., wide=.0004):
    """equal-power pan with a hair of inter-ear delay; p -1..1"""
    a = (p + 1) * np.pi / 4; k = int(abs(p) * wide * SR); n = len(x); o = np.zeros((2, n + k)); o[0, (k if p > 0 else 0):(k if p > 0 else 0) + n] = x * np.cos(a); o[1, (k if p < 0 else 0):(k if p < 0 else 0) + n] = x * np.sin(a)
    return o * 1.2


def mono(x):
    return x.sum(0) / 2 if x.ndim > 1 else x


def put(buf, x, at, g=1.):
    i = int(round(at * SR)); j = 0
    if i < 0: j, i = -i, 0
    m = min(x.shape[-1] - j, buf.shape[-1] - i)
    if m > 0: buf[..., i:i + m] += x[..., j:j + m] * g


def _vib(r, t, rate, depth, onset=.35, drift_=.0012):
    ramp = np.clip((t - onset * .4) / onset, 0, 1); k = len(t)
    return 1 + depth * ramp * np.sin(TAU * r.uniform(*rate) * t + r.uniform(0, TAU)) + drift(r, k, 1.4, -drift_, drift_)


# ------------------------------------------------------------------ strings
def strings(r, m, d, vel=.6, n=8, art='sus', bright=1., spread=.85, center=0., vib=1.):
    """art: sus, spic (bounced), trem (shaking bow), swell"""
    f = note(m); low = f < 140; rel = {'spic': .16, 'trem': .3}.get(art, .42); L = d + rel; t = tt(L); o = np.zeros((2, len(t) + 64)); nb = noise(r, L, -1.5, 900, 7500)
    a = {'spic': .007, 'trem': .05, 'swell': d * .75}.get(art, .16 - .09 * vel)
    for i in range(n):
        dl = r.uniform(0, .006 if art == 'spic' else .028); tp = np.maximum(t - dl, 0)
        ff = f * (1 + r.normal(0, .0021)) * _vib(r, t, (4.7, 6.0), vib * r.uniform(.003, .0068) * (.6 if low else 1)) * (1 - .006 * np.exp(-tp / .035))
        x = osc(ff, L, 'saw', r.random())
        if art == 'spic': e = np.clip(tp / a, 0, 1) ** 1.4 * np.exp(-tp / (.085 + .05 * (low) + .03 * r.random()))
        else: e = np.clip(tp / a, 0, 1) ** 1.3 * np.clip((L - t) / rel, 0, 1) ** 1.8 * (1 + .1 * np.sin(TAU * r.uniform(.3, .8) * t + r.uniform(0, 6)))
        if art == 'trem': e = e * (.52 + .48 * np.abs(np.sin(np.pi * r.uniform(11.5, 13.8) * t + r.uniform(0, 3))) ** .8)
        p = pan(x * e, center + spread * (i / (n - 1) - .5 if n > 1 else 0) + r.uniform(-.06, .06)); o[:, :p.shape[1]] += p[:, :o.shape[1]]
    o = o[:, :len(t)] / n ** .62; env = np.clip(t / a, 0, 1) * np.clip((L - t) / rel, 0, 1); sh = env ** .7
    if art == 'spic': sh = np.exp(-t / .07)
    fc = (700 + (900 + 3300 * vel) * bright * (.45 + .55 * sh)) * (1 if not low else .72) + f * 1.2
    for c in range(2):
        y = lp(lp(o[c], fc, .62), 6200, .6)
        for (q, g, w) in (((110, 3, 1.2), (220, 2.5, 1.5), (520, 1.5, 1), (1500, 2, 1)) if f < 260 else ((290, 3, 2), (480, 2.5, 2), (950, -1.5, 1), (2300, 2.5, .9))): y = eq(y, q, g, w)
        o[c] = hp(y, max(35, f * .55)) + np.roll(nb, c * 211) * env * (.012 + .02 * vel) * (2.6 * np.exp(-t / .03) + 1 if art == 'spic' else 1)
    return o * (.25 + .75 * vel)


# ------------------------------------------------------------------ brass
BRASS = {'horn': (.40, .30, ((420, 5, 1.), (900, 1, 1.)), 2600, .045), 'tbn': (.55, .28, ((500, 4, 1.), (1500, 3, 1.2)), 4600, .03), 'tpt': (.62, .25, ((1150, 4, 1.), (2300, 2, 1.2)), 5600, .025),
         'tuba': (.42, .25, ((230, 4, 1.), (420, 2, 1.)), 1500, .05), 'war': (.62, .28, ((330, 5, 1.2), (760, 4, 1.4), (1500, 2, 1.)), 3800, .08)}


def brass(r, m, d, vel=.6, kind='horn', n=3, spread=.4, center=0., art='sus', growl=0., scoop=.035):
    f = note(m); b0, b1, form, top, a = BRASS[kind]; rel = .12 if art == 'stab' else .3; a = a * (1.5 - vel) * (.5 if art == 'stab' else 1); L = d + rel; t = tt(L); o = np.zeros((2, len(t) + 64))
    if art == 'swell': env = np.clip(t / d, 0, 1) ** 1.6 * np.clip((L - t) / rel, 0, 1) ** 1.5
    elif art == 'stab': env = np.clip(t / a, 0, 1) * (.35 + .65 * np.exp(-t / .16)) * np.clip((L - t) / rel, 0, 1) ** 1.5
    else: env = np.clip(t / a, 0, 1) ** 1.2 * (.8 + .32 * np.exp(-t / .11)) * np.clip((L - t) / rel, 0, 1) ** 1.6
    for i in range(n):
        dl = int(r.uniform(0, .02) * SR); e = np.concatenate([np.zeros(dl), env])[:len(t)] * (1 + .06 * drift(r, len(t), 5, -1, 1))
        ff = f * (1 + r.normal(0, .0022)) * _vib(r, t, (4.3, 5.4), .0022, .5, .0015) * (1 - scoop * r.uniform(.6, 1.2) * np.exp(-np.maximum(t - dl / SR, 0) / .028))
        br = np.clip((b0 + b1 * vel) * e ** .55 * (1 + .03 * drift(r, len(t), 7, -1, 1)), 0, .93); x = buzz(ff, br, L, r.random()) * np.sqrt(np.maximum(1 - br * br, .05)) * e ** .75
        if growl: x = x * (1 - growl * (.5 + .5 * np.sin(TAU * np.cumsum(ff) / SR / 2 + .4 * np.sin(TAU * 23 * t))))
        x += .05 * bp(noise(r, L, -1), f * 3, .8) * e * (1.6 * np.exp(-t / .03) + .3); p = pan(x, center + spread * (i / (n - 1) - .5 if n > 1 else 0)); o[:, :p.shape[1]] += p[:, :o.shape[1]]
    o = o[:, :len(t)] / n ** .6
    for c in range(2):
        y = lp(hp(o[c], f * .7), top * (.55 + .6 * vel), .65)
        for q, g, w in form: y = eq(y, q, g, w)
        o[c] = lp(y, 7000, .6)
    return o * (.25 + .75 * vel)


# ------------------------------------------------------------------ voices
def choir(r, m, d, vel=.6, v='a', n=6, spread=.9, center=0., art='sus', breath=.1):
    """v may be a vowel or [(sec, vowel), ...]. Men below D4, women above."""
    f = note(m); size = 1.0 if f < 290 else 1.16; rel = .1 if art == 'stab' else .5; a = .03 if art == 'stab' else .28 - .16 * vel; L = d + rel; t = tt(L); o = np.zeros((2, len(t) + 64))
    if art == 'stab': env = np.clip(t / a, 0, 1) * np.exp(-t / .16)
    elif art == 'swell': env = np.clip(t / d, 0, 1) ** 1.7 * np.clip((L - t) / rel, 0, 1) ** 1.5
    else: env = np.clip(t / a, 0, 1) ** 1.4 * np.clip((L - t) / rel, 0, 1) ** 1.7
    for i in range(n):
        dl = r.uniform(0, .02 if art == 'stab' else .06); e = np.interp(t - dl, t, env); ff = f * (1 + r.normal(0, .003)) * _vib(r, t, (4.8, 6.1), r.uniform(.005, .0105), .45, .002) * (1 - .02 * np.exp(-t / .05))
        x = voc(r, L, ff, v, e * (1 + .12 * drift(r, len(t), 3, -1, 1)), size * r.uniform(.94, 1.07), .3 + .35 * vel, breath, 1., .004, .03, bw=1.25, pres=3); p = pan(x[:len(t)], center + spread * (i / (n - 1) - .5 if n > 1 else 0)); o[:, :p.shape[1]] += p[:, :o.shape[1]]
    o = o[:, :len(t)] / n ** .6; o = np.array([lp(eq(eq(y, 2900, 3 if size == 1 else 1, 1.5), 300, -2, .8), 5200, .6) for y in o]); return o * (.25 + .75 * vel) * .8


# ------------------------------------------------------------------ plucked, struck, blown, droned
def harp(r, m, d=2.5, vel=.6, p=0.):
    f = note(m); x = pluck(r, f, d, min(4.5, 700 / f + 1.2), .35 + .3 * vel, .05, .95 - .35 * vel, .3); x = eq(eq(lp(x, 1500 + 4200 * vel), 240, 3, 1.2), 620, 1.5, 1); x[:400] += .06 * noise(r, 400 / SR, -3, 200, 3000) * np.exp(-np.arange(400) / 90.)
    return pan(fade(N(x), 0, .15), p) * (.2 + .8 * vel)


def dulcimer(r, m, d=2., vel=.6, p=0.):
    """hammered strings in pairs"""
    f = note(m); x = sum(pluck(r, f * q, d, min(3.2, 520 / f + .8), .62, .18, .45, .12) for q in (.9988, 1.0011)); x = lp(x, 2200 + 3800 * vel); x[:300] += .3 * hit(r, 300 / SR, 'wood', 900, .5); return pan(fade(N(x), 0, .12), p) * (.2 + .8 * vel)


def flute(r, m, d, vel=.6, p=0., prev=None, breath=1.):
    """low wooden whistle; prev = the note it slides from"""
    f = note(m); rel = .16; L = d + rel; t = tt(L); a = .06 if prev is None else .025; env = np.clip(t / a, 0, 1) ** 1.2 * np.clip((L - t) / rel, 0, 1) ** 1.5 * (1 + .05 * drift(r, len(t), 5, -1, 1)); vb = np.clip((t - .28) / .5, 0, 1)
    ff = f * (1 + .0085 * vb * np.sin(TAU * 5.1 * t + r.uniform(0, 6))) * (1 - .012 * np.exp(-t / .025)) * _vib(r, t, (.7, 1.1), .0008)
    if prev is not None: ff = ff * (note(prev) / f) ** np.exp(-t / .022)
    ph = TAU * np.cumsum(ff) / SR; am = 1 + .12 * vb * np.sin(TAU * 5.1 * t + 1); x = np.sin(ph) + (.16 + .2 * vel) * np.sin(2 * ph + .7) + (.05 + .1 * vel) * np.sin(3 * ph + 1.9) + .03 * np.sin(4 * ph)
    nz = bp(noise(r, L, -1), f * 1.01, 9) * .9 + bp(noise(r, L, 0), f * 2.02, 9) * .4 + .1 * bp(noise(r, L, -1), 2600, .7); return pan((x * am + breath * nz * (.14 + .9 * np.exp(-t / .035))) * env, p) * (.2 + .8 * vel) * .5


def hurdy(r, ms, d, vel=.5, p=0., spread=.5, wheel=2.4, trom=0.):
    """hurdy-gurdy drones: rosined wheel turning under the strings, trom = buzzing bridge on the beat"""
    L = d + .4; t = tt(L); env = np.clip(t / .5, 0, 1) * np.clip((L - t) / .4, 0, 1); w = 1 + .1 * np.sin(TAU * wheel * t) + .05 * np.sin(TAU * wheel * 2 * t + 1); o = np.zeros((2, len(t) + 64))
    for i, m in enumerate(ms):
        for q in (1, 1.0016): x = osc(note(m) * q * _vib(r, t, (.2, .5), .0006, .1, .0009), L, 'pulse', r.random(), .5 + .3 * np.sin(TAU * .13 * t + i)) * .5 + osc(note(m) * q, L, 'saw', r.random()) * .6; y = pan(x * w, p + spread * (i / max(1, len(ms) - 1) - .5)); o[:, :y.shape[1]] += y[:, :o.shape[1]]
    o = o[:, :len(t)] / len(ms); nz = noise(r, L, -2, 500, 5000) * .05 * w
    return np.array([(lp(eq(eq(hp(c, 70), 430, 3, 1.4), 1150, 4, 1.8), 1700 + 1500 * vel, .6) + nz) * env for c in o]) * (.25 + .75 * vel) * .7


def bells(r, m, d=4., vel=.6, p=0., hard=.55, t60=1.):
    x = hit(r, d, 'bell', note(m), t60, hard, grit=.1); return pan(fade(x, 0, d * .3), p) * (.2 + .8 * vel)


# ------------------------------------------------------------------ percussion
def taiko(r, f=58, d=1.8, vel=.8, p=0., t=1., rim=0.):
    """big barrel drum: skin that drops in pitch, shell, and the slap of the bachi"""
    x = hit(r, d, 'skin', f, 1.5 * t, .22 + .25 * vel, 1., None, .5, (.18 + .3 * vel, .035)) + .32 * vel * lp(noise(r, d, -3, 60), [(0, 3800 * vel + 500), (.05, 700), (d, 200)]) * dec(d, .16)
    x += .16 * hit(r, d, 'plank', f * 3.4, 1.4, .5) + .22 * vel * crack(r, d, 300, 3600, .02) + .35 * sub(d, f * 2.1, f, .03, .5 * t, 1.6)
    if rim: x += rim * hit(r, d, 'wood', 620, 1.2, .8)
    return pan(fade(N(sat(N(x), 1. + vel)), 0, .1), p) * (.15 + .85 * vel ** 1.4)


def framedrum(r, f=118, d=.7, vel=.6, p=0., slap=0.):
    x = hit(r, d, 'skin', f, .62, .12 + .25 * vel, .8, None, .4, (.12, .025)) + .25 * lp(noise(r, d, -3), 1400) * dec(d, .07) + slap * (hit(r, d, 'skin', f * 2.7, .22, .6) + .5 * crack(r, d, 900, 4200, .03)); return pan(fade(N(x), 0, .05), p) * (.15 + .85 * vel ** 1.3)


def timp(r, m, d=2.4, vel=.6, p=0., roll=0):
    f = note(m); q = np.array([1, 1.504, 1.742, 2, 2.245, 2.494, 2.8, 3.3, 4.1]); a = np.array([1, .7, .3, .42, .16, .2, .1, .08, .05]); T = np.array([2.4, 1.7, .8, 1.3, .7, .8, .5, .4, .3]); L = d; x = np.zeros(ns(L)); ks = np.arange(0, d * .85, 1 / 15.) if roll else [0.]
    for i, k in enumerate(ks): g = (.35 + .65 * (k / d) ** 1.5 if roll > 0 else 1) * r.uniform(.8, 1); e = tap(r, .06, .25 + .2 * vel, .35) * g; j = ns(k + r.normal(0, .004) * bool(i)) if k else 0; x[j:j + len(e)] += e[:len(x) - j]
    y = modal(x, (f * q, a, T)) + .12 * lp(x, 1500); return pan(fade(N(y), 0, .3), p) * (.15 + .85 * vel ** 1.3)


def tam(r, d=4., vel=.7, p=0., f=70, bloom=.35):
    """tam-tam: the high shimmer arrives late"""
    x = hit(r, d, 'gong', f, 1.2, .25, .75, 80, .3); y = bp(noise(r, d, -1), [(0, 900), (bloom, 3000), (d, 900)], .8) * hump(d, bloom / d, 1.2, 3.2) * .16; return pan(fade(N(x + y), 0, d * .3), p) * (.15 + .85 * vel ** 1.3)


def cymbal(r, d=2., vel=.6, p=0., swell=True):
    x = noise(r, d, 0, 2200, 12000) + .8 * N(modal(noise(r, d, 0) * .02, mat(r, 'gong', 700, 70, .4, 1))); e = np.linspace(0, 1, ns(d)) ** 3 if swell else np.exp(-tt(d) * 3 / d); return pan(fade(lp(x, 8500) * e * .3, 0, .06), p) * (.15 + .85 * vel)


def shaker(r, d=.09, vel=.5, p=.4):
    return pan(noise(r, d, 1, 3500, 11000) * hump(d, .35, 1.5, 2) * .3, p) * vel


def clang(r, f=520, d=1.2, vel=.6, p=.3, t=.6):
    """anvil or hanging iron in the percussion section"""
    return pan(fade(lp(hit(r, d, 'anvil', f, t, .7, .8), 5200), 0, .2), p) * (.15 + .85 * vel)


# ------------------------------------------------------------------ writing music as text
def parse(s):
    """'D4:1.5 F4:.5 r:1 [D3 A3]:2 | ...'  ->  [(beat, [midi...], beats, accent)]; a trailing ! accents, bar lines are ignored"""
    out, b = [], 0.
    for tok in s.replace('|', ' ').replace('[', ' [').split():
        if tok.startswith('['): chord = [tok[1:]]; out.append(chord); continue
        if out and isinstance(out[-1], list):
            if ']' in tok:
                last, d = tok.split(']:'); out[-1].append(last); acc = d.endswith('!'); d = float(d.rstrip('!')); ns_ = out.pop(); out.append((b, [midi(x) for x in ns_ if x], d, acc)); b += d
            else: out[-1].append(tok)
            continue
        nm, d = tok.split(':'); acc = d.endswith('!'); d = float(d.rstrip('!'))
        if nm != 'r': out.append((b, [midi(nm)], d, acc))
        b += d
    return out, b
