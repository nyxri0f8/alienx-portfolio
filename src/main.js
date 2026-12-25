import Lenis from 'lenis'
import { calm, small, clamp, gl } from './space/base.js'
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], root = document.documentElement

/* ---------- where the scroll is ---------- */
const places = $$('.place').map(el => ({ el, key: el.dataset.place, name: el.dataset.name, beats: $$('.beat', el).map(b => ({ el: b, pane: $('.pane', b) })) }))
const all = places.flatMap(p => p.beats.map((b, i) => Object.assign(b, { p, i })))
const JOIN = [0, 3, 0, 1, 2, 0], touch = matchMedia('(pointer: coarse)').matches, REACH = touch ? .27 : .42   // see engine.js: through the body, starlight, through the body, lens, burst, through the body
let vh = innerHeight, end = 1, eye = scrollY   // eye: where the camera is. on touch screens it glides after the finger
function measure() { vh = innerHeight; const y = scrollY; for (const b of all) { const r = b.el.getBoundingClientRect(); b.top = r.top + y; b.h = r.height; const w = $('.box', b.pane); b.words = w ? w.getBoundingClientRect().top : 0 } for (const p of places) { p.top = p.beats[0].top; p.bottom = p.beats.at(-1).top + p.beats.at(-1).h } end = Math.max(1, root.scrollHeight - vh); tell() }
function tell() { const e = window.space; if (!e) return; e.tops = Object.fromEntries(places.map(p => [p.key, p.beats.map(b => b.words)])); e.stamp = (e.stamp ?? 0) + 1 }
const beatAt = (p, y) => { const B = p.beats; let i = 0; while (i < B.length - 1 && y >= B[i + 1].top) i++; return i - .5 + (y - B[i].top) / B[i].h }

/* ---------- moving around ---------- */
const lenis = calm ? null : new Lenis({ lerp: .085, wheelMultiplier: .9 }); if (lenis) root.classList.add('lenis')
const flat = () => root.classList.contains('flat')
const targetOf = id => { const el = document.getElementById(id); if (!el) return 0; if (flat()) return el.getBoundingClientRect().top + scrollY - 70; const b = all.find(b => b.el === el.closest('.beat')) ?? all.find(b => b.p.el === el); return id === 'top' ? 0 : b.top + b.h / 2 - vh / 2 }
// touch: a swipe always ends on a scene. short ones glide to the next one in their direction, hard flicks run on and settle where they slow down
const hand = { down: false, from: 0, due: false, to: null, y: 0, last: 0, v: 0 }
if (touch) {
  addEventListener('touchstart', () => { if (!hand.down) hand.from = scrollY; hand.down = true; hand.due = false; hand.to = null }, { passive: true })
  for (const n of ['touchend', 'touchcancel']) addEventListener(n, e => { if (e.touches.length) return; hand.down = false; hand.due = true; hand.v = 9 }, { passive: true })
}
function settle(dt) {
  const y = scrollY, h = hand; h.v = h.v * .5 + Math.abs(y - h.last) / Math.max(dt, .004) / vh * .5; h.last = y
  if (h.to !== null) { h.y += (h.to - h.y) * (1 - Math.exp(-dt * 7.5)); if (Math.abs(h.to - h.y) < .6) { h.y = h.to; h.to = null } scrollTo(0, h.y); return }
  if (!h.due || h.down || h.v > .55 || (visualViewport?.scale ?? 1) > 1.05) return; h.due = false
  const S = all.map(b => clamp(b.top + b.h / 2 - vh / 2, 0, end)), near = q => S.reduce((a, c) => Math.abs(c - q) < Math.abs(a - q) ? c : a), far = y - h.from, start = near(h.from), slack = vh * .14
  const to = Math.abs(far) < vh * .035 ? near(y) : far > 0 ? S.find(c => c > start + 2 && c > y - slack) ?? end : [...S].reverse().find(c => c < start - 2 && c < y + slack) ?? 0
  if (Math.abs(to - y) > 1) { h.y = y; h.to = to }
}
const go = (y, now) => { hand.to = null; hand.due = false; if (now) eye = y; travel(y, now) }
const travel = (y, now) => lenis && !flat() && !touch ? lenis.scrollTo(y, now ? { immediate: true, force: true } : { duration: clamp(Math.abs(y - scrollY) / vh / 6, 1.2, 3.2) }) : scrollTo({ top: y, behavior: now || calm ? 'auto' : 'smooth' })
addEventListener('click', e => { const a = e.target.closest?.('a[href^="#"]'); if (!a || e.ctrlKey || e.metaKey || e.shiftKey) return; e.preventDefault(); const id = a.hash.slice(1); menu(false); go(targetOf(id)); history.replaceState(null, '', id === 'top' ? location.pathname : '#' + id); if (a.classList.contains('skip')) { const t = document.getElementById(id); t.tabIndex = -1; t.focus({ preventScroll: true }) } })
// words that are off screen can still be reached with the Tab key
const links = $$('.pane a'); addEventListener('keydown', e => { if (e.key !== 'Tab' || flat() || !lenis && !calm) return; const f = document.activeElement, inPane = f?.closest?.('.pane'), last = f === $('#menu') || (!$('#list').hidden && $('#list').contains(f)); if (!inPane && !(last && !e.shiftKey && f === $('#menu') && $('#list').hidden)) return
  const i = inPane ? links.indexOf(f) + (e.shiftKey ? -1 : 1) : 0, a = links[i]; if (!a) return; e.preventDefault(); const b = all.find(b => b.pane.contains(a)); go(b.top + b.h / 2 - vh / 2, true); step(); a.focus({ preventScroll: true }) })
