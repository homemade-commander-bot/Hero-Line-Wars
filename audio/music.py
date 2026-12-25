"""The score. One theme - D F G C A, the call of the Vale - in every track.

  menu     76.8 BPM, 16 bars, 50 s     horn alone over harp, then strings and choir answer
  battle   96 BPM, one 24-bar form     calm (always) + war (from intensity .3) + peril (8-bar loop on a D pedal, from .65)
  clash    96 BPM, 16 bars, 40 s       bars 1-8 the duel, bars 9-16 the beast: the Siege enters there
  victory / defeat                     played once
At 96 BPM eight bars last exactly 20 s, the period of the War Drum. Battle and clash share the grid, so the runtime can cut on any bar line."""
import os, sys, time
import numpy as np
from scipy.signal import fftconvolve
from orch import *
from kit import ir

THEME_A = 'D4:1.5 F4:.5 G4:1 C5:1 | A4:3 G4:.5 F4:.5 | G4:1.5 F4:.5 E4:1 C4:1 | D4:3.6 r:.4 | D4:1.5 F4:.5 G4:1 C5:1 | D5:2 C5:1 A4:1 | G4:1.5 A4:.5 G4:1 E4:1 | D4:3.8 r:.2'
THEME_B = 'D5:2 C5:.5 Bb4:.5 A4:1 | C5:1.5 A4:.5 F4:2 | Bb4:2 A4:.5 G4:.5 F4:1 | E4:1.5 F4:.5 E4:2 | D4:1.5 F4:.5 G4:1 C5:1 | D5:2 F5:1 D5:1 | E5:1.5 D5:.5 C5:1 G4:1 | A4:3.8 r:.2'
HARM_A = ['Dm', 'Dm', 'C', 'G', 'Bb', 'F', 'C', 'Dm']; HARM_B = ['Bb', 'F', 'Gm', 'A', 'Dm', 'Bb', 'C', 'Dm']
CH = {'Dm': ('D2', 'A2', 'D3', 'F3', 'A3', 'D4', 'F4', 'A4'), 'C': ('C2', 'G2', 'C3', 'E3', 'G3', 'C4', 'E4', 'G4'), 'G': ('G1', 'D2', 'G2', 'B2', 'D3', 'G3', 'B3', 'D4'), 'Bb': ('Bb1', 'F2', 'Bb2', 'D3', 'F3', 'Bb3', 'D4', 'F4'), 'F': ('F2', 'C3', 'F3', 'A3', 'C4', 'F4', 'A4', 'C5'),
      'Gm': ('G1', 'D2', 'G2', 'Bb2', 'D3', 'G3', 'Bb3', 'D4'), 'A': ('A1', 'E2', 'A2', 'C#3', 'E3', 'A3', 'C#4', 'E4'), 'Eb': ('Eb2', 'Bb2', 'Eb3', 'G3', 'Bb3', 'Eb4', 'G4', 'Bb4'), 'D': ('D2', 'A2', 'D3', 'F#3', 'A3', 'D4', 'F#4', 'A4')}
_memo = {}


