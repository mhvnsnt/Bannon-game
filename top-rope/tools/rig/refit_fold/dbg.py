import os as _o; _o.environ.setdefault('FOLD',_o.path.dirname(_o.path.abspath(__file__)))
import sys
src=sys.argv[1];sys.argv=['x',src,'/tmp/x.glb',sys.argv[2]]
code=open(__import__('os').path.join(__import__('os').environ.get('FOLD') or __import__('os').path.dirname(__import__('os').path.abspath(__import__('sys').argv[0])),'refit.py')).read().split('# --- weights')[0]
exec(code)
for nm,l in limbs.items():
    print(nm,'A',l['A'].round(3),'E',l['E'].round(3),'W',l['W'].round(3),'T',l.get('T',np.zeros(3)).round(3),'nLv',l['Lv'].sum())
a=NI['LeftArm'];chain=desc(a);Lv=np.isin(dom,list(chain));V=P[Lv]
print('Left arm chain verts x range',V[:,0].min().round(3),V[:,0].max().round(3),'y',V[:,1].min().round(3),V[:,1].max().round(3))
import numpy as np
h=np.histogram2d(V[:,0],V[:,1],bins=[np.linspace(-0.2,0.8,11),np.linspace(-0.6,0.9,16)])[0].astype(int);print(h.T[::-1])
