# Lane BE — targeting/mapping/IK for ALL new animations

Owner: "it's targeting mapping everything why aren't you using any of it
for the new animations" + facing each other, grip contact, receiver sync,
no floating, headed proof.

## Root causes found
- `BANNON_IK_GRIP` was NOT spliced into playable at all (0 occurrences).
- Previewer `contactFor` called `BANNON_CONTACT.resolve(pos,input,name)`
  but real API is `resolve({position,input,name})` / `evaluate({...})` —
  contact was silently wrong/fallback.
- Measured clips played attacker only; receiver never synced. Envelope
  receiver floated (lift before any grip, facing camera-ish poses).

## Built/wired
- `src/modules/BANNON_TARGETING.js`: planFor every move — family
  (chokeslam/stunner/powerbomb/suplex/back_grapple/grapple/strike/dive/
  submission/reversal), facing each other (front/back/grounded), spacing
  offset, grip pairs on real rig bones (J_Wrist_R->J_Neck throat grip etc),
  contact via `BANNON_CONTACT.evaluate` object signature, timeline
  approach->grip_lock->lift->contact->sell, receiverPose/attackerPose,
  ikSolve via BANNON_IK_GRIP.solve.
- No floating law: receiver Y rises only after grip lock (t>=.45) and
  only to family lift; grounded families clamped to mat; settles after
  contact.
- Previewer: envelope + measured both run receiver sync (measured =
  attacker clip tracks + targeting receiver), grip arm aim, fold bones
  (J_Spine2/J_Knee_L/R), replay log targeting+contact at contactAt,
  `api.lastTargeting` exposed.
- Match: `BANNON_GAMEPLAY_2K26.dispatch` attaches targeting plan+contact
  to ctx for every dispatched animation.
- Spliced IK+TARGETING+previewer into index.html / BANNON_v150.html /
  public/index.html on BD real-assets base (ec85fa1), no clobber.

## Gate
`tools/targeting/targeting_gate.cjs` **71/71 PASS** — 14 moves incl
Chokeslam 18 (2K17), Stunner 2 (2K15), F-5 5, Diving Headbutt 8:
plan+contact full tier, facing, no floating, lift grip-locked, real
grip bones, IK grip error <0.35m.

## Honest owed
- Headed proof: subagent cannot operate live browser; local headed
  Chromium under Xvfb blocked (/tmp 100% full, X socket cannot create;
  meta-chromium WebGL domain policy). Parent headed browser must capture
  `?moveset=1` and read `BANNON_MOVESET_PREVIEW.lastTargeting`.
- Per-clip receiver sync tracks still owed on decode (targeting sync is
  plan-driven, labelled); old-145 clip extraction owed.
— Muse Cape (lane BE)
