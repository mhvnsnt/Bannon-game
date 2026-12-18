#!/usr/bin/env python3
"""Sync the Endorphin pull-over into the game, idempotently.

1. Splice tools/endorphin/endo_brick.js (with physics_variance.cjs verbatim
   at its placeholder) into tools/retarget/bricks/BANNON_ANIMFIX.js between
   ENDO markers, before the install section.
2. Inject the ANIMFIX brick into BANNON_v150.html + BANNON_v150.src.html
   (same contract as tools/retarget/inject_animfix.py).
3. Apply the grapple-delivery physics-variance hook to both HTML files
   (identical text; marker-guarded). Source core intact through contact;
   variance applies post-contact at the _slam build point only.
4. cp BANNON_v150.html index.html (parity law: index is a byte copy).

Locomotion untouched. window.ENDORPHIN_PHYSICS=false restores old delivery.
"""
import pathlib, shutil, sys

ROOT = pathlib.Path(__file__).resolve().parents[2]
BRICK = ROOT / 'tools/retarget/bricks/BANNON_ANIMFIX.js'
ENDO = (ROOT / 'tools/endorphin/endo_brick.js').read_text()
PHYS = (ROOT / 'tools/endorphin/physics_variance.cjs').read_text()
BEGIN = '  // ENDO:BEGIN (canonical: tools/endorphin/endo_brick.js; sync: tools/endorphin/sync_endo_brick.py)'
END = '  // ENDO:END'
section = BEGIN + '\n' + ENDO.replace('/*__PHYSICS_VARIANCE__*/', PHYS.rstrip('\n')).rstrip('\n') + '\n' + END + '\n'

brick = BRICK.read_text()
if BEGIN in brick and END in brick:
    a = brick.index(BEGIN); b = brick.index(END) + len(END) + 1
    brick = brick[:a] + section + brick[b:]
else:
    anchor = '  // ── install: outermost updateFighterModel wrapper'
    assert anchor in brick, 'install anchor missing'
    brick = brick.replace(anchor, section + anchor, 1)
BRICK.write_text(brick)
print('brick spliced', len(section), 'bytes')

ABEGIN = '<!-- BANNON_ANIMFIX:BEGIN (canonical: tools/retarget/bricks/BANNON_ANIMFIX.js; inject: tools/retarget/inject_animfix.py) -->'
AEND = '<!-- BANNON_ANIMFIX:END -->'
block = ABEGIN + '\n<script>\n' + brick.rstrip('\n') + '\n</script>\n' + AEND + '\n'

HOOK_ANCHOR = "  basePow = Math.round(basePow * (variant.powMul||1) * (isBridge?1.12:1));\n"
HOOK = HOOK_ANCHOR + """  // ENDORPHIN PHYSICS VARIANCE (2026-12-18 pull-over): source core intact
  // through entry/contact; post-contact carry/lift/impact vary with entry
  // angle (lateral aim), torque (craneTwist) and both fighters' stamina —
  // same move, different delivery, never canned. Identity at neutral.
  // window.ENDORPHIN_PHYSICS=false restores exact old delivery.
  var _endoVar = null;
  if (window.ENDORPHIN_PHYSICS !== false && window.BANNON_ENDO_PHYSICS){
    try {
      _endoVar = window.BANNON_ENDO_PHYSICS.vary({
        entryAngleDeg: _lateralAim * 35,
        entrySpeed: (this._endoEntrySpeed != null ? this._endoEntrySpeed : undefined),
        torqueNm: clamp(this.craneTwist || 0, -1.5, 1.5) * 26,
        attackerStamina01: clamp((this.stamina || 0) / (this.maxStamina || 100), 0, 1),
        defenderStamina01: clamp((opp.stamina || 0) / (opp.maxStamina || 100), 0, 1)
      });
      vH *= _endoVar.carry; vV *= _endoVar.lift; downImp *= _endoVar.downImpulse;
      this._endoVariance = _endoVar; opp._endoDownHold = _endoVar.downHold;
    } catch (e) { _endoVar = null; }
  }
"""

for name in ('BANNON_v150.html', 'BANNON_v150.src.html'):
    p = ROOT / name; s = p.read_text()
    assert ABEGIN in s and AEND in s, name + ' ANIMFIX markers missing'
    a = s.index(ABEGIN); b = s.index(AEND) + len(AEND) + 1
    s = s[:a] + block + s[b:]
    if 'ENDORPHIN PHYSICS VARIANCE' not in s:
        assert s.count(HOOK_ANCHOR) == 1, name + ' hook anchor count ' + str(s.count(HOOK_ANCHOR))
        s = s.replace(HOOK_ANCHOR, HOOK, 1)
        print('hook applied', name)
    else:
        print('hook already present', name)
    p.write_text(s)
    print('injected', name, len(block), 'bytes')

shutil.copyfile(ROOT / 'BANNON_v150.html', ROOT / 'index.html')
print('index.html = BANNON_v150.html (parity)')
