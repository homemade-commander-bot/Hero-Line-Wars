#!/usr/bin/env python3
"""Cuts the whole human body out of the MakeHuman base mesh and stores it in body.npz: skin, joints, weights for our bones, shape controls. Only needed when more shape controls are wanted.
  git clone --depth 1 https://github.com/makehumancommunity/makehuman ; python3 art/kit/body_prep.py <that folder>
Like human_prep.py it uses the data files alone, all of them CC0 1.0 by the MakeHuman project; none of its program code."""
import glob, json, os, sys
import numpy as np
D = os.path.join(sys.argv[1], 'makehuman/data'); HERE = os.path.dirname(os.path.abspath(__file__))
V, F, G, g = [], [], [], ''
for l in open(D + '/3dobjs/base.obj'):
    if l[:2] == 'v ': V.append([float(x) for x in l.split()[1:4]])
    elif l[:2] == 'g ': g = l.split()[1]
    elif l[:2] == 'f ': F.append([int(x.split('/')[0]) - 1 for x in l.split()[1:5]]); G.append(g)
V, F, G = np.array(V, np.float32), np.array(F), np.array(G); NV = len(V); W = json.load(open(D + '/rigs/default_weights.mhw'))['weights']; S = json.load(open(D + '/rigs/default.mhskel'))
body = F[G == 'body']; use = np.unique(body); mp = np.full(NV, -1); mp[use] = np.arange(len(use)); n = len(use)
# our bones, and which of theirs they stand for
OURS = {'hips': ['root', 'spine05', 'pelvis.L', 'pelvis.R'], 'spine': ['spine04', 'spine03'], 'chest': ['spine02', 'spine01', 'breast.L', 'breast.R'], 'neck': ['neck01', 'neck02', 'neck03']}
for s in 'LR': OURS |= {f'clav.{s}': [f'clavicle.{s}', f'shoulder01.{s}'], f'armU.{s}': [f'upperarm01.{s}', f'upperarm02.{s}'], f'armL.{s}': [f'lowerarm01.{s}', f'lowerarm02.{s}'], f'legU.{s}': [f'upperleg01.{s}', f'upperleg02.{s}'], f'legL.{s}': [f'lowerleg01.{s}', f'lowerleg02.{s}'], f'foot.{s}': [f'foot.{s}'],
                        f'toe.{s}': [k for k in W if k.startswith('toe') and k.endswith('.' + s)], f'hand.{s}': [k for k in W if k.startswith(('wrist', 'finger', 'metac')) and k.endswith('.' + s)]}
taken = {b for q in OURS.values() for b in q}; OURS['head'] = [k for k in W if k not in taken]; names = list(OURS); w = np.zeros((n, len(names)), np.float32)
for j, k in enumerate(names):
    for b in OURS[k]:
        for i, x in W.get(b, []):
            if mp[i] >= 0: w[mp[i], j] += x
w /= np.maximum(w.sum(1, keepdims=True), 1e-6)
# joints are the middles of small cubes in their mesh, which the shape controls move along; here they are extra points behind the skin
J = {'neck': 'neck01', 'head': 'head', 'spineA': 'spine05', 'spineB': 'spine04', 'spineC': 'spine03', 'spineD': 'spine02', 'spineE': 'spine01'}
for s in 'LR': J |= {f'clav.{s}': f'clavicle.{s}', f'armU.{s}': f'upperarm01.{s}', f'armL.{s}': f'lowerarm01.{s}', f'hand.{s}': f'wrist.{s}', f'legU.{s}': f'upperleg01.{s}', f'legL.{s}': f'lowerleg01.{s}', f'foot.{s}': f'foot.{s}', f'toe.{s}': f'toe3-1.{s}'}
jn = list(J); cubes = [S['joints'][S['bones'][J[k]]['head']] for k in jn]; at = {i: [] for i in range(NV)}
for j, c in enumerate(cubes):
    for i in c: at[i].append((n + j, 1 / len(c)))
P = np.vstack([V[use], [V[c].mean(0) for c in cubes]]); T = {}
pick = [f for d in ('torso', 'hip', 'pelvis', 'buttocks', 'stomach', 'bodyshapes', 'neck') for f in glob.glob(f'{D}/targets/{d}/*.target')] + [f for f in glob.glob(D + '/targets/armslegs/*.target') if '-hand-' not in f] + [f for f in glob.glob(D + '/targets/breast/*.target') if '-child-' not in f and '-baby-' not in f and '-old-' not in f and '-minweight-' not in f]
pick += [f for f in glob.glob(D + '/targets/macrodetails/*.target') if '-baby' not in f and '-child' not in f and not os.path.basename(f).startswith(('african', 'asian'))] + [f for f in glob.glob(D + '/targets/macrodetails/proportions/*.target') if '-young-' in f and '-averageweight-' in f and '-minmuscle-' not in f]
for f in sorted(pick):
    X = np.zeros_like(P)
    for l in open(f):
        if l[0] == '#' or not l.strip(): continue
        q = l.split(); i = int(q[0]); d = np.array([float(x) for x in q[1:4]], np.float32)
        if mp[i] >= 0: X[mp[i]] += d
        for j, k in at[i]: X[j] += d * k
    ok = np.abs(X).max(1) > 1.5e-3
    if ok.any(): T[os.path.basename(f)[:-7]] = (np.where(ok)[0].astype(np.uint16), np.round(X[ok] * 500).astype(np.int16))
tn = sorted(T); out = dict(v=P, n=n, f=mp[body].astype(np.uint16), bones=np.array(names), w=w.astype(np.float16), joints=np.array(jn), t_names=np.array(tn), t_at=np.cumsum([0] + [len(T[k][0]) for k in tn]), t_i=np.concatenate([T[k][0] for k in tn]), t_d=np.concatenate([T[k][1] for k in tn]))
np.savez_compressed(HERE + '/body.npz', **out); print('skin', n, 'faces', len(body), 'controls', len(tn), os.path.getsize(HERE + '/body.npz') // 1024, 'KB')
for k, q in zip(jn, P[n:]): print(k, np.round(q, 2))
