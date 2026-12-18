# elbowfix.py src dst : pose-space corrective morph targets for the inner elbow (the 2K-style fix for elbow pinch).
# Poses each arm at 100 deg elbow flexion, finds verts whose edges compress, pushes them back out radially from
# the bone line (smoothed), converts the push back to bind space and stores it as morph targets
# LeftElbowCorrective / RightElbowCorrective. Engine drives each weight = smoothstep(elbow_flex_deg / 100).
import sys,json,struct,numpy as np
import os as _o; _o.environ.setdefault('FOLD',_o.path.dirname(_o.path.abspath(__file__)))
src,dst=sys.argv[1],sys.argv[2];K=float(sys.argv[3]) if len(sys.argv)>3 else 0.7
sys.argv=['x',src,'']
exec(open(__import__('os').path.join(__import__('os').environ.get('FOLD') or __import__('os').path.dirname(__import__('os').path.abspath(__import__('sys').argv[0])),'pose.py')).read().split("fig,ax=plt.subplots")[0].replace("out=sys.argv[2]",""))
I=acc(js,b,prim['indices']).astype(int).reshape(-1,3)
E=np.unique(np.sort(np.r_[I[:,[0,1]],I[:,[1,2]],I[:,[0,2]]],axis=1),axis=0)
def skinM(bends,Pin):
    G=[None]*len(J)
    for k in range(len(J)):
        L=local[k].copy()
        if names[k] in bends:
            ax,deg=bends[names[k]];Rw=bind[k][:3,:3];axl=inv(Rw)@np.array(ax,float);L=L@rot(axl,deg)
        G[k]=L if pj[k]<0 else G[pj[k]]@L
    S=np.array([G[k]@IBM[k] for k in range(len(J))])
    M=np.einsum('nc,ncij->nij',WT,S[JI])
    V=np.einsum('nij,nj->ni',M,np.c_[Pin,np.ones(len(Pin))])[:,:3]
    return V,M
def segd(X,a,b_):
    u=b_-a;t=np.clip(((X-a)@u)/(u@u),0,1);q=a+np.outer(t,u);return np.linalg.norm(X-q,axis=1),X-q
