#!/usr/bin/env python3
"""Bundle a page script, call window.run(options) in the warm browser, save the pictures it returns.
  tools/pageshot.py src/viewtest.ts --o '{"w":1280,"h":720,"times":[0.5,0.8]}' --out shots/view"""
from card import card
import argparse, base64, fcntl, json, os, subprocess, time
from playwright.sync_api import sync_playwright
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); ap = argparse.ArgumentParser(); ap.add_argument('src'); ap.add_argument('--o', default='{}'); ap.add_argument('--out', default='shots/page'); a = ap.parse_args(); o = json.loads(a.o); o.setdefault('w', 1280); o.setdefault('h', 720)
subprocess.check_call(['node', 'tools/gen.mjs'], cwd=R); bun = os.path.join(R, 'tools', f'lab.{os.getpid()}.js'); html = bun[:-3] + '.html'
subprocess.check_call(['npx', 'esbuild', a.src, '--bundle', '--format=iife', '--log-level=error', '--loader:.json=json', f'--outfile={bun}'], cwd=R)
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
            pg.goto('file://' + html); pg.wait_for_function('window.ready===true', timeout=30000); pg.set_default_timeout(240000); r = pg.evaluate('o=>window.run(o)', o)
            for i, d in enumerate(r.pop('imgs')): f = f'{a.out}{i}.jpg'; open(f, 'wb').write(base64.b64decode(d.split(',')[1])); print(f)
            print(r)
        finally:
            for l in log[:16]: print('  !', l[:1500])
            pg.close()
finally:
    for f in (bun, html):
        if os.path.exists(f): os.remove(f)
