# handsplit.py src dst : cut the hand/forearm away from the thigh/hips where a fused scan mesh joins them.
# Tripo/scan bodies are one closed surface: in rest pose the gloves touch the thighs, so some triangles have one
# corner that follows the hand and another that follows the thigh. When the arm lifts, those triangles stretch into
# the bands Savi saw (Titan, Brutus, Viper). Fix:
#  1) weight cleanup: a vertex with weight on both the hand/forearm chain (A) and the leg/hips chain (L) keeps only
#     the bigger group (renormalised), so no vertex follows both.
#  2) bridge triangles (one corner A-owned, one L-owned) go to the side most of their corners are on; a corner owned by
#     the other side gets its own copy (same position/normal/uv), weighted like its neighbours on the triangle's side.
#     Both surfaces stay closed in rest pose; nothing joins hand to thigh once the arm moves.
import sys,json,struct,numpy as np
import os as _o; _o.environ.setdefault('FOLD',_o.path.dirname(_o.path.abspath(__file__)))
src,dst=sys.argv[1],sys.argv[2]
sys.argv=['x',src]
exec(open(__import__('os').path.join(__import__('os').environ.get('FOLD') or __import__('os').path.dirname(__import__('os').path.abspath(__import__('sys').argv[0])),'weights.py')).read().split("print(p,'verts'")[0])
I=acc(js,b,prim['indices']).astype(np.int64).reshape(-1,3).copy()
nb=len(names);W=np.zeros((len(P),nb))
for k in range(JI.shape[1]): np.add.at(W,(np.arange(len(P)),JI[:,k]),WT[:,k])
def under(j,keys):
    while j is not None:
        if any(nodes[j]['name'].replace('mixamorig:','').startswith(k) for k in keys): return True
        j=par.get(j)
    return False
FORE=[i for i,j in enumerate(J) if under(j,['LeftForeArm','RightForeArm'])]
ARM=[i for i,j in enumerate(J) if under(j,['LeftArm','RightArm'])]
LEGS=[i for i,n in enumerate(names) if any(k in n for k in ['UpLeg','Leg','Foot','Toe']) or n=='Hips']
TORSO=LEGS+[i for i,n in enumerate(names) if n.startswith('Spine')]
# pairs that must never share a triangle: forearm/hand vs legs, hips and spine; whole arm vs legs and hips
import os
PAIRS=[(FORE,TORSO),(ARM,LEGS)] if os.environ.get("HS_PAIRS","all")=="all" else [(FORE,TORSO)]
src_v=[];newW=[];rep={'mixed_verts_cleaned':0,'bridge_tris':0,'verts_split':0,'verts_before':int(len(P))}
Pn=len(P)
for Aset,Lset in PAIRS:
    Wc=np.r_[W,np.array(newW).reshape(-1,nb)] if newW else W
    a=Wc[:,Aset].sum(1);l=Wc[:,Lset].sum(1)
    mixed=(a>0.02)&(l>0.02)
    Wc[np.ix_(mixed&(a>=l),Lset)]=0;Wc[np.ix_(mixed&(a<l),Aset)]=0
    Wc/=Wc.sum(1,keepdims=True)
    W=Wc[:Pn];newW=list(Wc[Pn:])
    isA=Wc[:,Aset].sum(1)>0.5;isL=Wc[:,Lset].sum(1)>0.5
    bridge=isA[I].any(1)&isL[I].any(1)
    side=np.where(isA[I].sum(1)>=isL[I].sum(1),1,0)
    cache={}
    for ti in np.where(bridge)[0]:
        t=I[ti].copy();armside=side[ti]==1
        own=[v for v in t if (isA[v] if armside else isL[v])]
        for c in range(3):
            v=t[c]
            if (isL[v] if armside else isA[v]):
                key=(v,armside)
                if key not in cache:
                    cache[key]=Pn+len(src_v);src_v.append(v if v<Pn else src_v[v-Pn]);newW.append(Wc[own].mean(0))
                I[ti,c]=cache[key]
    rep['mixed_verts_cleaned']+=int(mixed.sum());rep['bridge_tris']+=int(bridge.sum())
W2=W;I2=I
src_v=np.array(src_v,int);newW=np.array(newW).reshape(-1,nb)
rep['verts_split']=int(len(src_v));rep['verts_after']=int(len(P)+len(src_v))
Wall=np.r_[W2,newW];idx=np.argsort(-Wall,axis=1)[:,:4];wv=np.take_along_axis(Wall,idx,1);wv/=wv.sum(1,keepdims=True)
blob=bytearray(b)
def add(arr,ctype,typ,target=None,mm=False):
    while len(blob)%4: blob.append(0)
    o=len(blob);arr=np.ascontiguousarray(arr);raw=arr.tobytes();blob.extend(raw)
    bv={'buffer':0,'byteOffset':o,'byteLength':len(raw)}
    if target: bv['target']=target
    js['bufferViews'].append(bv);x={'bufferView':len(js['bufferViews'])-1,'componentType':ctype,'count':len(arr),'type':typ}
    if mm: x['min']=arr.min(0).tolist();x['max']=arr.max(0).tolist()
    js['accessors'].append(x);return len(js['accessors'])-1
newA={}
for k,ai in A.items():
    if k in ('JOINTS_0','WEIGHTS_0','JOINTS_1','WEIGHTS_1'): continue
    x=acc(js,b,ai);x=np.r_[x,x[src_v]].astype(np.float32)
    n=x.shape[1];newA[k]=add(x if n>1 else x[:,0],5126,{1:'SCALAR',2:'VEC2',3:'VEC3',4:'VEC4'}[n],34962,mm=(k=='POSITION'))
newA['JOINTS_0']=add(idx.astype(np.uint16),5123,'VEC4',34962)
newA['WEIGHTS_0']=add(wv.astype(np.float32),5126,'VEC4',34962)
prim['attributes']=newA
if prim.get('targets'):
    nt=[]
    for t in prim['targets']:
        d={}
        for k,ai in t.items():
            x=acc(js,b,ai);x=np.r_[x,x[src_v]].astype(np.float32);d[k]=add(x,5126,'VEC3',34962,mm=True)
        nt.append(d)
    prim['targets']=nt
prim['indices']=add(I2.ravel().astype(np.uint32),5125,'SCALAR',34963)
exec(open(__import__('os').path.join(__import__('os').environ.get('FOLD') or __import__('os').path.dirname(__import__('os').path.abspath(__import__('sys').argv[0])),'seamsplit.py')).read().split("# compact: drop unreferenced buffer data by rewriting only used bufferViews")[1].split("json.dump(rep")[0])
json.dump(rep,open(dst+'.json','w'),indent=1);print(rep)
