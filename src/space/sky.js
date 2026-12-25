// Backdrops: painted skies with depth, stars, the white light, the ringed planet, the black hole, the galaxy.
import * as THREE from 'three'
import { mat, HASH, rand, small, lite, tier, picture, V3, uTime, calm } from './base.js'

const tri = new THREE.BufferGeometry(); tri.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3))
const DEC = /* glsl */`vec3 dec(vec3 c){ return c*c*4.; }
#define PI 3.14159265
vec2 at(vec3 d){ return vec2(atan(d.x,-d.z)/PI+.5,asin(clamp(d.y,-1.,1.))/(PI*.5)+.5); }
vec2 atw(vec3 d,vec3 k){ return vec2(atan(d.x,-d.z)/PI*k.x+.5,(asin(clamp(d.y,-1.,1.))/(PI*.5)+k.z)*k.y+.5); }
float edge(vec2 u){ vec2 e=smoothstep(vec2(0.),vec2(.05,.09),u)*smoothstep(vec2(1.),vec2(.95,.91),u); return e.x*e.y; }`
export function back(frag, u = {}) {   // a full-screen backdrop that knows the direction of every pixel
  const P = { value: new THREE.Matrix4() }, W = { value: new THREE.Matrix4() }, C = { value: V3() }
  const m = new THREE.Mesh(tri, mat(/* glsl */`varying vec3 vD; uniform mat4 uP,uW; void main(){ vec4 f=uP*vec4(position.xy,1.,1.); vD=mat3(uW)*(f.xyz/f.w); gl_Position=vec4(position.xy,1.,1.); }`, /* glsl */`precision highp float; varying vec3 vD; uniform float uTime; uniform vec3 uC; ${HASH}${DEC}\n` + frag, { uP: P, uW: W, uC: C, ...u }, { depthTest: false, depthWrite: false }))
  m.sky = true; m.frustumCulled = false; m.renderOrder = -100; m.onBeforeRender = (r, s, cam) => { P.value.copy(cam.projectionMatrixInverse); W.value.copy(cam.matrixWorld); C.value.setFromMatrixPosition(cam.matrixWorld); m.material.uniformsNeedUpdate = true }; return m
}
export const pic = (n, o) => picture(`/sky/${n}${tier === '-l' && n.startsWith('earth') ? '' : tier}.webp`, o)

/* three painted depths that slide against each other as the camera moves */
export async function deep(name, { gain = 1, slide = [.02, .07, .16], wide = [1.5, 1.4, 0], glow = '', fine = .8 } = {}) {
  const [tF, ...T] = await Promise.all([picture('/sky/fine.webp', { wrap: true, mips: true }), ...[0, 1, 2].map(i => pic(name + i))]), m = back(/* glsl */`uniform sampler2D t0,t1,t2,tF; uniform vec3 uS,uK; uniform float uGain;
    float fine(vec2 u,vec3 c){ vec2 p=u*vec2(4.,2.), w=sqrt(max(c.rg+c.b,0.))*.16; return (texture2D(tF,p*1.6+w).r-.5)+(texture2D(tF,mat2(.8,.6,-.6,.8)*p*4.3-w*1.7).r-.5)*.7; }
    vec4 lay(sampler2D t,vec3 d){ vec2 u=atw(d,uK); vec2 v=clamp(u,.002,.998); float e=edge(u); return vec4(dec(texture2D(t,vec2(v.x,.5+v.y*.5)).rgb)*e,texture2D(t,vec2(v.x,v.y*.5)).r*e); }
    void main(){ vec3 d=normalize(vD); vec2 u=atw(normalize(d+uC*uS.x),uK); vec3 c=dec(texture2D(t0,clamp(u,.001,.999)).rgb)*edge(u); c*=exp(fine(u,c)*${fine.toFixed(2)}); ${glow} vec4 a=lay(t1,normalize(d+uC*uS.y)); c=c*(1.-a.a)+a.rgb; a=lay(t2,normalize(d+uC*uS.z)); c=c*(1.-a.a)+a.rgb; gl_FragColor=vec4(c*uGain,1.); }`, { tF, t0: T[0], t1: T[1], t2: T[2], uS: V3(...slide), uK: V3(...wide), uGain: gain }); m.textures = T; return m
}
export async function flat(name, { gain = 1, slide = .01, wide = [1.5, 1.4, 0] } = {}) { const t = await pic(name), m = back(/* glsl */`uniform sampler2D t0; uniform float uS,uGain; uniform vec3 uK; void main(){ vec2 u=atw(normalize(normalize(vD)+uC*uS),uK); gl_FragColor=vec4(dec(texture2D(t0,clamp(u,.001,.999)).rgb)*edge(u)*uGain,1.); }`, { t0: t, uS: slide, uK: V3(...wide), uGain: gain }); m.textures = [t]; return m }

