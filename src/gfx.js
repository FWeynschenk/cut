// Everything on screen: the lamp in its room, the loose glass in front of it, and the glow.
import { R, tris } from './geom.js';
import { PW, PH, RAD, panes, picture, view, light } from './lamp.js';

let gl, canvas, bg, glass, down, upS, final, texId, texLead, texCol, texLit, litData, vao, buf, scene, bloom = [], hdr;
const CAP = 180000, F = 13, data = new Float32Array(CAP * F); let nv = 0;
export const fx = { t: 0, shake: 0, flash: 0, hurt: 0, slow: 0, gain: 1, calm: 0, exposure: 1, dawn: 0 };
export const lamps = [], shades = [];                          // lights in front of the glass, shadows behind it

const MAP = `const float RAD=${RAD.toFixed(3)},PW=${PW}.,PH=${PH}.,Y0=-.035,SC=.885/860.,KE=.062; float wid(float y){return .5+.17*y;} `;
const HEAD = `#version 300 es
precision highp float; precision highp int;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){return n(p)*.53+n(p*2.1+7.)*.27+n(p*4.3+3.)*.13+n(p*8.7)*.07;}
// Milky glass: streaks of white and of deep colour, drawn out in one direction.
vec3 opal(vec3 c,vec2 q,float r,out float relief){ float a=r*3.14159,s=sin(a),k=cos(a); vec2 v=vec2(q.x*k-q.y*s,q.x*s+q.y*k),w=v*vec2(.007,.031)+r*37.; w+=vec2(fbm(w*1.7),fbm(w*1.7+9.))*1.5; float f=fbm(w*1.6),g=fbm(w*3.3+4.); relief=f*.7+g*.3;
  vec3 milk=mix(c,vec3(1.,.95,.86),.27),dk=c*c*1.02; c=mix(dk,milk,smoothstep(.24,.70,f)); c=mix(c,c*vec3(1.12,1.,.80),g); return c*(.80+.40*g); }
`;
const FULL = `#version 300 es
out vec2 uv; void main(){ vec2 p=vec2(gl_VertexID%2*4-1,gl_VertexID/2*4-1); uv=p*.5+.5; gl_Position=vec4(p,0,1);} `;

