#!/usr/bin/env python3
"""Offline FK simulation of ANIMFIX v1.7 locomotion vs v1.6.1, on the real 2K skeleton
(sting_havoc89.glb nodes) with the real decoded clips. Fighter translates at game speed
(walk 1.35, run 2.43 m/s sim; SIM_PACE 0.88). Clip sampled at rate = speed/native (v1.7)
vs old clamp + real-dt advance (v1.6.1: clip clock 1/0.88 faster than sim travel).
Planted foot = ankle within 4 cm of its contact height; slide = world horizontal speed
of a planted foot. Foot-lock (v1.7 order: IK last) pins planted feet exactly, so its
slide is 0 by construction until release; reported separately as lock coverage."""
import gzip, json, struct, math, statistics as st, pathlib
ROOT = pathlib.Path(__file__).resolve().parents[3]
data = open(ROOT/'assets/models/2k26/sting/sting_havoc89.glb','rb').read()
ln = struct.unpack('<I', data[12:16])[0]; gltf = json.loads(data[20:20+ln])
nodes = gltf['nodes']; parent = {}
for i,n in enumerate(nodes):
    for c in n.get('children',[]): parent[c] = i
byname = {n.get('name'):i for i,n in enumerate(nodes) if n.get('name')}
bh = json.load(open(ROOT/'assets/moves/2k26/clip-joint-hashes.json'))['hash_to_joint']
def qmul(a,b):
    x1,y1,z1,w1=a; x2,y2,z2,w2=b
    return [w1*x2+x1*w2+y1*z2-z1*y2, w1*y2-x1*z2+y1*w2+z1*x2, w1*z2+x1*y2-y1*x2+z1*w2, w1*w2-x1*x2-y1*y2-z1*z2]
def qrot(q,v):
    x,y,z,w=q; vx,vy,vz=v
    cx=y*vz-z*vy+w*vx; cy=z*vx-x*vz+w*vy; cz=x*vy-y*vx+w*vz
    return [vx+2*(y*cz-z*cy), vy+2*(z*cx-x*cz), vz+2*(x*cy-y*cx)]
def conv(q): return [q[1],-q[2],-q[3],q[0]]
order=[]
def visit(i):
    order.append(i)
    for ch in nodes[i].get('children',[]): visit(ch)
for r in [i for i in range(len(nodes)) if i not in parent]: visit(r)
rest={n.get('name'):n.get('translation',[0,0,0]) for n in nodes}
restq={n.get('name'):n.get('rotation',[0,0,0,1]) for n in nodes}
def clip_feet(h):
    c=json.loads(gzip.open(ROOT/f'assets/moves/2k26/clips-animit/{h}.json.jgz','rt').read())
    tracks={}
    for t in c['bones']:
        nm=bh.get(t['hash'])
        if nm in byname: tracks[nm]=t
    feet={'L':[],'R':[]}
    for fr in range(c['frames']):
        W={}
        for i in order:
            n=nodes[i]; nm=n.get('name')
            lp=list(rest.get(nm,[0,0,0])); lq=list(restq.get(nm,[0,0,0,1]))
            t=tracks.get(nm)
            if t:
                if t.get('q') and fr<len(t['q']): lq=conv(t['q'][fr])
                if t.get('t') and fr<len(t['t']):
                    tt=t['t'][fr]; x,y,z=tt[0]*.01,-tt[1]*.01,-tt[2]*.01
                    if nm=='J_Root': x,z=0,0
                    lp=[lp[0]+x,lp[1]+y,lp[2]+z]
            p=parent.get(i)
            if p is None: W[i]=(lp,lq)
            else:
                pp,pq=W[p]; rp=qrot(pq,lp); W[i]=([pp[0]+rp[0],pp[1]+rp[1],pp[2]+rp[2]],qmul(pq,lq))
        for s in 'LR': feet[s].append(W[byname[f'J_Foot_{s}']][0])
    rt=[t for t in c['bones'] if bh.get(t['hash'])=='J_Root'][0]['t']
    return feet, rt, c['frames']/60
def simulate(h, win, native, game_speed, rate, clock_k, label):
    feet, rt, dur = clip_feet(h)
    a,b = (win if win else (0,dur))
    # forward axis in clip space from root travel over window
    i0,i1=int(a*60),int(b*60)-1
    dx=rt[i1][0]-rt[i0][0]; dz=-(rt[i1][2]-rt[i0][2]); L=math.hypot(dx,dz) or 1
    fx,fz=dx/L,dz/L
    dt=1/240; T=6.0; slides=[]; contacts=0; was={'L':False,'R':False}; planted_frames=0; frames=0
    prev={}; lock={}; lock_frames=0
    for step in range(int(T/dt)):
        t=step*dt
        ct=a+((t*rate*clock_k)%(b-a))
        fr=ct*60; i=int(fr)%len(feet['L']); j=(i+1)%len(feet['L']); al=fr-int(fr)
        # wrap j inside window
        if win and j>=int(b*60): j=int(a*60)
        travel=game_speed*t  # sim metres along forward
        frames+=1
        for s in 'LR':
            p=[feet[s][i][k]+(feet[s][j][k]-feet[s][i][k])*al for k in range(3)]
            fwd=p[0]*fx+p[2]*fz; side=-p[0]*fz+p[2]*fx
            world=(travel+fwd, p[1], side)
            planted=p[1]<0.13
            if planted and not was[s]: contacts+=1
            was[s]=planted
            if planted:
                planted_frames+=1
                if s not in lock: lock[s]=world
                if math.hypot(world[0]-lock[s][0],world[2]-lock[s][2])>0.28: del lock[s]
                else: world=lock[s]; lock_frames+=1
                if s in prev: slides.append(math.hypot(world[0]-prev[s][0],world[2]-prev[s][2])/dt)
            elif s in lock: del lock[s]
            prev[s]=world
    print(json.dumps({'label':label,'clip':h,'gameSpeed':game_speed,'rate':round(rate,3),
      'slideMed_mps':round(st.median(slides),3) if slides else None,
      'slideP90_mps':round(sorted(slides)[int(len(slides)*0.9)],3) if slides else None,
      'stepsPerSec':round(contacts/T,2),'plantedShare':round(planted_frames/(2*frames),2),'lockShareOfPlanted':round(lock_frames/max(planted_frames,1),2)}))
# v1.7: rate = game/native, sim clock (clock_k=1)
simulate('9DCFBEA9605B0438',[97/60,157/60],1.49,1.35,1.35/1.49,1,'v1.7 walk')
simulate('5650ECD59002AE53',None,2.84,2.43,2.43/2.84,1,'v1.7 run(jog clip)')
simulate('5650EBD59002ACA0',None,4.37,3.6,3.6/4.37,1,'v1.7 dash(run clip)')
simulate('AB0BA9D782E66425',[116/60,148/60],1.04,1.35,1.35/1.04,1,'v1.7 strafe')
# v1.6.1: stumble walk clip, rate clamp(1.35/1.58)=0.85, real-dt clock 1/0.88
simulate('CBEF2D6D73B16E4E',None,1.58,1.35,max(0.55,min(1.6,1.35/1.58)),1/0.88,'v1.6.1 walk(stumble)')
simulate('5650ECD59002AE53',None,2.85,2.43,max(0.55,min(1.6,2.43/2.85)),1/0.88,'v1.6.1 run(jog,real-dt)')
