// Paints each lane as ONE unique 19.6 x 43 m picture (no tiling): plan -> stones & earth -> thousands of stamps (blades, pebbles, petals) -> normals, AO.
// Lane coords: a = metres from the lane's centre line, + toward the lane's OUTER side, - toward the chasm. z = world z.
import * as THREE from 'three';
import { NOISE } from './glsl';
import { passMat, renderInto, runPass, target, uRnd } from './bake';

export const LANE_W = 19.6, LANE_Z0 = -22.6, LANE_Z1 = 20.4, LANE_CX = [-18.04, 18.04];
export interface LaneTex { albedo: THREE.Texture; normal: THREE.Texture; plan: Uint8Array; pw: number; ph: number; /** gives the big textures back, once something smaller was made from them */ drop?: () => void }

/** where things are on a lane; the same function drives the bake, the 3D grass and the puddles */
const PLAN = /* glsl */`
uniform float uOut,uBio,uSeed;
float roadC(float z){ return .62*sin(z*.155+1.1+uSeed)+.28*sin(z*.39+uSeed*2.3); }
float roadW(float z){ return 2.75+.3*sin(z*.31+uSeed)+.25*sin(z*.83+4.); }
const vec3 POOL[8]=vec3[8](vec3(.9,-9.2,.62),vec3(-.85,-4.7,.8),vec3(.8,1.9+1.7,.55),vec3(-1.1,7.6,.95),vec3(1.05,10.9,.6),vec3(4.7,-1.6,.7),vec3(-5.3,11.8,.85),vec3(-4.6,-12.6,.6));
float pools(vec2 p){ float d=9.; vec2 w=(fbm2(p*1.1+uSeed,3)-.5)*1.1; for(int i=0;i<8;i++){ vec3 q=POOL[i]; q.xy+=(h22(vec2(float(i),uSeed*7.))-.5)*vec2(.7,2.4); float r=q.z*(uBio>.5?.78:1.); if(i<5) q.x+=roadC(q.y); vec2 e=(p+w-q.xy)*vec2(1.25,.8); d=min(d,length(e)-r); } return d; }
// x road 0..1, y growth (grass / heather) 0..1, z pool distance (m), w paving 0..1 (gate dais, keep forecourt, sigil, side path)
vec4 plan(vec2 p){
  float n=fbm(p*.8+uSeed*3.,4),n2=fbm(p*.21+uSeed*5.,3);
  float d=abs(p.x-roadC(p.y))-roadW(p.y)+(n-.5)*1.5; float road=ss(.7,-.45,d);
  float dais=ss(.35,-.35,length((p-vec2(0.,-19.6))*vec2(.92,1.))-6.1+(n-.5)*.7);
  float fore=ss(-.35,.35,p.y-14.6+(n-.5)*1.3-.012*p.x*p.x);
  float sig=ss(.2,-.2,length(p-vec2(roadC(-.4),-.4))-3.05+(n-.5)*.35);
  float side=ss(.4,-.4,abs(p.y+.4+(n-.5)*1.1)-1.25)*step(p.x,0.); float pave=max(max(dais,fore),max(sig,side));
  float rut=ss(.5,-.3,abs(length(vec2((p.x-9.)*.9,(p.y-7.4)))-5.4)-.85); // cart track curving out to the camp
  float g=ss(.36,.6,n2*.55+n*.38+ss(2.6,8.2,abs(p.x))*.26-road*.42-pave*.5-rut*.34); return vec4(road,g,pools(p),pave);
}`;

