#!/usr/bin/env python3
"""inject_k26_combat.py — inject the 2K26 combat wiring into BOTH engine files.

Applies 9 edits to BANNON_v150.html and BANNON_v150.src.html, identically:
  (a) the BANNON_K26_COMBAT brick (canonical source: bricks/BANNON_K26_COMBAT.js),
      placed right after the retarget brick (which defines wireClips2K26());
  (b) the BANNON_REACH shoulder-regex one-line fix (J_Shoulder_L/R never matched);
  (c) follow-up #4, ported from the v2-playtest-fixes lane (PR #241, still open):
      VULNERABLE drops idle/walk, and a pin 3-count declares the winner;
  (d) the submission tapout declares the winner (same guarded pattern as (c));
  (e) follow-up #5, ported: the AI reversal roll fires once per attack;
  (f) crossing-based hit registration (the 0.42-0.58 window is skipped at ~2fps);
  (g) the victim LIFT sync fix (victim LIFT phase from the attacker's stateTime,
      not the victim's grabTimer, which includes the stage-1 hold);
  (h) the BANNON_WARM splice (the K26 clipPool warms at match start);
  (i) the grapple watchdog + downed-fighter safety brick at end of file
      (canonical source: bricks/BANNON_WATCHDOG.js, ported from PR #241).

Every edit is anchor-count-guarded: any anchor whose count is not exactly 1 in
either file aborts the run with no files written. Run from the repo root:
    python3 tools/retarget/inject_k26_combat.py [path/to/BANNON_v150.html]
    python3 tools/retarget/inject_k26_combat.py --check   # anchor audit only
"""
import sys, os

HERE = os.path.dirname(os.path.abspath(__file__))

def load(p):
    with open(p, encoding='utf-8') as f:
        return f.read()

def k26_brick():
    body = load(os.path.join(HERE, 'bricks', 'BANNON_K26_COMBAT.js'))
    return ('\n<script>\n// BANNON · 2K26 COMBAT WIRING (2026-11-22, working-game program lane (a))\n'
            '// Canonical source: tools/retarget/bricks/BANNON_K26_COMBAT.js — do not hand-edit\n'
            '// the brick below; edit the canonical file and re-run inject_k26_combat.py.\n'
            + body + '\n</script>\n')

def watchdog_brick():
    body = load(os.path.join(HERE, 'bricks', 'BANNON_WATCHDOG.js'))
    return '\n\n' + body + '\n'

# ── (b) shoulder regex ──────────────────────────────────────────────────────
OLD_SHOULDER = "    shoulder:/(^|[^a-z])(upperarm|shoulder|arm)(l|r|left|right)?$/i,"
NEW_SHOULDER = ("    shoulder:/(^|[^a-z])(upperarm|shoulder|arm)[_\\- ]?(l|r|left|right)?$/i,  "
                "// 2K26 combat: allow the separator before the side — J_Shoulder_L/R never\n"
                "    // matched (the regex required the name to end in shoulder/arm + L/R with no\n"
                "    // underscore), so punch scale clamped to the 0.78 floor on EVERY 2K26 character")

# ── (c) follow-up #4 ────────────────────────────────────────────────────────
OLD_VULN = "var VULNERABLE = /^(stagger|stun|groggy|walk|idle|running|rebound|dazed|winded)$/i;"
NEW_VULN = ("var VULNERABLE = /^(stagger|stun|groggy|dazed|winded)$/i;  "
            "// v2-playtest (ported by 2K26 combat): a roll-up needs a genuinely hurt opponent —\n"
            "    // 'idle'/'walk' let the CPU roll up a man just standing there (run 6: P1 flattened 3x for walking up to the CPU)")
OLD_PIN = ("        if (refCount >= countTo && !escaped) {\n"
           "          victim.hp = 0;")
