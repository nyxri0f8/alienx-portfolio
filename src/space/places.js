// The places on the journey. Each gives a scene, a camera path (keys), and what happens as the scroll passes through it.
import * as THREE from 'three'
import { V3, ss, mix, clamp, small, calm, uTime, HASH, mat, picture, shared } from './base.js'
import { figure } from './figure.js'
import { stars, star, light, deep, flat, giant, hole, spiral } from './sky.js'
import { screens } from './screens.js'
import { multiverse, portal } from './opening.js'

/* b beat, p camera, l looks at, f lens, s picture shift on wide screens (right, up), ps on phones, pz how much further back on phones, r roll, sh darkening [left,right,bottom,top], psh on phones */
export const key = (b, p, l, f, o = {}) => ({ b, p, l, f, s: [0, 0], ps: [0, .36], pz: 1, r: 0, sh: [0, 0, 0, 0], psh: [0, 0, .92, 0], ...o })
export const place = (scene, o) => ({ scene, ...o })
const at = V3(), D = Math.PI / 180
const near = (b, k, w = .5) => ss(w, 0, Math.abs(b - k))
/* steps between poses: P = [[beat, pose], ...] */
function through(P, b) { let i = 0; while (i < P.length - 2 && P[i + 1][0] < b) i++; const [b0, a] = P[i], [b1, c] = P[i + 1] ?? P[i]; return [a, c, b1 > b0 ? ss(b0, b1, b) : 0] }
const lit = (f, { rim = [1, 1, 1], dir = [0, 1, 0], key = [1, 1, 1], kd = [.3, .8, .5], fill = [.3, .35, .5], line = 1, star = 1 }) => { const u = f.u; u.uRim.value.setRGB(...rim); u.uRimDir.value.set(...dir).normalize(); u.uKey.value.setRGB(...key); u.uKeyDir.value.set(...kd).normalize(); u.uFill.value.setRGB(...fill); u.uLine.value = line; u.uStar.value = star; return f }

