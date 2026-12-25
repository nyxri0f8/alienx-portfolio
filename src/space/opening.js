// The opening: open space, a wormhole of many colours, Earth. Plus the multiverse that lies behind the name.
import * as THREE from 'three'
import { V3, ss, mix, calm, mat, picture, HASH, GLYPH, shared, rand, small } from './base.js'
import { key, place } from './places.js'
import { back, pic, stars, star, flat, giant, spiral } from './sky.js'

const shot = (b, p, l, f, o = {}) => key(b, p, l, f, { ps: [0, 0], psh: [0, 0, 0, 0], ...o })   // no dark band for text on phones
const ADD = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor }
const OVER = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor }
const WORLD = /* glsl */`varying vec3 vN,vW,vO; void main(){ vO=normalize(position); vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; vN=normalize(mat3(modelMatrix)*normal); gl_Position=projectionMatrix*viewMatrix*w; }`
const NOISE = /* glsl */`float n3(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*f*(f*(f*6.-15.)+10.); vec4 a=vec4(h34(i).x,h34(i+vec3(1,0,0)).x,h34(i+vec3(0,1,0)).x,h34(i+vec3(1,1,0)).x), b=vec4(h34(i+vec3(0,0,1)).x,h34(i+vec3(1,0,1)).x,h34(i+vec3(0,1,1)).x,h34(i+vec3(1,1,1)).x); vec4 c=mix(a,b,f.z); vec2 d=mix(c.xz,c.yw,f.x); return mix(d.x,d.y,f.y); }
float fbm(vec3 p){ float s=0.,a=.5; for(int i=0;i<5;i++){ s+=a*n3(p); p=p*2.03+vec3(7.1,3.3,1.7); a*=.5; } return s; }`

const PAL = /* glsl */`vec3 pal(float h){ h=fract(h)*6.; vec3 a=vec3(.14,.02,.95),b=vec3(.42,.02,1.),c=vec3(.95,.02,.30),d=vec3(1.,.03,.03),e=vec3(1.,.34,.02),f=vec3(.0,.55,.95); return h<1.?mix(a,b,h):h<2.?mix(b,c,h-1.):h<3.?mix(c,d,h-2.):h<4.?mix(d,e,h-3.):h<5.?mix(e,f,smoothstep(.2,.8,h-4.)):mix(f,a,h-5.); }`

