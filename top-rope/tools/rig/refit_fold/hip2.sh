FOLD="$(cd "$(dirname "$0")" && pwd)"; export FOLD
python3 - $1 <<'PY'
import sys,numpy as np
f=sys.argv[1];sys.argv=['x',f]
src=open(__import__('os').path.join(__import__('os').environ.get('FOLD') or __import__('os').path.dirname(__import__('os').path.abspath(__import__('sys').argv[0])),'pose.py')).read().split("fig,ax=plt.subplots")[0].replace("out=sys.argv[2]","")
exec(src)
I=acc(js,b,prim['indices']).astype(int).reshape(-1,3)
E=np.unique(np.sort(np.r_[I[:,[0,1]],I[:,[1,2]],I[:,[0,2]]],axis=1),axis=0)
V0,_=skin({});L0=np.linalg.norm(V0[E[:,0]]-V0[E[:,1]],axis=1)
LAT=bp['LeftUpLeg']-bp['RightUpLeg'];LAT[1]=0;LAT/=np.linalg.norm(LAT);fw=np.cross(LAT,[0,1,0]);fw/=np.linalg.norm(fw);sgn=1 if (bp['LeftFoot']-bp['LeftLeg'])@fw>=0 or True else 1;bk={s+'Leg':(LAT,-100) for s in ['Left','Right']};bk.update({s+'UpLeg':(LAT,60) for s in ['Left','Right']});V,_=skin(bk);r=np.linalg.norm(V[E[:,0]]-V[E[:,1]],axis=1)/np.maximum(L0,1e-9)
o=[]
for sd in ['Left','Right']:
    s=(np.linalg.norm(P[E[:,0]]-bp[sd+'UpLeg'],axis=1)<0.18)&(L0>1e-4);x=r[s]
    o.append('%s hip zone %d >1.5x %d >2x %d <0.5x %d'%(sd,s.sum(),(x>1.5).sum(),(x>2).sum(),(x<0.5).sum()))
print(f.split('/')[-1],' | '.join(o))
PY
