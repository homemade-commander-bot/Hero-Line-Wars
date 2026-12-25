"""Ears for people without ears: numbers and pictures for rendered sounds.
  python3 audio/measure.py gorv drum 'u.ogre'      spectrogram table of every sound whose name contains one of the words (--pic: spectrogram sheets too)
  python3 audio/measure.py --all                   only the problems (clicks, harshness, DC, bad tails, near-duplicates)"""
import os, sys
import numpy as np
from PIL import Image, ImageDraw
from scipy import signal
from kit import SR, WORK, follow, kweight, loud

A_F = np.fft.rfftfreq(2048, 1 / SR)


def small(x):
    """loudness lost on small speakers (nothing below 220 Hz), dB"""
    return loud(signal.sosfilt(signal.butter(4, 220, 'hp', fs=SR, output='sos'), x)) - loud(x)


def feats(x, loop=False):
    """peak dB, loudness, centroid, attack ms, length, harsh share (3-6 kHz of the audible energy), click score, DC, tail dB"""
    pk = np.max(np.abs(x)) + 1e-12; k = kweight(x); P = np.abs(np.fft.rfft(k * 1.)) ** 2; f = np.fft.rfftfreq(len(k), 1 / SR); tot = P.sum() + 1e-20
    e = follow(x, .0005, .02); top = np.argmax(e > .9 * e.max()); lo = np.argmax(e > .1 * e.max())
    band = lambda a, b: P[(f >= a) & (f < b)].sum() / tot
    # a click is a jump of the second difference far above what the surrounding 3 ms are doing, at a moment that is not an onset
    d2 = np.abs(np.diff(x, 2)); loc = signal.medfilt(d2, 133) if len(d2) < SR * 6 else np.convolve(d2, np.ones(133) / 133, 'same'); jump = float(np.max(d2[:max(2, len(d2) // 200)]) / pk) if len(d2) else 0
    tail = 20 * np.log10(np.sqrt(np.mean(x[-441:] ** 2)) / pk + 1e-9)
    return dict(peak=20 * np.log10(pk), lufs=loud(x), cent=float((P * f).sum() / tot), atk=(top - lo) / SR * 1000, dur=len(x) / SR, harsh=band(3000, 6000), low=band(20, 160), hi=band(6000, 20000),
                dc=abs(np.mean(x)) / pk, start=abs(x[0]) / pk, tail=tail, jump=jump, small=small(x), crest=20 * np.log10(pk / (np.sqrt(np.mean(x * x)) + 1e-12)))


def fingerprint(x):
    """log-mel-ish energies over 8 time slices: used to find sounds that are too alike"""
    n = 1024; f, t, S = signal.stft(x, SR, nperseg=n, noverlap=n // 2, boundary=None if len(x) > n else 'zeros'); S = np.abs(S) ** 2
    e = np.geomspace(60, 14000, 25); M = np.array([S[(f >= a) & (f < b)].sum(0) if ((f >= a) & (f < b)).any() else S[np.argmin(abs(f - a))] for a, b in zip(e[:-1], e[1:])])
    ti = np.minimum((np.arange(8) + .5) * M.shape[1] / 8, M.shape[1] - 1).astype(int); w = max(1, M.shape[1] // 8); M = np.stack([M[:, max(0, i - w // 2):i + w // 2 + 1].mean(1) for i in ti], 1)
    L = 10 * np.log10(M / M.max() + 1e-5); return np.concatenate([(L - L.mean()).ravel() / 12, [np.log2(len(x) / SR) * 6]])


_PAL = np.array([[8, 8, 20], [50, 18, 90], [150, 40, 110], [235, 95, 60], [252, 190, 70], [255, 252, 220]], float)


def tile(name, x, w=300, h=190, dur=None, note=''):
    """waveform over a log-frequency spectrogram (50 Hz - 16 kHz, 72 dB range)"""
    im = Image.new('RGB', (w, h), (18, 18, 24)); d = ImageDraw.Draw(im); wh = 38; sh = h - wh - 16; dur = dur or len(x) / SR; m = max(1, int(dur * SR)); y = np.zeros(m); y[:min(m, len(x))] = x[:m]
    pk = np.max(np.abs(y)) + 1e-9; b = np.array_split(y / pk, w)
    for i, s in enumerate(b): d.line([(i, 16 + wh / 2 - s.max() * wh / 2), (i, 16 + wh / 2 - s.min() * wh / 2)], fill=(120, 200, 230))
    nf = 2048 if dur > .4 else 1024; hop = max(32, m // w); yy = np.pad(y, nf // 2); idx = np.arange(0, m, hop)[:w]; W = np.hanning(nf)
    S = np.abs(np.fft.rfft(np.stack([yy[i:i + nf] * W for i in idx]), axis=1)); f = np.geomspace(50, 16000, sh)[::-1]; bi = f / SR * nf; lo = np.floor(bi).astype(int); fr = bi - lo
    G = 20 * np.log10((S[:, lo] * (1 - fr) + S[:, lo + 1] * fr) / (S.max() + 1e-12) + 1e-9) + 3 * np.log2(f / 1000) * .6; G = np.clip((G + 72) / 72, 0, 1) * 4.999; j = G.astype(int); u = (G - j)[..., None]
    C = (_PAL[j] * (1 - u) + _PAL[j + 1] * u).astype(np.uint8).transpose(1, 0, 2); I = Image.fromarray(C).resize((w, sh)); im.paste(I, (0, 16 + wh))
    for q in (100, 300, 1000, 3000, 6000, 10000): Y = 16 + wh + sh * (1 - np.log(q / 50) / np.log(320)); d.line([(0, Y), (5, Y)], fill=(255, 255, 255)); d.text((7, Y - 5), f'{q if q < 1000 else str(q // 1000) + "k"}', fill=(170, 170, 170))
    d.text((3, 2), f'{name}  {len(x) / SR:.2f}s {note}', fill=(255, 255, 255)); return im


def sheet(items, out, cols=8, w=190, h=140, same=False):
    dur = max(len(x) for _, x in items) / SR if same else None; T = [tile(n, x, w, h, dur) for n, x in items]; rows = (len(T) + cols - 1) // cols
    im = Image.new('RGB', (cols * (w + 4), rows * (h + 4)), (0, 0, 0))
    for i, t in enumerate(T): im.paste(t, (i % cols * (w + 4), i // cols * (h + 4)))
    os.makedirs(os.path.dirname(out), exist_ok=True); im.save(out, quality=88); return out


def table(items):
    print(f"{'name':26s} {'dur':>5s} {'LUFS':>6s} {'crest':>5s} {'cent':>5s} {'atk':>5s} {'low%':>4s} {'3-6k':>4s} {'>6k':>4s} {'tail':>5s} {'small':>5s}")
    for n, x in items:
        f = feats(x); print(f"{n:26s} {f['dur']:5.2f} {f['lufs']:6.1f} {f['crest']:5.1f} {f['cent']:5.0f} {f['atk']:5.0f} {f['low'] * 100:4.0f} {f['harsh'] * 100:4.0f} {f['hi'] * 100:4.0f} {f['tail']:5.0f} {f['small']:5.1f}")


if __name__ == '__main__':
    import render
    words = [a for a in sys.argv[1:] if not a.startswith('--')]; snd = render.load_cache()
    if '--all' in sys.argv: render.audit(snd)
    else:
        pick = [(n, x) for n, x in snd.items() if any(w in n for w in words)]; table(pick)
        for i in range(0, len(pick), 64):
            if '--pic' in sys.argv: print(sheet(pick[i:i + 64], f'shots/audio_{words[0].strip(".")}_{i // 64}.jpg'))