/* a rocky or icy planet, painted by noise and lit by one sun */
function orb(r, A, B, C, air, sun, seed = 0) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, 72, 48), mat(WORLD, /* glsl */`precision highp float; varying vec3 vN,vW,vO; uniform vec3 uA,uB,uC2,uAir,uSun; uniform float uSeed; ${HASH}${NOISE}
    void main(){ vec3 N=normalize(vN), V=normalize(cameraPosition-vW), p=vO*2.1+uSeed; float w=fbm(p*1.1+4.), a=fbm(p+w*1.5), b=fbm(p*5.+a*2.); vec3 c=mix(uA,uB,smoothstep(.32,.66,a)); c=mix(c,uC2,smoothstep(.55,.72,b)*.7); c*=.55+.9*b;
      float e=.02; vec3 g=vec3(fbm(p*4.+vec3(e,0,0)),fbm(p*4.+vec3(0,e,0)),fbm(p*4.+vec3(0,0,e)))-fbm(p*4.); N=normalize(N-g*9.); float nl=dot(N,uSun), lit=smoothstep(-.05,.9,nl); float nv=max(dot(normalize(vN),V),0.); c*=lit*1.5; c+=uAir*pow(1.-nv,3.)*smoothstep(-.2,.6,dot(normalize(vN),uSun))*.9; gl_FragColor=vec4(c,1.); }`,
    { uA: new THREE.Color(...A), uB: new THREE.Color(...B), uC2: new THREE.Color(...C), uAir: new THREE.Color(...air), uSun: sun, uSeed: seed })); return m
}
/* a bubble with another universe inside */
export function bubble(r, tex, { gain = 1.2, hue = 0, zoom = [1.1, 1.1, 0], turn = 0, mask = false } = {}) {
  const u = { t: tex, uGain: gain, uHue: hue, uK: V3(...zoom), uTurn: turn, uOn: 1 }
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, 48, 32), mat(WORLD, /* glsl */`precision highp float; varying vec3 vN,vW,vO; uniform sampler2D t; uniform float uGain,uHue,uTurn,uOn,uTime; uniform vec3 uK; ${HASH}${GLYPH}
    void main(){ vec3 N=normalize(vN), V=normalize(vW-cameraPosition); float nv=clamp(-dot(N,V),0.,1.); vec3 d=refract(V,N,.72); vec3 q=d-N*.55; float cs=cos(uTurn),sn=sin(uTurn); q.xy=mat2(cs,-sn,sn,cs)*q.xy; q=normalize(q); vec2 uv=vec2(atan(q.x,-q.z)/3.14159*uK.x+.5,asin(clamp(q.y,-1.,1.))/1.5708*uK.y+.5+uK.z); uv=abs(fract(uv*.5+.5)*2.-1.);
      vec3 c=texture2D(t,uv).rgb; c=c*c*4.*uGain*smoothstep(.0,.5,nv); float f=1.-nv; vec3 ir=.5+.5*cos(6.2832*(f*1.5+uHue+vec3(0.,.33,.67))+uTime*.25); c+=ir*pow(f,3.2)*1.5+vec3(.9,.95,1.)*pow(f,9.)*.7; vec3 h=normalize(vec3(-.4,.75,.5)); c+=vec3(1.)*pow(max(dot(reflect(V,N),h),0.),90.)*1.2; float a=mix(.93,.5,pow(f,2.))*smoothstep(.0,.10,nv)*uOn; ${mask ? 'float k=1.-glyph(); c*=k; a*=k;' : ''} gl_FragColor=vec4(c*smoothstep(.0,.10,nv)*uOn,a); }`, mask ? { ...u, ...shared } : u, OVER)); m.renderOrder = -30; return m
}
/* a portal: the same light as the wormhole, turning inside a white ring */
export async function portal(R = 1.06) {
  const t = await picture('/sky/strokes.webp', { wrap: true, mips: true }), u = { tS: t, uOpen: 0, uHot: 0, uSpin: 0 }, m = new THREE.Mesh(new THREE.PlaneGeometry(R * 3.4, R * 3.4), mat('varying vec2 vP; void main(){ vP=position.xy; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', /* glsl */`precision highp float; varying vec2 vP; uniform sampler2D tS; uniform float uOpen,uHot,uSpin; ${PAL}
    void main(){ vec2 p=vP/${R.toFixed(3)}; float r=length(p), a=atan(p.y,p.x)/6.28318, O=max(uOpen,.001); if(r>1.7||uOpen<.004) discard; float lr=log(max(r,.02)); vec4 e=textureLod(tS,vec2(a*2.+uSpin*.10,.37+uSpin*.02),2.); float rim=O*(1.+(e.r-.5)*.045); float q=r/rim;
      vec4 s1=textureLod(tS,vec2(lr*.22+uSpin*.10+.1,a*2.+lr*.30),0.), s2=textureLod(tS,vec2(lr*.38+uSpin*.17+.4,a*4.-lr*.5),0.), s3=textureLod(tS,vec2(lr*.09+uSpin*.05,a-lr*.12),1.);
      float h=s3.b*.80+s1.b*.22+a-lr*.25+uSpin*.03; float body=pow(clamp(s1.r*1.35-.18,0.,1.),1.8), fil=pow(clamp(s1.g*1.25+s2.g*.55-.55,0.,1.),2.5); vec3 c=pal(h)*(.05+body*1.05)+pal(h+.16)*fil*1.5+vec3(1.,.94,.98)*pow(fil,2.6)*1.1; c*=.12+.86*smoothstep(.10,1.,q); c*=1.+uHot*.7;
      float in1=smoothstep(1.004,.985,q); float ring=exp(-abs(q-1.)*60.)*(1.05+uHot*.7)+exp(-abs(q-1.)*13.)*.20; float glow=exp(-max(q-1.,0.)*5.5)*.10*step(1.,q); float fl=pow(clamp(e.g*1.5-.35,0.,1.),2.)*exp(-max(q-1.,0.)*9.)*step(1.,q)*.8; vec3 rc=mix(vec3(1.),pal(a*3.+uSpin*.1),smoothstep(0.,.10,abs(q-1.))*.75);
      float on=smoothstep(0.,.12,uOpen); gl_FragColor=vec4((c*in1+rc*(ring+glow*2.+fl))*on*smoothstep(1.7,1.35,r),in1*on); }`, u, OVER))
  m.renderOrder = -20; m.textures = [t]; let hot = 0, spin = 0, last = 0; m.set = (o, time, h) => { const dt = Math.min(.1, Math.max(0, time - last)); last = time; hot += (h - hot) * (1 - Math.exp(-dt * 4)); spin += dt * (1 + hot * 2.2); const U = m.material.uniforms; U.uOpen.value = o; U.uHot.value = hot; U.uSpin.value = calm ? 3 : spin; m.visible = o > .004 }; return m
}
/* everything behind the name. it can only be seen through the lens around the mouse, or once the characters have dissolved */
export async function multiverse() {
  const [n0, mk, cl, ga] = await Promise.all([pic('nebula0'), pic('milky'), pic('cliffs0'), pic('galaxy', { mips: true })]), g = new THREE.Group()
  const sky = back(/* glsl */`uniform sampler2D tN,tM; uniform float uShow; ${GLYPH}
    vec3 rot(vec3 c,float a){ const vec3 k=vec3(.57735); float s=sin(a),o=cos(a); return max(c*o+cross(k,c)*s+k*dot(k,c)*(1.-o),0.); }
    void main(){ float k=(1.-glyph())*uShow; if(k<.002){ gl_FragColor=vec4(0.); return; } vec3 d=normalize(vD); vec2 u=abs(fract(atw(normalize(d+uC*.02),vec3(1.25,1.2,.02))*.5+.5)*2.-1.), v=abs(fract(atw(normalize(d.yxz*vec3(1.,-1.,1.)+uC*.03),vec3(1.5,1.4,.1))*.5+.5)*2.-1.);
      vec3 a=dec(texture2D(tN,u).rgb), b=dec(texture2D(tN,v).rgb), m=dec(texture2D(tM,abs(fract(atw(normalize(d+uC*.01),vec3(1.4,1.3,-.1))*.5+.5)*2.-1.)).rgb); float side=smoothstep(-.5,.5,d.x+.25*sin(d.y*4.)); vec3 c=mix(rot(a,-.35),rot(b,1.15),side*.8); c=pow(max(c,0.),vec3(1.35))*.60+rot(m,2.6)*.07; c=mix(vec3(dot(c,vec3(.3,.5,.2))),c,1.75); gl_FragColor=vec4(max(c,0.)*k,1.); }`, { tN: n0, tM: mk, uShow: 1, ...shared }); Object.assign(sky.material, ADD, { transparent: false }); sky.renderOrder = -90; g.add(sky)
  const B = [[-1.75, 2.02, -1.7, .56, mk, .1, 1.5], [1.62, 1.86, -1.5, .47, cl, .45, 1.3], [-2.6, 1.05, -2.8, .52, ga, .7, 1.4], [2.75, .92, -2.7, .66, n0, .9, 1.7], [-.95, 2.75, -4.2, .42, cl, .3, 1.2], [3.6, 2.7, -5.2, .75, mk, .6, 1.3], [-4.4, 2.6, -5.6, .85, n0, .2, 1.5]]
  g.bubbles = B.map(([x, y, z, r, t, hue, gain], i) => { const b = bubble(r, t, { hue, gain, turn: i * 1.3, mask: true }); b.at = V3(x, y, z); b.position.copy(b.at); g.add(b); return b })
  g.show = (k, time, tall) => { g.visible = k > .004; sky.material.uniforms.uShow.value = k; g.bubbles.forEach((b, i) => { b.material.uniforms.uOn.value = k; b.position.set(b.at.x * (tall ? .42 : 1), b.at.y + (tall ? [.35, .1, -.4, -.5, .5, .4, .2][i] : 0) + (calm ? 0 : Math.sin(time * .35 + i * 2) * .06), b.at.z); b.material.uniforms.uTurn.value = i * 1.3 + (calm ? 0 : time * .05) }) }
  g.textures = [n0, mk, cl, ga]; return g
}

