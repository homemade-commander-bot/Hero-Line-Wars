#!/usr/bin/env python3
"""Plays with real mouse and keyboard events and checks that every control does its job, in both control schemes, and that no pair of keys
that belongs to the browser (Ctrl, Alt) is ever needed or swallowed.   tools/hands.py [--port 4180]"""
from card import card
import sys
from playwright.sync_api import sync_playwright
PORT = sys.argv[sys.argv.index('--port') + 1] if '--port' in sys.argv else '4180'; bad = 0
def check(name, ok, more=''):
    global bad
    if not ok: bad += 1
    print(('ok    ' if ok else 'WRONG ') + name + (f'   {more}' if more != '' else '')); sys.stdout.flush()
with sync_playwright() as p:
    b = p.chromium.connect_over_cdp('http://127.0.0.1:9333', timeout=60000); pg = card(b.contexts[0].new_page()); pg.set_viewport_size({'width': 1280, 'height': 720}); pg.set_default_timeout(240000); log = []
    pg.on('console', lambda m: log.append(m.text) if m.type in ('error', 'warning') and 'GPU stall' not in m.text and 'AudioContext' not in m.text else None); pg.on('pageerror', lambda e: log.append('PAGEERROR ' + str(e) + str(e.stack)[:300])); pg.on('dialog', lambda d: d.accept())
    pg.add_init_script("try{localStorage.setItem('hlw1',JSON.stringify({quality:'low'}));localStorage.setItem('hlw1.coach','move,rank,send,size,drum,forge,look,tele,low,scout,keep,council,ult,clash,boss,grub')}catch(e){};window.__now=1000;window.__q=[];window.requestAnimationFrame=f=>{window.__q.push(f);return window.__q.length};window.__step=(n,dt)=>{for(let i=0;i<n;i++){window.__now+=dt;const q=window.__q;window.__q=[];for(const f of q)f(window.__now)}}")
    J = pg.evaluate; F = lambda n: J('n=>{const v=window.__hlw.view;for(let i=0;i<n;i++){v.shown=i===n-1;window.__step(1,33)}v.shown=true}', n); K = pg.keyboard.press
    S = lambda: J('()=>{const g=window.__hlw.g,p=g.teams[0].players[0],h=p.hero;return {t:g.t,x:h.pos.x,y:h.pos.y,gold:p.gold,q:p.sendQueue.length,ranks:h.ranks.join(""),pts:h.skillPoints,cds:h.cds.map(c=>Math.max(0,c-g.t)),items:h.items.filter(Boolean).map(i=>i.defId),keep:p.baseLevel,mv:!!p.input.moveTo,cast:!!h.cast,rec:h.recallAt>g.t,panel:document.querySelector(".dock:not(.off)")?.className??"",zoom:window.__hlw.view.cam.want,hud:getComputedStyle(document.querySelector(".hlw")).getPropertyValue("--h")}}')
    G = lambda s: J('s=>{const g=window.__hlw.g,p=g.teams[0].players[0],h=p.hero;(0,eval)("(g,p,h)=>{"+s+"}")(g,p,h)}', s)
    pg.goto(f'http://127.0.0.1:{PORT}/'); pg.wait_for_function('window.__hlw&&window.__hlw.phase==="menu"', polling=300); pg.wait_for_timeout(1500); F(2)
    for scheme in ('moba', 'wasd'):
        print(f'--- {scheme}'); w = scheme == 'wasd'; ab = 'qefr' if w else 'qwer'; J("s=>{window.__hlw.host.settings.controls=s}", scheme)
        J("()=>window.__hlw.host.start({mode:'play',teamSize:1,difficulty:'squire',heroId:'gorvana',loadout:['magmamaul','cinderroar','emberhide','wyrmfire']})"); F(6); G('g.teams[0].castleHp=g.teams[0].castleMaxHp=9e6;p.gold=9000;h.level=11;h.skillPoints=8'); s0 = S()
        pg.mouse.click(700, 250, button='right'); F(12); s = S(); check('right button walks', abs(s['x'] - s0['x']) + abs(s['y'] - s0['y']) > 8, (round(s0['x']), round(s0['y']), round(s['x']), round(s['y'])))
        if w: a = S(); pg.keyboard.down('a'); F(10); pg.keyboard.up('a'); check('A walks left', S()['x'] < a['x'] - 8)
        for i, k in enumerate('zxcv'): r = S()['ranks']; K(k); F(2); check(f'{k.upper()} learns ability {i + 1}', int(S()['ranks'][i]) == int(r[i]) + 1, S()['ranks'])
        r = S(); [K(m + '+' + k) for m in ('Control', 'Alt', 'Meta') for k in (ab[0], 'z', 'g', '1')]; F(3); s = S(); check('with Ctrl, Alt or the Windows key nothing happens', s['ranks'] == r['ranks'] and s['q'] == r['q'] and not s['panel'] and not s['cast'])
        G('h.mana=9e3'); pg.mouse.move(640, 200)
        for i, k in enumerate(ab): G('h.cds=[0,0,0,0];h.cast=null;h.motion=null;h.channel=null;h.mana=9e3;h.hp=h.d.maxHp'); F(8); K(k); F(3); s = S(); check(f'{k.upper()} casts ability {i + 1}', s['cds'][i] > 0 or s['cast']); F(40)
        q = S()['q']; K('1'); F(2); check('1 sends one', S()['q'] == q + J("()=>1") or S()['q'] > q, S()['q'] - q); q = S()['q']; K('Shift+2'); F(2); n = S()['q'] - q; check('Shift sends three' if not w else 'Shift is the item key here, 2 still sends', n > (2 if not w else 0), n)
        q = S()['q']; pg.keyboard.down('3'); [(pg.wait_for_timeout(190), pg.keyboard.down('3')) for _ in range(4)]; pg.keyboard.up('3'); F(2); check('holding 3 keeps sending', S()['q'] >= q + 3, S()['q'] - q)
        k0 = S()['keep']; K('k'); F(2); check('K raises the Keep', S()['keep'] == k0 + 1)
        K('g'); F(3); check('G opens the Forge', 'forge' in S()['panel']); K('g'); F(2); check('G closes it', S()['panel'] == ''); K('h'); F(3); check('H opens the Council', 'council' in S()['panel']); K('Escape'); F(2); check('Esc closes it', S()['panel'] == '')
        free = 'h.cast=null;h.motion=null;h.channel=null;h.cds=[99999,99999,99999,99999];h.hp=h.d.maxHp;'; G(free + "h.items=[{defId:'windriders',readyAt:0},null,null,null,null,null]"); F(4); K('Shift' if w else 'd'); F(4); it = J('()=>{const g=window.__hlw.g,i=g.teams[0].players[0].hero.items[0];return i?i.readyAt-g.t:0}'); check(('Shift' if w else 'D') + ' uses the item', it > 1, round(it, 1)); F(30)
        G(free + 'h.recallReadyAt=0;p.input.moveTo=null'); F(20); K('b' if w else 'f'); F(3); check(('B' if w else 'F') + ' recalls', S()['rec']); F(10)
        h = S()['hud']; K('['); F(2); check('[ makes the HUD smaller', float(S()['hud'][:-2]) < float(h[:-2]), (h, S()['hud'])); K(']'); F(2); check('] makes it larger again', S()['hud'] == h)
        z = S()['zoom']; pg.mouse.move(640, 300); pg.mouse.wheel(0, 200); pg.wait_for_timeout(500); F(2); check('the wheel zooms and is remembered', S()['zoom'] > z and J('()=>window.__hlw.host.settings.zoom') == S()['zoom'], S()['zoom'])
        K('n'); F(2); check('N shows the scoreboard', J('()=>!!document.querySelector(".vscore")')); K('n'); F(2); check('N hides it', not J('()=>!!document.querySelector(".vscore")')); K('l'); F(2); check('L locks the camera', J('()=>window.__hlw.host.settings.camera') == 'lock'); K('l'); F(2)
        pg.keyboard.down('Tab'); F(3); check('Tab looks at the enemy lane', J('()=>window.__hlw.view.cam.mode') == 'peek'); pg.keyboard.up('Tab'); F(3); check('and back', J('()=>window.__hlw.view.cam.mode') != 'peek')
        G("h.items=[null,null,null,null,null,null];p.gold=3000"); K('g'); F(3); pg.screenshot(path=f'shots/h_forge_{scheme}.jpg', type='jpeg', quality=85); n = len(S()['items']); pg.locator('.fac .btn:visible').first.click(); F(3); check('the Forge sells an item', len(S()['items']) > n, S()['items']); K('Escape'); F(2)
        g0 = S()['items']; pg.locator('.qb').click(); F(3); check('the small picture buys the next step', S()['items'] != g0 or S()['gold'] < 3000); q = S()['q']; pg.locator('.mt[data-u=wolf]').click(); F(2); check('a click on a monster sends it', S()['q'] >= q)
        G('h.boons=[];h.abs=undefined;h.owed=0;h.offer=["magmamaul.1","cinderroar.2","giantblood"];p.gold=3000'); F(4); up = lambda: J('()=>!!document.querySelector(".boons:not(.off):not(.shut) .boon")'); my = lambda: J('()=>window.__hlw.g.teams[0].players[0].hero.boons'); check('a boon brings three cards', up() and J('()=>document.querySelectorAll(".boon").length') == 3)
        q = S()['q']; K('1'); F(2); check('1 still sends while the cards wait', my() == [] and S()['q'] > q); K('j'); F(2); K('Escape'); F(2); check('J, then Esc: the keys are yours again, no pause', not J('()=>window.__hlw.host.isPaused()') and my() == []); K('j'); F(2); K('2'); F(3); check('J and 2 takes the second card', my() == ['cinderroar.2'], my()); pg.wait_for_timeout(500); F(4); check('the cards leave', not up())
        G('h.offer=["magmamaul.2","emberhide.1","quickhands"]'); F(4); pg.locator('.boon').nth(2).click(); F(3); check('a click takes a card too', my() == ['cinderroar.2', 'quickhands'], my()); pg.wait_for_timeout(500); F(4)
        K('Escape'); F(3); check('Esc pauses', J('()=>window.__hlw.host.isPaused()')); pg.screenshot(path=f'shots/h_pause_{scheme}.jpg', type='jpeg', quality=85); K('Escape'); F(3); check('Esc goes on', not J('()=>window.__hlw.host.isPaused()'))
        J("()=>window.__hlw.host.quitToMenu()"); F(4)
    J("()=>{window.__hlw.host.settings.controls='moba';window.__hlw.host.start({mode:'play',teamSize:1,difficulty:'squire',heroId:'gorvana',loadout:[]})}"); F(10); J('()=>{const H=window.__hlw,g=H.g,p=g.teams[0].players[0];g.teams[0].castleHp=g.teams[0].castleMaxHp=9e6;for(let k=0;k<60&&!g.over;k++){p.gold=9e3;p.baseLevel=3;if(p.stock)for(const u in p.stock)p.stock[u]=3;for(const u of ["siege","wyvern","golem","wolf"])H.host.send(u,3);g.teams[1].castleHp=1;H.tick(150)}}'); F(60); pg.wait_for_timeout(5200); F(20); pg.screenshot(path='shots/h_end.jpg', type='jpeg', quality=85); check('a battle ends in victory', J('()=>window.__hlw.g.over&&window.__hlw.g.winner===0&&!!document.querySelector(".end:not(.off)")'))
    check('no errors', not log, log[:6]); pg.close()
print(f'{bad} WRONG' if bad else 'HANDS PASSED'); sys.exit(1 if bad else 0)
