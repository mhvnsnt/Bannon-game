#!/usr/bin/env python3
"""Dump every INDX item of a 2K26 TAG0 .hkt: type name, count, member names (TBOD where recovered),
raw f32 view of its bytes. Reuses hkt_extract.py's section/type/item readers."""
import sys, json, struct, importlib.util
spec = importlib.util.spec_from_file_location('hx', sys.argv[1]); hx = importlib.util.module_from_spec(spec); spec.loader.exec_module(hx)
path = sys.argv[2]
d = open(path,'rb').read(); secs = hx.find_sections(d)
data = d[secs['DATA'][0]:secs['DATA'][0]+secs['DATA'][1]]
tn, fn, tbod = hx.read_type_tables(d, *secs['TYPE'])
tb = hx.parse_tbodies(tbod, len(tn)+1, len(fn))
items = hx.parse_items(d, *secs['INDX'])
out=[]
for idx,(ti,off,cnt,isptr) in enumerate(items,1):
    name = tn.get(ti,'?')
    flags,sz,mem = tb.get(ti,(None,None,[]))
    rec={'item':idx,'type':name,'type_index':ti,'offset':off,'count':cnt,'size':sz,
         'members':[(fn[m[0]] if m[0]<len(fn) else m[0], m[2], tn.get(m[3],'?')) for m in mem]}
    if sz and cnt and sz*cnt<=4096:
        raw=data[off:off+sz*cnt]
        rec['f32']=[round(x,5) for x in struct.unpack_from('<%df'%(len(raw)//4),raw)]
    elif name in ('char',) and cnt:
        rec['str']=data[off:off+cnt].split(b'\0')[0].decode('latin1')
    out.append(rec)
json.dump(out, open(sys.argv[3],'w'), indent=1) if len(sys.argv)>3 else None
for r in out:
    s=r.get('str') or ''
    print(r['item'], r['type'], 'x%d'%r['count'], 'sz',r['size'], s, ('mem:'+','.join('%s@%s:%s'%m for m in r['members'][:12])) if r['members'] else '')
