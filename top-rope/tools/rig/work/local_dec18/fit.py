import json, zipfile, gzip, glob, os, sys, numpy as np
BG='/home/user/bg'
h2j=json.load(open(BG+'/assets/moves/2k26/clip-joint-hashes.json'))['hash_to_joint']
# retargeted root clips in Savi's zips
ret={}
for z in sorted(glob.glob('/tmp/a26/a*.zip')):
    zf=zipfile.ZipFile(z)
    for n in zf.namelist():
        b=os.path.basename(n).split('.')[0]
        if len(b)==16 and '/moves/' not in n: ret[b.upper()]=(z,n)
raws={os.path.basename(p).split('.')[0].upper():p for p in glob.glob(BG+'/assets/moves/2k26/clips-animit/*.json*')}
pairs=sorted(set(ret)&set(raws)); print('pairs',len(pairs))
def name_map(j):
    s=j[2:]; side=None
    if s.endswith('_L') or s.endswith('_R'): side='Left' if s[-1]=='L' else 'Right'; s=s[:-2]
    base={'Hips':'Hips','Spine1':'Spine','Spine2':'Spine1','Chest':'Spine2','Neck':'Neck','Head':'Head'}
    if s in base and not side: return 'mixamorig:'+base[s]
    limb={'Clavicle':'Shoulder','Shoulder':'Arm','Elbow':'ForeArm','Wrist':'Hand','Leg':'UpLeg','Knee':'Leg','Foot':'Foot','Toe':'ToeBase'}
    if side and s in limb: return 'mixamorig:'+side+limb[s]
    for f in ['Index','Middle','Ring','Pinky','Thumb']:
        for k in '123':
            if side and s==f+'F'+k: return f'mixamorig:{side}Hand{f}{k}'
    return j
def loadraw(p):
    d=open(p,'rb').read()
    try: d=gzip.decompress(d)
    except Exception: pass
    return json.loads(d)
def loadret(k):
    z,n=ret[k]; return json.loads(zipfile.ZipFile(z).read(n))
X={};Y={}
for k in pairs:
    r=loadraw(raws[k]); o=loadret(k)
    tr=o['performers'][0]['tracks']
    for b in r['bones']:
        j=h2j.get(b['hash']); 
        if not j: continue
        m=name_map(j)
        if m not in tr or 'q' not in tr[m]: continue
        t=tr[m]['t']; q=np.array(tr[m]['q'],float).reshape(-1,4)/1000
        rq=np.array(b['q'],float)  # wxyz
        rq=rq[:,[1,2,3,0]]  # -> xyzw
        for i,f in enumerate(t):
            if f<len(rq):
                X.setdefault(m,[]).append(rq[f]); Y.setdefault(m,[]).append(q[i])
res={}
for m in X:
    A=np.array(X[m]);B=np.array(Y[m])
    for it in range(3):
        # fit orthogonal M: B ~ A M^T, procrustes
        U,S,Vt=np.linalg.svd(B.T@A); M=U@Vt
        P=A@M.T
        sgn=np.sign((P*B).sum(1)); sgn[sgn==0]=1; B=B*sgn[:,None]
    P=A@M.T; d=np.clip(np.abs((P*B).sum(1)/np.linalg.norm(P,axis=1)),0,1)
    err=np.degrees(2*np.arccos(d))
    res[m]=(M,len(A),float(np.percentile(err,95)),float(err.max()))
for m,(M,n,p95,mx) in sorted(res.items(),key=lambda x:-x[1][2]): print(f'{m:32s} n={n:6d} p95={p95:6.2f} max={mx:6.2f}')
np.save('/home/user/work/M.npy',{m:v[0] for m,v in res.items()},allow_pickle=True)
