"""Briarfang Wolf - a pack hunter that sleeps in the rose thickets and brings the thicket along. T1 horde unit, <= 3k verts."""
from sculpt import *

FUR, DARK, PALE, MANE, VINE, THORN, BLOOM, TEAM = '#4b4c57', '#1b1a22', '#9b9ba3', '#a9a8ab', '#3f5a1c', '#e0c98e', '#8b3fd0', '#a8a8a8'

def make():
    B = {
        'root': (None, (0, 0, 0)), 'hips': ('root', (0, .76, -.44)), 'spine': ('hips', (0, .80, -.2)), 'chest': ('spine', (0, .78, .06)),
        'neck': ('chest', (0, .88, .3)), 'head': ('neck', (0, .95, .56)), 'jaw': ('head', (0, .88, .6)), 'ear*': ('head', (.085, 1.06, .54)), 'mane': ('neck', (0, .9, .3)),
        'legFU*': ('chest', (.15, .7, .18)), 'legFL*': ('legFU*', (.18, .43, .08)), 'footF*': ('legFL*', (.18, .13, .16)),
        'legU*': ('hips', (.13, .7, -.42)), 'legL*': ('legU*', (.17, .46, -.3)), 'foot*': ('legL*', (.165, .25, -.53)),
        'tail1': ('hips', (0, .84, -.6)), 'tail2': ('tail1', (0, .8, -.82)), 'tail3': ('tail2', (0, .74, -1.04)), 'cloth': ('chest', (0, .95, .02)),
    }
    m = Model('wolf', B, 1.2, bounds=((-.65, -.05, -1.45), (.65, 1.45, 1.2)), info={'tip': {'jaw': [0, .88, .98]}, 'mouth': [0, .9, .95]})
    mix = lambda v, c, w: v.col.__setitem__(slice(None), v.col * (1 - w[:, None]) + lin(c) * w[:, None])

    def coat(v):
        f = v.mat == MAT_ID['fur']; keep = v.col.copy(); mix(v, DARK, np.clip(v.nrm[:, 1] * 1.4 - .55, 0, .8) * (np.abs(v.x) < .13) + np.clip((.3 - v.y) * 3, 0, .8)); mix(v, PALE, np.clip(-v.nrm[:, 1] * 1.1 - .1, 0, .7) * (v.y > .45)); v.col[~f] = keep[~f]
        c = ~f; v.col[c & ((v.y < .7) | (v.z < -.3))] = lin('#ededed')
    b = m.part('body', h=.062, mat='fur', col=FUR, k=.09, paint=coat, disp=('strands', .012, 9))
    b.ellipsoid((0, .74, .12), (.2, .24, .27), bone='chest'); b.ellipsoid((0, .77, -.18), (.155, .17, .24), bone='spine', k=.12); b.ellipsoid((0, .75, -.45), (.165, .19, .2), bone='hips', k=.12)
    b.ellipsoid((0, .795, -.14), (.205, .2, .24), bone='cloth', mat='team', col=TEAM, k=0, disp=('lump', .018, 7))
    b.tube([(0, .84, -.6, .06), (0, .81, -.8, .1), (0, .74, -1.02, .1), (0, .64, -1.28, .03)], bone='tail1', n=8, k=.06)
    for i, (y, z, r) in enumerate(((.8, -.86, .1), (.72, -1.1, .085))): b.sphere((0, y, z), r, bone=f'tail{i + 2}', k=.07)
    L = m.part('legs', h=.058, mat='fur', col=FUR, k=.05, mirror=True, paint=coat)
    L.ellipsoid((.14, .62, .17), (.085, .17, .12), bone='legFU*'); L.capsule((.17, .5, .1), (.18, .4, .08), .075, .06, bone='legFU*'); L.capsule((.18, .42, .08), (.18, .13, .16), .06, .05, bone='legFL*'); L.ellipsoid((.18, .05, .215), (.07, .052, .1), bone='footF*')
    L.ellipsoid((.14, .62, -.4), (.095, .17, .15), bone='legU*'); L.capsule((.165, .5, -.32), (.165, .27, -.52), .07, .05, bone='legL*'); L.capsule((.165, .25, -.53), (.165, .08, -.5), .05, .05, bone='foot*'); L.ellipsoid((.165, .048, -.44), (.068, .05, .1), bone='foot*')

    # mane: a ruff far too big for him, dark at the roots and frosted at the tips
    def ruff(v): r = np.sqrt(v.x ** 2 + (v.y - .9) ** 2 + ((v.z - .32) * .7) ** 2); mix(v, DARK, np.clip((.40 - r) * 6.5, 0, .9))
    M = m.part('mane', h=.066, mat='fur', col=MANE, k=.045, bone='mane', paint=ruff)
    M.ellipsoid((0, .9, .27), (.28, .29, .22))
    for n, z0, R0, R1, dz, ph, w in ((9, .3, .2, .47, -.24, .5, .1), (8, .42, .17, .36, -.05, 0, .085)):
        for i in range(n): a = 2 * np.pi * (i + ph) / n; q = R1 * (1 + .13 * np.sin(i * 2.4)); u = -.05 if np.cos(a) < -.3 else 0; M.capsule((R0 * np.sin(a), .9 + R0 * np.cos(a), z0), (q * np.sin(a), .9 + q * np.cos(a) - u, z0 + dz), w, .028)

    # head: long jaws, heavy brow, eyes like coals
    def face(v):
        mix(v, DARK, np.clip((v.y - .98) * 9, 0, .75) * (v.z < .95)); mix(v, PALE, np.clip((.95 - v.y) * 14, 0, .75)); v.col[(v.z > .945) & (v.y > .915)] = lin('#120c0d')
        v.col[:] *= (1 - .85 * np.exp(-(((np.abs(v.x) - .075) / .05) ** 2 + ((v.y - 1.0) / .035) ** 2 + ((v.z - .7) / .07) ** 2)))[:, None]
    H = m.part('head', h=.041, mat='fur', col=FUR, k=.05, bone='head', paint=face)
    H.ellipsoid((0, .97, .57), (.13, .12, .14)); H.capsule((0, .965, .66), (0, .94, .93), .085, .056, fz=.9); H.capsule((.03, 1.035, .73), (.1, 1.055, .62), .032, .034, mirror=True, k=.03); H.sphere((0, .955, .965), .038, k=.02)
    H.tube([(.075, 1.05, .52, .05), (.11, 1.15, .47, .038), (.125, 1.23, .4, .016)], flat=1.3, bone='ear*', mirror=True, n=6)
    J = m.part('jawm', h=.046, mat='fur', col=PALE, k=.03, bone='jaw', paint=lambda v: v.col.__setitem__(v.nrm[:, 1] > .6, lin('#6a1418'))); J.capsule((0, .87, .6), (0, .86, .9), .062, .042, fz=.62)
    t = m.part('teeth', h=.024, mat='bone', col='#efe2c4', noAO=True); [t.cone((x, .892, z), .003, .019, .03, mirror=True, bone='head', rnd=.001) for x, z in ((.042, .93),)]; t.cone((.034, .9, .9), .018, .003, .026, mirror=True, bone='jaw', rnd=.001)
    e = m.part('eyes', h=.0235, mat='glow', col='#ff2a14', bone='head', noAO=True, em=1.2); e.ellipsoid((.078, .998, .705), (.032, .02, .03), mirror=True, rot=(0, 25, -22))

    # briar: one long bramble wound round the ruff and down the back, still in flower
    th = lambda P, n: spline(np.asarray(P, float), n)
    path = [(-.26, .62, .46), (-.37, .84, .4), (-.27, 1.13, .36), (.02, 1.255, .3), (.3, 1.13, .3), (.38, .86, .38), (.27, .62, .42)]; back = [(.24, 1.17, .16), (.02, 1.14, -.02), (-.14, .98, -.16), (-.12, .95, -.34), (.07, .97, -.48), (.12, .86, -.62)]
    V = m.part('briar', h=.05, mat='wood', col=VINE, k=.01, bone='mane'); V.tube([(*q, .032) for q in path], n=18)
    for i, (x, y, z) in enumerate(back[:-1]): V.tube([(*back[i], .031), (*back[i + 1], .029)], bone=('mane', 'chest', 'spine', 'spine', 'hips')[i], n=4)
    for P, n, bn in ((path, 9, 'mane'), (back, 6, 'spine')):
        Q = th(P, n)
        for i in range(1, n): d = Q[i] - np.array([0, .88 if bn == 'mane' else .78, Q[i][2]]); d /= np.linalg.norm(d); V.capsule(Q[i], Q[i] + d * .1 + np.array([0, 0, -.03]), .03, .008, bone=bn if bn == 'mane' else ('chest' if Q[i][2] > 0 else 'spine' if Q[i][2] > -.35 else 'hips'), mat='horn', col=THORN)
    F = m.part('blooms', h=.051, mat='leaf', col=BLOOM, rigid=True, k=.01) # thistle heads: green cup, violet brush
    for x, y, z, bn, r in ((.27, 1.2, .28, 'mane', (-10, 0, -40)), (-.33, 1.05, .38, 'mane', (14, 0, 46)), (-.12, 1.02, -.24, 'spine', (-14, 0, 12))): F.cone((x, y, z), .045, .1, .05, rot=r, bone=bn)
    return m
