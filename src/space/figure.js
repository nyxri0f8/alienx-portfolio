// The figure: a smooth body full of stars on 39 joints, plus six loose forearms.
import * as THREE from 'three'
import { mat, V3, HASH, GLYPH, shared, calm, lite, grab, mix, uTime } from './base.js'

const got = {}
// models are stored as small steps from point to point, gzipped (bake/squeeze.py)
const open = async r => typeof DecompressionStream === 'function' ? new Uint8Array(await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()) : (await import('three/examples/jsm/libs/fflate.module.js')).gunzipSync(new Uint8Array(await r.arrayBuffer()))
const model = name => got[name] ??= Promise.all([grab(`/w/${name}.json`).then(r => r.json()), grab(`/w/${name}.bin`).then(open)]).then(([j, b]) => {
  const g = new THREE.BufferGeometry(), n = j.verts, P = new Int16Array(n * 4), N = new Int16Array(n * 4), rest = [0, 1, 2].map(() => new Uint8Array(n * 4)); let at = 0
  for (let k = 0; k < 6; k++) { const to = k < 3 ? P : N, c = k % 3; let v = 0; for (let i = 0; i < n; i++) { const z = b[at + i] | b[at + n + i] << 8; v += z & 1 ? -(z + 1 >> 1) : z >> 1; to[i * 4 + c] = v } at += n * 2 }
  for (let k = 0; k < 2; k++) { let v = 0; for (let i = 0; i < n; i++) rest[0][i * 4 + k] = v = v + b[at + i] & 255; at += n } for (let k = 0; k < 8; k++) { const to = rest[k < 4 ? 1 : 2]; for (let i = 0; i < n; i++) to[i * 4 + k % 4] = b[at + i]; at += n }
  const m = j.index, I = j.wide ? new Uint32Array(m) : new Uint16Array(m); let high = 0; for (let i = 0; i < m; i++) { const d = b[at + i] | b[at + m + i] << 8 | b[at + m * 2 + i] << 16; I[i] = high - d; if (!d) high++ }
  const put = (key, a, size, norm) => g.setAttribute(key, new THREE.InterleavedBufferAttribute(new THREE.InterleavedBuffer(a, 4), size, 0, norm)); put('position', P, 3, true); put('normal', N, 3, true); put('info', rest[0], 4, true); put('bi', rest[1], 4, false); put('bw', rest[2], 4, true); g.setIndex(new THREE.BufferAttribute(I, 1)); return { g, j }
})
const NB = 39
const VERT = /* glsl */`attribute vec4 info,bi,bw; uniform vec4 uB[${NB * 3}]; uniform float uScale; uniform vec3 uOff; varying vec3 vO,vN,vW,vE; varying vec2 vI;
void main(){ vec3 p=position*uScale+uOff; vO=p; vI=info.xy; vec4 a=vec4(0.),b=vec4(0.),c=vec4(0.); for(int i=0;i<4;i++){ int k=int(bi[i]+.5)*3; float w=bw[i]; a+=uB[k]*w; b+=uB[k+1]*w; c+=uB[k+2]*w; }
  vec4 q=vec4(p,1.); vec3 s=vec3(dot(a,q),dot(b,q),dot(c,q)); vec4 w=modelMatrix*vec4(s,1.); vW=w.xyz; mat3 R=mat3(modelMatrix)*transpose(mat3(a.xyz,b.xyz,c.xyz)); vN=R*normal; vE=(cameraPosition-vW)*R; gl_Position=projectionMatrix*viewMatrix*w; }`