const MAIN = /* glsl */`
layout(location=0) out vec4 o0; layout(location=1) out vec4 o1;   // o0: height m, wet, growth, stone  o1: sqrt albedo, roughness
uniform vec2 uOrg,uSize; uniform float uCx; uniform sampler2D uPlan; uniform vec3 uPal[12];
vec4 planAt(vec2 p){ vec4 t=texture(uPlan,vec2(((p.x*uOut+uCx)-uOrg.x)/uSize.x,(p.y-uOrg.y)/uSize.y)); t.z=t.z*4.-1.; return t; }
vec3 stoneCol(vec2 id,float n){ float a=h12(id+17.),b=h12(id+41.); vec3 c=mix(uPal[0],uPal[1],a); c=mix(c,uPal[2],step(.76,b)*.8); c=mix(c,uPal[3],step(.88,fract(b*7.3))*.8); return c*(.84+.32*h12(id+5.))*(.86+.28*n); }
float cracks(vec2 p,float w){ vec2 q=p+(fbm2(p*2.1,3)-.5)*.5; vec2 c; return ss(w,0.,voro(q,1.,c).z); }
// lay a stone course over what is there; blend by height so earth and grass creep into the joints
void lay(inout float h,inout vec3 c,inout float ro,inout float st,float sh,vec3 sc,float sr,float m){ float k=ss(-.010,.012,sh-h-(1.-m)*.25)*step(.001,m); h=mix(h,sh,k); c=mix(c,sc,k); ro=mix(ro,sr,k); st=mix(st,1.,k); }
void main(){
  vec2 x=uOrg+v*uSize; vec2 p=vec2((x.x-uCx)*uOut,x.y); vec4 pl=plan(p); float rc=roadC(p.y);
  float n1=fbm(p*.5+uSeed,4),n2=fbm(p*2.2+uSeed*2.,4),n3=fbm(p*8.5+uSeed,4),n4=fbm(p*26.,2);
  // --- earth
  float h=(n1-.5)*.07+(n2-.5)*.05+(n3-.5)*.016; vec3 c=mix(uPal[4],uPal[5],ss(.28,.72,n2*.7+n1*.3)); c*=.82+.36*n3; float ro=.93,st=0.;
  { vec2 id; vec2 q=p*6.5+(n2-.5)*2.; vec4 vv=voro(q,.9,id); float pr=step(h12(id+3.),.13+.3*ss(.45,.7,n1)); float dome=ss(.02,.3,vv.z)*pr; h+=dome*.016; c=mix(c,stoneCol(id,n3)*.8,dome*.75); } // gravel
  float off=p.x-rc; float rut=(exp(-pow(abs(off-.86)/.23,2.))+exp(-pow(abs(off+.86)/.23,2.)))*(.55+.45*ss(.35,.6,n1)); h-=rut*.045*(1.-pl.w); c*=1.-.2*rut;
  { float d=length(vec2((p.x-9.)*.9,p.y-7.4))-5.4+(n2-.5)*.25; float t=exp(-pow(abs(abs(d)-.62)/.15,2.))*step(3.1,p.x)*(1.-pl.x); h-=t*.05; h+=.022*exp(-pow(abs(abs(abs(d)-.62)-.24)/.09,2.))*step(3.1,p.x); c*=1.-.32*t; }
  if(uBio>.5){ float k=cracks(p*.62+3.,.035)*ss(.4,.62,fbm(p*.33+8.,3)); h-=k*.04; c*=1.-.6*k; float ash=ss(.52,.74,fbm(p*vec2(.5,.8)+uSeed*4.,4)); c=mix(c,uPal[6]*(.85+.3*n3),ash*.62); h+=ash*.012; } // cracked earth, ash drifts
  // --- the old causeway: big sunken flags showing through the turf
  { vec2 id; vec2 w=p+(fbm2(p*1.7,3)-.5)*.16; vec4 vv=voro(w/1.28+uSeed,.72,id); float s=vv.z*1.28; vec2 ctr=(id-uSeed+.5)*1.28; float keep=h12(id+2.); float m=step(.36,keep)*ss(.36,.52,fbm(ctr*.23+uSeed*2.+4.,3)+.12*ss(5.,8.8,abs(ctr.x)));
    float edge=ss(.012,.07+.03*n3,s); vec2 tl=(h22(id+31.)-.5)*.05; float sh=-.012+.034*h12(id+8.)+.026*edge+dot(vv.xy,tl)+(n3-.5)*.012-.04*(1.-edge); float ck=step(.6,h12(id+77.))*cracks(p*1.15+id.x*3.,.022); sh-=ck*.022; vec3 sc=stoneCol(id+uSeed,n3)*(.84+.2*edge)*(1.-.45*ck); lay(h,c,ro,st,sh,sc,.82,m*edge); }
  // --- road: hand-laid setts, worn in the wheel lines, missing toward the edges
  { vec2 q=vec2(off,p.y)+(fbm2(p*.4+uSeed,3)-.5)*.42+(n2-.5)*.04; q.y+=q.x*q.x*.03; vec2 id,lp,hs; float s=courses(q+90.,.47,.68,.34,.42,.085,id,lp,hs); vec2 ctr=p-lp; vec4 pc=planAt(ctr); float r1=h12(id+1.),r2=h12(id+2.);
    float m=step(r1,pc.x*1.12-.04)*step(pc.w,.5)*step(.035,r2); float edge=ss(.0,.075,s); vec2 tl=(h22(id+31.)-.5)*.07; float dome=1.-dot(lp/hs,lp/hs)*.32; float sh=.022+.020*edge*dome+(r2-.5)*.022+dot(lp,tl)-rut*.03+(n3-.5)*.012*(1.-.5*rut)-.042*(1.-edge); float ck=step(.86,h12(id+77.))*ss(.02,0.,abs(lp.x*.6+lp.y*(r1-.5)*2.+(n3-.5)*.12)); sh-=ck*.018;
    vec3 sc=stoneCol(id+uSeed,n3); sc*=mix(.86,1.14,edge*dome)*(1.-.4*ck); sc=mix(sc,sc*vec3(1.1,1.08,1.05)+.004,ss(2.2,.3,abs(off))*.6); lay(h,c,ro,st,sh,sc,mix(.80,.60,rut),m*step(.0,s+.02)); }
  // --- paving: polar rings at the gate and the sigil, long slabs at the keep and on the side path
  if(pl.w>.02){ vec2 g=p-vec2(0.,-19.6),s0=p-vec2(roadC(-.4),-.4); float rs=length(s0),rg=length(g); float pol=rs<3.4&&abs(p.y)<4.?1.:p.y<-10.?2.:0.; vec2 id; float s,r2,pm; vec2 tilt=vec2(0.);
    if(pol>.5){ vec2 c0=pol>1.5?g:s0; float ru=length(c0),RH=pol>1.5?1.12:.86,k=floor(ru/RH+.18); float r0=max(k-.18,0.)*RH,r1x=(k+.82)*RH; float n=k<.5?1.:floor(6.28318*(k+.32)*RH/1.28+.5); float an=atan(c0.x,c0.y)/6.28318+h12(vec2(k,uSeed+3.)),f=fract(an)*n,j=floor(f); f-=j; id=vec2(j,k+pol*20.); s=min(k<.5?9.:ru-r0,r1x-ru); if(n>1.5) s=min(s,min(f,1.-f)*6.28318*ru/n); pm=pl.w; tilt=c0*.35; }
    else { vec2 lp,hs; s=courses(p+(fbm2(p*.6,3)-.5)*.1+60.,.92,1.3,.1,.3,.05,id,lp,hs); pm=planAt(p-lp).w; tilt=lp; }
    r2=h12(id+2.+pol*9.); float edge=ss(.004,.055,s); float m=step(.42+.3*(h12(id+4.)-.5),pm)*step(.04,r2); vec2 tl=(h22(id+31.)-.5)*.02; float ck=step(.72,h12(id+77.))*cracks(p*.9+id.x*3.,.016);
    float sh=.034+.016*edge+(r2-.5)*.014+(pol>.5?0.:dot(tilt,tl))+(n3-.5)*.01-.035*(1.-edge)-ck*.018; vec3 sc=stoneCol(id+uSeed+pol*13.,n3)*(.9+.14*edge)*(1.-.35*ck);
    float ink=0.; if(pol>1.5){ ink=ss(.055,.03,abs(rg-4.72))+ss(.045,.025,abs(rg-3.36))*.8; float an=atan(g.x,g.y)*18.,seg=abs(fract(an/6.28318)-.5); ink+=ss(.055,.03,abs(rg-4.05))*step(.28,seg); }
    else if(pol>.5){ float an=atan(s0.x,s0.y); ink=ss(.05,.028,abs(rs-2.72))+ss(.04,.022,abs(rs-2.56)); if(uBio<.5){ float star=.92+1.28*pow(abs(cos(an*4.)),9.)+.62*pow(abs(sin(an*4.)),11.); ink+=ss(.055,.03,abs(rs-star)*.75)+ss(.05,.028,abs(rs-.66)); } else { ink+=ss(.03,-.03,max(rs-1.85,1.52-length(s0-vec2(.62,-.3)))); float th=abs(fract(an/6.28318*9.)-.5)*2.; ink+=ss(.05,-.02,abs(rs-2.2)-.2*th)*.8; } }
    ink=sat(ink)*step(.02,edge)*(.5+.5*ss(.3,.55,n2)); sh-=ink*.010; sc=mix(sc,uPal[7]*(.8+.5*n3),ink*.75); lay(h,c,ro,st,sh,sc,mix(.78,.46,ink),m); }
  // --- moss and dust in the joints, growth base coat
  { float jo=ss(.03,-.035,h); float ms=ss(.42,.7,fbm(p*1.3+uSeed*6.,4))*(.35+.65*ss(1.,6.,abs(off))); c=mix(c,uPal[8]*(.7+.6*n3),jo*ms*.75); c=mix(c,uPal[8]*(.8+.5*n4),st*ss(.58,.74,fbm(p*2.6+uSeed,4))*ss(1.8,5.5,abs(off))*.55); }
  { float g=pl.y; float gh=-.035+g*.085+(n3-.5)*.03+(n2-.5)*.03; float k=ss(-.012,.014,gh-h)*ss(.02,.25,g); h=mix(h,gh,k*.85); vec3 gc=mix(uPal[8],uPal[9],ss(.35,.7,n2))*(.62+.5*n3); c=mix(c,gc,k*.92); ro=mix(ro,.95,k); st*=1.-k; }
  // --- history: old blood, scorch
  { float bl=0.; for(int i=0;i<5;i++){ vec2 q=(h22(vec2(float(i)*3.+2.,uSeed+4.))-.5)*vec2(9.,27.); bl=max(bl,ss(.55,-.1,length((p-q)*vec2(1.,.8))-.55-.8*(fbm(p*2.3+float(i)*7.,4)-.3)*1.6)); } c=mix(c,c*vec3(.62,.34,.32),bl*.62); ro=mix(ro,ro*.88,bl);
    for(int i=0;i<3;i++){ vec2 q=vec2((h12(vec2(float(i),uSeed+9.))-.5)*11.,-13.+float(i)*10.5); float d=length(p-q),a=atan(p.y-q.y,p.x-q.x); float r=1.05+.5*h12(vec2(float(i),3.)); float s=ss(r*1.15,r*.2,d+(fbm(vec2(a*2.5,d*1.2)+float(i)*9.,3)-.5)*1.0); c*=1.-.66*s; c=mix(c,vec3(dot(c,vec3(.33)))*1.1,s*.5); h-=.02*s*ss(r*.8,0.,d); } }
  // --- water
  float wet=ss(.42,-.02,pl.z)*(.8+.4*(n2-.5)); float lvl=-.012; float wat=ss(.02,-.05,pl.z)*ss(.0,.012,lvl+.03-h*.8); c*=1.-.42*wet*(1.-.3*st); ro=mix(ro,.5,wet*.7);
  if(wat>.001){ h=mix(h,lvl,wat); c=mix(c,c*.55+uPal[10]*.25,wat); ro=mix(ro,.045,wat); wet=max(wet,wat); }
  // --- big slow colour drift, darker toward the parapets
  float mac=fbm(p*.13+uSeed*9.,3); c*=mix(vec3(.80,.86,1.0),vec3(1.16,1.06,.90),ss(.32,.68,mac)); c*=.86+.28*ss(.3,.7,fbm(p*.33+uSeed*3.,3)); c*=mix(1.,.62,ss(6.8,9.4,abs(p.x)));
  o0=vec4(h,max(wet*.5,wat),pl.y,st); o1=vec4(sqrt(max(c,0.)),ro);
}`;

