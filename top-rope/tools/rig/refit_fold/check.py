import sys
exec(open('/home/claude/fold/weights.py').read().split("p=sys.argv[1]")[0])
from numpy.linalg import inv,norm
for p in sys.argv[1:]:
    js,b=load(p);sk=js['skins'][0];J=sk['joints'];IBM=acc(js,b,sk['inverseBindMatrices'])
    A=js['meshes'][0]['primitives'][0]['attributes'];JI=acc(js,b,A['JOINTS_0']);WT=acc(js,b,A['WEIGHTS_0']);P=acc(js,b,A['POSITION'])
    kids=[c for n in js['nodes'] for c in n.get('children',[])]
    ok=[len(IBM)==len(J), JI.max()<len(J), np.allclose(WT.sum(1),1,atol=1e-3), len(kids)==len(set(kids)), np.isfinite(P).all(), np.isfinite(IBM).all()]
    print(p.split('/')[-1], 'joints',len(J),'verts',len(P),'checks',ok)
