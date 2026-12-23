/* Lane X gate: gameplay=2K26 dispatch->individual moveset clip playback,
   custom layer explicit, selectable+creatable reversals. -- Muse Cape */
'use strict';
const fs=require('fs'),path=require('path');
const root=path.join(__dirname,'..','..');
let pass=0,fail=0;const ok=(c,m)=>{c?pass++:(fail++,console.log('FAIL',m));};
// mini individual movesets (real clips from roster_movesets.json)
const sets={
 AARON_REINER:{ST_F_LIGHT:['Hurricane Kick'],ST_F_HEAVY:['Body Jab Cross'],FIN_RING:['Tau_Diva'],CT_COUNTER_STRK:['Fatality']},
 AGENT_CANUCK:{ST_F_LIGHT:['FaceGouge'],ST_F_HEAVY:['SchoolBoySuperkick'],FIN_RING:['Death From Back Headshot'],CT_COUNTER_STRK:['WRESTLING_BRAINBUSTER']}};
let played=[];
global.window={BANNON_INPUT_2K26:require(path.join(root,'src/modules/BANNON_INPUT_2K26.js')),
 BANNON_ROSTER_MOVESETS:{sets},playClip:(c)=>played.push(c)};
const G=require(path.join(root,'src/modules/BANNON_GAMEPLAY_2K26.js'));
const reg=JSON.parse(fs.readFileSync(path.join(root,'assets/data/gameplay_2k26_registry.json'),'utf8'));
// registry stats honest denominators
ok(reg.stats.library_moves===8321,'library 8321');
ok(reg.stats.reversal_counter_named===530,'reversal pool 530');
ok(reg.stats.sole_user_unique===1489&&reg.stats.shared_base_ge50_wrestlers===769,'unique vs base');
ok(reg.stats.roster_characters===689&&reg.stats.slots_per_character===439,'roster 689x439');
// custom layer explicit, all owner-not-WWE
ok(G.CUSTOM_LAYER.length===15,'custom layer 15');
for(const id of ['apex_lift_stick','strike_plus','selectable_reversals','create_reversal','version_swap'])
  ok(G.CUSTOM_LAYER.includes(id),'custom '+id);
ok(reg.custom_layer.every(c=>c.wwe2k26&&c.what),'custom labelled vs WWE');
// every position x strike/grab/special/block resolves to a moveset slot
let cells=0;
for(const pos of Object.keys(G.SLOTMAP))
 for(const inp of ['jab','cross','kick','grab','special','block']){
  const r=G.resolve(pos,inp,'AARON_REINER');cells++;
  ok(!!r.moveset_slot&&!!r.action,pos+'/'+inp+' slot+action');}
ok(cells===78,'78 dispatch cells');
// individual movesets kept: same input, different character, different clip
const a=G.dispatch('ring_center','jab','AARON_REINER');
const b=G.dispatch('ring_center','jab','AGENT_CANUCK');
ok(a.clip==='Hurricane Kick'&&b.clip==='FaceGouge'&&a.clip!==b.clip,'individual clips kept');
ok(played.includes('Hurricane Kick')&&played.includes('FaceGouge'),'playback fired');
const f=G.dispatch('ring_center','special','AGENT_CANUCK');
ok(f.moveset_slot==='FIN_RING'&&f.clip==='Death From Back Headshot','finisher slot');
// selectable reversals: default base pool, then select interchangeable
const d=G.getReversal('AARON_REINER','rev_strike');
ok(d.source==='base-pool-default'&&!!d.move,'reversal default base');
G.setReversal('AARON_REINER','rev_strike','Enzuigiri Reversal 1');
ok(G.getReversal('AARON_REINER','rev_strike').move==='Enzuigiri Reversal 1','reversal selected');
ok(G.setReversal('AARON_REINER','bogus','x')===null,'bad slot refused');
// create-more-reversals, then select + fire it
const c=G.createReversal('Cape Test Reversal',{entry:'grab',escape:'Shove Back Reversal',counter:'Dual DDTs - reversal',followup:'pin'});
ok(c&&c.layer==='custom-created','reversal created');
G.setReversal('AGENT_CANUCK','rev_grapple','Cape Test Reversal');
const fired=G.fireReversal('AGENT_CANUCK','rev_grapple');
ok(fired.move==='Cape Test Reversal'&&fired.source==='custom-created','custom reversal fired');
ok(played.includes('Cape Test Reversal'),'custom reversal playback');
ok(G.createReversal('bad',{})===null,'incomplete reversal refused');
console.log(`GAMEPLAY_2K26 gate ${pass}/${pass+fail} ${fail?'FAIL':'PASS'}`);
process.exit(fail?1:0);
