#!/usr/bin/env python3
"""inject_custom.py — inject Mars's custom mechanics into BOTH engine files.

Applies 14 edits to BANNON_v150.html and BANNON_v150.src.html, identically:
  (a) the BANNON_CUSTOM brick (canonical source: bricks/BANNON_CUSTOM.js),
      placed right after the K26 combat brick (which it builds on);
  (b) the __registerHit exposure (ground fighting calls the real hit path);
  (c) the action-button down-gate (stunned: mash; clear: fight from ground);
  (d) the playerAttack ground branch (keyboard path to ground fighting);
  (e) the zone-button LB-rise branch (C9: LB rises once the gauge clears);
  (f) the zone context label (ZONE: GET UP / ZONE: STUNNED while down);
  (g) the C8 momentum-gain rule, 7 sites (1.5x below the 50-point
      signature threshold — the rule the hit path already had, made uniform);
  (h) the C15 Cut Value accumulator in applyDamage's blood block.

Every edit is anchor-count-guarded: any anchor whose count is not exactly 1
in either file aborts the run with no files written. Run from the repo root:
    python3 tools/retarget/inject_custom.py [path/to/BANNON_v150.html]
    python3 tools/retarget/inject_custom.py --check   # anchor audit only
"""
import sys, os

HERE = os.path.dirname(os.path.abspath(__file__))

def load(p):
    with open(p, encoding='utf-8') as f:
        return f.read()

def custom_brick():
    body = load(os.path.join(HERE, 'bricks', 'BANNON_CUSTOM.js'))
    return ('\n<script>\n// BANNON · CUSTOM MECHANICS ON TOP (2026-11-22, working-game program lane (d))\n'
            '// Canonical source: tools/retarget/bricks/BANNON_CUSTOM.js — do not hand-edit\n'
            '// the brick below; edit the canonical file and re-run inject_custom.py.\n'
            + body + '\n</script>\n')

# ── (b) __registerHit exposure ──────────────────────────────────────────────
OLD_RH_AD = ("}\n"
             "\n"
             "function applyDamage(opp, dmg, attacker, move, forceDown){")
NEW_RH_AD = ("}\n"
             "\n"
             "// CUSTOM MECHANICS (C11): ground fighting calls the real hit path.\n"
             "// registerHit is a top-level function in this script block, so it is\n"
             "// already reachable as window.registerHit — this alias is belt-and-\n"
             "// braces for any load order where the live one is wrapped or missing.\n"
             "window.__registerHit = registerHit;\n"
             "\n"
             "function applyDamage(opp, dmg, attacker, move, forceDown){")

# ── (c) action-button down-gate ─────────────────────────────────────────────
OLD_GATE = ("      if (window.__stunMash && fighters && fighters[0] && fighters[0].isDown()){ window.__stunMash(fighters[0]); return; }  "
            "// v154: mash any action to fight the stun clock")
NEW_GATE = ("      // CUSTOM MECHANICS (C9/C11): downed + stunned = mash the gauge (consume the press);\n"
            "      // downed + gauge clear = fight from the ground (fall through to playerAttack).\n"
            "      // Without the brick, the old behaviour stands (mash only).\n"
            "      if (window.BANNON_CUSTOM && fighters && fighters[0]){ if (window.BANNON_CUSTOM.gateDownButton(fighters[0], kind)) return; }\n"
            "      else if (window.__stunMash && fighters && fighters[0] && fighters[0].isDown()){ window.__stunMash(fighters[0]); return; }  "
            "// v154: mash any action to fight the stun clock")

# ── (d) playerAttack ground branch ──────────────────────────────────────────
OLD_PAGUARD = ("function playerAttack(kind){\n"
               "  const p = fighters[0];\n"
               "  if (!p || p.ragdoll || p.state==='down') return;")
NEW_PAGUARD = ("function playerAttack(kind){\n"
               "  const p = fighters[0];\n"
               "  if (!p) return;\n"
               "  // CUSTOM MECHANICS (C9/C11): the downed fighter mashes out of the stun, then\n"
               "  // fights from the ground (up-kick / ground elbow / leg-grab trip). This is the\n"
               "  // choke point for the keyboard path (J/K/L call playerAttack directly, not\n"
               "  // through the touch handler's gate) — the brick decides mash vs fight.\n"
               "  if (p.ragdoll || p.state==='down'){\n"
               "    if (window.BANNON_CUSTOM){ window.BANNON_CUSTOM.groundFight(p, kind); return; }\n"
               "    return;\n"
               "  }")

