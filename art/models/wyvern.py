"""Elder Wyvern: three owners, two ransoms, one good eye. The spears are still in from the second war; she has stopped noticing."""
from sculpt import *
from necro import Lean, weigh

GREEN, DEEP, BELLY, MEMB, HORN, GOLD, LEA, ACID, TEAM = '#4f8f58', '#234430', '#b8b478', '#8d9a3c', '#b9ab84', '#b8893a', '#5b3a26', '#b8ff3c', '#d4d4d4'
Y = 2.72  # wing plane
# wing plan (left): shoulder, elbow, wrist, then finger tips front to back, then where the skin meets the hip
SH, EL, WR, TIPS, HIP = (.24, .28), (1.0, -.02), (1.66, .42), [(3.02, -.02), (2.86, -.92), (2.2, -1.5), (1.36, -1.52)], (.16, -.86)

def make():
    B = {
        'root': (None, (0, 0, 0)), 'hips': ('root', (0, 2.5, -.35)), 'spine': ('hips', (0, 2.54, -.2)), 'chest': ('spine', (0, 2.58, .05)), 'neck': ('chest', (0, 2.66, .55)), 'neck2': ('neck', (0, 2.86, 1.0)), 'head': ('neck2', (0, 3.04, 1.5)), 'jaw': ('head', (0.0, 2.925, 1.73)), 'sac': ('neck2', (0, 2.84, 1.32)),
        'wing*': ('chest', (.24, Y, .2)), 'wingB*': ('wing*', (1.0, Y, 0)), 'wingC*': ('wingB*', (1.66, Y, .2)), 'wingD*': ('wingC*', (2.3, Y, -.2)),
        'legU*': ('hips', (.22, 2.4, -.5)), 'legL*': ('legU*', (.34, 2.12, -.2)), 'foot*': ('legL*', (.33, 1.84, -.52)),
        'tail1': ('hips', (0, 2.48, -.85)), 'tail2': ('tail1', (0, 2.43, -1.4)), 'tail3': ('tail2', (0, 2.4, -1.95)), 'tail4': ('tail3', (0, 2.41, -2.5)), 'tail5': ('tail4', (0, 2.45, -2.98)), 'flap*': ('spine', (.36, 2.5, -.3)),
    }
    m = Lean('wyvern', B, 3.5, bounds=((-3.3, 1.35, -3.9), (3.3, 3.9, 2.7)), info={'mouth': [0.0, 2.896, 2.724], 'tip': {'head': [0.0, 2.925, 2.796], 'tail5': [0, 2.46, -3.6]}})
    m.budget = 7950; m.keep = {'head': 2.0, 'jawm': 1.5, 'membrane': .85, 'eye': 2, 'blind': 2, 'talons': 1.1, 'cloth': 1.2, 'horns': 1.3}
    spine = [(-3.1, 'tail5'), (-2.86, 'tail4'), (-2.62, 'tail4'), (-2.38, 'tail3'), (-2.08, 'tail3'), (-1.82, 'tail2'), (-1.54, 'tail2'), (-1.26, 'tail1'), (-1.0, 'tail1'), (-.7, 'hips'), (-.42, 'hips'), (-.2, 'spine'), (-.1, 'spine'), (.15, 'chest'), (.36, 'chest'), (.72, 'neck'), (.86, 'neck'), (1.16, 'neck2'), (1.36, 'neck2'), (1.62, 'head')]

    def hide(v):
        lo = np.clip((-v.nrm[:, 1] - .15) * 2.2, 0, 1)[:, None]; v.col[:] = v.col * (1 - lo) + lin(BELLY) * lo; top = np.clip(v.nrm[:, 1] * 1.4 - .5, 0, .8)[:, None] * np.clip(1 - np.abs(v.x) / .16, 0, 1)[:, None]; v.col[:] = v.col * (1 - top) + lin(DEEP) * top
        g = np.exp(-((v.z - 1.3) / .24) ** 2) * np.clip((2.98 - v.y) * 4, 0, 1); v.col[:] = v.col * (1 - g[:, None] * .8) + lin(ACID) * g[:, None] * .8; v.em[:] += g * .9
        for x0, z0, s in ((.3, .35, 1), (.33, .24, 1), (-.3, -.62, -1)): d = np.abs((v.z - z0) - (v.y - 2.55) * .5 * s); c = (d < .022) & (np.sign(v.x) == np.sign(x0)) & (np.abs(v.x) > .18); v.col[c] = lin('#d79a86')
    HC, HS, SC_, SS = np.array([0, 3.04, 1.5]), 1.44, np.array([0, 2.9, 1.2]), 1.36
    def big(v, c=HC, k=HS): v.pos[:] = c + (v.pos - c) * k
    # ---- body, neck and tail in one skin
    b = m.part('body', h=.036, mat='scale', col=GREEN, k=.14, paint=lambda v: (hide(v), weigh(m, v, v.z, spine)))
    b.ellipsoid((0, 2.52, .2), (.47, .48, .58), bone='chest'); b.ellipsoid((.32, 2.66, .16), (.25, .19, .33), bone='chest', mirror=True); b.ellipsoid((0, 2.49, -.36), (.38, .36, .5), bone='spine'); b.ellipsoid((0, 2.47, -.74), (.31, .29, .38), bone='hips')
    b.tube([(0, 2.6, .42, .37), (0, 2.78, .86, .285), (0, 2.98, 1.24, .235), (0, 3.05, 1.6, .21)], bone='neck', n=14); b.tube([(0, 2.48, -.76, .26), (0, 2.42, -1.4, .185), (0, 2.4, -2.0, .135), (0, 2.42, -2.6, .094), (0, 2.46, -3.18, .06)], bone='tail1', n=18)
    # ---- throat sac: swollen wide enough to glow past the neck from above
    sc = m.part('sac', h=.034, mat='flesh', col=ACID, bone='sac', k=.06, disp=('lump', .02, 8), paint=lambda v: (v.col.__imul__(np.clip(.55 + v.ao * .5 - v.cur * .5, .4, 1.1)[:, None]), v.em.__iadd__(1.1 - .7 * np.clip(v.cur, 0, 1)), big(v, SC_, SS))); sc.ellipsoid((0, 2.8, 1.3), (.27, .2, .25)); sc.ellipsoid((.16, 2.76, 1.24), (.15, .15, .17), mirror=True)

    # ---- head: long skull, old bone, a snapped horn
    def face(v):
        lo = np.clip((2.98 - v.y) * 7, 0, .8)[:, None]; v.col[:] = v.col * (1 - lo) + lin(BELLY) * lo; ey = np.exp(-(((np.abs(v.x) - .17) / .07) ** 2 + ((v.y - 3.13) / .05) ** 2 + ((v.z - 1.9) / .08) ** 2)); v.col[:] *= (1 - .75 * ey)[:, None]; s = (np.abs((v.x + .15) - (v.z - 1.9) * .5) < .014) & (v.nrm[:, 1] > -.1) & (np.abs(v.z - 1.9) < .2) & (v.x < 0); v.col[s] = lin('#e0a490')
    H = m.part('head', h=.026, mat='scale', col='#487f50', k=.06, bone='head', paint=lambda v: (face(v), big(v))); H.ellipsoid((0, 3.08, 1.72), (.2, .165, .27)); H.box((0, 3.02, 2.08), (.125, .085, .25), taper=(0, 0), rnd=.06, rot=(6, 0, 0)); H.ellipsoid((0, 3.02, 2.34), (.115, .085, .1)); H.ellipsoid((.14, 3.0, 1.72), (.1, .1, .17), mirror=True)
    H.capsule((.06, 3.16, 2.04), (.2, 3.24, 1.74), .042, .055, mirror=True, k=.03); H.ellipsoid((.165, 3.12, 1.93), (.055, .04, .075), mirror=True, op='sub', k=.025); H.ellipsoid((.06, 3.08, 2.4), (.022, .018, .035), mirror=True, op='sub', k=.012); H.tube([(0, 2.99, 2.4, .05), (0, 2.93, 2.47, .035), (0, 2.86, 2.47, .008)], n=5, k=.03)
    J = m.part('jawm', h=.028, mat='scale', col=BELLY, k=.05, bone='jaw', paint=big); J.capsule((.1, 2.93, 1.7), (.055, 2.87, 2.3), .06, .042, mirror=True); J.box((0, 2.885, 1.98), (.085, .036, .31), taper=(-.1, 0), rnd=.03); J.ellipsoid((0, 2.88, 2.28), (.07, .045, .07)); J.ellipsoid((0, 2.9, 1.68), (.12, .07, .1)); mw = m.part('maw', h=.03, mat='glow', col=ACID, bone='jaw', rigid=True, noAO=True, paint=big); mw.ellipsoid((0, 2.93, 1.93), (.06, .03, .25))
    t = m.part('teeth', h=.019, mat='bone', col='#d8cda6', rigid=True, noAO=True, paint=big); [t.cone((x, 2.915, z), .004, .022, .04 if i % 2 else .055, bone='head', mirror=True, rnd=.003) for i, (x, z) in enumerate(((.08, 2.36), (.108, 2.26), (.115, 2.14), (.115, 2.02), (.115, 1.92)))]; [t.cone((x, 2.945, z), .02, .004, .045, bone='jaw', mirror=True, rnd=.003) for x, z in ((.075, 2.28), (.095, 2.1), (.1, 1.96))]
    e = m.part('eye', h=.013, mat='glow', col='#eaff4a', bone='head', rigid=True, noAO=True, paint=big); e.ellipsoid((.168, 3.118, 1.93), (.03, .028, .048)); bl = m.part('blind', h=.013, mat='eye', col='#b9c2b8', bone='head', rigid=True, noAO=True, paint=big); bl.ellipsoid((-.168, 3.118, 1.93), (.03, .026, .046))
    hn = m.part('horns', h=.032, mat='horn', col=HORN, bone='head', disp=('rings', .005, 13), paint=lambda v: (v.col.__imul__(np.clip(.5 + np.abs(v.z - 1.7) * .75, .5, 1.05)[:, None]), big(v)))
    hn.tube([(.13, 3.2, 1.62, .08), (.29, 3.38, 1.4, .076), (.43, 3.42, 1.08, .06), (.45, 3.46, .74, .038), (.39, 3.55, .5, .013)], n=18); hn.tube([(-.13, 3.2, 1.62, .08), (-.29, 3.38, 1.4, .076), (-.4, 3.42, 1.16, .064), (-.42, 3.43, 1.06, .05)], n=12)
    hn.tube([(.2, 3.06, 1.62, .05), (.34, 3.06, 1.46, .038), (.42, 3.1, 1.24, .006)], n=8, mirror=True); hn.tube([(.13, 2.92, 1.68, .038), (.22, 2.84, 1.56, .026), (.26, 2.82, 1.42, .005)], n=7, mirror=True); hn.tube([(0, 3.12, 2.3, .045), (0, 3.24, 2.3, .032), (0, 3.34, 2.22, .005)], n=6); hn.tube([(0, 2.86, 2.22, .03), (0, 2.76, 2.2, .022), (0, 2.68, 2.12, .005)], n=6, bone='jaw')

    # ---- wings: bones on a flat plane, skin billowed between the fingers afterwards
    span = [(.2, 'chest'), (.42, 'wing'), (.84, 'wing'), (1.16, 'wingB'), (1.48, 'wingB'), (1.84, 'wingC'), (2.1, 'wingC'), (2.5, 'wingD')]
    def skin(v): [weigh(m, v, np.abs(v.x), [(x, bn if bn == 'chest' else bn + sd) for x, bn in span], q) for sd, q in (('.L', v.x >= 0), ('.R', v.x < 0))]
    ang = lambda p: np.arctan2(p[0] - WR[0], -(p[1] - WR[1])); fa = sorted([ang(TIPS[i]) for i in range(4)] + [ang(EL) - .02], reverse=True)
    def sag(x, z):
        x = np.abs(x); a = np.arctan2(x - WR[0], -(z - WR[1])); r = np.hypot(x - WR[0], z - WR[1]); y = np.zeros_like(x)
        for hi, lo in zip(fa, fa[1:]): u = np.clip((a - lo) / (hi - lo), 0, 1); y += np.sin(u * np.pi) * (a > lo) * (a <= hi)
        return .15 * y * np.clip(r / .9, 0, 1) + .1 * np.sin(np.clip((x - .2) / 1.3, 0, 1) * np.pi) * (z < .1)
    wa = m.part('wingarm', h=.034, mat='scale', col='#3b6b45', k=.03, mirror=True, paint=lambda v: (v.col.__imul__(np.clip(.7 + v.nrm[:, 1] * .4, .5, 1.1)[:, None]), skin(v)))
    pt = lambda p, r, y=Y: (p[0], y, p[1], r); mid = lambda a, b, u, bow=0: (a[0] + (b[0] - a[0]) * u + bow, a[1] + (b[1] - a[1]) * u + abs(bow) * .6)
    wa.tube([pt(SH, .125), pt(mid(SH, EL, .5), .095), pt(EL, .08)], bone='wing*', n=8); wa.tube([pt(EL, .085), pt(mid(EL, WR, .4), .072), pt(WR, .062)], bone='wingB*', n=8); wa.sphere((WR[0], Y, WR[1]), .085, bone='wingC*')
    for i, tp in enumerate(TIPS): wa.tube([pt(WR, .055), pt(mid(WR, tp, .33, .07 - .02 * i), .042), pt(mid(WR, tp, .68, .05 - .015 * i), .034), pt(tp, .016)], bone='wingC*', n=12)
    wc = m.part('wingclaw', h=.028, mat='horn', col=HORN, mirror=True, bone='wingC*', rigid=True); wc.tube([(WR[0], Y + .03, WR[1] + .05, .05), (WR[0] + .06, Y + .07, WR[1] + .22, .036), (WR[0] + .02, Y + .03, WR[1] + .36, .006)], n=7); wc.tube([(WR[0] - .06, Y + .03, WR[1] + .04, .036), (WR[0] - .12, Y + .05, WR[1] + .17, .025), (WR[0] - .15, Y + .02, WR[1] + .25, .005)], n=6)
    def torn(a, b, depth, bites):  # trailing edge between two tips: a sagging curve with teeth missing
        out = [];
        for u, d in bites: x, z = a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u; k = np.sin(u * np.pi) * depth + d; out.append((x + (WR[0] - x) * k, z + (WR[1] - z) * k))
        return out
    T = TIPS; poly = [SH, (.6, .2), EL, (1.3, .25), WR, *[mid(WR, T[0], u, .07) for u in (.3, .6)], T[0], *torn(T[0], T[1], .3, [(.2, .02), (.36, 0), (.44, .2), (.52, .02), (.75, .04), (.9, 0)]), T[1], *torn(T[1], T[2], .28, [(.18, 0), (.4, .05), (.5, 0), (.62, .16), (.7, 0), (.88, .02)]), T[2], *torn(T[2], T[3], .3, [(.2, 0), (.42, .12), (.5, .02), (.8, .05)]), T[3], (1.02, -1.18), (.86, -1.24), (.62, -1.0), (.4, -1.02), HIP, (.12, -.3)]
    def leather_(v):
        a = np.arctan2(np.abs(v.x) - WR[0], -(v.z - WR[1])); near = np.min([np.abs(a - q) for q in fa], 0) * np.hypot(np.abs(v.x) - WR[0], v.z - WR[1]); e = np.clip(near / .3, 0, 1)[:, None]; v.col[:] = lin('#4c6a34') * (1 - e) + lin(MEMB) * e; edge = np.clip((-v.z - .55) * .8 + np.clip(np.abs(v.x) - 2.2, 0, 1) * .5, 0, .8)[:, None]; v.col[:] = v.col * (1 - edge) + lin('#4a4a26') * edge; v.col[v.nrm[:, 1] < 0] *= .75; v.em[:] += .06
        ax = np.abs(v.x) + .05 * np.sin(v.z * 17) + .12 * (v.z + .4); pn = (ax > 1.14) & (ax < 1.44) & (v.z < .12) & (v.nrm[:, 1] > .3); v.col[pn] = lin('#c4c4c4') * (.8 + .2 * np.sin(v.z[pn] * 40))[:, None]; v.mat[pn] = MAT_ID['team']
        np.seterr(invalid='ignore', divide='ignore'); ny = v.nrm[:, 1].copy(); q = .02; dx, dz = (sag(v.x + q, v.z) - sag(v.x - q, v.z)) / (2 * q), (sag(v.x, v.z + q) - sag(v.x, v.z - q)) / (2 * q); flat = np.abs(ny) > .6; n = np.column_stack([-dx, np.ones(len(dx)), -dz]) * np.sign(ny)[:, None]; n /= np.linalg.norm(n, axis=1, keepdims=True); n = np.where(np.isfinite(n), n, v.nrm); v.nrm[flat] = n[flat]; v.y[:] += sag(v.x, v.z); skin(v)
    mb = m.part('membrane', h=.03, mat='leather', col=MEMB, mirror=True, paint=leather_, noAO=True); mb.extrude(poly, .014, at=(0, Y - .02, 0), rot=(90, 0, 0), bone='wing*')
    for x, z, a, b_, r in ((2.35, -.55, .06, .17, 20), (1.75, -.85, .05, .13, -10), (-2.45, -.35, .09, .2, 35), (-1.9, -1.0, .12, .16, 0), (-2.2, -.95, .05, .1, 60), (.85, -.62, .05, .11, 15), (-1.25, -.7, .06, .15, -30)): mb.ellipsoid((x, Y, z), (a, .3, b_), rot=(0, r, 0), op='sub', mirror=False)

    # ---- tucked legs with talons that have picked up horses
    lg = m.part('legs', h=.036, mat='scale', col=GREEN, k=.07, mirror=True, paint=lambda v: v.col.__imul__(np.clip(.5 + (v.y - 1.7) * .7, .5, 1)[:, None])); lg.capsule((.25, 2.4, -.56), (.36, 2.12, -.22), .2, .125, bone='legU*'); lg.capsule((.35, 2.11, -.2), (.33, 1.86, -.5), .115, .075, bone='legL*'); lg.ellipsoid((.33, 1.83, -.5), (.075, .06, .085), bone='foot*')
    for dx, dz in ((-.1, .13), (.01, .17), (.12, .12), (.0, -.13)): lg.capsule((.33, 1.82, -.5), (.33 + dx, 1.76, -.5 + dz), .045, .034, bone='foot*', k=.03)
    tl = m.part('talons', h=.024, mat='horn', col='#2f2a26', mirror=True, bone='foot*', rigid=True); [tl.tube([(.33 + dx, 1.77, -.5 + dz, .034), (.33 + dx * 1.45, 1.7, -.5 + dz * 1.5, .026), (.33 + dx * 1.5, 1.58, -.5 + dz * 1.45, .004)], n=6) for dx, dz in ((-.1, .13), (.01, .17), (.12, .12), (.0, -.13))]
    # ---- spines down the whole back, barbed tail
    sp = m.part('spines', h=.03, mat='horn', col=HORN, paint=lambda v: weigh(m, v, v.z, spine))
    for z, y, L in ((1.4, 3.27, .2), (1.14, 3.16, .24), (.86, 3.04, .27), (.56, 2.96, .28), (.26, 2.96, .24), (-1.36, 2.6, .22), (-1.64, 2.56, .2), (-1.92, 2.53, .18), (-2.2, 2.51, .16), (-2.48, 2.51, .14)): sp.tube([(0, y - .04, z, .05), (0, y + L * .5, z - .05, .034), (0, y + L, z - .16, .004)], n=6, bone='spine')
    tb = m.part('barb', h=.026, mat='horn', col='#6d5c40', bone='tail5', rigid=True, paint=lambda v: v.col.__imul__(np.clip(1.5 - (-v.z - 3.0) * .2, .6, 1.4)[:, None])); tb.extrude([(0, .16), (.09, .02), (.3, -.2), (.15, -.16), (.19, -.42), (.06, -.34), (0, -.7), (-.06, -.34), (-.19, -.42), (-.15, -.16), (-.3, -.2), (-.09, .02)], .045, at=(0, 2.46, -3.08), rot=(90, 0, 0), bevel=.5); tb.tube([(.04, 2.44, -2.78, .036), (.16, 2.44, -2.86, .026), (.24, 2.46, -3.0, .005)], mirror=True, n=6)

    # ---- war harness: the owner's cloth, a saddle nobody sits in twice, and other people's spears
    cl = m.part('cloth', h=.036, mat='team', col=TEAM, bone='spine', k=.03, paint=lambda v: (v.col.__setitem__((np.abs(np.abs(v.x) - .3) < .035) | (np.abs(v.z + .95) < .035), lin('#5c5c5c')), [weigh(m, v, -v.y, [(-2.6, 'spine'), (-2.34, 'flap' + sd)], q) for sd, q in (('.L', v.x > .3), ('.R', v.x < -.3))]))
    with cl.group(): cl.ellipsoid((0, 2.44, -.5), (.55, .47, 1.0), shell=.036); cl.plane((0, -1, 0), 2.46, op='clip'); cl.plane((0, 0, 1), (0, 0, .0), op='clip'); cl.plane((0, 0, -1), (0, 0, -1.12), op='clip')
    for s in (1, -1): cl.extrude([(-.5, .08), (.5, .08), (.52, -.24), (.3, -.16), (.12, -.34), (-.1, -.18), (-.3, -.32), (-.5, -.2)], .018, at=(.535 * s, 2.44, -.52), rot=(0, 90, 10 * s))
    cl.extrude([(-.34, .1), (.34, .1), (.4, -.2), (.2, -.1), (0, -.3), (-.2, -.1), (-.4, -.2)], .018, at=(0, 2.72, -1.2), rot=(62, 0, 0))
    ct = m.part('trim', h=.03, mat='gold', col=GOLD, bone='spine', rigid=True)
    for z in (.01, -1.13): r = np.sqrt(max(0, 1 - ((z + .5) / 1.0) ** 2)); ct.tube([(np.sin(a) * .56 * r, 2.44 + np.cos(a) * .48 * r, z, .03) for a in np.radians(np.linspace(-92, 92, 9))], n=16)
    sd = m.part('saddle', h=.036, mat='leather', col=LEA, bone='spine', k=.05, rigid=True); sd.ellipsoid((0, 2.92, -.32), (.16, .06, .2)); sd.ellipsoid((0, 2.98, -.52), (.16, .12, .05)); sd.capsule((0, 2.92, -.14), (0, 3.07, -.1), .05, .045)
    cr = m.part('collar', h=.03, mat='iron', col='#6b6872', bone='neck', rigid=True); cr.torus((0, 2.76, .8), .315, .045, rot=(62, 0, 0), ry=1.5); cr.tube([(.27, 2.62, .92, .03), (.34, 2.42, .96, .03), (.31, 2.2, .94, .034)], n=8, disp=('lump', .012, 26))
    sr = m.part('spears', h=.024, mat='wood', col='#7a5a38', rigid=True)
    for a, b_, bn in (((.3, 2.75, .16), (.56, 3.4, -.2), 'chest'), ((-.26, 2.75, .42), (-.62, 3.22, .16), 'chest'), ((-.1, 2.64, -1.18), (-.34, 3.1, -1.5), 'tail1')): a, b_ = np.array(a), np.array(b_); sr.tube([(*a, .024), (*b_, .024)], n=2, bone=bn); sr.tube([(*(a + (b_ - a) * .74), .04), (*(a + (b_ - a) * .98), .055)], n=2, bone=bn, mat='feather', col='#a03a2a')
    return m
