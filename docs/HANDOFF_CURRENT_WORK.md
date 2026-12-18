# Handoff: current work

Running log so other agents can pick up. Append your own section; do not rewrite other sections.

## Arena creator: all custom arenas preserved for Unreal (2026-11-19)

**What was done**
- Catalogued every arena and venue in the repo with screenshots from the current web build: `docs/arenas/ARENA_CATALOG.md`, images in `docs/arenas/img/`, taken by `tools/harness/arena_catalog_capture.cjs`. The set covers 17 promotion presets, 3 base ring themes, 5 environments, 6 economy venues and the canon venues from the books.
- Researched how the 2K23–2K26 arena creator is organised, plus real-world ring, barricade, stage and cage dimensions, with cited URLs: `docs/arenas/ARENA_CREATOR_DESIGN.md`.
- Wrote the Unreal arena creator in `unreal/Source/BannonEngine/{Public,Private}/Arena/`:
  - `UBannonArenaDefinition` (UPrimaryDataAsset, type `BannonArena`) with 2K-style category slots;
  - `UBannonArenaJsonLibrary` for JSON load and save;
  - `ABannonArenaBuilder`, which builds a venue at real scale in cm, with placeholders until art fills the slots.
- Preserved every arena as JSON: `unreal/Content/Data/Arenas/*.json` holds 26 arenas, including the canon-only `canon_the_pit.json`, and `venues/` holds 6 shells. They are generated from `BANNON_v150.html` by `tools/arenas/export_web_arenas.cjs` and checked by `tools/arenas/validate_arena_json.cjs`.
- Legacy web arenas are untouched. An open item for the owner-requested 2K arena-creator source/assets was added to `HANDOFF_OWNER_REQUESTED_SOURCE_INTEGRATION.md`.

**State**
- UE is not installed on the box. None of the C++ has been compiled; only the structural gate (`scripts/verify_unreal_modules.cjs`) and the JSON schema validator ran.
- The web build has no embedded ring or octagon GLB (`RING_GLB_B64` / `OCTAGON_GLB_B64` are undefined), so every web arena uses the procedural ring.

**Next (once UE 5.8 is installed)**: full list in `docs/arenas/ARENA_CREATOR_DESIGN.md` §6.
1. Compile and fix `BannonEngine/Arena`.
2. Register the `BannonArena` primary asset type in DefaultGame.ini, and import the JSON into definition assets.
3. Test map with `ABannonArenaBuilder` (`ArenaJson="buc.json"`); screenshot all 26 arenas from the same cameras as `docs/arenas/img` for before/after.
4. Replace placeholders with production kits (ring, stage per shell, trons, barricades, announce tables, crowd, ribbons) and render the `gen:` textures.
5. Wire the post-process/fog, the entrance director (`GetStageFrontCm` / `GetRampEndCm`) and rope physics (`ApplyToArenaActor`).
6. Build an in-game creator UI on the same spec.
## Sourcing rule (Mars, 2026-11-19)

If it isn't accessible on Steam, go find it anywhere else — archive.org, modding communities, wherever it can be gotten from. Don't ask, don't wait. (Mars owns a lot of games on Xbox and there's no way to get those files off an Xbox, so alternate sourcing is the path for all of them.)

## Gates green + UE verified against real 5.8.2 headers + commercial-grade handoff (Claude, 2026-11-21)

**Read first:** `docs/MUSE_HANDOFF_COMMERCIAL_GRADE.md` — postmortem with evidence (every agent, not just
Muse), the operating procedure, the Unreal/Lyra build order, the procedural→commercial port matrix, the KEEP
list (active ragdoll, struggle/botched lifts, the teeter) and the path to 2K26 / UVPW / Neckbreaker.

**What was done**
- Shipping gate (`build_web.cjs --check`) had been RED on main and every PR since ~2026-09-03: the dist had
  2,540 lines the src never got. `scripts/reconcile_src_dist.cjs` repaired it by three-way merge (base 58ed2fd,
  0 conflicts, 0 work lost, shipped game byte-unchanged). `build_web.cjs` now refuses to overwrite a
  hand-edited dist. (`67db387`)
- Integration gate (every PR to main) was RED three ways — fixed with adversarial tests: UE contract now
  "UE5 >= 5.3" (project is 5.8, engine fork is 5.8.2); exact merge-marker lines; locomotion authority:
  BannonReferee now moves through CharacterMovement (was gliding via SetActorLocation), dumpster no longer
  teleports a body into collision, camera director gets a reasoned AUTHORITY-OK exemption. (`b4148b1`)
