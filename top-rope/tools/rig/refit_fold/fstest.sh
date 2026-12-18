FOLD="$(cd "$(dirname "$0")" && pwd)"; export FOLD
python3 - $1 <<'PY' 2>&1 | grep -v Warn
import sys,numpy as np
f=sys.argv[1];sys.argv=['x',f]
import os; src=open(os.environ['FOLD']+'/pose.py').read().split("fig,ax=plt.subplots")[0].replace("out=sys.argv[2]","")
AL={'Hips':'J_Hips','LeftUpLeg':'J_Leg_L','RightUpLeg':'J_Leg_R','LeftLeg':'J_Knee_L','RightLeg':'J_Knee_R','LeftFoot':'J_Foot_L','RightFoot':'J_Foot_R','LeftArm':'J_Shoulder_L','RightArm':'J_Shoulder_R','LeftForeArm':'J_Elbow_L','RightForeArm':'J_Elbow_R','LeftHand':'J_Wrist_L','RightHand':'J_Wrist_R'}
# 2K26 J_ rigs (e.g. Stick-Up attire01): give the Mixamo-named lookups their J_ joints
src=src.replace("_LAT=","\nif 'J_Hips' in names and 'LeftUpLeg' not in bp:\n    [bp.__setitem__(k,bp[v]) for k,v in AL.items() if v in bp]\n_LAT=",1)
exec(src)
TR=(lambda k:AL.get(k,k)) if 'J_Hips' in names else (lambda k:k)
I=acc(js,b,prim['indices']).astype(int).reshape(-1,3)
E=np.unique(np.sort(np.r_[I[:,[0,1]],I[:,[1,2]],I[:,[0,2]]],axis=1),axis=0)
V0,_=skin({});L0=np.linalg.norm(V0[E[:,0]]-V0[E[:,1]],axis=1)
LAT=bp['LeftUpLeg']-bp['RightUpLeg'];LAT[1]=0;LAT/=np.linalg.norm(LAT)
bk={s+'Leg':(LAT,-100) for s in ['Left','Right']};bk.update({s+'UpLeg':(LAT,60) for s in ['Left','Right']})
bk.update({s+'ForeArm':(LAT,100) for s in ['Left','Right']})
bk={TR(k):v for k,v in bk.items()};V,_=skin(bk);r=np.linalg.norm(V[E[:,0]]-V[E[:,1]],axis=1)/np.maximum(L0,1e-9);ok=L0>1e-4
nb=len(names);W=np.zeros((len(P),nb))
JI2=acc(js,b,prim['attributes']['JOINTS_0']).astype(int);WT2=acc(js,b,prim['attributes']['WEIGHTS_0'])
for k in range(4): np.add.at(W,(np.arange(len(P)),JI2[:,k]),WT2[:,k])
dom=W.argmax(1)
from collections import Counter
bad=E[(r>3)&ok]
print(f.split('/')[-1],'sit-and-bend >3x %d >2x %d'%(len(bad),((r>2)&ok).sum()),Counter(tuple(sorted((names[dom[a]],names[dom[c]]))) for a,c in bad).most_common(5))
PY
