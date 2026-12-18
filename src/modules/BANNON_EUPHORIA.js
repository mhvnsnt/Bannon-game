/* BANNON_EUPHORIA — Euphoria-style active ragdoll + J_Opponent paired moves
 * + clip-authored attack timing. v1.0.0.
 *
 * Layered ON TOP of the reconciled physics (movement v1.2.0 + AR v1.0.17+).
 * This layer CALLS the reconciled code — it never reimplements or
 * double-drives bodies. Three parts:
 *
 * (1) ACTIVE RAGDOLL BEHAVIOURS (Euphoria-style). Via the AR v1.0.18 ghost
 *     hook (window.BANNON_AR_GHOST_HOOK, called inside readGhost after the
 *     ghost positions are read, before the dirs are derived) + the
 *     f._euphStiff strength multiplier in strengthDial + the AR
 *     propImpulseToFighter shove seam. LIVE in v1: CatchFall/ArmsBrace
 *     (hands reach for the floor on a fall), Writhe (a downed fighter
 *     struggles instead of lying limp), Stagger (a hurt fighter is shoved
 *     by the blow and the AR balance stepper recovers them), HeadDodge
 *     (a flinch dip when an attack starts in range). Tackle / FreeFall /
 *     Protect / Shield / ReachForBody / ReachForWorld stay catalogue —
 *     the seams exist (ghost hook + propImpulseToFighter) but the
 *     behaviours are not implemented; see docs/EUPHORIA.md.
 *
 * (2) PAIRED MOVES via J_Opponent. The baked K26 clips are pelvis-anchored
 *     (no root position), so the receiver's per-frame placement during a
 *     grapple lives in assets/moves/2k26/k26-opponent-tracks.json,
 *     extracted from the source AnimIT clips (tools/retarget/
 *     extract_opponent_tracks.cjs). The driver wraps _slamVictimKin
 *     (deliver) and poseGrabbed (lift/carry) AFTER the originals: the
 *     original applies the VIC clip pose + procedural placement, and this
 *     layer overrides ONLY the victim's root (x/z/y/facing) from the
 *     track, blended in over the first 0.55 s of the lift. The track is
 *     sampled on the ATTACKER's clip phase (the same __clipPhase call the
 *     attacker uses), so the two bodies stay in lockstep. Activates when
 *     the K26 grapple clips are bound (BANNON_K26_COMBAT, lane (a)'s
 *     PR-2); until then it is inert — it never binds clips itself.
 *
 * (3) CLIP-AUTHORED ATTACK TIMING. Strike contacts from
 *     assets/moves/2k26/k26-contact-timing.json (human-measured roles
 *     contacts) are written into __authoredHits when __resolveMoveClip
 *     resolves a strike to a timed clip (the engine's multi-hit path
 *     already reads __authoredHits). Grapple release phases from the
 *     same file (hips-impact moments) are read by the poseDeliver edit
 *     (see the injector) via releasePhaseFor(). Clips without timing
 *     keep the engine fallback (0.42-0.58 strike window, 0.5 release).
 *     The crossing-based hit registration that makes authored contacts
 *     robust at low fps is lane (a)'s PR-2 — this brick only supplies
 *     the data, it does not duplicate the crossing fix.
 *
 * ALSO: this brick's injector fixes brick 71's _slamVictimKin wrapper
 * (it drops pos/f, so the base throws TypeError on every deliver frame
 * and the victim's deliver placement + VIC clip never run — verified
 * with the verbatim code in euphoria/slamkin_harness.cjs). The fix is
 * `_origSlamKin.apply(this, arguments)` in both engine files. The
 * brick's own _slamVictimKin wrap ALSO try/catches the original, so a
 * throw there can never kill the frame again.
 *
 * Kill switch: window.BANNON_EUPHORIA_OFF = true (before load) installs
 * nothing. window.BANNON_EUPHORIA.disable() restores the originals.
 * Node-safe self-test: BANNON_EUPHORIA.selfTest() (or require() it).
 */
