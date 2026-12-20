#!/usr/bin/env python3
"""GATE5 (2026-12-19): blend-weight pop at action exit (knee), idle elbow
pinWalk, long-route recover/vault caps + state-restart/loco-flicker.
Root channels (deep audit): hitstop-exit dt spike (~3x) jumps blend
weights/lock phase in one row; depop hips refP updated per call (3 calls
= 0.42 legal hips travel/row, same class gate4i fixed for quaternions);
containerCap exempted attack + air-exit idle row; rootCap exempted
falling (3.03m root teleport recover route); limbGuard age incremented
2x/row and never reset on no-trigger; poleBias stored into _pole
bypassing swing cap; want-null flicker retired cur instantly.
Fixes are continuity caps on writers only; no gate threshold changed.
Run: python3 tools/harness/apply_gate5_dec19.py
Then: python3 tools/retarget/inject_animfix.py && node scripts/build_web.cjs --force && cp BANNON_v150.html index.html && cp BANNON_v150.html public/index.html
"""
import pathlib
ROOT = pathlib.Path(__file__).resolve().parents[2]
def patch(path, pairs):
    p = ROOT / path; s = p.read_text()
    for old, new in pairs:
        c = s.count(old)
        assert c == 1, f'{path}: anchor count {c} != 1: {old[:140]!r}'
        s = s.replace(old, new)
    p.write_text(s); print('patched', path, len(pairs))

