# Meshopt fighters proof + recover/stumble tune — 2026-12-18

Base: Bannon-game lane/handcuff-meshopt-dec18 @ 3c2d523. Fighters:
KING_TYRANT vs STAR (meshopt-reskinned 175-joint, PANTERA avoided).
Sibling arm lane 2af8fc9 / endo 6a8ecec not in this base; coordinator
integrates. No arm/crowd/mat/perf edits in this lane.

## Root causes (measured)
1. Long recover = stumble exit maths. registerHit justRocked sets
   poise=18 then enterStumble; poseStumble regenerated poise +8/s and
   exit required poise>32, so every rocked stumble needed 1.75s before
   it could recover standing (then collapsed at the 1.8s cap). Heavy
   crumple decay 0.35/s held power-70/80 wobbles 1.22-1.54s. Dec 18
   proof telemetry: VIPER stumble 236f (7.9s) — re-entry also reset
   stateTime=0 in enterStumble, so follow-up/exert/collapse re-entries
   stacked the clock. Down phase: restNeed base 1.3 + 2.6s ground cap
   before the 2.574s getup span (down+getup up to ~5.2s).
2. Source-weight deformation risk on meshopt bodies: opposite-limb
   weight leak on limb-dominant verts — KING_TYRANT 22.5% of verts
   >0.02 opposite-limb (max 0.498), STAR 14.7% (max 0.569), vs
   BANNON reference 4.7% (max 0.491, pelvis band only). Leak is
   thigh<->thigh concentrated in the upper-thigh/pelvis band; under
   split/lift/throw it pulls the far leg with this side (crush).

## Fixes
- poseStumble: poise regen 8->26/s, crumple decay 0.35->0.50/s, exit
  t>0.50 && crumple<0.38 && poise>30, collapse cap 1.8->1.45s. Sell
  unchanged (clutch beat, catch-steps, sag/windmill pose).
- enterStumble: re-entry while already stumbling keeps elapsed clock
  (capped 0.35s, same as registerHit follow-up) and halves crumple
  stacking — no clock-reset loops.
- Down: restNeed base 1.3->1.0, juggle ground cap 2.6->2.1s,
  deliverer-first hold 1.22->0.92s. Stamina/hp/self-hurt scaling and
  the 2.6s getup span (Euphoria machine + ANIMFIX getupProgress clock)
  unchanged — getup sell intact, no cross-brick clock desync.
- CUSTOM stun/daze clock mirrors restNeed: base 1.3->1.0 in canonical
  brick + spliced copy (daze 2.2x kept). LB-rise gate root fix: only
  fighters[0] waits for LB (ZONE button is wired for fighters[0] only);
  any other isPlayer-flagged body (harness-held opponent/2P) was trapped
  down until the 8s fail-safe — measured STAR down 105f+ in proof run 11.
- tools/retarget/weight_leak_fix.py (generic, rerunnable on all 18
  meshopt bodies): caps total opposite-limb-chain weight at 0.10 on
  limb-dominant verts, redistributes excess to remaining influences,
  renormalises. Bind pose unchanged by construction. Applied to
  KING_TYRANT (1,917 verts capped) + STAR (2,117); max leak now 0.10.
  Model-cleanliness gate PASS both (175 joints, 86 helpers, wSum=1).
- Harness: route trimmed (idle 45->36f, punch 78->66f, recover
  sustained-up 20->12f, throw 110->84f; disclosed, gate unchanged)
  + RECOVER-MEASURE per-fighter state counts/longest runs in proof.json.
- tools/harness/recover_sim.cjs: deterministic before/after durations
  (recover-sim.txt): rocked stumble 1.75s/53f -> 0.52-1.02s/16-31f
  by power; down mid 1.75s/53f -> 1.47s/44f, gassed+hurt total
  5.17s -> 4.67s.

## Proof
- NO-PROCEDURAL GATE PASS on runs 8/11/13/14/15/16 (real NWC_2K arena +
  2K ring kit attached, procedural hidden) with KING_TYRANT vs STAR bound
  to the meshopt GLBs, bodies large in frame, HUD names/bars/timer on.
  Memory-shed route disclosed: BLOCK_AUDIENCE + BLOCK_TEXTURES (audience
  GLBs + standalone textures aborted; crowd/texture absence is a named
  defect of these captures, crowd-mat lane owns dressing).
- Eye-checked frames (run 11, 368f captured before kill): idle upright
  clean both bodies, walk dynamic no crush/X, punch close upright,
  recover STAR down then standing; referee clean at ringside. Defects
  named: floating purple turnbuckle-pad orbs, dark mat pattern, crowd
  sparse/pale, STAR stumble-trap (fixed, above), STAR down LB-trap
  (fixed, above).
- Recover measured in-run: run 8 STAR stumble stateTime 1.94s past cap
  (trap, fixed); run 11 STAR falling->down no stumble trap, down 105f+
  LB trap (fixed). Sim before/after in recover-sim.txt.
- NOT completed: full idle/walk/punch/lockup/lift/throw video + tile +
  self-audit gate verdict on the final code. 16 proof attempts: arena
  attach PAGE-CRASH/OOM x9 under lane contention (avail 0.5-2.9GB, load
  to 31), VM restart x2 mid-capture, capture rate collapsed to
  2-9f/115s in later runs. Telemetry-only route (BLOCK_HEAVY/NO_RENDER)
  is invalid here: both fighters idle 1122f, never engaged, gate PASS
  meaningless — not claimed.
- Rerun when VM quiet: P1_NAME=KING_TYRANT P2_NAME=STAR
  OUT_DIR=$PWD/proof-meshopt-after SKIP_REALTIME=1 BLOCK_AUDIENCE=1
  BLOCK_TEXTURES=1 node tools/harness/selfaudit_proof.cjs
  (drop BLOCK_* if memory allows for full crowd/textures).
- Build/parity: build_web + verify_parity OK (index/public identical).
  Model-cleanliness PASS both GLBs; self-audit gate self-test PASS;
  cleanliness self-test PASS.

## Ranked next
1. Run weight_leak_fix.py over the other 16 meshopt bodies + registry.
2. On-device realtime FPS (perf lane); crowd pale / mat contrast
   (crowd-mat lane).
3. Getup span 2.6s is now the largest recover chunk; shortening it
   needs the Euphoria machine + ANIMFIX getupProgress + exert brick
   clocks moved together (cross-lane, not done here).
