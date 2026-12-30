"""Heads and hands with real anatomy, for every champion that has a face or fingers. The surfaces come from the MakeHuman base mesh (CC0, see human_prep.py);
the characters are ours: shape controls, our own stretching, paint, eyes and grips.
Face map: x and y in centimetres on the plain base face, seen from the front. Eyes (+-3.1, 72.9), brows y 74.8, nose tip (0, 69), mouth y 66 between x +-2.7, chin y 62.2, crown y 85, ears x +-7.6 y 71.
  hd = Head(m, HC, HK, {'male': 1, 'old': .5, 'muscle': .7, 'nose-hump-incr': .6, 'eye-scale-incr': .4}, skin='#b0846a', ...)       a name without l-/r- moves both sides
  hd.at(x, y, lift)   point on the finished face in the world, for beards, scars, paint, jewellery         hd.H(x, y, z)   the head space the costumes are built in (skull .1 wide, .12 high)"""
import os
import numpy as np
from sculpt import lin, smooth_normals, spline, rotm
Z = np.load(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'human.npz')); TN = {n: i for i, n in enumerate(Z['t_names'].tolist())}; TA, TI, TD = Z['t_at'], Z['t_i'], Z['t_d'].astype(np.float32) / 1000
tri = lambda q: np.vstack([q[:, [0, 1, 2]], q[:, [0, 2, 3]]])
def unit(v): v = np.asarray(v, float); return v / (np.linalg.norm(v, axis=-1, keepdims=v.ndim > 1) + 1e-12)
def shape(kind, base, morph):
    """base mesh + shape controls. kind 'h' head, 'g' hand. male 0..1, old 0..1, muscle and weight 0..1 (.5 = average), race = 'caucasian' | 'asian' | 'african' or a mix {'asian': .4, 'african': .6}; everything else by its own name"""
    m = dict(morph); V = base.astype(np.float32).copy(); male, old, mus, wt, race = m.pop('male', .5), m.pop('old', 0), m.pop('muscle', .5), m.pop('weight', .5), m.pop('race', 'caucasian'); race = {race: 1} if isinstance(race, str) else race
    def add(n, k):
        i = TN.get(f'{kind}:{n}')
        if i is None: return False
        a, b = TA[i], TA[i + 1]; V[TI[a:b]] += TD[a:b] * k; return True
    tri3 = lambda v: (max(0, 1 - 2 * v), 1 - abs(2 * v - 1), max(0, 2 * v - 1))
    for g, gw in (('male', male), ('female', 1 - male)):
        for a, aw in (('young', 1 - old), ('old', old)):
            for r, rw in race.items():
                if gw * aw * rw: add(f'{r}-{g}-{a}', gw * aw * rw)
            for mn, mw in zip(('minmuscle', 'averagemuscle', 'maxmuscle'), tri3(mus)):
                for wn, ww in zip(('minweight', 'averageweight', 'maxweight'), tri3(wt)):
                    if gw * aw * mw * ww: add(f'universal-{g}-{a}-{mn}-{wn}', gw * aw * mw * ww)
    for n, k in m.items():
        hit = add(n, k) if kind == 'h' or n.startswith('l-') else False
        for p in ('l-', 'r-', 'x-') if kind == 'h' else ('l-hand-',): hit |= add(p + n, k)
        if kind == 'h' and '*' in n: hit |= add('x-' + n.replace('*', 'left'), k) and add('x-' + n.replace('*', 'right'), k)
        if not hit and kind == 'h': raise KeyError('no such shape control: ' + n)
    return V

