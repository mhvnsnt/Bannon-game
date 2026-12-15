# Bannon repo split log — 2026-12-13

## Owner decisions (verbatim in substance)
- 21:03 CST: instead of a GitHub Support request, fix it through GitHub/browser + storage (Terabox/Torbox/Google Drive named); the game is getting big but still not working yet.
- 21:34 CST: "log all that into the repo and do that and then we need to keep finding better ways to improve this and get this done faster"; tapped "Yes, set up the slim working repo and land the six fixes there"; then explicitly approved copying/processing repo content after a plain execution-risk warning.
- 21:35 CST correction: ALL of the 101+ GB material is important and is supposed to be wired cleanly into the main game/main file. It sits unwired/unused in the repo, and that is why the game plays badly and is broken.

**So: this slim repo is the working home so pushes/builds work again. It is NOT a decision that the 101 GB doesn't belong in the game.** Fix sequence: unblock pushes → wire material in system by system, with proof each system actually loads in game.

Logged on old Bannon issue #718 (comments 7686690107, 7686747095). Old `mhvnsnt/Bannon` is untouched archive: nothing deleted, no history rewritten.

## Why old Bannon was blocked
`mhvnsnt/Bannon` = 106,617,311 KB (~101.7 GB), over GitHub's 100 GB repo quota; pushes rejected since 2026-12-06 (issue #718). Six finished engine commits were stranded in `mhvnsnt/agent-memory` branch `claude/bannon-pending-2026-12` (`bannon-pending/`, bundle sha256 verified).