/* stars: far ones stay put, near ones drift past. big ones get fine cross rays */
export function stars(n, { seed = 1, near = 0, box = 9, size = 1, gain = 1, big = 26, front = false } = {}) {
  if (small || lite) { n = n * .6 | 0; near = near * .6 | 0 } const N = n + near + big, r = rand(seed), p = new Float32Array(N * 3), a = new Float32Array(N * 4)
  for (let i = 0; i < N; i++) { const far = i < n + big; if (far) { let x, y, z, l; do { x = r() * 2 - 1; y = r() * 2 - 1; z = r() * 2 - 1; l = Math.hypot(x, y, z) } while (l > 1 || l < .1 || (front && z / l > .2)); p.set([x / l, y / l, z / l], i * 3) } else p.set([(r() - .5) * box, (r() - .5) * box, (r() - .5) * box], i * 3); const m = Math.pow(r(), 7), t = r(); a.set([i < big ? 14 + 40 * r() * r() * r() : far ? 1.15 + 3.0 * m : .7 + 1.0 * r(), i < big ? 1 : far ? .42 + 2.6 * m + .3 * r() : .35 + .3 * r(), t, far ? 0 : 1], i * 4) }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('a', new THREE.BufferAttribute(a, 4))
  const u = { uPx: { value: 1 }, uGain: { value: gain * size }, uBox: { value: box } }, m = new THREE.Points(g, mat(/* glsl */`attribute vec4 a; uniform float uPx,uTime,uBox; varying vec3 vC; varying float vS; void main(){ vec3 q; float k=1.; if(a.w<.5) q=cameraPosition+position*1500.; else { q=mod(position-cameraPosition+vec3(uTime*.02,uTime*.013,0.)+uBox*.5,uBox)-uBox*.5; float l=length(q); k=smoothstep(uBox*.5,uBox*.3,l)*smoothstep(.15,.9,l); q+=cameraPosition; }
    gl_Position=projectionMatrix*viewMatrix*vec4(q,1.); float s=a.x*uPx; if(a.w>.5) s*=clamp(2.4/length(q-cameraPosition),.6,3.); gl_PointSize=max(s,1.6); float tw=a.x>8.?.9+.1*sin(uTime*1.3+a.z*40.):.82+.18*sin(uTime*(1.+a.z*2.)+a.z*90.); vS=a.x>8.?1.:0.; vec3 w=mix(vec3(1.,.80,.60),vec3(.68,.80,1.),smoothstep(.12,.75,a.z)); vC=w*a.y*tw*k*min(1.,s*s/2.56); }`,
    /* glsl */`varying vec3 vC; varying float vS; uniform float uGain; void main(){ vec2 p=gl_PointCoord*2.-1.; float d=dot(p,p); float a; if(vS>.5){ float l=sqrt(d); vec2 e=abs(p), h=abs(vec2(.5*p.x+.866*p.y,-.866*p.x+.5*p.y)), j=abs(vec2(.5*p.x-.866*p.y,.866*p.x+.5*p.y)); float ray=exp(-e.x*60.)+exp(-h.x*60.)+exp(-j.x*60.); a=(exp(-d*170.)*3.2+exp(-l*13.)*.30+ray*.26*exp(-l*3.8))*smoothstep(1.,.6,l); } else a=exp(-d*3.2)*smoothstep(1.,.5,d)*1.25; gl_FragColor=vec4(vC*a*uGain,1.); }`, u, { depthWrite: false, depthTest: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendEquation: THREE.AddEquation }))
  m.frustumCulled = false; m.renderOrder = -50; m.onBeforeRender = (r, s, c) => { const h = r.getRenderTarget()?.height ?? 1000; u.uPx.value = Math.max(.7, h / 950) }; return m
}
/* one bright star that can sit in a hand */
export function star(size = .3, color = [1, 1, 1]) {
  const u = { uOn: { value: 1 }, uCol: { value: new THREE.Color(...color) }, uSize: { value: size } }, g = new THREE.PlaneGeometry(2, 2), m = new THREE.Mesh(g, mat(/* glsl */`varying vec2 vP; uniform float uSize; void main(){ vP=position.xy; vec4 v=viewMatrix*modelMatrix*vec4(0.,0.,0.,1.); v.xy+=position.xy*uSize; gl_Position=projectionMatrix*v; }`,
    /* glsl */`varying vec2 vP; uniform float uOn,uTime; uniform vec3 uCol; void main(){ vec2 p=vP; float l=length(p); if(l>1.) discard; vec2 e=abs(p),h=abs(vec2(.5*p.x+.866*p.y,-.866*p.x+.5*p.y)),j=abs(vec2(.5*p.x-.866*p.y,.866*p.x+.5*p.y)); float pu=1.+.06*sin(uTime*2.3); float ray=exp(-e.x*70.)+exp(-h.x*70.)*.8+exp(-j.x*70.)*.8; float a=exp(-l*l*420./pu)*5.+exp(-l*20.)*.95+exp(-l*6.)*.11+ray*.42*exp(-l*4.6*pu); a*=smoothstep(1.,.55,l)*uOn; gl_FragColor=vec4(mix(uCol,vec3(1.),smoothstep(.10,.0,l))*a,1.); }`, u, { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor }))
  m.frustumCulled = false; m.renderOrder = 20; m.u = u; return m
}

