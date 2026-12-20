#!/usr/bin/env python3
"""Decimate decoded (meshopt-free) GLB prims via meshoptimizer simplifyWithAttributes.
Weld exact-duplicate verts (all attrs), simplify with NORMAL+TEXCOORD_0+WEIGHTS_0
as attributes (skin weights/UV/normals of surviving verts preserved exactly),
compact, rewrite prim accessors in place (view order preserved)."""
import struct, json, sys, os, subprocess, tempfile
import numpy as np
DT={5126:'f4',5123:'u2',5125:'u4',5121:'u1',5122:'i2',5120:'i1'}
NC={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}
def load(p):
    d=open(p,'rb').read(); ln=struct.unpack('<I',d[12:16])[0]
    j=json.loads(d[20:20+ln]); off=20+ln
    bln=struct.unpack('<I',d[off:off+4])[0]
    return j, d[off+8:off+8+bln]
def acc_raw(j,binb,i):
    a=j['accessors'][i]; bv=j['bufferViews'][a['bufferView']]
    dt=DT[a['componentType']]; n=NC[a['type']]
    o=bv.get('byteOffset',0)+a.get('byteOffset',0); stride=bv.get('byteStride')
    if stride and stride!=np.dtype(dt).itemsize*n:
        raw=np.frombuffer(binb,dtype='u1',count=stride*a['count'],offset=o).reshape(a['count'],stride)
        return np.ascontiguousarray(raw[:,:np.dtype(dt).itemsize*n]).view(dt).reshape(a['count'],n).copy(), a
    return np.frombuffer(binb,dtype=dt,count=a['count']*n,offset=o).reshape(a['count'],n).copy(), a
def acc_float(j,binb,i):
    out,a=acc_raw(j,binb,i)
    if a.get('normalized'):
        mx={'u1':255,'u2':65535,'i1':127,'i2':32767}[DT[a['componentType']]]
        return np.maximum(out.astype(np.float32)/mx,-1.0)
    return out.astype(np.float32)
def quat_R(q):
    x,y,z,w=q
    return np.array([[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],[2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],[2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]])
def worlds(j):
    nodes=j['nodes']; parent={}
    for i,n in enumerate(nodes):
        for c in n.get('children',[]): parent[c]=i
    W={}
    def w(i):
        if i in W: return W[i]
        n=nodes[i]
        if 'matrix' in n: M=np.array(n['matrix'],float).reshape(4,4).T
        else:
            M=np.eye(4); M[:3,:3]=quat_R(n.get('rotation',[0,0,0,1]))@np.diag(n.get('scale',[1,1,1])); M[:3,3]=n.get('translation',[0,0,0])
        if i in parent: M=w(parent[i])@M
        W[i]=M; return M
    for i in range(len(nodes)): w(i)
    return W