const BG = HEAD + MAP + `in vec2 uv; out vec4 o; uniform highp sampler2D I,D,C,E; uniform vec4 V; uniform vec2 sh; uniform float t,share,gain,calm; uniform vec4 L[28]; uniform vec4 K[28]; uniform vec4 S[18]; uniform int nl,ns; uniform float snow,dawn;
float rain(vec2 p){ vec2 q=p*vec2(46.,7.); float c=floor(q.x); q.y-=t*(1.3+h(vec2(c,1.))*1.6)+h(vec2(c,4.))*9.; float d=fract(q.y); return smoothstep(.0,.08,d)*smoothstep(.5,.08,d)*smoothstep(.5,.2,abs(fract(q.x)-.5))*step(.62,h(vec2(c,floor(q.y)))); }
float flakes(vec2 p){ float s=0.; for(int i=0;i<3;i++){ float k=float(i); vec2 q=p*(5.+k*3.5); q.y-=t*(.9+k*.35); q.x+=sin(t*.5+k*2.+q.y*.7)*.45; vec2 c=floor(q),f=fract(q)-.5; f+=vec2(h(c+k),h(c+k+7.))*.6-.3; s+=smoothstep(.17,.05,length(f))*step(.35,h(c+k+3.)); } return s; }
vec3 windowLight(vec2 p){ vec2 a=abs(p); float fr=smoothstep(1.02,.99,a.x)*smoothstep(1.02,.99,a.y); float bars=smoothstep(.03,.06,abs(p.x))*smoothstep(.02,.04,abs(abs(p.y+.1)-.45)); float cl=fbm(p*1.6+t*.01); vec3 c=mix(vec3(.05,.085,.17),vec3(.20,.29,.46),cl*(.9-.35*p.y)); c=mix(c,mix(vec3(1.25,.62,.26),vec3(.62,.42,.62),smoothstep(.9,-.8,p.y+.25*cl)),dawn); c+=vec3(1.6,1.0,.5)*exp(-length((p-vec2(.25,.75))*vec2(.9,1.6))*2.2)*dawn; c+=vec3(.5,.62,.85)*smoothstep(.17,.13,length((p-vec2(.42,-.52))*vec2(1.,1.7)))*.9*(1.-.8*dawn); c+=vec3(.25,.34,.5)*(snow>1.5?0.:snow>.5?flakes(p)*1.5:rain(p))*(1.-dawn); return c*fr*bars; }
vec3 room(vec2 q){ vec2 p=vec2((q.x-.5)*1.7778,q.y); float lit=share*(.45+.55*gain);
  float d=length((p-vec2(0.,.55))*vec2(.8,1.)); vec3 lampC=vec3(1.,.62,.30)*lit;
  vec2 w=vec2(p.x*5.2,p.y*3.4); w.x+=.5*mod(floor(w.y),2.); vec2 f=fract(w)-.5; float stem=smoothstep(.035,.0,abs(f.x-.16*sin(f.y*6.28))); float leaf=smoothstep(.02,.0,length(f*vec2(1.,1.9)-vec2(.17*sign(f.y),.0))-.16); float paper=.85+.13*max(stem,leaf*.8)+.2*fbm(p*9.);
  vec3 c=mix(vec3(.036,.042,.074),vec3(.115,.074,.070),dawn)*paper*(1.1-.35*p.y); c+=vec3(.34,.16,.07)*dawn*paper*exp(-length((p-vec2(-1.02,.3))*vec2(.8,1.))*1.7); c+=vec3(.20,.105,.055)*paper*lampC*2.2*exp(-d*1.15);
  vec2 wn=(p-vec2(-1.02,.30))/vec2(.30,.56); vec3 wl=windowLight(wn); vec2 aw=abs(wn); c=mix(c,wl*.75+lampC*.05,step(max(aw.x,aw.y),1.)); float fr=step(max(aw.x-.0,aw.y),1.09)*step(1.,max(aw.x,aw.y)); c=mix(c,vec3(.035,.028,.03)+lampC*.16*exp(-d),fr); c+=vec3(.05,.08,.14)*exp(-length((p-vec2(-1.02,.3))*vec2(1.4,1.))*2.2)*.5;
  float ty=1.30; if(q.y>ty){ float z=1./(q.y-ty+.16); vec2 g=vec2(p.x*z*.55,z); float grain=fbm(vec2(g.x*2.2+fbm(g*vec2(1.,3.)),g.y*9.)); vec3 wd=mix(vec3(.028,.017,.013),vec3(.070,.040,.026),grain); float pool=exp(-pow(length(vec2(p.x*.95,(q.y-1.50)*2.8)),2.)*1.1); c=wd*(.6+vec3(1.,.66,.36)*lit*11.*pool)+vec3(.020,.032,.060)*exp(-pow((p.x+1.0+.35*(q.y-ty))*2.6,2.))*1.6; c+=vec3(1.,.55,.22)*lit*.06*exp(-pow(p.x*2.,2.))*smoothstep(.5,.0,q.y-ty); c*=1.-.75*exp(-pow(length(vec2(p.x*2.1,(q.y-1.485)*9.)),2.)); }
  // stem and foot
  float y=q.y; float r=.028+.018*exp(-pow((y-1.10)*16.,2.))+.012*exp(-pow((y-1.20)*22.,2.))+.030*smoothstep(1.24,1.36,y)+.26*pow(clamp((y-1.34)/.13,0.,1.),2.2); if(y>.86&&y<1.475+.02*sqrt(max(0.,1.-pow(p.x/.33,2.)))){ float s=p.x/r; if(abs(s)<1.){ float nz=sqrt(1.-s*s); float rib=.5+.5*sin(asin(s)*(y>1.32?16.:7.)+y*(y>1.32?0.:26.)); vec3 br=vec3(.050,.034,.022)*(.7+.6*rib); br+=vec3(.05,.08,.14)*pow(max(0.,-s*.85+nz*.35),6.)*1.3; br+=vec3(1.,.55,.24)*lit*(.22*pow(nz,2.)*rib*smoothstep(1.45,.95,y)+.10*nz); br=mix(br,br*vec3(.6,1.,.85),.4*fbm(vec2(s*3.,y*20.))); c=br; } }
  return c; }
void main(){ vec2 u=vec2(uv.x,1.-uv.y); u=(u-.5-sh)/V.y+V.zw; float cam=V.x,w=wid(u.y),s=(u.x-.5)/w; vec3 c=room(u); float aa=1.5/(1280.*V.y);
  // crown on top
  if(u.y<.03){ float yy=(u.y+.20)/.23; float cw=yy>0.?mix(.075,.505,pow(clamp(yy,0.,1.),.62)):0.; float k=(u.x-.5)/max(cw,.001); float yb=.028-KE*(1.-sqrt(max(0.,1.-k*k)))*yy; if(abs(k)<1.&&u.y<yb+.004){ float nz=sqrt(1.-k*k),th=asin(k); float rb=.5+.5*cos((th+cam/RAD)*26.); float rg=.5+.5*sin(yy*34.); vec3 br=vec3(.045,.032,.022)*(.5+.8*rb+.4*rg)*nz; br+=vec3(.05,.085,.15)*pow(max(0.,-k*.8+nz*.45),5.)*(.6+rb); br+=vec3(1.,.55,.22)*share*.09*smoothstep(.75,1.,rb)*nz*smoothstep(.2,1.,yy); c=br; } float fr=length((u-vec2(.5,-.235))*vec2(1.7778,1.)); if(fr<.045){ float nz=sqrt(1.-fr*fr/.002025); c=vec3(.05,.036,.024)*(.4+nz)+vec3(.10,.15,.25)*pow(max(0.,dot(normalize(vec3((u-vec2(.5,-.235))*vec2(1.7778,1.)/.045,nz)),normalize(vec3(-.7,-.5,.6)))),16.); } }
  if(abs(s)<1.){ float th=asin(s),ct=cos(th); vec2 q=vec2(cam+th*RAD,(u.y-Y0-KE*ct)/SC);
    if(q.y>-14.&&q.y<866.){ vec2 a=vec2(q.x/PW,q.y/PH); vec2 dx=vec2(dFdx(th)*RAD/PW,dFdx(q.y)/PH),dy=vec2(dFdy(th)*RAD/PW,dFdy(q.y)/PH);
      ivec2 is=textureSize(I,0); ivec2 ip=ivec2(int(floor(fract(a.x)*float(is.x))),clamp(int(a.y*float(is.y)),0,is.y-1)); ivec2 ic=ivec2(texelFetch(I,ip,0).rg*255.+.5); int id=ic.x+ic.y*256; ivec2 pc=ivec2(id%64,id/64); vec4 pcol=texelFetch(C,pc,0); vec4 lt=texelFetch(E,pc,0); float lit=lt.r*1.0,hot=lt.g*2.;
      float rl; vec3 g=opal(pcol.rgb,q,pcol.a,rl); float lead=textureGrad(D,a,dx,dy).r; float le=smoothstep(.28,.72,lead);
      // bulbs behind the shade
      vec2 b1=vec2(s*.72,u.y-.50)*vec2(1.25,1.25),b2=vec2(s+.42,u.y-.64)*vec2(2.1,2.),b3=vec2(s-.42,u.y-.62)*vec2(2.1,2.); float glow=.44+.50*exp(-dot(b1,b1)*4.6)+.26*exp(-dot(b2,b2)*8.)+.26*exp(-dot(b3,b3)*8.); glow*=.32+.68*pow(ct,.6);
      float cover=1.; for(int i=0;i<ns;i++){ vec2 d=q-S[i].xy; float l=length(d)/S[i].z; cover*=1.-S[i].w*smoothstep(1.35,.55,l); }
      float fl=1.+.018*sin(t*13.)+.012*sin(t*29.7);
      vec3 bulb=vec3(1.20,1.0,.74)*glow*fl*(lit*cover)*gain; vec3 burst=vec3(1.5,1.2,.85)*hot*(.25+.75*cover)*(.4+.6*glow);
      vec3 moon=mix(vec3(.070,.100,.180),vec3(.26,.17,.12),dawn)*(.55+.55*ct);
      vec3 spill=vec3(0); float occ=0.; for(int i=0;i<nl;i++){ vec2 d=q-L[i].xy; float l2=dot(d,d)/(L[i].z*L[i].z); if(l2<9.){ float e=exp(-l2*1.6); spill+=K[i].rgb*e; occ=max(occ,L[i].w*exp(-l2*2.6)); } }
      bulb*=1.-.80*occ; vec3 lum=bulb+burst+moon+spill; c=g*lum; { float y=dot(c,vec3(.32,.55,.13)); c=mix(c,y*mix(vec3(.62,.74,1.12),vec3(.95,.86,.98),smoothstep(.05,.5,y)),calm*.36); }
      // the surface of the glass: every pane tilts a little, so the window breaks up in it
      vec2 tilt=vec2(fract(pcol.a*17.3),fract(pcol.a*41.7))-.5; vec2 grd=vec2(dFdx(rl),dFdy(rl)); vec2 rp=vec2((s+.60)/.17,(u.y-.36)/.27)+tilt*vec2(.75,.55)+(rl-.5)*vec2(.28,.16); vec3 refl=windowLight(rp)*.30+vec3(.10,.14,.22)*.10*pow(1.-ct,2.); c+=refl*(1.-.5*lit);
      vec2 e=vec2(2.2/PW,2.2/PH); float gx=textureLod(D,a+vec2(e.x,0),1.).r-textureLod(D,a-vec2(e.x,0),1.).r,gy=textureLod(D,a+vec2(0,e.y),1.).r-textureLod(D,a-vec2(0,e.y),1.).r; vec3 N=normalize(vec3(-gx,-gy,.55)); vec3 metal=vec3(.026,.018,.013)+vec3(.42,.26,.14)*(pow(max(0.,dot(N,normalize(vec3(-.6,-.6,.5)))),9.)*vec3(.30,.45,.8)*.55)+(bulb*.10+burst*.25)*vec3(.8,.42,.18)+spill*vec3(.55,.36,.22)*(.35+max(0.,-gy));
      c*=1.-.93*lt.b; c=mix(c,metal,le); }
    else if(q.y>=866.){ float z=(q.y-866.)/26.; if(z<1.){ float p=1.-abs(z-.4)*1.5; c=vec3(.050,.034,.022)*(.4+p)+vec3(.10,.14,.24)*pow(max(0.,p),8.)*.8*smoothstep(-.1,-.7,s)+vec3(1.,.55,.22)*share*.10*p*ct+vec3(.30,.17,.08)*pow(max(0.,p),5.)*.35*ct; }
      else if(z<3.6){ float sw=.10*sin(t*1.3+floor(q.x/27.)*.35); float k=fract(q.x/27.)-.5; vec2 bd=vec2(k*27.*ct+sw*z*3.,(z-2.15)*20.); float d=length(bd); float th1=smoothstep(1.6,.6,abs(bd.x))*step(z,2.)*.5; c=mix(c,vec3(.12,.07,.04),th1); vec3 bc=mix(vec3(.75,.30,.07),vec3(.12,.42,.36),step(.5,fract(floor(q.x/27.)*.5))); float hl=smoothstep(8.,0.,length(bd-vec2(-3.,-3.5))); vec3 bead=bc*(.10+share*.85*smoothstep(11.,-3.,bd.y+5.))+vec3(.35,.42,.55)*hl*.35; c=mix(c,bead,smoothstep(10.2,8.8,d)*smoothstep(0.,.25,ct)); c+=bc*share*.10*exp(-d*.06)*ct; } }
  }
  o=vec4(c,1);} `;

