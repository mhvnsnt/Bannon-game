exec(open('fit.py').read().split('X={};Y={}')[0])
import numpy as np, collections
D=collections.defaultdict(lambda:([],[]))
for k in pairs:
    r=loadraw(raws[k]); o=loadret(k); pf=o['performers'][0]
    bones={h2j.get(b['hash'],b['hash']):b for b in r['bones']}
    for n in ['J_anim_origin','J_Opponent']:
        tt=pf['tracks'].get(n)
        if not tt or 'p' not in tt: continue
        p=np.array(tt['p'],float).reshape(-1,3)/10000; rt=np.array(bones[n]['t'],float)
        for i,f in enumerate(tt['t']):
            if f<len(rt): D[n][0].append(rt[f]); D[n][1].append(p[i])
for n,(A,B) in D.items():
    A=np.array(A);B=np.array(B);A1=np.c_[A,np.ones(len(A))];W,*_=np.linalg.lstsq(A1,B,rcond=None);e=np.linalg.norm(A1@W-B,axis=1)
    print(n,len(A),'max mm',e.max()*1000);print(W.round(4))
