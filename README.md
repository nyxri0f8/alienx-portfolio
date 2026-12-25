# AlienX portfolio

Varun S's portfolio as a journey through space, live at [nyx.fitti.in](https://nyx.fitti.in).
A film flies through space to the name, then scrolling passes the Milky Way, a nebula, a ringed planet, a black hole, a star nursery and a galaxy.

Everything on screen is made by code in this repo: the skies are painted by shaders, the figure is sculpted in Python, the sound is played live by the browser and the lettering is its own font. Built with Vite, three.js and Lenis.

## Run it

```
npm install
npm run dev        # http://localhost:5192   (add ?skip to miss the film)
npm run build      # makes dist/, which is the whole site
bash tools/live.sh "what changed"   # builds and puts it on nyx.fitti.in
```

## Where things are

| Place | What it does |
| --- | --- |
| `index.html`, `src/style.css` | All the words and the layout |
| `src/main.js` | Scrolling, menu, sound button, start of the film |
| `src/space/engine.js` | Drawing, and keeping it smooth: sharpness follows what the device can do |
| `src/space/places.js`, `opening.js`, `sky.js`, `figure.js` | The places, the film, the skies, the figure |
| `src/sound.js` | The sound |
| `bake/` | The makers: `sculpt.py` then `squeeze.py` (figure), `tools/bake.mjs` then `finish.py` (skies), `earth.py`, `font.py` |
| `tools/` | Checks: `audit.mjs` (nothing covers the words), `perf.mjs` (frames per second), `play.mjs` (film), `use.mjs` (menu, keyboard, sound), `safari.swift` (Safari engine, on a Mac) |

## Credits

The figure is a fan sculpture inspired by Alien X from *Ben 10*, a character of Cartoon Network. It was modelled from scratch here; no original model or logo files are used, and this site is not connected to Cartoon Network.
Earth colour, height and cloud maps are the NASA-based ones from the three.js examples. Fonts: Funnel Display and Funnel Sans (SIL Open Font License).
