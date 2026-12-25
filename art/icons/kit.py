"""Icon kit: one small sculpture + painted light per icon. See art/icons/README.md.
View space: x right, y up, z toward the viewer; the visible square is [-1,1] x [-1,1]."""
import ctypes, os, subprocess, sys
import numpy as np, cv2
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, '..', 'kit'))
import sculpt as K
from sculpt import Part, PartRef, Node, F, I as CI, MATS, lin, rotm, spline
SRC, LIB = os.path.join(HERE, 'icon.c'), os.path.join(HERE, 'libicon.so')
if not os.path.exists(LIB) or os.path.getmtime(LIB) < os.path.getmtime(SRC):
    subprocess.check_call(['gcc', '-O3', '-march=native', '-ffast-math', '-fopenmp', '-shared', '-fPIC', '-o', LIB + '.tmp', SRC, '-lm']); os.replace(LIB + '.tmp', LIB)
L = ctypes.CDLL(LIB); fp = lambda a: a.ctypes.data_as(ctypes.POINTER(F)); ip = lambda a: a.ctypes.data_as(ctypes.POINTER(CI))
S = 256; OUT = 128; CAM = 5.0
_g = (np.arange(S) + .5) / S * 2 - 1; X, Y = np.meshgrid(_g, -_g); X = X.astype(np.float32); Y = Y.astype(np.float32); RAD = np.hypot(X, Y)
KEY = np.array([-.52, .68, .62]); KEY /= np.linalg.norm(KEY)
def C(c): return np.asarray(lin(c), np.float32)
def mix(a, b, t): return a + (b - a) * t
def ss(a, b, x): t = np.clip((x - a) / (b - a + 1e-9), 0, 1); return t * t * (3 - 2 * t)
def noise(x, y, z=0., f=1., o=4):
    P = np.empty((x.size, 3), np.float32); P[:, 0] = x.ravel(); P[:, 1] = y.ravel(); P[:, 2] = z; r = np.empty(len(P), np.float32); L.noiseMany(fp(P), len(P), F(f), o, fp(r)); return r.reshape(x.shape)
def cells(x, y, z=0., f=1.):
    P = np.empty((x.size, 3), np.float32); P[:, 0] = x.ravel(); P[:, 1] = y.ravel(); P[:, 2] = z; r = np.empty(len(P), np.float32); L.cellMany(fp(P), len(P), F(f), fp(r)); return r.reshape(x.shape)
def blur(a, s): return cv2.GaussianBlur(a, (0, 0), s)

class Obj:
    """one rigid sculpture with its own pose; shapes are the same as in art/kit (sphere box capsule cyl cone torus extrude revolve tube plane wedge group)"""
    def __init__(o, rot=(0, 0, 0), at=(0, 0, 0), scale=1.): o.pool, o.parts, o.R, o.at, o.s = [], [], rotm(rot), at, scale
    def _bone(o, b, m): return -1, -1
    def part(o, mat='steel', col='#8899aa', h=.02, em=0, **kw): p = Part(o, f'p{len(o.parts)}', h, dict(mat=mat, col=col, **kw), False, .05, None, em); o.parts.append(p); return p
    def trace(o, buf):
        nodes = [n for p in o.parts for n in p.nodes]; N = (Node * len(nodes))(*nodes); P = (PartRef * len(o.parts))(); f = 0; pool = np.asarray(o.pool or [0], np.float32)
        ax = np.arange(-2, 2.01, .08); G = np.stack(np.meshgrid(ax, ax, ax, indexing='ij'), -1).reshape(-1, 3).astype(np.float32); D = np.empty(len(G), np.float32)
        for i, p in enumerate(o.parts):
            P[i].first, P[i].count, P[i].noAO = f, len(p.nodes), 0; L.evalMany(ctypes.byref(N, f * ctypes.sizeof(Node)), len(p.nodes), fp(pool), fp(G), len(G), fp(D)); q = G[D < .15]; f += len(p.nodes)
            if not len(q): q = np.zeros((1, 3), np.float32) + 50
            for j in range(3): P[i].lo[j], P[i].hi[j] = q[:, j].min() - .09, q[:, j].max() + .09
        R = np.asarray(o.R, np.float32); Ri = np.ascontiguousarray(R.T); pt = np.empty(S * S, np.int32); pos = np.zeros((S * S, 3), np.float32); dp = np.empty(S * S, np.float32); sh = np.empty(S * S, np.float32)
        L.iconTrace(N, fp(pool), P, len(o.parts), S, F(CAM), fp(Ri), fp(np.asarray(o.at, np.float32)), F(o.s), fp(KEY.astype(np.float32)), ip(pt), fp(pos), fp(dp), fp(sh))
        for i, p in enumerate(o.parts):
            k = np.flatnonzero((pt == i) & (dp > buf['z']));
            if not len(k): continue
            v = np.ascontiguousarray(pos[k]); A = np.empty((len(k), 13), np.float32); L.shade(N, fp(pool), P, len(o.parts), i, fp(v), len(k), F(.02), F(.5), 12, fp(A))
            buf['z'][k] = dp[k]; buf['n'][k] = A[:, :3] @ R.T; buf['c'][k] = A[:, 3:6]; buf['m'][k] = A[:, 6]; buf['ao'][k] = A[:, 7]; buf['cu'][k] = A[:, 8]; buf['sh'][k] = sh[k]; buf['em'][k] = p.em or 0; buf['p'][k] = pos[k]