/* 0 open space: past a ringed giant, two planets, towards a far galaxy */
async function depart() {
  const s = new THREE.Scene(), sun = V3(-.72, .36, .42).normalize(), [sky, pl, gal] = await Promise.all([flat('milky', { gain: .34, slide: .0004, wide: [1.35, 1.2, .1] }), giant(), spiral()]), st = stars(9000, { seed: 71, near: 700, box: 26, big: 30, front: true }), pu = pl.material.uniforms
  const red = orb(1.5, [.30, .09, .04], [.62, .27, .12], [.85, .55, .34], [.9, .42, .25], sun, 3), ice = orb(.8, [.06, .13, .26], [.32, .52, .70], [.9, .95, 1], [.35, .6, 1], sun, 11), moon = orb(.22, [.16, .15, .14], [.42, .40, .37], [.6, .58, .55], [0, 0, 0], sun, 20), flare = star(26, [1, .86, .62]); s.add(sky, st, gal, pl, red, ice, moon, flare)
  red.position.set(-4.3, -1.0, -20); ice.position.set(3.0, 2.0, -34); moon.position.set(4.3, 2.35, -32.6); flare.position.set(-62, 30, -110); flare.u.uOn.value = .9; pu.uSun.value.copy(sun); pu.uN.value.set(.36, 1, .22).normalize(); pu.uR.value = 5
  gal.position.set(15, 11, -120); gal.scale.setScalar(26); gal.rotation.set(.85, 0, -.5)
  return place(s, { raw: true, vig: .4, bloom: 1, textures: [...sky.textures, ...pl.textures, ...gal.textures], keys: [shot(0, [0, 0, 0], [0, .1, -10], 46), key(.5, [.2, .1, -9], [0, .2, -24], 48, { r: .03 }), shot(1, [.1, .3, -26], [0, .3, -44], 56, { r: .10 }), shot(1.4, [0, .3, -42], [0, .3, -60], 74, { r: .16 })],
    update(b, t) { const z = this.cam?.position.z ?? 0; pu.uO.value.set(11.5, -4.6, -46 - z * 1.35); red.rotation.y = t * .03; ice.rotation.y = t * .02; gal.rotation.y = 0; gal.children.forEach(c => c.rotation.y = t * .01) } })
}

