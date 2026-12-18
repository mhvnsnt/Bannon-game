'use strict';
/* BANNON_ENDO_PHYSICS — M-Endorphin physics-variance layer, pulled into Bannon
   (owner Dec 18 17:30/17:35 CST: animations clean like M-Endorphin, take the
   FIXED version + all clean source animations over, integrate fix
   animations/rig; running/walking good, targeting/weighting not good — do
   not regress locomotion).

   Standard (M-Endorphin STANDARD.md, Dec 17 22:15 owner verdict): source
   core intact through entry/contact; POST-CONTACT physics decides
   landing/aftermath/sell/get-up. Variance from entry angle, velocity,
   speed, torque, stamina/tiredness, mass. Same move, different delivery —
   never canned-identical, never a different move.

   This module is pure and deterministic: vary(input) -> multipliers the
   grapple delivery applies to its existing vH/vV/downImp/twist at the
   _slam build point (index.html grappleDeliver), plus down-hold and
   attacker-recovery factors for the aftermath. Identity at neutral input
   (angle 0, entry speed = reference, equal mass, full stamina, no torque),
   so wiring it in changes nothing until real entry conditions differ.
   window.ENDORPHIN_PHYSICS = false in game restores exact old delivery.

   UMD: node require() for harness/tests; in the browser the ANIMFIX brick
   carries this file verbatim between ENDO markers (sync_endo_brick.py)
   and it installs window.BANNON_ENDO_PHYSICS. */
(function (root, factory) {
  var api = factory();
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) root.BANNON_ENDO_PHYSICS = api;
})(typeof window !== 'undefined' ? window : null, function () {
  var clamp = function (v, lo, hi) { return Math.max(lo, Math.min(hi, v)); };
  var REF = { entrySpeed: 2.43, mass: 90 }; // Bannon run speed m/s; mid-roster kg

  /* input: {
       entryAngleDeg  signed angle between attacker travel and facing at
                      contact (0 = square-on; + = angled across body)
       entrySpeed     attacker ground speed at contact, m/s
       attackerMassKg, defenderMassKg
       torqueNm       signed twist torque at delivery (craneTwist scaled)
       attackerStamina01, defenderStamina01   1 = fresh, 0 = gassed
     }
     output multipliers, all bounded so a delivery can vary but never
     break: carry 0.55..1.45, lift 0.70..1.30, downImpulse 0.75..1.35,
     twist -1..1 (added to existing twist), downHold 0.80..1.60,
     recovery 0.85..1.45, deflectDeg -28..28 (carry direction rotation). */
  function vary(input) {
    var i = input || {};
    var ang = clamp(+i.entryAngleDeg || 0, -60, 60);
    var spd = clamp(i.entrySpeed == null ? REF.entrySpeed : +i.entrySpeed, 0, 6);
    var ma = clamp(+i.attackerMassKg || REF.mass, 50, 180);
    var md = clamp(+i.defenderMassKg || REF.mass, 50, 180);
    var tq = clamp(+i.torqueNm || 0, -40, 40);
    var sa = clamp(i.attackerStamina01 == null ? 1 : +i.attackerStamina01, 0, 1);
    var sd = clamp(i.defenderStamina01 == null ? 1 : +i.defenderStamina01, 0, 1);

    // Momentum the attacker brings vs the mass he has to move. Fresh legs
    // deliver it; a gassed attacker leaks it before contact.
    var momentum = (spd / REF.entrySpeed) * Math.sqrt(ma / md) * (0.72 + 0.28 * sa);
    // Square-on entry drives through; angled entry deflects the carry
    // across the body and sheds forward carry (cos falloff, M-Endorphin
    // physics-variance reel: +28deg angled variant carried off-line).
    var cosA = Math.cos(ang * Math.PI / 180);
    var carry = clamp(momentum * (0.55 + 0.45 * cosA), 0.55, 1.45);
    var deflectDeg = clamp(ang * 0.62 + tq * 0.35, -28, 28);
    // Lift needs leg drive: speed + fresh attacker; heavy defender resists.
    var lift = clamp(0.82 + 0.18 * (spd / REF.entrySpeed) * sa * Math.sqrt(ma / md), 0.70, 1.30);
    // Impact: momentum that did not deflect goes down into the mat; a tired
    // defender cannot brace, so more of it lands (looser sell).
    var downImpulse = clamp((0.80 + 0.20 * momentum * cosA) * (1.12 - 0.12 * sd), 0.75, 1.35);
    // Torque rotates the defender about his OWN pelvis axis (never orbits
    // the attacker — exact-pairing law), scaled down when gassed.
    var twist = clamp(tq / 40, -1, 1) * (0.65 + 0.35 * sa);
    // Aftermath: tired defender stays down longer; tired attacker recovers
    // slower. Fresh-vs-tired is a branch in the source data, and this is
    // the same axis applied continuously on top of the source core.
    var downHold = clamp(1.45 - 0.45 * sd, 0.80, 1.60);
    var recovery = clamp(1.38 - 0.38 * sa, 0.85, 1.45);
    return {
      carry: +carry.toFixed(4), lift: +lift.toFixed(4),
      downImpulse: +downImpulse.toFixed(4), twist: +twist.toFixed(4),
      deflectDeg: +deflectDeg.toFixed(2), downHold: +downHold.toFixed(4),
      recovery: +recovery.toFixed(4),
      momentum: +momentum.toFixed(4)
    };
  }

  /* Apply to a Bannon _slam-shaped delivery {vH, vV, downImp, twist}.
     Returns a NEW object; the source delivery numbers are never mutated
     in place, so the un-varied source core stays recoverable. */
  function applyToSlam(slam, input) {
    var v = vary(input);
    var out = {};
    for (var k in slam) out[k] = slam[k];
    out.vH = slam.vH * v.carry;
    out.vV = slam.vV * v.lift;
    out.downImp = slam.downImp * v.downImpulse;
    out.twist = clamp((slam.twist || 0) + v.twist * 0.6, -1.5, 1.5);
    out.endoVariance = v;
    return out;
  }

  return { vary: vary, applyToSlam: applyToSlam, REF: REF, version: '1.0.0' };
});
