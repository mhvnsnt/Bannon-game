#!/usr/bin/env python3
"""Give fused hand skin back to the hand (rig lane, Dec 18). On meshes where the hand is fused into the thigh (Jager),
some vertices in the hand's own volume (past the wrist, within 0.6 forearm, nearer the hand line than the spine or
thigh lines: the gate's hand selection) are weighted to the thigh or hips. This moves that weight to the hand.
Run bridge_cut.py after it so the skin joining hand and thigh is cut. Usage: python3 hand_claim.py in.glb out.glb"""
import sys, os, json, struct, numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
from gate_rig_motion import Rig, load, acc, hand_verts

def main(inp, out):
    r = Rig(inp); js = r.js; _, b = load(inp); Jn, Wt = r.Jn.copy(), r.Wt.copy(); rep = {}
    for s in ('Left', 'Right'):
        hv = hand_verts(r, s); hand = r.C[s + 'Hand']; arm = r.below(r.J[r.C[s + 'Arm']])
        inarm = np.array([j in arm for j in r.J] + [False]); wa = (Wt * inarm[Jn]).sum(1)
        bad = hv & (wa < 0.5); rep[s] = int(bad.sum())
        Jn[bad] = [hand, 0, 0, 0]; Wt[bad] = [1, 0, 0, 0]
    bb = bytearray(b); off = 0
    def put(ai, arr):
        a = js['accessors'][ai]; bv = js['bufferViews'][a['bufferView']]; rs = arr.itemsize * arr.shape[1]; st = bv.get('byteStride') or rs
        o = bv.get('byteOffset', 0) + a.get('byteOffset', 0); arr = np.ascontiguousarray(arr)
        for k in range(arr.shape[0]): bb[o + k * st:o + k * st + rs] = arr[k].tobytes()
    for si, skin in enumerate(js['skins']):
        loc = {gi: li for li, gi in enumerate(skin['joints'])}
        for i, n in enumerate(js['nodes']):
            if n.get('skin') != si or 'mesh' not in n: continue
            for pr in js['meshes'][n['mesh']]['primitives']:
                A = pr['attributes']
                if 'JOINTS_0' not in A: continue
                cnt = js['accessors'][A['POSITION']]['count']; jj = Jn[off:off + cnt]; ww = Wt[off:off + cnt]; off += cnt
                jl = np.vectorize(lambda g: loc.get(r.J[g], 0) if g >= 0 else 0)(jj)
                ct = js['accessors'][A['JOINTS_0']]['componentType']; put(A['JOINTS_0'], jl.astype({5123: np.uint16, 5121: np.uint8}[ct]))
                wct = js['accessors'][A['WEIGHTS_0']]['componentType']
                if wct == 5126: put(A['WEIGHTS_0'], ww.astype(np.float32))
                else:
                    mx = {5121: 255, 5123: 65535}[wct]; q = np.round(ww * mx); q[:, 0] += mx - q.sum(1); put(A['WEIGHTS_0'], q.astype({5121: np.uint8, 5123: np.uint16}[wct]))
    J1 = json.dumps(js, separators=(',', ':')).encode(); J1 += b' ' * ((4 - len(J1) % 4) % 4); B1 = bytes(bb); B1 += b'\0' * ((4 - len(B1) % 4) % 4)
    open(out, 'wb').write(b'glTF' + struct.pack('<II', 2, 12 + 8 + len(J1) + 8 + len(B1)) + struct.pack('<I4s', len(J1), b'JSON') + J1 + struct.pack('<I4s', len(B1), b'BIN\x00') + B1)
    return rep
if __name__ == '__main__': print(json.dumps(main(sys.argv[1], sys.argv[2])))
