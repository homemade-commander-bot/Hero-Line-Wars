"""Thrainn, Oathhammer - dwarf runesmith. An anvil for a shell, a hammer bigger than his chest, a beard with luggage in it.
Horn points to his left, hammer and gauntlet on the right. Bones `cup` and `pour` (tankard, ale stream) belong to the taunt."""
from sculpt import *
from extra import *
from human import Head, Hand
from body import Body
from armour import Cut, vee, plate, rim, lame, outline, mitten, spikes

SKIN, LINEN, LEA, STRAP, WOOL, IRON, STONE, BRZ, HAIR, HAIR2, CY = '#b27757', '#85765b', '#5c3a22', '#38241a', '#48423d', '#3b3e47', '#5a5f68', '#a37c3a', '#6d2d1a', '#944a2b', '#25a8c4'

# angular strokes on a unit square, chiselled rather than written
RUNES = dict(
    oath=[(-.05, -.5, -.05, .5), (-.05, .5, .3, .2), (-.05, .08, .3, -.22), (-.32, -.5, .22, -.5)],
    forge=[(-.32, 0, 0, .34), (0, .34, .32, 0), (.32, 0, 0, -.34), (0, -.34, -.32, 0), (0, -.34, 0, -.56), (-.2, .52, .2, .52)],
    stone=[(-.28, -.5, -.28, .5), (.28, -.5, .28, .5), (-.28, .28, .28, -.08)],
    peak=[(-.36, -.42, 0, .42), (0, .42, .36, -.42), (-.12, -.42, .06, -.02)],
    grudge=[(-.3, .5, .3, .1), (.3, .1, -.3, -.12), (-.3, -.12, .3, -.5)],
    tick=[(-.2, -.45, 0, .45), (0, .45, .22, .1)])

def ax(d, ref=(0, 0, 1)): y = unit(d); x = unit(np.cross(y, ref)); return np.column_stack([x, y, np.cross(x, y)])   # local Y along d
def mix(a, b, t): return tuple(np.asarray(a, float) * (1 - t) + np.asarray(b, float) * t)

