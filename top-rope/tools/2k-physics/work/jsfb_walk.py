#!/usr/bin/env python3
"""Recursive generic .jsfb walker (no schema).
Extends ~/workspace/2k26-extraction/jsfb_fields.py primitives with recursion:
follows uoffsets into nested tables / vectors / strings and infers scalar
vector element width (u8/u16/u32) by plausibility.
Usage:
  jsfb_walk.py <file.jsfb> deep <idx> [maxdepth]   - pretty-print one record
  jsfb_walk.py <file.jsfb> scan [max]              - one-line shape per record
  jsfb_walk.py <file.jsfb> json <out.json> [max]   - full recursive JSON dump
"""
import struct, sys, json

def u32(d, o): return struct.unpack_from('<I', d, o)[0]
def i32(d, o): return struct.unpack_from('<i', d, o)[0]
def f32(d, o): return struct.unpack_from('<f', d, o)[0]
def u16(d, o): return struct.unpack_from('<H', d, o)[0]

def read_vtable(d, tpos):
    if tpos < 4 or tpos >= len(d): return None
    so = i32(d, tpos)
    vt = tpos - so
    if vt < 0 or vt + 4 > len(d): return None
    vlen, olen = struct.unpack_from('<HH', d, vt)
    if vlen < 4 or vlen > 4096 or olen < 4 or olen > 65535: return None
    if (vlen - 4) % 2: return None
    nfields = (vlen - 4) // 2
    if vt + vlen > len(d): return None
    offs = struct.unpack_from(f'<{nfields}H', d, vt + 4) if nfields else ()
    if any(o >= olen and o != 0 for o in offs): return None
    return vlen, olen, list(offs)

def try_string(d, o):
    if o + 4 > len(d): return None
    n = u32(d, o)
    if n == 0 or n > 4096 or o + 4 + n > len(d): return None
    try:
        s = d[o+4:o+4+n].decode('utf-8')
    except UnicodeDecodeError:
        return None
    if all(32 <= ord(c) < 127 or c in '\t' for c in s):
        return s
    return None

def try_table_vec(d, tgt, cnt):
    """vector of table offsets? all entries must resolve to valid vtables."""
    if tgt + 4 + 4*cnt > len(d): return None
    out = []
    for i in range(cnt):
        epos = tgt + 4 + 4*i
        tp = epos + u32(d, epos)
        if read_vtable(d, tp) is None: return None
        out.append(tp)
    return out

def try_scalar_vec(d, tgt, cnt):
    """Try u32/u16/u8 scalar vectors; return (width, values) for the most
    plausible width. Heuristic: values must be < 2^31 and the vector's
    byte-span must end at or before a plausible object boundary (we just
    require in-bounds + sane values; prefer the widest that stays sane
    unless u16 values look like IDs and u32 values look like garbage)."""
    results = {}
    for width, fmt, maxv in ((4, '<I', 0x7FFFFFFF), (2, '<H', 0xFFFF), (1, '<B', 0xFF)):
        if tgt + 4 + width*cnt > len(d): continue
        vals = list(struct.unpack_from(f'<{cnt}{fmt[1]}', d, tgt + 4))
        if all(v <= maxv for v in vals):
            results[width] = vals
    if not results: return None
    # Prefer u32 if its values are all < 2^24 (ID-like); else u16 if u32 has
    # huge values but u16 values are small; else widest available.
    if 4 in results and all(v < 1 << 24 for v in results[4]):
        return (4, results[4])
    if 2 in results and all(v < 1 << 16 for v in results[2]):
        return (2, results[2])
    if 4 in results: return (4, results[4])
    if 2 in results: return (2, results[2])
    return (1, results[1])

