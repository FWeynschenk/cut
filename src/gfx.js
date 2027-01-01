// Everything on screen: the lamp in its room, the loose glass in front of it, and the glow.
import { R, tris } from './geom.js';
import { PW, PH, RAD, FLAT, panes, picture, pictureOf, view, light } from './lamp.js';

let gl, canvas, bg, hallP, houseP, glass, down, upS, final, texId, texLead, texCol, texLit, litData, baked, bakeFb, bakeP, turns, scene, format, bloom = [], hdr;
// One record per stroke or triangle, 22 numbers. The graphics card makes the corners out of it.
const CAP = 40000, F = 22, data = new Float32Array(CAP * F); let nv = 0, turnOf = 0;
export const fx = { t: 0, shake: 0, flash: 0, hurt: 0, slow: 0, gain: 1, calm: 0, exposure: 1, dawn: 0, soft: 0 };
// Fast flicker, or a steady glow for who asked for soft flashes.
export const flick = x => fx.soft ? .5 : Math.sin(x);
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

const BG = HEAD + MAP + `in vec2 uv; out vec4 o; uniform highp sampler2D I,D,C,E; uniform sampler2D G; uniform vec4 V; uniform vec2 sh; uniform float wide; uniform float t,share,gain,calm; uniform vec4 L[28]; uniform vec4 K[28]; uniform vec4 S[18]; uniform int nl,ns; uniform float snow,dawn;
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
void main(){ vec2 u=vec2((uv.x-.5)*wide+.5,1.-uv.y); u=(u-.5-sh)/V.y+V.zw; float cam=V.x,w=wid(u.y),s=(u.x-.5)/w; bool on=false; if(abs(s)<1.){ float y=(u.y-Y0-KE*cos(asin(s)))/SC; on=y>-13.&&y<865.; } vec3 c=on?vec3(0.):room(u);
  // crown on top
  if(u.y<.03){ float yy=(u.y+.20)/.23; float cw=yy>0.?mix(.075,.505,pow(clamp(yy,0.,1.),.62)):0.; float k=(u.x-.5)/max(cw,.001); float yb=.028-KE*(1.-sqrt(max(0.,1.-k*k)))*yy; if(abs(k)<1.&&u.y<yb+.004){ float nz=sqrt(1.-k*k),th=asin(k); float rb=.5+.5*cos((th+cam/RAD)*26.); float rg=.5+.5*sin(yy*34.); vec3 br=vec3(.045,.032,.022)*(.5+.8*rb+.4*rg)*nz; br+=vec3(.05,.085,.15)*pow(max(0.,-k*.8+nz*.45),5.)*(.6+rb); br+=vec3(1.,.55,.22)*share*.09*smoothstep(.75,1.,rb)*nz*smoothstep(.2,1.,yy); c=br; } float fr=length((u-vec2(.5,-.235))*vec2(1.7778,1.)); if(fr<.045){ float nz=sqrt(1.-fr*fr/.002025); c=vec3(.05,.036,.024)*(.4+nz)+vec3(.10,.15,.25)*pow(max(0.,dot(normalize(vec3((u-vec2(.5,-.235))*vec2(1.7778,1.)/.045,nz)),normalize(vec3(-.7,-.5,.6)))),16.); } }
  if(abs(s)<1.){ float th=asin(s),ct=cos(th); vec2 q=vec2(cam+th*RAD,(u.y-Y0-KE*ct)/SC);
    if(q.y>-14.&&q.y<866.){ vec2 a=vec2(q.x/PW,q.y/PH); vec2 dx=vec2(dFdx(th)*RAD/PW,dFdx(q.y)/PH),dy=vec2(dFdy(th)*RAD/PW,dFdy(q.y)/PH);
      ivec2 is=textureSize(I,0); ivec2 ip=ivec2(int(floor(fract(a.x)*float(is.x))),clamp(int(a.y*float(is.y)),0,is.y-1)); ivec2 ic=ivec2(texelFetch(I,ip,0).rg*255.+.5); int id=ic.x+ic.y*256; ivec2 pc=ivec2(id%64,id/64); vec4 pcol=texelFetch(C,pc,0); vec4 lt=texelFetch(E,pc,0); float lit=lt.r*1.0,hot=lt.g*2.;
      float rl; vec3 g;
#ifdef BAKED
      vec4 gb=textureGrad(G,a,dx,dy); g=gb.rgb*gb.rgb*1.25; rl=gb.a;
#else
      g=opal(pcol.rgb,q,pcol.a,rl);
#endif
      float lead=textureGrad(D,a,dx,dy).r; float le=smoothstep(.28,.72,lead);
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

// On a phone the milky streaks of a whole picture are worked out once, when its lamp comes in, in place of for every picture drawn.
const BAKE = HEAD + MAP + `in vec2 uv; out vec4 o; uniform highp sampler2D I,C; void main(){ ivec2 is=textureSize(I,0); ivec2 ic=ivec2(texelFetch(I,ivec2(uv*vec2(is)),0).rg*255.+.5); int id=ic.x+ic.y*256; vec4 pc=texelFetch(C,ivec2(id%64,id/64),0); float rl,r2; vec2 q=uv*vec2(PW,PH); vec3 g=opal(pc.rgb,q,pc.a,rl); float e=smoothstep(PW-150.,PW-4.,q.x); if(e>0.){ vec3 g2=opal(pc.rgb,q-vec2(PW,0.),pc.a,r2); g=mix(g,g2,e); rl=mix(rl,r2,e); } o=vec4(sqrt(clamp(g/1.25,0.,1.)),rl); } `;
function bake(t) {
  if (!baked) { baked = texture(gl.LINEAR_MIPMAP_LINEAR, gl.REPEAT); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, PW, PH, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); bakeFb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, bakeFb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, baked, 0); }
  gl.bindFramebuffer(gl.FRAMEBUFFER, bakeFb); gl.viewport(0, 0, PW, PH); gl.disable(gl.BLEND); gl.bindVertexArray(null); gl.useProgram(bakeP.p); bind(bakeP, 0, 'I', t.id); bind(bakeP, 1, 'C', t.col); tri(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, baked); gl.generateMipmap(gl.TEXTURE_2D);
}

// The hallway. The windows in the doors are cut from the pictures on the lamps themselves.
export const hall = { doors: [], hour: 0 };
const WALL = `const float U=${FLAT}; const vec2 PS=vec2(${PW}.,${PH}.);
float box(vec2 p,vec2 b){ vec2 d=abs(p)-b; return length(max(d,0.))+min(max(d.x,d.y),0.); }
vec3 pic(highp sampler2D I,highp sampler2D D,highp sampler2D C,vec2 q,vec2 g,float lit){ vec2 a=q/PS; ivec2 is=textureSize(I,0); ivec2 ic=ivec2(texelFetch(I,ivec2(int(floor(fract(a.x)*float(is.x))),clamp(int(a.y*float(is.y)),0,is.y-1)),0).rg*255.+.5); int id=ic.x+ic.y*256; vec4 pc=texelFetch(C,ivec2(id%64,id/64),0); float rl; vec3 c=opal(pc.rgb,q,pc.a,rl); float lead=textureGrad(D,a,vec2(g.x,0.)/PS,vec2(0.,g.y)/PS).r;
  vec3 lum=vec3(1.15,1.,.78)*lit+vec3(.05,.07,.12); return mix(c*lum,vec3(.024,.018,.014)+vec3(.10,.06,.03)*lit*.5,smoothstep(.28,.72,lead)); }