// Stamps: tiny painted things, each a quad with its own height so the resolve pass lights them
const STAMP_V = /* glsl */`precision highp float; precision highp int; precision highp sampler2D;
in vec3 position; in vec4 iA; in vec4 iB;   // iA: x,z (lane), size, rotation   iB: kind, random, order 0..1, stretch
uniform vec2 uOrg,uSize; uniform float uCx; uniform sampler2D uPlan,uBase; uniform vec3 uPal[12]; out vec2 q; flat out vec4 K; flat out float hb; out vec3 col; out vec2 P;
${NOISE}${PLAN}
void main(){ vec2 p=iA.xy; float k=iB.x; vec2 cuv=vec2(((p.x*uOut+uCx)-uOrg.x)/uSize.x,(p.y-uOrg.y)/uSize.y); vec4 pl=texture(uPlan,cuv); pl.z=pl.z*4.-1.; hb=texture(uBase,cuv).r; float s=iA.z; float keep=1.;
  float drift=fbm(p*.45+uSeed*8.,3); float mac=fbm(p*.13+uSeed*9.,3),hue=fbm(p*.4+uSeed,3);
  if(k<.5){ keep=step(iB.y*.9,ss(.12,.75,pl.y))*step(.12,pl.z); col=mix(uPal[8],uPal[9],ss(.3,.7,hue)); col=mix(col,uPal[11],ss(.55,.85,fbm(p*.9+3.,3))*.6); col*=mix(.55,1.3,iB.z)*mix(.85,1.18,ss(.3,.7,mac)); s*=.75+.5*pl.y; }
  else if(k<1.5){ keep=step(iB.y,.35+.4*pl.x)*step(-.1,pl.z)*step(pl.y,.6); vec3 c=mix(uPal[0],uPal[2],fract(iB.y*9.)); col=c*(.7+.7*fract(iB.y*23.)); }
  else if(k<2.5){ float near=ss(3.,9.,p.x)*.75+ss(6.,9.2,abs(p.x))*.4; keep=step(iB.y,ss(.42,.72,drift+near*.28)*.95)*step(-.2,pl.z+step(.6,iB.y)); col=uBio<.5?mix(vec3(.42,.24,.25),vec3(.52,.42,.36),fract(iB.y*13.)):mix(vec3(.13,.022,.024),vec3(.10,.05,.028),fract(iB.y*13.)); col*=.62+.4*fract(iB.y*31.); }
  else if(k<3.5){ keep=step(iB.y,ss(.45,.8,pl.y)*ss(.45,.62,drift)); col=uBio<.5?mix(vec3(.50,.46,.36),vec3(.40,.33,.09),step(.6,fract(iB.y*7.))):vec3(.20,.085,.15); }
  else { keep=step(iB.y,.7)*step(.1,pl.z); col=uBio<.5?vec3(.05,.034,.022):vec3(.075,.062,.055); }
  col*=mix(1.,.62,ss(6.8,9.4,abs(p.x))); q=position.xy; K=vec4(k,iB.y,iB.z,s); float a=iA.w; vec2 o=mat2(cos(a),sin(a),-sin(a),cos(a))*(position.xy*vec2(1.,iB.w))*s*keep; P=p+o; vec2 w=vec2((p.x+o.x)*uOut+uCx,p.y+o.y); gl_Position=vec4((w-uOrg)/uSize*2.-1.,0.,1.); if(keep<.5) gl_Position=vec4(3.,3.,0.,1.); }`;
