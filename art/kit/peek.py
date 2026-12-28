"""A look at bare surfaces without the browser: peek([(V, T, C), ...], views, out). C = linear colour per point. For heads and hands while they are being shaped."""
import numpy as np
from PIL import Image
def rays(size, yaw, pitch, at, dist, fov=18):
    a, b = np.radians(yaw), np.radians(pitch); f = -np.array([np.sin(a) * np.cos(b), np.sin(b), np.cos(a) * np.cos(b)]); r = np.cross(f, [0, 1, 0]); r /= np.linalg.norm(r); u = np.cross(r, f); w, h = size; k = np.tan(np.radians(fov / 2))
    x, y = np.meshgrid((np.arange(w) + .5 - w / 2) / (h / 2) * k, -(np.arange(h) + .5 - h / 2) / (h / 2) * k); d = f + x[..., None] * r + y[..., None] * u; return np.asarray(at) - f * dist, (d / np.linalg.norm(d, axis=-1, keepdims=True)).reshape(-1, 3)
def peek(meshes, views, out, size=(420, 460), fov=18, ss=2, cols=None, flat=False):
    """views = [(yaw, pitch, (x, y, z), distance)]"""
    from sculpt import smooth_normals, occlusion
    from embreex import rtcore_scene as rs; from embreex.mesh_construction import TriangleMesh
    V, N, C, T, o = [], [], [], [], 0
    for v, t, c in meshes: v = np.asarray(v, np.float32); V.append(v); T.append(np.asarray(t) + o); N.append(smooth_normals(v, t)); C.append(np.tile(np.asarray(c, float), (len(v), 1)) if np.ndim(c) == 1 else c); o += len(v)
    V, N, C, T = np.vstack(V), np.vstack(N), np.vstack(C), np.vstack(T); soup = V[T]; sc = rs.EmbreeScene(); TriangleMesh(sc, soup.astype(np.float32)); ao = occlusion(V, N, soup, .2, 40); ims = []
    for yaw, pitch, at, dist in views:
        w, h = size[0] * ss, size[1] * ss; O, D = rays((w, h), yaw, pitch, at, dist, fov); R = sc.run(np.tile(O, (len(D), 1)).astype(np.float32), D.astype(np.float32), output=1); i = R['primID']; hit = i >= 0; im = np.zeros((len(D), 3)); im[:] = [.035, .04, .06]
        tri = T[i[hit]]; u, v = R['u'][hit][:, None], R['v'][hit][:, None]; mix = lambda A: A[tri[:, 0]] * (1 - u - v) + A[tri[:, 1]] * u + A[tri[:, 2]] * v; n = mix(N); n /= np.linalg.norm(n, axis=1, keepdims=True); c = mix(C); q = mix(ao[:, None])
        if flat: e = soup[i[hit]]; n = np.cross(e[:, 1] - e[:, 0], e[:, 2] - e[:, 0]); n /= np.linalg.norm(n, axis=1, keepdims=True)
        a = np.radians(yaw); L = np.array([np.sin(a - .75) * .75, .62, np.cos(a - .75) * .75]); L /= np.linalg.norm(L); S = np.array([np.sin(a + 1.9), .35, np.cos(a + 1.9)]); S /= np.linalg.norm(S); H = L - D[hit]; H /= np.linalg.norm(H, axis=1, keepdims=True)
        li = np.clip(n @ L, 0, 1)[:, None] * np.array([1.9, 1.7, 1.45]) * np.clip(q * 1.4, 0, 1) + (.38 + .3 * n[:, 1:2]) * np.array([.62, .72, .95]) * q ** 1.5 + np.clip(n @ S, 0, 1)[:, None] * np.array([.35, .45, .75]); im[hit] = c * li + (np.clip((n * H).sum(1), 0, 1) ** 26)[:, None] * .1 * q
        im = im / (1 + im * .35); im = np.clip(np.where(im <= .0031308, im * 12.92, 1.055 * np.clip(im, 1e-9, None) ** (1 / 2.4) - .055), 0, 1).reshape(h, w, 3); ims.append(Image.fromarray((im * 255).astype(np.uint8)).resize(size, Image.LANCZOS))
    cols = cols or len(ims); rows = -(-len(ims) // cols); S = Image.new('RGB', (size[0] * cols, size[1] * rows))
    for k, im in enumerate(ims): S.paste(im, ((k % cols) * size[0], (k // cols) * size[1]))
    S.save(out, quality=90); return S.size
