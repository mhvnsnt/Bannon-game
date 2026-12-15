# Lane 3: characters, durable bodies, audience LOD — 2026-12-15

Plain words first: the "12 missing characters" are not missing files. They are
the 12 of 108 measured roster bodies that the Dec 14 roster sweep marked
BROKEN (sunk, legs raised, wrong size, not animating). Every one of their
files is already in Bannon-game git, byte-exact against the old Bannon
archive. What is still owed for them is a fresh in-game re-measure after the
Dec 14 rig fixes, not a file landing. This lane verified that side by side,
made the 806-body delivery manifest complete and the sync script safe and
proven, and landed the missing audience LOD files the crowd code requests.

Base-exact check (owner law, 2026-12-15): every character, audience and
manifest body below was verified byte size + git blob SHA side by side
against the actual source files (old `mhvnsnt/Bannon` main git trees, and
`mhvnsnt/Bannon-game` main git trees at 3753f47, recursive, not truncated).
Only file-given names are used. No file was renamed, rebuilt or assembled.

## 1. The 12 of 108 (96 WORKS / 12 BROKEN, Dec 14 sweep)

Source of the 108: `docs/WIRING_ROUNDS.md`, "Which characters work — 96 of
108 measured". The 12 BROKEN, with the file each one loads:

| Character | Sweep verdict | Body file | Bytes | Git blob SHA (archive = Bannon-game) |
|---|---|---|---:|---|
| GOLEM | BROKEN: sunk | assets/models/GOLEM_rigged.glb | 188,808 | 8a8a8389572bcb21ee37f014e384138561f7f392 |
| HARDCORE_HARRY | BROKEN: sunk | assets/models/koc2/hardcore_harry/hardcore_harry_default.glb | 464,248 | b27df8b139cd846788c0f02458fbf84215f2eaa3 |
| KAGE | BROKEN: sunk | assets/models/KAGE_rigged.glb | 196,828 | 8eda3d32fa59af753efd91f3d046519d6455e735 |
| MASATO_IIDA | BROKEN: legs-raised sunk | assets/models/koc2/masato_iida_hashimoto.glb | 461,524 | 6a253909542c0c98ded72a4bc902b6b0172fced6 |
| MDICKIE_LEGEND | BROKEN: size | assets/models/2k26/mdickie_legend/mdickie_legend_default.glb | 1,345,352 | 6ca35e15cee27c3d2a0e10e05ccb7a33e585e25e |
| O_GODD_DAMME | BROKEN: legs-raised sunk | assets/models/O_GODD_DAMME_rigged.glb | 186,516 | bcd358fe852906f2edcfd0e29cfaf47613759bf2 |
| PERK_SPANGLED | BROKEN: legs-raised sunk | assets/models/PERK_SPANGLED_rigged.glb | 187,752 | 9704513b8be8e5f0dcd65eb327305532320165c4 |
| RONIN | BROKEN: legs-raised sunk | assets/models/RONIN_rigged.glb | 199,000 | f508c976f658d754e3929dd63e58ebc10c23ec2f |
| RYUJI_TATSU | BROKEN: sunk | assets/models/wk2/ryuji_tatsu/tenryu_wk2.glb | 821,616 | 3083cdc6a6da25359a7fd9cc7263da00c2a67994 |
| STONE_CORE | BROKEN: size legs-raised sunk | assets/models/STONE_CORE_rigged.glb | 186,088 | 1df6af6e9840d7b22109e9e22e1ceeb56c00066e |
| THE_REPETITION | BROKEN: animated | assets/models/2k26/the_repetition/the_repetition.glb | 3,713,284 | d178f2a71f93cbdfe3290de146c3b9848eee1bb6 |
| WILDEBEEST | BROKEN: sunk | assets/models/WILDEBEEST_rigged.glb | 186,188 | 67f749e27d3b5c3732a91fe70f5e9638d7f4cea1 |

Total 8,137,204 bytes. All 12 verified present in BOTH repos with identical
size and blob SHA, so there was nothing to land for them; re-landing would
have been a no-op. Fixes already landed Dec 14 after the sweep, still
awaiting re-measure in the running game (per WIRING_ROUNDS rig rounds 2–5):
anti-sink now sees bare template-rig feet (GOLEM, KAGE, WILDEBEEST sunk;
sunk half of RONIN, PERK_SPANGLED, O_GODD_DAMME, STONE_CORE); fit-scale
floor 0.005 → 0.0001 and a rigged MDICKIE_LEGEND file wired in
(`mdickie_legend_rigged.glb`, 939,744 bytes, in Bannon-game git);
guard-walk steps on the 2K26 walk clip (THE_REPETITION). Still open
suspects on record: the post-clip writer folding template-rig legs,
HARDCORE_HARRY / MASATO_IIDA / RYUJI_TATSU sunk on 2K `J_*` rigs.
Honest count: files 108/108 present and byte-exact; measured-working
stays 96/108 until roster_sweep re-runs. Percentages do not move on
file presence alone.

## 2. Durable bodies: manifest v2 + sync proof (806 GLBs)

`assets/asset-manifest.json` is now v2. Every one of the 806 entries
(719 models + 87 characters, 5,441,301,567 bytes) carries `source_repo`,
`source_ref`, `source_path`, `bytes`, `git_blob_sha`, `tree` and a
`delivery` class, verified side by side against the archive and
Bannon-game git trees:

