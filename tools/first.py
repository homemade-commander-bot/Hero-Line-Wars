#!/usr/bin/env python3
"""The first battle and the pause, played with real mouse and keys in a real browser.
  tools/first.py [port]        needs tools/warm.sh and `npx vite preview --port 4180`
A newcomer follows the guide to the end; others skip, leave, fall, do nothing. Then pausing: by key, by button, by menu, and never in a match for several players."""
import sys, time
from playwright.sync_api import sync_playwright
port = sys.argv[1] if len(sys.argv) > 1 else '4180'; bad = []
def ok(name, yes, more=''):
    print(('ok    ' if yes else 'FAIL  ') + name, more, flush=True)
    if not yes: bad.append(name)
with sync_playwright() as p:
    b = p.chromium.connect_over_cdp('http://127.0.0.1:9333', timeout=60000); cx = b.contexts[0]; pg = cx.new_page(); pg.set_default_timeout(120000); cdp = cx.new_cdp_session(pg); cdp.send('Network.setCacheDisabled', {'cacheDisabled': True}); cdp.send('Emulation.setDeviceMetricsOverride', {'width': 1366, 'height': 768, 'deviceScaleFactor': 1, 'mobile': False}); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)[:300])); pg.on('console', lambda m: errs.append(m.text[:300]) if m.type == 'error' else None); J = pg.evaluate; wait = pg.wait_for_timeout
    def load(store):
        pg.goto(f'http://127.0.0.1:{port}/'); J("s=>{localStorage.clear();for(const k in s)localStorage.setItem(k,s[k])}", store); pg.goto(f'http://127.0.0.1:{port}/'); pg.wait_for_function("document.querySelector('.menu:not(.off) .mc')&&!document.querySelector('.load')", polling=100); wait(400)
    S = lambda: J("()=>{const H=window.__hlw,t=H.host.lesson(),g=H.g,p=g&&g.teams[0].players[0];return {phase:H.phase,id:t&&t.id,n:t&&t.n,done:t&&t.done,spot:t&&t.spot,at:t&&t.at,title:document.querySelector('.gt')?.textContent??'',t:g?g.t:0,stop:H.host.isPaused(),sheet:document.querySelector('.veil h2')?.textContent??'',held:!!document.querySelector('.vhold'),halo:document.querySelector('.halo.gh').classList.contains('on'),menu:!document.querySelector('.menu').classList.contains('off'),docked:!!document.querySelector('.hlw.docked')}}")
    at = lambda q, up=0: J("([x,y])=>{const V=window.__hlw.view;return V.ov.project([(x-800)/26,0.05,(y-640)/26],V.stage.cam)}", [q['x'], q['y'] - up])
    try:
        pg.add_init_script("document.hasFocus=()=>true"); load({}); ok('the tutorial stands out for a newcomer', J("()=>document.querySelector('.b1').classList.contains('blue')")); pg.click('.menu .go'); wait(400); ok('he is asked once', S()['sheet'] == 'New to the Vale?'); pg.click('.voffer .y'); wait(1500)
        # ---- somebody who follows the guide
        seen, t0, k = [], time.time(), 0
        while time.time() - t0 < 240:
            s = S(); i = s['id']
            if s['phase'] != 'match' or not i: break
            if i not in seen: seen.append(i); wait(300); s = S(); print(f"      {s['t']:6.1f} s  {i}: {s['title']}")
            if s['done']: wait(150); continue
            if i in ('walk', 'fight', 'danger'):
                if s['spot']: q = at(s['spot'], 0 if i == 'walk' else 12); pg.mouse.click(q[0], q[1], button='right')
                wait(500)
            elif i in ('cast', 'blaze'):
                if s['spot']: q = at(s['spot']); pg.mouse.move(q[0], q[1]); pg.keyboard.press('q' if i == 'cast' else 'r')
                wait(600)
            elif i in ('watch',) or 'Hold' in s['title']: pg.keyboard.down('Tab'); wait(1700); pg.keyboard.up('Tab'); wait(200)
            elif i == 'buy' and s['docked']: pg.click('.forge .fac .btn'); wait(400)
            elif i == 'keep' and s['docked']: pg.keyboard.press('Escape'); wait(200)
            elif i == 'win': k += 1; pg.keyboard.press(str(1 + k % 4)); wait(150)
            elif i in ('learn', 'home', 'send', 'forge', 'buy', 'keep', 'ult'): pg.keyboard.press({'learn': 'z', 'home': 'f', 'send': '1', 'forge': 'g', 'buy': 'g', 'keep': 'k', 'ult': 'v'}[i]); wait(350)
            else: wait(250)
        ok('all fifteen steps, then victory', len(seen) == 15 and S()['phase'] == 'over', f"{len(seen)} steps, {S()['t']:.0f} s of battle"); pg.wait_for_function("document.querySelector('.offer.done')", timeout=40000); wait(300); ok('the last sheet', S()['sheet'] == 'You know the road' and J("()=>localStorage.getItem('hlw1.lesson')") == 'done'); pg.click('.voffer .y'); wait(1200); ok('on to a real champion', S()['phase'] == 'select'); pg.keyboard.press('Escape'); wait(500)
        # ---- everybody else
        load({'hlw1.hero': 'sylri'}); pg.click('.menu .go'); wait(900); ok('whoever has played before is not asked', S()['phase'] == 'select'); pg.keyboard.press('Escape'); wait(500); pg.click('.menu .b1'); wait(1500); n = 0
        while S()['phase'] == 'match' and n < 20: pg.click('.guide .gk'); wait(250); n += 1
        ok('skipping leads to the end', S()['phase'] == 'over', f'{n} skips'); pg.wait_for_function("document.querySelector('.offer.done')", timeout=40000); wait(300); pg.keyboard.press('Escape'); wait(900); ok('Esc there leads to the menu', S()['menu'] and S()['phase'] == 'menu')
        pg.click('.menu .b1'); wait(1500); pg.click('.guide .gl'); wait(900); ok('leaving leads to the menu', S()['menu'] and not J("()=>document.querySelector('.hlw').classList.contains('lesson')"))
        pg.click('.menu .b1'); wait(1200); r = J("()=>{const H=window.__hlw;for(let k=0;k<120;k++)H.tick(30);return [H.host.lesson()?.id,H.g.over,H.g.teams[0].castleHp]}"); ok('doing nothing loses nothing', r[0] == 'walk' and not r[1], r)
        r = J("()=>{const H=window.__hlw,h=H.g.teams[0].players[0].hero;for(let k=0;k<16&&H.host.lesson()?.id!=='danger';k++)H.host.skip();h.dead=true;h.hp=0;h.respawnAt=H.g.t+60;const t=H.g.t;let n=0;while(h.dead&&n++<200)H.tick(3);return [h.dead,+(H.g.t-t).toFixed(1)]}"); ok('a fallen champion is back at once', not r[0] and r[1] < 3, r)
        J("()=>window.__hlw.host.quitToMenu()"); load({'hlw1.lesson': 'no'})
        # ---- pausing
        go = "()=>window.__hlw.host.start({mode:'play',teamSize:1,difficulty:'squire',heroId:'gorvana',loadout:[]})"; J(go); wait(2000); pg.keyboard.press('p'); wait(300); a = S(); wait(600); z = S(); ok('P stops the battle', a['held'] and z['stop'] and a['t'] == z['t']); J("()=>{window.__hlw.g.teams[0].players[0].gold=5000}"); pg.keyboard.press('1'); wait(200); ok('no orders meanwhile', J("()=>window.__hlw.g.teams[0].players[0].sendQueue.length") == 0)
        pg.keyboard.press('g'); wait(400); ok('the Forge can be read meanwhile', S()['docked'] and S()['stop']); pg.keyboard.press('Escape'); wait(200); pg.keyboard.press('p'); wait(500); ok('P again: on it goes', not S()['stop'] and S()['t'] > z['t']); pg.click('.mb.hold'); wait(300); ok('the button does the same', S()['held']); pg.click('.hbox .r'); wait(300); ok('and so does the one in the middle', not S()['stop']); pg.keyboard.press('Escape'); wait(300); ok('the menu stops the battle too', S()['stop'] and S()['sheet'] == 'The war waits'); pg.keyboard.press('Escape'); wait(300)
        J("()=>{window.__hlw.modes.play=false;window.__hlw.host.quitToMenu()}"); J(go); wait(2000); pg.keyboard.press('p'); wait(200); a = S(); pg.keyboard.press('Escape'); wait(500); z = S(); ok('a match for several players cannot be stopped', not a['held'] and not a['stop'] and not z['stop'] and z['t'] > a['t'] and z['sheet'] == 'The war goes on' and J("()=>!document.querySelector('.mb.hold')&&!document.querySelector('.mb.pace')"))
        ok('no errors', not errs, errs[:3])
    finally: pg.close()
print('FIRST ' + ('PASSED' if not bad else 'FAILED: ' + ', '.join(bad))); sys.exit(1 if bad else 0)
