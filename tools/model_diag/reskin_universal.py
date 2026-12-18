#!/usr/bin/env python3
"""Universal roster re-skin onto 175-joint WWE 2K26 skeleton.
Classes: Mixamo 58/52, plain-name 73/52/50/49/53/22 (DAZ/Tripo/UniRig),
SKEL_ (GTA), multi-primitive, quantized positions. Side mapped BY POSITION
vs facing (toe-foot vector), never by name alone (name-side is swapped in
Mixamo class - arm X-cross root). Facing rotated to +Z, feet to 0, height
normalized only when outside 1.2-2.3m. Weights split onto helpers.
Usage: reskin_universal.py src.glb template.glb out.glb
"""
import struct,json,sys,math
import numpy as np
def load(p):
    d=open(p,'rb').read(); ln=struct.unpack('<I',d[12:16])[0]
    j=json.loads(d[20:20+ln]); off=20+ln
    bln=struct.unpack('<I',d[off:off+4])[0]
    return j,d[off+8:off+8+bln]
DT={5126:'f4',5123:'u2',5125:'u4',5121:'u1',5122:'i2',5120:'i1'}
NC={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}
def acc(j,binb,i):
    a=j['accessors'][i]; bv=j['bufferViews'][a['bufferView']]
    dt=DT[a['componentType']]; n=NC[a['type']]
    o=bv.get('byteOffset',0)+a.get('byteOffset',0); stride=bv.get('byteStride')
    if stride and stride!=np.dtype(dt).itemsize*n:
        raw=np.frombuffer(binb,dtype='u1',count=stride*a['count'],offset=o).reshape(a['count'],stride)
        out=np.ascontiguousarray(raw[:,:np.dtype(dt).itemsize*n]).view(dt).reshape(a['count'],n).copy()
    else:
        out=np.frombuffer(binb,dtype=dt,count=a['count']*n,offset=o).reshape(a['count'],n).copy()
    if a.get('normalized'):
        mx={'u1':255,'u2':65535,'i1':127,'i2':32767}[dt]
        out=np.maximum(out.astype(float)/mx,-1.0)
    return out
def quat_R(q):
    x,y,z,w=q
    return np.array([[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],[2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],[2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]])
def node_local(n):
    if 'matrix' in n: return np.array(n['matrix'],float).reshape(4,4).T
    T=np.eye(4); T[:3,:3]=quat_R(n.get('rotation',[0,0,0,1]))@np.diag(n.get('scale',[1,1,1])); T[:3,3]=n.get('translation',[0,0,0]); return T
def worlds(j):
    nodes=j['nodes']; parent={}
    for i,n in enumerate(nodes):
        for c in n.get('children',[]): parent[c]=i
    W={}
    def w(i):
        if i in W: return W[i]
        M=node_local(nodes[i])
        if i in parent: M=w(parent[i])@M
        W[i]=M; return M
    for i in range(len(nodes)): w(i)
    return W,parent

BASE={'Hips':'J_Hips','Spine':'J_Spine1','Spine1':'J_Spine2','Spine2':'J_Chest','Neck':'J_Neck','Head':'J_Head','HeadTop':'J_Head','Chest':'J_Chest','Pelvis':'J_Hips'}
SIDE={'Shoulder':'J_Clavicle_','Arm':'J_Shoulder_','Arm.001':'H_Elbow_tw01_','ForeArm':'J_Elbow_','ForeArm.001':'H_Elbow_tw02_','Hand':'J_Wrist_','UpLeg':'J_Leg_','UpLeg.001':'H_Knee_Upper_','Leg':'J_Knee_','Leg.001':'H_Knee_Lower_','Foot':'J_Foot_','ToeBase':'J_Toe_','Toe':'J_Toe_','Breast':'H_Pec_','Pelvis':'J_Leg_'}
# helper names in template use H_Elbow_L_tw01 form; fix below
def fix_helper(name):
    return name.replace('H_Elbow_tw01_','H_Elbow_').replace('H_Elbow_tw02_','H_Elbow_') if False else name
