/* bannon_kaykit.js — KayKit crowd + arena props for BANNON (convergence imports #1, #2).
 * CC0 1.0 Universal — Kay Lousberg / kaykit.dev, vendored via AshLane.
 * Provenance: docs/SOURCE_REGISTRY.md rows 1-2. License copies in
 * assets/models/crowd/KAYKIT_LICENSE.txt and assets/models/arena_props/KAYKIT_LICENSE.txt.
 *
 * WHAT: 32 low-poly spectators (9 types, round-robin pool — the AshLane rigFor pattern)
 * replace the front rows of the instanced box crowd; 23 KayKit dungeon props dress the
 * black void around the arena. Crowd plays Idle, crossfades to Cheer on window.__crowdHype.
 *
 * API: window.BANNON_KAYKIT.slots (sync, safe to read before init)
 *      window.BANNON_KAYKIT.init(arenaGroup) — call once from buildArena()
 *      window.BANNON_KAYKIT.update(t, dt) — call every frame from updateArenaAnim()
 *
 * PLAYABILITY REWORK (BANNON_PLAYABILITY, 2026-11-20 — Mars: "the crowd takes FOREVER
 * to render"). The original init loaded 9 crowd GLBs + 22 prop GLBs and waited for ALL
 * of each set before placing ANYONE — one slow parse delayed the whole crowd, and the
 * 31 main-thread parses queued AHEAD of the fighters' own GLBs (buildArena runs before
 * the fighters are created, so the crowd won the race and the wrestlers waited minutes).
 * Measured on a phone viewport: KayKit members 0/32 at 160s after navigation, both
 * fighters STALLED, 12 rAF frames in 160 seconds.
 *   1. DEFERRED: init waits until the fighters' models are bound (or 15s max) before
 *      fetching ANY crowd/prop GLB. Fighters first — the crowd is decoration. The
 *      instanced crowd (fast, synchronous, no GLBs) covers the stands meanwhile.
 *   2. PROGRESSIVE: each crowd member is placed the moment ITS type's GLB arrives —
 *      no more waiting for all 9. Props are placed per file as each loads.
 *   3. BATCHED: clones are spread 4 per frame instead of all 32 in one task.
 *   4. AMORTIZED: only 8 of 32 AnimationMixers update per frame (round-robin, each
 *      with 4x dt — visually identical for idle sway, 1/4 the per-frame cost).
 *   5. RESET: init clears members/mixers, so a second buildArena() no longer doubles
 *      the crowd (the old code leaked a full second crowd on every arena change).
 * CROWD MODE (window.BANNON_CROWD_MODE): 'auto' (default — instanced crowd +
 * progressive KayKit front row), 'kaykit' (KayKit front row, same as auto for now),
 * '2k' (the WWE 2K crowd, when the 2K lane registers window.BANNON_2K_CROWD —
 * until then '2k' falls back to 'auto'). The 2K crowd becomes the default by
 * flipping the default below once its assets land; kit characters stay an option.
 */
