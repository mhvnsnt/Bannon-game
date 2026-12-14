#!/usr/bin/env python3
"""Extract numeric physics constants from WWE 2K26 Havok .hkt tagfiles (SDK 20250100).

Reads the tagfile structure the files themselves declare (TST1/TNA1/FST1 type
and field tables, INDX/ITEM object table, DATA section) plus the TBOD type
bodies recovered with a resync parser.  The hknpMaterial member table is the
DATA-verified layout (see REPORT notes): the 2025.1 member records for the
first/last members ('name', 'userData') carry DeclFlags 0xA0 and do not fit
the 2016/2018 (name, flags, offset, type) record shape, so that table is
pinned from the decoded values (weldingTolerance 0.05, maxContactImpulse
FLT_MAX, fraction 1.0 are textbook Havok defaults at the predicted offsets).

Usage: python3 hkt_extract.py [hkt_dir] [out_json]
"""
import glob
import json
import os
import struct
import sys

# ---------------------------------------------------------------- packed ints
# havok-formats Cursor::packed scheme (verified against the files):
# 0x00-0x7F 1 byte, 0x80-0xBF 2, 0xC0-0xDF 3, 0xE0-0xE7 4, 0xE8-0xEF 5,
# 0xF0-0xF7 8, 0xF8 6, 0xF9 9, 0xFA-0xFF reserved.
def packed(b, i):
    if i >= len(b):
        return None, i
    b0 = b[i]
    i += 1
    if b0 <= 0x7F:
        return b0, i
    if b0 <= 0xBF:
        if i >= len(b):
            return None, i
        return ((b0 & 0x3F) << 8) | b[i], i + 1
    if b0 <= 0xDF:
        if i + 1 >= len(b):
            return None, i
        return ((b0 & 0x1F) << 16) | (b[i] << 8) | b[i + 1], i + 2
    if b0 <= 0xE7:
        if i + 2 >= len(b):
            return None, i
        return ((b0 & 0x0F) << 24) | (b[i] << 16) | (b[i + 1] << 8) | b[i + 2], i + 3
    if b0 <= 0xEF:
        if i + 3 >= len(b):
            return None, i
        return ((b0 & 0x07) << 32) | (b[i] << 24) | (b[i + 1] << 16) | (b[i + 2] << 8) | b[i + 3], i + 4
    if b0 <= 0xF7:
        if i + 6 >= len(b):
            return None, i
        return ((b0 & 0x07) << 56) | int.from_bytes(b[i:i + 7], 'big'), i + 7
    if b0 == 0xF8:
        if i + 5 >= len(b):
            return None, i
        return int.from_bytes(b[i:i + 6], 'big'), i + 6
    if b0 == 0xF9:
        if i + 7 >= len(b):
            return None, i
        return int.from_bytes(b[i:i + 8], 'big'), i + 8
    return None, i


# ---------------------------------------------------------------- sections
def read_section_header(d, pos):
    """A section is [u32 BE raw_size][4-byte name][payload];
    payload size = (raw & 0x3FFFFFFF) - 8.  Returns
    (name, payload_size, content_start) or None."""
    if pos + 8 > len(d):
        return None
    raw = struct.unpack_from('>I', d, pos)[0]
    size = (raw & 0x3FFFFFFF) - 8
    name = d[pos + 4:pos + 8].decode('ascii', 'replace')
    return name, size, pos + 8


def find_sections(d):
    """Walk the top-level TAG0 sections. Returns dict name -> (offset, size)."""
    out = {}
    total = struct.unpack_from('>I', d, 0)[0]
    assert d[4:8] == b'TAG0', 'not a TAG0 tagfile'
    pos = 8
    while pos + 8 <= len(d):
        h = read_section_header(d, pos)
        if h is None:
            break
        name, size, start = h
        out[name] = (start, size)
        pos = start + size
    return out


def read_type_tables(d, type_off, type_size):
    """Parse TYPE section: TPTR/TST1/TNA1/FST1/TBDY/THSH/TPAD.
    Returns (type_names dict, field_names list, tbod bytes)."""
    end = type_off + type_size
    pos = type_off
    type_names = {}
    field_names = []
    tbod = b''
    while pos + 8 <= end:
        name, size, start = read_section_header(d, pos)
        if name in ('TST1', 'TSTR'):
            raw = d[start:start + size]
            type_strings = [s.decode('ascii', 'replace') for s in raw.split(b'\x00')]
        elif name == 'TNA1':
            n, p = packed(d, start)
            for ti in range(1, n):
                ni, p = packed(d, p)
                type_names[ti] = type_strings[ni]
                tc, p = packed(d, p)
                for _ in range(tc):
                    packed(d, p)
                    _, p = packed(d, p)
                    _, p = packed(d, p)
        elif name in ('FST1', 'FSTR'):
            raw = d[start:start + size]
            field_names = [s.decode('ascii', 'replace') for s in raw.split(b'\x00')]
        elif name == 'TBDY':
            tbod = d[start:start + size]
        pos = start + size
    return type_names, field_names, tbod