/* 1 the wormhole: tubes inside tubes of streaming light, bending, with other universes rushing past */
async function wormhole() {
  const s = new THREE.Scene(), t = await picture('/sky/strokes.webp', { wrap: true, mips: true }), U = await Promise.all([pic('nebula0'), pic('milky'), pic('cliffs0'), pic('galaxy', { mips: true })]), LEN = 150, u = { uGo: { value: 0 }, uHot: { value: 0 } }
  const BEND = /* glsl */`vec2 bend(float z){ return vec2(sin(z*.045+uGo*.55)*3.6+sin(z*.021-uGo*.3)*4.2,cos(z*.038+uGo*.42)*2.8+sin(z*.026+uGo*.36)*3.2); }`
  const jsBend = z => { const g = u.uGo.value; return [Math.sin(z * .045 + g * .55) * 3.6 + Math.sin(z * .021 - g * .3) * 4.2, Math.cos(z * .038 + g * .42) * 2.8 + Math.sin(z * .026 + g * .36) * 3.2] }
  const tube = (r, i) => { const g = new THREE.CylinderGeometry(r, r, LEN, 80, 150, true).rotateX(Math.PI / 2).translate(0, 0, -LEN / 2 + 3), m = new THREE.Mesh(g, mat(/* glsl */`varying float vZ; varying vec2 vQ; uniform float uGo; ${BEND} void main(){ vec3 p=position; vZ=-p.z; vQ=normalize(p.xy); float vA=atan(p.y,p.x)/6.28318; float w=1.+.10*sin(vA*18.85+vZ*.12+uGo)+.07*sin(vA*31.4-vZ*.2); p.xy*=w; p.xy+=(bend(-p.z)-bend(0.)); gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(p,1.); }`,
    /* glsl */`precision highp float; varying float vZ; varying vec2 vQ; uniform sampler2D tS; uniform float uGo,uHot,uTime; ${HASH}${PAL}
    void main(){ float z=vZ+uGo*${(18 + i * 9).toFixed(1)}, a=atan(vQ.y,vQ.x)/6.28318; vec2 gx=vec2(dFdx(vZ),dFdy(vZ)), dx=dFdx(vQ), dy=dFdy(vQ), ga=vec2(vQ.x*dx.y-vQ.y*dx.x,vQ.x*dy.y-vQ.y*dy.x)/dot(vQ,vQ)/6.28318; float tw=z*${(.0032 * (i % 2 ? -1 : 1)).toFixed(4)};
      #define S(k,l,o) textureGrad(tS,vec2(z*k+o,(a+tw)*l+o*3.),vec2(gx.x*k,(ga.x+gx.x*${(.0032 * (i % 2 ? -1 : 1)).toFixed(4)})*l),vec2(gx.y*k,(ga.y+gx.y*${(.0032 * (i % 2 ? -1 : 1)).toFixed(4)})*l))
      vec4 s1=S(.0052,2.,${(i * .37).toFixed(2)}), s2=S(.013,4.,${(.21 + i * .19).toFixed(2)}), s3=S(.0021,1.,${(.63 + i * .11).toFixed(2)});
      float h=s3.b*1.5+s1.b*.55+a*2.+z*.0042+${(i * .23).toFixed(2)}; vec3 c=pal(h); float body=pow(clamp(s1.r*1.35-.18,0.,1.),1.8), fil=pow(clamp(s1.g*1.25+s2.g*.55-.55,0.,1.),2.6), dark=smoothstep(.18,.62,s3.r+s2.r*.3);
      ${i === 0 ? 'c=c*(.05+body*1.15*dark)+pal(h+.16)*fil*1.5+vec3(1.,.93,.98)*pow(fil,2.6)*1.1;' : `float gate=smoothstep(.46,.78,s3.r+.30*s2.b); c=(c*body*.75+pal(h+.2)*fil*1.4+vec3(1.)*pow(fil,3.)*1.0)*gate*${i === 1 ? '.85' : '.7'};`}
      float ring=exp(-pow((fract(z*.0125)-.5)*26.,2.)); c+=pal(h+.5)*ring*(.25+fil)*.55; float far=smoothstep(35.,${LEN - 12}.,vZ); vec3 end=mix(vec3(.55,.35,1.),vec3(.75,.88,1.),uHot); c=mix(c,end*(.55+2.6*uHot),far*far*(.75+.25*uHot)); c*=smoothstep(${i ? '1.5,9.' : '-3.,1.'},vZ); gl_FragColor=vec4(c*(1.+uHot*.6),1.); }`, { tS: t, ...u }, i ? { ...ADD, side: THREE.BackSide } : { side: THREE.BackSide })); m.frustumCulled = false; m.renderOrder = -80 + i; return m }
  s.add(tube(6.2, 0), tube(4.3, 1), tube(2.9, 2)); const r = rand(12)
  const B = Array.from({ length: small ? 6 : 9 }, (_, i) => { const b = bubble(.5 + r() * .75, U[i % 4], { hue: r(), gain: 1.5, turn: r() * 6 }); b.k = [r() * 130, (i * 2.4) % 6.283, 1.7 + r() * 1.5]; b.renderOrder = 10; b.frustumCulled = false; s.add(b); return b })
  const n = small ? 500 : 1100, pp = new Float32Array(n * 6), kk = new Float32Array(n * 6); for (let i = 0; i < n; i++) { const a = r() * 6.283, q = .8 + 4.6 * Math.sqrt(r()), z = r() * 140, h = r(); pp.set([Math.cos(a) * q, Math.sin(a) * q, z, Math.cos(a) * q, Math.sin(a) * q, z], i * 6); kk.set([0, h, r(), 1, h, 0], i * 6) }
  const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.BufferAttribute(pp, 3)); lg.setAttribute('k', new THREE.BufferAttribute(kk, 3)); const lines = new THREE.LineSegments(lg, mat(/* glsl */`attribute vec3 k; uniform float uGo; varying vec4 vC; ${BEND}${PAL} void main(){ float z=mod(position.z-uGo*30.,140.); z+=k.x*2.6; vec3 p=vec3(position.xy+bend(z)-bend(0.),-z+2.); vC=vec4(mix(pal(k.y),vec3(1.),.45),(1.-k.x)*smoothstep(140.,70.,z)*smoothstep(1.,8.,z)); gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`, 'varying vec4 vC; void main(){ gl_FragColor=vec4(vC.rgb*vC.a*1.6,1.); }', u, ADD)); lines.frustumCulled = false; lines.renderOrder = 5; s.add(lines); let last = 0
  return place(s, { raw: true, vig: .45, bloom: 1.25, textures: [t, ...U], keys: [shot(0, [0, 0, 0], [0, 0, -10], 78, { r: 0 }), shot(1, [0, 0, 0], [0, 0, -10], 96, { r: .5 })],
    update(b, time, e) {
      const dt = Math.min(.1, Math.max(0, time - last)); last = time; u.uGo.value += dt * mix(.75, 1.9, ss(0, 1, b)); u.uHot.value = ss(.72, 1, b); const [x0, y0] = jsBend(0), [x1, y1] = jsBend(13); for (const k of this.keys) k.l = [(x1 - x0) * .8, (y1 - y0) * .8, -13]
      for (const o of B) { const z = ((o.k[0] - u.uGo.value * 24) % 130 + 130) % 130, [x, y] = jsBend(z), a = o.k[1] + z * .02; o.position.set(x - x0 + Math.cos(a) * o.k[2], y - y0 + Math.sin(a) * o.k[2], -z + 1.5); o.material.uniforms.uOn.value = ss(118, 90, z) * ss(1.2, 5, z); o.visible = z > 1.2 }
    } })
}

