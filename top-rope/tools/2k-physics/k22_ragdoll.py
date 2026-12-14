# Decode the WWE 2K22 character ragdoll (Havok/CharHavokNS/new_rig_proto.hkt, TAG0 SDK 20190200)
# into readable JSON. Needs the item list from hkt_items.py (offsets/types).
# usage: python3 -I k22_ragdoll.py <new_rig_proto.hkt> <items.json> <out.json>
import json,struct,sys,math
hkt,items,out=sys.argv[1:4]
b=open(hkt,'rb').read(); ds=b.find(b'DATA')+4
d=json.load(open(items)); by={it['item']:it for it in d}
f=lambda o:struct.unpack('<f',b[o:o+4])[0]
u32=lambda o:struct.unpack('<I',b[o:o+4])[0]
half=lambda o:struct.unpack('<f',b'\0\0'+b[o:o+2])[0]
r=lambda x,n=4:round(x,n)
def cstr(i):
    it=by.get(i)
    if not it or it['type']!='char': return None
    o=ds+it['offset']; return b[o:b.index(b'\0',o)].decode('latin1')
def first(t): return [it for it in d if it['type']==t]
res={'source':'WWE 2K22 Havok/CharHavokNS/new_rig_proto.hkt','format':'Havok TAG0 SDK 20190200 (hknp)'}
# materials
m=first('hknpMaterial')[0]; mats=[]
for k in range(m['count']):
    o=ds+m['offset']+64*k
    mats.append({'dynamicFriction':r(half(o+14)),'staticFriction':r(half(o+16)),'restitution':r(half(o+18)),
      'frictionCombinePolicy':b[o+20],'restitutionCombinePolicy':b[o+21],'weldingTolerance':r(f(o+24)),
      'maxContactImpulse':'unlimited' if f(o+28)>1e37 else r(f(o+28)),'fractionOfClippedImpulseToApply':r(f(o+32)),
      'massChangerCategory':b[o+36],'massChangerHeavyObjectFactor':r(half(o+38)),
      'softContactForceFactor':r(half(o+40)),'softContactDampFactor':r(half(o+42)),
      'disablingCollisionsDistance':r(half(o+52))})
# motion properties
mp=first('hknpMotionProperties')[0]; mps=[]
for k in range(mp['count']):
    o=ds+mp['offset']+104*k
    mps.append({'gravityFactor':r(f(o+8)),'timeFactor':r(f(o+12)),'maxLinearSpeed':r(f(o+16)),'maxAngularSpeed':r(f(o+20)),
      'linearDamping':r(f(o+24)),'angularDamping':r(f(o+28)),'solverStabilizationSpeedThreshold':r(f(o+32)),
      'solverStabilizationSpeedReduction':r(f(o+36)),'deactivation_maxDistSqrd':r(f(o+40)),'deactivation_maxRotSqrd':r(f(o+44))})
# bodies
bo=first('hknpPhysicsSystemData::bodyCinfoWithAttachment')[0]; bodies=[]
for k in range(bo['count']):
    o=ds+bo['offset']+160*k
    shp=by.get(u32(o)); md=u32(o+116)
    body={'index':k,'name':cstr(u32(o+20)),'mass_kg':r(f(o+112)),
      'position':[r(f(o+48+4*i)) for i in range(3)],'orientation_xyzw':[r(f(o+64+4*i)) for i in range(4)],
      'shapeType':shp['type'] if shp else None}
    if md and md in by and by[md]['type']=='hknpRefMassDistribution':
        q=ds+by[md]['offset']
        body['centerOfMass']=[r(f(q+4*i)) for i in range(3)]; body['volume_m3']=r(f(q+12),5)
        body['inertiaDiag']=[r(f(q+32+4*i),5) for i in range(3)]
    bodies.append(body)
res['bodyCount']=len(bodies); res['totalMass_kg']=r(sum(x['mass_kg'] for x in bodies),2)
res['bodies']=bodies; res['materials']=mats; res['motionProperties']=mps
# capsules
caps=[]
for c in first('hknpCapsuleShape'):
    o=ds+c['offset']; fl=struct.unpack('<19f',b[o:o+76])
    caps.append({'item':c['item'],'radius':r(fl[2]),'a':[r(x) for x in fl[13:16]],'b':[r(x) for x in fl[16:19]]})
res['capsules']=caps
# constraints
cons=[]
ci=first('hknpConstraintCinfo')[0]
for k in range(ci['count']):
    o=ds+ci['offset']+28*k
    cd=by.get(u32(o)); e={'bodyA':u32(o+4),'bodyB':u32(o+8)}
    e['bodyA_name']=bodies[e['bodyA']]['name'] if e['bodyA']<len(bodies) else None
    e['bodyB_name']=bodies[e['bodyB']]['name'] if e['bodyB']<len(bodies) else None
    if cd:
        e['type']=cd['type']; q=ds+cd['offset']
        if cd['type']=='hkpRagdollConstraintData':
            fl=struct.unpack('<108f',b[q:q+432])
            e['maxFrictionTorque']=r(fl[66])
            e['twistMin_deg']=r(math.degrees(fl[70]),1); e['twistMax_deg']=r(math.degrees(fl[71]),1)
            e['twist_tauFactor']=r(fl[72]); e['twist_dampFactor']=r(fl[73])
            e['coneMin_raw']=r(fl[80]); e['coneMax_deg']=r(math.degrees(fl[81]),1)
            e['planesMin_raw_rad']=r(fl[92]); e['planesMax_raw_rad']=r(fl[93])
        elif cd['type']=='hkpLimitedHingeConstraintData':
            fl=struct.unpack('<72f',b[q:q+288])
            e['hingeMin_deg']=r(math.degrees(fl[54]),1); e['hingeMax_deg']=r(math.degrees(fl[55]),1)
            e['tauFactor']=r(fl[56]); e['dampFactor']=r(fl[57])
    cons.append(e)
res['constraints']=cons
pm=first('hkpPositionConstraintMotor')
if pm:
    q=ds+pm[0]['offset']
    res['positionMotor']={'minForce':r(f(q+4)),'maxForce':r(f(q+8)),'tau':r(f(q+12)),'damping':r(f(q+16)),
       'proportionalRecoveryVelocity':r(f(q+20)),'constantRecoveryVelocity':r(f(q+24))}
sk=[]
for s in first('hkaSkeleton'): sk.append({'item':s['item']})
res['skeletons_note']='2 hkaSkeleton: 67-bone animation skeleton and 22-bone ragdoll skeleton; 2 hkaSkeletonMapper with 22 simple mappings each'
json.dump(res,open(out,'w'),indent=1)
print('bodies',len(bodies),'mass',res['totalMass_kg'],'cons',len(cons),'caps',len(caps))
