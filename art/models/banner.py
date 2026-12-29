"""Banner Wraith - a general who never got the order to stop. Moustache, medals and arrows (all in the back) carried over from life."""
from sculpt import *
from extra import nz, unit, hug
from human import Head, Hand, forged, ribbon
from ogre import slim, mill, lathe, horn, put, facing, outward, tint
from revenant import lamp

GHOST, FADE, STEEL, GOLD, HIDE, WOOD, BONE = '#1f7078', '#050d18', '#a9b6cc', '#dcae4a', '#d9c79c', '#64462f', '#d8cba6'
P = -.66  # the standard's x in the bind pose


def dark(v, c='#082431', a=1.4): tint(v, np.clip(.68 - v.ao, 0, .7) * a, c)
def gilt(v): v.col[:] *= (.74 + .46 * nz(v, 14, 2))[:, None]; dark(v, '#3a2412'); tint(v, np.clip(-v.nrm[:, 1] * .6, 0, .5), '#7a4a1c')
def loop(f, n): return np.array([f(a) for a in np.linspace(0, 2 * np.pi, n + 1)])


def standard(m):
    """a ship's worth of cloth: one sheet cut along the outline of its crown, so that the edges stay sharp. It hangs on nine bones, three across and three down"""
    from scipy.spatial import Delaunay
    inside = lambda q, poly: np.logical_xor.reduce([((b[1] > q[:, 1]) != (a[1] > q[:, 1])) & (q[:, 0] < (a[0] - b[0]) * (q[:, 1] - b[1]) / (a[1] - b[1] + 1e-12) + b[0]) for a, b in zip(poly, np.roll(poly, 1, 0))]); ring = lambda x, y, r, n=9, e=1., t=0.: [(x + r * np.cos(a + t), y + r * e * np.sin(a + t)) for a in np.arange(n) * 2 * np.pi / n]
    def dense(poly, st, closed=True): p = np.asarray(poly, float); q = np.vstack([p, p[:1]]) if closed else p; return np.vstack([a + (b - a) * np.linspace(0, 1, max(1, int(np.ceil(np.linalg.norm(b - a) / st))), endpoint=False)[:, None] for a, b in zip(q, q[1:])] + ([] if closed else [q[-1:]]))
    edge = [(-.70, 3.33), (.70, 3.33), (.715, 2.9), (.695, 2.55), (.72, 2.2), (.66, 2.06), (.71, 1.88), (.56, 2.0), (.47, 1.62), (.36, 1.93), (.22, 1.76), (.13, 1.48), (.02, 1.84), (-.1, 1.66), (-.19, 1.4), (-.31, 1.8), (-.42, 1.65), (-.52, 1.96), (-.66, 1.74), (-.64, 2.2), (-.715, 2.55), (-.69, 2.95)]
    crown = [[(-.40, 2.335), (.40, 2.335), (.40, 2.425), (-.40, 2.425)], [(-.40, 2.475), (.40, 2.475), (.435, 2.63), (.345, 2.72), (.315, 2.655), (.275, 2.76), (.24, 2.68), (.205, 2.72), (.14, 2.6), (.0, 3.0), (-.14, 2.6), (-.285, 2.94), (-.445, 2.63)], ring(0, 3.045, .042), ring(-.297, 2.99, .038), [(.36, 2.83), (.43, 2.87), (.375, 2.985)]]; holes = [ring(.30, 2.1, .062, 8, 1.6, .2), ring(-.34, 2.02, .036, 7, 1.5, .5)]
    zone = lambda q: np.where(q[:, 1] > 3.215, 3, np.where(np.any([inside(q, np.array(c)) for c in crown], 0), 2, np.where((np.abs(q[:, 0]) > .56) & (np.abs(q[:, 0]) < .635), 1, 0)))
    fix = [dense(edge, .085)] + [dense(c, .07) for c in crown + holes] + [dense([(s * x, 3.215), (s * x, 1.4)], .1, False) for x in (.56, .635) for s in (1, -1)] + [dense([(-.7, y), (.7, y)], .1, False) for y in (3.215, 2.82, 2.3)]; Q = np.vstack(fix); ok = inside(Q * .9999 + [0, .0002], np.array(edge)) | (np.arange(len(Q)) < len(fix[0])); Q = Q[ok]
    gx, gy = np.meshgrid(np.arange(-.68, .69, .105), np.arange(1.45, 3.3, .115)); gx = gx + .05 * (np.arange(len(gx)) % 2)[:, None]
    for p in np.column_stack([gx.ravel(), gy.ravel()]):
        if np.min(np.hypot(*(Q - p).T)) > .056 and inside(p[None], np.array(edge))[0]: Q = np.vstack([Q, p])
    keep = [];                                                                                # one point where several lines meet
    for i, p in enumerate(Q):
        if not keep or np.min(np.hypot(*(Q[keep] - p).T)) > .012: keep.append(i)
    Q = Q[keep]; T = Delaunay(Q).simplices; c = Q[T].mean(1); T = T[inside(c, np.array(edge)) & ~np.any([inside(c, np.array(h)) for h in holes], 0)]; a, b, d = Q[T[:, 0]], Q[T[:, 1]], Q[T[:, 2]]; ar = (b[:, 0] - a[:, 0]) * (d[:, 1] - a[:, 1]) - (b[:, 1] - a[:, 1]) * (d[:, 0] - a[:, 0]); T = np.where((ar > 0)[:, None], T, T[:, [0, 2, 1]])[np.abs(ar) > 1e-6]; z = zone(Q[T].mean(1))
    x, y = Q.T; A = np.interp(y, [1.4, 2.3, 3.33], [.036, .012, .004]); fold = np.sin(x * 10.5 + .9 * np.sin(y * 2.3) + .6); Z = np.maximum(.284 + A * fold, .259); col = np.array([.2, .2, .2])
    V, F, C, U = [], [], [], []; ids = {}
    def pt(i, sd, k):
        if (i, sd, k) not in ids:
            ids[(i, sd, k)] = len(V); V.append((P + x[i], y[i], Z[i] + .011 * sd)); g = .5 + .5 * np.clip((y[i] - 1.6) / 1.6, 0, 1); f = (.86 + .16 * fold[i] * sd) * g; C.append({0: lin('#7c7c7c') * f, 1: lin('#7c7c7c') * f * .15 + .85 * (.8 + .2 * g), 2: np.ones(3) * (.86 + .14 * g), 3: lin('#7c7c7c') * f * .3 + .7 * lin('#2a2a2a')}[k]); U.append(i)
        return ids[(i, sd, k)]
    for t, k in zip(T, z): F += [[pt(i, 1, k) for i in t], [pt(i, -1, k) for i in t[::-1]]]
    n = {}
    for t, k in zip(T, z):
        for i, j in ((t[0], t[1]), (t[1], t[2]), (t[2], t[0])): n.setdefault((min(i, j), max(i, j)), []).append((i, j, k))
    for e in n.values():
        if len(e) == 1: i, j, k = e[0]; F += [[pt(i, 1, k), pt(i, -1, k), pt(j, 1, k)], [pt(j, 1, k), pt(i, -1, k), pt(j, -1, k)]]
    u = np.array(U); cx = np.clip((x[u] + .44) / .44, 0, 1.9999); ci = cx.astype(int); r = np.where(y[u] > 2.82, 1, np.where(y[u] > 2.3, 2, 3)); bn = lambda c_: np.array([m.bi[f'flag{"ABC"[q]}{w}'] for q, w in zip(c_, r)]); m.mesh('flag', np.array(V), np.array(F), np.array(C), 'team', (bn(ci), bn(ci + 1), cx - ci), lambda v: (v.ao.__setitem__(slice(None), np.maximum(v.ao, .55))), cull=None)


