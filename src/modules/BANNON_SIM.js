/* BANNON_SIM lane AE: simulation expansion BEYOND WWE 2K26 (labelled CUSTOM).
   Base = 2K26 structure already in BANNON (contact tiers lane AC, zoning,
   physics constants lane V: rope restitution 0.3984, mat 50kg +-0.08m).
   Custom layer: persistent balance/fatigue/limb-damage/momentum state,
   momentum transfer, miss-trigger windows (punish/reversal/crowd),
   after-contact position transitions for ALL move families/positions.
   Thresholds = BANNON tuning, never claimed as 2K26 extract. — Muse Cape */
(function(g){'use strict';
var ROPE_RESTITUTION=0.3984, MAT_TRAVEL=0.08;
var FAMILIES={
 grapple:{points:['neck','shoulder','arm','waist'],cost:0.06,after:{full:'grapple_control',partial:'grapple_struggle',glancing:'grapple_break',whiff:'grapple_whiff_open'}},
 throw:{points:['neck','shoulder','waist','hips'],cost:0.10,after:{full:'thrown_down',partial:'thrown_roll',glancing:'throw_slip',whiff:'throw_overcommit'}},
 slam:{points:['back','hips','shoulders','head'],cost:0.12,after:{full:'slam_flat',partial:'slam_side',glancing:'slam_slide_off',whiff:'slam_mat_only'}},
 suplex:{points:['neck','shoulders','back','hips'],cost:0.11,after:{full:'suplex_bridge_or_down',partial:'suplex_roll_through',glancing:'suplex_land_feet',whiff:'suplex_back_strain'}},
 submission:{points:['neck','arm','leg','back','shoulder'],cost:0.08,after:{full:'submission_locked',partial:'submission_fighting',glancing:'submission_slip',whiff:'submission_counter_open'}},
 weapon:{points:['head','back','arm','leg','abdomen'],cost:0.07,after:{full:'weapon_crumple',partial:'weapon_stagger',glancing:'weapon_clutch',whiff:'weapon_whiff_balance'}},
 corner_strike:{points:['head','chest','abdomen','shoulder'],cost:0.05,after:{full:'corner_slump',partial:'corner_clutch_ropes',glancing:'corner_turn_away',whiff:'corner_escape_window'}},
 apron:{points:['chest','head','shoulder','back'],cost:0.09,after:{full:'apron_fall_floor',partial:'apron_hang_ropes',glancing:'apron_stumble',whiff:'apron_self_risk'}},
 turnbuckle:{points:['head','chest','abdomen','back'],cost:0.10,after:{full:'buckle_crash_mat',partial:'buckle_crotch_sell',glancing:'buckle_clutch',whiff:'buckle_balance_loss'}},
 ground_strike:{points:['head','chest','abdomen','arm','leg'],cost:0.04,after:{full:'ground_sell_flat',partial:'ground_roll_away',glancing:'ground_cover_up',whiff:'ground_getup_window'}},
 carry:{points:['waist','shoulders','neck'],cost:0.09,after:{full:'carry_controlled',partial:'carry_struggle',glancing:'carry_slip_down',whiff:'carry_drop_both'}},
 whip:{points:['arm','shoulder','back'],cost:0.05,after:{full:'whip_rope_rebound',partial:'whip_short_arm',glancing:'whip_reverse',whiff:'whip_planted'}},
 reversal:{points:['arm','neck','waist','leg'],cost:0.06,after:{full:'reversal_complete',partial:'reversal_chain',glancing:'reversal_escape_only',whiff:'reversal_punished'}},
 pin:{points:['shoulders','chest','leg'],cost:0.03,after:{full:'pin_locked',partial:'pin_loose',glancing:'pin_shoulder_up',whiff:'pin_rollup_risk'}},
 dive:{points:['head','chest','abdomen','hips','legs'],cost:0.11,after:{full:'dive_press_down',partial:'dive_roll_through',glancing:'dive_clip_stagger',whiff:'dive_crash_mat'}},
 springboard:{points:['head','chest','shoulder','abdomen'],cost:0.10,after:{full:'springboard_down',partial:'springboard_roll',glancing:'springboard_clip',whiff:'springboard_crash'}},
 running:{points:['head','chest','shoulder','arm'],cost:0.08,after:{full:'running_knockdown',partial:'running_stagger',glancing:'running_clip',whiff:'running_past_ropes'}},
 strike:{points:['head','chest','abdomen','arm','leg'],cost:0.04,after:{full:'strike_down_or_stagger',partial:'strike_clutch',glancing:'strike_flinch',whiff:'strike_counter_open'}}
};
function clamp01(x){return Math.max(0,Math.min(1,+x||0));}
function newState(o){o=o||{};return{balance:1,fatigue:clamp01(o.fatigue||0),
 momentum:0,limb:{head:0,neck:0,chest:0,back:0,arm:0,leg:0,abdomen:0,shoulder:0,hips:0,waist:0},
 massKg:o.massKg||100,sellDebt:0};}
/* simulate one event: attacker/defender persistent states (mutated copies returned).
   Contact tier from BANNON_CONTACT when family maps there, else score model. */
function simulate(o){o=o||{};var fam=FAMILIES[o.family]||FAMILIES.strike;
 var atk=o.attacker||newState(),def=o.defender||newState();
 var contact=null,tier,score;
 if(g.BANNON_CONTACT&&g.BANNON_CONTACT.families[o.family]){
  contact=g.BANNON_CONTACT.evaluate({family:o.family,overlap:o.overlap,
   alignment:o.alignment,speed:o.speed,point:o.point,opponentFace:o.opponentFace,
   receiverDamage:def.fatigue,propLanding:o.propLanding,seed:o.seed,log:false});
  tier=contact.tier;score=contact.score;
 }else{
  score=clamp01(o.overlap==null?0.8:o.overlap)*(0.35+0.65*clamp01(o.alignment==null?1:o.alignment))
   *Math.min(1,o.speed||1)*(fam.points.indexOf(o.point)>=0?1:0.55);
  tier=score>=0.70?'full':score>=0.36?'partial':score>=0.12?'glancing':'whiff';
 }
 var point=o.point||fam.points[0];
 var dmg=tier==='full'?1:tier==='partial'?0.55:tier==='glancing'?0.22:0;
 /* momentum transfer: mass x speed x tier, rope rebound uses extracted restitution */
 var momentum=(atk.massKg/100)*(o.speed||1)*dmg;
 var ropeRebound=o.zone==='ropes'||o.family==='whip'?+(momentum*ROPE_RESTITUTION).toFixed(4):0;
 var matCompression=o.surface==='mat'?+(Math.min(MAT_TRAVEL,momentum*0.05)).toFixed(4):0;
 def.balance=clamp01(def.balance-momentum*0.45-(tier==='full'?0.35:0));
 atk.balance=clamp01(atk.balance-(tier==='whiff'?0.30:tier==='glancing'?0.12:0.03));
 atk.fatigue=clamp01(atk.fatigue+fam.cost*(tier==='whiff'?1.4:1));
 def.fatigue=clamp01(def.fatigue+dmg*0.08);
 if(def.limb[point]!=null)def.limb[point]=clamp01(def.limb[point]+dmg*0.18);
 def.sellDebt=clamp01(def.sellDebt+dmg*0.25);
 atk.momentum=clamp01(atk.momentum+(tier==='full'?0.18:tier==='whiff'?-0.15:0.05));
 def.momentum=clamp01(def.momentum+(tier==='whiff'?0.12:-dmg*0.10));
 /* miss / partial triggers: the simulation layer beyond a fixed anim */
 var triggers=[];
 if(tier==='whiff'){triggers.push('punish_window','reversal_opportunity','crowd_gasp');}
 if(tier==='glancing'){triggers.push('counter_strike_window','clutch_sell');}
 if(tier==='partial'){triggers.push('chain_or_escape','desperation_reversal');}
 if(tier==='full'&&def.balance<0.25)triggers.push('knockdown','pin_or_followup_window');
 if(def.limb[point]>0.6)triggers.push('limb_target_bonus','submission_setup');
 if(atk.fatigue>0.75)triggers.push('attacker_gassed_slow_recovery');
 var r={family:o.family||'strike',tier:tier,score:+score.toFixed(4),point:point,
  zone:o.zone||'ring',after:fam.after[tier],damageScale:dmg,
  momentumTransfer:+momentum.toFixed(4),ropeRebound:ropeRebound,
  matCompression:matCompression,triggers:triggers,
  recoverySec:+(0.4+atk.fatigue*1.6+(tier==='whiff'?0.7:0)).toFixed(2),
  attacker:atk,defender:def,customLayer:true,base:'2K26 structure + BANNON sim'};
 if(g.BANNON_REPLAY_LOG&&o.log!==false)g.BANNON_REPLAY_LOG.record(
  {family:r.family,name:o.name||null,zone:r.zone,input:o.input||null,result:tier,sim:r});
 return r;}
/* tick recovery between exchanges: balance/fatigue/sellDebt decay */
function tick(state,seconds){var s=state||newState(),dt=Math.max(0,seconds||1);
 s.balance=clamp01(s.balance+dt*0.08);s.fatigue=clamp01(s.fatigue-dt*0.01);
 s.sellDebt=clamp01(s.sellDebt-dt*0.05);return s;}
g.BANNON_SIM={families:FAMILIES,simulate:simulate,newState:newState,tick:tick,
 constants:{ropeRestitution:ROPE_RESTITUTION,matTravelM:MAT_TRAVEL}};
if(typeof module!=='undefined')module.exports=g.BANNON_SIM;
})(typeof window!=='undefined'?window:globalThis);
