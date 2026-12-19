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
PROOF-SECTION-TBD

## Ranked next
1. Run weight_leak_fix.py over the other 16 meshopt bodies + registry.
2. On-device realtime FPS (perf lane); crowd pale / mat contrast
   (crowd-mat lane).
3. Getup span 2.6s is now the largest recover chunk; shortening it
   needs the Euphoria machine + ANIMFIX getupProgress + exert brick
   clocks moved together (cross-lane, not done here).
