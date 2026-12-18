#!/usr/bin/env python3
"""Put limb joints back inside their limb (rig lane, Dec 18), for any character file.

Problem it fixes: the skin's weights are right (the forearm skin follows the forearm bone), but the joint the skin turns
around sits outside the limb, e.g. a skeleton fitted in a wider A-pose than the mesh. In a fight the elbow, wrist or
ankle then turns around a point in the air, and the limb shears and swings wide.

Method (uses the file's own weights, no guessing from proportions):
  For joint J (ForeArm, Hand, Leg, Foot, each side), s(v) = weight vertex v gives to J and everything below it.
  Where s crosses 0.5 along a mesh edge is the skin's own hinge line. Its robust centroid is the hinge centre.
  Only edges whose two ends are fully inside J's parent chain (parent + subtree weight >= 0.9) count.
  The joint moves there only when it is off-centre now (centring check fails) and the new spot is centred.
  Joint rotations are kept; children keep their world place; inverse binds are rebuilt so the rest pose and the skin
  do not move. Weights are not touched.
If the node rest differs from the bind stored in the inverse bind matrices, the nodes are first set to the bind
(brief step 2). Usage: python3 joint_center_fix.py in.glb out.glb
"""
import sys, os, json, struct, numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
from gate_rig_motion import Rig, load, acc, trs
from scipy.spatial.transform import Rotation

LIMIT = {'ForeArm': 0.045, 'Hand': 0.045, 'Leg': 0.06, 'Foot': 0.06}

def set_node(n, M):
    n.pop('matrix', None); s_ = np.linalg.norm(M[:3, :3], axis=0); R = M[:3, :3] / s_
    if np.linalg.det(R) < 0: s_[0] *= -1; R[:, 0] *= -1
    n['translation'] = M[:3, 3].tolist(); n['rotation'] = Rotation.from_matrix(R).as_quat().tolist(); n['scale'] = s_.tolist()

def hinge(r, k):
    node = r.J[r.C[k]]; sub = r.below(node); parsub = r.below(r.par[node])
    ins = np.array([j in sub for j in r.J] + [False]); inp = np.array([j in parsub for j in r.J] + [False])
    s = (r.Wt * ins[r.Jn]).sum(1); sp = (r.Wt * inp[r.Jn]).sum(1)
    E = np.vstack([r.tri[:, [0, 1]], r.tri[:, [1, 2]], r.tri[:, [2, 0]]])
    a, b = E[:, 0], E[:, 1]; cross = ((s[a] - 0.5) * (s[b] - 0.5) < 0) & (sp[a] >= 0.9) & (sp[b] >= 0.9)
    a, b = a[cross], b[cross]
    if len(a) < 6: return None, 0
    t = (0.5 - s[a]) / (s[b] - s[a]); P = r.rest[a] + t[:, None] * (r.rest[b] - r.rest[a])
    p0 = r.pos(k); h = np.linalg.norm(r.pos('Head') - (r.pos('LeftFoot') + r.pos('RightFoot')) / 2)
    P = P[np.linalg.norm(P - p0, axis=1) < 0.25 * h]           # the hinge near this joint, not a far patch
    if len(P) < 6: return None, 0
    for _ in range(3):                                          # robust centre: drop the far tail of the ring
        c = np.median(P, 0); d = np.linalg.norm(P - c, axis=1); P = P[d <= 2.5 * np.median(d) + 1e-6]
    return P.mean(0), len(P)

def main(inp, out):
    r = Rig(inp); js = r.js; nodes = js['nodes']; par = r.par; _, b = load(inp); rep = {'moved': {}, 'kept': {}}
    rep['bind_baked_into_nodes'] = bool(r.bind_gap > 1e-4)
    def dep(k): return 0 if k not in par else 1 + dep(par[k])
    if r.bind_gap > 1e-4:
        for k in sorted(set(r.J), key=dep):
            PW = r.W[par[k]] if k in par else np.eye(4); set_node(nodes[k], np.linalg.inv(PW) @ r.W[k])
    Wold = {k: r.W.get(k, r.Wnode[k]).copy() for k in range(len(nodes))}
    newpos = {}
    for side in ('Left', 'Right'):
        for j, lim in LIMIT.items():
            k = side + j
            if k not in r.C: continue
            off = r.centred(k)
            if off <= lim: rep['kept'][k] = round(off, 3); continue
            c, n = hinge(r, k)
            if c is None: rep['kept'][k] = f'off {off:.3f} m, no hinge line in the weights'; continue
            old = r.pos(k).copy(); W = r.W[r.J[r.C[k]]]; W[:3, 3] = c; off2 = r.centred(k); W[:3, 3] = old
            if off2 < off and off2 <= lim * 1.5:
                newpos[r.J[r.C[k]]] = c; rep['moved'][k] = dict(cm=round(100 * float(np.linalg.norm(c - old)), 1), off_before=round(off, 3), off_after=round(off2, 3), hinge_pts=n)
            else: rep['kept'][k] = f'off {off:.3f} m, hinge centre {off2:.3f} m not better'
    # world targets: moved joints go to their hinge, everything else keeps its world matrix
    Wt = {k: Wold[k].copy() for k in Wold}
    for k, p in newpos.items(): Wt[k][:3, 3] = p
    for k in sorted(set(newpos) | {c for k in newpos for c in r.kids.get(k, [])}, key=dep):
        PW = Wt[par[k]] if k in par else np.eye(4); set_node(nodes[k], np.linalg.inv(PW) @ Wt[k])
    bb = bytearray(b)
    def put(ai, arr):
        a = js['accessors'][ai]; bv = js['bufferViews'][a['bufferView']]; rs = arr.itemsize * arr.shape[1]; st = bv.get('byteStride') or rs
        o = bv.get('byteOffset', 0) + a.get('byteOffset', 0); arr = np.ascontiguousarray(arr)
        for i in range(arr.shape[0]): bb[o + i * st:o + i * st + rs] = arr[i].tobytes()
    for skin in js['skins']:
        IB = acc(js, b, skin['inverseBindMatrices']).reshape(-1, 4, 4).transpose(0, 2, 1)
        put(skin['inverseBindMatrices'], np.array([(np.linalg.inv(Wt[j]) @ Wold[j] @ IB[i]).T.reshape(-1) for i, j in enumerate(skin['joints'])], dtype=np.float32))
    J1 = json.dumps(js, separators=(',', ':')).encode(); J1 += b' ' * ((4 - len(J1) % 4) % 4); B1 = bytes(bb); B1 += b'\0' * ((4 - len(B1) % 4) % 4)
    open(out, 'wb').write(b'glTF' + struct.pack('<II', 2, 12 + 8 + len(J1) + 8 + len(B1)) + struct.pack('<I4s', len(J1), b'JSON') + J1 + struct.pack('<I4s', len(B1), b'BIN\x00') + B1)
    return rep

if __name__ == '__main__':
    print(json.dumps(main(sys.argv[1], sys.argv[2]), indent=1))
