#!/usr/bin/env python3
"""The five-minute check before anything is shipped: does every layer of the picture still reach the screen, and does the game survive losing it?
  tools/smoke.py [--port 4180] [--q high|medium|low]   (SOFT=1 in front: as on a PC without a graphics card)     (npm run build first; exits 1 if anything is wrong)
Each layer is added alone and must make the raw picture brighter: particles, ground pictures, 3D shapes, ribbons, beams, bolts, props, champions, monsters."""
from card import card
import argparse, json, sys, time
from playwright.sync_api import sync_playwright
ap = argparse.ArgumentParser(); ap.add_argument('--port', type=int, default=4180); ap.add_argument('--q', default='high'); a = ap.parse_args()
LAYERS = r"""()=>{const H=window.__hlw;H.host.start({mode:'play',teamSize:1,difficulty:'squire',heroId:'thrainn',loadout:[]});H.view.shown=false;window.__step(4,33);H.view.shown=true;const V=H.view,fx=V.fx,h=V.heroes.get(0),r=V.stage.r,at=[h.vx+3,1.2,h.vz-4],up=[at[0]+3,2.2,at[2]];
const read=()=>{const rt=V.stage.rt,b=new Uint16Array(rt.width*rt.height*4);r.readRenderTargetPixels(rt,0,0,rt.width,rt.height,b);const f=x=>{const e=(x>>10)&31,m=x&1023;return e===31?NaN:(x&0x8000?-1:1)*(e?Math.pow(2,e-15)*(1+m/1024):m*Math.pow(2,-24))};const o=new Float32Array(rt.width*rt.height);let bad=0;for(let i=0;i<o.length;i++){const v=f(b[i*4])+f(b[i*4+1])+f(b[i*4+2]);if(v!==v)bad++;o[i]=v;}return [o,bad];};
const draw=()=>{V.time=50;V.frame(1e-4,1);return read();},out={};let bad=0;const W=()=>V.stage.rt.width,Hh=()=>V.stage.rt.height;let cx=0,cy=0;const look=p=>{const [a,b]=V.ov.project(p,V.stage.cam);cx=Math.round(a/V.ov.w*W());cy=Math.round((1-b/V.ov.h)*Hh());};
/* mean change per pixel inside a window round the thing that was added */const diff=(x,y)=>{const w=W(),h0=Hh(),R=Math.round(h0*.13);let s=0,n=0;for(let j=Math.max(0,cy-R);j<Math.min(h0,cy+R);j++)for(let i=Math.max(0,cx-R);i<Math.min(w,cx+R);i++){s+=Math.abs(x[j*w+i]-y[j*w+i]);n++;}return n?s/n*1000:0;};
const add={particles:()=>fx.burst({at,n:60,sprite:'glow',color:'#ffffff',vel:[.5,1],life:9,size:[.4,.8],fadeIn:0}),stretched:()=>fx.burst({at,n:40,sprite:'streak',color:'#ffffff',vel:[2,3],life:9,size:[.2,.4],stretch:.3,fadeIn:0}),decal:()=>fx.decal({type:'rune',at,r:2,life:9,fadeIn:0,color:'#ffffff'}),solid:()=>fx.solid({type:'orb',at,scale:[1,1,1],life:9,fadeIn:0,color:'#ffffff'}),beam:()=>fx.beam({from:at,to:up,width:.6,color:'#ffffff',life:9}),bolt:()=>fx.bolt({from:at,to:up,width:.6,color:'#ffffff',life:9}),light:()=>fx.light({at,color:'#ffffff',i:80,r:12,life:9}),prop:()=>fx.prop('p_shield',{at:[at[0],0,at[2]],scale:1.4,life:9}),flash:()=>{}};
for(const k in add){fx.clear();const [x,b0]=draw();look(at);add[k]();for(let i=0;i<3;i++)V.fx.update(.05,50,V.stage.cam);if(k==='flash'){delete out[k];continue;}const [y,b1]=draw();out[k]=+diff(x,y).toFixed(1);bad+=b0+b1;}
fx.clear();{const q=[];for(let i=0;i<4;i++){const [x]=draw();for(let j=0;j<3;j++)V.fx.update(.05,50,V.stage.cam);const [y]=draw();look(at);q.push(diff(x,y));look([h.vx,1,h.vz]);q.push(diff(x,y));}out.noise=+Math.max(...q).toFixed(1);}fx.clear();const [x]=draw();h.hidden=true;const [y]=draw();h.hidden=false;look([h.vx,1,h.vz]);out.champion=+diff(x,y).toFixed(1);const g=H.g;for(const id of ['goblin','ogre','golem'])H.host.send(id,1);out.invalid=bad;return out;}"""
bad = []
def ok(name, good, note=''):
    print(('  ok    ' if good else '  FAIL  ') + name + (f'   {note}' if note != '' else ''), flush=True)
    if not good: bad.append(name)
