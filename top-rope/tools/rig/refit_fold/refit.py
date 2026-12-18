# Refit a Tripo/Mixamo-named skinned GLB: joints centred in the limbs, clean joint blends,
# re-posed to the universal 2K26 rest directions, bind == node rest, metres, +Z facing, floor y=0.
import sys,json,struct,numpy as np
from numpy.linalg import inv,norm
src,dst,facing_flip=sys.argv[1],sys.argv[2],sys.argv[3]=='1'
WO=len(sys.argv)>4 and sys.argv[4]=='weights'  # weights-only: keep the skeleton exactly, rebuild joint blends
exec(open(__import__('os').path.join(__import__('os').environ.get('FOLD') or __import__('os').path.dirname(__import__('os').path.abspath(__import__('sys').argv[0])),'weights.py')).read().split("p=sys.argv[1]")[0])
js,b=load(src);nodes=js['nodes']
par={c:i for i,n in enumerate(nodes) for c in n.get('children',[])}
sk=js['skins'][0];J=sk['joints'];names=[nodes[j]['name'].replace('mixamorig:','') for j in J];NI={n:i for i,n in enumerate(names)}
IBM=acc(js,b,sk['inverseBindMatrices']).reshape(-1,4,4).transpose(0,2,1);bind=np.array([inv(m) for m in IBM])
mn=[i for i,n in enumerate(nodes) if 'mesh' in n][0];prim=js['meshes'][nodes[mn]['mesh']]['primitives'][0];A=prim['attributes']
P=acc(js,b,A['POSITION']);N=acc(js,b,A['NORMAL']);JI=acc(js,b,A['JOINTS_0']).astype(int);WT=acc(js,b,A['WEIGHTS_0']);WT=WT/WT.sum(1,keepdims=True)
# --- to metres, +Z facing
s=norm(bind[0][:3,0]);k=1/s
F=np.diag([-1,1,-1.0]) if facing_flip else np.eye(3)
P=(P*k)@F.T; N=N@F.T; N/=norm(N,axis=1,keepdims=True)+1e-12
Rb=[F@(m[:3,:3]/s) for m in bind]; pb=np.array([F@(m[:3,3]*k) for m in bind])
pj=[J.index(par[j]) if (j in par and par[j] in J) else -1 for j in J]
nb=len(J);W=np.zeros((len(P),nb))
for c in range(4): np.add.at(W,(np.arange(len(P)),JI[:,c]),WT[:,c])
W0=W.copy();dom=W.argmax(1)
def desc(j):
    out={j}
    for i in range(nb):
        q=i
        while pj[q]>=0:
            q=pj[q]
            if q==j: out.add(i);break
    return out
def smooth(x): x=np.clip(x,0,1);return x*x*(3-2*x)
def slice_c(V,o,u,t,hw=0.015,rmax=0.11):
    d=(V-o)@u;perp=norm((V-o)-np.outer(d,u),axis=1);m=(np.abs(d-t)<hw)&(perp<rmax)
    return V[m].mean(0) if m.sum()>8 else o+u*t
newp=pb.copy();report={}
U=json.load(open(__import__('os').path.join(__import__('os').path.dirname(__import__('os').path.abspath(__file__)),'..','..','..','docs','rig','universal_rest.json')))['joints'];uw={j['clip_track'].replace('mixamorig:',''):np.array(j['world_t']) for j in U}
def udir(a,b_): v=uw[b_]-uw[a];return v/norm(v)
_lat=pb[NI['LeftUpLeg']]-pb[NI['RightUpLeg']];_lat[1]=0;LAT=_lat/norm(_lat);HC=pb[NI['Hips']]
def latc(X): return (X-HC)@LAT
def fit_arm(sd):
    a,e,h=NI[sd+'Arm'],NI[sd+'ForeArm'],NI[sd+'Hand'];sg=1 if sd=='Left' else -1
    chain=desc(a);S0=pb[a];lp=latc(P);Cv=np.isin(dom,list(chain))|((sg*lp>abs(latc(S0))+0.12)&(np.abs(P[:,1]-S0[1])<0.3));report[sd+'_arm_outer_verts_adopted']=int((Cv&~np.isin(dom,list(chain))).sum())
    T=P[Cv][np.argmax(sg*lp[Cv])]
    u=(T-S0)/norm(T-S0);L=norm(T-S0)
    d=(P-S0)@u;perp=norm((P-S0)-np.outer(d,u),axis=1)
    sc_=pb[NI['Spine1']];rad=np.sqrt((P[:,0]-sc_[0])**2+(P[:,2]-sc_[2])**2)
    Lv=Cv&(perp<np.maximum(0.15,0.8*rad))&(d>-0.06)&(d<L+0.03);flank=Cv&~Lv&((dom==a) if WO else True)  # in weights-only mode only upper-arm-owned verts can be torso flank; hands/forearms never
    V=P[Lv]
    L1=norm(pb[e]-pb[a]);L2=norm(pb[h]-pb[e]);fing=[i for i in chain if i not in(a,e,h)]
    Lh=max([norm(pb[i]-pb[h]) for i in fing]+[0.08])+0.025
    for it in range(3):
        c=slice_c(V,S0,u,0.10*L,rmax=0.12);off=(c-S0)-((c-S0)@u)*u;A_=S0+off
        E_=slice_c(V,A_,u,L1/(L1+L2+Lh)*L,rmax=0.12);W_=slice_c(V,A_,u,(L1+L2)/(L1+L2+Lh)*L,rmax=0.10)
        u=(T-A_)/norm(T-A_);L=norm(T-A_)
    return dict(a=a,e=e,h=h,A=A_,E=E_,W=W_,T=T,Lv=Lv,flank=flank,fing=fing,parent=pj[a],be=0.05,bw=0.03,bs=0.05)
