import json, struct, sys, numpy as np
def load(p):
    d=open(p,'rb').read(); assert d[:4]==b'glTF'
    off=12; js=None; bin_=None
    while off<len(d):
        L,T=struct.unpack('<I4s',d[off:off+8]); c=d[off+8:off+8+L]
        if T==b'JSON': js=json.loads(c)
        elif T==b'BIN\x00': bin_=c
        off+=8+L
    return js,bin_
def acc(js,b,i):
    a=js['accessors'][i]; bv=js['bufferViews'][a['bufferView']]
    n={'SCALAR':1,'VEC3':3,'VEC4':4,'MAT4':16}[a['type']]
    dt={5126:np.float32}[a['componentType']]
    o=bv.get('byteOffset',0)+a.get('byteOffset',0)
    return np.frombuffer(b,dtype=dt,count=a['count']*n,offset=o).reshape(a['count'],n)
def trs(n):
    if 'matrix' in n: return np.array(n['matrix']).reshape(4,4).T
    t=np.array(n.get('translation',[0,0,0]));r=n.get('rotation',[0,0,0,1]);s=np.array(n.get('scale',[1,1,1]))
    x,y,z,w=r
    R=np.array([[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],[2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],[2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]])
    M=np.eye(4);M[:3,:3]=R*s;M[:3,3]=t;return M
def info(p):
    js,b=load(p); nodes=js['nodes']; par={}
    for i,n in enumerate(nodes):
        for c in n.get('children',[]): par[c]=i
    W={}
    def world(i):
        if i in W: return W[i]
        M=trs(nodes[i]); 
        if i in par: M=world(par[i])@M
        W[i]=M; return M
    out=[]
    for sk in js.get('skins',[]):
        J=sk['joints']; names=[nodes[j].get('name','') for j in J]
        pos={names[k]:world(j)[:3,3] for k,j in enumerate(J)}
        ys=np.array([v[1] for v in pos.values()])
        # mesh bounds
        mins=[];maxs=[]
        for m in js['meshes']:
            for pr in m['primitives']:
                a=js['accessors'][pr['attributes']['POSITION']]; mins.append(a.get('min'));maxs.append(a.get('max'))
        root=J[0]; chain=[]; i=root
        while i in par: i=par[i]; chain.append((nodes[i].get('name'), nodes[i].get('scale'), nodes[i].get('rotation')))
        def g(*ks):
            for k in ks:
                for nm in pos:
                    if nm.split(':')[-1].lower()==k.lower(): return pos[nm]
        hips=g('Hips','J_Hips','pelvis'); lf=g('LeftFoot','J_Foot_L','foot_l'); head=g('Head','J_Head','head')
        lt=g('LeftToeBase','J_Toe_L'); lh=g('LeftHand','J_Wrist_L')
        out.append(dict(file=p.split('/')[-1],joints=len(J),prefix=sorted({nm.split(':')[0] for nm in names if ':' in nm}),
          sample=names[:6],has_J=sum(nm.startswith('J_') for nm in names),
          hips=None if hips is None else hips.round(3).tolist(),head=None if head is None else head.round(3).tolist(),
          foot=None if lf is None else lf.round(3).tolist(),toe=None if lt is None else lt.round(3).tolist(),
          skel_y=[float(ys.min().round(3)),float(ys.max().round(3))],
          mesh_y=[min(m[1] for m in mins if m),max(m[1] for m in maxs if m)],root_parents=chain,
          fingers=sum('Hand' in nm and any(f in nm for f in ['Index','Middle','Ring','Pinky','Thumb']) for nm in names)+sum(any(f+'F' in nm for f in ['Index','Middle','Ring','Pinky','Thumb']) for nm in names),
          morphs=sum(len(m.get('extras',{}).get('targetNames',[])) or len(m['primitives'][0].get('targets',[])) for m in js['meshes']),
          names=names))
    return out
R=[]
for p in sys.argv[1:]:
    for o in info(p): R.append(o); print(json.dumps({k:v for k,v in o.items() if k!='names'}))
json.dump(R,open('/home/user/work/glb_rigs.json','w'))
