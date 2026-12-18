import json,sys,numpy as np
from PIL import Image,ImageDraw
P=json.load(open(sys.argv[1])); ids=[int(x) for x in sys.argv[3].split(',')]
box=[float(x) for x in sys.argv[4].split(',')]  # xmin,xmax,ymin,ymax (front view)
view=sys.argv[5] if len(sys.argv)>5 else 'front'
T=160; cols=8; rows=(len(ids)+cols-1)//cols; sheet=Image.new('RGB',(cols*T,rows*(T+14)),(20,20,20)); dr=ImageDraw.Draw(sheet)
def rend(i):
  W=H=T; zb=np.full((H,W),-1e9); img=np.zeros((H,W,3))+40
  v=np.array(P[i]['pos']).reshape(-1,3); t=np.array(P[i]['idx']).reshape(-1,3)
  s=W/max(box[1]-box[0],box[3]-box[2])
  if view=='front': X=(v[:,0]-box[0])*s; Z=v[:,2]
  else: X=(v[:,2]-box[0])*s; Z=-v[:,0]
  Y=H-(v[:,1]-box[2])*s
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
    sub=zb[y0:y1,x0:x1]; upd=m&(z>sub); sub[upd]=z[upd]; img[y0:y1,x0:x1][upd]=np.array([210,200,190])*sh
  return Image.fromarray(img.astype(np.uint8))
for k,i in enumerate(ids):
  r,c=divmod(k,cols); sheet.paste(rend(i),(c*T,r*(T+14)+14)); dr.text((c*T+4,r*(T+14)),str(i)+' '+P[i]['mat'],fill=(255,255,0))
sheet.save(sys.argv[2])
