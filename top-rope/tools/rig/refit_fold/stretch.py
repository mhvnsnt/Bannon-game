# stretch.py glb : edge-length change in the elbow pose and the knee/hip pose, by body region (fact metric for folds/stretch)
import sys
src=open(__import__('os').path.join(__import__('os').environ.get('FOLD') or __import__('os').path.dirname(__import__('os').path.abspath(__import__('sys').argv[0])),'pose.py')).read().split("fig,ax=plt.subplots")[0].replace("out=sys.argv[2]","")
exec(src)
I=acc(js,b,prim['indices']).astype(int).reshape(-1,3)
E=np.unique(np.sort(np.r_[I[:,[0,1]],I[:,[1,2]],I[:,[0,2]]],axis=1),axis=0)
V0,_=skin({});L0=np.linalg.norm(V0[E[:,0]]-V0[E[:,1]],axis=1);ok=L0>1e-4
hY=bp['Hips'][1]
for lab,bd in [('elbows 100',bends_e),('knees 100 hips 60',bends_k)]:
    V,_=skin(bd);r=np.linalg.norm(V[E[:,0]]-V[E[:,1]],axis=1)/np.maximum(L0,1e-9)
    for reg,m in [('above hips',V0[E[:,0],1]>=hY),('below hips',V0[E[:,0],1]<hY)]:
        s=ok&m;x=r[s]
        print('%-18s %-11s edges %6d  >1.5x %5d  >2x %5d  <0.5x %5d  max %.1fx'%(lab,reg,s.sum(),(x>1.5).sum(),(x>2).sum(),(x<0.5).sum(),x.max()))
if len(sys.argv)>2:
    V,_=skin(bends_k);r=np.linalg.norm(V[E[:,0]]-V[E[:,1]],axis=1)/np.maximum(L0,1e-9)
    s=ok&(V0[E[:,0],1]<hY)&(r>2)
    d0=JI[E[s,0],WT[E[s,0]].argmax(1)];d1=JI[E[s,1],WT[E[s,1]].argmax(1)]
    from collections import Counter
    print(Counter(tuple(sorted((names[a],names[b_]))) for a,b_ in zip(d0,d1)).most_common(8))
    print('y pct',np.percentile(V0[E[s,0],1],[10,50,90]).round(2),'z pct',np.percentile(V0[E[s,0],2],[10,50,90]).round(2),'x pct',np.percentile(V0[E[s,0],0],[10,50,90]).round(2))
    print('rest edge len pct cm',(100*np.percentile(L0[s],[10,50,90])).round(1),'all edges median cm',round(100*np.median(L0[ok]),2))
