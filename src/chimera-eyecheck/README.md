# Chimera eye-check fixes — Dec 26, 2026

Signed: Muse Fringe. Owner go-ahead Dec 26 14:18 CST (land all four
despite execution-risk flag) and 17:51 CST (eye-check proof lane).

Additive module `src/modules/BANNON_CHIMERA_EYECHECK.js`, spliced after
Wave 3 in `BANNON_v150.html` + `index.html`, manifest entry appended.
Zero deletions. Protected segments untouched (Iron Knuckle Punch,
Chokeslam, good collar-and-elbow). Broken Architect arena kept.

## Defects measured in the real entry point, and fixes

1. Chair grip: Wave 3 pose ran in updateZone, base pose overwrote both
   hands; held chair mesh parked at the right hand; the demand-loaded
   chair scene contains several chairs. Fix: pose re-applied after
   updateProcedural, logical chair and weapon item kept in sync, one
   folded chair isolated, scaled to 0.88 m, top frame rail placed
   through both wrist bones every frame (16 ms re-grip beats the
   weapons tracker). Grip targets measured [0.34,0.92,±0.21].
2. Cage: panel GLBs were missing from this repo (404; present in his
   Bannon archive, landed here with hashes in the lane report); cage
   group was orphaned by arena rebuilds and duplicate panel sets
   appended. Fix: bounded rebuild/dedupe watch. Climb pose double-
   lifted (joint Y + airLift) with hands ~0.5 m off the mesh; fix is
   local pose, root aligned to panel face (0.45 m stand-off), hands
   and toes on the panel plane, lift capped so feet meet the top
   rail, climb clip owns the body. Door open/escape verified live
   (probe10: open ok, escape ok, winner BANNON).
3. Pin cover: rig targets authored in the victim frame were written
   into the attacker local frame; leg-hook hand measured ~0.7 m from
   the knee. Fix: victim-frame -> world -> attacker-local transform,
   hook hand on the knee (gate round-trip error 0), victim shoulders
   pressed at mat height every frame.
4. Entrance: through-ropes leg fought base ropeexit completion
   (0.42 s + stale callback); apron leg walked upright through the
   height change. Fix: leg owns ropeexit duration, stale callback
   cleared, hands-on-apron climb pose. Live samples: FLOOR -> APRON
   -> RING, ends inside the ropes.

## Gates

Wave3 19/19, Wave3 selfTest 64/64, Wave2 28/28, EyeCheck 14/14.

## Honest remainder (owner eye / play-test)

Headless swiftshader staging is fragile (presentation phase, pin
settle physics, clip authority over arm bones): chair carry reads
with hands low in the harness stills and pin cover staging displaced
the attacker in two captures. The numeric grips/transforms are gated;
the look and feel verdict is the owner's on device. Proof media and
measurements live in the lane output folder named in AGENT_COMMS.