class Icon:
    def __init__(s, id, c1='#ffd86b', c2='#5a3a1a', bg='burst', seed=None):
        s.id, s.c1, s.c2 = id, C(c1), C(c2); s.seed = seed if seed is not None else sum(map(ord, id)) % 97; s.objs = []
        s.back = np.zeros((S, S, 3), np.float32); s.front = np.zeros((S, S, 3), np.float32); s.fa = np.zeros((S, S, 1), np.float32); s.fc = np.zeros((S, S, 3), np.float32); s.rim = s.c1; s.expo = 1.; s.background(bg)
    # ------------------------------------------------ backgrounds
    def background(s, kind):
        c1, c2, z = s.c1, s.c2, s.seed * 1.7; n = noise(X, Y, z, 1.6, 4)[..., None]; r = RAD[..., None]; g = np.exp(-(r / .72) ** 2)
        base = c2 * .16 + c2 * (.75 * g) + c1 * (.26 * np.exp(-(r / .42) ** 2)); base = base * (1 + n * .55)
        if kind == 'burst': a = np.arctan2(Y, X); base = base * (1 + .35 * noise(np.cos(a) * 3, np.sin(a) * 3, z, 1.6, 2)[..., None] * ss(.1, .7, r))
        elif kind == 'night': base = base * .6 + c2 * .1; base += (np.maximum(noise(X, Y, z + 9, 26, 1) - .62, 0) * 6)[..., None] * ss(.2, .8, r)
        elif kind == 'fire': f = ss(-.4, .8, noise(X * 1.3, Y * .7 - z, z, 2.4, 4) + .35 - (Y + 1) * .42)[..., None]; base = base * .7 + mix(c2, c1, f) * f * .55
        elif kind == 'storm': f = ss(-.1, .6, noise(X, Y * 1.6, z, 2.1, 5))[..., None]; base = base * .7 + mix(c2 * .5, c1 * .4 + .05, f) * f * .5
        elif kind == 'void': a = np.arctan2(Y, X) + 2.4 * np.log(RAD + .12); base = base * .55 + c1 * (ss(-.1, .7, noise(np.cos(a * 2), np.sin(a * 2), RAD.mean() + z, 1.4, 3) * 1.4)[..., None] * .35 * ss(.05, .6, r) * (1 - ss(.7, 1.3, r)))
        elif kind == 'stone': e = ss(0, .1, cells(X, Y, z, 2.2))[..., None]; base = base * (.45 + .6 * e)
        elif kind == 'sky': base = base + mix(c2 * .3, c1 * .35, ss(-1, 1, Y)[..., None]) * .6
        s.bg = np.maximum(base, 0)
    # ------------------------------------------------ sculptures
    def obj(s, rot=(0, 0, 0), at=(0, 0, 0), scale=1.): o = Obj(rot, at, scale); s.objs.append(o); return o
    # ------------------------------------------------ painted light. on='back' (behind the sculpture) or 'front'
    def _add(s, v, on): a = getattr(s, on); a += np.asarray(v, np.float32)
    def _col(s, col): return s.c1 if col is None else C(col)
    def glow(s, x=0, y=0, r=.5, col=None, amp=1., on='back', sx=1, sy=1): s._add(s._col(col) * (amp * np.exp(-((X - x) / sx) ** 2 / r ** 2 - ((Y - y) / sy) ** 2 / r ** 2))[..., None], on)
    def stroke(s, pts, w=.04, col=None, amp=1.2, core=.55, on='front', curve=True, taper=(0, 0), soft=1.):
        """glowing brush line through (x,y[,w]) points; taper=(start,end) shares of the width at the tips"""
        P = np.array([[*p[:2], (p[2] if len(p) > 2 else 1.)] for p in pts], float); P = spline(P, max(8, 7 * (len(P) - 1))) if curve and len(P) > 2 else P; n = len(P)
        if n == 2: P = spline(P, 6); n = len(P)
        u = np.linspace(0, 1, n); P[:, 2] *= w * np.minimum(1, np.minimum(taper[0] + u * 3, taper[1] + (1 - u) * 3)); best = np.zeros((S, S), np.float32)
        for a, b in zip(P[:-1], P[1:]):
            ex, ey = b[0] - a[0], b[1] - a[1]; t = np.clip(((X - a[0]) * ex + (Y - a[1]) * ey) / (ex * ex + ey * ey + 1e-9), 0, 1); d = np.hypot(X - a[0] - ex * t, Y - a[1] - ey * t); ww = np.maximum(a[2] + (b[2] - a[2]) * t, 1e-3); best = np.maximum(best, np.exp(-(d / ww) ** 2 * .5 / soft) * np.minimum(1, ww / .006))
        c = s._col(col); s._add((c * best[..., None] + (best[..., None] ** 6) * core * (c * .4 + .6)) * amp, on)
    def slash(s, x=0, y=0, r=.75, a0=200, a1=20, w=.22, col=None, amp=1.6, on='front', squash=1, tilt=0, seed=0):
        """crescent sweep from angle a0 to a1 (degrees, counter-clockwise positive); bright leading end at a1"""
        t = np.radians(tilt); px, py = X - x, Y - y; ux, uy = px * np.cos(t) + py * np.sin(t), (-px * np.sin(t) + py * np.cos(t)) / squash; R = np.hypot(ux, uy); A = np.degrees(np.arctan2(uy, ux)); sg = 1 if a1 > a0 else -1; k = ((A - a0) * sg) % 360 / abs(a1 - a0)
        m = (k <= 1) * k ** 1.3 * ss(1.0, .93, k); ww = w * (.25 + .75 * np.sin(np.clip(k, 0, 1) * np.pi * .8 + .3)); q = (r - R) / ww; prof = np.where(q < 0, np.exp(-(q * 7) ** 2), np.exp(-q * 2.1) * ss(1.7, .4, q)); st = .65 + .6 * noise(R * 9, k * 1.2, seed + s.seed, 1.6, 3)
        v = m * prof * np.clip(st, 0, 1.6); c = s._col(col); s._add((c * v[..., None] + (v ** 3)[..., None] * .8) * amp, on)
    def ring(s, x=0, y=0, r=.6, w=.03, col=None, amp=1., on='back', squash=1, tilt=0, arc=None, core=.4):
        t = np.radians(tilt); px, py = X - x, Y - y; ux, uy = px * np.cos(t) + py * np.sin(t), (-px * np.sin(t) + py * np.cos(t)) / squash; d = np.hypot(ux, uy) - r; v = np.exp(-(d / w) ** 2)
        if arc: k = (np.degrees(np.arctan2(uy, ux)) - arc[0]) % 360 / ((arc[1] - arc[0]) % 360 or 360); v = v * (k < 1) * np.sin(np.clip(k, 0, 1) * np.pi) ** .6
        c = s._col(col); s._add((c * v[..., None] + (v ** 5)[..., None] * core) * amp, on)
    def rays(s, x=0, y=0, n=14, r0=.1, r1=1.2, col=None, amp=.7, on='back', width=.5, seed=0):
        a = np.arctan2(Y - y, X - x); d = np.hypot(X - x, Y - y); q = a / (2 * np.pi) * n; i = np.floor(q); f = np.abs(q - i - .5) * 2; h = np.sin(i * 127.1 + s.seed + seed * 7.7) * 43758.5; h = h - np.floor(h); v = ss(width, 0, f) * (.35 + .65 * h) * ss(r0 * .6, r0 * 1.6, d) * np.maximum(0, 1 - d / (r1 * (.6 + .4 * h))) ** 1.4; s._add(s._col(col) * (v * amp)[..., None], on)
    def bolt(s, x0, y0, x1, y1, w=.035, col=None, amp=1.6, jag=.16, branches=3, on='front', seed=0):
        g = np.random.default_rng(s.seed * 31 + seed)
        def mk(a, b, j, lv):
            P = [np.array(a, float), np.array(b, float)]
            for _ in range(lv):
                Q = [P[0]]
                for u, v in zip(P[:-1], P[1:]): d = v - u; nrm = np.array([-d[1], d[0]]); Q += [(u + v) / 2 + nrm * g.uniform(-j, j) * 1.6, v]
                P = Q
            return P
        M = mk((x0, y0), (x1, y1), jag, 4); s.stroke([(*p, 1) for p in M], w, col, amp, 1., on, False, (.6, .15)); s.stroke([(*p, 1) for p in M], w * 3.2, col, amp * .3, 0, on, False)
        for _ in range(branches): i = g.integers(2, len(M) - 4); d = (M[-1] - M[0]); a = g.uniform(.4, .9) * g.choice([-1, 1]); q = np.array([d[0] * np.cos(a) - d[1] * np.sin(a), d[0] * np.sin(a) + d[1] * np.cos(a)]) * g.uniform(.2, .4); s.stroke([(*p, 1) for p in mk(M[i], M[i] + q, jag, 3)], w * .55, col, amp * .8, .8, on, False, (.6, 0))
    def flame(s, x=0, y=-.8, w=.5, h=1.4, cols=('#fff0b0', '#ff9a2b', '#d8330e'), amp=1.3, on='back', seed=0, lean=0, tongues=3):
        z = s.seed + seed * 3.3; v = (Y - y) / h; u = (X - x - lean * np.maximum(v, 0) ** 1.5) / w; u = u + noise(X * 1.2, Y * 1.1 - z, z, 2.6, 3) * .75 * np.clip(v, 0, 1); f = np.zeros_like(X)
        for i in range(tongues): o = (i - (tongues - 1) / 2) / max(1, tongues) * 1.3; hh = 1 - abs(o) * .55; vv = v / hh; wd = .62 * np.clip(vv + .12, 0, 1) ** .45 * np.clip(1 - vv, 0, 1) ** .8 * (1.2 if tongues > 1 else 1.5); f = np.maximum(f, np.clip(1 - np.abs(u - o) / (wd + 1e-3), 0, 1) * (vv > -.12) * (vv < 1))
        a, b, c = map(C, cols); f = f[..., None]; k = np.clip(f * 1.5 - np.clip(v, 0, 1)[..., None] * .35, 0, 1); s._add(mix(mix(c, b, ss(.1, .5, k)), a, ss(.5, .95, k)) * ss(0, .3, f) * (.35 + 1.0 * k) * amp, on)
    def sparks(s, n=14, x=0, y=0, r0=.3, r1=.95, col=None, size=.022, amp=1.4, on='front', streak=2.2, seed=0):
        g = np.random.default_rng(s.seed * 17 + seed); c = s._col(col); v = np.zeros((S, S), np.float32)
        for _ in range(n): a = g.uniform(0, 2 * np.pi); d = g.uniform(r0, r1); px, py = x + np.cos(a) * d, y + np.sin(a) * d; z = size * g.uniform(.5, 1.4); ux = (X - px) * np.cos(a) + (Y - py) * np.sin(a); uy = -(X - px) * np.sin(a) + (Y - py) * np.cos(a); v = np.maximum(v, np.exp(-(ux / (z * streak)) ** 2 - (uy / z) ** 2) * g.uniform(.5, 1))
        s._add((c * v[..., None] + (v ** 3)[..., None] * .7) * amp, on)
    def smoke(s, x=0, y=0, r=.6, col='#555560', a=.7, seed=0, sx=1, sy=1, f=2.2):
        """opaque-ish cloud over the sculpture"""
        z = s.seed + seed * 5.1; d = np.hypot((X - x) / sx, (Y - y) / sy) / r; n = noise(X, Y, z, f, 5); al = (a * ss(1.05, .25, d - n * .75))[..., None]; lit = C(col) * (.55 + .9 * ss(-.5, .7, n + (Y - y) * .5))[..., None]; s.fc = s.fc * (1 - al) + lit * al; s.fa = s.fa * (1 - al) + al
    def swirl(s, x=0, y=0, r=.8, arms=3, turns=1.2, col=None, amp=.9, on='back', squash=1, seed=0, w=.45, sg=1):
        px, py = X - x, (Y - y) / squash; d = np.hypot(px, py); a = np.arctan2(py, px) * sg + turns * 2 * np.pi * (d / r) ** .7 + seed; v = ss(1 - w, 1, np.cos(a * arms) * .5 + .5 + .25 * noise(X, Y, s.seed + seed, 5, 3)) * ss(1, .55, d / r) * ss(0, .22, d / r); s._add(s._col(col) * (v * amp)[..., None], on)
    def stars(s, n=6, r=.9, col='#ffffff', size=.09, amp=1.3, on='back', seed=0):
        g = np.random.default_rng(s.seed * 13 + seed)
        for _ in range(n): s.star(*(g.uniform(-r, r, 2)), size * g.uniform(.5, 1.2), col, amp, on)
    def star(s, x, y, size=.15, col=None, amp=1.6, on='front'):
        a, b = np.abs(X - x) / size, np.abs(Y - y) / size; v = np.exp(-(a * a + b * b) * 9) + np.exp(-a * 2.2 - b * 22) + np.exp(-b * 2.2 - a * 22); c = s._col(col); s._add((c * v[..., None] + (np.clip(v, 0, 1) ** 3)[..., None] * .6) * amp, on)
    # ------------------------------------------------ develop
    def render(s, out=OUT):
        q = S * S; b = dict(z=np.full(q, -1e9, np.float32), n=np.zeros((q, 3), np.float32), c=np.zeros((q, 3), np.float32), m=np.zeros(q, np.int32), ao=np.ones(q, np.float32), cu=np.zeros(q, np.float32), sh=np.ones(q, np.float32), em=np.zeros(q, np.float32), p=np.zeros((q, 3), np.float32))
        for o in s.objs: o.trace(b)
        img = s.bg + s.back; hit = b['z'] > -1e8
        if hit.any():
            k = np.flatnonzero(hit); mt = {f: np.array([m[f] for m in MATS], np.float32)[b['m'][k]] for f in ('rough', 'metal', 'em', 'det', 'wear', 'rim')}; n = b['n'][k]; pv = b['p'][k]
            gr = np.empty((len(k), 3), np.float32); t = np.empty(len(k), np.float32)
            for j in range(3): L.noiseMany(fp(np.ascontiguousarray(pv + j * 3.7, np.float32)), len(k), F(9.), 3, fp(t)); gr[:, j] = t
            n = n + gr * (.2 * mt['det'])[:, None]; n /= np.linalg.norm(n, axis=1, keepdims=True); cu = b['cu'][k]; alb = b['c'][k] * (1 + gr[:, :1] * .5 * mt['det'][:, None])
            alb = mix(alb, np.minimum(alb * 1.9 + .06, 1), (np.clip(cu * 1.6, 0, 1) * mt['wear'])[:, None]) * (1 - .55 * np.clip(-cu * 1.4, 0, 1))[:, None]
            ao = b['ao'][k]; sh = b['sh'][k]; ro = np.clip(mt['rough'] + gr[:, 1] * .22 * mt['det'], .08, 1); me = mt['metal'][:, None]; nv = np.clip(n[:, 2], .02, 1)
            f0 = .04 * (1 - me) + alb * me; h = KEY + np.array([0, 0, 1]); h /= np.linalg.norm(h); nl = np.clip(n @ KEY, 0, 1) * sh; nh = np.clip(n @ h, 0, 1); a2 = ro ** 4; D = a2 / (np.pi * ((nh * nh) * (a2 - 1) + 1) ** 2 + 1e-6); sp = f0 * (np.minimum(D, 9) * nl * .42)[:, None]
            wrap = np.clip(n @ KEY * .5 + .5, 0, 1) ** 1.6; up = n[:, 1] * .5 + .5; amb = mix(s.c2 * .55 + .03, np.array([.52, .56, .68]), up[:, None]) * (ao ** 1.2)[:, None]
            dif = alb * (1 - me) * (np.array([1., .93, .82]) * (1.55 * nl + .22 * wrap)[:, None] + amb * .95)
            r = 2 * n[:, 2:3] * n - np.array([0, 0, 1.]); ry = r[:, 1]; env = mix(np.array([.05, .045, .05]) + s.c2 * .35, np.array([.86, .92, 1.08]), ss(-.05, .5, ry)[:, None]) + np.array([1.5, 1.35, 1.1]) * (np.exp(-((r @ KEY - 1) * 7) ** 2) * 1.6)[:, None] + s.c1 * (.55 * ss(-.2, -.9, ry))[:, None]; fr = (1 - nv) ** 5
            refl = env * (f0 + (1 - f0) * fr[:, None] * .6) * (1 - .55 * ro)[:, None] * (ao * .75 + .25)[:, None]
            rl = np.clip(n @ np.array([.78, .1, -.35]) + .28, 0, 1) * (1 - nv) ** 1.6; rl2 = np.clip(n @ np.array([-.7, -.55, -.2]) + .1, 0, 1) * (1 - nv) ** 2; rim = s.rim * (rl * 3.2 * (.45 + mt['rim']))[:, None] + s.c2 * (rl2 * 2.2)[:, None]
            col = dif + sp + refl + rim * (.4 + .6 * ao)[:, None] + b['c'][k] * (mt['em'] * 1.15 + b['em'][k])[:, None]; oc = np.zeros((q, 3), np.float32); oc[k] = col; oc = oc.reshape(S, S, 3); al = hit.reshape(S, S).astype(np.float32); dk = blur(np.roll(np.roll(al, 7, 0), 4, 1), 9); ol = blur(al, 2.6); img = img * (1 - .74 * dk - .5 * ol * (1 - dk))[..., None]; img = np.where(al[..., None] > 0, oc, img)
        if s.fa.any(): img = img * (1 - s.fa) + s.fc
        img = img + s.front; hot = np.maximum(img - .95, 0); img = img + blur(hot, 4) * .4 + blur(hot, 15) * .38 + blur(img, 24) * .05
        img = cv2.resize(img.astype(np.float32), (out, out), interpolation=cv2.INTER_AREA) * (.92 * s.expo); vg = cv2.resize(ss(1.55, .72, RAD * .92 + np.maximum(np.abs(X), np.abs(Y)) * .35), (out, out), interpolation=cv2.INTER_AREA)[..., None]; img = img * (.35 + .65 * vg)
        img = img * (2.51 * img + .03) / (img * (2.43 * img + .59) + .14); img = np.clip(img, 0, 1); lum = img @ np.array([.3, .59, .11]); img = np.clip(lum[..., None] + (img - lum[..., None]) * 1.18, 0, 1); img = np.where(img <= .0031308, img * 12.92, 1.055 * img ** (1 / 2.4) - .055)
        return (np.clip(img, 0, 1) * 255 + .5).astype(np.uint8)

REG = {}
def icon(id, c1, c2, bg='burst', seed=None):
    """@icon('id', light colour, dark colour, background) def f(I): ..."""
    def deco(fn): REG[id] = lambda: _mk(fn, id, c1, c2, bg, seed); return fn
    return deco
def _mk(fn, *a): i = Icon(*a); fn(i); return i
