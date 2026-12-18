# clothsplit.py src dst : free the cloth coat (_CLOTH verts) from the shins and feet.
# Kiko (Dec 18): Savi's stills showed a thin strip from the coat's front hem down to the boot, and a strip between the
# legs mid-walk. Cause (fact, measured): 129 coat verts still carried shin/foot weight and 95 triangles joined a coat
# vert to a shin/foot-owned vert, so when the knee bends the coat hem is dragged to the boot. Fix:
#  1) coat verts: any shin/foot/toe weight moves to the same side's UpLeg (the coat may follow the thigh, never the shin).
#  2) bridge triangles (a coat corner and a shin/foot-owned corner) go to the side most of their corners are on; a
#     corner from the other side gets its own copy, weighted like its neighbours on the triangle's side, with _CLOTH set
#     like them too (coat copies stay cloth, shin copies are not cloth). The coat edge stays closed in rest pose.
#  3) centre blend: coat verts near the body's centre line had left-thigh weight on one side and right-thigh weight on
#     the other with nothing between, so a walking stride tore the coat down the middle (Savi's strip between the legs).
#     OFF by default (CS_CENTER=0): measured Dec 18 it cut walk stretch only 265 -> 240 and raised sit stretch 325 -> 426.
#     Within CS_CENTER metres of the centre line, each coat vert's thigh share is scaled by
#     (distance / CS_CENTER) and the rest goes to Hips, so the two sides meet through the hips.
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
CL=acc(js,b,A['_CLOTH']).reshape(-1).copy()
src_v=[];newW=[];newC=[];rep={'cloth_verts_shin_weight_moved':0,'bridge_tris':0,'verts_split':0,'verts_before':int(len(P))}
Pn=len(P)
for side_name in ['Left','Right']:
    low=[i for i,n in enumerate(names) if n.startswith(side_name) and any(k in n for k in ['Leg','Foot','Toe']) and 'UpLeg' not in n]
    up=names.index(side_name+'UpLeg')
    m=(CL>0)&(W[:,low].sum(1)>0)
    W[m,up]+=W[np.ix_(m,low)].sum(1);W[np.ix_(m,low)]=0
    rep['cloth_verts_shin_weight_moved']+=int(m.sum())
import os
CW=float(os.environ.get('CS_CENTER','0'))  # off by default: measured worse, see README
LAT=bp['LeftUpLeg']-bp['RightUpLeg'];LAT[1]=0;LAT/=np.linalg.norm(LAT);HP=bp['Hips']
d=np.abs((P-HP)@LAT);f=np.clip(d/max(CW,1e-9),0,1)
hi=names.index('Hips');ups=[names.index('LeftUpLeg'),names.index('RightUpLeg')]
m=(CL>0)&(d<CW)&(W[:,ups].sum(1)>0)
moved=W[np.ix_(m,ups)]*(1-f[m,None]);W[np.ix_(m,ups)]-=moved;W[m,hi]+=moved.sum(1)
rep['cloth_verts_centre_blended']=int(m.sum())
LOWALL=[i for i,n in enumerate(names) if any(k in n for k in ['Leg','Foot','Toe']) and 'UpLeg' not in n]
for _ in [0]:
    Wc=W;isA=CL>0;isL=(~isA)&(Wc[:,LOWALL].sum(1)>0.5)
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
                    cache[key]=Pn+len(src_v);src_v.append(v);newW.append(Wc[own].mean(0));newC.append(float(CL[own].mean()))
                I[ti,c]=cache[key]
    rep['bridge_tris']+=int(bridge.sum())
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
    if k=='_CLOTH' and len(src_v): x[Pn:,0]=newC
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