S0 = .118   # the base head (decimetres) in our head space; its eyes always come to rest at y .004, whatever the shape controls did
class Head:
    def __init__(s, m, HC, HK=1., morph={}, skin='#b0846a', lip=None, iris='#4f7391', iris2=None, pupil=.4, slit=0, white='#cdc6bb', glow=0., eye_r=1., gaze=(0, -2), blush='#a8503c', shade='#5d4048', stubble=None, stub=0., liner=.55, lids=None, warp=None, paint=None, mat='skin', keep=None, neck=True, noeyes=False,
                 bones=None, cull=.012, name='face', brow=None, brow_w=1., brow_tilt=0., brow_y=0., teeth=False, rough=.1, lash=0., squint=0.):
        s.m, s.HC, s.HK = m, np.asarray(HC, float), HK; b = Z['head_v'].astype(float); s.b = b; V = shape('h', b, morph).astype(float); B = m.bi; bn = {**dict(head='head', jaw='jaw', neck='neck', lid='lid', brow='brow'), **(bones or {})}
        if warp is not None: V = warp(V, b * 10)                    # our own sculpting, in decimetres, with the face map next to it
        e = V[np.unique(np.vstack([Z['head_f_eyeL'], Z['head_f_eyeR']]))]; s.mid = np.array([0, (e[:, 1].min() + e[:, 1].max()) / 2, (e[:, 2].min() + e[:, 2].max()) / 2]); s.V = s.world(V); s.T = tri(Z['head_f_skin']); s.N = smooth_normals(s.V.astype(np.float32), s.T); s.eyes = []
        cm = b * 10; x, y, z = np.abs(cm[:, 0]), cm[:, 1], cm[:, 2]; T = s.T
        cut = (y > 58.6) if neck else (y > 62.) | (z > 6)
        if keep is not None: cut &= keep(cm)
        T = T[cut[T].all(1)]; g = lambda cx, cy, rx, ry=None: np.exp(-(((x - cx) / rx) ** 2 + ((y - cy) / (ry or rx)) ** 2)); front = np.clip((z - 6) / 4, 0, 1); fade = lambda a, c, w: a * (1 - np.clip(w, 0, 1)[:, None]) + np.asarray(c) * np.clip(w, 0, 1)[:, None]
        up = np.interp(x, [0, .45, .95, 1.6, 2.3, 2.72], [66.62, 66.78, 66.92, 66.72, 66.4, 66.1]); dn = np.interp(x, [0, .8, 1.5, 2.2, 2.72], [64.98, 65.03, 65.22, 65.6, 66.0]); q = np.minimum(up - y, y - dn); lips = np.clip(q / .16 + .5, 0, 1) * (x < 2.85) * (z > 11); s.lips = lips
        eo = np.hypot((x - 3.0) / 1.52, (y - 72.86) / np.where(y > 72.86, .52, .46)); eyelid = np.hypot(x - 3.08, y - 72.9); near = (z > 9.5)
        lc = lin(lip) if lip else lin(skin) * np.array([.86, .56, .52])
        def flesh(v):
            c = v.col; n = .5 + .25 * (np.sin(cm[:, 0] * 2.3 + 1.7 * np.sin(cm[:, 1] * 1.4)) + np.sin(cm[:, 2] * 2.1 + 1.3 * np.sin(cm[:, 0] * 1.9 - cm[:, 1] * 1.1))); c[:] *= (.93 + .14 * n)[:, None]
            c[:] = fade(c, c * np.array([1.06, 1.04, .98]), g(0, 79, 5, 3.4) * front * .9); bl = lin(blush)
            c[:] = fade(c, bl, (.34 * g(4.3, 69.6, 1.9, 1.5) + .3 * g(0, 69, 1.5, 1.1) + .12 * g(0, 63, 1.6, 1)) * front); c[:] = fade(c, bl, .3 * np.clip((x - 7.1) / .6, 0, 1) * (np.abs(y - 71) < 5))
            c[:] = fade(c, lin(shade), (.5 * g(2.9, 72.8, 1.9, 1.25) + .22 * g(3.3, 71.3, 1.6, .5)) * near)
            if stub: st = np.clip(np.interp(y, [60, 62, 66, 68.2, 69.4], [.5, 1, 1, .7, 0]) * np.clip((9.2 - np.abs(z - 9.5)) / 3, 0, 1) - .8 * lips, 0, 1) * (1 - .8 * g(4.2, 69, 1.7, 1.8)); c[:] = fade(c, lin(stubble or '#4a4650'), st * stub)
            if lids: c[:] = fade(c, lin(lids), np.clip(1.25 - eyelid / 1.55, 0, 1) * near * (y > 72.75))
            c[:] = fade(c, lc, lips * .92); c[:] = fade(c, lc * .25, np.exp(-((y - 66.12) / .1) ** 2) * (x < 2.7) * (z > 10.5) * .9); c[:] = fade(c, c * .3, np.exp(-(((x - 1.02) / .42) ** 2 + ((y - 68.62) / .24) ** 2)) * near)   # nostrils
            c[:] = fade(c, lin('#1a1012'), np.clip(1 - np.abs(eo - 1.0) / .2, 0, 1) * near * np.where(y > 72.9, liner, liner * .5)); v.ao[:] = np.where(near & (eo < 1.2), np.maximum(v.ao, .42), v.ao)
            if paint: v.fade = fade; paint(v)
        jw, nw = Z['head_w_jaw'].astype(float), Z['head_w_neck'].astype(float); W = np.zeros((len(b), 4)); W[:, 0] = jw if bn['jaw'] in B else 0; W[:, 1] = np.clip(nw * 1.35, 0, 1) if bn['neck'] in B else 0; two = np.where(b[:, 0] > 0, 0, 1)
        side = lambda n: [B.get(f'{n}.L', B.get(n, -1)), B.get(f'{n}.R', B.get(n, -1))]; li, br = np.array(side(bn['lid']))[two], np.array(side(bn['brow']))[two]
        W[:, 2] = (Z['head_w_lidUL'] + Z['head_w_lidUR']).astype(float) * (li >= 0); W[:, 3] = np.clip((Z['head_w_browL'] + Z['head_w_browR']).astype(float) * 1.1, 0, 1) * (br >= 0); k = W.argmax(1); w = W[np.arange(len(b)), k]; w[w < .02] = 0
        sec = np.where(k == 0, B.get(bn['jaw'], B[bn['head']]), np.where(k == 1, B.get(bn['neck'], B[bn['head']]), np.where(k == 2, li, br))); sec = np.where(w > 0, sec, B[bn['head']])
        s.face = m.mesh(name, s.V, T, skin, mat, (bn['head'], sec, w), flesh, cull=cull, extra=dict(bx=cm[:, 0], by=y, bz=z, lips=lips, eyes=eo))
        if teeth:
            for q_, b_ in (('teethU', bn['head']), ('teethD', bn['jaw'] if bn['jaw'] in B else bn['head'])): m.mesh(q_, s.V, tri(Z['head_f_' + q_]), '#c9b99a', 'bone', b_, cull=None)
        for i, side_ in enumerate('LR'):
            e = s.V[np.unique(Z['head_f_eye' + side_])]; c = (e.min(0) + e.max(0)) / 2; r = (e.max(0) - e.min(0)).mean() / 2; s.eyes.append((c, r))
            if not noeyes: eyeball(m, c, r * 1.0 * eye_r, gaze, iris, iris2, pupil, slit, white, glow, bone=f'eye.{side_}' if f'eye.{side_}' in B else bn['head'], name='eye' + side_)
            if lash: s.lashes(side_, lash)
        if brow: s.brows(brow, brow_w, brow_tilt, brow_y, bn['brow'])
    def world(s, V): V = np.asarray(V, float); return s.HC + s.HK * S0 * (V - s.mid) + s.HK * np.array([0, .004, .0895])
    def H(s, x, y, z): return tuple(s.HC + s.HK * np.array([x, y, z]))
    def at(s, x, y, lift=0., n=False):
        """the point of the finished face that lies at (x, y) on the face map"""
        if not hasattr(s, 'sc'):
            from embreex import rtcore_scene as rs; from embreex.mesh_construction import TriangleMesh
            s.sc = rs.EmbreeScene(); TriangleMesh(s.sc, s.b[s.T].astype(np.float32))
        R = s.sc.run(np.array([[x / 10, y / 10, 6.]], np.float32), np.array([[0, 0, -1.]], np.float32), output=1); i = int(R['primID'][0]); assert i >= 0, f'({x}, {y}) is beside the face'; u, v = float(R['u'][0]), float(R['v'][0]); t = s.T[i]; k = np.array([1 - u - v, u, v]); nn = unit(k @ s.N[t]); p = k @ s.V[t] + nn * lift * s.HK
        return (p, nn) if n else p
    def line(s, pts, lift=0., n=None): P = np.asarray(pts, float); P = spline(P, n) if n else P; return np.array([s.at(*q[:2], lift) for q in P])
    def brows(s, col, w=1., tilt=0., dy=0., bone='brow'):
        """two brows of short hairs. tilt > 0 frowns"""
        for sd, sg in (('L', 1), ('R', -1)):
            P = spline(np.array([(a, b + dy - t_ * tilt, 0) for a, b, t_ in ((.95, 74.25, 1.0), (2.0, 74.8, .5), (3.1, 75.15, 0), (4.3, 75.05, -.15), (5.4, 74.25, -.3))]), 40); bb = f'{bone}.{sd}' if f'{bone}.{sd}' in s.m.bi else bone if bone in s.m.bi else 'head'; VV, TT, CC, o = [], [], [], 0; rng = np.random.default_rng(5)
            for row, (off, a0, n) in enumerate(((-.30, 0, 5), (.02, 1.5, 6), (.32, 3, 5))):  # three rows of long hairs, combed outwards, each lying over the root of the next
                for i in range(n):
                    a = a0 + i * 6.2; L = 13 + 3 * rng.random(); rise = (.34 if i == 0 else .10) - .05 * i + .10 * rng.random(); q = []; th = np.interp(a / 40, [0, .2, .6, 1], [.8, 1, .9, .5])
                    for u in np.linspace(0, 1, 6): k = min(40., a + u * L); x, y = (np.interp(k, np.arange(41), P[:, c]) for c in (0, 1)); q.append(s.at(sg * x, y + (off * th * (1 - .55 * u) + rise * u ** 1.5) * w, .0004 + .0011 * w * (1.2 - abs(off) * 2), True))
                    r = np.array([.55, .95, 1, .8, .45, .06]) * .0037 * w * th * s.HK; V, T = ribbon(np.array([p for p, _ in q]), np.array([k_ for _, k_ in q]), r, r * .8, 5); VV.append(V); TT.append(T + o); o += len(V); CC.append(lin(col) * (.8 + .4 * rng.random()) * np.concatenate([np.repeat(np.linspace(.7, 1.2, 6), 5), [.7, 1.2]])[:, None])
            s.m.mesh('brow' + sd, np.vstack(VV), np.vstack(TT), np.vstack(CC), 'hair', bb, cull=None)
    def lashes(s, sd, k):
        sg = 1 if sd == 'L' else -1; P = [(1.62, 72.98), (2.1, 73.28), (2.75, 73.46), (3.4, 73.42), (4.0, 73.2), (4.5, 72.82), (4.9, 72.98 + .1 * k)]; q = [s.at(sg * a, b, .0006, True) for a, b, *_ in spline(np.array([(a, b, 0) for a, b in P]), 14)]; r = np.interp(np.linspace(0, 1, 15), [0, .3, .8, 1], [.2, .7, 1, .1]) * .0046 * k * s.HK
        V, T = ribbon(np.array([p for p, _ in q]) + np.array([n for _, n in q]) * .0022 * s.HK, np.array([n for _, n in q]), r, r * .55, 6); s.m.mesh('lash' + sd, V, T, '#120c10', 'hair', f'lid.{sd}' if f'lid.{sd}' in s.m.bi else 'lid' if 'lid' in s.m.bi else 'head', cull=None)