const STAMP_F = /* glsl */`precision highp float; precision highp int;
in vec2 q; flat in vec4 K; flat in float hb; in vec3 col; in vec2 P; uniform float uBio; layout(location=0) out vec4 o0; layout(location=1) out vec4 o1;
${NOISE}
void main(){ float a=0.,h=0.; vec3 c=col; float k=K.x,s=K.w;
  if(k<.5){ // a tuft from above: blades fan out of one root, dark at the root, light at the tips
    float best=-1.; for(int i=0;i<9;i++){ vec2 r=h22(vec2(float(i),floor(K.y*255.))); float an=float(i)*2.39996+r.x*1.1; vec2 d=vec2(cos(an),sin(an)); d=normalize(d+vec2(.35,-.2)); float L=.55+.42*r.y; float t=dot(q,d)/L; if(t<0.||t>1.) continue; float u=dot(q,vec2(-d.y,d.x))-(r.x-.5)*.55*t*t; float w=(uBio<.5?.115:.075)*(1.-t*.92)*(.7+.6*r.y); float m=ss(w,w*.45,abs(u)); if(m>.02&&t+r.x*.35>best){ best=t+r.x*.35; a=max(a,m); float mid=1.-.35*ss(w*.35,0.,abs(u)); c=col*mix(.42,1.55,t*t*.6+t*.4)*mid*(.8+.4*r.x); h=.018+.05*sin(t*2.4)+.012*r.x; } } a*=.96; }
  else if(k<1.5){ float r=length(q*vec2(1.,1.+.3*K.y))+.12*(vnoise(q*2.+K.y*40.)-.5); a=ss(1.,.86,r); float d=sqrt(max(0.,1.-r*r)); h=.012+d*s*.45; c=col*(.72+.42*d)*(.85+.3*vnoise(q*5.+K.y*90.)); }
  else if(k<2.5){ float n=uBio<.5?1.-.25*ss(.0,.25,.25-abs(q.x))*step(.3,q.y):1.; float r=length(q*vec2(uBio<.5?1.25:1.7,1.))*(2.-n); a=ss(1.,.8,r); c=col*(.72+.4*(q.y*.5+.5))*(1.-.25*ss(.12,.0,abs(q.x))); h=.02+.012*(1.-r)+.01*q.y; }
  else if(k<3.5){ float an=atan(q.y,q.x),r=length(q); float pt=.62+.34*cos(an*5.); a=ss(pt,pt-.16,r); c=mix(col,vec3(.36,.22,.03),ss(.30,.2,r)*step(uBio,.5))*(.7+.4*r); h=.05; }
  else { float u=q.y*.09/max(.05,1.)+.06*sin(q.x*3.+K.y*20.); float d=abs(q.y+.25*sin(q.x*2.6+K.y*30.)); a=ss(.2,.08,d)*ss(1.,.92,abs(q.x)); h=.02+.02*(1.-d*5.); c=col*(.8+.5*vnoise(q*vec2(9.,3.))); }
  if(a<.01) discard; o0=vec4(hb+h-.012,0.,k<.5?1.:.3,a); o1=vec4(sqrt(max(c,0.)),a); }`;

