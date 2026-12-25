// Draws the place the scroll is in, turns one place into the next, and finishes the picture (bloom, live text characters, grain).
import * as THREE from 'three'
import { calm, small, lite, strong, uTime, uni, HASH, GLYPH, shared, V3, clamp, ss, mix } from './base.js'
import { PLACES } from './places.js'
import { OPENING } from './opening.js'
Object.assign(PLACES, OPENING)

const FULL = `varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }`
const GLYPHS = ' .·:-~=+*xvsnuarVSNUAR#%@'
function letters() {   // the characters, darkest to brightest, on one strip
  const w = 24, h = 40, c = document.createElement('canvas'); c.width = w * GLYPHS.length; c.height = h; const x = c.getContext('2d', { willReadFrequently: true }); x.fillStyle = '#fff'; x.font = '500 34px ui-monospace, "Cascadia Mono", Consolas, Menlo, monospace'; x.textAlign = 'center'; x.textBaseline = 'middle'
  const ink = [...GLYPHS].map((g, i) => { x.clearRect(0, 0, w, h); x.save(); x.beginPath(); x.rect(0, 0, w, h); x.clip(); x.fillText(g, w / 2, h / 2 + 1); x.restore(); const d = x.getImageData(0, 0, w, h).data; let s = 0; for (let k = 3; k < d.length; k += 4) s += d[k]; return [s, g] }).sort((a, b) => a[0] - b[0])
  x.clearRect(0, 0, c.width, h); ink.forEach(([, g], i) => { x.save(); x.beginPath(); x.rect(i * w, 0, w, h); x.clip(); x.fillText(g, i * w + w / 2, h / 2 + 1); x.restore() }); const t = new THREE.CanvasTexture(c); t.minFilter = t.magFilter = THREE.LinearFilter; t.generateMipmaps = false; return t
}
export class Engine {
  constructor(canvas) {
    const r = this.r = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', stencil: false, depth: false })
    r.outputColorSpace = THREE.LinearSRGBColorSpace; r.toneMapping = THREE.NoToneMapping; r.setClearColor(0, 1)
    const gl = r.getContext(), deep = gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float')
    const rt = (s = 0, depth = false) => new THREE.WebGLRenderTarget(4, 4, { type: deep ? THREE.HalfFloatType : THREE.UnsignedByteType, samples: s, depthBuffer: depth }), aa = small || lite ? 2 : 4
    this.A = rt(aa, true); this.B = rt(aa, true); this.C = rt(aa, true); for (const t of [this.A, this.B, this.C]) t.sky = rt(); this.mixed = rt(); this.blur = [0, 1, 2, 3].map(() => [rt(), rt()])
    this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.quad.frustumCulled = false; this.stage = new THREE.Scene(); this.stage.add(this.quad)
    const M = (f, u) => new THREE.ShaderMaterial({ uniforms: uni(u), vertexShader: FULL, fragmentShader: f, depthTest: false, depthWrite: false })
    // how one place becomes the next: 0 through the star-filled body, 1 a lens of bent light, 2 a burst of light, 3 starlight stretching past
    this.join = M(`varying vec2 vUv; uniform sampler2D tA,tB; uniform float uMix,uKind,uAsp,uTime; ${HASH}
      vec3 zoom(sampler2D t,vec2 p,float k,float amt){ vec3 c=vec3(0.); float w=0.; float j=h21(gl_FragCoord.xy); for(int i=0;i<9;i++){ float f=(float(i)+j)/9.; float s=k*(1.-amt*f); float q=1.-f*.5; c+=texture2D(t,(p*s)+.5).rgb*q; w+=q; } return c/w; }
      void main(){ float m=uMix; vec2 p=vUv-.5; vec2 q=p*vec2(uAsp,1.); float d=length(q); vec3 c;
        if(uKind<.5){ c=mix(texture2D(tA,vUv).rgb,texture2D(tB,vUv).rgb,smoothstep(.80,.97,m)); }
        else if(uKind<1.5){ float R=pow(m,1.6)*(.62*sqrt(uAsp*uAsp+1.)+.12); float x=d/max(R,1e-3); vec2 u=q/max(d,1e-4); float bend=R*R/max(d,.002); vec2 a=u*(d-bend*.92*smoothstep(3.2,1.,x)); vec2 b=u*d*mix(.35,1.,pow(min(x,1.),2.5)*(1.-m)+m); vec3 ca=texture2D(tA,a/vec2(uAsp,1.)+.5).rgb, cb=texture2D(tB,b/vec2(uAsp,1.)+.5).rgb; float in1=smoothstep(1.005,.985,x); c=mix(ca,cb,in1); float live=smoothstep(0.,.06,m)*smoothstep(1.,.8,m); c+=vec3(.86,.93,1.)*(exp(-abs(d-R)*90.)*1.5+exp(-abs(d-R)*16.)*.16)*live; }
        else if(uKind<2.5){ float k=sin(3.14159*m); vec3 a=zoom(tA,p,1.-.35*smoothstep(0.,.6,m),.30*k), b=zoom(tB,p,1.,.25*k); c=mix(a,b,smoothstep(.42,.60,m)); float g=exp(-pow((m-.5)/.17,2.)); c+=vec3(1.,.97,.93)*g*(2.2*exp(-d*3.4)+.16); }
        else { float k=sin(3.14159*m); vec3 a=zoom(tA,p,1.-.55*m*m,.62*k), b=zoom(tB,p,1.+.30*(1.-m)*(1.-m),.50*k); c=mix(a,b,smoothstep(.30,.70,m)); float an=atan(q.y,q.x)*70.; float id=floor(an); float h=h11(id+3.); float str=smoothstep(.5,.0,abs(fract(an)-.5))*step(.55,h)*smoothstep(.06,.5,d)*smoothstep(.0,.35,fract(d*.9-m*2.2+h*7.)); c+=mix(vec3(.6,.75,1.),vec3(1.,.9,.78),h11(id))*str*pow(k,3.)*.9; }
        gl_FragColor=vec4(c,1.); }`, { tA: null, tB: null, uMix: 0, uKind: 0, uAsp: 1, uTime: 0 })
    this.down = M(`varying vec2 vUv; uniform sampler2D t; uniform vec2 px; uniform float uCut; void main(){ vec3 c=(texture2D(t,vUv+px*vec2(-.5,-.5)).rgb+texture2D(t,vUv+px*vec2(.5,-.5)).rgb+texture2D(t,vUv+px*vec2(-.5,.5)).rgb+texture2D(t,vUv+px*vec2(.5,.5)).rgb)*.25; c=min(c,vec3(9.)); float l=max(c.r,max(c.g,c.b)); if(uCut>0.) c*=smoothstep(uCut,uCut+.9,l); gl_FragColor=vec4(c,1.); }`, { t: null, px: new THREE.Vector2(), uCut: 0 })
    this.gauss = M(`varying vec2 vUv; uniform sampler2D t; uniform vec2 d; void main(){ vec3 c=texture2D(t,vUv).rgb*.227; c+=(texture2D(t,vUv+d*1.3846).rgb+texture2D(t,vUv-d*1.3846).rgb)*.3162; c+=(texture2D(t,vUv+d*3.2308).rgb+texture2D(t,vUv-d*3.2308).rgb)*.0703; gl_FragColor=vec4(c,1.); }`, { t: null, d: new THREE.Vector2() })
    this.last = M(`varying vec2 vUv; uniform sampler2D t,b0,b1,b2,b3,tG; uniform float uTime,uAsp,uVig,uFade,uBloom,uBorn; uniform float uEdge; uniform vec4 uShade; ${HASH}${GLYPH}
      vec3 tone(vec3 x){ return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.); }
      void main(){ vec2 q=vUv-.5; float r=dot(q,q); vec3 c=texture2D(t,vUv).rgb; c+=(texture2D(b0,vUv).rgb*.26+texture2D(b1,vUv).rgb*.24+texture2D(b2,vUv).rgb*.24+texture2D(b3,vUv).rgb*.26)*uBloom;
        float s=max(max(uShade.x*smoothstep(.70,.30,vUv.x),uShade.y*smoothstep(.30,.70,vUv.x)),max(uShade.z*smoothstep(uEdge+.12,uEdge-.12,vUv.y),uShade.w*smoothstep(.45,.85,vUv.y))); c*=1.-s;
        c*=1.-uVig*smoothstep(.10,.60,r*1.4); c=pow(tone(c),vec3(1./2.2));
        if(uAscii>0.){ vec2 id=floor(gl_FragCoord.xy/uCell), f=fract(gl_FragCoord.xy/uCell); float h=h21(id); float k=glyph(); vec2 u=(id+.5)*uCell/uPx, e=uCell/uPx*.25; vec3 a=(texture2D(t,u+e).rgb+texture2D(t,u-e).rgb+texture2D(t,u+e*vec2(1.,-1.)).rgb+texture2D(t,u+e*vec2(-1.,1.)).rgb)*.25; float l=pow(clamp(dot(a,vec3(.33)),0.,1.),.60); l+=(h21(id+floor(uTime*5.+h*9.))-.5)*.10*step(.03,l); float n=${GLYPHS.length}.; float g=clamp(floor(l*n),0.,n-1.); float ink=texture2D(tG,vec2((g+f.x)/n,f.y)).a; float green=smoothstep(.12,.4,a.g-max(a.r,a.b)); vec3 tx=mix(vec3(.88,.90,.94),vec3(.25,1.,.36),green)*ink*(.42+.75*l)*mix(.09,1.,uAsp<1.?smoothstep(.41,.56,vUv.y):smoothstep(.22,.50,vUv.y))*step(h21(id+7.),uBorn); float w=texture2D(uHeat,(id+.5)*uCell/uPx).r; tx*=1.+1.1*smoothstep(.05,.3,w); c=mix(c*step(h*.999,uBorn),tx,k); c*=1.-s*step(.001,k)*.9; }
        c+=(h21(gl_FragCoord.xy+fract(uTime)*97.)-.5)*.011; gl_FragColor=vec4(c*uFade,1.); }`, { t: null, b0: null, b1: null, b2: null, b3: null, tG: letters(), uTime: 0, uAsp: 1, uVig: .3, uFade: 0, uEdge: .56, uBloom: 1, uBorn: 1, ...shared, uShade: new THREE.Vector4() })
    const HW = this.HW = 96, HH = this.HH = 54; this.heat = new Float32Array(HW * HH); this.heatB = new Uint8Array(HW * HH); const ht = this.heatT = new THREE.DataTexture(this.heatB, HW, HH, THREE.RedFormat); ht.magFilter = ht.minFilter = THREE.LinearFilter; ht.needsUpdate = true; shared.uHeat.value = ht; this.dark = 1; this.born = 1; this.moved = -9
    this.top = 8.3e6; this.most = strong ? 8.3e6 : small ? 2.2e6 : 2.4e6
    this.still = 0; this.places = {}; this.ptr = { x: 0, y: 0, tx: 0, ty: 0 }; this.q = 1; this.slow = 1 / 60; this.shown = 0; this.n = 0
    const feel = e => { this.px = e.clientX / innerWidth; this.py = e.clientY / innerHeight; this.moved = performance.now() / 1000 }; addEventListener('pointermove', feel, { passive: true }); addEventListener('pointerdown', feel, { passive: true })
    addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { this.ptr.tx = e.clientX / innerWidth * 2 - 1; this.ptr.ty = e.clientY / innerHeight * 2 - 1 } }, { passive: true })
    this.size()
  }
  /* full-screen skies are the heavy part: they are drawn on their own, softer when the machine is busy. the figure never gets softer with them */
  plate(w) { const L = []; w.scene.traverse(o => { if (o.sky) { o.layers.set(1); L.push(o) } }); if (!L.length) return; w.skies = L; const m = w.back = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: { t: { value: null } }, vertexShader: FULL, fragmentShader: 'varying vec2 vUv; uniform sampler2D t; void main(){ vec2 s=vec2(textureSize(t,0)), p=vUv*s, c=floor(p-.5)+.5, f=p-c; vec2 w0=f*(-.5+f*(1.-.5*f)), w1=1.+f*f*(-2.5+1.5*f), w2=f*(.5+f*(2.-1.5*f)), w3=f*f*(-.5+.5*f), w=w1+w2, a=(c-1.)/s, b=(c+w2/w)/s, e=(c+2.)/s; vec3 m=texture2D(t,b).rgb; vec3 o=texture2D(t,vec2(b.x,a.y)).rgb*w.x*w0.y+texture2D(t,vec2(a.x,b.y)).rgb*w0.x*w.y+m*w.x*w.y+texture2D(t,vec2(e.x,b.y)).rgb*w3.x*w.y+texture2D(t,vec2(b.x,e.y)).rgb*w.x*w3.y; o/=w.x*w0.y+w0.x*w.y+w.x*w.y+w3.x*w.y+w.x*w3.y; gl_FragColor=vec4(clamp(o,m*.6,m*1.5+.002),1.); }', depthTest: false, depthWrite: false })); m.frustumCulled = false; m.renderOrder = -1000; w.scene.add(m) }
  load(name) { return this.places[name] ??= { wait: PLACES[name]().then(async w => { w.name = name; w.cam = new THREE.PerspectiveCamera(35, 1, .02, 4000); this.plate(w); w.scene.updateMatrixWorld(true); w.update(0, 0, this); const keep = this.r.getRenderTarget(); this.r.setRenderTarget(this.A); await this.r.compileAsync(w.scene, w.cam).catch(() => {}); for (const t of w.textures ?? []) this.r.initTexture(t); this.r.setRenderTarget(keep); w.wait = Promise.resolve(w); /* draw it once unseen, so nothing stutters when it first appears */ if (!this.shown || !this.last_?.b) for (const b of w.raw ? [0] : [0, 1]) { const keep = this.soft; if (b) this.soft = .5; this.draw(w, b, this.B, 0, 0); this.soft = keep; await new Promise(r => setTimeout(r, 30)) } this.r.setRenderTarget(null); this.places[name] = w; return w }) } }
  drop(n) { const w = this.places[n]; delete this.places[n]; w?.scene?.traverse(o => { o.geometry?.dispose(); o.material?.dispose() }) }
  ready(n) { return !!this.places[n]?.scene }
  size() {
    const w = innerWidth, h = this.r.domElement.clientHeight || innerHeight, sharp = this.q >= .4 ? 1 : .5 + this.q * 1.25, soft = Math.max(.4, this.q), d = Math.min(devicePixelRatio, small ? 2.5 : 2, Math.sqrt(this.most / (w * h))) * sharp, W = Math.max(2, w * d | 0), H = Math.max(2, h * d | 0)
    this.dpr = d; if (this.W === W && this.H === H && this.soft === soft) return; this.soft = soft; this.W = W; this.H = H; this.asp = w / h; this.r.setPixelRatio(1); this.r.setSize(W, H, false); for (const t of [this.A, this.mixed]) t.setSize(W, H); const l = Math.min(1, Math.sqrt(5.6e5 / (W * H))), L = Math.min(1, l * 1.15); this.C.setSize(W * l | 0, H * l | 0); this.B.setSize(W * L | 0, H * L | 0); if (soft < 1) for (const t of [this.A, this.B, this.C]) t.sky.setSize(Math.max(2, t.width * soft | 0), Math.max(2, t.height * soft | 0)); this.blur.forEach((b, i) => b.forEach(t => t.setSize(Math.max(2, W >> i + 1), Math.max(2, H >> i + 1)))); shared.uPx.value.set(W, H)
  }
  /* upright screens: step back until the figure (key.fit = [low, high, left, right] in metres) stands between the bar and the words */
  fit(w, name) {
    const W = innerWidth, H = this.r.domElement.clientHeight || innerHeight, tops = this.tops?.[name] ?? []; w.fitted = this.stamp
    for (const k of w.keys) {
      k.z_ = k.pz; k.q_ = k.ps; k.e_ = .56; const top = tops[k.b]; if (!k.fit || !top) continue
      const [y0, y1, x0, x1] = k.fit, a = 74, room = Math.max(H * .22, top - Math.max(28, H * .056) - a), tan = Math.tan(k.f * Math.PI / 360), d = Math.hypot(...k.p.map((v, j) => v - k.l[j])), most = H / 2 / (d * k.pz * .8 * tan)
      const m = Math.min(room / (y1 - y0), (W - 20) / (x1 - x0), most); k.z_ = H / 2 / (m * tan) / d; const y = a + (room - (y1 - y0) * m) / 2 + (y1 - k.l[1]) * m
      k.q_ = [-((x0 + x1) / 2 - k.l[0]) * m / (W / 2), 1 - 2 * y / H]; k.e_ = 1 - top / H + .07
    }
  }
  /* camera on a smooth path through the keys. s/ps push the picture aside for the words (wide/tall screens), pz steps back on tall screens */
  pose(w, b, time, dive = 0) {
    const K = w.keys, bb = w.raw ? clamp(b, K[0].b, K.at(-1).b) : calm ? Math.round(clamp(b, 0, K.at(-1).b)) : b - Math.sin(b * Math.PI * 2) / (Math.PI * 2) * .55; let i = 0; while (i < K.length - 2 && K[i + 1].b < bb) i++
    const k0 = K[Math.max(0, i - 1)], k1 = K[i], k2 = K[i + 1] ?? K[i], k3 = K[Math.min(K.length - 1, i + 2)], span = k2.b - k1.b || 1, u = clamp((bb - k1.b) / span), u2 = u * u, u3 = u2 * u
    const cr = (a, b, c, d) => { const m1 = k0 === k1 ? c - b : (c - a) / (k2.b - k0.b) * span, m2 = k3 === k2 ? c - b : (d - b) / (k3.b - k1.b) * span; return (2 * u3 - 3 * u2 + 1) * b + (u3 - 2 * u2 + u) * m1 * .85 + (3 * u2 - 2 * u3) * c + (u3 - u2) * m2 * .85 }
    const g = (f, n) => Array.from({ length: n }, (_, j) => cr(k0[f][j], k1[f][j], k2[f][j], k3[f][j])), c = w.cam, p = g('p', 3), l = g('l', 3), tall = this.asp <= 1 ? 1 : 0; if (w.fitted !== (this.stamp ??= 1)) this.fit(w, w.name)
    let [sx, sy] = g('s', 2), [px, py] = g('q_', 2); const pz = mix(1, cr(k0.z_, k1.z_, k2.z_, k3.z_), tall), wide = mix(clamp(this.asp / 1.6, .6, 1), 0, tall); sx = sx * wide + px * tall; sy = sy * (1 - tall) + py * tall
    for (let j = 0; j < 3; j++) p[j] = l[j] + (p[j] - l[j]) * pz
    const sway = calm || w.raw ? 0 : Math.min(1, Math.hypot(p[0] - l[0], p[1] - l[1], p[2] - l[2]) / 6)
    p[0] += (Math.sin(time * .23) * .05 + this.ptr.x * .20) * sway; p[1] += (Math.sin(time * .31) * .035 - this.ptr.y * .10) * sway
    if (dive > 0 && w.fig) { const v = w.fig.at('chest', V3(0, 1.36, .10), this.v ??= V3()), e = dive * dive * (3 - 2 * dive), k = 1 - Math.pow(1 - .955, e), d = [p[0] - v.x, p[1] - v.y, p[2] - v.z]; for (let j = 0; j < 3; j++) { const at = v.getComponent(j); p[j] = at + d[j] * (1 - k); l[j] = mix(l[j], at, ss(0, .5, dive)) } sx *= 1 - ss(0, .7, dive); sy *= 1 - ss(0, .7, dive) }
    c.position.set(...p); c.up.set(Math.sin(cr(k0.r, k1.r, k2.r, k3.r)), 1, 0).normalize(); c.lookAt(...l); c.fov = cr(k0.f, k1.f, k2.f, k3.f); c.aspect = this.asp; c.updateProjectionMatrix(); c.projectionMatrix.elements[8] -= sx; c.projectionMatrix.elements[9] -= sy; c.projectionMatrixInverse.copy(c.projectionMatrix).invert(); c.updateMatrixWorld()
    w.edge = tall ? cr(k0.e_, k1.e_, k2.e_, k3.e_) : .56; const S = g('sh', 4), T = g('psh', 4); w.shade = S.map((v, j) => clamp(mix(v, T[j], tall)) * (1 - ss(0, .5, dive)))
  }
  /* warmth: gathers under the mouse, fades slowly. with no mouse it wanders over the figure by itself */
  warm(dt, time) {
    const { heat: h, heatB: B, HW, HH, asp } = this, now = performance.now() / 1000, idle = now - this.moved > 3.5; let x = this.px ?? .5, y = this.py ?? .3
    if (idle) { const a = time * .42; x = .5 + Math.sin(a) * (asp < 1 ? .24 : .15) + Math.sin(a * 2.3) * .05; y = (asp < 1 ? .33 : .30) + Math.sin(a * 1.7 + 1) * .13 } const lx = this.lx = mix(this.lx ?? x, x, 1 - Math.exp(-dt * (idle ? 2.2 : 14))), ly = this.ly = mix(this.ly ?? y, y, 1 - Math.exp(-dt * (idle ? 2.2 : 14)))
    const keep = Math.exp(-dt * 1.5), R = (asp < 1 ? .115 : .20) * (idle ? .82 : 1), add = dt * 9; for (let j = 0, k = 0; j < HH; j++) for (let i = 0; i < HW; i++, k++) { const dx = ((i + .5) / HW - lx) * asp, dy = (1 - (j + .5) / HH) - ly, d = (dx * dx + dy * dy) / (R * R); h[k] = Math.min(1, h[k] * keep + (d < 4 ? Math.exp(-d * 1.6) * add : 0)); B[k] = h[k] * 255 } this.heatT.needsUpdate = true
  }
  draw(w, b, rt, time, dive) { w.update(b, time, this); w.scene.updateMatrixWorld(); this.pose(w, b, time, dive); if (w.back && this.soft >= 1) { /* full sharpness: straight into the picture */ w.back.visible = false; w.cam.layers.set(0); w.cam.layers.enable(1); this.r.setRenderTarget(rt); this.r.render(w.scene, w.cam); w.cam.layers.set(0); return } if (w.back) { const on = w.skies.some(o => { for (let q = o; q; q = q.parent) if (!q.visible) return false; return true }); w.back.visible = on; if (on) { const c = shared.uCell.value, p = shared.uPx.value, k = rt.sky.width / rt.width, C = [c.x, c.y], P = [p.x, p.y]; c.multiplyScalar(k); p.multiplyScalar(k); w.cam.layers.set(1); this.r.setRenderTarget(rt.sky); this.r.render(w.scene, w.cam); w.cam.layers.set(0); c.set(...C); p.set(...P); w.back.material.uniforms.t.value = rt.sky.texture } } this.r.setRenderTarget(rt); this.r.render(w.scene, w.cam) }
  pass(m, rt) { this.quad.material = m; this.r.setRenderTarget(rt); this.r.render(this.stage, this.cam) }
  /* state: { a, ab, b, bb, mix, kind } */
  frame(s, time, dt) {
    uTime.value = calm ? 12 : time; if (calm) time = 12; const P = this.ptr, e = 1 - Math.exp(-dt * 3); P.x += (P.tx - P.x) * e; P.y += (P.ty - P.y) * e
    if ((s.a === 'light' || s.b === 'light') && !calm && s.ab < 1.2) this.warm(dt, time)
    const wa = this.places[s.a], wb = s.b && this.places[s.b]; if (!wa?.scene) return false
    const two = s.mix > .001 && wb?.scene, portal = two && s.kind === 0 && wa.fig && !calm; let src = this.A, g = { vig: wa.vig ?? .3, bloom: wa.bloom ?? 1, ascii: wa.ascii ?? 0 }
    shared.uAscii.value = 0; if (two) this.draw(wb, s.bb, this.B, time, 0); if (wa.fig) { const u = wa.fig.u; u.uPort.value = portal ? ss(.04, .52, s.mix) : 0; u.tNext.value = portal ? this.B.texture : null; u.uRes.value.set(this.W, this.H) }
    const near = two && wa.raw ? this.C : this.A; this.draw(wa, s.ab, near, time, portal ? s.mix : 0); let sh = wa.shade; g.ascii = wa.ascii ?? 0
    if (two) { const u = this.join.uniforms; u.tA.value = near.texture; u.tB.value = this.B.texture; u.uMix.value = s.mix; u.uKind.value = calm ? 0 : s.kind; if (calm) u.uMix.value = .8 + .17 * s.mix; u.uAsp.value = this.asp; this.pass(this.join, this.mixed); src = this.mixed; const k = ss(.4, .9, s.mix); g = { vig: mix(g.vig, wb.vig ?? .3, k), bloom: mix(g.bloom, wb.bloom ?? 1, k), ascii: g.ascii * (1 - k) }; const c = Math.abs(s.mix - .5) * 2; sh = (s.mix < .5 ? wa : wb).shade.map(v => v * ss(.1, .9, c)) }
    let prev = src; const D = this.down.uniforms, G = this.gauss.uniforms
    this.blur.forEach(([x, y], i) => { D.t.value = prev.texture; D.px.value.set(1 / prev.width, 1 / prev.height); D.uCut.value = i ? 0 : .72; this.pass(this.down, x); if (i) { G.t.value = x.texture; G.d.value.set(1 / x.width, 0); this.pass(this.gauss, y); G.t.value = y.texture; G.d.value.set(0, 1 / x.height); this.pass(this.gauss, x) } prev = x })
    const u = this.last.uniforms; u.t.value = src.texture; this.blur.forEach((b, i) => u['b' + i].value = b[0].texture); u.uTime.value = calm ? 0 : time; u.uAsp.value = this.asp; u.uVig.value = g.vig; u.uBloom.value = g.bloom; u.uBorn.value = this.born; u.uShade.value.set(...sh); u.uEdge.value = (two && s.mix >= .5 ? wb : wa).edge; const cell = small ? 6.4 : clamp(innerWidth / 215, 7, 10); shared.uCell.value.set(cell * this.dpr, cell * 1.62 * this.dpr)
    this.shown = calm ? 1 : Math.min(1, this.shown + dt / 1.4); u.uFade.value = this.shown * this.dark; this.pass(this.last, null)
    // keep it smooth. moving: give up sharpness of the sky first, then of everything. standing still: go back to full sharpness, a slower beat is not seen
    if (dt < .25 && !this.fixed) {
      this.slow = this.slow * .95 + Math.min(dt, .04) * .05; const cap = this.caps ??= {}, set = q => { this.q = q; this.n = 0; this.size() }, at = s.ab + s.mix + (s.b ? 9 : 0); this.still = !s.raw_ && Math.abs(at - (this.was ?? 0)) < 2e-4 ? this.still + dt : 0; this.was = at
      const rest = this.still > .6, key = s.a + (rest ? '.' : ''); if (rest !== this.rest) { if (rest) { this.moving = small ? Math.min(this.q, .55) : this.q; if (this.q < 1) set(Math.max(this.q, cap[key] ?? 1)) } else if (this.moving < this.q) set(this.moving); this.rest = rest }
      const late = rest ? 1 / 32 : 1 / 48; this.poor = this.q < .1 && dt > 1 / 14 ? (this.poor ?? 0) + dt : Math.max(0, (this.poor ?? 0) - dt * 2); if (this.poor > 5) this.tooSlow?.()
      if (++this.n > 45) {
        if (this.slow > late) { if (this.grew && this.n < 200) { this.top = this.most / 1.45; this.most = this.top; this.grew = false; this.n = 0; this.size() } else if (this.q > .02) { cap[key] = this.q * .97; set(Math.max(.02, this.q * (this.slow > 1 / 30 ? .70 : .84))) } }
        else if (this.n > 80 && this.slow < 1 / 57) { if (this.q < 1) { const q = Math.min(1, this.q * 1.12 + .01); if (q <= (cap[key] ?? 1)) set(q) } else if (this.most < this.top && this.W * this.H < innerWidth * innerHeight * Math.min(devicePixelRatio, small ? 2.5 : 2) ** 2 * .98) { this.most = Math.min(this.top, this.most * 1.45); this.grew = true; this.n = 0; this.size() } }
      }
    }
    return true
  }
}
