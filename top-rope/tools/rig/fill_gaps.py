#!/usr/bin/env python3
"""Close the gaps bridge_cut.py leaves (rig lane, Dec 18).

bridge_cut removes welded skin between an arm and the body or a leg. That leaves open edges on the flank, thigh and
inner arm, which show as holes when the limb lifts. This closes each hole with new triangles made from its own rim:
  - the cut triangles are found by comparing with the file before cutting (vertices are never changed by the rig tools);
  - rim edges = edges of cut triangles that now have one triangle on one side only and whose two ends are on the same
    side of the cut (both body, or both the same arm or leg), so the new skin never re-welds two limbs;
  - rims are chained; a closed loop is a hole, an open chain is one side of a cut strip (the other side was a different
    limb). Each is closed by a fan from its first vertex, wound to face outward (matching the kept neighbour), so the
    body gets a closed flank and the arm a closed inner face, with nothing joining them.
No vertices, weights or joints change. Usage: python3 fill_gaps.py before_cut.glb cut.glb out.glb
"""
import sys, os, json, struct, numpy as np
from collections import defaultdict
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
from gate_rig_motion import Rig, load, limb_group

def main(before, cut, out):
    r0 = Rig(before); r = Rig(cut); js = r.js; _, b = load(cut)
    assert len(r0.rest) == len(r.rest), 'vertex count differs: not the same mesh'
    key = lambda T: set(map(tuple, np.sort(T, 1)))
    kept = key(r.tri); removed = [t for t in r0.tri if tuple(sorted(t)) not in kept]
    g = limb_group(r)
    # edge -> list of (triangle, oriented edge) in the cut mesh
    cnt = defaultdict(list)
    for t in r.tri:
        for a, c in ((t[0], t[1]), (t[1], t[2]), (t[2], t[0])): cnt[(min(a, c), max(a, c))].append((a, c))
    rim = {}
    for t in removed:
        for a, c in ((t[0], t[1]), (t[1], t[2]), (t[2], t[0])):
            e = (min(a, c), max(a, c))
            if g[a] != g[c] or len(cnt.get(e, [])) != 1: continue
            ka, kc = cnt[e][0]; rim[(kc, ka)] = 1   # walk the hole opposite to the kept neighbour: outward winding
    nxt = defaultdict(list)
    for a, c in rim: nxt[a].append(c)
    used = set(); loops = []
    for a0, c0 in list(rim):
        if (a0, c0) in used: continue
        loop = [a0]; a, c = a0, c0
        while (a, c) not in used:
            used.add((a, c)); loop.append(c); a = c
            opts = [x for x in nxt[a] if (a, x) not in used]
            if not opts: break
            c = opts[0]
        if loop[-1] == loop[0]: loop = loop[:-1]
        if 3 <= len(loop) <= 80: loops.append(loop)   # closed hole, or the one-sided rim of a cut strip (closed flat)
    new = [(L[0], L[i], L[i + 1]) for L in loops for i in range(1, len(L) - 1)]
    rep = {'removed_by_cut': len(removed), 'rim_edges': len(rim), 'holes_closed': len(loops), 'triangles_added': len(new)}
    # append the new triangles to the primitive that owns their vertices
    bb = bytearray(b); base = 0; nodes = js['nodes']
    from gate_rig_motion import acc
    for si, skin in enumerate(js['skins']):
        for i, n in enumerate(nodes):
            if n.get('skin') != si or 'mesh' not in n: continue
            for pr in js['meshes'][n['mesh']]['primitives']:
                A = pr['attributes']
                if 'JOINTS_0' not in A: continue
                c = js['accessors'][A['POSITION']]['count']
                mine = [t for t in new if base <= t[0] < base + c and all(base <= x < base + c for x in t)]
                if mine:
                    old = acc(js, b, pr['indices']).astype(np.int64).reshape(-1, 3) if 'indices' in pr else np.arange(c).reshape(-1, 3)
                    allt = np.vstack([old, np.array(mine) - base]).astype(np.uint32).reshape(-1)
                    while len(bb) % 4: bb.append(0)
                    data = allt.tobytes(); off = len(bb); bb += data
                    js['bufferViews'].append({'buffer': 0, 'byteOffset': off, 'byteLength': len(data), 'target': 34963})
                    js['accessors'].append({'bufferView': len(js['bufferViews']) - 1, 'componentType': 5125, 'count': int(allt.size), 'type': 'SCALAR'})
                    pr['indices'] = len(js['accessors']) - 1
                base += c
    while len(bb) % 4: bb.append(0)
    js['buffers'][0]['byteLength'] = len(bb)
    J1 = json.dumps(js, separators=(',', ':')).encode(); J1 += b' ' * ((4 - len(J1) % 4) % 4); B1 = bytes(bb)
    open(out, 'wb').write(b'glTF' + struct.pack('<II', 2, 12 + 8 + len(J1) + 8 + len(B1)) + struct.pack('<I4s', len(J1), b'JSON') + J1 + struct.pack('<I4s', len(B1), b'BIN\x00') + B1)
    return rep

if __name__ == '__main__':
    print(json.dumps(main(sys.argv[1], sys.argv[2], sys.argv[3])))