# ── (e) zone-button LB-rise ─────────────────────────────────────────────────
OLD_ZONEFIRE = ("    const fire = (e)=>{\n"
                "      e.preventDefault(); markTouch();\n"
                "      const p = fighters[0];\n"
                "      if (!p) return;\n"
                "      const ctx = getZoneContext();")
NEW_ZONEFIRE = ("    const fire = (e)=>{\n"
                "      e.preventDefault(); markTouch();\n"
                "      const p = fighters[0];\n"
                "      if (!p) return;\n"
                "      // CUSTOM MECHANICS (C9): ZONE is the LB equivalent, and while down it is\n"
                "      // the RISE button — once the stun/daze gauge has cleared, LB gets you off\n"
                "      // the ground. While stunned it does nothing (mash the face buttons first).\n"
                "      // While down, ZONE is rise-only: no pin/sub/whip fall-through.\n"
                "      if (p.isDown && p.isDown()){\n"
                "        if (window.BANNON_CUSTOM) window.BANNON_CUSTOM.riseFromGround(p);\n"
                "        btn.classList.add('armed'); setTimeout(()=>btn.classList.remove('armed'), 300);\n"
                "        return;\n"
                "      }\n"
                "      const ctx = getZoneContext();")

# ── (f) zone context label ──────────────────────────────────────────────────
OLD_ZONECTX = ("    function getZoneContext(){\n"
               "      const p = fighters[0];\n"
               "      if (!p) return 'ZONE';")
NEW_ZONECTX = ("    function getZoneContext(){\n"
               "      const p = fighters[0];\n"
               "      if (!p) return 'ZONE';\n"
               "      // CUSTOM MECHANICS (C9): while down, the label tells the player what LB does.\n"
               "      if (p.isDown && p.isDown()){\n"
               "        if (window.BANNON_CUSTOM && window.BANNON_CUSTOM.isClearToRise(p)) return 'ZONE: GET UP';\n"
               "        return 'ZONE: STUNNED';\n"
               "      }")

# ── (g) C8 momentum-gain rule (7 sites) ─────────────────────────────────────
# The signature half of the spirit meter fills 50% faster (owner spec). The
# hit path already did this inline (7.5 below 50 vs 5 above); these splices
# route every other in-match gain through the same one-function rule
# (window.__momGain, defined by the brick). The defensive ternary keeps the
# old amount if the brick ever fails to load, instead of throwing inside a
# hot path. Decay, spends, Crowd momentum and payback momentum are untouched.
OLD_COMBO = "  comboCount++; if(attacker) attacker.momentum=clamp((attacker.momentum||0)+4,0,100);"
NEW_COMBO = "  comboCount++; if(attacker) attacker.momentum=clamp((attacker.momentum||0)+(window.__momGain?window.__momGain(attacker,4):4),0,100);"
OLD_HIT = "  if (attacker){ const _mg=((attacker.momentum||0)<50)?7.5:5; attacker.momentum = clamp((attacker.momentum||0) + _mg, 0, 100); }"
NEW_HIT = "  if (attacker){ attacker.momentum = clamp((attacker.momentum||0) + (window.__momGain?window.__momGain(attacker,5):5), 0, 100); }"
OLD_RUN = "  if (this.running) this.momentum = clamp(this.momentum + dt*9, 0, 100);"
NEW_RUN = "  if (this.running) this.momentum = clamp(this.momentum + (window.__momGain?window.__momGain(this,dt*9):dt*9), 0, 100);"
OLD_REBOUND = "    this.momentum = clamp(this.momentum+22, 0, 100);"
NEW_REBOUND = "    this.momentum = clamp(this.momentum+(window.__momGain?window.__momGain(this,22):22), 0, 100);"
OLD_IMPTAUNT = "    p.momentum = clamp((p.momentum||0)+5,0,100);   // impact-taunts still build a little momentum"
NEW_IMPTAUNT = "    p.momentum = clamp((p.momentum||0)+(window.__momGain?window.__momGain(p,5):5),0,100);   // impact-taunts still build a little momentum"
OLD_TAUNT = "    p.momentum = clamp((p.momentum||0)+(_crowd?9:7), 0, 100);"
NEW_TAUNT = "    p.momentum = clamp((p.momentum||0)+(window.__momGain?window.__momGain(p,(_crowd?9:7)):(_crowd?9:7)), 0, 100);"
OLD_REV = "      def.momentum=Math.min(100,(def.momentum||0)+16);"
NEW_REV = "      def.momentum=Math.min(100,(def.momentum||0)+(window.__momGain?window.__momGain(def,16):16));"