patch('tools/retarget/bricks/BANNON_ANIMFIX.js', [
    # 1. row-budget dt in step(): hitstop exit carried ~3x dt into advance()
    ("""    f._afxDt = dt;""",
     """    /* GATE5 blend-pop: hitstop freezes sim while wall clock runs; exit row
       carried dt up to 0.044 (3x row) into advance(): cur weight +0.37 and
       lock phase jumped together, knee 0.29-0.35m/row at action exit while
       every local rotation stayed in depop budget. Row-budget dt exactly
       as depop budgets its copy (avg*1.35, cap 0.02). */
    f._afxDtAvg = f._afxDtAvg ? f._afxDtAvg + (Math.min(dt, 0.05) - f._afxDtAvg) * 0.1 : Math.min(dt || 0.0147, 0.02);
    if (dt > f._afxDtAvg * 1.35) dt = f._afxDtAvg * 1.35;
    if (dt > 0.02) dt = 0.02;
    f._afxDt = dt;"""),
    # 2. depop hips refP row-stamped (prev-row final, one budget per row)
    ("""    if (!D.refP) D.refP = {};
    for (var _hi = 0; _hi < list.length; _hi++){ var _hb = list[_hi];
      if (_hb.name === 'J_Hips' || _hb.name === 'J_Root'){
        var _rp = D.refP[_hb.name];
        if (_rp){ var _dx = _hb.position.x - _rp.x, _dy = _hb.position.y - _rp.y, _dz = _hb.position.z - _rp.z;
          var _dd = Math.sqrt(_dx*_dx + _dy*_dy + _dz*_dz), _cap = 0.14; // GATE2: 0.28 allowed pinnedDown hips 0.184m/f
          if (_dd > _cap){ var _kk = _cap / _dd; _hb.position.set(_rp.x + _dx*_kk, _rp.y + _dy*_kk, _rp.z + _dz*_kk); DEPOP.clamped++; } }
        D.refP[_hb.name] = _hb.position.clone();
      } }""",
     """    if (!D.refP) D.refP = {};
    if (D.refPSeq !== _seq){ D.refPSeq = _seq; if (D.curP) D.refP = D.curP; D.curP = {}; } /* GATE5 refP = prev-row FINAL (per-call update legalised 0.14x3 hips travel/row in attack) */
    for (var _hi = 0; _hi < list.length; _hi++){ var _hb = list[_hi];
      if (_hb.name === 'J_Hips' || _hb.name === 'J_Root'){
        var _rp = D.refP[_hb.name];
        if (_rp){ var _dx = _hb.position.x - _rp.x, _dy = _hb.position.y - _rp.y, _dz = _hb.position.z - _rp.z;
          var _dd = Math.sqrt(_dx*_dx + _dy*_dy + _dz*_dz), _cap = 0.14; // GATE2: 0.28 allowed pinnedDown hips 0.184m/f
          if (_dd > _cap){ var _kk = _cap / _dd; _hb.position.set(_rp.x + _dx*_kk, _rp.y + _dy*_kk, _rp.z + _dz*_kk); DEPOP.clamped++; } }
        D.curP[_hb.name] = _hb.position.clone();
      } }"""),
    # 3. containerCap: attack capped; air-exit row capped even into idle/walk
    ("""    if (!f || !f.model || f.ragdoll || CONT_AIR[f.state] || /^(idle|walk|run|attack|ropelean|block|guard)$/.test(f.state || '')) { if (f && f.model) f._contPrev = { x: f.model.position.x, y: f.model.position.y, z: f.model.position.z }; return; } /* GATE3 loco/idle placement exempt (cap made feet slide p90 1.81); GATE4c prev tracked through exempt states so down/grab entry row is capped vs last pos (hips 0.186 snap) */""",
     """    var _airExit = f && f._contAir && !CONT_AIR[f.state]; if (f) f._contAir = !!CONT_AIR[f.state];
    if (!f || !f.model || f.ragdoll || CONT_AIR[f.state] || (!_airExit && /^(idle|walk|run|ropelean|block|guard)$/.test(f.state || ''))) { if (f && f.model) f._contPrev = { x: f.model.position.x, y: f.model.position.y, z: f.model.position.z }; return; } /* GATE3 loco/idle placement exempt (cap made feet slide p90 1.81); GATE4c prev tracked through exempt states; GATE5 attack capped (0.11/row=6.6m/s, step-in untouched, exit pop capped) + vault/dive air-exit row capped into idle (whole exit step landed one row) */"""),
    # 4. rootCap: falling/dive/vault capped 0.12 (recover root teleport 3.03m)
    ("""    if (!/^(down|pinnedDown|getup|knockout|submitted|stagger|stumble)$/.test(f.state || '')){ f._rootPrev = { x: f.x, z: f.z }; return; } /* GATE4c prev through exempt states */
    var prev = f._rootPrev;
    if (prev){ var dx = f.x - prev.x, dz = f.z - prev.z, d = Math.hypot(dx, dz), cap = 0.10;""",
     """    if (!/^(down|pinnedDown|getup|knockout|submitted|stagger|stumble|falling|dive|vault)$/.test(f.state || '')){ f._rootPrev = { x: f.x, z: f.z }; return; } /* GATE4c prev through exempt states; GATE5 falling/dive/vault capped (recover route root teleport 3.03m one row, hips 1.05m) */
    var prev = f._rootPrev;
    if (prev){ var dx = f.x - prev.x, dz = f.z - prev.z, d = Math.hypot(dx, dz), cap = /^(falling|dive|vault)$/.test(f.state || '') ? 0.12 : 0.10; /* 0.12/row=7.2m/s throw travel preserved */"""),
    # 5. limbGuard age once per row + reset on no-trigger
    ("""      if (!_cuff && !_cuffP && fw >= -0.20 && fe >= -0.16 && fpe >= -0.12 && !latPush &&
          !((f.state === 'idle' || f.state === 'block' || f.state === 'guard') && fp(W) < -0.02)) return;""",
     """      if (!_cuff && !_cuffP && fw >= -0.20 && fe >= -0.16 && fpe >= -0.12 && !latPush &&
          !((f.state === 'idle' || f.state === 'block' || f.state === 'guard') && fp(W) < -0.02)){ C._lgAge = 0; return; } /* GATE5 stale maxed age survived quiet spells; next trigger started at full cap/k (idle elbow pinWalk 0.292) */"""),
    ("""      C._lgAge = (C._lgAge || 0) + 1; /* GATE4b consecutive-correction age: state age is long in idle, pole k snapped elbow 0.316/row */""",
     """      if (C._lgSeq !== (f._rowSeq || 0)){ C._lgSeq = f._rowSeq || 0; C._lgAge = (C._lgAge || 0) + 1; } /* GATE4b consecutive-correction age; GATE5 once per ROW (guard runs animfix+grip, age grew 2x designed) */"""),
    # 6. poleBias must not overwrite _pole (bypassed 0.12 swing cap next call)
    ("""      if (_bv.lengthSq() > 1e-8){ pole.lerp(_bv.normalize(), C._poleBias.k).normalize(); C._pole = pole.clone(); } }""",
     """      if (_bv.lengthSq() > 1e-8){ pole.lerp(_bv.normalize(), C._poleBias.k).normalize(); } } /* GATE5 biased pole not stored: storing bypassed the 0.12rad swing cap on the next solve2 call/row */"""),
    # 7. want-null grace: 3 rows before retire (state-restart flicker)
    ("""    if (!W){ if (A.cur && !A.cur.out){ retire(A.cur); ST.handoffs++; } if (A.prev && !A.prev.out) retire(A.prev); }""",
     """    if (W) A.nullGrace = 0;
    if (!W){ A.nullGrace = (A.nullGrace || 0) + 1; /* GATE5 want-null flicker (clip loading/GHOST/OWN edge) retired cur instantly; re-want after w<0.02 recreated phase 0. 3-row grace, resume path covers return; sustained null (vault/dive) still retires. */
      if (A.nullGrace > 3){ if (A.cur && !A.cur.out){ retire(A.cur); ST.handoffs++; } if (A.prev && !A.prev.out) retire(A.prev); } }
"""),
    # 8. idle<->loco hysteresis: loco cur holds until speed clearly under walkMin
    ("""    if ((spd > CFG.walkMin && st !== 'idle') || spd > 0.6 || st === 'walk' || st === 'run' || st === 'running'){ /* GATE2 loco-in-idle */
      if (spd <= CFG.walkMin){""",
     """    if ((spd > CFG.walkMin && st !== 'idle') || spd > 0.6 || st === 'walk' || st === 'run' || st === 'running'){ /* GATE2 loco-in-idle */
      if (spd <= CFG.walkMin && !(A.cur && A.cur.kind === 'loco' && !A.cur.out && spd > CFG.walkMin * 0.6)){ /* GATE5 idle<->loco boundary had no dwell/hysteresis (loco dwell covers loco-vs-loco only): speed hovering walkMin flip-flopped idle/walk, blend churn */"""),
])
print('GATE5 patch done')
