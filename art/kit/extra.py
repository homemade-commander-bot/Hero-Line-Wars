"""Helpers proven on the finished champions: `from sculpt import *` then `from extra import *`.
Frame(part, origin, R, scale) = author shapes in a local space (shield, helmet, prop) and place them as one.
hug(part, pts) = slide a trim/strap/rivet line onto a surface; rim() = rolled edge where an ellipsoid is cut; rope() = tube from points; sleeve() = plate round a limb;
guide() = invisible skinning marker; steel/oldgold/plate = paint functions with patina, soot and dust; nz = smooth noise 0..1; fade(colA, colB, weight)."""
from sculpt import *
import ctypes
import sculpt as _kit

def unit(v): v = np.asarray(v, float); return v / np.linalg.norm(v)
def fade(a, b, w): w = np.clip(w, 0, 1)[:, None]; return a * (1 - w) + b * w
def nz(v, f, s=0.):
    """cheap smooth noise, 0..1"""
    x, y, z = v.x * f + s, v.y * f - s, v.z * f + 2 * s
    return .5 + .25 * (np.sin(x * 1.7 + 1.3 * np.sin(y * 1.1 + z)) + np.sin(z * 1.9 + 1.7 * np.sin(x * .9 - y * 1.3)))
def guide(p, at, bone, k=.3, **o):
    """skinning marker for shapes made with bone=None: pulls nearby vertices onto `bone`, adds no geometry"""
    n = p.sphere(at, .0005, bone=bone, **{'k': 0, 'disp': None, 'shell': 0, 'rigid': False, **o}); n.k = k; return n
def dist(part, P):
    P = np.ascontiguousarray(np.asarray(P, np.float32).reshape(-1, 3)); N = (_kit.Node * len(part.nodes))(*part.nodes); pool = np.asarray(part.m.pool or [0], np.float32); D = np.empty(len(P), np.float32)
    f = ctypes.POINTER(ctypes.c_float); _kit._lib.evalMany(N, len(part.nodes), pool.ctypes.data_as(f), P.ctypes.data_as(f), len(P), D.ctypes.data_as(f)); return D
def hug(part, pts, d=(0, 0, -1), off=0.):
    """slide points along d until they rest on the surface of `part` (lifted by off): trims, rivets, straps"""
    P = np.array(pts, float); d = np.asarray(d, float); d = np.tile(unit(d), (len(P), 1)) if d.ndim == 1 else d / np.linalg.norm(d, axis=1, keepdims=True)
    for _ in range(70): P += d * np.clip(dist(part, P) - off, -.05, .05)[:, None] * .85
    return P
def rim(c, r, n, at, rot=None, ref=(0, 0, 1), arc=(0, 360), N=34, off=0.):
    """points where an ellipsoid is cut by a plane: rolled edges for plates"""
    R = rotm(rot) if rot is not None else np.eye(3); c, n, at = (np.asarray(q, float) for q in (c, n, at)); r = np.asarray(r, float) + off
    q = r * (R.T @ n); L = np.linalg.norm(q); u = q / L; d = n @ (at - c) / L; s = np.sqrt(max(1 - d * d, 0)); e = R.T @ np.asarray(ref, float) / r; e = unit(e - u * (e @ u)); f = np.cross(u, e)
    return np.array([c + R @ (r * (u * d + s * (e * np.cos(a) + f * np.sin(a)))) for a in np.radians(np.linspace(*arc, N))])
def rope(p, pts, r, **o): pts = np.asarray(pts, float); return p.tube(np.column_stack([pts, np.full(len(pts), r) if np.isscalar(r) else r]), n=o.pop('n', len(pts) - 1), **o)
def sleeve(p, a, b, r1, r2, **o):
    """capped cone from a to b (plate wrapped round a limb)"""
    a, b = np.asarray(a, float), np.asarray(b, float); y = unit(b - a); x = unit(np.cross(y, [0, 0, 1.])); return p.cone((a + b) / 2, r1, r2, np.linalg.norm(b - a) / 2, R=np.column_stack([x, y, np.cross(x, y)]), **o)

def hoop(p, at, R, r, M=np.eye(3), ez=1, **o): return p._add('torus', [R, r, 1, ez], at, R=M, **o)   # torus with a free orientation matrix

