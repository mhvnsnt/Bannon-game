#!/usr/bin/env python3
# Decode a WWE 2K22 stage physics file (Havok/StageHavokNS/data/*.hkt, TAG0 SDK 20170200 or 20190200, hknp)
# into readable JSON: materials, motion properties, bodies, shapes, constraints (prismatic/hinge/etc atoms).
# Member offsets are read from the file's own TBDY type bodies, not hardcoded.
# usage: python3 -I k22_stage.py <hkt_extract.py> <file.hkt> <out.json>
import sys, json, struct, importlib.util
spec = importlib.util.spec_from_file_location('hx', sys.argv[1]); hx = importlib.util.module_from_spec(spec); spec.loader.exec_module(hx)
path, outp = sys.argv[2], sys.argv[3]
b = open(path, 'rb').read(); secs = hx.find_sections(b)
ds = secs['DATA'][0]
tn, fn, tbod = hx.read_type_tables(b, *secs['TYPE'])
tb = hx.parse_tbodies(tbod, len(tn) + 1, len(fn))
items = hx.parse_items(b, *secs['INDX'])
sdk = b[b.find(b'SDKV') + 4:b.find(b'SDKV') + 12].decode('latin1')
f = lambda o: struct.unpack('<f', b[o:o + 4])[0]
u32 = lambda o: struct.unpack('<I', b[o:o + 4])[0]
u16 = lambda o: struct.unpack('<H', b[o:o + 2])[0]
half = lambda o: struct.unpack('<f', b'\0\0' + b[o:o + 2])[0]
R = lambda x, n=4: round(x, n) if abs(x) < 1e30 else ('unlimited' if x > 0 else '-unlimited')
IT = {i: (tn.get(ti, '?'), off, cnt) for i, (ti, off, cnt, isp) in enumerate(items, 1)}
name2ti = {v: k for k, v in tn.items()}
def mem(tname):
    ti = name2ti.get(tname); e = tb.get(ti) if ti else None
    if not e: return None, {}
    m = {fn[x[0]]: x[2] for x in e[2]}
    # inherited members: walk parents is not stored here; caller supplies base explicitly
    return e[1], m
def cstr(i):
    t = IT.get(i)
    if not t or t[0] != 'char': return None
    o = ds + t[1]; return b[o:b.index(b'\0', o)].decode('latin1')
def of_type(t): return [(i, v) for i, v in IT.items() if v[0] == t]
res = {'source': path.split('/StageHavokNS/')[-1] if '/StageHavokNS/' in path else path, 'format': 'Havok TAG0 SDK %s (hknp)' % sdk}

msz, mm = mem('hknpMaterial')
mats = []
for i, (t, off, cnt) in of_type('hknpMaterial'):
    for k in range(cnt):
        o = ds + off + msz * k
        mats.append({'name': cstr(u32(o + mm['name'])), 'dynamicFriction': R(half(o + mm['dynamicFriction'])),
            'staticFriction': R(half(o + mm['staticFriction'])), 'restitution': R(half(o + mm['restitution'])),
            'frictionCombinePolicy': b[o + mm['frictionCombinePolicy']], 'restitutionCombinePolicy': b[o + mm['restitutionCombinePolicy']],
            'weldingTolerance': R(f(o + mm['weldingTolerance'])), 'maxContactImpulse': R(f(o + mm['maxContactImpulse'])),
            'massChangerHeavyObjectFactor': R(half(o + mm['massChangerHeavyObjectFactor'])),
            'softContactForceFactor': R(half(o + mm['softContactForceFactor'])), 'softContactDampFactor': R(half(o + mm['softContactDampFactor']))})
res['materials'] = mats

psz, pm = mem('hknpMotionProperties'); dsz, dm = mem('hknpMotionProperties::DeactivationSettings')
mps = []
for i, (t, off, cnt) in of_type('hknpMotionProperties'):
    for k in range(cnt):
        o = ds + off + psz * k; od = o + pm['deactivationSettings']
        mps.append({k2: R(f(o + pm[k2])) for k2 in ('gravityFactor', 'timeFactor', 'maxLinearSpeed', 'maxAngularSpeed', 'linearDamping',
                    'angularDamping', 'solverStabilizationSpeedThreshold', 'solverStabilizationSpeedReduction')} |
                   {'deactivation_maxDistSqrd': R(f(od + dm['maxDistSqrd'])), 'deactivation_maxRotSqrd': R(f(od + dm['maxRotSqrd']))})
res['motionProperties'] = mps

def shape(i):
    t = IT.get(i)
    if not t: return None
    tname, off, cnt = t; o = ds + off; s = {'type': tname}
    if tname == 'hknpCapsuleShape':
        _, cm = mem('hknpCapsuleShape')
        if 'a' in cm:   # SDK 20170200: a@64, b@80, convex radius @24
            s['a'] = [R(f(o + cm['a'] + 4 * j)) for j in range(3)]; s['b'] = [R(f(o + cm['b'] + 4 * j)) for j in range(3)]
            s['radius'] = R(f(o + 24))
        else:           # SDK 20190200 (TBDY not recovered): radius @8, a @52, b @64 (same as k22_ragdoll.py)
            s['a'] = [R(f(o + 52 + 4 * j)) for j in range(3)]; s['b'] = [R(f(o + 64 + 4 * j)) for j in range(3)]
            s['radius'] = R(f(o + 8))
        s['length'] = R(sum((s['a'][j] - s['b'][j]) ** 2 for j in range(3)) ** 0.5)
    elif tname == 'hknpBoxShape':
        _, bm = mem('hknpBoxShape'); q = o + bm['obb']
        s['obb_translation'] = [R(f(q + 48 + 4 * j)) for j in range(3)]
        s['obb_rotation_rows'] = [[R(f(q + 16 * r + 4 * j)) for j in range(3)] for r in range(3)]
        s['halfExtents'] = [R(f(q + 16 * r + 12)) for r in range(3)]  # stored in the w lane of each obb row
        s['convexRadius'] = R(f(o + 24))
    elif tname == 'hknpConvexPolytopeShape':
        s['convexRadius'] = R(f(o + 24))  # vertices: see convexVertexRuns (the hkVector4f run after the shape)
    return s

