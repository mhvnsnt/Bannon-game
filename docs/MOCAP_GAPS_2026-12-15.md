# Mocap gaps — 2026-12-15

Lane: Bannon 100%, mocap gaps. Method: GitHub API read-only (no clone, no repo
code run). Sources: `docs/MOCAP_WIRING_2026-12-14.md` and
`assets/mocap/mocap-manifest.json` in mhvnsnt/Bannon-game at ca4c48f,
`assets/moves/clips_available.json`, archive `tools/mocap/bake_clips.cjs`
(read as plain text), directory listings + code search in the owner's other
repos. File-given names only; nothing renamed or invented.

## Denominators (measured, from mocap-manifest.json counts)

| Set | Count |
|---|---|
| Bulk loader names (ASSETS 78 + COMBAT_CLIPS 27, unique) | 102 |
| …present in archive `assets/mocap` | 53 (52.0%) |
| …missing everywhere (`bulk_missing_names`) | 49 (48.0%) |
| Archive mocap files / FBX | 206 / 202 |
| Archive FBX with a baked clip in this repo | 154 / 202 (76.2%) |
| Archive FBX without a baked clip | 48 / 202 (23.8%), 49,268,448 bytes, 29 unique bake keys |
| Baked clips in this repo (`assets/moves/clips/*.json.jgz`) | 1,616 |
| `clips_available.json` listed keys (stale, 2026-11-21) | 2,113 |

Honest mocap completeness: bulk-named coverage 53/102 = 52.0%; archive FBX
baked coverage 154/202 = 76.2%. The 49 and the 48 are different sets (names
with no file at all vs files with no baked clip); they do not overlap except
that `walking.fbx`/`running.fbx`/`Body Block.fbx` are present-but-unbaked.
Note: the Dec 14 doc text says "51 exist nowhere"; the manifest (generated
after the walking/running case fix) says 49. 49 is the current number.

## The 49 missing FBX (exact `bulk_missing_names`)

1. `Fist Fight A.fbx`
2. `Flair.fbx`
3. `Goalkeeper Catch.fbx`
4. `Inverted Double Kick To Kip Up.fbx`
5. `Jogging.fbx`
6. `Jump Attack.fbx`
7. `Jump.fbx`
8. `Jumping Down.fbx`
9. `Jumping.fbx`
10. `Kick To The Groin (1).fbx`
11. `Kick To The Groin.fbx`
12. `Mma Kick.fbx`
13. `Mutant Roaring.fbx`
14. `Pivot.fbx`
15. `Playing Drums.fbx`
16. `Punching Bag.fbx`
17. `Punching.fbx`
18. `Ready Idle.fbx`
19. `Running (1).fbx`
20. `Running Jump.fbx`
21. `Sad Walk.fbx`
22. `Singing.fbx`
23. `Skateboarding.fbx`
24. `Snake Hip Hop Dance.fbx`
25. `Soccer Spin.fbx`
26. `Stable Sword Inward Slash.fbx`
27. `Standard Run.fbx`
28. `Standing Block Start.fbx`
29. `Standing Cover To Cover.fbx`
30. `Standing Melee Attack Horizontal.fbx`
31. `Standing React Large From Left.fbx`
32. `Standing Taunt Battlecry.fbx`
33. `Standing Turn Right 90.fbx`
34. `Standing Walk Left.fbx`
35. `Strut Walking.fbx`
36. `Swinging.fbx`
37. `Sword And Shield Attack.fbx`
38. `Sword And Shield Power Up.fbx`
39. `Terrified.fbx`
40. `Treadmill Running.fbx`
41. `Two Handed Sword Death.fbx`
42. `Unarmed Idle Looking Ver. 2.fbx`
43. `Walk Backward.fbx`
44. `Walk Crouching Backward Right.fbx`
45. `Walking (1).fbx`
46. `Walking Backward.fbx`
47. `Walking Backwards (1).fbx`
48. `Walking Backwards.fbx`
49. `Zombie Punching.fbx`

