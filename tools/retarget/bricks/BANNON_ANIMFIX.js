/* BANNON_ANIMFIX v1.0.0 — 2K26 BASE MOTION: RIGHT CLIP, RIGHT TIME, NO POPS (2026-11-27, BannonBot lane)
   Owner [pt41u]: "getting all the models perfected and moving ... looking like how WWE 2K26 models move,
   the animations all working from the right correct places ... we have to have their base perfected ...
   without all those bugs and glitches".
   MEASURED BEFORE THIS BRICK (headless Chrome, real keyboard input, virtual 30 fps clock, Sting 2K body vs
   Viper; evidence docs/evidence/model_anim_fix_2026-11-27/):
   1. BANNON_K26.auto asked for a held stance with play(f, STANCE, {loop:true, speed:0}); play() stores
      `opts.speed || 1`, so 0 became 1 and the "stance" LOOPED the whole 2K26 'Reach - Chop' attack clip.
      A 2K body chopped through idle, walk, block, stumble, flinch, rope grab, vault, pin cover, apron,
      turnbuckle climb and perch (head 1.06-1.49 m: a permanent crouch).
   2. Every clip change faded from the PROCEDURAL pose (the bones the puppet wrote that frame), not from the
      clip that was playing: a 0.12 s flash through the crushed puppet pose at each transition.
   3. While a clip owned a 2K body the model container still followed the procedural PELVIS (0.17-0.54 m
      off the fighter's ground position): in-place 2K clips slid with the puppet's sway (planted foot slid in
      144 of 187 locomotion frames).
   4. Key G both grabbed AND stripped the player's gear (BANNON_ATTIRE key handler), and the stripped garment
      spawned in BIND pose 1.15 m above where it already was (geometry is model-space), then stood upright
      on the mat as a floating T-pose jacket.
   5. The .json.jgz clip loader switched itself off for the session on the FIRST missing .jgz, so every clip
      that ships ONLY as .jgz (all 150 K26_* 2K26 strike/grapple clips) was never fetched again.
   WHAT THIS BRICK DOES (additive; every original stays in place; window.ANIMFIX = false restores the old path):
   - Owns a 2K body only in calm/locomotion/get-up states and hands EVERY other state to the engine and the
     clip bricks (K26_COMBAT, mocap, paired moves) — those states are not overridden by a looping attack.
   - Idle = a real 2K26 idle loop; walk / jog / run = real 2K26 locomotion clips, playback rate matched to
     the fighter's measured ground speed (feet plant), phase carried across walk<->jog<->run.
   - Two-slot crossfade: the outgoing CLIP keeps playing under the incoming one (no puppet flash).
   - Get-up = a real 2K26 get-up clip, chosen face-up / face-down from the ragdoll, progress-locked to the
     engine's own get-up stages (finishes the instant the engine stands him up), yaw-aligned to how he lay.
   - Model container sits on the fighter's ground position while a clip owns the body.
   - G = grab only; Shift+G and the GEAR button remove gear; the garment drops in its POSED shape, lies flat.
   - .jgz loader: a missing .jgz is remembered per clip instead of disabling .jgz for the whole session.
   Non-2K bodies are untouched by v1.0.0 (their Mixamo retarget set is a separate handoff item). */
