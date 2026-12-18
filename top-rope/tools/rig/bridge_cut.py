#!/usr/bin/env python3
"""Cut skin that welds an arm to the other arm or to a leg (rig lane, Dec 18), for any character file.

Many generated meshes (Tripo and similar) fuse the hands into the thighs or the arms into the flanks. Once the hand
follows its bone, the triangles that joined the two stretch into long sheets ("broken marionette"). They were never
real skin. This removes every triangle with an edge that
  - joins two different limbs that are not joined in a body (left arm, right arm, an arm and a leg, a forearm or hand
    and the body, or an upper arm and the flank more than 0.12 x height below the shoulder joint), and
  - stretches past 3x its rest length and by more than 8 cm (scaled to the body) in any fight-range pose
    (elbows 90 + wrists 40, arms raised 70, each knee up 70/90 with ankle 35).
Nothing else changes: vertices, weights and joints stay. Skin joining the two legs (skirts, coats) is left for cloth.
Usage: python3 bridge_cut.py in.glb out.glb
"""
import sys, os, json, struct, numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
from gate_rig_motion import Rig, load, acc, stress_poses, stretched, limb_group, bridge_mask

def main(inp, out):
    r = Rig(inp); js = r.js; _, b = load(inp)
    h = float(np.linalg.norm(r.pos('Head') - (r.pos('LeftFoot') + r.pos('RightFoot')) / 2)) + 0.10; sc = h / 1.75
    g = limb_group(r); T = r.tri
    E = np.vstack([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]]); a, c = g[E[:, 0]], g[E[:, 1]]
    br = bridge_mask(r, E, g, h)
    bad = np.zeros(len(E), bool)
    for P in stress_poses(r).values(): bad |= stretched(r, P, E, sc) & br
    cut = bad.reshape(3, -1).any(0)
    # write the kept triangles back primitive by primitive, in the same order Rig read them
    bb = bytearray(b); nodes = js['nodes']; base = 0; t0 = 0; rep = {'triangles': int(len(T)), 'cut': int(cut.sum()), 'per_primitive': []}
    for si, skin in enumerate(js['skins']):
        for i, n in enumerate(nodes):
            if n.get('skin') != si or 'mesh' not in n: continue
            for pr in js['meshes'][n['mesh']]['primitives']:
                A = pr['attributes']
                if 'JOINTS_0' not in A: continue
                cnt = js['accessors'][A['POSITION']]['count']
                nt = (js['accessors'][pr['indices']]['count'] if 'indices' in pr else cnt) // 3
                keep = T[t0:t0 + nt][~cut[t0:t0 + nt]] - base; t0 += nt; base += cnt
                rep['per_primitive'].append(int(nt - len(keep)))
                if len(keep) == nt: continue
                while len(bb) % 4: bb.append(0)
                data = keep.astype(np.uint32).reshape(-1).tobytes(); off = len(bb); bb += data
                js['bufferViews'].append({'buffer': 0, 'byteOffset': off, 'byteLength': len(data), 'target': 34963})
                js['accessors'].append({'bufferView': len(js['bufferViews']) - 1, 'componentType': 5125, 'count': int(keep.size), 'type': 'SCALAR'})
                pr['indices'] = len(js['accessors']) - 1
    while len(bb) % 4: bb.append(0)
    js['buffers'][0]['byteLength'] = len(bb)
    J1 = json.dumps(js, separators=(',', ':')).encode(); J1 += b' ' * ((4 - len(J1) % 4) % 4); B1 = bytes(bb)
    open(out, 'wb').write(b'glTF' + struct.pack('<II', 2, 12 + 8 + len(J1) + 8 + len(B1)) + struct.pack('<I4s', len(J1), b'JSON') + J1 + struct.pack('<I4s', len(B1), b'BIN\x00') + B1)
    return rep

if __name__ == '__main__':
    print(json.dumps(main(sys.argv[1], sys.argv[2])))