const FRAG = /* glsl */`precision highp float; varying vec3 vO,vN,vW,vE; varying vec2 vI; uniform float uTime,uLit,uForm,uPort,uEye,uStar,uLine,uAlpha,uArm; uniform vec3 uRim,uRimDir,uKey,uKeyDir,uFill; uniform sampler2D tNext; uniform vec2 uRes; ${HASH}${GLYPH}
vec3 gE;   // stars are little discs that always face you
float dots(vec3 p,float size,float k){ vec3 c=floor(p); vec4 h=h34(c); if(h.w>k) return 0.; vec3 at=.24+.52*h.xyz, v=p-c-at; float d=length(v-gE*dot(v,gE)), w=fwidth(p.x)+fwidth(p.y)+fwidth(p.z); float r=size*(.35+1.3*h.x*h.x*h.x); float rr=max(r,w*.42); float tw=.72+.28*sin(uTime*(1.+h.y*2.)+h.z*40.); return smoothstep(rr,rr*.35,d)*min(1.,r*r/(rr*rr)*1.6)*tw; }
void main(){ vec3 N=normalize(vN), V=normalize(cameraPosition-vW), E=normalize(vE); float nv=clamp(dot(N,V),0.,1.), ao=vI.x, cr=vI.y;
  // looking into the body: three depths of stars, sliding as the view turns
  float far=length(cameraPosition-vW); gE=E; float s=dots((vO-E*.004)*21.,.070,.40)*1.7+dots((vO-E*.05)*17.+7.,.060,.34)*1.0+dots((vO-E*.12)*12.+3.,.055,.42)*.55;
  vec3 h=vec3(.0022,.0026,.0036); s*=smoothstep(.10,.42,nv); vec3 c=h+vec3(.82,.90,1.)*s*uStar;
  float dust=sin(vO.x*9.+vO.y*5.+E.x*2.)*sin(vO.y*7.-vO.z*8.+E.y*2.); c+=vec3(.010,.014,.026)*smoothstep(.1,.9,dust)*uStar;
  // form: a soft gloss from the scene light, thin white lines where the body turns away or folds
  vec3 H=normalize(V+uKeyDir); float kd=max(dot(N,uKeyDir),0.), sp=pow(max(dot(N,H),0.),46.); c+=uKey*(sp*.045+kd*.009)*ao+uFill*(.0035+.010*(N.y*.5+.5))*ao;
  float edge=pow(1.-nv,3.4), rl=dot(N,uRimDir), side=.30+.70*smoothstep(-.35,.75,rl); c+=uRim*edge*side*(.30+.50*ao);
  // the bold white light of the drawings: a clean band along every edge that turns to the light
  float fw=fwidth(nv)+.05, b=(1.-nv)+.10*smoothstep(-.2,.9,rl)-.10*smoothstep(.1,-.8,rl), th=mix(.78,.64,smoothstep(-.05,.85,rl)), band=smoothstep(th-fw,th+fw*1.8,b)*(.50+.50*smoothstep(th,1.,b)); c+=uRim*vec3(.80,.90,1.)*band*(.25+.75*side)*(.45+.55*ao)*uLine*.80;
  // one soft white light from above the viewer's left shoulder, so the jaw, mouth, chest and arms read as shapes on black skin
  { vec3 R=normalize(cross(vec3(0.,1.,0.),V)), L=normalize(V*.75+vec3(0.,.85,0.)-R*.75); float d=clamp(dot(N,L),0.,1.), cv=.45+.55*smoothstep(.30,.48,cr), g2=pow(max(dot(N,normalize(V+L)),0.),18.); c+=vec3(.78,.88,1.)*(d*d*d*.022+g2*.022)*ao*cv*(.5+.5*uForm); }
  c=mix(c,vec3(.10+.95*pow(nv,.8)*(.35+.65*kd)+edge*.7)*ao*(1.-.45*smoothstep(.46,.28,cr)),uLit*.92*smoothstep(.30,.80,glyph()));
  c=min(c,vec3(1.25));   // nothing on the skin may flare: that is what made the outline look dotted
  // white hands, with a pointed cuff
  { float X=abs(vO.x), a=atan(vO.y-1.545,vO.z), cut=.772-.026*abs(fract(a*.4775+.2)*2.-1.), q=fwidth(X)+.0006, h2=smoothstep(cut-q,cut+q,X); if(h2>0.&&X>.7){ float wrap=clamp(dot(N,uKeyDir)*.5+.5,0.,1.), f=clamp(N.y*.25+.5,0.,1.); vec3 w=(uKey*(.16+.80*wrap*wrap)+uFill*.34*f)*vec3(.90,.96,1.)*(.22+.78*ao)*(1.-.62*smoothstep(.47,.30,cr)); w*=.50+.50*smoothstep(.0,.55,nv); w+=uRim*edge*.35*side; w=mix(w,vec3(.10+.95*pow(nv,.8)*(.35+.65*kd)+edge*.7)*ao*1.2,uLit*.92*smoothstep(.30,.80,glyph())); c=mix(c,w,h2); } }
  // eyes: sharp leaves without pupils. chest: ring, black face, green hourglass
  if(uArm<.5){ float x=abs(vO.x); if(vO.y>1.755&&vO.y<1.86&&vO.z>.015){ float t=clamp((x-.0125)/.0600,0.,1.), cy=1.7895+t*.0290, up=.0052*sin(3.1416*t)*(1.1-t*.4), dn=.0205*pow(t,.62)*pow(1.-t,.85)*1.55; float e=max(vO.y-cy-up,cy-dn-vO.y); float q=fwidth(vO.y)+.0004; float m=smoothstep(q,-q,e)*step(.0125,x)*step(x,.0725); float g=exp(-max(e,0.)*150.)*smoothstep(.0,.02,x)*smoothstep(.095,.062,x); c=mix(c,vec3(.23,1.15,.05)*1.9*uEye,m); c+=vec3(.07,.36,.02)*g*.40*uEye*(1.-m); }
    if(vO.z>.03&&vO.y>1.325&&vO.y<1.54&&x<.108){ vec2 q=vec2(x,(vO.y-1.432)*1.013); float r=length(q), f=fwidth(vO.y)+.0004; if(r<.0565){ float ring=smoothstep(.0425-f,.0425+f,r); vec3 metal=(vec3(.05,.055,.06)+uKey*(.16*kd+sp*.9)+uFill*.10+vec3(.10)*pow(max(N.y,0.),2.))*ao+uRim*edge*.5; float gd=max(q.x-(.0052+abs(q.y)*.72),r-.0395); float m=smoothstep(f,-f,gd); vec3 face=vec3(.004)+uKey*sp*.25; face=mix(face,vec3(.23,1.12,.05)*1.6*uEye,m)+vec3(.05,.26,.015)*exp(-max(gd,0.)*120.)*(1.-m)*.5*uEye; c=mix(face,metal,ring); } else c+=vec3(.04,.20,.012)*exp(-(r-.0565)*70.)*smoothstep(.106,.0565,r)*.42*uEye; } }
  if(uPort>0.){ vec3 n=texture2D(tNext,gl_FragCoord.xy/uRes+N.xy*.03*(1.-uPort)).rgb; float o=smoothstep(0.,1.,uPort*1.6-(1.-nv)*.6); c=mix(c,n,o)+uRim*edge*(1.-uPort)*.6*uPort; }
  gl_FragColor=vec4(c,uAlpha); }`

