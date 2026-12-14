// === BANNON_MOVEMENT — BEGIN ===
// Movement fix brick v1.2.0 (2026-11-22, RECONCILED — physics lane).
// v1.0.11 record (movement lane, VM-verified 4/4 CLEAN: fighters get up
// 5.4s BEFORE the bell) + the #273 physics-replacement future folded in.
// The velocity servo is gone: BANNON_ACTIVERAGDOLL replaces BPHYS.stepAR
// with ForceBased PD motors + SIMBICON balance + root-motion drive, so this
// brick's impulse layers (impulseBalance / rootFeedforward / footPin /
// installStepARWrap) are REMOVED, not kept — they would double-drive the
// same bodies under the motors. What survives here is everything that does
// NOT drive a body: clip rebase, stiffness revival, target-space balance,
// governor, clamps, recoil, gait/stride, the AF schedule (read by AR's
// strength dial), the gate-transition reset. Append-only: wraps engine
// functions, never edits them. Byte-identical in BANNON_v150.html and
// BANNON_v150.src.html. Load order: this brick FIRST, then ACTIVERAGDOLL.
//
// WHAT IT FIXES (cause numbers from bannon-movement/diagnosis/DIAGNOSIS.md):
//   #7  MIXED CLIP FRAMES — 139 banked clips are pelvis-relative (pelvis frozen
//       at [0,0,0] on every key; chest ~+0.40 above pelvis) but the engine reads
//       them as engine-frame, so the walk/run pose drives the pelvis to the
//       floor. The sweeper rebases them in place: (x,y,z) -> (z, y+0.90, x),
//       feet/limbs clamped to the floor. Covers GEN_ locomotion (walk/run ~100%
//       of frames) plus ZONE_/LOCO_/TAUNT_/F5/POWERBOMB and the rest. Detector:
//       pelvis ~[0,0,0] on ALL keys — the on-disk distribution is cleanly
//       bimodal (449 clips pelMax<0.001, 963 pelMax>=0.2, NOTHING between),
//       so there are no false positives. Originals kept at clip.__mvOrig.
//   #3  STATE STIFFNESS WAS DEAD CODE — Spring3.step hard-coded every joint's
//       half-life via _HL_MAP, killing the state half-lives (attack 0.045,
//       walk/idle 0.065, hurt 0.11, stun 0.16), the _JHL per-joint gradient
//       and CLIP_HL_MUL. The step replacement below is the original body
//       verbatim except the hl line: the passed halfLife is live now, floored
//       at hlFloor so the tightest clip+attack feet don't snap in one frame.
//   #4  NO BALANCE CONTROLLER — (a) target-space, inside Spring3.step: the
//       pelvis/chest/head spring targets shift toward the stance foot when
//       the pelvis drifts past a deadzone (the pose phase rewrites J.tgt
//       every frame, so adjusting the target at the moment of use is the
//       only layer that survives). COMPATIBLE with the AR motors, which
//       track the ghost. (b) impulse-space (HFF StabilizeHorizontal +
//       GB Straighten + anti-gravity lift) REMOVED in v1.2.0 — delegated
//       to BANNON_ACTIVERAGDOLL's SIMBICON balance FSM (Layer B), which
//       owns balance now. Keeping both would double-drive the pelvis.
//   #5  NO ROOT MOTION — REMOVED in v1.2.0: the pelvis setLinvel blend
//       toward kinematic root velocity is delegated to
//       BANNON_ACTIVERAGDOLL's root-motion drive (2K26 J_Root curves +
//       kinematic fallback). The smoothed _mvRootV survives here, but it
//       now feeds ONLY the stride/gait math — it never touches a body.
//   #5b GAIN SCHEDULE (GB applyedForce) — per-fighter _mvAF: 1.0 grounded,
//       0.5 airborne/rocked, 0.1 ragdoll/KO; drops instantly, recovers +0.5/s.
//       In v1.2.0 it no longer scales RK_STAND (the servo is gone); it is
//       read by BANNON_ACTIVERAGDOLL's strength dial, which multiplies the
//       motor stiffness/torque by it. Run-force ramps 0->1 at 1/s.
//   #6  FOOT SLIDE / CLOCK GAIT — solveFootIK wrapper sets stride = speed x
//       stance time (was a fixed 0.28m, hence the 0.285m toe-off snap);
//       walkPhase advances by DISTANCE travelled, not by the clock. The
//       stance-foot pin is REMOVED in v1.2.0 — delegated to
//       BANNON_ACTIVERAGDOLL's SIMBICON foot placement + the ghost's own
//       foot targets (a setLinvel pin would fight the knee motors).
//   #13 THE LAUNCH — root cause found in updateRagdoll: f.z was assigned
//       AFTER _zoneClamp(), so Z was never clamped (the 19.4m launch was
//       along Z). Fixed three ways: updateRagdoll wrapper re-clamps both
//       axes + all V joints to the arena box; a velocity governor caps every
//       _ar/_rk body at 12 m/s linear / 10 rad/s angular; coupleRopes wrapper
//       clamps the rebound velocity (the rope flip had no clamp after it).
//   Also: Rapier solver iterations 4 -> 8; strike recoil (chest impulse
//       opposite facing at attackPhase 0.35); walk bob restored when a
//       clip drives (GEN_ clips carry no pelvis bob).
//
// KILL SWITCH: set window.BANNON_MOVEMENT_OFF = true before load to install
// nothing. At runtime: window.BANNON_MOVEMENT.disable() stops every layer
// and restores the original clip keys; .enable() turns it back on.
// TUNING: window.BANNON_MOVEMENT_CFG overrides any default below; live knobs
// at window.BANNON_MOVEMENT.cfg. Diagnostics: .stats(), .selfTest().
//
// KNOWN LIMITS (honest, not hidden):
//   - Pelvis-relative clips LOSE the pelvis height: a lying-down clip (getup)
//     rebases to standing height because the source has no pelvis Y. Still
//     strictly better than the old behaviour (body below the floor).
//   - Clip bone rotations are NOT rebased (positions only) — bone frame is
//     the rig-fix lane's territory; current bone behaviour is the baseline.
//   - 2K clips can't drive the live game until the MotionArea locomotion
//     clips are extracted (disk-blocked); the live root drive is the
//     root-velocity feedforward, validated against 2K motion 24 offline.
//   - Gravity is -9.81, owned by BANNON_ACTIVERAGDOLL (it sets the world
//     gravity at install + the engine's bare GRAVITY binding). This brick
//     holds no gravity-dependent tuning anymore (the -30 lift lived in
//     impulseBalance, removed in v1.2.0). SIM_PACE stays 1.0.
// v1.0.1 (2026-11-20): every Rapier write validates its inputs/outputs for
// finiteness first and logs the first violations (badVal). Run 1 proved one
// NaN impulse poisons a body and the joints spread it to the whole rig
// (P1 pelvis+arm NaN in one frame at gt=0.308, _arV a frame later, fighters
// invisible). The guards block that class entirely; the log names the source
// if it ever fires again.
// v1.0.2 (2026-11-20): ROOT CAUSE of run 1's NaN found via the v1.0.1 repro
// (lastBad 'balance-support'): _arV entries are Verlet-point-like objects
// {pos, old, pinned}, NOT plain vectors — v1.0.0 read V.ftL.x (undefined),
// so the support point was NaN and the balance impulse poisoned the pelvis.
// impulseBalance + footPin now read through arVPos() (.pos, tolerating a
// plain vector). The v1.0.1 guards stay as the safety net. Rebased-name list
// deduped (the sweeper re-sees reloaded clips).
// v1.0.3 (2026-11-20): TELEPORT GUARD. The entrance/menu/staging move the
// root metres in one frame; the root-velocity feedforward treated that as
// motion and yanked the pelvis at the ±8 m/s clamp, throwing BOTH fighters
// down before the bell (v1.0.2 repro: rag=true/true at staging). Any frame
// with root speed > 10 m/s (2x the fastest legit root motion, 5.1 m/s in
// 2K falls) is now a teleport: smoothed root velocity resets to 0, the
// feedforward and the distance-gait advance skip that frame. Gait advance
// also capped at 0.5 m/frame. Counted in stats().teleports.
// Also v1.0.3: the impulse balance layer + foot pin skip recovery states
// (getup/stumble/down/pinned) — the impulse is strong enough to fight the
// engine's getup choreography and keep a fighter down.
// v1.0.4 (2026-11-20): ZONE EXCLUSION. The teleport guard did NOT fix the
// entrance knockdown (v1.0.3 capture: rag=true/true at staging again). Root
// cause, from the clip data: ZONE_SLIDE_IN_A's feet sit ~1.3 m from the
// pelvis with both feet forward of it. The rebase lifts the pelvis to
// standing height (0.90), making the feet unreachable and the support
// one-sided, so the fighter falls backward during the slide-in. The base
// game plays ZONE clips pelvis-at-floor (body low — roughly right for a
// slide/roll, and stable), so ZONE_* clips are now left unrebased.
// FOLLOW-UP (not a fall risk, visual only): dives (DIVING_*) and receiver
// clips (*__RECV) also want a non-standing pelvis height — the rebase
// floats them 0.90 above their arc. Needs the pelvis-height curve the
// source clips don't carry; the grapple/Gore capture phases will show
// whether it reads wrong.
// v1.0.5 (2026-11-20): MATCH GATE + gait-factor fix. The v1.0.3 telemetry
// proved the knockdown happens during BOOT (first rag gt=0.484, at the
// (3.2,-2.2) corner; base-game boot ragFrac 0.00, x within ±2.2) — the
// menu demo fighters were being thrown to the corners and ragdolled by
// the brick's physics layers feeding into the menu's teleports. All
// physics layers (impulse balance, root feedforward, foot pin, distance
// gait, governor, ragdoll clamp, target-space balance) now run ONLY when
// window.__matchLive (the engine's own per-frame flag) is true, falling
// back to gameState==='fight', failing open. Rebase + stiffness stay
// always-on (pose/data level, teleport-invariant). Also fixed: the
// distance-gait factor was 2pi*0.62 = 3.896 (24% too fast — the stance
// fraction doesn't belong in the phase rate); one walkPhase cycle (2pi)
// is 2 footfalls (hipDrop is |cos(p)|), so dPhase = dist * pi / stride.
// v1.0.6 (2026-11-20): LOAD-TIME REBASE. The bisection proved the rebase
// itself throws both fighters down at fight start (stiffness-off: RAGGED,
// rebase-off: CLEAN, rag=false/false at staging). Mechanism: the 2s sweeper
// leaves a freshly loaded clip unrebased for up to ~38s wall under load
// (~2-3 frames), and rebasing it MID-POSE jumps the pelvis target +0.90m
// while the feet are planted — the body tips and ragdolls (the LOCO_*
// variants load at fight start and were rebased between the fight-wait and
// fight-0s probes, bracketing the knockdown at gt=0.66). Clips are now
// rebased at LOAD time: loadClipFor is wrapped so the rebase runs in .then()
// — a microtask, before any frame can sample the clip — and the core.json
// bulk load gets the same treatment via __coreClipsReady. The 2s sweeper
// stays as a backstop for clips that arrive through other paths (bulk FBX
// library loads, menu/authoring). Also: the ZONE exclusion is now
// case-insensitive and __mvSkipped clips short-circuit (a clip skipped
// under its KEY could still be rebased under its base key).
// v1.0.7 (2026-11-20): STUDIO.clips PROXY. v1.0.6's load hook was NOT enough:
// the v1.0.6 verification still ragdolled P1 at staging (rag=true/false).
// loadClipFor is only ONE of many clip paths — bulk JSON loads (core.json,
// procedural_clips.json, authored_clips.json, DATA.clips), the FBX library
// loader, localStorage restores and clip derivations all assign directly to
// STUDIO.clips, bypassing the hook, and the sweeper then rebases them up to
// ~75 s wall late, MID-POSE. STUDIO.clips is now a Proxy whose set trap
// rebases the clip BEFORE the assignment lands, so EVERY path is covered
// deterministically. Hook + sweeper stay as defense in depth (a stale
// reference to the pre-Proxy object, or a wholesale STUDIO.clips
// reassignment, bypasses the Proxy — the watchdog re-installs it if it is
// dropped). Also added a bounded rebase-event log (ST.rebaseLog: last 100
// events, {t, name, via}) so a future knockdown can be traced to the exact
// clip and path that rebased it.
// v1.0.8 (2026-11-20): COMBAT-LIVE GATE. v1.0.7 STILL ragdolled both
// fighters at staging (rag=true/true) — the Proxy was not the knockdown.
// The bisection proved the knockdown is in the gated physics layers:
// {balance:false, rootFF:0, footPin:false} staged CLEAN with the rebase +
// stiffness still ON. Root cause is the v1.0.5 match gate itself: the
// engine sets window.__matchLive = (gameState==='fight') every frame, but
// startFight sets gameState='fight' BEFORE the entrance fires (400ms
// timer) and BEFORE the bell — the engine's own comment: "'fight' means
// 'this match will eventually contain a fight', not 'combat may execute
// now'". So the physics layers ran through the whole ~35s entrance
// window, fighting the entrance choreography (incl. ZONE_SLIDE_IN_A,
// where the feet MUST slide and the body is low). The engine gates INPUT
// + AI on window.__combatLive (BANNON_PHASE.combatActive(): true in a
// pre-bell brawl and after the bell, false during entrances) for exactly
// this reason — "must not touch a body during an entrance". The brick
// now prefers __combatLive, falling back to __matchLive / gameState when
// the signal is absent (the engine's own failsafe: with BANNON_PHASE
// absent, _combat === _fight, so __combatLive === __matchLive there
// anyway), failing open as before. Roam/career go through startFight +
// bell, so they are unaffected; creator previews were already gated off.
// stats() now reports the live gate values for verification.
// v1.0.9 (2026-11-21): GATE-TRANSITION RESET. v1.0.8 STILL ragdolled both
// fighters at staging (rag=true/true) — the combat-live gate was not the
// knockdown either. The bisection (2026-11-21) isolated it: v1.0.8 full
// RAGGED, footpin-off RAGGED, balance-off CLEAN, rootff-off CLEAN. The
// knockdown needs BOTH impulse-balance AND root feedforward. Mechanism:
// _mvRootV (smoothed root velocity) updates EVERY frame regardless of the
// gate, so through the ~35s entrance it tracks the slide velocity (below
// the 10 m/s teleport threshold, so the guard never fires); at the bell,
// rootFF blends the pelvis toward that stale entrance velocity — while
// impulseBalance chases a support point computed from entrance-pose feet
// (ZONE_SLIDE_IN_A leaves the feet ~1.3 m from the pelvis) with a velocity
// prediction on a sliding support. Either layer alone is absorbable by
// the servo; together they tip the body over quietly (govClamps 11,
// teleports 0 — a tip, not a throw). Fix: on the false->true gate edge,
// discard the stale state — zero _mvRootV, drop the cached _mvSup (it
// re-seeds from the live feet on the next balance frame), and open a
// settle window (CFG.settleMs, default 1000 ms) in which the balance
// layer uses the CURRENT support point only, with no velocity prediction.
// FootPin is untouched: footpin-off still ragdolled, so it is not
// implicated. Counted in stats().gateResets.
// v1.0.10 (2026-11-22): SUPPORT-VALIDATION GUARD. v1.0.9 STILL ragdolled
// both fighters live (RAGGED 21:54Z) even though the gate reset FIRED
// (gateResets 2). Probe #2 (VM run, 39 full-XYZ records) named the real
// mechanism: the _arV skeleton FREEZES while the fighter is ragdolled —
// the engine does not maintain it in ragdoll mode — so after the entrance
// the _arV feet sit at their seed (~2.4 m from the pelvis at the first
// sample, ~5.9 m once the body teleports to the ring) while the Rapier
// pelvis is at the real ring position. impulseBalance reads the support
// from _arV feet but pushes the Rapier pelvis, so a frozen _arV is a
// PHANTOM support: the impulse fires at max (1 m/s dv/frame) toward a
// point metres away while rootFF holds the pelvis, and the legs take the
// opposite impulse — the fighter stays down. The v1.0.9 gate reset cannot
// fix this: it drops _mvSup, but the CURRENT support re-seeds from the
// same frozen feet every frame. Fix: skip the impulse when the support
// is implausibly far from the live pelvis (CFG.supMaxDist, default 1.5 m;
// legit max ~1.3 m in a slide, phantom 3.7-5.9 m). Never feed a poisoned
// body. Counted in stats().supSkips; the skip is also logged via badVal
// ('balance-support-far'). No reorder (Fix A) — probe #2 shows the feet
// start far and stay far; there is no near-to-far divergence to reorder
// away.
// v1.0.11 (2026-11-22): REORDER rootFF BEFORE impulseBalance (Fix A1).
// v1.0.10's guard NEVER fired live (supSkips 0 in 4 VM runs) — and the
// probe data explains why: _arV is synced FROM Rapier (arPel === rapPel,
// mean diff 0-2.4 cm across 128 samples), so the _arV feet and the Rapier
// pelvis are ALWAYS coherent when both exist; the guard's supD can never
// reach 1.5 m. The "phantom" (arFeet vs animPel, 3-9 m) is an ANIMATION
// desync, not what the guard measures — Hypothesis F as implemented is
// REFUTED. The real mechanism is the ORDER-FIGHT (refined Hypothesis A):
// postUpdate ran impulseBalance FIRST (pelvis += dv toward support) and
// rootFF SECOND (pelB.setLinvel OVERWRITES the velocity, blending 40% x
// af toward rv) — so rootFF wiped 40% of balance's impulse every frame,
// the pelvis could never close the error, balance fired max impulses
// forever, and the legs took the opposite impulses until the body tipped.
// Either layer alone is absorbable (bisect: balance-off CLEAN, rootff-off
// CLEAN); together they fight. Fix: run rootFF FIRST (sets the baseline
// velocity), then impulseBalance (its impulse is the final word each
// frame, so the pelvis actually moves toward the support and the error
// closes). footPin stays last (it cleans up the legs after balance).
// The v1.0.10 guard is RETAINED as a safety net (it can only fire if _arV
// ever genuinely diverges from Rapier by >1.5 m).
// v1.2.0 (2026-11-22): RECONCILED — the #273 physics-replacement future
// (BANNON_MOVEMENT v1.0.9 + BANNON_ACTIVERAGDOLL v1.0.0, held out of the
// #273 partial merge because it shared this brick's BANNON_MOVEMENT
// namespace/guard and would double-drive under the v1.0.11 impulses) is
// folded INTO the v1.0.11 record. The impulse layers are REMOVED —
// impulseBalance, rootFeedforward, footPin, installStepARWrap — and their
// jobs move to ACTIVERAGDOLL (ForceBased PD motors replace the velocity
// servo; SIMBICON balance + root-motion drive replace the impulses). The
// v1.0.10 guard and the v1.0.11 reorder are SUBSUMED: with no impulse
// layers left there is nothing to guard and nothing to order — the
// order-fight that v1.0.11 fixed is eliminated BY CONSTRUCTION, because
// exactly ONE system drives each body. The v1.0.11 get-up outcome is
// preserved by that same fact: during getup the impulse layers were
// already OFF (impulseBalance/footPin skip recovery states), so the
// getup was always the ghost choreography + the drive tracking it —
// now the AR motors track it, with the strength dial at 0.05 while
// ragdolled/down. The gate-transition reset survives (minus the settle
// window, which served impulseBalance's velocity prediction only):
// stale _mvRootV at the bell would still corrupt the stride/gait math.
// CFG keys rootFF/footPin/balanceImpulse/straighten/lift/settleMs/
// supMaxDist are KEPT as documented no-ops so tuning scripts don't
// break. Gravity -9.81 is owned by ACTIVERAGDOLL (single owner).
// selfTest drops the impulse-layer checks and asserts AR ownership of
// BPHYS.stepAR instead. Public API gains isMatchLive (AR reads it).
(function(){
  'use strict';
  var NS = 'BANNON_MOVEMENT';
  if (window.BANNON_MOVEMENT && window.BANNON_MOVEMENT.__installed) return;
  var OFF_AT_LOAD = window.BANNON_MOVEMENT_OFF === true;

  var DEFAULTS = {
    rebase: true,          // #7 clip frame conversion
    stiffness: true,       // #3 revive state half-lives
    balance: true,         // #4 target-space balance ONLY (impulse-space
                               // layer removed in v1.2.0 — delegated to ACTIVERAGDOLL)
    rootFF: 0.4,           // v1.2.0 DELEGATED no-op — root motion now lives in
                               // BANNON_ACTIVERAGDOLL (kept for tuning-script compat)
    footPin: true,         // v1.2.0 DELEGATED no-op — foot placement now lives in
                               // BANNON_ACTIVERAGDOLL (kept for tuning-script compat)
    strideFix: true,       // #6 stride = speed x stance time
    distGait: true,        // #6 distance-coupled walkPhase
    launchGuards: true,    // #13 ragdoll clamp + governor + rope clamp
    recoil: 0.6,           // strike recoil, m/s delta-v on the torso (0 = off)
    straighten: 0.1,       // v1.2.0 DELEGATED no-op (impulseBalance removed)
    lift: 0.12,            // v1.2.0 DELEGATED no-op (impulseBalance removed)
    balanceImpulse: 0.1,   // v1.2.0 DELEGATED no-op (impulseBalance removed)
    balanceDeadzone: 0.12, // m of CoM drift before target-space balance acts
    balanceGain: 0.6,      // target-space pull per m past the deadzone
    balanceMax: 0.15,      // max target-space shift per frame, m
    runLean: 0.04,         // chest lean into the run, m at full run-force
    hlFloor: 0.008,        // tightest spring half-life allowed, s
    maxLinvel: 12,         // velocity governor, m/s
    maxAngvel: 10,         // velocity governor, rad/s
    ropeVelMax: 3.4,       // coupleRopes rebound clamp, m/s
    strideMin: 0.25, strideMax: 0.85,
    solverIters: 8,        // Rapier solver iterations (0 = leave alone)
    sweepMs: 2000,         // clip rebase sweeper interval
    settleMs: 1000,        // v1.2.0 DELEGATED no-op — the settle window served
                           // impulseBalance's velocity prediction only
    supMaxDist: 1.5        // v1.2.0 DELEGATED no-op — the support guard served
                           // impulseBalance only (AR reads ghost feet, not _arV)
  };
  var CFG = {};
  for (var _k in DEFAULTS) CFG[_k] = DEFAULTS[_k];
  try{
    var _user = window.BANNON_MOVEMENT_CFG || {};
    for (var _k2 in _user) if (_k2 in CFG) CFG[_k2] = _user[_k2];
  }catch(e){}

  var ST = {
    disabled: OFF_AT_LOAD,
    installedAt: (typeof performance !== 'undefined' ? performance.now() : Date.now()),
    rebased: 0, rebasedNames: [],
    restored: 0, sweeps: 0,
    govClamps: 0, launchClamps: 0, ropeClamps: 0, recoils: 0,
    errs: 0, lastErr: null, gateResets: 0,
    badVals: 0, lastBad: null,
    updateWrapInstalled: false, rewraps: 0, lastPost: 0,
    solverSet: 0, solverErr: null,
    loadHook: false, clipsProxy: false,
    rebaseLog: [], // v1.0.7: last 100 rebase events {t, name, via}
    rkStandBase: null
  };

  function clamp(v, lo, hi){ return v < lo ? lo : (v > hi ? hi : v); }
  function finite3(x, y, z){ return isFinite(x) && isFinite(y) && isFinite(z); }
  // _arV entries are Verlet-point-like {pos, old, pinned} — NOT plain vectors.
  // v1.0.0 read V.ftL.x directly (undefined -> NaN support -> NaN impulse ->
  // poisoned bodies, fighters invisible). v1.0.1's guards caught it
  // ('balance-support', all 5 violations); v1.0.2 reads .pos properly.
  function arVPos(entry){
    if (!entry) return null;
    if (entry.pos && typeof entry.pos.x === 'number') return entry.pos;
    if (typeof entry.x === 'number') return entry; // tolerate a plain vector
    return null;
  }
  // Match gate (v1.0.5, fixed v1.0.8): the brick's physics layers run ONLY
  // during live combat. v1.0.5 gated on window.__matchLive — but that is
  // gameState==='fight', which goes true BEFORE the entrance (startFight
  // sets it, then fires the entrance on a 400ms timer, then rings the
  // bell), so the layers fought the entrance choreography and ragdolled
  // both fighters at staging (v1.0.7: rag=true/true; the triple-off
  // bisection {balance:false, rootFF:0, footPin:false} staged CLEAN).
  // v1.0.8 prefers the engine's own "may a body be driven at all" signal,
  // window.__combatLive (BANNON_PHASE.combatActive(): true in a pre-bell
  // brawl and after the bell, false during entrances) — the same signal
  // the engine uses to hold INPUT + AI during entrances. Falls back to
  // __matchLive, then the bare gameState global, then fails OPEN (true)
  // so a read failure can't silently kill the fix in a match. The menu
  // demo fighters are puppets — feeding physics into them threw both
  // fighters to the corners and ragdolled them during boot
  // (v1.0.0–v1.0.4: rag=true/true at staging, first rag gt=0.484 at the
  // (3.2,-2.2) corner; base-game boot ragFrac 0.00, x within ±2.2).
  // The rebase + stiffness revival stay always-on (pose/data level).
  function isMatchLive(){
    try{
      if (typeof window !== 'undefined' && typeof window.__combatLive === 'boolean') return window.__combatLive;
      if (typeof window !== 'undefined' && typeof window.__matchLive === 'boolean') return window.__matchLive;
      if (typeof gameState !== 'undefined') return gameState === 'fight';
    }catch(e){}
    return true;
  }
  // First-violation logger: a non-finite impulse/velocity must NEVER reach a
  // Rapier body (one NaN impulse poisons the body, the joints spread it to
  // every connected body, and the fighter goes invisible). Run 1 (2026-11-20)
  // proved it: P1's pelvis + arm went NaN in a single frame at gt=0.308 and
  // _arV followed a frame later. Every write below validates first and logs.
  function badVal(where, f, vals){
    if (ST.badVals >= 5) return;
    ST.badVals++;
    try{
      warn('NON-FINITE blocked at ' + where + ' state=' + (f && f.state) +
        ' af=' + (f && f._mvAF) + ' vals=' + JSON.stringify(vals));
      ST.lastBad = {where: where, state: f && f.state, vals: vals};
    }catch(e){}
  }
  function nowMs(){ return (typeof performance !== 'undefined' ? performance.now() : Date.now()); }
  function log(){ try{ console.log.apply(console, ['[' + NS + ']'].concat([].slice.call(arguments))); }catch(e){} }
  function warn(){ try{ console.warn.apply(console, ['[' + NS + ']'].concat([].slice.call(arguments))); }catch(e){} }
  function pelvisRest(){
    try{ if (typeof REST !== 'undefined' && REST && REST.pelvis) return REST.pelvis[1] || 0.90; }catch(e){}
    return 0.90;
  }
  function arenaHalf(){ try{ if (typeof ARENA_HALF !== 'undefined') return ARENA_HALF; }catch(e){} return 3.2; }
  function arenaHalfZ(){ try{ if (typeof ARENA_HALF_Z !== 'undefined') return ARENA_HALF_Z; }catch(e){} return 2.2; }

  // ============ 1. CLIP REBASE (#7) ============
  // A clip is pelvis-relative iff its pelvis is ~[0,0,0] on EVERY key.
  // On disk the distribution is bimodal with a clean gap (nothing between
  // 0.001 and 0.2), so 0.05 is a safe threshold with no false positives.
  function isPelvisRelative(clip){
    try{
      var ks = clip && clip.keys;
      if (!ks || ks.length < 2) return false;
      var anyPose = false;
      for (var i = 0; i < ks.length; i++){
        var p = ks[i] && ks[i].pose;
        if (!p) continue;
        anyPose = true;
        var pv = p.pelvis;
        if (!pv) return false;
        if (Math.abs(pv[0]) > 0.05 || Math.abs(pv[1]) > 0.05 || Math.abs(pv[2]) > 0.05) return false;
      }
      return anyPose;
    }catch(e){ return false; }
  }
  // Engine frame: +X forward, +Z left, Y up from the floor. Clip frame:
  // +Z forward, +X left, Y up from the pelvis. Conversion (no sign flips):
  //   (x, y, z)_engine = (z_clip, y_clip + pelvisRest, x_clip)
  function rebaseClip(name, clip, via){
    try{
      if (!clip || clip.__mvRebased || clip.__mvSkipped) return false;
      // ZONE EXCLUSION (v1.0.4, hardened v1.0.6): ZONE_* clips are ground moves — slides,
      // rolls, vaults into/out of the ring — whose pelvis belongs near the
      // floor. Lifting them to standing height (0.90) makes their feet
      // unreachable (ZONE_SLIDE_IN_A feet sit ~1.3 m from the pelvis) and
      // one-sided (both feet forward of the pelvis), so the fighter falls
      // backward during the entrance — both fighters ragdolled at staging
      // in every v1.0.0–v1.0.3 run. The base game's pelvis-at-floor
      // playback is stable and roughly right for a slide/roll (body low),
      // so ZONE clips are left unrebased. Marked __mvSkipped so the
      // sweeper doesn't retry them every 2 s. Case-insensitive (v1.0.6):
      // a clip is stored under both its KEY and its base name, and the
      // base form may differ in case.
      if (name && String(name).toUpperCase().indexOf('ZONE_') === 0){
        if (!clip.__mvSkipped){ clip.__mvSkipped = 'zone-ground-move'; ST.skippedZone = (ST.skippedZone || 0) + 1; }
        return false;
      }
      if (!isPelvisRelative(clip)) return false;
      var rest = pelvisRest();
      clip.__mvOrig = clip.keys;
      var out = [];
      for (var i = 0; i < clip.keys.length; i++){
        var k = clip.keys[i];
        var nk = {};
        for (var f in k) if (f !== 'pose') nk[f] = k[f];
        var pose = k.pose;
        var np = null;
        if (pose){
          np = {};
          for (var j in pose){
            var v = pose[j];
            if (!v || v.length < 3) { np[j] = v; continue; }
            var y = v[1] + rest;
            if (y < 0) y = 0; // nothing lives below the floor in engine frame
            np[j] = [v[2], y, v[0]];
          }
        }
        nk.pose = np;
        out.push(nk);
      }
      clip.keys = out;
      clip.__mvRebased = true;
      ST.rebased++;
      try{ // v1.0.7: bounded rebase-event log (which clip, when, via what)
        ST.rebaseLog.push({t: Math.round(nowMs() - ST.installedAt), name: name, via: via || 'sweep'});
        if (ST.rebaseLog.length > 100) ST.rebaseLog.splice(0, ST.rebaseLog.length - 100);
      }catch(e){}
      if (ST.rebasedNames.length < 200 && ST.rebasedNames.indexOf(name) < 0) ST.rebasedNames.push(name);
      return true;
    }catch(e){ warn('rebase failed for', name, e); return false; }
  }
  function rebaseNow(via){
    var checked = 0, did = 0;
    try{
      var clips = (typeof STUDIO !== 'undefined' && STUDIO && STUDIO.clips) ? STUDIO.clips : null;
      if (!clips) return {checked: 0, rebased: 0};
      for (var name in clips){
        checked++;
        if (rebaseClip(name, clips[name], via)) did++;
      }
    }catch(e){ warn('rebaseNow', e); }
    return {checked: checked, rebased: did};
  }
  function restoreClips(){
    var n = 0;
    try{
      var clips = (typeof STUDIO !== 'undefined' && STUDIO && STUDIO.clips) ? STUDIO.clips : null;
      if (!clips) return 0;
      for (var name in clips){
        var c = clips[name];
        if (c && c.__mvRebased && c.__mvOrig){
          c.keys = c.__mvOrig;
          delete c.__mvRebased;
          n++;
        }
      }
    }catch(e){ warn('restoreClips', e); }
    ST.restored += n;
    return n;
  }

  // ============ 1b. LOAD-TIME REBASE HOOK (#7, v1.0.6) ============
  // The 2s sweeper used to be the only rebase path. Under load it fires
  // ~19x late, so a clip loaded mid-fight drove 2-3 frames unrebased and
  // then jumped +0.90m mid-pose when the sweep hit it — throwing both
  // fighters down at fight start (bisection: rebase-off stages CLEAN).
  // The hook rebases each clip in loadClipFor's .then() — a microtask, so
  // it runs before any frame task can sample the clip. The sweeper stays
  // as a backstop for clips that arrive through other paths.
  var _origLoadClipFor = null;
  function installLoadHook(){
    try{
      if (typeof window.loadClipFor !== 'function') return false;
      if (window.loadClipFor.__movement){ ST.loadHook = true; return true; }
      var orig = window.loadClipFor;
      _origLoadClipFor = orig;
      var w = function(name){
        var p = orig.apply(this, arguments);
        // Derive the clip key exactly as loadClipFor does (the ZONE
        // exclusion keys off it).
        var key = '';
        try{ key = String(name || '').replace(/\.fbx$/i, '').toUpperCase().replace(/[^A-Z0-9]/g, '_'); }catch(e){}
        function rb(clip){ try{ if (clip) rebaseClip(key, clip, 'hook'); }catch(e){} return clip; }
        if (p && typeof p.then === 'function') return p.then(rb);
        return rb(p);
      };
      w.__movement = 1;
      window.loadClipFor = w;
      ST.loadHook = true;
      return true;
    }catch(e){ warn('installLoadHook', e); return false; }
  }

  // ============ 1c. STUDIO.clips PROXY (#7, v1.0.7) ============
  // v1.0.6's load hook was NOT enough: the v1.0.6 verification still
  // ragdolled P1 at staging (rag=true/false). loadClipFor is only ONE of
  // many clip paths — bulk JSON loads (core.json, procedural_clips.json,
  // authored_clips.json, DATA.clips), the FBX library loader, localStorage
  // restores and clip derivations all assign directly to STUDIO.clips,
  // bypassing the hook, and the sweeper then rebases them up to ~75 s wall
  // late, MID-POSE. The Proxy's set trap rebases the clip BEFORE the
  // assignment lands, so EVERY path is covered deterministically. Hook +
  // sweeper stay as defense in depth (a stale reference to the pre-Proxy
  // object, or a wholesale STUDIO.clips reassignment, bypasses the Proxy
  // — the watchdog re-installs it if it is dropped).
  var _clipsProxy = null;
  function installClipsProxy(){
    try{
      if (typeof STUDIO === 'undefined' || !STUDIO || !STUDIO.clips) return false;
      if (typeof Proxy === 'undefined') return false;
      if (_clipsProxy && STUDIO.clips === _clipsProxy){ ST.clipsProxy = true; return true; }
      var target = STUDIO.clips;
      var proxy = new Proxy(target, {
        set: function(t, k, v){
          try{ if (v && typeof v === 'object') rebaseClip(String(k), v, 'proxy'); }catch(e){}
          t[k] = v;
          return true;
        }
      });
      _clipsProxy = proxy;
      STUDIO.clips = proxy;
      ST.clipsProxy = true;
      return true;
    }catch(e){ warn('installClipsProxy', e); return false; }
  }

  // ============ 2. SPRING3.step REPLACEMENT (#3 + #4 target-space) ============
  var _origStep = null;
  function installSpringStep(){
    try{
      if (typeof Spring3 === 'undefined' || !Spring3.prototype || !Spring3.prototype.step) return false;
      if (Spring3.prototype.step.__movement) return true;
      _origStep = Spring3.prototype.step;
      var replacement = function(dt, halfLife, owner){
        if (ST.disabled) return _origStep.call(this, dt, halfLife, owner);
        if (isNaN(dt) || !dt) dt = 0.016;
        if (isNaN(halfLife) || !halfLife) halfLife = 0.07;
        dt = Math.min(dt, 0.05); // clamp big frames so springs stay calm

        var targetX = this.tgt.x;
        var targetY = this.tgt.y;
        var targetZ = this.tgt.z;

        // --- LOCALIZED BONE COLLISION IMPULSE BUFFER (verbatim) ---
        if (owner) {
          if (!owner.traumaBuffer) owner.traumaBuffer = {};
          var _tbName = this.name || 'joint';
          if (!owner.traumaBuffer[_tbName]) {
            owner.traumaBuffer[_tbName] = new THREE.Vector3(0, 0, 0);
          }
          owner.traumaBuffer[_tbName].lerp(new THREE.Vector3(0, 0, 0), dt * 8);
          var activeTrauma = owner.traumaBuffer[_tbName];
          targetX += activeTrauma.x;
          targetY += activeTrauma.y;
          targetZ += activeTrauma.z;
        }

        // --- BANNON_MOVEMENT: target-space balance (cause #4) ---
        // The pose phase rewrites this.tgt every frame, so the target must
        // be adjusted HERE, at the moment of use. Pelvis/chest/head only:
        // shift the spring target toward the stance foot when the pelvis
        // drifts past the deadzone. Plus run lean and clip-bob restore.
        if (CFG.balance && isMatchLive() && owner && owner.J && !owner.ragdoll &&
            (this.name === 'pelvis' || this.name === 'chest' || this.name === 'head')){
          try{
            var _J = owner.J;
            if (_J.pelvis && _J.pelvis.pos && _J.ftL && _J.ftL.pos && _J.ftR && _J.ftR.pos){
              var _pel = _J.pelvis.pos, _fL = _J.ftL.pos, _fR = _J.ftR.pos;
              var _sx, _sz;
              var _plL = !!owner._plL, _plR = !!owner._plR;
              if (_plL && !_plR){ _sx = _fL.x; _sz = _fL.z; }
              else if (_plR && !_plL){ _sx = _fR.x; _sz = _fR.z; }
              else { _sx = (_fL.x + _fR.x) / 2; _sz = (_fL.z + _fR.z) / 2; }
              var _ex = _sx - _pel.x, _ez = _sz - _pel.z;
              var _em = Math.sqrt(_ex * _ex + _ez * _ez);
              var _dz = CFG.balanceDeadzone;
              if (_em > _dz){
                var _pull = Math.min((_em - _dz) * CFG.balanceGain, CFG.balanceMax);
                var _k = _pull / _em;
                var _af = (typeof owner._mvAF === 'number') ? owner._mvAF : 1;
                var _w = this.name === 'pelvis' ? 1 : (this.name === 'chest' ? 0.7 : 0.5);
                targetX += _ex * _k * _af * _w;
                targetZ += _ez * _k * _af * _w;
              }
              if (this.name === 'chest' && owner._mvRunF > 0.05){
                targetX += CFG.runLean * owner._mvRunF; // local +X = forward
              }
              if (this.name === 'pelvis' && owner._clipDriveAt &&
                  (nowMs() - owner._clipDriveAt) < 120 &&
                  (owner.state === 'walk' || owner.state === 'run')){
                var _dip = (window.LOCO && window.LOCO.stepOsc && window.LOCO.stepOsc.dip) || 0.085;
                targetY -= Math.abs(Math.cos(owner.walkPhase || 0)) * _dip;
              }
            }
          }catch(_e){ /* balance is assist-only; never break the spring */ }
        }

        // --- PROPORTIONAL DERIVATIVE MUSCLE TORQUE (verbatim except hl) ---
        // BANNON_MOVEMENT (cause #3): the old _HL_MAP hard-coded every
        // joint's half-life and killed the state half-lives, the _JHL
        // gradient and CLIP_HL_MUL. The passed halfLife is live now.
        var hl = Math.max(halfLife || 0.07, CFG.hlFloor);
        var freq = 1.0 / Math.max(hl, 0.001);
        // Apply fatigue natively
        var staminaMult = (owner && owner.stamina !== undefined) ? Math.max(0.2, Math.min(1.0, owner.stamina / (owner.maxStamina || 100))) : 1.0;
        var muscleFreq = freq * Math.sqrt(staminaMult);
        var safeDt = Math.min(dt, 0.033);

        // Exact analytical critically damped integration (unconditionally stable, 0 jitter)
        var omega = 2.0 * Math.PI * muscleFreq;
        var expTerm = Math.exp(-omega * safeDt);

        var diffX = targetX - this.pos.x;
        var diffY = targetY - this.pos.y;
        var diffZ = targetZ - this.pos.z;

        var cX = diffX + this.vel.x * safeDt;
        var cY = diffY + this.vel.y * safeDt;
        var cZ = diffZ + this.vel.z * safeDt;

        this.pos.x = targetX - (diffX + omega * cX * safeDt) * expTerm;
        this.pos.y = targetY - (diffY + omega * cY * safeDt) * expTerm;
        this.pos.z = targetZ - (diffZ + omega * cZ * safeDt) * expTerm;

        this.vel.x = (this.vel.x - omega * omega * cX * safeDt) * expTerm;
        this.vel.y = (this.vel.y - omega * omega * cY * safeDt) * expTerm;
        this.vel.z = (this.vel.z - omega * omega * cZ * safeDt) * expTerm;

        // velocity cap — prevents single-frame lunges on state transitions
        var _MV = 7.0; if(this.vel.x>_MV)this.vel.x=_MV;else if(this.vel.x<-_MV)this.vel.x=-_MV; if(this.vel.y>_MV)this.vel.y=_MV;else if(this.vel.y<-_MV)this.vel.y=-_MV; if(this.vel.z>_MV)this.vel.z=_MV;else if(this.vel.z<-_MV)this.vel.z=-_MV;
        // FIX: safety net — if any prior frame's bad state already produced a NaN/Infinity position
        // (from this or any other code path), snap back to the target instead of permanently propagating
        // a broken joint forever. Cheap, only triggers in the already-broken case.
        if (!isFinite(this.pos.x) || !isFinite(this.pos.y) || !isFinite(this.pos.z)){
          this.pos.x = targetX; this.pos.y = targetY; this.pos.z = targetZ;
          this.vel.x = 0; this.vel.y = 0; this.vel.z = 0;
        }

        // BIOMECHANICAL CLAMP: after integration, keep hinge joints within anatomical range.
        if(this.name){
          var L = JOINT_LIMITS[this.name];
          if(L){ var dy = this.pos.y - this.tgt.y; var cdy = clampJointBend(this.name, dy); if(cdy !== dy){ this.pos.y = this.tgt.y + cdy; this.vel.y *= 0; } }
        }
      };
      replacement.__movement = 1;
      Spring3.prototype.step = replacement;
      return true;
    }catch(e){ warn('installSpringStep', e); return false; }
  }

  // ============ 3. GAIN SCHEDULE — GB applyedForce (#5b) ============
  var AIR_STATES = {dive: 1, vault: 1, climb: 1, midrope: 1, perch: 1, falling: 1, apron: 1, ropeexit: 1};
  var ROCKED_STATES = {hurt: 1, stun: 1, stumble: 1, flinch: 1, stagger: 1};
  function afTarget(f, state){
    if (f.ragdoll || state === 'down' || state === 'pinnedDown' || (f.hp !== undefined && f.hp <= 0)) return 0.1;
    if (AIR_STATES[state] || (f.airLift || 0) > 0.05) return 0.5;
    if (ROCKED_STATES[state] || (f._staggerT || 0) > 0) return 0.5;
    return 1.0;
  }
  function afUpdate(f, dt){
    var cur = (typeof f._mvAF === 'number') ? f._mvAF : 1;
    var tgt = afTarget(f, f.state || 'idle');
    var next = (tgt < cur) ? tgt : Math.min(1, cur + 0.5 * dt); // drop instantly, recover +0.5/s
    f._mvAF = next;
    return next;
  }

  // Gate-transition reset (v1.0.9, kept in v1.2.0 minus the settle window):
  // discard stale per-fighter state on the false->true combat-gate edge.
  // _mvRootV tracked the entrance slide all through the gate-closed window
  // (below the teleport threshold); in v1.0.11 that stale velocity fed
  // rootFF at the bell, and in v1.2.0 it would corrupt the stride/gait
  // math instead — same reset, same edge. _mvSup is dropped (it otherwise
  // persists across matches). The settle window is GONE: it served
  // impulseBalance's velocity prediction only, and impulseBalance is
  // delegated to ACTIVERAGDOLL. Called from postUpdate on the edge.
  function gateTransitionReset(f){
    var rv = f._mvRootV; if (rv){ rv.x = 0; rv.z = 0; }
    f._mvSup = null;
    ST.gateResets = (ST.gateResets || 0) + 1;
  }

  // ============ 4. PER-FRAME POST-UPDATE (gait, guards, gate reset) ============
  // v1.2.0: impulseBalance / rootFeedforward / footPin REMOVED — their jobs
  // moved into BANNON_ACTIVERAGDOLL (SIMBICON balance + root-motion drive +
  // motor foot placement). The v1.0.11 order-fight (rootFF's setLinvel
  // wiping 40% of balance's impulse every frame) cannot recur: exactly ONE
  // system drives each body. What remains here is gait math, the velocity
  // governor, the ragdoll clamp, recoil, and the gate-transition reset.
  function governor(f){
    // #13: cap every _ar/_rk body velocity so no solver excursion can
    // ever reach launch speeds again.
    try{
      if (!CFG.launchGuards) return;
      var sets = [f._ar, f._rk];
      for (var s = 0; s < sets.length; s++){
        var set = sets[s];
        if (!set || !set.byName) continue;
        for (var name in set.byName){
          var b = set.byName[name];
          if (!b || !b.linvel) continue;
          var v = b.linvel();
          if (!v || !finite3(v.x, v.y, v.z)){
            // A poisoned body can't be fixed by scaling (Infinity x 0 = NaN,
            // NaN stays NaN) — leave it alone and log once.
            badVal('governor-linvel', f, {body: name, v: v});
            continue;
          }
          var sp = Math.sqrt(v.x * v.x + v.y * v.y + v.z * v.z);
          if (!isFinite(sp)){ badVal('governor-speed', f, {body: name, v: v, sp: sp}); continue; }
          if (sp > CFG.maxLinvel){
            var k = CFG.maxLinvel / sp;
            if (!isFinite(k) || k <= 0){ badVal('governor-k', f, {body: name, k: k, sp: sp}); continue; }
            b.setLinvel({x: v.x * k, y: v.y * k, z: v.z * k}, true);
            ST.govClamps++;
          }
          if (b.angvel){
            var w = b.angvel();
            if (!w || !finite3(w.x, w.y, w.z)){ badVal('governor-angvel', f, {body: name, w: w}); continue; }
            var ws = Math.sqrt(w.x * w.x + w.y * w.y + w.z * w.z);
            if (!isFinite(ws)){ badVal('governor-wspeed', f, {body: name, w: w, ws: ws}); continue; }
            if (ws > CFG.maxAngvel){
              var k2 = CFG.maxAngvel / ws;
              if (!isFinite(k2) || k2 <= 0){ badVal('governor-k2', f, {body: name, k2: k2, ws: ws}); continue; }
              b.setAngvel({x: w.x * k2, y: w.y * k2, z: w.z * k2}, true);
              ST.govClamps++;
            }
          }
        }
      }
    }catch(e){ /* guard-only */ }
  }

  function ragdollClamp(f){
    // #13: clamp the ragdoll root AND every V joint to the arena box.
    // This is the fix for the z-axis clamp bug at updateRagdoll's tail:
    // f.z was assigned after _zoneClamp(), so Z was never clamped.
    // ZONE-CONTACT FIX: the Y floor was a hardcoded -0.5 — a mat-era
    // constant that predates the measured ringside floor (-1.0668). It ran
    // in postUpdate AFTER updateRagdoll, so it lifted every ring-out body
    // back up to exactly -0.5 no matter what the settle/pin did (the
    // pelvis sat at -0.5 in every baseline run, and the pin's -0.847 was
    // undone by this clamp every frame — J kept -0.847, V read -0.5).
    // The floor is now the rest surface under each joint (position truth:
    // table/steps tops included), minus 0.02 so impact compression is not
    // teleported and the P2 clamp keeps doing the exact placement.
    try{
      if (!CFG.launchGuards || !f.V) return;
      // ZONE-CONTACT FIX: the arena box was arenaHalf()+1.5 (~4.48) — but
      // the ringside zones extend past it (barricade face 6.03, announce
      // table far edge 7.199), so ring-out bodies were clamped at z/x
      // ~4.44 and never reached the barricade (5.55) or the table
      // (6.525). The box now covers the measured staging extents + margin.
      var bx = 6.6, bz = 7.7;
      var clamped = false;
      for (var n in f.V){
        var p = f.V[n];
        if (!p || !p.pos) continue;
        var c = false;
        if (p.pos.x > bx){ p.pos.x = bx; c = true; } else if (p.pos.x < -bx){ p.pos.x = -bx; c = true; }
        if (p.pos.z > bz){ p.pos.z = bz; c = true; } else if (p.pos.z < -bz){ p.pos.z = -bz; c = true; }
        var _yFloor = (typeof window.bannonRestYAt === 'function') ? window.bannonRestYAt(p.pos.x, p.pos.z) - 0.02 : -1.09;
        if (p.pos.y > 3.5){ p.pos.y = 3.5; c = true; } else if (p.pos.y < _yFloor){ p.pos.y = _yFloor; c = true; }
        if (c){ if (p.old){ p.old.x = p.pos.x; p.old.y = p.pos.y; p.old.z = p.pos.z; } clamped = true; }
      }
      if (f._zoneClamp) f._zoneClamp();
      else { f.x = clamp(f.x, -arenaHalf(), arenaHalf()); f.z = clamp(f.z, -arenaHalfZ(), arenaHalfZ()); }
      if (clamped) ST.launchClamps++;
    }catch(e){ /* guard-only */ }
  }

  function strikeRecoil(f, dt, af){
    // GB-style: once per attack as the phase crosses 0.35, the chest takes
    // a small impulse opposite facing. Sells the hit; the servo settles it.
    try{
      if (CFG.recoil <= 0) return;
      var ap = f.attackPhase || 0;
      var prev = f._mvLastAP || 0;
      f._mvLastAP = ap;
      if ((f.state || 'idle') !== 'attack') return;
      if (prev < 0.35 && ap >= 0.35){
        var B = f._ar && f._ar.byName;
        var torB = B && B.torso;
        if (!torB) return;
        var fw = {x: Math.cos(f.facing || 0), z: -Math.sin(f.facing || 0)};
        try{ if (typeof f.forward === 'function') fw = f.forward(); }catch(e){}
        var m = torB.mass() || 1;
        if (!isFinite(m) || m <= 0) m = 1;
        var rx = -fw.x * CFG.recoil * m * af, rz = -fw.z * CFG.recoil * m * af;
        if (!isFinite(rx) || !isFinite(rz)){ badVal('recoil', f, {rx: rx, rz: rz, fw: fw, m: m, af: af}); return; }
        torB.applyImpulse({x: rx, y: 0, z: rz}, true);
        ST.recoils++;
      }
    }catch(e){ /* assist-only */ }
  }

  function postUpdate(f, dt, pre){
    ST.lastPost = nowMs();
    // Idempotency: if a second copy of this wrapper is in the chain (a
    // re-wrap racing the harness re-arm), the duplicate runs within the
    // same 2ms — skip it so the gait math runs exactly once per frame.
    var t = nowMs();
    if (f._mvPostAt && (t - f._mvPostAt) < 2) return;
    f._mvPostAt = t;
    try{
      var state = f.state || 'idle';
      var af = afUpdate(f, dt);
      var inMatch = isMatchLive(); // v1.0.5: physics layers are match-only
      // --- gate-transition reset (v1.0.9) ---
      // The bisect proved the staging knockdown needs BOTH impulse-balance
      // AND root feedforward (balance-off CLEAN, rootff-off CLEAN, full
      // RAGGED): at the bell, rootFF blends the pelvis toward _mvRootV —
      // which tracked the ENTRANCE slide all through the gate-closed window
      // (below the 10 m/s teleport threshold, so the guard never fired) —
      // while impulseBalance chases a support point computed from
      // entrance-pose feet. Either layer alone is absorbable; together they
      // tip the body over quietly (govClamps 11, teleports 0 — a tip, not a
      // throw). So on the false->true edge, discard the stale state BEFORE
      // the root-velocity update below runs (it would otherwise blend the
      // stale velocity once more toward the real one and keep most of it).
      // _mvLivePrev undefined counts as false, so the first postUpdate of
      // a session (or a fighter whose update did not run during the
      // entrance) resets too — harmless, its state is fresh anyway.
      var _wasLive = f._mvLivePrev === true;
      if (inMatch && !_wasLive) gateTransitionReset(f);
      f._mvLivePrev = inMatch;
      // --- root velocity (smoothed) ---
      var px = f.x || 0, pz = f.z || 0;
      var dpx = px - pre.x, dpz = pz - pre.z;
      var frameDist = Math.sqrt(dpx * dpx + dpz * dpz);
      // TELEPORT GUARD (v1.0.3): the entrance, menu resets and staging move
      // the root metres in one frame. That is NOT root motion — feeding it
      // forward yanked the pelvis at the ±8 m/s clamp and threw both
      // fighters down before the bell (v1.0.2 repro: rag=true/true at
      // staging). Legit root speed tops out ~5.1 m/s (2K falls); anything
      // over 10 m/s in one frame is a teleport: reset the smoothed velocity,
      // skip the feedforward and the gait advance for this frame.
      var frameSpeed = frameDist / Math.max(dt, 0.001);
      var teleported = frameSpeed > 10;
      if (teleported) ST.teleports = (ST.teleports || 0) + 1;
      var rv = f._mvRootV || (f._mvRootV = {x: 0, z: 0});
      if (teleported){ rv.x = 0; rv.z = 0; }
      else {
        var ivx = clamp(dpx / dt, -8, 8), ivz = clamp(dpz / dt, -8, 8);
        rv.x += (ivx - rv.x) * 0.5; rv.z += (ivz - rv.z) * 0.5;
      }
      var speed = Math.sqrt(rv.x * rv.x + rv.z * rv.z);
      // --- run-force ramp (GB: 0 -> 1 at 1/s) ---
      var rf = f._mvRunF || 0;
      if (state === 'run' && speed > 0.5) rf = Math.min(1, rf + dt);
      else rf = Math.max(0, rf - dt);
      f._mvRunF = rf;
      // --- distance-coupled gait (#6) ---
      if (CFG.distGait && inMatch && !f.ragdoll && pre.state === state &&
          (state === 'walk' || state === 'run') && !teleported){
        var dist = Math.min(frameDist, 0.5); // belt-and-braces: never advance >0.5m/frame
        var stride = f._mvStride || 0.28;
        if (dist > 0.0005){
          // One full gait cycle (2pi) covers 2 strides — hipDrop is
          // |cos(walkPhase)|, 2 dips/cycle, one per footfall — so one pi
          // per stride: dPhase = dist * pi / stride. (v1.0.0–v1.0.4 used
          // 2pi*0.62 = 3.896, 24% too fast — the stance fraction has no
          // place in the phase rate.)
          f.walkPhase = pre.wp + (dist / stride) * Math.PI;
        } else {
          f.walkPhase = pre.wp; // blocked: hold the legs, don't march in place
        }
      }
      // v1.2.0: impulse layers REMOVED (delegated to BANNON_ACTIVERAGDOLL).
      // This postUpdate never touches a Rapier body except through the
      // governor (a clamp, not a drive) and the recoil impulse.
      if (inMatch){
        governor(f);
        if (f.ragdoll) ragdollClamp(f);
      }
      strikeRecoil(f, dt, af);
    }catch(e){
      ST.errs++;
      ST.lastErr = String(e && e.message || e);
      if (ST.errs <= 3) warn('postUpdate', e);
    }
  }

  // ============ 5. WRAPS ============
  var _origUpdate = null;
  function installUpdateWrap(){
    try{
      if (typeof Fighter === 'undefined' || !Fighter.prototype || !Fighter.prototype.update) return false;
      var FP = Fighter.prototype;
      if (FP.update.__movement) { ST.updateWrapInstalled = true; return true; }
      var orig = FP.update;
      _origUpdate = orig;
      var w = function(dt){
        if (ST.disabled || ST.errs > 20) return orig.apply(this, arguments);
        var f = this;
        var sdt = (typeof dt === 'number' && isFinite(dt) && dt > 0) ? dt : 0.016;
        sdt = Math.max(0.001, Math.min(sdt, 0.1)); // floor: a near-zero dt would blow up the impulse math (mass/dt)
        var pre = {x: f.x || 0, z: f.z || 0, wp: f.walkPhase || 0, state: f.state || 'idle'};
        var r = orig.apply(this, arguments);
        postUpdate(f, sdt, pre);
        return r;
      };
      w.__movement = 1;
      FP.update = w;
      ST.updateWrapInstalled = true;
      return true;
    }catch(e){ warn('installUpdateWrap', e); return false; }
  }

  var _origRagdoll = null;
  function installRagdollWrap(){
    try{
      if (typeof Fighter === 'undefined' || !Fighter.prototype || !Fighter.prototype.updateRagdoll) return false;
      var FP = Fighter.prototype;
      if (FP.updateRagdoll.__movement) return true;
      var orig = FP.updateRagdoll;
      _origRagdoll = orig;
      var w = function(dt){
        var r = orig.apply(this, arguments);
        if (!ST.disabled) ragdollClamp(this);
        return r;
      };
      w.__movement = 1;
      FP.updateRagdoll = w;
      return true;
    }catch(e){ warn('installRagdollWrap', e); return false; }
  }

  var _origFootIK = null;
  function installFootIKWrap(){
    try{
      if (typeof Fighter === 'undefined' || !Fighter.prototype || !Fighter.prototype.solveFootIK) return false;
      var FP = Fighter.prototype;
      if (FP.solveFootIK.__movement) return true;
      var orig = FP.solveFootIK;
      _origFootIK = orig;
      var w = function(dt, walking){
        if (ST.disabled || !CFG.strideFix || !walking ||
            !window.LOCO || !window.LOCO.footPlant || !window.LOCO.stepOsc){
          return orig.apply(this, arguments);
        }
        var f = this;
        var rv = f._mvRootV;
        var speed = rv ? Math.sqrt(rv.x * rv.x + rv.z * rv.z) : 0;
        var so = window.LOCO.stepOsc;
        var wm = (typeof f.wantMove === 'number') ? Math.abs(f.wantMove) : 1;
        var runMul = (f.state === 'run') ? 1.35 : 1.0;
        var gait = f._gaitCadence || 1;
        var phaseRate = (so.rate || 6.2) * (1 + wm * (so.speedScale || 0.5)) * runMul * gait;
        var stanceFrac = window.LOCO.footPlant.stanceFrac || 0.62;
        var stanceTime = stanceFrac * 2 * Math.PI / Math.max(phaseRate, 0.5);
        var stride = speed * stanceTime;
        stride = stride / clamp(gait, 0.5, 1.5); // heavy gaits keep longer steps
        stride = clamp(stride, CFG.strideMin, CFG.strideMax);
        f._mvStride = stride;
        var fp = window.LOCO.footPlant;
        var saved = fp.stride;
        fp.stride = stride;
        try { return orig.apply(this, arguments); }
        finally { fp.stride = saved; }
      };
      w.__movement = 1;
      FP.solveFootIK = w;
      return true;
    }catch(e){ warn('installFootIKWrap', e); return false; }
  }

  // v1.2.0: installStepARWrap REMOVED — RK_STAND servo-authority scaling is
  // obsolete now that BANNON_ACTIVERAGDOLL replaces the servo with PD motors
  // (the strength dial supersedes it). The non-live entrance path runs the
  // original stepAR at its default authority, which is the proven-safe
  // behaviour. Only the active-ragdoll brick touches BPHYS.stepAR now, so
  // the two bricks' watchdogs cannot fight over it.
  var _origRopes = null;
  function installRopesWrap(){
    try{
      if (typeof window.coupleRopes !== 'function') return false;
      if (window.coupleRopes.__movement) return true;
      var orig = window.coupleRopes;
      _origRopes = orig;
      var w = function(f, dt){
        var r = orig.apply(this, arguments);
        if (!ST.disabled && CFG.launchGuards && f){
          // #13: the rope rebound flip had no clamp after it — a fast
          // knockdown could amplify through it. Cap at the game's own
          // knockdown-velocity ceiling.
          var cx = clamp(f.vx || 0, -CFG.ropeVelMax, CFG.ropeVelMax);
          var cz = clamp(f.vz || 0, -CFG.ropeVelMax, CFG.ropeVelMax);
          if (cx !== (f.vx || 0) || cz !== (f.vz || 0)) ST.ropeClamps++;
          f.vx = cx; f.vz = cz;
          if (f._zoneClamp) f._zoneClamp();
        }
        return r;
      };
      w.__movement = 1;
      window.coupleRopes = w;
      return true;
    }catch(e){ warn('installRopesWrap', e); return false; }
  }

  // ============ 6. SOLVER ITERATIONS ============
  var _solverTimer = null, _solverTries = 0;
  function solverTick(){
    if (CFG.solverIters <= 0){ if (_solverTimer) clearInterval(_solverTimer); return; }
    try{
      var w = window.__bpw;
      if (w && w.integrationParameters){
        if (w.integrationParameters.numSolverIterations !== CFG.solverIters){
          w.integrationParameters.numSolverIterations = CFG.solverIters;
          ST.solverSet = CFG.solverIters;
        }
        if (_solverTimer) clearInterval(_solverTimer);
        return;
      }
    }catch(e){ ST.solverErr = String(e); if (_solverTimer) clearInterval(_solverTimer); return; }
    if (++_solverTries > 120 && _solverTimer) clearInterval(_solverTimer); // 2 min, then stop
  }

  // ============ 7. INSTALL ORCHESTRATION ============
  var _sweepTimer = null, _watchTimer = null;
  function watchdogTick(){
    if (ST.disabled) return;
    // Re-wrap loadClipFor if another brick replaced it wholesale (v1.0.6:
    // the load-time rebase hook must survive).
    if (CFG.rebase && typeof window.loadClipFor === 'function' && !window.loadClipFor.__movement) installLoadHook();
    // Re-install the STUDIO.clips Proxy if it was dropped wholesale (v1.0.7).
    if (CFG.rebase && typeof STUDIO !== 'undefined' && STUDIO && STUDIO.clips && STUDIO.clips !== _clipsProxy) installClipsProxy();
    if (!ST.updateWrapInstalled){ installUpdateWrap(); return; }
    // Heartbeat: postUpdate stamps ST.lastPost every frame while a fight
    // runs. If it goes stale for 10s, my wrapper fell out of the chain
    // (someone reassigned update wholesale) — re-wrap once (capped at 3).
    // The harness re-arm keeps my wrapper INSIDE the chain, so a fresh
    // heartbeat means "do nothing" even though I'm not outermost.
    var inFight = false;
    try{ inFight = (window.gameState === 'fight') || (window.fighters && window.fighters.length > 0); }catch(e){}
    if (inFight && ST.lastPost && (nowMs() - ST.lastPost > 10000) && ST.rewraps < 3){
      ST.rewraps++;
      ST.updateWrapInstalled = false;
      installUpdateWrap();
    }
  }
  function installAll(){
    var res = {};
    res.spring = CFG.stiffness ? installSpringStep() : 'skipped';
    res.stepAR = 'delegated to BANNON_ACTIVERAGDOLL';
    res.ragdoll = installRagdollWrap();
    res.footIK = installFootIKWrap();
    res.ropes = installRopesWrap();
    if (CFG.rebase){
      res.clipsProxy = installClipsProxy();
      res.loadHook = installLoadHook();
      var r0 = rebaseNow('install');
      res.rebase0 = r0;
      // core.json bulk load (boot): rebase the moment it lands, not on
      // the next sweep — it arrives through direct assignment, not
      // loadClipFor, so the hook never sees it.
      try{
        if (window.__coreClipsReady && typeof window.__coreClipsReady.then === 'function'){
          window.__coreClipsReady.then(function(){ if (!ST.disabled && CFG.rebase) rebaseNow(); });
        }
      }catch(e){}
      if (!_sweepTimer) _sweepTimer = setInterval(function(){
        if (ST.disabled) return;
        ST.sweeps++;
        rebaseNow();
      }, CFG.sweepMs);
    }
    if (!_solverTimer) _solverTimer = setInterval(solverTick, 1000);
    if (!_watchTimer) _watchTimer = setInterval(watchdogTick, 5000);
    // The update wrap installs LATE (2.5s): the STATE_CLIP / BANNON_BASES /
    // studio-bridge bricks arm via polling (250-900ms) and wrap update too.
    // Installing after them puts this brick OUTSIDE their wraps, so the
    // pre-state snapshot sees the whole chain's input.
    setTimeout(function(){ if (!ST.disabled) installUpdateWrap(); }, 2500);
    return res;
  }

  function selfTest(){
    var checks = [];
    function chk(name, ok, detail){ checks.push({name: name, ok: !!ok, detail: detail || ''}); }
    // Rebase math on a synthetic pelvis-relative clip.
    var syn = {keys: [
      {t: 0, pose: {pelvis: [0, 0, 0], chest: [0, 0.40, 0], ftL: [0.10, -1.00, 0.30], hdL: [-0.20, -0.50, 0.40]}},
      {t: 0.5, pose: {pelvis: [0, 0, 0], chest: [0, 0.41, 0.01], ftL: [0.12, -0.95, -0.30], hdL: [-0.22, -0.48, 0.38]}}
    ]};
    chk('detect pelvis-relative', isPelvisRelative(syn) === true);
    rebaseClip('__selftest__', syn);
    var p0 = syn.keys[0].pose;
    chk('rebase pelvis -> [0,0.90,0]',
      Math.abs(p0.pelvis[0]) < 0.01 && Math.abs(p0.pelvis[1] - 0.90) < 0.01 && Math.abs(p0.pelvis[2]) < 0.01,
      JSON.stringify(p0.pelvis));
    chk('rebase foot (0.10,-1.00,0.30) -> (0.30,0.00,0.10)',
      Math.abs(p0.ftL[0] - 0.30) < 0.01 && Math.abs(p0.ftL[1]) < 0.01 && Math.abs(p0.ftL[2] - 0.10) < 0.01,
      JSON.stringify(p0.ftL));
    chk('rebase hand (-0.20,-0.50,0.40) -> (0.40,0.40,-0.20)',
      Math.abs(p0.hdL[0] - 0.40) < 0.01 && Math.abs(p0.hdL[1] - 0.40) < 0.01 && Math.abs(p0.hdL[2] + 0.20) < 0.01,
      JSON.stringify(p0.hdL));
    // Engine-frame clip must NOT be rebased.
    var eng = {keys: [
      {t: 0, pose: {pelvis: [0, 0.94, 0], ftL: [0.05, 0.02, 0.15]}},
      {t: 0.5, pose: {pelvis: [0, 0.92, 0], ftL: [0.06, 0.02, 0.16]}}
    ]};
    chk('engine-frame clip untouched', isPelvisRelative(eng) === false);
    // ZONE_ clips must NOT be rebased (v1.0.4: ground moves, pelvis low).
    var zone = {keys: [
      {t: 0, pose: {pelvis: [0, 0, 0], ftL: [0.47, -0.33, 0.32]}},
      {t: 0.5, pose: {pelvis: [0, 0, 0], ftL: [0.50, -0.30, 0.35]}}
    ]};
    chk('ZONE_ clip skipped', rebaseClip('ZONE_SLIDE_IN_A', zone) === false && !zone.__mvRebased && zone.__mvSkipped === 'zone-ground-move');
    // AF state machine.
    chk('AF grounded = 1.0', afTarget({state: 'walk'}, 'walk') === 1.0);
    chk('AF airborne = 0.5', afTarget({state: 'dive'}, 'dive') === 0.5);
    chk('AF rocked = 0.5', afTarget({state: 'stun'}, 'stun') === 0.5);
    chk('AF ragdoll = 0.1', afTarget({ragdoll: true, state: 'down'}, 'down') === 0.1);
    var afF = {state: 'walk', _mvAF: 0.1};
    afUpdate(afF, 1.0);
    chk('AF recovers +0.5/s', Math.abs(afF._mvAF - 0.6) < 0.01, String(afF._mvAF));
    // arVPos: _arV entries are {pos, old, pinned}, not plain vectors (v1.0.2
    // root cause — reading .x directly gave undefined -> NaN impulse).
    var _arV1 = arVPos({pos: {x: 1, y: 2, z: 3}, old: {x: 0, y: 0, z: 0}, pinned: false});
    chk('arVPos reads .pos', _arV1 && _arV1.x === 1 && _arV1.y === 2 && _arV1.z === 3);
    var _arV2 = arVPos({x: 4, y: 5, z: 6});
    chk('arVPos tolerates plain vector', _arV2 && _arV2.x === 4 && _arV2.y === 5);
    chk('arVPos null-safe', arVPos(null) === null && arVPos({}) === null);
    // v1.0.9 gate-transition reset (kept in v1.2.0 minus the settle window):
    // stale root velocity + support cache are discarded on the false->true
    // gate edge. The settle window + the v1.0.10 support guard served
    // impulseBalance only, which is delegated to ACTIVERAGDOLL in v1.2.0.
    var _gf = {_mvRootV: {x: 3, z: -4}, _mvSup: {x: 1, z: 2}};
    var _grBefore = ST.gateResets || 0;
    gateTransitionReset(_gf);
    chk('gate reset zeroes root vel', _gf._mvRootV.x === 0 && _gf._mvRootV.z === 0);
    chk('gate reset drops support cache', _gf._mvSup === null);
    chk('gate reset counted', (ST.gateResets || 0) === _grBefore + 1);
    chk('settleMs kept as no-op', CFG.settleMs === 1000);
    chk('supMaxDist kept as no-op', CFG.supMaxDist === 1.5);
    // Wrap presence.
    try{ chk('Spring3.step wrapped', typeof Spring3 !== 'undefined' && Spring3.prototype.step.__movement === 1); }catch(e){ chk('Spring3.step wrapped', false, String(e)); }
    try{ chk('BPHYS.stepAR owned by active ragdoll', !!(window.BPHYS && window.BPHYS.stepAR && window.BPHYS.stepAR.__activeragdoll === 1)); }catch(e){ chk('BPHYS.stepAR owned by active ragdoll', false, String(e)); }
    try{ chk('solveFootIK wrapped', typeof Fighter !== 'undefined' && Fighter.prototype.solveFootIK.__movement === 1); }catch(e){ chk('solveFootIK wrapped', false, String(e)); }
    try{ chk('updateRagdoll wrapped', typeof Fighter !== 'undefined' && Fighter.prototype.updateRagdoll.__movement === 1); }catch(e){ chk('updateRagdoll wrapped', false, String(e)); }
    try{ chk('coupleRopes wrapped', !!(window.coupleRopes && window.coupleRopes.__movement === 1)); }catch(e){ chk('coupleRopes wrapped', false, String(e)); }
    try{ chk('loadClipFor wrapped', !!(window.loadClipFor && window.loadClipFor.__movement === 1)); }catch(e){ chk('loadClipFor wrapped', false, String(e)); }
    try{ chk('STUDIO.clips proxied', typeof STUDIO !== 'undefined' && STUDIO && STUDIO.clips === _clipsProxy); }catch(e){ chk('STUDIO.clips proxied', false, String(e)); }
    chk('update wrap installed', ST.updateWrapInstalled === true, ST.updateWrapInstalled ? 'yes' : 'no (arms at 2.5s)');
    var ok = true;
    for (var i = 0; i < checks.length; i++) if (!checks[i].ok) ok = false;
    return {ok: ok, checks: checks};
  }

  window.BANNON_MOVEMENT = {
    __installed: true,
    version: '1.2.0',
    isMatchLive: isMatchLive,
    cfg: CFG,
    stats: function(){
      var afs = [];
      try{
        if (window.fighters) for (var i = 0; i < window.fighters.length; i++){
          var f = window.fighters[i];
          afs.push({name: f.name || ('P' + (i + 1)), af: f._mvAF, state: f.state, stride: f._mvStride});
        }
      }catch(e){}
      var gate = null;
      try{ gate = { combatLive: (typeof window !== 'undefined') ? window.__combatLive : undefined,
                    matchLive: (typeof window !== 'undefined') ? window.__matchLive : undefined,
                    gate: isMatchLive() }; }catch(e){}
      return {
        disabled: ST.disabled, rebased: ST.rebased, rebasedNames: ST.rebasedNames.slice(),
        restored: ST.restored, sweeps: ST.sweeps, gate: gate,
        govClamps: ST.govClamps, launchClamps: ST.launchClamps, ropeClamps: ST.ropeClamps,
        teleports: ST.teleports || 0, skippedZone: ST.skippedZone || 0,
        gateResets: ST.gateResets || 0,
        recoils: ST.recoils, errs: ST.errs, lastErr: ST.lastErr,
        badVals: ST.badVals, lastBad: ST.lastBad,
        updateWrapInstalled: ST.updateWrapInstalled, rewraps: ST.rewraps,
        solverSet: ST.solverSet, solverErr: ST.solverErr, loadHook: ST.loadHook,
        clipsProxy: ST.clipsProxy, rebaseLogLen: ST.rebaseLog.length,
        lastRebase: ST.rebaseLog.slice(-5), fighters: afs
      };
    },
    rebaseNow: rebaseNow,
    restoreClips: restoreClips,
    disable: function(){ ST.disabled = true; restoreClips(); log('disabled'); },
    enable: function(){
      ST.disabled = false;
      installAll();
      rebaseNow();
      log('enabled');
    },
    selfTest: selfTest
  };

  if (!OFF_AT_LOAD){
    var _res = installAll();
    log('installed v1.2.0', JSON.stringify(_res));
  } else {
    log('OFF via window.BANNON_MOVEMENT_OFF — nothing installed');
  }
})();
// === BANNON_MOVEMENT — END ===
