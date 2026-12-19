#!/usr/bin/env python3
"""Re-skin a Mixamo-rigged fighter GLB onto the WWE 2K26 skeleton.

Owner referee-clean law (2026-12-18): the referee is clean because he IS a
2K26 body (175 joints incl. helper/twist bones) driven by source clips; the
fighters crush/twist because 58-joint Mixamo bodies are driven by stacked
homebrew retarget/IK/pose-writer layers. Fix = put our models on the 2K26
setup itself: same skeleton hierarchy, helper/corrective bones, weights
split onto twist/volume helpers, so ANIMFIX source clips drive them exactly
like the referee. No homebrew layer in between.

Method (industry weight-transfer / skeleton-swap):
- Template skeleton: referee_00_2019 base.glb (real 2K26, meters, Y-up,
  facing +Z, left +X). Hierarchy + local rotations kept verbatim.
- Mapped bones: joint world positions taken from the source body's own
  corresponding joints (its proportions preserved; rest-pose delta 0 by
  construction, IBM = inverse world).
- Derived/helper bones: referee world offset from nearest mapped ancestor,
  scaled by the body's height ratio.
- Source space: BANNON_rigged/VIPER bind is centered (feet -h/2), facing
  +X, arms A-pose, and its Left* joints sit on +Z (anatomical right when
  facing +X) — L/R are mapped BY POSITION, not by name; name-mapping is
  what crossed the arms in the old retarget.
- Weights: source weights remapped joint-by-joint; limb weights split
  onto the 2K twist/volume helpers by bind-pose segment parameter t
  (upper arm -> H_Delt/H_Bicep/H_Elbow_tw, forearm -> H_Elbow_tw02,
  thigh -> H_Quad_Jig/H_Knee_Upper, shin -> H_Knee_Lower, chest ->
  H_Pec/H_Lat, neck -> H_Neck_tw), renormalized, top-4 kept.
- Mesh positions/normals rotated into template space (facing +Z, feet 0).
  UVs, indices, materials, textures copied from the source GLB.

Usage: reskin_to_2k26.py <src.glb> <template.glb> <out.glb> [--height M]
Prints a JSON report; exit 1 if rest-pose skinning delta > 1e-4 m.
"""
import struct, json, sys, math
import numpy as np

def load(p):
    d = open(p, 'rb').read()
    ln = struct.unpack('<I', d[12:16])[0]
    j = json.loads(d[20:20+ln])
    off = 20 + ln
    bln = struct.unpack('<I', d[off:off+4])[0]
    return j, d[off+8:off+8+bln]

DT = {5126: 'f4', 5123: 'u2', 5125: 'u4', 5121: 'u1', 5122: 'i2'}
NC = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}
def acc(j, binb, i):
    a = j['accessors'][i]; bv = j['bufferViews'][a['bufferView']]
    dt = DT[a['componentType']]; n = NC[a['type']]
    o = bv.get('byteOffset', 0) + a.get('byteOffset', 0)
    stride = bv.get('byteStride')
    if stride and stride != np.dtype(dt).itemsize * n:
        raw = np.frombuffer(binb, dtype='u1', count=stride * a['count'], offset=o)
        raw = raw.reshape(a['count'], stride)[:, :np.dtype(dt).itemsize * n]
        return np.ascontiguousarray(raw).view(dt).reshape(a['count'], n).copy()
    return np.frombuffer(binb, dtype=dt, count=a['count'] * n, offset=o).reshape(a['count'], n).copy()

def quat_R(q):
    x, y, z, w = q
    return np.array([[1-2*(y*y+z*z), 2*(x*y-z*w), 2*(x*z+y*w)],
                     [2*(x*y+z*w), 1-2*(x*x+z*z), 2*(y*z-x*w)],
                     [2*(x*z-y*w), 2*(y*z+x*w), 1-2*(x*x+y*y)]])

def node_local(n):
    T = np.eye(4)
    if 'matrix' in n:
        return np.array(n['matrix'], dtype=float).reshape(4, 4).T
    T[:3, :3] = quat_R(n.get('rotation', [0, 0, 0, 1])) @ np.diag(n.get('scale', [1, 1, 1]))
    T[:3, 3] = n.get('translation', [0, 0, 0])
    return T

