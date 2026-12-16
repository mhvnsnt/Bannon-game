# WORK BOARD — who is working on the web build right now

**Read this file before you touch `BANNON_v150.html`, `BANNON_v150.src.html`, or anything in `src/modules/`.** It exists because in late 2026 two agents worked the two ends of the web build without looking at each other's work and the files drifted into 378 conflict blocks (see AGENTS.md, LOOK-AT-THE-OTHER-END LAW).

## The rules

1. **Look before you start.** Read the Active Claims table below, then read the other end's recent commits: `git log --oneline -10 -- BANNON_v150.html` AND `git log --oneline -10 -- BANNON_v150.src.html src/modules`. If someone is mid-work in your area, do not start a second, conflicting edit — coordinate in your claim line or pick a different area.
2. **Claim before you edit.** Add one row to Active Claims: today's date, your agent/session name, the exact files or module(s), and one plain sentence on what you are doing. One claim per work item.
3. **One end edits, the other end follows in the same commit.** All changes go in through `BANNON_v150.src.html` / `src/modules/*.js`, then `node scripts/build_web.cjs` (AGENTS.md build contract). An emergency direct edit to `BANNON_v150.html` is only finished when the same commit reconciles it back into the source (`node scripts/reconcile_src_dist.cjs`) and `node scripts/build_web.cjs --check` is green.
4. **Close your claim when you stop**, finished or not, and say the build state you left behind (`--check` green/red) in the claim row. A stale claim older than a day with no commits is free for the next agent to take over — note the takeover in the row.

## Active claims

| Date | Agent | Files / area | Doing what | State left behind |
| --- | --- | --- | --- | --- |
| 2026-12-04 | Muse (owner's main session) | Repo process files only: `WORK_BOARD.md`, `.github/workflows/src-dist-sync.yml`, `AGENTS.md` (new law) | Setting up this board, the per-push sync check, and the look-at-the-other-end law after the two-agent drift | Game files untouched by this change |
| 2026-12-04 | Muse (owner's main session) | `BANNON_v150.html` + `BANNON_v150.src.html` + `src/modules` (LOCAL copies only, not yet in this repo) | Keep-everything merge of the drifted ends is built and verified in sync locally; un-weaving pass (untangling two interleaved zones so the merged file runs) is in progress locally | Repo copies still drifted until the owner approves landing the merged files |
| 2026-12-06 | Claude (engine lane) | `tools/attire/BANNON_ATTIRE.js` + its injected copy in `BANNON_v150.src.html` (rebuilt into `BANNON_v150.html`) — BANNON_TWIST only | Twist helpers read the wrist's 90° bind roll as a real twist and wrung every 2K26 forearm 30°/60° at rest; now bind-relative. Plus measuring tools (pose_ledger, twist_truth, twist_rest) | CLOSED same PR. `node scripts/build_web.cjs --check` GREEN (built on main ae5c21e, dist diff = the fix only). Did not touch Muse's 12-04 rows. |
| 2026-12-06 | Claude (engine lane) | `src/modules/BANNON_MOVEMENT.js`, `src/modules/BANNON_ACTIVERAGDOLL.js` (+ rebuilt `BANNON_v150.html`) | Restored both damaged module files byte-for-byte from their intact inline twins (fold cut them short; 0 unique lines lost). Did NOT touch the JOLT fragment / showcase split — documented for the fold owner | CLOSED same PR. `build_web --check` GREEN on main f6e492a. |
| 2026-12-06 | Claude (engine lane) | `tools/retarget/bricks/BANNON_ANIMFIX.js` + its inline copy in `BANNON_v150.src.html` (rebuilt `BANNON_v150.html`), `tools/harness/pose_ledger.cjs` | ANIMFIX v1.4 ACTION: 2K26 strikes play natively on 2K bodies, locked to attackPhase — landed OPT-IN (`window.ANIMFIX_ACTION = true`) with its measured mixed result; BannonBot lane, additive | CLOSED same PR. `build_web --check` GREEN on main bb0736a. |
| 2026-12-06 | Claude (engine lane) | `src/modules/` (20 files: showcase merged, WH_COLLISION head, JOLT tail, PPP_BODY copy B, 18 arena-duplicated files stood down) + rebuilt `BANNON_v150.html`, `tools/fold/fold_repair.cjs` | Fold reconstruction: one copy of every module, nothing lost but 5 superseded lines; zero page errors on the live assets, 282 systems still defined, WEAPONS_2K live | CLOSED same PR. `build_web --check` GREEN on main 9965b79; 401/401 inline script blocks parse. |
| 2026-12-12 | Muse coordinator (boss order: do all of them) | Lane 1: PR #628 clips + PR #631 bricks + HTML injection | Land role-map pair: update #628, rebase #631 onto ANIMFIX v1.4 ACTION (no clobber of #713), gates + proof video + boss eye | Triage done, see docs/LANE_TRIAGE_2026-12-12.md |
| 2026-12-12 | Muse coordinator | Lane 2: suplex grip contact-IK brick after PAIR (after lane 1) | Close grip to 0.15m bar on 4022/080/100/025, proof video | Root cause verified; depends on lane 1 |
| 2026-12-12 | Muse coordinator | Lane 3: 2K26 wiring steps 2-4 (#713 handoff) + PR #715 videos | Follow handoff; #715 pending boss call (repo over quota) | Blocked on boss calls in triage doc |
| 2026-12-14 | Claude (Spawn lane) | `top-rope/` only (Top Rope on Spawn: manifests, docs, rounds sent to Savi) | Feeding BANNON's files into Top Rope by raw link and having Savi wire them; lanes and round queue in `top-rope/docs/LANES.md` | Open. No BANNON web-build files touched |
| 2026-12-16 | Muse (deformation lane) | `BANNON_v150.src.html` + `BANNON_v150.html` + `index.html` (identical DQS brick insertion), `assets/models/BANNON_rigged.glb`, `assets/models/VIPER.glb`, `docs/DEFORMATION_FIX_2026-12-16.md`, `proof/` | Owner verdict: pair animations perfect, bodies crush into crystal triangles. Fixed shattered BANNON normals + unsmoothed weights in GLBs, dual-quaternion skinning brick in engine, before/after proof video same moves | CLOSED same commit. Brick inserted identically in src+dist+index (sync state unchanged from bfda07a; build_web output already differed from committed dist by 24k lines before this lane, not rebuilt). |

## Recently closed

| Date | Agent | What happened |
| --- | --- | --- |
| 2026-11-21 | (session unknown) | Last time the shipped file and the source build agreed: commit 0ffa658797, "Weapons + ladder finishers + physics replacement". Everything after this drifted. |
