/* BANNON_MENDO_TIRED — tired variants (Dec 20 2026).
 * Source: M-Endorphin docs/dec18/tired + extremes/tiredpin. Census: true-tired
 * 51 (19 gate-pass), tired-pin 0 proven, ambiguous 136, created candidates 227.
 * LAW: tired branch plays WITHOUT pin unless a proven tired-pin branch exists
 * for that move. Stamina trigger values are OURS (no retail values held).
 * Named source pairs: Pedigree 2 (50334) fresh 444f / tired 418f PASS;
 * Sweet Chin Music 2 (50051) fresh 182f / tired 315f (pelvis_penetration FAIL
 * kept named, not guessed away); SCM2 reversal 145f. */
(function(){'use strict';
var SOURCE_TIRED=[
 {key:'pedigree2_50334',name:'Pedigree 2',fresh_frames:444,tired_frames:418,gate:'pass',tired_pin_proven:false},
 {key:'scm2_50051',name:'Sweet Chin Music 2',fresh_frames:182,tired_frames:315,gate:'fail:pelvis_penetration (kept, J_Opponent fix worsens contact 0.052->0.411)',tired_pin_proven:false}];
var CENSUS={true_tired:51,true_tired_gate_pass:19,tired_pin_proven:0,ambiguous:136,created_candidates:227,created_pass:212,created_fail:15};
function tiredScore(s){return (1-s.stamina)*.65+s.damage*.35+.06*(s.prior_big_moves||0);}
function select(state,entry){var s=state||{};s.stamina=s.stamina===undefined?.6:s.stamina;
 s.damage=s.damage===undefined?.3:s.damage;
 var score=tiredScore(s),tired=score>=.55;
 var hasSourceTired=!!(entry&&(entry.tired_frames||entry.has_tired_branch));
 var tiredPinProven=!!(entry&&entry.tired_pin_proven);
 return{variant:tired?'TIRED':'FRESH',tired_score:Math.round(score*1000)/1000,
  branch_source:tired?(hasSourceTired?'SOURCE tired branch':'CREATED tired sell (labelled)'):'SOURCE fresh branch',
  pin_available:tired?tiredPinProven:true,
  pin_rule:tired?(tiredPinProven?'tired-pin branch proven: pin allowed':'tired WITHOUT pin (no proven tired-pin branch; census 0 proven)')
                 :'fresh: pin per move rules',
  attacker_get_up_s:tired?Math.round((3.5+4*(1-s.stamina)+2*s.damage)*10)/10:1.2,
  defender_down_s:tired?Math.round((6+6*s.damage)*10)/10:4.5,
  provenance:'trigger OURS, no retail stamina values held'};}
function selfTest(){var a=[];
 var f=select({stamina:.95,damage:.05},SOURCE_TIRED[0]);
 var t=select({stamina:.1,damage:.85,prior_big_moves:3},SOURCE_TIRED[0]);
 a.push(['fresh stays fresh + pin',f.variant==='FRESH'&&f.pin_available]);
 a.push(['tired source branch, no pin',t.variant==='TIRED'&&!t.pin_available&&/SOURCE/.test(t.branch_source)]);
 a.push(['tired-pin only when proven',select({stamina:.1,damage:.9},{tired_frames:1,tired_pin_proven:true}).pin_available]);
 return{pass:a.every(function(x){return x[1];}),checks:a};}
var api={SOURCE_TIRED:SOURCE_TIRED,CENSUS:CENSUS,select:select,tiredScore:tiredScore,selfTest:selfTest};
if(typeof module!=='undefined'&&module.exports)module.exports=api;
if(typeof window!=='undefined')window.BANNON_MENDO_TIRED=api;})();