def ribbon(C, N, ra, rb, k=8, ragged=0.):
    """a flat rope along C lying on a surface with normals N: ra wide, rb thick"""
    n = len(C); t = np.gradient(C, axis=0); t = unit(t); N = unit(N - (N * t).sum(1)[:, None] * t); S = np.cross(t, N); V = []; rng = np.random.default_rng(3)
    for i in range(n):
        j = 1 + ragged * (rng.random(k) - .5) * 2 if ragged else np.ones(k)
        for a in range(k): u = 2 * np.pi * a / k; V.append(C[i] + S[i] * ra[i] * np.cos(u) * j[a] + N[i] * rb[i] * np.sin(u))
    T = [(i * k + a, i * k + (a + 1) % k, (i + 1) * k + a) for i in range(n - 1) for a in range(k)] + [(i * k + (a + 1) % k, (i + 1) * k + (a + 1) % k, (i + 1) * k + a) for i in range(n - 1) for a in range(k)]; V += [C[0], C[-1]]; e = n * k
    T += [(e, (a + 1) % k, a) for a in range(k)] + [(e + 1, (n - 1) * k + a, (n - 1) * k + (a + 1) % k) for a in range(k)]; T = np.array(T); V = np.array(V); a, b, c = V[T[:, 0]], V[T[:, 1]], V[T[:, 2]]
    if (np.cross(b - a, c - a) * ((a + b + c) / 3 - np.repeat(C, k, 0)[np.minimum(T[:, 0], n * k - 1)])).sum() < 0: T = T[:, [0, 2, 1]]
    return V, T

def eyeball(m, c, r, gaze=(0, 0), iris='#4f7391', iris2=None, pupil=.4, slit=0, white='#cdc6bb', glow=0., bone='head', name='eye', size=.56, dark='#07060a', glint=1.):
    """a ball with rings round the direction it looks in, so iris and pupil are round at any distance. slit 0..1 = a cat's pupil. glow lights the iris. size = iris radius / ball radius"""
    K = 28; ya, pi = np.radians(gaze[0]), np.radians(gaze[1]); f = np.array([np.sin(ya) * np.cos(pi), np.sin(pi), np.cos(ya) * np.cos(pi)]); sx = unit(np.cross([0, 1, 0], f)); sy = np.cross(f, sx); a1 = np.arcsin(size); ap = a1 * pupil
    hi, lo = lin(iris), lin(iris2) if iris2 else lin(iris) * .42; wh = lin(white); dk = lin(dark); red = wh * np.array([.86, .66, .6])
    R = [(0, dk, 0), (ap * .55, dk, 0), (ap, dk, 0), (ap, lo, .8), (ap * .6 + a1 * .4, hi * .85, 1), (ap * .25 + a1 * .75, hi, 1), (a1 * .93, hi * .55, .5), (a1 * .95, dk, 0), (a1 * 1.03, dk * .6 + wh * .1, 0), (a1 * 1.1, wh * .72, 0), (a1 * 1.35, wh, 0), (a1 * 1.9, wh * .97, 0), (1.45, red, 0), (2.1, red * .7, 0), (3.1, red * .5, 0)]
    V, C, E = [], [], []
    for a, col, em in R:
        for k in range(K):
            u = 2 * np.pi * k / K; q = 1.
            if slit and a <= ap: q = 1 / np.hypot(np.cos(u) / (1 - .78 * slit), np.sin(u) / (1 + .75 * slit))  # an upright ellipse
            elif slit and em == .8: q = 1 / np.hypot(np.cos(u) / (1 - .78 * slit), np.sin(u) / (1 + .75 * slit))
            b = min(a * q, a1 * .9) if a <= ap else a; V.append(c + r * (f * np.cos(b) + (sx * np.cos(u) + sy * np.sin(u)) * np.sin(b))); fl = .86 + .14 * np.cos(u * 9 + 1.3) if em else 1; sh = 1 - .34 * max(0, np.sin(u)) * (a / a1 > .3) if a < 1.4 else 1; C.append(np.asarray(col) * fl * sh); E.append(em * glow)
    n = len(R); T = [(i * K + k, (i + 1) * K + k, i * K + (k + 1) % K) for i in range(n - 1) for k in range(K)] + [(i * K + (k + 1) % K, (i + 1) * K + k, (i + 1) * K + (k + 1) % K) for i in range(n - 1) for k in range(K)]; T = np.array(T); V = np.array(V); a, b_, d = V[T[:, 0]], V[T[:, 1]], V[T[:, 2]]; ar = np.linalg.norm(np.cross(b_ - a, d - a), axis=1); T = T[ar > 1e-12]
    if (np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]]) * (V[T].mean(1) - c)).sum() < 0: T = T[:, [0, 2, 1]]
    def lit(v): v.ao[:] = 1; v.cur[:] = 0; v.em[:] += np.where(v.em > 0, 0, .10)  # eyes are never lost in the shade of a helmet or a brow
    m.mesh(name, V, T, np.array(C), 'eye', bone, lit, em=np.array(E), cull=None)
    if glint:                                                         # two small lights on the wet surface
        for dx, dy, q in ((.34, .42, .15), (-.3, -.34, .07)):
            d = unit(f + sx * dx * size * 1.35 + sy * dy * size * 1.35); p = unit(np.cross(d, [0, 1, 0])); w = np.cross(d, p); P = [c + r * 1.012 * d] + [c + r * (1.008 * d + q * glint * (p * np.cos(t) + w * np.sin(t))) for t in np.linspace(0, 2 * np.pi, 13)[:-1]]; P = np.array(P); T = np.array([(0, 1 + (i + 1) % 12, 1 + i) for i in range(12)])
            if np.cross(P[T[0, 1]] - P[0], P[T[0, 2]] - P[0]) @ d < 0: T = T[:, [0, 2, 1]]
            m.mesh('glint', P, T, '#dfe6f2', 'glow', bone, cull=None)

