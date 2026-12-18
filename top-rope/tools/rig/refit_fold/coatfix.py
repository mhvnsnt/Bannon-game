# coatfix.py src dst : long-coat and thick-sleeve weights on a refit (+twist) GLB.
# 1) coat skirt verts (below the hips, >R from both leg bone lines, above the boots) leave the shins/feet:
#    they ride the hips, with the same-side thigh taking up to 50% toward the knee line. Flags them _CLOTH=1 for in-engine cloth.
# 2) thick sleeve verts at the elbow get a blend as wide as they are far from the bone (no pinch on fur/puffy sleeves).
import sys,json,struct,numpy as np
import os as _o; _o.environ.setdefault('FOLD',_o.path.dirname(_o.path.abspath(__file__)))
src,dst=sys.argv[1],sys.argv[2];R=float(sys.argv[3]) if len(sys.argv)>3 else 0.13
FADE=float(sys.argv[4]) if len(sys.argv)>4 else 0.02;FRONT=float(sys.argv[5]) if len(sys.argv)>5 else 0.85;SLV=float(sys.argv[6]) if len(sys.argv)>6 else 0.4
sys.argv=['x',src]
exec(open(__import__('os').path.join(__import__('os').environ.get('FOLD') or __import__('os').path.dirname(__import__('os').path.abspath(__import__('sys').argv[0])),'weights.py')).read().split("print(p,'verts'")[0])
nb=len(names);W=np.zeros((len(P),nb))
for k in range(JI.shape[1]): np.add.at(W,(np.arange(len(P)),JI[:,k]),WT[:,k])
NI={n:i for i,n in enumerate(names)}
def segd(X,a,b):
    u=b-a;t=np.clip(((X-a)@u)/(u@u),0,1);return np.linalg.norm(X-(a+np.outer(t,u)),axis=1)
def sm(x): x=np.clip(x,0,1);return x*x*(3-2*x)
rep={}
hips=bp['Hips'];HY=hips[1];KY=(bp['LeftLeg'][1]+bp['RightLeg'][1])/2;AY=(bp['LeftFoot'][1]+bp['RightFoot'][1])/2
dl=np.minimum(segd(P,bp['LeftUpLeg'],bp['LeftLeg']),segd(P,bp['LeftLeg'],bp['LeftFoot']))
dr=np.minimum(segd(P,bp['RightUpLeg'],bp['RightLeg']),segd(P,bp['RightLeg'],bp['RightFoot']))
legset=[NI[n] for n in names if any(k in n for k in ['UpLeg','Leg','Foot','Toe'])]
legw=W[:,legset].sum(1)
LAT=bp['LeftUpLeg']-bp['RightUpLeg'];LAT[1]=0;LAT/=np.linalg.norm(LAT);lat=(P-hips)@LAT
sk=(P[:,1]<HY-0.02)&(P[:,1]>AY+0.12)&(np.minimum(dl,dr)>R)&(legw>0.3)
# fade in over 3 cm past R so the coat-to-leg edge has no step
g=sm((np.minimum(dl,dr)[sk]-R)/FADE)
front=sm((P[sk,2]-hips[2]+0.02)/0.10)  # 0 behind the hip line .. 1 in front (coat flaps lying on the thighs)
s=(0.5+(FRONT-0.5)*front)*sm((HY-P[sk,1])/(HY-KY))
wl=sm((lat[sk]+0.05)/0.10)  # 0 right .. 1 left
new=np.zeros((sk.sum(),nb));new[:,NI['Hips']]=1-s;new[:,NI['LeftUpLeg']]=s*wl;new[:,NI['RightUpLeg']]=s*(1-wl)
W[sk]=W[sk]*(1-g[:,None])+new*g[:,None]
rep['coat_verts_moved_off_shins_and_feet']=int(sk.sum())
rep['coat_verts_were_on_shin_or_foot']=int((sk&(np.isin(JI[np.arange(len(P)),WT.argmax(1)],[NI[n] for n in names if n.endswith('Leg') and 'Up' not in n or 'Foot' in n or 'Toe' in n]))).sum())
cloth=np.zeros(len(P),np.float32);cloth[sk]=g
# sleeves
for sd in ['Left','Right']:
    a,e,h=NI[sd+'Arm'],NI[sd+'ForeArm'],NI[sd+'Hand'];tw=NI.get(sd+'ForeArmTwist')
    A_,E_,H_=bp[sd+'Arm'],bp[sd+'ForeArm'],bp[sd+'Hand']
    u1=(E_-A_)/np.linalg.norm(E_-A_);u2=(H_-E_)/np.linalg.norm(H_-E_);ne=(u1+u2)/np.linalg.norm(u1+u2)
    d=(P-E_)@ne;perp=np.minimum(segd(P,A_,E_),segd(P,E_,H_))
    fore=[e]+([tw] if tw is not None else [])
    arm=W[:,[a]+fore].sum(1)
    m=(arm>0.5)&(np.abs(d)<0.25)&(perp>0.06)
    be=np.maximum(0.05,SLV*perp[m])
    fe=sm((d[m]+be)/(2*be))
    fw=W[m][:,fore];fs=fw.sum(1,keepdims=True);ratio=np.where(fs>1e-6,fw/np.maximum(fs,1e-9),np.r_[1.0,[0.0]*(len(fore)-1)][None,:])
    am=arm[m]
    W[np.where(m)[0],a]=am*(1-fe)
    for k,j in enumerate(fore): W[np.where(m)[0],j]=am*fe*ratio[:,k]
    rep[sd+'_thick_sleeve_verts_widened']=int(m.sum())
# top 4
idx=np.argsort(-W,axis=1)[:,:4];wv=np.take_along_axis(W,idx,1);wv/=wv.sum(1,keepdims=True)
J4=np.array(J)  # joint indices are skin-joint indices already
blob=bytearray(b)
def add(arr,ctype,typ,target=None):
    while len(blob)%4: blob.append(0)
    o=len(blob);raw=np.ascontiguousarray(arr).tobytes();blob.extend(raw)
    bv={'buffer':0,'byteOffset':o,'byteLength':len(raw)}
    if target: bv['target']=target
    js['bufferViews'].append(bv);js['accessors'].append({'bufferView':len(js['bufferViews'])-1,'componentType':ctype,'count':len(arr),'type':typ});return len(js['accessors'])-1
A['JOINTS_0']=add(idx.astype(np.uint16),5123,'VEC4',34962)
A['WEIGHTS_0']=add(wv.astype(np.float32),5126,'VEC4',34962)
A['_CLOTH']=add(cloth,5126,'SCALAR',34962)
js['buffers'][0]['byteLength']=len(blob)
out=json.dumps(js,separators=(',',':')).encode();out+=b' '*((4-len(out)%4)%4);blob+=b'\0'*((4-len(blob)%4)%4)
with open(dst,'wb') as fo:
    fo.write(struct.pack('<4sII',b'glTF',2,12+8+len(out)+8+len(blob)));fo.write(struct.pack('<I4s',len(out),b'JSON'));fo.write(out);fo.write(struct.pack('<I4s',len(blob),b'BIN\0'));fo.write(blob)
json.dump(rep,open(dst+'.json','w'),indent=1);print(rep)
