import json,os
s=json.load(open(os.path.join(os.path.dirname(__file__),'../../assets/data/oldanim_acquisition_status.json')))
checks=[s['totals']['registered']==145,s['totals']['slots_wired']==145,s['totals']['clips_held']==0,len(s['packs_attempted'])==3,all('BLOCKED' in p['download'] for p in s['packs_attempted']),len(s['first_batch'])==10]
print('gate',sum(checks),'/',len(checks)); assert all(checks)