const GV = `#version 300 es
layout(location=0) in vec3 a0; layout(location=1) in vec2 a1; layout(location=2) in vec4 a2; layout(location=3) in vec4 a3; out vec2 q; out vec4 col; out vec4 k; out float sx; uniform vec4 V; uniform vec2 sh; ` + MAP + `
void main(){ float th=clamp((a0.x-V.x)/RAD,-1.55,1.55),c=cos(th),l=1.+a0.z; float v=Y0+a0.y*SC+KE*c*l,u=.5+wid(v)*sin(th)*l; vec2 p=(vec2(u,v)-V.zw)*V.y+sh; q=a1; col=a2; k=a3; sx=th; gl_Position=vec4(p.x*2.,-p.y*2.,0,1);} `;
const GF = HEAD + `in vec2 q; in vec4 col; in vec4 k; in float sx; out vec4 o; uniform float t,share;
void main(){ float kind=k.x,ac=k.y; 
  if(kind<.5){ float rl; vec3 g=opal(col.rgb,q*1.35,k.z,rl); float glow=col.a; vec3 lum=vec3(1.08,1.,.88)*glow*1.12+vec3(.05,.07,.12)+vec3(1.1,.95,.72)*share*.12; vec3 c=g*lum; float sp=pow(max(0.,1.-abs(fract(q.x*.011+q.y*.017+k.z)-.5)*3.2),6.); c+=vec3(.7,.8,1.)*sp*.10*(.4+rl); c+=k.y*vec3(.95,.75,.5); o=vec4(c*k.w,k.w*.95); }
  else if(kind<1.5){ float a=abs(ac),w=fwidth(ac); float cov=smoothstep(1.,1.-max(w,.18)*1.4,a); float nz=sqrt(max(0.,1.-a*a)); vec3 m=vec3(.022,.015,.012)+vec3(.30,.40,.62)*pow(max(0.,nz*.75-ac*.5),10.)*.20+col.rgb*col.a*.10*(1.-nz); m+=k.z*vec3(1.6,1.2,.7); o=vec4(m,1.)*cov*k.w; }
  else if(kind>2.5){ float a=abs(ac); float f=smoothstep(1.,k.z,a)*k.w; o=vec4(col.rgb*col.a*f,f); }
  else { float a=abs(ac); float f=exp(-a*a*5.)*smoothstep(1.,.7,a); o=vec4(col.rgb*col.a*f*k.w,0.); } } `;

