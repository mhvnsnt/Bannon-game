# hipfix.py src dst [K=0.5] [WMIN=0.06] : re-centred, radius-scaled pelvis/thigh blend at each hip (lap and buttock crease)
import sys,json,struct,numpy as np
import os as _o; _o.environ.setdefault('FOLD',_o.path.dirname(_o.path.abspath(__file__)))
src,dst=sys.argv[1],sys.argv[2];K=float(sys.argv[3]) if len(sys.argv)>3 else 1.0;WMIN=float(sys.argv[4]) if len(sys.argv)>4 else 0.10
sys.argv=['x',src]
exec(open(__import__('os').path.join(__import__('os').environ.get('FOLD') or __import__('os').path.dirname(__import__('os').path.abspath(__import__('sys').argv[0])),'weights.py')).read().split("print(p,'verts'")[0])
nb=len(names);W=np.zeros((len(P),nb))
for k in range(JI.shape[1]): np.add.at(W,(np.arange(len(P)),JI[:,k]),WT[:,k])
NI={n:i for i,n in enumerate(names)}
cloth=acc(js,b,A['_CLOTH']).ravel() if '_CLOTH' in A else np.zeros(len(P))
def sm(x): x=np.clip(x,0,1);return x*x*(3-2*x)
def segd(X,a,b):
    u=b-a;t=np.clip(((X-a)@u)/(u@u),0,1);return np.linalg.norm(X-(a+np.outer(t,u)),axis=1)
rep={};H=NI['Hips'];hips=bp['Hips']
LAT=bp['LeftUpLeg']-bp['RightUpLeg'];LAT[1]=0;LAT/=np.linalg.norm(LAT)
for sd,sg in [('Left',1),('Right',-1)]:
    a,e=NI[sd+'UpLeg'],NI[sd+'Leg'];Hj=bp[sd+'UpLeg'];Kj=bp[sd+'Leg']
    ut=(Kj-Hj)/np.linalg.norm(Kj-Hj);up=np.array([0,1.0,0])
    n=ut-up;n/=np.linalg.norm(n)   # bisector between "up the pelvis" and "down the thigh"
    d=(P-Hj)@n;perp=segd(P,Hj-0.15*up,Kj)
    SP=[NI[x] for x in ['Spine','Spine1'] if x in NI]
    mix=(W[:,a]>0.02)&(P[:,1]<Hj[1]+0.15)&(sg*((P-hips)@LAT)>-0.02)&(cloth<0.01)
    rep[sd+'_spine_thigh_mixes_moved_to_hips']=int((mix&(W[:,SP].sum(1)>0.02)).sum())
    for j in SP: W[mix,H]+=W[mix,j];W[mix,j]=0
    pair=W[:,H]+W[:,a]
    side=sg*((P-hips)@LAT)>-0.02
    m=(pair>0.5)&side&(np.linalg.norm(P-Hj,axis=1)<0.30)&(cloth<0.01)&(W[:,a]+W[:,H]>=W.sum(1)*0.5)
    w=np.maximum(WMIN,K*perp[m]);t=sm((d[m]+w)/(2*w))
    pm=pair[m];W[np.where(m)[0],a]=pm*t;W[np.where(m)[0],H]=pm*(1-t)
    rep[sd+'_hip_verts_reblended']=int(m.sum())
idx=np.argsort(-W,axis=1)[:,:4];wv=np.take_along_axis(W,idx,1);wv/=wv.sum(1,keepdims=True)
blob=bytearray(b)
def add(arr,ctype,typ,target=None):
    while len(blob)%4: blob.append(0)
    o=len(blob);raw=np.ascontiguousarray(arr).tobytes();blob.extend(raw)
    bv={'buffer':0,'byteOffset':o,'byteLength':len(raw)}
    if target: bv['target']=target
    js['bufferViews'].append(bv);js['accessors'].append({'bufferView':len(js['bufferViews'])-1,'componentType':ctype,'count':len(arr),'type':typ});return len(js['accessors'])-1
A['JOINTS_0']=add(idx.astype(np.uint16),5123,'VEC4',34962)
A['WEIGHTS_0']=add(wv.astype(np.float32),5126,'VEC4',34962)
js['buffers'][0]['byteLength']=len(blob)
out=json.dumps(js,separators=(',',':')).encode();out+=b' '*((4-len(out)%4)%4);blob+=b'\0'*((4-len(blob)%4)%4)
with open(dst,'wb') as fo:
    fo.write(struct.pack('<4sII',b'glTF',2,12+8+len(out)+8+len(blob)));fo.write(struct.pack('<I4s',len(out),b'JSON'));fo.write(out);fo.write(struct.pack('<I4s',len(blob),b'BIN\0'));fo.write(blob)
json.dump(rep,open(dst+'.json','w'),indent=1);print(rep)
