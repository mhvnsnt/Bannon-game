/* BANNON_GAMEPLAY_2K26 — lane X+BE targeting (2026-12-23). Gameplay = WWE 2K26 base,
   owner CUSTOM layer explicit ON TOP (controls/inputs WWE doesn't have).
   2K26 layer extract-sourced: animit-move-map 8,321 moves (530 reversal/
   counter named, 1,489 sole-user unique, 970 signature rows, 769 shared
   base >=50 wrestlers) + roster_movesets 689 chars x 439 slots.
   Individual movesets KEPT: dispatch(position,input,character) resolves
   lane-T action -> character's OWN moveset slot -> that character's clip;
   base anims are the shared pool, unique = sole_user/signature rows.
   CUSTOM (owner, not in WWE): apex_lift_stick, strike_plus,
   dodge_rev_combined, finisher_satellite, zone_context, run_mod_pills,
   camera_stick, taunts_4plus1, stun_daze, ground_back_fighting,
   version_swap, selectable_reversals, create_reversal, momentum_rules,
   glass_ui. Full registry assets/data/gameplay_2k26_registry.json.
   Playback: forwards clip to window.playClip/playMove/playerAttack when
   present (guarded), records every activation. ?gameplay=1 overlay.
   Kill switch window.BANNON_GAMEPLAY_2K26_OFF. -- Muse Cape (lane X) */
