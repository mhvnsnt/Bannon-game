# Per-joint skeleton refit: move each joint so it sits where the reference body's joint sits relative to the verts it drives.
import json,struct,sys,numpy as np
sys.path.insert(0,__import__('os').path.dirname(__file__)); from measure_rig import load,acc,trs
def info(p):
    js,b=load(p); nodes=js['nodes']; par={}
    for i,n in enumerate(nodes):
        for c in n.get('children',[]): par[c]=i
    def world(i,W={}):
        M=trs(nodes[i]); return world(par[i])@M if i in par else M
    sk=js['skins'][0]; J=sk['joints']; names=[nodes[j]['name'] for j in J]
    wp=np.array([world(j)[:3,3] for j in J])
    cen={}
    for mi,n in enumerate(nodes):
        if 'mesh' not in n or 'skin' not in n: continue
        Mw=world(mi)
        for pr in js['meshes'][n['mesh']]['primitives']:
            P=acc(js,b,pr['attributes']['POSITION']); Jn=acc(js,b,pr['attributes']['JOINTS_0']).astype(int); Wt=acc(js,b,pr['attributes']['WEIGHTS_0'])
            top=Jn[np.arange(len(Jn)),Wt.argmax(1)]; Pw=(Mw[:3,:3]@P.T).T+Mw[:3,3]
            for j in np.unique(top): cen.setdefault(j,[]).append(Pw[top==j])
    cen={j:np.concatenate(v) for j,v in cen.items()}
    return js,b,nodes,par,J,names,wp,cen,world
ref,tgt,out=sys.argv[1:4]
_,_,_,_,_,rn,rwp,rcen,_=info(ref)
js,b,nodes,par,J,names,wp,cen,world=info(tgt)
rid={n:i for i,n in enumerate(rn)}
# global scale from mesh heights
def H(c): a=np.concatenate(list(c.values())); return a[:,1].max()-a[:,1].min()
s=H(cen)/H(rcen); print('height scale',round(s,4))
new=wp.copy(); moved=np.zeros(len(J),bool)
for i,n in enumerate(names):
    if n in rid and i in cen and rid[n] in rcen and len(cen[i])>=50 and len(rcen[rid[n]])>=50:
        off=rwp[rid[n]]-rcen[rid[n]].mean(0)
        new[i]=cen[i].mean(0)+off*s; moved[i]=True
# joints not moved: keep their offset from the nearest moved ancestor, scaled
jidx={j:i for i,j in enumerate(J)}
def anc(i):
    k=J[i]
    while k in par:
        k=par[k]
        if k in jidx and moved[jidx[k]]: return jidx[k]
    return None
for i in range(len(J)):
    if not moved[i]:
        a=anc(i)
        new[i]= new[a]+(wp[i]-wp[a])*s if a is not None else wp[i]
print('joints moved from mesh',int(moved.sum()),'of',len(J),' mean shift %.3f m max %.3f m'%(np.linalg.norm(new-wp,axis=1).mean(),np.linalg.norm(new-wp,axis=1).max()))
# write local translations, keeping rotations; nodes must be TRS
order=sorted(range(len(J)),key=lambda i:len([1 for _ in iter(lambda c=[J[i]]: (c.__setitem__(0,par.get(c[0])) or c[0]) ,None)]))
Wn={}
def W(k):
    if k in Wn: return Wn[k]
    M=trs(nodes[k]); M=W(par[k])@M if k in par else M; Wn[k]=M; return M
for i in order:
    k=J[i]; n=nodes[k]; assert 'matrix' not in n
    PW=W(par[k]) if k in par else np.eye(4)
    lt=np.linalg.inv(PW)@np.r_[new[i],1]
    n['translation']=[float(x) for x in lt[:3]]; Wn.clear()
# inverse bind matrices
sk=js['skins'][0]; a=js['accessors'][sk['inverseBindMatrices']]; bv=js['bufferViews'][a['bufferView']]
o=bv.get('byteOffset',0)+a.get('byteOffset',0)
IB=np.array([np.linalg.inv(W(j)).T.reshape(-1) for j in J],dtype=np.float32)
bb=bytearray(b); bb[o:o+IB.nbytes]=IB.tobytes()
J1=json.dumps(js,separators=(',',':')).encode(); J1+=b' '*((4-len(J1)%4)%4); B1=bytes(bb); B1+=b'\0'*((4-len(B1)%4)%4)
open(out,'wb').write(b'glTF'+struct.pack('<II',2,12+8+len(J1)+8+len(B1))+struct.pack('<I4s',len(J1),b'JSON')+J1+struct.pack('<I4s',len(B1),b'BIN\x00')+B1)
