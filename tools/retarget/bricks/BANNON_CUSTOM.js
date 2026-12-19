// === BANNON_CUSTOM — BEGIN — canonical source: tools/retarget/bricks/BANNON_CUSTOM.js ===
// BANNON_CUSTOM — Mars's custom mechanics on top of the 2K26 combat base
// (2026-11-22, working-game program lane (d)).
//
// CANONICAL SOURCE: this file. Do NOT hand-edit the brick inside
// BANNON_v150.html / BANNON_v150.src.html — edit here and re-run
// tools/retarget/inject_custom.py, which injects this brick into both files.
//
// WHAT THIS BUILDS (spec: docs/controls_and_mechanics_spec.md +
// ~/workspace/bannon-controls/CONTROLS_SPEC.md — Mars's documented words
// only; proposals are flagged where they appear):
//   C9 STUN — a real stun clock on every knockdown: yellow ring gauge over
//     the head, drains by time + by mashing any face button, LB (ZONE) to
//     rise once it clears. The v154 gauge read downTimer, which no knockdown
//     ever sets — this system owns the clock instead.
//   C10 DAZE — same system, purple ring, 2.2x the clock, groggy (0.6x move
//     speed for 3s) after rising. Trigger: knocked down while already rocked
//     or stunned (the engine's own follow-up-while-rocked drop). The daze
//     recovery inputs (tap + LB) are the CONTROLS_SPEC proposal — Mars
//     specified the mechanic, not the recovery inputs.
//   C11 GROUND FIGHTING — while down with a clear gauge: X/A = up-kick /
//     ground elbow through the real registerHit, B = leg-grab trip
//     (registerHit + triggerKnockdown), stick = crawl (pelvis impulses on
//     the ragdoll). While stunned, the same buttons mash the gauge.
//   C8 — the signature meter fills 50% faster: __momGain(f, amt) applies
//     the 1.5x zone rule the hit path already had to every in-match gain
//     (the injector splices the gain sites to call it).
//   C3 TAUNTS 4+1 — 5 taunts per D-pad direction: tap cycles 1-4 (1s window,
//     PROPOSAL mechanism), LT + direction plays the 5th. Slot 1 is the
//     fighter's existing kit entry (equipped overrides respected).
//   C15 CUT VALUE — the hidden accumulator lives in applyDamage (injector
//     splice); the threshold override is window.CUSTOM_CUT_THRESHOLD.
// VERIFIED PRESENT, no code here: C2 reversal prompt (v154), C5 5+5 slots
// (pickEquipped), C6 momentum from reversals/taunts, C7 sig banks finisher.
// See docs/CUSTOM-MECHANICS.md for the full design + evidence.
//
// LAYERING LAW (banked): this brick CALLS existing combat/physics code —
// registerHit, triggerKnockdown, exitRagdollToGetup, move2D, performTaunt —
// and never reimplements combat maths. Every wrap is try/catch-guarded and
// never throws: the ticker runs on the hottest path in the engine and HEAL
// quarantines methods that throw.
(function(){
  'use strict';
  if (typeof window === 'undefined') return;

  // local helpers (never depend on engine globals for trivial math)
  function clamp(v, lo, hi){ return v < lo ? lo : (v > hi ? hi : v); }
  function nowMs(){ try{ return (typeof performance !== 'undefined') ? performance.now() : Date.now(); }catch(e){ return Date.now(); } }
  function fightersList(){ try{ return (typeof fighters !== 'undefined' && fighters) ? fighters : []; }catch(e){ return []; } }
  function v2imp(){ try{ return (typeof V2IMP !== 'undefined') ? V2IMP : 1; }catch(e){ return 1; } }

  var ST = { stuns:0, dazes:0, cleared:0, mashes:0, lbRises:0,
             groundStrikes:0, groundTrips:0, groundWhiffs:0,
             taunts:0, crawlFrames:0, lastTaunt:null };

  // ── C8. MOMENTUM GAIN HELPER ──────────────────────────────────────────────
  // The signature half of the spirit meter fills 50% faster (owner spec):
  // gains below the 50-point signature threshold are boosted 1.5x; the climb
  // from 50 -> 100 (finisher) stays standard. The hit path already did this
  // inline (7.5 vs 5); the injector routes every other in-match gain through
  // this one function so the rule lives in exactly one place.
  window.__momGain = function(f, amt){
    try{ return ((f && (f.momentum||0)) < 50) ? amt*1.5 : amt; }
    catch(e){ return amt; }
  };

  // ── GAUGE RINGS (DOM, projected from head world pos — the v154 pattern) ──
  // Yellow = stun, purple = daze. A ring is a glyph, not text — it complies
  // with the presentation standard (no words over a body). Same 46px geometry
  // as v154's ring, so the two can never read as different widgets.
  var RINGS = [];   // {el, arc}
  var _v3 = null;
  function ringPool(){
    if (RINGS.length) return RINGS;
    try{
      if (!document.body) return RINGS;
      if (typeof THREE !== 'undefined' && THREE.Vector3) _v3 = new THREE.Vector3();
      for (var i=0;i<4;i++){
        var g = document.createElementNS('http://www.w3.org/2000/svg','svg');
        g.setAttribute('width','46'); g.setAttribute('height','46');
        g.style.cssText = 'position:fixed;z-index:9200;display:none;pointer-events:none;transform:translate(-50%,-120%);';
        g.innerHTML = '<circle cx="23" cy="23" r="18" fill="none" stroke="#3338" stroke-width="5"/><circle class="cgArc" cx="23" cy="23" r="18" fill="none" stroke="#ffd24a" stroke-width="5" stroke-linecap="round" stroke-dasharray="113" stroke-dashoffset="0" transform="rotate(-90 23 23)"/>';
        document.body.appendChild(g);
        RINGS.push({ el:g, arc:g.querySelector('.cgArc') });
      }
    }catch(e){}
    return RINGS;
  }
  function headScreen(f){
    try{
      if (!_v3 || typeof camera === 'undefined' || !camera) return null;
      var wp = f.worldJoint('head');
      _v3.set(wp.x, wp.y+0.28, wp.z);
      _v3.project(camera);
      if (_v3.z > 1) return null;
      return { x:(_v3.x*0.5+0.5)*window.innerWidth, y:(-_v3.y*0.5+0.5)*window.innerHeight };
    }catch(e){ return null; }
  }
  function updateGauge(f, slot){
    try{
      var rings = ringPool();
      var r = rings[slot];
      if (!r) return;
      var st = f._customStun;
      if (!st || st.t <= 0 || (f.hp||0) <= 0){
        r.el.style.display = 'none';
        return;
      }
      var s = headScreen(f);
      if (!s){ r.el.style.display = 'none'; return; }
      r.el.style.left = s.x+'px';
      r.el.style.top = s.y+'px';
      r.el.style.display = 'block';
      if (r.arc){
        r.arc.setAttribute('stroke', st.daze ? '#b26bff' : '#ffd24a');
        r.arc.setAttribute('stroke-dashoffset', String(113*(1 - clamp(st.t/st.max, 0, 1))));
      }
    }catch(e){}
  }
  function hideGaugesFrom(slot){
    try{
      var rings = ringPool();
      for (var i=slot;i<rings.length;i++) rings[i].el.style.display='none';
    }catch(e){}
  }

  // ── STUN / DAZE CORE ──────────────────────────────────────────────────────
  function isDown(f){
    try{ return !!(f.isDown && f.isDown()); }
    catch(e){ return !!(f.ragdoll || f.state==='down'); }
  }
  function initStun(f){
    // DAZE TRIGGER (implementation decision — Mars specified the daze
    // mechanic, not its trigger): a knockdown while already rocked
    // (rockedT>0) or standing-stunned/stumbling dazes instead of stunning.
    // That is the engine's own escalation (applyDamage: a follow-up while
    // rocked drops you), so the daze marks the harder drop.
    var dazed = ((f.rockedT||0) > 0) || f.state==='stun' || f.state==='stumble';
    // The stun clock mirrors the engine's own rest formula (updateRagdoll
    // stage 4): 1.0 x stamina x hp x self-hurt (RECOVER TUNE 2026-12-18) — the stun IS the get-up
    // clock, so mashing it down gets you up sooner through the real path.
    var stamF = (f.stamina != null) ? (1 - clamp(f.stamina/(f.maxStamina||100), 0, 1)*0.35) : 1;
    var hpF = clamp(1 + (1 - (f.hp||0)/(f.maxHp||100))*0.30, 1, 1.30);
    var selfHurt = (f._deliverSelfHurt||0);
    var base = 1.0 * stamF * hpF * (1 + selfHurt*0.45); // RECOVER TUNE 2026-12-18: mirrors updateRagdoll restNeed base (was 1.3 in both)
    var dur = dazed ? base*2.2 : base;
    dur = clamp(dur, 0.8, dazed ? 8 : 4);
    f._customStun = { t: dur, max: dur, daze: !!dazed };
    f._downSince = nowMs();
    f._lbRise = false;
    try{ f.downTimer = 0; }catch(e){}   // hand the clock from v154 to this system
    if (dazed) ST.dazes++; else ST.stuns++;
  }
  function tick(f, dt){
    dt = Math.min(dt || 0.016, 0.05);
    if ((f._groggyT||0) > 0) f._groggyT = Math.max(0, f._groggyT - dt);
    var down = isDown(f);
    var fs = fightersList();
    var slot = fs.indexOf(f);
    if (!down){
      if (f._customStun){
        if (f._customStun.daze) f._groggyT = 3;   // rising from a daze leaves you groggy
        f._customStun = null;
      }
      if (slot >= 0) updateGauge(f, slot);
      if (slot === 0) hideGaugesFrom(fs.length);
      return;
    }
    if ((f.hp||0) <= 0){ f._customStun = null; if (slot >= 0) updateGauge(f, slot); return; }
    if (!f._customStun) initStun(f);
    var st = f._customStun;
    if (st && st.t > 0){
      st.t = Math.max(0, st.t - dt);
      if (st.t <= 0) ST.cleared++;
    }
    if (slot >= 0) updateGauge(f, slot);
    if (slot === 0) hideGaugesFrom(fs.length);
    // crawl (player only, stun clear, not pinned)
    if (f.isPlayer && st && st.t <= 0 && f.state!=='pinnedDown') crawl(f, dt);
  }

  // ── CRAWL (C11: move while grounded) ──────────────────────────────────────
  // joy/keys are lexical inside the input IIFE, not on window — so this brick
  // tracks the stick itself with read-only listeners (it never calls
  // preventDefault and never writes the engine's input state).
  var STICK = { x:0, y:0, active:false };
  var CKEYS = {};
  function armStick(){
    try{
      var js = document.getElementById('joystick');
      if (js && !js.__customStick){
        js.__customStick = true;
        var id = null;
        var upd = function(t){
          var r = js.getBoundingClientRect();
          var dx = t.clientX - (r.left + r.width/2), dy = t.clientY - (r.top + r.height/2);
          var d = Math.hypot(dx,dy), max = 46;
          if (d > max){ dx = dx/d*max; dy = dy/d*max; }
          STICK.x = dx/max; STICK.y = dy/max; STICK.active = true;
        };
        js.addEventListener('touchstart', function(e){ try{ var t = e.changedTouches[0]; id = t.identifier; upd(t); }catch(err){} }, {passive:true});
        js.addEventListener('touchmove', function(e){ try{ for (var i=0;i<e.changedTouches.length;i++){ if (e.changedTouches[i].identifier===id) upd(e.changedTouches[i]); } }catch(err){} }, {passive:true});
        var end = function(e){ try{ for (var i=0;i<e.changedTouches.length;i++){ if (e.changedTouches[i].identifier===id){ id=null; STICK.active=false; STICK.x=0; STICK.y=0; } } }catch(err){} };
        js.addEventListener('touchend', end, {passive:true});
        js.addEventListener('touchcancel', end, {passive:true});
        js.addEventListener('mousedown', function(e){ try{ id='mouse'; upd(e); }catch(err){} });
        window.addEventListener('mousemove', function(e){ try{ if (id==='mouse') upd(e); }catch(err){} });
        window.addEventListener('mouseup', function(){ try{ if (id==='mouse'){ id=null; STICK.active=false; STICK.x=0; STICK.y=0; } }catch(err){} });
      }
      if (!window.__customKeys){
        window.__customKeys = true;
        window.addEventListener('keydown', function(e){ try{ CKEYS[(e.key||'').toLowerCase()] = true; }catch(err){} });
        window.addEventListener('keyup', function(e){ try{ CKEYS[(e.key||'').toLowerCase()] = false; }catch(err){} });
      }
    }catch(e){}
  }
  function crawl(f, dt){
    var sx = 0, sz = 0;
    if (STICK.active){ sx += STICK.x; sz += -STICK.y; }
    if (CKEYS['a'] || CKEYS['arrowleft']) sx -= 1;
    if (CKEYS['d'] || CKEYS['arrowright']) sx += 1;
    if (CKEYS['w'] || CKEYS['arrowup']) sz += 1;
    if (CKEYS['s'] || CKEYS['arrowdown']) sz -= 1;
    var m = Math.hypot(sx, sz);
    if (m < 0.25) return;
    sx /= Math.max(1, m); sz /= Math.max(1, m);
    var ca = 0;
    try{ ca = (typeof camAngle !== 'undefined') ? camAngle : 0; }catch(e){ ca = 0; }
    // camera-relative axes (the same mapping readPlayerInput uses)
    var rx = Math.sin(ca), rz = -Math.cos(ca), fx = -Math.cos(ca), fz = -Math.sin(ca);
    var ix = sx*rx + sz*fx, iz = sx*rz + sz*fz;
    try{
      if (f.V && f.V.pelvis && f.V.pelvis.impulse){
        // TUNING KNOB: 0.05/frame is a slow drag; the ragdoll's ground
        // friction caps the speed. Verify by playtest, tune here.
        f.V.pelvis.impulse(ix*0.05*v2imp(), 0, iz*0.05*v2imp());
        ST.crawlFrames++;
      }
    }catch(e){}
  }

  // ── GROUND FIGHTING (C11) ─────────────────────────────────────────────────
  // The downed fighter's strike/grapple go through the REAL hit path:
  // registerHit (damage, block, knockback, momentum) + triggerKnockdown (the
  // trip's drop). The ragdoll IS the animation — the striking limb is driven
  // at the opponent with a real impulse, not a clip (a ragdoll body has no
  // procedural pose to override; the K26 one-shot player refuses ragdolls).
  function faceOpp(f, opp){
    try{
      f.facing = (opp && opp.x > f.x) ? 0 : Math.PI;
      f.dir = (opp && opp.x > f.x) ? 1 : -1;
    }catch(e){}
  }
  function impulseLimb(f, joint, opp, mag){
    try{
      if (!f.V || !f.V[joint] || !f.V[joint].impulse) return;
      var dx = (opp.x - f.x), dz = ((opp.z||0) - (f.z||0));
      var dl = Math.hypot(dx, dz) || 1;
      var V2 = v2imp();
      f.V[joint].impulse(dx/dl*mag*V2, 0.35*mag*V2, dz/dl*mag*V2);
    }catch(e){}
  }
  function regHit(){
    try{
      // Prefer the live window.registerHit (every engine wrapper applied,
      // including the secondary-motion hook); __registerHit is the spliced
      // base as a fallback if the live one is ever missing.
      if (typeof window.registerHit === 'function') return window.registerHit;
      if (typeof window.__registerHit === 'function') return window.__registerHit;
      if (typeof registerHit === 'function') return registerHit;
    }catch(e){}
    return null;
  }
  function groundStrike(f, opp, d, kind){
    if (d > 1.1){ impulseLimb(f, 'ftR', opp, 0.7); ST.groundWhiffs++; return 'whiff'; }
    faceOpp(f, opp);
    var kick = (kind==='kick');
    var heavy = (kind==='cross');
    var move = { name: kick ? 'UP-KICK FROM THE MAT' : (heavy ? 'GROUND ELBOW' : 'UPPERCUT FROM THE MAT'),
      cat:'STRIKE', limb: kick ? 'RIGHT KICK' : 'RIGHT CROSS',
      traj: kick ? 'STRAIGHT' : 'UPPERCUT', height:'LOW',
      power: kick ? 40 : (heavy ? 44 : 34), speed: 80, _groundFight:true };
    impulseLimb(f, kick ? 'ftR' : 'haR', opp, kick ? 1.1 : 0.8);
    var RH = regHit();
    if (!RH) return 'no-registerHit';
    try{ RH(f, move); ST.groundStrikes++; return 'hit'; }
    catch(e){ return 'error'; }
  }
  function groundTrip(f, opp, d){
    if (d > 1.1){ impulseLimb(f, 'ftR', opp, 0.7); ST.groundWhiffs++; return 'whiff'; }
    faceOpp(f, opp);
    impulseLimb(f, 'ftL', opp, 1.2);
    impulseLimb(f, 'ftR', opp, 1.2);
    var move = { name:'LEG-GRAB TRIP', cat:'THROW', limb:'RIGHT KICK',
      traj:'STRAIGHT', height:'LOW', power:30, speed:80, _groundFight:true };
    var RH = regHit();
    if (RH){ try{ RH(f, move); }catch(e){} }
    try{ opp.triggerKnockdown(f.dir, 1.0); ST.groundTrips++; }
    catch(e){ return 'error'; }
    return 'trip';
  }
  function groundFight(f, kind){
    if (!f) return 'none';
    if (f.state==='pinnedDown') return 'pinned';   // the pin minigame owns that state
    var st = f._customStun;
    if (st && st.t > 0){   // stunned: the buttons mash the gauge, they don't fight
      try{ if (window.__stunMash) window.__stunMash(f); }catch(e){}
      return 'mash';
    }
    if (!isDown(f)) return 'notdown';
    var now = nowMs();
    if ((f._gfCd||0) > now) return 'cooldown';
    f._gfCd = now + 500;
    var opp = null;
    try{ opp = f.opponent && f.opponent(); }catch(e){ opp = null; }
    if (!opp || (opp.isDown && opp.isDown())) return 'no-target';
    var d = Math.hypot(opp.x - f.x, (opp.z||0) - (f.z||0));
    if (kind==='grab') return groundTrip(f, opp, d);
    if (kind==='jab' || kind==='cross' || kind==='kick') return groundStrike(f, opp, d, kind);
    return 'ignored';
  }
  // The touch handler's down-gate (injector splice): stunned -> mash + consume
  // the press; clear -> fall through to playerAttack's ground branch.
  function gateDownButton(f, kind){
    try{
      if (!f || !isDown(f)) return false;
      var st = f._customStun;
      if (st && st.t > 0){
        try{ if (window.__stunMash) window.__stunMash(f); }catch(e){}
        return true;
      }
      return false;
    }catch(e){ return false; }
  }

  // ── LB TO RISE (C9) ───────────────────────────────────────────────────────
  function isClearToRise(f){
    try{
      if (!f || !isDown(f)) return false;
      var st = f._customStun;
      return !st || st.t <= 0;
    }catch(e){ return false; }
  }
  function riseFromGround(f){
    try{
      if (!f || !isDown(f)) return false;
      var st = f._customStun;
      if (st && st.t > 0) return false;   // still stunned: LB does nothing
      f._lbRise = true;
      try{ f.exitRagdollToGetup(); }
      catch(e){
        // non-ragdoll downs (corner slumps) have no verlet body — the
        // watchdog's direct fallback (same code it uses at 8s)
        try{ f.ragdoll=false; f.state='getup'; f.stateTime=0; f.getupStage=0; f._groundT=0; }
        catch(e2){ f._lbRise=false; return false; }
      }
      if (isDown(f)){ f._lbRise = false; return false; }
      ST.lbRises++;
      return true;
    }catch(e){ return false; }
  }

  // ── TAUNTS 4+1 (C3) ───────────────────────────────────────────────────────
  // 5 taunts per D-pad direction. Slot 1 is the fighter's existing kit entry
  // (equipped overrides respected); slots 2-5 are deterministic draws from
  // BANNON_TAUNTS' catalogue. SELECTION IS A PROPOSAL (CONTROLS_SPEC §3):
  // tap cycles 1-4 inside a 1s window; LT + direction plays the 5th. Mars
  // specified 4+1, not the selection mechanism.
  var DIRS = ['up','left','right','down'];
  function kit5Of(f){
    if (f && f._tauntKit5) return f._tauntKit5;
    var T = null;
    try{ T = window.BANNON_TAUNTS || null; }catch(e){ T = null; }
    var cat = [];
    try{ cat = (T && T.catalogue) ? T.catalogue() : []; }catch(e){ cat = []; }
    if (!cat.length){
      // fallback: the hard-coded cluster (entries lack label/impact — map them)
      try{
        var TC = (typeof TAUNT_CLUSTER !== 'undefined') ? TAUNT_CLUSTER : null;
        if (TC) for (var k in TC) cat.push({ clip:TC[k].clip, label:TC[k].name, crowd:!!TC[k].crowd, impact:false, engine:'STRIKE_KICK' });
      }catch(e){}
    }
    var base = null;
    try{ base = T ? T.kitOf(f) : null; }catch(e){ base = null; }
    // deterministic per-fighter shuffle (the same FNV shuffle BANNON_TAUNTS uses)
    var pool = cat.slice();
    var h = 2166136261;
    var s = String((f && (f.name || f.specName || f.id)) || 'anon');
    for (var i=0;i<s.length;i++){ h ^= s.charCodeAt(i); h = (h*16777619)>>>0; }
    for (var i2 = pool.length-1; i2 > 0; i2--){
      var j = ((h ^ (i2*2654435761))>>>3) % (i2+1);
      var t = pool[i2]; pool[i2]=pool[j]; pool[j]=t;
    }
    var kit5 = {};
    var pi = 0;
    for (var d=0; d<DIRS.length; d++){
      var dir = DIRS[d];
      var arr = [];
      if (base && base[dir]) arr.push(base[dir]);
      var guard = 0;
      while (arr.length < 5 && pool.length && guard < pool.length*3){
        guard++;
        var c = pool[pi % pool.length]; pi++;
        var dup = false;
        for (var k=0;k<arr.length;k++) if (arr[k].clip===c.clip){ dup=true; break; }
        if (!dup) arr.push(c);
      }
      // the catalogue holds 19 clips for 20 slots: one clip repeats (the
      // repeat lands on the least-visible slot by construction — the draws
      // run across directions in order, so it falls on down[4]).
      while (arr.length < 5) arr.push(arr[0] || { clip:'TAUNT', label:'Taunt', crowd:true, impact:false, engine:'STRIKE_KICK' });
      kit5[dir] = arr;
    }
    try{ if (f) f._tauntKit5 = kit5; }catch(e){}
    return kit5;
  }
  function tauntIndex(f, dir){
    var now = nowMs();
    f._tauntIdx = f._tauntIdx || {};
    f._tauntTapT = f._tauntTapT || {};
    var lt = false;
    try{ lt = !!((window.heldBtns && window.heldBtns['run']) || window._runKeyHeld); }catch(e){}
    if (lt){ f._tauntIdx[dir] = 4; f._tauntTapT[dir] = now; return 4; }
    var last = f._tauntTapT[dir] || 0;
    var cur = f._tauntIdx[dir] || 0;
    if (now - last < 1000 && cur < 4) cur = (cur + 1) % 4;
    else cur = 0;
    f._tauntIdx[dir] = cur;
    f._tauntTapT[dir] = now;
    return cur;
  }
  function hookTaunts(){
    try{
      if (typeof window.performTaunt !== 'function') return false;
      if (window.performTaunt.__custom) return true;
      var orig = window.performTaunt;
      var w = function(dir){
        try{
          var fs = fightersList();
          var p = fs[0] || null;
          if (p){
            var idx = tauntIndex(p, dir);
            var kit5 = kit5Of(p);
            var entry = kit5[dir] && kit5[dir][idx];
            if (entry){
              // ensure the fighter's kit exists, then point this direction
              // at the selected entry: performTaunt AND BANNON_TAUNTS'
              // inner wrapper both read the cached kit, so the announce,
              // the impact/strike mode and the animation all follow it.
              try{
                var T = window.BANNON_TAUNTS;
                if (T && T.kitOf) T.kitOf(p);
              }catch(e){}
              try{ if (p._tauntKit) p._tauntKit[dir] = entry; }catch(e){}
              ST.taunts++;
              ST.lastTaunt = dir + '[' + idx + '] ' + (entry.label || entry.clip || '');
            }
          }
        }catch(e){}
        return orig.apply(this, arguments);
      };
      w.__custom = true;
      if (orig.__bt) w.__bt = true;   // propagate BANNON_TAUNTS' guard
      window.performTaunt = w;
      return true;
    }catch(e){ return false; }
  }

  // ── WRAPS ─────────────────────────────────────────────────────────────────
  function hookMash(){
    try{
      if (typeof window.__stunMash !== 'function') return false;
      if (window.__stunMash.__custom) return true;
      var orig = window.__stunMash;
      var w = function(f){
        var r = false;
        try{
          if (f && f._customStun && f._customStun.t > 0){
            f._customStun.t = Math.max(0, f._customStun.t - 0.14);
            ST.mashes++;
            r = true;
          }
        }catch(e){}
        try{ if (orig) r = orig(f) || r; }catch(e){}
        return r;
      };
      w.__custom = true;
      window.__stunMash = w;
      return true;
    }catch(e){ return false; }
  }
  function hookExit(){
    try{
      if (typeof Fighter !== 'function' || !Fighter.prototype
          || typeof Fighter.prototype.exitRagdollToGetup !== 'function') return false;
      if (Fighter.prototype.exitRagdollToGetup.__custom) return true;
      var orig = Fighter.prototype.exitRagdollToGetup;
      var w = function(){
        var st = this._customStun;
        if (st){
          // FAIL-SAFE: no fighter is ever stuck down — past 8s (the
          // watchdog's own threshold) the rise is allowed regardless of
          // the stun clock, so a dead ticker can never trap a body.
          var downMs = nowMs() - (this._downSince||0);
          if (downMs > 8000){ this._lbRise = false; return orig.apply(this, arguments); }
          if (st.t > 0) return;   // still stunned/dazed: cannot rise
          // Gauge clear: the PLAYER rises on LB; the CPU rises on its own.
          // RECOVER ROOT FIX (2026-12-18): LB-rise is wired only for
          // fighters[0] (ZONE button); gating any isPlayer-flagged body
          // (harness-held opponent, 2P) trapped it down until the 8s
          // fail-safe. Only the actual player waits for LB.
          if (this.isPlayer && fightersList()[0] === this && !this._lbRise) return;
        }
        this._lbRise = false;
        return orig.apply(this, arguments);
      };
      w.__custom = true;
      Fighter.prototype.exitRagdollToGetup = w;
      return true;
    }catch(e){ return false; }
  }
  function hookMove2D(){
    try{
      if (typeof Fighter !== 'function' || !Fighter.prototype
          || typeof Fighter.prototype.move2D !== 'function') return false;
      if (Fighter.prototype.move2D.__custom) return true;
      var orig = Fighter.prototype.move2D;
      var w = function(ix, iz, dt){
        // GROGGY (C10): a fighter who rose from a daze moves at 0.6x while
        // _groggyT runs. The speed lives in the engine's own move2D — this
        // only scales the intent, it never reimplements movement.
        if ((this._groggyT||0) > 0){ ix *= 0.6; iz *= 0.6; }
        return orig.call(this, ix, iz, dt);
      };
      w.__custom = true;
      Fighter.prototype.move2D = w;
      return true;
    }catch(e){ return false; }
  }
  function hookUpdate(){
    try{
      if (typeof Fighter !== 'function' || !Fighter.prototype
          || typeof Fighter.prototype.update !== 'function') return false;
      if (Fighter.prototype.update.__custom) return true;
      var orig = Fighter.prototype.update;
      var w = function(dt){
        var r = orig.apply(this, arguments);
        // The ticker must NEVER throw: this is the hottest path in the
        // engine and HEAL quarantines methods that throw (a quarantine
        // here would freeze the fighter). Everything is guarded.
        try{ tick(this, dt); }catch(e){}
        return r;
      };
      w.__custom = true;
      // Propagate the watchdog's flag if it already wrapped (load-order
      // surprise): the watchdog checks __grapWatchdog before wrapping.
      if (orig.__grapWatchdog) w.__grapWatchdog = true;
      Fighter.prototype.update = w;
      return true;
    }catch(e){ return false; }
  }

  // ── ARM ───────────────────────────────────────────────────────────────────
  var HOOKS = { update:false, exit:false, move2d:false, mash:false, taunts:false };
  function arm(n){
    try{
      if (!HOOKS.update) HOOKS.update = hookUpdate();
      if (!HOOKS.exit) HOOKS.exit = hookExit();
      if (!HOOKS.move2d) HOOKS.move2d = hookMove2D();
      if (!HOOKS.mash) HOOKS.mash = hookMash();
      if (!HOOKS.taunts) HOOKS.taunts = hookTaunts();
      armStick();
    }catch(e){}
    var done = HOOKS.update && HOOKS.exit && HOOKS.move2d && HOOKS.mash && HOOKS.taunts;
    if (!done && n < 300) setTimeout(function(){ arm(n+1); }, 250);
    return done;
  }
  arm(0);

  window.BANNON_CUSTOM = {
    gateDownButton: gateDownButton,
    groundFight: groundFight,
    riseFromGround: riseFromGround,
    isClearToRise: isClearToRise,
    kit5Of: kit5Of,
    stats: function(){
      var live = [];
      try{
        var fs = fightersList();
        for (var i=0;i<fs.length;i++){
          var f = fs[i];
          var st = f._customStun || null;
          live.push({
            name: (f.opts && f.opts.name) || f.name || ('P'+(i+1)),
            isPlayer: !!f.isPlayer,
            state: f.state || null, ragdoll: !!f.ragdoll,
            down: isDown(f),
            stunT: st ? +st.t.toFixed(2) : null,
            stunMax: st ? +st.max.toFixed(2) : null,
            daze: !!(st && st.daze),
            groggyT: +((f._groggyT||0).toFixed(2)),
            cutValue: f._cutValue || 0,
            bleeding: !!f.isBleeding
          });
        }
      }catch(e){}
      return {
        hooks: { update: HOOKS.update, exit: HOOKS.exit, move2d: HOOKS.move2d,
                 mash: HOOKS.mash, taunts: HOOKS.taunts,
                 updateWrapped: !!((typeof Fighter !== 'undefined') && Fighter.prototype && Fighter.prototype.update && Fighter.prototype.update.__custom),
                 exitWrapped: !!((typeof Fighter !== 'undefined') && Fighter.prototype && Fighter.prototype.exitRagdollToGetup && Fighter.prototype.exitRagdollToGetup.__custom),
                 registerHit: (typeof window.__registerHit === 'function') || (typeof window.registerHit === 'function') },
        counts: { stuns: ST.stuns, dazes: ST.dazes, cleared: ST.cleared,
                  mashes: ST.mashes, lbRises: ST.lbRises,
                  groundStrikes: ST.groundStrikes, groundTrips: ST.groundTrips,
                  groundWhiffs: ST.groundWhiffs, taunts: ST.taunts,
                  crawlFrames: ST.crawlFrames },
        lastTaunt: ST.lastTaunt,
        live: live
      };
    }
  };
  try{ console.log('%c[BANNON_CUSTOM] custom mechanics live (stun/daze/ground/taunts/meters)', 'color:#b26bff'); }catch(e){}
})();
// === BANNON_CUSTOM — END ===