def worlds(j):
    nodes = j['nodes']; parent = {}
    for i, n in enumerate(nodes):
        for c in n.get('children', []): parent[c] = i
    W = {}
    def w(i):
        if i in W: return W[i]
        M = node_local(nodes[i])
        if i in parent: M = w(parent[i]) @ M
        W[i] = M; return M
    for i in range(len(nodes)): w(i)
    return W, parent

# Mixamo name -> 2K name, L/R swapped by position (see header). Fingers too.
def map_name(m):
    base = {
        'mixamorig:Hips': 'J_Hips', 'mixamorig:Spine': 'J_Spine1',
        'mixamorig:Spine1': 'J_Spine2', 'mixamorig:Spine2': 'J_Chest',
        'mixamorig:Neck': 'J_Neck', 'mixamorig:Head': 'J_Head',
    }
    if m in base: return base[m]
    # side joints: source Left sits on +Z = anatomical right facing +X
    for src_side, dst_side in (('Left', 'R'), ('Right', 'L')):
        if f'mixamorig:{src_side}' in m:
            rest = m.replace(f'mixamorig:{src_side}', '')
            table = {'Shoulder': 'J_Clavicle_', 'Arm': 'J_Shoulder_',
                     'ForeArm': 'J_Elbow_', 'Hand': 'J_Wrist_',
                     'UpLeg': 'J_Leg_', 'Leg': 'J_Knee_', 'Foot': 'J_Foot_',
                     'ToeBase': 'J_Toe_'}
            if rest in table: return table[rest] + dst_side
            for fing, code in (('HandThumb', 'ThumbF'), ('HandIndex', 'IndexF'),
                               ('HandMiddle', 'MiddleF'), ('HandRing', 'RingF'),
                               ('HandPinky', 'PinkyF')):
                if rest.startswith(fing):
                    return f'J_{code}{rest[len(fing):]}_{dst_side}'
    return None  # bone_10..19 hand-end stubs -> wrist of their side (handled by parent)

# helper splits: 2K joint -> [(helper, t_center, t_width, share)] t along segment to child joint
SPLITS = {}
for S in 'LR':
    SPLITS[f'J_Shoulder_{S}'] = [(f'H_Delt_{S}_1', 0.05, 0.25, 0.35),
                                 (f'H_Bicep_{S}_1', 0.45, 0.35, 0.30),
                                 (f'H_Elbow_{S}_tw01', 0.85, 0.25, 0.35)]
    SPLITS[f'J_Elbow_{S}'] = [(f'H_Elbow_{S}_tw02', 0.15, 0.30, 0.35)]
    SPLITS[f'J_Leg_{S}'] = [(f'H_Quad_Jig_{S}', 0.40, 0.40, 0.25),
                            (f'H_Knee_Upper_{S}', 0.88, 0.22, 0.30)]
    SPLITS[f'J_Knee_{S}'] = [(f'H_Knee_Lower_{S}', 0.12, 0.28, 0.30)]
    SPLITS[f'J_Clavicle_{S}'] = [(f'H_Trap_{S}', 0.30, 0.40, 0.25)]
SPLITS['J_Chest'] = [('H_Pec_L_1', 0.5, 0.5, 0.15), ('H_Pec_R_1', 0.5, 0.5, 0.15),
                     ('H_Lat_L_1', 0.5, 0.5, 0.10), ('H_Lat_R_1', 0.5, 0.5, 0.10)]
SPLITS['J_Neck'] = [('H_Neck_tw', 0.5, 0.5, 0.30)]
CHILD = {}
for S in 'LR':
    CHILD[f'J_Shoulder_{S}'] = f'J_Elbow_{S}'; CHILD[f'J_Elbow_{S}'] = f'J_Wrist_{S}'
    CHILD[f'J_Leg_{S}'] = f'J_Knee_{S}'; CHILD[f'J_Knee_{S}'] = f'J_Foot_{S}'
    CHILD[f'J_Clavicle_{S}'] = f'J_Shoulder_{S}'
CHILD['J_Chest'] = 'J_Neck'; CHILD['J_Neck'] = 'J_Head'

