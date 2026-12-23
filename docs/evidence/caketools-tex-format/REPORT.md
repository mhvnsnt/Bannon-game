# CakeTools TEX! format-field proof — lane E, 2026-12-22

**Gate PASS** (`gate.json` beside this file, `tex_format_gate.py`).
The 16-byte-block ambiguity lane C refused on is resolved, and the
8-byte case is corrected: metal/roughness are BC4, not BC1. Converter
`tools/caketools/tex_to_dds.py` now converts all four proven formats
and still refuses anything unproven. No batch conversion of the 2,456
inventory was run — converter + gate + sample evidence only.

## The format field

TEX! header (40 B): magic, u32 mips @4, u16 w @8, u16 h @10,
**format GUID @24 (8 bytes)**, u32 payload_bytes @36, then the verbatim
BC mip-chain payload. The GUID is a per-format constant, not an asset
id — all 5 samples share the tail `42 39 0d 5c` and differ only in the
first 4 bytes, exactly by format:

| GUID @24 | fourcc | format | block | sample(s) | byte32 |
|---|---|---|---|---|---|
| `97 cd d9 7f 42 39 0d 5c` | DXT1 | BC1 | 8 B | belt_color | 1 |
| `8b d9 28 4a 42 39 0d 5c` | ATI1 | BC4 | 8 B | belt_metal, belt_roughness | 0 |
| `60 bd e2 9e 42 39 0d 5c` | DXT5 | BC3 | 16 B | base_mask | 1 |
| `88 5a 43 b8 42 39 0d 5c` | ATI2 | BC5 | 16 B | belt_normal | 0 |

Counts by format in the sample set: BC1 ×1, BC4 ×2, BC3 ×1, BC5 ×1.

## Proof, three independent legs

1. **CakeTools.exe writer constants.** The v1.03.10 binary's DDS->TEX!
   path branches on the DDS fourcc string (`.rdata` 0x140092734 DXT1,
   0x14009273c DXT5, 0x14009274c ATI1, 0x140092754 ATI2; xrefs
   0x140054bc6/0x140054cbb/0x140054e29/0x140054f1d) and each branch
   writes its GUID constant pair (e.g. DXT1: `0x7fd9cd97`,
   `0x5c0d3942`; DXT5: `0x9ee2bd60`; ATI1: `0x4a28d98b`; ATI2:
   `0xb8435a88`, second word always `0x5c0d3942`) — byte-identical to
   the GUIDs in the sampled TEX files. The binary contains no BC7/DX10
   fourcc at all, so BC7 is outside the proven set.
2. **Payload size math.** Every sample's payload is the exact BC
   mip-chain sum for its GUID's block size (1024×1024, 11 mips:
   699,064 B at 8 B/block, 1,398,128 B at 16 B/block), and the
   converter cross-checks GUID vs chain size and refuses mismatch.
3. **Decode sanity, eye-checked** (`tex_format_proof_sheet.png`,
   proven decode left, same-block-size alternative right):
   belt_normal as BC5 is a clean lavender normal map (R/G means
   125.3/126.9, reconstructed Z mean 250.0); as BC3 it is noise
   (neighbour-diff dx 32–52 vs 2.4–6.6 proven). belt_roughness as BC4
   is clean grayscale (dx 1.94); as BC1 noise (dx 29–46).
   belt_metal as BC4 is a clean black/white metalness mask. belt_color
   BC1 output is byte-identical to lane C's gate DDS (sha256
   `172272a0…`), so no regression.

## Honest limits

- **base_mask BC3 vs BC5 is decided by the GUID constant, not by the
  image.** Its second 8-byte half-block is zero in all 87,383 blocks
  of all 11 mips, so BC3 reads mask-in-alpha/RGB=0 and BC5 reads
  R=mask/G=0 — the same mask either way. The DXT5 GUID (leg 1) is
  what makes it BC3; that is also why a size-only or image-only rule
  would have been a guess.
- Sample set is the 5 TEX files on this VM, all 1024×1024/11 mips.
  Other dims/mip counts go through the same chain math but are not
  sample-proven; unknown GUIDs (any future/other format, incl. BC7)
  are refused loud, never guessed.
- byte32 (1 for DXT-family, 0 for ATI-family in samples) is recorded
  in gate.json but not gated on: GUID + chain size is the proven key.
- The 2,456-file inventory was **not** batch-converted. Next step is a
  batch run with per-file gate records, now unblocked for all four
  formats; any file whose GUID is outside the table will refuse and
  must be reported, not forced.

## Gate

`tools/caketools/tex_format_gate.py gate.json <samples…>` — pass=true,
fails=[]. Per sample: GUID/fourcc/format, payload + DDS sha256, DDS
payload byte-for-byte check, proven-vs-alternative decode coherence
(dx), plus refusal tests (unknown GUID and GUID/block-size mismatch
both exit 1).

— Muse Cape (lane E)
