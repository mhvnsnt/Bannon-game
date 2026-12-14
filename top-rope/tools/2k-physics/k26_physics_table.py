import sys,json
d=json.load(open(sys.argv[1])); out=[]
def r(x): return round(x,4) if isinstance(x,float) else x
for x in d:
    f=x['file'].split('/hkt/',1)[1]
    mats=sorted({(r(m['dynamicFriction']),r(m['staticFriction']),r(m['restitution']),r(m['weldingTolerance']),r(m['massChangerHeavyObjectFactor']),r(m['disablingCollisionsDistance'])) for m in x.get('materials',[])})
    mp=[{k:r(v) for k,v in b['motionProperties'].items()} for b in x.get('body_cinfo_floats',[]) if b.get('motionProperties')]
    mpu=[json.loads(s) for s in sorted({json.dumps(m,sort_keys=True) for m in mp})]
    out.append({'file':f,'sdk':x['sdk'],
      'body_masses_kg':[r(b['mass_kg']) for b in x.get('body_cinfo_floats',[])],
      'shape_masses_kg':[r(m['mass_kg']) for m in x.get('mass_properties_raw',[])],
      'materials':[dict(zip(['dynamicFriction','staticFriction','restitution','weldingTolerance','heavyObjectFactor','disablingCollisionsDistance'],m)) for m in mats],
      'motion':mpu,
      'deactivation':[r(v) for v in (x['shared_motion_properties'][0]['deactivation_f32'][:2] if x.get('shared_motion_properties') else [])]})
json.dump(out,open(sys.argv[2],'w'),indent=1); print(len(out))
