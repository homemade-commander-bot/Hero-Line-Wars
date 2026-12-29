// The two lanes: one quad each, wearing its own unique painting (lanebake.ts) plus fine grain, water, clouds and firelight.
import * as THREE from 'three';
import { drawnBySoftware } from '../soft';
import { passMat, runPass, target } from './bake';
import { env, plain, SNOW, surface } from './env';
import { LANE_CX, LANE_W, LANE_Z0, LANE_Z1, type LaneTex } from './lanebake';

export class Ground {
  mesh: THREE.Mesh; u: Record<string, { value: any }>;
  constructor(public lane: 0 | 1, tex: LaneTex, light: THREE.Texture, water: boolean) {
    const cx = LANE_CX[lane]; this.u = { uG0: { value: tex.albedo }, uG1: { value: tex.normal }, uLM: { value: light }, uOrg: { value: new THREE.Vector4(cx - LANE_W / 2, LANE_Z0, 1 / LANE_W, 1 / (LANE_Z1 - LANE_Z0)) }, uDetail: env.uDetail, uCharge: { value: new THREE.Vector4(0, 0, 0, 0) }, uGateCol: { value: new THREE.Color(1, 0.2, 0.1) } };
    const w = 9.45, g = new THREE.PlaneGeometry(w * 2, LANE_Z1 - LANE_Z0 - 0.4, 1, 1); g.rotateX(-Math.PI / 2); g.translate(cx, 0, (LANE_Z0 + LANE_Z1) / 2);
    this.mesh = new THREE.Mesh(g, surface('ground' + (water ? 'W' : ''), this.u, {
      fragHead: /* glsl */`uniform sampler2D uG0,uG1,uLM; uniform vec4 uOrg,uCharge; uniform vec3 uGateCol; uniform highp sampler2DArray uDetail; vec4 g1; vec4 lm; vec4 dt; float wat; float sn; vec2 edge=vec2(0.);`,
      color: /* glsl */`vec2 guv=(vW.xz-uOrg.xy)*uOrg.zw; vec4 g0=texture2D(uG0,guv); g1=texture2D(uG1,guv); lm=texture2D(uLM,guv); dt=texture(uDetail,vec3(vW.xz*.62,7.)); vec4 d2=texture(uDetail,vec3(vW.zx*1.9+.3,0.)); wat=smoothstep(.72-.2*uWet,.96-.24*uWet,g1.a); sn=0.;
        vec3 base=g0.rgb*g0.rgb; base*=mix(1.,.80+dt.r*.22+d2.r*.18,1.-wat); base*=1.-.34*uWet*(1.-wat);
        if(uSnow>.01){ float k=snowAt(vW.xz)+(g1.a-.5)*.09+(dt.r-.5)*.10,cold=uSnow*(1.-wat)*(1.-clamp(lm.r*1.9+lm.g+lm.b,0.,1.)); sn=cold*smoothstep(0.,.05,k); base*=1.-.42*cold*smoothstep(-.12,0.,k)*(1.-sn); base=mix(base,${SNOW}*(.93+.14*dt.r),sn);
#ifndef THRIFT
          edge=vec2(snowAt(vW.xz+vec2(.13,0.)),snowAt(vW.xz+vec2(0.,.13)))-snowAt(vW.xz); edge*=-7.*sn*(1.-smoothstep(.05,.24,k));
#endif
        } /* thawed where the torches stand, a wet seam where it ends, and thick enough to have a side in the light */ diffuseColor.rgb=base*(.30+.70*lm.a);`,
      rough: 'float roughnessFactor=clamp(mix(g1.b+(.5-dt.r)*.12*(1.-wat),.82,sn)*(1.-.5*uWet*(1.-sn)),.04,1.);',
      normal: /* glsl */`{ vec2 n=(g1.rg*2.-1.); n+=((dt.gb*2.-1.)*.16+(d2.gb*2.-1.)*.14)*(1.-wat);${water ? ' if(wat>.01){ vec2 q=vW.xz*.35; vec2 rp=texture2D(uNoise,q+uTime*vec2(.013,.02)).rg+texture2D(uNoise,q*1.7-uTime*vec2(.02,.011)).gr-1.; n=mix(n,rp*.10,wat); }' : ''} n=n*(1.-.84*sn)+edge; vec3 wn=normalize(vec3(n.x,1.,n.y)); normal=normalize((viewMatrix*vec4(wn,0.)).xyz); }`,
      ao: /* glsl */`{ float ga=mix(g0.a,1.,sn*.94),ao=ga*lm.a; reflectedLight.indirectDiffuse*=ao; reflectedLight.indirectSpecular*=mix(ao*ao,1.,wat*.8); reflectedLight.directDiffuse*=mix(.55,1.,smoothstep(.1,.8,ga)); reflectedLight.directSpecular*=mix(.5,1.,wat);
        vec3 fire=vec3(1.,.46,.14)*lm.r*2.6*uFlick.x*uTorch + vec3(.16,.75,.80)*lm.g*1.5*uFlick.y + uGateCol*lm.b*(1.1+uCharge.x*2.2+uCharge.y*9.);
        float lx=max(abs(vW.x)-8.8,0.); fire+=uLavaCol*exp(-lx*.62)*.55*uLavaI*(.8+.2*uFlick.z); reflectedLight.indirectDiffuse+=base*fire*mix(.5,1.,ga); }`,
    }));
    this.mesh.receiveShadow = true; this.mesh.matrixAutoUpdate = false; this.mesh.name = 'lane' + lane;
  }
}