def parse_tbodies(tbod, ntypes, nfields):
    """Parse TBOD entries sequentially with resync: on a failed entry,
    advance one byte and retry.  A member record is (name, flags, offset,
    type), all packed ints; an entry validates only if every member has a
    known name/type, a non-zero type, an offset inside the class size, and
    non-decreasing offsets.  Returns {type_index: (flags, size, members)}."""
    def parse_entry(i):
        try:
            ti, i = packed(tbod, i)
            if ti is None or ti < 1 or ti >= ntypes:
                return None
            parent, i = packed(tbod, i)
            if parent is None or parent >= ntypes:
                return None
            flags, i = packed(tbod, i)
            if flags is None or flags > 0x7F:
                return None
            if flags & 0x01:
                sub, i = packed(tbod, i)
                if sub is None:
                    return None
                if flags & 0x02 and (sub & 0xF) >= 6:
                    ptr, i = packed(tbod, i)
                    if ptr is None or ptr >= ntypes:
                        return None
            if flags & 0x04:
                ver, i = packed(tbod, i)
                if ver is None or ver > 20:
                    return None
            sz = None
            if flags & 0x08:
                sz, i = packed(tbod, i)
                al, i = packed(tbod, i)
                if sz is None or al is None or sz > 100000 or al > 64:
                    return None
            if flags & 0x10:
                av, i = packed(tbod, i)
                if av is None:
                    return None
            members = []
            if flags & 0x20:
                counts, i = packed(tbod, i)
                if counts is None:
                    return None
                n = counts & 0xFFFF
                if n > 100:
                    return None
                for _ in range(n):
                    nm, i = packed(tbod, i)
                    fl, i = packed(tbod, i)
                    off, i = packed(tbod, i)
                    ty, i = packed(tbod, i)
                    if nm is None or fl is None or off is None or ty is None:
                        return None
                    if nm >= nfields or ty >= ntypes or ty == 0:
                        return None
                    if sz is not None and off >= sz:
                        return None
                    members.append((nm, fl, off, ty))
                offs = [m[2] for m in members]
                if offs != sorted(offs):
                    return None
            if flags & 0x40:
                cnt, i = packed(tbod, i)
                if cnt is None or cnt > 100:
                    return None
                for _ in range(cnt):
                    a, i = packed(tbod, i)
                    f, i = packed(tbod, i)
                    if a is None or f is None or a >= ntypes:
                        return None
            return (i, ti, flags, sz, members)
        except (IndexError, TypeError):
            return None

    entries = {}
    p = 0
    while p < len(tbod):
        r = parse_entry(p)
        if r is None:
            p += 1
            continue
        end, ti, flags, sz, members = r
        if ti not in entries:
            entries[ti] = (flags, sz, members)
        p = end
    return entries


def parse_items(d, indx_off, indx_size):
    """INDX/ITEM: 12 null bytes, then fixed 12-byte records
    (u32 type|0x10000000 ptr / 0x20000000 non-ptr, u32 data offset,
    u32 count).  Returns [(type_index, offset, count, is_ptr)]."""
    end = indx_off + indx_size
    pos = indx_off
    items = []
    while pos + 8 <= end:
        name, size, start = read_section_header(d, pos)
        if name == 'ITEM':
            raw = d[start:start + size]
            for i in range(12, len(raw) - 11, 12):
                fl, off, cnt = struct.unpack_from('<III', raw, i)
                items.append((fl & 0xFFFFFF, off, cnt, bool(fl & 0x10000000)))
        pos = start + size
    return items


# ---------------------------------------------------------------- value reads
def half(b, off):
    return struct.unpack_from('<e', b, off)[0]


def f32(b, off):
    return struct.unpack_from('<f', b, off)[0]


def u32(b, off):
    return struct.unpack_from('<I', b, off)[0]


def u64(b, off):
    return struct.unpack_from('<Q', b, off)[0]


def u8(b, off):
    return b[off]


