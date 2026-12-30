"""Keeps what can be seen of a champion in any pose of any clip and drops the rest: art/out/<name>.raw (whole) + <name>.pose -> <name>.cut
A sleeve that is hidden under a shoulder plate while he stands comes out when the arm goes up; and it is not pitch black then. See see.c."""
import ctypes, json, os, subprocess, sys, time
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.join(HERE, '..', '..'); SRC, LIB = os.path.join(HERE, 'see.c'), os.path.join(HERE, 'libsee.so')
if not os.path.exists(LIB) or os.path.getmtime(LIB) < os.path.getmtime(SRC): subprocess.check_call(['gcc', '-O3', '-march=native', '-ffast-math', '-fopenmp', '-shared', '-fPIC', '-o', LIB + '.tmp', SRC, '-lm']); os.replace(LIB + '.tmp', LIB)
_lib = ctypes.CDLL(LIB); F, I, B = ctypes.POINTER(ctypes.c_float), ctypes.POINTER(ctypes.c_int), ctypes.POINTER(ctypes.c_ubyte)
REC = np.dtype([('p', '<u2', 3), ('mat', 'u1'), ('w1', 'u1'), ('n', 'i1', 3), ('ao', 'u1'), ('c', 'u1', 3), ('cu', 'u1'), ('b0', 'u1'), ('b1', 'u1'), ('em', 'u1'), ('x', 'u1')])

def eyes(n=30, lo=-28, hi=82):
    """from where a champion is looked at: the ring round him, more or less from above"""
    y = np.linspace(np.sin(np.radians(lo)), np.sin(np.radians(hi)), n); a = np.arange(n) * 2.399963; r = np.sqrt(1 - y * y); return np.column_stack([r * np.sin(a), y, r * np.cos(a)]).astype(np.float32)

def poses(names, out):
    js = os.path.join(out, 'poses.tmp.mjs'); subprocess.check_call(['npx', 'esbuild', 'tools/poses.ts', '--bundle', '--platform=node', '--format=esm', '--loader:.json=json', '--outfile=' + js, '--log-level=error'], cwd=ROOT); subprocess.check_call(['node', js, *names], cwd=ROOT, env={**os.environ, 'ART_OUT': out}); os.remove(js)

def see(name, out, px=.004):
    t0 = time.time(); f = open(os.path.join(out, name + '.raw'), 'rb').read(); n = int.from_bytes(f[:4], 'little'); hd = json.loads(f[4:4 + n]); nv, nt = hd['nv'], hd['nt']; a = np.frombuffer(f, REC, nv, 4 + n).copy(); T = np.frombuffer(f, '<i4', nt * 3, 4 + n + nv * REC.itemsize).reshape(-1, 3).copy()
    V = (a['p'] / 65535. * hd['ext'] + np.array(hd['min'])).astype(np.float32); M = np.fromfile(os.path.join(out, name + '.pose'), '<f4'); nb = len(hd['bones']); np_ = len(M) // (nb * 12); D = eyes(); w = (a['w1'] / 255.).astype(np.float32); op, sn = np.empty(nv, np.float32), np.empty(nv, np.int32); b0, b1 = a['b0'].copy(), a['b1'].copy()
    _lib.see(V.ctypes.data_as(F), b0.ctypes.data_as(B), b1.ctypes.data_as(B), w.ctypes.data_as(F), nv, T.ctypes.data_as(I), nt, M.ctypes.data_as(F), np_, nb, D.ctypes.data_as(F), len(D), ctypes.c_float(px), op.ctypes.data_as(F), sn.ctypes.data_as(I))
    on = sn > 0
    for _ in range(2): k = on[T].any(1); on = np.zeros(nv, bool); on[T[k].ravel()] = True    # and what lies next to it: only so many poses were looked at
    T2 = T[k]; use = np.zeros(nv, bool); use[T2.ravel()] = True; mp = np.cumsum(use) - 1; ao = a['ao'] / 255.; a['ao'] = np.round(np.maximum(ao, np.clip(op, 0, 1) * .62) * 255); c = a[use]; hd['nv'], hd['nt'] = len(c), len(T2)
    j = json.dumps(hd).encode(); j += b' ' * (-len(j) % 4)
    with open(os.path.join(out, name + '.cut'), 'wb') as fh: fh.write(len(j).to_bytes(4, 'little')); fh.write(j); fh.write(c.tobytes()); fh.write(mp[T2].astype('<u4').tobytes())
    print(f"{name}: {nt} -> {len(T2)} triangles that can be seen in {np_} poses, {time.time() - t0:.0f}s", flush=True)

if __name__ == '__main__':
    out = os.path.abspath(os.environ.get('ART_OUT', os.path.join(ROOT, 'art', 'out'))); names = sys.argv[1:]; poses(names, out); [see(n, out) for n in names]
