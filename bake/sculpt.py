"""The star-filled figure: one smooth skin sculpted from distance functions, thinned in Blender, with blended bone weights.
Rest pose: arms straight out, palms forward, facing +Z, metres. Run: python bake/sculpt.py [body|arm]"""
import numpy as np, os, sys, json, subprocess, tempfile
from concurrent.futures import ProcessPoolExecutor
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(HERE, 'out'); BLENDER = 'C:/Program Files/Blender Foundation/Blender 5.3/blender.exe'
F4 = np.float32; mx = np.maximum; mn = np.minimum
L = lambda *v: np.sqrt(sum(a * a for a in v))
def ell(p, c, r):
    q = [p[i] - c[i] for i in range(3)]; a = L(*[q[i] / r[i] for i in range(3)]); b = L(*[q[i] / r[i] ** 2 for i in range(3)]); return a * (a - 1) / mx(b, 1e-5)
def mus(p, a, b, r0, r1, bulge=0., peak=.45, flat=None):
    """a muscle: a rod whose thickness swells in the middle; flat=(axis, amount) squashes it along one axis"""
    d = [b[i] - a[i] for i in range(3)]; v = [p[i] - a[i] for i in range(3)]; h = np.clip(sum(v[i] * d[i] for i in range(3)) / (sum(k * k for k in d) + 1e-9), 0, 1); v = [v[i] - d[i] * h for i in range(3)]
    if flat: v[flat[0]] = v[flat[0]] / flat[1]
    g = -np.log(2) / np.log(peak); r = r0 + (r1 - r0) * h + bulge * np.sin(np.pi * h ** g) ** 1.4; k = flat[1] if flat else 1; return (L(*v) - r) * (.5 + .5 * k)
def su(a, b, k): h = np.clip(.5 + .5 * (b - a) / k, 0, 1); return b * (1 - h) + a * h - k * h * (1 - h)
def smx(a, b, k): return -su(-a, -b, k)
def chain(p, pts, k=0.):
    d = None
    for (a, ra), (b, rb) in zip(pts[:-1], pts[1:]): e = mus(p, a, b, ra, rb); d = e if d is None else (mn(d, e) if not k else su(d, e, k))
    return d

def curve(p, pts, rad, n=12, k=0.):   # a smooth bent, tapering rod through the given points
    P = np.array(pts, float); t = np.linspace(0, len(P) - 1, n); out = []
    for u in t:
        i = min(int(u), len(P) - 2); f = u - i; a, b, c, d = P[max(i - 1, 0)], P[i], P[i + 1], P[min(i + 2, len(P) - 1)]
        out.append((tuple(.5 * (2 * b + (c - a) * f + (2 * a - 5 * b + 4 * c - d) * f * f + (3 * b - a - 3 * c + d) * f ** 3)), float(np.interp(u, range(len(rad)), rad))))
    return chain(p, out, k)

# ------------------------------------------------------------------ skeleton (left side, x > 0)
AY = 1.545; SH = .035; HS = 1.17; WR = .752   # shoulder pushed out, hands enlarged about the wrist
FING0 = {  # knuckle, middle joint, tip, thickness: strong, blunt fingers
    'thumb': [(.782, AY + .026, .010), (.822, AY + .064, .024), (.866, AY + .092, .026), .0168],
    'index': [(.852, AY + .033, .000), (.905, AY + .046, .004), (.960, AY + .056, .004), .0138],
    'mid':   [(.860, AY + .010, .000), (.917, AY + .013, .004), (.976, AY + .015, .003), .0142],
    'ring':  [(.854, AY - .014, .000), (.907, AY - .021, .004), (.962, AY - .029, .004), .0136],
    'pinky': [(.842, AY - .036, .000), (.884, AY - .052, .004), (.926, AY - .068, .006), .0118],
}
_o = lambda v: (WR + (v[0] - WR) * HS + SH, AY + (v[1] - AY) * HS, v[2] * HS)
FING = {k: [_o(a), _o(b), _o(c), t * HS] for k, (a, b, c, t) in FING0.items()}
SIDE = [('clav', 2, (.03, 1.54, -.005)), ('arm', 5, (.192 + SH, AY, -.010)), ('fore', 6, (.490 + SH, AY, -.012)), ('hand', 7, (.765 + SH, AY, -.002))]
BONES = [('hips', -1, (0, 1.0, 0)), ('spine', 0, (0, 1.13, 0)), ('chest', 1, (0, 1.28, 0)), ('neck', 2, (0, 1.60, -.015)), ('head', 3, (0, 1.70, -.008))]
LEFT = 5; BONES += [(n + 'L', p, v) for n, p, v in SIDE]
for f, (a, b, c, r) in FING.items(): i = len(BONES); BONES += [(f + 'AL', LEFT + 3, a), (f + 'BL', i, b)]
RIGHT = len(BONES); OFF = RIGHT - LEFT
BONES += [(n[:-1] + 'R', (p + OFF if p >= LEFT else p), (-v[0], v[1], v[2])) for n, p, v in BONES[LEFT:RIGHT]]
LEG = len(BONES)
for s, S in ((1, 'L'), (-1, 'R')): i = len(BONES); BONES += [('thigh' + S, 0, (s * .092, .985, -.004)), ('shin' + S, i, (s * .104, .530, .002)), ('foot' + S, i + 1, (s * .108, .092, -.014))]

