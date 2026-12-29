#!/usr/bin/env python3
"""Render every sound and all music of Hero Line Wars, pack them, write the manifest.

  nice -n 10 python3 audio/render.py               everything that changed (sounds are cached in /tmp/hlw_audio), then pack + manifest
  nice -n 10 python3 audio/render.py --only sfx    skip music            --only music   skip sound effects
  nice -n 10 python3 audio/render.py --clean       ignore the cache
  python3 audio/measure.py gorv drum               look at what you made;   python3 audio/measure.py --all   list problems
  npx tsx audio/check.ts                           every ability, unit and UI name resolves; event map and runtime survive a fuzz test

Output: assets/audio/manifest.json, sfx_*.mp3 (mono sprites), mus_*.mp3 (stereo).
Recipes: sfx_*.py (one file per family), music.py (score), nov.py (what stands in for voices). Toolkit: kit.py, orch.py, dsp.c. Mix levels live in the recipes."""
import json, os, subprocess, sys, time
os.environ.setdefault('OMP_NUM_THREADS', '1'); os.environ.setdefault('OPENBLAS_NUM_THREADS', '1')
import numpy as np
import book
from book import ALIAS, BOOK, KEYS, key, make
from kit import HERE, SR, WORK, limit, loud
from scipy.signal import resample_poly

OUT = os.path.join(os.path.dirname(HERE), 'assets', 'audio'); CACHE = os.path.join(WORK, 'cache')
SHELVES = ['sfx_hits', 'sfx_ui', 'sfx_world', 'sfx_units', 'sfx_str', 'sfx_agi', 'sfx_int', 'sfx_call', 'sfx_sign', 'sfx_sky']
SYNC = .05          # seconds: every file starts with a click here, so the runtime can measure any decoder's delay
GAP = .042          # silence between sprites
RATE = {"sfx_hits": ("112k", 44100), "sfx_sign": ("96k", 44100), "sfx": ("40k", 24000), "sfx_units": ("32k", 24000), "sfx_call": ("32k", 24000), "sfx_sky": ("32k", 24000)}     # blows need their edge up to 16 kHz; nothing else in here has 1% of its energy above 11


def recipes():
    for m in SHELVES:
        if os.path.exists(os.path.join(HERE, m + '.py')): __import__(m)


def get(name, i, clean=False):
    p = os.path.join(CACHE, f'{name}.{i}.{key(BOOK[name], i)}.npy')
    if not clean and os.path.exists(p): return np.load(p).astype(float)
    os.makedirs(CACHE, exist_ok=True)
    for f in os.listdir(CACHE):
        if f.startswith(f'{name}.{i}.') and len(f) == len(os.path.basename(p)): os.remove(os.path.join(CACHE, f))
    x = make(name, i); np.save(p, x.astype(np.float32)); return x


def load_cache():
    """{name or name#i: samples} for measure.py; renders whatever is missing"""
    recipes(); return {n if s['var'] == 1 else f'{n}#{i}': get(n, i) for n, s in BOOK.items() for i in range(s['var'])}


