#!/usr/bin/env python3
"""Screenshots of the interface (src/ui) over a stand-in battlefield, with a stub host and a hand-made match.
  tools/uishot.py menu                               -> shots/ui_menu.jpg at 1600x900
  tools/uishot.py hud forge council --size 1280x720  several states, one file each
  tools/uishot.py hud --sheet                        1600x900 + 1280x720 + phone landscape on one sheet
  tools/uishot.py hud --js "ui.key(...)"             run something before the picture (window.demo has {ui, g, host, step})
  options: --crop x,y,w,h  --scale 2 (device pixel ratio)  --wait .5  --perf (frame() cost)"""
from card import card
import argparse, base64, glob, io, json, os, subprocess, time
from PIL import Image
from playwright.sync_api import sync_playwright
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter); ap.add_argument('states', nargs='*'); ap.add_argument('--size', default='1600x900'); ap.add_argument('--sheet', action='store_true'); ap.add_argument('--js'); ap.add_argument('--crop'); ap.add_argument('--scale', type=float, default=1); ap.add_argument('--wait', type=float, default=0.35); ap.add_argument('--perf', action='store_true'); ap.add_argument('--one', help='put every state on one sheet with this name'); ap.add_argument('--cols', type=int, default=1); ap.add_argument('--thumbs', action='store_true', help='render busts of all finished models once'); ap.add_argument('--out')
a = ap.parse_args(); os.makedirs('/tmp/hlw-ui', exist_ok=True); js, html = '/tmp/hlw-ui/demo.js', '/tmp/hlw-ui/demo.html'
subprocess.check_call(['npx', 'esbuild', 'src/ui/demo.ts', '--bundle', '--format=iife', '--log-level=error', '--loader:.json=json', f'--outfile={js}'], cwd=R)
F = {('Alegreya Sans SC', 700): 'alegreya-sans-sc/files/alegreya-sans-sc-latin-700-normal', ('Alegreya Sans SC', 800): 'alegreya-sans-sc/files/alegreya-sans-sc-latin-800-normal', ('Alegreya Sans', 400): 'alegreya-sans/files/alegreya-sans-latin-400-normal', ('Alegreya Sans', 700): 'alegreya-sans/files/alegreya-sans-latin-700-normal', ('Alegreya', 600): 'alegreya/files/alegreya-latin-600-normal', ('Almendra Display', 400): 'almendra-display/files/almendra-display-latin-400-normal', ('Almendra', 700): 'almendra/files/almendra-latin-700-normal'}
css = ''.join(f"@font-face{{font-family:'{f}';font-weight:{w};src:url('file://{R}/node_modules/@fontsource/{p}.woff2')}}" for (f, w), p in F.items())
css += f"@font-face{{font-family:'Alegreya';font-weight:600;font-style:italic;src:url('file://{R}/node_modules/@fontsource/alegreya/files/alegreya-latin-600-italic.woff2')}}"
open(html, 'w').write(f'<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><style>{css}html,body{{margin:0;height:100%;overflow:hidden;background:#120d14}}#bg{{position:fixed;inset:0;width:100%;height:100%}}#ui{{position:fixed;inset:0;pointer-events:none}}#ui>*{{pointer-events:auto}}</style><canvas id="bg"></canvas><div id="ui"></div><script src="thumbs.js"></script><script src="icons.js"></script><script src="demo.js"></script>')
if os.path.exists(R + '/assets/icons/icons.json'):
    f = [x for x in glob.glob(R + '/assets/icons/*') if x.endswith(('.webp', '.png', '.jpg'))][0]; open('/tmp/hlw-ui/icons.js', 'w').write('window.ICONS={src:"data:image/%s;base64,%s",json:%s}' % (f.rsplit('.', 1)[1], base64.b64encode(open(f, 'rb').read()).decode(), open(R + '/assets/icons/icons.json').read()))
def sheet(ims, out, cols):
    rows = [ims[i:i + cols] for i in range(0, len(ims), cols)]; W = max(sum(i.width for i in r) + 8 * (len(r) - 1) for r in rows); S = Image.new('RGB', (W, sum(max(i.height for i in r) for r in rows) + 8 * (len(rows) - 1)), '#555'); y = 0
    for r in rows:
        x = 0
        for i in r: S.paste(i, (x, y)); x += i.width + 8
        y += max(i.height for i in r) + 8
    S.save(out, quality=91); print(out, S.size)
sizes = [(1600, 900), (1280, 720), (844, 390)] if a.sheet else [tuple(map(int, s.split('x'))) for s in a.size.split(',')]
with sync_playwright() as p:
    b = p.chromium.connect_over_cdp('http://127.0.0.1:9333', timeout=120000); pg = card(b.contexts[0].new_page()); pg.set_default_timeout(300000); log = []
    pg.on('console', lambda m: log.append(m.text) if m.type in ('error', 'warning') else None); pg.on('pageerror', lambda e: log.append('PAGEERROR ' + str(e) + '\n' + (e.stack or '')[:600]))
    try:
        if a.thumbs:
            names = 'baldric gorvana thrainn joruun tarvek sylri vyrel korrigan maelis morrigan seraphine goblin skeleton wolf imp ogre priest banner revenant harpy golem necro siege wyvern avatar titan grub'.split(); files = {n: base64.b64encode(open(f'{R}/art/out/{n}.hlm', 'rb').read()).decode() for n in names if os.path.exists(f'{R}/art/out/{n}.hlm')}
            pg.goto('file://' + html); pg.wait_for_function('window.ready===true', timeout=1200000); d = pg.evaluate('f=>window.demo.thumbs(f)', files); open('/tmp/hlw-ui/thumbs.js', 'w').write('window.THUMBS=' + json.dumps(d)); print('busts:', ' '.join(d))
        allims = []
        for st in a.states:
            ims = []
            for (W, H) in sizes:
                cdp = pg.context.new_cdp_session(pg); cdp.send('Emulation.setDeviceMetricsOverride', {'width': W, 'height': H, 'deviceScaleFactor': a.scale, 'mobile': False}); pg.goto('file://' + html); pg.wait_for_function('window.ready===true', timeout=1200000)
                r = pg.evaluate('([s,j])=>window.demo.show(s,j)', [st, a.js or '']); time.sleep(a.wait)
                if r: print(st, f'{W}x{H}', r)
                if a.perf: print('perf', pg.evaluate('()=>window.demo.perf()'))
                d = cdp.send('Page.captureScreenshot', {'format': 'jpeg', 'quality': 90}); im = Image.open(io.BytesIO(base64.b64decode(d['data']))).convert('RGB')
                if a.crop: x, y, w, h = [int(float(v) * a.scale) for v in a.crop.split(',')]; im = im.crop((x, y, x + w, y + h))
                ims.append(im)
            if a.one: allims += ims; continue
            sheet(ims, a.out or f'shots/ui_{st}.jpg', 1)
        if a.one: sheet(allims, f'shots/ui_{a.one}.jpg', a.cols)
    finally:
        for l in list(dict.fromkeys(log))[:12]: print('  !', l[:1400])
        pg.close()
