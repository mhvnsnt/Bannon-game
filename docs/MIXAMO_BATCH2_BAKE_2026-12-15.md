# Mixamo batch 2 bake/land — rows 15-31 of the 49 (Pivot row 14 not in downloads), 2026-12-15

Owner explicit go-ahead Dec 15 2026 13:28 CST (same as batch 1,
docs/MIXAMO_BATCH1_BAKE_2026-12-15.md): run/bake/land Bannon-game tools
anyway. Base at lane start: Bannon-game main 3234300 (batch 1, bulk
66/102); pulled/rebase onto 98fcf9c (arena proof lane) before landing,
no file overlap with this lane.

## Count correction vs the batch-2 tasking (stated plainly)

The tasking said 19 files / bulk 66 -> 85/102. The downloads actually held
18 files, and only 17 of them are bulk-missing names:

- `Pivot.fbx` (row 14) was in neither download session
  (browser_downloads/sess-962299962/, sess-3611736881/ — searched both,
  plus the whole workspace; no Pivot FBX anywhere). It stays missing and
  is the first row of the next download batch.
- `Running.fbx` (plain) is NOT a missing bulk name: the archive already
  holds `assets/mocap/drive/running.fbx` + `assets/mocap/running.fbx`
  and the baked `assets/moves/clips/RUNNING.json.jgz` (dur 0.7 s,
  sha256 0dc38375f1da87a092118bf21be66863597191a324d52b457a1cd76d9010bac9,
  unchanged by this lane). The two Running downloads are the duplicate
  pair for row 19 `Running (1).fbx`: baked JSON byte-identical to each
  other (92,838 B, dur 0.6333 s) and different from the held RUNNING
  clip, so only `RUNNING__1_` landed — overwriting RUNNING with this
  variant would have regressed the held clip. The stripped
  `Running.fbx` was likewise not landed in assets/mocap/drive/, where it
  would shadow the archive running.fbx for future re-bakes. Its raw
  SHA-256 is recorded below; the animation itself is landed as
  `Running (1).fbx` / `RUNNING__1_`.

Real result: 17 new bulk names landed, bulk 66/102 -> **83/102**,
19 missing (Pivot + rows 32-49, Standing Taunt Battlecry .. Zombie
Punching).

## Counts before / after (denominators stated)

