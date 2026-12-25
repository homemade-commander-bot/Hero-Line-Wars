// The two lanes: one quad each, wearing its own unique painting (lanebake.ts) plus fine grain, water, clouds and firelight.
import * as THREE from 'three';
import { env, surface } from './env';
import { LANE_CX, LANE_W, LANE_Z0, LANE_Z1, type LaneTex } from './lanebake';

export class Ground {
  mesh: THREE.Mesh; u: Record<string, { value: any }>;
  constructor(public lane: 0 | 1, tex: LaneTex, light: THREE.Texture, water: boolean) {
    const cx = LANE_CX[lane]; this.u = { uG0: { value: tex.albedo }, uG1: { value: tex.normal }, uLM: { value: light }, uOrg: { value: new THREE.Vector4(cx - LANE_W / 2, LANE_Z0, 1 / LANE_W, 1 / (LANE_Z1 - LANE_Z0)) }, uDetail: env.uDetail, uCharge: { value: new THREE.Vector4(0, 0, 0, 0) }, uGateCol: { value: new THREE.Color(1, 0.2, 0.1) } };
    const w = 9.45, g = new THREE.PlaneGeometry(w * 2, LANE_Z1 - LANE_Z0 - 0.4, 1, 1); g.rotateX(-Math.PI / 2); g.translate(cx, 0, (LANE_Z0 + LANE_Z1) / 2);
    this.mesh = new THREE.Mesh(g, surface('ground' + (water ? 'W' : ''), this.u, {
      fragHead: /* glsl */`uniform sampler2D uG0,uG1,uLM; uniform vec4 uOrg,uCharge; uniform vec3 uGateCol; uniform highp sampler2DArray uDetail; vec4 g1; vec4 lm; vec4 dt; float wat;`,
      color: /* glsl */`vec2 guv=(vW.xz-uOrg.xy)*uOrg.zw; vec4 g0=texture2D(uG0,guv); g1=texture2D(uG1,guv); lm=texture2D(uLM,guv); dt=texture(uDetail,vec3(vW.xz*.62,7.)); vec4 d2=texture(uDetail,vec3(vW.zx*1.9+.3,0.)); wat=smoothstep(.72,.96,g1.a);
        vec3 base=g0.rgb*g0.rgb; base*=mix(1.,.80+dt.r*.22+d2.r*.18,1.-wat); diffuseColor.rgb=base*(.30+.70*lm.a);`,
      rough: 'float roughnessFactor=clamp(g1.b+(.5-dt.r)*.12*(1.-wat),.04,1.);',
      normal: /* glsl */`{ vec2 n=(g1.rg*2.-1.); n+=((dt.gb*2.-1.)*.16+(d2.gb*2.-1.)*.14)*(1.-wat);${water ? ' if(wat>.01){ vec2 q=vW.xz*.35; vec2 rp=texture2D(uNoise,q+uTime*vec2(.013,.02)).rg+texture2D(uNoise,q*1.7-uTime*vec2(.02,.011)).gr-1.; n=mix(n,rp*.10,wat); }' : ''} vec3 wn=normalize(vec3(n.x,1.,n.y)); normal=normalize((viewMatrix*vec4(wn,0.)).xyz); }`,
      ao: /* glsl */`{ float ao=g0.a*lm.a; reflectedLight.indirectDiffuse*=ao; reflectedLight.indirectSpecular*=mix(ao*ao,1.,wat*.8); reflectedLight.directDiffuse*=mix(.55,1.,smoothstep(.1,.8,g0.a)); reflectedLight.directSpecular*=mix(.5,1.,wat);
        vec3 fire=vec3(1.,.46,.14)*lm.r*2.6*uFlick.x*uTorch + vec3(.16,.75,.80)*lm.g*1.5*uFlick.y + uGateCol*lm.b*(1.1+uCharge.x*2.2+uCharge.y*9.);
        float lx=max(abs(vW.x)-8.8,0.); fire+=uLavaCol*exp(-lx*.62)*.55*uLavaI*(.8+.2*uFlick.z); reflectedLight.indirectDiffuse+=base*fire*mix(.5,1.,g0.a); }`,
    }));
    this.mesh.receiveShadow = true; this.mesh.matrixAutoUpdate = false; this.mesh.name = 'lane' + lane;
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
  /** shade that hugs a straight wall: x = wall line, reaches r metres into the lane */
  wallX(x: number, r: number, k: number) { for (let j = 0; j < this.h; j++) for (let i = 0; i < this.w; i++) { const q = Math.abs(this.cx - LANE_W / 2 + (i + 0.5) * LANE_W / this.w - x) / r; if (q < 1) this.d[(j * this.w + i) * 4 + 3] *= 1 - k * (1 - q) * (1 - q); } }
  wallZ(z: number, r: number, k: number) { for (let j = 0; j < this.h; j++) { const q = Math.abs(LANE_Z0 + (j + 0.5) * (LANE_Z1 - LANE_Z0) / this.h - z) / r; if (q < 1) for (let i = 0; i < this.w; i++) this.d[(j * this.w + i) * 4 + 3] *= 1 - k * (1 - q) * (1 - q); } }
  texture() { const b = new Uint8Array(this.d.length); for (let i = 0; i < b.length; i++) b[i] = Math.min(255, Math.max(0, this.d[i] * 255)); const t = new THREE.DataTexture(b, this.w, this.h, THREE.RGBAFormat); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t; }
}