class Score:
    def __init__(s, bpm, bars, tail=3.2, seed=1):
        s.beat = 60 / bpm; s.len = bars * 4 * s.beat; s.n = int(round(s.len * SR)); s.dry = np.zeros((2, s.n + ns(tail))); s.wet = np.zeros_like(s.dry); s.r = np.random.default_rng(seed)

    def note(s, fn, beat, *a, g=1., send=.3, rr=3, hum=.006, **k):
        """rr = how many takes of an identical note are kept (like a sampler's round robin)"""
        key = (fn.__name__, a, tuple(sorted(k.items())), int(s.r.integers(rr)))
        if key not in _memo: _memo[key] = fn(np.random.default_rng(sum(map(ord, str(key))) * 7919 % 2 ** 31), *a, **k).astype(np.float32)
        t = max(0, beat * s.beat + s.r.normal(0, hum)); x = _memo[key] * (g * s.r.uniform(.93, 1.05)); put(s.dry, x, t); put(s.wet, x, t, send)

    def line(s, fn, text, bar=0, vel=.6, g=1., send=.3, legato=1.04, up=0, dyn=None, slide=False, **k):
        notes, _ = parse(text); prev = None
        for b, ms, d, acc in notes:
            v = vel * (dyn(b / 4) if dyn else 1) * (1.12 if acc else 1)
            for m in ms:
                kk = dict(k); m2 = m + up
                if slide and prev is not None and abs(prev - m2) <= 5: kk['prev'] = prev
                s.note(fn, bar * 4 + b, m2, round(d * s.beat * legato, 3), round(min(v, 1), 2), g=g, send=send, **kk)
            prev = ms[-1] + up

    def drums(s, fn, bars, pattern, vel=.8, g=1., send=.25, **k):
        """pattern: 16 steps a bar, '|' between bars, X loud x middle o soft; repeats over `bars`"""
        P = pattern.replace(' ', '').split('|')
        for i, b in enumerate(bars):
            p = P[i % len(P)]
            for j, c in enumerate(p):
                if c != '.': s.note(fn, b * 4 + j * 4 / len(p), g=g, send=send, vel=round(vel * {'X': 1, 'x': .74, 'o': .48}[c], 2), **k)

    def out(s, loop, lufs, width=1., top=10000, wet=1.):
        H = ir('hall', 2); W = np.array([fftconvolve(c, h)[:s.dry.shape[1]] for c, h in zip(s.wet, H)]) * .5 * wet
        W = np.array([lp(hp(c, 170), 6500, .6) for c in W]); x = s.dry + W; mid, side = x.sum(0) / 2, (x[0] - x[1]) / 2; side = hp(side, 140) * width; x = np.array([mid + side, mid - side])
        if loop: y = x[:, :s.n].copy(); t = x[:, s.n:]; y[:, :t.shape[1]] += t; x = np.concatenate([y, y], 1)   # master two turns and keep the second: no seam
        x = np.array([lp(hp(eq(eq(eq(c, 95, 1., .8, 'lo'), 290, -3.4, .8), 2100, 3.4, .7, 'hi'), 34, .7), top, .6) for c in x]); x = x / (np.max(np.abs(x)) + 1e-9); e = follow(np.abs(x).max(0), .012, .22); gr = -np.maximum(0, 20 * np.log10(e + 1e-6) + 15) * .42; x = x * 10 ** (gr / 20)
        x = limit(x * 10 ** ((lufs - loud(x, None)) / 20), .86, 4); return x[:, s.n:] if loop else x


def swell(a, b, n): return lambda bar: a + (b - a) * min(1, bar / n)


# ------------------------------------------------------------------ battle: calm
def calm():
    s = Score(96, 24, seed=11); H = HARM_A + HARM_B + HARM_A[:7] + ['A']
    for b, c in enumerate(H):
        q = CH[c]; sec = b // 8; tones = [q[2], q[4], q[5], q[6], q[5], q[4], q[6] if b % 2 else q[7], q[4]]
        for j, n in enumerate(tones):
            if (b % 4 == 3 and j > 5) or (sec == 0 and b < 2 and j % 2): continue   # it breathes
            s.note(harp, b * 4 + j * .5, n, 2.2, round(.5 + .12 * (j == 0) + .05 * (sec == 1), 2), g=.34, send=.42, p=round(-.35 + .1 * (j % 4), 2))
        s.note(strings, b * 4, q[1] if note(q[1]) > 75 else q[2], round(4.1 * s.beat, 3), .36, g=(.1, .17, .24)[sec], send=.34, n=6, center=.2, spread=.8, bright=.9); s.note(strings, b * 4, q[3] if sec != 1 else q[4], round(4.1 * s.beat, 3), .34, g=(.08, .15, .2)[sec], send=.4, n=6, center=-.25, spread=.8, bright=.75)
        if b % 2 == 0: s.note(strings, b * 4, q[0], round(8.1 * s.beat if H[min(b + 1, 23)] == c else 4.1 * s.beat, 3), .36, g=.19, send=.2, n=4, spread=.3, bright=.6)
        elif H[b - 1] != c: s.note(strings, b * 4, q[0], round(4.1 * s.beat, 3), .36, g=.19, send=.2, n=4, spread=.3, bright=.6)
    for b in (0, 8, 16): s.note(hurdy, b * 4, ('D3', 'A3') if b != 8 else ('D3',), 8 * 4 * s.beat - .4, .34, g=.13, send=.3, rr=1, p=.3)
    s.drums(framedrum, range(24), 'X..o..x...o.x...|X..o..x...x.o.o.', .5, .5, .22, f=112, p=-.12); s.drums(framedrum, range(24), '........o.......|......o.....o...', .42, .32, .25, f=164, slap=.5, p=.18, d=.4)
    s.drums(taiko, (0, 4, 8, 12, 16, 20), 'X...............', .42, .42, .4, f=62); s.drums(shaker, range(8, 24), '..o...o...o...o.', .32, .34, .1)
    fl = 'r:8 G4:1.5 F4:.5 E4:1 C4:1 D4:3.5 r:.5 | r:8 G4:1.5 A4:.5 G4:1 E4:1 D4:3.5 r:.5'
    s.line(flute, fl, 0, .5, .34, .55, up=0, slide=True, p=.25); s.line(flute, THEME_A.rsplit('|', 1)[0] + '| E4:3.6 r:.4', 16, .56, .36, .55, slide=True, p=.2)
    s.line(dulcimer, 'D4:2 C4:1 A3:1 | C4:3 r:1 | Bb3:2 A3:1 G3:1 | A3:3 r:1 | D4:1.5 F4:.5 G4:1 C5:1 | D5:3 r:1 | C5:1.5 Bb4:.5 A4:1 G4:1 | A4:3 r:1', 8, .55, .42, .45, p=-.3)
    s.line(brass, 'A3:4 | D4:4', 6, .3, .2, .6, n=3, kind='horn', center=-.3)
    return s.out(True, -23.5)


