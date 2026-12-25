"""Sylri's owl spirit: a barn owl cut out of moonlight. The crescent on its back is what the camera sees first."""
from sculpt import *
from necro import Lean, weigh

NIGHT, VIOLET, LILAC, MOON = '#3c2a86', '#6a4fd0', '#b9a0ff', '#f1eaff'
Y = 1.62

def make():
    B = {'root': (None, (0, 0, 0)), 'hips': ('root', (0, 1.56, -.06)), 'chest': ('hips', (0, 1.58, .04)), 'head': ('chest', (0, 1.66, .17)), 'wing*': ('chest', (.1, Y, .06)), 'wingB*': ('wing*', (.33, Y, .06)), 'wingC*': ('wingB*', (.52, Y, 0)), 'foot*': ('hips', (.07, 1.44, -.02)), 'tail1': ('hips', (0, 1.55, -.22)), 'tail2': ('tail1', (0, 1.54, -.46))}
    m = Lean('owl', B, 1.95, bounds=((-.85, 1.1, -1.05), (.85, 2.1, .6)), info={'mouth': [0, 1.64, .36], 'tip': {'foot.L': [.07, 1.36, .06], 'foot.R': [-.07, 1.36, .06]}})
    m.budget = 1390; m.keep = {'head': 1.6, 'eyes': 1.8, 'moon': 1.6}
    def glowup(v, k):  # deep violet body to white-hot feather tips
        k = np.clip(k, 0, 1)[:, None]; v.col[:] = lin(NIGHT) * (1 - k) ** 2 + 2 * lin(VIOLET) * k * (1 - k) + lin(LILAC) * k ** 2; v.em[:] = .1 + .75 * k[:, 0] ** 2
    b = m.part('body', h=.022, mat='ghost', col=VIOLET, k=.06, paint=lambda v: glowup(v, .3 - v.z * .7 + .35 * np.clip(-v.nrm[:, 1], 0, 1))); b.ellipsoid((0, 1.56, -.03), (.145, .14, .25), rot=(-8, 0, 0), bone='chest'); b.ellipsoid((0, 1.55, -.2), (.1, .09, .16), bone='hips')
    H = m.part('head', h=.018, mat='ghost', col=VIOLET, k=.03, bone='head', paint=lambda v: glowup(v, .34 + .5 * np.clip(v.nrm[:, 2], 0, 1) * (v.z > .24) - .25 * (v.y > 1.74))); H.ellipsoid((0, 1.67, .2), (.165, .145, .13)); H.ellipsoid((.075, 1.665, .285), (.088, .095, .035), mirror=True, rot=(0, 18, 0)); H.tube([(.09, 1.77, .22, .035), (.15, 1.87, .17, .026), (.2, 1.95, .08, .004)], mirror=True, n=6); H.cone((0, 1.62, .345), .026, .004, .04, rot=(150, 0, 0), k=0, mat='gold', col='#e8c060')
    e = m.part('eyes', h=.013, mat='glow', col=MOON, bone='head', rigid=True, noAO=True); e.ellipsoid((.075, 1.675, .318), (.045, .047, .02), mirror=True, rot=(0, 18, 0)); p = m.part('pupil', h=.01, mat='void', col='#1a0f40', bone='head', rigid=True, noAO=True); p.ellipsoid((.072, 1.675, .336), (.016, .03, .012), mirror=True, rot=(0, 18, 0))
    wing = [(.09, .1), (.24, .2), (.38, .2), (.5, .15), (.72, .08), (.58, .045), (.73, -.06), (.56, -.045), (.68, -.2), (.5, -.12), (.57, -.32), (.42, -.17), (.44, -.38), (.33, -.19), (.32, -.36), (.24, -.17), (.2, -.27), (.08, -.14)]
    def sk(v): glowup(v, np.hypot(np.abs(v.x) - .1, (v.z - .1) * 1.1) * 1.35 + .12 * np.sin(np.arctan2(np.abs(v.x) - .1, .25 - v.z) * 22)); v.y[:] += .05 * np.sin(np.clip((np.abs(v.x) - .08) / .64, 0, 1) * np.pi); [weigh(m, v, np.abs(v.x), [(.05, 'chest'), (.15, 'wing' + s), (.28, 'wing' + s), (.38, 'wingB' + s), (.46, 'wingB' + s), (.6, 'wingC' + s)], q) for s, q in (('.L', v.x >= 0), ('.R', v.x < 0))]
    w = m.part('wings', h=.02, mat='ghost', col=VIOLET, mirror=True, paint=sk); w.extrude(wing, .014, at=(0, Y, 0), rot=(90, 0, 0), bone='wing*'); w.tube([(.08, Y, .1, .04), (.24, Y + .01, .18, .032), (.4, Y + .005, .18, .024), (.52, Y, .13, .015)], bone='wing*', n=8)
    t = m.part('tail', h=.02, mat='ghost', col=VIOLET, paint=lambda v: (glowup(v, (-v.z - .2) * 1.5), weigh(m, v, -v.z, [(.2, 'hips'), (.3, 'tail1'), (.42, 'tail1'), (.56, 'tail2')]))); t.extrude([(-.05, -.18), (.05, -.18), (.17, -.44), (.1, -.42), (.09, -.54), (.04, -.47), (0, -.6), (-.04, -.47), (-.09, -.54), (-.1, -.42), (-.17, -.44)], .014, at=(0, 1.55, 0), rot=(90, 0, 0), bone='tail1'); [t.tube([(x, 1.54, -.42, .026), (x * 1.5, 1.5, -.64, .02), (x * .8, 1.53, -.86, .004)], bone='tail2', n=6) for x in (-.07, .07)]
    f = m.part('feet', h=.017, mat='glow', col=LILAC, bone='foot*', mirror=True, rigid=True, noAO=True); [f.tube([(.07, 1.44, -.02, .02), (.07 + dx, 1.385, .03, .015), (.07 + dx * 1.3, 1.335, .02, .004)], n=5) for dx in (-.045, .045)]
    a = np.radians(np.linspace(-118, 118, 11)); mo = m.part('moon', h=.016, mat='glow', col=MOON, bone='chest', rigid=True, noAO=True); mo.extrude([(np.sin(q) * .105, -np.cos(q) * .105) for q in a] + [(np.sin(q) * .088, .042 - np.cos(q) * .088) for q in a[::-1] * .9], .012, at=(0, 1.708, -.04), rot=(82, 0, 0))
    return m
