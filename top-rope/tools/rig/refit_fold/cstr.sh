FOLD="$(cd "$(dirname "$0")" && pwd)"; export FOLD
python3 - $1 <<'PY'
import sys,numpy as np
f=sys.argv[1];sys.argv=['x',f]
src=open(__import__('os').path.join(__import__('os').environ.get('FOLD') or __import__('os').path.dirname(__import__('os').path.abspath(__import__('sys').argv[0])),'pose.py')).read().split("fig,ax=plt.subplots")[0].replace("out=sys.argv[2]","")
exec(src)
cm=np.load('/tmp/coatmask.npy')
I=acc(js,b,prim['indices']).astype(int).reshape(-1,3)
E=np.unique(np.sort(np.r_[I[:,[0,1]],I[:,[1,2]],I[:,[0,2]]],axis=1),axis=0)
V0,_=skin({});L0=np.linalg.norm(V0[E[:,0]]-V0[E[:,1]],axis=1)
for lab,bd in [('crouch',bends_k),('elbows',bends_e)]:
    V,_=skin(bd);r=np.linalg.norm(V[E[:,0]]-V[E[:,1]],axis=1)/np.maximum(L0,1e-9)
    for reg,s in [('coat',cm[E[:,0]]&cm[E[:,1]]&(L0>1e-4)),('all',L0>1e-4)]:
        x=r[s];print(lab,reg,'>1.5x',(x>1.5).sum(),'>2x',(x>2).sum(),'<0.5x',(x<0.5).sum())
PY