vec3 wood(vec2 p,float dark){ float g=fbm(vec2(p.x*.05+fbm(p*vec2(.01,.004))*3.,p.y*.006)); return mix(vec3(.040,.022,.015),vec3(.105,.058,.034),g)*dark; }
float bevel(float d){ return smoothstep(7.,0.,abs(d+5.)); }
`;
const HALL = HEAD + `in vec2 uv; out vec4 o; uniform highp sampler2D I0,D0,C0,I1,D1,C1; uniform vec4 V; uniform vec2 sh; uniform float wide; uniform float t,hour; uniform vec4 L[28]; uniform vec4 K[28]; uniform int nl; uniform vec4 dr[2]; uniform vec4 cl[2]; uniform vec2 cr[2];` + WALL + `float arch(vec2 p){ float r=122.; return max(p.y<250.?length(p-vec2(0.,250.))-r:abs(p.x)-r,p.y-585.); }
vec3 door(int i,vec2 d,vec2 g,out float shine){ shine=0.; vec4 s=dr[i]; vec2 e=d; float c=s.w; bool gap=false; vec3 beam=vec3(1.9,1.35,.75);
  if(c>0.){ vec2 P=cl[i].xy,N=cl[i].zw; float sd=dot(d-P,N)<0.?-1.:1.; float k=c*c*(3.-2.*c); e=d-N*sd*k*150.-vec2(0.,k*k*60.); gap=dot(e-P,N)*sd<0.; }
  if(gap||box(e-vec2(0.,436.),vec2(180.,366.))>0.) { shine=1.; return beam*(c>0.?1.:.12*s.y)*(s.z>.5&&c<=0.?vec3(1.5,.35,.2):vec3(1.))*(.75+.5*exp(-length((d-vec2(0.,380.))*vec2(.006,.003)))); }
  float iron=s.z; vec3 w=wood(e+vec2(float(i)*311.,0.),1.-.35*iron); float a=arch(e); float fl=1.-iron*.35*step(.72,n(vec2(t*7.,float(i))));
  w*=1.+.9*bevel(a-12.)*(e.y<250.?1.:.4)-.5*smoothstep(26.,0.,abs(a-18.)); float pn=box(e-vec2(0.,695.),vec2(118.,66.)); w*=1.+.7*bevel(pn)*step(e.y,695.)-.45*bevel(pn)*step(695.,e.y); float ed=box(e-vec2(0.,436.),vec2(180.,366.)); w*=.7+.3*smoothstep(0.,-9.,ed); w+=iron*vec3(.30,.05,.02)*smoothstep(-30.,0.,ed)*(.7+.3*sin(t*3.))*step(c,0.);
  if(iron>.5){ float b=min(abs(e.y-612.),abs(e.y-96.)); if(b<13.&&abs(e.x)<180.){ float st=length(vec2(mod(e.x+30.,60.)-30.,b)); w=vec3(.085,.095,.120)*(1.25-.07*b)+vec3(.42,.46,.56)*smoothstep(7.5,2.,st); } }
  vec2 kn=e-vec2(i==0?150.:-150.,470.); float kd=length(kn); if(kd<13.){ float z=sqrt(1.-kd*kd/169.); w=vec3(.22,.13,.05)*(.3+z)+vec3(.9,.7,.4)*pow(max(0.,dot(normalize(vec3(kn/13.,z)),normalize(vec3(-.5,-.7,.6)))),12.); }
  if(a<0.){ vec2 q=cr[i]+(e-vec2(0.,350.))*1.22; float gl=(.45+.75*exp(-dot((e-vec2(0.,330.))*vec2(.0065,.0042),(e-vec2(0.,330.))*vec2(.0065,.0042))))*s.y*fl; vec3 c1=i==0?pic(I0,D0,C0,q,g*1.22,gl):pic(I1,D1,C1,q,g*1.22,gl); w=mix(c1,vec3(.03,.022,.016),smoothstep(-7.,-4.,a)); }
  return w; }
