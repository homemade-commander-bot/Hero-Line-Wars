#!/usr/bin/env python3
"""Every screen of the interface at every kind of window, measured instead of looked at: no text on top of other text, none cut off,
nothing half hidden behind a neighbour, nothing outside the window.
  tools/sizes.py                       all sizes, all screens
  tools/sizes.py --size 711x893,390x844 --state forge,hud-3 -v
  tools/sizes.py --hud .6,1.5 --state late-3,forge,coach-3     the player's own HUD sizes"""
from card import card
import argparse, os, subprocess, sys
from playwright.sync_api import sync_playwright
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); A = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
A.add_argument('--size', default='360x740,390x844,430x932,740x360,844x390,932x430,560x700,600x600,711x893,768x1024,800x600,900x900,1000x700,1024x768,1100x640,1180x760,1280x600,1280x720,1366x650,1366x768,1440x900,1536x730,1600x900,1707x930,1920x1080,2560x1080,2560x1440'); A.add_argument('--state', default='menu,offer,select,hud-3,late-3,boon-1,boon-2,forge,council,hold,pause,settings,score,how,end,guide-0,guide-2,guide-10,guide-14,taught'); A.add_argument('--hud', default='1'); A.add_argument('-v', action='store_true'); a = A.parse_args()
if not os.path.exists('/tmp/hlw-ui/demo.html'): subprocess.check_call([sys.executable, 'tools/uishot.py', 'menu'], cwd=R)
subprocess.check_call(['npx', 'esbuild', 'src/ui/demo.ts', '--bundle', '--format=iife', '--log-level=error', '--loader:.json=json', '--outfile=/tmp/hlw-ui/demo.js'], cwd=R)
CHECK = r"""() => {
  const W = innerWidth, H = innerHeight, st = document.createElement('style'); st.textContent = '*{pointer-events:auto!important;animation:none!important;transition:none!important}.wires,.fly,.tip,.halo,.parts,#bg,svg.wires *{pointer-events:none!important;visibility:hidden!important}'; document.head.append(st);
  const root = document.querySelector('.hlw'), out = [], T = [], name = n => (n.className && typeof n.className === 'string' ? '.' + n.className.trim().split(/\s+/).slice(0, 2).join('.') : n.tagName.toLowerCase()), seen = n => { for (let e = n; e && e !== document.body; e = e.parentElement) { const s = getComputedStyle(e); if (s.display === 'none' || s.visibility === 'hidden' || +s.opacity < 0.25) return false; } return true; };
  const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); let n; while ((n = walk.nextNode())) { const s = n.textContent.trim(); if (!s || !n.parentElement || !seen(n.parentElement)) continue; const r = document.createRange(); r.selectNodeContents(n); for (const b of r.getClientRects()) if (b.width > 2 && b.height > 2) T.push({ s: s.slice(0, 34), p: n.parentElement, x0: b.left, y0: b.top, x1: b.right, y1: b.bottom }); }
  const live = [];
  for (const t of T) {
    // scrolled out of sight is fine, sliced by an edge that does not scroll is not
    let gone = false; for (let e = t.p; e && e !== document.body && !gone; e = e.parentElement) { const s = getComputedStyle(e); if (s.overflowX === 'visible' && s.overflowY === 'visible') continue; const b = e.getBoundingClientRect(), sx = /auto|scroll/.test(s.overflowX) && e.scrollWidth > e.clientWidth + 1, sy = /auto|scroll/.test(s.overflowY) && e.scrollHeight > e.clientHeight + 1; if (t.x1 < b.left + 2 || t.x0 > b.right - 2 || t.y1 < b.top + 2 || t.y0 > b.bottom - 2) gone = true; else if (!sx && (t.x0 < b.left - 1.5 || t.x1 > b.right + 1.5)) { out.push(`cut off sideways: "${t.s}" in ${name(e)} by ${Math.round(Math.max(b.left - t.x0, t.x1 - b.right))}`); gone = true; } else if (!sy && (t.y0 < b.top - 4 || t.y1 > b.bottom + 4)) { out.push(`cut off above or below: "${t.s}" in ${name(e)}`); gone = true; } else if ((sx || sy) && (t.y0 < b.top || t.y1 > b.bottom || t.x0 < b.left || t.x1 > b.right)) { t.part = true; break; } }
    if (gone) continue; if (t.x0 < -1 || t.x1 > W + 1 || t.y0 < -2 || t.y1 > H + 2) { if (!t.part) out.push(`outside the window: "${t.s}" ${Math.round(t.x0)},${Math.round(t.y0)}`); continue; }
    const pts = [[0.5, 0.5], [0.06, 0.5], [0.94, 0.5], [0.28, 0.5], [0.72, 0.5]].map(([u, v]) => { const e = document.elementFromPoint(t.x0 + (t.x1 - t.x0) * u, t.y0 + (t.y1 - t.y0) * v); return !e || e === t.p || t.p.contains(e) || e.contains(t.p) ? null : e; }), hid = pts.filter(Boolean);
    if (hid.length === 5) continue; // wholly behind an open panel
    const by = hid.find(e => { if (!seen(e) || e.closest('.logo')) return false; const s = getComputedStyle(e); return s.backgroundImage !== 'none' || s.borderImageSource !== 'none' || !/rgba\(0, 0, 0, 0\)|transparent/.test(s.backgroundColor); }); if (by && !t.part && !by.closest('.veil,.x')) { const pan = by.closest('.dock,.vbox,.eb'); if (!pan || pan.contains(t.p)) out.push(`half hidden: "${t.s}" ${name(t.p)} behind ${name(by)}`); } live.push(t);
  }
  for (let i = 0; i < live.length; i++) for (let j = i + 1; j < live.length; j++) { const p = live[i], q = live[j]; if (p.p === q.p || p.part || q.part || (p.p.closest('.plate') && q.p.closest('.plate'))) continue; const w = Math.min(p.x1, q.x1) - Math.max(p.x0, q.x0), h = Math.min(p.y1, q.y1) - Math.max(p.y0, q.y0); if (w > 3 && h > Math.min(p.y1 - p.y0, q.y1 - q.y0) * 0.42) out.push(`text on text: "${p.s}" and "${q.s}"`); }
  // the big pieces of the battle screen keep out of each other's way
  const box = s => [...root.querySelectorAll(s)].filter(seen).map(e => ({ s, e, r: e.getBoundingClientRect() })).filter(b => b.r.width > 4 && b.r.height > 4), docked = root.classList.contains('docked'), big = root.querySelector('.hud:not(.off)') && !root.querySelector('.veil') ? ['.top>.pl', '.top .drum', '.mbs', '.mini', '.cor.l', '.cor.r', '.dock:not(.off)', '.coach.on', '.boons:not(.off)', '.got'].concat(root.classList.contains('small') ? ['.purse', '.shops', '.muster', '.por', '.vit.hp', '.acts', '.ab.q0', '.ab.q1', '.ab.q2', '.ab.q3'] : ['.chest', '.band.foe:not(.off)', '.cmd', '.feed .fl', '.deny.on']).flatMap(s => box(s)) : [];
  const fine = new Set(['.cor.l|.dock:not(.off)', '.cor.r|.dock:not(.off)', '.feed .fl|.dock:not(.off)', '.deny.on|.dock:not(.off)', '.boons:not(.off)|.dock:not(.off)', '.got|.dock:not(.off)', '.got|.cmd' /* they sit in the corner between the portrait and the bars */, '.band.foe:not(.off)|.dock:not(.off)', '.top>.pl|.top .drum']); if (root.classList.contains('small')) for (const s of ['.top>.pl', '.top .drum', '.mbs', '.mini', '.purse', '.shops', '.cor.r', '.muster', '.acts', '.por', '.vit.hp', '.ab.q0', '.ab.q1', '.ab.q2', '.ab.q3']) { fine.add(s + '|.dock:not(.off)'); fine.add('.dock:not(.off)|' + s); }
  for (let i = 0; i < big.length; i++) { const p = big[i]; if (p.r.left < -8 || p.r.top < -8 || p.r.right > W + 8 || p.r.bottom > H + 8) out.push(`sticks out of the window: ${p.s}`); for (let j = i + 1; j < big.length; j++) { const q = big[j], w = Math.min(p.r.right, q.r.right) - Math.max(p.r.left, q.r.left), h = Math.min(p.r.bottom, q.r.bottom) - Math.max(p.r.top, q.r.top); if (w > 7 && h > 7 && !fine.has(p.s + '|' + q.s) && !fine.has(q.s + '|' + p.s)) out.push(`${p.s} and ${q.s} overlap by ${Math.round(w)} x ${Math.round(h)}`); } }
  st.remove(); return [...new Set(out)];
}"""
bad = n = 0
with sync_playwright() as p:
    b = p.chromium.connect_over_cdp('http://127.0.0.1:9333', timeout=120000); pg = card(b.contexts[0].new_page()); pg.set_default_timeout(300000); cdp = pg.context.new_cdp_session(pg)
    for size in a.size.split(','):
        W, H = map(int, size.split('x')); touch = min(W, H) < 520; cdp.send('Emulation.setDeviceMetricsOverride', {'width': W, 'height': H, 'deviceScaleFactor': 1, 'mobile': touch}); cdp.send('Emulation.setTouchEmulationEnabled', {'enabled': touch}); line = []
        for hud, st in [(h, s) for h in a.hud.split(',') for s in a.state.split(',')]:
            pg.goto('file:///tmp/hlw-ui/demo.html'); pg.wait_for_function('window.ready===true'); pg.evaluate("([s,j])=>window.demo.show(s,j)", [st, '' if hud == '1' else f"localStorage.setItem('hlw1.hud','{hud}');dispatchEvent(new Event('resize'));for(let i=0;i<4;i++)ui.frame(g,.13);await new Promise(r=>setTimeout(r,320))"]); st += '' if hud == '1' else f' at {hud}'; pg.wait_for_timeout(260); r = pg.evaluate(CHECK); n += 1
            if r: bad += 1; line.append(f'  {st}: ' + ('\n      ' + '\n      '.join(r[:40]) if a.v else f'{len(r)}  ' + ' | '.join(r[:3])))
        print(('ok    ' if not line else 'LOOK  ') + size + (' (touch)' if touch else '')); [print(l) for l in line]; sys.stdout.flush()
    pg.close()
print(f'SIZES {n - bad} of {n} screens clean'); sys.exit(1 if bad else 0)
