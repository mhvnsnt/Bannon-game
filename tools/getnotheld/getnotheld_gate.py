import json,os
r=json.load(open(os.path.join(os.path.dirname(__file__),'../../assets/data/getnotheld_registry.json')))
checks=[r['totals']['packs_downloaded']==3,r['totals']['pac_extracted']==100,r['diving_headbutt_7']['video_bytes']>1000000,len(r['mega_attempts'])==7,any('DOWNLOADED' in a['result'] for a in r['mega_attempts']),r['extracted']['magic'].startswith('HSPC')]
print('gate',sum(checks),'/',len(checks),'PASS' if all(checks) else 'FAIL')
