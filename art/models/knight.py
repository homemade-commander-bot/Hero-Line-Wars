"""Spectral kingsguard: he swore to stand until relieved. Nobody has come. Gilt plate over a pale fire, burning away below the knee."""
from sculpt import *
from necro import Lean, weigh

GOLD, DEEP, GHOST, PALE, CLOTH = '#e2b34a', '#6e4316', '#d9a441', '#fff0c0', '#8a5a20'

def make():
    B = {
        'root': (None, (0, 0, 0)), 'hips': ('root', (0, 1.02, 0)), 'spine': ('hips', (0, 1.16, 0)), 'chest': ('spine', (0, 1.36, 0)), 'neck': ('chest', (0, 1.62, .01)), 'head': ('neck', (0, 1.7, .03)),
        'clav*': ('chest', (.1, 1.56, 0)), 'armU*': ('clav*', (.31, 1.54, 0)), 'armL*': ('armU*', (.47, 1.27, .02)), 'hand*': ('armL*', (.55, 1.02, .12)), 'sword': ('hand.R', (-.56, .99, .16)),
        'legU*': ('hips', (.14, .98, 0)), 'legL*': ('legU*', (.18, .58, .03)), 'foot*': ('legL*', (.19, .28, -.06)), 'cape1': ('chest', (0, 1.52, -.17)), 'cape2': ('cape1', (0, 1.1, -.3)), 'cape3': ('cape2', (0, .7, -.4)), 'wingH*': ('head', (.13, 1.86, -.02)),
    }
    m = Lean('knight', B, 2.15, bounds=((-1.0, .0, -.95), (1.0, 2.6, 1.75)), info={'tip': {'sword': [-.56, .99, 1.6]}, 'mouth': [0, 1.72, .16]})
    m.budget = 3450; m.keep = {'helm': 1.5, 'visor': 1.6, 'blade': 1.2, 'helmwings': 1.2}
    def gilt(v): lo = np.clip((.95 - v.y) * 2.2, 0, 1); v.col[:] = v.col * (1 - .5 * lo)[:, None]; v.em[:] += .3 + .5 * np.clip((.62 - v.y) * 4, 0, 1) + .3 * np.clip(.45 - v.ao, 0, .4)
    def fire(v): k = np.clip((v.y - .1) / 1.4, 0, 1)[:, None]; v.col[:] = lin('#ff9a2a') * (1 - k) * .8 + lin(PALE) * k * .75; v.em[:] += .4 * (1 - k[:, 0])
    # ---- the pale fire inside
    b = m.part('spirit', h=.036, mat='ghost', col=GHOST, k=.06, paint=fire); b.ellipsoid((0, 1.18, 0), (.17, .17, .13), bone='spine'); b.capsule((0, 1.55, 0), (0, 1.72, .03), .085, .08, bone='neck'); b.capsule((.33, 1.5, 0), (.47, 1.27, .02), .085, .07, bone='armU*', mirror=True); b.capsule((.14, .98, 0), (.18, .6, .03), .125, .09, bone='legU*', mirror=True); b.ellipsoid((0, 1.02, 0), (.2, .12, .15), bone='hips')
    b.tube([(.18, .6, .03, .09), (.19, .42, -.0, .075), (.17, .26, -.1, .05), (.21, .12, -.22, .012)], bone='legL*', mirror=True, n=9, k=.05); b.tube([(.21, .5, .0, .05), (.25, .3, -.1, .035), (.23, .2, -.2, .008)], bone='legL*', mirror=True, n=6, k=.03)
    # ---- plate
    cu = m.part('cuirass', h=.036, mat='gold', col=GOLD, rigid=True, paint=gilt); cu.ellipsoid((0, 1.42, .0), (.29, .23, .21), bone='chest'); cu.box((0, 1.42, .17), (.03, .15, .05), rnd=.025, bone='chest', k=.03); cu.cone((0, 1.6, .0), .21, .13, .06, ez=.8, bone='chest')
    for y, r, bn in ((1.2, .215, 'spine'), (1.1, .235, 'hips')): cu.cone((0, y, 0), r + .02, r - .02, .05, ez=.8, bone=bn, rnd=.01)
    pd = m.part('pauldrons', h=.036, mat='gold', col=GOLD, rigid=True, mirror=True, paint=gilt)
    for i, (x, y, r) in enumerate(((.33, 1.61, .175), (.38, 1.53, .16))):
        with pd.group(): pd.ellipsoid((x, y, 0), (r, r * .8, r * 1.1), shell=.034, rot=(0, 0, -22 - i * 12), bone='clav*'); pd.plane((.45, -1, 0), (x, y - .03, 0), op='clip')
    pd.tube([(.4, 1.7, 0, .045), (.5, 1.8, -.02, .034), (.56, 1.92, -.05, .005)], bone='clav*', n=6); pd.capsule((.48, 1.24, .03), (.54, 1.07, .1), .095, .08, bone='armL*'); pd.ellipsoid((.47, 1.27, -.02), (.08, .08, .09), bone='armL*'); pd.ellipsoid((.56, 1.0, .15), (.07, .075, .08), bone='hand*')
    for i, y in enumerate((.9, .79)): 
        with pd.group(): pd.capsule((.16, y + .1, 0), (.18, y - .06, .01), .165 + i * .012, .165 + i * .012, shell=.034, bone='legU*'); pd.plane((0, 1, 0), (0, y + .06, 0), op='clip'); pd.plane((0, -1, 0), (0, y - .06, 0), op='clip'); pd.plane((-1, 0, -.5), (.16, 0, .0), op='clip')
    pd.ellipsoid((.18, .58, .08), (.095, .12, .07), bone='legL*'); pd.tube([(.18, .62, .14, .03), (.18, .74, .17, .006)], n=4, bone='legL*')
    tr = m.part('trim', h=.024, mat='glow', col='#ffd46a', rigid=True, noAO=True); tr.tube([(-.2, 1.51, .15, .024), (0, 1.33, .23, .026), (.2, 1.51, .15, .024)], n=10, bone='chest'); tr.torus((0, 1.1, 0), .25, .024, ez=.8, bone='hips'); tr.ellipsoid((0, 1.44, .22), (.032, .045, .022), bone='chest')
    # ---- winged helm: no face, two slits of light
    h = m.part('helm', h=.026, mat='gold', col=GOLD, bone='head', rigid=True, paint=gilt); h.ellipsoid((0, 1.83, .02), (.135, .165, .155)); h.cone((0, 1.73, .03), .13, .135, .09, ez=1.1); h.box((0, 1.79, .17), (.02, .12, .03), rnd=.014); h.tube([(0, 1.9, .16, .025), (0, 2.02, .06, .034), (0, 2.0, -.1, .03), (0, 1.88, -.17, .012)], n=8); h.box((.065, 1.835, .175), (.05, .017, .05), op='sub', mirror=True, rot=(0, 20, -8)); h.box((.05, 1.72, .19), (.012, .055, .05), op='sub', mirror=True)
    v_ = m.part('visor', h=.017, mat='glow', col=PALE, bone='head', rigid=True, noAO=True); v_.box((.062, 1.835, .14), (.045, .014, .014), mirror=True, rot=(0, 20, -8), rnd=.004)
    w = m.part('helmwings', h=.028, mat='ghost', col='#ffe2a0', bone='wingH*', mirror=True, rigid=True, paint=lambda v: v.em.__iadd__(np.clip((v.y - 1.95) * 1.4, 0, .7))); w.extrude([(-.02, -.08), (.12, -.05), (.1, .06), (.24, .02), (.2, .14), (.36, .13), (.29, .24), (.46, .28), (.34, .36), (.5, .48), (.26, .42), (.06, .24)], .016, at=(.12, 1.84, -.02), rot=(-34, 30, -20))
    # ---- cape and tabard, both fraying into light
    def rag(v): fire(v); v.col[:] *= (.5 + .4 * np.sin(np.arctan2(v.x, -v.z) * 16) ** 2 + .5 * np.clip((.7 - v.y) * 1.6, 0, 1))[:, None]
    c = m.part('cape', h=.036, mat='ghost', col=GHOST, paint=lambda v: (rag(v), weigh(m, v, -v.y, [(-1.4, 'cape1'), (-1.14, 'cape2'), (-.86, 'cape2'), (-.6, 'cape3')])))
    with c.group():
        c.skirt((0, 1.56, .0), .2, .47, 1.24, folds=9, amp=.045, arc=(180, 62), bone='cape1')
        for x, y0, r in ((-.3, .28, .1), (-.1, .2, .09), (.14, .3, .11), (.34, .22, .09)): c.capsule((x, .1, -.4), (x * .9, y0 + .3, -.45), r, .02, op='sub', bone=None)
    tb = m.part('tabard', h=.032, mat='ghost', col=GHOST, paint=rag); tb.extrude([(-.11, .2), (.11, .2), (.14, -.2), (.07, -.42), (.03, -.24), (-.02, -.5), (-.06, -.26), (-.13, -.36)], .014, at=(0, .92, .21), rot=(-6, 0, 0), bone='hips')
    # ---- greatsword, point forward out of the fist (+Z) like every weapon in the game
    g = m.part('blade', h=.026, mat='steel', col='#d8c48a', bone='sword', rigid=True, paint=lambda v: (v.em.__iadd__(.35 + .7 * np.clip((v.z - .45) * .8, 0, 1) * (np.abs(v.x + .56) < .04)), v.col.__setitem__(np.abs(v.x + .56) < .026, lin(PALE)))); g.extrude([(-.075, .0), (.075, .0), (.085, .5), (.07, 1.0), (0, 1.24), (-.07, 1.0), (-.085, .5)], .026, at=(-.56, .99, .42), rot=(90, 0, 0), bevel=.4, ridge=.012)
    gh = m.part('hilt', h=.028, mat='gold', col=GOLD, bone='sword', rigid=True, paint=gilt); gh.tube([(-.8, .99, .47, .022), (-.68, .99, .39, .034), (-.56, .99, .38, .04), (-.44, .99, .39, .034), (-.32, .99, .47, .022)], n=10); gh.capsule((-.56, .99, -.14), (-.56, .99, .38), .027, .029); gh.sphere((-.56, .99, -.17), .05)
    return m