# ------------------------------------------------------------------ battle: war
def war():
    s = Score(96, 24, seed=12); H = HARM_A + HARM_B + HARM_A[:7] + ['A']
    for b, c in enumerate(H):
        q = CH[c]; lo, hi = q[2], q[5]; pat = (lo, lo, q[3], lo, q[4], lo, q[3], lo) if b % 2 == 0 else (lo, lo, q[4], lo, hi, q[4], q[3], q[4])
        for j, n in enumerate(pat):
            acc = j in (0, 3, 6); s.note(strings, b * 4 + j * .5, n, .2, .78 if acc else .58, g=.32, send=.2, n=7, art='spic', center=.25, spread=.7)
            if b >= 8: s.note(strings, b * 4 + j * .5 + .25, n, .16, .46, g=.24, send=.2, n=6, art='spic', center=-.3, spread=.6)
        for at, d, v in ((0, .5, .78), (1.5, .4, .66), (3, .7, .7)) if b % 4 != 3 else ((0, .5, .8), (1.5, .4, .66), (2.5, .3, .62), (3, .3, .7), (3.5, .4, .78)):
            s.note(brass, b * 4 + at, q[0], round(d * s.beat, 3), v, g=.34, send=.25, kind='tuba', n=2, art='stab', center=.1, spread=.2); s.note(brass, b * 4 + at, q[2], round(d * s.beat, 3), v, g=.26, send=.28, kind='tbn', n=3, art='stab', center=.3, spread=.3)
        s.note(strings, b * 4, q[0], round(4.05 * s.beat, 3), .55, g=.26, send=.15, n=4, spread=.3)
    s.drums(taiko, range(24), 'X..x..X...x.X...|X..x..X..xx.X.x.|X..x..X...x.X...|X..x..X.xxX.XxXx', .8, .5, .22, f=60, d=1.1); s.drums(taiko, range(24), '....o..o....o.oo|..o.o..o..o.o.o.', .6, .34, .22, f=104, d=.6, p=.3); s.drums(taiko, range(8, 24), 'o.oo..o.o.oo..oo', .4, .24, .2, f=148, d=.4, p=-.35)
    s.drums(clang, (3, 7, 11, 15, 19, 23), '........x...x...', .4, .16, .4, f=560)
    s.line(brass, THEME_A, 0, .74, .46, .4, n=4, kind='horn', center=-.25); s.line(brass, THEME_B, 8, .76, .42, .4, n=4, kind='horn', center=-.25); s.line(brass, THEME_A.rsplit('|', 1)[0] + '| E4:3.6 r:.4', 16, .84, .44, .42, n=5, kind='horn', center=-.25)
    s.line(brass, 'A3:4 | F3:4 | E3:4 | B3:3.6 r:.4 | F3:4 | A3:2 F3:2 | E3:2 G3:2 | C#4:3.6 r:.4', 16, .6, .28, .4, n=3, kind='tbn', center=.3); s.line(strings, THEME_B, 8, .62, .24, .45, n=8, up=12, center=-.1)
    s.line(strings, THEME_A.rsplit('|', 1)[0] + '| E4:3.6 r:.4', 16, .7, .3, .45, n=9, up=12, center=-.1); s.line(choir, '[D3 A3]:8 | [E3 G3]:4 | [D3 B3]:4 | [F3 D4]:4 | [F3 C4]:4 | [E3 G3]:4 | [E3 C#4]:4', 16, .5, .3, .5, v='o', n=4)
    return s.out(True, -19.5)


