exec(open('fit.py').read().split('X={};Y={}')[0])
rm=json.load(open('/tmp/zon/ex/role-map.json'))
print(type(rm), list(rm.keys())[:5] if isinstance(rm,dict) else rm[:2])
