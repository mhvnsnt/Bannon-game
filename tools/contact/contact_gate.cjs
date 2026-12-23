/* Lane AC contact gate — Muse Cape */
const C=require('../../src/modules/BANNON_CONTACT.js');
global.BANNON_REPLAY_LOG=require('../../src/modules/BANNON_REPLAY_LOG.js');
let pass=0,fail=[];
function t(name,cond){cond?pass++:fail.push(name);}
for(const fam of Object.keys(C.families)){
  const pt=C.families[fam].points[0];
  for(const face of ['up','down']){
    t(fam+face+' full',C.evaluate({family:fam,overlap:1,alignment:1,speed:1,point:pt,opponentFace:face}).tier==='full');
    t(fam+face+' partial',C.evaluate({family:fam,overlap:.55,alignment:.8,speed:1,point:pt,opponentFace:face}).tier==='partial');
    t(fam+face+' glancing',C.evaluate({family:fam,overlap:.25,alignment:.6,speed:1,point:pt,opponentFace:face}).tier==='glancing');
    t(fam+face+' whiff',C.evaluate({family:fam,overlap:.05,alignment:.2,speed:1,point:pt,opponentFace:face}).tier==='whiff');
  }
  const up=C.evaluate({family:fam,overlap:1,point:pt,opponentFace:'up'});
  const dn=C.evaluate({family:fam,overlap:1,point:pt,opponentFace:'down'});
  t(fam+' face branches differ',up.receiverReaction!==dn.receiverReaction);
  t(fam+' damage order',up.damageScale> C.evaluate({family:fam,overlap:.55,alignment:.8,point:pt}).damageScale);
}
t('prop landing sell boost',C.evaluate({family:'dive',overlap:1,point:'chest',propLanding:true}).sellScale>
  C.evaluate({family:'dive',overlap:1,point:'chest'}).sellScale);
t('partial knockdown high damage',C.evaluate({family:'clothesline',overlap:.55,alignment:.8,point:'neck',receiverDamage:.9}).knockdown===true);
t('replay contact fields',global.BANNON_REPLAY_LOG.all().some(e=>e.contact&&e.contact.tier));
console.log(`contact gate ${pass}/${pass+fail.length} ${fail.length?'FAIL '+fail.join(','):'PASS'}`);
process.exit(fail.length?1:0);
