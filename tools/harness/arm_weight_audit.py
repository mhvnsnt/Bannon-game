#!/usr/bin/env python3
"""ARM WEIGHT / BIND AUDIT (handcuff lane, 2026-12-18).

Parses a rig2k GLB directly (no deps beyond numpy) and measures, per arm:
 - joint hierarchy chain + bind-pose world positions (node TRS compose)
 - inverse-bind-matrix consistency vs bind world matrices
 - skin weight side purity: vertices dominated by a LEFT arm joint must sit
   on the same lateral side as the left shoulder in bind space; mass of
   opposite-side arm weights on each side (swapped/twist-helper detection)
 - weight sums, max influences, helper/twist joint weight share
Usage: arm_weight_audit.py <glb> [glb...]   (exit 1 if a side-swap is found)
"""
import json, struct, sys
import numpy as np

def load_glb(path):
    d = open(path, 'rb').read()
    assert d[:4] == b'glTF', path
    ln = struct.unpack('<I', d[12:16])[0]
    gltf = json.loads(d[20:20+ln])
    off = 20 + ln
    bln = struct.unpack('<I', d[off:off+4])[0]
    return gltf, d[off+8:off+8+bln]

COMP = {5120:'b',5121:'B',5122:'h',5123:'H',5125:'I',5126:'f'}
NCOMP = {'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}
def accessor(g, buf, i):
    a = g['accessors'][i]; bv = g['bufferViews'][a['bufferView']]
    dt = np.dtype(COMP[a['componentType']]); n = NCOMP[a['type']]
    start = bv.get('byteOffset',0) + a.get('byteOffset',0)
    stride = bv.get('byteStride', dt.itemsize*n)
    raw = np.frombuffer(buf, dtype=np.uint8, count=stride*a['count'], offset=start)
    arr = raw.reshape(a['count'], stride)[:, :dt.itemsize*n].copy().view(dt).reshape(a['count'], n)
    if a.get('normalized'):
        arr = arr.astype(np.float64) / np.iinfo(dt).max
    return arr

def node_mat(n):
    if 'matrix' in n: return np.array(n['matrix'], float).reshape(4,4).T
    t = n.get('translation',[0,0,0]); q = n.get('rotation',[0,0,0,1]); s = n.get('scale',[1,1,1])
    x,y,z,w = q
    R = np.array([[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],
                  [2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],
                  [2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]])
    M = np.eye(4); M[:3,:3] = R @ np.diag(s); M[:3,3] = t
    return M

def audit(path):
    g, buf = load_glb(path)
    nodes = g['nodes']; parent = {}
    for i,n in enumerate(nodes):
        for c in n.get('children',[]): parent[c] = i
    world = {}
    def W(i):
        if i not in world:
            M = node_mat(nodes[i])
            world[i] = W(parent[i]) @ M if i in parent else M
        return world[i]
    name2i = {}
    for i,n in enumerate(nodes):
        if n.get('name'): name2i.setdefault(n['name'], i)
    skin = g['skins'][0]; joints = skin['joints']
    jname = [nodes[j].get('name','?') for j in joints]
    print(f"\n== {path}: {len(nodes)} nodes, {len(joints)} skin joints, {len(g.get('meshes',[]))} meshes")
    # arm chains + bind positions
    for side in 'LR':
        chain = []
        cur = name2i.get(f'J_Wrist_{side}')
        while cur is not None and len(chain) < 12:
            chain.append(nodes[cur].get('name','?')); cur = parent.get(cur)
        print(f" chain {side} (wrist up): {' <- '.join(chain)}")
        for jn in [f'J_Clavicle_{side}',f'J_Shoulder_{side}',f'J_Bicep_{side}',f'J_Elbow_{side}',f'J_Wrist_{side}']:
            if jn in name2i:
                p = W(name2i[jn])[:3,3]
                print(f"   {jn:16s} bind world ({p[0]:+.3f},{p[1]:+.3f},{p[2]:+.3f})")
    for jn in ['J_Hips','J_Chest','J_Head']:
        if jn in name2i:
            p = W(name2i[jn])[:3,3]; print(f"   {jn:16s} bind world ({p[0]:+.3f},{p[1]:+.3f},{p[2]:+.3f})")
    # IBM consistency
    if 'inverseBindMatrices' in skin:
        ibm = accessor(g, buf, skin['inverseBindMatrices']).reshape(-1,4,4)
        errs = []
        for k,j in enumerate(joints):
            # glTF IBM is column-major in file; accessor rows are the 16 floats
            M = ibm[k].reshape(4,4).T
            errs.append(np.abs(M @ W(j) - np.eye(4)).max())
        errs = np.array(errs)
        bad = [(jname[k], round(float(errs[k]),4)) for k in np.argsort(-errs)[:5]]
        print(f" IBM vs bind: max err {errs.max():.4f}, mean {errs.mean():.4f}, worst {bad}")
    # weights
    armL = [k for k,n in enumerate(jname) if n.endswith('_L') and any(s in n for s in ('Shoulder','Bicep','Elbow','Wrist','Clavicle','Hand','Finger','Thumb','Index','Middle','Ring','Pinky','Forearm','UpperArm'))]
    armR = [k for k,n in enumerate(jname) if n.endswith('_R') and any(s in n for s in ('Shoulder','Bicep','Elbow','Wrist','Clavicle','Hand','Finger','Thumb','Index','Middle','Ring','Pinky','Forearm','UpperArm'))]
    print(f" arm joints L={[jname[k] for k in armL]}")
    print(f" arm joints R={[jname[k] for k in armR]}")
    shL = W(name2i['J_Shoulder_L'])[:3,3] if 'J_Shoulder_L' in name2i else None
    shR = W(name2i['J_Shoulder_R'])[:3,3] if 'J_Shoulder_R' in name2i else None
    lat = None
    if shL is not None and shR is not None:
        d = shL - shR; ax = int(np.argmax(np.abs([d[0],0,d[2]])))
        lat = (ax, np.sign(d[ax])); print(f" lateral axis idx={ax} L-side sign={lat[1]:+.0f} (shL-shR={np.round(d,3)})")
    tot = {'Lverts':0,'Rverts':0,'Lwrong':0,'Rwrong':0,'LcrossMass':0.0,'RcrossMass':0.0,'wsumErr':0.0,'verts':0,'helperMass':0.0,'armMass':0.0}
    helper = [k for k,n in enumerate(jname) if n.startswith('H_') or 'Twist' in n or '_tw' in n.lower() or 'Roll' in n]
    for mesh in g.get('meshes',[]):
        for prim in mesh['primitives']:
            at = prim['attributes']
            if 'JOINTS_0' not in at: continue
            pos = accessor(g,buf,at['POSITION']).astype(float)
            J = accessor(g,buf,at['JOINTS_0']).astype(int)
            Wt = accessor(g,buf,at['WEIGHTS_0']).astype(float)
            if 'JOINTS_1' in at:
                J = np.hstack([J, accessor(g,buf,at['JOINTS_1']).astype(int)])
                Wt = np.hstack([Wt, accessor(g,buf,at['WEIGHTS_1']).astype(float)])
            tot['verts'] += len(pos)
            tot['wsumErr'] = max(tot['wsumErr'], float(np.abs(Wt.sum(1)-1).max()))
            wL = np.zeros(len(pos)); wR = np.zeros(len(pos)); wH = np.zeros(len(pos))
            for k in armL: wL += np.where(J==k, Wt, 0).sum(1)
            for k in armR: wR += np.where(J==k, Wt, 0).sum(1)
            for k in helper: wH += np.where(J==k, Wt, 0).sum(1)
            tot['helperMass'] += float(wH.sum()); tot['armMass'] += float(wL.sum()+wR.sum())
            if lat:
                side_coord = pos[:,lat[0]] * lat[1]  # >0 = L side of origin
                domL = (wL > 0.5); domR = (wR > 0.5)
                tot['Lverts'] += int(domL.sum()); tot['Rverts'] += int(domR.sum())
                tot['Lwrong'] += int((domL & (side_coord < -0.05)).sum())
                tot['Rwrong'] += int((domR & (side_coord > 0.05)).sum())
                tot['LcrossMass'] += float(wR[domL].sum()); tot['RcrossMass'] += float(wL[domR].sum())
    print(f" verts={tot['verts']} weight-sum max err={tot['wsumErr']:.4f}")
    print(f" arm-dominated verts L={tot['Lverts']} (wrong-side {tot['Lwrong']}, cross-mass {tot['LcrossMass']:.1f}) "
          f"R={tot['Rverts']} (wrong-side {tot['Rwrong']}, cross-mass {tot['RcrossMass']:.1f})")
    print(f" helper/twist weight mass={tot['helperMass']:.1f} vs arm mass={tot['armMass']:.1f} "
          f"({100*tot['helperMass']/max(1,tot['verts']):.1f}% of all vertex weight)")
    swap = (tot['Lwrong'] > 0.02*max(1,tot['Lverts'])) or (tot['Rwrong'] > 0.02*max(1,tot['Rverts']))
    print(" VERDICT:", "SIDE-SWAP SUSPECT" if swap else "no side swap in weights")
    return swap

if __name__ == '__main__':
    sys.exit(1 if any(audit(p) for p in sys.argv[1:]) else 0)
