"""Vyrel, the Galewalker: a lean fencer in half a coat, two scarf tails that never settle, a broken moon in his fists and one grudge at his heels."""
from sculpt import *
from extra import *
from extra import _kit

SKIN, TEAL, DEEP, SCARF, MINT, CREAM, UMBER, LEA, SIL = '#ad8468', '#1a5562', '#0e2c36', '#26818b', '#8cc6bd', '#aea38d', '#372a30', '#66432e', '#8b959b'
GLOW, HAIR1, HAIR2, BRASS, DUST = '#6ff0da', '#cbbd98', '#a08e63', '#a88646', '#57483a'
HC, HK = np.array([0, 1.93, .045]), 1.28
ELB, WRI = np.array([.42, 1.33, -.035]), np.array([.6, 1.08, .05])
FD = unit(WRI - ELB); GA = unit(np.array([0, 0, 1.]) - FD * FD[2])                       # forearm direction, grip axis
RH = np.column_stack([np.cross(-FD, GA), -FD, GA]); RB = np.column_stack([GA, FD, np.cross(GA, FD)])
PALM = WRI + FD * .07; GRIP = PALM + RH @ np.array([-.012, -.045, 0])
DV = np.array([-.5, 0, -.6])                                                             # where the fourth wind waits

SA = [(.045, 1.675, -.1), (.12, 1.74, -.36), (.25, 1.71, -.68), (.35, 1.57, -.98), (.37, 1.44, -1.29), (.46, 1.42, -1.62), (.64, 1.48, -1.93)]
SB = [(-.045, 1.66, -.1), (-.1, 1.66, -.37), (-.13, 1.52, -.67), (-.24, 1.36, -.95), (-.42, 1.3, -1.21), (-.56, 1.22, -1.5), (-.6, 1.05, -1.8)]

def ribbons(part, items, colour, mir=False):
    """flat tapered tubes that know themselves: items (pts xyzr, side, flat, opts); colour(v, i, t, s) paints by index, length 0..1, breadth -1..1"""
    Q = []
    for pts, side, flat, o in items:
        P = np.asarray(pts, float); sd = np.asarray(side, float); sd = np.tile(sd, (len(P), 1)) if sd.ndim == 1 else sd
        hw = P[:, 3] * flat; h = part.h; rc = np.clip(hw, .5 * h, np.maximum(P[:, 3], .95 * h)); fl = float((hw / rc).max()); u = sd / np.linalg.norm(sd, axis=1, keepdims=True); o = {'k': .012, **o}
        part.tube(np.column_stack([P[:, :3], hw / fl]), flat=fl, side=sd, **o); rh = np.clip(hw * .8, .5 * h, .88 * h)
        for sg in (1, -1): part.tube(np.column_stack([P[:, :3] + u * np.maximum(hw - rh, 0)[:, None] * sg, rh]), **o)
        q = spline(np.hstack([P, sd]), 48); q[:, 4:7] /= np.linalg.norm(q[:, 4:7], axis=1, keepdims=True); Q.append((q, flat))
    def paint(v):
        X = v.pos.astype(float).copy(); X[:, 0] = np.abs(X[:, 0]) if mir else X[:, 0]; n = len(X); best = np.full(n, 1e9); I = np.zeros(n, int); T_, S = np.zeros(n), np.zeros(n)
        for i, (q, fl) in enumerate(Q):
            d = ((X[:, None] - q[None, :, :3]) ** 2).sum(2); j = d.argmin(1); d = d[np.arange(n), j]; w = d < best; best[w] = d[w]; I[w] = i; T_[w] = j[w] / 48
            S[w] = (((X - q[j, :3]) * q[j, 4:7]).sum(1) / np.maximum(q[j, 3] * fl, 1e-4))[w]
        colour(v, I, T_, S)
    part.paint = paint

def stick(part, pts, d, off=0., bone=None):
    """hug, but forget points that never reached the surface"""
    P = hug(part, pts, d, off); return P[np.abs(dist(part, P) - off) < .008]

