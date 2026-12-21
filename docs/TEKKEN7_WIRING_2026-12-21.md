# TEKKEN 7 wiring — Bannon-game (2026-12-21)

Owner owns TEKKEN 7 on Steam (app 389730, verified inventory). Before this lane:
0 Tekken hits / 0 rotsm hits / 0 strike clips wired in Bannon-game (code search).

## Held inventory (counted, not transcribed)
- `mhvnsnt/teardown-tekken7`: 6 files, DOCS grade only, no assets.
- `mhvnsnt/game-reverse-engineering` `teardown/tekken7-steam/tkdata/mothead/`:
  58 `*rotsm.arc`, 57 `*mot.bin`, 56 `*mot.json`, 53 `.mvl`, 59 `.nhb`, 59 `.vbn`
  (361 files / 922,781,054 bytes walked); `tkdata/list` 209 files, dictionary 5.
- Same repo `pakchunk0/manifest.json`: 200 `SK_CH_*` GLB meshes across 39 file
  codes (kin: 7), 622 textures. Stages: 0 in inventoried trees.
- `mhvnsnt/western-heart` `tools/anim/t7*`: 49 tools (decoder, clipmap, throw pairs);
  its bakes target WH rigs, not Bannon rigs.
Full counts: `assets/data/tekken7/inventory.json`.

## Wired now (file-proven)
- `tools/tekken7/t7_anim64.py` + `t7_clipmap.py` ported from western-heart
  (GPL-3.0 TKMovesets2 lineage kept in header), `tools/tekken7/fetch_banks.sh`
  exact GRE fetch+decode route for any of the 58 banks.
- kin bank decoded end-to-end this session: 2,787 moves, 1,138 rotsm clips +
  1,711 common clips, 2,665 rows decoded (0x64/0xC8), 552 damage rows,
  decode_errors 0. Registry `assets/data/tekken7/registry.json` (sha256-pinned
  sources), full file-named clipmap `assets/data/tekken7/king_clipmap.json`.
  Move/anim names are file-given only; none invented.
- Gate `tools/tekken7/gate.py`: 8/8 PASS.

## Honest FAIL / blocked
- Playable strike/throw in Bannon: NOT claimed. No file-proven bone map /
  joint-frame retarget from T7 clips to a Bannon rig exists yet; WH bakes are
  WH-rig only. Next: bone-map + per-frame cleanliness/contact/facing gate on
  one strike + one exact throw pair, then playable. Punch/chokeslam/collar-elbow
  and rainbow crowd untouched; HUD unchanged; no procedural stand-ins.
- 122 kin inline-bank rows: no held bank file. Stages: 0 held.
- Readable-pak block is NOT blocking clips (mothead banks readable in GRE);
  retail `pakchunk*.pak`/exe not on VM gates only re-extraction/stage/inline.
