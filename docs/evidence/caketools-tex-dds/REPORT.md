# CakeTools TEX! -> DDS pilot — lane C, 2026-12-22

**Gate PASS.** belt_color.tex (699,104 B, TEX!, sha256 f7a816c3…) ->
belt_color.dds (699,192 B, DXT1 1024x1024, 11 mips, sha256 172272a0…).
Gate: `tex_dds_gate.py` pass=true, fails=[] (gate.json beside this file).
Proof PNG eye-checked: clean Cruiserweight belt color texture, no
artifacts — BC1 payload interpretation is proven, not guessed.

## Route actually run
1. Wine 9.0 + xdotool installed $0 via apt (Xvfb already present).
2. CakeTools v1.03.10 zip from box-storage release
   caketools-dec21-2026-12-21, sha256 d13378a0… matches registry.json.
   Launched under Wine+Xvfb: main UI renders (step3-main.png), menus
   File/Tools/Options work, "Convert TEX! to DDS" action is in the
   binary but not reachable: Tools menu has only Add Folder/MTLsEditor/
   Extract All; Add Folder demands an open CAK; TEX! button and
   Ctrl+Shift+D/Bake/Set-WWE-exe actions silently no-op without a
   configured WWE exe/CAK context. GUI conversion blocked on that
   context, named honestly.
3. File-proven alternative (no guessed decode): TEX! = 40-byte header
   (magic, u32 mips @4, u16 w/h @8, u32 payload_bytes @36 ==
   filesize-40 on all 5 sampled files) + verbatim BC mip-chain payload.
   belt_color payload 699,064 == exact 8-byte-block BC1 chain sum for
   1024x1024/11 mips. Converter `tools/caketools/tex_to_dds.py` wraps
   payload byte-for-byte in a DXT1 DDS header; zero recompression.
4. 16-byte-block TEX (belt_normal/base_mask, payload 1,398,128 ==
   BC3/BC5/BC7 chain) is REFUSED by the converter (exit 1 tested):
   format ambiguous from size alone until the header format field is
   proven. That is the next unlock before batching the 2,456 .tex
   inventory — do not batch 16-byte files on a guess.

## Next
- Prove 16-byte format field (compare known normal vs mask vs color
  headers / CakeView GUI with CAK context / community TEX docs).
- Then batch BC1-class files first with per-file gate.json.

— Muse Cape (lane C)