(function(){
'use strict';

var TYPES = ['Knight','Rogue','Rogue_Hooded','Barbarian','Mage',
             'Skeleton_Warrior','Skeleton_Rogue','Skeleton_Minion','Skeleton_Mage'];
var CROWD_BASE = 'assets/models/crowd/';
var PROPS_BASE = 'assets/models/arena_props/';
var N_CROWD = 32;
// Deferral: wait for the fighters before spending the main thread on the crowd.
// The flat 15s ceiling was WRONG: under phone conditions the fighters' own parses
// take 2-4 minutes, so the ceiling fired while they were still loading and the
// crowd's 31 parses competed with them anyway (verification run 2026-11-20:
// crowd started via the ceiling, fighters still REQ). Now the wait is
// STATE-AWARE: while a fighter load is in flight we wait (hard cap 180s — a
// hung load must not block the crowd forever); the 15s ceiling only applies
// when NOTHING is loading (no fighters yet, or the loads never started).
var DEFER_MAX_MS = 15000;    // idle ceiling — no fighter load in flight
var DEFER_HARD_MS = 180000;  // hard cap while a fighter load is in flight
var DEFER_POLL_MS = 500;
var CLONE_BATCH = 4;         // clones placed per frame (was: all 32 in one task)
var MIXERS_PER_FRAME = 8;    // mixers updated per frame (was: all 32 every frame)

function rng32(seed){
  var s = seed >>> 0;
  return function(){
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

// 32 front-row slots: 14 across the near band front, 9+9 inner columns of the end bands.
// Mirrors buildArena's tier height: gy=-0.05+max(0,(|z|-5)*0.06). Faces ring center.
function computeSlots(){
  var R = rng32(20261005), slots = [], i, x, z;
  for (i=0;i<14;i++){
    x = -9.75 + i*1.5 + (R()-0.5)*0.4; z = -6.0 + (R()-0.5)*0.5;
    slots.push({x:x, z:z, gy:-0.05+Math.max(0,(Math.abs(z)-5)*0.06), type:TYPES[i%TYPES.length]});
  }
  for (i=0;i<9;i++){
    z = -5 + i*1.25 + (R()-0.5)*0.4;
    x = -6.9 + (R()-0.5)*0.4;
    slots.push({x:x, z:z, gy:-0.05+Math.max(0,(Math.abs(z)-5)*0.06), type:TYPES[(i+2)%TYPES.length]});
    x =  6.9 + (R()-0.5)*0.4;
    slots.push({x:x, z:z+0.3, gy:-0.05+Math.max(0,(Math.abs(z)-5)*0.06), type:TYPES[(i+5)%TYPES.length]});
  }
  // 14 + 18 = 32; trim/pad defensively
  while (slots.length > N_CROWD) slots.pop();
  return slots;
}

// r128 ships no SkeletonUtils: clone the rig and re-bind every SkinnedMesh to the
// CLONED bones (a bare .clone() shares the source skeleton -> all clones deform as one).
function cloneRigged(src){
  var dst = src.clone(true);
  var pairs = [];
  (function walk(s,d){
    pairs.push([s,d]);
    for (var i=0;i<s.children.length;i++) walk(s.children[i], d.children[i]);
  })(src, dst);
  var boneMap = {};
  for (var i=0;i<pairs.length;i++) if (pairs[i][0].isBone) boneMap[pairs[i][0].uuid] = pairs[i][1];
  dst.updateMatrixWorld(true);
  for (var j=0;j<pairs.length;j++){
    var s = pairs[j][0], d = pairs[j][1];
    if (s.isSkinnedMesh && s.skeleton){
      var bones = [];
      for (var k=0;k<s.skeleton.bones.length;k++){
        var b = boneMap[s.skeleton.bones[k].uuid];
        if (!b) return null; // hierarchy mismatch — caller skips this clone
        bones.push(b);
      }
      d.skeleton = new THREE.Skeleton(bones, s.skeleton.boneInverses);
      // bindMatrix / bindMatrixInverse were copied from source by .clone() — keep them.
    }
  }
  return dst;
}

// Are the fighters' models settled (bound, failed, or deliberately procedural)?
// The crowd must not compete with them for the main thread. fighters may not exist
// yet when buildArena runs (init creates them after buildScene), so "no fighters
// yet" means "keep waiting" — with the ceilings as the backstop.
function fightersSettled(){
  return fighterLoadState() === 'settled';
}

// 'settled': both fighters bound/failed/deliberately procedural.
// 'loading': at least one fighter exists and is requested-but-unsettled (a parse
//   is in flight — the crowd MUST wait, the parses are the slow part).
// 'idle': no fighters yet, or fighters exist but none requested (nothing in
//   flight — the kick-off in the poll below turns this into 'loading').
// NOTE the _modelFailed discriminator: the engine's _procWatchdog sets
// _modelFailed when a parse exceeds its ceiling while the parse is STILL
// RUNNING. Failed + in-flight = still loading, not failed (the watchdog never
// touches _modelInFlight; genuine failures clear it). Same rule as the
// playability brick's fighterState.
function fighterLoadState(){
  try{
    var F = (typeof fighters !== 'undefined') ? fighters : null;
    if (!F || F.length < 2) return 'idle';
    var loading = false;
    for (var i = 0; i < 2; i++){
      var f = F[i];
      if (!f) return 'idle';
      if (f.model) continue;                       // bound — settled
      if (f._forceProc) continue;                  // deliberate procedural — settled
      if (f._modelFailed && !f._modelInFlight) continue;   // genuinely failed — settled
      loading = true;                              // requested, stalled, or watchdog-false-alarmed
    }
    return loading ? 'loading' : 'settled';
  }catch(e){ return 'idle'; }
}

var K = window.BANNON_KAYKIT = {
  slots: computeSlots(),
  ready: false,
  failed: false,
  members: [],
  _mixers: [],
  _deferTimer: null,
  _deferGroup: null,
  _mixerCursor: 0
};

K.init = function(arenaGroup){
  if (!window.THREE || !THREE.GLTFLoader){ K.failed = true; return; }
  // 2K CROWD HOOK: when the 2K lane registers its crowd and the mode asks for it,
  // the 2K crowd owns the front row instead of KayKit. Until the assets exist this
  // falls through to the KayKit path below (mode '2k' without a registered crowd
  // is 'auto' — never an empty stand).
  try{
    var mode = window.BANNON_CROWD_MODE || 'auto';
    // 2K26 ARENA (2026-11-23): '2k-real' is the default crowd mode since
    // 2026-11-22 — it must delegate like '2k', or the default mode loads
    // KayKit members + dungeon props alongside the real 2K26 crowd.
    if ((mode === '2k' || mode === '2k-real') && window.BANNON_2K_CROWD && typeof window.BANNON_2K_CROWD.init === 'function'){
      window.BANNON_2K_CROWD.init(arenaGroup);
      K.ready = true; K._delegated = mode;
      return;
    }
  }catch(e){}
  // RESET: a second buildArena() (arena change) used to DOUBLE the crowd — members
  // and mixers were never cleared, and the old groups were never removed. Clear the
  // lists here; the old arena group (and its crowd) is discarded by buildArena.
  K.members = [];
  K._mixers = [];
  K._mixerCursor = 0;
  K.ready = false;
  K.failed = false;
  K._delegated = null;
  K._cloneQueue = [];
  K._cloneTimer = null;
  K._loadedFor = null;
  // slots are computed once at module load — their _placed flags must reset too,
  // or a second init would skip every slot and the new arena would get no crowd.
  for (var si = 0; si < K.slots.length; si++) K.slots[si]._placed = false;
  // DEFER: don't fetch a single crowd byte until the fighters are settled. Latest
  // group wins if buildArena runs again while waiting (arena change mid-deferral).
  K._deferGroup = arenaGroup;
  if (K._deferTimer) clearTimeout(K._deferTimer);
  var t0 = Date.now();
  (function poll(){
    K._deferTimer = null;
    try{
      // BASE BRANCH: nothing requests the menu pair's GLBs at boot (the load
      // gate's init() call only exists live). If a fighter exists but was never
      // requested, kick the request off here — the wait below is only real if
      // the loads are actually running. applyCharModels skips fighters that
      // already have a model/request, so this is a no-op on the live branch.
      try{
        var F = (typeof fighters !== 'undefined') ? fighters : null;
        if (F && F.length >= 2 && typeof applyCharModels === 'function'){
          var unreq = false;
          for (var i = 0; i < 2; i++){
            var f = F[i];
            if (f && !f.model && !f._forceProc && !f._modelFailed && !f._charModelRequested) unreq = true;
          }
          if (unreq) applyCharModels();
        }
      }catch(e){}
      // STATE-AWARE wait: while a fighter parse is in flight, keep waiting (hard
      // cap 180s); the 15s ceiling only applies when nothing is loading.
      var st = fighterLoadState();
      var elapsed = Date.now() - t0;
      var go = (st === 'settled') ||
               (st === 'loading' && elapsed > DEFER_HARD_MS) ||
               (st === 'idle' && elapsed > DEFER_MAX_MS);
      if (go){
        K._loadNow(K._deferGroup);
      } else {
        K._deferTimer = setTimeout(poll, DEFER_POLL_MS);
      }
    }catch(e){
      // never let the deferral break the arena — load now on any error
      try{ K._loadNow(K._deferGroup); }catch(_){}
    }
  })();
};

// The actual fetch, run once the fighters are settled (or the ceiling hits).
// SERIAL LOADER — one GLB at a time, with a macrotask yield between loads.
// 31 concurrent loads queue 31 parses back-to-back and the main thread never
// frees: taps, the match-start gate poll, and paints starve for minutes (the
// harness proved it — the FIGHT tap sat unprocessed for 8+ minutes while the
// crowd parsed). Serialized, each fetch is a free window (network I/O is
// off-thread) and the yield lets queued work run. On a real phone the yield
// costs ~nothing (a macrotask turn when the queue is empty).
function loadSerial(list, loadOne, done){
  var i = 0;
  (function next(){
    if (i >= list.length){ if (done) done(); return; }
    var item = list[i++];
    loadOne(item, function(){ setTimeout(next, 0); });
  })();
}

K._loadNow = function(arenaGroup){
  if (!arenaGroup) return;
  if (K._loadedFor === arenaGroup) return;   // already loading for this group
  K._loadedFor = arenaGroup;
  var loader = new THREE.GLTFLoader();
  var loaded = {};
  // PROGRESSIVE: place each type's slots the moment THAT type arrives.
  // SERIAL: props (dressing) wait until the crowd types are all in.
  loadSerial(TYPES, function(t, cont){
    loader.load(CROWD_BASE + t + '.glb', function(gltf){
      loaded[t] = gltf;
      K._placeType(arenaGroup, loaded, t);
      cont();
    }, undefined, function(err){
      try{ console.warn('[kaykit] crowd GLB failed: ' + t, err); }catch(e){}
      K._placeType(arenaGroup, loaded, t);   // still mark the type done (slots stay empty)
      cont();
    });
  }, function(){ K._props(arenaGroup, loader); });
};

// Place every slot of one type (called per type as it arrives, not after all 9).
// Clones are batched 4 per frame so 32 deep-clone + skeleton-rebinds don't land
// in a single main-thread task.
K._placeType = function(arenaGroup, loaded, type){
  var R = rng32(777);
  var self = this;
  var pending = [];
  K.slots.forEach(function(slot, i){
    if (slot.type !== type) return;
    if (slot._placed) return;
    slot._placed = true;
    pending.push(slot);
  });
  if (!pending.length){
    K._checkReady();
    return;
  }
  var gltf = loaded[type];
  if (!gltf){
    // type failed — its slots stay empty (logged at load time)
    K._checkReady();
    return;
  }
  pending.forEach(function(slot){ K._cloneQueue.push({ arenaGroup: arenaGroup, gltf: gltf, slot: slot, R: R }); });
  K._pumpClones();
};

K._pumpClones = function(){
  var self = this;
  if (K._cloneTimer) return;
  K._cloneTimer = setTimeout(function(){
    K._cloneTimer = null;
    var n = 0;
    while (K._cloneQueue.length && n < CLONE_BATCH){
      var job = K._cloneQueue.shift();
      n++;
      try{ K._placeOne(job.arenaGroup, job.gltf, job.slot, job.R); }catch(e){}
    }
    if (K._cloneQueue.length) K._pumpClones();
    else K._checkReady();
  }, 0);
};

K._placeOne = function(arenaGroup, gltf, slot, R){
  var group = cloneRigged(gltf.scene);
  if (!group) return;
  group.position.set(slot.x, slot.gy, slot.z);
  group.rotation.y = Math.atan2(-slot.x, -slot.z) + (R()-0.5)*0.3;
  // MEASURED, not guessed (Claude 2026-11-21, tools/harness/phone_play.cjs): the KayKit rigs are
  // ~2.5 m tall at bind, so the old `1.12` ("KayKit ~1.5m") made 2.8 m big-headed giants that stood
  // between the broadcast camera and the ring. Scale each type to 1.70 m from its own bounds.
  var h = gltf.__bannonH;
  if (!h){ try{ var bb = new THREE.Box3().setFromObject(gltf.scene); h = bb.max.y - bb.min.y; }catch(e){} h = (h > 0.3 && h < 20) ? h : 1.5; gltf.__bannonH = h; }
  var s = 1.70 / h; group.scale.set(s,s,s);
  arenaGroup.add(group);
  var mixer = new THREE.AnimationMixer(group);
  var idleClip = null, cheerClip = null;
  for (var c=0;c<gltf.animations.length;c++){
    var n = gltf.animations[c].name;
    if (n === 'Idle') idleClip = gltf.animations[c];
    else if (n === 'Cheer') cheerClip = gltf.animations[c];
  }
  var idle = idleClip ? mixer.clipAction(idleClip) : null;
  var cheer = cheerClip ? mixer.clipAction(cheerClip) : null;
  if (idle) idle.play();
  K.members.push({group:group, mixer:mixer, idle:idle, cheer:cheer,
                  cheering:false, cheerAt:0.22 + R()*0.25, ph:R()*6.28});
  K._mixers.push(mixer);
};

// Ready when every slot has been attempted (placed or failed) and the clone queue
// is drained. The crowd is usable long before this — members appear progressively.
K._checkReady = function(){
  if (K.ready) return;
  if (K._cloneQueue && K._cloneQueue.length) return;
  for (var i = 0; i < K.slots.length; i++) if (!K.slots[i]._placed) return;
  K.ready = true;
  try{ console.log('[kaykit] crowd ready: ' + K.members.length + '/' + K.slots.length + ' members'); }catch(e){}
};

// Back-compat: the old _populate (all-at-once) is gone — placement is per-type now.
// Kept as a thin wrapper in case anything still calls it.
K._populate = function(arenaGroup, loaded){
  var self = this;
  TYPES.forEach(function(t){ K._placeType(arenaGroup, loaded, t); });
};

K.update = function(t, dt){
  if (!K.ready && !K.members.length) return;
  var hype = 0;
  try{ hype = window.__crowdHype || 0; }catch(e){}
  // AMORTIZED: 8 mixers per frame, round-robin, each with 4x dt. Idle sway at 15Hz
  // per mixer is indistinguishable from 60Hz; the per-frame cost drops 4x.
  var total = K.members.length;
  if (!total) return;
  var per = Math.min(MIXERS_PER_FRAME, total);
  var step = Math.max(1, Math.floor(total / per));
  var cursor = K._mixerCursor || 0;
  var mdt = Math.min(dt, 0.05) * step;
  for (var k = 0; k < per; k++){
    var i = (cursor + k * step) % total;
    var m = K.members[i];
    if (!m) continue;
    var want = hype > m.cheerAt;
    if (want && !m.cheering && m.cheer){
      m.cheering = true;
      if (m.idle) m.idle.fadeOut(0.35);
      m.cheer.reset().fadeIn(0.35).play();
    } else if (!want && m.cheering && m.idle){
      m.cheering = false;
      if (m.cheer) m.cheer.fadeOut(0.35);
      m.idle.reset().fadeIn(0.35).play();
    }
    // idle sway when neither clip is driving (mixerless safety)
    if (!m.idle && !m.cheer) m.group.position.y += Math.sin(t*1.4 + m.ph)*0.0006;
    m.mixer.update(mdt);
  }
  K._mixerCursor = (cursor + 1) % total;
};

// --- arena props: dress the black void. Wall unit = 4 wide x 4 tall. ---
// PROGRESSIVE: the old code waited for ALL 22 prop files before placing ANY.
// Now each placement runs the moment its file arrives (deduped by key).
K._props = function(arenaGroup, loader){
  var root = new THREE.Group();
  // 2K26 ARENA (2026-11-23): named + exposed so BANNON_ARENA_2K26 can hide
  // the dungeon props while a real 2K26 arena set is attached (they are
  // walls/torches/barrels inside a real bowl otherwise) and re-show them
  // on procedural presets.
  root.name = 'KAYKIT_PROPS';
  K._propsRoot = root;
  arenaGroup.add(root);
  var cache = {};
  var placed = {};
  function put(name, x, y, z, ry){
    var src = cache[name];
    if (!src) return;   // file not here yet — a later pass places it
    var key = name + '|' + x + '|' + y + '|' + z + '|' + (ry || 0);
    if (placed[key]) return;
    placed[key] = true;
    var m = src.clone(true);
    m.position.set(x, y, z);
    m.rotation.y = ry || 0;
    root.add(m);
  }
  var files = ['wall','wall_arched','wall_corner','wall_gated','pillar','column',
               'torch','torch_mounted','banner_red','banner_patternA_red',
               'stairs','stairs_wood','floor_tile_large','barrel_large','barrel_small',
               'barrel_small_stack','box_large','box_small','barrier','table_small',
               'table_medium','stool'];
  // SERIAL: one prop at a time (same reason as the crowd types — 22 concurrent
  // parses starve the main thread). Each file's arrival places what it unlocks.
  loadSerial(files, function(name, cont){
    loader.load(PROPS_BASE + name + '.gltf.glb', function(gltf){
      cache[name] = gltf.scene;
      layout();   // place everything this file unlocks (dedup keeps it to new ones)
      cont();
    }, undefined, function(){
      try{ console.warn('[kaykit] prop failed: ' + name); }catch(e){}
      cont();
    });
  });

  function wallRun(x0, z0, x1, z1){
    // straight run of 4-wide walls from (x0,z0) to (x1,z1)
    var dx = x1-x0, dz = z1-z0, len = Math.sqrt(dx*dx+dz*dz);
    var n = Math.max(1, Math.round(len/4));
    for (var i=0;i<n;i++){
      var f = (i+0.5)/n;
      put('wall', x0+dx*f, 0, z0+dz*f, Math.atan2(dx, dz) + Math.PI/2);
    }
  }

  function layout(){
    // back wall (behind the far crowd) + arched centerpiece
    wallRun(-14, -19, 14, -19);
    put('wall_arched', 0, 0, -19, 0);
    // side walls
    wallRun(-15, -19, -15, 7);
    wallRun( 15, -19,  15, 7);
    // corners
    put('wall_corner', -15, 0, -19, 0);
    put('wall_corner',  15, 0, -19, Math.PI/2);
    // entrance gate flanking the ramp (+z), pillars + torches
    put('wall_gated', -3.2, 0, 9.5, 0);
    put('wall_gated',  3.2, 0, 9.5, 0);
    put('pillar', -5.2, 0, 9.5, 0);
    put('pillar',  5.2, 0, 9.5, 0);
    put('pillar', -15, 0, 7, 0);
    put('pillar',  15, 0, 7, 0);
    // mounted torches along the back wall
    [-10.5, -3.5, 3.5, 10.5].forEach(function(x){ put('torch_mounted', x, 2.4, -18.4, 0); });
    // standing torches flanking the entrance
    put('torch', -4.2, 0, 10.5, 0);
    put('torch',  4.2, 0, 10.5, 0);
    // banners on the side walls, facing the ring
    put('banner_red', -14.4, 2.2, -6, Math.PI/2);
    put('banner_red',  14.4, 2.2, -6, -Math.PI/2);
    put('banner_patternA_red', -14.4, 2.2, 0, Math.PI/2);
    put('banner_patternA_red',  14.4, 2.2, 0, -Math.PI/2);
    // entrance floor + staging dressing
    put('floor_tile_large', 0, 0.02, 11, 0);
    put('stairs', -6.5, 0, 10.5, 0.3);
    put('barrel_large', 7.5, 0, 11.5, 0);
    put('barrel_small', 8.4, 0, 10.8, 0);
    put('box_large', -7.8, 0, 11.2, 0.4);
    put('table_small', 6.8, 0, 13.2, -0.3);
    put('stool', -6.2, 0, 12.8, 0);
    put('barrier', 0, 0, 14.5, 0);
  }
};

})();
