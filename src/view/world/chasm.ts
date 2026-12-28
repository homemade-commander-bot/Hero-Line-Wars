// The magma river far below, and the floor of the Clash arena with its inlaid runes.
import * as THREE from 'three';
import { env, grade, plain, surface } from './env';
import { passMat, runPass, target } from './bake';

export const LAVA_Y = -15.4;
export function lava(): THREE.Mesh {
  const g = new THREE.PlaneGeometry(26, 118, 1, 1); g.rotateX(-Math.PI / 2); g.translate(0, LAVA_Y, -6);
  const m = !grade.q ? plain('lava', {}, 'varying vec3 w; void main(){ w=position; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }', /* glsl */`varying vec3 w; uniform sampler2D uNoise; uniform float uTime,uLavaI,uClash; uniform vec3 uLavaCol;
      void main(){ vec2 p=w.xz-vec2(0.,uTime*.12); vec4 a=texture2D(uNoise,p*.030),b=texture2D(uNoise,p*.085+.31); float c0=texture2D(uNoise,p*.021+vec2(.5,.2)).r,edge=abs(b.r-.5)*2.,bank=smoothstep(3.6,7.2,abs(w.x)+(b.g-.5)*3.),crust=clamp(smoothstep(.30,.44,c0*.62+a.g*.38+edge*.1)+bank*.55,0.,1.),vein=pow(1.-smoothstep(0.,.10,abs(a.b-.62)),2.)*.55+pow(1.-smoothstep(0.,.09,edge),2.)*.5,hot=((1.-crust)*(.24+.52*b.g)+vein*(1.-bank*.75)*(.56+.19*sin(uTime*.9+w.z*.35+b.g*6.)))*(1.+uClash*.35);
        vec3 c=vec3(.030,.016,.014)*(.5+b.g)+vec3(1.,.085,.010)*smoothstep(.04,.5,hot)*.8+vec3(1.,.27,.03)*smoothstep(.38,.95,hot)*1.05+vec3(1.,.54,.11)*smoothstep(.95,1.5,hot)*.8; gl_FragColor=vec4(c*uLavaI+uLavaCol*.05,1.); }`) : new THREE.ShaderMaterial({ uniforms: { uTime: env.uTime, uNoise: env.uNoise, uLavaI: env.uLavaI, uLavaCol: env.uLavaCol, uClash: env.uClash }, vertexShader: 'varying vec3 w; void main(){ w=(modelMatrix*vec4(position,1.)).xyz; gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }',
    fragmentShader: /* glsl */`varying vec3 w; uniform sampler2D uNoise; uniform float uTime,uLavaI,uClash; uniform vec3 uLavaCol;
      vec3 layer(vec2 p,float ph){ vec2 q=p; vec4 a=texture2D(uNoise,q*.030),b=texture2D(uNoise,q*.085+.31),c=texture2D(uNoise,q*.021+vec2(.5,.2)); float plate=c.r*.62+a.g*.38; float edge=abs(b.r-.5)*2.; float crust=smoothstep(.37,.47,plate+edge*.10); float vein=pow(1.-smoothstep(.0,.10,abs(a.b-.62)),2.)*.55+pow(1.-smoothstep(.0,.09,edge),2.)*.5; return vec3(crust,vein,b.g); }
      void main(){ float t=uTime; float sp=mix(.35,1.25,exp(-w.x*w.x*.045)); vec2 wob=(texture2D(uNoise,w.xz*.02+t*.004).rg-.5)*3.; float ph=fract(t*.035),ph2=fract(t*.035+.5); vec2 p=w.xz+wob; float k=14.*sp; vec3 A=layer(p-vec2(0.,(ph-.5)*k),ph),B=layer(p+vec2(31.,17.)-vec2(0.,(ph2-.5)*k),ph2); vec3 L=mix(A,B,abs(ph*2.-1.));
        float bank=smoothstep(3.6,7.2,abs(w.x)+(L.z-.5)*3.); float crust=clamp(L.x+bank*.55,0.,1.); float br=.75+.25*sin(t*.9+w.z*.35+L.z*6.);
        float hot=(1.-crust)*(.55+.75*L.z)+L.y*(1.-bank*.75)*.75*br; hot*=1.+uClash*.35; vec3 c=vec3(.030,.016,.014)*(.5+L.z); c+=vec3(1.,.085,.010)*smoothstep(.04,.5,hot)*.80; c+=vec3(1.,.27,.03)*smoothstep(.38,.95,hot)*1.05; c+=vec3(1.,.54,.11)*smoothstep(.95,1.5,hot)*.8;
        c*=uLavaI; c+=uLavaCol*.05; gl_FragColor=vec4(c,1.); }` });
  const mesh = new THREE.Mesh(g, m); mesh.name = 'lava'; mesh.matrixAutoUpdate = false; return mesh;
}

