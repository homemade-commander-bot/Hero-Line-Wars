#!/usr/bin/env python3
"""Cuts heads and hands out of the MakeHuman base mesh and stores them in human.npz. Only needed when more shape controls are wanted.
  git clone --depth 1 https://github.com/makehumancommunity/makehuman ; python3 art/kit/human_prep.py <that folder>
Used are the data files alone (base.obj, *.target, default.mhskel, default_weights.mhw), all of them released as CC0 1.0 by the MakeHuman project
(Data Collection AB, Joel Palmius, Jonas Hauquier): free for any use, nobody has to be named. None of its program code is used here."""
import glob, json, os, sys
import numpy as np
D = os.path.join(sys.argv[1], 'makehuman/data'); HERE = os.path.dirname(os.path.abspath(__file__))
V, F, G, g = [], [], [], ''
for l in open(D + '/3dobjs/base.obj'):
    if l[:2] == 'v ': V.append([float(x) for x in l.split()[1:4]])
    elif l[:2] == 'g ': g = l.split()[1]
    elif l[:2] == 'f ': F.append([int(x.split('/')[0]) - 1 for x in l.split()[1:5]]); G.append(g)
V, F, G = np.array(V, np.float32), np.array(F), np.array(G); NV = len(V)
W = json.load(open(D + '/rigs/default_weights.mhw'))['weights']; S = json.load(open(D + '/rigs/default.mhskel'))
def weight(names):
    w = np.zeros(NV, np.float32)
    for n in names:
        for i, x in W.get(n, []): w[i] += x
    return w
starts = lambda *p: [k for k in W if k.startswith(p)]
face = starts('head', 'jaw', 'eye', 'levator', 'oculi', 'orbic', 'oris', 'risor', 'special', 'tempor', 'tongue', 'neck'); fing = [k for k in starts('wrist', 'finger', 'metac') if k.endswith('.L')]
body = F[G == 'body']; out = {}
# the head with its neck, eyeballs and teeth
wh = weight(face); keep = body[(wh[body] > .5).all(1)]; hf = [('skin', keep)] + [(n, F[G == h]) for n, h in (('eyeL', 'helper-l-eye'), ('eyeR', 'helper-r-eye'), ('teethU', 'helper-upper-teeth'), ('teethD', 'helper-lower-teeth'))]
hu = np.unique(np.concatenate([f.ravel() for _, f in hf])); mp = np.full(NV, -1); mp[hu] = np.arange(len(hu)); out['head_v'] = V[hu]
for n, f in hf: out['head_f_' + n] = mp[f].astype(np.int32)
out['head_w_jaw'] = weight([k for k in face if k.startswith(('jaw', 'tongue', 'oris01', 'oris02', 'oris03', 'oris07'))])[hu].astype(np.float16); out['head_w_neck'] = weight(starts('neck'))[hu].astype(np.float16)
for s in 'LR': out['head_w_lidU' + s] = weight(['orbicularis03.' + s])[hu].astype(np.float16); out['head_w_lidD' + s] = weight(['orbicularis04.' + s])[hu].astype(np.float16); out['head_w_brow' + s] = weight(['oculi01.' + s, 'oculi02.' + s])[hu].astype(np.float16)
# the left hand with a piece of the forearm; the right one is its mirror image
wa = weight(fing + ['lowerarm02.L', 'lowerarm01.L']); wq = weight(fing); hand = body[(wa[body] > .5).all(1)]; hw = V[np.unique(hand)]
hs = np.unique(hand); mh = np.full(NV, -1); mh[hs] = np.arange(len(hs)); out['hand_v'] = V[hs]; out['hand_f'] = mh[hand].astype(np.int32)
bones = sorted(fing) + ['lowerarm02.L', 'lowerarm01.L']; out['hand_bones'] = np.array(bones); wm = np.zeros((len(hs), len(bones)), np.float32)
for j, b in enumerate(bones):
    q = np.zeros(NV, np.float32)
    for i, x in W.get(b, []): q[i] += x
    wm[:, j] = q[hs]
wm /= np.maximum(wm.sum(1, keepdims=True), 1e-6); out['hand_w'] = wm.astype(np.float16)
joint = lambda n: V[S['joints'][n]].mean(0); out['hand_head'] = np.array([joint(S['bones'][b]['head']) for b in bones], np.float32); out['hand_tail'] = np.array([joint(S['bones'][b]['tail']) for b in bones], np.float32); out['hand_parent'] = np.array([bones.index(S['bones'][b]['parent']) if S['bones'][b]['parent'] in bones else -1 for b in bones])
# shape controls: whatever moves a point of the head, sparse and in thousandths
T = {}; pick = [f for d in ('head', 'eyes', 'nose', 'mouth', 'chin', 'cheek', 'forehead', 'ears', 'eyebrows', 'neck') for f in glob.glob(f'{D}/targets/{d}/*.target')]
pick += [f for f in glob.glob(D + '/targets/macrodetails/*.target') if '-baby' not in f and '-child' not in f] + glob.glob(D + '/targets/expression/units/caucasian/*.target')
pick += [f for f in glob.glob(D + '/targets/armslegs/l-hand-*.target')]
for f in sorted(pick):
    n = os.path.basename(f)[:-7]; I, X = [], []
    for l in open(f):
        if l[0] == '#' or not l.strip(): continue
        p = l.split(); I.append(int(p[0])); X.append([float(q) for q in p[1:4]])
    if not I: continue
    I, X = np.array(I), np.array(X, np.float32); n = ('x-' if '/expression/' in f else '') + n
    for tag, m in (('h', mp), ('g', mh)):
        k = m[I]; ok = (k >= 0) & (np.abs(X).max(1) > 6e-4)
        if ok.sum() and not (tag == 'g' and '/armslegs/' not in f and '/macrodetails/' not in f): T[f'{tag}:{n}'] = (k[ok].astype(np.uint16), np.round(X[ok] * 1000).astype(np.int16))
names = sorted(T); out['t_names'] = np.array(names); out['t_at'] = np.cumsum([0] + [len(T[n][0]) for n in names]); out['t_i'] = np.concatenate([T[n][0] for n in names]); out['t_d'] = np.concatenate([T[n][1] for n in names])
np.savez_compressed(HERE + '/human.npz', **out); print('head', len(hu), 'hand', len(hs), 'controls', len(names), 'file', os.path.getsize(HERE + '/human.npz') // 1024, 'KB')
