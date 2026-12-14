/* ===== BANNON_CANON_MODEL_ALIAS — canon character -> real-model wiring =====
 * Fixes the PR #232 wiring-audit critical finding: waves 2/3a/3c + #198/#215/
 * #216 wired 33 newly-modeled characters under their MODEL keys (SCOTT_HALL,
 * RANDY_ORTON, ...) while the canon characters the player picks (Vato, Drake
 * Vane, The Saint, ...) had no link to those models and still showed the
 * procedural body — and the select screen listed BOTH entries. Only Grave
 * (canon key == model key) was wired end to end.
 *
 * This brick is the single source of truth for canon->model: a 39-row alias
 * table (source: the audit's MODEL-key -> canon mapping, taken from each
 * wave's model_sources canon_name). It does NOT move or copy any model rows —
 * it resolves at read time, so a wave that updates a model row is picked up
 * with no change here.
 *
 *   35 aliases are LIVE today (the canon key has a roster entry on
 *   muse/web-upgrade): VATO, DRAKE_VANE, THE_SAINT, FINN_MAC, JUDAS_MESSIAH,
 *   BIG_CASH, AARON_REINER, TOXIN, THE_BOULDER, RONALD_SLUMP_JR,
 *   MOKK_GNARLY, SOMBRA_NEGRA, THE_MATADOR, JOHN_FORD, RAZOR, THE_EXAM,
 *   PAPA_BONES, THE_AERIALIST, THE_PHENOM, GUNNER, JACK_SLADE,
 *   BIG_DAWG_TITUS, THE_ALGORITHM, SAM_KENNEDY, THE_ANIMAL, BIG_LG,
 *   SECRETARY_OF_DEFENSE, MAROON, JACK_CRIPPLER, THE_HITMAN, BILL_DOZER,
 *   THE_DOGG, JETT_GNARLY, LUNA_GNARLY,
 *   HYDE.
 *   4 are FORWARD: the canon key has no roster entry yet (GOLIATH,
 *   THE_BASTARD, DONNY_JR, CHIEF_RED_CLOUD). They fire the moment a roster entry lands — the
 *   dedup guard below keeps the model entry visible until then, so nothing
 *   disappears early.
 *
 * Wraps (all delegate to the original first — an explicit row under the canon
 * key, or a user-saved binding, always wins over the alias):
 *   charModelFor(ck)  — canon key with no direct row resolves to the model
 *                       key's default row, so picking Vato loads the Scott
 *                       Hall GLB as the default attire. Procedural stays the
 *                       LAST attire (altsFor's own order), never the default.
 *   altsFor(name)     — canon key with no GLB attires of its own returns the
 *                       model key's attire list (Default + alts + MDickie +
 *                       Retro-procedural-last, exactly as the model sees it).
 *   altModelUrl(k,id) — an alt id looked up under the canon key falls back
 *                       to the model key's list.
 *   ROSTER_ALL()      — a model-key row is hidden ONLY when its canon key is
 *                       also in the roster (the dedup). Model keys with no
 *                       canon entry (THE_MIZ, the 9 unapproved proposals,
 *                       AUSTIN_THEORY) stay visible and pickable.
 * Deferred (DOMContentLoaded — the model_sources brick that defines
 * CHAR_TARGET_HEIGHT / __targetHeightFor runs AFTER this module):
 *   CHAR_TARGET_HEIGHT rows are copied model->canon, and __targetHeightFor
 *   is wrapped to resolve through the alias, so the canon character's model
 *   is scaled to the model's target height instead of the 1.78 m fallback.
 *
 * NOT covered here (documented follow-up, see docs/CANON_MODEL_ALIAS.md):
 * the BANNON_FRONTEND IIFE reads CHAR_MODEL_DEFAULTS directly for its
 * per-character MODEL cycler, so under a canon key it shows Default +
 * Procedural only (Default still spawns the real model; attires are reachable
 * via the ATTIRE cycler). Fixing that means editing
 * tools/frontend/bricks/BANNON_FRONTEND.js + re-running inject_frontend.py.
 *
 * DONNY JR. NOTE: there is no DONNY_JR roster entry anywhere — the pickable
 * character is RONALD_SLUMP_JR (canon, "The Wild Card"), and his moveset
 * already sits under RONALD_SLUMP_JR, which is the CORRECT key (the moveset
 * lookup is DB.sets[key(fighter name)] — renaming the set to DONNY_JR would
 * orphan it). So the live alias is RONALD_SLUMP_JR -> RIC_FLAIR, and
 * DONNY_JR -> RIC_FLAIR is a defensive forward alias for the model_sources
 * canon key. Whether the roster character itself should be RENAMED to Donny
 * Jr. is Mars's naming call, not a wiring fix.
 * THE ALGORITHM NOTE: LOGAN_PAUL is the primary (Book 6 lists Logan Paul
 * first, and the character's voice is the streamer). AUSTIN_THEORY is his
 * own character now (Mars's 2026-11-21 split ruling), not a second half of
 * the Algorithm — he stays as his own pickable model entry.
 * THE AERIALIST NOTE: THE_AERIALIST -> OSPREAY per Mars's 2026-11-21 split
 * ruling (Ospreay IS the Aerialist; the Ricochet mapping was pre-split).
 * RICOCHET is his own character now, canon name TBD — his moveset stays
 * under his own key and is NOT attached to the Aerialist.
 */
