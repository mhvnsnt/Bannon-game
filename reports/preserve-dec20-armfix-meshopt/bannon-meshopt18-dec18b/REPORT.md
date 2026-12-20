# Bannon lane C — meshopt 18 attire decode/decimate/reskin (2026-12-18)

Base: mhvnsnt/Bannon-game 82fa1d0. Work dir ~/workspace/bannon-meshopt18-dec18b (own sparse clone in repo/, outputs in out/, NOT committed/pushed; parent integrates/lands).
Source GLBs are NOT in Bannon-game tree; fetched exact-size from archive mhvnsnt/Bannon (same paths) into src/. Old GLBs kept untouched there and in src/.

## Result: 18/18 reskinned to 175-joint 2K26 rig, cleanliness gate PASS each

| model | in verts | in size | out verts | out tris | out size | simplify err | joints | gate |
|---|---|---|---|---|---|---|---|---|
| KIKO_TANAKA | 971,136 | 26.9 MB | 34,652 | 59,998 | 16.55 MB | 0.00091 | 175 | PASS |
| VAIN_ABEL | 1,387,434 | 30.3 MB | 36,992 | 60,000 | 13.48 MB | 0.00166 | 175 | PASS |
| BUFFALO_BILL | 1,403,719 | 30.8 MB | 37,220 | 59,996 | 13.63 MB | 0.00301 | 175 | PASS |
| PANTERA | 1,377,720 | 32.6 MB | 36,476 | 60,000 | 16.38 MB | 0.00183 | 175 | PASS |
| YUKIHYO | 1,472,741 | 33.1 MB | 35,436 | 60,000 | 15.36 MB | 0.00146 | 175 | PASS |
| KING_TYRANT | 1,144,947 | 25.4 MB | 35,439 | 60,000 | 11.73 MB | 0.00138 | 175 | PASS |
| STAR | 1,181,512 | 26.2 MB | 34,938 | 60,000 | 12.15 MB | 0.00115 | 175 | PASS |
| KRONOS | 1,000,374 | 17.5 MB | 37,008 | 59,988 | 11.80 MB | 0.00166 | 175 | PASS |
| THEORY | 1,029,244 | 31.4 MB | 37,025 | 59,990 | 14.46 MB | 0.00169 | 175 | PASS |
| KINPO | 1,000,647 | 18.4 MB | 42,250 | 59,914 | 13.11 MB | 0.00186 | 175 | PASS |
| DOC_FRANK | 1,470,511 | 29.4 MB | 37,525 | 59,998 | 11.67 MB | 0.00169 | 175 | PASS |
| KEVIN | 1,622,503 | 23.8 MB | 37,272 | 60,000 | 4.88 MB | 0.00117 | 175 | PASS |
| CORNERSTONE | 1,470,078 | 29.1 MB | 36,398 | 60,000 | 11.60 MB | 0.00153 | 175 | PASS |
| PURPLE_RAIN | 1,024,033 | 17.1 MB | 42,893 | 59,996 | 11.67 MB | 0.00158 | 175 | PASS |
| SCIMITAR | 1,262,492 | 19.1 MB | 37,850 | 59,998 | 10.50 MB | 0.00224 | 175 | PASS |
| SILVERTONGUE | 1,356,939 | 25.3 MB | 35,560 | 59,998 | 16.03 MB | 0.00207 | 175 | PASS |
| SKULL | 1,009,636 | 22.7 MB | 39,175 | 59,984 | 17.17 MB | 0.00162 | 175 | PASS |
| ZUI | 1,575,851 | 31.7 MB | 37,644 | 60,000 | 13.17 MB | 0.00179 | 175 | PASS |

Totals: in 470.8 MB -> out 235.3 MB. Output size is texture-dominated (source textures preserved byte-wise; e.g. KEVIN 4.88 MB vs SKULL 17.17 MB at same tri count). Texture downscale/re-encode is a separate follow-up if landing size matters.

