import json,struct,sys,numpy as np
CT={5120:np.int8,5121:np.uint8,5122:np.int16,5123:np.uint16,5125:np.uint32,5126:np.float32}
NC={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}
def load(p):
    d=open(p,'rb').read();off=12;js=b=None
    while off<len(d):
        L,T=struct.unpack('<I4s',d[off:off+8]);c=d[off+8:off+8+L]
        if T==b'JSON':js=json.loads(c)
        else:b=c
        off+=8+L
    return js,b
def acc(js,b,i):
    a=js['accessors'][i];bv=js['bufferViews'][a['bufferView']];n=NC[a['type']];dt=CT[a['componentType']]
    st=bv.get('byteStride',0);o=bv.get('byteOffset',0)+a.get('byteOffset',0);isz=np.dtype(dt).itemsize
    if st and st!=n*isz:
        bb=b[o:o+st*a['count']];bb=bb+bytes(st*a['count']-len(bb));raw=np.frombuffer(bb,dtype=np.uint8).reshape(a['count'],st)[:,:n*isz].copy()
        x=raw.view(dt).reshape(a['count'],n)
    else: x=np.frombuffer(b,dtype=dt,count=a['count']*n,offset=o).reshape(a['count'],n)
    x=x.astype(np.float64)
    if a.get('normalized'):
        x=x/{np.int8:127,np.uint8:255,np.int16:32767,np.uint16:65535}[dt]
    return x
def trs(n):
    if 'matrix' in n: return np.array(n['matrix']).reshape(4,4).T
    t=np.array(n.get('translation',[0,0,0]));x,y,z,w=n.get('rotation',[0,0,0,1]);s=np.array(n.get('scale',[1,1,1]))
    R=np.array([[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],[2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],[2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]])
    M=np.eye(4);M[:3,:3]=R*s;M[:3,3]=t;return M
p=sys.argv[1];js,b=load(p);nodes=js['nodes']
par={c:i for i,n in enumerate(nodes) for c in n.get('children',[])}
def world(i):
    M=trs(nodes[i]);return world(par[i])@M if i in par else M
sk=js['skins'][0];J=sk['joints'];names=[nodes[j]['name'].replace('mixamorig:','') for j in J]
IBM=acc(js,b,sk['inverseBindMatrices']).reshape(-1,4,4).transpose(0,2,1)
bind=np.array([np.linalg.inv(m) for m in IBM])
# mesh node world (positions are in mesh-node space; skinning ignores node xform, uses bind space)
mn=[i for i,n in enumerate(nodes) if 'mesh' in n][0]
prim=js['meshes'][nodes[mn]['mesh']]['primitives'][0];A=prim['attributes']
P=acc(js,b,A['POSITION']);JI=acc(js,b,A['JOINTS_0']).astype(int);WT=acc(js,b,A['WEIGHTS_0'])
WT=WT/WT.sum(1,keepdims=True)
bp={names[k]:bind[k][:3,3] for k in range(len(J))}
nodepos={names[k]:world(J[k])[:3,3] for k in range(len(J))}
print(p,'verts',len(P),'bones',len(J))
print(' bind vs node-rest offset (m): hips %.3f lhand %.3f'%(np.linalg.norm(bp['Hips']-nodepos['Hips']),np.linalg.norm(bp['LeftHand']-nodepos['LeftHand'])))
# per-vertex dominant weight
dom=WT.max(1)
def chain(a,bn,c):
    ia,ib=names.index(a),names.index(bn)
    A_,B_,C_=bp[a],bp[bn],bp[c];axis=(C_-A_);L1=np.linalg.norm(B_-A_);L2=np.linalg.norm(C_-B_)
    # verts influenced by a or bn
    wa=(WT*(JI==ia)).sum(1);wb=(WT*(JI==ib)).sum(1);m=(wa+wb)>0.5
    # signed distance along limb from joint B, along upper direction for <0
    u1=(B_-A_)/L1;u2=(C_-B_)/L2
    d=np.where(((P-B_)@u2)>=0,(P-B_)@u2,(P-B_)@u1)
    v=m&(d>-L1)&(d<L2)
    # where weights cross 50/50
    frac=wb[v]/(wa[v]+wb[v]+1e-9);dd=d[v]
    order=np.argsort(dd);dd=dd[order];frac=frac[order]
    bins=np.linspace(-0.12,0.12,13);prof=[]
    for lo,hi in zip(bins[:-1],bins[1:]):
        s=(dd>=lo)&(dd<hi);prof.append(frac[s].mean() if s.any() else np.nan)
    # blend zone width: span where 0.1<frac<0.9
    z=dd[(frac>0.1)&(frac<0.9)];width=(z.max()-z.min()) if len(z)>5 else 0
    cross=dd[np.argmin(np.abs(frac-0.5))] if len(frac) else np.nan
    hard=((frac<0.02)|(frac>0.98))[(np.abs(dd)<0.04)].mean() if (np.abs(dd)<0.04).any() else np.nan
    # distance of joint from mesh centerline: verts within 2cm along limb
    ring=P[v][np.abs(d[v])<0.02];off=np.linalg.norm(ring.mean(0)-B_) if len(ring)>3 else np.nan
    rad=np.linalg.norm(ring-ring.mean(0),axis=1).mean() if len(ring)>3 else np.nan
    print(' %-14s 50/50 at %+.3fm  blend width %.3fm  hard-cut share near joint %.0f%%  joint off-centre %.3fm (limb radius %.3f)  L1 %.2f L2 %.2f'%(bn,cross,width,100*hard,off,rad,L1,L2))
    print('   profile -12..+12cm:',' '.join('%.2f'%x for x in prof))
for s in ['Left','Right']:
    chain(s+'Arm',s+'ForeArm',s+'Hand'); chain(s+'Shoulder',s+'Arm',s+'ForeArm')
    chain(s+'UpLeg',s+'Leg',s+'Foot'); chain('Hips',s+'UpLeg',s+'Leg')