/* the picture's blinding white light with brushed grey streaks curling under it */
export async function light() {
  const t = await picture('/sky/strokes.webp', { wrap: true, mips: true }), m = back(/* glsl */`uniform sampler2D tS; uniform float uL; uniform vec2 uAt,uWide; void main(){ vec3 d=normalize(vD); vec2 p=vec2(d.x,d.y)/max(-d.z,.12); p=(p-uAt)/uWide; float r=length(p*vec2(1.,1.12)); float a=atan(p.x,-p.y); float sw=a/6.2832+r*.045+uTime*.0011;
     vec4 s=textureLod(tS,vec2(sw,r*.62),0.), s2=textureLod(tS,vec2(sw*1.0+.37+uTime*.0007,r*1.35+.2),0.); float st=clamp(s.r*1.5-.35+s.g*.35,0.,1.3)*.75+(s2.r-.4)*.55; float R=.80*uL+.001; float x=r/R;
     float core=smoothstep(1.02+.10*(s.b-.5),.70,x); float halo=exp(-max(x-.72,0.)*2.1); float body=halo*mix(1.,clamp(st,.02,1.25),smoothstep(.85,1.35,x)); float fade=smoothstep(3.0,1.25,x+(s.r-.5)*.5); vec3 c=vec3(1.,.985,.955)*(core*1.30+body*.78*fade);
     float l1=smoothstep(.010,.0,abs(r-R*(1.10+.035*(s2.b-.5)*4.)))*smoothstep(2.3,.4,abs(a)); c-=vec3(.10,.09,.05)*l1*core*0.; c+=vec3(.9)*smoothstep(.985,1.,h21(floor(vec2(a*70.,r*46.))))*smoothstep(1.4,2.2,x)*smoothstep(3.6,2.4,x)*.22*smoothstep(.5,.2,length(fract(vec2(a*70.,r*46.))-.5)*vec2(1.6,.8).x);
     gl_FragColor=vec4(max(c,0.)*smoothstep(0.,.25,uL),1.); }`, { tS: t, uL: 0, uAt: new THREE.Vector2(0, .62), uWide: new THREE.Vector2(.92, .74) }); m.textures = [t]; return m
}

