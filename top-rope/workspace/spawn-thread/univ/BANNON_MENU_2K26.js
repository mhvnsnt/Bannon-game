/* ===== BANNON_MENU_2K26 — 2K26-structure mobile menu (hub-and-spoke) =====
 * Mars's order (2026-11-23 ~09:49, replying to the v3 menu screenshot): our menu
 * options + layout need to be more like WWE 2K26's layout but for mobile — swap
 * screens, things on different screens so they don't clutter the screen, a
 * background preview of the match and how you set it up, professional looking —
 * our game, done the way 2K26's code and files do their menus.
 *
 * STRUCTURE (ported from 2K26's own menu tables — a MainMenu hub + one submenu
 * table per screen, proven by the CAK catalogs; spec: docs/BANNON-MENU-2K26.md):
 *   HOME (hero + PLAY / QUICK FIGHT + 4 mode tiles, nothing else)
 *    ├─ PLAY → MODE SELECT (existing #playMenu) → EXHIBITION → ROSTER SELECT
 *    │    (existing #charSelect) → MATCH SETUP (new, preview-dock) → START MATCH
 *    ├─ CREATION SUITE (new screen — the 16 creation tiles, grouped)
 *    ├─ UNIVERSE (existing #universePanel) · ROSTER (existing roster tab)
 *    └─ OPTIONS (new screen — the jukebox controls)
 *
 * SEAMS (all CALL, none EDIT — combat + match-flow bricks are owned by open
 * PRs #438/#450 and are never touched here):
 *   - Match start: a deferred outermost wrap of window.startFight intercepts
 *     the FIRST real (non-preview) startFight while the select screen is open
 *     and opens MATCH SETUP instead. MATCH_SETUP is already fully written by
 *     the select screen's own FIGHT handler before it calls startFight, so the
 *     setup screen reads the real picks (names, alts, p3/p4, controls,
 *     matchType, stage, payback, manager) — nothing is re-derived. START MATCH
 *     calls window.startFight() with the flag cleared, so the full wrapper
 *     chain (playability gate, multi-man spawn, voice, jukebox, …) runs
 *     exactly as if FIGHT had been pressed. Preview builds (__PREVIEW_BUILD)
 *     and non-Exhibition starts (rematch, God Within) pass through untouched.
 *   - Arena/fighter preview: the select screen's spawnPreview() already built
 *     the two fighters standing in the ring; MATCH SETUP is a preview-dock
 *     overlay, so that live scene shows above the setup panel. Arena changes
 *     re-run the existing buildArena() (the moved btnArena handler does it).
 *   - Floating tools: the menu screens hide every floating toggle (MOVES,
 *     ANIMS, MOCAP, CREATE, PHYSICS, FORGE); each one gets a tile on the
 *     Creation Suite screen that clicks the hidden control programmatically —
 *     the panels still open, nothing is lost. The in-match PAUSE button is NOT
 *     hidden during play (a body class gates it to menu screens only).
 *   - The CREATE-A-ARENA / CREATE-A-SHOW floating buttons keep their
 *     menu-only visibility rule and gain tiles on the Creation Suite screen.
 *
 * This module is spliced at <!--@BANNON_MODULES@--> by scripts/build_web.cjs
 * (manifest order: last, appended after BANNON_AUDIO_2K26). Until the src/dist
 * reconcile lands, the dist carries a byte-identical hand-splice (the
 * canon-alias precedent — see the manifest entry).
 */