def make():
    B = {
        'root': (None, (0, 0, 0)), 'hips': ('root', (0, 1.02, 0)), 'spine': ('hips', (0, 1.14, 0)), 'chest': ('spine', (0, 1.32, 0)), 'armour': ('chest', (0, 1.32, 0)), 'neck': ('chest', (0, 1.62, .0)), 'head': ('neck', (0, 1.7, .03)),
        'clav*': ('chest', (.1, 1.56, 0)), 'armU*': ('clav*', (.32, 1.54, -.01)), 'armL*': ('armU*', (.49, 1.27, .02)), 'hand*': ('armL*', (.62, 1.02, .13)), 'stick': ('hand.L', (.64, .96, .2)),
        'pole': ('hand.R', (P, .95, .2)), 'drum': ('hips', (.36, 1.02, .16)),
        'tail1': ('hips', (0, .92, -.02)), 'tail2': ('tail1', (0, .64, -.1)), 'tail3': ('tail2', (0, .4, -.24)), 'tail4': ('tail3', (0, .24, -.42)), 'wisp*': ('hips', (.17, .84, .02)), 'wispB*': ('wisp*', (.22, .52, -.03)), 'wispF': ('hips', (0, .8, .14)),
    }
    for c, x in (('A', -.44), ('B', 0), ('C', .44)): B[f'flag{c}1'] = ('pole', (P + x, 3.3, .27)); B[f'flag{c}2'] = (f'flag{c}1', (P + x, 2.82, .27)); B[f'flag{c}3'] = (f'flag{c}2', (P + x, 2.3, .27))
    m = Model('banner', B, 2.1, bounds=((-1.6, -.1, -1.0), (1.1, 3.9, .9)), info={'tip': {'pole': [P, 3.6, .2]}, 'cast': [P, 3.3, .2, 'pole']}); M = dict(mirror=True)

    # ---------------------------------------------------------------- the ghost: a heavy greatcoat, bright on its folds, gone by the ground
    def spirit(v): k = np.clip((1.04 - v.y) / .72, 0, 1); v.col[:] *= (.8 + .36 * nz(v, 5))[:, None]; dark(v, '#06202c'); tint(v, np.clip(-v.cur * 1.8, 0, .7), '#08293a'); tint(v, np.clip(v.cur * 1.7, 0, .6) * (1 - k), '#66d8ca'); tint(v, k ** .75 * .75, '#12465e'); tint(v, np.clip(k * 1.5 - .5, 0, 1), FADE)
    g = m.part('ghost', h=.019, mat='ghost', col=GHOST, k=.045, paint=spirit); Tl = spline(np.array([(0, 1.16, 0, .2), (0, .88, -.02, .25), (0, .62, -.1, .21), (0, .42, -.23, .15), (0, .27, -.4, .095), (.03, .2, -.62, .03)]), 20); g.tube([tuple(q) for q in Tl[::4]], bone='tail1', n=20, k=.05)
    for i, (y, z, r_) in enumerate(((.62, -.1, .21), (.4, -.25, .145), (.25, -.45, .09))): g.sphere((0, y, z), r_, bone=f'tail{i + 2}', k=.1)
    for a in (-152, -108, -66, -24, 24, 66, 108, 152):                                       # folds from the belt down
        q = []
        for i in (0, 4, 8, 12, 16, 19): t = unit(np.gradient(Tl[:, :3], axis=0)[i]); f = unit(np.cross([1., 0, 0], t)); f = f if f[2] > 0 or abs(f[2]) < .2 and f[1] < 0 else -f; q.append((*(Tl[i, :3] + Tl[i, 3] * .98 * (np.sin(np.radians(a)) * np.array([1., 0, 0]) + np.cos(np.radians(a)) * f)), np.interp(i, [0, 4, 12, 19], [.022, .044, .036, .008])))
        g.tube(q, n=16, k=.028, bone=None)
    g.tube([(.15, .95, .02, .14), (.21, .7, .0, .115), (.23, .48, -.05, .075)], bone='wisp*', n=8, **M); g.tube([(.23, .48, -.05, .075), (.22, .32, -.12, .045), (.17, .17, -.2, .006)], bone='wispB*', n=9, **M); g.tube([(0, .9, .1, .15), (-.03, .62, .15, .1), (.02, .4, .13, .052), (.06, .23, .07, .006)], bone='wispF', n=10)
    g.tube([(.13, .62, .1, .05), (.17, .42, .1, .034), (.15, .27, .05, .005)], bone='wispB.L', n=8); g.tube([(-.13, .6, .09, .05), (-.18, .38, .07, .032), (-.21, .22, .0, .005)], bone='wispB.R', n=8); g.tube([(.12, .36, -.33, .05), (.17, .24, -.44, .03), (.24, .19, -.56, .005)], bone='tail4', n=8); g.tube([(-.11, .33, -.36, .05), (-.17, .23, -.5, .028), (-.19, .22, -.63, .005)], bone='tail4', n=8)

    def cloak(v): up = v.nrm[:, 1]; v.col[:] *= (.82 + .32 * nz(v, 7))[:, None]; tint(v, np.clip(.5 - up, 0, 1) * .55, '#0d4653'); dark(v, '#062a35', 1.6); tint(v, np.clip(-v.cur * 2, 0, .8), '#08313e'); tint(v, np.clip(v.cur * 1.6 - .05, 0, .55), '#4fbfb4'); tint(v, np.clip(-up * .8, 0, .7), '#08283a')
    c = m.part('cloak', h=.0155, mat='ghost', col='#1f7278', k=.03, paint=cloak)
    with c.group(k=.02):                                                                      # a short cape over the shoulders, cut in scallops
        c.ellipsoid((0, 1.585, -.035), (.375, .175, .262), bone='chest')
        for a in range(-162, 180, 36): s_, c_ = np.sin(np.radians(a)), np.cos(np.radians(a)); c.tube([(.10 * s_, 1.735, -.03 + .08 * c_, .014), (.25 * s_, 1.70, -.035 + .175 * c_, .026), (.352 * s_, 1.61, -.035 + .246 * c_, .032), (.378 * s_, 1.50, -.035 + .268 * c_, .030)], bone=None, n=9, k=.02)
        c.ellipsoid((0, 1.53, -.03), (.348, .185, .235), op='sub', bone=None, k=.004); c.plane((0, -1, 0), (0, 1.505, 0), op='clip', bone=None, k=.004)
        for a in range(-144, 180, 36): c.sphere((.385 * np.sin(np.radians(a)), 1.485, -.035 + .272 * np.cos(np.radians(a))), .05, op='sub', bone=None, k=.006)
    c.capsule((.32, 1.54, -.01), (.49, 1.27, .02), .106, .088, bone='armU*', **M); d_ = unit((.13, -.25, .11)); w_ = np.array([.62, 1.02, .13])
    with c.group(k=.03): c.tube([(.485, 1.28, .02, .086), (.535, 1.18, .062, .090), (.60, 1.055, .115, .112), (.62, 1.02, .13, .118)], bone='armL*', n=9, disp=('lump', .006, 14), **M); c.capsule(tuple(w_ - d_ * .045), tuple(w_ + d_ * .1), .078, .115, op='sub', bone=None, k=.004, **M); c.plane(tuple(d_), tuple(w_ - d_ * .022), op='clip', bone=None, k=.004, **M)
    c.tube([(.24 * np.sin(a), 1.655 + .035 * np.cos(a + np.pi), .0 + .205 * np.cos(a), .05) for a in np.radians(np.arange(0, 361, 45))], bone='neck', n=24, k=.03)   # the collar of the hood
    Y = np.column_stack([unit(np.cross(d_, [0, 0, 1.])), d_, np.cross(unit(np.cross(d_, [0, 0, 1.])), d_)]); put(m, 'braid', lathe([(.104, -.016), (.121, -.011, 1), (.121, .011, 1), (.104, .016)], 14), w_ - d_ * .035, Y, 'armL*', GOLD, 'gold', gilt, .2, mirror=True)

    h = m.part('hood', h=.0125, mat='ghost', col='#1f7278', k=.03, bone='head', paint=lambda v: (cloak(v), tint(v, np.clip(1.3 - (((v.x / .152) ** 2 + ((v.y - 1.862) / .212) ** 2 + ((v.z - .115) / .212) ** 2) - .95) * 14, 0, 1) * (v.z < .235), '#04141b')))
    with h.group():
        h.ellipsoid((0, 1.875, .01), (.213, .245, .222)); h.tube([(0, 2.03, -.02, .12), (0, 2.12, -.13, .078), (0, 2.09, -.27, .036), (.015, 1.99, -.35, .008)], k=.05, n=14)
        arch = [(.135, 1.64, .165), (.168, 1.76, .216), (.152, 1.92, .244), (.088, 2.035, .25), (0, 2.08, .246)]; h.tube([(-x, y, z, .029) for x, y, z in arch] + [(x, y, z, .029) for x, y, z in arch[-2::-1]], k=.035, n=30)
        for pts in ([(.17, 1.84, .19, .006), (.224, 1.88, .02, .020), (.15, 1.97, -.15, .018), (.02, 2.06, -.29, .006)], [(.10, 2.03, .22, .006), (.13, 2.09, .02, .018), (.06, 2.13, -.12, .012)], [(.18, 1.70, .13, .008), (.222, 1.73, -.03, .022), (.14, 1.80, -.2, .02), (.02, 1.90, -.24, .008)]): h.tube(pts, n=12, k=.022, **M)
        h.ellipsoid((0, 1.862, .115), (.15, .21, .21), op='sub', k=.012)
    f = m.part('void', h=.04, mat='void', col='#04090d', bone='head'); f.ellipsoid((0, 1.85, -.035), (.15, .19, .10))

    # ---------------------------------------------------------------- the old man in the dark of the hood: a nose, two brows, and a look that still expects an answer
    HC, HK = np.array([0, 1.866, .022]), 1.36
    def frown(V, b):
        V = V.copy(); x, y, z = np.abs(b[:, 0]), b[:, 1], b[:, 2]; fr = np.clip((z - 4) / 5, 0, 1); g_ = lambda cx, cy, rx, ry: np.exp(-(((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2)); V[:, 2] += fr * (.13 * g_(2.4, 75, 2.6, .95) + .22 * g_(0, 69.3, 1.6, 1.3)); V[:, 0] *= 1 + .4 * fr * g_(0, 69.2, 2.0, 1.1); V[:, 1] -= fr * .06 * g_(1.4, 74.7, 1.6, 1.); return V
    def pale(v):
        g_ = lambda cx, cy, rx, ry: np.exp(-(((np.abs(v.bx) - cx) / rx) ** 2 + ((v.by - cy) / ry) ** 2)) * (v.bz > 5); tint(v, .9 * g_(3.0, 72.9, 1.9, 1.3), '#041820'); tint(v, .7 * g_(0, 69.1, 1.5, 1.2) + .35 * g_(4.4, 70, 1.6, 1.2), '#58b9ae'); tint(v, (v.by - 75.5) / 3.5, '#061c25'); tint(v, (np.abs(v.bx) - 5) / 2, '#061c25'); k = np.clip(1.3 - np.abs(v.eyes - 1.15) / .16, 0, 1) * (v.bz > 9.5); tint(v, k * .7, '#3fc0b0'); v.em[:] += k * .5 + .10; v.ao[:] = np.maximum(v.ao, .35)
    hd = Head(m, HC, HK, {'male': 1, 'old': .8, 'weight': 1, 'muscle': .4, 'nose-volume-incr': .8, 'nose-flaring-incr': .7, 'nose-hump-incr': .5, 'cheek-volume-incr': .5, 'eye-scale-incr': 1, 'x-eye-left-opened-up': .8, 'x-eye-right-opened-up': .8, 'eyebrows-angle-down': .7, 'eye-bag-incr': .7}, skin='#247882', lip='#0c3a44', blush='#3fa39c', shade='#07262f', liner=.8, warp=frown, paint=pale, noeyes=True, neck=False, keep=lambda q: (q[:, 2] > 4) & (q[:, 1] < 78.5) & (q[:, 1] > 65.5) & (np.abs(q[:, 0]) < 6.8))
    slim(hd.face, 760); lamp(m, hd, ('#eafffa', '#b8fff2', '#2fa394'))
    def combed(v): v.col[:] *= (.70 + .5 * nz(v, 40))[:, None]; dark(v, '#3c6a72', 1.6); tint(v, np.clip(-v.cur * 1.6, 0, .7), '#4f8288'); tint(v, np.clip(v.cur * 1.3, 0, .5), '#f0fbf6'); tint(v, np.clip((1.56 - v.y) * 5, 0, .4), '#9fd6cc')
    mo = m.part('moustache', h=.009, mat='fur', col='#c9ddd6', bone='head', k=.009, disp=('strands', .0036, 38), paint=combed)
    for pts in ([(.008, 1.796, .206, .022), (.058, 1.79, .236, .040), (.125, 1.74, .245, .041), (.166, 1.645, .238, .031), (.172, 1.55, .244, .017), (.198, 1.49, .262, .003)], [(.010, 1.778, .208, .020), (.05, 1.752, .238, .036), (.100, 1.68, .25, .034), (.126, 1.6, .244, .021), (.122, 1.535, .25, .003)], [(.06, 1.80, .214, .018), (.135, 1.772, .226, .030), (.192, 1.69, .214, .027), (.213, 1.6, .212, .015), (.248, 1.55, .222, .003)]): mo.tube([(x, y - .026 * (1 - i / 7), z - .010 * (1 - i / 7), r) for i, (x, y, z, r) in enumerate(pts)], n=16, **M)
    for s in (1, -1): mo.tube([(*hd.at(s * x, y, l_), r) for x, y, l_, r in ((.8, 74.1, .003, .010), (2.0, 74.95, .010, .0175), (3.6, 75.7, .010, .0175), (5.2, 75.6, .010, .011), (6.2, 74.9, .016, .002))], n=12, k=.004)

    # ---------------------------------------------------------------- parade cuirass with a general's paunch, much too good for the last charge
    def polish(v): n = nz(v, 9); v.col[:] *= (.8 + .34 * n)[:, None]; q_ = np.clip(.45 - v.nrm[:, 1], 0, 1)[:, None] * .7; v.col[:] *= 1 - q_ + np.array([.72, 1., 1.45]) * q_; dark(v, '#101a2a'); tint(v, np.clip(v.cur * 1.3 - .1, 0, .6), '#e2ecf8'); tint(v, np.clip(1.16 - v.y, 0, 1) * 1.6, '#3d4657')
    q = m.part('cuirass', h=.0165, mat='steel', col=STEEL, bone='armour', rigid=True, paint=polish, k=0)
    with q.group(): q.ellipsoid((0, 1.4, -.01), (.3, .27, .225)); q.ellipsoid((0, 1.272, .1), (.228, .18, .192), k=.06); q.tube([(0, 1.58, .18, .012), (0, 1.42, .22, .018), (0, 1.27, .29, .02), (0, 1.14, .268, .014)], k=.03, n=9); q.plane((0, 1, .15), (0, 1.61, .05), op='clip'); q.plane((0, -1, 0), (0, 1.145, 0), op='clip')
    for y, r in ((1.105, .262), (1.045, .292)): q.cone((0, y, .012), r + .03, r - .004, .046, ez=.87, rnd=.01)
    for y, r, hh in ((1.158, .27, .021), (.999, .312, .014)): V, T = lathe([(r - .012, -hh), (r + .016, -hh * .6, 1), (r + .016, hh * .6, 1), (r - .012, hh)], 20); put(m, 'gold', (V * [1, 1, .89], T), (0, y, .015), np.eye(3), 'armour', GOLD, 'gold', gilt, .3)
    fr_ = hug(q, [(0, y, .6) for y in np.linspace(1.55, 1.175, 7)], (0, 0, -1), .003); m.mesh('gold', *ribbon(fr_, np.tile([0, 0, 1.], (7, 1)), np.full(7, .023), np.full(7, .008), 6), GOLD, 'gold', 'armour', gilt, cull=None)
    for s in (1, -1):                                                                         # epaulettes with a fringe
        R_ = rotm((0, 0, -15 * s)); at = np.array([.335 * s, 1.678, -.012]); put(m, 'epaulette', lathe([(.0, .05), (.05, .047, 1), (.112, .03, 1), (.148, .004), (.148, -.018), (.12, -.03)], 14), at, R_, 'armour', GOLD, 'gold', gilt, .3); put(m, 'epaulette', lathe([(.034, .04), (.03, .062), (0, .07)], 7), at, R_, 'armour', '#a9b6cc', 'steel', polish, .3)
        for a in np.radians(np.arange(-115, 116, 23) + 90 * s): o = R_ @ np.array([np.sin(a), 0, np.cos(a)]); p_ = at + R_ @ np.array([.137 * np.sin(a), -.016, .137 * np.cos(a)]); m.mesh('fringe', *horn([p_, p_ + o * .008 + [0, -.04, 0], p_ + o * .010 + [0, -.098, 0]], [.012, .0165, .0215], 4, 1.15, o), GOLD, 'gold', 'armour', gilt, cull=None)
    ct = hug(q, [(.135, 1.41, .6)], (0, 0, -1), .004)[0]; nr = unit(ct - [.03, 1.33, -.05]); X_ = unit(np.cross([0, 1., 0], nr)); S_ = np.column_stack([X_, np.cross(nr, X_), nr]); rad = [(.1 if i % 2 == 0 else .043) for i in range(10)]; st = [np.array([np.sin(i * np.pi / 5) * r, np.cos(i * np.pi / 5) * r, .0]) for i, r in enumerate(rad)]
    V = np.array([v_ for i in range(10) for v_ in (st[i], np.array([0, 0, .034]), st[(i + 1) % 10])]); m.mesh('star', V @ S_.T + ct, np.arange(30).reshape(-1, 3)[:, [0, 2, 1]] if np.cross(V[1] - V[0], V[2] - V[0])[2] < 0 else np.arange(30).reshape(-1, 3), '#f2c65a', 'gold', 'armour', lambda v: v.ao.__setitem__(slice(None), 1), cull=None)
    # the strap of the drum, over the right shoulder and down the back
    ay = np.array([(-60, 1.59), (-37, 1.52), (-12, 1.42), (16, 1.31), (42, 1.21), (68, 1.125), (112, 1.12), (142, 1.21), (166, 1.32), (192, 1.43), (218, 1.53), (243, 1.6)], float); rd = np.column_stack([np.sin(np.radians(ay[:, 0])), 0 * ay[:, 0], np.cos(np.radians(ay[:, 0]))])
    L = hug(q, rd * .55 + ay[:, 1:] * [0, 1, 0], -rd, .008); Fp = L[:6]; L = np.vstack([L, [[-.315, 1.635, .0]], L[:1]]); N_ = unit((L - [0, 1.33, 0]) * [1, .5, 1]); m.mesh('strap', *ribbon(L, N_, np.full(len(L), .043), np.full(len(L), .012), 5), '#5a3826', 'leather', 'armour', lambda v: (v.col.__imul__((.7 + .55 * nz(v, 16))[:, None]), dark(v, '#160d08')), cull=None)
    for i in (1, 2, 3, 4): put(m, 'stud', lathe([(.015, -.002), (.012, .008), (0, .012)], 5), Fp[i] + N_[i] * .012, facing(N_[i]), 'armour', GOLD, 'gold', None, .3)
    # three arrows that did not stop him either
    for x, y, dx, dy in ((-.12, 1.46, -.05, .16), (.05, 1.38, .03, .2), (.15, 1.5, .1, .12)):
        e0 = np.array([x, y, -.17]); e1 = np.array([x + dx, y + dy, -.5]); e2 = e1 + np.array([dx, dy, -.3]) * .42; ax = unit(e2 - e0); m.mesh('arrows', *horn([e0, e1, e2], [.013, .013, .013], 5), '#7a6248', 'wood', 'armour', None, cull=None); s1 = unit(np.cross(ax, [0, 1., .2])); s2 = np.cross(ax, s1)
        for w in np.radians((90, 210, 330)): o = s1 * np.cos(w) + s2 * np.sin(w); q4 = [e2 - ax * .165, e2 - ax * .135 + o * .052, e2 + ax * .012 + o * .055, e2 - ax * .02]; m.mesh('arrows', np.array(q4 * 2), np.array([(0, 1, 2), (0, 2, 3), (4, 6, 5), (4, 7, 6)]), np.array([lin('#e8e2d2')] * 2 + [lin('#b9a98e')] * 2 + [lin('#e8e2d2')] * 2 + [lin('#b9a98e')] * 2), 'feather', 'armour', lambda v: v.ao.__setitem__(slice(None), .9), cull=None)

    # ---------------------------------------------------------------- hip drum and a drumstick that used to be somebody
    R = rotm((24, 0, -20)); C = np.array([.4, .97, .2]); wood = lambda v: (v.col.__imul__((.72 + .5 * nz(v, 11))[:, None]), dark(v, '#1a0b08')); hide = lambda v: (tint(v, np.clip(np.hypot(v.lx, v.lz) - .13, 0, 1) * 9, '#a98c5c'), tint(v, nz(v, 13) * .5, '#b79f74'), tint(v, np.clip(.07 - np.hypot(v.lx - .03, v.lz + .02), 0, 1) * 12, '#a07f52'))
    put(m, 'drum', lathe([(.2, -.125), (.214, -.06, 1), (.217, 0, 1), (.214, .06, 1), (.2, .125)], 18), C, R, 'drum', '#7c2f2b', 'wood', wood); [put(m, 'drumRims', lathe([(.2, -.022), (.236, -.017), (.241, 0, 1), (.236, .017), (.2, .022)], 18), C + R @ np.array([0, y, 0]), R, 'drum', GOLD, 'gold', gilt, .3) for y in (.122, -.118)]
    put(m, 'drumSkin', lathe([(.212, .13), (.204, .148), (.17, .143, 1), (0, .138)], 18), C, R, 'drum', HIDE, 'leather', hide); put(m, 'drumSkin', lathe([(.206, -.14), (0, -.135)], 12), C, R, 'drum', '#8f7a55', 'leather')
    zz = np.array([C + R @ np.array([.224 * np.sin(a), .096 * (1 if i % 2 else -1), .224 * np.cos(a)]) for i, a in enumerate(np.linspace(0, 2 * np.pi, 19))]); m.mesh('cord', *ribbon(zz, unit(zz - C - np.outer((zz - C) @ R[:, 1], R[:, 1])), np.full(19, .0085), np.full(19, .0075), 4), '#e6d3a0', 'cloth', 'drum', None, cull=None)

    # ---------------------------------------------------------------- hands that close: one round the pole, one round the stick
    def wan(v): k = np.clip(1 - v.back, 0, 1); dark(v, '#07333c', 2.); tint(v, k * .45 * (v.hx > .01), '#1d6f74'); tint(v, v.back * .5 * (v.joint > 0), '#74dccc'); tint(v, (v.hx < .0) * .6, '#1f7a7c')
    hk = dict(morph={'fingers-diameter-incr': .8, 'muscle': .4}, skin='#2f9a90', mat='ghost', paint=wan, cut=.42); wr = np.array(B['hand*'][1])
    def grip(sd, out, axis, r, size):
        """the fist that has its wrist exactly at the end of the arm; the haft lies wherever that puts it"""
        w = wr * [1 if sd == 'L' else -1, 1, 1]; q_ = Hand(m, sd, np.array(out) * .2, size, haft=((0, 0, 0), axis, r), **hk); m.meshes.remove(q_.part); g_ = w - q_.wrist; return Hand(m, sd, g_ + np.array(out) * .2, size, haft=(tuple(g_), axis, r), **hk), g_
    hR, gR = grip('R', (-.44, 0, -.9), (0, 1, 0), .043, 1.5); hL, gL = grip('L', (-.34, .94, 0), (0, 0, 1), .0265, 1.5)
    if os.environ.get('SAY'): print('fists', gR.round(3), gL.round(3), hR.wrist.round(3), hL.wrist.round(3))
    for q_ in (hR.part, hL.part): slim(q_, 640, wn=.4)
    m.info['fist'] = {'hand.R': [round(float(v_), 4) for v_ in gR - wr * [-1, 1, 1]], 'hand.L': [round(float(v_), 4) for v_ in gL - wr]}       # from the wrist to what it holds: the clips put wrist and haft together with it
    m.info['palm'] = {'hand.L': m.info['palm']['hand.L']}; m.info['grip'] = {'hand.L': m.info['grip']['hand.L']}; m.info['haft'] = {'pole': [P, 1.05, .2, 0, 1, 0]}; m.info['solid'] = []
    Z = np.array([[1., 0, 0], [0, 0, -1], [0, 1, 0]]); m.place('stick', gL) if False else None
    put(m, 'stick', lathe([(0, -.115), (.024, -.108), (.03, -.085, 1), (.0245, -.05, 1), (.025, .06, 1), (.019, .19, 1), (.023, .235, 1), (.046, .262, 1), (.052, .292, 1), (.038, .325, 1), (0, .334)], 7), (gL[0], gL[1], .13), Z, 'stick', BONE, 'bone', lambda v: (v.col.__imul__((.78 + .34 * nz(v, 26))[:, None]), dark(v, '#5a452c')))

    # ---------------------------------------------------------------- the standard
    pole = lambda v: (v.ao.__setitem__(slice(None), np.maximum(v.ao, .62)), v.col.__imul__((.62 + .62 * nz(v, 9) * (1 + .3 * np.sin(np.arctan2(v.x - P, v.z - .2) * 5)))[:, None]), dark(v, '#120a06')); I3 = np.eye(3)
    m.mesh('pole', *horn([(P, .16, .2), (P, 1.2, .2), (P, 2.3, .2), (P, 3.44, .2)], [.041, .042, .041, .038], 8), WOOD, 'wood', 'pole', pole, cull=None); m.mesh('pole', *horn([(P - .74, 3.312, .23), (P - .3, 3.345, .225), (P, 3.355, .222), (P + .3, 3.345, .225), (P + .74, 3.312, .23)], [.032, .038, .040, .038, .032], 7), WOOD, 'wood', 'pole', pole, cull=None)
    put(m, 'wrap', lathe([(.041, .86), (.0465, .87, 1), (.045, .98, 1), (.0475, 1.08, 1), (.045, 1.18, 1), (.0465, 1.27, 1), (.041, 1.28)], 8), (P, 0, .2), I3, 'pole', '#6a3a2a', 'leather', lambda v: (v.col.__imul__((.6 + .5 * nz(v, 20) + .3 * (np.sin(v.y * 160 + 2 * np.arctan2(v.x - P, v.z - .2)) > 0))[:, None])))
    for prof, y in (([(0, -.12), (.02, -.09), (.056, -.01), (.058, .05), (.044, .07)], .13), ([(.04, -.04), (.058, -.034), (.058, .034), (.04, .04)], 3.36)): put(m, 'fittings', lathe(prof, 9), (P, y, .2 if y < 1 else .208), I3, 'pole', GOLD, 'gold', gilt, .3)
    for s in (1, -1): put(m, 'fittings', lathe([(0, -.058), (.04, -.042, 1), (.058, 0, 1), (.04, .042, 1), (0, .058)], 8), (P + s * .77, 3.31, .23), rotm((0, 0, 90)), 'pole', GOLD, 'gold', gilt)
    forged(m, 'finial', [(-.036, -.02), (.036, -.02), (.036, .02), (.105, .11), (0, .345), (-.105, .11), (-.036, .02)], {3, 4, 5, 2}, .024, .045, (P, 3.42, .2), I3, 'pole', col=GOLD, edge='#ffe6a0', mat='gold', paint=gilt)
    rg = loop(lambda a: (P + .125 * np.sin(a), 3.475 + .125 * np.cos(a), .2), 14); m.mesh('finial', *ribbon(rg, unit(rg - [P, 3.475, .2]), np.full(15, .022), np.full(15, .016), 5), GOLD, 'gold', 'pole', gilt, cull=None)
    standard(m)

    mill(m, ghost=950, cloak=1500, hood=950, void=60, moustache=700, cuirass=(620, 52))
    for q_ in m.meshes: q_.paint = lambda v, f=q_.paint: (f and f(v), v.cur.__setitem__(slice(None), 0))
    return m
