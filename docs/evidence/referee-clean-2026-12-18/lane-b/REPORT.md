# Referee-clean lane B — getup writer race + toe grounding (2026-12-18)

Base d9ed3de: 414f proof, 2 toe below-floor fails (BANNON J_Toe_R -0.070 f325,
VIPER J_Toe_L -0.047 f225), variance getup hips snap / action prev phase jump /
pinnedDown neck pop. Gate thresholds unchanged (below-floor tol 0.035m/2f,
core joint 0.34m/f, joint 0.55m/f).

## Root causes fixed
- clipFace() sampled idle/getup clips at weight 1 onto live bones and never
  restored the pose, inside want() before drive() captured the crossfade base:
  getup-entry hips snap + pinnedDown neck pop, only while clips uncached.
  measureNormal() now snapshots/restores every bone exactly.
- Outgoing lock-driven clips kept their lock on handoff; a prev action/getup
  could be re-driven by the next clock (prev phase jump). retire() clears
  lock/rate/loop on every handoff path.
- No sole/toe grounding owned the failing states (engine contact, groundLock,
  antiSink, footIK all excluded them). Bounded soleGround() final pass:
  supported container lift cap 0.25m, lying ankle-IK raise cap 0.10m +
  transition lift cap 0.40m, airborne/climb excluded, ANIMFIX_SOLE=false off.
- Linear fade-out dropped prev weight 0.10->0 in one frame. Exponential decay,
  retire below w 0.02.
- Ragdoll flag stayed set while down/pinned: no clip owned the body, frozen
  carry pose hung ~0.95m up, pin writer snapped neck 0.44m/f. Down/pinned now
  hold the authored getup clip at rise-start; same clip advances through getup.
  Getup/react authority despite stale ragdoll flag; sole grounding in
  lying/getup/stumble/hurt/flinch despite the flag.
- Action resolver alternated clip names for one strike (cur/prev swap, frozen
  toe-up pose, exit toe swing 0.57m/f): one strike = one clip instance;
  action-exit loco/idle fade 0.6; depop hard rate while action fading.
- Loco pick flip-flop on strafe/backpedal boundary (prev w 0.04->0.70):
  12-frame loco dwell.
- Grapple receiver teleport at lift entry (root jump 0.39-0.45m): lift ease/
  settle timed on whole-grab stateTime, instant tether clamp, Euphoria track
  blend stale liftT0 + w=1 placement. Lift clock from stage entry; park/
  settle/tether step-capped 0.45m/s dt-clamped; Euphoria root step bounded
  0.015m/call, stale blend reset.
- Gate/harness: clip slot carries act instance id; phase compare skips
  different instances of the same pool hash (not a threshold change).
  Self-test PASS, all planted defect classes detected.
- Arm/limb cleanliness telemetry added to gate stats: armCrossDeep (both
  wrists >0.12m crossed), armBehind/limbBehind (wrist/elbow behind chest
  plane), floatFrames (both ankles >0.20m in idle/walk), jointLimitFrames
  (elbow/knee >175deg or <8deg).

## Proof (final code, NO_RENDER=1 BLOCK_HEAVY=1 telemetry)
- run23: 414f, lockup 1 / lift 44 / throw-down 79, GATE PASS 0 fail 0 warn.
  armCrossDeep B0/V0, limbBehind B23/V42, float B25/V2, limits B3/V7.
- run27: 414f, lockup 1 / lift 44 / throw-down 61, GATE PASS 0 fail 0 warn.
  armCrossDeep B0/V3, limbBehind B74/V22, float B25/V0, limits B0/V0.
- run28: 722f, lockup 1 / lift 44 / throw-down 61, GATE PASS 0 fail 1 warn.
  armCrossDeep B1/V7, limbBehind B118/V35, float B37/V7, limits B0/V5.
- Render proof (this folder): 411f mp4, lockup 1 / lift 44 / throw-down 61,
  GATE PASS 0 fail 1 warn, armCrossDeep B0/V0, limbBehind B38/V42.
  Realtime 1.66fps SwiftShader software rendering, not a GPU/phone verdict.
- Build: build_web --check up to date (38 modules), verify_parity PARITY OK
  (warnings: .github/workflows android.yml/pages.yml absent, workflows
  disabled). public/index.html was drifted from BANNON_v150.html at base;
  now byte-identical mirrors.

## Defects named (still present)
- Ring/mat/crowd in render proof are procedural/pale blocks and the referee
  is a stick figure: arena preset NWC_2K selected but arena2k status null in
  capture, fallback shows silently — NOT fail-loud yet (owner 10:40 law;
  arena lane owns restore + permanent no-procedural gate).
- limbBehind counts are high (arms behind chest plane in strike/grapple
  phases); deep X-cross is near zero outside grab/deliver. Behind-body arm
  fold needs the universal arm chain/pole audit, not closed here.
- floatFrames BANNON 22-37f both ankles >0.20m in idle/walk.
- VIPER back 3/4 to camera in idle/strafe; strafe lean reads bent-over.
- Variance: under heavy lane contention 3 runs never engaged (input timing,
  sim 61ms/step) and 1 OOM page crash; engaged runs above are the proof.