## Method (top-level standard tools)
1. Decode EXT_meshopt_compression with meshoptimizer's MeshoptDecoder (npm meshoptimizer, local install) — decode_meshopt.mjs rebuilds plain GLB, preserving JSON/accessors/materials/textures, dropping only the extension. (gltf-transform read failed on these files: null sampler; direct decoder is cleaner.)
2. Decimate to 60,000 tris (~35-43k verts; template BANNON body is 14,050 verts) with MeshoptSimplifier.simplifyWithAttributes, attributes NORMAL (w0.5) + TEXCOORD_0 (w0.5) + WEIGHTS_0 (w0.25), error cap 0.01, flag Permissive. Permissive is required: these Tripo meshes have ~616k border edges from UV-seam splits; without it simplify stalls at ~227k tris (measured VAIN_ABEL), with it reaches 60k at err 0.00166. Surviving verts keep exact JOINTS/WEIGHTS/UV/normals (subset, no interpolation). decimate.py + simplify_helper.mjs.
3. Prealign (prealign.py): KRONOS/KINPO/PURPLE_RAIN/SKULL mesh bind space is rotated 90deg about Y vs joint space (width along Z); mesh node world rotated Ry(+90) onto joint facing before reskin. Without this the body lands sideways (caught on render). PURPLE_RAIN initially front/back swapped (heeled-boot feet asymmetry misled sign detection); fixed to template convention (identical 49-joint template, mesh facing +X), re-rendered correct.
4. Reskin: repo tools/model_diag/reskin_universal.py onto bannon_2k26rig.glb template -> out/assets/characters/<slug>/<name>_2k26rig.glb.
5. Gate: repo tools/harness/model_cleanliness_gate.cjs, PASS all 18 (175 joints, 86 helpers, wMin=wMax=1, maxInf 4, minY 0, heights 1.75-2.0m). Re-verified in one batch run, rc=0.
6. Eye-check: contact1-5.png + contact_purple_fixed.png (front/back/side textured orthographic, all 18). All clean T/A-pose, facing +Z, textures intact. KRONOS/KINPO patchwork in first render was my renderer ignoring KHR_texture_transform scale 16.003664 (UV 0..0.0625); fixed renderer, bodies clean. Game three.js GLTFLoader supports that extension; material preserved as source.

## Named caveats (no fabricated PASS)
- PANTERA: technical reskin done per explicit task; owner struck Pantera for XXXSL presentation — flagged, not presented as candidate. Tail1-4 joints unmapped by reskin_universal (no tail in 175 rig) -> tail weights fall to J_Hips, tail rigid to hips; visible intact in bind render.
- Source skin weights are Tripo auto-rig quality (e.g. KRONOS hand verts dominantly weighted RightUpLeg in source). Bind pose/gate/render are clean; deformation under animation inherits source weight quality, same as the 33 already landed. Integrated in-game proof is parent's step.
- Heights: several bodies land at exactly 2.0m (source span ~2.0, reskin scale=1 within 1.2-2.3 band); in-game scale presumably handled as with previous 33.
- THEORY source height 0.98m -> reskin scaled to 1.85m.
- CORNERSTONE/KINPO: repo already has cornerstone_2k26rig.glb / kinpo_2k26rig.glb (different filenames, quantized, gate tool FAILs them on accessor type); new outputs are cornerstone_attire01_2k26rig.glb / kinpo_attire01_2k26rig.glb, no collision. Attire-list entries pointing at the old rig files (src.html:9090-9091) left for parent.
- Decimated/decoded intermediates deleted (regenerable: python3 run_all.py; FLAGS=Permissive baked in). src/ kept until landing verified.

## Parent integration
- Land out/assets/characters/<slug>/<name>_2k26rig.glb (18 files, hashes in manifest.json).
- CHAR_MODEL_DEFAULTS: exact old->new lines in DEFAULTS_LINES.txt (src.html lines 20809-20926; same in built BANNON_v150.html/index.html).
- Registry: replacement lines + header count change in REGISTRY_UPDATE.md (51 re-skinned total, 0 meshopt fail remaining, 4 unskinned unchanged).
- Suggested next: integrated self-audit render with a couple of these as fighters (deformation proof), texture-size pass if 235 MB landing is too heavy.
