import json, numpy as np, sys, os
exec(open('fit.py').read().split('X={};Y={}')[0])
Ms=np.load('M.npy',allow_pickle=True).item()
# root rotation map
Mroot=np.diag([1.,1.,-1.,1.])
Ms.pop('J_Dock',None)
G=np.diag([1.,-1.,-1.])
def qrot(q,v):
    w,x,y,z=q; u=np.array([x,y,z]); return v+2*np.cross(u,np.cross(u,v)+w*v)
def slerp(a,b,t):
    d=np.dot(a,b)
    if d<0: b=-b; d=-d
    if d>0.9995: r=a+t*(b-a); return r/np.linalg.norm(r)
    th=np.arccos(d); return (np.sin((1-t)*th)*a+np.sin(t*th)*b)/np.sin(th)
def reduce(vals, err, kind):
    n=len(vals); keep=[0,n-1] if n>1 else [0]
    def bad(i0,i1):
        worst=-1; wi=None
        for i in range(i0+1,i1):
            t=(i-i0)/(i1-i0)
            if kind=='q':
                p=slerp(vals[i0],vals[i1],t); e=np.degrees(2*np.arccos(min(1,abs(np.dot(p,vals[i])))))
            else:
                p=vals[i0]+t*(vals[i1]-vals[i0]); e=np.linalg.norm(p-vals[i])
            if e>worst: worst=e; wi=i
        return wi if worst>err else None
    stack=[(0,n-1)] if n>1 else []
    while stack:
        a,b=stack.pop(); i=bad(a,b)
        if i is not None: keep.append(i); stack+= [(a,i),(i,b)]
    keep=sorted(set(keep))
    if kind=='q' and n>1 and all(np.allclose(vals[k],vals[0],atol=1e-4) for k in range(n)): keep=[0,n-1]
    return keep
def packq(Q):
    Q=np.array(Q)
    for i in range(1,len(Q)):
        if np.dot(Q[i],Q[i-1])<0: Q[i]=-Q[i]
    k=reduce(Q,0.5,'q'); return {'t':k,'q':[int(round(v*1000)) for i in k for v in Q[i]] }
def packp(P,trk=None):
    P=np.array(P); k=reduce(P,0.002,'p'); d={'t':k,'p':[int(round(v*10000)) for i in k for v in P[i]]}
    if trk is not None: d={'t':k,'q':[trk['q'][trk['t'].index(i)*4+j] if False else 0 for i in []],**d}
    return d
def convert(r, role, perf_role='attacker'):
    bones={h2j.get(b['hash'],b['hash']):b for b in r['bones']}
    tracks={}
    for b in r['bones']:
        j=h2j.get(b['hash']); 
        if not j: continue
        m=name_map(j)
        if m not in Ms: continue
        rq=np.array(b['q'],float)[:,[1,2,3,0]]
        Q=rq@Ms[m].T; Q/=np.linalg.norm(Q,axis=1)[:,None]
        tracks[m]=packq(Q)
    R=bones['J_Root']; H=bones['J_Hips']; n=len(R['q'])
    hp=[G@(np.array(R['t'][f])+qrot(R['q'][f],np.array(H['t'][f])))*0.01 for f in range(n)]
    hp_pack=packp(hp); tracks['mixamorig:Hips'].update({'p':None})
    # Hips p uses its own key times: merge by keeping union of times
    hq=np.array(H['q'],float)[:,[1,2,3,0]]@Ms['mixamorig:Hips'].T; hq/=np.linalg.norm(hq,axis=1)[:,None]
    for i in range(1,len(hq)):
        if np.dot(hq[i],hq[i-1])<0: hq[i]=-hq[i]
    kt=sorted(set(reduce(hq,0.5,'q'))|set(reduce(np.array(hp),0.002,'p')))
    tracks['mixamorig:Hips']={'t':kt,'q':[int(round(v*1000)) for i in kt for v in hq[i]],'p':[int(round(v*10000)) for i in kt for v in hp[i]]}
    for jn in ['J_anim_origin','J_Opponent']:
        if jn in bones and jn in tracks:
            P=np.array(bones[jn]['t'],float)*0.01
            if np.abs(P).max()>1e-6:
                Q=np.array(bones[jn]['q'],float)[:,[1,2,3,0]]@Ms[jn].T; Q/=np.linalg.norm(Q,axis=1)[:,None]
                for i in range(1,len(Q)):
                    if np.dot(Q[i],Q[i-1])<0: Q[i]=-Q[i]
                kt=sorted(set(reduce(Q,0.5,'q'))|set(reduce(P,0.002,'p')))
                tracks[jn]={'t':kt,'q':[int(round(v*1000)) for i in kt for v in Q[i]],'p':[int(round(v*10000)) for i in kt for v in P[i]]}
    rq=np.array(R['q'],float)[:,[1,2,3,0]]@Mroot.T; rp=np.array(R['t'],float)@np.diag([.01,-.01,-.01])
    for i in range(1,n):
        if np.dot(rq[i],rq[i-1])<0: rq[i]=-rq[i]
    kt=sorted(set(reduce(rq,0.5,'q'))|set(reduce(rp,0.002,'p')))
    root={'t':kt,'q':[int(round(v*1000)) for i in kt for v in rq[i]],'p':[int(round(v*10000)) for i in kt for v in rp[i]]}
    hl=np.array(H['t'],float)*0.01; hk=reduce(hl,0.002,'p')
    hipsLocal={'t':hk,'p':[int(round(v*10000)) for i in hk for v in hl[i]]}
    return {'move':'animit_%d_%s'%(r.get('motion_id',0),r['clip_hash'].lower()),'fps':r['fps'],'duration':round(r['duration_s'],4),'loop':False,
      'performers':[{'role':perf_role,'tracks':tracks,'_root':root,'_hipsLocal':hipsLocal}],
      '_retarget':{'source_clip':r['clip_hash'],'source_motion_id':r.get('motion_id'),'source_file':r.get('source_file'),'move_name':r.get('move_name'),
        'action_role':role,
        'retargeter':'tools/retarget/k26_to_universal.py (per-bone rotation maps fitted from the 69 clips that exist both raw and in anim26; matches Savi\'s retargeted clips, see validation)',
        'rig':'universal 175-joint rig (PR #217), rest from bannon_2k26_flipped.glb','source_rig':'2K26 165-joint rig (top-rope/docs/decoded/2k-physics/2k26/rig_2k26.json)',
        'frame_map':'G = diag(1,-1,-1) + cm->m; quats bind-relative XYZW','hips_p':'WORLD offset from bind (creator path); engine exact path uses _root + _hipsLocal instead, never both',
        'keyframe_reduction':'error-bounded slerp/lerp: 0.5 deg / 2 mm max error','tracks':len(tracks),'frames':n},
      '_packed':'k26c/2: t=frame index at fps; q=quat xyzw x1000 ints flat; p=metres x10000 ints flat'}
