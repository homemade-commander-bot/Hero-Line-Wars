#!/usr/bin/env python3
"""Screenshots of the world, seen by the game camera (fov 34, pitch 56, 30 m).
  tools/worldshot.py dawn --hero                      -> shots/world_dawn.jpg
  tools/worldshot.py dawn dusk arena --cols 2         -> one contact sheet
  tools/worldshot.py dawn --size 1600x900 --crop 600,300,800,450      crop of a bigger frame, rendered at full detail
  tools/worldshot.py keepk --hp 1,.3 --keep 1,3       state: --hp a,b  --keep a,b  --clash 0..1  --drum seconds  --twilight n
  tools/worldshot.py gated --event '{"t":"march","lane":0,"ids":[]}'
  presets: dawn dusk dawntop dawnbot dusktop duskbot arena over gated gatek keepd keepk keepdf keepkf zoom zoomk wide wided top0 top1 edge chasm; any with --x --z --dist --pitch --yaw --y
  The page stays open between runs (same code + models): only the first shot pays for the bake. --fresh reloads."""
from card import card
import argparse, base64, fcntl, glob, hashlib, io, json, os, subprocess, sys, time
from playwright.sync_api import sync_playwright
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
P = {
    'dawn': dict(x=-18, z=0), 'dusk': dict(x=18, z=0), 'dawntop': dict(x=-18, z=-13), 'dusktop': dict(x=18, z=-13), 'dawnbot': dict(x=-18, z=13), 'duskbot': dict(x=18, z=13), 'arena': dict(x=0, z=0),
    'over': dict(x=0, z=2, dist=78, pitch=60), 'gated': dict(x=-18, z=-16, dist=20), 'gatek': dict(x=18, z=-16, dist=20), 'keepd': dict(x=-18, z=17, dist=30), 'keepk': dict(x=18, z=17, dist=30),
    'keepdf': dict(x=-18, z=21, y=3, dist=30, pitch=35, yaw=205), 'keepkf': dict(x=18, z=21, y=3, dist=30, pitch=35, yaw=155), 'zoom': dict(x=-18, z=3, dist=20), 'zoomk': dict(x=18, z=3, dist=20), 'wided': dict(x=-18, z=0, dist=38), 'wide': dict(x=18, z=0, dist=38),
    'top0': dict(x=-18, z=-1, dist=72, pitch=89.9), 'top1': dict(x=18, z=-1, dist=72, pitch=89.9), 'edge': dict(x=-26, z=4, dist=20), 'edgek': dict(x=26, z=4, dist=20), 'chasm': dict(x=0, z=10, dist=30), 'low': dict(x=-18, z=0, dist=26, pitch=24, yaw=25)}
ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter); ap.add_argument('presets', nargs='*', default=['dawn']); ap.add_argument('--size', default='960x540'); ap.add_argument('--quality', type=int, default=1); ap.add_argument('--hero', action='store_true'); ap.add_argument('--crop'); ap.add_argument('--cols', type=int, default=2); ap.add_argument('--out'); ap.add_argument('--fresh', action='store_true'); ap.add_argument('--event', action='append'); ap.add_argument('--after', type=int)
for k in ('x', 'z', 'y', 'dist', 'pitch', 'yaw', 'fov', 'clash', 'drum', 'twilight', 't'): ap.add_argument('--' + k, type=float)
ap.add_argument('--hp'); ap.add_argument('--keep'); a = ap.parse_args()
bun = subprocess.run(['npx', 'esbuild', 'src/worldviewer.ts', '--bundle', '--format=iife', '--log-level=error', '--loader:.json=json'], cwd=R, stdout=subprocess.PIPE, check=True).stdout
files = {os.path.basename(f)[:-4]: f for f in sorted(glob.glob(os.path.join(R, 'art/out/*.hlm'))) if os.path.basename(f).startswith(('env_', 'keep_', 'gorvana'))}
key = hashlib.sha1(bun + b''.join(f'{f}{os.path.getmtime(f)}'.encode() for f in files.values()) + str(a.quality).encode()).hexdigest()[:12]
W, H = map(int, a.size.split('x')); num = lambda s: [float(v) for v in s.split(',')]
def shot(name):
    o = dict(P[name]); o.update(w=W, h=H, hero=a.hero)
    for k in ('x', 'z', 'y', 'dist', 'pitch', 'yaw', 'fov', 'clash', 'drum', 'twilight', 't'):
        if getattr(a, k) is not None: o[k] = getattr(a, k)
    if a.hp: o['hp'] = num(a.hp)
    if a.keep: o['keep'] = num(a.keep)
    if a.crop: o['crop'] = num(a.crop)
    if a.event: o['events'] = [json.loads(e) for e in a.event]
    if a.after: o['q'] = a.after
    return o
def slot():  # share the box: at most two renders at once (same locks as tools/shot.py)
    fs = [open(f'/tmp/hlw_render.{i}', 'w') for i in (0, 1)]
    while True:
        for f in fs:
            try: fcntl.flock(f, fcntl.LOCK_EX | fcntl.LOCK_NB); return f
            except BlockingIOError: pass
        time.sleep(0.15)
ARGS = ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--allow-file-access-from-files']
lk = slot(); mine = f'/tmp/hlw-world-{key}.html'
with sync_playwright() as p:
    warm = True
    try: b = p.chromium.connect_over_cdp('http://127.0.0.1:9333', timeout=45000); cx = b.contexts[0]
    except Exception: warm = False; b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=ARGS); cx = b.new_context()
    pg, log = None, []
    for q in list(cx.pages):
        if '/tmp/hlw-world-' in q.url:
            if q.url == 'file://' + mine and not a.fresh and pg is None: pg = q
            else: q.close()
    new = pg is None
    if new:
        for f in glob.glob('/tmp/hlw-world-*'): os.remove(f)
        open(mine[:-5] + '.js', 'wb').write(bun); open(mine, 'w').write(f'<!doctype html><meta charset="utf-8"><body style="margin:0;background:#222"><canvas id="c"></canvas><script src="{mine[:-5]}.js"></script></body>'); pg = card(cx.new_page())
    pg.on('console', lambda m: log.append(m.text) if m.type in ('error', 'warning') and 'GPU stall' not in m.text else None); pg.on('pageerror', lambda e: log.append('PAGEERROR ' + str(e)))
    ok = False
    try:
        t0 = time.time()
        if new:
            pg.goto('file://' + mine); pg.wait_for_function('window.ready===true', timeout=30000); print(pg.evaluate('([f,q])=>window.initWorld(f,q)', [{k: base64.b64encode(open(f, 'rb').read()).decode() for k, f in files.items()}, a.quality]))
        ims = []
        for n in a.presets:
            d = pg.evaluate('o=>window.shot(o)', shot(n)); ims.append(base64.b64decode(d['url'].split(',')[1])); print(f'{n}: {d["info"]}')
        out = a.out or f'shots/world_{"_".join(a.presets)}.jpg'
        if len(ims) == 1: open(out, 'wb').write(ims[0])
        else:
            from PIL import Image
            I = [Image.open(io.BytesIO(i)) for i in ims]; w, h = I[0].size; c = min(a.cols, len(I)); S = Image.new('RGB', (w * c, h * -(-len(I) // c)))
            for i, m in enumerate(I): S.paste(m, (i % c * w, i // c * h))
            S.save(out, quality=90)
        ok = True; print(out, f'{time.time() - t0:.1f}s')
    finally:
        for l in dict.fromkeys(log[:14]): print('  !', l[:1500])
        if not ok or not warm: pg.close()
        if not warm: b.close()