# ------------------------------------------------------------------ battle: peril (D pedal: fits every bar above it)
def peril():
    s = Score(96, 8, seed=13)
    for b in range(8):
        for at, v in ((0, .95), (.75, .7), (1.5, .85), (2.5, .7), (3, .9)) if b % 2 == 0 else ((0, .95), (.75, .7), (1.5, .85), (2.25, .7), (3, .8), (3.5, .9)):
            for n in ('D3', 'A3', 'D4'): s.note(choir, b * 4 + at, n, .14, v, g=.4, send=.45, v='o' if at in (.75, 2.5, 2.25) else 'a', n=4, art='stab')
        s.note(strings, b * 4, 'A5' if b % 4 < 2 else 'D6', round(4.1 * s.beat, 3), round(.42 + .05 * (b % 4), 2), g=.2, send=.45, n=7, art='trem', center=-.2); s.note(strings, b * 4, 'D5', round(4.1 * s.beat, 3), .42, g=.18, send=.45, n=7, art='trem', center=.3)
        s.note(brass, b * 4 + 2, 'D2', round(1.9 * s.beat, 3), .78, g=.3, send=.3, kind='tbn', n=3, art='swell')
    s.drums(taiko, range(8), 'X.x.X..xX.x.X.xx|X.x.X..xX.xxXxXX', .92, .5, .25, f=54, d=1.); s.drums(timp, range(8), 'X.....x.x.......|X.....x.x...xxxx', .72, .3, .3, m='D2', d=1.6); s.drums(clang, range(8), '....x.......x...', .5, .2, .35, f=610, p=-.4)
    for b in (3, 7): s.note(cymbal, b * 4, round(4 * s.beat, 2), .7, g=.3, send=.3); s.note(timp, b * 4 + 2, 'A2', round(2 * s.beat, 2), .6, g=.26, send=.3, roll=1)
    return s.out(True, -20.5)


