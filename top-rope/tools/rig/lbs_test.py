# Pose test by linear blend skinning: same joint rotations applied to the old and the fixed Maime; measures and pictures.
import numpy as np,sys
sys.path.insert(0,'/home/user/work/rig'); import os; sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),'work','local_dec18','rig')); from measure import load,acc,trs
def rotm(axis,deg):
    a=np.radians(deg); axis=np.array(axis,float); axis/=np.linalg.norm(axis); x,y,z=axis; c,s=np.cos(a),np.sin(a); C=1-c
    R=np.eye(4); R[:3,:3]=[[c+x*x*C,x*y*C-z*s,x*z*C+y*s],[y*x*C+z*s,c+y*y*C,y*z*C-x*s],[z*x*C-y*s,z*y*C+x*s,c+z*z*C]]; return R
def skin(f,pose):
    js,b=load(f); nodes=js['nodes']; par={}
    for i,n in enumerate(nodes):
        for c in n.get('children',[]): par[c]=i
    J=js['skins'][0]['joints']; names=[nodes[j]['name'].split(':')[-1] for j in J]
    IB=acc(js,b,js['skins'][0]['inverseBindMatrices']).reshape(-1,4,4).transpose(0,2,1)
    nm={j:nodes[j].get('name','').split(':')[-1] for j in range(len(nodes))}
    memo={}
    def Wp(k):
        if k in memo: return memo[k]
        M=trs(nodes[k])
        if nm[k] in pose:   # rotation about a WORLD axis through the joint, applied in the joint's parent space
            Pw=Wp(par[k]) if k in par else np.eye(4); Wr=(W0(par[k]) if k in par else np.eye(4))
            ax,deg=pose[nm[k]]; axl=np.linalg.inv(Wr[:3,:3])@np.array(ax,float)
            R=rotm(axl,deg); T=np.eye(4); T[:3,3]=M[:3,3]; Ti=np.eye(4); Ti[:3,3]=-M[:3,3]
            M=T@R@Ti@M
        r=(Wp(par[k]) if k in par else np.eye(4))@M; memo[k]=r; return r
    m0={}
    def W0(k):
        if k in m0: return m0[k]
        r=(W0(par[k]) if k in par else np.eye(4))@trs(nodes[k]); m0[k]=r; return r
    mi=[i for i,n in enumerate(nodes) if 'skin' in n][0]; Mw=W0(mi); prs=js['meshes'][nodes[mi]['mesh']]['primitives']
    # every primitive of the skinned mesh (multi-part models such as the 22-part stand-ins), in order
    P=np.concatenate([acc(js,b,pr['attributes']['POSITION']) for pr in prs]); Jn=np.concatenate([acc(js,b,pr['attributes']['JOINTS_0']) for pr in prs]).astype(int); Wt=np.concatenate([acc(js,b,pr['attributes']['WEIGHTS_0']) for pr in prs])
    Sk=np.array([Wp(j)@IB[i] for i,j in enumerate(J)])
    Ph=np.c_[P,np.ones(len(P))]; out=np.zeros((len(P),3))
    for c in range(4): out+=Wt[:,c:c+1]*np.einsum('nij,nj->ni',Sk[Jn[:,c]],Ph)[:,:3]
    rest=(Mw[:3,:3]@P.T).T+Mw[:3,3]
    jw={names[i]:Wp(j)[:3,3] for i,j in enumerate(J)}
    off=np.cumsum([0]+[js['accessors'][pr['attributes']['POSITION']]['count'] for pr in prs])
    I=np.concatenate([acc(js,b,pr['indices']).astype(int).reshape(-1,3)+off[k] for k,pr in enumerate(prs)])
    return rest,out,jw,I
if __name__=='__main__':
    import matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt
    old,new,png=sys.argv[1:4]
    poses={'elbow bend 90°':{'LeftForeArm':([1,0,0],-90),'RightForeArm':([1,0,0],90)},
           'wrist turn 60°':{'LeftHand':([0,1,0],60),'RightHand':([0,1,0],-60)},
           'arms raised 70°':{'LeftArm':([1,0,0],-70),'RightArm':([1,0,0],70)},
           'thigh up 45°':{'LeftUpLeg':([0,0,1],45)}}
    restN,_,_,_=skin(new,{})
    fig,ax=plt.subplots(2,len(poses)+1,figsize=(4*(len(poses)+1),9))
    for row,(f,lab) in enumerate([(old,'before (MAIME_repaired)'),(new,'after (arm fix)')]):
        rest,_,_,I=skin(f,{})
        ax[row,0].triplot(rest[:,2],rest[:,1],I,lw=0.1,color='k'); ax[row,0].set_title(lab+'\nrest',fontsize=9)
        for c,(pn,pose) in enumerate(poses.items(),1):
            r,p,jw,I=skin(f,pose)
            # hand vertices = arm verts below y 0.02 with |z|>0.19 (same set for both files)
            hv=(abs(rest[:,2])>0.19)&(rest[:,1]<0.02)&(rest[:,1]>-0.16)
            mv=np.linalg.norm(p-r,axis=1)
            ax[row,c].triplot(p[:,2],p[:,1],I,lw=0.1,color='k')
            for n in ['LeftArm','LeftForeArm','LeftHand','RightArm','RightForeArm','RightHand']: ax[row,c].plot(jw[n][2],jw[n][1],'ro',ms=3)
            ax[row,c].set_title(f'{pn}\nhand verts moved: median {np.median(mv[hv]):.3f} m',fontsize=9)
            print(lab,pn,'hand verts median move %.3f m, max stretch of any triangle %.2fx'%(np.median(mv[hv]),
                  (np.linalg.norm(p[I[:,0]]-p[I[:,1]],axis=1)/np.maximum(np.linalg.norm(r[I[:,0]]-r[I[:,1]],axis=1),1e-6)).max()))
        for a in ax[row]: a.set_aspect('equal'); a.axis('off')
    fig.suptitle('Maime, front view, skinned with the same joint rotations (linear blend skinning in Python, not the game engine)')
    plt.tight_layout(); plt.savefig(png,dpi=110)
