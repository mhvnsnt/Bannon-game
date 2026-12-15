# RYUJI_TATSU sunk fix — roster measured-working 107/108 -> 108/108 (2026-12-15)

> CORRECTION (Dec 15 17:11 owner rejection, docs/ROSTER_AUDIT_ARENA_VIDEO_GATE_2026-12-15.md):
> RYUJI_TATSU is not a character in this game, so this fix does not close a roster count.
> The engine fix (live sole in the rig2k ground snap) stands; the 108/108 claim is
> superseded by 76/76 roster characters + 29/29 candidate proposals. Body kept as record.


Owner go-ahead Dec 15 2026 13:28 CST to build/boot/record/bake Bannon-game.
Base: mhvnsnt/Bannon-game main 32c9947 (roster sweep re-measure: 11/12
WORKS, RYUJI_TATSU BROKEN standing, 107/108). Old mhvnsnt/Bannon is the
read-only archive; issue #718. This lane touched roster/character files
only: BANNON_v150.html, BANNON_v150.src.html, index.html (same shipped
build), tools/harness/roster_sweep.cjs (measurement guards only),
this doc, the evidence video, and the Bodies row of
docs/WIRING_AUDIT_BOARD_2026-12-15.md.

## Root cause, side by side vs the source files

RYUJI_TATSU default body assets/models/wk2/ryuji_tatsu/tenryu_wk2.glb
(821,616 bytes) is clean at bind, measured from the file itself:
175 joints (J_* rig, rig2k), J_Hips y=1.087, J_Foot_L/R y=0.099,
J_Toe_L/R y=0.038, mesh y range -0.004..1.900. The skeleton is the same
template as the working WK2/WK1/KoC2 bodies checked beside it
(slick_willy/inoue_wk2.glb, wk1/zenith/misawa_wk1.glb,
koc2/masato_iida_hashimoto.glb: identical J_Hips/J_Foot/J_Toe heights).
No file-given name was changed; no model file was edited.

The bug was engine grounding. Bind-time soleLocal = lowest foot/toe bone
minus lowest skinned geometry = 0.038 - (-0.004) = 0.042 model units,
scaled (target height 1.89 / bone-span height) to a 0.037 m sole. The
rig2k ground snap in updateFighterModel then plants the lowest
j_foot/j_toe bone at floor + that bind sole. In a walk stance the boot
pitches and its bottom sits about 0.14 m below the lowest foot bone, so
he was planted 0.16-0.23 m into the mat: roster_sweep standingFrac 0,
sunkMax 0.226 (Dec 15 sweep), reproduced this lane on unpatched main
html: BROKEN standing, stand 0, sunk 0.218, height 1.463, 0 page errors.

_glbSoleLive already re-measures the sole from foot/toe-weighted
vertices in the current pose (added 2026-12-14 for PERK_SPANGLED), but
it was only called in the non-2K move-ground branch. The rig2k branch
never called it.

## Fix

One call, in the rig2k ground-snap branch of updateFighterModel, before
the snap: try{ _glbSoleLive(m); }catch(_){} — with the measured numbers
above in the comment. Same code in BANNON_v150.src.html,
BANNON_v150.html and index.html. window.GLB_LIVE_SOLE=false still
reverts to the bind sole.

Harness guards in tools/harness/roster_sweep.cjs (verdict logic
unchanged): skip undefined skeleton.bones entries (J-rig skeletons
crashed the measure with "Cannot read properties of undefined (reading
'name')"), and a screenshot timeout is recorded as shotError instead of
replacing the measured verdict.

## Re-measure (roster_sweep, fresh boot per pair, opponent VIPER,
## 20 s sample window (SLICK_WILLY 6 s), headless Chromium SwiftShader, 0 page errors)

| Character | Before | After | Height m | Standing frac | Sunk max m | Rot deg |
|---|---|---|---:|---:|---:|---:|
| RYUJI_TATSU | BROKEN standing stand 0 sunk 0.218 (2 samples) | WORKS | 1.585 | 1 | 0.109 | 1997 |
| MASATO_IIDA (control, J-rig) | WORKS stand 0.8 sunk 0.201 | WORKS | 1.532 | 0.8 | 0.131 | 2410 |
| HARDCORE_HARRY (control, J-rig) | WORKS stand 1 sunk 0.147 | WORKS | 1.569 | 0.8 | 0.299 | 3092 |
| SLICK_WILLY (control, WK2) | not in Dec-14 broken 12 | WORKS | 1.521 | 1 | 0.107 | 1132 |
| ZENITH (control, WK1) | not in Dec-14 broken 12 | WORKS | 1.667 | 1 | 0.275 | 2364 |

RYUJI_TATSU after trace: walk sunk 0.090, 0.019, 0.065 m, attack
0.109 m (4 samples; a first patched 6 s run also WORKS stand 1 sunk
0.010). Sunk-max above 0.12 m on HARDCORE_HARRY/ZENITH occurs in
attack/stumble samples, outside calm standing (standingFrac is the
calm-state measure); recorded, not hidden. Measured-working roster: 107/108 -> 108/108. Denominator is
the 108 roster characters with default bodies in the Dec 14 sweep;
files were already 108/108 present and byte-exact.

## Video proof (movement, not stills)

docs/evidence/ryuji-tatsu-2026-12-15/bannon-ryuji-tatsu-proof.mp4 —
CPU vs CPU, RYUJI_TATSU (tenryu_wk2.glb, rig2k) vs VIPER, recorded from
the patched shipped html. 80 s trimmed from 170 s capture, 640x360 SwiftShader. Eye-checked
frames at 130 s/160 s: TATSU and VIPER in ring on the mat, HUD/life
bars/labelled buttons on screen; final state walk, rig2k=true,
tenryu_wk2.glb bound, 0 page errors. Broadcast distance, so this
proves in-match bind + movement + grounding at match scale; the
sunk numbers above are the close measure.

## Board

Bodies/models stays 55% and overall stays 45%: the board denominator is
806 referenced GLBs and their delivery (156/806 in Bannon-game git,
650/806 sync-from-source), which this lane did not change. What closed
is the measured-roster count: 96/108 (Dec 14) -> 107/108 (Dec 15 sweep)
-> 108/108 (this fix). Percentages move only on proof, and the proof
here is the roster count, not the delivery count.

## Gaps, plainly

- Control runs are single CPU-match samples under SwiftShader with
  few samples (2-8; evaluate is slow under load). Sunk values in
  attack/stumble states are recorded, not hidden.
- Live sole is sampled from up to 800 foot/toe-weighted vertices every
  15th call; a body whose boot verts fall outside that sample could
  still mis-measure. None of the 5 bodies measured here did.
- Full 108-character re-sweep on the patched build was not re-run; the
  108/108 count is 107 previously measured WORKS + RYUJI_TATSU now
  WORKS + 3 J-rig/WK controls re-checked for regression.