/* a ringed giant, worked out per pixel: rings shade the planet, the planet shades the rings */
export async function giant() {
  const t = await pic('planet', { wrap: true, mips: true }), n = 1024, d = new Uint8Array(n * 4), r = rand(9), kn = Array.from({ length: 260 }, r), no = (x, f) => { x *= f; const i = Math.floor(x), u = x - i, s = u * u * (3 - 2 * u); return kn[i % 260] * (1 - s) + kn[(i + 1) % 260] * s }
  for (let i = 0; i < n; i++) { const x = i / n; let k = .30 + .55 * no(x, 9) + .28 * (no(x, 60) - .5) + .30 * (no(x, 210) - .5); k *= x < .20 ? .16 + x * 1.2 : 1; k += x > .24 && x < .60 ? .26 : 0; if (x > .645 && x < .705) k *= .05; if (x > .862 && x < .872) k *= .08; k *= Math.min(1, x * 22) * Math.min(1, (1 - x) * 26); const w = .7 + .3 * no(x + .3, 23); d.set([Math.max(0, Math.min(255, k * 255)), w * 255, 0, 255], i * 4) }
  const ring = new THREE.DataTexture(d, n, 1); ring.magFilter = THREE.LinearFilter; ring.minFilter = THREE.LinearFilter; ring.needsUpdate = true
  const m = back(/* glsl */`uniform sampler2D tP,tR; uniform vec3 uO,uN,uSun; uniform float uR; const float A=1.24,B=2.32;
    vec2 ringAt(float r){ float x=(r-A)/(B-A); return x<0.||x>1.?vec2(0.):texture2D(tR,vec2(x,.5)).rg; }
    void main(){ vec3 d=normalize(vD), o=(uC*.0+vec3(0.)-uO)/uR; vec3 c=vec3(0.); float b=dot(o,d), q=dot(o,o)-1., h=b*b-q; float cl=sqrt(max(dot(o,o)-b*b,0.)); float aa=fwidth(cl)+1e-5; float tP1=1e9; float cov=smoothstep(1.+aa,1.-aa,cl)*step(b,0.);
      float tr=-dot(o,uN)/dot(d,uN); vec3 pr=o+d*tr; float rr=length(pr);
      if(cov>0.){ tP1=-b-sqrt(max(h,0.)); vec3 p=normalize(o+d*tP1); vec3 e1=normalize(cross(uN,vec3(.31,.2,1.))), e2=cross(uN,e1); float la=asin(clamp(dot(p,uN),-1.,1.)), lo=atan(dot(p,e2),dot(p,e1)); vec2 uv=vec2(lo/(2.*PI)+uTime*.0012,la/PI+.5); vec3 al=dec(textureGrad(tP,uv,vec2(aa*.30,0.),vec2(0.,aa*.5)).rgb); float nl=dot(p,uSun); float ts=-dot(p,uN)/dot(uSun,uN); float sh=ts>0.?ringAt(length(p+uSun*ts)).x:0.; float lit=smoothstep(-.06,.55,nl)*(1.-.82*sh); float nv=max(-dot(p,d),0.); c=al*(lit*1.35+.006)*(.55+.45*nv); c+=vec3(.42,.60,1.)*pow(1.-nv,4.)*smoothstep(-.15,.5,nl)*.42; c*=cov; }
      float gl=exp(-max(cl-1.,0.)*26.)*step(1.,cl)*step(b,0.); vec3 lim=normalize(o-d*b); c+=vec3(.35,.52,.95)*gl*smoothstep(-.1,.7,dot(lim,uSun))*.30;
      if(tr>0.&&tr<tP1){ vec2 k=ringAt(rr); float fw=fwidth(rr)*2.6/(B-A); float al=k.x*mix(1.,.75,clamp(fw*8.,0.,1.)); if(al>.002){ float along=dot(pr,uSun); float pd=length(pr-uSun*along); float sh=along<0.?smoothstep(.86,1.05,pd):1.; float side=dot(uSun,uN)*dot(-d,uN); float th=side>0.?1.:.42+.8*pow(max(dot(d,uSun),0.),6.); vec3 rc=mix(vec3(.60,.55,.52),vec3(.98,.93,.85),k.y); float gr=.88+.24*h21(floor(vec2(rr*900.,atan(pr.z,pr.x)*500.)))*smoothstep(.0025,.0002,fw); c=mix(c,rc*al*th*1.02*(sh*.95+.05)*gr,al*(.93)); } }
      gl_FragColor=vec4(c,1.); }`, { tP: t, tR: ring, uO: V3(-6, 0, -22), uR: 5, uN: V3(.2, 1, .1).normalize(), uSun: V3(.8, .3, .4).normalize() }, {}); m.material.blending = THREE.CustomBlending; m.material.blendSrc = THREE.OneFactor; m.material.blendDst = THREE.OneMinusSrcColorFactor; m.renderOrder = -40; m.textures = [t]; return m
}

