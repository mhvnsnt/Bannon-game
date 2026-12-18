#!/usr/bin/env python3
"""Two-level .jsfb record decoder: record fields + one level of nested tables.

Decodes a few records from a .jsfb record vector. For each top-level field:
scalars are read as values; vectors report count + first few scalar elements;
nested tables are decoded one level (their fields as scalars / counts only).
This stays small (no deep recursion) and is enough to pin nested-table
semantics (G11 f32/f35/f36/f54/f55, G12 CharProfile f1 attributes).
"""
import struct, sys, json, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from jsfb_dump_fixed import u32, i32, u16, read_vtable, try_string

def scalar_at(d, tpos, offs, olen, fo):
    nxt = [x for x in offs if x > fo] + [olen]
    sz = min(nxt) - fo
    fp = tpos + fo
    if sz == 1:
        return d[fp]
    if sz == 2:
        return u16(d, fp)
    if sz == 4:
        u = u32(d, fp)
        f = struct.unpack_from('<f', d, fp)[0]
        return {'i': u, 'f': round(f, 6)}
    if sz == 8:
        return u64(d, fp)
    return 'raw:' + d[fp:fp + sz].hex()

def u64(d, o):
    return struct.unpack_from('<Q', d, o)[0]

def decode_table_shallow(d, tpos, max_vec_elems=6):
    """Decode one table: fields as scalars / (count, sample) / nested-1-level."""
    _, vlen, olen, offs = read_vtable(d, tpos)
    rec = {}
    for fi, fo in enumerate(offs):
        if fo == 0:
            rec['f%d' % fi] = None
            continue
        fp = tpos + fo
        nxt = [x for x in offs if x > fo] + [olen]
        sz = min(nxt) - fo
        if sz in (1, 2, 4, 8):
            # scalar OR offset: try offset first for 4/8-byte fields
            if sz in (4, 8):
                u = u32(d, fp)
                tgt = fp + u
                if 0 < u < len(d) and tgt < len(d):
                    s = try_string(d, tgt)
                    if s is not None:
                        rec['f%d' % fi] = {'str': s}
                        continue
                    cnt = u32(d, tgt)
                    if 0 < cnt <= 100000 and tgt + 4 + 4 * cnt <= len(d):
                        try:
                            e0 = u32(d, tgt + 4)
                            read_vtable(d, tgt + 4 + e0)
                            # vector of tables: decode first element 1 level
                            elems = []
                            for k in range(min(cnt, 3)):
                                ep = tgt + 4 + 4 * k
                                tp = ep + u32(d, ep)
                                try:
                                    elems.append(decode_table_shallow(d, tp))
                                except Exception as e:
                                    elems.append({'_err': str(e)})
                            rec['f%d' % fi] = {'vec_table': cnt, 'sample': elems}
                            continue
                        except Exception:
                            pass
                        # vector of scalars: sample raw values
                        vals = []
                        for k in range(min(cnt, max_vec_elems)):
                            try:
                                vals.append(u32(d, tgt + 4 + 4 * k))
                            except Exception:
                                break
                        rec['f%d' % fi] = {'vec_u32': cnt, 'sample': vals,
                                            'hex': d[tgt + 4:tgt + 4 + 4 * min(cnt, 8)].hex()}
                        continue
                    try:
                        _, _, _, tof = read_vtable(d, tgt)
                        rec['f%d' % fi] = {'table': decode_table_shallow(d, tgt)}
                        continue
                    except Exception:
                        pass
            rec['f%d' % fi] = scalar_at(d, tpos, offs, olen, fo)
        else:
            rec['f%d' % fi] = 'raw_sz%d:%s' % (sz, d[fp:fp + sz].hex())
    return rec

def main():
    path, idxs = sys.argv[1], [int(x) for x in sys.argv[2].split(',')]
    only = sys.argv[3] if len(sys.argv) > 3 else None
    d = open(path, 'rb').read()
    root_off = u32(d, 0)
    _, _, _, offs = read_vtable(d, root_off)
    vec_pos = root_off + offs[0]
    vec = vec_pos + u32(d, vec_pos)
    count = u32(d, vec)
    out = {'file': os.path.basename(path), 'count': count, 'records': []}
    for i in idxs:
        epos = vec + 4 + 4 * i
        tpos = epos + u32(d, epos)
        rec = decode_table_shallow(d, tpos)
        if only:
            keep = set(only.split(','))
            rec = {k: v for k, v in rec.items() if k in keep or k == '_index'}
        rec['_index'] = i
        out['records'].append(rec)
    print(json.dumps(out, indent=1))

if __name__ == '__main__':
    main()
