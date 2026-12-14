"""Summarise a folder of k22_stage.py outputs into one compact JSON.

usage: python3 -I k22_stage_summary.py <in_dir> <label> <out.json>
Keeps, per file: body count, total mass, shape-type counts, the distinct
materials, and each body's name, mass, motion type, shape type and position.
Also counts every distinct material across the whole set.
"""
import json, os, sys
from collections import Counter

src, label, out = sys.argv[1], sys.argv[2], sys.argv[3]
files, mats = [], Counter()
def mkey(m):
    return (m.get('dynamicFriction'), m.get('staticFriction'), m.get('restitution'))
for fn in sorted(os.listdir(src)):
    if not fn.endswith('.json'):
        continue
    d = json.load(open(os.path.join(src, fn)))
    ms = sorted({mkey(m) for m in d.get('materials', [])}, key=str)
    for m in d.get('materials', []):
        mats[mkey(m)] += 1
    bodies = []
    for b in d.get('bodies', []):
        sh = b.get('shape') or {}
        bodies.append({'name': b.get('name'), 'mass_kg': b.get('mass_kg'),
                       'motionType': b.get('motionType'), 'shape': sh.get('type'),
                       'position': [round(v, 3) for v in (b.get('position') or [])]})
    files.append({'source': d.get('source'), 'format': d.get('format'),
                  'bodyCount': d.get('bodyCount'), 'totalMass_kg': d.get('totalMass_kg'),
                  'constraintCount': len(d.get('constraints') or []),
                  'shapeTypeCounts': d.get('shapeTypeCounts'),
                  'materials_dynF_staticF_restitution': ms, 'bodies': bodies})
summary = {'set': label, 'fileCount': len(files),
           'bodyCount': sum(f['bodyCount'] or 0 for f in files),
           'constraintCount': sum(f['constraintCount'] for f in files),
           'dynamicBodies': sum(1 for f in files for b in f['bodies'] if b['motionType'] not in (0, None)),
           'materialCensus': [{'dynamicFriction': k[0], 'staticFriction': k[1], 'restitution': k[2], 'count': v}
                              for k, v in mats.most_common()],
           'files': files}
json.dump(summary, open(out, 'w'), separators=(',', ':'))
print(label, summary['fileCount'], 'files', summary['bodyCount'], 'bodies',
      summary['constraintCount'], 'constraints', summary['dynamicBodies'], 'dynamic', summary['materialCensus'][:3])
