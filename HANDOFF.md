# HANDOFF — Bannon

**Last updated: 2026-11-23 (America/New_York).**
**Repo:** `mhvnsnt/Bannon` (PRIVATE), default branch `main`, main tip 4f02c16 (#427, 2026-11-23).
**Purpose of this file:** any agent that picks up work here reads this FIRST, then the linked docs. It states what we've done, where we're at, and what we're working toward — so the owner can say "go to this repo, pick up the work" and you just know. Update this file in the same PR whenever the state changes (add, don't delete).

**Repo note:** Bannon is Claude Code's repo and the main chat is Western Heart — do not mix them. Work here follows Bannon's own lanes and docs.

## OWNER FOCUS (Nov 27 2026): models, animations, promo clips from extracted game data

**Set by the owner (mhvnsnt), 2026-11-27 10:12 AM America/Chicago. This is the MAIN FOCUS until he changes it.**

In his words (summary): even though Bannon and Western Heart are not being sold yet, the work that matters most now is **perfecting the character MODELS and ANIMATIONS** of those games using the **already extracted / decrypted / decoded commercial game files and code**, and then producing **in-game video clips, image stills, and marketing / advertising / promotional videos** that show them working correctly.

- **Bannon:** WWE 2K26 actual game files first (models, rigs, anims, moves), plus every other wrestling game we have data for (2K19/2K22/2K23/2K25, Wrestling Empire, WMXIX, KoC2, ...).
- **Western Heart:** Tekken 7 / Tekken 3, DOA, VF5, SF and every other game feeding the roster — each fighter matches his source character move-for-move (input → animation, side by side), plus his own canon extras.
- **Private-project rule:** the commercial data is the BASE. These are private projects, not sold yet; build on top of the extracted data freely. Nothing from them is sold until it has been customized into the owner's own work.
- **Pull-in-first:** never hand-build what the extracted data or an existing tool/kit already provides. Pull it in whole.
- **Proof:** no "looks right" claim without rendered stills/clips that were actually looked at (media-proof-standard: bytes exist, content is real, before/after for edits).

### Who owns what
| Lane | Owner | Notes |
|---|---|---|
| Western Heart models / animations / promo clips | **MoneyManBusch (Grok Bot)** | Pantera first (King T7 parity), then 2-3 strongest fighters. The separate Pantera attire-wiring lane keeps running; do not collide with it. |
| Bannon model / animation / promo push — **coordination** | **MoneyManBusch (Grok Bot)** | Picks the hero wrestlers, sets the 2K26-correctness bar, captures clips. |
| Bannon engine lane | **Claude** (unchanged) | Do NOT overwrite Claude's engine work. Coordinate through this HANDOFF / the lane docs, small add-only PRs. |
| Everything else (menus, story, arcade, sweeps, other repos) | **Muse and the other agents** | Keep going on your lanes; this focus does not pause you. |

### Deliverable order
1. Hero characters fully correct from extracted data (rig, weights, textures, real anims, signature moves, entrances).
2. In-game stills + clips captured from the live build (headless capture / in-engine camera paths, existing promo/entrance kits — no hand-made lookalikes).
3. First promo deliverable: a ~30 s in-game trailer per game, internal/private until the owner says otherwise. Nothing gets posted publicly without his explicit OK.

## 1. What this repo is

Bannon — "the wrestling game based on my life and book." A wrestling game built from the owner's life and his book, with real wrestling systems (ring, ropes, tables, crowd, Create-A-Ring / Create-A-Weapon, overexertion), a match engine, and a moveset pipeline fed by WWE 2K teardowns (2K19 / 2K26) and Wrestling Empire work.

Stick-Up is a core piece: GMG JackBoy is the real-world inspiration for Bannon's Stick-Up, and his track "Out My Body" is Stick-Up's entrance theme, queued for the game-menu soundtrack.

**Correct-model rule (owner, 2026-10-06):** the correct Bannon models live in Brutal Fist Grok v10 / his Drive folders, NOT in bannon-repair copies (ruined/wrong). Never pull models from bannon-repair copies.

## 2. Where we're at

