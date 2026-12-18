FOLD="$(cd "$(dirname "$0")" && pwd)"; export FOLD
python3 - $1 <<'PY'
import sys,numpy as np
f=sys.argv[1];sys.argv=['x',f]
src=open(__import__('os').path.join(__import__('os').environ.get('FOLD') or __import__('os').path.dirname(__import__('os').path.abspath(__import__('sys').argv[0])),'pose.py')).read().split("fig,ax=plt.subplots")[0].replace("out=sys.argv[2]","")
exec(src)
I=acc(js,b,prim['indices']).astype(int).reshape(-1,3)
E=np.unique(np.sort(np.r_[I[:,[0,1]],I[:,[1,2]],I[:,[0,2]]],axis=1),axis=0)
V0,_=skin({});L0=np.linalg.norm(V0[E[:,0]]-V0[E[:,1]],axis=1)
V,_=skin(bends_e);r=np.linalg.norm(V[E[:,0]]-V[E[:,1]],axis=1)/np.maximum(L0,1e-9)
# volume: mean distance of elbow-zone verts from the bent joint, ratio bent/rest (pinch = <1)
out=[]
for sd in ['Left','Right']:
    near=np.linalg.norm(P[E[:,0]]-bp[sd+'ForeArm'],axis=1)<0.15
    s=near&(L0>1e-4);x=r[s];out.append('%s >1.5x %d <0.6x %d'%(sd,(x>1.5).sum(),(x<0.6).sum()))
print(' | '.join(out))
PY