window.BANNON_MENU_2K26 = (function(){
  'use strict';
  if (window.__menu2k26Loaded) return window.BANNON_MENU_2K26 || {};
  window.__menu2k26Loaded = true;

  function el(id){ return document.getElementById(id); }
  function on(id, ev, fn){ var b = el(id); if (b) b.addEventListener(ev, fn); }
  function clickEl(id){ var b = el(id); if (b) { try { b.click(); } catch(e){} } return !!b; }

  // ── 0. register the new screens with the existing show()/hideAll() manager ──
  // show() adds preview-dock to PREVIEW_OVERLAYS when fighters exist — that is
  // what makes MATCH SETUP show the live scene above the panel.
  var NEW_SCREENS = ['matchSetup', 'creationSuite', 'optionsMenu'];
  try {
    if (typeof OVERLAYS !== 'undefined') NEW_SCREENS.forEach(function(id){ if (OVERLAYS.indexOf(id) < 0) OVERLAYS.push(id); });
    if (typeof PREVIEW_OVERLAYS !== 'undefined' && PREVIEW_OVERLAYS.indexOf('matchSetup') < 0) PREVIEW_OVERLAYS.push('matchSetup');
  } catch(e){}

  function showScreen(id){
    try {
      var pm = el('playMenu'); if (pm) pm.classList.add('hidden');   // playMenu is not in OVERLAYS; never leave it under a new screen
      if (typeof show === 'function') { show(id); return; }
    } catch(e){}
    NEW_SCREENS.concat(['mainMenu','playMenu','pauseMenu','winnerMenu','universePanel']).forEach(function(x){
      var n = el(x); if (n) n.classList.add('hidden');
    });
    var t = el(id); if (t) t.classList.remove('hidden');
  }

  // ── 1. CSS (injected; the src/dist edits are markup only) ──
  var CSS = [
    /* floating tools: hidden everywhere; opened from Creation Suite tiles instead (panels still open — programmatic .click() works on hidden controls) */
    '#moveLibToggle,#fbxImpToggle,#mcStudioBtn,#cawBtn,#ap-chip,#movesBtn,#btnMenuTools,#surgeon-toggle,#mocapPill{display:none !important;}',
    /* the physics panel's gear tab only — the panel body still opens from the PHYSICS tile */
    '#bphysPanel > button{display:none !important;}',
    /* the in-match PAUSE button hides only while a menu screen is up (body class, §2) */
    'body.menu2k26-menu-open #topRightBtns{display:none !important;}',
    /* the version badge hides on menus too (it stays in-match, where it is HUD chrome) */
    'body.menu2k26-menu-open #ver-badge{display:none !important;}',
    /* the freecam button hides while MATCH SETUP is open: show() displays it for every
       PREVIEW_OVERLAY, but the setup preview is a fixed-angle 2K-style view, not a model
       orbit — the floating camera button is clutter there. (It stays available on the
       creator/modelLab/studio preview overlays, where orbiting is the point.) */
    'body:has(#matchSetup:not(.hidden)) #freecamBtn{display:none !important;}',
    /* the OPPONENT button is a Quick Fight setting (it cycles the default AI opponent), not a
       setup control — the setup's fighters come from the roster picks (MATCH_SETUP.p1/p2Name),
       so showing it here reads as a stale, misleading opponent. It stays in the DOM (the
       engine wires it non-null-guarded at load) but is never shown in the setup screen. */
    '#matchSetup #btnOpp{display:none !important;}',
    /* 2k26 theme (the default menu theme) extended to the new screens — same gradient as #mainMenu */
    'body[data-ui-menu="2k26"] #matchSetup,body[data-ui-menu="2k26"] #creationSuite,body[data-ui-menu="2k26"] #optionsMenu{background:linear-gradient(180deg,#14141f 0%,#0a0a0f 55%,#050508 100%);}',
    /* hub mode tiles: 2x2 */
    '#hubModes{display:grid;grid-template-columns:1fr 1fr;gap:10px;max-width:340px;margin:14px auto 0;}',
    '#hubModes .hub-tile{aspect-ratio:auto;min-height:76px;}',
    /* creation suite: grouped 4-col grids — 26 tiles (16 + 10 tool) fit one 412x915 viewport at 4 cols (3 cols overflowed: 19 tiles already measured exactly 915px, and 26 need 10 rows at 3 cols vs 8 at 4). The !important display beats the UI brick's 300ms straggler tick, which sets inline display:none on #btnMainStudio. */
    '.cs-group-title{font-family:var(--f-ui);font-size:10px;letter-spacing:4px;color:rgba(255,215,0,.65);margin:12px auto 0;}',
    '#creationSuite .hub-grid{grid-template-columns:repeat(4,1fr);gap:6px;margin:6px auto 0;}',
    '#creationSuite .hub-tile{display:flex !important;min-height:64px;padding:6px 3px;}',
    '#creationSuite .hub-tile .hub-ico{font-size:20px;}',
    '#creationSuite .hub-tile .hub-lbl{font-size:11px;letter-spacing:1px;}',
    /* match setup tabs */
    '.ms-tabs{display:flex;gap:8px;justify-content:center;margin:10px 0 12px;}',
    '.ms-tab{font-family:"Bebas Neue";font-size:15px;letter-spacing:3px;padding:8px 16px;background:rgba(30,10,0,.6);color:#c9b98a;border:1px solid rgba(255,120,0,.35);cursor:pointer;border-radius:8px;}',
    '.ms-tab.active{background:linear-gradient(120deg,var(--blood),var(--fire));color:var(--gold);border-color:var(--gold);}',
    '.ms-tabpanel{display:none;}',
    '.ms-tabpanel.active{display:block;}',
    '.ms-versus{font-family:"Bebas Neue";font-size:22px;letter-spacing:2px;color:#fff;margin:4px 0 0;}',
    '.ms-versus .vs{color:var(--fire);margin:0 8px;}',
    '.ms-sub{font:11px var(--f-ui);color:#c9b98a;letter-spacing:1px;margin:2px 0 0;}',
    '.ms-rule-line{font:11px var(--f-ui);color:#c9b98a;letter-spacing:.5px;line-height:1.6;margin:10px auto 0;max-width:340px;text-align:center;}'
  ].join('\n');
  try {
    var st = document.createElement('style');
    st.id = 'menu2k26-css';
    st.textContent = CSS;
    document.head.appendChild(st);
  } catch(e){}

  // ── 2. menu-open body class (gates the PAUSE button to matches only) ──
  var MENU_IDS = ['mainMenu','playMenu','pauseMenu','winnerMenu','creator','modelLab','tuneLab','studio','director','animBrowser','universePanel','matchSetup','creationSuite','optionsMenu'];
  function syncMenuClass(){
    var open = false;
    try {
      for (var i = 0; i < MENU_IDS.length; i++) {
        var n = el(MENU_IDS[i]);
        if (n && !n.classList.contains('hidden') && n.style.display !== 'none') { open = true; break; }
      }
      var cs = el('charSelect');
      if (!open && cs && cs.classList.contains('show')) open = true;
    } catch(e){}
    try { document.body.classList.toggle('menu2k26-menu-open', open); } catch(e){}
  }
  try {
    var mo = new MutationObserver(syncMenuClass);
    MENU_IDS.forEach(function(id){
      var n = el(id);
      if (n) mo.observe(n, { attributes: true, attributeFilter: ['class', 'style'] });
    });
    var cs0 = el('charSelect');
    if (cs0) mo.observe(cs0, { attributes: true, attributeFilter: ['class'] });
    syncMenuClass();
  } catch(e){}

  // ── 3. hub wiring ──
  function openUniverseTab(tab){
    if (window.openUniverse) {
      window.openUniverse();
      if (tab) { try { document.querySelector('#uniTabs .uni-tab[data-tab="' + tab + '"]').click(); } catch(e){} }
    }
  }
  function wireHub(){
    on('btnHomeCreation', 'click', function(){ regroupCreationTiles(); showScreen('creationSuite'); });
    on('btnHomeUniverse', 'click', function(){ openUniverseTab(null); });
    on('btnHomeRoster', 'click', function(){ openUniverseTab('roster'); });
    on('btnHomeOptions', 'click', function(){ showScreen('optionsMenu'); });
    on('btnCreationBack', 'click', function(){ showScreen('mainMenu'); });
    on('btnOptionsBack', 'click', function(){ showScreen('mainMenu'); });
  }

  // ── 4. creation-suite tiles: regroup + tool tiles ──
  // The runtime-injected tiles anchor to their static neighbours (FACE LAB
  // appends to UNIVERSE's parent = the World group); regroup runs every time
  // the screen opens, so the groups are always right no matter when the
  // injections landed. Moving a node keeps its listeners.
  var GROUP_OF = {
    btnHubCreationSuite: 'csGroupSuperstar', btnHubSuperstar: 'csGroupSuperstar',
    btnHubGnmFace: 'csGroupSuperstar', btnHubModels: 'csGroupSuperstar',
    btnHubMoves: 'csGroupMoves', btnHubMovesetLib: 'csGroupMoves', btnHubMovesetSlots: 'csGroupMoves',
    btnHubArena: 'csGroupShows', btnHubArenaEd: 'csGroupShows', btnHubEntrance: 'csGroupShows', btnHubImages: 'csGroupShows',
    btnHubUniverse: 'csGroupWorld', btnMainDir: 'csGroupWorld', btnMainStudio: 'csGroupWorld',
    btnHubTune: 'csGroupWorld', btnHubArcade: 'csGroupWorld'
  };
  function regroupCreationTiles(){
    Object.keys(GROUP_OF).forEach(function(id){
      var t = el(id), g = el(GROUP_OF[id]);
      if (t && g && t.parentElement !== g) g.appendChild(t);
    });
  }
  var TOOL_TILES = [
    // [groupId, tileId, icon, label, click target: element id, 'fab:<text>', or 'bphys']
    ['csGroupSuperstar', 'btnMsCustomize', '⛹', 'CUSTOMIZE', 'cawBtn'],
    ['csGroupMoves', 'btnMsMoveLib', '📚', 'MOVE LIBRARY', 'moveLibToggle'],
    ['csGroupMoves', 'btnMsAnims', '🎞', 'ANIMATIONS', 'fbxImpToggle'],
    ['csGroupMoves', 'btnMsMocap', '🎥', 'MOCAP STUDIO', 'mcStudioBtn'],
    ['csGroupMoves', 'btnMsMocapPill', '📥', 'LOAD MOCAP', 'mocapPill'],
    ['csGroupShows', 'btnMsArenaFab', '🏟️', 'CREATE-A-ARENA', 'fab:CREATE-A-ARENA'],
    ['csGroupShows', 'btnMsShowFab', '🎪', 'CREATE-A-SHOW', 'fab:CREATE-A-SHOW'],
    ['csGroupWorld', 'btnMsPhysics', '⚙', 'PHYSICS', 'bphys'],
    ['csGroupWorld', 'btnMsDevTools', '🛠', 'DEV TOOLS', 'btnMenuTools'],
    ['csGroupWorld', 'btnMsSurgeon', '⚕', 'SELF-BUILDER', 'surgeon-toggle']
  ];
  function clickFab(label){
    try {
      var found = null;
      document.querySelectorAll('body > button').forEach(function(b){
        if ((b.textContent || '').trim() === label) found = b;
      });
      if (found) found.click();
    } catch(e){}
  }
  function makeToolTiles(){
    TOOL_TILES.forEach(function(t){
      if (el(t[1])) return;
      var g = el(t[0]); if (!g) return;
      var b = document.createElement('button');
      b.className = 'hub-tile'; b.id = t[1];
      b.innerHTML = '<span class="hub-ico">' + t[2] + '</span><span class="hub-lbl">' + t[3] + '</span>';
      b.addEventListener('click', function(){
        var target = t[4];
        if (target === 'bphys') {
          var tab = document.querySelector('#bphysPanel > button');
          if (tab) { try { tab.click(); } catch(e){} }
        } else if (target.indexOf('fab:') === 0) {
          clickFab(target.slice(4));
        } else {
          clickEl(target);
        }
      });
      g.appendChild(b);
    });
  }

  // ── 5. match setup ──
  // The LIVE match types, copied from the select screen's own MATCH_TYPES table
  // (live:true only — TAG/LADDER/GAUNTLET/IQUIT/CASKET/INFERNO/STRETCHER/KOTP
  // are live:false there and stay unpickable here too).
  var LIVE_TYPES = [
    { id:'ONE_ON_ONE', label:'ONE ON ONE' }, { id:'TRIPLE', label:'TRIPLE THREAT' },
    { id:'FOURWAY', label:'FOUR-WAY' }, { id:'TABLES', label:'TABLES MATCH' },
    { id:'TLC', label:'TABLES LADDERS CHAIRS' }, { id:'CAGE', label:'STEEL CAGE' },
    { id:'LMS', label:'LAST ONE STANDING' }, { id:'SUBMISSION', label:'SUBMISSION' },
    { id:'IRONMAN', label:'IRON MAN (TIME)' }, { id:'ANYWHERE', label:'FALLS COUNT ANYWHERE' },
    { id:'ROYALE', label:'OPEN BATTLE ROYALE' }, { id:'HARDCORE', label:'NO-RULES HARDCORE' },
    { id:'FIRSTBLOOD', label:'FIRST BLOOD' }
  ];
  // Stipulation summary, from the engine's real rule sets (BANNON_RULES +
  // the v152 match-type semantics). Display only — the engine resolves the
  // actual rules at match time.
  function stipLine(typeId){
    if (typeId === 'HARDCORE') return 'NO DQ · NO COUNT-OUT · NO ROPE BREAKS · FALLS COUNT ANYWHERE';
    if (typeId === 'SUBMISSION') return 'SUBMISSION ONLY · DQ ON · COUNT-OUT ON · ROPE BREAKS';
    if (typeId === 'ANYWHERE') return 'FALLS COUNT ANYWHERE · DQ ON · COUNT-OUT ON · ROPE BREAKS';
    if (typeId === 'LMS') return 'LAST ONE STANDING · 10-COUNT ON DOWNED FIGHTERS · DQ ON';
    if (typeId === 'IRONMAN') return '180s ROUND · MOST ROUNDS BANKED WINS · DQ ON';
    if (typeId === 'FIRSTBLOOD') return 'FIRST BLOOD SPATTER ENDS IT · DQ ON';
    return 'DQ ON · COUNT-OUT ON · ROPE BREAKS · PINFALL + SUBMISSION';
  }
  function curType(){
    try { return (window.MATCH_SETUP && window.MATCH_SETUP.matchType) || 'ONE_ON_ONE'; } catch(e){ return 'ONE_ON_ONE'; }
  }
  function typeLabel(id){
    for (var i = 0; i < LIVE_TYPES.length; i++) if (LIVE_TYPES[i].id === id) return LIVE_TYPES[i].label;
    return String(id).replace(/_/g, ' ');
  }
  function refreshSetup(){
    var ms = window.MATCH_SETUP || {};
    var p1 = String(ms.p1Name || 'BANNON').replace(/_/g, ' ');
    var p2 = String(ms.p2Name || 'VIPER').replace(/_/g, ' ');
    var v = el('msVersus');
    if (v) v.innerHTML = p1 + '<span class="vs">VS</span>' + p2;
    var t = curType();
    var te = el('msTypeName'); if (te) te.textContent = typeLabel(t);
    var sl = el('msStip'); if (sl) sl.textContent = stipLine(t);
    var mm = el('msMulti');
    if (mm) {
      var extra = (t === 'TRIPLE' || t === 'FOURWAY' || t === 'ROYALE');
      mm.style.display = extra ? 'block' : 'none';
      if (extra) mm.textContent = 'ALSO IN: ' + String(ms.p3Name || 'RONIN').replace(/_/g, ' ') + (t !== 'TRIPLE' ? ' · ' + String(ms.p4Name || 'TITAN').replace(/_/g, ' ') : '');
    }
    var mr = window.MATCH_RULES || {};
    var tm = el('msTimeName'); if (tm) tm.textContent = (mr.time == null || mr.time === 'INF') ? 'NO LIMIT' : (mr.time + 's');
    var rd = el('msRoundsName'); if (rd) rd.textContent = ({SINGLE:'SINGLE FALL',BO3:'BEST OF 3',BO5:'BEST OF 5'})[mr.rounds] || 'BEST OF 3';
    var ko = el('msKoName'); if (ko) ko.textContent = mr.koWin ? 'ON' : 'OFF';
    var pr = el('msPresetName'); if (pr) { try { pr.textContent = window.ARENA_PRESET || 'BANNON'; } catch(e){ pr.textContent = 'BANNON'; } }
    var ct = el('msControls'); if (ct) ct.textContent = 'P1: ' + (ms.p1Control || 'YOU') + ' · P2: ' + (ms.p2Control || 'CPU');
  }
  function switchTab(tab){
    ['Match','Arena','Rules'].forEach(function(n){
      var b = el('msTab' + n), p = el('msPanel' + n);
      if (b) b.classList.toggle('active', n === tab);
      if (p) p.classList.toggle('active', n === tab);
    });
  }
  // The arena-systems brick injects its toggle after btnDiff (Match tab); the
  // toggle belongs with the arena controls, so move it once it exists.
  function moveArenaSysBtn(){
    try {
      var b = el('bannonArenaSysBtn'), tab = el('msPanelArena');
      if (b && tab && b.parentElement !== tab) tab.appendChild(b);
    } catch(e){}
  }
  function openSetup(){
    if (!window.MATCH_SETUP) return false;
    refreshSetup();
    switchTab('Match');
    moveArenaSysBtn();
    showScreen('matchSetup');
    return true;
  }
  function wireSetup(){
    on('msTabMatch', 'click', function(){ switchTab('Match'); });
    on('msTabArena', 'click', function(){ switchTab('Arena'); });
    on('msTabRules', 'click', function(){ switchTab('Rules'); });
    on('msType', 'click', function(){
      var cur = curType(), i = 0;
      for (var k = 0; k < LIVE_TYPES.length; k++) if (LIVE_TYPES[k].id === cur) i = k;
      var nx = LIVE_TYPES[(i + 1) % LIVE_TYPES.length];
      try { window.MATCH_SETUP.matchType = nx.id; } catch(e){}
      refreshSetup();
    });
    // Time + rounds cyclers replicate the select screen's own logic exactly
    // (same value lists, same MATCH_RULES persistence).
    on('msTime', 'click', function(){
      var T = ['INF',60,90,99,180,300], MR = window.MATCH_RULES || (window.MATCH_RULES = {});
      var i = T.indexOf(MR.time == null ? 'INF' : MR.time);
      MR.time = T[(i + 1) % T.length];
      if (window.saveMatchRules) window.saveMatchRules();
      refreshSetup();
    });
    on('msRounds', 'click', function(){
      var R = ['SINGLE','BO3','BO5'], MR = window.MATCH_RULES || (window.MATCH_RULES = {});
      var i = R.indexOf(MR.rounds || 'SINGLE');
      MR.rounds = R[(i + 1) % R.length];
      if (window.saveMatchRules) window.saveMatchRules();
      refreshSetup();
    });
    on('msKoWin', 'click', function(){
      var MR = window.MATCH_RULES || (window.MATCH_RULES = {});
      MR.koWin = !MR.koWin;
      if (window.saveMatchRules) window.saveMatchRules();
      refreshSetup();
    });
    on('msBack', 'click', function(){
      // Back to the roster — the picks persist in the select screen's own state.
      showScreen('mainMenu');
      try { if (typeof window.openCharacterSelect === 'function') window.openCharacterSelect(); } catch(e){}
    });
    on('msStart', 'click', function(){
      try { if (typeof hideAll === 'function') hideAll(); } catch(e){}
      var s = el('matchSetup'); if (s) s.classList.add('hidden');
      try { if (typeof window.startFight === 'function') window.startFight(); } catch(e){}
    });
    // The moved arena button rebuilds the live preview; refresh the header after it.
    on('btnArena', 'click', function(){ setTimeout(refreshSetup, 50); });
  }

  // ── 6. the startFight seam ──
  // Armed while the select screen is open (any entry path — Exhibition, Quick
  // Fight, or Back from this setup screen). The select screen is the ONLY
  // caller of startFight in that window that is not a preview build.
  var armed = false;
  function armObserver(){
    var cs = el('charSelect');
    if (!cs) return false;
    try {
      var o = new MutationObserver(function(){
        armed = cs.classList.contains('show');
      });
      o.observe(cs, { attributes: true, attributeFilter: ['class'] });
      armed = cs.classList.contains('show');
      return true;
    } catch(e){ return false; }
  }
  function installWrap(){
    try {
      if (typeof window.startFight !== 'function' || window.startFight.__menu2k26) return;
      var prev = window.startFight;
      var wrapped = function(){
        // Preview builds (select-screen fighter preview, creator mannequins)
        // and non-Exhibition starts pass straight through.
        if (armed && !window.__PREVIEW_BUILD && window.MATCH_SETUP) {
          armed = false;
          if (openSetup()) return;
        }
        return prev.apply(this, arguments);
      };
      wrapped.__menu2k26 = true;
      // Preserve the flags earlier wrappers stamped (same as the prewarm brick)
      // so their install guards still see them and never double-wrap.
      for (var k in prev) { if (Object.prototype.hasOwnProperty.call(prev, k)) wrapped[k] = prev[k]; }
      window.startFight = wrapped;
    } catch(e){}
  }

  function init(){
    wireHub();
    makeToolTiles();
    wireSetup();
    if (!armObserver()) setTimeout(armObserver, 1000);   // the select screen builds before this module; fallback only
    // Install late so this is the OUTERMOST startFight wrapper: every other
    // wrapper installs at script-parse time, and an outer wrapper's pre/post
    // call side effects (match music, pre-match callouts) must not fire when
    // the start is intercepted into the setup screen.
    setTimeout(installWrap, 500);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  return {
    showScreen: showScreen, openSetup: openSetup, refreshSetup: refreshSetup,
    regroup: regroupCreationTiles,
    isArmed: function(){ return armed; },
    wrapped: function(){ try { return !!window.startFight.__menu2k26; } catch(e){ return false; } }
  };
})();
