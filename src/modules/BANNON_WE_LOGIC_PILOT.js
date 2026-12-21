/* BANNON_WE_LOGIC_PILOT — Wrestling Empire logic pilot (Dec 21 2026, lane 1/4 PILOTS).
 * Zero-download. Wired ONLY where file-proven from the held census:
 *   assets/data/wrestling-empire/main_census.json
 *   (UnityPy 1.25.4, 52 main-data files, 19,453 objects, every source blob
 *    SHA verified in that census; docs/WE_MAIN_SYSTEMS_2026-12-15.md).
 *
 * File-proven structure used here, nothing else:
 *  - AnimationClip 67, all sample_rate 30, all wrap_mode 0.
 *  - Paired slots: Execute01..Execute11 + Execute13, Receive01..Receive11 +
 *    Receive13. Index 12 is ABSENT on both sides in the files; why is
 *    UNKNOWN and stays unknown. Pairing is by identical numeric index,
 *    the same deliverer/receiver pairing law Bannon already uses.
 *  - Standard00..Standard13 (14 solo slots), Assist11 (the only assist slot).
 *  - Crowd/sign frame clips: "Crowdx27 Frames", "Signsx35 Frames",
 *    "Frames" x2, "Frames_Hexagon", "Frames_Square" (presentation, not logic).
 *  - "Take 001" x22 (unnamed takes; meaning UNKNOWN, never assigned).
 *  - Assembly-CSharp MonoScript entries 238, of which 146 UNIQUE class names
 *    (audit correction Dec 21: 238 is the entry count, duplicates include
 *    Player x35, Promo x15, Friends x6, Match x4). Logic classes present by
 *    name: Match, Anims, Character, Characters, Roster, Contract, Progress,
 *    SaveData, SaveSystem, World, Weapons, Weapon, Costume, Taunt, Chain.
 *    Class NAMES are file-proven; their internal logic/values are NOT held,
 *    so no AI weights, reversal probabilities or timings are taken from WE.
 *    Anything numeric below is labelled OURS or caller-supplied.
 *  - WE clips are logic-slot reference only, NEVER a Bannon animation source
 *    (fidelity far below 2K26/Tekken; models-stay-clean law). Rainbow crowd
 *    unchanged: crowd frame clips are catalogued, not applied.
 *
 * Node-safe like the BANNON_MENDO_* modules: require() + selfTest(), and
 * window.BANNON_WE_LOGIC_PILOT in the browser build. Deterministic: the
 * caller supplies any draw; no hidden randomness. */
