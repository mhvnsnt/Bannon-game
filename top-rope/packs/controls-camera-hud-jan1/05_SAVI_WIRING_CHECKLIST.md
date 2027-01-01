# 05 — Savi wiring checklist (dispatch order + shipped-pad remap)

## Dispatch order (every input event)
1. Minigame state first: pin (RS Up kick-out / mash option / RT+Y resiliency / B rope break),
   submission wheel (RT/LT rotate, A boost), trading blows, ladder push-down mash.
2. Defense window: Y reversal/block/dodge, X/A/B breakers inside grab/combo.
3. RT chords: RT+A finisher/super, RT+X signature, RT+B submission, RT+Y payback, RT+D-padDown straps.
4. Grab state: X light grapple, A heavy grapple, B whip (hold = strong), LB drag, RB+dir carry positions.
5. Context: LB pickup/tag/release/door, RB climb/carry/instant-recovery, RS pin/lift/reposition
   (RT+RS when third-person camera ON), D-pad taunts/payback toggle, L3 stance, R3 target, View target/swap.
6. Owner layer where base is free: MOD chords, ZONE context, Apex contexts, taunt 4+1 (LT stationary),
   stun LB rise, grounded face buttons, dynamic-pin hold radial / misdirection / jog (PROPOSALS, owner word first).

## Shipped pad remap REQUIRED (current map is off 2K26)
Held shipped map (`assets/data/input_2k26_matrix.json` gamepad.buttons): LB=RUN, LT=DODGE/REV,
RT=FINISHER, Y=STRIKE+, View/L3=MOD, RS=Apex only. That overwrites base LB pickup/tag, LT run,
RT chords, Y reversal. Remap to base: LB pickup/tag/drag/release, LT run (+submission-wheel CCW),
RB climb/carry/instant-recovery, RT chord modifier (+wheel CW), Y reversal/block/dodge,
X light, A heavy, B grab/whip, D-pad taunts/payback, L3 stance, R3 target, View display/swap,
Menu pause, LS move, RS pin/lift/reposition/camera. Owner MOD moves to a chord/touch pill
(proposal: hold View or touch MOD pill; owner word), STRIKE+/FINISHER stay touch satellites
AND base chords keep working. In-match binding proof per semantic still owed (gate is
dispatch-level: BANNON_CONTROLS_GLASS 97/97, matrix 156 cells).

## Gates before calling done
- `tests/gate.cjs` in this pack (counts, sources, camera math, cage walls stay).
- In-match video proof: grab>light/heavy/whip, RT chords, breakers, pin/kick-out, submission
  wheel, carry 4 positions, weapon pickup/throw/setup, tag AI command, manager, referee,
  springboard lean>dive, cage door/climb — each input visibly firing its animation.
- Physical pad + touch device run (none verified yet).

— Muse Fringe