(function(){
'use strict';
var VERSION = '1.0.0';
var W = (typeof window !== 'undefined') ? window : (typeof globalThis !== 'undefined' ? globalThis : {});

/* ---------------- config ---------------- */
var CFG = {
  tracksUrl: 'assets/moves/2k26/k26-opponent-tracks.json',
  timingUrl: 'assets/moves/2k26/k26-contact-timing.json',
  blendLiftS: 0.55,      // blend the track in over the first 0.55 s of the lift
  braceRampS: 0.15,      // brace weight 0->1 in 0.15 s
  braceDecayS: 0.30,     // brace weight 1->0 in 0.30 s
  braceFallV: -1.5,      // pelvis vertical velocity (m/s) that counts as falling
  flinchRange: 1.6,      // m — flinch when an attack starts inside this range
  flinchChance: 0.5,     // not every attack earns a flinch
  flinchDurS: 0.28,
  staggerImpulse: 6.0,   // N*s shove on a hurt transition
  writheStiff: 4.0,      // down-fighter strength multiplier while writhing (0.05*4 = 0.2)
  braceStiff: 1.3
};

/* ---------------- state ---------------- */
var ST = { installed: false, tracksLoaded: false, timingLoaded: false,
  tracksApplied: 0, releasesOverridden: 0, staggers: 0, flinches: 0,
  braces: 0, slamKinErrors: 0, errors: 0, lastError: null };
var TRACKS = null, TIMING = null;
var HIT_CLIP = {}; // moveName -> clipName for the __authoredHits entries WE set
var ORIG = {};     // saved originals for disable()

/* ---------------- pure helpers (node-safe) ---------------- */
function clamp(v, lo, hi){ return v < lo ? lo : (v > hi ? hi : v); }
function lerp(a, b, t){ return a + (b - a) * t; }
function smoothstep(t){ t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }
function lerpAngle(a, b, t){
  var d = b - a;
  while (d > Math.PI) d -= 2 * Math.PI;
  while (d < -Math.PI) d += 2 * Math.PI;
  return a + d * t;
}
/* J-space offset [fwd, left] at a facing -> world (x, z). The engine's
 * forward() is (cos f, -sin f); local +Z (J-left) rotates to (sin f, cos f). */
function jOffsetToWorld(fwd, left, facing){
  var c = Math.cos(facing), s = Math.sin(facing);
  return { x: fwd * c + left * s, z: -fwd * s + left * c };
}
/* Sample a track at time t (seconds from the segment start). Keys are
 * {t, p:[fwd, lift|null, left], yaw}. y is null when EITHER bracketing key
 * has a null lift (procedural height — the engine keeps its own). */
function sampleTrack(track, t){
  var keys = track.keys;
  if (!keys || !keys.length) return null;
  if (t <= keys[0].t) return { p: keys[0].p.slice(), yaw: keys[0].yaw };
  var last = keys[keys.length - 1];
  if (t >= last.t) return { p: last.p.slice(), yaw: last.yaw };
  var lo = 0, hi = keys.length - 1;
  while (hi - lo > 1){ var mid = (lo + hi) >> 1; if (keys[mid].t <= t) lo = mid; else hi = mid; }
  var a = keys[lo], b = keys[hi];
  var u = (t - a.t) / Math.max(1e-6, b.t - a.t);
  var y = (a.p[1] == null || b.p[1] == null) ? null : lerp(a.p[1], b.p[1], u);
  return { p: [lerp(a.p[0], b.p[0], u), y, lerp(a.p[2], b.p[2], u)],
           yaw: lerp(a.yaw, b.yaw, u) };
}
function trackDur(track){ return (track.frameRange[1] - track.frameRange[0]) / 60; }
function releasePhaseFor(clipName){
  if (TIMING && TIMING.grapples && TIMING.grapples[clipName]) return TIMING.grapples[clipName].releasePhase;
  return 0.5;
}
function contactPhaseFor(clipName){
  if (TIMING && TIMING.strikes && TIMING.strikes[clipName]) return TIMING.strikes[clipName].contactPhase;
  return null;
}

/* ---------------- data loading ---------------- */
function loadData(){
  try{
    if (typeof fetch !== 'function') return;
    fetch(CFG.tracksUrl).then(function(r){ if(!r.ok) throw new Error('tracks ' + r.status); return r.json(); })
      .then(function(j){ TRACKS = (j && j.tracks) || null; ST.tracksLoaded = !!TRACKS; })
      .catch(function(e){ ST.errors++; ST.lastError = 'tracks load: ' + (e && e.message); });
    fetch(CFG.timingUrl).then(function(r){ if(!r.ok) throw new Error('timing ' + r.status); return r.json(); })
      .then(function(j){ TIMING = j; ST.timingLoaded = !!TIMING; })
      .catch(function(e){ ST.errors++; ST.lastError = 'timing load: ' + (e && e.message); });
  }catch(e){ ST.errors++; ST.lastError = 'loadData: ' + (e && e.message); }
}

/* ---------------- paired-move driver ---------------- */
function floorYFor(f){
  try{
    if (typeof ZONE_Y !== 'undefined' && ZONE_Y && ZONE_Y[f.zone] != null) return ZONE_Y[f.zone];
  }catch(e){}
  try{ if (typeof RING !== 'undefined' && RING && RING.floorY != null) return RING.floorY; }catch(e){}
  return 0;
}
function mocapOf(by){
  try{
    if (typeof GRAPPLE_POSITIONS === 'undefined') return null;
    var p = GRAPPLE_POSITIONS[by.grapplePos];
    return (p && p.mocap) || null;
  }catch(e){ return null; }
}
/* Override the victim's root from the track. `kind` is 'lift' | 'carry' |
 * 'deliver'. Returns true when a track drove the victim. */
function driveVictim(victim, by, clipName, ph, kind){
  if (!TRACKS) return false;
  var track = TRACKS[clipName];
  if (!track) return false;
  var s = sampleTrack(track, ph * trackDur(track));
  if (!s) return false;
  var off = jOffsetToWorld(s.p[0], s.p[2], by.facing);
  var tx = by.x + off.x, tz = by.z + off.z;
  var tf = by.facing + s.yaw;
  var ty = (s.p[1] == null) ? null : floorYFor(victim) + s.p[1];
  var w = 1;
  if (kind === 'lift'){
    // blend in over the first blendLiftS seconds of the LIFT (the capture
    // starts 1.28 m apart; the engine starts docked — the blend absorbs it).
    // Timed on the lift's own elapsed, not the track phase: the attacker's
    // stateTime includes the lockup, so the track phase is already ~0.2
    // when the lift starts.
    var e = victim._euph || (victim._euph = {});
    if (e.liftT0 == null || e.liftClip !== clipName || (by.stateTime || 0) < e.liftT0){ e.liftT0 = by.stateTime || 0; e.liftClip = clipName; } /* stateTime resets at stage entry: a stale liftT0 from the last grapple read as blend-complete and teleported the victim (lane B run13 root jump 0.43) */
    w = smoothstep(((by.stateTime || 0) - e.liftT0) / CFG.blendLiftS);
  }
  /* Bounded root step: track target can sit ~0.5 m from the docked victim;
     w=1 (carry, or stale blend) must converge as motion, not placement. */
  var _rd = Math.hypot(tx - victim.x, tz - victim.z);
  if (_rd > 1e-6) w = Math.min(w, 0.015 / _rd);
  victim.x = lerp(victim.x, tx, w);
  victim.z = lerp(victim.z, tz, w);
  victim.facing = lerpAngle(victim.facing, tf, w);
  if (victim.root && victim.root.position){
    victim.root.position.x = victim.x;
    victim.root.position.z = victim.z;
    if (ty != null) victim.root.position.y = lerp(victim.root.position.y, ty, w);
  }
  if (victim.root && victim.root.rotation) victim.root.rotation.y = victim.facing;
  ST.tracksApplied++;
  return true;
}
function driveDeliver(victim, by){
  var m = mocapOf(by);
  if (!m || !m.DELIVER) return false;
  // the deliver phase, exactly as the base _slamVictimKin computes it
  // (0.72 s window scaled by _deliverWin — within 9% of poseDeliver's ph).
  var ph = clamp((by.stateTime || 0) / (0.72 * (((by._deliverWin || 0.66)) / 0.66)), 0, 1);
  var drove = driveVictim(victim, by, m.DELIVER, ph, 'deliver');
  // apply the VIC DELIVER clip (the base does this too — re-applying the
  // same clip at the same phase is idempotent, and if the base threw, this
  // is the only application the victim gets).
  try{
    if (m.v && m.v.DELIVER && typeof STUDIO !== 'undefined' && STUDIO.clips &&
        STUDIO.clips[m.v.DELIVER] && W.studioApplyClipPose){
      W.studioApplyClipPose(victim, STUDIO.clips[m.v.DELIVER], ph);
    }
  }catch(e){}
  return drove;
}
function driveHeld(victim){
  var by = victim.grabbedBy;
  if (!by || victim.ragdoll) return false;
  var st = by.grappleStage;
  if (st !== 2 && st !== 3) return false;   // stage 1 is the lockup (no track)
  if (by.state === 'deliver') return false; // _slamVictimKin handles the deliver
  var m = mocapOf(by);
  if (!m) return false;
  var kind = (st === 2) ? 'LIFT' : 'CARRY';
  var clipName = m[kind];
  if (!clipName || !TRACKS || !TRACKS[clipName]) return false;
  // the attacker's clip phase for the same clip (the same __clipPhase call
  // the attacker uses), so the two bodies stay in lockstep.
  var ph;
  try{
    var clip = (typeof STUDIO !== 'undefined' && STUDIO.clips) ? STUDIO.clips[clipName] : null;
    if (W.__clipPhase) ph = W.__clipPhase(clip, by.stateTime, (st === 3 ? 1.2 : 0.55), st === 3, 0.45, 2.2);
    else ph = (st === 3) ? (((by.stateTime || 0) % 1.2) / 1.2) : clamp((by.stateTime || 0) / 0.55, 0, 1);
  }catch(e){ ph = 0; }
  return driveVictim(victim, by, clipName, ph, kind.toLowerCase());
}

/* ---------------- ghost hook (AR v1.0.18 seam) ----------------
 * Called by AR readGhost after the ghost positions are read, before the
 * dirs are derived — so a modified ghost pose drives the motors coherently
 * (the knee bend, root drive and balance all read the modified ghost).
 * The hook only READS per-fighter state the ticker maintains (brace weight,
 * writhe flag, flinch timer); it never touches a physics body. */
function ghostHook(f, g){
  var e = f._euph;
  if (!e || !g || !g.pos) return;
  try{
    // CatchFall / ArmsBrace: hands reach down + out toward the floor.
    if (e.brace > 0.01 && g.pos.shL && g.pos.shR && g.pos.haL && g.pos.haR){
      var w = e.brace;
      var midX = (g.pos.shL.x + g.pos.shR.x) / 2, midZ = (g.pos.shL.z + g.pos.shR.z) / 2;
      var sides = [['shL', 'elL', 'haL', 1], ['shR', 'elR', 'haR', -1]];
      for (var i = 0; i < sides.length; i++){
        var sh = g.pos[sides[i][0]], el = g.pos[sides[i][1]], ha = g.pos[sides[i][2]];
        if (!sh || !ha) continue;
        var ox = sh.x - midX, oz = sh.z - midZ;
        var ol = Math.hypot(ox, oz) || 1;
        var tx = sh.x + (ox / ol) * 0.25, ty = sh.y - 0.45, tz = sh.z + (oz / ol) * 0.25;
        ha.x = lerp(ha.x, tx, w); ha.y = lerp(ha.y, ty, w); ha.z = lerp(ha.z, tz, w);
        if (el){ el.x = lerp(el.x, (sh.x + ha.x) / 2, w); el.y = lerp(el.y, (sh.y + ha.y) / 2, w); el.z = lerp(el.z, (sh.z + ha.z) / 2, w); }
      }
    }
    // Writhe: a downed fighter struggles — slow pelvis oscillation +
    // alternating arm twitches. Small (2-3 cm) so it reads as effort,
    // not as a second animation fighting the ragdoll.
    if (e.writhe > 0.01){
      var now = (typeof performance !== 'undefined' && performance.now) ? performance.now() / 1000 : Date.now() / 1000;
      var ph = now * 2 * Math.PI * 0.8 + (e.writheSeed || 0);
      var w2 = e.writhe;
      if (g.pos.pelvis){ g.pos.pelvis.x += Math.sin(ph) * 0.02 * w2; g.pos.pelvis.z += Math.cos(ph * 0.7) * 0.02 * w2; }
      if (g.pos.chest){ g.pos.chest.y += Math.sin(ph * 0.5) * 0.01 * w2; }
      if (g.pos.haL){ g.pos.haL.y += Math.sin(ph * 2) * 0.03 * w2; }
      if (g.pos.haR){ g.pos.haR.y += Math.sin(ph * 2 + Math.PI) * 0.03 * w2; }
    }
    // HeadDodge: flinch — the head and chest dip and tuck away from the blow.
    if (e.flinch > 0){
      var fw = clamp(e.flinch / CFG.flinchDurS, 0, 1);
      var fc = Math.cos(f.facing || 0), fs = Math.sin(f.facing || 0);
      if (g.pos.head){ g.pos.head.y -= 0.08 * fw; g.pos.head.x -= fc * 0.02 * fw; g.pos.head.z += fs * 0.02 * fw; }
      if (g.pos.chest){ g.pos.chest.y -= 0.04 * fw; }
    }
  }catch(err){ /* the hook must never break readGhost */ }
}

/* ---------------- ticker (per-fighter, per-frame) ----------------
 * Watches state transitions and maintains the ghost-hook state. The
 * stagger shove goes through AR's own propImpulseToFighter — the AR
 * balance stepper then recovers the fighter (that IS the Euphoria
 * stagger: perturb the CoM, let the balance controller step out of it). */
function tickFighter(f, dt){
  var e = f._euph || (f._euph = { brace: 0, flinch: 0, writhe: 0, writheSeed: Math.random() * 6.28, lastState: null, liftT0: null, liftClip: null });
  var d = (dt > 0 && dt < 0.1) ? dt : 1 / 60;
  // --- brace: falling fast, or the AR fall latch is set ---
  var falling = false;
  try{
    if (f._arDrive && f._arDrive.fallen) falling = true;
    else if (f._ar && f._ar.byName && f._ar.byName.pelvis){
      var lv = f._ar.byName.pelvis.linvel();
      if (lv && lv.y < CFG.braceFallV) falling = true;
    }
  }catch(err){}
  var braceTarget = falling ? 1 : 0;
  var prevBrace = e.brace;
  if (braceTarget === 1 && prevBrace < 1) e.brace = Math.min(1, prevBrace + d / CFG.braceRampS);
  if (braceTarget === 0 && prevBrace > 0) e.brace = Math.max(0, prevBrace - d / CFG.braceDecayS);
  if (e.brace > 0.5 && prevBrace <= 0.5) ST.braces++;
  // --- writhe: down but not KO'd, AR live ---
  var down = (f.state === 'down' && (f.hp == null || f.hp > 0));
  e.writhe = down ? 1 : 0;
  // --- strength multiplier for the AR dial (v1.0.18 seam) ---
  if (e.writhe) f._euphStiff = CFG.writheStiff;
  else if (e.brace > 0.5) f._euphStiff = CFG.braceStiff;
  else if (f._euphStiff != null) delete f._euphStiff;
  // --- flinch timer ---
  if (e.flinch > 0) e.flinch = Math.max(0, e.flinch - d);
  // --- state transitions ---
  var st = f.state;
  if (st !== e.lastState){
    // Stagger: entering a hurt state — shove the torso along the blow and
    // let the AR balance stepper recover. The impulse direction is away
    // from the opponent; the magnitude scales with the move power when the
    // engine exposes it, else the configured default.
    if (st === 'hurt' || st === 'stumble' || st === 'rocked' || st === 'flinch' || st === 'stun'){
      try{
        var opp = (typeof f.opponent === 'function') ? f.opponent() : null;
        var dx = 0, dz = 0;
        if (opp && opp.x != null && f.x != null){
          dx = f.x - opp.x; dz = f.z - opp.z;
          var dl = Math.hypot(dx, dz) || 1; dx /= dl; dz /= dl;
        } else if (opp && opp.facing != null){
          dx = Math.cos(opp.facing); dz = -Math.sin(opp.facing);
        }
        var mag = CFG.staggerImpulse;
        try{
          var mv = (opp && (opp._attackMove || (opp.attackData && opp.attackData.move))) || null;
          if (mv && mv.power != null) mag = clamp(3 + mv.power * 0.5, 3, 10);
        }catch(err2){}
        var AR = W.BANNON_ACTIVERAGDOLL;
        if (AR && AR.propImpulseToFighter) AR.propImpulseToFighter(f, { x: dx * mag, y: 0.5, z: dz * mag }, 'torso');
        f._staggerT = 0.4; // AR's dial reads this: half strength while staggered
        ST.staggers++;
      }catch(err){}
    }
    e.lastState = st;
  }
  // --- flinch trigger: the opponent just started an attack in range ---
  if (e.flinch <= 0 && (st === 'idle' || st === 'walk' || st === 'block' || st === 'guard')){
    try{
      var o2 = (typeof f.opponent === 'function') ? f.opponent() : null;
      if (o2 && o2.state === 'attack' && (o2.stateTime || 0) < 0.12 && o2.x != null && f.x != null){
        var dist = Math.hypot(o2.x - f.x, o2.z - f.z);
        if (dist < CFG.flinchRange && Math.random() < CFG.flinchChance){
          e.flinch = CFG.flinchDurS;
          ST.flinches++;
        }
      }
    }catch(err){}
  }
  // --- clear the lift blend anchor when the hold ends (the victim's state
  // during a grapple is 'grabbed'; grabbedBy is the reliable signal) ---
  if (!f.grabbedBy && e.liftT0 != null){ e.liftT0 = null; e.liftClip = null; }
}

/* ---------------- install ---------------- */
function installAll(){
  if (ST.installed) return true;
  if (W.BANNON_EUPHORIA_OFF) return false;
  try{
    if (typeof Fighter === 'undefined') return false;
    // ghost hook (AR v1.0.18 calls it; older AR never does — harmless)
    W.BANNON_AR_GHOST_HOOK = ghostHook;
    // _slamVictimKin: call the original (guarded — a throw there must never
    // kill the frame again), then drive the victim from the track.
    if (Fighter.prototype._slamVictimKin && !Fighter.prototype._slamVictimKin.__euphoria){
      ORIG.slamKin = Fighter.prototype._slamVictimKin;
      var _sk = ORIG.slamKin;
      Fighter.prototype._slamVictimKin = function(by, pos, f){
        try{ _sk.apply(this, arguments); }
        catch(err){ ST.slamKinErrors++; ST.lastError = 'slamKin: ' + (err && err.message); }
        try{ driveDeliver(this, by); }catch(err2){ ST.errors++; ST.lastError = 'driveDeliver: ' + (err2 && err2.message); }
      };
      Fighter.prototype._slamVictimKin.__euphoria = true;
    }
    // poseGrabbed: the original runs the crane + VIC clip; then the track
    // overrides the victim's root for the lift/carry.
    if (Fighter.prototype.poseGrabbed && !Fighter.prototype.poseGrabbed.__euphoria){
      ORIG.poseGrabbed = Fighter.prototype.poseGrabbed;
      var _pg = ORIG.poseGrabbed;
      Fighter.prototype.poseGrabbed = function(dt){
        var r = _pg.apply(this, arguments);
        try{ driveHeld(this); }catch(err){ ST.errors++; ST.lastError = 'driveHeld: ' + (err && err.message); }
        return r;
      };
      Fighter.prototype.poseGrabbed.__euphoria = true;
    }
    // __resolveMoveClip: write the clip's contact into __authoredHits.
    // Only touches entries WE set (tracked in HIT_CLIP) — K26_COMBAT's
    // pins and any other author's entries are never deleted.
    if (typeof W.__resolveMoveClip === 'function' && !W.__resolveMoveClip.__euphoria){
      ORIG.resolveMoveClip = W.__resolveMoveClip;
      var _rmc = ORIG.resolveMoveClip;
      W.__resolveMoveClip = function(f, m){
        var r = _rmc.apply(this, arguments);
        try{
          var clip = r || (m && m.clip);
          var name = m && m.name;
          if (clip && name && contactPhaseFor(clip) != null){
            W.__authoredHits = W.__authoredHits || {};
            W.__authoredHits[name] = [{ t: contactPhaseFor(clip) }];
            HIT_CLIP[name] = clip;
          } else if (name && HIT_CLIP[name] && HIT_CLIP[name] !== clip){
            if (W.__authoredHits) delete W.__authoredHits[name];
            delete HIT_CLIP[name];
          }
        }catch(err){}
        return r;
      };
      W.__resolveMoveClip.__euphoria = true;
    }
    // Fighter.update: the behaviour ticker.
    if (Fighter.prototype.update && !Fighter.prototype.update.__euphoria){
      ORIG.update = Fighter.prototype.update;
      var _up = ORIG.update;
      Fighter.prototype.update = function(dt){
        var r = _up.apply(this, arguments);
        try{ tickFighter(this, dt); }catch(err){ ST.errors++; ST.lastError = 'tick: ' + (err && err.message); }
        return r;
      };
      Fighter.prototype.update.__euphoria = true;
    }
    loadData();
    ST.installed = true;
    try{ console.log('%c[BANNON_EUPHORIA] v' + VERSION + ' online (active ragdoll + J_Opponent paired moves + clip timing)', 'color:#7CFC00'); }catch(e){}
    return true;
  }catch(e){ ST.errors++; ST.lastError = 'install: ' + (e && e.message); return false; }
}
function disable(){
  try{
    if (ORIG.slamKin) Fighter.prototype._slamVictimKin = ORIG.slamKin;
    if (ORIG.poseGrabbed) Fighter.prototype.poseGrabbed = ORIG.poseGrabbed;
    if (ORIG.resolveMoveClip) W.__resolveMoveClip = ORIG.resolveMoveClip;
    if (ORIG.update) Fighter.prototype.update = ORIG.update;
    if (W.BANNON_AR_GHOST_HOOK === ghostHook) delete W.BANNON_AR_GHOST_HOOK;
    ST.installed = false;
    return true;
  }catch(e){ return false; }
}
function verify(){
  // browser-side checks for the playtest harness
  var AR = W.BANNON_ACTIVERAGDOLL;
  return {
    version: VERSION, installed: ST.installed,
    tracksLoaded: ST.tracksLoaded, timingLoaded: ST.timingLoaded,
    trackCount: TRACKS ? Object.keys(TRACKS).length : 0,
    strikeCount: (TIMING && TIMING.strikes) ? Object.keys(TIMING.strikes).length : 0,
    grappleCount: (TIMING && TIMING.grapples) ? Object.keys(TIMING.grapples).length : 0,
    arVersion: AR ? AR.version : null,
    arGhostHook: (typeof W.BANNON_AR_GHOST_HOOK === 'function'),
    k26Combat: !!W.BANNON_K26_COMBAT,
    stats: ST
  };
}

/* ---------------- self-test (node-safe) ---------------- */
function selfTest(){
  var R = [];
  function chk(n, ok){ R.push([n, !!ok]); }
  // jOffsetToWorld: facing 0 -> forward is +X, left is +Z
  var o0 = jOffsetToWorld(0.77, 0, 0);
  chk('jOff facing0 fwd=+X', Math.abs(o0.x - 0.77) < 1e-9 && Math.abs(o0.z) < 1e-9);
  var oL = jOffsetToWorld(0, 0.5, 0);
  chk('jOff facing0 left=+Z', Math.abs(oL.x) < 1e-9 && Math.abs(oL.z - 0.5) < 1e-9);
  var o90 = jOffsetToWorld(0.77, 0, Math.PI / 2);
  chk('jOff facing90 fwd=-Z', Math.abs(o90.x) < 1e-9 && Math.abs(o90.z + 0.77) < 1e-9);
  // sampleTrack: lerp, clamp, null-y propagation
  var tr = { frameRange: [0, 60], keys: [
    { t: 0, p: [1.28, 0.05, 0], yaw: 0 },
    { t: 0.5, p: [0.77, 0.4, 0.1], yaw: 0.5 },
    { t: 1, p: [0.5, null, -0.2], yaw: 1.0 } ] };
  var sMid = sampleTrack(tr, 0.25);
  chk('sample lerp x', Math.abs(sMid.p[0] - 1.025) < 1e-9);
  chk('sample lerp yaw', Math.abs(sMid.yaw - 0.25) < 1e-9);
  var sNull = sampleTrack(tr, 0.75);
  chk('sample null-y propagates', sNull.p[1] === null);
  chk('sample null-y keeps x/z', Math.abs(sNull.p[0] - 0.635) < 1e-9);
  var sClamp = sampleTrack(tr, 5);
  chk('sample clamps to last key', sClamp.p[0] === 0.5 && sClamp.yaw === 1.0);
  var s0 = sampleTrack(tr, -1);
  chk('sample clamps to first key', s0.p[0] === 1.28);
  // releasePhaseFor / contactPhaseFor (with injected TIMING)
  var savedTiming = TIMING;
  TIMING = { strikes: { 'K26_4662_ATK_17926A6C_WIN': { contactPhase: 0.5 } },
             grapples: { 'K26_15409_ATK_DLV_05F95E44': { releasePhase: 0.088 } } };
  chk('releasePhase known', releasePhaseFor('K26_15409_ATK_DLV_05F95E44') === 0.088);
  chk('releasePhase default 0.5', releasePhaseFor('NOPE') === 0.5);
  chk('contactPhase known', contactPhaseFor('K26_4662_ATK_17926A6C_WIN') === 0.5);
  chk('contactPhase unknown null', contactPhaseFor('NOPE') === null);
  TIMING = savedTiming;
  // lerpAngle wraps: the short arc from 3.1 to -3.1 runs through +PI
  chk('lerpAngle wrap', Math.abs(lerpAngle(3.1, -3.1, 0.5) - Math.PI) < 0.05);
  var pass = 0; for (var i = 0; i < R.length; i++) if (R[i][1]) pass++;
  return { pass: pass, fail: R.length - pass, total: R.length, results: R, version: VERSION };
}

var API = {
  version: VERSION, cfg: CFG, stats: ST,
  install: installAll, disable: disable, verify: verify, selfTest: selfTest,
  releasePhaseFor: releasePhaseFor, contactPhaseFor: contactPhaseFor,
  sampleTrack: sampleTrack, jOffsetToWorld: jOffsetToWorld,
  ghostHook: ghostHook,
  // data accessors (for the harness / debugging)
  tracks: function(){ return TRACKS; },
  timing: function(){ return TIMING; },
  // test seam: inject data without a fetch (node / harness use)
  _setData: function(tracks, timing){ TRACKS = tracks; TIMING = timing;
    ST.tracksLoaded = !!tracks; ST.timingLoaded = !!timing; }
};

/* boot: install now if Fighter is already there, else retry (the engine
 * defines Fighter before the bricks run, so this is belt-and-braces). */
try{
  if (!installAll()){
    var _tries = 0;
    var _iv = setInterval(function(){
      _tries++;
      if (installAll() || _tries > 20) clearInterval(_iv);
    }, 500);
  }
}catch(e){ ST.errors++; ST.lastError = 'boot: ' + (e && e.message); }

W.BANNON_EUPHORIA = API;
if (typeof module !== 'undefined' && module.exports) module.exports = API;
})();
// === BANNON_EUPHORIA — END ===
