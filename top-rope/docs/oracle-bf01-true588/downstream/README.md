# bf01 true588 downstream — decode/convert/bind pipeline (ready to run)

Prepared Dec 20, 2026. **Nothing landed, no extraction claimed.** This pack
runs when release `oracle-bf01-true588-2026-12-20` (mhvnsnt/physics-playground-pwa)
assets land. As of prep, that release does not exist yet (checked
`gh release list`); latest bf01 release is the staged subset
`oracle-bf01-clips-2026-12-20`, whose 96 banks have **zero overlap** with
the 96 target MotionArea files (verified) — that is why anim26_56 was
329 sentinel clips and covered 0 of the 588.

Target: 588 file-known motions / 831 CAM records (524 named, 288 TBD,
19 empty) / 96 MotionArea `.clips` files / 25,721,792 expanded bytes
(`bf01-588-targets.json`, copied from `~/workspace/oracle-bf01-probe/`).

## Reusability verdict (bf01-dec20 pipeline → MotionArea CAM clips)

Reusable as-is: K26Decode hash-select decode, `fast_convert.convert_fast`
(vectorized k26_to_universal, 0.5deg/2mm), bundle order Acts→CaeAdvanced→
animbanks, record-index schema, Git Data API landing (zero deletions).
Adapted here (4 fixes):
1. Dedupe now vs anim26_01–**56** (51,470 stems = 31,519 + 19,622 bf03
   + 329 staged-56; pairwise overlaps 0, verified). Old census missed 56.
2. Bundle numbering starts at **57** (`START_BUNDLE` env). Bannon-game
   main at prep = `caf8c0eb` (anim26_56); 57 free, but re-check before
   running — `land_bundles.py` refuses on origin collision, never overwrites.
3. Record-index `move_name` is **per-record exact** for target motions
   (named→cam_name verbatim, TBD→`TBD`, empty→null). Old motion-level
   `names[0]` mislabels 25/524 named target records (multi-record
   motions, e.g. 18200 Snapmare 0D/90L/90R…). Non-target motions keep
   the linkage rule. Sentinel 65535: name/record null, `converted-new`,
   never CAM-bound. Role unknown unless file-proven, phase unknown.
4. Zip size asserted **< 9,500,000 B** per bundle (Savi attach), rollover
   headroom tightened to 600 KB.

Local tooling verified present: K26Decode binary
(`~/workspace/top-rope-oracle-clips/decode-dec19/tools/tools/2k26-clips-animit/K26Decode/bin/Release/net8.0/K26Decode`,
.NET 8.0.34 runtime), `fast_convert.py` + `keys_fast.so` (import OK),
linkage/role inputs in `decode-dec19/inputs/`, `gh` authed as mhvnsnt,
54 GB disk free at prep. Note K26Decode `--help` doesn't list
`--decodebank-hashes`; that mode is the local harness addition proven on
bf03/bf01-staged (19,622 + 329 clips, 0 errors) — same binary, keep it.

## Exact run sequence (when assets land)