def walk_value(d, fp, uv, depth, maxdepth):
    """Interpret the 4 bytes at fp (uoffset uv) as string/vector/table."""
    tgt = fp + uv
    if tgt < 0 or tgt >= len(d): return {"raw_u32": uv}
    # TABLE FIRST: a table's soffset reads as a small int and would otherwise
    # be misread as a vector count.
    vt = read_vtable(d, tgt)
    if vt is not None:
        if depth >= maxdepth: return {"table": True}
        return {"table": walk_table(d, tgt, depth+1, maxdepth)}
    s = try_string(d, tgt)
    if s is not None: return {"str": s}
    if tgt + 4 <= len(d):
        cnt = u32(d, tgt)
        if 0 < cnt <= 200000:
            tv = try_table_vec(d, tgt, cnt)
            if tv is not None:
                if depth >= maxdepth:
                    return {"table_vec": cnt}
                return {"table_vec": [walk_table(d, tp, depth+1, maxdepth) for tp in tv]}
            sv = try_scalar_vec(d, tgt, cnt)
            if sv is not None:
                w, vals = sv
                return {f"vec_u{w}": vals}
    return {"raw_u32": uv}

def walk_table(d, tpos, depth=0, maxdepth=4):
    vt = read_vtable(d, tpos)
    if vt is None: return {"ERR": f"bad vtable @{tpos}"}
    vlen, olen, offs = vt
    out = {"_shape": f"v{vlen}/o{olen}/n{len(offs)}", "_tpos": tpos}
    for fi, fo in enumerate(offs):
        if fo == 0: continue
        fp = tpos + fo
        if fp + 4 > len(d):
            out[f"f{fi}"] = {"ERR": "oob"}
            continue
        iv = i32(d, fp); uv = u32(d, fp); fv = f32(d, fp)
        # scalar candidates
        rec = {"i32": iv}
        if abs(fv) < 1e6 and fv == fv and abs(fv) > 1e-9:
            rec["f32"] = fv
        # offset interpretation (only plausible when target in-bounds)
        tgt = fp + uv
        if 0 <= tgt < len(d) and uv != 0 and uv < len(d):
            interp = walk_value(d, fp, uv, depth, maxdepth)
            if "raw_u32" not in interp:
                rec.update(interp)
        out[f"f{fi}"] = rec
    return out

def root_vec(d):
    root_off = u32(d, 0)
    fid = d[4:8].decode('latin1')
    vt, vlen, olen, offs = read_vtable(d, root_off), None, None, None
    v = read_vtable(d, root_off)
    vlen, olen, offs = v
    f0 = offs[0] if offs else 0
    vec_pos = root_off + f0
    vec = vec_pos + u32(d, vec_pos)
    count = u32(d, vec)
    return fid, vec, count

def main():
    fn, mode = sys.argv[1], sys.argv[2]
    d = open(fn, 'rb').read()
    fid, vec, count = root_vec(d)
    print(f"== {fn}: id={fid} root_vec_count={count}")
    if mode == "deep":
        idx = int(sys.argv[3]); md = int(sys.argv[4]) if len(sys.argv) > 4 else 4
        epos = vec + 4 + 4*idx
        tpos = epos + u32(d, epos)
        print(json.dumps(walk_table(d, tpos, 0, md), indent=1))
    elif mode == "scan":
        mx = int(sys.argv[3]) if len(sys.argv) > 3 else count
        for i in range(min(mx, count)):
            epos = vec + 4 + 4*i
            tpos = epos + u32(d, epos)
            v = read_vtable(d, tpos)
            print(f"[{i}] v{v[0]}/o{v[1]}/n{len(v[2])} tpos={tpos} offs={v[2]}")
    elif mode == "json":
        out = sys.argv[3]
        mx = int(sys.argv[4]) if len(sys.argv) > 4 else count
        md = int(sys.argv[5]) if len(sys.argv) > 5 else 4
        recs = []
        for i in range(min(mx, count)):
            epos = vec + 4 + 4*i
            tpos = epos + u32(d, epos)
            r = walk_table(d, tpos, 0, md)
            r["_i"] = i
            recs.append(r)
        with open(out, "w") as f:
            json.dump(recs, f)
        print(f"wrote {len(recs)} records -> {out}")

if __name__ == '__main__':
    main()
