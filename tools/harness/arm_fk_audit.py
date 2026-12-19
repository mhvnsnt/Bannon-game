#!/usr/bin/env python3
"""ARM FK AUDIT (handcuff lane, 2026-12-18; 60Hz gate calibration v2).

Offline FK of the ANIMFIX source clips on a rig2k GLB hierarchy, exactly as
the game samples them (conv q=(x,-y,-z,w), restP + (x,-y,-z)cm offsets),
with and without the RIG_2K_TNORM source-exact translation normalization
(referee offset direction at body segment length). Counts handcuff frames
(both wrists behind chest plane, centre/crossed, below chest) per clip.

Usage: arm_fk_audit.py [glb ...]   (default BANNON + VIPER defaults)
"""
import gzip, json, os, sys
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from arm_weight_audit import load_glb, node_mat

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
REF_T = {'J_Spine1':[1,0,0],'J_Spine2':[1,0,0],'J_Chest':[1,0,0],'J_Neck':[1,0,0],'J_Head':[1,0,0],
 'J_Clavicle_L':[0.1621,0.0231,-0.0809],'J_Shoulder_L':[1,0,0],'J_Elbow_L':[1,0,0],'J_Wrist_L':[1,0,0],
 'J_Clavicle_R':[0.1621,-0.0231,-0.0809],'J_Shoulder_R':[1,0,0],'J_Elbow_R':[1,0,0],'J_Wrist_R':[1,0,0],
 'J_Leg_L':[-0.0709,0.1069,0.0007],'J_Knee_L':[1,0,0],'J_Foot_L':[1,0,0],'J_Toe_L':[1,0,0],
 'J_Leg_R':[-0.0709,-0.1069,0.0007],'J_Knee_R':[1,0,0],'J_Foot_R':[1,0,0],'J_Toe_R':[1,0,0]}
CLIPS = [('idle','FE499E6930958024',None),('walk','9DCFBEA9605B0438',(97,157)),
         ('jog','5650ECD59002AE53',None),('run','5650EBD59002ACA0',None),
         ('strafe','AB0BA9D782E66425',(116,148)),('stance','17926A6CD2694320',None)]

def fnv(s):
    h = 0xcbf29ce484222325
    for b in s.encode(): h = ((h ^ b) * 0x100000001b3) & 0xffffffffffffffff
    return '%016X' % h

def qmat(q):
    x,y,z,w = q
    return np.array([[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],
                     [2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],
                     [2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]])

class Rig:
    def __init__(self, path):
        g,_ = load_glb(path)
        self.nodes = g['nodes']; self.parent = {}
        for i,n in enumerate(self.nodes):
            for c in n.get('children',[]): self.parent[c] = i
        self.name2i = {n['name']:i for i,n in enumerate(self.nodes) if n.get('name')}
        self.hash2name = {fnv(n):n for n in self.name2i}
    _clipcache = {}
    def fk(self, cliphash, frame, fix):
        if cliphash not in self._clipcache:
            p = os.path.join(ROOT,'assets/moves/2k26/clips-animit',cliphash+'.json.jgz')
            self._clipcache[cliphash] = json.loads(gzip.decompress(open(p,'rb').read()))
        d = self._clipcache[cliphash]
        tracks = {self.hash2name[b['hash']]:b for b in d['bones'] if b['hash'] in self.hash2name}
        local = {}
        keep = set()
        for nm in ('J_Hips','J_Chest','J_Shoulder_L','J_Elbow_L','J_Wrist_L','J_Shoulder_R','J_Elbow_R','J_Wrist_R',
                   'J_Leg_L','J_Knee_L','J_Toe_L','J_Foot_L','J_Leg_R','J_Knee_R','J_Toe_R','J_Foot_R'):
            i = self.name2i.get(nm)
            while i is not None and i not in keep: keep.add(i); i = self.parent.get(i)
        for i in keep:
            n = self.nodes[i]
            M = node_mat(n); nm = n.get('name')
            restP = np.array(n.get('translation',[0,0,0]),float)
            if fix and nm in REF_T and np.linalg.norm(restP) > 1e-6:
                d_ = np.array(REF_T[nm],float); restP = d_/np.linalg.norm(d_)*np.linalg.norm(restP)
            if nm in tracks and not nm.startswith(('J_Opponent','J_Dock','J_anim_origin','J_Cam')):
                t = tracks[nm]; fr = min(frame,len(t['q'])-1); q = t['q'][fr]
                tt = np.array(t['t'][fr],float); off = np.array([tt[0],-tt[1],-tt[2]])*0.01
                if nm == 'J_Root': off[0] = 0; off[2] = 0
                M = np.eye(4); M[:3,:3] = qmat([q[1],-q[2],-q[3],q[0]]); M[:3,3] = restP+off
            elif fix:
                M = M.copy(); M[:3,3] = restP
            local[i] = M
        world = {}
        def W(i):
            if i not in world: world[i] = W(self.parent[i]) @ local[i] if i in self.parent else local[i]
            return world[i]
        return {nm:W(i)[:3,3] for nm,i in self.name2i.items() if i in keep}, d['frames']

