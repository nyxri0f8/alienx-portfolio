"""The site's own sci-fi lettering: straight bars, cut corners, thin joints. python bake/font.py [proof.png]
Every letter is a few lines on a grid. Bars are thick, a cut corner is thin, open ends lose one corner."""
import math, sys
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.ttGlyphPen import TTGlyphPen

T, C, K = 106, 180, 42      # bar, corner cut, cut at an open end
h = T / 2; CAP, X = 700, 520
def rot(p, q): return p[0] * q[1] - p[1] * q[0]

class G:
    def __init__(s, w): s.w = w; s.p = []
    def poly(s, pts):
        a = sum(rot(pts[i - 1], pts[i]) for i in range(len(pts)))
        s.p.append([(round(x), round(y)) for x, y in (pts if a < 0 else pts[::-1])]); return s
    def line(s, *P, closed=False, sq=(), cut=(1, 1)):
        """P: centres of the bars. sq: numbers of the corners that stay square. cut: which open ends lose a corner (1 left side, -1 right side, 0 none)"""
        n = len(P); seg = n if closed else n - 1; ends = {}
        def d(i): a, b = P[i % n], P[(i + 1) % n]; l = math.hypot(b[0] - a[0], b[1] - a[1]); return ((b[0] - a[0]) / l, (b[1] - a[1]) / l)
        for i in range(n):
            if not closed and i in (0, n - 1): continue
            u, v = d(i - 1), d(i); p = P[i]
            if abs(u[0] * v[0] + u[1] * v[1]) > .1: continue
            o = (p[0] + h * u[0] - h * v[0], p[1] + h * u[1] - h * v[1])          # outer corner
            if i in sq: ends[i] = h; s.poly([o, (o[0] - T * u[0], o[1] - T * u[1]), (o[0] - T * u[0] + T * v[0], o[1] - T * u[1] + T * v[1]), (o[0] + T * v[0], o[1] + T * v[1])]); continue
            q = lambda a, b: (o[0] - a * u[0] + b * v[0], o[1] - a * u[1] + b * v[1]); s.poly([q(C, 0), q(0, C), q(T, C), q(T, T), q(C, T)]); ends[i] = C - h
        for i in range(seg):
            a, b, u = P[i], P[(i + 1) % n], d(i); m = (-u[1], u[0]); e0 = ends.get(i, 0); e1 = ends.get((i + 1) % n, 0)
            e0 -= 3 * (e0 > 0); e1 -= 3 * (e1 > 0); a = (a[0] + u[0] * e0, a[1] + u[1] * e0); b = (b[0] - u[0] * e1, b[1] - u[1] * e1)
            f = lambda p, along, side: (p[0] + u[0] * along + m[0] * side, p[1] + u[1] * along + m[1] * side)
            c0 = cut[0] if not closed and i == 0 else 0; c1 = cut[1] if not closed and i == seg - 1 else 0
            s.poly(([f(a, K, h), f(a, 0, h - K)] if c0 == 1 else [f(a, 0, h)]) + ([f(a, 0, -h + K), f(a, K, -h)] if c0 == -1 else [f(a, 0, -h)]) + ([f(b, -K, -h), f(b, 0, -h + K)] if c1 == -1 else [f(b, 0, -h)]) + ([f(b, 0, h - K), f(b, -K, h)] if c1 == 1 else [f(b, 0, h)]))
        return s
    def slant(s, a, b, t=None):
        """a leaning bar with level ends"""
        t = t or T * 1.12; return s.poly([(a[0] - t / 2, a[1]), (a[0] + t / 2, a[1]), (b[0] + t / 2, b[1]), (b[0] - t / 2, b[1])])
    def dot(s, x, y): return s.poly([(x - h, y), (x + h - K, y), (x + h, y + K), (x + h, y + T), (x - h + K, y + T), (x - h, y + T - K)])

