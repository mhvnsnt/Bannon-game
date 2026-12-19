# Top Rope -> Bannon convergence: next-wave wiring plan

Written 2026-12-19 (Lane B, doc/wiring-prep only — no gameplay code changed
by this lane). Base audited: `mhvnsnt/Bannon-game` origin/main `77b81e4` (deep-audit fix),
re-checked at `c3609d5` (round 4t sent; counts unchanged). Re-measure every count below before quoting it:

    python3 top-rope/tools/convergence_check.py --git-ref origin/main

## Owner laws this plan obeys (do not re-ask)

- Finish first: one locked-scope playable thing first, polish after.
  No pipeline/inventory lane jumps ahead of the playable deliverable.
- Fix all defects before showing: proof is shown only when the
  self-audit defect list is empty and frames are eye-checked. Failed
  proof is shown with defects named, never withheld, never called fixed.
- No procedural substitutes: real 2K26 arena/ring is the default;
  procedural ring only when the player chooses it; any fallback fails
  loud (red banner + gate flag), never silently shows.
- Top Rope converges INTO Bannon, not a separate silo: mix both
  branches, Top Rope material fixes/adds to Bannon and vice versa.
- Savi builds Top Rope on Spawn; Muse is messenger only for Top Rope
  unless the owner lifts that. Savi rounds run only while the owner is
  around (round 4t sent 2026-12-19 14:22Z — see DEV_LOG).
- HUD/labeled controls always stay: names + life bars + labeled touch
  buttons. "Text dumps off" never means HUD off. Reconciled with
  OWNER_DIRECTION "no text during matches": no move names, combo
  counters, points or control-strip dumps in the match view; names,
  health and the labeled touch buttons are the HUD and they stay.
- Source-exact first, physics on top: animations exactly like the
  source on both models (paired attacker/receiver, exact pairing),
  then real physics variation (angle/velocity/torque/stamina) so moves
  are not canned. Chimera/Lyra/GTA layers stack ON TOP of the correct
  2K26 base, never replace it. Pull real files/code; no hand-tooling.
- Referee-clean: every model, fighters included, as clean as the
  referee/source — no crush/twist/cross/fold. Agents audit and name
  defects themselves; the owner never has to name them.
- Land on main, verified on origin/main, fewest approval taps, nothing
  left in downloads/temp. Percentages move only on proof, with
  denominators stated.

## Audited state at 77b81e4 / c3609d5 (measured, not estimated)

| Area | State |
|---|---|
| `top-rope/` tree | 1,146 files on main |
| `top-rope/spawn-world/` | 352 files = 350 Savi source files (247 .js / 59 .md / 27 .txt / 10 .json / rest config) + `SPAWN_PULL.md` + `SPAWN_PULL_MANIFEST.json`; landed `f9d6c67` from Spawn `5a698a4f` |
| Convergence wave 1 | Landed: Top Rope anatomy_guard strike-feet + facing/wrist classes into `tools/harness/self_audit_gate.cjs` (adversarial 18/18 then), pin phase + labeled-button overlay in `selfaudit_proof.cjs`; report + 32.03s video in `docs/evidence/convergence-wave1-2026-12-18/`. Pin wired, NOT in footage (7 OOM capture attempts) — still owed in a full-route capture |
| Bannon deep-audit (Bannon crew) | `77b81e4`: limbGuard forward-sign, ropelean single-writer, lift capped convergence, bind-relative twist gate, soleGround + receiver IK. Segment gate: idle-walk PASS; strafe/punch/grapple/throw-pin FAIL with named defects (`docs/evidence/deep-audit-2026-12-19/REPORT.md`). Full-route gate NOT empty — no proof video claimed, none to show until empty |
| No-procedural arena gate | Landed + proven once: `window.__NO_PROCEDURAL_GATE()` PASS, ring kit 20 GLBs ready+attached, procedural hidden, arena `NWC_2K` ready+attached, 781f self-audit PASS (`docs/evidence/no-procedural-2026-12-18/`). Visual preflight `3c972a6`/`0709174`: ring kit GLB in proof asset set, fail loud |
| Arena material held | `assets/models/2k26/arena/arena2k26.glb` + `_lod`, 44 files under `assets/reference/wwe2k26/glb/arena/` (ring_mat, corner_post, rope, turnbuckle, apron, barricade, tron...), `assets/data/wwe2k26-arena-definitions.json` (197 arenas) |
| M-Endorphin bank in Bannon | Registry landed: `assets/moves/2k26/source-exact-registry.json` — 2,479 unique entries (paired 1,450 / singles 1,029), gate-pass 2,336, wireable-now 1,755, gate-pass-clip-missing 573 (875 unique clip hashes missing), gate-fail quarantined 143, clip-status-unknown 8. Bannon clips-animit 5,801 files; shared source clips 3,009. Move bank 14,999 records, bound 1,039. Archive extraction 0/7,224 shared gap. Full table: `docs/ENDORPHIN_PULL_OVER_2026-12-18.md` |
| Endorphin mechanics wired | `tools/endorphin/` (registry builder, source-exact gate, physics variance spliced into ANIMFIX brick, exact pairing lookup `endoPairingFor`, J_Opponent frame-0 placement stamped `f._afxNatOpp`). Defender dock placement from `_afxNatOpp` is the named next wiring step — Bannon grapple lane owns it, not this lane |
| Roster referee-clean | 357 CHAR_MODEL_DEFAULTS audited: 276 already real 2K-path, 26 non-2K already 175-joint, 51 re-skinned onto 175-joint 2K26 skeleton (gate PASS each), 4 unskinned (MDICKIE, MAIME, AWA_POP, BRUNO — re-fetch owed). Registry: `docs/evidence/referee-clean-2026-12-18/ROSTER_175_REGISTRY.md` |
| Top Rope roster (Savi side) | 21/21 rigged, motion 21/21, strike-feet 21/21, facing+arms-raised 21/21; poke-through ~13/21 clean, stretch gate 0/21, clean-arms-raised ~17/21, BANNON texture ~75% (DEV_LOG after 4s). Blocker named by Savi: fused skin/garment, no independently moving body shell |
| 57-gap list (Top Rope side) | 21 landed / 36 partial / 0 not-yet (`top-rope/docs/LANES.md`) |
| HUD | `assets/modes/wwe2k26-hud-variants.json` held (69 in-game HUD layouts, 37 2K22 layouts, 15 match-type overlays); proof harness composites labeled buttons (LIGHT ATK / HEAVY ATK / GRAB / STRIKE+ / DODGE-REV / FINISHER / RUN / RB PIN) because DOM cannot be canvas-read (disclosed in code). In-game DOM HUD itself is not yet gate-verified — see Wave 2 |

