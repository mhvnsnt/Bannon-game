#!/usr/bin/env python3
"""Pose stills for any character file (rig lane, Dec 18): front and side views of the file's own skin, posed with
linear blend skinning in Python (not the game engine). Poses: rest; elbows bent 90 + wrists 40; arms raised 70; left knee up + ankle 35
(thigh 70, knee 90). Usage: python3 pose_stills.py out.png label=model.glb [label=model.glb ...]"""
import sys, os, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from gate_rig_motion import Rig
import matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt

def poses(r):
    feet, up, lat, fwd = r.frame(); out = {'rest': []}
    el = []
    for s, sg in (('Left', 1), ('Right', -1)):
        d = r.pos(s + 'Hand') - r.pos(s + 'ForeArm'); d /= np.linalg.norm(d)
        el.append((s + 'ForeArm', np.cross(d, fwd), 90)); el.append((s + 'Hand', np.cross(d, fwd), 40))
    out['elbows 90 wrists 40'] = el
    out['arms raised 70'] = [('LeftArm', fwd, 70), ('RightArm', fwd, -70)]
    out['knee up ankle 35'] = [('LeftUpLeg', lat, -70), ('LeftLeg', lat, 90), ('LeftFoot', lat, 35)]
    return out

def main(png, items):
    fig, ax = plt.subplots(len(items), 8, figsize=(22, 3.6 * len(items)), squeeze=False)
    for row, (lab, f) in enumerate(items):
        r = Rig(f); feet, up, lat, fwd = r.frame(); I = r.tri
        for c, (pn, rots) in enumerate(poses(r).items()):
            V = r.pose_many(rots) if rots else r.rest; Q = V - feet
            for k, (h, nm) in enumerate(((Q @ lat, 'front'), (Q @ fwd, 'side'))):
                a = ax[row, 2 * c + k]; a.triplot(-h if nm == 'front' else h, Q @ up, I, lw=0.08, color='k')
                a.set_aspect('equal'); a.axis('off'); a.set_title(f'{lab} · {pn} · {nm}', fontsize=8)
    fig.suptitle('Pose test, linear blend skinning in Python with each file\'s own skin (not the game engine)', fontsize=10)
    plt.tight_layout(); plt.savefig(png, dpi=90)

if __name__ == '__main__':
    main(sys.argv[1], [a.split('=', 1) for a in sys.argv[2:]])