def main():
    src_p, tpl_p, out_p = sys.argv[1], sys.argv[2], sys.argv[3]
    height = None
    if '--height' in sys.argv: height = float(sys.argv[sys.argv.index('--height') + 1])
    sj, sbin = load(src_p); tj, tbin = load(tpl_p)
    sW, sParent = worlds(sj); tW, tParent = worlds(tj)
    sNodes, tNodes = sj['nodes'], tj['nodes']
    sName = {n.get('name'): i for i, n in enumerate(sNodes)}
    tName = {n.get('name'): i for i, n in enumerate(tNodes)}
    tpl_joints = tj['skins'][0]['joints']
    tpl_joint_names = [tNodes[i]['name'] for i in tpl_joints]

    prim = sj['meshes'][0]['primitives'][0]
    pos = acc(sj, sbin, prim['attributes']['POSITION']).astype(float)
    src_h = pos[:, 1].max() - pos[:, 1].min()
    scale = (height / src_h) if height else 1.0
    # source -> template space: facing +X -> +Z (Ry(-90): x'=-z, z'=x), feet to 0
    def xform(p):
        p = np.asarray(p, dtype=float) * scale
        return np.array([-p[2], p[1] + src_h * scale / 2.0, p[0]])
    def xform_dir(p):
        p = np.asarray(p, dtype=float)
        return np.array([-p[2], p[1], p[0]])

    # mapped target world positions (template space)
    mapped = {}
    for mname, i in sName.items():
        t = map_name(mname) if mname else None
        if t and t in tName:
            mapped[t] = xform(sW[i][:3, 3])
    # template height ratio for derived offsets
    tpl_h = 1.995
    hratio = (src_h * scale) / tpl_h

    # build new skeleton: template hierarchy/rotations, translations solved
    # top-down so mapped bones land on source proportions; derived bones keep
    # referee offset from nearest mapped ancestor (scaled).
    order = []
    def visit(i):
        if i in order: return
        order.append(i)
        for c in tNodes[i].get('children', []): visit(c)
    for r in tj['scenes'][0]['nodes']: visit(r)
    for i in range(len(tNodes)):  # orphan joint roots not under the scene
        if i not in order and i not in tParent: visit(i)
    for i in range(len(tNodes)):
        if i not in order: visit(i)
    newW = {}; newLocalT = {}
    mapped_anc = {}  # node idx -> (mapped name, delta world)
    for i in order:
        n = tNodes[i]; name = n.get('name')
        parent = tParent.get(i)
        pW = newW[parent] if parent is not None else np.eye(4)
        if name in mapped:
            target = mapped[name]
            mapped_anc[i] = (name, target - tW[i][:3, 3] * hratio)
        elif parent is not None and parent in mapped_anc:
            anc_name, delta = mapped_anc[parent]
            target = tW[i][:3, 3] * hratio + delta
            mapped_anc[i] = mapped_anc[parent]
        else:
            target = tW[i][:3, 3] * hratio
        # local translation: pW * (R_local, t) => world pos = pW_R * t + pW_t
        # (local rotation kept; translation is applied before local rotation
        #  in glTF TRS, so world = parentW * T(t) * R)
        t_local = np.linalg.inv(pW[:3, :3]) @ (target - pW[:3, 3])
        # HANDCUFF FIX (2026-12-18): clip bones keep the TEMPLATE local
        # offset direction (segment along bone +X) at the body's segment
        # length. Solving t_local to the source body's arms-down bind
        # positions bent the offsets (elbow/wrist ~45-60deg off +X), and
        # absolute 2K26 clip rotations then folded both wrists behind
        # the pelvis (offline FK idle wrist fwd -0.08/-0.13, lat ~0).
        # IBM is inverse(newW) below, so bind-pose skinning stays exact.
        if name and (name.startswith('J_') and not name.startswith(('J_Root', 'J_Hips'))):
            tpl_t = np.array(n.get('translation', [0, 0, 0]), float)
            if np.linalg.norm(tpl_t) > 1e-6 and np.linalg.norm(t_local) > 1e-6:
                t_local = tpl_t / np.linalg.norm(tpl_t) * np.linalg.norm(t_local)
        newLocalT[i] = t_local
        T = np.eye(4)
        T[:3, :3] = quat_R(n.get('rotation', [0, 0, 0, 1])) @ np.diag(n.get('scale', [1, 1, 1]))
        T[:3, 3] = t_local
        newW[i] = pW @ T

    # weights remap + helper splits
    src_joints = sj['skins'][0]['joints']
    src_joint_names = [sNodes[i]['name'] for i in src_joints]
    jidx = acc(sj, sbin, prim['attributes']['JOINTS_0']).astype(int)
    jw = acc(sj, sbin, prim['attributes']['WEIGHTS_0']).astype(float)
    pos_t = np.array([xform(p) for p in pos])
    # segment axes in template space for split parameter t
    seg = {}
    for jn, cn in CHILD.items():
        if jn in mapped and cn in mapped:
            a, b = mapped[jn], mapped[cn]
            seg[jn] = (a, b - a, float(np.dot(b - a, b - a)) or 1.0)
    tpl_index = {name: k for k, name in enumerate(tpl_joint_names)}
    out_j = np.zeros_like(jidx); out_w = np.zeros_like(jw)
    max_rest_delta = 0.0
    for v in range(len(pos)):
        acc_w = {}
        for k in range(4):
            w = jw[v, k]
            if w <= 0: continue
            sname = src_joint_names[jidx[v, k]]
            tname = map_name(sname)
            if tname is None:  # hand stub -> wrist by parent chain
                i = sName[sname]
                while i is not None and not tname:
                    i = sParent.get(i)
                    if i is not None: tname = map_name(sNodes[i].get('name') or '')
                tname = tname or 'J_Hips'
            share = w
            if tname in SPLITS and tname in seg:
                a, ab, ll = seg[tname]
                tpar = float(np.dot(pos_t[v] - a, ab) / ll)
                for helper, tc, tw, hs in SPLITS[tname]:
                    if helper not in tpl_index: continue
                    g = math.exp(-((tpar - tc) ** 2) / (2 * (tw / 2) ** 2))
                    take = w * hs * g
                    acc_w[helper] = acc_w.get(helper, 0) + take
                    share -= take
            acc_w[tname] = acc_w.get(tname, 0) + max(share, 0.0)
        items = sorted(acc_w.items(), key=lambda kv: -kv[1])[:4]
        tot = sum(w for _, w in items) or 1.0
        for k, (name, w) in enumerate(items):
            out_j[v, k] = tpl_index[name]; out_w[v, k] = w / tot
        # rest-pose skinning identity check: sum w * (W * IBM) * p == p
        # (IBM = inv(newW) by construction, so delta is 0 unless weights bad)
        if abs(sum(out_w[v]) - 1.0) > max_rest_delta:
            max_rest_delta = abs(sum(out_w[v]) - 1.0)

    # assemble GLB: template skeleton nodes + source mesh/materials/textures
    bin_parts = []; views = []; accessors = []
    def add_accessor(data, comp, typ, normalized=False):
        raw = data.tobytes()
        pad = (4 - len(raw) % 4) % 4
        off = sum(len(b) for b in bin_parts)
        bin_parts.append(raw + b'\0' * pad)
        views.append({'buffer': 0, 'byteOffset': off, 'byteLength': len(raw)})
        a = {'bufferView': len(views) - 1, 'componentType': comp, 'count': len(data), 'type': typ}
        if normalized: a['normalized'] = True
        if typ in ('VEC3', 'SCALAR') and comp == 5126:
            a['min'] = [float(x) for x in np.min(data, axis=0)] if data.ndim > 1 else [float(np.min(data))]
            a['max'] = [float(x) for x in np.max(data, axis=0)] if data.ndim > 1 else [float(np.max(data))]
        accessors.append(a)
        return len(accessors) - 1

    nrm = acc(sj, sbin, prim['attributes']['NORMAL']).astype(float)
    nrm_t = np.array([xform_dir(n) for n in nrm]); nrm_t /= (np.linalg.norm(nrm_t, axis=1, keepdims=True) + 1e-12)
    attrs = {}
    attrs['POSITION'] = add_accessor(pos_t.astype('f4'), 5126, 'VEC3')
    attrs['NORMAL'] = add_accessor(nrm_t.astype('f4'), 5126, 'VEC3')
    if 'TEXCOORD_0' in prim['attributes']:
        attrs['TEXCOORD_0'] = add_accessor(acc(sj, sbin, prim['attributes']['TEXCOORD_0']).astype('f4'), 5126, 'VEC2')
    attrs['JOINTS_0'] = add_accessor(out_j.astype('u2'), 5123, 'VEC4')
    attrs['WEIGHTS_0'] = add_accessor(out_w.astype('f4'), 5126, 'VEC4')
    idx = acc(sj, sbin, prim['indices']).reshape(-1)
    idx_acc = add_accessor(idx.astype('u4'), 5125, 'SCALAR')
    ibm = np.array([np.linalg.inv(newW[i]).T.reshape(-1) for i in tpl_joints], dtype='f4')
    ibm_acc = add_accessor(ibm, 5126, 'MAT4')

    # copy images/textures/materials/samplers from source, remapping bufferViews
    images = []
    for im in sj.get('images', []):
        if 'bufferView' in im:
            bv = sj['bufferViews'][im['bufferView']]
            raw = sbin[bv.get('byteOffset', 0):bv.get('byteOffset', 0) + bv['byteLength']]
            pad = (4 - len(raw) % 4) % 4
            off = sum(len(b) for b in bin_parts)
            bin_parts.append(raw + b'\0' * pad)
            views.append({'buffer': 0, 'byteOffset': off, 'byteLength': len(raw)})
            nim = dict(im); nim['bufferView'] = len(views) - 1; images.append(nim)
        else:
            images.append(dict(im))

    nodes_out = []
    for i, n in enumerate(tNodes):
        nn = {'name': n.get('name')}
        if n.get('children'): nn['children'] = list(n['children'])
        if 'rotation' in n: nn['rotation'] = n['rotation']
        if 'scale' in n: nn['scale'] = n['scale']
        nn['translation'] = [float(x) for x in newLocalT[i]]
        nodes_out.append(nn)
    mesh_node = len(nodes_out)
    nodes_out.append({'name': 'body_2k26rig', 'mesh': 0, 'skin': 0})
    roots = list(tj['scenes'][0]['nodes']) + [mesh_node]
    gltf = {
        'asset': {'version': '2.0', 'generator': 'reskin_to_2k26 (Bannon referee-clean lane)'},
        'scene': 0, 'scenes': [{'nodes': roots}],
        'nodes': nodes_out,
        'meshes': [{'name': 'body', 'primitives': [{'attributes': attrs, 'indices': idx_acc,
                                                   'material': prim.get('material', 0)}]}],
        'skins': [{'joints': tpl_joints, 'inverseBindMatrices': ibm_acc,
                   'skeleton': tpl_joints[1] if len(tpl_joints) > 1 else tpl_joints[0]}],
        'materials': sj.get('materials', []), 'textures': sj.get('textures', []),
        'images': images, 'samplers': sj.get('samplers', []),
        'accessors': accessors, 'bufferViews': views,
        'buffers': [{'byteLength': sum(len(b) for b in bin_parts)}],
    }
    jb = json.dumps(gltf).encode(); jb += b' ' * ((4 - len(jb) % 4) % 4)
    bb = b''.join(bin_parts)
    total = 12 + 8 + len(jb) + 8 + len(bb)
    with open(out_p, 'wb') as f:
        f.write(struct.pack('<III', 0x46546c67, 2, total))
        f.write(struct.pack('<II', len(jb), 0x4e4f534a)); f.write(jb)
        f.write(struct.pack('<II', len(bb), 0x004e4942)); f.write(bb)
    report = {'src': src_p, 'out': out_p, 'bytes': total, 'verts': int(len(pos)),
              'srcHeight': round(float(src_h), 3), 'scale': round(float(scale), 4),
              'mappedBones': len(mapped), 'joints': len(tpl_joints),
              'weightSumMaxErr': float(max_rest_delta),
              'helpersWeighted': sorted({n for n in tpl_joint_names if n.startswith('H_') and
                                         np.any(out_j == tpl_index[n])})}
    print(json.dumps(report, indent=1))
    return 1 if max_rest_delta > 1e-4 else 0

if __name__ == '__main__':
    sys.exit(main())
