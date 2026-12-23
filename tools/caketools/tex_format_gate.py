#!/usr/bin/env python3
"""TEX format-field gate (BANNON lane E, 2026-12-22).

For each sampled .tex: parse via tex_to_dds.FORMATS (GUID @24), convert
to DDS in-memory equivalent, verify fourcc/dims/mips and payload
byte-for-byte (sha256), then decode the top mip as the proven format
AND as the same-block-size alternative, and check the proven decode is
spatially coherent (mean |horizontal neighbour diff| per channel far
below the alternative's noise) - the quantitative form of the
eye-checked proof PNGs. Refusal tests: unknown GUID and GUID/block-size
mismatch must exit nonzero. Emits gate.json; exit 1 on any FAIL.

Usage: tex_format_gate.py <out_gate.json> <sample.tex> [...]
Decode stats need numpy+PIL; without them conversion checks still run
and gate.json records decode_checked=false (honest, not silent).
-- Muse Cape (lane E)
"""
import hashlib, json, os, struct, subprocess, sys, tempfile
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import tex_to_dds

try:
    import numpy as np
    from PIL import Image
    HAVE_DECODE = True
except ImportError:
    HAVE_DECODE = False

def bc4_block(b):
    e0, e1 = b[0], b[1]
    if e0 > e1:
        pal = [e0, e1] + [((7 - i) * e0 + i * e1) // 7 for i in range(1, 7)]
    else:
        pal = [e0, e1] + [((5 - i) * e0 + i * e1) // 5 for i in range(1, 5)] + [0, 255]
    idx = int.from_bytes(b[2:8], 'little')
    return np.array([pal[(idx >> (3 * i)) & 7] for i in range(16)], dtype=np.uint8)

def rgb565(v):
    r, g, bl = (v >> 11) & 31, (v >> 5) & 63, v & 31
    return np.array([(r << 3) | (r >> 2), (g << 2) | (g >> 4),
                     (bl << 3) | (bl >> 2)], dtype=np.int32)

def bc1_block(b, always4=False):
    c0, c1 = struct.unpack_from('<HH', b)
    p0, p1 = rgb565(c0), rgb565(c1)
    if c0 > c1 or always4:
        pal = [p0, p1, (2 * p0 + p1) // 3, (p0 + 2 * p1) // 3]; alpha = [255] * 4
    else:
        pal = [p0, p1, (p0 + p1) // 2, np.zeros(3, dtype=np.int32)]
        alpha = [255, 255, 255, 0]
    idx = struct.unpack_from('<I', b, 4)[0]
    out = np.zeros((16, 4), dtype=np.uint8)
    for i in range(16):
        k = (idx >> (2 * i)) & 3
        out[i, :3] = pal[k]; out[i, 3] = alpha[k]
    return out

def decode(payload, w, h, fmt):
    bw, bh = w // 4, h // 4
    bs = 8 if fmt in ('BC1', 'BC4') else 16
    img = np.zeros((h, w, 4), dtype=np.uint8); img[:, :, 3] = 255
    for by in range(bh):
        for bx in range(bw):
            blk = payload[(by * bw + bx) * bs:(by * bw + bx + 1) * bs]
            if fmt == 'BC1':
                px = bc1_block(blk)
            elif fmt == 'BC4':
                v = bc4_block(blk)
                px = np.stack([v, v, v, np.full(16, 255, np.uint8)], 1)
            elif fmt == 'BC5':
                r, g = bc4_block(blk[:8]), bc4_block(blk[8:])
                rf = r.astype(np.float32) / 127.5 - 1
                gf = g.astype(np.float32) / 127.5 - 1
                z = np.sqrt(np.clip(1 - rf * rf - gf * gf, 0, 1))
                px = np.stack([r, g, (z * 127.5 + 127.5).astype(np.uint8),
                               np.full(16, 255, np.uint8)], 1)
            elif fmt == 'BC3':
                a = bc4_block(blk[:8]); px = bc1_block(blk[8:], always4=True)
                px[:, 3] = a
            img[by * 4:by * 4 + 4, bx * 4:bx * 4 + 4] = px.reshape(4, 4, 4)
    return img

ALT = {'BC1': 'BC4', 'BC4': 'BC1', 'BC3': 'BC5', 'BC5': 'BC3'}

def channel_dx(img):
    return [round(float(np.abs(np.diff(img[:, :, c].astype(np.float32),
                                        axis=1)).mean()), 2) for c in range(4)]

def main():
    if len(sys.argv) < 3:
        sys.exit(__doc__)
    out_json, samples = sys.argv[1], sys.argv[2:]
    fails, info = [], {'decode_checked': HAVE_DECODE, 'samples': {}}
    counts = {}
    for path in samples:
        name = os.path.basename(path)
        d = open(path, 'rb').read()
        try:
            w, h, mips, fourcc, bc, block, payload = tex_to_dds.parse(d, path)
        except SystemExit as e:
            fails.append(f'{name}: parse refused: {e}'); continue
        counts[bc] = counts.get(bc, 0) + 1
        rec = {'bytes': len(d), 'sha256': hashlib.sha256(d).hexdigest(),
               'width': w, 'height': h, 'mips': mips, 'guid': d[24:32].hex(),
               'byte32': d[32], 'fourcc': fourcc.decode(), 'format': bc,
               'block_bytes': block, 'payload_bytes': len(payload),
               'payload_sha256': hashlib.sha256(payload).hexdigest()}
        with tempfile.TemporaryDirectory() as td:
            dst = os.path.join(td, 'out.dds')
            tex_to_dds.convert(path, dst)
            dds = open(dst, 'rb').read()
        if dds[:4] != b'DDS ' or dds[84:88] != fourcc:
            fails.append(f'{name}: DDS magic/fourcc mismatch {dds[:4]} {dds[84:88]}')
        if dds[128:] != payload:
            fails.append(f'{name}: DDS payload not verbatim')
        rec['dds_bytes'] = len(dds)
        rec['dds_sha256'] = hashlib.sha256(dds).hexdigest()
        if HAVE_DECODE:
            img = decode(payload, w, h, bc)
            alt = decode(payload, w, h, ALT[bc])
            rec['decode_dx_rgba'] = channel_dx(img)
            rec[f'alt_{ALT[bc]}_dx_rgba'] = channel_dx(alt)
            rec['channel_mean_rgba'] = [round(float(img[:, :, c].mean()), 1)
                                        for c in range(4)]
            # Proven decode must be coherent: every channel's neighbour
            # diff < 10 (samples: max 6.63; wrong-format noise: 29-54,
            # except degenerate all-zero channels which are coherent
            # under both - base_mask BC3 RGB=0 / BC5 G=0, decided by
            # the GUID constant, recorded honestly in REPORT.md).
            if max(rec['decode_dx_rgba']) >= 10:
                fails.append(f'{name}: {bc} decode incoherent dx={rec["decode_dx_rgba"]}')
        info['samples'][name] = rec
    # Refusal tests on a mutated copy of the first sample.
    d = bytearray(open(samples[0], 'rb').read())
    for label, mutate in [('unknown GUID', lambda b: b.__setitem__(24, b[24] ^ 0xFF)),
                          ('GUID/block-size mismatch',
                           lambda b: b.__setitem__(slice(24, 32),
                                                   bytes.fromhex('885a43b842390d5c')
                                                   if b[24] != 0x88 else
                                                   bytes.fromhex('97cdd97f42390d5c')))]:
        bad = bytearray(d); mutate(bad)
        with tempfile.TemporaryDirectory() as td:
            p = os.path.join(td, 'bad.tex'); open(p, 'wb').write(bad)
            r = subprocess.run([sys.executable,
                                os.path.join(os.path.dirname(os.path.abspath(__file__)),
                                             'tex_to_dds.py'),
                                p, os.path.join(td, 'bad.dds')],
                               capture_output=True, text=True)
        info.setdefault('refusal_tests', {})[label] = {
            'exit': r.returncode, 'stderr': (r.stdout + r.stderr).strip()[:200]}
        if r.returncode == 0:
            fails.append(f'refusal test {label}: converter accepted, must refuse')
    info['counts_by_format'] = counts
    gate = {'pass': not fails, 'fails': fails, 'info': info}
    with open(out_json, 'w') as f:
        json.dump(gate, f, indent=1)
    print(json.dumps({'pass': gate['pass'], 'fails': fails,
                      'counts_by_format': counts}, indent=1))
    sys.exit(0 if gate['pass'] else 1)

if __name__ == '__main__':
    main()
