# Mocap bake — 29 unbaked keys, 2026-12-15 (Lane 2)

Owner approval Dec 15 2026 to run/build Bannon-game code and bake tools on
this machine (relayed in lane brief; not re-asked). Base: Bannon-game main
3753f47 at lane start (lane 4 landed 12d51d9 during this lane; clips_available
and board changes below are re-applied on top of that, no lane-4 work touched).

## Counts before / after (denominators stated)

| Set | Before | After |
|---|---|---|
| Bulk loader names present in archive | 53/102 (52.0%) | 53/102 — unchanged until Mixamo 49 download (docs/MIXAMO_49_DOWNLOAD_LIST.md) |
| Archive FBX with baked clip | 154/202 (76.2%) | **196/202 (97.0%)** |
| Archive FBX without baked clip | 48 files / 29 keys | 6 files / 6 keys, all character rigs with no animation track (below) |
| Baked clip files in repo (assets/moves/clips/*.json.jgz stems) | 1,769 at 3753f47 (+16 VPW2 in 12d51d9 = 1,785) | 1,808 (+23 this lane) |
| clips_available.json names / keys | 2,284 / 2,131 at 12d51d9 | 2,307 / 2,154 (+23/+23, 0 removed; 499 NM_* preserved) |

`jumping up` (574 equip slots) and `Body Block` (320 slots) — the two phantom
clips named in clips_available.json's own note — now have real baked files
(JUMPING_UP, BODY_BLOCK), so those slots stop falling back to procedural.

## What was baked (23 keys) — source row -> landed row, side-by-side

Every source FBX was fetched from old mhvnsnt/Bannon by git blob SHA from
mocap-manifest.json and verified: 48/48 files, byte size AND git blob SHA
match the manifest row (0 mismatches) before baking. Landed clip format is
the shipped one: gzip JSON {dur, keys:[{t, pose, bones, morphs}]},
24 sampled keys, 52 bones driven per clip, loader fetches
assets/moves/clips/<KEY>.json.jgz first (uppercase key, case-exact).

| Bake key | Source FBX (archive mhvnsnt/Bannon) | Src bytes | Src blob | Dur (s) | Keys | Bones | JSON bytes | Landed .jgz bytes |
|---|---|---:|---|---:|---:|---:|---:|---:|
| `BODY_BLOCK` | `assets/mocap/drive/Body Block.fbx` | 2125120 | `4971a14e2eef` | 3.4333 | 24 | 52 | 91889 | 15459 |
| `COVER_TO_STAND` | `assets/mocap/cover to stand.fbx` | 407809 | `fcb03d705e41` | 1.5 | 24 | 52 | 88403 | 15920 |
| `COVER_TO_STAND__2_` | `assets/mocap/cover to stand (2).fbx` | 397553 | `cee12fe76efb` | 1.1333 | 24 | 52 | 89230 | 15407 |
| `CROUCHED_SNEAKING_LEFT` | `assets/mocap/crouched sneaking left.fbx` | 386977 | `0a7db262f7e9` | 1.2667 | 24 | 52 | 89583 | 15612 |
| `CROUCHED_SNEAKING_RIGHT` | `assets/mocap/crouched sneaking right.fbx` | 374513 | `4751942e5839` | 1.0667 | 24 | 52 | 89165 | 15774 |
| `FALLING_IDLE` | `assets/mocap/falling idle.fbx` | 348961 | `2e025a78dd85` | 0.7 | 24 | 52 | 87519 | 13507 |
| `FALLING_TO_ROLL` | `assets/mocap/falling to roll.fbx` | 435505 | `4bc406aa2fdf` | 1.4667 | 24 | 52 | 89463 | 15075 |
| `HARD_LANDING` | `assets/mocap/hard landing.fbx` | 456017 | `c7967d61c03c` | 2 | 24 | 52 | 88254 | 14029 |
| `IDLE__2_` | `assets/mocap/idle (2).fbx` | 851729 | `2076ec3a0371` | 9.9 | 24 | 52 | 89408 | 13534 |
| `IDLE__3_` | `assets/mocap/idle (3).fbx` | 552673 | `f57e6fa186cf` | 3.2333 | 24 | 52 | 89388 | 15281 |
| `IDLE__4_` | `assets/mocap/idle (4).fbx` | 449537 | `097e3a9c388a` | 2.5667 | 24 | 52 | 89646 | 10489 |
| `IDLE__5_` | `assets/mocap/idle (5).fbx` | 439569 | `1c78f45934d1` | 2.2667 | 24 | 52 | 89143 | 12175 |
| `INJURED_JOG` | `assets/mocap/drive/Injured Jog.fbx` | 2111984 | `9fda8a94362f` | 3.6667 | 24 | 52 | 87957 | 13543 |
| `JUMPING_UP` | `assets/mocap/jumping up.fbx` | 338113 | `1429b7a4d245` | 0.2333 | 24 | 52 | 89496 | 15570 |
| `LEFT_COVER_SNEAK` | `assets/mocap/left cover sneak.fbx` | 369697 | `3c058d69e177` | 1.1333 | 24 | 52 | 89224 | 14346 |
| `LEFT_TURN` | `assets/mocap/left turn.fbx` | 357057 | `17ba64eb7133` | 1.0333 | 24 | 52 | 89423 | 13857 |
| `RIGHT_COVER_SNEAK` | `assets/mocap/right cover sneak.fbx` | 372497 | `25e731ffa90a` | 1.1333 | 24 | 52 | 89611 | 14461 |
| `RIGHT_TURN` | `assets/mocap/right turn.fbx` | 359937 | `400cba5739ad` | 1.0333 | 24 | 52 | 89486 | 14611 |
| `RUNNING` | `assets/mocap/running.fbx` | 338305 | `0244fcdbd30e` | 0.7 | 24 | 52 | 89521 | 15203 |
| `RUN_TO_STOP` | `assets/mocap/run to stop.fbx` | 346257 | `25baae5bee12` | 0.8667 | 24 | 52 | 87946 | 15503 |
| `STAND_TO_COVER` | `assets/mocap/stand to cover.fbx` | 374833 | `2e1dc91a98f9` | 1.1333 | 24 | 52 | 89045 | 15935 |
| `STAND_TO_COVER__2_` | `assets/mocap/stand to cover (2).fbx` | 383873 | `93e16f9acc66` | 1.2667 | 24 | 52 | 89117 | 15775 |
| `WALKING` | `assets/mocap/walking.fbx` | 367345 | `84e580b78ca2` | 1.0333 | 24 | 52 | 88848 | 15345 |

Source-copy rule, measured: the 19 drive/ copies of the locomotion set fail
the vendored r128 FBXLoader parse (`Unknown property type`); their root
duplicates parse clean and were baked instead (src column shows which copy).
Body Block and Injured Jog baked from drive/ — their real capture is the
second animation stack (animations[0] is empty: dur 0, 0 tracks;
animations[1]: 53 tracks), which the old bake tool never reached.

## Skipped (6 keys) — rigs, not captures, recorded not forced

| Key | Source | Measured verdict |
|---|---|---|
| ANDRADE_EL_IDOLO | drive/Andrade_El_Idolo.fbx 2,637,952 B | no animation track (612 bones, 11 meshes — character rig) |
| ANDRADE_MASK | drive/Andrade_Mask.fbx 192,320 B | no animation track |
| ARCEE_G1 | drive/arcee G1.fbx 16,389,788 B | no animation track |
| BRIAN_CAGE | drive/Brian_Cage.fbx 2,429,184 B | no animation track |
| CHRIS_JERICHO | drive/Chris_Jericho.fbx 2,991,360 B | no animation track |
| X_BOT | X Bot.fbx 1,750,033 B | duration 0.033s — T-pose rig, not a capture |

These 6 are the whole remaining fbx_without_baked_clip count. They should
not be banked as clips; if their bodies are wanted they belong in the model
trees, not the clip bank.

## Pipeline: what broke, what was fixed small

Existing pipeline: tools/mocap/bake_clips.cjs (in old Bannon, now also landed
here) runs the real game page in headless Chromium and calls the game's own
extractClipFromGLTF, so output matches runtime conversion. Fixes applied to
it in this lane, each measured:
1. Best-track pick: animations[0] -> stack with most tracks (Body Block /
   Injured Jog were baking 0 bones before).
2. Copy fallback: drive/ parse failure -> root duplicate (19 locomotion files).
3. Rig gate: duration < 0.1s skipped with reason (X Bot T-pose).
4. Page-load: waitUntil commit + angle/swiftshader flags (domcontentloaded
   never fired); render-loop stop + 180s per-attempt timeout.
Even so, the browser route starved on this machine: page.evaluate timed out
at 180s on falling idle (both copies), ~30s+ per clip otherwise. So this lane
also landed tools/mocap/bake_clips_node.cjs: same conversion, Node host —
vendored three r128/FBXLoader/fflate verbatim, extractClipFromGLTF/NEUTRAL/
MOCAP_BONE_MAP/_interpTrack sliced verbatim from BANNON_v150.src.html at
runtime, compaction sliced verbatim from bake_clips.cjs. Full 29-key bake:
~22 s.

Side-by-side proof the Node host is the same bake (base-exact check):
- BOXING: Node-baked JSON identical byte-for-byte to gunzipped landed
  assets/moves/clips/BOXING.json.jgz (92,194 B, dur 1.7333, 24 keys).
- WALKING / RUNNING / JUMPING_UP / STAND_TO_COVER__2_: Node output identical
  byte-for-byte to the browser-baked outputs from bake_clips.cjs in this lane
  (88,848 / 89,521 / 89,496 / 89,117 B).

## Also landed in this lane

- docs/MIXAMO_49_DOWNLOAD_LIST.md — browser-ready list for the 49 missing
  bulk FBX (repo re-search 0/49, exact names/settings) + the exact
  DIVING_HEADBUTT_GABLE__RECV need (paired receiver track absent in both
  repos; FLYING_HEADBUTT__RECV is a different clip, not a substitute;
  do not fabricate from the attacker clip).
- assets/mocap/mocap-manifest.json regenerated (scripts/gen_mocap_manifest.cjs):
  fbx_with_baked_clip 154 -> 196, without 48 -> 6, bulk still 53/102,
  bulk_missing_names still the exact 49.
- assets/moves/clips_available.json regenerated on top of 12d51d9:
  2,284 -> 2,307 names, 2,131 -> 2,154 keys, 0 removed.
- docs/WIRING_AUDIT_BOARD_2026-12-15.md mocap row updated with these counts.
  Mocap % held at 60%: bulk is still 53/102 and movement/video proof of the
  new clips in a match is still owed — percentages move only on proof.

## Ranked next steps

1. Browser lane: Mixamo 49 download per docs/MIXAMO_49_DOWNLOAD_LIST.md ->
   bake (node tool, seconds) -> bulk 102/102.
2. Boot probe + video proof: BODY_BLOCK/JUMPING_UP slots playing baked, zero
   clip 404s except DIVING_HEADBUTT_GABLE__RECV; then mocap % can move.
3. DIVING_HEADBUTT_GABLE__RECV from the 2K26 paired-track material, identified
   from the actual files (file-given motion id), never fabricated.
4. Decide the 6 rig FBX home (model trees vs archive-only); they are not clips.
