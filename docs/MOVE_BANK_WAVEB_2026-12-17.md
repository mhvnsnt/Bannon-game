# Move-bank wave B — bulk MotionArea decode — 2026-12-17

Plain words: the five biggest missing banks are not in any owner repo — they
sit extracted on the Oracle VM, whose runners are offline. Every MotionArea
bank that IS in the repos was decoded in full this wave and landed:
**+3,169 clips / 474 motions** into `assets/moves/2k26/clips-animit/`
(manifest 1,382 → 4,551 entries). No name, role, or branch was invented;
roles stay `unknown` until pair-gating.

## Top banks: absent from repos, exact location proven

Checked 2026-12-17, 132 exact-path checks, 0 found:
`2k26-raw/extracted/2k26-subsets/{bakedfile01,bakedfile03}/Animation/Acts/Basic/MotionArea_<bank>.clips`
for banks 62300_63101, 37000_37500, 50000_50369, 34100_34400, 51000_51300,
45280_45300 in mhvnsnt/WWE-2k-repo and mhvnsnt/Bannon on branches main,
land/bf01-bf03-remainder, land/held-clips, muse/k5-bf03-remainder,
muse/2k26-raw, plus mhvnsnt/Bannon-game main. GitHub code search
`extension:clips user:mhvnsnt` = 0; `MotionArea_62300` / `MotionArea_37000`
= 0. Local disk: no `.clips` / `.cak` / `bakedfile*` files.

Where they are, file-proven:

- Staged extracted on Oracle VM: `/data/2k/extracted/2k26-subsets/bakedfile03/Animation/Acts/Basic/`
  — all 290 `.clips` files listed in WWE-2k-repo
  `assets/reference/wwe2k26/bf03-clips-handoff.md`, including all five top
  banks and MotionArea_45280_45300 (GABLE 45282 receiver).
- In the CAKs per catalogs on WWE-2k-repo `muse/2k26-raw`
  (`2k26-raw/extracted/2k26-subsets/bakedfile01-catalog.json.gz`:
  393 MotionArea entries, 856,807,448 expanded bytes;
  `bakedfile03-catalog.json.gz`: 219 entries, 831,445,856 bytes).
  Top-bank expanded sizes (bf03 / bf01): 62300_63101 13,796,008 / 13,326,376;
  37000_37500 8,658,024 / 8,658,024; 50000_50369 32,477,968 / 32,477,968;
  34100_34400 45,570,304 / 45,088,112; 51000_51300 17,772,168 / 17,651,768;
  45280_45300 865,344 (bf03).
- The FitGirl source bins are only partly landed: WWE-2k-repo `muse/2k26-raw`
  holds fg-01.bin parts 000–073 of 626 (99,000,000 B each); no fg-02/fg-03
  parts. `2k26-raw/downloads/` does not exist on main; MANIFEST.tsv on main
  is header-only. Only bakedfile02.cak + bakedfile50.cak are in
  `2k26-raw/extracted/2k26/` on main/remainder branches.
- Oracle runners checked live 2026-12-17: `oracle-ppp`
  (physics-playground-pwa) offline, `oracle-bannon` (Bannon) offline.
  The prepared probe workflow
  (physics-playground-pwa `.github/workflows/oracle-staged-clips-pull.yml`)
  cannot run until a runner is online.

Exact fetch route (any one): (1) Oracle runner back online → dispatch the
staged-clips pull, tar the 290 `.clips` (or just the top banks first:
~118 MB expanded for the top five in bf03) as a workflow artifact, land
append-only; (2) SSH/Tailscale access to bannon-oracle-vm → copy
`/data/2k/extracted/2k26-subsets/bakedfile03/Animation/Acts/Basic/*.clips`;
(3) land fg-01.bin parts 074–625 in WWE-2k-repo, reassemble (sha256
0ef75a131f8e7619506ab06783a9a7d2659dde89694ec5e9156ae3c82180d8dc),
unarc-extract bakedfile03.cak, pull banks with CakeView/AuroraForge CAK
tooling (both vendored in WWE-2k-repo `tools/cakeview`,
`tools/auroraforge-nt100-2.2.25`), then decode as below. Route 1/2 is
minutes of transfer; route 3 is ~55 GB of pieces.

Then per bank: `K26Decode --decodebank <bank>.clips out/` (AnimIT K26
decoder, Bannon `tools/2k26-clips-animit/K26Decode`, .NET 8), verify
clip_hash/motion_id/frames/tracks/ok/finite per clip, round t:4dp q:6dp,
gzip, append to clips-animit + manifest. This wave proved that pipeline
end-to-end on 40 banks; the top banks need no new code.

## Present banks decoded and landed this wave

Source: mhvnsnt/WWE-2k-repo branch `muse/2k26-raw`,
`2k26-raw/extracted/2k26-subsets/{bakedfile01,bakedfile03}/Animation/Acts/Basic/`
— 40 bank files (20 + 20), 64,299,096 bytes, every file sha256-verified
against that branch's `2k26-raw/MANIFEST.tsv` (40/40).

Decoded with AnimIT K26Decode (`--decodebank`, plus `--clipbankcheck` on
MotionArea_01000_01300: ok, 340 entries, 86,059 samples,
exactBitConsumption true): 4,543 entries, 3,249 distinct clip hashes,
0 non-finite. Every distinct clip verified against
move-clip-linkage.json + nonmove-motion-clips.json:
hash + motion_id + frames + tracks match 3,249/3,249, 0 mismatches,
0 clips absent from the linkage maps.

Landed append-only (nothing overwritten): the 3,169 distinct clips not
already in Bannon-game, covering 474 motions, 224,774,831 jgz bytes.
Manifest `assets/moves/2k26/clips-animit/clips-manifest.json`:
1,382 → 4,551 entries, total_bytes 382,555,040. Per-bank landed counts
are in the manifest entries (`source_file`, `landed:
2026-12-17-waveB-present-banks`, `sha256_raw` per clip; gunzip sha256
re-checked at build).

These are the early banks (motions 0–2020 range: locomotion, reversals,
rope climbs, falls, nonmove system clips). They do not move the
file-known tier (11,727 records / 7,224 motions) — that still waits on
the Oracle-staged banks above. Board % unchanged until play proof.

## Ranked next

1. Oracle runner online or SSH route → pull top five banks +
   45280_45300 first (~118 MB), decode/verify/land with this exact
   pipeline; that binds 1,854 motions / 1,985 records in one wave.
2. Then the remaining ~250 staged bf03 banks in ranked order
   (bank-decode-ranked.json) — same pipeline, no new code.
3. Pair-gate the newly landed early-bank clips (frame-equal groups,
   hips gate) and retarget; roles stay unknown until the gate passes.
4. Land the raw staged `.clips` banks themselves in WWE-2k-repo
   (append-only) so extraction never blocks on one VM again.