def fit_leg(sd):
    a,e,h=NI[sd+'UpLeg'],NI[sd+'Leg'],NI[sd+'Foot']
    Lv=np.isin(dom,list(desc(a)-desc(h)));A_=pb[a];W_=pb[h]
    L1=norm(pb[e]-pb[a]);L2=norm(pb[h]-pb[e])
    u=(W_-A_)/norm(W_-A_);L=norm(W_-A_);E_=A_+u*L*L1/(L1+L2)
    # pelvis-owned verts that hang down this thigh (buttock/inner thigh) join the leg so the hip blends instead of creasing
    sg=1 if sd=='Left' else -1;d=(P-A_)@u;perp=norm((P-A_)-np.outer(d,u),axis=1)
    rt=np.percentile(perp[Lv&(d>0.05)&(d<0.25)],90) if (Lv&(d>0.05)&(d<0.25)).sum()>20 else 0.12
    hang=(dom==pj[a])&(d>0.0)&(d<L1)&(perp<rt)&(sg*latc(P)>0.0)
    report[sd+'_leg_pelvis_verts_joined']=int(hang.sum());Lv=Lv|hang;V=P[Lv]
    # arm-owned verts that hang at thigh height (arms-down binds put the hands there) belong to this leg, not the torso
    fl=limbs['Left_arm']['flank']|limbs['Right_arm']['flank']
    tf=fl&(P[:,1]<A_[1]+0.03)&(sg*latc(P)>0)
    report[sd+'_leg_thigh_verts_taken_from_arm']=int(tf.sum());Lv=Lv|tf;V=P[Lv]
    for it in range(3):
        E_=slice_c(V,A_,u,(E_-A_)@u,hw=0.02,rmax=0.085)
    return dict(a=a,e=e,h=h,A=A_,E=E_,W=W_,Lv=Lv,fing=[],parent=pj[a],be=0.06,bw=0.03,bs=0.06)
DBG=1
limbs={sd+'_arm':fit_arm(sd) for sd in['Left','Right']};limbs.update({sd+'_leg':fit_leg(sd) for sd in['Left','Right']})
# --- weights
spn=[NI[n] for n in ['Hips','Spine','Spine1','Spine2'] if n in NI];sy=np.array([pb[i][1] for i in spn])
for nm,l in limbs.items():
    if 'flank' not in l: continue
    fl=l['flank'];y=P[fl,1];new=np.zeros((fl.sum(),nb))
    for r,yy in enumerate(y):
        if yy<=sy[0]: new[r,spn[0]]=1
        elif yy>=sy[-1]: new[r,spn[-1]]=1
        else:
            q=np.searchsorted(sy,yy);t=(yy-sy[q-1])/(sy[q]-sy[q-1]);new[r,spn[q-1]]=1-t;new[r,spn[q]]=t
    W[fl]=new;report[nm+'_flank_verts_moved_to_spine']=int(fl.sum())
