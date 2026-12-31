// Two passes: one shader per material, then bloom and grain.
const HEAD = `#version 300 es
precision highp float; in vec2 uv; out vec4 o;
uniform sampler2D L0,L1,L2,L3,L4,A,X; uniform vec2 m0,m1,m2,m3,m4; uniform float t,flash,dark; uniform vec2 lamp; uniform vec4 wipe; uniform float wt; uniform vec3 c0,c1; uniform vec2 px;
#define S(T,m,p,l) textureLod(T,vec2((p).x*m.x+m.y,(p).y),l)
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){return n(p)*.5+n(p*2.1+7.)*.25+n(p*4.3+3.)*.125+n(p*8.7)*.0625;}
#define B(T,m,p,r,l) ((S(T,m,p,l).a*2.+S(T,m,(p)+vec2(r,0)*px,l).a+S(T,m,(p)-vec2(r,0)*px,l).a+S(T,m,(p)+vec2(0,r)*px,l).a+S(T,m,(p)-vec2(0,r)*px,l).a+S(T,m,(p)+vec2(r,r)*.7*px,l).a+S(T,m,(p)-vec2(r,r)*.7*px,l).a)/8.)
const vec2 I=vec2(1,0);
vec3 over(vec3 c,vec4 s){return c*(1.-s.a)+s.rgb;}
`;
const MAT = {
  lamp: `vec3 pass(vec3 c,vec4 s){return c*(s.rgb+1.-s.a);}
  void main(){ vec2 p=uv; vec2 q=(p-lamp)*vec2(1.78,1.); float d=length(q);
    float fold=fbm(vec2(p.x*7.+p.y*1.2,p.y*1.1))-.45; vec2 w=vec2(fold*.0016,0.);
    vec3 l=mix(vec3(1.34,1.2,.98),vec3(1.25,.62,.34),smoothstep(.05,.72,d)); l=mix(l,vec3(.42,.10,.22),smoothstep(.45,1.15,d)); l*=1.+fold*.22; l*=.97+.03*sin(t*11.)*sin(t*7.3);
    l=mix(l,vec3(.55,.05,.12)*(.6+l*.5),dark);
    l=pass(l,S(L0,m0,p+w,1.6)); l=pass(l,mix(vec4(0),S(L1,m1,p+w,1.4),.5)); l=pass(l,mix(vec4(0),S(L2,m2,p+w,1.),.55));
    vec2 so=(p-lamp)*.022; float sh=B(A,I,p-so,9.,3.); l*=1.-sh*.5;
    vec4 a=texture(A,p+w); vec3 lit=mix(l,vec3(1.62,1.42,1.16)*max(.62,1.-d*.42),a.a*.95); l=pass(lit,a);
    float wv=.93+.07*sin(p.x/px.x*2.1)*sin(p.y/px.y*2.1)+.03*(h(floor(p/px))-.5); l*=wv;
    l=mix(l,vec3(1.5,1.35,1.),max(0.,flash)*.6*(1.-a.a)); l=over(l,S(L3,m3,p,0.)*vec4(vec3(.85),1.)); l=over(l,S(L4,m4,p,1.));
    vec4 x=texture(X,p); l+=x.rgb*1.1; o=vec4(l*.62,1);} `,
  paper: `vec3 sheet(vec3 c,vec4 s,float sh,vec3 lt,float g){c*=1.-sh*(1.-s.a); vec3 k=s.a>0.?s.rgb/max(s.a,.01):vec3(0); return mix(c,k*lt*g,s.a);}
  void main(){ vec2 p=uv; vec2 q=(p-vec2(.56,.36))*vec2(1.78,1.); float d=length(q); float g=.95+.1*fbm(p/px*.11)*1.0+.05*(h(floor(p/px*.8))-.5);
    vec3 c=mix(vec3(1.7,1.42,1.12),vec3(1.05,.72,.78),smoothstep(0.,.5,d)); c=mix(c,vec3(.34,.42,.86),smoothstep(.3,1.05,d)); c=mix(c,vec3(.9,.2,.3),dark*.6);
    vec2 D=vec2(-5.,-8.)*px; 
    #define E(T,m) ((S(T,m,p,0.).a-S(T,m,p+vec2(-1.2,-1.6)*px,0.).a))
    c=sheet(c,S(L0,m0,p,0.),.34*B(L0,m0,p+D*.8,6.,2.5),mix(vec3(1.2,1.1,1.05),vec3(.95),smoothstep(0.,.8,d)),g); c+=max(0.,E(L0,m0))*.35;
    c=sheet(c,S(L1,m1,p,0.),.45*B(L1,m1,p+D*1.2,9.,3.),mix(vec3(1.18,1.08,1.02),vec3(.86),smoothstep(0.,.9,d)),g); c+=max(0.,E(L1,m1))*.35;
    c=sheet(c,S(L2,m2,p,0.),.52*B(L2,m2,p+D*1.7,12.,3.),mix(vec3(1.12,1.04,1.),vec3(.78),smoothstep(0.,1.,d)),g); c+=max(0.,E(L2,m2))*.3;
    vec4 a=texture(A,p); c*=1.-.5*B(A,I,p+D*2.2,12.,3.)*(1.-a.a); 
    vec4 s3=S(L3,m3,p,0.); c=sheet(c,s3,.3*B(L3,m3,p+vec2(0,8)*px,9.,3.),vec3(1.,.98,.98)*(1.08-d*.3),g); c*=1.-.42*B(A,I,p+D*1.1,7.,2.5)*(1.-a.a)*s3.a; c+=max(0.,E(L3,m3))*.3;
    vec3 k=a.a>0.?a.rgb/max(a.a,.01):vec3(0); c=mix(c,k*(1.12-d*.22)*g,a.a); c+=clamp(a.a-texture(A,p+vec2(1.4,-2.)*px).a,0.,1.)*vec3(.4,.42,.5);
    c=mix(c,vec3(1.45),max(0.,flash)*.5*(1.-a.a)); c=sheet(c,S(L4,m4,p,0.),.62*B(L4,m4,p+D*3.4,22.,4.),vec3(.9),g); c+=max(0.,E(L4,m4))*.12;
    vec4 x=texture(X,p); c=over(c,vec4(x.rgb,clamp(x.a,0.,1.))); o=vec4(c*.62,1);} `,
  film: `void main(){ vec2 j=vec2(h(vec2(floor(t*12.),1.))-.5,h(vec2(floor(t*12.),2.))-.5)*px*1.6; vec2 p=uv+j; vec2 q=(p-vec2(.55,.45))*vec2(1.78,1.); float d=length(q);
    vec2 w=(uv-wipe.xy)*vec2(1.78,1.); float side=abs(dot(w,wipe.zw)); float e=side-wt*(.9+.12*n(uv*9.)); vec3 k=mix(c1,c0,smoothstep(-.004,.004,e)); 
    vec3 c=k*mix(1.32,.5,smoothstep(0.,1.05,d)); c+=vec3(1.)*exp(-d*d*11.)*.34; c=mix(c,vec3(1.2,.06,.05)*(1.1-d*.7),dark*.75);
    c*=1.-S(L0,m0,p,.8).a; float dn=S(L1,m1,p,1.4).a; c=mix(c,c*c*.5,0.)*(1.-dn); c*=1.-S(L2,m2,p,.8).a*.96;
    float a=max(texture(A,p).a,0.); vec4 s=texture(A,p); float halo=B(A,I,p,14.,3.5); c*=1.+halo*.35*(1.-a); 
    c=mix(c,s.a>0.?s.rgb/max(s.a,.01)*1.5:vec3(0),s.a); c=mix(c,vec3(1.5),max(0.,flash)*.8*(1.-a)); c*=1.-S(L3,m3,p,.3).a; c*=1.-S(L4,m4,p,2.).a;
    float gr=h(p/px*.7+floor(t*18.)*13.7)-.5; c*=1.+gr*.26; c+=gr*.03; float sc=step(.9975,h(vec2(floor(p.x/px.x*.5),floor(t*9.)))); c+=sc*.09; c*=.96+.05*sin(t*23.)*sin(t*9.);
    c+=smoothstep(.012,0.,abs(e))*step(wt,1.7)*.5; vec4 x=texture(X,p); c+=x.rgb*1.4; o=vec4(c*.62,1);} `,
  glass: `vec3 gl(vec4 s,vec2 p,float g){vec3 k=s.rgb/max(s.a,.01); float m=max(k.r,max(k.g,k.b)); float lead=smoothstep(.02,.16,m); return k*mix(.5,g,lead);}
  void main(){ vec2 p=uv; vec2 src=lamp; float g=.7+.75*fbm(p*vec2(26.,17.))+.3*n(p*vec2(140.,60.)); vec2 q=(p-src)*vec2(1.78,1.); float d=length(q); float sun=mix(1.75,.34,smoothstep(.05,.95,d));
    vec4 b=S(L0,m0,p,.4); vec3 c=gl(b,p,g*sun*1.15); c=mix(c,c*vec3(1.2,.25,.3),dark*.7);
    vec3 ray=vec3(0); vec2 dir=(src-p); for(int i=0;i<18;i++){ float f=float(i)/18.; vec2 z=p+dir*(f*.85+h(p/px+fract(t))*.04); float bl=(1.-S(L1,m1,z,2.).a)*(1.-B(A,I,z,2.,2.)*.8); ray+=S(L0,m0,z,3.5).rgb*bl*(1.-f*.35);} ray/=18.;
    c*=1.-S(L1,m1,p,.8).a*.93; c+=ray*ray*3.4*(.65+.5*fbm(vec2(atan(q.y,q.x)*7.,t*.12))); vec4 s2=S(L2,m2,p,.4); vec3 k2=s2.rgb/max(s2.a,.01); c=mix(c,k2*mix(.35,1.6,step(.5,k2.r)),s2.a);
    float gy=${(584 / 720).toFixed(5)}; if(p.y>gy){ vec2 m=vec2(p.x+(n(p*vec2(60.,220.))-.5)*.012,gy-(p.y-gy)*1.55); vec3 r=S(L0,m0,vec2(m.x,m.y-.12),3.2).rgb*.55+ray*.5; vec4 ar=textureLod(A,m,1.8); r=mix(r,gl(ar,m,1.2),ar.a); vec4 s=S(L3,m3,p,0.); c=s.rgb*.8+r*(.34+.25*n(p*vec2(30.,90.)))*smoothstep(1.,gy,p.y+.02)*step(.05,s.r+s.g+s.b);} 
    vec4 a=texture(A,p); vec3 k=a.a>0.?a.rgb/max(a.a,.01):vec3(0); float lum=max(k.r,max(k.g,k.b)); float al=smoothstep(.08,.22,lum); vec2 gr=vec2(textureLod(A,p+vec2(2,0)*px,1.).g-textureLod(A,p-vec2(2,0)*px,1.).g,textureLod(A,p+vec2(0,2)*px,1.).g-textureLod(A,p-vec2(0,2)*px,1.).g); float spec=pow(max(0.,dot(normalize(vec3(-gr*2.+(vec2(n(p*70.),n(p*70.+9.))-.5)*.5,1.)),normalize(vec3(.35*sin(t*.7),-.5,.8)))),22.);
    vec3 ac=k*(.72+.75*g)*mix(.0,1.,al)*1.05+spec*mix(.35,.5,al)*vec3(1.,.95,.85)*.45; c+=texture(A,p).a>0.?vec3(0):textureLod(A,p,4.5).rgb*.5; c=mix(c,ac,a.a);
    c=mix(c,vec3(1.35,1.3,1.2),max(0.,flash)*.32*(1.-a.a)); c=over(c,S(L4,m4,p,1.)); vec4 x=texture(X,p); c+=x.rgb*1.4; o=vec4(c*.62,1);} `,
};
const POST = `#version 300 es
precision highp float; in vec2 uv; out vec4 o; uniform sampler2D C; uniform float bloom,vig,z; uniform vec2 sh,f;
void main(){ vec2 p=(uv-f)/z+f+sh; vec3 c=textureLod(C,p,0.).rgb/.62; vec3 b=vec3(0); for(int i=2;i<7;i++){ float l=float(i); vec2 e=exp2(l)/vec2(textureSize(C,0))*.6; b+=max(vec3(0),(textureLod(C,p+e,l).rgb+textureLod(C,p-e,l).rgb+textureLod(C,p+vec2(e.x,-e.y),l).rgb+textureLod(C,p+vec2(-e.x,e.y),l).rgb)*.25/.62-.62);} c+=b*bloom*.2; vec2 q=uv-.5; c*=1.-dot(q,q)*vig; c=c/(1.+max(vec3(0),c-.8)*.55); float n=fract(sin(dot(gl_FragCoord.xy,vec2(12.98,78.2)))*43758.5)-.5; o=vec4(c+n/160.,1);} `;
function GLView(canvas) {
  const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, preserveDrawingBuffer: !!window.__keep }); if (!gl) return null;
  const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(x)); return x; };
  const VS = `#version 300 es
out vec2 uv; void main(){ vec2 p=vec2(gl_VertexID%2*4-1,gl_VertexID/2*4-1); uv=vec2(p.x*.5+.5,.5-p.y*.5); gl_Position=vec4(p,0,1);}`;
  const VS2 = VS.replace('.5-p.y*.5', 'p.y*.5+.5');
  const prog = (v, f) => { const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, v)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, f)); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) console.error(gl.getProgramInfoLog(p)); const u = {}; return { p, u: n => n in u ? u[n] : (u[n] = gl.getUniformLocation(p, n)) }; };
  const progs = {}, post = prog(VS2, POST); gl.bindVertexArray(gl.createVertexArray()); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  const tex = src => { const x = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, x); for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v); if (src) { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); gl.generateMipmap(gl.TEXTURE_2D); } return x; };
  const act = tex(), fx = tex(), col = tex(), fb = gl.createFramebuffer(); let layers = [], widths = [], fw = 0, fh = 0;
  const up = (x, src, mip) => { gl.bindTexture(gl.TEXTURE_2D, x); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); if (mip) gl.generateMipmap(gl.TEXTURE_2D); };
  return {
    stage(cs) { layers.forEach(l => gl.deleteTexture(l)); layers = cs.map(tex); widths = cs.map(c => c.width / QS); },
    draw(name, A, X, u) {
      const P = progs[name] || (progs[name] = prog(VS, HEAD + MAT[name])), W = canvas.width, H = canvas.height; up(act, A, true); up(fx, X, false);
      if (fw !== W || fh !== H) { fw = W; fh = H; gl.bindTexture(gl.TEXTURE_2D, col); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, W, H, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, col, 0); }
      gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.viewport(0, 0, W, H); gl.useProgram(P.p); [...layers, act, fx].forEach((x, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, x); }); ['L0', 'L1', 'L2', 'L3', 'L4', 'A', 'X'].forEach((n, i) => gl.uniform1i(P.u(n), i));
      widths.forEach((w, i) => gl.uniform2f(P.u('m' + i), VW / w, u.cam * PAR[i] / w)); gl.uniform1f(P.u('t'), u.t); gl.uniform1f(P.u('flash'), u.flash); gl.uniform1f(P.u('dark'), u.dark); gl.uniform2f(P.u('lamp'), ...u.lamp); gl.uniform4f(P.u('wipe'), ...u.wipe); gl.uniform1f(P.u('wt'), u.wt); gl.uniform3f(P.u('c0'), ...u.c0); gl.uniform3f(P.u('c1'), ...u.c1); gl.uniform2f(P.u('px'), 1 / VW, 1 / VH); gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, col); gl.generateMipmap(gl.TEXTURE_2D); gl.useProgram(post.p); gl.uniform1i(post.u('C'), 0); gl.uniform1f(post.u('bloom'), u.bloom); gl.uniform1f(post.u('vig'), u.vig); gl.uniform1f(post.u('z'), u.zoom); gl.uniform2f(post.u('sh'), u.shake[0] / VW, u.shake[1] / VH); gl.uniform2f(post.u('f'), u.focus[0], 1 - u.focus[1]); gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
  };
}
