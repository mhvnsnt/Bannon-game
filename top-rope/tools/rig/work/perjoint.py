import sys,numpy as np
sys.argv=[sys.argv[0]]+['x','x','x']+sys.argv[1:]
import importlib.util
sp=importlib.util.spec_from_file_location('r','/home/user/work/rig/refit.py')
src=open('/home/user/work/rig/refit.py').read().split("ref,tgt,out=")[0]
ns={};exec(src,ns);info=ns['info']
files=sys.argv[4:]
keys=['LeftArm','LeftForeArm','LeftHand','RightArm','RightForeArm','RightHand','Spine2','Neck','Head','LeftUpLeg','LeftLeg','LeftFoot','Hips']
rows={}
for f in files:
    js,b,nodes,par,J,names,wp,cen,world=info(f)
    d={}
    for i,n in enumerate(names):
        k=n.split(':')[-1]
        if k in keys and i in cen: d[k]=np.median(np.linalg.norm(cen[i]-wp[i],axis=1))
    rows[f.split('/')[-1]]=d
print('joint'.ljust(13),*[k[:22].ljust(23) for k in rows])
for k in keys: print(k.ljust(13),*[('%.3f'%rows[f].get(k,np.nan)).ljust(23) for f in rows])
