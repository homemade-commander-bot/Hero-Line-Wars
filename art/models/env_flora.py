"""Trunks and undergrowth. info.clumps = [x,y,z,radius] spots where the game hangs leaf cards (src/view/world/flora.ts)."""
from env_kit import *

BARKD, BARKK = '#5d4a3c', '#3d343a'
def tree(name, seed, kind, H, limbs, twist=0, ratio=.13):
    m = Env(name, H, ((-3.8, -.8, -3.8), (3.8, H + 1.6, 3.8)), ao=.6, ratio=ratio, err=.016 if ratio > .1 else .05); r = np.random.default_rng(seed); col = BARKD if kind == 'd' else BARKK; p = m.part('bark', h=.062, mat=BARK, col=col, k=.12, disp=('strands', .022, 5)); C = []
    top = np.array([.25 * np.cos(seed), H * .46, .25 * np.sin(seed)]); T = [(0, -.3, 0, .34 * H / 5)]
    for i in range(1, 6): t = i / 5; a = seed + t * (2 + twist); w = .10 + .16 * twist * t; T.append((top[0] * t + w * np.cos(a) * np.sin(t * 3.1), top[1] * t, top[2] * t + w * np.sin(a) * np.sin(t * 3.1), (.27 - .12 * t) * H / 5))
    p.tube(T, n=16)
    for i in range(6): a = 6.283 * i / 6 + r.random() * .5; L = .55 + r.random() * .5; p.tube([(0, .42, 0, .15), (np.cos(a) * L * .5, .10, np.sin(a) * L * .5, .12), (np.cos(a) * L * 1.25, -.18, np.sin(a) * L * 1.25, .05)], n=7)
    base = np.array(T[-1][:3])
    for i in range(limbs):
        a = 6.283 * i / limbs + r.random() * .5; el = .55 + r.random() * .5 if kind == 'd' else .35 + r.random() * .8; L = H * (.34 + r.random() * .12); d = np.array([np.cos(a) * np.cos(el), np.sin(el), np.sin(a) * np.cos(el)]); s = base * (1 - .18 * r.random()); bend = np.array([np.cos(a + 1.4), -.1, np.sin(a + 1.4)]) * (.18 if kind == 'd' else .42) * (1 if r.random() < .5 else -1)
        q1 = s + d * L * .45 + bend * .5; q2 = s + d * L * .8 + bend + np.array([0, .12 if kind == 'd' else .25, 0]); q3 = s + d * L * 1.12 + bend * (.4 if kind == 'd' else -.3) + np.array([0, .3 if kind == 'd' else .1, 0]); w = H / 5
        p.tube([(*s, .15 * w), (*q1, .11 * w), (*q2, .07 * w), (*q3, .018)], n=13); C.append([*q2, H * .155]); C.append([*(q3 * .96 + base * .04), H * .125])
        for k in range(1 if kind == 'd' else 3): b = a + (1 if k % 2 else -1) * (.6 + .5 * r.random()); o = q1 + (q2 - q1) * (.3 + .35 * k); e = o + np.array([np.cos(b) * .62, .35 + .3 * r.random(), np.sin(b) * .62]) * w; mi = (o + e) / 2 + np.array([0, -.08, 0]); p.tube([(*o, .062 * w), (*mi, .045 * w), (*e, .012)], n=8); C.append([*e, H * .10])
    C.append([base[0], base[1] + H * .30, base[2], H * .19]); m.info['clumps'] = [[round(float(v), 3) for v in c] for c in C]; return m

def thorn(i):
    m = Env(f'env_thorn{i}', 1.6, ((-2, -.5, -2), (2, 2.4, 2)), ao=.35, ratio=.2, err=.012); r = np.random.default_rng(60 + i); p = m.part('v', h=.045, mat=BARK, col='#4a2f38', k=.03)
    for j in range(4 + i):
        a = r.random() * 6.28; L = .8 + r.random() * .8; h = .6 + r.random() * .9; x0, z0 = (r.random() - .5) * .7, (r.random() - .5) * .7; P = [(x0 + np.cos(a) * L * t, -.1 + np.sin(t * 2.9) * h, z0 + np.sin(a) * L * t + .15 * np.sin(t * 7), .085 * (1 - .7 * t)) for t in np.linspace(0, 1.05, 7)]; p.tube(P, n=18)
        for k in range(1, 6): q = P[k]; b = a + 1.57 * (1 if k % 2 else -1); p.cone((q[0] + np.cos(b) * .09, q[1] + .05, q[2] + np.sin(b) * .09), .035, .003, .10, rot=(np.degrees(np.sin(b)) * .9, 0, -np.degrees(np.cos(b)) * .9), k=0)
    return m

def shroom():
    m = Env('env_shroom', .7, ((-.8, -.2, -.8), (.8, 1, .8)), ao=.25, ratio=.18, err=.008); s = m.part('stem', h=.036, mat=PLASTER, col='#b9ab94'); c = m.part('cap', h=.036, mat='flesh', col='#8a4a3a', em=.10); r = np.random.default_rng(3)
    for (x, z, H, R) in ((0, 0, .5, .3), (.34, .16, .3, .2), (-.3, .22, .24, .17), (.05, -.36, .2, .14), (-.36, -.2, .15, .11)):
        s.capsule((x, -.05, z), (x * 1.05, H, z), R * .28, R * .2)
        with c.group(): c.ellipsoid((x * 1.05, H, z), (R, R * .62, R)); c.plane((0, -1, 0), (0, H - .01, 0), op='clip')
        for _ in range(4): a, q = r.random() * 6.28, R * (.3 + .4 * r.random()); c.sphere((x * 1.05 + np.cos(a) * q, H + R * .55 * np.sqrt(max(0, 1 - (q / R) ** 2)), z + np.sin(a) * q), R * .13, col='#d9c8a8')
    return m

def make(): return pick({'env_tree_d0': lambda: tree('env_tree_d0', 1, 'd', 5.4, 5), 'env_tree_d1': lambda: tree('env_tree_d1', 4, 'd', 4.4, 4, .8), 'env_tree_k0': lambda: tree('env_tree_k0', 2, 'k', 5.6, 5, 2.2), 'env_tree_k1': lambda: tree('env_tree_k1', 7, 'k', 4.4, 4, 2.8), 'env_tree_d2': lambda: tree('env_tree_d2', 4, 'd', 4.4, 4, .8, .035), 'env_tree_k2': lambda: tree('env_tree_k2', 7, 'k', 4.4, 4, 2.8, .06), 'env_thorn0': lambda: thorn(0), 'env_thorn1': lambda: thorn(1), 'env_shroom': shroom})
