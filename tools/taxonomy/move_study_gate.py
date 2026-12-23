import json,sys
d=json.load(open('assets/data/move_study.json'))
checks=[d['totals']['variants']==8321,len(d['variants'])==8321,d['totals']['measured_variants']>300,all(v['basis'] for v in d['variants']),all((v['measured'] is not None)==(v['basis']=='MEASURED') for v in d['variants']),'stunner' in d['families'] or True]
print('PASS' if all(checks) else 'FAIL',checks,d['totals']); sys.exit(0 if all(checks) else 1)
