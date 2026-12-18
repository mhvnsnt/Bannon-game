#!/usr/bin/env python3
"""Drop buffer data nothing points at any more (rig lane, Dec 18). bridge_cut and fill_gaps append new index lists and
leave the old ones in the file; on big meshes (Buffalo Bill) that pushes the file past GitHub's 100 MB limit.
Keeps every bufferView an accessor, image or extension uses, in order, 4-byte aligned. Usage: glb_compact.py in out"""
import sys, json, struct
def main(inp, out):
    d = open(inp, 'rb').read(); jl = struct.unpack('<I', d[12:16])[0]; js = json.loads(d[20:20 + jl])
    b = d[20 + jl + 8:]; bv = js['bufferViews']
    # accessors still in use (a cut or fill leaves the old index list behind)
    ua = set()
    for m in js.get('meshes', []):
        for pr in m['primitives']:
            ua |= set(pr['attributes'].values()); ua |= {pr['indices']} if 'indices' in pr else set()
            for t in pr.get('targets', []): ua |= set(t.values())
    for sk in js.get('skins', []):
        if 'inverseBindMatrices' in sk: ua.add(sk['inverseBindMatrices'])
    for an in js.get('animations', []):
        for sm in an['samplers']: ua |= {sm['input'], sm['output']}
    ua = sorted(ua); am = {o: n for n, o in enumerate(ua)}; js['accessors'] = [js['accessors'][i] for i in ua]
    for m in js.get('meshes', []):
        for pr in m['primitives']:
            pr['attributes'] = {k: am[v] for k, v in pr['attributes'].items()}
            if 'indices' in pr: pr['indices'] = am[pr['indices']]
            if 'targets' in pr: pr['targets'] = [{k: am[v] for k, v in t.items()} for t in pr['targets']]
    for sk in js.get('skins', []):
        if 'inverseBindMatrices' in sk: sk['inverseBindMatrices'] = am[sk['inverseBindMatrices']]
    for an in js.get('animations', []):
        for sm in an['samplers']: sm['input'], sm['output'] = am[sm['input']], am[sm['output']]
    used = sorted({a['bufferView'] for a in js.get('accessors', []) if 'bufferView' in a} |
                  {im['bufferView'] for im in js.get('images', []) if 'bufferView' in im} |
                  set(int(x) for x in __import__('re').findall(r'"bufferView":\s*(\d+)', json.dumps(js.get('extensions', {})) + json.dumps(js.get('meshes', [])))))
    remap = {}; nb = bytearray(); nv = []
    for i in used:
        v = dict(bv[i]); s = v.get('byteOffset', 0)
        while len(nb) % 4: nb.append(0)
        v['byteOffset'] = len(nb); nb += b[s:s + v['byteLength']]; remap[i] = len(nv); nv.append(v)
    for a in js.get('accessors', []):
        if 'bufferView' in a: a['bufferView'] = remap[a['bufferView']]
    for im in js.get('images', []):
        if 'bufferView' in im: im['bufferView'] = remap[im['bufferView']]
    s = json.dumps(js.get('meshes', []))
    if '"bufferView"' in s:
        import re; js['meshes'] = json.loads(re.sub(r'"bufferView":\s*(\d+)', lambda m: '"bufferView": %d' % remap[int(m.group(1))], s))
    js['bufferViews'] = nv
    while len(nb) % 4: nb.append(0)
    js['buffers'][0]['byteLength'] = len(nb)
    J = json.dumps(js, separators=(',', ':')).encode(); J += b' ' * ((4 - len(J) % 4) % 4)
    open(out, 'wb').write(b'glTF' + struct.pack('<II', 2, 12 + 8 + len(J) + 8 + len(nb)) + struct.pack('<I4s', len(J), b'JSON') + J + struct.pack('<I4s', len(nb), b'BIN\x00') + bytes(nb))
    return {'before_mb': round(len(d) / 1e6, 1), 'after_mb': round((28 + len(J) + len(nb)) / 1e6, 1)}
if __name__ == '__main__': print(json.dumps(main(sys.argv[1], sys.argv[2])))
