"""Morrigan's snapping plant: everything between the roots and the teeth is just the plumbing."""
from sculpt import *
from necro import Lean, weigh

STEM, DARK, LEAF, PINK, THROAT, THORN, DROOL = '#4f8a3c', '#21401f', '#3f7a34', '#e0509a', '#ff8ac4', '#d9cf9a', '#a8ff5a'
C = np.array([0, 1.76, .16])  # where the three lobes hinge
PROF = [(0, -.2), (.17, -.14), (.29, .04), (.35, .26), (.33, .48), (.22, .72), (.08, .9), (0, .97)]  # the pod, shut: (radius, forward)

def make():
    B = {'root': (None, (0, 0, 0)), 'stem1': ('root', (0, .12, 0)), 'stem2': ('stem1', (0, .55, -.12)), 'stem3': ('stem2', (0, .98, -.2)), 'neck': ('stem3', (0, 1.38, -.12)), 'head': ('neck', (0, 1.72, .1)), 'jawU': ('head', (0, 1.84, .12)), 'jaw*': ('head', (.08, 1.7, .12)), 'tongue': ('head', (0, 1.74, .26)), 'tongue2': ('tongue', (0, 1.76, .58)), 'ruffA*': ('neck', (.1, 1.56, .0)), 'ruffB*': ('neck', (.08, 1.52, -.06)), 'ruffC': ('neck', (0, 1.5, .1)), 'drool*': ('jaw*', (.4, 1.36, .72)), 'leaf*': ('stem1', (.12, .3, .02))}
    m = Lean('snapper', B, 2.4, bounds=((-1.15, -.12, -1.1), (1.15, 2.9, 1.45)), info={'mouth': [0, 1.78, .8], 'tip': {'jawU': [0, 2.3, 1.0]}})
    m.budget = 2950; m.keep = {'lobes': 1.4, 'gums': 1.2, 'fangs': 1.3}
    stem = [(.2, 'root'), (.36, 'stem1'), (.48, 'stem1'), (.64, 'stem2'), (.88, 'stem2'), (1.08, 'stem3'), (1.3, 'stem3'), (1.48, 'neck')]
    def bark(v): r = .5 + .5 * np.sin(v.y * 40 + np.arctan2(v.x, v.z) * 2); v.col[:] *= (.62 + .3 * r + .35 * np.clip(v.y - .4, 0, 1))[:, None]; t = np.clip((v.y - 1.25) * 2.4, 0, .7)[:, None]; v.col[:] = v.col * (1 - t) + lin('#8a4a6a') * t * .7
    s = m.part('stem', h=.036, mat='leaf', col=STEM, k=.05, paint=lambda v: (bark(v), weigh(m, v, v.y, stem))); s.tube([(0, .02, .04, .24), (0, .3, -.05, .17), (0, .62, -.15, .145), (0, 1.0, -.2, .13), (0, 1.36, -.12, .125), (0, 1.62, .04, .16)], bone='stem1', n=16)
    for i in range(7): a = np.radians(i * 51 + 12); r = .62 + .16 * (i % 2); s.tube([(0, .14, .02, .11), (np.sin(a) * .3, .13, np.cos(a) * .3, .075), (np.sin(a + .25) * r * .8, .05, np.cos(a + .25) * r * .8, .05), (np.sin(a + .1) * r, -.05, np.cos(a + .1) * r, .02)], n=7, bone='root')
    cl = m.part('clods', h=.05, mat='stone', col='#4a3a2c', bone='root', rigid=True, disp=('chisel', .02, 9)); [cl.ellipsoid((np.sin(a) * r, .02, np.cos(a) * r), (.12, .08, .1), rot=(10, np.degrees(a), 14)) for a, r in ((.3, .4), (1.7, .46), (2.9, .38), (4.1, .47), (5.3, .42))]
    th = m.part('thorns', h=.026, mat='horn', col=THORN, paint=lambda v: weigh(m, v, v.y, stem))
    for i in range(11): y = .36 + i * .1; a = i * 2.4; z0 = np.interp(y, [.3, .62, 1.0, 1.36], [-.05, -.15, -.2, -.12]); th.tube([(np.sin(a) * .12, y, z0 + np.cos(a) * .12, .036), (np.sin(a) * .2, y + .035, z0 + np.cos(a) * .2, .022), (np.sin(a) * .28, y + .09, z0 + np.cos(a) * .28, .004)], n=5, bone='stem1')
    # ---- the pod: three lobes that open like a flower and shut like a trap
    def rind(v): a = np.arctan2(v.x, v.y - C[1]); q = np.clip(np.sin(a * 9 + 2 * np.sin(v.z * 7)) * 2.2 - .9, 0, 1)[:, None] * np.clip(1.1 - v.ao * .2, 0, 1)[:, None]; v.col[:] = v.col * (1 - q) + lin('#b83c86') * q
    def meat(v): d = np.linalg.norm(v.pos - C, axis=1); k = np.clip(d / .8, 0, 1)[:, None]; v.col[:] = lin('#7a1450') * (1 - k) ** 2 + 2 * lin(PINK) * k * (1 - k) + lin(THROAT) * .8 * k ** 2; g = np.clip(.34 - d, 0, .34) * 3; v.col[:] = v.col * (1 - g[:, None]) + lin(DROOL) * g[:, None]; v.em[:] = .1 + g * 2
    L = m.part('lobes', h=.034, mat='leaf', col='#35642c', rigid=True, paint=rind); G = m.part('gums', h=.034, mat='flesh', col=PINK, rigid=True, paint=meat); F_ = m.part('fangs', h=.024, mat='bone', col='#efe6c0', rigid=True, noAO=True); prof = np.array(PROF)
    for bn, cen, op in (('jawU', 180, 40), ('jaw.L', 58, 34), ('jaw.R', -58, 34)):
        d = np.array([np.sin(np.radians(cen)), -np.cos(np.radians(cen)), 0]); ax = np.cross([0, 0, 1.0], d); K = np.array([[0, -ax[2], ax[1]], [ax[2], 0, -ax[0]], [-ax[1], ax[0], 0]]); t = np.radians(op); O = np.eye(3) + np.sin(t) * K + (1 - np.cos(t)) * K @ K; R = O @ rotm((90, 0, 0)); H = C + d * .04; hw = 58
        P = lambda z, a, k=1.0: H + O @ np.array([np.sin(np.radians(cen + a)) * np.interp(z, prof[:, 1], prof[:, 0]) * k, -np.cos(np.radians(cen + a)) * np.interp(z, prof[:, 1], prof[:, 0]) * k, z])
        with L.group(): L.revolve(PROF, at=H, R=R, shell=.05, curve=28, bone=bn); L.wedge(H, cen, hw, R=R, op='clip')
        with G.group(): G.revolve([(max(0, r - .04), z * .95) for r, z in PROF], at=H, R=R, shell=.05, curve=28, bone=bn); G.wedge(H, cen, hw - 7, R=R, op='clip')
        L.tube([(*P(z, 0, 1.04), .03 if z < .8 else .02) for z in (-.05, .15, .35, .55, .75, .92)], n=14, bone=bn, col='#6fae48')
        for i, z in enumerate((.2, .4, .58, .74)):
            for sd in (-1, 1): l = .15 if i % 2 else .11; b0 = P(z, sd * (hw - 3)); e = P(z + .07, sd * (hw - 3), .4) if False else b0 + O @ (np.array([-np.sin(np.radians(cen + sd * hw * .4)), np.cos(np.radians(cen + sd * hw * .4)), .5]) * l); F_.tube([(*b0, .034), (*((b0 + e) / 2 + O @ np.array([0, 0, .02])), .024), (*e, .004)], n=5, bone=bn)
        tp = P(.95, 0); F_.tube([(*tp, .04), (*(tp + O @ (np.array([0, 0, .1]) - d * .03)), .03), (*(tp + O @ (np.array([0, 0, .14]) - d * .15)), .004)], n=6, bone=bn)
    L.sphere(C + (0, -.02, -.08), .19, bone='head')
    tg = m.part('tongue', h=.03, mat='flesh', col='#c23a7e', k=.03, paint=lambda v: weigh(m, v, v.z, [(.42, 'tongue'), (.72, 'tongue2')])); tg.tube([(0, 1.74, .22, .07), (.03, 1.8, .5, .05), (-.02, 1.74, .78, .036), (.02, 1.8, .96, .03)], bone='tongue', n=10)
    lu = m.part('lure', h=.026, mat='glow', col=DROOL, bone='tongue2', rigid=True, noAO=True); lu.sphere((.02, 1.83, .99), .06); lu.sphere((-.02, 1.78, .8), .034)
    dr = m.part('drool', h=.022, mat='glow', col=DROOL, bone='drool*', mirror=True, rigid=True, noAO=True); dr.tube([(.42, 1.4, .72, .026), (.42, 1.24, .73, .014), (.42, 1.12, .73, .03), (.42, 1.06, .73, .02)], n=7)
    # ---- ruff and ground leaves
    lf = [(0, 0), (.09, .1), (.14, .26), (.1, .42), (0, .58), (-.1, .42), (-.14, .26), (-.09, .1)]
    r = m.part('ruff', h=.03, mat='leaf', col=LEAF, rigid=True, paint=lambda v: (v.col.__imul__(np.where(v.nrm[:, 1] > 0, 1.0, .55)[:, None]), v.em.__iadd__(0)))
    def leafat(bn, at, yaw, pitch, k=1.0, col=LEAF, mir=False): r.extrude([(x * k, y * k) for x, y in lf], .015, at=at, R=rotm((0, yaw, 0)) @ rotm((pitch, 0, 0)), bone=bn, mirror=mir, col=col, bevel=0); r.capsule(np.array(at), np.array(at) + rotm((0, yaw, 0)) @ rotm((pitch, 0, 0)) @ np.array([0, .5 * k, 0]), .022, .012, bone=bn, mirror=mir, col='#86b050')
    leafat('ruffA*', (.13, 1.6, .02), 80, 62, 1.0, LEAF, True); leafat('ruffA*', (.11, 1.6, .1), 40, 78, .85, '#4f8f3c', True); leafat('ruffB*', (.09, 1.56, -.08), 130, 56, 1.05, '#4f8f3c', True); leafat('ruffC', (0, 1.54, -.08), 180, 50, 1.0); leafat('leaf*', (.14, .2, .04), 62, 66, 1.15, LEAF, True); leafat('leaf*', (.12, .18, -.08), 128, 72, 1.0, '#4f8f3c', True)
    return m
