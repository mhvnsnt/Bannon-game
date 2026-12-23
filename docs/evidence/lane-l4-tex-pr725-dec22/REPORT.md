# BANNON lane L4 — TEX held batch landed + lane4 artifacts/PR725 status + 2K26 systems audit (2026-12-22)

Base: mhvnsnt/Bannon-game main `20bf683`. 0 deletions. Held extracts are
named as held, never scratch.

## 1. TEX held batch — LANDED (5/5 held in repo after this PR)

Lane J (PR #24) converted the held set and gated PASS but left DDS binaries
local-only. Rechecked on this VM: 9 `.tex` files = 5 unique by sha256
(base_mask, belt_color, belt_metal, belt_normal, belt_roughness; 4 belt_color
duplicates). All 5 DDS sha256 re-verified byte-identical to
`docs/evidence/lane-j-web-tex-dec22/tex-batch-manifest.json`
(BC3×1, BC1×1, BC4×2, BC5×1, refused 0, payloads verbatim).

- `belt_color.dds` was already in repo, identical git blob `47b576a`
  (`docs/evidence/caketools-tex-dds/belt_color.dds`, 699,192 B) — not duplicated.
- This PR lands the other 4 under `dds/` here: base_mask (1,398,256 B),
  belt_metal (699,192 B), belt_normal (1,398,256 B), belt_roughness
  (699,192 B). New bytes 4,194,896 B; each file far under the 100 MB limit.
- **Missing, named: 2,451 of 2,456 inventory `.tex` are not held** — not on
  this VM, not in Bannon-game (0 `.tex` in main tree). Full batch needs the
  inventory source (owner/sweep machine) dropped in; rerun command is in the
  lane-J manifest. Coverage stays 5/2,456 until then. No batch claimed beyond held.

## 2. Lane4 loose artifacts (109) — still not on this VM

Source: `docs/evidence/sweep-dec21/loose-artifacts.json` (126 files;
109 not in repo by basename, 839,463,726 B). Recheck 2026-12-22:
exact sweep paths present on VM **0/109**. Basename hits 3/109, and those 3
(`GITHUB_SUPPORT_REQUEST_AND_STORAGE_PLAN_2026-12-13.md`,
`bannon-playable-dec20-READONLY-PREP.md`, `visuals-dec20-readonly-prep.md`)
are already landed in repo at `docs/evidence/sweep-dec21/orphan-docs/` —
so truly missing-and-unlanded = **106 files**. Composition of the 109:
.json 44, .log 22, .mp4 21, .png 8, .jpg 6, .bin 3, .md 3, .avi 1, .sh 1.
Largest: `bannon-moves-b2-seg.avi` 201,916,370 B (over 100 MB/file — release
asset/split only, never direct commit), then proof .mp4s 79.6/55.8/51.8 MB.
Blocker unchanged: files live on the sweep machine; landing needs that
machine or a storage-repo transfer. sha256 in the manifest is the acceptance
gate on arrival. Batch plan (text/images direct, telemetry gzip, video to
release assets) stands from the Dec-21 lane-4 plan. Nothing faked as landed.

## 3. Archive PR #725 (mhvnsnt/Bannon) — BLOCKED, not merged, no bypass used

Verified via gh 2026-12-22: OPEN, `mergeable=MERGEABLE`,
`mergeStateStatus=BLOCKED`, 19 files, +3,429/−0, head
`bannon-pack-docs-20261220` → main, docs-only (19 `docs/*.md`).
Merge attempted once (`gh pr merge 725 --merge`): refused —
"the base branch policy prohibits the merge". Cause proven: active ruleset
`deletion-guard required` (id 25110902) requires the `deletion-guard`
status check; every check on the PR is CANCELLED (deletion-guard included),
so the required check never passed. `--admin`/ruleset bypass NOT used
(owner direction on the PR: merge only if allowed without bypass).
Quota note, honest: mhvnsnt/Bannon is 106,617,773 KB (~101.7 GiB) — quota
risk is real for that repo, but quota is **not** the proven blocker for
#725; branch policy is. Unblock = get `deletion-guard` to run green on the
PR head (re-run/re-push), or owner-approved bypass. Content itself remains
docs-only, 0 deletions, safe.

## 4. 2K26 systems status audit (owner expand: positions/zoning/springboard/running/physics/inputs + unmentioned)

No 2K26 source code is held or claimed anywhere below; what transfers is
models, decoded animit clips, and decoded Havok catalog data. Rebuilt logic
is labeled rebuilt. Sources: PRs #16/#21/#22/#23/#24, movement-dec22,
ring-physics-dec22, anim-wire-dec22, zoning-splice-dec22 reports on main.

| system | status | evidence / honest gap |
|---|---|---|
| Positions / zoning | 9 zones, 23-edge transition graph, BFS paths (ring→apron→floor, floor→…→top_rope), spliced into playable HTML (45th module, insertion-only +278/−0, build GREEN, parity OK) | Gate 62/62 + splice 29/29 + selfTest 19/19 (PR #16/#22). **Gaps:** illegal transitions recorded `ok=false`, not blocked; anim refs are linkage, not played per-transition; in-game `?zoning=1` screenshot still owed |
| Springboard | 5 variants classified (apron/running/corner/rope-grab/inside), takeoff velocities computed+stored; Godot physics layer launches from stored rope deflection | **Gap:** takeoff velocity does not yet feed the web dive arc; held springboard clips **0/161 named** (running 0/26, corner 0/3, top-rope 0/59, turnbuckle 0/11) — extraction owed, ref-only ≠ held (PR #23) |
| Running / locomotion | Held loco clips exact (walk 2.844 m/s, run 4.367 m/s), clip rate = travel/source speed, analog magnitude, turn-in-place, facing==velocity; pair moves trigger in place, ring-aware placement (no centre zip) | Movement gate PASS (movement-dec22). Running-springboard *clips* 0 held (above); running *movement* is wired, running *springboard anim* is not |
| Physics | Web: 17-node rope spring/wave (peak bow 0.147 m, settles <0.02 m/2 s), ballistic body/weapon with zone ground heights. Godot: 4×3×17 rope nodes 240 Hz substeps, grab pin, weapon pickup/swing/drop (chair 3.5 kg from weapons-2k26.json), gate PASS (max deflection 0.491 m, launch 2.61 m/s) | Spring constants are engine tuning, labeled — not 2K26 numbers. Decoded Havok catalogs held; 42 bakedfile01 entries (ring.hkt etc.) catalogued NOT extracted — Oracle re-extraction owed. Body in physics proof is bind-pose root-driven, no zoning clip yet |
| Inputs / controls | Zone button, movement push-out, push-to-corner climb, perch/mid-rope strike, rebound/vault all wired to existing controls (PR #22); full-match controls gate on main | No new input scheme claimed; device verification: no. `?zoning=1` debug overlay only, default UI unchanged |
| Unmentioned / upstream blockers | Full web match still blocked: `assets/characters/bannon/bannon_2k26rig.glb` (+viper twin) 404, verified absent upstream; `RING FAILED TO LOAD` banner persists, `desk_cone_standing.glb` retry storm, `fence.glb` absent (PR #24). Crowd: real bodies in live preview, no pastel wash at POTATO tier (honest limit). Apron held clips 9 rows/5 motions, rope-climb 11 rows/2 motions — most zoning edges 0 dedicated-held refs | These gate any "playable 2K26 match" claim regardless of zoning/physics gates passing |

Deletions: none.
— Muse Cape (lane L4)
