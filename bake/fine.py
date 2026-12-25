"""python bake/fine.py  - a seamless square of curling gas threads (public/sky/fine.webp), laid finely over the painted skies so they stay sharp at any size"""
import numpy as np, os
from PIL import Image
N = 1024; rng = np.random.default_rng(11); f = np.fft.fftfreq(N) * N; R = np.hypot(*np.meshgrid(f, f)); yy, xx = np.mgrid[0:N, 0:N].astype('f4')
def band(k):   # smooth noise of about k waves across, repeats at the edges
    g = np.fft.ifft2(np.fft.fft2(rng.normal(size=(N, N))) * np.exp(-((R - k) / (k * .45)) ** 2)).real; return g / g.std()
def bend(a, dx, dy):   # move every point, wrapping round
    x = (xx + dx) % N; y = (yy + dy) % N; x0 = np.floor(x).astype(int); y0 = np.floor(y).astype(int); u = x - x0; v = y - y0; x0 %= N; y0 %= N; x1 = (x0 + 1) % N; y1 = (y0 + 1) % N
    return (a[y0, x0] * (1 - u) + a[y0, x1] * u) * (1 - v) + (a[y1, x0] * (1 - u) + a[y1, x1] * u) * v
s = np.zeros((N, N)); w = 1.; amp = 1.
for k in (4, 8, 16, 32, 64, 128):
    r = np.exp(-np.abs(band(k)) * 1.5); s += amp * r * w; w = np.clip(r * 1.7, .15, 1); amp *= .66   # thin bright ridges, finer ones only along coarser ones
for k, a in ((3, 34), (7, 15), (15, 7)):
    p = band(k); gy, gx = np.gradient(np.pad(p, 1, mode='wrap')); gy = gy[1:-1, 1:-1]; gx = gx[1:-1, 1:-1]; m = np.hypot(gx, gy).std() * 1.6; s = bend(s, gy / m * a, -gx / m * a)   # swirl without squeezing
s = (s - s.mean()) / s.std(); im = Image.fromarray(np.clip(127.5 + s * 48, 0, 255).astype('u1')); im.save('public/sky/fine.webp', quality=88, method=6); print(os.path.getsize('public/sky/fine.webp') // 1024, 'KB')
