#!/usr/bin/env python3
"""Contact sheets of a sculpted model.
  tools/shot.py gorvana                          -> turnaround (front,q,side,back,game)
  tools/shot.py gorvana --views face,faceq       -> close-ups
  tools/shot.py gorvana --clip run --n 8         -> 8 frames of a clip (add --views q,game for 2 rows)
  options: --cell 420x520  --cols N  --zoom 1.2  --cy 1.4  --t 0,.2,.45  --out file.jpg"""
from card import card
import argparse, base64, fcntl, os, subprocess, sys
from playwright.sync_api import sync_playwright
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ap = argparse.ArgumentParser(); ap.add_argument('model'); ap.add_argument('--views'); ap.add_argument('--clip'); ap.add_argument('--n', type=int, default=8); ap.add_argument('--t'); ap.add_argument('--cell', default=None); ap.add_argument('--cols', type=int); ap.add_argument('--zoom', type=float, default=1); ap.add_argument('--cy', type=float); ap.add_argument('--scale', type=float); ap.add_argument('--lod', type=int, default=0); ap.add_argument('--out'); ap.add_argument('--dir', default=os.path.join(R, 'art/out'))
a = ap.parse_args()
subprocess.check_call(['node', 'tools/gen.mjs'], cwd=R)
bun = os.path.join(R, 'tools', f'viewer.{os.getpid()}.js')
subprocess.check_call(['npx', 'esbuild', 'src/viewer.ts', '--bundle', '--format=iife', '--log-level=error', '--loader:.json=json', f'--outfile={bun}'], cwd=R)
html = os.path.join(R, 'tools', f'viewer.{os.getpid()}.html'); open(html, 'w').write(open(os.path.join(R, 'tools/viewer.html')).read().replace('viewer.bundle.js', os.path.basename(bun)))
o = {'model': a.model, 'data': base64.b64encode(open(os.path.join(a.dir, a.model + '.hlm'), 'rb').read()).decode(), 'zoom': a.zoom}
if a.views: o['views'] = a.views.split(',')
if a.clip:
    o['clip'] = a.clip; o.setdefault('views', ['q']); o['times'] = [float(x) for x in a.t.split(',')] if a.t else [i / a.n for i in range(a.n)] if a.n > 1 else [0]
    if not a.t and a.n > 1: o['times'] = [i / (a.n - 1) * 0.999 for i in range(a.n)]
if a.cell: o['cell'] = [int(v) for v in a.cell.split('x')]
elif a.clip: o['cell'] = [300, 380]
if a.cols: o['cols'] = a.cols
if a.cy is not None: o['cy'] = a.cy
if a.scale: o['scale'] = a.scale
o['lod'] = a.lod  # 0 = the full sculpt (hero select), 1 = battle on a big screen, 2 = battle as most people see it, 3 = shadows and weak PCs
out = a.out or os.path.join('shots', f"{a.model}{'_' + a.clip if a.clip else ''}.jpg"); os.makedirs(os.path.dirname(out), exist_ok=True)
import time
ARGS = ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--allow-file-access-from-files']
def slot():  # at most two renders at once: the box has two cores
    fs = [open(f'/tmp/hlw_render.{i}', 'w') for i in (0, 1)]
    while True:
        for f in fs:
            try: fcntl.flock(f, fcntl.LOCK_EX | fcntl.LOCK_NB); return f
            except BlockingIOError: pass
        time.sleep(0.15)
try:
    lk = slot()
    with sync_playwright() as p:
        warm = True
        try: b = p.chromium.connect_over_cdp('http://127.0.0.1:9333', timeout=45000); cx = b.contexts[0]
        except Exception: warm = False; b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=ARGS); cx = b.new_context()
        pg = card(cx.new_page()); log = []
        pg.on('console', lambda m: log.append(m.text) if m.type in ('error', 'warning') and 'GPU stall' not in m.text else None); pg.on('pageerror', lambda e: log.append('PAGEERROR ' + str(e)))
        try:
            pg.goto('file://' + html); pg.wait_for_function('window.ready===true', timeout=30000)
            d = pg.evaluate('o=>window.shot(o)', o); open(out, 'wb').write(base64.b64decode(d.split(',')[1])); print(out)
        finally:
            for l in log[:12]: print('  !', l[:900])
            pg.close()
            if not warm: b.close()
finally:
    for f in (bun, html):
        if os.path.exists(f): os.remove(f)