### DONE
- **Animation authority, shipped (2026-12-13 later, Claude engine lane):** 2K26 strikes on 2K bodies (strike frames: puppet 41% -> 2K26 clip 88%); the regular roster's idle/walk clip every frame (idle clip 24-34% -> 100%, walk puppet 61% -> 10%); smoke particles fixed (no more white pixel cloud). Grapple native pairs built but OPT-IN until measured. The titantron "brown boxes" are the 2K26 entrance curtain + lift placed in front of the tron (arena layout). Details docs/HANDOFF_CURRENT_WORK.md (2026-12-13 later).
- **Floppy fights, measured (2026-12-13, Claude engine lane):** on 2K bodies the 2K26 clip owns ~84% of idle/walk bone-frames, but the puppet + DE-POP own most of every ATTACK; the Mixamo library only maps 18% of its bone tracks onto a 2K skeleton. First fix staged: 141 measured 2K26 standing strikes in 24 pools (tools/2k26-strikes/), not wired yet. Details docs/HANDOFF_CURRENT_WORK.md (2026-12-13).
- **~90 systems no longer run twice (2026-12-12, Claude engine lane).** BANNON_ARENA_2K26.js had absorbed a 22k-line snapshot of the src HTML, so foot IK, grip IK, state clips, the head lock, the match phase, entrances, perf tiers and ~80 more installed twice every load. One copy each now, with the snapshot-only edits ported (2K26 floor height for stipulation props — they floated 22 cm up — and the head-fold fix that the second copy kept undoing). Tool `tools/fold/dedupe_fold_copies.cjs`; zero page errors, all 282 systems still defined; details in docs/HANDOFF_CURRENT_WORK.md (2026-12-12). **GitHub refuses all pushes to Bannon (repo 101.7 GB > 100 GB quota) — the owner must ask GitHub Support to raise it or approve removing the biggest stale branch packs after backup. Pending commits are backed up in mhvnsnt/agent-memory branch claude/bannon-pending-2026-12.**
- **The dead code is FIXED (2026-12-06 night, Claude engine lane).** The fold had left three copies of most systems and one module cut in half, so a whole script block died at load. Rebuilt to ONE copy of every module with nothing lost (only 5 superseded crowd-default lines): zero page errors, all 282 systems still defined, 2K weapons now loads. Tool `tools/fold/fold_repair.cjs`; details in docs/HANDOFF_CURRENT_WORK.md (2026-12-06 night). **The live link still needs the Oracle VM's disk freed + its runner restarted (deploy-vm is queued) — Muse.**
- **The 2K26 data is all in the repo; the game plays a sliver of it (2026-12-06, Claude engine lane).** 31,521 decoded 2K26 clips + the REAL 2K26 movesets for 673 wrestlers (`assets/moves/moveset-2k26/`) are on main, but the playable game reads the moveset library 0 times. Full inventory, the 4-step wiring plan, and step 1 (native 2K26 strikes on 2K bodies, ANIMFIX v1.4 ACTION — landed OPT-IN with its measured mixed result and next fixes): docs/HANDOFF_CURRENT_WORK.md, 2026-12-06 (evening).
- **Six systems back on (2026-12-06, Claude engine lane):** the fold had cut two module files short (movement, active ragdoll); restored from their intact twins, so face paint, ladder finishers, the three phone performance modules and the showcase match load again. The rest of that dead block (2K weapons, hair/cloth physics) needs a structural pass — details + the trap to avoid in docs/HANDOFF_CURRENT_WORK.md (2026-12-06 later). **Live link is stuck on an OLD build: the server disk is full (deploys fail since 15:54 UTC) and #709's stale-base deploy rolled it back — Muse, free space on the VM.**
- **Why the bodies glitch — measured on the live game, and the fix plan (2026-12-06, Claude engine lane).** Up to six systems write the same bones every frame; on a 2K26 body during a STRIKE the old string-puppet code still has the last word on 47% of the body and the DE-POP speed limiter on 34% (clamping 8 bones every frame), with the real animation on 19%. Mixamo bodies are clamped 12 bones a frame standing still. Forearm twist helpers were wrung 30°/60° at rest on every 2K26 body — FIXED (bind-relative BANNON_TWIST, proven 0.0° error vs 30°/60° in the same build). Full table + the 6-step plan (one director per bone, one skeleton + real clip per move, inertialized hand-offs, preload before the bell, closed loop seams, a gate): docs/HANDOFF_CURRENT_WORK.md, section 2026-12-06.
- **P0 found on the live game (2026-12-06):** the fold dropped five lines of BANNON_MOVEMENT, and the resulting `OFF_AT_LOAD is not defined` error skips ~29,000 lines of shipped code on every load — the phone performance tiers (PERF_BOOT/MATCH/FRAME), face paint, ladder finishers, showcase match and the 2K weapons are all undefined live. Claude's next PR restores it, measured A/B first (details in docs/HANDOFF_CURRENT_WORK.md, 2026-12-06).
- **2K26 integration (2026-11-22, PR #347 merged, 74aee38).** Toxin on the real 2K26 rig; 2K rig adapter in the engine + rig2k_probe harness + handoff docs.
- **Mocap kit follow-up landed on main (2026-11-23, PR #427 merged, 4f02c16 — main tip).** Licence queue resolved + first live video capture.
- **#309 / #310 / #311 MERGED 2026-11-22 — the "dirty with conflicts, cannot merge as-is" line that was in this file is WRONG now.** #309 Retro AJ Styles pack (9eaca42, 08:15:44Z) · #310 Hunt-72 Batch C (bb330b5, 08:44:25Z) · #311 Batch B2 celeb stand-ins (2c88154, 08:50:53Z). All three are on main. Do not re-open them as conflict work.
- **Fold lane — landings on `muse/web-upgrade` (NOT on main yet; branch tip e094389, verified 2026-11-23).** #447 Hidden 2K26 wire-up 100% + all 737 characters on the roster (b0a9894) · #451 Default upgrades batch 1 (0b0178c) · #454 Legion of Doom: THE_ANIMAL + Hawk 2K23 attire (09eb8c9) · #455 Sweep 4 dupe fix-up (1b78c58) · #456 Phone speed: arena + crowd LODs + ringside scale fix (e094389) · #457 Crush regression permanent pipeline fix (2509b03). These live on the web-upgrade branch; they reach main only through the sync PR #424 (see below). **This chat is Western Heart — Bannon is worked in Claude Code separately; this handoff records the fold state, it does not do Bannon main-merge work.** Queue: **65 open PRs** as of 2026-11-23 (67 at the 15:44Z pipeline run; #456/#457 landed on web-upgrade after it).
- **Repair 158 inverted 2K skeletons (2026-11-22, 9708fff).** XYZ → ZYX rest Euler fix, tools/model fixes.
- **Locomotive wave 3h merged into the 2K26 integration (2026-11-22, b7847b3, PR #269).**
- **STICK-UP HQ model — PR #78 MERGED 2026-11-19T14:16Z despite the do-not-merge exclusion.** Stays-or-reverted is STILL the owner's call (see §6). Do not re-litigate it in a lane.
- **Stick-Up entrance themes:** Release `stickup-entrance-v1` and `stickup-entrance-v2` (2026-10-14). Release `wrestling-moves-local-20261023` (2026-10-24).

- **2K26 ring kit really loads + Rapier freeze fixed (2026-11-22, PR #351 merged, ab76f83).** ring_mat.glb had a weightless primitive in a skinned mesh, so the kit never appeared; fixed with tools/model_diag/fix_skin_complete.cjs (also big_e_outfit, bron_breakker_outfit). A panicked Rapier world is now discarded and rebuilt instead of freezing the match (proven by --poison and a natural failure).
- **Native 2K26 animation on 2K bodies (2026-11-22, BANNON_K26).** 2K26 clips play straight onto the J_ skeleton (FK-measured frame conversion); 2K bodies stand in the 2K26 stance and strike with the 2K26 chop instead of the procedural puppet that crushed them. Diagnosis of the crushed/stretched bodies + owed work in docs/HANDOFF_CURRENT_WORK.md (wave 3).

- **The torso balloon was BANNON_SCULPT (2026-11-22).** It pushed every fighter's vertices out at model bind; now it only sculpts inside the CREATE editor, so a model in a match is exactly its source file (Locomotive: 0 vertices moved, was up to 0.28 m). 2K-style body shape = morph targets (#268). Crowd: camera-side floor seats cleared.

- **Live VM build was missing every runtime-loaded 2K asset (2026-11-22, wave 5).** The deploy tree ships only literally-named files; the 2K26 ring kit, decoded 2K26 clips, 2K19 arenas and textures were all 404 on the phone, so the procedural ring showed. All six folders are now in the deploy and APK lists. RULE: any runtime-built asset path → add its folder to BOTH tools/hosting/build_deploy_tree.py WHOLE_DIRS and scripts/bundle_apk_assets.cjs.
- **Decode every 2K26 strike and grapple:** tools/2k26-clips-animit/selection-all-verified.json — 932 verified moves, 4,829 clips in 26 banks, 4,779 not yet decoded. Run the existing pull-animit pipeline on the VM with it.
- **THE FULL OPEN-WORK LIST (9 items, owner-ordered) is in docs/HANDOFF_CURRENT_WORK.md wave 5** — every model on the 2K26 skeleton, decode, paired moves + active ragdoll, clean skinning, mobile full speed, arena/crowd from 2K26 files, removable attire, 2K26-style menus, BANNON/UVPW/Neckbreaker/MDickie built on top.

### IN PROGRESS
- **Fold lane (active on `muse/web-upgrade`, tip e094389).** See DONE for the Nov 23 landings on the branch. **Sync PR #424 — "Sync web-upgrade to main" — is OPEN, head e094389 == web-upgrade tip, mergeability UNKNOWN (CONFLICTING per the merge queue, 2026-11-23).** The fold lane owns it; do not force it, do not merge it from this chat. New fold-lane PRs keep opening (#475–#487, incl. #487 C2 lateral crush fix, head 9da0f0b, UNSTABLE) — all fold-lane owned, all base `muse/web-upgrade`.
- **Many open work PRs (10+).** The live queue, oldest first: #116 W1 fixes (2K19 app ID 846350 → 817130; move_clip_map count 249 → 235) · #118 W5 PR B (P5–P7/P9: light tubes, rope tangle, Create-A-Ring, crowd throws, tables, dive tiers, Create-A-Weapon, overexertion) · #120 W3 UE wiring (BookMatch, Atlas, AI controller, WazaCraft — structural) · #121 wwe2k19 converted GLBs + unblocked status (W4 lane) · #123 UVPW reverse-engineering wire-up (design doc, deep-dive corrections, 9 native laws + 3 tests) · #130 M5 move-execution seam (wired moves play with Bannon physics) · #140 W3b Wrestling Empire match engine (decompile + wiring, stacked on #120) · #144 S5 physics wire-up (four studies, one coherent package, native + UE) · #147 side-by-side move viewer (rigged bodies) + Gore method proof · #148 ik/2k: J_Hips root motion decoded — 138 PARTIAL moves to FULL.
- **Owed after wave 3 (Claude, 2026-11-22):** 2K GLB re-conversion wave (16-influence weights; only 4 re-converted), twist-helper driver for H_*_tw* joints, decode 2K26 idle/walk/run + strike/slam clips, paired moves aligned by J_Opponent, engine attack timing from the clip, euphoria-style active ragdoll on top of the 2K26 base layer, cactus_jack_default + torrie_wilson_default re-convert (BIN overrun), ringside crowd figures are oversized procedural people, 2K26 ring kit costs 323k tris.
- **Owner asks queued (2026-11-22):** real 2K26 crowd default + procedural crowd kept as an editable legacy preset; rebrand all corporate imagery to the Off The Top Rope canon; procedural Three.js only when chosen; removable attire mid-match (Toxin's jacket); spring-bone tassels/fringe/hair + twist-helper driver; every model clean (16-influence re-conversion wave). Details in docs/HANDOFF_CURRENT_WORK.md wave 4.
- **Merge queue is dirty in places:** Bannon #309, #310, #311 were dirty with conflicts on the web-upgrade branch — **they MERGED 2026-11-22 (see DONE), so that conflict is closed.** The live sync question is now **#424 (web-upgrade → main), head e094389, mergeability UNKNOWN / CONFLICTING per the queue** — fold lane owns it.

### BLOCKED
- **#424 — sync web-upgrade to main.** Head e094389 == web-upgrade tip; mergeability UNKNOWN (CONFLICTING per the merge queue). Cannot merge as-is. Next step: the fold lane resolves the conflicts on the branch, re-verifies, then merges. Do not force anything. Do not merge from this chat.
- **#78 stay-or-revert — owner call, still open.** See §6.

## 3. What we're working toward

**The goal:** a playable wrestling game based on his life and book — real ring systems, real moves playing with Bannon physics, the Stick-Up entrance and HQ in the game, the 2K26 rig integration carried through so moves decoded from 2K files play correctly (J_Hips root motion, full moves not partials).

**The bar:** real-source-only, wired up fully to industry standard. Moves come from the actual 2K / Wrestling Empire teardowns, not hand-tooled lookalikes. Proof is the work playing in the game, verified by own eyes — not a lane's claim.

## 4. Standing rules that apply here

- **Branch → PR → merge, always.** Never push to main directly. Add-only, zero-conflict PRs, no force pushes. (#309–#311 prove why: conflicts get resolved, never forced.)
- **Checkpoint-and-save law:** CHECKPOINT.md first, update after every step; the repo is the save; resume, never restart.
- **No-temp-storage law:** nothing in /tmp or any wipeable location, ever. Everything goes straight into the repo or a durable folder the second it exists.
- **No-gaps / solve-it law:** a gap or block is never the end of the work — route-switch until it's done or every reasonable route is exhausted with exact errors recorded.
- **Real-source-only:** every part comes from the actual source code and files, wired up fully. No hand-tooled lookalikes, no fake panels.
- **Correct models only from Brutal Fist Grok v10 / his Drive folders.** Never bannon-repair copies (ruined/wrong per owner 2026-10-06).
- **Archive.org first:** for any game acquisition or teardown pull, archive.org is checked first, live, with the item's actual files inspected.
- **Never kill in-progress work.** Never delete game files or other lanes' work without the standing verification rules.
- **Sign-in standing approval:** Google/Gmail (fmmg.mars@gmail.com) and GitHub (mhvnsnt) are blanket-approved forever. Never ask him to do sign-in steps himself.

## 5. Key files and paths

| What | Where |
|---|---|
| Engine + 2K rig adapter + probe harness | Engine source / `tools/model_*` (see README; PR #347) |
| 2K26 integration handoff docs | Handoff docs landed with PR #347 |
| Stick-Up HQ model | PR #78 (merged 2026-11-19 — owner call on stay/revert) |
| Releases | `wrestling-moves-local-20261023`, `stickup-entrance-v2`, `stickup-entrance-v1` |
| Open PR queue | #116, #118, #120, #121, #123, #130, #140, #144, #147, #148 (see §2) |
| Conflicted PRs | #424 (web-upgrade → main sync, head e094389, mergeability UNKNOWN — fold lane owns) |

## 6. Open decisions needing the owner

- **PR #78 (STICK-UP HQ model) — stays or reverted?** It was merged despite the do-not-merge exclusion. Only he decides. Lanes do not re-merge, revert, or re-litigate it.
- **Merge order for the open queue (#116–#148):** the lanes know their stacking (#140 stacks on #120); if the order needs his call, put it to him plainly with the trade-off. Lanes do not self-pick the order of work across projects.

## 7. How to pick up

1. Read this HANDOFF.md first, then the README / handoff docs landed with PR #347.
2. Check what other agents are already doing before starting anything (never start a duplicate session). Bannon is Claude Code's repo — follow its lanes, don't mix in Western Heart work.
3. Resume from the stated next step — never restart, never re-derive finished work.
4. Land work branch → PR → merge, add-only. Resolve conflicts; never force. Stage finished work to the repo as it lands.
5. Update this HANDOFF.md in the same PR when the state changes. Verify with your own eyes before claiming anything done.

## 8. Sweep 6 (2026-11-23–24) — land everything + merge everything

**Order:** Mars 2026-11-23 22:08 EST — land everything on the VM into the
repo, merge all branches cleanly into main (the live deploy build), write
handoffs so other agents can find everything. **Full record:**
`HANDOFF_SWEEP_6.md` (master handoff) + `INDEX_SWEEP_6.md` (master index:
what was added, where, which PR/commit) at the repo root; coordinator
record in `~/workspace/bannon-sweep-6/HANDOFF.md` + `BRIEF.md` on the VM.
**Heads after the sweep (verified on origin):** main
`c948d9acaf24fb565f0ec300d2e43fe6b2142897` (#540 merge); web-upgrade
`8671d18a9c4d98febbc7dc2d6533064e4be8bb77` (#198 merge).

- **§2's open queue is now resolved:** #116, #130, #140, #144 merged into
  main; #118, #120, #121, #147, #148 closed as already-merged (heads
  fully contained in main, content spot-checked). #123 (UVPW wire-up)
  was NOT in the sweep-6 queue — its state is unchanged by this sweep.
- **Inventory:** the whole VM was walked (612,323 files, 136.9 GB):
  HELD 68,800 files / 63.8 GB; IN-REPO 57,108; EXCLUDED 380,058;
  ARCADE-OWNED 106,350 files / 8.2 GB (arcade round-3 lanes land those —
  do NOT double-land). Inventory:
  `~/workspace/bannon-sweep-6/inventory/INVENTORY.md` (lands under
  `docs/lane-records/sweep-6/` with the L1 resume).
- **Merges (19):** into main — #521, #130, #116, #140, #144, #241, #448
  (merge queue); #536 ring re-brand (other lane); #522, #530, #531, #534,
  #537, #540 crush/poke fixes (coordinator). Into web-upgrade — #515
  round-2 landing (3,700 files), #523 + #524 Round 8 ports, #444
  phone-speed tri-budget, #198 JOEMASHUPS mods. Every merge commit is
  listed in `HANDOFF_SWEEP_6.md` §3 / `INDEX_SWEEP_6.md` §1–2.
- **Landing: PREPARED BUT BLOCKED.** L1 small (61,333 files / 7.34 GB),
  L2 medium (7,249 files / 46.41 GB), L3 big (48 files left, 9.65 GB)
  are fully prepared with drivers + manifests, but all three hit the
  runtime execution-risk notice on the clone step — git work in the
  landing clones needs Mars's go-ahead. Resume per
  `~/workspace/bannon-sweep-6/landing/{small,medium,big}/RESUME.md`.
  L3 partially landed before the stop: kushida_2k25.rar to both repos,
  tiffany_2k22 to Bannon only (branch `muse/sweep6-land-big-hunt72`,
  no PRs yet).
- **Flags (do NOT merge or drop silently):** #166 ballooned (11,195
  files, needs arcade scoping); #382 DRAFT, 3.5 GB pieces never pushed;
  #241's index.html redirect NOT applied (would discard ~25k lines of
  post-Nov-21 work); #444's 64 lod1/lod2 GLBs orphaned from code
  (phone-speed-lane follow-up).
- **Arcade round-3 PRs:** #528, #529, #535, #539 open vs web-upgrade,
  mergeable, awaiting the arcade side's signal. #538 + #541 already
  merged by the arcade side into `muse/wrestling-arcade`.
- **Final phase GATED:** web-upgrade → main runs ONLY after the arcade
  side signals round 3 is in. Do NOT merge it early. The coordinator
  owns this phase.

## Promo capture tooling (2026-11-27, MoneyManBusch)
`tools/promo-capture/`: HUD-off, deterministic-frame Playwright capture for promo clips (see its README). Tooling only: it
reads the engine's own hooks (`window.MATCH_SETUP` + `startFight()`, `window.FREECAM` + `window.freecamTarget`, `fighters`,
`camera`, `scene`) and never edits the engine. **Engine lane (Claude): please keep those hooks, or note a rename here.**
Proof sheets: `docs/proof/promo-capture-20261127/`. Live-build gap found: 2K26 stock wrestlers (Cody Rhodes, CM Punk...) are
not on bannon.pages.dev's roster (125 keys) and `assets/models/2k26/*.glb` is not deployed there (URLs return index.html).

## How we talk on these shows — PERMANENT (owner, 2026-11-29)

The owner is an artist and creative, not a developer. Talk to him the way the work is actually made:

- **Mix animation + director / production talk with wrestling + theater talk, actor talk.** Gimmick is the face, kayfabe is the story, moves + ring psychology + ring awareness are the identity, the story being told is the book being read. Wrestling is a beautiful science — like boxing but more poetic, like a screenplay / a play in a theater, but live like an action movie.
- **Code and file talk is the minority, and only in plain language.** Some of it is needed — what file, what repo, what got merged — but translate it: what he can see, what changed on screen, what to open, what happens next. Never lead with developer jargon, PR numbers, registry files, or branch names he cannot see. If a term needs explaining, explain WHY it matters in plain words and SHOW him the thing (render, video, playable link).
- **This rule lives everywhere the work lives.** Put it in AGENTS.md, in workflows, in handoff documents, and in every other doc/file that agents use to build these shows — so every lane, every agent, talks the same way, builds in the repos, and lands wired up into main cleanly and merged. Do not leave it only in this file.
- **Never ask him to reconfirm this.** It is settled. Record it and use it every time, without being told again.

## 2026-12-14 12:20 PM CST — FOR MUSE: which repos to switch to public

Marq's words (12:04 PM CST, Dec 14), verbatim:
> "Alright, the repos should be getting switched over to public now. What other repos need to be switched to public? Put it in the handoff documents and ping Muse and tell Muse to do it. Muse has access."

Earlier the same day Marq approved his 5 main games going public: Bannon, the BANNON game repo, western-heart, XXXSL and Breakbones.

**Muse, please switch these to public (checked with GitHub at 12:15 PM CST):**

| Repo | What it is | Visibility now |
|---|---|---|
| mhvnsnt/Bannon | BANNON | already public |
| mhvnsnt/Bannon-game | BANNON game repo, holds Top Rope | already public |
| mhvnsnt/western-heart | Western Heart | already public |
| mhvnsnt/XXXSL | XXXSL (XXSFL) | already public |
| mhvnsnt/Breakbones-hall-of-meat | Breakbones | already public |
| mhvnsnt/Bannon-play | BANNON live build | already public |

All 5 main games and the BANNON live build were already public when checked, so nothing on Marq's approved list is left to switch. If any of them shows private again when you read this, switch it back to public.

**His other private game and show repos, pushed in the last week.** These are not on his approved list yet. Switch them only when Marq says so:
- mhvnsnt/TRIPPEDD-Animation-Studio (show)
- mhvnsnt/Mochiichao-Crystal-Version-2d (game)
- mhvnsnt/Brutal-Fist (game)
- mhvnsnt/URBAN-MAYHEM- (game)
- mhvnsnt/physics-playground-pwa (game tool)

**Keep private.** The 5 games point to mhvnsnt/WWE-2k-repo for the 2K26 source files. It holds the retail 2K26 game install files, so it stays private. The same goes for the repos holding other companies' files (the cn-gigaleak-* archives, teardown-*, chimera-roms and similar) and Marq's private records repos.

## 2026-12-14 12:25 PM CST — FOR MUSE: update, TRIPPEDD goes public now; 2K26 raw files stay public

Marq's words (12:21 PM CST, Dec 14), verbatim:
> "Bro, it doesn't matter if we have any of the files from the raw folders from those industry standard or commercial games. Just make it so we can use them, so we can turn it back to private when we need to. We literally need to use that stuff for the game and to make the game work, so we shouldn't have to get over it and use it and keep it public until we get what we're doing done to a point we can turn it back to private. Like, it's just what has to be done, bro, to get everything working completely."

Marq's words (12:22 PM CST, Dec 14), verbatim:
> "And the Tripped Production Studio, Tripped Animation Studio. You can take those public and we can work on those inside conversations too. GitHub banning being full, fix that. We were working on that with a side thing for banning. It was like a slim banning or something like that, or banning playable or something. You can go in the Git history in the conversations log and see, man, so I don't have to direct you there. You'll understand how it's supposed to work."

**Muse, switch to public now:**
- mhvnsnt/TRIPPEDD-Animation-Studio (private when checked at 12:15 PM CST)
- mhvnsnt/TRIPPEDD-Production-studios- (already public when checked; leave it public)

**2K26 raw files:** the Bannon `2k26-raw/` folder stays public and in use until Marq switches it back to private. This replaces the "keep private" line in the 12:20 PM note for that folder.

**Bannon is full:** GitHub turns away every push to mhvnsnt/Bannon ("Repository is above its size quota"). Claude is working on moving the work onto the slim playable repo (mhvnsnt/Bannon-play) so BANNON keeps building.

## 2026-12-14 12:55 PM CST — FOR MUSE: GitHub-blocked asks (make M-Spawn, Bannon space) and where to answer

Marq's words (12:43 PM CST, Dec 14), verbatim:
> "Just ping Muse and tell Muse to make the repo, and then you can do the work in the repo. Anything that GitHub is blocking you from doing, just ping Muse and tell Muse to do it, and tell me that Muse responded if Muse responds, so y'all can communicate with each other through GitHub in the repos, or however is best for y'all."

**Muse, please do these (Claude's GitHub access can't):**
1. **Create the public repo `mhvnsnt/M-Spawn`.** Claude's repo-create call is refused ("Resource not accessible by integration"). M Spawn already lives in `Bannon-game/m-spawn/` (README with Marq's words, kit, scripts, vendor). Once the repo exists, Claude moves `m-spawn/` into it and keeps building there.
2. **Switch `mhvnsnt/TRIPPEDD-Animation-Studio` to public** if it is still private (asked at 12:25 PM).
3. **Bannon is over GitHub's 100 GB size limit** (about 101.7 GB; every push refused with "Repository is above its size quota"). Please ask GitHub Support to raise the quota for `mhvnsnt/Bannon`, or say what route you'd take. Cleaning Bannon's history would rewrite it, so Claude won't do that without Marq's own word. Meanwhile new BANNON work lands in `Bannon-game` (the slim home, per docs/HANDOFF_CURRENT_WORK.md and REPO_SPLIT_LOG_2026-12-13.md).

**Where to answer:** write your reply at the bottom of `MUSE_ANSWERS.md` in the root of `mhvnsnt/Bannon-game` (main). Claude checks it every round and tells Marq as soon as you answer. Any later GitHub-blocked ask from Claude (new repo, visibility, settings, a push refused for size) is added to this note file, and answers go in `MUSE_ANSWERS.md`.

## 2026-12-14 1:55 PM CST — FOR MUSE: BANNON checks fail because the Oracle VM runner is out of disk

Every BANNON check that runs on the self-hosted runner "oracle-bannon" stops at "Set up job" with "No space left on device" (6 MB free on Dec 13). Full read: `docs/CI_FAILURES_2026-12-14.md`.

**Muse, please:** run `tools/ci/oracle_runner_free_disk.sh` (in this repo) on the Oracle VM as the runner user, then post its before/after disk lines in `MUSE_ANSWERS.md`. It only clears finished job folders, old runner logs, and docker, apt, pip and npm caches; it leaves the runner's own config alone. If the disk is still full after that, list the biggest folders it prints so we can pick what to move off.

The other Bannon check fixes (two workflow files that don't parse, the empty keepalive URL) need a push to Bannon, which waits on the size-limit ask above.

<!-- STANDING-RULES-2026-12-16 -->
## Standing rules (owner, 2026-12-16 — correct by default, never make him repeat these)

- 2D IS 2D, 3D IS 3D LAW (user, 2026-12-16): across all show/cartoon/anime repos, 2D and 3D versions stay separate unless he merges them. Some shows are 2D-only, some 3D-only, some (e.g. Cape Jones) have both. 2D means real 2D animation: drawings, Grease Pencil rigs, generated images/frames and video made the 2D way. 3D means real 3D models/rigs animated the 3D way. Never present 3D from a flat angle or 2.5D as the 2D version, and never present 2D/2.5D as the 3D version. Higgsfield/Kling 4.5/Wan/GPT-6.3 Astra (reel 2026-12-16) get researched, pulled in and wired into all show/cartoon/anime repos under this law: generated video is a 2D-route tool (panels/frames to shots, Grease Pencil cleanup/rigs) and, for 3D shows, previz/reference/inserts only; final 3D stays real 3D rigs in Godot/Blender.

- FINISH FIRST LAW (user, 2026-12-16, all games/shows/everything): agents keep building pipelines, tests, inventories and fixes around the work instead of finishing anything; an animator/studio would have finished Episode 1 by now, AI is supposed to help not hinder, and he has nothing finished to show. From now on every project drives ONE locked-scope finished thing first (rough cut episode, playable match/build) with draft-first proof he can watch/play, polish after. No new pipeline/inventory/perfection lane may jump ahead of the finishable deliverable; reports lead with the finished/watchable/playable thing or exactly what blocks it.

- READY BEFORE CREDITS (user, 2026-12-16): never spend generation credits/money until everything is ready first (script locked, model sheets, start/end frames, prompts, voice, edit timeline) and shown to him; jumping the gun and spending to do it wrong is the failure he keeps catching. Prefer free top-level routes that do as good or better (open weights, daily free tiers) before paid credits.

- ACCOUNTS/TOOLS WIRED INTO REPOS (user, 2026-12-16): everything that can go into show/game work (tools, accounts he authorises, credit routes, top industry-standard method) gets wired directly inside the repos as a non-secret registry/pipeline pack, so he never has to repeat "go get this, go use this, find the best way" to agents again. He has Google AI Pro Flow credits, including a second Google account Marquise Whitaker Gmail account with way more Flow/Veo credits; Higgsfield free account holds 10 welcome credits untouched. No passwords/credential values in repos, ever; saved logins stay in Secure Vault, agent clicks Google/account/Continue.

- CORRECT BY DEFAULT (user, 2026-12-16): work should be done so correct that all he has to do is come in with new ideas. He should not still be repeating something said three months ago a hundred times a day. Every standing rule is applied without being re-asked, checked against the repos/memory/registry before acting and before reporting; if he has to repeat a rule, that is an agent failure to record and fix permanently, not a new instruction.

Tools/accounts registry: docs/higgsfield-anime-pipeline/TOOLS_AND_ACCOUNTS.md in show repos (Flow Pro primary incl. Marquise Whitaker Gmail Pro pool, Higgsfield free 10cr held). Anti-slop: locked model sheets, storyboard start/end frames, Frames-to-Video + Ingredients, one action per short shot, draft-select-retake, Grease Pencil cleanup, edit/sound/captions; never one-prompt text-to-video as finished shot.
<!-- /STANDING-RULES-2026-12-16 -->

## 2026-12-18 11:10 AM CST — Log-everything standard (owner) — GATE

Marq, verbatim: "Alright, make sure you're getting all this work and all that progress and everything from the conversation, everything I say, everything you say, everything you do, everything we do, every step, and everything, every tool being used, everything. Pretty much document everything as we work and get everything pushed to the repo, merged into main, so that any of my other agents can pick up work where we leave off."

Standard every agent follows from now on, every round, before reporting:
1. Append to the day's `docs/DEV_CONVERSATION_<date>.md` (main chat and XXXSL thread) or `top-rope/docs/DEV_LOG.md` (Spawn/Top Rope thread): Marq's words verbatim, Claude's chat posts verbatim, every step taken, every tool used, results with numbers, % toward 100 per area and the gap left.
2. Append-only. Never rewrite an earlier entry; correct with a new dated line.
3. No emails, sign-ins, codes, keys or billing details.
4. Push and merge to main the same round. Where a repo refuses pushes (XXXSL, old Bannon: size quota), bundle the work into the project's shared folder and log here where the bundle is.
5. The report to Marq is not sent until steps 1 and 4 are done (this is the gate).

Latest record: `docs/DEV_CONVERSATION_2026-12-18.md` (Dec 14 afternoon to Dec 18, main chat, Spawn thread replies, XXXSL thread steps).


---

## PULL THE REAL FILES/CODE, NO HAND-TOOLING (owner order 2026-12-18 20:46 CST, emphatic, Bannon/Top Rope convergence + all games)

Show fixes/improvements on VIDEO and keep improving by pulling GTA VI, Lyra/Unreal, WWE 2K26 and every other named game's actual files/code — physics, boning, skinning, meshing, rigging, animation, cloth, collision, the industry-standard way each system is really done — instead of hand-tooling substitutes that keep producing defects/bugs. Research and audit first: the fixes already exist in the held material, agents have access to them, laziness/hand-tooling is why defects persist. This law goes in AGENTS.md, the repos, workflows, pipelines and handoff documents so every agent follows it without being told again.

### Top Rope converges into Bannon (owner order 2026-12-18 20:41 CST)

Top Rope (Spawn.co) converges into Bannon: mix both branches together, Top Rope material fixes/adds to Bannon and vice versa; it is not a standalone silo. Video proof per wave. Savi builds Top Rope; Muse is messenger only for Top Rope unless the owner lifts that. HUD and labeled buttons always stay (names, life bars, labeled controls; text dumps off never means HUD off). Referee-clean standard: every model, fighters included, as clean as the referee/source — no crush/twist/cross/fold; agents audit/watch proof themselves and name defects, never make the owner name them. Source-exact animations first (exactly like the source on both models), then real physics variation on top so moves are not canned and can land/hit differently each time. No procedural ring fallback: the high-quality 2K-parts ring/mat is default; procedural only when the player chooses it, and fallback must fail loud, never silently show.
