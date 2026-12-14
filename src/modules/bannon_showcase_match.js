/* ===== BANNON_SHOWCASE_MATCH — TOXIN vs LOCOMOTIVE, the showcase match =====
 *
 * STATUS: UNTESTED — design-phase code. Written against the engine source
 * read from muse/web-upgrade (BANNON_v150.src.html, web-upgrade ~15:18
 * 2026-11-21, 80,993 lines; branch HEAD 87b5a42a verified via the GitHub
 * API). NOT run in-game, NOT built, NOT deployed. Integration + testing
 * happen after Mars gives the go-ahead (see INTEGRATION_NOTE.md).
 *
 * Mars's order (2026-11-21 ~17:05): the two perfected characters fight a
 * full match that feels like WWE 2K26 — full 2K26 ring/arena/barricades/
 * crowd reskinned to Bannon's stuff, Bannon's controls + physics on top.
 * The match video IS authorized (overrides the showcase hold for this
 * match only). MODELS STAY AS THEY ARE — no restyling.
 *
 * WHAT THIS BRICK IS: a match director, not a match engine. It sets up
 * one booked singles match (TOXIN vs LOCOMOTIVE, via canon keys), arms
 * the finish handling the engine is missing (see THE FINISH BUG below),
 * dresses the room (arena preset, 2K ring mode, 2K crowd mode, broadcast
 * camera, run-ins off), and gets out of the way. The fight itself runs
 * on the engine's own combat, physics (LIFTPHYS), movement and AI.
 *
 * WHAT THIS BRICK NEVER DOES:
 *   - No GLB paths. Fighters resolve through charModelFor() / the canon
 *     alias (TOXIN -> STING is live; LOCOMOTIVE has direct rows on
 *     PR #269) at startFight time, so the perfected models swap in
 *     cleanly when their PRs merge. Verified in the merged #222 dist
 *     (= current HEAD, parent 2026-11-21 ~18:20): STING is a
 *     CHAR_MODEL_DEFAULTS key; TOXIN and LOCOMOTIVE are NOT — a bare
 *     CHAR_MODEL_DEFAULTS['TOXIN'] lookup returns nothing, so the
 *     alias is load-bearing for Toxin and Locomotive's default only
 *     exists once #269 lands. This brick NEVER does a bare defaults
 *     lookup; it calls charModelFor() only, and preflight guards +
 *     logs a missing key. A missing model row REFUSES to
 *     start (fail closed — a showcase must never open on a procedural
 *     body), unless the parent passes {allowProcedural:true} for a test.
 *   - No invented move names. Finishers come from FINISHER_MOVES
 *     (THE OVERDOSE / THE DERAILMENT) and equipped slots; signatures
 *     come from equipped slots / CHAR_FINISHERS.sig. Canon naming is
 *     Mars's call — this brick authors none of it.
 *   - No on-screen text during play. The only announces this brick
 *     causes are the engine's own result announces (endRound/endMatch)
 *     plus a log-only record. Preflight failures announce OUTSIDE a
 *     match, where announce() is the small corner status line.
 *   - No movement/physics internals. It uses the movement system and
 *     LIFTPHYS as-is (the reconciled v1.0.9 lands via the coordinator;
 *     this brick never touches either v1.0.9's code).
 *   - No mid-match moveset switching (Mars's rule ~17:20). Movesets are
 *     picked ONCE at play() time: a 2K26 source from the registry when
 *     one exists for the fighter, else the engine's current resolution.
 *
 * THE FINISH BUG (verified in the src snapshot — this is WHY this brick
 * has to exist):
 *   - PIN: startPin's 3-count sets victim.hp = 0, announces
 *     'referee: THREE!!! PINNED!', calls BANNON_PINS._fall (rating
 *     credit only) and endPin('down'). NOTHING calls declareWinner.
 *     Then BANNON_MATCHRULES (koWin:false by default) regenerates the
 *     victim (4 s delay, 4.5%/s, 55% ceiling) and the match just...
 *     continues. A pinfall does not end a match in this engine.
 *   - SUBMISSION: _v77StartSubmission's tapout sets victim.hp = 0 in a
 *     SUBMISSION-type match (hp - 120 otherwise) and announces
 *     'TAP OUT'. NOTHING calls declareWinner. Same hang.
 *   - KO wins are the only path that declares — and MATCHRULES REFUSES
 *     them by default (koWin:false): the intercept blocks declareWinner
 *     whenever the loser has _koTriggered set and hp <= 0. Pin/sub
 *     finishes never set _koTriggered, so a declareWinner call for a
 *     FALL passes straight through the intercept — but nobody makes it.
 *   This brick makes it. Pin completions are caught by wrapping
 *   BANNON_PINS._fall (called ONLY on a completed 3-count); tapouts
 *   are caught by wrapping _v77StartSubmission (snapshot the victim's
 *   hp at hold start) plus a 100 ms poll (a hold that ends with the
 *   victim's hp down >= 50 IS a tapout — escape, rope break and
 *   powered-out all leave hp untouched). Both funnel into ONE
 *   declareFinish(), which clears _koTriggered (the win is a fall,
 *   not a KO — clearing the flag is honest bookkeeping so the
 *   intercept doesn't misread it), lifts the loser to hp 1 (so
 *   endRound reads 'X TAKES IT' instead of 'X — K.O.' — the meter is
 *   not the story, the fall is), fires the crowd, and calls
 *   declareWinner(winner, loser) after a short beat (900 ms pin,
 *   1200 ms submission — the fall needs a moment to read).
 *
 * PRESENTATION (binding standard, docs/presentation/):
 *   - No full-screen / centre-screen text during play. Ever.
 *   - A move name shows AT MOST ONCE, in ONE small broadcast
 *     lower-third, ONLY for finishers / signatures / the result —
 *     and the engine's BANNON_PRESENT already enforces that (4 s
 *     dedupe, 2200 ms fade, 3200 ms for results). This brick adds no
 *     lower-thirds of its own: the visible result is the engine's
 *     two-beat 'X TAKES IT' -> 'X WINS'. The finish METHOD (pinfall /
 *     submission) goes to the event log + the 'bannon:showcase-result'
 *     event + status(), never to a third on-screen call.
 *   - Crowd pops for finishers/signatures/near-falls ride the existing
 *     crowdReaction() hook via the 'bannon:announce' event — bodies,
 *     camera and crowd tell it; no new text.
 *
 * ENTRY POINTS:
 *   BANNON_SHOWCASE_MATCH.play(opts) — start the showcase.
 *     opts: { arena:'BUC', p1Alt:null, p2Alt:null, demo:false,
 *             crowdMode:null, allowProcedural:false,
 *             playP2Entrance:false }
 *     demo:true = AI vs AI (both controls 'AI') for the video capture.
 *   BANNON_SHOWCASE_MATCH.stop() — tear down the brick's watchers
 *     (does NOT end a match in progress).
 *   BANNON_SHOWCASE_MATCH.setEnabled(bool) — kill switch. False
 *     removes the menu button, stops the poll, restores the wrapped
 *     engine functions. True re-arms (hooks reinstall on next play).
 *   BANNON_SHOWCASE_MATCH.status() — JSON-safe state snapshot.
 *   Menu: a 'SHOWCASE · TOXIN vs LOCOMOTIVE' button is added to the
 *   main menu (menu only — never over the play area).
 *   URL: ?showcase=toxin-locomotive auto-plays after boot (hands-free
 *   path for the video capture lane); add &demo=1 for AI vs AI.
 *
 * DEPENDENCIES (all optional at runtime — the brick degrades, see
 * MATCH_DESIGN.md §9): perfected TOXIN/LOCOMOTIVE models + movesets
 * (perfection lanes), 2K26 ring kit (PR #260) + ring assembly lane,
 * 2K crowd (PR #266) + crowd-face lane, arena-systems lane, reconciled
 * movement v1.0.9 (coordinator), 2K26-first moveset ordering
 * (movesets lane). Nothing here is load-bearing except the two model
 * rows (preflight) and the engine's own startFight/declareWinner.
 */