def encode(x, path, rate, sr=32000):
    """float (n,) or (2, n) at SR -> mp3 at sr. 32 kHz (24 for music) spends the bits where this score and these monsters live"""
    g = np.gcd(sr, SR); x = limit(resample_poly(x, sr // g, SR // g, axis=-1), .97); ch = 1 if x.ndim == 1 else 2; raw = (np.clip(x.T if ch == 2 else x, -1, 1) * 32767 + np.random.default_rng(0).triangular(-1, 0, 1, x.T.shape if ch == 2 else x.shape)).astype('<i2').tobytes()
    a = ['-q:a', rate[1:]] if rate.startswith('V') else ['-abr', '1', '-b:a', rate[1:]] if rate.startswith('A') else ['-b:a', rate]
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-threads', '1', '-f', 's16le', '-ar', str(sr), '-ac', str(ch), '-i', '-', '-c:a', 'libmp3lame', *a, '-compression_level', '0', *(['-joint_stereo', '1'] if ch == 2 else []), '-map_metadata', '-1', '-id3v2_version', '0', path], input=raw, check=True)
    return os.path.getsize(path)


def pack(clean=False):
    man = {}; os.makedirs(OUT, exist_ok=True); t0 = time.time(); total = 0
    for sh in SHELVES:
        names = [n for n, s in BOOK.items() if s['file'] == sh]
        if not names: continue
        parts = [np.zeros(int((SYNC + .06) * SR))]; parts[0][int(SYNC * SR)] = .9; parts[0][int(SYNC * SR) + 1] = .45; parts[0][int(SYNC * SR) - 1] = .45; at = len(parts[0]); secs = 0
        for n in names:
            s = BOOK[n]; vs = []
            for i in range(s['var']):
                x = get(n, i, clean); g = 10 ** ((s['lv'] - loud(x, None if s['loop'] else .1)) / 20); pad = 0
                if s['loop']: pad = int(.03 * SR); y = np.concatenate([x[-pad:], x, x[:pad]])   # loop shoulders, so the coder never hears an edge
                else: y = x
                gap = int(GAP * SR); st = at + (-at % 576); parts.append(np.zeros(st - at)); parts.append(y); parts.append(np.zeros(gap)); vs.append([round((st + pad) / SR, 5), round(len(x) / SR, 5), round(min(g, 4), 4)]); at = st + len(y) + gap; secs += len(x) / SR
            e = {'file': sh, 'start': vs[0][0], 'dur': vs[0][1], 'gain': vs[0][2]}
            if len(vs) > 1: e['var'] = vs[1:]
            if s['loop']: e['loop'] = 1
            for k in KEYS:
                if s['mix'][k] != book.DEF[k]: e[k] = s['mix'][k]
            man[n] = e
        parts.append(np.zeros(int(.05 * SR))); size = encode(np.concatenate(parts), os.path.join(OUT, sh + '.mp3'), *RATE.get(sh, RATE['sfx'])); total += size
        print(f'{sh:10s} {len(names):4d} names {secs:6.1f} s  {size / 1024:7.0f} KB   [{time.time() - t0:.0f} s]', flush=True)
    for n, (of, k, g) in ALIAS.items():
        assert of in man, (n, of); man[n] = {'alias': of, **({'rate': k} if k != 1 else {}), **({'gain': g} if g != 1 else {})}
    return man, total


def audit(snd):
    """print only what needs attention"""
    import measure
    bad = 0; fp = {}
    for n, x in snd.items():
        s = BOOK[n.split('#')[0]]; f = measure.feats(x); p = []
        if f['small'] < -9: p.append(f"loses {-f['small']:.0f} dB on small speakers")
        if f['harsh'] > .34: p.append(f"harsh {f['harsh'] * 100:.0f}% in 3-6k")
        if f['hi'] > .5: p.append(f"thin {f['hi'] * 100:.0f}% above 6k")
        if f['dc'] > .01: p.append('DC')
        if not s['loop'] and f['tail'] > -40: p.append(f"tail {f['tail']:.0f} dB")
        if not s['loop'] and f['start'] > .02: p.append('starts with a step')
        if s['loop']:
            a = x[-2:]; b = x[:2]; st = abs((b[0] - a[1]) - (a[1] - a[0])); typ = np.percentile(np.abs(np.diff(x)), 99.5)
            if st > 3 * typ: p.append(f'loop seam {st / typ:.1f}x')
        if f['crest'] > 27: p.append(f"spiky crest {f['crest']:.0f}")
        if p: bad += 1; print(f'{n:28s}', '; '.join(p))
        if '#' not in n or n.endswith('#0'): fp[n.split('#')[0]] = measure.fingerprint(x)
    ns_ = list(fp); X = np.array([fp[n] for n in ns_]); D = np.sqrt(((X[:, None] - X[None]) ** 2).mean(-1)); np.fill_diagonal(D, 9); print(f'-- {bad} flagged of {len(snd)}; closest pairs:')
    seen = set()
    for i, j in sorted(((i, j) for i in range(len(ns_)) for j in range(i)), key=lambda q: D[q])[:14]: print(f'   {D[i, j]:.2f}  {ns_[i]} ~ {ns_[j]}')


def main():
    a = sys.argv[1:]; clean = '--clean' in a; only = a[a.index('--only') + 1] if '--only' in a else None; path = os.path.join(OUT, 'manifest.json'); old = json.load(open(path)) if os.path.exists(path) else {'sounds': {}, 'music': {}}
    if only != 'music': recipes(); old['sounds'], _ = pack(clean)
    if only != 'sfx': import music; old['music'] = music.render(OUT, encode, clean)
    old = {'v': 1, 'sync': SYNC, 'sounds': old['sounds'], 'music': old['music']}; json.dump(old, open(path, 'w'), separators=(',', ':'))
    fs = sorted(f for f in os.listdir(OUT)); tot = sum(os.path.getsize(os.path.join(OUT, f)) for f in fs); print(*(f'{f:22s}{os.path.getsize(os.path.join(OUT, f)) / 1024:8.0f} KB' for f in fs), f'{"total":22s}{tot / 1024 / 1024:8.2f} MB', sep='\n')


if __name__ == '__main__':
    main()
