// All sound is made here, live, with no audio files: a slow chord for each place, the air of each place,
// a rush when you travel between them, and the soundtrack of the opening film.
const CH = [   // one chord per place: low to high
  [55, 82.41, 110, 164.81, 246.94], [49, 73.42, 98, 146.83, 220], [51.91, 77.78, 103.83, 155.56, 233.08], [58.27, 87.31, 116.54, 174.61, 261.63],
  [36.71, 55, 73.42, 110, 174.61], [55, 82.41, 123.47, 164.81, 246.94], [65.41, 98, 130.81, 196, 293.66]]
// how each place breathes: [brightness, pad, air level, air pitch, rumble, sparkles per second]
const AIR = [[700, .9, .05, 520, .15, .25], [1100, .9, .07, 900, .05, .7], [1500, 1, .09, 1300, .03, .9], [800, .9, .08, 380, .22, .25], [420, .8, .11, 150, .75, .06], [1300, 1, .10, 700, .05, .6], [1200, 1, .05, 1600, .06, 1.1]]
const PENTA = [1, 9 / 8, 5 / 4, 3 / 2, 5 / 3, 2, 9 / 4, 5 / 2, 3]

export function space() {
  const c = new AudioContext(), T = () => c.currentTime, gain = (v, to) => { const g = c.createGain(); g.gain.value = v; if (to) g.connect(to); return g }
  const limit = c.createDynamicsCompressor(); limit.threshold.value = -14; limit.ratio.value = 8; limit.attack.value = .004; limit.release.value = .25; limit.connect(c.destination)
  const out = gain(0, limit), dry = gain(1, out), wet = gain(.55, out), hall = c.createConvolver(), send = gain(1, hall); hall.connect(wet)
  { const n = c.sampleRate * 4.5 | 0, b = c.createBuffer(2, n, c.sampleRate); for (let k = 0; k < 2; k++) { const d = b.getChannelData(k); let l = 0; for (let i = 0; i < n; i++) { const t = i / n, a = .55 - .47 * t; l += a * ((Math.random() * 2 - 1) - l); d[i] = l * Math.pow(1 - t, 3.2) * (i < 900 ? i / 900 : 1) } } hall.buffer = b }
  const noise = c.createBuffer(2, c.sampleRate * 5, c.sampleRate); for (let k = 0; k < 2; k++) { const d = noise.getChannelData(k); let a = 0, b = 0; for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; a = a * .97 + w * .03; b = b * .6 + w * .4; d[i] = a * 2.6 + b * .34 } const f = 4000; for (let i = 0; i < f; i++) { const q = i / f; d[i] = d[i] * q + d[d.length - f + i] * (1 - q) } }
  const hiss = () => { const s = c.createBufferSource(); s.buffer = noise; s.loop = true; s.loopEnd = 5 - 4000 / c.sampleRate; s.start(0, Math.random() * 4); return s }
  const filt = (type, f, q = .7) => { const n = c.createBiquadFilter(); n.type = type; n.frequency.value = f; n.Q.value = q; return n }, to = (p, v, k = .3) => p.setTargetAtTime(v, T(), k)
  const pan = v => { const p = c.createStereoPanner(); p.pan.value = v; return p }

  /* the chord */
  const padG = gain(.9), padF = filt('lowpass', 700, .4); padF.connect(padG); padG.connect(dry); padG.connect(send)
  const V = CH[0].map((f, i) => [-1, 0, 1].map(d => { const o = c.createOscillator(), g = gain(.060 / (1 + i * .45)), l = c.createOscillator(), lg = gain(.022 / (1 + i * .4)), p = pan(d * .55); o.type = i < 2 ? 'triangle' : d ? 'sawtooth' : 'sine'; if (i >= 2 && d) { g.gain.value *= .34; lg.gain.value *= .34 } o.frequency.value = f; o.detune.value = d * 7 + i; l.frequency.value = .035 + i * .021 + (d + 1) * .013; l.connect(lg).connect(g.gain); o.connect(g).connect(p).connect(padF); o.start(); l.start(); return o }))
  /* air, rumble, and the rush between places */
  const airF = filt('bandpass', 500, .5), airG = gain(.05), airL = c.createOscillator(), airLG = gain(120); airL.frequency.value = .07; airL.connect(airLG).connect(airF.frequency); airL.start(); hiss().connect(airF).connect(airG); airG.connect(dry); airG.connect(send)
  const subG = gain(.04, dry), sub = c.createOscillator(), subL = c.createOscillator(), subLG = gain(5); sub.frequency.value = 38; subL.frequency.value = .11; subL.connect(subLG).connect(sub.frequency); sub.connect(subG); sub.start(); subL.start()
  const rushF = filt('bandpass', 300, .8), rushG = gain(0); hiss().connect(rushF).connect(rushG); rushG.connect(dry); rushG.connect(gain(.6, send))
  /* the wormhole: two bands of noise that swirl round the head, over a deep engine */
  const wormG = gain(0); wormG.connect(dry); wormG.connect(gain(.35, send))
  const wormF = [-1, 1].map(d => { const f = filt('bandpass', 600, 2.2), p = pan(0), l = c.createOscillator(), lg = gain(.85 * d), m = c.createOscillator(), mg = gain(420); l.frequency.value = .43; l.connect(lg).connect(p.pan); m.frequency.value = .9 + d * .21; m.connect(mg).connect(f.frequency); l.start(); m.start(); hiss().connect(f).connect(p).connect(wormG); return f })
  const engF = filt('lowpass', 220, 3); [41.2, 41.7, 61.9].forEach(f => { const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.connect(gain(.20, engF)); o.start() }); engF.connect(wormG)

  /* single sounds */
  const env = (n, a, h, r, v, t) => { const g = n.gain; g.setValueAtTime(0, t); g.linearRampToValueAtTime(v, t + a); g.setValueAtTime(v, t + a + h); g.exponentialRampToValueAtTime(.0004, t + a + h + r); g.setValueAtTime(0, t + a + h + r + .01); return t + a + h + r + .05 }
  const tone = (f, { a = .005, h = 0, r = 1, v = .2, type = 'sine', slide = 0, p = 0, rev = 1, d = 0, cut = 0 } = {}) => { if (c.state !== 'running') return; const t = T() + d, o = c.createOscillator(), g = gain(0), q = pan(p); o.type = type; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + a + h + r); const e = env(g, a, h, r, v, t); let n = o; if (cut) { const k = filt('lowpass', cut, 1); o.connect(k); n = k } n.connect(g).connect(q); q.connect(dry); q.connect(gain(rev, send)); o.start(t); o.stop(e) }
  const puff = (f, f2, { a = .01, h = 0, r = .6, v = .4, q = .9, p = 0, rev = .6, type = 'bandpass', d = 0 } = {}) => { if (c.state !== 'running') return; const t = T() + d, s = hiss(), k = filt(type, f, q), g = gain(0), l = pan(p); k.frequency.setValueAtTime(f, t); k.frequency.exponentialRampToValueAtTime(f2, t + a + h + r); const e = env(g, a, h, r, v, t); s.connect(k).connect(g).connect(l); l.connect(dry); l.connect(gain(rev, send)); s.stop(e) }
  const boom = (v = 1) => { tone(96, { slide: 27, r: 2.6, v: .85 * v, rev: .5 }); tone(52, { slide: 31, a: .01, r: 3.4, v: .45 * v, type: 'triangle', rev: .7 }); puff(1800, 90, { r: 1.7, v: .55 * v, type: 'lowpass', rev: .9 }) }
  const spark = (v, f0) => tone(f0 * PENTA[Math.random() * PENTA.length | 0], { r: 1.6 + Math.random(), v: .022 * v, p: Math.random() * 1.6 - .8, rev: 1.6 })
  const chord = (F, o = {}) => F.forEach((f, i) => [-6, 6].forEach(d => tone(f * (1 + d * .0006), { a: 1.6, h: 1.4, r: 3.8, v: .05 / (1 + i * .2), type: 'sawtooth', cut: 1500, p: d / 9, rev: 1.2, ...o })))
  const letters = (n, f, gap, v = .03, d = 0) => { for (let i = 0; i < n; i++) tone(f + Math.random() * 900, { d: d + i * gap, a: .002, r: .05, v, type: 'square', cut: 3000, p: Math.random() * 1.5 - .75, rev: .6 }) }

  let on = false, at = 0, wild = false, last = 0, was = 0, cue = 0, mood = AIR[0]
  const settle = (k = 1.6) => { to(padF.frequency, mood[0], k); to(padG.gain, mood[1], k); to(airG.gain, mood[2], k); to(airF.frequency, mood[3], k); to(subG.gain, mood[4] * .30, k) }
  const place = i => { at = i; mood = AIR[Math.min(i, AIR.length - 1)]; const f = CH[Math.min(i, CH.length - 1)]; V.forEach((p, k) => p.forEach(o => to(o.frequency, f[k], 1.1))); if (!wild) settle() }
  /* what happens when in the opening, in seconds */
  const CUES = [
    [.05, () => { to(padF.frequency, 520, 1); to(padG.gain, .9, .8); to(airG.gain, .05, 1); chord([110, 164.81, 220], { v: .022, a: 2.4, h: 1.2 }) }],
    [1.5, () => puff(160, 2600, { a: 2.7, r: .5, v: .5, q: 1.4, rev: .8 })], [1.9, () => tone(60, { slide: 340, a: 2.2, r: .5, v: .16, type: 'sawtooth', cut: 900, rev: .8 })],
    [3.7, () => { boom(.75); to(wormG.gain, .45, .5) }], [5.0, () => { to(wormG.gain, .85, .4); to(padG.gain, .35, .5); boom(.5) }],
    ...[5.7, 6.5, 7.2, 7.8, 8.3].map((t, i) => [t, () => puff(900 + i * 160, 170, { a: .22, r: .55, v: .55, q: 2.4, p: i % 2 ? .8 : -.8, rev: .5 })]),
    [8.0, () => { puff(300, 5200, { a: 1.35, r: .25, v: .55, q: 1, rev: .7 }); wormF.forEach(f => to(f.frequency, 1700, .5)) }],
    [9.45, () => { boom(1); to(wormG.gain, 0, .22); to(padG.gain, .25, .2); tone(2093, { a: .01, r: 4, v: .035, rev: 2 }) }],
    [10.2, () => { chord([65.41, 98, 130.81, 196, 261.63, 329.63]); to(padG.gain, .7, 1.5) }],
    [11.35, () => { tone(65.41, { slide: 58, a: .02, h: .3, r: 2.6, v: .42, type: 'sawtooth', cut: 420 }); tone(98, { a: .02, h: .3, r: 2.4, v: .22, type: 'sawtooth', cut: 620 }); letters(12, 1300, .07) }],
    [14.7, () => { puff(2200, 120, { a: .8, r: 1.7, v: .3, q: .8, rev: .9 }); to(padG.gain, .3, .8) }]].sort((a, b) => a[0] - b[0])
  return {
    ctx: c, limit, get on() { return on }, place,
    set(v) { on = v; if (v) c.resume(); out.gain.cancelScheduledValues(T()); to(out.gain, v ? .72 : 0, v ? .5 : .12); if (!v) setTimeout(() => { if (!on) c.suspend() }, 700) },
    hush(h) { if (on) h ? c.suspend() : c.resume() },
    /* the opening: called every frame with its clock */
    film(t) { if (t < last - .5) cue = 0; last = t; wild = true; while (cue < CUES.length && t >= CUES[cue][0]) { const [w, f] = CUES[cue++]; if (on && t - w < .4) f() } },
    end(skipped) { cue = last = 0; if (!wild) return; wild = false; to(wormG.gain, 0, .15); wormF.forEach(f => to(f.frequency, 600, .5)); place(at); if (on) { boom(skipped ? .35 : .7); letters(10, 600, .13, .03, .3) } },
    /* travelling: how deep in a change of place, how fast the page moves, and the kind of change */
    travel(mix, speed, kind) { if (!on || wild) return; const k = Math.sin(Math.min(1, Math.max(0, mix)) * Math.PI), s = Math.min(1, speed); to(rushG.gain, k * (.06 + s * .6), .12); to(rushF.frequency, 180 + k * (kind === 3 ? 2400 : kind === 1 ? 500 : 1200) + s * 500, .1); if ((mix > .5) !== (was > .5) && mix > .05 && mix < .95) kind === 2 || kind === 1 ? boom(.5) : tone(110, { slide: 48, r: 1.1, v: .22, rev: .8 }); was = mix },
    /* a pair of hands comes out of the dark */
    hand(i) { if (on) { tone(150 + i * 14, { slide: 52, r: .55, v: .38, rev: .5 }); tone(CH[0][3] * PENTA[i * 2 % 9], { a: .01, r: 2.4, v: .06, rev: 1.6 }); puff(700 + i * 200, 260, { r: .3, v: .22, rev: .5 }) } },
    burst() { if (on) letters(14, 500, .035) }, tick() { if (on) tone(1560, { a: .002, r: .05, v: .035, rev: .3 }) }, press() { if (on) tone(520, { slide: 780, r: .16, v: .09, rev: .6 }) },
    portal(v) { if (on && !wild) to(wormG.gain, v * .16, .5) },
    beat(dt) { if (on && !wild && Math.random() < dt * mood[5]) spark(at === 6 ? 1.2 : 1, at === 4 ? 330 : 880) },
  }
}