FING={'HandThumb':'ThumbF','HandIndex':'IndexF','HandMiddle':'MiddleF','HandRing':'RingF','HandPinky':'PinkyF'}
SKEL={'SKEL_Pelvis':'J_Hips','SKEL_Spine0':'J_Spine1','SKEL_Spine1':'J_Spine2','SKEL_Spine2':'J_Chest','SKEL_Spine3':'J_Chest','SKEL_Neck_1':'J_Neck','SKEL_Head':'J_Head'}
SKEL_SIDE={'Clavicle':'J_Clavicle_','UpperArm':'J_Shoulder_','Forearm':'J_Elbow_','Hand':'J_Wrist_','Thigh':'J_Leg_','Calf':'J_Knee_','Foot':'J_Foot_','Toe0':'J_Toe_'}

def rest_name(m):
    """strip prefix/side -> (rest, name_side or None)"""
    m=m.replace('mixamorig:','')
    if m.startswith('SKEL_'):
        for pre in ('SKEL_L_','SKEL_R_'):
            if m.startswith(pre): return m[len(pre):],pre[5]
        return m,None
    for s in ('Left','Right'):
        if m.startswith(s): return m[len(s):],s[0]
    return m,None

def map_joint(m, side):
    """side = anatomical 'L'/'R' by position (or name fallback)"""
    if m in SKEL: return SKEL[m]
    rest,ns=rest_name(m)
    if rest in BASE and ns is None: return BASE[rest]
    if m.replace('mixamorig:','') in BASE: return BASE[m.replace('mixamorig:','')]
    if rest.startswith('HandPalm'): return 'J_Wrist_'+side
    for fing,code in FING.items():
        if rest.startswith(fing): return f'J_{code}{rest[len(fing):]}_{side}'
    if rest in SIDE:
        t=SIDE[rest]
        if t=='H_Elbow_tw01_': return f'H_Elbow_{side}_tw01'
        if t=='H_Elbow_tw02_': return f'H_Elbow_{side}_tw02'
        if t=='H_Knee_Upper_': return f'H_Knee_Upper_{side}'
        if t=='H_Knee_Lower_': return f'H_Knee_Lower_{side}'
        if t=='H_Pec_': return f'H_Pec_{side}_1'
        return t+side
    if rest in SKEL_SIDE: return SKEL_SIDE[rest]+side
    if rest.startswith('Finger') or 'Finger' in rest: return 'J_Wrist_'+side
    return None

SPLITS={}
for S in 'LR':
    SPLITS[f'J_Shoulder_{S}']=[(f'H_Delt_{S}_1',0.05,0.25,0.35),(f'H_Bicep_{S}_1',0.45,0.35,0.30),(f'H_Elbow_{S}_tw01',0.85,0.25,0.35)]
    SPLITS[f'J_Elbow_{S}']=[(f'H_Elbow_{S}_tw02',0.15,0.30,0.35)]
    SPLITS[f'J_Leg_{S}']=[(f'H_Quad_Jig_{S}',0.40,0.40,0.25),(f'H_Knee_Upper_{S}',0.88,0.22,0.30)]
    SPLITS[f'J_Knee_{S}']=[(f'H_Knee_Lower_{S}',0.12,0.28,0.30)]
    SPLITS[f'J_Clavicle_{S}']=[(f'H_Trap_{S}',0.30,0.40,0.25)]
SPLITS['J_Chest']=[('H_Pec_L_1',0.5,0.5,0.15),('H_Pec_R_1',0.5,0.5,0.15),('H_Lat_L_1',0.5,0.5,0.10),('H_Lat_R_1',0.5,0.5,0.10)]
SPLITS['J_Neck']=[('H_Neck_tw',0.5,0.5,0.30)]
CHILD={}
for S in 'LR':
    CHILD[f'J_Shoulder_{S}']=f'J_Elbow_{S}'; CHILD[f'J_Elbow_{S}']=f'J_Wrist_{S}'
    CHILD[f'J_Leg_{S}']=f'J_Knee_{S}'; CHILD[f'J_Knee_{S}']=f'J_Foot_{S}'; CHILD[f'J_Clavicle_{S}']=f'J_Shoulder_{S}'
CHILD['J_Chest']='J_Neck'; CHILD['J_Neck']='J_Head'

