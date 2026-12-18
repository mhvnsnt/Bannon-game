#!/usr/bin/env python3
"""Stop skin moving with a limb it does not belong to (rig lane, Dec 18).

Gate check off_chain_stretch: when only the arms move, leg skin must not stretch, and when only a leg moves, arm skin
must not stretch. Where it does (Pablo's and Edwin's hip spike when the arm lifts, Buffalo Bill's hands pulled by the
knees), those vertices carry a little weight on the moving limb. This moves that stray weight onto the vertex's own
strongest bone outside the moving limb, then repeats until the stress poses show no off-chain stretch.
Usage: python3 offchain_fix.py in.glb out.glb"""
import sys, os, json, struct, numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
from gate_rig_motion import Rig, load, stress_poses, edges, limb_group, off_chain_edges

def main(inp, out):
    r = Rig(inp); js = r.js; _, b = load(inp); rep = {'passes': []}
    for it in range(6):
        bad = off_chain_edges(r)
        rep['passes'].append({k: int(len(v)) for k, v in bad.items()})
        if not any(len(v) for v in bad.values()): break
        Jn, Wt = r.Jn.copy(), r.Wt.copy()
        for k, V in bad.items():
            if not len(V): continue
            roots = ('LeftArm', 'RightArm') if k in ('elbows 90', 'arms raised 70') else ('LeftUpLeg', 'RightUpLeg')
            mov = set().union(*[r.below(r.J[r.C[x]]) for x in roots])
            mm = np.array([j in mov for j in r.J] + [True])
            for v in V:
                inm = mm[Jn[v]] & (Wt[v] > 0); keep = ~inm & (Wt[v] > 0)
                if not keep.any(): continue
                tgt = np.argmax(np.where(keep, Wt[v], -1)); Wt[v, tgt] += Wt[v, inm].sum(); Wt[v, inm] = 0
        r.Jn, r.Wt = Jn, Wt
    Jn, Wt = r.Jn, r.Wt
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