/* 2 Earth: whole, then its edge at sunrise under the title, then down towards India */
export const globe = async () => {
  const [d, n, m, k, l] = await Promise.all(['', '-n', '-sea', '-cloud', '-lights'].map(x => pic('earth' + x, { mips: true, wrap: true }))), g = new THREE.Group(), sun = { value: V3(1, 0, 0) }, u = { tD: d, tM: m, tN: n, tC: k, tL: l, uSun: sun }; for (const t of [d, m, n, k, l]) t.anisotropy = 8
  const land = new THREE.Mesh(new THREE.SphereGeometry(1, 192, 128), mat(/* glsl */`varying vec3 vN,vW,vT; varying vec2 vU; void main(){ vU=uv; vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; vN=mat3(modelMatrix)*normalize(position); vT=mat3(modelMatrix)*normalize(vec3(position.z,1e-5,-position.x)); gl_Position=projectionMatrix*viewMatrix*w; }`, /* glsl */`precision highp float; varying vec3 vN,vW,vT; varying vec2 vU; uniform sampler2D tD,tM,tN,tC,tL; uniform vec3 uSun; uniform float uTime;
    void main(){ vec3 G=normalize(vN), T=normalize(vT), B=cross(G,T), V=normalize(cameraPosition-vW); vec3 k=texture2D(tN,vU).xyz*2.-1.; vec3 M=vec3(texture2D(tM,vU).r,0.,texture2D(tL,vU).r); vec2 k2=(texture2D(tN,vU*vec2(9.,7.)+.21).xy-.5)+(texture2D(tN,vU.yx*vec2(17.,31.)+.4).xy-.5)*.8; /* fine ground, for close and large views */ vec3 N=normalize(G+(T*k.x+B*k.y)*.85*(1.-M.r)+(T*k2.x+B*k2.y)*.26*(1.-M.r));
      vec3 day=pow(texture2D(tD,vU).rgb,vec3(2.2))*1.75; float sea=smoothstep(.4,.7,M.r); day*=1.+(k2.x+k2.y)*.30*(1.-M.r); day=mix(day*vec3(1.06,1.,.92),day*vec3(.62,.85,1.15)+vec3(.0015,.005,.012),sea); float gl=dot(G,uSun), nl=dot(N,uSun);
      vec2 cu=vU+vec2(uTime*.00022,0.); float c0=texture2D(tC,cu).r, c1=texture2D(tC,cu*vec2(5.,5.)+.13).r, c2=texture2D(tC,cu*vec2(13.,13.)).r; float cl=clamp(c0*1.35+(c1-.10)*.42*smoothstep(.02,.35,c0)+(c2-.1)*.22*smoothstep(.04,.4,c0),0.,1.); vec2 so=vec2(dot(uSun,T),dot(uSun,B))*.0042/max(.25,gl+.25); float sh=texture2D(tC,cu+so).r;
      float lit=smoothstep(-.02,.95,nl)*1.12, soft=smoothstep(-.10,.75,gl); vec3 warm=mix(vec3(1.,.38,.14),vec3(1.,.97,.92),smoothstep(-.02,.36,gl)); vec3 c=day*lit*warm*(1.-.62*clamp(sh*1.4,0.,1.)); vec3 H=normalize(V+uSun); float sp=pow(max(dot(G,H),0.),420.)*1.0+pow(max(dot(G,H),0.),60.)*.16+pow(max(dot(G,H),0.),12.)*.05; c+=warm*sp*sea*smoothstep(0.,.25,gl)*(1.-cl);
      c=mix(c,warm*soft*(.72+.28*(c0-sh+.5)),cl*.94); float night=smoothstep(.06,-.16,gl); float L=M.b; c+=(vec3(1.,.56,.22)*pow(L,1.3)*.85+vec3(1.,.84,.6)*pow(L,3.)*1.3)*night*(1.-cl*.75); c+=day*vec3(.10,.16,.30)*.045*night;
      float nv=max(dot(G,V),0.), air=pow(1.-nv,2.6); vec3 sky=mix(vec3(1.,.36,.12),vec3(.20,.48,1.),smoothstep(-.10,.28,gl)); c=mix(c,sky*smoothstep(-.18,.4,gl)*1.05,air*.72); c+=sky*pow(1.-nv,7.)*smoothstep(-.2,.35,gl)*.9; gl_FragColor=vec4(c,1.); }`, u))
  const air = new THREE.Mesh(new THREE.SphereGeometry(1.09, 128, 96), mat(WORLD, /* glsl */`precision highp float; varying vec3 vN,vW,vO; uniform vec3 uSun; void main(){ vec3 d=normalize(vW-cameraPosition); float b=dot(-cameraPosition,d); vec3 q=cameraPosition+d*b; float r=length(q); if(r<1.) r=1.; vec3 n=q/max(length(q),1e-4); float h=(r-1.); float a=exp(-h*62.)*.95+exp(-h*20.)*.13; float s=dot(n,uSun), f=pow(max(dot(d,uSun),0.),6.); vec3 c=mix(vec3(1.,.34,.10),vec3(.22,.50,1.),smoothstep(-.12,.26,s+h*3.)); float on=smoothstep(-.26,.22,s); c=c*a*on*1.25+vec3(1.,.62,.34)*f*a*smoothstep(-.35,.1,s)*1.8; gl_FragColor=vec4(c*smoothstep(.09,.05,h),1.); }`, u, { ...ADD, side: THREE.BackSide }))
  g.add(land); return Object.assign(g, { sun: sun.value, air, land, textures: [d, m, n, k, l] })
}
async function earth() {
  const s = new THREE.Scene(), [sky, g] = await Promise.all([flat('milky', { gain: .12, slide: .001, wide: [1.4, .92, .10] }), globe()]), st = stars(8000, { seed: 90, near: 0, big: 16, gain: .8, front: true }), S = star(9, [1, .82, .58]), luna = orb(.27, [.13, .125, .12], [.36, .35, .33], [.5, .49, .47], [0, 0, 0], V3(.7, .3, .4).normalize(), 40); s.add(sky, st, g, g.air, S, luna); luna.position.set(-5.4, 2.6, -9)
  return place(s, { raw: true, vig: .32, bloom: .95, textures: [...sky.textures, ...g.textures], keys: [shot(0, [.5, .25, 7.4], [0, 0, 0], 38, { r: .05 }), shot(1, [0, .62, 2.62], [0, .86, 0], 44, { pz: 1.45 }), shot(1.25, [0, .60, 2.52], [0, .85, 0], 44, { pz: 1.45 }), shot(2, [0, .34, 1.16], [0, .20, .4], 58, { r: -.05, pz: 1.2 })],
    update(b, t) { const k = ss(0, 1.1, b); g.rotation.set(.10, Math.PI + mix(-.95, -.05, k) + b * .05, 0); g.sun.set(mix(.62, .93, k), mix(.30, .30, k), mix(.72, .02, k)).normalize(); S.position.copy(g.sun).multiplyScalar(60); S.u.uOn.value = .9 * ss(.35, .9, b); S.u.uSize.value = mix(9, 20, k) } })
}
export const OPENING = { depart, wormhole, earth }