NEW_PIN = ("        if (refCount >= countTo && !escaped) {\n"
           "          victim.hp = 0;\n"
           "          // v2-playtest (ported by 2K26 combat): a 3-count IS the finish — declare the winner like every other KO path.\n"
           "          // Before this the pin zeroed hp without ending the match (no per-frame KO check exists),\n"
           "          // so the pinned fighter just lay at 0hp and regenerated (run 6: P1 pinned 3x, match never ended).\n"
           "          if (!victim._koTriggered){ victim._koTriggered = true; setTimeout(function(){ try{ declareWinner(attacker); }catch(e){} }, 1600); }")

# ── (d) tapout declares the winner ──────────────────────────────────────────
OLD_TAPOUT = ("          if (window.MATCH_SETUP && MATCH_SETUP.matchType==='SUBMISSION'){\n"
              "            if (victim.hp !== undefined) victim.hp = 0;\n"
              "            if (typeof announce === 'function') announce('TAP OUT', (attacker.opts&&attacker.opts.name)||'');")
NEW_TAPOUT = ("          if (window.MATCH_SETUP && MATCH_SETUP.matchType==='SUBMISSION'){\n"
              "            if (victim.hp !== undefined) victim.hp = 0;\n"
              "            // 2K26 combat: a tapout IS the finish — declare the winner like every other KO path\n"
              "            // (same guarded 1600ms delayed declare as the pin 3-count; without it the tapped-out\n"
              "            // fighter lay at 0hp and the match never ended).\n"
              "            if (!victim._koTriggered){ victim._koTriggered = true; setTimeout(function(){ try{ declareWinner(attacker); }catch(e){} }, 1600); }\n"
              "            if (typeof announce === 'function') announce('TAP OUT', (attacker.opts&&attacker.opts.name)||'');")

# ── (e) follow-up #5 ────────────────────────────────────────────────────────
OLD_REV = """    // AI reversal roll: defenders read the same window, chance scales with stamina
    for (const f of fighters){ if (!f || f.isPlayer || f.isDown()) continue;
      const atk=f.opponent&&f.opponent();
      if (atk && atk.state==='attack' && atk.attackData){ const ph=atk.attackPhase||0;
        if (ph>=0.10 && ph<=0.40 && Math.hypot(atk.x-f.x,atk.z-f.z)<=1.9 && (f._revCd||0)<=0){
          const chance=0.05 + 0.06*Math.min(1,(f.stamina||0)/(f.maxStamina||100));
          if (Math.random()<chance) window.__tryReversal(f);
        } } }"""
NEW_REV = """    // AI reversal roll: defenders read the same window, chance scales with stamina.
    // v2-playtest (ported by 2K26 combat): ONE roll per attack, not one per 90ms tick. This interval runs on REAL
    // time while the attack runs on GAME time (dt-clamped to 0.05s), so at 1fps the phase
    // window lasts 2-3 real seconds and the CPU rolled ~25 times per attack (~95% reversal
    // — run 7: both of P1's attacks reversed, zero hits landed). One roll per attack is
    // frame-rate independent and matches the 60fps phone behaviour (1-2 rolls).
    for (const f of fighters){ if (!f || f.isPlayer || f.isDown()) continue;
      const atk=f.opponent&&f.opponent();
      if (!atk || atk.state!=='attack' || !atk.attackData){ f._revRolledFor=null; continue; }
      const ph=atk.attackPhase||0;
      if (ph>=0.10 && ph<=0.40 && Math.hypot(atk.x-f.x,atk.z-f.z)<=1.9 && (f._revCd||0)<=0){
        if (f._revRolledFor!==atk.attackData){
          f._revRolledFor=atk.attackData;
          const chance=0.05 + 0.06*Math.min(1,(f.stamina||0)/(f.maxStamina||100));
          if (Math.random()<chance) window.__tryReversal(f);
        }
      } }"""

