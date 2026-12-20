#!/usr/bin/env python3
"""Pre-align decimated GLB mesh space to joint space when mesh width axis is Z
(rotated bind space, e.g. kronos/kinpo class) while joints span X.
Rotates mesh-node world by Ry(theta) mapping mesh facing (feet toe asymmetry)
onto joint facing (toe-foot). No-op otherwise. Usage: prealign.py in.glb out.glb"""
import struct,json,sys,math
import numpy as np
sys.path.insert(0,'.')
from decimate import load, acc_float, worlds
inp,outp=sys.argv[1],sys.argv[2]
j,binb=load(inp); W=worlds(j)
prim=j['meshes'][0]['primitives'][0]
mi=next(i for i,n in enumerate(j['nodes']) if 'mesh' in n)
pos=acc_float(j,binb,prim['attributes']['POSITION']); M=W[mi]
pw=pos@M[:3,:3].T+M[:3,3]
span=pw.max(0)-pw.min(0)
names={n.get('name'):i for i,n in enumerate(j['nodes'])}
def jpos(*cands):
    for c in cands:
        if c in names: return W[names[c]][:3,3]
    return None
lh=jpos('LeftHand','mixamorig:LeftHand'); rh=jpos('RightHand','mixamorig:RightHand')
toe=jpos('LeftToeBase','mixamorig:LeftToeBase'); foot=jpos('LeftFoot','mixamorig:LeftFoot')
joint_span_x=abs(lh[0]-rh[0]) if lh is not None and rh is not None else 0
info={'meshSpan':[round(float(s),3) for s in span],'jointHandSpanX':round(float(joint_span_x),3),'rotated':False}
if span[2]>span[0]*1.5 and joint_span_x>span[2]*0.5:
    # mesh facing along +/-X from feet asymmetry (toe side extends further)
    # Rotated bind-space class (49-joint Tripo template, identical joint positions
    # across kronos/kinpo/skull/purple_rain): mesh facing is +X. Feet-asymmetry
    # sign is unreliable (purple_rain heeled boots flipped it -> front/back swap,
    # caught on contact sheet 2026-12-18); template convention is the ground truth.
    f_mesh=np.array([1.0,0.0])
    if toe is not None and foot is not None:
        f_joint=np.array([toe[0]-foot[0],toe[2]-foot[2]]); f_joint/=np.linalg.norm(f_joint)
    else: f_joint=np.array([0.0,1.0])
    # Ry(theta): x'=x cos+z sin ; z'=-x sin+z cos. Solve theta mapping f_mesh->f_joint
    a1=math.atan2(-f_mesh[1],f_mesh[0]); a2=math.atan2(-f_joint[1],f_joint[0])
    theta=round((a2-a1)/(math.pi/2))*(math.pi/2)  # snap: bind-space rotation is axis-aligned
    c,s=math.cos(theta),math.sin(theta)
    Ry=np.eye(4); Ry[0,0]=c; Ry[0,2]=s; Ry[2,0]=-s; Ry[2,2]=c
    parent={ch:i for i,n in enumerate(j['nodes']) for ch in n.get('children',[])}
    pW=W[parent[mi]] if mi in parent else np.eye(4)
    new_local=np.linalg.inv(pW)@Ry@M
    node=j['nodes'][mi]
    for k in ('translation','rotation','scale'): node.pop(k,None)
    node['matrix']=[float(x) for x in new_local.T.reshape(-1)]
    info.update({'rotated':True,'thetaDeg':round(math.degrees(theta),1),
                 'fMesh':f_mesh.tolist(),'fJoint':[round(float(x),3) for x in f_joint]})
# write back (BIN unchanged)
jb=json.dumps(j).encode(); jb+=b' '*((4-len(jb)%4)%4)
bb=binb+b'\0'*((4-len(binb)%4)%4)
total=12+8+len(jb)+8+len(bb)
with open(outp,'wb') as fh:
    fh.write(struct.pack('<III',0x46546c67,2,total)); fh.write(struct.pack('<II',len(jb),0x4e4f534a)); fh.write(jb)
    fh.write(struct.pack('<II',len(bb),0x004e4942)); fh.write(bb)
print(json.dumps(info))
