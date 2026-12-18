# BANNON_EUPHORIA — active ragdoll + paired moves + clip timing

Lane j3d, working-game program, 2026-11-22. One brick
(`src/modules/BANNON_EUPHORIA.js`, v1.0.0), spliced as a tail brick into
both `BANNON_v150.html` and `BANNON_v150.src.html` by
`tools/retarget/inject_euphoria.py` (anchor-count-guarded; the #303
splice pattern — never a dist rebuild).

Three items, one layer, built ON TOP of the reconciled physics (PR #380:
movement v1.2.0 + AR v1.0.17). This layer CALLS the reconciled code —
the AR ghost, the AR strength dial, `propImpulseToFighter`, the engine's
grapple flow — and never reimplements or double-drives a body. One
physics, still.

## 1. Euphoria-style active ragdoll

The EUPHORIA catalogue in AR v1.0.17 listed Balance / BodyStiffness /
Stagger as LIVE and the rest as catalogue-only. This brick implements
five of them, all through two AR v1.0.18 seams (see
`docs/physics/PHYSICS_API.md` § AR v1.0.18):

- **The ghost hook.** `readGhost` calls `window.BANNON_AR_GHOST_HOOK(f, g)`
  after the ghost positions are read and before the dirs are derived, so
  the brick may override ghost joint targets and the motors, knee bend
  and balance all read the modified ghost coherently. Wrapping
  `animJoint` was rejected: render, hit-detection and grapples also read
  it.
- **The `_euphStiff` seam.** `strengthDial` multiplies by
  `f._euphStiff` (clamped [0, 10]) before the final clamp, so the brick
  can stiffen a downed fighter's struggle without touching the
  state-stiffness table.

Behaviours (all driven by a ticker that wraps `Fighter.prototype.update`
and only ever READS state — it never touches a physics body):

| Behaviour | Trigger | What it does |
|---|---|---|
| CatchFall / ArmsBrace | falling (`f._arDrive.fallen`, or pelvis linvel.y < −1.5 m/s) | Hands reach down/out (shoulder + out×0.25 + down×0.45), elbows to midpoints; brace weight ramps 0→1 over ~0.25 s; `_euphStiff` 1.3 |
| Writhe | state `down` + hp > 0 | Pelvis ±2 cm at 0.8 Hz, alternating arm twitches ±3 cm; `_euphStiff` 4 (0.05 × 4 = 0.2) |
| Stagger | entering `hurt` / `stumble` / `rocked` / `flinch` / `stun` | Shove via `AR.propImpulseToFighter(f, {x, 0.5, z}, 'torso')` away from the opponent (magnitude 3 + power×0.5, clamped [3, 10], default 6) + `f._staggerT = 0.4` |
| HeadDodge | opponent starts `attack` within 1.6 m (50% chance, 0.28 s) | Head −8 cm, chest −4 cm, chin tuck |

Still catalogue-only (seams documented, not implemented): Tackle,
FreeFall, Protect, Shield, ReachForBody, ReachForWorld, ArmsWindmill,
IdleAwake.

Kill switch: `window.BANNON_EUPHORIA_OFF = true` before load, or
`BANNON_EUPHORIA.disable()` (restores all originals).

## 2. Paired moves aligned by J_Opponent

Baked K26 clips are 19-bone POSITION clips, pelvis-anchored (pelvis is
constant [0, 0.9, 0] in every key) — root position/height is entirely
engine-owned, and J_Opponent is NOT in the baked pose keys (the
converter treats it as a MARKER bone). So the opponent track is
extracted from the SOURCE AnimIT clips as a NEW compact artifact — not a
re-bake of lane (a)'s clips:

- **Extractor:** `tools/retarget/extract_opponent_tracks.cjs` →
  `assets/moves/2k26/k26-opponent-tracks.json` (28 tracks, 380 KB).
- **Validation:** J_Opponent world position == VIC J_Root world position
  + a CONSTANT offset (≤0.2 mm deviation on all 8 native motions with
  VICs); relative yaw matches exactly at every probed frame. J_Opponent
  is a child of J_Root with identity rest, so its local t/q IS the
  victim's placement in attacker-root frame.