const FLOOR = /* glsl */`layout(location=0) out vec4 o0; layout(location=1) out vec4 o1; uniform float uPass; uniform sampler2D uH,uC; const float S=17.; const float TAU=6.2831853;
float ann(float r,float a,float w,float s){ return ss(w+s,w,abs(r-a)); }
// an invented alphabet: one stem, two or three branches and sometimes a dot, chosen by the glyph's number
float glyph(vec2 q,float id){ vec2 h=h22(vec2(id,1.)),g=h22(vec2(id,2.)),k=h22(vec2(id,3.)); float d=seg(q,vec2(0.,-.42),vec2(0.,.42)); float s=h.x<.5?-1.:1.; d=min(d,seg(q,vec2(0.,.42-.30*g.x),vec2(.26*s,.42-.30*g.x-.26))); d=min(d,seg(q,vec2(0.,-.05-.2*g.y),vec2((h.y<.6?-s:s)*.26,.20-.2*g.y))); if(k.x>.4) d=min(d,seg(q,vec2(.26*s,.42-.30*g.x-.26),vec2(.26*s,-.12-.2*k.y))); if(k.y>.62) d=min(d,abs(length(q-vec2(-.2*s,-.34))-.075)); if(k.x<.35) d=min(d,seg(q,vec2(-.2,-.42),vec2(.2,-.42))); return d; }
void main(){ vec2 p=(v-.5)*S; float r=length(p),an=atan(p.x,p.y); float n1=fbm(p*.6+3.,4),n2=fbm(p*2.4+9.,4),n3=fbm(p*9.,4);
  if(uPass<.5){
    // rings: 0 emblem, 1 slabs, 2 rune band, 3 great slabs, 4 rim band
    float R[6]=float[6](0.,1.95,3.72,5.02,7.25,8.7); float N[5]=float[5](1.,12.,24.,16.,40.); int k=0; for(int i=0;i<5;i++) if(r>=R[i]) k=i; float r0=R[k],r1=R[k+1]; float n=N[k]; float a=an/TAU+(k==3?.5/16.:k==1?.02:0.); float f=fract(a)*n,j=floor(f); f-=j; vec2 id=vec2(j,float(k)+3.); float s=min(r-r0+(k==0?9.:0.),r1-r); if(k>0) s=min(s,min(f,1.-f)*TAU*r/n); if(k==3){ float mid=6.15+(h12(id)-.5)*.5; s=min(s,abs(r-mid)); if(r>mid) id.x+=40.; }
    float e=ss(.0,.06,s); float a1=h12(id+3.),a2=h12(id+7.); vec2 cid; float ck=ss(.03,.0,voro(p*.55+(fbm2(p*1.8,3)-.5)*.5,1.,cid).z)*step(.5,h12(cid+3.))*ss(.35,.6,n1); float big=ss(.05,.0,abs(p.x*.35+p.y*.94+(fbm(p*.9,4)-.5)*2.2-.6))*ss(8.6,5.,r)*ss(.42,.55,fbm(p*.4+20.,3));
    float h=.05*e+(a1-.5)*.02+(n3-.5)*.014+dot(p-normalize(p)*(r0+r1)*.5,h22(id+5.)-.5)*.012*step(1.,float(k)); if(k==2) h-=.02; if(k==4) h+=.018; h-=ck*.03+big*.05;
    vec3 c=mix(vec3(.108,.100,.102),vec3(.078,.074,.084),a2); if(k==2) c*=.62; if(k==0) c*=.85; c=mix(c*vec3(1.10,1.0,.86),c*vec3(.92,.90,1.10),ss(-3.,3.,p.x)); c*=(.8+.4*n2)*(.86+.28*n3)*(.86+.3*a1)*(1.-.5*max(ck,big));
    float m=0.; m=max(m,ann(r,1.95,.05,.02)); m=max(m,ann(r,3.72,.055,.02)); m=max(m,ann(r,5.02,.055,.02)); m=max(m,ann(r,7.25,.065,.02)); // rings
    { float g=fract(an/TAU*24.)-.5; float ri=floor(an/TAU*24.); vec2 q=vec2(g*TAU*4.37/24.,r-4.37); m=max(m,ss(.052,.028,glyph(q*1.02,mod(ri+24.,24.)+5.))); } // 24 runes
    { float g=(fract(an/TAU*8.+.5)-.5)*TAU*r/8.; m=max(m,ss(.05,.03,abs(g))*ss(5.05,5.1,r)*ss(5.95,5.9,r)); float d=abs(abs(g)-(r-5.55)*.55); m=max(m,ss(.045,.025,d)*ss(5.55,5.6,r)*ss(6.55,6.5,r)); m=max(m,ss(.03,-.01,abs(length(vec2(g,r-6.72))-.16)-.03)); } // eight spear points
    { float g=abs(fract(an/TAU*40.)-.5)*2.; m=max(m,ss(.05,.025,abs(r-7.72-(g-.5)*.34))); m=max(m,ann(r,8.28,.05,.02)); } // chevrons
    { float an2=an+.4; bool west=p.x*cos(.35)+p.y*sin(.35)<0.; float cutl=abs(p.x*cos(.35)+p.y*sin(.35)+.10*sin(p.y*5.+sin(p.y*11.))); float d; if(west){ float ray=.62+.62*pow(abs(cos(an*6.)),6.); d=min(abs(r-ray)*.8,abs(r-.42)); d=min(d,abs(r-1.62)); } else { float c1=length(p)-1.32,c2=length(p-vec2(.42,-.12))-1.10; d=abs(max(c1,-c2)); float th=abs(fract(an/TAU*14.)-.5)*2.; d=min(d,abs(r-1.62-.0)); d=min(d,max(abs(r-1.46-.12*th)-.0,.0)+step(r,1.34)*9.); } m=max(m,ss(.05,.028,d)*step(.09,cutl)*ss(1.9,1.8,r)); h-=.04*ss(.085,.03,cutl)*ss(1.9,1.8,r); c*=1.-.6*ss(.085,.03,cutl)*ss(1.9,1.8,r); } // sundered emblem: sun and thorn-crescent
    m*=1.-.85*ss(.56,.70,fbm(p*1.7+40.,4)); m*=1.-max(ck,big); h+=m*.010; vec3 metal=vec3(.30,.205,.105)*(.65+.6*n3); c=mix(c,metal,m*.88);
    float bl=0.; for(int i=0;i<4;i++){ vec2 q=(h22(vec2(float(i),61.))-.5)*9.; bl=max(bl,ss(.5,-.1,length(p-q)-.5-.9*(fbm(p*2.+float(i)*5.,4)-.3)*1.6)); } c=mix(c,c*vec3(.60,.33,.31),bl*.6);
    float so=ss(.52,.72,fbm(p*.75+70.,4)); c*=1.-.38*so; c*=mix(1.,.66,ss(7.4,8.6,r)); c=mix(c,vec3(.030,.026,.024),ss(.03,-.015,h)*.6*(1.-m)); o0=vec4(h,m,0.,1.); o1=vec4(sqrt(max(c,0.)),mix(.74-.16*ss(.4,.65,n1)*ss(7.,2.,r),.34,m)); }
  else { vec2 e=vec2(1./float(textureSize(uH,0).x)); float mpp=S*e.x; vec4 H=texture(uH,v); float hx=(texture(uH,v+vec2(e.x,0.)).r-texture(uH,v-vec2(e.x,0.)).r)/(2.*mpp),hy=(texture(uH,v+vec2(0.,e.x)).r-texture(uH,v-vec2(0.,e.x)).r)/(2.*mpp); vec3 nn=normalize(vec3(-hx,1.05,-hy)); float occ=0.,hi=0.; for(int q=0;q<3;q++){ float Rr=q==0?.05:q==1?.13:.34; for(int i=0;i<8;i++){ float a=(float(i)+float(q)*.37)*.785398; float d=texture(uH,v+vec2(cos(a),sin(a))*Rr/S).r-H.r; occ+=max(0.,d/Rr-.04); hi+=max(0.,-d/Rr-.02); } } float ao=exp(-occ*.42); vec4 C=texture(uC,v); vec3 al=C.rgb*C.rgb*mix(vec3(.55,.53,.60),vec3(1.),ss(.2,.95,ao))*(1.+.3*(1.-exp(-hi*.2))); o0=vec4(sqrt(al),ao); o1=vec4(nn.x*.5+.5,nn.z*.5+.5,C.a,H.g); } }`;