L, W = 60 + h, 720; R = W - 60 - h; t, b, m = CAP - h, h, CAP / 2; M = W / 2; xt, xm = X - h, X / 2; w = 640; r = w - 60 - h
F = {}
def g(ch, wd=W): F[ch] = G(wd); return F[ch]
g('A').line((L, 0), (L, t), (R, t), (R, 0)).line((L, m - 40), (R, m - 40), cut=(0, 0))
g('B').line((L, b), (L, t), (R - 30, t), (R - 30, m), (L, m), cut=(0, 0), sq=(1,)).line((L, m), (R, m), (R, b), (L, b), cut=(0, 0)).line((L, 0), (L, CAP), cut=(0, 0))
g('C').line((R + h, t), (L, t), (L, b), (R + h, b))
g('D').line((L, b), (L, t), (R, t), (R, b), closed=True, sq=(0, 1))
g('E').line((R + h, t), (L, t), (L, b), (R + h, b)).line((L, m), (R - 20, m), cut=(0, 1))
g('F').line((R + h, t), (L, t), (L, 0)).line((L, m - 20), (R - 20, m - 20), cut=(0, 1))
g('G').line((R + h, t), (L, t), (L, b), (R, b), (R, m), (M - 10, m), sq=(4,))
g('H').line((L, CAP), (L, 0)).line((R, CAP), (R, 0)).line((L, m), (R, m), cut=(0, 0))
g('I', 224).line((112, CAP), (112, 0))
g('J').line((R, CAP), (R, b), (L, b), (L, 210))
g('K').line((L, CAP), (L, 0)).line((L, m), (M - 20, m), cut=(0, 0)).slant((M - 20, m - h), (R + 4, CAP)).slant((M - 20, m + h), (R + 4, 0))
g('L').line((L, CAP), (L, b), (R + h, b))
g('M', 960).line((L, 0), (L, t), (480, t), (480, 60)).line((480, t), (960 - L, t), (960 - L, 0), cut=(0, 1))
g('N').line((L, 0), (L, t), (R, t), (R, 0), sq=(1,))
g('O').line((L, b), (L, t), (R, t), (R, b), closed=True)
g('P').line((L, 0), (L, t), (R, t), (R, m - 40), (L, m - 40), cut=(1, 0))
g('Q').line((L, b), (L, t), (R, t), (R, b), closed=True).slant((M + 40, 190), (R + 20, -60))
g('R').line((L, 0), (L, t), (R, t), (R, m - 20), (L, m - 20), cut=(1, 0)).slant((M + 10, m), (R + 4, 0))
g('S').line((R + h, t), (L, t), (L, m), (R, m), (R, b), (L - h, b))
g('T').line((40, t), (W - 40, t)).line((M, t), (M, 0), cut=(0, 1))
g('U').line((L, CAP), (L, b), (R, b), (R, CAP))
g('V').line((L, CAP), (L, 330), cut=(1, 0)).line((R, CAP), (R, 330), cut=(-1, 0)).slant((L, 330), (M - 18, 0), T).slant((R, 330), (M + 18, 0), T)
g('W', 960).line((L, CAP), (L, b), (480, b), (480, 560)).line((480, b), (960 - L, b), (960 - L, CAP), cut=(0, 1))
g('X').slant((L, CAP), (R, 0)).slant((R, CAP), (L, 0))
g('Y').line((L, CAP), (L, m), (R, m), (R, CAP)).line((M, m), (M, 0), cut=(0, 1))
g('Z').line((L - h, t), (R + h, t), cut=(1, 0)).line((L - h, b), (R + h, b), cut=(0, 1)).slant((R - 6, t), (L + 6, b))
g('0').line((L, b), (L, t), (R, t), (R, b), closed=True)
g('1', 380).line((50, t), (268, t), (268, 0), sq=(1,))
g('2').line((L - h, t), (R, t), (R, m), (L, m), (L, b), (R + h, b))
g('3').line((L - h, t), (R, t), (R, b), (L - h, b)).line((L + 60, m), (R, m), cut=(1, 0))
g('4').line((L, CAP), (L, m - 60), (R + h, m - 60), cut=(1, 1)).line((R - 40, CAP), (R - 40, 0))
g('5').line((R + h, t), (L, t), (L, m), (R, m), (R, b), (L - h, b), sq=(1,))
g('6').line((R + h - 20, t), (L, t), (L, b), (R, b), (R, m), (L, m), cut=(1, 0))
g('7').line((L - h, t), (R, t), (R, m + 40), cut=(1, 0)).slant((R, m + 42), (M - 30, 0), T)
g('8').line((L, b), (L, t), (R, t), (R, b), closed=True).line((L, m), (R, m), cut=(0, 0))
g('9').line((L + 20 - h, b), (R, b), (R, t), (L, t), (L, m), (R, m), cut=(1, 0))
g('a', w).line((L - 10, xt), (r, xt), (r, 0)).line((r, xm + 20), (L, xm + 20), (L, b), (r, b), cut=(0, 0))
g('b', w).line((L, CAP), (L, b), (r, b), (r, xt), (L, xt), cut=(1, 0), sq=(1,))
g('c', w - 30).line((r - 30 + h, xt), (L, xt), (L, b), (r - 30 + h, b))
g('d', w).line((r, CAP), (r, b), (L, b), (L, xt), (r, xt), cut=(1, 0), sq=(1,))
g('e', w).line((r + h - 10, b), (L, b), (L, xt), (r, xt), (r, xm), (L, xm), cut=(1, 0))
g('f', 450).line((430, t), (170, t), (170, 0)).line((40, xt), (380, xt))
g('g', w).line((L, -190 + h), (r, -190 + h), (r, xt), (L, xt), (L, b), (r, b), cut=(1, 0), sq=(2,))
g('h', w).line((L, CAP), (L, 0)).line((L, xt), (r, xt), (r, 0), cut=(0, 1))
g('i', 224).line((112, X), (112, 0)).dot(112, CAP - T + 24)
g('j', 260).line((148, X), (148, -190 + h), (0, -190 + h)).dot(148, CAP - T + 24)
g('k', w).line((L, CAP), (L, 0)).line((L, xm), (M - 40, xm), cut=(0, 0)).slant((M - 40, xm - h), (r, X)).slant((M - 40, xm + h), (r, 0))
g('l', 310).line((112, CAP), (112, b), (300, b))
g('m', 920).line((L, X), (L, 0)).line((L, xt), (460, xt), (460, 0), cut=(0, 1)).line((460, xt), (920 - L, xt), (920 - L, 0), cut=(0, 1))
g('n', w).line((L, 0), (L, xt), (r, xt), (r, 0), sq=(1,))
g('o', w).line((L, b), (L, xt), (r, xt), (r, b), closed=True)
g('p', w).line((L, -190), (L, xt), (r, xt), (r, b), (L, b), cut=(1, 0), sq=(1,))
g('q', w).line((r, -190), (r, xt), (L, xt), (L, b), (r, b), cut=(1, 0), sq=(1,))
g('r', 480).line((L, 0), (L, xt), (455, xt), cut=(1, 1))
g('s', w - 20).line((r - 20 + h, xt), (L, xt), (L, xm), (r - 20, xm), (r - 20, b), (L - h, b))
g('t', 480).line((170, CAP - 40), (170, b), (450, b)).line((40, xt), (410, xt))
g('u', w).line((L, X), (L, b), (r, b), (r, X), sq=(2,)).line((r, 100), (r, 0), cut=(0, 1))
g('v', w).line((L, X), (L, 260), cut=(1, 0)).line((r, X), (r, 260), cut=(-1, 0)).slant((L, 260), (w / 2 - 18, 0), T).slant((r, 260), (w / 2 + 18, 0), T)
g('w', 920).line((L, X), (L, b), (460, b), (460, 420)).line((460, b), (920 - L, b), (920 - L, X), cut=(0, 1))
g('x', w).slant((L, X), (r, 0)).slant((r, X), (L, 0))
g('y', w).line((L, X), (L, b), (r, b), cut=(1, 0)).line((r, X), (r, -190 + h), (L, -190 + h))
g('z', w).line((L - h, xt), (r + h, xt), cut=(1, 0)).line((L - h, b), (r + h, b), cut=(0, 1)).slant((r - 6, xt), (L + 6, b))
g('.', 224).dot(112, 0); g(',', 224).dot(112, 0).slant((112, 20), (72, -120), 60); g(':', 224).dot(112, 0).dot(112, X - T); g('’', 200).slant((110, CAP), (80, CAP - 190), 84); g("'", 200).slant((110, CAP), (80, CAP - 190), 84)
g('-', 420).line((50, m - 20), (370, m - 20)); g('–', 640).line((50, m - 20), (590, m - 20)); g('/', 440).slant((370, CAP), (70, 0), T); g('+', 520).line((50, m - 20), (470, m - 20)).line((260, m + 190), (260, m - 230)); g(' ', 250)
g('?').line((L - h, t), (R, t), (R, m), (M, m), (M, 190), cut=(1, 0)).dot(M, 0); g('!', 224).line((112, CAP), (112, 190)).dot(112, 0); g('~').line((L, m - 60), (L, m + 40), (M, m + 40), (M, m - 60), (R, m - 60), (R, m + 40)); g('·', 224).dot(112, m - h)