void main(){ vec2 u=vec2((uv.x-.5)*wide+.5,1.-uv.y); u=(u-.5-sh)/V.y+V.zw; vec2 q=vec2(V.x+(u.x-.5)*16./9./U,(u.y-.02)/U); vec2 g=vec2(abs(dFdx(q.x)),abs(dFdy(q.y))); vec2 p=q*U;
  vec3 lit=vec3(0); for(int i=0;i<nl;i++){ vec2 d=q-L[i].xy; float l2=dot(d,d)/(L[i].z*L[i].z); if(l2<9.) lit+=K[i].rgb*exp(-l2*1.6); }
  // paper, rail, panels
  vec2 w=vec2(p.x*5.2,p.y*3.4); w.x+=.5*mod(floor(w.y),2.); vec2 f=fract(w)-.5; float stem=smoothstep(.035,.0,abs(f.x-.16*sin(f.y*6.28))),leaf=smoothstep(.02,.0,length(f*vec2(1.,1.9)-vec2(.17*sign(f.y),.0))-.16); float paper=.85+.16*max(stem,leaf*.8)+.2*fbm(p*9.);
  vec3 alb=vec3(.40,.20,.16)*paper,c=vec3(.040,.046,.080)*paper*(1.15-.45*p.y); if(q.y>610.){ vec2 m=vec2(mod(q.x+75.,150.)-75.,q.y-705.); float b=box(m,vec2(56.,60.)); float k=.75+.6*bevel(b)*step(m.y,0.)-.4*bevel(b)*step(0.,m.y); alb=vec3(.26,.14,.09)*k; c=vec3(.030,.026,.034)*k; } if(abs(q.y-606.)<9.||(q.y>782.&&q.y<806.)){ alb=vec3(.34,.19,.11); c=vec3(.050,.042,.048)*(1.3-.05*mod(q.y,20.)); }
  // moonlight from a window behind you
  { vec2 m=vec2(q.x*1.+ (q.y-300.)*.35,q.y-300.); m.x=m.x; float win=smoothstep(8.,-8.,box(m-vec2(0.,40.),vec2(118.,250.)))*smoothstep(3.,14.,abs(m.x))*smoothstep(3.,14.,abs(abs(m.y-40.)-82.)); c+=alb*vec3(.20,.34,.62)*win*.55; }
  vec3 door0=dr[0].y*(1.+3.*dr[0].w)*vec3(1.,.66,.36),door1=dr[1].y*(1.+3.*dr[1].w)*vec3(1.,.66,.36); float r0=length((q-vec2(dr[0].x,360.))*vec2(1.,.62)),r1=length((q-vec2(dr[1].x,360.))*vec2(1.,.62)); c+=alb*(door0*exp(-r0*.0075)+door1*exp(-r1*.0075))*.55;
  // the clock: how much of the night is left
  { vec2 k=q-vec2(0.,232.); float r=length(k); if(r<92.){ float an=atan(k.x,-k.y); vec3 face=vec3(.34,.33,.36)*(.8+.2*fbm(k*.03)); float tk=smoothstep(.10,.05,abs(fract(an/6.28318*12.+.5)-.5))*smoothstep(58.,60.,r)*smoothstep(74.,72.,r); float hh=hour/12.*6.28318; vec2 h1=vec2(sin(hh),-cos(hh)),h2=vec2(sin(hour*6.28318),-cos(hour*6.28318)); float hd=min(length(k-h1*clamp(dot(k,h1),-8.,40.))-3.6,length(k-h2*clamp(dot(k,h2),-10.,64.))-2.2); face=mix(face,vec3(.02),max(tk,smoothstep(1.2,0.,hd))); face*=.55+.45*smoothstep(80.,40.,r); float rim=smoothstep(76.,79.,r); vec3 br=vec3(.17,.105,.045)*(1.+1.4*pow(max(0.,dot(k/r,normalize(vec2(-.5,-.8)))),3.)); face=mix(face*(vec3(.5,.62,.95)+lit*2.),br+alb*lit*.4,rim); c=mix(face,c,smoothstep(89.,92.,r)); } else c*=1.-.45*exp(-(r-92.)*.05); }
  // floor
  if(q.y>=806.){ float z=1./(q.y-806.+46.); vec2 b=vec2(q.x*z*.20,z*60.); float gr=fbm(vec2(b.x*7.+floor(b.x*2.)*5.,b.y*3.)); alb=mix(vec3(.10,.055,.034),vec3(.22,.125,.075),gr)*(.55+.45*smoothstep(.0,.05,abs(fract(b.x*2.)-.5)*.5)); c=alb*vec3(.12,.15,.26); for(int i=0;i<2;i++){ float sp=exp(-pow((q.x-dr[i].x)*(.0062-.000022*(q.y-806.)),2.)); c+=alb*vec3(1.5,.95,.5)*(dr[i].z>.5?vec3(1.2,.45,.30):vec3(1.))*sp*dr[i].y*(1.+3.*dr[i].w)*(.35+.65*exp(-(q.y-806.)*.02)); } }
  for(int i=0;i<2;i++){ vec2 d=vec2(q.x-dr[i].x,q.y); if(abs(d.x)<222.&&q.y>32.&&q.y<806.){ float fr=box(d-vec2(0.,440.),vec2(180.,370.)); if(fr>0.){ float k=1.+.9*bevel(fr-20.)-.4*smoothstep(8.,0.,fr); if(q.y>74.||abs(d.x)<222.){ vec3 wd=wood(d*vec2(1.,1.)+90.,1.15)*k; alb=vec3(.4,.23,.13)*k; c=wd*.75+alb*(vec3(1.,.62,.32)*dr[i].y*(.10+dr[i].w*.8)); } } else { float sn; c=door(i,d,g,sn); alb=vec3(.3,.18,.11)*(1.-sn); if(arch(d)<0.) alb*=.1; } } else if(q.y<806.) c*=1.-.5*exp(-max(0.,abs(d.x)-222.)*.06)*step(32.,q.y); }
  c+=alb*lit; o=vec4(c,1); } `;

// The house from outside. Its windows are cut from the same pictures.
export const house = { win: [], lit: [], hot: [], want: [], rays: 0, rayHot: 0, cut: 0, N: [0, 1] };
const HOUSE = HEAD + `in vec2 uv; out vec4 o; uniform highp sampler2D I0,D0,C0,I1,D1,C1,I2,D2,C2,I3,D3,C3; uniform vec4 V; uniform vec2 sh; uniform float wide; uniform float t,dawn,rays,rayHot,cut; uniform vec2 cn; uniform vec4 L[28]; uniform vec4 K[28]; uniform int nl; uniform vec4 wn[5]; uniform vec4 wc[5];` + WALL + `
const float HX=348.; vec3 hue(int i){ return i==0?vec3(.42,.85,.80):i==1?vec3(1.,.42,.20):i==2?vec3(1.,.66,.24):i==3?vec3(.62,.74,1.):vec3(1.,.62,.50); }
float win(vec2 p,int i){ if(i==4) return length(p)-100.; return max(p.y<-17.?length(p-vec2(0.,-17.))-88.:abs(p.x)-88.,p.y-105.); }
float topY(float d){ d=abs(d); return 214.-58.*(1.-d/392.)-128.*exp(-pow(d/132.,3.)); }
float drops(vec2 p,float k){ vec2 q=vec2(p.x+p.y*.10,p.y)*vec2(.05,.0042)*k; float c=floor(q.x); q.y-=t*(1.9+h(vec2(c,1.))*1.2)+h(vec2(c,4.))*9.; float d=fract(q.y); return smoothstep(0.,.1,d)*smoothstep(.42,.1,d)*smoothstep(.5,.1,abs(fract(q.x)-.5)*3.)*step(.55,h(vec2(c,floor(q.y)))); }
vec3 sky(vec2 q){ float y=clamp(q.y/800.,0.,1.); vec3 c=mix(vec3(.010,.016,.044),vec3(.050,.062,.118),y); vec3 e=mix(vec3(.16,.17,.36),mix(vec3(.90,.36,.30),vec3(1.35,.72,.30),smoothstep(.55,1.,y)),smoothstep(.05,.8,y)); c=mix(c,e*.62,dawn);
  float cl=fbm(q*vec2(.0042,.0085)+vec2(t*.012,0.)),c2=fbm(q*vec2(.010,.021)+vec2(t*.02,cl*2.)); float m=smoothstep(.34,.72,cl*.72+c2*.34); vec2 mp=q-vec2(-186.,92.); float ml=length(mp); vec3 moon=vec3(.62,.74,1.)*(1.-.85*dawn); c+=moon*(1.1*smoothstep(43.,40.,ml)*(.72+.28*fbm(q*.05)))*(1.-.75*m); vec3 cc=mix(vec3(.030,.038,.070),vec3(.085,.105,.175),c2)+moon*.30*exp(-ml*.0085)*(.4+c2); cc=mix(cc,mix(vec3(.30,.18,.30),vec3(.95,.45,.32),y)*(.4+.7*c2),dawn*.8); return mix(c,cc,m*.86)+moon*.10*exp(-ml*.012); }
