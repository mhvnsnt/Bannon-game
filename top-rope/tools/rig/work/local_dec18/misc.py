exec(open('fit.py').read().split('X={};Y={}')[0])
import numpy as np, collections
withp=collections.Counter(); 
X=collections.defaultdict(list);Y=collections.defaultdict(list)
for k in pairs:
    r=loadraw(raws[k]); o=loadret(k); pf=o['performers'][0]
    for n,tt in list(pf['tracks'].items())+[('_root',pf['_root'])]:
        if 'p' in tt: withp[n]+=1
    bones={h2j.get(b['hash'],b['hash']):b for b in r['bones']}
    for tn in ['_root','J_Dock']:
        tt=pf['_root'] if tn=='_root' else pf['tracks'].get(tn)
        if not tt or 'q' not in tt: continue
        q=np.array(tt['q'],float).reshape(-1,4)/1000
        for sn in ['J_Root','J_Dock','vector','9A7CE19BAA54C278','J_anim_origin']:
            b=bones.get(sn); 
            if not b: continue
            rq=np.array(b['q'],float)[:,[1,2,3,0]]
            for i,f in enumerate(tt['t']):
                if f<len(rq): X[(tn,sn)].append(rq[f]);Y[(tn,sn)].append(q[i])
print(withp.most_common())
for key in X:
    A=np.array(X[key]);B=np.array(Y[key])
    for it in range(3):
        U,S,Vt=np.linalg.svd(B.T@A);M=U@Vt;P=A@M.T;s=np.sign((P*B).sum(1));s[s==0]=1;B=B*s[:,None]
    d=np.abs((P*B).sum(1)); e=np.degrees(2*np.arccos(np.clip(d,0,1))); print(key,len(A),'p95',np.percentile(e,95).round(2),'max',e.max().round(2))
    if key==('_root','J_Root') or key==('J_Dock','J_Dock'): print(M.round(3))