# ------------------------------------------------------------------ the sculpture
def hand(p):
    return _hand([(p[0] - WR) / HS + WR, (p[1] - AY) / HS + AY, p[2] / HS]) * HS
def _hand(p):
    d = mus(p, (.742, AY, -.003), (.800, AY + .002, 0), .0265, .033, .002, flat=(2, .64))
    palm = su(mus(p, (.795, AY + .017, 0), (.848, AY + .024, 0), .0230, .0195, flat=(2, .80)), mus(p, (.790, AY - .012, 0), (.838, AY - .024, 0), .0235, .0185, flat=(2, .80)), .02)
    d = su(d, palm, .018)
    d = su(d, mus(p, (.772, AY + .018, .010), (.815, AY + .053, .021), .0195, .0165, .003), .014)             # base of the thumb
    d = su(d, mus(p, (.780, AY - .024, .008), (.825, AY - .032, .006), .0140, .0125, .002), .012)              # heel of the hand
    f = None
    for n, (a, b, c, r) in FING0.items():
        a0 = a if n == 'thumb' else (a[0] - .022, AY + (a[1] - AY) * .86, a[2]); m = tuple(b[i] + (c[i] - b[i]) * .6 for i in range(3))
        e = chain(p, [(a0, r * 1.0), (a, r * 1.02), (b, r * .95), (m, r * .88), (c, r * .62)], .004)
        f = e if f is None else mn(f, e) if n != 'index' else su(f, e, .006)
    return su(d, f, .008)
def fore(p):
    y = AY; d = mus(p, (.480, y, -.012), (.750, y, -.003), .047, .0285, .007, .35)
    d = su(d, mus(p, (.470, y + .024, .004), (.700, y + .012, .004), .026, .018, .015, .40), .032)            # thumb-side forearm
    d = su(d, mus(p, (.505, y - .018, .012), (.715, y - .006, .006), .026, .017, .013, .38), .03)            # palm side
    return su(d, mus(p, (.495, y - .004, -.034), (.720, y + .002, -.010), .024, .016, .012, .38), .03)       # back
def upper(p):
    y = AY; d = mus(p, (.18, y, -.010), (.500, y, -.012), .055, .047)
    d = su(d, mus(p, (.245, y + .004, .022), (.470, y - .002, .010), .028, .024, .024, .50), .026)            # biceps
    d = su(d, mus(p, (.235, y - .010, -.040), (.455, y - .004, -.024), .032, .025, .022, .42), .028)           # triceps
    delt = su(ell(p, (.196, y + .006, -.008), (.100, .084, .083)), mus(p, (.215, y + .012, -.004), (.345, y + .004, -.004), .060, .018, .010, .3), .025)
    return su(d, delt, .016)
