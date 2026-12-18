# Share of verts within +-4 cm of each elbow/knee (inside the limb) whose strongest weight is >= 0.98 (all-or-nothing)
import sys
exec(open(__import__('os').path.join(__import__('os').environ.get('FOLD') or __import__('os').path.dirname(__import__('os').path.abspath(__import__('sys').argv[0])),'weights.py')).read().split("p=sys.argv[1]")[0])
from numpy.linalg import inv,norm
for p in sys.argv[1:]:
    js,b=load(p);nodes=js['nodes'];sk=js['skins'][0];J=sk['joints'];names=[nodes[j]['name'].replace('mixamorig:','') for j in J];NI={n:i for i,n in enumerate(names)}
    bind=np.array([inv(m) for m in acc(js,b,sk['inverseBindMatrices']).reshape(-1,4,4).transpose(0,2,1)])
    mn=[i for i,n in enumerate(nodes) if 'mesh' in n][0];A=js['meshes'][nodes[mn]['mesh']]['primitives'][0]['attributes']
    P=acc(js,b,A['POSITION']);WT=acc(js,b,A['WEIGHTS_0']);WT=WT/WT.sum(1,keepdims=True)
    pb=bind[:,:3,3];sc=norm(bind[0][:3,0]);out=[]
    for sd in ['Left','Right']:
        for a,e,h in [('Arm','ForeArm','Hand'),('UpLeg','Leg','Foot')]:
            A_,E_,H_=pb[NI[sd+a]],pb[NI[sd+e]],pb[NI[sd+h]];u=(H_-A_)/norm(H_-A_)
            d=(P-E_)@u;perp=norm((P-E_)-np.outer(d,u),axis=1);m=(np.abs(d)<0.04*sc)&(perp<0.12*sc)
            out.append(f"{sd}{e} {100*(WT[m].max(1)>=0.98).mean():.0f}%")
    print(p.split('/')[-1],' '.join(out))