## Ownership split (no duplicate work)

Bannon chat crew owns (this lane does not touch): gameplay/engine code
(`BANNON_v150*.html`, ANIMFIX brick, `src/`), deep-audit segment fixes
(grab-entry blend, aim/grip axial roll, stumble root-jump, walk
handcuff 11f, climb toe, midrope hips), grapple defender dock from
`_afxNatOpp`, capture/proof runs, perf/FPS, crowd/mat dressing.

This convergence lane owns: this plan + `convergence_check.py`,
spawn-world manifest verification after each Savi pull, move-bank
delta diffing (hash-level, read-only until a wiring wave is assigned),
Savi brief drafting (messenger only; sending follows LANES.md queue,
one round at a time, owner present), wiring-prep manifests.

Shared, by assignment only: any port of a spawn-world system into
Bannon's harness (wave 1 precedent: port into gate/harness, never
overwrite Bannon systems; zero path collisions — spawn-world is flat
.js modules, Bannon is HTML + modules + harness).

## Verification steps (exact, per area)

### A. Real 2K26 arena default gate
1. `python3 top-rope/tools/convergence_check.py --git-ref origin/main`
   — arena/ring GLBs + definitions present (26/26 required).
2. Boot the game/harness with NO player ring choice set: default must
   resolve to the 2K kit, procedural ring hidden from first frame.
3. `window.__NO_PROCEDURAL_GATE()` must return pass: ring kit
   ready+attached, procedural hidden (or player-chosen), no
   `ringGateFail` flags, 2K arena ready+attached, current preset is a
   2K26 key. Harness hard-fails (exit 3) before capture if not.
4. Negative test: block one essential kit GLB — gate must fail loud
   (red banner + `window.__RING_GATE`), procedural must NOT appear.
5. Player-choice test: explicitly choose procedural — only then may
   it show, and the gate reports player-chosen, not fallback.
6. Eye-check frames: real ring/ropes/mat, tron, crowd, barricade;
   name defects (known: crowd pale, mat dark/blotchy) — fix before
   showing as proof.

### B. M-Endorphin source-exact bank import
1. Registry is the import path: rebuild only via
   `node tools/endorphin/build_source_exact_registry.cjs` from
   `tools/endorphin/m-endorphin-registry-import.json`; never hand-edit
   `source-exact-registry.json`.
2. Denominators (re-measure on rebuild): 2,479 entries; wireable-now
   1,755 first; 573 gate-pass-clip-missing need 875 clip hashes fetched
   hash-verified into `assets/moves/2k26/clips-animit/` (same archive
   route M-Endorphin used, chunked landing); 143 gate-fail stay
   quarantined with reasons (104 end-unsettled — 92 have longer
   same-name gate-pass reselect candidates, verify branch identity per
   entry before swapping; 17 pelvis, 13 no-contact, 9 below-floor,
   2 joint-speed); 8 clip-status-unknown stay unknown.
3. Never import Dec 17 `guides_source_all` as-is (~590 paired entries
   misplace defender at origin); rebuild with J_Opponent placement.
4. Bannon's 85 endorphin-guides are 15 Hz legacy, 57/85 gate-pass:
   re-extract 30/60 Hz and reselect the 28 fails before proof use.
5. Pairing: exact J_Opponent frame-0 (587) / per-frame _root yaw
   (863), not-exact 0 — no guessed toggling. Unknown stays unknown.