const DOWN = `#version 300 es
precision highp float; in vec2 uv; out vec4 o; uniform sampler2D T; uniform vec2 px; uniform float first; vec3 s(vec2 d){ return min(texture(T,uv+d*px).rgb,vec3(12.)); }
void main(){ vec3 a=s(vec2(-1,-1))+s(vec2(1,-1))+s(vec2(-1,1))+s(vec2(1,1)); vec3 b=s(vec2(-2,-2))+s(vec2(2,-2))+s(vec2(-2,2))+s(vec2(2,2)); vec3 c=s(vec2(0,-2))+s(vec2(0,2))+s(vec2(-2,0))+s(vec2(2,0)); vec3 r=a*.125+b*.03125+c*.0625+s(vec2(0))*.125; if(first>.5){ float m=max(r.r,max(r.g,r.b)); r*=smoothstep(.45,1.5,m); } o=vec4(r,1);} `;
const UP = `#version 300 es
precision highp float; in vec2 uv; out vec4 o; uniform sampler2D T; uniform vec2 px; uniform float w; vec3 s(float x,float y){ return texture(T,uv+vec2(x,y)*px).rgb; }
void main(){ o=vec4((s(-1.,-1.)+s(1.,-1.)+s(-1.,1.)+s(1.,1.)+2.*(s(0.,-1.)+s(0.,1.)+s(-1.,0.)+s(1.,0.))+4.*s(0.,0.))/16.*w,1);} `;
const FIN = HEAD + `in vec2 uv; out vec4 o; uniform sampler2D T,B; uniform float t,flash,hurt,slow,exposure; uniform vec2 hero;
void main(){ vec2 d=uv-hero; float ca=(.0005+.0018*slow+.006*hurt)*dot(d,d)*2.; vec2 cv=d*ca*4.; vec3 c=vec3(texture(T,uv+cv).r,texture(T,uv).g,texture(T,uv-cv).b); c+=texture(B,uv).rgb*.26; vec2 v=(uv-.5)*vec2(1.12,1.); c*=1.-dot(v,v)*(.75+.7*slow); c*=exposure*(1.+flash*.10);
  float g=dot(c,vec3(.3,.55,.15)); c=mix(c,vec3(g)*vec3(.80,.92,1.20),slow*.22); c=mix(c,vec3(g*1.4,g*.35,g*.3),hurt*.45);
  c=max(vec3(0),c); c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14)*1.04; c=pow(clamp(c,0.,1.),vec3(.93)); c+=(h(gl_FragCoord.xy+fract(t)*91.)-.5)*.016; o=vec4(c,1);} `;