vec3 paneAt(int i,vec2 p,vec2 g){ vec2 q=wc[i].xy+p*(i==4?1.45:1.62); vec2 gg=g*1.6; float v=wn[i].z+wn[i].w*1.4; float gl=(.20+.74*exp(-dot(p*vec2(.0105,.0085),p*vec2(.0105,.0085))))*v; vec3 c=i==0||i==4?pic(I0,D0,C0,q,gg,gl):i==1?pic(I1,D1,C1,q,gg,gl):i==2?pic(I2,D2,C2,q,gg,gl):pic(I3,D3,C3,q,gg,gl);
  if(i==3) c*=mix(vec3(1.),vec3(.66,.82,1.16),min(v,1.)); c+=vec3(.16,.23,.40)*(1.-.8*min(v,1.))*smoothstep(.52,.75,n(p*vec2(.012,.012)+p.yx*.013+float(i)*7.))*.5*(1.-.6*dawn)+vec3(.55,.26,.16)*dawn*.16*(1.-.8*min(v,1.)); return c; }
void main(){ vec2 u=vec2((uv.x-.5)*wide+.5,1.-uv.y); u=(u-.5-sh)/V.y+V.zw; vec2 q=vec2(V.x+(u.x-.5)*16./9./U,(u.y-.02)/U); vec2 g=vec2(abs(dFdx(q.x)),abs(dFdy(q.y)));
  vec3 lit=vec3(0); for(int i=0;i<nl;i++){ vec2 d=q-L[i].xy; float l2=dot(d,d)/(L[i].z*L[i].z); if(l2<9.) lit+=K[i].rgb*exp(-l2*1.6); }
  vec3 c=sky(q); vec3 amb=mix(vec3(.175,.225,.390),vec3(.62,.40,.36),dawn);
  // the street behind
  { float b=floor(q.x/74.),k=fract(q.x/74.); float hh=640.-120.*h(vec2(b,3.))-44.*(1.-abs(k-.5)*2.)*step(.35,h(vec2(b,8.))); if(q.y>hh){ c=mix(vec3(.016,.020,.040),vec3(.20,.12,.17),dawn)*(1.+.5*smoothstep(620.,800.,q.y)); vec2 w=fract(vec2(k*3.,q.y/46.))-.5; float on=step(.93,h(vec2(b*3.+floor(k*3.),floor(q.y/46.)))); c+=vec3(.42,.25,.10)*on*step(abs(w.x),.17)*step(abs(w.y),.26)*(1.-dawn); } }
  vec2 d=q-vec2(HX,0.); float ax=abs(d.x); float ty=topY(d.x); vec3 spill=vec3(0),haze=vec3(0); for(int i=0;i<5;i++){ vec2 p=q-wn[i].xy; float v=wn[i].z+wn[i].w*2.; float e=max(0.,win(p,i)); vec3 col=hue(i); spill+=col*v*exp(-e*.026); haze+=col*v*exp(-e*.0105); }
  // chimneys and slates
  { float cx=abs(ax-262.); if(cx<30.&&q.y>74.&&q.y<230.){ float br=.8+.3*step(.1,fract(q.y/11.))*step(.08,fract(q.x/20.+.5*floor(q.y/11.))); c=vec3(.11,.075,.070)*br*(amb*2.2)*(.75+.5*smoothstep(30.,-30.,q.x-HX-262.*sign(d.x))); if(q.y<90.) c*=1.5; } }
  bool roof=ax<392.&&q.y>ty&&q.y<222.; vec3 alb=vec3(0);
  if(roof&&ax>118.){ vec2 s=vec2(q.x/24.,q.y/13.); s.x+=.5*mod(floor(s.y),2.); vec2 f=fract(s); float r1=h(floor(s)); alb=vec3(.115,.120,.150)*(.65+.7*r1)*(.55+.6*f.y)*smoothstep(0.,.10,f.x); c=alb*amb*2.3+vec3(.20,.27,.42)*pow(r1,6.)*.35*(1.-dawn)+alb*haze*.35; c*=.75+.35*smoothstep(0.,26.,q.y-ty); if(q.y-ty<7.) c=vec3(.10,.12,.17)*(1.+dawn); }
  else if((ax<=118.&&q.y>ty&&q.y<232.)||(ax<366.&&q.y>=222.&&q.y<806.)){ vec2 s=vec2(q.x/66.,q.y/31.); s.x+=.5*mod(floor(s.y),2.); vec2 f=fract(s); float r1=h(floor(s)); float ed=min(min(f.x,1.-f.x)*66.,min(f.y,1.-f.y)*31.); float k=(.78+.34*r1)*(.62+.38*smoothstep(0.,2.6,ed))*(.82+.36*fbm(q*.045)); k*=1.+.22*smoothstep(5.,2.,f.y*31.); alb=vec3(.42,.36,.33)*k; float wet=fbm(vec2(q.x*.05,q.y*.008)); alb*=.72+.5*wet; float ao=1.-.40*smoothstep(222.,250.,q.y)*smoothstep(300.,240.,q.y)*step(118.,ax); c=alb*amb*(1.18-.36*smoothstep(-366.,366.,d.x))*ao+alb*spill*1.05;
    if(q.y<ty+9.&&ax<140.) c=c*1.7; if(ax>338.&&q.y>=222.){ float k2=fract((q.y-222.)/62.); c*=1.28*(.74+.26*smoothstep(0.,.07,k2)*smoothstep(1.,.93,k2)); }
    // an iris carved in the gable
    { vec2 p=d-vec2(0.,166.); float a=atan(p.x,-p.y),r=length(p); float pt=abs(r-30.*(.62+.38*abs(cos(a*2.5))))-2.6; float st=max(abs(p.x-7.*sin(p.y*.05))-2.4,-(p.y-8.)); float e=min(pt,max(st,p.y-60.)); c*=1.-.45*smoothstep(3.,0.,e)+.5*smoothstep(3.,0.,abs(e+3.)); } }
  // stone bands
  for(int i=0;i<2;i++){ float by=i==0?238.:536.; float bw=i==0?384.:372.; if(ax<bw&&abs(q.y-by)<(i==0?17.:9.)){ float k=(q.y-by)/(i==0?17.:9.); vec3 st=vec3(.46,.40,.37)*(.86+.2*fbm(q*.06)); c=st*amb*(1.55-.75*smoothstep(-.4,.9,k))+st*spill*(.5+.7*k); } else if(ax<bw-6.&&q.y>by&&q.y<by+40.) c*=.62+.38*smoothstep(9.,40.,q.y-by); }
  // windows
  for(int i=0;i<5;i++){ vec2 p=q-wn[i].xy; float e=win(p,i); if(e<27.){ float v=wn[i].z+wn[i].w*2.;
      if(e>0.){ float a=i==4?atan(p.y,p.x)*3.183:(p.y<-17.?atan(p.y+17.,p.x)*2.5:p.y/34.); float j=smoothstep(.0,.05,abs(fract(a)-.5)*2.); vec3 st=vec3(.52,.45,.41)*(.85+.25*h(vec2(floor(a),float(i))))*(.55+.45*j); float li=1.15+.7*bevel(e-22.)-.35*smoothstep(8.,0.,e)-.004*p.x-.0035*p.y; c=st*amb*li+st*spill*(.9+.5*smoothstep(16.,0.,e)); }
      else { vec2 r=p; bool gap=false; if(i==0&&cut>0.){ float sd=dot(p,cn)<0.?-1.:1.; float k=cut*cut*(3.-2.*cut); r=p-cn*sd*k*92.-vec2(0.,k*k*34.); gap=dot(r,cn)*sd<0.||win(r,0)>0.; } if(gap) c=vec3(1.9,1.35,.75)*(.9+.4*exp(-length(p)*.02)); else { c=paneAt(i,r,g); c=mix(c,vec3(.020,.018,.022)+spill*.03,smoothstep(-6.5,-4.,e)); } } }
    else if(i<4&&abs(p.x)<104.&&p.y>105.&&p.y<128.){ float k=(p.y-105.)/23.; vec3 st=vec3(.50,.44,.40); c=st*amb*(1.7-1.1*k)+st*spill*(1.1-.6*k); } }
  // the front door, and over it one ray of glass for every night you have won
  { vec2 p=d-vec2(0.,612.); if(p.y<0.){ float r=length(p); if(r<98.){ if(r>78.){ float a=atan(-p.y,p.x)*3.5; vec3 st=vec3(.50,.44,.40)*(.6+.4*smoothstep(0.,.06,abs(fract(a)-.5)*2.)); c=st*amb*(1.25+.6*bevel(r-93.))+st*spill*.8; } else { float a=atan(-p.y,-p.x)/3.14159*9.; float id=floor(a),f=fract(a); float ld=min(min(f,1.-f)*.349*r,min(abs(r-26.),77.-r)); float on=step(id+.5,rays); vec3 col=mix(vec3(1.,.36,.30),vec3(1.,.82,.36),.5+.5*cos((id-4.)*.75)); if(r<26.){ on=step(8.5,rays); col=vec3(1.,.93,.75); } float rl; vec3 gc=opal(col,q*2.,.31+id*.07,rl); c=gc*mix(vec3(.045,.060,.105),vec3(1.25,1.05,.80)*(1.+rayHot*1.6),on); c=mix(vec3(.022,.018,.018),c,smoothstep(1.2,2.8,ld)); } } }
    else if(ax<98.&&q.y<806.){ if(ax>78.){ vec3 st=vec3(.50,.44,.40)*(.88+.2*fbm(q*.07)); c=st*amb*(1.3+.5*bevel(ax-94.))+st*spill*.7; } else { float pn=min(box(vec2(ax-38.,p.y-52.),vec2(26.,36.)),box(vec2(ax-38.,p.y-140.),vec2(26.,38.))); vec3 w=wood(vec2(q.x*1.6,q.y),1.25)*vec3(.62,1.15,1.05); w*=1.+.9*bevel(pn)*(fract(p.y/88.)<.5?1.:.3)-.5*smoothstep(1.6,.4,ax); w*=.72+.28*smoothstep(78.,66.,ax); c=w*(amb*5.+spill*2.6)+vec3(1.,.6,.3)*.012*rays*exp(-p.y*.02); float kd=length(vec2(d.x-14.,p.y-98.)); if(kd<6.) c=vec3(.30,.20,.08)*(1.4-kd*.16)*(amb*4.+spill); } } }
  if(ax<134.&&q.y>786.&&q.y<830.){ float s=floor((q.y-786.)/15.),k=fract((q.y-786.)/15.); if(ax<104.+s*15.){ vec3 st=vec3(.46,.41,.39); c=st*amb*(k<.35?2.1:1.)+st*spill*(k<.35?1.2:.5); } }
  // wet cobbles hold every light in the house
  bool step_=ax<134.&&q.y<830.&&ax<104.+floor((q.y-786.)/15.)*15.;
  if(q.y>=806.&&!step_){ float z=(q.y-806.)/119.; float sc=1./(.35+z); vec2 b=vec2((q.x-HX)*sc*.017,log(.35+z)*7.); b.x+=.5*mod(floor(b.y),2.); vec2 f=fract(b)-.5; float r1=h(floor(b)); float dome=smoothstep(.54,.16,length(f*vec2(.98,1.02)))*(.7+.5*r1); vec3 st=vec3(.10,.10,.125)*(.6+.6*r1); c=st*amb*(1.+1.5*dome); float wob=(n(vec2(q.x*.03,q.y*.10+t*.6))-.5)*34.+(r1-.5)*30.; for(int i=0;i<5;i++){ float v=wn[i].z+wn[i].w*2.; vec3 col=hue(i); float x=(q.x+wob-wn[i].x)/(88.+40.*z); float far_=i==0||i==3?1.:.42; c+=col*v*far_*exp(-x*x*1.6)*(.30+.55*dome)*(1.-.45*z)*.62; } float mx=(q.x+wob*1.4+186.)/70.; c+=mix(vec3(.30,.38,.58),vec3(.9,.45,.3),dawn)*exp(-mx*mx)*(.12+.5*dome)*.5; c+=mix(vec3(.02,.026,.05),vec3(.22,.13,.13),dawn)*dome; c*=.8+.2*smoothstep(0.,.08,z); }
  // railings
  if(d.x<-376.||d.x>376.){ float x=mod(q.x,30.)-15.; float tip=690.+abs(x)*3.2; bool bar=(abs(x)<2.6&&q.y>tip&&q.y<812.)||(abs(x)<6.&&q.y>tip&&q.y<712.)||abs(q.y-722.)<3.2||abs(q.y-794.)<3.2; if(bar) c=mix(vec3(.010,.012,.020),vec3(.07,.04,.05),dawn)+vec3(.10,.14,.24)*smoothstep(-.5,-2.6,x)*step(abs(x),2.6)*.5*(1.-dawn)+haze*.05; }
  float rn=drops(q,1.)*.55+drops(q*1.7+91.,1.)*.32; c+=rn*(mix(vec3(.12,.16,.26),vec3(.30,.20,.18)*.5,dawn)+haze*.42+lit*.5)*(1.-.55*dawn); c+=haze*vec3(.030); c+=lit*(.05+alb*.8); o=vec4(c,1); }`;

const GV = `#version 300 es
layout(location=0) in vec4 i0; layout(location=1) in vec4 i1; layout(location=2) in vec4 i2; layout(location=3) in vec4 i3; layout(location=4) in vec4 i4; layout(location=5) in vec2 i5; out vec2 q; out vec4 col; out vec4 k; out float sx; uniform vec4 V; uniform vec2 sh; uniform float wide; uniform float flat_; ` + MAP + `
void main(){ int id=gl_VertexID; float kind=i1.w; vec3 a0=vec3(0.,0.,i1.z); col=i2; q=vec2(0.);
  if(kind<.5||kind>3.5){ int c=min(id,2); a0.xy=c==0?i0.xy:c==1?i0.zw:i1.xy; if(kind<.5){ q=c==0?i4.xy:c==1?i4.zw:i5; k=vec4(0.,i3.xyz); } else k=vec4(2.,c==0?0.:1.,0.,i3.z); }
  else { bool end=id==2||id==3||id==5; float s=id==0||id==2||id==3?1.:-1.; vec2 d=i0.zw-i0.xy; float L=length(d); d=L>0.?d/L:vec2(0.); vec2 m=vec2(-d.y,d.x); a0.xy=end?i0.zw:i0.xy;
    if(kind>1.5&&kind<2.5){ a0.xy+=m*s*(end?i4.y:i4.x); k=vec4(2.,s,0.,end?i4.w:i4.z); }
    else { float w=i3.w; a0.xy+=m*s*w+d*w*(end?1.:-1.)*(kind<1.5?.55:.6); k=vec4(kind,kind<1.5&&m.x+m.y<=0.?-s:s,i3.x,i3.z); } }
  if(flat_>.5){ vec2 p=(vec2(.5+(a0.x-V.x)*${FLAT}*.5625,.02+a0.y*${FLAT})-V.zw)*V.y+sh; sx=0.; gl_Position=vec4(p.x*2./wide,-p.y*2.,0,1); return; } float th=clamp((a0.x-V.x)/RAD,-1.55,1.55),c=cos(th),l=1.+a0.z; float v=Y0+a0.y*SC+KE*c*l,u=.5+wid(v)*sin(th)*l; vec2 p=(vec2(u,v)-V.zw)*V.y+sh; sx=th; gl_Position=vec4(p.x*2./wide,-p.y*2.,0,1);} `;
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
function target(w, h) { const tex = texture(gl.LINEAR), fb = gl.createFramebuffer(); if (hdr) gl.texImage2D(gl.TEXTURE_2D, 0, format, w, h, 0, format === gl.RGBA16F ? gl.RGBA : gl.RGB, format === gl.RGBA16F ? gl.HALF_FLOAT : gl.UNSIGNED_INT_10F_11F_11F_REV, null); else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0); return { tex, fb, w, h }; }
function resize(w, h) {
  if (scene) { for (const s of [scene, ...bloom]) { gl.deleteTexture(s.tex); gl.deleteFramebuffer(s.fb); } gl.deleteRenderbuffer(scene.rb); gl.deleteFramebuffer(scene.ms); }
  scene = target(w, h); scene.rb = gl.createRenderbuffer(); scene.ms = gl.createFramebuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, scene.rb); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, 4, hdr ? format : gl.RGBA8, w, h); gl.bindFramebuffer(gl.FRAMEBUFFER, scene.ms); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, scene.rb);
  bloom = []; for (let i = 0; i < 6; i++) { w = Math.max(2, w >> 1); h = Math.max(2, h >> 1); bloom.push(target(w, h)); }
}

// The picture in use goes to the graphics card, once.
const shown = {};
const textures = pic => {
  let t = shown[pic.name]; if (t) return t; t = shown[pic.name] = {};
  t.id = texture(gl.NEAREST); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, pic.id);
  t.lead = texture(gl.LINEAR_MIPMAP_LINEAR, gl.REPEAT); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, gl.RED, gl.UNSIGNED_BYTE, pic.lead); gl.generateMipmap(gl.TEXTURE_2D); const an = gl.getExtension('EXT_texture_filter_anisotropic'); if (an) gl.texParameteri(gl.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, 4);
  const rows = Math.ceil(pic.panes.length / 64), d = new Uint8Array(64 * rows * 4); pic.panes.forEach((p, i) => d.set([...p.col.map(v => v * 255), p.rnd * 255], i * 4)); t.col = texture(gl.NEAREST); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 64, rows, 0, gl.RGBA, gl.UNSIGNED_BYTE, d);
  t.data = new Uint8Array(64 * rows * 4); t.data.rows = rows; t.lit = texture(gl.NEAREST); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 64, rows, 0, gl.RGBA, gl.UNSIGNED_BYTE, t.data); pic.id.width = pic.lead.width = 0; return t;
};
export function show() { const t = textures(picture); texId = t.id; texLead = t.lead; texCol = t.col; texLit = t.lit; litData = t.data; if (bakeP) bake(t); }
export function init(c, light_ = false) {
  canvas = c; gl = c.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance', preserveDrawingBuffer: !!window.__keep }); if (!gl) return false;
  { const full = !!gl.getExtension('EXT_color_buffer_float'); hdr = full || !!gl.getExtension('EXT_color_buffer_half_float'); format = full && light_ && (gl.getInternalformatParameter(gl.RENDERBUFFER, gl.R11F_G11F_B10F, gl.SAMPLES)?.[0] || 0) >= 4 ? gl.R11F_G11F_B10F : gl.RGBA16F;  if (format !== gl.RGBA16F) { const x = target(4, 4); if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) format = gl.RGBA16F; gl.deleteTexture(x.tex); gl.deleteFramebuffer(x.fb); } }
  bg = program(FULL, light_ ? BG.replace('es\n', 'es\n#define BAKED\n') : BG); if (light_) bakeP = program(FULL, BAKE); hallP = program(FULL, HALL); houseP = program(FULL, HOUSE); glass = program(GV, GF); down = program(FULL, DOWN); upS = program(FULL, UP); final = program(FULL, FIN);
  gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
  show();
  turns = [0, 1, 2].map(() => { const vao = gl.createVertexArray(), buf = gl.createBuffer(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, data.byteLength, gl.DYNAMIC_DRAW); [4, 4, 4, 4, 4, 2].forEach((n, i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, F * 4, i * 16); gl.vertexAttribDivisor(i, 1); }); return { vao, buf }; }); gl.bindVertexArray(null);
  return true;
}

// ---- the stream of loose glass, in drawing order ----
export const begin = () => { nv = 0; lamps.length = 0; shades.length = 0; };
// What a record holds: two or three points, height above the glass, kind (0 glass, 1 leading, 2 light, 3 contour, 4 a dot of light), colour, and the rest by kind.
function put(ax, ay, bx, by, cx, cy, lift, kind, c, glow, a, b, alpha, w) { if (nv >= CAP) return -1; const o = nv++ * F; data[o] = ax; data[o + 1] = ay; data[o + 2] = bx; data[o + 3] = by; data[o + 4] = cx; data[o + 5] = cy; data[o + 6] = lift; data[o + 7] = kind; data[o + 8] = c[0]; data[o + 9] = c[1]; data[o + 10] = c[2]; data[o + 11] = glow; data[o + 12] = a; data[o + 13] = b; data[o + 14] = alpha; data[o + 15] = w; return o; }
// Neighbouring panes share their edges. 'outer' are the edges only one pane has, 'once' every edge a single time.
const edgesOf = new WeakMap(), key = (a, b) => { const p = Math.round(a[0] * 8) * 65536 + Math.round(a[1] * 8), q = Math.round(b[0] * 8) * 65536 + Math.round(b[1] * 8); return p < q ? p * 4294967296 + q : q * 4294967296 + p; };
function edges(ps) {
  let e = edgesOf.get(ps); if (e) return e; const seen = new Map(), all = []; for (const p of ps) { const P = p.pts; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length], k = `${key(a, b)}`, x = { p, a, b, n: 1 }, old = seen.get(k); if (old) { old.n++; x.n = 2; old.last = false; } x.last = true; seen.set(k, x); all.push(x); } }
  e = { all, outer: all.filter(x => x.n === 1), once: all.filter(x => x.last) }; edgesOf.set(ps, e); return e;
}
// Panes under a matrix. glow: own light, hot: white-hot 0..1, lead: width of the leading.
export function drawPanes(ps, m, { glow = 1, lift = .02, alpha = 1, hot = 0, lead = 1.9 } = {}) {
  const [a, b, c, d, e, f] = m;
  for (const p of ps) { const P = p.pts, T = tris(p), g = glow * p.glow, ox = p.o[0], oy = p.o[1]; for (let i = 0; i < T.length; i += 3) { const q = P[T[i]], r = P[T[i + 1]], s = P[T[i + 2]], o = put(a * q[0] + c * q[1] + e, b * q[0] + d * q[1] + f, a * r[0] + c * r[1] + e, b * r[0] + d * r[1] + f, a * s[0] + c * s[1] + e, b * s[0] + d * s[1] + f, lift, 0, p.col, g, hot, p.rnd, alpha, 0); if (o < 0) return; data[o + 16] = q[0] + ox; data[o + 17] = q[1] + oy; data[o + 18] = r[0] + ox; data[o + 19] = r[1] + oy; data[o + 20] = s[0] + ox; data[o + 21] = s[1] + oy; } }
  if (lead) { const E = edges(ps); for (const x of alpha < 1 ? E.all : E.once) { const p = x.p, q = x.a, r = x.b; put(a * q[0] + c * q[1] + e, b * q[0] + d * q[1] + f, a * r[0] + c * r[1] + e, b * r[0] + d * r[1] + f, 0, 0, lift, 1, p.col, glow * p.glow, p.hot ? Math.max(hot, 0) : hot * .4, 0, alpha, p.thin || lead); } }
}
// The contour of a figure: thick strokes that its own glass later covers from the inside. See-through figures need the inner ones too.
export function contour(ps, m, w, col, glow, soft, lift, alpha = 1) {
  const [a, b, c, d, e, f] = m, E = edges(ps); for (const x of alpha < 1 ? E.all : E.outer) { const q = x.a, r = x.b; put(a * q[0] + c * q[1] + e, b * q[0] + d * q[1] + f, a * r[0] + c * r[1] + e, b * r[0] + d * r[1] + f, 0, 0, lift, 3, col, glow, soft, 0, alpha, w); }
}
export const band = (ax, ay, bx, by, w, c, glow, soft, lift, alpha = 1) => { put(ax, ay, bx, by, 0, 0, lift, 3, c, glow, soft, 0, alpha, w); };
export const line = (ax, ay, bx, by, w, lift, c, glow = 0, hot = 0, alpha = 1) => { put(ax, ay, bx, by, 0, 0, lift, 1, c, glow, hot, 0, alpha, w); };
// A streak of light: pts [x, y, half width, strength]
export function streak(pts, c, glow = 1, lift = .02) { for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1], o = put(a[0], a[1], b[0], b[1], 0, 0, lift, 2, c, glow, 0, 0, 1, 0); if (o < 0) return; data[o + 16] = a[2]; data[o + 17] = b[2]; data[o + 18] = a[3] ?? 1; data[o + 19] = b[3] ?? 1; } }
export function dot(x, y, r, c, glow = 1, lift = .02) { for (let i = 0; i < 8; i++) { const a = i / 8 * 6.2832, b = (i + 1) / 8 * 6.2832; put(x, y, x + Math.cos(a) * r, y + Math.sin(a) * r, x + Math.cos(b) * r, y + Math.sin(b) * r, lift, 4, c, glow, 0, 0, 1, 0); } }
export const lampAt = (x, y, r, c, power, occ = 0) => { if (lamps.length < 28) lamps.push([x, y, r, occ, c[0] * power, c[1] * power, c[2] * power, 0]); };
export const shadeAt = (x, y, r, a) => { if (shades.length < 18) shades.push([x, y, r, a]); };

const bind = (P, unit, name, tex) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, tex); gl.uniform1i(P.u(name), unit); };
const forget = t => gl.invalidateFramebuffer(t, [gl.COLOR_ATTACHMENT0]);   // phones draw in tiles, and need not carry over the old picture
const tri = () => gl.drawArrays(gl.TRIANGLES, 0, 3);
function drawFront(V, sh) {
  const P = houseP, W = house.win, T = ['lily', 'poppy', 'web', 'owl'].map(k => textures(pictureOf(k))); gl.useProgram(P.p); T.forEach((x, i) => { bind(P, i * 3, 'I' + i, x.id); bind(P, i * 3 + 1, 'D' + i, x.lead); bind(P, i * 3 + 2, 'C' + i, x.col); });
  gl.uniform4f(P.u('V'), ...V); gl.uniform2f(P.u('sh'), ...sh); gl.uniform1f(P.u('wide'), view.wide); for (const [k, v] of [['t', fx.t % 1000], ['dawn', fx.dawn], ['rays', house.rays], ['rayHot', house.rayHot], ['cut', house.cut]]) gl.uniform1f(P.u(k), v); gl.uniform2f(P.u('cn'), ...house.N); gl.uniform4fv(P.u('wn[0]'), W.flatMap((w, i) => [w.x, w.y, house.lit[i], house.hot[i]])); gl.uniform4fv(P.u('wc[0]'), W.flatMap(w => [...w.crop, 0, 0]));
  gl.uniform1i(P.u('nl'), lamps.length); if (lamps.length) { gl.uniform4fv(P.u('L[0]'), lamps.flatMap(l => l.slice(0, 4))); gl.uniform4fv(P.u('K[0]'), lamps.flatMap(l => l.slice(4))); } tri();
}
function drawWall(V, sh) {
  const D = hall.doors, T = D.map(d => textures(pictureOf(d.pic))); gl.useProgram(hallP.p); T.forEach((x, i) => { bind(hallP, i * 3, 'I' + i, x.id); bind(hallP, i * 3 + 1, 'D' + i, x.lead); bind(hallP, i * 3 + 2, 'C' + i, x.col); });
  gl.uniform4f(hallP.u('V'), ...V); gl.uniform2f(hallP.u('sh'), ...sh); gl.uniform1f(hallP.u('wide'), view.wide); gl.uniform1f(hallP.u('t'), fx.t % 1000); gl.uniform1f(hallP.u('hour'), hall.hour); gl.uniform4fv(hallP.u('dr[0]'), D.flatMap(d => [d.x, d.lit, d.hard, d.cut])); gl.uniform4fv(hallP.u('cl[0]'), D.flatMap(d => [...d.P, ...d.N])); gl.uniform2fv(hallP.u('cr[0]'), D.flatMap(d => d.crop));
  gl.uniform1i(hallP.u('nl'), lamps.length); if (lamps.length) { gl.uniform4fv(hallP.u('L[0]'), lamps.flatMap(l => l.slice(0, 4))); gl.uniform4fv(hallP.u('K[0]'), lamps.flatMap(l => l.slice(4))); } tri();
}
export function render(hero = [.5, .5]) {
  const w = canvas.width, h = canvas.height; if (!scene || scene.w !== w || scene.h !== h) resize(w, h);
  const s = fx.shake, sh = [R(-s, s) / 1280 + view.sx, R(-s, s) / 720 + view.sy], V = [view.cam, view.zoom, view.cx, view.cy];
  if (!view.flat) { panes.forEach((p, i) => { litData[i * 4] = Math.min(255, p.lit * 255); litData[i * 4 + 1] = Math.min(255, p.hot * (fx.soft ? 50 : 127)); litData[i * 4 + 2] = p.hole ? 255 : 0; }); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, texLit); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 64, litData.rows, gl.RGBA, gl.UNSIGNED_BYTE, litData); }
  gl.bindFramebuffer(gl.FRAMEBUFFER, scene.ms); gl.viewport(0, 0, w, h); forget(gl.FRAMEBUFFER); gl.disable(gl.BLEND); gl.bindVertexArray(null); if (view.flat === 2) drawFront(V, sh); else if (view.flat) drawWall(V, sh); else {
  gl.useProgram(bg.p);
  bind(bg, 0, 'I', texId); bind(bg, 1, 'D', texLead); bind(bg, 2, 'C', texCol); bind(bg, 3, 'E', texLit); if (bakeP) bind(bg, 4, 'G', baked); gl.uniform4f(bg.u('V'), ...V); gl.uniform2f(bg.u('sh'), ...sh); gl.uniform1f(bg.u('wide'), view.wide); gl.uniform1f(bg.u('t'), fx.t % 1000); gl.uniform1f(bg.u('share'), light.share); gl.uniform1f(bg.u('gain'), fx.gain); gl.uniform1f(bg.u('calm'), fx.calm); gl.uniform1f(bg.u('snow'), { owl: 1, poppy: 2 }[picture.name] || 0);
  gl.uniform1f(bg.u('dawn'), fx.dawn); gl.uniform1i(bg.u('nl'), lamps.length); gl.uniform1i(bg.u('ns'), shades.length); if (lamps.length) { gl.uniform4fv(bg.u('L[0]'), lamps.flatMap(l => l.slice(0, 4))); gl.uniform4fv(bg.u('K[0]'), lamps.flatMap(l => l.slice(4))); } if (shades.length) gl.uniform4fv(bg.u('S[0]'), shades.flat()); tri(); }
  gl.useProgram(glass.p); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.uniform4f(glass.u('V'), ...V); gl.uniform2f(glass.u('sh'), ...sh); gl.uniform1f(glass.u('wide'), view.wide); gl.uniform1f(glass.u('t'), fx.t % 1000); gl.uniform1f(glass.u('share'), view.flat ? 0 : light.share); gl.uniform1f(glass.u('flat_'), view.flat ? 1 : 0); { const T = turns[turnOf = (turnOf + 1) % 3]; gl.bindVertexArray(T.vao); gl.bindBuffer(gl.ARRAY_BUFFER, T.buf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, data, 0, nv * F); gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, nv); gl.bindVertexArray(null); } gl.disable(gl.BLEND);
  gl.bindFramebuffer(gl.READ_FRAMEBUFFER, scene.ms); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, scene.fb); forget(gl.DRAW_FRAMEBUFFER); gl.blitFramebuffer(0, 0, w, h, 0, 0, w, h, gl.COLOR_BUFFER_BIT, gl.NEAREST); forget(gl.READ_FRAMEBUFFER);
  gl.useProgram(down.p); let src = scene; bloom.forEach((b, i) => { gl.bindFramebuffer(gl.FRAMEBUFFER, b.fb); gl.viewport(0, 0, b.w, b.h); forget(gl.FRAMEBUFFER); bind(down, 0, 'T', src.tex); gl.uniform2f(down.u('px'), 1 / src.w, 1 / src.h); gl.uniform1f(down.u('first'), i ? 0 : 1); tri(); src = b; });
  gl.useProgram(upS.p); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); for (let i = bloom.length - 1; i > 0; i--) { const a = bloom[i], b = bloom[i - 1]; gl.bindFramebuffer(gl.FRAMEBUFFER, b.fb); gl.viewport(0, 0, b.w, b.h); bind(upS, 0, 'T', a.tex); gl.uniform2f(upS.u('px'), 1 / a.w, 1 / a.h); gl.uniform1f(upS.u('w'), .9); tri(); } gl.disable(gl.BLEND);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, w, h); gl.useProgram(final.p); bind(final, 0, 'T', scene.tex); bind(final, 1, 'B', bloom[0].tex); for (const k of ['flash', 'hurt', 'slow', 'exposure']) gl.uniform1f(final.u(k), fx[k] * (fx.soft && (k === 'flash' || k === 'hurt') ? .3 : 1)); gl.uniform1f(final.u('t'), fx.t % 1000); gl.uniform2f(final.u('hero'), hero[0], 1 - hero[1]); tri(); gl.activeTexture(gl.TEXTURE0);
}
export const stats = () => ({ nv, panes: panes.length });
