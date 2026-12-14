#!/usr/bin/env python3
"""inject_euphoria.py — inject the EUPHORIA layer into BOTH engine files.

Applies 6 edits to BANNON_v150.html and BANNON_v150.src.html, identically:
  (a) the BANNON_EUPHORIA brick (canonical source: src/modules/BANNON_EUPHORIA.js),
      placed right after the BANNON_ACTIVERAGDOLL module span;
  (b) the AR v1.0.18 seam in the inlined AR module: the ghost-hook call in
      readGhost + the f._euphStiff multiplier in strengthDial + VERSION bump
      + header changelog (the same edits as the canonical src/modules/
      BANNON_ACTIVERAGDOLL.js — the inline must stay byte-identical to it);
  (c) the brick-71 _slamVictimKin fix: the wrapper drops pos/f when calling
      the original, so the base throws TypeError on every deliver frame and
      the victim's deliver placement + VIC clip never run (verified with the
      verbatim code in euphoria/slamkin_harness.cjs). One line:
      `_origSlamKin.call(this, by)` -> `_origSlamKin.apply(this, arguments)`;
  (d) the clip-authored release phase in poseDeliver's mocap branch: the
      release fires at BANNON_EUPHORIA.releasePhaseFor(_mcd.DELIVER) — the
      clip's impact moment from k26-contact-timing.json — defaulting to
      exactly 0.5 when the Euphoria data is absent.

Every edit is anchor-count-guarded: any anchor whose count is not exactly 1
in either file aborts the run with no files written. Run from the repo root:
    python3 tools/retarget/inject_euphoria.py [path/to/engine/dir]
    python3 tools/retarget/inject_euphoria.py --check   # anchor audit only
"""
import sys, os

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))

def load(p):
    with open(p, encoding='utf-8') as f:
        return f.read()

def euphoria_brick():
    body = load(os.path.join(ROOT, 'src', 'modules', 'BANNON_EUPHORIA.js'))
    return ('\n<script>\n// BANNON · EUPHORIA ACTIVE RAGDOLL + PAIRED MOVES + CLIP TIMING (2026-11-22, working-game program lane j3d)\n'
            '// Canonical source: src/modules/BANNON_EUPHORIA.js — do not hand-edit\n'
            '// the brick below; edit the canonical file and re-run inject_euphoria.py.\n'
            + body + '\n</script>\n')

# ── (a) brick placement: right after the AR module's enclosing script block ──
# The AR END marker is the LAST line of its script block (one newline, then
# </script>). The brick must go AFTER that closing tag — inserting a <script>
# tag after the marker but before the </script> nests a script tag inside the
# block and breaks parsing (caught by the syntax sweep, 2026-11-22).
OLD_AR_END = "// === BANNON_ACTIVERAGDOLL — END ===\n</script>"

# ── (b) AR v1.0.18 seam (inlined module) ────────────────────────────────────
OLD_AR_TITLE = "BANNON ACTIVE RAGDOLL — physics replacement brick v1.0.17"
NEW_AR_TITLE = "BANNON ACTIVE RAGDOLL — physics replacement brick v1.0.18"
OLD_AR_VERSION = "const VERSION = '1.0.17';"
NEW_AR_VERSION = "const VERSION = '1.0.18';"
OLD_AR_CHANGELOG = (" * bodyMass; the pelvis/torso split is unchanged.\n"
                    " *\n"
                    " * REPLACES (Mars's order, 2026-11-21): the BROKEN hand-tooled physics in")
NEW_AR_CHANGELOG = (" * bodyMass; the pelvis/torso split is unchanged.\n"
                    " *\n"
                    " * v1.0.18 (2026-11-22, EUPHORIA SEAM — lane j3d): two additive seams for\n"
                    " * BANNON_EUPHORIA, zero behaviour change on their own. (1) readGhost calls\n"
                    " * window.BANNON_AR_GHOST_HOOK(f, g) after the ghost positions are read and\n"
                    " * before the dirs are derived, so the Euphoria layer may override ghost\n"
                    " * joint targets (brace / writhe / flinch) and the motors, knee bend and\n"
                    " * balance all read the modified ghost coherently. (2) strengthDial applies\n"
                    " * f._euphStiff (clamped [0,10]) as a multiplier before the final clamp, so\n"
                    " * the Euphoria layer can stiffen a downed fighter's struggle (0.05 x 4 =\n"
                    " * 0.2) without touching the state-stiffness table. Neither seam fires when\n"
                    " * BANNON_EUPHORIA is absent. EUPHORIA catalogue status: CatchFall /\n"
                    " * ArmsBrace / Writhe / Stagger / HeadDodge are now LIVE via BANNON_EUPHORIA\n"
                    " * (they live in that brick, not here); Tackle / FreeFall / Protect /\n"
                    " * Shield / ReachForBody / ReachForWorld remain catalogue-only.\n"
                    " *\n"
                    " * REPLACES (Mars's order, 2026-11-21): the BROKEN hand-tooled physics in")
OLD_AR_STRENGTH = ("  if(f._grabHang>0) s *= f._grabHang;             // grabbed: the grip joint leads\n"
                   "  return clamp(s, CFG.strengthMin, CFG.strengthMax);")
NEW_AR_STRENGTH = ("  if(f._grabHang>0) s *= f._grabHang;             // grabbed: the grip joint leads\n"
                   "  if(f._euphStiff!=null) s *= clamp(f._euphStiff, 0, 10); // v1.0.18: EUPHORIA strength seam (writhe/brace)\n"
                   "  return clamp(s, CFG.strengthMin, CFG.strengthMax);")
