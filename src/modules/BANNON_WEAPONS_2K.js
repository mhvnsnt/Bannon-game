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

  // ---- WEAPONS (generated from assets/data/weapons-2k26.json — do not hand-edit;
  // re-run scratch/build_weapons_json.py + scratch/gen_brick_table.py). ----
  // Compact runtime fields only. Full provenance (files, havok variants,
  // per-field sources) lives in the JSON. integrity/break thresholds are
  // PLACEHOLDER until the PropConfig.jsfb / PropsData_BreakSettings.jsfb
  // decode lands — see WEAPONS_2K_DURABILITY in REPORT.md.
  var WEAPONS = {
    K2K_RING_BELL: { propId:3, label:"RING BELL", glb:"assets/models/2k26/weapons/0003-ringbell.glb", cls:"blunt", mass:1.5, reach:0.6, integrity:22, bleed:false, prop:null, skinOf:null, states:[["intact",1.0],["broken",0.0]] },
    K2K_STEEL_CHAIR: { propId:4, label:"STEEL CHAIR", glb:"assets/models/2k26/weapons/0004-dent-able-chair-black.glb", cls:"furniture", mass:3.5, reach:0.75, integrity:30, bleed:false, prop:null, skinOf:null, states:[["intact",1.0],["dented",0.66],["broken",0.33],["shattered",0.0]] },
    K2K_TABLE: { propId:5, label:"TABLE", glb:"assets/models/2k26/weapons/0005-table.glb", cls:"furniture", mass:0, reach:0, integrity:null, bleed:false, prop:"table", skinOf:null, states:[["intact",null],["broken",350,"N"]] },
    K2K_ANNOUNCE_TABLE: { propId:6, label:"ANNOUNCE TABLE", glb:"assets/models/2k26/weapons/0006-announcer-table.glb", cls:"furniture", mass:0, reach:0, integrity:null, bleed:false, prop:"table", skinOf:null, states:[["intact",null],["broken",350,"N"]] },
    K2K_LADDER: { propId:11, label:"LADDER", glb:"assets/models/2k26/weapons/0011-ladder.glb", cls:"furniture", mass:0, reach:0, integrity:null, bleed:false, prop:"ladder", skinOf:null, states:[["intact",null],["broken",500,"N"]] },
    K2K_SHOPPING_CART: { propId:13, label:"SHOPPING CART", glb:"assets/models/2k26/weapons/0013-cart.glb", cls:"furniture", mass:12.0, reach:0, integrity:null, bleed:false, prop:"cart", skinOf:null, states:[["intact",null],["special",null]] },
    K2K_BAT: { propId:21, label:"BAT", glb:"assets/models/2k26/weapons/0021-bat.glb", cls:"blunt", mass:1.0, reach:0.85, integrity:8, bleed:false, prop:null, skinOf:null, states:[["intact",1.0],["broken",0.0]] },
    K2K_STEEL_STEPS: { propId:32, label:"STEEL STEPS", glb:"assets/models/2k26/weapons/0032-silver-stair.glb", cls:"furniture", mass:6.0, reach:1.05, integrity:397, bleed:false, prop:null, skinOf:null, states:[["intact",1.0],["broken",0.0]] },
    K2K_BRASS_KNUCKLES: { propId:72, label:"BRASS KNUCKLES", glb:"assets/models/2k26/weapons/0072-knuckle-duster.glb", cls:"blunt", mass:0.3, reach:0.4, integrity:999, bleed:false, prop:null, skinOf:null, states:[["intact",1.0],["broken",0.0]] },
    K2K_SHINAI: { propId:88, label:"SHINAI", glb:"assets/models/2k26/weapons/0088-shinai.glb", cls:"blunt", mass:0.5, reach:0.9, integrity:3, bleed:false, prop:null, skinOf:null, states:[["intact",1.0],["broken",0.0]] },
    K2K_SLEDGEHAMMER: { propId:102, label:"SLEDGEHAMMER", glb:"assets/models/2k26/weapons/0102-sledgehammer.glb", cls:"blunt", mass:4.0, reach:0.9, integrity:999, bleed:false, prop:null, skinOf:null, states:[["intact",1.0],["broken",0.0]] },
    K2K_2X4: { propId:151, label:"2X4", glb:"assets/models/2k26/weapons/0151-2x4.glb", cls:"blunt", mass:1.2, reach:0.9, integrity:6, bleed:false, prop:null, skinOf:null, states:[["intact",1.0],["broken",0.0]] },
    K2K_LADDER_12FT: { propId:161, label:"LADDER 12FT", glb:"assets/models/2k26/weapons/0161-ladder-12ft.glb", cls:"furniture", mass:0, reach:0, integrity:null, bleed:false, prop:"ladder", skinOf:null, states:[["intact",null],["broken",500,"N"]] },
    K2K_TRASH_CAN: { propId:167, label:"TRASH CAN", glb:"assets/models/2k26/weapons/0167-trash-can.glb", cls:"furniture", mass:2.0, reach:0.7, integrity:12, bleed:false, prop:null, skinOf:null, states:[["intact",1.0],["dented",0.66],["broken",0.33],["shattered",0.0]] },
    K2K_BOSS_MAN_NIGHTSTICK: { propId:2671, label:"BOSS MAN NIGHTSTICK", glb:"assets/models/2k26/weapons/2671-big-bossman-knight-stick.glb", cls:"blunt", mass:0.8, reach:0.8, integrity:8, bleed:false, prop:null, skinOf:null, states:[["intact",1.0],["broken",0.0]] },
    K2K_SINGAPORE_CANE: { propId:2741, label:"SINGAPORE CANE", glb:"assets/models/2k26/weapons/2741-s-cane.glb", cls:"blunt", mass:0.6, reach:0.95, integrity:4, bleed:false, prop:null, skinOf:null, states:[["intact",1.0],["broken",0.0]] },
    K2K_GUITAR: { propId:2953, label:"GUITAR", glb:"assets/models/2k26/weapons/2953-honkyt-guitar.glb", cls:"shatter", mass:3.0, reach:0.9, integrity:25, bleed:false, prop:null, skinOf:null, states:[["intact",1.0],["damaged",0.5],["broken",0.0]] },
    K2K_BASEBALL_BAT: { propId:4029, label:"BASEBALL BAT", glb:"assets/models/2k26/weapons/4029-baseball-bat.glb", cls:"blunt", mass:1.1, reach:0.85, integrity:9, bleed:false, prop:null, skinOf:null, states:[["intact",1.0],["broken",0.0]] },
    K2K_NIGHTSTICK: { propId:4038, label:"NIGHTSTICK", glb:"assets/models/2k26/weapons/4038-nightstick.glb", cls:"blunt", mass:0.8, reach:0.8, integrity:8, bleed:false, prop:null, skinOf:null, states:[["intact",1.0],["broken",0.0]] },
    K2K_KENDO_STICK: { propId:4112, label:"KENDO STICK", glb:"assets/models/2k26/weapons/4112-kendo-stick.glb", cls:"blunt", mass:0.5, reach:0.95, integrity:2, bleed:false, prop:null, skinOf:null, states:[["intact",1.0],["damaged",0.5],["broken",0.0]] },
    K2K_SHOVEL: { propId:4113, label:"SHOVEL", glb:"assets/models/2k26/weapons/4113-shovel.glb", cls:"blunt", mass:2.2, reach:1.0, integrity:21, bleed:false, prop:null, skinOf:null, states:[["intact",1.0],["broken",0.0]] },
    K2K_HOCKEY_STICK: { propId:4114, label:"HOCKEY STICK", glb:"assets/models/2k26/weapons/4114-hockey-stick.glb", cls:"blunt", mass:0.7, reach:1.1, integrity:3, bleed:false, prop:null, skinOf:null, states:[["intact",1.0],["damaged",0.5],["broken",0.0]] },
    K2K_CRUTCH: { propId:4115, label:"CRUTCH", glb:"assets/models/2k26/weapons/4115-crutch.glb", cls:"blunt", mass:1.0, reach:1.0, integrity:6, bleed:false, prop:null, skinOf:null, states:[["intact",1.0],["damaged",0.5],["broken",0.0]] },
    K2K_LIGHT_TUBE: { propId:4116, label:"LIGHT TUBE", glb:"assets/models/2k26/weapons/4116-light-tube.glb", cls:"shatter", mass:0.5, reach:0.9, integrity:25, bleed:false, prop:null, skinOf:null, states:[["intact",1.0],["damaged",0.5],["broken",0.0]] },
    K2K_BARBED_WIRE_BAT: { propId:4118, label:"BARBED WIRE BAT", glb:"assets/models/2k26/weapons/4118-barbed-wire-bat.glb", cls:"edged", mass:1.4, reach:0.85, integrity:6, bleed:true, prop:null, skinOf:null, states:[["intact",1.0],["broken",0.0]] },
    K2K_STOP_SIGN: { propId:4322, label:"STOP SIGN", glb:"assets/models/2k26/weapons/4322-stop-sign.glb", cls:"blunt", mass:1.5, reach:0.9, integrity:14, bleed:false, prop:null, skinOf:null, states:[["intact",1.0],["damaged",0.5],["broken",0.0]] },
    K2K_STEEL_CHAIR_MOCAP: { propId:4323, label:"STEEL CHAIR (MOCAP)", glb:"assets/models/2k26/weapons/4323-steel-chair-mocap.glb", cls:"furniture", mass:3.5, reach:0.75, integrity:30, bleed:false, prop:null, skinOf:null, states:[["intact",1.0],["dented",0.5,1],["broken",0.0]] },
    K2K_TRASH_CAN_LID: { propId:4326, label:"TRASH CAN LID", glb:"assets/models/2k26/weapons/4326-trash-lid.glb", cls:"blunt", mass:1.2, reach:0.7, integrity:12, bleed:false, prop:null, skinOf:null, states:[["intact",1.0],["broken",0.0]] },
    K2K_ROYAL_RUMBLE_CHAIR: { propId:4328, label:"ROYAL RUMBLE CHAIR", glb:"assets/models/2k26/weapons/4328-royal-rumble-chair.glb", cls:"furniture", mass:3.5, reach:0.75, integrity:30, bleed:false, prop:null, skinOf:null, states:[["intact",1.0],["dented",0.5,1],["broken",0.0]] },
    K2K_CINDERBLOCK: { propId:4330, label:"CINDERBLOCK", glb:"assets/models/2k26/weapons/4330-cinderblock.glb", cls:"furniture", mass:8.0, reach:0.6, integrity:15, bleed:false, prop:null, skinOf:null, states:[["intact",1.0],["dented",0.5,1],["broken",0.0]] },
    K2K_STACKABLE_TABLE: { propId:4410, label:"STACKABLE TABLE", glb:"assets/models/2k26/weapons/4410-stackable-table.glb", cls:"furniture", mass:0, reach:0, integrity:null, bleed:false, prop:"table", skinOf:null, states:[["intact",null],["broken",350,"N"]] },
    K2K_BREAKABLE_DOOR: { propId:4412, label:"BREAKABLE DOOR", glb:"assets/models/2k26/weapons/4412-large-door-breakable.glb", cls:"furniture", mass:0, reach:0, integrity:null, bleed:false, prop:"door", skinOf:null, states:[["intact",null],["special",null]] },
    K2K_DYNAMIC_TABLE: { propId:4418, label:"DYNAMIC TABLE", glb:"assets/models/2k26/weapons/4418-dynamic-table.glb", cls:"furniture", mass:0, reach:0, integrity:null, bleed:false, prop:"table", skinOf:null, states:[["intact",null],["broken",350,"N"]] },
    K2K_CHAINSAW: { propId:6072, label:"CHAINSAW", glb:"assets/models/2k26/weapons/6072-chainsaw.glb", cls:"edged", mass:4.5, reach:1.0, integrity:999, bleed:true, prop:null, skinOf:null, states:[["intact",1.0],["broken",0.0]] },
    K2K_CANE: { propId:6083, label:"CANE", glb:"assets/models/2k26/weapons/6083-cane.glb", cls:"blunt", mass:0.6, reach:0.95, integrity:4, bleed:false, prop:null, skinOf:null, states:[["intact",1.0],["broken",0.0]] },
    K2K_GUITAR_ELIAS: { propId:6333, label:"GUITAR (ELIAS)", glb:"assets/models/2k26/weapons/6333-elias-samson-guitar.glb", cls:"shatter", mass:3.0, reach:0.9, integrity:25, bleed:false, prop:null, skinOf:null, states:[["intact",1.0],["damaged",0.5],["broken",0.0]] },
    K2K_THUMBTACK: { propId:9426, label:"THUMBTACK", glb:"assets/models/2k26/weapons/9426-thumbtack.glb", cls:"misc", mass:0, reach:0, integrity:null, bleed:false, prop:"hazard", skinOf:null, states:[["intact",null],["special",null]] },
    K2K_THUMBTACKS_POUCH: { propId:9431, label:"THUMBTACKS POUCH", glb:"assets/models/2k26/weapons/9431-thumbtacks-pouch.glb", cls:"misc", mass:0.5, reach:0.5, integrity:null, bleed:false, prop:"deployable", skinOf:null, states:[["intact",null],["special",null]] },
    K2K_TRIBAL_SKULL_STAFF: { propId:4001, label:"TRIBAL SKULL STAFF", glb:"assets/models/2k26/weapons/4001-tribal-skull-staff.glb", cls:"blunt", mass:1.5, reach:1.1, integrity:11, bleed:false, prop:null, skinOf:"staff", states:[["intact",1.0],["broken",0.0]] },
    K2K_JACK_O_LANTERN_STAFF: { propId:4002, label:"JACK-O-LANTERN STAFF", glb:"assets/models/2k26/weapons/4002-jacko-lantern-staff.glb", cls:"blunt", mass:1.5, reach:1.1, integrity:11, bleed:false, prop:null, skinOf:"staff", states:[["intact",1.0],["broken",0.0]] },
    K2K_CRASH_DUMMY_BAT: { propId:4007, label:"CRASH DUMMY BAT", glb:"assets/models/2k26/weapons/4007-crash-dummy-bat.glb", cls:"blunt", mass:1.0, reach:0.85, integrity:8, bleed:false, prop:null, skinOf:"bat", states:[["intact",1.0],["broken",0.0]] },
    K2K_AGGRO_BAT: { propId:4022, label:"AGGRO BAT", glb:"assets/models/2k26/weapons/4022-aggro-bat.glb", cls:"blunt", mass:1.0, reach:0.85, integrity:8, bleed:false, prop:null, skinOf:"bat", states:[["intact",1.0],["broken",0.0]] },
    K2K_SHOCK_BAT: { propId:4033, label:"SHOCK BAT", glb:"assets/models/2k26/weapons/4033-shock-bat.glb", cls:"blunt", mass:1.0, reach:0.85, integrity:8, bleed:false, prop:null, skinOf:"bat", states:[["intact",1.0],["broken",0.0]] },
    K2K_FISH_POLE_STICK: { propId:4108, label:"FISH POLE STICK", glb:"assets/models/2k26/weapons/4108-fish-pole-stick.glb", cls:"blunt", mass:0.5, reach:1.0, integrity:2, bleed:false, prop:null, skinOf:"stick", states:[["intact",1.0],["broken",0.0]] },
    K2K_LIGHT_STICK: { propId:4109, label:"LIGHT STICK", glb:"assets/models/2k26/weapons/4109-light-stick.glb", cls:"blunt", mass:0.5, reach:1.0, integrity:2, bleed:false, prop:null, skinOf:"stick", states:[["intact",1.0],["broken",0.0]] },
    K2K_BATTERY_STICK: { propId:4111, label:"BATTERY STICK", glb:"assets/models/2k26/weapons/4111-battery-stick.glb", cls:"blunt", mass:0.6, reach:1.0, integrity:3, bleed:false, prop:null, skinOf:"stick", states:[["intact",1.0],["broken",0.0]] },
    K2K_JACKHAMMER: { propId:4210, label:"JACKHAMMER", glb:"assets/models/2k26/weapons/4210-jackhammer.glb", cls:"blunt", mass:4.0, reach:0.9, integrity:999, bleed:false, prop:null, skinOf:"sledgehammer", states:[["intact",1.0],["broken",0.0]] },
    K2K_TRIBAL_HAMMER: { propId:4213, label:"TRIBAL HAMMER", glb:"assets/models/2k26/weapons/4213-tribal-hammer.glb", cls:"blunt", mass:3.0, reach:0.9, integrity:43, bleed:false, prop:null, skinOf:"hammer", states:[["intact",1.0],["broken",0.0]] },
    K2K_DEBRIS_HAMMER: { propId:4217, label:"DEBRIS HAMMER", glb:"assets/models/2k26/weapons/4217-debris-hammer.glb", cls:"blunt", mass:3.0, reach:0.9, integrity:43, bleed:false, prop:null, skinOf:"hammer", states:[["intact",1.0],["broken",0.0]] },
    K2K_ENGINE_HAMMER: { propId:4219, label:"ENGINE HAMMER", glb:"assets/models/2k26/weapons/4219-engine-hammer.glb", cls:"blunt", mass:3.5, reach:0.9, integrity:50, bleed:false, prop:null, skinOf:"hammer", states:[["intact",1.0],["broken",0.0]] },
    K2K_BOOM_BOX_HAMMER: { propId:4220, label:"BOOM BOX HAMMER", glb:"assets/models/2k26/weapons/4220-boom-box-hammer.glb", cls:"blunt", mass:3.0, reach:0.9, integrity:43, bleed:false, prop:null, skinOf:"hammer", states:[["intact",1.0],["broken",0.0]] },
    K2K_MOTORCYCLE_CHAIR: { propId:4313, label:"MOTORCYCLE CHAIR", glb:"assets/models/2k26/weapons/4313-motorcycle-chair.glb", cls:"furniture", mass:3.5, reach:0.75, integrity:30, bleed:false, prop:null, skinOf:"chair", states:[["intact",1.0],["dented",0.5,1],["broken",0.0]] },
    K2K_CASSETTE_TAPE: { propId:4314, label:"CASSETTE TAPE", glb:"assets/models/2k26/weapons/4314-cassette-tape.glb", cls:"misc", mass:0.3, reach:0.4, integrity:1, bleed:false, prop:null, skinOf:"novelty", states:[["intact",1.0],["dented",0.5,1],["broken",0.0]] },
    K2K_CYBER_CALCULATOR: { propId:9149, label:"CYBER CALCULATOR", glb:"assets/models/2k26/weapons/9149-cyber-calculator.glb", cls:"misc", mass:0.4, reach:0.4, integrity:1, bleed:false, prop:null, skinOf:"novelty", states:[["intact",1.0],["dented",0.5,1],["broken",0.0]] },
    K2K_GAME_BOX: { propId:9150, label:"GAME BOX", glb:"assets/models/2k26/weapons/9150-game-box.glb", cls:"misc", mass:0.8, reach:0.5, integrity:4, bleed:false, prop:null, skinOf:"novelty", states:[["intact",1.0],["dented",0.5,1],["broken",0.0]] },
    K2K_SLEDGEHAMMER_HHH: { propId:2989, label:"SLEDGEHAMMER (HHH)", glb:"assets/models/2k26/weapons/2989-hhh-sledgehammer.glb", cls:"blunt", mass:4.0, reach:0.9, integrity:999, bleed:false, prop:null, skinOf:"sledgehammer", states:[["intact",1.0],["broken",0.0]] },
    K2K_CARNIVAL_HAMMER: { propId:4127, label:"CARNIVAL HAMMER", glb:"assets/models/2k26/weapons/4127-carnival-hammer.glb", cls:"blunt", mass:2.5, reach:0.9, integrity:30, bleed:false, prop:null, skinOf:"hammer", states:[["intact",1.0],["broken",0.0]] },
    K2K_LADDER_ORANGE: { propId:9326, label:"LADDER (ORANGE)", glb:"assets/models/2k26/weapons/9326-ladder-orange.glb", cls:"furniture", mass:0, reach:0, integrity:null, bleed:false, prop:"ladder", skinOf:null, states:[["intact",null],["broken",500,"N"]] },
    K2K_STEAM_PUNK_PIPE: { propId:9016, label:"STEAM PUNK PIPE", glb:"assets/models/2k26/weapons/9016-steam-punk-pipe.glb", cls:"blunt", mass:1.8, reach:0.9, integrity:17, bleed:false, prop:null, skinOf:"pipe", states:[["intact",1.0],["broken",0.0]] },
  };

  // ---- INTERIM models (real 2K26 geometry, used ONLY when the true
  // weapon GLB is not in the repo yet — i.e. while VM extraction is
  // pending. The real GLB is always tried first. When extraction lands
  // and the real GLBs ship, these are never loaded. Never procedural:
  // the interim chair is the real 2K26 Arena_Chair mesh with a flat
  // steel material (its texture files were never pulled by the models
  // lane). See assets/data/weapons-2k26.json interimGlb + REPORT.md. ----
  var INTERIM = {
    K2K_STEEL_CHAIR: 'assets/models/2k26/weapons/arena-chair-interim.glb'
  };

  // ---- default ringside spawns (offset from the live BANNON_WEAPONS spots
  // so 2K26 models never stack on top of the owner's weapons) ----
  var SPAWNS = [
    ['K2K_STEEL_CHAIR', 3.8, 3.2], ['K2K_BASEBALL_BAT', -3.8, 3.2],
    ['K2K_KENDO_STICK', -3.8, -3.2], ['K2K_SLEDGEHAMMER', 3.8, -3.2],
    ['K2K_TABLE', 0, 4.6], ['K2K_LADDER', -6.0, 0.5],
    ['K2K_TRASH_CAN', 5.8, -4.6], ['K2K_STOP_SIGN', -5.8, 4.6],
    ['K2K_LIGHT_TUBE', 2.0, -4.8], ['K2K_CINDERBLOCK', -2.0, 4.8],
    ['K2K_THUMBTACKS_POUCH', 0, -5.2], ['K2K_GUITAR', 6.2, 1.5]
  ];

  var W = { registered: false, spawned: false, items: [], zones: [],
            breakListeners: [], nextId: 1, tickHandle: null };

  function WP(){ try{ return window.BANNON_WEAPONS || null; }catch(e){ return null; } }
  function PR(){ try{ return window.BANNON_PROPS || null; }catch(e){ return null; } }
  function has3D(){ try{ return typeof THREE !== 'undefined' && THREE.GLTFLoader && typeof scene !== 'undefined' && !!scene; }catch(e){ return false; } }
  // NOTE: this helper must NOT be named `fighters` — a function named
  // fighters would shadow the engine's global `fighters` array inside
  // itself and return the function instead of the array.
  function getFighters(){
    try{ if (typeof window !== 'undefined' && window.fighters) return window.fighters; }catch(e){}
    try{ return (typeof fighters !== 'undefined') ? fighters : []; }catch(e){ return []; }
  }

  // Resolve a key, a label ('STEEL CHAIR'), or a 2K26 prop id (4) to a WEAPONS key.
  function resolveKey(type){
    if (type == null) return null;
    if (WEAPONS[type]) return type;
    if (typeof type === 'number'){
      for (var k in WEAPONS) if (WEAPONS[k].propId === type) return k;
      return null;
    }
    var t = String(type).toUpperCase().replace(/[^A-Z0-9]+/g, '_').replace(/^_|_$$/g, '');
    if (WEAPONS['K2K_' + t]) return 'K2K_' + t;
    for (var k2 in WEAPONS) if (WEAPONS[k2].label === String(type).toUpperCase()) return k2;
    return null;
  }

  // ---- 1. REGISTER into the live weapon system ----
  function registerAll(){
    var wp = WP(); if (!wp || !wp.db || W.registered) return 0;
    var n = 0;
    for (var k in WEAPONS){
      if (wp.db[k]) continue;
      var w = WEAPONS[k];
      var spec = { url: w.glb, label: w.label, mass: w.mass, reach: w.reach,
                   integrity: (w.integrity == null ? 100 : w.integrity),
                   bleed: !!w.bleed, _2k: true, _cls: w.cls,
                   _2kKey: k, _2kPropId: w.propId };
      if (w.prop === 'table' || w.prop === 'ladder') spec.prop = w.prop;
      wp.db[k] = spec; n++;
    }
    W.registered = true;
    try{ console.log('%c[BANNON_WEAPONS_2K] ' + n + ' 2K26 weapons registered into BANNON_WEAPONS.db', 'color:#7CFC00'); }catch(e){}
    return n;
  }

  // ---- 2. SPAWN ----
  function makeItem(key, x, z){
    var w = WEAPONS[key];
    var wp = WP();
    var spec = (wp && wp.db && wp.db[key]) || null;
    var it = { id: W.nextId++, key: key, _2k: true, _2kKey: key, _2kData: w,
               spec: spec, g: null, holder: null,
               integrity: (w.integrity == null ? 100 : w.integrity),
               maxIntegrity: (w.integrity == null ? 100 : w.integrity),
               broken: false, breakState: 'intact', home: [x, z],
               _2kProp: null, loaded: false, _nogl: false };
    W.items.push(it);
    return it;
  }

  function spawnWeapon(type, x, z, opts){
    var key = resolveKey(type);
    if (!key) return null;
    var w = WEAPONS[key];
    x = (x == null ? 0 : x); z = (z == null ? 0 : z);
    opts = opts || {};
    var it = makeItem(key, x, z);
    // No 3D yet (harness / headless): a data-only item. The state machine
    // still runs on it; the mesh loads when spawnWeapon is called in-game.
    if (!has3D()){ it._nogl = true; return it; }
    var wp = WP();
    var put = function(gltf){
      try{
        var obj = gltf.scene;
        obj.traverse(function(o){ if (o.isMesh) o.castShadow = true; });
        var box = new THREE.Box3().setFromObject(obj), size = new THREE.Vector3();
        box.getSize(size);
        var span = Math.max(size.x, size.y, size.z) || 1;
        // Same scale law as the live loadItem: tables 1.8, ladders 1.9,
        // hand weapons reach+0.35. (Carts/doors use their real span.)
        var target = w.prop === 'table' ? 1.8 : w.prop === 'ladder' ? 1.9 :
                     w.prop ? Math.max(size.x, size.y, size.z) : (w.reach + 0.35);
        var s = target / span; obj.scale.setScalar(s);
        box.setFromObject(obj);
        var ctr = new THREE.Vector3(); box.getCenter(ctr);
        var g = new THREE.Group(); g.add(obj);
        obj.position.set(-ctr.x, -box.min.y, -ctr.z);
        g.position.set(x, -0.83, z);
        scene.add(g);
        it.g = g; it.loaded = true;
        if (w.prop === 'table' || w.prop === 'ladder'){
          box.setFromObject(g);
          it.topY = box.max.y;
          it.half = { x: (box.max.x - box.min.x) / 2, z: (box.max.z - box.min.z) / 2 };
        }
        if (wp && wp.items) wp.items.push(it);
        // Ladders/tables/chairs join the prop-interaction framework so
        // climb / reach / vault / dive-off resolve against the 2K26 model.
        var pr = PR();
        if (pr && (w.prop === 'ladder' || w.prop === 'table')){
          try{ it._2kProp = pr.register(w.prop, x, z, { obj: g, state: w.prop === 'ladder' ? 'upright' : 'standing' }); }catch(e){}
        }
        if (opts.onLoad) try{ opts.onLoad(it); }catch(e){}
      }catch(e){}
    };
    try{
      var L = new THREE.GLTFLoader();
      var tryCdn = function(){
        var cdn = (typeof window !== 'undefined' && window.MODEL_CDN_BASE) ||
                  'https://raw.githubusercontent.com/mhvnsnt/Bannon/main/';
        try{ L.load(cdn + w.glb, put, undefined, function(){}); }catch(e){}
      };
      L.load(w.glb, put, undefined, function(){
        // Real GLB missing (extraction pending): try the mapped interim
        // real-geometry model, then the CDN copy of the real GLB.
        var interim = INTERIM[key];
        if (interim){
          try{
            L.load(interim, function(g){
              try{ console.log('%c[BANNON_WEAPONS_2K] ' + w.label + ': real GLB not in repo yet — using interim ' + interim, 'color:#FFA500'); }catch(e){}
              put(g);
            }, undefined, tryCdn);
            return;
          }catch(e){}
        }
        tryCdn();
      });
    }catch(e){}
    return it;
  }

  function spawnAll(){
    if (W.spawned || !has3D()) return 0;
    var wp = WP(); if (!wp || !wp.db) return 0;
    W.spawned = true;
    var n = 0;
    SPAWNS.forEach(function(s){ if (spawnWeapon(s[0], s[1], s[2])) n++; });
    return n;
  }

  // ---- 3. BREAK STATE MACHINE ----
  // states: [[name, threshold], ...] ordered intact -> ... -> final.
  // Integrity states: threshold = integrity fraction at/above which the
  // state holds. Force states: [name, N, 'N'] (tables/ladders).
  function stateOf(item){
    var w = item._2kData || WEAPONS[item._2kKey];
    if (!w) return item.breakState || 'intact';
    if (item.broken){
      var last = w.states[w.states.length - 1];
      return last[0];
    }
    if (w.prop === 'table' || w.prop === 'ladder' || w.integrity == null)
      return item.breakState || 'intact'; // force-driven; set by applyForce
    var frac = item.maxIntegrity ? (item.integrity / item.maxIntegrity) : 0;
    var cur = w.states[0][0];
    for (var i = 0; i < w.states.length; i++){
      var st = w.states[i];
      if (st.length >= 3 && st[2] === 'N') continue;
      if (st[1] == null) continue;
      if (st[1] >= frac) cur = st[0];
    }
    return cur;
  }

  function fireBreak(item, from, to){
    var ev = { id: item.id, key: item._2kKey, label: (item._2kData && item._2kData.label) || item.key,
               from: from, to: to, at: (typeof performance !== 'undefined' ? performance.now() : Date.now()) };
    W.breakListeners.forEach(function(fn){ try{ fn(ev); }catch(e){} });
    try{ if (typeof announce === 'function') announce(ev.label + ' ' + to.toUpperCase(), ''); }catch(e){}
  }

  // Visual for a break state. The .mcd carries ONE mesh (the _b/_bb/_d .hkt
  // files are physics shapes, not meshes), so dented/damaged is a runtime
  // bend: group tilt + squash. Approximation, documented in the header.
  function applyBreakVisual(item, state){
    if (!item.g) return;
    try{
      var g = item.g;
      if (state === 'dented' || state === 'damaged'){
        g.rotation.z = 0.12; g.scale.y = 0.96;
      } else if (state === 'broken'){
        g.rotation.z = 0.30; g.scale.y = 0.90; g.position.y -= 0.05;
      } else if (state === 'shattered'){
        // The live system hides the mesh at integrity <= 0; if it hasn't
        // run yet, hide here too. Debris = engine dust FX, not a model.
        g.visible = false;
        try{ if (typeof spawnMatDust === 'function') spawnMatDust(g.position.x, g.position.z, 3.5); }catch(e){}
        try{ if (typeof spawnSpark === 'function') spawnSpark(g.position.x, g.position.y + 0.5, g.position.z); }catch(e){}
      }
    }catch(e){}
  }

  // Advance the state machine for one item; returns true on a transition.
  // Only the FINAL state in a weapon's chain is terminal (broken=true,
  // dropped from the holder). Intermediate states (a chair's 'dented' at
  // 0.66, 'broken' at 0.33) are visual-only — the weapon stays usable
  // until it reaches the final state. Visibility: the live system hides
  // the mesh at integrity <= 0; this function never un-hides it.
  function advance(item){
    var to = stateOf(item);
    var from = item.breakState || 'intact';
    if (to === from) return false;
    item.breakState = to;
    var w = item._2kData;
    var isFinal = !!(w && w.states && w.states[w.states.length - 1][0] === to);
    applyBreakVisual(item, to);
    if (isFinal){
      item.broken = true;
      if (item.holder && item.holder._weapon === item){
        try{ item.holder._weapon = null; }catch(e){}
        item.holder = null;
      }
      if (to === 'shattered' && item.g) try{ item.g.visible = false; }catch(e){}
    }
    fireBreak(item, from, to);
    return true;
  }

  // Force a break (physics-lane API). opts.state picks the target state
  // (default: the final state). opts.silent skips announce/callbacks.
  function breakWeapon(id, opts){
    opts = opts || {};
    var it = null;
    for (var i = 0; i < W.items.length; i++) if (W.items[i].id === id){ it = W.items[i]; break; }
    if (!it || it.broken) return false;
    var w = it._2kData;
    var target = opts.state || (w && w.states[w.states.length - 1][0]) || 'broken';
    it.integrity = 0;
    it.broken = true;
    var from = it.breakState || 'intact';
    it.breakState = target;
    if (it.holder && it.holder._weapon === it){ try{ it.holder._weapon = null; }catch(e){} it.holder = null; }
    if (it._2kProp){ try{ PR().setState(it._2kProp, 'broken'); }catch(e){} }
    applyBreakVisual(it, target);
    if (it.g) try{ it.g.visible = false; }catch(e){}
    if (!opts.silent) fireBreak(it, from, target);
    return true;
  }

  // Force-based break for tables/ladders (physics-lane API). forceN is the
  // impact force in newtons; the threshold comes from the weapon's data
  // (placeholder 350N tables / 500N ladders until PropsData_BreakSettings
  // decodes). Returns true if the impact broke the prop.
  function applyForce(item, forceN){
    if (!item || item.broken) return false;
    var w = item._2kData || WEAPONS[item._2kKey];
    if (!w) return false;
    var thr = null;
    for (var i = 0; i < w.states.length; i++)
      if (w.states[i].length >= 3 && w.states[i][2] === 'N') thr = w.states[i][1];
    if (thr == null) return false;
    if (forceN <= thr) return false;
    var from = item.breakState || 'intact';
    item.broken = true; item.breakState = 'broken';
    if (item.g) try{ item.g.rotation.z = 0.5; item.g.position.y -= 0.28; }catch(e){}
    if (item._2kProp){ try{ PR().setState(item._2kProp, 'broken'); }catch(e){} }
    try{ if (typeof spawnMatDust === 'function' && item.g) spawnMatDust(item.g.position.x, item.g.position.z, 3.5); }catch(e){}
    fireBreak(item, from, 'broken');
    return true;
  }

  // ---- 4. LADDER FORCE WATCH (mirrors the live tlc() table watch) ----
  // A body falling onto a 2K26 ladder with enough force breaks it.
  function ladderWatch(dt){
    var fs = getFighters(); if (!fs.length) return;
    for (var i = 0; i < W.items.length; i++){
      var it = W.items[i];
      if (!it._2k || !it._2kData || it._2kData.prop !== 'ladder' || it.broken || !it.g || !it.half) continue;
      for (var j = 0; j < fs.length; j++){
        var f = fs[j]; if (!f) continue;
        var p; try{ p = f.worldJoint('pelvis'); }catch(e){ continue; }
        var pv = f.__w2kLadPrev || p;
        var vy = (p.y - pv.y) / Math.max(dt, 1e-3);
        f.__w2kLadPrev = { x: p.x, y: p.y, z: p.z };
        if (vy < -2.0 && Math.abs(p.x - it.g.position.x) < it.half.x &&
            Math.abs(p.z - it.g.position.z) < it.half.z &&
            p.y < it.topY + 0.35 && p.y > it.topY - 0.4){
          var force = 100 * Math.min(3.8, -vy); // same law as the table watch
          if (applyForce(it, force)){
            try{ f.poise = Math.max(0, (f.poise || 100) - (-vy) * 8 * 2.2); f.hp = Math.max(0, f.hp - force * 0.9); }catch(e){}
            try{ if (typeof announce === 'function') announce('THROUGH THE LADDER!', (f.opts && f.opts.name) || ''); }catch(e){}
          }
        }
      }
    }
  }

  // ---- 5. THUMBTACKS (2K26: pour the pouch, slams in the zone bleed) ----
  function pourThumbtacks(x, z, opts){
    opts = opts || {};
    var zone = { id: W.nextId++, x: x, z: z, r: opts.r || 0.8, _tackZone: true };
    W.zones.push(zone);
    try{ if (typeof announce === 'function') announce('THUMBTACKS ON THE MAT!', ''); }catch(e){}
    return zone;
  }

  function tackWatch(dt){
    if (!W.zones.length) return;
    var fs = getFighters();
    for (var i = 0; i < fs.length; i++){
      var f = fs[i]; if (!f) continue;
      var p; try{ p = f.worldJoint('pelvis'); }catch(e){ continue; }
      var pv = f.__w2kTackPrev || p;
      var vy = (p.y - pv.y) / Math.max(dt, 1e-3);
      f.__w2kTackPrev = { x: p.x, y: p.y, z: p.z };
      if (vy > -1.5) continue; // must be FALLING into the tacks
      if ((f.__w2kTackCd || 0) > 0){ f.__w2kTackCd -= dt; continue; }
      for (var j = 0; j < W.zones.length; j++){
        var zn = W.zones[j];
        if (Math.hypot(p.x - zn.x, p.z - zn.z) > zn.r) continue;
        f.__w2kTackCd = 1.5;
        var done = false;
        try{ if (typeof applyDamage === 'function'){
          applyDamage(f, 18, null, { power: 55, height: 'MID', traj: 'STRAIGHT', limb: 'THUMBTACKS', name: 'THUMBTACKS' }, true);
          done = true; } }catch(e){}
        if (!done){ try{ f.hp = Math.max(0, (f.hp == null ? 100 : f.hp) - 18); }catch(e){} }
        try{ if (window.__spawnBlood) window.__spawnBlood(p.x, p.y, p.z, 3, 0.9); }catch(e){}
        try{ if (typeof announce === 'function') announce('INTO THE THUMBTACKS!', (f.opts && f.opts.name) || ''); }catch(e){}
        break;
      }
    }
  }

  // ---- 6. STACKABLE TABLES (2K26: pile two, drive through both) ----
  function stackTables(topId, bottomId){
    var top = null, bottom = null;
    for (var i = 0; i < W.items.length; i++){
      if (W.items[i].id === topId) top = W.items[i];
      if (W.items[i].id === bottomId) bottom = W.items[i];
    }
    if (!top || !bottom || !top.g || !bottom.g || top.broken || bottom.broken) return false;
    if (top._2kData.prop !== 'table' || bottom._2kData.prop !== 'table') return false;
    try{
      top.g.position.x = bottom.g.position.x;
      top.g.position.z = bottom.g.position.z;
      top.g.position.y = (bottom.topY != null ? bottom.topY : 1.0) - 0.83;
      top.topY = (top.topY || 1.0) + (bottom.topY || 1.0);
      if (top._2kProp){ try{ PR().setState(top._2kProp, 'stacked'); }catch(e){} }
      try{ if (typeof announce === 'function') announce('TABLES STACKED!', ''); }catch(e){}
      return true;
    }catch(e){ return false; }
  }

  // ---- 7. TICK ----
  function tick(dt){
    try{ registerAll(); }catch(e){}
    try{ spawnAll(); }catch(e){}
    dt = dt || 0.05;
    try{
      for (var i = 0; i < W.items.length; i++){
        var it = W.items[i];
        if (!it._2k || it.broken) continue;
        // The live swing hook deducts integrity directly; the state machine
        // reads it here. If the live system already flagged broken, the
        // final transition fires once through advance().
        if (it.integrity <= 0 && !it.broken){ it.broken = true; }
        advance(it);
      }
    }catch(e){}
    try{ ladderWatch(dt); }catch(e){}
    try{ tackWatch(dt); }catch(e){}
  }

  function getWeapon(id){
    for (var i = 0; i < W.items.length; i++) if (W.items[i].id === id) return W.items[i];
    return null;
  }
  function listWeapons(){ return W.items.slice(); }
  function onBreak(fn){ if (typeof fn === 'function') W.breakListeners.push(fn); }

  // Pour key: P while holding the thumbtacks pouch. Additive; no engine
  // key is remapped.
  try{
    if (typeof document !== 'undefined' && document.addEventListener){
      document.addEventListener('keydown', function(e){
        if (e.key !== 'p' && e.key !== 'P') return;
        var t = e.target;
        if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA')) return;
        try{
          var fs = getFighters();
          var f = null;
          for (var i = 0; i < fs.length; i++) if (fs[i] && fs[i].isPlayer){ f = fs[i]; break; }
          f = f || fs[0];
          if (!f || !f._weapon || f._weapon._2kKey !== 'K2K_THUMBTACKS_POUCH') return;
          var p = f.worldJoint('pelvis');
          pourThumbtacks(p.x, p.z);
          // The pouch is spent: drop it (the live drop is engine-owned; we
          // just release the hold and hide the pouch item).
          var it = f._weapon; f._weapon = null; it.holder = null;
          if (it.g) try{ it.g.visible = false; }catch(e){}
          it.broken = true; it.breakState = 'spent';
        }catch(e){}
      });
    }
  }catch(e){}

  // Per-frame tick, same 50ms cadence as BANNON_WEAPONS.
  try{
    if (typeof setInterval === 'function'){
      var last = (typeof performance !== 'undefined' ? performance.now() : Date.now());
      W.tickHandle = setInterval(function(){
        var n = (typeof performance !== 'undefined' ? performance.now() : Date.now());
        var dt = Math.min(0.08, (n - last) / 1000); last = n;
        tick(dt);
      }, 50);
    }
  }catch(e){}

  try{ console.log('%c[BANNON_WEAPONS_2K] loaded — 59 2K26 weapons, break-state machine armed (integrity/thresholds: placeholder pending PropConfig decode)', 'color:#7CFC00'); }catch(e){}

  return {
    WEAPONS: WEAPONS,
    SPAWNS: SPAWNS,
    registerAll: registerAll,
    spawnWeapon: spawnWeapon,
    spawnAll: spawnAll,
    breakWeapon: breakWeapon,
    applyForce: applyForce,
    getWeapon: getWeapon,
    listWeapons: listWeapons,
    pourThumbtacks: pourThumbtacks,
    stackTables: stackTables,
    onBreak: onBreak,
    stateOf: stateOf,
    resolveKey: resolveKey,
    durabilityModel: {
      formula: 'hits-to-break ~= integrity / (1.2 * massKg * classWear), swingVel ~3.0 (engine swing-wear math)',
      classWear: { blunt: 1.0, edged: 0.6, shatter: 99.0, firearm: 2.2, sport: 0.4, furniture: 0.8, misc: 1.0 },
      classPow: { blunt: 1.00, edged: 0.85, shatter: 1.45, firearm: 1.15, sport: 0.45, furniture: 1.20, misc: 1.00 },
      tableBreakN: 350,
      ladderBreakN: 500,
      provenance: 'PLACEHOLDER — integrity numbers, break thresholds and damage values are stand-ins. The real numbers live in PropConfig.jsfb + MoveData/Havok/PropsData_BreakSettings.jsfb (decode pending VM extraction). Real: prop ids, names, file lists, havok break-variant existence, Island skin mappings.'
    },
    _state: W,
    _tick: tick,
    _stop: function(){ try{ if (W.tickHandle) clearInterval(W.tickHandle); }catch(e){} }
  };
})();