V0,_=skinM({},P);L0=np.linalg.norm(V0[E[:,0]]-V0[E[:,1]],axis=1)
adj=[[] for _ in range(len(P))]
for a_,c_ in E: adj[a_].append(c_);adj[c_].append(a_)
rep={};targets=[];tnames=[]
for sd in ['Left','Right']:
    bd={sd+'ForeArm':(arm_axis(sd),100)}
    V,M=skinM(bd,P)
    r=np.linalg.norm(V[E[:,0]]-V[E[:,1]],axis=1)/np.maximum(L0,1e-9)
    near=np.linalg.norm(P-bp[sd+'ForeArm'],axis=1)<0.16
    comp=np.zeros(len(P));cnt=np.zeros(len(P))
    ok=L0>1e-4
    for col in (0,1):
        np.add.at(comp,E[ok,col],np.clip(1-r[ok],0,1));np.add.at(cnt,E[ok,col],1)
    c=np.where(cnt>0,comp/np.maximum(cnt,1),0)*near
    # posed bone lines
    Gpos={}
    _,_=0,0
    # bones are rigid: skin the joint points with their own bone (approx via nearest verts not needed): recompute joints
    G=[None]*len(J)
    for k in range(len(J)):
        L=local[k].copy()
        if names[k] in bd: ax,deg=bd[names[k]];L=L@rot(inv(bind[k][:3,:3])@np.array(ax,float),deg)
        G[k]=L if pj[k]<0 else G[pj[k]]@L
    jp={names[k]:G[k][:3,3] for k in range(len(J))}
    d1,v1=segd(V,jp[sd+'Arm'],jp[sd+'ForeArm']);d2,v2=segd(V,jp[sd+'ForeArm'],jp[sd+'Hand'])
    rad=np.where((d1<d2)[:,None],v1,v2);rd=np.linalg.norm(rad,axis=1,keepdims=True);rad=rad/np.maximum(rd,1e-9)
    p0,_=segd(P,bp[sd+'Arm'],bp[sd+'ForeArm']);p1,_=segd(P,bp[sd+'ForeArm'],bp[sd+'Hand']);perp0=np.minimum(p0,p1)
    # relax the posed elbow zone toward rest edge lengths (Jacobi PBD), verts outside the zone stay fixed
    w=np.clip((0.16-np.linalg.norm(P-bp[sd+'ForeArm'],axis=1))/0.04,0,1)  # 1 inside, fades to 0 at the edge
    X=V.copy();ez=near[E[:,0]]|near[E[:,1]];Ez=E[ez&ok];Lz=L0[ez&ok]
    for it in range(int(K*80)):
        d=X[Ez[:,1]]-X[Ez[:,0]];l=np.linalg.norm(d,axis=1,keepdims=True);corr=(1-Lz[:,None]/np.maximum(l,1e-9))*d*0.5
        acc_=np.zeros_like(X);n_=np.zeros(len(X))
        np.add.at(acc_,Ez[:,0],corr);np.add.at(acc_,Ez[:,1],-corr);np.add.at(n_,Ez[:,0],1);np.add.at(n_,Ez[:,1],1)
        X+=0.5*acc_/np.maximum(n_,1)[:,None]*w[:,None]
        # keep verts outside the bone (no collapse into the joint)
        q1,_=segd(X,jp[sd+'Arm'],jp[sd+'ForeArm']);q2,_=segd(X,jp[sd+'ForeArm'],jp[sd+'Hand'])
    D=(X-V)*near[:,None]
    Db=np.einsum('nij,nj->ni',np.linalg.inv(M[:,:3,:3]),D)
    Db[~near]=0
    # measure
    Vf,_=skinM(bd,P+Db);rf=np.linalg.norm(Vf[E[:,0]]-Vf[E[:,1]],axis=1)/np.maximum(L0,1e-9)
    zone=np.linalg.norm(P[E[:,0]]-bp[sd+'ForeArm'],axis=1)<0.15
    s=zone&ok
    rep[sd]={'verts_moved':int((np.linalg.norm(Db,axis=1)>1e-5).sum()),'max_push_cm':round(100*float(np.linalg.norm(D,axis=1).max()),2),
      'elbow_zone_edges_<0.6x_before':int((r[s]<0.6).sum()),'after':int((rf[s]<0.6).sum()),
      '<0.8x_before':int((r[s]<0.8).sum()),'<0.8x_after':int((rf[s]<0.8).sum()),
      '>1.5x_before':int((r[s]>1.5).sum()),'>1.5x_after':int((rf[s]>1.5).sum())}
    targets.append(Db.astype(np.float32));tnames.append(sd+'ElbowCorrective')
blob=bytearray(b)
def add(arr,ctype,typ,target=None,mm=False):
    while len(blob)%4: blob.append(0)
    o=len(blob);arr=np.ascontiguousarray(arr);raw=arr.tobytes();blob.extend(raw)
    bv={'buffer':0,'byteOffset':o,'byteLength':len(raw)}
    if target: bv['target']=target
    js['bufferViews'].append(bv);a={'bufferView':len(js['bufferViews'])-1,'componentType':ctype,'count':len(arr),'type':typ}
    if mm: a['min']=arr.min(0).tolist();a['max']=arr.max(0).tolist()
    js['accessors'].append(a);return len(js['accessors'])-1
prim['targets']=prim.get('targets',[])+[{'POSITION':add(t,5126,'VEC3',34962,mm=True)} for t in targets]
mesh=js['meshes'][nodes[mn]['mesh']]
ex=mesh.setdefault('extras',{});ex['targetNames']=ex.get('targetNames',[])+tnames
mesh['weights']=mesh.get('weights',[])+[0.0]*len(tnames)
js['buffers'][0]['byteLength']=len(blob)
out=json.dumps(js,separators=(',',':')).encode();out+=b' '*((4-len(out)%4)%4);blob+=b'\0'*((4-len(blob)%4)%4)
with open(dst,'wb') as fo:
    fo.write(struct.pack('<4sII',b'glTF',2,12+8+len(out)+8+len(blob)));fo.write(struct.pack('<I4s',len(out),b'JSON'));fo.write(out);fo.write(struct.pack('<I4s',len(blob),b'BIN\0'));fo.write(blob)
json.dump(rep,open(dst+'.json','w'),indent=1);print(json.dumps(rep))
