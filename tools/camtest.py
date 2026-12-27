#!/usr/bin/env python3
"""The camera with a real mouse: all four edges and corners, Space, the lock key and button, the map, the middle button, the Clash and a respawn."""
from card import card
import sys, argparse
from playwright.sync_api import sync_playwright
A = argparse.ArgumentParser(); A.add_argument('--port', default='4180'); A.add_argument('--shots', action='store_true'); a = A.parse_args(); bad = []
with sync_playwright() as p:
    b = p.chromium.connect_over_cdp('http://127.0.0.1:9333', timeout=60000); cx = b.contexts[0]; pg = card(cx.new_page()); pg.set_viewport_size({'width': 1280, 'height': 720}); pg.set_default_timeout(240000); log = []; cx.new_cdp_session(pg).send('Emulation.setFocusEmulationEnabled', {'enabled': True})
    pg.on('console', lambda m: log.append(m.text) if m.type in ('error', 'warning') and 'GPU stall' not in m.text and 'AudioContext' not in m.text else None); pg.on('pageerror', lambda e: log.append('PAGEERROR ' + str(e) + str(e.stack)[:300]))
    pg.add_init_script("try{localStorage.setItem('hlw1',JSON.stringify({quality:'low'}));localStorage.setItem('hlw1.coach','move,rank,send,drum,forge,tele,low,scout,keep,council,ult,clash,boss,grub')}catch(e){};window.__now=1000;window.__q=[];window.requestAnimationFrame=f=>{window.__q.push(f);return window.__q.length};window.__step=(n,dt)=>{for(let i=0;i<n;i++){window.__now+=dt;const q=window.__q;window.__q=[];for(const f of q)f(window.__now)}}")
    J = pg.evaluate; F = lambda n, dt=33: J('([n,dt])=>{const v=window.__hlw.view;for(let i=0;i<n;i++){v.shown=i===n-1;window.__step(1,dt)}v.shown=true}', [n, dt])
    C = lambda: J('()=>{const v=window.__hlw.view,c=v.cam,h=v.heroes.get(0);return {m:c.mode,x:+c.fx.toFixed(1),z:+c.fz.toFixed(1),hx:+h.vx.toFixed(1),hz:+h.vz.toFixed(1),cur:document.body.style.cursor.split(", ").pop(),set:window.__hlw.host.settings.camera}}')
    shot = lambda n: a.shots and pg.screenshot(path=f'shots/cam_{n}.jpg', type='jpeg', quality=84)
    def check(name, ok, got): print(('ok    ' if ok else 'WRONG ') + name.ljust(46), got); (ok or bad.append(name))
    pg.goto(f'http://127.0.0.1:{a.port}/'); pg.wait_for_function('window.__hlw&&window.__hlw.phase==="menu"', polling=300); pg.wait_for_timeout(7000); F(2)
    J("()=>window.__hlw.host.start({mode:'play',teamSize:1,difficulty:'squire',heroId:'maelis',loadout:[]})"); pg.mouse.move(600, 330); F(30); c0 = C(); check('starts on the champion', c0['m'] == 'hero', c0)
    def push(x, y, n=14): pg.mouse.move(600, 330); F(2); pg.mouse.move(x, y); F(n); return C()
    r = push(1275, 300); check('right edge moves right', r['x'] > c0['x'] + 6 and abs(r['z'] - c0['z']) < 1.5 and r['cur'] == 'e-resize', r)
    pg.mouse.move(600, 330); F(12); s1 = C(); F(20); s2 = C(); check('stays where it is left', s2['m'] == 'free' and abs(s1['x'] - s2['x']) < 0.3 and s2['cur'] == '', s2); shot('right')
    pg.keyboard.press(' '); F(2); pg.keyboard.down(' '); F(25); pg.keyboard.up(' '); F(3); r = C(); check('Space brings it back', r['m'] == 'hero' and abs(r['x'] - c0['x']) < 1.5, r)
    r = push(3, 300); check('left edge moves left', r['x'] < c0['x'] - 3 and r['cur'] == 'w-resize', r); pg.keyboard.down(' '); pg.mouse.move(600, 330); F(25); pg.keyboard.up(' ')
    r = push(600, 3); check('top edge moves up', r['z'] < c0['z'] - 5 and r['cur'] == 'n-resize', r); shot('top'); pg.mouse.move(600, 330); pg.keyboard.down(' '); F(25); pg.keyboard.up(' '); z0 = C()['z']
    r = push(600, 3, 20); push(3, 40, 1); pg.mouse.move(600, 330); F(2); pg.mouse.move(600, 719); F(26); r2 = C(); check('bottom border works over the command bar', r2['z'] > r['z'] + 4 and r2['cur'] == 's-resize', r2)
    r0 = C(); pg.mouse.move(600, 640); F(10); r1 = C(); F(12); r = C(); check('the command bar itself does not push', abs(r['z'] - r1['z']) < 0.4 and abs(r['x'] - r1['x']) < 0.4, r)
    r = push(1277, 4); check('corner goes diagonally', r['cur'] == 'ne-resize', r); r = push(1277, 45); check('near a corner too', r['cur'] in ('ne-resize', 'e-resize') and r['z'] < c0['z'] - 1.5, r)
    pg.mouse.move(600, 330); F(8); before = C(); pg.keyboard.down(' '); pg.mouse.move(1278, 300); F(25); r = C(); check('held Space beats the edge', r['m'] == 'hero' and abs(r['x'] - c0['x']) < 1.5, r); pg.keyboard.up(' '); pg.mouse.move(600, 330); F(3)
    pg.mouse.move(700, 300); pg.mouse.down(button='middle'); pg.mouse.move(500, 380, steps=5); F(4); pg.mouse.up(button='middle'); F(15); r = C(); check('middle button drags the ground', r['m'] == 'free' and r['x'] > c0['x'] + 3 and r['z'] < c0['z'], r); shot('drag')
    pg.keyboard.press('l'); F(25); r = C(); check('L locks it', r['set'] == 'lock' and r['m'] == 'hero' and abs(r['x'] - c0['x']) < 1.5, r); shot('lock')
    r = push(1277, 300); check('locked: the edge does nothing', r['m'] == 'hero' and abs(r['x'] - c0['x']) < 1.5 and r['cur'] == '', r); pg.mouse.move(600, 330)
    bx = J("()=>{const r=document.querySelector('.mini canvas').getBoundingClientRect();return [r.left+r.width*.8,r.top+r.height*.4]}"); pg.mouse.move(*bx); pg.mouse.down(); F(20); r = C(); check('locked: the map looks while it is held', r['x'] > 5, r); pg.mouse.up(); pg.mouse.move(600, 330); F(25); r = C(); check('and returns when let go', r['m'] == 'hero' and abs(r['x'] - c0['x']) < 1.5, r)
    pg.keyboard.press('l'); F(3); r = C(); check('L lets it go again', r['set'] == 'follow', r)
    pg.mouse.move(*bx); pg.mouse.down(); F(2); pg.mouse.up(); pg.mouse.move(600, 330); F(25); r = C(); check('follow: the map moves it and it stays', r['m'] == 'free' and r['x'] > 5, r); shot('map')
    J("()=>window.__hlw.host.camera('free')"); pg.keyboard.down(' '); F(25); r = C(); check('free: Space holds the champion', abs(r['x'] - c0['x']) < 1.5, r); pg.keyboard.up(' '); F(2)
    J("()=>{const h=window.__hlw.g.teams[0].players[0];h.input.moveTo={x:h.hero.pos.x,y:h.hero.pos.y-300}}"); F(50); r1 = C(); check('free: it does not follow by itself', r1['m'] == 'free' and abs(r1['z'] - r['z']) < 1 and abs(r1['hz'] - r['hz']) > 4, r1)
    J("()=>{const g=window.__hlw.g;g.nextClashAt=g.t+.1}"); [F(30, 60) for _ in range(6)]; r = C(); ph = J('()=>window.__hlw.g.clashPhase'); check('the Clash takes the camera along', ph == 'active' and abs(r['x']) < 9 and abs(r['z']) < 10, [ph, r]); shot('clash')
    J("()=>window.__hlw.host.camera('follow')"); F(5); pg.keyboard.press('Escape'); F(3); c1 = C(); pg.mouse.move(1278, 300); F(12); r = C(); check('paused: nothing moves', r['x'] == c1['x'], r)
    J("()=>[...document.querySelectorAll('button')].find(b=>/Settings/.test(b.textContent))?.click()"); pg.mouse.move(640, 700); F(3); pg.wait_for_timeout(500); shot('settings')
    print('errors', log[:6]); (log and bad.append('errors in the log')); pg.close()
print('CAMERA', 'FAILED: ' + ', '.join(bad) if bad else 'PASSED'); sys.exit(1 if bad else 0)
