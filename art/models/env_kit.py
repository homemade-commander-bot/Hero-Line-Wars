"""Shared helpers for the world's models (env_*, keep_*). Not a model itself: make() returns nothing.
Env = Model + mesh simplification, so a hand-hewn block with real bevels costs a few hundred triangles.
World models are drawn by src/view/world/props.ts, which reads some material names differently (see below)."""
import subprocess
from sculpt import *

# how the world shader reads these ids
STONE, ASHLAR, ROCK, SHINGLE, BARK, TURF, PLASTER, PLANK = 'stone', 'scale', 'bone', 'horn', 'hair', 'fur', 'skin', 'wood'
LIME, LIME2, SLATE, SLATE2 = '#8a7d69', '#6f665a', '#5a5662', '#454350'      # Dawnhold stone, Duskreach stone
ANC, ANC2 = '#6b6a70', '#525259'                                             # the old builders (gates, arena, bridges)
IRON, GOLD, WOOD, ROPE = '#3c3a42', '#c89a4a', '#5a4230', '#8a744e'

JS = r'''
import fs from 'fs'; import { MeshoptSimplifier as S } from 'meshoptimizer/simplifier'; await S.ready;
const [fn, ratio, err] = process.argv.slice(1), b = fs.readFileSync(fn), jl = b.readUInt32LE(0), h = JSON.parse(b.subarray(4, 4 + jl).toString()), n = h.nv, R = 20, o = 4 + jl;
const P = new Float32Array(n * 3), A = new Float32Array(n * 8), I = new Uint32Array(b.buffer.slice(b.byteOffset + o + n * R, b.byteOffset + o + n * R + h.nt * 12));
for (let i = 0; i < n; i++) { const q = o + i * R; for (let k = 0; k < 3; k++) { P[i * 3 + k] = b.readUInt16LE(q + k * 2) / 65535 * h.ext; A[i * 8 + k] = b.readInt8(q + 8 + k) / 127; A[i * 8 + 3 + k] = b[q + 12 + k] / 255; } A[i * 8 + 6] = b[q + 11] / 255; A[i * 8 + 7] = b[q + 18] / 255; }
const w = [3, 3, 3, 3.5, 3.5, 3.5, 2.6, 7].map(x => x * +err / h.ext), [J, e] = S.simplifyWithAttributes(I, P, 3, A, 8, w, null, Math.max(12, Math.floor(I.length * ratio / 3) * 3), +err, ['ErrorAbsolute', 'Prune']);
const m = new Int32Array(n).fill(-1); let c = 0; const T = new Uint32Array(J.length); for (let i = 0; i < J.length; i++) { if (m[J[i]] < 0) m[J[i]] = c++; T[i] = m[J[i]]; }
const V = Buffer.alloc(c * R); for (let i = 0; i < n; i++) if (m[i] >= 0) b.copy(V, m[i] * R, o + i * R, o + i * R + R);
const was = h.nt; h.nv = c; h.nt = T.length / 3; let j = Buffer.from(JSON.stringify(h)); j = Buffer.concat([j, Buffer.alloc((4 - (j.length % 4)) % 4, 32)]); const L = Buffer.alloc(4); L.writeUInt32LE(j.length, 0);
fs.writeFileSync(fn, Buffer.concat([L, j, V, Buffer.from(T.buffer)])); console.log(`  ${h.name}: ${was} -> ${h.nt} tris, ${c} verts (err ${e.toFixed(4)} m)`);
'''
ROOT = os.path.dirname(os.path.dirname(HERE))

class Env(Model):
    """ratio = share of triangles to aim for, err = how far (m) the surface may move. bones default to one 'root'."""
    def __init__(s, name, height, bounds, bones=None, ao=.7, ratio=.1, err=.012, dirs=20, info=None):
        super().__init__(name, bones or {'root': (None, (0, 0, 0))}, height, bounds=bounds, ao=ao, info=info); s.ratio, s.err, s.dirs = ratio, err, dirs
        s.r = np.random.default_rng(sum(map(ord, name)))
    def part(s, name, **o):
        o.setdefault('bone', 'root'); o.setdefault('rigid', True)
        if o['bone'].startswith(('t2_', 't3_')) or name == 'merl': o['noAO'] = True  # may be hidden or knocked off later=> must not cull what is underneath
        return super().part(name, **o)
    def build(s, out, **k):
        k.setdefault('aoDirs', s.dirs); k['verbose'] = False; fn = super().build(out, **k)
        subprocess.check_call(['node', '--input-type=module', '-e', JS, fn, str(s.ratio), str(s.err)], cwd=ROOT); return fn

def shade(c, k): return tuple(np.clip(np.asarray([int(c.lstrip('#')[i:i + 2], 16) / 255 for i in (0, 2, 4)]) * k, 0, 1))
def mixc(a, b, t): f = lambda c: np.asarray([int(c.lstrip('#')[i:i + 2], 16) / 255 for i in (0, 2, 4)]) if isinstance(c, str) else np.asarray(c); return tuple(f(a) * (1 - t) + f(b) * t)

def block(p, r, at, half, rot=(0, 0, 0), col=LIME, jit=1.0, chip=.5, rnd=.035, tilt=1.5, **o):
    """one hand-hewn stone: jittered size, tilt and tint, corners sometimes knocked off"""
    h = [v * (1 + (r.random() - .5) * .10 * jit) for v in half]; q = [rot[i] + (r.random() - .5) * 2 * tilt * jit for i in range(3)]
    c = shade(col, 1 + (r.random() - .5) * .26) if isinstance(col, str) else tuple(np.clip(np.asarray(col) * (1 + (r.random() - .5) * .26), 0, 1))
    R = rotm(q); A = np.asarray(at, float)
    if r.random() < chip:
        with p.group():
            p.box(at, h, rot=q, rnd=rnd, col=c, **o)
            for _ in range(1 + int(r.random() * 2)):
                s = np.sign(r.random(3) - .5) * h; n = s / np.linalg.norm(s) + (r.random(3) - .5) * .7; n /= np.linalg.norm(n); d = min(h) * (.18 + .5 * r.random()); p.plane(tuple(R @ n), tuple(A + R @ (s - n * d)), op='clip')
    else: p.box(at, h, rot=q, rnd=rnd, col=c, **o)

def rock(p, r, at, s, col=ANC, sides=9, **o):
    """faceted boulder: an ellipsoid cut by random planes"""
    s = np.asarray(s if hasattr(s, '__len__') else (s, s, s), float); A = np.asarray(at, float); c = shade(col, 1 + (r.random() - .5) * .24)
    with p.group():
        p.ellipsoid(at, tuple(s * 1.12), col=c, **o)
        for i in range(sides):
            n = r.normal(size=3); n[1] *= .8; n /= np.linalg.norm(n); e = np.linalg.norm(n * s); p.plane(tuple(n), tuple(A + n * e * (.72 + .24 * r.random())), op='clip', k=.02)

def pick(d):
    """ENV_ONLY=env_cliff,env_link python3 art/build.py env_terrain  rebuilds just those"""
    only = os.environ.get('ENV_ONLY'); return [f() for n, f in d.items() if not only or n in only.split(',')]

def make(): return []
