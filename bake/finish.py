"""Raw pixels from bake.html -> small files for the site. python bake/finish.py [preview]"""
import numpy as np, glob, re, sys, os
from PIL import Image
pre = 'preview' in sys.argv; only = [a for a in sys.argv[1:] if a != 'preview']
def raw(f): w, h = map(int, re.search(r'-(\d+)x(\d+)', f).groups()); return np.fromfile(f, 'u1').reshape(h, w, 4)
big_ = lambda f: int(re.search(r'-(\d+)x', f)[1])
files = {}
for f in glob.glob('bake/tmp/*.bin'): k = re.match(r'(\w+)-', os.path.basename(f))[1]; files[k] = max(files.get(k, f), f, key=big_)   # the largest painting of each
for f in sorted(files.values()):
    n = re.match(r'(\w+)-', os.path.basename(f))[1]; 
    if only and not any(n.startswith(o) for o in only): continue
    a = raw(f)
    if pre: v = np.clip((a[..., :3] / 255.) ** 2 * 4, 0, None); al = a[..., 3:] / 255.; v = v * 1.0 + (1 - al) * .03; Image.fromarray((np.clip(v * (2.51 * v + .03) / (v * (2.43 * v + .59) + .14), 0, 1) ** (1 / 2.2) * 255).astype('u1')).save(f'bake/tmp/{n}.jpg', quality=88); continue
    big = a.shape[1] in (8192,) or (n, a.shape[1]) in (('galaxy', 4096), ('planet', 4096), ('strokes', 4096)) or (n[-1] in '12' and a.shape[1] == 4096)   # painted at twice the size
    size = (a.shape[1], a.shape[0]); im = Image.fromarray(a[..., :3])
    if re.search(r'[12]$', n): both = Image.new('RGB', (size[0], size[1] * 2)); both.paste(im, (0, 0)); both.paste(Image.fromarray(a[..., 3]).convert('RGB'), (0, size[1])); im = both
    if n[-1] in '12' and im.width == 8192: im = im.resize((4096, 4096), Image.LANCZOS)   # near clouds are soft, 4096 is plenty
    q = 90 if n == 'strokes' else 90 if n in ('milky', 'galaxy') else 97
    def put(k, end, q): v = im if k == 1 else im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS); v.save(f'public/sky/{n}{end}.webp', quality=q, method=6); print(n + end, v.size, os.path.getsize(f'public/sky/{n}{end}.webp') // 1024, 'KB')
    # large for 2.5K and 4K screens, normal, small for phones
    main = n in ('milky', 'galaxy', 'nebula0', 'cliffs0')
    if n == 'strokes': put(.5 if big else 1, '', q)   # only its slow curves are used
    elif big: put(1, '-l', q); put(.625 if main else .5, '', q); put(.4375, '-s', q)
    else: print(n, 'has no large painting yet: node tools/bake.mjs', n.rstrip('012'), 2)