class Frame:
    """author shapes in a local space, then place the lot on the model: S = Frame(part, origin, R, scale)"""
    def __init__(s, part, at, R=np.eye(3), k=1.0): s.p, s.c, s.R, s.k = part, np.asarray(at, float), np.asarray(R, float), k
    def w(s, v): return s.R @ (np.asarray(v, float) * s.k) + s.c
    def __getattr__(s, name):
        f = getattr(s.p, name)
        def put(*a, **o):
            L = o.pop('R', np.eye(3)); r = o.pop('rot', None); R = s.R @ (rotm(r) if r is not None else np.eye(3)) @ L
            if name in ('tube', 'extrude', 'revolve'): return f(*a, at=s.w(o.pop('at', (0, 0, 0))), R=R, scale=s.k, **o)
            if name == 'capsule': return f(s.w(a[0]), s.w(a[1]), *[q * s.k for q in a[2:]], side=s.R @ np.asarray(o.pop('side', (1, 0, 0)), float), **o)
            if name == 'plane': return f(s.R @ np.asarray(a[0], float), s.w(a[1]), **o)
            if name == 'torus': return hoop(s.p, s.w(a[0]), *a[1:], M=R, scale=s.k, **o)
            return f(s.w(a[0]), *a[1:], R=R, scale=s.k, **o)
        return put

def steel(v):
    """patina, soot and rust where water sits, a little road dust on the boots"""
    n = nz(v, 8); v.col[:] = fade(v.col, v.col * np.array([.62, 1.0, 1.75]), np.clip(.55 - v.nrm[:, 1] * .9, 0, 1)); v.col[:] *= (.78 + .46 * n)[:, None]   # bluer where it mirrors the brown earth
    v.col[:] = fade(v.col, lin('#5a3a27'), np.clip(nz(v, 21, 4) * 1.7 - .8, 0, 1) * np.clip(.62 - v.ao, 0, .5) * 1.3)
    v.col[:] = fade(v.col, lin('#57483a'), np.clip((.2 - v.y) * 5, 0, 1) * (.2 + .5 * n))
def oldgold(v): n = nz(v, 14, 2); v.col[:] *= (.72 + .5 * n)[:, None]; v.col[:] = fade(v.col, lin('#4a3420'), np.clip(.5 - v.ao, 0, .5) * .9)
def plate(v):
    """steel plates with their gold trim in one part"""
    c0 = v.col.copy(); steel(v); c1 = v.col.copy(); v.col[:] = c0; oldgold(v); g = v.mat == _kit.MAT_ID['gold']; v.col[~g] = c1[~g]
AU = dict(mat='gold', col='#bb9c48', disp=None)