# ------------------------------------------------------------------ clash (1-8) and siege (9-16)
def clash():
    s = Score(96, 16, seed=14); H = ['Dm', 'Dm', 'Eb', 'Dm', 'Dm', 'Bb', 'Gm', 'A']
    for b, c in enumerate(H):
        q = CH[c]; a, d_, e = q[2], q[4], q[5]; run = (a, a, d_, a, a, e, a, d_, a, a, d_, a, e, d_, q[3], d_)
        for j, n in enumerate(run): s.note(strings, b * 4 + j * .25, n, .13, .8 if j in (0, 3, 6, 10, 12) else .54, g=.32, send=.16, n=7, art='spic', center=.2, spread=.8)
        for at, v in ((0, .9), (.75, .75), (1.5, .85), (2.5, .75), (3, .85)): s.note(brass, b * 4 + at, q[0], .22, v, g=.36, send=.22, kind='tuba', n=2, art='stab', spread=.2); s.note(brass, b * 4 + at, q[2], .22, v, g=.3, send=.25, kind='tbn', n=3, art='stab', center=.3, spread=.3)
    s.drums(taiko, range(8), 'X.xxX.x.X.xxX.xX|X.xxX.x.XxxxXxXX', .9, .46, .2, f=62, d=.8); s.drums(taiko, range(8), '..o...oo..o..oo.', .6, .3, .2, f=118, d=.5, p=.35); s.drums(clang, range(8), '....X.......X...', .5, .2, .35, f=540)
    m = 'D4:.75 F4:.25 G4:.5 C5:.5 A4:2 | r:2 A4:.75 G4:.25 F4:.5 E4:.5 | Eb4:.75 G4:.25 Bb4:.5 Eb5:.5 D5:2 | r:1 A4:1 C5:.5 A4:.5 G4:.5 F4:.5 | D4:.75 F4:.25 G4:.5 C5:.5 A4:2 | D5:1.5 C5:.5 Bb4:1 F4:1 | G4:.75 Bb4:.25 D5:.5 G5:.5 F5:1 D5:1 | E5:2 C#5:1 A4:1'
    s.line(brass, m, 0, .86, .36, .35, n=3, kind='tpt', center=-.2); s.line(brass, m, 0, .82, .34, .35, n=4, kind='horn', up=-12, center=-.35); s.line(strings, 'r:16 | D5:4 | D5:2 F5:2 | G5:2 F5:2 | E5:4', 0, .7, .26, .45, n=8, center=0)
    s.line(choir, 'r:16 | [D3 A3 D4]:4 | [D3 Bb3 F4]:4 | [D3 G3 D4]:4 | [E3 A3 C#4]:3.6 r:.4', 0, .8, .32, .5, v='a', n=4); s.note(cymbal, 7 * 4, 2.45, .9, g=.34, send=.3)
    B = 8  # ------------ the beast
    for b in range(8):
        root = ('D2', 'D2', 'Eb2', 'D2', 'D2', 'Ab2', 'Eb2', 'A1')[b]; s.note(brass, (B + b) * 4, root, round(3.6 * s.beat, 3), .92, g=.46, send=.35, kind='tuba', n=3); s.note(brass, (B + b) * 4, midi(root) + 12, round(3.6 * s.beat, 3), .88, g=.34, send=.35, kind='tbn', n=3, center=.25); s.note(strings, (B + b) * 4, root, round(4.05 * s.beat, 3), .75, g=.36, send=.2, n=5, spread=.4)
        up = ('A5', 'A5', 'Bb5', 'A5', 'A5', 'Ab5', 'Bb5', 'A5')[b]; s.note(strings, (B + b) * 4, up, round(4.1 * s.beat, 3), .5, g=.18, send=.45, n=7, art='trem', center=-.2)
    s.drums(taiko, range(8, 16), 'X.......X...x.x.|X.......X.x.x.xX', 1., .62, .35, f=50, d=1.6, t=1.2); s.drums(taiko, range(8, 16), '....x..x....x.xx', .7, .34, .25, f=92, d=.7, p=.3); s.drums(taiko, (15,), 'xxxxXxXxXXXXXXXX', .85, .36, .25, f=110, d=.5, p=-.2)
    s.line(brass, 'D3:3 F3:1 | G3:2 C4:2 | Bb3:4 | A3:3.6 r:.4 | D3:3 F3:1 | Ab3:2 C4:2 | Bb3:2 G3:2 | A3:3.6 r:.4', B, .95, .4, .4, n=3, kind='war', center=-.15, growl=.12); s.line(choir, '[D3 A3 D4]:4 | [D3 A3 F4]:4 | [Eb3 Bb3 G4]:4 | [D3 A3 D4]:4 | [D3 A3 F4]:4 | [D3 Ab3 F4]:4 | [Eb3 G3 Eb4]:4 | [E3 A3 C#4]:3.8 r:.2', B, .85, .38, .5, v='o', n=5)
    for b in (8, 10, 12, 14): s.note(bells, b * 4, 'D3', 4., .7, g=.3, send=.5)
    s.note(cymbal, 15 * 4, 2.45, .95, g=.36, send=.3); s.note(tam, B * 4, 4., .8, g=.3, send=.4)
    return s.out(True, -17.5)