# ── (h) C15 Cut Value accumulator ───────────────────────────────────────────
OLD_BLOOD = ("      if (typeof announce === 'function') announce('BUSTED OPEN! bleeding from the head!', opp.opts && opp.opts.name || 'VIPER');\n"
             "    }\n"
             "  }")
NEW_BLOOD = ("      if (typeof announce === 'function') announce('BUSTED OPEN! bleeding from the head!', opp.opts && opp.opts.name || 'VIPER');\n"
             "    }\n"
             "  }\n"
             "  // CUSTOM MECHANICS (C15): hidden Cut Value — every head strike banks trauma\n"
             "  // toward a deterministic cut (Mars: \"just enough\" damage opens the cut); the\n"
             "  // random crit above is the other route. Threshold ~1200 impact units is\n"
             "  // roughly 6-8 solid head strikes; override with window.CUSTOM_CUT_THRESHOLD.\n"
             "  if (_struckPart === 'head'){\n"
             "    opp._cutValue = (opp._cutValue||0) + impactIntensity;\n"
             "    if (opp._cutValue > (window.CUSTOM_CUT_THRESHOLD||1200) && !opp.isBleeding){\n"
             "      opp.isBleeding = true;\n"
             "      if (typeof announce === 'function') announce('BUSTED OPEN! bleeding from the head!', opp.opts && opp.opts.name || 'VIPER');\n"
             "    }\n"
             "  }")

# ── (a) brick placement ─────────────────────────────────────────────────────
OLD_K26_END = "// === BANNON_K26_COMBAT — END ===\n\n</script>"

EDITS = [
    ('custom-brick', OLD_K26_END, lambda s: s + custom_brick()),
    ('registerHit-exposure', OLD_RH_AD, NEW_RH_AD),
    ('action-gate', OLD_GATE, NEW_GATE),
    ('playerAttack-ground', OLD_PAGUARD, NEW_PAGUARD),
    ('zone-lb-rise', OLD_ZONEFIRE, NEW_ZONEFIRE),
    ('zone-context-label', OLD_ZONECTX, NEW_ZONECTX),
    ('mom-combo', OLD_COMBO, NEW_COMBO),
    ('mom-hit', OLD_HIT, NEW_HIT),
    ('mom-run', OLD_RUN, NEW_RUN),
    ('mom-rebound', OLD_REBOUND, NEW_REBOUND),
    ('mom-impact-taunt', OLD_IMPTAUNT, NEW_IMPTAUNT),
    ('mom-taunt', OLD_TAUNT, NEW_TAUNT),
    ('mom-reversal', OLD_REV, NEW_REV),
    ('cut-value', OLD_BLOOD, NEW_BLOOD),
]

def apply(path, check_only=False):
    s = load(path)
    # idempotence: refuse to double-inject
    if 'BANNON_CUSTOM — BEGIN' in s:
        print(f"{path}: already injected, skipping")
        return s
    for name, old, new in EDITS:
        n = s.count(old)
        if n != 1:
            sys.exit(f"{path}: anchor '{name}' count {n} (want 1) — ABORTED, no files written")
    if check_only:
        print(f"{path}: all {len(EDITS)} anchors OK")
        return s
    for name, old, new in EDITS:
        rep = new(old) if callable(new) else new
        s = s.replace(old, rep)
    with open(path, 'w', encoding='utf-8') as f:
        f.write(s)
    print(f"{path}: injected ({len(EDITS)} edits)")
    return s

if __name__ == '__main__':
    args = [a for a in sys.argv[1:] if a != '--check']
    check_only = '--check' in sys.argv[1:]
    root = args[0] if args else '.'
    for fname in ('BANNON_v150.html', 'BANNON_v150.src.html'):
        apply(os.path.join(root, fname), check_only)
    print('done' if not check_only else 'anchor audit done')
