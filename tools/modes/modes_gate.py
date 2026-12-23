import json,sys
r=json.load(open('stage/assets/data/modes_systems_registry.json')); e=r['entries']
checks=[len(e)==140,len(set(x['display_name'] for x in e))==len(e),all(x['selectable'] for x in e),
 all(x['label_vs_2k26'] in ('WWE_BASE','PARTIAL','CUSTOM') for x in e),all(x['source_url'].startswith('http') for x in e),
 sum(1 for x in e if x['label_vs_2k26']=='WWE_BASE')>=31,any(x['name']=='Ultimate X' for x in e),
 any(x['name']=='Casino Battle Royale' for x in e),any('Blazin' in x['name'] for x in e),
 'BANNON_MODES_RESOLVE' in open('stage/src/modules/BANNON_MODES.js').read()]
print('gate',sum(checks),'/',len(checks),r['label_counts'],r['kind_counts']); sys.exit(0 if all(checks) else 1)
