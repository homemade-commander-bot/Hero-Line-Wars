#!/usr/bin/env python3
"""See an ability in the real game: one champion, a small horde, frames after the key press.
  tools/fxshot.py magmamaul                              -> 8 frames
  tools/fxshot.py magmamaul --t .1,.3,.45,.6,1,2 --cell 480x360 --zoom 1.3
  tools/fxshot.py --hero gorvana --attack                -> basic attack
  options: --clash (versus a champion in the arena)  --units golem,ogre,ogre  --dist 150 (px to the horde)  --second emberhide  --cols 3  --quality 0|1|2  --pitch 40  --cam x,z  --out f.jpg"""
from card import card
import argparse, base64, fcntl, os, re, subprocess, time
from playwright.sync_api import sync_playwright
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ap = argparse.ArgumentParser(); ap.add_argument('ability', nargs='?'); ap.add_argument('--hero'); ap.add_argument('--attack', action='store_true'); ap.add_argument('--t'); ap.add_argument('--cell', default='480x360'); ap.add_argument('--zoom', type=float, default=1.25); ap.add_argument('--clash', action='store_true'); ap.add_argument('--units'); ap.add_argument('--dist', type=float); ap.add_argument('--second'); ap.add_argument('--cols', type=int); ap.add_argument('--quality', type=int, default=2); ap.add_argument('--pitch', type=float); ap.add_argument('--cam'); ap.add_argument('--out'); ap.add_argument('--nobars', action='store_true')
a = ap.parse_args(); src = open(os.path.join(R, 'src/data/heroes.ts')).read()
hero = a.hero or next((m.group(1) for m in re.finditer(r"ab\('(\w+)',\s*\d,\s*'\w+',\s*'\w+',\s*'(\w+)'", src) if m.group(2) == a.ability), None)
assert hero, 'unknown ability ' + str(a.ability)
o = {'hero': hero, 'cell': [int(v) for v in a.cell.split('x')], 'zoom': a.zoom, 'quality': a.quality, 'times': [float(x) for x in a.t.split(',')] if a.t else [.1, .25, .4, .55, .75, 1.0, 1.5, 2.4], 'clash': a.clash, 'bars': not a.nobars}
if a.attack: o['attack'] = True
else: o['ability'] = a.ability
if a.units: o['units'] = a.units.split(',')
for k in ('dist', 'second', 'cols', 'pitch'):
    if getattr(a, k) is not None: o[k] = getattr(a, k)
if a.cam: o['cam'] = [float(v) for v in a.cam.split(',')]
out = a.out or f"shots/fx_{a.ability or hero + '_attack'}.jpg"
subprocess.check_call(['node', 'tools/gen.mjs'], cwd=R)
bun = os.path.join(R, 'tools', f'lab.{os.getpid()}.js'); html = bun[:-3] + '.html'
subprocess.check_call(['npx', 'esbuild', 'src/fxlab.ts', '--bundle', '--format=iife', '--log-level=error', '--loader:.json=json', f'--outfile={bun}'], cwd=R)
open(html, 'w').write(f'<!doctype html><meta charset="utf-8"><body style="margin:0;background:#222"><canvas id="c"></canvas><canvas id="o"></canvas><script src="./{os.path.basename(bun)}"></script></body>')
o['models'] = {f[:-4]: base64.b64encode(open(os.path.join(R, 'art/out', f), 'rb').read()).decode() for f in os.listdir(os.path.join(R, 'art/out')) if f.endswith('.hlm') and not f.startswith('_')}
def slot():
    fs = [open(f'/tmp/hlw_render.{i}', 'w') for i in (0, 1)]
    while True:
        for f in fs:
            try: fcntl.flock(f, fcntl.LOCK_EX | fcntl.LOCK_NB); return f
            except BlockingIOError: pass
        time.sleep(0.15)
try:
    lk = slot()
    with sync_playwright() as p:
        b = p.chromium.connect_over_cdp('http://127.0.0.1:9333', timeout=45000); pg = card(b.contexts[0].new_page()); log = []
        pg.on('console', lambda m: log.append(m.text) if m.type in ('error', 'warning') and 'GPU stall' not in m.text else None); pg.on('pageerror', lambda e: log.append('PAGEERROR ' + str(e)))
        try:
            pg.goto('file://' + html); pg.wait_for_function('window.ready===true', timeout=30000); pg.set_default_timeout(170000)
            d = pg.evaluate('o=>window.lab(o)', o); open(out, 'wb').write(base64.b64decode(d.split(',')[1])); print(out)
        finally:
            for l in log[:14]: print('  !', l[:1200])
            pg.close()
finally:
    for f in (bun, html):
        if os.path.exists(f): os.remove(f)
