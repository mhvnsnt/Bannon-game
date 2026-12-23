/* Lane W gate: every spec semantic dispatched, owner labels kept.
   -- Muse Cape (lane W) */
const G=require('../../src/modules/BANNON_CONTROLS_GLASS.js');
let n=0,f=0; const eq=(got,want,label)=>{n++;
  if(got!==want){f++;console.log('FAIL',label,'got',got,'want',want);}};
const ok=(c,label)=>{n++; if(!c){f++;console.log('FAIL',label);}};
/* owner 6 labels + Xbox mapping */
eq(G.OWNER6.map(b=>b.label).join('|'),
 'DODGE/REV|LIGHT ATK|HEAVY ATK|FINISHER|STRIKE+|GRAB','owner6 labels');
eq(G.OWNER6.map(b=>b.symbol).join(''),'◇□✕★△○','owner6 symbols');
['LB','RB','LT','RT','Y','X','B','A','DPAD_U','DPAD_D','DPAD_L','DPAD_R',
 'MOVE_STICK','CAMERA_STICK','APEX_STICK','PAUSE','HIDE_UI']
 .forEach(k=>ok(G.GLASS.includes(k),'glass has '+k));
let s=G.fresh(),d=(b,o)=>G.dispatch(s,Object.assign({btn:b},o||{}));
/* UI */
eq(d('HIDE_UI'),'ui_hide','hide'); eq(d('HIDE_UI'),'ui_show','show');
eq(d('PAUSE'),'pause_open','pause'); eq(d('A'),'pause_confirm','pause A');
eq(d('B'),'pause_back','pause B'); eq(d('PAUSE'),'pause_close','unpause');
eq(d('VIEW'),'target_switch','view target'); eq(d('L3'),'stance_toggle','L3 stance');
eq(d('R3'),'target_click','R3 target');
/* base + grab-then-X/A + whip */
eq(d('X'),'light_strike','X light'); eq(d('A',{dir:'left'}),'heavy_strike_left','A dir');
eq(d('B'),'grab','grab'); eq(d('X'),'grapple_light','grab+X');
d('B'); eq(d('A',{dir:'up'}),'grapple_heavy_up','grab+A dir');
d('B'); eq(d('B'),'whip','whip'); d('B'); eq(d('B',{hold:1}),'strong_whip','strong whip');
/* RT chords */
eq(d('RT',{chord:'A'}),'finisher','RT+A'); eq(d('RT',{chord:'A',ctx:{stocks:3}}),'super_finisher','RT+A 3stock');
eq(d('RT',{chord:'X'}),'signature','RT+X'); eq(d('RT',{chord:'Y'}),'payback','RT+Y');
eq(d('special'),'finisher','star finisher'); eq(d('kick'),'strike_plus','strike+');
eq(d('RT',{chord:'B'}),'submission_start','RT+B sub');
eq(d('RT'),'submission_wheel_rt','wheel RT'); eq(d('LT'),'submission_wheel_lt','wheel LT');
eq(d('A'),'submission_boost','wheel boost'); eq(d('B'),'submission_release','wheel release');
/* defense block/breakers */
eq(d('Y',{hold:1}),'block_hold','block hold');
eq(d('Y',{dir:'left'}),'dodge_left','dodge dir');
eq(d('Y',{ctx:{incoming:'strike'}}),'reversal_timed','reversal');
eq(d('X',{ctx:{incoming:'strike'}}),'breaker_strike','breaker X');
eq(d('A',{ctx:{incoming:'grapple'}}),'breaker_grapple','breaker A');
eq(d('B',{ctx:{incoming:'weapon'}}),'breaker_weapon','breaker B');
/* carry/drag */
d('B'); eq(d('RB',{dir:'cradle'}),'carry_cradle','carry cradle');
eq(d('MOVE_STICK'),'carry_walk','carry walk'); eq(d('A'),'carry_slam_cradle','carry slam');
d('B'); d('RB',{dir:'fireman'}); eq(d('X'),'carry_environmental','carry env');
d('B'); d('RB',{dir:'shoulder'}); eq(d('B'),'carry_throw_over_ropes','carry throw ropes');
d('B'); eq(d('LB'),'drag_start','drag'); eq(d('MOVE_STICK'),'drag_move','drag move');
eq(d('LB'),'drag_release','drag release');
/* weapon/tag */
eq(d('LB',{ctx:{nearWeapon:1}}),'weapon_pickup','weapon pickup');
eq(d('X'),'weapon_light','weapon X'); eq(d('A'),'weapon_heavy','weapon A');
eq(d('B'),'weapon_throw','weapon throw');
d('LB',{ctx:{nearWeapon:1}}); eq(d('LB'),'weapon_drop','weapon drop');
eq(d('LB',{ctx:{nearTag:1}}),'tag','tag');
/* pin/submission/ground */
eq(d('RB',{ctx:{oppDown:1}}),'pin_start','pin start');
eq(d('CAMERA_STICK',{dir:'down'}),'pin_hold','pin hold');
eq(d('CAMERA_STICK',{dir:'up'}),'kickout','kickout');
d('RB',{ctx:{oppDown:1}}); eq(d('B'),'rope_break','rope break'); eq(d('CAMERA_STICK',{dir:'up'}),'kickout','pin clear');
eq(d('B',{ctx:{oppDown:1}}),'ground_submission','ground sub'); d('B');
eq(d('X',{ctx:{oppDown:1}}),'ground_light','ground light');
eq(d('APEX_STICK',{ctx:{oppDown:1}}),'apex_lift_grounded','apex grounded');
s.grounded=true; eq(d('X'),'back_ground_strike','back strike');
eq(d('B'),'back_ground_grapple','back grapple'); s.grounded=false;
/* taunts 4+1 */
eq(G.TAUNTS.crowd+G.TAUNTS.opponent+G.TAUNTS.wakeup,12,'taunts 4x3');
eq(d('DPAD_U'),'taunt_crowd_u','taunt crowd');
eq(d('TAUNT_SET',{set:'wakeup'}),'taunt_set_wakeup','taunt set');
eq(d('DPAD_R'),'taunt_wakeup_r','taunt wakeup');
eq(d('DPAD_U',{lt:1}),'taunt_fifth_lt','taunt 5th LT');
eq(d('DPAD_D'),'payback_toggle','dpad down payback');
/* zoning/climb/springboard/run/sticks */
eq(d('RB',{dir:'up',hold:1}),'climb_exit_hold_up','climb hold');
eq(d('RB',{dir:'left'}),'apron_middle_tap_left','apron tap');
eq(d('LB',{dir:'right'}),'springboard_lean_right','springboard lean');
eq(d('LT',{dir:'up'}),'run_up','run LT');
eq(d('MOVE_STICK',{dir:'up'}),'move_up','move stick');
eq(d('CAMERA_STICK',{dir:'left'}),'camera_left','camera stick');
eq(d('APEX_STICK',{dir:'up'}),'apex_up','apex stick');
/* stun/daze/momentum/version */
s.stun=1; eq(d('A'),'stun_tap_shrink','stun tap'); eq(d('LB'),'stun_rise_lb','stun LB rise');
s.daze=1; eq(d('X'),'dazed_groggy','daze'); s.daze=0;
G.gainMomentum(s,'reversal'); ok(s.momentum>0.2,'momentum reversal 50% faster');
s.momentum=0.95; G.gainMomentum(s,'move');
ok(s.sigStock===1&&s.finStock===1,'sig fills finisher stock');
eq(d('VERSION_SWAP'),'version_swap:puroresu_gapfill','version swap');
eq(d('VERSION_SWAP'),'version_swap:2k26_base','version swap back');
ok(G.proposals.every(p=>p.startsWith('PROPOSAL')),'proposals labelled');
console.log(`controls_glass_gate ${n-f}/${n} ${f?'FAIL':'PASS'}`);
process.exit(f?1:0);
