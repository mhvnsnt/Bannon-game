"""Stand-in hand fix (GOLEM, ZEPHYR, KAGE, MORTUS, RONIN _rigged_fullsize).

Found Dec 18: these 22-part stand-ins weight the fist to the ForeArm bone, so the
hand never turns at the wrist and no vertex follows LeftHand/RightHand (the hand
gate reports 0 hand vertices). This moves every forearm-piece vertex that lies
past the wrist joint (projected on the elbow->wrist axis) to the Hand bone, with
a short 2 cm blend so the wrist bends instead of tearing.

usage: python3 handfix.py in.glb out.glb
Rewrites JOINTS_0/WEIGHTS_0 in place in the interleaved buffer (same layout).
"""
import sys,os,json,struct,numpy as np
sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','work','local_dec18','rig'))
from measure import load,acc
src,dst=sys.argv[1],sys.argv[2]
js,b=load(src); b=bytearray(b)
sk=js['skins'][0]; names=[js['nodes'][j]['name'] for j in sk['joints']]
IB=acc(js,bytes(b),sk['inverseBindMatrices']).reshape(-1,4,4).transpose(0,2,1)
pos=np.array([np.linalg.inv(m)[:3,3] for m in IB])
BLEND=0.02; moved={}
for side in ('Left','Right'):
    fa,hd=names.index(side+'ForeArm'),names.index(side+'Hand')
    e,w=pos[fa],pos[hd]; ax=(w-e)/np.linalg.norm(w-e); L=np.linalg.norm(w-e)
    n=0
    for p in js['meshes'][0]['primitives']:
        aj,aw=js['accessors'][p['attributes']['JOINTS_0']],js['accessors'][p['attributes']['WEIGHTS_0']]
        J=acc(js,bytes(b),p['attributes']['JOINTS_0']).astype(int);W=acc(js,bytes(b),p['attributes']['WEIGHTS_0'])
        P=acc(js,bytes(b),p['attributes']['POSITION'])
        own=(J[:,0]==fa)&(W[:,0]>0.99)
        if not own.any(): continue
        t=(P-e)@ax-L                      # metres past the wrist
        h=np.clip((t+BLEND/2)/BLEND,0,1)  # 0 before wrist, 1 past it
        sel=own&(h>0)
        for v in np.where(sel)[0]:
            J[v]=[fa,hd,0,0]; W[v]=[1-h[v],h[v],0,0]; n+=1
        for arr,a in ((J.astype(np.uint8 if aj['componentType']==5121 else np.uint16),aj),(W.astype(np.float32),aw)):
            bv=js['bufferViews'][a['bufferView']]; o=bv.get('byteOffset',0)+a.get('byteOffset',0); st=bv.get('byteStride') or arr.itemsize*4
            for i in range(len(arr)): b[o+i*st:o+i*st+arr.itemsize*4]=arr[i].tobytes()
    moved[side]=n
# write glb (same JSON, new BIN)
J=json.dumps(js,separators=(',',':')).encode(); J+=b' '*((4-len(J)%4)%4); B=bytes(b)+b'\0'*((4-len(b)%4)%4)
out=struct.pack('<III',0x46546C67,2,28+len(J)+len(B))+struct.pack('<II',len(J),0x4E4F534A)+J+struct.pack('<II',len(B),0x004E4942)+B
open(dst,'wb').write(out); print('verts moved to Hand:',moved)
