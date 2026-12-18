# seamsplit.py src dst : split the coat away from the legs where they share triangles.
# Triangles whose mean _CLOTH >= 0.5 are coat; a vertex used by coat AND body triangles, whose own weights are
# leg-owned (UpLeg/Leg/Foot > 0.5), gets a copy for the coat side: same position/normal/uv, weights = mean of its
# coat neighbours, _CLOTH = max of its coat neighbours. The waist (hips-owned verts) stays joined.
import sys,json,struct,numpy as np
import os as _o; _o.environ.setdefault('FOLD',_o.path.dirname(_o.path.abspath(__file__)))
src,dst=sys.argv[1],sys.argv[2]
sys.argv=['x',src]
exec(open(__import__('os').path.join(__import__('os').environ.get('FOLD') or __import__('os').path.dirname(__import__('os').path.abspath(__import__('sys').argv[0])),'weights.py')).read().split("print(p,'verts'")[0])
C=acc(js,b,A['_CLOTH'])[:,0]
I=acc(js,b,prim['indices']).astype(np.int64).reshape(-1,3)
nb=len(names);W=np.zeros((len(P),nb))
for k in range(JI.shape[1]): np.add.at(W,(np.arange(len(P)),JI[:,k]),WT[:,k])
legset=[i for i,n in enumerate(names) if any(k in n for k in ['UpLeg','Leg','Foot','Toe'])]
legw=W[:,legset].sum(1)
coat=C[I].mean(1)>=0.5
inC=np.zeros(len(P),bool);inC[I[coat].ravel()]=True
inB=np.zeros(len(P),bool);inB[I[~coat].ravel()]=True
seam=np.where(inC&inB&(legw>0.5))[0]
# coat neighbours of each seam vert
from collections import defaultdict
nbr=defaultdict(set)
for t in I[coat]:
    for a in t:
        for c in t:
            if a!=c: nbr[a].add(c)
newid={}
NW=[];NCL=[]
base=len(P)
for k,v in enumerate(seam):
    ns=[u for u in nbr[v] if C[u]>=0.5] or [u for u in nbr[v]]
    NW.append(W[ns].mean(0));NCL.append(max(C[ns].max(),0.5));newid[v]=base+k
NW=np.array(NW);NCL=np.array(NCL,np.float32)
I2=I.copy()
for ti in np.where(coat)[0]:
    for c in range(3):
        v=I2[ti,c]
        if v in newid: I2[ti,c]=newid[v]
# seam length (edges between two seam verts in coat tris)
E=np.unique(np.sort(np.r_[I[coat][:,[0,1]],I[coat][:,[1,2]],I[coat][:,[0,2]]],axis=1),axis=0)
ss=np.isin(E,seam).all(1);slen=np.linalg.norm(P[E[ss,0]]-P[E[ss,1]],axis=1).sum()
rep={'coat_tris':int(coat.sum()),'seam_verts_split':int(len(seam)),'seam_length_m':round(float(slen),3),'verts_before':int(len(P)),'verts_after':int(len(P)+len(seam))}
# rebuild every vertex attribute
Wall=np.r_[W,NW];idx=np.argsort(-Wall,axis=1)[:,:4];wv=np.take_along_axis(Wall,idx,1);wv/=wv.sum(1,keepdims=True)
blob=bytearray(b)
def add(arr,ctype,typ,target=None,mm=False):
    while len(blob)%4: blob.append(0)
    o=len(blob);arr=np.ascontiguousarray(arr);raw=arr.tobytes();blob.extend(raw)
    bv={'buffer':0,'byteOffset':o,'byteLength':len(raw)}
    if target: bv['target']=target
    js['bufferViews'].append(bv);a={'bufferView':len(js['bufferViews'])-1,'componentType':ctype,'count':len(arr),'type':typ}
    if mm: a['min']=arr.min(0).tolist();a['max']=arr.max(0).tolist()
    js['accessors'].append(a);return len(js['accessors'])-1