def lid(m, name, c, r, gaze, bone, col, cut=14, tilt=0, low=False, paint=None, mat='skin', thick=.1):
    """an eyelid for a creature: a skin that lies on the ball and ends `cut` degrees above the line of sight (low: below it, cut is negative). tilt slants it, so the eye scowls or pleads"""
    ya, pi = np.radians(gaze[0]), np.radians(gaze[1]); f = np.array([np.sin(ya) * np.cos(pi), np.sin(pi), np.cos(ya) * np.cos(pi)]); sx = unit(np.cross([0, 1, 0], f)); sy = np.cross(f, sx); R = about(f, tilt); sx, sy = R @ sx, R @ sy * (-1 if low else 1); cut = abs(cut) if low else cut; c = np.asarray(c, float)
    rows = [(cut + 1, 1.006), (cut - 1.5, 1 + thick * .45), (cut + 3, 1 + thick * .95), (cut + 11, 1 + thick * 1.1), (cut + 28, 1 + thick), (cut + 52, 1 + thick * .7), (cut + 78, 1 + thick * .2)]; W = 17; V = []
    for th, k in rows:
        for ph in np.radians(np.linspace(-90, 90, W)): t = np.radians(th); e = abs(np.sin(ph)) ** 6; V.append(c + r * (k * (1 - e) + (1 + thick * .5) * e) * ((f * np.cos(t) + sy * np.sin(t)) * np.cos(ph) + sx * np.sin(ph)))
    V = np.array(V); n = len(rows); T = np.array([q for i in range(n - 1) for j in range(W - 1) for q in ((i * W + j, (i + 1) * W + j, i * W + j + 1), (i * W + j + 1, (i + 1) * W + j, (i + 1) * W + j + 1))])
    d = V[T].mean(1) - c; g = np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]]); T = T[:, [0, 2, 1]] if (g * d).sum() < 0 else T; C = np.tile(lin(col), (len(V), 1)); C[:W] = lin('#7d3a34'); C[W:2 * W] *= .55
    def soft(v): v.ao[:] = np.maximum(v.ao, .45); paint and paint(v)
    return m.mesh(name, V, T, C, mat, bone, soft, cull=None)
def whisker(m, pts, r, bone, col='#cbbfa8', name='whisker', mat='bone'):
    P = np.asarray(pts, float); k = np.linspace(1, .22, len(P)) * r; V, T = ribbon(P, np.tile([0., 1, .2], (len(P), 1)), k, k, 4); return m.mesh(name, V, T, col, mat, bone, lambda v: v.ao.__setitem__(slice(None), 1), cull=None)

# ------------------------------------------------------------------------------------------------ hands
HB = {n: i for i, n in enumerate(Z['hand_bones'].tolist())}; HP = Z['hand_parent']; HW = Z['hand_w'].astype(float)
_bad = HW.sum(1) < .5
if _bad.any(): from scipy.spatial import cKDTree as _T; HW[_bad] = HW[~_bad][_T(Z['hand_v'][~_bad]).query(Z['hand_v'][_bad])[1]]  # a few points came without weights
def about(axis, deg): a = unit(axis); t = np.radians(deg); K = np.array([[0, -a[2], a[1]], [a[2], 0, -a[0]], [-a[1], a[0], 0]]); return np.eye(3) + np.sin(t) * K + (1 - np.cos(t)) * K @ K
POSES = {  # bend of the three joints per finger (index, middle, ring, little), then spread; thumb = (across the palm, towards it, bend 1, bend 2)
    'rest': dict(f=[(16, 22, 12), (22, 28, 16), (27, 32, 18), (32, 34, 20)], spread=1, thumb=(8, 6, 12, 12)), 'open': dict(f=[(2, 6, 4), (0, 5, 4), (2, 6, 4), (6, 8, 5)], spread=7, thumb=(-12, -4, 2, 2)),
    'claw': dict(f=[(-4, 46, 34), (-6, 48, 36), (-3, 47, 35), (2, 48, 34)], spread=9, thumb=(4, 14, 18, 30)), 'fist': dict(f=[(78, 98, 62), (82, 100, 62), (84, 100, 62), (86, 98, 60)], spread=0, thumb=(40, 30, 34, 48)),
    'bless': dict(f=[(4, 8, 5), (6, 9, 5), (72, 92, 50), (78, 92, 50)], spread=1, thumb=(36, 26, 24, 26)), 'cup': dict(f=[(24, 26, 16), (26, 28, 18), (28, 30, 18), (32, 32, 18)], spread=6, thumb=(18, 12, 10, 14)),
    'point': dict(f=[(2, 5, 3), (70, 94, 52), (76, 94, 52), (80, 92, 50)], spread=0, thumb=(38, 26, 28, 30)), 'string': dict(f=[(28, 82, 26), (30, 84, 26), (34, 84, 28), (52, 80, 40)], spread=0, thumb=(22, 16, 20, 24))}