for nm,l in limbs.items():
    a,e,h=l['a'],l['e'],l['h'];A_,E_,W_=l['A'],l['E'],l['W'];Lv=l['Lv'];V=P[Lv]
    if WO: A_,E_,W_=pb[a],pb[e],pb[h]
    u1=(E_-A_)/norm(E_-A_);u2=(W_-E_)/norm(W_-E_);ne=(u1+u2)/norm(u1+u2)
    fe=smooth(((V-E_)@ne+l['be'])/(2*l['be']))
    if nm.endswith('arm'):
        u3=(l['T']-W_)/norm(l['T']-W_);nw=(u2+u3)/norm(u2+u3);fw=smooth(((V-W_)@nw+l['bw'])/(2*l['bw']))
    else:
        fw=smooth(((V-W_)@u2+l['bw'])/(2*l['bw']))
    fs=smooth(((V-A_)@u1+0.02)/l['bs'])  # 0 -> parent, 1 -> limb
    new=np.zeros((Lv.sum(),nb))
    new[:,l['parent']]+=1-fs;new[:,a]+=fs*(1-fe);new[:,e]+=fs*fe*(1-fw);new[:,h]+=fs*fe*fw
    # keep finger weights on finger-dominated verts beyond the wrist
    if l['fing']:
        od=dom[Lv];keep=np.isin(od,l['fing'])&(fw>0.9)
        new[keep]=W0[Lv][keep]
    W[Lv]=new
    if not WO: newp[a],newp[e],newp[h]=A_,E_,W_
    report[nm]=dict(shoulder_or_hip_moved_cm=round(100*norm(A_-pb[a]),1),elbow_or_knee_moved_cm=round(100*norm(E_-pb[e]),1),wrist_or_ankle_moved_cm=round(100*norm(W_-pb[h]),1))
# stray finger joints (bind far from the hand): mirror the other side's offset
for sd,ot in [('Left','Right'),('Right','Left')]:
    h=NI[sd+'Hand'];oh=NI[ot+'Hand']
    for i in limbs[sd+'_arm']['fing']:
        if norm(pb[i]-pb[h])>0.25:
            on=names[i].replace(sd,ot,1)
            if on in NI and norm(pb[NI[on]]-pb[oh])<0.25:
                o=pb[NI[on]]-pb[oh];o[0]=-o[0];pb[i]=pb[h]+o;newp[i]=pb[i];report.setdefault('stray_joints_fixed',[]).append(names[i])
# split/twist segments (e.g. LeftArm.001) sit midway between their parent and child after the fit
for i in range(nb):
    if names[i].endswith('.001'):
        ch=[c for c in range(nb) if pj[c]==i]
        if ch and pj[i]>=0: newp[i]=(newp[pj[i]]+newp[ch[0]])/2
# fingers ride rigidly with the hand's move
for nm,l in limbs.items():
    d=newp[l['h']]-pb[l['h']]
    for i in l['fing']: newp[i]=pb[i]+d
# --- re-pose to universal rest directions (minimal rotations), FK from new joint positions
def fromto(x,y):
    x=x/norm(x);y=y/norm(y);v=np.cross(x,y);c=x@y
    if norm(v)<1e-9: return np.eye(3)
    K=np.array([[0,-v[2],v[1]],[v[2],0,-v[0]],[-v[1],v[0],0]]);return np.eye(3)+K+K@K*(1/(1+c))
targets={}
for sd in['Left','Right']:
    targets[sd+'Arm']=(sd+'ForeArm',udir(sd+'Arm',sd+'ForeArm'));targets[sd+'ForeArm']=(sd+'Hand',udir(sd+'ForeArm',sd+'Hand'))
    targets[sd+'Hand']=(sd+'HandMiddle1',udir(sd+'Hand',sd+'HandMiddle1'))
    targets[sd+'UpLeg']=(sd+'Leg',udir(sd+'UpLeg',sd+'Leg'));targets[sd+'Leg']=(sd+'Foot',udir(sd+'Leg',sd+'Foot'))
order=sorted(range(nb),key=lambda i:len([0 for _ in iter(lambda q=[i]:(q.__setitem__(0,pj[q[0]]) or q[0]),-1)]) if False else 0)
depth=[0]*nb
for i in range(nb):
    q=i
    while pj[q]>=0: q=pj[q];depth[i]+=1
order=sorted(range(nb),key=lambda i:depth[i])
D=[None]*nb  # world delta 4x4
for i in order:
    Dp=np.eye(4) if pj[i]<0 else D[pj[i]]
    p_now=(Dp@np.r_[newp[i],1])[:3];R=np.eye(3)
    if (not WO) and names[i] in targets and targets[names[i]][0] in NI:
        c=NI[targets[names[i]][0]];c_now=(Dp@np.r_[newp[c],1])[:3];R=fromto(c_now-p_now,targets[names[i]][1])
    M=np.eye(4);M[:3,:3]=R;M[:3,3]=p_now-R@p_now;D[i]=M@Dp