def main():
    inp,outp,target_tris,error = sys.argv[1],sys.argv[2],int(sys.argv[3]),float(sys.argv[4])
    j,binb=load(inp); W=worlds(j)
    # view data table (mutable copy)
    view_data=[]
    for bv in j['bufferViews']:
        view_data.append(bytearray(binb[bv.get('byteOffset',0):bv.get('byteOffset',0)+bv['byteLength']]))
    report={'in':inp,'out':outp,'prims':[]}
    total_in_tris=sum(j['accessors'][p['indices']]['count']//3 for m in j['meshes'] for p in m['primitives'] if 'indices' in p)
    for mi,mesh in enumerate(j['meshes']):
        node_i=next((i for i,n in enumerate(j['nodes']) if n.get('mesh')==mi),None)
        for prim in mesh['primitives']:
            attrs=prim['attributes']
            pos_f=acc_float(j,binb,attrs['POSITION'])
            if node_i is not None:
                M=W[node_i]; pos_world=(pos_f@M[:3,:3].T+M[:3,3]).astype(np.float32)
            else: pos_world=pos_f
            idx,_=acc_raw(j,binb,prim['indices']); idx=idx.reshape(-1).astype(np.uint32)
            # raw attribute arrays for weld + subset
            raw={s:acc_raw(j,binb,a)[0] for s,a in attrs.items()}
            # weld exact duplicates across all attributes (raw bytes)
            key=np.concatenate([raw[s].reshape(len(pos_f),-1).view(np.uint8).reshape(len(pos_f),-1) for s in sorted(raw)],axis=1)
            _,first,inv=np.unique(key,axis=0,return_index=True,return_inverse=True)
            order=np.argsort(first); remap=np.empty(len(first),dtype=np.int64); remap[order]=np.arange(len(first))
            uniq=first[order]; inv=remap[inv]
            widx=inv[idx].astype(np.uint32)
            wpos=pos_world[uniq]
            # simplify attributes: NORMAL, TEXCOORD_0, WEIGHTS_0 (float)
            parts=[]; weights=[]
            if 'NORMAL' in attrs: parts.append(acc_float(j,binb,attrs['NORMAL'])[uniq]); weights+=[0.5,0.5,0.5]
            if 'TEXCOORD_0' in attrs: parts.append(acc_float(j,binb,attrs['TEXCOORD_0'])[uniq]); weights+=[0.5,0.5]
            if 'WEIGHTS_0' in attrs: parts.append(acc_float(j,binb,attrs['WEIGHTS_0'])[uniq]); weights+=[0.25]*4
            sattr=np.concatenate(parts,axis=1).astype(np.float32) if parts else np.zeros((len(uniq),0),np.float32)
            prim_target=int(target_tris*(len(idx)//3)/total_in_tris)*3
            with tempfile.TemporaryDirectory(dir='.') as td:
                widx.tofile(f'{td}/idx.bin'); wpos.tofile(f'{td}/pos.bin'); sattr.tofile(f'{td}/attr.bin')
                r=subprocess.run(['node','simplify_helper.mjs',f'{td}/idx.bin',f'{td}/pos.bin',f'{td}/attr.bin',f'{td}/out.bin',str(prim_target),str(error),json.dumps(weights)],capture_output=True,text=True)
                if r.returncode!=0: raise RuntimeError(r.stdout+r.stderr)
                simp=json.loads(r.stdout.strip().splitlines()[-1])
                nidx=np.fromfile(f'{td}/out.bin',dtype=np.uint32)
            # compact used welded verts
            used=np.unique(nidx); cmap=np.full(len(uniq),-1,dtype=np.int64); cmap[used]=np.arange(len(used))
            final_idx=cmap[nidx].astype(np.uint32); final_src=uniq[used]
            # rewrite accessors/views for this prim (assert dedicated views)
            for s,a_i in attrs.items():
                a=j['accessors'][a_i]; bv_i=a['bufferView']
                assert a.get('byteOffset',0)==0, (s,'shared/offset view')
                data=raw[s][final_src]
                view_data[bv_i]=bytearray(data.tobytes()); j['bufferViews'][bv_i].pop('byteStride',None)
                a['count']=len(final_src)
                if s=='POSITION':
                    a['min']=[float(x) for x in data.min(axis=0)]; a['max']=[float(x) for x in data.max(axis=0)]
            ia=j['accessors'][prim['indices']]
            assert ia.get('byteOffset',0)==0
            if len(final_src)<65536:
                fidx=final_idx.astype(np.uint16); ia['componentType']=5123
            else:
                fidx=final_idx; ia['componentType']=5125
            view_data[ia['bufferView']]=bytearray(fidx.tobytes()); j['bufferViews'][ia['bufferView']].pop('byteStride',None); ia['count']=len(fidx)
            ia.pop('min',None); ia.pop('max',None)
            report['prims'].append({'inVerts':int(len(pos_f)),'weldedVerts':int(len(uniq)),
                'inTris':int(len(idx)//3),'outVerts':int(len(final_src)),'outTris':int(len(fidx)//3),
                'targetTris':prim_target//3,'simplifyError':simp['error']})
    # rebuild BIN
    parts=[]; cursor=0
    for bv,data in zip(j['bufferViews'],view_data):
        pad=(4-len(data)%4)%4
        bv['buffer']=0; bv['byteOffset']=cursor; bv['byteLength']=len(data)
        parts.append(bytes(data)+b'\0'*pad); cursor+=len(data)+pad
    j['buffers']=[{'byteLength':cursor}]
    jb=json.dumps(j).encode(); jb+=b' '*((4-len(jb)%4)%4); bb=b''.join(parts)
    total=12+8+len(jb)+8+len(bb)
    with open(outp,'wb') as fh:
        fh.write(struct.pack('<III',0x46546c67,2,total)); fh.write(struct.pack('<II',len(jb),0x4e4f534a)); fh.write(jb)
        fh.write(struct.pack('<II',len(bb),0x004e4942)); fh.write(bb)
    report['outBytes']=total
    print(json.dumps(report))
if __name__=='__main__': main()
