import json,numpy as np,glob,sys
exec(open('glbinfo.py').read().split('R=[]')[0])
def acc2(js,b,i):
    a=js['accessors'][i]; bv=js['bufferViews'][a['bufferView']]
    n={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}[a['type']]
    dt={5126:np.float32,5121:np.uint8,5123:np.uint16,5122:np.int16,5120:np.int8,5125:np.uint32}[a['componentType']]
    o=bv.get('byteOffset',0)+a.get('byteOffset',0); st=bv.get('byteStride')
    isz=np.dtype(dt).itemsize
    if st and st!=n*isz:
        raw=np.frombuffer(b,dtype=np.uint8,count=st*a['count'],offset=o).reshape(a['count'],st)[:,:n*isz]
        v=raw.copy().view(dt).reshape(a['count'],n)
    else: v=np.frombuffer(b,dtype=dt,count=a['count']*n,offset=o).reshape(a['count'],n)
    v=v.astype(np.float64)
    if a.get('normalized'):
        v=v/{5121:255,5123:65535,5122:32767,5120:127}[a['componentType']]
    return v
for p in sys.argv[1:]:
    js,b=load(p); nodes=js['nodes']; par={}
    for i,n in enumerate(nodes):
        for c in n.get('children',[]): par[c]=i
    W={}
    def world(i):
        if i in W: return W[i]
        M=trs(nodes[i]); M=world(par[i])@M if i in par else M; W[i]=M; return M
    sk=js['skins'][0]; J=sk['joints']; names=[nodes[j]['name'].split(':')[-1] for j in J]
    wp=np.array([world(j)[:3,3] for j in J])
    ibm=acc2(js,b,sk['inverseBindMatrices']).reshape(-1,4,4).transpose(0,2,1)
    with np.errstate(all='ignore'):
        bp=np.array([np.linalg.pinv(m)[:3,3] for m in ibm])
    # mesh node world transform
    meshnode=[i for i,n in enumerate(nodes) if 'mesh' in n and 'skin' in n]
    D_rest=[];D_bind=[];ys=[]
    for mi in meshnode:
        for pr in js['meshes'][nodes[mi]['mesh']]['primitives']:
            P=acc2(js,b,pr['attributes']['POSITION']); Jn=acc2(js,b,pr['attributes']['JOINTS_0']).astype(int); Wt=acc2(js,b,pr['attributes']['WEIGHTS_0'])
            top=Jn[np.arange(len(Jn)),Wt.argmax(1)]
            Mw=world(mi); Pw=(Mw[:3,:3]@P.T).T+Mw[:3,3]
            ys.append(Pw[:,1])
            D_rest.append(np.linalg.norm(Pw-wp[top],axis=1)); D_bind.append(np.linalg.norm(P-bp[top],axis=1))
    Dr=np.concatenate(D_rest);Db=np.concatenate(D_bind);Y=np.concatenate(ys)
    L=wp[names.index('LeftUpLeg')]-wp[names.index('RightUpLeg')]; U=wp[names.index('Head')]-wp[names.index('Hips')]
    F=np.cross(L,U)  # for right-handed char with left,up -> forward = left x up? 
    T=wp[names.index('LeftToeBase')]-wp[names.index('LeftFoot')]
    print(p.split('/')[-1], 'verts',len(Dr),'vert->top bone dist median rest %.3f bind %.3f'%(np.median(Dr),np.nanmedian(Db)),
      'mesh y %.2f..%.2f'%(Y.min(),Y.max()), 'left',(L/np.linalg.norm(L)).round(2),'up',(U/np.linalg.norm(U)).round(2),'toe dir',(T/np.linalg.norm(T)).round(2),'leftxup',(F/np.linalg.norm(F)).round(2))
