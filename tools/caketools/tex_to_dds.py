#!/usr/bin/env python3
"""TEX! -> DDS converter (BANNON lanes C+E, 2026-12-22).

File-proven structure (lane C): TEX! = 40-byte header + verbatim BC
block mip-chain payload. Header: magic, u32 mip_count @4, u16 width @8,
u16 height @10, format GUID @24 (8 bytes), u32 payload_bytes @36
(== filesize-40).

Format field PROVEN in lane E (docs/evidence/caketools-tex-format/):
the 8-byte GUID at offset 24 is a per-format constant, not an asset id.
CakeTools.exe (v1.03.10) DDS->TEX! writer branches on the DDS fourcc
and writes exactly these constants (disassembly 0x140054bc6-0x140055006,
constants at .rdata 0x140092734/73c/74c/754), and each sampled TEX
carries the constant for the format its payload decodes cleanly as:

  97 cd d9 7f 42 39 0d 5c  DXT1 / BC1  8-byte blocks  (belt_color)
  8b d9 28 4a 42 39 0d 5c  ATI1 / BC4  8-byte blocks  (belt_metal,
                                                        belt_roughness)
  60 bd e2 9e 42 39 0d 5c  DXT5 / BC3 16-byte blocks  (base_mask)
  88 5a 43 b8 42 39 0d 5c  ATI2 / BC5 16-byte blocks  (belt_normal)

Eye-checked decode proof: BC5 belt_normal is a clean lavender normal
map (BC3 decode is noise); BC4 metal/roughness are clean grayscale
(BC1 decode is noise); BC3 base_mask carries the mask in alpha with
RGB zero in every block of every mip. No BC7/DX10 fourcc exists in
CakeTools.exe, so BC7 is not in the proven set.

Conversion wraps the payload byte-for-byte in a DDS header with the
proven fourcc; zero recompression. Unknown GUID, GUID/block-size
mismatch, or any size/magic mismatch FAILS LOUD - no guessed decode.

Usage: tex_to_dds.py <in.tex> <out.dds>
-- Muse Cape (lane E)
"""
import struct, sys

# GUID @24 -> (DDS fourcc, BC name, block bytes)
FORMATS = {
    bytes.fromhex('97cdd97f42390d5c'): (b'DXT1', 'BC1', 8),
    bytes.fromhex('8bd9284a42390d5c'): (b'ATI1', 'BC4', 8),
    bytes.fromhex('60bde29e42390d5c'): (b'DXT5', 'BC3', 16),
    bytes.fromhex('885a43b842390d5c'): (b'ATI2', 'BC5', 16),
}

def mip_chain_bytes(w, h, mips, block):
    total, cw, ch = 0, w, h
    for _ in range(mips):
        total += max(1, (cw + 3) // 4) * max(1, (ch + 3) // 4) * block
        cw, ch = max(1, cw // 2), max(1, ch // 2)
    return total

def parse(d, src='<bytes>'):
    """Return (w, h, mips, fourcc, bc_name, block, payload) or exit loud."""
    if len(d) < 40 or d[:4] != b'TEX!':
        sys.exit(f'FAIL: {src} not TEX! (magic {d[:4]!r})')
    mips, = struct.unpack_from('<I', d, 4)
    w, h = struct.unpack_from('<HH', d, 8)
    guid = d[24:32]
    payload_bytes, = struct.unpack_from('<I', d, 36)
    payload = d[40:]
    if payload_bytes != len(payload):
        sys.exit(f'FAIL: {src} header payload {payload_bytes} != actual {len(payload)}')
    if not w or not h or w & (w - 1) or h & (h - 1):
        sys.exit(f'FAIL: {src} dims {w}x{h} not power of two')
    if guid not in FORMATS:
        sys.exit(f'FAIL: {src} unknown format GUID {guid.hex()} @24 - '
                 'unproven format, refusing guessed decode')
    fourcc, bc_name, block = FORMATS[guid]
    expect = mip_chain_bytes(w, h, mips, block)
    if expect != len(payload):
        sys.exit(f'FAIL: {src} GUID says {bc_name} ({block}-byte blocks, '
                 f'chain {expect} B) but payload is {len(payload)} B for '
                 f'{w}x{h} mips={mips} - refusing')
    return w, h, mips, fourcc, bc_name, block, payload

def convert(src, dst):
    d = open(src, 'rb').read()
    w, h, mips, fourcc, bc_name, block, payload = parse(d, src)
    # DDS header: 124-byte header + magic, proven fourcc, full mip chain
    flags = 0x1 | 0x2 | 0x4 | 0x1000 | 0x20000  # caps|height|width|pixelformat|mipmapcount
    hdr = struct.pack('<4sIIIIIII', b'DDS ', 124, flags, h, w,
                      max(1, w // 4) * block, 0, mips)
    hdr += b'\x00' * 44
    hdr += struct.pack('<II4sIIIII', 32, 0x4, fourcc, 0, 0, 0, 0, 0)  # pf: size, fourcc flag
    hdr += struct.pack('<IIIII', 0x1000 | 0x400000 | 0x8, 0, 0, 0, 0)  # caps: texture|mipmap|complex
    assert len(hdr) == 128, len(hdr)
    open(dst, 'wb').write(hdr + payload)
    print(f'OK {src} -> {dst}: {w}x{h} mips={mips} {fourcc.decode()}/{bc_name} '
          f'payload={len(payload)} verbatim')

if __name__ == '__main__':
    if len(sys.argv) != 3:
        sys.exit(__doc__)
    convert(sys.argv[1], sys.argv[2])
