import numpy as np,sys
from collections import Counter
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
sys.path.insert(0,'/home/user/work/rig'); from measure import load,acc,trs
f=sys.argv[1]
js,b=load(f); nodes=js['nodes']; par={}
for i,n in enumerate(nodes):
    for c in n.get('children',[]): par[c]=i
def world(i): M=trs(nodes[i]); return world(par[i])@M if i in par else M
J=js['skins'][0]['joints']; names=np.array([nodes[j]['name'].split(':')[-1] for j in J])
mi=[i for i,n in enumerate(nodes) if 'skin' in n][0]; Mw=world(mi); pr=js['meshes'][nodes[mi]['mesh']]['primitives'][0]
P=acc(js,b,pr['attributes']['POSITION']); P=(Mw[:3,:3]@P.T).T+Mw[:3,3]
Jn=acc(js,b,pr['attributes']['JOINTS_0']).astype(int); Wt=acc(js,b,pr['attributes']['WEIGHTS_0'])
top=names[Jn[np.arange(len(Jn)),Wt.argmax(1)]]
I=acc(js,b,pr['indices']).astype(int).reshape(-1,3); n=len(P)
e=np.r_[I[:,[0,1]],I[:,[1,2]],I[:,[2,0]]]
# weld by position so UV seams don't split
key=np.round(P,5); u,inv=np.unique(key,axis=0,return_inverse=True); inv=inv.ravel()
E=inv[e]; G=coo_matrix((np.ones(len(E)),(E[:,0],E[:,1])),shape=(len(u),len(u)))
nc,lab=connected_components(G,directed=False); vl=lab[inv]
print('verts',n,'welded',len(u),'components',nc)
for c,cnt in Counter(vl).most_common(12):
    m=vl==c; print(c,cnt,'bbox',P[m].min(0).round(2),P[m].max(0).round(2),Counter(top[m]).most_common(3))