/** The road of the light picture: one painting with the relief and the shadows of walls, trees and gate already in it, one read per pixel. rgb = colour in shade, a = how much sun reaches it */
export class PlainGround {
  mesh: THREE.Mesh; u = { uG: { value: null as any }, uCharge: { value: new THREE.Vector4(0, 0, 0, 0) }, uGateCol: { value: new THREE.Color(1, 0.2, 0.1) } };
  constructor(public lane: 0 | 1, private tex: LaneTex, private light: LightMap) {
    const cx = LANE_CX[lane], w = 9.45, L = LANE_Z1 - LANE_Z0 - 0.4, nx = 24, nz = 80, g = new THREE.PlaneGeometry(w * 2, L, nx, nz); g.rotateX(-Math.PI / 2); g.translate(cx, 0, (LANE_Z0 + LANE_Z1) / 2); const P = g.attributes.position, F = new Float32Array(P.count * 3), t: [number, number, number] = [0, 0, 0]; for (let i = 0; i < P.count; i++) { light.at(P.getX(i), P.getZ(i), t); F.set(t, i * 3); } g.setAttribute('aF', new THREE.BufferAttribute(F, 3));
    this.mesh = new THREE.Mesh(g, plain('ground', { ...this.u, uOrg: { value: new THREE.Vector4(cx - LANE_W / 2, LANE_Z0, 1 / LANE_W, 1 / (LANE_Z1 - LANE_Z0)) } }, /* glsl */`attribute vec3 aF; uniform vec4 uOrg,uCharge; uniform vec3 uGateCol; varying vec2 v; varying vec3 f;
      void main(){ v=(position.xz-uOrg.xy)*uOrg.zw; f=vec3(1.,.46,.14)*aF.r*2.6*uFlick.x*uTorch+vec3(.16,.75,.80)*aF.g*1.5*uFlick.y+uGateCol*aF.b*(1.1+uCharge.x*2.2+uCharge.y*9.)+uLavaCol*exp(-max(abs(position.x)-8.8,0.)*.62)*.5*uLavaI+uSkyC*1.05+lampAt(position,vec3(0.,1.,0.)); gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }`,
      `uniform sampler2D uG,uNoise; uniform vec3 uSunC; uniform float uSnow,uWet; varying vec2 v; varying vec3 f; void main(){ vec4 g=texture2D(uG,v); vec3 b=g.rgb*g.rgb*(1.-.3*uWet); if(uSnow>.01){ float k=texture2D(uNoise,v*vec2(1.02,2.24)).r*.6+texture2D(uNoise,v*vec2(5.29,11.6)+.4).g*.4-.66+.47*min(abs(v.x-.5)*2.,1.),c=uSnow*(1.-clamp((f.r-f.b)*.55,0.,1.)); b*=1.-.35*c*smoothstep(-.12,0.,k); b=mix(b,${SNOW}*.7,c*smoothstep(0.,.07,k)); } gl_FragColor=vec4(b*(uSunC*(g.a*1.68)+f),1.); }`)); this.mesh.matrixAutoUpdate = false; this.mesh.name = 'lane' + lane;
  }
  /** once everything stands: the scenery is laid flat along the rays of this lane's sun, and whatever it covers lies in shadow */
  settle(r: THREE.WebGLRenderer, casters: THREE.Mesh[], leaf: THREE.Texture | null, d: THREE.Vector3) {
    const W = LANE_W, H = LANE_Z1 - LANE_Z0, cx = LANE_CX[this.lane], cz = (LANE_Z0 + LANE_Z1) / 2, sx = d.x / d.y, sz = d.z / d.y, cam = new THREE.Camera(); cam.projectionMatrix.set(2 / W, -2 * sx / W, 0, -2 * cx / W, 0, -2 * sz / H, 2 / H, -2 * cz / H, 0, -1 / 40, 0, 0, 0, 0, 0, 1);
    const mask = target(512, Math.round(512 * H / W)), mk = (x: THREE.Texture | null, top = 99) => new THREE.ShaderMaterial({ side: THREE.DoubleSide, depthTest: false, depthWrite: false, uniforms: { t: { value: x } }, vertexShader: `${x ? 'attribute vec4 aU; varying vec2 u;' : ''} varying float y; void main(){ y=position.y; ${x ? 'u=aU.xy;' : ''} gl_Position=projectionMatrix*vec4(position,1.); }`, fragmentShader: `varying float y; ${x ? 'uniform sampler2D t; varying vec2 u;' : ''} void main(){ if(y<.12||y>${top.toFixed(1)}${x ? '||texture2D(t,u).a<.45' : ''}) discard; gl_FragColor=vec4(1.); }` }), hard = mk(null), low = mk(null, 6), soft = leaf ? mk(leaf) : null, sc = new THREE.Scene(), kids: THREE.Mesh[] = [];
    for (const m of casters) { const k = new THREE.Mesh(m.geometry, m.name.startsWith('crown') ? soft ?? hard : m.name.startsWith('keep') ? low : hard); /* the upper storeys of a keep are not built yet */ k.frustumCulled = false; k.matrixAutoUpdate = false; sc.add(k); kids.push(k); } const old = r.getRenderTarget(), col = r.getClearColor(new THREE.Color()), al = r.getClearAlpha(), sh = r.shadowMap.enabled; r.shadowMap.enabled = false; r.setRenderTarget(mask); r.setClearColor(0, 0); r.clear(); r.render(sc, cam); r.setRenderTarget(old); r.setClearColor(col, al); r.shadowMap.enabled = sh;
    const im = this.tex.albedo.image as { width: number; height: number }, o = target(im.width, im.height, { mips: true, aniso: drawnBySoftware() ? 1 : 4 }), lt = this.light.texture(), pm = passMat(/* glsl */`uniform sampler2D a,n,l,s; uniform vec3 d; out vec4 o; void main(){ vec4 g0=texture(a,v),g1=texture(n,v),lm=texture(l,v); vec3 N=normalize(vec3(g1.r*2.-1.,1.,g1.g*2.-1.)); vec2 e=1.4/vec2(textureSize(s,0)); float k=0.; for(int y=-2;y<=2;y++) for(int x=-2;x<=2;x++) k+=texture(s,v+vec2(x,y)*e).r; k=1.-k/25.; float ao=g0.a*lm.a; o=vec4(sqrt(g0.rgb*g0.rgb*(.30+.70*lm.a)*ao),clamp(max(dot(N,d),0.)*mix(.55,1.,smoothstep(.1,.8,g0.a))*k/max(ao,.25)*.5,0.,1.)); }`, { a: { value: this.tex.albedo }, n: { value: this.tex.normal }, l: { value: lt }, s: { value: mask.texture }, d: { value: d } });
    if (drawnBySoftware()) o.texture.minFilter = THREE.LinearMipmapNearestFilter; runPass(r, pm, o); this.u.uG.value = o.texture; pm.dispose(); mask.dispose(); lt.dispose(); hard.dispose(); low.dispose(); soft?.dispose(); this.tex.drop?.();
  }
}