def head(p):   # no lips and no nose, but a real jaw: mouth bulge, chin, jaw line; three horns growing out of the forehead
    x, y, z = p; d = ell(p, (0, 1.832, -.014), (.0800, .098, .097)); d = su(d, mus(p, (0, 1.812, .014), (0, 1.752, .026), .068, .046, flat=(2, .92)), .04)
    d = su(d, ell(p, (.046, 1.790, .034), (.030, .020, .034)), .022)                                          # cheek bone
    d = su(d, mus(p, (.054, 1.778, -.020), (.022, 1.714, .058), .0215, .0190, .002), .020)                    # jaw line, ear to chin
    d = su(d, ell(p, (0, 1.761, .052), (.045, .041, .046)), .036)                                             # the bulge of the mouth
    d = su(d, ell(p, (0, 1.709, .062), (.027, .023, .034)), .027)                                             # chin
    d = smx(d, -ell(p, (.043, 1.798, .100), (.034, .0135, .017)), .016)                                       # eye hollow
    d = su(d, curve(p, [(0, 1.806, .078), (0, 1.862, .083), (0, 1.930, .070), (0, 2.000, .030), (0, 2.052, -.030), (0, 2.082, -.098)], [.0070, .0190, .0215, .0175, .0105, .0010], 22), .011)
    return su(d, curve(p, [(.040, 1.862, .050), (.080, 1.872, .062), (.116, 1.898, .060), (.137, 1.942, .046), (.139, 1.988, .026), (.127, 2.024, .004)], [.0200, .0195, .0165, .0120, .0066, .0008], 20), .011)
def dial(p):   # the round watch face on the chest
    x, y, z = p; ca, sa = np.cos(.16), np.sin(.16); Y, Z = (y - 1.432) * ca + (z - .118) * sa, (z - .118) * ca - (y - 1.432) * sa; r = np.sqrt(x * x + Y * Y)
    ring = mx(np.abs(r - .0485) - .0065, np.abs(Z + .004) - .016); return su(ring, mx(r - .046, np.abs(Z + .008) - .015), .003)
def trunk(p):
    d = ell(p, (0, 1.415, -.012), (.182, .195, .118)); d = su(d, mus(p, (0, 1.30, 0), (0, 1.03, 0), .130, .126, flat=(2, .76)), .09)
    d = su(d, ell(p, (0, .970, -.008), (.152, .165, .096)), .09); d = su(d, mus(p, (0, 1.510, -.020), (.205, 1.542, -.012), .088, .070), .045)
    d = su(d, mus(p, (.156, 1.480, -.040), (.078, 1.130, -.034), .062, .024, .026, .35), .05)                 # lats: the V
    d = su(d, mus(p, (.050, 1.500, -.088), (.030, 1.080, -.060), .028, .022, .006), .03)                      # long back muscles
    d = su(d, ell(p, (.100, 1.485, -.088), (.072, .078, .030)), .03)                                          # shoulder blade
    d = su(d, mus(p, (.026, 1.700, -.036), (.190, 1.594, -.016), .042, .042, .004), .05)                      # neck flows into the shoulder
    d = su(d, ell(p, (0, 1.215, .020), (.098, .175, .076)), .06)
    pec = su(mus(p, (.050, 1.424, .076), (.172, 1.492, .050), .050, .046, .010, flat=(2, .60)), mus(p, (.046, 1.482, .068), (.180, 1.526, .038), .042, .040, 0, flat=(2, .58)), .035)
    d = su(d, pec, .014)
    d = su(d, mus(p, (.098, 1.070, .024), (.044, .955, .054), .030, .018, 0), .035)                           # into the hip
    d = su(d, mus(p, (0, 1.56, -.020), (0, 1.77, -.026), .067, .055), .04)
    d = su(d, ell(p, (.072, .940, -.062), (.080, .092, .070)), .028); return mn(d, dial(p))
def leg(p):
    d = mus(p, (.092, .950, -.006), (.106, .545, 0), .074, .047)
    d = su(d, mus(p, (.100, .955, .026), (.105, .600, .030), .040, .020, .026, .45), .016)                    # front thigh
    d = su(d, mus(p, (.128, .940, -.004), (.126, .580, .012), .030, .018, .022, .45), .03)                   # outer
    d = su(d, mus(p, (.070, .800, .022), (.084, .595, .024), .018, .016, .017, .70), .018)                    # inner, above the knee
    d = su(d, mus(p, (.046, .925, -.004), (.074, .640, -.006), .036, .016, .012, .3), .02)
    d = su(d, mus(p, (.098, .900, -.044), (.104, .560, -.026), .036, .018, .020, .5), .018)                   # back of the thigh
    d = su(d, ell(p, (.105, .533, .030), (.030, .042, .020)), .02)
    d = su(d, mus(p, (.106, .520, .002), (.108, .100, -.012), .045, .027), .035)
    d = su(d, mus(p, (.086, .490, -.022), (.098, .205, -.022), .024, .014, .021, .40), .026); d = su(d, mus(p, (.124, .490, -.020), (.116, .225, -.022), .024, .013, .019, .37), .026)
    d = su(d, mus(p, (.108, .490, .022), (.108, .130, .010), .017, .014, .010, .3), .014)                     # shin
    d = su(d, mus(p, (.108, .120, -.030), (.109, .046, -.036), .021, .024), .03)
    foot = su(mus(p, (.109, .050, -.032), (.113, .026, .092), .029, .0235, .004), mus(p, (.113, .024, .085), (.109, .012, .190), .0250, .0085, .003, flat=(1, .72)), .02)
    foot = su(foot, mus(p, (.108, .100, -.004), (.112, .040, .085), .030, .018), .025)
    return su(d, foot, .022)
