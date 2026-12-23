// Lane BE gate: targeting/IK/contact for ALL new animations. — Muse Cape
global.BANNON_CONTACT=require('../../src/modules/BANNON_CONTACT.js');
global.BANNON_IK_GRIP=require('../../src/modules/BANNON_IK_GRIP.js');
const T=require('../../src/modules/BANNON_TARGETING.js');
let pass=0,fail=0;const ck=(n,c)=>{c?pass++:fail++;console.log((c?'PASS':'FAIL')+' '+n);};
const moves=['Chokeslam 18 (2K17)','Stone Cold Stunner 2 (2K15)','F-5 5 (pre-2K18)',
 'Powerbomb 19 (2K15)','German Suplex 11 (WWE 12)','Diving Headbutt 8 (2K18)',
 'Clothesline 30 (2K15)','Sharpshooter','Spear 19 (2K15)','Rock Bottom 4 (pre-2K18)',
 '450 Splash','Superkick','Back Grapple Slam','Reversal Counter'];
for(const name of moves){const p=T.planFor({name,cat:''});
 ck(name+' plan+contact',!!p.family&&!!p.contact&&p.contact.tier==='full');
 ck(name+' facing each other',Math.abs(p.attackerYaw-Math.PI/2)<1e-9&&
   (p.spec.facing==='back'?p.receiverYaw===Math.PI/2:p.receiverYaw===-Math.PI/2));
 let floatBad=false,gripLift=false;
 for(let t=0;t<=1.001;t+=.02){const r=T.receiverPose(p,t);
   if(r.y>0.001&&t<.45)floatBad=true;              // no lift before grip lock
   if(r.y>0.001&&t>p.contactAt+.2)floatBad=true;   // settles after contact
   if(r.y>0.1&&r.gripLocked)gripLift=true;}
 ck(name+' no floating',!floatBad);
 if(p.lift>0)ck(name+' lift only grip-locked',gripLift);
 if(p.grips.length)ck(name+' grip bones real',p.grips.every(x=>/^J_/.test(x.handBone)&&/^J_/.test(x.pointBone)));
 const ik=T.ikSolve(p,p.spec.airborne?p.contactAt:.45);
 if(p.ikFamily)ck(name+' IK solve grip err<0.35',!!ik&&ik.grips.every(x=>x.error<0.35));
}
const cs=T.planFor({name:'Chokeslam 18 (2K17)'});
ck('chokeslam throat grip',cs.grips[0].point==='neck'&&cs.grips[0].handBone==='J_Wrist_R');
ck('contact signature object',cs.contact.family==='grapple_front');
console.log(`\n${pass}/${pass+fail} PASS`);
process.exit(fail?1:0);
