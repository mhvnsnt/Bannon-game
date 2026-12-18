import json,struct,sys,re,numpy as np,glob,os
def load(p):
    d=open(p,'rb').read(); off=12; js=None; b=None
    while off<len(d):
        L,T=struct.unpack('<I4s',d[off:off+8]); c=d[off+8:off+8+L]
        if T==b'JSON': js=json.loads(c)
        elif T==b'BIN\x00': b=c
        off+=8+L
    return js,b
def acc(js,b,i):
    a=js['accessors'][i]; bv=js['bufferViews'][a['bufferView']]
    n={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}[a['type']]
    dt={5126:np.float32,5121:np.uint8,5123:np.uint16,5122:np.int16,5120:np.int8,5125:np.uint32}[a['componentType']]
    o=bv.get('byteOffset',0)+a.get('byteOffset',0); st=bv.get('byteStride'); isz=np.dtype(dt).itemsize
    if st and st!=n*isz:
        raw=np.frombuffer(b,dtype=np.uint8,count=st*(a['count']-1)+n*isz,offset=o)
        v=np.lib.stride_tricks.as_strided(raw,(a['count'],n*isz),(st,1)).copy().view(dt).reshape(a['count'],n)
    else: v=np.frombuffer(b,dtype=dt,count=a['count']*n,offset=o).reshape(a['count'],n)
    v=v.astype(np.float64)
    if a.get('normalized'): v=v/{5121:255,5123:65535,5122:32767,5120:127}[a['componentType']]
    return v
def trs(n):
    if 'matrix' in n: return np.array(n['matrix']).reshape(4,4).T
    t=np.array(n.get('translation',[0,0,0]));x,y,z,w=n.get('rotation',[0,0,0,1]);s=np.array(n.get('scale',[1,1,1]))
    R=np.array([[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],[2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],[2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]])
    M=np.eye(4);M[:3,:3]=R*s;M[:3,3]=t;return M
CANON={'Hips':[r'hips?$',r'pelvis$',r'^root_?hips'],'Head':[r'head$'],'LeftUpLeg':[r'left_?up_?leg$',r'l_?thigh$',r'thigh_?l$',r'leftupperleg$',r'l_?upleg',r'leg_?l$'],
 'RightUpLeg':[r'right_?up_?leg$',r'r_?thigh$',r'thigh_?r$',r'rightupperleg$',r'r_?upleg',r'leg_?r$'],
 'LeftFoot':[r'left_?foot$',r'l_?foot$',r'foot_?l$'],'RightFoot':[r'right_?foot$',r'r_?foot$',r'foot_?r$'],
 'LeftHand':[r'left_?hand$',r'l_?hand$',r'hand_?l$',r'wrist_?l$'],'RightHand':[r'right_?hand$',r'r_?hand$',r'hand_?r$',r'wrist_?r$'],
 'LeftArm':[r'left_?arm$',r'l_?upperarm$',r'upperarm_?l$',r'leftupperarm$'],'RightArm':[r'right_?arm$',r'r_?upperarm$',r'upperarm_?r$',r'rightupperarm$'],
 'LeftToeBase':[r'left_?toe_?base$',r'l_?toe',r'toe_?l$',r'lefttoes?$'],'RightToeBase':[r'right_?toe_?base$',r'r_?toe',r'toe_?r$',r'righttoes?$']}
def canon(names):
    out={}
    for k,pats in CANON.items():
        for i,nm in enumerate(names):
            s=nm.split(':')[-1].split('|')[-1].lower().replace(' ','_')
            s=re.sub(r'^(mixamorig\d*_?|bip0?1_?|def_|j_|b_)','',s)
            if any(re.search(p,s) for p in pats): out[k]=i; break
    return out
