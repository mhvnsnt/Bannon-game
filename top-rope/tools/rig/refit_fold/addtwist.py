# Add ForeArmTwist bones (mid-forearm, child of ForeArm) and hand half of each forearm's skin to them.
# The game drives each twist bone with half of the hand's roll about the forearm (twist_spread.js), which stops the
# "candy wrapper" pinch that plain linear blend skinning gives when the wrist rolls.
import sys,json,struct,numpy as np
from numpy.linalg import inv,norm
src,dst=sys.argv[1],sys.argv[2]
exec(open(__import__('os').path.join(__import__('os').environ.get('FOLD') or __import__('os').path.dirname(__import__('os').path.abspath(__import__('sys').argv[0])),'weights.py')).read().split("p=sys.argv[1]")[0])
js,b=load(src);nodes=js['nodes'];sk=js['skins'][0];J=sk['joints']
names=[nodes[j]['name'].replace('mixamorig:','') for j in J];NI={n:i for i,n in enumerate(names)}
IBM=acc(js,b,sk['inverseBindMatrices']).reshape(-1,4,4).transpose(0,2,1);bind=[inv(m) for m in IBM]
mn=[i for i,n in enumerate(nodes) if 'mesh' in n][0];prim=js['meshes'][nodes[mn]['mesh']]['primitives'][0];A=prim['attributes']
P=acc(js,b,A['POSITION']);JI=acc(js,b,A['JOINTS_0']).astype(int);WT=acc(js,b,A['WEIGHTS_0'])
nb=len(J);W=np.zeros((len(P),nb+2))
for c in range(4): np.add.at(W,(np.arange(len(P)),JI[:,c]),WT[:,c])
rep={}
for k,sd in enumerate(['Left','Right']):
    f,h=NI[sd+'ForeArm'],NI[sd+'Hand'];E=bind[f][:3,3];H=bind[h][:3,3];u=(H-E)/norm(H-E);L=norm(H-E)
    t=np.clip(((P-E)@u)/L,0,1);s=np.clip((t-0.15)/0.7,0,1);s=s*s*(3-2*s)
    move=W[:,f]*s;W[:,f]-=move;W[:,nb+k]=move
    # new joint node: child of ForeArm at mid forearm, same orientation as ForeArm
    Bw=bind[f].copy();Bw[:3,3]=E+u*L*0.5;loc=inv(bind[f])@Bw
    nodes.append({'name':sd+'ForeArmTwist','translation':loc[:3,3].tolist(),'rotation':[0,0,0,1]})
    ni=len(nodes)-1;nodes[J[f]].setdefault('children',[]).append(ni);J.append(ni);bind.append(Bw)
    rep[sd]=dict(verts_sharing_twist=int((move>0.01).sum()))
idx=np.argsort(-W,axis=1)[:,:4];wv=np.take_along_axis(W,idx,1);wv/=wv.sum(1,keepdims=True)
blob=bytearray(b)
def add(arr,ctype,typ,target=None):
    while len(blob)%4: blob.append(0)
    o=len(blob);raw=np.ascontiguousarray(arr).tobytes();blob.extend(raw)
    bv={'buffer':0,'byteOffset':o,'byteLength':len(raw)}
    if target: bv['target']=target
    js['bufferViews'].append(bv);js['accessors'].append({'bufferView':len(js['bufferViews'])-1,'componentType':ctype,'count':len(arr),'type':typ});return len(js['accessors'])-1
A['JOINTS_0']=add(idx.astype(np.uint16),5123,'VEC4',34962);A['WEIGHTS_0']=add(wv.astype(np.float32),5126,'VEC4',34962)
sk['inverseBindMatrices']=add(np.array([inv(m).T for m in bind]).astype(np.float32).reshape(-1,16),5126,'MAT4')
js['buffers'][0]['byteLength']=len(blob)
out=json.dumps(js,separators=(',',':')).encode();out+=b' '*((4-len(out)%4)%4);blob+=b'\0'*((4-len(blob)%4)%4)
with open(dst,'wb') as fo:
    fo.write(struct.pack('<4sII',b'glTF',2,12+8+len(out)+8+len(blob)));fo.write(struct.pack('<I4s',len(out),b'JSON'));fo.write(out);fo.write(struct.pack('<I4s',len(blob),b'BIN\0'));fo.write(blob)
print(json.dumps(rep))
