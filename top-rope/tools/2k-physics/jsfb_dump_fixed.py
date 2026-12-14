#!/usr/bin/env python3
"""Recursive FlatBuffers dumper for WWE 2K26 .jsfb files (no schema).

Based on the proven moveset-lane walker (jsfb_walk.py) + the CAW lane's
decode_jtables.py classify_field, extended to RECURSE into nested tables
and vectors-of-tables (the jtable decoder only reported their counts).

.jsfb = FlatBuffers: u32 root offset, 4-byte file id, root table holding
a vector of record tables (most files) or a single record table.

Field values in output JSON:
  null                    field absent (vtable offset 0)
  {"str": "..."}          length-prefixed printable string (NUL-terminated)
  {"i": <int>}            scalar, width from vtable gaps (1/2/4/8 bytes)
  {"i": <int>, "f": <float>}  4-byte scalar: int AND float readings
                              (params tables need floats; id tables need ints)
  {"table": {...}}        nested table (recursed, depth-capped)
  {"vec": [ ... ]}        vector of tables (recursed) — elements are tables
  {"vec_scalars": {...}}  vector of scalars: {count, u32:[...], hex}
                          (element width unknowable without a schema;
                          u32 list + raw hex lets the reader re-slice)
  {"raw": "<hex>"}        unclassifiable field (oob / bad vtable)

Usage:
  jsfb_dump.py survey <dir> [out.json]   structural survey of every .jsfb
  jsfb_dump.py dump <file.jsfb> [out.json] [--max-records N] [--depth N]
  jsfb_dump.py dumpdir <dir> <outdir> [--only a,b,c]  recursive dump set
"""
import struct, sys, json, collections, os, glob

def u32(d, o): return struct.unpack_from('<I', d, o)[0]
def i32(d, o): return struct.unpack_from('<i', d, o)[0]
def u16(d, o): return struct.unpack_from('<H', d, o)[0]
def u64(d, o): return struct.unpack_from('<Q', d, o)[0]

def read_vtable(d, tpos):
    if tpos + 4 > len(d):
        raise ValueError('tpos oob')
    so = i32(d, tpos)
    vt = tpos - so
    if vt < 0 or vt + 4 > len(d):
        raise ValueError('vtable oob')
    vlen, olen = struct.unpack_from('<HH', d, vt)
    if vlen < 4 or vlen > 4096 or (vlen % 2) or olen < 4 or olen > 65535:
        raise ValueError('vtable implausible')
    nfields = (vlen - 4) // 2
    offs = struct.unpack_from(f'<{nfields}H', d, vt + 4) if nfields else ()
    return vt, vlen, olen, list(offs)

def try_string(d, o):
    if o + 4 > len(d):
        return None
    n = u32(d, o)
    if n == 0 or n > 4096 or o + 4 + n >= len(d):
        return None
    try:
        s = d[o+4:o+4+n].decode('utf-8')
    except UnicodeDecodeError:
        return None
    if all(32 <= ord(c) < 127 or c in '\t\r\n' for c in s) and d[o+4+n] == 0:
        return s
    return None

def scalar_value(d, tpos, offs, olen, fi, fo):
    """Scalar with width from vtable gaps (moveset-lane scalar_at)."""
    nxt = [x for x in offs if x > fo] + [olen]
    sz = min(nxt) - fo
    fp = tpos + fo
    if sz == 1:
        return {'i': d[fp]}
    if sz == 2:
        return {'i': u16(d, fp)}
    if sz == 4:
        u = u32(d, fp)
        f = struct.unpack_from('<f', d, fp)[0]
        return {'i': u, 'f': f}
    if sz == 8:
        return {'i': u64(d, fp)}
    return {'raw': d[fp:fp+sz].hex()}

def read_table(d, tpos, depth, max_depth):
    _, vlen, olen, offs = read_vtable(d, tpos)
    rec = {}
    for fi, fo in enumerate(offs):
        if fo == 0:
            rec[f'f{fi}'] = None
            continue
        rec[f'f{fi}'] = read_field(d, tpos, offs, olen, fi, fo, depth, max_depth)
    return rec

