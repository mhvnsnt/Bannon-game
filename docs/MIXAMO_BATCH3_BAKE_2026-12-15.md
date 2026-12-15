# Mixamo batch 3 bake/land — rows 32-49 of the 49 (Pivot row 14 still missing), 2026-12-15

Owner explicit go-ahead Dec 15 2026 13:28 CST verbatim: "Yes, go ahead and
build/boot/record and bake/land with Bannon-game tools anyway" (same as
batches 1-2, docs/MIXAMO_BATCH1_BAKE_2026-12-15.md,
docs/MIXAMO_BATCH2_BAKE_2026-12-15.md). Downloads: 19 FBX in
browser_downloads/sess-3611736881/ (rows 32-37) + sess-1070022603/
(rows 38-49 + plain Walking duplicate). Bake base: Bannon-game main
a88d322; landed rebased onto 134ee06 (arena/roster/move-bank/alt-source
lanes landed meanwhile, no file overlap with this lane except the shared
board/clips_available, both regenerated/merged on the new base).
Workspace disk quota was full (119 GB, other lanes), so this lane baked
in /tmp scratch with the repo's own tools extracted from origin/main and
landed via the GitHub git-data API (blobs/tree/commit, non-force ref
update) — same files, same hashes as a local commit; no raw ~800 MB
dump in git. Old mhvnsnt/Bannon untouched (read-only archive).

## Exact manifest math (verified, not assumed)

Rows 32-49 of docs/MIXAMO_49_DOWNLOAD_LIST.md = 18 titles. 19 files
downloaded = those 18 + 1 duplicate download (plain `Walking.fbx`):

- `Walking (1).fbx` (row 45, `WALKING__1_`) and `Walking Backwards (1).fbx`
  (row 47, `WALKING_BACKWARDS__1_`) are the duplicate-download rows: each
  was downloaded twice under the plain title and one copy renamed to the
  exact `(1)` name. Verified by content: the two Walking downloads bake
  to byte-identical JSON (91,413 B, dur 1.0333 s) and the two Walking
  Backwards downloads bake byte-identical (93,122 B, dur 1.2 s), so
  `WALKING__1_`/`WALKING_BACKWARDS__1_` carry the same animation as their
  plain twins, exactly as the duplicate rows intend.
- Plain `Walking.fbx` is NOT a missing bulk name: the archive already
  holds `assets/mocap/walking.fbx` (367,345 B) and the baked
  `assets/moves/clips/WALKING.json.jgz` (dur 1.0333 s, held JSON sha256
  dc0f4a1988fb...). This download is the Swagger variant (caveat below):
  same duration, different bytes (JSON sha256 24f1e89c5f94...), so only
  `WALKING__1_` landed — overwriting WALKING would have regressed the
  held clip, same call as plain Running in batch 2. Its raw SHA-256 is
  recorded below; the animation itself is landed as `Walking (1).fbx`.
- Plain `Walking Backwards.fbx` (row 48) and `Walking Backward.fbx`
  (row 46) ARE missing bulk names and both landed, distinct from
  `Walk Backward.fbx` (row 43): Walk Backward vs Walking Backward bake
  to different JSON (92,936 B vs 93,010 B, both dur 1.2333 s).

Real result: 18 new bulk names landed, bulk 83/102 -> **101/102**,
1 missing: `Pivot.fbx` (row 14, browser lane fetching separately).

## Counts before / after (denominators stated)

