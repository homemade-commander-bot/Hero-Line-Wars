"""No voices. Champions, priests and crowds are heard through what they carry and wear, never through a synthetic throat."""
from fx import *


def pipes(r, m, d, vel=.6, v=None, n=3, spread=.7, center=0., art='sus', breath=0.):
    """a small rank of wooden organ pipes; takes the same arguments the choir did"""
    f = note(m); rel = .12 if art == 'stab' else .45; L = d + rel; t = tt(L); o = np.zeros((2, len(t) + 64)); a = .014 if art == 'stab' else .07
    env = np.clip(t / a, 0, 1) * np.exp(-t / .22) if art == 'stab' else (np.clip(t / d, 0, 1) ** 1.6 if art == 'swell' else np.clip(t / a, 0, 1) ** 1.2) * np.clip((L - t) / rel, 0, 1) ** 1.6
    for i in range(max(2, n)):
        ff = f * (1 + r.normal(0, .0016)); x = sum(osc(ff * k, L, ph=r.random()) * g for k, g in ((1, 1.), (2, .42 + .2 * vel), (3, .2), (4, .1 + .1 * vel), (6, .05))); chiff = bp(noise(r, L, -1), min(9000, f * 3.1), 3) * np.exp(-t / .03) * .5
        p = pan((x + chiff) * env * (1 + .03 * np.sin(TAU * r.uniform(3.5, 5) * t + i)), center + spread * (i / max(1, n - 1) - .5)); o[:, :p.shape[1]] += p[:, :o.shape[1]]
    return o[:, :len(t)] / max(2, n) ** .6 * (.25 + .75 * vel) * .5


def reed(r, seq, vel=.8):
    """one line on a low whistle with a struck glass behind each note. seq 'A4@0:.4 ...' (anything after a second colon is ignored)"""
    m = Mix(); prev = None
    for q in seq.split(): n, rest = q.split('@'); at, d = rest.split(':')[:2]; m.add(mono(flute(r, n, float(d), vel, 0., prev)), float(at)); m.add(hit(r, .5, 'glass', note(n) * 2, .3, .5), float(at), .16); prev = n
    return N(m.out())


def ranks(r, d, n=16, e=None):
    """many bodies in armour starting to move: boots, straps, spear butts"""
    m = Mix(d)
    for _ in range(n): at = r.uniform(0, d * .8); m.add(thud(r, .16, r.uniform(70, 120), .07, .6, 700), at, r.uniform(.4, 1)); m.add(hit(r, .12, ('plank', 'plate', 'iron')[int(r.integers(3))], r.uniform(240, 700), .3, .7), at + .02, r.uniform(.1, .35))
    x = N(m.out())[:ns(d)]; return x if e is None else x * e[:len(x)]