- `scripts/verify_ue_includes.cjs` (new): all 1,894 `#include`s resolve against real UE 5.8.2. Three didn't —
  fixed: the ContextualAnimation grapple wrapper (called a manager that doesn't exist in 5.8.2), GodModeHUD,
  BannonMDickieParser. `verify_ue_api.sh`: 51 PASS / 0 FAIL. (`d45aac2`)

**State**
- Still UNCOMPILED: no machine here has UE. Everything above is HEADER-VERIFIED (real headers), not compiled.
- 69% of the 387 UE .cpp files are shells/stubs; 0 .uasset; Lyra wired ~0%. Phase 0 (a UE 5.8 build machine)
  is the blocker and needs the owner.

**Updating your open PRs (#144–#183) after this merges:** merge origin/main; if `BANNON_v150.src.html`
conflicts, `git checkout origin/main -- BANNON_v150.src.html`, then `node scripts/reconcile_src_dist.cjs --write`
and `node scripts/build_web.cjs --check`. Full procedure: handoff §3.7.

### Update (Claude, 2026-11-21, later) — CI is down for billing; nothing has deployed since Oct 14
- GitHub annotation on every failed job: "The job was not started because recent account payments have failed or
  your spending limit needs to be increased." No PR since ~Oct 23 was CI-verified; the Pages site is frozen at
  run #213 (2026-10-14); the APK/OTA build can't run; `dist/` (the OTA's files) has been empty since 2026-10-08.
- Owner decided 2026-11-21 to make the repo public (free GitHub-hosted runners; also makes the OTA/model raw URLs
  reachable). Agents can't flip it — the session proxy blocks repo-settings writes; the owner clicks it.
- Self-hosted runner kit for when it goes private again: `tools/ci/self-hosted-runner/` — one-command install
  (Oracle Always Free arm64 for gates/Pages; x86_64 needed for the APK — aapt2 is x86_64-only on Linux).
  Every workflow's `runs-on` now reads `vars.BANNON_RUNNER` (APK: `vars.BANNON_RUNNER_X64`); unset = GitHub-hosted.
- 19 book-manuscript files are tracked on main (CLAUDE.md said never commit them); owner OK'd them going public.
## Muse owner-source integration: Grok Bot's declined items + VPW2/KoC2 (2026-11-19)

**What was done**
- Landed Grok Bot's three declined items (from `HANDOFF_OWNER_REQUESTED_SOURCE_INTEGRATION.md`, PR #97) plus Mars's sourcing expansion (VPW2 + KoC2 as top priorities, all Japanese games): PRs #103 (MDickie world + Fire Pro CPU logic), #104 (KoC2 grappling + crowd specs), #106 (2K→Unreal: controls, reversals, camera + entrances, move maps), #107 (northstars: Shot Caller, Flow, turnbuckle, crowd, ragdoll). Lane D's VPW2 wiring docs (`docs/jp-sourcing/`) merged on `muse/owner-source-integration` (this branch).
- VPW2 fully extracted (28,302 files, 194 MB, 13,090/13,090 verified) and KoC2 fully extracted (49,214 files decoded, Spike LZSS cracked) into western-heart (`muse/jp-sourcing`, `muse/koc2`); VPW2 binaries (23,306 files) pushed via git+PAT.
- Companion handoff: `HANDOFF_MUSE_OWNER_SOURCE_INTEGRATION_PROGRESS.md` (root) — per-lane commits, Steam-gated items, shared decisions, what needs Mars's call.
- Canonization list started (481 entries: Hidden 25 + VPW2 + KoC2) in the coordinator workdir; Lane F's per-wrestler multi-source index is live on `muse/owner-multisource` (`5060d58c` — 25 wrestlers x 22 games, 141 appearances, models + movesets + parts). Lane G's 2K arena/ring creation-suite research + scaffold is live on `muse/owner-arena-suite` (`af11ffb2`); the 2K arena files themselves are Steam-gated on the 2K downloads.

**State**
- UE work across these lanes is STRUCTURALLY_VERIFIED only (no UE toolchain in the sandbox) — first real UE compile is still the shared next proof.
- KoC2 binaries (~2.7 GB) still need a home decision (git-lfs, a release, or the Oracle VM). KoC2 movesets are a gap (binary file 02010 record layout still open RE).
- Steam-gated: 2K25/2K26, newer Wrestling Empire, Fire Pro (downloads need Mars's Steam login; the full-pull program is driving them). Mars owns 2K26 on Xbox only, not Steam.

**Next**
1. PR `muse/owner-source-integration` (Lane D docs + this log entry + the companion handoff).
2. First real UE compile of the merged lanes.
3. Agree the shared crowd-state accumulator (Lane C P8 `crowdFavor` ↔ KoC2 crowd psychology) before either lane writes implementation.
4. Lane F multi-source index → canonization naming walks the list with Mars.
"I own like hundreds of games on Xbox and anytime I mention certain games you just have to go get them because I own so many games that are like on disc and on Xbox and there's no way to actually get them to you but you have to go use the games in the commercial files and the actual source anyway."
## Pre-made parts first (Mars, 2026-11-20)

Don't hand-build what already exists and works well. Before decoding/decrypting/reverse-engineering/building anything from scratch, go get the pre-made part from wherever it already exists and work FROM it.

Mars's machine metaphor: "you don't build a battery for a machine or a cog for a machine from scratch you order it online and you just replace the cog."

Spend the work on the innovative parts, not re-doing what's already well-built. Source categories: commercial games; open source; closed-source teardowns; fan translation / ROM hacking scene; modding community; fan-made tools and docs; decompilations (decomps) and recompilations (recomps); community knowledge (Xentax/ZenHAX, TCRF, wikis, FAQs, archive.org).

## Web-game upgrade program (2026-11-19, coordinator: Muse)

**What was done**
- Integration branch `muse/web-upgrade` (head 4404c360): main (81435eae7) + wwe2k-wireup (aead3fd1) merged with ZERO conflicts. Verified: 22 wwe2k components, AKI retarget plan, characters dir, 33 arena JSONs, 12 FBX clips; BANNON_v150.html carries both sides (presentation standard + FBX moves).
- KEY FINDING: BANNON_v150.html (4.16 MB) is the live engine — all recent engine fixes went there; index.html is stale v116 (3.86 MB). The AKI retarget plan's claim that index.html is the working engine is wrong per git history; anchors must be verified against BANNON_v150.html.
- Fanned out three workstreams (branches off muse/web-upgrade): MODELS (muse/web-upgrade-models), ROPES + RING (muse/web-upgrade-ropes), PHYSICS MOVES (muse/web-upgrade-physics). FRONTEND + HOSTING follow after 1–3 land and merge.

**Mars's rules folded in (2026-11-19)**
- Multi-source roster: per wrestler, multiple models (one per source game) + multiple movesets (one per source game), mix and match freely; roster/creation frontend picks model and moveset separately.
- Canon program: pulled-in wrestlers get custom canon names (Numbered/On-Engine), bio, numerology + astrology; creation suite supports parts-mixing across games + whole model as attire; character data model carries canon identity fields (canon_name null until Mars approves; real name is the working label — do NOT invent canon names).
- Arena directive: 2K ring/arena pieces + full creation suite wired like the K2 menus; arena creator follows 2K categories (venue, stage, titantron, ramp, ring, ringside, lighting, crowd, signage, props); Bannon's own versions built from 2K pieces when the full-pull lane delivers them.
- Design rule: innovative systems done the commercial way — no big flashing score, no obstructive HUD; quiet, immersive presentation.
- Standing: no merge to main before Mars's visual confirmation (the playable link IS the check); legacy procedural = selectable options, never deleted; arena mapping UNCONFIRMED; 53 move renames pending (do NOT invent names).

**State**
- Workstream agents write status to their own docs/handoff/web-upgrade-<stream>.md (not this file — avoids merge conflicts); coordinator consolidates here at integration.
- Do not touch: Grok Bot's branches; unreal/ (read-only for this program); the declined-items coordinator's 2K/VPW2/KoC2/Steam sourcing; the PAC lane; the VPW2 hidden-25 render lane; the arcade chat's live site.

**Next**
1. Merge the three workstream branches into muse/web-upgrade when they report.
2. Spawn FRONTEND (HUD2K wiring, upgraded-defaults UI, legacy options, performance pass), then HOSTING (Oracle VM deploy + phone-sized play test).
3. Deliver the playable link to Mars; main merge follows his confirmation.

## Web-game upgrade: ropes + ring merged (2026-11-19)

- Merged `muse/web-upgrade-ropes` into `muse/web-upgrade` (eacd062c → e7a728f3, 7 files, +1649, 0 deletions, gitleaks clean).
- Ropes are real Rapier physics objects now (brick `BANNON_ROPES_RAPIER` in both engine files, 12 ropes / 108 bodies, 10/10 headless tests in `tools/harness/rope_rapier_truth.cjs`). Real ring GLB `assets/ring/bannon_ring.glb` is the default; procedural ring is a selectable option ("Classic procedural ring"). Arena creator gained a Ring Model row, a real-rope-physics toggle, and Ring Parts drop-in slots. Detail: `docs/handoff/web-upgrade-ropes.md`.
- NOT yet browser-verified: live check must assert `BANNON_RING_GLB.info().status === 'glb'` and `BANNON_ROPES_RAPIER.status().built === true` after the bell.
- Open: no baked BANNON logo on the mat; no octagon GLB yet; 2K ring/arena pieces pending the full-pull lane (slots ready). Models + physics-moves workstreams still running; frontend + hosting follow.

## Web-game upgrade: physics moves merged (2026-11-19)

- Merged `muse/web-upgrade-physics` into `muse/web-upgrade` (68fb9ceb → 63c8d7de, 458 files, +27,401/−65, 0 file deletions vs each parent). Merge conflicts were the two engine files' end-of-file bricks only — resolved keeping BOTH sides' bricks (ropes, then AKI); post-merge syntax verified (220 + 212 inline script blocks, 0 failures via node --check).
- AKI retarget is in: converters `tools/aki/aki_to_bannon.py` + `tools/tekken/whanim_to_bannon.py`; 429 clips (46 AKI + 383 Tekken, manifest 985→1,414); per-game moveset registry `assets/moves/moveset_sources.json`; roster 121→127; bricks `BANNON_AKI_MOVES` + `BANNON_MOVESET_SOURCES` in both engine files; CAPTURES +25, PAIRS +20. Detail: `docs/handoff/web-upgrade-physics.md`.
- Gates: G1–G5, T1–T5, G6, G7, G8, G10 PASS (G7 caveat: damage=0 by the hp measure; G5 handedness UNVERIFIED). **G9 NOT DONE — needs Mars's eyes on the live game** (headless harness runs ~1fps under SwiftShader and cannot catch the spear mid-flight).
- Open: dive-clip gap (poseDive fully procedural — Frog Splash data-only); submission-clip gap (no poseHold/poseSub); the four + Pantera/Yukihyō not in the HTML engine's spawnable roster (frontend's job); King voice/sfx + pantera_leoman_t3real.glb not fetched; pre-existing .src.html drift (missing full-pull FBX CAPTURES/PAIRS — frontend should sync); 82 pre-existing gitleaks findings (not this program's).
- Models workstream still running; frontend + hosting follow.

## Web-game upgrade: models merged (2026-11-19)

- Merged `muse/web-upgrade-models` into `muse/web-upgrade` (376a34c3 → f9a486ab, 16 files, +8,255/−102, 0 file deletions vs each parent, gitleaks clean). Merge conflicts: `BANNON_v150.src.html` end-of-file bricks only (resolved keeping BOTH sides' bricks — AKI, then models — mirroring the clean auto-merge of `BANNON_v150.html`, brick order ropes → AKI → MOVESET_SOURCES → MODEL_SOURCES in both files) + one `tools/harness/harness_lib.cjs` formatting conflict (kept the HEAD side; semantically identical). Post-merge syntax verified (221 + 213 inline script blocks, 0 failures via node --check); model data byte-identical between the two engine files.
- Imported GLBs are the default roster now: canonical data `src/data/model_sources.json` (+ `.ts`) — 34 characters, 76 model sources (55 rigged, 21 static), 33 defaults; per wrestler N models keyed by source game, 4 attire slots, parts API, canon identity fields (`canon_name` null until Mars approves — nothing invented; 18 candidates are PROPOSALS ONLY). Engine: 24 new + 9 changed `CHAR_MODEL_DEFAULTS`, 76 `MODEL_LIBRARY` rows, rigged alts by 2K slot, 9 legacy defaults kept as `*_legacy` (never deleted), `Chest` added to `BONE_MAP_EXACT`, per-character bind-height hook, `BANNON_MODEL_SOURCES` end brick registering the 22 new characters. Roster JSONs 32 → 59 entries. The four Numbered CPU auto-rigged in Blender (rigid part assignment; 22 Mixamo joints each; skinqa 4/4 PASS) — usable in-ring with a rigid-segment look; UniRig remains the documented GPU upgrade path. Detail: `docs/handoff/web-upgrade-models.md`.
- Verification: harness 4/5 PASS — Cain 2.129 m, Titan 2.00 m exact, Theory 1.70 m exact (static, as expected), Perk 1.803 m; **Pantera FAILs height only (2.174 m vs 1.93 m target), cause PROVEN: `BANNON_SCULPT` stretches the mesh at bind (engine-assigned DNA shape), not the bind scale** — fix belongs in the sculpt/DNA lane (normalize morphed mesh to pre-sculpt height, make `size` girth-only, or measure height post-sculpt). Second real engine issue found: the sculpt recomputes bounding boxes on meshopt-quantized meshes and poisons them (±32767 raw int16 reads) — it needs a denormalization-aware vertex path. Both flagged for the frontend lane; tolerance was NOT widened to hide either.
- Caveats: Theory gets no default (all 4 attires are unrigged statics); physics skeleton stays fixed scale (taller/shorter visuals may show slight grip-position mismatch — pre-existing). Creds file `~/.git-credentials-bannon` vanished mid-lane and was rebuilt from the PAT in the local .env (something is deleting dotfiles in $HOME — same class of loss as the earlier /tmp wipe).
- All three first-wave workstreams are now merged. FRONTEND spawns next, then HOSTING + the phone-sized play test.

## Web-game upgrade: frontend merged (2026-11-19)

- Merged `muse/web-upgrade-frontend` into `muse/web-upgrade` (0a42646c → 28e97a7a, 21 files, +4,432/−163, 0 file deletions vs each parent, clean merge with no conflicts). Post-merge syntax verified (222 + 214 inline script blocks, 0 failures via node --check). Gitleaks: 3 hits, all the same false positive (`generic-api-key` on the filename string `rapier_wasm3d_bg.wasm`) — 0 real secrets.
- Upgraded stuff is forefront now: `BANNON_FRONTEND` engine brick (both files) with per-wrestler model picks in localStorage, select-screen MODEL + MOVESET cyclers (procedural always last, labeled Retro/Classic), and `BANNON_HUD_BRIDGE` — the engine previously had NO message listener at all, so GameClient's syncs went nowhere; the bridge posts live match state at 10 Hz and accepts model/moveset/start/arena messages. GameClient: HUD2K wired (live bridge state, SIM fallback with no invented numbers, fake 85% opponent bar deleted), select screen rebuilt from roster.json (59, separate MODEL + MOVESET pickers, PROPOSAL badges, numerology chips), live iframe URL, arena GLB/rope defaults, plus a one-line fix for a pre-existing `isMediaPipeActive` ReferenceError. CreationSuite: whole-model-as-attire + parts-mixing panels, picks persist via the profile save path. Canon backfill: 9 canon cast members had no MOVESET_DB entry (models generator filtered them out) — fixed in the generator + `apply_brick` now replaces in place. `.src.html` drift synced (6 missing WRESTLING_* CAPTURES/PAIRS). Harness: `frontend_verify.cjs` + iframe page, `frontend_perf.cjs`, HUD2K render check, `BANNON_RAPIER_LOCAL=1` route hook, and a `selectAndFight` csStart fix (the old code re-clicked the FIGHT button after fallback startFight, restarting as BANNON vs VIPER — proven by a startFight spy). Detail: `docs/handoff/web-upgrade-frontend.md`.
- Sculpt fixes (items 9a/9b, v150-only — `.src.html` has no BANNON_SCULPT): height lock + denormalization-aware quantized-mesh path. **Pantera 2.174 m → 1.891 m vs 1.93 m target**; tolerances NOT widened. Models harness now 5/5 PASS (was 4/5). Frontend verify run 6: 40/41 PASS — iframe phase fully green (HUD arrives, picks + BANNON_START_MATCH post, MATCH_SETUP PANTERA vs BANNON, gameState fight, tekken7 applied). Scoped tsc 0 errors. Rope truth harness 10/10 (isolated physics). HUD2K standalone render PASS, eyes on.
- **TOP OPEN ITEM — rope visual broken in-game (ropes lane).** Run-5/6 fight frames show the ropes as a tangled zigzag web; proven not a slow-motion artifact or render bug (after 5 simulated seconds nodes still zigzag, adjacent steps up to 0.91 m; base positions perfectly straight; isolated truth harness passes 10/10 — the in-game dynamics diverge from the harness somehow, not yet isolated). PLUS rope building is flaky at menu: run 6's single FAIL was `built:false` with `rapierLive:true` after a full 60s poll; a probe run never built in 90s — no reliable build trigger. The frontend lane did NOT touch the ropes brick or change the ropes-ON default. A dedicated ropes-fix lane follows this merge; the playable link must not go to Mars with tangled ropes.
- **Theory spawns in a male body (models lane).** She has no rigged default, so the archetype fallback gives her the shared brawler body (WRECK_PATTERSON.glb) — `fighterOptsFor` carries no gender, so the female branch never fires for roster characters. She spawns correctly as THEORY with a real loaded body; the gender gap in the data model is the models lane's fix. Recorded as an open item.
- Perf measured, no safe win shipped: boot is parse-bound (~26–32s to DCL/load, 51–56 long tasks totaling ~31s; slowest resource is the 4.1 MB BANNON_rigged.glb at ~15s). The frontend lane adds no measurable boot cost (+36 KB, +0.8%). The bottleneck is the single-file architecture (refactor forbidden) — a future lane's engine surgery, not frontend work.
- Other gaps recorded for the hosting lane: the React app has no build/serve entry in this repo (root index.html is the stale v116 engine file) — full GameClient-in-browser verification needs the hosting lane; SYNC_SUPERSTAR_DNA has no engine consumer (CreationSuite picks persist but aren't applied in-ring yet); no per-limb damage % in the engine (dislocation only); `danger` always false (no KO type); `managers` always empty; p3/p4 cyclers dim; Rapier loads from the esm.sh CDN at runtime (vendoring is a hosting-lane call). No live play test yet — hosting must run the handoff's live-check assertions.
- Next: ropes-fix lane, then HOSTING (Oracle VM deploy + phone-sized play test), then the playable link to Mars.

## Web-game upgrade: ropes-fix merged (2026-11-19)

- Merged `muse/web-upgrade-ropes-fix` into `muse/web-upgrade` (694e9a37 → 1c0b9cc2, 5 files, +601/−50, 0 file deletions vs each parent, clean merge with no conflicts). Post-merge syntax verified (222 + 214 inline script blocks, 0 failures via node --check); gitleaks clean. Coordinator verified the ropes brick is mirrored between the engine files (only diff: two blank lines at a script seam in .src.html — whitespace only).
- **Both rope defects fixed, root causes proven.** Defect 1 (tangled zigzag ropes in-game): the brick evaluated the mass-spring law once per BPHYS.step at the frame dt (0.044 live) while the world integrates at fixed 1/120 substeps — the chain's longitudinal mode (ω≈60.6 rad/s) is unconditionally unstable past dt≈0.033 s, so every slow frame shredded the ropes (proven by controlled stepping: dt=1/60 settles, 0.03/0.05/0.09 explode; contact census 0 — collider cause ruled out; the truth harness passed only because it stepped at 1/60). Fix: new `wrapWorldStep` rides the springs on `world.step`, once per actual substep at 1/120 (deeply stable at any frame rate); `applySprings` unchanged. Defect 2 (flaky build at menu): race between two world-creation paths (the brick's wrapped BPHYS.world vs the menu preview fighters' buildAR, which bypasses the wrapper); the old tick stopped as soon as `__bpw` existed, so if buildAR won, nothing at menu ever retried. Fix: `ensureRopes` creates the world when Rapier is live and none exists, and the init tick is persistent-until-built (stops only on built, a terminal state, or a 10-min backstop). Detail: `docs/handoff/web-upgrade-ropes-fix.md`.
- Verification: probe on fixed code (2 runs) — builds at menu the same second Rapier lands, 12 ropes/108 bodies, builds:1; all four dts settle (adjY ≤ 0.095 transient, smooth sag; was 1.0–1.5 exploding); live fight at hostile 0.044 dt: adjY 0.006–0.087 over 20 s; a fight started with NO world and NO ropes rebuilt straight within 5 s. Eyes on frames: three clean level ropes per side, no zigzag, no web, no dip to the mat, holding shape mid-move. Truth harness 14/14 PASS (new hostile-dt phase + maxAdjY zigzag meter; settled behaviour preserved exactly). frontend_verify ×3: ropes check 3/3 PASS (12/108 at menu); runs 2–3 were 40/41 with the single failure a HUD-sample harness snapshot race (proven a coin flip by construction, varies even with ropes unbuilt — fix belongs to the frontend lane, not a ropes failure).
- **Coordinator decision — Rapier timestep mismatch, LEFT AS IS:** `world.timestep` defaults to 1/60 and the game never sets it, while BPHYS counts each `w.step()` as 1/120 — the world runs 2× BPHYS's bookkeeping (proven: one step delivers dv=−0.498 m/s, not −0.250). All physics tuning was validated under it; changing it would halve all physics speed. It is also why settled sag is ~0.054 m, not the nominal 0.025 m — pre-existing tuning, deliberately not re-tuned. Recorded here as a known engine-wide quirk, not a blocker.
- Open, not blockers: the HUD-sample harness race fix (frontend lane's); P1f boundary (a world destroyed by hand after a successful build doesn't rebuild at menu — bounded retry by design; no engine path does this, and the fight path self-heals).
- Next: HOSTING (Oracle VM deploy + phone-sized play test), then the playable link to Mars.

## Web-game upgrade: physics-references study merged (2026-11-19)

- Merged `muse/web-upgrade-physics-study` into `muse/web-upgrade` (b6abbe1c → cd78d935, 6 files, +995/−0, 0 file deletions vs each parent, clean merge with no conflicts, gitleaks clean). Docs only — no engine files touched.
- Deep study of the three games whose physics Mars wants: Casual Pro Wrestling, Gang Beasts, Human Fall Flat — HOW the physics feels and works (grab, momentum, weight, floppiness, recovery), not just named systems. Deliverable in `docs/physics-references/`: one file per game (CPW 243 lines, Gang Beasts 227, Human Fall Flat 206) + `synthesis.md` (27 design inputs DI-01–DI-27 mapped to the exertion extension plan's Phases 0–7) + `verify-log.md`. Evidence: 27 FETCH-VERIFIED sources (bytes + sha256 — the full live CPW manual, both Boneloaf interviews, both Sakalauskas interviews, the Game Developer HFF2 piece, Steam forums with the dev-quoted KO numbers, reviews), 2 SEARCH-VERIFIED wiki pages (Fandom blocked curl, recovered via page-text fetch), 8 SEARCH-VERIFIED snippets for corroboration only, 0 UNVERIFIED, 0 BROWSER-GATED. The agent did not play any of the three games; every feel claim is traced to a cited source. Detail: `docs/handoff/web-upgrade-physics-study.md`.
- Top inputs: (1) HFF2 rule — never tune the struggle out (Sakalauskas scrapped 3 years of sequel work when it got "too stiff, too polished"; the wobble is the product). (2) CPW validates Bannon's architecture — the shipped wrestling game explicitly rejected active ragdoll as clunky; classical animation + ragdoll at incapacitation is the proven shape. (3) Carry quality modulates the delivery (Phase 1): Gang Beasts grip point sets lift height/control. (4) Velocity at contact IS the damage, attacker shares the risk (Phase 3): GB throws run purely on release velocity; a late release drags the thrower off too. (5) Post-getup stability window (Phase 7): GB gives 4s damage grace after waking from KO; CPW guarantees the roll when rested. (6) The muscle model is the anti-stalemate clock (Phase 5): GB fights stall in endless edge grappling; CPW submissions end when the holder's energy runs out. (7) Ship the botch-frequency knob, default conservative (plan Q2): CPW had to dramatically lower its botch chance post-launch because the computation was wrongly high. (8) Taunts rest (Phase 7): both floppy-family games treat the taunt/comeback beat as recovery — supports the plan's default.
- Could NOT verify: CPW's exact lift formula (described, never published; only the counter formula is published, labeled v0.14.20 while the changelog is at 0.19.3 — may have drifted); Gang Beasts grab-break/lift forces and body masses (never published); non-KO get-up timing (no source); the 2018 KO numbers carry the dev's own "some values have changed" caveat; Human Fall Flat joint torques, grab forces, mass (never published); get-up mechanics inferred from control lists. A throw guide's "hair grab halves lift height" claim was single-secondhand, uncorroborated, not used.
- Note: the agent's clone was flagged with the same execution-risk notice as the shot-caller/move-review lanes; it proceeded under the task's explicit authorization after verifying via plain file reads that the checkout has only `.sample` hooks and no `.gitattributes` filters. Flagged here for transparency — the shot-caller and move-review lanes remain stopped pending Mars's explicit go-ahead.
- Next: HOSTING (Oracle VM deploy + phone-sized play test), then the playable link to Mars. Regression, variants, and mocap-kit lanes still running; shot-caller + move-review blocked pending Mars.

## Web-game upgrade: regression investigation — PR #131 (2026-11-19, NO MERGE)

- Mars: the physics was good ~July–Aug 2026, then broke (sine wave struggle lift + real wrestling physics). The regression lane dug the full git history July–November 2026. **Finding: NO post-August breaking commit in `BANNON_v150.html`.** Base `poseGrab` is byte-identical Aug 4 → Sep 5 → Oct 23 (448 lines). All 5 `poseGrab` wrappers call through. `poseGrabbed`, Dynamic Speed Scaling, stamina drains, Spring3, `strikeMass()`, `BANNON_REACH.liftCheck` — all unchanged Aug→Nov. Every diff hunk in Aug→Sep (1,288 lines), Sep→Oct (241), Oct→Nov (2,730) was read; none break the physics. Eyes on the Nov 19 LIFTPHYS harness strips show the teeter visibly working (lean alternating, ~13 cm head travel). Per the no-guess rule, NO restoration was shipped — there is no engine code to restore. Delivery is the investigation handoff only: branch `muse/web-upgrade-regression` (f713f674, 1 file, +331/−0, 0 deletions, gitleaks clean) + PR #131 (https://github.com/mhvnsnt/Bannon/pull/131) vs `muse/web-upgrade`, OPEN, no merge. Detail: `docs/handoff/web-upgrade-regression.md`.
- **Leading hypotheses for what Mars perceives:** (1) Oct 5 model promotion (ae9cf1aea8): 46 model URLs swapped to repaired 58-joint GLBs; BANNON was a 15-part zero-joint kit before — the teeter reaches the screen only through the name-based retarget, and different rigs transmit it differently. (2) The PWA is stale: last successful Pages deploy 2026-10-14 (head 9df376ec); every deploy since failed (billing-blocked Actions) — Mars's phone serves the Oct 14 engine while models load from CDN at HEAD. (3) `.src.html` is not a mirror (missing ~2,800 lines of Sep–Oct work) — hygiene defect, not the break.
- **Also found:** the first loss + restore (July) — teeter introduced weak 2026-07-07 (30979734e2), restored to FULL 2026-07-27 (9816821cf9, AMP ×2.5–3.2, lateral sway, GAS ×1.6–1.9).
- **Still needs Mars:** (a) which surface he plays on (PWA/APK/local; which wrestlers/moves); (b) go-ahead to run the harness (`lift_truth.cjs`) in the clone for a base-vs-Aug-4 instrumented comparison + a side-by-side model test (August defaults vs current defaults). The lane ran NO git commands and NO repo code (execution-risk flag) — all findings are from API-fetched snapshots/diffs/workflow runs plus recorded harness evidence; the branch was pushed via the GitHub Git Data API (the path the repo's own AGENTS.md sanctions). Fresh harness reproduction, node --check sweep, lift-suite re-run, and gitleaks in the lane's clone were NOT run because of the block; the coordinator ran gitleaks on the pushed commit (clean). No engine files changed, so the frontend lane's sweep (222+214 blocks, 0 failures) stands for the base.
- Recommended next steps (handoff §8): with the go-ahead, run `lift_truth.cjs` on base vs the Aug 4 snapshot with the teeter instrumented per frame; side-by-side model test (August defaults vs current defaults); ask Mars which surface he plays on; fix the deploy pipeline so the PWA stops serving the Oct 14 engine; re-mirror `.src.html`; consider the stamina `/100` wart as a follow-up fix.
- Next: HOSTING (Oracle VM deploy + phone-sized play test), then the playable link to Mars. Variants and mocap-kit lanes still running; shot-caller + move-review blocked pending Mars.

## Web-game upgrade: mocap kit — PR #135 (2026-11-19, NO MERGE)

- Mars: expand the mocap/animation toolkit with other industry-level free stuff we don't have — pull in open-source directly, tear down free-but-closed from public sources, wire it all in. Delivered as branch `muse/web-upgrade-mocapkit` (fe9c85a, 2 commits off live head 55263975, 12 files, +1,760/−8, 0 deletions, gitleaks clean) + PR #135 (https://github.com/mhvnsnt/Bannon/pull/135) vs `muse/web-upgrade`, OPEN, mergeable, no merge. Coordinator verified the branch (diff stat, deletions, gitleaks) AND independently re-ran the smoke test from API-fetched branch files: **4/4 PASS**, matching the lane's claim exactly (inbetween 12 frames/endpoints exact/arc +0.15 m/splice clean; motion_match 4 clips, walk/idle/back/run all win their query). Detail: `docs/handoff/web-upgrade-mocapkit.md`.
- What was found: the pipeline already had more than assumed (MediaPipe video capture + YOLOX/rtmlib detection, BVH retarget, MoMask/MDM/MotionGPT text-to-motion, licence-registry dataset ingester). Real gaps were: no cleanup/foot-lock (the pipeline doc itself admits feet are "not contact-locked"), no SMPL converter (ingester registered an SMPL source it couldn't convert), no in-betweening, no motion matching, and the two best shippable datasets after CMU were missing (100STYLE, ACCAD).
- What was pulled in + wired (each runnable, each smoke-tested): `tools/mocap/clean_clip.py` (denoise + despike + foot-lock; slide 0.794 m → 0.051 m, jitter 0.0520 → 0.0060, 2 pops fixed); `tools/generative/retarget/smpl_to_clip.py` (SMPL .npz → clip-JSON, licence-stamped; synthetic 60-frame .npz → 21 keys, 20 joints); `tools/mocap/inbetween.py` (transition frames / spliced A+trans+B; endpoints exact, arc +0.15 m); `tools/mocap/motion_match.py` (index clips, query best continuation); `tools/mocap/fetch_datasets.sh` (licence-gated downloads; `--list` PASS, downloads not run — 2.6 GB, handed off); `tools/mocap/mocapkit_smoke.py` (one-command runner, 4/4 PASS twice). Wiring: `ingest_dataset.cjs` gained 7 sources + real SMPL conversion via the bridge + `--clean` (verified end-to-end: synthetic .npz → `--name aistpp --clean` → clip + manifest, shipSafe=true; BVH regression with a 17-joint synthetic BVH → 16 keys, 13 joints); `video_to_clip.py --clean` runs cleanup on every clip banked. Pipeline doc + retarget README updated additively; new `tools/mocap/README.md`.
- Deliberately NOT pulled in: WHAM, GVHMR, 4D-Humans, MotionBERT, HybrIK, ROMP, VIBE — every one GPU-gated and on the non-commercial SMPL model or research-only checkpoints (the SMPL bridge makes their OUTPUTS usable instead). OpenPose non-commercial + stale; FreeMoCap AGPL-3.0. Of closed free tiers, only Rokoko Vision's free plan allows commercial use (30 s/mo, FBX); Cascadeur Free can't export FBX; DeepMotion free is non-commercial.
- New shippable sources (verified): 100STYLE (CC BY 4.0, Zenodo 8127870, 810 BVH), ACCAD Open Motion Project (CC BY 3.0, 115 clips), AIST++ annotations (CC BY 4.0, SMPL params). Dev-only: LaFAN1, KIT, BMLmovi, Eyes Japan.
- Could NOT verify / run: CLIFF (repo 404s via API, LICENSE 404 — UNVERIFIED); 4D-Humans / ROMP licences (no LICENSE at repo roots; API reports MIT / Apache-2.0 — SEARCH-VERIFIED only); OpenCap Monocular licence (paper says Apache-2.0, independent audit says PolyForm Noncommercial — conflicting, on the browser queue); WHAM weights licence (project page returns JS shells — browser-gated); dataset downloads not run (100STYLE 1.47 GB, CMU ~1.1 GB — URLs verified reachable, best run on the Oracle VM via `fetch_datasets.sh`); no live video capture tested (no camera/footage); no GPU tools installed or run (no GPU anywhere).
- Next: HOSTING (Oracle VM deploy + phone-sized play test), then the playable link to Mars. Variants lane still running; shot-caller + move-review blocked pending Mars.

## Web-game upgrade: Theory model — PR #150 (2026-11-20, NO MERGE)

- Theory was the ONLY character of 34 with no rigged model and no default — she spawned as the shared male brawler body (`WRECK_PATTERSON.glb`, 58 bones). Delivered as branch `muse/web-upgrade-theory-model` (dc12184 + 8f68e07, base bcda83c, 13 files, +924/−28, 0 file deletions) + PR #150 (https://github.com/mhvnsnt/Bannon/pull/150) vs `muse/web-upgrade`, OPEN, mergeable (mergeable_state `unstable` — a check pending, not chased), no merge. Coordinator verified: PR + files via API (base/head/sha/stat match the lane's claim; REMOVED FILES: NONE) + the wiring patches read (default set in both roster JSONs + `CHAR_MODEL_DEFAULTS` + `MODEL_LIBRARY` + the GLB added) + the before/after frames viewed by eye. Detail: `docs/handoff/web-upgrade-theory-model.md`. Visuals: `~/workspace/bannon-upgrade-theory-renders/theory_before_after.png` (+ full frames, crops, Blender rest/pose renders, `models_verify_THEORY.json`).
- Pick: `theory_attire01.glb` — the only attire with cat ears (matches her bio's "goth cat-girl look"), Mars's own Tripo model, 1,029,232 verts, 4K PBR. Fallback rig (path 3): no modded model of Bannon's Theory exists anywhere (she's a Bannon-original); no Tekken parts in-repo, the No Mercy pool is data-only N64 micro-fragments, 2K parts not in-repo yet. Every part of the delivered model is her own Attire 1 — no external model, no other game's parts, no invented features. Rig: `tools/models/rig_theory.py`, same rigid-part method as the Numbered (22 Mixamo joints, 50/50 blend on 19,441 boundary edges), Blender 4.0.2 CPU. Output `assets/characters/theory/theory_attire01_rigged.glb`, 31.4 MB meshopt, 1,029,244 verts, 22 joints, height 0.9804 m.
- Verification (all live, no tolerances widened): in-game spawn PASS — before bound `WRECK_PATTERSON.glb` (58 bones), after bound `theory_attire01_rigged.glb` (22 bones, skinned 1, mapped 19: shoulders/elbows/hands/knees/feet/spine/chest/head); height PASS (`models_verify --cases THEORY`: 1.757 m vs 1.70 target, +3.4%, ±12% tolerance); skinqa PASS (p50 0, p95 0, max 0.0591, 22 joints, all 4 key bones; PERK control still passes); syntax sweep PASS (222 + 214 inline blocks, 0 failures); gitleaks no new leaks (26 matches per HTML file, identical in base — pre-existing).
- Harness fixes that came with it: `skinqa.cjs` now denormalizes UBYTE weights (gltfpack quantizes weights to normalized UBYTE; three.js r128 doesn't denormalize on CPU read, so the gate read raw 255s and false-failed at p95=103.4 — the GLB was correct all along; Cain's Tripo default uses the same encoding); `PROC_STALL_MS=60000`/`PROC_CEILING_MS=180000` + don't break the bind poll on a stale `failed` flag (the engine's 9s proc watchdog misfired on a 31 MB parse under load avg ~20 — a late model still binds); screenshot timeout 180s; new `tools/harness/capture_spawn.cjs` harness.
- Caveats: the rigged GLB's meshopt output has no fallback buffers (unlike the Tripo originals — the decoder path is exercised by the harness and works); `assets/moves` (387 MB) was never fetched (the harness used the CDN fallback); the other three Theory attires remain unrigged statics (back-of-line display-only attires). The bio stays PROPOSAL — not canon until Mars approves.
- Next: HOSTING (Oracle VM deploy + phone-sized play test), then the playable link to Mars. Variants, physics-pull, easy-moves, coverage, load-order + exertion-A successors, and retarget-fix lanes still running; shot-caller + move-review blocked pending Mars.

## Web-game upgrade: physics + game-feel pull-in — PR #151 (2026-11-20, NO MERGE)

- Mars's capstone directive: pull in ALL the top industry-standard physics/animation/game-feel stuff (same method as the mocap-kit expansion). Delivered as branch `muse/web-upgrade-physicspull` (4 commits, 15 files, +3,503/−20, 0 file deletions) + PR #151 (https://github.com/mhvnsnt/Bannon/pull/151) vs `muse/web-upgrade`, OPEN, mergeable (mergeable_state `unstable` — a check pending, not chased), no merge. Coordinator verified: PR + files via API (base/head/sha/stat match the lane's claim; REMOVED FILES: NONE) + the brick source read from the branch (all five laws present with the exact claimed constants) + the README licence table + the three frames viewed by eye. Detail: `docs/handoff/web-upgrade-physicspull.md`; verify log `docs/physics-pullin/verify-log.md`. Visuals: `~/workspace/bannon-upgrade-physicspull-verify/visuals/` (heavy-strike-impact.png, di06-slam-flight.png, finisher-ko-slowmo.png).
- What was pulled in + wired: one brick, `BANNON_GAMEFEEL` (`tools/physics/bricks/BANNON_GAMEFEEL.js`, injected into both engine files by the idempotent `tools/physics/inject_gamefeel.py` — engine files +362/−10 each, mirrored), mirroring the native lane's `bannon_gamefeel.h` laws into JS for the web engine (the LIFTPHYS mirror pattern). Hit-stop law (2f + 0.025f/dmg + 4f finisher + 3f KO, cap 12f; 4 of 12 `triggerHitStop` sites route through `triggerLaw()`, 3 skip with the brick, 5 one-off beats untouched); Eiserloh trauma shake (trauma², 1.2/s decay, smooth hash noise — not white noise, fed by the existing `camShake`); impact router (`routeImpact`/`triggerLaw`); finisher-KO slow-mo (0.08×, 12 frames, pure — the strike-path freeze is cleared before it plays); DI-06 victim resistance in the throw arc (fresh 0.70×, gassed 1.0× — fenced stopgap for Lane A).
- Proof (all measured in the real game on the Oracle VM): smoke test 43/43 PASS (shake 33× smoother than white noise on average); calibration slope 0.025 confirmed from measured hp-delta damage (JAB 81→4.03f, STRAIGHT 114→4.85f, HEAVY 350→10.75f, SPIN 260→8.5f — the formula understates damage by 4–54% via the style wrapper, so the hp delta is ground truth); gate run 6 ALL 8 CHECKS PASS, exit 0 (law 0 mismatches in-game; trauma 3.4× smoother mean camera jump; DI-06 factors exact 0.70/1.0 with velocity ratio 0.542; finisher-KO slow-mo with `hitStopAfter: 0`; slowMoT exactly 0 on recovery; 4/4 strikes landed, 0 page errors). Six gate runs total; runs 1–5 each found and fixed a real bug (documented in the verify log).
- Deliberately NOT pulled in: Jolt (the native lane owns it — this lane mirrors its laws, no duplication; the coordinator's Jolt duplication flag is RESOLVED); MuJoCo/Bullet/Box2D/PhysX/fullik (no second engine serves the moves standard); three-mesh-bvh (deferred, mobile perf risk); Havok/PhysX teardowns (transferable architecture is what Bannon already has — correction to the brief: PhysX source is OPEN, not closed; teardown-only for the web, C++ native, no maintained JS build). All licences FETCH-VERIFIED (bytes + sha256 in the verify log); Rapier stays pinned at 0.14.0 per DI-04 (no 0.21.0 bump).
- Flags: (1) PRE-EXISTING Rapier WASM error ("recursive use of an object… unsafe aliasing in rust") fires ~3/s during a match; never stopped the game; not caused by this lane — new open item. (2) 52 gitleaks hits in the engine files are all pre-existing (verbatim in HEAD, none in added lines); new content clean. (3) Harness lessons recorded: move-name resolution is non-deterministic; `Fighter.stamina` is a rate-gated accessor (write `_staminaRaw` for exact values); scripted strikes must wait for the bell (`BANNON_PHASE.combatActive()`). (4) Oracle VM: Node upgraded 18→22.23.5; harness at `/home/ubuntu/gamefeel/` (Playwright/Chromium 1255). (5) Not verified: trauma roll (translation-only in v1 — documented follow-up); the gate runs on procedural bodies (no GLBs in the lane's sparse checkout) — the frames are feel-verification, not showcases; a before/after feel VIDEO is still owed (a still cannot show hit-stop, shake smoothness, or slow-mo).
- Next: HOSTING (Oracle VM deploy + phone-sized play test), then the playable link to Mars. Variants, easy-moves, coverage, load-order + exertion-A successors, and retarget-fix lanes still running; shot-caller + move-review blocked pending Mars.

## Web-game upgrade: retarget fix — the Gore actually launches — PR #152 (2026-11-20, NO MERGE)

- Mars's core ruling: the moves are the #1 priority — the Gore proof video was the first test, and gore2 FAILED it (standing clinch at contact, receiver never selling, pelvis flat ~1.0 m). Delivered as branch `muse/web-upgrade-retargetfix` (2 commits, head 0f6ed999, 51 files, +1006/−64, 0 file deletions) + PR #152 (https://github.com/mhvnsnt/Bannon/pull/152) vs `muse/web-upgrade`, OPEN, mergeable (mergeable_state `unstable` — a check pending, not chased), no merge. Coordinator verified: PR + files via API (base/head/sha/stat match the lane's claim; REMOVED FILES: NONE) + the gate log read + the contact/launch/recovery frames viewed by eye. Detail: `docs/handoff/web-upgrade-retargetfix.md`. Visuals: `~/workspace/bannon-upgrade-retargetfix/visuals/gore-retargetfix2/` (video `gore-retargetfix.mp4`, 15 frames) + `gore-retargetfix/` (run 1, 15 frames) + `gore-gate/gore-gate.log`.
- Diagnosis (proven by instrumented VM probe + static analysis — the clip data was fine; the engine fought it at every layer): (1) converter v1 moved ONLY the pelvis by the OM-y drop — spear frame 13 had pelvis→chest 0.92 m (REST 0.40) with hips stranded at 0.885 while the pelvis sat at 0.37, so physics pinned the pelvis up fighting an impossible pose; (2) poseGuard overwrote clip targets every frame (pelvis re-pinned to 0.88, no `_clipDriveAt` check) — the probe showed `J.pelvis.tgt` tracking the clip while `pos` stayed frozen at 0.85–0.86; (3) Spring3's tightened half-life was dead code (`_HL_MAP` discarded it); (4) model-Y pinning + the `_nativePose` gate swallowed clip poses in calm states (mesh hips stayed 0.88–1.03 while the rig dropped). The phase-0.28 pelvis "jump" from gore2 was physics converging to the wrong target, not an attire swap. True launch peak is phase 0.50 (contact 0.42 kept for comparability).
- What changed: converter v2 (`tools/aki/aki_to_bannon.py`) — whole-body pelvis ride + floor-aware 2-bone leg IK (FK-knee pole; a fixed +X pole spiked G2 at 381C f26) + new gate G6; G3 threshold recalibrated 0.05→0.03 (v1's value was stretch-inflated 2.5×, documented in-code). ALL 46 v1 AKI clips regenerated (1,205 keyframes, 0 geometry problems; worst bone err 0.0001 m, lowest foot exactly 0.050). Engine E1–E4 in both files (mirrored +37/−5 each): poseGuard clip gate, Spring3 `CLIP_HL_MUL` fix, model-Y follow on clip drives, `_calm` false during clip drive — one rule: a driving clip owns the pose (120 ms window). New harness `tools/harness/capture_gore_retargetfix.cjs` (AI fully off, settle-wait, pelvis + proc-body probes). Deliberately unchanged: stance drop, `solveLimbIK` (verified it re-solves knees during clip drives), `driveReceiver` offset (follow-up).
- Verification (all live on the Oracle VM): syntax 222 + 214 blocks, 0 failures; converter gates G1–G6 all PASS; re-capture 2 runs × 15/15 shots, all 30 frames viewed by the lane (coordinator viewed f06/f07/f14 run 2 + f08 run 1): attacker LAUNCHED horizontally at contact — pelvis pos 0.281 m at launch peak (clip 0.370; gore2 was flat ~1.0), rendered pelvis 0.415; f06–f07 show a real spear (torso horizontal, shoulder in midsection), recovery to upright by f14; receiver sinks through recv phases (pos 0.461 at end) and arches back over the ropes (run-1 f08–f09). Run 2 is the clean primary proof (`proc=none` all 15 phases) and the video source. Live-path gate (`aki_gore_gate.cjs`, BANNON vs VIPER): G6, G7, G8, G10 all PASS (spear + recv clips applied, hit landed, no NaNs/errors). Gitleaks clean; zero deletions.
- Caveats (all in the handoff): (1) the sell is a lean-back sink, NOT a knockdown — the generic No Mercy recv clip contains no fall; follow-ups recorded (physics-driven fall layered on the reaction, `driveReceiver` contact-phase offset). (2) Run-1 f13 anomaly: a one-frame tan/unattired figure beside the attacker at phase 0.91 — likely the procedural body peeking through during the fastest pose transition; did NOT recur in run 2 (proc probe clean); recorded as an open item for the models lane. (3) Push went via the Git Data API (the AGENTS.md-sanctioned fallback — the NO-SPARSE-COMMIT LAW's own §3): the git-protocol push stalled twice (tree-filtered clone, promisor fetch 0 bytes for 7+ min on the sandbox proxy); the API push replicated the commit onto the current tip (base had moved bcda83c → d91630ce, 2 doc-only commits, zero overlap — verified); local SHAs (428ffdd/a54cea4) differ from pushed SHAs (c0ac085f/0f6ed999) with identical content. (4) Settle criterion mostly `settled=false` — the spring holds a ~0.08 steady-state lag under physics resistance at 0.9 fps (constant offset, not growing; the clip's shape tracks). (5) G7 damage=0 persists (hitLanded=true, damage 0 — the known caveat from the physics lane). (6) Home-disk USER QUOTA blocked writes mid-task (not disk full); the lane freed 299M by deleting two dead `tmp_pack_*` files left by killed fetches in its clone's `.git` — other lanes' clones may carry the same dead pack files; a program-wide watch item.
- Next: HOSTING (Oracle VM deploy + phone-sized play test), then the playable link to Mars. Variants, easy-moves, coverage, load-order + exertion-A successors still running; shot-caller + move-review blocked pending Mars.

## Web-game upgrade: load order — real GLBs first, procedural opt-in only — PR #153 (2026-11-20, NO MERGE)

- Mars's correction (~20:04): real GLBs exist for the cast — the problem was LOAD ORDER + SPEED: procedural fallbacks showed FIRST and real models loaded LAST. The fix was the VERY NEXT thing. Delivered as branch `muse/web-upgrade-loadorder` (1 commit, head 1c17f1b, 19 files, +3744/−82, 0 file deletions) + PR #153 (https://github.com/mhvnsnt/Bannon/pull/153) vs `muse/web-upgrade`, OPEN, mergeable (mergeable_state `unstable` — a check pending, not chased), no merge. Coordinator verified: PR + files via API (base/head/sha/stat match the lane's claim; REMOVED FILES: NONE) + the report JSONs read + the three after-frames viewed by eye. Detail: `docs/handoff/web-upgrade-loadorder.md`. Visuals: `~/workspace/bannon-upgrade-loadorder/visuals/` (after_select_early, after_select, after_match + before frames + 4 report JSONs; the same visuals are committed in the PR under `visuals/`).
- What changed (all engine edits generated identically into both files by `tools/loadorder/gen_load_gate.py`, +418/−41 each, mirrored): (1) GATE — `setProcVisible` never unblocks on failure/stall; the stall watchdog flags STALLED and keeps waiting (it used to reveal the tube on slow parses); `BBODY.sync` hides the smooth skin while a GLB is requested (the smooth skin was the body Mars was actually seeing — the old gate only hid the segmented segs); `restore()`/resume/tag-spawn all route through the gate. (2) SPEED — `init()` requests the menu pair's GLBs at boot (preload); a parse cache (`SkeletonUtils.clone`, vendored three r128 `assets/vendor/SkeletonUtils.js`) banks each parsed GLB once — preview → match rebinds from cache, never re-parses; background roster preload warms the rest on the main menu (50 queued). The cache helpers live in an EARLY script block (before `init()` runs mid-file) — the first after-run proved the end brick alone misses the boot parses (`cached: 0`). (3) OPT-IN — procedural appears only on a deliberate choice (`_forceProc`): `Procedural (legacy)` attire / model-lab pick; no procedural default anywhere. (4) INDICATOR — small LOADING / STILL LOADING / MODEL UNAVAILABLE chip on the select screen + `· LOADING` suffix on in-match name plates (edge furniture only — presentation standard respected). Portraits render from / bank into the cache. No model data changed.
- Before/after (measured on the loaded local box — absolute times are box-dependent; the comparison + mechanism are the result): select first sample (+2s): before both unbound, proc visible (54+40 segs + skin), `_modelFailed` — after both BOUND (mapped 19), 0 proc visible. Select bind: before 73.2s after select visible — after bound by the +2s sample (cache hit). Match rebind: before 15.8s after bell, FULL re-parse, in-ring proc (42+111 segs) — after 8.3s after bell, `fromCache: true`, no re-fetch, no re-parse (each GLB fetched exactly once). Syntax 226 + 218 blocks, 0 failures. models_verify 5/5 PASS (CAIN_ELIAS, TITAN, PANTERA 1.891 vs 1.93, THEORY, PERK_SPANGLED; 0 page errors).
- Verification (coordinator re-checked the lane's JSONs): full after-run — select bound, match bound, all 3 samples procVisible=false (segVis 0, forceProc false, both mapped 19); gate stats cached 2 / cachePuts 2 / skeletonUtils true; preloadQueued 50. The full run's verdict is FAIL only because it was OOM-killed at the match screenshot (partial=true, matchShot=None — disclosed); the lean match-only run verdict is PASS ("match bound real models; procedural never visible; frame captured"). Frames viewed by the coordinator: after_select_early (+2s — P1/P2 panels show real portraits, BRUTUS/TITAN cards empty gradients still loading, NO mannequins anywhere); after_select (BRUTUS + TITAN cards now show real portraits — the background preload working); after_match (BANNON vs VIPER as real textured models in the ring, ROUND 1, straight ropes, GLB ring). Gitleaks: 26 hits per engine file, all pre-existing `generic-api-key` false positives on `key:'brickNN…'` lines, zero on added lines (verified by line); new files clean; deletion check empty; index verified full (11,995 = HEAD).
- Caveats (all in the handoff): (1) select-open latency (48–186s, renderRoster + portraits on a loaded box) is a SEPARATE perf bug, not this lane's scope — flagged as a follow-up (the hosting lane's phone-sized play test will surface it too). (2) Roster cards for characters with no GLB default still show bald-white bust placeholders (portrait-bust scope — the coverage lane's work). (3) The `msToBound` 500.2s in the full after-run's select phase is harness/screenshot overhead, not load time — the early sample (bound by +2s) is the true number. (4) The load chip text ("LOADING MODEL…") lingers in the samples even after both sides are bound — cosmetic polish follow-up. (5) The lane's "before 4/5" models_verify (Pantera height-only fail) is unexplained by its changes — it changed no model data and no sculpt code; most likely harness variance under the loaded box. The after-state (Pantera 1.891 m, ratio 0.98) matches the frontend lane's verified fix. (6) The THEORY case in this run is the STALE pre-#150 definition (static `theory_attire01.glb`, rigged_expected false, mapped 0, "loads + scales" pass) — the lane branched off bcda83c, before the Theory PR; the rigged Theory GLB isn't in its tree. Not a regression. (7) Push went via the Git Data API (AGENTS.md-sanctioned fallback — the git-protocol push stalled: the treeless clone's promisor fetch downloaded 400+ MB of tree objects and was still growing after 17 min); the API commit was built on the current tip a94d3e4 (the local parent bcda83c was never pushed; the intervening commits touch only the handoff log — compare-verified); local commit 3792bb6 holds the same content, SHAs differ (timestamps). PR body was garbled on creation (bash ate backticked terms) — re-PATCHed from a file and verified. (8) Home-disk USER QUOTA blocked writes twice mid-task (errno -122, 48G free); lane freed 345MB deleting dead `tmp_pack_*` files — same issue as the retarget lane; program-wide watch item. A runtime restart killed the 3rd lean run mid-flight; the 4th passed in ~4 min.
- Next: HOSTING (Oracle VM deploy + phone-sized play test), then the playable link to Mars. Variants, easy-moves, coverage, exertion-A successor still running; shot-caller + move-review blocked pending Mars.

## Web-game upgrade: hosting — the game is deployed + play-tested — PR #154 (2026-11-20, NO MERGE)

- **PLAYABLE LINK: http://132.145.194.139/bannon/** (landing page → PLAY → game) · Direct game: http://132.145.194.139/bannon/BANNON_v150.html · HTTPS: https://132-145-194-139.nip.io:8443/bannon/ (location installed; public 8443 still blocked at the OCI security list — needs Mars's Oracle sign-in). Delivered as branch `muse/web-upgrade-hosting` (1 commit, head d7a4ab4, 11 files, +1,412/−0, 0 deletions) + PR #154 (https://github.com/mhvnsnt/Bannon/pull/154) vs `muse/web-upgrade`, OPEN, mergeable (mergeable_state `unstable` — a check pending, not chased), no merge. **The lane pushed the branch but did NOT open the PR — the coordinator opened it** (POST /pulls, body written to a file first — bash eats backticked terms inline; curl `-d @file` needs an absolute path, `~` doesn't expand). Coordinator verified: branch + compare via API (head d7a4ab4, parent 6eec7cde, 11 files, +1,412/−0, REMOVED: NONE) + run-8 report JSON re-read (56/56 ok:true, 0 page errors) + 8 frames viewed by eye. Detail: `docs/handoff/web-upgrade-hosting.md`. Visuals: `~/workspace/bannon-upgrade-hosting/dist/playtest/hosting_1795141975396/` (14 frames + 8.8-min video playtest-match.webm, 32.4 MB + JSON report).
- What is deployed: 3,297 files, 3,427.5 MB at `/var/www/bannon/` (engine sha256 `d50844dc…`, manifest at `/var/www/bannon/manifest.json`) — engine `BANNON_v150.html` + all it fetches: 1,414 clip JSONs plus generated `.json.jgz` gzip twins, full `assets/mocap/` (206), KayKit crowd + arena props (36), 15 audio tracks, roster/model/moveset JSONs, ring/vendor/dialogue/icons/js/tron, character + model GLBs. Deliberately excluded: `assets/models/env/` (195.5 MB roam venues), move source data, stages/customizer/fonts/etc. (zero runtime refs). nginx `/bannon/` location in BOTH vhosts (port 80 + 8443), inherits COOP/COEP; the try_files incident (first install 404'd everything — try_files resolves against `root`, not `alias`) was fixed by removing it. Local staging `dist-bannon/` was deleted after deploy to free disk quota — fully reproducible via `python3 tools/hosting/build_deploy_tree.py`.
- Verification — phone-sized play test (390×844, touch, deployed URL, run on the VM): **Run 8: 56/56 PASS, 0 page errors** (run 6 also 56/56; run 5 was 46/56 pre-`.jgz` fix; run 7 was 54/56). Ring GLB `status=glb`; Rapier ropes built (12 ropes, 108 bodies, CDN Rapier works under COEP); ropes straight at menu (maxAdjY 0) and in-fight run 8 (0.049 m); moveset registry loaded; 34-character catalogue, all 16 roster names; FRONTEND + HUD_BRIDGE; HUD live in match; select cyclers visible + cycling (Default → "Retro (Procedural)"), MODEL cycler clear of the LOAD MOCAP pill; PANTERA vs BANNON match, tekken7 applied, Pantera spawns with a real rigged model (attire03, 32.6 MB); all 5 spawn checks PASS (Wildebeest, Perk Spangled, Stone Core, O Godd Damme, Yukihyo — real `*_rigged.glb`s); hierarchy pair PASS; iframe phase all PASS (live HUD at parent, picks + `BANNON_START_MATCH`, tekken7); arcade regression PASS. G9 Gore: clip-log PASS, mid-flight frame NOT captured (0.43 s clip is 1–2 game-frames at ~1 fps under SwiftShader). First boot: nav 29 ms, loader 9,619 ms, bricks 16,889 ms. Failed requests run 8: 608 — all explained, none a deploy gap (100 moveset moves with no clip file ×3 tries each, the 2 known phantoms, undeployed daemon API calls, GitHub-main fallbacks, navigation aborts). Presentation standard confirmed by eye: no full-screen/centre-screen move-name text in any frame.
- Two deploy gaps the play test found and fixed: (1) KayKit crowd + arena props missing (dynamically loaded, no literal refs — 125× 404s until shipped); (2) the `.jgz` probe storm — the engine tries `<clip>.json.jgz` first and loads clips in parallel, so run 5 measured 1,011 failed requests starving the moveset registry and Rapier init. Fix: deploy-time gzip twins of all 1,414 clips (26.8 MB, generated, never committed). After the fix: run 6 went 56/56 and boot dropped 23.5s → 18.0s.
- **BASE STALENESS — the deployed game is the 6eec7cde engine** (the integration head when the lane spawned, 2026-11-19 ~22:10 UTC). It does NOT include PRs #150 (Theory), #151 (game-feel), #152 (retarget/Gore fix), or #153 (load-order). The play test verified THAT build. A redeploy lane is spawned to merge those four PRs LOCALLY (unpushed — no merge to any branch) and redeploy INCREMENTALLY (changed files only — VM disk is 4.4 GB free, a full 3.4 GB rebuild doesn't fit alongside the live tree), regenerate the `.jgz` twins for the 46 regenerated clips, and re-run the full 56-check play test.
- Caveats (all in the handoff; several confirmed by the coordinator's own eyes): (1) **ROPES CAN TANGLE MID-FIGHT** — run 7 measured rope 5 at maxAdjY 0.499 m with visibly crossed ropes (coordinator viewed the frame — the near-side rope crosses in an X); run 8 same build measured 0.049 m (straight). Intermittent, AI-driven; the ropes fix holds at rest, not always in a fight. REAL defect in merged work — a ropes-tangle investigation lane is the next follow-up (reproduce deterministically first, then diagnose + fix on a branch + PR). (2) White pixelated blob center-frame in all fight runs (coordinator saw it in fight-mid/late + the run-7 frame) — most likely the FIRE PIT fire effect under SwiftShader software GL; needs a real-GPU look (Mars's phone) to confirm. (3) 100 moveset moves have no clip file (content gap, physics lane). (4) Select-screen P1/P2 plates clip past both edges at 390 px (coordinator confirmed by eye — "BAN"/"PER" visible; frontend layout item). (5) Pantera/Yukihyo default GLBs are 23–33 MB vs the engine's 60 s model ceiling — fine on direct internet, could trip on a slow connection. (6) No React build exists in the repo — the GameClient-serving gap stands (engine served directly + landing page; HUD bridge verified via iframe). Rapier still CDN (three.js too). Daemon API not deployed (by design — engine tolerates it). VM disk 4.4 GB free. (7) The phone-sized fight camera puts giant KayKit crowd heads between the viewer and the ring (coordinator's observation from all three fight frames — the wrestlers are small behind the ropes) — a camera/framing follow-up for the frontend, not a deploy defect. (8) The hierarchy pair frames (13/14) don't show the rigged-vs-procedural contrast starkly — both caught entrance-phase wide shots with the crowd in front; the proof is the play-test check + the earlier close-up renders, not these two frames. (9) The coordinator could NOT independently fetch the live URL (browser.open blocks raw-IP URLs by domain policy — do not retry through another tool); the lane's play test + HTTP 200 checks are the deploy evidence — open the link in a live browser to confirm.
- Push path note: the sandbox git could not commit or push (promisor fetches for GBs of GLB blobs through the flaky proxy + intermittent disk-quota exhaustion). The commit was built and pushed FROM THE ORACLE VM (direct internet) with the same content, message, and author identity; the PAT credential file was copied to the VM transiently and deleted immediately after (verified gone). The local clone `~/workspace/bannon-upgrade-hosting` still holds the same 11 files staged-but-uncommitted — harmless; origin is the source of truth.
- Next: REDEPLOY lane (merge #150–153 locally, incremental redeploy, re-run play test), then the playable link shows the fixed game. Variants, easy-moves, coverage, exertion-A successor still running; shot-caller + move-review blocked pending Mars. Ropes-tangle investigation lane to spawn after the redeploy.

## Web-game upgrade: move variants — variant system + Chokeslam 2–6 — PR #155 (2026-11-20, NO MERGE)

- Mars's directive (~18:15): study the real game animations, then make OUR OWN variations — every new animation and every tweak gets saved as a NEW MOVE with a NEW NAME (like Chokeslam 1 through 13). Delivered as branch `muse/web-upgrade-variants` (1 commit, head aef354c, 36 files, +4,461/−36, 0 file deletions) + PR #155 (https://github.com/mhvnsnt/Bannon/pull/155) vs `muse/web-upgrade`, OPEN, mergeable (mergeable_state `unstable` — a check pending, not chased), no merge. **The lane pushed the branch but did NOT open the PR — the coordinator opened it** (POST /pulls, body from `~/workspace/bannon-upgrade-program/pr-variants.json`). Coordinator verified: branch + compare via API (head aef354c, parent 6eec7cde, 36 files, REMOVED: NONE) + the 5 variant library entries read from the branch + the no-freeze probe report re-read + all 5 run-5 look-check sheets viewed by eye. Detail: `docs/handoff/web-upgrade-variants.md`. Visuals: `~/workspace/bannon-variants-frames/run5-glb-base/sheets/` (the evidence sheets) + `run5-glb-base/` (18 frames) + `run7-glb-final/attempt1/` (18 frames) + `probe-nofreeze/probe_nofreeze_report.json`.
- The variant system: numbered variants are FIRST-CLASS moves — each a full library entry (own name, clip, power, from, style, deliver) with lineage (`base_move` + `base_clip` + `variant_of` + `variant_number` + `variant_kind`) and provenance (what changed, in plain words). Wiring, verified by query + live drive: library → `move_clip_map` / `fbx_move_map` / `combat_clip_map` → registry movesets (`wildebeest` + `bannon`, 5 moves each) → engine positions + AI pool → frontend pickers. A `BANNON_VARIANT_MOVES` brick in both engine files (mirrored, +236/−3 each) adds positions CHOKESLAM_2..6, base mocap fallback, AI pool push, and live `displayName()`. Every variant carries `source_game`; display names are unique by construction — the parenthetical source disambiguator appears ONLY on conflict (Mars's naming rule). The base Chokeslam 1 was verified frame-by-frame FIRST (left-arm grip, victim never inverted) before any variant was built on it — per the coordinator's steer (verify the BASE through the 4-step standard first).
- First variants — Chokeslam family (each a NEW clip file, P1 + `__RECV` pair, never overwriting the base): Chokeslam 2 SNAP (power 88, 4.08s, retimed snap curve u^2.2, 0.72x); Chokeslam 3 DELAYED (power 86, 8.50s, delayed curve, 1.5x — victim hangs at the top); Chokeslam 4 MIRROR (power 84, 5.67s, mirrored across the sagittal plane — other hand); Chokeslam 5 SITOUT (power 90, 5.10s, sit-out finish, attacker drops to a seat); Chokeslam 6 HARD (power 92, 3.51s, fast retime u^2.6, 0.62x, amplitude 1.12). Bone-diff vs base (mean/peak): 0.460/3.585, 0.570/2.440, 0.926/4.651, 0.326/4.224, 0.503/3.585. German Suplex family + KNEELING/SLOW chokeslams queued, not started (spec in `tools/moves/variant_families.json`).
- Verification: V1 wiring PASS, V2 clip-diff PASS, V3 live drive PASS, V5 regression PASS (gate runs 5 + 7). V3 counts (P1/RECV in step, own clip each): base 37/74–39/78, var2 37/74, var3 35–36/70–72, var4 36–38/72–76, var5 36–42/72–84, var6 26–36/52–72. Look-check PASS on all 5 — coordinator viewed all 5 sheets: SNAP further along at ph 0.45, DELAYED still held high, MIRROR flipped, SITOUT lower/crouched, HARD already driving down at ph 0.15 — each visibly distinct from the base at the same phase on rigged GLBs. 21/21 JSON files valid; node sweep 223 + 215 inline blocks, 0 failures; gitleaks clean for this lane (54 hits, all pre-existing base false positives on game-content keys — zero on added lines). Naming rule verified from the branch: all 5 variants carry `source_game: Bannon` (Bannon-original, no parenthetical — correct, no conflict); all 6 family display names unique (display_name is a new field carried only by this family so far).
- **V4 FAIL — gate damage read only (the move lands):** the release deals 240 damage (probe-measured, no-freeze — coordinator re-read the probe report: victim HP 9000 → 8760, victim ends `falling`, errLog []), but the gate's V4 read is 0 because the victim pins the attacker after every drive, the pinfall ends the match, and the match-over reset restores full HP before any drive-end read. The at-hit capture also read 0 in attempt 3 (undiagnosed — likely the state fallback firing before the HP drop). V4's other signals are clean (NaN 0, page errors [], in ring).
- Caveats (all in the handoff): (1) no true landing-instant `_aftermath` frame exists yet — the clip stops at ph ~0.50 by engine design (`_releaseSlam` resets `grapplePos` to STANDARD, which has no `.mocap`), and the victim recovers before the slow poll + freeze catch the fall; the robust fix is an in-page freeze hook on `_releaseSlam` (documented, not implemented). (2) Var6's `_2` sheet is still missing (interrupted before ph 0.45 in run 5; run 7's copy is a promo screen). (3) Run 7 attempt-3 sheets have valid base sides but promo-screen variant sides (the promo fires 2.6s after a match end and stays up — the gate now hides `#bannonCardLayer` before every shot). (4) Run 8's var2 frame shows the MATCH-END screen (needs a REMATCH click between drives, not yet implemented). (5) Engine-lane flags (out of scope): after a mocap release the attacker idles instead of playing the procedural follow-through to `t>=dur` (every `state='idle'` path reviewed, none fits the evidence — idle + deliverType kept + grappleStage kept at 4 + no teleport + no error; the move lands, so it doesn't block); on procedural bodies (no GLB), bones-only clips never reach the rendered skeleton and the victim freezes in the carry pose (`poseDeliver`'s mocap branch should take the procedural path when `f.model` is null); the ph-0.75 milestone can never hit for ANY mocap grapple (clip stops at the 0.50 release — the gate now keys `_aftermath` to the HP drop). (6) Blockers: disk-quota outage ~05:00–05:30 UTC (EDQUOT with 48G free — killed run 8 attempt 4; top consumers are other lanes: `unreal-engine/` 34G, `grok-declined-items/` 31G; this lane ~1.2G); a VM restart 03:33 UTC (killed run 7 attempt 2); load spikes to 51 (three lanes' chromiums + mednafen + blender); a hung first push (tunnel stall — the push had actually landed, verified by matching SHAs).
- NOTE: the variants are in the repo (PR #155), NOT yet in the deployed game — the redeploy lane merges #150–153 only. A second redeploy round (or the next redeploy after Mars reviews #155) brings the variants to the playable link.
- Next: REDEPLOY lane (merge #150–153 locally, incremental redeploy, re-run play test), then the playable link shows the fixed game. Easy-moves, coverage, exertion-A successor still running; shot-caller + move-review blocked pending Mars. Ropes-tangle investigation lane to spawn after the redeploy.

## All VPW2 + KoC2 moves wired into the move library — PR (2026-11-20, NO MERGE)

- Mars's directive (2026-11-20 ~08:58): every move from VPW2 AND KoC2, shared AND unique to each game, goes into Bannon's move library. Delivered as branch `muse/allmoves-vpw2-koc2` + PR vs `muse/web-upgrade`, OPEN, no merge. Ingest is programmatic from `koc2-vpw2-moveside/side-by-side.json` (script in the lane workdir `~/workspace/bannon-allmoves/ingest.py` — it reads lane workdirs that aren't in git, so the script itself is not committed).
- What landed (50 files, all new, 0 deletions): `assets/moves/vpw2-koc2/move_library.json` — 1,515 distinct moves (560 VPW2 + 955 KoC2) from 8,482 per-wrestler instances across the 47 shared wrestlers; `source_clip_map.json` (source-game clip links); `move_clip_map_additions.json` (5 entries to merge into the runtime map — playable now); `crossref.json` (per-wrestler shared/family/only); `koc2/<slug>.json` (44 per-wrestler KoC2 movesets, variant 0, 285 slots with move IDs + slot numbers + 2K rows); `README.md` + `gaps.md`.
- Naming (Mars's words, this batch only): collisions by source game, prefixed — "VPW2 Elbow" / "KoC2 Elbow", numbered only if still needed (0 needed). 344 prefixed (320 cross-game + 24 vs existing Bannon/2K/XIX names), collisions recount 0. Equivalence ignores spacing/punctuation (the two translations differ: "Bodyslam" vs "Body Slam"). The earlier parenthetical scheme ("Chokeslam 1 (No Mercy)") is NOT rewritten — Mars rules on unifying later (noted in the PR body).
- Clips: ALL 560 VPW2 moves linked to their real VPW2 animation (W2 ROM-verified decode + PR #128 clip data, joined by file ID; all 560 primary clips + all 351 receiver clips verified to exist as NPY files in western-heart). Irish Whip Grapple moves are labeled "X attempt" in the decode — recorded in `decode_label`. KoC2: 0/955 linked — MVS motion has no public format doc (data exists, 16,660 files); every KoC2 entry carries the gap + route (disassemble the ELF MotionBase loader or known-plaintext; file 01999's move-group table is the link). 5 VPW2 moves play in Bannon NOW via same-named exact AKI clips (Ankle Lock, Frog Splash, Piledriver, Spear, Spinebuster).
- 2K rows: every entry carries `bannon_2k_row` + `bannon_2k_kind` (heuristic v1 from category names; raw source categories kept alongside). Shared-move links: 297 entries (101 exact pairs + 47 family pairs), with the side-by-side alias table applied (KoC2 "German" = German Suplex; Stepover Toehold = STF).
- NOT duplicated: PR #128's 98 per-wrestler VPW2 files (this batch's VPW2 side is library + clip links only). Follow-ups in `gaps.md`: KoC2 MVS decode, VPW2 finishers (params f37–f40), the 3 Pancrase guys' KoC2 movesets (don't exist — roster cut), 193 unnamed VPW2 moves, KoC2 variant movesets (24 of 44 differ), the other 108 KoC2 wrestlers (same rosterdb source, no new RE).

## Claude — THE PHONE PLAYTEST: what was actually broken, fixed + folded with Muse (2026-11-21)

- Mars: "play the game ... like phone taps ... the animations aren't happening, none of the attacks ... we can't move your model ... it freezes up before you can do anything in the match."
- Instrument: `tools/harness/phone_play.cjs` — real CDP touches on the real on-screen controls (QUICK FIGHT → START → joystick → face buttons), `elementFromPoint` recorded per tap, differential stick probe, GL draws counted at the GL boundary, scene census. `--url http://132.145.194.139/bannon/BANNON_v150.html` plays the HOSTED build through the agent proxy (`tools/harness/http_relay.cjs`); `--site <dir>` plays a built payload; default plays the tree.
- HOSTED build census (Mars's phone): 960,817 triangles, 246 skinned meshes, 175 textures. `BANNON_CROWD_2K` alone 679,662 tris; KayKit fans 223 skinned meshes / 208k tris. Fixed build: 88,510 tris, 2 skinned meshes, 68 textures.
- FIX 1 slow-motion match: loop clamped each frame to 50 ms of game time → under 20 fps the whole match ran slower (stick moved the player 0.03 m/s after the bell). Now ≤50 ms substeps, real time down to 10 fps (`window.LOOP_SUBSTEP=false` reverts). Verified per frame: 0.121 → 0.243 m/frame at ~6 fps.
- FIX 2 KayKit fans: 2.8 m chibi giants (2.5 m rigs scaled ×1.12) between camera and ring + 224 skinned meshes. Opt-in; measured 1.70 m scaling when on. (Muse had independently made it opt-in in the 2K-crowd wave — both kept.)
- FIX 3 2K crowd (stays default per Mars): tessellation ~230 → ~110 tris/fan, touch devices default to 'low' (1,500 fans).
- FIX 4 web deploy shipped no game: pages.yml now runs the APK bundler; bundler gained arena_props + 11 new front-end asset folders.
- FIX 5 hosted build drift: `.github/workflows/deploy-vm.yml` — every push to main publishes to /var/www/bannon on the VM via the self-hosted runner `oracle-bannon`, which runs ON bannon-oracle-vm (job log). Main == the playable link from now on.
- FOLD: `muse/claude-pickup-integration` (198 commits, PRs through #217) merged into `claude/aaa-bannon-leg-stepping-sdwcjb`; src regenerated from the auto-merged dist and proven by round trip; 0 deletions vs either parent; all gates green.
- Touch-verified on the fixed build: menu tappable 12–14 s, stick moves the player 3.8–7 s after START, jab/cross/kick land (−72…−149 HP), grab → grabbed, FINISHER from the hold −239/−268, 0 page errors.
- Still open: camera ~11 m back (wrestlers ~20% of a portrait screen), thick glowing ropes, foreground table/banners; ~20 older Muse PRs still conflict on the src/dist pair (most now superseded by the fold — re-check before touching).
## Sweep: upgrade-program leftovers — coordinator notes, capture scripts, evidence — PR #200 (2026-11-21, NO MERGE)

- Disk-clear follow-up lane (Mars's ~20:53 go-ahead covered the execution-risk flag stops): the 8 upgrade lanes' leftover workdir files (834 files, 473.6 MB) + 9 new READMEs, landed as branch `muse/sweep-upgrade-lanes` (9 batch commits, head e1785f82 at PR creation; this entry is the 10th commit) + PR #200 (https://github.com/mhvnsnt/Bannon/pull/200) vs `muse/web-upgrade`, OPEN, mergeable, no merge. 843 files, +129,367/−0, 0 deletions. Contents: program coordinator notes + capture scripts (`tools/harness/`), the variants/retarget/game-feel/exertion/ropefix/theory-model evidence frames + sheets (`docs/evidence/*_2026-11-20/`), easy-moves frames v1+v2 + renders, with a README index at `docs/upgrade-program/README.md`. Gitleaks clean (0 findings on the 94 text files). Verified: all 843 blob SHAs match the pushed tree exactly (843/843). Source files deleted from the workdirs after verification (verify-then-delete).

## INCIDENT — the Oracle VM disk is FULL (Claude, 2026-11-21 ~15:51 UTC) — MUSE, PLEASE RUN THIS FIRST
- Cause (mine): the first version of `.github/workflows/deploy-vm.yml` left its ~7 GB sparse checkout in the runner workspace after the job. The first deploy succeeded (playable link = main a9e97e09, still serving HTTP 200); the next job died at "Set up job": `No space left on device : '/home/ubuntu/actions-runner-bannon/_diag/Worker_...log'`. No job can start until a little space is free.
- Fix on the VM (safe — it is only the runner's working copy of this repo; the live game in /var/www/bannon is untouched):
  `rm -rf /home/ubuntu/actions-runner-bannon/_work/Bannon/Bannon /home/ubuntu/actions-runner-bannon/_work/_temp/* ; df -h /`
- Fixed in the workflow (merged): it now wipes any leftover checkout FIRST, requires 12 GB free before starting, and deletes its checkout at the END with `if: always()`. After the rm above, re-run "Deploy playable build to the Oracle VM" (workflow_dispatch) or push to main — it will deploy e714a882+ (combat clip-fit rules, crowd out of the camera, +13 PRs).

## PR LANDING STATE after #238 / #245 / #247 (Claude, 2026-11-21)
- 79 PRs landed in main through the gated integration (each merged only after build round trip, integrity, shipping, locomotion audit, unreal modules) and were closed with a note pointing at the merge (head = ancestor of main). Reopen any that were meant to stay out.
- STILL OPEN — they conflict with main and need a rebase/merge of main into their branch by the author (all of these are Muse's; please target `main` directly now that main == the playable link):
  - game file pair (`BANNON_v150.src.html` + `BANNON_v150.html`): #198 #218 #221 #222 #239 — edit the SRC, run `node scripts/build_web.cjs`; if `--check` is red after merging main, `node scripts/reconcile_src_dist.cjs --write`.
  - data/tooling: #116 (`move_clip_map.json`, `auto_map_moves.cjs`), #224 (`tools/caw2k26/*`), #226 (`assets/data/godwithin/island.json`), #231 (`assets/moves/2k26/*.json` — the 169 decoded 2K26 clips; HIGHEST VALUE for combat, see MUSE_HANDOFF §1.2), #237 (`AGENTS.md`).
  - Unreal/native: #123 #130 #144 (`NORTHSTAR_SYSTEM_MAP.md`, `native/CMakeLists.txt`, `BannonCombatResolver.h`), #140 (`BannonMatchManager.cpp/.h`).
  - #166 got new commits after it was landed; merge main into it and it will land.
- New rule that made this tractable: when the compiled HTML auto-merges and the source conflicts, regenerate the source from the merged HTML and prove it with `build_web.cjs --check` (see the fold commit 4670872f).

<!-- ================================================================
RECONCILED UNION — PR #424 (mhvnsnt/Bannon), built 2026-11-23
Sources: docs/HANDOFF_CURRENT_WORK.md @ main (blob ba46564e, 101,414 chars)
         docs/HANDOFF_CURRENT_WORK.md @ muse/web-upgrade (blob c1741242, 115,919 chars)
Method: first 288 lines are byte-identical on both branches and kept once.
Below that, BOTH tails are kept. Sections present on both branches appear
once, marked SHARED. Sections only on muse/web-upgrade are marked WEB-ONLY
and kept in full. NOTHING unique to either side was dropped: the main tail
is a strict subsequence of the web tail (188/188 main-tail lines present in
web order), and the 74 web-only lines are all preserved below.
Do NOT blind-overwrite this file with either branch version.
================================================================ -->

<!-- TAIL SECTION — WEB-ONLY: present ONLY on muse/web-upgrade, kept in full -->

<!-- TAIL SECTION — SHARED: present on BOTH main and muse/web-upgrade (de-duplicated, kept once) -->
## 2K26 ring kit — BANNON_RING_2K (2026-11-21, NO MERGE)

- Mars's order (2026-11-21 ~06:49): the ring, ring posts, ropes, arenas, barricades and crowd layout ALL straight from the WWE 2K games + the 2K arena creator; procedural 3JS versions move to the back end as legacy options. This lane did ring/ropes/barricades. Delivered as branch `muse/web-upgrade-2kring` (PR TBD) vs `muse/web-upgrade`, no merge.
- The payload: 17 real 2K26 ring-kit GLBs from `bakedfile01.cak` (converted 2026-11-20, ~30 MB textured) in `assets/reference/wwe2k26/glb/arena/`: ring_mat, apron01 (205 Live fabric), apron01_sd2024 (SmackDown 2024 fabric), led_apron, corner_post, led_corner_post (all four LED posts), turnbuckle + turnbuckle_cover, rope (25-bone skinned span), barricade_modern_led (+ Full_A/B variants), floor (FleetCenter RAW 2024), floor_mattress, titantron, arena_chair + stadium_chair (shipped, NOT placed — crowd layout owns placement). Textures: 64 `.dds` from the CAK decoded (headerless raw BC blocks; `_nrm` is BC5) and embedded; 3 normal maps missing (corner post, turnbuckle, shared GI-proxy `654e37cd_nrm` — hunted once, recorded, not faked). The bf03 apron twin has DIFFERENT geometry from bf01 and was not look-checked — only bf01 ships.
- The brick `tools/ring/BANNON_RING_2K.html` (appended byte-identical to both engine files by `tools/ring/apply_brick.py`, +1024/−0 each) loads the kit as the DEFAULT ring in every arena, placed per PR #178's measured numbers (mat 5.959×5.959 m, mat top 1.067 m, posts ±2.943 m, rope span 4.992 m, rope Ø 0.032 m; rope heights 0.46/0.91/1.37 m are DERIVED from real WWE 18"/36"/54" — the rope GLB carries no placement). The 12 rope instances are the real skinned mesh, bone-posed every frame from the live rope chains (bow = current − rest, plus the ropes brick's wave offsets when PR #225 is present). Procedural ring/posts/ropes/barricades move to a legacy picker (`window.BANNON_RING_MODE`, localStorage `bannon_ring_mode`, default `'2k'`) + kill switch `setEnabled(false)`. Colliders follow the real ring (`BPHYS.rebuildRing()` after attach; `ZONE_Y.FLOOR` −1.067, `RING_DROP` 1.067, safety ground lowered). GI bake-proxy meshes and `_caa_scroll` are removed at load (they z-fight / render as a white slab — proven by look-checked Blender renders). The `_movie` screens get a planar UV remap + BANNON canvas (no fake "WWE 2K" text). Harness `tools/harness/ring_2k_truth.cjs`: 68/68. Detail: `docs/2K26-RING.md`. Texture gate record + look-checked renders: `~/workspace/bannon-2k-arena-program/ring/TEXTURE_GATE_A2.md` + `renders2/`.
- Known gaps (all in `docs/2K26-RING.md`): barricade break/tilt animation is invisible in 2K mode (triggers remapped, animation plays on removed geometry — weapons/physics lane follow-up); first paint can briefly show the procedural ring while the ~30 MB kit loads; SCALE_2K sticky-flag bug (`stats.ringScaled` never resets, so arena switches don't re-rescale the chains — the ring visuals don't trust the chains, so they stay correct, but the chain positions go stale until a page reload; scale lane's to fix).
- Sibling work this lane did first: ropes PR #225 (`muse/web-upgrade-2kropes` → `muse/web-upgrade`, 17-node chains + Catmull-Rom + FTCS waves, harness 33/33) — opened, no code changes.
<!-- TAIL SECTION — WEB-ONLY: present ONLY on muse/web-upgrade, kept in full -->

## 2K arena program: crowd — real-model factory (C_00) as opt-in '2k-real' preview — PR #266 (2026-11-21, NO MERGE)

- Mars's order (2026-11-21 ~06:49): ring, ring posts, ropes, arenas, barricades, crowd layout ALL from the WWE 2K games / 2K arena creator; procedural 3JS versions to the back as legacy. He already REJECTED procedural crowd fans once (PR #177). Delivered as branch `muse/web-upgrade-2kcrowd-real` (2 commits, head cf3e9012 + handoff commit) + PR #266 (https://github.com/mhvnsnt/Bannon/pull/266) vs `muse/web-upgrade`, OPEN, no merge. **SUPERSEDES #177 — do NOT merge both**: this brick carries #177's whole crowd system verbatim (bowl profiles, seat layout + ramp-clear corridor, mode wiring, bowl-transform adoption, kill switch) plus the real-model factory, so it works standalone on the base. Fold this in IN PLACE OF #177 — including the #220 integration line, which already merged #177. Coordinator verified: PR + commit via API (base/head/sha match, 13 files, +5082/−4, REMOVED FILES: NONE) + harness re-run 63/63 + all 5 renders viewed by eye.
- What changed: the brick `BANNON_CROWD_2K_REAL` (+1404/−2 in each engine file, byte-identical in both) swaps ONLY the fan factory for a real-model factory loading Audience body GLBs from a BODY REGISTRY (14 bodies, 1 present). Per-fan assignment from the decoded Crowd00.jsfb params (weights men 7.0 / women 9.0 / children 3.3, heights, LOD thresholds 52/40/28/16/4 m). Seating pose v1 via rig transforms (SEAT_POSE), baked to static geometry once per body, instanced (2 draw calls/body). Real-mode caps lower (low 800 / medium 1500 / high 3000) — only LOD0 exists. Also applies #177's 2-line old-crowd ramp fix (corridor guard +Z → −Z).
- **1 of 14 bodies, stated plainly**: only C_00 (a child) is in hand. The real-body crowd is OPT-IN (`2k-real` mode alongside `2k` + `kaykit`), honestly labelled in the picker as a preview with 1 body — a C_00-only crowd would be a crowd of children. Default flips to real bodies when the adult bodies land. The 13 missing bodies are registered MISSING, never silently replaced by procedural fans.
- C_00 textured from the real 2K26 `c_00_b0_color` map (RAW variant): material split redone (body `c_00_b0` + head `c_00_h0`), COLOR_0 region tint stripped. Body textured, head FLAT (no h0 texture exists), no normal detail (no `_nrm` exists). Renders look-checked: front (STREET TRASH reads correctly), back, seated front + side (thighs horizontal, shins vertical, arms hanging — SEAT_POSE verified), v2 bind front (near-identical to v1 — mesh bytes unchanged by the skeleton fix). Evidence: `docs/crowd/evidence/`. Seat height MEASURED: hip-to-buttocks 0.1445 m on the fixed GLB (`HIP_ABOVE_SEAT_M = 0.145`, model units).
- **CONVERTER BUG FOUND (fix NOT in this PR — canonical converter follow-up)**: the 2K26 converter composes bone Euler angles as intrinsic XYZ, but the `.mcd` euler is EXTRINSIC XYZ (intrinsic ZYX). Bind pose renders fine either way (IBMs share the convention), so it hid — but ANY bone rotation deforms around wrong pivots: every converted 2K26 GLB has a scrambled skeleton. Proof on C_00: XYZ gives head y=0.40 / feet y=2.07; ZYX gives head y=1.78, hips y=1.09, knee y=0.58, foot y=0.10. Plausibly contributes to the animation proofs reading 10–20% correct to Mars. The C_00 GLB here was re-converted with the one-line fix (q = qz·qy·qx); the canonical converter still needs it. Detail + proof in `docs/crowd/CROWD_2K_REAL.md`. The harness carries a skeleton-anatomy regression gate.
- Verification: `tools/harness/crowd_2k_real_truth.cjs` 63/63 PASS (registry, LOD, mode, ramp-clear 0 fans in corridor on RAW + WrestleMania, caps, GLB gates, skeleton-anatomy gate, brick byte-identical in src+dist). Gitleaks clean on the staged changes (0 new findings). src/dist desync UNCHANGED (change byte-identical on both sides; pre-existing 2,688-line divergence stands — reconcile dry run: committed dist 66,481 lines vs fresh build 63,846; the history walk timed out, full reconcile is out of scope).
- NOT verified — v3-deploy dependency (like #260): in-game boot blocked by the sandbox Chromium's Local Network Access policy (loopback navigation denied on 127.0.0.1 + localhost, with and without `--disable-features=LocalNetworkAccessChecks`; 3 bursts, same wall). In-game screenshots of the real crowd are owed to a v3 deploy. Older-2K Audience data is nowhere in the workspace (follow-up hunt; Mars owns 2K22 + 2K20 on Steam). Missing sources (all in `bakedfile01.cak`): 13 bodies, 8 prop models (18 `.mcd`), ALL `_nrm` (131) + ALL head textures (167), `crowd.clips` + CrowdAI (v2). The Discord ask is Mars's call, not done here.
- Next: coordinator folds #266 in place of #177; converter lane fixes the Euler order in the canonical converter (and re-checks every converted GLB); the full-pull lane delivers the 13 adult bodies + props + textures; v3 deploy verifies the real crowd in-game.

## Arena systems: 2K26 lighting + seated crowd + ring-surface physics (2026-11-22, NO MERGE)

**What was done**
- One brick, `tools/arena/BANNON_ARENA_SYSTEMS.html` (1,108 lines), appended byte-identical to
  `BANNON_v150.html` + `BANNON_v150.src.html` (append-only, 0 deletions): real 2K26 ceiling rig
  (`modern_ceiling_lighting`, filtered to the 2 lighting meshes) + 4x real `light_00` spot heads
  hung inverted from the strobe bar aiming at the swept beam targets + light retune with ZERO new
  real lights; real 2K26 chairs instanced at near seats (~940, sector-split) with fans shifted so
  buttocks land ON seats (`dy = F + 0.39 - HIP_OFFSET`); mat dent/bounce + apron flex + rope
  rebound physics on 2K26's own bone rigs. Kill switch + per-subsystem toggles + picker.
- New GLBs: `assets/reference/wwe2k26/glb/arena/modern_ceiling_lighting.glb` (5.6 MB, untextured)
  + `light_00.glb` (44 KB, untextured). Chairs, mat, apron already in the repo (PR #260).
- Harness `tools/harness/arena_systems_truth.cjs`: 104/104 PASS. Design doc
  `docs/arena/ARENA_SYSTEMS.md` + renders in `docs/arena/renders/` (C_00 seated front+side,
  light_00 front+side, ceiling rig 3/4, mat dent oblique).
- Depends on #260 (ring kit) + #266 (crowd brick) — BOTH MERGED before this PR opened.

**State**
- Harness- + render-verified, NOT play-verified. In-game verification owed (v3 deploy): the lit
  arena, the seated crowd with a clear ramp in a real match, the ropes/mat/apron under a real fight.
- Rig + fixture GLBs ship UNTEXTURED (no textures in hand); the brick assigns dark-metal +
  emissive-lens materials. Real textures are a follow-up. v1 aims the WHOLE fixture (base swings
  slightly off the rig at full tilt); head-bone-only aiming is the v2 follow-up.

## Push / merge-all — hidden assets, Story Mode, missing arenas (2026-11-22)

- PR #394 (`muse/push-merge-all-2026-11-22` → `muse/web-upgrade`, text-only).
  Full handoff: `docs/HANDOFF_PUSH_MERGE_ALL_2026-11-22.md` in the same PR.
- Landed in the PR: hidden-assets catalogues (819 props, 172 system rows,
  arenas catalogue) + draft registry/brick, Story Mode plan + objectives
  count + Showcase base, missing arenas (13, Dynasty's Labyrinth first) +
  Labyrinth spec, Face Club → Shinobi Island, GM/JCW/Nuketown source trace,
  match-engines / weapons / cages / MITB draft bricks.
- Owner decisions 2026-11-22: Story Mode pick-a-character objectives;
  Face Club → Shinobi Island YES; gap-5 rebrands APPROVED free-only
  (JCW→NETFED, GM Construct→PROVING GROUND, Nuketown→SANDLOT);
  Q2 correct to BANNON six-sided / OCTAGON eight-sided, BUC square.
- NOT in the PR / still VM-only: GLB/binary pushes (7 ring GLBs PR #389,
  13 weapon GLBs + WebPs, Face Club textured GLBs, TNA #382 pieces),
  Batch A1 Tier 0 decodes, A3 append + phone_play census,
  .cak extraction, web-upgrade → main sync. Exact commands in the handoff doc.
- Merge queue: #391 (rings, unstable, no Mars review yet) → #392 (gap-5) →
  #394 (this PR) → #387 → #389 → #388 (CONFLICTS) → #198 (CONFLICTS) →
  seam #148 → #130 → #147. Do not merge #394 before Mars review.
## 2026-11-22 (evening) — Handoff docs consolidation (Muse)

**Note on this file's base:** this PR appends to the `muse/web-upgrade` version of this file (91,203 chars at branch base `c1fe9df`). The `main` version is longer (101,414 chars at `eb352e4`) — main and web-upgrade have diverged on this file, a pre-existing sync issue; this PR does not resolve it, it only appends.

**What this section is:** everything talked about and built on 2026-11-22, consolidated into the repo so any new worker can pick it up. Full detail in the workspace record `bannon-handoff-docs-consolidated.md` (31310 B, workspace copy) and the 158 `bannon-*.md` workspace records it indexes. Companion files landed in the same PR: `docs/HANDOFF_2K26_100_PERCENT.md` (created in the repo, corrected — it existed only in the workspace before) and `docs/CHECKPOINT.md` (created — no CHECKPOINT.md existed in the repo at root or `docs/`, verified by code search, 0 results).

**Corrections made in this PR — stop quoting the old lines:** "0% appended / zero 2K26 data live" is FALSE and retired (5 bricks live; ring kit + chop live in a match). "Sdb 0 decoded — encrypted" is FALSE (Sdb decoded 2026-11-21, PR #227, 714,104 strings, ENG SHA-256 `49b46193…`). "UniverseData / MatchCreatorTables / TeamsTable / stars-DCGs missing" is FALSE (all decoded 2026-11-20, in repo; wiring remains — do NOT re-run those decodes). Structure is 17/28 ≈ 61% (not 12/28), code is 1/28 (String DBs, not 0/28). Clip census is 11,372 rows / 5,277 decoded-parsed / 5,890 bank-not-extracted / 97 landed (old "169 / 4,779" is stale). Story Mode is 223 fought matches (104 playable-now-live, 91 buildable-as-a-chapter, 28 not-yet) — the old 34 was a floor and the old 136 counted outline-only matches as fought and missed dozens. Branding is 137/340 on disk, 3 brands complete (not 66/340).

**Done and verified 2026-11-22:** Tier 0 decodes (all 8 bf02 files); Sdb decode (PR #227); PR #391 rings wiring MERGED into web-upgrade (merge commit `39413de`); PR #389 CLOSED as duplicate of #391; PR #395 OPEN (hidden-props registry, merge next); Career/GM/Universe 100% bricks (4 bricks, 116 tests passed, workspace-only); show/mode systems to 100% (audit + wiring, 119/119 + 15/15 append simulation, both append marker bugs fixed in workspace); Universe/GM/rosters/shows (50 tests passed, 72 show/brand images built); Shinobi vs real 2K26 arena + production lighting for 19 scenes (Shinobi v2 eye-checked); real-2K26-files-only audit (real ring kit branded BANNON is now the main ring; mat/apron images flip vertically — fix is top-to-bottom flip); modded move packs (35 moves / 137 clips, 137/137 sha256 verified); Community Creations download-first brick (official CC is in-game only, no public API — mod community is the working route); GitHub connector verified connected as `mhvnsnt` — the PAT route is superseded, do not revive it; GitHub pre-approval is NOT supported for push/merge (all four methods returned not_preapprovable) — bundle into few big batches.

**In flight at consolidation (workspace drafts, nothing merged/live):** big-batch landing (157-file pack), mod-clip decode + wiring (135 JSONs in `decoded/raw/`, 2 of 137 rows unaccounted), models fighting / models perfected (real match demo), all-clips to 100%, full combat inventory (unsanctioned matches, backstage brawls, group fights, gauntlets, Rumbles, PPVs, ambushes — everyone named), Career RPG parallel (pick any character, attributes/XP/skills/rivalries/branching), Story Mode cutscenes/RTRs (3 MP4s per chapter, MP4/WebM not BK2), all-games pull-in (2K26 down to 2K14, SvR, Def Jam, Tekken, VPW2, KoC2, Wrestling Empire, Casual Pro Wrestling, Neckbreaker/Ultra Violence study-only), blocker fixes (truncated Pro Wrestling Mods API token tested 401 first, Tier 0 wiring, .cak extraction, Mega batch, phone census).

**Blocked, in plain words:** append/merge/deploy needs a git-authed lane (connector, big batches) — Tier 0 decoded but not wired, in none of the append scripts. .cak contents need Windows + Aurora CAK Foundry v1.7.5 + owner's 2K26 install. Rosters 0/17 fully named, GMs missing 8/9 weeklies — in the books, search the TXTs, do not ask the owner; era snapshot is an owner call. Live play is 1v1 only. No fresh phone census. Eight-sided roped ring has no real source (Bannon-original stand-in stays labelled). Announce table has no geometry file at all. Paid/one-time list: do NOT buy, do NOT keep checking (Tribute/CakeView installer, Nuketown $10/mo, Wrestling Empire $19.99, 2K25 $59.99, Cascadeur $96/yr, CPW $14.99).

**Next, in order:** merge PR #395, then #387→#392→#393→#394→#388/#198/#386. Fix BOTH append marker bugs → add Tier 0 → run append on web-upgrade → sync main → redeploy → fresh phone census → wire Tier 0 values into Universe/match types/Stables/MyGM, prove each live (1→2). Land the in-flight lanes as they report, big batches. Shinobi §6–§7 wiring + phone proof. Branding resume in batches of 4 (STICKUP first). Story Mode: fill gaps with owner after the full combat inventory lands; Book 1 cutscene MP4s + voiceovers in parallel (not gated on clips). Re-score the 2K26 percent table after each batch, measure attached. A batch counts as done only when merged AND appended AND phone-verified.

**Research/study sweep (where every part comes from):** 2K26 — owner's own files, CAK extraction via Aurora (no public 2K26 decomp exists). 2K14 — recomp BSD-3 + ReXGlue SDK BSD-3. Tekken — Tekken 3 recomp PolyForm-NC, Dark Resurrection MIT, Tekken 6 recomp no licence (reference only). VPW2/KoC2 — VPW2Recomp GPL-3.0, VPWStudio MIT, No Mercy/HCTP reomps GPL-3.0, N64/PS2Recomp, RT64 MIT; vpw2-decomp no licence (reference only, do not copy); KoC2 MVS uncracked, longest pole. Def Jam — Vendetta recomp GPL-3.0. Physics — Euphoria/Endorphin closed → UE5 Physical Animation + Rapier 0.14.0 pinned + Jolt 5.7.0 + UE Chaos + Cascadeur free tier; do not buy Havok. Cutscenes — 2K26 uses Bink 2.bk2, Bannon ships MP4/WebM; voice Kokoro-82M Apache-2.0 first, Qwen3-TTS second; music ACE-Step 1.5 MIT + Stable Audio 3.0; Piper is GPL, do NOT treat as MIT. Unreleased games — study design/systems only, do NOT copy code/assets (CPW $14.99 Steam, NOT free; Neckbreaker TBA; Ultra Violence dormant; UPW Kickstarter, no game). PSXRecomp — PolyForm Noncommercial 1.0.0, build-machine use only. Engine — Unreal 5.8 long-term, web build is what the phone plays today; UE5 not downloaded here (needs Epic account; VM below minimum RAM).
<!-- TAIL SECTION — SHARED: present on BOTH main and muse/web-upgrade (de-duplicated, kept once) -->

## 2026-11-22 — Claude: 2K26 integration landed on main (Toxin, Locomotive, 2K ring kit, 2K26 clips, 158 skeleton repairs)
Owner asks this pass: Toxin (= Sting, canon alias) on the real 2K26 rig, every model on the 2K26 skeleton so every
model plays every animation, the 2K26 ring/arena, Locomotive rigged, all landed on the playable build.
- **MERGED INTO MAIN:** `muse/web-upgrade` up to `b44ef25d` (waves 3a–3h, BANNON_RING_2K, decrypted 2K26 wiring,
  canon aliases), PR #264 (2K skinning fix), PR #231 (97 decoded 2K26 clips), PR #269 (Locomotive, 7 attires).
  Conflicts resolved as unions: converter scripts keep both gate checks (wave-3b A7 SKINNING + #264's SKIN COMPLETE,
  renumbered A8); #264's fixed AJ/Flair GLBs win (its merge note); #231's v3 linkage files win (932 verified moves vs
  194); Locomotive's rows added BY HAND to both HTMLs — `gen_model_wiring.py` would have DELETED ~30 existing 2K26
  library rows (all 7 Sting attires among them) because those rows were not generated from model_sources.json.
  Do not run that generator over the shipped HTML without diffing what it removes.
- **EVERY 2K SKELETON WAS FOLDED THROUGH THE HIPS — FIXED IN THE FILES, ALL 158.** `tools/model_diag/fix_2k_euler.cjs`
  undoes the converter's XYZ-vs-ZYX Euler defect straight from the GLB (no source file needed), rebuilds IBMs as
  inverse(world), re-reads what it wrote. Validated against #264's re-converted Cody: 175/175 joints 0.000 deg, IBMs
  within 1.7e-7. It only touches files it MEASURES inverted (head below hips, feet above) and refuses repairs that do
  not stand up inside the mesh. **MUSE: do not re-convert these 158 to fix the skeleton — it is done.** Any GLB from
  the OLD converter: `node tools/model_diag/fix_2k_euler.cjs <file>`; `--sweep <dir>` classifies.
- **THE 2K SKELETON IS ONE TEMPLATE, MEASURED:** 169 of 171 2K GLBs (2K19 Ospreay, 2K20 Gangrel, 2K23/24 .mdl, 2K25/26
  .mcd) sit on the identical stance — hips 1.087 m, head 1.776 m, feet 0.099 m; two differ only in head height.
- **2K26 CLIP FRAME, MEASURED BY FK** (`tools/harness` k26fk method): q_glb = (w, x, -y, -z) i.e. three.js
  `new Quaternion(x,-y,-z,w)`; t_glb = rest + (x,-y,-z)/100. Feet 0.04–0.11 m, head ~1.75 m across 13 clips; the
  other three readings are upside down or float. Paired moves carry `J_Opponent` / `J_Dock` / `J_anim_origin` tracks —
  2K's own attacker↔receiver alignment.
- **ENGINE: 2K RIG ADAPTER** (BANNON_v150.src.html, `window.RIG_2K=false` reverts): +X bone axis for J_ bones (J_Head's
  first child is the jaw — wrong axis), no bind-pose hold for 2K bodies (a 2K bind is a T-pose), and ground contact on
  the 2K foot joints. MEASURED on Toxin in a match: lowest drawn vertex +0.33..+2.44 m → -0.001 m; upright; 27 bones
  driven; 0 page errors. `tools/harness/rig2k_probe.cjs [--p1 STING --p2 LOCOMOTIVE] [--shot]` measures it.
- **STILL OPEN:** native playback of the 97 2K26 clips on J_ bones (not built — clips still only load); Toxin's stance
  is a deep forward crouch from the procedural aim; non-2K models (Mixamo/Tripo, ~150) need the 2K skeleton fitted;
  render_truth's severed-rig check false-flags 2K bodies (15 skinned part meshes on ONE skeleton is normal for 2K).
- **DISK TRAP:** `muse/web-upgrade` at `12d19e1f` carries a ~20 GB pack (archived game sources). A plain fetch filled
  this container to 95%. Fetch `main` only, or use a blob-less partial clone.

## 2026-11-22 (wave 2) — Claude: the 2K26 ring now actually loads; Rapier can no longer freeze a match
- **THE 2K26 RING KIT NEVER LOADED.** `ring_mat.glb` held a second primitive (GI_Mat) with no JOINTS_0/WEIGHTS_0
  inside a skinned mesh. three.js r128's GLTFLoader reads `attributes.skinWeight.normalized` on every primitive
  of a skinned mesh, threw, and BANNON_RING_2K logged "essential GLB missing: ring_mat — staying procedural" in
  EVERY match. New `tools/model_diag/fix_skin_complete.cjs` (PR #264's "A7 SKIN COMPLETE" class) gives each
  weightless primitive the weights of the nearest vertex on a complete primitive of the same skin (Blender
  Data Transfer, nearest vertex); no donor -> skin root joint. MEASURED after: status ready + attached, 17/17
  GLBs loaded, ringSrc "model (420 meshes / 322,754 tris)". Same fix: ring_mat__bakedfile01, big_e_outfit,
  bron_breakker_outfit (each previously failed to load entirely).
- **NOT REPAIRABLE IN PLACE:** `cactus_jack/cactus_jack_default.glb` and `torrie_wilson/torrie_wilson_default.glb`
  have an accessor that runs 2 bytes past the end of the BIN chunk — they fail in any loader. Re-convert.
- **THE FREEZE: A PANICKED RAPIER WORLD.** Rapier is Rust->wasm; a panic leaves the world borrowed for ever and
  every later call throws "recursive use of an object detected which would lead to unsafe aliasing in rust".
  try{}catch(e){} around removeRigidBody etc. swallowed the panic, so the first visible error was the next
  step() — 489-792 a run, ~40/s, each aborting the game frame: states + HP identical across 15 s of frames.
  BPHYS now DISCARDS a world whose step() throws and builds a fresh one (ring, ropes and ragdolls rebuild
  against it), and the loop can no longer be aborted by physics. PROVEN two ways: `rig2k_probe.cjs --poison`
  (world forced to throw: dead 1, rebuilt true, 0 page errors) and a natural failure at 59.6 s in a live
  Toxin vs Locomotive match (13 throws recorded, rebuilt, 0 page errors, the match kept going).
- **STILL OPEN, VISIBLE IN THE FRAMES:** ringside crowd figures near the camera are giant blocky procedural
  people (owner: procedural must go to the back as a legacy option); the 2K26 kit costs 323k tris (phone
  budget is ~150k total) — needs LODs/decimation; Rapier still loads from esm.sh (not vendored, so it is OFF in
  the APK / offline); native 2K26 clip playback still not built.

## 2026-11-22 (wave 3) — Claude: WHY THE BODIES LOOK CRUSHED, and native 2K26 animation on 2K bodies
Owner: "the models still look like they're being crushed and distorted ... their bodies don't do that in WWE 2K26"
and "a whole bunch of stretching and weight painting and skin weighting issues".
### THE DIAGNOSIS — three separate causes, measured, in order of size
1. **THE PROCEDURAL PUPPET RETARGET.** updateFighterModel aims every mapped bone at the procedural rig's joints and
   slerps 30-40% a frame (pose ledger: the visible bone sits ~45 deg from its own target; two writers per bone).
   MEASURED on Toxin: while a 2K26 clip owned the body J_Root sat on the mat (0.000), hips 0.91-0.96, feet
   0.06-0.17 m; the instant the clip ended and the retarget took the bones back the left foot rose to 0.52-0.70 m
   and the hips to 1.18 m. That is the crushed/folded body. FIX (2K bodies): BANNON_K26 below — 2K animation owns
   a 2K body. FIX (non-2K bodies): same principle — clip authority over procedural aim; owed.
2. **TRUNCATED SKIN WEIGHTS IN THE 2K GLBs.** PR #264: the old converter kept 4 of up to 16 influences per vertex
   and dropped the rest (body mean 2.3%, jacket mean 7.7%, max 34%) — real stretching at elbows/shoulders/jackets.
   Only Cody, Punk, AJ and Flair were re-converted with the fix. MUSE: the re-conversion wave (fixed converter,
   source .mcd on the VM) is owed for every other 2K GLB; then run fix_2k_euler.cjs --sweep (it leaves upright
   files alone) and fix_skin_complete.cjs --sweep.
3. **UNDRIVEN TWIST/HELPER JOINTS.** 2K rigs carry H_ helper joints (H_Elbow_L_tw01/tw02 at 1/3 and 2/3 of the
   forearm, H_Bicep, H_Delt, H_Quad_Jig...). 2K's runtime drives them (twist distribution / jiggle); we leave them at
   rest, so a twisted wrist candy-wraps the forearm. OWED: a twist-distribution driver (UE's TwistCorrective /
   RBF pose-driver pattern) for H_*_tw* joints.
### BANNON_K26 — native 2K26 clip playback (BANNON_v150.src.html, end bricks)
- `BANNON_K26.play(fighter, clipHash, {loop, speed, start})` on any rig2k body. Frame conversion measured by FK:
  q -> (x,-y,-z,w), t -> rest + (x,-y,-z)/100. J_Opponent/J_Dock/J_anim_origin/J_Cam* skipped (2K alignment tracks).
  J_Root stays on the mat (2K's own placement); J_Root horizontal travel stays with the fighter.
- AUTO (window.K26_AUTO): calm/locomotion = the 2K26 stance (frame 0 of 'Reach - Chop', measured fighting stance);
  attack = the 2K26 chop. Physics states and grapples stay with the engine. MEASURED in a live Toxin vs Locomotive
  match: both J_Root on the mat, hips 0.89/1.01, heads 1.50/1.67, feet 0.07-0.22 m, 0 page errors, damage lands.
- `tools/harness/k26_play_truth.cjs` (clip in-engine vs offline FK) and `rig2k_probe.cjs` measure it.
- OWED: (a) more decoded 2K26 clips — idle/walk/run loops and a strike/slam library (only 97 landed; one standalone
  standing strike); (b) PAIRED moves — attacker + receiver clips aligned per frame by the attacker's J_Opponent track
  (that is 2K's grapple contract, it is in the data); (c) engine attack timing driven by the clip (impact frame),
  "the move ends when the clip/physics says it ends".
### OWNER DIRECTION FOR MUSE (2026-11-22, verbatim intent)
"we need the engine to work more like the WWE 2K26 engine but with all our engine stuff built in ... top industry
standard ... Unreal Engine ... euphoria type stuff and endorphin type stuff ... real endorphin type falls and rag
dolls ... all really working and wired in on top of the WWE 2K26 stuff". In the web build that means: 2K26 animation
as the base layer (above), BANNON active ragdoll (euphoria-style: physics follows the animation with per-joint motor
strength, blends to full ragdoll on impact and back via get-up clips) as the layer on top, Rapier as the physics
world (now self-healing — see wave 2). In UE: PoseSearch/Chooser over the 2K26 clip library on the 2K skeleton,
PhysicsControl for the active ragdoll, ContextualAnimation for paired moves (the J_Opponent data maps onto it).

## 2026-11-22 (wave 4) — Claude: the BALLOON was BANNON_SCULPT; the source model is the shape now
- Owner: "Locomotive's body is still getting bloated and balloons in his torso ... nothing should bloat a model
  unless we edit it in create mode." MEASURED against the untouched GLB in a live match: M_Body vertices moved up to
  0.28 m (mean 4.9 cm), M_Outfit mean 10.5 cm (max 26 cm), M_Head up to 12 cm. Cause: BANNON_SCULPT, fired AT MODEL
  BIND through applyShapeMorphs, pushing every fighter's vertices along their normals from roster/archetype numbers.
- FIX: BANNON_SCULPT.request() only sculpts inside the CREATE editor states (creator/caw/studio/lab/models); in a
  match it resets any earlier sculpt and returns. AFTER: Locomotive's live mesh == the file, 0 vertices moved.
  window.SCULPT_ALWAYS = true restores the old behaviour.
- COST, STATED: a CAW body edited with the sculpt sliders now shows that shape in the editor only, not in a match.
  The 2K way is ARTIST MORPH TARGETS — Muse's PR #268 (2K body-morph unlock + Melissa Kennedy blend) is the path:
  body shape = morph-target weights stored with the CAW and applied in matches; no vertex pushing.
- CROWD: the giant blocky figures in the frame were BANNON_CROWD_2K floor-seat instances 7-14 m from the lens (raycast).
  The camera half of the floor is now clear (2K's hard-cam side has no fans); window.CROWD_CAMSIDE_WEDGE = true for
  the old wedge. Nearest crowd figure 7.4 m -> 11.5 m.
### OWNER ASKS THIS WAVE — owed, for Muse and Claude
- REAL 2K26 CROWD from the files (Muse PRs #266 '2k-real' C_00 factory + #283 2K26 crowd head textures) as the
  default; keep today's procedural crowd as a selectable LEGACY crowd preset that can be edited and built on.
- REBRAND every corporate image (crowd signs, clothing, logos, arena art) to the owner's Off The Top Rope canon and
  game characters; logos inside the character-creation suite may stay; add generated art that fits the canon.
- PROCEDURAL THREE.JS ONLY WHEN CHOSEN: arena, ring, crowd, bodies default to the 2K26 / commercial-source assets;
  procedural versions are a legacy option or a fallback, never the default view.
- REMOVABLE ATTIRE like 2K26: entrance gear / jackets come off during the entrance or the match (e.g. Toxin's
  jacket). 2K stores those as separate attire parts; ours are separate meshes in the GLB (M_U_Acce = Sting's fringe
  jacket) — hide/drop the part, spawn it as a prop.
- RIG THE TASSELS / FRINGE / HAIR like 2K26: secondary motion on dangling parts (spring-bone chains — the 2K rigs
  ship Hair_b* / fringe helper joints; drive them with a damped spring per joint, the industry standard dynamic-bone
  approach), and drive the H_*_tw* twist helpers.
- EVERY MODEL CLEAN, EVERY MOVE 2K-QUALITY: the three causes of stretching are written up in wave 3 above; the
  re-conversion wave for 16-influence weights is the biggest remaining one.

## 2026-11-22 (wave 5) — Claude: why the LIVE site still showed the procedural ring + THE FULL OPEN-WORK LIST
### FOUND ON THE LIVE VM BUILD (phone_play --url http://132.145.194.139/bannon/BANNON_v150.html)
- The deploy tree (tools/hosting/build_deploy_tree.py) only ships assets the HTML names LITERALLY. The 2K26 ring kit
  (GLB_DIR + name), the decoded 2K26 clips (BANNON_K26: DIR + hash + '.json'), the 2K19 arenas + textures, the 2K26
  arena profiles and the six-sided ring are all loaded BY NAME, so none of them were on the VM — every ring piece
  404'd and the game fell back to the procedural ring. Live census: 68,576 tris, 2 skinned meshes = no kit, no arena.
  FIXED: all six dirs added to WHOLE_DIRS (deploy) and to scripts/bundle_apk_assets.cjs (APK), ~154 MB.
  RULE FOR EVERY AGENT: a system that builds asset paths at runtime MUST add its directory to BOTH lists, or it
  works locally (the harness serves the repo) and is silently absent on the phone.
- Owner reports to re-check AFTER this deploy (they may all be this one cause): crowd too close to the ring,
  barricades missing, ring steps in the wrong place, ring ropes not animated/rigged (the kit has 12 skinned rope
  meshes driven by the live rope chains — they were 404'ing).
### DECODE EVERY 2K26 STRIKE AND GRAPPLE — ready to run on the VM (do not start from scratch)
- tools/2k26-clips-animit/selection-all-verified.json: 932 verified moves (774 named), 4,829 clip records in 26
  MotionArea banks (bakedfile01 + bakedfile03), 4,779 not yet decoded. Run the existing pull-animit-*.sh with this
  selection (AnimIT K26 decoder is vendored), land per-clip JSON in assets/moves/2k26/clips-animit/, refresh
  clips-manifest.json. Each move's clips include attacker AND receiver variants; tell them apart by FK (receiver hips
  lifted / inverted), never by name. Then BANNON_K26 plays them on every 2K body, and paired moves align through the
  attacker clip's J_Opponent track.
### THE FULL OPEN-WORK LIST (owner order: everything not finished goes here; Muse + Claude work it)
1. EVERY MODEL ON THE 2K26 SKELETON, BODY SHAPE IN THE MESH, every character + every attire, so every model plays
   every 2K26 clip: 2K-sourced GLBs are done (171 upright on the template). Non-2K (Mixamo/Tripo/Meshy, ~150): fit the
   2K template to each mesh (move joints to the mesh landmarks, keep the 2K joint frames), transfer weights by
   nearest surface (tools/rigging/auto-rig universal transfer is the starting point), gate with skinqa +
   rig_continuity + k26_play_truth.
2. DECODE the 4,779 clips above; idle/walk/run loops first, then strikes, grapples, slams, reversals.
3. PAIRED MOVES: attacker + receiver clips aligned per frame by J_Opponent / J_Dock / J_anim_origin (2K's contract);
   engine move timing from the clip's impact frame; then euphoria-style active ragdoll layered on top (physics follows
   the animation with per-joint motor strength, blends to ragdoll on impact, back via get-up clips).
4. CLEAN SKINNING: re-convert every 2K GLB with the fixed converter (16 influences, not 4); twist-helper driver for
   H_*_tw* joints; spring-bone secondary motion for fringe/tassels/hair; re-convert cactus_jack_default +
   torrie_wilson_default (BIN overrun).
5. MOBILE FULL SPEED in the phone browser / PWA (owner plays in the browser now; app later). Measured costs: 2K26 ring
   kit 323k tris (420 meshes), 2K Raw arena 233k tris + 23 skinned pieces, crowd 198k. Phone budget ~150k tris,
   skinned = wrestlers + ref, <60 shader programs. Needed: meshopt simplification + LODs on the kit/arena
   (tools/assets/optimize_gltf.cjs), arena skinned pieces baked static, crowd as impostors/instancing, texture
   compression (KTX2/WebP), and the same gates (phone_play census) proving it.
6. ARENA/RING/CROWD FROM THE 2K26 FILES, procedural only when chosen: real 2K26 crowd (Muse #266/#283) as default,
   today's procedural crowd kept as an editable legacy preset; crowd distance / barricades / steps placed per 2K's
   arena profile (assets/reference/wwe2k26/arenas/arenaprofiles-2k26.json); canon rebrand of every corporate image.
7. ATTIRE: removable entrance gear / jackets mid-match (separate GLB meshes, e.g. Sting's M_U_Acce fringe jacket).
8. 2K26-STYLE MENUS / UI LAYOUT around our modes and our touch inputs (task queued).
9. BUILT ON TOP (owner law): BANNON physics/mechanics, Ultraviolence Pro Wrestling, Neckbreaker visceral systems,
   MDickie systems — stacked ON the 2K26 base, never replacing it. Unreal (5.8, Lyra) is the long-term engine; the
   web build is what the phone plays today.

### Wave 5 — LIVE RE-CHECK after the deploy (2026-11-22, phone_play on the VM, 412x915)
- The real 2K26 ring kit now loads on the phone link: census 68,576 tris / 2 skinned -> 617,185 tris / 77 skinned,
  ring-kit 404s gone, 0 page errors, stick control at 8.66 s, 4 tapped attacks hurt. SEEN: 2K26 ropes, LED apron, mat.
- NEW TOP PRIORITY = PHONE SPEED: 617k tris and 77 skinned meshes is ~4x the phone budget (~150k tris, skinned =
  wrestlers + ref). Sources: 2K26 ring kit 323k, 2K Raw arena 233k + 23 skinned pieces, crowd 198k. Work item 5.
- STILL WRONG ON THE LIVE FRAME: the crowd sits right behind the far ropes (owner: "crowd too close to the ring");
  barricades not visible in that frame; ring steps placement unverified. Place crowd + barricades + steps from the
  2K26 arena profile (assets/reference/wwe2k26/arenas/arenaprofiles-2k26.json), not from the procedural crowd's radii.

## Owner rules — 2026-11-23 (Bannon chat, recorded so no lane re-asks them)
- Everything merges cleanly into main. Always. Main is the real game; a side branch is only a workbench. Never ask whether something should go to main. Merge little and often.
- DONE means the owner can open the live game link and SEE it (http://132.145.194.139/bannon/BANNON_v150.html). Never report workspace-only work as done. Show renders, video, the playable link — do not describe files he cannot see.
- Never ask the owner to decide things he cannot see or does not have words for. Explain WHY in plain words, decide from his standing rules where possible, show him the thing.
- Do not redo work from scratch. Fix what is actually broken, keep what is already right, prove small first, never send a broken cut. Every remake that repeats a known mistake wastes his time and tokens.
- All Bannon decisions happen in the Bannon chat, not the main chat.

---

# Direction addendum — 2026-11-23 (Bannon chat)

Plain-words record of what the owner said on 2026-11-23, what we agreed, and where the game is heading. Written so any lane, now or later, can read this and know the direction without re-asking the owner. Everything below is the owner's word or a direct consequence of it — nothing invented.

## 1. The owner played the live game — it is unplayable (owner, 2026-11-23 ~07:49 EST)

He played the live build on his phone (http://132.145.194.139/bannon/BANNON_v150.html) and reported, in his own words:

- It loads really slow — about five minutes before he can move his character at all.
- Once it runs, it is under 2 frames a second, often under 1, hitting zero. That is unacceptable.
- The characters move like ragdoll puppets held up by strings (his comparison: Human Fall Flat) — no weight, no stepping like WWE 2K26, not walking like real wrestlers.
- The fight does not work: he can start a grapple (a spine buster) and lift the other wrestler, but he cannot deliver or finish any move. Strikes do not work. The fight buttons do not answer when he taps them. He got stuck holding the other wrestler in a spine buster and all he could do was move him around.
- The one thing that DOES work is his own carry mechanic — the "forklift stick": while holding a wrestler, he can carry and move him around. That stays exactly as it is. The finish has to work WITH it, not replace it.

What this means for the work: the game must get fast enough to play on a phone, the characters must walk and move with weight like 2K26, and every move must start AND finish. "It loads and you can see a ring" is not done. Done is: he opens the link, it loads fast, it runs smooth, and he can fight a full match.

## 2. The architecture rule — the rule for everything (owner, 2026-11-23)

Get ALL the 2K26 stuff working FIRST, the way 2K26 does it — the real, original 2K26 animation for every move (spine buster, chokeslam, powerbomb, all of it). Only then do the owner's own physics and mechanics layer on top of it, hand in hand.

- Never replace the base 2K26 animation with a stand-in. Never skip the base layer.
- 2K26 animation is the base layer. Bannon physics, ragdoll, and the owner's mechanics sit on top.
- Why this order matters (owner's words): without the working commercial standard, his hand-tooled stuff feels like a prototype. And without his innovations working, the old stuff stays boring. The two have to come together to feel like something new and different.
- His game has specific mechanics and physics no other wrestling game has. Those are what make it his — but they only work if the standard base underneath them works first.

This rule settles arguments. If a lane has to choose between "get the 2K26 move working" and "build the owner's twist on it," the 2K26 move comes first, every time.

## 3. Standing rules (owner, 2026-11-23 — already recorded in the handoff, repeated here so this addendum stands alone)

- Everything merges cleanly into main. Always. Main is the real game; a side branch is only a workbench. Never ask the owner whether something should go to main — it all goes to main. Merge little and often so branches never drift apart for weeks.
- Done means the owner can open the live game link and SEE it. Never report workspace-only work as done. Show renders, video, the playable link — do not describe files he cannot see.
- Never ask the owner to decide things he cannot see or does not have words for. Explain WHY a question matters in plain words, decide from his standing rules where possible, and SHOW him the thing instead of asking him to pick from a description.
- Do not redo work from scratch. Do not delete, revert, or rebuild when a small correction fixes it. Fix what is actually broken, keep what is already right, prove small first, and never send a broken cut.
- All Bannon decisions happen in the Bannon chat, not the main chat. Main chat is only where approval cards show up.

## 4. The referee — keep the big file, just make it all work (owner, 2026-11-23 ~07:45 and 07:54 EST)

The owner was shown the referee side by side: the big web copy of referee_f_10 next to the small main copy and a sibling referee. He confirmed: keep her file, just make it all work.

- The big file (4,883,812 bytes) is the correct model. The merge keeps it. The small copy is the same woman with no pictures at all; the sibling is a different person (a bald man).
- Why it is bigger, measured from the actual file: it is not a bigger body. Same body, same 16,169 triangles, same 10 parts, same 188 joints. The whole extra size is pictures inside the file: hair picture 2,824,891 bytes (her hair in a bun — the bald refs do not carry one), body picture 1,258,062 bytes (striped shirt and pants, skin, face, and a small WWE badge), eye 1,115 bytes, pink corner of the eye 25,047 bytes.
- The textures on the render were WRONG and are being fixed before they are shown again: one leg brown while the other is striped, a grey square on the chest, and thin noisy stripes instead of clean bold ones. Same defects on the sibling. Fix the texture assignments, then show all three again. Do not re-render the same broken textures.
- The hair picture alone is 2.82 MB and heavy for a phone — worth shrinking later for phone weight, after the merge. Do not shrink it by deleting her hair.

## 5. Work running now (2026-11-23, after the playtest)

- Performance lane: find exactly why the game loads in ~5 minutes and runs under 1 frame a second on the phone, and fix it — fastest look that still moves fast, cleaned up and optimized for the PWA and phone.
- Playability lane: trace why a grapple has no finish, why strikes do not fire, why the fight buttons do not answer on touch, and why nobody walks with weight — and wire the real 2K26 animations to the moves so a spine buster delivers, keeping the forklift-stick carry working.
- Referee texture-fix lane: correct the texture assignments on the referee models (see section 4) and re-render.
- North Star research lane: reading the North Star files and the important repo documents, listing what they are called and what they say in plain words, and inventorying the owner's own mechanics against the industry-standard base they sit on. Its findings go into this same direction record when they arrive — see section 6.
- The merge: PR #424 is still open. The game server does the merge itself through its helper (self-hosted runner oracle-bannon on the VM). Buckets A/B/C carry the reconciled handoff and checkpoint, the authored text merges, the animation-live kit, and the file pick lists; the merge job file goes last because its arrival starts the job. The Integrity check cannot run right now because of a GitHub billing / spending-limit block — the owner has not yet decided whether to fix the billing or move that check onto the runner. Do not add a payment method without the owner.

## 6. Still open — to be folded in here when it lands

- North Star findings (lane running 2026-11-23): the named list of the North Star documents, what each one says, the inventory of the owner's mechanics, and how each one sits on its industry-standard base. When that lane reports, append its summary to this addendum — do not leave it in a side record only.
- The GitHub billing / spending-limit decision (owner, asked 2026-11-23): fix the billing, or move the Integrity check onto the self-hosted runner.
- TerraBox sign-in: the owner was asked for a one-time Google code (2026-11-23) and has not sent it. Backup transfer route only — the GitHub/runner route is the way the merge lands.

## UVPW reverse-engineering wire-up (2026-11-19, branch `muse/owner-uvpw-reverse`, PR open, NOT merged)

**What was done**
- Wired the Ultra Violence Pro Wrestling reverse-engineering findings into the repo (research workdir `~/workspace/uvpw-reverse-engineering/`). UVPW is CANCELLED (Gackdaw, May 8, 2026); engine UE4 (high confidence); NO public files exist for UVPW or Neckbreaker anywhere (30+ sources checked) — so the wire-up is docs + native laws + tests, no game files.
- Added the design doc as a repo doc: `docs/northstars/UVPW_DESIGN.md` (27 sections, every claim sourced + dated; §25.1 records the wire-up status).
- Corrected Bannon's existing deep-dive docs (targeted edits + a "Corrections (2026-11-19)" note at the top of each): `ULTRAVIOLENCE_DEEP_DIVE.md` (Shot Caller attribution — UVPW had it first; stamina system documented; tournament modes planned to ship; private Steam page + Steam Deck-tested build exist; status CANCELLED; Gorlando spelling), `NECKBREAKER_DEEP_DIVE.md` (impalement mechanic — the "Spike" plank; Oct 10, 2026 post was a PAC tribute; project dates ~2020–2022), `NORTHSTAR_SYSTEM_MAP.md` (same corrections + a new UVPW wire-up section). Also fixed the Shot Caller attribution in the `bannon_shotcaller.h` header comment.
- Added 9 native laws (header-only, `native/include/`): reversal meter (exactly 5 segments), Gorlando/Tom and Jerry contraptions (Four Loko), impalement, down states (stamina/health-driven), helping-hand aim assist, stalling grapples + catch counters, surface-aware damage + persistent debris, ghoul meter/feed/finishers, stat effects / context tags. Plus 3 test files (`test_uvpw_core.cpp`, `test_uvpw_hazards.cpp`, `test_uvpw_ghoul.cpp`) registered in `native/CMakeLists.txt`.
- Spec-only (UE-side follow-ups, no native law): Create-A-Deathmatch presets/sharing, Tournament + Tapes modes, Portals, FBX/GLTF import, cinematic ghoul cameras, full context-tag GAS architecture, XP store UI, Spotify/MP3 entrance music, mod.io/Steam Workshop. All specified in `UVPW_DESIGN.md` §25.1.

**State**
- Native laws CTEST-VERIFIED: 21/21 pass locally (18 pre-existing + 3 new), cmake 3.28 / g++ 13.3, run 2026-11-19. (The system map's old "16/16" figure was stale — 18 was the true count at this branch's base, main `e3f2d4b0`.)
- UE-side work is STRUCTURALLY_VERIFIED only (spec-only, no UE code added — no UE toolchain in the sandbox).
- No code change was made to Bannon's Shot Caller: reconciling its live in-match variant with UVPW's pre-match 3-spot form is a named follow-up for the combat lane (see `UVPW_DESIGN.md` §25.1).
- Merge note: W5's PRs #117 + #118 (open) also append to `native/CMakeLists.txt` and edit `NORTHSTAR_SYSTEM_MAP.md` — expect trivial conflicts on those two files; keep both sides' additions. This branch does not duplicate any W5 symbol.
- Known-stale (left alone, noted here): `docs/northstars/STEAM-NECKBREAKER-ADDENDUM.md` still says UVPW has "no Steam page" and is "on indefinite hold" (private page exists; cancelled) — its operative conclusion (nothing to download) is unchanged; `docs/northstars/VERIFICATION_2026-11-19.md` is Lane C's dated evidence log and was left as a historical record.

**Next**: Mars reviews the PR. After merge, the UE-side follow-ups (ghoul cameras, context-tag GAS, Create-A-Deathmatch UI, Tournament/Tapes modes, Portals) need a machine with the UE toolchain; the Shot Caller pre-match reconciliation needs the combat lane.

## Tripo inventory (2026-11-23) — every model made with Tripo, logged

Owner-confirmed 2026-11-23: "Triple 3D" is **Tripo** (Tripo AI / Tripo3D Studio). The
owner says it "Triple" because he talks to us with speech-to-text; every document
says **Tripo**, not "Triple". "Triple 3D" appears nowhere in writing (0 hits in the
repo on either branch, 0 hits in the workspace) — there is no misnomer to correct in
any repo doc. "Triple Threat" is a match type and "Triple XXX" is a wrestler
character; neither is Tripo.

What Tripo means here: the owner's own original/book characters were made with
Tripo AI. A raw Tripo model is a **statue** — zero skinned bones, cannot move, fight,
or play — and is being upgraded to the 2K26 rig (175 joints), BANNON first, per the
plan in `~/workspace/bannon-models-2k26-level.md`. Original attires stay Tripo
models. No agent should ever have to ask the owner again which models are Tripo —
the inventory is the answer.

**Inventory: `assets/models/TRIPO_INVENTORY.md`** (repo doc, next to
`CANON_MODELS.md`). Counts, verified 2026-11-23 from the repo tree (both branches),
`CANON_MODELS.md`, the `assets/characters/CHARACTER_IMPORT_LOG.md` (2026-11-19), and
`src/data/model_sources.json` (web):

- **120 Tripo-confirmed files in all.** `assets/models/` top level: 135 .glb (identical
  on main + `muse/web-upgrade`) — **52 Tripo** (21 named in CANON_MODELS.md + 31
  `_repaired`/`_rigready`/`_rig28`/`_skinned`/`_v2`/`_rigged` derivatives), **82
  UNKNOWN** (no repo doc names them Tripo — not a guess, not a "no"), **1 NOT TRIPO**
  (`SOMBRA_NEGRA.glb`, import log: "non-Tripo base"). `assets/characters/`: **67 Tripo
  attires** across 30 characters (50 rigged, 17 static-needs-rig) + 1 more
  (`pablo/pablo_minotaur.glb`, named only in model_sources.json). NOT Tripo:
  `pantera_attire02.glb` (22-joint WH rig build), `pantera_tail.glb`, and everything
  under `assets/models/2k19/`/`2k20/`/`2k22/`/`2k26/` (2K-extracted stock).
- **Measured: 3 of 202 files in scope.** BANNON 17,984 tris / 15 named parts / 0 bones;
  ONYX 17,999 tris / 1 mesh / 0 bones; CAIN_ELIAS_gear 18,000 tris / 58-joint Mixamo
  skin. The earlier "500k+ tris" claim does NOT hold for these three — all ~18k tris,
  no decimation needed for them; do not repeat it for the rest. **Still owed: 199
  files** (49 Tripo top-level + 82 unknown + 68 attires) — browser download in
  batches (connector withholds GLB binaries; this lane cannot use a browser). Parsing
  the 82 UNKNOWN also resolves their provenance (real Tripo exports carry `tripo_`
  material/mesh names).
- Enumeration caveat: the full tree walk was stopped by a GitHub rate limit (HTTP 429)
  after ~240 calls; 14 top-level dirs (`anims`, `arena_props`, `crowd`, `dropins`,
  `env`, `face`, `koc2`, `mdickie_bases`, `mdickie_char`, `parts`, `props`, `vpw2`,
  `wmxix`, `2k22`) were never attempted and 55 subdirs were never listed. The 328
  (main) / 453 (web) .glb tree totals are lower bounds. The 135 top-level count is
  complete and verified. The owed directories are listed in §6 of the inventory.
- Full enumeration record: `~/workspace/bannon-tripo-inventory/repo-enumeration.md`
  (1,611 lines). Inventory source: `~/workspace/bannon-tripo-inventory/TRIPO_INVENTORY.md`
  (build script `build_inventory.py`).

**Landing: Bucket D follow-up push** (staging:
`~/workspace/bannon-424-merge-prep/buckets/D/`, file
`assets__models__TRIPO_INVENTORY.md` → repo `assets/models/TRIPO_INVENTORY.md`).
Bucket A already went up without it, so this section of the handoff needs the same
follow-up push to reach the repo. Attire order rule (owner 2026-11-23, applies to
every character): (1) Tripo models FIRST (forefront, default/first attire), (2) then
2K26 and 2K mod models, (3) then all lesser-quality stuff last.

## Attire order rule + cross-game pull-in (synthesis, 2026-11-23)

**Attire order rule (owner decision, 2026-11-23, applies to every character):**
(1) Tripo models FIRST — forefront, default/first attire; (2) then 2K26 and
2K mod models; (3) then all lesser-quality stuff last. Original Tripo attires
are never replaced, only upgraded. Full rule doc (push-ready):
`assets/models/ATTIRE_ORDER_RULE.md` — rides the Bucket D follow-up push
with the Tripo inventory, NOT the workflow file.

**Cross-game pull-in result (2026-11-23): 0 of the 39 missing characters have
a model in any other game.** The 39 (34 roster procedural-only + 5 canon
non-roster) are Bannon-original characters — they do not exist in Western
Heart, AshLanev2, WrestleMania XIX, or No Mercy. They need NEW models made,
Tripo first. The AshLanev2 alternates flagged as pull-in candidates (Onyx
corset/straightjacket/street, Cain snakeskin, Maime tattered, Cody
sober/stressed, Bannon muscular) are ALREADY in Bannon's `assets/models/` —
nothing to pull. The 45 web-only characters get their models from the PR #424
merge, not a pull-in; their slot assignments (Slot 1 = Tier 2 verified file,
no Tripo exists for any of them) are filled in the rule doc table. One open
lead: D-Lo Brown may be among the 126 WMXIX OBJs — the slot→name map is
unresolved (lives in Western Heart teardown docs). Full manifest:
`~/workspace/bannon-attire-pull/pull-in-manifest.md`.

## BannonBot — 2K26 base motion pass (BANNON_ANIMFIX v1.0.0), 2026-11-27 (in progress notes; append-only)

Owner [2026-11-27]: "getting all the models perfected and moving ... looking like how WWE 2K26 models move,
the animations all working from the right correct places ... we have to have their base perfected".
Builds ON the 2K26 work already landed (BANNON_K26 native playback, BANNON_K26_COMBAT, Muse #571/#573 clip
conversion) and on the open staging/hybrid PRs #595/#596 (not touched, no overlap: this block is appended at
the end of both HTML files; #595/#596 edit ~L61235/~L81905/~L11986).

**Root causes found by playing the build (headless Chrome, real keyboard, virtual 30 fps clock):**
1. `BANNON_K26.auto` asks for a held stance with `play(f, STANCE, {loop:true, speed:0})`, but `play()` stores
   `opts.speed || 1` — the "stance" looped the whole 2K26 'Reach - Chop' (17926A6CD2694320). A 2K body chopped
   through idle, walk, block, stumble, flinch, rope grab, vault, pin cover, apron, turnbuckle climb, perch.
2. **The 150 `K26_*` 2K26 strike/grapple clips never load** (this is why #596 sees `clipLanded:false`):
   `window.__clipJsonFetch` sets `__CLIP_GZ=false` for the whole session on the FIRST clip without a `.jgz`;
   `K26_*` ship ONLY as `.json.jgz`, so after that they are requested as `.json` (404) and from
   raw.githubusercontent (private repo, 404). Live probe: `__CLIP_GZ:false`, 451 clips resident, 0 `K26_*`.
3. Clip changes faded from the procedural pose, not from the previous clip (puppet flash on every transition).
4. While a clip owned a 2K body, the model container still followed the procedural pelvis (0.17-0.54 m off the
   fighter's ground position) — in-place 2K clips slid (planted foot slid in 144/187 locomotion frames).
5. Key G grabbed AND stripped gear (BANNON_ATTIRE handler); the garment spawned in bind pose +1.15 m too high
   and stood upright on the mat (floating T-pose jacket).

**Fix (additive, `window.ANIMFIX=false` restores the old path):** `tools/retarget/bricks/BANNON_ANIMFIX.js`,
injected identically into both HTML files by `tools/retarget/inject_animfix.py`.
Harness: `tools/harness/anim_qa/` (anim_qa.cjs player + sampler, analyze.py bug detectors, audition.cjs clip
auditions, probe.cjs, serve.cjs). Evidence: `docs/evidence/model_anim_fix_2026-11-27/`.

### Catch-up snapshot (BannonBot, 2026-11-27 ~10:55 CST; window = since 2026-11-19 16:00 UTC)
- 499 PRs touched: 481 merged, 9 closed, 9 open. Branch lanes: `muse/*` 455 merged; `claude/*` 11; BannonBot
  docs/clip-fix/merge PRs; disk-clear/lane records. Commits on main: 1,545 mhvnsnt (VM lanes incl. BannonBot +
  web merges), 121 Claude, 101 Muse. Main tip at snapshot: a52be2eb (#598).
- Open, other lanes (not touched by this lane): #601 security/env-only-telegram-tokens, #600 moveset-stage1b
  (2K26 conversion banks, data only), #599 OWNER FOCUS docs, #597 PULL-IN-FIRST LAW, #596 hybrid wiring
  (stacks on #595), #595 staging measurements (supersedes #593), #593, #592 black-tiger hair graft, #382 draft.
- Landed since 11-19 that this pass builds on: Muse 2K26 ring kit/arenas/crowd/audio, 158 skeleton repairs,
  #571 7,458 converted AnimIT clips, #573 232 retargeted clips + 89 pairs, #453 EUPHORIA/J_Opponent timing,
  #153 GLB-first load order, #303 movement fix, #584/#588 model sweeps, #590 teleport clip fix; BANNON_K26 +
  BANNON_K26_COMBAT (Claude/other lanes, 11-22); BANNON_ATTIRE v1.0.1.
- Nov 19 BannonBot items: Muse branch merges #103-#107 LANDED and `wwe2k-wireup` is fully in main.
  NOT landed: `docs/AGENT_MERGE_POLICY.md`; BannonBot's own GLB-first patch (superseded by Muse #153); own paired
  anims (fallaway slam / vertical suplex / chokeslam — local work dirs only); arena art kit; Casual Pro
  Wrestling peer study. These remain open items for whichever lane picks them up.
- Unreal: `unreal/` = Bannon.uproject + 794 Source files (BannonCore/BannonEngine/BannonRules), 56 Content;
  29 commits since 11-19 (Claude UE 5.8.2 header fixes, ring builder, physics seams). UnrealEditor is NOT
  installed on the BannonBot box; nothing here was compiled.

### Result of the BANNON_ANIMFIX pass (2026-11-27 ~11:40 CST)
Regression check `python3 tools/harness/anim_qa/check_animfix.py RUN --log RUN.log` and fair table
`python3 tools/harness/anim_qa/compare.py BEFORE AFTER` (P1 Sting 2K body vs Viper, AI off, core scenario):

| metric (Sting, standing states) | before (ANIMFIX=false) | after |
|---|---|---|
| 'Reach - Chop' looping outside attacks (frames) | 504 | 0 |
| idle/walk frames on a real 2K26 idle/loco clip | 0 / 470 | 100 % |
| `K26_*` 2K26 clips resident in STUDIO.clips | 0 (`__CLIP_GZ:false`) | 150 (`__CLIP_GZ:true`) |
| model container offset from ground position | 0.17-0.54 m | 0.000 m (median) |
| planted-foot sliding (of locomotion frames) | 186 / 233 | 119 / 203 |
| get-up frames on a real 2K26 get-up clip | 0 / 109 | 137 / 137 |
| G strips the jacket | yes | no (G = grab; Shift+G / GEAR button strip) |

**Still open (neutral handoff — any lane):**
- 2K bodies in ENGINE-owned states (grab, grabbed, hurt, stumble, flinch, rope, climb, perch, apron, pins,
  deliveries) still fall back to the procedural puppet, which crushes / folds a 2K body (seen in the gear_shiftg
  sheet: body folded during a grab->hurt). Needs 2K26 hit-reaction / rope / climb clips bound per state and the
  paired grapple clips from #595/#596 + #573 pairs staged by J_Opponent. ANIMFIX hands those states off untouched.
- Strafe / backpedal: no 2K26 strafe set is decoded (motion areas 0-19 "Acts/Basic" never converted). ANIMFIX
  turns the body toward travel (2K free-roam style) and reverses the walk for backpedal; true strafe needs those areas.
- Foot IK / plant lock is not implemented; remaining slide comes from speed changes and turn-in-place.
- Non-2K bodies (Mixamo, e.g. Viper) are untouched: the procedural retarget still pops hands/forearms and the body
  lies contorted at rest; the 232 Mixamo retargets from #573 are the base to wire.
- Get-up length: the player get-up is cut by the readPlayerInput watchdog (~1.1-1.3 s); ANIMFIX finishes the
  2K26 rise in <=0.45 s after the engine stands him, which reads fast. A gameplay owner should decide whether the
  get-up time follows the clip (2K does).
- Unreal Motion Matching / Motion Warping / Control Rig foot IK apply only once UE is installed; the web build
  equivalents are: pose-search over the 7,458 converted clips (trajectory + foot channels), warp of paired clips to
  J_Opponent, and two-bone foot IK on the 2K J_ leg chain.

## BannonBot round 2: ANIMFIX v1.1 (branch bannonbot/animfix-r2-20261127), progress notes 2026-11-27 CST
- Builds on #613 (ANIMFIX v1.0) plus #599/#595/#596; no other agent's PR is touched.
- v1.1 adds two passes to tools/retarget/bricks/BANNON_ANIMFIX.js, re-injected into both HTML files by inject_animfix.py:
  - **DE-POP** (`window.ANIMFIX_DEPOP`, default on): a per-bone angular-speed cap on the final pose of every body, 2K and Mixamo. The cap is 900°/s, or 1400°/s in ragdoll/attack/falling. It is applied once per rendered frame. It targets the 137° clip→engine boundary snaps and Viper's hand/forearm flips. Hair, cloth, fingers, face and dock bones are skipped.
  - **GROUND LOCK** (`window.ANIMFIX_GROUND`, default on): 2K bodies only, while a 2K26 idle, stance or walk clip owns the body. It lowers the model (by up to 0.14 m, raising by at most 0.03 m) so the lower ankle sits at a 0.09 m×scale rest height. Jog/run flight phases are left alone.
- Harness:
  - The `--scenario core2` run is core plus grab → Tab deliver → pin.
  - Knockdowns now use vx 0.35 with P2 parked 1.7 m away, so the fighter stays in the ring and in frame.
- The before run is the same build with `ANIMFIX_DEPOP=false;ANIMFIX_GROUND=false`.

### Round 2 results (ANIMFIX v1.1), 2026-11-27 ~13:10 CST
- **Harness:** the before run is the same build with `ANIMFIX_DEPOP=false;ANIMFIX_GROUND=false`. Runs are `--scenario core2` (Sting on a 2K body vs Viper on Mixamo, CPU P2). Evidence is in `docs/evidence/model_anim_fix_r2_2026-11-27/`. Tables come from `tools/harness/anim_qa/compare_r2.py` and checks from `check_animfix_r2.py`.

| metric (full core2 run) | before | after |
|---|---|---|
| P1 pops >35°/frame, outside ragdoll | 50 | 1 |
| P1 pop max | 175.7° | 64.2° (ragdoll) |
| P1 clip/engine-boundary pop max | 175.7° | 30.0° |
| P1 feet floating (>0.16 m), standing | 117 | 55 |
| P1 planted-foot sliding | 557/752 | 595/737 (not fixed) |
| P1 knockdown frames in RING | 467/467 | 472/472 |
| P1 get-up on 2K26 clip | 38/38 | 42/42 |
| Viper pops >35° (all / idle) | 1683 / 1656 | 17 / 17 |
| Viper hand/forearm pops >35° | 350 | 0 |
| Viper pop max | 177.8° | 60.1° |
| Dropped jacket bounds on the mat | 0.02–1.00 m (standing up) | 0.02–0.12 m (flat) |

- **Garment drop:** the dropped garment now lies on its thinnest principal axis and is collapsed to a 0.10 m layer. Bounds are measured vertex-exact, because three r128 `Box3.setFromObject` over-reports rotated meshes.
- **Knockdown filming:** knockdowns are filmed with an overhead P1 camera (`window.__camP1` in the sampler), so the fighter stays in the ring and in frame.
- **Viper probe:** the probe found one writer for Viper's forearm, the procedural Mixamo aim in `updateFighterModel` (line ~20415, slerp 0.4/frame toward a jumping aim target). The de-pop cap smooths its output. The root cause, the procedural aim target jumping, is still in the engine.
- **Still open:**
  1. Priority 1, binding new 2K26 reaction clips to tie-up/hurt/stumble/ropes/climbs/pins: no binding added this round. BANNON_K26_COMBAT already drives grapple lift/deliver (10 positions), reversals and clothesline victims. The converted banks have no taxonomy naming hurt/rope/climb/pin clips, so those states stay procedural. #614 (Stage 5 retargeted grapple clips) was not used (still open, not touched). The koc2 banks (#615/#617/#618) need a role map first.
  2. Planted-foot sliding is not reduced. Ground lock is height-only; true foot IK is next.
  3. Viper is shown collapsing to the mat while its state reads idle (after_00_idle sheet). The contorted lying is not fixed.
  4. In core2 the CPU Viper walks away, so grab → deliver → pin never connected in either run. Those deliveries remain unverified on screen.
  5. The knockdown teleport to x=0 is ignored by the engine. He lies near the west ropes, still inside the ring.
  6. A ringside T-posed figure is visible in older follow-cam knockdown frames.

## BannonBot round 3: ANIMFIX v1.2 (branch bannonbot/animfix-r3-20261127), progress notes 2026-11-27 ~13:30 CST
- **Role map** (`assets/moves/2k26/role-map.json`): built by `tools/retarget/rolemap/build_role_map.py` from a live pose probe (`tools/harness/anim_qa/probe_roles.cjs`).
  - The probe played the 451 decoded 2K26 non-move clips on Sting's 2K body and read hips/head/chest/wrists/feet/toes at 12 frames each.
  - The rules use hips height path, travel in the body frame, torso lean and hand placement. Each clip records the reason it was classed.
  - Counts: tie_up 51, hurt_front 18, hurt_back 26, hurt_left 12, hurt_right 12, stumble 51, rope_lean 18, rope_rebound 5, turnbuckle_climb 3, pin_cover 14, pin_kickout 10, groggy_idle 22, knocked_down 21, lying_idle 14, getup 38, locomotion 13, unclassified 123.
  - The koc2/vpw2 banks (#615/#617/#618) are joint-position clips for the procedural rig; the engine doesn't load them. They are listed by name under `named` (tie_up, cover/pin, rope, climb, taunt).
  - #614 is still open and was not used.
- **Bindings** (ANIMFIX v1.2, 2K bodies, `window.ANIMFIX_REACT`):

  | Engine state | Clip role |
  |---|---|
  | hurt / flinch | hurt_<side the hit came from> |
  | stumble / stagger | stumble |
  | stun | groggy_idle |
  | grab / grabbed | tie_up |
  | ropegrab / ropelean | rope_lean |
  | pinCover | pin_cover |
  | pinnedDown / down | lying_idle, face-matched |
  | down right after pinnedDown | pin_kickout |

  - A K26_COMBAT/studio clip that is already driving the body keeps priority.
  - Climbs and rope rebounds are mapped but not bound: climb clips carry their own vertical root travel and would double the engine's zone height.
- **Foot lock + two-bone IK** (`window.ANIMFIX_FOOTIK`): a planted foot is locked where it landed, and the leg is solved analytically while the foot stays down.
- **Anti-sink** (`window.ANIMFIX_ANTISINK`), every body:
  - The Viper collapse comes from updateFighterModel's clip-authority height term, `_modelY += root.y - (floor+0.9)`, which runs while a studio clip drives the rig.
  - Now, in any non-fall state, the mesh is lifted so its lowest foot stays at that body's measured standing height.
- **Harness:** in `core2`, the CPU's updateAI is a no-op during the grapple section and the CPU is parked 1.1 m in front of P1. Pin is down+Tab on a 'down' opponent.
- **Checks:** `compare_r3.py`, `check_animfix_r3.py`. The before run is the same build with `ANIMFIX_REACT=false;ANIMFIX_FOOTIK=false;ANIMFIX_ANTISINK=false`.

### Round 3 results (ANIMFIX v1.2), 2026-11-27 ~14:25 CST
- **Runs:** `--scenario core2`, Sting (2K) vs Viper (Mixamo). The before run is the same build with `ANIMFIX_REACT=false;ANIMFIX_FOOTIK=false;ANIMFIX_ANTISINK=false`. Evidence: `docs/evidence/model_anim_fix_r3_2026-11-27/`.

| metric (full run) | before | after |
|---|---|---|
| P1 reaction-state frames on a 2K26 role-map clip | 0/76 | 232/241 |
| P1 planted-foot sliding | 144/219 (66%) | 85/218 (39%) |
| Viper feet >6 cm through the mat, standing states | 417 | 2 |
| Viper model y < 0.5 m, standing states | 433 | 178 |
| P1 pops >35°, outside ragdoll (all in `attack`) | 9 | 16 |
| P1 pop max | 46.7° | 86.8° |
| P1 feet floating / sinking | 58 / 3 | 58 / 15 |
| P1 get-up on 2K26 clip | 38/38 | 129/129 |
| Knockdown frames in ring | 468/468 | 468/468 |
| Grab connects (CPU held still + parked) | yes | yes |
| After deliver (P1/P2 state) | idle/walk (Tab broke the hold) | falling/falling |
| Pin connects | no | no |

- **Still open:**
  1. The new pops are all in `attack` (elbow/wrist/clavicle). The 1400°/s attack cap still allows ~47°/frame per bone, and chained bones add up. Next: a lower cap for 2K bodies in attack, or a pop check per bone instead of per chain.
  2. Deliver: `g g` does not advance grappleStage past 1 (G was made grab-only in #613). SPACE from stage 1 left both fighters falling. That is not a verified slam: the real advance key/path still needs wiring in the harness.
  3. Pin never connects, because the opponent is never in the exact 'down' state at pin time (idle/walk). It needs a delivered, downed opponent first.
  4. Viper still spends 178 standing frames with model y < 0.5 m. Anti-sink keeps his feet on the mat, so these are deep crouches from the clip-authority term, not sinking. The root cause, the clip pelvis-height offset in updateFighterModel, is unchanged.
  5. Viper (Mixamo) has no reaction clips: the role map binds 2K J_ clips only. #614 (retargeted universal + mixamo grapple clips) is still open and wasn't used.
  6. Climb and rope-rebound clips are mapped but not bound (vertical root travel would double the zone height).
  7. The role map is heuristic. Only hurt_front was auditioned on screen (the audition run was stopped under box load).

### Round 4 progress notes (ANIMFIX v1.3, branch bannonbot/animfix-r4-20261127), 2026-11-27 ~15:05 CST
- **Measured root causes:**
  - **Attack pops.** All 16 r3 attack pops sat at the 1400°/s cap (46.7°/frame) on the clavicle → wrist chain, plus one frame from a 49 ms virtual-clock step.
  - **Grapple.** GRAB at lockup only toggles front/rear. An ATTACK key picks the GRAPPLE_MATRIX position (stage 2). Once `_liftMinT` is spent, an attack key enters carry and delivers (SPECIAL = signature). The probe showed: lockup g1 → kick → SPINEBUSTER g2 → SPECIAL → deliver g4 → receiver ragdoll.
  - **Pin.** The ragdoll stage machine never writes 'down' unless hp <= 0, but ZONE+down requires `opp.state === 'down'`, so no slam could be pinned.
  - **Viper crouch.** BANNON_STATECLIP gives VIPER the IDLE clip GEN_IDLE_STANCE. All GEN_* clips are pelvis-relative (pelvis y 0, feet −1.1 m), so the CLIP AUTHORITY term dropped the mesh by about 0.9 m.
- **v1.3 changes:**
  - 2K attack/grab de-pop cap of 950°/s, a limb-chain budget of 1.6×, and a dt clamp.
  - Pelvis-relative studio clips are rebased.
  - Mixamo reactions are played on a hidden 2K proxy skeleton and written into f.J before applyShape.
  - A settled ragdoll reads 'down'.
  - Tie-up only plays at lockup.
  - Climb and rebound clips play with root motion stripped.
  - `ANIMFIX_R4=false` turns off all of round 4, which gives a clean A/B.
- **Harness:** real grapple input path; waits for 'down' before the pin; rebound and climb marks added; `compare_r4.py` and `check_animfix_r4.py`.

### Round 4 results (ANIMFIX v1.3), 2026-11-27 ~16:35 CST
- **Runs:** short `--scenario r4`, Sting (2K) vs Viper (Mixamo), on the same build. The before run is `ANIMFIX_R4=false`. Evidence: `docs/evidence/model_anim_fix_r4_2026-11-27/`; box copies in `/workspace/ban1_evidence/R4_before`, `R4_after` and `r4_final/`.

| metric | before | after |
|---|---|---|
| P1 pops >35° in attack | 48 | 0 |
| P1 pops >35° outside ragdoll | 50 | 1 |
| P1 pop max | 90° | 45.2° |
| grab / deliver pops >35° (both bodies) | 1 | 1 |
| Grapple, real input (lockup → CROSS = CHOKESLAM lift → SPECIAL) | delivers | delivers |
| Receiver reads 'down' after the slam | no (got up) | yes |
| Pin (DOWN + ZONE) | no | yes (P1 pinCover, Viper pinnedDown, meter active) |
| Viper reaction-state frames on a reaction clip (2K proxy) | 0/213 | 420/552 |
| P1 climb frames on the stripped climb clip | 0/26 | 21/25 (max hips above zone 1.16 → 1.00 m) |
| Viper model y < 0.5 m in standing states | 226 | 171 |
| Viper feet >6 cm through the mat | 0 | 9 |
| P1 planted-foot sliding | 90/230 | 82/227 |

- **check_animfix_r4:** the after run passes r4_1–r4_6 and r4_8; it fails r4_7 (Viper low crouch) and r4_9 (rebound never triggered). The before run passes only r4_2 and r4_3.
- **Still open:**
  1. **Viper low crouch (171 frames).** The GEN_* rebase is in, but STATECLIP now falls back to BOX_IDLE (`rebase.clips` = 0 in this run). The remaining low frames are idle frames with BOX_IDLE driving, with one leg lifted 0.3–0.6 m. That points at the BOX_IDLE → Mixamo leg retarget; it is not fixed.
  2. **Rope rebound.** The harness run-into-ropes never sets `reboundT`, so the rebound binding is unverified.
  3. **P1 2K reaction coverage fell from 208/228 to 135/238.** This is by design: tie-up now plays only at lockup, and carried or delivered frames belong to the grip glue.
  4. **Viper feet through the mat: 0 → 9 frames** during proxy reactions.
  5. **Pin evidence.** In the pin sheet the camera sits behind the ring post and the referee, so the cover is only partly visible.

## 2026-12-06 — Claude (engine lane): WHY THE BODIES GLITCH, MEASURED ON THE LIVE GAME — and the plan that fixes it for every wrestler

**Owner's question (2026-12-06):** what gets the skeletons, rigs and animations oriented and working, not glitching, not
"resetting every frame", so every joint — arms, legs, spine, head — does the right thing in every animation, for every character.

### In plain words
Every frame, too many hands grab the same puppet. Up to six systems write the same bones in the same frame — the old
string-puppet code (the "procedural retarget"), the engine's mocap player, BannonBot's 2K26 clip player (ANIMFIX), two foot
planters, the grip solver, and a speed limiter (ANIMFIX DE-POP). Only the LAST one to touch a bone is what you see. When two
of them disagree the limb jumps, and the speed limiter drags it back toward where it was last frame — that is the hitch, the
stutter, the punch that never snaps out, the "resetting".

### The numbers (tools/harness/pose_ledger.cjs on http://132.145.194.139/bannon/BANNON_v150.html, 412x915, AI frozen)
Final authority = which source line wrote each bone LAST in a frame (what the player is looking at). Live build = main ae5c21e.

| body / state | real animation has the last word | old string puppet | speed limiter (DE-POP) | limiter clamps per frame | bone reversals per frame |
|---|---|---|---|---|---|
| 2K26 body (Toxin/STING), standing — first seconds of the match | 3% | **61%** | 30% | 2.3 | 0.7 |
| 2K26 body, walking | **90%** (2K26 walk) | 0% | 2% | 1.1 | 0.7 |
| 2K26 body, STRIKE (`attack`) | 19% (2K26 + mocap) | **47%** | **34%** | **8.2** | 0.3 |
| 2K26 body, GRAB | 53% (2K26 tie-up) | 16% | **31%** | **11.4** | 0.6 |
| 2K26 body, standing later in the match | **91%** (2K26 idle) | 0% | 0% | 0 | 0 |
| older Mixamo body (BANNON), standing | 27% (mocap) | **44%** | 28% | **12.1** | 1.2 |
| Mixamo body, walking | 29% | 31% | **40%** | **12.7** | **2.9** |
| Mixamo body, GRAB | 8% (+8% grip IK) | **59%** | 24% | 5.4 | **4.0** |

Source lines on the live build (187,104 lines): 20988 procedural retarget slerp (updateFighterModel), 20991 hold-to-rest,
21058/21067 engine clip block, 186537 ANIMFIX 2K26 clip sampler, 186766/186773 ANIMFIX DE-POP clamp + chain budget,
186808/186840 ANIMFIX foot IK, 96387 BANNON_FOOTIK, 99142 BANNON_GRIPIK (CCDIK), 186080 BANNON_TWIST.

What the numbers say:
1. **No real animation for strikes on 2K26 bodies.** In `attack`, the 2K26 clip player hands the body back and the old puppet
   aims the limbs; the engine's mocap clip only reaches spine/neck/head (Mixamo bone names do not resolve on a J_ skeleton).
2. **The speed limiter is not fixing pops, it is hiding a fight.** 8–12 bones clamped EVERY frame in strikes/grabs on 2K26
   bodies and in plain standing on Mixamo bodies. A real 2K26 strike is faster than its 900°/s cap with a 1.6x chain budget,
   so it also slows the real punch.
3. **The first seconds of every match are the puppet** until the 2K26 idle clip downloads (61% puppet standing early, 0% later).
4. **Mixamo bodies shimmer** — a bone reverses direction 1–4 times a frame (two owners trading it back and forth).
5. **Every 2K26 body had wrung forearms** (BANNON_TWIST, see the fix below).
Instrument notes, so nobody repeats them: writer keys are now SOURCE LINE only (one `q.copy(rest).multiply(rq)` fires the
change callback twice at two columns — keying by line:column counted one write as two writers, and the 2K twist bones looked
like the most contested bones in the body); the A→B→A flip counter cannot see a fight under DE-POP (the cap holds every step
under the 20° flip bar), which is why a zig-zag (direction-reversal) counter and the DE-POP clamp rate were added.

### FIXED THIS PASS — the forearm twist helpers (BANNON_TWIST, tools/attire/BANNON_ATTIRE.js, injected in both HTML files)
The 2K26 template's wrist BIND rotation already rolls 90° about the forearm axis (J_Wrist_L `[-0.707,0,0,0.707]`). The driver
read the wrist's raw rotation, took that built-in roll for a real twist, and turned H_Elbow_*_tw01 / tw02 by 30° / 60° with the
arm hanging still — every frame, on every 2K26 body. Measured off the GLB node TRS (`twist_rest` check): rest twist −90 (left) /
+90 (right) on all four forearm helpers of Locomotive, Cody Rhodes and CM Punk; H_Neck_tw 0. Now only the twist the wrist has
gained SINCE BIND drives the helpers (bind read from the skeleton's inverse bind matrices; axis expressed in the helper's own
rest frame). `window.TWIST_REST_RELATIVE = false` restores the old reading. Proof: tools/harness/twist_truth.cjs (A/B in the same
build, against the live assets via `--swap`) — with the fix every helper follows the wrist's real roll exactly (error 0.0° on all five helpers; 2–9° of real roll in the 2K26 idle). Same build with `TWIST_REST_RELATIVE=false`: helpers wrung 26–56°, error exactly 30° (tw01) / 60° (tw02) = the bind roll × fraction. Sweep (`node tools/model_diag/twist_rest.cjs --sweep assets/models/2k26`): **165 of 205** 2K26 GLBs carry the 90° wrist bind roll, so this was on essentially every 2K26 wrestler. Evidence: `docs/evidence/twist_fix_2026-12-06/`.

### THE PLAN THAT FIXES IT FOR EVERY WRESTLER (the way 2K26 and every pro engine do it) — owner order: 2K26 base first
1. **One director per bone per frame (an animation graph).** Base clip (stance / walk) → move clip (strike, grapple, layered with
   a mask) → reaction → THEN the corrections as weighted layers: feet planted, hands on the opponent, then physics/ragdoll. The pose
   is written ONCE at the end. The old string puppet stops writing to the visible body; it stays as the invisible gameplay /
   physics skeleton. Gate: final-authority census — puppet share in combat → 0, limiter clamps → ~0, reversals → ~0.
2. **A real clip for every state and move, on ONE skeleton.** Every wrestler on the 2K26 J_ skeleton with his body shape in the
   mesh (how 2K does it; 169/171 2K GLBs already share one template). Mixamo / Tripo bodies get the 2K skeleton by weight
   transfer (tools/model_diag/transfer_weights.cjs, proven p95 0.3131 FAIL → 0.0284 PASS) — then the SAME 2K26 library plays on
   everybody, no runtime retarget. Strikes are the first gap: bind 2K26 strike clips to the strike moves for 2K bodies
   (BANNON_K26_COMBAT already binds grapple lift/deliver; the strike pin table exists).
3. **Hand-offs that blend, not a speed cap.** Inertialization: when one clip hands to another, or to the ragdoll, the difference
   is carried and decays out over ~0.15 s. Real strikes play at full speed; DE-POP stays only as a teleport safety net.
4. **Clips on the device before the bell.** Preload each fighter's base set (idle / walk / run / stance / hurt / get-up) during
   the entrance so the first seconds are never the puppet.
5. **Close the loop seams at import** (measured walk 18.8°, run 33.6°, guard 35.9° first-to-last-frame jumps — a pop every cycle).
6. **Keep it fixed:** pose_ledger's final-authority / clamp / reversal numbers become a gate on the self-hosted runner.

### FOUND (P0, next PR): the fold dropped five lines and ~29,000 lines of shipped modules never run on the live game
Live page error on every load: `OFF_AT_LOAD is not defined @ BANNON_v150.html:49211:15`. The newer copy of BANNON_MOVEMENT
(the v1.2.0 text at live line ~48974, inside the script block that runs from line 48390 to 78347) lost its first five lines in
the 2026-12-04/05 fold — `'use strict'`, `var NS`, the `__installed` guard, `var OFF_AT_LOAD = window.BANNON_MOVEMENT_OFF === true;`
and the CFG merge (the second copy at live line ~157754 still has them). The ReferenceError stops the WHOLE script block, so
everything after line 49211 up to 78347 never executes. MEASURED on the live page (typeof window.X after the menu loads):
**BANNON_PERF_BOOT, BANNON_PERF_MATCH, BANNON_PERF_FRAME, BANNON_MATCH_TIER, BANNON_FACEPAINT, BANNON_LADDER_FINISHERS,
BANNON_SHOWCASE_MATCH, BANNON_WEAPONS_2K are all `undefined`** — the phone performance tiers among them. 21 window names are
assigned ONLY in that block; 35 more (ACTIVERAGDOLL, MOVEMENT, the PPP_* / MHERO_* / WH_* layers, ARENA/MENU/AUDIO_2K26,
ENTRANCES, ITEMS, NEWS, PROMOS, RULES) are also assigned by a later copy, which is the one running today. Restoring the five
lines revives the whole block, which also runs those 35 earlier copies FIRST — so the fix must be measured A/B (page errors,
module versions, a played match, the phone census) before it lands, not just typed in. Claude takes it as the next PR and
records the claim on the work board; Muse, the fold is yours — shout on the board if you are mid-edit there.

Also seen (not caused by the twist fix — same rate with it on and off, 7/57 vs 10/67 frames): for ~12–15% of standing frames a
2K26 body holds both upper arms near horizontal while ANIMFIX's idle clip (hash A55F81B6) is at full weight. Worth an eyes-on
audition of that clip in the ANIMFIX lane: it may be a flex/taunt idle rather than a neutral stance.

## 2026-12-06 (later) — Claude: WHY THE LIVE LINK DID NOT CHANGE — the server disk is full, and a stale-base merge redeployed an old build

**For Muse first (you are the one on that machine):** the Oracle VM's disk is FULL again. Every deploy since 15:54 UTC fails
before its first step — the runner cannot even write its own log:
`System.IO.IOException: No space left on device : '/home/ubuntu/actions-runner-bannon/_diag/Worker_20261206-161905-utc.log'`
(deploy-vm runs 47669720823 for e49e59275 and 47672275724 for f6e492af0). Nothing merged after that reaches the owner's link
until space is freed. Your `.github/workflows/emergency-disk-check.yml` cannot help while the runner cannot start a job, so this
needs a hand on the VM. The likely filler is the held-.clips landings (four batches, ~1.4 GB of .clips in one afternoon) plus
any job checkouts left behind — check `du -sh /home/ubuntu/actions-runner-bannon/_work/*` first.

**And the link shows an OLD build, not just a late one.** PR #701 (forearm fix) deployed fine at 14:24 UTC. At 15:42 the
deploy for #709 (b7671d108) SUCCEEDED with a stale-base copy of BANNON_v150.html (187,104 lines — the ae5c21e-era file), so
the live site went BACKWARDS: it lost #701's forearm fix and #706's ring-out zone-contact fix. Main itself was repaired by
dd093dbf7 ("Restore 6 main files lost to a stale base (PR #709/#710)"), but every deploy after that failed on the full disk.
Measured on the live link at 16:50 UTC: 187,104 lines, `_twBindRelInv` absent. The first deploy that succeeds after space is
freed puts main's current build (forearm fix + zone fix included) back on the phone — no code change needed for that.
LESSON for every lane: a stale-base PR does not only clobber main, it DEPLOYS the clobber; check `git diff --stat origin/main`
on BANNON_v150*.html before merging anything built on an old base.

### The fold damaged the module files themselves — partial repair landed, the rest needs a structural pass (Muse: your area)
`node scripts/build_web.cjs --check` is green, so source and shipped file AGREE — but the 2026-12-04/05 fold-back cut the
`src/modules/*.js` files at the wrong places, and the agreed build has ReferenceErrors in it. Measured with the A/B harness on
the live assets (current main vs repair, same machine, same run window):
- **Repaired in this PR — `BANNON_MOVEMENT.js` and `BANNON_ACTIVERAGDOLL.js` restored byte-for-byte from their intact inline
  twins in `BANNON_v150.src.html`** (the damaged files were strict line-subsets of the twins: 0 unique lines, 324 / 602 lines
  missing — head lines, `isMatchLive`, `clamp`, `finite3`, the install hooks...). Result: the block runs ~18,000 lines further
  and **six systems come alive on the live assets: BANNON_FACEPAINT 2.0.0, LADDER_FINISHERS 1.0.0, PERF_BOOT, PERF_FRAME,
  PERF_MATCH, SHOWCASE_MATCH**. Menu at 87 s vs 108 s, match bound at 100 s vs 132 s (one run each, so a hint, not a proof);
  a full match still plays; one page error remains (same class as main's).
- **Still broken — the next stop is `tryLadderFinisher is not defined` inside `BANNON_PPP_CONTACT_JOLT.js`:** that file ends at
  its own `})();` and then carries 244 pasted lines — the last 14 lines of `ladder_finishers.js` and ALL of
  `canon_model_alias.js` (both exact copies of the real files). **Do not just trim it:** measured — trimming turns the block
  into `SyntaxError: Unexpected end of input`, which kills the WHOLE block, because `bannon_showcase_match.js` is itself cut
  mid-function (its ending was shifted into the next file in build order) and `BANNON_PPP_BODY.js` contains a second copy of the
  showcase module at its line 1567. Fixing this needs one structural pass over the block: parse each module with
  `new vm.Script(code)` (browser rules — `node --check` uses the CommonJS wrapper and lets a top-level `return` through, which
  is how this hid), and compare each file against any intact twin. Modules that are NOT valid browser scripts on main today:
  `BANNON_PPP_CONTACT_JOLT.js` (illegal return), `bannon_showcase_match.js` (unexpected end of input); `BANNON_ARENA_2K26.js`
  spans script tags (expected).
- Still dead on the live link after this PR: BANNON_WEAPONS_2K, BANNON_MATCH_TIER and the WH_* hair / cloth / collision /
  springbone / cape modules that sit after the JOLT fragment.

## 2026-12-06 (evening) — Claude: THE 2K26 DATA IS ALREADY IN THE REPO — the game plays a sliver of it. The wiring plan, and step 1
Owner: "get all the 2K26 stuff finished ... and all of it in so you can stop improvising and hand tooling." Measured on main
(bb0736a), so nobody re-derives it:
- **31,521 decoded 2K26 clips** in `assets/moves/2k26/clips-animit/<HASH>.json` (+10,409 in `clips-animit-retargeted/`). Every
  file names itself: `clip_hash`, `motion_id`, `move_name`, frames, source `MotionArea_*.clips`. `BANNON_K26.play(f, hash)` /
  ANIMFIX already play any of them natively on a 2K body (J_ skeleton, FK-verified frame conversion).
- **The REAL 2K26 movesets: `assets/moves/moveset-2k26/`** — 673 wrestlers x 358 slots from `CharMoveSetDataTable.jsfb`
  (158,917 assignments), `slot-map.json` (slot -> situation -> Bannon slot names, e.g. slots 0-2 "standing strikes (light)" ->
  `stand_light_*`), per-wrestler files with `curated_109` (e.g. Cody Rhodes slot 0 = "Right Punch to Head 3", move 40060).
  Named so far: CM Punk, Roman Reigns, Cody Rhodes, Iyo Sky, Rhea Ripley, Bianca Belair, Liv Morgan, Alexa Bliss, Nia Jax,
  Jey Uso + managers/refs; the rest are charId-only until `CharacterMapping.jsfb` lands (Sting/Toxin is one of those).
- **Move -> clip links:** `animit-move-map.json` (8,321 2K26 moves by category: 3,306 front grapples, 1,333 standing strikes,
  1,125 taunts, 654 ground, 652 corner, 489 dives...; 1,413 with exact clip hashes), `move-clip-linkage.json` (8,167 move ids
  -> clip ids), `animit-clip-map.json` (11,372 clip ids -> motion + name + class), `k26-contact-timing.json`, `role-map.json`.
- **What the PLAYABLE game reads:** `moveset-2k26/` 0 times; `animit-move-slots` 0; `clip-catalog` 0;
  `BANNON_CLIPS2K26` reads a 97-entry manifest from PR #231. The moveset library README says "wired into Bannon" — that is the
  React moveset editor (`src/data/moveset2k26.ts`), NOT `BANNON_v150.html`.
- **Why strikes on 2K bodies look like the puppet even where a real 2K26 strike IS pinned:** BANNON_K26_COMBAT pins a BAKED
  copy (`K26_*` in `assets/moves/clips`, converted for the procedural rig) — it drives `f.J`, and the 2K body then chases the
  procedural rig through the retarget. Measured: a 2K body in `attack` = puppet 47%, DE-POP 34%, real animation 19%.

### STEP 1 (this PR): ANIMFIX v1.4 ACTION — the pinned 2K26 strike plays NATIVELY on a 2K body
At the engine's single clip-resolution point (`window.__resolveMoveClip`), a resolved clip that is a baked 2K26 capture
(`k26-baked-manifest.json`: baked name -> source `clipHash` + `frameRange`) becomes an ANIMFIX `action` clip: the ORIGINAL
decoded clip on the J_ skeleton, **locked to the engine's own `attackPhase`** (so the hit still lands on the frame the engine
scores it — the engine advances attackPhase at the clip's own length), crossfading 0.06 s, and DE-POP stands aside while it is
at full weight (it is the one author of the body). `window.ANIMFIX_ACTION = false` restores the old path. Measured A/B on the
live assets: **mixed, so it ships OPT-IN (`window.ANIMFIX_ACTION = true`) until tuned.** STING vs LOCOMOTIVE, `pose_ledger.cjs --swap --p1 STING --p2 LOCOMOTIVE` with and without it, same build: in `attack` the native 2K26 share rose **8% -> 20%** and the puppet fell **38% -> 30%**, but DE-POP clamps went **5 -> 10 per frame** and bone reversals **1.3 -> 3 per frame** — the jump between the puppet pose and the clip pose at each hand-off (in and out) is exactly what DE-POP catches. Only 20-29 attack frames per arm, so treat it as direction, not proof. Next, in this order: (1) log `BANNON_ANIMFIX.stats().action` (set / played / missNoBake) during the drive — the driven jab/kick may resolve to captures that are not baked 2K26 clips; (2) start the action from the CURRENT 2K26 idle pose (ANIMFIX already fades clip->clip; the jump is puppet->clip because ANIMFIX hands 'attack' to the engine for a frame first) — claim the attack state in the same frame the resolver fires; (3) hold the action's last frame and crossfade straight into idle; (4) re-measure with 100+ attack frames. Evidence: `docs/evidence/action_layer_2026-12-06/`.

### STEP 2 (next): every move from the wrestler's REAL 2K26 moveset
1. Index: for each 2K26 move id -> its decoded attacker clip hash(es) (+ receiver where paired), from `move-clip-linkage.json` +
   the self-describing decoded files; contact timing from `k26-contact-timing.json`.
2. Source: add `2k26` to the per-game moveset registry the engine already has (the COARSE map `stand_light_neutral ->
   ST_F_LIGHT` etc. in BANNON_AKI_MOVES); a 2K26 character's ACTIVE moveset = his own 358-slot set via `curated_109`.
3. Play: the same ACTION layer, keyed by move id instead of baked name — 2K bodies natively; Mixamo bodies via
   `clips-animit-retargeted/` (or after the 2K-skeleton weight transfer).
4. Preload each fighter's equipped slots during his entrance (no download at the bell).

## 2026-12-06 (night) — Claude: THE DEAD CODE, FIXED — one copy of every module, nothing lost (the fold reconstruction)
Owner: "fix the dead code and the live link and anything else that's still broken ... show it to me fixed."
**What the fold actually left (measured with a real JS parser, acorn, over the shipped file):** the module region carried
THREE copies of most systems. Copy A = the `src/modules/*.js` files (source side). Copy B = a second run inside
`BANNON_PPP_BODY.js` lines 1-5739 (perf, face paint, showcase, WH_COLLISION..WH_CAPE). Copy C = a third run inside
`BANNON_ARENA_2K26.js` (WH_JIGGLE, CHRONOGRAPPLE, WH_GRABHOLD/RAGDOLL/PROPS/PHYSICS, all PPP_*, MHERO_*, AUDIO/MENU_2K26) —
copy C is what ran live. Copy A's `bannon_showcase_match.js` was cut mid-function (its middle + ending shifted into the head
of `BANNON_WH_COLLISION.js`), so the parser read the next ~11,600 lines as INSIDE the showcase function, until a pasted
fragment at the end of `BANNON_PPP_CONTACT_JOLT.js` (the ladder-finishers tail + a full copy of canon_model_alias) closed it —
and that fragment's stray `return { tryLadderFinisher ... }` threw, stopping the rest of the block.
**The reconstruction (`tools/fold/fold_repair.cjs`, checks enforced before anything is written):**
1. `bannon_showcase_match.js` = the complete copy from PPP_BODY + the NEWER 5-line crowd default from the cut file
   ('2k-real', all 14 real 2K26 audience bodies) — the only lines that leave the codebase are the 5 superseded ones.
2. `BANNON_WH_COLLISION.js` starts at its own BEGIN marker (368 shifted lines dropped — every one exists elsewhere).
3. `BANNON_PPP_CONTACT_JOLT.js` ends at its own close (the 244-line pasted copy dropped).
4. `BANNON_PPP_BODY.js` copy B dropped (5,739 lines — line-for-line present in copy A).
5. The 18 module files whose IDENTICAL copy already runs from `BANNON_ARENA_2K26.js` are stood down to a 3-line pointer
   (every line present in the arena copy) — so each module installs ONCE, at the same place it runs today.
Checks: distinct lines lost = exactly the 5 superseded crowd lines; every module file is a valid BROWSER script
(`vm.Script`, not `node --check`); every one of the 401 inline script blocks of the shipped file parses (acorn);
`build_web --check` green; shipped file 188,941 -> 169,381 lines. Live-asset A/B: **zero page errors** (main: `tryLadderFinisher is not defined` on every load); all **282** `BANNON_*` systems still defined with the same versions — none lost — and **BANNON_WEAPONS_2K now loads** (was undefined); the WH hair/cloth/collision modules now run at the top level instead of nested inside the showcase function; menu and a full Toxin vs Locomotive match render and play (`docs/evidence/fold_repair_2026-12-06/repaired_menu.png`, `repaired_match.png`).
**Muse — this is your fold area; the board row says what changed. If you want a module to live in its own file instead of
inside BANNON_ARENA_2K26.js, move it there and delete its arena copy in the SAME commit — never both live.**

## 2026-12-12 — Claude: ~90 SYSTEMS NO LONGER RUN TWICE (`tools/fold/dedupe_fold_copies.cjs`)
**Measured first (block-hash census of the shipped file, `tools/fold/dupblocks.cjs`):** after the fold reconstruction, 84 script
blocks still ran TWICE byte-for-byte, 9 more ran twice as diverged copies, and 123 `window.BANNON_*` globals were assigned in
more than one block. Every hook those systems install was installed twice — including FOOTIK, GRIPIK, STATECLIP, BONELOCK,
PHASE, ENTRANCE_SEQ, BROADCAST, PERF, LIFE, PINS, REACH — and every DOM id in that region existed twice.
**Where the second copy came from:** commit `e1de52eba` (2026-12-04, "Land the merged source modules matching the shipped
build") grew `src/modules/BANNON_ARENA_2K26.js` from 295 to 36,078 lines. Its lines 297..~22300 are a snapshot of
`BANNON_v150.src.html` 49222..71640 (the region right after the module marker), which the src HTML still carries; the snapshot
ran first, the HTML copy second and won the globals — so edits made to the FIRST copy never took effect. The same file also
carried BANNON_ARENA_2K26 itself twice more (no-ops: it returns early on `window.__arena2k26Loaded`).
**What the tool does (each step asserts the exact text it expects; refuses on any surprise):**
1. `BANNON_ARENA_2K26.js` keeps only what exists nowhere else: the 18 systems WH_JIGGLE..MENU_2K26 (the live copy since the
   fold reconstruction). 36,087 -> 13,500 lines. BANNON_ARENA_2K26 itself lives in the src HTML before the marker (unchanged).
2. Edits that existed ONLY in the stale snapshot were ported into the live HTML copy first:
   - FLOOR zone fallback `-0.85 -> -1.0668` (the measured 2K26 ringside floor; `window.ZONE_Y` itself already says -1.0668)
     in INTERFERENCE, SHOWTIME, STIP, ENTRANCE_SEQ, PHASE and two `zoneY()` helpers;
   - **BANNON_STIP placed ringside stipulation props at a hard-coded `FY()-0.85` — 22 cm ABOVE the 2K26 floor.** It now reads
     `ZONE_Y.FLOOR` like the rest of the game;
   - **BANNON_BONELOCK "P2 A6": never rein in the HEAD's target** (the head was clamped 1.60 -> ~1.10 every frame — the head
     folding into the chest). The live second copy lacked it, so that fix had never actually been in effect.
3. Pure duplicates removed from the live HTML copy: 40 lines of the ring-GLB brick spliced INSIDE `BANNON_MOVE_VARIANTS`'
   `_varMirror` after its `return` (dead code); BANNON_ROPES_RAPIER's tail appearing twice (init() ran twice: two rope-build
   timers, two panel timers, two MANIFESTO registrations); the byte-identical INLINE copies of BANNON_MOVEMENT,
   BANNON_ACTIVERAGDOLL and BANNON_EUPHORIA (each also spliced from src/modules — ACTIVERAGDOLL's guard is closure-local, so the
   second copy re-wrapped `BPHYS.stepAR`/`buildAR` and the grabs on top of the first); an inert second BANNON_LATE_BODIES;
   an overwritten first BANNON_ITEMS.
4. Safety net: the stale snapshot is diffed against the ported live copy; the only stale-only line left is a lone `//`.
**Result:** shipped file 169,381 -> 142,913 lines; identical-block groups 84 -> 0; diverged groups 9 -> 0; multiply-assigned
globals 123 -> 6 (all six legit: a crowd-mode value, comments, the PERF_SETTLE fallback, the active-show value, the known
MDICKIE merge). acorn: 301 classic blocks, 0 syntax errors. Live-asset A/B (Sting vs Locomotive): before 0 page errors /
282 BANNON_* globals / 0 undefined; after **0 page errors / 282 globals / 0 undefined**. Evidence: docs/evidence/dedupe_2026-12-12/.
**THE `$$` TRAP (read before moving text between a module file and the src HTML):** `build_web.cjs` splices modules with
`src.replace(MARKER, injected)` — a STRING replacement, so `$$` in a module file is emitted as `$`. The 2026-12-05 fold bot
therefore "escaped" `${x}` as `$${x}` inside module files (24 lines in the arena file). Harmless today, but text moved from a
module file into the src HTML must be un-escaped (`$$` -> `$`), and switching build_web to a function replacement would
ship `$${x}` everywhere. Compare module text in its BUILT form.
**STILL OPEN:** GitHub refuses every push to mhvnsnt/Bannon ("Repository is above its size quota", 101.7 GB > 100 GB) since
2026-12-06. Both commits are backed up in mhvnsnt/agent-memory branch `claude/bannon-pending-2026-12` (bundle + replay steps).

## 2026-12-13 — Claude: WHY 2K BODIES STILL LOOK FLOPPY IN A FIGHT (measured) + the 2K26 strike pool
Owner: "the models all being floppy and the retargeting is wrong, the remapping is wrong ... use the 2K stuff ... stop
homebrewing." Measured on the live assets (pose ledger, Sting vs Locomotive, both 2K bodies, the de-duplicated build):
- **Standing / walking / idle in a tie-up: the real 2K26 clip (BANNON_ANIMFIX) is the final authority on ~84% of
  bone-frames** (+7% arm-twist helpers). Calm states are 2K26 now.
- **Strikes and grapple attacks: the procedural puppet (retarget line `mp.bone.quaternion.slerp(_qw, ...)`) owns 32-54%
  and ANIMFIX's DE-POP speed limiter another 20-27%. That is where "floppy" lives today: attacks.** ACTION (opt-in)
  barely helps because it only fires for the 150 baked `K26_*` names; the 2K26 strike coverage is 5 strikes.
- **THE REMAPPING BUG, IN ONE NUMBER:** the engine's own clip library is keyed to Mixamo bone names; on a 2K skeleton
  15,498 of 85,786 bone-track references resolve (18%). LeftArm/ForeArm/Hand/UpLeg/Leg/Foot/Shoulder/Spine never
  map, so on 2K bodies those bones fall to the puppet whenever a Mixamo clip plays. The standard fix is three.js's
  own `SkeletonUtils.retargetClip` (vendored) baked offline onto the 2K skeleton with matched retarget poses — not a
  hand-written name alias (a 2K bone's rest frame is +X along the bone; Mixamo rotations applied as-is would be wrong).
- **De-dup timing note:** the leaner build reaches the match before the 2K26 base clips are resident, so the first
  seconds can twitch. After a 25 s settle both builds idle equally still (0.09 vs 0.17 reversals/frame). Load
  ANIMFIX's base clips before the bell.
**2K26 STRIKE POOL (tools/2k26-strikes/, assets/moves/2k26/k26-strike-pools.json):** 1,072 decoded strike clips played
on the 2K skeleton with ANIMFIX's exact conversion and classified by what the body DOES (striking limb, path, contact
frame) — names are not used, because 2K26 links clips per file (a clip under "Axe Kick 2" can be a jab). 141 unique
high-confidence standing strikes in 24 pools: front kicks 49, right hooks 13, jabs 8, right straights 8, spinning
kicks 13, roundhouse-style 11, overhands 8, uppercuts 7, elbows 16. Contact sheet: docs/evidence/k26_strikes_2026-12-13/.
CANDIDATE: eye-check the sheet, then wire (engine move limb|traj -> pool -> ANIMFIX ACTION with the contact window
locked to attackPhase), then measure attack final authority with the pose ledger. Not wired yet.

## 2026-12-13 (later) — Claude: animation authority, measured per body type (what changed, what is still open)
Owner: "wire the 2K26 strikes in, and everything else that fixes and improves the animations and targeting and mapping for
all movement and attacks and animations and grapples and everything and zoning". All numbers: pose ledger, live assets,
final-authority share of bone-frames (who wrote each bone LAST), A/B against a control run of the same build.
**SHIPPED (commits a51885315, 732a0dee6, this one):**
1. **2K26 strikes on 2K bodies (ANIMFIX v1.5).** Strike moves pick a measured clip from k26-strike-pools.json by limb + path,
   contact locked to attackPhase; ACTION on by default. Sting vs Locomotive strike frames: puppet 41% / DE-POP 29% ->
   2K26 clip 88%. `window.ANIMFIX_ACTION = false` / `ANIMFIX_POOL = false` revert.
2. **The regular roster's idle/walk clip plays EVERY frame (BANNON_STATECLIP).** It only stamped when the engine's poseGuard
   ran (~1/3 of fighter-frames). Bannon vs Viper, A-B-A-B: idle clip 24-34% -> 100%, reversals 0.9-3.7 -> 0, DE-POP clamps
   7.5-11 -> 0.4 /frame; walk puppet 61% -> 10%, clip ~0 -> 83%. `window.STATE_CLIP_EVERY = false` reverts.
   Known side effect: strikes on Mixamo bodies show one turn per uncovered bone (fingers/head/feet) at each strike start —
   video captures carry only the main limbs. Next: keep the idle layer under a strike for bones the capture lacks
   (convention-checked: only when both clips use the same rotation convention).
3. **Smoke / pyro particles (BANNON_FX):** were untextured squares aged PER FRAME (the "white pixel cloud", which lingered
   for many seconds on a slow device or a slow capture). Now soft round sprites, smoke blends normally, ageing is real-time.
   Six callers passed `smokePuff(x, y, z)` to a `(x, z)` function — their smoke appeared at the ring centre; both forms work.
   Same moment of the same match: before, one 40-point grey cloud at 48% opacity; after, none. 0 page errors.
4. ANIMFIX v1.6 NATIVE PAIRS — every baked K26 clip the engine plays on a 2K body (grapple lift/carry/deliver, attacker
   AND receiver, reversals, clothesline victims) plays the original 2K26 clip natively at the engine's phase. **OPT-IN
   (`window.ANIMFIX_NATIVE = true`) because it is UNMEASURED:** a scripted `execGrappleMove(p, {name:'POWERBOMB'})` set
   grappleStage 2 but never left 'idle', so no K26 grapple played. Measure it with a real grab (G + direction + attack)
   into an equipped 2K26 position before turning it on.
**MEASURED AND REJECTED (not shipped):** tightening the puppet follow rate while a clip sets the joints — Mixamo bodies
got worse (DE-POP clamps 5 -> 13/frame) because the procedural joints are noisy. **Built, not measured, not shipped:**
aiming 2K bones at `animJoint()` (the animated pose) instead of `worldJoint()` (the active-ragdoll physics bodies) while a
clip drives — the right idea for Mixamo-keyed clips on 2K bodies (zone moves, taunts, entrances), needs a taunt/zone drive
(`EXTRA_RUNS=1` in the settle ledger has one) before it ships.
**STILL OPEN, NAMED:** 2K26 taunts — the 19 clips linked under 'taunt' are comeback sequences and two-man moves (travel
1.5-3.5 m or on the ground), no clean solo taunt is linked; scanning the 31k unlinked clips by FK is the way. **The
"brown boxes" in front of the titantron are the 2K26 arena's entrance curtain `M_CA_Curtain` (2722_CA_Curtain_1 <
BANNON_PARTS_ENTRANCE_DOOR) and the entrance lift `M_bucket` (2925_SM_Entrance_Lift_1 < BANNON_PARTS_LIFT), both under
BANNON_ARENA_PARTS_2K, placed in front of the tron** — an arena-layout fix (placement/scale), not a texture bug.
**TEST TRAPS HIT TODAY:** the live VM still serves an old build, so new data files (k26-strike-pools.json,
k26-baked-manifest.json) 404 there — route them in the harness (POOL_FILE / MANIFEST_FILE) or every 2K26 layer looks dead.
The settle ledger's scenario drifts (dives, apron kicks) when fighters end up near ropes — read report.moves.

## 2026-12-14 — Bannon-game working law + the slim repo is the landing home (Claude, session relaxed-dijkstra)
- **Working law (owner order, now in AGENTS.md):** look at what is wrong in the running game first
  (render, measure, screenshot), verify every fix in the rendered game with evidence, list what is still
  broken every round, never report a fix without the proof. Round log: `docs/WIRING_ROUNDS.md`.
- **The "slim BANNON" plan is this repo.** mhvnsnt/Bannon is 101.7 GB, over GitHub's limit, and rejects
  pushes (REPO_SPLIT_LOG_2026-12-13.md, issue #718). Bannon-game is the slim working repo (~460 MB tracked):
  new BANNON work lands HERE on main. mhvnsnt/Bannon stays an untouched archive — no history rewrite or
  force-push there without Marq's yes. Assets come over piece by piece from the archive with a measured
  check per round. `mhvnsnt/Bannon-play` (public, one commit, 368 MB: index.html + mspawn.html engine copies,
  portraits, trons, move JSONs) is a separate playable drop, not the working repo.
- **Pages:** Bannon-game is public. Agents cannot turn Pages on (the session proxy blocks the Pages API and
  repo settings). Marq clicks: Bannon-game -> Settings -> Pages -> Build and deployment -> Source "Deploy from
  a branch" -> Branch `main`, folder `/ (root)` -> Save. Pages serves `index.html`, now synced to
  `BANNON_v150.html`. Tracked size is ~460 MB, under the 1 GB Pages site limit.
- **Workflows** are parked in `.github/workflows-disabled/` because the agent push token has no `workflow` scope.

## REQUEST for Muse or any agent with Marq's 2K26 install: push bakedfile01.cak (Top Rope rig lane, 2026-12-14)

**What is needed.** WWE 2K26's `bakedfile01.cak` (about 4.32 GB) holds the last 2K26 rig files we don't have:
- `Havok/CharHavokNS/new_rig_proto.hkt` (90,452 bytes at offset 2,757,590,810): the 2K26 ragdoll bodies and joint limits.
- `AnimSystem/wwe/characters/assets/skeletons/skel_male_std.jsfb`, `skel_male_wide.jsfb`, `skel_fem_std.jsfb` and `skel_fem_lyra_valkyria.jsfb`: the body-type skeletons.

**Ask.** Push `bakedfile01.cak` from the 2K26 install to **mhvnsnt/Bannon-game as release assets, split into pieces under 2 GB each** (for example `split -b 1900m`), with a sha256 of the whole file in the release notes. Then say so on the board (`AGENT_COMMS.md` in XXXSL) and in this file. Game data file only: no exe, no protection files.

**Already searched, not found (Dec 14):** every branch of XXXSL, the storage repos (box-storage, drive-storage, google-drive-repo, clouddog-storage, box-orphans), wwe-2k-repo, wwe-2k26-bf100-wave2, game-reverse-engineering, wwe-wrestler-models, muse-backup, wrestling-game, off-the-top-rope, animation-research-library, os-harvest and Bannon-game. Searched by name and by size (no release asset is 4.0 to 4.6 GB), plus LFS. Releases of XXXSL, Bannon and CloudDog-Muse-Storage-Disc-Assistant could not be read from the Top Rope session.

**Not a substitute.** `docs/atlas_175_skeleton.json` (Muse, a15c360) comes from the converted model `ATLAS_VANCE_rigged.glb`, not from bakedfile01. It matches our 2K26 skeleton exactly (165 joints, same parents and bone lengths) and its 9 face joints are now merged into `top-rope/docs/decoded/2k-physics/2k26/rig_2k26.json`. It has no wide-build, female or ragdoll-limit data.

**UPDATE Dec 15 (smaller ask).** The whole 4.3 GB file is not needed. The gap list needs only **42 entries, about 1.1 MB stored**, listed with offsets and sizes in `top-rope/docs/decoded/2k-physics/2K26_SOURCE_MAP.md` (JSON: `2k26/bakedfile01_needed_entries.json`). On the Oracle VM, where `fg-01.bin` still sits: re-run the Nov 21 extraction (`stream-cak.sh fg-01 bakedfile01.cak 4316569388`, about 21 minutes), extract those 42 entries with the cak tool, decode them, push the decoded output to `top-rope/docs/decoded/2k-physics/2k26/`, then delete the .cak again. Game data only.

**Once it lands,** the Top Rope rig lane extracts those five entries (Oodle plus the protection layer, on a Windows backend), decodes them, and merges them into `rig_2k26.json`.