function shader(type, src) { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; }
function program(v, f) {
  const p = gl.createProgram(), a = shader(gl.VERTEX_SHADER, v), b = shader(gl.FRAGMENT_SHADER, f); gl.attachShader(p, a); gl.attachShader(p, b); gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error(gl.getShaderInfoLog(a) + gl.getShaderInfoLog(b) + gl.getProgramInfoLog(p));
  const u = {}; return { p, u: n => n in u ? u[n] : (u[n] = gl.getUniformLocation(p, n)) };
}
function texture(filter, wrapS = gl.CLAMP_TO_EDGE) { const x = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, x); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrapS); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter === gl.NEAREST ? filter : gl.LINEAR); return x; }
function target(w, h) { const tex = texture(gl.LINEAR), fb = gl.createFramebuffer(); if (hdr) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null); else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0); return { tex, fb, w, h }; }
function resize(w, h) {
  if (scene) { for (const s of [scene, ...bloom]) { gl.deleteTexture(s.tex); gl.deleteFramebuffer(s.fb); } gl.deleteRenderbuffer(scene.rb); gl.deleteFramebuffer(scene.ms); }
  scene = target(w, h); scene.rb = gl.createRenderbuffer(); scene.ms = gl.createFramebuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, scene.rb); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, 4, hdr ? gl.RGBA16F : gl.RGBA8, w, h); gl.bindFramebuffer(gl.FRAMEBUFFER, scene.ms); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, scene.rb);
  bloom = []; for (let i = 0; i < 6; i++) { w = Math.max(2, w >> 1); h = Math.max(2, h >> 1); bloom.push(target(w, h)); }
}