(function(){'use strict';
var CENSUS={objects:19453,files:52,animation_clips:67,sample_rate:30,wrap_mode:0,
 monoscript_total:1270,assembly_csharp_entries:238,assembly_csharp_unique:146,
 source:'assets/data/wrestling-empire/main_census.json'};
var PAIRED_INDICES=[1,2,3,4,5,6,7,8,9,10,11,13]; /* 12 absent both sides: UNKNOWN why */
var STANDARD_INDICES=[0,1,2,3,4,5,6,7,8,9,10,11,12,13];
var ASSIST_INDICES=[11];
var LOGIC_CLASSES=['Match','Anims','Character','Characters','Roster','Contract',
 'Progress','SaveData','SaveSystem','World','Weapons','Weapon','Costume','Taunt','Chain'];
function pad(n){return (n<10?'0':'')+n;}
function pairFor(index){
 if(PAIRED_INDICES.indexOf(index)===-1)
  return{ok:false,index:index,reason:'no Execute/Receive pair at index '+index+
   ' in held census (paired indices '+PAIRED_INDICES.join(',')+'; 12 absent, reason UNKNOWN)'};
 return{ok:true,index:index,deliverer_clip:'Execute'+pad(index),
  receiver_clip:'Receive'+pad(index),sample_rate:CENSUS.sample_rate,
  provenance:'FILE-PROVEN clip names + sample_rate from main_census.json; '+
   'clip curves NOT extracted, never used as Bannon animation'};}
function slotCatalogue(){
 return{paired:PAIRED_INDICES.map(pairFor),
  standard:STANDARD_INDICES.map(function(i){return'Standard'+pad(i);}),
  assist:ASSIST_INDICES.map(function(i){return'Assist'+pad(i);}),
  presentation:['Crowdx27 Frames','Signsx35 Frames','Frames','Frames',
   'Frames_Hexagon','Frames_Square'],
  unnamed_takes:{name:'Take 001',count:22,meaning:'UNKNOWN'},
  total_clips:PAIRED_INDICES.length*2+STANDARD_INDICES.length+
   ASSIST_INDICES.length+6+22};}
/* Match-logic pilot state machine. Structure (paired execute/receive,
 * standard solo, single assist slot) is the file-proven WE part. Phase
 * order and every threshold are OURS, labelled, and replaceable only by
 * values read from held WE MonoBehaviour data when that extraction lands. */
var PHASES=['approach','grapple','execute','receive','down','getup'];
function nextPhase(state){
 var s=state||{},phase=s.phase||'approach';
 if(PHASES.indexOf(phase)===-1)
  return{ok:false,reason:'unknown phase '+phase,phases:PHASES};
 if(phase==='grapple'){
  if(s.slot===undefined)
   return{ok:false,reason:'caller must supply slot index; WE selection weights NOT held (UNKNOWN), pilot never guesses'};
  var p=pairFor(s.slot);
  if(!p.ok)return p;
  return{ok:true,phase:'execute',pair:p,
   roles:{deliverer:'attacker',receiver:'defender'},
   assist_available:!!s.partner_present,
   assist_clip:s.partner_present?'Assist11':null,
   provenance:'pairing FILE-PROVEN; phase order OURS'};}
 var i=PHASES.indexOf(phase);
 return{ok:true,phase:PHASES[(i+1)%PHASES.length],
  provenance:'phase order OURS; WE Match/Anims internals NOT held'};}
/* Held WE move tables already in repo (audit Dec 21, pilot v2):
 * assets/data/we/moves.json — 387 moves, ids 208..1366 unique,
 * defaultRange 8.0, 40 moves carry a range field (source as stated in
 * that file: WE v1.77 move database decompiled from Assembly-CSharp.dll).
 * assets/data/godwithin/we-v180-moves.json — 6 further v1.8.0 moves
 * (ids 369,370,442,669,670,671) absent from moves.json. Total known
 * WE move ids = 393. Names/ids/ranges are file-proven as recorded;
 * AI selection weights over them are NOT held. assets/data/cpu_logic/*
 * is Fire Pro-model/Bannon percentages, NOT WE — never wired as WE. */
function validateMoveTable(movesJson,v180Json){
 var ms=(movesJson&&movesJson.moves)||[],seen={},dup=[];
 ms.forEach(function(m){if(seen[m.id])dup.push(m.id);seen[m.id]=m;});
 var extra=((v180Json&&v180Json.moves)||[]).filter(function(m){return!seen[m.id];});
 return{ok:dup.length===0&&ms.length===(movesJson.count||ms.length),
  moves:ms.length,unique_ids:Object.keys(seen).length,duplicate_ids:dup,
  default_range:movesJson?movesJson.defaultRange:null,
  with_range:ms.filter(function(m){return m.range!==undefined;}).length,
  v180_extra:extra,total_known:ms.length+extra.length,
  provenance:'FILE-PROVEN as recorded in assets/data/we/moves.json + '+
   'assets/data/godwithin/we-v180-moves.json; selection weights UNKNOWN'};}
function moveById(movesJson,v180Json,id){
 var all=((movesJson&&movesJson.moves)||[]).concat((v180Json&&v180Json.moves)||[]);
 for(var i=0;i<all.length;i++)if(all[i].id===id)
  return{ok:true,move:all[i],range:all[i].range!==undefined?all[i].range:
   (movesJson?movesJson.defaultRange:null)};
 return{ok:false,id:id,reason:'id not in held WE move tables (UNKNOWN, never invented)'};}
function selfTest(){var a=[];
 var cat=slotCatalogue();
 a.push(['catalogue totals 67 clips',cat.total_clips===67]);
 a.push(['12 paired indices, 12 absent',PAIRED_INDICES.length===12&&
  PAIRED_INDICES.indexOf(12)===-1]);
 a.push(['pair 13 file names',pairFor(13).deliverer_clip==='Execute13'&&
  pairFor(13).receiver_clip==='Receive13']);
 a.push(['slot 12 refused, unknown preserved',!pairFor(12).ok&&
  /UNKNOWN/.test(pairFor(12).reason)]);
 a.push(['no slot supplied = no guess',!nextPhase({phase:'grapple'}).ok]);
 var g=nextPhase({phase:'grapple',slot:3,partner_present:true});
 a.push(['grapple -> execute with pair + Assist11',g.ok&&g.phase==='execute'&&
  g.pair.receiver_clip==='Receive03'&&g.assist_clip==='Assist11']);
 a.push(['census audit numbers',CENSUS.objects===19453&&
  CENSUS.assembly_csharp_entries===238&&CENSUS.assembly_csharp_unique===146]);
 return{pass:a.every(function(x){return x[1];}),checks:a};}
var api={CENSUS:CENSUS,PAIRED_INDICES:PAIRED_INDICES,
 STANDARD_INDICES:STANDARD_INDICES,ASSIST_INDICES:ASSIST_INDICES,
 LOGIC_CLASSES:LOGIC_CLASSES,PHASES:PHASES,pairFor:pairFor,
 slotCatalogue:slotCatalogue,nextPhase:nextPhase,
 validateMoveTable:validateMoveTable,moveById:moveById,selfTest:selfTest};
if(typeof module!=='undefined'&&module.exports)module.exports=api;
if(typeof window!=='undefined')window.BANNON_WE_LOGIC_PILOT=api;})();