const RESOLVE = /* glsl */`
layout(location=0) out vec4 o0; layout(location=1) out vec4 o1;  // o0: sqrt albedo, cavity AO   o1: normal xz, roughness, wet
uniform sampler2D uH,uC; uniform vec2 uSize,uRes;
float H(vec2 p){ return texture(uH,p).r; }
void main(){ vec2 e=1./uRes, m=uSize/uRes; float c=H(v); float hx=(H(v+vec2(e.x,0.))-H(v-vec2(e.x,0.)))/(2.*m.x),hy=(H(v+vec2(0.,e.y))-H(v-vec2(0.,e.y)))/(2.*m.y);
  vec4 s=texture(uH,v),k=texture(uC,v); float wat=ss(.8,1.,s.g); vec3 n=normalize(vec3(-hx,1.05,-hy)*vec3(1.-wat,1.,1.-wat));
  float occ=0.,hi=0.; for(int r=0;r<3;r++){ float R=r==0?.05:r==1?.13:.34; for(int i=0;i<8;i++){ float a=(float(i)+float(r)*.37)*.785398; float d=H(v+vec2(cos(a),sin(a))*R/uSize)-c; occ+=max(0.,d/R-.04)*(r==0?1.1:r==1?1.2:1.); hi+=max(0.,-d/R-.02)*(r==0?1.:.6); } }
  float ao=exp(-occ*.42); vec3 al=k.rgb*k.rgb; al*=mix(vec3(.58,.56,.62),vec3(1.),ss(.2,.95,ao)); al*=1.+.32*(1.-exp(-hi*.22))*(1.-wat); // cool dark creases, sun-worn edges
  o0=vec4(sqrt(al),ao); o1=vec4(n.x*.5+.5,n.z*.5+.5,k.a,s.g); }`;