// The picture in use goes to the graphics card, once.
const shown = {};
export function show() {
  let t = shown[picture.name]; if (!t) {
    t = shown[picture.name] = {}; t.id = texture(gl.NEAREST); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, picture.id);
    t.lead = texture(gl.LINEAR_MIPMAP_LINEAR, gl.REPEAT); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, gl.RED, gl.UNSIGNED_BYTE, picture.lead); gl.generateMipmap(gl.TEXTURE_2D); const an = gl.getExtension('EXT_texture_filter_anisotropic'); if (an) gl.texParameteri(gl.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, 4);
    const rows = Math.ceil(panes.length / 64), d = new Uint8Array(64 * rows * 4); panes.forEach((p, i) => d.set([...p.col.map(v => v * 255), p.rnd * 255], i * 4)); t.col = texture(gl.NEAREST); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 64, rows, 0, gl.RGBA, gl.UNSIGNED_BYTE, d);
    t.data = new Uint8Array(64 * rows * 4); t.data.rows = rows; t.lit = texture(gl.NEAREST); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 64, rows, 0, gl.RGBA, gl.UNSIGNED_BYTE, t.data); picture.id.width = picture.lead.width = 0;
  }
  texId = t.id; texLead = t.lead; texCol = t.col; texLit = t.lit; litData = t.data;
}
export function init(c) {
  canvas = c; gl = c.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance', preserveDrawingBuffer: !!window.__keep }); if (!gl) return false;
  hdr = !!gl.getExtension('EXT_color_buffer_float') || !!gl.getExtension('EXT_color_buffer_half_float');
  bg = program(FULL, BG); glass = program(GV, GF); down = program(FULL, DOWN); upS = program(FULL, UP); final = program(FULL, FIN);
  gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
  show();
  vao = gl.createVertexArray(); gl.bindVertexArray(vao); buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, data.byteLength, gl.DYNAMIC_DRAW); [[3, 0], [2, 3], [4, 5], [4, 9]].forEach(([n, o], i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, F * 4, o * 4); }); gl.bindVertexArray(null);
  return true;
}

