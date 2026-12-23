# Lane O extraction — weapon banks + bakedfile01 audit (2026-12-22)

## Extracted + wired
- Weapon banks pulled from owner release `oracle-bf03-clips-2026-12-19`
  (mhvnsnt/physics-playground-pwa), sha256 verified vs bf03 manifest:
  MotionArea_15001_15032 (189 entries), MotionArea_15037_15340 (1,561),
  general_purpose/weapons (1,736). Total 3,486 entries / 158 motions.
- Parsed with AnimIT ClipBank format (16B records hash/size/offset,
  animationId u16@0x08, fps, tracks, frames). Wiring landed:
  `assets/data/weapon_anim_wiring.json` — every motion/clip ref +
  weapon-strike picks (chair/sledgehammer/running chair/downed/table/
  ladder/tombstone) with primary 73-track body clip where held.
  15085 Kendo + 15321 table-reversal are prop-track-only, labelled.
- Gate: `tools/2k26/weapon_bank_gate.py` PASS.
- Public-repo rule: refs/metrics only, no raw tracks landed. Decode
  per hash via AnimIT `--decodeclip` (native decoder) at build time.

## Hidden/workspace/storage audit
- No .cak / fg-*.bin anywhere on VM (maxdepth-3 home sweep).
- TEX: 10 files on VM = 5 unique (belt set), rest duplicates.
  2,451/2,456 still not held reachable.
- Rig GLB: held in repo `assets/characters/bannon/bannon_2k26rig.glb`
  (1,136,212 B) + Godot-proof copies (2,081,464 B) — web 404 is a
  path issue, sibling lane L1 owns the fix.
- Springboard banks: sibling lane L2 holds them locally, not duplicated.

## bakedfile01 42 entries — honest missing
ring.hkt/ring_break/ring_pole/AttackData.jsfb/skeletons/stage hkt
(42 entries, 1,152,574 B stored) NOT in any reachable release/repo;
only 2k22 decoded equivalents in repo. Re-extract needs Oracle
fg-01.bin stream (bakedfile01.cak deleted) — not reachable from
this VM, no substitute invented.

## Still owed
- AnimIT native decode of weapon picks -> playback gate (dotnet build)
- bakedfile01 Oracle re-extract (42 entries)
- TEX 2,451; springboard decode/wire (lane L2)

— Muse Cape (lane O)