6. Physics variance on top only (`tools/endorphin/physics_variance.cjs`,
   identity at neutral, `window.ENDORPHIN_PHYSICS=false` restores exact
   delivery). Same move, two measured deliveries must differ; source
   core intact.
7. Move-bank delta vs Savi: wave-1 report put Savi at 1,635 vs Bannon
   bound 1,039/14,999 — diff by hash against the registry before
   binding anything new; bound count moves only on gate-pass proof.
8. Archive extraction 0/7,224 remains the shared gap; no wave claims
   bank completeness while it stands.

### C. Roster / referee-clean
1. Denominator 357 defaults; 51 re-skinned gate-PASS, 4 unskinned
   named above — re-fetch those sources, reskin, gate, repoint
   default; denominator does not shrink to hide them.
2. Every fighter proof runs `tools/harness/model_cleanliness_gate.cjs`
   + self-audit limb/twist/float classes; referee himself must pass
   the same gate (bind-relative metrics — a gate the clean source
   fails is a gate bug, fix the gate, never blanket-exempt).
3. Top Rope 21: port rounds 4o–4s surface/rig fixes only after
   spawn-world manifest re-verification (Wave 1 below); stretch gate
   0/21 and poke-through ~13/21 are the honest denominators until
   Savi's 4t body-shell round (sent 14:22Z) lands and is re-pulled.

### D. HUD / labeled controls
1. Match view shows: fighter names, life/health bars, labeled touch
   buttons. Nothing else text-dump shaped (no move names/combos).
2. Verify in the real DOM (not only harness composite): labels
   present, active phase highlighted, buttons hit-testable on phone
   layout; keyboard fallback labeled too.
3. Walking must walk: locomotion input never triggers a running
   grapple (the Dec 14 Top Rope defect); HUD must survive every
   "text off" toggle.

### E. Play-verification checklist (every wave, before showing owner)
- [ ] Full route, one capture: boot -> entrances -> walk/strafe/run
      -> strike -> grapple lockup+lift+throw -> pin cover -> winner.
      No idle-only or partial clips as proof.
- [ ] `__NO_PROCEDURAL_GATE()` PASS logged before capture; arena/ring
      real in frame; referee is the clean real referee, not a proxy.
- [ ] Self-audit gate defect list EMPTY (all segments, both bodies);
      engagement counters prove lockup/lift/throw/pin actually fired.
- [ ] HUD names + life bars + labeled buttons visible in footage.
- [ ] Eye-check every segment frame: arms not folded/cuffed/X'd,
      feet planted, facing opponent, no clip-through, no root jumps.
- [ ] FPS stated honestly: device/GPU number, or "SwiftShader only,
      not a device verdict" — never implied realtime.
- [ ] Defects found are fixed and re-captured, or the failed proof is
      shown with defects named. Percentages quoted with denominators.

## Ranked next waves (denominators stated)

1. **Manifest + delta verification (this lane, read-only, no collision).**
   Verify spawn-world 350 source files against
   `SPAWN_PULL_MANIFEST.json` hashes; hash-diff Savi bank claim (1,635)
   vs registry 2,479 / bound 1,039; publish delta table. Exit: counts
   reproducible via `convergence_check.py`, zero gameplay files touched.
2. **HUD DOM gate (prep here, wiring by Bannon crew).** Gate script
   spec: names/health/labeled buttons present + hit-testable, text-dump
   elements absent, walk-doesn't-grapple. Denominator: 8 labeled
   buttons + 2 name/health bars, phone + keyboard layouts.
3. **Savi 4t follow-through + Bannon->Top Rope brief (messenger only,
   LANES.md queue, one round at a time).** 4t sent 14:22Z: real body
   under clothes, rerun poke-through/stretch on 21/21; on result,
   re-pull spawn-world, update manifest, re-verify counts. Reverse brief:
   175-joint referee-clean reskins (51 defaults), native paired
   grapple/flush lockup, no-procedural ring gate, self-audit classes
   incl. strike-feet/facing, physics variance, perf.
4. **Bank wiring wave (assigned lane only).** Bind wireable-now 1,755
   in family waves with per-wave video (same move landing differently);
   fetch 875 missing clip hashes for the 573; reselect 92 end-unsettled
   candidates with branch-identity check. Denominator moves:
   bound 1,039/14,999 upward only on gate-pass.
5. **Roster completion.** 4 unskinned re-fetch+reskin (357/357
   defaults 175-joint), meshopt-body deformation proof in match,
   Top Rope 21 surface fixes port after 4t re-pull.
6. **Full-route playable proof + on-device FPS.** Only after Bannon
   crew's segment gate is empty: checklist E end-to-end, phone FPS
   with real arena. This is the finish-first deliverable the waves
   above serve; nothing here jumps ahead of it.

## What this lane prepared to land

- This doc (`top-rope/docs/CONVERGENCE-NEXT-WAVE.md`).
- `top-rope/tools/convergence_check.py` — read-only checker; at audit
  base it reported 25/26 required present (only this doc missing),
  top-rope 1,146 / spawn-world 352 (350 source) / clips-animit 5,801 /
  arena reference 44. After this landing it must report 26/26.
- No gameplay code, no Bannon-crew files, no Savi round sent.
