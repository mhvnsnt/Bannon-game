#!/usr/bin/env python3
"""Faithful Python port of AnimIT K26Decode (mhvnsnt/Bannon
tools/2k26-clips-animit/K26Decode, MIT isMrSUL/AnimIT) for environments
without .NET. Same container layout, LSB bitstream, run/reduced-block
evaluation, dequantization and log-quaternion conversion. Validation:
exact used-bit consumption per entry (decoder raises otherwise) and
cross-check against already-held clips-animit/*.json.jgz hashes.
— Muse Cape (lane L2)
"""
import math, struct

def _u16(b,o): return struct.unpack_from("<H",b,o)[0]
def _u32(b,o): return struct.unpack_from("<I",b,o)[0]
def _u64(b,o): return struct.unpack_from("<Q",b,o)[0]
def _f32(b,o): return struct.unpack_from("<f",b,o)[0]

class BitReader:
    def __init__(self, data, used_bits):
        self.val = int.from_bytes(data, "little")
        self.used = used_bits; self.pos = 0
    def read(self, width):
        if width == 0: return 0
        if self.pos + width > self.used:
            raise ValueError(f"bitstream overrun at {self.pos}: {width} > {self.used}")
        v = (self.val >> self.pos) & ((1 << width) - 1)
        self.pos += width
        return v

