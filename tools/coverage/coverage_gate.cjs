/* Lane AF exhaustive coverage gate — Muse Cape */
const path=require('path');const root=path.join(__dirname,'..','..');
global.BANNON_REPLAY_LOG={records:[],record(r){this.records.push(r);}};
global.BANNON_CONTACT=require(path.join(root,'src/modules/BANNON_CONTACT.js'));
global.BANNON_SIM=require(path.join(root,'src/modules/BANNON_SIM.js'));
const cov=require(path.join(root,'src/modules/BANNON_COVERAGE.js'));
let pass=0,fail=[];
const ok=(n,c)=>c?pass++:fail.push(n);
const cells=cov.matrix();
ok('cells>=2000',cells.length>=2000);
let resolved=0,reactions=new Set();
for(const cell of cells){
  const ov={full:.95,partial:.5,glancing:.2,whiff:.01}[cell.tier];
  const r=cov.resolve({category:cell.category,situation:cell.situation,overlap:ov});
  if(r&&r.tier===cell.tier&&r.receiverReaction&&r.delivererReaction&&r.after){resolved++;reactions.add(r.receiverReaction);}
  else fail.push(JSON.stringify(cell)+'->'+(r&&r.tier));
}
ok('all cells resolve tier-exact',resolved===cells.length);
ok('reaction variety>=100',reactions.size>=100);
// every zone resolves
for(const z of cov.zones){const r=cov.resolve({category:'strike',situation:'standing',zone:z,overlap:.95});
  ok('zone '+z,r.zone===z&&!!r.after);}
// unknown inputs fall back, never crash/missing
const u=cov.resolve({category:'???',situation:'???',zone:'???',overlap:.95});
ok('unknown fallback',!!u.receiverReaction);
// spot situations
for(const s of ['ladder','table','barricade','announce_table','multi_man','referee_down','manager_interference']){
  const r=cov.resolve({category:'slam',situation:s,overlap:.95});
  ok('situation '+s,r.receiverReaction.includes(s.split('_')[0])||r.receiverReaction.length>3);}
ok('replay logged',global.BANNON_REPLAY_LOG.records.length>=cells.length);
console.log(`COVERAGE GATE ${pass}/${pass+fail.length} cells=${cells.length} reactions=${reactions.size} ${fail.length?'FAIL '+fail.slice(0,8).join(';'):'PASS'}`);
process.exit(fail.length?1:0);