class Hand:
    """hand of `side` 'L' or 'R'. Holding something: haft = (point, direction, radius), and the fingers close until they touch it; the thumb side points along the direction.
    Empty: pose = a name from POSES (or a dict), palm = where the palm looks, along = where the fingers point. wrist = where the forearm ends (the joint). size 1 = a real hand (19 cm).
    slide moves the grip along the fingers (0 = deep in the palm, 1 = towards the finger roots), tilt = how slanted the haft lies across the palm."""
    def __init__(s, m, side, wrist, size=1.3, haft=None, pose='rest', palm=None, along=None, morph=None, skin='#b0846a', mat='skin', paint=None, bone=None, arm=None, name='hand', slide=.92, tilt=-11, nails=None, claws=None, cull=.012, fat=0., long=0., cut=.35, thumb=None, curl=None, roll=0., own=None, squeeze=.0012, glove=None, spread=None):
        V = shape('g', Z['hand_v'], {'male': 1, 'muscle': .7, **(morph or {})}).astype(float) * .1; J, E = Z['hand_head'].astype(float) * .1, Z['hand_tail'].astype(float) * .1; d0 = V - Z['hand_v'] * .1
        from scipy.spatial import cKDTree
        k = cKDTree(Z['hand_v'] * .1); J = J + d0[k.query(J, 12)[1]].mean(1); E = E + d0[k.query(E, 12)[1]].mean(1); T = tri(Z['hand_f'])
        if side == 'R': V, J, E = V * [-1, 1, 1], J * [-1, 1, 1], E * [-1, 1, 1]; T = T[:, [0, 2, 1]]
        s.side, s.size, s.m = side, size, m; W = J[HB['wrist.L']]; mcp = [J[HB[f'finger{i}-1.L']] for i in (2, 3, 4, 5)]; D = unit((mcp[1] + mcp[2]) / 2 - W); S = mcp[3] - mcp[0]; S = unit(S - (S @ D) * D); N = np.cross(D, S); tip = np.mean([E[HB[f'finger{i}-3.L']] for i in (2, 3, 4, 5)], 0)
        if (tip - W) @ N < 0: N = -N
        F = np.column_stack([D, S, N]); V, J, E = ((q - W) @ F for q in (V, J, E))  # the hand's own space: x along the fingers, y index -> little finger, z out of the palm
        s.sg = sg = 1 if np.linalg.det(F) > 0 else -1  # in its own space a left hand looks like a right one; -1 turns it back on the way out
        if sg < 0: T = T[:, [0, 2, 1]]
        s.V0, s.J, s.E, s.T = V, J, E, T; s.ang = {b: np.zeros(3) for b in HB}; s.rot = {b: np.eye(3) for b in HB}; mc = np.mean([J[HB[f'finger{i}-1.L']] for i in (2, 3, 4, 5)], 0)
        if long: s.grow(long)
        if haft is not None:
            P, A, r = haft; A = unit(A); r = r / size; t = np.radians(tilt); a = np.array([-np.sin(t), -np.cos(t), 0]); c = np.array([mc[0] * slide, mc[1], 0.]); flat = s.near('wrist', 'metac'); lo, hi = -.03, .12  # a points to the thumb's side
            for _ in range(30):
                z = (lo + hi) / 2; q = s.V0[flat] - (c + [0, 0, z]); d_ = np.linalg.norm(q - (q @ a)[:, None] * a, axis=1) - r; lo, hi = (z, hi) if d_.min() < -squeeze else (lo, z)
            c = c + [0, 0, hi]; s.wrap(c, a, r, squeeze); s.close_thumb(c, a, r) if thumb is None else s.thumb(*thumb)
            # the grip meets the haft; the wrist turns round the haft to where the forearm is
            w = np.asarray(wrist, float) - P; w = w - (w @ A) * A; w = unit(w) if np.linalg.norm(w) > 1e-6 else np.array([0, 1., 0]); u = -c - (-c @ a) * a; u = unit(u); G = np.column_stack([a, u, np.cross(a, u)]); Q = np.column_stack([A, w, sg * np.cross(A, w)]); R = about(A, roll) @ Q @ G.T; o = np.asarray(P, float) - R @ (c * size)
        else:
            p = POSES[pose] if isinstance(pose, str) else pose
            for i, fg in enumerate(p['f']): s.bend(i + 2, *(np.array(fg) * (1 if curl is None else curl)), spread=(p['spread'] if spread is None else spread) * (i - 1.4) * -1)
            s.thumb(*(thumb or p['thumb'])); x = unit(along); n = np.asarray(palm, float); n = unit(n - (n @ x) * x); R = about(x, roll) @ np.column_stack([x, sg * np.cross(n, x), n]); o = np.asarray(wrist, float)
        s.R, s.o = R, o; X = s.pose(); s.X = X
        m.info.setdefault('thumb', {})[bone or f'hand.{side}'] = [round(float(q), 3) for q in R @ np.array([0, -1., 0])]  # which way the thumb's side of the hand looks at rest (tools/wrists.mjs)
        if haft is not None: m.info.setdefault('grip', {})[bone or f'hand.{side}'] = [round(float(q), 4) for q in (*haft[0], *unit(haft[1]))]
        if fat: X = X + smooth_normals(X.astype(np.float32), T) * fat / size
        s.wrist = s.w([0, 0, 0]); s.gap = float(np.linalg.norm(s.wrist - np.asarray(wrist, float))); B = m.bi; hb, ab = bone or f'hand.{side}', arm or f'armL.{side}'
        arm_w = np.clip(HW[:, HB['lowerarm02.L']] + HW[:, HB['lowerarm01.L']], 0, 1); ok = s.V0[:, 0] > -cut * .1; T = T[ok[T].all(1)]; seg = np.array([int(b[6]) if b.startswith('finger') else 0 for b in Z['hand_bones'].tolist()]); jn = np.array([int(b[8]) if b.startswith('finger') else 0 for b in Z['hand_bones'].tolist()]); top = HW.argmax(1); s.seg, s.joint = seg[top], jn[top]
        b1, w1 = np.full(len(V), B.get(ab, B[hb])), arm_w * .5
        b0 = np.full(len(V), B[hb])
        if own:  # own = {'fing.L': (2, 3, 4, 5), 'fing2.L': ((2, 3, 4, 5), 2), 'thumb.L': (1,)}: fingers that clips can move, all of them or from a joint on. The bones are put where the joints are
            M = s.frames(); lead = {}
            for b, fs in own.items():
                fs, j0 = fs if isinstance(fs[0], tuple) else (fs, 1); m.info.setdefault('hinge', {})[b] = [round(float(q), 4) for q in unit(np.cross(s.R[:, 2], s.R[:, 1]) if fs == (1,) else np.cross(s.R[:, 0], s.R[:, 2]))]  # + degrees round this line close the hand
                at = np.mean([M[f'finger{i}-{j0}.L'][0] @ s.J[HB[f'finger{i}-{j0}.L']] + M[f'finger{i}-{j0}.L'][1] for i in fs], 0); m.place(b, s.w(at)); q = sum(HW[:, HB[f'finger{i}-{j}.L']] for i in fs for j in range(j0, 4)); mine = np.isin(s.seg, fs); q = np.where(mine & (s.joint > j0), 1., q); k = (q > .02) & (mine | (q > w1))  # a trace of the finger next door is ignored
                b0 = np.where(k & (b1 != B[ab]) & (j0 > 1), b1, b0); w1 = np.where(k, q, w1); b1 = np.where(k, B[b], b1)
        nz_ = .5 + .5 * np.sin(s.V0[:, 0] * 190 + 2 * np.sin(s.V0[:, 1] * 160)); back = np.clip(-smooth_normals(s.V0.astype(np.float32), s.T)[:, 2] * 1.4, 0, 1)
        def flesh(v):
            v.col[:] *= (.9 + .16 * nz_)[:, None]
            if mat in ('skin', 'scale', 'flesh', 'fur'):
                kn = np.exp(-(np.min([np.linalg.norm(s.V0 - (s.J[HB[f'finger{i}-{j}.L']]), axis=1) for i in (1, 2, 3, 4, 5) for j in (1, 2, 3)], 0) / .009) ** 2); v.col[:] = v.col * (1 - .3 * kn[:, None]) + v.col * np.array([1.12, .72, .66]) * .3 * kn[:, None]; v.col[:] *= (1 - .14 * (1 - back) * (s.V0[:, 0] > 0))[:, None]
            if glove: glove(v)
            if paint: paint(v)
        if hb.startswith('hand.'): k = arm_w < .3; pc = s.w(X[k].mean(0)); m.info.setdefault('palm', {})[hb] = [round(float(q), 4) for q in (*pc, .034 * size, *unit(s.R[:, 0]))]  # middle, thickness, and the way the hand points
        s.part = m.mesh(name + side, s.w(X), T if sg > 0 else T[:, [0, 2, 1]], skin, mat, (b0, b1, w1), flesh, cull=cull, extra=dict(hx=s.V0[:, 0], hy=s.V0[:, 1], hz=s.V0[:, 2], finger=s.seg, joint=s.joint, back=back, arm=arm_w))
        s.k = None
        if nails or claws: s.nails(nails or claws, bool(claws), hb, own)
    def w(s, q): return np.asarray(q, float) * s.size @ s.R.T + s.o
    def near(s, *names): i = [HB[b] for b in HB if b.startswith(names)]; return np.where(HW[:, i].sum(1) > .5)[0]
    def frames(s):
        """where every bone sits after bending: rotation and position"""
        M = {}
        for b in ('lowerarm01.L', 'lowerarm02.L', 'wrist.L', 'metacarpal1.L', 'metacarpal2.L', 'metacarpal3.L', 'metacarpal4.L') + tuple(f'finger{i}-{j}.L' for i in range(1, 6) for j in (1, 2, 3)):
            i = HB[b]; p = Z['hand_bones'][HP[i]] if HP[i] >= 0 else None; R, t = M.get(p, (np.eye(3), np.zeros(3))); q = R @ s.rot[b]; M[b] = (q, R @ s.J[i] + t - q @ s.J[i])
        return M
    def pose(s, only=None):
        M = s.frames(); ix = np.arange(len(s.V0)) if only is None else only; X = np.zeros((len(ix), 3))
        for b, i in HB.items():
            w = HW[ix, i]; k = w > 0
            if k.any(): R, t = M[b]; X[k] += w[k, None] * (s.V0[ix[k]] @ R.T + t)
        return X
    def axis(s, i): d = unit(s.E[HB[f'finger{i}-1.L']] - s.J[HB[f'finger{i}-1.L']]); return unit(np.cross(d, [0, 0, 1.]))
    def bend(s, i, a, b, c, spread=0):
        ax = s.axis(i)
        for j, v in ((1, a), (2, b), (3, c)): s.rot[f'finger{i}-{j}.L'] = about(ax, v) @ (about([0, 0, 1], spread) if j == 1 else np.eye(3))
        s.ang[f'finger{i}-1.L'] = np.array([a, b, c])
    def thumb(s, across, down, b1, b2):
        d = unit(s.E[HB['finger1-1.L']] - s.J[HB['finger1-1.L']]); ax = unit(np.cross(d, unit([.25, 1., .35]))); s.rot['finger1-1.L'] = about([1, 0, 0], -across) @ about([0, 1, 0], -down); s.rot['finger1-2.L'], s.rot['finger1-3.L'] = about(ax, b1), about(ax, b2)
    def wrap(s, c, a, r, tol):
        """all three joints of a finger close together: every bone wants to touch the haft, none may sink in, and the joints share the work as real ones do"""
        from scipy.optimize import minimize
        dist = lambda X: np.linalg.norm((X - c) - ((X - c) @ a)[:, None] * a, axis=1) - r; last = None
        for i in (3, 2, 4, 5):
            ix = [np.where(HW[:, HB[f'finger{i}-{j}.L']] > .6)[0] for j in (1, 2, 3)]; al = np.concatenate(ix); n1, n2 = len(ix[0]), len(ix[0]) + len(ix[1]); near = last if last is not None else np.array([58., 72., 46.])
            def cost(p):
                s.bend(i, *p, spread=(3.5 - i) * -1.2); d = dist(s.pose(al)); g = np.array([d[:n1].min(), d[n1:n2].min(), d[n2:].min()]) + tol
                return (np.maximum(g, 0) ** 2 * [1.2, 1.4, 1]).sum() * 3e4 + (np.minimum(g, 0) ** 2).sum() * 1.4e6 + ((p[2] - .62 * p[1]) / 40) ** 2 + (((p - near) / 60) ** 2).sum() * .5 + (np.maximum(p - [88, 108, 72], 0) ** 2).sum() + (np.minimum(p - [2, 6, 4], 0) ** 2).sum()
            q = min((minimize(cost, p0, method='Nelder-Mead', options=dict(maxiter=170, xatol=.5, fatol=1e-4)) for p0 in ([40., 50., 32.], [66., 82., 52.])), key=lambda q: q.fun).x; s.bend(i, *q, spread=(3.5 - i) * -1.2); last = q if i != 2 else last
    def close_thumb(s, c, a, r):
        """the thumb comes round the other side and rests on the fingers (thin haft) or on the haft itself (thick one)"""
        from scipy.optimize import minimize
        ix = np.where(HW[:, HB['finger1-3.L']] > .5)[0]; i2 = np.where(HW[:, HB['finger1-2.L']] + HW[:, HB['finger1-1.L']] > .5)[0]; fi = np.where(HW[:, [HB[f'finger{i}-{j}.L'] for i in (2, 3) for j in (2, 3)]].sum(1) > .5)[0]; Fg = s.pose(fi); idx = s.pose(np.where(HW[:, HB['finger2-2.L']] > .5)[0]).mean(0)
        rad = lambda X: np.linalg.norm((X - c) - ((X - c) @ a)[:, None] * a, axis=1) - r
        from scipy.spatial import cKDTree
        tree = cKDTree(Fg); Nf = smooth_normals(s.pose().astype(np.float32), s.T)[fi]
        ax = a * ((idx - c) @ a); out = idx - c - ax; goal = c + ax + unit(unit(out) + [-.35, 0, .25]) * (np.linalg.norm(out) + .0155)   # on the back of the index finger's middle bone
        def cost(p):
            s.thumb(*p); X, Y = s.pose(ix), s.pose(i2); hold = np.minimum(rad(X), 0); hy = np.minimum(rad(Y) + .001, 0); dq, k = tree.query(X); ins = np.minimum(((X - Fg[k]) * Nf[k]).sum(1), 0) * (dq < .012); e = np.linalg.norm(X.mean(0) - goal)
            return e * 60 + (hold ** 2).sum() * 9e4 + (hy ** 2).sum() * 9e4 + (ins ** 2).sum() * 5e4 + sum((max(0, l - v) + max(0, v - h)) ** 2 for v, (l, h) in zip(p, ((-10, 75), (-20, 60), (0, 58), (0, 72)))) * .01 + ((np.asarray(p) - [35, 20, 22, 28]) ** 2).sum() * 2e-5
        best = min((minimize(cost, p0, method='Nelder-Mead', options=dict(maxiter=260, xatol=.4, fatol=1e-4)) for p0 in ([35, 20, 22, 28], [55, 5, 30, 40], [20, 35, 15, 20])), key=lambda q: q.fun); s.thumb(*best.x); s.thumb_at = best.x
    def grow(s, k):
        """longer fingers: every joint moves outwards, the flesh follows"""
        for i in range(1, 6):
            a = s.J[HB[f'finger{i}-1.L']].copy(); d = unit(s.E[HB[f'finger{i}-3.L']] - a); w = HW[:, [HB[f'finger{i}-{j}.L'] for j in (1, 2, 3)]].sum(1); s.V0 = s.V0 + (np.maximum((s.V0 - a) @ d, 0) * k * w)[:, None] * d
            for q in (s.J, s.E):
                for j in (1, 2, 3): b = HB[f'finger{i}-{j}.L']; q[b] = q[b] + max((q[b] - a) @ d, 0) * k * d
    def bone(s, i, j):
        """a finger bone as it lies now, in the world: start, end, the direction its back faces, thickness"""
        M = s.frames()[f'finger{i}-{j}.L']; b = HB[f'finger{i}-{j}.L']; A, B = (M[0] @ q + M[1] for q in (s.J[b], s.E[b])); ix = np.where(HW[:, b] > .6)[0]; X = s.pose(ix); d = unit(B - A); q = (X - A) - ((X - A) @ d)[:, None] * d; up = M[0] @ (np.array([0, 0, -1.]) if i > 1 else unit([-.2, -.8, -.55])); return s.w(A), s.w(B), unit(s.R @ up), float(np.median(np.linalg.norm(q, axis=1))) * s.size
    def nails(s, col, claw, hb, own):
        for i in range(1, 6):
            A, B, up, r = s.bone(i, 3); d = unit(B - A); b = ([q for q, fs in (own or {}).items() if i in (fs[0] if isinstance(fs[0], tuple) else fs)] or [hb])[-1]; ix = np.where(HW[:, HB[f'finger{i}-3.L']] > .6)[0]; P = s.w(s.X[ix]); end = ((P - A) @ d).max(); sd = np.cross(d, up)
            if claw: C = [A + d * (end * .55) + up * r * .62, A + d * (end * .98) + up * r * .5, A + d * (end + r * 1.25) + up * r * .05, A + d * (end + r * 2.1) - up * r * .75]; V, T = ribbon(spline(np.array(C), 6), np.tile(up, (7, 1)), np.interp(np.linspace(0, 1, 7), [0, .3, 1], [.7, .62, .06]) * r, np.interp(np.linspace(0, 1, 7), [0, .3, 1], [.36, .5, .05]) * r, 7); s.m.mesh('claw', V, T, col, 'horn', b, lambda v: v.col.__imul__((1.25 - .7 * np.linspace(0, 1, len(v.x)))[:, None]), cull=None)
            else:
                q = (P - A) @ up; k = P[(((P - A) @ d) > end * .45) & (q > np.quantile(q, .75))]; c = k.mean(0) if len(k) else A + d * end * .75 + up * r; C = [c - d * r * .55, c, c + d * r * .72]; V, T = ribbon(np.array([p + up * r * h for p, h in zip(C, (-.02, .07, -.04))]), np.tile(up, (3, 1)), np.array([.42, .6, .46]) * r, np.array([.1, .16, .1]) * r, 8); s.m.mesh('nail', V, T, col, 'horn', b, cull=None)