/* the black hole. light paths are solved once (Schwarzschild), then every pixel looks its bent path up */
const R0 = 24, NP = 512, NV = 320, PH = Math.PI * 3
function paths() {
  const d = new Uint16Array(NP * NV * 4), H = THREE.DataUtils.toHalfFloat, ac = Math.asin(1.5 * Math.sqrt(3) / R0 * Math.sqrt(1 - 1 / R0)), X = Math.PI / ac, h = PH / (NP - 1), S = 2, dh = h / S, F = u => -u + 1.5 * u * u
  for (let j = 0; j < NV; j++) { const v = j / (NV - 1), x = v < .5 ? 1 - (1 - 2 * v) ** 2 : 1 + (2 * v - 1) ** 2 * (X - 1), al = Math.max(1e-4, Math.min(Math.PI - 1e-4, x * ac)); let u = 1 / R0, w = u / Math.tan(al) * Math.sqrt(1 - u), out = -1, dead = false
    const row = j * NP * 4; for (let i = 0; i < NP; i++) { d[row + i * 4] = H(dead ? 2 : out >= 0 ? 0 : u); for (let s = 0; s < S && !dead && out < 0; s++) { const k1 = w, l1 = F(u), k2 = w + dh / 2 * l1, l2 = F(u + dh / 2 * k1), k3 = w + dh / 2 * l2, l3 = F(u + dh / 2 * k2), k4 = w + dh * l3, l4 = F(u + dh * k3), un = u + dh / 6 * (k1 + 2 * k2 + 2 * k3 + k4); w += dh / 6 * (l1 + 2 * l2 + 2 * l3 + l4); if (un <= 0) out = i * h + s * dh + dh * u / (u - un); if (un >= 1) dead = true; u = un } }
    const e = H(out < 0 ? PH : out); for (let i = 0; i < NP; i++) d[row + i * 4 + 1] = e }
  const t = new THREE.DataTexture(d, NP, NV, THREE.RGBAFormat, THREE.HalfFloatType); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return { t, ac, X }
}
export async function hole() {
  const [s, sky] = await Promise.all([picture('/sky/strokes.webp', { wrap: true, mips: true }), pic('milky')]), { t, ac, X } = paths()
  const m = back(/* glsl */`uniform sampler2D tL,tS,tK; uniform vec3 uE,uN; uniform float uZoom,uSky; const float AC=${ac.toFixed(6)},X=${X.toFixed(4)},PH=${PH.toFixed(6)},R0=${R0}.;
    vec4 disc(float u,float ph,vec3 e1,vec3 e2){ float r=1./max(u,1e-3); if(r<2.75||r>13.5) return vec4(0.); vec3 p=cos(ph)*e1+sin(ph)*e2; vec3 a1=normalize(cross(uN,vec3(.13,.21,1.))), a2=cross(uN,a1); float an=atan(dot(p,a2),dot(p,a1))/(2.*PI); float lr=log(r/2.75)/1.592; float om=.052*pow(3./r,1.5); float T=60., f1=fract(uTime/T), f2=fract(uTime/T+.5); float w=abs(f1*2.-1.);
      vec2 b=vec2(an,lr*1.55); vec4 s1=textureLod(tS,b-vec2(om*(f1-.5)*T*2.,0.),0.), s2=textureLod(tS,b+vec2(.41,.27)-vec2(om*(f2-.5)*T*2.,0.),0.); vec4 s=mix(s1,s2,w); vec4 g1=textureLod(tS,vec2(an*2.-om*(f1-.5)*T*4.,lr*4.2+.3),0.);
      float den=clamp(s.r*1.55-.30+s.g*.45,0.,1.5)*(.62+.6*g1.r); den*=smoothstep(2.75,3.35,r)*smoothstep(13.5,7.,r); vec3 tan1=cross(uN,p); float be=sqrt(.5/(r-1.))*.92; float dop=sqrt(1.-1.5/r)/(1.-be*dot(tan1,normalize(e1*R0-p*r))); float I=pow(3.1/r,1.75)*pow(dop,3.2)*3.1; float te=clamp(pow(3./r,.7)*dop,0.,1.6); vec3 col=mix(vec3(1.,.42,.16),mix(vec3(1.,.80,.56),vec3(.80,.90,1.),smoothstep(.85,1.35,te)),smoothstep(.22,.80,te)); return vec4(col*I*den,clamp(den*1.25,0.,.96)); }
    void main(){ vec3 d=normalize(vD); vec3 e1=-uE; float ca=clamp(dot(d,uE),-1.,1.); vec3 pe=d-ca*uE; float sn=length(pe); vec3 e2=pe/max(sn,1e-5); float al=atan(sn,ca)*uZoom; float x=al/AC; float v=x<1.?.5-.5*sqrt(max(1.-x,0.)):.5+.5*sqrt((x-1.)/(X-1.)); v=clamp(v,0.,1.); float vv=(v*float(${NV - 1})+.5)/float(${NV}); vec3 c=vec3(0.); float T=1.;
      float ph=atan(-dot(e1,uN),dot(e2,uN)); if(ph<0.) ph+=PI; for(int k=0;k<3;k++){ float q=ph+float(k)*PI; if(q>PH) break; float u=texture2D(tL,vec2((q/PH*float(${NP - 1})+.5)/float(${NP}),vv)).r; if(u>.05&&u<.45){ vec4 s=disc(u,q,e1,e2); c+=T*s.rgb; T*=1.-s.a; } }
      float out1=texture2D(tL,vec2(.5,vv)).g; float open=smoothstep(.999,1.004,x); vec3 o=cos(out1)*e1+sin(out1)*e2; o=mix(o,d,smoothstep(9.,16.,x)); vec2 su=atw(o,vec3(1.0,1.5,.10)); su.x=abs(fract(su.x*.8+.1)*2.-1.); vec3 sk=dec(textureLod(tK,clamp(su,.001,.999),0.).rgb)*edge(vec2(.5,su.y))*uSky; c+=T*open*sk; c+=vec3(1.,.93,.84)*exp(-abs(x-1.015)*95.)*.55*T;
      gl_FragColor=vec4(c,1.); }`, { tL: t, tS: s, tK: sky, uE: V3(0, .1, -1).normalize(), uN: V3(.1, 1, .16).normalize(), uZoom: .5, uSky: .11 }); m.textures = [s, t, sky]; return m
}