# polytope vertex runs: hkVector4f items appear right after each shape; collect bounding boxes
poly_bbox = []
for i, (t, off, cnt) in of_type('hkVector4f'):
    vs = [[f(ds + off + 16 * k + 4 * j) for j in range(3)] for k in range(cnt)]
    lo = [min(v[j] for v in vs) for j in range(3)]; hi = [max(v[j] for v in vs) for j in range(3)]
    poly_bbox.append({'item': i, 'verts': cnt, 'min': [R(x) for x in lo], 'max': [R(x) for x in hi],
                      'size': [R(hi[j] - lo[j]) for j in range(3)]})
res['convexVertexRuns'] = poly_bbox

bsz, bm = mem('hknpBodyCinfo')
bodies = []
for i, (t, off, cnt) in of_type('hknpPhysicsSystemData::bodyCinfoWithAttachment'):
    _, am = mem('hknpPhysicsSystemData::bodyCinfoWithAttachment'); asz = mem('hknpPhysicsSystemData::bodyCinfoWithAttachment')[0]
    for k in range(cnt):
        o = ds + off + asz * k
        body = {'index': k, 'name': cstr(u32(o + bm['name'])), 'mass_kg': R(f(o + bm['mass'])),
                'motionType': b[o + bm['motionType']], 'materialId': u16(o + bm['materialId']),
                'motionPropertiesId': u16(o + bm['motionPropertiesId']),
                'position': [R(f(o + bm['position'] + 4 * j)) for j in range(3)],
                'orientation_xyzw': [R(f(o + bm['orientation'] + 4 * j)) for j in range(4)],
                'shapeItem': u32(o + bm['shape']), 'shape': shape(u32(o + bm['shape'])),
                'attachedBody': struct.unpack('<i', b[o + am['attachedBody']:o + am['attachedBody'] + 4])[0]}
        bodies.append(body)
res['bodyCount'] = len(bodies); res['totalMass_kg'] = R(sum(x['mass_kg'] for x in bodies if isinstance(x['mass_kg'], float)), 2)
res['bodies'] = bodies

def constraint_data(i):
    t = IT.get(i)
    if not t: return None
    tname, off, cnt = t; o = ds + off; d = {'type': tname}
    sz, cm = mem(tname)
    if 'atoms' in cm:
        asz, am = mem(tname + '::Atoms'); a = o + cm['atoms']; d['atoms'] = {}
        for an, aoff in am.items():
            ti = None
            e = tb.get(name2ti.get(tname + '::Atoms'))
            for x in e[2]:
                if fn[x[0]] == an: ti = x[3]
            at = tn.get(ti, '?'); _, atm = mem(at); q = a + aoff; rec = {'atomType': at}
            for fld, fo in atm.items():
                if fld in ('transformA', 'transformB'):
                    rec[fld + '_translation'] = [R(f(q + fo + 48 + 4 * j)) for j in range(3)]
                elif fld in ('min', 'max', 'targetPosition', 'maxFrictionForce', 'minAngle', 'maxAngle', 'angularLimitsTauFactor',
                             'twistMinAngle', 'twistMaxAngle', 'coneAngle', 'maxImpulse', 'tau', 'damping', 'targetAngle', 'maxFrictionTorque'):
                    rec[fld] = R(f(q + fo))
                elif fld in ('isEnabled', 'motorAxis', 'frictionAxis', 'axisIndex', 'numConstrainedAxes', 'limitAxis', 'motorAxis'):
                    rec[fld] = b[q + fo]
                elif fld == 'motor':
                    mi = u32(q + fo)
                    if mi in IT:
                        mt, mo, _ = IT[mi]; rec['motor'] = {'type': mt, 'f32': [R(f(ds + mo + 4 * j)) for j in range(8)]}
            d['atoms'][an] = rec
    else:
        d['f32'] = [R(f(o + 4 * j)) for j in range(min(sz or 64, 128) // 4)]
    return d

csz, cm = mem('hknpConstraintCinfo')
cons = []
for i, (t, off, cnt) in of_type('hknpConstraintCinfo'):
    for k in range(cnt):
        o = ds + off + csz * k
        cons.append({'name': cstr(u32(o + cm['name'])), 'bodyA': u32(o + cm['bodyA']), 'bodyB': u32(o + cm['bodyB']),
                     'data': constraint_data(u32(o + cm['constraintData']))})
res['constraints'] = cons
res['shapeTypeCounts'] = {}
for i, v in IT.items():
    if v[0].startswith('hknp') and v[0].endswith('Shape'): res['shapeTypeCounts'][v[0]] = res['shapeTypeCounts'].get(v[0], 0) + v[2]
json.dump(res, open(outp, 'w'), indent=1)
print(path, res['format'], 'bodies', len(bodies), 'mass', res['totalMass_kg'], 'constraints', len(cons), 'materials', len(mats))
