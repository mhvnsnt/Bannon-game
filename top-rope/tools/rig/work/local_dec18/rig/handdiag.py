import numpy as np,sys
src=open('/home/user/work/rig/refit.py').read().split("ref,tgt,out=")[0]; ns={};exec(src,ns)
from measure import load,acc,trs
def diag(f):
    js,b=load(f); nodes=js['nodes']; par={}
    for i,n in enumerate(nodes):
        for c in n.get('children',[]): par[c]=i
    def world(i): M=trs(nodes[i]); return world(par[i])@M if i in par else M
    J=js['skins'][0]['joints']; names=[nodes[j]['name'].split(':')[-1] for j in J]; wp={names[i]:world(j)[:3,3] for i,j in enumerate(J)}
    mi=[i for i,n in enumerate(nodes) if 'skin' in n][0]; Mw=world(mi); pr=js['meshes'][nodes[mi]['mesh']]['primitives'][0]
    P=acc(js,b,pr['attributes']['POSITION']); P=(Mw[:3,:3]@P.T).T+Mw[:3,3]
    Jn=acc(js,b,pr['attributes']['JOINTS_0']).astype(int); Wt=acc(js,b,pr['attributes']['WEIGHTS_0'])
    top=np.array(names)[Jn[np.arange(len(Jn)),Wt.argmax(1)]]
    for s in ['Left','Right']:
        e,w=wp[s+'ForeArm'],wp[s+'Hand']; ax=w-e; L=np.linalg.norm(ax); u=ax/L
        t=(P-e)@u/L; r=np.linalg.norm((P-e)-np.outer((P-e)@u,u),axis=1)
        hand=(t>1.0)&(t<1.9)&(r<0.12)
        from collections import Counter
        print(f.split('/')[-1][:30],s,'forearm len %.3f'%L,'verts past wrist',hand.sum(),Counter(top[hand]).most_common(5))
for f in sys.argv[1:]: diag(f)
