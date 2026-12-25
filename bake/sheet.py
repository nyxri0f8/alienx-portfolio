import numpy as np, glob, re, os, sys
from PIL import Image
def raw(n): f=max(glob.glob(f'bake/tmp/{n}-*.bin'),key=os.path.getmtime); w,h=map(int,re.search(r'-(\d+)x(\d+)',f).groups()); return np.fromfile(f,'u1').reshape(h,w,4)/255.
tm=lambda v:(np.clip(v*(2.51*v+.03)/(v*(2.43*v+.59)+.14),0,1)**(1/2.2)*255).astype('u1')
def comp(n):
    c=None
    for i in range(3):
        a=raw(n+str(i)); v=a[...,:3]**2*4; c=v if c is None else c*(1-a[...,3:])+v
    return c
R=[]
for n in sys.argv[2:]: v=comp(n[:-1]) if n.endswith('*') else raw(n)[...,:3]**2*4; im=Image.fromarray(tm(v)); R.append(im.resize((1000,int(1000*im.height/im.width))))
W=Image.new('RGB',(2000,sum(max(x.height for x in R[i:i+2]) for i in range(0,len(R),2)))); y=0
for i in range(0,len(R),2):
    for k,x in enumerate(R[i:i+2]): W.paste(x,(k*1000,y))
    y+=max(x.height for x in R[i:i+2])
W.save(sys.argv[1],quality=88)
