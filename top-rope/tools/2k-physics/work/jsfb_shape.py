#!/usr/bin/env python3
"""Lightweight top-level field-shape analyzer for .jsfb record vectors.

Unlike jsfb_dump.py, this does NOT recurse into nested tables/vectors.
For each record it reports, per top-level field: kind (scalar value /
vector count / nested-table field count / string) and the value for scalars.
Output is a compact aggregate JSON: per-field value/count distributions.
This avoids the OOM that a full recursive dump hits on CAMMoveData (3.7MB)
and CharProfileTable (670KB) — their nested tables are deep and wide.
"""
import struct, sys, json, collections, os

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from jsfb_dump_fixed import u32, i32, u16, read_vtable, try_string

def field_shape(d, tpos, offs, olen, fi, fo):
    """Classify one top-level field WITHOUT recursing. Returns a compact tag.
    Offset-ness is checked FIRST (like jsfb_dump.read_field): a 4-byte field
    may be a uoffset to a string/vector/table, not a scalar."""
    fp = tpos + fo
    if fp + 4 > len(d):
        return ('oob', None)
    # scalar width from vtable gaps (same as jsfb_dump.scalar_value)
    nxt = [x for x in offs if x > fo] + [olen]
    sz = min(nxt) - fo
    # 4-byte (and 8-byte) fields: check for an offset target first.
    if sz in (4, 8):
        u = u32(d, fp)
        tgt = fp + u
        if 0 < u < len(d) and tgt < len(d):
            s = try_string(d, tgt)
            if s is not None:
                return ('str', s)
            cnt = u32(d, tgt)
            if 0 < cnt <= 100000 and tgt + 4 + 4 * cnt <= len(d) and u >= 4:
                try:
                    e0 = u32(d, tgt + 4)
                    read_vtable(d, tgt + 4 + e0)
                    return ('vec_table', cnt)
                except Exception:
                    pass
                return ('vec_scalar', cnt)
            try:
                _, _, _, tof = read_vtable(d, tgt)
                return ('table', len(tof))
            except Exception:
                pass
        # not an offset target: fall through to scalar
        if sz == 4:
            u = u32(d, fp)
            f = struct.unpack_from('<f', d, fp)[0]
            return ('i4', u, f)
        return ('i8', struct.unpack_from('<Q', d, fp)[0])
    if sz == 1:
        return ('i1', d[fp])
    if sz == 2:
        return ('i2', u16(d, fp))
    return ('raw', u32(d, fp) if fp + 4 <= len(d) else None)

def analyze(path, max_records=0):
    d = open(path, 'rb').read()
    root_off = u32(d, 0)
    fid = d[4:8].decode('latin1')
    _, _, _, offs = read_vtable(d, root_off)
    out = {'file': os.path.basename(path), 'size': len(d), 'file_id': fid}
    if not offs or not offs[0]:
        out['note'] = 'no root vector'
        out['root_table'] = {}
        _, _, _, roffs = read_vtable(d, root_off)
        for fi, fo in enumerate(roffs):
            if fo == 0:
                out['root_table'][f'f{fi}'] = None
            else:
                out['root_table'][f'f{fi}'] = field_shape(d, root_off, roffs, 0, fi, fo)
        return out
    vec_pos = root_off + offs[0]
    vec = vec_pos + u32(d, vec_pos)
    count = u32(d, vec)
    out['count'] = count
    n = count if not max_records else min(count, max_records)
    # per-field aggregate: kind counts + value distributions (scalars only)
    field_kind = collections.defaultdict(collections.Counter)
    field_vals = collections.defaultdict(collections.Counter)
    field_vec_counts = collections.defaultdict(collections.Counter)
    nfields_dist = collections.Counter()
    for i in range(n):
        epos = vec + 4 + 4 * i
        if epos + 4 > len(d):
            break
        tpos = epos + u32(d, epos)
        try:
            _, vlen, olen, roffs = read_vtable(d, tpos)
        except Exception:
            field_kind['__ERR__']['bad_vtable'] += 1
            continue
        nfields_dist[len(roffs)] += 1
        for fi, fo in enumerate(roffs):
            if fo == 0:
                field_kind[fi]['absent'] += 1
                continue
            tag = field_shape(d, tpos, roffs, olen, fi, fo)
            kind = tag[0]
            field_kind[fi][kind] += 1
            if kind in ('i1', 'i2'):
                field_vals[fi][tag[1]] += 1
            elif kind == 'i4':
                field_vals[fi][tag[1]] += 1  # int reading
            elif kind == 'i8':
                field_vals[fi][tag[1]] += 1
            elif kind in ('vec_table', 'vec_scalar', 'table'):
                field_vec_counts[fi][tag[1]] += 1
            elif kind == 'str':
                field_vals[fi][tag[1]] += 1
    out['nfields_dist'] = dict(nfields_dist)
    out['field_kind'] = {str(k): dict(v) for k, v in sorted(field_kind.items())}
    # keep only top values per field to stay compact
    out['field_values_top'] = {}
    for fi, c in field_vals.items():
        out['field_values_top'][str(fi)] = c.most_common(15)
    out['field_counts_top'] = {}
    for fi, c in field_vec_counts.items():
        out['field_counts_top'][str(fi)] = c.most_common(15)
    return out

if __name__ == '__main__':
    src = sys.argv[1]
    dst = sys.argv[2] if len(sys.argv) > 2 else None
    mx = int(sys.argv[3]) if len(sys.argv) > 3 else 0
    res = analyze(src, mx)
    s = json.dumps(res, indent=1)
    if dst:
        open(dst, 'w').write(s)
        print('wrote', dst, 'records:', res.get('count'))
    else:
        print(s)