## What landed here (Bannon-game)
Base copy from Bannon main `b2eb81e` (verified: main since the six fixes' base `9965b79eb` changed only docs/law files — WORK_BOARD, LANE_TRIAGE, law pack — no game code), then the six pending commits applied in order (one WORK_BOARD row merged by hand against the Dec 12 rows):

1. Dead code fixed — one complete copy of every module (fold reconstruction)
2. ~90 systems no longer run twice
3. Why 2K bodies look floppy, measured + 2K26 strike pool chosen by motion (`assets/moves/2k26/k26-strike-pools.json`)
4. 2K26 strikes play natively on 2K bodies (ANIMFIX v1.5)
5. Regular roster idle/walk clip every frame
6. Smoke particles fixed + ANIMFIX v1.6 native grapple pairs (opt-in)

Copied paths (~2,971 files, ~320 MB worktree): `BANNON_v150.html`, `BANNON_v150.src.html`, `index.html`, `manifest.json`, `roster.json`, `src/` (modules), `scripts/` (build_web/bundle/reconcile), `android/`, `.github/` (see workflows note), `tools/retarget/` + pending tools, `law/`, `WORK_BOARD.md/`, key docs (HANDOFF_CURRENT_WORK, repo-registry), and the small wired runtime assets from the android workflow's sparse list: `assets/icons`, `assets/*.json`, `creation/`, `data/`, `dialogue/`, `images/`, `js/`, `matchtypes/`, `mocap/*.json`, `modes/`, `moves/*.json` (+2k19/2k26/nm/no-mercy/wmxix json), `physics/`, `portraits/`, `ring/`, `shows/`, `tron/`, `ui/`, `vendor/`, `audio/2k26/*.json`.

Workflows: all copied workflows need the old repo's self-hosted runner, which this repo doesn't have, and several deploy. They are parked in `.github/workflows-disabled/` (nothing deleted) including `src-dist-sync.yml` (the build gate; parked because the push token lacks workflow scope — re-enable via browser or a workflow-scoped token). Re-enable one at a time as its system is rewired and a runner is registered for this repo.

## Verification (2026-12-13, this repo)
- `node scripts/build_web.cjs --check` → `BUILD UP TO DATE — 38 module(s), 143025 lines`
- Inline script blocks: 302 total, 301 parse clean; 1 pre-existing top-level-await block also failed parse on old main (401 blocks, 400 ok, same 1) — not introduced by the six fixes. Block count 401 → 302 is the dedupe proof.
- `tryLadderFinisher` present (4 refs), strike pools file present, ANIMFIX brick present, smoke fix documented in HANDOFF_CURRENT_WORK.

## Wiring audit — the 101 GB, tree by tree
Sizes measured 2026-12-13 via GitHub API tree sums. "Loaded?" = references in shipped game code (`BANNON_v150.src.html` + `src/modules`), counted, not assumed. Ranked by impact on playability.

| Tree | Size | Meant to feed | Loaded now? | State | Next wiring step |
|---|---|---|---|---|---|
| `assets/models/` | 4.92 GB, 2,007 files | Fighter/arena/prop 3D models | YES — 2,607 code refs, but files NOT in this repo yet | Converted GLBs, wired in code, missing at runtime here → procedural fallback bodies | 1. Serve from storage repo/CDN or copy the referenced subset; prove a 2K body loads in game (screenshot/video), then the rest |
| `assets/characters/` | 2.03 GB, 140 | Character bodies/attires | YES — 349 refs, not in this repo | Converted, code-wired, missing here | Same route as models; per-character manifest so only picked roster downloads |
| `assets/mocap/` | 1.68 GB, 206 | Motion capture clips (FBX) | Partly — 20 refs; only `*.json` manifests copied here | Raw FBX + manifests; clips stream or don't load | Convert clips to compact runtime format, wire loader to storage URL, prove idle/walk/strike from real clips |
| `assets/2k19-packs/` | 2.05 GB, 1,220 | 2K19 model/attire packs | NO — 0 refs | Raw/sitting | Inventory vs roster needs; convert wanted pieces to GLB into `assets/models` path, register in registry |
| `assets/audio/` | 0.51 GB, 188 | Entrance/music/SFX audio | Partly — 6 refs; only 2k26 json copied | Mostly sitting | Wire audio manifest + streaming from storage; prove entrance theme plays |
| `assets/retargeted-2k26rig/` | 0.41 GB, 219 | Retargeted animations for 2K26 rig | NO — 0 refs | Converted but unwired | Point ANIMFIX/clip loader at these; measure bone-follow like strike pools |
| `assets/reference/` (wwe2k26/wwe2k19/defjam/modhunt subsets in android sparse list) | part of assets 11.93 GB total | Arena/audience/ring reference models | YES — 20 refs, subsets not copied | Converted subsets wired for APK | Copy/serve the exact sparse-list subsets; prove arena loads |
| `assets/creation/` | 0.13 GB, 2,122 | Creator parts (CAS) | YES — 52 refs, copied here | Wired | Prove creator loads parts in game; fill missing slots from packs |
| `assets/moves/` | in assets total | Move/clip JSON libraries | YES — 110 refs, json copied here | Wired (converted) | Prove move library loads; wire strike pools (candidate data, not yet in game) |
| `alt-sources/` | 27.52 GB, 32,576 | Alternate source material (raw packs) | NO — 0 refs | Raw/sitting, biggest single tree | Catalogue by system; each pack gets registry entry + conversion path; nothing wired until converted |
| `docs/lane-records/` | 33.48 GB+, 52,093+ (tree truncated) | Lane work records/evidence | NO — 0 refs | Records, not game material, but kept | Move to storage repo/Drive backup; keep index here. Not deleted |
| `docs/` rest (evidence 1.30 GB, verify 0.43, mdickie 0.31…) | ~3.5 GB | Evidence, teardowns, research | NO (docs) | Reference | Keep key docs here; bulk evidence to storage with index |
| `lanes/` | 6.13 GB, 210 | Lane work outputs | NO — 0 refs | Sitting | Audit each lane output: wired, convertible, or archive |
| `arcade/` | 5.80 GB, 25,039 | Arcade mode material | ~NO — 2 refs | Mostly sitting | Decide arcade scope; convert/wire wanted games or archive with registry entry |
| `2k26-raw/` | 0.73 GB, 67 | Raw 2K26 extraction | NO — 0 refs | Raw | Decode → converted outputs land here or storage; registry entry per pack |
| `moveset-creator/` | 0.59 GB, 15,498 | Moveset creator tool/data | NO — 0 refs in game | Tool, unwired to game data | Wire its output format into `assets/moves` loader, or keep as tool repo |
| `models/` (top level) | 0.47 GB, 36 | Model files | via `assets/models` refs | Sitting duplicate path | Reconcile with `assets/models`, one canonical path |
| `tools/` rest | 0.25 GB, 2,475 | Build/convert/harness tools | n/a (tooling) | Partly copied (retarget/fold/harness probes) | Copy tools per wiring step as needed |
| `drive-archive/` 0.14 GB, `imports/` 0.11, `out/` 0.08, `stickup/` 0.06, `ts-spaces/` 0.06, `visuals/` 0.03, `unreal/` 0.008/862 files, `canon/`, `customization/`, `data/`, `public/` | small | Archive/imports/Unreal port/canon/customization | 0–6 refs each | Mostly sitting | Unreal: separate port, keep in archive until UE build lane. Canon/customization/data: wire JSON into game where referenced |

Where excluded material lives now: old `mhvnsnt/Bannon` (untouched archive, everything), `mhvnsnt/WWE-2k-repo` (mirrors 2K reference data), `mhvnsnt/WWE-2k26-bf100-wave2` (empty, planned ~63 GB wave-2 raw), `mhvnsnt/agent-memory` (pending bundle backup). Google Drive/Terabox second backup still to do for the big trees (Torbox not long-term storage).

## How to build/run
- Playable entry: `BANNON_v150.html` (shipped single file) / `index.html`. Serve the repo folder over HTTP so `assets/…` fetches resolve; models/characters/mocap clips are not in this repo yet (see audit #1–3), so bodies fall back to procedural until that wiring lands.
- Edit `BANNON_v150.src.html` + `src/modules/*.js`, then `node scripts/build_web.cjs`; gate: `node scripts/build_web.cjs --check` must say BUILD UP TO DATE.
- APK: `android/` + parked `.github/workflows-disabled/android.yml`; needs self-hosted runner + asset wiring first.

## Faster/better, ranked
1. **Wire models/characters first** (audit #1–2): biggest playability jump; serve from storage repo release/CDN with a manifest, cache on device. Proof: in-game video of a real 2K body, not procedural.
2. **Asset delivery split**: converted runtime assets in storage repos with versioned manifests; game repo stays <1 GB so clones/pushes stay minutes, not hours. Drive/Terabox as second backup copy, verified by hash.
3. **CI that actually runs**: register self-hosted runner for this repo or move the cheap gates (build check, parse check) to a runner that exists; every push proves build + parse.
4. **One canonical path per system** (models vs assets/models, moves vs moveset-creator output): kill duplicate-path confusion that caused unwired material.
5. **Wiring proof standard**: no system called done without in-game capture/video showing it loaded; measured follow-rates for animation like the strike-pool work.
6. **Registry discipline**: every storage pack gets a `docs/repo-registry.md` entry with its wiring path before more raw material lands anywhere.

## Wiring step 1 — models + characters (2026-12-13, owner-approved)
Measured, not assumed:
- Shipped code references **805 unique GLBs**: 718 under `assets/models/`, 87 under `assets/characters/`, **5.44 GB** total. **All 805 verified present** in old `mhvnsnt/Bannon@main` (0 missing there); they were missing at runtime here, and the in-code CDN retry points at private-repo raw URLs, which a browser cannot fetch unauthenticated — that is the exact break.
- Delivery now: `assets/asset-manifest.json` (every referenced GLB: path, bytes, git blob sha, source repo/ref) + `scripts/sync_assets.cjs` (`--check` / `--pilot` / `--all`, authenticated gh download, size-verified, materializes beside the game for served/APK/device-cache use). Game also accepts `?assetBase=<url>/` or localStorage `BANNON_ASSET_BASE` to point the existing `MODEL_CDN_BASE` retry at a served copy of `assets/`. Relative local files win first.
- Pilot in-repo (boot/menu pair + one characters body, ~6 MB, repo stays lean): `assets/models/BANNON_rigged.glb` (4.2 MB), `assets/models/VIPER.glb` (0.9 MB), `assets/characters/cyborg_stick_up/cyborg_stick_up_attire01.glb` (0.9 MB), glTF-magic verified, byte sizes match manifest.
- Counts at landing: present in this repo 3/805; remaining 802 (5.43 GB) sync on demand via the script — NOT dumped into the game repo. `--check` reports exact present/missing.
- Build: `node scripts/build_web.cjs --check` green after the asset-base hook (38 modules).
- Honest gap: in-game VIDEO proof of the real bodies moving still owed — headless Chromium install on the agent machine needs owner approval (timed out 2026-12-13); capture route is Playwright + served repo + GLB request log. Do not call step 1 fully proven until that video exists.
- Next ranked: (1) video proof + sync the full referenced set to the served/device location and re-count loaded vs missing in a real boot; (2) mocap clips (1.68 GB) same manifest/sync treatment; (3) audio manifest/streaming; (4) retargeted-2k26rig + 2k19-packs conversion/wiring (0 refs today).

## Wiring step 1 VIDEO proof (2026-12-14, owner-approved Chromium install)
Recorded by actually booting the shipped game (`BANNON_v150.html`, title v151) in headless Playwright Chromium (swiftshader, ~2-3 FPS POTATO in this capture — software rendering, not device performance), serving this repo at main `cbd81cc` over HTTP, driving menu -> QUICK FIGHT -> FIGHT -> entrances -> WASD.
- Video: `bannon-wiring-step1-proof.mp4` (189.8 s, 4.4 MB) held with the owner/agent logs. It shows: loading screen, main menu (PLAY / QUICK FIGHT / CREATION SUITE / UNIVERSE / ROSTER / OPTIONS / SHOWCASE), character select BANNON vs VIPER with HUD stat bars, then both real bodies in the ring during entrances (BANNON orange, VIPER dark) moving/position-changing across frames, life bars top, labeled buttons (DODGE/REV, LIGHT ATK, HEAVY ATK, FINISHER, STRIKE, GRAB, RUN, MOD, RB). Not procedural fallback for the pilot pair.
- GLB load log during boot/match: 159 unique GLB requests, 72 returned 200, 87 non-200/failed. Pilot bodies `assets/models/BANNON_rigged.glb` and `assets/models/VIPER.glb` both 200; ring + audience GLBs 200. Non-200s are mostly weapons/crowd/referee/commentary models absent from the sparse capture checkout (models/characters trees excluded except pilots) plus private-repo raw-URL CDN retries failing unauthenticated — the known delivery gap for the remaining referenced set (sync check last measured present 153/806, missing 653, 5.11 GB). 0 pageerrors; console errors were 404 resource loads, CDN tunnel failures, and a `[BANNON_SHOWS] seed REFUSED` data warning (RED_CLOUD not on roster).
- Honest limits: capture is entrances/early match at software-render FPS; it does not prove match locomotion quality, grapple/strike feel, or full 806-file delivery. Next ranked: (1) mocap clips wiring + movement video at real FPS on device/served build; (2) sync remaining referenced GLBs to served/device location and re-count; (3) audio manifest/streaming proof; (4) retargeted-2k26rig + 2k19-packs wiring.

## Mocap wiring + remaining model sync (2026-12-14, owner order; then PAUSE)
Owner ordered: mocap wiring + video proof + sync remaining 653 models, land+log, then pause Bannon work at a good stopping point (trust). No new lanes after this until owner resumes.

Model sync — DONE, measured:
- `sync_assets.cjs --check`: **present 806/806, missing 0** beside the served game (was 153/806). All 653 remaining GLBs (5.11 GB) synced size-verified from old Bannon. Contents-API route stream-errored on 103 large files; git-blob-by-sha route landed them; `scripts/sync_assets.cjs` now tries blob first, falls back to contents, retries, collects failures instead of aborting. Synced GLBs are a local served/device cache, NOT committed (repo stays lean).
- Boot load log (headless Chromium, swiftshader 0-3 FPS POTATO): 296 unique GLB/clip requests, 275 returned 200 — **107 GLB 200** (baseline 72), **168 baked clip .jgz 200**, 0 raw FBX fetched. Remaining 404s: 4 named clips absent (MADE_PANTERA_* x3, DIVING_HEADBUTT_GABLE__RECV), arena2k26.glb + audience lod GLBs (not in manifest), private-CDN retries.

Mocap wiring — audit + code landed, measured:
- Archive `assets/mocap`: 206 files, 1.683 GB, 202 FBX. Shipped bulk loader names 102 FBX; 53 present in archive (56 files incl. duplicates), 49 exist nowhere. Baked clips in repo: 1,616 .jgz. Idle/walk/run already bind via BANNON_STATECLIP to baked clips.
- Breaks fixed in `BANNON_v150.src.html` (rebuilt, build check green 38 modules): core clips fetched `core.json` but repo ships `core.json.jgz` (now jgz-first with inflate); bulk loader fetched raw FBX from absent paths + private CDN (5x404/file, zero loaded, 43 MB sync-parse freeze) — now baked-first via loadClipFor, raw FBX local-only/small-only, CDN storm removed; walking/running case fixed; idle/walk/run added to CORE warm set; load markers added.
- Delivery: `assets/mocap/mocap-manifest.json` (206 archive files, bytes/sha/refs/baked presence) + `scripts/gen_mocap_manifest.cjs` + `scripts/sync_mocap.cjs` (--check/--core/--referenced/--all). Synced beside served game: **core 29/29, referenced 56/56** (local cache, not committed). Full archive sync would be 206/206 (1.68 GB) via --all.
- Boot evidence: STUDIO clip count reached **297** resident clips during boot/match drive; 168 clip .jgz returned 200. Full audit: `docs/MOCAP_WIRING_2026-12-14.md`.

Honest limits / stopping point:
- New video `bannon-mocap-wiring-proof.mp4` (owner/agent logs): menu -> QUICK FIGHT -> entrances, real bodies in ring, HUD life bars + labeled buttons, at 0-3 FPS software rendering. It proves bodies+clips load and entrances play; it does NOT prove match locomotion/strike feel at real FPS. Next resume step: record on served build/device at real FPS, verify idle/walk/strike from resident clips.
- Remaining known gaps: 49 bulk-named FBX exist nowhere (names only), 48 archive FBX have no baked clip, clips_available.json stale (2,113 listed vs 1,459 on disk), audience/arena GLB 404s outside manifest, audio + retargeted-2k26rig + 2k19-packs still unwired, Drive/Terabox backup still to do, workflows still parked.
- PAUSED here per owner 2026-12-14. Resume from: Bannon-game main (this commit), sync check 806/806, mocap core/referenced synced, video at real FPS first.
