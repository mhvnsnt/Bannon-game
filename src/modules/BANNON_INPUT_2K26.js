/* BANNON_INPUT_2K26 — lane T (2026-12-23). Owner controls ON TOP of WWE 2K26.
   2K26 layer (extract-sourced): action categories per position/zone/state from
   modding-community decoded registry (assets/data/2k26_everything_registry.json)
   + later verified held counts; full denominators in
   assets/data/input_2k26_matrix.json. No 2K input CODE exists in held files.
   Owner layer (rebuilt, labelled): ◇DODGE/REV □LIGHT ✕HEAVY ★FINISHER
   △STRIKE+ ○GRAB + MOVE stick + APEX LIFT stick + RB/RUN/MOD (lane K law).
   Dispatch: resolve(position,input) -> {action,category_2k26}; dispatch()
   records + forwards to existing handlers when present (zoneAction /
   playerAttack guarded), never a parallel fight system. DOM recorder listens
   on the exact owner elements touch/gamepad already drive. ?input=1 overlay.
   Kill switch window.BANNON_INPUT_2K26_OFF. -- Muse Cape (lane T) */
(function(){'use strict';
if(typeof window!=='undefined'&&window.BANNON_INPUT_2K26_OFF)return;
if(typeof window!=='undefined'&&window.BANNON_INPUT_2K26)return;
var INPUTS=["jab", "cross", "kick", "grab", "special", "block", "zone", "run", "mod", "move", "apex", "taunt"];
var MATRIX={"ring_center": {"jab": ["light_strike", "punch_strike"], "cross": ["heavy_strike", "punch_strike"], "kick": ["strike_plus", "punch_strike"], "grab": ["front_grapple", "grapple"], "special": ["finisher", "grapple_front"], "block": ["dodge_reversal", "system"], "zone": ["context_pin_whip", "whip"], "run": ["run", "running"], "mod": ["power_modifier", "system"], "move": ["move_face", "system"], "apex": ["lift_carry", "carry"], "taunt": ["taunt", "taunt"]}, "ring_corner": {"jab": ["corner_light", "corner"], "cross": ["corner_heavy", "corner"], "kick": ["corner_strike_plus", "corner"], "grab": ["corner_grapple", "corner"], "special": ["corner_finisher", "corner"], "block": ["corner_reversal", "system"], "zone": ["climb_turnbuckle", "turnbuckle"], "run": ["springboard_corner_run", "springboard"], "mod": ["corner_reposition", "corner"], "move": ["corner_position", "corner"], "apex": ["avalanche_lift_tree_of_woe", "carry"], "taunt": ["taunt", "taunt"]}, "turnbuckle_middle_rope": {"jab": ["middle_dive_light", "middle_rope"], "cross": ["middle_dive_heavy", "middle_rope"], "kick": ["middle_dive_strike_plus", "dive"], "grab": ["middle_grapple", "middle_rope"], "special": ["middle_finisher_dive", "dive"], "block": ["middle_counter", "system"], "zone": ["climb_to_top_or_springboard_middle", "springboard"], "run": ["springboard_middle_run", "springboard"], "mod": ["perch_modifier", "middle_rope"], "move": ["climb_descend", "turnbuckle"], "apex": ["perch_lift_flip", "carry"], "taunt": ["taunt_perch", "taunt"]}, "turnbuckle_top_rope": {"jab": ["top_dive_light", "top_rope"], "cross": ["top_dive_heavy", "top_rope"], "kick": ["top_dive_strike_plus", "dive"], "grab": ["top_grapple", "top_rope"], "special": ["top_finisher_dive", "dive"], "block": ["top_counter_catch", "system"], "zone": ["top_springboard", "springboard"], "run": ["top_run_dive", "springboard"], "mod": ["perch_modifier", "top_rope"], "move": ["descend", "turnbuckle"], "apex": ["midair_flip_twist", "dive"], "taunt": ["taunt_top", "taunt"]}, "ropes_inside": {"jab": ["rope_light", "rope"], "cross": ["rope_heavy", "rope"], "kick": ["rope_strike_plus", "rope"], "grab": ["rope_grapple_lean", "rope_grab_lean"], "special": ["rope_finisher", "rope"], "block": ["rope_reversal", "system"], "zone": ["exit_apron_or_rope_grab_springboard", "springboard"], "run": ["rebound_run", "running"], "mod": ["rope_reposition", "rope"], "move": ["rope_approach_angle", "rope"], "apex": ["rope_lift", "carry"], "taunt": ["taunt", "taunt"]}, "apron": {"jab": ["apron_light", "apron"], "cross": ["apron_heavy", "apron"], "kick": ["apron_strike_plus", "apron"], "grab": ["apron_grapple", "apron"], "special": ["apron_finisher", "apron"], "block": ["apron_reversal", "system"], "zone": ["enter_ring_drop_floor_climb_post", "apron"], "run": ["apron_springboard_run", "springboard"], "mod": ["apron_reposition", "apron"], "move": ["apron_walk", "apron"], "apex": ["apron_lift", "carry"], "taunt": ["taunt_apron", "taunt"]}, "floor": {"jab": ["floor_light_weapon", "weapon"], "cross": ["floor_heavy_weapon", "weapon"], "kick": ["floor_strike_plus_weapon", "weapon"], "grab": ["floor_grapple_weapon_throw", "grapple"], "special": ["floor_finisher", "grapple_front"], "block": ["floor_reversal", "system"], "zone": ["climb_apron_weapon_pickup", "weapon"], "run": ["floor_run_springboard_apron", "springboard"], "mod": ["floor_reposition", "floor_outside"], "move": ["floor_move", "floor_outside"], "apex": ["floor_lift", "carry"], "taunt": ["taunt_floor", "taunt"]}, "running": {"jab": ["running_light", "strike_run"], "cross": ["running_heavy", "strike_run"], "kick": ["running_strike_plus", "strike_run"], "grab": ["running_grapple", "running"], "special": ["running_finisher", "running"], "block": ["dodge_roll", "system"], "zone": ["springboard_running", "springboard"], "run": ["sprint_rebound", "running"], "mod": ["run_modifier", "running"], "move": ["run_steer", "running"], "apex": ["running_lift", "carry"], "taunt": ["taunt_run_cancel", "taunt"]}, "grapple_carry": {"jab": ["grapple_light", "grapple"], "cross": ["grapple_heavy_slam", "grapple"], "kick": ["grapple_strike_plus", "grapple"], "grab": ["throw_slam", "grapple_front"], "special": ["grapple_finisher", "grapple_front"], "block": ["escape_reversal", "system"], "zone": ["whip_to_ropes_corner", "whip"], "run": ["carry_run", "carry"], "mod": ["submission_power", "submission"], "move": ["carry_walk_turn", "carry"], "apex": ["lift_turn_position", "carry"], "taunt": ["taunt_grapple", "taunt"]}, "downed_opponent": {"jab": ["ground_light", "ground"], "cross": ["ground_heavy", "ground"], "kick": ["ground_strike_plus", "ground"], "grab": ["submission", "submission"], "special": ["ground_finisher", "ground"], "block": ["ground_reversal_getup", "system"], "zone": ["pin", "ground"], "run": ["run_to_downed", "running"], "mod": ["submission_power", "submission"], "move": ["circle_downed", "ground"], "apex": ["lift_up", "carry"], "taunt": ["taunt_downed", "taunt"]}, "airborne": {"jab": ["dive_light", "dive"], "cross": ["dive_heavy", "dive"], "kick": ["dive_strike_plus", "dive"], "grab": ["catch_grapple", "dive"], "special": ["air_finisher", "dive"], "block": ["counter_catch_reversal", "system"], "zone": ["springboard_takeoff", "springboard"], "run": ["air_momentum", "dive"], "mod": ["air_modifier", "dive"], "move": ["air_steer", "dive"], "apex": ["flip_twist", "dive"], "taunt": ["taunt_air", "taunt"]}, "grapple_back": {"jab": ["back_light", "grapple_back"], "cross": ["back_heavy", "grapple_back"], "kick": ["back_strike_plus", "grapple_back"], "grab": ["back_grapple_throw", "grapple_back"], "special": ["back_finisher", "grapple_back"], "block": ["back_escape", "system"], "zone": ["back_whip", "whip"], "run": ["back_carry_run", "carry"], "mod": ["back_submission", "submission"], "move": ["back_walk", "grapple_back"], "apex": ["back_lift", "carry"], "taunt": ["taunt_back", "taunt"]}, "weapon_held": {"jab": ["weapon_light", "weapon"], "cross": ["weapon_heavy", "weapon"], "kick": ["weapon_strike_plus", "weapon"], "grab": ["weapon_throw_grapple", "weapon"], "special": ["weapon_finisher", "weapon"], "block": ["weapon_block_reversal", "system"], "zone": ["weapon_drop_pickup", "weapon"], "run": ["weapon_running_strike", "weapon"], "mod": ["weapon_power", "weapon"], "move": ["weapon_move", "weapon"], "apex": ["weapon_lift", "carry"], "taunt": ["taunt_weapon", "taunt"]}};
var ZONING={"ring_to_apron": {"kind": "dedicated-held", "clip": "Female Ring Out 1", "motion_id": 37703}, "apron_to_floor": {"kind": "dedicated-held", "clip": "Apron Guillotine Drop", "motion_id": 57004}, "floor_to_apron": {"kind": "dedicated-held", "clip": "2K26 Apron DDT 1", "motion_id": 53007}, "apron_to_ring": {"kind": "dedicated-held", "clip": "Reach - Forearm from Apron -> Ring", "motion_id": 4820}, "ring_to_turnbuckle": {"kind": "dedicated-held", "clip": "Five Star Rope Climb", "motion_id": 155}, "turnbuckle_to_middle_rope": {"kind": "dedicated-held", "clip": "Leaning Middle Rope Choke", "motion_id": 55821}, "middle_to_top_rope": {"kind": "dedicated-held", "clip": "2K26 Top Rope Brainbuster", "motion_id": 56220}, "top_rope_dive": {"kind": "dedicated-held", "clip": "2K26 Diving Clothesline 2", "motion_id": 45005}, "springboard_running": {"kind": "dedicated-held", "clip": "Running Springboard Back Elbow 1", "motion_id": 45311}, "springboard_corner": {"kind": "dedicated-held", "clip": "Corner Springboard Spear 1", "motion_id": 45725}, "springboard_inside": {"kind": "dedicated-held", "clip": "Basement Springboard Dropkick", "motion_id": 56957}, "springboard_rope_grab": {"kind": "dedicated-held", "clip": "Grab Reversal - Rope Stunned", "motion_id": 135}, "punch": {"kind": "dedicated-held", "clip": "2K26 Body Punch 5", "motion_id": 40185}, "weapon_strike": {"kind": "dedicated-held", "clip": "Chair Strike vs Standing", "motion_id": 15030}, "whip_to_ropes": {"kind": "dedicated-held", "clip": "Braid Whip", "motion_id": 39926}};
var state={last:null,count:0,byPosition:{}};
function resolve(position,input){
  var p=MATRIX[position]; if(!p)return null;
  var c=p[input]; if(!c)return null;
  return {position:position,input:input,action:c[0],category_2k26:c[1],
    layer:'owner-input-on-2k26-category'};
}
function dispatch(position,input,ctx){
  var r=resolve(position,input); if(!r)return null;
  state.last=r; state.count++;
  state.byPosition[position]=(state.byPosition[position]||0)+1;
  if(typeof window!=='undefined'){
    if(input==='zone'&&typeof window.zoneAction==='function')window.zoneAction(ctx);
    else if(typeof window.playerAttack==='function'&&
      ['jab','cross','kick','grab','special'].indexOf(input)>=0)
      window.playerAttack(input,ctx);
    if(window.BANNON_ZONING&&window.BANNON_ZONING.recordInput)
      window.BANNON_ZONING.recordInput(r);
  }
  return r;
}
function positionFromZone(z){
  return {ring:'ring_center',corner:'ring_corner',middle:'turnbuckle_middle_rope',
    top:'turnbuckle_top_rope',ropes:'ropes_inside',apron:'apron',floor:'floor',
    running:'running',grapple:'grapple_carry',downed:'downed_opponent',
    airborne:'airborne'}[z]||'ring_center';
}
var api={INPUTS:INPUTS,MATRIX:MATRIX,ZONING_EDGES:ZONING,state:state,
  resolve:resolve,dispatch:dispatch,positionFromZone:positionFromZone,
  positions:Object.keys(MATRIX)};
if(typeof window!=='undefined'){
  window.BANNON_INPUT_2K26=api;
  document.addEventListener('mousedown',function(e){
    var t=e.target,btn=t&&t.closest?t.closest('.act-btn[data-btn]'):null;
    var pill=t&&t.closest?t.closest('#btnZone,#btnRun,#btnMod'):null;
    var input=btn?btn.getAttribute('data-btn'):
      pill?({btnZone:'zone',btnRun:'run',btnMod:'mod'})[pill.id]:null;
    if(!input)return;
    var z=(window.BANNON_ZONING&&window.BANNON_ZONING.state&&
      window.BANNON_ZONING.state.zone)||'ring';
    var r=resolve(positionFromZone(z),input);
    if(r){state.last=r;state.count++;}
  },true);
  if(/[?&]input=1/.test(location.search)){
    var d=document.createElement('div');
    d.style.cssText='position:fixed;left:8px;top:8px;z-index:9999;color:#fff;'+
      'background:rgba(0,0,0,.65);font:12px monospace;padding:8px';
    d.textContent='INPUT_2K26 '+api.positions.length+' positions x '+
      INPUTS.length+' owner inputs = '+(api.positions.length*INPUTS.length)+
      ' cells; zoning edges '+Object.keys(ZONING).length;
    document.body.appendChild(d);
  }
}
if(typeof module!=='undefined'&&module.exports)module.exports=api;
})();