const list = $('#list'), mb = $('#menu'); function menu(open) { list.hidden = !open; mb.setAttribute('aria-expanded', open) }
mb.addEventListener('click', () => { menu(list.hidden); if (!list.hidden) $('a', list).focus() }); addEventListener('keydown', e => { if (e.key === 'Escape' && !list.hidden) { menu(false); mb.focus() } }); addEventListener('pointerdown', e => { if (!list.hidden && !list.contains(e.target) && !mb.contains(e.target)) menu(false) })

/* ---------- each frame ---------- */
const where = $('#where'), dots = $$('.dots a'), stops = dots.map(d => d.hash.slice(1)); let shown = '', lit = -1
function step() {
  if (!touch) eye = scrollY; const y = eye + vh / 2; let i = 0; while (i < places.length - 1 && y > places[i].bottom) i++; const p = places[i], reach = vh * REACH, out = y - (p.bottom - reach), into = p.top + reach - y; let a = p, b = null, mix = 0, kind = 0
  if (i < places.length - 1 && out > 0) { b = places[i + 1]; mix = out / (reach * 2); kind = JOIN[i] } else if (i > 0 && into > 0) { a = places[i - 1]; b = p; mix = 1 - into / (reach * 2); kind = JOIN[i - 1] }
  const at = beatAt(p, y), k = clamp(Math.round(at), 0, p.beats.length - 1), final = i === places.length - 1 && k === p.beats.length - 1
  for (const q of all) { const on = q.p === p && q.i === k && (Math.abs(at - k) < .30 || (final && at > k) || (i === 0 && k === 0 && at < .24)) && !(i === 0 && k === 0 && at > .16); if (on !== q.on) { q.on = on; q.pane.classList.toggle('on', on) } }
  if (shown !== p.name) where.textContent = shown = p.name; const d = final ? stops.length - 1 : i; if (d !== lit) { dots[lit]?.classList.remove('now'); dots[lit]?.removeAttribute('aria-current'); dots[lit = d].classList.add('now'); dots[d].setAttribute('aria-current', 'true'); tone?.(i) }
  return { a: a.key, ab: beatAt(a, y), b: b?.key, bb: b ? beatAt(b, y) : 0, mix: clamp(mix), kind, i }
}