with sync_playwright() as p:
    b = p.chromium.connect_over_cdp('http://127.0.0.1:9333', timeout=60000); pg = card(b.contexts[0].new_page()); pg.set_default_timeout(400000); pg.set_viewport_size({'width': 640, 'height': 420}); log = []
    pg.on('console', lambda m: log.append(m.text[:300]) if m.type in ('error', 'warning') and 'GPU stall' not in m.text and 'AudioContext' not in m.text else None); pg.on('pageerror', lambda e: log.append('PAGEERROR ' + str(e)[:300]))
    pg.add_init_script("try{localStorage.setItem('hlw1',JSON.stringify({quality:'%s',barks:false}));localStorage.removeItem('hlw1.gfx')}catch(e){};window.__now=1000;window.__q=[];window.requestAnimationFrame=f=>{window.__q.push(f);return window.__q.length};window.__step=(n,dt)=>{for(let i=0;i<n;i++){window.__now+=dt;const q=window.__q;window.__q=[];for(const f of q)f(window.__now)}}".replace('%s', a.q))
    try:
        pg.goto(f'http://127.0.0.1:{a.port}/'); pg.wait_for_function('window.__hlw&&window.__hlw.phase==="menu"', timeout=400000, polling=300); ok('boots to the menu', True)
        r = pg.evaluate(LAYERS); inv = r.pop('invalid'); noise = r.pop('noise')
        for k, v in r.items(): ok(f'{k} reaches the picture', v > noise * 3 + 5, f'{v} against {noise} of its own restlessness')
        ok('no invalid pixels', inv == 0, inv)
        l = pg.evaluate("async()=>{window.__step(2,33);return window.__hlw.view.stage.light()}"); ok('picture is lit', 15 < l < 200, round(l, 1))
        ans = pg.evaluate("""async()=>{const S=window.__hlw.view.stage,o=[];for(const m of [2,250]){S.ask(m);let a=null;for(let i=0;i<400&&a===null;i++){await new Promise(r=>setTimeout(r,10));a=S.answer()}o.push(a)}return o}"""); ok('the black-screen watch sees light and dark', ans == [True, False], ans)
        ans = pg.evaluate("""async()=>{const H=window.__hlw,v=H.view,wait=t=>new Promise(r=>setTimeout(r,t));for(let i=0;i<80;i++){window.__step(1,33);await wait(4)}if(H.view!==v)return 'relit a healthy picture';for(const k of ['gain','lift'])Object.defineProperty(v.stage.comp.uniforms[k],'value',{get:()=>({x:0,y:0,z:0,fromArray(){},copy(){},set(){},lerp(){}}),set(){}});for(let i=0;i<400&&(H.view===v||H.holding);i++){window.__step(1,33);await wait(10)}return H.view!==v?'relit':'stayed black'}"""); ok('a black screen is noticed and relit', ans == 'relit', ans)
        pg.evaluate("()=>{window.__v=window.__hlw.view;window.__v.stage.r.getContext().getExtension('WEBGL_lose_context').loseContext()}"); pg.wait_for_function('window.__hlw.view!==window.__v&&!window.__hlw.holding', timeout=200000, polling=200)
        l = pg.evaluate("async()=>{window.__step(2,33);return window.__hlw.view.stage.light()}"); ok('comes back after the graphics context is lost', 15 < l < 200, round(l, 1))
    except Exception as e: ok('run finished', False, str(e)[:500])
    finally:
        ok('console is clean', not [x for x in log if 'Context Lost' not in x], list(dict.fromkeys(log))[:4] if log else ''); pg.close()
print('SMOKE', 'FAILED: ' + ', '.join(bad) if bad else 'PASSED'); sys.exit(1 if bad else 0)