| Set | Before | After |
|---|---|---|
| Bulk loader names present | 66/102 (53 archive + 13 local stripped) | **83/102** = 53 archive + 30 local stripped in this repo |
| Bulk names still missing | 36 | 19 (Pivot row 14 + rows 32-49 of docs/MIXAMO_49_DOWNLOAD_LIST.md) |
| Archive FBX with baked clip | 196/202 | 196/202 — unchanged (these 17 were never in the archive) |
| Baked clip files in repo (assets/moves/clips/*.json.jgz) | 1,869 | 1,886 (+17 this lane) |
| clips_available.json names / keys | 2,368 / 2,215 | 2,385 / 2,232 (+17/+17, existing names/keys preserved, re-sorted) |
| Local stripped skeleton FBX | 13 files, 5,195,368 B | 30 files, 11,457,621 B (+17, 6,262,253 B) |

## Variant caveat — FLAGGED FOR OWNER SWAP

The browser lane took the first exact-title Mixamo tile per row. For these
rows that tile is a named variant, not necessarily the variant the original
bulk set held. Recorded exactly as downloaded; owner can swap any of them
by re-downloading a different variant tile and re-running the strip+bake:

| Row | File | Variant actually taken |
|---|---|---|
| 17 | `Punching.fbx` | Hook Punch Rear Hand |
| 19 | `Running (1).fbx` (and its duplicate source `Running.fbx`) | Leaning Back Or Forth |
| 20 | `Running Jump.fbx` | Jumping From A Sprint |
| 23 | `Skateboarding.fbx` | Idle |
| 31 | `Standing React Large From Left.fbx` | Hit Reaction With Bow |

Rows 15, 16, 18, 21, 22, 24-30 (Playing Drums, Punching Bag, Ready Idle,
Sad Walk, Singing, Snake Hip Hop Dance, Soccer Spin, Stable Sword Inward
Slash, Standard Run, Standing Block Start, Standing Cover To Cover,
Standing Melee Attack Horizontal): no variant caveat recorded.
Settings per download: With Skin (CH43 character), FBX Binary, 30 fps,
no keyframe reduction — hence ~43 MB per raw file.

## Verification side-by-side vs held bulk set (before baking)

Reference: landed batch-1 stripped `assets/mocap/drive/Jogging.fbx`
(itself verified against held archive walking.fbx/Boxing.fbx in batch 1).
All 18 downloads, parsed with the game's vendored r128 FBXLoader:
1 skinned mesh, **65 bones, bone name set identical to the reference**,
animation stacks `mixamo.com` (53 tracks, track name set identical) +
empty `Take 001` (0 tracks). Durations 0.5-15.2667 s (table below).
No rig-skip. Running duplicate verified by content: the two Running
downloads have different raw SHA-256 but byte-identical baked JSON.

## Bake

`node tools/mocap/bake_clips.cjs --only="<stem>"` per stem, 18 runs
(including plain Running, for the duplicate check above), real game page
in headless Chromium, game's own extractClipFromGLTF. Result: 18 baked,
0 skipped, 52 bones driven per clip, 24 keys each, exit 0 every run.
Landed form: gzip -9 -n of the baked JSON as
`assets/moves/clips/<KEY>.json.jgz` (17 clips; RUNNING not landed, see
count correction); bake index.json/core.json side outputs not landed,
same as batch 1.

## Raw FBX route: stripped skeleton landed

Raw With-Skin originals (~43 MB each) stay out of git, same as batch 1.
`tools/mocap/strip_fbx_skeleton.py` stripped the 17 landing files to
animation-only (6,262,253 B total). Lossless-for-bake proof:
re-baking the 17 stripped files with tools/mocap/bake_clips_node.cjs
produced JSON **byte-identical to the browser bake of the raw files,
17/17**. Landed at `assets/mocap/drive/<exact name>.fbx` in Bannon-game.
Full SHA-256 of every raw download is below, so the originals remain
identifiable/re-downloadable; browser download copies were deleted only
after the landing verified on origin.

## Landed rows (source -> stripped -> baked, side-by-side)

| Bake key | Source FBX | Raw bytes | Raw SHA-256 (12) | Stripped bytes | Stripped SHA-256 (12) | Dur (s) | JSON bytes | Landed .jgz bytes | .jgz SHA-256 (12) |
|---|---|---:|---|---:|---|---:|---:|---:|---|
| `PLAYING_DRUMS` | `Playing Drums.fbx` | 43513584 | `4c560a9840d8` | 350212 | `15f0550d21e0` | 4.7 | 93018 | 11196 | `978d75d49b19` |
| `PUNCHING_BAG` | `Punching Bag.fbx` | 43472624 | `0b465447b6e1` | 337644 | `41456a5dc68c` | 3.2333 | 92991 | 10929 | `db69d9c5a738` |
| `PUNCHING` | `Punching.fbx` | 43291728 | `6ccf6314768c` | 282172 | `89e70e3efd5e` | 1 | 93058 | 11035 | `01ab0f15cd90` |
| `READY_IDLE` | `Ready Idle.fbx` | 43407824 | `8fd2ee3384db` | 314028 | `15a09ee63c6d` | 2.5 | 93126 | 8627 | `f766927a015c` |
| `RUNNING__1_` | `Running (1).fbx` | 43282544 | `d6778cb9f376` | 293580 | `e624533ba57b` | 0.6333 | 92838 | 14719 | `dd24995f840e` |
| `RUNNING_JUMP` | `Running Jump.fbx` | 43312784 | `20249702206a` | 308844 | `4887d562bbfe` | 0.9 | 92911 | 17717 | `9b5c92269b8d` |
| `SAD_WALK` | `Sad Walk.fbx` | 43373888 | `14dc1af459e6` | 338124 | `6622a1260747` | 1.4667 | 92970 | 15470 | `bb7d66d625b6` |
| `SINGING` | `Singing.fbx` | 44180384 | `56b57eda8c28` | 686393 | `e849e0f3c071` | 13.9667 | 92691 | 14384 | `706ff17bda7d` |
| `SKATEBOARDING` | `Skateboarding.fbx` | 43314416 | `8601abd1a3e2` | 304860 | `1f898fc2fb61` | 1 | 91982 | 12779 | `8def39f094fb` |
| `SNAKE_HIP_HOP_DANCE` | `Snake Hip Hop Dance.fbx` | 44340368 | `a2dd96115558` | 795224 | `6ecd37944016` | 15.2667 | 93168 | 13644 | `42a990b268e8` |
| `SOCCER_SPIN` | `Soccer Spin.fbx` | 43356176 | `fc4d519999f2` | 331644 | `5730aefa4ddb` | 1.2667 | 92829 | 17860 | `edad254ff49a` |
| `STABLE_SWORD_INWARD_SLASH` | `Stable Sword Inward Slash.fbx` | 43388928 | `7d35eac00b3f` | 311980 | `13e3dab6fb23` | 2.2 | 93073 | 11358 | `dd3914bf8679` |
| `STANDARD_RUN` | `Standard Run.fbx` | 43292304 | `9c6d780e08d4` | 297724 | `2fbac39ff839` | 0.7333 | 93035 | 17250 | `d9dc350cb91f` |
| `STANDING_BLOCK_START` | `Standing Block Start.fbx` | 43380832 | `f9483808b248` | 343196 | `fe7bada12a9d` | 0.5 | 93182 | 17211 | `0bd650e3158f` |
| `STANDING_COVER_TO_COVER` | `Standing Cover To Cover.fbx` | 43333856 | `43ee7906bac7` | 313068 | `82e035687198` | 1.2 | 91365 | 16368 | `1761b8f39419` |
| `STANDING_MELEE_ATTACK_HORIZONTAL` | `Standing Melee Attack Horizontal.fbx` | 43443360 | `37e6f23d9ffa` | 355180 | `77d677604db6` | 2.4 | 92918 | 12648 | `40070ea321d6` |
| `STANDING_REACT_LARGE_FROM_LEFT` | `Standing React Large From Left.fbx` | 43307936 | `e825ce6c56e7` | 298380 | `3181f59a229f` | 1 | 93157 | 14059 | `99ca205a08f0` |

Full raw SHA-256 (manifest+hash record for the deleted download copies):
Playing Drums 4c560a9840d844beddba286954de0e5dba553d0fa8a3512ae131466d92f96e7e;
Punching Bag 0b465447b6e16ce69d6e6fbb72c022f8224d2cd9dfa5149f1f3d7426a64bd0f0;
Punching 6ccf6314768cf126db47bb3012b4662cc3ede399c0769528f630e8c0cc08ea5b;
Ready Idle 8fd2ee3384db99c9aebd5d2842b60d8b3cfbb181c882597123d5042c9801bf33;
Running (1) d6778cb9f37640afc7e9d469c9df04314cb32a1f0981b64b71a61d206c303316;
Running Jump 20249702206a4b3a2e3268de68264db15dc3114061c12bb67fd952d2266fd271;
Sad Walk 14dc1af459e65090ccc51cba860bde8218db84fa94609a59081b6e5f4237b4dc;
Singing 56b57eda8c2889a30a3fb38b1f014e573272c3b7cde5b77762677e6f30d38942;
Skateboarding 8601abd1a3e2dcdbd8aa299455cee88317aa3ebc3161a21de5f675dabe9c6a21;
Snake Hip Hop Dance a2dd96115558525036d9223e30e0087657d24f30f93a3d831d11f20f0146208d;
Soccer Spin fc4d519999f2dc65261adf680eb1e9593b0f9056ef794bb96358f438288cacc8;
Stable Sword Inward Slash 7d35eac00b3fc2b4f5ab051ef8bf263cdc3afc7ce7c769927819172356bcdd19;
Standard Run 9c6d780e08d4d1a0533c662aae429653e6e61d3e872bef35bc6c9e4a5a5cb382;
Standing Block Start f9483808b248194013dc4eb3b29df1f835744755ab8750e7c6714cf738f4cf32;
Standing Cover To Cover 43ee7906bac738590648085a1404171297904cac8dc8508038008e374f8f49e1;
Standing Melee Attack Horizontal 37e6f23d9ffa44e4177dd0061643352c7db5668150e7700d6a8daca73d494dbb;
Standing React Large From Left e825ce6c56e7c19d9fe8253ea680b3dd525ef0bd4be1087f0c23ae7c24527f3f;
Running (duplicate source for Running (1), not landed) c82401923d5bb5faec5f7f91e64e6e4874ce616ab81f7e316fd65804391dedc7.

## Also landed in this lane

- `assets/mocap/mocap-manifest.json` regenerated with
  scripts/gen_mocap_manifest.cjs (scans local drive): bulk 83/102,
  missing 19, local stripped 30, baked_clips_in_repo 1,886; `--check`
  passes.
- `assets/moves/clips_available.json`: 2,385 names / 2,232 keys.
- `docs/WIRING_AUDIT_BOARD_2026-12-15.md` mocap row updated. Mocap %
  held at 60%: bulk is 83/102 and movement/video proof of these clips
  in a match is still owed — percentages move only on proof.

## Ranked next steps

1. Browser lane: Pivot (row 14) + rows 32-49 (19 files) per
   docs/MIXAMO_49_DOWNLOAD_LIST.md, recording the variant tile taken per
   row; strip+bake the same way -> bulk 102/102.
2. Owner variant swap call on the 5 flagged rows above (plus batch 1's 7).
3. Boot probe + video proof: batch 1+2 keys playing baked in a match,
   zero clip 404s for them; then mocap % can move.
4. DIVING_HEADBUTT_GABLE__RECV from the 2K26 paired-track material,
   identified from the actual files, never fabricated (unchanged).