# hknpMaterial member layout, DATA-verified (offsets in bytes, types):
# name @0 hkStringPtr, surfaceVelocity @8 hkRefPtr, isExclusive @16 hkUint32,
# flags @20 hknpCollisionFlags, triggerType @24 hkEnum(u8), triggerManifoldTolerance @25 hkUFloat8,
# dynamicFriction @26 hkHalf16, staticFriction @28 hkHalf16, restitution @30 hkHalf16,
# frictionCombinePolicy @32 hkEnum(u8), restitutionCombinePolicy @33 hkEnum(u8),
# weldingTolerance @36 hkReal, maxContactImpulse @40 hkReal,
# fractionOfClippedImpulseToApply @44 hkReal, massChangerCategory @48 hkEnum(u8),
# massChangerHeavyObjectFactor @50 hkHalf16, softContactForceFactor @52 hkHalf16,
# softContactDampFactor @54 hkHalf16, softContactSeparationVelocity @56 hkUFloat8,
# disablingCollisionsBetweenCvxCvxDynamicObjectsDistance @58 hkHalf16, userData @72 hkUlong.
def read_material(b, off):
    return {
        'name_item': u64(b, off + 0),
        'surfaceVelocity_item': u64(b, off + 8),
        'isExclusive': u32(b, off + 16),
        'flags': u32(b, off + 20),
        'triggerType': u8(b, off + 24),
        'triggerManifoldTolerance': u8(b, off + 25) / 255.0,
        'dynamicFriction': half(b, off + 26),
        'staticFriction': half(b, off + 28),
        'restitution': half(b, off + 30),
        'frictionCombinePolicy': u8(b, off + 32),
        'restitutionCombinePolicy': u8(b, off + 33),
        'weldingTolerance': f32(b, off + 36),
        'maxContactImpulse': f32(b, off + 40),
        'fractionOfClippedImpulseToApply': f32(b, off + 44),
        'massChangerCategory': u8(b, off + 48),
        'massChangerHeavyObjectFactor': half(b, off + 50),
        'softContactForceFactor': half(b, off + 52),
        'softContactDampFactor': half(b, off + 54),
        'softContactSeparationVelocity': u8(b, off + 56) / 255.0,
        'disablingCollisionsDistance': half(b, off + 58),
        'userData': u64(b, off + 72),
    }


# hknpMotionProperties (type 112), TBOD-verified member table:
# maxLinearSpeed @0 hkHalf16, maxAngularSpeed @2 hkHalf16,
# linearDamping @4 hkHalf16, angularDamping @6 hkHalf16,
# gravityFactor @8 hkHalf16, stabilizationSqrt @10 hkUint8,
# sharedMotionPropertiesId @11 u8, motionFlags @12 hknpCollisionFlags(u32).
def read_motion_properties(b, off):
    return {
        'maxLinearSpeed': half(b, off + 0),
        'maxAngularSpeed': half(b, off + 2),
        'linearDamping': half(b, off + 4),
        'angularDamping': half(b, off + 6),
        'gravityFactor': half(b, off + 8),
        'stabilizationSqrt': u8(b, off + 10),
        'sharedMotionPropertiesId': u8(b, off + 11),
        'motionFlags': u32(b, off + 12),
    }


# hknpSharedMotionProperties (type 66): isExclusive @0 u32, timeFactor @4 f32,
# deactivationSettings @8 (nested), fullCastSettings @32 (nested).
# Nested settings are read as raw f32 runs; named fields per FST1.
def read_shared_motion_properties(b, off):
    return {
        'isExclusive': u32(b, off + 0),
        'timeFactor': f32(b, off + 4),
        'deactivation_f32': [f32(b, off + 8 + 4 * i) for i in range(6)],
        'fullCast_f32': [f32(b, off + 32 + 4 * i) for i in range(10)],
    }