// ---- the stream of loose glass, in drawing order ----
export const begin = () => { nv = 0; lamps.length = 0; shades.length = 0; };
function vert(x, y, z, u, v, r, g, b, glow, kind, across, rnd, alpha) { if (nv >= CAP) return; const o = nv++ * F; data[o] = x; data[o + 1] = y; data[o + 2] = z; data[o + 3] = u; data[o + 4] = v; data[o + 5] = r; data[o + 6] = g; data[o + 7] = b; data[o + 8] = glow; data[o + 9] = kind; data[o + 10] = across; data[o + 11] = rnd; data[o + 12] = alpha; }
// Panes under a matrix. glow: own light, hot: white-hot 0..1, lead: width of the leading.
export function drawPanes(ps, m, { glow = 1, lift = .02, alpha = 1, hot = 0, lead = 1.9 } = {}) {
  const X = p => m[0] * p[0] + m[2] * p[1] + m[4], Y = p => m[1] * p[0] + m[3] * p[1] + m[5];
  for (const p of ps) { const P = p.pts, T = tris(p), c = p.col, e = glow * p.glow; for (let i = 0; i < T.length; i++) { const q = P[T[i]]; vert(X(q), Y(q), lift, q[0] + p.o[0], q[1] + p.o[1], c[0], c[1], c[2], e, 0, hot, p.rnd, alpha); } }
  if (lead) for (const p of ps) { const P = p.pts, c = p.col, e = glow * p.glow; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length]; line(X(a), Y(a), X(b), Y(b), p.thin || lead, lift, c, e, p.hot ? Math.max(hot, 0) : hot * .4, alpha); } }
}
// The contour of a figure: thick strokes that its own glass later covers from the inside.
export function contour(ps, m, w, c, glow, soft, lift, alpha = 1) {
  const X = p => m[0] * p[0] + m[2] * p[1] + m[4], Y = p => m[1] * p[0] + m[3] * p[1] + m[5];
  for (const p of ps) { const P = p.pts; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length]; band(X(a), Y(a), X(b), Y(b), w, c, glow, soft, lift, alpha); } }
}
export function band(ax, ay, bx, by, w, c, glow, soft, lift, alpha = 1) {
  const dx = bx - ax, dy = by - ay, L = Math.hypot(dx, dy) || 1, ux = dx / L * w * .6, uy = dy / L * w * .6, nx = -dy / L * w, ny = dx / L * w; ax -= ux; ay -= uy; bx += ux; by += uy;
  const q = (x, y, s) => vert(x + nx * s, y + ny * s, lift, 0, 0, c[0], c[1], c[2], glow, 3, s, soft, alpha); q(ax, ay, 1); q(ax, ay, -1); q(bx, by, 1); q(bx, by, 1); q(ax, ay, -1); q(bx, by, -1);
}
export function line(ax, ay, bx, by, w, lift, c, glow = 0, hot = 0, alpha = 1) {
  const dx = bx - ax, dy = by - ay, L = Math.hypot(dx, dy) || 1, ux = dx / L * w * .55, uy = dy / L * w * .55, nx = -dy / L * w, ny = dx / L * w, flip = nx + ny > 0 ? 1 : -1; ax -= ux; ay -= uy; bx += ux; by += uy;
  const q = (x, y, s) => vert(x + nx * s, y + ny * s, lift, 0, 0, c[0], c[1], c[2], glow, 1, s * flip, hot, alpha); q(ax, ay, 1); q(ax, ay, -1); q(bx, by, 1); q(bx, by, 1); q(ax, ay, -1); q(bx, by, -1);
}
// A streak of light: pts [x, y, half width, strength]
export function streak(pts, c, glow = 1, lift = .02) {
  for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L, q = (p, s) => vert(p[0] + nx * s * p[2], p[1] + ny * s * p[2], lift, 0, 0, c[0], c[1], c[2], glow, 2, s, 0, p[3] ?? 1); q(a, 1); q(a, -1); q(b, 1); q(b, 1); q(a, -1); q(b, -1); }
}
export function dot(x, y, r, c, glow = 1, lift = .02) { for (let i = 0; i < 8; i++) { const a = i / 8 * 6.2832, b = (i + 1) / 8 * 6.2832; vert(x, y, lift, 0, 0, c[0], c[1], c[2], glow, 2, 0, 0, 1); vert(x + Math.cos(a) * r, y + Math.sin(a) * r, lift, 0, 0, c[0], c[1], c[2], glow, 2, 1, 0, 1); vert(x + Math.cos(b) * r, y + Math.sin(b) * r, lift, 0, 0, c[0], c[1], c[2], glow, 2, 1, 0, 1); } }
export const lampAt = (x, y, r, c, power, occ = 0) => { if (lamps.length < 28) lamps.push([x, y, r, occ, c[0] * power, c[1] * power, c[2] * power, 0]); };
export const shadeAt = (x, y, r, a) => { if (shades.length < 18) shades.push([x, y, r, a]); };

