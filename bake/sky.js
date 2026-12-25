// Paints the skies once, on the graphics card, at far more steps than a live page could afford. Open /bake.html and call paint(name, scale).
import * as THREE from 'three'
const COMMON = /* glsl */`precision highp float; uniform vec2 uAt,uSize; uniform float uLayer; out vec4 o;
#define PI 3.14159265
vec3 h3(vec3 p){ p=fract(p*vec3(.1031,.1030,.0973)); p+=dot(p,p.yxz+33.33); return fract((p.xxy+p.yxx)*p.zyx)*2.-1.; }
float h1(vec3 p){ p=fract(p*.1031); p+=dot(p,p.zyx+31.32); return fract((p.x+p.y)*p.z); }
float n3(vec3 p){ vec3 i=floor(p),f=p-i,u=f*f*f*(f*(f*6.-15.)+10.);
 return 1.25*mix(mix(mix(dot(h3(i),f),dot(h3(i+vec3(1,0,0)),f-vec3(1,0,0)),u.x),mix(dot(h3(i+vec3(0,1,0)),f-vec3(0,1,0)),dot(h3(i+vec3(1,1,0)),f-vec3(1,1,0)),u.x),u.y),
  mix(mix(dot(h3(i+vec3(0,0,1)),f-vec3(0,0,1)),dot(h3(i+vec3(1,0,1)),f-vec3(1,0,1)),u.x),mix(dot(h3(i+vec3(0,1,1)),f-vec3(0,1,1)),dot(h3(i+vec3(1,1,1)),f-vec3(1,1,1)),u.x),u.y),u.z); }
const mat3 M=mat3(0.,.8,.6,-.8,.36,-.48,-.6,-.48,.64);
float fbm(vec3 p,int n){ float a=.5,s=0.; for(int i=0;i<n;i++){ s+=a*n3(p); p=M*p*2.03+1.7; a*=.5; } return s; }
float rid(vec3 p,int n){ float a=.5,s=0.,w=1.; for(int i=0;i<n;i++){ float r=1.-abs(n3(p))*1.9; r=max(r,0.); r*=r; s+=a*r*w; w=clamp(r*1.6,0.,1.); p=M*p*2.07+3.1; a*=.52; } return s; }
vec3 enc(vec3 c){ c=sqrt(clamp(c/4.,0.,1.)); return c+(h3(vec3(gl_FragCoord.xy+uAt,3.))*.5+h3(vec3(gl_FragCoord.xy+uAt,9.))*.5)*.5/255.; }
vec2 uv(){ return (gl_FragCoord.xy+uAt)/uSize; }
vec3 dir(vec2 u){ float lo=(u.x-.5)*PI, la=(u.y-.5)*PI*.5; return vec3(sin(lo)*cos(la),sin(la),-cos(lo)*cos(la)); }
`
const JOB = {
  // the Milky Way: a tilted band of unresolved stars, a warm heart, dust in front
  milky: { w: 4096, h: 2048, f: /* glsl */`void main(){ vec3 d=dir(uv()); float t=.50; mat2 R=mat2(cos(t),-sin(t),sin(t),cos(t)); vec3 g=d; g.xy=R*g.xy; g.yz=mat2(.985,-.174,.174,.985)*g.yz;
    float b=asin(clamp(g.y,-1.,1.)), l=atan(g.x,-g.z); vec3 p=g*3.; vec3 w=vec3(fbm(p*1.3,5),fbm(p*1.3+9.,5),fbm(p*1.3+21.,5));
    float bb=b+w.x*.10; float wide=.115+.10*exp(-l*l*3.2); float band=exp(-pow(abs(bb)/wide,1.45)); float halo=exp(-abs(bb)/.34);
    float bulge=exp(-(l*l*3.2+bb*bb*15.)); float cloud=.55+.9*fbm(g*7.+w*1.8,7)+.55*fbm(g*22.+w*2.,5); cloud=max(cloud,.08);
    vec3 warm=vec3(1.,.80,.58), cool=vec3(.62,.74,1.); vec3 col=mix(cool*.95,warm,clamp(bulge*1.3+.25*band,0.,1.));
    vec3 c=col*(band*cloud*(.34+1.05*bulge)+bulge*.62+halo*.040);
    // dust: long torn ribbons near the middle line
    vec3 q=g*vec3(2.6,6.2,2.6)+w*1.35; float lane=rid(q,8); float lane2=rid(g*vec3(6.,12.,6.)+w*2.6+5.,7); float near=exp(-pow(abs(bb+.012+.05*w.y)/(.085+.05*exp(-l*l)),2.));
    float dust=smoothstep(.62,1.25,lane*1.05+near*.42+fbm(g*5.+w*2.,6)*.75)*smoothstep(.0,.45,near+.12*band); dust+=smoothstep(.38,.95,lane2)*near*.50; dust=clamp(dust*1.25,0.,1.6);
    c*=exp(-dust*vec3(1.75,2.25,3.0)); c+=vec3(.016,.009,.006)*dust*band;
    // pink birth clouds and blue star clouds
    float knot=smoothstep(.36,.66,fbm(g*13.+3.,5)+.24*band)*exp(-abs(bb)/.07)*(1.-bulge); c+=vec3(.95,.20,.34)*knot*.34*exp(-dust*.7);
    float grain=h1(floor(vec3((gl_FragCoord.xy+uAt)/1.,1.))); float fine=pow(grain,26.)*band*2.0*exp(-dust*1.4)+pow(h1(floor(vec3((gl_FragCoord.xy+uAt)/2.,5.))),60.)*band*2.2*exp(-dust); c+=mix(cool,warm,h1(floor(vec3((gl_FragCoord.xy+uAt)/2.,7.))))*fine*.75;
    c+=vec3(.0035,.005,.010)*(1.+2.*max(0.,fbm(g*2.2,5)+.2)); o=vec4(enc(c*1.05),1.); }` },
  // the nebula, cut in three depths (uLayer 0 far, 1 middle, 2 near)
  nebula: { w: 4096, h: 2048, layers: 3, f: /* glsl */`const vec3 S=vec3(.55,.35,-4.6), S2=vec3(-2.7,-.75,-5.2);
    float den(vec3 p,int n){ vec3 q=p*.46; vec3 w=vec3(fbm(q+2.,4),fbm(q+11.,4),fbm(q+23.,4)); float r=length((p-S)*vec3(.9,1.05,.8)), r2=length(p-S2); float cav=smoothstep(.35,2.5,r+w.x*1.7)*smoothstep(.2,1.3,r2+w.y*1.2); float f=fbm(q*1.25+w*1.45,n)*1.35+rid(q*1.5+w*1.7,n-2)*.60-.20; float sh=exp(-pow((r+w.z*1.3-2.35)/1.35,2.)); float bank=exp(-pow((p.y+1.55+.35*p.x+w.x*1.2)/.75,2.))*.8; float env=clamp(sh+bank,0.,1.); float d=(f+.30)*cav*env-.13-.10*(1.-env); return max(d*1.25,0.); }
    void main(){ vec3 rd=dir(uv()); float a=uLayer<.5?4.2:uLayer<1.5?2.5:1.25, z=uLayer<.5?8.6:uLayer<1.5?4.2:2.5; int N=uLayer<.5?110:60; float dt=(z-a)/float(N); float t=a+dt*(h1(vec3(gl_FragCoord.xy+uAt,uLayer))); vec3 c=vec3(0.); vec3 T=vec3(1.); float cut=uLayer<.5?0.:uLayer<1.5?.20:.40;
     for(int i=0;i<N;i++){ vec3 p=rd*t; float d=max(den(p,7)-cut,0.); if(d>.001){ vec3 ls=S-p; float r=length(ls); ls/=r; float sh=0.; for(int k=1;k<=5;k++){ sh+=max(den(p+ls*float(k)*.16,4)-cut,0.)*.16; } float r2=length(p-S2);
         float lit=exp(-sh*5.5)/(.30+r*r*.42); float lit2=.55/(.30+r2*r2*1.1); float ion=smoothstep(3.1,.7,r+fbm(p*1.1,4)*1.3);
         vec3 teal=vec3(.10,.78,.66), blue=vec3(.16,.34,1.), rose=vec3(1.,.22,.42), vio=vec3(.50,.22,.95); vec3 e=mix(mix(vio,rose,clamp(.5+fbm(p*.8+5.,4)*1.5,0.,1.)),mix(teal,blue,clamp(.35+fbm(p*.9+15.,4)*1.4,0.,1.)),ion);
         float thin=exp(-d*3.2); vec3 em=e*lit*d*(1.7*thin+.35)+vec3(1.,.58,.80)*lit*smoothstep(.12,.45,d)*exp(-d*2.)*.55+vec3(.42,.62,1.)*lit2*d*thin*1.5+vec3(.05,.03,.10)*d;
         vec3 ext=vec3(1.25,1.5,1.75)*d*(1.1+3.2*smoothstep(.15,.6,d)); vec3 s=exp(-ext*dt*2.2); c+=T*em*dt*2.7; T*=s; if(T.g<.01) break; } t+=dt; }
     if(uLayer<.5){ vec3 g=rd; float r=acos(clamp(dot(g,normalize(S)),-1.,1.)); c+=T*(vec3(.006,.012,.026)*(1.+1.4*fbm(g*3.,6))+vec3(.045,.17,.20)*exp(-r*3.0)*(1.+1.2*fbm(g*4.,6))+vec3(.60,.85,.95)*exp(-r*11.)*.50); }
     o=uLayer<.5?vec4(enc(c*1.15),1.):vec4(enc(c*1.15),1.-dot(T,vec3(.3333))); }` },
  // where stars are born: lit cliffs of dust under a blue glow
  cliffs: { w: 4096, h: 2048, layers: 3, f: /* glsl */`uniform float uu; const vec3 L=normalize(vec3(-.25,.95,.05));
    float top(vec3 p,float s){ float m=fbm(vec3(p.x*.34+s*3.7,s,p.z*.34),4); float k=rid(vec3(p.x*.55+s,s*2.,p.z*.55),4); return m*3.2+pow(max(k,0.),2.)*1.35*(.4+max(m+.3,0.)*1.6)+.30*abs(p.x)*.55; }
    float den(vec3 p,int n,float s,float base){ vec3 q=p*.95+vec3(s*7.,0.,0.); vec3 w=vec3(fbm(q+1.,4),fbm(q*vec3(1.,.55,1.)+14.,4),fbm(q+31.,4)); float h=base+top(p+w*.5,s); float d=(h-p.y)*1.55+fbm(q*vec3(1.35,.8,1.35)+w*1.0,n)*1.35+(rid(q*vec3(1.5,.62,1.5)+w*1.1,n-3)-.45)*.70; return clamp(d,0.,2.4); }
    void main(){ vec3 rd=dir(uv()); float s=uLayer<.5?0.:uLayer<1.5?1.:2.; float a=uLayer<.5?5.6:uLayer<1.5?3.3:1.6, z=uLayer<.5?10.5:uLayer<1.5?5.4:3.0; float base=uLayer<.5?-1.55:uLayer<1.5?-2.75:-2.35; int N=uLayer<.5?120:90; float dt=(z-a)/float(N); float t=a+dt*h1(vec3(gl_FragCoord.xy+uAt,uLayer)); vec3 c=vec3(0.),T=vec3(1.);
     for(int i=0;i<N;i++){ vec3 p=rd*t; float d=den(p,8,s,base); if(d>.002){ float sh=0.; for(int k=1;k<=6;k++){ float hh=float(k)*float(k)*.052; sh+=den(p+(uLayer<.5?L:normalize(vec3(-.3,.62,-.9)))*hh,6,s,base)*(uLayer<.5?.10:.17)*float(k); } float lit=exp(-sh*2.1), deep=exp(-sh*.42); float glow=exp(-d*2.6);
         vec3 rust=vec3(.95,.27,.085), gold=vec3(1.,.60,.27), dark=vec3(.30,.075,.035); vec3 e=mix(rust,gold,smoothstep(.35,1.,lit))*lit*.72+dark*.34*deep+vec3(.018,.012,.022); vec3 ext=vec3(3.,3.6,4.4)*d*2.1; vec3 st=exp(-ext*dt); c+=T*(e*(1.-st)*1.05+vec3(.95,.55,.42)*glow*lit*d*dt*.30); T*=st; if(T.r<.01) break; } t+=dt; }
     if(uLayer<.5){ float y=rd.y; vec3 g=rd; vec3 w=vec3(fbm(g*2.2,5),fbm(g*2.2+7.,5),0.); float veil=fbm(g*vec3(2.4,1.6,2.4)+w*1.6,7); vec3 sky=.55*mix(vec3(.022,.090,.19),vec3(.006,.016,.055),smoothstep(-.1,.7,y))*(1.05+1.5*veil); sky+=vec3(.07,.18,.28)*exp(-max(y+.10+w.x*.2,0.)*4.8)*(.5+1.2*max(veil+.2,0.)); sky+=vec3(.26,.15,.14)*exp(-max(y+.22,0.)*8.)*.55; c+=T*max(sky,0.); }
     else c*=uLayer<1.5?.62:.40;
     o=uLayer<.5?vec4(enc(c),1.):vec4(enc(c),1.-dot(T,vec3(.3333))); }` },
  // a spiral galaxy seen from straight above
  galaxy: { w: 2048, h: 2048, f: /* glsl */`void main(){ vec2 p=(uv()-.5)*2.; float r=length(p), a=atan(p.y,p.x); vec3 q=vec3(p*2.4,0.); vec3 w=vec3(fbm(q+3.,5),fbm(q+13.,5),0.); float lr=log(r+.012);
     float ph=a*2.-lr*5.6+w.x*1.9+w.y*.8; float ph2=a*4.-lr*7.6+w.y*1.6+1.; float arm=pow(.5+.5*cos(ph),2.2), arm2=pow(.5+.5*cos(ph2),2.4); float disc=exp(-r*2.9)*smoothstep(1.,.62,r); float core=exp(-r*r*70.)*2.2+exp(-r*11.)*1.15;
     vec2 sw=vec2(cos(lr*3.),sin(lr*3.)); vec3 qs=vec3(mat2(sw.x,-sw.y,sw.y,sw.x)*p,0.); float cl=fbm(qs*8.+w*1.8,7), fi=rid(qs*7.+w*2.,7); float A=arm*.75+arm2*.42; float body=disc*(.10+1.25*A*(.55+1.3*max(cl+.25,0.)));
     float dl=pow(.5+.5*cos(ph+.95+cl*.7),7.); float dust=smoothstep(.30,.95,dl*.8+fi*.55-.12)*smoothstep(.03,.12,r)*smoothstep(.95,.5,r); vec3 young=vec3(.42,.60,1.), old=vec3(1.,.80,.55); vec3 c=mix(old,young,smoothstep(.06,.42,r+w.y*.08))*body*3.1+vec3(1.,.84,.62)*core;
     float knot=smoothstep(.34,.60,fbm(vec3(p*21.,2.),4)+.20*arm)*arm*disc*smoothstep(.10,.25,r); c+=vec3(1.,.24,.42)*knot*2.3; float cl2=smoothstep(.42,.62,fbm(vec3(p*34.,8.),3)+.24*arm)*arm*disc; c+=vec3(.55,.75,1.)*cl2*2.8; c*=exp(-dust*vec3(1.5,2.0,2.7)*1.1);
     float g=h1(floor(vec3((gl_FragCoord.xy+uAt),1.))); c+=mix(young,old,h1(floor(vec3((gl_FragCoord.xy+uAt),4.))))*pow(g,34.)*(disc*1.7+.012*smoothstep(1.,.7,r))*2.4; c*=smoothstep(1.,.80,r); o=vec4(enc(c),1.); }` },
  // a gas giant wrapped flat
  planet: { w: 2048, h: 1024, f: /* glsl */`void main(){ vec2 u=uv(); float lo=u.x*2.*PI, la=(u.y-.5)*PI; vec3 d=vec3(cos(lo)*cos(la),sin(la),sin(lo)*cos(la)); vec3 p=d*2.; vec3 q=p; for(int i=0;i<4;i++){ vec3 w=vec3(fbm(q*vec3(1.6,4.,1.6)+float(i)*3.,4),fbm(q*vec3(1.6,4.,1.6)+8.,4)*.30,fbm(q*vec3(1.6,4.,1.6)+17.,4)); q=p+w*.34; }
     float y=q.y*.5; float bands=fbm(vec3(y*9.,1.,2.),3)*.9+.45*sin(y*31.)+.22*sin(y*71.+1.); float fine=fbm(vec3(q.x*1.4,q.y*16.,q.z*1.4),6); float s=bands+fine*.75; vec3 a=vec3(.86,.78,.66), b=vec3(.50,.47,.50), cc=vec3(.95,.92,.86), e=vec3(.44,.52,.62); vec3 c=mix(b,a,smoothstep(-.7,.5,s)); c=mix(c,cc,smoothstep(.35,1.1,s)); c=mix(c,e,smoothstep(.55,1.,abs(d.y))*.75); c*=.80+.30*fine; o=vec4(enc(c*c*.80),1.); }` },
  // long brush strokes that wrap around left to right: x = angle, y = distance. r soft, g fine
  strokes: { w: 2048, h: 512, f: /* glsl */`float tile(float k,float sy,int n,float z){ vec2 u=uv(); float a=u.x*2.*PI; return fbm(vec3(cos(a)*k,sin(a)*k,u.y*sy+z),n); } void main(){ vec2 u=uv(); float w=tile(.7,4.,4,3.); float a=u.x*2.*PI; vec3 p=vec3(cos(a),sin(a),0.); float s=fbm(vec3(p.xy*.85,u.y*7.+w*1.2),6); float f=rid(vec3(p.xy*1.1+4.,u.y*22.+w*2.),5); float g=fbm(vec3(p.xy*2.2,u.y*60.+w*3.),5); float t=fbm(vec3(p.xy*5.,u.y*9.),6); o=vec4(s*.9+.5,f,g*.9+.5,1.); o.a=1.; o.rgb=clamp(o.rgb+h3(vec3(gl_FragCoord.xy+uAt,1.))*.5/255.,0.,1.); o.b=clamp(t*.9+.5,0.,1.); o.r=clamp(mix(o.r,g*.9+.5,.18),0.,1.); }` },
}
const r = new THREE.WebGLRenderer({ canvas: document.getElementById('c'), powerPreference: 'high-performance' }), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), sc = new THREE.Scene(), qd = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); qd.frustumCulled = false; sc.add(qd)
window.gpu = (() => { const g = r.getContext(), e = g.getExtension('WEBGL_debug_renderer_info'); return g.getParameter(e.UNMASKED_RENDERER_WEBGL) })()
window.paint = async (name, k = 1, only) => { const J = JOB[name], W = Math.round(J.w * k), H = Math.round(J.h * k), T = 128, rt = new THREE.WebGLRenderTarget(T, T, { depthBuffer: false }), u = { uAt: { value: new THREE.Vector2() }, uSize: { value: new THREE.Vector2(W, H) }, uLayer: { value: 0 } }
  qd.material = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: u, vertexShader: 'void main(){ gl_Position=vec4(position.xy,0.,1.); }', fragmentShader: COMMON + J.f, depthTest: false }); const t0 = performance.now(), buf = new Uint8Array(T * T * 4), out = []
  for (let L = 0; L < (J.layers ?? 1); L++) { if (only != null && only !== L) continue; const all = new Uint8Array(W * H * 4); u.uLayer.value = L
    for (let y = 0; y < H; y += T) for (let x = 0; x < W; x += T) { u.uAt.value.set(x, y); r.setRenderTarget(rt); r.render(sc, cam); r.readRenderTargetPixels(rt, 0, 0, T, T, buf); const w = Math.min(T, W - x), h = Math.min(T, H - y); await new Promise(q => setTimeout(q, 0)); for (let j = 0; j < h; j++) all.set(buf.subarray(j * T * 4, (j * T + w) * 4), ((H - 1 - y - j) * W + x) * 4) }
    const f = `${name}${J.layers ? L : ''}-${W}x${H}.bin`; await fetch('/__save?n=' + f, { method: 'POST', body: all }); out.push(f) }
  return out.join(' ') + ' ' + ((performance.now() - t0) / 1000).toFixed(1) + 's' }
window.ok = true
