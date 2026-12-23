#!/usr/bin/env python3
import json,os
S=os.path.join(os.path.dirname(__file__),'..','..')
r=json.load(open(os.path.join(S,'assets/data/clip_decode_registry.json')))
js=open(os.path.join(S,'src/modules/BANNON_CLIP_DECODE.js')).read()
assert r['catalog_total']==459 and r['clip_held']+r['slot_only']==459
assert r['clip_held']==153 and r['clip_held']>131
held=[e for e in r['entries'] if e['clip_held_local']]
assert len(held)==r['clip_held']
for e in held: assert e['pack_hit']['clip']['payload_sha256'] and str(e['pack_hit']['motion_id']) in js
print('BK gate PASS held',r['clip_held'],'slot-only',r['slot_only'],r['by_source'])
# — Muse Cape (lane BK)
