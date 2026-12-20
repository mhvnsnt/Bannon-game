#!/usr/bin/env python3
"""Orthographic textured contact-sheet render of reskinned GLBs (eye-check).
Painter-sorted triangles, face color = diffuse texture at centroid UV, simple lambert."""
import struct,json,sys,io
import numpy as np
from PIL import Image
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
from matplotlib.collections import PolyCollection
DT={5126:'f4',5123:'u2',5125:'u4',5121:'u1',5122:'i2',5120:'i1'}
NC={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}
def load(p):
    d=open(p,'rb').read(); ln=struct.unpack('<I',d[12:16])[0]
    j=json.loads(d[20:20+ln]); off=20+ln; bln=struct.unpack('<I',d[off:off+4])[0]
    return j,d[off+8:off+8+bln]
def acc(j,binb,i):
    a=j['accessors'][i]; bv=j['bufferViews'][a['bufferView']]
    dt=DT[a['componentType']]; n=NC[a['type']]
    o=bv.get('byteOffset',0)+a.get('byteOffset',0); stride=bv.get('byteStride')
    if stride and stride!=np.dtype(dt).itemsize*n:
        raw=np.frombuffer(binb,dtype='u1',count=stride*a['count'],offset=o).reshape(a['count'],stride)
        out=np.ascontiguousarray(raw[:,:np.dtype(dt).itemsize*n]).view(dt).reshape(a['count'],n).copy()
    else:
        out=np.frombuffer(binb,dtype=dt,count=a['count']*n,offset=o).reshape(a['count'],n).copy()
    if a.get('normalized'):
        mx={'u1':255,'u2':65535,'i1':127,'i2':32767}[dt]
        out=np.maximum(out.astype(np.float32)/mx,-1.0)
    return out
def mesh_data(p):
    j,binb=load(p); prim=j['meshes'][0]['primitives'][0]
    pos=acc(j,binb,prim['attributes']['POSITION']).astype(np.float32)
    idx=acc(j,binb,prim['indices']).reshape(-1).astype(np.int64)
    uv=acc(j,binb,prim['attributes']['TEXCOORD_0']).astype(np.float32) if 'TEXCOORD_0' in prim['attributes'] else None
    tex=None
    try:
        mat=j['materials'][prim.get('material',0)]
        bct=mat['pbrMetallicRoughness']['baseColorTexture']; ti=bct['index']
        tt=bct.get('extensions',{}).get('KHR_texture_transform')
        if tt and uv is not None:
            uv=uv*np.array(tt.get('scale',[1,1]),np.float32)+np.array(tt.get('offset',[0,0]),np.float32)
        src=j['textures'][ti]['source']; im=j['images'][src]; bv=j['bufferViews'][im['bufferView']]
        raw=binb[bv.get('byteOffset',0):bv.get('byteOffset',0)+bv['byteLength']]
        tex=np.asarray(Image.open(io.BytesIO(raw)).convert('RGB')).astype(np.float32)/255.0
    except Exception as e:
        print('tex fail',p,e)
    return pos,idx,uv,tex
def draw(ax,pos,idx,uv,tex,view,title):
    tris=pos[idx].reshape(-1,3,3)
    if view=='front': xy=pos[:,[0,1]]; depth=tris[:,:,2].mean(1)
    elif view=='back': xy=pos[:,[0,1]]*np.array([-1,1]); depth=-tris[:,:,2].mean(1)
    else: xy=pos[:,[2,1]]; depth=tris[:,:,0].mean(1)
    order=np.argsort(depth)
    tri_idx=idx.reshape(-1,3)[order]
    if tex is not None and uv is not None:
        u=np.clip((uv[:,0]%1.0)*(tex.shape[1]-1),0,tex.shape[1]-1).astype(int)
        v=np.clip((uv[:,1]%1.0)*(tex.shape[0]-1),0,tex.shape[0]-1).astype(int)
        vcol=tex[v,u]
    else: vcol=np.tile([0.75,0.75,0.75],(len(pos),1))
    # per-vertex lambert from averaged tri normals (approx: use normal attr if present via shade by depth axis)
    import matplotlib.tri as mtri
    triang=mtri.Triangulation(xy[:,0],xy[:,1],tri_idx)
    for ch in range(3):
        ax.tripcolor(triang,vcol[:,ch],shading='gouraud',cmap=matplotlib.colors.LinearSegmentedColormap.from_list('c',[(0,0,0),(1,1,1)]),vmin=0,vmax=1,alpha=1.0 if ch==0 else 0.0)
    # tripcolor single-channel trick is wrong for RGB; use PolyCollection vertex colors instead:
    ax.clear()
    cols=vcol[tri_idx].mean(1)
    n=np.cross(tris[:,1]-tris[:,0],tris[:,2]-tris[:,0])[order]
    nl=np.linalg.norm(n,axis=1,keepdims=True); n=n/np.maximum(nl,1e-9)
    shade=0.6+0.4*np.abs(n[:,2 if view!='side' else 0])
    cols=np.clip(cols*shade[:,None],0,1)
    ax.add_collection(PolyCollection(xy[tri_idx],facecolors=cols,edgecolors='none'))
    ax.autoscale_view(); ax.set_aspect('equal'); ax.axis('off'); ax.set_title(title,fontsize=9,color='white')
    ax.set_facecolor('#222222')
if __name__=='__main__':
    out=sys.argv[1]; paths=sys.argv[2:]
    views=['front','back','side']
    fig,axes=plt.subplots(len(paths),3,figsize=(9,3.2*len(paths)),squeeze=False)
    for r,p in enumerate(paths):
        pos,idx,uv,tex=mesh_data(p)
        name=p.split('/')[-1].replace('_2k26rig.glb','')
        for c,v in enumerate(views): draw(axes[r][c],pos,idx,uv,tex,v,f'{name} {v}')
        print(name,'verts',len(pos),'tris',len(idx)//3,'bounds',pos.min(0).round(2),pos.max(0).round(2))
    fig.tight_layout(); fig.savefig(out,dpi=110,facecolor='#222222'); print('wrote',out)