# ------------------------------------------------------------------ menu
def menu():
    s = Score(76.8, 16, seed=15); H = HARM_A + HARM_B[:7] + ['Dm']
    for b, c in enumerate(H):
        q = CH[c]; second = b >= 8
        for j, n in enumerate((q[2], q[4], q[5], q[6], q[7], q[6], q[5], q[4])): s.note(harp, b * 4 + j * .5, n, 2.8, round(.5 + .14 * (j == 0) + .08 * second, 2), g=.36, send=.5, p=round(-.3 + .09 * j, 2))
        s.note(strings, b * 4, q[0], round(4.1 * s.beat, 3), .4 + .16 * second, g=.28, send=.25, n=4, spread=.3, bright=.7); s.note(strings, b * 4, q[1] if note(q[1]) > 75 else q[2], round(4.1 * s.beat, 3), .38 + .18 * second, g=.26, send=.4, n=7, center=.3, bright=.8); s.note(strings, b * 4, q[3], round(4.1 * s.beat, 3), .38 + .18 * second, g=.24, send=.45, n=7, center=-.3, bright=.8)
        if second: s.note(choir, b * 4, q[4], round(4. * s.beat, 3), .55, g=.3, send=.55, v='a', n=4, center=.2); s.note(choir, b * 4, q[2], round(4. * s.beat, 3), .55, g=.3, send=.55, v='o', n=4, center=-.2); s.note(brass, b * 4, q[2], round(3.9 * s.beat, 3), .5, g=.2, send=.5, kind='horn', n=3, center=-.35)
    s.note(hurdy, 0, ('D3', 'A3'), 8 * 4 * s.beat, .32, g=.12, send=.35, rr=1, p=.25); s.line(brass, THEME_A, 0, .56, .5, .6, n=2, kind='horn', center=-.2); s.line(flute, 'r:4 | r:3 A4:.5 C5:.5 | E5:3 r:1 | D5:2 B4:1.5 r:.5 | r:4 | F5:3 r:1 | E5:2 C5:1.5 r:.5 | D5:3.5 r:.5', 0, .5, .26, .65, slide=True, p=.35)
    s.line(strings, THEME_B.rsplit('|', 1)[0] + '| D5:3.8 r:.2', 8, .72, .42, .5, n=10, center=-.1, dyn=swell(.85, 1.1, 6)); s.line(brass, THEME_B.rsplit('|', 1)[0] + '| D5:3.8 r:.2', 8, .62, .3, .5, n=4, kind='horn', center=-.25, up=0)
    s.drums(taiko, (8, 10, 12, 14), 'X.........o.x...', .62, .5, .45, f=56, d=1.7); s.drums(framedrum, range(4, 16), 'x.....o...x.....', .42, .36, .3, f=108)
    s.note(timp, 7 * 4 + 1, 'A2', round(3 * s.beat, 2), .5, g=.32, send=.4, roll=1); s.note(cymbal, 7 * 4, round(4 * s.beat, 2), .6, g=.24, send=.4); s.note(timp, 13 * 4 + 2, 'C3', round(2 * s.beat, 2), .55, g=.3, send=.4, roll=1)
    for b, n in ((0, 'D5'), (4, 'D5'), (8, 'D4'), (12, 'D4')): s.note(bells, b * 4, n, 4., .42, g=.2, send=.6)
    return s.out(True, -19.5)


# ------------------------------------------------------------------ the end
def victory():
    s = Score(96, 3, tail=1.9, seed=16); m = 'D4:1 F#4:.5 G4:.5 C5:1 A4:1 | D5:1.5 E5:.5 F#5:2 | D5:4'
    s.line(brass, m, 0, .95, .46, .4, n=4, kind='tpt', center=-.1); s.line(brass, m, 0, .9, .44, .4, n=5, kind='horn', up=-12, center=-.3); s.line(brass, '[D3 A3]:2 [C3 G3]:2 | [G2 D3 B3]:2 [A2 E3 C#4]:2 | [D2 D3 A3 F#4]:4', 0, .9, .3, .4, n=3, kind='tbn', center=.3); s.line(strings, 'A4:2 G4:2 | B4:2 C#5:2 | [F#4 A4 D5 A5]:4', 0, .8, .3, .45, n=8)
    s.line(choir, 'r:4 | [D4 G4]:2 [E4 A4]:2 | [D3 A3 D4 F#4 A4]:4', 0, .95, .4, .5, v='a', n=5); s.drums(taiko, (0, 1, 2), 'X.x.X.x.X.x.X.xx|X...x...X.x.XxXx|X...............', 1., .5, .3, f=58, d=1.4); s.note(timp, 4 + 2, 'A2', round(2 * s.beat, 2), .85, g=.36, send=.35, roll=1); s.note(timp, 8, 'D2', 2.4, .95, g=.5, send=.35); s.note(cymbal, 4, round(4 * s.beat, 2), .95, g=.34, send=.35)
    for j, n in enumerate(('D5', 'F#5', 'A5', 'D6')): s.note(bells, 8 + j * .5, n, 3., .7, g=.24, send=.5); s.note(harp, 8 + j * .25, n, 2.5, .8, g=.36, send=.5)
    return s.out(False, -16)


