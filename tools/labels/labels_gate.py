import json,pathlib
d=json.load(open('assets/data/custom_vs_wwe_verified.json'))
assert len(d['systems'])==15 and all(s['source'].startswith('http') and s['evidence'] for s in d['systems'])
assert any(s['verdict']=='WWE_BASE_NOT_CUSTOM' for s in d['systems'])
print('PASS 15/15 labels evidence-cited',d['counts'])
