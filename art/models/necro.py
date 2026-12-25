"""Necrothurge: a lich-abbot who ate for four hundred years and has not walked for most of them. Six dead men's arms do it for him."""
import contextlib, io, tempfile
from sculpt import *

# ---------------------------------------------------------------- high poly -> low poly
_JS = r"""import fs from 'fs'; import { MeshoptSimplifier as S } from 'meshoptimizer'; await S.ready;
const [, f, nv, nt, na, budget] = process.argv, V = +nv, T = +nt, A = +na, b = fs.readFileSync(f), ab = b.buffer.slice(b.byteOffset, b.byteOffset + b.length);
const pos = new Float32Array(ab, 0, V * 3), att = new Float32Array(ab, V * 12, V * A), idx = new Uint32Array(ab, V * (12 + A * 4), T * 3);
let lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (let i = 0; i < V * 3; i++) { lo[i % 3] = Math.min(lo[i % 3], pos[i]); hi[i % 3] = Math.max(hi[i % 3], pos[i]); }
const w = new Array(A).fill(1 / Math.max(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2])), count = x => new Set(x).size;
let a = 0, c = T * 3, best = null; for (let k = 0; k < 9; k++) { const mid = k ? Math.round((a + c) / 6) * 3 : Math.min(T, Math.round(budget * 2)) * 3; const [r] = S.simplifyWithAttributes(idx, pos, 3, att, A, w, null, mid, 1, ['Regularize']); const n = count(r); if (n <= +budget) { a = mid; best = r; if (n > budget * .985) break; } else c = mid; }
fs.writeFileSync(f, Buffer.from(best.buffer, best.byteOffset, best.byteLength));"""

class Lean(Model):
    """Sculpt fine, then decimate to a vertex budget by visible error (shape, normals, colour, glow, skinning), so plates cost little and faces keep their verts.
    m.budget = verts, m.keep = {'part': n} makes errors on that part count n times as much."""
    budget, keep = 8000, {}
    def build(s, out, **kw):
        t0, log = time.time(), io.StringIO()
        with contextlib.redirect_stdout(log): fn = Model.build(s, out, **kw)
        rep = [(a, int(b)) for a, b in (x.rsplit(':', 1) for x in log.getvalue().split('|')[-1].split())]
        raw = open(fn, 'rb').read(); jl = int.from_bytes(raw[:4], 'little'); hd = json.loads(raw[4:4 + jl]); n, nt = hd['nv'], hd['nt']
        rec = np.frombuffer(raw, _REC, n, 4 + jl); tri = np.frombuffer(raw, '<u4', nt * 3, 4 + jl + n * 20); part = np.repeat(np.arange(len(rep)), [c for _, c in rep])
        k = np.array([s.keep.get(a, 1.0) for a, _ in rep])[part][:, None]; w = rec['w1'][:, None] / 255.0; bp = np.array([p for _, _, p in s.bn])
        major = np.array([np.bincount(rec['mat'][part == i]).argmax() for i in range(len(rep))])[part]
        att = np.hstack([rec['n'] / 127 * .013, rec['c'] / 255 * .05, rec['ao'][:, None] / 255 * .014, (rec['cu'][:, None] / 127.0 - 1) * .008, rec['em'][:, None] / 64 * .03, 4 * w * (1 - w) * .035, (bp[rec['b0']] * (1 - w) + bp[rec['b1']] * w) * .05, (rec['mat'] != major)[:, None] * .05])
        tmp = tempfile.mktemp('.lean'); pos = rec['p'] / 65535 * hd['ext']
        try:
            with open(tmp, 'wb') as f: f.write((pos * k).astype('<f4').tobytes()); f.write((att * k).astype('<f4').tobytes()); f.write(tri.tobytes())
            subprocess.check_call(['node', '--input-type=module', '-e', _JS, tmp, str(n), str(nt), str(att.shape[1]), str(s.budget)], cwd=os.path.join(HERE, '..', '..')); t = np.fromfile(tmp, '<u4')
        finally:
            if os.path.exists(tmp): os.remove(tmp)
        used = np.zeros(n, bool); used[t] = True; mp = np.cumsum(used) - 1; hd['nv'], hd['nt'] = int(used.sum()), len(t) // 3
        j = json.dumps(hd).encode(); j += b' ' * (-len(j) % 4)
        with open(fn, 'wb') as f: f.write(len(j).to_bytes(4, 'little')); f.write(j); f.write(rec[used].tobytes()); f.write(mp[t].astype('<u4').tobytes())
        got = np.bincount(part[used], minlength=len(rep)); print(f"{s.name}: {n} -> {hd['nv']} verts {hd['nt']} tris {len(s.bn)} bones in {time.time() - t0:.1f}s | " + ' '.join(f'{a}:{c}>{g}' for (a, c), g in zip(rep, got)))
        return fn
