import sys
exec(open(__import__('os').path.join(__import__('os').environ.get('FOLD') or __import__('os').path.dirname(__import__('os').path.abspath(__import__('sys').argv[0])),'weights.py')).read().split("print(p,'verts'")[0])
import matplotlib;matplotlib.use('Agg');import matplotlib.pyplot as plt
from numpy.linalg import inv
out=sys.argv[2]
pj=[J.index(par[j]) if (j in par and par[j] in J) else -1 for j in J]
local=[bind[k] if pj[k]<0 else inv(bind[pj[k]])@bind[k] for k in range(len(J))]
def rot(axis,deg):
    a=np.array(axis,float);a/=np.linalg.norm(a);t=np.radians(deg);K=np.array([[0,-a[2],a[1]],[a[2],0,-a[0]],[-a[1],a[0],0]])
    M=np.eye(4);M[:3,:3]=np.eye(3)+np.sin(t)*K+(1-np.cos(t))*K@K;return M
def skin(bends):
    G=[None]*len(J)
    for k in range(len(J)):
        L=local[k].copy()
        if names[k] in bends:
            ax,deg=bends[names[k]]
            # axis given in bind world space -> convert into joint local frame
            Rw=bind[k][:3,:3];axl=inv(Rw)@np.array(ax,float)
            L=L@rot(axl,deg)
        G[k]=L if pj[k]<0 else G[pj[k]]@L
    S=np.array([G[k]@IBM[k] for k in range(len(J))])
    Ph=np.c_[P,np.ones(len(P))]
    V=np.zeros((len(P),3))
    for c in range(4):
        M=S[JI[:,c]];V+=WT[:,c,None]*np.einsum('nij,nj->ni',M,Ph)[:,:3]
    return V,np.array([g[:3,3] for g in G])
grp={}
for i,n in enumerate(names):
    g='torso'
    for key,v in [('Hand','hand'),('ForeArm','fore'),('Arm','upper'),('Shoulder','torso'),('UpLeg','thigh'),('Leg','shin'),('Foot','foot'),('Toe','foot'),('Head','head'),('Neck','head')]:
        if key in n: g=v;break
    grp[i]=g
col={'torso':'#888888','upper':'#d9534f','fore':'#f0ad4e','hand':'#5cb85c','thigh':'#0275d8','shin':'#5bc0de','foot':'#9b59b6','head':'#aaaaaa'}
dom=JI[np.arange(len(P)),WT.argmax(1)];C=[col[grp[d]] for d in dom]
# bend axes: elbows bend toward the front (-z or +z), knees backward. use world axes in bind space
_LAT=bp['LeftUpLeg']-bp['RightUpLeg'];_LAT[1]=0;_LAT/=np.linalg.norm(_LAT);fwd=np.cross(_LAT,[0,1.0,0]);fwd/=np.linalg.norm(fwd)  # facing-aware (+Z or +X models)
def arm_axis(s):
    d=bp[s+'Hand']-bp[s+'ForeArm'];d/=np.linalg.norm(d);a=np.cross(d,fwd);return a/np.linalg.norm(a)
bends_e={s+'ForeArm':(arm_axis(s),100) for s in ['Left','Right']}
bends_e.update({s+'Arm':(arm_axis(s),-30) for s in ['Left','Right']})
bends_k={s+'Leg':([1,0,0],-100) for s in ['Left','Right']}
bends_k.update({s+'UpLeg':([1,0,0],60) for s in ['Left','Right']})
fig,ax=plt.subplots(1,3,figsize=(15,7),facecolor='black')
for a in ax: a.set_facecolor('black');a.set_aspect('equal');a.axis('off')
V0,G0=skin({});V1,G1=skin(bends_e);V2,G2=skin(bends_k)
def draw(a,V,G,i0,i1):
    a.scatter(V[:,i0],V[:,1],s=0.15,c=C,linewidths=0)
    for k in range(len(J)):
        if pj[k]>=0 and 'Hand' not in names[k][-8:] or names[k].endswith('Hand'):
            if pj[k]>=0: a.plot([G[pj[k]][i0],G[k][i0]],[G[pj[k]][1],G[k][1]],color='white',lw=1.2)
    a.scatter(G[:,i0],G[:,1],s=10,c='white',zorder=5)
draw(ax[0],V0,G0,0,1);draw(ax[1],V1,G1,0,1);draw(ax[2],V2,G2,2,1)
plt.tight_layout();plt.savefig(out,dpi=110,facecolor='black')