```bash
cd ~/workspace/oracle-bf01-true588/downstream

# 0. Confirm next free bundle number on origin/main (expect 57)
gh api repos/mhvnsnt/Bannon-game/git/ref/heads/main --jq .object.sha
gh api "repos/mhvnsnt/Bannon-game/contents/top-rope/assets/bundles/anim26" --jq '.[].name' | tail

# 1. Download release assets (streaming; ~26 MB expanded expected, not GB)
gh release download oracle-bf01-true588-2026-12-20 -R mhvnsnt/physics-playground-pwa \
  -D incoming/clips-flat --pattern '*.clips'
gh release download oracle-bf01-true588-2026-12-20 -R mhvnsnt/physics-playground-pwa \
  -D incoming/manifests --pattern 'manifest*.tsv'   # if the release carries manifests
# If assets arrive under different names/layout: census also accepts a bare
# clips-flat/ of Animation__Acts__...__MotionArea_*.clips or a nested
# Animation/Acts/... tree under incoming/. Anything else (chunks, .cak,
# tar) must be unpacked to .clips first — STOP and report, don't guess.

# 2. Census + dedupe vs 01-56 + target coverage (sha/bytes verified vs manifests)
python3 census_true588.py
# Gate: target files 96/96, motions present 588/588. Anything less = partial
# extraction; report exact missing list from census_report.json before bundling.

# 3. Decode (K26Decode hash-select) + convert (fast_convert) + bundle anim26_57+
python3 pipeline_true588.py        # START_BUNDLE=57 default
# Gate: errors 0, nonfinite named if any, every zip <9.5MB (asserted),
# target coverage printed (motions/records with a NEW clip; a target motion
# whose clips were all already bundled counts present-but-not-new in census).

# 4. Rig-validate indexes BEFORE landing (repo tool, fetched read-only)
mkdir -p rigroot/top-rope/assets/bundles/anim26
cp bundles/anim26_*_base.zip bundles/record_index_anim26_*_base.* rigroot/top-rope/assets/bundles/anim26/
gh api -H "Accept: application/vnd.github.raw" \
  repos/mhvnsnt/Bannon-game/contents/tools/anim26_rig_validate.py > /tmp/anim26_rig_validate.py
python3 /tmp/anim26_rig_validate.py --root rigroot \
  --bundles $(ls bundles/anim26_*_base.zip | sed 's|.*/||;s|\.zip||' | tr '\n' ' ')
# Quarantined rows stay in index marked rig_validation.status=quarantined;
# move_bank_bound excludes them, never bound as exact.

# 5. Repack zip-internal indexes from validated sidecars + build Savi pack
python3 repack_and_savi.py         # refreshes bytes/sha256/manifests, savi-pack/

# 6. Land Bannon-game main, zero deletions (Git Data API, HEAD re-read per batch)
DRY_RUN=1 python3 land_bundles.py  # origin-collision + plan check first
python3 land_bundles.py            # BATCH=3 default
# Verify on origin/main: file sizes == pipeline_state.json, commit diff
# all status=added, deletions 0. Post AGENT_COMMS.md with exact counts.

# 7. Bound recompute (needs a Bannon-game checkout; sparse/blob-less, disk guard)
#    tools/move_bank_bound.py --root <checkout> --json bound-after.json
#    Report bound before/after; Top Rope bound only after Savi ingest.

# 8. Savi pack: savi-pack/ (zips + MANIFESTs + ATTACH_MESSAGE_SAVI.md with
#    exact coverage counts) — parent browser send, same route as anim26_56 pack.
```

## Dry-run proof (Dec 20, no assets)

- `py_compile` all 4 scripts: OK.
- `census_true588.py` with empty incoming: exits 2, "NO ASSETS" (no fake census).
- Dedupe stem census: 31,519 + 19,622 + 329 = **51,470** existing stems, overlaps 0.
- Synthetic end-to-end in /tmp (2 fake clips: target motion 18200 + sentinel):
  bundled as anim26_57_base, 9 index rows, per-record Snapmare variant names
  exact and distinct, sentinel row name/record null `converted-new`,
  repack + Savi pack built, `DRY_RUN=1 land_bundles.py` origin-collision
  check clean (57 free on origin/main), nothing landed. Scratch deleted.
- Linkage check: all 588 target motions present in `move-clip-linkage.json`,
  status file-known, record sets match targets exactly (0 mismatches).

## Gaps / unknowns (do not paper over)

1. **Release format unconfirmed** — asset naming/manifest schema of
   `oracle-bf01-true588-2026-12-20` unknown until it lands. Census handles
   tsv-manifest / flat-`__` / nested-tree; chunked or archived delivery
   needs an unpack step first.
2. **Net bound gain unknown until decode** — gross 588 motions/831 records;
   51 motions already appear in anim26 indexes (per BF01-DOWNSTREAM-READY),
   some extracted clips may dedupe against 01–56, rig quarantine may exclude
   rows. Exact net only from census + `move_bank_bound.py` after landing.
3. **Non-target clips in the 96 banks** (neighbour motions, sentinel) will
   also bundle if new — same as bf03 behaviour; coverage numbers separate
   target vs all-records so this can't inflate the 588 claim.
4. `move_bank_bound.py` / `anim26_rig_validate.py` live in Bannon-game, not
   locally; rig tool fetched read-only at run time (step 4), bound needs a
   checkout (step 7) — keep it sparse/blob-less, VM disk has collapsed before.
5. K26Decode hash-select mode is a local-only harness build (not in repo);
   if `decode-dec19/` is swept, rebuild from `tools/2k26-clips-animit`
   before running. Do not sweep decode-dec19 until true588 lands.