newA={}
for k,ai in A.items():
    if k in ('JOINTS_0','WEIGHTS_0','_CLOTH'): continue
    x=acc(js,b,ai);x=np.r_[x,x[seam]].astype(np.float32)
    n=x.shape[1];newA[k]=add(x if n>1 else x[:,0],5126,{1:'SCALAR',2:'VEC2',3:'VEC3',4:'VEC4'}[n],34962,mm=(k=='POSITION'))
newA['JOINTS_0']=add(idx.astype(np.uint16),5123,'VEC4',34962)
newA['WEIGHTS_0']=add(wv.astype(np.float32),5126,'VEC4',34962)
newA['_CLOTH']=add(np.r_[C.astype(np.float32),NCL],5126,'SCALAR',34962)
prim['attributes']=newA
prim['indices']=add(I2.ravel().astype(np.uint32),5125,'SCALAR',34963)
prim.pop('targets',None)
# compact: drop unreferenced buffer data by rewriting only used bufferViews
used=sorted({a['bufferView'] for a in js['accessors'] if 'bufferView' in a}|{im['bufferView'] for im in js.get('images',[]) if 'bufferView' in im})
keepacc=set()
def refs(o):
    if isinstance(o,dict):
        for k,v in o.items():
            if k in ('indices','inverseBindMatrices','input','output') and isinstance(v,int): keepacc.add(v)
            elif k=='attributes': keepacc.update(v.values())
            else: refs(v)
    elif isinstance(o,list):
        for v in o: refs(v)
refs({k:v for k,v in js.items() if k!='accessors'})
for t in [t for m in js['meshes'] for p_ in m['primitives'] for t in p_.get('targets',[])]: keepacc.update(t.values())
accmap={};accs=[]
for i,a in enumerate(js['accessors']):
    if i in keepacc: accmap[i]=len(accs);accs.append(a)
def remap(o):
    if isinstance(o,dict):
        for k,v in list(o.items()):
            if k in ('indices','inverseBindMatrices','input','output') and isinstance(v,int): o[k]=accmap[v]
            elif k=='attributes' or k=='targets_dummy': o[k]={kk:accmap[vv] for kk,vv in v.items()}
            elif k=='targets' and isinstance(v,list): o[k]=[{kk:accmap[vv] for kk,vv in t.items()} for t in v]
            else: remap(v)
    elif isinstance(o,list):
        for v in o: remap(v)
remap({k:v for k,v in js.items() if k!='accessors'})
js['accessors']=accs
usedbv=sorted({a['bufferView'] for a in accs if 'bufferView' in a}|{im['bufferView'] for im in js.get('images',[]) if 'bufferView' in im})
nb2=bytearray();bvmap={};bvs=[]
for i in usedbv:
    bv=dict(js['bufferViews'][i]);o=bv.get('byteOffset',0)
    while len(nb2)%4: nb2.append(0)
    data=blob[o:o+bv['byteLength']];bv['byteOffset']=len(nb2);nb2.extend(data);bvmap[i]=len(bvs);bvs.append(bv)
for a in accs:
    if 'bufferView' in a: a['bufferView']=bvmap[a['bufferView']]
for im in js.get('images',[]):
    if 'bufferView' in im: im['bufferView']=bvmap[im['bufferView']]
js['bufferViews']=bvs;blob=nb2
js['buffers'][0]['byteLength']=len(blob)
out=json.dumps(js,separators=(',',':')).encode();out+=b' '*((4-len(out)%4)%4);blob+=b'\0'*((4-len(blob)%4)%4)
with open(dst,'wb') as fo:
    fo.write(struct.pack('<4sII',b'glTF',2,12+8+len(out)+8+len(blob)));fo.write(struct.pack('<I4s',len(out),b'JSON'));fo.write(out);fo.write(struct.pack('<I4s',len(blob),b'BIN\0'));fo.write(blob)
json.dump(rep,open(dst+'.json','w'),indent=1);print(rep)
