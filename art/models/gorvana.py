"""Gorvana Emberhide - half-dragon war-chief. Reference champion: copy the structure, not the shapes."""
from sculpt import *
from human import Head, Hand, forged, arc

SK, BEL, DK, IRON, BRZ, LEA, FUR, HORN, HAIR = '#8f3d27', '#d59a66', '#4a1f1a', '#4a4650', '#c98a3c', '#4a2c20', '#2c211f', '#3a2a28', '#1d1417'

def make():
    B = {
        'root': (None, (0, 0, 0)), 'hips': ('root', (0, 1.02, 0)), 'spine': ('hips', (0, 1.2, 0)), 'chest': ('spine', (0, 1.44, -.01)),
        'neck': ('chest', (0, 1.83, .02)), 'head': ('neck', (0, 1.95, .07)), 'jaw': ('head', (0, 2.0, .12)),
        'clav*': ('chest', (.12, 1.74, 0)), 'armU*': ('clav*', (.37, 1.72, -.02)), 'armL*': ('armU*', (.6, 1.4, -.03)), 'hand*': ('armL*', (.79, 1.1, .05)), 'axe*': ('hand*', (.82, 1.02, .08)),
        'legU*': ('hips', (.18, .98, 0)), 'legL*': ('legU*', (.25, .54, .06)), 'foot*': ('legL*', (.27, .14, -.03)),
        'tail1': ('hips', (0, 1.02, -.2)), 'tail2': ('tail1', (0, .82, -.52)), 'tail3': ('tail2', (0, .58, -.84)), 'tail4': ('tail3', (0, .42, -1.16)), 'tail5': ('tail4', (0, .42, -1.46)),
        'wing*': ('chest', (.17, 1.72, -.2)), 'wingB*': ('wing*', (.5, 2.06, -.42)),
        'braid1': ('head', (0, 2.12, -.16)), 'braid2': ('braid1', (0, 1.88, -.3)), 'braid3': ('braid2', (0, 1.62, -.33)), 'braid4': ('braid3', (0, 1.38, -.33)),
        'loinF': ('hips', (0, .98, .2)), 'loinF2': ('loinF', (0, .72, .24)), 'loinB': ('hips', (0, .98, -.2)), 'loinB2': ('loinB', (0, .72, -.24)),
    }
    m = Model('gorvana', B, 2.45, bounds=((-1.7, -.1, -2.0), (1.7, 2.9, 1.2)), info={'springs': [
        {'bones': ['braid1', 'braid2', 'braid3', 'braid4'], 'stiff': .10, 'grav': 7}, {'bones': ['tail3', 'tail4', 'tail5'], 'stiff': .16, 'grav': 1, 'wind': .2},
        {'bones': ['loinF', 'loinF2'], 'stiff': .14, 'grav': 6}, {'bones': ['loinB', 'loinB2'], 'stiff': .14, 'grav': 6}],
        'tip': {'axe.L': [.82, 1.02, 1.0], 'axe.R': [-.82, 1.02, 1.0]}, 'mouth': [0, 2.02, .42]})

    # molten veins: thin bright lines where a noise field crosses zero
    def veins(v, amt=1.0, lo=.0):
        n = np.sin(v.x * 17 + 2.1 * np.sin(v.y * 9)) * np.cos(v.z * 15 + 1.7 * np.sin(v.x * 8 + v.y * 5)) + .55 * np.sin(v.y * 23 + 2 * np.sin(v.z * 11 + v.x * 6))
        w = np.clip(1 - np.abs(n) / .13, 0, 1) * np.clip((v.cur + .35) * 1.2, .25, 1) * amt
        w = w * np.clip((v.y - lo) * 4, 0, 1); v.col[:] = v.col * (1 - w[:, None]) + lin('#ff7a22') * w[:, None]; v.em[:] = np.maximum(v.em, w * 3.4)

    def skin(v):
        belly = np.clip((v.nrm[:, 2] - .35) * 2.2, 0, 1) * np.clip(1 - np.abs(v.x) / .2, 0, 1) * (v.y > .9) * (v.y < 1.9); v.col[:] = v.col * (1 - belly[:, None]) + lin(BEL) * belly[:, None]
        dark = np.clip(-v.nrm[:, 2] * .8, 0, 1)[:, None]; v.col[:] = v.col * (1 - dark * .45) + lin(DK) * dark * .45; veins(v, .9, 1.0)

    b = m.part('body', h=.035, mat='scale', col=SK, k=.09, paint=skin)
    b.ellipsoid((0, 1.05, -.01), (.235, .19, .185), bone='hips'); b.ellipsoid((0, 1.25, .0), (.2, .2, .155), bone='spine', k=.12); b.ellipsoid((0, 1.55, -.02), (.315, .27, .215), bone='chest', k=.12)
    b.ellipsoid((.14, 1.55, .13), (.165, .13, .11), bone='chest', mirror=True, k=.05); b.capsule((0, 1.72, -.02), (0, 1.98, .05), .135, .11, bone='neck'); b.ellipsoid((.18, 1.74, -.05), (.19, .1, .13), bone='chest', mirror=True)
    b.ellipsoid((.39, 1.71, -.02), (.155, .165, .15), bone='armU*', mirror=True); b.capsule((.42, 1.66, -.02), (.6, 1.4, -.03), .118, .09, bone='armU*', mirror=True); b.ellipsoid((.5, 1.55, .035), (.085, .13, .08), bone='armU*', mirror=True, rot=(0, 0, 35))
    b.capsule((.6, 1.4, -.03), (.785, 1.12, .045), .112, .076, bone='armL*', mirror=True, k=.07); b.ellipsoid((.64, 1.35, -.02), (.108, .14, .105), bone='armL*', mirror=True, rot=(0, 0, 33))
    b.capsule((.185, .98, 0), (.25, .56, .05), .178, .112, bone='legU*', mirror=True, k=.1); b.ellipsoid((.22, .82, .05), (.13, .22, .13), bone='legU*', mirror=True)
    b.capsule((.25, .54, .055), (.27, .16, -.03), .115, .07, bone='legL*', mirror=True, k=.07); b.ellipsoid((.262, .41, -.03), (.085, .15, .1), bone='legL*', mirror=True)
    b.tube([(0, 1.05, -.12, .17), (0, .84, -.5, .125), (0, .58, -.84, .09), (0, .42, -1.16, .062), (0, .42, -1.46, .03)], bone='tail1', k=.12)
    # tail follows its own bones: overlay invisible-size guides so weights hand over smoothly
    for i, (y, z, r) in enumerate([(.84, -.5, .125), (.58, -.84, .09), (.42, -1.16, .062), (.42, -1.44, .034)]): b.sphere((0, y, z), r * 1.02, bone=f'tail{i + 2}', k=.16)

    # clawed hands closed round the axes
    for sd, sg in (('L', 1), ('R', -1)): Hand(m, sd, (sg * .79, 1.1, .05), 1.52, haft=((sg * .82, 1.025, .075), (0, .02, 1), .031), morph={'fingers-diameter-incr': .8}, skin='#7a3422', mat='scale', claws=HORN, long=.06, fat=.001, paint=lambda v: veins(v, .5, .8))

    # feet: three-toed talons
    f = m.part('feet', h=.026, mat='scale', col='#6e2c1e', k=.05, mirror=True, bone='foot*', paint=lambda v: v.col.__imul__(np.clip(.55 + v.y * 3.5, .55, 1)[:, None]))
    f.ellipsoid((.27, .1, .02), (.095, .08, .13)); f.ellipsoid((.27, .07, -.1), (.055, .055, .07))
    for dx, dz in ((-.075, .2), (0, .24), (.075, .2)): f.capsule((.27 + dx * .5, .08, .06), (.27 + dx * 1.15, .045, dz), .052, .036)
    cl = m.part('claws', h=.018, mat='horn', col=HORN, mirror=True, bone='foot*')
    for dx, dz in ((-.086, .22), (0, .26), (.086, .22)): cl.tube([(.27 + dx, .062, dz - .02, .03), (.27 + dx * 1.12, .05, dz + .05, .02), (.27 + dx * 1.2, .012, dz + .095, .004)], n=7)

    # head: a woman's bones under a dragon's hide. Smooth skin round eyes and mouth, scales everywhere else, embers in the cracks
    HC, HK = np.array([0, 2.085, .035]), 1.30
    def drake(V, b):
        V = V.copy(); g = lambda cx, cy, rx, ry: np.exp(-(((np.abs(b[:, 0]) - cx) / rx) ** 2 + ((b[:, 1] - cy) / ry) ** 2)) * np.clip((b[:, 2] - 5) / 4, 0, 1)
        V[:, 2] += .15 * g(0, 67.2, 3.8, 3.2) - .10 * g(0, 69.3, 1.1, 1.0) + .10 * g(2.6, 75.0, 2.6, .9); V[:, 0] *= 1 + .10 * g(0, 66.5, 4, 2.5) + .22 * g(0, 69.6, 2.2, 2.6); V[:, 1] += .05 * g(0, 69.2, 1.6, 1.0); return V
    def hide(v):
        q = np.hypot(v.bx / 1.25, v.by - 69.5); soft = np.clip((7.2 - q) / 1.8, 0, 1) * (v.bz > 7); v.mat[:] = np.where(soft > .45, MAT_ID['skin'], MAT_ID['scale']); v.col[:] = v.fade(v.col, lin(SK) * .9, 1 - soft)
        thr = np.clip((64.5 - v.by) / 2.5, 0, 1) * (np.abs(v.bx) < 4.5) * (v.bz > 1); v.col[:] = v.fade(v.col, lin(BEL) * .8, thr * .8); war = (np.abs(np.abs(v.bx) - 3.2 - (71.5 - v.by) * .12) < .34) * (v.by < 71.6) * (v.by > 65.5) * (v.bz > 6); v.col[:] = v.fade(v.col, lin('#2a1210'), war * .85); veins(v, .45 * (1 - soft * .8), 1.9)
    hd = Head(m, HC, HK, {'male': .06, 'old': .08, 'muscle': .9, 'weight': .42, 'cheek-bones-incr': 1, 'head-rectangular': .3, 'chin-width-incr': .35, 'chin-prominent-incr': .4, 'forehead-scale-vert-decr': 1, 'head-scale-vert-decr': .4, 'nose-scale-horiz-incr': .5, 'nose-point-up': .4, 'eyebrows-*-down': .9, 'eye-scale-incr': .75, 'eye-corner2-up': .8, 'mouth-scale-horiz-incr': .4, 'mouth-lowerlip-volume-incr': .4},
              skin='#a04a32', lip='#4a1614', blush='#b8482a', shade='#3f1512', iris='#ffcf3a', iris2='#ff6a14', glow=1.5, slit=1, pupil=.6, liner=.95, lash=.7, lids='#3a1210', warp=drake, paint=hide); H = hd.H
    t = m.part('teeth', h=.0085, mat='bone', col='#efe2c4', noAO=True)
    for sg in (1, -1): a = hd.at(sg * 1.75, 65.75, -.006); t.tube([(*a, .0105), (*(a + (sg * .004, .022, .012)), .0085), (*(a + (sg * .001, .046, .008)), .002)], bone='jaw', n=6)
    # horns
    hn = m.part('horns', h=.024, mat='horn', col=HORN, bone='head', mirror=True, disp=('rings', .0045, 17), paint=lambda v: (v.col.__setitem__(slice(None), v.col + np.clip((v.z * -1 - .32) * 3.2, 0, 1)[:, None] * lin('#ff6a1a') * .55), v.em.__iadd__(np.clip((-v.z - .42) * 2.6, 0, 1))))
    hn.tube([(.085, 2.175, .07, .052), (.19, 2.30, -.01, .052), (.29, 2.39, -.2, .042), (.325, 2.43, -.40, .029), (.30, 2.52, -.56, .011)], n=24)
    hs = m.part('spikes', h=.0135, mat='horn', col=HORN, bone='head', mirror=True)     # a crest along the brow and spurs on the jaw instead of a beard
    for x, y, z, l in ((.062, 2.158, .152, .045), (.096, 2.165, .115, .055), (.118, 2.12, .055, .07)): hs.tube([(x, y - .012, z - .01, .016), (x * 1.12, y + l * .45, z - .012, .011), (x * 1.18, y + l, z - .045, .002)], n=6)
    for x, y, z, l in ((.112, 2.03, .045, .085), (.10, 1.975, .075, .07)): hs.tube([(x - .012, y, z, .017), (x + l * .55, y + .004, z - l * .5, .012), (x + l, y + .03, z - l * 1.1, .002)], n=7)
    cr = m.part('crest', h=.0145, mat='horn', col=HORN, bone='head', paint=lambda v: v.em.__iadd__(np.clip((v.y - 2.33) * 9, 0, 1) * .5))      # plates from the brow over the skull into the braid
    for i, a in enumerate((22, 44, 66, 90, 114, 136)):
        t = np.radians(a); L = (.05, .072, .09, .10, .095, .08)[i]; c, s_ = np.cos(t), np.sin(t); q = np.array([0, 2.095 + .160 * s_, .010 + .150 * c]); d = np.array([0, s_ + .1, c - 1.0]); d /= np.linalg.norm(d); cr.tube([(*(q - d * .02), .034), (*(q + d * L * .45), .026), (*(q + d * L), .004)], flat=.55, side=(1, 0, 0), n=7)
    for sg in (1, -1):
        for a, x, L in ((40, .05, .045), (70, .062, .055), (102, .066, .05)): t = np.radians(a); q = np.array([sg * x, 2.095 + .148 * np.sin(t), .010 + .140 * np.cos(t)]); d = np.array([sg * .35, np.sin(t), np.cos(t) - .9]); d /= np.linalg.norm(d); cr.tube([(*(q - d * .015), .026), (*(q + d * L), .004)], flat=.6, side=(1, 0, 0), n=5)
    # hair: shaved sides, thick warrior braid with ember rings
    hr = m.part('hair', h=.022, mat='hair', col=HAIR, k=.03, disp=('strands', .009, 24)); hr.ellipsoid((0, 2.165, -.055), (.088, .085, .15), bone='head'); hr.ellipsoid((0, 2.14, -.16), (.075, .085, .075), bone='braid1')
    pts = [(0, 2.12, -.17), (0, 2.0, -.25), (0, 1.88, -.3), (0, 1.75, -.325), (0, 1.62, -.33), (0, 1.5, -.335), (0, 1.38, -.33), (0, 1.27, -.32)]
    for i, (x, y, z) in enumerate(pts): r = .068 - i * .0045; hr.ellipsoid((.022 * (1 if i % 2 else -1), y, z), (r, .075, r * .9), bone=f'braid{min(4, i // 2 + 1)}', rot=(0, 0, 28 if i % 2 else -28))
    hr.tube([(0, 1.24, -.32, .035), (0, 1.15, -.32, .028), (.01, 1.05, -.31, .004)], bone='braid4')
    br = m.part('braidrings', h=.015, mat='gold', col=BRZ, rigid=True); [br.torus((0, y, z), .058, .015, bone=bn) for y, z, bn in ((2.06, -.215, 'braid1'), (1.56, -.332, 'braid3'), (1.255, -.32, 'braid4'))]

    # ---- armour: dark iron and bronze, asymmetric (big right pauldron, fur left)
    cp = m.part('cuirass', h=.028, mat='iron', col=IRON, bone='chest', rigid=True)
    with cp.group():
        cp.ellipsoid((0, 1.555, -.015), (.352, .275, .25), shell=.03); cp.ellipsoid((.14, 1.56, .12), (.2, .16, .142), mirror=True, k=.07)
        cp.plane((0, -1, 0), (0, 1.4, 0), op='clip'); cp.plane((0, 1, .3), (0, 1.77, .1), op='clip'); cp.ellipsoid((.37, 1.68, -.02), (.16, .24, .22), mirror=True, op='sub')
    ab = m.part('lames', h=.03, mat='iron', col='#3b3843', bone='spine', rigid=True) # overlapping belly plates
    for i, (y, rx, rz, bn) in enumerate(((1.4, .262, .215, 'chest'), (1.315, .248, .2, 'spine'), (1.23, .244, .196, 'spine'), (1.15, .252, .202, 'hips'))): ab.cone((0, y, -.005), rx * .97, rx * 1.05, .05, ez=rz / rx, rnd=.01, bone=bn)
    ct = m.part('trim', h=.02, mat='gold', col=BRZ, bone='chest', rigid=True)
    ct.tube([(.3, 1.43, .1, .016), (.17, 1.42, .235, .017), (0, 1.4, .275, .02), (-.17, 1.42, .235, .017), (-.3, 1.43, .1, .016)], n=24); ct.tube([(.2, 1.75, .13, .015), (.1, 1.7, .205, .015), (0, 1.62, .25, .018), (-.1, 1.7, .205, .015), (-.2, 1.75, .13, .015)], n=22); ct.capsule((0, 1.62, .25), (0, 1.4, .275), .016, .02)
    gg = m.part('gorget', h=.024, mat='iron', col=IRON, bone='chest', rigid=True); gt = m.part('gorgetTrim', h=.0165, mat='gold', col=BRZ, bone='chest', rigid=True)
    for y, r1, r2, bn in ((1.765, .262, .214, 'chest'), (1.822, .214, .186, 'neck')): gg.cone((0, y, -.005), r1, r2, .038, ez=.92, rnd=.01, bone=bn); gt.torus((0, y + .036, -.005), r2 + .006, .0145, ez=.92, bone=bn)
    gm = m.part('heart', h=.012, mat='glow', col='#ff5a14', bone='chest', rigid=True); gm.ellipsoid((0, 1.52, .272), (.036, .05, .024)); ct.torus((0, 1.52, .266), .05, .014, rot=(90, 0, 0), ez=1.3)
    # right pauldron: stacked plates with dragon spines
    pd = m.part('pauldron', h=.03, mat='iron', col=IRON, bone='clav.R', rigid=True)
    for i, (x, y, r) in enumerate(((-.4, 1.77, .235), (-.45, 1.70, .225), (-.49, 1.62, .205))):
        with pd.group(): pd.ellipsoid((x, y, -.02), (r, r * .78, r * 1.05), shell=.028, rot=(0, 0, 26 + i * 9)); pd.plane((-.5, -1, 0), (x, y - .035, 0), op='clip')
    pt = m.part('pauldronTrim', h=.024, mat='gold', col=BRZ, bone='clav.R', rigid=True)
    for i, (x, y, r) in enumerate(((-.4, 1.77, .238), (-.45, 1.70, .228), (-.49, 1.62, .208))):
        with pt.group(): pt.ellipsoid((x, y, -.02), (r, r * .78, r * 1.05), shell=.036, rnd=.004, rot=(0, 0, 26 + i * 9)); pt.plane((-.5, -1, 0), (x, y - .045, 0), op='clip'); pt.plane((.5, 1, 0), (x, y - .002, 0), op='clip')
    sp = m.part('pspikes', h=.02, mat='horn', col=HORN, bone='clav.R', rigid=True)
    for z, L in ((.12, .17), (-.03, .23), (-.17, .17)): sp.tube([(-.46, 1.92, z, .04), (-.55, 1.99 + L * .2, z * 1.1, .03), (-.6, 2.02 + L * .7, z * 1.25, .004)], n=9)
    # left shoulder: wolf fur + strap
    fu = m.part('furL', h=.03, mat='fur', col=FUR, bone='clav.L', k=.04, disp=('strands', .022, 13)); 
    for i in range(9): a = np.radians(-100 + i * 26); fu.capsule((.37 + .05 * np.cos(a), 1.83, .16 * np.sin(a)), (.5 + .1 * np.cos(a), 1.68 - .03 * (i % 2), .25 * np.sin(a)), .075, .022)
    fu.ellipsoid((.33, 1.82, -.01), (.17, .075, .17))
    st = m.part('straps', h=.021, mat='leather', col=LEA, bone='chest', rigid=True); st.tube([(.3, 1.8, .1, .019), (.12, 1.66, .245, .019), (-.12, 1.45, .295, .019), (-.3, 1.3, .16, .019)], flat=2.2, side=[(.5, .8, .2)] * 4, n=22); st.tube([(.3, 1.8, -.12, .019), (.1, 1.62, -.25, .019), (-.2, 1.4, -.25, .019), (-.3, 1.3, -.1, .019)], flat=2.2, side=[(.5, .8, -.2)] * 4, n=22)
    # belt, buckle, tassets, loincloth
    bl = m.part('belt', h=.026, mat='leather', col=LEA, bone='hips', rigid=True); bl.cyl((0, 1.09, -.005), .262, .055, ez=.84, rnd=.016); bl.cyl((0, 1.09, -.005), .272, .012, ez=.84)
    bu = m.part('buckle', h=.015, mat='gold', col=BRZ, bone='hips', rigid=True); bu.ellipsoid((0, 1.09, .222), (.085, .075, .035)); bu.tube([(.06, 1.13, .235, .018), (.12, 1.17, .225, .013), (.14, 1.22, .2, .003)], mirror=True, n=8); bu.ellipsoid((.03, 1.1, .255), (.016, .012, .02), mirror=True, op='sub'); [bu.sphere((.262 * np.sin(a), 1.09, .222 * np.cos(a)), .021) for a in np.radians([50, 85, 120, 240, 275, 310])]
    # thighs: three lames that flare one over the other, each with a bronze lip, pointed at the bottom
    ts = m.part('tassets', h=.029, mat='iron', col=IRON, bone='legU*', mirror=True, rigid=True); tt = m.part('tassetTrim', h=.0165, mat='gold', col=BRZ, bone='legU*', mirror=True, rigid=True); cut = lambda q: (q.plane((-1, 0, -.35), (.205, 0, .02), op='clip'), q.plane((0, 1, 0), (0, 1.02, 0), op='clip'))
    for i, (y0, y1, r) in enumerate(((1.02, .885, .190), (.915, .785, .205), (.815, .665, .221))):
        ax_ = np.array([.045, -.42, .02]); ax_ /= np.linalg.norm(ax_); c = np.array([.198 + .010 * i, (y0 + y1) / 2, .008 * i]); L = (y0 - y1) / 2; M_ = np.column_stack([np.cross(-ax_, [0, 0, 1.]) / np.linalg.norm(np.cross(-ax_, [0, 0, 1.])), -ax_, [0, 0, 1.]])
        with ts.group(): ts.cone(c, r + .022, r - .004, L, R=M_, rnd=.012); ts.cone(c, r - .030, r - .054, L * 1.4, R=M_, op="sub", rnd=.004); cut(ts)
        with tt.group(): tt._add('torus', [r + .020, .0155, 1, 1], c + ax_ * L * .96, R=M_); cut(tt)
    lo = m.part('loin', h=.024, mat='cloth', col='#7a1f1a', k=.02, paint=lambda v: v.col.__setitem__(slice(None), np.where((np.abs(np.abs(v.x) - .085) < .012)[:, None] | (v.y < .5)[:, None] & (v.y > .47)[:, None], lin(BRZ) * .8, v.col)))
    for s, bn in ((1, 'loinF'), (-1, 'loinB')): lo.box((0, .87, .215 * s), (.105, .13, .011), bone=bn, rot=(-7 * s, 0, 0)); lo.extrude([(-.11, .2), (.11, .2), (.1, -.1), (.04, -.17), (0, -.12), (-.05, -.19), (-.1, -.08)], .011, at=(0, .58, .25 * s), bone=bn + '2', rot=(-5 * s, 0, 0))
    # bracers and greaves
    bc = m.part('bracers', h=.027, mat='iron', col=IRON, bone='armL*', mirror=True, rigid=True); bc.cone((.7, 1.245, .005), .1, .125, .105, ez=1, rot=(-14, 0, 33), rnd=.008); bt = m.part('bracerTrim', h=.019, mat='gold', col=BRZ, bone='armL*', mirror=True, rigid=True); bt.torus((.758, 1.155, .032), .098, .016, rot=(-14, 0, 33)); bt.torus((.645, 1.33, -.018), .124, .016, rot=(-14, 0, 33))
    bs = m.part('bracerSpikes', h=.017, mat='horn', col=HORN, bone='armL*', mirror=True, rigid=True); [bs.tube([(.79 + .02 * i, 1.24 + .06 * i, 0, .022), (.88 + .03 * i, 1.25 + .1 * i, -.02, .014), (.93 + .04 * i, 1.29 + .12 * i, -.04, .003)], n=7) for i in range(2)]
    gr = m.part('greaves', h=.028, mat='iron', col=IRON, bone='legL*', mirror=True, rigid=True)
    with gr.group(): gr.capsule((.25, .5, .05), (.27, .19, -.02), .148, .1, shell=.03); gr.plane((0, 0, -1), .035, op='clip'); gr.plane((0, 1, 0), .5, op='clip'); gr.plane((0, -1, 0), -.2, op='clip')
    kn = m.part('knees', h=.0235, mat='iron', col=IRON, bone='legL*', mirror=True, rigid=True); kn.ellipsoid((.25, .565, .125), (.108, .118, .085), disp=('dents', .004, 8)); kn.tube([(.25, .60, .195, .03), (.25, .665, .235, .02), (.25, .72, .245, .004)], n=7, mat='horn', col=HORN); gt.torus((.25, .478, .052), .142, .0165, ez=1, bone='legL*', mirror=True)

    # wings: small, scarred, half folded
    w = m.part('wingArm', h=.026, mat='scale', col=DK, k=.03, mirror=True); w.tube([(.15, 1.7, -.2, .055), (.3, 1.92, -.36, .042), (.52, 2.08, -.42, .034)], bone='wing*', n=10); w.tube([(.52, 2.08, -.42, .034), (.7, 1.8, -.51, .026), (.82, 1.43, -.56, .012)], bone='wingB*', n=10); w.tube([(.52, 2.08, -.42, .03), (.56, 1.7, -.53, .024), (.58, 1.32, -.6, .012)], bone='wingB*', n=10); w.tube([(.52, 2.08, -.42, .028), (.4, 1.68, -.51, .022), (.36, 1.36, -.55, .012)], bone='wingB*', n=10)
    w.cone((.535, 2.12, -.41), .024, .002, .05, rot=(-20, 0, -12), bone='wing*', mat='horn', col=HORN)
    wm = m.part('membrane', h=.034, mat='leather', col='#b23a1c', mirror=True, bone='wingB*', paint=lambda v: (v.col.__imul__((.45 + .75 * np.clip((v.y - 1.25) / .8, 0, 1))[:, None]), v.em.__iadd__(.12)))
    wm.extrude([(.17, 1.68), (.3, 1.9), (.52, 2.07), (.64, 1.93), (.72, 1.78), (.82, 1.43), (.74, 1.52), (.69, 1.42), (.64, 1.47), (.58, 1.31), (.52, 1.46), (.46, 1.4), (.43, 1.5), (.36, 1.36), (.3, 1.52)], .009, at=(0, 0, -.5), rnd=.003)
    # back spines
    bsn = m.part('spines', h=.019, mat='horn', col=HORN); [bsn.tube([(0, y, z, r), (0, y + .05, z - .06, r * .7), (0, y + .075, z - .13, .003)], bone=bn, n=6) for y, z, r, bn in ((1.68, -.2, .04, 'chest'), (1.5, -.22, .042, 'chest'), (1.32, -.17, .038, 'spine'), (.98, -.3, .036, 'tail1'), (.82, -.6, .032, 'tail2'), (.6, -.88, .026, 'tail3'), (.48, -1.16, .02, 'tail4'))]
    td = m.part('spade', h=.02, mat='horn', col='#5a2418', bone='tail5', rigid=True, paint=lambda v: v.em.__iadd__(np.clip((-v.z - 1.6) * 5, 0, 1) * 1.3)); td.extrude([(0, .1), (.05, .02), (.15, -.1), (.07, -.1), (0, -.3), (-.07, -.1), (-.15, -.1), (-.05, .02)], .03, at=(0, .42, -1.46), rot=(90, 0, 0), bevel=.45)

    # twin axes: molten-edged bearded blades, haft along +Z (forward) out of the fist
    hf = m.part('haft', h=.022, hidden=True, mat='wood', col='#3b2417', bone='axe*', mirror=True, rigid=True); hf.tube([(.82, 1.02, -.34, .024), (.82, 1.03, .1, .026), (.82, 1.02, .74, .027)], n=14); hf.tube([(.82, 1.02, -.12, .031), (.82, 1.03, .2, .031)], n=6, mat='leather', col='#5a3020')
    # bearded crescents, the edge still white from the forge; a spike on the back
    AR = np.column_stack([(0, 0, 1.), (0, -1., 0), (1., 0, 0)]); cres = arc(-.02, .10, .305, 152, 28, 14, .29)
    forged(m, 'axeBlade', [(.095, .02), (.135, .10), (.225, .165), cres[-1]] + cres[::-1][1:] + [(-.235, .135), (-.115, .085), (-.095, .02)], set(range(3, 3 + 14)), .026, .062, (.82, 1.02, .62), AR, 'axe*', col='#5d5a69', glow=('#ff9a3c', 2.6), mirror=True, thin=lambda x, y: 1.25 - y * 1.6)
    forged(m, 'axeSpike', [(-.055, -.01), (-.02, -.12), (.005, -.235), (.035, -.115), (.055, -.01)], {0, 1, 2, 3}, .021, .024, (.82, 1.02, .62), AR, 'axe*', col='#5d5a69', mirror=True)
    ag = m.part('axeGold', h=.0175, hidden=True, mat='gold', col=BRZ, bone='axe*', mirror=True, rigid=True); ag.box((.82, 1.02, .62), (.042, .05, .1), rnd=.012); ag.sphere((.82, 1.02, -.36), .04); ag.cone((.82, 1.02, .8), .032, .006, .06, rot=(90, 0, 0)); [ag.torus((.82, 1.025, z), .031, .009, rot=(90, 0, 0)) for z in (.22, .46)]
    return m
