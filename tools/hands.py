#!/usr/bin/env python3
"""Plays with real mouse and keyboard events and checks that every control does its job."""
import time
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b = p.chromium.connect_over_cdp('http://127.0.0.1:9333', timeout=60000); pg = b.contexts[0].new_page(); pg.set_viewport_size({'width': 1280, 'height': 720}); pg.set_default_timeout(240000); log = []
    pg.on('console', lambda m: log.append(m.text) if m.type in ('error', 'warning') and 'GPU stall' not in m.text and 'AudioContext' not in m.text else None); pg.on('pageerror', lambda e: log.append('PAGEERROR ' + str(e) + str(e.stack)[:300]))
    pg.add_init_script("try{localStorage.setItem('hlw1',JSON.stringify({quality:'low'}))}catch(e){};window.__now=1000;window.__q=[];window.requestAnimationFrame=f=>{window.__q.push(f);return window.__q.length};window.__step=(n,dt)=>{for(let i=0;i<n;i++){window.__now+=dt;const q=window.__q;window.__q=[];for(const f of q)f(window.__now)}}")
    J = pg.evaluate; F = lambda n: J('n=>{const v=window.__hlw.view;for(let i=0;i<n;i++){v.shown=i===n-1;window.__step(1,33)}v.shown=true}', n)
    S = lambda: J('()=>{const g=window.__hlw.g,p=g.teams[0].players[0],h=p.hero;return {t:+g.t.toFixed(1),x:Math.round(h.pos.x),y:Math.round(h.pos.y),gold:Math.round(p.gold),inc:p.income,q:p.sendQueue.length,ranks:h.ranks.join(""),cd:h.cds.map(c=>+Math.max(0,c-0).toFixed(1)).join("/"),items:h.items.filter(Boolean).map(i=>i.defId).join(","),keep:p.baseLevel,mv:!!p.input.moveTo,cast:!!h.cast,units:g.units.length,rec:!!h.recallAt}}')
    pg.goto('http://127.0.0.1:4180/'); pg.wait_for_function('window.__hlw&&window.__hlw.phase==="menu"', polling=300); pg.wait_for_timeout(9000); F(2)
    J("()=>window.__hlw.host.start({mode:'play',teamSize:1,difficulty:'squire',heroId:'gorvana',loadout:['magmamaul','cinderroar','emberhide','wyrmfire']})"); F(6); print('start   ', S())
    pg.mouse.click(700, 250, button='right'); F(25); print('R-click ', S())
    pg.keyboard.press('Shift+Q'); F(3); print('Shift+Q ', S())
    pg.keyboard.press('1'); pg.keyboard.press('2'); pg.keyboard.press('2'); F(3); print('1,2,2   ', S())
    pg.mouse.move(640, 200); pg.keyboard.press('q'); F(3); print('Q       ', S()); F(30)
    pg.keyboard.press('g'); F(3); J("()=>{window.__hlw.g.teams[0].players[0].gold=3000}"); F(3); pg.screenshot(path='shots/h_forge.jpg', type='jpeg', quality=85)
    b_ = pg.locator('button:has-text("Forge it"):visible, .buy:visible').first; print('buy btn ', b_.count() and b_.inner_text()); b_.click(); F(3); print('forge   ', S()); pg.keyboard.press('Escape'); F(2)
    J('()=>{const f=window.__hlw;for(let i=0;i<3;i++)f.tick(400)}'); F(4); print('later   ', S())
    pg.keyboard.press('f'); F(6); print('recall  ', S()); F(50); print('after   ', S())
    pg.keyboard.press('v'); F(3); pg.screenshot(path='shots/h_council.jpg', type='jpeg', quality=85); pg.keyboard.press('v'); F(2)
    pg.keyboard.press('Tab'); F(2); pg.keyboard.press('Escape'); F(3); print('paused  ', J('()=>window.__hlw.host.isPaused()')); pg.screenshot(path='shots/h_pause.jpg', type='jpeg', quality=85); pg.keyboard.press('Escape'); F(3)
    J('()=>{const g=window.__hlw.g;g.teams[1].castleHp=1}'); J('()=>{for(let k=0;k<9&&!window.__hlw.g.over;k++)window.__hlw.tick(1000)}'); F(60); pg.wait_for_timeout(1500); F(40); pg.screenshot(path='shots/h_end.jpg', type='jpeg', quality=85); print('phase   ', J('()=>window.__hlw.phase+" over "+window.__hlw.g.over+" winner "+window.__hlw.g.winner'))
    print('errors', log[:8]); pg.close()
