FOLD="$(cd "$(dirname "$0")" && pwd)"; export FOLD
python3 - $1 <<'PY'
import sys,numpy as np
f=sys.argv[1];sys.argv=['x',f]
import os; src=open(os.environ['FOLD']+'/pose.py').read().split("fig,ax=plt.subplots")[0].replace("out=sys.argv[2]","")
exec(src)
I=acc(js,b,prim['indices']).astype(int).reshape(-1,3)
E=np.unique(np.sort(np.r_[I[:,[0,1]],I[:,[1,2]],I[:,[0,2]]],axis=1),axis=0)
V0,_=skin({});L0=np.linalg.norm(V0[E[:,0]]-V0[E[:,1]],axis=1)
LAT=bp['LeftUpLeg']-bp['RightUpLeg'];LAT[1]=0;LAT/=np.linalg.norm(LAT)
bk={s+'Leg':(LAT,-100) for s in ['Left','Right']};bk.update({s+'UpLeg':(LAT,60) for s in ['Left','Right']})
bk.update({s+'Arm':(LAT,60) for s in ['Left','Right']});bk.update({s+'ForeArm':(LAT,100) for s in ['Left','Right']})
V,_=skin(bk);r=np.linalg.norm(V[E[:,0]]-V[E[:,1]],axis=1)/np.maximum(L0,1e-9)
ok=L0>1e-4
dom=np.argmax(np.zeros(1)) if False else None
print(f.split('/')[-1],'edges >2x %d  >4x %d  longest %.2f m'%(((r>2)&ok).sum(),((r>4)&ok).sum(),np.linalg.norm(V[E[:,0]]-V[E[:,1]],axis=1)[ok].max()))
PY
