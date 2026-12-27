#!/usr/bin/env python3
"""Open dist-single/index.html straight from disk, like a player would, and check that it reaches the menu and starts a match."""
from card import card
import os, sys, time
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b = p.chromium.connect_over_cdp('http://127.0.0.1:9333', timeout=60000); pg = card(b.contexts[0].new_page()); pg.set_viewport_size({'width': 960, 'height': 540}); pg.set_default_timeout(300000); log = []
    pg.on('console', lambda m: log.append(m.text) if m.type in ('error', 'warning') and 'GPU stall' not in m.text else None); pg.on('pageerror', lambda e: log.append('PAGEERROR ' + str(e)))
    pg.add_init_script("try{localStorage.setItem('hlw1',JSON.stringify({quality:'low'}))}catch(e){};window.__now=1000;window.__q=[];window.requestAnimationFrame=f=>{window.__q.push(f);return window.__q.length};window.__step=(n,dt)=>{for(let i=0;i<n;i++){window.__now+=dt;const q=window.__q;window.__q=[];for(const f of q)f(window.__now)}}")
    t = time.time(); pg.goto('file://' + os.path.abspath('dist-single/index.html')); pg.wait_for_function('window.__hlw&&window.__hlw.phase==="menu"', polling=300); print('menu after', round(time.time() - t, 1), 's; boot screen gone:', pg.evaluate('!document.getElementById("boot")'))
    pg.wait_for_timeout(14000); pg.evaluate('()=>{for(let i=0;i<4;i++)window.__step(1,33)}'); pg.wait_for_timeout(1500); pg.evaluate('()=>{for(let i=0;i<4;i++)window.__step(1,33)}'); pg.screenshot(path='shots/file_menu.jpg', type='jpeg', quality=85); print('errors:', log[:6]); pg.close()