def basis(x, up): x = unit(x); z = unit(np.asarray(up, float) - (np.asarray(up, float) @ x) * x); return np.column_stack([x, np.cross(z, x), z])
def gauntlet(m, h, col='#6c788d', mat='steel', bone=None, paint=None, step=.0135, cuff=None, knuckle=None, name='plates', trim=None, k=1.):
    """plates over the back of a hand and along every finger, sitting where the bones lie. cuff = (length, radius at the hand, radius at the arm)"""
    p = m.part(name + h.side, h=step, mat=mat, col=col, bone=bone or f'hand.{h.side}', rigid=True, paint=paint); q = {i: [h.bone(i, j) for j in (1, 2, 3)] for i in range(1, 6)}; mc = [q[i][0][0] for i in (2, 3, 4, 5)]; r = np.mean([q[i][0][3] for i in (2, 3, 4)]); W = h.wrist; mid = np.mean(mc, 0); d = unit(mid - W); side = unit(mc[3] - mc[0]); up = unit(np.cross(d, side)); up = up if up @ q[3][0][2] > 0 else -up; R = np.column_stack([side, d, np.cross(side, d)]); wide = np.linalg.norm(mc[3] - mc[0]) / 2 + r; L = np.linalg.norm(mid - W)
    if R[:, 2] @ up < 0: R[:, 0] *= -1; R[:, 2] = np.cross(R[:, 0], R[:, 1])
    with p.group(): p.ellipsoid(W + d * L * .52 + up * r * .25, (wide * 1.04, L * .62, r * 1.75 * k), R=R); p.plane(-up, W + up * r * .35, op='clip')
    with p.group(): p.ellipsoid(W + d * L * .93 + up * r * .1, (wide * 1.1, r * 1.5, r * 1.85 * k), R=R); p.plane(-up, mid + up * r * .15, op='clip')
    for i in (2, 3, 4, 5):
        A = q[i][0][0]; u = q[i][0][2]; p.ellipsoid(A + u * r * .62 * k, (r * .82, r * .86, r * .72), R=basis(q[i][0][1] - A, u)[:, [1, 0, 2]], k=.004, **(knuckle or {}))
    for i, bs in q.items():
        for j, (A, B, u, t) in enumerate(bs):
            if i == 1 and j == 0: continue
            l = np.linalg.norm(B - A); t = max(t, r * .74); c = A + (B - A) * (.52 if j < 2 else .62) + u * t * .30; bx = basis(B - A, u)
            with p.group(): p.ellipsoid(c, (l * (.56 if j < 2 else .78), t * 1.16 * k, t * 1.0 * k), R=bx); p.plane(-u, c - u * t * .22, op='clip')
    if cuff:
        L_, r1, r2 = cuff; a = W - d * .012 * h.size; b = a - unit(h.R @ [1., 0, 0] * 0 + d) * L_; y = unit(b - a); x = unit(np.cross(y, [.3, .2, 1.])); M = np.column_stack([x, y, np.cross(x, y)]); p.cone((a + b) / 2, r1, r2, L_ / 2, R=M, rnd=.006); p._add('torus', [r2, .013 * h.size, 1, 1], b, R=M, **(trim or {}))
    return p

