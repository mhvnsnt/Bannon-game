/* Lane AE sim gate — Muse Cape */
const fs=require('fs'),path=require('path');
const root=path.join(__dirname,'..','..');
global.BANNON_REPLAY_LOG={records:[],record(r){this.records.push(r);}};
const contact=require(path.join(root,'src/modules/BANNON_CONTACT.js'));
global.BANNON_CONTACT=contact;
const sim=require(path.join(root,'src/modules/BANNON_SIM.js'));
let pass=0,fail=[];
const ok=(n,c)=>c?pass++:fail.push(n);
const fams=Object.keys(sim.families);
ok('families>=18',fams.length>=18);
for(const f of fams){
  for(const [tier,ov] of [['full',0.95],['partial',0.5],['glancing',0.2],['whiff',0.02]]){
    const r=sim.simulate({family:f,overlap:ov,alignment:1,speed:1,
      point:sim.families[f].points[0],attacker:sim.newState(),defender:sim.newState()});
    ok(`${f}:${tier}`,r.tier===tier&&!!r.after&&r.customLayer===true);
  }
}
// persistent state: limb accumulation + fatigue + balance
let atk=sim.newState(),def=sim.newState();
for(let i=0;i<5;i++){const r=sim.simulate({family:'strike',overlap:.95,point:'head',attacker:atk,defender:def});atk=r.attacker;def=r.defender;}
ok('limb accumulates',def.limb.head>0.6);
ok('limb trigger',sim.simulate({family:'strike',overlap:.95,point:'head',attacker:atk,defender:def}).triggers.includes('limb_target_bonus'));
ok('fatigue rises',atk.fatigue>0.15);
ok('balance falls',def.balance<0.5);
// whiff triggers
const w=sim.simulate({family:'dive',overlap:0,point:'chest',attacker:sim.newState(),defender:sim.newState()});
ok('whiff punish window',w.triggers.includes('punish_window')&&w.after==='dive_crash_mat');
ok('whiff recovery slower',w.recoverySec>sim.simulate({family:'dive',overlap:.95,point:'chest'}).recoverySec);
// rope rebound uses extracted restitution 0.3984
const whip=sim.simulate({family:'whip',overlap:.95,point:'arm',zone:'ropes',speed:1});
ok('rope rebound constant',Math.abs(whip.ropeRebound-whip.momentumTransfer*0.3984)<1e-4&&whip.ropeRebound>0);
// mat compression capped at extracted travel
const slam=sim.simulate({family:'slam',overlap:1,point:'back',surface:'mat',speed:1.5,attacker:sim.newState({massKg:200})});
ok('mat cap 0.08',slam.matCompression<=0.08&&slam.matCompression>0);
// tick recovery
let s=sim.newState();s.balance=0.2;s.fatigue=0.9;sim.tick(s,5);
ok('tick recovers',s.balance>0.2&&s.fatigue<0.9);
// replay logged
ok('replay records',global.BANNON_REPLAY_LOG.records.length>=fams.length*4);
ok('replay sim fields',!!global.BANNON_REPLAY_LOG.records[0].sim.triggers);
// determinism
const a=sim.simulate({family:'suplex',overlap:.8,point:'neck',log:false});
const b=sim.simulate({family:'suplex',overlap:.8,point:'neck',log:false});
ok('deterministic',JSON.stringify(a)===JSON.stringify(b));
console.log(`SIM GATE ${pass}/${pass+fail.length} ${fail.length?'FAIL '+fail.join(','):'PASS'}`);
process.exit(fail.length?1:0);
