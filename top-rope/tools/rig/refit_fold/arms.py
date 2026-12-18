import sys
exec(open(__import__('os').path.join(__import__('os').environ.get('FOLD') or __import__('os').path.dirname(__import__('os').path.abspath(__import__('sys').argv[0])),'weights.py')).read().split("print(p,'verts'")[0])
print(p)
for n in ['LeftShoulder','LeftArm','LeftForeArm','LeftHand','RightShoulder','RightArm','RightForeArm','RightHand','LeftUpLeg','LeftLeg','LeftFoot','RightUpLeg','RightLeg','RightFoot']:
    k=names.index(n);w=(WT*(JI==k)).sum(1);m=w>0.5
    c=P[m].mean(0) if m.any() else np.full(3,np.nan)
    print('  %-13s bind %s  verts>0.5: %5d centroid %s  dist %.3f'%(n,bp[n].round(3),m.sum(),c.round(3),np.linalg.norm(c-bp[n])))