/* a spiral galaxy: a few thin sheets of painted light, one above the other */
export async function spiral() {
  const t = await picture(`/sky/galaxy${tier}.webp`, { mips: true }), g = new THREE.Group(), n = 5
  for (let i = 0; i < n; i++) { const y = (i - (n - 1) / 2) / ((n - 1) / 2), m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), mat(/* glsl */`varying vec2 vU; varying vec3 vW; void main(){ vU=uv; vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`, /* glsl */`varying vec2 vU; varying vec3 vW; uniform sampler2D t; uniform float uK; void main(){ vec3 c=texture2D(t,vU).rgb; c=c*c*4.; c.g=max(c.g,min(c.r,c.b)*.94); float l=max(c.r,max(c.g,c.b)); c*=mix(1.,smoothstep(.05+.5*uK,.9,l),min(uK*1.4,1.)); vec2 p=vU-.5; float e=smoothstep(.5,.40,length(p)); gl_FragColor=vec4(c*e*${(.80 / n).toFixed(3)}*smoothstep(.0,.8,length(vW-cameraPosition)),1.); }`, { t, uK: Math.abs(y) }, { side: THREE.DoubleSide, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor })); m.position.y = y * .008; m.renderOrder = -45; g.add(m) }
  g.textures = [t]; return g
}
