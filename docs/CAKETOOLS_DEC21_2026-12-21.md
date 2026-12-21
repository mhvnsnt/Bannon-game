# CakeTools copy + all its stuff — 2026-12-21 (Bannon lane)

Owner Dec21 13:54/14:29: get CakeTools copy, all stuff, wire working,
test on 2K22 pilot, land main verified.

## Verdict first
**Got it, all free routes, no sign-in needed for the core pack.
21 archives / 440,811,711 bytes fetched, hashed, stored in private
`mhvnsnt/box-storage` release `caketools-dec21-2026-12-21` (21/21 assets
verified by API). Small working zips vendored in
`tools/caketools/vendor/`. Registry: `tools/caketools/registry.json`.**

**Pilot converted: 5/5 MDL! -> GLB** with the CakeTools MDL Blender
addon `io_scene_mdl2022 v1.19.5` in Blender 4.0.2 headless
(`tools/caketools/convert_wwe2k22_mdl.py`):
Belt_122_Default/Cutscene/Ladder (4 meshes, 2,878 verts, 3,400 polys
each), 6429_Legit_Ring (396/344), 0003_Ringbell (468/498).
GLBs in `assets/models/wwe2k22_pilot_converted/<folder__>/`.
Gate `tools/wwe2k22_mdl_tex_gate.py` now **PASS** (was FAIL e015e19).
Evidence: `evidence/caketools-dec21/`.

CakeTools.exe v1.03.10 is Windows PE32+ GUI (Qt5); it stayed running
40s under Wine 9.0 + Xvfb (timeout kill, no crash) — ready-to-run
route is Wine GUI or Windows; TEX!->DDS is its GUI menu
("Convert TEX! to DDS", strings-verified), not headless-automated and
no guessed TEX decode was landed. belt_color.tex TEX! 699,104 B held
and verified as the TEX test file.

## Held (file-given names, hashes in registry.json)
CakeTools v1.03.10 / v1.03 / v1.02.2 / 2023 Beta v98a / v0.98a
(2K22 1.02-1.11) / 0.9a p1.14 + UI fonts; CakeView v1.92 (CakeView 26
post, 2K20-26, MaterialEditor/SDBEditor/YclEditor inside);
CakeHook 60 (2K26) / 2.6.2 (2K25) / v0.3a + Dynamic + p1.14 (2K23) /
ModLauncher v1.10.3; CakeInstaller v1.2; SDB Editor 3.0;
MDL Blender addons io_wwe_mdl + io_scene_mdl2022/2023 v1.19.5;
TRIBUTE v1.10 (2K24); WWE2K26->2K25 Backporter source (GitHub
detourneme, main c1425e8). Sources are the free PWMods Patreon posts,
ProWrestlingMods storage, public Drive links and GitHub — exact URLs
per file in registry.json. No passwords/keys anywhere.

## Still gated (exact steps for parent browser task)
1. TRIBUTE 26 current / TRIBUTE 25 current: paid Patreon +
   Discord role + activation — https://www.patreon.com/cw/TributeModding
   then link Discord, discord.gg/Spap9X9DXr, patron channels.
2. CakeHook 3.0.x (2K26 patch 1.21) / CakeView newer than v1.92:
   PWMods Patreon/Discord https://discord.gg/PWMods, or run held
   CakeInstaller v1.2 auto-update. Free Cakehook 60 already held.
3. Current 2K24-26 MDL Blender addon: PWMods Discord tools channel.

Owner owns WWE 2K26/2K25/2K24 Xbox + 2K22/2K20/2K19 Steam; these are
community modding tools for his own copies. 2K26 bf01 / 2K25/2K24
pac/cak routes now have CakeView v1.92 + CakeHook 60/2.6.2 + Tribute
2K24 + backporter in hand.