def read_field(d, tpos, offs, olen, fi, fo, depth, max_depth, recurse=True):
    fp = tpos + fo
    if fp + 4 > len(d):
        return {'raw': 'oob'}
    u = u32(d, fp)
    tgt = fp + u
    # Plausible forward uoffset? Try string / vector / table, in that order.
    # (Classification always runs; recursion is gated by `recurse`/depth.)
    if 0 < u < len(d) and tgt < len(d):
        s = try_string(d, tgt)
        if s is not None:
            return {'str': s}
        cnt = u32(d, tgt)
        if 0 < cnt <= 100000 and tgt + 4 + 4*cnt <= len(d) and u >= 4:
            # vector of tables? first element must resolve to a sane vtable
            try:
                e0 = u32(d, tgt+4)
                tp0 = tgt + 4 + e0
                read_vtable(d, tp0)
                # verify a second element too when present
                ok = True
                if cnt > 1:
                    e1 = u32(d, tgt+8)
                    read_vtable(d, tgt + 8 + e1)
                if ok:
                    if not recurse or depth >= max_depth:
                        return {'vec': {'count': cnt}}
                    elems = []
                    for k in range(cnt):
                        ep = tgt + 4 + 4*k
                        tp = ep + u32(d, ep)
                        try:
                            elems.append(read_table(d, tp, depth+1, max_depth))
                        except Exception as e:
                            elems.append({'raw': f'vec-table-err:{e}'})
                    return {'vec': elems}
            except Exception:
                pass
            # vector of scalars: emit u32 list + hex (reader re-slices)
            raw = d[tgt+4:tgt+4+4*cnt]
            vals = [u32(d, tgt+4+4*k) for k in range(cnt)]
            return {'vec_scalars': {'count': cnt, 'u32': vals,
                                    'hex': raw.hex()[:512]}}
        # single nested table?
        try:
            _, _, _, tof = read_vtable(d, tgt)
            if not recurse or depth >= max_depth:
                return {'table': {'nfields': len(tof)}}
            return {'table': read_table(d, tgt, depth+1, max_depth)}
        except Exception:
            pass
    return scalar_value(d, tpos, offs, olen, fi, fo)

def root_info(d):
    root_off = u32(d, 0)
    fid = d[4:8].decode('latin1')
    _, _, _, offs = read_vtable(d, root_off)
    return root_off, fid, offs

def root_vector(d, root_off, offs):
    """Return (count, vec_pos) if field 0 of the root table is a valid
    vector of tables, else None.  This is the fix for the CAMoveSet_Blocker
    crash: field 0 there is a scalar hash (0xB562C45A), not a uoffset, so the
    old code computed vec = 16 + 3043148890 and read out of bounds.
    Validation mirrors read_field's vector check."""
    if not offs or not offs[0]:
        return None
    vec_pos = root_off + offs[0]
    if vec_pos + 4 > len(d):
        return None
    u = u32(d, vec_pos)
    vec = vec_pos + u
    if vec + 4 > len(d):
        return None
    count = u32(d, vec)
    if not (0 < count <= 100000) or vec + 4 + 4 * count > len(d):
        return None
    try:
        e0 = u32(d, vec + 4)
        read_vtable(d, vec + 4 + e0)
        if count > 1:
            e1 = u32(d, vec + 8)
            read_vtable(d, vec + 8 + e1)
    except Exception:
        return None
    return count, vec

def dump_file(fn, max_records=0, max_depth=5):
    d = open(fn, 'rb').read()
    root_off, fid, offs = root_info(d)
    out = {'file': os.path.basename(fn), 'size': len(d), 'file_id': fid}
    rv = root_vector(d, root_off, offs)
    if rv is None:
        # no root vector: dump the root table itself
        out['root_table'] = read_table(d, root_off, 0, max_depth)
        out['note'] = 'field 0 is not a vector of tables; root table dumped directly'
        return out
    count, vec = rv
    out['count'] = count
    recs = []
    n = count if not max_records else min(count, max_records)
    for i in range(n):
        epos = vec + 4 + 4*i
        tpos = epos + u32(d, epos)
        try:
            rec = read_table(d, tpos, 0, max_depth)
        except Exception as e:
            rec = {'_error': str(e)}
        rec['_index'] = i
        recs.append(rec)
    out['records'] = recs
    out['truncated'] = (n < count)
    return out