def defeat():
    s = Score(66, 2, tail=2.3, seed=17); s.line(strings, 'A3:1.5 G3:.5 F3:1 E3:1 | D3:3.8 r:.2', 0, .6, .46, .5, n=8, center=-.1); s.line(strings, 'D3:2 Bb2:2 | [D2 A2]:4', 0, .55, .4, .4, n=5, bright=.7); s.line(brass, 'D4:1.5 C4:.5 A3:1 G3:1 | F3:3.6 r:.4', 0, .42, .36, .6, n=2, kind='horn', center=-.3)
    s.line(choir, '[F3 D4]:2 [D3 Bb3]:2 | [D3 A3 F4]:4', 0, .5, .36, .6, v='u', n=5); s.note(bells, 0, 'D3', 5., .62, g=.42, send=.5); s.note(bells, 4, 'D3', 5., .7, g=.42, send=.5); s.note(taiko, 0, 52, 1.8, .6, g=.5, send=.45); s.note(taiko, 4, 48, 2., .7, g=.55, send=.45)
    return s.out(False, -18)


TRACKS = [('mus_menu', menu, 1, 'A46k'), ('mus_calm', calm, 1, 'A40k'), ('mus_war', war, 1, 'A46k'), ('mus_peril', peril, 1, 'A44k'), ('mus_clash', clash, 1, 'A52k'), ('mus_victory', victory, 0, 'A48k'), ('mus_defeat', defeat, 0, 'A44k')]


def get(name, clean=False):
    import hashlib, inspect
    from book import LIBKEY; from kit import WORK
    fn = dict((n, f) for n, f, *_ in TRACKS)[name]; head = inspect.getsource(sys.modules[__name__]).split('# ----')[0]; h = hashlib.sha1((LIBKEY + head + inspect.getsource(fn)).encode()).hexdigest()[:12]; p = os.path.join(WORK, f'{name}.{h}.npy')
    if clean or not os.path.exists(p): t = time.time(); x = fn(); _memo.clear(); np.save(p, x.astype(np.float32)); print(f'  {name} composed in {time.time() - t:.0f} s', flush=True)
    return np.load(p).astype(float)


def render(out, encode, clean=False):
    """encode every track as: sync click, silence, 60 ms run-up, the music, 250 ms run-out (so neither coder nor resampler ever sees the seam)"""
    import render as R
    at = {}
    for n, _, loop, rate in TRACKS:
        x = get(n, clean); pre = np.zeros((2, ns(R.SYNC + .1))); pre[:, int(R.SYNC * SR)] = .9; pre[:, int(R.SYNC * SR) + 1] = pre[:, int(R.SYNC * SR) - 1] = .45; k, j = ns(.06), ns(.25)
        y = np.concatenate([pre, x[:, -k:] if loop else np.zeros((2, k)), x, x[:, :j] if loop else np.zeros((2, ns(.05)))], 1); size = encode(y, os.path.join(out, n + '.mp3'), rate, 24000); s0 = (pre.shape[1] + k) / SR; at[n] = (round(s0, 6), round(s0 + x.shape[1] / SR, 6)); print(f'{n:12s} {x.shape[1] / SR:6.2f} s  {size / 1024:6.0f} KB  {loud(x, None):.1f} LUFS', flush=True)
    L = lambda n, g=1., **k: {'file': n, 'start': at[n][0], 'end': at[n][1], 'gain': g, **k}
    return {'menu': {'bpm': 76.8, 'layers': [L('mus_menu')]}, 'battle': {'bpm': 96, 'layers': [L('mus_calm'), L('mus_war', lo=.26, hi=.62), L('mus_peril', lo=.62, hi=.92)]}, 'clash': {'bpm': 96, 'layers': [L('mus_clash')]}, 'siege': {'bpm': 96, 'from': 20, 'layers': [L('mus_clash')]}, 'victory': {'bpm': 96, 'once': 1, 'layers': [L('mus_victory')]}, 'defeat': {'bpm': 66, 'once': 1, 'layers': [L('mus_defeat')]}}
