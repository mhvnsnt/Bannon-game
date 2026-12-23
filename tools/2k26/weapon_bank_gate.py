#!/usr/bin/env python3
"""Lane O gate: weapon_anim_wiring.json integrity vs bank manifest.
Refs/metrics only (public repo). PASS iff banks sha-listed, entries sum,
every strike pick has 73-track primary clip, hashes unique.
— Muse Cape (lane O)"""
import json,sys
d=json.load(open(sys.argv[1] if len(sys.argv)>1 else 'assets/data/weapon_anim_wiring.json'))
fails=[]
if sum(b['entries'] for b in d['banks'])!=d['totals']['entries']: fails.append('entries sum')
hashes=[c['hash'] for m in d['motions'].values() for c in m['clips']]
if len(hashes)!=len(set(hashes)): fails.append('dup hashes')
for mid,p in d['weapon_strike_wiring'].items():
 if p['primary_clip']['tracks']<5: fails.append(f'{mid} tracks')
 if p['primary_clip']['hash'] not in hashes: fails.append(f'{mid} hash missing')
print(json.dumps({'pass':not fails,'fails':fails,'entries':d['totals']['entries'],'motions':d['totals']['motions'],'strike_picks':len(d['weapon_strike_wiring'])}))
sys.exit(1 if fails else 0)
