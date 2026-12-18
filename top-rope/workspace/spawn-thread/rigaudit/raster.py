import json,sys,numpy as np
from PIL import Image,ImageDraw
P=json.load(open(sys.argv[1])); keep=None if sys.argv[3]=='all' else set(int(x) for x in sys.argv[3].split(','))
view=sys.argv[4] if len(sys.argv)>4 else 'front'
W,H=500,700; zb=np.full((H,W),-1e9); img=np.zeros((H,W,3))+30
allp=np.concatenate([np.array(p['pos']).reshape(-1,3) for p in P]); mn=allp.min(0); mx=allp.max(0)
s=(H-20)/(mx[1]-mn[1]); cx=(mn[0]+mx[0])/2; cz=(mn[2]+mx[2])/2
rng=np.random.default_rng(1)
for i,p in enumerate(P):
  if keep is not None and i not in keep: continue
  v=np.array(p['pos']).reshape(-1,3); t=np.array(p['idx']).reshape(-1,3)
  if view=='front': X=(v[:,0]-cx)*s+W/2; Z=v[:,2]
  else: X=(v[:,2]-cz)*s+W/2; Z=-v[:,0]
  Y=H-10-(v[:,1]-mn[1])*s
  col=np.array([180,150,130]) if keep is None or len(keep)>1 else np.array([200,200,200])
  for a,b,c in t:
    n=np.cross(v[b]-v[a],v[c]-v[a]); ln=np.linalg.norm(n)
    if ln==0: continue
    sh=abs(n[2] if view=='front' else n[0])/ln*0.8+0.2
    xs=[X[a],X[b],X[c]]; ys=[Y[a],Y[b],Y[c]]
    x0,x1=int(max(0,min(xs))),int(min(W-1,max(xs)))+1; y0,y1=int(max(0,min(ys))),int(min(H-1,max(ys)))+1
    if x1<=x0 or y1<=y0: continue
    gx,gy=np.meshgrid(np.arange(x0,x1)+.5,np.arange(y0,y1)+.5)
    d=(ys[1]-ys[2])*(xs[0]-xs[2])+(xs[2]-xs[1])*(ys[0]-ys[2])
    if abs(d)<1e-9: continue
    l0=((ys[1]-ys[2])*(gx-xs[2])+(xs[2]-xs[1])*(gy-ys[2]))/d; l1=((ys[2]-ys[0])*(gx-xs[2])+(xs[0]-xs[2])*(gy-ys[2]))/d; l2=1-l0-l1
    m=(l0>=0)&(l1>=0)&(l2>=0); z=l0*Z[a]+l1*Z[b]+l2*Z[c]
    sub=zb[y0:y1,x0:x1]; upd=m&(z>sub); sub[upd]=z[upd]
    img[y0:y1,x0:x1][upd]=col*sh
Image.fromarray(img.astype(np.uint8)).save(sys.argv[2])