/* ---------- poses: turns in degrees from "arms straight out"; l/r pairs mirror ---------- */
const D = Math.PI / 180, FN = ['thumb', 'index', 'mid', 'ring', 'pinky']
const flip = ([x, y, z]) => [x, -y, -z]
// hands: how far each finger curls (knuckle, middle) and fans
const HANDS = {
  open: { thumb: [[0, 8, 6], [0, 4, 0]], index: [[0, 10, 7], [0, -6, 0]], mid: [[0, 8, 2], [0, -10, 0]], ring: [[0, 6, -4], [0, -14, 0]], pinky: [[0, 10, -11], [0, -10, 0]] },
  claw: { thumb: [[0, -6, 8], [0, -14, 0]], index: [[0, 12, 9], [0, -34, 0]], mid: [[0, 4, 2], [0, -38, 0]], ring: [[0, 0, -5], [0, -40, 0]], pinky: [[0, 6, -13], [0, -34, 0]] },
  rest: { thumb: [[0, -14, -8], [0, -14, -6]], index: [[0, -20, -2], [0, -26, 0]], mid: [[0, -27, 0], [0, -32, 0]], ring: [[0, -33, 2], [0, -36, 0]], pinky: [[0, -38, 4], [0, -36, 0]] },
  cup: { thumb: [[0, -28, 6], [0, -10, 0]], index: [[0, -16, 4], [0, -22, 0]], mid: [[0, -20, 1], [0, -24, 0]], ring: [[0, -24, -2], [0, -26, 0]], pinky: [[0, -28, -6], [0, -24, 0]] },
  fist: { thumb: [[0, -48, -28], [0, -34, -24]], index: [[0, -84, -4], [0, -102, 0]], mid: [[0, -86, -1], [0, -104, 0]], ring: [[0, -88, 2], [0, -104, 0]], pinky: [[0, -90, 5], [0, -102, 0]] },
  point: { thumb: [[0, -34, -14], [0, -30, -10]], index: [[0, 4, -2], [0, -4, 0]], mid: [[0, -60, 0], [0, -80, 0]], ring: [[0, -72, 2], [0, -88, 0]], pinky: [[0, -76, 5], [0, -88, 0]] },
}
const pose = o => o
export const POSES = {
  rest: pose({}),
  // standing behind the name, arms a little away from the body
  stand: pose({ spine: [-1, 0, 0], chest: [-5, 0, 0], head: [5, 0, 0], clav: [0, 0, 3], arm: [6, -14, -58], fore: [0, -30, -6], hand: [0, -6, -4], fing: 'rest', thighL: [-6, 0, -2], shinL: [12, 0, 0], thighR: [2, 0, 2], shinR: [6, 0, 0], foot: [48, 0, 0] }),
  // the picture: arms up in a V, toes down, one leg a little lower
  rise: pose({ hips: [-3, 0, 0], spine: [4, 0, 0], chest: [6, 0, 0], neck: [4, 0, 0], head: [12, 0, 0], clav: [0, 0, 15], arm: [0, -6, 27], fore: [0, -10, 27], hand: [0, 14, 4], fing: 'open', thighL: [-9, 0, -4], shinL: [15, 0, 0], thighR: [1, 0, 3], shinR: [5, 0, 0], foot: [58, 0, 0] }),
  float: pose({ hips: [4, 0, 0], spine: [-2, 0, 0], chest: [-4, 0, 0], head: [3, 0, 0], clav: [0, 0, -4], arm: [16, -12, -60], fore: [0, -22, -4], hand: [0, -4, -4], fing: 'rest', thighL: [-16, 4, -3], shinL: [32, 0, 0], thighR: [3, 0, 2], shinR: [12, 0, 0], foot: [48, 0, 0] }),
  // arms open wide to the sky
  gaze: pose({ hips: [2, 0, 0], spine: [-6, 0, 0], chest: [-9, 0, 0], neck: [-6, 0, 0], head: [-14, 0, 0], clav: [0, 0, 4], arm: [0, 12, -22], fore: [0, -12, 12], hand: [0, 14, 6], fing: 'open', thighL: [-7, 0, -2], shinL: [16, 0, 0], thighR: [6, 0, 2], shinR: [10, 0, 0], foot: [54, 0, 0] }),
  // both palms up, each carrying a light
  hold: pose({ chest: [-3, 0, 0], head: [6, 0, 0], clav: [0, 0, 2], arm: [-34, -30, -44], fore: [-46, -52, 30], hand: [-16, 26, 8], fing: 'cup', thighL: [-14, 2, -3], shinL: [28, 0, 0], thighR: [0, 0, 2], shinR: [8, 0, 0], foot: [50, 0, 0] }),
  // one arm presents, the other rests
  show: pose({ spine: [0, -4, 0], chest: [-3, -8, 0], neck: [0, -10, 0], head: [2, -18, 0], clavL: [0, 0, -4], armL: [16, -10, -62], foreL: [0, -24, -4], handL: [0, -4, -4], fingL: 'rest', clavR: [0, 0, -2], armR: [-30, 24, 24], foreR: [-30, 34, -14], handR: [-10, -18, -4], fingR: 'open', thighL: [-12, 4, -3], shinL: [26, 0, 0], thighR: [2, 0, 2], shinR: [10, 0, 0], foot: [50, 0, 0] }),
  // cross-legged, floating, hands on the knees
  sit: pose({ hips: [-4, 0, 0], spine: [6, 0, 0], chest: [3, 0, 0], head: [4, 0, 0], clav: [0, 0, -5], arm: [24, -26, -58], fore: [-10, -42, 0], hand: [-30, 6, 0], fing: 'cup', thigh: [-80, 50, 0], shin: [126, 66, 0], foot: [30, 0, 0] }),
  // a star between the palms
  birth: pose({ spine: [3, 0, 0], chest: [4, 0, 0], neck: [6, 0, 0], head: [16, 0, 0], clav: [0, -8, -3], arm: [-6, -40, -56], fore: [-12, -58, 14], hand: [-20, 8, 6], fing: 'cup', thighL: [-24, 4, -4], shinL: [46, 0, 0], thighR: [-6, 0, 2], shinR: [24, 0, 0], foot: [48, 0, 0] }),
  // reaching out to whoever is watching
  reach: pose({ hips: [6, -8, 0], spine: [4, -8, 0], chest: [6, -12, 0], neck: [-4, 8, 0], head: [-6, 16, 0], clavR: [0, 16, 0], armR: [0, 56, 10], foreR: [-24, 16, -8], handR: [0, -22, -6], fingR: 'open', clavL: [0, 0, -4], armL: [16, 14, -58], foreL: [0, -30, -4], handL: [0, 0, -4], fingL: 'rest', thighL: [-20, 0, -4], shinL: [44, 0, 0], thighR: [10, 0, 2], shinR: [18, 0, 0], foot: [52, 0, 0] }),
  // holding a portal open
  gate: pose({ spine: [-2, 0, 0], chest: [-5, 0, 0], head: [4, 0, 0], clav: [0, 0, 2], arm: [0, 4, 3], fore: [0, -8, 13], hand: [0, 16, 14], fing: 'open', thighL: [-9, 2, -3], shinL: [19, 0, 0], thighR: [3, 0, 3], shinR: [8, 0, 0], foot: [50, 0, 0] }),
  fly: pose({ hips: [62, 0, 0], spine: [-8, 0, 0], chest: [-10, 0, 0], neck: [-22, 0, 0], head: [-30, 0, 0], clav: [0, 0, -4], arm: [30, 18, -66], fore: [0, -12, -2], hand: [0, 0, -4], fing: 'rest', thighL: [2, 0, -2], shinL: [16, 0, 0], thighR: [8, 0, 2], shinR: [6, 0, 0], foot: [62, 0, 0] }),
  fold: pose({ chest: [-4, 0, 0], head: [5, 0, 0], clav: [0, -4, -4], armL: [-8, -34, -62], foreL: [-16, -104, 22], handL: [0, -10, 0], armR: [-2, 40, 60], foreR: [-24, 100, -30], handR: [0, 10, 0], fing: 'rest', thighL: [-10, 3, -3], shinL: [22, 0, 0], thighR: [2, 0, 2], shinR: [8, 0, 0], foot: [50, 0, 0] }),
}
const QP = {}, eu = new THREE.Euler()
const ORDER = n => /^(clav|arm|fore|hand|thumb|index|mid|ring|pinky)/.test(n) ? 'ZYX' : 'YXZ'
function quats(name, B) {
  return QP[name] ??= B.map(([n]) => {
    const p = POSES[name], S = n.at(-1), base = n.slice(0, -1); let t = p[n]
    if (!t && (S === 'L' || S === 'R')) {
      const F = FN.find(f => base.startsWith(f)); if (F) { const h = HANDS[p['fing' + S] ?? p.fing ?? 'rest']; t = name === 'rest' ? null : h[F][base.at(-1) === 'A' ? 0 : 1]; if (t && S === 'R') t = flip(t) }
      else if (p[base]) t = S === 'R' ? flip(p[base]) : p[base]
    }
    return new THREE.Quaternion().setFromEuler(eu.set(...(t ?? [0, 0, 0]).map(v => v * D), ORDER(n)))
  })
}
const look = () => ({ uRim: new THREE.Color(1, 1, 1), uRimDir: V3(0, 1, 0), uKey: new THREE.Color(1, 1, 1), uKeyDir: V3(.3, .8, .5).normalize(), uFill: new THREE.Color(.3, .35, .5), uEye: 1, uStar: 1, uLine: 1, uLit: 0, uForm: 0, uPort: 0, uAlpha: 1, tNext: null, uRes: new THREE.Vector2(1, 1) })
function rig(j) {
  const P = j.bones.map(b => V3(...b[2])), U = j.bones.map(b => b[1]), rows = Array.from({ length: NB * 3 }, () => new THREE.Vector4()), M = j.bones.map(() => new THREE.Matrix4()), q = j.bones.map(() => new THREE.Quaternion()), t = new THREE.Matrix4(), one = V3(1, 1, 1), tq = new THREE.Quaternion(), ids = Object.fromEntries(j.bones.map((b, i) => [b[0], i]))
  return { rows, M, q, ids, P, set(a, b = a, k = 0, more, time = 0, live = 1) {
    const A = quats(a, j.bones), B = quats(b, j.bones); for (let i = 0; i < NB; i++) q[i].slerpQuaternions(A[i], B[i], k)
    if (!calm && live) { const s = Math.sin(time * .9), w = Math.sin(time * .53 + 1.3); const add = (n, x, y, z) => q[ids[n]].multiply(tq.setFromEuler(eu.set(x * D * live, y * D * live, z * D * live, 'YXZ')))
      add('spine', s * .9, w * 1.1, 0); add('chest', s * 1.3, w * 1.2, 0); add('head', -s * 1.2, w * 2.2, 0); add('armL', 0, 0, s * 1.8); add('armR', 0, 0, -s * 1.8 + w); add('foreL', 0, w * 2.2, 0); add('foreR', 0, -s * 2.2, 0); add('handL', 0, s * 3, 0); add('handR', 0, w * 3, 0); add('thighL', w * 1.6, 0, 0); add('thighR', -s * 1.5, 0, 0); add('shinL', 1.6 + s * 1.6, 0, 0); add('shinR', 1.6 - w * 1.6, 0, 0)
      for (const S of ['L', 'R']) FN.forEach((f, i) => add(f + 'A' + S, 0, Math.sin(time * 1.1 + i * .7 + (S === 'L' ? 0 : 2)) * 3.2 * (S === 'L' ? 1 : -1), 0)) }
    if (more) for (const [n, r] of Object.entries(more)) q[ids[n]].multiply(tq.setFromEuler(eu.set(r[0] * D, r[1] * D, r[2] * D, ORDER(n))))
    for (let i = 0; i < NB; i++) { const p = P[i]; M[i].compose(p, q[i], one).multiply(t.makeTranslation(-p.x, -p.y, -p.z)); if (U[i] >= 0) M[i].premultiply(M[U[i]]); const e = M[i].elements; rows[i * 3].set(e[0], e[4], e[8], e[12]); rows[i * 3 + 1].set(e[1], e[5], e[9], e[13]); rows[i * 3 + 2].set(e[2], e[6], e[10], e[14]) }
  } }
}
const skin = (g, j, r, u, arm) => { const m = new THREE.Mesh(g, mat(VERT, FRAG, { ...u, ...shared, uB: r.rows, uScale: j.scale, uOff: V3(...j.off), uArm: arm ? 1 : 0 })); m.frustumCulled = false; return m }