/** soft baked light and contact shade: r torches, g healing water, b portal, a occlusion. Drawn as blobs on a tiny canvas-sized float grid. */
export class LightMap {
  w = 98; h = 215; d: Float32Array; cx: number;
  constructor(public lane: 0 | 1) { this.d = new Float32Array(this.w * this.h * 4); for (let i = 3; i < this.d.length; i += 4) this.d[i] = 1; this.cx = LANE_CX[lane]; }
  /** channel 0..2 adds light, 3 multiplies in shade */
  blob(ch: number, x: number, z: number, r: number, k: number, sx = 1, sz = 1) {
    const { w, h, d } = this, px = LANE_W / w, pz = (LANE_Z1 - LANE_Z0) / h, x0 = this.cx - LANE_W / 2;
    const i0 = Math.max(0, Math.floor((x - r * sx - x0) / px)), i1 = Math.min(w - 1, Math.ceil((x + r * sx - x0) / px)), j0 = Math.max(0, Math.floor((z - r * sz - LANE_Z0) / pz)), j1 = Math.min(h - 1, Math.ceil((z + r * sz - LANE_Z0) / pz));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const dx = (x0 + (i + 0.5) * px - x) / (r * sx), dz = (LANE_Z0 + (j + 0.5) * pz - z) / (r * sz), q = dx * dx + dz * dz; if (q >= 1) continue; const f = (1 - q) * (1 - q), o = (j * w + i) * 4 + ch; if (ch === 3) d[o] *= 1 - k * f; else d[o] += k * f; }
  }
  /** the three lights at one spot */
  at(x: number, z: number, out: [number, number, number]) { const i = Math.max(0, Math.min(this.w - 1, Math.floor((x - this.cx + LANE_W / 2) / LANE_W * this.w))), j = Math.max(0, Math.min(this.h - 1, Math.floor((z - LANE_Z0) / (LANE_Z1 - LANE_Z0) * this.h))), o = (j * this.w + i) * 4; for (let c = 0; c < 3; c++) out[c] = Math.min(1, this.d[o + c]); }
  /** shade that hugs a straight wall: x = wall line, reaches r metres into the lane */
  wallX(x: number, r: number, k: number) { for (let j = 0; j < this.h; j++) for (let i = 0; i < this.w; i++) { const q = Math.abs(this.cx - LANE_W / 2 + (i + 0.5) * LANE_W / this.w - x) / r; if (q < 1) this.d[(j * this.w + i) * 4 + 3] *= 1 - k * (1 - q) * (1 - q); } }
  wallZ(z: number, r: number, k: number) { for (let j = 0; j < this.h; j++) { const q = Math.abs(LANE_Z0 + (j + 0.5) * (LANE_Z1 - LANE_Z0) / this.h - z) / r; if (q < 1) for (let i = 0; i < this.w; i++) this.d[(j * this.w + i) * 4 + 3] *= 1 - k * (1 - q) * (1 - q); } }
  texture() { const b = new Uint8Array(this.d.length); for (let i = 0; i < b.length; i++) b[i] = Math.min(255, Math.max(0, this.d[i] * 255)); const t = new THREE.DataTexture(b, this.w, this.h, THREE.RGBAFormat); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t; }
}