/* ---------- sound: on from the start, one button to mute it ---------- */
// Browsers keep a page silent until the visitor clicks, taps or presses a key once; then it joins in where the film or page is.
let tone, au = null, woke = 0; const mute = $('#sound'), heard = () => !!au?.on && au.ctx.state === 'running', soundLib = import('./sound.js'); soundLib.catch(() => {})
async function sound(on) { const { space } = await soundLib; if (!au) { au = window.au = space(); tone = au.place; tone(Math.max(0, places.findIndex(p => p.name === shown))); au.ctx.onstatechange = () => mute.setAttribute('aria-pressed', heard()) } au.set(on); mute.setAttribute('aria-pressed', heard()) }
const wake = () => { if (au?.on && au.ctx.state !== 'running') { woke = performance.now(); au.ctx.resume() } }; for (const n of ['pointerdown', 'pointerup', 'keydown']) addEventListener(n, wake, { capture: true, passive: true })
mute.addEventListener('click', () => { if (performance.now() - woke > 700) sound(!heard()) }); document.addEventListener('visibilitychange', () => au?.hush(document.hidden))
document.addEventListener('pointerover', e => { if (e.pointerType === 'mouse' && e.target.closest?.('a, button') && !e.target.closest('a, button').contains(e.relatedTarget)) au?.tick() }); document.addEventListener('click', e => { if (e.target.closest?.('a, button')) au?.press() })
$('#copy').addEventListener('click', async e => { const b = e.currentTarget, t = b.textContent; try { await navigator.clipboard.writeText('saravananvarun6@gmail.com'); b.textContent = 'Copied' } catch { b.textContent = 'Press and hold it' } setTimeout(() => { b.textContent = 'Copy address' }, 1800) })
$$('.fin a, .fin button').forEach(n => { const hot = v => () => { if (window.space) space.hot = v; au?.portal(v ? 2.4 : 1) }; n.addEventListener('pointerenter', hot(1)); n.addEventListener('pointerleave', hot(0)); n.addEventListener('focus', hot(1)); n.addEventListener('blur', hot(0)) })

