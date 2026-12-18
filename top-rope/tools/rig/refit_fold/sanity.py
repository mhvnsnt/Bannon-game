import os as _o; _o.environ.setdefault('FOLD',_o.path.dirname(_o.path.abspath(__file__)))
import sys;sys.argv=['x',sys.argv[1]]
exec(open(__import__('os').path.join(__import__('os').environ.get('FOLD') or __import__('os').path.dirname(__import__('os').path.abspath(__import__('sys').argv[0])),'weights.py')).read().split("print(p,'verts'")[0])
a=js['accessors'][A['POSITION']];print(p,'pos ct',a['componentType'],'norm',a.get('normalized'),'mesh node',{k:v for k,v in nodes[mn].items() if k!='mesh'})
print(' P min',P.min(0).round(3),'max',P.max(0).round(3))
B=np.array(list(bp.values()));print(' bind joints min',B.min(0).round(3),'max',B.max(0).round(3))
for n in ['Hips','Head','LeftHand','LeftFoot','LeftForeArm','LeftLeg']: print('  ',n,bp[n].round(3))