- 805/806 match old `mhvnsnt/Bannon` main exactly (size + blob SHA).
  The 1 exception, `mdickie_legend_rigged.glb`, exists only in
  Bannon-game (created there); its per-file `source_repo` now says so.
  Before this, the manifest implied all 806 came from the archive.
- 156/806 already live in Bannon-game git: 150 models + 6 characters.
  Of those, 153 are byte-exact and 3 are intentional in-repo variants
  (phone-sized Cain Elias 2,652,572 B vs archive 27,643,320 B;
  phone-sized Kiko Tanaka 2,772,068 B vs 23,670,744 B; rescaled Titan
  8,719,200 B vs 8,719,440 B).
- 650/806 (569 models + 81 characters, 5,052,172,784 bytes) are
  `sync_from_source`: fetched by blob SHA from the archive and verified
  before writing. A fresh checkout plus one sync command reproduces the
  full set; nothing depends on one machine's unnamed cache any more,
  the cache is reproducible from the manifest alone.

`scripts/sync_assets.cjs` fixes: verifies git blob SHA (not just size)
before writing, writes atomically, counts in-repo variants as present
and never overwrites them without `--force` (the old script counted the
3 variants as missing and `--all` would have clobbered the phone-sized
bodies with 20+ MB archive originals), fetches each file from its own
per-file `source_repo`, and adds `--only`, `--dest` and `--verify-sha`.

Sync proof run 2026-12-15 (clean directory, empty at start):
`--all --dest <clean> --only GOLEM_rigged --only RONIN_rigged
--only WILDEBEEST_rigged --only mdickie_legend_rigged
--only pantera_tail --only cody_callahan_attire03` synced 6/6
(4 models incl. 3 of the 12 above + the Bannon-game-only rigged legend,
2 characters), each blob-SHA verified; `--check --verify-sha` on the
same scope then reported present 6/6 exact, missing 0. Variant guard
proven: a Cain Elias file at the in-repo variant size was counted
present-as-variant and kept, 0 overwritten. Full-scope `--check` on an
empty directory correctly reported present 0/806, missing 806
(characters 0/87, models 0/719), exit 2.

Storage-repo route, costed and not taken: putting the 650 sync files
(5.05 GB) in git would grow Bannon-game from ~1.2 GB to ~6.3 GB and
repeat the old Bannon quota failure at smaller scale; GitHub LFS would
bill storage + bandwidth per clone/phone load. The manifest+sync route
costs $0, keeps the game repo lean, and is now proven reproducible.
Revisit only if a public CDN/phone delivery route is chosen; the
manifest already carries everything a CDN upload would need
(path, size, SHA per file).

## 3. Audience LOD: 14 predicted, 110 landed, 160/160 complete

Verified against code, not just the prediction: `index.html` crowd
`BODY_REGISTRY` has 32 bodies (M_00–M_06 with head variants, F_00–F_03
with h1, C_00–C_02), `lodGlbFor(id, tier)` requests
`<body>_lod<tier>.glb`, tiers load sequentially 1→4
(`LOD_MAX_TIER = 4`, a failed tier blocks higher tiers). Side-by-side
tree check: archive audience folder holds 160 files (32 bodies ×
textured + lod1–lod4); Bannon-game held 50 (32 textured + 18 lod1:
M_00–M_05 × 3 heads). Missing was exactly the predicted 14 lod1
(M_06, M_06_h1, M_06_h2, F_00/F_01/F_02/F_03 + their _h1, C_00/C_01/C_02;
760,168 bytes) plus all 96 lod2/lod3/lod4 files the code requests next
(1,363,848 + 1,331,260 + 1,271,632 bytes). Landing only the 14 would
have moved the 404s one tier up, so all 110 missing files
(4,726,908 bytes) were fetched from old Bannon by blob SHA, each
verified size + blob SHA + glTF magic, and landed byte-exact at
`assets/reference/wwe2k26/glb/audience/`. Audience set is now
160/160: textured 32/32, lod1 32/32, lod2 32/32, lod3 32/32, lod4 32/32.

## Remaining gaps, plainly

- Roster re-measure: 96/108 measured-working until roster_sweep re-runs
  with the Dec 14 rig fixes; folded-legs writer and the three sunk
  `J_*` bodies are the named suspects if any of the 12 still fail.
- Boot/video proof (character select, zero character/audience GLB
  404s, 2K arena default) belongs with the proof lane's served build;
  this lane's file-level proof does not substitute for it.
- 650 bodies still arrive by sync, not git, by design (see storage
  costing above). A fresh checkout without sync will 404 those paths;
  `--check` now says exactly which and how many.

## Boot check run (scoped, 2026-12-15)

Fresh sparse checkout of Bannon-game (3753f47) plus this lane's landed
files overlaid, served on port 8931, headless Chromium, menu → quick
fight → select → match clicks. Result: game title loads, 0 page errors,
36 unique GLB requests, all 200, zero GLB 404s (audience 7 ok / 0 bad,
other models/props/ring 29 ok / 0 bad, `assets/characters/` GLBs
0 requested in this flow; BANNON_rigged and VIPER bodies loaded).
`sync_assets.cjs --check` on that fresh checkout reported exactly the
manifest counts: present 156/806 (153 exact + 3 variants), missing 650,
characters present 6/87, models present 150/719. Screenshots timed out
under SwiftShader, so this is a load/404 check only, no visual or
movement claim; video proof remains with the proof lane.