(function(){'use strict';
if(typeof window!=='undefined'&&window.BANNON_GAMEPLAY_2K26_OFF)return;
if(typeof window!=='undefined'&&window.BANNON_GAMEPLAY_2K26)return;
var SLOTMAP={"ring_center": {"jab": "ST_F_LIGHT", "cross": "ST_F_HEAVY", "kick": "ST_F_ENDER_SQ", "grab": "ST_F_LGRAP", "special": "FIN_RING", "block": "CT_COUNTER_STRK"}, "ring_corner": {"jab": "CN_F_HGRAP", "cross": "CN_F_HGRAP", "kick": "CN_F_HGRAP", "grab": "CN_F_HGRAP", "special": "SIG_CORNER", "block": "CT_COUNTER_GRAP"}, "turnbuckle_middle_rope": {"jab": "SB_TR_ST", "cross": "SB_TR_ST", "kick": "SB_TR_SUP", "grab": "SB_TR_SUP", "special": "SB_TR_SUP", "block": "CT_COUNTER_GRAP"}, "turnbuckle_top_rope": {"jab": "SB_TR_ST", "cross": "SB_TR_ST", "kick": "SB_TR_SUP", "grab": "SB_TR_SUP", "special": "SB_TR_SUP", "block": "CT_COUNTER_GRAP"}, "ropes_inside": {"jab": "RP_L_HGRAP", "cross": "RP_L_HGRAP", "kick": "RP_L_HGRAP", "grab": "RP_L_HGRAP", "special": "SIG_RING", "block": "CT_COUNTER_STRK"}, "apron": {"jab": "OA_WEAP_STRK", "cross": "OA_WEAP_STRK", "kick": "OA_WEAP_STRK", "grab": "OA_WEAP_GRAP", "special": "SIG_RING", "block": "CT_COUNTER_GRAP"}, "floor": {"jab": "OA_WEAP_STRK", "cross": "OA_WEAP_STRK", "kick": "OA_WEAP_STRK", "grab": "OA_WEAP_GRAP", "special": "FIN_RING", "block": "CT_COUNTER_STRK"}, "running": {"jab": "RS_F_LIGHT", "cross": "RS_F_HEAVY", "kick": "RS_F_HEAVY", "grab": "RS_G_GRAP", "special": "FIN_RING", "block": "DF_PARRY"}, "grapple_carry": {"jab": "ST_F_LGRAP", "cross": "ST_F_HGRAP", "kick": "ST_F_ENDER_X", "grab": "ST_F_HGRAP", "special": "FIN_RING", "block": "DF_BRK_GRAP"}, "downed_opponent": {"jab": "TG_GROUND", "cross": "TG_GROUND", "kick": "TG_GROUND", "grab": "SUB_T_NECK", "special": "FIN_RING", "block": "CT_COUNTER_GRAP"}, "airborne": {"jab": "SB_RS_ST", "cross": "SB_RS_ST", "kick": "SB_RS_SUP", "grab": "SB_RS_SUP", "special": "SB_RS_SUP", "block": "CT_COUNTER_GRAP"}, "grapple_back": {"jab": "ST_R_LGRAP", "cross": "ST_R_HGRAP", "kick": "ST_R_HGRAP", "grab": "ST_R_HGRAP", "special": "FIN_RING", "block": "CT_COUNTER_REAR"}, "weapon_held": {"jab": "OA_WEAP_STRK", "cross": "OA_WEAP_STRK", "kick": "OA_WEAP_STRK", "grab": "OA_WEAP_GRAP", "special": "FIN_RING", "block": "DF_PARRY"}};
var CUSTOM=["apex_lift_stick", "strike_plus", "dodge_rev_combined", "finisher_satellite", "zone_context", "run_mod_pills", "camera_stick", "taunts_4plus1", "stun_daze", "ground_back_fighting", "version_swap", "selectable_reversals", "create_reversal", "momentum_rules", "glass_ui"];
var REV_POOL={"strike_stand": ["Ankle Stomp Reversal", "Dual Chops - reversal", "Head Stomp - Reversal", "Reversal - Kick to Stomach from Corner Seated", "Dual Superkicks - reversal", "Enzuigiri Reversal 1"], "system": ["Ankle Stomp Reversal", "Shove Back Reversal", "Stomp - Reversal", "Cyclone Kick - Reversal", "Cyclone Kick - Reversal 2"], "grapple_front": ["Dual DDTs - reversal", "Dual Suplexes - reversal", "Dual Powerbombs - reversal", "Dual Spears - reversal", "Reversal - Table Gutwrench Powerbomb", "Shove Back Reversal"], "dive": ["Reversal - Diving Double Axe Handle 3", "Diving Body Block - Reversal", "Diving Code Red - Reversal", "Reversal - Springboard Moonsault DDT", "Springboard Headbutt - reversal", "Flip Senton - Reversal"], "ground": ["Reverse Mat Slam 2", "Reversal - Corner Foot Choke", "Elbow Drop - Reversal 2", "Reverse Mat Slam 1", "Mongolian Chop 2 - Reversal", "Roundhouse Kick vs Kneel - Reversal"], "corner": ["Running Back Elbow - Reversal", "Running Back Elbow - reversal", "Corner Dropkick 5 - REVERSE", "Corner Tiger Feint Kick - reversal", "Running Hip Attack 5 - Reversal", "Reversal - Gamenigiri"], "grapple_back": ["2K26 Reverse DDT 3", "Knee Smash/Reverse DDT Combo", "Reverse Chokeslam 2", "Reverse Front Slam", "Full Nelson Reverse STO", "Reverse Fireman's Drop"], "strike_run": ["Body Block - Reversal", "Shoulder Tackle - Reversal", "Running Enzuigiri - Reversal", "Running Superkick 2 - Reversal", "Running European Uppercut - Reversal"], "springboard": ["Reversal - Spingboard Overhead Chop", "Reversal - Slingshot Dropkick", "Reversal - Springboard Hurricanrana 5"], "rope": ["Reverse Bronco Buster", "Reverse Hotshot"], "taunt": ["Reversal - clothesline into tranquillo taunt"]};
var REV_SLOTS=['rev_strike','rev_grapple','rev_corner','rev_ground',
 'rev_dive','rev_running','rev_weapon','rev_springboard'];
var REV_CAT={rev_strike:'strike_stand',rev_grapple:'grapple_front',
 rev_corner:'corner',rev_ground:'ground',rev_dive:'dive',
 rev_running:'strike_run',rev_weapon:'grapple_front',
 rev_springboard:'springboard'};
var state={last:null,count:0,played:0,bySlot:{}};
var reversalSel={},customReversals={};
function lsGet(k){try{return typeof localStorage!=='undefined'?
 JSON.parse(localStorage.getItem(k)||'null'):null;}catch(e){return null;}}
function lsSet(k,v){try{if(typeof localStorage!=='undefined')
 localStorage.setItem(k,JSON.stringify(v));}catch(e){}}
reversalSel=lsGet('bannon_reversal_slots')||{};
customReversals=lsGet('bannon_custom_reversals')||{};
function characterClip(character,slot){
 /* player's editor edits win (roster_movesets note), then roster sets */
 var edit=lsGet('bannon_moveset_slots');
 var src=(edit&&edit[character])||
  (typeof window!=='undefined'&&window.BANNON_ROSTER_MOVESETS&&
   window.BANNON_ROSTER_MOVESETS.sets&&
   window.BANNON_ROSTER_MOVESETS.sets[character])||null;
 if(!src||!src[slot])return null;
 var v=src[slot];return Array.isArray(v)?(v[0]||null):v;
}
function resolve(position,input,character){
 var inp=(typeof window!=='undefined'&&window.BANNON_INPUT_2K26)?
  window.BANNON_INPUT_2K26.resolve(position,input):null;
 var slot=(SLOTMAP[position]||{})[input]||null;
 return {position:position,input:input,character:character||null,
  action:inp?inp.action:null,category_2k26:inp?inp.category_2k26:null,
  moveset_slot:slot,
  clip:(character&&slot)?characterClip(character,slot):null,
  layer:slot?'2k26-category+individual-moveset-slot':'custom-or-system'};
}
function dispatch(position,input,character,ctx){
 var r=resolve(position,input,character);
 /* lane BE: targeting/mapping/IK plan for EVERY dispatched animation */
 ctx=ctx||{};
 if(typeof window!=='undefined'&&window.BANNON_TARGETING&&r.clip){
  r.targeting=window.BANNON_TARGETING.planFor({name:r.clip,cat:position});
  ctx.targeting=r.targeting;ctx.contact=r.targeting.contact;}
 state.last=r;state.count++;
 if(r.moveset_slot)state.bySlot[r.moveset_slot]=
  (state.bySlot[r.moveset_slot]||0)+1;
 if(typeof window!=='undefined'){
  if(r.clip&&typeof window.playClip==='function'){window.playClip(r.clip,ctx);state.played++;}
  else if(r.clip&&typeof window.playMove==='function'){window.playMove(r.clip,ctx);state.played++;}
  else if(window.BANNON_INPUT_2K26&&window.BANNON_INPUT_2K26.dispatch)
   window.BANNON_INPUT_2K26.dispatch(position,input,ctx);
 }
 return r;
}
/* CUSTOM selectable reversals: any pool/custom reversal into any slot,
   per character; interchangeable, persisted. WWE: fixed, not selectable. */
function setReversal(character,slot,moveName){
 if(REV_SLOTS.indexOf(slot)<0)return null;
 reversalSel[character]=reversalSel[character]||{};
 reversalSel[character][slot]=moveName;
 lsSet('bannon_reversal_slots',reversalSel);
 return {character:character,slot:slot,move:moveName,layer:'custom'};
}
function getReversal(character,slot){
 var sel=reversalSel[character]&&reversalSel[character][slot];
 if(sel)return {move:sel,source:customReversals[sel]?'custom-created':'selected-pool'};
 var pool=REV_POOL[REV_CAT[slot]]||[];
 return {move:pool[0]||null,source:'base-pool-default'};
}
/* CUSTOM create-more-reversals: compose entry+escape+counter+followup
   from existing anims into a new selectable reversal. WWE: no creator. */
function createReversal(name,parts){
 if(!name||!parts||!parts.escape||!parts.counter)return null;
 customReversals[name]={name:name,entry:parts.entry||null,
  escape:parts.escape,counter:parts.counter,
  followup:parts.followup||null,layer:'custom-created'};
 lsSet('bannon_custom_reversals',customReversals);
 return customReversals[name];
}
function fireReversal(character,slot,ctx){
 var r=getReversal(character,slot);
 state.last={reversal:r,slot:slot,character:character};state.count++;
 if(typeof window!=='undefined'&&r.move&&
    typeof window.playClip==='function'){window.playClip(r.move,ctx);state.played++;}
 return r;
}
var api={SLOTMAP:SLOTMAP,CUSTOM_LAYER:CUSTOM,REV_POOL:REV_POOL,
 REV_SLOTS:REV_SLOTS,state:state,resolve:resolve,dispatch:dispatch,
 setReversal:setReversal,getReversal:getReversal,
 createReversal:createReversal,fireReversal:fireReversal,
 customReversals:function(){return customReversals;}};
if(typeof window!=='undefined'){
 window.BANNON_GAMEPLAY_2K26=api;
 if(typeof location!=='undefined'&&typeof document!=='undefined'&&/[?&]gameplay=1/.test(location.search)){
  var d=document.createElement('div');
  d.style.cssText='position:fixed;left:8px;top:64px;z-index:9999;color:#fff;'+
   'background:rgba(0,0,0,.65);font:12px monospace;padding:8px';
  d.textContent='GAMEPLAY_2K26 slots '+Object.keys(SLOTMAP).length+
   ' positions, custom layer '+CUSTOM.length+', reversal slots '+
   REV_SLOTS.length+' selectable+creatable';
  document.body.appendChild(d);
 }
}
if(typeof module!=='undefined'&&module.exports)module.exports=api;
})();