_REC = np.dtype([('p', '<u2', 3), ('mat', 'u1'), ('w1', 'u1'), ('n', 'i1', 3), ('ao', 'u1'), ('c', 'u1', 3), ('cu', 'u1'), ('b0', 'u1'), ('b1', 'u1'), ('em', 'u1'), ('x', 'u1')])

def weigh(m, v, s, chain, where=None):
    """hand-painted weights: s = position of each vertex along a chain [(pos, bone), ...] (ascending)"""
    A = v.nrm.base; p = np.array([c[0] for c in chain], float); ids = np.array([m.bi[c[1]] for c in chain])
    i = np.clip(np.searchsorted(p, s) - 1, 0, len(p) - 2); f = np.clip((s - p[i]) / (p[i + 1] - p[i]), 0, 1); a, b = ids[i], ids[i + 1]; w = f > .5
    q = np.ones(len(s), bool) if where is None else where
    A[q, 9] = np.where(w, b, a)[q]; A[q, 10] = np.where(w, a, b)[q]; A[q, 11] = np.where(w, 1 - f, f)[q]

ROBE, DARK, GOLD, BONE, FLESH, WOOD, SOUL, TEAM = '#4a2968', '#20162c', '#b8893a', '#c4b48e', '#8f9f76', '#3a2530', '#58ff78', '#cfcfcf'
# arm-legs: shoulder, elbow, wrist (left side, mirrored), bone tint: every pair comes from a different grave
ARMS = {'A': ((.42, .62, .40), (.90, .96, .74), (.96, .15, 1.0), '#cdbf9a'), 'B': ((.54, .62, -.06), (1.10, 1.02, -.02), (1.24, .15, .04), '#b3a583'), 'C': ((.42, .62, -.50), (.90, .96, -.82), (.96, .15, -1.06), '#bfae96')}
# the giant's hand that holds the canopy: finger -> (degrees from forward, reach)
FING = {1: (-64, .98), 2: (-32, 1.08), 3: (0, .93), 4: (32, 1.08), 5: (64, .98)}
WR = (0, 2.24, -.94)
dome = lambda x, z: 1.62 + .70 * np.sqrt(np.clip(1 - (x / 1.18) ** 2 - ((z + .5) / 1.05) ** 2, .02, 1))

