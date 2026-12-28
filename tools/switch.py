#!/usr/bin/env python3
"""Change the picture in the middle of a battle, by hand and by the Auto picture itself: the match must go on as if nothing had happened, nothing may leak, nothing may complain.
  tools/switch.py [--port 4180]"""
from card import card
import argparse, sys
from playwright.sync_api import sync_playwright
ap = argparse.ArgumentParser(); ap.add_argument('--port', type=int, default=4180); a = ap.parse_args(); bad = []
def ok(name, good, note=''):
    print(('ok    ' if good else 'FAIL  ') + name + (f'   {note}' if note != '' else ''), flush=True)
    if not good: bad.append(name)
STATE = "()=>{const H=window.__hlw,g=H.g,V=H.view;return {t:+g.t.toFixed(2),units:g.units.length,gold:Math.round(g.teams[0].players[0].gold),cam:[V.cam.fx,V.cam.fz].map(x=>+x.toFixed(1)),tier:H.pace.tier,soft:H.pace.soft,heroes:V.heroes.size,seen:V.units.size,q:H.host.settings.quality}}"
GO = "async n=>{for(let i=0;i<n;i++){window.__step(1,33);if(i%8===0)await new Promise(r=>setTimeout(r,1))}}"
WAIT = "async()=>{const t=performance.now();while((window.__hlw.holding||window.__hlw.view===window.__v)&&performance.now()-t<60000){window.__step(1,33);await new Promise(r=>setTimeout(r,20))}return window.__hlw.view!==window.__v}"
with sync_playwright() as p:
    b = p.chromium.connect_over_cdp('http://127.0.0.1:9333', timeout=60000); pg = card(b.contexts[0].new_page()); pg.set_default_timeout(300000); pg.set_viewport_size({'width': 640, 'height': 400}); log = []
    pg.on('console', lambda m: log.append(m.text[:300]) if m.type in ('error', 'warning') and not any(k in m.text for k in ('GPU stall', 'AudioContext', 'Context Lost', 'too many active WebGL')) else None); pg.on('pageerror', lambda e: log.append('PAGEERROR ' + str(e)[:300]))
    pg.add_init_script("(()=>{const P=WebGL2RenderingContext.prototype,f=P.getExtension;P.getExtension=function(n){return /timer_query/.test(n)?null:f.call(this,n)}})()") # this machine's own drawing time has nothing to do with the pretended one below
    pg.add_init_script("try{if(!sessionStorage.on){localStorage.clear();localStorage.setItem('hlw1',JSON.stringify({quality:'high',barks:false}));sessionStorage.on=1}}catch(e){};window.__now=1000;window.__q=[];window.requestAnimationFrame=f=>{window.__q.push(f);return window.__q.length};window.__step=(n,dt)=>{for(let i=0;i<n;i++){window.__now+=dt;const q=window.__q;window.__q=[];for(const f of q)f(window.__now)}}")
    try:
        pg.goto(f'http://127.0.0.1:{a.port}/'); pg.wait_for_function('window.__hlw&&window.__hlw.phase==="menu"', polling=300); pg.evaluate("()=>window.__hlw.host.start({mode:'play',teamSize:3,difficulty:'knight',heroId:'baldric',loadout:[]})")
        pg.evaluate("()=>{const H=window.__hlw;H.view.shown=false;for(let k=0;k<1200;k++){H.tick(3);for(const t of H.g.teams)t.castleHp=t.castleMaxHp*.8}H.view.shown=true}"); pg.evaluate(GO, 4)
        for q in ['low', 'medium', 'high', 'low', 'auto']:
            was = pg.evaluate(STATE); pg.evaluate("q=>{window.__v=window.__hlw.view;window.__hlw.host.settings.quality=q;window.__hlw.host.saveSettings()}", q); new = pg.evaluate(WAIT); pg.evaluate(GO, 6); now = pg.evaluate(STATE); l = pg.evaluate("()=>window.__hlw.view.stage.light()")
            ok(f"{was['q']} to {q}", new and 12 < l < 220 and now['heroes'] == was['heroes'] and now['seen'] > 0 and now['t'] >= was['t'] and abs(now['units'] - was['units']) < 12, {'light': round(l), 't': (was['t'], now['t']), 'units': (was['units'], now['units']), 'tier': now['tier']})
        # Auto on a PC that cannot keep up: the page is told every picture took a quarter of a second
        pg.evaluate("()=>{window.__v=window.__hlw.view;const t=window.__hlw.pace.tier;window.__t0=t}"); slow = pg.evaluate("async()=>{const H=window.__hlw,T=[H.pace.tier];for(let i=0;i<1500&&T[T.length-1]>0;i++){window.__step(1,250);await new Promise(r=>setTimeout(r,1));const t=H.pace.tier;if(t!==T[T.length-1])T.push(t)}while(H.holding)await new Promise(r=>setTimeout(r,20));return [T,JSON.parse(localStorage.getItem('hlw1.card')||'null'),H.pace.sharp]}"); pg.evaluate(GO, 6); l = pg.evaluate("()=>window.__hlw.view.stage.light()")
        ok('too slow for days: Auto steps down to the light picture and remembers it', slow[0][-1] == 0 and len(slow[0]) > 1 and slow[1] and slow[1]['tier'] == 0 and 12 < l < 220, slow)
        # the driver crashes in the middle of the battle, and the browser goes on with the processor
        pg.evaluate("()=>{window.__v=window.__hlw.view;window.__hlw.host.settings.quality='medium';window.__hlw.host.saveSettings()}"); pg.evaluate(WAIT); pg.evaluate("()=>{window.__v=window.__hlw.view;window.__card=null;window.__v.stage.r.getContext().getExtension('WEBGL_lose_context').loseContext()}"); new = pg.evaluate(WAIT); pg.evaluate(GO, 6); k = pg.evaluate("()=>window.__hlw.pace"); l = pg.evaluate("()=>window.__hlw.view.stage.light()"); ok('the graphics card is lost for good: the light picture takes over', new and k['soft'] and k['tier'] == 0 and 12 < l < 220, {'soft': k['soft'], 'tier': k['tier'], 'light': round(l)}); pg.evaluate("()=>{window.__card=undefined}")
        ctx = pg.evaluate("()=>{const i=window.__hlw.view.stage.r.info.memory;return [i.geometries,i.textures]}"); ok('the match still runs', pg.evaluate("()=>{const t=window.__hlw.g.t;window.__step(30,33);return window.__hlw.g.t>t}"), ctx)
        pg.evaluate("()=>{window.__hlw.host.settings.quality='auto';window.__hlw.host.saveSettings()}"); pg.reload(); pg.wait_for_function('window.__hlw&&window.__hlw.phase==="menu"', polling=300); k = pg.evaluate("()=>window.__hlw.pace"); ok('the next start begins there', k['tier'] == 0 and (k['known'] or {}).get('tier') == 0, k)
    except Exception as e: ok('run finished', False, str(e)[:600])
    finally: ok('console is clean', not log, list(dict.fromkeys(log))[:5] if log else ''); pg.close()
print('SWITCH', 'FAILED: ' + ', '.join(bad) if bad else 'PASSED'); sys.exit(1 if bad else 0)
