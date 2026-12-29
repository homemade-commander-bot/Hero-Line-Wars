// Renderer, lights, environment light, shadows, HDR post (bloom, grade, vignette). Shared by the game and the model viewer.
import * as THREE from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { shared } from './actors';
import { lamps } from './lamps';
import { daylight } from './lite';
import { Shade } from './shade';

export interface Look { sun: number; sunI: number; sunDir: [number, number, number]; sky: number; ground: number; ambI: number; envI: number; fog: number; fogD: number; exposure: number; bloom: number; lift: [number, number, number]; gain: [number, number, number]; sat: number; vig: number; rim: number }
export const LOOKS: Record<string, Look> = {
  dawn: { sun: 0xffdcae, sunI: 4.2, sunDir: [-0.52, 1.0, 0.42], sky: 0x8fb4ff, ground: 0x6a4a3a, ambI: 0.95, envI: 0.75, fog: 0x2a3350, fogD: 0.004, exposure: 1.0, bloom: 0.55, lift: [0.0, 0.004, 0.018], gain: [1.03, 1.0, 0.97], sat: 1.12, vig: 0.32, rim: 0x9fb8ff },
  // the Vale (blended by world/mood.ts): golden dawn left, violet dusk right, blood moon while the Clash is on, deep twilight late
  valeDawn: { sun: 0xffcf94, sunI: 5.4, sunDir: [-0.62, 1.0, 0.36], sky: 0x86a6ea, ground: 0x5a4634, ambI: 0.62, envI: 0.55, fog: 0x2b3650, fogD: 0.0035, exposure: 1.0, bloom: 0.6, lift: [0.004, 0.004, 0.02], gain: [1.05, 1.0, 0.95], sat: 1.12, vig: 0.34, rim: 0xa9c0ff },
  valeDusk: { sun: 0xffc6a6, sunI: 5.6, sunDir: [0.62, 1.0, 0.36], sky: 0x8a8fc4, ground: 0x4c3a3c, ambI: 0.9, envI: 0.58, fog: 0x231c32, fogD: 0.0035, exposure: 1.04, bloom: 0.62, lift: [0.008, 0.001, 0.018], gain: [1.02, 0.985, 1.0], sat: 1.04, vig: 0.36, rim: 0xb8a4ff },
  valeClash: { sun: 0xffc09a, sunI: 4.4, sunDir: [-0.25, 1.0, 0.62], sky: 0x7a5a90, ground: 0x7a3420, ambI: 0.62, envI: 0.5, fog: 0x1e0a14, fogD: 0.006, exposure: 1.0, bloom: 0.62, lift: [0.012, 0.0, 0.01], gain: [1.04, 0.97, 0.95], sat: 1.12, vig: 0.56, rim: 0xffb49a }, // firelight on the fighters, dusk on everything else
  valeStage: { sun: 0xffe4c4, sunI: 5.0, sunDir: [-0.58, 0.95, 0.72], sky: 0x8ea6e0, ground: 0x4a3a34, ambI: 0.72, envI: 0.6, fog: 0x140e1c, fogD: 0.017, exposure: 1.0, bloom: 0.55, lift: [0.004, 0.003, 0.014], gain: [1.02, 1.0, 0.98], sat: 1.1, vig: 0.5, rim: 0xa9c0ff }, // the champion's own light while you choose: true colours, a dark hall behind
  // the same place under other skies. The sun stays where it is, because the light picture has its shadows painted into the road
  moonDawn: { sun: 0xa6c8ff, sunI: 3.7, sunDir: [-0.62, 1.0, 0.36], sky: 0x4470c4, ground: 0x2c2c40, ambI: 0.66, envI: 0.5, fog: 0x101a34, fogD: 0.0035, exposure: 1.1, bloom: 0.85, lift: [0.002, 0.008, 0.026], gain: [0.96, 1.0, 1.05], sat: 1.12, vig: 0.42, rim: 0xa6bcff },
  moonDusk: { sun: 0xb8bcff, sunI: 3.8, sunDir: [0.62, 1.0, 0.36], sky: 0x5a5cba, ground: 0x322c42, ambI: 0.78, envI: 0.54, fog: 0x15132c, fogD: 0.0035, exposure: 1.14, bloom: 0.86, lift: [0.006, 0.005, 0.022], gain: [0.985, 0.985, 1.04], sat: 1.05, vig: 0.42, rim: 0xbca8ff },
  stormDawn: { sun: 0xc4d4e8, sunI: 2.7, sunDir: [-0.62, 1.0, 0.36], sky: 0x7f95b8, ground: 0x3e4246, ambI: 1.0, envI: 0.64, fog: 0x232c38, fogD: 0.0075, exposure: 1.1, bloom: 0.66, lift: [0.004, 0.009, 0.02], gain: [0.97, 1.0, 1.04], sat: 1.0, vig: 0.42, rim: 0xb4ccea },
  stormDusk: { sun: 0xd0c4dc, sunI: 2.7, sunDir: [0.62, 1.0, 0.36], sky: 0x8682a8, ground: 0x3e383e, ambI: 1.04, envI: 0.64, fog: 0x272432, fogD: 0.0075, exposure: 1.12, bloom: 0.66, lift: [0.008, 0.005, 0.02], gain: [0.99, 0.985, 1.03], sat: 0.98, vig: 0.42, rim: 0xc4b8ea },
  snowDawn: { sun: 0xffe9cc, sunI: 3.9, sunDir: [-0.62, 1.0, 0.36], sky: 0x9cbcf0, ground: 0x6a7288, ambI: 0.72, envI: 0.56, fog: 0x4a5a76, fogD: 0.0055, exposure: 0.96, bloom: 0.55, lift: [0.006, 0.01, 0.024], gain: [1.0, 1.0, 1.03], sat: 1.08, vig: 0.34, rim: 0xcadcff },
  snowDusk: { sun: 0xf6d2d4, sunI: 3.8, sunDir: [0.62, 1.0, 0.36], sky: 0xa09cd6, ground: 0x625a70, ambI: 0.78, envI: 0.56, fog: 0x3e3854, fogD: 0.0055, exposure: 0.98, bloom: 0.56, lift: [0.01, 0.004, 0.022], gain: [1.01, 0.99, 1.03], sat: 1.04, vig: 0.36, rim: 0xd0c4ff },
  valeNight: { sun: 0x9fb4ff, sunI: 2.5, sunDir: [-0.3, 1.0, 0.45], sky: 0x4a52b8, ground: 0x33233a, ambI: 0.6, envI: 0.4, fog: 0x0f1128, fogD: 0.007, exposure: 1.0, bloom: 0.95, lift: [0.006, 0.004, 0.034], gain: [0.96, 0.98, 1.06], sat: 1.06, vig: 0.46, rim: 0xa6b4ff },
};
const VS = 'varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }';
const mat = (fs: string, u: any) => new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: 'varying vec2 v;\n' + fs, uniforms: u, depthTest: false, depthWrite: false, toneMapped: false });

