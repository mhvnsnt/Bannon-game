exec(open('fit.py').read().split('X={};Y={}')[0])
import numpy as np
D={}
for k in pairs:
    r=loadraw(raws[k]); o=loadret(k); pf=o['performers'][0]
    bones={h2j.get(b['hash'],b['hash']):b for b in r['bones']}
    targets={'HipsP':pf['tracks']['mixamorig:Hips'], '_root':pf['_root'], '_hipsLocal':pf['_hipsLocal']}
    for tn,tt in targets.items():
        if 'p' not in tt: continue
        t=tt['t']; p=np.array(tt['p'],float).reshape(-1,3)/10000
        for sn in ['J_Root','J_Hips','J_anim_origin']:
            rt=np.array(bones[sn]['t'],float)
            for i,f in enumerate(t):
                if f<len(rt):
                    D.setdefault((tn,sn),([],[]))[0].append(rt[f]); D[(tn,sn)][1].append(p[i])
for key,(A,B) in sorted(D.items()):
    A=np.array(A);B=np.array(B);A1=np.c_[A,np.ones(len(A))]
    W,*_=np.linalg.lstsq(A1,B,rcond=None); e=np.linalg.norm(A1@W-B,axis=1)
    print(key, len(A), 'p95 mm=%.1f max=%.1f'%(np.percentile(e,95)*1000,e.max()*1000)); print(W.round(4))