export const PLACES = {
  /* 0 the name  ·  1 rising into the light  ·  2 the whole figure, eight hands */
  async light() {
    const s = new THREE.Scene(), bg = await light(), st = stars(1500, { seed: 3, near: 160, gain: .9, big: 6, front: true }), fig = lit(await figure({ arms: true }), { rim: [1.5, 1.48, 1.45], dir: [0, .55, .25], key: [1, 1, 1], kd: [0, .9, .3], fill: [.05, .06, .08], line: 1.3, star: 1.35 }), mv = await multiverse(); s.add(bg, mv, st, fig)
    return place(s, { fig, vig: .34, textures: [...bg.textures, ...mv.textures], keys: [
      key(0, [0, 1.52, 2.42], [0, 1.50, 0], 34, { pz: 1.12, ps: [0, .06], sh: [0, 0, 0, 0], psh: [0, 0, 0, 0] }),
      key(1, [0, .55, 5.2], [0, 1.25, 0], 37, { pz: 1.42, ps: [0, .04], psh: [0, 0, 0, 0] }),
      key(2, [0, .45, 6.1], [0, 1.10, 0], 36, { fit: [0, 2.34, -1.22, 1.22], s: [0, .06], pz: 1.42, ps: [0, .44], sh: [0, 0, .30, 0], psh: [0, 0, .97, 0] }),
      key(2.5, [0, .6, 5.4], [0, 1.2, 0], 36, { s: [0, .02], pz: 1.4, ps: [0, .3], sh: [0, 0, .1, 0] })],
      update(b, t, e) {
        const L = ss(.62, 1.45, b), flat = 1 - ss(.45, 1.0, b), hero = 1 - ss(.15, .85, b); this.ascii = calm ? (b < .5 ? 1 : 0) : 1 - ss(.26, .82, b); if (this.ascii < .002) this.ascii = 0; shared.uAscii.value = this.ascii
        fig.position.y = calm ? 0 : Math.sin(t * .7) * .02; fig.rotation.y = (calm ? 0 : e.ptr.x * .42 + Math.sin(t * .3) * .10) * hero; fig.u.uLit.value = flat; bg.material.uniforms.uL.value = L; bg.material.uniforms.uAt.value.set(0, mix(.30, .42, L)); bg.material.uniforms.uWide.value.set(e.asp < 1 ? .50 : .56, .38); this.vig = mix(.30, .52, L); this.bloom = mix(.26, .07, L); fig.u.uForm.value = 1 - ss(.7, 1.3, b); mv.show(1 - ss(.62, 1.25, b), t, e.asp < 1)
        const look = (calm ? 0 : 1) * hero; fig.pose(b < 1.6 ? 'stand' : 'rise', b < 1.6 ? 'rise' : 'float', b < 1.6 ? ss(.28, 1.05, b) : ss(2.25, 2.7, b), { hips: [0, calm ? 0 : Math.sin(t * .35) * 3, 0], head: [e.ptr.y * 14 * look, e.ptr.x * 24 * look, 0] }, t); fig.fan(ss(.70, 1.6, b) * (1 - ss(2.18, 2.52, b)), t); st.visible = b < 2.9
      } })
  },
  /* the Milky Way: 0 approach, 1 facts */
  async milky() {
    const s = new THREE.Scene(), bg = await flat('milky', { gain: .52, slide: .012, wide: [1.5, 1.45, .02] }), st = stars(6500, { seed: 5, near: 420, big: 26, front: true }), fig = lit(await figure(), { rim: [1.0, .92, .82], dir: [-.3, .7, -.5], key: [1, .86, .7], kd: [-.4, .6, -.6], fill: [.35, .45, .8] }); s.add(bg, st, fig)
    return place(s, { fig, textures: bg.textures, keys: [
      key(-.5, [-1.2, 1.0, 6.6], [-.3, 1.5, 0], 44, { s: [.36, 0], pz: 1.15 }),
      key(0, [-.6, .72, 5.4], [0, 1.40, 0], 42, { fit: [-.14, 2.2, -.98, .98], s: [.46, -.02], ps: [0, .40], pz: 1.18, sh: [.93, 0, 0, 0] }),
      key(1, [1.0, 1.25, 4.6], [0, 1.28, 0], 42, { fit: [0, 2.2, -.62, .62], s: [-.48, 0], ps: [0, .42], pz: 1.30, sh: [0, .93, 0, 0] }),
      key(1.5, [.7, 1.4, 4.0], [0, 1.3, 0], 42, { s: [-.3, 0], pz: 1.25 })],
      update(b, t) { fig.position.y = calm ? 0 : Math.sin(t * .6) * .035; fig.rotation.y = mix(190, 22, ss(.18, .92, b)) * D; const [a, c, k] = through([[-.5, 'fly'], [-.05, 'gaze'], [.3, 'gaze'], [.95, 'float']], b); fig.pose(a, c, k, null, t) } })
  },
  /* the nebula, a light in each palm: 0 heading, 1 Tamil Nadu, 2 Maharashtra, 3 prizes */
  async nebula() {
    const s = new THREE.Scene(), bg = await deep('nebula', { gain: .80, slide: [.012, .035, .075], wide: [1.62, 1.55, .02] }), st = stars(5000, { seed: 8, near: 380, big: 22, front: true }), fig = lit(await figure(), { rim: [.95, .78, 1.05], dir: [.2, .7, -.3], key: [.8, .75, 1], kd: [.4, .7, .2], fill: [.6, .3, .8] }), L = star(.46, [.45, 1, .55]), R = star(.46, [.75, .85, 1]); s.add(bg, st, fig, L, R); const h = V3()
    return place(s, { fig, textures: bg.textures, keys: [
      key(-.5, [1.2, .7, 6.2], [0, 1.3, 0], 42, { s: [.1, 0], pz: 1.2 }),
      key(0, [.5, .82, 4.9], [0, 1.30, 0], 40, { fit: [0, 2.2, -1.05, 1.05], s: [.46, 0], ps: [0, .42], pz: 1.34, sh: [.93, 0, 0, 0] }),
      key(1, [-.75, 1.25, 3.7], [.12, 1.45, 0], 40, { fit: [0, 2.2, -1.05, 1.05], s: [.46, -.04], ps: [0, .44], pz: 1.42, sh: [.93, 0, 0, 0] }),
      key(2, [.85, 1.25, 3.7], [-.12, 1.45, 0], 40, { fit: [0, 2.2, -1.05, 1.05], s: [-.48, -.04], ps: [0, .44], pz: 1.42, sh: [0, .93, 0, 0] }),
      key(3, [0, .95, 5.2], [0, 1.35, 0], 42, { fit: [0, 2.2, -1.05, 1.05], s: [-.46, 0], ps: [0, .46], pz: 1.30, sh: [0, .93, 0, 0] }),
      key(3.5, [0, 1.1, 4.4], [0, 1.35, 0], 42, { s: [-.2, 0], pz: 1.2 })],
      update(b, t) {
        fig.position.y = calm ? 0 : Math.sin(t * .6 + 1) * .03; fig.rotation.y = mix(mix(-16, 14, ss(.2, 1, b)), -14, ss(1.2, 2, b)) * D; const [a, c, k] = through([[-.4, 'float'], [.15, 'hold'], [2.4, 'hold'], [3, 'gaze']], b), one = ss(.45, .9, b), two = ss(1.45, 1.9, b); fig.pose(a, c, k, { head: [0, mix(mix(0, 24, one), -24, two) * (1 - ss(2.4, 3, b)), 0] }, t)
        fig.updateMatrixWorld(); const lift = calm ? 0 : Math.sin(t * 1.4) * .012; fig.at('handL', V3(.875, 1.545, .10), h); L.position.copy(h); L.position.y += .07 + lift; fig.at('handR', V3(-.875, 1.545, .10), h); R.position.copy(h); R.position.y += .07 - lift; L.u.uOn.value = one * 1.15; R.u.uOn.value = two * 1.15; L.visible = one > .01; R.visible = two > .01
      } })
  },
  /* the ringed planet: 0 heading, 1–6 the projects on a floating screen */
  async planet() {
    const s = new THREE.Scene(), sky = await flat('milky', { gain: .055, slide: .004, wide: [1.5, 1.3, .1] }), st = stars(5500, { seed: 13, near: 260, big: 18, front: true }), pl = await giant(), fig = lit(await figure(), { rim: [1.1, 1.02, .92], dir: [.7, .4, -.1], key: [1.2, 1.1, .95], kd: [.8, .35, .35], fill: [.3, .35, .5] }), T = await screens(); s.add(sky, st, pl, fig); const pu = pl.material.uniforms
    const W = 1.72, H = W * .625, scr = new THREE.Mesh(new THREE.PlaneGeometry(W, H, 24, 1), mat(/* glsl */`varying vec2 vU; varying vec3 vW; void main(){ vU=uv; vec3 p=position; p.z+=p.x*p.x*.10; vec4 w=modelMatrix*vec4(p,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`, /* glsl */`varying vec2 vU; uniform sampler2D a,b; uniform float uK,uOn,uTime; ${HASH} float ns(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }
      void main(){ vec2 u=vU; float n=ns(u*vec2(26.,16.))*.6+ns(u*vec2(90.,56.))*.4; float e=uK*1.3-.15+(n-.5)*.24; float k=smoothstep(.02,-.02,u.x-e); vec3 c=mix(pow(texture2D(a,u).rgb,vec3(2.2)),pow(texture2D(b,u).rgb,vec3(2.2)),k); float ln=exp(-abs(u.x-e)*70.)*step(.001,uK)*step(uK,.999); vec2 q=abs(u-.5)*vec2(1.6,1.); vec2 g=max(q-vec2(.8-.028,.5-.028),0.); float r=length(g)-.028; float aa=fwidth(r)+1e-5; float m=smoothstep(aa,-aa,r); c=c*.86; c+=vec3(.25,1.,.38)*ln*1.6; float on=smoothstep(uOn*1.25-.02,uOn*1.25-.22,n*.5+abs(u.y-.5)); float ed=smoothstep(-.012,-.002,r)*.5; c+=vec3(.75,.85,1.)*ed*.5; gl_FragColor=vec4(c*m*on,m*on); }`, { a: T[0], b: T[1], uK: 0, uOn: 0 }, { transparent: true, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor })); scr.renderOrder = 5; s.add(scr)
    // words left, screen in the middle, figure on the right, one hand on the screen
    const seat = (b, a, x, y, z, o) => key(b, [Math.sin(a) * 4.7 + x, y, Math.cos(a) * 4.7 + z], [x, 1.34, z], 40, { fit: [0, 2.2, -1.2, 1.55], s: [.40, -.02], ps: [0, .50], pz: 1.24, sh: [.93, 0, 0, 0], psh: [0, 0, .96, 0], ...o })
    return place(s, { fig, vig: .36, textures: [...pl.textures, ...sky.textures, ...T], keys: [
      key(-.5, [1.0, .6, 7.4], [0, 1.3, 0], 42, { s: [.2, 0], pz: 1.1 }), key(0, [.6, .8, 6.2], [.2, 1.25, 0], 42, { fit: [0, 2.2, -.25, 1.15], s: [.44, 0], ps: [0, .40], pz: 1.08, sh: [.93, 0, 0, 0] }),
      seat(1, -.05, .02, 1.36, 0), seat(2, .05, .02, 1.30, 0), seat(3, -.02, .02, 1.42, 0), seat(4, .07, .02, 1.34, 0), seat(5, -.06, .02, 1.28, 0), seat(6, .03, .02, 1.38, 0), key(6.5, [0, 1.4, 4.2], [.55, 1.36, 0], 40, { s: [.12, 0], pz: 1.2 })],
      update(b, t) {
        const go = clamp(b / 6), P = pu.uO.value; P.set(mix(-7.2, -2.5, go) + 3.2 * near(b, 0, 1), mix(1.8, -2.4, go), mix(-24, -17, go)); const a = mix(.16, -.42, go); pu.uN.value.set(Math.sin(a) * .9, 1, mix(.30, .16, go)).normalize(); pu.uSun.value.set(mix(.86, .55, go), .34, mix(.36, -.30, go)).normalize(); pu.uR.value = 5.2
        fig.position.set(mix(.45, 1.04, ss(.2, .9, b)), calm ? 0 : Math.sin(t * .6 + 2) * .03, mix(0, -.18, ss(.2, .9, b))); fig.rotation.y = mix(-6, -16, ss(.2, .9, b)) * D; const [p, c, k] = through([[-.5, 'float'], [.25, 'float'], [.9, 'show'], [6.15, 'show'], [6.55, 'float']], b); fig.pose(p, c, k, { head: [0, near(b, 0, .6) * -8, 0] }, t)
        const i = clamp(Math.floor(b - 1), 0, 4), u = scr.material.uniforms; u.a.value = T[i]; u.b.value = T[i + 1]; u.uK.value = calm ? (b - 1 - i > .5 ? 1 : 0) : ss(.32, .68, b - 1 - i); u.uOn.value = ss(.42, .92, b) * (1 - ss(6.12, 6.5, b)); scr.visible = u.uOn.value > .01; scr.position.set(-.32, 1.52 + (calm ? 0 : Math.sin(t * .5) * .012), .12); scr.rotation.set(0, .10 + (calm ? 0 : Math.sin(t * .37) * .02), 0)
      } })
  },
  /* the black hole: 0 heading, 1 and 2 the machines */
  async hole() {
    const s = new THREE.Scene(), bg = await hole(), st = stars(2500, { seed: 21, near: 260, big: 8, gain: .7, front: true }), fig = lit(await figure(), { rim: [1.25, .98, .74], dir: [-.2, .5, -.6], key: [1.3, .95, .7], kd: [-.4, .5, -.5], fill: [.18, .2, .3] }), u = bg.material.uniforms; s.add(bg, st, fig)
    return place(s, { fig, vig: .4, bloom: 1.1, textures: bg.textures, keys: [
      key(-.5, [0, 1.2, 9.5], [0, 1.2, 0], 44, { s: [.2, 0], pz: 1 }),
      key(0, [.3, .7, 7.6], [0, .95, 0], 44, { fit: [-.1, 2.1, -1, 1], s: [.42, 0], ps: [0, .40], pz: .95, sh: [.93, 0, 0, 0] }),
      key(1, [-.5, .85, 5.4], [0, .95, 0], 42, { fit: [.45, 2.1, -.85, .85], s: [-.46, 0], ps: [0, .42], pz: 1.0, sh: [0, .93, 0, 0] }),
      key(2, [.55, 1.1, 5.0], [0, 1.0, 0], 42, { fit: [.45, 2.1, -.85, .85], s: [.46, 0], ps: [0, .42], pz: 1.0, sh: [.93, 0, 0, 0] }),
      key(2.5, [.2, 1.1, 8.0], [0, 1.1, 0], 44, { s: [.05, 0] })],
      update(b, t, e) {
        const g = ss(-.5, 2.3, b); u.uE.value.set(mix(-.02, .10, g), mix(.10, .05, g) , -1).normalize(); u.uN.value.set(mix(.22, -.26, g), 1, mix(.21, .165, g)).normalize(); u.uZoom.value = mix(.66, .56, ss(0, 1, b)) * mix(1, .30, ss(2.1, 2.9, b)) * mix(.8, 1, clamp(e.asp)); fig.position.set(0, -.10 + (calm ? 0 : Math.sin(t * .5) * .04), 0); fig.rotation.y = mix(mix(196, 26, ss(.15, .9, b)), -22, ss(1.1, 1.95, b)) * D
        const [p, c, k] = through([[-.5, 'gaze'], [.15, 'gaze'], [.85, 'sit'], [2.1, 'sit'], [2.6, 'float']], b); fig.pose(p, c, k, null, t) } })
  },
  /* where stars are born: 0–2 the path so far, a star forming between the hands */
  async cliffs() {
    const s = new THREE.Scene(), bg = await deep('cliffs', { fine: .4, gain: .92, slide: [.010, .034, .08], wide: [1.45, 1.35, -.03] }), st = stars(4500, { seed: 34, near: 380, big: 20, gain: .8, front: true }), fig = lit(await figure(), { rim: [.75, .92, 1.15], dir: [0, .9, -.2], key: [1, .8, .6], kd: [0, .1, 1], fill: [.7, .4, .25] }), S = star(.6, [1, .80, .55]); s.add(bg, st, fig, S); const h = V3(), h2 = V3()
    return place(s, { fig, vig: .36, textures: bg.textures, keys: [
      key(-.5, [-.4, 1.6, 6.8], [0, 1.6, 0], 44, { s: [.1, 0] }),
      key(0, [-.7, .95, 4.4], [0, 1.42, 0], 40, { fit: [.1, 2.35, -.95, .95], s: [.46, 0], ps: [0, .48], pz: 1.18, sh: [.93, 0, 0, 0] }),
      key(1, [.5, 1.15, 3.6], [0, 1.45, 0], 40, { fit: [.1, 2.35, -.95, .95], s: [-.48, 0], ps: [0, .48], pz: 1.30, sh: [0, .93, 0, 0] }),
      key(2, [-.6, .75, 4.6], [0, 1.45, 0], 42, { fit: [.1, 2.6, -.95, .95], s: [.46, 0], ps: [0, .48], pz: 1.18, sh: [.93, 0, 0, 0] }),
      key(2.5, [0, 1.2, 4.4], [0, 1.4, 0], 42, { s: [.1, 0] })],
      update(b, t) { const g = ss(-.3, 2, b); fig.position.y = .12 + (calm ? 0 : Math.sin(t * .6 + 3) * .03); fig.rotation.y = mix(mix(-24, 20, ss(.15, 1, b)), -16, ss(1.15, 2, b)) * D; const up = ss(1.35, 2, b), [p, c, k] = through([[-.5, 'float'], [-.05, 'birth'], [1.35, 'birth'], [2, 'rise']], b); fig.pose(p, c, k, null, t); fig.at('handL', V3(.88, 1.545, .05), h); fig.at('handR', V3(-.88, 1.545, .05), h2); S.position.copy(h).add(h2).multiplyScalar(.5); S.position.y += up * .28; const w = mix(.25, 1.2, g) * ss(-.4, .1, b); S.u.uOn.value = w; S.u.uSize.value = mix(.35, 1.15, g); fig.u.uKey.value.setRGB(1.5 * w, 1.15 * w, .8 * w); fig.u.uKeyDir.value.copy(S.position).sub(fig.at('chest', V3(0, 1.3, .02), h)).normalize() } })
  },
  /* the galaxy: 0 tools, 1 a hand held out */
  async galaxy() {
    const s = new THREE.Scene(), sky = back0(), st = stars(9000, { seed: 55, near: 420, big: 20, gain: .85 }), g = await spiral(), fig = lit(await figure(), { rim: [1.1, 1.0, .9], dir: [0, .1, -.8], key: [1.2, 1.05, .85], kd: [0, .1, .9], fill: [.35, .4, .7], line: 1.1 }); const gate = await portal(); gate.position.set(0, 1.08, -.55); s.add(sky, st, g, gate, fig)
    return place(s, { fig, vig: .36, bloom: .95, textures: [...g.textures, ...gate.textures], keys: [
      key(-.5, [0, 3.0, 7.4], [0, .9, 0], 46, { s: [.2, 0] }),
      key(0, [.4, 2.2, 5.6], [0, 1.15, 0], 44, { fit: [0, 2.2, -.75, .75], s: [.46, .02], ps: [0, .50], pz: 1.05, sh: [.93, 0, 0, 0] }),
      key(1, [0, 1.12, 4.7], [0, 1.08, 0], 40, { fit: [-.02, 2.22, -1.14, 1.14], s: [0, .135], ps: [0, .44], pz: 1.38, sh: [0, 0, 0, 0] })],
      update(b, t, e) { const k = ss(.1, 1, b), o = ss(.35, .95, b); gate.set(o, t, e.hot ?? 0); fig.u.uForm.value = 0; this.bloom = mix(1, .26, o); fig.u.uKey.value.setRGB(...[.75, .85, 1].map(v => v * mix(1, .8, o))); g.position.set(mix(1.5, 0, k), mix(-3.6, .9, k), mix(-13, -21, k)); g.scale.setScalar(mix(15, 17, k)); g.rotation.set(mix(.16, .52, k), 0, mix(-.10, .20, k)); g.children.forEach(c => { c.rotation.y = calm ? .6 : t * .012 }); fig.position.y = calm ? 0 : Math.sin(t * .6 + 4) * .03; fig.rotation.y = (mix(-24, 0, k) + (calm ? 0 : e.ptr.x * 10 * o)) * D; const [p, c, q] = through([[-.3, 'float'], [.25, 'fold'], [.95, 'reach']], b); fig.pose('float', 'gate', ss(.3, .95, b), { head: [e.ptr.y * 8 * o, mix(10, 0, k) + e.ptr.x * 14 * o, 0] }, t) } })
  }
}
const back0 = () => { const m = new THREE.Mesh(new THREE.SphereGeometry(900, 24, 16), mat('varying vec3 vD; void main(){ vD=position; gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.); }', 'varying vec3 vD; void main(){ vec3 d=normalize(vD); gl_FragColor=vec4(mix(vec3(.0030,.0036,.0075),vec3(.0060,.0052,.0100),d.y*.5+.5),1.); }', {}, { side: THREE.BackSide, depthWrite: false })); m.renderOrder = -100; m.frustumCulled = false; return m }
