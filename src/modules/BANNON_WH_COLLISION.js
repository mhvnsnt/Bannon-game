/* ===== BANNON_WEAPONS_2K — WWE 2K26 weapons + real break states ===== */
/* Mars's order (2026-11-21): pull 2K26's weapon models + REAL break logic
   from the game files and wire breakable weapons into the game.
   - 59 weapons from WWE 2K26 v1.06 (bakedfile01 + bakedfile03 Props/),
     identified by direct catalog join (prop id -> Props/<id>_<name>).
     All 21 Island weapon props identified 21/21 (4 in bf01, 17 in bf03).
   - Registers into the LIVE BANNON_WEAPONS.db (same schema + _2k/_cls) so
     the existing pickup (G) / swing / throw (T) / TLC plumbing works with
     2K26 models. Does NOT replace BANNON_WEAPONS. Does NOT refactor the
     engine. Follows the MDickie weaponize pattern (BANNON_v150.src.html
     ~line 45299).
   - Ladders/tables also register in BANNON_PROPS so climb / reach /
     objective (ladder-match win) work with 2K26 models.
   - BREAK STATE MACHINE (the live system only has intact -> invisible):
     intact -> dented/damaged -> broken -> shattered, per-weapon, driven by
     the 2K26 havok break variants (_b broken, _bb badly broken, _d damaged,
     _o original) that ship in the game files. Chairs bend, then break;
     tables break on slam-through (350N law); ladders break by force.
   - WHAT IS REAL vs PLACEHOLDER (see assets/data/weapons-2k26.json):
     REAL: prop ids, names, file lists, havok break-variant EXISTENCE,
       Island skin mappings, SDB weapon names.
     PLACEHOLDER (labeled, replaceable): integrity numbers + break
       thresholds + damage values. The real numbers live in each prop's
       PropConfig.jsfb + MoveData/Havok/PropsData_BreakSettings.jsfb, which
       decode once the VM extraction lands. The state MACHINE is final; the
       THRESHOLDS are data and swap in without touching this code.
   - The .mcd files carry ONE mesh per prop (the _b/_bb/_d .hkt files are
     Havok physics shapes, not meshes), so dented/damaged visuals are a
     runtime bend (group tilt + squash) — an approximation, documented. */
