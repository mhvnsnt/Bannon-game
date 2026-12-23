#!/usr/bin/env python3
"""TEX! -> DDS pilot converter (BANNON lane C, 2026-12-22).

CakeTools v1.03.10 GUI route was run under Wine 9.0+Xvfb: app launches,
menus render, but Convert actions no-op without a configured WWE exe/CAK
context (evidence screenshots in docs/evidence/caketools-tex-dds/).
So the pilot uses the file-proven structure instead of a guessed decode:

  TEX! header = 40 bytes: magic, u32 mip_count, u16 width, u16 height,
  ... u32 payload_bytes at offset 36 (== filesize-40, verified on 5 files).
  Payload = verbatim BC block mip chain. belt_color.tex 1024x1024,
  11 mips, payload 699064 == exact 8-byte-block (BC1/DXT1) mip-chain sum.
  BC1 decode of the top mip renders the clean belt texture (proof PNG).

Only the unambiguous 8-byte-block case is converted (DXT1 DDS, payload
copied byte-for-byte, no recompression). 16-byte-block TEX (normal/mask,
BC3/BC5/BC7 ambiguous from size alone) FAILS LOUD until its format field
is proven. Any size/magic mismatch fails loud. No batch until gate PASS.

Usage: tex_to_dds.py <in.tex> <out.dds>
-- Muse Cape (lane C)
"""
import struct, sys

def mip_chain_bytes(w, h, mips, block):
    total, cw, ch = 0, w, h
    for _ in range(mips):
        total += max(1, (cw + 3) // 4) * max(1, (ch + 3) // 4) * block
        cw, ch = max(1, cw // 2), max(1, ch // 2)
    return total

def convert(src, dst):
    d = open(src, 'rb').read()
    if len(d) < 40 or d[:4] != b'TEX!':
        sys.exit(f'FAIL: {src} not TEX! (magic {d[:4]!r})')
    mips, = struct.unpack_from('<I', d, 4)
    w, h = struct.unpack_from('<HH', d, 8)
    payload_bytes, = struct.unpack_from('<I', d, 36)
    payload = d[40:]
    if payload_bytes != len(payload):
        sys.exit(f'FAIL: header payload {payload_bytes} != actual {len(payload)}')
    if not w or not h or w & (w - 1) or h & (h - 1):
        sys.exit(f'FAIL: dims {w}x{h} not power of two')
    if mip_chain_bytes(w, h, mips, 8) == len(payload):
        fourcc = b'DXT1'
    elif mip_chain_bytes(w, h, mips, 16) == len(payload):
        sys.exit('FAIL: 16-byte-block TEX (BC3/BC5/BC7 ambiguous) - '
                 'format field unproven, refusing guessed decode')
    else:
        sys.exit(f'FAIL: payload {len(payload)} matches no BC mip chain '
                 f'for {w}x{h} mips={mips}')
    # DDS header: 124-byte header + magic, DXT1, full mip chain
    flags = 0x1 | 0x2 | 0x4 | 0x1000 | 0x20000  # caps|height|width|pixelformat|mipmapcount
    hdr = struct.pack('<4sIIIIIII', b'DDS ', 124, flags, h, w,
                      max(1, w // 4) * 8, 0, mips)
    hdr += b'\x00' * 44
    hdr += struct.pack('<II4sIIIII', 32, 0x4, fourcc, 0, 0, 0, 0, 0)  # pf: size, fourcc flag
    hdr += struct.pack('<IIIII', 0x1000 | 0x400000 | 0x8, 0, 0, 0, 0)  # caps: texture|mipmap|complex
    assert len(hdr) == 128, len(hdr)
    open(dst, 'wb').write(hdr + payload)
    print(f'OK {src} -> {dst}: {w}x{h} mips={mips} {fourcc.decode()} '
          f'payload={len(payload)} verbatim')

if __name__ == '__main__':
    if len(sys.argv) != 3:
        sys.exit(__doc__)
    convert(sys.argv[1], sys.argv[2])
