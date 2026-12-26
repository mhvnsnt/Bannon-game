# Top Rope cross-game material packs — Dec 26 2026
Sign: Muse Fringe. Owner order Dec26: pull Tekken, WWE 2K and every other game talked about in development into these games. Audit source: mhvnsnt/Bannon-game main f7dc59777fe514f6a6d725561a7de489a2574b93, recursive tree 22,355 blobs / 5,125,671,295 B, not truncated. Exact held files only, byte-identical, per-file sha256 in each zip MANIFEST.json. No procedural/hand-tooled substitutes. No duplicates of Dec26 packs already landed (props 85 files 51c99861, missing props bfeadd2a, dojo UV b3eefa9f, CAM linkage f78e618f) and no duplicates of anim26/base2k/arena-shell/zoning/roster/mdickie/overgrowth bundles already in top-rope/assets/bundles (293 files). Top Rope state per owner: Spawn v849 private partial, CAM 5,278/14,999.

## New packs (11 zips, each <10MB, 641 source files)
See INDEX.json for bytes/sha256 per pack.
- crossgame-systems-modes-2k26-01.zip — 33 files: 2K26 modes/match-types/HUD/settings/universe/MyGM registries, CPU logic (9), controls map, contact dynamics, physics constants, gameplay params, crossgame positions/arenas registries, weapon anim wiring, teams/commentary/referee eras.
- crossgame-tekken7-data-01.zip — 12 files: Tekken7 bone_map/delta/inventory/king_clipmap/registry, DefJam-Tekken registry, tools/tekken7 gates/clipmap.
- crossgame-godwithin-gang-hff-01.zip — 19 files: God Within island/storyline/roam-combat data (14), Gang Beasts census schema+held census+census tool (3), Human Fall Flat catalogue+debug shortcuts (2).
- crossgame-toribash-audio-props-01-01/02.zip — 110 files: all held Toribash audio (82) + props GLB/registry (28).
- crossgame-wrestling-empire-props-sound-01.zip — 353 files: Wrestling Empire costume props (88), MDickie props (4), Wrestling Empire sound (261).
- crossgame-wwe2k22-2k19-creation-01.zip — 24 files: 2K22 data/materials/inventory, 2K22 pilot converted ringbell/ring/belts, 2K19 creation slots (10) + NM 2K19 CAW parts/slots/categories/default costumes.
- crossgame-physics-jolt-01-01/02.zip — 61 files: held physics material (58, mhero/ppp) + Jolt vendor pin/license/wasm-compat.
- crossgame-endorphin-euphoria-systems-01-01/02.zip — 29 files: Endorphin guides rope/spear/wave1 + mendo-missing parts 1-4 + pull manifest, tools/endorphin registry/gates, wired BANNON_EUPHORIA/ACTIVERAGDOLL/MENDO_*/CONTACT/MOVEMENT/MODES/CROSSGAME_*/ARENAS_CROSSGAME/WEAPONS_2K/ZONING modules.

## Per-source held / already-wired-or-packed / newly packed (Bannon-game tree paths)
- WWE 2K26: held 7,319 path-matched files (moves bank 10,833 files under assets/moves total; reference GLB 219; audio 124; models 96). Already Savi-packed: anim26 56 bundles + base2k 9 + arena-shell 5 + zoning 4 + Dec26 props/CAM/dojo. Newly packed: systems/modes 33. Gap not packed this wave: 2K26 audio 124 files/74,191,760 B (crowd/bell/comm), reference GLB 219/99,469,752 B — held in repo, attach-split owed.
- WWE 2K22: held 33. Newly packed: pilot+data in 24-file pack. Gap: full 2K22 banks not held, pilot only.
- WWE 2K19: held 235 (reference GLB/textures 212/122,168,269 B, creation 10+). Newly packed: creation/NM data. Gap: reference 212 not attach-packed, split owed.
- Tekken 7: held 147 tekken-path files (creation parts tekken7 104/32,251,397 B + tekken 9, data 5, tools 6, converted clips 2). Already Savi-packed Dec20: Mishima dojo, show clips, King mesh/textures; Dec26 dojo materials/UV. Newly packed: data/tools 12. Gap: creation parts 113 not attach-packed.
- Tekken 8: 0 held in Bannon-game tree (honest zero; no tekken8 paths). Dojo textures 0/241 per f7dc597.
- GTA V/VI: 0 meshes/clips/solver values held; only 2 lawful-fetch docs. Euphoria: 1 wired module + spec + inject tool, module newly packed.
- UFC: 0 held. Street League: 0 held. Lyra: 0 held (UnrealBloomPass.js is post-processing, not Lyra). AEW: 0 held.
- Endorphin/M-Endorphin: held guides 7/13,648,846 B + manifest + tools 6. Newly packed all guides/tools + wired MENDO modules. Archive extraction still owed per memory (0/7,224 in M-Endorphin repo, not this tree).
- Wrestling Empire/MDickie: held 1,542 path-matched (audio 355, env models 87/117,592,977 B, props 92). Already packed: mdickie_layer.zip (15,148 B). Newly packed 353. Gap: env models 87 and music 94/15,192,195 B not attach-packed, split owed.
- God Within: held data 14/1,908,598 B, all newly packed.
- Fire Pro: held theme music 61/56,968,835 B, 0 newly packed — attach-split owed, named gap.
- Gang Beasts: held 2 census files only, no game material; packed. Human Fall Flat: held 2 catalogue files only; packed.
- Toribash: held 110, all newly packed.
- Overgrowth: already bundle-packed (overgrowth_anim_code.zip), not duplicated.
- Def Jam / No Mercy-VPW2 (talked-about cross material): DefJam registry newly packed via Tekken pack; VPW2 face-paint textures held in creation, not packed this wave.

## Savi attach order
1 systems-modes, 2 endorphin-euphoria, 3 physics-jolt, 4 tekken7-data, 5 wrestling-empire, 6 toribash, 7 godwithin-gang-hff, 8 wwe2k22-2k19. Verify each zip sha256 against INDEX.json before attach; CAM remains 5,278/14,999 until Savi wires linkage pack f78e618f — these packs do not change CAM count.