def facets(quads):
    """separate faces with hard edges: [(a, b, c, d)] -> points, triangles"""
    V, T = [], []
    for q in quads: o = len(V); V += [np.asarray(p, float) for p in q]; T += [(o, o + 1, o + 2)] + ([(o, o + 2, o + 3)] if len(q) == 4 else [])
    return np.array(V), np.array(T)
def strips(rows):
    """a grid of points per facet: every facet is smooth along its length and hard towards its neighbours"""
    V, T = [], []
    for R in rows:
        R = np.asarray(R, float); n, k = R.shape[:2]; o = len(V); V += list(R.reshape(-1, 3))
        for i in range(n - 1):
            for j in range(k - 1): a, b, c, d = o + i * k + j, o + i * k + j + 1, o + (i + 1) * k + j + 1, o + (i + 1) * k + j; T += [(a, b, c), (a, c, d)]
    return np.array(V), np.array(T)
def blade(m, name, at, R, spine, thick, bone, col='#8d9bb2', edge='#c9d4e6', bevel=.42, fuller=0., n=26, mat='steel', paint=None, one=False, glow=None, scale=1., notch=()):
    """a ground blade. local space: y along the blade, x across, z its flat side. spine = [(y, left x, right x)] outline from the hilt to the tip, thick = half thickness at the hilt (thinner to the tip).
    bevel = share of the width that is ground to the edge, fuller = depth of the groove, one = only the right side is sharp. notch = [(y, side, depth, half length)] nicks from use"""
    P = np.asarray(spine, float); u = np.linspace(0, 1, n + 1); s = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(P[:, [0, 1]], axis=0), axis=1) + np.linalg.norm(np.diff(P[:, [0, 2]], axis=0), axis=1))]); s /= s[-1]; Y, A, B = (np.interp(np.union1d(u, s), s, P[:, i]) for i in range(3)); w = B - A; f = (Y - Y[0]) / (Y[-1] - Y[0]); t = thick * (1 - .62 * f) * np.clip(w / (w.max() * .35), .02, 1); c = (A + B) / 2
    for y, sd, d, l in notch: k = np.clip(1 - np.abs(Y - y) / l, 0, 1); A, B = (A + d * k, B) if sd < 0 else (A, B - d * k)
    pt = lambda x, z: np.stack([x, Y, z], 1); L = A + w * bevel * .5 if not one else A + w * .04; Q = B - w * bevel * (.5 if not one else 1.); rows = []
    for z in (1, -1):
        g = [pt(L, z * t), pt(L + (Q - L) * .28, z * t), pt((L + Q) / 2, z * (t - fuller * np.clip(1.2 - f * 1.5, 0, 1))), pt(Q - (Q - L) * .28, z * t), pt(Q, z * t)] if fuller else [pt(L, z * t), pt((L + Q) / 2, z * t * 1.04), pt(Q, z * t)]
        for a in ([(pt(A, 0 * t), pt(L, z * t))] if not one else [(pt(A, z * t * .8), pt(L, z * t))]) + [tuple(g)] + [(pt(Q, z * t), pt(B, 0 * t))]: q = np.stack(a, 1); rows.append(q if z > 0 else q[:, ::-1])
    if one: rows.append(np.stack([pt(A, -t * .8), pt(A, t * .8)], 1))
    V, T = strips(rows); V0 = V; X = V * scale @ np.asarray(R).T + np.asarray(at); C = np.tile(lin(col), (len(V), 1)); xx = np.interp(V[:, 1], Y, A), np.interp(V[:, 1], Y, B); d = np.minimum(np.abs(V[:, 0] - xx[1]), 9 if one else np.abs(V[:, 0] - xx[0])); C[d < 1e-4] = lin(edge)
    if np.linalg.det(np.asarray(R)) < 0: T = T[:, [0, 2, 1]]
    a, b, c_ = X[T[:, 0]], X[T[:, 1]], X[T[:, 2]]; k = np.linalg.norm(np.cross(b - a, c_ - a), axis=1) > 1e-10; T = T[k]; ctr = np.asarray(at) + (np.stack([np.interp(V0[:, 1], Y, c), V0[:, 1], 0 * V0[:, 1]], 1) * scale) @ np.asarray(R).T
    if (np.cross(X[T[:, 1]] - X[T[:, 0]], X[T[:, 2]] - X[T[:, 0]]) * (X[T].mean(1) - ctr[T].mean(1))).sum() < 0: T = T[:, [0, 2, 1]]
    def worn(v): q = .5 + .5 * np.sin(V0[:, 1] * 61 + 2.3 * np.sin(V0[:, 0] * 83)); v.col[:] *= (.84 + .26 * q)[:, None]; v.ao[:] = np.maximum(v.ao, .5); v.cur[:] = np.where(d < 1e-4, .55, 0); paint and paint(v)
    return m.mesh(name, X, T, C, mat, bone, worn, cull=None, extra=dict(lx=V0[:, 0], ly=V0[:, 1], lz=V0[:, 2]))