/* the clock of the opening, in seconds. gives the engine its state */
export const LENGTH = 17.2
export function scene(t) {
  const W = [3.7, 5.3], E = [9.0, 10.2]
  const dep = t < 1.2 ? .10 * t : .12 + 1.22 * Math.pow((t - 1.2) / (W[1] - 1.2), 1.7), worm = (t - W[0]) / (E[1] - W[0]), ear = t < 12.4 ? ss(E[0] - .8, 13.2, t) * 1.0 : 0
  const eb = t < 14.6 ? mix(0, 1, 1 - Math.pow(1 - Math.min(1, Math.max(0, (t - E[0]) / 4)), 2.6)) + .06 * Math.max(0, t - 12) : 1.156 + .84 * Math.pow((t - 14.6) / 2.6, 2.1)
  if (t < W[0]) return { a: 'depart', ab: dep, b: null, bb: 0, mix: 0, kind: 1, i: 0 }
  if (t < W[1]) return { a: 'depart', ab: dep, b: 'wormhole', bb: worm, mix: ss(W[0], W[1], t), kind: 1, i: 0 }
  if (t < E[0]) return { a: 'wormhole', ab: worm, b: null, bb: 0, mix: 0, kind: 2, i: 0 }
  if (t < E[1]) return { a: 'wormhole', ab: worm, b: 'earth', bb: eb, mix: (t - E[0]) / (E[1] - E[0]), kind: 2, i: 0 }
  return { a: 'earth', ab: eb, b: null, bb: 0, mix: 0, kind: 0, i: 0 }
}