/* ---------- start ---------- */
measure(); step(); const ro = new ResizeObserver(measure); ro.observe(document.body); $$('.box').forEach(b => ro.observe(b)); addEventListener('resize', measure)
const plain = why => { root.classList.add('flat'); lenis?.destroy(); measure(); if (why) console.info('Showing the plain version:', why) }
if (!gl) plain('no graphics card for WebGL 2'); else (async () => {
  const { Engine } = await import('./space/engine.js'), e = new Engine($('#sky')); window.space = e; tell(); e.tooSlow = () => { e.tooSlow = null; if (!flat()) { close(); plain('this device is too slow for the 3D version') } }; document.fonts?.ready.then(measure); let queue = [], busy = false
  addEventListener('resize', () => e.size()); $('#sky').addEventListener('webglcontextlost', ev => { ev.preventDefault(); plain('the graphics card stopped') })
  sound(true).catch(() => {})
  if (location.hash.length > 1) go(targetOf(location.hash.slice(1)), true)
  // the opening film: plays when you arrive at the top of the page
  const o = $('#open'), title = $('.earth'); $$('i', title).forEach((n, i) => n.style.setProperty('--n', i)); let film = null
  const { scene, LENGTH } = await import('./space/opening.js'), close = () => { if (!film) return; const skipped = film.t < LENGTH - .4; film = null; e.force = null; o.classList.remove('busy'); au?.end(skipped); o.hidden = true; root.classList.remove('opening'); title.className = 'earth'; lenis?.start(); scrollTo(0, 0); eye = 0; step(); film = null; dawn = skipped ? -.1 : -.35; for (const n of ['depart', 'wormhole', 'earth']) e.drop(n) }
  let dawn = 9; const play = async () => { film = { t: 0, on: false, k: 0 }; o.hidden = false; root.classList.add('opening'); lenis?.stop(); go(0, true); e.dark = 0; const f = film; o.classList.add('busy'); await Promise.all([e.load('depart').wait, e.load('wormhole').wait]); const E = e.load('earth').wait; E.catch(() => {}); await Promise.race([E, new Promise(r => setTimeout(r, 5000))]); if (film !== f) return
    // two scenes at once is the heaviest moment: start a little softer on big screens, and draw each step once in the dark so nothing stutters later
    const px = e.W * e.H, soft = px > 1.2e6 ? Math.sqrt(1.2e6 / px) : 1; if (soft < 1) { e.q *= soft; e.size() } for (const t of e.ready('earth') ? [1, 4.5, 6, 9.6, 13] : [1, 4.5, 6]) e.frame(scene(t), t, .016); o.classList.remove('busy'); f.on = true; E.then(() => next()).catch(close) }
  $('#skip').addEventListener('click', close); addEventListener('keydown', ev => { if (film && ev.key === 'Escape') close() }); $('#again').addEventListener('click', () => { menu(false); play().catch(close) })
  const tick = dt => { if (film) { const f = film; if (f.on) { if (!(f.t > 8.6 && !e.ready('earth'))) f.t += Math.min(dt, .05); const t = f.t; e.force = scene(t); au?.film(t); f.k = Math.min(1, f.k + dt / 1.5); e.dark = f.k * clamp((LENGTH - .1 - t) / 1.1); title.classList.toggle('in', t > 11.3); title.classList.toggle('out', t > 14.7); if (t > LENGTH && e.ready('light')) close() } else { e.dark = 0; e.force = { a: 'light', ab: 0, b: null, mix: 0, kind: 0 } } } else if (dawn < 3) { dawn += Math.min(dt, .05); e.dark = clamp(dawn / .25); e.born = clamp((dawn - .35) / 1.9) } }
  const next = async () => { if (busy || film && !e.ready('earth')) return; busy = true; try { for (;;) { const i = step().i, n = [i, i + 1, i - 1, ...places.keys()].filter(k => places[k]).map(k => places[k].key).find(k => !e.ready(k)); if (!n) break; await e.load(n).wait; e.loaded = (e.loaded ?? 0) + 1; await new Promise(r => setTimeout(r, 120)) } } finally { busy = false } }
  if (!calm && !location.hash && scrollY < 40 && !/[?&]skip/.test(location.search)) play().catch(err => { console.error(err); close() }); else next().catch(err => { console.error(err); if (!e.ready(places[0].key)) plain('a file did not load') })
  let last = performance.now(); const t0 = last; const loop = now => { const dt = Math.min(.5, (now - last) / 1000); last = now; lenis?.raf(now); if (!flat()) { if (touch) { if (!film) settle(dt); const d = scrollY - eye; eye = Math.abs(d) > vh * 4 ? scrollY - Math.sign(d) * vh * 4 : Math.abs(d) < .3 ? scrollY : eye + d * (1 - Math.exp(-dt * 11)) } tick(dt); const s = step(); if (!e.ready(s.a) && s.b && e.ready(s.b)) { s.a = s.b; s.ab = s.bb; s.b = null; s.mix = 0 } e.last_ = s; if (au?.on) { const v = Math.abs(scrollY - (e.sy ?? scrollY)) / vh / Math.max(dt, .008); au.travel(s.b ? s.mix : 0, v / 3, s.kind); au.beat(dt); const L = e.places.light, n = s.a === 'light' && !film ? L?.fig?.hands ?? 0 : 0; if (n > (e.nh ?? 0)) au.hand(n - 1); e.nh = n; const as = s.a === 'light' && !film ? L?.ascii ?? 0 : 0; if (as < .85 && as > .2 && (e.as ?? 0) >= .85) au.burst(); e.as = as; const P = s.a === 'galaxy' && s.ab > .55; if (P !== e.pt) au.portal((e.pt = P) ? 1 : 0) } e.sy = scrollY; e.frame(e.force ?? s, (now - t0) / 1000 + 4, dt) } requestAnimationFrame(loop) }; requestAnimationFrame(loop)
})().catch(err => { console.error(err); plain('the 3D view failed') })