export class ArenaFloor {
  mesh: THREE.Mesh; u = { uA0: { value: null as any }, uA1: { value: null as any }, uDetail: env.uDetail, uFlare: { value: 0 } };
  constructor(r: THREE.WebGLRenderer, N: number) {
    const a = target(N, N, { half: true, count: 2 }), o = target(N, N, { count: 2, mips: true, aniso: 8 }), U = { uPass: { value: 0 }, uH: { value: null as any }, uC: { value: null as any } }, m = passMat(FLOOR, U); runPass(r, m, a); U.uPass.value = 1; U.uH.value = a.textures[0]; U.uC.value = a.textures[1]; runPass(r, m, o); a.dispose(); m.dispose();
    this.u.uA0.value = o.textures[0]; this.u.uA1.value = o.textures[1]; const g = grade.q ? new THREE.CircleGeometry(8.46, 72) : new THREE.RingGeometry(0.01, 8.46, 56, 9); g.rotateX(-Math.PI / 2);
    if (!grade.q) { // one painting with everything in it, runes in the alpha
      const f = target(N, N, { mips: true, aniso: 2 }), pm = passMat('uniform sampler2D a,b; out vec4 o; void main(){ vec4 g0=texture(a,v),g1=texture(b,v); vec3 n=normalize(vec3(g1.r*2.-1.,1.,g1.g*2.-1.)); o=vec4(sqrt(g0.rgb*g0.rgb*g0.a*(.35+.65*clamp(dot(n,normalize(vec3(-.2,1.,.4)))*1.1,0.,1.3))*mix(1.,.4,g1.a)),g1.a); }', { a: { value: o.textures[0] }, b: { value: o.textures[1] } }); runPass(r, pm, f); pm.dispose(); o.dispose();
      this.mesh = new THREE.Mesh(g, plain('arena', { uA: { value: f.texture }, uFlare: this.u.uFlare }, 'varying vec3 w; varying vec3 vLamp; void main(){ w=position; vLamp=lampAt(position,vec3(0.,1.,0.)); gl_Position=projectionMatrix*viewMatrix*vec4(position.x,.004,position.z,1.); }', /* glsl */`varying vec3 w; varying vec3 vLamp; uniform sampler2D uA; uniform float uFlare,uClash,uTime,uTorch,uLavaI; uniform vec4 uFlick; uniform vec3 uSunC,uSkyC,uLavaCol;
        void main(){ vec4 g=texture2D(uA,w.xz/17.+.5); vec3 b=g.rgb*g.rgb; float r=length(w.xz),e=smoothstep(3.,8.6,r); vec3 c=b*(vLamp+uSunC*.68+uSkyC+vec3(1.,.42,.13)*e*e*e*(1.5+1.6*uClash)*(.8+.2*uFlick.x)*uTorch+uLavaCol*e*.5*uLavaI+mix(vec3(.10,.22,.6),vec3(.6,.06,.06),smoothstep(-5.,5.,w.x))*uClash*1.1);
          if(g.a>.04){ float an=atan(w.x,w.z)/6.2831853+.5,lit=smoothstep(0.,.10,uClash*1.12-fract(an+r*.03)),flow=.55+.45*sin(r*2.6-uTime*3.2+sin(an*25.)*.6); vec3 rc=mix(mix(vec3(1.,.62,.20),vec3(1.,.16,.09),smoothstep(-2.5,2.5,w.x)),vec3(1.,.42,.14),.35); c+=rc*g.a*(.05+lit*(1.+1.3*flow)*1.25+uFlare*5.); } gl_FragColor=vec4(c,1.); }`)); this.mesh.matrixAutoUpdate = false; this.mesh.name = 'arena'; return; }
    this.mesh = new THREE.Mesh(g, surface('arena', this.u, {
      fragHead: 'uniform sampler2D uA0,uA1; uniform highp sampler2DArray uDetail; uniform float uFlare; vec4 g1; vec4 dt;',
      color: 'vec2 guv=vW.xz/17.+.5; vec4 g0=texture2D(uA0,guv); g1=texture2D(uA1,guv); dt=texture(uDetail,vec3(vW.xz*.7,7.)); vec3 base=g0.rgb*g0.rgb*(.82+.36*dt.r); diffuseColor.rgb=base; float mask=g1.a;',
      rough: 'float roughnessFactor=clamp(g1.b+(.5-dt.r)*.14,.12,1.);', metal: 'float metalnessFactor=mask*.85;',
      normal: '{ vec2 n=(g1.rg*2.-1.)+(dt.gb*2.-1.)*.18; vec3 wn=normalize(vec3(n.x,1.,n.y)); normal=normalize((viewMatrix*vec4(wn,0.)).xyz); }',
      // runes wake one after another round the ring, then breathe; gold in the west, crimson in the east
      emissive: /* glsl */`{ float r=length(vW.xz),an=atan(vW.x,vW.z)/6.2831853+.5; float lit=smoothstep(0.,.10,uClash*1.12-fract(an+r*.03)); float flow=.55+.45*sin(r*2.6-uTime*3.2+sin(an*25.)*.6); vec3 rc=mix(vec3(1.,.62,.20),vec3(1.,.16,.09),smoothstep(-2.5,2.5,vW.x)); rc=mix(rc,vec3(1.,.42,.14),.35); totalEmissiveRadiance+=rc*mask*(.05+lit*(1.0+1.3*flow)*1.25+uFlare*5.); diffuseColor.rgb+=rc*0.; }`,
      ao: /* glsl */`{ float ao=g0.a; reflectedLight.indirectDiffuse*=ao; reflectedLight.indirectSpecular*=ao; reflectedLight.directDiffuse*=mix(.55,1.,smoothstep(.1,.8,ao)); float r=length(vW.xz); float edge=smoothstep(3.,8.6,r); float fl=.8+.2*uFlick.x; reflectedLight.indirectDiffuse+=base*(vec3(1.,.42,.13)*pow(edge,3.)*(1.5+1.6*uClash)*fl*uTorch+uLavaCol*edge*.5*uLavaI+mix(vec3(.10,.22,.6),vec3(.6,.06,.06),smoothstep(-5.,5.,vW.x))*uClash*1.1); }` }));
    this.mesh.position.y = 0.004; this.mesh.updateMatrix(); this.mesh.matrixAutoUpdate = false; this.mesh.receiveShadow = true; this.mesh.name = 'arena';
  }
}
