/* BANNON_MENDO_REVERSALS — reversal interrupt system (Dec 20 2026).
 * Source: M-Endorphin docs/dec18/reversals (any-to-any interrupt-window design).
 * Registry: 90 reversal-named, 83 gate-pass. Roles derived from OUTCOME, never
 * from recorded a/d labels (a/d swapped 493/1,450 file-side; overlay applied
 * in BANNON_MENDO_REGISTRY). Blend = short crossfade + one rigid alignment
 * between two source-exact guides; poses never edited. */
(function(){'use strict';
var WINDOWS={approach:[0,.35],entry:[.35,.55],lift:[.55,.75],committed:[.75,1]};
function windowAt(phase){for(var k in WINDOWS)if(phase>=WINDOWS[k][0]&&phase<WINDOWS[k][1])return k;return'committed';}
function attempt(state){var s=state||{};var phase=s.phase||0,win=windowAt(phase);
 var base={approach:.55,entry:.45,lift:.30,committed:0}[win];
 var p=base*(0.6+0.8*(s.defender_stamina===undefined?.6:s.defender_stamina))
        *(1-0.6*(s.defender_damage||0))*(s.timing_quality===undefined?1:s.timing_quality);
 p=Math.max(0,Math.min(.9,p));
 var draw=s.draw; /* caller supplies seeded draw; no hidden randomness */
 var success=win!=='committed'&&draw!==undefined&&draw<p;
 return{window:win,phase:phase,probability:Math.round(p*1000)/1000,success:success,
  roles:success?{deliverer:'defender',receiver:'attacker'}:{deliverer:'attacker',receiver:'defender'},
  role_rule:'roles derived from outcome, not recorded a/d labels',
  blend:success?{type:'crossfade+rigid-align',crossfade_s:.12,
    align:'one rigid transform from interrupt pose to reversal guide frame 0',
    poses_edited:false}:null,
  provenance:'window/probability OURS; reversal clips source-exact'};}
function namedReversals(rows){return rows.filter(function(r){return /revers/i.test(r.name||'');});}
function selfTest(){var a=[];
 a.push(['committed cannot reverse',!attempt({phase:.9,draw:0}).success]);
 var r=attempt({phase:.45,draw:.01,defender_stamina:.9,defender_damage:.05});
 a.push(['entry reversal swaps roles',r.success&&r.roles.deliverer==='defender']);
 a.push(['no draw = no success (no hidden random)',!attempt({phase:.45}).success]);
 return{pass:a.every(function(x){return x[1];}),checks:a};}
var api={WINDOWS:WINDOWS,windowAt:windowAt,attempt:attempt,namedReversals:namedReversals,selfTest:selfTest};
if(typeof module!=='undefined'&&module.exports)module.exports=api;
if(typeof window!=='undefined')window.BANNON_MENDO_REVERSALS=api;})();