MIX=['Hips','Spine','Spine1','Spine2','Neck','Head']+[s+b for s in ('Left','Right') for b in ('Shoulder','Arm','ForeArm','Hand','UpLeg','Leg','Foot','ToeBase')]+[s+'Hand'+f+k for s in ('Left','Right') for f in ('Thumb','Index','Middle','Ring','Pinky') for k in '123']
def measure(p):
    js,b=load(p); nodes=js.get('nodes',[]); par={}
    for i,n in enumerate(nodes):
        for c in n.get('children',[]): par[c]=i
    W={}
    def world(i):
        if i in W: return W[i]
        M=trs(nodes[i]); M=world(par[i])@M if i in par else M; W[i]=M; return M
    r={'file':p,'skins':len(js.get('skins',[])),'morphs':sum(len(pr.get('targets',[])) for m in js.get('meshes',[]) for pr in m['primitives']),
       'animations':len(js.get('animations',[]))}
    if not js.get('skins'): r['rigged']=False; return r
    sk=max(js['skins'],key=lambda s:len(s['joints'])); J=sk['joints']; names=[nodes[j].get('name','') for j in J]
    r['rigged']=True; r['joints']=len(J); r['root_joint']=names[0]
    pre=set(re.match(r'^([A-Za-z]+[:_])',n).group(1) for n in names if re.match(r'^([A-Za-z]+[:_])',n))
    bare=[n.split(':')[-1] for n in names]
    r['naming']='mixamorig' if any(n.startswith('mixamorig') for n in names) else ('mixamo bare' if 'LeftUpLeg' in bare else ('2K J_' if any(n.startswith('J_') for n in names) else 'other'))
    r['mixamo_missing']=[m for m in MIX if m not in bare] if 'mixamo' in r['naming'] else None
    wp=np.array([world(j)[:3,3] for j in J])
    ibm=acc(js,b,sk['inverseBindMatrices']).reshape(-1,4,4).transpose(0,2,1) if 'inverseBindMatrices' in sk else np.tile(np.eye(4),(len(J),1,1))
    bm=np.array([np.linalg.pinv(m) for m in ibm]); bp=bm[:,:3,3]
    C=canon(names); r['found']=sorted(C)
    ys=[];Dr=[];Db=[]; vcount=0
    for mi,n in enumerate(nodes):
        if 'mesh' not in n or 'skin' not in n: continue
        for pr in js['meshes'][n['mesh']]['primitives']:
            if 'JOINTS_0' not in pr['attributes']: continue
            P=acc(js,b,pr['attributes']['POSITION']); Jn=acc(js,b,pr['attributes']['JOINTS_0']).astype(int); Wt=acc(js,b,pr['attributes']['WEIGHTS_0'])
            top=Jn[np.arange(len(Jn)),Wt.argmax(1)]; top=np.clip(top,0,len(J)-1)
            # skinned positions at node rest = sum w * world(j) @ ibm @ P
            Ph=np.c_[P,np.ones(len(P))]; S=np.zeros((len(P),3))
            for k in range(Jn.shape[1]):
                jj=np.clip(Jn[:,k],0,len(J)-1); M=np.array([world(J[x])@ibm[x] for x in range(len(J))])[jj]
                S+=Wt[:,k:k+1]*np.einsum('nij,nj->ni',M,Ph)[:,:3]
            ys.append(S); Dr.append(np.linalg.norm(S-wp[top],axis=1)); Db.append(np.linalg.norm(P-bp[top],axis=1)); vcount+=len(P)
    if not ys: r['skinned_verts']=0; return r
    S=np.concatenate(ys); r['skinned_verts']=vcount
    r['skinned_bbox_min']=S.min(0).round(3).tolist(); r['skinned_bbox_max']=S.max(0).round(3).tolist()
    up=int(np.argmax(S.max(0)-S.min(0)))
    r['height_m']=round(float(S.max(0)[up]-S.min(0)[up]),3); r['up_axis']='xyz'[up]
    r['floor_offset_m']=round(float(S.min(0)[1]),3)
    r['vert_to_bone_rest_median']=round(float(np.median(np.concatenate(Dr))),3); r['vert_to_bone_bind_median']=round(float(np.median(np.concatenate(Db))),3)
    r['bind_scale']=round(float(np.median([np.cbrt(abs(np.linalg.det(m[:3,:3]))) for m in bm])),4)
    if all(k in C for k in ('LeftUpLeg','RightUpLeg','Hips','Head')):
        L=wp[C['LeftUpLeg']]-wp[C['RightUpLeg']]; U=wp[C['Head']]-wp[C['Hips']]
        L/=np.linalg.norm(L); U/=np.linalg.norm(U); F=np.cross(U,L); F/=np.linalg.norm(F)
        r['left_dir']=L.round(2).tolist(); r['up_dir']=U.round(2).tolist(); r['forward_dir(up x left)']=F.round(2).tolist()
        r['hips_height_m']=round(float(wp[C['Hips']][1]-S.min(0)[1]),3)
        r['height_ratio_vs_universal']=round(r['hips_height_m']/1.054,3)
    if 'LeftToeBase' in C and 'LeftFoot' in C:
        T=wp[C['LeftToeBase']]-wp[C['LeftFoot']]; r['toe_dir']=(T/np.linalg.norm(T)).round(2).tolist()
    return r
if __name__=='__main__':
    res=[]
    for p in sys.argv[1:]:
        try: res.append(measure(p))
        except Exception as e: res.append({'file':p,'error':repr(e)[:200]})
    print(json.dumps(res))