def human_face(m, HC, HK=1., skin='#b0846a', lip='#8a5548', iris='#4f7391', brow='#6a5040', nose=1., slim=0., ridge=1., eye=1., smile=0., frown=0., lid='head', browb='head', jaw='head', shade='#66484a', blush='#a05a48', paint=None, h=.0118):
    """A finished face in head space (the skull is about .1 wide, .12 high; +Z is forward; HC = head centre in the world, HK = scale, use 1.15-1.4).
    slim 0..1 narrows jaw and brow (elves, women), nose 1.5+ = bulbous, ridge = heavy brow, eye = eye size, smile/frown shape mouth and brows.
    lid/browb/jaw: give bones ('lid*','brow*','jaw') to animate them. Returns H(x,y,z) -> world and a dict of parts. Add your own hair, ears, beard, hat on top."""
    HC = np.asarray(HC, float); w = 1 - .16 * slim; H = lambda x, y, z: tuple(HC + HK * np.array([x, y, z])); out = {}
    def flesh(v):
        q = (v.pos - HC) / HK; x, y, z = np.abs(q[:, 0]), q[:, 1], q[:, 2]; g = lambda cx, cy, r: np.exp(-(((x - cx) / r) ** 2 + ((y - cy) / r) ** 2))
        v.col[:] *= (.88 + .22 * nz(v, 30))[:, None]; v.col[:] = fade(v.col, lin(blush), .42 * g(0, -.044, .02 * nose) + .3 * g(.06, -.03, .024)); v.col[:] = fade(v.col, lin(shade), .6 * g(.038, .0, .03) * (z > .06))
        if paint: paint(v, q)
    f = out['face'] = m.part('face', h=h, mat='skin', col=skin, bone='head', k=.022, paint=flesh); F = Frame(f, HC, k=HK)
    F.ellipsoid((0, .02, -.01), (.098 * (1 - .05 * slim), .118, .115)); F.ellipsoid((0, -.035, .035), (.078 * w, .1, .083)); F.ellipsoid((.058 * w, -.022, .074), (.031, .022, .032), mirror=True); F.ellipsoid((0, -.085, .05), (.06 * (1 - .3 * slim), .05, .062))
    r = .0165 * (.72 + .28 * ridge) * (1 - .22 * slim); F.capsule((.012, .038, .103 - .004 * slim), (.068, .031 + .004 * slim, .08), r, r * 1.05, mirror=True, k=.018); F.ellipsoid((.038, .003, .118), (.027 * eye, .0175 * eye, .022), mirror=True, op='sub', k=.014)
    n = nose * (1 - .22 * slim); F.tube([(0, .032, .106, .0125 * min(n, 1.2)), (.0045 * (1 - slim), .0, .125 + .004 * (n - 1), .0145 * n), (.001, -.036, .144 + .012 * (n - 1), .0205 * n)], k=.014, n=6); F.ellipsoid((.0185 * n, -.043, .126 + .006 * (n - 1)), (.0125 * n, .0105 * n, .015 * n), mirror=True, k=.01)
    F.ellipsoid((.04, -.022, .107), (.022, .0095, .013), mirror=True, k=.012, rot=(0, 0, -10)); F.ellipsoid((0, -.07, .105), (.036 * w, .02, .022), k=.02)
    d = dict(noAO=True); ey = out['eyes'] = m.part('eyes', h=.0095, mat='eye', col='#cfc4b4', bone='head', **d); Frame(ey, HC, k=HK).sphere((.037, .004, .0905), .0205 * eye, mirror=True); fz = .0905 + .0205 * eye
    Frame(m.part('iris', h=.006, mat='eye', col=iris, bone='head', **d), HC, k=HK).ellipsoid((.0362, .0025, fz - .0035), (.0098 * eye, .0098 * eye, .0048), mirror=True); Frame(m.part('pupil', h=.0038, mat='eye', col='#0a0808', bone='head', **d), HC, k=HK).ellipsoid((.036, .0025, fz - .0002), (.0046 * eye, .0046 * eye, .0027), mirror=True)
    F = Frame(m.part('glint', h=.0027, mat='glow', col='#cfd6e0', bone='head', **d), HC, k=HK); F.sphere((.0392, .0055, fz + .0008), .0021 * eye); F.sphere((-.0328, .0055, fz + .0008), .0021 * eye)
    dk = '#%02x%02x%02x' % tuple(int(int(skin[i:i + 2], 16) * .86) for i in (1, 3, 5)); ld = out['lids'] = m.part('lids', h=.0074, mat='skin', col=dk, bone=lid, mirror=True, **d); F = Frame(ld, HC, k=HK)
    with ld.group(): F.sphere((.037, .004, .0905), .0242 * eye); F.plane((.34 + .3 * frown, -1, .16), (.037, .0066 + .003 * slim, .1), op='clip')
    lb = m.part('bags', h=.0078, mat='skin', col=dk, bone='head', mirror=True, **d); F = Frame(lb, HC, k=HK)
    with lb.group(): F.sphere((.037, .003, .0905), .0236 * eye); F.plane((-.12, 1, .1), (.037, -.0062 - .003 * slim, .1), op='clip')
    t = .012 * frown; bw = out['brows'] = m.part('brows', h=.0092, bone=browb, mirror=True, mat='hair', col=brow, disp=('strands', .003, 70), **d); k = (.72 + .28 * ridge) * (1 - .3 * slim); Frame(bw, HC, k=HK).tube([(.011, .040 - t, .121, .0078 * k), (.034, .0465 - t * .3, .116, .0108 * k), (.062, .038 + t * .5, .099, .01 * k), (.086, .014 + t * .6, .077, .005 * k)], n=8)
    lp = out['lip'] = m.part('lip', h=.0085, mat='skin', col=lip, bone=jaw, **d); s_ = .012 * smile; F = Frame(lp, HC, k=HK); F.tube([(-.034, -.078 + s_, .1, .004), (-.016, -.0815 - s_ * .3, .117, .0078), (0, -.0835 - s_ * .5, .121, .0085), (.016, -.0815 - s_ * .3, .117, .0078), (.034, -.078 + s_, .1, .004)], n=10); F.tube([(-.026, -.0925 + s_ * .4, .104, .004), (0, -.0975 - s_ * .4, .1175, .0092), (.026, -.0925 + s_ * .4, .104, .004)], n=8)
    return H, out
