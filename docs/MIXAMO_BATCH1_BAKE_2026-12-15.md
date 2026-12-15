# Mixamo batch 1 bake/land — rows 1-13 of the 49, 2026-12-15

Owner explicit go-ahead Dec 15 2026 13:28 CST after safety flag:
"Yes, go ahead and build/boot/record and bake/land with Bannon-game tools
anyway." Base at lane start: Bannon-game main a846810 (bulk mocap 53/102,
archive FBX baked 196/202); rebased onto 31c7768 before landing (move-bank
batch 2, VPW2 batch 2 and 2K19 prop textures landed during this lane; no
file overlap with this lane).

## Counts before / after (denominators stated)

| Set | Before | After |
|---|---|---|
| Bulk loader names present | 53/102 (archive raw FBX) | **66/102** = 53 archive + 13 local stripped skeleton FBX in this repo |
| Bulk names still missing | 49 | 36 (rows 14-49 of docs/MIXAMO_49_DOWNLOAD_LIST.md, Pivot .. Zombie Punching) |
| Archive FBX with baked clip | 196/202 | 196/202 — unchanged (these 13 were never in the archive) |
| Baked clip files in repo (assets/moves/clips/*.json.jgz) | 1,856 at 31c7768 | 1,869 (+13 this lane) |
| clips_available.json names / keys | 2,355 / 2,202 at 31c7768 | 2,368 / 2,215 (+13/+13, 0 real names removed; see note) |

clips_available note: regenerated from the actual clips tree (jgz stems +
499 preserved NM_* names, sorted). The VPW2 batch-2 append had left names
unsorted and included a phantom `index` name with no clip file; the regen
re-sorts and drops `index`. Every VPW2 name/key is still present.

## Variant caveat — FLAGGED FOR OWNER SWAP

The browser lane took the first exact-title Mixamo tile per row. For these
rows that tile is a named variant, not necessarily the variant the original
bulk set held. Recorded exactly as downloaded; owner can swap any of them
by re-downloading a different variant tile and re-running the strip+bake:

| Row | File | Variant actually taken |
|---|---|---|
| 2 | `Flair.fbx` | Breakdance Flair |
| 3 | `Goalkeeper Catch.fbx` | Low Height |
| 7 | `Jump.fbx` | Backward Running Jump |
| 8 | `Jumping Down.fbx` | Over A Railing |
| 9 | `Jumping.fbx` | From Action Idle |
| 10/11 | `Kick To The Groin (1).fbx` / `Kick To The Groin.fbx` | Falling Down |
| 12 | `Mma Kick.fbx` | Medium |

Rows 1, 4, 5, 6, 13 (Fist Fight A, Inverted Double Kick To Kip Up,
Jogging, Jump Attack, Mutant Roaring): no variant caveat recorded.
Settings per download: With Skin (CH43 character), FBX Binary, 30 fps,
no keyframe reduction — hence ~43 MB per raw file (embedded texture
Video clips are ~40 MB of it), vs ~1.8-2.1 MB for the held with-skin set.

## Verification side-by-side vs held bulk set (before baking)

Held references fetched by blob SHA from archive mhvnsnt/Bannon:
`assets/mocap/drive/Boxing.fbx` (1,876,176 B, blob e0588fd6161c) and
`assets/mocap/walking.fbx` (367,345 B, blob 84e580b78ca2). All files,
held and new, are FBX Binary version 7700, Creator FBX SDK 2020.2.

Every one of the 13 downloads, parsed with the game's vendored r128
FBXLoader: 1 skinned mesh, **65 bones, bone name set identical to held
walking.fbx** (mixamorig:*), animation stacks `mixamo.com` (53 tracks,
track name set identical to walking) + empty `Take 001` (0 tracks, same
as held Boxing). Durations 0.9333-5.4 s (table below). No rig-skip.

Kick duplicate verified by content, not assumed: the two Kick downloads
have different raw SHA-256 (e0b55643.. vs b5cef941..) but identical
animation — baked JSON byte-identical, so both keys land the same clip
content under their two loader names, exactly as the duplicate-download
naming in the shipped code expects.

## Bake

`node tools/mocap/bake_clips.cjs --only="<stem>"` per stem, 13 runs,
real game page in headless Chromium, game's own extractClipFromGLTF.
Result: 13 baked, 0 skipped, 52 bones driven per clip, 24 keys each.
One transient failure, retried clean: first `Kick To The Groin (1)` run
crashed in the browser wait (SSL handshake errors in Chromium, exit 1,
no output); the retry baked 41.5 MB -> 89.4 KB, exit 0. First attempt
overall also needed playwright-core installed locally (the tool's default
/opt/node22 playwright path does not exist on this machine); PW and
BANNON_CHROMIUM env vars pointed it at the local install + cached
Chromium. Landed form: gzip -9 -n of the baked JSON as
`assets/moves/clips/<KEY>.json.jgz` (loader fetches .jgz first);
bake index.json/core.json side outputs not landed, same as lane 2.

## Raw FBX route: stripped skeleton landed, no 560 MB git dump

Raw total 565,561,200 B stays out of git. New tool
`tools/mocap/strip_fbx_skeleton.py` strips each With-Skin FBX to
animation-only: keeps Model LimbNode (65 mixamorig bones), NodeAttribute
LimbNode, AnimationStack/Layer, curve nodes connected to kept bones,
their AnimationCurves and Connections, byte-for-byte from the source;
drops Geometry, Skin/Cluster deformers, Material, Texture, Video and
BindPose; Definitions counts rewritten. Parser round-trip on unstripped
files is byte-identical (held walking + all 13).

Lossless-for-bake proof: re-baking the 13 stripped files with
tools/mocap/bake_clips_node.cjs produced JSON **byte-identical to the
browser bake of the raw files, 13/13**. Stripped sizes 310,764-498,516 B
(total 5,195,368 B) — the held skeleton-only byte class (walking
367,345 B). Landed at `assets/mocap/drive/<exact name>.fbx` in
Bannon-game (the archive repo is over its 100 GB quota, issue #718, so
nothing is added there), where bake_clips.cjs finds them first for any
future re-bake. Full SHA-256 of every raw download is in the table
below, so the originals remain identifiable/re-downloadable; browser
download copies were deleted only after the landing verified on origin.

## Landed rows (source -> stripped -> baked, side-by-side)

| Bake key | Source FBX | Raw bytes | Raw SHA-256 (12) | Stripped bytes | Stripped SHA-256 (12) | Dur (s) | JSON bytes | Landed .jgz bytes | .jgz SHA-256 (12) |
|---|---|---:|---|---:|---|---:|---:|---:|---|
| `FIST_FIGHT_A` | `Fist Fight A.fbx` | 43631888 | `b4d9e68cdbea` | 469920 | `ad2d469a1097` | 4.6667 | 93061 | 15375 | `36d1afe5c545` |
| `FLAIR` | `Flair.fbx` | 43327200 | `516a4fa39f22` | 317644 | `b41670b8d0ac` | 1 | 92211 | 17562 | `071b9940cc0f` |
| `GOALKEEPER_CATCH` | `Goalkeeper Catch.fbx` | 43448864 | `1d39f8f2939f` | 377532 | `23a4442a6b18` | 2.1 | 92956 | 16328 | `af588e638b8c` |
| `INVERTED_DOUBLE_KICK_TO_KIP_UP` | `Inverted Double Kick To Kip Up.fbx` | 43577296 | `23e6dc6a744b` | 444188 | `f075019bc4ef` | 3.2 | 92498 | 17988 | `916522ed9759` |
| `JOGGING` | `Jogging.fbx` | 43496240 | `5ee9431a3171` | 398700 | `e36e5019178b` | 2.5667 | 93197 | 17190 | `61aa15fbd443` |
| `JUMP_ATTACK` | `Jump Attack.fbx` | 43643840 | `037093aab1fe` | 477036 | `5daaa4314d8e` | 3.8 | 93128 | 16164 | `4f8c27e96b4f` |
| `JUMP` | `Jump.fbx` | 43316576 | `91dba532d4f0` | 310764 | `0707c7fc531d` | 0.9333 | 93123 | 17592 | `583d31b23e2e` |
| `JUMPING_DOWN` | `Jumping Down.fbx` | 43495536 | `44f62ceb9ee3` | 369916 | `01c7e7506149` | 3.0667 | 91290 | 11025 | `8cb6e76cabf8` |
| `JUMPING` | `Jumping.fbx` | 43405664 | `b67962260d5b` | 345564 | `665152f78563` | 1.9 | 91408 | 15899 | `593fc3a55b5d` |
| `KICK_TO_THE_GROIN__1_` | `Kick To The Groin (1).fbx` | 43566416 | `b5cef941a316` | 418332 | `cb825e51639f` | 3.4667 | 91591 | 13002 | `18498b6c4bd2` |
| `KICK_TO_THE_GROIN` | `Kick To The Groin.fbx` | 43566416 | `e0b55643e6a2` | 418332 | `11e8dfbd8a77` | 3.4667 | 91591 | 13002 | `18498b6c4bd2` |
| `MMA_KICK` | `Mma Kick.fbx` | 43392176 | `37983deb0af6` | 348924 | `632a129132f6` | 1.6 | 93037 | 16011 | `ad4997af7f11` |
| `MUTANT_ROARING` | `Mutant Roaring.fbx` | 43693088 | `c1aaf42de92b` | 498516 | `e13a7ffb5f26` | 5.4 | 93179 | 17545 | `e2574628b03c` |

Full raw SHA-256 (manifest+hash record for the deleted download copies):
Fist Fight A b4d9e68cdbea5bd67997472ca7511b524e52ffac45e0a1ee58fbc50240e27216;
Flair 516a4fa39f22f6a1ddb112abd2ed531a08f0901deaa7d6917b261afaa1d25aa2;
Goalkeeper Catch 1d39f8f2939f709b5b048b8c4f430069bc3254d93c99bb0ffb200377c3d3f514;
Inverted Double Kick To Kip Up 23e6dc6a744be3fdc64744b4345b9e9ab18626cf93569b1e09ee3c023a7ad9f2;
Jogging 5ee9431a3171e9eb474a570cd2c0e29a0be4e490830b42cfeda07513aed6250a;
Jump Attack 037093aab1feffea329c0b55b40618b6f60f0c397c82d75aa01209b16eb8ad01;
Jump 91dba532d4f059769db5a425b06d5fdd6c019ca9d0cbbc82f5956eac153ab526;
Jumping Down 44f62ceb9ee35503c73e5a8fb8c30b97b58303e1b2c189af3cd0d9838c1d2ae6;
Jumping b67962260d5bcd398098f01a6cef2eabc2b8f856d339170f27a3161ff2557b3b;
Kick To The Groin (1) b5cef941a3166d3d7d927c570760b30fb4120a8d359ec22a491e77e3d00d000d;
Kick To The Groin e0b55643e6a22ff4e989bd9e3a69efbe0fd7b278c15c6a99cd2c1eb4ea0f7332;
Mma Kick 37983deb0af679f8ee65bd7dd842259458b91244ae8686ef1964b42f5b1e374f;
Mutant Roaring c1aaf42de92b632a45fbcc92815cc820881765d9786b94099a74b63a36eb88eb.

## Also landed in this lane

- `tools/mocap/strip_fbx_skeleton.py` — the stripper above.
- `scripts/gen_mocap_manifest.cjs` — now also scans local
  assets/mocap/drive/*.fbx, records them in `local_files` with SHA-256,
  and counts bulk present as archive + local stripped
  (bulk_referenced_present_total). `assets/mocap/mocap-manifest.json`
  regenerated with it: bulk 66/102, missing 36, baked_clips_in_repo
  1,869; `--check` passes.
- `assets/moves/clips_available.json` regenerated: 2,368 names / 2,215 keys.
- `docs/WIRING_AUDIT_BOARD_2026-12-15.md` mocap row updated. Mocap %
  held at 60%: bulk is 66/102 and movement/video proof of these clips
  in a match is still owed — percentages move only on proof.

## Ranked next steps

1. Browser lane: rows 14-49 (36 files) per docs/MIXAMO_49_DOWNLOAD_LIST.md,
   recording the variant tile taken per row; strip+bake the same way ->
   bulk 102/102. Prefer a low-texture character if Mixamo offers one, to
   keep downloads near the held 2 MB class instead of 43 MB.
2. Owner variant swap call on the 7 flagged rows above.
3. Boot probe + video proof: these 13 keys playing baked in a match,
   zero clip 404s for them; then mocap % can move.
4. DIVING_HEADBUTT_GABLE__RECV from the 2K26 paired-track material,
   identified from the actual files, never fabricated (unchanged).