/** a filtered sky is the picture of a render target: only the target gives its memory back */
export const forgetEnv = (t: THREE.Texture) => { (t.userData.of as THREE.WebGLRenderTarget | undefined)?.dispose(); t.dispose(); };

export class Stage {
  r: THREE.WebGLRenderer; scene = new THREE.Scene(); cam: THREE.PerspectiveCamera; sun: THREE.DirectionalLight; hemi: THREE.HemisphereLight; look: Look = LOOKS.dawn;
  rt!: THREE.WebGLRenderTarget; mips: THREE.WebGLRenderTarget[] = []; q = new FullScreenQuad(); w = 1; h = 1; samples = 4; dpr = 1; bloomOn = true; grade: 0 | 1 | 2 = 2; shade: Shade; reach = 30;
  fx = { flash: new THREE.Vector4(1, 1, 1, 0), aberr: 0, desat: 0, dark: 0, tint: new THREE.Vector4(1, 0, 0, 0) };
  private down = mat(`uniform sampler2D t; uniform vec2 px; uniform float th; void main(){ vec3 c=vec3(0.); float w=0.; for(int i=0;i<4;i++){ vec2 o=vec2(i<2?-1.:1.,(i==0||i==2)?-1.:1.); vec3 s=texture2D(t,v+o*px).rgb; s=min(max(vec3(0.),s),vec3(24.)); float l=max(s.r,max(s.g,s.b)); float k=1./(1.+l); if(th>0.) s*=smoothstep(th,th*2.4,l); c+=s*k; w+=k; } vec3 m=min(max(vec3(0.),texture2D(t,v).rgb),vec3(24.)); float l=max(m.r,max(m.g,m.b)); float k=1.5/(1.+l); if(th>0.) m*=smoothstep(th,th*2.4,l); gl_FragColor=vec4((c+m*k)/(w+k),1.); }`, { t: { value: null }, px: { value: new THREE.Vector2() }, th: { value: 0 } });
  private up = mat(`uniform sampler2D t; uniform vec2 px; uniform float a; void main(){ vec3 c=texture2D(t,v).rgb*4.; c+=(texture2D(t,v+vec2(px.x,0.)).rgb+texture2D(t,v-vec2(px.x,0.)).rgb+texture2D(t,v+vec2(0.,px.y)).rgb+texture2D(t,v-vec2(0.,px.y)).rgb)*2.; c+=texture2D(t,v+px).rgb+texture2D(t,v-px).rgb+texture2D(t,v+vec2(px.x,-px.y)).rgb+texture2D(t,v+vec2(-px.x,px.y)).rgb; gl_FragColor=vec4(c/16.*a,1.); }`, { t: { value: null }, px: { value: new THREE.Vector2() }, a: { value: 1 } });
  private comp = mat(/* glsl */`uniform sampler2D t,b; uniform float ex,bl,sat,vig,ab,des,dark,tm,aa,shp; uniform vec3 lift,gain; uniform vec4 flash,tint; uniform vec2 px; uniform float eye;
#ifdef PLAIN
    // the light picture: the same grading with one read and no powers. The fraction follows the film curve and the screen gamma below to a fifth of a percent
    void main(){ vec3 c=min(max(vec3(0.),eye>.5?texture2D(t,v).rgb:texelFetch(t,ivec2(gl_FragCoord.xy),0).rgb),vec3(60.))*ex; c=(c*(23.52*c+11.81)+.07)/(c*(23.53*c+14.09)+5.08); c=c*gain+lift*(1.-c); c=mix(vec3(dot(c,vec3(.299,.587,.114))),c,sat*(1.-des)); vec2 d=(v-.5)*vec2(1.17,1.3); float q=dot(d,d); c*=(1.-vig*clamp(q*1.45-.12,0.,1.))*(1.-dark); c=mix(c,c*tint.rgb*1.4+tint.rgb*.08,tint.a*clamp(q*2.3-.1,0.,1.)); gl_FragColor=vec4(mix(c,flash.rgb,flash.a),1.); }
#else
    vec3 aces(vec3 x){ x*=.62; mat3 m1=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777),m2=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602); vec3 v=m1*x; vec3 a=v*(v+.0245786)-.000090537,q=v*(.983729*v+.4329510)+.238081; return clamp(m2*(a/q),0.,1.); }
    // edges smoothed after the fact, for cards that cannot afford several samples a pixel: where neighbours differ strongly, find the direction of the edge and blend along it. Textures stay as they are.
    // Values are bounded first, or one bright pixel would win every average; brightness is compared the way eyes do
    float edge=0.; vec3 B(vec2 p){ vec3 c=min(max(vec3(0.),texture2D(t,p).rgb),vec3(60.)); return c/(1.+max(c.r,max(c.g,c.b))); } float L(vec3 c){ return sqrt(dot(c,vec3(.299,.587,.114))); }
    vec3 smoothed(vec2 p){ vec3 m=B(p); float a=L(B(p-px)),b2=L(B(p+vec2(px.x,-px.y))),c2=L(B(p+vec2(-px.x,px.y))),e=L(B(p+px)),l=L(m),lo=min(l,min(min(a,b2),min(c2,e))),hi=max(l,max(max(a,b2),max(c2,e))),k0=max(.045,hi*.16); vec3 r=m; edge=smoothstep(k0,k0*2.,hi-lo);
      if(edge>0.){ vec2 d=vec2((c2+e)-(a+b2),(a+c2)-(b2+e)); float k=1./(min(abs(d.x),abs(d.y))+max((a+b2+c2+e)*.03125,.0078125)); d=clamp(d*k,-6.,6.)*px; vec3 r1=.5*(B(p-d*.16667)+B(p+d*.16667)),r2=r1*.5+.25*(B(p-d*.5)+B(p+d*.5)); float q=L(r2); r=mix(m,q<lo||q>hi?r1:r2,edge); }
      return r/max(1e-3,1.-max(r.r,max(r.g,r.b))); }
    void main(){ vec2 d=v-.5; vec3 c; if(ab>.0005){ c=vec3(texture2D(t,v+d*ab).r,texture2D(t,v).g,texture2D(t,v-d*ab).b); } else c=aa>.5?smoothed(v):texture2D(t,v).rgb; c=min(max(vec3(0.),c),vec3(60.));
      vec3 n=texture2D(t,v+vec2(px.x,0.)).rgb+texture2D(t,v-vec2(px.x,0.)).rgb+texture2D(t,v+vec2(0.,px.y)).rgb+texture2D(t,v-vec2(0.,px.y)).rgb; n=max(vec3(0.),n); vec3 sh=c-n*.25; c=max(vec3(0.),c+clamp(sh,-.12-.1*shp,.12+.1*shp)*(.45+shp)*(1.-.45*edge));
      c+=max(vec3(0.),texture2D(b,v).rgb)*bl; c*=ex; c=aces(c*1.65); c=pow(c,vec3(1./2.2)); c=c*gain+lift*(1.-c); float l=dot(c,vec3(.299,.587,.114)); c=mix(vec3(l),c,sat*(1.-des)); c=mix(c,smoothstep(0.,1.,c),.22);
      float vg=1.-vig*smoothstep(.28,.95,length(d*vec2(1.15,1.25))); c*=vg*(1.-dark); c=mix(c,c*tint.rgb*1.4+tint.rgb*.08,tint.a*smoothstep(.2,.75,length(d*vec2(1.2,1.4)))); c=mix(c,flash.rgb,flash.a); c+=(fract(sin(dot(gl_FragCoord.xy+tm,vec2(12.9898,78.233)))*43758.5453)-.5)/255.; gl_FragColor=vec4(c,1.); }
#endif`,
    { t: { value: null }, b: { value: null }, ex: { value: 1 }, bl: { value: 1 }, sat: { value: 1 }, vig: { value: 0.3 }, ab: { value: 0 }, des: { value: 0 }, dark: { value: 0 }, tm: { value: 0 }, aa: { value: 0 }, shp: { value: 0 }, lift: { value: new THREE.Vector3() }, gain: { value: new THREE.Vector3(1, 1, 1) }, flash: { value: this.fx.flash }, tint: { value: this.fx.tint }, px: { value: new THREE.Vector2() }, eye: { value: 0 } });

