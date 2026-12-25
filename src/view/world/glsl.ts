// GLSL shared by the world's bakes and materials.

/** noise for the one-off bakes */
export const NOISE = /* glsl */`
uniform sampler2D uRnd;                           // 256 px of random numbers: far cheaper to compile than integer hashes
float gPer=0.;                                    // >0: lattice period (tileable bakes, needs #define TILED)
vec2 lat(vec2 i){ return gPer>0.?mod(i,gPer):i; }
vec2 h22(vec2 i){ return texelFetch(uRnd,ivec2(lat(i))&255,0).rg; }
float h12(vec2 i){ return texelFetch(uRnd,ivec2(lat(i))&255,0).b; }
#ifdef TILED
float vnoise(vec2 p){ vec2 i=floor(p),f=p-i; f=f*f*f*(f*(f*6.-15.)+10.); return mix(mix(h12(i),h12(i+vec2(1,0)),f.x),mix(h12(i+vec2(0,1)),h12(i+vec2(1,1)),f.x),f.y); }
#else
float vnoise(vec2 p){ vec2 i=floor(p),f=p-i; f=f*f*f*(f*(f*6.-15.)+10.); return textureLod(uRnd,(i+f+.5)/256.,0.).a; }
#endif
float fbm(vec2 p,int oct){ float s=0.,a=.5,t=0.,g=gPer; for(int i=0;i<6;i++){ if(i>=oct) break; s+=a*vnoise(p); t+=a; a*=.5; p=p*2.+vec2(g>0.?0.:17.3,g>0.?0.:9.1); gPer*=2.; } gPer=g; return s/t; }
vec2 fbm2(vec2 p,int oct){ return vec2(fbm(p,oct),fbm(p+vec2(gPer>0.?floor(gPer*.5):37.,gPer>0.?floor(gPer*.33):11.),oct)); }
float ridge(vec2 p,int oct){ float s=0.,a=.5,t=0.,g=gPer; for(int i=0;i<6;i++){ if(i>=oct) break; s+=a*(1.-abs(vnoise(p)*2.-1.)); t+=a; a*=.5; p=p*2.+vec2(g>0.?0.:5.3,g>0.?0.:3.7); gPer*=2.; } gPer=g; return s/t; }
float sat(float x){ return clamp(x,0.,1.); }
float ss(float a,float b,float x){ return smoothstep(a,b,x); }
mat2 rot2(float a){ float c=cos(a),s=sin(a); return mat2(c,s,-s,c); }
// Voronoi with exact border distance. xy: vector to the centre, z: distance to the nearest border, w: hash of the cell
vec4 voro(vec2 p,float jit,out vec2 cell){ vec2 n=floor(p),f=p-n,mg=vec2(0),mr=vec2(0); float md=8.;
  for(int j=-1;j<=1;j++) for(int i=-1;i<=1;i++){ vec2 g=vec2(i,j),r=g+.5+(h22(n+g)-.5)*jit-f; float d=dot(r,r); if(d<md){ md=d; mr=r; mg=g; } }
  float b=8.; for(int j=-2;j<=2;j++) for(int i=-2;i<=2;i++){ vec2 g=mg+vec2(i,j),r=g+.5+(h22(n+g)-.5)*jit-f; vec2 q=r-mr; if(dot(q,q)>1e-5) b=min(b,dot(.5*(mr+r),normalize(q))); }
  cell=n+mg; return vec4(mr,b,h12(cell+71.)); }
// Hand-laid courses: rows along y, blocks of uneven width along x. returns inside distance to the rounded block edge (m); id, local coords (m), half size (m)
float courses(vec2 p,float rowH,float w,float jr,float jw,float rad,out vec2 id,out vec2 lp,out vec2 hs){
  float q=p.y/rowH,r=floor(q); float j0=r+(h12(vec2(r,3.))-.5)*jr,j1=r+1.+(h12(vec2(r+1.,3.))-.5)*jr; if(q<j0){ r-=1.; j1=j0; j0=r+(h12(vec2(r,3.))-.5)*jr; } else if(q>j1){ r+=1.; j0=j1; j1=r+1.+(h12(vec2(r+1.,3.))-.5)*jr; }
  float ww=w*(.85+.3*h12(vec2(r,9.))); if(gPer>0.) ww=w; float u=p.x/ww+(gPer>0.?mod(r,2.)*.5:h12(vec2(r,5.))*7.),c=floor(u); float k0=c+(h12(vec2(c,r))-.5)*jw,k1=c+1.+(h12(vec2(c+1.,r))-.5)*jw; if(u<k0){ c-=1.; k1=k0; k0=c+(h12(vec2(c,r))-.5)*jw; } else if(u>k1){ c+=1.; k0=k1; k1=c+1.+(h12(vec2(c+1.,r))-.5)*jw; }
  hs=vec2((k1-k0)*ww,(j1-j0)*rowH)*.5; lp=vec2(u-(k0+k1)*.5,0.)*ww; lp.y=(q-(j0+j1)*.5)*rowH; id=vec2(c,r); vec2 d=abs(lp)-hs+rad; return rad-(length(max(d,0.))+min(max(d.x,d.y),0.)); }
float seg(vec2 p,vec2 a,vec2 b){ vec2 q=p-a,e=b-a; return length(q-e*clamp(dot(q,e)/dot(e,e),0.,1.)); }
`;

export const FSVERT = /* glsl */`out vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }`;

/** runtime noise: reads the small tileable noise texture instead of doing maths */
export const RTNOISE = /* glsl */`uniform sampler2D uNoise;`;