def make():
    B = {
        'root': (None, (0, 0, 0)), 'hips': ('root', (0, .54, 0)), 'spine': ('hips', (0, .68, 0)), 'chest': ('spine', (0, .86, -.02)), 'neck': ('chest', (0, 1.10, .04)), 'head': ('neck', (0, 1.18, .08)), 'jaw': ('head', (0, 1.235, .15)),
        'clav*': ('chest', (.15, 1.06, 0)), 'armU*': ('clav*', (.385, 1.04, -.02)), 'armL*': ('armU*', (.60, .83, -.03)), 'hand*': ('armL*', (.745, .59, .06)),
        'fing*': ('hand*', (.842, .525, .066)), 'fing2*': ('fing*', (.842, .5, .1)), 'thumb*': ('hand*', (.785, .585, .13)), 'hammer': ('hand.R', (-.775, .52, .10)),
        'legU*': ('hips', (.175, .52, 0)), 'legL*': ('legU*', (.225, .30, .035)), 'foot*': ('legL*', (.245, .11, -.02)),
        'lid*': ('head', (.051, 1.3055, .255)), 'brow*': ('head', (.055, 1.364, .27)),
        'braidA*': ('jaw', (.12, .97, .305)), 'braidB*': ('braidA*', (.155, .82, .345)), 'braidC*': ('braidB*', (.185, .65, .355)),
        'cup': ('hips', (-.225, .50, -.285)), 'pour': ('hips', (-.213, .63, -.285)),
    }
    m = Model('thrainn', B, 1.55, bounds=((-1.06, -.03, -.76), (.98, 1.66, 1.2)), fine=1.8, info={'springs': [{'bones': [f'braid{c}.{s}' for c in 'ABC'], 'stiff': .16, 'grav': 6, 'wind': .3} for s in 'LR'],
        'tip': {'hammer': [-.775, .52, 1.08]}, 'mouth': [0, 1.18, .33], 'cast': [-.775, .52, .9, 'hammer']})

    # ---- runes: every stroke is remembered so the surface round it can catch the light
    segs = []; rn = m.part('runes', h=.0142, mat='glow', col='#1d8ba3', noAO=True, rigid=True); rb = m.part('runesBig', h=.0168, mat='glow', col=CY, noAO=True, rigid=True)
    def rune(name, at, U, V, size, bone, w=.075):
        U, V, at = unit(U), unit(V), np.asarray(at, float); N = np.cross(U, V)
        for x0, y0, x1, y1 in RUNES[name]:
            a, b = (at + size * (U * x + V * y) for x, y in ((x0, y0), (x1, y1))); L = np.linalg.norm(b - a); y = (b - a) / L; q = max(w * size, .0118); p = rb if size > .15 else rn
            p.box((a + b) / 2 - N * .0055, (q, L / 2 + q * .8, .0135), R=np.column_stack([np.cross(y, N), y, N]), rnd=.002, bone=bone); segs.append((a, b))
    def spill(v, amt=.6, r=.034):
        d = np.full(len(v.pos), 9.)
        for a, b in segs: t = np.clip((v.pos - a) @ (b - a) / ((b - a) @ (b - a)), 0, 1); d = np.minimum(d, np.linalg.norm(v.pos - a - t[:, None] * (b - a), axis=1))
        w = np.exp(-(d / r) ** 2) * amt; v.col[:] = fade(v.col, lin('#1f7f90'), w); v.em[:] = np.maximum(v.em, w * .55)
    def iron(v): steel(v); spill(v)
    def brass(v): oldgold(v); spill(v, .35)

    # ---- the body: a smith's arms, bare to the shoulder
    bd_ = Body(m, {'male': 1, 'muscle': 1, 'weight': .74, 'torso-muscle-dorsi-incr': .5, 'upperarm-shoulder-muscle-incr': .5, 'upperarm-muscle-incr': 1, 'lowerarm-muscle-incr': 1, 'lowerarm-scale-horiz-incr': .3}, thick={'armU': 1.86, 'armL': 1.8, 'legU': 1.45, 'legL': 1.55, 'hand': 1.5},
               trunk=[(.40, 1.7, 1.65), (.54, 1.72, 1.7), (.68, 2.0, 1.62), (.86, 2.14, 1.66), (1.04, 2.0, 1.48), (1.10, 1.75, 1.42), (1.3, 1.5, 1.5)], cut=.7, size=.108)
    fT, fA, fL = bd_.field(1.6, cell=.0115, only=('hips', 'spine', 'chest', 'neck', 'clav.L', 'clav.R')), bd_.field(1.2, cell=.0115), bd_.field(2.2, cell=.0115)
    a0, a1, a2 = (np.array(B[k][1]) for k in ('armU*', 'armL*', 'hand*')); dU, dL = unit(a1 - a0), unit(a2 - a1)
    scars = [((.60, .77, .085), (.70, .70, .10)), ((.63, .80, .07), (.73, .69, .075)), ((.70, .80, -.03), (.74, .66, .02)), ((.66, .66, .12), (.71, .64, .10)), ((.45, .97, .13), (.55, .90, .11))]
    knot = [((.30, .40), (.46, .40)), ((.30, .52), (.46, .52)), ((.33, .46), (.38, .60)), ((.38, .60), (.43, .46)), ((.33, .66), (.38, .54)), ((.38, .54), (.43, .66))]
    def flesh(v):
        t = np.clip((v.pos - a0 * np.where(v.x[:, None] < 0, [-1, 1, 1], 1)) @ dU, -1, 1) if False else None; n = nz(v, 26); v.col[:] *= (.84 + .26 * n)[:, None]; v.col[:] = fade(v.col, lin('#8a4a36'), np.clip(-v.nrm[:, 1] * .5, 0, 1) * .8)
        side = np.where(v.x < 0, -1., 1.); q = np.stack([v.x * side, v.y, v.z], 1); u = ((q - a0) @ dU) / np.linalg.norm(a1 - a0); w = np.degrees(np.arctan2((q - a0) @ np.array([0, 0, 1.]), (q - a0) @ unit(np.cross(np.array([0, 0, 1.]), dU))))          # along the upper arm, and round it
        ink = np.zeros(len(u)); on = (v.w_armUL + v.w_armUR > .35)      # two bands round the arm and a row of peaks between them, in ink that is older than he is
        for c, th in ((.36, .030), (.86, .030), (.44, .012), (.78, .012)): ink = np.maximum(ink, np.clip(1.6 - np.abs(u - c) / th, 0, 1))
        z = np.abs(((w / 30) % 1) - .5) * 2; ink = np.maximum(ink, np.clip(1.5 - np.abs(u - .50 - .20 * z) / .026, 0, 1)); ink = np.maximum(ink, np.clip(1.5 - np.abs(u - .58 - .13 * (1 - z)) / .018, 0, 1) * (z > .35)); v.col[:] = fade(v.col, lin('#173640'), ink * on * .82)
        for a, b in scars: a, b = np.array(a), np.array(b); t = np.clip((q - a) @ (b - a) / ((b - a) @ (b - a)), 0, 1); v.col[:] = fade(v.col, lin('#d3a48c'), .85 * np.exp(-(np.linalg.norm(q - a - t[:, None] * (b - a), axis=1) / .009) ** 2) * (side > 0))
        s_ = np.clip(((q - a1) @ dL) / np.linalg.norm(a2 - a1), 0, 1) * (v.w_armLL + v.w_armLR > .4); v.col[:] = fade(v.col, lin('#2a201c'), np.clip(nz(v, 13, 3) * 2 - 1.25 + .9 * s_, 0, .72) * (q[:, 0] > .45))   # soot up to the elbow
    bd_.skin(keep=lambda v: ((np.abs(v[:, 0]) > .16) & (v[:, 1] > .5) & ((np.abs(v[:, 0]) > .36) | (v[:, 1] > .84)) | (v[:, 1] > .98)) & (v[:, 1] < 1.22), sub=1, col=SKIN, paint=flesh, cull=None)
    def soot(v): v.col[:] = fade(v.col, lin('#2a201c'), np.clip(nz(v, 13, 3) * 2 - 1.0, 0, .6) + .35 * np.clip((v.hx - .11) * 14, 0, 1))
    Hand(m, 'L', (.745, .59, .06), 1.68, haft=((.775, .52, .10), (0, 0, 1), .038), morph={'fingers-diameter-incr': 1, 'old': .4}, skin='#a86c4d', nails='#8a6a54', paint=soot, cut=.6, own={'fing.L': (2, 3, 4, 5), 'fing2.L': ((2, 3, 4, 5), 2), 'thumb.L': (1,)})
    # a bracer of old leather on the left, laced on the inside
    lb = m.part('bracerL', h=.017, mat='leather', col='#4a2f1e', bone='armL.L', rigid=True, paint=lambda v: v.col.__imul__((.65 + .6 * nz(v, 15))[:, None])); lt = m.part('bracerLTrim', h=.0155, mat='gold', col=BRZ, bone='armL.L', rigid=True, paint=lambda v: oldgold(v)); near = Cut().keep('capsule', a1, a2, .17); c = Cut().keep('plane', -dL, a1 + dL * .115).keep('plane', dL, a1 + dL * .235); plate(lb, fA, .012, .016, c, near)
    for t in (.125, .225): plate(lt, fA, .019, .018, Cut().keep('plane', -dL, a1 + dL * (t - .011)).keep('plane', dL, a1 + dL * (t + .011)), near)

    # ---- a sleeveless jerkin, wool breeches, boots shod with iron
    def linen(v): n = nz(v, 9); v.col[:] *= (.72 + .5 * n)[:, None]; v.col[:] = fade(v.col, lin('#3c3026'), np.clip(.5 - v.ao, 0, .5) * 1.1 + np.clip(nz(v, 5, 7) * 1.8 - 1.1, 0, .5)); v.col[:] = fade(v.col, lin('#a3957a'), np.clip(v.nrm[:, 1] - .45, 0, .5) * .7)
    b = m.part('jerkin', h=.030, mat='cloth', col=LINEN, k=.03, paint=linen, bone='chest', hidden=True)
    with b.group(): b.vol(fT, .020, bone='chest', disp=('ridge', .004, 7)); b.plane((0, 1, 0), (0, 1.135, 0), op='clip', k=.02); b.plane((0, -1, 0), (0, .50, 0), op='clip'); b.capsule((.325, 1.02, -.02), (.62, 1.05, -.02), .165, .24, op='sub', mirror=True, k=.02); b.plane((1, 0, 0), (.355, 0, 0), op='clip', mirror=True, k=.02)
    for y, bn in ((.62, 'hips'), (.74, 'spine'), (.95, 'chest')): guide(b, (0, y, .1), bn, k=.2)
    w = m.part('breeches', h=.034, mat='cloth', col=WOOL, k=.05, paint=linen, bone='hips')
    with w.group(): w.vol(fL, .032, bone='hips', disp=('ridge', .010, 8)); w.plane((0, 1, 0), (0, .60, 0), op='clip'); w.plane((0, -1, 0), (0, .19, 0), op='clip'); w.plane((1, 0, 0), (.44, 0, 0), op='clip', mirror=True)
    for x, y, z, bn, g in ((.18, .44, 0, 'legU*', .14), (.225, .32, .03, 'legU*', .13), (.235, .22, .01, 'legL*', .12)): w.sphere((x, y, z), g, bone=bn, mirror=True, k=.10)
    wear = lambda v: (v.col.__imul__((.7 + .5 * nz(v, 12))[:, None]), v.col.__setitem__(slice(None), fade(v.col, lin('#6a5a48'), np.clip((.09 - v.y) * 9, 0, .7)))); bt = m.part('boots', h=.024, mat='leather', col='#3a271b', k=.04, mirror=True, paint=wear, bone='foot*')
    bt.ellipsoid((.256, .105, .045), (.112, .092, .15)); bt.ellipsoid((.262, .085, .13), (.108, .075, .105)); bt.ellipsoid((.245, .095, -.085), (.092, .09, .082)); bt.capsule((.243, .13, -.02), (.23, .25, .012), .108, .118, bone='legL*'); bt.plane((0, -1, 0), (0, .028, 0), op='clip', k=.012)
    for y, r in ((.262, .125), (.236, .122)): hoop(bt, (.229, y, .014), r, .019, M=ax((-.05, .3, .03)), bone='legL*', k=.012)
    bi = m.part('bootiron', h=.019, mat='iron', col=IRON, bone='foot*', mirror=True, rigid=True, paint=steel); so = [(-.098, -.165), (-.06, -.195), (.06, -.195), (.098, -.165), (.104, -.02), (.122, .09), (.112, .19), (.065, .245), (-.05, .245), (-.10, .195), (-.115, .09), (-.10, -.02)]
    bi.extrude([(x, y) for x, y in so], .017, at=(.258, .017, .0), rot=(90, 0, 0), rnd=.005, curve=36)
    for i, (z0, z1, g) in enumerate(((.15, .30, .012), (.085, .185, .019), (.02, .115, .026))):      # a toe cap of three plates
        with bi.group(rnd=.003):
            with bi.group(shell=.016): bi.ellipsoid((.262, .085, .13), (.108 + g, .075 + g, .105 + g)); bi.ellipsoid((.256, .105, .045), (.112 + g, .092 + g, .15 + g), k=.04)
            bi.plane((0, -.35, -1), (0, .09, z0), op='clip'); bi.plane((0, .35, 1), (0, .09, z1), op='clip'); bi.plane((0, -1, 0), (0, .03, 0), op='clip')
    bs = m.part('bootstraps', h=.0165, mat='leather', col='#5a3a25', bone='legL*', mirror=True, rigid=True); hoop(bs, (.24, .165, -.008), .127, .014, M=ax((-.03, .3, .06)), ez=1.06, bone='foot*'); bk = m.part('bootbuckle', h=.013, mat='gold', col=BRZ, bone='foot*', mirror=True, rigid=True); bk.box((.352, .165, .055), (.012, .024, .024), rnd=.004, rot=(0, -28, 0))

    # ---- apron: thick, scorched, and older than most kingdoms
    holes = [(.129, .41, .304, .03), (-.18, .345, .292, .036), (-.135, .295, .318, .019), (.225, .30, .268, .022), (-.13, .82, .272, .02)]
    def scorch(v):
        n = nz(v, 11); v.col[:] *= (.7 + .55 * n)[:, None]; v.col[:] = fade(v.col, lin('#8a6240'), np.clip(v.cur * 2.4, 0, .5))
        for x, y, z, r in holes: d = np.linalg.norm(v.pos - (x, y, z), axis=1); v.col[:] = fade(v.col, lin('#120c0a'), np.clip(1.9 - d / r * .85 + .4 * n, 0, .95))
        a = np.degrees(np.arctan2(v.x, v.z)); e = np.maximum(np.exp(-((np.abs(a) - 57) / 2.2) ** 2) * (v.y < .6), np.exp(-((v.y - .262) / .009) ** 2)); st = np.sin(np.where(v.y < .29, a * 1.1, v.y * 210)) > 0; v.col[:] = fade(v.col, lin('#b08a5c'), e * st * .7)
        v.col[:] = fade(v.col, lin('#241812'), np.clip((.36 - v.y) * 3.2, 0, .5))
    ap = m.part('apron', h=.033, mat='leather', col=LEA, paint=scorch, bone=None, hidden=True)
    with ap.group(rnd=.003): ap.vol(fT, .040, shell=.018); ap.plane((0, 0, -1), (0, 0, .07), op='clip'); ap.plane((0, 1, 0), (0, 1.03, 0), op='clip'); ap.plane((0, -1, 0), (0, .585, 0), op='clip'); ap.plane((1, .55, 0), (.20, 1.0, 0), op='clip', mirror=True)
    ap.skirt((0, .61, 0), .318, .372, .375, thick=.019, folds=5, amp=.014, ez=.95, arc=(0, 63))
    for x, y, z, r in holes: ap.sphere((x, y, z), r, op='sub', bone=None)
    for at, bn in (((0, 1.0, .24), 'chest'), ((0, .75, .3), 'spine'), ((0, .56, .3), 'hips'), ((0, .4, .33), 'hips'), ((.2, .3, .27), 'legU.L'), ((-.2, .3, .27), 'legU.R')): guide(ap, at, bn, k=.2)

    # ---- belt over the middle braid, buckle, tools of the trade
    be = m.part('belt', h=.029, mat='leather', col=STRAP, bone='hips', rigid=True); A = np.linspace(-np.pi, np.pi, 34)
    plate(be, fT, .062, .024, Cut().keep('plane', (0, 1, 0), (0, .632, 0)).keep('plane', (0, -1, 0), (0, .555, 0)), ridge=lambda q, g: q.ellipsoid((0, .60, .31), (.10, .09, .05), k=.05))
    bz = m.part('brass', h=.0215, mat='gold', col=BRZ, rigid=True, paint=brass, bone='hips'); bz.box((0, .588, .37), (.088, .066, .018), rnd=.006); bz.box((0, .588, .384), (.062, .042, .017), rnd=.004, mat='iron', col=IRON); rune('tick', (0, .588, .402), (1, 0, 0), (0, 1, 0), .066, 'hips', .16)
    tl = m.part('tools', h=.0155, mat='steel', col='#6a6c74', bone='hips', rigid=True, paint=steel)
    for q in (1, -1): tl.tube([(.375, .62, .075 + .012 * q, .0135), (.392, .53, .075 + .022 * q, .0135), (.396, .455, .075, .0145), (.398, .37, .075 - .03 * q, .0135), (.396, .30, .075 - .006 * q, .0125)], n=14)
    tl.sphere((.398, .455, .075), .02, mat='gold', col=BRZ); be.box((.372, .575, .075), (.02, .035, .045), rnd=.01)
    for i in range(3): z = .15 - .042 * i; x = -.338 - .012 * i; tl.capsule((x, .60, z), (x - .006, .69 + .012 * (i % 2), z + .008), .0165, .015, mat='wood', col='#6b4a2c'); tl.box((x - .007, .705 + .012 * (i % 2), z + .008), (.018, .0125, .018), rnd=.004)
    be.box((-.352, .55, .108), (.026, .066, .068), rnd=.014, rot=(0, -14, 0)); be.ellipsoid((-.345, .54, -.07), (.062, .078, .072))   # chisel roll, pouch
    ky = m.part('keys', h=.0155, mat='iron', col='#5a4d3c', bone='hips', rigid=True, paint=steel); hoop(ky, (.365, .53, -.055), .042, .0125, M=ax((1, .1, 0)))   # keys to doors nobody will open again
    for i, (a, L) in enumerate(((-20, .11), (22, .125))): d = np.array([.12, -np.cos(np.radians(a)), np.sin(np.radians(a))]); p0 = np.array([.368, .50, -.055 + .03 * (i - .5)]); ky.capsule(p0, p0 + d * L, .0125); ky.box(p0 + d * L * .88 + (0, 0, .02), (.0125, .021, .018), rnd=.003)

    # ---- head
    HC, HK = np.array([0, 1.30, .13]), 1.38; rg = np.random.default_rng(11); fr = rg.normal(size=(90, 3)); fr[:, 1] = np.abs(fr[:, 1]) + .15; fr = np.array([0, .02, -.01]) + fr / np.linalg.norm(fr, axis=1)[:, None] * (.098, .118, .115)
    fr = np.vstack([fr, [(sx * x, y, z) for sx in (1, -1) for x, y, z in ((.05, -.018, .1), (.062, -.03, .093), (.043, -.034, .107), (.07, -.012, .085), (.02, -.03, .15), (.008, -.02, .158))]])
    def crown(v, q):
        d = np.min(np.linalg.norm(q[:, None] - fr[None], axis=2), axis=1); v.col[:] = fade(v.col, lin('#6b3a22'), np.clip(1.3 - d / .0058, 0, 1) * .42); x, y, z = q.T; n = nz(v, 60)
        so = sum(np.exp(-((x + .052 - .025 * i - .12 * z) / .0085) ** 2) * np.clip((z + .035) * 40, 0, 1) * np.clip((.075 - .012 * abs(i - 1.4) - z) * 30, 0, 1) for i in range(4)) + 1.1 * np.exp(-((x + .02) ** 2 + (z + .055) ** 2) / .027 ** 2)   # a sooty hand, dragged over the scalp
        so = so * (y > .06) + .8 * np.exp(-((x + .062) ** 2 + (y + .008) ** 2) / .02 ** 2) * (z > .03); v.col[:] = fade(v.col, lin('#1e1816'), np.clip(so * (.35 + .7 * n), 0, .82))
        v.col[:] = fade(v.col, lin('#d9a184'), np.clip(y - .1, 0, .03) * 9 * (1 - np.clip(so, 0, 1)))
    hd = Head(m, HC, HK, {'male': 1, 'old': .5, 'muscle': 1, 'weight': .7, 'head-scale-horiz-incr': .55, 'head-square': .5, 'nose-volume-incr': .8, 'nose-scale-horiz-incr': .7, 'nose-point-width-incr': .6, 'nose-hump-incr': .4, 'cheek-volume-incr': .5, 'eyebrows-*-down': .7, 'eye-scale-incr': .5},
              skin=SKIN, lip='#8c4b3c', iris='#4cb0c0', brow=HAIR2, brow_w=1.9, brow_tilt=.5, blush='#a8452f', stub=.3, stubble='#5a3022', paint=lambda v: crown(v, (v.pos - HC) / HK)); H = hd.H
    er = m.part('earring', h=.0085, mat='gold', col=BRZ, bone='head', rigid=True, noAO=True); hoop(er, (-.158, 1.222, .112), .02, .0062, M=ax((1, 0, .3)))

    # ---- hair: bald on top, a gale at the sides
    def copper(v): v.col[:] *= (.62 + .62 * nz(v, 22))[:, None]; v.col[:] = fade(v.col, lin('#3a1208'), np.clip(.55 - v.ao, 0, .5)); v.col[:] = fade(v.col, lin('#b5703f'), np.clip(v.nrm[:, 1] - .3, 0, .5) * .45)
    hr = m.part('hair', h=.025, mat='hair', col=HAIR, k=.022, bone='head', disp=('strands', .006, 30), paint=copper); hl = m.part('hair2', h=.024, mat='hair', col=HAIR2, k=.015, bone='head', disp=('strands', .005, 32), paint=copper)
    hr.ellipsoid((.108, 1.30, .035), (.055, .085, .085), mirror=True); hr.ellipsoid((0, 1.262, -.018), (.115, .09, .058))
    for i in range(9):
        a = np.radians(98 + i * 10.2); d = np.array([np.sin(a), 0, np.cos(a)]); u = rg.uniform(-1, 1, 4); q = np.array([.118 * d[0], 1.345 - .012 * i * .3 - .02 * (i % 2), .115 + .142 * d[2]]); L = .112 + .025 * u[0] + .02 * (i in (1, 2, 3)); up = .03 + .035 * u[1]; tw = np.array([d[2], 0, -d[0]]) * .03 * u[2]
        for sd in (1, -1):
            if i == 8 and sd < 0: continue
            f = np.array([sd, 1, 1]); pts = [(*(q * f), .03), (*((q + d * L * .4 + (0, .012, 0)) * f), .034), (*((q + d * L * .8 + (0, up * .55, 0) + tw) * f), .021), (*((q + d * L * 1.15 + (0, up * 1.5, 0) + tw * 2) * f), .003)]; (hl if (i + (sd > 0)) % 2 else hr).tube(pts, n=9)
            q2 = q - (0, .07, 0) + d * .012; (hr if (i + (sd > 0)) % 2 else hl).tube([(*(q2 * f), .03), (*((q2 + d * L * .38 - (0, .02, 0)) * f), .033), (*((q2 + d * L * .72 - (0, .055, 0) + tw) * f), .019), (*((q2 + d * L * .95 - (0, .06 - up, 0) + tw) * f), .003)], n=9)
    for sd in (1, -1): hl.tube([(sd * .128, 1.365, .165, .015), (sd * .148, 1.36, .12, .024), (sd * .178, 1.362, .05, .02), (sd * .225, 1.40, -.02, .003)], n=10); hr.tube([(sd * .135, 1.335, .175, .014), (sd * .139, 1.27, .175, .022), (sd * .135, 1.2, .195, .03), (sd * .125, 1.12, .24, .03)], n=9, bone='jaw')

    # ---- the beard: it lies on the apron, not in it
    zb = lambda y: .026 * np.clip((y - .58) / .2, 0, 1)
    bd = m.part('beard', h=.0245, mat='hair', col=HAIR, k=.022, disp=('strands', .007, 26), paint=copper); b2 = m.part('beard2', h=.0235, mat='hair', col=HAIR2, k=.012, disp=('strands', .006, 28), paint=copper)
    bd.ellipsoid((0, 1.095, .215), (.158, .115, .095), bone='jaw'); bd.ellipsoid((0, .995, .262), (.165, .085, .066), bone='jaw')
    for g in (-1, 0, 1):
        for i in range(5):
            x = g * .098 + (i - 2) * .024; o = (i - 2) * .016; (b2 if (i + g) % 2 else bd).tube([(x, 1.152 + 2.6 * x * x, .300 - 3.6 * x * x, .017), (x * 1.08, 1.08, .325 - 1.2 * x * x, .027), (g * .118 + o * 1.35, 1.0, .336 + zb(1.) * .7, .028), (g * .122 + o * .8, .945, .33 + zb(.945), .02)], bone='jaw', n=10)
    def plait(pts, r0, r1, bones, x0=0):
        for i, q in enumerate([(a_, b_, c_ + zb(b_)) for a_, b_, c_ in pts]): r = r0 + (r1 - r0) * i / (len(pts) - 1); t = 1 if i % 2 else -1; (b2 if i % 2 else bd).ellipsoid((q[0] + t * r * .34, q[1], q[2] + .004 * t), (r * .74, r * 1.32, r * .86), bone=bones[i], rot=(0, 0, t * 42), k=.007)
    for sd, S in ((1, '.L'), (-1, '.R')):
        P = [(sd * x, y, z) for x, y, z in ((.126, .905, .336), (.137, .86, .345), (.149, .815, .352), (.160, .77, .357), (.170, .725, .36), (.178, .68, .36), (.186, .635, .36), (.192, .59, .358), (.197, .545, .355))]; plait(P, .062, .048, [f'braid{c}{S}' for c in 'AAABBBCCC'])
        b2.tube([(sd * .20, .475, .352, .034), (sd * .203, .42, .354, .031), (sd * .20, .345, .358, .003)], bone='braidC' + S, n=8)
    plait([(0, .905, .35), (0, .86, .359), (0, .815, .366), (0, .77, .37), (0, .725, .369), (0, .68, .362)], .06, .053, ['jaw', 'chest', 'chest', 'spine', 'spine', 'hips']); plait([(0, .505, .352), (0, .462, .357), (0, .43, .36)], .049, .043, ['hips'] * 3); b2.tube([(0, .415, .36, .03), (.004, .36, .364, .026), (0, .29, .366, .003)], bone='hips', n=8)
    mu = m.part('moustache', h=.0185, mat='hair', col=HAIR2, k=.012, bone='head', disp=('strands', .004, 34), paint=copper)
    for sd in (1, -1):
        for i in range(4): e = i * .013; mu.tube([(sd * .006, 1.212 - e * .5, .328 - e * .3, .014), (sd * .052, 1.208 - e, .342, .0205), (sd * .112, 1.163 - e * 1.25, .322 - e * .2, .0215), (sd * (.166 - e * .3), 1.092 - e * 1.4, .318, .0165), (sd * (.212 - e * .8), 1.058 - e * 1.2, .325, .010), (sd * (.243 - e * 1.4), 1.082 - e * 1.9, .33, .003)], n=14)
    # rings and rune beads: one for every smith who did not come up again
    for sd, S in ((1, '.L'), (-1, '.R')):
        hoop(bz, (sd * .124, .945, .33 + zb(.945)), .048, .0175, M=ax((-.1 * sd, 1, -.1)), bone='braidA' + S); hoop(bz, (sd * .199, .495, .353), .038, .0165, bone='braidC' + S); hoop(bz, (sd * .166, .75, .358 + zb(.75)), .05, .0155, M=ax((-.1 * sd, 1, 0)), bone='braidB' + S)
        for x, y, z, bn in ((.124, .945, .39, 'braidA'), (.166, .75, .418, 'braidB'), (.199, .495, .402, 'braidC')): rn.box((sd * x, y, z + zb(y)), (.013, .016, .011), rnd=.004, bone=bn + S)
    hoop(bz, (0, .945, .345 + zb(.945)), .047, .0175, bone='jaw'); rn.box((0, .945, .403 + zb(.945)), (.014, .018, .011), rnd=.004, bone='jaw'); hoop(bz, (0, .395, .36), .033, .0165)

    # ---- the anvil
    A0, AR = np.array([-.055, .705, -.462]), rotm((20, 0, 0)) @ rotm((0, 0, 6)); an = m.part('anvil', h=.034, mat='iron', col='#2b2d34', bone='chest', rigid=True, k=.02, disp=('dents', .004, 7)); W = Frame(an, A0, AR); aU, aV, aN = AR[:, 0], AR[:, 1], AR[:, 2]
    def anvil(v):
        q = (v.pos - A0) @ AR; n = nz(v, 9); v.col[:] *= (.7 + .55 * n)[:, None]; top = np.clip((q[:, 1] - .385) * 90, 0, 1); horn = np.clip((q[:, 0] - .3) * 5, 0, 1)
        v.col[:] = fade(v.col, lin('#6a6e77'), top * .5 + np.clip(v.cur * 2.4, 0, .6) + horn * .12); v.col[:] = fade(v.col, lin('#4c2e1d'), np.clip(nz(v, 10, 5) * 2 - 1.15, 0, .6) * (1 - top) * .9); spill(v, .75, .04)
    an.paint = anvil
    W.box((-.02, .045, 0), (.275, .045, .152), rnd=.016); W.box((-.02, .11, 0), (.19, .035, .12), rnd=.012, k=.035); W.box((-.02, .20, 0), (.118, .10, .092), rnd=.02, k=.06); W.box((-.05, .285, 0), (.2, .035, .12), rnd=.012, k=.05)
    W.box((-.09, .345, 0), (.34, .053, .156), rnd=.01, k=.02); W.box((.28, .328, 0), (.055, .044, .132), rnd=.01, k=.012); W.tube([(.28, .315, 0, .116), (.41, .322, 0, .098), (.55, .345, 0, .064), (.69, .395, 0, .013)], n=16, k=.02)
    W.box((-.365, .40, .055), (.027, .04, .027), rnd=.003, op='sub', k=0); W.cyl((-.365, .40, -.065), .019, .04, op='sub', k=0)
    for x, y, z, r in ((-.2, .4, -.164, .026), (.04, .398, .165, .028), (-.44, .4, -.12, .024), (.2, .4, -.16, .02), (.12, .0, -.16, .03)): W.sphere((x, y, z), r, op='sub', k=.004)
    aw = lambda x, y, z: A0 + AR @ np.array([x, y, z], float)
    rune('oath', aw(-.02, .195, -.094), -aU, aV, .185, 'chest', .085); rune('grudge', aw(-.05, .399, 0), -aU, aN, .2, 'chest', .075)
    for x in (-.33, -.055): rune('tick', aw(x, .345, -.157), -aU, aV, .085, 'chest', .13)
    for x, r0, up in ((.385, .102, 0), (.475, .084, .012), (.56, .062, .032)):      # chevrons cut round the horn
        P = [aw(x + dx, .322 + up + r0 * np.cos(a) * 1.02, r0 * np.sin(a) * 1.02) for a, dx in ((np.radians(-128), .022), (np.radians(-86), 0), (np.radians(-42), -.028), (np.radians(4), 0), (np.radians(50), .024))]; rope(rb, P, .0135, n=10, bone='chest'); segs += list(zip(P, P[1:]))
    # luggage straps round the anvil's shoulders, harness over his own
    st = m.part('straps', h=.031, mat='leather', col='#46301f', bone='chest', rigid=True, paint=lambda v: v.col.__imul__((.65 + .6 * nz(v, 17))[:, None])); Z = Frame(st, A0, AR)
    for x in (-.235, .155): Z.box((x, .342, 0), (.036, .067, .17), rnd=.012)
    for sd in (1, -1):
        P = np.array([(sd * x, y, z) for x, y, z in ((.19, 1.10, -.24), (.205, 1.22, -.1), (.21, 1.22, .06), (.215, 1.10, .22), (.235, .95, .30), (.29, .82, .28), (.40, .74, .1), (.40, .78, -.12), (.26, .82, -.30))]); D = np.array([(0, .93, 0)] * 9) - P; D[1:3] = (0, -1, 0); st.tube([(*q, .0215) for q in hug(b, P, D, .006)], flat=2.0, side=[(1, 0, 0)] * 5 + [(.6, .8, 0)] + [(0, 1, 0)] * 3, n=30)
        c = hug(b, [(sd * .212, 1.17, .16)], unit(np.array([0, -.75, -.66])), .024)[0]; bz.box(c, (.05, .038, .0165), rnd=.004, bone='chest', rot=(-46, 0, 0)); bz.box(c + (0, .010, .010), (.024, .016, .0165), rnd=.003, bone='chest', rot=(-46, 0, 0), mat='iron', col=IRON)

    # ---- right arm in iron: three plates on the shoulder, a sleeve that opens like a bell, a gauntlet that was made for this one haft
    M_ = np.array([-1., 1, 1]); r0_, r1_, r2_ = a0 * M_, a1 * M_, a2 * M_; dr, fd = unit(r1_ - r0_), unit(r2_ - r1_); O = unit(np.array([-1, 0, 0]) - dr * (np.array([-1., 0, 0]) @ dr)); iro = dict(mat='iron', col='#444853', rigid=True, paint=iron); bra = dict(mat='gold', col=BRZ, rigid=True, paint=brass)
    pd, pt = m.part('pauldron', h=.0175, bone='clav.R', **iro), m.part('pauldronTrim', h=.0155, bone='clav.R', **bra)
    for off, t, up_, bn in ((.052, .075, .30, 'clav.R'), (.036, .150, .115, 'armU.R'), (.020, .222, .115, 'armU.R')):
        e = r0_ + dr * t; c = vee(e, dr, (0, 0, 1), 18); lim = Cut().keep('plane', tuple(-O), tuple(r0_ - O * (.05 if bn[0] == 'a' else .13))).keep('plane', tuple(-dr), tuple(e - dr * up_)); rg_ = lambda q, g, e=e, off=off, bn=bn: q.capsule(e - dr * .12 + O * (.115 + off), e + dr * .02 + O * (.110 + off), .010 + g, k=.05, bone=bn)
        plate(pd, fL, off, .02, c, lim, ridge=rg_, bone=bn); rim(pt, fL, off, .02, c, lim, ridge=rg_, w=.017, rise=.006, bone=bn)
    pt.sphere(r0_ + O * .155 + dr * .02 + [0, .045, 0], .024); so_ = r0_ + O * .172 - dr * .03; aim = unit(O * .75 + np.array([0, .35, .62])); sp = fL.hit(r0_ + aim * .5 - dr * .01, -aim, .066); fn = fL.grad(sp)[0]; ux = unit(np.cross(-dr, fn)); rune('peak', sp + fn * .004, ux, np.cross(fn, ux), .15, 'clav.R', .075)
    out = np.array([-.8, .55, .12]); out = unit(out - fd * (out @ fd)); ga, gb = m.part('gauntlet', h=.0165, bone='armL.R', **iro), m.part('gauntletTrim', h=.0150, bone='armL.R', **bra); RA = np.column_stack([np.cross(-fd, unit(out)), -fd, out]); Lf = np.linalg.norm(r2_ - r1_)
    cu_ = lambda p, g, a, b, ra, rb: p.cone(r1_ + fd * Lf * (a + b) / 2, rb + g, ra + g, Lf * (b - a) / 2, R=RA)
    for p, g in ((ga, 0), (gb, .006)):                                                                        # the sleeve: wide at the elbow, tight at the wrist
        for a, b, rA, rB in ((.02, .60, .168, .122), (.50, .98, .138, .106)):
            with p.group(rnd=.003):
                with p.group(shell=.02 + 2 * g): cu_(p, g, a, b, rA, rB)
                lo_, hi_ = (a, b) if not g else ((a - .01, a + .085) if a < .3 else (b - .085, b + .01)); p.plane(tuple(-fd), tuple(r1_ + fd * Lf * lo_), op='clip'); p.plane(tuple(fd), tuple(r1_ + fd * Lf * hi_), op='clip')
    for t in (.20, .43): [gb.sphere(r1_ + fd * Lf * t + (np.cos(a) * RA[:, 0] + np.sin(a) * RA[:, 2]) * np.interp(t, [.02, .60], [.168, .122]), .0125) for a in np.radians(np.arange(0, 360, 45))]
    ga.ellipsoid(r1_ + out * .04 + (0, .012, -.045), (.082, .09, .085), bone='armU.R'); gb.sphere(r1_ + out * .115 + (0, .02, -.075), .024, bone='armU.R')
    rune('oath', r1_ + fd * Lf * .33 + out * .150, np.cross(-fd, out), -fd, .125, 'armL.R', .095)
    hr_ = Hand(m, 'R', (-.745, .59, .06), 1.86, haft=((-.775, .52, .10), (0, 0, 1), .038), morph={'fingers-diameter-incr': 1}, skin='#2e2723', mat='leather', fat=.002, cut=.22); mitten(m, hr_, ((-.775, .52, .10), (0, 0, 1)), 'iron', '#4d515d', tcol=BRZ, paint=iron, tpaint=brass)

    # ---- the hammer that built the mountain: haft along +Z, striking faces up and down
    C = np.array([-.775, .52, .90]); oct_ = lambda a, c: [(-a, -c), (-c, -a), (c, -a), (a, -c), (a, c), (c, a), (-c, a), (-a, c)]
    def rock(v): v.col[:] *= (.62 + .6 * nz(v, 9))[:, None]; v.col[:] = fade(v.col, lin('#2b2c31'), np.clip(.5 - v.ao, 0, .5) * 1.2); v.col[:] = fade(v.col, lin('#8d9097'), np.clip(v.cur * 2, 0, .4)); spill(v, .9, .042)
    hs = m.part('hamStone', hidden=True, h=.029, mat='stone', col=STONE, bone='hammer', rigid=True, paint=rock, disp=('chisel', .006, 8)); hs.box(C, (.15, .20, .15), rnd=.012)
    hi = m.part('hamIron', hidden=True, h=.0315, mat='iron', col=IRON, bone='hammer', rigid=True, paint=lambda v: (iron(v), v.col.__setitem__(slice(None), fade(v.col, lin('#8d929c'), np.clip(v.cur * 2.4, 0, .5) + .35 * (np.abs(v.y - .52) > .345)))), disp=('dents', .0035, 8))
    hb = m.part('hamBrass', hidden=True, h=.0275, mat='gold', col=BRZ, bone='hammer', rigid=True, paint=brass)
    for q in (1, -1):
        for a, c, y, H2 in ((.192, .142, .258, .05), (.176, .13, .322, .02), (.152, .112, .346, .012)): hi.extrude(oct_(a, c), H2, at=C + (0, q * y, 0), rot=(90, 0, 0))
        hb.box(C + (0, q * .196, 0), (.171, .022, .171), rnd=.005); rune('grudge', C + (0, q * .359, 0), (1, 0, 0), (0, 0, -q), .19, 'hammer', .08)
        rune('oath' if q < 0 else 'stone', C + (q * .152, 0, 0), (0, 0, -q), (0, 1, 0), .235, 'hammer', .07)
        for z in (1, -1): hb.box(C + (q * .144, 0, z * .144), (.021, .19, .021), rnd=.005)
    rune('peak', C + (0, 0, .153), (1, 0, 0), (0, 1, 0), .24, 'hammer', .07); hb.cone(C + (0, 0, -.185), .078, .05, .04, ez=1, rot=(-90, 0, 0)); g = lambda z, r: (-.775, .52, .10 + z, r)
    hf = m.part('haft', hidden=True, h=.025, mat='wood', col='#432b1c', bone='hammer', rigid=True, disp=('ridge', .002, 20)); hf.tube([g(-.40, .029), g(.1, .031), g(.66, .034)], n=16); hw = m.part('wraps', hidden=True, h=.0235, mat='leather', col='#5a3622', bone='hammer', rigid=True, disp=('rings', .0035, 34)); hw.tube([g(-.33, .036), g(-.12, .037)], n=6); hw.tube([g(-.05, .038), g(.17, .038)], n=6); hw.tube([g(.38, .039), g(.52, .040)], n=5)
    [hoop(hb, g(z, 0)[:3], .035, .019, M=ax((0, 0, 1), (0, 1, 0))) for z in (-.095, .2, .355, .55)]; hb.box(g(-.41, 0)[:3], (.046, .046, .038), rnd=.012); hi.box(g(-.452, 0)[:3], (.034, .034, .014), rnd=.008)
    for x, y, L in ((.052, .012, .17), (-.03, -.05, .13)):       # beard rings of the dead, tied under the head
        hw.capsule(C + (x, y, -.2), C + (x * 1.15, y * 1.15, -.2 - L), .0135, disp=None); [hoop(hb, C + (x * 1.1, y * 1.1, -.2 - L * f), .016, .0165, M=ax((0, 0, 1), (0, 1, 0))) for f in ((.45, .95) if x > 0 else (.9,))]

    # ---- tankard on the back of the belt; the "spoon" in it is the ale stream the taunt pours
    K = np.array([-.225, .50, -.285]); cp = m.part('cup', h=.018, mat='wood', col='#7a5230', bone='cup', rigid=True)
    with cp.group(): cp.cone(K, .05, .058, .06, rnd=.006); cp.cone(K + (0, .03, 0), .03, .04, .06, op='sub')
    cp.tube([(*(K + (-.045, .035, 0)), .0135), (*(K + (-.098, .03, 0)), .0135), (*(K + (-.098, -.03, 0)), .0135), (*(K + (-.045, -.035, 0)), .0135)], n=10); [cp.torus(K + (0, y, 0), R, .0135, mat='iron', col=IRON) for y, R in ((-.036, .05), (.038, .055))]
    m.part('ale', h=.014, mat='crystal', col='#c9862a', bone='cup', rigid=True, em=.5).ellipsoid(K + (0, .028, 0), (.042, .012, .042)); m.part('stream', h=.012, mat='crystal', col='#d8962e', bone='pour', rigid=True, em=.9, noAO=True).tube([(*(K + (.012, .13, 0)), .0125), (*(K + (.012, .07, 0)), .0105), (*(K + (0, .02, 0)), .0095)], n=8)
    return m