Search result, 2026-12-15: **0 of 49 found** in mhvnsnt/WWE-2k-repo
(`assets/reference/wwe2k26`, `2k26-raw/` — 2K material, no Mixamo FBX),
mhvnsnt/agent-memory (docs only), mhvnsnt/WWE-2k26-bf100-wave2 (README only),
or mhvnsnt/XXXSL (`animations/` = cmu-batch1/cmu-batch2/master-skeleton/
per-girl-bake). Code search for distinctive names ("Snake Hip Hop Dance",
"Fist Fight A", "Goalkeeper Catch", "Mutant Roaring", "Zombie Punching",
"Treadmill Running", "Sword And Shield Power Up", "Unarmed Idle Looking",
"Standing Taunt Battlecry", "Inverted Double Kick To Kip Up",
"Stable Sword Inward Slash", "Walk Crouching Backward",
"Two Handed Sword Death") returned 0 items across the owner account, BUT the
control query for a known-present term (`bulk_missing_names` in Bannon-game)
also returned 0 with `incomplete_results: true` — code search does not index
these private repos reliably, so absence rests on the directory listings, not
on search alone. A full recursive tree listing per repo is the confirming step
once clone/API-tree access is approved.

Baked equivalents: **0 of 49** — none of the 49 stems (normalized
case/punctuation-insensitive) appears in `clips_available.json`'s 2,113 keys,
and the manifest already proved no FBX exists in the archive tree.

Named next source: these are Mixamo catalogue animation names (verified on the
web 2026-12-15: "Snake Hip Hop Dance" and "Sword And Shield Power Up" appear
verbatim in Mixamo animation listings; Mixamo is free with an Adobe ID,
FBX binary download, with/without skin). Re-download the exact 49 by name from
mixamo.com (Animations tab, FBX binary, matching the existing drive set's
skin/in-place settings), land in archive `assets/mocap/drive/`, then bake
(below). The `(1)` names (`Kick To The Groin (1)`, `Running (1)`,
`Walking (1)`, `Walking Backwards (1)`) are browser duplicate-download names:
the Mixamo original is the un-suffixed name, so those four may resolve to a
second download of the same catalogue clip — confirm by content, do not assume.
Until sourced, the 49 names should stay on the bulk list (they cost one
baked-miss lookup each) or come off it — owner's content call, not made here.

## Boot 404 clips (4) — 3 fixed by case, 1 genuinely missing

| Requested (uppercase) | Found | Action |
|---|---|---|
| `MADE_PANTERA_BATTLE_ITSELF.json.jgz` | `MADE_PANTERA_battle_itself.json.jgz` in this repo, blob 4c40fc8997dc86014a2b2af5b8022b3ed1026698, 9,228 B jgz / 58,826 B JSON, dur 1.5167, 91 keys | uppercase `.json` landed this commit (content-exact decompression; connector push is UTF-8-only, so no byte-exact `.jgz` copy via API) |
| `MADE_PANTERA_HONEST_HOLD.json.jgz` | `MADE_PANTERA_honest_hold.json.jgz`, blob 5be6889e85007f411493c48ffc15b4f3e59af0e4, 11,402 B / 49,014 B, dur 1.25, 75 keys | same |
| `MADE_PANTERA_TAIL_TIP_LUNGE.json.jgz` | `MADE_PANTERA_tail_tip_lunge.json.jgz`, blob 56d9ca865a2fa802db127b152b38ba35a933aedd, 8,691 B / 36,574 B, dur 0.95, 57 keys | same |
| `DIVING_HEADBUTT_GABLE__RECV.json.jgz` | absent in Bannon-game and in old Bannon (`.json.jgz` and `.json`); base `DIVING_HEADBUTT_GABLE.json.jgz` IS present (blob 615333367f9c7e2e29ebe772a38b8e0ed939c186) | still missing: receiver half of a paired clip. Next source: the 2K26 paired-track material (anim26 / CAMMoveData receiver track for the same motion id) — do not fabricate a RECV from the attacker clip |

Root cause of the 3 PANTERA 404s: loader requests the uppercase key; files on
disk are mixed-case; GitHub Pages/raw paths are case-sensitive. The landed
uppercase `.json` files rely on the documented gzipped-first-then-plain
`__clipJsonFetch` fallback (MOCAP_WIRING_2026-12-14). Permanent fix options:
rename the three `.jgz` to uppercase in a local-git landing (byte-exact), or
make the loader try the mixed-case name. Also sweep all 1,616 clip filenames
for other mixed-case stems — `clips_available.json` `names` already shows the
mixed-case forms, so the sweep is a text diff, no clone needed.