(function(){
  'use strict';
  // Guard: the build splices each module once, but a double-eval (dev reload,
  // harness re-run) must not double-wrap the engine functions.
  if(window.__canonAliasInstalled) return;
  window.__canonAliasInstalled = true;

  // Canon key -> model key. Keys are the engine's UPPER_SNAKE form.
  var CANON_MODEL_ALIAS = {
    VATO: 'SCOTT_HALL',
    DRAKE_VANE: 'RANDY_ORTON',
    THE_SAINT: 'CM_PUNK',
    FINN_MAC: 'FINN_BALOR',
    JUDAS_MESSIAH: 'CHRIS_JERICHO',
    BIG_CASH: 'KEVIN_NASH',
    AARON_REINER: 'SCOTT_STEINER',
    TOXIN: 'STING',
    THE_BOULDER: 'THE_ROCK',
    GOLIATH: 'BIG_E',
    RAZOR: 'EDGE',
    JOHN_FORD: 'JOHN_CENA',
    THE_BASTARD: 'PAC',
    THE_EXAM: 'TEST',
    PAPA_BONES: 'BOOGEYMAN',
    THE_AERIALIST: 'OSPREAY',
    THE_PHENOM: 'AJ_STYLES',
    GUNNER: 'KARL_ANDERSON',
    RONALD_SLUMP_JR: 'RIC_FLAIR',
    DONNY_JR: 'RIC_FLAIR',
    JACK_SLADE: 'CACTUS_JACK',
    BIG_DAWG_TITUS: 'TITUS_ONEIL',
    THE_ALGORITHM: 'LOGAN_PAUL',
    MOKK_GNARLY: 'MATT_HARDY',
    SOMBRA_NEGRA: 'DAMIAN_PRIEST',
    THE_MATADOR: 'PENTAGON_JR',
    SAM_KENNEDY: 'SHANE_MCMAHON',
    THE_ANIMAL: 'ROAD_WARRIOR_ANIMAL',
    BIG_LG: 'LUKE_GALLOWS',
    SECRETARY_OF_DEFENSE: 'BRADSHAW',
    MAROON: 'FAROOQ',
    JACK_CRIPPLER: 'CHRIS_BENOIT',
    THE_HITMAN: 'BRET_HART',
    BILL_DOZER: 'GOLDBERG',
    THE_DOGG: 'ROAD_DOGG',
    JETT_GNARLY: 'JEFF_HARDY',
    LUNA_GNARLY: 'LITA',
    CHIEF_RED_CLOUD: 'RED_CLOUD',
    HYDE: 'ABYSS'
  };
  window.CANON_MODEL_ALIAS = CANON_MODEL_ALIAS;

  // Reverse map: model key -> canon keys that claim it (RIC_FLAIR has two).
  var MODEL_TO_CANON = {};
  Object.keys(CANON_MODEL_ALIAS).forEach(function(canon){
    var m = CANON_MODEL_ALIAS[canon];
    (MODEL_TO_CANON[m] = MODEL_TO_CANON[m] || []).push(canon);
  });

  // Same transform the engine uses (charModelKey): name -> UPPER_SNAKE key.
  function keyOf(name){
    return String(name || '').toUpperCase().replace(/[^A-Z0-9]/g, '_');
  }

  // --- 1. charModelFor: picking a canon character loads its real model ---
  if(typeof charModelFor === 'function'){
    var origCharModelFor = charModelFor;
    window.charModelFor = function(ck){
      var direct = origCharModelFor(ck);
      if(direct) return direct;
      var mk = CANON_MODEL_ALIAS[keyOf(ck)];
      if(mk && mk !== keyOf(ck)) return origCharModelFor(mk);
      return null;
    };
  }

  // --- 2. altsFor: the canon character gets the model's attire list ---
  if(typeof window.altsFor === 'function'){
    var origAltsFor = window.altsFor;
    window.altsFor = function(name){
      var direct = origAltsFor(name);
      var hasGlb = direct.some(function(a){ return !!a.glb; });
      if(hasGlb) return direct;
      var mk = CANON_MODEL_ALIAS[keyOf(name)];
      if(mk && mk !== keyOf(name)) return origAltsFor(mk);
      return direct;
    };
  }

  // --- 3. altModelUrl: alt ids resolve under the model key too ---
  if(typeof window.altModelUrl === 'function'){
    var origAltModelUrl = window.altModelUrl;
    window.altModelUrl = function(charKey, altId){
      var direct = origAltModelUrl(charKey, altId);
      if(direct) return direct;
      var mk = CANON_MODEL_ALIAS[keyOf(charKey)];
      if(mk && mk !== keyOf(charKey)) return origAltModelUrl(mk, altId);
      return null;
    };
  }

  // --- 4. ROSTER_ALL: one entry per character (dedup, guarded) ---
  // A model-key row is hidden ONLY when at least one of its canon keys is
  // present in the roster. Until a canon key gets a roster entry, its model
  // entry stays visible and pickable — nothing disappears early.
  if(typeof window.ROSTER_ALL === 'function'){
    var origROSTER_ALL = window.ROSTER_ALL;
    window.ROSTER_ALL = function(){
      var list = origROSTER_ALL();
      var present = {};
      list.forEach(function(c){ present[c.name] = true; });
      return list.filter(function(c){
        var canons = MODEL_TO_CANON[c.name];
        if(!canons) return true;
        return !canons.some(function(canon){ return !!present[canon]; });
      });
    };
  }

  // --- 5. Deferred: target heights (model_sources brick runs after us) ---
  function applyHeightAlias(){
    try{
      var heights = window.CHAR_TARGET_HEIGHT;
      if(heights){
        Object.keys(CANON_MODEL_ALIAS).forEach(function(canon){
          var mk = CANON_MODEL_ALIAS[canon];
          if(heights[canon] == null && heights[mk] != null){
            heights[canon] = heights[mk];
          }
        });
      }
    }catch(e){ /* heights stay at the 1.78 m fallback; never break boot */ }
    try{
      if(typeof window.__targetHeightFor === 'function' && !window.__targetHeightFor.__canonAlias){
        var origTHF = window.__targetHeightFor;
        var wrapped = function(side){
          var t = origTHF(side);
          if(t) return t;
          try{
            var f = (typeof fighterFor === 'function') ? fighterFor(side) : null;
            var k = f && (typeof charModelKey === 'function') ? charModelKey(f) : null;
            var mk = k && CANON_MODEL_ALIAS[k];
            var h = mk && window.CHAR_TARGET_HEIGHT ? window.CHAR_TARGET_HEIGHT[mk] : 0;
            return (h && isFinite(h) && h > 0) ? h : 0;
          }catch(e2){ return 0; }
        };
        wrapped.__canonAlias = true;
        window.__targetHeightFor = wrapped;
      }
    }catch(e){ /* same: never break boot */ }
  }
  if(document.readyState === 'loading'){
    document.addEventListener('DOMContentLoaded', applyHeightAlias);
  }else{
    applyHeightAlias();
  }
})();