def survey_file(fn):
    """Structural survey (decode_jtables.py survey, reused logic)."""
    d = open(fn, 'rb').read()
    root_off, fid, offs = root_info(d)
    out = {'file': os.path.basename(fn), 'size': len(d), 'file_id': fid}
    rv = root_vector(d, root_off, offs)
    if rv is None:
        out['note'] = 'no root vector (single root table?)'
        try:
            rt = read_table(d, root_off, 0, 3)
            out['root_table_fields'] = list(rt.keys())
            out['root_table_sample'] = rt
        except Exception as e:
            out['error'] = str(e)
        return out
    count, vec = rv
    out['count'] = count
    shapes = collections.Counter()
    field_kinds = collections.defaultdict(collections.Counter)
    str_samples = collections.defaultdict(list)
    str_distinct = collections.defaultdict(set)
    for i in range(count):
        epos = vec + 4 + 4*i
        if epos + 4 > len(d):
            break
        tpos = epos + u32(d, epos)
        try:
            _, vlen, olen, roffs = read_vtable(d, tpos)
        except Exception:
            shapes[('ERR',)] += 1
            continue
        shapes[(vlen, olen, len(roffs))] += 1
        for fi, fo in enumerate(roffs):
            if fo == 0:
                field_kinds[fi]['absent'] += 1
                continue
            v = read_field(d, tpos, roffs, olen, fi, fo, 0, 0, recurse=False)
            # classify only (no recursion)
            if isinstance(v, dict) and 'str' in v:
                k = 'str'
                str_distinct[fi].add(v['str'])
                if len(str_samples[fi]) < 6:
                    str_samples[fi].append(v['str'])
            elif isinstance(v, dict) and 'vec' in v:
                k = 'vec_table'
            elif isinstance(v, dict) and 'table' in v:
                k = 'table'
            elif isinstance(v, dict) and 'vec_scalars' in v:
                k = 'vec_scalar'
            elif isinstance(v, dict) and 'raw' in v:
                k = 'raw'
            else:
                k = 'scalar'
            field_kinds[fi][k] += 1
    out['table_shapes'] = {f"vlen={k[0]},olen={k[1]},nfields={k[2]}": v
                           for k, v in shapes.most_common(10)
                           if k[0] != 'ERR'}
    fields = {}
    for fi in sorted(field_kinds):
        f = {'kinds': dict(field_kinds[fi])}
        if str_samples.get(fi):
            f['string_samples'] = str_samples[fi]
            f['distinct_strings'] = len(str_distinct[fi])
        fields[f'f{fi}'] = f
    out['fields'] = fields
    best, bestn = None, -1
    for fi, vals in str_distinct.items():
        if len(vals) > bestn:
            best, bestn = fi, len(vals)
    if best is not None:
        out['heuristic_name_field'] = f'f{best} ({bestn} distinct strings)'
    return out

if __name__ == '__main__':
    if len(sys.argv) < 3:
        print(__doc__)
        sys.exit(2)
    mode = sys.argv[1]
    if mode == 'survey':
        srcdir = sys.argv[2]
        outfn = sys.argv[3] if len(sys.argv) > 3 else None
        files = sorted(glob.glob(os.path.join(srcdir, '**', '*.jsfb'), recursive=True))
        results = {}
        for fn in files:
            try:
                r = survey_file(fn)
            except Exception as e:
                r = {'file': os.path.basename(fn), 'error': str(e)}
            key = os.path.relpath(fn, srcdir)
            results[key] = r
            print(f"{key}: size={r.get('size')} id={r.get('file_id')} "
                  f"records={r.get('count')} {r.get('heuristic_name_field','')} "
                  f"{r.get('note','')} {r.get('error','')}")
        if outfn:
            json.dump(results, open(outfn, 'w'), indent=1)
            print(f"wrote {outfn} ({len(results)} files)")
    elif mode == 'dump':
        fn = sys.argv[2]
        outfn = sys.argv[3] if len(sys.argv) > 3 and not sys.argv[3].startswith('--') else None
        mx = 0
        depth = 5
        root_only = False
        for a in sys.argv[3:]:
            if a.startswith('--max-records='):
                mx = int(a.split('=', 1)[1])
            if a.startswith('--depth='):
                depth = int(a.split('=', 1)[1])
            if a == '--root':
                root_only = True
        if root_only:
            d = open(fn, 'rb').read()
            root_off, fid, offs = root_info(d)
            dump = {'file': os.path.basename(fn), 'size': len(d), 'file_id': fid,
                    'root_table': read_table(d, root_off, 0, depth)}
            print(f"{fn}: root table, {len(offs)} fields, file_id={fid}")
        else:
            dump = dump_file(fn, mx, depth)
            print(f"{fn}: {dump.get('count')} records, file_id={dump.get('file_id')}")
        if outfn:
            json.dump(dump, open(outfn, 'w'), indent=1)
            print(f"wrote {outfn}")
        else:
            print(json.dumps(dump, indent=1)[:4000])
    elif mode == 'dumpdir':
        srcdir, outdir = sys.argv[2], sys.argv[3]
        only = None
        for a in sys.argv[4:]:
            if a.startswith('--only='):
                only = set(a.split('=', 1)[1].split(','))
        os.makedirs(outdir, exist_ok=True)
        files = sorted(glob.glob(os.path.join(srcdir, '**', '*.jsfb'), recursive=True))
        for fn in files:
            rel = os.path.relpath(fn, srcdir)
            if only and rel not in only:
                continue
            outp = os.path.join(outdir, rel + '.dump.json')
            os.makedirs(os.path.dirname(outp), exist_ok=True)
            try:
                dump = dump_file(fn)
            except Exception as e:
                dump = {'file': os.path.basename(fn), 'error': str(e)}
            json.dump(dump, open(outp, 'w'), indent=1)
            print(f"{rel}: {dump.get('count')} records -> {outp}")
    else:
        print(f"unknown mode: {mode}")
        sys.exit(2)
