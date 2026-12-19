#!/usr/bin/env python3
"""Opposite-limb weight-leak cap for reskinned GLBs (2026-12-18 meshopt lane).

Measured on the meshopt-reskinned bodies: 15-23% of limb-dominant verts carry
>0.02 weight on the OPPOSITE limb chain (thigh<->thigh concentrated, upper
thigh/pelvis band), vs ~4% on the referee-clean BANNON/VIPER reference bodies.
That leak pulls the far leg/arm with this side under split/lift/throw poses
(source-weight crush). Generic cleanup, Maya prune/limit-influences style:

- Only verts whose dominant joint is a limb-chain joint (_L/_R arm or leg).
- Total opposite-limb-chain weight is capped at CAP (default 0.10, pelvis
  garment blend retained); excess is redistributed proportionally to the
  remaining influences (same-side/torso), or to the dominant joint.
- Weights renormalised to sum 1. Bind pose is unchanged by construction
  (skinned bind = identity for every joint, any renormalised weights).
- In-place float32 WEIGHTS_0 edit; file size/layout untouched.

Usage: weight_leak_fix.py [--cap 0.10] [--dry-run] model.glb [...]
"""
import struct, json, sys

LIMB = ('Arm', 'Elbow', 'Wrist', 'Hand', 'Finger', 'Thumb', 'Leg', 'Knee',
        'Foot', 'Toe', 'Thigh', 'Shin', 'Bicep', 'Forearm', 'Quad', 'Calf')

def parse(buf):
    jlen = struct.unpack_from('<I', buf, 12)[0]
    g = json.loads(buf[20:20 + jlen])
    off = 20 + jlen
    blen = struct.unpack_from('<I', buf, off)[0]
    return g, off + 8, blen

def acc_view(g, idx):
    a = g['accessors'][idx]; bv = g['bufferViews'][a['bufferView']]
    return a, bv.get('byteOffset', 0) + a.get('byteOffset', 0), bv.get('byteStride')

def side(name):
    return '_L' if name.endswith('_L') else '_R' if name.endswith('_R') else None

def is_limb(name):
    return side(name) and any(k in name for k in LIMB)

def process(path, cap, dry):
    buf = bytearray(open(path, 'rb').read())
    g, bin_off, _ = parse(buf)
    names = [g['nodes'][j].get('name', '') for j in g['skins'][0]['joints']]
    stats = dict(verts=0, limb_dom=0, leak_before=0, capped=0, max_leak_before=0.0)
    for mesh in g['meshes']:
        for prim in mesh['primitives']:
            at = prim['attributes']
            if 'JOINTS_0' not in at or 'WEIGHTS_0' not in at:
                continue
            ja, joff, jstride = acc_view(g, at['JOINTS_0'])
            wa, woff, wstride = acc_view(g, at['WEIGHTS_0'])
            jct = {5123: 'H', 5125: 'I', 5121: 'B'}[ja['componentType']]
            jsz = struct.calcsize(jct)
            jstride = jstride or jsz * 4
            wstride = wstride or 16
            for i in range(ja['count']):
                stats['verts'] += 1
                js = struct.unpack_from('<' + jct * 4, buf, bin_off + joff + i * jstride)
                ws = list(struct.unpack_from('<4f', buf, bin_off + woff + i * wstride))
                dom = max(range(4), key=lambda k: ws[k])
                dname = names[js[dom]]
                if not is_limb(dname):
                    continue
                stats['limb_dom'] += 1
                opp = '_R' if side(dname) == '_L' else '_L'
                leak_idx = [k for k in range(4)
                            if is_limb(names[js[k]]) and side(names[js[k]]) == opp and ws[k] > 0]
                leak = sum(ws[k] for k in leak_idx)
                if leak > 0.02:
                    stats['leak_before'] += 1
                    stats['max_leak_before'] = max(stats['max_leak_before'], leak)
                if leak <= cap + 1e-6:
                    continue
                excess = leak - cap
                scale = cap / leak
                for k in leak_idx:
                    ws[k] *= scale
                rest = [k for k in range(4) if k not in leak_idx]
                rest_sum = sum(ws[k] for k in rest)
                if rest_sum > 1e-6:
                    for k in rest:
                        ws[k] += excess * ws[k] / rest_sum
                else:
                    ws[dom] += excess
                s = sum(ws)
                ws = [w / s for w in ws]
                stats['capped'] += 1
                if not dry:
                    struct.pack_into('<4f', buf, bin_off + woff + i * wstride, *ws)
    if not dry and stats['capped']:
        open(path, 'wb').write(buf)
    stats['leak_pct'] = round(100 * stats['leak_before'] / max(stats['limb_dom'], 1), 2)
    stats['max_leak_before'] = round(stats['max_leak_before'], 3)
    print(path, json.dumps(stats), 'dry' if dry else 'written')
    return stats

if __name__ == '__main__':
    args = sys.argv[1:]; cap = 0.10; dry = False; paths = []
    while args:
        a = args.pop(0)
        if a == '--cap': cap = float(args.pop(0))
        elif a == '--dry-run': dry = True
        else: paths.append(a)
    for p in paths:
        process(p, cap, dry)