def main():
    src_p,tpl_p,out_p=sys.argv[1],sys.argv[2],sys.argv[3]
    sj,sbin=load(src_p); tj,tbin=load(tpl_p)
    if not sj.get('skins'): print(json.dumps({'error':'no skin'})); return 2
    sW,sParent=worlds(sj); tW,tParent=worlds(tj)
    sNodes,tNodes=sj['nodes'],tj['nodes']
    sName={n.get('name'):i for i,n in enumerate(sNodes)}
    tName={n.get('name'):i for i,n in enumerate(tNodes)}
    tpl_joints=tj['skins'][0]['joints']; tpl_names=[tNodes[i]['name'] for i in tpl_joints]
    tpl_index={n:k for k,n in enumerate(tpl_names)}
    src_joints=sj['skins'][0]['joints']; src_names=[sNodes[i]['name'] for i in src_joints]
    # mesh prims (all meshes, skinned prims only; unskinned prims kept rigid to hips)
    prims=[]
    for mi,mesh in enumerate(sj.get('meshes',[])):
        node_i=next((i for i,n in enumerate(sNodes) if n.get('mesh')==mi),None)
        for prim in mesh['primitives']:
            if 'POSITION' in prim['attributes']: prims.append((node_i,prim))
    if not prims: print(json.dumps({'error':'no prims'})); return 2
    def prim_pos(node_i,prim):
        p=acc(sj,sbin,prim['attributes']['POSITION']).astype(float)
        if node_i is not None:
            M=sW[node_i]; p=p@M[:3,:3].T+M[:3,3]
        return p
    allpos=np.vstack([prim_pos(n,p) for n,p in prims])
    src_h=float(allpos[:,1].max()-allpos[:,1].min())
    # facing from toe-foot
    def jpos(name):
        i=sName.get(name); return sW[i][:3,3] if i is not None else None
    fvec=np.zeros(2)
    for toe,foot in [('mixamorig:LeftToeBase','mixamorig:LeftFoot'),('mixamorig:RightToeBase','mixamorig:RightFoot'),
                     ('LeftToeBase','LeftFoot'),('RightToeBase','RightFoot'),('SKEL_L_Toe0','SKEL_L_Foot'),('SKEL_R_Toe0','SKEL_R_Foot')]:
        a,b=jpos(toe),jpos(foot)
        if a is not None and b is not None: fvec+=np.array([a[0]-b[0],a[2]-b[2]])
    if np.linalg.norm(fvec)<1e-4:
        # arms along X (T-pose) -> facing +-Z; sign from mesh depth asymmetry vs hips z
        fvec=np.array([0.0,1.0])
    f=fvec/np.linalg.norm(fvec)          # facing xz
    left=np.array([f[1],-f[0]])          # anatomical left xz (facing +Z -> +X)
    hips=next((jpos(n) for n in ('mixamorig:Hips','Hips','SKEL_Pelvis') if jpos(n) is not None),None)
    if hips is None: hips=np.array([0,allpos[:,1].mean(),0])
    scale=1.0
    if src_h<1.2 or src_h>2.3: scale=1.85/src_h
    miny=float(allpos[:,1].min())
    # rotation: facing f -> +Z, left -> +X. x' = dot(p-hips_xz,left), z'=dot(p-hips_xz,f)
    def xform(p):
        p=np.asarray(p,float); d=np.array([p[0]-hips[0],p[2]-hips[2]])
        return np.array([np.dot(d,left)*scale,(p[1]-miny)*scale,np.dot(d,f)*scale])
    def xform_dir(p):
        p=np.asarray(p,float); d=np.array([p[0],p[2]])
        v=np.array([np.dot(d,left),p[1],np.dot(d,f)]); n=np.linalg.norm(v); return v/n if n else v
    # side by position
    def side_of(i):
        p=sW[i][:3,3]; d=np.array([p[0]-hips[0],p[2]-hips[2]])
        return 'L' if np.dot(d,left)>=0 else 'R'
    # joint space may differ from mesh space (Jager mesh 0.98m vs joints 1.92m):
    # normalize mapped skeleton onto mesh bounds uniformly.
    _jy=[sW[i][1,3] for i in src_joints]
    _head=max(_jy); _toe=min(_jy)
    _jspan=(_head-_toe)*1.15 or src_h
    _sy=src_h/_jspan
    def joint_mesh(p):
        return np.array([hips[0]+(p[0]-hips[0])*_sy, miny+(p[1]-_toe)*_sy, hips[2]+(p[2]-hips[2])*_sy])
    mapped={}; joint_map={}
    for idx,i in enumerate(src_joints):
        name=src_names[idx]; t=map_joint(name,side_of(i))
        joint_map[idx]=t
        if t and t in tName and t not in mapped:
            mapped[t]=xform(joint_mesh(sW[i][:3,3]))
    # also map non-joint named nodes for proportions if needed
    hratio=(src_h*scale)/1.995
    order=[]
    def visit(i):
        if i in order: return
        order.append(i)
        for c in tNodes[i].get('children',[]): visit(c)
    for r in tj['scenes'][0]['nodes']: visit(r)
    for i in range(len(tNodes)):
        if i not in order: visit(i)
    newW={}; newLocalT={}; mapped_anc={}
    for i in order:
        n=tNodes[i]; name=n.get('name'); parent=tParent.get(i)
        pW=newW[parent] if parent is not None else np.eye(4)
        if name in mapped:
            target=mapped[name]; mapped_anc[i]=(name,target-tW[i][:3,3]*hratio)
        elif parent is not None and parent in mapped_anc:
            target=tW[i][:3,3]*hratio+mapped_anc[parent][1]; mapped_anc[i]=mapped_anc[parent]
        else:
            target=tW[i][:3,3]*hratio
        t_local=np.linalg.inv(pW[:3,:3])@(target-pW[:3,3]); newLocalT[i]=t_local
        T=np.eye(4); T[:3,:3]=quat_R(n.get('rotation',[0,0,0,1]))@np.diag(n.get('scale',[1,1,1])); T[:3,3]=t_local
        newW[i]=pW@T
    seg={}
    for jn,cn in CHILD.items():
        if jn in mapped and cn in mapped:
            a,b=mapped[jn],mapped[cn]; seg[jn]=(a,b-a,float(np.dot(b-a,b-a)) or 1.0)
    bin_parts=[]; views=[]; accessors=[]
    def add_acc(data,comp,typ):
        raw=data.tobytes(); pad=(4-len(raw)%4)%4; off=sum(len(b) for b in bin_parts)
        bin_parts.append(raw+b'\0'*pad); views.append({'buffer':0,'byteOffset':off,'byteLength':len(raw)})
        a={'bufferView':len(views)-1,'componentType':comp,'count':len(data),'type':typ}
        if typ=='VEC3' and comp==5126:
            a['min']=[float(x) for x in np.min(data,axis=0)]; a['max']=[float(x) for x in np.max(data,axis=0)]
        accessors.append(a); return len(accessors)-1
    meshes_out=[]; total_verts=0; unmapped=set()
    for node_i,prim in prims:
        pos=prim_pos(node_i,prim); pos_t=np.array([xform(p) for p in pos]); total_verts+=len(pos)
        attrs={'POSITION':add_acc(pos_t.astype('f4'),5126,'VEC3')}
        if 'NORMAL' in prim['attributes']:
            nrm=acc(sj,sbin,prim['attributes']['NORMAL']).astype(float)
            if node_i is not None: nrm=nrm@sW[node_i][:3,:3].T
            nrm_t=np.array([xform_dir(v) for v in nrm]); attrs['NORMAL']=add_acc(nrm_t.astype('f4'),5126,'VEC3')
        if 'TEXCOORD_0' in prim['attributes']:
            attrs['TEXCOORD_0']=add_acc(acc(sj,sbin,prim['attributes']['TEXCOORD_0']).astype('f4'),5126,'VEC2')
        if 'JOINTS_0' in prim['attributes']:
            jidx=acc(sj,sbin,prim['attributes']['JOINTS_0']).astype(int)
            jw=acc(sj,sbin,prim['attributes']['WEIGHTS_0']).astype(float)
            out_j=np.zeros_like(jidx); out_w=np.zeros_like(jw)
            for v in range(len(pos)):
                acc_w={}
                for k in range(4):
                    w=jw[v,k]
                    if w<=0: continue
                    tname=joint_map.get(int(jidx[v,k]))
                    if tname is None:
                        unmapped.add(src_names[int(jidx[v,k])] if int(jidx[v,k])<len(src_names) else str(jidx[v,k]))
                        tname='J_Hips'
                    share=w
                    if tname in SPLITS and tname in seg:
                        a,ab,ll=seg[tname]; tpar=float(np.dot(pos_t[v]-a,ab)/ll)
                        for helper,tc,tw,hs in SPLITS[tname]:
                            if helper not in tpl_index: continue
                            g=math.exp(-((tpar-tc)**2)/(2*(tw/2)**2)); take=w*hs*g
                            acc_w[helper]=acc_w.get(helper,0)+take; share-=take
                    acc_w[tname]=acc_w.get(tname,0)+max(share,0.0)
                items=sorted(acc_w.items(),key=lambda kv:-kv[1])[:4]; tot=sum(w for _,w in items) or 1.0
                for k,(name,w) in enumerate(items): out_j[v,k]=tpl_index[name]; out_w[v,k]=w/tot
            attrs['JOINTS_0']=add_acc(out_j.astype('u2'),5123,'VEC4')
            attrs['WEIGHTS_0']=add_acc(out_w.astype('f4'),5126,'VEC4')
        else:
            out_j=np.zeros((len(pos),4),dtype='u2'); out_j[:,0]=tpl_index['J_Hips']
            out_w=np.zeros((len(pos),4),dtype='f4'); out_w[:,0]=1.0
            attrs['JOINTS_0']=add_acc(out_j,5123,'VEC4'); attrs['WEIGHTS_0']=add_acc(out_w,5126,'VEC4')
        pout={'attributes':attrs}
        if 'indices' in prim:
            idx=acc(sj,sbin,prim['indices']).reshape(-1)
            pout['indices']=add_acc(idx.astype('u4'),5125,'SCALAR')
        if 'material' in prim: pout['material']=prim['material']
        meshes_out.append({'name':'body','primitives':[pout]})
    ibm=np.array([np.linalg.inv(newW[i]).T.reshape(-1) for i in tpl_joints],dtype='f4')
    ibm_acc=add_acc(ibm,5126,'MAT4')
    images=[]
    for im in sj.get('images',[]):
        if 'bufferView' in im:
            bv=sj['bufferViews'][im['bufferView']]
            raw=sbin[bv.get('byteOffset',0):bv.get('byteOffset',0)+bv['byteLength']]
            pad=(4-len(raw)%4)%4; off=sum(len(b) for b in bin_parts)
            bin_parts.append(raw+b'\0'*pad); views.append({'buffer':0,'byteOffset':off,'byteLength':len(raw)})
            nim=dict(im); nim['bufferView']=len(views)-1; images.append(nim)
        else: images.append(dict(im))
    nodes_out=[]
    for i,n in enumerate(tNodes):
        nn={'name':n.get('name')}
        if n.get('children'): nn['children']=list(n['children'])
        if 'rotation' in n: nn['rotation']=n['rotation']
        if 'scale' in n: nn['scale']=n['scale']
        nn['translation']=[float(x) for x in newLocalT[i]]; nodes_out.append(nn)
    roots=list(tj['scenes'][0]['nodes'])
    for mi in range(len(meshes_out)):
        nodes_out.append({'name':f'body_2k26rig_{mi}','mesh':mi,'skin':0}); roots.append(len(nodes_out)-1)
    gltf={'asset':{'version':'2.0','generator':'reskin_universal (Bannon referee-clean roster)'},
      'scene':0,'scenes':[{'nodes':roots}],'nodes':nodes_out,'meshes':meshes_out,
      'skins':[{'joints':tpl_joints,'inverseBindMatrices':ibm_acc,'skeleton':tpl_joints[1]}],
      'materials':sj.get('materials',[]),'textures':sj.get('textures',[]),'images':images,'samplers':sj.get('samplers',[]),
      'accessors':accessors,'bufferViews':views,'buffers':[{'byteLength':sum(len(b) for b in bin_parts)}]}
    # strip material extensions referencing dropped data? keep; remove KHR_materials_* spec/ior safe
    jb=json.dumps(gltf).encode(); jb+=b' '*((4-len(jb)%4)%4); bb=b''.join(bin_parts)
    total=12+8+len(jb)+8+len(bb)
    with open(out_p,'wb') as fh:
        fh.write(struct.pack('<III',0x46546c67,2,total)); fh.write(struct.pack('<II',len(jb),0x4e4f534a)); fh.write(jb)
        fh.write(struct.pack('<II',len(bb),0x004e4942)); fh.write(bb)
    print(json.dumps({'src':src_p,'out':out_p,'bytes':total,'verts':int(total_verts),'srcHeight':round(src_h,3),
      'scale':round(scale,4),'facing':[round(float(f[0]),3),round(float(f[1]),3)],'mappedBones':len(mapped),
      'joints':len(tpl_joints),'prims':len(meshes_out),'unmapped':sorted(unmapped)}))
    return 0
if __name__=='__main__': sys.exit(main())
