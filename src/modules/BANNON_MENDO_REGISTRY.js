/* BANNON_MENDO_REGISTRY — source-exact registry crossed into Bannon (Dec 20 2026).
 * Loads assets/moves/2k26/source-exact-registry.json (2,479: paired 1,450 /
 * singles 1,029; gate pass 2,336 / fail 143) + mendo-pull-manifest.json
 * (a/d corrections, facing quarantine, 875 guide-pack wiring, bound recount).
 * Exact pairing only; full preview setup->end; downed body stays where the
 * source puts him; gate-fail/unknown quarantined; unknown names stay unknown
 * (hash/id only, never invented). Direction law: M-Endorphin -> Bannon only;
 * no procedural bodies/ring cross; Bannon characters never go back. */
(function(){'use strict';
function parseRegistry(json){var cols=json.columns;
 return json.rows.map(function(r){var o={};cols.forEach(function(c,i){o[c]=r[i];});return o;});}
function applyCorrections(rows,manifest){var corr={};
 (manifest.ad_corrections||[]).forEach(function(c){corr[c.key]=c;});
 var facingQ={};(manifest.facing_quarantine_keys||[]).forEach(function(k){facingQ[k]=true;});
 return rows.map(function(r){var o=Object.assign({},r);var c=corr[r.key];
  if(c){o.clip_a_recorded=r.clip_a;o.clip_d_recorded=r.clip_d;
   o.clip_a=c.a_clip_corrected;o.clip_d=c.d_clip_corrected;o.ad_corrected=true;
   o.ad_provenance=c.ad_provenance;}
  o.facing_quarantined=!!facingQ[r.key];
  o.quarantined=o.gate!=='pass'||o.facing_quarantined||o.status==='clip-status-unknown';
  o.quarantine_reason=o.gate!=='pass'?('gate:'+(o.fails||'fail'))
    :(o.facing_quarantined?'facing quarantine':'clip-status-unknown');
  return o;});}
function clipSource(hash,manifest){if(!hash)return null;
 if(manifest.guide_pack&&manifest.guide_pack.hash_to_entry[hash])
  return{kind:'mendo-guide',hash:hash,entry:manifest.guide_pack.hash_to_entry[hash],
   pack:manifest.guide_pack.hash_to_pack[hash],
   note:'source-exact guide joint frames (lossless); not fabricated clip rotations'};
 return{kind:'clips-animit',hash:hash,
  url:'assets/moves/2k26/clips-animit/'+hash+'.json.jgz'};}
function wireable(rows,manifest,presentHashes){var guide=manifest.guide_pack?manifest.guide_pack.hash_to_entry:{};
 var n=0,detail={wireable:0,gate_fail:0,unknown:0,facing_quarantine:0,clip_missing:0};
 rows.forEach(function(r){if(r.gate!=='pass'){detail.gate_fail++;return;}
  if(r.status==='clip-status-unknown'){detail.unknown++;return;}
  if(r.facing_quarantined){detail.facing_quarantine++;return;}
  var hs=[r.clip_a,r.clip_d].filter(Boolean);
  var ok=hs.length&&hs.every(function(h){return presentHashes.has(h)||guide[h];});
  if(ok){n++;detail.wireable++;}else detail.clip_missing++;});
 detail.wireable=n;detail.total=rows.length;return detail;}
/* Facing gate (permanent Dec 18): both standing, sep0>=0.3, face0<=90 each
 * unless source-behind file evidence (raw between<=120). */
function facingGate(m){if(m.sep0<0.3||!m.both_standing)return{pass:true,rule:'not standing setup'};
 if(m.raw_between!==undefined&&m.raw_between<=120)return{pass:true,rule:'source side/behind evidence raw_between<=120'};
 var ok=m.face0[0]<=90&&m.face0[1]<=90;
 return{pass:ok,rule:'face0<=90 both standing',face0:m.face0};}
function selfTest(){var a=[];
 var rows=applyCorrections([{key:'x',clip_a:'A',clip_d:'D',gate:'pass',status:'wireable-now'}],
  {ad_corrections:[{key:'x',a_clip_corrected:'D',d_clip_corrected:'A',ad_provenance:'FILE-CLIP-NAME-SIDE'}],
   facing_quarantine_keys:[]});
 a.push(['a/d correction swaps clips',rows[0].clip_a==='D'&&rows[0].ad_corrected]);
 a.push(['facing gate blocks face-away',!facingGate({sep0:1.5,both_standing:true,face0:[10,170],raw_between:175}).pass]);
 a.push(['source-behind evidence passes',facingGate({sep0:1.5,both_standing:true,face0:[10,170],raw_between:100}).pass]);
 return{pass:a.every(function(x){return x[1];}),checks:a};}
var api={parseRegistry:parseRegistry,applyCorrections:applyCorrections,clipSource:clipSource,
 wireable:wireable,facingGate:facingGate,selfTest:selfTest};
if(typeof module!=='undefined'&&module.exports)module.exports=api;
if(typeof window!=='undefined')window.BANNON_MENDO_REGISTRY=api;})();