- **Root-snap hazard:** J_Root yaw can snap 180° in one frame when a
  character turns (the BODY stays continuous). The extractor computes
  J_Opponent WORLD position (FK with unstripped source J_Root) then
  re-expresses it in the anchor frame — snap-proof. Yaw likewise from
  WORLD quats, unwrapped (3 snaps removed by offset, not interpolation).
- **Height is NOT in J_Opponent:** 4022's J_Opp y is 0 for all frames
  AND the VIC J_Root y is 0 too — the suplex lift lives on J_Hips (PR
  #148's "J_Hips root motion"). Height comes from the VIC clip's J_Hips
  world Y via correct FK (rest + offset). Apexes from hips
  independently reproduce the manifest LIFT/DLV split frames exactly.
- **Coverage:** J_Opponent is PRESENT in 7 of 10 K26 grapple motions
  (15409, 4022, 50079 all 3 phases, 50005, 50378, 50552, 1294). ABSENT
  in 11753, 11752, 50199 — in BOTH the ATK and VIC clips, so no
  inversion is possible; those three use VIC-root synthesis
  (P_opp = VIC_root + T_const, T_const chosen so the track starts at the
  median native J_Opponent anchor). Breakers 130/132: ground-level
  tracks (no lift in a breaker). Clotheslines: no root tracks (the
  victim stands until hit); 650300B7's J_Opponent is a CHEST-HEIGHT aim
  marker, not a root track.

**The driver** wraps `_slamVictimKin` + `poseGrabbed` AFTER the original:
the original applies the VIC clip pose; the brick overrides ONLY the
victim's root placement from the track (x/z/facing/root), blending the
track in over the first 0.55 s of the lift to absorb the approach
mismatch. Track y is `null` when the height is procedural (the 50079
phase clips) — the brick then leaves root Y alone. Victim facing:
`victim_facing = attacker_facing − yawRel_three` (the x/z swap in
`threePosToJ` negates the yaw).

**The deliver path was broken — root cause, fixed in this lane.** Brick
71's `_slamVictimKin` wrapper drops `pos`/`f` when calling the original
(`_origSlamKin.call(this, by)`), so the base throws `TypeError: Cannot
read properties of undefined (reading 'x')` on EVERY deliver frame —
before setting the victim's x/z/facing/root and before applying the VIC
DELIVER clip. Verified with verbatim code slices
(`euphoria/slamkin_harness.cjs`). The fix is one line in both engine
files: `_origSlamKin.apply(this, arguments)` (brick 71's own code only
uses `by`). The brick CANNOT fix this by wrapping — the drop happens
inside brick 71's wrapper. The brick's `_slamVictimKin` wrap ALSO
try/catches the original (defense in depth) and re-applies the VIC
DELIVER clip itself when a track exists (idempotent if the base already
applied it).

**The 50079 finding (for lane (a) / coordinator).** The phase clips
bound by K26_COMBAT (9E3A0591/9E557491/9E557391) show a SUPINE victim
with a ground-referenced root (head 0.06 / hips 0.38 at the lift's end —
the upside-down carry SHAPE, root never leaves the floor). The FULL
465-frame pair (9E557591/3EBCC199) IS the true standing-grapple
powerbomb (standing 1.02 → apex 1.76 m at f171 → mat f295–300). The
phase binding is the right one for a powerbomb on a DOWNED opponent; the
full-clip binding is the right one from a standing grapple. The brick
supports both (tracks emitted for both); the binding choice is lane
(a)'s / the coordinator's call.

**Integration point:** the paired-move driver reads
`GRAPPLE_POSITIONS[].mocap` and is INERT until the K26 clips are bound
(lane (a)'s PR-2, BANNON_K26_COMBAT). It never binds clips itself. The
verification harness injects the K26_COMBAT brick to simulate PR-2's
landing.

## 3. Engine attack timing from the clip

- **Generator:** `tools/retarget/compute_contact_timing.cjs` →
  `assets/moves/2k26/k26-contact-timing.json` (5 strikes + 11 grapples).
- **Strikes:** contact phases from `k26-clip-roles.json` (contact frame
  + window; formula verified: (contact − window[0]) / (window[1] −
  window[0])). The timing resolver (wrapping `__resolveMoveClip`) writes
  `__authoredHits[m.name] = [{t}]` for the resolved clip, which the head
  engine's multi-hit path already reads. It deletes only entries IT set
  when the clip changes — never K26_COMBAT's or anyone else's.
- **Grapples:** release phases from the hips-impact/land computation
  (release = max(impact, land); the impact frame is peak fall speed with
  hips still ~0.87 m up, so the release fires when the victim ARRIVES at
  the mat). ALL before the hardcoded 0.5: 50079-full 0.423, 50199 0.232,
  4022 0.289, 15409 0.144, 50005 0.230, 11753 0.099, 50378 0.237, 50552
  0.382, 11752 0.154, 1294 0.291, 50079-phase-deliver 0.189. The engine
  currently holds the victim in the air 2–6× too long past the mat.
- **Release-phase edit:** `poseDeliver`'s mocap branch reads
  `BANNON_EUPHORIA.releasePhaseFor(_mcd.DELIVER)` instead of the
  hardcoded 0.5 (0.5 exactly when the Euphoria data is absent). The
  non-mocap branch keeps 0.5 (no bound clip). The move ends when the
  clip says it ends.
- **Marker method REJECTED for general use:** the J_Opponent marker
  reproduces the known contact only for the sliding clothesline (+2
  frames, where the marker is a chest-height aim point the arm sweeps
  within 0.15–0.30 m of). Chop errs +17 frames, back elbow +6 (the
  marker there is the opponent's ground-projected root, 0.8–1.2 m from
  the limb throughout); the two punch-reversal clips have no marker at
  all; the two other clothesline variants carry ground-level markers
  2.2–3.2 m away. Only the roles contacts and the hips-impact releases
  ship in v1.
- **Non-duplication:** crossing-based hit registration is lane (a)'s
  PR-2 — this lane does NOT duplicate it. The timing layer only feeds
  `__authoredHits` + the grapple release phase.

## Data files + shipping

| File | Size | Contents |
|---|---|---|
| `assets/moves/2k26/k26-opponent-tracks.json` | 380 KB | 28 opponent tracks (10 grapple motions × LIFT/DLV + 50079 phase clips + 130 + 4× 132), keyStep 2 |
| `assets/moves/2k26/k26-contact-timing.json` | 4.5 KB | 5 strike contacts + 11 grapple release phases |

Both are runtime-fetched by the brick (`fetch('assets/moves/2k26/...')`,
the engine's relative-fetch pattern) and ship explicitly:
`tools/hosting/build_deploy_tree.py` EXTRA_FILES lists both files, and
`scripts/bundle_apk_assets.cjs` bundles every JSON named literally in
the HTML (the brick's URLs are literal). The whole `assets/moves/2k26/`
dir must NOT go in WHOLE_DIRS — it holds ~500 MB of AnimIT source clips,
which are build inputs, not runtime assets. The brick works without the
data (procedural fallback / engine timing).

## Deliver-clock note

`_slamVictimKin` computes its own phase from the attacker's stateTime
(`clamp(by.stateTime/(0.72×((_deliverWin||0.66)/0.66)), 0, 1)`), within
9% of `poseDeliver`'s phase (0.72×(_deliverWin/0.66) vs _deliverWin), so
the track and release clocks effectively agree for mocap moves. The
brick's `driveDeliver` recomputes the phase with the base's formula.

## Verification

- Node: EUPHORIA selfTest 14/14, AR selfTest 51/51 (48/48 v1.0.17 + 3
  seam checks), track validator 15,970 checks / 0 failures, syntax sweep
  0 errors across both engine files (308 blocks each).
- Playwright (phone conditions, 412×915, CPU 4×, net 8/4 Mbps 100 ms
  RTT, real-rules matches): ragdoll stays balanced under
  strikes/grapples, paired moves connect via J_Opponent, hits land on
  the clip's timing. The harness injects the K26_COMBAT brick to
  simulate lane (a)'s PR-2 landing. Video proof in the PR body.

## What this layer does NOT do

- Does not bind clips (lane (a)'s PR-2 owns bindings).
- Does not convert clips or touch the baked clip bank.
- Does not implement crossing-based hit registration (lane (a)'s PR-2).
- Does not reimplement movement, AR, or any physics body drive.
- Does not change behaviour when BANNON_EUPHORIA is absent: the AR
  v1.0.18 seams are inert, the release phase is exactly 0.5, and the
  brick-71 fix restores the call the base was written for.
