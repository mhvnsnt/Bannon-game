# Maime arm fix: move elbow/wrist/shoulder joints onto Maime's own arm, give the arm's vertices back to the arm bones.
# Usage: python3 maime_reweight.py in.glb out.glb
import numpy as np,sys,json,struct
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import dijkstra
sys.path.insert(0,'/home/user/work/rig'); import os; sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),'work','local_dec18','rig')); from measure import load,acc,trs
inp,out=sys.argv[1:3]
js,b=load(inp); nodes=js['nodes']; par={}
for i,n in enumerate(nodes):
    for c in n.get('children',[]): par[c]=i
def W(k):
    M=trs(nodes[k]); return W(par[k])@M if k in par else M
J=js['skins'][0]['joints']; names=[nodes[j]['name'].split(':')[-1] for j in J]; jid={n:i for i,n in enumerate(names)}
mi=[i for i,n in enumerate(nodes) if 'skin' in n][0]; Mw=W(mi); pr=js['meshes'][nodes[mi]['mesh']]['primitives'][0]
P=acc(js,b,pr['attributes']['POSITION']); P=(Mw[:3,:3]@P.T).T+Mw[:3,3]
Jn=acc(js,b,pr['attributes']['JOINTS_0']).astype(int); Wt=acc(js,b,pr['attributes']['WEIGHTS_0'])
I=acc(js,b,pr['indices']).astype(int).reshape(-1,3)
key=np.round(P,5); u,inv=np.unique(key,axis=0,return_inverse=True); inv=inv.ravel()
E=inv[np.r_[I[:,[0,1]],I[:,[1,2]],I[:,[2,0]]]]; E=E[E[:,0]!=E[:,1]]
Lg=np.linalg.norm(u[E[:,0]]-u[E[:,1]],axis=1)
G=coo_matrix((Lg,(E[:,0],E[:,1])),shape=(len(u),len(u))).tocsr(); G=G.maximum(G.T)
top=np.array(names)[Jn[np.arange(len(Jn)),Wt.argmax(1)]]
wp={n:W(J[i])[:3,3] for i,n in enumerate(names)}
newpos={}; report={}
Jn2=Jn.copy(); Wt2=Wt.copy()
def ss(x): x=np.clip(x,0,1); return x*x*(3-2*x)
for s,sg in [('Left',1),('Right',-1)]:
    armseed=np.unique(inv[(top==s+'Arm')&(P[:,1]>0.33)])
    bodyseed=np.unique(inv[np.isin(top,['Spine','Spine1','Spine2','Hips',s+'UpLeg',s+'Leg'])&(sg*P[:,2]<0.13)])
    armw=dijkstra(G,indices=armseed,min_only=True)<dijkstra(G,indices=bodyseed,min_only=True)
    arm=armw[inv]                                    # per original vertex
    lat=sg*P[:,2]
    def centre(y,h=0.03):
        q=P[arm&(abs(P[:,1]-y)<h)&(lat>0.19)]; return q.mean(0)
    tipy=P[arm,1].min()
    sh,el,wr=centre(0.47),centre(0.26),centre(0.04)
    tip=centre(tipy+0.03,0.03)
    newpos[s+'Arm'],newpos[s+'ForeArm'],newpos[s+'Hand']=sh,el,wr
    # arc-length parameter of each arm vertex along shoulder-elbow-wrist-tip polyline
    pts=[sh,el,wr,tip]; seg=[np.linalg.norm(pts[i+1]-pts[i]) for i in range(3)]; cum=np.r_[0,np.cumsum(seg)]
    best=np.full(len(P),np.inf); par_t=np.zeros(len(P))
    for i in range(3):
        a,bb=pts[i],pts[i+1]; d=bb-a; t=np.clip(((P-a)@d)/(d@d),0,1); q=a+np.outer(t,d); dist=np.linalg.norm(P-q,axis=1)
        m=dist<best; best[m]=dist[m]; par_t[m]=cum[i]+t[m]*seg[i]
    cand=arm&(P[:,1]<0.42)&((lat>0.17)|(P[:,1]<0.25))
    ramp=ss((0.42-P[:,1])/0.06)                       # 0 at armpit, 1 below 0.36
    eA,eW=cum[1],cum[2]
    wF=ss((par_t-(eA-0.035))/0.07); wH=ss((par_t-(eW-0.025))/0.05)
    wArm=1-wF; wFore=wF*(1-wH); wHand=wF*wH
    ia,iff,ih=jid[s+'Arm'],jid[s+'ForeArm'],jid[s+'Hand']
    for v in np.where(cand)[0]:
        new={ia:wArm[v],iff:wFore[v],ih:wHand[v]}
        old={int(j):float(w) for j,w in zip(Jn[v],Wt[v]) if w>0}
        r=ramp[v]; mix={}
        for j,w in old.items(): mix[j]=mix.get(j,0)+w*(1-r)
        for j,w in new.items(): mix[j]=mix.get(j,0)+w*r
        it=sorted(mix.items(),key=lambda x:-x[1])[:4]; tot=sum(w for _,w in it)
        Jn2[v]=[j for j,_ in it]+[0]*(4-len(it)); Wt2[v]=[w/tot for _,w in it]+[0]*(4-len(it))
    # vertices outside the arm that still carry weight on this side's forearm/hand chain: drop it
    chain={jid[n] for n in names if n.startswith(s+'Hand') or n==s+'ForeArm'} | {jid[n] for n in names if n.startswith('bone_') and (nodes[par[J[jid[n]]]]['name'].split(':')[-1].startswith(s+'Hand') or nodes[par[J[jid[n]]]]['name'].split(':')[-1].startswith('bone_'))}
    stray=0
    for v in np.where(~arm)[0]:
        ws=[(int(j),float(w)) for j,w in zip(Jn2[v],Wt2[v]) if w>0]
        if any(j in chain for j,_ in ws):
            keep=[(j,w) for j,w in ws if j not in chain]
            if not keep: continue
            stray+=1; tot=sum(w for _,w in keep)
            Jn2[v]=[j for j,_ in keep]+[0]*(4-len(keep)); Wt2[v]=[w/tot for _,w in keep]+[0]*(4-len(keep))
    report[s]=dict(arm_verts=int(arm.sum()),reweighted=int(cand.sum()),stray_cleaned=stray,shoulder=sh.round(3).tolist(),elbow=el.round(3).tolist(),wrist=wr.round(3).tolist(),tip=tip.round(3).tolist(),upper_arm_m=round(seg[0],3),forearm_m=round(seg[1],3),hand_m=round(seg[2],3))
