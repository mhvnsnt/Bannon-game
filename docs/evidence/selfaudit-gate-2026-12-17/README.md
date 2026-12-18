# Self-audit gate — joint/clip/state discontinuity (2026-12-17)

Base: `mhvnsnt/Bannon-game` main `3e404042`. Fresh worktree, no other lane's tree touched.

## The problem, split in two

A proof video is not proof if the body is being reset under the camera.
Two different reset sources were conflated:

### Harness resets (`tools/harness/corefix_proof2.cjs`, before this lane)
1. Every idle capture frame rewrote both fighters' `x/z/root` to the staged spots.
2. Every frame re-dispatched `keydown` for the held key.
3. `press()` dispatched keydown twice (real keyboard + synthetic event).
4. Every non-grapple frame forced the opponent `state='idle'` (and zone/root).
5. The settle loop re-staged fighters up to 40 times, papering over any
   game-side centre reset instead of exposing it.
6. Camera `camPos/camLook` snapped to the midpoint every frame.
7. `process.env.ARENA_LOD` was read inside `page.addInitScript` (page
   context): it threw, was swallowed by try/catch, and the phone arena LOD
   was never set — the 14 MB raw arena loaded instead of the 5.2 MB shell.

Fix: staging once before capture (disclosed), real keyboard exactly once
per press/hold, opponent held only by the one-time `isPlayer` flag, settle
is observe-only with drift recorded, camera midpoint smoothed, env values
passed as the init-script argument. Same fixes in `corefix_proof2.cjs` and
the new `selfaudit_proof.cjs`.

### Game resets
1. **Key auto-repeat re-fired attacks.** `setupInput` keydown had no
   `e.repeat` guard: holding J/K/G (OS repeat) or any re-dispatched keydown
   called `playerAttack` again mid-animation — strike/grapple state and
   clip phase restarted under the player. 2K26: holding a button never
   re-triggers the move. Fixed in `BANNON_v150.src.html` (movement keys
   stay held via `keys[]`; actions fire once per press).
2. **Clip restart after a one-frame `want()` flicker (ANIMFIX).** A null
   want (state edge, clip still loading, clip-driven stamp) marked the
   current clip `out`; the same want returning next frame recreated it at
   phase 0. ANIMFIX v1.7.2 resumes the same hash+kind+act in place while
   it still carries weight (`ST.resumes` counts it).
3. **Locomotion threshold flip-flop (ANIMFIX).** Speed/angle hovering on
   the walk/jog/run/strafe boundaries swapped clips every few frames,
   churning blend weights. v1.7.2 adds hysteresis bands around the clip
   already playing.

## The permanent gate

`tools/harness/self_audit_gate.cjs` — pure analyzer over per-frame
telemetry sampled read-only from the running game
(`tools/harness/selfaudit_proof.cjs`: idle → walk → strafe → run → punch
combo → collar-and-elbow grapple → lift → throw, BANNON vs VIPER, 2K
arena, HUD + captions, fixed-step 1/30 capture disclosed on screen).

Checks, thresholds grounded in the game's own 2K26 setup (60 fps clips,
ANIMFIX fades 0.12–0.25 s, turn cap 7 rad/s, run clip native 4.37 m/s):
joint discontinuity/reset, clip phase restart/jump (loop wraps verified
against predicted wrap phase, so a restart cannot hide as a wrap), state
restart (same state, clock backwards, no input/stage/attack change),
blend-weight range/delta/prev-drop pops, root + model jumps, planted-foot
slide (median/p90), facing snap, bone stretch vs the body's own median
segment lengths, below-floor, NaN joints, and any harness write during
capture.

```
node tools/harness/self_audit_gate.cjs --self-test          # adversarial
node tools/harness/selfaudit_proof.cjs                      # proof + gate
node tools/harness/self_audit_gate.cjs <telemetry.json> [--strict]
```

Self-test plants every defect class in synthetic telemetry and requires
detection, plus clean/loop-wrap runs that must pass: **13/13 OK**
(2026-12-17, this lane).

## Proof run status

Headless capture on this VM repeatedly OOM-killed (SwiftShader +
parallel lanes; load 30–50, available RAM <1 GB at crash points) before
completing a full capture. Boot/bind/entrance and settle-observe were
reached; staged positions held with no harness writes (settle drift
recorded in run logs). The gate verdict on a complete capture and the
smooth proof video are **not yet claimed** — rerun
`node tools/harness/selfaudit_proof.cjs` when the VM has memory headroom;
exit code is the gate verdict, `gate.json`/`telemetry.json` land in
`OUT_DIR`. `NO_RENDER=1` runs telemetry+gate without canvas readback for
low-memory boxes.

## Still broken / not claimed
- No complete gate PASS on the live game yet (OOM above), no proof video
  from this lane yet.
- Arena preset still cycles RAW→BUC→NWC during boot/entrance in some
  runs (show rotation), rebuilding arenas — memory cost, not fixed here.
- Realtime FPS not measured by this lane (SwiftShader ≠ phone/GPU).
