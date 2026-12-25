// What the floating screen shows: three real screenshots, and three drawings for the projects that have none.
import * as THREE from 'three'
import { rand } from './base.js'
const W = 1280, H = 800, G = '#3dff6a'
const paper = draw => { const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'); x.fillStyle = '#04060a'; x.fillRect(0, 0, W, H); draw(x, rand(4)); return done(new THREE.CanvasTexture(c)) }
const done = t => { t.colorSpace = THREE.NoColorSpace; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 4; return t }
const word = (x, t, sub) => { x.fillStyle = '#f2f5fa'; x.textAlign = 'left'; x.textBaseline = 'alphabetic'; x.font = "700 92px 'Funnel Display Variable', sans-serif"; x.fillText(t, 70, 142); x.fillStyle = '#9aa4b5'; x.font = "400 31px 'Funnel Sans Variable', sans-serif"; x.fillText(sub, 72, 192) }
const facts = (x, F) => F.forEach(([a, b], i) => { const px = 72 + i * 300; x.fillStyle = '#f2f5fa'; x.font = "600 50px 'Funnel Display Variable', sans-serif"; x.fillText(a, px, 700); x.fillStyle = '#9aa4b5'; x.font = "400 27px 'Funnel Sans Variable', sans-serif"; x.fillText(b, px, 740) })
const stark = (x, r) => {   // a voice, listening
  word(x, 'Stark', 'A fully local multimodal assistant'); x.save(); x.translate(860, 400); for (let k = 0; k < 46; k++) { x.beginPath(); for (let a = 0; a <= 240; a++) { const t = a / 240 * Math.PI * 2, R = 120 + k * 3.6 + Math.sin(t * 5 + k * .16) * (9 + k * .55) + Math.sin(t * 11 - k * .3) * (3 + k * .16); x.lineTo(Math.cos(t) * R, Math.sin(t) * R) } x.closePath(); x.strokeStyle = k % 9 === 4 ? 'rgba(61,255,106,.75)' : `rgba(205,220,255,${.42 - k * .007})`; x.lineWidth = 1.4; x.stroke() } const g = x.createRadialGradient(0, 0, 0, 0, 0, 110); g.addColorStop(0, 'rgba(235,255,240,.95)'); g.addColorStop(.2, 'rgba(61,255,106,.6)'); g.addColorStop(1, 'rgba(61,255,106,0)'); x.fillStyle = g; x.fillRect(-120, -120, 240, 240); x.restore(); facts(x, [['~15', 'tokens a second'], ['25 W', 'power']])
}
const prazer = (x, r) => {   // one idea among many earlier ones
  word(x, 'Prazer', 'Patent prior-art and novelty engine'); const P = Array.from({ length: 340 }, () => { const a = r() * 6.283, d = 60 + Math.pow(r(), .7) * 300; return [880 + Math.cos(a) * d * 1.12, 400 + Math.sin(a) * d * .92, d] }); for (const [a, b, d] of P) if (d < 175) { x.strokeStyle = `rgba(61,255,106,${.55 - d / 400})`; x.lineWidth = 1.3; x.beginPath(); x.moveTo(880, 400); x.lineTo(a, b); x.stroke() }
  for (const [a, b, d] of P) { x.fillStyle = d < 175 ? G : `rgba(205,218,245,${.75 - d / 600})`; x.beginPath(); x.arc(a, b, d < 175 ? 5 : 2 + r() * 2.4, 0, 7); x.fill() } x.fillStyle = '#fff'; x.beginPath(); x.arc(880, 400, 15, 0, 7); x.fill(); x.strokeStyle = '#fff'; x.lineWidth = 2; x.beginPath(); x.arc(880, 400, 30, 0, 7); x.stroke(); facts(x, [['PaECTER', 'embeddings'], ['pgvector', 'search']])
}
const cine = (x, r) => {   // a viewfinder: an evening ridge, focus marks, a light curve
  const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#0b1430'); g.addColorStop(.42, '#3c3f74'); g.addColorStop(.62, '#d98a72'); g.addColorStop(.72, '#ffd9a0'); x.fillStyle = g; x.fillRect(0, 0, W, H); const s = x.createRadialGradient(840, 540, 0, 840, 540, 260); s.addColorStop(0, 'rgba(255,248,225,1)'); s.addColorStop(.12, 'rgba(255,236,190,.95)'); s.addColorStop(1, 'rgba(255,210,150,0)'); x.fillStyle = s; x.fillRect(0, 0, W, H)
  ;[['#6d5470', 560, 60, .006], ['#3a3150', 620, 80, .008], ['#12101f', 690, 90, .011]].forEach(([c, y, a, f], i) => { x.fillStyle = c; x.beginPath(); x.moveTo(0, H); for (let k = 0; k <= W; k += 6) x.lineTo(k, y - Math.abs(Math.sin(k * f + i * 2)) * a - Math.sin(k * f * 3.1 + i) * a * .28 - Math.sin(k * f * 9.7) * 5); x.lineTo(W, H); x.fill() })
  x.strokeStyle = 'rgba(255,255,255,.28)'; x.lineWidth = 1.5; for (const k of [1, 2]) { x.beginPath(); x.moveTo(W * k / 3, 0); x.lineTo(W * k / 3, H); x.moveTo(0, H * k / 3); x.lineTo(W, H * k / 3); x.stroke() } x.strokeStyle = G; x.lineWidth = 4; for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { x.beginPath(); x.moveTo(840 + a * 90, 520 + b * 40); x.lineTo(840 + a * 90, 520 + b * 80); x.lineTo(840 + a * 50, 520 + b * 80); x.stroke() }
  x.fillStyle = 'rgba(4,6,10,.55)'; x.fillRect(0, 0, 640, 230); word(x, 'Cine', 'Computational camera for Pixel 7'); x.fillStyle = 'rgba(4,6,10,.72)'; x.fillRect(0, 640, W, 160); facts(x, [['10-bit', 'HLG video'], ['HDR+', 'burst merge'], ['C2PA', 'signed']])
}
export async function screens() {
  await Promise.all(["700 92px 'Funnel Display Variable'", "400 30px 'Funnel Sans Variable'"].map(f => document.fonts.load(f).catch(() => {}))); const shot = n => new THREE.TextureLoader().loadAsync(`/shots/${n}.webp`).then(done), [mss, ipr, path] = await Promise.all(['mss', 'ritipr', 'pathways'].map(shot))
  return [mss, paper(stark), ipr, paper(prazer), path, paper(cine)]
}