def body(p):
    x = np.sqrt(p[0] * p[0] + 1e-5) - .0008; q = [x, p[1], p[2]]; d = su(trunk(q), head(q), .013); w = [x - SH, p[1], p[2]]; a = su(upper(w), fore(w), .03); a = su(a, hand(w), .010)
    pit = mus(q, (.165, 1.505, .030), (.265, 1.535, .010), .046, .036); back = mus(q, (.150, 1.480, -.055), (.265, 1.530, -.020), .048, .038)
    d = su(d, su(pit, back, .02), .022); d = su(d, a, .020); return su(d, leg(q), .022)
def arm(p):   # a loose forearm, closed and rounded where the elbow would be
    p = [p[0] - SH, p[1], p[2]]; d = su(fore(p), hand(p), .010); return su(d, ell(p, (.500, AY + .002, -.008), (.052, .052, .050)), .03)

# ------------------------------------------------------------------ weights
ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
def weights(V, only_arm=False):
    n = len(V); W = np.zeros((n, len(BONES))); x, y, z = V.T; s = np.where(x >= 0, 1, -1); X = np.abs(x)
    q = [X, y, z]
    # along the arm
    inarm = ss(.130, .275, X + .35 * np.clip(y - 1.50, -.2, .1)) * ss(1.36, 1.47, y) * (1 - ss(1.67, 1.75, y)) if not only_arm else np.ones(n)
    el = ss(.432, .552, X - SH); wr = ss(.742, .788, X - SH)
    clav = ss(.03, .16, X) * ss(1.43, 1.53, y) * (1 - ss(1.60, 1.66, y)) * (1 - inarm) * .85
    fw = np.zeros((n, 10)); best = np.full(n, 9e9); reg = np.zeros((n, 5)); D = []
    for a, b, c, r in FING.values(): D.append(chain(q, [(a, r), (b, r), (c, r * .5)]))
    D = np.stack(D, 1); near = np.exp(-(D - D.min(1, keepdims=True)) / .0022); near /= near.sum(1, keepdims=True)
    for i, (a, b, c, r) in enumerate(FING.values()):
        a, b, c = map(np.array, (a, b, c)); u = b - a; l = np.linalg.norm(u); t = (np.stack(q, 1) - a) @ (u / l); on = ss(-.011, .013, t); u2 = c - b; l2 = np.linalg.norm(u2); t2 = (np.stack(q, 1) - b) @ (u2 / l2); k = ss(-.012, .012, t2)
        fw[:, i * 2] = near[:, i] * on * (1 - k); fw[:, i * 2 + 1] = near[:, i] * on * k
    fw *= wr[:, None]
    A = np.zeros((n, 14)); A[:, 0] = clav; hd = inarm * wr * (1 - fw.sum(1)); A[:, 1] = inarm * (1 - el); A[:, 2] = inarm * el * (1 - wr); A[:, 3] = hd; A[:, 4:] = fw * inarm[:, None]
    for j in range(14): W[np.arange(n), np.where(s > 0, LEFT + j, RIGHT + j)] += A[:, j]
    rest = 1 - A.sum(1)
    if not only_arm:
        # legs: follow the crease from hip to crotch
        lg = 1 - ss(.895, 1.035, y - .30 * np.clip(X - .05, -.05, .1) + .10 * np.clip(-z, 0, .1)); mid = ss(-.012, .028, X); kn = 1 - ss(.485, .575, y); an = 1 - ss(.070, .125, y - .25 * np.clip(z, -.05, .05))
        lg = lg * np.where(y > .86, mid, 1) * (X < .25); T = [lg * (1 - kn), lg * kn * (1 - an), lg * an]
        for j in range(3): W[np.arange(n), np.where(s > 0, LEG + j, LEG + 3 + j)] += T[j]
        rest = rest - lg; h = ss(1.05, 1.20, y); c = ss(1.17, 1.38, y); nk = ss(1.575, 1.655, y); hd = ss(1.675, 1.735, y - .25 * np.clip(z, -.1, .1))
        W[:, 0] += rest * (1 - h); W[:, 1] += rest * h * (1 - c); W[:, 2] += rest * h * c * (1 - nk); W[:, 3] += rest * h * c * nk * (1 - hd); W[:, 4] += rest * h * c * nk * hd
    else: W[:, 7] += rest
    I = np.argsort(-W, 1)[:, :4]; w = np.take_along_axis(W, I, 1); return I, w / w.sum(1, keepdims=True)