# move joints (translations only, rotations kept); children of moved joints keep their world offset from their parent's new place
oldw={n:wp[n].copy() for n in names}; target={}
order=sorted(range(len(J)),key=lambda i:len([0 for _ in iter(lambda c=[J[i]]:(c.__setitem__(0,par.get(c[0])) or c[0]),None)]))
for i in order:
    n=names[i]
    if n in newpos: target[n]=newpos[n]
    else:
        pk=par.get(J[i]); pn=nodes[pk]['name'].split(':')[-1] if pk is not None else None
        target[n]=target[pn]+(oldw[n]-oldw[pn]) if pn in target else oldw[n]
for i in order:
    k=J[i]; n=nodes[k]; assert 'matrix' not in n
    PW=W(par[k]) if k in par else np.eye(4)
    lt=np.linalg.inv(PW)@np.r_[target[names[i]],1]; n['translation']=[float(x) for x in lt[:3]]
bb=bytearray(b)
def put(ai,arr):
    a=js['accessors'][ai]; bv=js['bufferViews'][a['bufferView']]; rs=arr.itemsize*arr.shape[1]; st=bv.get('byteStride') or rs
    o=bv.get('byteOffset',0)+a.get('byteOffset',0); arr=np.ascontiguousarray(arr)
    for k in range(arr.shape[0]): bb[o+k*st:o+k*st+rs]=arr[k].tobytes()
put(pr['attributes']['JOINTS_0'],Jn2.astype({5123:np.uint16,5121:np.uint8}[js['accessors'][pr['attributes']['JOINTS_0']]['componentType']]))
put(pr['attributes']['WEIGHTS_0'],Wt2.astype(np.float32))
sk=js['skins'][0]; put(sk['inverseBindMatrices'],np.array([np.linalg.inv(W(j)).T.reshape(-1) for j in J],dtype=np.float32))
J1=json.dumps(js,separators=(',',':')).encode(); J1+=b' '*((4-len(J1)%4)%4); B1=bytes(bb); B1+=b'\0'*((4-len(B1)%4)%4)
open(out,'wb').write(b'glTF'+struct.pack('<II',2,12+8+len(J1)+8+len(B1))+struct.pack('<I4s',len(J1),b'JSON')+J1+struct.pack('<I4s',len(B1),b'BIN\x00')+B1)
print(json.dumps(report,indent=1))