names = {c: 'uni%04X' % ord(c) for c in F}; order = ['.notdef'] + [names[c] for c in F]; glyphs, met = {}, {}
def draw(G_):
    pen = TTGlyphPen(None)
    for p in (G_.p if G_ else []):
        pen.moveTo(p[0]); [pen.lineTo(q) for q in p[1:]]; pen.closePath()
    return pen.glyph()
glyphs['.notdef'] = draw(G(400).line((90, 50), (90, 650), (310, 650), (310, 50), closed=True)); met['.notdef'] = (400, 0)
for c, G_ in F.items(): glyphs[names[c]] = draw(G_); met[names[c]] = (G_.w, min((x for p in G_.p for x, _ in p), default=0))
fb = FontBuilder(1000, isTTF=True); fb.setupGlyphOrder(order); fb.setupCharacterMap({ord(c): n for c, n in names.items()}); fb.setupGlyf(glyphs); fb.setupHorizontalMetrics(met); fb.setupHorizontalHeader(ascent=820, descent=-220)
fb.setupNameTable({'familyName': 'Portal', 'styleName': 'Regular'}); fb.setupOS2(sTypoAscender=820, sTypoDescender=-220, usWinAscent=820, usWinDescent=220, sxHeight=X, sCapHeight=CAP); fb.setupPost()
for gl in fb.font['glyf'].glyphs.values():
    if gl.numberOfContours > 0: gl.flags[0] |= 0x40    # the parts overlap on purpose
import os; os.makedirs('public/type', exist_ok=True); fb.font.save('bake/tmp/portal.ttf'); fb.font.flavor = 'woff2'; fb.font.save('public/type/portal.woff2'); print(len(F), 'letters', os.path.getsize('public/type/portal.woff2'), 'bytes')
if len(sys.argv) > 1:
    from PIL import Image, ImageDraw, ImageFont
    im = Image.new('RGB', (1500, 1150), '#07080a'); d = ImageDraw.Draw(im); f = lambda s: ImageFont.truetype('bake/tmp/portal.ttf', s)
    for i, (s, tx) in enumerate([(150, 'VARUN S'), (150, 'The Earth-404.'), (74, 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'[:21]), (74, 'VWXYZ 0123456789 ?!/+'), (74, 'abcdefghijklmnopqrstuvw'), (74, 'xyz  Worlds I have built'), (74, 'One mind, many universes.'), (40, 'The machines behind the work. Open a portal, say hello.')]): d.text((40, 20 + sum([180, 180, 120, 120, 120, 120, 120, 80][:i])), tx, font=f(s), fill='#e3e4da')
    im.save(sys.argv[1])