/* the six loose forearms of the picture: where each sits beside the body, how it points, which hand */
const LOOSE = [[.62, 1.44, -.02, 2, 0], [.57, 1.16, 0, -31, 1], [.44, .98, .02, -63, 2], [.70, 1.74, -.05, 27, 3]]
export async function figure({ arms = false } = {}) {
  const { g, j } = await model(lite ? 'body-s' : 'body'), o = new THREE.Group(), r = rig(j), look1 = look(), u = Object.fromEntries(Object.entries(look1).map(([k, v]) => [k, { value: v }])), body = skin(g, j, r, u); o.add(body)
  Object.assign(o, { u, body, rig: r, ids: r.ids, pose(...a) { r.set(...a); return o }, at(bone, v, out) { return o.localToWorld(out.copy(v).applyMatrix4(r.M[r.ids[bone]])) } })
  if (arms) {
    const A = await model('arm'); o.loose = []
    LOOSE.forEach(([x, y, z, turn, n], i) => { for (const s of [1, -1]) { const R = rig(A.j), m = skin(A.g, A.j, R, u, true), h = new THREE.Group(); m.position.set(-.535, -1.545, 0); h.add(m); R.set('rise', 'rise', 0); o.add(h); o.loose.push({ h, m, R, s, i, at: V3(x * s, y, z), turn }) } })
    /* k: 1 = spread as in the picture, 0 = gathered into the body */
    o.fan = (k, time) => { for (const { h, R, s, i, at, turn } of o.loose) { const f = calm ? 0 : Math.sin(time * .8 + i * 1.3 + (s > 0 ? 0 : .8)), kk = Math.min(1, Math.max(0, k * 1.75 - i * .25)), e = kk * kk * (3 - 2 * kk); h.visible = e > .01; h.position.set(mix(.10 * s, at.x, e), mix(1.36, at.y, e) + f * .016, mix(-.02, at.z, e)); h.scale.set(s * (.35 + .65 * e), .35 + .65 * e, .35 + .65 * e); h.rotation.set(0, 0, (turn + f * 2.4 + (1 - e) * 60) * D * s); R.set('spread' + i, 'spread' + i, 0, null, time + i * 2 + s, calm ? 0 : .5) } o.hands = [0, 1, 2, 3].filter(i => k * 1.75 - i * .25 > .3).length }
  }
  return o
}
// loose hands bend at the wrist only
const only = (hand, fing) => ({ clav: [0, 0, 0], arm: [0, 0, 0], fore: [0, 0, 0], hand, fing })
Object.assign(POSES, { spread0: only([-30, 10, 8], 'open'), spread1: only([-20, 6, -10], 'claw'), spread2: only([10, -4, -16], 'claw'), spread3: only([-18, 8, 14], 'open') })
