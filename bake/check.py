import json,numpy as np,sys; sys.path.insert(0,'bake'); import sculpt as S
for n in ('body','arm'):
    j=json.load(open(f'public/w/{n}.json')); b=open(f'public/w/{n}.bin','rb').read(); k=j['verts']; V=np.frombuffer(b,'<i2',k*4,j['at'][0]).reshape(-1,4)[:,:3]/32767*j['scale']+np.array(j['off']); F=np.frombuffer(b,'<u4' if j['wide'] else '<u2',j['index'],j['at'][5]).reshape(-1,3)
    d=getattr(S,n)([V[:,0],V[:,1],V[:,2]]) if n=='arm' else S.body([V[:,0],V[:,1],V[:,2]]); bad=np.abs(d)>.002; e=np.linalg.norm(V[F]-V[F][:,[1,2,0]],axis=2).max(1)
    print(n,'off surface',bad.sum(),'max',np.abs(d).max().round(4),'long edges',(e>.06).sum(),V[bad][:6].round(3).tolist(),V[F[e>.06]][:3].round(3).tolist())
