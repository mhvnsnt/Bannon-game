# clothtest.py model.glb : coat (_CLOTH) checks. GATE (Dec 18): coat verts carry no shin/foot weight and no triangle joins a coat vert to a shin/foot-owned vert (exit 1 otherwise). Also prints sit and walk stretch.
import sys,os
import numpy as np
os.environ.setdefault("FOLD",os.path.dirname(os.path.abspath(__file__)))
_f=sys.argv[1];sys.argv=["x",_f,"x"]
exec(open(os.path.join(os.environ.get("FOLD") or os.path.dirname(os.path.abspath(__file__)),"pose.py")).read().split("fig,ax=plt.subplots")[0])
cl=acc(js,b,A['_CLOTH']).reshape(-1)
T=acc(js,b,prim['indices']).reshape(-1,3).astype(int)
def tri_stretch(V):
    e=lambda a,c: np.linalg.norm(V[T[:,a]]-V[T[:,c]],axis=1)/np.maximum(np.linalg.norm(P[T[:,a]]-P[T[:,c]],axis=1),1e-6)
    return np.max([e(0,1),e(1,2),e(0,2)],0)
lowj=np.array([any(k in n for k in ('Leg','Foot','Toe')) and 'UpLeg' not in n for n in names])
lw=(WT*lowj[JI]).sum(1); cv=cl>0; isL=(~cv)&(lw>0.5)
br=cv[T].any(1)&isL[T].any(1)
walk={'LeftUpLeg':([1,0,0],35),'LeftLeg':([1,0,0],-60),'RightUpLeg':([1,0,0],-25),'RightLeg':([1,0,0],-30)}
out=[]
for nm_,pose in [('sit',bends_k),('walk',walk)]:
    s=tri_stretch(skin(pose)[0]); out.append(f"{nm_}: tris>3x {int((s>3).sum())}, cloth tris>3x {int(((s>3)&cv[T].any(1)).sum())}, coat-to-shin bridges>2x {int((br&(s>2)).sum())}")
print(sys.argv[1].split('/')[-1],'| coat verts with shin weight',int((cv&(lw>0.02)).sum()),'| bridges',int(br.sum()),'|',' ; '.join(out))
sys.exit(0 if int((cv&(lw>0.02)).sum())==0 and int(br.sum())==0 else 1)
