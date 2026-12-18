import json,os,sys
src,dst=sys.argv[1],sys.argv[2]
def r(x,n=4):
    v=round(x,n); return 0 if v==0 else v
def packtrack(tr,fps=60):
    out={'t':[int(round(k['t']*fps)) for k in tr]}
    if 'q' in tr[0]: out['q']=[int(round(c*1000)) for k in tr for c in k['q']]
    if 'p' in tr[0]: out['p']=[int(round(c*10000)) for k in tr for c in k['p']]
    return out
def pack(d):
    for p in d.get('performers',[]):
        p['tracks']={n:packtrack(t,d.get('fps',60)) for n,t in p['tracks'].items()}
        for k in ('_root','_hipsLocal'):
            if k in p and isinstance(p[k],list) and p[k] and isinstance(p[k][0],dict): p[k]=packtrack(p[k],d.get('fps',60))
    d['_packed']='k26c/2: t=frame index at fps; q=quat xyzw x1000 ints flat; p=metres x10000 ints flat'
    return d
for rel in sys.stdin.read().split():
    d=json.load(open(os.path.join(src,rel)))
    o=os.path.join(dst,rel); os.makedirs(os.path.dirname(o),exist_ok=True)
    json.dump(pack(d),open(o,'w'),separators=(',',':'))
