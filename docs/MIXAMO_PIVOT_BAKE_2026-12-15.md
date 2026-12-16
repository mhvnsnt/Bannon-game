# Mixamo Pivot bake/land — row 14, the last bulk name, 2026-12-15

Owner go-ahead Dec 15 2026 (same standing go-ahead as batches 1-3,
docs/MIXAMO_BATCH1_BAKE_2026-12-15.md,
docs/MIXAMO_BATCH2_BAKE_2026-12-15.md,
docs/MIXAMO_BATCH3_BAKE_2026-12-15.md): bake/land anyway with
Bannon-game tools. Download: `Pivot.fbx` 43,500,976 B in
browser_downloads/sess-898370095/, raw SHA-256
bf26d11f69434e0d1c4532462dedd202977ab834d3e5bad3741703d163d2246d.
Base: Bannon-game main e742b4f (bulk 101/102, missing Pivot only).
Workspace disk quota was full (other lanes; a fresh worktree checkout
failed on quota), so this lane baked in scratch with the repo's own
tools extracted from origin/main and landed via the GitHub git-data
API (blobs/tree/commit, non-force ref update) — same files, same
hashes as a local commit, same route as batch 3. Old mhvnsnt/Bannon
untouched (read-only archive); issue mhvnsnt/Bannon#718 updated.

## Variant caveat — FLAGGED FOR OWNER SWAP

No variant name is recorded for this download and none is embedded in
the file (FBX Binary 7700, Creator FBX SDK 2020.2, mixamo.com stacks
only). It is recorded exactly as downloaded under the exact title
`Pivot.fbx`, duration 4.5 s. If the browser lane took a named variant
tile, it is not identifiable from the file; owner can swap it by
re-downloading a different variant tile and re-running strip+bake,
same as the flagged rows in batches 1-3. Settings match the batches:
With Skin, FBX Binary, 30 fps, no keyframe reduction (~43 MB raw).

## Verification side-by-side vs held bulk set (before baking)

Reference: landed batch-1 stripped `assets/mocap/drive/Jogging.fbx`
(itself verified against held archive walking.fbx/Boxing.fbx in
batch 1), both parsed with the game's vendored r128 FBXLoader.
Pivot: 1 skinned mesh, **65 bones, bone name set identical to the
reference**, animation stacks `mixamo.com` (53 tracks, track name set
identical) + empty `Take 001` (0 tracks), duration 4.5 s. No rig-skip.

## Bake

`node tools/mocap/bake_clips.cjs --only=Pivot`, real game page in
headless Chromium, game's own extractClipFromGLTF: 1 baked,
0 skipped, 52 bones driven, 24 keys, dur 4.5 s, JSON 92,938 B
(SHA-256 1ea3c741182ca36b077d473519fd4bf64511802a79525b1223f076b2cdb47a6d),
exit 0. Landed form: gzip -9 -n as `assets/moves/clips/PIVOT.json.jgz`
(11,219 B, SHA-256
ae0207aa0efe095723bd63b0727fc3e4ce286115723a4a985f4cbe45e1f235b3);
bake index.json/core.json side outputs not landed, same as batches 1-3.

## Raw FBX route: stripped skeleton landed

The 43 MB With-Skin original stays out of git, same as batches 1-3.
`tools/mocap/strip_fbx_skeleton.py` stripped it to animation-only
(346,340 B, SHA-256
00212abebde134fa93ee9d8c5e182e12547913863b5ebbe153e4cbc7a1fbba42;
kept: 65 Model + 65 NodeAttribute + 183 AnimationCurveNode +
159 AnimationCurve). Lossless-for-bake proof: re-baking the stripped
file with tools/mocap/bake_clips_node.cjs produced JSON
**byte-identical to the browser bake of the raw file**. Landed at
`assets/mocap/drive/Pivot.fbx`. The browser download copy was deleted
only after the landing verified on origin.

## Counts before / after (denominators stated)

| Set | Before | After |
|---|---|---|
| Bulk loader names present | 101/102 (53 archive + 48 local stripped) | **102/102** = 53 archive + 49 local stripped in this repo |
| Bulk names still missing | 1 (Pivot row 14) | **0** |
| Archive FBX with baked clip | 196/202 | 196/202 — unchanged (Pivot was never in the archive) |
| Baked clip files in repo (assets/moves/clips/*.json.jgz) | 2,096 | 2,097 (+1 this lane) |
| clips_available.json names / keys | 2,595 / 2,442 | 2,596 / 2,443 (+1/+1 PIVOT, existing names/keys preserved, re-sorted) |
| Local stripped skeleton FBX | 48 files, 18,634,878 B | 49 files, 18,981,218 B (+1, 346,340 B) |

## Also landed in this lane

- `assets/mocap/mocap-manifest.json` regenerated with
  scripts/gen_mocap_manifest.cjs: bulk 102/102, missing [],
  local stripped 49, baked_clips_in_repo 2,097; `--check` passes.
- `assets/moves/clips_available.json`: 2,596 names / 2,443 keys.
- `docs/WIRING_AUDIT_BOARD_2026-12-15.md` mocap rows updated. Mocap %
  held at 60%: bulk is now 102/102 and movement/video proof of these
  clips in a match is still owed — percentages move only on proof.
- This completes the 49-name Mixamo re-download list
  (docs/MIXAMO_49_DOWNLOAD_LIST.md): rows 1-49 all landed.

## Ranked next steps

1. Boot probe + video proof: batch 1+2+3+Pivot keys playing baked in
   a match, zero clip 404s for them; then mocap % can move.
2. Owner variant swap call on the flagged rows in batches 1-3 plus
   Pivot (variant unrecorded, see caveat above).
3. DIVING_HEADBUTT_GABLE__RECV paired receiver (motion 45282;
   extraction/landing is the move-bank lane's).
