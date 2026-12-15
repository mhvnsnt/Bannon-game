exec(open('fit.py').read().split('X={};Y={}')[0])
import numpy as np
def qrot(q,v):  # q wxyz
    w,x,y,z=q; u=np.array([x,y,z]); return v+2*np.cross(u,np.cross(u,v)+w*v)
G=np.diag([1,-1,-1])
E=[]
for k in pairs[:20]:
    r=loadraw(raws[k]); o=loadret(k); pf=o['performers'][0]
    bones={h2j.get(b['hash'],b['hash']):b for b in r['bones']}
    tt=pf['tracks']['mixamorig:Hips']; t=tt['t']; p=np.array(tt['p'],float).reshape(-1,3)/10000
    R=bones['J_Root']; H=bones['J_Hips']
    for i,f in enumerate(t):
        if f>=len(R['t']): continue
        for variant in range(2):
            ht=np.array(H['t'][f]); w=np.array(R['t'][f]) + (qrot(R['q'][f],ht) if variant==0 else ht)
            E.append((variant, np.linalg.norm(G@w*0.01-p[i])))
E=np.array(E)
for v in range(2): e=E[E[:,0]==v,1]; print(v, 'p95mm',np.percentile(e,95)*1000, 'max', e.max()*1000)