# ── (f) crossing-based hit registration ─────────────────────────────────────
OLD_HITS_DEF = "  var _hits = (m && m.hits && m.hits.length) ? m.hits"
NEW_HITS_DEF = ("  // CROSSING-BASED hit registration (2K26 combat, 2026-11-22): at ~2fps on a throttled phone the\n"
                "  // phase jumps 0.3+ per frame and the old `p in [0.42,0.58]` test was skipped outright — the strike\n"
                "  // whiffed with no hit at all. A hit now fires when the phase INTERVAL [prevP, p] crosses the\n"
                "  // contact, so a frame skip can never lose it. prevP resets to 0 when the phase wraps (a new attack).\n"
                "  var _prevP = (this._hitPrevP != null && p >= this._hitPrevP) ? this._hitPrevP : 0;\n"
                "  var _hits = (m && m.hits && m.hits.length) ? m.hits")
OLD_MULTI = "      if (p >= _h.t && p <= _h.t + 0.10 && !this._hitFlags[_hi]) {"
NEW_MULTI = "      if (p >= _h.t && _prevP <= _h.t + 0.10 && !this._hitFlags[_hi]) {"
OLD_SINGLE = "  } else if (p >= 0.42 && p <= 0.58 && !this.hitLanded) {"
NEW_SINGLE = "  } else if (p >= 0.42 && _prevP < 0.58 && !this.hitLanded) {"
OLD_HITS_END = "    registerHit(this, m);\n  }\n  // ── WHICH CAPTURE THIS MOVE PLAYS"
NEW_HITS_END = ("    registerHit(this, m);\n"
                "  }\n"
                "  this._hitPrevP = p;\n"
                "  // ── WHICH CAPTURE THIS MOVE PLAYS")

# ── (g) victim LIFT sync ────────────────────────────────────────────────────
OLD_VLIFT = ("        var _vPh = window.__clipPhase\n"
             "          ? window.__clipPhase(_vClip, this.grabTimer, (st===3?1.2:0.6), st===3, 0.45, 2.2)\n"
             "          : ((st===3)?((this.grabTimer%1.2)/1.2):clamp(this.grabTimer/0.6,0,1));")
NEW_VLIFT = ("        // 2K26 combat: the victim's LIFT phase comes from the ATTACKER's stateTime, not the victim's\n"
             "        // grabTimer — grabTimer includes the whole stage-1 hold (~0.5s+), so the victim's lift played\n"
             "        // half a second ahead of the attacker's. The two halves of a paired capture are time-aligned;\n"
             "        // the attacker's stateTime resets to 0 on the stage transition, so this syncs them exactly.\n"
             "        // (CARRY still uses grabTimer: it loops, so the offset is invisible.)\n"
             "        var _vT = (st===2 ? by.stateTime : this.grabTimer);\n"
             "        var _vPh = window.__clipPhase\n"
             "          ? window.__clipPhase(_vClip, _vT, (st===3?1.2:0.6), st===3, 0.45, 2.2)\n"
             "          : ((st===3)?((this.grabTimer%1.2)/1.2):clamp(_vT/0.6,0,1));")

# ── (h) BANNON_WARM splice ──────────────────────────────────────────────────
OLD_WARM = ("      var T = window.BANNON_TAUNTS;\n"
            "      if (T && T.clipPool) T.clipPool().forEach(function(c){ if(c) out[c] = 1; });")
NEW_WARM = ("      var T = window.BANNON_TAUNTS;\n"
            "      if (T && T.clipPool) T.clipPool().forEach(function(c){ if(c) out[c] = 1; });\n"
            "      // 2K26 combat: the K26 pool (150 clips) warms at match start so the strikes,\n"
            "      // grapples, reversals and hurt reactions are resident before they are asked for.\n"
            "      var K26 = window.BANNON_K26_COMBAT;\n"
            "      if (K26 && K26.clipPool) K26.clipPool().forEach(function(c){ if(c) out[c] = 1; });")

