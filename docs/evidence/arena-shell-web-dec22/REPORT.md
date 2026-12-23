# Arena shell part replacement — web loader (2026-12-22, lane2)

94 flat shell_/hdr_/curt_/wallL_/wallR_ meshes in arena2k26 + arena2k26_lod
are now hidden in the web loader and replaced by the five textured bf01
part GLBs (fleetcenter_new, header, curtain, wall_l, wall_r) loaded at
source origin alongside the shell, per
docs/ARENA_SHELL_SAVI_PACKAGE_2026-12-20.md. Part GLBs keep their own
multi-materials; only GI-blocker/scroll/Curtain_Back hide inside parts.
Kit-duplicate floor_/tron_ hide kept (non-procedural ring only).

Gate: `python3 tools/arena_shell_web_gate.py` PASS — flat_visible=0 both
stems, 94 part + 16 hide entries each, 325/325 part primitives textured,
0 untextured, all partMesh refs resolve. Output: gate.json.
Proof: arena-shell-proof.png (point render of the five part GLBs front/top
+ embedded texture thumbs, eye-checked: bowl/truss/wall structure present,
real textures; not an in-game screenshot — in-game capture still owed).
Parity: `node scripts/verify_parity.cjs` PARITY OK (src/dist/index/public
patched identically in the arena sections).
Build: `node scripts/build_web.cjs --check` RED pre-existing on main —
6 src/modules files absent from manifest.json (MENDO x5, WE_LOGIC_PILOT),
unrelated to this lane, not fixed here.
Deletions: none.

— Muse Cape (lane2)
