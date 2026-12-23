#!/usr/bin/env python3
"""Lane M gate: registry denominators must match held manifests; no scratch claims."""
import json,sys,pathlib
root=pathlib.Path(sys.argv[1] if len(sys.argv)>1 else '.')
reg=json.loads((root/'assets/data/2k26_everything_registry.json').read_text())
rows=json.loads((root/'assets/moves/2k26/animit-move-map.json').read_text())['rows']
clips=json.loads((root/'assets/moves/2k26/clips-animit/clips-manifest.json').read_text())['entries']
held={c['motion_id'] for c in clips if c.get('motion_id') is not None}
checks={'rows':reg['animit']['rows']==len(rows)==8321,
 'held_files':reg['animit']['held_clip_files']==len(clips),
 'held_motions':reg['animit']['held_motions']==len(held),
 'held_rows':reg['animit']['held_rows']==sum(r['motion_id'] in held for r in rows),
 'springboard_honest_zero':reg['positions_actions']['springboard']['held_rows']==0,
 'categories_sum':sum(v['named'] for v in reg['categories'].values())==8321,
 'extraction_named':bool(reg['extraction_owed_exact']['springboard_banks'])}
print(json.dumps({'pass':all(checks.values()),'checks':checks,'wiring_complete':False},indent=1))
sys.exit(0 if all(checks.values()) else 1)