# ── (m) limb default for library moves ──────────────────────────────────────
# Run 4b: a library move (no limb/traj — the JSON library has neither) thrown
# at startAttack crashes `move.limb.includes('KICK')` AFTER the attack state
# is set, so poseAttack then throws every frame until HEAL quarantines
# updateProcedural — one chop poisoned the finisher + pin. Default the fields
# on the move object itself (covers poseAttack + registerHit, which read the
# same object); poseAttack gets a belt-and-braces local guard for any path
# that sets attackData directly.
OLD_LIMB_START = ("  this.attackData = move;\n"
                  "  this.attackPhase = 0;")
NEW_LIMB_START = ("  this.attackData = move;\n"
                  "  // 2K26 combat: library moves carry no limb/traj — default them here, or\n"
                  "  // startAttack throws AFTER the attack state is set and poseAttack then\n"
                  "  // throws every frame until HEAL quarantines updateProcedural (run 4b).\n"
                  "  if (!move.limb) move.limb = 'RIGHT CROSS';\n"
                  "  if (!move.traj) move.traj = 'STRAIGHT';\n"
                  "  this.attackPhase = 0;")
OLD_LIMB_POSE = ("  const isLeft = m.limb.includes('LEFT') || m.limb==='KNEE';\n"
                 "  const isKick = m.limb.includes('KICK') || m.limb==='KNEE';")
NEW_LIMB_POSE = ("  const _mlimb = m.limb || 'RIGHT CROSS';\n"
                 "  const isLeft = _mlimb.includes('LEFT') || _mlimb==='KNEE';\n"
                 "  const isKick = _mlimb.includes('KICK') || _mlimb==='KNEE';")

# ── (a) K26 brick placement ─────────────────────────────────────────────────
OLD_RETARGET_END = "/*=== END BRICK WRAPPER ===*/\n</script>"

EDITS = [
    ('k26-brick', OLD_RETARGET_END, lambda s: s + k26_brick()),
    ('shoulder-regex', OLD_SHOULDER, NEW_SHOULDER),
    ('vuln', OLD_VULN, NEW_VULN),
    ('pin-declare', OLD_PIN, NEW_PIN),
    ('tapout-declare', OLD_TAPOUT, NEW_TAPOUT),
    ('rev-once-per-attack', OLD_REV, NEW_REV),
    ('hits-prevP-def', OLD_HITS_DEF, NEW_HITS_DEF),
    ('hits-multi-crossing', OLD_MULTI, NEW_MULTI),
    ('hits-single-crossing', OLD_SINGLE, NEW_SINGLE),
    ('hits-prevP-store', OLD_HITS_END, NEW_HITS_END),
    ('victim-lift-sync', OLD_VLIFT, NEW_VLIFT),
    ('warm-k26-pool', OLD_WARM, NEW_WARM),
    ('limb-default-start', OLD_LIMB_START, NEW_LIMB_START),
    ('limb-default-pose', OLD_LIMB_POSE, NEW_LIMB_POSE),
]

def apply(path, check_only=False):
    s = load(path)
    # idempotence: refuse to double-inject
    if 'BANNON_K26_COMBAT — BEGIN' in s:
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
    # (i) watchdog brick at end of file (wraps the LIVE Fighter.prototype.update)
    if '__grapWatchdog' in s:
        print(f"{path}: watchdog already present, skipping (i)")
    else:
        s = s.rstrip('\n') + watchdog_brick()
    with open(path, 'w', encoding='utf-8') as f:
        f.write(s)
    print(f"{path}: injected ({len(EDITS)} edits + watchdog brick)")
    return s

if __name__ == '__main__':
    args = [a for a in sys.argv[1:] if a != '--check']
    check_only = '--check' in sys.argv[1:]
    root = args[0] if args else '.'
    for fname in ('BANNON_v150.html', 'BANNON_v150.src.html'):
        apply(os.path.join(root, fname), check_only)
    print('done' if not check_only else 'anchor audit done')