def metrics(P):
    ch,sl,sr = P['J_Chest'],P['J_Shoulder_L'],P['J_Shoulder_R']
    lat = sl-sr; lat[1] = 0; lat /= np.linalg.norm(lat)
    fwd = np.array([lat[2],0,-lat[0]])
    toe = (P['J_Toe_L']+P['J_Toe_R']-P['J_Foot_L']-P['J_Foot_R'])/2
    if np.dot(fwd,toe) < 0: fwd = -fwd
    lc = lambda q: float(np.dot(q-ch,lat)); fc = lambda q: float(np.dot(q-ch,fwd))
    fwL,fwR,lwL,lwR = fc(P['J_Wrist_L']),fc(P['J_Wrist_R']),lc(P['J_Wrist_L']),lc(P['J_Wrist_R'])
    dist = float(np.linalg.norm(P['J_Wrist_L']-P['J_Wrist_R']))
    cuff = (fwL < -0.02 and fwR < -0.02 and P['J_Wrist_L'][1] < ch[1]-0.15 and P['J_Wrist_R'][1] < ch[1]-0.15
            and ((lwL < 0.02 and lwR > -0.02) or (dist < 0.25 and abs(lwL) < 0.15 and abs(lwR) < 0.15)))
    # pelvis-plane gate v2 metrics (hips origin; hunch cannot move it)
    hips = P['J_Hips']
    fp = lambda q: float(np.dot(q-hips, fwd))
    pair = fp(P['J_Wrist_L']) < -0.04 and fp(P['J_Wrist_R']) < -0.04
    single = fp(P['J_Wrist_L']) < -0.08 or fp(P['J_Wrist_R']) < -0.08
    elbow = fp(P['J_Elbow_L']) < -0.14 or fp(P['J_Elbow_R']) < -0.14
    cross = lwL < -0.05 or lwR > 0.05
    def ang(a,b,c):
        v1,v2 = a-b, c-b
        return float(np.degrees(np.arccos(np.clip(np.dot(v1,v2)/np.linalg.norm(v1)/np.linalg.norm(v2),-1,1))))
    el = min(ang(sl,P['J_Elbow_L'],P['J_Wrist_L']), ang(sr,P['J_Elbow_R'],P['J_Wrist_R']))
    elmax = max(ang(sl,P['J_Elbow_L'],P['J_Wrist_L']), ang(sr,P['J_Elbow_R'],P['J_Wrist_R']))
    kn = max(ang(P['J_Leg_L'],P['J_Knee_L'],P['J_Foot_L']), ang(P['J_Leg_R'],P['J_Knee_R'],P['J_Foot_R']))
    sh = np.array([sl[0]-sr[0],0,sl[2]-sr[2]]); hp = np.array([P['J_Leg_L'][0]-P['J_Leg_R'][0],0,P['J_Leg_L'][2]-P['J_Leg_R'][2]])
    spine = float(np.degrees(np.arccos(np.clip(np.dot(sh,hp)/np.linalg.norm(sh)/np.linalg.norm(hp),-1,1))))
    return cuff, fwL, fwR, lwL, lwR, pair, single, elbow, cross, el, elmax, kn, spine

def maxrun(flags):
    best = cur = 0
    for f in flags: cur = cur+1 if f else 0; best = max(best, cur)
    return best

def main(paths):
    for path in paths:
        rig = Rig(path); print(f"\n== {path}")
        for label,h,win in CLIPS:
            for fix in (False,True):
                _,frames = rig.fk(h,0,fix)
                lo,hi = win if win else (0,frames)
                cuffs = 0; fw = []; lw = []; fl = {'pair':[],'single':[],'elbow':[],'cross':[]}
                elmin, elmax, knmax, spinemax = 999, 0, 0, 0
                for fr in range(lo,hi):
                    P,_ = rig.fk(h,fr,fix)
                    c,fwL,fwR,lwL,lwR,pair,single,elbow,cross,el,elm,kn,spine = metrics(P)
                    cuffs += c; fw += [fwL,fwR]; lw += [lwL,-lwR]
                    fl['pair'].append(pair); fl['single'].append(single)
                    fl['elbow'].append(elbow); fl['cross'].append(cross)
                    elmin = min(elmin,el); elmax = max(elmax,elm); knmax = max(knmax,kn); spinemax = max(spinemax,spine)
                # clips are native 60fps: runs below are 60Hz frames (12f=0.2s gate sustain)
                print(f" {label:7s} fix={int(fix)} frames@60Hz={hi-lo:4d} handcuff={cuffs:4d} "
                      f"pairRun={maxrun(fl['pair']):3d} singleRun={maxrun(fl['single']):3d} "
                      f"elbowRun={maxrun(fl['elbow']):3d} crossRun={maxrun(fl['cross']):3d} "
                      f"elbowAng {elmin:.0f}-{elmax:.0f} kneeMax {knmax:.0f} spineMax {spinemax:.0f} "
                      f"wristFwd min/med {min(fw):+.2f}/{sorted(fw)[len(fw)//2]:+.2f} "
                      f"wristLatOut med {sorted(lw)[len(lw)//2]:+.2f}")
if __name__ == '__main__':
    main(sys.argv[1:] or [os.path.join(ROOT,'assets/characters/bannon/bannon_2k26rig.glb'),
                          os.path.join(ROOT,'assets/characters/viper/viper_2k26rig.glb')])
