import sys
exec(open(__import__('os').path.join(__import__('os').environ.get('FOLD') or __import__('os').path.dirname(__import__('os').path.abspath(__import__('sys').argv[0])),'weights.py')).read().split("print(p,'verts'")[0])
s=[np.linalg.norm(m[:3,:3],axis=0) for m in bind];print(p,'bind col scales',np.round(s[0],4),np.round(s[13],4))
W=[world(j) for j in J];print(' node world scale',np.round(np.linalg.norm(W[0][:3,:3],axis=0),4),'mesh node world',np.round(world(mn),3).tolist())
chain=[];i=J[0]
while i in par: i=par[i];chain.append((i,nodes[i].get('name'),{k:v for k,v in nodes[i].items() if k in('rotation','scale','translation')}))
print(' root ancestors',chain); print(' scenes',js['scenes'][js.get('scene',0)]['nodes'])