def selector_bit_width(mode):
    if mode == 0: return 0
    return math.ceil(math.log2((mode+1)*(mode+2)//2))

def selector_pair(code):
    second, rem = 2, code
    while rem >= second - 1:
        rem -= second - 1; second += 1
    return rem + 1, second

class Group:
    pass

def read_group(reader, sample_count, descs):
    # descs: list of (bit_width, exponent, minimum)
    vbw = sum(d[0] for d in descs)
    g = Group(); g.sample_count = sample_count; g.vectors = []
    g.runs = []; g.uses_reduced = False; g.block_size = 3
    if vbw == 0:
        return g
    runs, covered = [], 0
    while covered < sample_count:
        typ = reader.read(1); explicit = reader.read(1) != 0
        length = reader.read(16) if explicit else sample_count - covered
        if length < 1 or covered + length > sample_count:
            raise ValueError(f"invalid run length {length} at {covered}/{sample_count}")
        runs.append({"type":typ,"start":covered,"length":length,"selectors":[]})
        covered += length
        if len(runs) > 15: raise ValueError("run list exceeds 15")
    mode = reader.read(8); sbw = selector_bit_width(mode)
    block_size = mode + 3; uses_reduced = mode * vbw > sbw
    g.mode, g.block_size, g.uses_reduced = mode, block_size, uses_reduced
    stored = 0
    for run in runs:
        run["vec_start"] = stored
        if run["type"] != 0:
            run["vec_count"] = 1
        elif uses_reduced:
            for bi in range((run["length"] + block_size - 1)//block_size):
                code = reader.read(sbw); first, second = selector_pair(code)
                if second > mode + 2: raise ValueError("selector outside mode")
                run["selectors"].append((first, second))
            run["vec_count"] = (run["length"]//block_size)*3 + min(run["length"]%block_size, 3)
        else:
            run["vec_count"] = run["length"]
        stored += run["vec_count"]
    g.runs = runs; g.stored = stored
    vecs = []
    for _ in range(stored):
        v = []
        for bw, exp, mn in descs:
            code = reader.read(bw) if bw else 0
            v.append(mn + code * (2.0 ** exp))
        vecs.append(tuple(v))
    g.vectors = vecs
    return g

def group_frame_map(g):
    """frame -> (stored_vector_index, blend) or None, per TransformGroup.Evaluate."""
    if not g.vectors: return [None]*g.sample_count
    out = [None]*g.sample_count
    for run in g.runs:
        for lf in range(run["length"]):
            frame = run["start"] + lf
            if run["type"] != 0:
                out[frame] = (run["vec_start"], 0.0); continue
            if not g.uses_reduced:
                out[frame] = (run["vec_start"] + lf, 0.0); continue
            bs = g.block_size; bi = lf // bs; bstart = bi*bs
            bspan = min(bs, run["length"] - bstart)
            first, second = run["selectors"][bi]
            middle = min(second, bspan); lib = lf - bstart
            if lib < first: ki, num, den = 0, lib, first
            elif lib < middle: ki, num, den = 1, lib-first, middle-first
            else: ki, num, den = 2, lib-middle, bspan-middle
            out[frame] = (run["vec_start"] + bi*3 + ki, num/den if den else 0.0)
    return out

def sample_group(g, fmap, descs, frame):
    r = fmap[frame]
    if r is None: return (descs[0][2], descs[1][2], descs[2][2])
    idx, blend = r; first = g.vectors[idx]
    if blend == 0.0 or idx + 1 >= len(g.vectors): return first
    second = g.vectors[idx+1]
    return tuple(first[c] + (second[c]-first[c])*blend for c in range(3))

def parse_bank(data):
    if len(data) < 24: raise ValueError("too short for CLIPS header")
    count, repeated = _u32(data,0x10), _u32(data,0x14)
    if count != repeated: raise ValueError(f"entry counts disagree {count}!={repeated}")
    table_end = 0x18 + count*16
    entries, expected = [], (table_end + 15) & ~15
    for i in range(count):
        rec = 0x18 + i*16
        h, size, off = _u64(data,rec), _u32(data,rec+8), _u32(data,rec+12)
        if off != expected or off+size > len(data):
            raise ValueError(f"entry {i} range {off}..{off+size}, expected {expected}")
        entries.append({"index":i,"hash":h,"hash_hex":f"{h:016X}","offset":off,
                        "payload":data[off:off+size]})
        expected = off + size
    if expected != len(data): raise ValueError("final entry does not end at EOF")
    return entries

def entry_header(e):
    p = e["payload"]
    return {"motion_id":_u16(p,0x08),"fps":_f32(p,0x0C),"track_count":_u32(p,0x20),
            "special_track":_u32(p,0x40),"frames":_u32(p,0x44),"used_bits":_u32(p,0x9C)}

def split_arrays(e):
    p = e["payload"]
    if len(p) < 0xA0: raise ValueError("payload shorter than header")
    off = 0xA0; out = {}
    for name, count_off, esz in [("track_ids",0x20,8),("array_b",0x38,4)]:
        cnt = _u32(p,count_off); out[name]=(cnt,p[off:off+cnt*esz]); off += cnt*esz
    off = (off + 7) & ~7
    for name, count_off, esz in [("array_c",0x60,8),("array_d",0x78,8),("array_e",0x90,8)]:
        cnt = _u32(p,count_off); out[name]=(cnt,p[off:off+cnt*esz]); off += cnt*esz
    if off != len(p): raise ValueError(f"arrays end {off}, payload {len(p)}")
    return out

def quaternion(x,y,z):
    n = math.sqrt(x*x+y*y+z*z)
    f = 1.0 if n < 1e-10 else math.sin(n)/n
    return [math.cos(n), x*f, y*f, z*f]

def decode_entry(e):
    hdr = entry_header(e); arrays = split_arrays(e)
    frames, used = hdr["frames"], hdr["used_bits"]
    reader = BitReader(arrays["array_e"][1], used)
    track_cnt, track_bytes = arrays["track_ids"]
    d_bytes = arrays["array_d"][1]
    bones, reduced, finite = [], False, True
    for ti in range(track_cnt):
        descs = []
        for ch in range(6):
            o = (ti*6+ch)*8; control = _u32(d_bytes,o)
            exp = control & 0xFF
            if exp >= 128: exp -= 256
            descs.append((control >> 8, exp, _f32(d_bytes,o+4)))
        tg = read_group(reader, frames, descs[:3]) if any(d[0] for d in descs[:3]) else None
        rg = read_group(reader, frames, descs[3:]) if any(d[0] for d in descs[3:]) else None
        reduced = reduced or bool(tg and tg.uses_reduced) or bool(rg and rg.uses_reduced)
        tmap = group_frame_map(tg) if tg else [None]*frames
        rmap = group_frame_map(rg) if rg else [None]*frames
        ts, qs = [], []
        for fr in range(frames):
            t = sample_group(tg,tmap,descs[:3],fr) if tg else tuple(d[2] for d in descs[:3])
            r = sample_group(rg,rmap,descs[3:],fr) if rg else tuple(d[2] for d in descs[3:])
            if not all(math.isfinite(v) for v in t+r): finite = False
            ts.append([round(v,4) for v in t])
            qs.append([round(v,6) for v in quaternion(*r)])
        bones.append({"hash":f"{_u64(track_bytes,ti*8):016X}","t":ts,"q":qs})
    if reader.pos != used:
        raise ValueError(f"consumed {reader.pos} of {used} used bits")
    fps = hdr["fps"]
    return {"ok":True,"clip_hash":e["hash_hex"],"motion_id":hdr["motion_id"],
            "frames":frames,"fps":int(fps) if float(fps).is_integer() else fps,
            "duration_s":frames/(fps if fps>0 else 60),"tracks":track_cnt,
            "reduced":reduced,"used_bits":used,"finite":finite,"bones":bones,
            "rounded":"t:4dp q:6dp"}