def earcut(P):
    """triangles of a simple polygon (anticlockwise)"""
    I, T = list(range(len(P))), []; cr = lambda a, b, c: (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])
    while len(I) > 3:
        best = None
        for k in range(len(I)):
            a, b, c = I[k - 1], I[k], I[(k + 1) % len(I)]; A, B, C = P[a], P[b], P[c]; ar = cr(A, B, C)
            if ar <= 1e-12 or any(cr(A, B, P[j]) >= -1e-12 and cr(B, C, P[j]) >= -1e-12 and cr(C, A, P[j]) >= -1e-12 for j in I if j not in (a, b, c)): continue
            q = ar / (np.sum((A - C) ** 2) + np.sum((A - B) ** 2) + np.sum((B - C) ** 2)); best = (q, k) if best is None or q > best[0] else best
        if best is None: break
        k = best[1]; T.append((I[k - 1], I[k], I[(k + 1) % len(I)])); I.pop(k)
    return T + ([tuple(I)] if len(I) == 3 else [])
def forged(m, name, outline, sharp, thick, bevel, at, R, bone, col='#8d9bb2', edge='#ccd6e6', mat='steel', scale=1., glow=None, paint=None, back=.7, mirror=False, thin=None, hollow=None):
    """a plate of steel cut from an outline (anticlockwise points) and ground sharp along the edges that `sharp` names: a set of numbers, edge i runs from point i to i + 1.
    bevel = width of the ground part, back = thickness left on blunt edges, thin(x, y) = share of the thickness kept there, glow = (colour, strength) for a hot edge. mirror=True makes it for both hands (at, R belong to the left)"""
    P = np.asarray(outline, float); n = len(P)
    if sum(P[i - 1][0] * P[i][1] - P[i][0] * P[i - 1][1] for i in range(n)) < 0: P = P[::-1]; sharp = {(n - 2 - i) % n for i in sharp}
    e = np.roll(P, -1, 0) - P; e /= np.linalg.norm(e, axis=1, keepdims=True) + 1e-12; nm = np.stack([-e[:, 1], e[:, 0]], 1); d = np.array([bevel if i in sharp else min(bevel * .22, thick * .5) for i in range(n)]); Q = np.zeros_like(P)
    for i in range(n):
        a, b = nm[i - 1], nm[i]; M = np.array([a, b]); c = np.array([a @ P[i] + d[i - 1], b @ P[i] + d[i]]); Q[i] = np.linalg.solve(M, c) if abs(np.linalg.det(M)) > .12 else P[i] + unit(a + b) * (d[i - 1] + d[i]) / 2
        if np.linalg.norm(Q[i] - P[i]) > 2.6 * max(d[i - 1], d[i]): Q[i] = P[i] + unit(Q[i] - P[i]) * 2.6 * max(d[i - 1], d[i])
    th = thin or (lambda x, y: 1.); V, T, E = [], [], []; add = lambda p, z, h: (V.append((p[0], p[1], z)), E.append(h), len(V) - 1)[2]; co = lambda i: e[i - 1] @ e[i] > np.cos(np.radians(26)) and ((i - 1) % n in sharp) == (i in sharp)
    start = next((i for i in range(n) if not co(i)), 0)
    for z in (1, -1):
        prev = None
        for k in range(n):
            i = (start + k) % n; j = (i + 1) % n; s = i in sharp; tz = lambda p: thick * th(*p) * z
            if prev is None or not co(i): a = add(P[i], 0 if s else tz(P[i]) * back, 1. * s), add(Q[i], tz(Q[i]), 0.)
            else: a = prev
            b = add(P[j], 0 if s else tz(P[j]) * back, 1. * s), add(Q[j], tz(Q[j]), 0.); T += [(a[0], b[0], b[1]), (a[0], b[1], a[1])] if z > 0 else [(a[0], b[1], b[0]), (a[0], a[1], b[1])]; prev = b
            if not s and z > 0: q = [add(P[i], -tz(P[i]) * back, 0), add(P[j], -tz(P[j]) * back, 0), add(P[j], tz(P[j]) * back, 0), add(P[i], tz(P[i]) * back, 0)]; T += [(q[0], q[1], q[2]), (q[0], q[2], q[3])]
        f = [add(q, thick * th(*q) * z, 0.) for q in Q]; T += [(f[a], f[b], f[c]) if z > 0 else (f[a], f[c], f[b]) for a, b, c in earcut(Q)]
    V, T, E = np.array(V), np.array(T), np.array(E); a, b, c = V[T[:, 0]], V[T[:, 1]], V[T[:, 2]]; T = T[np.linalg.norm(np.cross(b - a, c - a), axis=1) > 1e-11]; out = []
    for sg, bn in ((1, bone.replace('*', '.L')), (-1, bone.replace('*', '.R'))) if mirror else ((1, bone),):
        X = V * scale @ np.asarray(R).T + np.asarray(at); t = T if np.linalg.det(np.asarray(R)) > 0 else T[:, [0, 2, 1]]
        if sg < 0: X = X * [-1, 1, 1]; t = t[:, [0, 2, 1]]
        C = np.tile(lin(col), (len(V), 1)); C[E > 0] = lin(glow[0]) if glow else lin(edge)
        def worn(v): q = .5 + .5 * np.sin(V[:, 1] * 43 / scale + 2.3 * np.sin(V[:, 0] * 57 / scale)); v.col[:] *= (.84 + .26 * q)[:, None]; v.ao[:] = np.maximum(v.ao, .5); v.cur[:] = np.where(E > 0, .5, 0); v.em[:] += E * glow[1] if glow else 0; paint and paint(v)
        out.append(m.mesh(name, X, t, C, mat, bn, worn, cull=None, extra=dict(lx=V[:, 0], ly=V[:, 1], lz=V[:, 2], edge=E)))
    return out
def arc(cx, cy, r, a0, a1, n=8, ry=None): return [(cx + r * np.cos(t), cy + (ry or r) * np.sin(t)) for t in np.radians(np.linspace(a0, a1, n + 1))]
def fingerless(col, mat='leather', upto=1, edge=None):
    """a glove without finger tips: everything up to the finger joint `upto` is leather"""
    from sculpt import MAT_ID
    def g(v): k = (v.finger == 0) | (v.joint <= upto) & (v.joint > 0); v.mat[k] = MAT_ID[mat]; n = .8 + .3 * (.5 + .5 * np.sin(v.hx[k] * 230 + 2 * np.sin(v.hy[k] * 170))); v.col[k] = lin(col) * n[:, None]
    return g
def hairline(front=78.4, back=3.2, low=66.5, ears=True):
    """keep= for heads whose skull is under hair: the skin behind the hairline is left out. ears=False takes the ears off too (elves bring their own)"""
    return lambda c: ~((c[:, 1] > front) | (c[:, 2] < back) & (c[:, 1] > low)) & (ears | (np.abs(c[:, 0]) < 7.3))