const C = (...h: string[]) => h.map(x => { const c = new THREE.Color(x); return new THREE.Vector3(c.r, c.g, c.b); }); // sRGB hex -> linear
//               setts A     B         warm      cool      earth lo  earth hi  ash       inlay     growth lo growth hi water     growth accent
const PAL = [C('#696459', '#605e58', '#685c4e', '#595b5e', '#3a3126', '#5a4c38', '#5c5a58', '#94793f', '#2f3d20', '#50602f', '#3c5560', '#6f743b'),
             C('#64616a', '#595862', '#675d5e', '#50525c', '#373133', '#52494a', '#6c676a', '#74383a', '#393039', '#574a52', '#3a3550', '#74566a')];

export function bakeLane(r: THREE.WebGLRenderer, lane: 0 | 1, H: number): LaneTex {
  const W = H >> 1, size = new THREE.Vector2(LANE_W, LANE_Z1 - LANE_Z0), org = new THREE.Vector2(LANE_CX[lane] - LANE_W / 2, LANE_Z0);
  const U = { uOrg: { value: org }, uSize: { value: size }, uCx: { value: LANE_CX[lane] }, uOut: { value: lane ? 1 : -1 }, uBio: { value: lane }, uSeed: { value: lane ? 4.7 : 1.3 }, uPal: { value: PAL[lane] }, uPlan: { value: null as any }, uBase: { value: null as any }, uRnd };
  const pw = 160, ph = 352, tp = target(pw, ph), pm = passMat(PLAN + 'uniform vec2 uOrg,uSize; uniform float uCx; out vec4 o; void main(){ vec2 x=uOrg+v*uSize; vec4 q=plan(vec2((x.x-uCx)*uOut,x.y)); o=vec4(q.x,q.y,(q.z+1.)*.25,q.w); }', U);
  runPass(r, pm, tp); const plan = new Uint8Array(pw * ph * 4); r.readRenderTargetPixels(tp, 0, 0, pw, ph, plan); U.uPlan.value = tp.texture;
  const a = target(W, H, { half: true, count: 2 }), mm = passMat(PLAN + MAIN, U); runPass(r, mm, a);
  const base = target(W >> 1, H >> 1, { half: true }), cp = passMat('uniform sampler2D t; out vec4 o; void main(){ o=texture(t,v); }', { t: { value: a.textures[0] } }); runPass(r, cp, base); U.uBase.value = base.texture;
  // stamps, back to front: turf dark->light, pebbles, twigs, flowers, petals
  let s = 7 + lane * 1000; const rnd = () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const A: number[] = [], B: number[] = [], put = (k: number, n: number, s0: number, s1: number, st = 1) => { for (let i = 0; i < n; i++) { A.push((rnd() - 0.5) * (LANE_W + 0.4), LANE_Z0 + rnd() * size.y, s0 + rnd() * rnd() * (s1 - s0), rnd() * 6.2832); B.push(k, rnd(), i / n, st); } };
  put(1, 2600, 0.025, 0.13); put(0, lane ? 9000 : 13000, 0.17, lane ? 0.36 : 0.34); put(4, 90, 0.12, 0.3, 0.4); put(3, lane ? 500 : 900, 0.045, 0.085); put(2, lane ? 800 : 2600, 0.035, lane ? 0.085 : 0.062);
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('iA', new THREE.InstancedBufferAttribute(new Float32Array(A), 4)); g.setAttribute('iB', new THREE.InstancedBufferAttribute(new Float32Array(B), 4)); g.instanceCount = A.length / 4;
  const sm = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: STAMP_V, fragmentShader: STAMP_F, uniforms: U, transparent: true, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, side: THREE.DoubleSide });
  const mesh = new THREE.Mesh(g, sm); mesh.frustumCulled = false; const sc = new THREE.Scene(); sc.add(mesh); renderInto(r, sc, new THREE.Camera(), a);
  const o = target(W, H, { count: 2, mips: true, aniso: 8 }), rm = passMat(RESOLVE, { uH: { value: a.textures[0] }, uC: { value: a.textures[1] }, uSize: { value: size }, uRes: { value: new THREE.Vector2(W, H) } }); runPass(r, rm, o);
  a.dispose(); base.dispose(); cp.dispose(); tp.dispose(); g.dispose(); sm.dispose(); mm.dispose(); pm.dispose(); rm.dispose();
  return { albedo: o.textures[0], normal: o.textures[1], plan, pw, ph, drop: () => o.dispose() };
}