def make():
    B = {
        'root': (None, (0, 0, 0)), 'throne': ('root', (0, .74, -.05)), 'hips': ('throne', (0, .92, 0)), 'spine': ('hips', (0, 1.04, 0)), 'belly': ('spine', (0, 1.02, .1)), 'chest': ('spine', (0, 1.32, .02)),
        'neck': ('chest', (0, 1.45, .14)), 'head': ('neck', (0, 1.54, .28)), 'jaw': ('head', (0, 1.52, .34)),
        'armU*': ('chest', (.38, 1.4, .06)), 'armL*': ('armU*', (.68, 1.16, .2)), 'hand*': ('armL*', (.72, 1.2, .54)),
        'staff': ('hand.R', (-.74, 1.2, .62)), 'flame': ('staff', (-.8, 2.02, .58)), 'flame2': ('flame', (-.81, 2.22, .56)),
        'book': ('belly', (0, 1.22, .5)), 'canopy': ('throne', WR), 'cens*': ('throne', (.6, 2.02, -.02)), 'drape': ('hips', (0, .84, .56)), 'drape2': ('drape', (0, .6, .66)),
    }
    for i, (a, R) in FING.items(): a = np.radians(a); B[f'gf{i}'] = ('canopy', (np.sin(a) * .12, 2.27, WR[2] + np.cos(a) * .12))
    B['cens*'] = ('gf4', (.58, 2.0, -.0)); del B['cens*']; B['cens.L'] = ('gf4', (.58, 2.02, .0)); B['cens.R'] = ('gf2', (-.58, 2.02, .0))
    for k, (S, E, W, _) in ARMS.items(): B[f'arm{k}*'] = ('throne', S); B[f'fore{k}*'] = (f'arm{k}*', E); B[f'foot{k}*'] = (f'fore{k}*', W)
    m = Lean('necro', B, 2.3, bounds=((-1.75, -.1, -1.7), (1.75, 2.75, 1.65)), info={'cast': [-.8, 2.2, .58, 'flame'], 'mouth': [0, 1.5, .5]})
    m.budget = 7950; m.keep = {'head': 2.6, 'chins': 1.6, 'teeth': 2, 'eyes': 1.6, 'cloth': 1.5, 'mitre': 1.6, 'hands': 1.6, 'pages': 1.3, 'wood': .55, 'palms': .85, 'hand': .8, 'chains': .7}

    # ---- six arms, too long, all from different graves
    grime = lambda v: v.col.__imul__(np.clip(.42 + v.y * .7 + .16 * np.sin(v.x * 23 + v.y * 31) * np.sin(v.z * 27), .4, 1.05)[:, None])
    ab = m.part('arms', h=.034, mat='bone', mirror=True, k=.03, paint=grime); hd = m.part('palms', h=.0245, mat='bone', mirror=True, k=.022, paint=lambda v: v.col.__imul__(np.clip(.5 + v.y * 3, .5, 1)[:, None])); cf = m.part('cuffs', h=.03, mat='iron', col='#5c5664', mirror=True, rigid=True)
    for k, (S, E, W, tint) in ARMS.items():
        S, E, W = map(np.array, (S, E, W)); u, f, h_ = f'arm{k}*', f'fore{k}*', f'foot{k}*'; o = np.array([W[0], 0, W[2]]); o = o / np.linalg.norm(o); q = np.array([-o[2], 0, o[0]])
        ab.tube([(*S, .08), (*(S * .6 + E * .4), .046), (*(S * .2 + E * .8), .05), (*E, .072)], bone=u, n=8, col=tint); ab.ellipsoid(E + q * .05, (.062, .07, .062), bone=u, col=tint); ab.ellipsoid(E - q * .05, (.062, .07, .062), bone=u, col=tint); ab.ellipsoid(E + o * .05 + (0, .05, 0), (.055, .06, .055), bone=f, col=tint)
        for s in (1, -1): ab.tube([(*(E + q * .034 * s), .05), (*(E * .5 + W * .5 + q * .06 * s), .031), (*(W + (0, .05, 0) + q * .032 * s), .046)], bone=f, n=6, col=tint)
        hd.ellipsoid(W + (0, -.035, 0) + o * .035, (.07, .045, .07), bone=h_, col=tint)
        for i in range(4):
            j = i - 1.5; hd.tube([(*(W + o * .05 + q * j * .04 + (0, -.03, 0)), .03), (*(W + o * .16 + q * j * .078 + (0, -.002 - abs(j) * .008, 0)), .029), (*(W + o * .26 + q * j * .115 + (0, -.06, 0)), .025), (*(W + o * .31 + q * j * .132 + (0, -.142, 0)), .012)], bone=h_, n=7, k=.012, col=tint)
        hd.tube([(*(W + q * .05 + (0, -.04, 0)), .028), (*(W + q * .15 + o * .05 + (0, -.04, 0)), .026), (*(W + q * .2 + o * .11 + (0, -.138, 0)), .012)], bone=h_, n=5, k=.012, col=tint)
        cf.capsule(W + (E - W) * .1, W + (E - W) * .2, .08, .085, bone=f, shell=.03)

    # ---- palanquin: a chapel on hands
    wd = m.part('wood', h=.05, mat='wood', col=WOOD, bone='throne', rigid=True)
    wd.box((0, .72, -.07), (.56, .075, .56), rnd=.03); wd.box((0, .61, -.07), (.42, .06, .44), rnd=.03); wd.extrude([(-.5, -.5), (.5, -.5), (.6, .15), (.5, .42), (.22, .56), (0, .7), (-.22, .56), (-.5, .42), (-.6, .15)], .05, at=(0, 1.26, -.6), rot=(-9, 0, 0), rnd=.01)
    wd.box((.6, 1.02, -.24), (.07, .055, .34), rnd=.02, mirror=True); wd.box((.6, .87, -.46), (.055, .12, .06), rnd=.015, mirror=True); wd.box((.6, .87, .0), (.05, .12, .05), rnd=.015, mirror=True)
    gt = m.part('gilt', h=.03, mat='gold', col=GOLD, bone='throne', rigid=True)
    with gt.group(): gt.box((0, .765, -.07), (.6, .034, .6), rnd=.02); gt.box((0, .8, -.07), (.52, .1, .52), rnd=.03, op='sub')
    gt.tube([(x * 1.02, 1.26 + y * .985, -.6 - y * .158, .036) for x, y in [(-.52, .0), (-.6, .15), (-.5, .42), (-.22, .56), (0, .7), (.22, .56), (.5, .42), (.6, .15), (.52, .0)]], n=30); gt.sphere((.6, 1.05, .12), .078, mirror=True)
    cd = m.part('candles', h=.022, mat='bone', col='#b9a988', bone='throne', mirror=True, rigid=True, k=.015); cg = m.part('wicks', h=.017, mat='glow', col=SOUL, bone='throne', mirror=True, rigid=True, noAO=True)
    for x, z, y, L in ((.56, -.58, .8, .22), (.49, -.63, .8, .14), (.6, -.42, 1.08, .13), (.56, .46, .8, .1), (.49, .5, .8, .05)): cd.capsule((x, y - .02, z), (x, y + L, z), .042, .03); cg.tube([(x, y + L + .03, z, .017), (x, y + L + .06, z, .02), (x, y + L + .115, z, .003)], n=4)

    # ---- the abbot: a hill of robes
    def folds(v): v.col[:] *= (.6 + .5 * (.5 + .5 * np.sin(np.arctan2(v.x, v.z + .1) * 13 + 2 * np.sin(v.y * 6))) * np.clip((1.5 - v.y) * 2, .3, 1))[:, None]
    rb = m.part('robe', h=.042, mat='cloth', col=ROBE, k=.12, paint=folds)
    rb.ellipsoid((0, 1.0, .14), (.56, .4, .53), bone='belly'); rb.ellipsoid((0, .9, -.02), (.52, .2, .48), bone='hips'); rb.ellipsoid((0, 1.32, .02), (.43, .26, .34), bone='chest'); rb.ellipsoid((.24, .84, .44), (.18, .13, .22), bone='hips', mirror=True)
    dr = m.part('drape', h=.034, mat='cloth', col=ROBE, k=.02, paint=lambda v: (folds(v), weigh(m, v, -v.y, [(-.86, 'drape'), (-.62, 'drape'), (-.34, 'drape2')]))); dr.skirt((0, .92, .22), .46, .6, .6, folds=11, amp=.05, arc=(0, 27), bone='drape')
    cp = m.part('mozzetta', h=.04, mat='cloth', col=DARK, bone='chest', k=.05)
    with cp.group(): cp.cone((0, 1.36, .03), .56, .22, .14, ez=.86, rnd=.05, shell=.045); cp.plane((0, -1, 0), 1.215, op='clip')
    cp.torus((0, 1.48, .13), .185, .062, rot=(18, 0, 0), col='#847a86', mat='fur')
    tr = m.part('trim', h=.026, mat='gold', col=GOLD, rigid=True)  # every hem is real geometry: crisp and cheap
    tr.torus((0, 1.225, .03), .595, .021, ez=.862, ry=1.5, bone='chest'); tr.tube([(.13, 1.2, .62, .026), (.17, 1.0, .665, .026), (.16, .84, .6, .026)], flat=1.9, side=(1, 0, .2), mirror=True, n=8, bone='belly')
    ht = m.part('hem', h=.024, mat='gold', col=GOLD, bone='drape2', rigid=True); ht.tube([(.6 * np.sin(a) * 1.0, .335, .22 + .615 * np.cos(a), .024) for a in np.radians(np.linspace(-26, 26, 9))], n=16); ht.torus((0, .57, .83), .085, .022, rot=(76, 0, 0), bone='drape'); m.part('slit', h=.016, mat='glow', col=SOUL, bone='drape', rigid=True, noAO=True).ellipsoid((0, .57, .845), (.022, .07, .02), rot=(-14, 0, 0))
    sl = m.part('sleeves', h=.034, mat='cloth', col=ROBE, mirror=True, k=.05, paint=lambda v: v.col.__imul__((.8 + .3 * np.sin(v.y * 34 + v.z * 25))[:, None])); sl.capsule((.38, 1.4, .06), (.66, 1.17, .19), .165, .135, bone='armU*')
    with sl.group(k=.05): sl.capsule((.68, 1.16, .16), (.715, 1.17, .45), .13, .17, bone='armL*', fz=1.2); sl.capsule((.7, 1.17, .3), (.72, 1.17, .62), .09, .15, op='sub', fz=1.2); sl.plane((0, 0, 1), (0, 0, .44), op='clip')
    st_ = m.part('cufftrim', h=.026, mat='gold', col=GOLD, bone='armL*', mirror=True, rigid=True); st_.torus((.714, 1.17, .43), .165, .022, rot=(90, 0, 0), ez=1.2)

    # ---- hands: fat fingers, too many rings
    hn = m.part('hands', h=.022, mat='skin', col=FLESH, k=.024, mirror=True); hn.ellipsoid((.73, 1.2, .56), (.075, .078, .085), bone='hand*'); hn.capsule((.71, 1.17, .4), (.72, 1.2, .54), .065, .065, bone='armL*')
    for i in range(4): y = 1.258 - i * .044; hn.tube([(.765, y, .61, .031), (.79, y - .004, .685, .03), (.745, y - .01, .735, .027), (.69, y - .01, .71, .02)], n=6, k=.01, bone='hand*')
    hn.tube([(.68, 1.25, .57, .031), (.665, 1.278, .65, .028), (.7, 1.272, .7, .02)], n=5, bone='hand*')
    rg = m.part('rings', h=.017, mat='gold', col='#d8a83f', mirror=True, bone='hand*', rigid=True); [rg.torus((.792, y, .67), .033, .013, rot=(80, 0, 0)) for y in (1.254, 1.166)]

    # ---- head: bloated, patient, grinning
    def face(v):
        d = np.exp(-(((np.abs(v.x) - .084) / .058) ** 2 + ((v.y - 1.612) / .046) ** 2)) * (v.z > .36); v.col[:] *= (1 - .85 * d)[:, None]; g = np.clip((1.53 - v.y) * 5, 0, .5)[:, None]; v.col[:] = v.col * (1 - g) + lin('#75846a') * g
    H = m.part('head', h=.021, mat='skin', col=FLESH, k=.05, bone='head', paint=face); H.ellipsoid((0, 1.615, .3), (.186, .17, .18)); H.ellipsoid((.115, 1.525, .36), (.105, .09, .105), mirror=True); H.capsule((.03, 1.655, .47), (.14, 1.692, .41), .03, .034, mirror=True, k=.03); H.ellipsoid((.084, 1.612, .487), (.05, .038, .05), mirror=True, op='sub', k=.02); H.ellipsoid((0, 1.572, .5), (.022, .03, .035), op='sub', k=.012); H.tube([(-.13, 1.525, .45, .02), (-.06, 1.5, .5, .026), (0, 1.495, .515, .027), (.06, 1.5, .5, .026), (.13, 1.525, .45, .02)], op='sub', k=.012, n=12)
    J = m.part('chins', h=.027, mat='skin', col=FLESH, k=.05, paint=face); J.ellipsoid((0, 1.435, .37), (.15, .062, .12), bone='jaw'); J.ellipsoid((0, 1.4, .26), (.2, .075, .17), bone='neck')
    t = m.part('teeth', h=.0145, mat='bone', col='#d8cda6', noAO=True, rigid=True, bone='head'); [t.box((x, 1.5 + x * x * 1.3 + dy, .492 - x * x * 3.2), (.0135, .013, .012), rnd=.004, rot=(0, x * 300, 0)) for x in (-.105, -.075, -.045, -.015, .015, .045, .075, .105) for dy in (.0135,)]; t.cone((.06, 1.487, .49), .014, .003, .024, rnd=.002, mirror=True, bone='jaw')
    ey = m.part('eyes', h=.0125, mat='glow', col=SOUL, bone='head', rigid=True, noAO=True); ey.ellipsoid((.082, 1.612, .455), (.033, .025, .02), mirror=True, rot=(0, 0, 14))
    mt = m.part('mitre', h=.032, mat='cloth', col='#33204a', bone='head')
    with mt.group(): mt.ellipsoid((0, 1.79, .245), (.2, .37, .17), rot=(-12, 0, 0)); mt.plane((0, -1, 0), 1.7, op='clip'); mt.box((0, 2.12, .18), (.035, .15, .3), op='sub', rot=(-12, 0, 0), k=.06)
    mg = m.part('mitregold', h=.024, mat='gold', col=GOLD, bone='head', rigid=True); mg.torus((0, 1.73, .258), .196, .028, ez=.87, ry=1.3, rot=(-12, 0, 0)); mg.tube([(0, 1.74, .435, .024), (0, 1.88, .405, .024), (0, 2.0, .335, .02)], flat=1.5, n=8); mg.tube([(-.13, 1.87, .335, .017), (0, 1.88, .405, .02), (.13, 1.87, .335, .017)], n=8)
    gm = m.part('gem', h=.016, mat='glow', col=SOUL, bone='head', rigid=True, noAO=True); gm.ellipsoid((0, 1.88, .425), (.034, .046, .026))

    # ---- the book he reads the dead back from
    bo = m.part('cover', h=.032, mat='leather', col='#6a2233', bone='book', rigid=True); pg = m.part('pages', h=.026, mat='cloth', col='#a8976f', bone='book', rigid=True); gl = m.part('glyphs', h=.017, mat='glow', col=SOUL, bone='book', rigid=True, noAO=True); bg = m.part('clasps', h=.021, mat='gold', col=GOLD, bone='book', rigid=True)
    up, ax = rotm((40, 0, 0)), np.array([0, 1.225, .53])
    for s in (1, -1):
        at = lambda x, y, z: ax + up @ np.array([x * s, y + x * .19, z]); r = (40, 0, 11 * s); bo.box(at(.15, 0, 0), (.165, .02, .21), rot=r); pg.box(at(.135, .035, 0), (.128, .026, .175), rot=r, rnd=.012)
        for z, a, b in ((-.12, .05, .2), (-.06, .04, .23), (0, .05, .17), (.06, .04, .22), (.12, .07, .19)): gl.box(at((a + b) / 2, .064, z), ((b - a) / 2, .012, .0145), rot=r, rnd=.003)
        [bg.box(at(.29, .02, z), (.032, .026, .034), rot=r) for z in (-.185, .185)]
    ch = m.part('chains', h=.024, mat='iron', col='#7a7682', rigid=True, disp=('lump', .007, 36))
    for y, z, y2 in ((1.34, .36, 1.3), (1.08, .66, .98)): ch.tube([(.29, y, z, .024), (.5, (y + y2) / 2, .34, .024), (.58, y2, .04, .024), (.5, y2 + .02, -.28, .024)], bone='belly', mirror=True, n=14)

    tp = m.part('tapestry', h=.036, mat='team', col=TEAM, bone='throne', rigid=True); tp.extrude([(-.36, .34), (.36, .34), (.4, -.42), (.2, -.36), (0, -.56), (-.2, -.36), (-.4, -.42)], .02, at=(0, 1.36, -.715), rot=(-9, 0, 0))

    # ---- staff: a saint's backbone with something burning where the skull should be
    P = spline([(-.7, .44, .7), (-.72, .9, .64), (-.75, 1.3, .62), (-.77, 1.65, .61), (-.8, 1.88, .59)], 12); st = m.part('staff', h=.026, mat='bone', col=BONE, bone='staff', rigid=True, paint=lambda v: v.col.__imul__(np.clip(.55 + (v.y - .5) * .45, .55, 1)[:, None]))
    st.tube([(*p, .026) for p in P], n=20); [st.ellipsoid(p, (.052 + .014 * (i % 2), .03, .052)) for i, p in enumerate(P)]; c = P[-1]
    for p in P[5::2]: st.tube([(p[0] - .1, p[1] + .035, p[2] - .02, .01), (*p, .024), (p[0] + .1, p[1] + .035, p[2] - .02, .01)], n=6)
    for a in (45, 135, 225, 315): s_, c_ = np.sin(np.radians(a)), np.cos(np.radians(a)); st.tube([(*c, .034), (c[0] + s_ * .15, c[1] + .07, c[2] + c_ * .15, .03), (c[0] + s_ * .19, c[1] + .24, c[2] + c_ * .19, .024), (c[0] + s_ * .09, c[1] + .4, c[2] + c_ * .09, .008)], n=9)
    fl = m.part('flame', h=.026, mat='glow', col=SOUL, k=.05, noAO=True, paint=lambda v: (v.col.__setitem__(slice(None), lin('#d8ffd0') * np.clip(1 - (v.y - 1.98) * 3.4, 0, 1)[:, None] + lin(SOUL) * np.clip((v.y - 1.98) * 3.4, 0, 1)[:, None]), weigh(m, v, v.y, [(2.02, 'flame'), (2.4, 'flame2')])))
    x, z = c[0], c[2]; fl.tube([(x, 1.97, z, .07), (x - .005, 2.09, z - .01, .1), (x + .005, 2.24, z - .015, .07), (x - .025, 2.4, z - .03, .036), (x, 2.53, z - .03, .006)], bone='flame', n=12); fl.tube([(x + .06, 2.08, z + .02, .045), (x + .1, 2.24, z + .03, .025), (x + .08, 2.34, z + .02, .005)], bone='flame', n=6); fl.tube([(x - .06, 2.06, z - .05, .045), (x - .1, 2.2, z - .06, .025), (x - .085, 2.3, z - .05, .005)], bone='flame', n=6)

    # ---- canopy: a dead giant's hand holds the owner's colours over him
    fp = lambda a, r, dy=0: np.array([np.sin(a) * r, dome(np.sin(a) * r, WR[2] + np.cos(a) * r) + dy, WR[2] + np.cos(a) * r]); A = {i: (np.radians(a), R) for i, (a, R) in FING.items()}
    out = []; tips = [A[i] for i in (1, 2, 3, 4, 5)]
    for i, (a, R) in enumerate(tips):
        out.append((np.sin(a) * R, WR[2] + np.cos(a) * R))
        if i < 4: b, Q = tips[i + 1]; [out.append((np.sin(a + (b - a) * u) * (R + (Q - R) * u) * (1 - .8 * u * (1 - u)), WR[2] + np.cos(a + (b - a) * u) * (R + (Q - R) * u) * (1 - .8 * u * (1 - u)))) for u in (.2, .4, .6, .8)]
    out += [(.42, -1.0), (0, -1.02), (-.42, -1.0)]
    def cloth(v):
        a, r = np.arctan2(v.x, v.z - WR[2]), np.hypot(v.x, v.z - WR[2]); near = np.min([np.abs(a - q) for q, _ in tips], 0); v.col[:] *= (.55 + .6 * np.clip(near / .22, 0, 1))[:, None]; v.col[v.nrm[:, 1] < -.1] *= .5
        weigh(m, v, a, [(q, f'gf{i + 1}') for i, (q, _) in enumerate(tips)])
    cl = m.part('cloth', h=.036, mat='team', col=TEAM, bone='canopy', paint=cloth)
    with cl.group(): cl.ellipsoid((0, 1.60, -.5), (1.18, .70, 1.05), shell=.036); cl.extrude(out, 2, at=(0, 2, 0), rot=(90, 0, 0), op='clip'); cl.plane((0, -1, 0), 1.75, op='clip')
    et = m.part('edging', h=.026, mat='gold', col=GOLD, k=0, paint=lambda v: weigh(m, v, np.arctan2(v.x, v.z - WR[2]), [(q, f'gf{i + 1}') for i, (q, _) in enumerate(tips)])); et.tube([(x, dome(x, z) - .035, z, .024) for x, z in out[:21]], n=60, bone='canopy')
    gh = m.part('hand', h=.034, mat='bone', col=BONE, k=.03, paint=lambda v: v.col.__imul__(np.clip(.62 + .22 * np.sin(v.x * 19) * np.sin(v.z * 17 + v.y * 9) + v.nrm[:, 1] * .3, .4, 1.05)[:, None]))
    for i, (a, R) in A.items():
        b = f'gf{i}'; k1, k2, k3 = fp(a, R * .36, .045), fp(a, R * .66, .04), fp(a, R * .9, .025); tip = fp(a, R * 1.06, -.1); w0 = np.array([np.sin(a) * .07, 2.27, WR[2] + np.cos(a) * .05])
        gh.tube([(*w0, .06), (*((w0 + k1) / 2 + (0, .01, 0)), .042), (*k1, .066)], bone=b, n=6); gh.tube([(*k1, .058), (*((k1 + k2) / 2), .04), (*k2, .058)], bone=b, n=6); gh.tube([(*k2, .05), (*((k2 + k3) / 2), .036), (*k3, .05)], bone=b, n=6); gh.tube([(*k3, .046), (*((k3 + tip) / 2 + np.array([np.sin(a), 1, np.cos(a)]) * .012), .034), (*tip, .008)], bone=b, n=6)
    gh.ellipsoid((0, 2.25, -.94), (.15, .07, .12), bone='canopy')
    for s in (1, -1): gh.tube([(.075 * s, 2.22, -.97, .07), (.1 * s, 1.95, -.98, .052), (.12 * s, 1.4, -.84, .046), (.1 * s, .72, -.68, .07)], bone='canopy', n=12)
    mc = m.part('manacle', h=.034, mat='gold', col=GOLD, bone='canopy', rigid=True); mc.torus((0, 1.9, -.965), .175, .034, ez=.62, ry=1.9); mc.torus((0, 1.0, -.76), .175, .034, ez=.62, ry=1.9)
    cs = m.part('censers', h=.026, mat='gold', col=GOLD, bone='cens*', mirror=True, rigid=True); cs.tube([(.58, 2.04, .0, .016), (.6, 1.74, .0, .016)], n=4); cs.torus((.6, 1.6, .0), .085, .024, ry=1.2); cs.cone((.6, 1.72, .0), .07, .018, .045); cs.cone((.6, 1.485, .0), .012, .07, .04)
    cx = m.part('coals', h=.026, mat='glow', col=SOUL, bone='cens*', mirror=True, rigid=True, noAO=True); cx.ellipsoid((.6, 1.6, .0), (.072, .066, .072))
    return m
