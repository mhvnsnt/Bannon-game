# Per-joint range of motion and angular speed across the whole 2K26 library (k26c/2 clips on main).
import json,zipfile,glob,sys,numpy as np,multiprocessing as mp,os
REST=json.load(open('/home/user/bg/top-rope/docs/rig/universal_rest.json'))['joints']
by={j['clip_track']:j for j in REST}; kids={}
for j in REST:
    if j['parent']: kids.setdefault(j['parent'],[]).append(j)
BODY=[t for t in by if t.startswith('mixamorig:') and 'Hand' not in t.split(':')[1][4:] or t in('mixamorig:LeftHand','mixamorig:RightHand')]
BODY=[t for t in by if t.startswith('mixamorig:') and not any(f in t for f in ['Index','Middle','Ring','Pinky','Thumb'])]
def axis(t):
    j=by[t]; ks=[k for k in kids.get(j['name'],[]) if k['clip_track'].startswith('mixamorig:') and np.linalg.norm(k['local_t'])>1e-4]
    if not ks: ks=[k for k in kids.get(j['name'],[]) if np.linalg.norm(k['local_t'])>1e-4]
    if not ks: return np.array([0,1.,0])
    v=np.array(ks[0]['local_t'],float); return v/np.linalg.norm(v)
AX={t:axis(t) for t in BODY}
def swing_twist(q,a):  # q xyzw arrays (n,4), a unit axis -> swing deg, twist deg (signed)
    v=q[:,:3]; w=q[:,3]; p=(v@a)[:,None]*a; tw=np.c_[p,w]; n=np.linalg.norm(tw,axis=1); n[n<1e-9]=1; tw/=n[:,None]
    twist=2*np.degrees(np.arctan2(tw[:,:3]@a,tw[:,3])); twist=(twist+180)%360-180
    # swing = q * conj(twist)
    sw_w=np.abs(q[:,3]*tw[:,3]+(q[:,:3]*tw[:,:3]).sum(1)); swing=2*np.degrees(np.arccos(np.clip(sw_w,0,1)))
    return swing,twist
def clip(c):
    out={}
    fps=c.get('fps',30)
    for perf in c['performers']:
        for t,tr in perf['tracks'].items():
            if t not in AX or 'q' not in tr: continue
            q=np.array(tr['q'],float).reshape(-1,4)/1000; q/=np.linalg.norm(q,axis=1)[:,None]
            q[q[:,3]<0]*=-1
            sw,tw=swing_twist(q,AX[t]); tot=2*np.degrees(np.arccos(np.clip(np.abs(q[:,3]),0,1)))
            tt=np.array(tr['t']); sp=0
            if len(tt)>1:
                d=np.abs((q[1:]*q[:-1]).sum(1)); ang=2*np.degrees(np.arccos(np.clip(d,0,1))); dt=np.diff(tt)/fps
                sp=float((ang/dt).max())
            o=out.setdefault(t,[0,-999,999,0,0])
            o[0]=max(o[0],float(sw.max())); o[1]=max(o[1],float(tw.max())); o[2]=min(o[2],float(tw.min())); o[3]=max(o[3],float(tot.max())); o[4]=max(o[4],sp)
    return out
def zipwork(z):
    res=[]; Z=zipfile.ZipFile(z)
    for n in Z.namelist():
        if not n.endswith('.json'): continue
        try: c=json.loads(Z.read(n)); res.append((os.path.basename(n),c['_retarget'].get('move_name') if isinstance(c.get('_retarget'),dict) else c.get('move'),clip(c)))
        except Exception as e: res.append((os.path.basename(n),None,{'_err':repr(e)[:80]}))
    return res
if __name__=='__main__':
    zs=sorted(glob.glob('/home/user/bg/top-rope/assets/bundles/anim26/*.zip'))
    with mp.Pool(4) as p:
        allr=[]
        for i,r in enumerate(p.imap_unordered(zipwork,zs)): allr+=r; print(i,len(allr),flush=True)
    json.dump(allr,open('clipstats.json','w'))