window.BANNON_WEAPONS_2K = (function(){
  'use strict';

  // ---- the finish: ONE path for pins and submissions ------------------
  function declareFinish(winner, loser, method){
    if (!active || finished) return false;
    if (!winner || !loser) return false;
    var g = gs();
    if (g !== 'fight' && g !== 'pause') return false;
    finished = true;
    finishInfo = { method: method, winner: fnameOf(winner), loser: fnameOf(loser), at: Date.now() };
    note('finish: ' + finishInfo.winner + ' def. ' + finishInfo.loser + ' by ' + method);
    // The win is a FALL, not a KO: clear the KO flag so the MATCHRULES
    // intercept (koWin:false) doesn't misread this declare as a refused
    // KO, and lift the loser to hp 1 so endRound reads 'X TAKES IT'
    // instead of 'X — K.O.'. The fall is the finish; the meter is not.
    try{ loser._koTriggered = false; }catch(e){}
    try{ if (loser.hp != null && loser.hp <= 0) loser.hp = 1; }catch(e){}
    crowdPop(1);
    try{
      var C = window.BANNON_CROWD_2K;
      if (C && typeof C.cheer === 'function') C.cheer();
    }catch(e){}
    var beat = (method === 'PIN') ? PIN_BEAT_MS : SUB_BEAT_MS;
    setTimeout(function(){
      try{
        if (typeof window.declareWinner === 'function'){
          window.declareWinner(winner, loser);
        } else if (typeof window.endRound === 'function'){
          window.endRound(winner);
        } else {
          note('finish FAILED: no declareWinner/endRound');
          return;
        }
      }catch(e){ note('declare error: ' + (e && e.message)); return; }
      // Log-only record: the visible result stays the engine's own
      // 'X TAKES IT' -> 'X WINS' two-beat. No third on-screen call.
      try{
        if (window.BANNON_PRESENT && window.BANNON_PRESENT.log){
          window.BANNON_PRESENT.log(finishInfo.winner + ' WINS BY ' + method,
            finishInfo.loser, { kind: 'result' });
        }
      }catch(e){}
      try{ if (typeof window.addEvent === 'function')
        window.addEvent(finishInfo.winner + ' def. ' + finishInfo.loser + ' by ' +
          (method === 'PIN' ? 'pinfall' : 'submission') + ' (showcase).', 'match'); }catch(e){}
      try{
        window.dispatchEvent(new CustomEvent('bannon:showcase-result',
          { detail: { method: method, winner: finishInfo.winner,
                      loser: finishInfo.loser, at: finishInfo.at } }));
      }catch(e){}
    }, beat);
    return true;
  }

  // ---- finish poll: tapout detection + match-end teardown -------------
  function poll(){
    if (!active) return;
    var g = gs();
    // The match ended by another path (or the player left): stand down.
    if (g === 'roundend' || g === 'winner'){
      if (!finished) note('match ended without a showcase finish (gs=' + g + ')');
      teardown('match-over');
      return;
    }
    if (g !== 'fight' && g !== 'pause'){
      teardown('left-match');
      return;
    }
    // Tapout detection. The submission tick's ONLY hp-reducing outcome
    // is the tapout resolution (hp - 120, or hp = 0 in a SUBMISSION-type
    // match). Escape, rope break and powered-out leave hp untouched, and
    // nothing else can hurt a man mid-hold in a 1v1 with no interference
    // — so a hold that ends with hp down >= 50 IS a tapout. The legacy
    // 'PIN' path through _v77StartSubmission (hp - 180 on resolution)
    // resolves the same way and is reported as a PIN.
    if (subWatch){
      var meter = null;
      try{ meter = document.getElementById('subMeter'); }catch(e){}
      var meterLive = !!(meter && meter._subActive);
      var age = Date.now() - (subWatch.t0 || 0);
      if (!meterLive){
        var v = subWatch.victim, hpNow = (v && v.hp != null) ? v.hp : subWatch.hp0;
        var dropped = subWatch.hp0 - hpNow;
        var type = subWatch.type;
        var a = subWatch.attacker;
        subWatch = null;
        // 'pause' counts: the hold's own tick keeps running while
        // paused, so a resolution landing in that window is still a
        // real tapout — declareFinish accepts both states.
        if (dropped >= 50 && v && (g === 'fight' || g === 'pause')){
          declareFinish(a, v, (type === 'PIN') ? 'PIN' : 'SUBMISSION');
        }
      } else if (age > SUB_WATCH_MAX_MS){
        subWatch = null; // stale — never let a dead watch declare later
      }
    }
  }
  function startPoll(){
    stopPoll();
    pollTimer = setInterval(function(){ try{ poll(); }catch(e){} }, POLL_MS);
  }
  function stopPoll(){
    if (pollTimer){ try{ clearInterval(pollTimer); }catch(e){} pollTimer = null; }
  }

  // ---- teardown: stand the brick down, restore what it borrowed -------
  function teardown(reason){
    stopPoll();
    subWatch = null;
    active = false;
    try{
      if (savedRunIn != null && window.BANNON_BROADCAST &&
          typeof window.BANNON_BROADCAST.runInChance === 'function'){
        window.BANNON_BROADCAST.runInChance(savedRunIn);
      }
    }catch(e){}
    savedRunIn = null;
    try{
      if (savedRules && window.MATCH_RULES){
        window.MATCH_RULES.time = savedRules.time;
        window.MATCH_RULES.rounds = savedRules.rounds;
        window.MATCH_RULES.koWin = savedRules.koWin;
      }
    }catch(e){}
    savedRules = null;
    note('teardown: ' + (reason || 'done'));
  }

  // ---- play: book + start TOXIN vs LOCOMOTIVE -------------------------
  function play(opts){
    opts = opts || {};
    if (!enabled) return { ok: false, reason: 'disabled' };
    if (active) return { ok: false, reason: 'already-active' };
    var g = gs();
    if (g === 'fight' || g === 'pause'){
      return { ok: false, reason: 'match-running',
               detail: 'leave the current match first (gs=' + g + ')' };
    }
    if (typeof window.startFight !== 'function'){
      return { ok: false, reason: 'engine-not-ready',
               detail: 'startFight is not defined yet — the engine is still loading' };
    }
    // 1. PREFLIGHT — both men need a real model row. Fail closed.
    var pf = preflight();
    if (!pf.ok && !opts.allowProcedural){
      var missing = [];
      if (!pf.p1.row) missing.push(P1_KEY);
      if (!pf.p2.row) missing.push(P2_KEY);
      var msg = 'SHOWCASE NOT READY — no real model for ' + missing.join(' + ') +
        ' (perfection PRs not merged yet)';
      note(msg);
      try{ if (typeof window.announce === 'function') announce(msg, 'TOXIN vs LOCOMOTIVE'); }catch(e){}
      try{ if (typeof console !== 'undefined') console.error('[BANNON_SHOWCASE_MATCH] ' + msg); }catch(e){}
      return { ok: false, reason: 'no-model', detail: missing, preflight: pf };
    }
    // 2. THE ROOM — arena, 2K ring, 2K crowd, broadcast camera, no run-ins.
    var arena = opts.arena || DEFAULT_ARENA;
    var room = applyArena(arena, opts.crowdMode || null);
    // 3. MOVESETS — 2K26 source when the registry has one, else engine
    // default. Picked ONCE, never mid-match.
    var movesets = resolveMovesets();
    // 4. RULES — one fall, no time limit, KO off (falls/subs finish, not
    // the meter). Snapshot the player's rules and restore on teardown.
    try{
      var MR = window.MATCH_RULES || (window.MATCH_RULES = {});
      savedRules = { time: MR.time, rounds: MR.rounds, koWin: MR.koWin };
      MR.time = 'INF'; MR.rounds = 'SINGLE'; MR.koWin = false;
    }catch(e){}
    // 5. FINISH HOOKS — the pin/sub declare the engine is missing.
    var hooks = installFinishHooks();
    // 6. BOOK IT — canon keys only. P1 is the player's man (Toxin);
    // demo:true makes it AI vs AI for the video capture.
    var demo = !!opts.demo;
    try{
      window.MATCH_SETUP = {
        p1Name: P1_KEY, p2Name: P2_KEY,
        p1Alt: opts.p1Alt || null, p2Alt: opts.p2Alt || null,
        p1Control: demo ? 'AI' : 'YOU',
        p2Control: demo ? 'AI' : 'CPU',
        matchType: 'ONE_ON_ONE',
        venue: arena
      };
    }catch(e){}
    finished = false; finishInfo = null; bellAt = null; subWatch = null;
    active = true;
    startPoll();
    try{
      window.startFight();
    }catch(e){
      teardown('startFight-error');
      return { ok: false, reason: 'startFight-error', detail: String(e && e.message) };
    }
    // 7. P2 ENTRANCE (opt-in, default off — integration check #1 is
    // whether the walkout already covers P2; firing a second entrance
    // on top of it would double the pyro/tron).
    if (opts.playP2Entrance){
      setTimeout(function(){
        try{
          var fs = fighters_();
          if (active && fs[1] && window.BANNON_ENTRANCE &&
              typeof window.BANNON_ENTRANCE.play === 'function'){
            window.BANNON_ENTRANCE.play(fs[1]);
          }
        }catch(e){}
      }, 1200);
    }
    note('showcase started: TOXIN vs LOCOMOTIVE @ ' + arena + (demo ? ' (AI vs AI)' : ''));
    return { ok: true, arena: arena, demo: demo, room: room,
             movesets: movesets, hooks: hooks, preflight: pf };
  }

  // ---- presentation listeners (additive only — no new on-screen text) -
  // Finisher / signature / near-fall pops ride the existing crowd hook.
  // BANNON_PRESENT already shows the lower-third; this only moves the crowd.
  try{
    window.addEventListener('bannon:announce', function(ev){
      if (!active || !enabled) return;
      try{
        var d = (ev && ev.detail) || {};
        if (d.kind === 'finisher' || d.kind === 'signature'){ crowdPop(0.9); return; }
        if (typeof d.text === 'string' && /^referee: TWO/i.test(d.text)){ crowdPop(0.9); }
      }catch(e){}
    });
  }catch(e){}
  try{
    window.addEventListener('bannon:bell', function(){
      if (!active) return;
      bellAt = Date.now();
      note('bell');
    });
  }catch(e){}

  // ---- menu button (menu only — never over the play area) -------------
  function addMenuButton(){
    if (menuBtn && menuBtn.isConnected) return true;
    try{
      var menu = document.getElementById('mainMenu');
      if (!menu) return false;
      var inner = menu.querySelector('.menu-inner') || menu;
      var b = document.createElement('button');
      b.id = 'showcaseMatchBtn';
      b.textContent = 'SHOWCASE · TOXIN vs LOCOMOTIVE';
      b.title = 'The showcase match — one fall, 2K26 ring + crowd';
      b.style.cssText = 'display:block;margin:12px auto 0 auto;padding:12px 18px;' +
        'background:#0d1a0d;border:1px solid #66ff00;color:#c8ffb0;' +
        'font:bold 13px ui-monospace,Menlo,monospace;letter-spacing:2px;' +
        'border-radius:8px;cursor:pointer;';
      b.addEventListener('click', function(){
        var r = play();
        if (!r.ok && typeof window.announce === 'function'){
          try{ announce('SHOWCASE NOT READY', r.reason); }catch(e){}
        }
      });
      inner.appendChild(b);
      menuBtn = b;
      return true;
    }catch(e){ return false; }
  }
  function removeMenuButton(){
    try{ if (menuBtn && menuBtn.parentNode) menuBtn.parentNode.removeChild(menuBtn); }catch(e){}
    menuBtn = null;
  }
  function armMenu(){
    if (document.readyState === 'loading'){
      document.addEventListener('DOMContentLoaded', function(){ try{ addMenuButton(); }catch(e){} });
    } else {
      addMenuButton();
    }
    // The menu DOM may be built late — one bounded retry.
    setTimeout(function(){ try{ if (enabled) addMenuButton(); }catch(e){} }, 3000);
  }

  // ---- autostart (?showcase=toxin-locomotive[&demo=1]) ----------------
  // Hands-free path for the video capture lane. Opt-in by exact query
  // param only — opening the game normally never auto-starts a match.
  function maybeAutostart(){
    var q = '';
    try{ q = String(window.location && window.location.search || ''); }catch(e){}
    if (q.indexOf('showcase=toxin-locomotive') < 0) return;
    var demo = q.indexOf('demo=1') >= 0;
    var tries = 0;
    (function tick(){
      tries++;
      if (!enabled) return;
      if (typeof window.startFight === 'function' && gs() !== 'fight'){
        var r = play({ demo: demo });
        note('autostart: ' + (r.ok ? 'started' : 'blocked: ' + r.reason));
        return;
      }
      if (tries < 120) setTimeout(tick, 500); // up to 60 s for a slow boot
      else note('autostart: engine never became ready');
    })();
  }

  // ---- public API -------------------------------------------------------
  function status(){
    return {
      version: VERSION, enabled: enabled, active: active,
      finished: finished, finish: finishInfo,
      fighters: { p1: P1_KEY, p2: P2_KEY },
      gameState: gs(), bellAt: bellAt,
      hooksInstalled: hooksInstalled,
      preflight: (function(){ try{ return preflight(); }catch(e){ return null; } })(),
      log: log.slice(-10)
    };
  }
  function setEnabled(v){
    enabled = !!v;
    if (!enabled){
      teardown('disabled');
      removeFinishHooks();
      removeMenuButton();
    } else {
      addMenuButton();
    }
    return enabled;
  }

  window.BANNON_SHOWCASE_MATCH = {
    version: VERSION,
    P1: P1_KEY, P2: P2_KEY,
    play: play,
    stop: function(){ teardown('stopped'); return status(); },
    setEnabled: setEnabled,
    status: status,
    preflight: preflight
  };

  try{ armMenu(); }catch(e){}
  try{ maybeAutostart(); }catch(e){}
  try{
    if (window.MANIFESTO) window.MANIFESTO.register({
      key: 'match.showcase-toxin-locomotive', kind: 'gameplay',
      summary: 'showcase match: TOXIN vs LOCOMOTIVE, one fall, 2K26 ring/crowd, pin + submission finishes that actually declare (the engine pin/sub paths never call declareWinner)',
      call: 'window.BANNON_SHOWCASE_MATCH' });
  }catch(e){}
  try{ console.log('%c[BANNON_SHOWCASE_MATCH] live (UNTESTED design build) — TOXIN vs LOCOMOTIVE via BANNON_SHOWCASE_MATCH.play() or the main-menu button','color:#66ff00'); }catch(e){}
})();
// === BANNON_WH_COLLISION — BEGIN ===
// Shared character-contact core — baked SDF volumes, PhAT-style analytic colliders, PBD friction, self-collision, articulator coupling.
// PROVENANCE: mhvnsnt/western-heart main @ 9c3461db41ff00decc216391ef35fcd8c7e57280 — game/js/collision.js.
//   The WH logic below is VERBATIM apart from the mechanical ESM->IIFE
//   transform (import/export lines removed; see the pull-in lane's
//   transform.py). The BANNON BINDING section at the end is new: the
//   window namespace, kill switches, the {ok, reason} contract and
//   selfTest. Nothing here edits engine code; nothing here replaces
//   BANNON_MOVEMENT / BANNON_ACTIVERAGDOLL / BPHYS.
// MODULE FORM: no <script> tags — spliced raw by scripts/build_web.cjs
//   at <!--@BANNON_MODULES@--> (manifest order; see manifest-patch.json).
// KILL SWITCH: window.BANNON_WH_COLLISION_OFF = true before load installs a stub that
//   reports {ok:false, reason:'off-at-load'}; at runtime .disable()
//   stops the binding layer (pure-math classes stay exported: they are
//   inert without a caller). The hub (BANNON_WH_PHYSICS) also gates
//   every subsystem per frame.
(function(){
'use strict';
var W = (typeof window !== 'undefined') ? window : (typeof globalThis !== 'undefined' ? globalThis : {});
if (W.BANNON_WH_COLLISION){ try{ console.warn('[BANNON_WH_COLLISION] already present — refusing to install twice.'); }catch(e){} return; }
var VERSION = '1.0.0-wh9c3461db';
var _OFF_AT_LOAD = (W.BANNON_WH_COLLISION_OFF === true);
var _enabled = !_OFF_AT_LOAD;
function _warn(){ try{ if (typeof console !== 'undefined' && console.warn) console.warn.apply(console, arguments); }catch(e){} }
function _fail(reason, extra){ var r = { ok:false, reason: reason }; if (extra) for (var k in extra) r[k] = extra[k]; return r; }
function _installStub(reason) {
  W.BANNON_WH_COLLISION = {
    version: VERSION, enabled: false, reason: reason,
    status: function(){ return { ok:false, reason: reason }; },
    selfTest: function(){ return { pass: 0, fail: 1, total: 1, results: [{ name: 'install', ok: false, detail: reason }] }; },
    enable: function(){ return _fail(reason + ' — reload with the flag cleared to install'); },
    disable: function(){ return { ok: true, reason: 'already-off' }; }
  };
}
if (_OFF_AT_LOAD) { _installStub('off-at-load'); return; }
/* ============================================================
   WESTERN HEART — Collision Core (browser / Three.js runtime)

   WHY THIS EXISTS (owner order 2026-11-09): "collision between
   their own bodies... do it the industry standard where they're
   not phasing — when their hair touches their shoulders it sits
   on their shoulders and gets pushed around... doesn't phase
   through their skin — for all the models, starting with Megami,
   but universally across all of them."

   WHAT THE INDUSTRY STANDARD IS (researched 2026-11-09, see
   docs/handoffs/COLLISION-SYSTEM-2026-11-09.md for sources):
   Real-time character contact in production engines is a stack,
   not one trick:
     1. ANALYTIC COLLIDERS fitted to the skeleton — Unreal's
        Physics Asset (PhAT) capsules/spheres per bone and Unity
        Cloth / Magica Cloth 2's sphere+capsule collider sets are
        the runtime contact surface for hair and cloth.
     2. BAKED SIGNED DISTANCE FIELDS — AMD TressFX ships an SDF
        collision mesh (.tfxmesh) per character; Unreal distance
        fields do the same job. The SDF is the high-fidelity
        contact + measurement layer where capsules are too coarse.
     3. XPBD / PBD projection solvers — Macklin et al. 2016 +
        Small Steps (Macklin et al. 2019): positions are PROJECTED
        out of penetration every substep; contact is inelastic
        with friction, so things REST on surfaces instead of
        bouncing or sinking. Our solver already exists
        (game/js/fx/cloth.js, ported from jspdown/cloth, MIT) and
        the spring-bone hair driver (game/js/hair-spring.js);
        this module is the shared collision layer both consume.
     4. SELF-COLLISION by spatial hashing (Müller et al. PBD
        particle collision; Magica Cloth 2 does PointTriangle +
        EdgeEdge — the particle form here is the real-time
        budget version, labelled as such).
     5. FACIAL CONTACT by CONTACT-DRIVEN COUPLING — film/game
        face pipelines (lip-collision de-intersection passes;
        JALI's separation of jaw vs lip drives) resolve tongue /
        lip / teeth contact by DRIVING the jaw and lips from the
        measured penetration, then deflecting the tongue — never
        by letting solids interpenetrate. solveArticulator-
        Coupling() below is that solver, head-agnostic.

   This module is three-free (plain arrays / typed arrays, like
   fx/cloth.js) so it is unit-testable in Node:
   game/js/collision.test.mjs. Three-side adapters live in the
   consumers (hair-spring.js, cloth-hair.js).

   PER-CHARACTER DATA (baked offline, per model — the core is
   shared, the data is not): tools/collision/bake-collision.mjs
   produces, under customization/collision/<character>/:
     - <character>-collision.json — capsule/sphere set fitted
       from the skinned bind pose (bone names + radii + margins)
     - <character>-body.sdf.bin — Int16-quantized SDF grid of the
       bind-pose body (head/torso contact region), baked with the
       game's vendored three-mesh-bvh (MIT) closest-point queries.
   ============================================================ */

/* ---------- small vector helpers (flat xyz arrays) ---------- */
function segClosest(px, py, pz, ax, ay, az, bx, by, bz, out) {
  const abx = bx - ax, aby = by - ay, abz = bz - az;
  const len2 = abx * abx + aby * aby + abz * abz;
  let t = 0;
  if (len2 > 1e-12) {
    t = ((px - ax) * abx + (py - ay) * aby + (pz - az) * abz) / len2;
    t = t < 0 ? 0 : (t > 1 ? 1 : t);
  }
  out[0] = ax + abx * t; out[1] = ay + aby * t; out[2] = az + abz * t;
  return t;
}

/* ============================================================
   BodySDF — baked signed-distance volume.

   Grid: regular lattice, `origin` = world position of voxel
   (0,0,0)'s CENTRE in the bake frame, `voxel` = spacing (m),
   dims [nx, ny, nz]. Data is Int16 quantized: metres = raw *
   quant. Sign: negative INSIDE the body, positive outside
   (three-mesh-bvh closest-point + closest-face-normal sign,
   validated at bake time; see bake-collision.mjs).
   Sampling is trilinear; the gradient is the trilinear
   gradient's finite-difference form (central differences of
   the sampled field), normalized by the caller as needed.
   Points outside the grid return the distance to the grid box
   plus the clamped sample — the standard "SDF falls off to
   Euclidean outside" approximation, so far points still get a
   sane outward direction from the gradient.
   ============================================================ */
class BodySDF {
  constructor(meta, data) {
    this.origin = meta.origin;         // [x,y,z]
    this.voxel = meta.voxel;           // metres
    this.dims = meta.dims;             // [nx,ny,nz]
    this.quant = meta.quant || 1;      // metres per Int16 unit (1 for float data)
    this.data = data;                  // Int16Array or Float32Array, x-fastest
    const [nx, ny, nz] = this.dims;
    this.maxX = this.origin[0] + (nx - 1) * this.voxel;
    this.maxY = this.origin[1] + (ny - 1) * this.voxel;
    this.maxZ = this.origin[2] + (nz - 1) * this.voxel;
  }

  _at(ix, iy, iz) {
    const [nx, ny] = this.dims;
    return this.data[ix + nx * (iy + ny * iz)] * this.quant;
  }

  /** Signed distance (metres) at a point in the bake frame. */
  sample(x, y, z) {
    const [nx, ny, nz] = this.dims;
    const v = this.voxel;
    // clamp into the lattice for the field value
    let gx = (x - this.origin[0]) / v, gy = (y - this.origin[1]) / v, gz = (z - this.origin[2]) / v;
    const cx = Math.min(Math.max(gx, 0), nx - 1), cy = Math.min(Math.max(gy, 0), ny - 1), cz = Math.min(Math.max(gz, 0), nz - 1);
    const x0 = Math.floor(cx), y0 = Math.floor(cy), z0 = Math.floor(cz);
    const x1 = Math.min(x0 + 1, nx - 1), y1 = Math.min(y0 + 1, ny - 1), z1 = Math.min(z0 + 1, nz - 1);
    const fx = cx - x0, fy = cy - y0, fz = cz - z0;
    const c000 = this._at(x0, y0, z0), c100 = this._at(x1, y0, z0);
    const c010 = this._at(x0, y1, z0), c110 = this._at(x1, y1, z0);
    const c001 = this._at(x0, y0, z1), c101 = this._at(x1, y0, z1);
    const c011 = this._at(x0, y1, z1), c111 = this._at(x1, y1, z1);
    const x00 = c000 + (c100 - c000) * fx, x10 = c010 + (c110 - c010) * fx;
    const x01 = c001 + (c101 - c001) * fx, x11 = c011 + (c111 - c011) * fx;
    const y0v = x00 + (x10 - x00) * fy, y1v = x01 + (x11 - x01) * fy;
    let d = y0v + (y1v - y0v) * fz;
    // outside the lattice: add the Euclidean distance to the box
    if (gx < 0 || gy < 0 || gz < 0 || gx > nx - 1 || gy > ny - 1 || gz > nz - 1) {
      const dx = Math.max(this.origin[0] - x, 0, x - this.maxX);
      const dy = Math.max(this.origin[1] - y, 0, y - this.maxY);
      const dz = Math.max(this.origin[2] - z, 0, z - this.maxZ);
      d += Math.sqrt(dx * dx + dy * dy + dz * dz);
    }
    return d;
  }

  /** Gradient (unnormalized) at a point; writes into out[3]. */
  gradient(x, y, z, out) {
    const h = this.voxel;
    out[0] = this.sample(x + h, y, z) - this.sample(x - h, y, z);
    out[1] = this.sample(x, y + h, z) - this.sample(x, y - h, z);
    out[2] = this.sample(x, y, z + h) - this.sample(x, y, z - h);
    return out;
  }

  /** Project a point out of the volume: if sample(p) < margin,
      move p along the gradient to the margin iso-surface.
      p is a mutable [x,y,z]. Returns penetration depth resolved
      (0 when no contact). maxIter guards degenerate gradients. */
  project(p, margin = 0, maxIter = 3) {
    let resolved = 0;
    const g = [0, 0, 0];
    for (let i = 0; i < maxIter; i++) {
      const d = this.sample(p[0], p[1], p[2]);
      const pen = margin - d;
      if (pen <= 0) break;
      this.gradient(p[0], p[1], p[2], g);
      const gl = Math.sqrt(g[0] * g[0] + g[1] * g[1] + g[2] * g[2]);
      if (gl < 1e-9) break;
      const s = pen / gl;
      p[0] += g[0] * s; p[1] += g[1] * s; p[2] += g[2] * s;
      resolved += pen;
    }
    return resolved;
  }

  /** Serialize the header (data ships as a separate .bin). */
  static headerFromJSON(json) {
    return {
      origin: json.origin, voxel: json.voxel, dims: json.dims,
      quant: json.quant, format: json.format || 'int16',
    };
  }
}

/* ============================================================
   Analytic colliders — the PhAT-style layer.
   A collider set is fitted ONCE per character (bake) as bone-
   relative data, then posed per frame by the consumer:
     { type:'sphere',  bone, offset:[x,y,z] (bone-local), radius, margin, friction }
     { type:'capsule', boneA, boneB, radius, margin, friction }
   The posed forms used by the solver are plain world-space
   values: sphere {c:[x,y,z], r}, capsule {a:[x,y,z], b:[x,y,z], r}
   with r = radius + margin (margin = the simulated thing's own
   radius, e.g. hair strand/clump thickness).
   ============================================================ */

/** Project point p out of a posed sphere. Returns depth or 0.
    On contact, `normal` (if given) receives the unit normal. */
function collideSphere(p, c, r, normal) {
  const dx = p[0] - c[0], dy = p[1] - c[1], dz = p[2] - c[2];
  const d2 = dx * dx + dy * dy + dz * dz;
  if (d2 >= r * r) return 0;
  const d = Math.sqrt(d2);
  if (d < 1e-9) { // dead centre: push up arbitrarily
    p[1] = c[1] + r;
    if (normal) { normal[0] = 0; normal[1] = 1; normal[2] = 0; }
    return r;
  }
  const s = r / d;
  p[0] = c[0] + dx * s; p[1] = c[1] + dy * s; p[2] = c[2] + dz * s;
  if (normal) { normal[0] = dx / d; normal[1] = dy / d; normal[2] = dz / d; }
  return r - d;
}

/** Project point p out of a posed capsule (segment a-b, radius r). */
function collideCapsule(p, a, b, r, normal) {
  const q = [0, 0, 0];
  segClosest(p[0], p[1], p[2], a[0], a[1], a[2], b[0], b[1], b[2], q);
  return collideSphere(p, q, r, normal);
}

/** Friction for a verlet particle: given current pos p, previous
    pos prev, and a contact normal n, remove the into-surface
    velocity and scale the tangential velocity by (1 - mu).
    This is what makes hair REST and DRAG on a shoulder instead
    of skating off it (inelastic contact, Müller PBD friction).
    Mutates prev (velocity is implicit: v = p - prev). */
function applyContactFriction(p, prev, n, mu) {
  let vx = p[0] - prev[0], vy = p[1] - prev[1], vz = p[2] - prev[2];
  const vn = vx * n[0] + vy * n[1] + vz * n[2];
  // tangential component
  let tx = vx - vn * n[0], ty = vy - vn * n[1], tz = vz - vn * n[2];
  const keep = 1 - Math.min(Math.max(mu, 0), 1);
  tx *= keep; ty *= keep; tz *= keep;
  // normal velocity: contact is inelastic — no bounce, no sink
  const nnx = vn > 0 ? vn * n[0] : 0, nny = vn > 0 ? vn * n[1] : 0, nnz = vn > 0 ? vn * n[2] : 0;
  vx = tx + nnx; vy = ty + nny; vz = tz + nnz;
  prev[0] = p[0] - vx; prev[1] = p[1] - vy; prev[2] = p[2] - vz;
}

/* ============================================================
   SelfCollider — spatial-hash particle self-collision.
   The real-time form of PBD self-collision (Müller et al.
   2007 §4.4; every production cloth since): particles within
   `minDist` of each other are pushed apart symmetrically,
   weighted by inverse mass. Topological neighbours (particles
   joined by a constraint) are excluded via `skipPairs`, the
   standard practice — their distance is the constraint's job.
   Deterministic: particles are visited in index order.
   NOTE (honest scope): this is PARTICLE self-collision. The
   film/Magica high end uses PointTriangle + EdgeEdge contacts;
   particle form is the real-time budget version and is what
   ships in games at 60 fps.
   ============================================================ */
class SelfCollider {
  constructor(minDist) {
    this.minDist = minDist;
    this.cell = minDist;
    this.map = new Map();
  }

  _key(ix, iy, iz) { return ix + ',' + iy + ',' + iz; }

  /** pos: Float32Array xyz; invMass: Float32Array.
      skipPairs: Set of "i_j" (i<j) or null. Mutates pos.
      Returns the number of pairs resolved. */
  collide(pos, invMass, skipPairs = null, iterations = 1) {
    const n = Math.floor(pos.length / 3);
    const cell = this.cell, md = this.minDist, md2 = md * md;
    let resolved = 0;
    for (let it = 0; it < iterations; it++) {
      this.map.clear();
      for (let i = 0; i < n; i++) {
        const ix = Math.floor(pos[i * 3] / cell), iy = Math.floor(pos[i * 3 + 1] / cell), iz = Math.floor(pos[i * 3 + 2] / cell);
        const k = this._key(ix, iy, iz);
        let arr = this.map.get(k);
        if (!arr) { arr = []; this.map.set(k, arr); }
        arr.push(i);
      }
      for (let i = 0; i < n; i++) {
        // NOTE: a pinned particle (invMass 0) still takes part in
        // pair tests as the LOWER index — its partner must receive
        // the full push. Skipping pinned i here would drop the pair.
        const px = pos[i * 3], py = pos[i * 3 + 1], pz = pos[i * 3 + 2];
        const cx = Math.floor(px / cell), cy = Math.floor(py / cell), cz = Math.floor(pz / cell);
        for (let ox = -1; ox <= 1; ox++) for (let oy = -1; oy <= 1; oy++) for (let oz = -1; oz <= 1; oz++) {
          const arr = this.map.get(this._key(cx + ox, cy + oy, cz + oz));
          if (!arr) continue;
          for (let a = 0; a < arr.length; a++) {
            const j = arr[a];
            if (j <= i) continue;
            if (skipPairs && skipPairs.has(i + '_' + j)) continue;
            const wj = invMass[j];
            const dx = pos[j * 3] - pos[i * 3], dy = pos[j * 3 + 1] - pos[i * 3 + 1], dz = pos[j * 3 + 2] - pos[i * 3 + 2];
            const d2 = dx * dx + dy * dy + dz * dz;
            if (d2 >= md2 || d2 < 1e-12) continue;
            const d = Math.sqrt(d2);
            const wi = invMass[i], wsum = wi + wj;
            if (wsum <= 0) continue;
            const push = (md - d) / d;
            const si = push * (wi / wsum), sj = push * (wj / wsum);
            pos[i * 3] -= dx * si; pos[i * 3 + 1] -= dy * si; pos[i * 3 + 2] -= dz * si;
            pos[j * 3] += dx * sj; pos[j * 3 + 1] += dy * sj; pos[j * 3 + 2] += dz * sj;
            resolved++;
          }
        }
      }
    }
    return resolved;
  }
}

/* ============================================================
   Articulator coupling — tongue / lips / teeth / jaw (Phase C).

   The production pattern (film lip-collision de-intersection
   passes; JALI's independent jaw vs lip drive spaces): the
   mouth's solids (teeth, gums, lips) form a signed-distance
   volume IN HEAD SPACE that DEFORMS with the drives — jaw angle
   drops the lower assembly, lip drives part the lips. Given a
   set of tongue sample points (head space) that an animation
   wants to place:
     1. measure penetration against the volume at current drives
     2. convert the worst regional penetration into drive
        changes (jaw opens, lips part) — the BODY makes room
     3. deflect the tongue points out along the SDF gradient —
        the TONGUE yields where the drives cannot
   iterated to a fixed point. Nothing interpenetrates at the
   end: either the mouth made room, or the tongue moved.

   Head-agnostic by design: the caller supplies
     sample(x,y,z,drives) -> signed distance (neg = inside solid)
     gradient(x,y,z,drives,out)
     classify(x,y,z) -> 'lower' | 'upper' | 'other'
        (which assembly a contact belongs to — from the bake's
        region segmentation; lower = jaw-driven, upper = lip)
   drives = { jaw: radians, lipLower: metres, lipUpper: metres }
   with limits passed in opts. Returns final drives + stats.
   ============================================================ */
function solveArticulatorCoupling(points, oracle, drives, opts = {}) {
  const margin = opts.margin ?? 0.0015;
  const iterations = opts.iterations ?? 4;
  const jawMax = opts.jawMax ?? 0.55;          // rad (~31°)
  const jawLever = opts.jawLever ?? 0.085;     // m: jaw rotation -> incisor drop per rad
  const lipLowerMax = opts.lipLowerMax ?? 0.02;
  const lipUpperMax = opts.lipUpperMax ?? 0.015;
  const d = { jaw: drives.jaw || 0, lipLower: drives.lipLower || 0, lipUpper: drives.lipUpper || 0 };
  const n = Math.floor(points.length / 3);
  const g = [0, 0, 0];
  const stats = { initialPen: 0, residualPen: 0, contacts: 0 };

  const worstInRegion = (region) => {
    let worst = 0;
    for (let i = 0; i < n; i++) {
      const x = points[i * 3], y = points[i * 3 + 1], z = points[i * 3 + 2];
      if (oracle.classify(x, y, z) !== region) continue;
      const pen = margin - oracle.sample(x, y, z, d);
      if (pen > worst) worst = pen;
    }
    return worst;
  };

  // initial measure
  for (let i = 0; i < n; i++) {
    const pen = margin - oracle.sample(points[i * 3], points[i * 3 + 1], points[i * 3 + 2], d);
    if (pen > stats.initialPen) stats.initialPen = pen;
    if (pen > 0) stats.contacts++;
  }

  for (let it = 0; it < iterations; it++) {
    // 1) drives make room: lower contacts open the jaw first,
    //    then part the lower lip; upper contacts part the upper lip.
    const penLower = worstInRegion('lower');
    if (penLower > 0) {
      const jawRoom = Math.max(0, (jawMax - d.jaw)) * jawLever;
      const useJaw = Math.min(penLower, jawRoom);
      d.jaw += useJaw / jawLever;
      const rest = penLower - useJaw;
      if (rest > 0) d.lipLower = Math.min(lipLowerMax, d.lipLower + rest);
    }
    const penUpper = worstInRegion('upper');
    if (penUpper > 0) d.lipUpper = Math.min(lipUpperMax, d.lipUpper + penUpper);
    // 2) the tongue yields: project every penetrating point out
    for (let i = 0; i < n; i++) {
      const p = [points[i * 3], points[i * 3 + 1], points[i * 3 + 2]];
      for (let k = 0; k < 3; k++) {
        const pen = margin - oracle.sample(p[0], p[1], p[2], d);
        if (pen <= 0) break;
        oracle.gradient(p[0], p[1], p[2], d, g);
        const gl = Math.sqrt(g[0] * g[0] + g[1] * g[1] + g[2] * g[2]);
        if (gl < 1e-9) break;
        const s = pen / gl;
        p[0] += g[0] * s; p[1] += g[1] * s; p[2] += g[2] * s;
      }
      points[i * 3] = p[0]; points[i * 3 + 1] = p[1]; points[i * 3 + 2] = p[2];
    }
  }

  for (let i = 0; i < n; i++) {
    const pen = margin - oracle.sample(points[i * 3], points[i * 3 + 1], points[i * 3 + 2], d);
    if (pen > stats.residualPen) stats.residualPen = pen;
  }
  return { drives: d, stats };
}

/* --- BANNON BINDING --- */
// Shared character-contact core — baked SDF volumes, PhAT-style analytic colliders, PBD friction, self-collision, articulator coupling.
var _stats = { installedAt: 0 };
try{ _stats.installedAt = Date.now(); }catch(e){}

function status(){
  return { ok: true, enabled: _enabled, version: VERSION,
    exports: ['BodySDF', 'collideSphere', 'collideCapsule', 'applyContactFriction', 'SelfCollider', 'solveArticulatorCoupling'] };
}

/* selfTest — the WH collision suite (game/js/collision.test.mjs, 11 checks)
   adapted to the brick's {pass, fail, total, results} shape. Pure math, no
   THREE, no DOM: runs in node and in the browser identically. */
function selfTest(){
  var results = [];
  function chk(name, ok, detail){ results.push({ name: name, ok: !!ok, detail: detail || '' }); }
  function bakeSphereSDF(){
    var dims = [24, 24, 24], voxel = 0.02, origin = [-0.23, -0.23, -0.23];
    var data = new Int16Array(dims[0] * dims[1] * dims[2]);
    var quant = 0.0005, R = 0.15, i = 0;
    for (var z = 0; z < dims[2]; z++) for (var y = 0; y < dims[1]; y++) for (var x = 0; x < dims[0]; x++) {
      var px = origin[0] + x * voxel, py = origin[1] + y * voxel, pz = origin[2] + z * voxel;
      var d = Math.sqrt(px * px + py * py + pz * pz) - R;
      data[i++] = Math.round(d / quant);
    }
    return new BodySDF({ origin: origin, voxel: voxel, dims: dims, quant: quant }, data);
  }
  function boxSDF(x, y, z, cx, cy, cz, hx, hy, hz){
    var dx = Math.abs(x - cx) - hx, dy = Math.abs(y - cy) - hy, dz = Math.abs(z - cz) - hz;
    var ax = Math.max(dx, 0), ay = Math.max(dy, 0), az = Math.max(dz, 0);
    var outside = Math.sqrt(ax * ax + ay * ay + az * az);
    var inside = Math.min(Math.max(dx, Math.max(dy, dz)), 0);
    return outside + inside;
  }
  function makeMouthOracle(){
    var solids = function(drives){
      var drop = drives.jaw * 0.085 + drives.lipLower;
      return [
        { c: [0, 0.009, 0.010], h: [0.020, 0.005, 0.020], region: 'upper' },
        { c: [0, -0.009 - drives.jaw * 0.085, 0.010], h: [0.020, 0.005, 0.020], region: 'lower' },
        { c: [0, 0.003 + drives.lipUpper, 0.032], h: [0.022, 0.005, 0.004], region: 'upper' },
        { c: [0, -0.003 - drop, 0.032], h: [0.022, 0.005, 0.004], region: 'lower' }
      ];
    };
    return {
      sample: function(x, y, z, drives){
        var d = Infinity, s = solids(drives);
        for (var i = 0; i < s.length; i++) d = Math.min(d, boxSDF(x, y, z, s[i].c[0], s[i].c[1], s[i].c[2], s[i].h[0], s[i].h[1], s[i].h[2]));
        return d;
      },
      gradient: function(x, y, z, drives, out){
        var h = 0.0005;
        out[0] = this.sample(x + h, y, z, drives) - this.sample(x - h, y, z, drives);
        out[1] = this.sample(x, y + h, z, drives) - this.sample(x, y - h, z, drives);
        out[2] = this.sample(x, y, z + h, drives) - this.sample(x, y, z - h, drives);
      },
      classify: function(x, y, z){
        var best = Infinity, region = 'other', s = solids({ jaw: 0, lipLower: 0, lipUpper: 0 });
        for (var i = 0; i < s.length; i++) {
          var d = boxSDF(x, y, z, s[i].c[0], s[i].c[1], s[i].c[2], s[i].h[0], s[i].h[1], s[i].h[2]);
          if (d < best) { best = d; region = s[i].region; }
        }
        return best < 0.004 ? region : 'other';
      }
    };
  }
  try{
    var sdf = bakeSphereSDF();
    chk('BodySDF sample tracks analytic sphere', Math.abs(sdf.sample(0.2, 0, 0) - 0.05) < 0.004 && Math.abs(sdf.sample(0.1, 0, 0) + 0.05) < 0.004,
      's(0.2)=' + sdf.sample(0.2, 0, 0).toFixed(4) + ' s(0.1)=' + sdf.sample(0.1, 0, 0).toFixed(4));
    chk('BodySDF far-outside falloff grows', sdf.sample(2, 0, 0) > sdf.sample(0.5, 0, 0));
  }catch(e){ chk('BodySDF sample', false, String(e)); }
  try{
    var sdf2 = bakeSphereSDF();
    var p = [0.05, 0.02, 0.0];
    var resolved = sdf2.project(p, 0.004);
    var r = Math.sqrt(p[0] * p[0] + p[1] * p[1] + p[2] * p[2]);
    chk('BodySDF.project escapes the solid', resolved > 0.09 && r > 0.15, 'resolved=' + resolved.toFixed(3) + ' r=' + r.toFixed(3));
  }catch(e){ chk('BodySDF.project', false, String(e)); }
  try{
    var sdf3 = bakeSphereSDF();
    var p3 = [0.3, 0.1, 0.0];
    chk('BodySDF.project leaves outside points alone', sdf3.project(p3, 0.002) === 0 && p3[0] === 0.3 && p3[1] === 0.1);
  }catch(e){ chk('BodySDF.project outside', false, String(e)); }
  try{
    var p4 = [0.05, 0.5, 0.0], n4 = [0, 0, 0];
    var d4 = collideCapsule(p4, [0, 0, 0], [0, 1, 0], 0.1, n4);
    chk('collideCapsule pushes radially out', Math.abs(d4 - 0.05) < 1e-9 && Math.abs(p4[0] - 0.1) < 1e-9 && Math.abs(n4[0] - 1) < 1e-9);
  }catch(e){ chk('collideCapsule', false, String(e)); }
  try{
    var p5 = [0.0, 1.05, 0.0];
    var d5 = collideCapsule(p5, [0, 0, 0], [0, 1, 0], 0.1, null);
    chk('collideCapsule cap end measures to end sphere', Math.abs(d5 - 0.05) < 1e-9 && Math.abs(p5[1] - 1.1) < 1e-9);
  }catch(e){ chk('collideCapsule cap', false, String(e)); }
  try{
    var p6 = [1, 0, 0];
    chk('collideSphere outside is a no-op', collideSphere(p6, [0, 0, 0], 0.5, null) === 0 && p6[0] === 1);
  }catch(e){ chk('collideSphere', false, String(e)); }
  try{
    var pf = [0, 0, 0], prevf = [-0.01, 0.004, 0];
    applyContactFriction(pf, prevf, [0, 1, 0], 0.5);
    var vx = pf[0] - prevf[0], vy = pf[1] - prevf[1];
    chk('applyContactFriction damps tangential, kills sink', Math.abs(vx - 0.005) < 1e-9 && Math.abs(vy) < 1e-9, 'vx=' + vx.toFixed(4) + ' vy=' + vy.toFixed(4));
  }catch(e){ chk('applyContactFriction', false, String(e)); }
  try{
    var pos = new Float32Array([0, 0, 0, 0.004, 0, 0, 0.2, 0, 0]);
    var inv = new Float32Array([1, 1, 1]);
    var sc = new SelfCollider(0.01);
    var res = sc.collide(pos, inv, null, 2);
    chk('SelfCollider separates to minDist', res > 0 && Math.abs(pos[3] - pos[0]) >= 0.0099 && Math.abs(pos[6] - 0.2) < 1e-6);
  }catch(e){ chk('SelfCollider', false, String(e)); }
  try{
    var pos2 = new Float32Array([0, 0, 0, 0.004, 0, 0]);
    var inv2 = new Float32Array([0, 1]);
    var sc2 = new SelfCollider(0.01);
    sc2.collide(pos2, inv2, null, 1);
    var pinnedOk = pos2[0] === 0 && Math.abs(pos2[3] - 0.01) < 1e-5;
    var pos3 = new Float32Array([0, 0, 0, 0.004, 0, 0]);
    sc2.collide(pos3, new Float32Array([1, 1]), new Set(['0_1']), 1);
    chk('SelfCollider pins + skipPairs', pinnedOk && Math.abs(pos3[3] - 0.004) < 1e-6);
  }catch(e){ chk('SelfCollider pins', false, String(e)); }
  try{
    var oracle = makeMouthOracle();
    var pts = [];
    for (var i = 0; i <= 10; i++) pts.push(0, 0.0015, -0.005 + i * 0.006);
    for (var j = 0; j <= 10; j++) pts.push(0, -0.0015, -0.005 + j * 0.006);
    var out = solveArticulatorCoupling(new Float32Array(pts), oracle, { jaw: 0, lipLower: 0, lipUpper: 0 }, { margin: 0.0015 });
    chk('articulator coupling ends penetration-free',
      out.stats.initialPen > 0.003 && (out.drives.jaw > 0.005 || out.drives.lipLower > 0.002) && out.stats.residualPen <= 0.0005,
      'initial=' + out.stats.initialPen.toFixed(4) + ' residual=' + out.stats.residualPen.toFixed(5) + ' jaw=' + out.drives.jaw.toFixed(3));
  }catch(e){ chk('articulator coupling', false, String(e)); }
  try{
    var oracle2 = makeMouthOracle();
    var out2 = solveArticulatorCoupling(new Float32Array([0, 0, -0.01, 0, -0.001, 0.0, 0, 0.001, -0.02]), oracle2, { jaw: 0.1, lipLower: 0, lipUpper: 0 }, { margin: 0.001 });
    chk('articulator coupling leaves a resting tongue alone', out2.stats.initialPen === 0 && out2.drives.jaw === 0.1 && out2.stats.residualPen === 0);
  }catch(e){ chk('articulator coupling rest', false, String(e)); }
  var pass = 0;
  for (var k = 0; k < results.length; k++) if (results[k].ok) pass++;
  return { pass: pass, fail: results.length - pass, total: results.length, results: results };
}

var NS = {
  version: VERSION,
  enabled: _enabled,
  BodySDF: BodySDF,
  collideSphere: collideSphere,
  collideCapsule: collideCapsule,
  applyContactFriction: applyContactFriction,
  SelfCollider: SelfCollider,
  solveArticulatorCoupling: solveArticulatorCoupling,
  stats: _stats,
  status: status,
  selfTest: selfTest,
  enable: function(){ _enabled = true; NS.enabled = true; return { ok: true }; },
  disable: function(){ _enabled = false; NS.enabled = false; return { ok: true }; }
};
W.BANNON_WH_COLLISION = NS;

})();
// === BANNON_WH_COLLISION — END ===
