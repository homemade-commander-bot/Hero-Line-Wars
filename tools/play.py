#!/usr/bin/env python3
"""Drive the real game in the warm browser with its frame loop under manual control.
  tools/play.py [--size 1280x720] [--build] step step ...
  steps:  ready | frames:N (draw N frames, 33 ms apart) | tick:N (simulate N steps without drawing) | shot:name | js:<expression> | click:<css> | key:<Key> | wait:<seconds>"""
from card import card
import argparse, base64, fcntl, os, subprocess, sys, time, urllib.request
from playwright.sync_api import sync_playwright
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); ap = argparse.ArgumentParser(); ap.add_argument('--size', default='1280x720'); ap.add_argument('--build', action='store_true'); ap.add_argument('--touch', action='store_true'); ap.add_argument('--quality'); ap.add_argument('--port', type=int, default=4180); ap.add_argument('--hash', default=''); ap.add_argument('--low', action='store_true'); ap.add_argument('steps', nargs='+'); a = ap.parse_args(); W, H = map(int, a.size.split('x'))
if a.build:
    for c in (['node', 'tools/gen.mjs'], ['node', 'tools/pack-assets.mjs'], ['npx', 'vite', 'build', '--logLevel', 'error']): subprocess.check_call(c, cwd=R)
try: urllib.request.urlopen(f'http://127.0.0.1:{a.port}/', timeout=2)
except Exception: subprocess.Popen(['npx', 'vite', 'preview', '--port', str(a.port), '--host', '127.0.0.1'], cwd=R, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, start_new_session=True); time.sleep(3)
def slot():
    fs = [open(f'/tmp/hlw_render.{i}', 'w') for i in (0, 1)]
    while True:
        for f in fs:
            try: fcntl.flock(f, fcntl.LOCK_EX | fcntl.LOCK_NB); return f
            except BlockingIOError: pass
        time.sleep(.2)
lk = slot()
with sync_playwright() as p:
    b = p.chromium.connect_over_cdp('http://127.0.0.1:9333', timeout=60000); cx = b.contexts[0]; pg = card(cx.new_page()); log = []; pg.set_viewport_size({'width': W, 'height': H}); pg.set_default_timeout(240000)
    pg.on('console', lambda m: log.append(m.text) if m.type in ('error', 'warning') and 'GPU stall' not in m.text and 'AudioContext' not in m.text else None); pg.on('pageerror', lambda e: log.append('PAGEERROR ' + str(e) + ' ' + str(e.stack or '')[:400]))
    pg.add_init_script("window.__now=1000;window.__q=[];window.requestAnimationFrame=f=>{window.__q.push(f);return window.__q.length};window.__step=(n,dt)=>{for(let i=0;i<n;i++){window.__now+=dt;const q=window.__q;window.__q=[];for(const f of q)f(window.__now)}}")
    if a.low or a.quality: pg.add_init_script("try{localStorage.setItem('hlw1',JSON.stringify({quality:'%s'}))}catch(e){}" % (a.quality or 'low'))
    t0 = time.time()
    try:
        pg.goto(f'http://127.0.0.1:{a.port}/{a.hash}')
        for s in a.steps:
            k, _, v = s.partition(':')
            if k == 'ready': pg.wait_for_function('window.__hlw&&window.__hlw.phase==="menu"', timeout=200000, polling=300); pg.wait_for_timeout(300)
            elif k == 'frames': pg.evaluate('n=>{for(let i=0;i<n;i++)window.__step(1,33)}', int(v))
            elif k == 'tick': pg.evaluate('n=>window.__hlw.tick(n)', int(v))
            elif k == 'shot': f = f'shots/{v}.jpg'; pg.evaluate('()=>window.__step(1,16)'); pg.screenshot(path=f, type='jpeg', quality=88, timeout=120000); print(f)
            elif k == 'js': print('js>', str(pg.evaluate(v))[:1500])
            elif k == 'save': n, _, ex = v.partition('='); d = pg.evaluate(ex); open(f'shots/{n}.jpg', 'wb').write(base64.b64decode(d.split(',')[1])); print(f'shots/{n}.jpg')
            elif k == 'click': pg.click(v, timeout=8000)
            elif k == 'key': pg.keyboard.press(v)
            elif k == 'wait': pg.wait_for_timeout(float(v) * 1000)
            print(f'  {s[:60]}  {time.time()-t0:.1f}s', flush=True)
    except Exception as e: print('FAILED', str(e)[:700])
    finally:
        seen = {}
        for l in log: seen[l[:160]] = seen.get(l[:160], 0) + 1
        for l in list(dict.fromkeys(x[:900] for x in log))[:14]: print('  !', l, f'x{seen[l[:160]]}' if seen[l[:160]] > 1 else '')
        pg.close()
