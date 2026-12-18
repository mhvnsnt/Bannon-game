# pack_weights.py orig.glb fixed.glb out.glb : write fixed.glb's JOINTS_0/WEIGHTS_0 back into orig.glb's own
# (interleaved) buffer slots, so a fix chain that appended new buffers doesn't grow the file. Same mesh required.
# Morph targets fixed.glb added (elbowfix correctives) are carried over as SPARSE accessors (only moved verts).
import sys,json,struct,numpy as np
def load(f):
    d=open(f,'rb').read();n=struct.unpack('<I',d[12:16])[0];js=json.loads(d[20:20+n]);b=d[20+n+8:];return js,bytearray(b)
CT={5121:np.uint8,5123:np.uint16,5126:np.float32};NC={'VEC4':4}
def view(js,b,a):
    A=js['accessors'][a];bv=js['bufferViews'][A['bufferView']];dt=np.dtype(CT[A['componentType']]);c=NC[A['type']]
    st=bv.get('byteStride') or dt.itemsize*c;off=bv.get('byteOffset',0)+A.get('byteOffset',0)
    return A,dt,c,st,off
oj,ob=load(sys.argv[1]);fj,fb=load(sys.argv[2])
for pi,(po,pf) in enumerate(zip([p for m in oj['meshes'] for p in m['primitives']],[p for m in fj['meshes'] for p in m['primitives']])):
    for k in ('JOINTS_0','WEIGHTS_0'):
        A,dt,c,st,off=view(fj,fb,pf['attributes'][k]);n=A['count']
        src=np.ndarray((n,c),dtype=dt,buffer=bytes(fb),offset=off,strides=(st,dt.itemsize)).copy()
        A2,dt2,c2,st2,off2=view(oj,ob,po['attributes'][k])
        if k=='JOINTS_0' and src.max()>np.iinfo(dt2).max: sys.exit('joint index too big for original slot')
        dstv=np.ndarray((n,c),dtype=dt2,buffer=ob,offset=off2,strides=(st2,dt2.itemsize));dstv[:]=src.astype(dt2)
        print('prim',pi,k,'packed',n)
fmesh=[m for m in fj['meshes']];omesh=[m for m in oj['meshes']]
for mo,mf in zip(omesh,fmesh):
    for po,pf in zip(mo['primitives'],mf['primitives']):
        have=len(po.get('targets',[]))
        for t in pf.get('targets',[])[have:]:
            A=fj['accessors'][t['POSITION']];bv=fj['bufferViews'][A['bufferView']];o=bv.get('byteOffset',0)+A.get('byteOffset',0)
            D=np.frombuffer(bytes(fb),np.float32,A['count']*3,o).reshape(-1,3);idx=np.nonzero(np.abs(D).max(1)>0)[0].astype(np.uint32)
            def put(raw):
                while len(ob)%4: ob.append(0)
                o2=len(ob);ob.extend(raw);oj['bufferViews'].append({'buffer':0,'byteOffset':o2,'byteLength':len(raw)});return len(oj['bufferViews'])-1
            vi=put(idx.tobytes());vv=put(np.ascontiguousarray(D[idx]).tobytes())
            oj['accessors'].append({'componentType':5126,'count':A['count'],'type':'VEC3','min':A['min'],'max':A['max'],
              'sparse':{'count':int(len(idx)),'indices':{'bufferView':vi,'componentType':5125},'values':{'bufferView':vv}}})
            po.setdefault('targets',[]).append({'POSITION':len(oj['accessors'])-1});print('sparse target',len(idx),'verts')
    if 'extras' in mf: mo['extras']=mf['extras']
    if 'weights' in mf: mo['weights']=mf['weights']
oj['buffers'][0]['byteLength']=len(ob)+((4-len(ob)%4)%4)
J=json.dumps(oj,separators=(',',':')).encode();J+=b' '*((4-len(J)%4)%4);ob+=b'\0'*((4-len(ob)%4)%4)
out=b'glTF'+struct.pack('<II',2,12+8+len(J)+8+len(ob))+struct.pack('<I',len(J))+b'JSON'+J+struct.pack('<I',len(ob))+b'BIN\0'+bytes(ob)
open(sys.argv[3],'wb').write(out);print('wrote',sys.argv[3],len(out)//1000000,'MB')
