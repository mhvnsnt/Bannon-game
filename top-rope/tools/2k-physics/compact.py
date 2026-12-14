#!/usr/bin/env python3
"""Compact view of a jsfb_dump_fixed JSON: one line per scalar (path, int, float).
RAW fields (the dumper could not size them) are re-read as little-endian f32 words,
which is what they turned out to be in the 2K damage and ragdoll tables."""
import json, sys, math, struct
def plaus(f):
    return f is not None and (f==0 or (1e-4<abs(f)<1e6)) and not math.isnan(f)
def walk(n, p, out):
    if n is None: return
    if isinstance(n, dict):
        if 'str' in n: out.append((p,'STR',n['str'])); return
        if 'i' in n:
            f=n.get('f'); out.append((p, n['i'], round(f,6) if plaus(f) else None)); return
        if 'table' in n: walk(n['table'], p, out); return
        if 'vec' in n:
            for i,e in enumerate(n['vec']): walk(e, f'{p}[{i}]', out)
            return
        if 'vec_scalars' in n:
            v=n['vec_scalars']; hx=bytes.fromhex(v['hex'])
            fl=[round(x,5) for x in struct.unpack('<%df'%(len(hx)//4),hx[:len(hx)//4*4])]
            out.append((p,'VEC',v['count'],'f32:'+','.join(str(x) for x in fl[:32]))); return
        if 'raw' in n:
            try: hx=bytes.fromhex(n['raw'])
            except ValueError: out.append((p,'RAW',str(n['raw'])[:64])); return
            w=[struct.unpack('<f',hx[i:i+4])[0] for i in range(0,len(hx)-3,4)]
            out.append((p,'RAW',n['raw'][:64],'f32:'+','.join(str(round(x,5)) for x in w if plaus(x)))); return
        for k,v in n.items():
            if k in ('file','size','file_id','records_count'): continue
            walk(v, f'{p}.{k}' if p else k, out)
    elif isinstance(n, list):
        for i,e in enumerate(n): walk(e, f'{p}[{i}]', out)
d=json.load(open(sys.argv[1])); out=[]; walk(d,'',out)
for o in out: print(*o, sep='\t')
