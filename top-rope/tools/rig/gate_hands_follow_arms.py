# GATE (rig lane, Dec 18): a character's hands must follow its arms and must not follow its legs.
# Pose test by linear blend skinning with the file's own skin. Fails (exit 1) if, for either side:
#   - bending the elbow 90 deg moves the hand vertices less than 0.10 m (hands left behind), or
#   - lifting a thigh 45 deg moves the hand vertices more than 0.005 m (hands riding the legs).
# Usage: python3 gate_hands_follow_arms.py model.glb   (58-joint mixamorig rigs, Y up, Z lateral, as Bannon's)
import sys,os,numpy as np
sys.path.insert(0,os.path.dirname(__file__)); sys.path.insert(0,os.path.join(os.path.dirname(__file__),'work','local_dec18','rig'))
from lbs_test import skin
f=sys.argv[1]; rest,_,_,_=skin(f,{}); ok=True
for s,sg in [('Left',1),('Right',-1)]:
    hv=(sg*rest[:,2]>0.19)&(rest[:,1]<0.02)&(rest[:,1]>-0.16)
    _,p,_,_=skin(f,{s+'ForeArm':([1,0,0],-90*sg)}); a=np.median(np.linalg.norm(p-rest,axis=1)[hv])
    _,p,_,_=skin(f,{s+'UpLeg':([0,0,1],45)}); l=np.median(np.linalg.norm(p-rest,axis=1)[hv])
    good=a>=0.10 and l<=0.005; ok&=good
    print(f'{s}: hand moves {a:.3f} m with the elbow (need >= 0.10), {l:.3f} m with the thigh (need <= 0.005) -> {"PASS" if good else "FAIL"}')
sys.exit(0 if ok else 1)
