const IK=require('../../src/modules/BANNON_IK_GRIP.js');
let pass=0,fail=0;const ok=(c,m)=>{c?pass++:fail++;if(!c)console.log('FAIL',m)};
const D={root:[0,0,0.45],arms:{hand_l:{root:[-0.22,1.45,0.45],end:[-0.3,1.0,0.3],l1:.32,l2:.30,pole:[-1,-1,0]},hand_r:{root:[0.22,1.45,0.45],end:[0.3,1.0,0.3],l1:.32,l2:.30,pole:[1,-1,0]}}};
const O={root:[0,0,0],points:{neck:[0,1.55,0],waist:[0,1.0,0],shoulder:[0.22,1.45,0],ankle_l:[-0.15,0.1,0.5],knee_l:[-0.15,0.5,0.3]},fold:{spine:0,hip:0,knee_l:0,knee_r:0}};
for(const fam of Object.keys(IK.FAMILIES)){
 const s=IK.solve(fam,D,O,1);
 ok(s.grips.every(g=>g.error<0.05),fam+' grip reach '+s.grips.map(g=>g.error));
 ok(s.fold.folded,fam+' opponent folds');
 ok(s.replay.gripErrors.length===2,fam+' replay');
 const early=IK.solve(fam,D,O,0); ok(!early.contact||fam==='dive',fam+' not locked at approach');
}
const tb=IK.twoBone([0,0,0],[0.4,0,0],.32,.30,[0,-1,0]);
ok(tb.reachError<0.01,'twoBone reach'); ok(tb.mid[1]<0,'elbow pole fold down');
console.log(`IK GATE ${pass}/${pass+fail} ${fail?'FAIL':'PASS'}`);process.exit(fail?1:0);
