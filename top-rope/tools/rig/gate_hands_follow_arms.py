# GATE (rig lane, Dec 18; hand selection fixed Dec 18 17:2xZ, Spawn thread): a character's hands must follow its arms and must not follow its legs.
# Pose test by linear blend skinning with the file's own skin. Fails (exit 1) if, for either side:
#   - bending the elbow 90 deg moves the hand vertices less than 0.10 m (median; hands left behind), or
#   - lifting a thigh 45 deg moves the hand vertices more than 0.005 m (95th percentile; hands riding the legs), or
#   - any triangle joins a vertex owned (>0.5) by the forearm/hand to one owned by the legs/hips (a bridge: it
#     stretches a strip from hand to thigh when the character sits or bends; Savi's Dec 18 round saw these).
# Hand vertices = vertices carrying at least half their skin weight on the Hand bone or any bone under it
# (finger bones may be unnamed, e.g. bone_10..19 on the Mixamo reblends). The first version picked a fixed
# position box, which on wide models (Titan, Brutus) caught mostly thigh vertices and failed them falsely.
# Usage: python3 gate_hands_follow_arms.py model.glb   (mixamorig-style rigs, Y up, Z lateral, as Bannon's)
import sys,os,numpy as np
sys.path.insert(0,os.path.dirname(__file__)); sys.path.insert(0,os.path.join(os.path.dirname(__file__),'work','local_dec18','rig'))
from lbs_test import skin
from measure import load,acc
f=sys.argv[1]; rest,_,_,_=skin(f,{}); ok=True
js,b=load(f); nodes=js['nodes']; J=js['skins'][0]['joints']
par={c:i for i,n in enumerate(nodes) for c in n.get('children',[])}
nm=lambda k: nodes[k].get('name','').split(':')[-1]
def under(k,name):
    while True:
        if nm(k)==name: return True
        if k not in par: return False
        k=par[k]
for s,sg in [('Left',1),('Right',-1)]:
    hand=np.array([under(j,s+'Hand') for j in J])
    w=np.zeros(len(rest))
    for prim in [p for m in js['meshes'] for p in m['primitives']][:1]:
        Jt=acc(js,b,prim['attributes']['JOINTS_0']).reshape(-1,4).astype(int); Wt=acc(js,b,prim['attributes']['WEIGHTS_0']).reshape(-1,4)
        w=(Wt*hand[Jt]).sum(1)
    hv=w>=0.5
    if hv.sum()<10: print(f'{s}: only {hv.sum()} hand vertices -> FAIL'); ok=False; continue
    _,p,_,_=skin(f,{s+'ForeArm':([1,0,0],-90*sg)}); a=np.median(np.linalg.norm(p-rest,axis=1)[hv])
    _,p,_,_=skin(f,{s+'UpLeg':([0,0,1],45)}); l=np.percentile(np.linalg.norm(p-rest,axis=1)[hv],95)
    good=a>=0.10 and l<=0.005; ok&=good
    print(f'{s}: {hv.sum()} hand verts; move {a:.3f} m with the elbow (need >= 0.10), {l:.4f} m with the thigh (95th pct, need <= 0.005) -> {"PASS" if good else "FAIL"}')
LEGS=('LeftUpLeg','RightUpLeg','Hips')
leg=np.array([any(under(j,n) for n in LEGS) and not any(under(j,n) for n in ('Spine','LeftShoulder','RightShoulder')) for j in J])
fore=np.array([under(j,'LeftForeArm') or under(j,'RightForeArm') for j in J])
bridges=0
for prim in [p for m in js['meshes'] for p in m['primitives']]:
    Jt=acc(js,b,prim['attributes']['JOINTS_0']).reshape(-1,4).astype(int); Wt=acc(js,b,prim['attributes']['WEIGHTS_0']).reshape(-1,4)
    A=(Wt*fore[Jt]).sum(1)>0.5; L=(Wt*leg[Jt]).sum(1)>0.5
    T=acc(js,b,prim['indices']).reshape(-1,3).astype(int)
    bridges+=int((A[T].any(1)&L[T].any(1)).sum())
good=bridges==0; ok&=good
print(f'Bridge triangles joining forearm/hand to legs/hips: {bridges} (need 0) -> {"PASS" if good else "FAIL"}')
sys.exit(0 if ok else 1)