const bind = (P, unit, name, tex) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, tex); gl.uniform1i(P.u(name), unit); };
const tri = () => gl.drawArrays(gl.TRIANGLES, 0, 3);
export function render(hero = [.5, .5]) {
  const w = canvas.width, h = canvas.height; if (!scene || scene.w !== w || scene.h !== h) resize(w, h);
  const s = fx.shake, sh = [R(-s, s) / 1280 + view.sx, R(-s, s) / 720 + view.sy], V = [view.cam, view.zoom, view.cx, view.cy];
  panes.forEach((p, i) => { litData[i * 4] = Math.min(255, p.lit * 255); litData[i * 4 + 1] = Math.min(255, p.hot * 127); litData[i * 4 + 2] = p.hole ? 255 : 0; }); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, texLit); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 64, litData.rows, gl.RGBA, gl.UNSIGNED_BYTE, litData);
  gl.bindFramebuffer(gl.FRAMEBUFFER, scene.ms); gl.viewport(0, 0, w, h); gl.disable(gl.BLEND); gl.bindVertexArray(null); gl.useProgram(bg.p);
  bind(bg, 0, 'I', texId); bind(bg, 1, 'D', texLead); bind(bg, 2, 'C', texCol); bind(bg, 3, 'E', texLit); gl.uniform4f(bg.u('V'), ...V); gl.uniform2f(bg.u('sh'), ...sh); gl.uniform1f(bg.u('t'), fx.t % 1000); gl.uniform1f(bg.u('share'), light.share); gl.uniform1f(bg.u('gain'), fx.gain); gl.uniform1f(bg.u('calm'), fx.calm); gl.uniform1f(bg.u('snow'), { owl: 1, poppy: 2 }[picture.name] || 0);
  gl.uniform1f(bg.u('dawn'), fx.dawn); gl.uniform1i(bg.u('nl'), lamps.length); gl.uniform1i(bg.u('ns'), shades.length); if (lamps.length) { gl.uniform4fv(bg.u('L[0]'), lamps.flatMap(l => l.slice(0, 4))); gl.uniform4fv(bg.u('K[0]'), lamps.flatMap(l => l.slice(4))); } if (shades.length) gl.uniform4fv(bg.u('S[0]'), shades.flat()); tri();
  gl.useProgram(glass.p); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.uniform4f(glass.u('V'), ...V); gl.uniform2f(glass.u('sh'), ...sh); gl.uniform1f(glass.u('t'), fx.t % 1000); gl.uniform1f(glass.u('share'), light.share); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, data, 0, nv * F); gl.drawArrays(gl.TRIANGLES, 0, nv); gl.bindVertexArray(null); gl.disable(gl.BLEND);
  gl.bindFramebuffer(gl.READ_FRAMEBUFFER, scene.ms); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, scene.fb); gl.blitFramebuffer(0, 0, w, h, 0, 0, w, h, gl.COLOR_BUFFER_BIT, gl.NEAREST);
  gl.useProgram(down.p); let src = scene; bloom.forEach((b, i) => { gl.bindFramebuffer(gl.FRAMEBUFFER, b.fb); gl.viewport(0, 0, b.w, b.h); bind(down, 0, 'T', src.tex); gl.uniform2f(down.u('px'), 1 / src.w, 1 / src.h); gl.uniform1f(down.u('first'), i ? 0 : 1); tri(); src = b; });
  gl.useProgram(upS.p); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); for (let i = bloom.length - 1; i > 0; i--) { const a = bloom[i], b = bloom[i - 1]; gl.bindFramebuffer(gl.FRAMEBUFFER, b.fb); gl.viewport(0, 0, b.w, b.h); bind(upS, 0, 'T', a.tex); gl.uniform2f(upS.u('px'), 1 / a.w, 1 / a.h); gl.uniform1f(upS.u('w'), .9); tri(); } gl.disable(gl.BLEND);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, w, h); gl.useProgram(final.p); bind(final, 0, 'T', scene.tex); bind(final, 1, 'B', bloom[0].tex); for (const k of ['flash', 'hurt', 'slow', 'exposure']) gl.uniform1f(final.u(k), fx[k]); gl.uniform1f(final.u('t'), fx.t % 1000); gl.uniform2f(final.u('hero'), hero[0], 1 - hero[1]); tri(); gl.activeTexture(gl.TEXTURE0);
}
export const stats = () => ({ nv, panes: panes.length });