# skin with new weights into the re-posed rest
Ph=np.c_[P,np.ones(len(P))];V2=np.zeros_like(P);N2=np.zeros_like(N)
for i in range(nb):
    w=W[:,i];m=w>0
    if m.any(): V2[m]+=w[m,None]*(Ph[m]@D[i].T)[:,:3];N2[m]+=w[m,None]*(N[m]@D[i][:3,:3].T)
N2/=norm(N2,axis=1,keepdims=True)+1e-12
jp=np.array([(D[i]@np.r_[newp[i],1])[:3] for i in range(nb)]);jR=[D[i][:3,:3]@Rb[i] for i in range(nb)]
# floor at 0, centred on hips
off=np.zeros(3) if WO else np.array([-jp[NI['Hips']][0],-V2[:,1].min(),-jp[NI['Hips']][2]]);V2+=off;jp+=off
Wd=[np.eye(4) for _ in range(nb)]
for i in range(nb): Wd[i][:3,:3]=jR[i];Wd[i][:3,3]=jp[i]
# --- 4 strongest weights
idx=np.argsort(-W,axis=1)[:,:4];wv=np.take_along_axis(W,idx,1);wv/=wv.sum(1,keepdims=True)
# --- write GLB
blob=bytearray(b)
def add(arr,ctype,typ,target=None,minmax=False):
    while len(blob)%4: blob.append(0)
    o=len(blob);raw=np.ascontiguousarray(arr).tobytes();blob.extend(raw)
    bv={'buffer':0,'byteOffset':o,'byteLength':len(raw)}
    if target: bv['target']=target
    js['bufferViews'].append(bv);a={'bufferView':len(js['bufferViews'])-1,'componentType':ctype,'count':len(arr),'type':typ}
    if minmax: a['min']=arr.min(0).tolist();a['max']=arr.max(0).tolist()
    js['accessors'].append(a);return len(js['accessors'])-1
A['POSITION']=add(V2.astype(np.float32),5126,'VEC3',34962,True)
A['NORMAL']=add(N2.astype(np.float32),5126,'VEC3',34962)
A['JOINTS_0']=add(idx.astype(np.uint16),5123,'VEC4',34962)
A['WEIGHTS_0']=add(wv.astype(np.float32),5126,'VEC4',34962)
sk['inverseBindMatrices']=add(np.array([inv(m).T for m in Wd]).astype(np.float32).reshape(-1,16),5126,'MAT4')
js['buffers'][0]['byteLength']=len(blob)
def mat2trs(M):
    R=M[:3,:3];t=M[:3,3];w=np.sqrt(max(0,1+R[0,0]+R[1,1]+R[2,2]))/2
    if w>1e-6: q=[(R[2,1]-R[1,2])/(4*w),(R[0,2]-R[2,0])/(4*w),(R[1,0]-R[0,1])/(4*w),w]
    else:
        i=np.argmax([R[0,0],R[1,1],R[2,2]]);j,k_=(i+1)%3,(i+2)%3;x=np.sqrt(max(0,1+R[i,i]-R[j,j]-R[k_,k_]))/2;q=[0,0,0,0];q[i]=x;q[j]=(R[j,i]+R[i,j])/(4*x);q[k_]=(R[k_,i]+R[i,k_])/(4*x);q[3]=(R[k_,j]-R[j,k_])/(4*x)
    q=np.array(q);q/=norm(q);return t.tolist(),q.tolist()
# non-joint ancestors -> identity; mesh node -> identity
jointset=set(J)
for i,n in enumerate(nodes):
    if i not in jointset:
        for key in('rotation','translation','scale','matrix'): n.pop(key,None)
for i in range(nb):
    L=Wd[i] if pj[i]<0 else inv(Wd[pj[i]])@Wd[i]
    n=nodes[J[i]]
    for key in('rotation','translation','scale','matrix'): n.pop(key,None)
    t,q=mat2trs(L);n['translation']=t;n['rotation']=q
L=len(blob)
out=json.dumps(js,separators=(',',':')).encode();out+=b' '*((4-len(out)%4)%4);blob+=b'\0'*((4-len(blob)%4)%4)
with open(dst,'wb') as f:
    f.write(struct.pack('<4sII',b'glTF',2,12+8+len(out)+8+len(blob)));f.write(struct.pack('<I4s',len(out),b'JSON'));f.write(out);f.write(struct.pack('<I4s',len(blob),b'BIN\0'));f.write(blob)
json.dump(dict(src=src,joint_moves=report,height_m=round(float(V2[:,1].max()),3),hips_m=round(float(jp[NI['Hips']][1]),3)),open(dst+'.json','w'),indent=1)
print(json.dumps(report),'height',V2[:,1].max().round(3),'hips',jp[NI['Hips']][1].round(3))