## The 48 unbaked archive FBX (29 unique bake keys)

Baked clip format (from a landed clip + `bake_clips.cjs` compaction):
`{dur, keys:[{t, pose:{joint:[x,y,z]}, bones:{bone:{rx,ry,rz,tx,ty,tz,sc,sx,sy,sz}}, morphs}]}`
— numbers rounded to 4 decimals, identity/NEUTRAL fields dropped; shipped
as gzip-compressed JSON (`.json.jgz`), plain `.json` also loads. Bake key =
filename stem uppercased, non-alphanumerics to `_` (`keyOf` in bake_clips.cjs),
so root/drive duplicates of one stem collide on one key — bake the `drive/`
copy (the manifest's referenced tree) and treat root copies as duplicates.

| Bake key | Files (archive `assets/mocap/…`) | Bytes | Referenced by |
|---|---|---|---|
| `ANDRADE_EL_IDOLO` | `drive/Andrade_El_Idolo.fbx` | 2,637,952 | drive_manifest, fbx_move_map |
| `ANDRADE_MASK` | `drive/Andrade_Mask.fbx` | 192,320 | drive_manifest, fbx_move_map |
| `ARCEE_G1` | `drive/arcee G1.fbx` | 16,389,788 | drive_manifest, fbx_move_map |
| `BODY_BLOCK` | `drive/Body Block.fbx` | 2,125,120 | bulk_assets, bulk_combat, drive_manifest, fbx_move_map, mocap_core |
| `BRIAN_CAGE` | `drive/Brian_Cage.fbx` | 2,429,184 | drive_manifest, fbx_move_map |
| `CHRIS_JERICHO` | `drive/Chris_Jericho.fbx` | 2,991,360 | drive_manifest, fbx_move_map |
| `COVER_TO_STAND` | `cover to stand.fbx`<br>`drive/cover to stand.fbx` | 910,322 | drive_manifest, fbx_move_map |
| `COVER_TO_STAND__2_` | `cover to stand (2).fbx`<br>`drive/cover to stand (2).fbx` | 884,862 | drive_manifest, fbx_move_map |
| `CROUCHED_SNEAKING_LEFT` | `crouched sneaking left.fbx`<br>`drive/crouched sneaking left.fbx` | 861,034 | drive_manifest, fbx_move_map |
| `CROUCHED_SNEAKING_RIGHT` | `crouched sneaking right.fbx`<br>`drive/crouched sneaking right.fbx` | 825,387 | drive_manifest, fbx_move_map |
| `FALLING_IDLE` | `drive/falling idle.fbx`<br>`falling idle.fbx` | 746,672 | drive_manifest, fbx_move_map |
| `FALLING_TO_ROLL` | `drive/falling to roll.fbx`<br>`falling to roll.fbx` | 980,522 | drive_manifest, fbx_move_map |
| `HARD_LANDING` | `drive/hard landing.fbx`<br>`hard landing.fbx` | 1,034,400 | drive_manifest, fbx_move_map |
| `IDLE__2_` | `drive/idle (2).fbx`<br>`idle (2).fbx` | 2,148,500 | drive_manifest, fbx_move_map |
| `IDLE__3_` | `drive/idle (3).fbx`<br>`idle (3).fbx` | 1,277,232 | drive_manifest, fbx_move_map |
| `IDLE__4_` | `drive/idle (4).fbx`<br>`idle (4).fbx` | 1,017,315 | drive_manifest, fbx_move_map |
| `IDLE__5_` | `drive/idle (5).fbx`<br>`idle (5).fbx` | 988,425 | drive_manifest, fbx_move_map |
| `INJURED_JOG` | `drive/Injured Jog.fbx` | 2,111,984 | drive_manifest, fbx_move_map |
| `JUMPING_UP` | `drive/jumping up.fbx`<br>`jumping up.fbx` | 707,412 | drive_manifest, fbx_move_map |
| `LEFT_COVER_SNEAK` | `drive/left cover sneak.fbx`<br>`left cover sneak.fbx` | 811,994 | drive_manifest, fbx_move_map |
| `LEFT_TURN` | `drive/left turn.fbx`<br>`left turn.fbx` | 780,786 | drive_manifest, fbx_move_map |
| `RIGHT_COVER_SNEAK` | `drive/right cover sneak.fbx`<br>`right cover sneak.fbx` | 819,724 | drive_manifest, fbx_move_map |
| `RIGHT_TURN` | `drive/right turn.fbx`<br>`right turn.fbx` | 785,461 | drive_manifest, fbx_move_map |
| `RUNNING` | `drive/running.fbx`<br>`running.fbx` | 731,214 | bulk_assets, drive_manifest, fbx_move_map |
| `RUN_TO_STOP` | `drive/run to stop.fbx`<br>`run to stop.fbx` | 751,699 | drive_manifest, fbx_move_map |
| `STAND_TO_COVER` | `drive/stand to cover.fbx`<br>`stand to cover.fbx` | 826,528 | drive_manifest, fbx_move_map |
| `STAND_TO_COVER__2_` | `stand to cover (2).fbx` | 383,873 | fbx_move_map |
| `WALKING` | `walking.fbx` | 367,345 | bulk_assets, fbx_move_map |
| `X_BOT` | `X Bot.fbx` | 1,750,033 | fbx_move_map |

Priority inside the 48: `BODY_BLOCK` is the only CORE/bulk-referenced one
(320 equip slots per clips_available.json's note; `jumping up` 574 slots).
`WALKING`/`RUNNING` are bulk-referenced but locomotion already plays from
GEN_WALK_FWD/GEN_RUN_FWD. The locomotion set (idle (2)-(5), turns, cover/sneak,
falling, landing, run to stop) is what bake_clips.cjs's own LOCOMOTION list
already targets. Character rigs (Andrade_El_Idolo, Andrade_Mask, arcee G1,
Brian_Cage, Chris_Jericho, X Bot) may carry no animation track or drive
<8 bones — bake_clips.cjs skips those by design; verify per file, do not
bank a rig as a clip.

## Bake plan (exact; not run — repo-code execution awaiting owner approval)

`tools/mocap/bake_clips.cjs` in the archive is the top-level tool for this
repo: it runs the real game page in headless Chromium and calls the game's own
`extractClipFromGLTF`, so baked output is bit-identical to runtime conversion
(not a Blender reimplementation, which would drift from the engine's bone map).
Steps once execution is approved:
1. Materialize archive FBX beside the game: `node scripts/sync_mocap.cjs --all`
   (206 files / 1.68 GB) or `--referenced` (56 files) + the 48 above.
2. Vendor three r128 locally, set `THREE_VENDOR` (bake_clips.cjs refuses CDN).
3. `node tools/mocap/bake_clips.cjs --only "Body Block,jumping up,walking,running,idle (2),idle (3),idle (4),idle (5),left turn,right turn,run to stop,cover to stand,cover to stand (2),crouched sneaking left,crouched sneaking right,falling idle,falling to roll,hard landing,left cover sneak,right cover sneak,stand to cover,stand to cover (2),Injured Jog,Andrade_El_Idolo,Andrade_Mask,arcee G1,Brian_Cage,Chris_Jericho,X Bot"`
   — expect rigs to SKIP (no track / <8 bones); record skips, don't force.
4. Gzip each `<KEY>.json` to `<KEY>.json.jgz`, land in `assets/moves/clips/`,
   regenerate `clips_available.json` from disk (kills the 2,113-vs-1,616 stale
   count) and `mocap-manifest.json` (`scripts/gen_mocap_manifest.cjs`).
5. Boot probe (`scripts/mocap_boot_probe.cjs`) + video proof; percentages move
   only on that proof. Expected after bake: archive FBX baked 154→~177-183/202
   (29 keys minus rig skips), bulk coverage unchanged until the 49 are sourced.

## Ranked next steps
1. Mixamo re-download of the exact 49 (free, named source) → bake → bulk 102/102.
2. Bake the 29 unbaked keys (approval-gated execution) → Body Block + jumping up slots stop playing procedural.
3. Mixed-case filename sweep over all 1,616 clips + byte-exact uppercase rename of the 3 PANTERA .jgz in a local-git landing.
4. DIVING_HEADBUTT_GABLE__RECV from 2K26 paired-track material; until then the receiver slot 404s once per boot.
5. Regenerate clips_available.json + mocap-manifest.json after 1-2 so counts stop being stale.

