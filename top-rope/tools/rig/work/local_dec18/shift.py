exec(open('fit.py').read().split('X={};Y={}')[0])
import numpy as np
k=pairs[0]; r=loadraw(raws[k]); o=loadret(k); tr=o['performers'][0]['tracks']
print(k, r['frames'], o['_retarget']['frames'], r.get('fps'), o['fps'])
for b in r['bones']:
    j=h2j.get(b['hash']); m=name_map(j) if j else None
    if m!='mixamorig:LeftUpLeg': continue
    t=tr[m]['t']; q=np.array(tr[m]['q'],float).reshape(-1,4)/1000
    rq=np.array(b['q'],float)[:,[1,2,3,0]]
    for sh in [-2,-1,0,1,2]:
        A=[];B=[]
        for i,f in enumerate(t):
            g=f+sh
            if 0<=g<len(rq): A.append(rq[g]);B.append(q[i])
        A=np.array(A);B=np.array(B)
        U,S,Vt=np.linalg.svd(B.T@A);M=U@Vt;P=A@M.T
        d=np.abs((P*B).sum(1));print(sh, np.degrees(2*np.arccos(np.clip(d,0,1))).round(2)[:12])
