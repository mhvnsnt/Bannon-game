import json,re
d=json.load(open('assets/data/backyard_registry.json'));e=d['entries']
assert len(e)==d['count']
assert len({x['display_name'] for x in e})==len(e)
assert all(x['selectable'] and x['previewer'] and x['create_a_moveset'] and x['source_url'] and x['position_2k26'] and x['ik_targeting'] for x in e)
assert all(re.search(r' \d+ \(BYW[12]\)$',x['display_name']) for x in e)
print('GATE PASS',len(e),'backyard entries')