(function(){
  'use strict';
  if (window.BANNON_ANIMFIX) return;
  var VERSION = '1.9.2'; // v1.9.2 INTEGRATED 2026-12-18: v1.9 ENDORPHIN PULL-OVER (source-exact registry + J_Opponent exact-pairing stamp + physics variance; loco untouched) + v1.8.3 ARM/TWIST/GHOST (ghost reactions gated on contact evidence, deterministic writer order, cause ledger) + v1.8.2 HANDCUFF limb guard (root fix RIG_2K_TNORM) // v1.8 NATIVE GRAPPLE PAIRS DEFAULT (lane A) + v1.7.4 GETUP/TOE (lane B), merged 2026-12-18 referee-clean: // v1.7.4 GETUP WRITER RACE + TOE GROUNDING (2026-12-18 referee-clean lane B):
  // clipFace() measured a clip by sampling it at w=1 onto the LIVE bones and never restored them, so
  // want()->pickGetup()/lyingFaceUp()/reactWant(lying) stomped the lying body to idle/getup frame 0
  // before drive() captured the crossfade base — getup-entry hips snap / pinnedDown neck pop, variance
  // by which clips were already cached. Measurement now snapshots+restores every bone (single writer:
  // drive/apply). Outgoing lock-driven clips (action/getup) retire their lock on EVERY handoff path,
  // so a prev clip's phase can never be re-driven by the next attack/getup clock. Final bounded sole
  // grounding after foot IK: container lift capped 0.12 m (fast attack, eased release) in supported
  // states, ankle-IK raise capped 0.10 m while lying — toe bones no longer sustain below the mat
  // (proof run: BANNON J_Toe_R -0.070 f325, VIPER J_Toe_L -0.047 f225) with no gate threshold change.
  // v1.7.3 RUN DISTANCE MATCHING (2026-12-18): runMin was 3.4 m/s but move2D tops
  // out at 1.35 walk / 2.43 run (1.35x1.8), so the real 2K26 run clip (native 4.37 m/s) NEVER played in
  // the ring — running showed the jog clip. Bands now sit between the attainable speeds: walk 1.35
  // (measured 1.53 on the sim clock) < jogMin 1.70 < runMin 2.15 < run 2.43 (measured 2.76 sim clock).
  // Rate stays spd/nativeSpeed, so stride length x cadence = ground speed by construction.
  // v1.7.2 SELF-AUDIT (2026-12-17): resume-not-restart + loco hysteresis, see drive()/want()
  // v1.7 LOCO CORE FIX (2026-12-17): idle was A55F81B6E80E4928 (role-map: tie_up, hands held in front of
  // chest) and walk was CBEF2D6D73B16E4E (role-map: stumble) — neither is locomotion. Every clip below is
  // FK-measured on the 2K skeleton (root travel / window duration = native speed; seam = foot pose distance
  // between window ends): idle 24DB13C4 standing_other, travel 0.05 m, seam 0.001; walk 9DCFBEA9 frames
  // 97-157, 1.49 m in 1.00 s = 1.49 m/s, seam 0.056; jog 5650ECD5 full loop 2.84 m/s, seam 0.001;
  // run 5650EBD5 full loop 4.37 m/s, seam 0.000; strafe AB0BA9D7 frames 116-148, 1.04 m/s, travel +62 deg
  // from facing (one circling side; the other side uses the walk cycle opponent-facing + foot lock).
  // faceOff = measured toe-forward angle of the clip in model space (deg->rad in apply()).
  var CFG = {
    // v1.7.1 IDLE UPRIGHT (2026-12-17 owner eye-check: VIPER bent-over, BANNON crouch stance):
    // 24DB13C4 measured hips 0.893-0.969, head 1.449-1.583, lean to 0.261 rad = crouched ready stance.
    // FE499E69 same standing_other pool: hips 0.966-0.976, head 1.579-1.605, lean 0.018-0.148, travel 0.041 = upright idle.
    idle:  ['FE499E6930958024'],
    stance:'17926A6CD2694320',
    walk:  { hash: '9DCFBEA9605B0438', speed: 1.49, win: [97/60, 157/60], faceOff: -0.321 },
    jog:   { hash: '5650ECD59002AE53', speed: 2.84, faceOff: -0.178 },
    run:   { hash: '5650EBD59002ACA0', speed: 4.37, faceOff: -0.045 },
    strafe:{ hash: 'AB0BA9D782E66425', speed: 1.04, win: [116/60, 148/60], faceOff: -0.398 },
    // real 2K26 get-ups (lying -> standing, classified by FK and auditioned on Sting). Face-up / face-down is
    // MEASURED per clip on the live body (chest normal of frame 0), so the list needs no hand labels.
    getup: ['894EAF0D30FA0421', '960FB848C4C11D11', '6F090B371DC57850', 'A00B7C4868167529'],
    fade: 0.20, fadeLoco: 0.25, fadeOut: 0.18,
    walkMin: 0.25, jogMin: 1.70, runMin: 2.15 // v1.7.3: bands matched to attainable speeds (below)
  };
  var ST = { frames: 0, plays: 0, resumes: 0, handoffs: 0, getups: 0, lastErr: null, mode: [null, null], gzMiss: 0, gearKeys: 0, propsFixed: 0 };
  var OWN = { idle:1, ready:1, walk:1, run:1, running:1, block:1, guard:1, getup:1 };  // v1.7: 'run' was excluded, so a running 2K body fell back to the puppet
  var SKIP = /^(J_Opponent|J_Dock|J_anim_origin|J_Cam)/;
  var K = function(){ return window.BANNON_K26; };
  var cache = {};
  function on(){ return window.ANIMFIX !== false; }
  function g(name){ try { return new Function('return typeof ' + name + '!=="undefined"?' + name + ':undefined')(); } catch (e) { return undefined; } }
  function load(h){ if (cache[h]) return Promise.resolve(cache[h]); var k = K(); if (!k || !k.load) return Promise.reject(new Error('no BANNON_K26'));
    return k.load(h).then(function(c){ cache[h] = c; return c; })
      .catch(function(e){ return loadBakedNative(h).then(function(c){ cache[h] = c; return c; },
        function(){ throw e; }); }); }
  // BAKED-NATIVE FALLBACK (2026-12-18 referee-clean lane A): 82 of the 150
  // baked grapple clips have NO raw decoded file in clips-animit/ (measured:
  // every POWERBOMB pair half 404s), so the native route could never play
  // them — that is why it stayed opt-in/unmeasured. The baked studio clip
  // (assets/moves/clips/<name>.json.jgz) IS the same source motion, already
  // converted to absolute J_ bone eulers + translation offsets. Rebuild the
  // raw track shape sample()/bind() consume from it: q raw is conv()'s
  // inverse, t raw is the cm AnimIT offset whose (x,-y,-z)/100 is the baked
  // metre offset. Keys are every 2nd 60fps frame, so fps = 30.
  function loadBakedNative(h){
    var name = null;
    if (typeof BAKED !== 'undefined' && BAKED) for (var n in BAKED)
      if (BAKED[n] && String(BAKED[n].clipHash).toUpperCase() === h){ name = n; break; }
    if (!name) return Promise.reject(new Error('no baked clip for ' + h));
    return fetch('assets/moves/clips/' + name + '.json.jgz').then(function(r){
      if (!r.ok || !window.fflate || !window.fflate.gunzipSync) throw new Error('baked fetch ' + r.status);
      return r.arrayBuffer(); }).then(function(b){
      var d = JSON.parse(new TextDecoder().decode(window.fflate.gunzipSync(new Uint8Array(b))));
      if (!d || !d.keys || !d.keys.length) throw new Error('baked clip empty ' + name);
      var fnv = K().fnv64, tracks = {}, order = [];
      d.keys.forEach(function(key){
        for (var bn in (key.bones || {})){
          if (!tracks[bn]){ tracks[bn] = { hash: fnv(bn), q: [], t: [] }; order.push(bn); }
        }
      });
      var eu = new THREE.Euler(0, 0, 0, 'XYZ'), qq = new THREE.Quaternion();
      d.keys.forEach(function(key){
        order.forEach(function(bn){
          var c = (key.bones || {})[bn] || {}, T = tracks[bn];
          eu.set(c.rx || 0, c.ry || 0, c.rz || 0); qq.setFromEuler(eu);
          T.q.push([qq.w, qq.x, -qq.y, -qq.z]);
          T.t.push([(c.tx || 0) * 100, -(c.ty || 0) * 100, -(c.tz || 0) * 100]);
        });
      });
      NAT.bakedNative = (NAT.bakedNative || 0) + 1;
      return { bones: order.map(function(bn){ return tracks[bn]; }),
               frames: d.keys.length, fps: 30, bakedNative: name };
    });
  }
  function bind(model, clip){
    var byHash = model.userData.__k26hash, fnv = K().fnv64;
    if (!byHash){ byHash = {}; model.traverse(function(o){ if (o.isBone && o.name){ byHash[fnv(o.name)] = o;
      if (!o.userData.__k26restP) o.userData.__k26restP = o.position.clone(); } }); model.userData.__k26hash = byHash; }
    var tr = [];
    clip.bones.forEach(function(t){ var b = byHash[t.hash]; if (!b || SKIP.test(b.name)) return; tr.push({ bone: b, q: t.q, t: t.t, root: b.name === 'J_Root', hips: b.name === 'J_Hips' }); });
    return tr;
  }
  function mk(f, h, o){ var c = cache[h]; if (!c) return null; o = o || {};
    if (!f.model.userData.__afxBind) f.model.userData.__afxBind = {};
    var tr = f.model.userData.__afxBind[h] || (f.model.userData.__afxBind[h] = bind(f.model, c));
    var base = tr.map(function(T){ return { q: T.bone.quaternion.clone(), p: T.bone.position.clone() }; });
    return { hash: h, clip: c, tracks: tr, base: base, dur: c.frames / (c.fps || 60), t: o.t || 0, rate: o.rate == null ? 1 : o.rate, loop: o.loop !== false,
             w: o.instant ? 1 : 0, fade: o.fade || CFG.fade, out: false, kind: o.kind || 'loop', lock: o.lock || null, strip: !!o.strip, win: o.win || null, faceOff: o.faceOff || 0 }; }
  var _q0 = new THREE.Quaternion(), _q1 = new THREE.Quaternion();
  function conv(q, out){ return out.set(q[1], -q[2], -q[3], q[0]); }
  // every clip's J_Root starts at heading 0: the engine owns facing, so two clips authored at different headings
  // crossfade without the body spinning through the difference (measured: up to 180 deg J_Root pops)
  var _yq = null;
  // heading = the TWIST of J_Root's frame-0 rotation about the parent's up axis (swing-twist), independent of the
  // bone's own local axes
  function rootFix(P, T){ if (P.rfix) return P.rfix; var q = conv(T.q[0], new THREE.Quaternion());
    P.yaw0 = 2 * Math.atan2(q.y, q.w); P.rfix = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), -P.yaw0); return P.rfix; }
  function sample(P, w, fromBase){
    var fps = P.clip.fps || 60, fr = Math.max(0, Math.min(P.clip.frames - 1, P.t * fps)), i0 = Math.floor(fr), i1 = Math.min(P.clip.frames - 1, i0 + 1), a = fr - i0;
    if (P.loop && i1 === i0 && P.clip.frames > 1){ i1 = P.win ? Math.round(P.win[0] * fps) : 0; }
    for (var k = 0; k < P.tracks.length; k++){
      var T = P.tracks[k], b = T.bone, qa = T.q[Math.min(i0, T.q.length - 1)], qb = T.q[Math.min(i1, T.q.length - 1)];
      conv(qa, _q0); conv(qb, _q1); _q0.slerp(_q1, a); if (T.root) _q0.premultiply(rootFix(P, T));
      /* blend from the pose captured at clip start, not from current:
         sample() runs per substep, and slerping current->clip by w each
         substep converged to the clip pose within one capture frame
         (getup hips snapped 0.84m at w=0.10, route9 f441) */
      if (w >= 0.999) b.quaternion.copy(_q0);
      else if (fromBase && P.base && P.base[k]) b.quaternion.copy(P.base[k].q).slerp(_q0, w);
      else b.quaternion.slerp(_q0, w);
      var rp = b.userData.__k26restP;
      if (rp && T.t && T.t.length){
        var ta = T.t[Math.min(i0, T.t.length - 1)], tb = T.t[Math.min(i1, T.t.length - 1)];
        var x = (ta[0] + (tb[0] - ta[0]) * a) * 0.01, y = -(ta[1] + (tb[1] - ta[1]) * a) * 0.01, z = -(ta[2] + (tb[2] - ta[2]) * a) * 0.01;
        if (T.root){ x = 0; z = 0; if (P.strip) y = -T.t[0][1] * 0.01; }
        else if (P.strip && T.hips){ var t0 = T.t[0]; x = t0[0] * 0.01; z = -t0[2] * 0.01; y = Math.min(y, -t0[1] * 0.01 + 0.06); }
        var tx = rp.x + x, ty = rp.y + y, tz = rp.z + z;
        if (w >= 0.999) b.position.set(tx, ty, tz);
        else if (fromBase && P.base && P.base[k]) { var _bp = P.base[k].p; b.position.set(_bp.x + (tx - _bp.x) * w, _bp.y + (ty - _bp.y) * w, _bp.z + (tz - _bp.z) * w); }
        else b.position.set(b.position.x + (tx - b.position.x) * w, b.position.y + (ty - b.position.y) * w, b.position.z + (tz - b.position.z) * w);
      }
    }
  }
  // the clip's own forward, in MODEL space, from its J_Root travel (AnimIT -> GLB: (x,-y,-z)); no axis convention assumed
  function clipFwd(P){ if (P.fwd != null) return P.fwd; P.fwd = 0;
    for (var i = 0; i < P.tracks.length; i++){ var T = P.tracks[i]; if (T.root && T.t && T.t.length > 1){ var a = T.t[0], b = T.t[T.t.length - 1], dx = b[0] - a[0], dz = -(b[2] - a[2]); if (Math.hypot(dx, dz) > 5){ rootFix(P, T); P.fwd = Math.atan2(dx, dz) - (P.yaw0 || 0); } } }
    return P.fwd; }
  function wrapA(a){ while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; }
  // get-up window: the lying frames before the hips start to rise are skipped (the ragdoll already lay there) and the
  // clip ends where the hips reach standing height, so the rise itself fills the engine's get-up time
  function riseWindow(P){ if (P.win) return P.win; var fps = P.clip.fps || 60, H = null; for (var i = 0; i < P.tracks.length; i++) if (P.tracks[i].hips) H = P.tracks[i];
    var a = 0, b = P.dur; if (H && H.t && H.t.length > 4){ var ys = H.t.map(function(t){ return -t[1]; }), y0 = ys[0], ymax = Math.max.apply(null, ys), i0 = 0, i1 = ys.length - 1;
      for (i = 0; i < ys.length; i++){ if (ys[i] - y0 > 6){ i0 = i; break; } } for (i = i0; i < ys.length; i++){ if (ys[i] >= ymax - 3){ i1 = i; break; } }
      a = Math.max(0, i0 / fps - 0.15); b = Math.min(P.dur, i1 / fps + 0.35); if (b - a < 0.6){ a = 0; b = P.dur; } }
    P.win = [a, b]; return P.win; }
  function advance(P, dt){
    if (P.lock) { var wn = riseWindow(P); P.t = wn[0] + Math.max(0, Math.min(1, P.lock())) * (wn[1] - wn[0]); }
    else { P.t += dt * P.rate;
      if (P.loop && P.win){ var _a = P.win[0], _b = P.win[1], _span = _b - _a; P.t = _a + (((P.t - _a) % _span) + _span) % _span; }
      else if (P.loop){ P.t = ((P.t % P.dur) + P.dur) % P.dur; } else if (P.t >= (P.endAt || P.dur)){ P.t = (P.endAt || P.dur); } }
    var fd = P.fade || CFG.fade;
    /* Fade-out is exponential (2026-12-18 lane B): linear fadeOut 0.18 vs
       fade-in 0.25 made prev weight jump 0.10 -> 0 in one capture frame
       while cur was 0.76 (blend-weight pop, measured run1 x7). Proportional
       decay steps prev through small weights and the blend ratio
       cur/(cur+prev) eases to 1 instead of snapping. */
    P.w = P.out ? P.w * Math.exp(-dt / 0.09) : Math.min(1, P.w + dt / fd);
  }
  // ── state → desired clip ──────────────────────────────────────────────────
  function groundSpeed(f, dt, Ain){ var A = Ain || f._afx; var x = f.x || 0, z = f.z || 0;
    if (A.px == null){ A.px = x; A.pz = z; A.spd = 0; return 0; }
    if (dt <= 0) return A.spd || 0;
    var dx = x - A.px, dz = z - A.pz; A.px = x; A.pz = z; var v = Math.hypot(dx, dz) / dt; if (v > 12) v = 0;   // teleport, not motion
    A.spd = A.spd == null ? v : A.spd + (v - A.spd) * Math.min(1, dt * 10); A.vx = dx; A.vz = dz; return A.spd; }
  function getupProgress(f){
    var D = g('GETUP_DUR') || [0.6, 0.7, 0.85, 0.65, 0.5], n = D.length, s = Math.max(0, Math.min(n - 1, f.getupStage | 0));
    var p = (s + Math.max(0, Math.min(1, (f.stateTime || 0) / (D[s] || 0.5)))) / n;
    // LIVE: the Euphoria recovery machine owns 'getup' (rise = stateTime / 2.6, getupStage stays 0) — read that clock too
    var eu = (f.stateTime || 0) / 2.0; return Math.max(0, Math.min(1, Math.max(p, eu))); }
  function lyingFaceUp(f){
    var R = f._afx.rag, U = f.model.userData.__afxFace; if (!R || !U || U.__sign == null) { if (R && cache[CFG.idle[0]]) clipFace(f, CFG.getup[0]); U = f.model.userData.__afxFace; if (!R || !U || U.__sign == null) return null; }
    return (R.n[1] * U.__sign) > 0; }
  function sub(a, b){ return [a.x - b.x, a.y - b.y, a.z - b.z]; }
  function cross(a, b){ return [a[1]*b[2] - a[2]*b[1], a[2]*b[0] - a[0]*b[2], a[0]*b[1] - a[1]*b[0]]; }
  // ── v1.2 REACTIONS: 2K26 reaction clips bound to engine states on 2K bodies ───────────────────────────────
  // Source: assets/moves/2k26/role-map.json (tools/retarget/rolemap/build_role_map.py), built from a LIVE pose probe of
  // the 451 decoded 2K26 non-move clips on a 2K body (hips/head/hands/feet at 12 frames each). The top-ranked clips of
  // each role are listed here. Only states with no clip already driving the body are taken (a K26_COMBAT grapple /
  // delivery clip or a studio clip stamps f._clipDriveAt and always wins); ragdoll and the fall/climb states stay with
  // the engine. Every pose still goes through DE-POP. window.ANIMFIX_REACT = false disables the bindings.
  var REACT = {"hurt_front": ["9DD64AA960605DCA", "3BF6238405C8BF6D", "3BF29B8405C5A27E"], "hurt_back": ["3BEF978405C365DB", "9DDD33A960665563", "5650EED59002B1B9"], "hurt_left": ["696D2AC1C6B7DEFA", "86CC157B12932A16", "86D3217B12995D28"], "hurt_right": ["FBE98D371FE13F84", "86CC167B12932BC9", "FBE990371FE1449D"], "stumble": ["9C4A4C3F766DCF90", "9C4A4E3F766DD2F6", "D430156474F7A600"], "groggy_idle": ["44ACB19926373BDA", "30CBA64CB6DF8410", "30CBA74CB6DF85C3"], "tie_up": ["1EAFF04CAC64C2ED", "19A4E0BD7B645EFB", "19A853BD7B67583B"], "rope_lean": ["996E43A29AB6DC76", "7CB9F1CFFCBB05E2", "D9FEA7C27D67085F"], "pin_cover": ["803B0F4645F97C38", "803B104645F97DEB", "803B114645F97F9E"], "pin_kickout": ["12994B88AE6261E4", "12994D88AE62654A", "129CCF88AE657807"], "lying_idle": ["4807A1A0BE608F22", "5BD4C6B48349BD6D", "8026904645E7FB61"],
    // v1.3: climb + rope rebound, played with their ROOT MOTION STRIPPED (the engine owns the zone height / travel).
    // A55F84B6E80E4E41 (mapped as climb, but it ends on the mat: a fall off the buckle) is left out.
    "turnbuckle_climb": ["05F322BC0C44AB8F", "05F328BC0C44B5C1"], "rope_rebound": ["05F31FBC0C44A676", "9DE443A9606C8F41", "E3BE16166BBB500C"]};
  var REACT_STATES = { hurt: 'hurt', flinch: 'hurt', stumble: 'stumble', stagger: 'stumble', stun: 'groggy_idle', grab: 'tie_up', grabbed: 'tie_up',
                       ropegrab: 'rope_lean', ropelean: 'rope_lean', pinCover: 'pin_cover', pinnedDown: 'lying_idle', down: 'lying_idle',
                       climb: 'turnbuckle_climb', ropeclimb: 'turnbuckle_climb', turnbuckleClimb: 'turnbuckle_climb' };
  var STRIP_ROLES = { turnbuckle_climb: 1, rope_rebound: 1 };
  var RST = { binds: {}, skippedClip: 0, ghostBlocked: 0, causeBinds: {} };
  /* PRELOAD (2026-12-18): react/getup clips loaded on first want meant the
     down body stood frozen (no lying clip cached) then snapped into getup.
     Warm the whole reaction set staggered at init. */
  (function warmReact(){ var hs = []; for (var r in REACT) REACT[r].forEach(function(h){ if (hs.indexOf(h) < 0) hs.push(h); });
    CFG.getup.forEach(function(h){ hs.push(h); }); hs.push(CFG.idle[0], CFG.stance, CFG.walk.hash, CFG.jog.hash, CFG.run.hash, CFG.strafe.hash);
    var i = 0; (function next(){ if (i >= hs.length) return; var h = hs[i++];
      if (cache[h]){ next(); return; } load(h).then(function(){ setTimeout(next, 60); }, function(){ setTimeout(next, 60); }); })(); })();
  function clipDriven(f){ return !!(f._clipDriveAt && (performance.now() - f._clipDriveAt) < 150) || !!(f._k26 && !f._k26.auto && !f._k26.out); }
  function bodyFwd(m){ var a = boneW(m, ['J_Foot_L']), b = boneW(m, ['J_Foot_R']), c = boneW(m, ['J_Toe_L']), d = boneW(m, ['J_Toe_R']);
    if (!a || !b || !c || !d) return null; var x = (c.x + d.x - a.x - b.x) / 2, z = (c.z + d.z - a.z - b.z) / 2, L = Math.hypot(x, z); return L > 0.02 ? [x / L, z / L] : null; }
  function hitFrom(f){ try { var o = f.opponent && f.opponent(); var fw = bodyFwd(f.model); if (!o || !fw) return 'front';
      var dx = o.x - f.x, dz = o.z - f.z, L = Math.hypot(dx, dz) || 1; dx /= L; dz /= L; var fwd = dx * fw[0] + dz * fw[1], left = dx * fw[1] - dz * fw[0];
      // body +x (left) = (fw.z, -fw.x) in world xz
      return Math.abs(fwd) >= Math.abs(left) ? (fwd >= 0 ? 'front' : 'back') : (left > 0 ? 'left' : 'right'); } catch (e) { return 'front'; } }
  function firstLoaded(list){ for (var i = 0; i < list.length; i++){ if (cache[list[i]]) return list[i]; } if (list[0]) load(list[0]).catch(function(){}); for (var j = 1; j < list.length; j++) load(list[j]).catch(function(){}); return list[0] || null; }
  /* GHOST-REACTION GATE (owner 2026-12-18 22:07: reactions with no cause
     on screen). REACT_STATES used to bind a hurt/stumble clip on state
     alone, so any engine state flicker played a full reaction. Now a
     hurt/flinch/stumble/stagger/stun bind needs contact evidence:
     engine cause stamp (whiff-stumble / leg-hit sites stamp f._causeAt),
     hp drop, opponent strike/grapple in range, grapple contact,
     _lastDamageAt, rope rebound, or own attack exit (whiff). No cause =
     no reaction clip (idle want instead), counted in RST.ghostBlocked
     and stamped f._ghostBlocked for the gate's cause ledger. The react
     layer itself is kept and corrected, not removed (owner 22:08).
     window.ANIMFIX_GHOST_GATE = false disables. */
  var GHOST_STATES = { hurt: 1, flinch: 1, stumble: 1, stagger: 1, stun: 1 };
  function reactCause(f){
    var A = f._afx, now = performance.now();
    if (f._causeAt && now - f._causeAt < 700) return f._causeKind || 'engine-cause';
    if (A && A.hpDropAt && now - A.hpDropAt < 700) return 'hp-drop';
    if (f.grappling || f.grabbedBy || (f.grappleStage || 0) > 0) return 'grapple-contact';
    if (f.reboundT > 0) return 'rope-rebound';
    if (f._lastDamageAt && (now / 1000 - f._lastDamageAt) < 0.7 && (now / 1000 - f._lastDamageAt) >= 0) return 'damage-timestamp';
    if (A && A.prevSt === 'attack') return 'own-whiff-exit';
    try { var o = f.opponent && f.opponent();
      if (o && /^(attack|grab|deliver)$/.test(o.state || '')){
        var d = Math.hypot((o.x || 0) - (f.x || 0), (o.z || 0) - (f.z || 0));
        if (d < 1.7) return 'opponent-' + o.state + '-in-range';
      } } catch (e) {}
    return null;
  }
  function reactWant(f, st){
    var A = f._afx, role = REACT_STATES[st]; if (!role) return null;
    if (STRIP_ROLES[role] && window.ANIMFIX_R4 === false) return null;
    if (A.reactSt !== st){ A.reactSt = st; A.reactHash = null; A.reactFrom = null; }
    if (role === 'tie_up' && !tieUpOk(f)) return null;
    if (role === 'hurt'){ if (!A.reactFrom) A.reactFrom = hitFrom(f); role = 'hurt_' + A.reactFrom; }
    if (role === 'lying_idle' && A.prevSt === 'pinnedDown' && st === 'down' && (f.stateTime || 0) < 1.4) role = 'pin_kickout';
    var h = A.reactHash; if (!h || !cache[h]){
      var list = REACT[role] || []; h = null;
      if (role === 'lying_idle'){ var up = lyingFaceUp(f); for (var i = 0; i < list.length && up != null; i++){ if (cache[list[i]] && clipFace(f, list[i]) === up){ h = list[i]; break; } } }
      if (!h) h = firstLoaded(list); if (!h || !cache[h]) return null; A.reactHash = h; RST.binds[role] = (RST.binds[role] || 0) + 1; }
    var loop = (role === 'groggy_idle' || role === 'lying_idle' || role === 'tie_up' || role === 'pin_cover' || role === 'rope_lean');
    return { hash: h, kind: 'react:' + role, loop: loop, rate: st === 'flinch' ? 1.3 : (role === 'rope_rebound' ? 1.4 : 1), fade: (A.cur && A.cur.kind === 'getup') ? 0.45 : (role === 'rope_lean' ? 0.30 : 0.12), /* rope_lean 0.12 fade snapped head 0.184m/f at fade-complete */ strip: !!STRIP_ROLES[role] }; /* down->stumble flicker: 0.12 fade snapped head 0.35m/frame + toe through mat (run5 f212); rise-from-down blends at getup rate */
  }
  function want(f, dt){
    var st = f.state, A = f._afx, spd = groundSpeed(f, dt);
    if (f.hp != null){ if (A.hpPrev != null && f.hp < A.hpPrev) A.hpDropAt = performance.now(); A.hpPrev = f.hp; }
    if (A.lastSt !== st){ A.prevSt = A.lastSt; A.lastSt = st; }
    // v1.4 ACTION (Claude engine lane, 2026-12-06): a strike whose clip resolves to a baked 2K26 capture plays the
    // ORIGINAL decoded 2K26 clip natively on the J_ skeleton, locked to the engine's own attackPhase so the hit lands
    // on the frame the engine scores it. MEASURED before: a 2K body in 'attack' showed the procedural puppet on 47% of
    // its bones and DE-POP on 34% — the baked clip drove the procedural rig and the 2K body chased it.
    // v1.5: ON BY DEFAULT (window.ANIMFIX_ACTION = false turns it off) — strikes now come from the measured 2K26 strike
    // pool too, not only the 150 baked K26_* names. History, v1.4 opt-in reason: measured A/B on the live assets — native share in 'attack' 8% -> 20%,
    // puppet 38% -> 30%, but DE-POP clamps 5 -> 10 per frame and reversals 1.3 -> 3 per frame from the puppet<->clip jumps at
    // each hand-off. See docs/HANDOFF_CURRENT_WORK.md 2026-12-06 (evening) for the next steps.
    var N = f._afxNat;
    if (N && natOn() && !f.ragdoll && (performance.now() - N.at) < 150){
      if (cache[N.hash]){ NAT.played++; f._afxNatOwnAt = performance.now(); endoStampOpp(f, N.hash); /* engine aim stand-down reads this */ return { hash: N.hash, kind: 'native', loop: false, rate: 0, fade: 0.40, /* 0.12 = hips pop 0.355m/f at lift start (integrated gate); 0.40 spreads pair entry */ /* 0.08 = 0.41 weight/frame @30fps, gate blend pop */ win: N.win, act: 100000 + N.id,
        lock: function(){ var Z = f._afxNat; return Math.max(0, Math.min(1, (Z && Z.phase) || 0)); } }; }
      else { load(N.hash).catch(function(){}); }
    }
    var X = f._afxAction;
    if (X && window.ANIMFIX_ACTION !== false && !f.ragdoll){
      if (st !== 'attack' || f.attackData !== X.m || performance.now() > X.until){ f._afxAction = null; }
      else if (cache[X.hash]){ ACT.played++;
        /* Action instance stability (2026-12-18 lane B): the resolver can
           alternate clip names for one strike, minting a new act id each
           frame; cur/prev then swapped every frame (weights 0.12/0.24
           oscillating, pose frozen toe-up, run6 f235-241) and the exit to
           loco swung the toe 0.57 m/frame. One strike = one clip instance. */
        var _ac = A.cur;
        if (_ac && _ac.kind === 'action' && !_ac.out && _ac.actM === X.m && cache[_ac.hash])
          return { hash: _ac.hash, kind: 'action', loop: false, rate: 0, fade: 0.12, lock: X.lock, win: _ac.win, act: _ac.act, actM: X.m };
        return { hash: X.hash, kind: 'action', loop: false, rate: 0, fade: 0.12, /* was 0.06: 0.55 weight/frame @30fps = blend pop (gate 0.36); 0.12 matches react fades */ lock: X.lock, win: X.win, act: X.id, actM: X.m }; }
      else { load(X.hash).catch(function(){}); }
    }
    if (!f.ragdoll && window.ANIMFIX_REACT !== false && window.ANIMFIX_R4 !== false && (f.reboundT > 0 || (A.cur && A.cur.kind === 'react:rope_rebound' && !A.cur.out && A.cur.t < A.cur.dur - 0.05)) && (st === 'run' || st === 'walk' || st === 'idle')){
      if (clipDriven(f)){ RST.skippedClip++; return null; } var Lr = REACT.rope_rebound, hr = (A.cur && A.cur.kind === 'react:rope_rebound') ? A.cur.hash : firstLoaded(Lr);
      if (hr && cache[hr]){ if (!(A.cur && A.cur.kind === 'react:rope_rebound')) RST.binds.rope_rebound = (RST.binds.rope_rebound || 0) + 1; return { hash: hr, kind: 'react:rope_rebound', loop: false, rate: 1.4, fade: 0.1, strip: true }; } }
    if (st === 'down' || st === 'pinnedDown'){
      /* Down/pinned single writer (2026-12-18 lane B): the ragdoll flag stays
         set while settled, so no clip owned the body and the frozen carry
         pose hung ~0.95 m above the mat, then the pin pose writer snapped
         the neck 0.44 m/frame at pin entry (run1 f397). The role-map
         lying_idle clips roll with a wrist 0.17 m through the mat (run2).
         The authored get-up clip starts lying clean on the mat: hold it at
         rise-start while down, then the SAME clip advances through getup —
         no writer switch at getup entry either. */
      A.getupLive = false;
      var up0 = A.getupFace; if (up0 == null){ up0 = lyingFaceUp(f); if (up0 == null) up0 = false; A.getupFace = up0; }
      var h0 = A.getupHash || (A.getupHash = pickGetup(f, up0));
      if (h0 && cache[h0]) return { hash: h0, kind: 'getup', loop: false, fade: 0.45, lock: function(){ return 0; } };
    }
    if (window.ANIMFIX_REACT !== false && REACT_STATES[st]){
      if (GHOST_STATES[st] && window.ANIMFIX_GHOST_GATE !== false){
        var _cause = reactCause(f);
        if (!_cause){ RST.ghostBlocked++; f._ghostBlocked = { st: st, at: performance.now() };
          return { hash: CFG.idle[0], kind: 'idle', rate: 1, fade: CFG.fadeLoco }; }
        f._causeKindLive = _cause; RST.causeBinds[_cause] = (RST.causeBinds[_cause] || 0) + 1;
      }
      return reactWant(f, st); } /* ragdoll flag persists through stumble/down on 2K bodies (run3: stumble 226f clip-null frozen, foot snap 0.56m at pose-writer entry); react states are clip-authored, falling has no react binding and stays ragdoll */ /* 2026-12-18: K26 clipDriven stamp blocked react clips on 2K bodies, leaving frozen procedural pose through stumble (hips constant 212f) then getup snap */
    if ((f.ragdoll && st !== 'getup') || !OWN[st]) return null; /* getup state is authoritative even if the ragdoll flag clears late: blocking the clip until it cleared started the rise mid-lock (getup-entry snap variance) */
    // the engine may stand him up before the 2K26 rise is finished (player watchdog ~1.1-1.3 s): finish the rise
    // quickly instead of cutting it mid-way, as long as he is still calm (any action hands off at once)
    var C = A.cur; if (C && C.kind === 'getup' && A.getupLive && !C.out && st !== 'getup' && C.win && C.t < C.win[1] - 0.02 && spd < CFG.walkMin){
      if (C.lock){ C.lock = null; C.loop = false; C.rate = Math.max(1, (C.win[1] - C.t) / 0.45); C.endAt = C.win[1]; }
      return { hash: C.hash, kind: 'getup', loop: false, rate: C.rate }; }
    if (st === 'getup'){ A.getupLive = true; var up = A.getupFace; if (up == null){ up = lyingFaceUp(f); if (up == null) up = false; A.getupFace = up; }
      var h = A.getupHash || (A.getupHash = pickGetup(f, up)); if (!h) return null; return { hash: h, kind: 'getup', loop: false, fade: 0.45, lock: function(){ return getupProgress(f); } }; /* was instant w=1: hips snapped 0.82m in one frame when engine entered getup from standing stumble (route6 f439) */ }
    A.getupFace = null; A.getupHash = null;
    // v1.6.1 GUARD WALK (Claude rig lane, 2026-12-14): guard/block held frame 0 of the stance clip even while the
    // fighter moved, so a guarding 2K body slid across the mat on frozen feet (WIRING_ROUNDS round 2: THE_REPETITION
    // 'frozen stance'). Moving under guard now steps on the real 2K26 walk clip (backpedal reversed, rate matched to
    // ground speed) like any other move; standing guard keeps the held stance. window.ANIMFIX_GUARDWALK = false reverts.
    if ((st === 'block' || st === 'guard') && !(window.ANIMFIX_GUARDWALK !== false && spd > CFG.walkMin)) return { hash: CFG.stance, kind: 'stance', rate: 0, fade: CFG.fade };
    if ((spd > CFG.walkMin && st !== 'idle') || spd > 0.6 || st === 'walk' || st === 'run' || st === 'running'){ /* GATE2 loco-in-idle */
      if (spd <= CFG.walkMin && !(A.cur && A.cur.kind === 'loco' && !A.cur.out && spd > CFG.walkMin * 0.6)){ /* GATE5 idle<->loco boundary had no dwell/hysteresis (loco dwell covers loco-vs-loco only): speed hovering walkMin flip-flopped idle/walk, blend churn */ A.faceYaw = null; return { hash: CFG.idle[0], kind: 'idle', rate: 1, fade: (A.cur && A.cur.kind === 'action') ? 0.6 : CFG.fadeLoco }; } /* action exit: frozen mid-kick toe 1.73m swung to mat in 6f at fade 0.25 (run8 f243, 0.56m/frame) */
      var mv = Math.atan2(A.vx || 0, A.vz || 0), oppYaw = null, rel = 0;
      try { var o = f.opponent && f.opponent(); if (o && !o.isDown()){ oppYaw = Math.atan2(o.x - f.x, o.z - f.z); rel = wrapA(mv - oppYaw); } } catch (e) {}
      var L, dir = 1;
      // SELF-AUDIT hysteresis (v1.7.2): speed/angle hovering on a threshold
      // flip-flopped walk<->jog / walk<->strafe every few frames, restarting
      // clips (phase carry softened loco, but blend weights churned). The
      // clip already playing keeps its band until speed clearly leaves it.
      var curH = (A.cur && A.cur.kind === 'loco' && !A.cur.out) ? A.cur.hash : null;
      var runAt = curH === CFG.run.hash ? CFG.runMin - 0.35 : CFG.runMin;
      var jogAt = curH === CFG.jog.hash ? CFG.jogMin - 0.25 : CFG.jogMin;
      var strafeLo = curH === CFG.strafe.hash ? 0.45 : 0.6;
      if (spd >= runAt) L = CFG.run;
      else if (spd >= jogAt) L = CFG.jog;
      else if (oppYaw != null && Math.abs(rel) > 2.2){ L = CFG.walk; dir = -1; }              // backpedal: walk cycle reversed, facing the opponent
      else if (oppYaw != null && rel > strafeLo && rel < 2.2) L = CFG.strafe;                        // circling side the measured strafe clip travels (+62 deg)
      else L = CFG.walk;                                                                        // forward + other circling side: walk cycle, opponent-facing, foot lock plants
      /* Loco dwell (2026-12-18 lane B): rel hovering on the strafe/backpedal
         boundary flip-flopped walk<->strafe every few frames; cur/prev
         swapped and the prev slot jumped w 0.04->0.70 in one frame
         (run20 f269 blend-weight fail). A loco pick holds 12 frames. */
      if (curH && L.hash !== curH){
        A.locoChanges = (A.locoChanges || 0) + 1;
        if ((A.locoHold || 0) > 0) A.locoFlicker = (A.locoFlicker || 0) + 1;
        if ((A.locoHold || 0) > 0){ A.locoHold--;
          var _lm = {}; _lm[CFG.walk.hash] = CFG.walk; _lm[CFG.jog.hash] = CFG.jog; _lm[CFG.run.hash] = CFG.run; _lm[CFG.strafe.hash] = CFG.strafe;
          if (_lm[curH]){ L = _lm[curH]; if (L !== CFG.walk) dir = 1; }
        } else A.locoHold = 12;
      } else if (!curH) A.locoHold = 12;
      // distance matching: playback rate = ground speed / clip native speed, so stride length x step
      // frequency equals ground speed by construction (the old 0.55..1.6 clamp + wrong native speeds skated)
      var rate = dir * Math.max(0.35, Math.min(1.45, spd / L.speed));
      A.faceYaw = (oppYaw != null && spd < CFG.jogMin) ? oppYaw : mv;   // walk/strafe/backpedal face the opponent (2K); jog/run face travel
      A.travelYaw = mv;
      return { hash: L.hash, kind: 'loco', rate: rate, fade: (A.cur && A.cur.kind === 'action') ? 0.6 : CFG.fadeLoco, win: L.win || null, faceOff: L.faceOff || 0 }; }
    A.travelYaw = null; A.faceYaw = null;
    return { hash: CFG.idle[0], kind: 'idle', rate: 1, fade: (A.cur && A.cur.kind === 'action') ? 0.6 : CFG.fadeLoco };
  }
  // chest normal of the body as posed right now (shoulder line x hips->head), in world space
  function boneW(m, names){ var B = m.userData.__afxNamed || (m.userData.__afxNamed = {}); for (var i = 0; i < names.length; i++){ var n = names[i];
      if (B[n] === undefined){ B[n] = null; m.traverse(function(o){ if (o.isBone && o.name === n) B[n] = o; }); } if (B[n]) return B[n].getWorldPosition(new THREE.Vector3()); } return null; }
  function bodyNormal(m){ m.updateMatrixWorld(true); var L = boneW(m, ['J_Bicep_L', 'J_UpperArm_L', 'J_Shoulder_L']), R = boneW(m, ['J_Bicep_R', 'J_UpperArm_R', 'J_Shoulder_R']), H = boneW(m, ['J_Head']), P = boneW(m, ['J_Hips']);
    if (!L || !R || !H || !P) return null; return cross(sub(R, L), sub(H, P)); }
  // which way each get-up clip starts (face up / face down), measured once per body on frame 0, calibrated against the
  // same body standing in the idle clip (normal . forward), so no axis convention is assumed
  /* Measurement must not write the live pose (2026-12-18 lane B): sampling
     idle/getup at w=1 here stomped the lying body before drive() captured
     its crossfade base — the getup-entry hips snap / pinnedDown neck pop,
     present only while a clip was still uncached (variance by recover
     length). Snapshot every bone, sample, measure, restore exactly. */
  function measureNormal(f, P){
    var m = f.model, saved = [];
    m.traverse(function(o){ if (o.isBone) saved.push([o, o.quaternion.clone(), o.position.clone()]); });
    sample(P, 1); var n = bodyNormal(m);
    for (var i = 0; i < saved.length; i++){ saved[i][0].quaternion.copy(saved[i][1]); saved[i][0].position.copy(saved[i][2]); }
    m.updateMatrixWorld(true); return n;
  }
  function clipFace(f, h){
    var m = f.model, U = m.userData.__afxFace || (m.userData.__afxFace = {}); if (U[h] != null) return U[h];
    if (!cache[h] || !cache[CFG.idle[0]]) return null;
    if (U.__sign == null){ var Pi = mk(f, CFG.idle[0], { instant: true }); var ni = measureNormal(f, Pi); var fw = new THREE.Vector3(); m.getWorldDirection(fw); if (!ni) return null; U.__sign = (ni[0] * fw.x + ni[2] * fw.z) >= 0 ? 1 : -1; }
    var P = mk(f, h, { instant: true, loop: false }); var n = measureNormal(f, P); if (!n) return null; U[h] = (n[1] * U.__sign) > 0; return U[h]; }
  function pickGetup(f, up){ var best = null, any = null, bestL = 1e9;
    for (var i = 0; i < CFG.getup.length; i++){ var h = CFG.getup[i]; if (!cache[h]) { load(h).catch(function(){}); continue; } if (!any) any = h; var fc = clipFace(f, h); if (fc === up){ var Pw = mk(f, h, { instant: true, loop: false }), wl = riseWindow(Pw); wl = wl[1] - wl[0]; if (!best || wl < bestL){ best = h; bestL = wl; } } }
    ST.lastGetup = { up: up, pick: best || any }; return best || any; }
  /* Single-writer handoff: an outgoing clip keeps fading but its phase is
     frozen. A lock-driven clip (action/getup) left locked as prev/olds is
     re-driven by the NEXT attack/getup clock — prev phase jump/restart. */
  function retire(P){ if (!P) return; P.out = true; if (P.lock){ P.lock = null; P.rate = 0; P.loop = false; } }
  function drive(f, dt){
    var A = f._afx || (f._afx = { cur: null, prev: null });
    // how the body lies, read from the MODEL while the ragdoll/engine owns it (same measure as clipFace)
    try { if ((f.ragdoll || f.state === 'down' || f.state === 'falling') && !(A.cur && A.cur.w > 0)){ var m0 = f.model, n0 = bodyNormal(m0), hd = boneW(m0, ['J_Head']), hp = boneW(m0, ['J_Hips']);
        if (n0 && hd && hp) A.rag = { n: n0, head: hd, pel: hp }; } } catch (e) {}
    var W = want(f, dt);
    if (W && !cache[W.hash]){ if (!A.loading || A.loading !== W.hash){ A.loading = W.hash; load(W.hash).then(function(){ A.loading = null; }, function(e){ A.loading = null; ST.lastErr = String(e && e.message || e).slice(0, 140); }); } W = null; }
    if (W) A.nullGrace = 0;
    if (!W){ A.nullGrace = (A.nullGrace || 0) + 1; /* GATE5 want-null flicker (clip loading/GHOST/OWN edge) retired cur instantly; re-want after w<0.02 recreated phase 0. 3-row grace, resume path covers return; sustained null (vault/dive) still retires. */
      if (A.nullGrace > 3){ if (A.cur && !A.cur.out){ retire(A.cur); ST.handoffs++; } if (A.prev && !A.prev.out) retire(A.prev); } }

    // SELF-AUDIT resume-not-restart (v1.7.2): want() flickering null for a
    // frame (state edge, clip loading, clipDriven stamp) marked cur out, and
    // the same want returning next frame RECREATED the clip at phase 0 — a
    // visible restart/reset. Same hash+kind+act still carrying weight now
    // resumes in place: phase, weight and lock continue, no pop.
    else if (A.cur && A.cur.out && A.cur.hash === W.hash && A.cur.kind === W.kind &&
             (W.act == null || A.cur.act === W.act) && A.cur.w > 0){
      A.cur.out = false; A.cur.rate = W.rate == null ? A.cur.rate : W.rate;
      if (W.lock) A.cur.lock = W.lock; if (W.loop != null) A.cur.loop = W.loop;
      if (A.prev && !A.prev.out) retire(A.prev); ST.resumes++;
    }
    else if (A.prev && A.prev.hash === W.hash && A.prev.kind === W.kind && A.prev.w > 0 && A.cur && A.cur.hash !== W.hash){
      /* re-want of the outgoing clip (speed-threshold flicker idle<->loco):
         promote it back instead of recreating at phase 0 / weight 0
         (measured idle w 1.00->0.06, t restart, route8 f254) */
      var _old = A.cur; A.cur = A.prev; A.cur.out = false; A.cur.rate = W.rate == null ? A.cur.rate : W.rate;
      if (W.lock) A.cur.lock = W.lock; if (W.loop != null) A.cur.loop = W.loop;
      A.prev = _old; retire(A.prev);
      ST.resumes++;
    }
    else if (!A.cur || A.cur.hash !== W.hash || A.cur.out || A.cur.kind !== W.kind || (W.act != null && A.cur.act !== W.act)){
      var ph = 0; if (A.cur && A.cur.kind === 'loco' && W.kind === 'loco'){ var _ca = A.cur.win ? A.cur.win[0] : 0, _cb = A.cur.win ? A.cur.win[1] : A.cur.dur; ph = _cb > _ca ? (A.cur.t - _ca) / (_cb - _ca) : 0; }
      var P = mk(f, W.hash, { rate: W.rate, loop: W.loop, instant: W.instant, fade: W.fade, kind: W.kind, lock: W.lock, strip: W.strip, win: W.win || null, faceOff: W.faceOff || 0 });
      if (P){ P.t = P.win ? P.win[0] + ph * (P.win[1] - P.win[0]) : ph * P.dur; if (W.kind === 'stance') P.t = 0;
        if (W.win && W.kind !== 'loco'){ P.win = W.win; P.t = W.win[0]; } if (W.act != null) P.act = W.act; if (W.actM) P.actM = W.actM; if (A.cur && !A.cur.out && A.cur.w > 0.05){ if (A.prev && A.prev.w > 0.02){ (A.olds = A.olds || []).push(A.prev); retire(A.prev); } A.prev = A.cur; retire(A.prev); } else { if (A.prev && A.prev.w > 0.02){ (A.olds = A.olds || []).push(A.prev); retire(A.prev); } A.prev = null; } A.cur = P; ST.plays++; if (W.kind === 'getup') ST.getups++; }
    } else { A.cur.rate = W.rate == null ? A.cur.rate : W.rate; if (W.lock) A.cur.lock = W.lock; if (W.loop != null) A.cur.loop = W.loop; if (W.fade) A.cur.fade = W.fade; }
    if (A.cur) advance(A.cur, dt); if (A.prev) advance(A.prev, dt); if (A.olds) for (var _oi = 0; _oi < A.olds.length; _oi++) advance(A.olds[_oi], dt);
    var any = (A.cur && A.cur.w > 0) || (A.prev && A.prev.w > 0);
    // outgoing clips retire only at negligible weight (exponential tail):
    // nulling prev at cur.w>=1 snapped the blend ratio 0.84 -> 1 in a frame
    if (A.prev && A.prev.out && A.prev.w < 0.02) A.prev = null;
    if (A.olds) A.olds = A.olds.filter(function(P){ return P.w >= 0.02; });
    if (A.cur && A.cur.out && A.cur.w < 0.02){ restoreRest(A.cur); A.cur = null; }
    return any;
  }
  function restoreRest(P){ for (var j = 0; j < P.tracks.length; j++){ var b = P.tracks[j].bone; if (b.userData.__k26restP) b.position.copy(b.userData.__k26restP); } }
  function apply(f){
    var A = f._afx, m = f.model; if (!A || !m) return;
    var Wp = A.prev ? A.prev.w : 0, Wc = A.cur ? A.cur.w : 0;
    var olds = A.olds || [], W2 = olds.length ? olds[olds.length - 1].w : 0;
    for (var _oj = 0; _oj < olds.length; _oj++) sample(olds[_oj], _oj === 0 ? 1 : olds[_oj].w / (olds[_oj].w + olds[_oj - 1].w));
    if (A.prev && Wp > 0) sample(A.prev, W2 > 0 ? Wp / (Wp + W2) : 1);
    if (A.cur && Wc > 0) sample(A.cur, (Wp > 0 || W2 > 0) ? Wc / (Wc + Math.max(Wp, W2)) : Wc, !(Wp > 0 || W2 > 0));
    var W = Math.max(Wc, Wp);
    if (W <= 0) return;
    /* CLIP AUTHORITY STAMP (2026-12-18): the studio clip block stamps
       __driven, ANIMFIX never did — so the procedural aim retarget wrote
       every bone every frame and showed through clip fades (getup hips
       snapped 0.85m at w=0.05, route7 f438). Stamp track bones at clip
       weight; aim skips bones >0.5 next frame. */
    try { var _dr = m.userData.__driven || (m.userData.__driven = {});
      var _stamp = function(P){ if (!P) return; for (var i = 0; i < P.tracks.length; i++) _dr[P.tracks[i].bone.uuid] = Math.max(_dr[P.tracks[i].bone.uuid] || 0, P.w); };
      _stamp(A.cur); _stamp(A.prev); if (A.olds) A.olds.forEach(_stamp); } catch (e) {}
    // the model stands on the fighter's ground position while a 2K clip owns the body (2K: J_Root = placement)
    var floorY = (g('RING') && g('RING').floorY != null) ? g('RING').floorY : 0, zy = (f._smoothZoneY != null ? f._smoothZoneY : (f.zoneY || 0));
    m.position.x += ((f.x || 0) - m.position.x) * W; m.position.z += ((f.z || 0) - m.position.z) * W; m.position.y += (floorY + zy + (m.userData.yBase || 0) + 0.035 + (m.userData.__carryY || 0) + (f.airLift || 0) - m.position.y) * W; /* GATE-CLEAR +airLift: clip weight must not overwrite rope height */ /* +carryY: receiver lift height the container writer added; dropping it sank native-pair hips to 0.18m (measured) */ /* +sole, matches container writer */ /* yBase: feet-at-zero bodies 0, centred binds lifted to soles */
    // turn toward travel (smoothed, 2K-style turn rate); eases back to the engine's facing when the clip hands off
    /* YAW SINGLE-WRITER (2026-12-18): container yaw is rate-limited toward
       its target in updateFighterModel (7 rad/s). This brick used to ADD a
       yaw offset every frame on top of a container that reset to f.facing
       each frame; once the container became persistent the offset
       integrated into 50-76 deg/frame spin (measured route4). Now the
       brick only PUBLISHES the loco travel-facing target; the container
       writer turns toward it at the 2K rate. */
    A.yawTarget = (A.cur && A.cur.kind === 'loco' && !A.cur.out && A.faceYaw != null)
      ? (A.faceYaw - (A.cur.faceOff || 0)) : null;
    if (A.cur && A.cur.kind === 'getup') alignGetup(f, A.cur);
    m.updateMatrixWorld(true);
  }
  // get-up: the first clip frame is aligned to where/how the ragdoll lay, then eased back to the engine's placement
  var _v0 = null, _v1 = null;
  function alignGetup(f, P){
    var m = f.model; _v0 = _v0 || new THREE.Vector3(); _v1 = _v1 || new THREE.Vector3();
    var hips = null, head = null; for (var i = 0; i < P.tracks.length; i++){ if (P.tracks[i].hips) hips = P.tracks[i].bone; if (P.tracks[i].bone.name === 'J_Head') head = P.tracks[i].bone; }
    if (!hips) return;
    var p = P.lock ? P.lock() : 0, e = p * p * (3 - 2 * p);
    if (!P.align){ m.updateMatrixWorld(true); hips.getWorldPosition(_v0); var R = f._afx.rag;
      var yaw = 0; if (R && head){ head.getWorldPosition(_v1); var cy = Math.atan2(_v1.x - _v0.x, _v1.z - _v0.z), ry = Math.atan2(R.head.x - R.pel.x, R.head.z - R.pel.z); yaw = ry - cy; while (yaw > Math.PI) yaw -= 2 * Math.PI; while (yaw < -Math.PI) yaw += 2 * Math.PI; }
      P.align = { dx: (f.x || 0) - _v0.x, dz: (f.z || 0) - _v0.z, yaw: yaw }; }
    var k = 1 - e;
    /* yaw single-writer (2026-12-18): publish target, container turns at
       7 rad/s. Adding align.yaw*k every frame integrated into 109-176
       deg/frame spin once container yaw became persistent (route5). */
    if (f._afx) f._afx.yawTarget = (f.facing || 0) + P.align.yaw * k;
    m.updateMatrixWorld(true);
    if (k > 0){ hips.getWorldPosition(_v0); var tx = (f.x || 0) + (m.position.x - _v0.x), tz = (f.z || 0) + (m.position.z - _v0.z); m.position.x += (tx - m.position.x) * k; m.position.z += (tz - m.position.z) * k; }
  }
  // ── v1.4 ACTION: which strikes are 2K26 captures (k26-baked-manifest.json is the baker's own record of each baked
  // clip's source hash + frame window), set at the engine's single clip-resolution point ────────────────────
  var ACT = { n: 0, set: 0, played: 0, missNoBake: 0, depopSkipped: 0, manifest: 0, pool: 0, setPool: 0, poolMiss: 0, poolWarm: 0, byKey: {} }, BAKED = null;
  // ── v1.6 NATIVE PAIRS (Claude engine lane, 2026-12-13) ─────────────────────────────────────────────────────────────
  // Every 2K26 grapple position (lift / carry / deliver, attacker AND receiver halves), reversal and clothesline-victim
  // clip the engine plays is a BAKED K26_* clip (k26-baked-manifest.json), driven through studioApplyClipPose onto the
  // procedural rig — so on a 2K body the 2K26 motion reached the skin only through the laggy puppet aim. Now, whenever the
  // engine plays one of those baked clips on a 2K body, the ORIGINAL decoded clip plays natively, at exactly the phase the
  // engine asked for (attacker and receiver share the engine's grapple phase, so both halves stay in sync), and the
  // engine's own timing, positions and hit logic are untouched.
  // v1.8 (2026-12-18 referee-clean lane A): ON BY DEFAULT for rig2k bodies
  // (window.ANIMFIX_NATIVE = false opts out). Controlled grapple measured
  // (tools/harness/native_grapple_proof.cjs, POWERBOMB, BLOCK_HEAVY/NO_RENDER
  // telemetry): before, 74/100 grapple frames per body had NO native clip
  // (procedural aim + baked studio pose); the native pair is the 2K26 setup
  // the referee already runs. Grapple clips preload from the manifest +
  // GRAPPLE_POSITIONS bindings so the first grapple does not fall back while
  // a clip downloads. When a native pair owns a body, want() stamps
  // f._afxNatOwnAt and the engine's procedural aim stands down in grapple
  // states (attacker AND receiver) instead of fighting the clip.
  function natOn(){ return window.ANIMFIX_NATIVE !== false; }
  var NAT = { n: 0, notes: 0, played: 0, named: 0, unnamed: 0,
              preloadTotal: 0, preloaded: 0, preloadNames: 0 };
  function natName(clip){ if (clip.__afxNatName != null) return clip.__afxNatName; if (!BAKED || !ACT.manifest) return null;
    var nm = ''; for (var k in BAKED){ try { if (window.__studioClip && window.__studioClip(k) === clip){ nm = k; break; } } catch (e) {} }
    clip.__afxNatName = nm; if (nm) NAT.named++; else NAT.unnamed++; return nm; }
  function natNote(f, clip, phase){
    if (!natOn() || !on() || !f || !f.model || !f.model.userData.rig2k || !clip) return;
    var nm = natName(clip); if (!nm) return; var B = BAKED[nm]; if (!B || !B.clipHash) return;
    var fr = B.frameRange || [0, Math.round((B.dur || 1) * 60)], X = f._afxNat;
    f._afxNat = { name: nm, hash: String(B.clipHash).toUpperCase(), win: [fr[0] / 60, fr[1] / 60], phase: +phase || 0,
      at: performance.now(), id: (X && X.name === nm) ? X.id : ++NAT.n };
    NAT.notes++; if (!cache[f._afxNat.hash]) load(f._afxNat.hash).catch(function(){}); }
  // ── v1.5 STRIKE POOL (Claude engine lane, 2026-12-13) ──────────────────────────────────────────────────────────────
  // assets/moves/2k26/k26-strike-pools.json: 141 decoded 2K26 standing strikes, each classified by what the body DOES
  // (tools/2k26-strikes/fk_strikes.cjs: striking effector, path, contact frame on the real 2K skeleton) — never by name,
  // because 2K26 links clips to moves per FILE. A strike move on a 2K body plays one of these natively, its contact frame
  // (win = contact - 0.5 s .. contact + 0.4 s) locked to the engine's own attackPhase, so the limb lands where the engine
  // scores the hit. Selection is deterministic per move name: the same move always looks the same; different moves vary.
  var POOL = null, _poolP = null;
  function loadPool(){ if (_poolP) return _poolP; POOL = {};
    _poolP = fetch('assets/moves/2k26/k26-strike-pools.json').then(function(r){ return r && r.ok ? r.json() : null; })
      .then(function(j){ if (!j || !j.pools) return; POOL = j.pools; ACT.pool = Object.keys(POOL).length; warmPool(); }).catch(function(){});
    return _poolP; }
  function warmPool(){ var q = []; for (var k in POOL){ if (POOL[k] && POOL[k][0]) q.push(POOL[k][0].hash); }
    var i = 0; (function next(){ if (i >= q.length) return; var h = q[i++]; if (cache[h]) return next();
      load(h).then(function(){ ACT.poolWarm++; setTimeout(next, 120); }, function(){ setTimeout(next, 120); }); })(); }
  // engine limb names -> measured effector + side; engine trajectories -> measured path
  function poolKey(m){ var L = String(m.limb || m.limbName || '').toUpperCase(), T = String(m.traj || m.trajectory || '').toUpperCase(), eff = null, side = null;
    if (/ELBOW/.test(L)){ eff = 'elbow'; side = /LEFT/.test(L) ? 'L' : 'R'; }
    else if (/KNEE/.test(L)){ eff = 'knee'; side = /RIGHT/.test(L) ? 'R' : 'L'; }
    else if (/KICK|LEG|FOOT|BOOT/.test(L)){ eff = 'foot'; side = /LEFT/.test(L) ? 'L' : 'R'; }
    else if (/HEAD/.test(L)){ eff = 'head'; side = null; }
    else if (/JAB/.test(L)){ eff = 'hand'; side = 'L'; }
    else if (/CROSS|HOOK|HAND|ARM|PUNCH|FIST|CHOP|STRIKE|LEFT|RIGHT/.test(L)){ eff = 'hand'; side = /LEFT/.test(L) ? 'L' : 'R'; }
    if (!eff) return null;
    var tr = /SPIN/.test(T) ? 'SPINNING' : /HOOK/.test(T) ? 'HOOK' : /OVER/.test(T) ? 'OVERHAND' : /UPPER/.test(T) ? 'UPPERCUT' : 'STRAIGHT';
    if (tr === 'STRAIGHT' && /UPPERCUT/.test(L)) tr = 'UPPERCUT';
    return { eff: eff, side: side, traj: tr }; }
  function strHash(s){ var h = 2166136261; s = String(s || ''); for (var i = 0; i < s.length; i++){ h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function poolPick(m){ if (!POOL) { loadPool(); return null; } var k = poolKey(m); if (!k) return null;
    var o = k.side === 'L' ? 'R' : 'L', tries = [];
    var a = function(s, tr){ return k.eff + (s ? '_' + s : '') + '|' + tr; };
    tries.push(a(k.side, k.traj), a(o, k.traj), a(k.side, 'STRAIGHT'), a(o, 'STRAIGHT'));
    for (var i = 0; i < tries.length; i++){ var L = POOL[tries[i]]; if (L && L.length){ var n = Math.min(L.length, 6), e = L[strHash(m.name || m.id || m.label) % n];
      ACT.byKey[tries[i]] = (ACT.byKey[tries[i]] || 0) + 1; return { hash: String(e.hash).toUpperCase(), win: e.win, key: tries[i] }; } }
    return null; }
  var _bakedP = null;
  function loadBaked(){ if (_bakedP) return _bakedP; BAKED = {};
    _bakedP = fetch('assets/moves/2k26/k26-baked-manifest.json').then(function(r){ return r && r.ok ? r.json() : null; })
      .then(function(j){ if (!j || !j.clips) return; j.clips.forEach(function(c){ BAKED[c.name] = c; }); ACT.manifest = j.clips.length; preloadNative(0); }).catch(function(){});
    return _bakedP; }
  /* GATE2 preloadAll (2026-12-19): clip-cache timing changed which writer
     owned a body frame-to-frame (action clip cached by punch 2 in one
     seeded run, not the other -> route/gate variance with the same seed).
     preloadAll resolves only when every clip the match can bind is
     resident: react/getup/loco/idle, the whole strike pool, and every
     native grapple-pair half. The proof harness awaits it before staging
     (disclosed); players get the same benefit via the staggered warmers. */
  function preloadAll(){
    return Promise.all([loadPool(), loadBaked()]).then(function(){
      var hs = {}, add = function(h){ if (h) hs[String(h).toUpperCase()] = 1; };
      for (var r in REACT) REACT[r].forEach(add);
      CFG.getup.forEach(add); CFG.idle.forEach(add);
      [CFG.stance, CFG.walk.hash, CFG.jog.hash, CFG.run.hash, CFG.strafe.hash].forEach(add);
      if (POOL) for (var k in POOL) (POOL[k] || []).forEach(function(e){ add(e.hash); });
      var G = g('GRAPPLE_POSITIONS');
      if (G && BAKED) for (var p in G){ var m = G[p] && G[p].mocap; if (!m) continue;
        ['SNATCH', 'LIFT', 'CARRY', 'DELIVER'].forEach(function(st){
          [m[st], m.v && m.v[st]].forEach(function(nm){
            var B = nm && BAKED[nm]; if (B && B.clipHash) add(B.clipHash); }); }); }
      var list = Object.keys(hs);
      return Promise.allSettled(list.map(function(h){ return load(h); }))
        .then(function(rs){
          var ok = 0, failed = [];
          rs.forEach(function(r, i){ if (r.status === 'fulfilled') ok++; else failed.push(list[i]); });
          return { total: list.length, ok: ok, failed: failed.slice(0, 12),
                   pool: ACT.pool, manifest: ACT.manifest };
        });
    });
  }
  // Preload every native grapple-pair clip the engine can bind (attacker +
  // receiver halves, all positions) so the FIRST grapple plays natively
  // instead of falling back to the procedural aim while clips download.
  // Staggered like warmReact/warmPool; stats().native reports progress.
  function preloadNative(tries){
    if (!natOn() || !BAKED || !ACT.manifest) return;
    var G = g('GRAPPLE_POSITIONS'), names = {};
    if (G) for (var k in G){ var m = G[k] && G[k].mocap; if (!m) continue;
      ['SNATCH', 'LIFT', 'CARRY', 'DELIVER'].forEach(function(st){
        if (typeof m[st] === 'string') names[m[st]] = 1;
        if (m.v && typeof m.v[st] === 'string') names[m.v[st]] = 1; }); }
    var hashes = [];
    for (var n in names){ var B = BAKED[n]; if (B && B.clipHash) hashes.push(String(B.clipHash).toUpperCase()); }
    NAT.preloadNames = Object.keys(names).length;
    if (!hashes.length){ if ((tries || 0) < 20) setTimeout(function(){ preloadNative((tries || 0) + 1); }, 500); return; }
    hashes = hashes.filter(function(h, i){ return hashes.indexOf(h) === i; });
    NAT.preloadTotal = hashes.length; NAT.preloaded = 0;
    var i = 0; (function next(){ if (i >= hashes.length) return; var h = hashes[i++];
      if (cache[h]){ NAT.preloaded++; return next(); }
      load(h).then(function(){ NAT.preloaded++; setTimeout(next, 40); },
                   function(){ NAT.preloaded++; setTimeout(next, 40); }); })();
  }
  function setAction(f, m, clipName){
    if (window.ANIMFIX_ACTION === false || !on() || !f || !m || !f.model || !f.model.userData.rig2k || f.state !== 'attack') return;
    var X = f._afxAction; if (X && X.m === m && X.name === clipName) return;   // the resolver runs every attack frame
    var B = BAKED && BAKED[String(clipName || '')]; if (!B || !B.clipHash){
      // v1.5: no baked K26 clip for this move — take a measured 2K26 strike from the pool by limb + path
      var Pk = (window.ANIMFIX_POOL !== false) ? poolPick(m) : null;
      if (!Pk){ if (clipName) ACT.missNoBake++; ACT.poolMiss++; return; }
      f._afxAction = { m: m, name: clipName, hash: Pk.hash, win: Pk.win, key: Pk.key, id: ++ACT.n, src: 'pool',
        until: performance.now() + 4000, lock: function(){ return Math.max(0, Math.min(1, f.attackPhase || 0)); } };
      ACT.setPool++; if (!cache[Pk.hash]) load(Pk.hash).catch(function(){}); return; }
    var fr = B.frameRange || [0, Math.round((B.dur || 1) * 60)];
    f._afxAction = { m: m, name: clipName, hash: String(B.clipHash).toUpperCase(), win: [fr[0] / 60, fr[1] / 60], id: ++ACT.n,
      until: performance.now() + ((B.dur || 2) + 2) * 1000, lock: function(){ return Math.max(0, Math.min(1, f.attackPhase || 0)); } };
    ACT.set++; if (!cache[f._afxAction.hash]) load(f._afxAction.hash).catch(function(){});
  }
  (function wrapResolve(n){ var r = window.__resolveMoveClip;
    if (typeof r === 'function' && !r.__afxAct){ var w = function(f, m){ var c = r.apply(this, arguments); try { setAction(f, m, c); } catch (e) {} return c; };
      for (var k in r){ if (/^__/.test(k)) w[k] = r[k]; } w.__afxAct = 1; window.__resolveMoveClip = w; loadBaked(); loadPool(); return; }
    if ((n || 0) < 240) setTimeout(function(){ wrapResolve((n || 0) + 1); }, 250); })(0);
  // ENDO:BEGIN (canonical: tools/endorphin/endo_brick.js; sync: tools/endorphin/sync_endo_brick.py)
  // ── v1.9 ENDORPHIN PULL-OVER (2026-12-18, owner 17:30/17:35/17:39 CST) ──
  // Owner: animations clean like M-Endorphin; everything M-Endorphin that
  // fixes/corrects animations comes over and stacks onto Bannon models —
  // missing/broken/all animations. Bannon characters NOT into M-Endorphin.
  // Procedural models/ring do NOT come over. Locomotion is good; do not
  // regress it (this section touches no loco clip, rate, or fade).
  // What stacks on: (1) source-exact registry (2,479 unique entries,
  // evidence-gate 2,336 pass; assets/moves/2k26/source-exact-registry.json)
  // loaded lazily for pairing/gate lookup by clip hash; (2) exact-pairing
  // data — J_Opponent frame-0 placement read from the attacker clip itself
  // (bind() skips the track for posing; the placement is data, stamped on
  // the fighter for the engine dock, never guessed); (3) physics variance
  // on top of the source core (tools/endorphin/physics_variance.cjs,
  // spliced verbatim below by sync_endo_brick.py), applied at the grapple
  // delivery build point in grappleDeliver. window.ENDORPHIN_PHYSICS=false
  // restores exact old delivery; window.ENDORPHIN_REGISTRY=false skips load.
  var ENDO = { registry: null, entries: 0, byClip: null, oppStamps: 0, oppMiss: 0,
               pairingSeen: {}, gateSeen: {} };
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
  function endoLoadRegistry(){
    if (ENDO.registry || window.ENDORPHIN_REGISTRY === false) return;
    ENDO.registry = 'loading';
    try { fetch('assets/moves/2k26/source-exact-registry.json')
      .then(function(r){ return r && r.ok ? r.json() : null; })
      .then(function(j){
        if (!j || !j.rows) { ENDO.registry = null; return; }
        var ci = {}; j.columns.forEach(function(c, i){ ci[c] = i; });
        ENDO.byClip = {}; ENDO.entries = j.rows.length; ENDO.totals = j.totals;
        j.rows.forEach(function(row){
          var e = { key: row[ci.key], name: row[ci.name], paired: !!row[ci.paired],
                    mode: row[ci.mode], pairing: row[ci.pairing], gate: row[ci.gate],
                    status: row[ci.status] };
          if (row[ci.clip_a]) ENDO.byClip[row[ci.clip_a]] = e;
          if (row[ci.clip_d]) ENDO.byClip[row[ci.clip_d]] = e;
        });
        ENDO.registry = 'loaded';
      }).catch(function(){ ENDO.registry = null; });
    } catch (e) { ENDO.registry = null; }
  }
  function endoPairingFor(hash){
    endoLoadRegistry();
    var e = ENDO.byClip && ENDO.byClip[String(hash || '').toUpperCase()];
    return e || null; // unknown stays unknown: no entry, no invented pairing
  }
  /* Exact pairing, J_Opponent half: defender placement = attacker clip's
     J_Opponent frame-0 position+yaw, rigid. Read from the raw track the
     pose bind skips. Model space metres (AnimIT cm, (x,-y,-z)/100, same
     conversion sample() uses). Stamped f._afxNatOpp for the engine dock;
     counted in stats so a harness can prove the data path, and pairing /
     gate class of the playing clip is tallied from the registry. */
  function endoStampOpp(f, hash){
    try {
      var e = endoPairingFor(hash);
      if (e){ ENDO.pairingSeen[e.pairing] = (ENDO.pairingSeen[e.pairing] || 0) + 1;
              ENDO.gateSeen[e.gate + ':' + e.status] = (ENDO.gateSeen[e.gate + ':' + e.status] || 0) + 1; }
      var c = cache[hash]; if (!c || !c.bones) return;
      if (c.__endoOpp !== undefined){ if (c.__endoOpp) f._afxNatOpp = c.__endoOpp; return; }
      var k = K(), want = k && k.fnv64 ? k.fnv64('J_Opponent') : null, tr = null;
      if (want != null) for (var i = 0; i < c.bones.length; i++)
        if (c.bones[i].hash === want){ tr = c.bones[i]; break; }
      if (!tr || !tr.t || !tr.t.length){ c.__endoOpp = null; ENDO.oppMiss++; return; }
      var t0 = tr.t[0], yaw = 0;
      if (tr.q && tr.q.length){ var q = conv(tr.q[0], new THREE.Quaternion()); yaw = 2 * Math.atan2(q.y, q.w); }
      c.__endoOpp = { x: t0[0] * 0.01, y: -t0[1] * 0.01, z: -t0[2] * 0.01, yaw: yaw, hash: hash };
      f._afxNatOpp = c.__endoOpp; ENDO.oppStamps++;
    } catch (err) {}
  }
  // ENDO:END
  // ── install: outermost updateFighterModel wrapper ─────────────────────────
  var _last = new WeakMap();
  function step(f){
    if (!on() || !f || !f.model || !f.model.userData.rig2k) { if (f && f._afx && (f._afx.cur || f._afx.prev)){ f._afx.cur = null; f._afx.prev = null; } return; }
    var now = performance.now(), lt = _last.get(f); _last.set(f, now);
    // v1.7 CLOCK: the engine moves fighters on sdt = frameDt * SIM_PACE (0.88); this brick used real dt,
    // so clips advanced ~14% faster than the body travelled (built-in foot skate) and substeps (same
    // performance.now) advanced 0. Use the engine's own step dt x pace, once, for everything below.
    var dt = (window.__lastDt != null && window.__lastDt > 0) ? Math.min(0.05, window.__lastDt * (window.SIM_PACE != null ? window.SIM_PACE : 0.88))
                                                             : (lt ? Math.min(0.1, Math.max(0, (now - lt) / 1000)) : 0);
    /* GATE5 blend-pop: hitstop freezes sim while wall clock runs; exit row
       carried dt up to 0.044 (3x row) into advance(): cur weight +0.37 and
       lock phase jumped together, knee 0.29-0.35m/row at action exit while
       every local rotation stayed in depop budget. Row-budget dt exactly
       as depop budgets its copy (avg*1.35, cap 0.02). */
    f._afxDtAvg = f._afxDtAvg ? f._afxDtAvg + (Math.min(dt, 0.05) - f._afxDtAvg) * 0.1 : Math.min(dt || 0.0147, 0.02);
    if (dt > f._afxDtAvg * 1.35) dt = f._afxDtAvg * 1.35;
    if (dt > 0.02) dt = 0.02;
    f._afxDt = dt;
    if (f._k26 && !f._k26.__afx){ f._k26.out = true; }       // the old auto layer's looping chop is retired
    if (f._afx) f._afx.dtLast = dt || f._afx.dtLast; if (drive(f, dt)) apply(f); else if (f._afx) f._afx.yawOff = 0;
    ST.frames++;
    try { var i = (g('fighters') || []).indexOf(f); if (i >= 0 && i < 2) ST.mode[i] = f._afx.cur ? (f._afx.cur.kind + ':' + f._afx.cur.hash + (f._afx.cur.out ? ':out' : '')) : null; } catch (e) {}
  }
  // ── v1.1 DE-POP: per-bone angular-speed limit on the FINAL pose (every body, 2K and Mixamo) ─────────────
  // MEASURED (#613 after-run): the remaining >35 deg/frame pops are boundary snaps — a clip handing a 2K body
  // to the engine's procedural pose (up to 137 deg on a wrist in ONE frame) and the Mixamo procedural retarget's
  // hand/forearm flips. Real 2K26 motion, strikes included, stays under ~900 deg/s; anything faster is a snap.
  // So each body bone's frame-to-frame rotation is capped (default 900 deg/s calm, 1400 deg/s ragdoll/attack),
  // applied once per rendered frame against the previous FRAME's pose (substep calls share the budget).
  // window.ANIMFIX_DEPOP = false disables it.
  // v1.3 (round 4) MEASURED (#621 after-run): all 16 non-ragdoll pops were a 2K body in 'attack' under a studio strike
  // clip, sitting AT the 1400 deg/s cap (46.7 deg/frame) on clavicle -> shoulder -> elbow -> wrist in consecutive frames,
  // plus one 68.5 deg frame where the virtual clock handed depop a 49 ms step. So: 2K bodies in attack get their own
  // 900 deg/s cap, bounded to 30 deg per frame (under the 35 deg pop bar), each arm/leg CHAIN shares a 1.6x budget (the per-bone caps
  // can no longer stack into a whipping hand), and the step is clamped to 1.35x the running frame time.
  var DEPOP = { rate: 520, /* GATE3 dt-capped; 420 lagged guard convergence post-deliver idle cross/behind 24f */ fastRate: 1000, attack2k: 480, /* GATE4h depop budget vs gate discontinuity lim ~0.28/row */ /* GATE3: 500/1400/650 + dt up to 0.044 under contention allowed elbow/wrist/toe 0.29-0.33m/row excursions; sim step is 60Hz, dt capped below */ /* GATE2: depop now after guards; 450 capped axial correction (twist 61deg grab), 900 popped wrists */ /* GATE-CLEAR: 900/600 allowed wrist 0.329 + foot 0.283 m/sample at clip transitions */ /* was 900: grab/grabbed toe/wrist pops 0.55-0.58m/frame route11 */ chainK: 1.5, /* GATE4h chain budget tightened (knee/elbow 0.30-0.35 within old budget) */ /* GATE2: chain budget capped axial/limbGuard corrections (twist/hand-behind sustained) */ chainHits: 0, dtClamped: 0, skip: /hair|cloth|tassel|fringe|jiggle|spring|_tw|twist|eye|jaw|lip|brow|tongue|cheek|nose|finger|thumb|index|middle|ring|pinky|J_Cam|J_Opponent|J_Dock|anim_origin|^H_/i, clamped: 0, frames: 0 };
  var _qd = null;
  // limb chains for the shared budget: clavicle/shoulder -> upper arm -> forearm/elbow -> hand/wrist, thigh -> knee -> foot
  function dpChains(list){ var out = [];
    var groups = { aL: /(^J_(Clavicle|Shoulder|Bicep|UpperArm|Elbow|Wrist)_L$)|(^|mixamorig.*)Left(Shoulder|Arm|ForeArm|Hand)$/i, aR: /(^J_(Clavicle|Shoulder|Bicep|UpperArm|Elbow|Wrist)_R$)|(^|mixamorig.*)Right(Shoulder|Arm|ForeArm|Hand)$/i,
      lL: /(^J_(Thigh|Hip|Knee|Ankle|Foot|Toe)_L$)|(^|mixamorig.*)Left(UpLeg|Leg|Foot|ToeBase)$/i, lR: /(^J_(Thigh|Hip|Knee|Ankle|Foot|Toe)_R$)|(^|mixamorig.*)Right(UpLeg|Leg|Foot|ToeBase)$/i,
      sp: /(^J_(Hips|Spine[0-9]?|Chest|Neck|Head)$)|(^|mixamorig.*)(Hips|Spine[0-9]?|Neck|Head)$/i };
    for (var k in groups){ var ids = []; for (var i = 0; i < list.length; i++) if (groups[k].test(list[i].name)) ids.push(i); if (ids.length > 1) out.push(ids); }
    return out; }
  function depop(f, dtIn){
    if (window.ANIMFIX_DEPOP === false || !f || !f.model) return;
    var m = f.model, U = m.userData, now = performance.now();
    var list = U.__dpBones; if (!list){ list = []; m.traverse(function(o){ if (o.isBone && o.name && !DEPOP.skip.test(o.name)) list.push(o); }); U.__dpBones = list; }
    var D = U.__dp || (U.__dp = { t: now, ref: null, cur: [] });
    var _seq = f._rowSeq || 0;
    if (D.seq !== _seq){ var dt = dtIn != null ? dtIn : Math.min(0.1, Math.max(0, (now - D.t) / 1000)); D.dt = dt; D.t = now; D.seq = _seq; D.ref = D.cur.map(function(q){ return q.clone(); }); } /* GATE4g/i ref = prev FINAL, one budget per ROW (row stamp; clock reset per call tripled it) */
    var dt2 = D.dt || 0; if (!D.ref || !D.ref.length){ D.cur = list.map(function(b){ return b.quaternion.clone(); }); return; } if (dt2 < 1/120) dt2 = 1/120; /* GATE3 dt=0 substep frames stored the jumped pose uncapped (elbow 0.30-0.37 at clip/state transitions) */
    // v1.4: a 2K26 action clip at full weight is the ONE author of the body — capping it would only slow a real strike
    var AC = f._afx && f._afx.cur;
    if (AC && (AC.kind === 'action' || AC.kind === 'native') && AC.w >= 0.999 && window.ANIMFIX_ACTION_DEPOP === false) /* default ON 2026-12-18: uncapped action toe/foot pops 0.59-0.61m/frame route8 */{ D.cur = list.map(function(b){ return b.quaternion.clone(); }); ACT.depopSkipped++; return; }
    D.dtAvg = D.dtAvg ? D.dtAvg + (Math.min(dt2, 0.05) - D.dtAvg) * 0.1 : Math.min(dt2, 0.034);
    var R4 = window.ANIMFIX_R4 !== false;
    if (R4 && dt2 > D.dtAvg * 1.35){ dt2 = D.dtAvg * 1.35; DEPOP.dtClamped++; } if (dt2 > 0.02){ dt2 = 0.02; DEPOP.dtClamped++; } /* GATE3 depop budget per sim row, not wall frame */
    var fast = f.ragdoll || f.state === 'attack' || f.state === 'falling' || f.state === 'dive';
    var rate = fast ? DEPOP.fastRate : DEPOP.rate;
    var hard = R4 && U.rig2k && !f.ragdoll && ((f._afx && ((f._afx.cur && f._afx.cur.kind === 'action') || (f._afx.prev && f._afx.prev.kind === 'action'))) || f.state === 'attack' || f.state === 'grab' || f.state === 'grabbed' || f.state === 'falling' || f.state === 'getup' || f.state === 'down' || f.state === 'pinnedDown' || f.state === 'pinCover' || f.state === 'deliver' || f.state === 'stumble' || f.state === 'hurt' || f.state === 'flinch');
    if (hard) rate = Math.min(rate, DEPOP.attack2k);
    // a 2K strike / hold gets an ABSOLUTE per-frame bound (30 deg at 30 fps): a long frame may not widen it past the pop bar
    var maxA = (rate * Math.PI / 180) * (hard ? Math.min(dt2, 1 / 30) : dt2);
    var CH = U.__dpChains || (U.__dpChains = dpChains(list)), angs = new Array(list.length);
    for (var i = 0; i < list.length; i++){
      var b = list[i], r = D.ref[i]; if (!r) continue;
      var d = Math.abs(r.dot(b.quaternion)); var ang = 2 * Math.acos(Math.min(1, d));
      if (ang > maxA){ _qd = _qd || new THREE.Quaternion(); _qd.copy(r).slerp(b.quaternion, maxA / ang); b.quaternion.copy(_qd); DEPOP.clamped++; ang = maxA; }
      angs[i] = ang;
    }
    // chain budget: the bones of one limb together may turn at most chainK x the per-bone cap in a frame
    var budget = R4 ? maxA * DEPOP.chainK : 1e9;
    for (var c = 0; c < CH.length; c++){ var ids = CH[c], sum = 0; for (var j = 0; j < ids.length; j++) sum += angs[ids[j]] || 0;
      if (sum > budget){ var k = budget / sum; DEPOP.chainHits++;
        for (var j2 = 0; j2 < ids.length; j2++){ var ii = ids[j2], rr = D.ref[ii]; if (!rr || !angs[ii]) continue; _qd = _qd || new THREE.Quaternion(); _qd.copy(rr).slerp(list[ii].quaternion, k); list[ii].quaternion.copy(_qd); } } }
    /* hips/root translation cap: rotation caps cannot stop a clip-lock
       hips jump (0.46m/frame attack, route11). Cap local position step. */
    if (!D.refP) D.refP = {};
    if (D.refPSeq !== _seq){ D.refPSeq = _seq; if (D.curP) D.refP = D.curP; D.curP = {}; } /* GATE5 refP = prev-row FINAL (per-call update legalised 0.14x3 hips travel/row in attack) */
    for (var _hi = 0; _hi < list.length; _hi++){ var _hb = list[_hi];
      if (_hb.name === 'J_Hips' || _hb.name === 'J_Root'){
        var _rp = D.refP[_hb.name];
        if (_rp){ var _dx = _hb.position.x - _rp.x, _dy = _hb.position.y - _rp.y, _dz = _hb.position.z - _rp.z;
          var _dd = Math.sqrt(_dx*_dx + _dy*_dy + _dz*_dz), _cap = /^(down|pinnedDown|falling)$/.test(f.state || '') ? 0.09 : 0.14; // GATE2 0.28 pinnedDown 0.184; GATE5b lying stack vs container cap
          if (_dd > _cap){ var _kk = _cap / _dd; _hb.position.set(_rp.x + _dx*_kk, _rp.y + _dy*_kk, _rp.z + _dz*_kk); DEPOP.clamped++; } }
        D.curP[_hb.name] = _hb.position.clone();
      } }
    D.cur = list.map(function(b){ return b.quaternion.clone(); }); DEPOP.frames++;
  }
  // ── v1.1 GROUND LOCK (2K bodies, while a 2K26 idle / stance / walk clip owns the body) ──────────────────
  // The ankle joints of a planted 2K body sit 0.085-0.10 m above the surface (bind + measured idle). When a clip
  // pose leaves BOTH ankles higher (a crouched walk, a fade from another clip) the body floats; the model is
  // lowered (never raised more than 3 cm) so the lower ankle sits on its rest height. Jog/run flight phases are
  // left alone. window.ANIMFIX_GROUND = false disables it.
  var GROUND = { ankle: 0.09, maxDown: 0.14, maxUp: 0.03, applied: 0 };
  function groundLock(f){
    if (window.ANIMFIX_GROUND === false || !f || !f.model || !f.model.userData.rig2k) return;
    var A = f._afx; if (!A || !A.cur || A.cur.out || A.cur.w < 0.5) { if (A) A.gOff = (A.gOff || 0) * 0.8; return; }
    var k = A.cur.kind; if (!(k === 'idle' || k === 'stance' || (k === 'loco' && A.cur.hash === CFG.walk.hash))) { A.gOff = (A.gOff || 0) * 0.8; return; }
    var m = f.model; m.updateMatrixWorld(true); var L = boneW(m, ['J_Foot_L', 'J_Ankle_L']), R = boneW(m, ['J_Foot_R', 'J_Ankle_R']); if (!L || !R) return;
    var floorY = (g('RING') && g('RING').floorY != null) ? g('RING').floorY : 0, zy = (f._smoothZoneY != null ? f._smoothZoneY : (f.zoneY || 0));
    var sc = m.scale.y || 1, want = floorY + zy + GROUND.ankle * sc, lo = Math.min(L.y, R.y);
    var off = Math.max(-GROUND.maxDown, Math.min(GROUND.maxUp, want - lo));
    A.gOff = (A.gOff || 0) + (off - (A.gOff || 0)) * 0.5; m.position.y += A.gOff; m.updateMatrixWorld(true); GROUND.applied++;
  }
  // ── v1.2 FOOT LOCK + TWO-BONE IK (2K bodies, while a 2K26 idle / stance / loco clip owns the body) ─────────
  // MEASURED (#619): planted-foot sliding 595/737 loco frames — the 2K26 walk/jog is rate-matched to ground speed
  // but a planted foot still drifts against the mat (rate quantisation, turn-to-travel, crossfades). Each foot that
  // the clip puts on the mat (ankle within 4 cm of its rest height) is LOCKED at the world point where it landed;
  // while locked, an analytic two-bone IK (hip -> knee -> ankle, bend plane kept on the clip's own knee) holds the
  // ankle there and the foot keeps its clip orientation. It releases when the clip lifts the foot (+5 cm) or the
  // clip foot runs 0.28 m past the lock, blending out over 0.12 s. window.ANIMFIX_FOOTIK = false disables it.
  var FIK = { lockUp: 0.04, release: 0.05, maxDrift: 0.28, blendOut: 0.12, locks: 0, solves: 0 };
  var _v1 = new THREE.Vector3(), _v2 = new THREE.Vector3(), _v3 = new THREE.Vector3(), _v4 = new THREE.Vector3(), _q1 = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _q3 = new THREE.Quaternion();
  function legChain(m, side){
    var U = m.userData, key = '__fik' + side; if (U[key] !== undefined) return U[key];
    var foot = null; m.traverse(function(o){ if (!foot && o.isBone && (o.name === 'J_Foot_' + side || o.name === 'J_Ankle_' + side)) foot = o; });
    var knee = foot && foot.parent; while (knee && knee.isBone && (!/Knee|Shin|Calf|LowLeg/i.test(knee.name) || /Twist|_tw|Roll/i.test(knee.name))) knee = knee.parent;
    var hip = knee && knee.parent; while (hip && hip.isBone && /Twist|_tw|Roll/i.test(hip.name)) hip = hip.parent;
    U[key] = (foot && knee && knee.isBone && hip && hip.isBone) ? { foot: foot, knee: knee, hip: hip } : null; return U[key];
  }
  function rotBoneWorld(b, dq){ b.getWorldQuaternion(_q2); _q2.premultiply(dq); b.parent.getWorldQuaternion(_q3); b.quaternion.copy(_q3.invert().multiply(_q2)); b.updateMatrixWorld(true); }
  function solve2(C, T){
    var A = C.hip.getWorldPosition(new THREE.Vector3()), B = C.knee.getWorldPosition(new THREE.Vector3()), F = C.foot.getWorldPosition(new THREE.Vector3());
    var l1 = A.distanceTo(B), l2 = B.distanceTo(F); if (l1 < 1e-4 || l2 < 1e-4) return;
    var AT = _v1.subVectors(T, A), d = Math.max(Math.abs(l1 - l2) + 1e-3, Math.min(l1 + l2 - 1e-3, AT.length())), u = AT.normalize().clone();
    var pole = _v2.subVectors(B, A); pole.sub(_v3.copy(u).multiplyScalar(pole.dot(u)));
    if (pole.lengthSq() < 1e-8) { if (!C._pole) return; pole.copy(C._pole); }
    pole.normalize();
    // GATE2 pole continuity: clip knee crossing the hip-ankle line flipped
    // the bend plane in one frame (knee 0.336m/f idle). Keep the previous
    // pole when the new one reverses; bend direction cannot teleport.
    if (C._pole) { var _pd = Math.max(-1, Math.min(1, pole.dot(C._pole)));
      var _pa = Math.acos(_pd);
      if (_pa > 0.12) { var _perp = pole.clone().addScaledVector(C._pole, -_pd); /* GATE4f pole swing 0.3rad x2 solve2/row = elbow 0.254-0.334 deliver->idle */
        if (_perp.lengthSq() > 1e-10) pole.copy(C._pole).multiplyScalar(Math.cos(0.12))
          .addScaledVector(_perp.normalize(), Math.sin(0.12)).normalize();
        else pole.copy(C._pole); } }
    C._pole = pole.clone();
    if (C._poleBias){ /* GATE4 elbow unfold: bias bend plane forward+own-side so a folded elbow rotates out from behind the pelvis instead of only the wrist translating */
      var _bv = new THREE.Vector3(C._poleBias.x, 0, C._poleBias.z);
      _bv.sub(_v3.copy(u).multiplyScalar(_bv.dot(u)));
      if (_bv.lengthSq() > 1e-8){ pole.lerp(_bv.normalize(), C._poleBias.k).normalize(); } } /* GATE5 biased pole not stored: storing bypassed the 0.12rad swing cap on the next solve2 call/row */
    var a = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
    var K = _v4.copy(A).addScaledVector(u, a).addScaledVector(pole, h);
    _q1.setFromUnitVectors(_v3.subVectors(B, A).normalize(), new THREE.Vector3().subVectors(K, A).normalize()); rotBoneWorld(C.hip, _q1);
    var B2 = C.knee.getWorldPosition(new THREE.Vector3()), F2 = C.foot.getWorldPosition(new THREE.Vector3());
    _q1.setFromUnitVectors(F2.sub(B2).normalize(), new THREE.Vector3().subVectors(T, B2).normalize()); rotBoneWorld(C.knee, _q1);
    FIK.solves++;
  }
  function footIK(f, dtIn){
    if (window.ANIMFIX_FOOTIK === false || !f || !f.model || !f.model.userData.rig2k || f.ragdoll) return;
    var A = f._afx, m = f.model, now = performance.now();
    var k = A && A.cur && !A.cur.out && A.cur.w > 0.5 ? A.cur.kind : null, ok = (k === 'idle' || k === 'stance' || k === 'loco');
    var okAtk = (f.state === 'attack' && k !== 'action' && k !== 'native'); /* GATE4d support lock when no clip owns legs; GATE4f action clip owns legs, lock fought it (knee/toe 0.285-0.303) */
    var L = A ? (A.fik || (A.fik = { L: null, R: null, t: now })) : null; if (!L) return;
    var dt = dtIn != null ? dtIn : Math.min(0.1, Math.max(0, (now - L.t) / 1000)); L.t = now;
    var floorY = (g('RING') && g('RING').floorY != null) ? g('RING').floorY : 0, zy = (f._smoothZoneY != null ? f._smoothZoneY : (f.zoneY || 0));
    var rest = floorY + zy + GROUND.ankle * (m.scale.y || 1);
    m.updateMatrixWorld(true);
    var _fy = {}, _sup = null;
    if (okAtk && !ok){ ['L', 'R'].forEach(function(sd){ var C0 = legChain(m, sd); _fy[sd] = C0 ? C0.foot.getWorldPosition(new THREE.Vector3()).y : 9; });
      _sup = L.L ? 'L' : L.R ? 'R' : (_fy.L <= _fy.R ? 'L' : 'R'); }
    ['L', 'R'].forEach(function(side){
      var C = legChain(m, side); if (!C) return; var S = L[side];
      var F = C.foot.getWorldPosition(new THREE.Vector3());
      if (!ok && !(okAtk && side === _sup)){ if (!okAtk) L[side] = null; return; }
      if (!S){ if (F.y < rest + FIK.lockUp){ L[side] = { p: F.clone(), w: 1, out: false }; FIK.locks++; } return; }
      if (!S.out && ((!okAtk && F.y > rest + FIK.release) || Math.hypot(F.x - S.p.x, F.z - S.p.z) > (okAtk && !ok ? 0.12 : FIK.maxDrift))) S.out = true; /* GATE4d no y-release in attack; GATE4e attack drift release 0.12 (lock pull-back + clip motion knee 0.291) */
      if (S.out){ S.w -= dt / FIK.blendOut; if (S.w <= 0){ L[side] = null; return; } }
      C.foot.getWorldQuaternion(_q3); var fq = _q3.clone();
      var T = new THREE.Vector3(F.x + (S.p.x - F.x) * S.w, Math.max(F.y + (S.p.y - F.y) * S.w, rest - 0.01), F.z + (S.p.z - F.z) * S.w);
      var _td = T.distanceTo(F), _tcap = (okAtk && !ok) ? 0.05 : 0.07; /* GATE5c knee walk pinWalk 0.291 clip+lock stack */ if (_td > _tcap) T.sub(F).multiplyScalar(_tcap / _td).add(F); /* GATE4b ankle cap; GATE4e attack cap 0.05 */
      solve2(C, T);
      C.foot.parent.getWorldQuaternion(_q2); C.foot.quaternion.copy(_q2.invert().multiply(fq)); C.foot.updateMatrixWorld(true);
    });
  }
  // ── v1.2 ANTI-SINK (every body; the Viper "collapse while idle") ─────────────────────────────────────────
  // MEASURED (#619 after-run + probe_viper2): Viper's model y fell from 0.83 to 0.20-0.35 m for 10-25 frames at a
  // time while his state read idle/attack, feet 0.3-0.5 m UNDER the mat. Writer: updateFighterModel's CLIP AUTHORITY
  // term (`_modelY += root.y - (floorY + 0.9)` while a studio clip drives the rig): a clip whose pelvis sits low lowers
  // the whole mesh, but the Mixamo legs do not fold by the same amount, so the body sinks into the ring. In any
  // non-fall state the mesh is now lifted so its lowest foot is back on its own measured standing height (learned
  // from the first calm frames of that body); crouching clips still crouch, they just cannot go through the mat.
  // window.ANIMFIX_ANTISINK = false disables it.
  var SINK = { tol: 0.05, lifted: 0, maxLift: 0 };
  var FALLS = { falling: 1, down: 1, getup: 1, dive: 1, pinnedDown: 1, ropepinned: 1, knockout: 1, submitted: 1, grabbed: 1, deliver: 1, apron: 1, ringOut: 1, ringIn: 1, vault: 1, climb: 1, midrope: 1, ropeclimb: 1, turnbuckleClimb: 1, perch: 1, ropeperch: 1 }; // GATE-CLEAR: midrope missing -> antiSink teleported container +0.27m at entry
  function feetMinY(m){
    var U = m.userData, L = U.__sinkFeet; if (!L){ L = []; m.traverse(function(o){ if (o.isBone && /(^J_(Foot|Toe)_[LR]$)|((^|mixamorig.*)(LeftFoot|RightFoot|LeftToeBase|RightToeBase)$)|(^(foot|toe)[._]?[lr]$)/i.test(o.name)) L.push(o); }); U.__sinkFeet = L; }
    if (!L.length) return null; var v = new THREE.Vector3(), mn = 1e9; for (var i = 0; i < L.length; i++){ L[i].getWorldPosition(v); if (v.y < mn) mn = v.y; } return mn;
  }
  function antiSink(f){
    if (window.ANIMFIX_ANTISINK === false || !f || !f.model || f.ragdoll || FALLS[f.state]) return;
    var m = f.model, U = m.userData; m.updateMatrixWorld(true); var lo = feetMinY(m); if (lo == null) return;
    var floorY = (g('RING') && g('RING').floorY != null) ? g('RING').floorY : 0, zy = (f._smoothZoneY != null ? f._smoothZoneY : (f.zoneY || 0)), rel = lo - floorY - zy;
    var clipOn = !!(f._clipDriveAt && (performance.now() - f._clipDriveAt) < 120);
    if (!clipOn && (f.state === 'idle' || f.state === 'walk')){ var B = U.__sinkB || (U.__sinkB = []); if (B.length < 40){ B.push(rel); if (B.length === 40){ var sb = B.slice().sort(function(a, b){ return a - b; }); U.__sinkBase = sb[20]; } } }
    var base = U.__sinkBase != null ? U.__sinkBase : (U.rig2k ? 0.02 : -0.01);
    if (rel < base - SINK.tol){ var up = Math.min(0.9, base - rel); m.position.y += up; m.updateMatrixWorld(true); SINK.lifted++; if (up > SINK.maxLift) SINK.maxLift = +up.toFixed(3); }
  }
  // ── v1.7.4 SOLE/TOE GROUNDING (2K bodies, final pass after foot IK) ───────────────────────────────────
  // MEASURED (referee-clean proof 414f): the only gate fails were toe bones sustained under the mat —
  // BANNON J_Toe_R -0.070 (min -0.096) in grab/deliver, VIPER J_Toe_L -0.047 — states every existing
  // grounding pass excludes (engine ground-contact: grab/grabbed/deliver/down/getup; groundLock:
  // idle/stance/walk only; antiSink: FALLS incl. grabbed/deliver; footIK: idle/stance/loco, ankle
  // target only, toe pitch unguarded). 2K foot planting: the placement root carries a bounded sole
  // offset. Supported states lift the container by the toe deficit, capped 0.12 m, fast attack /
  // eased release (no float, no pop: the lift is at most the penetration it removes). Lying states
  // must not float the whole body, so the ankle is IK-raised instead, capped 0.10 m, foot orientation
  // kept. Airborne/climb states are untouched. window.ANIMFIX_SOLE = false disables it.
  var SOLE = { maxLift: 0.25, maxIk: 0.18, lifted: 0, ikRaised: 0, peak: 0 }; // GATE2 maxIk 0.12 left toe -0.064 pinnedDown /* maxIk 0.12 covers measured receiver toe -0.107 */ /* 0.25: down->stumble transition toe deficit measured 0.23 (run5 f212) */
  var SOLE_AIR = { falling: 1, dive: 1, vault: 1, midrope: 1, turnbuckleClimb: 1, perch: 1, ropeperch: 1, apron: 1, ringOut: 1, ringIn: 1 }; // GATE2 climb/ropeclimb removed: toe -0.096 through mat at climb entry; lying-IK path lifts toe only
  var SOLE_LYING = { down: 1, pinnedDown: 1, knockout: 1, submitted: 1, ropepinned: 1 };
  var SOLE_IK = { grabbed: 1, deliver: 1, pinCover: 1 }; /* GATE5d pinCover toe -0.183: ankle raise, container lift fought containerCap */ /* carried receiver: ankle-IK raise owns toe contact; container lift would break grip alignment */
  function soleGround(f, residualOnly){
    if (window.ANIMFIX_SOLE === false || !f || !f.model || !f.model.userData.rig2k || SOLE_AIR[f.state]) return;
    if (f.ragdoll && !SOLE_LYING[f.state] && !SOLE_IK[f.state] && f.state !== 'getup' && f.state !== 'stumble' && f.state !== 'hurt' && f.state !== 'flinch') return; /* ragdoll flag persists while down AND through the down->stumble flicker (run4 toe -0.125, run13 toe -0.28): grounding still owns mat contact in supported react states; falling stays airborne-excluded */
    var m = f.model, A = f._afx || (f._afx = { cur: null, prev: null });
    m.updateMatrixWorld(true);
    var floorY = (g('RING') && g('RING').floorY != null) ? g('RING').floorY : 0;
    var surf = floorY + (f._smoothZoneY != null ? f._smoothZoneY : (f.zoneY || 0));
    var U = m.userData, L = U.__sinkFeet;
    if (!L){ L = []; m.traverse(function(o){ if (o.isBone && /(^J_(Foot|Toe)_[LR]$)/i.test(o.name)) L.push(o); }); U.__sinkFeet = L; }
    if (!L.length) return;
    var v = new THREE.Vector3(), lo = 1e9, loSide = { L: 1e9, R: 1e9 };
    for (var i = 0; i < L.length; i++){ L[i].getWorldPosition(v); if (v.y < lo) lo = v.y;
      var sd = /_L$/.test(L[i].name) ? 'L' : 'R'; if (v.y < loSide[sd]) loSide[sd] = v.y; }
    if (residualOnly){ /* GATE3 final toe guarantee after depop: container lift by remaining penetration only */
      var resid0 = surf + 0.002 - lo;
      if (resid0 > 0.001 && !SOLE_AIR[f.state]){ var lift0 = Math.min(SOLE_LYING[f.state] ? 0.05 : 0.08, resid0); /* GATE5h */ /* GATE5e toe pinCover/getup deficit 0.073 > cap 0.05 */ /* GATE5c lying residual stack */ /* GATE4f residual lift 0.20 teleported container (getup grip delta 0.200 all joints) */
        m.position.y += lift0; m.updateMatrixWorld(true); SOLE.lifted++; }
      return; }
    if (SOLE_LYING[f.state] || SOLE_IK[f.state]){
      A.soleOff = 0;
      /* Transition deficit (frozen carry pose -> lying clip) can reach
         0.44 m as the leg interpolates through the mat (run3 f656-660):
         ankle IK alone (cap 0.10) cannot hold it. Lift the container by
         the excess, capped 0.40 — the body lands on its feet and settles
         as the pose arrives; at full lying pose the deficit is ~0. */
      var deficit0 = surf + 0.002 - lo;
      if (SOLE_LYING[f.state] && deficit0 > SOLE.maxIk){ var lift0 = Math.min(0.24, deficit0 - SOLE.maxIk); /* GATE5c/h containerCap bounds step; 0.12 left toe -0.157 sustained */
        m.position.y += lift0; m.updateMatrixWorld(true); SOLE.lifted++;
        if (lift0 > SOLE.peak) SOLE.peak = +lift0.toFixed(3); }
      ['L', 'R'].forEach(function(side){
        var deficit = surf + 0.002 - loSide[side]; if (!(deficit > 0.001)) return;
        var C = legChain(m, side); if (!C) return;
        var F = C.foot.getWorldPosition(new THREE.Vector3());
        C.foot.getWorldQuaternion(_q3); var fq = _q3.clone();
        solve2(C, new THREE.Vector3(F.x, F.y + Math.min(SOLE.maxIk, deficit), F.z));
        C.foot.parent.getWorldQuaternion(_q2); C.foot.quaternion.copy(_q2.invert().multiply(fq)); C.foot.updateMatrixWorld(true);
        SOLE.ikRaised++;
      });
      /* GATE3 residual: ankle IK cannot reach when the leg is near-straight
         (down entry, hips descending onto an extended leg: toe -0.104 for
         4f despite deficit < maxIk). Re-measure and lift the container by
         the remaining penetration only — body settles as the pose arrives. */
      m.updateMatrixWorld(true); var lo2 = 1e9;
      for (var i2 = 0; i2 < L.length; i2++){ L[i2].getWorldPosition(v); if (v.y < lo2) lo2 = v.y; }
      var resid = surf + 0.002 - lo2;
      if (resid > 0.001){ var liftR = Math.min(SOLE_LYING[f.state] ? 0.20 : 0.08, resid);
        m.position.y += liftR; m.updateMatrixWorld(true); SOLE.lifted++;
        if (liftR > SOLE.peak) SOLE.peak = +liftR.toFixed(3); }
      return;
    }
    var want = Math.max(0, Math.min(SOLE.maxLift, surf + 0.002 - lo));
    /* Settle DOWN (owner 2026-12-18 float): standing idle/ropelean with
       both toes well above the mat is floating (measured BANNON toe
       0.087 idle vs VIPER 0.002 — container sole lift + yBase stack).
       Bounded settle to toe ~0.01, eased below; walk gait untouched. */
    if ((f.state === 'idle' || f.state === 'ropelean') && lo > surf + 0.045)
      want = Math.max(-0.055, surf + 0.010 - lo);
    var cur = A.soleOff || 0, dt = f._afxDt || 1 / 30;
    // INSTANT attack: lift only removes penetration that appeared this
    // frame (toe ends surf+0.002, no float). Capping attack at 0.9m/s
    // left toes -0.08..-0.107 for ~7 frames (gate fails at 2). Release
    // stays eased at 0.9 m/s so the body never drops/pop-floats.
    cur = want >= cur ? want : Math.max(want, cur - 0.9 * dt);
    A.soleOff = cur;
    if (Math.abs(cur) > 0.0005){ m.position.y += cur; m.updateMatrixWorld(true); SOLE.lifted++; if (cur > SOLE.peak) SOLE.peak = +cur.toFixed(3); }
  }
  // ── LIMB-BEHIND GUARD (owner 2026-12-18: arms folding behind back / X,
  // legs floating, IK not targeting the animation path) ─────────────────
  // Outside grapple source poses (idle/walk/attack/ropelean/react), a
  // wrist >0.20m or elbow >0.16m behind the chest plane is pulled
  // forward to the limit plane with the same analytic two-bone IK as
  // foot planting (pole = the clip's own elbow, wrist orientation kept,
  // correction capped 0.18m/frame). Grapple/grabbed/deliver/down/getup
  // source poses are untouched — authored cross/behind there is the move.
  // Universal rig2k; window.ANIMFIX_LIMBGUARD = false disables.
  var LIMB = { corrected: 0, peak: 0 };
  var LIMB_STATES = { idle:1, walk:1, run:1, attack:1, ropelean:1, flinch:1, stumble:1, block:1, guard:1, hurt:1, climb:1, midrope:1, perch:1, taunt:1 }; // GATE4f taunt cross/behind; GATE3 climb/midrope/perch: arm-cross measured midrope wristLat -0.22/-0.23 sustained
  function armChain(m, side){
    var U = m.userData, key = '__arm' + side; if (U[key] !== undefined) return U[key];
    var wrist = null, elbow = null, shoulder = null, chest = null, hips = null;
    m.traverse(function(o){ if (!o.isBone) return;
      if (o.name === 'J_Wrist_' + side) wrist = o;
      else if (o.name === 'J_Elbow_' + side) elbow = o;
      else if (o.name === 'J_Shoulder_' + side) shoulder = o;
      else if (o.name === 'J_Chest') chest = o;
      else if (o.name === 'J_Hips') hips = o; });
    U[key] = (wrist && elbow && shoulder && chest) ?
      { hip: shoulder, knee: elbow, foot: wrist, chest: chest, hips: hips } : null;
    return U[key];
  }
  var CONT_AIR = { falling:1, dive:1, vault:1, climb:1, midrope:1, perch:1, ropeclimb:1, turnbuckleClimb:1, ropeperch:1 };
  function containerCap(f){ /* GATE3: engine container placement snaps (falling->down hips x 0.18/row); cap final container step, converges next row */
    var _airExit = f && f._contAir && !CONT_AIR[f.state]; if (f) f._contAir = !!CONT_AIR[f.state];
    if (f && f._contState && f._contState !== f.state && !/^(idle|walk|run|running|ropelean|block|guard)$/.test(f._contState)) f._contEntry = 8; if (f) f._contState = f.state;
    var _entry = f && (f._contEntry || 0) > 0; if (_entry) f._contEntry--; /* GATE5d hips idle pinWalk 0.511: cap 8 entry rows (converge 0.11/row), sustained loco exempt */
    if (!f || !f.model || f.ragdoll || CONT_AIR[f.state] || (!_airExit && !_entry && /^(idle|walk|run|ropelean|block|guard)$/.test(f.state || ''))) { if (f && f.model) f._contPrev = { x: f.model.position.x, y: f.model.position.y, z: f.model.position.z }; return; } /* GATE3 loco/idle placement exempt (cap made feet slide p90 1.81); GATE4c prev tracked through exempt states; GATE5 attack capped (0.11/row=6.6m/s, step-in untouched, exit pop capped) + vault/dive air-exit row capped into idle (whole exit step landed one row) */
    var m = f.model, prev = f._contPrev;
    if (prev){ var dx = m.position.x - prev.x, dy = m.position.y - prev.y, dz = m.position.z - prev.z;
      var d = Math.hypot(dx, dy, dz), cap = /^(down|pinnedDown)$/.test(f.state || '') ? 0.10 : 0.11; /* GATE5h toe convergence vs hips stack */ /* GATE5b container+local hips stack 0.191 down entry */
      if (d > cap){ var k = cap / d; m.position.set(prev.x + dx * k, prev.y + dy * k, prev.z + dz * k); m.updateMatrixWorld(true); } }
    f._contPrev = { x: m.position.x, y: m.position.y, z: m.position.z };
  }
  function rootCap(f){ /* GATE3: pinned/down root dragged 0.185/row by pin alignment; cap logic-root step in lying states (falling exempt: throw travel) */
    if (!f) return;
    if (!/^(down|pinnedDown|getup|knockout|submitted|stagger|stumble|falling|dive|vault)$/.test(f.state || '')){ f._rootPrev = { x: f.x, z: f.z }; return; } /* GATE4c prev through exempt states; GATE5 falling/dive/vault capped (recover route root teleport 3.03m one row, hips 1.05m) */
    var prev = f._rootPrev;
    if (prev){ var dx = f.x - prev.x, dz = f.z - prev.z, d = Math.hypot(dx, dz), cap = /^(falling|dive|vault)$/.test(f.state || '') ? 0.10 : 0.10; /* GATE5b 0.12 sat at root-jump warn; 0.10/row=6m/s throw preserved */
      if (d > cap){ var k = cap / d; f.x = prev.x + dx * k; f.z = prev.z + dz * k; } }
    f._rootPrev = { x: f.x, z: f.z };
  }
  function limbGuard(f){
    if (window.ANIMFIX_LIMBGUARD === false || !f || !f.model || !f.model.userData.rig2k) return;
    if (!LIMB_STATES[f.state]) return;
    /* grappling/ragdoll flags persist into stumble/flinch react (measured
       VIPER stumble 237f wrist -0.282 frozen behind); react states still
       get the guard, true grapple states are excluded by LIMB_STATES. */
    if (f.ragdoll && f.state !== 'stumble' && f.state !== 'flinch' && f.state !== 'idle' && f.state !== 'walk' && f.state !== 'run') return; // ragdoll flag persists into idle/loco react; guard must still run there
    var m = f.model; m.updateMatrixWorld(true);
    var CL = armChain(m, 'L'), CR = armChain(m, 'R'); if (!CL || !CR) return;
    var sl = CL.hip.getWorldPosition(new THREE.Vector3());
    var sr = CR.hip.getWorldPosition(new THREE.Vector3());
    var ch = CL.chest.getWorldPosition(new THREE.Vector3());
    var lx = sl.x - sr.x, lz = sl.z - sr.z, ln = Math.hypot(lx, lz) || 1; lx /= ln; lz /= ln;
    var fx = lz, fz = -lx;
    if (fx * Math.cos(f.facing || 0) - fz * Math.sin(f.facing || 0) < 0){ fx = -fx; fz = -fz; } /* engine forward=(cos,-sin); (sin,cos)=right vector made this test degenerate/backwards (2026-12-19) */
    var fc = function(q){ return (q.x - ch.x) * fx + (q.z - ch.z) * fz; };
    var lc = function(q){ return (q.x - ch.x) * lx + (q.z - ch.z) * lz; };
    /* HANDCUFF safety (2026-12-18): root fix is source-exact hierarchy
       (RIG_2K_TNORM at bind); this guard is the net for any remaining
       writer (aim fade, react) that cuffs BOTH wrists behind centre:
       pull each to just forward of the chest plane. Grapple states are
       excluded by LIMB_STATES, authored holds untouched. */
    var _wL = CL.foot.getWorldPosition(new THREE.Vector3());
    var _wR = CR.foot.getWorldPosition(new THREE.Vector3());
    var _centre = (lc(_wL) < 0.02 && lc(_wR) > -0.02) ||
       (_wL.distanceTo(_wR) < 0.25 && Math.abs(lc(_wL)) < 0.15 && Math.abs(lc(_wR)) < 0.15);
    var _cuff = fc(_wL) < -0.02 && fc(_wR) < -0.02 &&
      _wL.y < ch.y - 0.15 && _wR.y < ch.y - 0.15 && _centre;
    /* GATE-CLEAR: pelvis-plane centre/deep cuff, same definition as gate.
       Hunch moves chest plane behind hips, hiding a centre cuff from the
       chest test; wide shallow run arm-swing is NOT cuff (centre/deep
       condition) and must not be re-posed. */
    var _hp = CL.hips ? CL.hips.getWorldPosition(new THREE.Vector3()) : ch;
    var fp = function(q){ return (q.x - _hp.x) * fx + (q.z - _hp.z) * fz; };
    var _cuffP = fp(_wL) < -0.04 && fp(_wR) < -0.04 &&
      _wL.y < ch.y - 0.15 && _wR.y < ch.y - 0.15 &&
      (_centre || (fp(_wL) < -0.16 && fp(_wR) < -0.16));
    [['L', CL], ['R', CR]].forEach(function(pair){
      var C = pair[1];
      var W = C.foot.getWorldPosition(new THREE.Vector3());
      var E = C.knee.getWorldPosition(new THREE.Vector3());
      var fw = fc(W), fe = fc(E);
      /* GATE3 lateral centreline: a wrist crossed past the chest centreline
         to the opposite side (idle loco-clip wristLat -0.11 VIPER 62f,
         post-deliver idle -0.27 BANNON, midrope -0.22/-0.23) is pulled back
         to its own side (target -0.02 L / +0.02 R, inside cleanliness
         -0.08/+0.08 and gate crossPastCentre 0.05). Attack excluded:
         a cross punch is authored. Full correction, guard runs after
         depop: previous final was already corrected, so frame-to-frame
         wrist motion stays the writer's own. */
      var lat = lc(W), latPush = 0;
      if (f.state !== 'attack'){
        if (pair[0] === 'L' && lat < 0) latPush = 0.04 - lat;
        else if (pair[0] === 'R' && lat > 0) latPush = -0.04 - lat; /* GATE3 own-side margin: depop lag left idle cross 15f vs -0.02 target */
        var _gCap = Math.min(0.30, 0.10 + 0.10 * (f._gAge || 0)); latPush = Math.max(-_gCap, Math.min(_gCap, latPush)); // GATE3 ramp: full correction on first frame of a state teleported wrist 0.30-0.52 at getup/pinnedDown->idle
      }
      var fpe = fp(E); /* GATE4 gate elbow-behind is pelvis-plane fp<-0.14; chest-plane fe hid it when hunched */
      var _sh0 = C.hip.getWorldPosition(new THREE.Vector3());
      var _v1 = _sh0.clone().sub(E).normalize(), _v2 = W.clone().sub(E).normalize();
      var _fold = Math.acos(Math.max(-1, Math.min(1, _v1.dot(_v2)))); /* GATE5f elbow-fold walk 9deg sustained: fold trigger */
      if (!_cuff && !_cuffP && fw >= -0.20 && fe >= -0.16 && fpe >= -0.12 && !latPush && _fold >= 0.50 &&
          !((f.state === 'idle' || f.state === 'block' || f.state === 'guard') && fp(W) < -0.02)){ C._lgAge = 0; return; } /* GATE5 stale maxed age survived quiet spells; next trigger started at full cap/k (idle elbow pinWalk 0.292) */
      var _idleLike = (f.state === 'idle' || f.state === 'block' || f.state === 'guard');
      var push = Math.min(Math.min(fp(W) < -0.25 ? 0.50 : 0.30, 0.10 + 0.15 * (f._gAge || 0)), Math.max( /* GATE3 deep-behind idle (getup clip inherited, fp -0.43) needs full push; depop bounds wrist step */-0.18 - fw, -0.14 - fe, _cuff ? 0.02 - fw : 0, _cuffP ? -0.02 - fp(W) : 0, _idleLike ? 0.04 - fp(W) : 0, fpe < -0.12 ? -0.08 - fpe : 0, 0)); // GATE3 full push after depop (prev final corrected; capped push left hand-behind sustained vs a writer re-posing each frame); GATE4 elbow pelvis target -0.08 (gate -0.14)
      if (!(push > 0.005) && !latPush && fpe >= -0.12 && _fold >= 0.50){ C._lgAge = 0; return; } /* GATE5f fold-only correction proceeds */
      if (C._lgSeq !== (f._rowSeq || 0)){ C._lgSeq = f._rowSeq || 0; C._lgAge = (C._lgAge || 0) + 1; } /* GATE4b consecutive-correction age; GATE5 once per ROW (guard runs animfix+grip, age grew 2x designed) */
      var _cm = Math.hypot(push, latPush), _ccap = Math.min(0.12, 0.04 + 0.02 * C._lgAge); /* GATE5e elbow idle 0.321 mid-joint exceeds wrist cap */ if (_cm > _ccap){ push *= _ccap / _cm; latPush *= _ccap / _cm; } /* GATE4b combined cap; GATE4c ramped by correction age (first-row 0.279 elbow vs loco clip) */
      C.foot.getWorldQuaternion(_q3); var wq = _q3.clone();
      if (fpe < -0.12 || _cuff || _cuffP) C._poleBias = { x: fx + (pair[0] === 'L' ? lx : -lx) * 0.5, z: fz + (pair[0] === 'L' ? lz : -lz) * 0.5, k: Math.min(0.18, 0.05 + 0.03 * C._lgAge) /* GATE5e pole bias elbow stack */ }; /* GATE4 unfold elbow forward+own-side; GATE4b k capped/ramped by correction age */
      var _tgt = new THREE.Vector3(W.x + fx * push + lx * latPush, W.y, W.z + fz * push + lz * latPush);
      var _sh = C.hip.getWorldPosition(new THREE.Vector3()), _sd = _tgt.distanceTo(_sh);
      var _mr = _fold < 0.50 ? 0.36 : 0.30; if (_sd < _mr && _sd > 1e-6) _tgt.sub(_sh).multiplyScalar(_mr / _sd).add(_sh); /* GATE4h min reach; GATE5f fold unfold reach */
      var _td2 = _tgt.distanceTo(W); if (_td2 > 0.16) _tgt.sub(W).multiplyScalar(0.16 / _td2).add(W); /* GATE5g wrist idle 0.312 target jump */
      solve2(C, _tgt);
      C._poleBias = null;
      C.foot.parent.getWorldQuaternion(_q2);
      C.foot.quaternion.copy(_q2.invert().multiply(wq));
      C.foot.updateMatrixWorld(true);
      LIMB.corrected++; var _pk = Math.max(push, Math.abs(latPush)); if (_pk > LIMB.peak) LIMB.peak = +_pk.toFixed(3);
    });
  }

  // ── AXIAL-ROLL CLAMP + SPINE CAP (GATE-CLEAR 2026-12-19) ─────────────
  // Aim writer aims segment direction only; roll comes from parallel-
  // transport up (stale after clip ownership, geometric-phase drift), so
  // prox->dist relative axial roll was unconstrained: thigh 39-126deg,
  // upperarm 46-82, forearm 88-113 in grab/grabbed/deliver/attack (gate
  // caps 35/80/35 sustained, source FK axial 0 / pronation <=69). Clamp
  // exactly the gate metric (bind-relative, prox-frame axis) by rotating
  // the dist bone in world about the segment axis by the excess — dist
  // joint stays fixed, only its child moves. Caps inside gate margin.
  var AXIAL = { clamped: 0, peak: 0, spine: 0 };
  var _axCache = {};
  function _axBindWorld(m, bone){
    var M = null;
    try { m.traverse(function(o){ if (M || !o.isSkinnedMesh || !o.skeleton) return;
      var i = o.skeleton.bones.indexOf(bone);
      if (i >= 0 && o.skeleton.boneInverses[i]) M = o.skeleton.boneInverses[i].clone().invert(); }); } catch (e) {}
    return M;
  }
  function _axBindRelInv(m, prox, dist){
    var key = prox.uuid + '>' + dist.uuid;
    if (_axCache[key] !== undefined) return _axCache[key];
    var out = null;
    try {
      var Mp = _axBindWorld(m, prox), Md = _axBindWorld(m, dist);
      if (Mp && Md){ var q = new THREE.Quaternion();
        Mp.invert().multiply(Md).decompose(new THREE.Vector3(), q, new THREE.Vector3());
        out = q.invert(); }
    } catch (e) {}
    _axCache[key] = out; return out; // null = fail-closed, no clamp (as gate)
  }
  function axialPair(m, prox, dist, capDeg){
    if (!m || !prox || !dist || window.ANIMFIX_AXIAL === false) return;
    var bri = _axBindRelInv(m, prox, dist); if (!bri) return;
    prox.updateWorldMatrix(true, false); dist.updateWorldMatrix(true, false);
    var qP = prox.getWorldQuaternion(new THREE.Quaternion());
    var qD = dist.getWorldQuaternion(new THREE.Quaternion());
    var pP = prox.getWorldPosition(new THREE.Vector3());
    var pD = dist.getWorldPosition(new THREE.Vector3());
    var axW = pD.sub(pP); if (axW.lengthSq() < 1e-10) return; axW.normalize();
    var ax = axW.clone().applyQuaternion(qP.clone().invert()).normalize();
    var qRel = qP.clone().invert().multiply(qD).multiply(bri);
    var d = qRel.x * ax.x + qRel.y * ax.y + qRel.z * ax.z;
    var ang = 2 * Math.atan2(d, qRel.w);
    while (ang > Math.PI) ang -= 2 * Math.PI;
    while (ang < -Math.PI) ang += 2 * Math.PI;
    var cap = capDeg * Math.PI / 180;
    if (Math.abs(ang) <= cap) return;
    var excess = ang - Math.sign(ang) * cap;
    var _axCap = Math.min(1.2, 0.18 + 0.18 * ((window.__gAgeF && window.__gAgeF._gAge) || 0)); excess = Math.max(-_axCap, Math.min(_axCap, excess)); // GATE3 full excess ramped; GATE4d first-row 0.35rad stacked with spine+guard = elbow 0.299 deliver->idle
    var rot = new THREE.Quaternion().setFromAxisAngle(axW, -excess);
    var qNewW = rot.multiply(qD);
    var qPar = dist.parent ? dist.parent.getWorldQuaternion(new THREE.Quaternion()) : new THREE.Quaternion();
    dist.quaternion.copy(qPar.invert().multiply(qNewW));
    dist.updateMatrixWorld(true);
    AXIAL.clamped++; var pk = Math.abs(ang) * 180 / Math.PI;
    if (pk > AXIAL.peak) AXIAL.peak = +pk.toFixed(1);
  }
  var AXIAL_PAIRS = [
    ['J_Shoulder_L','J_Elbow_L',28],['J_Shoulder_R','J_Elbow_R',28],
    ['J_Elbow_L','J_Wrist_L',72],['J_Elbow_R','J_Wrist_R',72],
    ['J_Leg_L','J_Knee_L',28],['J_Leg_R','J_Knee_R',28]];
  function axialClamp(f){
    if (!f || !f.model || !f.model.userData.rig2k || !window.__boneOf) return;
    window.__gAgeF = f;
    // clip-owned source poses are already inside caps; clamp is for the
    // aim/grip writers. Skip down/getup/falling (ragdoll-ish source).
    /* GATE3 getup included: candy forearm 86deg sustained in getup, inherited by idle */
    var m = f.model;
    for (var i = 0; i < AXIAL_PAIRS.length; i++){
      var P = AXIAL_PAIRS[i];
      axialPair(m, window.__boneOf(m, P[0]), window.__boneOf(m, P[1]), P[2]);
    }
  }
  window.BANNON_AXIAL_PAIR = axialPair;
  window.BANNON_AXIAL_CLAMP = axialClamp;
  window.BANNON_SPINE_CAP = spineCap;
  window.BANNON_DEPOP = depop;
  window.BANNON_LIMB_GUARD = limbGuard; /* GATE4 final-writer re-run after last depop (grip wrapper) */
  window.BANNON_FOOT_IK = footIK; /* GATE4 foot lock must be final leg writer, not depop/axial after it */
  window.BANNON_SOLE_GROUND = soleGround; /* GATE4e residual toe guarantee after final footIK */
  window.BANNON_CONTAINER_CAP = containerCap; /* GATE5c grip wrapper sole residual was uncapped final container channel */
  window.BANNON_DEPOP_FINAL = function(f){ try { var U = f.model.userData, D = U.__dp, list = U.__dpBones;
    if (D && list) D.cur = list.map(function(b){ return b.quaternion.clone(); }); } catch (e) {} }; /* GATE4g corrections persist in depop ref */
  // SPINE CAP: shoulder-line vs leg-line about spine axis (gate metric,
  // cap 55 sustained; measured 71 attack aim-owned, 92 idle post-throw
  // fromBase blend). Rotate J_Chest in world by excess over 48deg.
  // Grapple/climb/aerial/down excluded — authored twist there is the move.
  var SPINE_STATES = { idle:1, walk:1, run:1, attack:1, ropelean:1, flinch:1, stumble:1, block:1, guard:1, hurt:1, climb:1, midrope:1, perch:1, grab:1, grabbed:1, deliver:1, getup:1, taunt:1 }; // GATE4e taunt spine 115 sustained; GATE3 getup: torso twist converged before idle inherits getup clip // GATE2 grapple included cap 60: deliver twist 140deg inherited by idle
  function spineCap(f){
    if (!f || !f.model || !f.model.userData.rig2k || !window.__boneOf) return;
    if (!SPINE_STATES[f.state] || window.ANIMFIX_SPINECAP === false) return;
    var m = f.model, B = function(n){ return window.__boneOf(m, n); };
    var chest = B('J_Chest'), hips = B('J_Hips'), sl = B('J_Shoulder_L'), sr = B('J_Shoulder_R'),
        ll = B('J_Leg_L'), lr = B('J_Leg_R');
    if (!chest || !hips || !sl || !sr || !ll || !lr) return;
    m.updateMatrixWorld(true);
    var P = function(b){ return b.getWorldPosition(new THREE.Vector3()); };
    var ch = P(chest), hp = P(hips);
    var u = ch.sub(hp); if (u.lengthSq() < 1e-10) return; u.normalize();
    var perp = function(v){ var d = v.dot(u); var p = v.addScaledVector(u, -d);
      return p.lengthSq() < 1e-10 ? null : p.normalize(); };
    var a = perp(P(sl).sub(P(sr))), b = perp(P(ll).sub(P(lr)));
    if (!a || !b) return;
    var cr = new THREE.Vector3().crossVectors(a, b);
    var tw = Math.atan2(cr.dot(u), a.dot(b));
    var cap = ((f.state === 'idle' || f.state === 'block' || f.state === 'guard') ? 25
      : (f.state === 'grab' || f.state === 'grabbed' || f.state === 'deliver' || f.state === 'getup') ? 45
      : (f.state === 'climb' || f.state === 'midrope' || f.state === 'perch') ? 40
      : (f.state === 'walk' || f.state === 'run') ? 35 : 48) * Math.PI / 180; // GATE3 walk/idle caps lowered: depop lag left walk twist 84 sustained vs 48 cap
    if (Math.abs(tw) <= cap) return;
    var excess = tw - Math.sign(tw) * cap;
    var _spCap = Math.min(1.6, 0.18 + 0.18 * (f._gAge || 0)); excess = Math.max(-_spCap, Math.min(_spCap, excess)); // GATE3 full excess ramped; GATE4d first-row stack (see axial)
    var qC = chest.getWorldQuaternion(new THREE.Quaternion());
    var rot = new THREE.Quaternion().setFromAxisAngle(u, excess); // sign measured: -excess drove 71deg to 143deg
    var qNewW = rot.multiply(qC);
    var qPar = chest.parent ? chest.parent.getWorldQuaternion(new THREE.Quaternion()) : new THREE.Quaternion();
    chest.quaternion.copy(qPar.invert().multiply(qNewW));
    chest.updateMatrixWorld(true);
    AXIAL.spine++;
  }
  // ── v1.3 VIPER CROUCH ROOT CAUSE: pelvis-relative studio clips ─────────────────────────────────────────
  // MEASURED (#621 after-run): all 178 "Viper model y < 0.5 m while standing" frames are state idle with a studio clip
  // driving (cd=true) and P2's AI frozen, i.e. BANNON_STATECLIP's IDLE layer. It equips a clip per fighter by name hash:
  // VIPER -> GEN_IDLE_STANCE. Every GEN_* capture (IDLE_STANCE, GUARD_HIGH, WALK_FWD, RUN_FWD) stores its joints
  // RELATIVE TO THE PELVIS: pelvis y = 0.000 on every key, feet at -1.10 to -1.15 m (BOX_IDLE, a world-space capture:
  // pelvis 0.94, feet -0.02). studioApplyClipPose writes those joints straight into f.J, so the engine's CLIP AUTHORITY
  // term (updateFighterModel: _modelY += root.y - (floorY + 0.9)) dropped the mesh ~0.9 m and the legs were posed
  // through the floor. Such clips are now rebased ONCE into the engine's world-joint convention (pelvis at the standing
  // height, the clip's own lowest foot on the mat, uniformly scaled to the standing leg length) before they are applied.
  // window.ANIMFIX_CLIPREBASE = false disables it (window.ANIMFIX_R4 = false turns off every v1.3 change at once).
  var REBASE = { pelvis: 0.92, rebased: 0, applied: 0, names: {} }, _rb = (typeof WeakMap !== 'undefined') ? new WeakMap() : null;
  function rebaseClip(clip){
    if (!clip || !clip.keys || !clip.keys.length || !_rb) return clip; var memo = _rb.get(clip); if (memo) return memo;
    var rel = true, minFt = 0;
    for (var i = 0; i < clip.keys.length; i++){ var P = clip.keys[i] && clip.keys[i].pose; if (!P || !P.pelvis){ rel = false; break; }
      if (Math.abs(P.pelvis[1]) > 0.02) { rel = false; break; }
      for (var j in P){ if (/^(ft|ank)[LR]$/.test(j) && P[j][1] < minFt) minFt = P[j][1]; } }
    if (!rel || minFt > -0.6){ _rb.set(clip, clip); return clip; }
    var k = REBASE.pelvis / -minFt, out = {}; for (var a in clip) out[a] = clip[a];
    out.keys = clip.keys.map(function(K){ var o = {}; for (var b in K) o[b] = K[b]; var np = {};
      for (var jn in K.pose){ var v = K.pose[jn]; np[jn] = [v[0] * k, v[1] * k + REBASE.pelvis, v[2] * k]; } o.pose = np; return o; });
    out.__rebased = +k.toFixed(3); REBASE.rebased++; _rb.set(clip, out); return out;
  }
  (function wrapApply(n){ var o = window.studioApplyClipPose;
    if (typeof o === 'function' && !o.__afxRebase){ var w = function(f, clip, phase, weight){
        try { natNote(f, clip, phase); } catch (e) {}
        if (window.ANIMFIX_CLIPREBASE !== false && window.ANIMFIX_R4 !== false){ var c2 = rebaseClip(clip); if (c2 !== clip){ REBASE.applied++; return o.call(this, f, c2, phase, weight); } }
        return o.apply(this, arguments); };
      w.__afxRebase = 1; window.studioApplyClipPose = w; return; }
    if ((n || 0) < 2400) setTimeout(function(){ wrapApply((n || 0) + 1); }, 250); })(0);
  // ── v1.3 MIXAMO REACTIONS (Viper and every non-2K skinned body) ──────────────────────────────────────────
  // The role-map reaction clips are native 2K26 J_ clips, keyed to the 2K skeleton, so they cannot drive a Mixamo
  // skeleton bone-for-bone. They are instead played on a hidden 2K PROXY skeleton (one 2K body GLB — every 2K body is
  // the same template: hips 1.087 m, feet 0.099 m) and the proxy's joint POSITIONS are written into the fighter's own
  // procedural joints (f.J, root-local: +x forward, L side +z, floor y = 0, pelvis 0.90) right before
  // Fighter.applyShape builds the corrected skeleton. The engine's own Mixamo retarget then poses the mesh, the same
  // path every koc2 / studio joint clip already uses, and hit boxes / physics read the same joints. Same state
  // bindings as the 2K bodies; a studio / grapple clip that already drives the body always wins.
  // window.ANIMFIX_MIXREACT = false disables it.
  var MIXR = { proxy: null, loading: false, url: null, err: null, frames: 0, binds: {}, skippedClip: 0 };
  var MIX_JMAP = { pelvis: ['J_Hips', 'J_Pelvis'], chest: ['J_Spine3', 'J_Chest', 'J_Spine2'], neck: ['J_Neck1', 'J_Neck'], head: ['J_Head'],
    shL: ['J_Shoulder_L', 'J_UpperArm_L', 'J_Bicep_L'], shR: ['J_Shoulder_R', 'J_UpperArm_R', 'J_Bicep_R'], elL: ['J_Elbow_L'], elR: ['J_Elbow_R'],
    haL: ['J_Wrist_L', 'J_Hand_L'], haR: ['J_Wrist_R', 'J_Hand_R'], hipL: ['J_Leg_L', 'J_Thigh_L', 'J_Hip_L'], hipR: ['J_Leg_R', 'J_Thigh_R', 'J_Hip_R'],
    knL: ['J_Knee_L'], knR: ['J_Knee_R'], ankL: ['J_Foot_L', 'J_Ankle_L'], ankR: ['J_Foot_R', 'J_Ankle_R'], toeL: ['J_Toe_L', 'J_Ball_L'], toeR: ['J_Toe_R', 'J_Ball_R'] };
  function mixProxy(){
    if (MIXR.proxy || MIXR.loading || MIXR.err) return MIXR.proxy;
    if (!THREE.GLTFLoader){ MIXR.err = 'no GLTFLoader'; return null; }
    var url = null, F = g('fighters') || []; for (var i = 0; i < F.length; i++){ var m = F[i] && F[i].model; if (m && m.userData.rig2k && m.userData.url){ url = m.userData.url; break; } }
    url = url || 'assets/models/2k26/referee_00_2019/base.glb'; MIXR.url = url; MIXR.loading = true;
    try { new THREE.GLTFLoader().load(url, function(gl){ try {
        var sc = gl.scene; sc.position.set(0, 0, 0); sc.rotation.set(0, 0, 0); sc.scale.set(1, 1, 1); sc.updateMatrixWorld(true);
        var B = {}; sc.traverse(function(o){ if (o.isBone && o.name) B[o.name] = o; });
        var pick = function(L){ for (var k = 0; k < L.length; k++) if (B[L[k]]) return B[L[k]]; return null; }, M = {};
        for (var j in MIX_JMAP){ M[j] = pick(MIX_JMAP[j]); }
        if (!M.pelvis || !M.ankL || !M.ankR || !M.shL || !M.knL){ MIXR.err = 'proxy missing joints'; MIXR.loading = false; return; }
        var hp = M.pelvis.getWorldPosition(new THREE.Vector3());
        MIXR.proxy = { model: sc, map: M, k: 0.90 / Math.max(0.3, hp.y) }; } catch (e) { MIXR.err = String(e && e.message || e).slice(0, 120); }
      MIXR.loading = false; }, null, function(e){ MIXR.err = 'load ' + url; MIXR.loading = false; }); } catch (e) { MIXR.err = String(e && e.message || e).slice(0, 120); MIXR.loading = false; }
    return null;
  }
  function mixRole(f, st, A){
    var role = REACT_STATES[st]; if (!role) return null;
    if (role === 'tie_up' && !tieUpOk(f)) return null;
    if (A.reactSt !== st){ A.reactSt = st; A.reactHash = null; A.reactFrom = null; }
    if (role === 'hurt'){ if (!A.reactFrom){ var o = f.opponent && f.opponent(), fy = f.facing || 0;
        if (!o) A.reactFrom = 'front'; else { var dx = o.x - f.x, dz = o.z - f.z, L = Math.hypot(dx, dz) || 1; dx /= L; dz /= L;
          var fw = dx * Math.cos(fy) - dz * Math.sin(fy), lf = dx * Math.sin(fy) + dz * Math.cos(fy);
          A.reactFrom = Math.abs(fw) >= Math.abs(lf) ? (fw >= 0 ? 'front' : 'back') : (lf > 0 ? 'left' : 'right'); } }
      role = 'hurt_' + A.reactFrom; }
    if (role === 'lying_idle' && A.prevSt === 'pinnedDown' && st === 'down' && (f.stateTime || 0) < 1.4) role = 'pin_kickout';
    return role;
  }
  function mixPose(P, X){
    sample(P, 1); var sc = X.model; sc.updateMatrixWorld(true); var M = X.map, out = {}, v = new THREE.Vector3();
    for (var j in M){ if (M[j]){ M[j].getWorldPosition(v); out[j] = [v.x, v.y, v.z]; } }
    if (!P.mx){ // clip frame: forward from the toes, handedness from the shoulders, origin at the frame-0 pelvis
      var fx = 0, fz = 0; if (out.toeL && out.toeR){ fx = (out.toeL[0] + out.toeR[0] - out.ankL[0] - out.ankR[0]) / 2; fz = (out.toeL[2] + out.toeR[2] - out.ankL[2] - out.ankR[2]) / 2; }
      var L = Math.hypot(fx, fz); if (L < 0.02){ fx = 0; fz = 1; L = 1; } fx /= L; fz /= L;
      var zl = -out.shL[0] * fz + out.shL[2] * fx, zr = -out.shR[0] * fz + out.shR[2] * fx;
      P.mx = { fx: fx, fz: fz, flip: zl < zr ? -1 : 1, ox: out.pelvis[0], oz: out.pelvis[2] }; }
    var Q = P.mx, k = X.k, J = {};
    var _ox = P.loco ? out.pelvis[0] : Q.ox, _oz = P.loco ? out.pelvis[2] : Q.oz;
    for (var n in out){ var px = out[n][0] - _ox, pz = out[n][2] - _oz; J[n] = [(px * Q.fx + pz * Q.fz) * k, out[n][1] * k, (-px * Q.fz + pz * Q.fx) * k * Q.flip]; }
    if (J.toeL) J.ftL = [J.ankL[0] + (J.toeL[0] - J.ankL[0]) * 0.35, J.ankL[1] + (J.toeL[1] - J.ankL[1]) * 0.35, J.ankL[2] + (J.toeL[2] - J.ankL[2]) * 0.35]; else J.ftL = [J.ankL[0], J.ankL[1] - 0.05, J.ankL[2]];
    if (J.toeR) J.ftR = [J.ankR[0] + (J.toeR[0] - J.ankR[0]) * 0.35, J.ankR[1] + (J.toeR[1] - J.ankR[1]) * 0.35, J.ankR[2] + (J.toeR[2] - J.ankR[2]) * 0.35]; else J.ftR = [J.ankR[0], J.ankR[1] - 0.05, J.ankR[2]];
    var lerp = function(a, b, t){ return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; };
    J.spineLow = lerp(J.pelvis, J.chest, 0.34); J.spineMid = lerp(J.pelvis, J.chest, 0.67); if (!J.neck) J.neck = lerp(J.chest, J.head, 0.6);
    J.clavL = lerp(J.chest, J.shL, 0.45); J.clavR = lerp(J.chest, J.shR, 0.45); J.scapL = lerp(J.chest, J.shL, 0.6); J.scapR = lerp(J.chest, J.shR, 0.6);
    J.faTwL = lerp(J.elL, J.haL, 0.5); J.faTwR = lerp(J.elR, J.haR, 0.5); J.wrL = lerp(J.elL, J.haL, 0.85); J.wrR = lerp(J.elR, J.haR, 0.85);
    delete J.toeL; delete J.toeR; return J;
  }
  function mixReact(f){
    if (window.ANIMFIX_REACT === false || window.ANIMFIX_MIXREACT === false || window.ANIMFIX_R4 === false || !on() || !f || !f.model || !f.J) return;
    var m = f.model; if (m.userData.rig2k || !m.userData.mapped) return;
    var A = f._mx || (f._mx = { P: null, w: 0, t: performance.now() }), now = performance.now(), dt = Math.min(0.1, Math.max(0, (now - A.t) / 1000)); A.t = now;
    if (A.lastSt !== f.state){ A.prevSt = A.lastSt; A.lastSt = f.state; }
    var other = f._clipDriveAt && f._clipDriveAt !== A.stamp && (now - f._clipDriveAt) < 150;
    var role = (!f.ragdoll && !other) ? mixRole(f, f.state, A) : null;
    // v1.7 NON-2K LOCO: idle/walk/jog/run/strafe through the same proxy + measured clips as 2K bodies
    var locoW = null;
    if (!role && !f.ragdoll && !other && OWN[f.state]){
      var sdt2 = (window.__lastDt != null && window.__lastDt > 0) ? Math.min(0.05, window.__lastDt * (window.SIM_PACE != null ? window.SIM_PACE : 0.88)) : dt;
      var spd2 = groundSpeed(f, sdt2, A);   // A is f._mx here; groundSpeed tracks px/pz/spd/vx/vz on it
      if (spd2 > CFG.walkMin){ var mv2 = Math.atan2(A.vx || 0, A.vz || 0), rel2 = 0, hasOpp = false;
        try { var o2 = f.opponent && f.opponent(); if (o2 && !o2.isDown()){ rel2 = wrapA(mv2 - Math.atan2(o2.x - f.x, o2.z - f.z)); hasOpp = true; } } catch (e) {}
        var L2, dir2 = 1;
        if (spd2 >= CFG.runMin) L2 = CFG.run; else if (spd2 >= CFG.jogMin) L2 = CFG.jog;
        else if (hasOpp && Math.abs(rel2) > 2.2){ L2 = CFG.walk; dir2 = -1; }
        else if (hasOpp && rel2 > 0.6 && rel2 < 2.2) L2 = CFG.strafe; else L2 = CFG.walk;
        locoW = { hash: L2.hash, kind: 'loco', win: L2.win || null, rate: dir2 * Math.max(0.35, Math.min(1.45, spd2 / L2.speed)) };
      } else locoW = { hash: CFG.idle[0], kind: 'idle', win: null, rate: 1 };
      if (!cache[locoW.hash]){ load(locoW.hash).catch(function(){}); locoW = null; }
    }
    if (other && REACT_STATES[f.state]) MIXR.skippedClip++;
    var X = (role || locoW) ? mixProxy() : MIXR.proxy;
    if (locoW && X){
      if (!A.P || A.P.hash !== locoW.hash || A.P.out){
        var ph2 = 0; if (A.P && A.P.kind === 'loco'){ var _a2 = A.P.win ? A.P.win[0] : 0, _b2 = A.P.win ? A.P.win[1] : A.P.dur; ph2 = _b2 > _a2 ? (A.P.t - _a2) / (_b2 - _a2) : 0; }
        A.P = { hash: locoW.hash, role: locoW.kind, kind: locoW.kind, clip: cache[locoW.hash], tracks: bind(X.model, cache[locoW.hash]),
                t: 0, loop: true, strip: false, rate: locoW.rate, win: locoW.win, loco: locoW.kind === 'loco' };
        A.P.dur = cache[locoW.hash].frames / (cache[locoW.hash].fps || 60);
        A.P.t = A.P.win ? A.P.win[0] + ph2 * (A.P.win[1] - A.P.win[0]) : ph2 * A.P.dur;
        MIXR.binds[locoW.kind] = (MIXR.binds[locoW.kind] || 0) + 1; }
      else A.P.rate = locoW.rate;
    } else if (role && X){
      var list = REACT[role] || [], h = (A.P && A.P.role === role) ? A.P.hash : firstLoaded(list);
      if (h && cache[h] && (!A.P || A.P.hash !== h)){
        A.P = { hash: h, role: role, clip: cache[h], tracks: bind(X.model, cache[h]), t: 0, loop: !!LOOP_ROLES[role], strip: !!STRIP_ROLES[role], rate: f.state === 'flinch' ? 1.3 : 1 };
        A.P.dur = cache[h].frames / (cache[h].fps || 60); MIXR.binds[role] = (MIXR.binds[role] || 0) + 1; }
    } else if (A.P && !A.P.out){ A.P.out = true; }
    if (!A.P || !X) return;
    var P = A.P; A.w = P.out ? Math.max(0, A.w - dt / 0.2) : Math.min(1, A.w + dt / 0.15);
    if (A.w <= 0){ A.P = null; return; }
    var _sdt = (window.__lastDt != null && window.__lastDt > 0) ? Math.min(0.05, window.__lastDt * (window.SIM_PACE != null ? window.SIM_PACE : 0.88)) : dt;
    P.t += _sdt * P.rate;
    if (P.loop && P.win){ var _sp = P.win[1] - P.win[0]; P.t = P.win[0] + (((P.t - P.win[0]) % _sp) + _sp) % _sp; }
    else if (P.t >= P.dur){ P.t = P.loop ? (P.t % P.dur) : P.dur - 1e-3; } else if (P.t < 0){ P.t = P.loop ? P.t + P.dur : 0; }
    var J = mixPose(P, X), w = A.w;
    for (var n in J){ var S = f.J[n]; if (!S) continue; var q = J[n];
      S.tgt.set(S.tgt.x + (q[0] - S.tgt.x) * w, S.tgt.y + (q[1] - S.tgt.y) * w, S.tgt.z + (q[2] - S.tgt.z) * w);
      S.pos.set(S.pos.x + (q[0] - S.pos.x) * w, S.pos.y + (q[1] - S.pos.y) * w, S.pos.z + (q[2] - S.pos.z) * w); }
    if (!P.out){ A.stamp = now; f._clipDriveAt = now; }
    MIXR.frames++; MIXR.cur = P.role;
  }
  // a tie-up pose only belongs to the LOCKUP: once the hold lifts / carries / delivers, the engine's grip glue owns both bodies
  function tieUpOk(f){ if (window.ANIMFIX_R4 === false) return true; if (f.state === 'grab') return (f.grappleStage || 0) <= 1; var a = f.grabbedBy; return !a || (a.grappleStage || 0) <= 1; }
  var LOOP_ROLES = { groggy_idle: 1, lying_idle: 1, tie_up: 1, pin_cover: 1, rope_lean: 1 };
  (function wrapShape(n){ var Fc = g('Fighter'); var o = Fc && Fc.prototype && Fc.prototype.applyShape;
    if (typeof o === 'function' && !o.__afxMix){ var w = function(){ try { mixReact(this); } catch (e) { MIXR.err = 'run:' + String(e && e.message || e).slice(0, 120); } return o.apply(this, arguments); };
      w.__afxMix = 1; Fc.prototype.applyShape = w; return; }
    if ((n || 0) < 2400) setTimeout(function(){ wrapShape((n || 0) + 1); }, 250); })(0);
  // ── v1.3 DOWNED LABEL: a settled ragdoll reads 'down' (so DOWN + ZONE pins it) ──────────────────────────
  // MEASURED (round 4 grapple probe, real input path): SPINEBUSTER delivered, the receiver went ragdoll with state
  // 'falling' and stayed 'falling' through IMPACT / SLIDE / SETTLE / REST until exitRagdollToGetup -> 'getup'. The
  // ragdoll stage machine only ever writes 'down' for a KO (hp <= 0), but the ZONE pin handler requires
  // opp.state === 'down' — so no slam could ever be pinned. Once the ragdoll has LANDED on the mat (downStage >= 2:
  // impact done, sliding / settling / resting; measured: a CHOKESLAM receiver slid on the mat for the whole 3 s before the
  // wake-up, never reaching SETTLE)
  // its state now reads 'down' (isDown() already treats ragdoll as down; the getup hand-off is unchanged).
  // window.ANIMFIX_DOWNLABEL = false disables it.
  var DOWNL = { relabeled: 0 };
  function downLabel(f){ if (window.ANIMFIX_DOWNLABEL === false || window.ANIMFIX_R4 === false || !f || !f.ragdoll || f.state !== 'falling' || !((f.downStage || 0) >= 2) || !(f.hp > 0)) return;
    f.state = 'down'; f.stateTime = 0; DOWNL.relabeled++; }
  /* Layer-stack telemetry (owner 22:08): wrist world pos before/after this
     layer, sampled by the proof harness; the gate names the layer that
     moves a wrist behind the pelvis plane. */
  function wristSnap(f){ try { if (!f || !f.model || !window.__boneOf) return null;
    var out = {}, v = new THREE.Vector3();
    ['J_Wrist_L', 'J_Wrist_R', 'J_Elbow_L', 'J_Elbow_R', 'J_Shoulder_L', 'J_Shoulder_R'].forEach(function(n){ var b = window.__boneOf(f.model, n); /* GATE4 ledger elbows/shoulders */
      if (b){ b.getWorldPosition(v); out[n] = [+v.x.toFixed(4), +v.y.toFixed(4), +v.z.toFixed(4)]; } });
    return out; } catch (e) { return null; } }
  (function arm(n){
    if (typeof window.updateFighterModel === 'function' && window.updateFighterModel.__k26 && !window.updateFighterModel.__animfix){
      window.K26_AUTO = (window.ANIMFIX === false) ? window.K26_AUTO : false;
      var o = window.updateFighterModel;
      var w = function(f){ f._rowSeq = (f._rowSeq || 0) + 1; /* GATE4i depop row stamp */ try { downLabel(f); } catch (e) {} var _lb = wristSnap(f); var r = o.apply(this, arguments); try { step(f); groundLock(f); fixProps(f); } catch (e){ ST.lastErr = String((e && e.message) || e).slice(0, 160); } try { antiSink(f); } catch (e){} try { footIK(f, f._afxDt); } catch (e){ ST.lastErr = String((e && e.message) || e).slice(0, 160); } if (f._gState !== f.state){ f._gState = f.state; f._gAge = 0; } else f._gAge = (f._gAge || 0) + 1; try { rootCap(f); } catch (e){} try { limbGuard(f); } catch (e){ ST.lastErr = String((e && e.message) || e).slice(0, 160); } try { axialClamp(f); spineCap(f); } catch (e){} try { soleGround(f); } catch (e){ ST.lastErr = String((e && e.message) || e).slice(0, 160); } try { depop(f, f._afxDt); } catch (e){ ST.lastErr = String((e && e.message) || e).slice(0, 160); } try { soleGround(f, true); } catch (e){} try { containerCap(f); } catch (e){} /* GATE3: FULL guard corrections (ramped on state entry) then depop continuity vs prev FINAL (already corrected, so sustained corrections converge to cap, not equilibrium above it — capped corrections were the limiter: perch spine 70-137deg); sole residual container lift final for toe guarantee */ try { var _la = wristSnap(f); if (_lb && _la) (f._layers = f._layers || {}).animfix = { name: 'animfix-clip-guards', before: _lb, after: _la }; } catch (e) {} return r; };  // v1.7.4: sole grounding final (after foot IK, which can pitch a toe under the mat) — DE-POP after it rotated planted feet off their locks
      for (var k in o) { if (/^__/.test(k)) w[k] = o[k]; } // keep inner layer flags visible (writer-order chain)
      w.__animfix = 1; w.__k26 = 1; window.updateFighterModel = w; return;
    }
    if ((n || 0) > 2400) return; setTimeout(function(){ arm((n || 0) + 1); }, 250);
  })(0);
  // ── speed:0 means held, in BANNON_K26.play too (the original stores `opts.speed || 1`) ─
  (function fixPlay(n){ var k = K(); if (k && k.play && !k.play.__afx){ var op = k.play; k.play = function(f, h, opts){ var p = op.apply(this, arguments);
      if (opts && opts.speed === 0) p = p.then(function(r){ try { if (f && f._k26) f._k26.speed = 0; } catch (e) {} return r; }); return p; }; k.play.__afx = 1; return; }
    if ((n || 0) < 120) setTimeout(function(){ fixPlay((n || 0) + 1); }, 250); })(0);
  // preload
  setTimeout(function(){ [CFG.idle[0], CFG.stance, CFG.walk.hash, CFG.jog.hash, CFG.run.hash, CFG.strafe.hash].concat(CFG.getup).forEach(function(h){ load(h).catch(function(){}); }); }, 1500);
  // ── .jgz loader: remember a miss PER CLIP instead of switching .jgz off for the session ─
  (function fixGz(n){ var cf = window.__clipJsonFetch; if (typeof cf === 'function' && !cf.__afx){ var miss = {};
      var w = function(key, cdn){ var k = String(key); if (window.ANIMFIX !== false && !miss[k] && window.__CLIP_GZ === false) window.__CLIP_GZ = undefined;
        var wasMiss = miss[k]; if (wasMiss) window.__CLIP_GZ = false;
        return cf.apply(this, arguments).then(function(j){ if (window.__CLIP_GZ === false && !wasMiss){ miss[k] = 1; ST.gzMiss++; } return j; }); };
      w.__afx = 1; window.__clipJsonFetch = w; return; }
    if ((n || 0) < 120) setTimeout(function(){ fixGz((n || 0) + 1); }, 250); })(0);
  // ── G = grab only; Shift+G = gear (the GEAR button is unchanged) ─────────
  function player(){ var F = g('fighters') || []; for (var i = 0; i < F.length; i++){ if (F[i] && F[i].isPlayer) return F[i]; } return F[0] || null; }
  var _stash = null;
  window.addEventListener('keydown', function(e){
    if (!on() || !e || (e.key !== 'g' && e.key !== 'G')) return;
    if (/input|textarea/i.test((e.target && e.target.tagName) || '')) return;
    if (g('gameState') !== 'fight') return;
    var p = player(); ST.gearKeys++;
    if (e.shiftKey){ e.stopImmediatePropagation(); try { e.preventDefault(); } catch (_) {}
      try { if (window.BANNON_ATTIRE) window.BANNON_ATTIRE.tryCharacterAction(p); } catch (_) {} return; }
    if (p && p._attire && p._attire.parts){ _stash = { f: p, parts: p._attire.parts }; p._attire.parts = {}; setTimeout(unstash, 0); }
  }, true);
  function unstash(){ if (_stash){ try { _stash.f._attire.parts = _stash.parts; } catch (e) {} _stash = null; } }
  window.addEventListener('keydown', function(){ unstash(); });   // bubble, registered after BANNON_ATTIRE's own handler
  // ── removed garment: posed shape, correct height, lies flat ──────────────
  function fixProps(f){
    if (!on() || !f || !f._attire || !f._attire.parts) return;
    var parts = f._attire.parts; for (var id in parts){ var pt = parts[id], pr = pt && pt.prop; if (!pr || !pr.group) continue;
      if (!pr.__afx){ pr.__afx = 1; try { bakePosed(f, pt, pr); ST.propsFixed++; } catch (e) { ST.lastErr = 'prop:' + String(e && e.message || e).slice(0, 120); } }
      if (pr.rest && !pr.__laid){ pr.__laid = 1; try { layFlat(pr); } catch (e) {} } }
  }
  function bakePosed(f, part, pr){
    var m = f.model; m.updateMatrixWorld(true); var inv = new THREE.Matrix4().copy(m.matrixWorld).invert ? new THREE.Matrix4().copy(m.matrixWorld).invert() : new THREE.Matrix4().getInverse(m.matrixWorld);
    var kids = pr.group.children.slice(); kids.forEach(function(c){ pr.group.remove(c); });
    part.meshes.forEach(function(sm){
      var geo = sm.geometry, pos = geo.attributes.position, out = new Float32Array(pos.count * 3), v = new THREE.Vector3(), M = new THREE.Matrix4().multiplyMatrices(inv, sm.matrixWorld);
      for (var i = 0; i < pos.count; i++){ v.fromBufferAttribute(pos, i); if (sm.isSkinnedMesh){ if (sm.boneTransform) sm.boneTransform(i, v); else if (sm.applyBoneTransform) sm.applyBoneTransform(i, v); } v.applyMatrix4(M); out[i*3] = v.x; out[i*3+1] = v.y; out[i*3+2] = v.z; }
      var ng = new THREE.BufferGeometry(); ng.setAttribute('position', new THREE.BufferAttribute(out, 3)); if (geo.attributes.uv) ng.setAttribute('uv', geo.attributes.uv); if (geo.index) ng.setIndex(geo.index); ng.computeVertexNormals();
      var mats = Array.isArray(sm.material) ? sm.material.map(function(x){ var c = x.clone(); c.skinning = false; return c; }) : (function(){ var c = sm.material.clone(); c.skinning = false; return c; })();
      if (geo.groups && geo.groups.length) geo.groups.forEach(function(gp){ ng.addGroup(gp.start, gp.count, gp.materialIndex); });
      var mesh = new THREE.Mesh(ng, mats); mesh.castShadow = !!sm.castShadow; pr.group.add(mesh); });
    // the posed geometry is model-space, so the group takes the model transform with NO extra lift
    var p = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3(); m.matrixWorld.decompose(p, q, s); pr.group.position.copy(p); pr.group.quaternion.copy(q); pr.group.scale.copy(s);
    // the attire physics lands the group's ORIGIN on the mat; carry the garment's lowest point instead
    var bb = new THREE.Box3().setFromObject(pr.group); pr.__lift = p.y - bb.min.y;
  }
  // v1.1: a garment baked in a grab/arms-forward pose is not a flat sheet in model space (sleeves reach 0.6-1.0 m
  // forward), so the v1.0 fixed x=-90 deg tip left it standing ~1 m tall on the mat (measured bbox 0.02..0.997).
  // Now the garment's THINNEST principal axis (vertex covariance, Jacobi eigen-solve) is turned to world up, so it
  // lies on its flattest side, then its lowest point is dropped onto the mat (or the arena floor outside the ring).
  function thinAxis(gp){
    gp.updateMatrixWorld(true); var n = 0, mx = 0, my = 0, mz = 0, P = [], v = new THREE.Vector3();
    gp.traverse(function(o){ if (!o.isMesh || !o.geometry || !o.geometry.attributes.position) return; var a = o.geometry.attributes.position, st = Math.max(1, Math.floor(a.count / 1500));
      for (var i = 0; i < a.count; i += st){ v.fromBufferAttribute(a, i).applyMatrix4(o.matrixWorld); P.push(v.x, v.y, v.z); mx += v.x; my += v.y; mz += v.z; n++; } });
    if (n < 4) return null; mx /= n; my /= n; mz /= n;
    var C = [[0,0,0],[0,0,0],[0,0,0]];
    for (var k = 0; k < P.length; k += 3){ var d = [P[k]-mx, P[k+1]-my, P[k+2]-mz]; for (var r = 0; r < 3; r++) for (var c = 0; c < 3; c++) C[r][c] += d[r]*d[c]; }
    var V = [[1,0,0],[0,1,0],[0,0,1]];
    for (var sweep = 0; sweep < 12; sweep++) for (var p = 0; p < 2; p++) for (var q = p + 1; q < 3; q++){
      if (Math.abs(C[p][q]) < 1e-12) continue; var th = 0.5 * Math.atan2(2*C[p][q], C[q][q]-C[p][p]), cs = Math.cos(th), sn = Math.sin(th);
      for (var i2 = 0; i2 < 3; i2++){ var a1 = C[i2][p], a2 = C[i2][q]; C[i2][p] = cs*a1 - sn*a2; C[i2][q] = sn*a1 + cs*a2; }
      for (var j2 = 0; j2 < 3; j2++){ var b1 = C[p][j2], b2 = C[q][j2]; C[p][j2] = cs*b1 - sn*b2; C[q][j2] = sn*b1 + cs*b2; }
      for (var i3 = 0; i3 < 3; i3++){ var c1 = V[i3][p], c2 = V[i3][q]; V[i3][p] = cs*c1 - sn*c2; V[i3][q] = sn*c1 + cs*c2; } }
    var mi = 0; for (var e = 1; e < 3; e++) if (C[e][e] < C[mi][mi]) mi = e;
    var ax = new THREE.Vector3(V[0][mi], V[1][mi], V[2][mi]).normalize(); if (ax.y < 0) ax.negate(); return ax;
  }
  // vertex-exact world bounds (three r128 Box3.setFromObject transforms each mesh's LOCAL box, which over-reports
  // a rotated garment's height by up to ~0.5 m and made the drop float it above the mat)
  function vbox(gp){ gp.updateMatrixWorld(true); var bx = new THREE.Box3(), v = new THREE.Vector3();
    gp.traverse(function(o){ if (!o.isMesh || !o.geometry || !o.geometry.attributes.position) return; var a = o.geometry.attributes.position;
      for (var i = 0; i < a.count; i++){ v.fromBufferAttribute(a, i).applyMatrix4(o.matrixWorld); bx.expandByPoint(v); } }); return bx; }
  function layFlat(pr){
    var gp = pr.group, ax = null; try { ax = thinAxis(gp); } catch (e) {}
    if (ax){ var qq = new THREE.Quaternion().setFromUnitVectors(ax, new THREE.Vector3(0, 1, 0)); gp.quaternion.premultiply(qq); }
    else gp.rotation.x = -Math.PI / 2;
    gp.updateMatrixWorld(true);
    // a dropped garment has no rigid shape: collapse what still stands up (sleeves, collar) onto a 0.10 m layer,
    // baked into the prop's own geometry in world space so nothing is skewed
    try { var b0 = vbox(gp), H = b0.max.y - b0.min.y, LAY = 0.10;
      if (H > LAY){ var k = LAY / H, vv = new THREE.Vector3(), inv = new THREE.Matrix4();
        gp.traverse(function(o){ if (!o.isMesh || !o.geometry || !o.geometry.attributes.position) return; var a = o.geometry.attributes.position;
          inv.copy(o.matrixWorld).invert ? inv.copy(o.matrixWorld).invert() : inv.getInverse(o.matrixWorld);
          for (var i = 0; i < a.count; i++){ vv.fromBufferAttribute(a, i).applyMatrix4(o.matrixWorld); vv.y = b0.min.y + (vv.y - b0.min.y) * k; vv.applyMatrix4(inv); a.setXYZ(i, vv.x, vv.y, vv.z); }
          a.needsUpdate = true; o.geometry.computeBoundingBox(); o.geometry.computeBoundingSphere(); if (o.geometry.attributes.normal) o.geometry.computeVertexNormals(); }); } } catch (e) {}
    var bb = vbox(gp); var fy = (g('RING') && g('RING').floorY != null ? g('RING').floorY : 0);
    var mat = (Math.abs(gp.position.x) < 3.5 && Math.abs(gp.position.z) < 3.5) ? fy : fy - 0.83; gp.position.y += (mat + 0.02) - bb.min.y;
    gp.updateMatrixWorld(true); pr.__flatH = +(vbox(gp).getSize(new THREE.Vector3()).y).toFixed(3); ST.propFlatH = pr.__flatH; }
  window.BANNON_ANIMFIX = { version: VERSION, config: CFG, depop: DEPOP, ground: GROUND, preloadAll: preloadAll, stats: function(){ var o = JSON.parse(JSON.stringify(ST)); o.depopClamped = DEPOP.clamped; o.fikLocks = FIK.locks; o.react = RST; o.sinkLifted = SINK.lifted; o.sinkMaxLift = SINK.maxLift; o.sole = { lifted: SOLE.lifted, ikRaised: SOLE.ikRaised, peak: SOLE.peak }; o.rebase = { clips: REBASE.rebased, applied: REBASE.applied }; o.mixReact = { url: MIXR.url, ready: !!MIXR.proxy, err: MIXR.err, frames: MIXR.frames, binds: MIXR.binds, skippedClip: MIXR.skippedClip, cur: MIXR.cur || null }; o.depopChainHits = DEPOP.chainHits; o.downRelabeled = DOWNL.relabeled; o.depopDtClamped = DEPOP.dtClamped; o.fikSolves = FIK.solves; o.groundApplied = GROUND.applied; o.action = JSON.parse(JSON.stringify(ACT)); o.native = JSON.parse(JSON.stringify(NAT)); o.endo = { registry: ENDO.registry, entries: ENDO.entries, totals: ENDO.totals || null, oppStamps: ENDO.oppStamps, oppMiss: ENDO.oppMiss, pairingSeen: ENDO.pairingSeen, gateSeen: ENDO.gateSeen }; return o; },
    mode: function(f){ return f && f._afx && f._afx.cur ? { kind: f._afx.cur.kind, hash: f._afx.cur.hash, t: f._afx.cur.t, w: f._afx.cur.w, rate: f._afx.cur.rate, prev: f._afx.prev ? f._afx.prev.hash : null } : null; } };
  try { console.log('%c[BANNON_ANIMFIX] v' + VERSION + ' live — 2K26 idle/loco/get-up on 2K bodies, clip crossfade, G=grab only (Shift+G gear)', 'color:#7CFC00'); } catch (e) {}
})();