# ---------------------------------------------------------------- per-file
def extract(path):
    d = open(path, 'rb').read()
    secs = find_sections(d)
    if 'DATA' not in secs or 'TYPE' not in secs or 'INDX' not in secs:
        return {'file': path, 'error': 'missing sections: %s' % sorted(secs)}
    data_off, data_size = secs['DATA']
    data = d[data_off:data_off + data_size]
    sdk_off, sdk_size = secs.get('SDKV', (16, 8))
    sdk = d[sdk_off:sdk_off + sdk_size].decode('ascii', 'replace')
    type_names, field_names, tbod = read_type_tables(d, *secs['TYPE'])
    tbodies = parse_tbodies(tbod, len(type_names) + 1, len(field_names))
    items = parse_items(d, *secs['INDX'])
    by_type = {}
    for (ti, off, cnt, isptr) in items:
        by_type.setdefault(ti, []).append({'offset': off, 'count': cnt, 'is_ptr': isptr})
    # type indices by name
    name_to_idx = {v: k for k, v in type_names.items()}

    out = {
        'file': path,
        'size': len(d),
        'sdk': sdk,
        'num_types': len(type_names),
        'num_items': len(items),
        'tbod_recovered': len(tbodies),
        'materials': [],
        'motion_properties': [],
        'shared_motion_properties': [],
        'mass_properties_raw': [],
        'body_cinfo_floats': [],
        'has_world_cinfo': 'hknpRefWorldCinfo' in name_to_idx and
                           name_to_idx['hknpRefWorldCinfo'] in by_type,
    }
    mi = name_to_idx.get('hknpMaterial')
    if mi is not None:
        for it in by_type.get(mi, []):
            for k in range(it['count']):
                out['materials'].append(read_material(data, it['offset'] + 80 * k))
    mp = name_to_idx.get('hknpMotionProperties')
    if mp is not None:
        for it in by_type.get(mp, []):
            for k in range(it['count']):
                out['motion_properties'].append(
                    read_motion_properties(data, it['offset'] + 16 * k))
    smp = name_to_idx.get('hknpSharedMotionProperties')
    if smp is not None:
        for it in by_type.get(smp, []):
            for k in range(it['count']):
                out['shared_motion_properties'].append(
                    read_shared_motion_properties(data, it['offset'] + 72 * k))
    msp = name_to_idx.get('hknpShapeMassProperties')
    if msp is not None:
        for it in by_type.get(msp, []):
            for k in range(it['count']):
                o = it['offset'] + 64 * k
                # Mass is the f32 at +56 inside the 64-byte compressed struct
                # (verified: equals the body cinfo's mass for every dynamic body).
                out['mass_properties_raw'].append({
                    'raw_hex': data[o:o + 64].hex(),
                    'mass_kg': f32(data, o + 56),
                })
    # ExtendedBodyCinfo (224 bytes): body mass is the f32 at +128 (0 = static);
    # an inline hknpMotionProperties block (16 bytes) sits at +152 — its 5th
    # half-float (+160) is gravityFactor.  attachedBody is -1 at +208.
    ebc = name_to_idx.get('hknpPhysicsSystemData::ExtendedBodyCinfo')
    if ebc is not None:
        for it in by_type.get(ebc, []):
            for k in range(it['count']):
                o = it['offset'] + 224 * k
                out['body_cinfo_floats'].append({
                    'mass_kg': f32(data, o + 128),
                    'f32_148': f32(data, o + 148),
                    'f32_92': f32(data, o + 92),
                    'attachedBody': struct.unpack_from('<i', data, o + 208)[0],
                    'motionProperties': {
                        'maxLinearSpeed': half(data, o + 152),
                        'maxAngularSpeed': half(data, o + 154),
                        'linearDamping': half(data, o + 156),
                        'angularDamping': half(data, o + 158),
                        'gravityFactor': half(data, o + 160),
                        'stabilizationSqrt': data[o + 162],
                        'sharedMotionPropertiesId': data[o + 163],
                        'motionFlags': struct.unpack_from('<I', data, o + 164)[0],
                    },
                })
    return out


def main():
    root = sys.argv[1] if len(sys.argv) > 1 else 'hkt'
    out_path = sys.argv[2] if len(sys.argv) > 2 else 'hkt-out/physics-constants.json'
    files = sorted(glob.glob(os.path.join(root, '**', '*.hkt'), recursive=True))
    results = []
    for f in files:
        try:
            results.append(extract(f))
        except Exception as e:
            results.append({'file': f, 'error': '%s: %s' % (type(e).__name__, e)})
    os.makedirs(os.path.dirname(out_path), exist_ok=True)
    with open(out_path, 'w') as fh:
        json.dump(results, fh, indent=1)
    n_mat = sum(len(r.get('materials', [])) for r in results)
    n_mp = sum(len(r.get('motion_properties', [])) for r in results)
    n_smp = sum(len(r.get('shared_motion_properties', [])) for r in results)
    n_msp = sum(len(r.get('mass_properties_raw', [])) for r in results)
    n_err = sum(1 for r in results if 'error' in r)
    print('files: %d  errors: %d  materials: %d  motionProps: %d  sharedMotionProps: %d  massProps: %d'
          % (len(results), n_err, n_mat, n_mp, n_smp, n_msp))
    print('wrote', out_path)


if __name__ == '__main__':
    main()