OLD_AR_GHOST = ("  for(const seg in BT_L){")
NEW_AR_GHOST = ("  // v1.0.18: EUPHORIA ghost hook — BANNON_EUPHORIA may override ghost joint\n"
                "  // targets (brace/writhe/flinch) before the dirs are derived from them.\n"
                "  // Never fires when the Euphoria brick is absent; never throws into readGhost.\n"
                "  try{ if(typeof W.BANNON_AR_GHOST_HOOK==='function') W.BANNON_AR_GHOST_HOOK(f, g); }catch(e){}\n"
                "  for(const seg in BT_L){")
OLD_AR_SELFTEST = ("  const ko = {stamina: 100, state: 'ko'};\n"
                   "  chk('strengthDial KO 0.05', Math.abs(strengthDial(ko)-0.05)<1e-9);")
NEW_AR_SELFTEST = ("  const ko = {stamina: 100, state: 'ko'};\n"
                   "  chk('strengthDial KO 0.05', Math.abs(strengthDial(ko)-0.05)<1e-9);\n"
                   "  // v1.0.18 EUPHORIA seam: _euphStiff multiplies before the final clamp\n"
                   "  const wr = {stamina: 100, state: 'down', _euphStiff: 4};\n"
                   "  chk('strengthDial v1.0.18 _euphStiff 4x on down = 0.2', Math.abs(strengthDial(wr)-0.2)<1e-9);\n"
                   "  const wrCap = {stamina: 100, state: 'idle', _euphStiff: 99};\n"
                   "  chk('strengthDial v1.0.18 _euphStiff clamps at 1.0', Math.abs(strengthDial(wrCap)-1)<1e-9);\n"
                   "  const wrZero = {stamina: 100, state: 'idle', _euphStiff: 0};\n"
                   "  chk('strengthDial v1.0.18 _euphStiff 0 -> min 0.05', Math.abs(strengthDial(wrZero)-0.05)<1e-9);")

# ── (c) brick-71 _slamVictimKin arg-drop fix ────────────────────────────────
OLD_SLAMKIN = "      _origSlamKin.call(this, by);"
NEW_SLAMKIN = ("      _origSlamKin.apply(this, arguments);  // EUPHORIA (lane j3d): brick 71 dropped pos/f here,\n"
               "      // so the base threw TypeError on every deliver frame (f.x of undefined) and the victim's\n"
               "      // deliver placement + VIC clip never ran. Forwarding all arguments restores the call the\n"
               "      // base was written for (poseGrabbed passes by/pos/f); brick 71's own code only uses `by`.")

# ── (d) clip-authored release phase (mocap branch only) ─────────────────────
# The mocap branch's line has 6-space indent; the procedural branch's twin
# has 2-space indent — the anchor includes the indent so only the mocap
# branch is edited (the procedural branch has no bound clip, so 0.5 stands).
OLD_RELEASE = ("      if(this._slamPending){ this.craneLift = lerp(this.craneLift||0, this._slamTarget||0, clamp(dt*7,0,1)); if(ph>=0.5) this._releaseSlam(); }")
NEW_RELEASE = ("      // EUPHORIA (lane j3d): the release fires at the CLIP's impact moment (the hips-impact/land\n"
               "      // phase from k26-contact-timing.json), not the hardcoded 0.5 — the move ends when the clip\n"
               "      // says it ends. Without the Euphoria data the release is exactly 0.5, as before.\n"
               "      if(this._slamPending){ this.craneLift = lerp(this.craneLift||0, this._slamTarget||0, clamp(dt*7,0,1)); if(ph>=(window.BANNON_EUPHORIA&&BANNON_EUPHORIA.releasePhaseFor?BANNON_EUPHORIA.releasePhaseFor(_mcd.DELIVER):0.5)) this._releaseSlam(); }")

EDITS = [
    ('euphoria-brick', OLD_AR_END, lambda s: s + euphoria_brick()),
    ('ar-title', OLD_AR_TITLE, NEW_AR_TITLE),
    ('ar-version', OLD_AR_VERSION, NEW_AR_VERSION),
    ('ar-changelog', OLD_AR_CHANGELOG, NEW_AR_CHANGELOG),
    ('ar-strength-seam', OLD_AR_STRENGTH, NEW_AR_STRENGTH),
    ('ar-ghost-hook', OLD_AR_GHOST, NEW_AR_GHOST),
    ('ar-selftest', OLD_AR_SELFTEST, NEW_AR_SELFTEST),
    ('slamkin-argfix', OLD_SLAMKIN, NEW_SLAMKIN),
    ('release-phase', OLD_RELEASE, NEW_RELEASE),
]

def apply(path, check_only=False):
    s = load(path)
    # idempotence: refuse to double-inject
    if 'BANNON_EUPHORIA — END' in s or "BANNON_EUPHORIA] v" in s:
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
    # post-checks: the seams must be present and the version bumped
    assert "W.BANNON_AR_GHOST_HOOK(f, g)" in s, "ghost hook missing after edit"
    assert "f._euphStiff" in s, "strength seam missing after edit"
    assert "const VERSION = '1.0.18';" in s, "AR version not bumped after edit"
    assert "_origSlamKin.apply(this, arguments)" in s, "slamkin fix missing after edit"
    assert "BANNON_EUPHORIA.releasePhaseFor(_mcd.DELIVER)" in s, "release phase missing after edit"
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
