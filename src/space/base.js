// Small shared things: random numbers, shared clock, shader snippets, texture loading.
import * as THREE from 'three'
export const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
export const small = Math.min(innerWidth, innerHeight) < 600
// only machines short of memory or cores get the lighter model
export const lite = (navigator.deviceMemory ?? 8) <= 3 || (navigator.hardwareConcurrency ?? 8) <= 3
// the graphics card: its name decides how sharp to start. drawing without one is far too slow, those get the plain page (?3d in the address forces 3D)
export const gpu = (() => { try { const g = document.createElement('canvas').getContext('webgl2'); if (!g) return ''; const x = g.getExtension('WEBGL_debug_renderer_info'), n = x ? g.getParameter(x.UNMASKED_RENDERER_WEBGL) : 'unknown'; g.getExtension('WEBGL_lose_context')?.loseContext(); return n || 'unknown' } catch { return '' } })()
export const gl = !!gpu && (!/swiftshader|llvmpipe|softpipe|basic render/i.test(gpu) || /[?&]3d/.test(location.search))
export const strong = !small && /RTX|GTX|RX \d|\bArc\b|Apple (M\d|GPU)|Quadro/i.test(gpu)
// which set of sky pictures: small screens, normal, or the large set for 2.5K and 4K screens
const wide = Math.max(innerWidth, innerHeight) * devicePixelRatio
export const tier = small || lite ? '-s' : strong && wide > 2300 && (navigator.deviceMemory ?? 8) >= 8 ? '-l' : ''
export const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z)
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x))
export const ss = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t) }
export const mix = (a, b, k) => a + (b - a) * k
export const rand = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 }
export const uTime = { value: 0 }
export const uni = o => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, v && typeof v === 'object' && 'value' in v && Object.keys(v).length === 1 ? v : { value: v }]))
export const HASH = /* glsl */`
float h11(float p){ p=fract(p*.1031); p*=p+33.33; return fract(p*(p+p)); }
float h21(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
vec3 h33(vec3 p){ p=fract(p*vec3(.1031,.1030,.0973)); p+=dot(p,p.yxz+33.33); return fract((p.xxy+p.yxx)*p.zyx); }
vec4 h34(vec3 p){ vec4 q=fract(vec4(p.xyzx)*vec4(.1031,.1030,.0973,.1099)); q+=dot(q,q.wzxy+33.33); return fract((q.xxyz+q.yzzw)*q.zywx); }`
/* the picture made of characters: which cells are still characters. warmth left by the mouse opens them to the real scene */
export const shared = { uAscii: { value: 0 }, uCell: { value: new THREE.Vector2(9, 15) }, uPx: { value: new THREE.Vector2(1, 1) }, uHeat: { value: null } }
export const GLYPH = /* glsl */`
uniform sampler2D uHeat; uniform vec2 uCell,uPx; uniform float uAscii;
float glyph(){ if(uAscii<=0.) return 0.; vec2 id=floor(gl_FragCoord.xy/uCell); float h=h21(id); float k=step(h*.35+(1.-id.y*uCell.y/uPx.y)*.55,uAscii*1.02); float w=texture2D(uHeat,(id+.5)*uCell/uPx).r; return k*(1.-step(.16+.5*h21(id+17.),w)); }`
export const mat = (vs, fs, u = {}, o = {}) => new THREE.ShaderMaterial({ vertexShader: vs, fragmentShader: fs, uniforms: { uTime, ...uni(u) }, ...o })
/* __V__ is made from the files themselves (vite.config.js), so browsers may keep them for good */
const at = url => `${url}?v=${__V__}`
const files = {}
export const grab = url => files[url] ??= fetch(at(url)).then(r => { if (!r.ok) throw new Error(url + ' ' + r.status); return r })
const pics = {}
const plain = url => new THREE.TextureLoader().loadAsync(url).then(async t => { await t.image.decode?.().catch(() => {}); return t })
const load = url => !navigator.userAgentData ? plain(url) : fetch(url).then(r => { if (!r.ok) throw new Error(url + ' ' + r.status); return r.blob() }).then(b => createImageBitmap(b, { imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none' })).then(i => { const t = new THREE.Texture(i); t.flipY = false; t.needsUpdate = true; t.onUpdate = () => { i.close(); t.onUpdate = null }; return t }).catch(() => plain(url))
export const picture = (url, o = {}) => pics[url] ??= load(at(url)).then(t => { t.colorSpace = THREE.NoColorSpace; t.generateMipmaps = true; t.minFilter = o.mips ? THREE.LinearMipmapLinearFilter : THREE.LinearMipmapNearestFilter; /* smaller copies: far quicker to read when drawn small, and no shimmer */ if (o.mips) t.anisotropy = 4; if (o.wrap) t.wrapS = t.wrapT = THREE.RepeatWrapping; return t })
