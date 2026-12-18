# GATE (rig lane, Dec 18; hand selection fixed Dec 18 17:2xZ, Spawn thread): a character's hands must follow its arms and must not follow its legs.
# Pose test by linear blend skinning with the file's own skin. Fails (exit 1) if, for either side:
#   - bending the elbow 90 deg moves the hand vertices less than 0.10 m (median; hands left behind), or
#   - lifting a thigh 45 deg moves the hand vertices more than 0.005 m (95th percentile; hands riding the legs), or
#   - any triangle joins a vertex owned (>0.5) by the forearm/hand to one owned by the legs/hips (a bridge: it
#     stretches a strip from hand to thigh when the character sits or bends; Savi's Dec 18 round saw these).
# Hand vertices = vertices carrying at least half their skin weight on the Hand bone or any bone under it
# (finger bones may be unnamed, e.g. bone_10..19 on the Mixamo reblends). The first version picked a fixed
# position box, which on wide models (Titan, Brutus) caught mostly thigh vertices and failed them falsely.
# Usage: python3 gate_hands_follow_arms.py model.glb   (Mixamo or 2K26 J_ rigs, Y up; axes read from the shoulders)
import sys,os,numpy as np
sys.path.insert(0,os.path.dirname(__file__)); sys.path.insert(0,os.path.join(os.path.dirname(__file__),'work','local_dec18','rig'))
from lbs_test import skin
from measure import load,acc
f=sys.argv[1]; raw,rest,JW,_=skin(f,{}); ok=True
# Dec 18 17:3xZ: compare against the UNPOSED SKINNED mesh, not the raw mesh. Files whose node pose is not their
# bind pose (Tripo attire exports keep an animation frame on the nodes) moved ~1 m in every test before.
if np.percentile(np.linalg.norm(raw-rest,axis=1),95)>0.01: print('note: rest pose is not the bind pose (measured from the rest pose)')
js,b=load(f); nodes=js['nodes']; J=js['skins'][0]['joints']
# 2K26 J_ rig names (175-joint rig) -> the Mixamo names this gate uses
ALIAS={'LeftHand':'J_Wrist_L','RightHand':'J_Wrist_R','LeftForeArm':'J_Elbow_L','RightForeArm':'J_Elbow_R','LeftUpLeg':'J_Leg_L','RightUpLeg':'J_Leg_R','Hips':'J_Hips','Spine':'J_Spine1','LeftShoulder':'J_Clavicle_L','RightShoulder':'J_Clavicle_R','LeftArm':'J_Shoulder_L','RightArm':'J_Shoulder_R'}
K_=any(nodes[j].get('name','')=='J_Hips' for j in J)
A=lambda n: ALIAS.get(n,n) if K_ else n
# axes from the skeleton itself: lateral = right shoulder -> left shoulder, up = +Y, forward = up x lateral
lat=JW[A('LeftArm')]-JW[A('RightArm')]; lat[1]=0; lat/=np.linalg.norm(lat); fwd=np.cross([0,1,0],lat)
par={c:i for i,n in enumerate(nodes) for c in n.get('children',[])}
# every primitive of the skinned mesh, in the same order lbs_test.skin uses (multi-part models)
PRS=js['meshes'][[n for n in nodes if 'skin' in n][0]['mesh']]['primitives']
JTall=np.concatenate([acc(js,b,p['attributes']['JOINTS_0']).reshape(-1,4) for p in PRS]).astype(int)
WTall=np.concatenate([acc(js,b,p['attributes']['WEIGHTS_0']).reshape(-1,4) for p in PRS])
nm=lambda k: nodes[k].get('name','').split(':')[-1]
def under(k,name):
    while True:
        if nm(k)==A(name): return True
        if k not in par: return False
        k=par[k]
for s,sg in [('Left',1),('Right',-1)]:
    hand=np.array([under(j,s+'Hand') for j in J])
    w=(WTall*hand[JTall]).sum(1)
    hv=w>=0.5
    if hv.sum()<10: print(f'{s}: only {hv.sum()} hand vertices -> FAIL'); ok=False; continue
    _,p,_,_=skin(f,{A(s+'ForeArm'):(list(fwd),-90*sg)}); a=np.median(np.linalg.norm(p-rest,axis=1)[hv])
    _,p,_,_=skin(f,{A(s+'UpLeg'):(list(lat),45)}); l=np.percentile(np.linalg.norm(p-rest,axis=1)[hv],95)
    good=a>=0.10 and l<=0.005; ok&=good
    print(f'{s}: {hv.sum()} hand verts; move {a:.3f} m with the elbow (need >= 0.10), {l:.4f} m with the thigh (95th pct, need <= 0.005) -> {"PASS" if good else "FAIL"}')
LEGS=('LeftUpLeg','RightUpLeg','Hips')
leg=np.array([any(under(j,n) for n in LEGS) and not any(under(j,n) for n in ('Spine','LeftShoulder','RightShoulder')) for j in J])
fore=np.array([under(j,'LeftForeArm') or under(j,'RightForeArm') for j in J])
_,_,_,TI=skin(f,{})
A_=(WTall*fore[JTall]).sum(1)>0.5; L_=(WTall*leg[JTall]).sum(1)>0.5
bridges=int((A_[TI].any(1)&L_[TI].any(1)).sum())
good=bridges==0; ok&=good
print(f'Bridge triangles joining forearm/hand to legs/hips: {bridges} (need 0) -> {"PASS" if good else "FAIL"}')
sys.exit(0 if ok else 1)