  constructor(canvas: HTMLCanvasElement, o: { samples?: number; shadow?: [number, number] | null; preserve?: boolean; grade?: 0 | 1 | 2 } = {}) {
    const r = this.r = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', preserveDrawingBuffer: !!o.preserve, stencil: false });
    r.outputColorSpace = THREE.LinearSRGBColorSpace; r.toneMapping = THREE.NoToneMapping; r.shadowMap.enabled = o.shadow !== null; r.shadowMap.type = THREE.PCFShadowMap; r.autoClear = false; this.samples = o.samples ?? 4; this.grade = o.grade ?? 2; this.bloomOn = this.grade > 0; if (!this.grade) this.comp.defines.PLAIN = 1;
    this.cam = new THREE.PerspectiveCamera(34, 1, 1, 260); this.scene.fog = new THREE.FogExp2(0, 0);
    this.sun = new THREE.DirectionalLight(0xffffff, 3); this.sun.castShadow = o.shadow !== null; this.shade = new Shade(r, this.sun, ...(o.shadow ?? [16, 16] as [number, number])); this.scene.add(this.sun, this.sun.target);
    this.hemi = new THREE.HemisphereLight(0xffffff, 0x444444, 1); this.scene.add(this.hemi); this.setLook(this.look);
  }
  private envFor = '';
  setLook(l: Look) {
    this.look = l; this.sun.color.set(l.sun); this.sun.intensity = l.sunI; this.hemi.color.set(l.sky); this.hemi.groundColor.set(l.ground); this.hemi.intensity = l.ambI; (this.scene.fog as THREE.FogExp2).color.set(l.fog); (this.scene.fog as THREE.FogExp2).density = l.fogD; this.r.setClearColor(l.fog, 1);
    shared.uRim.value.set(l.rim).multiplyScalar(1.15); shared.uKeyDir.value.set(...l.sunDir).normalize(); const u = this.comp.uniforms; u.lift.value.set(...l.lift); u.gain.value.set(...l.gain); u.sat.value = l.sat; u.vig.value = l.vig;
    const key = [l.sun, l.sky, l.ground].join(); if (key !== this.envFor && this.grade === 2) { this.envFor = key; this.buildEnv(l); } /* the lighter pictures know the sky as two colours, see lite.ts */ this.scene.environmentIntensity = l.envI;
  }
  private buildEnv(l: Look) { // small painted sky used for reflections and soft ambient
    const s = new THREE.Scene(), g = new THREE.SphereGeometry(10, 32, 20), d = new THREE.Vector3(...l.sunDir).normalize();
    s.add(new THREE.Mesh(g, new THREE.ShaderMaterial({ side: THREE.BackSide, uniforms: { a: { value: new THREE.Color(l.sky) }, b: { value: new THREE.Color(l.ground) }, c: { value: new THREE.Color(l.sun) }, d: { value: d } }, vertexShader: 'varying vec3 p; void main(){ p=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: 'varying vec3 p; uniform vec3 a,b,c,d; void main(){ vec3 n=normalize(p); float y=n.y; vec3 col=mix(mix(c*.9+a*.3,a*1.1,smoothstep(0.,.7,y)),b*.55,smoothstep(.04,-.25,y)); col+=c*pow(max(dot(n,d),0.),90.)*30.; col+=c*pow(max(dot(n,d),0.),6.)*.9; col+=a*pow(max(dot(n,normalize(vec3(-d.x,.35,-d.z))),0.),14.)*2.2; col*=.85+.3*step(.0,sin(atan(n.x,n.z)*5.)*sin(y*6.)); gl_FragColor=vec4(col,1.); }' })));
    const p = new THREE.PMREMGenerator(this.r), old = this.scene.environment, rt = p.fromScene(s, 0.02); this.scene.environment = rt.texture; rt.texture.userData.of = rt; if (old) forgetEnv(old); p.dispose(); g.dispose();
  }
  /** how far from the middle of the picture shadows are drawn, in metres */
  focus(_x: number, _z: number, r: number) { this.reach = r; }
  private aimSun(cam: THREE.PerspectiveCamera) { const d = shared.uKeyDir.value; if (this.sun.castShadow) this.shade.aim(cam, d, this.reach); else { this.sun.position.copy(d).multiplyScalar(40); this.sun.target.position.set(0, 0, 0); this.sun.updateMatrixWorld(); this.sun.target.updateMatrixWorld(); } }
  /** 0 at full resolution; the smaller the picture that gets stretched, the more its detail is brought out */
  set crisp(v: number) { this.comp.uniforms.shp.value = v; }
  /** several samples a pixel (0, 2 or 4). Without them the last pass smooths the edges */
  multi(n: number) { if (n === this.samples) return; this.samples = n; this.w = 0; }
  resize(w: number, h: number, dpr = 1) {
    this.dpr = dpr; this.r.setPixelRatio(1); const W = Math.max(2, Math.round(w * dpr)), H = Math.max(2, Math.round(h * dpr)); if (W === this.w && H === this.h && this.rt) return; this.w = W; this.h = H; this.r.setSize(W, H, false); this.cam.aspect = W / H; this.cam.updateProjectionMatrix();
    this.rt?.dispose(); this.mips.forEach(m => m.dispose()); this.rt = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: this.samples, stencilBuffer: false, resolveDepthBuffer: false }); /* nobody reads its depth afterwards */ this.mips = []; let a = W >> 1, b = H >> 1; for (let i = 0; i < (this.bloomOn ? 6 : 0) && a > 6 && b > 6; i++) { this.mips.push(new THREE.WebGLRenderTarget(a, b, { type: THREE.HalfFloatType, depthBuffer: false })); a >>= 1; b >>= 1; }
  }
  private pass(m: THREE.ShaderMaterial, to: THREE.WebGLRenderTarget | null) { this.q.material = m; this.r.setRenderTarget(to); this.q.render(this.r); }
  /** nothing broken may reach the final picture: one bad number here would blacken the whole screen */
  private sane() { const f = this.fx, F = (x: number, d: number, m = 1) => (x >= -m && x <= m ? x : d); f.aberr = F(f.aberr, 0); f.desat = F(f.desat, 0); f.dark = F(f.dark, 0); for (const v of [f.flash, f.tint]) if (!(v.w >= 0 && v.w <= 1 && Math.abs(v.x) + Math.abs(v.y) + Math.abs(v.z) < 99)) v.set(1, 1, 1, 0); }
  private eye: THREE.WebGLRenderTarget | null = null; private eyeBuf = new Uint8Array(16 * 9 * 4);
  private small() { const e = this.eye ??= new THREE.WebGLRenderTarget(16, 9, { depthBuffer: false }), look = this.comp.uniforms.eye; look.value = 1; this.pass(this.comp, e); look.value = 0; return e; }
  /** how bright the finished picture is, 0..255. 0 = the screen is black. For the tests: reading pixels back stops the page until the card has caught up */
  async light(): Promise<number> { const e = this.small(); this.r.setRenderTarget(null); await this.r.readRenderTargetPixelsAsync(e, 0, 0, 16, 9, this.eyeBuf); let s = 0; for (let i = 0; i < this.eyeBuf.length; i += 4) s += Math.max(this.eyeBuf[i], this.eyeBuf[i + 1], this.eyeBuf[i + 2]); return s / 144; }
  private one: THREE.WebGLRenderTarget | null = null; private asked: WebGLQuery | null = null; private lum = mat('uniform sampler2D t; uniform float k; void main(){ float s=0.; for(int y=0;y<9;y++) for(int x=0;x<16;x++){ vec3 c=texelFetch(t,ivec2(x,y),0).rgb; s+=max(c.r,max(c.g,c.b)); } if(s<k*144.) discard; gl_FragColor=vec4(1.); }', { t: { value: null }, k: { value: 0 } });
  /** is the finished picture at least this bright (0..255)? Nothing is read back, so nobody waits: the picture is boiled down to one pixel, that pixel is only drawn if it is bright enough, and an occlusion query tells later whether it was */
  ask(min: number) { const gl = this.r.getContext() as WebGL2RenderingContext, q = this.asked ? null : gl.createQuery(); if (!q) return; this.lum.uniforms.t.value = this.small().texture; this.lum.uniforms.k.value = min / 255; this.one ??= new THREE.WebGLRenderTarget(1, 1, { depthBuffer: false }); this.r.setRenderTarget(this.one); gl.beginQuery(gl.ANY_SAMPLES_PASSED, q); this.pass(this.lum, this.one); gl.endQuery(gl.ANY_SAMPLES_PASSED); this.r.setRenderTarget(null); this.asked = q; }
  /** the answer to ask(), null while it is on its way */
  answer(): boolean | null { const gl = this.r.getContext() as WebGL2RenderingContext, q = this.asked; if (!q || !gl.getQueryParameter(q, gl.QUERY_RESULT_AVAILABLE)) return null; const yes = !!gl.getQueryParameter(q, gl.QUERY_RESULT); gl.deleteQuery(q); this.asked = null; return yes; }
  /** every shader program is started before the first one is waited for: a driver that can works on them side by side, and Windows then needs a fraction of the time */
  private begin() { const out: [THREE.Mesh, THREE.Material][] = []; this.scene.traverse(o => { const m = o as THREE.Mesh; if (m.isMesh && !m.layers.test(this.cam.layers)) { out.push([m, m.material as THREE.Material]); (m as { material?: THREE.Material }).material = undefined; } }); /* shadow twins are never drawn with a material of their own */ try { daylight(this.sun, this.hemi, this.scene.environmentIntensity); this.r.setRenderTarget(this.rt); this.r.compile(this.scene, this.cam); } finally { for (const [m, k] of out) m.material = k; } }
  /** draw everything once, seen or not, on a tiny picture: every shader is compiled and every model uploaded before the match needs it */
  warm(extra: () => void = () => {}) {
    const S = this.scene, was: [THREE.Object3D, boolean, boolean][] = [], cnt: [any, number][] = []; S.traverse(o => { was.push([o, o.visible, o.frustumCulled]); }); for (const [o] of was) { o.visible = true; o.frustumCulled = false; const m = o as any; if (m.isMesh && m.geometry?.isInstancedBufferGeometry && m.geometry.instanceCount === 0) { cnt.push([m.geometry, 0]); m.geometry.instanceCount = 1; } if (m.isInstancedMesh && m.count === 0) { cnt.push([m, -1]); m.count = 1; } }
    const w = this.w, h = this.h, rt = this.rt, look = this.shade.onLook; look?.(null); this.shade.onLook = null; this.shade.stale(); this.rt = new THREE.WebGLRenderTarget(96, 54, { type: THREE.HalfFloatType, samples: this.samples, resolveDepthBuffer: false }); try { this.begin(); for (let i = 0; i < 2; i++) { this.render(0); extra(); } this.lum.uniforms.t.value = this.small().texture; this.pass(this.lum, this.one ??= new THREE.WebGLRenderTarget(1, 1, { depthBuffer: false })); this.r.setRenderTarget(null); } finally { this.shade.onLook = look; this.rt.dispose(); this.rt = rt; this.w = w; this.h = h; for (const [o, v, f] of was) { o.visible = v; o.frustumCulled = f; } for (const [m, n] of cnt) if (n) m.count = 0; else m.instanceCount = 0; }
  }
  render(time = 0, scene: THREE.Scene = this.scene, cam: THREE.Camera = this.cam) {
    this.sane(); const r = this.r, l = this.look; shared.uTime.value = time; if (scene === this.scene) { daylight(this.sun, this.hemi, this.scene.environmentIntensity); lamps.pack(cam); this.aimSun(cam as THREE.PerspectiveCamera); } r.setRenderTarget(this.rt); r.clear(); r.render(scene, cam);
    const d = this.down.uniforms, u = this.up.uniforms, c = this.comp.uniforms, m = this.mips; let bl = 0;
    if (this.bloomOn && m.length) {
      let src: THREE.WebGLRenderTarget = this.rt; for (let i = 0; i < m.length; i++) { d.t.value = src.texture; d.px.value.set(1 / src.width, 1 / src.height); d.th.value = i === 0 ? 0.95 : 0; this.pass(this.down, m[i]); src = m[i]; }
      this.up.blending = THREE.AdditiveBlending; this.up.transparent = true; for (let i = m.length - 1; i > 0; i--) { u.t.value = m[i].texture; u.px.value.set(1 / m[i].width, 1 / m[i].height); u.a.value = 0.85; this.pass(this.up, m[i - 1]); } bl = l.bloom; c.b.value = m[0].texture;
    }
    c.t.value = this.rt.texture; c.aa.value = this.samples ? 0 : 1; c.bl.value = bl; c.ex.value = l.exposure; c.ab.value = this.fx.aberr; c.des.value = this.fx.desat; c.dark.value = this.fx.dark; c.tm.value = time % 7; c.px.value.set(1 / this.w, 1 / this.h); this.pass(this.comp, null);
  }
}