# ------------------------------------------------------------------ meshing: only the blocks near the surface
def _block(a): f, o, s, n = a; g = [(o[i] + np.arange(n) * s).astype('f8') for i in range(3)]; return globals()[f](np.meshgrid(*g, indexing='ij')).astype(F4)
def mesh(name, lo, hi, s, ex):
    from skimage.measure import marching_cubes
    B = 16; lo = np.array(lo, float); n = np.ceil((np.array(hi) - lo) / s / B).astype(int); d = np.full(n * B, s * 8, F4); f = globals()[name]
    c = [lo[i] + (np.arange(n[i]) * B + B / 2) * s for i in range(3)]; far = f(np.meshgrid(*c, indexing='ij')); idx = np.argwhere(np.abs(far) < B * s * 1.5); d[:] = np.repeat(np.repeat(np.repeat(np.sign(far).astype(F4) * s * 8, B, 0), B, 1), B, 2)
    for i, b in zip(idx, ex.map(_block, [(name, lo + i * B * s, s, B) for i in idx], chunksize=24)): d[tuple(slice(k * B, k * B + B) for k in i)] = b
    V, F, _, _ = marching_cubes(d, 0., spacing=(s, s, s)); V = V.astype('f8') + lo; print(name, 'grid', d.shape, 'blocks', len(idx), 'points', len(V)); return V, F
def grad(f, V, e, bits=60000):
    G = np.empty_like(V)
    for k in range(0, len(V), bits):
        q = [V[k:k + bits, a] for a in range(3)]; G[k:k + bits] = np.stack([f([q[b] + (e if b == a else 0) for b in range(3)]) - f([q[b] - (e if b == a else 0) for b in range(3)]) for a in range(3)], 1) / (2 * e)
    return G
def snap(f, V, s):
    for _ in range(2): G = grad(f, V, s * .3); v = np.concatenate([f([V[k:k + 60000, a] for a in range(3)]) for k in range(0, len(V), 60000)]); V = V - G * (np.clip(v, -s, s) / mx((G * G).sum(1), .2))[:, None]
    return V
def thin(V, F, tris):
    t = tempfile.mkdtemp(); np.savez(t + '/a.npz', v=V.astype('f4'), f=F.astype('i4'), r=tris / len(F))
    open(t + '/d.py', 'w').write('''import bpy,numpy as np,sys
t=sys.argv[-1]; a=np.load(t+'/a.npz'); V,F=a['v'],a['f']; m=bpy.data.meshes.new('m'); m.vertices.add(len(V)); m.vertices.foreach_set('co',V.ravel()); m.loops.add(F.size); m.loops.foreach_set('vertex_index',F.ravel()); m.polygons.add(len(F)); m.polygons.foreach_set('loop_start',np.arange(0,F.size,3)); m.update(calc_edges=True)
b=bpy.data.objects.new('m',m); bpy.context.scene.collection.objects.link(b); d=b.modifiers.new('d','DECIMATE'); d.ratio=float(a['r']); d.use_collapse_triangulate=True
e=b.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); v=np.empty(len(e.vertices)*3,'f4'); e.vertices.foreach_get('co',v); e.calc_loop_triangles(); f=np.empty(len(e.loop_triangles)*3,'i4'); e.loop_triangles.foreach_get('vertices',f); np.savez(t+'/b.npz',v=v.reshape(-1,3),f=f.reshape(-1,3))''')
    r = subprocess.run([BLENDER, '-b', '--factory-startup', '-P', t + '/d.py', '--', t], capture_output=True, text=True)
    if not os.path.exists(t + '/b.npz'): raise SystemExit(r.stdout[-2000:] + r.stderr[-2000:])
    b = np.load(t + '/b.npz'); return b['v'].astype('f8'), b['f']