(function(){
  'use strict';

  // Guard: the hand-splice installs each module once, but a double-eval
  // (dev reload, harness re-run) must not double-wrap engine functions.
  if (window.__showcaseMatchInstalled) return;
  window.__showcaseMatchInstalled = true;

  var VERSION = '1.0.0-design-untested';
  var P1_KEY = 'TOXIN';        // Sting — canon key, never a GLB path
  var P2_KEY = 'LOCOMOTIVE';   // Matt Bloom / Albert 1999 — canon key
  var DEFAULT_ARENA = 'BUC';   // flagship home arena; Mars can re-pick
  var POLL_MS = 100;           // finish poll — cheap, match-time only
  var PIN_BEAT_MS = 900;       // let the 3-count read before the declare
  var SUB_BEAT_MS = 1200;      // let the tapout read before the declare
  var SUB_WATCH_MAX_MS = 15000;// stale-watch guard (a hold never lasts this long)

  var enabled = true;
  var active = false;          // a showcase match is running
  var finished = false;        // a finish has been declared
  var finishInfo = null;       // {method, winner, loser, at}
  var bellAt = null;
  var pollTimer = null;
  var subWatch = null;         // {attacker, victim, hp0, type, t0}
  var savedRules = null;       // MATCH_RULES snapshot (restored on teardown)
  var savedRunIn = null;       // BANNON_BROADCAST run-in chance (restored)
  var origFall = null;         // BANNON_PINS._fall original
  var origSub = null;          // window._v77StartSubmission original
  var hooksInstalled = false;
  var menuBtn = null;
  var log = [];                // small ring log for status()

  function note(msg){
    try{
      log.push({ t: Date.now(), m: String(msg) });
      if (log.length > 40) log.splice(0, log.length - 40);
    }catch(e){}
  }

  // ---- cross-scope readers (the MATCHRULES / MOVESET_SOURCES pattern:
  // gameState / fighters / CAM_CFG are top-level let/const in earlier
  // script blocks, so window.* does not see them — read via Function) --
  function gs(){
    try{
      return (new Function('try{ return typeof gameState!=="undefined"?gameState:null; }catch(e){ return null; }'))();
    }catch(e){ return null; }
  }
  function fighters_(){
    try{
      return (new Function('try{ return typeof fighters!=="undefined"?fighters:null; }catch(e){ return null; }'))() || [];
    }catch(e){ return []; }
  }
  function fnameOf(f){
    try{
      if (f && f.opts && f.opts.name) return f.opts.name;
      if (f && f.name) return f.name;
    }catch(e){}
    return '?';
  }
  function setBroadcastCam(){
    // CAM_CFG.mode 'broadcast' is the engine default; assert it so a
    // leftover 'action' mode from another session can't strand the
    // showcase on the circling camera. Best-effort — failure is fine.
    try{
      return !!(new Function('try{ if(typeof CAM_CFG!=="undefined" && CAM_CFG){ CAM_CFG.mode="broadcast"; return true; } return false; }catch(e){ return false; }'))();
    }catch(e){ return false; }
  }
  function crowdPop(intensity){
    try{ if (typeof window.crowdReaction === 'function') window.crowdReaction(intensity); }catch(e){}
  }

  // ---- preflight: both fighters must have a REAL model row -----------
  // Resolves through charModelFor (user binding > CHAR_MODEL_DEFAULTS >
  // canon alias), exactly as startFight -> applyCharModels does. A
  // missing row means the procedural body would show — fail closed.
  function modelRowFor(key){
    try{
      if (typeof window.charModelFor === 'function') return window.charModelFor(key);
      if (typeof charModelFor === 'function') return charModelFor(key);
    }catch(e){}
    return null;
  }
  function preflight(){
    var p1 = modelRowFor(P1_KEY), p2 = modelRowFor(P2_KEY);
    return {
      p1: { key: P1_KEY, row: p1 ? { url: p1.url || null, name: p1.name || null } : null },
      p2: { key: P2_KEY, row: p2 ? { url: p2.url || null, name: p2.name || null } : null },
      ok: !!(p1 && p1.url && p2 && p2.url)
    };
  }

  // ---- movesets: 2K26-first, picked ONCE, never mid-match ------------
  // The movesets lane (a6167073) owns the registry + ordering. This only
  // ACTIVATES a 2K26 source when the registry already has one for the
  // fighter — it never invents a source id and never switches mid-match.
  // Registry state at design time (web-upgrade @87b5a42a, verified):
  // 6 wrestlers, neither TOXIN nor LOCOMOTIVE among them — so until the
  // lane lands, both fighters run the engine's current resolution and
  // the gap is reported in status(), not papered over.
  function resolveMovesets(){
    var out = {};
    [P1_KEY, P2_KEY].forEach(function(key){
      var rec = { key: key, source: null, note: 'engine-default' };
      try{
        var S = window.BANNON_MOVESET_SOURCES;
        if (S && typeof S.sourcesFor === 'function'){
          var srcs = S.sourcesFor(key) || [];
          var pick = null;
          for (var i = 0; i < srcs.length; i++){
            if (/2k26/i.test(String(srcs[i]))){ pick = srcs[i]; break; }
          }
          if (pick){
            if (typeof S.setActiveMoveset === 'function') S.setActiveMoveset(key, pick);
            if (typeof S.warmMoveset === 'function'){ try{ S.warmMoveset(key); }catch(e){} }
            rec.source = pick; rec.note = '2k26-first';
          } else if (srcs.length){
            rec.note = 'no-2k26-source; sources: ' + srcs.join(',');
          } else {
            rec.note = 'no-registry-entry';
          }
        } else {
          rec.note = 'registry-unavailable';
        }
      }catch(e){ rec.note = 'resolve-error: ' + (e && e.message); }
      out[key] = rec;
    });
    return out;
  }

  // ---- the room: arena, ring, crowd, camera, run-ins ------------------
  function applyArena(arena, crowdMode){
    var applied = { arena: null, ring: null, crowd: null, camera: null, runIns: null };
    try{
      if (window.ARENA_PRESETS && window.ARENA_PRESETS[arena] &&
          typeof window.setArenaPreset === 'function'){
        window.setArenaPreset(arena);
        applied.arena = arena;
      } else {
        applied.arena = 'preset-missing:' + arena;
      }
    }catch(e){ applied.arena = 'error: ' + (e && e.message); }
    try{
      var R = window.BANNON_RING_2K;
      if (R){
        // 2K kit on; LED apron = the brand-neutral default whose _movie
        // meshes carry the BANNON canvas texture. The fabric variants
        // keep their real 2K textures (WWE logos) — never the default.
        if (typeof R.setMode === 'function') R.setMode('2k');
        if (typeof R.setApron === 'function') R.setApron('led');
        applied.ring = '2k/led-apron';
      } else {
        applied.ring = 'ring-2k-absent: engine-default-ring';
      }
    }catch(e){ applied.ring = 'error: ' + (e && e.message); }
    try{
      var C = window.BANNON_CROWD_2K;
      if (C && typeof C.setCrowdMode === 'function'){
        // '2k-real' = real 2K26 Audience bodies on the real 2K seat
        // layout (the default — all 14 bodies in hand, textured +
        // faced). '2k' = procedural fans on the same layout (legacy
        // option, never the default).
        var want = crowdMode || '2k-real';
        C.setCrowdMode(want);
        applied.crowd = want;
      } else {
        applied.crowd = 'crowd-2k-absent: engine-default-crowd';
      }
    }catch(e){ applied.crowd = 'error: ' + (e && e.message); }
    applied.camera = setBroadcastCam() ? 'broadcast' : 'broadcast-assumed';
    try{
      // A clean showcase 1v1: no run-ins breaking up the finish.
      // Restored on teardown.
      var B = window.BANNON_BROADCAST;
      if (B && typeof B.runInChance === 'function'){
        savedRunIn = B.runInChance();
        B.runInChance(0);
        applied.runIns = 'off-for-showcase';
      } else {
        applied.runIns = 'broadcast-absent';
      }
    }catch(e){ applied.runIns = 'error: ' + (e && e.message); }
    return applied;
  }

  // ---- finish hooks (installed at play() time — BANNON_PINS and the
  // submission meter both exist by then; nothing is wrapped at load) ----
  function installFinishHooks(){
    if (hooksInstalled) return true;
    var ok = { fall: false, sub: false };
    try{
      var P = window.BANNON_PINS;
      if (P && typeof P._fall === 'function' && !P._fall.__showcase){
        origFall = P._fall;
        var wrappedFall = function(a, v){
          var r;
          try{ r = origFall.apply(this, arguments); }catch(e){}
          // _fall fires ONLY on a completed 3-count. The pin already
          // set victim.hp = 0; declareFinish makes it a real finish.
          try{ if (active && !finished) declareFinish(a, v, 'PIN'); }catch(e){}
          return r;
        };
        wrappedFall.__showcase = true;
        for (var k in origFall){
          if (Object.prototype.hasOwnProperty.call(origFall, k)) wrappedFall[k] = origFall[k];
        }
        P._fall = wrappedFall;
        ok.fall = true;
      } else if (P && P._fall && P._fall.__showcase){
        ok.fall = true;
      }
    }catch(e){ note('fall-hook error: ' + (e && e.message)); }
    try{
      if (typeof window._v77StartSubmission === 'function' &&
          !window._v77StartSubmission.__showcase){
        origSub = window._v77StartSubmission;
        var wrappedSub = function(attacker, victim, type){
          // Snapshot the victim's hp BEFORE the hold runs: the poll
          // decides tapout vs escape off the delta (see poll()).
          try{
            if (active && victim){
              subWatch = { attacker: attacker, victim: victim,
                           hp0: (victim.hp == null ? 0 : victim.hp),
                           type: type, t0: Date.now() };
            }
          }catch(e){}
          return origSub.apply(this, arguments);
        };
        wrappedSub.__showcase = true;
        window._v77StartSubmission = wrappedSub;
        ok.sub = true;
      } else if (window._v77StartSubmission && window._v77StartSubmission.__showcase){
        ok.sub = true;
      }
    }catch(e){ note('sub-hook error: ' + (e && e.message)); }
    hooksInstalled = ok.fall || ok.sub;
    return ok;
  }
  function removeFinishHooks(){
    try{
      var P = window.BANNON_PINS;
      if (P && origFall && P._fall && P._fall.__showcase) P._fall = origFall;
    }catch(e){}
    try{
      if (origSub && window._v77StartSubmission && window._v77StartSubmission.__showcase){
        window._v77StartSubmission = origSub;
      }
    }catch(e){}
    origFall = null; origSub = null; hooksInstalled = false;
  }
