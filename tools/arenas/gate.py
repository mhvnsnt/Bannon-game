import json,sys
r=json.load(open('assets/data/arenas_crossgame_registry.json')); a=r['arenas']
checks=[len(a)==82,len({x['display_name'] for x in a})==82,all(x['selectable'] and x['zones_2k26'] and x['extraction_route'] and x['quality_upgrade'] for x in a),
 all(not x['model_held'] for x in a),sum(x['has_ring'] for x in a)==24,r['by_game']['DefJamFFNY']==24,r['by_game']['BYW2']==10,
 len(r['animations'])==2,sum(x['slots'] for x in r['animations'])==72]
print('PASS' if all(checks) else 'FAIL',sum(checks),'/',len(checks),'arenas',len(a))
sys.exit(0 if all(checks) else 1)