def pack(name, V, F, f, s, scale=1.1, only_arm=False):
    V = snap(f, V, s); N = grad(f, V, s * .6); N /= mx(np.linalg.norm(N, axis=1, keepdims=True), 1e-9); t = V[F]; fn = np.cross(t[:, 1] - t[:, 0], t[:, 2] - t[:, 0])
    if ((fn * N[F].sum(1)).sum(1)).mean() < 0: F = F[:, ::-1]
    ev = lambda P: np.concatenate([f([P[k:k + 60000, a] for a in range(3)]) for k in range(0, len(P), 60000)])
    occ = 0; R = .07
    for k in range(1, 6): h = R * k / 5; occ = occ + (h - np.clip(ev(V + N * h), 0, h)) / h * .62 ** (k - 1)
    ao = np.clip(1 - occ / 2.1, 0, 1)
    e = .0055; cur = sum(ev(V + d * e) + ev(V - d * e) for d in np.eye(3)) / (e * e)   # how folded the surface is: + ridge, - crease
    cr = np.clip(.5 + cur / 260, 0, 1); I, w = weights(V, only_arm); w = np.round(w * 255).astype(int); w[:, 0] += 255 - w.sum(1)
    wide = len(V) > 65535; pad = lambda b: b + b'\0' * (-len(b) % 4); off = np.array([0, 1.0, 0]) if not only_arm else np.array([.75, AY, 0]); sc = scale if not only_arm else .34
    ch = [pad(np.column_stack([np.round((V - off) / sc * 32767), np.zeros(len(V))]).astype('<i2').tobytes()), pad(np.column_stack([np.round(N * 32767), np.zeros(len(N))]).clip(-32767, 32767).astype('<i2').tobytes()), pad(np.column_stack([ao * 255, cr * 255, np.zeros(len(V)), np.zeros(len(V))]).astype('u1').tobytes()), pad(I.astype('u1').tobytes()), pad(w.astype('u1').tobytes()), pad(F.astype('<u4' if wide else '<u2').tobytes())]
    open(f'{OUT}/{name}.bin', 'wb').write(b''.join(ch)); json.dump({'verts': len(V), 'index': int(F.size), 'wide': wide, 'scale': sc, 'off': off.tolist(), 'at': [int(k) for k in np.cumsum([0] + [len(c) for c in ch])[:-1]], 'bones': [[n, p, [round(c, 4) for c in v]] for n, p, v in BONES], 'left': LEFT, 'right': RIGHT, 'leg': LEG}, open(f'{OUT}/{name}.json', 'w'))
    print(name, len(V), 'points', len(F), 'triangles', sum(map(len, ch)) // 1024, 'KB', V.min(0).round(3), V.max(0).round(3), 'crease', np.percentile(cur, [2, 20, 50, 80, 98]).round(0))
if __name__ == '__main__':
    what = sys.argv[1:] or ['body', 'arm']
    with ProcessPoolExecutor(6) as ex:
        if 'body' in what:
            s = .0028; V, F = mesh('body', (0, -.03, -.20), (1.09, 2.10, .24), s, ex); k = V[:, 0] < s * .01; V[k, 0] = 0; V = snap(body, V, s); V[k, 0] = 0
            n = len(V); mir = np.arange(n) + n; mir[k] = np.arange(n)[k]; V2 = np.concatenate([V, V * [-1, 1, 1]]); F2 = np.concatenate([F, mir[F][:, ::-1]]); u = np.unique(F2); re = np.full(len(V2), -1); re[u] = np.arange(len(u)); V2, F2 = V2[u], re[F2]
            
            for nm, tris in (('body', 176000), ('body-s', 70000)): pack(nm, *thin(V2, F2, tris), body, s)   # screens, phones
        if 'arm' in what:
            s = .0018; V, F = mesh('arm', (.45, 1.40, -.09), (1.09, 1.70, .09), s, ex); V = snap(arm, V, s); V, F = thin(V, F, 26000); pack('arm', V, F, arm, s, only_arm=True)