| Set | Before | After |
|---|---|---|
| Bulk loader names present | 83/102 (53 archive + 30 local stripped) | **101/102** = 53 archive + 48 local stripped in this repo |
| Bulk names still missing | 19 | 1 (Pivot row 14) |
| Archive FBX with baked clip | 196/202 | 196/202 — unchanged (these 18 were never in the archive) |
| Baked clip files in repo (assets/moves/clips/*.json.jgz) | 2,078 | 2,096 (+18 this lane; manifest count also catches up clips other lanes landed since batch 2) |
| clips_available.json names / keys | 2,577 / 2,424 | 2,595 / 2,442 (+18/+18, existing names/keys preserved, re-sorted) |
| Local stripped skeleton FBX | 30 files, 11,457,621 B | 48 files, 18,634,878 B (+18, 7,177,257 B) |

## Variant caveat — FLAGGED FOR OWNER SWAP

The browser lane took the first exact-title Mixamo tile per row. For
these rows that tile is a named variant, not necessarily the variant
the original bulk set held. Recorded exactly as downloaded; owner can
swap any of them by re-downloading a different variant tile and
re-running the strip+bake:

| Row | File | Variant actually taken |
|---|---|---|
| 32 | `Standing Taunt Battlecry.fbx` | Battlecry With Axe |
| 33 | `Standing Turn Right 90.fbx` | axe version |
| 34 | `Standing Walk Left.fbx` | axe version |
| 36 | `Swinging.fbx` | One Arm Swing Platform |
| 43 | `Walk Backward.fbx` | Sad Disposition |
| 45 | `Walking (1).fbx` (and its duplicate source `Walking.fbx`) | Swagger |
| 49 | `Zombie Punching.fbx` | Right Hand |

Rows 35, 37-42, 44, 46-48 (Strut Walking, Sword And Shield Attack,
Sword And Shield Power Up, Terrified, Treadmill Running, Two Handed
Sword Death, Unarmed Idle Looking Ver. 2, Walk Crouching Backward
Right, Walking Backward, Walking Backwards (1), Walking Backwards):
no variant caveat recorded. Settings per download: With Skin (CH43
character), FBX Binary, 30 fps, no keyframe reduction — hence ~43 MB
per raw file (783,237,904 B for the 18 landed rows).

## Verification side-by-side vs held bulk set (before baking)

Reference: landed batch-1 stripped `assets/mocap/drive/Jogging.fbx`
(itself verified against held archive walking.fbx/Boxing.fbx in
batch 1). All 19 downloads, parsed with the game's vendored r128
FBXLoader: 1 skinned mesh, **65 bones, bone name set identical to the
reference**, animation stacks `mixamo.com` (53 tracks, track name set
identical) + empty `Take 001` (0 tracks). Durations 1.0-20 s (table
below). No rig-skip.

## Bake

`node tools/mocap/bake_clips.cjs --only="<stem>"` per stem, 19 runs
(including plain Walking, for the duplicate check above), real game
page in headless Chromium, game's own extractClipFromGLTF. Result:
19 baked, 0 skipped, 52 bones driven per clip, 24 keys each, exit 0
every run. Landed form: gzip -9 -n of the baked JSON as
`assets/moves/clips/<KEY>.json.jgz` (18 clips, 254,443 B total;
plain WALKING not landed, see manifest math); bake index.json/core.json
side outputs not landed, same as batches 1-2.

## Raw FBX route: stripped skeleton landed

Raw With-Skin originals (~43 MB each) stay out of git, same as batches
1-2. `tools/mocap/strip_fbx_skeleton.py` stripped the 18 landing files
to animation-only (7,177,257 B total, kept per file: 65 Model + 65
NodeAttribute + 183 AnimationCurveNode + 159 AnimationCurve).
Lossless-for-bake proof: re-baking the 18 stripped files with
tools/mocap/bake_clips_node.cjs produced JSON **byte-identical to the
browser bake of the raw files, 18/18**. Landed at
`assets/mocap/drive/<exact name>.fbx` in Bannon-game. Full SHA-256 of
every raw download is below, so the originals remain
identifiable/re-downloadable; browser download copies were deleted
only after the landing verified on origin.

## Landed rows (source -> stripped -> baked, side-by-side)

| Row | Bake key | Source FBX | Raw bytes | Raw SHA-256 (12) | Stripped bytes | Stripped SHA-256 (12) | Dur (s) | JSON bytes | Landed .jgz bytes | .jgz SHA-256 (12) |
|---|---|---|---:|---|---:|---|---:|---:|---:|---|
| 32 | `STANDING_TAUNT_BATTLECRY` | `Standing Taunt Battlecry.fbx` | 43489120 | `2d51e522304e` | 376604 | `464f9eb48b9b` | 2.8333 | 93006 | 14037 | `1aaf1deccb37` |
| 33 | `STANDING_TURN_RIGHT_90` | `Standing Turn Right 90.fbx` | 43370064 | `1ba1ec784175` | 324940 | `eb32a865acff` | 1.6333 | 92925 | 14215 | `7eac2930875a` |
| 34 | `STANDING_WALK_LEFT` | `Standing Walk Left.fbx` | 43329280 | `1132240704b8` | 306620 | `2a8f451a8cc2` | 1.2333 | 93097 | 12945 | `514b03f216c9` |
| 35 | `STRUT_WALKING` | `Strut Walking.fbx` | 43326832 | `22bffb05c5a5` | 292940 | `a86ba049c284` | 1.4333 | 93028 | 10767 | `3ed895c046c4` |
| 36 | `SWINGING` | `Swinging.fbx` | 43436544 | `3cefb37aba1d` | 372700 | `9dadb198244d` | 1.9667 | 93136 | 16373 | `7d99896929c6` |
| 37 | `SWORD_AND_SHIELD_ATTACK` | `Sword And Shield Attack.fbx` | 43339504 | `59fb213b3260` | 313100 | `5c42090e2d49` | 1.3 | 92877 | 12353 | `9ca99a4907f3` |
| 38 | `SWORD_AND_SHIELD_POWER_UP` | `Sword And Shield Power Up.fbx` | 43402432 | `0029101444f8` | 316124 | `f27b53be543c` | 2.3667 | 93091 | 11075 | `71195b8fc961` |
| 39 | `TERRIFIED` | `Terrified.fbx` | 44739904 | `886b333ffe6b` | 1029805 | `136ce7f6ff00` | 20 | 93133 | 14791 | `694d4be01cdd` |
| 40 | `TREADMILL_RUNNING` | `Treadmill Running.fbx` | 43906880 | `bce24e60adf1` | 608724 | `519a7c5eee22` | 7.8667 | 93042 | 15310 | `23006435bf46` |
| 41 | `TWO_HANDED_SWORD_DEATH` | `Two Handed Sword Death.fbx` | 43444368 | `9885d7fda4ba` | 356188 | `8ca7ac99da0c` | 2.4 | 93134 | 12785 | `ea03da4db534` |
| 42 | `UNARMED_IDLE_LOOKING_VER__2` | `Unarmed Idle Looking Ver. 2.fbx` | 43884544 | `6efd68a85778` | 587636 | `0820937ea8c9` | 7.8333 | 92987 | 14396 | `a36c002f54c6` |
| 43 | `WALK_BACKWARD` | `Walk Backward.fbx` | 43347920 | `a9eacb10d3b1` | 325260 | `ce9388d58304` | 1.2333 | 92936 | 15300 | `93f90bce1919` |
| 44 | `WALK_CROUCHING_BACKWARD_RIGHT` | `Walk Crouching Backward Right.fbx` | 43292016 | `84b668f17374` | 282460 | `099e94404a26` | 1 | 92847 | 11220 | `78d975329927` |
| 45 | `WALKING__1_` | `Walking (1).fbx` | 43314512 | `bea07678fd7e` | 303084 | `9bfa33c69877` | 1.0333 | 91413 | 15230 | `b84341f9e3b5` |
| 46 | `WALKING_BACKWARD` | `Walking Backward.fbx` | 43347920 | `576f047f40ba` | 325260 | `bc82436aafa0` | 1.2333 | 93010 | 16833 | `de3af15b4e7f` |
| 47 | `WALKING_BACKWARDS__1_` | `Walking Backwards (1).fbx` | 43346816 | `f06729957325` | 326028 | `5a9374cebada` | 1.2 | 93122 | 17488 | `15e602cf3499` |
| 48 | `WALKING_BACKWARDS` | `Walking Backwards.fbx` | 43346816 | `bd40cb47f71e` | 326028 | `4b97a1ecdcac` | 1.2 | 93122 | 17488 | `15e602cf3499` |
| 49 | `ZOMBIE_PUNCHING` | `Zombie Punching.fbx` | 43572432 | `31e75f52f3eb` | 403756 | `4097cd685ceb` | 3.8333 | 91889 | 11837 | `597d9ace9969` |

Full raw SHA-256 (manifest+hash record for the deleted download copies):
Standing Taunt Battlecry 2d51e522304e42bcaedaaed6bde3cc76d4a5f953af960b8266d4c3354bd276e0;
Standing Turn Right 90 1ba1ec784175b6c5f7d619bae9ae46c80d340a80b492f95c73ecf1e47fce0adc;
Standing Walk Left 1132240704b84b95c3da166c5b8c28342d58035f14c9088ce5b15f4ec9704871;
Strut Walking 22bffb05c5a5f3eb2e446858f1e67dbb3a9462ae3a635ff24f2d30b484c7a28c;
Swinging 3cefb37aba1d1a40e573bb5c4b7b7686098626f9d286e4cc5e0dc3d55422e18b;
Sword And Shield Attack 59fb213b32608b0b95ffa74b0bc5b7210df8baf90143c4618addbf6384dcfd2a;
Sword And Shield Power Up 0029101444f8241f7b57ded2be75ce1d59d387cc404a16789befe26072a6943d;
Terrified 886b333ffe6b8f918e2538c0e92cb80e3d66bcfdaf2d51f9817ca40e2266fd77;
Treadmill Running bce24e60adf17cbd2dc3460ad25f7cf6a3c15616a985b832bd1ffc28b322ed57;
Two Handed Sword Death 9885d7fda4ba7f0900f2227767be2096dd5cb5f1163fa43e9ab2905e999905ae;
Unarmed Idle Looking Ver. 2 6efd68a857783098547d88811dfc8780ce887de5af56b64f70ad8b1cc0e3eb50;
Walk Backward a9eacb10d3b17b66eda08a7d719ce3e7d0adfbd6c67adc961ea57729eed71f47;
Walk Crouching Backward Right 84b668f17374ad2aedbc7217143c72cc46039ee3da59027848adab37286b2827;
Walking (1) bea07678fd7e6ccb2ddb6c092b0265a99c97ce61a5f1e6eff96edc06fe78fdc0;
Walking Backward 576f047f40bad24793520ad8ef33ee0203b06ea8425c3165a41de825961b72ab;
Walking Backwards (1) f06729957325ba7caf185377b9092e2bae92a02e904180044996235f2e804111;
Walking Backwards bd40cb47f71e2cb044c0243eb342db2c1f26e5e547e4da93088c2bf66f4b0970;
Zombie Punching 31e75f52f3ebf3c1d6d220ee8ea07b36c2dae3fe51ad95bce6fafb6eb1696b3f;
Walking (duplicate source for Walking (1), not landed) 67908a96b958f596798858f3052780827177068bba7f4aae36422b0193b58646.

## Also landed in this lane

- `assets/mocap/mocap-manifest.json` regenerated with
  scripts/gen_mocap_manifest.cjs: bulk 101/102, missing 1 (Pivot),
  local stripped 48, baked_clips_in_repo 2,096; `--check` passes.
- `assets/moves/clips_available.json`: 2,595 names / 2,442 keys.
- `docs/WIRING_AUDIT_BOARD_2026-12-15.md` mocap row updated. Mocap %
  held at 60%: bulk is 101/102 and movement/video proof of these clips
  in a match is still owed — percentages move only on proof.

## Ranked next steps

1. Browser lane: Pivot (row 14) per docs/MIXAMO_49_DOWNLOAD_LIST.md,
   recording the variant tile taken; strip+bake the same way ->
   bulk 102/102.
2. Owner variant swap call on the 7 flagged rows above (plus batch 1's
   7 and batch 2's 5).
3. Boot probe + video proof: batch 1+2+3 keys playing baked in a
   match, zero clip 404s for them; then mocap % can move.
4. DIVING_HEADBUTT_GABLE__RECV paired receiver (move-bank lane has
   identified it as motion 45282; extraction/landing is that lane's).