def make():
    H_ = lambda x, y, z: tuple(HC + HK * np.array([x, y, z]))
    B = {
        'root': (None, (0, 0, 0)), 'hips': ('root', (0, 1.08, 0)), 'spine': ('hips', (0, 1.22, 0)), 'chest': ('spine', (0, 1.42, -.01)), 'neck': ('chest', (0, 1.68, -.01)), 'head': ('neck', (0, 1.79, .02)), 'jaw': ('head', H_(0, -.05, .03)),
        'clav*': ('chest', (.07, 1.6, -.01)), 'armU*': ('clav*', (.215, 1.6, -.015)), 'armL*': ('armU*', tuple(ELB)), 'hand*': ('armL*', tuple(WRI)), 'blade*': ('hand*', tuple(GRIP)),
        'legU*': ('hips', (.1, 1.04, 0)), 'legL*': ('legU*', (.145, .61, .05)), 'foot*': ('legL*', (.16, .19, -.05)), 'awing*': ('foot*', (.205, .22, -.08)),
        'lid*': ('head', H_(.037, .004, .0905)), 'brow*': ('head', H_(.045, .042, .1)), 'crest1': ('head', (0, 2.1, -.01)), 'crest2': ('crest1', (0, 2.36, -.14)), 'crest3': ('crest2', (-.02, 2.47, -.4)),
        'slv1': ('armL.L', (.52, 1.2, -.01)), 'slv2': ('slv1', (.62, 1.02, -.23)), 'slv3': ('slv2', (.72, .88, -.45)),
        'coL1': ('hips', (.15, 1.12, .0)), 'coL2': ('coL1', (.25, .8, -.03)), 'coB1': ('hips', (.0, 1.12, -.12)), 'coB2': ('coB1', (.05, .86, -.22)), 'coB3': ('coB2', (.09, .6, -.34)),
        'rope1': ('hips', (-.135, 1.12, .1)), 'rope2': ('rope1', (-.165, .93, .12)),
        'dev': ('root', tuple(DV)), 'dev1': ('dev', tuple(DV + [0, .08, 0])), 'dev2': ('dev', tuple(DV + [0, .22, 0])), 'dev3': ('dev', tuple(DV + [0, .38, 0])), 'devF': ('dev', tuple(DV + [0, .38, .1])), 'devA': ('dev', tuple(DV + [.02, .46, .02])),
    }
    for n, S in (('scA', SA), ('scB', SB)):
        for i in range(6): B[f'{n}{i + 1}'] = ('chest' if i == 0 else f'{n}{i}', S[i])
    far = lambda u, w: [round(float(c), 3) for c in GRIP + RB @ np.array([u, w, 0])]
    tl = far(-.34, .2); m = Model('vyrel', B, 2.3, bounds=((-1.5, -.1, -2.3), (1.5, 2.8, 1.0)), info={'springs': [
        {'bones': [f'scA{i}' for i in range(1, 7)], 'stiff': .10, 'grav': .5, 'wind': 1.0}, {'bones': [f'scB{i}' for i in range(1, 7)], 'stiff': .09, 'grav': .8, 'wind': 1.0},
        {'bones': ['crest1', 'crest2', 'crest3'], 'stiff': .34, 'grav': .2, 'wind': .35}, {'bones': ['slv1', 'slv2', 'slv3'], 'stiff': .16, 'grav': 3, 'wind': .5},
        {'bones': ['coL1', 'coL2'], 'stiff': .16, 'grav': 3, 'wind': .4}, {'bones': ['coB1', 'coB2', 'coB3'], 'stiff': .14, 'grav': 3, 'wind': .5}, {'bones': ['rope1', 'rope2'], 'stiff': .12, 'grav': 6, 'wind': .2}],
        'tip': {'blade.L': tl, 'blade.R': [-tl[0], tl[1], tl[2]]}, 'mouth': list(H_(0, -.09, .13)), 'cast': [*[round(float(c), 3) for c in PALM * [-1, 1, 1]], 'hand.R']})

    # ---- skin: neck, the bare right shoulder and arm, a peek of the left wrist
    def skin(v):
        v.col[:] *= (.84 + .26 * nz(v, 13))[:, None]; v.col[:] = fade(v.col, lin('#7d4b3e'), np.clip(.55 - v.ao, 0, .5) * .9 + np.clip(-v.nrm[:, 1] - .3, 0, 1) * .3)
    b = m.part('body', h=.028, mat='skin', col=SKIN, k=.045, paint=skin)
    b.capsule((0, 1.58, -.02), (0, 1.8, .02), .07, .062, bone='neck'); b.ellipsoid((-.1, 1.615, -.02), (.12, .055, .075), bone='chest'); b.ellipsoid((-.13, 1.56, .035), (.09, .07, .085), bone='chest')
    b.ellipsoid((-.225, 1.585, -.015), (.086, .09, .085), bone='armU.R'); b.capsule((-.235, 1.56, -.017), -ELB * [1, -1, -1], .068, .052, bone='armU.R'); b.ellipsoid((-.315, 1.47, .014), (.05, .085, .05), rot=(0, 0, -38), bone='armU.R')
    b.capsule(-ELB * [1, -1, -1], -WRI * [1, -1, -1], .055, .04, bone='armL.R'); b.ellipsoid((-.465, 1.27, -.02), (.056, .085, .055), rot=(-12, 0, -36), bone='armL.R'); b.capsule((.5, 1.22, 0), tuple(WRI), .045, .04, bone='armL.L')

    # four winds inked down the bare arm: three answer, the third was scratched out
    ink = m.part('ink', h=.0112, mat='skin', col=GLOW, noAO=True, paint=lambda v: v.em.__iadd__(1.35)); dull = m.part('inkdull', h=.0112, mat='skin', col='#5b4d4c', noAO=True); scar = m.part('scars', h=.0105, mat='flesh', col='#8c5247', noAO=True)
    AU_, AL_ = unit(ELB - [.215, 1.6, -.015]) * [-1, 1, 1], FD * [-1, 1, 1]; ph = np.linspace(.9, 2 * np.pi * 1.32, 14)
    for k, (at, ax, sz, bn) in enumerate((((-.262, 1.56, -.012), AU_, 1.2, 'armU.R'), ((-.35, 1.432, -.026), AU_, 1.0, 'armU.R'), ((-.465, 1.272, -.018), AL_, 1.0, 'armL.R'), ((-.548, 1.158, .02), AL_, .85, 'armL.R'))):
        n = np.array([-.62, .5, .6]); n = unit(n - ax * (n @ ax)); ac = np.cross(n, ax); part = dull if k == 2 else ink
        def wrap(uv, off): th = np.asarray(uv)[:, 1] * sz / .056; R = np.outer(np.cos(th), n) + np.outer(np.sin(th), ac); return stick(b, np.array(at) + np.outer(np.asarray(uv)[:, 0] * sz, ax) + R * .15, -R, off)
        rho = .003 + .0049 * ph; c = np.vstack([np.column_stack([rho * np.cos(ph) - .004, rho * np.sin(ph)]), [[.06, .028], [.088, -.006]]])
        P = wrap(c, -.002); rope(part, P, .0086, bone=bn, n=28); P = wrap([[-.054, -.03], [-.03, -.054], [.01, -.057], [.052, -.036]], -.002); rope(part, P, .0078, bone=bn)
        if k == 2:
            for q in (-.028, .002, .032): P = wrap([[q - .035, -.05], [q, 0], [q + .035, .05]], .001); rope(scar, P, .0072, bone=bn)

    # hands: closed round the grip, cream wraps
    h = m.part('hands', h=.0175, mat='skin', col='#a5785d', k=.014, mirror=True, bone='hand*', paint=skin); F = Frame(h, PALM, RH)
    F.ellipsoid((.006, .002, 0), (.043, .06, .056), k=.03); F.capsule((0, .07, 0), (0, .02, 0), .038, .042, k=.03)
    for i, z in enumerate((.044, .015, -.015, -.043)): r = (1, 1.04, 1, .88)[i]; F.tube([(.036, -.022, z, .021 * r), (.03, -.07 * r, z * 1.06, .0215 * r), (-.018, -.086 * r, z * 1.06, .02 * r), (-.05, -.052, z, .017 * r)], n=8)
    F.tube([(-.005, .02, .046, .021), (-.036, -.014, .07, .0195), (-.05, -.05, .054, .016)], n=8)
    wr = m.part('wraps', h=.0215, mat='cloth', col='#8f8471', mirror=True, bone='hand*', paint=lambda v: v.col.__imul__((.7 + .5 * nz(v, 26))[:, None])); F = Frame(wr, PALM, RH)
    for y, t, R in ((.052, 10, .044), (.03, -12, .05), (.006, 14, .056)): F.torus((.003, y, 0), R, .0115, ez=1.08, rot=(t, 0, t * .5))

    # ---- face, ears, one feather earring
    H, fc = human_face(m, HC, HK, skin='#b38a6e', lip='#a87d64', iris='#3fae9c', brow='#93794a', nose=.8, slim=.42, ridge=.72, eye=1.12, smile=.6, frown=.0, lid='lid*', browb='brow*', jaw='jaw', shade='#6a4a48', h=.0152)
    F = Frame(fc['face'], HC, k=HK); F.ellipsoid((0, -.112, .074), (.03, .019, .024), k=.02)
    mo = m.part('smirk', h=.0068, mat='skin', col='#4a231f', bone='head', noAO=True); Frame(mo, HC, k=HK).tube([(-.031, -.0835, .107, .003), (-.012, -.0885, .1215, .0043), (.012, -.0875, .1215, .0045), (.031, -.079, .109, .0043), (.043, -.0675, .099, .0025)], n=12)
    e = m.part('ears', h=.0118, mat='skin', col='#a97b60', bone='head', mirror=True, k=.012); F = Frame(e, HC, k=HK); F.ellipsoid((.1, -.004, -.01), (.0115, .03, .021), rot=(-14, 18, 8)); F.tube([(.1, .014, -.004, .0095), (.111, .04, -.02, .0085), (.121, .066, -.042, .0028)], n=8); F.ellipsoid((.111, -.002, -.002), (.0075, .016, .009), op='sub', k=.006)
    er = m.part('earring', h=.008, mat='gold', col=BRASS, bone='head', rigid=True); hoop(er, H(.106, -.044, -.008), .014, .0052, rotm((90, 0, 0)))
    ef = m.part('earfeather', h=.0115, mat='feather', col=MINT, bone='head'); ribbons(ef, [([(*H(.107, -.055, -.008), .004), (*H(.114, -.08, -.012), .0085), (*H(.12, -.112, -.022), .0085), (*H(.122, -.142, -.036), .002)], (.35, 0, 1), 2.1, {})], lambda v, i, t, s: v.col.__setitem__(slice(None), fade(v.col, lin(TEAL), (t > .62) * 1.)))
    mole = m.part('mole', h=.0036, mat='skin', col='#3b2722', bone='head', noAO=True); mole.sphere(H(-.052, -.03, .1015), .0046)

    # ---- hair: a tall wave of cream thrown back off the brow
    def locks(v): n = nz(v, 17, 3); v.col[:] *= (.78 + .36 * n)[:, None]; v.col[:] = fade(v.col, lin('#dcd3b8'), np.clip((-v.z - .2) * 1.2, 0, .6)); v.col[:] = fade(v.col, lin('#5f4a2c'), np.clip(.52 - v.ao, 0, .5) * 1.2)
    hb = m.part('hairbase', h=.032, mat='hair', col=HAIR2, bone='head', k=.016, paint=locks)
    with hb.group(): hb.ellipsoid((0, 1.982, -.012), (.136, .152, .158)); hb.plane((0, -.62, .78), (0, 2.032, .118), op='clip', k=.01); hb.plane((0, -1, .25), (0, 1.9, -.05), op='clip', k=.02)
    for s in (1, -1):
        hb.tube([(s * .108, 1.99, .1, .016), (s * .133, 2.025, .03, .028), (s * .138, 2.03, -.1, .034), (s * .126, 2.01, -.25, .026), (s * .15, 2.05, -.4, .009)], col=HAIR1); hb.tube([(s * .124, 1.95, .055, .013), (s * .133, 1.98, -.02, .022), (s * .126, 1.95, -.13, .03), (s * .11, 1.9, -.25, .021), (s * .135, 1.92, -.37, .009)])
    for x in (-.05, .05): hb.tube([(x, 1.95, -.1, .055), (x * 1.2, 1.9, -.18, .042), (x * 1.6, 1.84, -.27, .024), (x * 2.2, 1.87, -.37, .009)], col=HAIR1 if x > 0 else HAIR2)
    hr = m.part('crest', h=.0284, mat='hair', col=HAIR1, bone=None, k=.009, paint=locks)
    def lock(x, lift, reach, up, r, col, z=.135, y=2.045, lean=-.07):
        a = abs(x); hr.tube([(x * .9, y - a * .35, z - a * .6, r * .85), (x * 1.15, y + lift * .36, z + .01 - a * .5, r * 1.06), (x * 1.15, y + lift * .7, z - .115, r * 1.15), (x * 1.05 + lean * .1, y + lift * .93, z - .285, r * 1.08), (x * .9 + lean * .35, y + lift, z - .135 - reach * .5, r * .88), (x * .8 + lean * .7, y + lift + up * .1, z - .135 - reach * .76, r * .58), (x * .95 + lean, y + lift + up, z - .135 - reach, .0135)], col=col, n=24)
    for q in ((0, .375, .97, .15, .055, HAIR1), (.043, .3, .84, .12, .047, HAIR2), (-.043, .315, .88, .11, .047, HAIR1), (.084, .19, .68, .1, .041, HAIR1), (-.084, .2, .72, .12, .041, HAIR2)): lock(*q)
    for q in ((.035, .16, .66, .1, .05, HAIR1, .02), (-.04, .17, .72, .08, .05, HAIR2, .02), (.098, .08, .54, .1, .038, HAIR2, .03, 2.045, .06), (-.098, .09, .57, .11, .038, HAIR1, .03, 2.045, -.15)): lock(*q)
    fk = m.part('forelock', h=.0175, mat='hair', col=HAIR1, bone='head', paint=locks); fk.tube([(.05, 2.06, .12, .018), (.09, 2.1, .17, .0175), (.12, 2.055, .204, .0145), (.112, 1.995, .204, .012), (.132, 1.955, .188, .0095)])
    for at, bn in (((0, 2.02, .06), 'head'), ((0, 2.2, .06), 'crest1'), ((0, 2.38, -.2), 'crest2'), ((-.05, 2.44, -.66), 'crest3'), ((0, 2.16, -.2), 'crest1'), ((0, 2.24, -.52), 'crest2')): guide(hr, at, bn, .24)

    # ---- scarf: two fat wraps and two tails that catch a wind nobody else feels
    def weave(v, i, t, s):
        v.col[:] *= (.74 + .42 * nz(v, 15))[:, None]; e = np.clip((np.abs(s) - .74) * 9, 0, 1); band = ((np.abs(t - .8) < .018) | (np.abs(t - .86) < .012) | (t > .93)) * 1.
        v.col[:] = fade(v.col, lin(MINT), np.maximum(e * .8, band)); v.col[:] = fade(v.col, lin(DEEP), np.clip(-v.nrm[:, 1] - .15, 0, 1) * .55 + np.clip(.12 - t, 0, 1) * 3)
    for n, S, side, r in (('scA', SA, [(1, .1, .3), (1, .2, .35), (.9, .45, .3), (.86, .5, .1), (.97, .1, .05), (.9, -.35, .3), (.75, -.6, .4)], (.0125, .017, .0185, .0195, .0205, .0195, .005)), ('scB', SB, [(1, -.1, -.2), (1, -.3, -.1), (.85, -.5, -.25), (.8, -.1, -.5), (.75, .4, -.4), (.85, .45, -.1), (.95, .2, .1)], (.0125, .0165, .018, .019, .0195, .0185, .005))):
        t = m.part(n, h=.0286, mat='cloth', col=SCARF, bone=None); ribbons(t, [(np.column_stack([S, r]), side, 5.6, dict(n=30))], weave)
        for i in range(6): guide(t, (np.array(S[i]) + S[i + 1]) / 2, f'{n}{i + 1}', .3)
    sc = m.part('scarf', h=.027, mat='cloth', col=SCARF, k=.012, disp=('ridge', .006, 15), paint=lambda v: (v.col.__imul__((.62 + .5 * nz(v, 17))[:, None]), v.col.__setitem__(slice(None), fade(v.col, lin(DEEP), np.clip(.55 - v.ao, 0, .5) * 1.5))))
    sc.torus((0, 1.662, -.005), .118, .05, ry=.95, ez=.95, rot=(9, 0, 5), bone='chest'); sc.torus((0, 1.727, .0), .096, .04, ez=1.0, rot=(-7, 0, -8), bone='neck'); sc.ellipsoid((.02, 1.665, -.135), (.075, .06, .05), bone='chest'); sc.tube([(-.07, 1.70, .1, .034), (.03, 1.65, .135, .042), (.13, 1.63, .075, .036)], bone='chest')

    # ---- body cloth: quilted plastron and breeches, wrapped shins, soft shoes
    def quilt(v):
        q = np.minimum(np.abs(np.mod((v.y * 1.0 + v.x) * 13, 1) - .5), np.abs(np.mod((v.y * 1.0 - v.x) * 13, 1) - .5)); v.col[:] *= (.62 + 1.1 * np.clip(q * 3.2, 0, .5))[:, None]; v.col[:] *= (.8 + .4 * nz(v, 9))[:, None]
    vs = m.part('vest', h=.031, mat='leather', col='#54434b', k=.07, paint=quilt); vs.ellipsoid((0, 1.5, -.015), (.192, .185, .138), bone='chest'); vs.ellipsoid((0, 1.29, 0), (.142, .17, .115), bone='spine')
    def breech(v): v.col[:] *= (.72 + .5 * nz(v, 11))[:, None]; v.col[:] = fade(v.col, lin(CREAM) * .8, (np.abs(v.z - .02 - (1.04 - v.y) * .09) < .014) * (np.abs(v.x) > .14) * (v.y > .68) * .9)
    lg = m.part('breeches', h=.035, mat='cloth', col=UMBER, k=.05, paint=breech); lg.ellipsoid((0, 1.08, -.005), (.155, .125, .122), bone='hips')
    lg.capsule((.1, 1.03, 0), (.143, .66, .045), .108, .08, bone='legU*', mirror=True); lg.ellipsoid((.125, .84, .012), (.108, .19, .114), bone='legU*', mirror=True); lg.ellipsoid((.143, .66, .046), (.092, .055, .094), bone='legU*', mirror=True, disp=('ridge', .006, 16))
    def dusty(v): v.col[:] *= (.76 + .42 * nz(v, 21))[:, None]; v.col[:] = fade(v.col, lin(DUST), np.clip((.2 - v.y) * 5, 0, 1) * (.25 + .5 * nz(v, 14, 5))); v.col[:] = fade(v.col, lin('#2a1c18'), np.clip(.5 - v.ao, 0, .5))
    sh = m.part('shins', h=.03, mat='cloth', col='#83765f', k=.04, mirror=True, bone='legL*', disp=('rings', .005, 20), paint=dusty); sh.capsule((.145, .62, .05), (.16, .2, -.048), .07, .045); sh.ellipsoid((.15, .46, .0), (.064, .125, .074))
    kb = m.part('kneeband', h=.026, mat='leather', col=LEA, mirror=True, bone='legL*', rigid=True); kb.torus((.146, .605, .05), .078, .0145, ry=1.3, rot=(-7, 0, 3)); kb.torus((.157, .27, -.022), .056, .0125, ry=1.4, rot=(-9, 0, 0))
    so = m.part('shoes', h=.027, mat='leather', col=LEA, k=.04, mirror=True, bone='foot*', paint=dusty)
    with so.group():
        so.capsule((.16, .2, -.05), (.162, .13, -.08), .05, .052); so.capsule((.162, .125, -.075), (.172, .06, .09), .05, .056); so.ellipsoid((.176, .045, .13), (.062, .044, .09)); so.tube([(.178, .046, .17, .045), (.182, .042, .235, .031), (.186, .075, .29, .017), (.188, .115, .3, .004)]); so.plane((0, -1, 0), .004, op='clip', k=.006)
    pp = m.part('piping', h=.017, mat='cloth', col=MINT, mirror=True, bone='foot*', paint=lambda v: v.col.__imul__(.62)); pp.tube([(.205, .19, .0, .011), (.17, .165, .035, .012), (.128, .185, -.005, .011)], n=10); pp.tube([(.172, .15, .04, .011), (.176, .108, .1, .011), (.18, .088, .17, .009)], n=8)
    aw = m.part('anklewing', h=.0275, mat='feather', col='#c4bca6', mirror=True, bone='awing*')
    st = np.array([.196, .225, -.07]); it = []
    for i, (az, L) in enumerate(((8, .27), (34, .275), (60, .25), (88, .2))): c, q = np.cos(np.radians(az)), np.sin(np.radians(az)); D1 = np.array([q, .0, -c]); it.append(([(*st, .011), (*(st + D1 * L * .36 + [0, L * .2, 0]), .0175), (*(st + D1 * L * .72 + [0, L * .52, 0]), .0165), (*(st + D1 * L + [0, L * 1.02, 0]), .008)], (c, .35, q), 2.1, dict(n=9)))
    ribbons(aw, it, lambda v, i, t, s: v.col.__setitem__(slice(None), fade(fade(v.col * (.84 + .08 * i)[:, None], lin(SCARF), np.clip((t - .66) * 9, 0, 1)), lin('#5d5444'), np.clip(.5 - v.ao, 0, .5))), mir=True)

    # ---- the half-coat: lapel runs from the left of the throat to the right hip; right shoulder stays bare
    CP, CN = np.array([.03, 1.7, 0]), np.array([-.95, .312, 0])
    def felt(v):
        v.col[:] *= (.7 + .5 * nz(v, 8, 1))[:, None]; v.col[:] = fade(v.col, lin(SCARF), np.clip(v.nrm[:, 1] * .55, 0, .5)); v.col[:] = fade(v.col, lin(DEEP), np.clip(.55 - v.ao, 0, .5) * 1.2)
    ct = m.part('coat', h=.034, mat='cloth', col=TEAL, k=.06, paint=felt)
    with ct.group():
        ct.ellipsoid((0, 1.505, -.015), (.209, .2, .157), bone='chest'); ct.ellipsoid((0, 1.28, 0), (.155, .19, .13), bone='spine'); ct.ellipsoid((.1, 1.625, -.02), (.145, .075, .1), bone='chest'); ct.plane(CN, CP, op='clip', k=.008); ct.plane((0, -1, 0), 1.11, op='clip', k=.01)
    ct.capsule((.2, 1.595, -.015), tuple(ELB), .098, .088, bone='armU.L', k=.07); ct.ellipsoid(tuple(ELB), (.088, .085, .088), bone='armL.L', k=.05)
    cu = m.part('cuff', h=.033, mat='cloth', col=TEAL, paint=lambda v: (felt(v), v.col.__setitem__(slice(None), fade(v.col, lin(DEEP), (v.nrm @ FD > .55) * .85))), bone='armL.L')
    CE = WRI - FD * .015
    with cu.group(): sleeve(cu, ELB - FD * .02, CE, .085, .128, rnd=.01); sleeve(cu, WRI - FD * .1, CE + FD * .05, .06, .125, op='sub')
    # winged sleeve: long primaries and short coverts hung off the forearm
    wg = m.part('sleevewing', h=.0295, mat='cloth', col='#1f6b78', bone=None); it = []
    for i in range(5):
        k = i / 4; a = ELB + (WRI - ELB) * (.0 + .92 * k); L = .44 + .34 * k; D1 = unit([.3 + .25 * k, -.62, -.72])
        it.append(([(*(a + [.02, .0, -.05]), .014), (*(a + D1 * L * .34 + [.03, .05, 0]), .0185), (*(a + D1 * L * .72 + [.05, .05, -.02]), .0185), (*(a + D1 * L * 1.06 + [.05 + .06 * k, .09, -.07]), .006)], [(.62, -.7, .25), (.66, -.55, .4), (.75, -.35, .5), (.8, -.1, .55)], 4.7, dict(n=14)))
    ribbons(wg, it, lambda v, i, t, s: v.col.__setitem__(slice(None), fade(fade(fade(v.col * (.74 + .5 * nz(v, 14))[:, None] * (.8 + .3 * (i % 2))[:, None], lin(DEEP), np.clip(-v.nrm[:, 1] - .3, 0, 1) * .5), lin(MINT), np.clip((t - .74) * 9, 0, 1)), lin(CREAM), (np.abs(s) < .13) * (t > .15) * (t < .74) * .8)))
    for at, bn in ((ELB + [.1, -.1, .0], 'slv1'), ((.64, .98, -.27), 'slv2'), ((.8, .82, -.56), 'slv3'), ((.55, 1.1, -.25), 'slv2')): guide(wg, at, bn, .3)
    cv = m.part('coverts', h=.025, mat='cloth', col=SCARF, bone='armL.L')
    ribbons(cv, [([(*(a + [.0, .06, -.045]), .013), (*(a + [.04, .0, -.11]), .0165), (*(a + [.06, -.1 - .03 * k, -.2 - .03 * k]), .004)], (.6, -.7, .3), 4.2, dict(n=9)) for k in np.linspace(0, 1, 4) for a in [ELB + (WRI - ELB) * (.02 + .84 * k)]], lambda v, i, t, s: v.col.__setitem__(slice(None), fade(v.col * (.68 + .45 * nz(v, 15))[:, None], lin(MINT), (np.abs(s) > .72) * .7 + (t > .85) * .8)))
    # shoulder feathers
    sf = m.part('shoulderwing', h=.0272, mat='cloth', col=SCARF, bone='clav.L'); it = []
    for i, a in enumerate(np.radians((-62, -34, -4, 26, 56))):
        c, s_ = np.cos(a), np.sin(a); it.append(([(.07 + .02 * c, 1.692, .055 * s_ - .02, .014), (.19 + .03 * c, 1.722, .12 * s_ - .02, .0185), (.25 + .09 * c, 1.655, .19 * s_ - .02, .0185), (.27 + .16 * c, 1.53 + .02 * (i % 2), .25 * s_ - .02, .0045)], (-s_ * .6, 0, 1), 4.3, dict(n=12)))
    ribbons(sf, it, lambda v, i, t, s: v.col.__setitem__(slice(None), fade(fade(v.col * (.6 + .4 * nz(v, 15) + .2 * (i % 2))[:, None], lin(MINT), (np.abs(s) > .74) * .75 + (t > .88) * .9), lin(DEEP), np.clip(.5 - v.ao, 0, .5))))
    # coat tails: three swallow-tail panels
    tl_ = m.part('coattails', h=.0335, mat='cloth', col=TEAL, bone=None)
    ribbons(tl_, [([(.13, 1.14, .045, .017), (.185, .93, .03, .019), (.255, .7, -.02, .019), (.36, .42, -.12, .004)], [(-.25, 0, 1), (-.15, -.1, 1), (0, -.2, 1), (.2, -.3, .9)], 6.6, dict(n=14)),
                  ([(.075, 1.14, -.11, .016), (.105, .9, -.2, .019), (.15, .62, -.32, .0195), (.24, .26, -.52, .004)], [(1, 0, .55), (1, 0, .5), (1, -.1, .4), (1, -.2, .3)], 6.8, dict(n=16)),
                  ([(-.075, 1.14, -.11, .016), (-.095, .93, -.19, .0185), (-.12, .72, -.29, .018), (-.19, .47, -.44, .004)], [(1, 0, -.55), (1, 0, -.4), (1, .1, -.3), (1, .2, -.2)], 6.4, dict(n=14))],
            lambda v, i, t, s: v.col.__setitem__(slice(None), fade(fade(fade(v.col * (.68 + .5 * nz(v, 10))[:, None], lin(DEEP), (np.where(i == 0, -v.nrm[:, 0], v.nrm[:, 2]) > .25) * .8), lin(CREAM), (np.abs(np.abs(s) - .84) < .1) * .8 * (t < .97)), lin(DUST), np.clip((.5 - v.y) * 2.2, 0, .45))))
    for at, bn in (((.17, .98, .03), 'coL1'), ((.29, .6, -.05), 'coL2'), ((.0, 1.02, -.15), 'coB1'), ((.1, .74, -.27), 'coB2'), ((-.1, .78, -.26), 'coB2'), ((.19, .42, -.42), 'coB3'), ((-.16, .55, -.38), 'coB3')): guide(tl_, at, bn, .3)
    # trims: lapel piping, crescent clasps, cuff
    tr = m.part('trim', h=.0225, mat='cloth', col='#a9b8a6', bone='chest', paint=lambda v: v.col.__imul__((.7 + .4 * nz(v, 30))[:, None]))
    L = lambda y, z: np.array([CP[0] + .012 - (1.7 - y) * .3284, y, z]); fr = stick(ct, [L(y, .3) for y in np.linspace(1.67, 1.17, 12)], (0, 0, -1), .004); bk = stick(ct, [L(y, -.32) for y in np.linspace(1.67, 1.17, 12)], (0, 0, 1), .004); rope(tr, fr, .018, n=24); rope(tr, bk, .018, n=24)
    hoop(tr, CE, .124, .014, np.column_stack([RH[:, 0], RH[:, 1], RH[:, 2]]), bone='armL.L')
    cs = m.part('clasps', h=.0115, mat='steel', col=SIL, bone='chest', rigid=True, paint=oldgold)
    for i in (3, 6, 9): q = fr[min(i, len(fr) - 1)]; cs.tube([(q[0] - .012, q[1] + .034, q[2] + .004, .003), (q[0] + .03, q[1] + .02, q[2] + .016, .0105), (q[0] + .03, q[1] - .02, q[2] + .016, .0105), (q[0] - .012, q[1] - .034, q[2] + .004, .003)], n=10)
    # sash, buckle, and the sailor's rope: three winds still knotted, the fourth knot undone
    ss = m.part('sash', h=.028, mat='cloth', col='#8d8069', bone='hips', disp=('ridge', .005, 13), paint=lambda v: v.col.__imul__((.6 + .5 * nz(v, 19))[:, None])); ss.cyl((0, 1.165, -.002), .172, .042, ez=.83, rnd=.022, bone='spine'); ss.cyl((0, 1.115, -.002), .176, .035, ez=.83, rnd=.02, rot=(0, 0, -5))
    bu = m.part('buckle', h=.0125, mat='steel', col=SIL, bone='hips', rigid=True, paint=oldgold); bu.tube([(.045, 1.195, .143, .004), (-.03, 1.18, .158, .0165), (-.05, 1.135, .158, .02), (-.02, 1.095, .156, .0155), (.045, 1.09, .144, .004)], n=14)
    rp = m.part('windrope', h=.0155, mat='leaf', col='#9b8258', bone=None, paint=lambda v: v.col.__imul__((.6 + .7 * nz(v, 40))[:, None])); rp.tube([(-.115, 1.14, .125, .012), (-.15, 1.06, .142, .012), (-.166, .93, .135, .012), (-.172, .77, .13, .0115)])
    for i, (x, y, z) in enumerate(((-.145, 1.065, .142), (-.16, .975, .14), (-.168, .885, .134))): rp.ellipsoid((x, y, z), (.029, .022, .028), rot=(0, 0, 14)); rp.torus((x, y, z), .021, .0095, rot=(25, 0, 30 - 30 * i))
    for dx, dz in ((-.03, .0), (.0, .022), (.028, -.012)): rp.tube([(-.172, .785, .13, .0095), (-.172 + dx * .6, .74, .13 + dz * .6, .008), (-.172 + dx * 1.3, .69, .13 + dz, .0025)], n=7)
    guide(rp, (-.15, 1.05, .13), 'rope1', .2); guide(rp, (-.17, .8, .13), 'rope2', .2)
    kn = m.part('knotglow', h=.0125, mat='glow', col=GLOW, bone=None, noAO=True); [kn.torus((x, y, z), .0275, .0048, rot=(70, 0, 20), bone=bn) for x, y, z, bn in ((-.145, 1.065, .142, 'rope1'), (-.16, .975, .14, 'rope1'), (-.168, .885, .134, 'rope2'))]

    # ---- blades: two halves of a broken moon, fracture ends facing each other
    out = spline([(-.47, -.21), (-.485, -.05), (-.435, .11), (-.31, .235), (-.15, .3), (.03, .312), (.2, .275), (.335, .175), (.41, .04)], 26); inn = spline([(.285, .005), (.2, .062), (.1, .092), (0, .096), (-.12, .08), (-.24, .03), (-.36, -.06)], 15)
    poly = np.vstack([out, [(.425, -.045), (.39, -.02), (.372, -.085), (.335, -.04), (.312, -.075)], inn])
    def moon(v):
        q = (v.pos * [1, 1, 1] - GRIP * np.where(v.x[:, None] < 0, [-1, 1, 1], 1.)); q = q * np.where(v.x[:, None] < 0, [-1, 1, 1], 1.); u, w = q @ GA, q @ FD; n = nz(v, 9, 2)
        v.col[:] *= (.7 + .5 * nz(v, 24))[:, None]; v.col[:] = fade(v.col, lin('#4f5d66'), np.clip(n * 2.2 - 1.0, 0, 1) * .75)
        for a, c, r in ((-.27, .1, .05), (-.02, .2, .062), (.2, .165, .045), (-.14, .16, .028), (.09, .25, .026), (-.385, -.02, .03)): d = np.hypot(u - a, w - c) / r; v.col[:] = fade(v.col, lin('#39464f'), np.clip((1 - d) * 4, 0, 1) * .62); v.col[:] = fade(v.col, lin('#b9c3c6'), np.clip(1 - np.abs(d - 1.12) * 5, 0, 1) * .6)
        rad = np.hypot(u * .72, w + .02); ed = (rad > .3) & (u < .39); v.col[ed] = lin('#93a6b4'); v.mat[ed] = _kit.MAT_ID['steel']; g = np.clip((u - .33) * 9, 0, 1) * np.clip((.03 - w) * 14, 0, 1); v.col[:] = fade(v.col, lin(GLOW), g); v.em[:] += g * 1.1
    bl = m.part('moonblade', h=.0264, mat='bone', col='#a7aaa2', bone='blade*', mirror=True, rigid=True, paint=moon); F = Frame(bl, GRIP, RB); F.extrude(poly, .027, bevel=.34, ridge=.012)
    for a, c, r in ((-.27, .1, .05), (-.02, .2, .062), (.2, .165, .045)):
        for s in (1, -1): F.ellipsoid((a, c, s * .033), (r, r, .013), op='sub', k=.006)
    ck = m.part('mooncrack', h=.0135, mat='glow', col=GLOW, bone='blade*', mirror=True, rigid=True, noAO=True); F = Frame(ck, GRIP, RB)
    for pts in ([(.36, -.03, 0, .0042), (.335, .03, 0, .0048), (.3, .06, 0, .0046), (.275, .12, 0, .0045), (.235, .135, 0, .002)], [(.335, .03, 0, .0044), (.35, .075, 0, .004), (.335, .115, 0, .0018)]): F.tube(pts, flat=6.4, side=(0, 0, 1), n=4 * (len(pts) - 1))
    gp = m.part('grip', h=.017, mat='leather', col='#4a2f24', bone='blade*', mirror=True, rigid=True); F = Frame(gp, GRIP, RB); F.tube([(-.098, 0, 0, .0175), (0, -.004, 0, .021), (.098, 0, 0, .0175)], disp=('rings', .003, 40))
    gs = m.part('gripmetal', h=.0215, mat='gold', col=BRASS, bone='blade*', mirror=True, rigid=True, paint=oldgold); F = Frame(gs, GRIP, RB)
    for s in (1, -1): F.tube([(s * .085, -.004, 0, .017), (s * .125, .012, 0, .0175), (s * .148, .06, 0, .017), (s * .16, .115, 0, .021)], n=10); F.sphere((s * .118, -.008, 0), .0235)

    # ---- the fourth wind: a knee-high dust devil wearing a scrap of stolen scarf
    def grit(v): r = np.hypot(v.x - DV[0], v.z - DV[2]); v.col[:] *= (.6 + .6 * nz(v, 16))[:, None]; v.col[:] = fade(v.col, lin('#8c7a5c'), np.clip(.75 - v.y * 2.1, 0, .8)); v.col[:] = fade(v.col, lin('#22302f'), np.clip(.5 - v.ao, 0, .5) * 1.3); v.em[:] += np.clip(v.y * .4 - .05, 0, .16)
    dv = m.part('devil', h=.0265, mat='feather', col='#7f978a', rigid=True, k=0, paint=grit); X = lambda x, y, z: (DV[0] + x, y, DV[2] + z)
    dv.revolve([(0, .03), (.03, .03), (.075, .2), (.13, .4), (0, .4)], at=X(0, 0, 0), bone='devF', col='#1c2c2e')
    for j, (y, R, r, bn, c) in enumerate(((.035, .022, .026, 'dev1', '#7d6a4c'), (.105, .05, .033, 'dev1', '#83775a'), (.185, .083, .039, 'dev2', '#83877a'), (.275, .122, .044, 'dev2', '#7f978a'), (.375, .163, .05, 'dev3', '#86ada0'))):
        P = []
        for t, w in ((0, .3), (.14, .85), (.36, 1.08), (.6, 1.1), (.8, .85), (1, .27)): a = j * 2.3 + t * 7.0; q = R * (.9 + .12 * t) + (.06 + .5 * R) * max(0, t - .72) / .28; P.append((*X(q * np.sin(a), y + .012 * t + .05 * max(0, t - .7), q * np.cos(a)), r * w))
        dv.tube(P, flat=1.15, side=(0, 1, 0), bone=bn, n=20, col=c)
    dv.tube([(*X(q * np.sin(a), .43 + .035 * t, q * np.cos(a)), r) for t, a, q, r in ((0, 0, .17, .014), (.3, 1.9, .125, .034), (.6, 3.8, .075, .034), (.85, 5.4, .03, .028), (1, 6.4, .0, .02))], bone='dev3', col='#a5cdbd', n=20)
    ar = m.part('devilarm', h=.028, mat='feather', col='#8fb8a9', bone='devA', rigid=True, paint=lambda v: v.col.__imul__((.7 + .5 * nz(v, 18))[:, None]))
    ar.tube([(*X(.02, .4, -.02), .05), (*X(-.02, .53, .0), .04), (*X(.0, .66, .05), .034), (*X(.03, .78, .1), .03), (*X(.03, .84, .19), .026), (*X(.0, .79, .25), .021), (*X(-.02, .73, .22), .013)], flat=1.3, side=(1, 0, 0), n=22)
    ds = m.part('devilscarf', h=.029, mat='cloth', col=SCARF, bone='devF', rigid=True, paint=lambda v: v.col.__imul__((.6 + .5 * nz(v, 25))[:, None])); ds.torus(X(0, .325, 0), .158, .024, ry=1.2, rot=(8, 0, -6)); ds.tube([(*X(.1, .32, -.13), .02), (*X(.15, .35, -.21), .024), (*X(.17, .3, -.3), .023), (*X(.23, .29, -.38), .013)], flat=1.9, side=(.5, .8, .2)); ds.ellipsoid(X(.1, .3, -.14), (.028, .026, .024))
    de = m.part('devilsocket', h=.02, mat='void', col='#0d1a1a', bone='devF', rigid=True, noAO=True); de.ellipsoid(X(.066, .4, .188), (.045, .034, .028), rot=(-20, 20, 14)); de.ellipsoid(X(-.066, .4, .188), (.045, .034, .028), rot=(-20, -20, -14))
    dg = m.part('devileyes', h=.0085, mat='glow', col='#c9fff4', bone='devF', rigid=True, noAO=True); dg.ellipsoid(X(.064, .397, .212), (.024, .0125, .012), rot=(-20, 20, 24)); dg.ellipsoid(X(-.064, .397, .212), (.024, .0125, .012), rot=(-20, -20, -24))
    lf = m.part('leaves', h=.0165, mat='leaf', col='#9a7433', rigid=True)
    for a, R, y, bn, c in ((40, .27, .44, 'dev3', '#a06a2c'), (165, .3, .42, 'dev3', '#5f8a4a'), (285, .26, .5, 'dev3', '#a88a3a')):
        a = np.radians(a); lf.extrude([(0, .05), (.026, .015), (.022, -.02), (0, -.05), (-.022, -.02), (-.026, .015)], .007, at=(DV[0] + R * np.sin(a), y, DV[2] + R * np.cos(a)), rot=(70, np.degrees(a) + 90, 20), bone=bn, col=c, curve=14)
    return m
